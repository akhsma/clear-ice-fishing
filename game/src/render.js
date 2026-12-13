// render.js — all canvas art for CLEAR ICE: sky by day-phase, the ice sheet
// with its 6 holes and spreading cracks, the fisher and bent rod, the water
// column with depth bands, and a parametric painter for all 24 species.
import { HOLES, speciesById } from './data.js';
import { phase, hole, bait, line } from './engine.js';

export const W = 1280, H = 720;
export const ICE_Y = 196;                 // top of the ice sheet
export const WATER_Y = 232;               // underside of the ice
export const holeX = (h) => 56 + h.x * 930;   // keep clear of the orders rail
export const lureY = (s) => 268 + s.lureDepth * 372;

const SKY = {
  dawn:   ['#2e4a72', '#e8906a', '#ffd9a0'],
  midday: ['#7ab8e0', '#bfe2f2', '#eef8fc'],
  dusk:   ['#3a3a6e', '#c65e7a', '#ffb37a'],
  night:  ['#0a1428', '#16263f', '#243a56'],
};
const WATER = {
  dawn:   ['#1d5a72', '#0d3049'],
  midday: ['#2a7a96', '#123f5c'],
  dusk:   ['#1c4e66', '#0b2a40'],
  night:  ['#0e2c42', '#051626'],
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
const seeded = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export function drawScene(ctx, s, t) {
  const ph = phase(s).id;
  drawSky(ctx, ph, t);
  drawWater(ctx, s, ph, t);
  drawIce(ctx, s, t);
  drawHut(ctx, ph);
  drawFisherAndLine(ctx, s, t);
  drawFightHud(ctx, s, t);
  if (s.weather.id === 'snow') drawSnow(ctx, t);
}

function drawSky(ctx, ph, t) {
  const g = ctx.createLinearGradient(0, 0, 0, ICE_Y);
  SKY[ph].forEach((c, i) => g.addColorStop(i / 2, c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, ICE_Y);
  if (ph === 'night') {
    ctx.fillStyle = '#f4ecd2';
    ctx.beginPath(); ctx.arc(1080, 62, 26, 0, 7); ctx.fill();
    ctx.fillStyle = SKY.night[0];
    ctx.beginPath(); ctx.arc(1094, 54, 22, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 70; i++) ctx.fillRect(seeded(i) * W, seeded(i + 90) * 130, 2, 2);
  } else {
    const sx = ph === 'dawn' ? 210 : ph === 'dusk' ? 900 : 640;
    const sy = ph === 'midday' ? 58 : 138;
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 130);
    glow.addColorStop(0, 'rgba(255,230,170,.95)'); glow.addColorStop(0.25, 'rgba(255,205,130,.55)'); glow.addColorStop(1, 'rgba(255,205,130,0)');
    ctx.fillStyle = glow; ctx.fillRect(sx - 140, sy - 140, 280, 280);
    ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(sx, sy, ph === 'midday' ? 30 : 36, 0, 7); ctx.fill();
  }
  // far pine shore
  ctx.fillStyle = ph === 'night' ? '#0d1f30' : ph === 'midday' ? '#3d6a72' : '#2c4453';
  ctx.beginPath(); ctx.moveTo(0, ICE_Y);
  for (let x = 0; x <= W; x += 16) ctx.lineTo(x, ICE_Y - 14 - seeded(x) * 30);
  ctx.lineTo(W, ICE_Y); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 46; i++) {
    const x = seeded(i + 300) * W, h = 34 + seeded(i + 400) * 46;
    ctx.beginPath();
    ctx.moveTo(x, ICE_Y - h); ctx.lineTo(x - 11, ICE_Y - 6); ctx.lineTo(x + 11, ICE_Y - 6);
    ctx.closePath(); ctx.fill();
  }
}

