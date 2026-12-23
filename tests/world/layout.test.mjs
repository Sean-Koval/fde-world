// The layout is uneven, the drawing is straight. Checks that buildings stand at different depths with paving up to their
// doors, that the quay steps in whole tiles, that every kerb and the water's edge are painted in straight lines (bent
// streets looked like a stretched picture), and that the ground is painted where the tiles say you walk.
//   node tests/world/layout.test.mjs
import { readFileSync } from 'node:fs';
import { buildCity, lotBoxes, promTile, ROAD_ROWS } from '../../game/src/world/citymap.js';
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

if (bad) { console.error(`FAIL ${bad} problem(s) with the layout`); process.exit(1); }
console.log(`ok   straight streets, uneven layout (${n} checks)`);
