// The Spire's hill, pure (no Phaser) so tests, the World Map and the small map can read it: you come in from the city
// at the south through a ruined arch, and climb. Four levels, joined by staggered flights so the way up winds:
//   the meadow (0)     the arch and what is left of the ring wall, a pool with a willowy shore, wildflowers
//   the lower walk (3) a footbridge over the stream to a reading nook; another nook tucked under the lookout's cliff
//   the terrace (5)    a bench by the upper fall; east, the lookout over the city and the observatory garden
//   the summit (8)     a round paved court with the Spire in the middle, open all the way round the back
// The stream comes out of the woods, falls off the summit's crag, the terrace and the lower walk, and ends in the pool.
// Two loops (the stairs by the lookout, the stairs in the south-east) save you walking back the way you came.
// Grids: world/terrain.js. Painted by scenes/art-spire.js at twice the map's density, placed by scenes/zone-spire-out.js.
import { buildTerrain, T } from './terrain.js';
import { hash2 } from './util.js';

export const ZW = 40, ZH = 28;
const LEGEND = {
  ',': { ground: 'grass_dark', kind: 'block', style: 'woods' },
  '.': { ground: 'grass', kind: 'walk' },
  '"': { ground: 'grass_flowers', kind: 'walk' },
  ':': { ground: 'path', kind: 'walk' },
  'p': { ground: 'plaza', kind: 'walk', style: 'court' },
  'c': { ground: 'plaza_trim', kind: 'walk', style: 'lookout' },
  '#': { ground: 'road', kind: 'face', style: 'crag' },
  'o': { ground: 'grass_dark', kind: 'block', style: 'rocks' },
  'S': { ground: 'plaza', kind: 'stairs', style: 'crag' },
  'w': { ground: 'water', kind: 'water', style: 'stream' },
  'b': { ground: 'path', kind: 'bridge', style: 'footbridge' },
};
const MAT = [
  ',,,,,ww,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,', // 0
  ',,,,,ww,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,', // 1
  ',,,,,ww,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,', // 2
  ',,,,,www,,,,......"....".,,,,,,,,,,,,,,,', // 3
  ',,,,,,ww,,..."....".".""....,,,,,,,,,,,,', // 4
  ',,,,,,ww,.............""..".o,,,,,,,,,,,', // 5
  ',,,,,www,......."."ppp.."...o,,,,,,,,,,,', // 6
  ',,,,www,,"".....ppppppppp...o,,,,,,,,,,,', // 7
  ',,,,ww,,,.."...ppppppppppp"oo."......,,,', // 8
  ',,,,www,..."".pppppppppppppoo.."......,,', // 9
  ',,,,,ww,..".".pppppppppppppoo."....".",,', // 10
  ',,,##ww######.pppppppppppppoo..:::::..,,', // 11
  ',,,##ww######..ppppppppppp.oo..::.."..,,', // 12
  ',,,,,ww,...."######SSS######:::::.....,,', // 13
  ',,,,,www........::::::::::::::::::....,,', // 14
  ',,,,,www.."..::::::::....::...cccccc..,,', // 15
  ',,,,,ww,....::::..#####..::...cccccc.,,,', // 16
  ',,###ww#####SSS##########SS#..cccccc.,,,', // 17
  ',,,..ww.....::::..".....:::.#########,,,', // 18
  ',,,":bb:::::::::::::::::::..########,,,,', // 19
  ',,,""ww..."...::::::::..:::."..."..",,,,', // 20
  ',,###ww####."......:::...::::".....,,,,,', // 21
  ',,,,wwwwwoo########SSS###..:::::"".,,,,,', // 22
  ',,,wwwwwwww."......:::...#####SS###,,,,,', // 23
  ',,,wwwwwwwww.......:::....":::::....,,,,', // 24
  ',,,,wwwwwwww.".....::::::::::."....,,,,,', // 25
  ',,,,,wwwww..::::::::::."..........,,,,,,', // 26
  ',,,,,,ww,,,,,,,,,,,:::,,,,,,,,,,,,,,,,,,', // 27
];
const LVL = [
  '8888888888888888888888888888888888888888', // 0
  '8888888888888888888888888888888888888888', // 1
  '8888888888888888888888888888888888888888', // 2
  '8888888888888888888888888888888888888888', // 3
  '8888888888888888888888888888888888888888', // 4
  '8888888888888888888888888888888888888888', // 5
  '8888888888888888888888888888888888888888', // 6
  '8888888888888888888888888888555555555555', // 7
  '8888888888888888888888888888555555555555', // 8
  '8888888888888888888888888888555555555555', // 9
  '8888888888888888888888888888555555555555', // 10
  '6666666666666888888888888888555555555555', // 11
  '5555555555555888888888888888555555555555', // 12
  '5555555555555555555sss555555555555555555', // 13
  '5555555555555555555555555555555555555555', // 14
  '5555555555555555555555555555555555555555', // 15
  '5555555555555555554444455555555555555555', // 16
  '333333333333sss3333333333ss3555555555555', // 17
  '3333333333333333333333333333444444444444', // 18
  '3333333333333333333333333333333333333333', // 19
  '3333333333333333333333333333333333333333', // 20
  '0000000000033333333333333333333333333333', // 21
  '0000000000000000000sss000333333333333333', // 22
  '000000000000000000000000000000ss00000000', // 23
  '0000000000000000000000000000000000000000', // 24
  '0000000000000000000000000000000000000000', // 25
  '0000000000000000000000000000000000000000', // 26
  '0000000000000000000000000000000000000000', // 27
];

