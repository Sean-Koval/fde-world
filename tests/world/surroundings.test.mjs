// The ground round every company's floor is the street the company stands on: the same tiles in front of the door, painted
// stone for stone as the City paints them, and paving under anything heavy that stands outside.
//   node tests/world/surroundings.test.mjs
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { parsePlan, offPlan, MARGIN } from '../../game/src/art/hd/bake.js';
import { PIECES } from '../../game/src/art/hd/furniture.js';
import { buildCity } from '../../game/src/world/citymap.js';
import { buildPark } from '../../game/src/world/parkmap.js';
import { bakeCity, groundSpec, partSpec } from '../../game/src/world/ground/index.js';
import { bakeGround, S } from '../../game/src/world/ground/bake.js';
import { roundSpec } from '../../game/src/floors/round.js';

const T = 16, src = new URL('../../game/src/', import.meta.url), companies = JSON.parse(readFileSync(new URL('data/scenarios.json', src))).scenarios;
const maps = { city: buildCity(companies), park: buildPark(companies) }, whole = { city: bakeCity(maps.city, 'summer'), park: bakeCity(maps.park, 'summer') };
for (const [name, m] of Object.entries(maps)) if (!m.place) m.place = name;
// sets that need the browser's build to load may be missing here; a plan's plain facts are enough
const HEAVY = /^goods_(truck|container|forklift)$|^grid_truck$/;
let floors = 0, yards = 0;
for (const file of readdirSync(new URL('floors/plans/', src))) {
  const plan = (await import(new URL('floors/plans/' + file, src))).default, g = parsePlan(plan), place = maps.city.lots.some(l => l.id === plan.id) ? 'city' : 'park', city = maps[place], lot = city.lots.find(l => l.id === plan.id);
  assert(lot, `${plan.id} stands somewhere`);
  const low = g.cells.filter(c => c.low), row = Math.max(...low.map(c => c.y1)), gap = []; for (let x = 1; x < g.W; x++) if (!low.some(c => c.x === x) && g.open(x, row)) gap.push(x);
  const f = { plan, g, W: g.W * T, H: g.H * T, door: { x: (gap[0] + gap[gap.length - 1] + 1) / 2 * T } }, st = { city, place, lot, doorX: lot.cx };
  const X0 = Math.round(st.doorX - f.door.x - MARGIN.x * T), Y0 = lot.bottom - f.H - MARGIN.top * T, tx = Math.floor(X0 / T), ty = Math.floor(Y0 / T), w = Math.ceil((X0 + f.W + 2 * MARGIN.x * T) / T) - tx, h = g.H + MARGIN.top + MARGIN.bottom;
  const spec = roundSpec(st, 'summer', f, tx, ty, w, h, X0, Y0), front = MARGIN.top + g.H, cl = (v, n) => Math.max(0, Math.min(n - 1, v));
  const tile = (px, py) => { const x = Math.floor((px + MARGIN.x + (X0 - tx * T) / T)), y = py + MARGIN.top; return { n: spec.ground[y][x], laid: spec.paving2(tx + x, ty + y) }; };
  for (let y = front; y < h; y++) for (let x = 0; x < w; x++) if (!spec.paving2(tx + x, ty + y)) assert.equal(spec.ground[y][x], city.ground[cl(ty + y, city.H)][cl(tx + x, city.W)], `${plan.id}: the street in front is the City's`);
  // the painting: away from yards and the building's own line, each pixel is the City's
  const pic = bakeGround(spec), W0 = whole[place]; let same = 0, all = 0;
  for (let y = front + 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const X = tx + x, Y = ty + y; if (X < 1 || Y < 1 || X >= city.W - 1 || Y >= city.H - 1) continue;
    if ([-1, 0, 1].some(a => [-1, 0, 1].some(b => spec.paving2(X + a, Y + b)))) continue;
    for (let q = 0; q < S; q += 3) for (let p = 0; p < S; p += 3) { all++; if (pic.data[(y * S + q) * pic.w + x * S + p] === W0.data[(Y * S + q) * W0.w + X * S + p]) same++; }
  }
  assert(all && same / all > 0.995, `${plan.id}: painted as the City paints it (${(same / all * 100).toFixed(1)}%)`);
  for (const [n, x, y, o = {}] of plan.items) {
    if (!HEAVY.test(n)) continue; const P = PIECES[n], fw = o.w || P?.fw || 5, fd = o.h || P?.fd || 2, cx = Math.floor(x + fw / 2), cy = Math.floor(y + fd / 2);
    if (g.at(cx, cy) !== ' ') continue; yards++;
    for (let a = Math.floor(x); a < x + fw; a++) if (a < g.W && y + fd - 1 >= -MARGIN.top) assert(!tile(a, Math.floor(y + fd - 0.5)).n.startsWith('grass'), `${plan.id}: ${n} at ${x},${y} stands on paving`);
  }
  floors++;
}
assert.equal(floors, 25); assert(yards >= 8, `lorries and containers outside: ${yards}`);
console.log(`surroundings: ok on ${floors} floors, ${yards} heavy things on paving`);
