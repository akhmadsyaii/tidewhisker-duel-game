// Duel rules for Tidewhisker Duel: pure state + transitions, no drawing.
// The renderer animates the events this module returns; the autopilot
// pilots below play the same rules headlessly for balance self-tests.
//
// The decision each hand asks for:
//  - Energy is tight (3, growing to 5), so cost curve vs chain order matters.
//  - Same-suit chain: playing a card whose suit matches your previous card
//    this turn adds +2 to its value and grows the chain. A 3-link chain
//    triggers a Tide Surge (+4 more). Finishers pay 4 per chain link, so
//    you hoard them for the end of a chain.
//  - The opponent telegraphs next intent (attack / guard / charge / roar).
//    Guard counters attack, burst counters charge (6+ damage interrupts),
//    shield counters the boss roar. Reading the intent is the counterplay.

import { CARDS, STARTER_DECK, cardDef, makeDeck } from './cards.js';
import { CAPTAINS, DIFFICULTIES } from './opponents.js';

// Deterministic RNG (mulberry32) so screenshots and self-tests are stable.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle(list, rng) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function fighter(name, hp, deckIds, rng) {
  return {
    name, hp, maxHp: hp, shield: 0, energy: 3, maxEnergy: 3,
    deck: shuffle(makeDeck(deckIds), rng), hand: [], discard: [],
    chainSuit: null, chain: 0, cardsPlayed: 0, damageDealt: 0,
  };
}

export function newDuel(captainIndex, difficultyKey, playerDeckIds, seed) {
  const captain = CAPTAINS[captainIndex];
  const diff = DIFFICULTIES[difficultyKey] || DIFFICULTIES.steady;
  const rng = makeRng(seed);
  const foeHp = Math.round(captain.hp * diff.hpMul);
  const state = {
    captain, captainIndex, difficultyKey, diff, rng, seed,
    turn: 1, phase: 'player', over: null, // over: 'win' | 'loss'
    player: fighter('You', 38, playerDeckIds || STARTER_DECK, rng),
    foe: fighter(captain.name, foeHp, expandDeck(captain.deck), rng),
    intent: null, log: [], lastPlayed: [], surgeFlash: 0,
  };
  state.foe.maxEnergy = captain.energy;
  drawCards(state, state.player, 5);
  drawCards(state, state.foe, 5);
  startPlayerTurn(state, true);
  chooseIntent(state);
  return state;
}

// Foe decks are listed as 8 signature cards; double them for a real deck.
function expandDeck(ids) { return ids.concat(ids); }

export function drawCards(state, who, count) {
  const drawn = [];
  for (let i = 0; i < count; i++) {
    if (who.hand.length >= 8) break;
    if (who.deck.length === 0) {
      if (who.discard.length === 0) break;
      who.deck = shuffle(who.discard, state.rng);
      who.discard = [];
    }
    const card = who.deck.pop();
    who.hand.push(card);
    drawn.push(card);
  }
  return drawn;
}

function startPlayerTurn(state, first) {
  const p = state.player;
  p.maxEnergy = Math.min(5, 3 + Math.floor((state.turn - 1) / 3));
  p.energy = p.maxEnergy;
  p.shield = Math.floor(p.shield / 2); // shield fades, half carries over
  p.chainSuit = null; p.chain = 0;
  if (!first) drawCards(state, p, 2);
  state.phase = 'player';
}

// What the foe will do on its next turn, shown to the player in advance.
export function chooseIntent(state) {
  const pattern = state.captain.pattern;
  const kind = pattern[(state.turn - 1) % pattern.length];
  const dmg = Math.round(intentDamage(state, kind) * state.diff.dmgMul);
  state.intent = { kind, damage: dmg, label: intentLabel(kind, dmg) };
  return state.intent;
}
function intentDamage(state, kind) {
  const base = { attack: 6, heavy: 10, charge: 14, roar: 8, leech: 7, guard: 0, mend: 0, draw: 0 };
  return (base[kind] || 0) + Math.floor(state.turn / 4);
}
function intentLabel(kind, dmg) {
  switch (kind) {
    case 'attack': return 'Will strike for ' + dmg;
    case 'heavy': return 'Heavy blow: ' + dmg + ' incoming';
    case 'charge': return 'Charging ' + dmg + ' — deal 6+ to interrupt!';
    case 'roar': return 'TIDAL ROAR ' + dmg + ' — shield or lose a card';
    case 'leech': return 'Will leech ' + dmg + ' life';
    case 'guard': return 'Will guard and mend';
    case 'mend': return 'Will mend and snack';
    case 'draw': return 'Drawing for a chain';
    default: return 'Watching you';
  }
}

