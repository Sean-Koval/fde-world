// The layout is uneven, the drawing is straight. Checks that buildings stand at different depths with paving up to their
// doors, that the quay steps in whole tiles, that every kerb and the water's edge are painted in straight lines (bent
// streets looked like a stretched picture), and that the ground is painted where the tiles say you walk.
//   node tests/world/layout.test.mjs
import { readFileSync } from 'node:fs';
import { buildCity, lotBoxes, promTile, propBoxes, blockedTiles, isPedTile, SOLID_TILES, ROAD_ROWS } from '../../game/src/world/citymap.js';
import { buildPark, shoreRow, boardwalkTop, WEST_GATE } from '../../game/src/world/parkmap.js';
import { bakeCity } from '../../game/src/world/ground/index.js';

const index = JSON.parse(readFileSync(new URL('../../game/src/data/index.json', import.meta.url), 'utf8'));
const cos = index.scenarios.map((s) => ({ id: s.id, vertical: s.vertical, tier: s.tier, company: s.company, unlocked: true }));
const city = buildCity(cos), park = buildPark(cos);
let n = 0, bad = 0;
const check = (ok, msg) => { n++; if (!ok) { bad++; console.error('FAIL', msg); } };

// 1. the buildings of a row don't stand in line, and each stands on a whole tile with paving from its door to the street
for (const r of ROAD_ROWS) { const d = new Set(city.lots.filter((l) => l.street === 'h' + r).map((l) => l.bottom)); check(d.size >= 2, `the buildings above h${r} all stand level`); }
for (const id of ['north', 'power', 'shore']) { const d = new Set(park.lots.filter((l) => l.street === id).map((l) => l.bottom)); check(d.size >= 2, `the companies on the park's ${id} walk all stand level`); }
for (const m of [city, park]) for (const l of m.lots) {
  if (!l.street) continue;
  check(l.bottom % 16 === 0, `${l.id}: stands on part of a tile`);
  const b = lotBoxes(l), dc = Math.floor((b.apron.x + b.apron.w / 2) / 16), to = m === city ? l.at - 2 : l.at;
  for (let y = l.bottom / 16; y < to; y++) check(/^(sidewalk|plaza|path|floor)/.test(m.ground[y][dc]), `${l.id}: ${m.ground[y][dc]} between its door and the street at ${dc},${y}`);
}

// 2. the ground as painted
const pixels = (map) => { const g = bakeCity(map, 'summer'), S = g.w / map.W; return { S, rgb: (x, y) => { const c = g.data[y * g.w + x]; return [c & 255, (c >> 8) & 255, (c >> 16) & 255]; } }; };
const isGreen = ([r, g, b]) => g > r * 1.25 && g > b * 1.25;
const cp = pixels(city), pp = pixels(park);
const lawnShare = (p, x, y) => { let k = 0; for (let j = -4; j < 4; j++) for (let i = -4; i < 4; i++) if (isGreen(p.rgb(Math.round((x + 0.5) * p.S) + i, Math.round((y + 0.5) * p.S) + j))) k++; return k / 64; };
for (const p of city.promenades) for (let t = p.from; t <= p.to; t++) for (const off of [-1, 3]) {
  const [x, y] = promTile(p, t, off); if (/^sidewalk/.test(city.ground[y]?.[x] || '')) check(lawnShare(cp, x, y) < 0.1, `${p.id}: the walking lane at ${x},${y} is painted as lawn`);
}
for (const i of park.lanes) { const x = i % park.W, y = (i / park.W) | 0; if (y < 38) check(lawnShare(pp, x, y) < 0.1, `park: the lane at ${x},${y} is painted as lawn`); }

// 3. straight: wherever paving meets lawn along a row of tiles, away from corners, the painted edge stays on one line
const edges = (map, p, name) => {
  const hard = (n) => /^(sidewalk|plaza|floor)/.test(n || ''), lawn = (n) => (n || '').startsWith('grass'), g = map.ground;
  let runs = 0;
  for (let y = 2; y < map.H - 3; y++) for (let x = 3; x < map.W - 3; x++) {
    if (![-1, 0, 1].every((d) => hard(g[y][x + d]) && lawn(g[y + 1][x + d]))) continue;
    let lo = 1e9, hi = -1; for (let i = 0; i < p.S; i += 4) { let last = -1; for (let j = -8; j < 8; j++) if (!isGreen(p.rgb(x * p.S + i, (y + 1) * p.S + j))) last = j; else if (last >= 0) break; lo = Math.min(lo, last); hi = Math.max(hi, last); }
    runs++; check(hi - lo <= 5, `${name}: the edge of the paving wanders ${hi - lo} px at ${x},${y}`);
  }
  check(runs > 20, `${name}: only ${runs} stretches of kerb looked at`);
};
edges(city, cp, 'city'); edges(park, pp, 'park');

