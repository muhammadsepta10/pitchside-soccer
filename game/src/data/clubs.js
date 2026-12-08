// The six fictional Clubs: names, cities and kits. Every name and colour scheme here is invented.

/** Kit colours: shirt, sleeves, shorts, socks, number, and the Goalkeeper's shirt. */
export const CLUBS = Object.freeze({
  harbor: {
    id: 'harbor', name: 'Harbor City FC', shortName: 'HAR', city: 'Harbor City',
    home: { shirt: '#22409a', sleeves: '#f7c823', shorts: '#f7c823', socks: '#22409a', number: '#f7c823' },
    away: { shirt: '#f7c823', sleeves: '#22409a', shorts: '#22409a', socks: '#f7c823', number: '#22409a' },
    keeper: '#3fcf6a',
  },
  redcliff: {
    id: 'redcliff', name: 'Redcliff Athletic', shortName: 'RED', city: 'Redcliff',
    home: { shirt: '#d7262e', sleeves: '#ffffff', shorts: '#ffffff', socks: '#d7262e', number: '#ffffff' },
    away: { shirt: '#ffffff', sleeves: '#d7262e', shorts: '#d7262e', socks: '#ffffff', number: '#d7262e' },
    keeper: '#9b59d6',
  },
  northvale: {
    id: 'northvale', name: 'Northvale Rovers', shortName: 'NOR', city: 'Northvale',
    home: { shirt: '#1f8a4c', sleeves: '#111111', shorts: '#111111', socks: '#1f8a4c', number: '#ffffff' },
    away: { shirt: '#111111', sleeves: '#1f8a4c', shorts: '#1f8a4c', socks: '#111111', number: '#1f8a4c' },
    keeper: '#ff8c1a',
  },
  sunport: {
    id: 'sunport', name: 'Sunport United', shortName: 'SUN', city: 'Sunport',
    home: { shirt: '#f57c1f', sleeves: '#1d4fbf', shorts: '#1d4fbf', socks: '#f57c1f', number: '#1d4fbf' },
    away: { shirt: '#1d4fbf', sleeves: '#f57c1f', shorts: '#f57c1f', socks: '#1d4fbf', number: '#ffffff' },
    keeper: '#e6e61a',
  },
  ironbridge: {
    id: 'ironbridge', name: 'Ironbridge Town', shortName: 'IRO', city: 'Ironbridge',
    home: { shirt: '#8a9099', sleeves: '#7a1f33', shorts: '#7a1f33', socks: '#8a9099', number: '#7a1f33' },
    away: { shirt: '#7a1f33', sleeves: '#8a9099', shorts: '#8a9099', socks: '#7a1f33', number: '#ffffff' },
    keeper: '#25c4c4',
  },
  lakeshore: {
    id: 'lakeshore', name: 'Lakeshore Wanderers', shortName: 'LAK', city: 'Lakeshore',
    home: { shirt: '#7cc4f0', sleeves: '#ffffff', shorts: '#ffffff', socks: '#7cc4f0', number: '#123a5c' },
    away: { shirt: '#ffffff', sleeves: '#7cc4f0', shorts: '#7cc4f0', socks: '#ffffff', number: '#123a5c' },
    keeper: '#e0457b',
  },
});

/** The Club for `id`, falling back to the first Club. */
export function clubById(id) {
  return CLUBS[id] ?? CLUBS.harbor;
}