function dealDamage(state, from, to, amount, events, sourceName) {
  let left = amount;
  const blocked = Math.min(to.shield, left);
  to.shield -= blocked; left -= blocked;
  to.hp -= left;
  from.damageDealt += left;
  events.push({ type: 'damage', side: to === state.player ? 'player' : 'foe', amount: left, blocked, source: sourceName });
  if (to === state.foe && state.intent && state.intent.kind === 'charge' && left + blocked >= 6) {
    state.intent = { kind: 'stunned', damage: 0, label: 'Interrupted! The charge fizzles.' };
    events.push({ type: 'interrupt' });
  }
  checkOver(state, events);
  return left;
}
function checkOver(state, events) {
  if (state.over) return;
  if (state.foe.hp <= 0) { state.foe.hp = 0; state.over = 'win'; events.push({ type: 'over', result: 'win' }); }
  else if (state.player.hp <= 0) { state.player.hp = 0; state.over = 'loss'; events.push({ type: 'over', result: 'loss' }); }
}

// Play hand[index] for `side` ('player' | 'foe'). Returns event list.
export function playCard(state, side, index) {
  const events = [];
  const me = side === 'player' ? state.player : state.foe;
  const them = side === 'player' ? state.foe : state.player;
  const card = me.hand[index];
  if (!card || state.over) return events;
  const def = cardDef(card.id);
  if (def.cost > me.energy) return events;
  me.energy -= def.cost;
  me.hand.splice(index, 1);
  me.discard.push(card);
  me.cardsPlayed++;

  // Suit chain: same suit as the previous card this turn grows the chain.
  let bonus = 0;
  if (me.chainSuit === def.suit) { me.chain++; bonus = 2; }
  else { me.chainSuit = def.suit; me.chain = 1; }
  if (me.chain >= 3) { bonus += 4; events.push({ type: 'surge', side, chain: me.chain }); }
  const value = def.value + bonus;
  state.lastPlayed.push({ side, id: card.id, uid: card.uid, turn: state.turn });
  events.push({ type: 'play', side, id: card.id, chain: me.chain, bonus });

  switch (def.kind) {
    case 'strike':
      dealDamage(state, me, them, value, events, def.name);
      if (card.id === 'paw_swipe' && me.chain >= 2) drawCards(state, me, 1);
      if (card.id === 'belly_bounce') me.shield += 4;
      break;
    case 'finisher': {
      const total = def.value + 4 * Math.max(0, me.chain - 1) + bonus;
      dealDamage(state, me, them, total, events, def.name);
      break;
    }
    case 'guard': me.shield += value; events.push({ type: 'shield', side, amount: value }); break;
    case 'ward':
      me.shield += value;
      events.push({ type: 'shield', side, amount: value });
      dealDamage(state, me, them, card.id === 'harbor_bell' ? 4 : 3, events, def.name);
      break;
    case 'mend': {
      const healed = Math.min(me.maxHp - me.hp, value);
      me.hp += healed;
      events.push({ type: 'mend', side, amount: healed });
      if (card.id === 'moon_milk') drawCards(state, me, 1);
      break;
    }
    case 'draw': drawCards(state, me, def.value); events.push({ type: 'draw', side, amount: def.value }); break;
    case 'surge':
      me.energy += def.value;
      events.push({ type: 'energy', side, amount: def.value });
      if (card.id === 'star_nap') drawCards(state, me, 1);
      break;
    case 'leech': {
      const dealt = dealDamage(state, me, them, value, events, def.name);
      const healed = Math.min(me.maxHp - me.hp, Math.ceil(dealt / 2) + (card.id === 'kelp_knot' ? 2 : 0));
      me.hp += healed;
      events.push({ type: 'mend', side, amount: healed });
      break;
    }
  }
  return events;
}

export function canPlay(state, side, index) {
  const me = side === 'player' ? state.player : state.foe;
  const card = me.hand[index];
  return !!card && !state.over && cardDef(card.id).cost <= me.energy;
}

// End the player's turn: the foe acts on its telegraphed intent, playing
// visible cards from its own hand, then a fresh intent is telegraphed.
export function endPlayerTurn(state) {
  const events = [];
  if (state.over) return events;
  state.phase = 'foe';
  const foe = state.foe;
  foe.maxEnergy = Math.min(6, state.captain.energy + Math.floor((state.turn - 1) / 4));
  foe.energy = foe.maxEnergy;
  foe.shield = Math.floor(foe.shield / 2);
  foe.chainSuit = null; foe.chain = 0;
  drawCards(state, foe, 2);

  const intent = state.intent || { kind: 'attack', damage: 7 };
  events.push({ type: 'intent', kind: intent.kind });
  foeAct(state, intent, events);
  if (state.over) return events;

  state.turn++;
  startPlayerTurn(state, false);
  chooseIntent(state);
  events.push({ type: 'turn', turn: state.turn });
  return events;
}

