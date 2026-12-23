// The city's streets curve between its squares (BENDS in citymap.js). Checks that the curves are gentle, that a street is
// straight wherever something needs it to be (squares, rails, ways off the map), that no two streets or buildings end up
// level by accident again, and that the ground is painted where the tiles say you walk.
//   node tests/world/curves.test.mjs
import { readFileSync } from 'node:fs';
import { buildCity, BENDS, bendAt, bendTile, promTile, ROAD_ROWS, ROAD_COLS, W, H } from '../../game/src/world/citymap.js';
import { buildPark, PARK_BENDS, parkBend, parkTile, shoreRow, WEST_GATE } from '../../game/src/world/parkmap.js';
import { cityWalk } from '../../game/src/world/edges.js';
import { bakeCity } from '../../game/src/world/ground/index.js';

const index = JSON.parse(readFileSync(new URL('../../game/src/data/index.json', import.meta.url), 'utf8'));
const cos = index.scenarios.map((s) => ({ id: s.id, vertical: s.vertical, tier: s.tier, company: s.company, unlocked: true }));
const city = buildCity(cos);
let n = 0, bad = 0;
const check = (ok, msg) => { n++; if (!ok) { bad++; console.error('FAIL', msg); } };

// 1. gentle: the smooth line never jumps, and the tiles step one at a time and stay beside it
for (const id of Object.keys(BENDS)) {
  const len = id[0] === 'h' ? W : H; let moved = 0;
  for (let k = 0; k < len; k++) {
    moved = Math.max(moved, Math.abs(bendAt(id, k)));
    check(Math.abs(bendAt(id, k + 1) - bendAt(id, k)) <= 0.8, `${id}: too sharp a bend at ${k}`);
    check(k === 0 || Math.abs(bendTile(id, k) - bendTile(id, k - 1)) <= 1, `${id}: the tiles jump at ${k}`);
    check(Math.abs(bendTile(id, k) - bendAt(id, k + 0.5)) <= 0.501, `${id}: the tile at ${k} is off the line`);
  }
  check(moved >= 1, `${id}: hardly curves (${moved.toFixed(1)} tiles)`);
}

// 2. straight in the squares, along the rails, and at each way off the map
for (const r of ROAD_ROWS) for (const c of ROAD_COLS) {
  for (let x = c - 2; x <= c + 4; x++) check(bendTile('h' + r, x) === 0, `h${r} bends inside the square at column ${x}`);
  for (let y = r - 2; y <= r + 4; y++) check(bendTile('v' + c, y) === 0, `v${c} bends inside the square at row ${y}`);
}
for (const [x, y] of city.tram.rails) {
  for (const r of ROAD_ROWS) if (y >= r - 2 && y <= r + 4) check(bendTile('h' + r, x) === 0, `h${r} bends at the rail ${x},${y}`);
}
check(city.tramStops.length === 4 && city.tramStops.every((s) => city.tram.rails.some(([x, y]) => Math.abs(x * 16 + 8 - s.rail.x) <= 8 && Math.abs(y * 16 + 8 - s.rail.y) <= 8)), 'every tram stop has the rails beside it');
for (const side of ['north', 'south', 'west', 'east']) {
  const w = cityWalk(side); if (!w) continue; const mid = (w.a.span[0] + w.a.span[1]) >> 1, v = side === 'north' || side === 'south';
  const id = v ? ROAD_COLS.map((c) => 'v' + c).sort((a, b) => Math.abs(a.slice(1) - mid) - Math.abs(b.slice(1) - mid))[0] : ROAD_ROWS.map((r) => 'h' + r).sort((a, b) => Math.abs(a.slice(1) - mid) - Math.abs(b.slice(1) - mid))[0];
  check(bendTile(id, side === 'north' || side === 'west' ? 0 : (v ? H : W) - 1) === 0, `${id} bends at the way out ${side}`);
}

// 3. the buildings of a row don't stand in line
for (const r of ROAD_ROWS) { const lots = city.lots.filter((l) => l.street === 'h' + r); check(new Set(lots.map((l) => l.bottom)).size >= Math.min(3, lots.length), `the buildings above h${r} stand in ${new Set(lots.map((l) => l.bottom)).size} depths`); }

// 4. painted where you walk: the middle of a lane tile is paving, not lawn
const g = bakeCity(city, 'summer'), S = g.w / city.W;
const green = (x, y) => { let k = 0; for (let j = -4; j < 4; j++) for (let i = -4; i < 4; i++) { const c = g.data[(Math.round((y + 0.5) * S) + j) * g.w + Math.round((x + 0.5) * S) + i], R = c & 255, G = (c >> 8) & 255, B = (c >> 16) & 255; if (G > R * 1.25 && G > B * 1.25) k++; } return k / 64; };
for (const p of city.promenades) for (let t = p.from; t <= p.to; t++) for (const off of [-1, 3]) {
  const [x, y] = promTile(p, t, off); if (!/^sidewalk/.test(city.ground[y]?.[x] || '')) continue;
  check(green(x, y) < 0.35, `${p.id}: the walking lane at ${x},${y} is painted as lawn`);
}
// 5. Harbor Park's walks and shore: the same, and nobody stands beyond the painted edge of the boardwalk
const park = buildPark(cos), pg = bakeCity(park, 'summer');
for (const [id, [axis]] of Object.entries(PARK_BENDS)) for (let k = 0; k < (axis === 'h' ? park.W : park.H); k++) {
  check(Math.abs(parkBend(id, k + 1) - parkBend(id, k)) <= 0.8, `park ${id}: too sharp a bend at ${k}`);
  check(k === 0 || Math.abs(parkTile(id, k) - parkTile(id, k - 1)) <= 1, `park ${id}: the tiles jump at ${k}`);
}
for (let x = 0; x < 3; x++) check(shoreRow(x) === WEST_GATE.y1 + 1, `the boardwalk meets the west gate at ${x}`);
for (let x = 0; x < park.W - 2; x++) if (x < park.marina.x0 || x > park.marina.x1) check(42 + Math.min(parkBend('shore', x), parkBend('shore', x + 1)) >= shoreRow(x) - 0.4, `the boardwalk at column ${x} is walkable beyond its railing`);
for (const [x, y] of park.tram.rails) for (const [id, [axis, at0]] of Object.entries(PARK_BENDS)) if (axis === 'h' && y >= at0 - 2 && y <= at0 + 3) check(parkTile(id, x) === 0, `park ${id} bends at the rail ${x},${y}`);
for (const i of park.lanes) { const x = i % park.W, y = (i / park.W) | 0, S2 = pg.w / park.W; let k = 0; for (let j = -4; j < 4; j++) { const c = pg.data[(Math.round((y + 0.5) * S2) + j) * pg.w + Math.round((x + 0.5) * S2) + j], R = c & 255, G = (c >> 8) & 255, B = (c >> 16) & 255; if ((y < 38 && G > R * 1.25 && G > B * 1.25) || B > R * 1.7) k++; } check(k < 4, `park: the lane at ${x},${y} is painted as ${y < 38 ? 'lawn' : 'water'}`); }   // (the boardwalk's back edge may lie a little into the lawn)

if (bad) { console.error(`FAIL ${bad} problem(s) with the curving streets`); process.exit(1); }
console.log(`ok   the streets curve, and are straight where they must be (${n} checks)`);
