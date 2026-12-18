// Screen rendering for Tidewhisker Duel. Every frame rebuilds app.hits
// (clickable rectangles with an action name) so input stays in one place.

import { SUITS, cardDef } from './cards.js';
import { CAPTAINS, DIFFICULTIES } from './opponents.js';
import {
  W, H, rr, text, textShadow, wrap, suitShape, heart, starBadge,
  drawCat, drawTable, drawCard, drawCardBack, drawButton, lifeBar, energyPips,
} from './art.js';

const PLAYER_LOOK = { fur: '#f2f2f7', belly: '#ffffff', hat: '#2fa8e0' };

function hit(app, x, y, w, h, action, data) {
  app.hits.push({ x: x - w / 2, y: y - h / 2, w, h, action, data });
}
function hovered(app, x, y, w, h) {
  return app.hover && Math.abs(app.hover.x - x) <= w / 2 && Math.abs(app.hover.y - y) <= h / 2;
}
function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = 'rgba(2,24,38,.45)';
  rr(ctx, x - w / 2, y - h / 2 + 6, w, h, 22); ctx.fill();
  ctx.fillStyle = fill || 'rgba(6,40,61,.88)';
  rr(ctx, x - w / 2, y - h / 2, w, h, 22); ctx.fill();
  ctx.strokeStyle = 'rgba(160,225,255,.4)'; ctx.lineWidth = 2.5;
  rr(ctx, x - w / 2, y - h / 2, w, h, 22); ctx.stroke();
}

export function render(app, ctx, t) {
  app.hits = [];
  const bossMood = app.screen === 'duel' && app.duel && app.duel.captain.boss;
  drawTable(ctx, t, bossMood ? 'boss' : 'sea');
  if (app.shake > 0) {
    ctx.save();
    ctx.translate((Math.random() - 0.5) * app.shake, (Math.random() - 0.5) * app.shake);
  }
  if (app.screen === 'title') drawTitle(app, ctx, t);
  else if (app.screen === 'duel') drawDuel(app, ctx, t);
  else if (app.screen === 'win') drawEnd(app, ctx, t, true);
  else if (app.screen === 'loss') drawEnd(app, ctx, t, false);
  else if (app.screen === 'selftest') drawSelfTest(app, ctx, t);
  drawParticles(app, ctx);
  drawFloaters(app, ctx);
  if (app.shake > 0) ctx.restore();
  if (app.banner && app.banner.until > performance.now()) drawBanner(app, ctx);
  if (app.help) drawHelp(app, ctx);
  if (app.paused) drawPause(app, ctx);
}

function drawBanner(app, ctx) {
  const remain = app.banner.until - performance.now();
  const alpha = Math.min(1, remain / 350);
  ctx.save();
  ctx.globalAlpha = alpha;
  panel(ctx, W / 2, 368, Math.max(420, app.banner.text.length * 21), 60, 'rgba(122,32,32,.92)');
  textShadow(ctx, app.banner.text, W / 2, 369, 34, '#ffd23f');
  ctx.restore();
}

function drawFloaters(app, ctx) {
  const now = performance.now();
  app.floaters = app.floaters.filter((f) => now - f.born < 1400);
  for (const f of app.floaters) {
    const age = (now - f.born) / 1400;
    ctx.save();
    ctx.globalAlpha = 1 - age * age;
    textShadow(ctx, f.text, f.x, f.y - age * 74, f.size || 40, f.color || '#ffd23f');
    ctx.restore();
  }
}

