// Stalls, tubs and lawn things (game/src/world/streetset.js), and the shrubs, benches and tables that differ from place
// to place (world/trees.js): the size table matches the drawings, every kind has its seasons, a different drawing never
// changes where a thing stands, and what is placed stays off lanes, water, doors, tram platforms and out of buildings.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildCity, lotBoxes, propBoxes, blockedTiles, overlaps, PROP_META } from '../../game/src/world/citymap.js';
import { buildPark } from '../../game/src/world/parkmap.js';
import { STREET_META, STREET_TALL, isStreetSet } from '../../game/src/world/streetset.js';
import { treeFrameName } from '../../game/src/world/trees.js';
import { greenery } from '../../game/src/world/greenery.js';

const json = (p) => JSON.parse(readFileSync(new URL('../../' + p, import.meta.url), 'utf8'));
const F = json('game/src/assets/props.json').frames;
for (const [n, m] of Object.entries(STREET_META)) {
  const f = F[n]; assert.ok(f, `no drawing for ${n}`);
  assert.deepEqual([f.w, f.h, ...f.anchor], [m.w, m.h, ...m.a], `${n}: size or anchor differs from the drawing`);
  if (n !== 'picnic') assert.deepEqual(Object.values(f.collide), m.c, `${n}: base differs from the drawing`);
  else assert.equal(f.collide, null, 'you walk over the picnic');
  if (n !== 'picnic') assert.ok(F[n + '@winter'], `${n} has no winter drawing`);
}
for (const n of STREET_TALL) assert.ok(STREET_META[n].h >= 32, `${n} is not tall`);
// other drawings of the same thing stand on the same spot, in winter too
const kinds = { bush: 4, bench: 3, bench_n: 3, cafe_table: 3 };
for (const [n, want] of Object.entries(kinds)) {
  const seen = new Set(); for (let x = 0; x < 1200; x += 40) for (let y = 0; y < 900; y += 40) seen.add(treeFrameName(n, x, y));
  assert.equal(seen.size, want, `${n}: ${[...seen]}`);
  for (const k of seen) for (const s of ['', '@winter']) {
    const a = F[n], b = F[k + s]; assert.ok(b, `no drawing for ${k}${s}`);
    assert.deepEqual([b.w, b.h, b.anchor, b.collide], [a.w, a.h, a.anchor, a.collide], `${k}${s} doesn't stand where ${n} does`);
  }
}
for (const k of 'abc') for (const s of ['', '@spring', '@fall', '@winter']) assert.ok(F[`wild_border_${k}${s}`], `border ${k}${s}`);

const cos = json('game/src/data/index.json').scenarios.map((s) => ({ id: s.id, vertical: s.vertical, tier: s.tier, company: s.company }));
for (const [label, map] of [['city', buildCity(cos)], ['first five companies', buildCity(cos.slice(0, 5))], ['park', buildPark(cos)]]) {
  const mine = map.props.filter((p) => isStreetSet(p.name)), lots = map.lots.map(lotBoxes).filter(Boolean), lanes = new Set(map.lanes || []);
  for (const p of map.promenades || []) for (let t = p.from; t <= p.to; t++) for (const o of p.lanes) lanes.add(p.axis === 'h' ? (p.at + o) * map.W + t : t * map.W + p.at + o);
  for (const [x, y] of map.tram?.rails || []) lanes.add(y * map.W + x);
  assert.ok(mine.length >= (label === 'park' ? 6 : 14), `${label}: ${mine.length} street things`);
  for (const p of mine) {
    const b = propBoxes(p.name, p.x, p.y), at = `${label}: ${p.name} at ${(p.x / 16).toFixed(1)},${(p.y / 16).toFixed(1)}`;
    for (const x of [b.base.x, b.base.x + b.base.w - 1]) for (const y of [b.base.y, b.base.y + b.base.h - 1]) assert.ok(!/^(water|road|hedge|path)/.test(map.ground[Math.floor(y / 16)]?.[Math.floor(x / 16)] || 'water'), `${at} half on ${map.ground[Math.floor(y / 16)]?.[Math.floor(x / 16)]}`);
    if (!/boulder|log_seat|bird_bath|picnic/.test(p.name)) for (const x of [b.base.x, b.base.x + b.base.w - 1]) for (const y of [b.base.y, b.base.y + b.base.h - 1]) assert.ok(/^(plaza|sidewalk)/.test(map.ground[Math.floor(y / 16)][Math.floor(x / 16)]), `${at} is not on paving`);
    for (const l of lots) { assert.ok(!overlaps(b.sprite, l.apron), `${at} is in front of a door`); assert.ok(!overlaps(b.base, l.footprint), `${at} is in a building`); }
    if (p.name !== 'picnic') for (let y = Math.floor(b.base.y / 16); y <= Math.floor((b.base.y + b.base.h - 1) / 16); y++) for (let x = Math.floor(b.base.x / 16); x <= Math.floor((b.base.x + b.base.w - 1) / 16); x++) assert.ok(!lanes.has(y * map.W + x), `${at} stands in a lane or on the rails`);
    for (const s of map.tramStops || []) assert.ok(p.name === 'picnic' || !blockedTiles(b.base).some(([x, y]) => x === s.x && y === s.y), `${at} stands where you board`);
  }
  // nothing tall between you and a pool, a pond or the fountain
  for (const p of mine) { const m = STREET_META[p.name]; if (m.h > 20) for (let y = p.y - m.h; y < p.y - 8; y += 8) assert.ok(!/^water/.test(map.ground[Math.floor(y / 16)]?.[Math.floor(p.x / 16)] || ''), `${label}: ${p.name} hides the water at ${p.x / 16},${y / 16}`); }
  assert.deepEqual((label === 'park' ? buildPark(cos) : buildCity(label === 'city' ? cos : cos.slice(0, 5))).props, map.props, 'the same street every time');
  const beds = greenery(map).filter((p) => p.name.startsWith('wild_border'));
  if (label === 'city') assert.ok(beds.length > 90, `${beds.length} border plants in the beds`);
  console.log(`${label}: ${mine.length} street things, ${beds.length} border plants`);
}