function drawWater(ctx, s, ph, t) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, WATER[ph][0]); g.addColorStop(1, WATER[ph][1]);
  ctx.fillStyle = g; ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // light shaft from the fished hole
  const hx = holeX(hole(s));
  const shaft = ctx.createLinearGradient(0, WATER_Y, 0, H);
  shaft.addColorStop(0, ph === 'night' ? 'rgba(255,220,150,.30)' : 'rgba(200,240,255,.34)');
  shaft.addColorStop(1, 'rgba(200,240,255,0)');
  ctx.fillStyle = shaft;
  ctx.beginPath();
  ctx.moveTo(hx - 34, WATER_Y); ctx.lineTo(hx + 34, WATER_Y); ctx.lineTo(hx + 150, H); ctx.lineTo(hx - 150, H);
  ctx.closePath(); ctx.fill();
  // depth band labels + rules
  ctx.font = '700 15px system-ui, sans-serif'; ctx.textAlign = 'left';
  const bands = [['SHALLOW', 300], ['MID', 420], ['DEEP', 548], ['BOTTOM', 648]];
  for (const [name, y] of bands) {
    ctx.strokeStyle = 'rgba(255,255,255,.13)'; ctx.setLineDash([6, 8]);
    ctx.beginPath(); ctx.moveTo(0, y + 34); ctx.lineTo(W, y + 34); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(220,245,255,.55)'; ctx.fillText(name, 14, y);
  }
  // lake bed, weeds, rocks, sunken sled
  ctx.fillStyle = ph === 'night' ? '#0a2030' : '#17455a';
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, 676 + Math.sin(x * 0.011) * 12 + seeded(x) * 8);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,170,140,.75)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x = 30 + seeded(i + 700) * 950, hgt = 46 + seeded(i + 800) * 90;
    ctx.beginPath(); ctx.moveTo(x, 692);
    ctx.quadraticCurveTo(x + Math.sin(t * 0.8 + i) * 9, 692 - hgt * 0.6, x + Math.sin(t * 0.8 + i * 1.7) * 15, 692 - hgt);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(120,140,150,.8)';
  for (let i = 0; i < 9; i++) {
    const x = 60 + seeded(i + 900) * 920, r = 14 + seeded(i + 950) * 26;
    ctx.beginPath(); ctx.ellipse(x, 694, r, r * 0.55, 0, Math.PI, 0); ctx.fill();
  }
  // sunken sled silhouette near the wreck hole
  ctx.save(); ctx.translate(holeX(HOLES[5]) - 30, 664); ctx.rotate(-0.1);
  ctx.fillStyle = 'rgba(52,40,30,.9)';
  ctx.fillRect(-52, -8, 104, 10); ctx.fillRect(-52, -30, 10, 26); ctx.fillRect(38, -26, 10, 22);
  ctx.strokeStyle = 'rgba(52,40,30,.9)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-60, 10); ctx.quadraticCurveTo(0, 20, 64, 4); ctx.stroke();
  ctx.restore();
  // ambient fish silhouettes
  for (let i = 0; i < 7; i++) {
    const speed = 12 + seeded(i + 60) * 20, dir = i % 2 ? 1 : -1;
    const x = ((seeded(i + 50) * 1400 + t * speed * dir) % 1400 + 1400) % 1400 - 60;
    const y = 300 + seeded(i + 70) * 330;
    ctx.save(); ctx.globalAlpha = 0.16;
    drawFishShape(ctx, { shape: 'sleek', pattern: 'plain', colors: ['#dff2fa', '#dff2fa', '#dff2fa'] },
      x, y, 54 + seeded(i + 80) * 60, dir > 0 ? 0 : Math.PI, 0, t * 6 + i);
    ctx.restore();
  }
  // bubbles from the hole
  ctx.fillStyle = 'rgba(230,250,255,.5)';
  for (let i = 0; i < 12; i++) {
    const yy = WATER_Y + ((t * (26 + seeded(i) * 30) + seeded(i + 9) * 460) % 460);
    const xx = hx + (seeded(i + 20) - 0.5) * 90 + Math.sin(t * 2 + i) * 5;
    ctx.beginPath(); ctx.arc(xx, H - (yy - WATER_Y) - 20, 2 + seeded(i + 30) * 3.4, 0, 7); ctx.fill();
  }
}

