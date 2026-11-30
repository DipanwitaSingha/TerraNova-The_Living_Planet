// Simplified Natural Earth continent, major island, and tectonic plate boundary coordinates ([lng, lat])
// Used for accurate procedural WebGL 3D Earth texture synthesis and tectonic boundary overlays.

export const CONTINENT_POLYGONS: {
  name: string;
  biome: 'temperate' | 'arid' | 'tropical' | 'boreal' | 'ice';
  coords: [number, number][];
}[] = [
  {
    name: 'North America',
    biome: 'temperate',
    coords: [
      [-168, 65], [-162, 70], [-140, 70], [-125, 71], [-110, 72], [-95, 74], [-80, 70], [-65, 62],
      [-55, 52], [-60, 46], [-67, 45], [-70, 42], [-75, 35], [-81, 31], [-80, 25], [-83, 29],
      [-90, 29], [-97, 26], [-96, 19], [-90, 21], [-87, 21], [-88, 16], [-83, 15], [-83, 10],
      [-78, 8], [-80, 9], [-85, 11], [-92, 15], [-105, 20], [-110, 24], [-114, 31], [-117, 33],
      [-122, 37], [-124, 42], [-124, 48], [-130, 54], [-138, 59], [-150, 60], [-161, 56], [-166, 60], [-168, 65]
    ],
  },
  {
    name: 'Greenland',
    biome: 'ice',
    coords: [
      [-52, 60], [-43, 60], [-36, 65], [-22, 70], [-18, 76], [-20, 81], [-35, 83], [-52, 82],
      [-68, 77], [-60, 74], [-53, 70], [-53, 64], [-52, 60]
    ],
  },
  {
    name: 'South America',
    biome: 'tropical',
    coords: [
      [-78, 9], [-72, 12], [-62, 10], [-52, 5], [-49, 0], [-41, -3], [-35, -6], [-38, -13],
      [-40, -21], [-48, -26], [-53, -34], [-58, -38], [-64, -42], [-67, -48], [-68, -54], [-72, -55],
      [-75, -48], [-73, -41], [-71, -30], [-70, -18], [-77, -12], [-81, -5], [-79, 2], [-78, 9]
    ],
  },
  {
    name: 'Africa',
    biome: 'arid',
    coords: [
      [-17, 15], [-17, 21], [-12, 28], [-6, 36], [10, 37], [12, 33], [24, 32], [33, 31],
      [35, 26], [41, 15], [44, 11], [51, 12], [49, 5], [41, -2], [40, -10], [36, -18],
      [33, -26], [28, -33], [18, -35], [15, -26], [12, -16], [12, -6], [9, 4], [2, 6],
      [-8, 5], [-14, 10], [-17, 15]
    ],
  },
  {
    name: 'Madagascar',
    biome: 'tropical',
    coords: [
      [49, -12], [50, -16], [47, -25], [44, -25], [44, -18], [47, -14], [49, -12]
    ],
  },
  {
    name: 'Europe',
    biome: 'temperate',
    coords: [
      [-9, 37], [-9, 43], [-2, 43], [-4, 48], [2, 51], [8, 54], [8, 57], [11, 58],
      [5, 61], [12, 66], [20, 70], [28, 71], [40, 68], [58, 69], [60, 58], [52, 52],
      [45, 45], [38, 45], [30, 46], [28, 41], [24, 38], [22, 36], [18, 40], [15, 38],
      [12, 42], [9, 44], [3, 43], [-1, 38], [-5, 36], [-9, 37]
    ],
  },
  {
    name: 'Great Britain',
    biome: 'temperate',
    coords: [
      [-5, 50], [1, 51], [1, 53], [-2, 56], [-4, 58], [-6, 57], [-4, 54], [-5, 50]
    ],
  },
  {
    name: 'Iceland',
    biome: 'boreal',
    coords: [
      [-24, 65], [-21, 66], [-15, 66], [-14, 64], [-21, 63], [-24, 65]
    ],
  },
  {
    name: 'Asia',
    biome: 'temperate',
    coords: [
      [28, 41], [36, 37], [35, 31], [43, 13], [53, 16], [59, 22], [55, 25], [50, 29],
      [56, 27], [62, 25], [68, 23], [73, 19], [77, 8], [81, 15], [88, 22], [92, 21],
      [97, 16], [100, 12], [103, 2], [104, 10], [109, 13], [107, 21], [116, 23], [121, 30],
      [120, 36], [124, 39], [129, 35], [131, 42], [140, 50], [142, 58], [156, 52], [162, 59],
      [172, 64], [178, 67], [165, 70], [140, 73], [115, 74], [95, 76], [74, 72], [60, 69],
      [58, 58], [52, 52], [45, 45], [38, 45], [28, 41]
    ],
  },
  {
    name: 'Japan',
    biome: 'temperate',
    coords: [
      [130, 32], [133, 34], [138, 35], [141, 38], [145, 44], [141, 45], [139, 40], [136, 37], [131, 34], [130, 32]
    ],
  },
  {
    name: 'Indonesia & Borneo',
    biome: 'tropical',
    coords: [
      [96, 5], [104, -1], [106, -6], [114, -8], [115, -6], [107, -5], [100, 1], [96, 5]
    ],
  },
  {
    name: 'Borneo',
    biome: 'tropical',
    coords: [
      [109, 1], [117, 6], [118, 1], [115, -3], [110, -3], [109, 1]
    ],
  },
  {
    name: 'New Guinea',
    biome: 'tropical',
    coords: [
      [131, -2], [141, -3], [150, -9], [143, -9], [134, -4], [131, -2]
    ],
  },
  {
    name: 'Australia',
    biome: 'arid',
    coords: [
      [114, -22], [122, -17], [131, -12], [137, -13], [142, -11], [146, -18], [153, -26],
      [150, -36], [144, -38], [136, -35], [129, -32], [121, -34], [115, -34], [113, -27], [114, -22]
    ],
  },
  {
    name: 'New Zealand',
    biome: 'temperate',
    coords: [
      [167, -46], [173, -41], [178, -37], [175, -35], [172, -41], [166, -45], [167, -46]
    ],
  },
  {
    name: 'Antarctica',
    biome: 'ice',
    coords: [
      [-180, -78], [-150, -77], [-120, -74], [-90, -73], [-64, -64], [-56, -64], [-40, -76],
      [-10, -71], [20, -70], [50, -68], [80, -68], [110, -66], [140, -67], [170, -72], [180, -78], [180, -90], [-180, -90], [-180, -78]
    ],
  },
];

