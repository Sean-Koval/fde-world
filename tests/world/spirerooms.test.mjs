// The sixty rooms of the Spire (world/spirerooms.js), no browser: on every floor you can stand by the master, the
// resident, both notes, the floor's object, the lift and the stairs, walking from the lift; no furniture stands on a
// spot, on other furniture, in a wall or in front of anyone you talk to; the piece each floor is named for is there;
// neighbouring floors differ; every name on a plan has a drawing.
//   node tests/world/spirerooms.test.mjs
import { ITEMS, KIT, BOARD, planOf, spotList, walkGrid, solidsOf, isLanding, wingNo, RW, FRONT, WALL, SIDE } from '../../game/src/world/spirerooms.js';
import { DRAWN } from '../../game/src/scenes/art-spire-items.js';
import { HIGH_FLOORS } from '../../game/src/core/tower-high.js';
import { readFileSync } from 'node:fs';
// floors 1 to 12 are listed in core/tower.js, which also loads the game's data, so they are read as text
const LOW = [...readFileSync(new URL('../../game/src/core/tower.js', import.meta.url), 'utf8').matchAll(/\{ n: (\d+),( boss: true,)?.*?name: '([^']+)'/g)].map(m => ({ n: +m[1], boss: !!m[2], name: m[3] }));
const FLOORS = [...LOW, ...HIGH_FLOORS];
let fails = 0, checks = 0;
const check = (ok, msg) => { checks++; if (!ok) { fails++; console.error('FAIL', msg); } };
const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

for (const name of Object.keys(ITEMS)) check(DRAWN[name], `${name} has a drawing`);
check(FLOORS.length === 60, 'sixty floors');
const seen = new Map();
for (let n = 1; n <= 60; n++) {
  const p = planOf(n), spots = spotList(p), g = walkGrid(p), who = `floor ${n} (${FLOORS[n - 1].name})`;
  check(isLanding(n) === !!FLOORS[n - 1].boss, `${who}: a control room exactly on the landings`);
  check(isLanding(n) ? !!BOARD[n] && p.items.filter(i => i.name === 'console').length === 2 && p.wall.some(w => w.kind === 'board') : !!KIT[n], `${who}: has its own furniture list, or a wall board and two consoles`);
  for (const s of spots) check(g.near(s), `${who}: you can walk to the ${s.id}`);
  check(g.shut < g.all * 0.02, `${who}: no corner you can see but not reach (${g.shut} cells)`);
  check(new Set(spots.map(s => s.id)).size === 8, `${who}: eight things to use`);
  for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) check(Math.hypot(spots[i].x - spots[j].x, spots[i].y - spots[j].y) > 34, `${who}: ${spots[i].id} and ${spots[j].id} are far enough apart to pick one`);
  check(p.items.length >= 8, `${who}: furnished (${p.items.length})`);
  for (const [k, i] of p.items.entries()) {
    check(i.box.x >= SIDE && i.box.x + i.box.w <= RW - SIDE && i.box.y >= WALL && i.box.y + i.box.h <= FRONT + 1, `${who}: ${i.name} inside the room`);
    check(!spots.some(s => Math.abs(i.x - s.x) < i.box.w / 2 + 10 && i.y > s.y && i.box.y < s.y + 24), `${who}: ${i.name} leaves room to stand`);
    check(!p.items.slice(k + 1).some(q => hit(i.box, q.box)), `${who}: ${i.name} stands on nothing`);
    check(!p.mass.some(m => m.rects.some(r => hit(i.box, r))), `${who}: ${i.name} not in the closed corner`);
    for (const m of [p.master, p.resident]) check(!(i.y > m.y && hit(i.pic, { x: m.x - 7, y: m.y - 28, w: 14, h: 26 })), `${who}: ${i.name} hides nobody`);
  }
  if (!isLanding(n)) {
    const [wall, rest] = KIT[n], first = rest.split(' ')[0], have = name => p.items.some(i => i.name === name) || p.wall.some(w => w.name === name);
    check(!wall || have(wall), `${who}: ${wall} on the wall`); check(have(first), `${who}: ${first} on the floor`);
  }
  const w = p.wall.map(q => [q.x, q.x + q.w]).sort((a, b) => a[0] - b[0]);
  check(w.every((q, i) => !i || q[0] >= w[i - 1][1]), `${who}: nothing on the wall overlaps`);
  check(w[0][0] >= 70 && w[w.length - 1][1] <= 314, `${who}: the wall keeps clear of the lift and the stairs`);
  // the plan never blocks where you arrive: off the lift, at the head of the stairs down, at the foot of the stairs up
  const sol = solidsOf(p); for (const a of [[p.lift.x, WALL + 18], [p.up.x, WALL + 18], ...(n > 1 ? [[p.down.x, p.down.y + 8]] : [[p.door.x, p.door.y]])]) check(!sol.some(s => s.y > 0 && hit(s, { x: a[0] - 5, y: a[1] - 5, w: 10, h: 5 })), `${who}: clear where you arrive (${a})`);
  const key = JSON.stringify([p.master, p.items.map(i => [i.name, i.x, i.y])]); check(!seen.has(key), `${who}: not the same room as floor ${seen.get(key)}`); seen.set(key, n);
  if (n > 1) { const q = planOf(n - 1), A = new Set(q.items.map(i => i.name)), B = new Set(p.items.map(i => i.name)), own = [...A].filter(x => !B.has(x)).length + [...B].filter(x => !A.has(x)).length; check(Math.abs(p.master.x - q.master.x) > 8 || own >= 5, `${who}: looks different from the floor below (${own} kinds of thing differ)`); }
}
for (let w = 1; w <= 5; w++) { const s = new Set(); for (let n = 1; n <= 60; n++) if (wingNo(n) === w) s.add(planOf(n).set + planOf(n).mirror); check(s.size >= 4, `wing ${w}: at least four plans (${s.size})`); }
console.log(fails ? `FAIL ${fails} of ${checks} checks on the Spire's rooms` : `ok ${checks} checks on the Spire's sixty rooms`);
process.exit(fails ? 1 : 0);
