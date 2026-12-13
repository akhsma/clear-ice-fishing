// engine.js — pure game logic for CLEAR ICE, no DOM, Node-testable.
// Systems: seeded RNG, spots & depth, the read-the-turn bite model, the
// tension fight, creel/shop economy, neighbour orders, tag-and-release
// returns, feats, and the 7-day season before the thaw.
import { HOLES, SPECIES, BAITS, RODS, LINES, ORDERS, FEATS, PHASES, WEATHERS, speciesById, fishValue } from './data.js';

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DAY_START = 300;   // 05:00
export const DAY_END = 1320;    // 22:00
export const CREEL_CAP = 10;
export const SEASON_DAYS = 7;
const TAG_NAMES = ['Biscuit', 'Captain', 'Mabel', 'Old Boots', 'Sister', 'Baron', 'Pudding', 'Widowmaker', 'Juniper', 'Turnip', 'Sarge', 'Lullaby'];

export function phaseOf(minute) {
  return PHASES.find((p) => minute >= p.from && minute < p.to) || PHASES[3];
}
export const clockText = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
export const iceCm = (day) => Math.round(58 - (day - 1) * 7.5); // 58cm -> 13cm by day 7

export function createGame(seed = 7) {
  const rng = makeRng(seed);
  const state = {
    seed, rng,
    day: 1, minute: DAY_START + 40, coins: 120,
    holeIdx: 2, drilled: [2], lureDepth: 0.55, // 0 = just under ice, 1 = mud
    baitIdx: 1, baits: { waxworm: 6, minnow: 6, spoon: 2, jig: 0, shrimp: 0, leech: 0, smelt: 0, roe: 0 },
    rodIdx: 0, lineIdx: 0,
    creel: [], totalCaught: 0, totalKept: 0, perfectStrikes: 0, snapped: 0, spooked: 0,
    log: {},            // speciesId -> {count, best}
    tagged: [],         // {name, species, kg, bait, dayTagged, returns}
    ordersDone: [],     // order ids delivered
    feats: [],          // feat ids unlocked
    ledger: { sales: 0, bonuses: 0, costs: 0 },
    seasonLedger: { sales: 0, bonuses: 0, costs: 0 },
    weather: WEATHERS[Math.floor(rng() * WEATHERS.length)],
    mode: 'idle',       // idle | approach | fight | caught | dayend | seasonend
    fish: null,         // current approach/fight fish
    caughtFish: null,
    message: 'Drill in. Jig the lure, read the turn, strike as the mouth opens.',
    paused: false, muted: false, frozen: false,
    events: [],         // transient strings the UI turns into sound/toasts
  };
  return state;
}

const emit = (s, e) => s.events.push(e);
export const hole = (s) => HOLES[s.holeIdx];
export const bait = (s) => BAITS[s.baitIdx];
export const rod = (s) => RODS[s.rodIdx];
export const line = (s) => LINES[s.lineIdx];
export const phase = (s) => phaseOf(s.minute);
export const activeOrders = (s) => ORDERS.filter((o) => o.day <= s.day && !s.ordersDone.includes(o.id));
export const speciesLogged = (s) => Object.keys(s.log).length;

function unlockFeat(s, id) {
  if (!s.feats.includes(id)) { s.feats.push(id); emit(s, `feat:${id}`); }
}
export function checkFeats(s) {
  const taggedReturns = s.tagged.reduce((n, t) => n + t.returns, 0);
  const best = Math.max(0, ...Object.values(s.log).map((l) => l.best));
  const rules = {
    first: s.totalCaught >= 1, ten: s.totalCaught >= 10, fifty: s.totalCaught >= 50, hundred: s.totalCaught >= 100,
    big5: best >= 5, big10: best >= 10,
    species10: speciesLogged(s) >= 10, species24: speciesLogged(s) >= 24,
    tag1: s.tagged.length >= 1, tag5: s.tagged.length >= 5,
    return1: taggedReturns >= 1, return3: taggedReturns >= 3,
    order1: s.ordersDone.length >= 1, order6: s.ordersDone.length >= 6, order12: s.ordersDone.length >= 12,
    rich: s.coins >= 1000, night: !!s.caughtAtNight, perfect: s.perfectStrikes >= 10,
  };
  for (const f of FEATS) if (rules[f.id]) unlockFeat(s, f.id);
}

