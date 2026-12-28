// Decomposition Docks' map, pure (no Phaser) so tests and the World Map can read it: a harbour town's cove, south of
// the city. You come in high, on the harbour road: grass, the tram line and a brick promenade that follows the top of the
// sea wall, with a railed lookout pushed out over the quay. The grand stairs (and a smaller flight in the west)
// lead down to the working quay, which steps round the water in straight runs and square bays: the Harbour Master's office in the west, the fish market
// and the warehouses under the wall in the east, the crane on its apron over the ship's berth. Three piers go out from
// it: the long one the ship lies at, one that bends into the cove, and the water taxi's in the east. By the office a
// slipway drops to a beach and a boatyard, and from the beach a stone breakwater curls round the cove, with a lighthouse on its
// seaward side and an open head to look out from.
// Ways out: the path north (columns 19-21) to the city, the path east (rows 12-14) to Harbor Park; the tram's rails
// cross the north and east edges in fenced cuttings (world/edges.js, world/docksline.js). Grids: world/terrain.js.
// Drawn by scenes/zone-docks.js with scenes/side-ground.js and scenes/art-docks.js.
import { buildTerrain, T } from './terrain.js';
import { hash2 } from './util.js';

export const ZW = 40, ZH = 28;
const LEGEND = {
  ',': { ground: 'grass_dark', kind: 'block', style: 'woods' },
  '.': { ground: 'grass', kind: 'walk' },
  '"': { ground: 'grass_flowers', kind: 'walk' },
  '-': { ground: 'path', kind: 'walk' },
  'R': { ground: 'plaza', kind: 'walk', style: 'rails' },         // the tram's rails on setts
  'F': { ground: 'plaza', kind: 'block', style: 'cutting' },      // the fenced cuttings at the edges: tram only
  'c': { ground: 'sidewalk', kind: 'walk', style: 'promenade' },
  'q': { ground: 'plaza', kind: 'walk', style: 'quay' },
  '#': { ground: 'plaza_trim', kind: 'face', style: 'seawall' },  // the wall below the promenade
  'H': { ground: 'plaza_trim', kind: 'face', style: 'quaywall' }, // the quay's own wall, down to the water or the beach
  'S': { ground: 'sidewalk', kind: 'stairs', style: 'stone' },
  'r': { ground: 'path', kind: 'ramp', style: 'slip' },           // the slipway
  's': { ground: 'path', kind: 'walk', style: 'sand' },
  'm': { ground: 'plaza_trim', kind: 'walk', style: 'breakwater' },
  'P': { ground: 'floor_wood', kind: 'bridge', style: 'pier' },
  'w': { ground: 'water', kind: 'water', style: 'sea' },
};
const MAT = [
  ',,,,,,,,,,,,,,,,,,,---F,,,,,,,,,,,,,,,,,', // 0
  ',,,.......,,,......---F........,,,....,,', // 1
  ',,,......".........---RRRRRRRRRRRRRRRRFF', // 2
  ',,,..".............---.........".......,', // 3
  ',,.......".........---...."..".........,', // 4
  ',,cccccccc...."...-----.cccccccccccc..,,', // 5
  ',,cccccccccccccccccccccccccccccccccccc,,', // 6
  ',,ccccc####cccccccccccccc#######cccccc,,', // 7
  ',,#SS##qqqq#ccccc#SSSS###qqqqqqq######,,', // 8
  ',,.qqqqqqqqqcccccqSSSSqqqqqqqqqqqqqq..,,', // 9
  ',,.qqqqqqqqq#####qqqqqqqqqqqqqqqqqqq..,,', // 10
  ',,.qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq.,,', // 11
  ',,.qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq--', // 12
  ',,.qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq--', // 13
  ',,qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq--', // 14
  ',,qqqqqqqqHHHPPHHHqqqqqqqqqqqqqqqqqq..,,', // 15
  ',,qqqqqqqqwwwPPwwwHHPPHHHHHqqqqqqqqq..,,', // 16
  ',,HHHrrrrHwwwPPwwwwwPPwwwwwqqqqqqHHHPP,,', // 17
  ',,sssrrrrsswwPPPPPwwPPwwwwwHHHHHHwwwPPww', // 18
  ',,ssssssssswwPPPPPwwPPwwwwwwwwwwwwwwPPww', // 19
  ',,sssssssswwwwwwwwwwPPwwwwwwwwwwwwwwPPww', // 20
  ',,ssssssswwwwwwwwwwwPPwwwwwwwwwwwwwwwwww', // 21
  ',,sssssswwwwwwmmwwwwPPwwwwwwwwwwwwwwwwww', // 22
  ',,sssmmmwwwwwmmmmwwwPPwwwwwwwwwwwwwwwwww', // 23
  ',,,mmmmmmmmmmmmmmwwwPPwwwwwwwwwwwwwwwwww', // 24
  ',,,wwmmmmmmmmmmmwwwwPPwwwwwwwwwwwwwwwwww', // 25
  ',,wwwwwwmmmmmmwwwwwwwwwwwwwwwwwwwwwwwwww', // 26
  ',wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww', // 27
];
const LVL = [
  '2222222222222222222222222222222222222222', // 0
  '2222222222222222222222222222222222222222', // 1
  '2222222222222222222222222222222222222222', // 2
  '2222222222222222222222222222222222222222', // 3
  '2222222222222222222222222222222222222222', // 4
  '2222222222222222222222222222222222222222', // 5
  '2222222222222222222222222222222222222222', // 6
  '2222222111122222222222222111111122222222', // 7
  '111ss1111111222221ssss111111111111111111', // 8
  '111111111111222221ssss111111111111111111', // 9
  '1111111111111111111111111111111111111111', // 10
  '1111111111111111111111111111111111111111', // 11
  '1111111111111111111111111111111111111111', // 12
  '1111111111111111111111111111111111111111', // 13
  '1111111111111111111111111111111111111111', // 14
  '1111111111000110001111111111111111111111', // 15
  '1111111111000110000011000001111111111111', // 16
  '11000rrrr0000110000011000001111110001111', // 17
  '00000rrrr0000111110011000000000000001100', // 18
  '0000000000000111110011000000000000001100', // 19
  '0000000000000000000011000000000000001100', // 20
  '0000000000000000000011000000000000000000', // 21
  '0000000000000000000011000000000000000000', // 22
  '0000000000000000000011000000000000000000', // 23
  '0000000000000000000011000000000000000000', // 24
  '0000000000000000000011000000000000000000', // 25
  '0000000000000000000000000000000000000000', // 26
  '0000000000000000000000000000000000000000', // 27
];
export const DOCKS_GRID = { mat: MAT, lvl: LVL, legend: LEGEND };
export const DOCKS_TERRAIN = buildTerrain(DOCKS_GRID);

