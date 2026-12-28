// Blueprint Works' map, pure (no Phaser) so tests and the World Map can read it: an engineering works on a hillside
// by a stream, west of the city. The Test Rig stands on a raised test pad (its packets are the first thing you see
// coming in from the east); the Drafting Hall sits on the middle shelf, its door on a paved spine that runs from the
// way in past Wren; a grand stair under Wren climbs to the rig, and a service ramp at the pad's east end closes the
// loop. Sitting steps under the hall door and a ramp further east drop to a sunken garden where the four blueprint
// tables stand. A stream runs down the west edge, over a weir into the garden pond. Woods are solid; the way back to
// the city is the path east (rows 13-15). Grids: world/terrain.js. Drawn by world/terrain-draw.js from
// scenes/zone-works.js.
import { buildTerrain, T } from './terrain.js';
import { hash2 } from './util.js';

export const ZW = 40, ZH = 28;
const LEGEND = {
  ',': { ground: 'grass_dark', kind: 'block', style: 'woods' },
  '.': { ground: 'grass', kind: 'walk' },
  '"': { ground: 'grass_flowers', kind: 'walk' },
  ':': { ground: 'path', kind: 'walk', style: 'gravel' },
  '-': { ground: 'path', kind: 'walk' },
  'p': { ground: 'plaza', kind: 'walk' },
  'c': { ground: 'plaza_trim', kind: 'walk', style: 'pad' },
  '#': { ground: 'road', kind: 'face', style: 'limestone' },
  '~': { ground: 'grass_dark', kind: 'face', style: 'bank' },
  'S': { ground: 'plaza', kind: 'stairs', style: 'limestone' },
  'R': { ground: 'plaza_trim', kind: 'ramp', style: 'paved' },
  'w': { ground: 'water', kind: 'water', style: 'stream' },
  'N': { ground: 'plaza_trim', kind: 'block', style: 'napkin' },  // the napkin-math board: the tile is its collider
  'h': { ground: 'hedge', kind: 'block', style: 'hedge' },
};
const MAT = [
  ',,ww,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,', // 0
  ',,ww,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,', // 1
  ',,ww,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,', // 2
  ',,ww~~~~~~~~~~~~~~~,,,,,,,,,,,,,,,,,,,,,', // 3
  ',,ww.::::::::::::::,cccccccccccc",,,,,,,', // 4
  ',,ww.::::::::::::::ccccccccccccc...,,,,,', // 5
  ',,ww..............:ccccccccccccN...,,,,,', // 6
  ',,ww."............:ccccccccccccc..",,,,,', // 7
  ',,ww..............:ccccccccccccc...,,,,,', // 8
  ',,ww..............:cccccccccccccccc,,,,,', // 9
  ',,ww.."...........:cccccccccccccccc,,,,,', // 10
  ',,ww..............:#SSS##########RR,,,,,', // 11
  ',,ww."..pppppppppp:.ppp...."...."...,,,,', // 12
  ',,ww..ppppppppppppppppppppppppp---------', // 13
  ',,ww..ppppppppppppppppppppppppp---------', // 14
  ',,ww..pppppppppppppppppppp"pppp---------', // 15
  ',,ww............".:....."........".....,', // 16
  ',,ww.#######SSS##########RR......"..,,,,', // 17
  ',,www....................::.."......,,,,', // 18
  ',,www....................::........,,,,,', // 19
  ',,www::::::::::::::::::::::...."...,,,,,', // 20
  ',,wwwww......".....................,,,,,', // 21
  ',,wwwwww."............."......,,,,,,,,,,', // 22
  ',,wwwwww........"..........,,,,,,,,,,,,,', // 23
  ',,wwwww............."......,,,,,,,,,,,,,', // 24
  ',,ww,hhhhhhhhhhhhhhhhhhhhhh,,,,,,,,,,,,,', // 25
  ',,ww,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,', // 26
  ',,ww,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,', // 27
];
const LVL = [
  '2222222222222222222222222222222222222222', // 0
  '2222222222222222222222222222222222222222', // 1
  '2222222222222222222222222222222222222222', // 2
  '1111111111111111111222222222222222222222', // 3
  '1111111111111111111222222222222222222222', // 4
  '1111111111111111111222222222222222222222', // 5
  '1111111111111111111222222222222222222222', // 6
  '1111111111111111111222222222222222222222', // 7
  '1111111111111111111222222222222222222222', // 8
  '1111111111111111111222222222222222222222', // 9
  '1111111111111111111222222222222222222222', // 10
  '11111111111111111111sss1111111111rr11111', // 11
  '1111111111111111111111111111111111111111', // 12
  '1111111111111111111111111111111111111111', // 13
  '1111111111111111111111111111111111111111', // 14
  '1111111111111111111111111111111111111111', // 15
  '1111111111111111111111111111111111111111', // 16
  '111110000000sss0000000000rr1111111111111', // 17
  '1111100000000000000000000001111111111111', // 18
  '1111100000000000000000000001111111111111', // 19
  '1111100000000000000000000001111111111111', // 20
  '1111100000000000000000000001111111111111', // 21
  '1111100000000000000000000001111111111111', // 22
  '1111100000000000000000000001111111111111', // 23
  '1111100000000000000000000001111111111111', // 24
  '1111111111111111111111111111111111111111', // 25
  '1111111111111111111111111111111111111111', // 26
  '1111111111111111111111111111111111111111', // 27
];
export const WORKS_GRID = { mat: MAT, lvl: LVL, legend: LEGEND };
export const WORKS_TERRAIN = buildTerrain(WORKS_GRID);

