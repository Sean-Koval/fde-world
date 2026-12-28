// Harbor Park, designed in code: a waterfront business park past the Decomposition Docks, reached by tram from the
// city's loop (the Harbor Park line, from Harbor Junction) or on foot along the quay. 64 x 50 tiles of 16 px. No grid of blocks here: a central
// green ringed by a tram loop, five small campuses round it, and a boardwalk that follows the shore.
//
//   +---------------------------------------------------------------+
//   | Campus Commons  [col] [sch]   hilltop lawn   Telecom Hill [dish] [mast] |   buildings face the north walk
//   |================= north walk (rows 14-15) =====================|
//   | pond garden      ||  .-- tram loop --.  ||   (lawn)           |
//   |   (o) paths      ||  |  the green    |  ||  Power & Grid [sub] [solar]   (front walk rows 28-29)
//   |                  ||  '--[stop]-------'  ||                    |
// ==tram line (row 29) west to the Docks and the city==             |
//   |                  ===== south walk (rows 30-31) ====           |   (a turbine on the point)
//   | Freight Yard [frt] yard [cus] || Retail Row [gear] [cat] ||    |   buildings face the boardwalk
//   |~~~~~~~~ boardwalk (curves south toward the east point) ~~~~~~~~~|
//   |~~~~~~~~~~~ the harbour, boats, a pier with a light at its end ~~~~~~~|
//   +---------------------------------------------------------------+
//   The boardwalk runs out of the west edge (rows 39-41) to the Docks' quay (its rows 12-14).
//
// Which companies stand here is data: any company whose vertical has no slot in the city (citymap.js) is placed in
// the park, in the district for its vertical (PARK_DISTRICTS below). Adding a vertical later is one more district
// row with its slots. tests/world/park.test.mjs checks the walks, doors, connections and props.
// Pure: no Phaser, so the tests can build it.
import { dressLawns } from './streetset.js';
import { hash2 } from './util.js';
import { railEnds } from './edges.js';
import { hamletLots } from './hamlet.js';
import { dressDistricts, shrubOf } from './park-districts.js';
import { CITY_VERTICALS, PROP_META, BUILDING_META, FOLIAGE, propBoxes, lotBoxes, blockedTiles, overlaps, isPedTile, districtSignBox } from './citymap.js';

export const PW = 64, PH = 50, T = 16;
// The opening in the west edge where the boardwalk meets the Docks' quay, and the Docks' rows it lines up with.
export const WEST_GATE = { y0: 39, y1: 41 };
export const DOCKS_GATE = { y0: 12, y1: 14 }; // zone-docks.js HARBOR_PARK
export const gateToDocksY = (py) => py + (DOCKS_GATE.y0 - WEST_GATE.y0) * T;
export const docksToGateY = (dy) => dy + (WEST_GATE.y0 - DOCKS_GATE.y0) * T;

// The park's buildings (3D models, tools/art/vol/m_park_*.py). Sizes and doors in the same form as citymap's BUILDING_META.
export const PARK_BUILDING_META = {
  park_gear: { w: 112, h: 104, fp: [0, 10, 112, 92], door: [56, 104, 20, 28] },
  park_catalog: { w: 112, h: 100, fp: [0, 10, 112, 88], door: [56, 100, 22, 28] },
  park_freight: { w: 112, h: 96, fp: [0, 10, 112, 84], door: [84, 96, 16, 24] },
  park_customs: { w: 112, h: 104, fp: [0, 10, 112, 92], door: [56, 104, 20, 26] },
  park_substation: { w: 112, h: 108, fp: [0, 10, 112, 96], door: [80, 108, 18, 26] },
  park_solar: { w: 112, h: 104, fp: [0, 10, 112, 92], door: [56, 104, 20, 26] },
  park_dish: { w: 112, h: 112, fp: [0, 18, 112, 92], door: [56, 112, 20, 26] },
  park_mast: { w: 96, h: 176, fp: [0, 74, 96, 100], door: [48, 176, 20, 26] },
  park_college: { w: 128, h: 136, fp: [0, 26, 128, 108], door: [64, 136, 24, 30] },
  park_school: { w: 112, h: 128, fp: [0, 26, 112, 100], door: [56, 128, 20, 28] },
};
for (const [k, m] of Object.entries(PARK_BUILDING_META)) if (!BUILDING_META[k]) BUILDING_META[k] = m; // (a 3D building of the same name brings its own numbers)

