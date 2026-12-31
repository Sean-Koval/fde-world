// The painted ground (game/src/world/ground): it covers every pixel, it is the same every time, water knows how far
// the shore is, and what you see agrees with what you can walk on (no paving painted over water, no water under paving).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildCity } from '../../game/src/world/citymap.js';
import { buildPark } from '../../game/src/world/parkmap.js';
import { bakeCity, cityDistrict, groundSpec } from '../../game/src/world/ground/index.js';
import { S } from '../../game/src/world/ground/bake.js';

const index = JSON.parse(readFileSync(new URL('../../game/src/data/index.json', import.meta.url), 'utf8'));
const cos = index.scenarios.map((s) => ({ id: s.id, vertical: s.vertical, tier: s.tier, company: s.company }));
const city = buildCity(cos), park = buildPark(cos);
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const sums = new Set();
for (const [place, seasons] of [[city, ['summer', 'winter']], [park, ['spring', 'fall', 'winter']]]) for (const season of seasons) {
  const g = bakeCity(place, season), lbl = `${place.place} ${season}`;
  assert.equal(g.w, place.W * S); assert.equal(g.h, place.H * S);
  let holes = 0, sum = 0; for (const c of g.data) { if (c >>> 24 !== 255) holes++; sum = (sum * 31 + c) >>> 0; }
  assert.equal(holes, 0, `${lbl}: ${holes} see-through pixels`);
  assert.ok(!sums.has(sum), `${lbl}: looks just like another season`); sums.add(sum);
  // the middle of every tile is what the tile is
  for (let y = 0; y < place.H; y++) for (let x = 0; x < place.W; x++) {
    const water = place.ground[y][x].startsWith('water'), d = g.depth ? g.depth.data[(y * 16 + 8) * g.depth.w + x * 16 + 8] : 0;
    if (!water) assert.ok(d <= 8, `${lbl}: water painted in the middle of ${place.ground[y][x]} at ${x},${y}`);
    else if (['0,1', '0,-1', '1,0', '-1,0'].every((k) => { const [a, b] = k.split(',').map(Number), n = place.ground[y + b]?.[x + a]; return !n || n.startsWith('water'); })) assert.ok(d > 0, `${lbl}: dry land painted on open water at ${x},${y}`);
  }
}
assert.ok(same(bakeCity(park, 'summer').data, bakeCity(park, 'summer').data), 'the same place drawn twice differs');
// each street's paving is its district's, and a square or an avenue is never split down the middle
const spec = groundSpec(city, 'summer');
for (const c of city.paving.crossings) { const d = cityDistrict(c.x0, c.y0); assert.equal(d, c.district, `the crossing at ${c.x0},${c.y0} (${c.district}) lies in ${d} paving`); }
for (const s of city.squares) assert.match(cityDistrict(s.cx, s.cy), /^square\d$/);
assert.equal(new Set(city.squares.map((s) => cityDistrict(s.cx, s.cy))).size, 6, 'every square has paving of its own');
assert.ok(spec.beds.size > 40, 'the planting strips are beds');
console.log(`ground: ${sums.size} pictures checked, ${city.paving.crossings.length} door crossings in their own district's paving`);
