// data.js — every catalogue in CLEAR ICE: 6 holes, 24 species, 8 baits,
// 4 rods, 4 lines, 12 neighbour orders, 18 feats, weather fronts, day phases.
// Pure data, no logic, so the counts in the title are auditable at a glance.

// ---------------------------------------------------------------- holes (6)
// depth = metres of water under the ice; current/temperature move which
// species hold there; x is the hole's place along the lake (0..1).
export const HOLES = [
  { id: 'reed',   name: 'Reed Shelf',   depth: 2.1, current: 0.1, temp: 1.8, band: 'shallow', x: 0.16, note: 'weeds, warm, panfish' },
  { id: 'dock',   name: 'Old Dock',     depth: 3.4, current: 0.3, temp: 1.2, band: 'shallow', x: 0.31, note: 'posts and shade' },
  { id: 'spring', name: 'Spring Mouth', depth: 4.6, current: 0.9, temp: 3.4, band: 'mid',     x: 0.46, note: 'warm current, thin ice' },
  { id: 'ledge',  name: 'Rock Ledge',   depth: 6.8, current: 0.4, temp: 0.9, band: 'mid',     x: 0.60, note: 'drop-off ambush' },
  { id: 'trench', name: 'The Trench',   depth: 11.5, current: 0.2, temp: 0.6, band: 'deep',   x: 0.74, note: 'cold, dark, giants' },
  { id: 'wreck',  name: 'Sunken Sled',  depth: 8.9, current: 0.5, temp: 0.8, band: 'bottom',  x: 0.88, note: 'wreckage on the mud' },
];

// ---------------------------------------------------------------- baits (8)
// power = how hard it pulls interest; bands = where it fishes best.
export const BAITS = [
  { id: 'waxworm', name: 'Waxworm',       price: 2,  power: 1.0, bands: ['shallow'],        color: '#f2e3b3', note: 'panfish candy' },
  { id: 'minnow',  name: 'Live Minnow',   price: 4,  power: 1.15, bands: ['shallow', 'mid'], color: '#bcd8e8', note: 'everything eats it' },
  { id: 'spoon',   name: 'Copper Spoon',  price: 6,  power: 1.25, bands: ['mid'],            color: '#e08a3c', note: 'flash on the fall' },
  { id: 'jig',     name: 'Glow Jig',      price: 7,  power: 1.3, bands: ['mid', 'deep'],     color: '#7fe8a8', note: 'glows at dusk/night' },
  { id: 'shrimp',  name: 'Freshwater Shrimp', price: 8, bands: ['bottom'], power: 1.35,        color: '#f0a0a8', note: 'bottom feeders only' },
  { id: 'leech',   name: 'Leech',         price: 9,  power: 1.4, bands: ['mid', 'bottom'],   color: '#5a3a5e', note: 'walleye favourite' },
  { id: 'smelt',   name: 'Dead Smelt',    price: 11, power: 1.5, bands: ['deep'],            color: '#cfd8dc', note: 'big fish, still bait' },
  { id: 'roe',     name: 'Golden Roe',    price: 16, power: 1.7, bands: ['shallow', 'mid', 'deep', 'bottom'], color: '#ffd54f', note: 'rare and irresistible' },
];

// ---------------------------------------------------------------- gear
export const RODS = [
  { id: 'stick',  name: 'Willow Stick',    price: 0,   reel: 1.0,  jig: 1.0,  note: 'grandfather\u2019s' },
  { id: 'glass',  name: 'Glass Rod',       price: 90,  reel: 1.18, jig: 1.15, note: 'softer tip, faster jig' },
  { id: 'carbon', name: 'Carbon Rod',      price: 220, reel: 1.38, jig: 1.3,  note: 'crisp strike, quick winch' },
  { id: 'pro',    name: 'Tournament Rod',  price: 480, reel: 1.6,  jig: 1.5,  note: 'reads a turn like print' },
];
export const LINES = [
  { id: 'mono2',  name: '2 kg Mono',       price: 0,   snap: 100, tension: 1.0,  note: 'snaps if you bully it' },
  { id: 'mono4',  name: '4 kg Mono',       price: 70,  snap: 118, tension: 0.9,  note: 'forgiving stretch' },
  { id: 'braid',  name: 'Braid 8 kg',      price: 180, snap: 140, tension: 0.8,  note: 'feels every headshake' },
  { id: 'wire',   name: 'Pike Wire',       price: 340, snap: 168, tension: 0.7,  note: 'teeth cannot cut it' },
];

