// audio.js — synthesized WebAudio: jig blips, bite chirp, reel clicks,
// splash, snap, coins, and a low wind bed. No assets, starts on first input.
let ctx = null, master = null, windStarted = false;

export function ensureAudio(muted) {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startWind();
  } catch { ctx = null; }
}
export function setMuted(muted) { if (master) master.gain.value = muted ? 0 : 0.5; }

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g); g.connect(master);
  osc.start(t); osc.stop(t + dur + 0.02);
}
function noise(dur, vol, filterFreq, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filterFreq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t);
}
function startWind() {
  if (!ctx || windStarted) return;
  windStarted = true;
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const ch = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; ch[i] = last * 3.2; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.05;
  const lfo = ctx.createOscillator(), lfoG = ctx.createGain();
  lfo.frequency.value = 0.07; lfoG.gain.value = 0.025;
  lfo.connect(lfoG); lfoG.connect(g.gain);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(); lfo.start();
}

export function playEvent(name) {
  if (!ctx) return;
  switch (name) {
    case 'jig': tone(660, 0.07, 'sine', 0.05, 520); break;
    case 'cast': noise(0.18, 0.06, 900); tone(320, 0.12, 'sine', 0.05, 180); break;
    case 'turn': tone(880, 0.1, 'triangle', 0.08); break;
    case 'bite': tone(1320, 0.09, 'square', 0.07); tone(1760, 0.12, 'square', 0.07, null, 0.09); break;
    case 'hook': tone(240, 0.16, 'triangle', 0.22, 480); noise(0.25, 0.16, 1400); break;
    case 'perfect': [880, 1174, 1568].forEach((f, i) => tone(f, 0.14, 'triangle', 0.16, null, i * 0.07)); noise(0.3, 0.18, 1600); break;
    case 'surge': noise(0.3, 0.1, 700); tone(140, 0.3, 'sawtooth', 0.05, 90); break;
    case 'reel': tone(1900, 0.03, 'square', 0.035); break;
    case 'land': noise(0.5, 0.28, 1100); [523, 659, 784].forEach((f, i) => tone(f, 0.2, 'triangle', 0.18, null, 0.08 + i * 0.09)); break;
    case 'snap': tone(2400, 0.08, 'square', 0.2, 300); noise(0.2, 0.2, 3000); break;
    case 'escape': case 'spook': tone(500, 0.3, 'sine', 0.1, 220); noise(0.3, 0.08, 800); break;
    case 'coin': tone(1568, 0.09, 'square', 0.08); tone(2093, 0.16, 'square', 0.08, null, 0.07); break;
    case 'order': [659, 880, 1108].forEach((f, i) => tone(f, 0.16, 'triangle', 0.16, null, i * 0.08)); break;
    case 'upgrade': [440, 660, 880].forEach((f, i) => tone(f, 0.15, 'triangle', 0.15, null, i * 0.07)); break;
    case 'tag': tone(1046, 0.18, 'sine', 0.14, 1568); noise(0.35, 0.12, 900, 0.05); break;
    case 'keep': case 'release': noise(0.25, 0.12, 900); break;
    case 'drill': noise(0.7, 0.2, 500); tone(90, 0.7, 'sawtooth', 0.06, 60); break;
    case 'move': noise(0.3, 0.05, 600); break;
    case 'deny': tone(180, 0.16, 'square', 0.1, 140); break;
    case 'feat': [784, 988, 1318].forEach((f, i) => tone(f, 0.18, 'triangle', 0.14, null, i * 0.08)); break;
    case 'dayend': [392, 330, 262].forEach((f, i) => tone(f, 0.3, 'triangle', 0.14, null, i * 0.16)); break;
    case 'newday': [262, 392, 523].forEach((f, i) => tone(f, 0.25, 'triangle', 0.14, null, i * 0.13)); break;
    case 'seasonend': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.16, null, i * 0.18)); break;
  }
}
