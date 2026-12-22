import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildingShape, approachRails, project, atEntrance } from '../../game/src/world/architecture.js';

const atlas = JSON.parse(readFileSync(new URL('../../game/src/assets/buildings.json', import.meta.url))).frames;
const bank = buildingShape('co_larchmont', atlas.co_larchmont);
assert.equal(bank.opening.y + bank.opening.h, 108);
assert.equal(atlas.co_larchmont.opening.y, 84, 'never mutate shared atlas for the 2D fallback');
const rails = approachRails(bank, 184, 356);
assert.equal(rails.length, 2);
assert.ok(rails[0].x + rails[0].w < 243 && rails[1].x > 253, 'clear approach at the player width');
assert.ok(rails.every(r => r.y === 464 && r.h === 16), 'both rails cover the stairs right up to the wall');
const lot = {door:{x:248,y:480}, rails};
assert.ok(atEntrance(lot, 248, 490));
assert.ok(!atEntrance(lot, rails[0].x, 480), 'no diagonal teleport through the left rail');
assert.ok(!atEntrance(lot, 248, 455), 'no entry from behind the building');
assert.deepEqual(project(2,0,8), [2,-8]);
assert.ok(project(2,24,8)[0] > 2 && project(2,24,8)[1] < -8, 'a roof has visible depth');
for (const [name,m] of Object.entries(atlas)) {
  if (!m.opening || !name.startsWith('co_')) continue;
  const s = buildingShape(name,m);
  for (const r of approachRails(s,0,0)) {
    assert.ok(r.x >= 0 && r.x + r.w <= m.w && r.y + r.h <= m.h, name);
    assert.ok(r.x+r.w <= m.door.x-6 || r.x >= m.door.x+6, name+' has room for feet');
  }
}
console.log('architecture: projection, entrance access and all city rail footprints pass');
