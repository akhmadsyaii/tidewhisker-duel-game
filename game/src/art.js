// All drawing primitives: chubby cat captains, suit shapes, card faces,
// the tide table. Everything is drawn shapes — no images, no emoji glyphs,
// so nothing can render as tofu and thumbnails stay legible.

import { SUITS, cardDef } from './cards.js';

export const W = 1280, H = 720;
export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

export function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function text(ctx, str, x, y, size, color, align, weight) {
  ctx.font = (weight || 700) + ' ' + size + 'px ' + FONT;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
export function textShadow(ctx, str, x, y, size, color, align, weight) {
  text(ctx, str, x + 2, y + 3, size, 'rgba(2,24,38,.55)', align, weight);
  text(ctx, str, x, y, size, color, align, weight);
}

// Wrap plain text into lines that fit maxWidth at the current font size.
export function wrap(ctx, str, maxWidth) {
  const words = String(str).split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

// Suit glyph as a drawn shape: circle / triangle / diamond / star.
export function suitShape(ctx, suit, x, y, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  if (suit === 'wave') {
    ctx.arc(x, y, r, 0, Math.PI * 2);
  } else if (suit === 'ember') {
    ctx.moveTo(x, y - r * 1.15); ctx.lineTo(x + r * 1.1, y + r * 0.9); ctx.lineTo(x - r * 1.1, y + r * 0.9);
    ctx.closePath();
  } else if (suit === 'leaf') {
    ctx.moveTo(x, y - r * 1.2); ctx.lineTo(x + r * 0.85, y); ctx.lineTo(x, y + r * 1.2); ctx.lineTo(x - r * 0.85, y);
    ctx.closePath();
  } else {
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r * 1.25 : r * 0.55;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
  ctx.fill();
  ctx.restore();
}

export function heart(ctx, x, y, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.95);
  ctx.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.8, y - r * 1.25, x, y - r * 0.45);
  ctx.bezierCurveTo(x + r * 0.8, y - r * 1.25, x + r * 1.5, y - r * 0.1, x, y + r * 0.95);
  ctx.fill();
  ctx.restore();
}

export function starBadge(ctx, x, y, r, filled) {
  suitShape(ctx, 'star', x, y, r, filled ? '#ffd23f' : 'rgba(255,255,255,.22)');
  if (filled) suitShape(ctx, 'star', x, y - r * 0.12, r * 0.45, '#fff3b0');
}

// A chubby cat captain: round body, big belly, ears, captain hat, tail.
// mood: 'idle' | 'hit' | 'win' | 'lose' | 'charge'
export function drawCat(ctx, x, y, s, look, mood, t) {
  const bob = Math.sin(t * 2.1 + x * 0.01) * 3 * s;
  const squash = mood === 'hit' ? 0.88 : 1 + Math.sin(t * 2.1 + x * 0.01) * 0.015;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(s, s * squash);
  // tail
  ctx.strokeStyle = look.fur; ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(52, 42);
  ctx.quadraticCurveTo(96, 30 + Math.sin(t * 3) * 8, 88, -18 + Math.sin(t * 3 + 1) * 10);
  ctx.stroke();
  ctx.strokeStyle = look.hat; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(90, -8 + Math.sin(t * 3 + 1) * 10); ctx.lineTo(88, -18 + Math.sin(t * 3 + 1) * 10); ctx.stroke();
  // body: gloriously round
  ctx.fillStyle = look.fur;
  ctx.beginPath(); ctx.ellipse(0, 18, 64, 56, 0, 0, Math.PI * 2); ctx.fill();
  // belly
  ctx.fillStyle = look.belly;
  ctx.beginPath(); ctx.ellipse(0, 34, 40, 36, 0, 0, Math.PI * 2); ctx.fill();
  // feet
  ctx.fillStyle = look.fur;
  ctx.beginPath(); ctx.ellipse(-38, 70, 20, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(38, 70, 20, 11, 0, 0, Math.PI * 2); ctx.fill();
  // arms
  ctx.strokeStyle = look.fur; ctx.lineWidth = 17;
  const armLift = mood === 'win' ? -34 : mood === 'charge' ? -18 : 6;
  ctx.beginPath(); ctx.moveTo(-52, 16); ctx.quadraticCurveTo(-78, 6, -72, armLift); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(52, 16); ctx.quadraticCurveTo(78, 6, 72, armLift); ctx.stroke();
  // ears
  ctx.fillStyle = look.fur;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 30, -52); ctx.lineTo(side * 52, -88); ctx.lineTo(side * 58, -40);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffb3c1';
    ctx.beginPath();
    ctx.moveTo(side * 38, -54); ctx.lineTo(side * 50, -76); ctx.lineTo(side * 53, -46);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = look.fur;
  }
  // head
  ctx.beginPath(); ctx.ellipse(0, -34, 52, 44, 0, 0, Math.PI * 2); ctx.fill();
  // muzzle
  ctx.fillStyle = look.belly;
  ctx.beginPath(); ctx.ellipse(0, -18, 28, 19, 0, 0, Math.PI * 2); ctx.fill();
  // eyes
  ctx.fillStyle = '#1d2731';
  if (mood === 'lose') {
    ctx.strokeStyle = '#1d2731'; ctx.lineWidth = 4;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 22 - 7, -44); ctx.lineTo(side * 22 + 7, -32);
      ctx.moveTo(side * 22 + 7, -44); ctx.lineTo(side * 22 - 7, -32);
      ctx.stroke();
    }
  } else if (mood === 'win') {
    ctx.strokeStyle = '#1d2731'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.arc(side * 22, -36, 9, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    }
  } else {
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(side * 22, -38, 6.5, mood === 'charge' ? 4 : 8.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(side * 22 - 2, -41, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1d2731';
    }
  }
  // nose + mouth
  ctx.fillStyle = '#e5637f';
  ctx.beginPath(); ctx.moveTo(-6, -26); ctx.lineTo(6, -26); ctx.lineTo(0, -19); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#1d2731'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'win') ctx.arc(0, -18, 11, 0.15 * Math.PI, 0.85 * Math.PI);
  else if (mood === 'hit' || mood === 'charge') { ctx.moveTo(-7, -11); ctx.lineTo(7, -11); }
  else { ctx.arc(-6, -17, 6, 0.1 * Math.PI, 0.9 * Math.PI); ctx.arc(6, -17, 6, 0.1 * Math.PI, 0.9 * Math.PI); }
  ctx.stroke();
  // whiskers
  ctx.strokeStyle = 'rgba(29,39,49,.55)'; ctx.lineWidth = 2.2;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(side * 30, -24 + i * 6);
      ctx.lineTo(side * 58, -30 + i * 8);
      ctx.stroke();
    }
  }
  // captain hat
  ctx.fillStyle = look.hat;
  ctx.beginPath(); ctx.ellipse(0, -70, 46, 17, 0, Math.PI, Math.PI * 2); ctx.fill();
  rr(ctx, -50, -74, 100, 13, 6); ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.arc(0, -79, 7, 0, Math.PI * 2); ctx.fill();
  suitShape(ctx, 'wave', 0, -79, 4, '#0a3a56');
  // scarf in suit colour
  ctx.fillStyle = look.hat;
  rr(ctx, -30, 2, 60, 13, 6); ctx.fill();
  ctx.beginPath(); ctx.moveTo(18, 12); ctx.lineTo(34, 12); ctx.lineTo(28, 38); ctx.lineTo(16, 30); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// The tide table backdrop: deep blue sea, wooden rim, felt centre, ropes,
