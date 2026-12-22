import assert from 'node:assert/strict';
import { stoneAt } from '../../game/src/world/paving.js';
import { propFamily, doorPhase } from '../../game/src/world/street-detail.js';

for (const name of ['sidewalk','sidewalk_corner_ne','path','plaza','plaza_trim']) {
  assert.ok(stoneAt(name,2,3));
  assert.equal(stoneAt(name,2,3),stoneAt(name,2,3));
}
for (const name of ['grass','water','crosswalk_h','floor_wood']) assert.equal(stoneAt(name,3,5),null);
for (const [name,kind] of [['tree_round_b','tree'],['tree_pine','pine'],['bush','plant'],['bike_rack_c','bike'],['bike_rack_v_b','bike'],['bench_n','bench'],['lamp',null],['tree_seat',null]]) assert.equal(propFamily(name),kind);
assert.equal(doorPhase(null,4),0);
assert.equal(doorPhase('Junction',0),0);
assert.equal(doorPhase('Junction',4.2),0);
assert.equal(doorPhase('Junction',2),2);
assert.equal(doorPhase('Junction',.22),1);
console.log('streets: stable stone, planting and bike variants, boarding and departure');