// ---------------------------------------------------------------- time & spots
export function advanceTime(s, minutes) {
  s.minute += minutes;
  if (s.minute >= DAY_END && s.mode !== 'seasonend') {
    s.minute = DAY_END;
    if (s.mode !== 'fight' && s.mode !== 'caught') endDay(s);
  }
}

// Moving holes costs time; drilling a fresh hole costs more. Returns text.
export function moveToHole(s, idx) {
  if (idx === s.holeIdx || s.mode === 'fight' || s.mode === 'caught') return null;
  const fresh = !s.drilled.includes(idx);
  s.holeIdx = idx;
  if (fresh) s.drilled.push(idx);
  s.fish = null; s.mode = 'idle';
  advanceTime(s, fresh ? 30 : 12);
  s.message = fresh ? `Drilled ${HOLES[idx].name} — ${HOLES[idx].note}.` : `${HOLES[idx].name} — ${HOLES[idx].note}.`;
  emit(s, fresh ? 'drill' : 'move');
  return s.message;
}

export function setLureDepth(s, d) { s.lureDepth = Math.max(0.05, Math.min(0.98, d)); }
export const lureBand = (s) => (s.lureDepth < 0.3 ? 'shallow' : s.lureDepth < 0.58 ? 'mid' : s.lureDepth < 0.84 ? 'deep' : 'bottom');

// How strongly a species wants this hole / phase / bait / weather / depth.
export function speciesWeight(s, sp) {
  let w = sp.rarity === 'common' ? 10 : sp.rarity === 'uncommon' ? 5.5 : sp.rarity === 'rare' ? 2.2 : 0.7;
  if (sp.holes.includes(hole(s).id)) w *= 2.6;
  if (sp.band === hole(s).band) w *= 1.7;
  if (sp.band === lureBand(s)) w *= 2.2; else w *= 0.35;
  if (sp.phase === phase(s).id) w *= 2.0;
  if (sp.bait === bait(s).id) w *= 2.4;
  if (bait(s).bands.includes(sp.band)) w *= 1.3;
  if (s.weather.band === sp.band) w *= s.weather.mult;
  if (bait(s).id === 'jig' && (phase(s).id === 'dusk' || phase(s).id === 'night')) w *= 1.5;
  return w;
}

// ---------------------------------------------------------------- approach: read the turn
// A fish arrives and circles the jig. Interest builds while you jig; the fish
// then TURNS toward the lure (telegraph) and its MOUTH OPENS — strike then.
// Strike early and you spook it; strike late and it mouths the bait and goes.
export function castLine(s) {
  if (s.mode === 'fight' || s.mode === 'caught' || s.mode === 'dayend' || s.mode === 'seasonend') return null;
  if ((s.baits[bait(s).id] || 0) <= 0) { s.message = `No ${bait(s).name} left — buy more in the shop (T).`; emit(s, 'deny'); return null; }
  // A tagged fish that remembers this bait may come back, bigger.
  const returner = s.tagged.find((t) => t.dayTagged < s.day && t.bait === bait(s).id && !t.inCreel);
  let sp, kg, tag = null;
  if (returner && s.rng() < 0.45) {
    sp = speciesById(returner.species);
    kg = +(returner.kg * (1.3 + s.rng() * 0.25)).toFixed(2); // returns bigger
    tag = returner;
  } else {
    const weights = SPECIES.map((x) => speciesWeight(s, x));
    const total = weights.reduce((a, b) => a + b, 0);
    let roll = s.rng() * total; sp = SPECIES[0];
    for (let i = 0; i < SPECIES.length; i++) { roll -= weights[i]; if (roll <= 0) { sp = SPECIES[i]; break; } }
    const skew = Math.pow(s.rng(), 1.6); // most fish modest, few giants
    kg = +(sp.kg[0] + skew * (sp.kg[1] - sp.kg[0])).toFixed(2);
  }
  s.fish = {
    species: sp.id, kg, tagName: tag ? tag.name : null, tagRef: tag,
    phase: 'circle', t: 0, angle: s.rng() * Math.PI * 2, radius: 190, dir: s.rng() < 0.5 ? 1 : -1,
    interest: tag ? 0.45 : 0.12, mouth: 0, turnT: 0, jigPulse: 0, x: 0, y: 0, heading: 0,
    patience: 14 + s.rng() * 10,
  };
  s.mode = 'approach';
  s.message = tag ? `Something familiar circles… ${tag.name} remembers your ${bait(s).name}.` : 'A shadow circles the jig. Keep it moving…';
  emit(s, 'cast');
  return s.fish;
}

