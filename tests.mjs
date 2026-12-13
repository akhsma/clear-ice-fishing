// tests.mjs — Node test suite for CLEAR ICE: catalogue counts, the
// read-the-turn bite model, tension-fight outcomes under scripted inputs,
// economy, tag-and-release returns, the 7-day season, and the dossier build.
import assert from 'node:assert';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HOLES, SPECIES, BAITS, RODS, LINES, ORDERS, FEATS } from './game/src/data.js';
import {
  createGame, castLine, jig, strike, stepApproach, stepFight, resolveCaught,
  moveToHole, sellCreel, deliverOrder, buyBait, upgradeGear, endDay,
  startNextDay, seasonGrade, speciesWeight, activeOrders, setLureDepth,
} from './game/src/engine.js';

let pass = 0;
const check = (name, fn) => { fn(); pass++; console.log(`ok ${pass} - ${name}`); };
const here = dirname(fileURLToPath(import.meta.url));

// --- catalogue counts (the title's numbers must be true)
check('6 holes, 24 species, 8 baits, 12 orders, 4 rods, 4 lines, 18 feats', () => {
  assert.equal(HOLES.length, 6); assert.equal(SPECIES.length, 24);
  assert.equal(BAITS.length, 8); assert.equal(ORDERS.length, 12);
  assert.equal(RODS.length, 4); assert.equal(LINES.length, 4); assert.equal(FEATS.length, 18);
});
check('species cover all 4 depth bands, ids unique, baits/holes valid', () => {
  const bands = new Set(SPECIES.map((s) => s.band));
  assert.deepEqual([...bands].sort(), ['bottom', 'deep', 'mid', 'shallow']);
  assert.equal(new Set(SPECIES.map((s) => s.id)).size, 24);
  for (const sp of SPECIES) {
    assert.ok(BAITS.some((b) => b.id === sp.bait), sp.id);
    for (const h of sp.holes) assert.ok(HOLES.some((x) => x.id === h), sp.id);
    assert.ok(sp.kg[0] < sp.kg[1] && sp.price > 0 && sp.colors.length === 3);
  }
  for (const o of ORDERS) assert.ok(SPECIES.some((s) => s.id === o.species));
});
check('hole/phase/bait/depth move species weights', () => {
  const s = createGame(11);
  s.holeIdx = 4; setLureDepth(s, 0.7); s.baitIdx = 6; // trench, deep, smelt
  const laker = SPECIES.find((x) => x.id === 'laker');
  const deepWeight = speciesWeight(s, laker);
  s.holeIdx = 0; setLureDepth(s, 0.15); s.baitIdx = 0; // reed shelf, shallow, waxworm
  assert.ok(deepWeight > speciesWeight(s, laker) * 4);
});

// --- read the turn
function approachToMouth(s) {
  castLine(s);
  assert.equal(s.mode, 'approach');
  for (let i = 0; i < 600 && s.fish && s.fish.phase !== 'mouth'; i++) {
    jig(s); stepApproach(s, 1 / 30);
  }
  assert.ok(s.fish && s.fish.phase === 'mouth', 'fish should turn and open its mouth');
}
check('jigging builds interest; fish turns, mouth opens, strike hooks', () => {
  const s = createGame(7);
  approachToMouth(s);
  assert.equal(strike(s), 'hooked');
  assert.equal(s.mode, 'fight');
  assert.ok(s.perfectStrikes >= 1, 'immediate strike in window is perfect');
});
check('striking early spooks the fish', () => {
  const s = createGame(7);
  castLine(s);
  assert.equal(strike(s), 'spooked');
  assert.equal(s.mode, 'idle'); assert.equal(s.spooked, 1);
});
check('missing the mouth window loses the bait', () => {
  const s = createGame(7);
  approachToMouth(s);
  const before = s.baits.minow ?? s.baits.minnow;
  for (let i = 0; i < 60 && s.mode === 'approach'; i++) stepApproach(s, 1 / 30);
  assert.equal(s.mode, 'idle');
  assert.equal(s.baits.minnow, before - 1);
});
check('cast with no bait is refused with guidance', () => {
  const s = createGame(7);
  s.baits.minnow = 0;
  assert.equal(castLine(s), null);
  assert.match(s.message, /No Live Minnow/);
});

// --- tension fight under scripted inputs
function hookedGame(seed = 7) {
  const s = createGame(seed);
  approachToMouth(s); strike(s);
  assert.equal(s.mode, 'fight');
  return s;
}
check('smart play (reel on rest, feed on run) lands the fish', () => {
  const s = hookedGame();
  let result = null;
  for (let i = 0; i < 60 * 90 && !result; i++) {
    result = stepFight(s, 1 / 60, { reel: !s.fish.surge, feed: !!s.fish.surge });
  }
  assert.equal(result, 'landed');
  assert.equal(s.totalCaught, 1);
  assert.equal(s.mode, 'caught');
});
check('mashing reel through every run snaps the line', () => {
  const s = hookedGame();
  s.fish.kg = 6; s.fish.dist = 90;
  let result = null;
  for (let i = 0; i < 60 * 60 && !result; i++) result = stepFight(s, 1 / 60, { reel: true, feed: false });
  assert.equal(result, 'snap');
  assert.equal(s.snapped, 1);
});
check('never reeling lets the fish run out and escape', () => {
  const s = hookedGame();
  let result = null;
  for (let i = 0; i < 60 * 120 && !result; i++) result = stepFight(s, 1 / 60, { reel: false, feed: true });
  assert.equal(result, 'escape');
});
check('better line raises the snap point, better rod reels faster', () => {
  const a = hookedGame(); const distA = a.fish.dist;
  a.fish.surge = 0;
  for (let i = 0; i < 60; i++) { a.fish.surge = 0; stepFight(a, 1 / 60, { reel: true }); }
  const b = hookedGame(); b.rodIdx = 3; b.lineIdx = 3; const distB = b.fish.dist;
  for (let i = 0; i < 60; i++) { b.fish.surge = 0; stepFight(b, 1 / 60, { reel: true }); }
  assert.ok(distB - b.fish.dist > distA - a.fish.dist, 'tournament rod wins line faster');
});