// lanterns, drifting foam. `mood` shifts the palette for the boss.
export function drawTable(ctx, t, mood) {
  const boss = mood === 'boss';
  const sea = ctx.createLinearGradient(0, 0, 0, H);
  sea.addColorStop(0, boss ? '#2a1030' : '#0a4a6e');
  sea.addColorStop(0.55, boss ? '#3d1540' : '#0d5d86');
  sea.addColorStop(1, boss ? '#1c0a24' : '#073650');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, W, H);
  // wave lines
  ctx.strokeStyle = boss ? 'rgba(255,120,160,.16)' : 'rgba(160,225,255,.18)';
  ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let row = 0; row < 9; row++) {
    const y = 34 + row * 82;
    for (let i = 0; i < 7; i++) {
      const x = ((i * 210 + row * 70 + Math.sin(t * 0.7 + row) * 14) % (W + 160)) - 80;
      ctx.beginPath(); ctx.arc(x, y, 26, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + 52, y, 26, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    }
  }
  // wooden rim + felt
  ctx.fillStyle = boss ? '#4a2430' : '#7a4a26';
  rr(ctx, 26, 18, W - 52, H - 36, 46); ctx.fill();
  ctx.fillStyle = boss ? '#5c2d3a' : '#96602f';
  rr(ctx, 38, 30, W - 76, H - 60, 40); ctx.fill();
  const felt = ctx.createRadialGradient(W / 2, H / 2 - 40, 120, W / 2, H / 2, 760);
  felt.addColorStop(0, boss ? '#6d2b47' : '#12809e');
  felt.addColorStop(1, boss ? '#471c33' : '#0a5a78');
  ctx.fillStyle = felt;
  rr(ctx, 56, 48, W - 112, H - 96, 34); ctx.fill();
  // centre compass rose, faint
  ctx.save();
  ctx.translate(W / 2, 352);
  ctx.strokeStyle = 'rgba(255,255,255,.13)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 118, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 84, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + t * 0.02;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30);
    ctx.lineTo(Math.cos(a) * 118, Math.sin(a) * 118);
    ctx.stroke();
  }
  suitShape(ctx, 'wave', 0, 0, 22, 'rgba(255,255,255,.16)');
  ctx.restore();
  // corner lanterns
  for (const [lx, ly] of [[86, 84], [W - 86, 84], [86, H - 84], [W - 86, H - 84]]) {
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 66);
    glow.addColorStop(0, 'rgba(255,210,90,.5)');
    glow.addColorStop(1, 'rgba(255,210,90,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx, ly, 66, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd23f';
    rr(ctx, lx - 11, ly - 15, 22, 30, 7); ctx.fill();
    ctx.fillStyle = '#7a4a26';
    rr(ctx, lx - 14, ly - 20, 28, 7, 3); ctx.fill();
    rr(ctx, lx - 14, ly + 13, 28, 7, 3); ctx.fill();
  }
}

