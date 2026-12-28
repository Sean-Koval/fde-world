// The city, designed in code. 72 x 58 tiles of 16 px. A 3x3 grid of blocks cut by three east-west promenades and
// two north-south promenades (car-free; the old roads); the centre block is the plaza with the player's HQ and a fountain.
//
//   cols 0-1 / 70-71 and rows 0-1 / 56-57: tree border
//   blocks:  A = cols 2-19   B = cols 27-44   C = cols 52-69
//   zones:   1 = rows 2-10   2 = rows 18-29   3 = rows 37-48   (buildings stand on the bottom row of a zone and face south)
//   promenades: rows 11-17, 30-36, 49-55 (east-west); cols 20-26, 45-51 (north-south). Each is a walking lane, a
//   furniture zone, a planting strip, a furniture zone and a walking lane; see "promenades" in buildCity.
//   tram: one loop of rails round the plaza block (row 15, col 47, row 32, col 24) with four stops, and the Harbor
//   Park line running on south from the loop's south-east corner (Harbor Junction) out of the south gateway.
//
//   +----------------------+---------------------+----------------------+
//   | A1 Financial  F  F   | B1 Civic  CIV LEARN | C1 Healthcare  H  H  |
//   |======================#=====================#======================|  promenade 11-17
//   | A2 Financial  F  F   | B2 PLAZA  HQ  (o)   | C2 Healthcare  H  H  |
//   |======================#=====================#======================|  promenade 30-36
//   | A3 Insurance  I  I   | B3 Insurance  I  I  | C3 Legal       L  L  |
//   |======================#=====================#======================|  promenade 49-55
//   +----------------------+---------------------+----------------------+
//   (# = a small square where two promenades meet. The buildings stand at different depths, see SETBACK, so a street
//   is wider in front of some of them.)
//
// Tile legend (names from the art contract): grass, grass_lush (also the planting strips), grass_flowers,
// grass_dark (border), sidewalk* (walking lanes, mid-block walks), plaza (promenade middles, squares, the plaza),
// plaza_trim, path, water* (coping), hedge. The road, crosswalk and curb tiles are no longer used in the city.
// Solid tiles: water*, hedge, fence_h, fence_v.
//
// Walking: paved mid-block walks cut between twin buildings, the park paths join the walking lanes at both ends,
// and the plaza opens to the promenades on all four sides, so any door reaches any other on foot.
// tests/world/walkways.test.mjs checks the walking lanes, crossings, squares, doors and rails.
import { STREET_META, dressStreets, dressLawns } from './streetset.js';
import { hash2 } from './util.js';
import { groundBase } from './occlude.js';
import { cityWalk, railEnds, RAILS } from './edges.js';
import { BLD } from './bld3d-meta.js';
import { STOP_META } from './tram-meta.js';

export const W = 72, H = 58, T = 16;
export const ROAD_ROWS = [13, 32, 51];
export const ROAD_COLS = [22, 47];
export const BLOCKS = { A: 2, B: 27, C: 52 };
export const ZONE_BOTTOM = { 1: 10, 2: 29, 3: 48 };
// the tile `off` steps across a promenade (city.promenades) at `pos` along it
export const promTile = (p, pos, off) => (p.axis === 'h' ? [pos, p.at + off] : [p.at + off, pos]);
// Streets, paving and kerbs are always drawn dead straight: bent, they looked like a stretched picture. What keeps the
// city from being a grid of level boxes is its layout, in whole tiles: how far back each building stands (the paving in
// front of it is its forecourt, so the street is wider there), the squares, the bays and the plaza's cut corners.
const SETBACK = { co_harborview: 1, learn: 1, co_larchmont: 2, co_brightwater: 1, co_northfield: 2, co_graniteridge: 2, co_corranvale: 1 };
// Px a building stands left or right of the middle of its plot, so that the two on a block leave a way through between them.
const ASIDE = { co_brightwater: -8, co_ridgeview: 6, co_corranvale: -8, co_ashbykerr: 8, co_pellham: -2, co_larchmont: 3 };
export const SOLID_TILES = new Set(['water', 'hedge', 'fence_h', 'fence_v', ...[...Array(15)].map((_, m) => 'water_' + [...'nsew'].filter((_, i) => (m + 1) >> i & 1).join(''))]);
export const PED_TILES = new Set(['sidewalk', 'crosswalk_h', 'crosswalk_v', 'plaza', 'plaza_trim', 'path', 'floor_wood']);

const STYLE_BY_VERTICAL = { 'financial services': 'bank', healthcare: 'clinic', insurance: 'insurer', legal: 'lawfirm', 'public sector': 'bank' };
// Each business has its own building (docs/BUILDINGS_PLAN.md, drawn in tools/art/bld_*.py). A company not listed here
// (a new scenario) takes its vertical's shared style from STYLE_BY_VERTICAL until it gets one of its own.
export const COMPANY_BUILDING = {
  'fs-onboard-01': 'co_larchmont', 'fs-dispute-01': 'co_harborview', 'fs-wealth-01': 'co_pellham', 'fs-ap-01': 'co_tessellate',
  'gov-records-01': 'co_pellcounty',
  'hc-refill-01': 'co_brightwater', 'hc-priorauth-01': 'co_summit', 'hc-trials-01': 'co_halvorsen', 'hc-revcycle-01': 'co_ridgeview',
  'ins-claims-00': 'co_meridian', 'ins-subro-01': 'co_graniteridge', 'ins-uw-01': 'co_northfield', 'ins-service-01': 'co_bayline',
  'legal-nda-01': 'co_corranvale', 'legal-priv-01': 'co_ashbykerr',
};
export const buildingStyleFor = (co) => COMPANY_BUILDING[co.id] || STYLE_BY_VERTICAL[co.vertical] || 'bank';
// Slots per district, nearest-to-plaza first. Each slot = [block, zone, index 0|1].
const DISTRICT_SLOTS = {
  'financial services': [['A', 2, 1], ['A', 1, 1], ['A', 2, 0], ['A', 1, 0]],
  healthcare: [['C', 2, 0], ['C', 1, 0], ['C', 1, 1], ['C', 2, 1]],
  insurance: [['B', 3, 0], ['B', 3, 1], ['A', 3, 1], ['A', 3, 0]],
  legal: [['C', 3, 0], ['C', 3, 1]],
  'public sector': [['B', 1, 0]],
};
// Verticals with a district here. A company in any other vertical stands in Harbor Park (parkmap.js, places.js).
export const CITY_VERTICALS = Object.keys(DISTRICT_SLOTS);
// block + zone -> the district whose look it takes; the main street is the plaza's south promenade
export const DISTRICT_OF = { A1: 'financial', A2: 'financial', B1: 'civic', C1: 'health', C2: 'health', A3: 'insurance', B3: 'insurance', C3: 'legal', B2: 'plaza' };
export const MAIN_STREET = 32;
// each district's setts: [stone, joint, edge] (palette colours, art/PALETTE.md)
export const PAVING = {
  financial: ['#9da2b6', '#767c94', '#c4c7d3'], // cool grey granite
  health: ['#e6e7ec', '#8fdcc3', '#3fae9c'],    // pale stone with mint joints
  insurance: ['#b2463f', '#874f3a', '#dc6b4e'],  // warm brick
  legal: ['#555a72', '#3b3d52', '#b37548'],      // dark setts, a bronze edge
  civic: ['#f3ecdc', '#c2ae98', '#3f7cba'],      // limestone with a blue edge
};
const DECOR_SLOTS = [];
// The Learning Center stands on the plaza's north side, a short walk from HQ.
export const LEARN_SLOT = ['B', 1, 1];
export const DISTRICTS = [
  { name: 'Financial District', vertical: 'financial services', x: 17, y: 18, color: '#f2c14e' },
  { name: 'Health Row', vertical: 'healthcare', x: 52, y: 18, color: '#6fd0c4' },
  { name: 'Insurance Quarter', vertical: 'insurance', x: 17, y: 37, color: '#e8866b' },
  { name: 'Legal Lane', vertical: 'legal', x: 52, y: 37, color: '#b49ae8' },
  { name: 'Civic Center', vertical: 'public sector', x: 28, y: 13, color: '#7fa8e8' },
];

function slotCenterX(block, idx) { return (BLOCKS[block] + 4.5 + idx * 9) * T; }

