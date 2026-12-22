// The Integration Yard's map, pure (no Phaser) so tests and the World Map can read it: a rail yard cut into a
// hillside east of the city. You come in high, on a gravel knoll with an overlook bench that looks down on the Switch
// House; the knoll joins the freight terrace on the north, where the top track runs on a platform behind a concrete
// retaining wall. A ramp drops from the knoll to the apron round the Switch House (Dex stands by its door); stairs
// in the wall join the apron to the platform. The bottom track lies in a cutting south of the apron (stairs down at
// x 29-30) and runs east under a brick overbridge and off the map; the bridge leads to a lookout on the south bank,
// and the meadow west of the cutting closes the loop back up the ramp. Woods are solid; only the path in (rows
// 13-15) reaches the west edge, which is the way back to the city. Grids: world/terrain.js. Drawn by
// world/terrain-draw.js from scenes/zone-yard.js.
import { buildTerrain, T } from './terrain.js';
import { hash2 } from './util.js';

export const ZW = 40, ZH = 28;
// legend: ground tile, how you move on it, how it is drawn
const LEGEND = {
  ',': { ground: 'grass_dark', kind: 'block', style: 'woods' },
  '.': { ground: 'grass', kind: 'walk' },
  '"': { ground: 'grass_flowers', kind: 'walk' },
  ':': { ground: 'path', kind: 'walk', style: 'ballast' },
  '-': { ground: 'path', kind: 'walk' },
  'c': { ground: 'sidewalk', kind: 'walk' },
  'p': { ground: 'plaza_trim', kind: 'walk', style: 'platform' },
  '=': { ground: 'road', kind: 'walk', style: 'track' },
  'b': { ground: 'road', kind: 'block', style: 'buffer' },
  'M': { ground: 'plaza_trim', kind: 'block', style: 'mast' },   // the signal mast's base: the tile is the collider
  'K': { ground: 'path', kind: 'walk', style: 'siding' },         // the siding's rails on ballast
  'Q': { ground: 'path', kind: 'block', style: 'stock' },         // a wagon parked on the siding, one tile per tile it stands on
  'O': { ground: 'path', kind: 'block', style: 'tower' },         // the water tower's legs
  'Z': { ground: 'path', kind: 'block', style: 'sleepers' },      // a stack of spare sleepers
  '#': { ground: 'road', kind: 'face', style: 'concrete' },
  '~': { ground: 'grass_dark', kind: 'face', style: 'bank' },
  'S': { ground: 'sidewalk', kind: 'stairs', style: 'concrete' },
  'R': { ground: 'sidewalk', kind: 'ramp', style: 'hazard' },
  'w': { ground: 'water', kind: 'water', style: 'ditch' },
  'F': { ground: 'path', kind: 'block', style: 'fence' },
  'x': { ground: 'path', kind: 'block', style: 'ballast' },
  'y': { ground: 'road', kind: 'block', style: 'track' },
  'B': { ground: 'plaza_trim', kind: 'bridge', style: 'bridge' },
};
const MAT = [
  ',,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,', // 0
  ',,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,', // 1
  ',,.",,"....,..,.,,....",.....".,.....,,,', // 2
  ',,...::::::::::::..:::::.::::::..:::::Fx', // 3
  ',,.:OO:::.::::bKKKQQQKKKKQQQKKKKKKb:ZZFx', // 4
  ',,.:OO::::::::::::::::::::::::::::::::Fx', // 5
  ',,......b=============================Fy', // 6
  ',,.".....pppppppppppppppppppppppppppppFx', // 7
  ',,.......ppppMppppppppppppppppppppppppFx', // 8
  ',,.....".....#SS#############pppppppppFx', // 9
  ',,.".........::::::::::::::::###RR######', // 10
  ',,..."...."..:::::::ccccccccccc.......,,', // 11
  ',,..........."::::::ccccccccccc...."...,', // 12
  '-------------:::":ccccccccccccccc".....,', // 13
  '-------------::::ccccccccccccccccc....,,', // 14
  '-------------::::ccccccccccccccccc..".,,', // 15
  ',,.."......--..".ccccccccccccccccc.....,', // 16
  ',,~~~~~~~~~RR....cccccccccccccccc."...,,', // 17
  ',,.........::::::::ccccccccccccc......,,', // 18
  ',,.."......##################SS####BB###', // 19
  ',,.......".::::::::::::::::::::::::BBxxx', // 20
  ',,....."...b=======================BByyy', // 21
  ',,.".......:pppppppppppppppppppppppBBxxx', // 22
  ',,.........::::wwwwwwww::::::::::::BBxxx', // 23
  ',,.................................--,,,', // 24
  ',,,..........,,,,.,,,,,,,,,.---------,,,', // 25
  ',,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,', // 26
  ',,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,', // 27
];
const LVL = [
  '2222222222222222222222222222222222222222', // 0
  '2222222222222222222222222222222222222222', // 1
  '2222222222222222222222222222222222222222', // 2
  '2222222222222222222222222222222222222222', // 3
  '2222222222222222222222222222222222222222', // 4
  '2222222222222222222222222222222222222222', // 5
  '2222222222222222222222222222222222222222', // 6
  '2222222222222222222222222222222222222222', // 7
  '2222222222222222222222222222222222222222', // 8
  '22222222222221ss111111111111122222222222', // 9
  '22222222222221111111111111111111rr111111', // 10
  '2222222222222111111111111111111111111111', // 11
  '2222222222222111111111111111111111111111', // 12
  '2222222222222111111111111111111111111111', // 13
  '2222222222222111111111111111111111111111', // 14
  '2222222222222111111111111111111111111111', // 15
  '2222222222222111111111111111111111111111', // 16
  '11111111111rr111111111111111111111111111', // 17
  '1111111111111111111111111111111111111111', // 18
  '11111111111000000000000000000ss000011000', // 19
  '1111111111100000000000000000000000011000', // 20
  '1111111111100000000000000000000000011000', // 21
  '1111111111100000000000000000000000011000', // 22
  '1111111111100000000000000000000000011000', // 23
  '1111111111111111111111111111111111111111', // 24
  '1111111111111111111111111111111111111111', // 25
  '1111111111111111111111111111111111111111', // 26
  '1111111111111111111111111111111111111111', // 27
];
export const YARD_GRID = { mat: MAT, lvl: LVL, legend: LEGEND };
export const YARD_TERRAIN = buildTerrain(YARD_GRID);