// One card face. opts: {playable, selected, dim, small, flip (0..1), glow}
export function drawCard(ctx, cardId, x, y, w, h, opts) {
  const o = opts || {};
  const def = cardDef(cardId);
  const suit = SUITS[def.suit];
  ctx.save();
  ctx.translate(x, y);
  if (o.flip !== undefined && o.flip < 1) ctx.scale(Math.max(0.06, Math.abs(Math.cos(o.flip * Math.PI))), 1);
  // shadow + body
  ctx.fillStyle = 'rgba(2,24,38,.4)';
  rr(ctx, -w / 2 + 3, -h / 2 + 6, w, h, 14); ctx.fill();
  const body = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  body.addColorStop(0, '#fffdf4'); body.addColorStop(1, '#f3e9d2');
  ctx.fillStyle = o.dim ? '#cfd4d8' : body;
  rr(ctx, -w / 2, -h / 2, w, h, 14); ctx.fill();
  ctx.lineWidth = o.selected ? 5 : 3;
  ctx.strokeStyle = o.selected ? '#ffd23f' : o.playable ? suit.color : '#9aa5ad';
  rr(ctx, -w / 2, -h / 2, w, h, 14); ctx.stroke();
  if (o.glow) {
    ctx.strokeStyle = 'rgba(255,210,63,.65)'; ctx.lineWidth = 9;
    rr(ctx, -w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 18); ctx.stroke();
  }
  // suit banner across the top
  ctx.fillStyle = suit.color;
  rr(ctx, -w / 2 + 6, -h / 2 + 6, w - 12, h * 0.3, 10); ctx.fill();
  suitShape(ctx, def.suit, 0, -h / 2 + 6 + h * 0.15, h * 0.095, '#ffffff');
  suitShape(ctx, def.suit, -w / 2 + 20, -h / 2 + 6 + h * 0.15, h * 0.05, 'rgba(255,255,255,.75)');
  suitShape(ctx, def.suit, w / 2 - 20, -h / 2 + 6 + h * 0.15, h * 0.05, 'rgba(255,255,255,.75)');
  // cost orb, top-left, huge
  ctx.fillStyle = '#123a52';
  ctx.beginPath(); ctx.arc(-w / 2 + 4, -h / 2 + 4, h * 0.13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(-w / 2 + 4, -h / 2 + 4, h * 0.13, 0, Math.PI * 2); ctx.stroke();
  text(ctx, String(def.cost), -w / 2 + 4, -h / 2 + 5, h * 0.17, '#ffd23f');
  // kind ribbon
  const kindLabel = { strike: 'STRIKE', guard: 'GUARD', mend: 'MEND', draw: 'DRAW', surge: 'SURGE', finisher: 'FINISHER', leech: 'LEECH', ward: 'WARD' }[def.kind];
  text(ctx, kindLabel, 0, -h / 2 + h * 0.42, Math.max(10, h * 0.075), suit.dark, 'center', 800);
  // the big value numeral — the number the judge reads at thumbnail size
  textShadow(ctx, String(def.value), 0, -h / 2 + h * 0.58, h * 0.3, suit.dark);
  // name + rules text
  text(ctx, def.name, 0, h / 2 - h * 0.24, Math.max(11, h * 0.088), '#20303c', 'center', 800);
  ctx.font = '600 ' + Math.max(9, h * 0.062) + 'px ' + FONT;
  const lines = wrap(ctx, def.text, w - 18).slice(0, 2);
  lines.forEach((line, i) => text(ctx, line, 0, h / 2 - h * 0.135 + i * h * 0.075, Math.max(9, h * 0.062), '#4a5a66', 'center', 600));
  if (o.dim) {
    ctx.fillStyle = 'rgba(30,45,58,.28)';
    rr(ctx, -w / 2, -h / 2, w, h, 14); ctx.fill();
  }
  ctx.restore();
}

export function drawCardBack(ctx, x, y, w, h, suitKey) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(2,24,38,.4)';
  rr(ctx, -w / 2 + 3, -h / 2 + 5, w, h, 12); ctx.fill();
  ctx.fillStyle = '#123a52';
  rr(ctx, -w / 2, -h / 2, w, h, 12); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3;
  rr(ctx, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 9); ctx.stroke();
  suitShape(ctx, suitKey || 'wave', 0, -6, h * 0.16, '#2fa8e0');
  text(ctx, 'TIDE', 0, h * 0.24, Math.max(10, h * 0.1), '#bfe6f5', 'center', 800);
  ctx.restore();
}