function foeAct(state, intent, events) {
  const foe = state.foe, player = state.player;
  const playBest = (kinds) => {
    let best = -1, bestScore = -1;
    foe.hand.forEach((card, i) => {
      const def = cardDef(card.id);
      if (def.cost > foe.energy || !kinds.includes(def.kind)) return;
      const score = def.value - def.cost;
      if (score > bestScore) { bestScore = score; best = i; }
    });
    if (best >= 0) events.push(...playCard(state, 'foe', best));
    return best >= 0;
  };
  switch (intent.kind) {
    case 'stunned':
      events.push({ type: 'banner', text: foe.name + ' shakes off the fizzle...' });
      playBest(['guard']);
      break;
    case 'guard':
      playBest(['guard', 'ward']); playBest(['mend', 'guard']);
      foe.shield += 4;
      break;
    case 'mend':
      playBest(['mend']); playBest(['guard', 'draw']);
      break;
    case 'draw':
      playBest(['draw', 'surge']); playBest(['strike', 'finisher']);
      break;
    case 'leech': {
      const dealt = dealDamage(state, foe, player, intent.damage, events, 'Leeching tide');
      foe.hp = Math.min(foe.maxHp, foe.hp + Math.ceil(dealt / 2));
      playBest(['guard']);
      break;
    }
    case 'roar': {
      const hadShield = player.shield > 0;
      dealDamage(state, foe, player, intent.damage, events, 'Tidal Roar');
      if (!hadShield && player.hand.length > 0 && !state.over) {
        const lost = player.hand.splice(Math.floor(state.rng() * player.hand.length), 1)[0];
        player.discard.push(lost);
        events.push({ type: 'discard', id: lost.id });
      }
      playBest(['strike']);
      break;
    }
    case 'charge':
    case 'heavy':
      dealDamage(state, foe, player, intent.damage, events, intent.kind === 'charge' ? 'Furnace charge' : 'Heavy blow');
      playBest(['guard']);
      break;
    default: // attack
      dealDamage(state, foe, player, intent.damage, events, 'Captain strike');
      playBest(['guard', 'draw']);
  }
  // Spend leftover energy on anything sensible, visibly.
  let guard = 0;
  while (!state.over && guard++ < 3 && playBest(['guard', 'draw', 'surge'])) { /* tidy up */ }
}

// ---- Autopilot pilots (balance proof) ----
// Greedy: read the intent, shield when a big hit is coming, interrupt
// charges, chain suits, finishers last. Random: plays anything, badly.
export function greedyTurn(state) {
  const events = [];
  let guard = 0;
  while (!state.over && guard++ < 12) {
    const p = state.player;
    const intent = state.intent;
    const incoming = intent ? intent.damage : 0;
    let best = -1, bestScore = 0.5;
    p.hand.forEach((card, i) => {
      const def = cardDef(card.id);
      if (def.cost > p.energy) return;
      let score = 0;
      const chainBonus = p.chainSuit === def.suit ? 3 : 0;
      if (def.kind === 'strike' || def.kind === 'finisher' || def.kind === 'leech') {
        score = def.value + chainBonus - def.cost;
        if (def.kind === 'finisher') score += 4 * Math.max(0, p.chain - 1) - (p.chain < 2 ? 6 : 0);
        if (intent && intent.kind === 'charge' && def.value >= 6) score += 9; // interrupt
        if (state.foe.hp <= def.value + chainBonus) score += 30; // lethal
      } else if (def.kind === 'guard' || def.kind === 'ward') {
        score = (incoming > p.shield ? def.value * 0.9 : def.value * 0.25) + chainBonus - def.cost;
      } else if (def.kind === 'mend') {
        score = p.hp < p.maxHp - 6 ? def.value * 0.8 : -2;
      } else if (def.kind === 'draw' || def.kind === 'surge') {
        score = 4 + chainBonus - def.cost;
      }
      if (score > bestScore) { bestScore = score; best = i; }
    });
    if (best < 0) break;
    events.push(...playCard(state, 'player', best));
  }
  return events;
}

export function randomTurn(state, rng) {
  const events = [];
  let guard = 0;
  while (!state.over && guard++ < 8) {
    const playable = state.player.hand
      .map((card, i) => i)
      .filter((i) => canPlay(state, 'player', i));
    if (!playable.length || rng() < 0.45) break; // sloppy: often just stops
    const pick = playable[Math.floor(rng() * playable.length)];
    events.push(...playCard(state, 'player', pick));
  }
  return events;
}

export function simulate(captainIndex, difficultyKey, seed, pilot) {
  const state = newDuel(captainIndex, difficultyKey, STARTER_DECK, seed);
  const rng = makeRng(seed * 7919 + 13);
  let turns = 0;
  while (!state.over && turns++ < 60) {
    if (pilot === 'greedy') greedyTurn(state); else randomTurn(state, rng);
    if (!state.over) endPlayerTurn(state);
  }
  return { result: state.over || 'timeout', turns: state.turn, playerHp: state.player.hp, foeHp: state.foe.hp };
}

export function selfTest() {
  const rows = [];
  for (const captainIndex of [0, 2, 5]) {
    for (const pilot of ['greedy', 'random']) {
      let wins = 0;
      for (let seed = 1; seed <= 8; seed++) {
        if (simulate(captainIndex, 'steady', seed * 101 + captainIndex, pilot).result === 'win') wins++;
      }
      rows.push({ captain: CAPTAINS[captainIndex].name, pilot, wins, of: 8 });
    }
  }
  return rows;
}

export { CARDS };
