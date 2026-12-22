// The Integration Yard's map, pure (no Phaser) so tests and the World Map can read it: a rail yard cut into a
// hillside east of the city. You come in high, on a grassy knoll with an overlook that looks down on the Switch House;
// north of it a roundhouse stands round a turntable, and from the turntable the tracks fan out east along the freight
// terrace: the platform road with five wagons, and a siding that curves in to join it. The terrace ends in a concrete
// retaining wall that steps back as it runs east. A ramp drops from the knoll to the lower ground and stairs in the
// wall join the platform to the apron round the Switch House (Dex stands by its door). South of the apron the ground
// falls again into a crescent-shaped cutting: the bottom road sweeps through it with four more wagons, a loop beside
// it lets the shunter by, and both run east under a footbridge that leads to a lookout on the south bank. The meadow
// west of the cutting closes the loop back up the ramp. Woods are solid; only the path in (rows 13-15) reaches the
// west edge, which is the way back to the city. Grids: world/terrain.js. Drawn by scenes/zone-yard.js with
// scenes/side-ground.js and scenes/art-yard.js.
import { buildTerrain, T } from './terrain.js';
import { hash2 } from './util.js';

export const ZW = 40, ZH = 28;
// legend: ground tile, how you move on it, what it is
const LEGEND = {
  ',': { ground: 'grass_dark', kind: 'block', style: 'woods' },
  '.': { ground: 'grass', kind: 'walk' },
  '"': { ground: 'grass_flowers', kind: 'walk' },
  ':': { ground: 'gravel', kind: 'walk', style: 'ballast' },
  '-': { ground: 'path', kind: 'walk' },
  'c': { ground: 'sidewalk', kind: 'walk', style: 'apron' },
  'p': { ground: 'plaza_trim', kind: 'walk', style: 'platform' },
  '=': { ground: 'road', kind: 'walk', style: 'track' },          // laid by code from ROADS, below
  'b': { ground: 'road', kind: 'block', style: 'buffer' },
  'M': { ground: 'plaza_trim', kind: 'block', style: 'mast' },    // the signal mast's base: the tile is the collider
  'Q': { ground: 'gravel', kind: 'block', style: 'stock' },       // a wagon parked on the siding, one tile per tile it stands on
  'O': { ground: 'gravel', kind: 'block', style: 'tower' },       // the water tower's legs
  'Z': { ground: 'gravel', kind: 'block', style: 'sleepers' },    // a stack of spare sleepers
  'U': { ground: 'gravel', kind: 'block', style: 'roundhouse' },
  'T': { ground: 'gravel', kind: 'block', style: 'turntable' },   // the pit
  '#': { ground: 'road', kind: 'face', style: 'concrete' },
  '~': { ground: 'grass_dark', kind: 'face', style: 'bank' },
  'S': { ground: 'sidewalk', kind: 'stairs', style: 'concrete' },
  'R': { ground: 'sidewalk', kind: 'ramp', style: 'hazard' },
  'w': { ground: 'water', kind: 'water', style: 'ditch' },
  'x': { ground: 'gravel', kind: 'block', style: 'ballast' },
  'y': { ground: 'road', kind: 'block', style: 'track' },
  'B': { ground: 'floor_wood', kind: 'bridge', style: 'bridge' },
};
const MAT = [
  ',,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,', // 0
  ',,,UUUUUUUUUU,,,,,,,,,,,,,,,,,,,,,,,,,,,', // 1
  ',,,UUUUUUUUUU.,.,,...,,,..,..,,,,,.,,,,,', // 2
  ',,.UUUUUUUUUU:::::..::::::::::ZZ::::OO,,', // 3
  ',,.UUUUUUUUUU:b:::QQQ::::QQQ::::::::OO,,', // 4
  ',,.:::TTTT::::::::::::::::::::::::::::,,', // 5
  ',,:::TTTTTT::::::::::::::::::::::::::::x', // 6
  ',,:::TTTTTT::::pppppppppppppppppppppppp,', // 7
  ',,.::TTTTTT::Mppppppppppppppppppppppp.,,', // 8
  ',,..::TTTT:::#SS############pppppppppp,,', // 9
  ',,....::::::..:::::::::::::.#####ppppp,,', // 10
  ',,.."...."..~.:::::::ccccccccccc.##RR###', // 11
  ',,...........::::::ccccccccccccccc."...,', // 12
  '-------------:::::ccccccccccccccccc...,,', // 13
  '--------------:::cccccccccccccccccc..",,', // 14
  '-------------.:::cccccccccccccccccc...,,', // 15
  ',,.".........~::::ccccccccccccccc....,,,', // 16
  ',,...~~~~~~RR...:::ccccccccccccc.."...,,', // 17
  ',,~~~..........:::::cccccccccccc......,,', // 18
  ',,.."........#########cccccc#SS####BB###', // 19
  ',,.........##b::::::::######:::::::BBxxx', // 20
  ',,.."......::::::::::::::::::::::::BBxxx', // 21
  ',,...........::::::::::::::::::::::BBxxx', // 22
  ',,...".........."::::::::::ppppppppBBxxx', // 23
  ',,........,,...."....wwwwww:..."...--,,,', // 24
  ',,,,...,,,,,,,......................,,,,', // 25
  ',,,,,,,,,,,,,,,,,,,.........,,,,,..,,,,,', // 26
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
  '22222222222221ss111111111111222222222222', // 9
  '2222222222222111111111111111111112222222', // 10
  '22222222222211111111111111111111111rr111', // 11
  '2222222222221111111111111111111111111111', // 12
  '2222222222222111111111111111111111111111', // 13
  '2222222222222211111111111111111111111111', // 14
  '2222222222222211111111111111111111111111', // 15
  '2222222222222111111111111111111111111111', // 16
  '22222111111rr111111111111111111111111111', // 17
  '1111111111111111111111111111111111111111', // 18
  '11111111111110000000001111110ss000011000', // 19
  '1111111111100000000000000000000000011000', // 20
  '1111111111100000000000000000000000011000', // 21
  '1111111111111000000000000000000000011000', // 22
  '1111111111111111100000000000000000011000', // 23
  '1111111111111111111110000000111111111111', // 24
  '1111111111111111111111111111111111111111', // 25
  '1111111111111111111111111111111111111111', // 26
  '1111111111111111111111111111111111111111', // 27
];
// The roads (what a railway calls its tracks): the middle of the rails, as points in tiles from west to east, joined by
// smooth curves. The rails, the wagons and the shunter all follow them.
export const ROADS = {
  top: [[10.7, 7.5], [15.6, 6.4], [23, 6.15], [31, 6.4], [40, 6.5]],
  siding: [[14.7, 4.5], [20, 4.4], [27, 4.55], [31, 4.8], [38.6, 6.5]],
  bottom: [[13.7, 20.6], [18, 21.0], [24, 22.0], [29, 22.35], [34, 21.95], [40, 21.5]],
  loop: [[17.4, 21.0], [21, 21.35], [27, 21.35], [33, 21.1], [38.6, 21.5]],
};
export function roadY(id, x) {
  const p = ROADS[id]; if (x <= p[0][0]) return p[0][1]; for (let i = 0; i + 1 < p.length; i++) if (x <= p[i + 1][0]) { const t = (x - p[i][0]) / (p[i + 1][0] - p[i][0]); return p[i][1] + (p[i + 1][1] - p[i][1]) * t * t * (3 - 2 * t); } return p[p.length - 1][1];
}
// every gravel tile a road runs over is track
{
  const rows = MAT.map(r => r.split(''));
  for (const [id, p] of Object.entries(ROADS)) for (let x = Math.ceil(p[0][0] - 0.5); x < ZW; x++) { if (x + 0.5 > p[p.length - 1][0]) break; const y = Math.floor(roadY(id, x + 0.5)), c = rows[y][x]; if (c === ':') rows[y][x] = '='; else if (c === 'x') rows[y][x] = 'y'; }
  rows.forEach((r, y) => { MAT[y] = r.join(''); });
}
export const YARD_GRID = { mat: MAT, lvl: LVL, legend: LEGEND };
export const YARD_TERRAIN = buildTerrain(YARD_GRID);