export function jig(s) {
  if (s.mode !== 'approach' || !s.fish) return;
  s.fish.jigPulse = 1;
  s.fish.interest = Math.min(1, s.fish.interest + 0.09 * rod(s).jig * bait(s).power);
  emit(s, 'jig');
}

// dt seconds; input unused here (jig/strike are discrete calls).
export function stepApproach(s, dt) {
  const f = s.fish; if (!f || s.mode !== 'approach') return;
  f.t += dt;
  f.jigPulse = Math.max(0, f.jigPulse - dt * 3);
  const sp = speciesById(f.species);
  if (f.phase === 'circle') {
    f.angle += f.dir * dt * (0.9 + f.interest * 0.9);
    f.radius += ((195 - f.interest * 105) - f.radius) * Math.min(1, dt * 1.6);
    f.interest = Math.max(0.05, f.interest - dt * 0.012); // interest cools if you stop jigging
    f.mouth = Math.max(0, f.mouth - dt * 4);
    if (f.interest >= 0.92) { f.phase = 'turn'; f.turnT = 0; s.message = 'It turns toward the jig…'; emit(s, 'turn'); }
    else if (f.t > f.patience) { spookFish(s, 'It lost interest and slid away. Jig more, or change bait.'); }
  } else if (f.phase === 'turn') {
    f.turnT += dt;
    f.radius += (58 - f.radius) * Math.min(1, dt * 3.2);
    f.mouth = Math.min(1, f.turnT / 0.55); // mouth opens as it turns in
    if (f.turnT >= 0.55) { f.phase = 'mouth'; f.turnT = 0; s.message = 'MOUTH OPEN — STRIKE! (Space / click)'; emit(s, 'bite'); }
  } else if (f.phase === 'mouth') {
    f.turnT += dt;
    f.mouth = 1;
    f.radius += (44 - f.radius) * Math.min(1, dt * 4);
    if (f.turnT > 0.85) { // window missed: it mouths the bait and is gone, bait lost
      s.baits[bait(s).id] = Math.max(0, (s.baits[bait(s).id] || 0) - 1);
      spookFish(s, 'Too late — it mouthed the bait and vanished. Watch the turn.');
    }
  }
  // position on the orbit around the lure (lure at 0,0 in fish-space)
  const squash = 0.42;
  f.x = Math.cos(f.angle) * f.radius;
  f.y = Math.sin(f.angle) * f.radius * squash;
  f.heading = Math.atan2(Math.cos(f.angle) * squash * f.dir, -Math.sin(f.angle) * f.dir);
  if (f.phase === 'turn' || f.phase === 'mouth') {
    const toLure = Math.atan2(-f.y, -f.x);
    let d = toLure - f.heading;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    f.heading += d * Math.min(1, dt * (f.phase === 'mouth' ? 10 : 5));
  }
  void sp;
}

