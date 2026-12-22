// Caldera Crown GP — the Ember Archipelago cup data: tracks, racers, items, upgrades.
// Every name, colour and line here is original to this game.

// ---------------------------------------------------------------- racers
// Twelve named drivers. `skill` is their cruising pace, `nerve` how late they
// brake for a bend, `temper` how eagerly they throw items at the crown holder.
export const RACERS = [
  { name: 'YOU',        kart: '#ffcf3f', suit: '#e33f2e', helmet: '#fff3d6', skill: 1.00, nerve: 0.80, temper: 0.50,
    title: 'The Challenger', line: 'Crown or bust, island style.' },
  { name: 'MARLA VANE', kart: '#ff5d8f', suit: '#7b2d8b', helmet: '#ffd7e8', skill: 0.995, nerve: 0.92, temper: 0.85,
    title: 'Queen of the Rim', line: 'That crown was mine before you parked here.' },
  { name: 'TOBI FLINT', kart: '#37c8d9', suit: '#14586e', helmet: '#d8fbff', skill: 0.985, nerve: 0.85, temper: 0.60,
    title: 'Spark Chaser', line: 'Drift first, apologise never.' },
  { name: 'OLD PIRI',   kart: '#8bc34a', suit: '#4e5d2a', helmet: '#f2e6c9', skill: 0.970, nerve: 0.70, temper: 0.40,
    title: 'Mangrove Elder', line: 'The river always collects its toll, child.' },
  { name: 'ZARA QUILL', kart: '#ff8a3d', suit: '#8b3a1a', helmet: '#ffe3c2', skill: 0.990, nerve: 0.95, temper: 0.75,
    title: 'Saltpan Comet', line: 'Blink and I am a mirage, darling.' },
  { name: 'BRUNO ASH',  kart: '#5b6b7c', suit: '#232a33', helmet: '#cfd8e3', skill: 0.960, nerve: 0.65, temper: 0.90,
    title: 'The Bulldozer', line: 'Roads are suggestions. Walls are doors.' },
  { name: 'KEIKO RUE',  kart: '#b388ff', suit: '#3d2a6e', helmet: '#efe6ff', skill: 0.980, nerve: 0.88, temper: 0.55,
    title: 'Night Cartographer', line: 'I mapped this falls road in my sleep.' },
  { name: 'FENN DORO',  kart: '#2ee6a8', suit: '#0d5c46', helmet: '#dcfff2', skill: 0.965, nerve: 0.78, temper: 0.65,
    title: 'Monsoon Dancer', line: 'Rain is just the sky applauding me.' },
  { name: 'IVY SOLACE', kart: '#f4f1e6', suit: '#b8862b', helmet: '#ffffff', skill: 0.975, nerve: 0.82, temper: 0.45,
    title: 'Gilded Ghost', line: 'You will see my tail lights. Briefly.' },
  { name: 'RUKO TIDE',  kart: '#3d7bff', suit: '#123a7d', helmet: '#d6e6ff', skill: 0.955, nerve: 0.72, temper: 0.80,
    title: 'Harbour Menace', line: 'I brought a wave with your name on it.' },
  { name: 'NIA EMBER',  kart: '#e33f2e', suit: '#5c1408', helmet: '#ffd9c9', skill: 0.988, nerve: 0.90, temper: 0.95,
    title: 'Vent Whisperer', line: 'The mountain likes me. It told me so.' },
  { name: 'CAPT. LOAM', kart: '#a9713d', suit: '#4a2f14', helmet: '#f0dcbb', skill: 0.945, nerve: 0.60, temper: 0.50,
    title: 'Retired Ferryman', line: 'Slow and steady wins the regatta, eh?' },
];

// Lines rivals shout when the race turns: overtaken, crowned, hit, winning.
export const RIVAL_LINES = {
  crowned: ['The Ember Crown! Mine, mine, mine!', 'Feel that heat? That is royalty.', 'Bow, peasants of the archipelago!'],
  overtaken: ['Hey! That was my racing line!', 'You will pay for that at the falls!', 'Enjoy it while it lasts!'],
  hit: ['My beautiful paintwork!', 'Who threw that?!', 'That had better not leave a mark!'],
  finalLap: ['Final lap — no more Mr Nice Kart!', 'Everything on the last lap!', 'The cup is right there!'],
  playerCrowned: ['Everyone — aim at the crown!', 'Knock that crown clean off!', 'The challenger wears it? Unacceptable!'],
};

