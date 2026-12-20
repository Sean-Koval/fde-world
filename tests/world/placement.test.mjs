// Street furniture that makes sense (docs/CITY_DESIGN.md): in the city and in Harbor Park, every bench faces
// somewhere you can stand (paving or a lawn, not a wall, a planting strip, the rails or another prop) or a view over water, and on a
// promenade it faces out to the walking lane on its own side; every bike rack serves something (a door, a tram stop),
// and bikes are only ever drawn in racks, which match the walk they stand on; every square and tram stop has a map post
// nearby; the plaza's fountain sits where its axes cross, ringed by benches facing it; each district's lamps and
// signature props are its own.
//   node tests/world/placement.test.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { buildCity, PROP_META, BENCH_FACING, isBikeRack, RACKS_V, RACKS_H, LAMPS, DISTRICT_OF, MAIN_STREET, lotBoxes, propBoxes, blockedTiles, isPedTile, ROAD_COLS, ROAD_ROWS, T } from '../../game/src/world/citymap.js';
import { buildPark } from '../../game/src/world/parkmap.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const index = JSON.parse(readFileSync(path.join(ROOT, 'game/src/data/index.json'), 'utf8'));
const cos = index.scenarios.map(s => ({ id: s.id, vertical: s.vertical, tier: s.tier, company: s.company }));
let fails = 0, checks = 0;
const check = (ok, msg) => { checks++; if (!ok) { fails++; console.error('FAIL', msg); } };
const where = (p) => `${p.name} at tile ${(p.x / T).toFixed(1)},${(p.y / T).toFixed(1)}`;
const STEP = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] };

function run(label, map, opts = {}) {
  const g = map.ground, W = map.W, H = map.H;
  const props = map.props.filter(p => PROP_META[p.name]);
  const solid = new Uint8Array(W * H); // building footprints and every prop's base
  for (const l of map.lots) { const b = lotBoxes(l); if (b) for (const [x, y] of blockedTiles(b.footprint)) solid[y * W + x] = 1; }
  const owner = new Map();
  for (const p of props) for (const [x, y] of blockedTiles(propBoxes(p.name, p.x, p.y).base)) { solid[y * W + x] = 1; owner.set(y * W + x, p); }
  const rails = new Set((map.tram?.rails || []).map(([x, y]) => y * W + x));
  const standable = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !solid[y * W + x] && !rails.has(y * W + x) && (isPedTile(g[y][x]) || g[y][x] === 'grass' || g[y][x] === 'grass_flowers');

  // 1. benches face somewhere to stand: the two tiles in front of the seat
  const benches = props.filter(p => p.name in BENCH_FACING);
  for (const p of benches) {
    const f = BENCH_FACING[p.name], [dx, dy] = STEP[f], b = propBoxes(p.name, p.x, p.y).base;
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    // the seat's front edge, then one and two tiles out
    const ex = f === 'e' ? b.x + b.w : f === 'w' ? b.x : cx, ey = f === 's' ? b.y + b.h : f === 'n' ? b.y : cy;
    const front = [1, 2].map(k => [Math.floor((ex + dx * (k * T - 8)) / T), Math.floor((ey + dy * (k * T - 8)) / T)]);
    // (a bench by a railing may look out over the water: that is a view, not a wall)
    const view = (x, y) => (g[y]?.[x] || '').startsWith('water');
    const bad = front.filter(([x, y]) => !standable(x, y) && !view(x, y));
    check(bad.length < 2, `${label}: ${where(p)} faces ${f} at ${bad.map(([x, y]) => `${g[y]?.[x] || 'edge'}${owner.has(y * W + x) ? ' (' + owner.get(y * W + x).name + ')' : ''}`).join(', ')}`);
    // nothing tall stands right in front of the seat (a bin, a lamp, a rack): one tile out must be clear
    const [x1, y1] = front[0], o = owner.get(y1 * W + x1);
    check(!o || o === p, `${label}: ${where(p)} looks straight at ${o ? where(o) : ''}`);
  }
  // 2. on a promenade a bench faces out to the walking lane on its side of the planting strip
  for (const pr of map.promenades || []) for (const p of benches) {
    const tx = Math.floor(p.x / T), ty = Math.floor((p.y - 4) / T);
    const off = pr.axis === 'h' ? ty - pr.at : tx - pr.at, along = pr.axis === 'h' ? tx : ty;
    if (along < pr.from || along > pr.to || (off !== 0 && off !== 2)) continue;
    if (pr.axis === 'h' && (tx >= 27 && tx <= 44 && ty >= 18 && ty <= 29)) continue; // the plaza has its own layout
    const want = pr.axis === 'h' ? (off === 0 ? 'n' : 's') : (off === 0 ? 'w' : 'e');
    check(BENCH_FACING[p.name] === want, `${label}: ${where(p)} on the ${pr.id} promenade faces ${BENCH_FACING[p.name]}, toward the planting strip (want ${want})`);
  }
  // 3. bikes only in racks; every rack serves a door or a tram stop; racks match the walk they stand on
  for (const p of props) check(!/bike/.test(p.name) || isBikeRack(p.name), `${label}: a bike outside a rack: ${where(p)}`);
  const doors = map.lots.map(lotBoxes).filter(Boolean).map(b => ({ x: b.apron.x + b.apron.w / 2, y: b.apron.y + b.apron.h - 18 }));
  const stops = (map.tramStops || []).map(s => s.shelter);
  const racks = props.filter(p => isBikeRack(p.name));
  for (const p of racks) {
    const d = (q) => Math.hypot(q.x - p.x, q.y - p.y) / T;
    const door = Math.min(...doors.map(d)), stop = Math.min(Infinity, ...stops.map(d));
    check(door <= 8 || stop <= 6, `${label}: ${where(p)} serves nothing (nearest door ${door.toFixed(1)} tiles, tram stop ${stop.toFixed(1)})`);
    if (opts.city) {
      const tx = Math.floor(p.x / T), onV = ROAD_COLS.some(c => tx >= c && tx <= c + 2) && !ROAD_ROWS.some(r => Math.floor(p.y / T) >= r - 2 && Math.floor(p.y / T) <= r + 4);
      if (onV) check(RACKS_V.includes(p.name), `${label}: ${where(p)} stands on a north-south promenade but parks its bikes east-west`);
      else if (RACKS_H.includes(p.name)) check(!onV, `${label}: ${where(p)}`);
    }
  }
  // every tram stop has a rack and a map post within a few tiles
  for (const s of stops) {
    const near = (names, r) => props.some(p => names(p.name) && Math.hypot(p.x - s.x, p.y - s.y) / T <= r);
    check(near(isBikeRack, 6), `${label}: no bike rack by the tram stop at ${(s.x / T).toFixed(1)},${(s.y / T).toFixed(1)}`);
    if (opts.city) check(near(n => n === 'wayfinder', 5), `${label}: no map post at the tram stop at ${(s.x / T).toFixed(1)},${(s.y / T).toFixed(1)}`);
  }
  return { benches: benches.length, racks: racks.length };
}

