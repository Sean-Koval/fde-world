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
//   | A2 Financial  F  F   | B2 PLAZA  HQ  (o)   | C2 Healthcare  H cafe|
//   |======================#=====================#======================|  road 32-34
//   | A3 Insurance  I  I   | B3 Insurance  I  I  | C3 Legal       L  L  |
//   |======================#=====================#======================|  road 48-50
//   +----------------------+---------------------+----------------------+
//
// Tile legend (names from the art contract): grass, grass_flowers, grass_dark (border), sidewalk*, road*, crosswalk_*,
// plaza, plaza_trim, path, water, hedge. Solid tiles: water, hedge, fence_h, fence_v.
import { hash2 } from './util.js';

export const W = 72, H = 55, T = 16;
export const ROAD_ROWS = [13, 32, 49];
export const ROAD_COLS = [22, 47];
export const BLOCKS = { A: 2, B: 27, C: 52 };
export const ZONE_BOTTOM = { 1: 10, 2: 29, 3: 46 };
export const SOLID_TILES = new Set(['water', 'hedge', 'fence_h', 'fence_v']);
export const PED_TILES = new Set(['sidewalk', 'crosswalk_h', 'crosswalk_v', 'plaza', 'plaza_trim', 'path']);

const STYLE_BY_VERTICAL = { 'financial services': 'bank', healthcare: 'clinic', insurance: 'insurer', legal: 'lawfirm', 'public sector': 'bank' };
// Slots per district, nearest-to-plaza first. Each slot = [block, zone, index 0|1].
const DISTRICT_SLOTS = {
  'financial services': [['A', 2, 1], ['A', 1, 1], ['A', 2, 0], ['A', 1, 0]],
  healthcare: [['C', 2, 0], ['C', 1, 0], ['C', 1, 1]],
  insurance: [['B', 3, 0], ['B', 3, 1], ['A', 3, 1], ['A', 3, 0]],
  legal: [['C', 3, 0], ['C', 3, 1]],
  'public sector': [['B', 1, 0]],
};
const DECOR_SLOTS = [['C', 2, 1, 'cafe_a']];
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

  // grass variety
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (hash2(x, y) % 9 === 0) g[y][x] = 'grass_flowers';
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
  // sidewalk edges against grass
  const soft = (x, y) => { const n = g[y]?.[x]; return !n || n.startsWith('grass') || n === 'water' || n === 'hedge' || n === 'path'; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (g[y][x] !== 'sidewalk') continue;
    const n = soft(x, y - 1), s = soft(x, y + 1), e = soft(x + 1, y), w = soft(x - 1, y);
    let t = 'sidewalk';
    if (n && e) t = 'sidewalk_corner_ne'; else if (n && w) t = 'sidewalk_corner_nw'; else if (s && e) t = 'sidewalk_corner_se'; else if (s && w) t = 'sidewalk_corner_sw';
    else if (n) t = 'sidewalk_edge_n'; else if (s) t = 'sidewalk_edge_s'; else if (e) t = 'sidewalk_edge_e'; else if (w) t = 'sidewalk_edge_w';
    g[y][x] = t;
  }

  // parks: paths and a pond
  fill(55, 19, 60, 20, 'water'); for (let x = 54; x <= 61; x++) { if (g[21][x].startsWith('grass')) set(x, 21, 'path'); }
  for (let y = 19; y <= 21; y++) set(53, y, 'path'); for (let x = 50; x <= 53; x++) set(x, 21, g[21][x].startsWith('side') ? g[21][x] : 'path');
  for (let x = 4; x <= 17; x++) set(x, 20, 'path');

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

  // ---------------- props
  const props = [];
  const P = (name, x, y, extra = {}) => props.push({ name, x, y, ...extra });
  const doorCols = new Set(lots.map(l => Math.floor(l.cx / T)));
  // lamps along east-west sidewalks (curb side) and north-south sidewalks
  for (const r of ROAD_ROWS) {
    for (let x = 4; x < W - 3; x += 6) {
      if (isRoadCol(x) || sideCols.has(x) || [...doorCols].some(d => Math.abs(d - x) <= 1)) continue;
      P('lamp', x * T + 8, (r - 1) * T + 14, { lamp: true });
      if (r + 3 <= H - 3) P('lamp', x * T + 8, (r + 3) * T + 15, { lamp: true });
    }
  }
  for (const c of ROAD_COLS) for (let y = 20; y < 46; y += 6) {
    if (isRoadRow(y) || sideRows.has(y) || isRoadRow(y + 1)) continue;
    P('lamp', (c - 1) * T + 10, y * T + 14, { lamp: true });
    P('lamp', (c + 3) * T + 6, y * T + 14, { lamp: true });
  }
  // plaza furniture
  P('fountain', 39 * T + 8, 25 * T + 8, { anim: true });
  P('flower_bed', 35 * T + 8, 28 * T + 8); P('flower_bed', 43 * T, 28 * T + 8);
  P('bench', 36 * T + 8, 22 * T + 4); P('bench', 42 * T, 22 * T + 4); P('bench', 39 * T + 8, 28 * T + 12);
  P('tree_round', 29 * T, 28 * T + 12); P('tree_round', 43 * T + 4, 20 * T + 8); P('tree_round', 37 * T, 20 * T + 4);
  P('bin', 37 * T + 4, 24 * T + 12); P('lamp', 36 * T, 26 * T + 12, { lamp: true }); P('lamp', 42 * T + 8, 26 * T + 12, { lamp: true });
  P('coffee_cart', 41 * T + 8, 20 * T + 12); P('planter', 28 * T + 10, 19 * T + 14); P('planter', 36 * T + 2, 19 * T + 14);
  // bus stops, hydrants, mailboxes, benches on sidewalks
  P('bus_stop', 33 * T, 36 * T + 14); P('bus_stop', 61 * T, 17 * T + 14);
  for (const [x, y] of [[19, 12], [28, 16], [44, 31], [52, 35], [27, 47], [70 - 2, 17]]) P('hydrant', x * T + 8, y * T + 14);
  for (const [x, y] of [[18, 31], [53, 12], [28, 47]]) P('mailbox', x * T + 8, y * T + 14);
  for (const [x, y] of [[14, 17], [57, 36], [40, 31]]) P('bench', x * T + 8, y * T + 14);
  for (const [x, y] of [[12, 17], [59, 36], [42, 31], [6, 12]]) P('bin', x * T + 6, y * T + 14);
  // parks above zone-2 buildings: financial pines (west), healthcare round trees + pond (east)
  for (const [x, y] of [[3, 19], [7, 18], [12, 19], [16, 18], [19, 19]]) P('tree_pine', x * T + 8, y * T + 14);
  P('bench', 10 * T + 8, 21 * T + 12); P('bench', 14 * T, 21 * T + 12);
  for (const [x, y] of [[54, 18], [62, 18], [66, 19], [68, 21], [64, 22]]) P('tree_round', x * T + 8, y * T + 14);
  P('bench', 57 * T + 8, 22 * T + 12); P('flower_bed', 65 * T, 21 * T + 10);
  P('bush', 61 * T + 8, 22 * T + 14);
  // zone-3 strip and zone-1 backs: trees and bushes
  for (const b of ['A', 'B', 'C']) { const x0 = BLOCKS[b]; P('bush', (x0 + 9) * T, 10 * T + 14); P('bush', (x0 + 9) * T, 46 * T + 14); }
  P('bush', 61 * T + 8, 29 * T + 14);
  // border trees
  for (let x = 1; x < W - 1; x += 2) {
    if (isRoadCol(x) || isRoadCol(x + 1)) continue;
    const k = hash2(x, 3) % 3;
    P(k ? 'tree_round' : 'tree_pine', x * T + 8 + ((hash2(x, 1) % 5) - 2), 1 * T + 12);
    if (!isRoadCol(x)) P(k === 1 ? 'tree_pine' : 'tree_round', x * T + 8 + ((hash2(x, 9) % 5) - 2), 54 * T + 10);
  }
  for (let y = 3; y < H - 2; y += 2) {
    if (isRoadRow(y) || isRoadRow(y + 1) || sideRows.has(y)) continue;
    P(hash2(1, y) % 2 ? 'tree_round' : 'tree_pine', 1 * T, y * T + 14);
    P(hash2(70, y) % 2 ? 'tree_round' : 'tree_pine', 70 * T + 16, y * T + 14);
  }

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

  return { W, H, T, ground: g, lots, props, lanes, crosswalks, intersections, districts: DISTRICTS };
}