function spookFish(s, why) {
  s.spooked++;
  s.fish = null; s.mode = 'idle'; s.message = why;
  emit(s, 'spook');
  advanceTime(s, 4);
}

// Strike! Perfect in the mouth window, a gamble mid-turn, a spook if early.
export function strike(s) {
  const f = s.fish;
  if (s.mode !== 'approach' || !f) return null;
  if (f.phase === 'mouth') {
    const perfect = f.turnT < 0.45;
    if (perfect) s.perfectStrikes++;
    return hookFish(s, perfect);
  }
  if (f.phase === 'turn' && f.turnT > 0.34) {
    if (s.rng() < 0.55) return hookFish(s, false);
    spookFish(s, 'Struck on the turn — it flinched away. Wait for the mouth.');
    return 'spooked';
  }
  spookFish(s, 'Too early! It spooked. Read the turn, strike as the mouth opens.');
  return 'spooked';
}

function hookFish(s, perfect) {
  const f = s.fish; const sp = speciesById(f.species);
  s.mode = 'fight';
  f.phase = 'fight';
  f.dist = 40 + f.kg * 2.0;              // metres of line out; land at <= 0
  f.tension = 34;
  f.stamina = 0.55 + sp.fight * 0.45 + f.kg * 0.06;
  f.surge = 0; f.surgeT = 0.8 + s.rng() * 0.8; f.surgeDir = s.rng() < 0.5 ? -1 : 1;
  f.xOff = 0; f.overT = 0; f.perfect = perfect;
  s.message = `${perfect ? 'PERFECT STRIKE! ' : 'Hooked! '}${sp.name} on the line — reel when it rests, feed line on the run!`;
  emit(s, perfect ? 'perfect' : 'hook');
  return 'hooked';
}

// ---------------------------------------------------------------- fight: tension
// Hold to reel: line comes in, tension climbs — fastest while the fish runs.
// Release to rest the line; hold S / ↓ to feed line and dump tension fast.
// Snap if tension stays past the line's limit; escape if it runs you out.
export function stepFight(s, dt, input = {}) {
  const f = s.fish; if (!f || s.mode !== 'fight') return null;
  const sp = speciesById(f.species);
  f.surgeT -= dt;
  if (f.surgeT <= 0) {
    f.surge = f.surge > 0 ? 0 : (0.7 + s.rng() * 0.6) * Math.min(1, f.stamina + 0.25);
    f.surgeT = f.surge > 0 ? 0.9 + s.rng() * 1.0 : 1.0 + s.rng() * 1.2;
    if (f.surge > 0) { f.surgeDir = s.rng() < 0.5 ? -1 : 1; emit(s, 'surge'); }
  }
  const run = f.surge * sp.fight;
  f.xOff += f.surgeDir * run * dt * 130;
  f.xOff *= Math.pow(0.55, dt);
  f.xOff = Math.max(-260, Math.min(260, f.xOff));
  f.stamina = Math.max(0.12, f.stamina - dt * (input.reel && !f.surge ? 0.055 : 0.02));

  const tensionRate = line(s).tension;
  if (input.feed) {
    f.tension -= 95 * dt;
    f.dist += (3.5 + run * 4) * dt;
  } else if (input.reel) {
    f.dist -= 16.5 * rod(s).reel * (f.surge ? 0.32 : 1) * dt;
    f.tension += (f.surge ? 46 * run : 13) * tensionRate * dt;
    if (Math.random === null) void 0;
  } else {
    f.tension -= 26 * dt;
    f.dist += run * 8.5 * dt;
  }
  f.tension = Math.max(0, f.tension);
  const snapAt = line(s).snap;
  if (f.tension >= snapAt) {
    f.overT += dt;
    if (f.overT > 0.55) return loseFight(s, 'snap');
  } else f.overT = Math.max(0, f.overT - dt * 2);
  if (f.dist >= 105) return loseFight(s, 'escape');
  if (f.dist <= 0) return landFish(s);
  return null;
}