// ---------------------------------------------------------------- items
// Eight pickups. `kind` drives the effect code in race.js; `glyph` is drawn
// as a small vector icon in the HUD slot and on the item boxes.
export const ITEMS = [
  { id: 'pepper', name: 'Ember Pepper',   kind: 'boost',   glyph: 'pepper', colour: '#ff4b2e',
    blurb: 'A mouthful of volcano: instant boost.' },
  { id: 'shell',  name: 'Coconut Shell',  kind: 'shot',    glyph: 'shell',  colour: '#8a5a2b',
    blurb: 'Fired straight ahead. Spins one rival.' },
  { id: 'net',    name: 'Mangrove Net',   kind: 'trap',    glyph: 'net',    colour: '#2e7d4f',
    blurb: 'Dropped behind you. Tangled karts crawl.' },
  { id: 'drum',   name: 'Rain Drum',      kind: 'squall',  glyph: 'drum',   colour: '#3d7bff',
    blurb: 'Beats up a squall that slows the whole pack.' },
  { id: 'shield', name: 'Obsidian Shield',kind: 'shield',  glyph: 'shield', colour: '#3a3f4a',
    blurb: 'Black glass bubble. Eats one hit.' },
  { id: 'star',   name: 'Salt Star',      kind: 'star',    glyph: 'star',   colour: '#fff6d8',
    blurb: 'Blinding white speed. Untouched, briefly.' },
  { id: 'wave',   name: 'Tidal Wave',     kind: 'wave',    glyph: 'wave',   colour: '#19b8c9',
    blurb: 'A harbour wave that shoves everyone ahead.' },
  { id: 'magnet', name: 'Crown Magnet',   kind: 'magnet',  glyph: 'magnet', colour: '#ffb400',
    blurb: 'Yanks shell coins to you — and tugs the crown.' },
];

// ---------------------------------------------------------------- upgrades
// Bought with shell coins between cup races; three levels each.
export const UPGRADES = [
  { id: 'grip',   name: 'Grip Tires',   cost: [12, 24, 40], blurb: '+cornering bite, less drift scrub' },
  { id: 'engine', name: 'Vent Engine',  cost: [15, 30, 48], blurb: '+top speed on the straights' },
  { id: 'fin',    name: 'Sail Fin',     cost: [10, 20, 34], blurb: '+slipstream pull behind rivals' },
  { id: 'frame',  name: 'Light Frame',  cost: [12, 22, 36], blurb: '+acceleration out of every bend' },
  { id: 'polish', name: 'Crown Polish', cost: [14, 26, 42], blurb: 'crown heat builds far more slowly' },
  { id: 'treads', name: 'Rain Treads',  cost: [10, 18, 30], blurb: 'monsoon and ash barely slow you' },
];

// Cup points for 1st..12th in each race, and the grade ladder for results.
export const CUP_POINTS = [15, 12, 10, 8, 7, 6, 5, 4, 3, 2, 1, 0];
export const GRADE_LADDER = [
  { min: 52, grade: 'S', word: 'Archipelago Legend' },
  { min: 42, grade: 'A', word: 'Crown Contender' },
  { min: 32, grade: 'B', word: 'Harbour Hero' },
  { min: 22, grade: 'C', word: 'Ferry Regular' },
  { min: 0,  grade: 'D', word: 'Beachcomber' },
];

