// main.js — input, HUD, overlays (log / shop / help / caught / day-end /
// season-end) and the frame loop. Logic lives in engine.js, art in render.js.
import {
  createGame, castLine, jig, strike, stepApproach, stepFight, resolveCaught,
  moveToHole, setLureDepth, sellCreel, deliverOrder, buyBait, upgradeGear,
  endDay, startNextDay, seasonGrade, activeOrders, speciesLogged, phase,
  hole, bait, rod, line, clockText, iceCm, advanceTime, CREEL_CAP,
} from './engine.js';
import { HOLES, SPECIES, BAITS, RODS, LINES, ORDERS, FEATS, speciesById } from './data.js';
import { drawScene, holeX, W, H } from './render.js';
import { ensureAudio, setMuted, playEvent } from './audio.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
let s = createGame(seed);
let started = false;
let overlay = null; // log | shop | help | caught | dayend | seasonend | pause
const input = { reel: false, feed: false };
let reelClickT = 0;

const shotName = params.get('shot');
if (shotName) { overlay = applyShot(s, shotName); started = true; }

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const el = (id) => document.getElementById(id);

// fit the 1280x720 stage into the window
function fit() {
  const k = Math.min(innerWidth / W, innerHeight / H);
  el('stage').style.transform = `translate(-50%,-50%) scale(${k})`;
}
addEventListener('resize', fit); fit();

// ---------------------------------------------------------------- HUD
function renderHud() {
  const ph = phase(s);
  el('hud').innerHTML = `
    <div class="brand">CLEAR <span>ICE</span></div>
    <div class="stat"><b>Day ${s.day} / 7</b><small>${7 - s.day} TO THAW · ICE ${iceCm(s.day)} CM</small></div>
    <div class="stat"><b>${clockText(s.minute)} ${ph.name}</b><small>${s.weather.name.toUpperCase()}</small></div>
    <div class="stat"><b>${hole(s).name}</b><small>${hole(s).depth} M · ${hole(s).band.toUpperCase()}</small></div>
    <div class="stat big"><b>🐟 ${s.totalCaught}</b><small>FISH CAUGHT</small></div>
    <div class="stat"><b>${s.creel.length} / ${CREEL_CAP}</b><small>IN CREEL</small></div>
    <div class="stat"><b>${speciesLogged(s)} / 24</b><small>SPECIES LOGGED</small></div>
    <div class="stat coins"><b>◉ ${s.coins}</b><small>COINS</small></div>`;
  const orders = activeOrders(s).slice(0, 4);
  const net = s.ledger.sales + s.ledger.bonuses - s.ledger.costs;
  el('rail').innerHTML = `
    <h3>NEIGHBOUR ORDERS (${s.ordersDone.length}/12)</h3>
    ${orders.length ? orders.map((o) => {
      const ready = s.creel.some((f) => f.species === o.species && f.kg >= o.minKg);
      return `<div class="order"><b>${o.who}:</b> ${speciesById(o.species).name} ≥ ${o.minKg} kg
        <span class="pay">+${o.bonus} bonus</span>${ready ? ' <span class="ready">✓ IN CREEL</span>' : ''}</div>`;
    }).join('') : '<div class="order">All orders filled. The village eats well.</div>'}
    <hr>
    <div class="mini"><b>Today:</b> sold ${s.ledger.sales} · bonuses ${s.ledger.bonuses} · spent ${s.ledger.costs}
      → <b style="color:${net >= 0 ? '#7fe8a8' : '#ff9a7a'}">${net >= 0 ? '+' : ''}${net}</b></div>
    <div class="mini"><b>Tagged &amp; free:</b> ${s.tagged.length ? s.tagged.map((t) => `${t.name} (${t.returns}× back)`).join(', ') : 'none yet'}</div>`;
  el('toast').textContent = s.message;
  el('toast').style.display = overlay ? 'none' : 'block';
  el('rail').style.display = overlay ? 'none' : 'block';
  const primary = s.mode === 'idle' ? 'CAST (Space)'
    : s.mode === 'approach' ? 'STRIKE! (Space)'
    : s.mode === 'fight' ? 'HOLD TO REEL' : '…';
  el('bottom').innerHTML = `
    ${BAITS.map((b, i) => `<button class="bait ${i === s.baitIdx ? 'sel' : ''} ${(s.baits[b.id] || 0) === 0 ? 'empty' : ''}"
      data-bait="${i}" title="${b.name} — ${b.note}">${{ waxworm: 'Waxworm', minnow: 'Minnow', spoon: 'Spoon', jig: 'Glow Jig', shrimp: 'Shrimp', leech: 'Leech', smelt: 'Smelt', roe: 'Roe' }[b.id]}<small>× ${s.baits[b.id] || 0}</small></button>`).join('')}
    <button id="btn-primary" class="primary">${primary}</button>
    <button id="btn-jig">JIG (W)</button>
    <button id="btn-log">LOG (L)</button>
    <button id="btn-shop">SHOP (T)</button>
    <button id="btn-help">? (H)</button>
    <button id="btn-mute">${s.muted ? '🔇' : '🔊'}</button>
    <div id="hint">A/D holes<br>↑↓ depth</div>`;
  el('bottom').querySelectorAll('[data-bait]').forEach((b) => b.onclick = () => { s.baitIdx = Number(b.dataset.bait); refresh(); });
  el('btn-primary').onclick = primaryAction;
  el('btn-jig').onclick = () => { ensureAudio(s.muted); jig(s); };
  el('btn-log').onclick = () => openOverlay('log');
  el('btn-shop').onclick = () => openOverlay('shop');
  el('btn-help').onclick = () => openOverlay('help');
  el('btn-mute').onclick = toggleMute;
}