export const PATH = { x0: 31, y0: 13, y1: 15 };          // the path in from the east edge (rows 13-15)
// left: where the picture starts; cx: the middle of its door (world/bld3d-meta.js drafting.door)
export const HALL = { left: 7 * T + 9, cx: 7 * T + 9 + 17.5, bottom: 13 * T, w: 175, h: 129 };
export const RIG = { cx: 24 * T + 8, bottom: 9 * T, w: 160, h: 60 };
export const WREN = { x: 21 * T + 8, y: 14 * T + 6 };
export const TABLE_X = [7, 12, 17, 22], TABLE_ROW = 19;  // tile x of each table's centre; its bottom row
export const WEIR = { x0: 2, x1: 3, y: 17 };             // where the stream drops into the garden pond
export const FALLS = { x0: 2, x1: 3, y: 3 };             // where it comes off the hill
export const NAPKIN = { x: 31, y: 6 };                   // the napkin-math board on the test pad, read from its south side
export const TODAY = { x: 184, y: 237 };                  // today's commission on its easel, east of the hall door (its foot, in world units)
export const STREAM = { x0: 2, x1: 3 };                  // the stream's columns, top to bottom of the map
export const POND = { y0: 18, y1: 24 };                  // rows of the garden pond (with the stream's own columns there)

// Planting, stones and the garden's compass, placed by hand so nothing lines up. x, y: the middle of the foot, in world
// units; w: a bed's width in art pixels (two to a unit). Drawn by scenes/zone-works.js.
export const COMPASS = { x: 246, y: 384 };
export const PLANTING = {
  beds: [[118, 146, 52, 1], [553, 150, 66, 2], [500, 306, 84, 3], [170, 398, 74, 4], [326, 398, 98, 5], [404, 312, 44, 6], [300, 203, 40, 7]],
  reeds: [[70, 142, 1], [72, 262, 2], [134, 374, 3], [127, 392, 1], [88, 344, 2]],
  boulders: [[76, 186, 1], [150, 344, 2], [74, 76, 2], [578, 274, 1], [404, 376, 1]],
};

export function worksTile(x, y) {
  if (WORKS_TERRAIN.inside(x, y)) return WORKS_TERRAIN.ground[y][x];
  return 'grass_dark';
}

// Props, one per tile, never two on the same tile or touching, never on the path, a wall, a stair or water
// (tests/world/works.mjs and tests/world/sidemaps.test.mjs check). Groups say who uses each place.
export function worksProps() {
  const out = [], taken = new Set();
  const add = (name, tx, ty) => { out.push({ name, tx, ty, x: tx * T + 8, y: ty * T + 15 }); taken.add(`${tx},${ty}`); };
  // the way in: the city sign, lamps either side
  add('signpost', 35, PATH.y0 - 1); add('lamp', 32, 12); add('lamp', 32, 16);
  // the hall's forecourt: pots either side of the spine, a lamp at its west end
  add('plant_pot', 7, 16); add('plant_pot', 19, 16); add('lamp', 6, 12);
  // the foot of the grand stair: planters either side, where Wren stands
  add('planter', 19, 12); add('planter', 23, 12);
  // the quiet spot on the shelf: a bench looking west over the stream, a lamp, trees
  add('bench_w', 5, 14); add('lamp', 5, 10); add('tree_round', 6, 8); add('tree_pine', 5, 6);
  // the test pad: rolls of blueprints in front of the rig, a coffee cart at its east end, a lamp
  add('rolls', 27, 10); add('coffee_cart', 32, 9); add('lamp', 33, 5);
  // the sunken garden: benches looking north at the tables, a bin and blueprint rolls between them, lamps,
  // a bench looking west over the pond
  add('bench_n', 10, 23); add('bin', 12, 23); add('rolls', 22, 23); add('bench_n', 19, 23); add('lamp', 24, 21);
  add('bench_w', 8, 22); add('lamp', 11, 21);
  // the copse the way in bends round, and the lawn east of the garden
  add('tree_round', 30, 17); add('tree_pine', 31, 19); add('tree_round', 33, 21); add('tree_pine', 28, 21); add('bush', 34, 19);
  // the woods: a tree on every other woods tile, clear of everything else
  for (let y = 0; y < ZH; y++) for (let x = 0; x < ZW; x++) {
    if (WORKS_TERRAIN.code[y][x] !== ',' || (x + y) % 2 || hash2(x, y) % 5 === 0) continue;
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (taken.has(`${x + dx},${y + dy}`)) near = true;
    if (!near) add(hash2(x, y) % 2 ? 'tree_pine' : 'tree_round', x, y);
  }
  return out;
}
