// The city, designed in code. 72 x 55 tiles of 16 px. A 3x3 grid of blocks cut by three east-west roads and
// two north-south roads; the centre block is the plaza with the player's HQ and a fountain.
//
//   cols 0-1 / 70-71 and rows 0-1 / 53-54: tree border
//   blocks:  A = cols 2-19   B = cols 27-44   C = cols 52-69
//   zones:   1 = rows 2-10   2 = rows 18-29   3 = rows 37-46   (buildings stand on the bottom row of a zone and face south)
//   roads:   rows 13-15, 32-34, 49-51 (east-west); cols 22-24, 47-49 (north-south); 2-tile sidewalks on both sides
//
//   +----------------------+---------------------+----------------------+
//   | A1 Financial  F  F   | B1 Civic  CIV LEARN | C1 Healthcare  H  H  |
//   |======================#=====================#======================|  road 13-15
//   | A2 Financial  F  F   | B2 PLAZA  HQ  (o)   | C2 Healthcare  H  H  |
//   |======================#=====================#======================|  road 32-34
//   | A3 Insurance  I  I   | B3 Insurance  I  I  | C3 Legal       L  L  |
//   |======================#=====================#======================|  road 48-50
//   +----------------------+---------------------+----------------------+
//
// Tile legend (names from the art contract): grass, grass_lush, grass_flowers, grass_dark (border), sidewalk* (edges,
// curb ramps, tree pits), road* (curbs, stop lines), crosswalk_*, plaza, plaza_trim, path, water* (coping), hedge.
// Solid tiles: water*, hedge, fence_h, fence_v.
//
// Walking: paved mid-block walks cut between twin buildings, the park paths join the sidewalks at both ends, and
// the plaza opens to the curb on all four sides, so any door reaches any other along sidewalks and crossings.
import { hash2 } from './util.js';
import { groundBase } from './occlude.js';

export const W = 72, H = 55, T = 16;
export const ROAD_ROWS = [13, 32, 49];
export const ROAD_COLS = [22, 47];
export const BLOCKS = { A: 2, B: 27, C: 52 };
export const ZONE_BOTTOM = { 1: 10, 2: 29, 3: 46 };
export const SOLID_TILES = new Set(['water', 'hedge', 'fence_h', 'fence_v', ...[...Array(15)].map((_, m) => 'water_' + [...'nsew'].filter((_, i) => (m + 1) >> i & 1).join(''))]);
export const PED_TILES = new Set(['sidewalk', 'crosswalk_h', 'crosswalk_v', 'plaza', 'plaza_trim', 'path']);

