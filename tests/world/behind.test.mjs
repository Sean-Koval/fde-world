// Walking behind buildings, the rules without a browser: a flat building blocks only a ground strip at its
// front edge (never its whole picture), a 3D one the ground it is drawn standing on, the strip's front edge is where the building is drawn from (so you
// pass behind it above that line and in front of it below), the door stands in front of the strip, and the
// "hidden" check says yes only when your feet are above the front edge and the picture covers you.
//   node tests/world/behind.test.mjs
import { buildCity, lotBoxes } from '../../game/src/world/citymap.js';
import { groundBase, hiddenBehind, BASE_DEPTH, playerBox } from '../../game/src/world/occlude.js';
import { readFileSync } from 'node:fs';

let fails = 0;
const check = (ok, msg) => { if (!ok) { fails++; console.log('FAIL ' + msg); } };

// groundBase
{
  const b = groundBase({ x: 10, y: 100, w: 80, h: 120 });
  check(b.x === 10 && b.w === 80 && b.y + b.h === 220 && b.h === BASE_DEPTH, `groundBase keeps the front edge and is ${BASE_DEPTH}px deep (${JSON.stringify(b)})`);
  const s = groundBase({ x: 0, y: 0, w: 10, h: 8 });
  check(s.h === 8 && s.y === 0, 'a box shallower than the base depth stays whole');
}

// hiddenBehind
{
  const o = { rect: { x: 100, y: 100, w: 100, h: 140 }, front: 220 };
  check(hiddenBehind(o, 150, 200), 'feet above the front edge, inside the picture: hidden');
  check(!hiddenBehind(o, 150, 220), 'feet on the front edge: in front, not hidden');
  check(!hiddenBehind(o, 150, 240), 'feet below the front edge: in front, not hidden');
  check(!hiddenBehind(o, 60, 200), 'beside the picture: not hidden');
  check(!hiddenBehind(o, 150, 90), 'above the picture: not hidden');
  check(!hiddenBehind(o, 95, 200), 'only a sliver behind the edge of the picture: not hidden');
  const pb = playerBox(0, 0); check(pb.y + pb.h <= 0 && pb.h >= 20, 'the player box sits above the feet');
}

// every lot in the real city
const index = JSON.parse(readFileSync(new URL('../../game/src/data/index.json', import.meta.url), 'utf8'));
const list = index.scenarios.map(s => ({ id: s.id, vertical: s.vertical, tier: s.tier, company: s.company }));
const city = buildCity(list);
let n = 0;
for (const lot of city.lots) {
  const b = lotBoxes(lot); if (!b) continue; n++;
  const name = lot.id || lot.kind;
  const front = b.footprint.y + b.footprint.h;
  if (b.solid) {
    // a 3D building blocks exactly the ground it is drawn standing on: every wall row, no more than its footprint
    const f = b.footprint, area = b.solid.reduce((n, r) => n + r.w * r.h, 0);
    check(b.solid.every(r => r.x >= f.x - 1 && r.y >= f.y - 1 && r.x + r.w <= f.x + f.w + 1 && r.y + r.h <= f.y + f.h + 1), `${name}: every solid piece lies inside its drawn ground`);
    check(area > f.w * f.h * 0.5 && area <= f.w * f.h + 1, `${name}: the solid pieces fill its ground (${Math.round(100 * area / f.w / f.h)}%)`);
    // behind the back wall, where the building still stands taller than you
    const bx = b.sprite.x + b.sprite.w / 2 + 8;
    check(hiddenBehind({ rect: b.sprite, front }, bx, f.y - 4), `${name}: standing behind it counts as hidden`);
    check(!hiddenBehind({ rect: b.sprite, front }, bx, front + 12), `${name}: standing in front of it does not`);
    check(b.apron.y + b.apron.h > front, `${name}: the door's apron reaches in front of the building`);
    continue;
  }
  check(b.base.h <= BASE_DEPTH && b.base.h < b.footprint.h / 2, `${name}: the base is a strip, not the whole building (${b.base.h} of ${b.footprint.h}px)`);
  check(b.base.y + b.base.h === b.footprint.y + b.footprint.h, `${name}: the base sits at the building's front edge`);
  check(b.base.x === b.footprint.x && b.base.w === b.footprint.w, `${name}: the base spans the building's width`);
  // a spot behind the building, above the base, in the middle of the picture
  check(hiddenBehind({ rect: b.sprite, front }, b.sprite.x + b.sprite.w / 2, b.base.y - 10), `${name}: standing behind it counts as hidden`);
  check(!hiddenBehind({ rect: b.sprite, front }, b.sprite.x + b.sprite.w / 2, front + 12), `${name}: standing at the door does not`);
  check(b.apron.y + b.apron.h > front, `${name}: the door's apron reaches in front of the base`);
}
check(n >= 10, `checked every building (${n})`);

console.log(fails ? `${fails} failure(s)` : `ok   buildings block only their ground base (${n} buildings)`);
process.exit(fails ? 1 : 0);
