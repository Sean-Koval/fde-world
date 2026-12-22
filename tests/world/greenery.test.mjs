// Wild plants and the forest's depth (game/src/world/greenery.js) and the wind (wind.js): nothing grows on a walk, by a
// door or in a building, the ways out stay open, and the wind leans things a little, never flat.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildCity, lotBoxes } from '../../game/src/world/citymap.js';
import { buildPark } from '../../game/src/world/parkmap.js';
import { greenery, forest } from '../../game/src/world/greenery.js';
import { lean, bendOf } from '../../game/src/world/wind.js';

const cos = JSON.parse(readFileSync(new URL('../../game/src/data/index.json', import.meta.url), 'utf8')).scenarios.map((s) => ({ id: s.id, vertical: s.vertical, tier: s.tier, company: s.company }));
for (const map of [buildCity(cos), buildPark(cos)]) {
  const w = greenery(map), f = forest(map), at = (p) => map.ground[Math.floor(p.y / 16)]?.[Math.floor(p.x / 16)] || 'grass_dark';
  assert.ok(w.length > 150 && w.length < 1100, `${map.place}: ${w.length} wild plants`);
  for (const p of w) assert.ok(at(p).startsWith('grass'), `${map.place}: ${p.name} grows on ${at(p)} at ${p.x},${p.y}`);
  for (const l of map.lots) { const b = lotBoxes(l); if (!b) continue; for (const p of w) assert.ok(!(p.x > b.footprint.x && p.x < b.footprint.x + b.footprint.w && p.y > b.footprint.y && p.y < b.footprint.y + b.footprint.h), `${p.name} grows inside ${l.id || l.kind}`); }
  assert.ok(f.length > 40, `${map.place}: ${f.length} forest trees`);
  for (const e of map.ends) for (const p of f) assert.ok(Math.abs(p.x / 16 - e.x) > 1.6 || Math.abs(p.y / 16 - e.y) > 2.5, `a forest tree at ${p.x / 16},${p.y / 16} stands in the way out ${e.dir}`);
  assert.deepEqual(greenery(map), w);
  console.log(`${map.place}: ${w.length} wild plants, ${f.length} more forest trees`);
}
let most = 0; for (let t = 0; t < 60; t += 0.1) for (const x of [0, 300, 900]) most = Math.max(most, Math.abs(lean(x, 200, bendOf('tree_round_c'), t, 1)));
assert.ok(most > 1 && most < 4, `a tree's top moves ${most.toFixed(1)} units`);
assert.equal(bendOf('bench'), 0);
