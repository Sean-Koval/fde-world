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
import { buildCity, PROP_META, BENCH_FACING, isBikeRack, RACKS_V, RACKS_H, LAMPS, DISTRICT_OF, MAIN_STREET, lotBoxes, propBoxes, blockedTiles, isPedTile, ROAD_COLS, ROAD_ROWS, bendTile, T } from '../../game/src/world/citymap.js';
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
    const along = pr.axis === 'h' ? tx : ty, off = (pr.axis === 'h' ? ty : tx) - pr.at - bendTile(pr.id, along);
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
    const pr = city.promenades.find(q => { const pos = q.axis === 'h' ? tx : ty, o = (q.axis === 'h' ? ty : tx) - q.at - bendTile(q.id, pos); return o >= 0 && o <= 2 && pos >= q.from && pos <= q.to; });
    if (!pr || city.squares.some(q => tx >= q.x0 && tx <= q.x1 && ty >= q.y0 && ty <= q.y1)) return null; // squares and the plaza keep the plain lamp
    if (pr.id === 'h' + MAIN_STREET) return 'lamp_banner';
    const d = DISTRICT_OF[(tx <= 23 ? 'A' : tx <= 48 ? 'B' : 'C') + (ty <= 17 ? 1 : ty <= 36 ? 2 : 3)];
    return d === 'legal' ? 'lamp_iron' : d === 'insurance' ? 'lamp_basket' : 'lamp';
  };
  const lamps = city.props.filter(p => LAMPS.has(p.name));
  for (const p of lamps) { const want = lampWant(p); if (want) check(p.name === want, `city, ${lbl}: ${where(p)} should be ${want}`); }
  check(lamps.filter(p => p.name === 'lamp_banner').length >= 3, `city, ${lbl}: the main street has bannered lamps (${lamps.filter(p => p.name === 'lamp_banner').length})`);
  if (list.some(c => c.vertical === 'public sector')) check(city.props.filter(p => p.name === 'flagpole').length === 2, `city, ${lbl}: the civic hall stands between two flagpoles`);
  check(city.squares.filter(q => q.feature === 'tree_ring').every(q => city.props.some(p => p.name === 'tree_seat' && Math.abs(p.x / 16 - (q.fx + 0.5)) < 1.5 && Math.abs((p.y - 16) / 16 - q.fy) < 1.5)) && city.props.some(p => p.name === 'tree_seat'), `city, ${lbl}: tree-ring squares have round seats`);
  // 6. every path leads somewhere: no walkable tile is a dead end (one way in, none out) unless it is a door's
  // step or a way off the map
  const W = city.W, H = city.H, foot = new Uint8Array(W * H);
  for (const l of city.lots) { const b = lotBoxes(l); if (b) for (const [x, y] of blockedTiles(b.footprint)) foot[y * W + x] = 1; }
  const walk = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !foot[y * W + x] && isPedTile(city.ground[y][x]);
  const doorTiles = new Set();
  for (const l of city.lots) { const b = lotBoxes(l); if (b) for (const [x, y] of blockedTiles(b.apron)) doorTiles.add(y * W + x); }
  let ends = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!walk(x, y) || doorTiles.has(y * W + x) || x === 0 || y === 0 || x === W - 1 || y === H - 1) continue;
    const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => walk(x + dx, y + dy)).length;
    if (n <= 1) { ends++; check(false, `city, ${lbl}: the path at ${x},${y} goes nowhere`); }
  }
  // 7. districts underfoot: every company door (and the Learning Center's) has its district's paving across the
  // promenade to it, on walkable tiles, with a band along the lane in front of the building
  const pv = city.paving || { crossings: [], frontages: [] };
  for (const l of city.lots.filter(q => q.kind === 'company' || q.kind === 'learn')) {
    const b = lotBoxes(l); if (!b) continue;
    const dc = Math.floor((b.apron.x + b.apron.w / 2) / T), row = l.at + bendTile(l.street, dc);
    const c = pv.crossings.find(q => dc >= q.x0 && dc <= q.x1 && row === q.y0);
    const paved = city.tramStops.some(s => { const f = s.platform; return dc + 1 >= f.x0 - 1 && dc - 1 <= f.x1 + 1 && row + 2 >= f.y0 - 1 && row <= f.y1 + 1; })
      || city.squares.some(q => dc + 1 >= q.x0 && dc - 1 <= q.x1 && row + 2 >= q.y0 && row <= q.y1); // a platform or a square paves it already
    check(!!c || paved, `city, ${lbl}: no district paving to the door of ${l.company || l.kind} at ${dc},${row}`);
    if (c) check(c.district === (l.kind === 'learn' ? 'civic' : DISTRICT_OF[(dc <= 23 ? 'A' : dc <= 48 ? 'B' : 'C') + (row <= 17 ? 1 : row <= 36 ? 2 : 3)]), `city, ${lbl}: the paving at ${dc},${row} is ${c.district}`);
  }
  for (const c of pv.crossings) for (let y = c.y0; y <= c.y1; y++) for (let x = c.x0; x <= c.x1; x++) check(isPedTile(city.ground[y][x]), `city, ${lbl}: ${c.district} paving on ${city.ground[y][x]} at ${x},${y}`);
  for (const f of pv.frontages) for (let x = f.x0; x <= f.x1; x++) { const y = f.y + bendTile(f.street, x); check(isPedTile(city.ground[y][x]), `city, ${lbl}: ${f.district} frontage on ${city.ground[y][x]} at ${x},${y}`); }
  console.log(`city, ${lbl}: ${r.benches} benches, ${r.racks} bike racks, ${lamps.length} lamps, ${pv.crossings.length} paved door crossings, ${ends} dead ends`);
}
const park = buildPark(cos);
const pr = run('Harbor Park', park);
{ // every path in the park leads somewhere too (the boardwalk counts as a walk)
  const W = park.W, H = park.H;
  const walk = (x, y) => x >= 0 && y >= 0 && x < W && y < H && isPedTile(park.ground[y][x]), doorTiles = new Set();
  for (const l of park.lots) { const b = lotBoxes(l); if (b) for (const [x, y] of blockedTiles(b.apron)) doorTiles.add(y * W + x); }
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (!walk(x, y) || doorTiles.has(y * W + x)) continue;
    const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => walk(x + dx, y + dy)).length;
    check(n >= 2, `Harbor Park: the path at ${x},${y} goes nowhere`);
  }
  // every park bench has a walk within two tiles of its front (nobody sits in the middle of a lawn with no way to it)
  for (const p of park.props.filter(q => q.name in BENCH_FACING)) {
    const [dx, dy] = STEP[BENCH_FACING[p.name]], tx = Math.floor(p.x / T), ty = Math.floor((p.y - 4) / T);
    check([0, 1, 2].some(k => [-1, 0, 1].some(s => walk(tx + dx * k + (dy ? s : 0), ty + dy * k + (dx ? s : 0)))), `Harbor Park: ${where(p)} has no path to it`);
  }
}
console.log(`Harbor Park: ${pr.benches} benches, ${pr.racks} bike racks`);
console.log(fails ? `FAIL ${fails} of ${checks} placement checks` : `ok   street furniture makes sense (${checks} checks)`);
process.exit(fails ? 1 : 0);