const STYLE_BY_VERTICAL = { 'financial services': 'bank', healthcare: 'clinic', insurance: 'insurer', legal: 'lawfirm', 'public sector': 'bank' };
// Slots per district, nearest-to-plaza first. Each slot = [block, zone, index 0|1].
const DISTRICT_SLOTS = {
  'financial services': [['A', 2, 1], ['A', 1, 1], ['A', 2, 0], ['A', 1, 0]],
  healthcare: [['C', 2, 0], ['C', 1, 0], ['C', 1, 1], ['C', 2, 1]],
  insurance: [['B', 3, 0], ['B', 3, 1], ['A', 3, 1], ['A', 3, 0]],
  legal: [['C', 3, 0], ['C', 3, 1]],
  'public sector': [['B', 1, 0]],
};
const DECOR_SLOTS = [];
// The Learning Center stands on the plaza's north side, a short walk from HQ.
export const LEARN_SLOT = ['B', 1, 1];
export const DISTRICTS = [
  { name: 'Financial District', vertical: 'financial services', x: 17, y: 18, color: '#f2c14e' },
  { name: 'Health Row', vertical: 'healthcare', x: 50, y: 18, color: '#6fd0c4' },
  { name: 'Insurance Quarter', vertical: 'insurance', x: 17, y: 37, color: '#e8866b' },
  { name: 'Legal Lane', vertical: 'legal', x: 50, y: 37, color: '#b49ae8' },
  { name: 'Civic Center', vertical: 'public sector', x: 27, y: 12, color: '#7fa8e8' },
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
  for (const c of companies) (byVertical[c.vertical] = byVertical[c.vertical] || []).push(c);
  for (const [vert, list] of Object.entries(byVertical)) {
    const slots = DISTRICT_SLOTS[vert] || [];
    list.sort((a, b) => a.tier - b.tier || a.id.localeCompare(b.id));
    list.forEach((co, i) => {
      const s = slots[i]; if (!s) { console.warn('[world] no slot for', co.id); return; }
      const [block, zone, idx] = s; used.add(s.join());
      const style = STYLE_BY_VERTICAL[vert] || 'bank';
      lots.push({ kind: 'company', company: co, id: co.id, style, variant: i % 2 ? 'b' : 'a', cx: slotCenterX(block, idx), bottom: (ZONE_BOTTOM[zone] + 1) * T, block, zone });
    });
  }
  for (const [block, zone, idx, name] of DECOR_SLOTS) {
    const [style, variant] = name.split('_');
    lots.push({ kind: 'decor', style, variant, cx: slotCenterX(block, idx), bottom: (ZONE_BOTTOM[zone] + 1) * T, block, zone });
  }
  lots.push({ kind: 'hq', style: 'hq', variant: 'a', cx: 32 * T, bottom: 26 * T, block: 'B', zone: 2 });
  { const [block, zone, idx] = LEARN_SLOT; lots.push({ kind: 'learn', id: 'learn', style: 'learn', variant: 'b', cx: slotCenterX(block, idx), bottom: (ZONE_BOTTOM[zone] + 1) * T, block, zone }); }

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
  const sideRows = new Set(); for (const r of ROAD_ROWS) { sideRows.add(r - 2); sideRows.add(r - 1); for (const k of [r + 3, r + 4]) if (k <= H - 3) sideRows.add(k); }
  const sideCols = new Set(); for (const c of ROAD_COLS) { sideCols.add(c - 2); sideCols.add(c - 1); sideCols.add(c + 3); sideCols.add(c + 4); }
  const yTop = ROAD_ROWS[0] - 2, yBot = Math.max(...sideRows);

  // sidewalks
  for (const y of sideRows) for (let x = 2; x < W - 2; x++) set(x, y, 'sidewalk');
  for (const x of sideCols) for (let y = yTop; y <= yBot; y++) set(x, y, 'sidewalk');
  // plaza (centre block) with trim
  fill(27, 18, 44, 29, 'plaza');
  for (let x = 27; x <= 44; x++) { set(x, 18, 'plaza_trim'); set(x, 29, 'plaza_trim'); }
  for (let y = 18; y <= 29; y++) { set(27, y, 'plaza_trim'); set(44, y, 'plaza_trim'); }
  // roads
  for (const r of ROAD_ROWS) for (let x = 0; x < W; x++) { set(x, r, 'road_curb_n'); set(x, r + 1, 'road_line_h'); set(x, r + 2, 'road_curb_s'); }
  for (const c of ROAD_COLS) for (let y = 0; y < H; y++) {
    if (isRoadRow(y)) { for (let k = 0; k < 3; k++) set(c + k, y, 'road'); continue; }
    set(c, y, 'road_curb_w'); set(c + 1, y, 'road_line_v'); set(c + 2, y, 'road_curb_e');
  }
  // crosswalks: horizontal roads at the vertical sidewalks; vertical roads at the horizontal sidewalks
  const crosswalks = [];
  for (const r of ROAD_ROWS) for (const c of ROAD_COLS) for (const cx of [c - 2, c + 3]) {
    for (let y = r; y <= r + 2; y++) { set(cx, y, 'crosswalk_h'); set(cx + 1, y, 'crosswalk_h'); }
    crosswalks.push({ x: cx * T, y: r * T, w: 2 * T, h: 3 * T, axis: 'h' });
  }
  for (const c of ROAD_COLS) for (const y of [...sideRows].sort((a, b) => a - b)) {
    if (y < yTop || y > yBot) continue;
    for (let k = 0; k < 3; k++) set(c + k, y, 'crosswalk_v');
  }
  for (const c of ROAD_COLS) {
    const rows = [...sideRows].filter(y => y >= yTop && y <= yBot).sort((a, b) => a - b);
    for (let i = 0; i < rows.length; i++) {
      const y0 = rows[i]; let y1 = y0; while (rows.includes(y1 + 1)) { y1++; i++; }
      crosswalks.push({ x: c * T, y: y0 * T, w: 3 * T, h: (y1 - y0 + 1) * T, axis: 'v' });
    }
  }
  // ---------------- parks, mid-block walks and plaza entrances (laid before the sidewalk edges are cut)
  // Financial park (A2): a gravel walk behind the banks, joined to the sidewalk at both ends and by a cut-through,
  // so it makes a loop with the street.
  for (let x = 3; x <= 19; x++) set(x, 20, 'path');
  for (const x of [3, 11]) for (let y = 18; y <= 19; y++) set(x, y, 'path');
  // Mid-block walks: where two buildings in a block leave a gap of two tiles or more, a paved walk runs through the
  // block from the sidewalk behind it to the sidewalk in front, so you can cut between streets on foot.
  const walkways = [];
  for (const [zone, y0, y1] of [[2, 18, 29], [3, 37, 46]]) for (const [bk, x0] of Object.entries(BLOCKS)) {
    if (bk === 'B' && zone === 2) continue; // the plaza
    const fps = lots.filter(l => l.block === bk && l.zone === zone).map(l => lotBoxes(l)?.footprint).filter(Boolean);
    const free = (x) => fps.every(r => x * T + 8 <= r.x - 5 || x * T + 8 >= r.x + r.w + 5);
    const run = []; for (let x = x0 + 5; x <= x0 + 13; x++) if (free(x)) run.push(x);
    const mid = run.filter(x => run.includes(x + 1) || run.includes(x - 1));
    if (mid.length < 2) continue;
    const c = mid.includes(x0 + 8) && mid.includes(x0 + 9) ? x0 + 8 : mid[Math.floor((mid.length - 2) / 2)];
    fill(c, y0, c + 1, y1, 'sidewalk');
    walkways.push({ x: c * T, y: y0 * T, w: 2 * T, h: (y1 - y0 + 1) * T });
  }
  // Health Row park (C2): a pond garden west of the walk, ringed by a gravel path that meets the street and the walk.
  const cWalk = walkways.find(w => w.y === 18 * T && w.x > BLOCKS.C * T);
  const pondEast = cWalk ? cWalk.x / T - 2 : 60;
  fill(55, 19, pondEast, 20, 'water');
  for (let y = 18; y <= 21; y++) set(53, y, 'path');
  for (let x = 52; x <= pondEast + 1; x++) if (g[21][x].startsWith('grass')) set(x, 21, 'path');
  if (!cWalk) for (let y = 18; y <= 20; y++) set(pondEast + 1, y, 'path');
  // Plaza entrances: the flagstones run out through a gap in the granite trim to the curb on all four sides.
  const plazaGates = [[38, 16, 40, 18], [38, 29, 40, 31], [44, 24, 46, 26], [25, 26, 27, 28]];
  for (const [x0, y0, x1, y1] of plazaGates) fill(x0, y0, x1, y1, 'plaza');

  // sidewalk edges against grass and water; curb ramps with tactile strips where a sidewalk meets a crosswalk
  const soft = (x, y) => { const n = g[y]?.[x]; return !n || n.startsWith('grass') || n.startsWith('water') || n === 'hedge'; };
  const xing = (x, y) => !!g[y]?.[x]?.startsWith('crosswalk');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (g[y][x] !== 'sidewalk') continue;
    const n = soft(x, y - 1), s = soft(x, y + 1), e = soft(x + 1, y), w = soft(x - 1, y);
    let t = 'sidewalk', edge = '';
    if (n && e) t = 'sidewalk_corner_ne'; else if (n && w) t = 'sidewalk_corner_nw'; else if (s && e) t = 'sidewalk_corner_se'; else if (s && w) t = 'sidewalk_corner_sw';
    else if (n) { t = 'sidewalk_edge_n'; edge = 'n'; } else if (s) { t = 'sidewalk_edge_s'; edge = 's'; } else if (e) { t = 'sidewalk_edge_e'; edge = 'e'; } else if (w) { t = 'sidewalk_edge_w'; edge = 'w'; }
    const ramp = [xing(x, y - 1) && 'n', xing(x, y + 1) && 's', xing(x + 1, y) && 'e', xing(x - 1, y) && 'w'].filter(Boolean).join('');
    if (ramp && ramp.length <= 2 && ramp !== 'ns' && ramp !== 'ew' && (t === 'sidewalk' || edge)) t = 'sidewalk_ramp_' + ramp + (edge ? '_edge_' + edge : '');
    g[y][x] = t;
  }
  // pond coping
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (g[y][x] !== 'water') continue;
    const dry = (a, b) => !g[b]?.[a]?.startsWith('water');
    const sides = [dry(x, y - 1) && 'n', dry(x, y + 1) && 's', dry(x + 1, y) && 'e', dry(x - 1, y) && 'w'].filter(Boolean).join('');
    if (sides) g[y][x] = 'water_' + sides;
  }
  // stop lines on the approach lane just before each crosswalk into an intersection (traffic drives on the right)
  for (const r of ROAD_ROWS) for (const c of ROAD_COLS) {
    if (g[r][c + 5] === 'road_curb_n') g[r][c + 5] = 'road_stop_n_w';           // westbound, top lane
    if (g[r + 2][c - 3] === 'road_curb_s') g[r + 2][c - 3] = 'road_stop_s_e';   // eastbound, bottom lane
    let y = r - 1; while (g[y]?.[c]?.startsWith('crosswalk')) y--;
    if (g[y]?.[c] === 'road_curb_w') g[y][c] = 'road_stop_w_s';                  // southbound, left lane
    y = r + 3; while (g[y]?.[c + 2]?.startsWith('crosswalk')) y++;
    if (g[y]?.[c + 2] === 'road_curb_e') g[y][c + 2] = 'road_stop_e_n';          // northbound, right lane
  }

  // ---------------- props
  // Every prop goes through place(), which checks it against what is already there (see makePlacer below):
  // no two pieces of street furniture overlap, nothing stands on a road, a crosswalk, a sidewalk corner, a
  // building or in front of a door, and nothing cuts the pedestrian network in two. A spot that clashes is
  // nudged along the sidewalk; if no nearby spot works the prop is dropped (listed in city.dropped).
  const pl = makePlacer(g, lots);
  // nothing stands on the walks, the plaza entrances or the sidewalk tiles where the walks come out
  for (const w of walkways) pl.avoid({ x: w.x, y: w.y - T, w: w.w, h: w.h + 2 * T });
  for (const [x0, y0, x1, y1] of plazaGates) pl.avoid({ x: x0 * T, y: y0 * T, w: (x1 - x0 + 1) * T, h: (y1 - y0 + 1) * T });
  const along = [[0, 0], [16, 0], [-16, 0], [32, 0], [-32, 0], [48, 0], [-48, 0]];
  const near = [[0, 0], [16, 0], [-16, 0], [32, 0], [-32, 0]];
  const down = [[0, 0], [0, 16], [0, -16], [0, 32], [0, -32], [0, 48], [0, -48]];
  const around = [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8], [16, 0], [-16, 0], [0, 16], [0, -16], [16, 16], [-16, 16], [16, -16], [-16, -16]];
  const place = (name, x, y, nudges = along, extra = {}) => pl.place(name, x, y, nudges, extra);
  // a street tree stands in a square pit cut into the curb row of the sidewalk
  const streetTree = (x, y, nudges = near) => {
    if (!pl.place('tree_round', x, y, nudges, { street: true })) return false;
    const p = pl.props[pl.props.length - 1], tx = Math.floor(p.x / T), ty = Math.floor((p.y - 2) / T);
    if (g[ty]?.[tx] === 'sidewalk') g[ty][tx] = 'sidewalk_pit';
    return true;
  };
  const curbN = (r) => (r - 1) * T + 14, curbS = (r) => (r + 3) * T + 15;
  const treeN = (r) => (r - 1) * T + 12, treeS = (r) => (r + 3) * T + 12;
  const hasSouth = (r) => r + 4 <= H - 3;

  // plaza first: it is laid out by hand and everything else fits round it
  place('fountain', 39 * T + 8, 25 * T + 8, around, { anim: true });
  place('flower_bed', 36 * T + 8, 28 * T + 8, around); place('flower_bed', 42 * T + 8, 28 * T + 8, around);
  place('bench', 36 * T + 8, 22 * T + 4, around); place('bench', 42 * T, 22 * T + 4, around);
  place('tree_round', 29 * T, 28 * T + 12, around); place('tree_round', 36 * T + 8, 20 * T + 4, around);
  place('bin', 37 * T + 4, 24 * T + 12, around);
  place('lamp', 36 * T, 26 * T + 12, around, { lamp: true }); place('lamp', 42 * T + 8, 26 * T + 12, around, { lamp: true });
  place('coffee_cart', 42 * T, 20 * T + 12, around);
  place('planter', 30 * T + 8, 28 * T + 14, around); place('planter', 34 * T + 8, 28 * T + 14, around);
  // bus stops
  place('bus_stop', 33 * T, 36 * T + 14); place('bus_stop', 57 * T + 8, 17 * T + 14);
  // Street furniture keeps a steady rhythm along the curb row (the back row, where people walk and doors open,
  // stays clear): one lamp about every nine tiles, staggered against the far side of the street, with street trees
  // in pits between them and a bench, bin, hydrant or mailbox in the gaps. Relative to a block (k = 0..17, doors
  // at about 4.5 and 13.5):
  //   building side: lamp 1, hydrant 6 (or none), tree 8 (only where no walk runs between the buildings), lamp 10, bench 16
  //   open side:     tree 2, lamp 5, bench 7 + bin, tree 10, hydrant or mailbox 12, lamp 14, tree 17
  const mailboxAt = new Set(['13:A', '32:C', '49:B', '13:C', '32:A']);
  const walkAt = (x0, r) => walkways.some(w => w.x >= x0 * T && w.x < (x0 + 18) * T && Math.abs((w.y + w.h) / T - (r - 2)) <= 1);
  ROAD_ROWS.forEach((r, ri) => Object.entries(BLOCKS).forEach(([bk, x0], si) => {
    const at = (k) => (x0 + k) * T + 8;
    const hydrantNorth = (ri + si) % 2 === 0 || !hasSouth(r);
    for (const k of [1, 10]) place('lamp', at(k), curbN(r), along, { lamp: true });
    if (hydrantNorth) place('hydrant', at(6), curbN(r));
    if (!walkAt(x0, r)) streetTree(at(8), treeN(r), [[0, 0], [16, 0], [-16, 0]]);
    place('bench', (x0 + 16) * T + 8, curbN(r) - 1, [[0, 0], [-8, 0], [-16, 0], [8, 0]]);
    if (!hasSouth(r)) { if (mailboxAt.has(`${r}:${bk}`)) place('mailbox', (x0 + 9) * T + 14, curbN(r), [[0, 0], [2, 0], [-2, 0], [-16, 0], [16, 0]]); return; }
    for (const k of [5, 14]) place('lamp', at(k), curbS(r), along, { lamp: true });
    if (place('bench', (x0 + 7) * T + 8, curbS(r) - 1, [[0, 0], [8, 0], [-8, 0]])) place('bin', (x0 + 8) * T + 14, curbS(r), [[0, 0], [4, 0]]);
    for (const k of [2, 10, 17]) streetTree(at(k), treeS(r));
    if (!hydrantNorth) place('hydrant', at(12), curbS(r));
    else if (mailboxAt.has(`${r}:${bk}`)) place('mailbox', at(12), curbS(r));
  }));
  // and down both sides of the north-south roads: lamps alternate sides every four tiles, trees fill the other side
  for (const c of ROAD_COLS) for (const [y0, y1] of [[18, 29], [37, 46]]) {
    const xs = [(c - 1) * T + 8, (c + 3) * T + 8];
    for (let y = y0 + 1, i = 0; y <= y1; y += 4, i++) {
      place('lamp', xs[i % 2] + (i % 2 ? -2 : 2), y * T + 14, down, { lamp: true });
      streetTree(xs[(i + 1) % 2], y * T + 12, [[0, 0], [0, 16], [0, -16]]);
    }
  }
  for (const c of ROAD_COLS) { place('hydrant', (c - 1) * T + 8, 44 * T + 14, down); place('hydrant', (c + 3) * T + 8, 21 * T + 14, down); }
  place('bin', 6 * T + 6, 12 * T + 14);
  // Financial park (A2): pines along the gravel walk, benches facing it
  place('bench', 7 * T + 8, 19 * T + 12, around); place('bench', 14 * T, 19 * T + 12, around);
  for (const [x, y] of [[5, 18.6], [9.5, 18.9], [12, 18.6], [2, 18.6]]) place('tree_pine', x * T + 8, y * T + 14, around);
  place('bush', 10 * T, 18 * T + 10, around); place('bush', 17 * T + 4, 19 * T + 14, around);
  // Health Row park (C2): pond garden west of the walk, a small grove and a flower bed east of it
  for (const [x, y] of [[52, 20.6], [64, 18.5], [68, 18.6], [66, 21.2], [69, 21.5]]) place('tree_round', x * T + 8, y * T + 14, around);
  place('bench', 63 * T + 8, 21 * T + 12, around);
  place('flower_bed', 66 * T, 19 * T + 12, around);
  // foundation planting: a shrub on the lawn at each front corner of a building, where the lawn has room
  for (const lot of lots) {
    const b = lotBoxes(lot); if (!b) continue;
    const yb = b.footprint.y + b.footprint.h - 4;
    for (const x of [b.footprint.x - 13, b.footprint.x + b.footprint.w + 13]) {
      if (!g[Math.floor(yb / T)]?.[Math.floor(x / T)]?.startsWith('grass')) continue;
      place('bush', x, yb, [[0, 0], [0, -8], [0, -16]]);
    }
  }
  // zone-1 backs: a bush between the buildings
  for (const b of ['A', 'B', 'C']) { const x0 = BLOCKS[b]; place('bush', (x0 + 9) * T, 10 * T + 14, around); }
  // border trees
  for (let x = 1; x < W - 1; x += 2) {
    if (isRoadCol(x) || isRoadCol(x + 1)) continue;
    const k = hash2(x, 3) % 3;
    place(k ? 'tree_round' : 'tree_pine', x * T + 8 + ((hash2(x, 1) % 5) - 2), 1 * T + 12, [[0, 0]]);
    place(k === 1 ? 'tree_pine' : 'tree_round', x * T + 8 + ((hash2(x, 9) % 5) - 2), 54 * T + 10, [[0, 0]]);
  }
  for (let y = 3; y < H - 2; y += 2) {
    if (isRoadRow(y) || isRoadRow(y + 1) || sideRows.has(y)) continue;
    place(hash2(1, y) % 2 ? 'tree_round' : 'tree_pine', 1 * T, y * T + 14, [[0, 0]]);
    place(hash2(70, y) % 2 ? 'tree_round' : 'tree_pine', 70 * T + 16, y * T + 14, [[0, 0]]);
  }
  const props = pl.props;

  // ---------------- traffic lanes
  const lanes = [];
  for (const r of ROAD_ROWS) {
    lanes.push({ axis: 'h', dir: -1, at: (r + 0.5) * T });
    lanes.push({ axis: 'h', dir: 1, at: (r + 2.5) * T });
  }
  for (const c of ROAD_COLS) {
    lanes.push({ axis: 'v', dir: 1, at: (c + 0.5) * T });
    lanes.push({ axis: 'v', dir: -1, at: (c + 2.5) * T });
  }
  const intersections = [];
  for (const r of ROAD_ROWS) for (const c of ROAD_COLS) intersections.push({ x: c * T, y: r * T, w: 3 * T, h: 3 * T });

  return { W, H, T, ground: g, lots, props, dropped: pl.dropped, lanes, crosswalks, intersections, districts: DISTRICTS };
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
  planter: { w: 18, h: 14, a: [0.5, 1], c: [1, 6, 16, 7] },
};
export const BUILDING_META = {
  bank: { w: 128, h: 144, fp: [0, 12, 128, 112], door: [64, 144, 20, 32] },
  clinic: { w: 112, h: 120, fp: [0, 10, 112, 108], door: [56, 120, 28, 33] },
  insurer: { w: 112, h: 152, fp: [0, 10, 112, 140], door: [56, 152, 32, 21] },
  lawfirm: { w: 96, h: 136, fp: [0, 8, 96, 118], door: [64, 136, 20, 22] },
  hq: { w: 128, h: 128, fp: [0, 10, 128, 116], door: [64, 128, 24, 32] },
  cafe: { w: 96, h: 104, fp: [0, 8, 96, 94], door: [73, 104, 18, 36] },
  apartments: { w: 112, h: 160, fp: [0, 10, 112, 148], door: [56, 160, 24, 14] },
};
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
  const m = BUILDING_META[lot.kind === 'learn' ? 'hq' : lot.style]; if (!m) return null;
  const left = Math.round(lot.cx - m.w / 2), top = lot.bottom - m.h;
  const [dx, dy, dw, dh] = m.door, door = { x: left + dx, y: top + dy };
  const footprint = { x: left + m.fp[0], y: top + m.fp[1], w: m.fp[2], h: m.fp[3] };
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
export const isPedTile = (n) => n.startsWith('sidewalk') || n.startsWith('crosswalk') || n.startsWith('plaza') || n === 'path';
export const overlaps = (a, b, pad = 0) => a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y;

