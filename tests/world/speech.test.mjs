// Speech bubbles: placement stays inside the bounds, sits above the speaker when it fits, flips under when it
// doesn't, steps aside from bubbles already on screen, and reading time grows with the line.
//   node tests/world/speech.test.mjs
import { placeBubble, readMs } from '../../game/src/hud/speech.js';
let fails = 0;
const check = (ok, msg) => { if (!ok) { fails++; console.error('FAIL', msg); } else console.log('ok  ', msg); };
const inside = (p, w, h, b) => p.left >= b.left && p.top >= b.top && p.left + w <= b.right && p.top + h <= b.bottom;
const overlap = (p, w, h, r) => p.left < r.left + r.width && p.left + w > r.left && p.top < r.top + r.height && p.top + h > r.top;

const B = { left: 0, top: 0, right: 1000, bottom: 700 };
let p = placeBubble({ x: 500, top: 400, bottom: 440 }, 300, 90, B);
check(p.side === 'above' && p.top + 90 <= 400 && inside(p, 300, 90, B), 'room above: the bubble sits over the head');
p = placeBubble({ x: 500, top: 40, bottom: 80 }, 300, 90, B);
check(p.side === 'below' && p.top >= 80 && inside(p, 300, 90, B), 'no room above: the bubble flips under the feet');
for (const x of [0, 8, 990, 1000]) {
  p = placeBubble({ x, top: 400, bottom: 440 }, 320, 120, B);
  check(inside(p, 320, 120, B) && p.tailX >= 14 && p.tailX <= 306, `speaker at the edge (x=${x}): bubble stays on screen, tail inside it`);
}
const phone = { left: 0, top: 52, right: 390, bottom: 844 };
p = placeBubble({ x: 200, top: 300, bottom: 340 }, 370, 140, phone);
check(inside(p, 370, 140, phone), 'phone width: a wide bubble is clamped inside');
const first = placeBubble({ x: 480, top: 400, bottom: 440 }, 300, 90, B);
const taken = [{ left: first.left, top: first.top, width: 300, height: 90 }];
p = placeBubble({ x: 520, top: 400, bottom: 440 }, 300, 90, B, taken);
check(!overlap(p, 300, 90, taken[0]) && inside(p, 300, 90, B), 'two speakers side by side: the second bubble steps aside');
check(readMs('ok') === 3200 && readMs('x'.repeat(100)) > readMs('x'.repeat(20)) && readMs('x'.repeat(2000)) === 11000, 'reading time grows with the line, within limits');
console.log(fails ? `${fails} failed` : 'speech bubble placement ok');
process.exit(fails ? 1 : 0);