function ledgerHtml(l, title) {
  const net = l.sales + l.bonuses - l.costs;
  return `<h4>${title}</h4><div class="ledger">
    Fish sold <b>+${l.sales}</b><br>Order bonuses <b>+${l.bonuses}</b><br>
    Bait &amp; gear <b>−${l.costs}</b><br>
    <div class="net">Net worth of the day <b>${net >= 0 ? '+' : ''}${net} coins</b></div></div>`;
}

// ---------------------------------------------------------------- overlays
function openOverlay(name) { overlay = name; renderOverlay(); renderHud(); }
function closeOverlay() { overlay = null; renderOverlay(); renderHud(); }

function renderOverlay() {
  const box = el('overlay');
  if (!overlay) { box.className = ''; box.innerHTML = ''; return; }
  box.className = 'open';
  if (overlay === 'log') box.innerHTML = logHtml();
  else if (overlay === 'shop') box.innerHTML = shopHtml();
  else if (overlay === 'help') box.innerHTML = helpHtml();
  else if (overlay === 'caught') box.innerHTML = caughtHtml();
  else if (overlay === 'dayend') box.innerHTML = dayEndHtml();
  else if (overlay === 'seasonend') box.innerHTML = seasonEndHtml();
  else if (overlay === 'pause') box.innerHTML = `<div class="panel center"><h2>PAUSED</h2>
    <p class="sub">The ice waits. Press P or tap below to fish on.</p>
    <div class="actions"><button class="primary" data-act="resume">RESUME</button></div></div>`;
  box.querySelectorAll('[data-act]').forEach((b) => b.onclick = () => overlayAction(b.dataset.act, b.dataset.arg));
}