// Park props of the shared atlas. a = anchor, c = the base box that stands on the ground (as in PROP_META).
export const PARK_PROP_META = {
  truck_v: { w: 26, h: 50, a: [0.5, 0.96], c: [2, 4, 22, 44] },
  truck_h: { w: 52, h: 30, a: [0.5, 0.93], c: [2, 14, 48, 14] },
  turbine: { w: 40, h: 132, a: [0.5, 0.97], c: [14, 120, 12, 10] },
  pallets: { w: 22, h: 16, a: [0.5, 0.94], c: [1, 6, 20, 9] },
};
// what stands at the end of the pier (drawn in pier-art.js, brought to life in pier.js)
export const PIER_PROP_META = {
  pier_light: { w: 32, h: 92, a: [0.5, 0.96], c: [7, 78, 19, 10] },
  pier_scope: { w: 14, h: 24, a: [0.5, 0.92], c: [4, 18, 6, 4] },
};
Object.assign(PROP_META, PARK_PROP_META, PIER_PROP_META);

// Districts: one per vertical, two slots each. A slot is [the building's centre column, its bottom row, its style,
// how many tiles it is set back from its walk: so a row of them never stands level].
// Slots fill in tier order (then id), like the city's.
export const PARK_DISTRICTS = [
  { name: 'Campus Commons', vertical: 'education', color: '#e8a0d8', x: 7, y: 16, slots: [[6.5, 13, 'park_college'], [15.5, 13, 'park_school', 1]] },
  { name: 'Telecom Hill', vertical: 'telecom', color: '#5fb8e8', x: 50, y: 16, slots: [[49, 13, 'park_dish'], [57.5, 13, 'park_mast', 1]] },
  { name: 'Power & Grid', vertical: 'energy', color: '#a6d65a', x: 47, y: 30, slots: [[49.5, 27, 'park_substation'], [57.5, 27, 'park_solar', 1]] },
  { name: 'Retail Row', vertical: 'retail', color: '#ef7fa0', x: 33, y: 32, slots: [[28, 38, 'park_gear', 1], [38.2, 38, 'park_catalog']] },
  { name: 'Freight Yard', vertical: 'logistics', color: '#e0a33a', x: 12, y: 31, slots: [[6, 38, 'park_freight'], [18, 38, 'park_customs', 1]] },
];
export const PARK_VERTICALS = PARK_DISTRICTS.map(d => d.vertical);

// which walk each company stands on, by the row its front is on
const FRONT = { 13: ['north', 14], 27: ['power', 28], 38: ['shore', 39] };

// The shore: the first water row in column x. The quay is dead straight, planks and railing too (bent, they looked like a
// stretched picture); it steps, in whole tiles, out into two lookout decks and south round the point in the east, where
// the land widens under the wind turbine. SHORE: [from this column on, how many tiles further south].
export const SHORE = [[0, 0], [8, 1], [15, 0], [32, 1], [41, 0], [47, 1], [57, 2]];
const LANDWARD = [[0, 0], [47, 1], [57, 2]];   // the boardwalk's other side: on a lookout deck it is a row deeper
const step = (list, x) => { let n = 0; for (const [from, by] of list) if (x >= from) n = by; return n; };
export const shoreRow = (x) => 42 + step(SHORE, x);
export const boardwalkTop = (x) => 39 + step(LANDWARD, x);

// The harbour's boats (harbour.js draws them): where each one's hull sits, so tests can check that every boat floats.
// x is the hull's middle, y its waterline (the image's bottom edge), w/hull its hull width and height in px.
// run: [from, to] for a boat under way, the xs its middle goes between: a loop (the way it faces, and round again from the
// other side) or, with back, there and back. tie: ropes to the quay, each [from the hull's middle, up from the water, x, y].
export function harbourBoats(park) {
  const d = park.pierHead, L = d.x0 * T, R = (d.x1 + 1) * T, y0 = d.y0 * T;
  return [
    // tied up at the pier's end: the workboat outside, a motorboat across from it, a skiff in the corner behind
    { kind: 'trawler', art: 'boat_trawler', x: L - 35, y: y0 + 32, w: 54, hull: 12, tie: [[25, 11, L + 2, y0 + 20]] },
    { kind: 'motor', art: 'boat_motor', flip: true, x: R + 25, y: y0 + 30, w: 36, hull: 8, tie: [[-14, 8, R - 2, y0 + 20]] },
    { kind: 'dinghy', art: 'boat_dinghy', x: 44 * T, y: (shoreRow(44) + 1) * T + 6, w: 28, hull: 7, tie: [[13, 7, 45 * T + 11, shoreRow(45) * T]] },
    { kind: 'skiff', art: 'boat_skiff', x: L + 10, y: y0 - 12, w: 26, hull: 7, tie: [[12, 7, d.sx0 * T + 2, y0 - 14]] },
    { kind: 'row', art: 'boat_row', x: 24 * T, y: (shoreRow(24) + 1) * T + 8, w: 32, hull: 8, tie: [[13, 7, 25 * T + 11, shoreRow(24) * T]] },
    // under way: one sail far out, clear of the pier's end; one that tacks to and fro inside; somebody rowing
    { kind: 'cruiser', art: 'boat_sail', x: 18 * T, y: 48 * T + 15, w: 38, hull: 9, run: [-40, park.W * T + 40], speed: 9 },
    { kind: 'tacker', art: 'boat_sail', x: 36 * T, y: 47 * T + 6, w: 38, hull: 9, run: [3 * T, L - 100], back: true, speed: 7, flip: true },
    { kind: 'rower', art: 'boat_rower_0', art2: 'boat_rower_1', x: 30 * T, y: 45 * T + 6, w: 32, hull: 8, run: [5 * T, L - 110], back: true, speed: 6, flip: true },
    { kind: 'buoy', art: 'buoy', x: 11 * T + 8, y: (shoreRow(11) + 3) * T, w: 8, hull: 5 },
    { kind: 'buoy', art: 'buoy', x: 40 * T + 8, y: (shoreRow(40) + 3) * T, w: 8, hull: 5 },
    // the channel past the pier: red to one side of it, green to the other
    { kind: 'buoy', art: 'buoy', x: L - 58, y: 49 * T + 12, w: 8, hull: 5 }, { kind: 'buoy', art: 'buoy_green', x: R + 50, y: 49 * T + 12, w: 8, hull: 5 },
  ];
}