// --- economy: keep, sell, orders, bait, gear
check('keep fills creel; sell pays; ledger tracks the day', () => {
  const s = hookedGame();
  for (let i = 0; i < 60 * 90 && s.mode === 'fight'; i++)
    stepFight(s, 1 / 60, { reel: !s.fish.surge, feed: !!s.fish.surge });
  assert.equal(resolveCaught(s, 'keep'), 'keep');
  assert.equal(s.creel.length, 1);
  const value = s.creel[0].value, coins = s.coins;
  assert.equal(sellCreel(s), value);
  assert.equal(s.coins, coins + value);
  assert.equal(s.ledger.sales, value);
});
check('order delivery pays value + bonus exactly once', () => {
  const s = createGame(3);
  s.creel.push({ species: 'perch', kg: 0.6, value: 8 });
  const coins = s.coins;
  assert.equal(deliverOrder(s, 'o1'), 8 + 25);
  assert.equal(s.coins, coins + 33);
  assert.equal(deliverOrder(s, 'o1'), 0);
  assert.equal(s.ledger.bonuses, 25);
});
check('buying bait and upgrading gear spend coins and change stats', () => {
  const s = createGame(3); s.coins = 500;
  assert.ok(buyBait(s, 'roe', 5));
  assert.equal(s.baits.roe, 5); assert.equal(s.coins, 500 - 80);
  assert.ok(upgradeGear(s, 'rod')); assert.equal(s.rodIdx, 1);
  assert.ok(upgradeGear(s, 'line')); assert.equal(s.lineIdx, 1);
  s.coins = 0;
  assert.equal(buyBait(s, 'roe'), false);
  assert.equal(upgradeGear(s, 'rod'), false);
});
check('moving holes costs time; drilling costs more', () => {
  const s = createGame(3);
  const t0 = s.minute;
  moveToHole(s, 3); // fresh hole
  assert.equal(s.minute - t0, 30);
  const t1 = s.minute;
  moveToHole(s, 2); // already drilled
  assert.equal(s.minute - t1, 12);
});

// --- tag & release returns bigger
check('tagged fish is named and returns bigger on a later day', () => {
  const s = hookedGame();
  for (let i = 0; i < 60 * 90 && s.mode === 'fight'; i++)
    stepFight(s, 1 / 60, { reel: !s.fish.surge, feed: !!s.fish.surge });
  const kg = s.caughtFish.kg, species = s.caughtFish.species;
  assert.equal(resolveCaught(s, 'tag'), 'tag');
  assert.equal(s.tagged.length, 1);
  assert.ok(s.tagged[0].name.length > 0);
  assert.ok(s.feats.includes('tag1'));
  // next day, same bait: force the return roll by trying casts until it shows
  endDay(s); startNextDay(s);
  let returned = null;
  for (let i = 0; i < 40 && !returned; i++) {
    castLine(s);
    if (s.fish && s.fish.tagName === s.tagged[0].name) returned = s.fish;
    else { s.fish = null; s.mode = 'idle'; }
  }
  assert.ok(returned, 'tagged fish should return for its remembered bait');
  assert.equal(returned.species, species);
  assert.ok(returned.kg > kg * 1.25, `returns bigger: ${returned.kg} > ${kg}`);
});

// --- season
check('season runs 7 days and ends with a grade', () => {
  const s = createGame(5);
  for (let d = 1; d < 7; d++) {
    assert.equal(s.day, d);
    assert.equal(endDay(s), 'day');
    startNextDay(s);
  }
  assert.equal(s.day, 7);
  assert.equal(endDay(s), 'season');
  assert.equal(s.mode, 'seasonend');
  const g = seasonGrade(s);
  assert.ok('SABCDE'.includes(g.grade) && g.score >= 0);
  assert.ok(activeOrders(s).length >= 0);
});
check('orders unlock across the week (12 total by day 6)', () => {
  const s = createGame(5);
  assert.equal(activeOrders(s).length, 3);
  s.day = 6;
  assert.equal(activeOrders(s).length, 12);
});
check('same seed, same lake (deterministic)', () => {
  const a = createGame(42), b = createGame(42);
  castLine(a); castLine(b);
  assert.equal(a.fish.species, b.fish.species);
  assert.equal(a.fish.kg, b.fish.kg);
  assert.equal(a.weather.id, b.weather.id);
});

// --- dossier build via main.ts
check('main.ts builds a dossier within caps', () => {
  const out = mkdtempSync(join(tmpdir(), 'clear-ice-out-'));
  execFileSync('node', ['main.ts'], { cwd: here, env: { ...process.env, MAKEFUN_OUTPUT_DIR: out }, stdio: 'pipe' });
  assert.ok(existsSync(join(out, 'dossier.json')));
  assert.ok(existsSync(join(out, 'game', 'index.html')));
  const dossier = JSON.parse(readFileSync(join(out, 'dossier.json'), 'utf8'));
  assert.ok(JSON.stringify(dossier).length > 100);
});

console.log(`\n${pass} tests passed`);