function loseFight(s, how) {
  const sp = speciesById(s.fish.species);
  if (how === 'snap') { s.snapped++; s.baits[bait(s).id] = Math.max(0, (s.baits[bait(s).id] || 0) - 1); }
  s.message = how === 'snap'
    ? `SNAP! The ${sp.name} took your ${bait(s).name}. Feed line on its run.`
    : `It ran you out — the ${sp.name} is gone under the ice.`;
  s.fish = null; s.mode = 'idle';
  emit(s, how);
  advanceTime(s, 6);
  return how;
}

export function landFish(s) {
  const f = s.fish; const sp = speciesById(f.species);
  s.totalCaught++;
  if (phase(s).id === 'night') s.caughtAtNight = true;
  const entry = s.log[f.species] || (s.log[f.species] = { count: 0, best: 0 });
  entry.count++; entry.best = Math.max(entry.best, f.kg);
  if (f.tagRef) { f.tagRef.returns++; f.tagRef.kg = f.kg; }
  s.caughtFish = { species: f.species, kg: f.kg, value: fishValue(f.species, f.kg), tagName: f.tagName, tagRef: f.tagRef, perfect: f.perfect };
  s.fish = null; s.mode = 'caught';
  s.message = `${sp.name} landed — ${f.kg.toFixed(2)} kg, worth ${s.caughtFish.value} coins. Keep it, or tag & release?`;
  emit(s, 'land');
  checkFeats(s);
  return 'landed';
}

// Caught-fish choices: keep (creel), tag & release (named, returns bigger),
// or plain release. Bait is consumed on a landed fish either way.
export function resolveCaught(s, choice) {
  const c = s.caughtFish; if (!c) return null;
  s.baits[bait(s).id] = Math.max(0, (s.baits[bait(s).id] || 0) - 1);
  let result = choice;
  if (choice === 'keep') {
    if (s.creel.length >= CREEL_CAP) { s.message = 'Creel is full (10). Sell in the shop first — or release it.'; emit(s, 'deny'); return 'full'; }
    s.creel.push({ species: c.species, kg: c.kg, value: c.value, tagName: c.tagName });
    s.totalKept++;
    if (c.tagRef) c.tagRef.inCreel = true;
    const order = activeOrders(s).find((o) => o.species === c.species && c.kg >= o.minKg);
    s.message = order
      ? `Kept. ${order.who} wants exactly this — deliver it in the shop for +${order.bonus}.`
      : `Kept in the creel (${s.creel.length}/${CREEL_CAP}).`;
    emit(s, 'keep');
  } else if (choice === 'tag') {
    if (c.tagRef) { c.tagRef.kg = c.kg; c.tagRef.bait = bait(s).id; c.tagRef.dayTagged = s.day; s.message = `${c.tagRef.name} released again, bigger still. It remembers your ${bait(s).name}.`; }
    else {
      const name = TAG_NAMES[s.tagged.length % TAG_NAMES.length] + (s.tagged.length >= TAG_NAMES.length ? ` ${Math.floor(s.tagged.length / TAG_NAMES.length) + 1}` : '');
      s.tagged.push({ name, species: c.species, kg: c.kg, bait: bait(s).id, dayTagged: s.day, returns: 0 });
      s.message = `Tagged “${name}” and released. It will return on a later day, bigger, remembering your ${bait(s).name}.`;
    }
    emit(s, 'tag');
  } else {
    s.message = 'Released back through the hole.';
    emit(s, 'release');
  }
  s.caughtFish = null; s.mode = 'idle';
  advanceTime(s, 7);
  checkFeats(s);
  return result;
}

// ---------------------------------------------------------------- economy
export function sellCreel(s) {
  if (!s.creel.length) { emit(s, 'deny'); return 0; }
  let total = 0;
  for (const f of s.creel) total += f.value;
  s.creel = [];
  s.coins += total; s.ledger.sales += total; s.seasonLedger.sales += total;
  emit(s, 'coin'); checkFeats(s);
  return total;
}