export function buildCity(companies) {
  const g = Array.from({ length: H }, () => Array(W).fill('grass'));
  const set = (x, y, n) => { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = n; };
  const fill = (x0, y0, x1, y1, n) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, n); };

  // ---------------- buildings
  const lots = [];
  const used = new Set();
  const byVertical = {};
  for (const c of companies) if (DISTRICT_SLOTS[c.vertical]) (byVertical[c.vertical] = byVertical[c.vertical] || []).push(c);
  for (const [vert, list] of Object.entries(byVertical)) {
    const slots = DISTRICT_SLOTS[vert] || [];
    list.sort((a, b) => a.tier - b.tier || a.id.localeCompare(b.id));
    list.forEach((co, i) => {
      const s = slots[i]; if (!s) { console.warn('[world] no slot for', co.id); return; }
      const [block, zone, idx] = s; used.add(s.join());
      const style = buildingStyleFor(co);
      lots.push({ kind: 'company', company: co, id: co.id, style, variant: COMPANY_BUILDING[co.id] ? '' : (i % 2 ? 'b' : 'a'), cx: slotCenterX(block, idx), bottom: (ZONE_BOTTOM[zone] + 1) * T, block, zone });
    });
  }
  for (const [block, zone, idx, name] of DECOR_SLOTS) {
    const [style, variant] = name.split('_');
    lots.push({ kind: 'decor', style, variant, cx: slotCenterX(block, idx), bottom: (ZONE_BOTTOM[zone] + 1) * T, block, zone });
  }
  lots.push({ kind: 'hq', style: 'hq', variant: 'a', cx: 32 * T, bottom: 26 * T, block: 'B', zone: 2 });
  { const [block, zone, idx] = LEARN_SLOT; lots.push({ kind: 'learn', id: 'learn', style: 'learn', variant: 'b', cx: slotCenterX(block, idx), bottom: (ZONE_BOTTOM[zone] + 1) * T, block, zone }); }

  // Each building stands on its street's edge or some tiles back from it (SETBACK), so a row of them is never level; what
  // is left between a front and the walking lane is paved as its forecourt (below, once the lanes are laid).
  for (const lot of lots) {
    if (lot.kind === 'hq') continue;
    lot.at = ROAD_ROWS[lot.zone - 1]; lot.street = 'h' + lot.at;
    const b = lotBoxes(lot); if (!b) continue;
    lot.cx += ASIDE[lot.style] || 0;
    lot.bottom -= (SETBACK[lot.kind === 'learn' ? 'learn' : lot.style] || 0) * T;
  }

  // grass variety: soft patches of thicker lawn (smooth value noise, so they read as patches, not speckle),
  // wild flowers mostly where the lawn is thick
  const noise = (x, y) => {
    const sx = 5, sy = 4, cx = Math.floor(x / sx), cy = Math.floor(y / sy), fx = (x % sx) / sx, fy = (y % sy) / sy;
    const v = (a, b) => (hash2(a + 101, b + 57) % 1000) / 1000;
    const s = (t) => t * t * (3 - 2 * t);
    const top = v(cx, cy) + (v(cx + 1, cy) - v(cx, cy)) * s(fx), bot = v(cx, cy + 1) + (v(cx + 1, cy + 1) - v(cx, cy + 1)) * s(fx);
    return top + (bot - top) * s(fy);
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const lush = noise(x, y) > 0.6, h = hash2(x, y);
    g[y][x] = lush ? (h % 6 === 0 ? 'grass_flowers' : 'grass_lush') : (h % 14 === 0 ? 'grass_flowers' : 'grass');
  }
  // border
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x < 2 || y < 2 || x > W - 3 || y > H - 3) g[y][x] = 'grass_dark';

  const isRoadRow = (y) => ROAD_ROWS.some(r => y >= r && y <= r + 2);
  const isRoadCol = (x) => ROAD_COLS.some(c => x >= c && x <= c + 2);

  // ---------------- promenades
  // There are no cars. Every former road is a promenade, laid out the same way along its whole length
  // (offsets from the old road's first row or column k, north or west side first):
  //   k-2, k-1  walking lane     plain paving next to the buildings; nothing ever stands on it
  //   k         furniture zone   lamps, benches, bins, bike racks, cafe tables, stalls (or the tram rails)
  //   k+1       planting strip   a grass median with trees and lamps, cut at every crossing (or a tram platform)
  //   k+2       furniture zone   (or the tram rails)
  //   k+3, k+4  walking lane
  // Where two promenades meet there is a small square: the walking lanes run round its edge and a feature
  // (a tree ring, flower beds, a mosaic or a fountain) stands in the middle. Out past the buildings the middle
  // three tiles run on to the map's edge as clear gateways (north to the Spire, east to the Yard).
  const proms = [
    ...ROAD_ROWS.map(r => ({ axis: 'h', at: r, from: 2, to: W - 3 })),
    ...ROAD_COLS.map(c => ({ axis: 'v', at: c, from: ROAD_ROWS[0] - 2, to: H - 3 })),
  ];
  for (const p of proms) p.id = p.axis + p.at;
  const xy = promTile;
  for (const p of proms) p.lanes = [-2, -1, 3, 4].filter(o => p.axis === 'v' || p.at + o <= H - 3);
  const squares = [];
  for (const r of ROAD_ROWS) for (const c of ROAD_COLS) squares.push({ x0: c - 2, y0: r - 2, x1: c + 4, y1: Math.min(r + 4, H - 3), cx: c + 1, cy: r + 1, r, c });
  const squareAt = (x, y) => squares.find(s => x >= s.x0 && x <= s.x1 && y >= s.y0 && y <= s.y1);
  // the middle three tiles are paved right out to the edge of the map; the walking lanes go over them in the squares
  for (const r of ROAD_ROWS) for (let x = 0; x < W; x++) for (let k = 0; k < 3; k++) set(x, r + k, 'plaza');
  for (const c of ROAD_COLS) for (let y = 0; y < H; y++) for (let k = 0; k < 3; k++) set(c + k, y, 'plaza');
  // One road end on each side leads off the map on foot, to that side's area, and pairs with its one path
  // (world/edges.js). The other road ends on that side stop short at the border trees: no way out, nothing painted.
  // A way out need not be the road's middle three tiles: the south one is the west promenade's east walking lane
  // and the paving beside it, so coming up from the Docks you walk in on the lane (with the tram beside you), not
  // into the planting strip down the promenade's middle.
  const inSpan = (side, t) => { const w = cityWalk(side); return !!w && t >= w.a.span[0] && t <= w.a.span[1]; };
  const openEnd = (side, at) => [0, 1, 2].some(k => inSpan(side, at + k));
  for (const c of ROAD_COLS) for (let k = 0; k < 3; k++) {
    if (!inSpan('north', c + k)) for (let y = 0; y < 2; y++) set(c + k, y, 'grass_dark');
    if (!inSpan('south', c + k)) for (let y = H - 2; y < H; y++) set(c + k, y, 'grass_dark');
  }
  for (const r of ROAD_ROWS) for (let k = 0; k < 3; k++) {
    if (!inSpan('west', r + k)) for (let x = 0; x < 2; x++) set(x, r + k, 'grass_dark');
    if (!inSpan('east', r + k)) for (let x = W - 2; x < W; x++) set(x, r + k, 'grass_dark');
  }
  // Garden borders: dug beds with a stone edging, laid in whole tiles on the lawns and in the corners of the plaza
  // (painted by ground/bake.js). They read as lawn to everything else, so nobody is ever stuck behind one.
  const borders = new Set();
  const garden = (...boxes) => { for (const [x0, y0, x1, y1] of boxes) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { set(x, y, 'grass_lush'); borders.add(y * W + x); } };
  // A street that doesn't lead out of town at the north ends in a small garden court off its square: a still pool, seats
  // either side of it, and planting round the edge.
  const courts = [];
  for (const c of ROAD_COLS) if (!openEnd('north', c)) {
    fill(c, 2, c + 2, ROAD_ROWS[0] - 3, 'grass'); fill(c - 1, 4, c + 3, 7, 'plaza'); fill(c, 3, c + 2, ROAD_ROWS[0] - 3, 'plaza'); fill(c, 5, c + 2, 6, 'water');
    garden([c - 1, 2, c + 3, 2], [c - 1, 3, c - 1, 3], [c + 3, 3, c + 3, 3], [c - 1, 8, c - 1, 9], [c + 3, 8, c + 3, 8]);
    courts.push({ x: c + 1, y: 5 });
  }
  // The one that does lead out (to the Spire) is a planted avenue: a border and a row of trees down either side.
  for (const c of ROAD_COLS) if (openEnd('north', c)) garden([c - 1, 3, c - 1, 9], [c + 3, 3, c + 3, 9]);
  // the way out's own tiles are paved out through the border, the lane's too
  for (const side of ['north', 'south', 'west', 'east']) {
    const w = cityWalk(side); if (!w) continue;
    for (let t = w.a.span[0]; t <= w.a.span[1]; t++) for (let d = 0; d < 2; d++) {
      if (side === 'north') set(t, d, 'plaza'); else if (side === 'south') set(t, H - 1 - d, 'plaza');
      else if (side === 'west') set(d, t, 'plaza'); else set(W - 1 - d, t, 'plaza');
    }
  }
  // East and west, the way out's last tiles are the same gravel path you walk on into the Integration Yard and
  // Blueprint Works, three tiles wide in a straight line, so the road out reads as one path across the edge.
  for (const side of ['west', 'east']) {
    const w = cityWalk(side); if (!w) continue;
    for (let t = w.a.span[0]; t <= w.a.span[1]; t++) for (let d = 0; d < 2; d++) set(side === 'west' ? d : W - 1 - d, t, 'path');
  }
  const closedCol = (x, side) => isRoadCol(x) && !inSpan(side, x);
  const closedRow = (y, side) => isRoadRow(y) && !inSpan(side, y);
  for (const p of proms) for (let pos = p.from; pos <= p.to; pos++) for (const o of p.lanes) set(...xy(p, pos, o), 'sidewalk');

  // ---------------- the tram: one loop of rails round the plaza block, on the plaza side of each promenade
  const LOOP = { x0: ROAD_COLS[0] + 2, y0: ROAD_ROWS[0] + 2, x1: ROAD_COLS[1], y1: ROAD_ROWS[1] };
  const rails = [];
  for (let x = LOOP.x0; x <= LOOP.x1; x++) rails.push([x, LOOP.y0], [x, LOOP.y1]);
  for (let y = LOOP.y0 + 1; y < LOOP.y1; y++) rails.push([LOOP.x0, y], [LOOP.x1, y]);
  // The Harbor Park line: from Harbor Junction on the main street (the loop's south side) the rails run straight
  // south in a lane of their own, four tiles east of the west promenade, and out past the south edge beside the
  // road to the Docks; in the Docks they come in the same four tiles east of its path (edges.js, docs/MAP-EDGES.md).
  // Harbor Park's own loop has the other end of it (parkmap.js), so the two loops are one network.
  const BRANCH_X = RAILS.find(r => r.a.map === 'city').a.at;
  const branchRails = [];
  for (let y = LOOP.y1 + 1; y < H; y++) branchRails.push([BRANCH_X, y]);
  rails.push(...branchRails);
  for (const [x, y] of branchRails) set(x, y, 'plaza'); // its bed of setts, out through the border to the edge
  const branchSet = new Set(branchRails.map(([x, y]) => y * W + x));
  // the last tiles before the edge are the tram's own cutting, fenced off: you can't walk out along the rails
  const railCut = railEnds('city', W, H).flatMap(e => e.tiles);
  const railSet = new Set(rails.map(([x, y]) => y * W + x));
  // stops: a platform takes the place of the planting strip beside the rails, with a shelter on it.
  // Listed clockwise; the south one, Harbor Junction on the main street, is where the line to Harbor Park branches off.
  const STOPS = [
    { id: 'civic', name: 'Civic Center', prom: 'h' + ROAD_ROWS[0], from: 33, to: 37, shelter: 34.5 },
    { id: 'health', name: 'Health Row', prom: 'v' + ROAD_COLS[1], from: 27, to: 29, shelter: 28 },
    { id: 'harbor', name: 'Harbor Junction', prom: 'h' + ROAD_ROWS[1], from: 29, to: 33, shelter: 31 },
    { id: 'financial', name: 'Financial District', prom: 'v' + ROAD_COLS[0], from: 21, to: 25, shelter: 23 }, // shelter: middle tile
  ];

  // ---------------- parks, mid-block walks and plaza (laid before the planting strips, which open where they join)
  // plaza (centre block) with trim
  fill(27, 18, 44, 29, 'plaza');
  for (let x = 27; x <= 44; x++) { set(x, 18, 'plaza_trim'); set(x, 29, 'plaza_trim'); }
  for (let y = 18; y <= 29; y++) { set(27, y, 'plaza_trim'); set(44, y, 'plaza_trim'); }
  // Financial park (A2): a gravel walk behind the banks, joined to the walking lane at both ends and by a
  // cut-through, so it makes a loop with the street; and a narrow alley between the two banks down to their own street.
  for (let x = 3; x <= 19; x++) set(x, 20, 'path');
  { const [l, q] = lots.filter(l => l.block === 'A' && l.zone === 2).map(l => lotBoxes(l)?.footprint).filter(Boolean).sort((a, b) => a.x - b.x);
    if (!l || !q || (l.x + l.w + 5 <= 11 * T + 8 && q.x - 5 >= 11 * T + 8)) for (let y = 21; y <= ROAD_ROWS[1] - 3; y++) set(11, y, 'path'); }
  for (const x of [3, 11]) for (let y = 18; y <= 19; y++) set(x, y, 'path');
  // Mid-block walks: where two buildings in a block leave a gap of two tiles or more, a paved walk runs through the
  // block from the promenade behind it to the promenade in front, so you can cut between streets on foot.
  const walkways = [];
  for (const zone of [2, 3]) for (const [bk, x0] of Object.entries(BLOCKS)) {
    if (bk === 'B' && zone === 2) continue; // the plaza
    const fps = lots.filter(l => l.block === bk && l.zone === zone).map(l => lotBoxes(l)?.footprint).filter(Boolean);
    const free = (x) => fps.every(r => x * T + 8 <= r.x - 5 || x * T + 8 >= r.x + r.w + 5);
    const run = []; for (let x = x0 + 5; x <= x0 + 13; x++) if (free(x)) run.push(x);
    const mid = run.filter(x => run.includes(x + 1) || run.includes(x - 1));
    if (mid.length < 2) continue;
    const c = mid.includes(x0 + 8) && mid.includes(x0 + 9) ? x0 + 8 : mid[Math.floor((mid.length - 2) / 2)];
    // from the lane of the street behind to the lane of the street in front
    const y0 = ROAD_ROWS[zone - 2] + 5, y1 = ROAD_ROWS[zone - 1] - 3;
    fill(c, y0, c + 1, y1, 'sidewalk');
    walkways.push({ x: c * T, y: y0 * T, w: 2 * T, h: (y1 - y0 + 1) * T });
  }
  // Health Row park (C2): a pond garden west of the walk, ringed by a gravel path that meets the street and the walk.
  const cWalk = walkways.find(w => w.y < 30 * T && w.x > BLOCKS.C * T);
  const pondEast = cWalk ? cWalk.x / T - 2 : 60;
  fill(55, 19, pondEast, 20, 'water');
  for (let y = 18; y <= 21; y++) set(53, y, 'path');
  for (let x = 52; x <= pondEast + 1; x++) if (g[21][x].startsWith('grass')) set(x, 21, 'path');
  if (!cWalk) for (let y = 18; y <= 20; y++) set(pondEast + 1, y, 'path');
  // Plaza entrances: the flagstones run out through a gap in the granite trim to the walking lane on all four sides.
  const plazaGates = [[38, 16, 40, 18], [38, 29, 40, 31], [44, 24, 46, 26], [25, 26, 27, 28]];
  for (const [x0, y0, x1, y1] of plazaGates) fill(x0, y0, x1, y1, 'plaza');
  // The plaza's corners are planted, each in a shape of its own that leaves every gate open and gives the seats a green
  // back: round behind HQ, a short corner by the coffee cart, a long bed along the south side, a corner by the east gate.
  garden([27, 18, 35, 18], [27, 19, 27, 24], [43, 18, 44, 18], [44, 19, 44, 22], [27, 29, 36, 29], [28, 28, 30, 28], [42, 29, 44, 29], [44, 28, 44, 28]);
  // Beds where a district begins, under its name, and along the lawns that face the main street: no two alike.
  garden([15, 18, 18, 18], [52, 18, 52, 19], [14, 37, 18, 37], [52, 37, 56, 37], [3, 37, 7, 37], [29, 37, 32, 37], [38, 37, 43, 37], [63, 37, 67, 37]);

  // forecourts: the paving between a building's front and the walking lane
  const forecourt = new Set();
  for (const lot of lots) {
    const b = lot.street && lotBoxes(lot); if (!b) continue;
    for (let x = Math.floor(b.footprint.x / T); x <= Math.floor((b.footprint.x + b.footprint.w - 1) / T); x++) for (let y = Math.floor(lot.bottom / T); y <= lot.at - 3; y++) if (g[y][x].startsWith('grass')) { set(x, y, 'sidewalk'); forecourt.add(y * W + x); }
  }

  // ---------------- planting strips, crossings and furniture slots
  // Along each promenade, a position is a crossing (planting strip open, nothing in the furniture zones either)
  // in front of every door, wherever a walk, path or plaza entrance joins the walking lane, in the squares, out at
  // the gateways, and at least every seventh tile. The rest of the strip is planted.
  const doorCols = new Map(); // promenade row -> door columns facing it
  for (const lot of lots) {
    const b = lotBoxes(lot); if (!b) continue;
    const row = lot.at ?? -1;
    if (!doorCols.has(row)) doorCols.set(row, []);
    doorCols.get(row).push(Math.floor((b.apron.x + b.apron.w / 2) / T));
  }
  const JOIN = (n) => !!n && (n.startsWith('sidewalk') || n === 'path' || n === 'plaza');
  const wideBeds = [];
  const stopOf = (p) => STOPS.find(s => s.prom === p.axis + p.at);
  for (const p of proms) {
    const lo = Math.min(...p.lanes), hi = Math.max(...p.lanes);
    const open = new Map();
    const stop = stopOf(p);
    for (let pos = p.from; pos <= p.to; pos++) {
      const [mx, my] = xy(p, pos, 1);
      let o = !!squareAt(mx, my);
      if (p.axis === 'h' && (pos < 6 || pos > W - 7)) o = true; // gateway: clear right out to the edge
      // (the Harbor Park line's bed of setts beside a promenade is no way in: only real paths open the strip, and a forecourt is no path: its door opens the strip in front of it)
      const side = (o) => { const [x, y] = xy(p, pos, o); return branchSet.has(y * W + x) || forecourt.has(y * W + x) ? null : g[y]?.[x]; };
      const a = side(lo - 1), b2 = side(hi + 1);
      if (JOIN(a) || JOIN(b2)) o = true;
      if (p.axis === 'h' && (doorCols.get(p.at) || []).some(dc => Math.abs(dc - pos) <= 1)) o = true; // a door: three tiles open
      if (branchSet.has(my * W + mx)) o = true; // the Harbor Park line crosses the strip: the planting opens for it
      if (stop && pos >= stop.from && pos <= stop.to) o = false;
      open.set(pos, o);
    }
    // keep planted runs short enough that you never walk far to cross
    const runs = [];
    for (let pos = p.from; pos <= p.to; pos++) {
      if (open.get(pos)) continue;
      const a = pos; while (pos + 1 <= p.to && !open.get(pos + 1)) pos++;
      runs.push([a, pos]);
    }
    const split = [];
    const cut = ([a, b]) => {
      if (stop && a <= stop.from && b >= stop.to) { // the platform stays whole; cut either side of it
        if (stop.from - 2 >= a) cut([a, stop.from - 2]); else for (let k = a; k < stop.from; k++) open.set(k, true);
        split.push([stop.from, stop.to]);
        if (stop.to + 2 <= b) cut([stop.to + 2, b]); else for (let k = stop.to + 1; k <= b; k++) open.set(k, true);
        if (stop.from - 1 >= a) open.set(stop.from - 1, true);
        if (stop.to + 1 <= b) open.set(stop.to + 1, true);
        return;
      }
      const n = b - a + 1;
      if (n <= 6) { split.push([a, b]); return; }
      const m = a + Math.floor((n - 2) / 2);
      open.set(m, true); open.set(m + 1, true);
      cut([a, m - 1]); cut([m + 2, b]);
    };
    runs.forEach(cut);
    p.runs = split.sort((u, v) => u[0] - v[0]);
    p.open = open;
    p.rails = [0, 2].filter(o => { const [x, y] = xy(p, p.axis === 'h' ? (LOOP.x0 + LOOP.x1) >> 1 : (LOOP.y0 + LOOP.y1) >> 1, o); return railSet.has(y * W + x); });
    p.railSpan = p.rails.length ? [p.axis === 'h' ? LOOP.x0 : LOOP.y0, p.axis === 'h' ? LOOP.x1 : LOOP.y1] : null;
    for (const [a, b] of p.runs) for (let pos = a; pos <= b; pos++) {
      if (stop && pos >= stop.from && pos <= stop.to) continue; // platform paving
      set(...xy(p, pos, 1), 'grass_lush');
    }
    // Down the north-south streets the planting shifts from side to side: a bed there takes in the furniture zone on one
    // side of the strip too, the next one the other side, so no two stretches of the street look the same.
    p.wide = new Map(); // a run's first tile -> the zone (0 or 2) it takes in
    if (p.axis === 'v') p.runs.forEach(([a, b], i) => {
      if (b === a || (stop && a === stop.from)) return;
      const free = [0, 2].filter(o => { for (let pos = a; pos <= b; pos++) { const [x, y] = xy(p, pos, o); if (railSet.has(y * W + x)) return false; } return true; });
      const o = free.length > 1 ? ((i + (p.at === ROAD_COLS[0] ? 1 : 0)) % 2 ? 0 : 2) : free[0];
      if (o == null) return;
      p.wide.set(a, o);
      for (let pos = a; pos <= b; pos++) { const [x, y] = xy(p, pos, o); set(x, y, 'grass_lush'); wideBeds.push([x, y]); }
    });
  }
  // A street that stops at the trees ends in a planted bed with a seat in front of it, looking back down the street, not in
  // bare paving: [tile the seat stands on, the way it faces, the bed's middle].
  const streetEnds = [];
  for (const r of ROAD_ROWS) for (const side of ['west', 'east']) if (!openEnd(side, r)) {
    const w = side === 'west';
    if ((doorCols.get(r) || []).some(dc => Math.abs(dc - (w ? 4 : W - 5)) <= 2)) { garden(w ? [2, r, 2, r + 2] : [W - 3, r, W - 3, r + 2]); continue; } // a door just there: a slim bed, no seat
    garden(w ? [2, r, 3, r + 2] : [W - 4, r, W - 3, r + 2]);
    streetEnds.push({ x: w ? 4 : W - 5, y: r + 1, dir: w ? 'e' : 'w', bed: w ? 3 : W - 3 });
  }
  // (the granite round the plaza, and the gates' flagstones across the walking lanes, only marked where people cross while
  // the streets were laid out: the lanes run past in one piece)
  for (const [x0, y0, x1, y1] of plazaGates) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x < 27 || x > 44 || y < 18 || y > 29) set(x, y, 'sidewalk');
  for (let y = 18; y <= 29; y++) for (let x = 27; x <= 44; x++) if (g[y][x] === 'plaza_trim') set(x, y, 'plaza');
  const tramStops = STOPS.map(s => {
    const p = proms.find(q => q.id === s.prom);
    const railOff = p.rails[0];
    const mid = (s.from + s.to) / 2;
    const [px, py] = xy(p, s.shelter, 1), [rx, ry] = xy(p, mid, railOff);
    return {
      id: s.id, name: s.name, axis: p.axis,
      x: Math.round(px), y: Math.round(py), // the platform's middle tile
      platform: p.axis === 'h' ? { x0: s.from, x1: s.to, y0: p.at + 1, y1: p.at + 1 } : { x0: p.at + 1, x1: p.at + 1, y0: s.from, y1: s.to },
      shelter: p.axis === 'h' ? { x: px * T + 8, y: py * T + 14 } : { x: px * T + 8, y: Math.floor(s.shelter - 1) * T + 12 + PROP_META.tram_stop_v.a[1] * PROP_META.tram_stop_v.h - PROP_META.tram_stop_v.c[1] },
      rail: { x: rx * T + 8, y: ry * T + 8 }, // where the middle of the tram stands when it stops
      side: railOff > 1 ? 1 : -1, // which side of the platform the rails are on
    };
  });

  // sidewalk edges against grass and water
  const soft = (x, y) => { const n = g[y]?.[x]; return !n || n.startsWith('grass') || n.startsWith('water') || n === 'hedge'; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (g[y][x] !== 'sidewalk') continue;
    const n = soft(x, y - 1), s = soft(x, y + 1), e = soft(x + 1, y), w = soft(x - 1, y);
    let t = 'sidewalk';
    if (n && e) t = 'sidewalk_corner_ne'; else if (n && w) t = 'sidewalk_corner_nw'; else if (s && e) t = 'sidewalk_corner_se'; else if (s && w) t = 'sidewalk_corner_sw';
    else if (n) t = 'sidewalk_edge_n'; else if (s) t = 'sidewalk_edge_s'; else if (e) t = 'sidewalk_edge_e'; else if (w) t = 'sidewalk_edge_w';
    g[y][x] = t;
  }
  // pond coping
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (g[y][x] !== 'water') continue;
    const dry = (a, b) => !g[b]?.[a]?.startsWith('water');
    const sides = [dry(x, y - 1) && 'n', dry(x, y + 1) && 's', dry(x + 1, y) && 'e', dry(x - 1, y) && 'w'].filter(Boolean).join('');
    if (sides) g[y][x] = 'water_' + sides;
  }

  // ---------------- props
  // Every prop goes through place(), which checks it against what is already there (see makePlacer below):
  // no two pieces of street furniture overlap, nothing stands on a walking lane, a crossing, a building or in front
  // of a door, and nothing cuts the pedestrian network in two. A spot that clashes is nudged a little; if no nearby
  // spot works the prop is dropped (listed in city.dropped).
  const pl = makePlacer(g, lots);
  // the walking lanes, the crossings and the walks stay clear of everything
  const lanes = new Set(), crossings = new Set();
  for (const p of proms) for (let pos = p.from; pos <= p.to; pos++) {
    for (const o of p.lanes) { const [x, y] = xy(p, pos, o); lanes.add(y * W + x); }
    if (p.open.get(pos) && !squareAt(...xy(p, pos, 1)) && !(p.axis === 'h' && streetEnds.some(e => e.y === p.at + 1 && Math.abs(e.x - pos) <= 2))) for (const o of [0, 1, 2]) { const [x, y] = xy(p, pos, o); crossings.add(y * W + x); }
  }
  for (const i of lanes) pl.forbid(i);
  for (const i of crossings) pl.forbid(i);
  for (const i of railSet) pl.forbid(i);
  for (const w of walkways) pl.avoid({ x: w.x, y: w.y - T, w: w.w, h: w.h + 2 * T });
  for (const [x0, y0, x1, y1] of plazaGates) pl.avoid({ x: x0 * T, y: y0 * T, w: (x1 - x0 + 1) * T, h: (y1 - y0 + 1) * T });
  const around = [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8], [16, 0], [-16, 0], [0, 16], [0, -16], [16, 16], [-16, 16], [16, -16], [-16, -16]];
  const place = (name, x, y, nudges = [[0, 0]], extra = {}) => pl.place(name, x, y, nudges, extra);
  // Which district a tile dresses for (docs/CITY_DESIGN.md, "Districts"): the block and zone round it. Promenade
  // furniture takes the look of the buildings that face it; row 32, the plaza's south promenade, is the main street.
  const districtAt = (tx, ty) => DISTRICT_OF[(tx <= 23 ? 'A' : tx <= 48 ? 'B' : 'C') + (ty <= 17 ? 1 : ty <= 36 ? 2 : 3)];
  const lampFor = (px, py, promId) => {
    if (promId === 'h' + MAIN_STREET) return 'lamp_banner';
    const d = districtAt(Math.floor(px / T), Math.floor(py / T));
    return d === 'legal' ? 'lamp_iron' : d === 'insurance' ? 'lamp_basket' : 'lamp';
  };
  // a prop whose base starts `dy` px into tile row `ty` (for the tall bases of things along a north-south promenade)
  const baseAt = (name, tx, ty, dy = 3) => { const m = PROP_META[name]; return [tx * T + 8, ty * T + dy - m.c[1] + m.a[1] * m.h]; };

  // The plaza (docs/CITY_DESIGN.md, "B2 Plaza"): the big fountain stands where the plaza's two axes cross (the
  // north-south gates and the east gate), with benches round it facing the water, two tiles out, and gaps lined up
  // with every way in. Trees shade the north benches' backs; lamps mark the four corners round the fountain; a
  // coffee cart by the east gate gives a second reason to stop.
  place('fountain_lg', 39 * T + 8, 26 * T + 14, [[0, 0], [0, 2], [0, -2]], { anim: true });
  place('bench', 37 * T, 21 * T + 15, [[0, 0], [-4, 0], [0, -2]]); place('bench', 42 * T, 21 * T + 15, [[0, 0], [4, 0], [0, -2]]);
  place('bench_n', 37 * T, 28 * T + 13, [[0, 0], [-4, 0], [0, 2]]); place('bench_n', 42 * T, 28 * T + 13, [[0, 0], [4, 0], [0, 2]]);
  place('coffee_cart', 42 * T + 3, 19 * T, [[0, 0], [4, 0], [0, 4]]);
  place('bin', 35 * T + 6, 28 * T + 12, [[0, 0], [-2, 0]]); place('bin', 44 * T + 2, 21 * T + 14, [[0, 0], [2, 0]]);
  for (const x of [36, 42]) place('lamp', x * T + 8, 25 * T + 13, [[0, 0]], { lamp: true }); // the same distance either side of the fountain
  for (const [x, y] of [[27.5, 20.6], [44.5, 20.2], [44.5, 29.4], [29, 29.2]]) place('tree_round', x * T, y * T + 6, [[0, 0], [0, -4], [-4, 0]]);

  for (const e of streetEnds) {
    place('bench_' + e.dir, e.x * T + (e.dir === 'e' ? 6 : 10), (e.y + 1) * T, [[0, 0], [0, -4]]);
    place('tree_round', e.bed * T, e.y * T + 10, [[0, 0], [0, 4]]);
    for (const k of [-1, 1]) place('bush', e.bed * T, (e.y + k) * T + (k < 0 ? 10 : 14), [[0, 0], [0, -k * 3]], { bed: true });
  }
  // the garden courts, and the trees down the way to the Spire
  for (const c of courts) {
    place('bench_e', (c.x - 3) * T + 9, (c.y + 2) * T - 2, [[0, 0], [0, -8]]); place('bench_w', (c.x + 3) * T + 7, (c.y + 2) * T - 2, [[0, 0], [0, -8]]);
  }
  for (const c of ROAD_COLS) if (openEnd('north', c)) for (const y of [4, 7, 10]) for (const x of [c - 1, c + 3]) place('tree_round', x * T + 8 + (x < c ? -3 : 3), y * T - 2, [[0, 0], [0, -4]]);

  // tram stops: a shelter on each platform, and a rack for bikes
  for (const s of tramStops) place(s.axis === 'h' ? 'tram_stop' : 'tram_stop_v', s.shelter.x, s.shelter.y, [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8]], { stop: s.id });
  for (const s of tramStops) {
    const pf = s.platform;
    // an east-west platform: at one end a rack with the bikes parked along the platform
    // (the shelter's roof reaches over the furniture zone beside it, so the rack stands on the platform itself)
    if (s.axis === 'h') {
      if (!place(RACKS_V[hash2(pf.x1, pf.y0) % RACKS_V.length], ...baseAt('bike_rack_v', pf.x1, s.side > 0 ? pf.y0 - 1 : pf.y0, s.side > 0 ? 6 : 2), [[0, 0], [0, 4], [2, 0]])) place('bin', pf.x1 * T + 8, pf.y0 * T + 13, [[0, 0], [0, -3]]);
    }
    // (on a north-south platform the shelter fills it: its rack goes in the furniture zone beside it,
    // with the promenade's furniture below)
  }

  // squares: a feature in the middle, clear of the walking lanes round the edge and of the tram's corner
  // (the plaza's big fountain is the city's fountain; the squares on the south row, where the roads run down to the
  // Docks' side of town, keep a clear middle too, so walking down either road nothing stands in your way)
  const FEATURE = ['tree_ring', 'flowers', 'mosaic', 'tree_ring', 'mosaic', 'mosaic'];
  // The square you first walk into from an edge (the nearest one on the line in from each open road end) keeps
  // its middle clear, flat paving, so coming in from a side area you walk straight on and never into a fountain.
  const entrySquares = new Set(['north', 'south', 'west', 'east'].map(side => {
    const wk = cityWalk(side); if (!wk) return null;
    const [a, b] = wk.a.span, ns = side === 'north' || side === 'south';
    const on = squares.filter(q => ns ? !(q.c + 2 < a || q.c > b) : !(q.r + 2 < a || q.r > b));
    const key = q => side === 'north' ? q.r : side === 'south' ? -q.r : side === 'west' ? q.c : -q.c;
    return on.sort((u, v) => key(u) - key(v))[0] || null;
  }).filter(Boolean));
  squares.forEach((s, i) => {
    s.feature = FEATURE[i];
    if (entrySquares.has(s)) { s.feature = 'mosaic'; s.entry = true; }
    // the Harbor Park line runs straight through a square's middle: no fountain there, a tree ring beside the rails
    if (s.feature === 'fountain' && branchRails.some(([x, y]) => x >= s.c && x <= s.c + 2 && y >= s.r && y <= s.r + 2)) s.feature = 'tree_ring';
    const railCorner = rails.find(([x, y]) => x >= s.c && x <= s.c + 2 && y >= s.r && y <= s.r + 2);
    // the free 2x2 (or 3x3) of the square's middle, away from the rails
    let fx = s.cx, fy = s.cy;
    if (railCorner) { fx = railCorner[0] === s.c ? s.c + 1.5 : s.c + 0.5; fy = railCorner[1] === s.r ? s.r + 1.5 : s.r + 0.5; }
    s.fx = fx; s.fy = fy;
    // a tree ring is a street tree with a round seat under it, where it fits (beside the rails it is the tree alone)
    if (s.feature === 'tree_ring' && !place('tree_seat', fx * T + 8, fy * T + 16, [[0, 0], [0, -2], [0, 2]])) place('tree_round', fx * T + 8, fy * T + 14, [[0, 0], [0, -2], [0, 2]]);
    else if (s.feature === 'flowers') { place('flower_bed', fx * T + 8, fy * T + 8, [[0, 0], [0, 4]]); place('flower_bed', fx * T + 8, fy * T + 24, [[0, 0], [0, -2]]); }
    // a mosaic is flat paving (drawn in tram.js), so the square stays open
    else if (s.feature === 'fountain') place('fountain', (s.c + 1) * T + 8, (s.r + 1) * T + 11, [[0, 0], [0, -2], [0, -4]], { anim: true });
    // no posts on a mosaic: a square is for walking across, and the beds either side of it carry the lamps
  });

  // Promenade furniture, run by run. Each planted run is one picture, laid out from the middle of its bed outward and
  // the same on both sides: a lamp (or a tree) in the middle, shrubs the same distance either side, inside the kerb.
  // What stands beside a bed (a bench, a rack, cafe tables) is centred on it too. Nothing is nudged: what doesn't fit
  // its place is left out, and the lanes and crossings stay open.
  const MARKET = [['h' + ROAD_ROWS[2], 31], ['h' + ROAD_ROWS[1], 63]];
  const CAFE_AT = new Set(['learn', 'C:2:0', 'A:1:1', 'C:3:1', 'B:3:0', 'A:3:1']);
  const cafeCols = [];
  for (const lot of lots) {
    const key = lot.kind === 'learn' ? 'learn' : `${lot.block}:${lot.zone}:${Math.round((lot.cx / T - BLOCKS[lot.block] - 4.5) / 9)}`;
    if (CAFE_AT.has(key)) cafeCols.push({ row: lot.at, x0: Math.round(lot.cx / T) - 4, x1: Math.round(lot.cx / T) + 3 });
  }
  const MAIL = new Set(['h' + ROAD_ROWS[0] + ':9', 'h' + ROAD_ROWS[2] + ':52']); // two beds with a mailbox beside them
  let turn = 0, sitTurn = 0;
  for (const p of proms) {
    const h = p.axis === 'h';
    const stop = stopOf(p);
    const at = (pos, off, d = 0) => { const [x, y] = xy(p, pos, off); return h ? [x * T + 8 + d, y * T + 13] : [x * T + 8, y * T + 13 + d]; };
    const zonesAt = (pos) => [0, 2].filter(o => { const [x, y] = xy(p, pos, o); return !railSet.has(y * W + x); });
    for (const [a, b] of p.runs) {
      const n = b - a + 1, m0 = Math.floor((a + b) / 2);
      const zs = zonesAt(m0);
      if (stop && a === stop.from) { // the platform: the shelter has the seats; bikes park in a rack beside it
        for (const o of zs) {
          if (h) { /* the rack is on the platform (above) */ }
          else {
            const [zx] = xy(p, a, o);
            place(RACKS_V[hash2(a, b) % RACKS_V.length], ...baseAt('bike_rack_v', zx, a), [[0, 0], [0, 8], [0, -8]]);
          }
        }
        continue;
      }
      const market = MARKET.find(([id, pos]) => id === p.id && pos >= a && pos <= b);
      if (market) { // a small market: a stall and a coffee cart either side of the strip
        place('kiosk', ...at(market[1], zs[0], 0), [[0, 0], [-8, 0], [8, 0]]);
        if (zs[1] != null) place('coffee_cart', ...at(market[1], zs[1], 0), [[0, 0], [-8, 0], [8, 0]]);
        for (const pos of [a, b]) if (Math.abs(pos - market[1]) >= 2) place('bush', ...at(pos, 1, 1));
        continue;
      }
      const mid = (a + b + 1) * T / 2, off = xy(p, a, 1)[h ? 1 : 0] * T + T / 2; // the middle of the bed, along it and across it
      // put a thing with the middle of its base `d` px along the bed from its middle, `o` zones off the strip
      const set = (name, d = 0, o = 0, extra = {}) => { const m = PROP_META[name], down = m.a[1] * m.h - (m.c[1] + m.c[3] / 2);
        const [x, y] = h ? [mid + d, off + o] : [off + o, mid + d]; return place(name, Math.round(x), Math.round(y + down), [[0, 0]], extra); };
      const lamp = () => { const q = h ? [mid, off] : [off, mid]; return [0, 3].some(d => set(lampFor(...q, p.id), 0, d, { lamp: true })); };
      const shrubs = () => { const d = n * T / 2 - (h ? 12 : 9); if (d < 9) set('bush'); else for (const k of [-1, 1]) set('bush', k * d, 0, { bed: true }); };
      const [north, south] = [zs.includes(0), zs.includes(2)], green = g[xy(p, m0, 1)[1]][xy(p, m0, 1)[0]].startsWith('grass');
      if (!green) continue; // a platform's own paving
      // you walk in from the north or south edge down the middle of this strip: its first beds are flowers only
      const wayIn = !h && ['north', 'south'].some(side => { const w = cityWalk(side); return w && xy(p, a, 1)[0] === w.a.span[0] + 1 && (side === 'north' ? a < 26 : b > H - 27); });
      if (wayIn) continue;
      const door = h && north && n >= 3 && (doorCols.get(p.at) || []).some(dc => (dc < a ? a - dc : dc > b ? dc - b : 0) <= 4);
      const cafe = h && north && n >= 3 && cafeCols.some(c => c.row === p.at && m0 >= c.x0 && m0 <= c.x1);
      if (cafe || door) { // tables in front of a cafe, a rack by a door: low planting in front, so nothing tall covers them
        if (cafe) for (const k of [-1, 1]) set('cafe_table', k * (n >= 4 ? 20 : 13), -T + 3);
        else set(RACKS_H[hash2(m0, p.at) % RACKS_H.length], 0, -T + 3);
        shrubs();
      } else if (n === 1) { if ((!h || south) && !lamp()) set('bush'); } // (the little beds by the tram's north rail stay low, under the district's sign)
      else if (n === 2) lamp();
      else if (h && n >= 5) { lamp(); for (const k of [-1, 1]) set('tree_round', k * (n * T / 2 - 11), 0, { bed: true }); }
      else if (!h && n >= 5 && turn++ % 2) for (const k of [-1, 1]) set('tree_round', k * 24);
      else { lamp(); if (h) shrubs(); } // (down a north-south bed the lamp would stand over its own shrub: flowers only)
      // a seat on the bed's long side, its back to the planting; a bin at the end of the longer ones
      if (n < 3) { if (h && south && MAIL.has(`${p.id}:${a}`)) set('mailbox', 0, T + 7, { bed: true }); continue; }
      if (h && south) { if (set('bench', 0, T + 3) && n >= 4) set('bin', 25, T + 3); }
      else if (!h && zs.length) { const o = zs.length > 1 ? 2 - (p.wide.get(a) ?? (sitTurn++ % 2 ? 0 : 2)) : zs[0]; if (o === p.wide.get(a)) continue; const k = (o - 1) * (T + 4); if (set(o ? 'bench_e' : 'bench_w', 0, k, { bed: true }) && n >= 5) set('bin', 25, k, { bed: true }); }
    }
  }
  // District signature at the doors: the Financial District's banks get a pair of brass bollards either side of the
  // crossing to their door and Civic Center's hall its flagpoles: both, or neither.
  for (const lot of lots) {
    if (lot.kind !== 'company') continue;
    const b = lotBoxes(lot); if (!b) continue;
    const dc = Math.floor((b.apron.x + b.apron.w / 2) / T), row = lot.at;
    const d = districtAt(dc, row), item = { financial: 'dbollard', civic: 'flagpole' }[d];
    if (!item || MARKET.some(([id, pos]) => id === lot.street && Math.abs(pos - dc) <= 4)) continue; // the market keeps its spot
    const cx = Math.round(b.apron.x + b.apron.w / 2), y = row * T + 13;
    for (const d of [28, 32, 36, 24]) if ([-1, 1].every(k => pl.fits(item, cx + k * d, y))) { for (const k of [-1, 1]) place(item, cx + k * d, y); break; }
  }
  // Financial park (A2): pines along the gravel walk, benches facing it
  place('bench', 7 * T + 8, 19 * T + 12, around); place('bench', 14 * T, 19 * T + 12, around);
  for (const [x, y] of [[5, 18.6], [9.5, 18.9], [12, 18.6], [2, 18.6]]) place('tree_pine', x * T + 8, y * T + 14, around);
  place('bush', 10 * T, 18 * T + 10, around); place('bush', 17 * T + 4, 19 * T + 14, around);
  // Health Row park (C2): pond garden west of the walk, a small grove and a flower bed east of it
  for (const [x, y] of [[52, 20.6], [64, 18.5], [68, 18.6], [66, 21.2], [69, 21.5]]) place('tree_round', x * T + 8, y * T + 14, around);
  place('bench_n', 54 * T + 8, 23 * T, around); // looking north over the gravel to the pond
  // foundation planting: a shrub on the lawn at each front corner of a building, where the lawn has room
  for (const lot of lots) {
    const b = lotBoxes(lot); if (!b) continue;
    const yb = b.footprint.y + b.footprint.h - 4;
    for (const x of [b.footprint.x - 13, b.footprint.x + b.footprint.w + 13]) {
      if (!g[Math.floor(yb / T)]?.[Math.floor(x / T)]?.startsWith('grass')) continue;
      // Civic Center's hall: a pair of flagpoles on the open lawn west of its steps (the east side is next to the
      // Learning Center, where a flag would hang over its wall)
      if (lot.kind === 'company' && lot.company.vertical === 'public sector') {
        if (x < b.footprint.x) for (const dx of [0, -22]) place('flagpole', x + dx + 4, yb + 4, [[0, 0], [0, -4], [-4, 0]]);
        else place('bush', x, yb, [[0, 0], [0, -8], [0, -16]]);
        continue;
      }
      place('bush', x, yb, [[0, 0], [0, -8], [0, -16]]);
    }
  }
  // zone-1 backs: a bush between the buildings
  for (const b of ['A', 'B', 'C']) { const x0 = BLOCKS[b]; place('bush', (x0 + 9) * T, 10 * T + 14, around); }
  // border trees
  // (also across the road ends that don't lead off the map: world/edges.js)
  const onRail = (x, y) => railSet.has(y * W + x) || railSet.has(y * W + x + 1) || railSet.has(y * W + x - 1);
  for (let x = 1; x < W - 1; x += 2) {
    const k = hash2(x, 3) % 3;
    const shut = (side) => [x, x + 1].every(c => !inSpan(side, c) && (!isRoadCol(c) || closedCol(c, side)));
    if (shut('north')) place(k ? 'tree_round' : 'tree_pine', x * T + 8 + ((hash2(x, 1) % 5) - 2), 1 * T + 12, [[0, 0]]);
    if (shut('south') && !onRail(x, H - 1)) place(k === 1 ? 'tree_pine' : 'tree_round', x * T + 8 + ((hash2(x, 9) % 5) - 2), (H - 1) * T + 10, [[0, 0]]);
  }
  for (let y = 3; y < H - 2; y += 2) {
    if ([...lanes].some(i => (i / W | 0) === y && i % W === 2)) continue;
    // a border tree's crown rises two tiles above its foot, so keep it two rows clear of the way out as well
    const shut = (side) => [y, y + 1].every(r => !inSpan(side, r) && (!isRoadRow(r) || closedRow(r, side))) && !inSpan(side, y - 1) && !inSpan(side, y - 2);
    if (shut('west')) place(hash2(1, y) % 2 ? 'tree_round' : 'tree_pine', 1 * T, y * T + 14, [[0, 0]]);
    if (shut('east')) place(hash2(70, y) % 2 ? 'tree_round' : 'tree_pine', 70 * T + 16, y * T + 14, [[0, 0]]);
  }
  const fronts = lots.map(lotBoxes).filter(Boolean).map(b => b.sprite);
  dressStreets(pl, { ground: g, W, H, proms, stops: tramStops.map(s => s.platform), tileOf: xy, districtAt, fronts, shut: (x, y) => [lanes, crossings, railSet].some(q => q.has(y * W + x)) }); dressLawns(pl, { ground: g, W, H, busy: fronts }); // world/streetset.js
  const props = pl.props;

  // District paving (docs/CITY_DESIGN.md, "Districts"; painted by world/paving.js): each district's own setts where a
  // promenade crosses to one of its doors, and a band of them along the walking lane in front of its buildings.
  const paving = { crossings: [], frontages: [] };
  for (const lot of lots) {
    if (lot.kind !== 'company' && lot.kind !== 'learn') continue;
    const b = lotBoxes(lot); if (!b) continue;
    const dc = Math.floor((b.apron.x + b.apron.w / 2) / T), row = lot.at;
    const district = lot.kind === 'learn' ? 'civic' : districtAt(dc, row);
    if (!PAVING[district]) continue;
    // a tram stop's platform or a square already paves this stretch in its own stone: leave it to them
    const covered = (x0, x1, y0, y1) => tramStops.some(s => { const f = s.platform; return x1 >= f.x0 - 1 && x0 <= f.x1 + 1 && y1 >= f.y0 - 1 && y0 <= f.y1 + 1; })
      || squares.some(q => x1 >= q.x0 && x0 <= q.x1 && y1 >= q.y0 && y0 <= q.y1);
    if (!covered(dc - 1, dc + 1, row, row + 2)) paving.crossings.push({ x0: dc - 1, x1: dc + 1, y0: row, y1: row + 2, district, street: lot.street, dc });
    paving.frontages.push({ x0: Math.floor(b.footprint.x / T), x1: Math.floor((b.footprint.x + b.footprint.w - 1) / T), y: lot.at - 2, street: lot.street, district });
  }

  // where each promenade runs off the map (City paints where it leads there; walking off takes you to that zone)
  // (one per side, from world/edges.js: the road end that pairs with that side's area)
  const ends = [];
  const mid = (side) => { const sp = cityWalk(side).a.span; return (sp[0] + sp[1]) / 2 + 0.5; };
  if (cityWalk('north')) ends.push({ dir: 'north', x: mid('north'), y: 1.6 });
  if (cityWalk('south')) ends.push({ dir: 'south', x: mid('south'), y: H - 1.6 });
  if (cityWalk('west')) ends.push({ dir: 'west', x: 1.6, y: mid('west') });
  if (cityWalk('east')) ends.push({ dir: 'east', x: W - 1.6, y: mid('east') });

  // the tram's route: the middle of the rail tiles, clockwise, as a closed loop of corner points (px)
  const c = (x, y) => [x * T + 8, y * T + 8];
  // branch: the Harbor Park line's own rails, from the junction on the loop out past the map's edge (px)
  const branch = { rails: branchRails, junction: c(BRANCH_X, LOOP.y1), edge: [BRANCH_X * T + 8, (H + 4) * T], to: 'park', dir: 'south' };
  const tram = { rails, path: [c(LOOP.x0, LOOP.y0), c(LOOP.x1, LOOP.y0), c(LOOP.x1, LOOP.y1), c(LOOP.x0, LOOP.y1)], stops: tramStops, branch, cut: railCut };
  const promenades = proms.map(p => ({ id: p.id, axis: p.axis, at: p.at, from: p.from, to: p.to, lanes: p.lanes, runs: p.runs, open: [...p.open].filter(([, o]) => o).map(([pos]) => pos), rails: p.rails }));

  return { place: 'city', W, H, T, ground: g, borders: [...borders].map(i => [i % W, (i / W) | 0]), wideBeds, courts, lots, props, paving, dropped: pl.dropped, promenades, squares, walkways, tram, tramStops, ends, districts: DISTRICTS };
}

