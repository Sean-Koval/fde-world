import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { doorPhase } from '../../game/src/world/street-detail.js';
import { treeFrameName } from '../../game/src/world/trees.js';
import { PLAQUE } from '../../game/src/data/plaque.js';

assert.equal(doorPhase(null,4),0);
assert.equal(doorPhase('Junction',0),0);
assert.equal(doorPhase('Junction',4.2),0);
assert.equal(doorPhase('Junction',2),4);
assert.equal(doorPhase('Junction',.23),2);

// street furniture and planting: drawn at twice the detail, with a drawing for winter (plants: for every season) the
// same size, anchor and footprint as the summer one
const F = JSON.parse(readFileSync(new URL('../../game/src/assets/props.json', import.meta.url), 'utf8')).frames;
const PLANTS = ['tree_round','tree_round_b','tree_round_c','tree_round_d','tree_round_e','tree_pine','tree_pine_b','tree_pine_c','bush','flower_bed','planter'];
const THINGS = ['bench','bench_n','bench_w','bench_e','bike_rack','bike_rack_b','bike_rack_c','bike_rack_v','bike_rack_v_b','lamp','lamp_lit','lamp_iron','lamp_iron_lit','lamp_basket','lamp_basket_lit','lamp_banner','lamp_banner_lit','bin','hydrant','mailbox','wayfinder','dbollard','flagpole','coffee_cart','kiosk','tree_seat','tree_seat_front','statue','fountain_lg_0','fountain_lg_5'];
for (const [list, seasons] of [[PLANTS, ['spring','fall','winter']], [THINGS, ['winter']]]) for (const n of list) {
  assert.equal(F[n]?.px, 2, `${n} is not drawn at 2x`);
  for (const s of seasons) { const a = F[n], b = F[`${n}@${s}`]; assert.ok(b, `${n} has no ${s} drawing`); assert.deepEqual([b.w, b.h, b.anchor, b.collide], [a.w, a.h, a.anchor, a.collide], `${n}@${s} doesn't line up`); }
}
// every kind of tree turns up, and the same tree is always the same kind
const seen = new Set(); for (let x = 0; x < 1200; x += 40) for (let y = 0; y < 900; y += 40) { seen.add(treeFrameName('tree_round', x, y)); seen.add(treeFrameName('tree_pine', x, y)); }
assert.equal(seen.size, 8); assert.equal(treeFrameName('tree_round', 301, 77), treeFrameName('tree_round', 301, 77)); assert.equal(treeFrameName('bench', 1, 1), 'bench');
for (const n of seen) assert.ok(F[n], n);
assert.ok(PLAQUE.lines.length >= 2 && PLAQUE.lines.length <= 4 && PLAQUE.lines.every((l) => l.length <= 170), 'the plaque reads in a few short lines');
console.log('streets: tram doors, 2x furniture and planting in every season, tree kinds, the plaque');