// ---------------------------------------------------------------- species (24)
// band = depth band; kg = weight range; price = coins per kg; fight = surge
// strength; shape/pattern/colors drive the parametric fish painter.
const S = (id, name, band, kg, price, rarity, bait, phase, holes, fight, shape, pattern, colors, note) =>
  ({ id, name, band, kg, price, rarity, bait, phase, holes, fight, shape, pattern, colors, note });

export const SPECIES = [
  // shallow — under the ice, first light
  S('perch',    'Yellow Perch',    'shallow', [0.15, 0.9], 14, 'common',   'waxworm', 'dawn',   ['reed', 'dock'],   0.7, 'deep',  'stripes', ['#d8b13a', '#f4e6b0', '#c96a2e'], 'striped school fish'),
  S('bluegill', 'Bluegill',        'shallow', [0.1, 0.6],  12, 'common',   'waxworm', 'midday', ['reed'],           0.6, 'round', 'bands',   ['#4a7a9e', '#cfe3ee', '#2e4a66'], 'disc-shaped scrapper'),
  S('roach',    'Silver Roach',    'shallow', [0.1, 0.5],  9,  'common',   'waxworm', 'midday', ['reed', 'spring'], 0.5, 'sleek', 'plain',   ['#aebfc6', '#eef4f6', '#d96a4a'], 'quick silver'),
  S('crappie',  'Black Crappie',   'shallow', [0.2, 1.1],  20, 'uncommon', 'minnow',  'dusk',   ['dock'],           0.8, 'deep',  'spots',   ['#5e6e5a', '#dfe6d2', '#333f30'], 'paper mouth, big eyes'),
  S('pumpkin',  'Pumpkinseed',     'shallow', [0.1, 0.45], 16, 'uncommon', 'waxworm', 'midday', ['reed'],           0.55, 'round', 'spots',  ['#c98a3a', '#f6ddae', '#3a7a8e'], 'a painted coin'),
  S('smeltfish','Rainbow Smelt',   'shallow', [0.05, 0.3], 22, 'uncommon', 'spoon',   'night',  ['spring', 'ledge'],0.45, 'sleek', 'stripe1', ['#9fc6c0', '#eef6f2', '#e8a0b4'], 'smells of cucumber'),
  // mid — the ledge and the current
  S('pike',     'Northern Pike',   'mid', [1.2, 7.5],  26, 'uncommon', 'minnow', 'dawn',   ['ledge', 'dock'],    1.5, 'pike',  'spots',   ['#5a7a4a', '#d8e2bc', '#3c5530'], 'ambush teeth'),
  S('walleye',  'Walleye',         'mid', [0.8, 4.6],  38, 'uncommon', 'leech',  'dusk',   ['ledge', 'spring'],  1.2, 'sleek', 'bands',   ['#8a7a4a', '#e8dfc0', '#5e5230'], 'glass eyes at dusk'),
  S('trout',    'Rainbow Trout',   'mid', [0.4, 2.8],  34, 'uncommon', 'spoon',  'dawn',   ['spring'],           1.25, 'sleek', 'stripe1', ['#7a9e8e', '#f2e2da', '#e87a8e'], 'runs in the current'),
  S('whitefish','Lake Whitefish',  'mid', [0.6, 3.2],  28, 'common',   'jig',    'midday', ['ledge', 'trench'],  1.0, 'deep',  'plain',   ['#b8c4c8', '#f2f6f6', '#7a8a90'], 'small mouth, big shoulders'),
  S('bass',     'Smallmouth Bass', 'mid', [0.5, 2.6],  30, 'uncommon', 'minnow', 'midday', ['dock', 'ledge'],    1.3, 'deep',  'stripes', ['#7a6a3a', '#e2d8ae', '#4a3f22'], 'jumps under the ice'),
  S('char',     'Arctic Char',     'mid', [0.5, 3.4],  44, 'rare',     'roe',    'dawn',   ['spring', 'trench'], 1.35, 'sleek', 'spots',   ['#4a6a72', '#f0c8b0', '#d96a4a'], 'ember belly'),
  // deep — the trench, cold and dark
  S('burbot',   'Burbot',          'deep', [0.8, 5.5],  24, 'uncommon', 'smelt', 'night',  ['trench', 'wreck'],  1.1, 'eel',   'spots',   ['#6a5a3a', '#d8cba4', '#453a24'], 'the freshwater cod'),
  S('laker',    'Lake Trout',      'deep', [1.5, 9.0],  42, 'rare',     'smelt', 'dawn',   ['trench'],           1.7, 'sleek', 'spots',   ['#4e5e66', '#cfd8d2', '#2e3a40'], 'grey ghost of the trench'),
  S('sturgeon', 'Lake Sturgeon',   'deep', [4.0, 18.0], 55, 'legendary','roe',   'night',  ['trench'],           2.2, 'sturgeon', 'plates', ['#6e6a5e', '#d8d2c2', '#454138'], 'older than the hut'),
  S('cisco',    'Cisco',           'deep', [0.3, 1.4],  26, 'common',   'jig',   'dusk',   ['trench', 'ledge'],  0.8, 'sleek', 'plain',   ['#a8bcc4', '#f0f6f8', '#6a8894'], 'suspended silver'),
  S('muskie',   'Muskellunge',     'deep', [3.0, 13.0], 60, 'legendary','minnow','dusk',  ['ledge', 'trench'],  2.0, 'pike',  'stripes', ['#6a7a52', '#e0e4c4', '#42502f'], 'fish of ten thousand casts'),
  S('salmon',   'Landlocked Salmon','deep',[1.0, 5.2],  48, 'rare',     'spoon', 'dawn',   ['trench', 'spring'], 1.8, 'sleek', 'spots',   ['#8aa2ac', '#f4ece2', '#546a72'], 'silver torpedo'),
  // bottom — mud, wreckage, whiskers
  S('catfish',  'Channel Catfish', 'bottom', [1.0, 6.8], 22, 'uncommon', 'shrimp', 'night', ['wreck', 'dock'],  1.4, 'cat',   'plain',   ['#5e6a72', '#c8d2d6', '#39444a'], 'whiskers in the dark'),
  S('carp',     'Mirror Carp',     'bottom', [1.5, 8.5], 18, 'uncommon', 'roe',    'midday',['reed', 'wreck'],  1.45, 'deep',  'plates',  ['#9a7a42', '#e8d6ac', '#6a5228'], 'slow gold'),
  S('tench',    'Tench',           'bottom', [0.5, 2.4], 20, 'uncommon', 'shrimp', 'dusk',  ['reed'],           1.0, 'deep',  'plain',   ['#4a5e3a', '#c2cfa4', '#2e3d24'], 'doctor fish'),
  S('bream',    'Bronze Bream',    'bottom', [0.6, 3.0], 16, 'common',   'waxworm','midday',['dock', 'wreck'],  0.9, 'round', 'bands',   ['#a8843e', '#ecd9a8', '#715a28'], 'a bronze plate'),
  S('eel',      'European Eel',    'bottom', [0.4, 2.2], 40, 'rare',     'leech',  'night', ['wreck', 'spring'],1.15, 'eel',   'plain',   ['#3e4a42', '#aebba8', '#26302a'], 'a knot that swims'),
  S('goby',     'Round Goby',      'bottom', [0.05, 0.25], 8, 'common',  'shrimp', 'midday',['wreck', 'dock'],  0.4, 'round', 'spots',   ['#7a6a52', '#d8cbb2', '#4e4232'], 'all head, no manners'),
];

