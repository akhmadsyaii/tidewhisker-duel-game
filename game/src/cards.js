// Card catalogue for Tidewhisker Duel.
// Four suits, told apart by colour AND shape so a thumbnail still reads:
//   wave  = blue circle      (tide, draw and flow)
//   ember = orange triangle  (heavy hits, burn-through)
//   leaf  = green diamond    (guard, mend, patience)
//   star  = violet star      (energy, chains, finishers)
// Every card has a cost (energy pips, top-left) and a big value numeral.

export const SUITS = {
  wave:  { name: 'Wave',  color: '#2fa8e0', dark: '#1668a3', shape: 'circle',   ink: '#e8f7ff' },
  ember: { name: 'Ember', color: '#f2762e', dark: '#b34a12', shape: 'triangle', ink: '#fff3e8' },
  leaf:  { name: 'Leaf',  color: '#43b968', dark: '#237a3e', shape: 'diamond',  ink: '#ecfff1' },
  star:  { name: 'Star',  color: '#9a63e8', dark: '#6435b8', shape: 'star',     ink: '#f4ecff' },
};
export const SUIT_KEYS = Object.keys(SUITS);

// kind: strike | guard | mend | draw | surge | finisher | leech | ward
// value: the headline number printed large on the card face.
export const CARDS = {
  paw_swipe:    { name: 'Paw Swipe',    suit: 'wave',  cost: 1, kind: 'strike',   value: 5,  text: 'Deal 5. Splash: draw if chained.' },
  tide_slap:    { name: 'Tide Slap',    suit: 'wave',  cost: 2, kind: 'strike',   value: 8,  text: 'Deal 8. A very wet paw.' },
  riptide:      { name: 'Riptide',      suit: 'wave',  cost: 1, kind: 'draw',     value: 2,  text: 'Draw 2 cards.' },
  undertow:     { name: 'Undertow',     suit: 'wave',  cost: 2, kind: 'leech',    value: 6,  text: 'Deal 6, mend 3.' },
  foam_wall:    { name: 'Foam Wall',    suit: 'wave',  cost: 1, kind: 'guard',    value: 7,  text: 'Gain 7 shield.' },
  ember_claw:   { name: 'Ember Claw',   suit: 'ember', cost: 1, kind: 'strike',   value: 6,  text: 'Deal 6.' },
  coal_toss:    { name: 'Coal Toss',    suit: 'ember', cost: 0, kind: 'strike',   value: 3,  text: 'Deal 3. Free, and rude.' },
  furnace_purr: { name: 'Furnace Purr', suit: 'ember', cost: 3, kind: 'strike',   value: 13, text: 'Deal 13. The whole cat glows.' },
  cinder_ward:  { name: 'Cinder Ward',  suit: 'ember', cost: 1, kind: 'ward',     value: 5,  text: 'Shield 5, deal 3 back.' },
  belly_bounce: { name: 'Belly Bounce', suit: 'leaf',  cost: 2, kind: 'strike',   value: 7,  text: 'Deal 7, gain 4 shield.' },
  moss_blanket: { name: 'Moss Blanket', suit: 'leaf',  cost: 1, kind: 'guard',    value: 9,  text: 'Gain 9 shield. So soft.' },
  snack_break:  { name: 'Snack Break',  suit: 'leaf',  cost: 1, kind: 'mend',     value: 7,  text: 'Mend 7 life.' },
  garden_guard: { name: 'Garden Guard', suit: 'leaf',  cost: 2, kind: 'guard',    value: 13, text: 'Gain 13 shield.' },
  nine_lives:   { name: 'Nine Lives',   suit: 'leaf',  cost: 3, kind: 'mend',     value: 14, text: 'Mend 14. You have spares.' },
  star_nap:     { name: 'Star Nap',     suit: 'star',  cost: 0, kind: 'surge',    value: 1,  text: 'Gain 1 energy, draw 1.' },
  comet_paw:    { name: 'Comet Paw',    suit: 'star',  cost: 2, kind: 'finisher', value: 4,  text: 'Deal 4 + 4 per chain link.' },
  moon_milk:    { name: 'Moon Milk',    suit: 'star',  cost: 1, kind: 'mend',     value: 5,  text: 'Mend 5, draw 1.' },
  constellation:{ name: 'Constellation',suit: 'star',  cost: 2, kind: 'draw',     value: 3,  text: 'Draw 3 cards.' },
  aurora_fang:  { name: 'Aurora Fang',  suit: 'star',  cost: 3, kind: 'finisher', value: 7,  text: 'Deal 7 + 4 per chain link.' },
  harbor_bell:  { name: 'Harbor Bell',  suit: 'wave',  cost: 2, kind: 'ward',     value: 8,  text: 'Shield 8, deal 4 back.' },
  sunbeam:      { name: 'Sunbeam',      suit: 'ember', cost: 1, kind: 'surge',    value: 2,  text: 'Gain 2 energy. Warm spot!' },
  kelp_knot:    { name: 'Kelp Knot',    suit: 'leaf',  cost: 1, kind: 'leech',    value: 4,  text: 'Deal 4, mend 4.' },
};

// The deck a new captain starts the ladder with: 20 cards, all four suits,
// a curve that teaches chains (cheap wave/star) before the heavy ember.
export const STARTER_DECK = [
  'paw_swipe', 'paw_swipe', 'paw_swipe', 'tide_slap', 'riptide', 'foam_wall',
  'ember_claw', 'ember_claw', 'coal_toss', 'coal_toss', 'cinder_ward',
  'belly_bounce', 'moss_blanket', 'moss_blanket', 'snack_break',
  'star_nap', 'star_nap', 'comet_paw', 'moon_milk', 'constellation',
];

// Reward pool offered (pick 1 of 3) after each won duel.
export const REWARD_POOL = [
  'undertow', 'furnace_purr', 'garden_guard', 'nine_lives', 'aurora_fang',
  'harbor_bell', 'sunbeam', 'kelp_knot', 'tide_slap', 'comet_paw',
  'constellation', 'belly_bounce', 'snack_break', 'ember_claw', 'riptide',
];

export function cardDef(id) {
  const def = CARDS[id];
  if (!def) throw new Error('unknown card ' + id);
  return def;
}

// A card instance in a hand/deck: definition id plus a unique serial so the
// renderer can track it sliding, flipping and snapping between zones.
let serial = 1;
export function makeCard(id) {
  return { id, uid: serial++ };
}
export function makeDeck(ids) {
  return ids.map(makeCard);
}