// The green and its tram loop
export const GREEN = { x0: 22, x1: 41, y0: 16, y1: 29 };   // the rails run round its edge
const STOP = { from: 25, to: 34, row: GREEN.y1 - 1, shelter: 27 }; // the platform, just inside the south rails
const POND = { x0: 6, x1: 12, y0: 20, y1: 24 };
const MARINA = { x0: 52, x1: 53 };                          // a pier south from the boardwalk
// and the deck it opens into: a light, a telescope, a seat with the whole harbour in front of it. gap: the px along its
// front edge with no railing, where a line can be cast or a boat come alongside.
export const PIER_HEAD = { x0: 50, x1: 55, y0: 45, y1: 47, sx0: MARINA.x0, sx1: MARINA.x1, gap: [51 * T, 53 * T] };
const TRUCK_YARD = { x0: 10, x1: 13, y0: 33, y1: 38 };      // paved bay between the two warehouses

export function buildPark(companies) {
  const W = PW, H = PH;
  const g = Array.from({ length: H }, () => Array(W).fill('grass'));
  const set = (x, y, n) => { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = n; };
  const fill = (x0, y0, x1, y1, n) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, n); };

  // ---------------- lots
  const lots = [];
  const byVertical = {};
  for (const c of companies) (byVertical[c.vertical] = byVertical[c.vertical] || []).push(c);
  for (const d of PARK_DISTRICTS) {
    const list = (byVertical[d.vertical] || []).slice().sort((a, b) => a.tier - b.tier || a.id.localeCompare(b.id));
    list.forEach((co, i) => {
      const s = d.slots[i]; if (!s) { console.warn('[park] no slot for', co.id); return; }
      const [cx, row, style, back = 0] = s;
      lots.push({ kind: 'company', company: co, id: co.id, style, variant: 'a', cx: Math.round(cx * T), bottom: (row + 1) * T, district: d.name, street: FRONT[row][0], at: FRONT[row][1], back });
    });
  }
  for (const c of companies) if (!PARK_VERTICALS.includes(c.vertical) && !CITY_VERTICALS.includes(c.vertical)) console.warn('[park] no district for', c.id, c.vertical);

  // each company stands on its walk's edge or some tiles back from it; what is left in front of it is paved (below)
  const front = (b) => [Math.floor(b.footprint.x / T), Math.floor((b.footprint.x + b.footprint.w - 1) / T)];
  for (const lot of lots) {
    lot.bottom -= lot.back * T;
  }

  lots.push(...hamletLots(T)); // homes and shops on the hill, by the pond and at the point

  // ---------------- ground: lawn with soft patches of thicker grass (as in the city), a dark border
  const noise = (x, y) => {
    const sx = 5, sy = 4, cx = Math.floor(x / sx), cy = Math.floor(y / sy), fx = (x % sx) / sx, fy = (y % sy) / sy;
    const v = (a, b) => (hash2(a + 211, b + 37) % 1000) / 1000;
    const s = (t) => t * t * (3 - 2 * t);
    const top = v(cx, cy) + (v(cx + 1, cy) - v(cx, cy)) * s(fx), bot = v(cx, cy + 1) + (v(cx + 1, cy + 1) - v(cx, cy + 1)) * s(fx);
    return top + (bot - top) * s(fy);
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const lush = noise(x, y) > 0.6, h = hash2(x, y + 900);
    g[y][x] = lush ? (h % 6 === 0 ? 'grass_flowers' : 'grass_lush') : (h % 14 === 0 ? 'grass_flowers' : 'grass');
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x < 2 || y < 2 || x > W - 3) g[y][x] = 'grass_dark';
  // the harbour and the boardwalk along it
  for (let x = 0; x < W; x++) {
    const s = shoreRow(x);
    for (let y = s; y < H; y++) set(x, y, 'water');
    if (x <= W - 3) for (let y = boardwalkTop(x); y < s; y++) set(x, y, 'floor_wood');
  }
  // the marina pier
  fill(MARINA.x0, shoreRow(MARINA.x0), MARINA.x1, H - 3, 'floor_wood');
  fill(PIER_HEAD.x0, PIER_HEAD.y0, PIER_HEAD.x1, PIER_HEAD.y1, 'floor_wood');

  // ---------------- walks (paved, kept clear: nothing ever stands on them)
  const lanes = new Set();
  const lane = (x0, y0, x1, y1) => { fill(x0, y0, x1, y1, 'sidewalk'); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) lanes.add(y * W + x); };
  lane(2, 14, W - 3, 15);                       // the north walk, under Campus Commons and Telecom Hill
  lane(GREEN.x0 - 2, 14, GREEN.x0 - 1, 31);     // round the green: west
  lane(GREEN.x1 + 1, 14, GREEN.x1 + 2, 31);     // east
  lane(GREEN.x0 - 2, 30, GREEN.x1 + 2, 31);     // south
  lane(GREEN.x1 + 3, 28, W - 3, 29);   // in front of Power & Grid
  lane(22, 32, 23, boardwalkTop(22) - 1);       // down to the boardwalk between the Freight Yard and Retail Row
  lane(44, 30, 45, boardwalkTop(44) - 1); // and east of Retail Row
  // a company's forecourt: from its front down to the walk
  for (const lot of lots) {
    if (!lot.street) continue; const b = lotBoxes(lot), [x0, x1] = front(b);
    for (let x = x0; x <= x1; x++) for (let y = Math.floor(lot.bottom / T); y < lot.at; y++) if (g[y][x].startsWith('grass')) set(x, y, 'sidewalk');
  }
  // the boardwalk's two landward rows are a walking lane too (the row by the railing takes lamps and benches)
  for (let x = 0; x <= W - 3; x++) for (const y of [boardwalkTop(x), boardwalkTop(x) + 1]) lanes.add(y * W + x);
  for (let y = shoreRow(MARINA.x0); y <= H - 3; y++) for (let x = MARINA.x0; x <= MARINA.x1; x++) lanes.add(y * W + x);
  for (let x = PIER_HEAD.x0; x < PIER_HEAD.x1; x++) lanes.add(PIER_HEAD.y1 * W + x); // along the deck's front, all but the telescope's corner

  // the green: lawn inside a ring of rails; gravel paths from the middle to each side; a paved round in the middle
  const rails = [];
  for (let x = GREEN.x0; x <= GREEN.x1; x++) rails.push([x, GREEN.y0], [x, GREEN.y1]);
  for (let y = GREEN.y0 + 1; y < GREEN.y1; y++) rails.push([GREEN.x0, y], [GREEN.x1, y]);
  // The Harbor Park line: from the loop's south-west corner the rails run straight on west, past the pond garden and
  // off the west edge toward the Docks and the city (whose end of the line is citymap.js's branch), so the park's
  // loop and the city's are one network.
  const branchRails = [];
  for (let x = GREEN.x0 - 1; x >= 0; x--) branchRails.push([x, GREEN.y1]);
  rails.push(...branchRails);
  const railSet = new Set(rails.map(([x, y]) => y * W + x));
  for (const [x, y] of rails) set(x, y, 'plaza');
  const mx = 31, my = 22; // the green's middle: a paved round from (29,20) to (34,25)
  for (let y = GREEN.y0 + 1; y < GREEN.y1; y++) for (let x = GREEN.x0 + 1; x < GREEN.x1; x++) set(x, y, hash2(x, y) % 9 === 0 ? 'grass_flowers' : 'grass_lush');
  for (let x = GREEN.x0 + 1; x < GREEN.x1; x++) for (const y of [my, my + 1]) set(x, y, 'path');
  for (let y = GREEN.y0 + 1; y < GREEN.y1; y++) for (const x of [mx, mx + 1]) set(x, y, 'path');
  fill(mx - 2, my - 2, mx + 3, my + 3, 'plaza');
  for (let x = mx - 2; x <= mx + 3; x++) { set(x, my - 2, 'plaza_trim'); set(x, my + 3, 'plaza_trim'); }
  for (let y = my - 2; y <= my + 3; y++) { set(mx - 2, y, 'plaza_trim'); set(mx + 3, y, 'plaza_trim'); }
  for (const x of [mx, mx + 1]) { set(x, my - 2, 'plaza'); set(x, my + 3, 'plaza'); }
  for (const y of [my, my + 1]) { set(mx - 2, y, 'plaza'); set(mx + 3, y, 'plaza'); }
  // the tram platform, just inside the south rails; the paths cross the rails to the walks outside
  fill(STOP.from, STOP.row, STOP.to, STOP.row, 'plaza');
  // the pond garden, west of the green: a pond with a gravel walk round it, joined to the north walk and the green
  fill(POND.x0, POND.y0, POND.x1, POND.y1, 'water');
  for (let x = POND.x0 - 1; x <= POND.x1 + 1; x++) { set(x, POND.y0 - 1, 'path'); set(x, POND.y1 + 1, 'path'); }
  for (let y = POND.y0 - 1; y <= POND.y1 + 1; y++) { set(POND.x0 - 1, y, 'path'); set(POND.x1 + 1, y, 'path'); }
  // (an oval, not a box: the corners of the pond are bank, the corners of the walk are lawn)
  for (const [x, y] of [[POND.x0, POND.y0], [POND.x1, POND.y0], [POND.x0, POND.y1], [POND.x1, POND.y1]]) set(x, y, 'path');
  for (const [x, y] of [[POND.x0 - 1, POND.y0 - 1], [POND.x1 + 1, POND.y0 - 1], [POND.x0 - 1, POND.y1 + 1], [POND.x1 + 1, POND.y1 + 1]]) set(x, y, 'grass_lush');
  for (let y = 16; y < POND.y0 - 1; y++) set(POND.x0 + 3, y, 'path');                  // up to the north walk
  for (let x = POND.x1 + 2; x < GREEN.x0 - 2; x++) set(x, my, 'path');                  // east to the green's walk
  for (let y = POND.y1 + 2; y < TRUCK_YARD.y0; y++) set(TRUCK_YARD.x0 + 1, y, 'path');  // south to the truck yard
  // the Freight Yard's truck bay between the warehouses, open to the boardwalk
  for (let x = TRUCK_YARD.x0; x <= TRUCK_YARD.x1; x++) fill(x, TRUCK_YARD.y0, x, boardwalkTop(x) - 1, 'plaza');
  // the hilltop lawn between the north campuses: a gravel walk up to a lookout
  // the point: a gravel walk from the lane's corner past the bench and down to the boardwalk, so the bench has a way
  // to it and the lawn a short cut to the water (docs/CITY_DESIGN.md, "Every path goes somewhere")
  for (let x = 46; x <= 50; x++) set(x, 38, 'path');
  for (let y = 39; y <= 41; y++) if (!g[y][50].startsWith('floor')) set(50, y, 'path');
  for (let y = 6; y < 14; y++) set(31, y, 'path'), set(32, y, 'path');
  fill(29, 5, 34, 6, 'path');
  for (let x = 25; x <= 37; x++) set(x, 7, 'path');   // past the two front gardens on top

  // the line's bed of setts, laid again over the gravel walks it crosses
  for (const [x, y] of branchRails) if (!lanes.has(y * W + x)) set(x, y, 'plaza');

  // sidewalk edges against grass and water (same tiles the city uses)
  const soft = (x, y) => { const n = g[y]?.[x]; return !n || n.startsWith('grass') || n.startsWith('water') || n === 'hedge'; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (g[y][x] !== 'sidewalk') continue;
    const n = soft(x, y - 1), s = soft(x, y + 1), e = soft(x + 1, y), w = soft(x - 1, y);
    let t = 'sidewalk';
    if (n && e) t = 'sidewalk_corner_ne'; else if (n && w) t = 'sidewalk_corner_nw'; else if (s && e) t = 'sidewalk_corner_se'; else if (s && w) t = 'sidewalk_corner_sw';
    else if (n) t = 'sidewalk_edge_n'; else if (s) t = 'sidewalk_edge_s'; else if (e) t = 'sidewalk_edge_e'; else if (w) t = 'sidewalk_edge_w';
    g[y][x] = t;
  }
  // pond coping (the harbour's open water keeps plain water)
  for (let y = POND.y0; y <= POND.y1; y++) for (let x = POND.x0; x <= POND.x1; x++) {
    if (g[y][x] !== 'water') continue;
    const dry = (a, b) => !g[b]?.[a]?.startsWith('water');
    const sides = [dry(x, y - 1) && 'n', dry(x, y + 1) && 's', dry(x + 1, y) && 'e', dry(x - 1, y) && 'w'].filter(Boolean).join('');
    if (sides) g[y][x] = 'water_' + sides;
  }

  // ---------------- tram: one loop round the green, one stop
  const c = (x, y) => [x * T + 8, y * T + 8];
  const stopMid = (STOP.from + STOP.to) / 2;
  const tramStops = [{
    id: 'park', name: 'Harbor Park', axis: 'h',
    x: Math.round(stopMid), y: STOP.row,
    platform: { x0: STOP.from, x1: STOP.to, y0: STOP.row, y1: STOP.row },
    shelter: { x: STOP.shelter * T + 8, y: STOP.row * T + 14 },
    rail: { x: Math.round(stopMid * T + 8), y: GREEN.y1 * T + 8 },
    side: 1,
  }];
  const branch = { rails: branchRails, junction: c(GREEN.x0, GREEN.y1), edge: [-4 * T, GREEN.y1 * T + 8], to: 'city', dir: 'west' };
  // the last tiles before the west edge are the tram's own cutting, fenced off (world/edges.js)
  const tram = { rails, path: [c(GREEN.x0, GREEN.y0), c(GREEN.x1, GREEN.y0), c(GREEN.x1, GREEN.y1), c(GREEN.x0, GREEN.y1)], stops: tramStops, branch, cut: railEnds('park', W, H).flatMap(e => e.tiles) };

  // ---------------- props
  const pl = makeParkPlacer(g, lots, W, H, PARK_DISTRICTS.map(districtSignBox));
  for (const i of lanes) pl.forbid(i);
  for (const i of railSet) pl.forbid(i);
  // the shelter takes three tiles and a bike rack the far end's three; the rest of the platform stays open
  for (let x = STOP.from; x <= STOP.to; x++) if (Math.abs(x - STOP.shelter) > 1 && x < STOP.to - 2) pl.forbid(STOP.row * W + x);
  const P = (name, tx, ty, extra = {}, nudges) => pl.place(name, tx * T + 8, ty * T + 13, nudges, extra);
  const at = (name, x, y, extra = {}, nudges) => pl.place(name, x, y, nudges, extra);

  // the tram stop: a shelter and a bench
  at('tram_stop', tramStops[0].shelter.x, tramStops[0].shelter.y, { stop: 'park' });
  // (the green is laid out from the statue: everything west of it has its twin the same distance east)
  // the green: the statue of the legendary field engineer in the middle, trees in the four lawns, benches facing the paths, lamps at the crossings
  at('statue', (mx + 1) * T, (my + 1) * T + 10);
  for (const [x, y] of [[24.6, 18.6], [38.4, 18.6], [23.8, 27.4], [39.2, 27.4], [27, 19], [36, 19]]) at('tree_round', x * T + 8, y * T + 12);
  // benches face the cross walk and the fountain: the north pair look south, the south pair look north
  for (const [x, y] of [[26, 21], [37, 21]]) P('bench', x, y);
  for (const [x, y] of [[25.4, 25], [37.6, 25]]) P('bench_n', x, y, {}, [[0, 0]]);
  // Two picnic tables on the south lawn, served from the cross walk.
  P('cafe_table', 27.6, 23.8, {}, [[0, 0]]); P('cafe_table', 35.4, 23.8, {}, [[0, 0]]);
  P('bin', 28, 21); P('bin', 35, 21);
  for (const [x, y] of [[29, 19], [34, 19], [29, 26.4], [34, 26.4]]) P('lamp', x, y, { lamp: true }, [[0, 0]]);
  at('flower_bed', 24 * T + 8, 22 * T + 4); at('flower_bed', 39 * T + 8, 22 * T + 4);
  // round the green, outside the walks: lamps along the lawn edge
  for (const x of [9, 14, 47, 53, 59]) P('lamp', x, 16, { lamp: true });
  for (const y of [18, 24]) { if (y > 20) P('lamp', GREEN.x0 - 3, y, { lamp: true }); P('lamp', GREEN.x1 + 3, y, { lamp: true }); }
  // the hilltop lawn: a lookout with benches, trees round it
  P('bench', 29, 4, {}, [[0, 0]]); P('bench', 34, 4, {}, [[0, 0]]);
  for (const [x, y] of [[21.2, 3.4], [29, 2.4], [34, 2.4], [41.8, 3.4], [21, 6.6], [42, 6.6]]) at(hash2(x, y) % 3 ? 'tree_round' : 'tree_pine', x * T + 8, y * T + 12);
  // the pond garden
  for (const [x, y] of [[3, 18], [3, 23], [17.4, 25], [14, 27], [3.6, 27], [7, 28]]) at(hash2(x, y) % 2 ? 'tree_round' : 'tree_pine', x * T + 8, y * T + 12);
  P('bench_e', 4, 21, {}, [[0, 0]]); P('bench_n', 9, 26.4); P('bin', 14, 19); // both look across the water; the class has the north side
  P('lamp', 14, 24, { lamp: true });
  // Telecom Hill and Power & Grid lawns, between the north walk and the substation
  for (const [x, y] of [[47.6, 19.6], [54, 19.4], [61, 19.6], [50.4, 21]]) at('tree_pine', x * T + 8, y * T + 12);
  P('bench_n', 58, 17); // facing the north walk and its passers-by
  // the point: the wind turbine, a ring of shrubs, a bench looking out to sea
  at('turbine', 56 * T + 8, 37 * T + 12, { turbine: true });
  for (const [x, y] of [[53, 33], [61, 33], [61, 39.4]]) at('tree_round', x * T + 8, y * T + 12);
  P('bush', 53.5, 37, {}, [[0, 0]]); P('bush', 58.5, 37, {}, [[0, 0]]);
  // the Freight Yard: trucks in the bay and on the apron, pallets by the loading doors
  at('truck_v', TRUCK_YARD.x0 * T + 16, 37 * T + 14, { truck: 'a' }, [[0, 0]]);
  at('truck_h', 6 * T, 31 * T + 6, { truck: 'b' }, [[0, 0], [8, 0], [-8, 0]]);
  for (const [x, y] of [[19, 32]]) at('tree_pine', x * T + 8, y * T + 12);
  // Retail Row: a coffee cart by the boardwalk
  at('coffee_cart', 33 * T + 4, 38 * T + 11);
  // bikes park at the tram stop, where people change to the tram (racks only ever serve a stop, a door or a gate)
  P('bike_rack', STOP.to - 1, STOP.row, {}, [[-4, 0], [-6, 0], [-4, 2]]);
  for (const [x, y] of [[26, 32.4], [41, 32.4]]) at('bush', x * T + 8, y * T + 12);
  // the end of the pier: the light on its east side, a seat facing out on the west, the telescope in the corner
  { const { x0, x1, y0, y1 } = PIER_HEAD, still = [[0, 0]];
    at('pier_light', (x1 - 1) * T + 14, y0 * T + 21, { pier: true }, still);
    at('bench', (x0 + 1) * T + 1, y0 * T + 30, {}, still);
    at('pier_scope', x1 * T + 9, y1 * T + 15, {}, still); }
  // the boardwalk: lamps and benches by the railing, bollards along the edge, a few posts on the marina pier
  const doorCols = lots.filter(l => l.street === 'shore').map(l => { const b = lotBoxes(l); return Math.floor((b.apron.x + b.apron.w / 2) / T); });
  const nearDoor = (x) => doorCols.some(d => Math.abs(d - x) <= 2);
  const nudge = [[0, 0], [8, 0], [-8, 0], [0, -4], [16, 0], [-16, 0], [24, 0], [-24, 0]];
  const pier = (x) => x >= MARINA.x0 - 1 && x <= MARINA.x1 + 1;
  for (let x0 = 4; x0 <= W - 4; x0 += 6) { // a lamp every twelve tiles, moved along a little where a door or the pier wants the railing clear
    const lamp = x0 % 12 === 4, x = lamp ? [0, 1, -1, 2, -2, 3, -3, 4].map((d) => x0 + d).find((c) => !nearDoor(c) && !pier(c)) : x0; if (x == null || (!lamp && (nearDoor(x) || pier(x)))) continue;
    P(lamp ? 'lamp' : 'bench', x, shoreRow(x) - 1, lamp ? { lamp: true } : {}, nudge);
  }
  for (let x = 7; x <= W - 4; x += 12) if (!nearDoor(x)) P('bin', x, shoreRow(x) - 1, {}, nudge);
  // border trees
  for (let x = 1; x < W - 1; x += 2) { const k = hash2(x, 3) % 3; at(k ? 'tree_round' : 'tree_pine', x * T + 8 + ((hash2(x, 1) % 5) - 2), 1 * T + 12, {}, [[0, 0]]); }
  for (let y = 3; y < H; y += 2) {
    if (y < boardwalkTop(1) - 1 && Math.abs(y - GREEN.y1) > 1) at(hash2(1, y) % 2 ? 'tree_round' : 'tree_pine', 1 * T, y * T + 14, {}, [[0, 0]]);
    if (y < boardwalkTop(W - 2) - 1) at(hash2(62, y) % 2 ? 'tree_round' : 'tree_pine', (W - 2) * T + 16, y * T + 14, {}, [[0, 0]]);
  }
  dressDistricts(pl); // what each district has of its own
  // foundation planting: a shrub at each front corner of a building where the lawn has room
  for (const lot of lots) {
    const b = lotBoxes(lot); if (!b) continue;
    const yb = b.footprint.y + b.footprint.h - 4;
    for (const x of [b.footprint.x - 10, b.footprint.x + b.footprint.w + 10]) {
      if (!g[Math.floor(yb / T)]?.[Math.floor(x / T)]?.startsWith('grass')) continue;
      pl.place(shrubOf(lot), x, yb, [[0, 0], [0, -8]], { district: lot.district }, true);
    }
  }

  dressLawns(pl, { ground: g, W, H, busy: lots.map(lotBoxes).filter(Boolean).map(b => b.sprite) }); // rocks, a log, a bird bath, picnics (world/streetset.js)

  // where the boardwalk runs off the map: west to the Docks
  const ends = [{ dir: 'west', zone: 'docks', x: 1.6, y: (WEST_GATE.y0 + WEST_GATE.y1) / 2 + 0.5, y0: WEST_GATE.y0, y1: WEST_GATE.y1 }];
  const districts = PARK_DISTRICTS.map(({ name, vertical, color, x, y }) => ({ name, vertical, color, x, y }));
  return { place: 'park', W, H, T, ground: g, lots, props: pl.props, dropped: pl.dropped, promenades: [], squares: [], walkways: [], tram, tramStops, ends, districts, lanes: [...lanes], green: GREEN, marina: MARINA, pierHead: PIER_HEAD };
}