export const PATH = { x0: 19, x1: 21, y1: 5 };          // the path down from the north edge to the promenade
export const QUAY = { x0: 2, x1: 37, y0: 9, y1: 17 };   // the working quay's box (it steps in and out inside it); docksview.js frames it
export const HARBOR_PARK = { x0: 38, y0: 12, y1: 14 };  // the opening in the east edge, onto Harbor Park's boardwalk
export const PIERS = [{ id: 'long', x0: 20, x1: 21, y0: 16, y1: 25 }, { id: 'bent', x0: 13, x1: 14, y0: 15, y1: 19 }, { id: 'bend', x0: 15, x1: 17, y0: 18, y1: 19 }, { id: 'taxi', x0: 36, x1: 37, y0: 17, y1: 20 }];
export const STAIRS = [{ x0: 18, x1: 21, y0: 8, y1: 9 }, { x0: 3, x1: 4, y0: 8, y1: 8 }];
export const SLIP = { x0: 5, x1: 8, y0: 17, y1: 18 };
// buildings and landmarks: cx and bottom in px, w and h the picture's size in world px
export const OFFICE = { left: 7 * T + 8 - 35, cx: 7 * T + 8, bottom: 14 * T, w: 107, h: 109 }; // one of the 3D buildings (world/bld3d.js); cx is its door
export const MARKET = { cx: 27 * T, bottom: 11 * T + 6, w: 116, h: 78 };
export const WAREHOUSE = { cx: 34 * T, bottom: 11 * T + 6, w: 100, h: 92 };
export const LIGHTHOUSE = { cx: 11 * T + 8, bottom: 26 * T - 2, w: 44, h: 104 };
export const CRANE = { x: 31 * T, bottom: 17 * T + 13, w: 60, h: 132 };
export const SHIP = { left: 22 * T + 6, bottom: 25 * T - 2, w: 214, h: 126 };
export const HAND = { x: 22 * T + 12, y: 15 * T + 2 };  // Marlo, at the root of the long pier
export const YARD = { tx: 25, ty: 14, x: 25 * T + 8, y: 14 * T + 15 };  // the cutting yard: a crate too big to sail, on trestles by the berth
export const BERTH = { x: 23 * T + 11, y: 17 * T + 2 };  // the board that says who the ship loads for, on the quay's wall (its foot)
export const LOOKOUT = { x: 14, y: 9 };
// what stands on the beach and the breakwater (sand and stone, so not props): x, y in px, w the width that blocks
export const BEACH = [
  { name: 'boat_blue', x: 3 * T + 10, y: 20 * T + 8, w: 34 }, { name: 'boat_trestle', x: 7 * T + 2, y: 21 * T + 12, w: 38 },
  { name: 'nets', x: 3 * T + 2, y: 22 * T + 10, w: 22 }, { name: 'winch', x: 9 * T + 8, y: 18 * T + 12, w: 14 },
];

export function docksTile(x, y) { return DOCKS_TERRAIN.inside(x, y) ? DOCKS_TERRAIN.ground[y][x] : 'grass_dark'; }

