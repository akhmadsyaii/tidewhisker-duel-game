// Tidewhisker Duel entry point: app state, input, animation events,
// deterministic screenshot staging (?shot=cover|ladder|boss|win|loss)
// and the autopilot balance proof (?selftest=1).

import { STARTER_DECK, REWARD_POOL, cardDef } from './cards.js';
import { CAPTAINS } from './opponents.js';
import { newDuel, playCard, endPlayerTurn, canPlay, selfTest, makeRng, shuffle } from './duel.js';
import { render } from './render.js';
import { sfx, setMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);

const app = {
  screen: 'title',
  difficulty: 'steady',
  unlocked: 0,
  stars: {},
  deckIds: STARTER_DECK.slice(),
  duel: null,
  hits: [],
  hover: null,
  selected: -1,
  floaters: [],
  particles: [],
  banner: null,
  message: '',
  help: false,
  paused: false,
  muted: false,
  shake: 0,
  foeMood: 'idle', foeMoodUntil: 0,
  playerMood: 'idle', playerMoodUntil: 0,
  dealAnim: {},
  rewardChoices: [],
  rewardPicked: null,
  earnedStars: 0,
  selfTestRows: null,
};

// ---- persistence (ladder progress, stars, drafted deck) ----
function save() {
  try {
    localStorage.setItem('tidewhisker', JSON.stringify({
      unlocked: app.unlocked, stars: app.stars, deckIds: app.deckIds, difficulty: app.difficulty,
    }));
  } catch (e) { /* private mode: play session-only */ }
}
function load() {
  try {
    const raw = localStorage.getItem('tidewhisker');
    if (!raw) return;
    const data = JSON.parse(raw);
    if (typeof data.unlocked === 'number') app.unlocked = Math.min(CAPTAINS.length - 1, data.unlocked);
    if (data.stars) app.stars = data.stars;
    if (Array.isArray(data.deckIds) && data.deckIds.length >= 12) app.deckIds = data.deckIds;
    if (data.difficulty) app.difficulty = data.difficulty;
  } catch (e) { /* fresh captain */ }
}
load();

// ---- feedback helpers ----
function floater(text, x, y, color, size) {
  app.floaters.push({ text, x, y, color: color || '#ffd23f', size: size || 40, born: performance.now() });
}
function burst(x, y, color, count) {
  for (let i = 0; i < (count || 18); i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = 0.4 + Math.random() * 1.1;
    app.particles.push({
      x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 0.5,
      r: 3 + Math.random() * 5, color, born: performance.now(), life: 650 + Math.random() * 500,
    });
  }
}
function banner(text, ms) {
  app.banner = { text, until: performance.now() + (ms || 1500) };
}
function markDealt(cards) {
  const now = performance.now();
  cards.forEach((card, i) => { app.dealAnim[card.uid] = now + i * 90; });
  if (cards.length) sfx.deal();
}