function drawIce(ctx, s, t) {
  const g = ctx.createLinearGradient(0, ICE_Y - 26, 0, WATER_Y + 6);
  g.addColorStop(0, '#f4fbff'); g.addColorStop(0.55, '#cfe9f6'); g.addColorStop(1, '#8fc3dd');
  ctx.fillStyle = g; ctx.fillRect(0, ICE_Y - 24, W, WATER_Y - ICE_Y + 30);
  // snow drifts
  ctx.fillStyle = 'rgba(255,255,255,.92)';
  for (let i = 0; i < 12; i++) {
    const x = seeded(i + 1100) * W;
    ctx.beginPath(); ctx.ellipse(x, ICE_Y - 20, 60 + seeded(i + 1200) * 90, 13, 0, Math.PI, 0); ctx.fill();
  }
  // cracks spread as the thaw nears
  ctx.strokeStyle = 'rgba(70,130,165,.75)'; ctx.lineWidth = 2;
  const crackCount = (s.day - 1) * 7;
  for (let i = 0; i < crackCount; i++) {
    let x = seeded(i + 2000) * 1020, y = ICE_Y - 14 + seeded(i + 2100) * 44;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let j = 0; j < 4; j++) { x += (seeded(i * 9 + j) - 0.35) * 90; y += (seeded(i * 7 + j) - 0.5) * 22; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  // the 6 holes
  HOLES.forEach((h, i) => {
    const x = holeX(h), active = i === s.holeIdx, drilled = s.drilled.includes(i);
    if (active) {
      ctx.strokeStyle = `rgba(255,190,60,${0.75 + Math.sin(t * 4) * 0.25})`; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(x, ICE_Y + 8, 52, 17, 0, 0, 7); ctx.stroke();
    }
    ctx.fillStyle = drilled ? '#0b3249' : '#dceef8';
    ctx.beginPath(); ctx.ellipse(x, ICE_Y + 8, 40, 13, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = drilled ? '#7fb8d4' : '#a9cede'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, ICE_Y + 8, 40, 13, 0, 0, 7); ctx.stroke();
    if (drilled) {
      ctx.fillStyle = 'rgba(190,235,255,.8)';
      ctx.beginPath(); ctx.ellipse(x - 10, ICE_Y + 5, 15, 4, -0.2, 0, 7); ctx.fill();
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = active ? 'rgba(255,207,63,.95)' : 'rgba(244,251,255,.88)';
    rr(ctx, x - 68, ICE_Y - 62, 136, 36, 9); ctx.fill();
    ctx.font = active ? '800 16.5px system-ui, sans-serif' : '700 15px system-ui, sans-serif';
    ctx.fillStyle = '#173a50';
    ctx.fillText(`${i + 1} ${h.name}`, x, ICE_Y - 44);
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(23,58,80,.75)';
    ctx.fillText(drilled ? `${h.depth} m · ${h.band}` : 'undrilled — click to drill', x, ICE_Y - 30);
  });
}

function drawHut(ctx, ph) {
  const x = 8, y = ICE_Y - 12;
  ctx.fillStyle = '#6a4a32'; ctx.fillRect(x, y - 78, 128, 78);
  ctx.fillStyle = '#54382a';
  for (let i = 0; i < 5; i++) ctx.fillRect(x, y - 78 + i * 16, 128, 3);
  ctx.fillStyle = '#eef7fc';
  ctx.beginPath(); ctx.moveTo(x - 14, y - 76); ctx.lineTo(x + 64, y - 122); ctx.lineTo(x + 142, y - 76); ctx.closePath(); ctx.fill();
  ctx.fillStyle = ph === 'night' || ph === 'dusk' ? '#ffd98a' : '#bfe0ee';
  ctx.fillRect(x + 18, y - 60, 34, 30);
  ctx.strokeStyle = '#54382a'; ctx.lineWidth = 3; ctx.strokeRect(x + 18, y - 60, 34, 30);
  ctx.beginPath(); ctx.moveTo(x + 35, y - 60); ctx.lineTo(x + 35, y - 30); ctx.stroke();
  ctx.fillStyle = '#4a3222'; ctx.fillRect(x + 76, y - 58, 34, 58);
  ctx.fillStyle = '#2c3e4a'; ctx.fillRect(x + 96, y - 112, 16, 34); // stovepipe
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + 104 + i * 7, y - 124 - i * 16, 7 + i * 4, 0, 7); ctx.fill(); }
  ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#fff'; ctx.fillText('SHOP · LOG', x + 64, y - 86 + 62);
}

