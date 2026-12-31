// The outdoor camera's rules (world/camera.js), with no browser: the same glide at any frame rate, and leans that stay
// small and slow.   node tests/world/camera.test.mjs
import { glide, leanOver, easeCamera, PACE, REST } from '../../game/src/world/camera.js';
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };

// follow a walker for a second at 30, 60 and 120 frames a second: the camera ends up the same distance behind
const behind = (fps) => { let cam = 0, x = 0; for (let i = 0; i < fps; i++) { x += 74 / fps; cam += (x - cam) * glide(1 / fps); } return x - cam; };
const [a, b, c] = [30, 60, 120].map(behind);
check(Math.abs(glide(1 / 60) - 0.12) < 1e-9, 'at 60 frames a second it closes 12% of the gap a frame, as it always has');
check(Math.max(a, b, c) - Math.min(a, b, c) < 3 && b < 11, `the same glide at any frame rate (behind by ${[a, b, c].map(v => v.toFixed(1)).join(', ')} px at 30, 60, 120)`);
check(glide(5) < 1 && glide(-1) === 0, 'one very long frame doesn\'t throw it');
const cam = { lerp: { set(x, y) { this.x = x; this.y = y; } } };
easeCamera(cam, 1 / 60, true); check(cam.lerp.x === 1 && cam.lerp.y === 1, 'with reduced motion it is where you are, no glide');

for (const [from, to, most] of [[80, 240, 24], [416, 208, 40], [100, 120, 90]]) for (const vh of [200, 264, 360]) {
  const lo = Math.min(from, to) - 40, hi = Math.max(from, to) + 40; let steep = 0, max = 0;
  for (let y = lo; y < hi; y++) { const p = leanOver(y, from, to, most, vh), q = leanOver(y + 1, from, to, most, vh); steep = Math.max(steep, Math.abs(q - p)); max = Math.max(max, p); }
  check(steep <= PACE - 1 + 1e-3 && max <= most && max <= vh * 0.1 + 1e-9 && leanOver(from, from, to, most, vh) === 0, `a lean of ${most} over ${Math.abs(to - from)} px in a ${vh} px view: at most ${max.toFixed(0)} px, ${(1 + steep).toFixed(2)} times your walk`);
}
check(REST <= 16, `in the streets you are close to the middle of the window (${REST} px below it)`);
if (fails) { console.error(`${fails} failed`); process.exit(1); }
console.log('all camera checks passed');
