// The captain ladder: six chubby cat captains on one tide table.
// Each captain has a readable habit (their telegraphed intent pattern),
// a favourite suit, and a deck flavour. The last one is the boss.

export const CAPTAINS = [
  {
    id: 'pip', name: 'Pip the Deckhand', title: 'First paw on deck',
    hp: 34, energy: 3, suit: 'wave', fur: '#f4a259', belly: '#ffe3c2',
    hat: '#2fa8e0', deck: ['paw_swipe', 'foam_wall', 'riptide', 'coal_toss', 'snack_break', 'paw_swipe', 'ember_claw', 'moss_blanket'],
    habit: 'Splashes, then hides behind foam.',
    pattern: ['attack', 'guard', 'attack', 'mend'],
    quote: 'I practiced on a goldfish!',
  },
  {
    id: 'miso', name: 'Miso Mariner', title: 'Soup-first sailor',
    hp: 42, energy: 3, suit: 'leaf', fur: '#c9c9d4', belly: '#f2f2f7',
    hat: '#43b968', deck: ['moss_blanket', 'belly_bounce', 'snack_break', 'garden_guard', 'kelp_knot', 'paw_swipe', 'foam_wall', 'ember_claw'],
    habit: 'Guards big, bounces bigger.',
    pattern: ['guard', 'attack', 'guard', 'heavy'],
    quote: 'My belly is a flotation device.',
  },
  {
    id: 'ember', name: 'Captain Emberpaw', title: 'The warm cannon',
    hp: 48, energy: 3, suit: 'ember', fur: '#8a5a3b', belly: '#e8c39a',
    hat: '#f2762e', deck: ['ember_claw', 'coal_toss', 'furnace_purr', 'cinder_ward', 'sunbeam', 'ember_claw', 'tide_slap', 'coal_toss'],
    habit: 'Charges a furnace purr. Interrupt it!',
    pattern: ['attack', 'charge', 'attack', 'guard'],
    quote: 'Feel that? That is my warm-up.',
  },
  {
    id: 'luna', name: 'Luna Longwhisker', title: 'Reader of tides',
    hp: 54, energy: 4, suit: 'star', fur: '#5b5f97', belly: '#c9cdf2',
    hat: '#9a63e8', deck: ['star_nap', 'comet_paw', 'constellation', 'moon_milk', 'aurora_fang', 'riptide', 'foam_wall', 'comet_paw'],
    habit: 'Chains star cards into comets.',
    pattern: ['draw', 'attack', 'charge', 'attack'],
    quote: 'The stars already told me your hand.',
  },
  {
    id: 'brine', name: 'Brinebeard', title: 'Old salt, soft middle',
    hp: 62, energy: 4, suit: 'wave', fur: '#7fb3c8', belly: '#e6f4fa',
    hat: '#1668a3', deck: ['tide_slap', 'undertow', 'harbor_bell', 'foam_wall', 'riptide', 'belly_bounce', 'nine_lives', 'tide_slap'],
    habit: 'Leeches life back with every tide.',
    pattern: ['attack', 'leech', 'guard', 'heavy'],
    quote: 'Forty years at sea. Mostly napping.',
  },
  {
    id: 'admiral', name: 'ADMIRAL BRINEPAW', title: 'Boss of the tide table',
    hp: 78, energy: 4, suit: 'ember', fur: '#3d405b', belly: '#e8e3d9',
    hat: '#d90429', boss: true,
    deck: ['furnace_purr', 'aurora_fang', 'harbor_bell', 'garden_guard', 'undertow', 'comet_paw', 'nine_lives', 'ember_claw'],
    habit: 'Tidal Roar every 3rd turn: shield or lose a card.',
    pattern: ['attack', 'charge', 'roar', 'heavy', 'guard'],
    quote: 'This table. This tide. MY NAP SPOT.',
  },
];

export const DIFFICULTIES = {
  cozy:   { name: 'Cozy',   hpMul: 0.8,  dmgMul: 0.75, note: 'Gentle seas, big snacks.' },
  steady: { name: 'Steady', hpMul: 1.0,  dmgMul: 1.0,  note: 'A fair duel, paw to paw.' },
  stormy: { name: 'Stormy', hpMul: 1.25, dmgMul: 1.3,  note: 'Whitecaps and sharp claws.' },
};