function logHtml() {
  const speciesRows = SPECIES.map((sp) => {
    const e = s.log[sp.id];
    return `<div class="row ${e ? '' : 'missing'}"><div class="dot" style="background:${sp.colors[0]}"></div>
      <div class="grow">${e ? sp.name : '???'} <small>${sp.band} · ${sp.phase} · ${BAITS.find((b) => b.id === sp.bait).name}</small></div>
      <b>${e ? `×${e.count}<br>${e.best.toFixed(2)}kg` : sp.rarity}</b></div>`;
  }).join('');
  const taggedRows = s.tagged.length ? s.tagged.map((t) =>
    `<div class="row"><div class="grow"><b>“${t.name}”</b> ${speciesById(t.species).name}
     <small>tagged day ${t.dayTagged} on ${BAITS.find((b) => b.id === t.bait).name} · returns bigger, remembers the bait</small></div>
     <b>${t.kg.toFixed(2)} kg · ${t.returns}× back</b></div>`).join('')
    : '<div class="row">No tagged fish yet — tag &amp; release a catch and it returns bigger.</div>';
  const featRows = FEATS.map((f) => `<div class="row ${s.feats.includes(f.id) ? '' : 'missing'}">
    <div class="grow">${s.feats.includes(f.id) ? '🏅' : '○'} ${f.name} <small>${f.hint}</small></div></div>`).join('');
  return `<div class="panel wide compact"><h2>THE LOG <span>— ${speciesLogged(s)}/24 species · ${s.totalCaught} caught</span></h2>
    <p class="sub">Every fish counted. Tagged fish are named, return on later days bigger, and remember your bait.</p>
    <div class="cols"><div style="flex:1.7"><h4>SPECIES CODEX (24) — band · hour · favourite bait</h4><div class="grid" style="grid-template-columns:1fr 1fr 1fr;gap:2px 18px">${speciesRows}</div></div>
    <div><h4>TAGGED &amp; FREE (${s.tagged.length})</h4>${taggedRows}
    <h4>FEATS (${s.feats.length}/18)</h4><div class="grid" style="grid-template-columns:1fr 1fr 1fr;gap:2px 14px">${featRows}</div></div></div>
    <div class="actions"><button class="primary" data-act="close">BACK TO THE ICE (L)</button></div></div>`;
}

function shopHtml() {
  const creelValue = s.creel.reduce((n, f) => n + f.value, 0);
  const baitRows = BAITS.map((b) => `<div class="row"><div class="dot" style="background:${b.color}"></div>
    <div class="grow" title="${b.note}">${b.name} <small>have ${s.baits[b.id] || 0} · ${b.note}</small></div>
    <button data-act="buy" data-arg="${b.id}" ${s.coins < b.price * 5 ? 'disabled' : ''}>×5 · ${b.price * 5}◉</button></div>`).join('');
  const orderRows = activeOrders(s).map((o) => {
    const ready = s.creel.some((f) => f.species === o.species && f.kg >= o.minKg);
    return `<div class="row"><div class="grow"><b>${o.who}</b> — ${speciesById(o.species).name} ≥ ${o.minKg} kg
      <small>“${o.text}” · bonus +${o.bonus}</small></div>
      <button data-act="deliver" data-arg="${o.id}" ${ready ? '' : 'disabled'}>${ready ? 'DELIVER' : 'not in creel'}</button></div>`;
  }).join('') || '<div class="row">All 12 orders filled.</div>';
  const nextRod = RODS[s.rodIdx + 1], nextLine = LINES[s.lineIdx + 1];
  return `<div class="panel wide compact"><h2>THE HUT SHOP <span>— ${s.coins} coins</span></h2>
    <div class="cols"><div>
      <h4>CREEL (${s.creel.length}/${CREEL_CAP}) — worth ${creelValue}◉</h4>
      ${s.creel.length ? s.creel.map((f) => `<div class="row"><div class="dot" style="background:${speciesById(f.species).colors[0]}"></div>
        <div class="grow">${f.tagName ? `“${f.tagName}” ` : ''}${speciesById(f.species).name}</div><b>${f.kg.toFixed(2)} kg · ${f.value}◉</b></div>`).join('')
        : '<div class="row">Empty. The lake is waiting.</div>'}
      <div class="actions" style="justify-content:flex-start"><button class="primary" data-act="sell" ${s.creel.length ? '' : 'disabled'}>SELL CREEL +${creelValue}◉</button></div>
      ${ledgerHtml(s.ledger, 'WHAT TODAY WAS WORTH')}
      <h4>GEAR</h4>
      <div class="row"><div class="grow">Rod: <b>${rod(s).name}</b><small>${rod(s).note}</small></div>
        ${nextRod ? `<button data-act="rod" ${s.coins < nextRod.price ? 'disabled' : ''}>${nextRod.name} · ${nextRod.price}◉</button>` : '<b>best</b>'}</div>
      <div class="row"><div class="grow">Line: <b>${line(s).name}</b><small>${line(s).note} · snaps at ${line(s).snap}</small></div>
        ${nextLine ? `<button data-act="line" ${s.coins < nextLine.price ? 'disabled' : ''}>${nextLine.name} · ${nextLine.price}◉</button>` : '<b>best</b>'}</div>
    </div><div>
      <h4>ORDERS (${s.ordersDone.length}/12 filled)</h4>${orderRows}
      <h4>BAITS (8)</h4><div class="grid">${baitRows}</div>
    </div></div>
    <div class="actions"><button class="primary" data-act="close">BACK TO THE ICE (T)</button>
    <button data-act="endday">END DAY ${s.day} →</button></div></div>`;
}