// 4. the quay: whole-tile steps, level with the Docks at the west gate, and the walking rows join up
for (let x = 0; x < 3; x++) check(shoreRow(x) === WEST_GATE.y1 + 1, `the boardwalk meets the west gate at ${x}`);
for (let x = 0; x < park.W - 2; x++) {
  check(Number.isInteger(shoreRow(x)) && shoreRow(x) - boardwalkTop(x) >= 3, `the boardwalk is ${shoreRow(x) - boardwalkTop(x)} deep at ${x}`);
  check(x === 0 || (Math.abs(shoreRow(x) - shoreRow(x - 1)) <= 1 && Math.abs(boardwalkTop(x) - boardwalkTop(x - 1)) <= 1), `the boardwalk jumps at ${x}`);
}
check(new Set([...Array(park.W - 2).keys()].map(shoreRow)).size >= 3, 'the quay is one straight line');

// 5. every tram stop has its rails beside it
check(city.tramStops.length === 4 && city.tramStops.every((s) => city.tram.rails.some(([x, y]) => Math.abs(x * 16 + 8 - s.rail.x) <= 8 && Math.abs(y * 16 + 8 - s.rail.y) <= 8)), 'every tram stop has the rails beside it');

// 6. the ways through the blocks, the garden court and the planted beds. Walked on the same tiles a tap walks on.
{
  const W = city.W, H = city.H, g = city.ground, shut = new Uint8Array(W * H);
  for (const l of city.lots) { const b = lotBoxes(l); if (b) for (const r of b.solid || [b.base]) for (const [x, y] of blockedTiles(r)) shut[y * W + x] = 1; }
  for (const p of city.props) { const b = propBoxes(p.name, p.x, p.y); if (b) for (const [x, y] of blockedTiles(b.base)) shut[y * W + x] = 1; }
  const open = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !shut[y * W + x] && isPedTile(g[y][x]);
  const from = (sx, sy, ok = open) => { const d = new Map([[sy * W + sx, 0]]), q = [[sx, sy]]; for (const [x, y] of q) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, ny = y + b, k = ny * W + nx; if (ok(nx, ny) && !d.has(k)) { d.set(k, d.get(y * W + x) + 1); q.push([nx, ny]); } } return d; };
  const door = (id) => { const l = city.lots.find((q) => q.style === id), b = lotBoxes(l); return [Math.floor((b.apron.x + b.apron.w / 2) / 16), l.at - 1]; };
  // company to company on paving, in tiles: these pairs stand on two sides of one block, and used to be 45 to 47 apart
  for (const [a, b, most] of [['co_halvorsen', 'co_ridgeview', 26], ['co_ridgeview', 'co_ashbykerr', 28], ['co_tessellate', 'co_pellham', 30]]) {
    const [bx, by] = door(b), n = from(...door(a)).get(by * W + bx); check(n <= most, `${a} to ${b} is ${n} tiles on foot (at most ${most})`);
  }
  for (const c of city.courts) check(from(...door('hq').map((v, i) => i ? 30 : v)).has((c.y - 1) * W + c.x), `the garden court at ${c.x},${c.y} can't be reached`);
  check(new Set(city.squares.map((s) => s.name)).size === 6, 'the squares have six names');
  // a street that stops at the trees ends in a bed, and you can still walk round its end from one lane to the other
  for (const r of [ROAD_ROWS[0], ROAD_ROWS[2]]) for (const x of [2, W - 3]) check(city.borders.some(([a, b]) => a === x && b === r + 1), `the end of h${r} at ${x} is bare`);
  check(city.courts.length === 1, `${city.courts.length} garden courts`);
  // a planted bed is never on a lane or in front of a door, and you can always step out of one, so no save is stuck in it
  const lanes = new Set(city.promenades.flatMap((p) => { const o = []; for (let t = p.from; t <= p.to; t++) for (const k of p.lanes) o.push(promTile(p, t, k).join()); return o; }));
  const ground = from(...door('co_pellham'), (x, y) => x >= 0 && y >= 0 && x < W && y < H && !shut[y * W + x] && !SOLID_TILES.has(g[y][x]));
  const planted = [...city.borders, ...city.wideBeds]; check(planted.length > 60, `only ${planted.length} planted tiles`);
  for (const [x, y] of planted) {
    check(g[y][x].startsWith('grass') && !lanes.has(`${x},${y}`), `the bed at ${x},${y} is on ${g[y][x]}`);
    check(shut[y * W + x] || ground.has(y * W + x), `nobody gets out of the bed at ${x},${y}`);
  }
  for (const l of city.lots) { const b = lotBoxes(l); if (b) for (const [x, y] of planted) check(!(x * 16 + 16 > b.apron.x && x * 16 < b.apron.x + b.apron.w && y * 16 + 16 > b.apron.y && y * 16 < b.apron.y + b.apron.h), `${l.id}: a bed in front of its door at ${x},${y}`); }
  // every tile of the map, as a save: the nearest open tile within three steps (City.savedPosition) leads home
  let far = 0; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { if (ground.has(y * W + x)) continue; let near = false; for (let r = 1; r <= 3 && !near; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < W && Y < H && !shut[Y * W + X] && !SOLID_TILES.has(g[Y][X])) near = near || ground.has(Y * W + X); } if (!near) far++; }
  check(far < 40, `${far} tiles are more than three steps from open ground`);   // (deep inside a building: such a save starts at HQ)
}

if (bad) { console.error(`FAIL ${bad} problem(s) with the layout`); process.exit(1); }
console.log(`ok   straight streets, uneven layout (${n} checks)`);