// Translate duel-rule events into sound, floaters, shake and moods.
function applyEvents(events) {
  for (const ev of events) {
    if (ev.type === 'damage') {
      const foeSide = ev.side === 'foe';
      floater('-' + ev.amount + (ev.blocked ? ' (' + ev.blocked + ' blocked)' : ''),
        foeSide ? 210 : 190, foeSide ? 210 : 500, ev.amount >= 10 ? '#ff5252' : '#ffd23f', ev.amount >= 10 ? 54 : 42);
      burst(foeSide ? 210 : 190, foeSide ? 230 : 520, '#ffd23f', ev.amount >= 10 ? 30 : 16);
      if (ev.amount >= 8) app.shake = Math.min(16, ev.amount);
      if (foeSide) { app.foeMood = 'hit'; app.foeMoodUntil = performance.now() + 650; }
      else { app.playerMood = 'hit'; app.playerMoodUntil = performance.now() + 650; }
      sfx.hit(ev.amount >= 10);
    } else if (ev.type === 'shield') {
      floater('+' + ev.amount + ' shield', ev.side === 'player' ? 190 : 210, ev.side === 'player' ? 470 : 180, '#7fd4ff', 32);
      sfx.shield();
    } else if (ev.type === 'mend') {
      if (ev.amount > 0) floater('+' + ev.amount + ' life', ev.side === 'player' ? 190 : 210, ev.side === 'player' ? 470 : 180, '#7be495', 32);
      sfx.mend();
    } else if (ev.type === 'surge') {
      banner('TIDE SURGE x' + ev.chain + '!', 1300);
      burst(680, 430, '#ffd23f', 42);
      sfx.surge();
    } else if (ev.type === 'interrupt') {
      banner('CHARGE INTERRUPTED!', 1400);
      sfx.surge();
    } else if (ev.type === 'intent' && ev.kind === 'roar') {
      banner('TIDAL ROAR!', 1500);
      app.shake = 18;
      sfx.roar();
    } else if (ev.type === 'discard') {
      floater('Lost ' + cardDef(ev.id).name + '!', 680, 520, '#ff9e9e', 30);
    } else if (ev.type === 'play') {
      sfx.play();
    }
  }
}

function finishDuelIfOver() {
  const d = app.duel;
  if (!d || !d.over) return false;
  if (d.over === 'win') {
    const frac = d.player.hp / d.player.maxHp;
    app.earnedStars = frac > 0.66 ? 3 : frac > 0.33 ? 2 : 1;
    const capId = d.captain.id;
    app.stars[capId] = Math.max(app.stars[capId] || 0, app.earnedStars);
    app.unlocked = Math.max(app.unlocked, Math.min(CAPTAINS.length - 1, d.captainIndex + 1));
    const rng = makeRng(d.seed + d.turn * 131);
    app.rewardChoices = shuffle(REWARD_POOL, rng).slice(0, 3);
    app.rewardPicked = null;
    app.screen = 'win';
    sfx.win();
    burst(640, 300, '#ffd23f', 60);
  } else {
    app.screen = 'loss';
    sfx.lose();
  }
  save();
  return true;
}

function startDuel(captainIndex, seed) {
  app.duel = newDuel(captainIndex, app.difficulty, app.deckIds, seed || (Date.now() % 100000));
  app.screen = 'duel';
  app.selected = -1;
  app.message = 'Chain same-suit cards for +2. Watch the intent banner!';
  app.floaters = []; app.particles = [];
  markDealt(app.duel.player.hand);
  sfx.deal();
}

function doPlayCard(index) {
  const d = app.duel;
  if (!d || d.phase !== 'player' || d.over) return;
  if (!canPlay(d, 'player', index)) {
    app.message = 'Not enough energy for that card.';
    sfx.deny();
    return;
  }
  const before = new Set(d.player.hand.map((c) => c.uid));
  const events = playCard(d, 'player', index);
  app.selected = -1;
  app.message = '';
  applyEvents(events);
  markDealt(d.player.hand.filter((c) => !before.has(c.uid)));
  finishDuelIfOver();
}

function doEndTurn() {
  const d = app.duel;
  if (!d || d.phase !== 'player' || d.over) return;
  app.message = '';
  const before = new Set(d.player.hand.map((c) => c.uid));
  const events = endPlayerTurn(d);
  applyEvents(events);
  markDealt(d.player.hand.filter((c) => !before.has(c.uid)));
  if (!finishDuelIfOver()) {
    app.message = 'Your turn — ' + d.intent.label;
  }
}

