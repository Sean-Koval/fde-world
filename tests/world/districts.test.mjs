import assert from 'node:assert/strict';
import { frontage } from '../../game/src/world/architecture.js';

// Atlas silhouettes have blank gutters and antennae. Walls must follow changes
// in the outline without picking up gaps in the glass or extending the stairs.
const data = new Uint8ClampedArray(9*8*4);
for (let y=1; y<8; ++y) for (let x=1; x<=(y<3?4:7); ++x)
  if(x!==3 || y!==3) data[4*(y*9+x)+3]=255;
const {tops,rights} = frontage(data,9,8,6);
assert.deepEqual(tops, [-1,1,1,1,1,3,3,3,-1]);
assert.deepEqual(rights,[-1,4,4,7,7,7,-1,-1]);
console.log('districts: wall and roof profiles follow occupied pixels above the stair landing');