export const PATH = { x1: 12, y0: 13, y1: 15 };         // the path in from the west edge (rows 13-15)
export const TRACKS = [6, 21];                           // the rows the two roads leave the map on
export const HOUSE = { left: 24 * T + 8 - 51, cx: 24 * T + 8, bottom: 17 * T, w: 127, h: 110 }; // one of the 3D buildings (world/bld3d.js); cx is its door
export const DEX = { x: 18 * T + 8, y: 17 * T + 6 };
// Wagons in SYSTEMS order: five on the top road, four on the bottom one. The middle of each wagon, in tiles.
export const WAGON_X = [[17, 21, 25, 29, 33], [17.2, 24.2, 28.2, 32.4]];
// Where a wagon stands: x, the bottom of its wheels, and the road's slope there.
export const wagonAt = (r, cx) => { const id = r ? 'bottom' : 'top'; return { x: Math.round(cx * T), bottom: Math.round(roadY(id, cx) * T + 5), slope: (roadY(id, cx + 0.8) - roadY(id, cx - 0.8)) / 1.6 }; };
export const WAGON_BODY = [42, 8];
export const MAST = { x: 13, y: 8 };                     // the signal mast at the platform's west end, one lamp per rank
export const SIDING = { row: 4, x0: 15 };               // the siding on the terrace, a buffer stop at its west end
export const PARKED = [{ x0: 18, x1: 20, kind: 'box' }, { x0: 25, x1: 27, kind: 'tank' }];
export const ROUNDHOUSE = { x0: 3, x1: 12, y0: 1, y1: 4 };
export const TABLE = { x0: 5, x1: 10, y0: 5, y1: 9, cx: 8, cy: 7.5, r: 2.7 };   // the turntable's pit
export const TOWER = { x0: 36, x1: 37, y0: 3, y1: 4 };  // the water tower
export const SLEEPERS = { x0: 30, x1: 31, y: 3 };
export const BRIDGE = { x0: 35, x1: 36, y0: 19, y1: 23 };
export const OVERLOOK = { x: 11, y: 12 };               // the bench on the knoll's edge, looking east