function drawParticles(app, ctx) {
  const now = performance.now();
  app.particles = app.particles.filter((p) => now - p.born < p.life);
  for (const p of app.particles) {
    const age = (now - p.born) / p.life;
    ctx.save();
    ctx.globalAlpha = 1 - age;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x + p.vx * age * 90, p.y + p.vy * age * 90 + age * age * 60, p.r * (1 - age * 0.5), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// ---------- Title + captain ladder ----------
function drawTitle(app, ctx, t) {
  textShadow(ctx, 'TIDEWHISKER', 352, 118, 74, '#ffffff');
  textShadow(ctx, 'DUEL', 352, 182, 74, '#ffd23f');
  text(ctx, 'Chubby cat captains. One tide table. Best hand wins.', 352, 232, 21, '#bfe6f5');
  drawCat(ctx, 250, 418, 1.55, PLAYER_LOOK, 'win', t);
  drawCat(ctx, 478, 438, 1.25, CAPTAINS[5], 'charge', t + 2);
  // fanned sample cards under the hero cats
  const sample = ['tide_slap', 'furnace_purr', 'comet_paw'];
  sample.forEach((id, i) => {
    ctx.save();
    ctx.translate(352 + (i - 1) * 118, 600);
    ctx.rotate((i - 1) * 0.13);
    drawCard(ctx, id, 0, 0, 104, 146, { playable: true });
    ctx.restore();
  });
  text(ctx, 'Chain same-suit cards. Read the intent. Interrupt the charge.', 352, 688, 16, '#8fd0ea');

  // Ladder panel
  panel(ctx, 958, 356, 520, 596);
  textShadow(ctx, 'CAPTAIN LADDER', 958, 96, 34, '#ffd23f');
  text(ctx, 'Beat a captain to unlock the next. Earn up to 3 stars.', 958, 128, 16, '#bfe6f5');
  CAPTAINS.forEach((cap, i) => {
    const y = 178 + i * 66;
    const unlocked = i <= app.unlocked;
    const isHover = hovered(app, 958, y, 478, 58);
    ctx.fillStyle = cap.boss ? 'rgba(217,4,41,.28)' : isHover && unlocked ? 'rgba(47,168,224,.35)' : 'rgba(255,255,255,.07)';
    rr(ctx, 958 - 239, y - 29, 478, 58, 14); ctx.fill();
    ctx.strokeStyle = cap.boss ? '#ff7b7b' : 'rgba(160,225,255,.35)';
    ctx.lineWidth = 2;
    rr(ctx, 958 - 239, y - 29, 478, 58, 14); ctx.stroke();
    drawCat(ctx, 756, y + 16, 0.34, cap, unlocked ? 'idle' : 'lose', t + i);
    text(ctx, (i + 1) + '. ' + cap.name, 800, y - 11, cap.boss ? 21 : 20, unlocked ? '#ffffff' : '#8fa5b1', 'left', 800);
    text(ctx, unlocked ? cap.title + '  -  ' + cap.hp + ' life' : 'Locked - beat the captain above', 800, y + 14, 15, '#a8cede', 'left', 600);
    suitShape(ctx, cap.suit, 1118, y, 13, SUITS[cap.suit].color);
    for (let s = 0; s < 3; s++) starBadge(ctx, 1152 + s * 26, y, 11, (app.stars[cap.id] || 0) > s);
    if (unlocked) hit(app, 958, y, 478, 58, 'start-duel', i);
  });
  // difficulty + deck + help row
  const diffKeys = Object.keys(DIFFICULTIES);
  diffKeys.forEach((key, i) => {
    const x = 806 + i * 152;
    const active = app.difficulty === key;
    drawButton(ctx, x, 596, 140, 46, DIFFICULTIES[key].name, {
      primary: active, hover: hovered(app, x, 596, 140, 46), size: 20,
    });
    hit(app, x, 596, 140, 46, 'difficulty', key);
  });
  text(ctx, DIFFICULTIES[app.difficulty].note + '   Your deck: ' + app.deckIds.length + ' cards', 958, 638, 16, '#bfe6f5');
  drawButton(ctx, 958, 676, 300, 44, 'How to play  (H)', { hover: hovered(app, 958, 676, 300, 44), size: 19 });
  hit(app, 958, 676, 300, 44, 'help');
}

// ---------- The duel table ----------
function drawDuel(app, ctx, t) {
  const d = app.duel;
  const foe = d.foe, player = d.player;
  // HUD header: title lives here so the cover shot carries the name
  panel(ctx, W / 2, 76, 760, 52, 'rgba(6,40,61,.82)');
  textShadow(ctx, 'TIDEWHISKER DUEL', 330, 77, 27, '#ffffff', 'left');
  suitShape(ctx, 'wave', 300, 76, 13, '#2fa8e0');
  text(ctx, 'Turn ' + d.turn, 640, 77, 22, '#ffd23f');
  text(ctx, DIFFICULTIES[d.difficultyKey].name + '  -  Captain ' + (d.captainIndex + 1) + ' of 6', 852, 77, 18, '#bfe6f5', 'left');
  drawButton(ctx, 1168, 76, 118, 42, app.muted ? 'Sound off' : 'Sound on', { size: 16, hover: hovered(app, 1168, 76, 118, 42) });
  hit(app, 1168, 76, 118, 42, 'mute');

  // Foe cat + life (top-left), player cat + life (bottom-left)
  const foeMood = app.foeMoodUntil > performance.now() ? app.foeMood : (d.intent && d.intent.kind === 'charge' ? 'charge' : 'idle');
  drawCat(ctx, 196, 238, 1.12, d.captain, foeMood, t);
  textShadow(ctx, d.captain.name, 196, 128, 23, '#ffffff');
  lifeBar(ctx, 196, 352, 252, foe.hp, foe.maxHp, foe.shield);
  text(ctx, d.captain.quote, 196, 384, 14.5, '#a8cede');

  const playerMood = app.playerMoodUntil > performance.now() ? app.playerMood : 'idle';
  drawCat(ctx, 152, 528, 1.0, PLAYER_LOOK, playerMood, t + 1);
  textShadow(ctx, 'CAPTAIN YOU', 162, 428, 21, '#ffffff');
  lifeBar(ctx, 196, 646, 252, player.hp, player.maxHp, player.shield);

  // Opponent hand, face-up and readable across the top of the table
  text(ctx, 'OPPONENT HAND', 742, 122, 16, '#8fd0ea');
  const foeHand = foe.hand;
  foeHand.forEach((card, i) => {
    const spread = Math.min(104, 560 / Math.max(1, foeHand.length));
    const x = 742 + (i - (foeHand.length - 1) / 2) * spread;
    ctx.save();
    ctx.translate(x, 206);
    ctx.rotate((i - (foeHand.length - 1) / 2) * 0.045);
    drawCard(ctx, card.id, 0, 0, 92, 130, { playable: false });
    ctx.restore();
  });
  // foe deck + discard
  drawCardBack(ctx, 1118, 206, 76, 108, d.captain.suit);
  text(ctx, 'Deck ' + foe.deck.length, 1118, 272, 15, '#bfe6f5');
  text(ctx, 'Discard ' + foe.discard.length, 1118, 292, 14, '#8fd0ea');

  // Intent banner: the readable counterplay
  const intent = d.intent;
  const danger = intent && ['charge', 'roar', 'heavy'].includes(intent.kind);
  panel(ctx, 742, 322, 640, 56, danger ? 'rgba(122,32,32,.92)' : 'rgba(6,40,61,.88)');
  if (intent) {
    suitShape(ctx, d.captain.suit, 452, 322, 15, SUITS[d.captain.suit].color);
    textShadow(ctx, 'NEXT: ' + intent.label, 758, 323, 23, danger ? '#ffd23f' : '#ffffff');
  }

  // Centre: last cards played + chain meter
  const recent = d.lastPlayed.slice(-4);
  recent.forEach((played, i) => {
    const x = 560 + i * 104;
    ctx.save();
    ctx.translate(x, 446);
    ctx.rotate((i - 1.5) * 0.06);
    drawCard(ctx, played.id, 0, 0, 84, 118, { playable: played.side === 'player' });
    ctx.restore();
    text(ctx, played.side === 'player' ? 'YOU' : 'FOE', x, 514, 13, played.side === 'player' ? '#ffd23f' : '#ff9e9e');
  });
  if (player.chain > 0) {
    const suit = SUITS[player.chainSuit];
    panel(ctx, 1008, 428, 252, 104, 'rgba(6,40,61,.9)');
    suitShape(ctx, player.chainSuit, 918, 404, 17, suit.color);
    textShadow(ctx, 'CHAIN x' + player.chain, 1032, 404, 27, '#ffd23f');
    text(ctx, player.chain >= 2 ? 'Next ' + suit.name + ' card: +2' + (player.chain >= 2 ? ', surge at 3!' : '') : 'Play another ' + suit.name + ' card for +2', 1008, 442, 16, '#bfe6f5');
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < player.chain ? suit.color : 'rgba(255,255,255,.2)';
      ctx.beginPath(); ctx.arc(968 + i * 40, 468, 12, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    panel(ctx, 1008, 428, 252, 104, 'rgba(6,40,61,.75)');
    text(ctx, 'SUIT CHAIN', 1008, 404, 20, '#8fd0ea');
    text(ctx, 'Same suit twice: +2 value.', 1008, 432, 16, '#bfe6f5');
    text(ctx, 'Three in a row: TIDE SURGE!', 1008, 458, 16, '#ffd23f');
  }

  // Player hand, big and fanned along the bottom
  const hand = player.hand;
  const cardW = hand.length > 6 ? 118 : 134;
  const cardH = cardW * 1.4;
  const spread = Math.min(134, 660 / Math.max(1, hand.length));
  hand.forEach((card, i) => {
    const def = cardDef(card.id);
    const playable = def.cost <= player.energy && d.phase === 'player' && !d.over;
    const x = 706 + (i - (hand.length - 1) / 2) * spread;
    const isHover = hovered(app, x, 614, cardW, cardH);
    const lift = isHover && playable ? 34 : app.selected === i ? 22 : 0;
    const dealAge = app.dealAnim && app.dealAnim[card.uid] ? (performance.now() - app.dealAnim[card.uid]) / 420 : 1;
    ctx.save();
    ctx.translate(x, 614 - lift + (1 - Math.min(1, dealAge)) * 60);
    ctx.rotate((i - (hand.length - 1) / 2) * 0.035);
    drawCard(ctx, card.id, 0, 0, cardW, cardH, {
      playable, dim: !playable, selected: app.selected === i,
      glow: playable && player.chainSuit === def.suit && player.chain >= 1,
      flip: Math.min(1, dealAge),
    });
    ctx.restore();
    text(ctx, String(i + 1), x, 614 - lift - cardH / 2 - 15, 16, playable ? '#ffd23f' : '#7d8a93');
    hit(app, x, 614 - lift, cardW, cardH, 'play-card', i);
  });

  // Energy, deck counts, end turn
  panel(ctx, 368, 512, 184, 118, 'rgba(6,40,61,.85)');
  text(ctx, 'ENERGY', 368, 472, 15, '#8fd0ea');
  energyPips(ctx, 316, 502, player.energy, player.maxEnergy);
  text(ctx, 'Deck ' + player.deck.length + '  -  Discard ' + player.discard.length, 368, 540, 15, '#bfe6f5');
  if (app.message) {
    panel(ctx, 706, 368, Math.max(380, app.message.length * 10.5), 36, 'rgba(6,40,61,.88)');
    text(ctx, app.message, 706, 369, 17, '#ffd23f');
  }
  const canEnd = d.phase === 'player' && !d.over;
  drawButton(ctx, 1146, 606, 196, 64, canEnd ? 'END TURN (E)' : 'FOE TURN...', {
    primary: canEnd, disabled: !canEnd, hover: hovered(app, 1146, 606, 196, 64), size: 21,
  });
  if (canEnd) hit(app, 1146, 606, 196, 64, 'end-turn');
  drawButton(ctx, 1146, 528, 196, 44, 'Help (H)', { size: 17, hover: hovered(app, 1146, 528, 196, 44) });
  hit(app, 1146, 528, 196, 44, 'help');
}

// ---------- Win / loss ----------
function drawEnd(app, ctx, t, won) {
  const d = app.duel;
  const cap = d.captain;
  if (won) {
    drawCat(ctx, 300, 392, 1.62, PLAYER_LOOK, 'win', t);
    drawCat(ctx, 300, 592, 0.8, cap, 'lose', t + 3);
    textShadow(ctx, 'VICTORY!', 300, 128, 64, '#ffd23f');
    text(ctx, cap.name + ' tips their hat to you.', 300, 176, 20, '#bfe6f5');
    for (let s = 0; s < 3; s++) starBadge(ctx, 238 + s * 62, 226, 26, app.earnedStars > s);
  } else {
    drawCat(ctx, 300, 380, 1.6, PLAYER_LOOK, 'lose', t);
    drawCat(ctx, 300, 592, 0.85, cap, 'win', t + 3);
    textShadow(ctx, 'WASHED OUT', 300, 128, 58, '#ff7b7b');
    text(ctx, cap.name + ' keeps the nap spot... this time.', 300, 176, 20, '#bfe6f5');
    text(ctx, '"' + cap.quote + '"', 300, 216, 18, '#8fd0ea');
  }
  panel(ctx, 880, 330, 640, 470);
  textShadow(ctx, won ? 'DUEL RESULTS' : 'DUEL REPORT', 880, 136, 34, '#ffffff');
  const rows = [
    ['Turns taken', String(d.turn)],
    ['Cards played', String(d.player.cardsPlayed)],
    ['Damage dealt', String(d.player.damageDealt)],
    ['Life remaining', d.player.hp + ' / ' + d.player.maxHp],
    ['Captain', cap.name],
    ['Difficulty', DIFFICULTIES[d.difficultyKey].name],
  ];
  rows.forEach(([label, value], i) => {
    const y = 190 + i * 38;
    text(ctx, label, 640, y, 20, '#a8cede', 'left', 600);
    text(ctx, value, 1120, y, 21, '#ffffff', 'right', 800);
  });
  if (won && app.rewardChoices && app.rewardChoices.length) {
    textShadow(ctx, app.rewardPicked ? 'Added to your deck!' : 'Pick 1 reward card for your deck:', 880, 440, 22, '#ffd23f');
    app.rewardChoices.forEach((id, i) => {
      const x = 700 + i * 180;
      const picked = app.rewardPicked === id;
      ctx.save();
      ctx.translate(x, 540);
      if (hovered(app, x, 540, 118, 165) && !app.rewardPicked) ctx.translate(0, -12);
      drawCard(ctx, id, 0, 0, 118, 165, { playable: true, selected: picked, dim: !!app.rewardPicked && !picked, glow: picked });
      ctx.restore();
      if (!app.rewardPicked) hit(app, x, 540, 118, 165, 'reward', id);
    });
  }
  if (!won) {
    textShadow(ctx, 'CAPTAIN TIP', 880, 440, 24, '#ffd23f');
    ctx.font = '600 20px "Trebuchet MS", system-ui, sans-serif';
    wrap(ctx, cap.habit + ' Draft reward cards after wins and your deck will outgrow this table.', 540)
      .forEach((line, i) => text(ctx, line, 880, 482 + i * 30, 20, '#e8f7ff', 'center', 600));
  }
  const nextIndex = d.captainIndex + 1;
  if (won && nextIndex < CAPTAINS.length) {
    drawButton(ctx, 730, 672, 280, 54, 'Next captain', { primary: true, hover: hovered(app, 730, 672, 280, 54), size: 22 });
    hit(app, 730, 672, 280, 54, 'next-duel');
  } else if (won) {
    textShadow(ctx, 'You rule the tide table, Admiral!', 730, 672, 24, '#ffd23f');
  }
  drawButton(ctx, 1040, 672, 250, 54, won ? 'Play again' : 'Retry duel', { primary: !won, hover: hovered(app, 1040, 672, 250, 54), size: 22 });
  hit(app, 1040, 672, 250, 54, 'retry');
  drawButton(ctx, 300, 672, 280, 50, 'Captain ladder', { hover: hovered(app, 300, 672, 280, 50), size: 20 });
  hit(app, 300, 672, 280, 50, 'ladder');
}

function drawHelp(app, ctx) {
  ctx.fillStyle = 'rgba(2,20,32,.72)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2, H / 2, 860, 600, 'rgba(6,40,61,.97)');
  textShadow(ctx, 'HOW TO DUEL', W / 2, 108, 40, '#ffd23f');
  const lines = [
    'Goal: bring the captain to 0 life before they do the same to you.',
    'Each turn you get energy (3, growing to 5). Click a card, or press',
    '1-8 then Enter, to play it. E ends your turn. The big number is the',
    'card value; the dark orb is its energy cost.',
    '',
    'SUIT CHAINS: play a card whose suit matches your last card this',
    'turn for +2 value. Three same-suit cards in a row trigger a TIDE',
    'SURGE (+4). Finisher cards pay +4 per chain link, so play them last.',
    'Suits: blue circle Wave, orange triangle Ember, green diamond',
    'Leaf, violet star Star — colour and shape always agree.',
    '',
    'READ THE INTENT: the banner shows the captain next move. Guard',
    'against big hits, deal 6+ damage to interrupt a charge, and keep',
    'some shield up when the Admiral roars or lose a card.',
    '',
    'Win duels to climb the ladder, earn stars, and draft a reward card',
    'into your deck. Keys: arrows select, Enter play, E end turn,',
    'P pause, M mute, H help.',
  ];
  lines.forEach((line, i) => text(ctx, line, W / 2 - 380, 162 + i * 27, 19, '#e8f7ff', 'left', 600));
  drawButton(ctx, W / 2, 652, 260, 50, 'Back to the table', { primary: true, hover: hovered(app, W / 2, 652, 260, 50), size: 20 });
  hit(app, W / 2, 652, 260, 50, 'help');
}

function drawPause(app, ctx) {
  ctx.fillStyle = 'rgba(2,20,32,.66)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2, H / 2, 520, 330, 'rgba(6,40,61,.97)');
  textShadow(ctx, 'PAUSED', W / 2, 262, 48, '#ffffff');
  text(ctx, 'The tide waits for no cat. Well, just this once.', W / 2, 312, 18, '#bfe6f5');
  drawButton(ctx, W / 2, 382, 300, 54, 'Resume (P)', { primary: true, hover: hovered(app, W / 2, 382, 300, 54), size: 22 });
  hit(app, W / 2, 382, 300, 54, 'pause');
  drawButton(ctx, W / 2, 456, 300, 50, 'Abandon to ladder', { hover: hovered(app, W / 2, 456, 300, 50), size: 20 });
  hit(app, W / 2, 456, 300, 50, 'ladder');
}

function drawSelfTest(app, ctx) {
  panel(ctx, W / 2, H / 2, 820, 560);
  textShadow(ctx, 'TIDEWHISKER SELF-TEST', W / 2, 150, 38, '#ffd23f');
  text(ctx, 'Autopilot balance proof, Steady difficulty, 8 seeds each.', W / 2, 196, 19, '#bfe6f5');
  (app.selfTestRows || []).forEach((row, i) => {
    const y = 258 + i * 52;
    text(ctx, row.captain, 330, y, 21, '#ffffff', 'left', 700);
    text(ctx, row.pilot + ' pilot', 700, y, 21, row.pilot === 'greedy' ? '#7be495' : '#ff9e9e', 'left', 700);
    text(ctx, row.wins + ' / ' + row.of + ' wins', 950, y, 23, '#ffd23f', 'right', 800);
  });
  text(ctx, 'Greedy reads intent and chains suits; random plays sloppily.', W / 2, 606, 18, '#a8cede');
}