export const SPIRE_GRID = { mat: MAT, lvl: LVL, legend: LEGEND };
export const SPIRE_TERRAIN = buildTerrain(SPIRE_GRID);

export const PATH = { x0: 19, x1: 21 };                  // the path in from the south edge
export const TOWER_AT = { x: 20 * T + 8, y: 11 * T, w: 152, h: 238, base: { w: 124, h: 28 } }; // centre, foot of the steps
export const KEEPER_AT = { x: TOWER_AT.x + 46, y: TOWER_AT.y + 10 };
export const COURT = { x: 20 * T + 8, y: 9 * T + 5, rx: 6.3 * T, ry: 3.55 * T };              // the round court
export const STREAM = { x0: 5, x1: 6 };
export const FALLS = [{ y: 11, rows: 2 }, { y: 17, rows: 1 }, { y: 21, rows: 1 }];              // where it drops, and how far
export const BRIDGE = { x0: 5, x1: 6, y: 19 };
export const ARCH = { x0: 18, x1: 22, y: 24 };            // the tiles its two piers stand on
export const WALLS = [{ x0: 14, x1: 16, y: 24 }, { x0: 24, x1: 26, y: 24 }];                    // what is left of the ring wall
export const DOME = { cx: 34 * T + 8, bottom: 11 * T - 2, w: 74, h: 66 };                       // the observatory
export const LOOKOUT = { x0: 30, x1: 35, y: 17 };         // its south edge: the parapet
export const GARDENER = { x: 36 * T + 8, y: 12 * T + 14 };
// One stone per wing of the Spire, up the way you climb: its mark fills with gold once you have cleared the wing.
export const MARKERS = [{ wing: 1, tx: 17, ty: 23 }, { wing: 2, tx: 11, ty: 18 }, { wing: 3, tx: 17, ty: 16 }, { wing: 4, tx: 28, ty: 16 }, { wing: 5, tx: 13, ty: 11 }];