// ---------------------------------------------------------------- placement rules
// Sizes copied from the art contract (game/src/assets/props.json and buildings.json; planter is placeholder art).
// tests/world/props.test.mjs fails if these drift from the art. a = anchor (fraction of w, h); c = base box [x, y, w, h].
export const PROP_META = {
  tree_round: { w: 32, h: 44, a: [0.5, 0.8864], c: [12, 35, 8, 5] },
  tree_pine: { w: 26, h: 46, a: [0.5, 0.8913], c: [10, 37, 7, 4] },
  bush: { w: 22, h: 17, a: [0.5, 0.9412], c: [3, 10, 16, 6] },
  flower_bed: { w: 32, h: 18, a: [0.5, 0.8889], c: [1, 8, 30, 8] },
  lamp: { w: 24, h: 46, a: [0.5, 0.9348], c: [9, 39, 6, 4] },
  bench: { w: 32, h: 20, a: [0.5, 0.95], c: [2, 12, 28, 6] },
  bin: { w: 12, h: 17, a: [0.5, 1], c: [1, 12, 10, 4] },
  hydrant: { w: 12, h: 15, a: [0.5, 0.9333], c: [2, 10, 8, 4] },
  mailbox: { w: 14, h: 22, a: [0.5, 0.9545], c: [2, 16, 10, 5] },
  bus_stop: { w: 44, h: 42, a: [0.5, 0.8095], c: [2, 26, 40, 8] },
  fountain: { w: 48, h: 42, a: [0.5, 0.9524], c: [3, 20, 42, 20] },
  coffee_cart: { w: 36, h: 40, a: [0.5, 0.925], c: [3, 26, 30, 10] },
  kiosk: { w: 36, h: 42, a: [0.5, 0.9048], c: [2, 28, 32, 10] },
  planter: { w: 20, h: 18, a: [0.5, 0.9444], c: [1, 9, 18, 7] },
  // world extras drawn in code (placeholder-art.js); no art frames yet
  tram_stop: STOP_META.tram_stop, tram_stop_v: STOP_META.tram_stop_v, // drawn with the tram (tools/art/vol/tram.py)
  cafe_table: { w: 24, h: 16, a: [0.5, 0.9375], c: [3, 9, 18, 5] },
  bench_v: { w: 12, h: 32, a: [0.5, 0.9688], c: [2, 4, 8, 26] },
  // the city design pass (docs/CITY_DESIGN.md): benches in all four facings (`bench` faces south), bike racks with
  // the bikes parked in them, a stone planter and the plaza's big fountain
  bench_n: { w: 32, h: 20, a: [0.5, 0.95], c: [2, 12, 28, 6] },
  bench_w: { w: 14, h: 34, a: [0.5, 0.9412], c: [2, 6, 10, 25] },
  bench_e: { w: 14, h: 34, a: [0.5, 0.9412], c: [2, 6, 10, 25] },
  bike_rack: { w: 46, h: 20, a: [0.5, 0.95], c: [2, 13, 42, 5] },
  bike_rack_b: { w: 46, h: 20, a: [0.5, 0.95], c: [2, 13, 42, 5] },
  bike_rack_c: { w: 46, h: 20, a: [0.5, 0.95], c: [2, 13, 42, 5] },
  bike_rack_v: { w: 16, h: 38, a: [0.5, 0.9737], c: [2, 6, 12, 30] },
  bike_rack_v_b: { w: 16, h: 38, a: [0.5, 0.9737], c: [2, 6, 12, 30] },
  fountain_lg: { w: 72, h: 54, a: [0.5, 0.9815], c: [3, 24, 66, 28] },
  statue: { w: 48, h: 74, a: [0.5, 0.9459], c: [6, 58, 36, 13] },   // Harbor Park's green
  wayfinder: { w: 14, h: 32, a: [0.5, 0.9688], c: [4, 27, 6, 4] },
  // district dress (docs/CITY_DESIGN.md, "Districts"): lamps with the same pole and base as `lamp`, Legal Lane's
  // heritage lamp, the Insurance Quarter's hanging baskets, the main street's banners; the Financial District's
  // bollards and Civic Center's flagpoles at their doors; a round seat under the tree-ring squares' trees
  lamp_iron: { w: 24, h: 46, a: [0.5, 0.9348], c: [9, 39, 6, 4] },
  lamp_basket: { w: 24, h: 46, a: [0.5, 0.9348], c: [9, 39, 6, 4] },
  lamp_banner: { w: 24, h: 46, a: [0.5, 0.9348], c: [9, 39, 6, 4] },
  dbollard: { w: 10, h: 15, a: [0.5, 0.9333], c: [2, 10, 6, 3] },
  flagpole: { w: 20, h: 60, a: [0.5, 0.9667], c: [4, 53, 8, 4] },
  tree_seat: { w: 44, h: 52, a: [0.5, 0.9808], c: [3, 36, 38, 14] },
  ...STREET_META, // stalls, tubs and lawn things (world/streetset.js)
};
export const LAMPS = new Set(['lamp', 'lamp_iron', 'lamp_basket', 'lamp_banner']);
// Which way a seat faces (the way its sitter looks), and what a bike rack is. tests/world/props.test.mjs checks
// every bench against the tile in front of it, and that every rack serves a door, a tram stop or a gate.
export const BENCH_FACING = { bench: 's', bench_n: 'n', bench_w: 'w', bench_e: 'e', bench_v: 'w' };
export const isBikeRack = (n) => n.startsWith('bike_rack');
export const RACKS_H = ['bike_rack', 'bike_rack_b', 'bike_rack_c'], RACKS_V = ['bike_rack_v', 'bike_rack_v_b'];
export const BUILDING_META = {
  bank: { w: 128, h: 144, fp: [0, 12, 128, 112], door: [64, 144, 20, 32] },
  clinic: { w: 112, h: 120, fp: [0, 10, 112, 108], door: [56, 120, 28, 33] },
  insurer: { w: 112, h: 152, fp: [0, 10, 112, 140], door: [56, 152, 32, 21] },
  lawfirm: { w: 96, h: 136, fp: [0, 8, 96, 118], door: [64, 136, 20, 22] },
  hq: { w: 128, h: 128, fp: [0, 10, 128, 116], door: [64, 128, 24, 32] },
  cafe: { w: 96, h: 104, fp: [0, 8, 96, 94], door: [73, 104, 18, 36] },
  apartments: { w: 112, h: 160, fp: [0, 10, 112, 148], door: [56, 160, 24, 14] },
  // one building per business (tools/art/bld_*.py, docs/BUILDINGS_PLAN.md)
  co_larchmont: { w: 128, h: 124, fp: [0, 12, 128, 106], door: [64, 124, 18, 34] },
  co_harborview: { w: 128, h: 144, fp: [0, 14, 128, 104], door: [64, 144, 19, 22] },
  co_pellham: { w: 128, h: 172, fp: [0, 34, 128, 118], door: [64, 172, 17, 23] },
  co_tessellate: { w: 128, h: 144, fp: [0, 8, 128, 132], door: [81, 144, 24, 22] },
  co_pellcounty: { w: 128, h: 144, fp: [0, 14, 128, 116], door: [64, 144, 20, 24] },
  co_brightwater: { w: 112, h: 128, fp: [0, 10, 112, 114], door: [72, 128, 18, 36] },
  co_summit: { w: 112, h: 144, fp: [0, 14, 112, 126], door: [56, 144, 24, 22] },
  co_halvorsen: { w: 112, h: 140, fp: [0, 12, 112, 126], door: [19, 140, 18, 24] },
  co_ridgeview: { w: 112, h: 176, fp: [0, 20, 112, 154], door: [56, 176, 22, 24] },
  co_meridian: { w: 112, h: 152, fp: [0, 10, 112, 140], door: [44, 152, 18, 33] },
  co_graniteridge: { w: 112, h: 128, fp: [0, 16, 112, 110], door: [34, 128, 22, 28] },
  co_northfield: { w: 112, h: 148, fp: [0, 12, 112, 132], door: [56, 148, 20, 30] },
  co_bayline: { w: 112, h: 160, fp: [0, 30, 112, 126], door: [56, 160, 22, 25] },
  co_corranvale: { w: 96, h: 160, fp: [0, 14, 96, 142], door: [48, 160, 20, 21] },
  co_ashbykerr: { w: 96, h: 160, fp: [0, 10, 96, 120], door: [49, 160, 18, 26] },
};
// The 3D buildings (tools/art/vol) bring their own numbers, measured from the model that drew them: size, the ground they
// cover (fp, its box; solid, the exact shape), the foot of the steps you go in by (door) and the threshold (sill).
export const volMeta = (m) => ({ w: m.w, h: m.h, fp: [m.footprint.x, m.footprint.y, m.footprint.w, m.footprint.h], door: [m.door.x, m.h, m.door.w, m.door.h], sill: [m.sill.x, m.sill.y], solid: m.solid });
for (const [name, m] of Object.entries(BLD)) if (m.door) BUILDING_META[name] = volMeta(m);
export const FOLIAGE = new Set(['tree_round', 'tree_pine', 'bush']);

