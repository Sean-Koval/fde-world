import assert from 'node:assert/strict';
import { propFamily, doorPhase } from '../../game/src/world/street-detail.js';

for (const [name,kind] of [['tree_round_b','tree'],['tree_pine','pine'],['bush','plant'],['bike_rack_c','bike'],['bike_rack_v_b','bike'],['bench_n','bench'],['lamp',null],['tree_seat',null]]) assert.equal(propFamily(name),kind);
assert.equal(doorPhase(null,4),0);
assert.equal(doorPhase('Junction',0),0);
assert.equal(doorPhase('Junction',4.2),0);
assert.equal(doorPhase('Junction',2),2);
assert.equal(doorPhase('Junction',.22),1);
console.log('streets: planting and bike variants, boarding and departure');