// A small version of the city's placer: a prop goes where its base clears every building, door front, walk, rail
// and other prop, and its picture doesn't sit on another piece of furniture. A spot that clashes is nudged a little;
// if nothing nearby works the prop is dropped (listed in park.dropped, which the tests expect to be empty).
function makeParkPlacer(g, lots, W, H, signs = []) {
  const props = [], dropped = [], furniture = [], foliage = [];
  const forbidden = new Uint8Array(W * H);
  const solid = [], keepClear = [];
  for (const lot of lots) { const b = lotBoxes(lot); if (!b) continue; solid.push(b.footprint); keepClear.push(b.apron); }
  for (const s of signs) keepClear.push(s.sprite);
  const shrink = (r, k) => ({ x: r.x + k, y: r.y + k, w: r.w - 2 * k, h: r.h - 2 * k });
  const groundOk = (box) => {
    for (let y = Math.floor(box.y / T); y <= Math.floor((box.y + box.h - 1) / T); y++) for (let x = Math.floor(box.x / T); x <= Math.floor((box.x + box.w - 1) / T); x++) {
      const n = g[y]?.[x]; if (!n || n.startsWith('water') || n === 'path') return false;
    }
    return true;
  };
  function fits(name, x, y) {
    const b = propBoxes(name, x, y); if (!b) return null;
    if (!groundOk(b.base)) return (fits.why = 'ground', null);
    if (solid.some(r => overlaps(b.base, r, 2))) return (fits.why = 'building', null);
    const leafy = FOLIAGE.has(name);
    if (keepClear.some(r => overlaps(leafy ? b.base : b.sprite, r))) return (fits.why = 'door', null);
    if (blockedTiles(b.base).some(([tx, ty]) => tx < 0 || ty < 0 || tx >= W || ty >= H || forbidden[ty * W + tx])) return (fits.why = 'walk', null);
    if (leafy) {
      if (furniture.some(f => overlaps(b.base, f.base, 3) || overlaps(shrink(b.sprite, 3), f.sprite))) return (fits.why = 'furniture', null);
      if (foliage.some(f => overlaps(b.base, f.base, 1))) return (fits.why = 'foliage', null);
    } else {
      const me = shrink(b.sprite, 1);
      if (furniture.some(f => overlaps(me, shrink(f.sprite, 1)))) return (fits.why = 'furniture', null);
      if (foliage.some(f => overlaps(me, shrink(f.sprite, 3)) || overlaps(b.base, f.base, 3))) return (fits.why = 'foliage', null);
    }
    return b;
  }
  const around = [[0, 0], [8, 0], [-8, 0], [0, 4], [0, -4], [0, 8], [0, -8], [16, 0], [-16, 0]];
  function place(name, x, y, nudges = around, extra = {}, quiet = false) {
    for (const [dx, dy] of nudges) {
      const b = fits(name, x + dx, y + dy); if (!b) continue;
      props.push({ name, x: x + dx, y: y + dy, ...extra });
      (FOLIAGE.has(name) ? foliage : furniture).push(b);
      return true;
    }
    if (!quiet) dropped.push({ name, x, y, why: fits.why });
    return false;
  }
  return { place, forbid: (i) => { forbidden[i] = 1; }, props, dropped };
}
export { isPedTile };