export function deliverOrder(s, orderId) {
  const order = ORDERS.find((o) => o.id === orderId);
  if (!order || s.ordersDone.includes(orderId) || order.day > s.day) return 0;
  const idx = s.creel.findIndex((f) => f.species === order.species && f.kg >= order.minKg);
  if (idx < 0) { emit(s, 'deny'); return 0; }
  const [fish] = s.creel.splice(idx, 1);
  const pay = fish.value + order.bonus;
  s.coins += pay; s.ledger.sales += fish.value; s.ledger.bonuses += order.bonus;
  s.seasonLedger.sales += fish.value; s.seasonLedger.bonuses += order.bonus;
  s.ordersDone.push(orderId);
  s.message = `${order.who} paid ${pay} coins (${fish.value} + ${order.bonus} bonus).`;
  emit(s, 'order'); checkFeats(s);
  return pay;
}

export function buyBait(s, baitId, qty = 5) {
  const b = BAITS.find((x) => x.id === baitId);
  const cost = b.price * qty;
  if (s.coins < cost) { emit(s, 'deny'); return false; }
  s.coins -= cost; s.ledger.costs += cost; s.seasonLedger.costs += cost;
  s.baits[baitId] = (s.baits[baitId] || 0) + qty;
  emit(s, 'coin');
  return true;
}

export function upgradeGear(s, kind) {
  const list = kind === 'rod' ? RODS : LINES;
  const idx = kind === 'rod' ? s.rodIdx : s.lineIdx;
  if (idx >= list.length - 1) { emit(s, 'deny'); return false; }
  const next = list[idx + 1];
  if (s.coins < next.price) { emit(s, 'deny'); return false; }
  s.coins -= next.price; s.ledger.costs += next.price; s.seasonLedger.costs += next.price;
  if (kind === 'rod') s.rodIdx++; else s.lineIdx++;
  s.message = `${next.name} fitted — ${next.note}.`;
  emit(s, 'upgrade');
  return true;
}

// ---------------------------------------------------------------- day & season
export function endDay(s) {
  if (s.day >= SEASON_DAYS) { s.mode = 'seasonend'; emit(s, 'seasonend'); return 'season'; }
  s.mode = 'dayend';
  emit(s, 'dayend');
  return 'day';
}

export function startNextDay(s) {
  s.day++; s.minute = DAY_START + 40;
  s.ledger = { sales: 0, bonuses: 0, costs: 0 };
  s.weather = WEATHERS[Math.floor(s.rng() * WEATHERS.length)];
  s.fish = null; s.caughtFish = null; s.mode = 'idle';
  s.message = `Day ${s.day} of 7 — ice ${iceCm(s.day)} cm, ${s.weather.name.toLowerCase()} (${s.weather.note}). ${SEASON_DAYS - s.day} days to the thaw.`;
  emit(s, 'newday');
}

export function seasonScore(s) {
  return s.coins + speciesLogged(s) * 40 + s.ordersDone.length * 90
    + s.tagged.reduce((n, t) => n + t.returns, 0) * 60 + s.totalCaught * 4;
}
export function seasonGrade(s) {
  const score = seasonScore(s);
  if (score >= 2600) return { grade: 'S', title: 'Thaw Legend', score };
  if (score >= 1900) return { grade: 'A', title: 'Ice Master', score };
  if (score >= 1300) return { grade: 'B', title: 'Village Larder', score };
  if (score >= 800) return { grade: 'C', title: 'Steady Hand', score };
  if (score >= 400) return { grade: 'D', title: 'Cold Fingers', score };
  return { grade: 'E', title: 'The Lake Keeps Its Secrets', score };
}

export { HOLES, SPECIES, BAITS, RODS, LINES, ORDERS, FEATS };