function helpHtml() {
  return `<div class="panel"><h2>HOW TO FISH <span>CLEAR ICE</span></h2>
    <p class="sub">Seven days before the thaw. The ice thins, cracks spread, and every fish remembers.</p>
    <div class="cols"><div>
      <h4>READ THE TURN</h4>
      <div class="row"><div class="grow">1 · Pick a hole (<kbd>A</kbd>/<kbd>D</kbd> or click) and a depth (<kbd>↑</kbd>/<kbd>↓</kbd>). Species hold at their band, hole, hour and bait.</div></div>
      <div class="row"><div class="grow">2 · <kbd>Space</kbd> casts. Tap <kbd>W</kbd> to jig — the ring fills as the fish circles closer.</div></div>
      <div class="row"><div class="grow">3 · It <b>turns</b> toward the jig and its <b>mouth opens</b>. Strike (<kbd>Space</kbd>/click) in that window. Early spooks it; late loses the bait.</div></div>
      <h4>THE FIGHT</h4>
      <div class="row"><div class="grow">Hold <kbd>Space</kbd> to reel when it rests. On its run, release — or hold <kbd>S</kbd> to feed line and dump tension. Red zone snaps the line.</div></div>
    </div><div>
      <h4>THE SEASON</h4>
      <div class="row"><div class="grow"><b>Tag &amp; release</b> names a fish. It returns on a later day, bigger, remembering your bait — re-catch it for the log.</div></div>
      <div class="row"><div class="grow">Fill <b>12 neighbour orders</b>, sell the creel, upgrade 4 rods and 4 lines in the hut shop (<kbd>T</kbd>).</div></div>
      <div class="row"><div class="grow">Dawn, midday, dusk and night move the fish; weather fronts move whole depth bands. Watch the rail.</div></div>
      <div class="row"><div class="grow"><kbd>L</kbd> log · <kbd>T</kbd> shop · <kbd>H</kbd> help · <kbd>P</kbd> pause · <kbd>M</kbd> mute · <kbd>1–6</kbd> holes · <kbd>B</kbd> cycle bait</div></div>
    </div></div>
    <div class="actions"><button class="primary" data-act="close">FISH (H)</button></div></div>`;
}

function caughtHtml() {
  const c = s.caughtFish; if (!c) return '';
  const sp = speciesById(c.species);
  const order = activeOrders(s).find((o) => o.species === c.species && c.kg >= o.minKg);
  return `<div class="panel center" style="width:680px">
    <h2>${c.perfect ? 'PERFECT STRIKE! ' : ''}${c.tagName ? `“${c.tagName}” IS BACK!` : sp.name.toUpperCase()}</h2>
    <p class="sub" style="font-size:21px"><b>${c.kg.toFixed(2)} kg</b> · worth <b>${c.value} coins</b> · ${sp.note}
    ${order ? `<br><span style="color:#7fe8a8">${order.who} ordered this — keep it, deliver in the shop for +${order.bonus}.</span>` : ''}
    <br>Caught so far: <b>${s.totalCaught}</b> · creel ${s.creel.length}/${CREEL_CAP}</p>
    <div class="actions">
      <button class="primary" data-act="keep">KEEP IN CREEL</button>
      <button data-act="tag">TAG &amp; RELEASE</button>
      <button data-act="release">RELEASE</button>
    </div>
    <p class="sub" style="margin-top:12px">Tagged fish return on later days, bigger, remembering your ${bait(s).name}.</p></div>`;
}