// Where a building's door is drawn, in world pixels: { x, y, w, h } with x,y its top-left. `m` is the frame's
// meta from the buildings atlas (door = the ground point you enter from; opening = the door as drawn, which is
// up the steps on the bank and the law firm). Art without an opening falls back to the door's size above the
// ground point. The door-opening animation and the walk in both use this, so they line up with the art.
export function doorOpening(m, left, top, door) {
  const o = m && m.opening;
  if (o && o.w && o.h) return { x: left + o.x, y: top + o.y, w: o.w, h: o.h };
  const w = m?.door?.w || 14, h = m?.door?.h || 20;
  return { x: door.x - w / 2, y: door.y - h, w, h };
}

// Where a prop's picture and its base (the part that stands on the ground) sit, in pixels.
export function propBoxes(name, x, y) {
  const m = PROP_META[name]; if (!m) return null;
  const left = x - m.a[0] * m.w, top = y - m.a[1] * m.h;
  return { sprite: { x: left, y: top, w: m.w, h: m.h }, base: { x: left + m.c[0], y: top + m.c[1], w: m.c[2], h: m.c[3] } };
}
// A lot's building: the ground it covers as drawn (no street furniture goes there), the base strip at its
// front that actually blocks you (you can walk behind the rest), and the space in front of the door that must stay clear.
export function lotBoxes(lot) {
  const m = BUILDING_META[lot.style] || BUILDING_META.hq; if (!BUILDING_META[lot.style] && lot.kind !== 'learn') return null;
  const left = Math.round(lot.cx - m.w / 2), top = lot.bottom - m.h;
  const [dx, dy, dw, dh] = m.door, door = { x: left + dx, y: top + dy };
  const footprint = { x: left + m.fp[0], y: top + m.fp[1], w: m.fp[2], h: m.fp[3] };
  if (m.solid) {
    const sill = top + m.sill[1];
    return { footprint, base: footprint, solid: m.solid.map(([x, y, w, h]) => ({ x: left + x, y: top + y, w, h })), sprite: { x: left, y: top, w: m.w, h: m.h },
      apron: { x: door.x - dw / 2 - 8, y: Math.min(sill, door.y - 8), w: dw + 16, h: door.y - Math.min(sill, door.y - 8) + 28 } };
  }
  return {
    footprint,
    base: groundBase(footprint),
    sprite: { x: left, y: top, w: m.w, h: m.h },
    apron: { x: door.x - dw / 2 - 8, y: door.y - dh, w: dw + 16, h: dh + 28 },
  };
}
// The walk-grid tiles a solid box takes (the same rule the city's walk grid uses).
export function blockedTiles(r) {
  const out = [];
  const x0 = Math.floor((r.x - 3) / T), x1 = Math.floor((r.x + r.w + 3) / T), y0 = Math.floor((r.y - 2) / T), y1 = Math.floor((r.y + r.h + 4) / T);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const cx = x * T + 8, cy = y * T + 10;
    if (cx > r.x - 5 && cx < r.x + r.w + 5 && cy > r.y - 3 && cy < r.y + r.h + 5 && x >= 0 && y >= 0 && x < W && y < H) out.push([x, y]);
  }
  return out;
}
export const districtSignBox = (d) => { const w = d.name.length * 4 - 1 + 10, x = d.x * T + 8, y = d.y * T + 14; return { sprite: { x: x - w / 2, y: y - 26, w, h: 26 }, base: { x: x - 2, y: y - 4, w: 4, h: 4 } }; };
export const isPedTile = (n) => n.startsWith('sidewalk') || n.startsWith('crosswalk') || n.startsWith('plaza') || n === 'path' || n === 'floor_wood';
export const overlaps = (a, b, pad = 0) => a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y;