// Major global tectonic plate boundary segments ([lng, lat][])
export const TECTONIC_PLATES: { name: string; type: 'Subduction' | 'Divergent' | 'Transform'; path: [number, number][] }[] = [
  {
    name: 'Pacific Ring of Fire (West)',
    type: 'Subduction',
    path: [
      [175, -45], [178, -35], [175, -20], [165, -10], [148, -6], [132, -3], [126, 5],
      [122, 18], [128, 28], [139, 35], [144, 42], [156, 51], [166, 56], [-170, 52], [-152, 58]
    ],
  },
  {
    name: 'Pacific Ring of Fire (East)',
    type: 'Subduction',
    path: [
      [-152, 58], [-136, 55], [-126, 48], [-124, 40], [-118, 33], [-108, 23],
      [-98, 16], [-86, 10], [-79, 2], [-80, -10], [-72, -22], [-73, -38], [-76, -48]
    ],
  },
  {
    name: 'Mid-Atlantic Ridge',
    type: 'Divergent',
    path: [
      [-18, 66], [-26, 55], [-32, 42], [-42, 30], [-45, 18], [-38, 6],
      [-20, 0], [-14, -12], [-13, -25], [-15, -40], [-8, -54]
    ],
  },
  {
    name: 'Alpine-Himalayan Convergence Belt',
    type: 'Subduction',
    path: [
      [-8, 36], [12, 38], [22, 37], [34, 37], [46, 35], [58, 29], [68, 32],
      [78, 33], [88, 28], [96, 25], [98, 12], [102, 1], [112, -8], [124, -8]
    ],
  },
  {
    name: 'East African Rift System',
    type: 'Divergent',
    path: [
      [42, 12], [40, 8], [36, 2], [35, -4], [34, -12], [35, -20]
    ],
  },
];

// Major Ocean & Continent Labels for 3D Globe zoom-adaptive display
export const CONTINENT_LABELS: { name: string; lat: number; lng: number; kind: 'continent' | 'ocean' }[] = [
  { name: 'NORTH AMERICA', lat: 46, lng: -102, kind: 'continent' },
  { name: 'SOUTH AMERICA', lat: -14, lng: -59, kind: 'continent' },
  { name: 'AFRICA', lat: 8, lng: 20, kind: 'continent' },
  { name: 'EUROPE', lat: 50, lng: 14, kind: 'continent' },
  { name: 'ASIA', lat: 46, lng: 90, kind: 'continent' },
  { name: 'AUSTRALIA', lat: -25, lng: 134, kind: 'continent' },
  { name: 'ANTARCTICA', lat: -80, lng: 15, kind: 'continent' },
  { name: 'Pacific Ocean', lat: 5, lng: -145, kind: 'ocean' },
  { name: 'Atlantic Ocean', lat: 18, lng: -38, kind: 'ocean' },
  { name: 'Indian Ocean', lat: -18, lng: 76, kind: 'ocean' },
];
