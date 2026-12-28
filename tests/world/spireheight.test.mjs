// How high you have climbed, seen from the hill: one lantern a floor, on the tower, twelve under each wing's balcony and
// higher for higher wings; the pennant only ever climbs; the board by the door has a pip for every floor, in its frame;
// the bands that light for a finished wing never run across a window.
//   node tests/world/spireheight.test.mjs
import { floorLamps, wingBands, pennantAt, towerWindows, BOARD, TW, TH } from '../../game/src/scenes/art-spire-tower.js';
let fails = 0, checks = 0;
const check = (ok, msg) => { checks++; if (!ok) { fails++; console.error('FAIL', msg); } };
const L = floorLamps();
check(L.length === 60 && L.every((l, i) => l.n === i + 1), 'a lantern for each of the sixty floors, in order');
for (const l of L) check(l.x > 0 && l.x + l.w < TW && l.y > 0 && l.y + l.h < TH, `lantern ${l.n} is on the picture`);
for (let i = 0; i < 60; i++) for (let j = i + 1; j < 60; j++) check(L[i].x + L[i].w < L[j].x || L[j].x + L[j].w < L[i].x || L[i].y + L[i].h < L[j].y || L[j].y + L[j].h < L[i].y, `lanterns ${i + 1} and ${j + 1} don't touch`);
for (let w = 1; w < 5; w++) check(Math.max(...L.slice(w * 12, w * 12 + 12).map(l => l.y)) < Math.min(...L.slice(w * 12 - 12, w * 12).map(l => l.y)), `wing ${w + 1}'s lanterns hang above wing ${w}'s`);
for (let n = 2; n <= 60; n++) { const a = pennantAt(n - 1), b = pennantAt(n); check(b.y <= a.y && b.x + 40 <= TW + 20, `the pennant never drops (floor ${n})`); }
check(pennantAt(1).y - pennantAt(60).y > 180, 'the pennant climbs most of the tower');
const P = Array.from({ length: 60 }, (_, i) => BOARD.pip(i + 1));
check(new Set(P.map(p => `${p.x},${p.y}`)).size === 60 && P.every(p => p.x >= 4 && p.x + p.w <= 44 && p.y >= 18 && p.y + p.h <= 46), 'the board has sixty pips inside its frame, clear of the number');
const wins = towerWindows().flatMap(w => [w, w.side]);
wingBands().forEach((band, i) => { check(band.length > 0, `wing ${i + 1} has a band to light`); for (const { q } of band) { const x0 = q[0][0], x1 = q[1][0], y0 = Math.min(...q.map(p => p[1])), y1 = Math.max(...q.map(p => p[1])); check(!wins.some(w => x0 < w.x + w.w && x1 > w.x && y0 < w.y + w.h && y1 > w.y), `wing ${i + 1}'s band stays off the windows`); } });
console.log(`${checks - fails} of ${checks} checks passed`);
process.exit(fails ? 1 : 0);