export const PATH = { x1: 12, y0: 13, y1: 15 };         // the path in from the west edge (rows 13-15)
export const TRACKS = [6, 21];                           // track rows
export const HOUSE = { left: 25 * T - 50, cx: 25 * T, bottom: 17 * T, w: 127, h: 110 }; // cx is its door
export const DEX = { x: 18 * T + 8, y: 17 * T + 6 };
// Wagons in SYSTEMS order: five on the top track, four on the bottom one. Tile x of each wagon's left edge.
export const WAGON_X = [[10, 15, 20, 25, 30], [12, 18, 24, 30]];
export const MAST = { x: 13, y: 8 };                     // the signal mast at the platform's west end, one lamp per rank
export const SIDING = { row: 4, x0: 15, x1: 33 };       // the siding on the terrace, buffer stops at 14 and 34
export const PARKED = [{ x0: 18, x1: 20, kind: 'box' }, { x0: 25, x1: 27, kind: 'tank' }];
export const TOWER = { x0: 4, x1: 5, y0: 4, y1: 5 };     // the water tower
export const SLEEPERS = { x0: 36, x1: 37, y: 4 };
export const BRIDGE = { x0: 35, x1: 36, y0: 19, y1: 23 };
export const OVERLOOK = { x: 11, y: 12 };               // the bench on the knoll's edge, looking east

export function yardTile(x, y) {
  if (YARD_TERRAIN.inside(x, y)) return YARD_TERRAIN.ground[y][x];
  return 'grass_dark';
}

// Props, one per tile, never two on the same tile or touching, never on the path, a track, a wall, a stair or water
// (tests/world/yard.mjs and tests/world/sidemaps.test.mjs check). Groups say who uses each place.
export function yardProps() {
  const out = [], taken = new Set();
  const add = (name, tx, ty) => { out.push({ name, tx, ty, x: tx * T + 8, y: ty * T + 15 }); taken.add(`${tx},${ty}`); };
  // the way in: the city sign, lamps either side of the path, a map post where it meets the knoll
  add('signpost', 4, 12); add('lamp', 7, 12); add('lamp', 7, 16); add('wayfinder', 5, 10);
  // the overlook: a bench on the knoll's edge looking east at the Switch House, a lamp and a bin beside it
  add('bench_e', OVERLOOK.x, OVERLOOK.y); add('lamp', 11, 10); add('bin', 9, 12);
  add('tree_round', 2, 10); add('tree_pine', 8, 10); add('bush', 5, 16);
  // Dex's corner: a bench looking up at the Switch House, a bin at its end; a rack by the door; a hydrant
  add('bench_n', 14, 17); add('bin', 16, 17); add('bike_rack', 21, 18); add('hydrant', 20, 11);
  // the break spot east of the house: coffee cart, a bench looking west at it, a bin, a lamp
  add('coffee_cart', 35, 13); add('bench_w', 37, 15); add('bin', 37, 12); add('lamp', 34, 16);
  // the freight platform: lamps between the wagons, crates at the far end
  add('lamp', 19, 8); add('lamp', 29, 8); add('lamp', 35, 8); add('crates', 37, 7);
  // the cutting's low platform: lamps between the wagons, a bin at the end
  add('lamp', 16, 22); add('lamp', 22, 22); add('lamp', 28, 22); add('bin', 34, 22);
  // the lookout on the south bank: benches looking north into the cutting, a bin between them, a lamp
  add('bench_n', 29, 24); add('bin', 31, 24); add('bench_n', 33, 24); add('lamp', 25, 24);
  // the meadow
  add('tree_round', 4, 20); add('tree_pine', 8, 22); add('bush', 6, 19); add('tree_round', 3, 24);
  // the terrace's west end
  add('tree_pine', 3, 7); add('tree_round', 2, 4);
  // the woods: a tree on every other woods tile, clear of everything else
  for (let y = 0; y < ZH; y++) for (let x = 0; x < ZW; x++) {
    if (YARD_TERRAIN.code[y][x] !== ',' || (x + y) % 2 || hash2(x, y) % 5 === 0) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (taken.has(`${x + dx},${y + dy}`)) near = true;
    if (!near) add(hash2(x, y) % 2 ? 'tree_pine' : 'tree_round', x, y);
  }
  return out;
}