// Things drawn by scenes/art-spire.js (not in the props atlas): the box each one blocks, centred on the tile's
// middle, its bottom 1 px above the tile's.
export const SOLID = {
  sp_marker: [12, 6], sp_lantern: [6, 5], sp_banner: [6, 5], sp_rock: [18, 8], sp_log: [22, 6], sp_library: [12, 6],
  sp_sundial: [12, 7], sp_scope: [6, 5], sp_barrow: [16, 6], sp_armillary: [14, 7], sp_cairn: [10, 6],
  sp_bench_e: [12, 20], sp_bench_w: [12, 20],
};
export function spireSolids() {                           // px boxes of everything built, people included
  const pier = tx => ({ x: tx * T + 1, y: ARCH.y * T + 6, w: 14, h: 9 });
  return [
    { x: TOWER_AT.x - TOWER_AT.base.w / 2, y: TOWER_AT.y - 8 - TOWER_AT.base.h, ...TOWER_AT.base },
    { x: DOME.cx - DOME.w / 2 + 3, y: DOME.bottom - 28, w: DOME.w - 6, h: 28 },
    pier(ARCH.x0), pier(ARCH.x1),
    ...WALLS.map(w => ({ x: w.x0 * T + 1, y: w.y * T + 5, w: (w.x1 - w.x0 + 1) * T - 2, h: 9 })),
  ];
}
export const personBox = p => ({ x: p.x - 5, y: p.y - 5, w: 10, h: 5 });

export function spireTile(x, y) { return SPIRE_TERRAIN.inside(x, y) ? SPIRE_TERRAIN.ground[y][x] : 'grass_dark'; }

// Props, one per tile, never touching, never on the path, a wall, a stair or water (tests/world/sidemaps.test.mjs).
export function spireProps() {
  const out = [], taken = new Set();
  const add = (name, tx, ty, extra) => { out.push({ name, tx, ty, x: tx * T + 8, y: ty * T + 15, ...extra }); taken.add(`${tx},${ty}`); };
  // the meadow: the sign, the first lantern, a bench by the pool, a fallen log in the flowers
  add('signpost', 23, 26); add('sp_lantern', 16, 25); add('sp_bench_w', 12, 25); add('sp_log', 26, 26); add('tree_round', 33, 25);
  add('sp_rock', 35, 24); add('tree_pine', 29, 26); add('sp_lantern', 31, 26);
  // the lower walk: over the footbridge, a nook with a shelf of books; the nook under the lookout
  add('sp_library', 3, 18); add('sp_bench_e', 3, 20); add('sp_lantern', 8, 18); add('sp_lantern', 18, 21); add('tree_round', 13, 21); add('bush', 16, 21);
  add('sp_lantern', 23, 21); add('bush', 18, 18); add('sp_library', 35, 20); add('bench_n', 31, 20); add('sp_lantern', 29, 20);
  // the terrace: a bench by the upper fall, the way east, the lookout's bench and telescope
  add('sp_bench_w', 9, 14); add('tree_round', 11, 13); add('sp_lantern', 9, 16); add('sp_lantern', 23, 16);
  add('bench', 31, 15); add('sp_scope', 33, 17); add('sp_lantern', 37, 14);
  // the observatory garden: a sundial and a ringed globe in the beds, the gardener's barrow
  add('sp_sundial', 30, 9); add('sp_armillary', 35, 13); add('sp_barrow', 37, 12); add('bush', 29, 12); add('tree_round', 37, 10);
  // the summit: banners at the head of the stairs, a bench to look up from, wind-bent pines
  add('sp_banner', 16, 12); add('sp_banner', 24, 12); add('sp_bench_e', 12, 8); add('tree_pine', 10, 6); add('tree_pine', 14, 4); add('tree_pine', 25, 4); add('tree_round', 10, 10); add('sp_rock', 26, 6); add('sp_cairn', 26, 8);
  for (const m of MARKERS) add('sp_marker', m.tx, m.ty, { wing: m.wing });
  // the woods: a tree on every other woods tile, clear of everything else
  const t = SPIRE_TERRAIN;
  for (let y = 0; y < ZH; y++) for (let x = 0; x < ZW; x++) {
    if (t.code[y][x] !== ',' || (x + y) % 2 || hash2(x, y) % 6 === 0) continue;
    let near = false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (taken.has(`${x + dx},${y + dy}`) || (dy >= 0 && t.inside(x + dx, y + dy) && t.kind[y + dy][x + dx] === 'water')) near = true;
    if (!near) add(hash2(x, y) % 2 ? 'tree_pine' : 'tree_round', x, y);
  }
  return out;
}
