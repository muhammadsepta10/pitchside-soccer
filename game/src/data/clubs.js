// The six fictional Clubs: names, cities, crests, kits and rosters, plus kit clash resolution.
// Every name, crest and colour scheme here is invented; none belongs to a real club or player.

/** Build a roster from names listed in shirt-number order 1..11. */
function roster(names) {
  return Object.freeze(names.map((name, i) => Object.freeze({ number: i + 1, name })));
}

/**
 * Each Club: id, name, shortName, city, founded, crest { shape, primary, secondary, emblem },
 * home / away kits { shirt, sleeves, shorts, socks, number }, keeper shirt colour, roster.
 */
export const CLUBS = Object.freeze({
  harbor: {
    id: 'harbor', name: 'Harbor City FC', shortName: 'HAR', city: 'Harbor City', founded: 1894,
    crest: { shape: 'shield', primary: '#1b2f78', secondary: '#f7c823', emblem: 'anchor' },
    home: { shirt: '#22409a', sleeves: '#f7c823', shorts: '#f7c823', socks: '#22409a', number: '#f7c823' },
    away: { shirt: '#f7c823', sleeves: '#22409a', shorts: '#22409a', socks: '#f7c823', number: '#22409a' },
    keeper: '#3fcf6a',
    roster: roster(['Ansel Kittredge', 'Rory Penwarden', 'Isaac Drummlow', 'Felix Ostrander', 'Nolan Harrowgate', 'Tobin Marlowe',
      'Jace Whitlock', 'Milo Castellane', 'Declan Rourke-Vance', 'Teo Varganis', 'Kai Brindlemore']),
  },
  redcliff: {
    id: 'redcliff', name: 'Redcliff Athletic', shortName: 'RED', city: 'Redcliff', founded: 1902,
    crest: { shape: 'round', primary: '#c81f28', secondary: '#ffffff', emblem: 'cliff' },
    home: { shirt: '#d7262e', sleeves: '#ffffff', shorts: '#ffffff', socks: '#d7262e', number: '#ffffff' },
    away: { shirt: '#ffffff', sleeves: '#d7262e', shorts: '#d7262e', socks: '#ffffff', number: '#d7262e' },
    keeper: '#9b59d6',
    roster: roster(['Gareth Pellow', 'Owen Tregarth', 'Sami Haddleton', 'Luca Ferrandi', 'Bram Okafor-Lee', 'Ewan Mostyn',
      'Rafael Quintero-Shaw', 'Callum Dewhirst', 'Niko Saltash', 'Arlo Benedek', 'Jonah Pridmore']),
  },
  northvale: {
    id: 'northvale', name: 'Northvale Rovers', shortName: 'NOR', city: 'Northvale', founded: 1887,
    crest: { shape: 'shield', primary: '#1f8a4c', secondary: '#111111', emblem: 'star' },
    home: { shirt: '#1f8a4c', sleeves: '#111111', shorts: '#111111', socks: '#1f8a4c', number: '#ffffff' },
    away: { shirt: '#111111', sleeves: '#1f8a4c', shorts: '#1f8a4c', socks: '#111111', number: '#3fd17f' },
    keeper: '#ff8c1a',
    roster: roster(['Henrik Tolvanen', 'Aidan Carrow', 'Mikael Strand-Holm', 'Joel Bexley', 'Torin Ashcombe', 'Elliot Garside',
      'Yusuf Rendall', 'Pavel Korbinek', 'Cormac Lynde', 'Silas Northcott', 'Ruben Halverson']),
  },
  sunport: {
    id: 'sunport', name: 'Sunport United', shortName: 'SUN', city: 'Sunport', founded: 1911,
    crest: { shape: 'round', primary: '#f57c1f', secondary: '#1d4fbf', emblem: 'sun' },
    home: { shirt: '#f57c1f', sleeves: '#1d4fbf', shorts: '#1d4fbf', socks: '#f57c1f', number: '#1d4fbf' },
    away: { shirt: '#1d4fbf', sleeves: '#f57c1f', shorts: '#f57c1f', socks: '#1d4fbf', number: '#ffffff' },
    keeper: '#e6e61a',
    roster: roster(['Diego Albaran', 'Marcus Tellwright', 'Kofi Mensah-Doyle', 'Andres Villaro', 'Jamal Wexford', 'Theo Brightwater',
      'Santi Corvalan', 'Lewis Ambrose-Kent', 'Dante Sollero', 'Rui Matagal', 'Zane Puckridge']),
  },
  ironbridge: {
    id: 'ironbridge', name: 'Ironbridge Town', shortName: 'IRO', city: 'Ironbridge', founded: 1879,
    crest: { shape: 'shield', primary: '#7a1f33', secondary: '#9aa1ab', emblem: 'bridge' },
    home: { shirt: '#8a9099', sleeves: '#7a1f33', shorts: '#7a1f33', socks: '#8a9099', number: '#7a1f33' },
    away: { shirt: '#7a1f33', sleeves: '#8a9099', shorts: '#8a9099', socks: '#7a1f33', number: '#ffffff' },
    keeper: '#25c4c4',
    roster: roster(['Stellan Morrow', 'Gavin Thackeray', 'Piotr Zawilski', 'Ross Kettering', 'Hugo Blackmore', 'Dylan Furnival',
      'Ciaran Mulvane', 'Tariq Holbeck', 'Lennox Ardley', 'Mattias Grell', 'Noel Stainforth']),
  },
  lakeshore: {
    id: 'lakeshore', name: 'Lakeshore Wanderers', shortName: 'LAK', city: 'Lakeshore', founded: 1898,
    crest: { shape: 'round', primary: '#5fb4ea', secondary: '#ffffff', emblem: 'waves' },
    home: { shirt: '#7cc4f0', sleeves: '#ffffff', shorts: '#ffffff', socks: '#7cc4f0', number: '#123a5c' },
    away: { shirt: '#ffffff', sleeves: '#7cc4f0', shorts: '#7cc4f0', socks: '#ffffff', number: '#123a5c' },
    keeper: '#e0457b',
    roster: roster(['Oskar Lindqvist-Rae', 'Finn Callaway', 'Bastian Morrell', 'Reuben Ashdown', 'Emeka Fairweather', 'Jules Tremaine',
      'Ilya Varensky', 'Corin Waterhouse', 'Ronan Ellesmere', 'Paolo Vescari', 'Harvey Lindell']),
  },
});