function drawFisherAndLine(ctx, s, t) {
  const hx = holeX(hole(s));
  const ly = lureY(s);
  const f = s.fish;
  const fighting = s.mode === 'fight' && f;
  const tension = fighting ? f.tension / line(s).snap : 0;
  // where the line ends
  let endX = hx, endY = ly;
  if (fighting) {
    endX = hx + f.xOff;
    endY = Math.min(660, 258 + f.dist * 4.6) + Math.sin(t * 7) * 4;
  }
  const jigBob = f && s.mode === 'approach' ? f.jigPulse * -16 : Math.sin(t * 2.2) * 3;
  if (!fighting) endY += jigBob;

  // fisher: stool, parka, hat, both hands on the rod
  const fx = hx - 74, fy = ICE_Y - 14;
  ctx.fillStyle = '#8a5a34'; ctx.fillRect(fx - 20, fy - 28, 44, 8); ctx.fillRect(fx - 16, fy - 20, 7, 20); ctx.fillRect(fx + 12, fy - 20, 7, 20);
  ctx.strokeStyle = '#2e3a4a'; ctx.lineWidth = 13; ctx.lineCap = 'round'; // legs
  ctx.beginPath(); ctx.moveTo(fx, fy - 34); ctx.lineTo(fx + 26, fy - 25); ctx.lineTo(fx + 28, fy - 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx - 4, fy - 32); ctx.lineTo(fx + 16, fy - 20); ctx.lineTo(fx + 14, fy - 2); ctx.stroke();
  ctx.fillStyle = '#c6452e'; // parka
  rr(ctx, fx - 24, fy - 88, 52, 58, 16); ctx.fill();
  ctx.fillStyle = '#a83824'; rr(ctx, fx - 24, fy - 44, 52, 10, 5); ctx.fill();
  ctx.fillStyle = '#f0c8a0'; ctx.beginPath(); ctx.arc(fx + 4, fy - 100, 15, 0, 7); ctx.fill(); // face
  ctx.fillStyle = '#2e5a72'; // hat + brim + pom
  ctx.beginPath(); ctx.arc(fx + 4, fy - 106, 16, Math.PI, 0); ctx.fill();
  ctx.fillRect(fx - 13, fy - 110, 34, 8);
  ctx.fillStyle = '#ffd54f'; ctx.beginPath(); ctx.arc(fx + 4, fy - 124, 6.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#333'; ctx.beginPath(); ctx.arc(fx + 12, fy - 99, 2.6, 0, 7); ctx.fill(); // eye
  // rod: handle in both hands, tip bends with tension
  const handX = fx + 34, handY = fy - 60;
  const tipX = hx + 26 + tension * 30, tipY = ICE_Y - 82 + tension * 56 + jigBob * 0.7;
  ctx.strokeStyle = '#c6452e'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(fx + 14, fy - 74); ctx.lineTo(handX, handY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx + 10, fy - 60); ctx.lineTo(handX - 12, handY + 9); ctx.stroke();
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath(); ctx.arc(handX, handY, 7, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(handX - 12, handY + 9, 7, 0, 7); ctx.fill();
  ctx.strokeStyle = '#3a2c20'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(handX - 26, handY + 14);
  ctx.quadraticCurveTo((handX + tipX) / 2, Math.min(handY, tipY) - 26 - tension * 10, tipX, tipY);
  ctx.stroke();
  ctx.fillStyle = '#888'; ctx.beginPath(); ctx.arc(handX - 8, handY + 12, 8, 0, 7); ctx.fill(); // reel
  ctx.fillStyle = '#555'; ctx.beginPath(); ctx.arc(handX - 8, handY + 12, 3.5, 0, 7); ctx.fill();

  // the line: rod tip -> hole -> lure/fish, bending under tension
  ctx.strokeStyle = fighting && tension > 0.8 ? '#ff5a4a' : 'rgba(240,250,255,.92)';
  ctx.lineWidth = fighting ? 3 : 2;
  ctx.beginPath(); ctx.moveTo(tipX, tipY);
  ctx.quadraticCurveTo(hx + (endX - hx) * 0.12, (tipY + endY) / 2, endX, endY);
  ctx.stroke();

  if (s.mode === 'approach' && f) drawApproach(ctx, s, f, hx, ly + jigBob, t);
  else if (fighting) {
    const sp = speciesById(f.species);
    const len = fishLength(f.kg);
    const heading = Math.atan2(Math.sin(t * 3) * 0.35, (f.surgeDir || 1)) + (f.surgeDir < 0 ? Math.PI : 0);
    drawFishShape(ctx, sp, endX, endY, len, f.surgeDir < 0 ? Math.PI + Math.sin(t * 5) * 0.22 : Math.sin(t * 5) * 0.22, 0.85, t * 13);
    drawLure(ctx, s, endX - Math.cos(heading) * 0, endY - 6, t, true);
    ctx.font = '800 21px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(4,30,46,.85)'; ctx.lineWidth = 5;
    const label = `${f.tagName ? f.tagName + ' · ' : ''}${sp.name} ${f.kg.toFixed(2)} kg`;
    ctx.strokeText(label, endX, endY - len * 0.42 - 14); ctx.fillText(label, endX, endY - len * 0.42 - 14);
    // splash rings at the hole when close
    if (f.dist < 18) {
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(hx, ICE_Y + 8, 44 + i * 16 + Math.sin(t * 9 + i) * 5, 14 + i * 5, 0, 0, 7); ctx.stroke(); }
    }
  } else if (s.mode === 'idle') {
    drawLure(ctx, s, endX, endY, t, false);
  }
  // creel bucket beside the fisher
  const bx = fx - 58, by = fy;
  ctx.fillStyle = '#2e6a8e'; ctx.beginPath();
  ctx.moveTo(bx - 20, by - 34); ctx.lineTo(bx + 20, by - 34); ctx.lineTo(bx + 15, by); ctx.lineTo(bx - 15, by); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '800 17px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`${s.creel.length}`, bx, by - 10);
  ctx.font = '700 11px system-ui, sans-serif'; ctx.fillText('CREEL', bx, by - 40);
}

function drawApproach(ctx, s, f, hx, ly, t) {
  const sp = speciesById(f.species);
  drawLure(ctx, s, hx, ly, t, false);
  const fx = hx + f.x, fy = ly + f.y;
  drawFishShape(ctx, sp, fx, fy, fishLength(f.kg), f.heading, f.mouth, t * 8);
  // interest ring around the lure
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(hx, ly, 30, 0, 7); ctx.stroke();
  ctx.strokeStyle = f.phase === 'mouth' ? '#ffcf3f' : f.phase === 'turn' ? '#ff9a3f' : '#7fe8a8';
  ctx.beginPath(); ctx.arc(hx, ly, 30, -Math.PI / 2, -Math.PI / 2 + f.interest * Math.PI * 2); ctx.stroke();
  ctx.font = '800 18px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(4,30,46,.85)'; ctx.lineWidth = 5;
  const label = f.tagName ? `${f.tagName} remembers you!` : `${sp.name}?`;
  ctx.strokeText(label, fx, fy - fishLength(f.kg) * 0.4 - 12);
  ctx.fillText(label, fx, fy - fishLength(f.kg) * 0.4 - 12);
  if (f.phase === 'turn') bigPrompt(ctx, 'IT TURNS…', '#ffb37a', t);
  if (f.phase === 'mouth') {
    bigPrompt(ctx, 'STRIKE!', '#ffcf3f', t);
    ctx.font = '900 54px system-ui, sans-serif';
    ctx.fillStyle = '#ffcf3f'; ctx.strokeStyle = 'rgba(90,40,0,.9)'; ctx.lineWidth = 7;
    ctx.strokeText('!', fx, fy - fishLength(f.kg) * 0.4 - 44);
    ctx.fillText('!', fx, fy - fishLength(f.kg) * 0.4 - 44);
  }
}

function bigPrompt(ctx, text, color, t) {
  const scale = 1 + Math.sin(t * 10) * 0.045;
  ctx.save(); ctx.translate(512, 292); ctx.scale(scale, scale);
  ctx.font = '900 58px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(4,30,46,.9)'; ctx.lineWidth = 10;
  ctx.strokeText(text, 0, 0); ctx.fillStyle = color; ctx.fillText(text, 0, 0);
  ctx.restore();
}

function drawLure(ctx, s, x, y, t, hooked) {
  const b = bait(s);
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 3) * 0.3);
  ctx.fillStyle = b.color;
  ctx.beginPath(); ctx.ellipse(0, 0, 13, 6, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#dfe9ee'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(4, 8, 6, 0.2, Math.PI * 1.25); ctx.stroke();
  if (b.id === 'jig') {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 44);
    glow.addColorStop(0, 'rgba(127,232,168,.65)'); glow.addColorStop(1, 'rgba(127,232,168,0)');
    ctx.fillStyle = glow; ctx.fillRect(-46, -46, 92, 92);
  }
  ctx.restore();
  if (!hooked) {
    ctx.font = '700 14px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(230,248,255,.9)';
    ctx.fillText(b.name, x + 20, y + 5);
  }
}