// ---------------------------------------------------------------- tracks
// A track is a list of sections: [segments, curve, hill]. Curve sign bends
// right when positive; hill lifts the road. Palettes and roadside sprite
// mixes give each island its own light. `event` is the signature hazard.
export const TRACKS = [
  {
    id: 'caldera', name: 'CALDERA CROWN', place: 'Volcano Rim Circuit', laps: 3,
    tagline: 'Race the rim. Mind the vents.',
    event: 'lava', eventName: 'LAVA VENT ERUPTION',
    sky: ['#2e6fd8', '#7ec8f7', '#ffe9b8'], sun: '#fff3b0', far: '#5b4a8a', mid: '#8a4a3a',
    groundA: '#c96f3b', groundB: '#b85c2e', roadA: '#4a4a55', roadB: '#43434e',
    rumbleA: '#f4f1e6', rumbleB: '#e33f2e', lane: '#ffd94d',
    sprites: ['pine', 'rock', 'banner', 'stand', 'vent', 'sign', 'palm'],
    sections: [
      [28, 0, 0], [34, 2, 6], [26, 0, -4], [40, -3, 10], [30, 0, 14], [36, 4, -8],
      [24, 0, -12], [42, -4, 4], [30, 2, 8], [26, 0, 0], [38, 5, -6], [30, -2, -10],
      [34, 0, 6], [28, -5, 12], [36, 3, -14], [26, 0, 0],
    ],
    mapShape: [[0.50,0.08],[0.78,0.16],[0.92,0.42],[0.80,0.72],[0.55,0.92],[0.28,0.85],[0.10,0.55],[0.20,0.25]],
  },
  {
    id: 'mangrove', name: 'ASHEN MANGROVE', place: 'River Boardwalk GP', laps: 3,
    tagline: 'Boardwalks, roots and sudden rain.',
    event: 'monsoon', eventName: 'MONSOON SQUALL',
    sky: ['#3a7d8c', '#8fd0c2', '#e8f7d8'], sun: '#fff8d6', far: '#2e5d4f', mid: '#3f7d5a',
    groundA: '#3f8c5a', groundB: '#357a4e', roadA: '#8a6a45', roadB: '#7d5f3d',
    rumbleA: '#f4f1e6', rumbleB: '#2e7d4f', lane: '#ffe9a8',
    sprites: ['mangrove', 'palm', 'banner', 'stand', 'root', 'sign', 'pine'],
    sections: [
      [30, 0, 0], [38, -2, 3], [26, 3, -3], [44, 4, 5], [28, 0, -5], [34, -4, 2],
      [26, 0, 6], [40, 3, -6], [32, -3, 0], [28, 0, 4], [42, -5, -4], [30, 2, 6],
      [34, 0, -6], [28, 5, 3], [36, -2, -3], [26, 0, 0],
    ],
    mapShape: [[0.20,0.85],[0.15,0.50],[0.35,0.30],[0.30,0.10],[0.60,0.15],[0.85,0.35],[0.75,0.65],[0.50,0.80]],
  },
  {
    id: 'saltpan', name: 'SALTPAN MIRAGE', place: 'White Flats Sprint', laps: 3,
    tagline: 'Heat shimmer hides the shortcuts.',
    event: 'mirage', eventName: 'MIRAGE GATE OPEN',
    sky: ['#4aa3e8', '#a8dcff', '#fff3d6'], sun: '#ffffff', far: '#c9a86a', mid: '#e0c48f',
    groundA: '#f2ead8', groundB: '#e8dcc2', roadA: '#b08954', roadB: '#a37e4c',
    rumbleA: '#ffffff', rumbleB: '#ff8a3d', lane: '#ffffff',
    sprites: ['crystal', 'rock', 'banner', 'stand', 'sign', 'cactus', 'palm'],
    sections: [
      [34, 0, 0], [30, 3, 2], [40, 0, -2], [36, -4, 4], [28, 0, 0], [44, 5, -3],
      [30, -2, 5], [26, 0, -5], [38, -5, 0], [32, 2, 3], [28, 0, -3], [40, 4, 6],
      [30, -3, -6], [34, 0, 2], [28, 6, -2], [30, 0, 0],
    ],
    mapShape: [[0.08,0.50],[0.30,0.15],[0.65,0.10],[0.92,0.35],[0.85,0.75],[0.50,0.92],[0.18,0.80]],
  },
  {
    id: 'obsidian', name: 'OBSIDIAN FALLS', place: 'Night Falls Finale', laps: 3,
    tagline: 'Glowing falls, falling ash, one crown.',
    event: 'ash', eventName: 'ASH FALL — LOW GRIP',
    sky: ['#141433', '#2e2a5e', '#6e3a7d'], sun: '#f4f1ff', far: '#241f4a', mid: '#352a5e',
    groundA: '#2c2a44', groundB: '#252338', roadA: '#3d3a55', roadB: '#36334c',
    rumbleA: '#cfd8ff', rumbleB: '#7b2d8b', lane: '#8fd8ff',
    sprites: ['falls', 'pine', 'banner', 'stand', 'lamp', 'sign', 'crystal'],
    sections: [
      [28, 0, 0], [36, -3, 8], [26, 0, -6], [42, 4, 12], [30, 0, -10], [34, -5, 6],
      [26, 2, 10], [40, 0, -12], [32, 5, 4], [28, -2, -4], [38, -4, 10], [30, 0, -8],
      [34, 3, 6], [28, -6, -6], [36, 2, 8], [26, 0, 0],
    ],
    mapShape: [[0.50,0.05],[0.85,0.25],[0.70,0.55],[0.90,0.85],[0.45,0.95],[0.12,0.70],[0.30,0.40],[0.15,0.15]],
  },
];

// The cup route across the archipelago, drawn on the map screen.
export const CUP_ROUTE = [
  { x: 0.16, y: 0.68, label: '1 · Caldera Crown' },
  { x: 0.40, y: 0.34, label: '2 · Ashen Mangrove' },
  { x: 0.63, y: 0.62, label: '3 · Saltpan Mirage' },
  { x: 0.86, y: 0.30, label: '4 · Obsidian Falls' },
];

// Drift-charge tiers: charge seconds needed, spark colour, boost seconds.
export const DRIFT_TIERS = [
  { name: '', charge: 0, colour: '#5a6a7d', boost: 0 },
  { name: 'BLUE', charge: 0.65, colour: '#4db8ff', boost: 1.1 },
  { name: 'GOLD', charge: 1.5, colour: '#ffd94d', boost: 1.65 },
  { name: 'VIOLET!', charge: 2.5, colour: '#c77dff', boost: 2.2 },
];

// Deterministic RNG so staged scenes and track dressing never change.
export function seededRandom(seed) {
  let state = seed >>> 0 || 1;
  return function nextRandom() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function ordinal(place) {
  const suffix = ['th', 'st', 'nd', 'rd'];
  const v = place % 100;
  return place + (suffix[(v - 20) % 10] || suffix[v] || suffix[0]);
}