function handleAction(action, data) {
  sfx.click();
  if (action === 'start-duel') startDuel(data);
  else if (action === 'difficulty') { app.difficulty = data; save(); }
  else if (action === 'help') app.help = !app.help;
  else if (action === 'pause') app.paused = !app.paused;
  else if (action === 'mute') { app.muted = !app.muted; setMuted(app.muted); }
  else if (action === 'play-card') doPlayCard(data);
  else if (action === 'end-turn') doEndTurn();
  else if (action === 'ladder') { app.screen = 'title'; app.paused = false; app.help = false; }
  else if (action === 'retry') startDuel(app.duel.captainIndex);
  else if (action === 'next-duel') startDuel(Math.min(CAPTAINS.length - 1, app.duel.captainIndex + 1));
  else if (action === 'reward') {
    app.rewardPicked = data;
    app.deckIds.push(data);
    save();
    floater(cardDef(data).name + ' added!', 880, 400, '#7be495', 36);
    sfx.surge();
  }
}

// ---- input: mouse + keyboard ----
function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * 1280,
    y: ((event.clientY - rect.top) / rect.height) * 720,
  };
}
canvas.addEventListener('pointermove', (event) => { app.hover = canvasPos(event); });
canvas.addEventListener('pointerdown', (event) => {
  const pos = canvasPos(event);
  app.hover = pos;
  // topmost hit wins (later hits are drawn later)
  for (let i = app.hits.length - 1; i >= 0; i--) {
    const h = app.hits[i];
    if (pos.x >= h.x && pos.x <= h.x + h.w && pos.y >= h.y && pos.y <= h.y + h.h) {
      handleAction(h.action, h.data);
      return;
    }
  }
});
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'h') { app.help = !app.help; return; }
  if (key === 'm') { app.muted = !app.muted; setMuted(app.muted); return; }
  if (key === 'p') { if (app.screen === 'duel') app.paused = !app.paused; return; }
  if (app.help || app.paused) { if (key === 'escape') { app.help = false; app.paused = false; } return; }
  if (app.screen === 'title') {
    const n = parseInt(key, 10);
    if (n >= 1 && n <= CAPTAINS.length && n - 1 <= app.unlocked) startDuel(n - 1);
    return;
  }
  if (app.screen !== 'duel') {
    if (key === 'enter') handleAction(app.screen === 'win' && app.duel.captainIndex < CAPTAINS.length - 1 ? 'next-duel' : 'retry');
    if (key === 'escape') handleAction('ladder');
    return;
  }
  const handSize = app.duel.player.hand.length;
  if (key === 'e') doEndTurn();
  else if (key === 'arrowright' || key === 'arrowdown') app.selected = Math.min(handSize - 1, app.selected + 1);
  else if (key === 'arrowleft' || key === 'arrowup') app.selected = Math.max(0, app.selected - 1);
  else if (key === 'enter' && app.selected >= 0) doPlayCard(app.selected);
  else {
    const n = parseInt(key, 10);
    if (n >= 1 && n <= handSize) {
      if (app.selected === n - 1) doPlayCard(n - 1);
      else app.selected = n - 1;
    }
  }
});

// ---- canvas sizing: fit window, keep 16:9 ----
function fit() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.style.width = Math.floor(1280 * scale) + 'px';
  canvas.style.height = Math.floor(720 * scale) + 'px';
  const fb = document.getElementById('fallback');
  if (fb) fb.style.display = 'none';
}
window.addEventListener('resize', fit);
fit();