// Props, one per tile, never two on the same tile or touching, never on a path, a pier, a wall, a stair or water
// (tests/world/docks.mjs and tests/world/sidemaps.test.mjs check). Names the props atlas doesn't have are drawn by
// scenes/art-docks.js.
export function docksProps() {
  const out = [], taken = new Set();
  const add = (name, tx, ty) => { out.push({ name, tx, ty, x: tx * T + 8, y: ty * T + 15 }); taken.add(`${tx},${ty}`); };
  // The quay is a place to walk: what stands on it keeps to four groups, each against a wall, a building or the water's
  // edge, and the ground between them stays clear. From the foot of the stairs you see straight down to the long pier,
  // west along the front to the office and east past the market to Harbor Park. Add to a group, not to the open ground
  // (tests/world/docksview.test.mjs keeps the lanes clear).
  // the harbour road: the city's sign, lamps down the path and along the promenade, benches and a flower bed
  add('signpost', 23, 4);
  [[17, 4], [5, 5], [25, 5], [34, 5]].forEach(([x, y]) => add('lamp', x, y));
  add('bench', 8, 6); add('bench', 32, 5); add('flower_bed', 28, 4); add('bike_rack', 22, 6);
  // the lookout: a telescope at the rail, the signal mast that flies a flag for every level you've cleared, a bench
  add('telescope', LOOKOUT.x, LOOKOUT.y); add('signalmast', 12, 8); add('bench', 15, 7);
  // trees and bushes on the green
  [[4, 3, 'tree_round'], [7, 4, 'tree_pine'], [11, 3, 'tree_round'], [15, 3, 'tree_pine'], [26, 3, 'tree_round'], [30, 3, 'tree_pine'], [36, 4, 'tree_round'], [9, 2, 'bush'], [33, 3, 'bush']].forEach(([x, y, n]) => add(n, x, y));
  // green corners at both ends of the quay
  add('tree_round', 2, 10); add('bush', 2, 12); add('tree_round', 37, 9);
  // 1. under the lookout, against its wall: the job board
  add('jobboard', 16, 11);
  // 2. the slipway's corner: pots, the old anchor, a lamp
  add('lamp', 3, 14); add('crabpots', 2, 16); add('anchor', 4, 16);
  // 3. the berth, by the long pier: Marlo (HAND) and the cutting yard, with its own lamp (the ship's sign hangs on the wall below: BERTH)
  add('cutyard', YARD.tx, YARD.ty);
  // 4. the crane with its cargo; the market's fish boxes and the warehouse's sacks lie against their own buildings
  add('cargo', 28, 15); add('fishcrates', 23, 11); add('cargo2', 36, 11);
  // the water's edge: a bollard by each pier, a lamp at the bent pier's root and one by the way to Harbor Park
  add('lamp', 12, 14); add('lamp', 34, 15); add('parksign', 36, 15); add('bollard', 17, 14); add('bollard', 9, 16);
  // the woods: a tree on every other woods tile, clear of everything else
  for (let y = 0; y < ZH; y++) for (let x = 0; x < ZW; x++) {
    if (DOCKS_TERRAIN.code[y][x] !== ',' || (x + y) % 2 || hash2(x, y) % 6 === 0 || (x > 36 && y > 14 && y < 17)) continue;   // the park sign stays clear
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (taken.has(`${x + dx},${y + dy}`)) near = true;
    if (!near) add(hash2(x, y) % 2 ? 'tree_pine' : 'tree_round', x, y);
  }
  return out;
}
// What blocks you at the foot of each thing the layout draws itself (w x h px, its bottom edge at the prop's y).
export const BODIES = { bollard: [8, 5], cargo: [28, 10], cargo2: [30, 9], jobboard: [30, 5], cutyard: [58, 9], barrels: [20, 8], crabpots: [18, 8], fishcrates: [22, 8], handcart: [20, 7], anchor: [16, 6], telescope: [6, 5], signalmast: [8, 6], parksign: [4, 4] };
// Every building's and landmark's ground base, in px: what the scene blocks and the map test walks round.
export function docksSolids() {
  const base = (b, inset, depth) => ({ x: Math.round(b.cx - b.w / 2 + inset), y: b.bottom - depth, w: b.w - 2 * inset, h: depth });
  return {
    market: base(MARKET, 4, 24), warehouse: base(WAREHOUSE, 4, 26), lighthouse: base(LIGHTHOUSE, 8, 18),
    craneL: { x: CRANE.x - 30, y: CRANE.bottom - 7, w: 14, h: 7 }, craneR: { x: CRANE.x + 16, y: CRANE.bottom - 7, w: 14, h: 7 },
    hand: { x: HAND.x - 5, y: HAND.y - 5, w: 10, h: 5 },
    ...Object.fromEntries(BEACH.map(b => [b.name, { x: b.x - b.w / 2, y: b.y - 8, w: b.w, h: 8 }])),
  };
}