function drawFightHud(ctx, s, t) {
  const f = s.fish;
  if (s.mode !== 'fight' || !f) return;
  const snap = line(s).snap, x = 40, y = 262, w = 452, h = 30;
  ctx.fillStyle = 'rgba(4,28,44,.78)'; rr(ctx, x - 16, y - 44, w + 32, h + 86, 14); ctx.fill();
  ctx.font = '900 22px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillStyle = f.surge ? '#ff7a5a' : '#7fe8a8';
  ctx.fillText(f.surge ? 'IT RUNS — FEED LINE! (S)' : 'IT RESTS — REEL! (hold Space)', x, y - 14);
  // tension bar with green / amber / snap zones
  const zones = [[0, 0.55, '#3fae62'], [0.55, 0.8, '#e8b13a'], [0.8, 1, '#d6452e']];
  for (const [a, b, c] of zones) { ctx.fillStyle = c; ctx.fillRect(x + a * w, y, (b - a) * w, h); }
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);
  const frac = Math.min(1, f.tension / snap);
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.moveTo(x + frac * w, y - 8); ctx.lineTo(x + frac * w - 9, y - 22); ctx.lineTo(x + frac * w + 9, y - 22); ctx.closePath(); ctx.fill();
  ctx.fillRect(x + frac * w - 2.5, y, 5, h);
  ctx.font = '800 16px system-ui, sans-serif'; ctx.fillStyle = '#fff';
  ctx.fillText('TENSION', x, y + h + 22);
  ctx.textAlign = 'right';
  ctx.fillText(`LINE OUT ${Math.max(0, f.dist).toFixed(0)} m · SNAP AT ${snap}`, x + w, y + h + 22);
  if (frac > 0.82) {
    ctx.font = '900 34px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = Math.sin(t * 16) > 0 ? '#ff5a4a' : '#fff';
    ctx.fillText('LINE ABOUT TO SNAP!', x + w / 2, y + h + 58);
  }
}