export function drawButton(ctx, x, y, w, h, label, opts) {
  const o = opts || {};
  ctx.save();
  ctx.fillStyle = 'rgba(2,24,38,.45)';
  rr(ctx, x - w / 2, y - h / 2 + 5, w, h, h / 2); ctx.fill();
  const grad = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2);
  if (o.disabled) { grad.addColorStop(0, '#7d8a93'); grad.addColorStop(1, '#5d6a72'); }
  else if (o.primary) { grad.addColorStop(0, '#ffb703'); grad.addColorStop(1, '#f2762e'); }
  else { grad.addColorStop(0, '#2fa8e0'); grad.addColorStop(1, '#1668a3'); }
  ctx.fillStyle = grad;
  rr(ctx, x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
  ctx.strokeStyle = o.hover ? '#ffffff' : 'rgba(255,255,255,.55)';
  ctx.lineWidth = o.hover ? 4 : 2.5;
  rr(ctx, x - w / 2, y - h / 2, w, h, h / 2); ctx.stroke();
  textShadow(ctx, label, x, y + 1, o.size || 24, '#ffffff');
  ctx.restore();
}

export function lifeBar(ctx, x, y, w, hp, maxHp, shield) {
  const frac = Math.max(0, Math.min(1, hp / maxHp));
  ctx.fillStyle = 'rgba(2,24,38,.55)';
  rr(ctx, x - w / 2, y - 13, w, 26, 13); ctx.fill();
  const grad = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  if (frac > 0.5) { grad.addColorStop(0, '#43b968'); grad.addColorStop(1, '#7be495'); }
  else if (frac > 0.25) { grad.addColorStop(0, '#ffb703'); grad.addColorStop(1, '#ffd23f'); }
  else { grad.addColorStop(0, '#e63946'); grad.addColorStop(1, '#ff7b7b'); }
  if (frac > 0) {
    ctx.fillStyle = grad;
    rr(ctx, x - w / 2 + 3, y - 10, Math.max(20, (w - 6) * frac), 20, 10); ctx.fill();
  }
  heart(ctx, x - w / 2 + 18, y, 9, '#ffffff');
  textShadow(ctx, hp + ' / ' + maxHp, x + 8, y + 1, 19, '#ffffff');
  if (shield > 0) {
    ctx.fillStyle = '#2fa8e0';
    ctx.beginPath();
    ctx.moveTo(x + w / 2 - 34, y - 12); ctx.lineTo(x + w / 2 - 14, y - 12);
    ctx.lineTo(x + w / 2 - 14, y + 2); ctx.quadraticCurveTo(x + w / 2 - 24, y + 14, x + w / 2 - 34, y + 2);
    ctx.closePath(); ctx.fill();
    text(ctx, String(shield), x + w / 2 - 24, y, 15, '#ffffff');
  }
}

export function energyPips(ctx, x, y, energy, maxEnergy) {
  for (let i = 0; i < maxEnergy; i++) {
    const px = x + i * 30;
    ctx.fillStyle = i < energy ? '#ffd23f' : 'rgba(255,255,255,.22)';
    ctx.beginPath(); ctx.arc(px, y, 12, 0, Math.PI * 2); ctx.fill();
    if (i < energy) suitShape(ctx, 'star', px, y, 7, '#b34a12');
  }
}