function makePlacer(g, lots) {
  const props = [], dropped = [];
  const furniture = [], foliage = []; // { sprite, base }
  const solid = [], keepClear = [], signs = [], walks = []; // building footprints and sidewalk corners; door fronts and district signs; walks
  const blocked = new Uint8Array(W * H);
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
  let mainN = main.n;

  const groundOk = (box) => {
    for (let y = Math.floor(box.y / T); y <= Math.floor((box.y + box.h - 1) / T); y++) for (let x = Math.floor(box.x / T); x <= Math.floor((box.x + box.w - 1) / T); x++) {
      const n = g[y]?.[x]; if (!n || n.startsWith('road') || n.startsWith('crosswalk') || n.startsWith('water') || n === 'hedge' || n === 'path') return false;
    }
    return true;
  };
  const shrink = (r, k) => ({ x: r.x + k, y: r.y + k, w: r.w - 2 * k, h: r.h - 2 * k });
  function fits(name, x, y) {
    const b = propBoxes(name, x, y);
    if (!groundOk(b.base)) return null;
    if (solid.some(r => overlaps(b.base, r, 2))) return null;
    if (walks.some(r => overlaps(b.base, r, 1))) return null; // nothing stands on a mid-block walk or a plaza entrance
    const leafy = FOLIAGE.has(name);
    if (keepClear.some(r => overlaps(leafy ? b.base : b.sprite, r))) return null;
    if (signs.some(r => overlaps(shrink(b.sprite, 3), r))) return null; // nothing drawn over a district sign
    if (leafy) {
      if (furniture.some(f => overlaps(b.base, f.base, 3) || overlaps(shrink(b.sprite, 3), f.sprite))) return null;
      if (foliage.some(f => overlaps(b.base, f.base, 1))) return null;
    } else {
      const me = shrink(b.sprite, 1);
      if (furniture.some(f => overlaps(me, shrink(f.sprite, 1)))) return null;
      if (foliage.some(f => overlaps(me, shrink(f.sprite, 3)) || overlaps(b.base, f.base, 3))) return null;
    }
    // must not cut the sidewalk network or wall off a door
    const tiles = blockedTiles(b.base).map(([tx, ty]) => ty * W + tx).filter(i => ped(i));
    if (tiles.length) {
      const extra = new Set(tiles);
      let start = main.start; if (extra.has(start) || !ped(start)) { start = -1; for (let i = 0; i < W * H; i++) if (main.seen[i] && ped(i) && !extra.has(i)) { start = i; break; } }
      const lost = tiles.filter(i => main.seen[i]).length;
      const r = reach(start, extra);
      if (r.n !== mainN - lost) return null;
    }
    return { b, tiles };
  }
  function place(name, x, y, nudges = [[0, 0]], extra = {}) {
    if (!PROP_META[name]) { props.push({ name, x, y, ...extra }); return true; }
    for (const [dx, dy] of nudges) {
      const f = fits(name, x + dx, y + dy); if (!f) continue;
      props.push({ name, x: x + dx, y: y + dy, ...extra });
      (FOLIAGE.has(name) ? foliage : furniture).push(f.b);
      for (const i of f.tiles) { if (main.seen[i]) { main.seen[i] = 0; mainN--; } blocked[i] = 1; }
      if (!main.seen[main.start]) for (let i = 0; i < W * H; i++) if (main.seen[i]) { main.start = i; break; }
      return true;
    }
    dropped.push({ name, x, y });
    return false;
  }
  const avoid = (r) => walks.push(r);
  return { place, avoid, props, dropped };
}