function makePlacer(g, lots) {
  const props = [], dropped = [];
  const furniture = [], foliage = []; // { sprite, base }
  const solid = [], keepClear = [], signs = [], walks = []; // building footprints and sidewalk corners; door fronts and district signs; walks
  const blocked = new Uint8Array(W * H), forbidden = new Uint8Array(W * H); // forbidden: walking lanes, crossings, rails
  for (const lot of lots) { const b = lotBoxes(lot); if (!b) continue; solid.push(b.footprint); keepClear.push(b.apron); blockedTiles(b.footprint).forEach(([x, y]) => { blocked[y * W + x] = 1; }); }
  for (const d of DISTRICTS) { const b = districtSignBox(d); keepClear.push(b.sprite); signs.push(b.sprite); blockedTiles(b.base).forEach(([x, y]) => { blocked[y * W + x] = 1; }); }
  // sidewalk corners where two sidewalks meet stay open for people turning
  for (const r of ROAD_ROWS) for (const c of ROAD_COLS) for (const cy of [r - 2, r + 3]) for (const cx of [c - 2, c + 3]) solid.push({ x: cx * T, y: cy * T, w: 2 * T, h: 2 * T });
  for (const lot of lots) { const b = lotBoxes(lot); if (b) blocked[Math.floor((b.apron.y + b.apron.h - 18) / T) * W + Math.floor((b.apron.x + b.apron.w / 2) / T)] = 0; }

  const ped = (i) => !blocked[i] && isPedTile(g[(i / W) | 0][i % W]);
  // the main pedestrian network: the biggest connected set of sidewalk tiles
  const reach = (start, extra) => {
    const seen = new Uint8Array(W * H); const st = [start]; seen[start] = 1; let n = 0;
    while (st.length) {
      const i = st.pop(); n++;
      const x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx; if (seen[j] || !ped(j) || extra.has(j)) continue; seen[j] = 1; st.push(j);
      }
    }
    return { n, seen };
  };
  let main = null;
  { const done = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) if (ped(i) && !done[i]) { const r = reach(i, new Set()); r.seen.forEach((v, j) => { if (v) done[j] = 1; }); if (!main || r.n > main.n) main = { start: i, n: r.n, seen: r.seen }; } }
  // Does the network stay in one piece without these tiles? It does when the open tiles round them still reach each other,
  // so the search stops as soon as it has met them all (a few steps, not a walk over the whole city).
  const joined = (extra) => {
    const want = new Set();
    for (const i of extra) if (main.seen[i]) for (const d of [1, -1, W, -W]) { const j = i + d; if (j >= 0 && j < W * H && !(d === 1 && j % W === 0) && !(d === -1 && i % W === 0) && main.seen[j] && ped(j) && !extra.has(j)) want.add(j); }
    if (want.size < 2) return true;
    const [first] = want, seen = new Set([first]), q = [first]; want.delete(first);
    for (const i of q) {
      const x = i % W;
      for (const j of [x < W - 1 ? i + 1 : -1, x > 0 ? i - 1 : -1, i + W, i - W]) if (j >= 0 && j < W * H && !seen.has(j) && ped(j) && !extra.has(j)) { seen.add(j); q.push(j); if (want.delete(j) && !want.size) return true; }
    }
    return false;
  };

  const groundOk = (box) => {
    for (let y = Math.floor(box.y / T); y <= Math.floor((box.y + box.h - 1) / T); y++) for (let x = Math.floor(box.x / T); x <= Math.floor((box.x + box.w - 1) / T); x++) {
      const n = g[y]?.[x]; if (!n || n.startsWith('road') || n.startsWith('crosswalk') || n.startsWith('water') || n === 'hedge' || n === 'path') return false;
    }
    return true;
  };
  const shrink = (r, k) => ({ x: r.x + k, y: r.y + k, w: r.w - 2 * k, h: r.h - 2 * k });
  // bed: planted together with what stands in the same bed, so a leaf may lie over a pole; their feet still keep apart
  function fits(name, x, y, bed = false) {
    const b = propBoxes(name, x, y);
    if (!groundOk(b.base)) return (fits.why = 1, null);
    if (solid.some(r => overlaps(b.base, r, 2))) return (fits.why = 2, null);
    if (walks.some(r => overlaps(b.base, r, 1))) return (fits.why = 3, null); // nothing stands on a mid-block walk or a plaza entrance
    const leafy = FOLIAGE.has(name);
    if (keepClear.some(r => overlaps(leafy ? b.base : b.sprite, r))) return (fits.why = 4, null);
    if (signs.some(r => overlaps(shrink(b.sprite, 3), r))) return (fits.why = 5, null); // nothing drawn over a district sign
    if (leafy) {
      if (furniture.some(f => overlaps(b.base, f.base, bed ? 2 : 3) || (!bed && overlaps(shrink(b.sprite, 3), f.sprite)))) return (fits.why = 6, null);
      if (foliage.some(f => overlaps(b.base, f.base, 1))) return (fits.why = 7, null);
    } else {
      const me = shrink(b.sprite, 1);
      if (furniture.some(f => overlaps(me, shrink(f.sprite, 1)))) return (fits.why = 8, null);
      if (foliage.some(f => (!bed && overlaps(me, shrink(f.sprite, 3))) || overlaps(b.base, f.base, bed ? 2 : 3))) return (fits.why = 9, null);
    }
    // never on a walking lane, a crossing or the rails
    if (blockedTiles(b.base).some(([tx, ty]) => forbidden[ty * W + tx])) return (fits.why = 10, null);
    // must not cut the sidewalk network or wall off a door
    const tiles = blockedTiles(b.base).map(([tx, ty]) => ty * W + tx).filter(i => ped(i));
    if (tiles.length) {
      const extra = new Set(tiles);
      if (!joined(extra)) return (fits.why = 11, null);
    }
    return { b, tiles };
  }
  function place(name, x, y, nudges = [[0, 0]], extra = {}) {
    if (!PROP_META[name]) { props.push({ name, x, y, ...extra }); return true; }
    for (const [dx, dy] of nudges) {
      const f = fits(name, x + dx, y + dy, extra.bed); if (!f) continue;
      props.push({ name, x: x + dx, y: y + dy, ...extra });
      (FOLIAGE.has(name) ? foliage : furniture).push(f.b);
      for (const i of f.tiles) { main.seen[i] = 0; blocked[i] = 1; }
      return true;
    }
    dropped.push({ name, x, y, why: fits.why });
    return false;
  }
  const avoid = (r) => walks.push(r);
  const forbid = (i) => { forbidden[i] = 1; };
  return { place, fits, avoid, forbid, props, dropped };
}