function dayEndHtml() {
  return `<div class="panel center" style="width:720px"><h2>DAY ${s.day} DONE <span>— ice ${iceCm(s.day)} cm</span></h2>
    <p class="sub">Unsold fish keep in the creel overnight. ${7 - s.day} day${7 - s.day === 1 ? '' : 's'} to the thaw.</p>
    <div style="text-align:left;max-width:460px;margin:0 auto">${ledgerHtml(s.ledger, 'WHAT THE DAY WAS WORTH')}</div>
    <p class="sub" style="margin-top:12px">Caught ${s.totalCaught} · species ${speciesLogged(s)}/24 · orders ${s.ordersDone.length}/12 · coins ${s.coins}</p>
    <div class="actions"><button class="primary" data-act="nextday">START DAY ${s.day + 1} →</button></div></div>`;
}

function seasonEndHtml() {
  const g = seasonGrade(s);
  return `<div class="panel center" style="width:760px"><h2>THE THAW COMES</h2>
    <div class="biggrade">${g.grade}</div>
    <p class="sub" style="font-size:24px"><b>${g.title}</b> · score ${g.score}</p>
    <div style="text-align:left;max-width:480px;margin:0 auto">${ledgerHtml(s.seasonLedger, 'THE WHOLE SEASON')}</div>
    <p class="sub" style="margin-top:12px">${s.totalCaught} fish caught · ${speciesLogged(s)}/24 species · ${s.ordersDone.length}/12 orders ·
    ${s.tagged.length} tagged, ${s.tagged.reduce((n, t) => n + t.returns, 0)} came back · feats ${s.feats.length}/18 · ${s.coins} coins</p>
    <div class="actions"><button class="primary" data-act="again">FISH ANOTHER SEASON</button></div></div>`;
}

function overlayAction(act, arg) {
  ensureAudio(s.muted);
  if (act === 'close' || act === 'resume') closeOverlay();
  else if (act === 'sell') { sellCreel(s); refresh(); }
  else if (act === 'buy') { buyBait(s, arg); refresh(); }
  else if (act === 'deliver') { deliverOrder(s, arg); refresh(); }
  else if (act === 'rod') { upgradeGear(s, 'rod'); refresh(); }
  else if (act === 'line') { upgradeGear(s, 'line'); refresh(); }
  else if (act === 'keep' || act === 'tag' || act === 'release') {
    const r = resolveCaught(s, act);
    if (r !== 'full') closeOverlay(); else refresh();
  }
  else if (act === 'endday') { const r = endDay(s); openOverlay(r === 'season' ? 'seasonend' : 'dayend'); }
  else if (act === 'nextday') { startNextDay(s); closeOverlay(); }
  else if (act === 'again') { s = createGame(seed + 1 + Math.floor(Math.random() * 999)); closeOverlay(); }
  drainEvents();
}

function refresh() { renderHud(); if (overlay) renderOverlay(); }

// ---------------------------------------------------------------- actions & input
function primaryAction() {
  ensureAudio(s.muted);
  if (!started || overlay) return;
  if (s.mode === 'idle') castLine(s);
  else if (s.mode === 'approach') strike(s);
  drainEvents(); refresh();
}
function toggleMute() { s.muted = !s.muted; setMuted(s.muted); renderHud(); }

function drainEvents() {
  for (const e of s.events.splice(0)) {
    if (e.startsWith('feat:')) {
      const f = FEATS.find((x) => x.id === e.slice(5));
      if (f) s.message = `🏅 Feat unlocked: ${f.name} (${f.hint})`;
      playEvent('feat');
    } else playEvent(e);
  }
}

addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) ev.preventDefault();
  ensureAudio(s.muted);
  if (!started) { if (k === ' ' || k === 'enter') startGame(); return; }
  if (k === 'm') return toggleMute();
  if (k === 'p') { if (overlay === 'pause') closeOverlay(); else if (!overlay) openOverlay('pause'); return; }
  if (overlay) {
    if ((k === 'l' && overlay === 'log') || (k === 't' && overlay === 'shop') ||
        (k === 'h' && overlay === 'help') || k === 'escape') closeOverlay();
    else if (overlay === 'caught' && k === 'enter') overlayAction('keep');
    else if (overlay === 'dayend' && k === 'enter') overlayAction('nextday');
    return;
  }
  if (k === ' ') { if (!ev.repeat) { if (s.mode === 'fight') input.reel = true; else primaryAction(); } }
  else if (k === 'w' || k === 'j') jig(s);
  else if (k === 's' || k === 'arrowdown' && s.mode === 'fight') input.feed = true;
  else if (k === 'arrowup') setLureDepth(s, s.lureDepth - 0.09);
  else if (k === 'arrowdown') setLureDepth(s, s.lureDepth + 0.09);
  else if (k === 'a' || k === 'arrowleft') moveToHole(s, Math.max(0, s.holeIdx - 1));
  else if (k === 'd' || k === 'arrowright') moveToHole(s, Math.min(HOLES.length - 1, s.holeIdx + 1));
  else if (k >= '1' && k <= '6') moveToHole(s, Number(k) - 1);
  else if (k === 'b') { s.baitIdx = (s.baitIdx + 1) % BAITS.length; s.message = `Bait: ${bait(s).name} (${s.baits[bait(s).id] || 0} left) — ${bait(s).note}.`; }
  else if (k === 'l') openOverlay('log');
  else if (k === 't') openOverlay('shop');
  else if (k === 'h') openOverlay('help');
  drainEvents(); refresh();
});
addEventListener('keyup', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === ' ') input.reel = false;
  if (k === 's' || k === 'arrowdown') input.feed = false;
});

canvas.addEventListener('pointerdown', (ev) => {
  ensureAudio(s.muted);
  if (!started || overlay) return;
  const rect = canvas.getBoundingClientRect();
  const x = (ev.clientX - rect.left) * (W / rect.width);
  const y = (ev.clientY - rect.top) * (H / rect.height);
  // click a hole to move there
  const hi = HOLES.findIndex((h) => Math.abs(holeX(h) - x) < 52 && y > 120 && y < 280);
  if (hi >= 0 && hi !== s.holeIdx && s.mode !== 'fight') { moveToHole(s, hi); drainEvents(); refresh(); return; }
  if (s.mode === 'fight') input.reel = true;
  else primaryAction();
});
addEventListener('pointerup', () => { input.reel = false; });

// ---------------------------------------------------------------- title & loop
function renderTitle() {
  el('title').style.display = started ? 'none' : 'flex';
  if (started) return;
  el('title').innerHTML = `
    <h1>CLEAR <span>ICE</span></h1>
    <p>Read the turn under the ice and strike as the mouth opens.<br>
    Tagged fish return bigger — and remember your bait.</p>
    <div class="counts">6 HOLES · 24 SPECIES · 8 BAITS · 12 ORDERS · 7 DAYS BEFORE THE THAW</div>
    <button id="btn-start" class="primary">STEP ONTO THE ICE</button>
    <div class="keys"><kbd>Space</kbd> cast / strike / hold to reel · <kbd>W</kbd> jig · <kbd>S</kbd> feed line ·
    <kbd>A</kbd><kbd>D</kbd> holes · <kbd>↑</kbd><kbd>↓</kbd> depth · <kbd>L</kbd> log · <kbd>T</kbd> shop · <kbd>H</kbd> help</div>`;
  el('btn-start').onclick = startGame;
}
function startGame() {
  ensureAudio(s.muted);
  started = true;
  renderTitle(); refresh();
}

let last = performance.now(), clockAcc = 0, hudAcc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = now / 1000;
  if (started && !overlay && !s.frozen) {
    if (s.mode === 'approach') stepApproach(s, dt);
    else if (s.mode === 'fight') {
      const r = stepFight(s, dt, input);
      if (input.reel && !r) { reelClickT -= dt; if (reelClickT <= 0) { playEvent('reel'); reelClickT = 0.09; } }
      if (r === 'landed') openOverlay('caught');
    }
    if (s.mode === 'caught' && !overlay) openOverlay('caught');
    if (s.mode === 'dayend' && !overlay) openOverlay('dayend');
    if (s.mode === 'seasonend' && !overlay) openOverlay('seasonend');
    clockAcc += dt;
    if (clockAcc > 0.55) { clockAcc = 0; advanceTime(s, 1); }
    drainEvents();
    hudAcc += dt;
    if (hudAcc > 0.25) { hudAcc = 0; renderHud(); }
  }
  drawScene(ctx, s, t);
}

window.__ice = { get state() { return s; }, castLine, jig, strike, resolveCaught, openOverlay, startGame };
renderTitle();
refresh();
if (overlay) renderOverlay();
requestAnimationFrame(frame);