/** Club ids in menu order. */
export const CLUB_IDS = Object.freeze(Object.keys(CLUBS));

/** The Club for `id`, falling back to the first Club. */
export function clubById(id) {
  return CLUBS[id] ?? CLUBS.harbor;
}

/** Shirts closer than this (weighted RGB distance) are too alike to tell apart on the pitch. */
const CLASH_DISTANCE = 200;

function rgb(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** How different two colours look: the "redmean" weighted RGB distance (0 = identical, ~765 = black v white). */
export function colourDistance(a, b) {
  const [r1, g1, b1] = rgb(a);
  const [r2, g2, b2] = rgb(b);
  const mean = (r1 + r2) / 2;
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt((2 + mean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - mean) / 256) * db * db);
}

/**
 * Which kit each Team wears, [home Team's, away Team's]: the home Team always wears its home kit;
 * the away Team changes to its away kit when the two home shirts clash.
 */
export function resolveKits(homeId, awayId) {
  const home = clubById(homeId).home.shirt;
  const away = clubById(awayId);
  const apart = colourDistance(home, away.home.shirt);
  if (apart >= CLASH_DISTANCE) return ['home', 'home'];
  return ['home', colourDistance(home, away.away.shirt) > apart ? 'away' : 'home'];
}

/** The Club `id` dressed in `kit` ('home' | 'away'): its data plus `kit`, the colours worn. */
export function dressedClub(id, kit = 'home') {
  const club = clubById(id);
  return { ...club, kitName: kit, kit: club[kit] ?? club.home };
}