for (const [lbl, list] of [['all companies', cos], ['first five companies', cos.slice(0, 5)]]) {
  const city = buildCity(list);
  const r = run(`city, ${lbl}`, city, { city: true });
  // 4. the plaza: the big fountain on the crossing of the plaza's axes, benches round it facing the water
  const f = city.props.find(p => p.name === 'fountain_lg');
  check(!!f && Math.abs(f.x - (39 * T + 8)) <= 2, `city, ${lbl}: the plaza's fountain stands on its north-south axis (${f && (f.x / T).toFixed(2)})`);
  if (f) {
    const ring = city.props.filter(p => p.name in BENCH_FACING && Math.hypot(p.x - f.x, p.y - f.y) / T <= 6);
    check(ring.length >= 4, `city, ${lbl}: ${ring.length} benches round the plaza fountain (want 4)`);
    for (const p of ring) check(BENCH_FACING[p.name] === (p.y < f.y ? 's' : 'n'), `city, ${lbl}: ${where(p)} turns its back on the fountain`);
  }
  // every square with a mosaic or flower beds has a map post (a decision point)
  for (const s of city.squares.filter(q => q.feature === 'mosaic' || q.feature === 'flowers')) {
    check(city.props.some(p => p.name === 'wayfinder' && p.x / T >= s.x0 && p.x / T <= s.x1 + 1 && p.y / T >= s.y0 && p.y / T <= s.y1 + 1), `city, ${lbl}: no map post in the ${s.feature} square at ${s.c},${s.r}`);
  }
  // 5. districts read at a glance: the main street's lamps carry banners, Legal Lane's are heritage iron, the
  // Insurance Quarter's hang baskets; the civic hall has its flagpoles; the tree-ring squares have seats
  const lampWant = (p) => {
    const tx = Math.floor(p.x / T), ty = Math.floor(p.y / T);
    const pr = city.promenades.find(q => q.axis === 'h' ? ty >= q.at && ty <= q.at + 2 && tx >= q.from && tx <= q.to : tx >= q.at && tx <= q.at + 2 && ty >= q.from && ty <= q.to);
    if (!pr || city.squares.some(q => tx >= q.x0 && tx <= q.x1 && ty >= q.y0 && ty <= q.y1)) return null; // squares and the plaza keep the plain lamp
    if (pr.id === 'h' + MAIN_STREET) return 'lamp_banner';
    const d = DISTRICT_OF[(tx <= 23 ? 'A' : tx <= 48 ? 'B' : 'C') + (ty <= 17 ? 1 : ty <= 36 ? 2 : 3)];
    return d === 'legal' ? 'lamp_iron' : d === 'insurance' ? 'lamp_basket' : 'lamp';
  };
  const lamps = city.props.filter(p => LAMPS.has(p.name));
  for (const p of lamps) { const want = lampWant(p); if (want) check(p.name === want, `city, ${lbl}: ${where(p)} should be ${want}`); }
  check(lamps.filter(p => p.name === 'lamp_banner').length >= 3, `city, ${lbl}: the main street has bannered lamps (${lamps.filter(p => p.name === 'lamp_banner').length})`);
  if (list.some(c => c.vertical === 'public sector')) check(city.props.filter(p => p.name === 'flagpole').length === 2, `city, ${lbl}: the civic hall stands between two flagpoles`);
  check(city.props.filter(p => p.name === 'tree_seat').length >= 2, `city, ${lbl}: tree-ring squares have round seats`);
  console.log(`city, ${lbl}: ${r.benches} benches, ${r.racks} bike racks, ${lamps.length} lamps`);
}
const park = buildPark(cos);
const pr = run('Harbor Park', park);
console.log(`Harbor Park: ${pr.benches} benches, ${pr.racks} bike racks`);
console.log(fails ? `FAIL ${fails} of ${checks} placement checks` : `ok   street furniture makes sense (${checks} checks)`);
process.exit(fails ? 1 : 0);