export function yardTile(x, y) {
  if (!YARD_TERRAIN.inside(x, y)) return 'grass_dark';
  if (x === ZW - 1 && YARD_TERRAIN.kind[y][x] === 'face') return 'grass_dark';                  // the edge column repeats past the map (world/skirt.js): woods there, not a strip of wall
  const g = YARD_TERRAIN.ground[y][x]; return g === 'gravel' ? 'sidewalk' : g;                   // the tile sheet has no gravel; side-ground.js paints it
}

// Props, one per tile, never two on the same tile or touching, never on the path, a track, a wall, a stair or water
// (tests/world/yard.mjs and tests/world/sidemaps.test.mjs check). Groups say who uses each place. Names the props
// atlas doesn't have are drawn by scenes/art-yard.js.
export function yardProps() {
  const out = [], taken = new Set();
  const add = (name, tx, ty) => { out.push({ name, tx, ty, x: tx * T + 8, y: ty * T + 15 }); taken.add(`${tx},${ty}`); };
  // the way in: the city sign, lamps either side of the path, a map post where it meets the knoll
  add('signpost', 4, 12); add('lamp', 7, 12); add('lamp', 7, 16); add('wayfinder', 2, 11);
  // the overlook: a bench on the knoll's edge looking east at the Switch House, a lamp and a bin beside it
  add('bench_e', OVERLOOK.x, OVERLOOK.y); add('lamp', 9, 12); add('bin', 10, 16);
  add('tree_round', 3, 9); add('bush', 4, 16); 
  // Dex's corner: a bench looking up at the Switch House, a bin at its end; a rack by the door; a hydrant
  add('bench_n', 15, 17); add('bin', 17, 15); add('bike_rack', 20, 18); add('hydrant', 19, 12); add('toolbox', 30, 17); add('hut', 36, 18);
  // the break spot east of the house: coffee cart, a bench looking west at it, a bin, a lamp
  add('coffee_cart', 34, 13); add('bench_w', 36, 15); add('bin', 37, 13); add('lamp', 32, 16);
  // the freight platform: lamps between the wagons, crates, sacks and a trolley
  add('lamp', 19, 8); add('lamp', 27, 8); add('lamp', 34, 9); add('crates', 37, 9); add('trolley', 23, 8); add('sacks', 31, 8);
  add('semaphore', 16, 3); add('semaphore', 19, 20);
  // the cutting: lamps and a bin on its low platform, sand boxes and drums at the bank
  add('lamp', 20, 23); add('lamp', 29, 23); add('bin', 21, 25); add('drums', 14, 22);
  // the lookout on the south bank: benches looking north into the cutting, a bin between them, a lamp
  add('bench_n', 29, 25); add('lamp', 32, 24); add('bench_n', 34, 25); add('lamp', 19, 25);
  // the meadow
  add('tree_round', 3, 20); add('tree_pine', 8, 22); add('bush', 6, 19); add('tree_round', 3, 24); add('bush', 10, 19); add('tree_pine', 13, 25); add('bush', 24, 26); add('flower_bed', 10, 23); add('scarecrow', 6, 23);
  // the woods: a tree on every other woods tile, clear of everything else
  for (let y = 0; y < ZH; y++) for (let x = 0; x < ZW; x++) {
    if (YARD_TERRAIN.code[y][x] !== ',' || (x + y) % 2 || hash2(x, y) % 5 === 0) continue;
    if (x > 1 && x < 14 && y < 5) continue;                                                       // the roundhouse stands there
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (taken.has(`${x + dx},${y + dy}`)) near = true;
    if (!near) add(hash2(x, y) % 2 ? 'tree_pine' : 'tree_round', x, y);
  }
  return out;
}
// What blocks you at the foot of each thing the layout draws itself (w x h px, its bottom edge at the prop's y).
export const YARD_BODIES = { crates: [22, 8], trolley: [24, 7], sacks: [24, 8], drums: [20, 8], toolbox: [14, 6], hut: [34, 14], scarecrow: [5, 4], semaphore: [6, 5] };