// ---- deterministic screenshot staging ----
// ?shot=cover  busy mid-duel table (the cover: both hands, costs, life)
// ?shot=ladder title + captain ladder with stars and locks
// ?shot=boss   Admiral climax: surge chain, low life, big damage
// ?shot=win    victory results + reward draft
// ?shot=loss   washed-out screen (exists and is reachable)
function stageShot(name) {
  const seed = parseInt(params.get('seed') || '7', 10);
  if (name === 'ladder') {
    app.unlocked = 3;
    app.stars = { pip: 3, miso: 2, ember: 1 };
    app.deckIds = STARTER_DECK.concat(['undertow', 'aurora_fang']);
    app.screen = 'title';
    return;
  }
  if (name === 'cover') {
    app.difficulty = 'steady';
    startDuel(2, seed); // Captain Emberpaw, charging
    const d = app.duel;
    d.turn = 4;
    d.player.hp = 27; d.player.shield = 6; d.player.energy = 3; d.player.maxEnergy = 4;
    d.foe.hp = 31; d.foe.shield = 4;
    d.player.chainSuit = 'wave'; d.player.chain = 2;
    d.intent = { kind: 'charge', damage: 14, label: 'Charging 14 — deal 6+ to interrupt!' };
    d.lastPlayed = [
      { side: 'foe', id: 'ember_claw', uid: 9001, turn: 3 },
      { side: 'player', id: 'paw_swipe', uid: 9002, turn: 4 },
      { side: 'player', id: 'tide_slap', uid: 9003, turn: 4 },
    ];
    app.message = 'Wave chain x2 — one more Wave card surges!';
    floater('-10', 214, 196, '#ff5252', 54);
    floater('+6 shield', 190, 452, '#7fd4ff', 32);
    app.foeMood = 'hit'; app.foeMoodUntil = performance.now() + 60000;
    return;
  }
  if (name === 'boss') {
    app.difficulty = 'stormy';
    startDuel(5, seed);
    const d = app.duel;
    d.turn = 9;
    d.player.hp = 9; d.player.shield = 11; d.player.energy = 2; d.player.maxEnergy = 5;
    d.foe.hp = 17; d.foe.shield = 0;
    d.player.chainSuit = 'star'; d.player.chain = 3;
    d.intent = { kind: 'roar', damage: 11, label: 'TIDAL ROAR 11 — shield or lose a card' };
    d.lastPlayed = [
      { side: 'player', id: 'star_nap', uid: 9101, turn: 9 },
      { side: 'player', id: 'moon_milk', uid: 9102, turn: 9 },
      { side: 'player', id: 'comet_paw', uid: 9103, turn: 9 },
      { side: 'foe', id: 'furnace_purr', uid: 9104, turn: 8 },
    ];
    app.message = '';
    banner('TIDE SURGE x3!', 60000);
    floater('-21', 214, 190, '#ff5252', 64);
    floater('-11 roar blocked', 196, 452, '#7fd4ff', 30);
    app.foeMood = 'hit'; app.foeMoodUntil = performance.now() + 60000;
    return;
  }
  if (name === 'win' || name === 'loss') {
    app.difficulty = 'steady';
    startDuel(2, seed);
    const d = app.duel;
    d.turn = 7;
    d.player.cardsPlayed = 16;
    d.player.damageDealt = 58;
    if (name === 'win') {
      d.player.hp = 29; d.foe.hp = 0; d.over = 'win';
      app.earnedStars = 3;
      app.rewardChoices = ['aurora_fang', 'nine_lives', 'harbor_bell'];
      app.rewardPicked = null;
      app.screen = 'win';
    } else {
      d.player.hp = 0; d.foe.hp = 12; d.over = 'loss';
      app.screen = 'loss';
    }
  }
}

if (params.get('selftest') === '1') {
  app.selfTestRows = selfTest();
  app.screen = 'selftest';
  const summary = app.selfTestRows.map((r) => r.captain + ' ' + r.pilot + ' ' + r.wins + '/' + r.of).join('; ');
  document.title = 'SELFTEST ' + summary;
  const div = document.createElement('div');
  div.id = 'selftest-result';
  div.textContent = summary;
  document.body.appendChild(div);
} else if (params.get('shot')) {
  stageShot(params.get('shot'));
}

// ---- main loop ----
let lastShakeDecay = performance.now();
function frame(now) {
  const t = now / 1000;
  if (app.shake > 0 && now - lastShakeDecay > 30) {
    app.shake = Math.max(0, app.shake - 2.2);
    lastShakeDecay = now;
  }
  render(app, ctx, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
