// Cloud shadows (game/src/world/clouds.js): only in fair daylight, spread over the whole place with gaps between them, the
// same every time, and never one that pops up in view.
import assert from 'node:assert/strict';
import { sky, cloudK, EDGE } from '../../game/src/world/clouds.js';
assert.equal(cloudK(0, 'clear'), 1); assert.equal(cloudK(0.3, 'clear'), 0); assert.ok(cloudK(0.1) > 0.4 && cloudK(0.1) < 0.8);
for (const w of ['rain', 'rain heavy', 'snow', 'fog']) assert.equal(cloudK(0, w), 0, `no cloud shadows in ${w}`);
for (const [w, h] of [[1152, 928], [1024, 800], [640, 448]]) {
  const s = sky(w, h); assert.deepEqual(s, sky(w, h)); assert.ok(s.w >= w && s.h >= h, 'the sky covers the place');
  assert.ok(s.list.length >= 3 && s.list.length <= 16, `${s.list.length} clouds over ${w} x ${h}`);
  const covered = s.list.reduce((a, c) => a + 0.6 * (300 * 1.5 * c.size) * (150 * 1.35 * c.size), 0) / (s.w * s.h); assert.ok(covered > 0.15 && covered < 0.6, `${Math.round(covered * 100)}% in shade`);
  for (const c of s.list) assert.ok(300 * 1.5 * c.size / 2 < EDGE, 'a cloud fits the margin it turns round in');
}
console.log('cloud shadows: fair days only, spread out, no popping');