function drawSnow(ctx, t) {
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  for (let i = 0; i < 130; i++) {
    const x = (seeded(i + 3000) * W + Math.sin(t + i) * 22 + W) % W;
    const y = (seeded(i + 3100) * H + t * (46 + seeded(i) * 60)) % H;
    ctx.beginPath(); ctx.arc(x, y, 1.6 + seeded(i + 3200) * 2.6, 0, 7); ctx.fill();
  }
}

// ---------------------------------------------------------------- fish painter
export const fishLength = (kg) => Math.min(300, 96 + Math.pow(kg, 0.62) * 74);

// Parametric species painter: shape sets the silhouette, pattern the markings,
// colors = [body, belly, fin]. mouth 0..1 opens the jaw wedge.
export function drawFishShape(ctx, sp, x, y, len, heading, mouth, wag) {
  const [body, belly, fin] = sp.colors;
  const depthRatio = { sleek: 0.30, deep: 0.46, round: 0.62, pike: 0.24, eel: 0.17, cat: 0.34, sturgeon: 0.30 }[sp.shape] || 0.34;
  const hgt = len * depthRatio;
  ctx.save(); ctx.translate(x, y); ctx.rotate(heading);
  const tailWag = Math.sin(wag) * len * 0.055;
  // tail fin
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.40, 0);
  ctx.lineTo(-len * 0.60, -hgt * 0.62 + tailWag);
  ctx.quadraticCurveTo(-len * 0.52, tailWag * 0.6, -len * 0.60, hgt * 0.62 + tailWag);
  ctx.closePath(); ctx.fill();
  // body
  const bodyPath = () => {
    ctx.beginPath();
    const snout = sp.shape === 'pike' ? len * 0.58 : sp.shape === 'sturgeon' ? len * 0.56 : len * 0.5;
    ctx.moveTo(snout, 0);
    ctx.quadraticCurveTo(len * 0.30, -hgt * 0.58, -len * 0.05, -hgt * 0.52);
    ctx.quadraticCurveTo(-len * 0.36, -hgt * 0.40, -len * 0.44, 0);
    ctx.quadraticCurveTo(-len * 0.36, hgt * 0.40, -len * 0.05, hgt * 0.52);
    ctx.quadraticCurveTo(len * 0.30, hgt * 0.58, snout, 0);
    ctx.closePath();
  };
  bodyPath(); ctx.fillStyle = body; ctx.fill();
  ctx.save(); bodyPath(); ctx.clip();
  ctx.fillStyle = belly; // pale belly
  ctx.beginPath(); ctx.ellipse(len * 0.02, hgt * 0.42, len * 0.46, hgt * 0.42, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.20)'; // sheen
  ctx.beginPath(); ctx.ellipse(len * 0.05, -hgt * 0.34, len * 0.4, hgt * 0.2, -0.12, 0, 7); ctx.fill();
  // patterns
  ctx.fillStyle = fin;
  if (sp.pattern === 'stripes') for (let i = 0; i < 6; i++) ctx.fillRect(len * (0.26 - i * 0.13), -hgt * 0.55, len * 0.045, hgt * 0.95);
  if (sp.pattern === 'bands') for (let i = 0; i < 4; i++) { ctx.globalAlpha = 0.5; ctx.fillRect(len * (0.2 - i * 0.17), -hgt * 0.55, len * 0.07, hgt * 1.1); ctx.globalAlpha = 1; }
  if (sp.pattern === 'spots') for (let i = 0; i < 26; i++) {
    ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.arc(len * (0.36 - seeded(i + len) * 0.78), (seeded(i + 40 + len) - 0.5) * hgt * 0.85, len * 0.02 + seeded(i) * 3, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (sp.pattern === 'stripe1') { ctx.globalAlpha = 0.75; ctx.fillRect(-len * 0.44, -hgt * 0.09, len * 0.95, hgt * 0.18); ctx.globalAlpha = 1; }
  if (sp.pattern === 'plates') for (let i = 0; i < 7; i++) {
    ctx.beginPath(); ctx.arc(len * (0.3 - i * 0.11), -hgt * 0.3, len * 0.035, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(len * (0.3 - i * 0.11), hgt * 0.28, len * 0.03, 0, 7); ctx.fill();
  }
  ctx.restore();
  bodyPath(); ctx.strokeStyle = 'rgba(8,34,50,.45)'; ctx.lineWidth = 2.5; ctx.stroke();
  // dorsal + pectoral fins
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.08, -hgt * 0.48);
  ctx.quadraticCurveTo(-len * 0.08, -hgt * 0.86, -len * 0.26, -hgt * 0.42);
  ctx.closePath(); ctx.fill();
  ctx.save(); ctx.translate(len * 0.18, hgt * 0.22); ctx.rotate(0.7 + Math.sin(wag * 1.3) * 0.25);
  ctx.beginPath(); ctx.ellipse(0, hgt * 0.18, len * 0.07, hgt * 0.3, 0, 0, 7); ctx.fill(); ctx.restore();
  // gill curve
  ctx.strokeStyle = 'rgba(8,34,50,.4)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(len * 0.24, 0, hgt * 0.42, -1.1, 1.1); ctx.stroke();
  if (sp.shape === 'cat') { // whiskers
    ctx.strokeStyle = 'rgba(240,248,250,.9)'; ctx.lineWidth = 2.5;
    for (const dy of [-0.16, 0.02, 0.2]) {
      ctx.beginPath(); ctx.moveTo(len * 0.44, hgt * dy);
      ctx.quadraticCurveTo(len * 0.62, hgt * (dy + 0.1), len * 0.72, hgt * (dy + 0.3)); ctx.stroke();
    }
  }
  // mouth: jaw wedge opens toward the lure
  const snoutX = sp.shape === 'pike' || sp.shape === 'sturgeon' ? len * 0.57 : len * 0.49;
  if (mouth > 0.04) {
    ctx.fillStyle = '#7a2430';
    ctx.beginPath();
    ctx.moveTo(snoutX, 0);
    ctx.lineTo(snoutX - len * 0.16, -hgt * 0.34 * mouth);
    ctx.lineTo(snoutX - len * 0.13, hgt * 0.36 * mouth);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(8,34,50,.6)'; ctx.lineWidth = 2.5; ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(8,34,50,.65)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(snoutX, 0); ctx.quadraticCurveTo(snoutX - len * 0.08, hgt * 0.1, snoutX - len * 0.15, hgt * 0.06); ctx.stroke();
  }
  // eye
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(len * 0.34, -hgt * 0.16, Math.max(4, len * 0.035), 0, 7); ctx.fill();
  ctx.fillStyle = '#12222e'; ctx.beginPath(); ctx.arc(len * 0.355, -hgt * 0.16, Math.max(2.2, len * 0.02), 0, 7); ctx.fill();
  ctx.restore();
}