// ---------------------------------------------------------------- orders (12)
// Neighbours ask; deliver from the creel in the shop for the bonus on top of
// the fish's sale value. day = first day the order is on the board.
export const ORDERS = [
  { id: 'o1',  who: 'Auntie Marla',  species: 'perch',    minKg: 0.4, bonus: 25,  day: 1, text: 'Perch for the pan, please.' },
  { id: 'o2',  who: 'Old Tomas',    species: 'pike',     minKg: 2.0, bonus: 60,  day: 1, text: 'A pike worth bragging about.' },
  { id: 'o3',  who: 'The Ferryman', species: 'whitefish',minKg: 1.2, bonus: 55,  day: 1, text: 'Whitefish for the smokehouse.' },
  { id: 'o4',  who: 'Nurse Ines',   species: 'trout',    minKg: 1.0, bonus: 70,  day: 2, text: 'Trout soup for the ward.' },
  { id: 'o5',  who: 'Baker Petter', species: 'walleye',  minKg: 1.5, bonus: 90,  day: 2, text: 'Walleye, dusk-caught if you can.' },
  { id: 'o6',  who: 'Widow Sanna',  species: 'burbot',   minKg: 2.0, bonus: 80,  day: 3, text: 'Burbot liver, like the old days.' },
  { id: 'o7',  who: 'The Ferryman', species: 'catfish',  minKg: 2.5, bonus: 85,  day: 3, text: 'Catfish for the crew.' },
  { id: 'o8',  who: 'Auntie Marla', species: 'crappie',  minKg: 0.6, bonus: 65,  day: 4, text: 'Crappie for Sunday.' },
  { id: 'o9',  who: 'Old Tomas',   species: 'laker',    minKg: 3.5, bonus: 160, day: 4, text: 'A trench trout. Prove it.' },
  { id: 'o10', who: 'Nurse Ines',  species: 'char',     minKg: 1.2, bonus: 150, day: 5, text: 'Char, if the spring gives one up.' },
  { id: 'o11', who: 'Baker Petter',species: 'carp',     minKg: 3.0, bonus: 110, day: 5, text: 'Mirror carp for the feast.' },
  { id: 'o12', who: 'Widow Sanna', species: 'sturgeon', minKg: 6.0, bonus: 400, day: 6, text: 'The old one under the trench…' },
];

// ---------------------------------------------------------------- feats (18)
export const FEATS = [
  { id: 'first',     name: 'First Fish',        hint: 'catch 1 fish' },
  { id: 'ten',       name: 'Warm Hands',        hint: 'catch 10 fish' },
  { id: 'fifty',     name: 'Ice Regular',       hint: 'catch 50 fish' },
  { id: 'hundred',   name: 'Thaw Legend',       hint: 'catch 100 fish' },
  { id: 'big5',      name: 'Heavy Creel',       hint: 'land a 5 kg fish' },
  { id: 'big10',     name: 'Two Hands',         hint: 'land a 10 kg fish' },
  { id: 'species10', name: 'Half the Lake',     hint: 'log 10 species' },
  { id: 'species24', name: 'Whole Lake',        hint: 'log all 24 species' },
  { id: 'tag1',      name: 'Name Giver',        hint: 'tag & release a fish' },
  { id: 'tag5',      name: 'Fish Warden',       hint: 'tag 5 fish' },
  { id: 'return1',   name: 'It Came Back',      hint: 're-catch a tagged fish' },
  { id: 'return3',   name: 'Old Friends',       hint: 're-catch 3 tagged fish' },
  { id: 'order1',    name: 'Good Neighbour',    hint: 'fill 1 order' },
  { id: 'order6',    name: 'Village Larder',    hint: 'fill 6 orders' },
  { id: 'order12',   name: 'Every Door Fed',    hint: 'fill all 12 orders' },
  { id: 'rich',      name: 'Full Purse',        hint: 'hold 1,000 coins' },
  { id: 'night',     name: 'Night Watch',       hint: 'catch a fish at night' },
  { id: 'perfect',   name: 'Read the Turn',     hint: '10 perfect strikes' },
];

// ---------------------------------------------------------------- sky & weather
export const PHASES = [
  { id: 'dawn',   name: 'DAWN',   from: 300,  to: 540 },
  { id: 'midday', name: 'MIDDAY', from: 540,  to: 900 },
  { id: 'dusk',   name: 'DUSK',   from: 900,  to: 1140 },
  { id: 'night',  name: 'NIGHT',  from: 1140, to: 1320 },
];
export const WEATHERS = [
  { id: 'clear', name: 'Clear & Cold', band: 'shallow', mult: 1.25, note: 'shallow fish rise' },
  { id: 'front', name: 'Warm Front',   band: 'mid',     mult: 1.35, note: 'mid-water wakes up' },
  { id: 'snow',  name: 'Snowfall',     band: 'bottom',  mult: 1.3,  note: 'bottom feeders stir' },
  { id: 'wind',  name: 'Thaw Wind',    band: 'deep',    mult: 1.3,  note: 'deep fish prowl' },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);
export const baitById = (id) => BAITS.find((b) => b.id === id);
export const holeById = (id) => HOLES.find((h) => h.id === id);
export const fishValue = (speciesId, kg) => Math.round(speciesById(speciesId).price * kg);
