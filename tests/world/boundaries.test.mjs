// The ground round every 3D building, by the numbers: walls, railings, planters, posts and the sides of steps block
// where they are drawn, and the only way to a front door is up its own steps or path.
//   1. every door is reachable: feet get from the street to the doorstep
//   2. nothing else is: with the front of the approach shut, no spot by the door can be reached from beside or behind
//   3. rails hold: step sideways off the steps at any height and something solid is in the way, right up to the wall
//   4. no traps: a person pushed along every edge, every way, never ends up in a wall and can always walk off again
//   node tests/world/boundaries.test.mjs
import { readFileSync } from 'node:fs';
import { BLD } from '../../game/src/world/bld3d-meta.js';
import { buildCity, lotBoxes } from '../../game/src/world/citymap.js';
import { buildPark } from '../../game/src/world/parkmap.js';
import { SolidIndex, cornerSlip, wallsAhead, atEntrance } from '../../game/src/world/solid.js';

let fails = 0, checks = 0;
const check = (ok, msg) => { checks++; if (!ok) { fails++; if (fails < 60) console.error('FAIL', msg); } return ok; };
// the feet: the box the game gives the player (world/assets.js makeChar), placed by the point they stand on
const FW = 10, FH = 6, box = (x, y) => [x - FW / 2, y - FH - 1, FW, FH];

// flood the free ground round one building, one pixel at a time
function flood(index, area, starts, shut = () => false) {
  const { x0, y0, w, h } = area, seen = new Uint8Array(w * h), q = [];
  const free = (x, y) => !index.hits(...box(x, y)) && !shut(x, y);
  for (const [x, y] of starts) { const i = (y - y0) * w + x - x0; if (!seen[i] && free(x, y)) { seen[i] = 1; q.push(i); } }
  while (q.length) {
    const i = q.pop(), x = i % w + x0, y = (i / w | 0) + y0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = x + dx, b = y + dy; if (a < x0 || b < y0 || a >= x0 + w || b >= y0 + h) continue;
      const j = (b - y0) * w + a - x0; if (seen[j] || !free(a, b)) continue; seen[j] = 1; q.push(j);
    }
  }
  return { has: (x, y) => !!seen[(y - y0) * w + x - x0], n: seen.reduce((s, v) => s + v, 0) };
}

// one frame of the game's own walking (scenes/City.js update + Arcade's push-out), enough to find corners that trap you
function walk(index, x, y, dx, dy, frames, inside) {
  let vx = 0, vy = 0; const dt = 1 / 60, speed = 74, k = 1 - Math.exp(-14 * dt), l = Math.hypot(dx, dy);
  for (let i = 0; i < frames; i++) {
    vx += (dx / l * speed - vx) * k; vy += (dy / l * speed - vy) * k;
    const [bx, by] = box(x, y), slip = cornerSlip(index, { x: bx, y: by, width: FW, height: FH }, dx / l * speed, dy / l * speed);
    ({ x: vx, y: vy } = wallsAhead(index, { x: bx, y: by, width: FW, height: FH }, vx + (slip?.x || 0), vy + (slip?.y || 0), dt * 2));
    x += vx * dt; y += vy * dt;
    { const [ax, ay, aw, ah] = box(x, y); if (index.hits(ax + .05, ay + .05, aw - .1, ah - .1)) inside(); }
  }
  return [x, y];
}

for (const [name, m] of Object.entries(BLD)) {
  if (!m.door || !m.solid?.length) continue;
  const rects = m.solid.map(([x, y, w, h]) => ({ x, y, w, h })), index = new SolidIndex(rects.map(r => ({ ...r, x: r.x + 512, y: r.y + 512 })));
  const O = 512, lot = { door: { x: O + m.door.x, y: O + m.h }, sill: { x: O + m.sill.x, y: O + m.sill.y } };
  const area = { x0: O - 40, y0: O - 40 + Math.floor(m.footprint.y), w: m.w + 80, h: Math.ceil(m.h - m.footprint.y) + 90 };
  const bottom = area.y0 + area.h - 1;
  // 1. from the street in front, up to the doorstep: within a step of the sill
  const street = [[Math.round(lot.door.x), bottom]];
  const all = flood(index, area, street);
  let nearest = 1e9;
  for (let y = area.y0; y < area.y0 + area.h; y++) for (let x = area.x0; x < area.x0 + area.w; x++) if (all.has(x, y)) nearest = Math.min(nearest, Math.hypot(x - lot.sill.x, y - lot.sill.y));
  check(nearest <= 9, `${name}: feet reach the doorstep (closest ${nearest.toFixed(1)}px from it)`);
  // the game offers the door there, and in front of the steps
  check(atEntrance(lot, Math.round(lot.door.x), Math.round(lot.door.y) + 8), `${name}: the door is offered at the foot of its steps`);

  const rise = lot.door.y - lot.sill.y;
  if (m.door.y - m.sill.y >= 8) {
    // 2. shut the foot of the steps: nobody gets near the doorstep any other way
    const gate = lot.door.y - 6;
    const round = flood(index, area, [[area.x0, bottom], [area.x0 + area.w - 1, bottom], [area.x0, area.y0], [area.x0 + area.w - 1, area.y0]],
      (x, y) => Math.abs(y - gate) <= 4 && Math.abs(x - lot.door.x) < 24);
    let side = null;
    for (let y = Math.ceil(lot.sill.y) - 2; y < gate - 6 && !side; y++) for (let x = area.x0; x < area.x0 + area.w; x++)
      if (round.has(x, y) && atEntrance(lot, x, y) && Math.abs(x - (lot.door.x + (lot.sill.x - lot.door.x) * (lot.door.y - y) / rise)) < m.door.w / 2 + 2) { side = [x - O, y - O]; break; }
    check(!side, `${name}: the steps can be reached without climbing them, at ${side}`);
    // 3. the rails: off the middle of the steps at every height, solid within reach on both sides
    for (let y = Math.ceil(lot.sill.y) + 7; y < O + m.door.y - 3; y += 1) {
      const cx = Math.round(lot.door.x + (lot.sill.x - lot.door.x) * (lot.door.y - y) / rise);
      for (const s of [-1, 1]) {
        let d = 0; while (d < 60 && !index.hits(...box(cx + s * d, y))) d++;
        check(d < 34, `${name}: no rail or wall ${s < 0 ? 'left' : 'right'} of the steps at height ${Math.round(lot.door.y - y)} (${d}px open)`);
      }
    }
  }
  // 4. every edge, pushed every way
  let inWall = 0, stuck = null, tries = 0;
  const f = { x: O + m.footprint.x, y: O + m.footprint.y, w: m.footprint.w, h: m.footprint.h };
  const ring = [];
  for (let x = f.x - 12; x <= f.x + f.w + 12; x += 5) ring.push([x, f.y - 12], [x, f.y + f.h + 18]);
  for (let y = f.y - 12; y <= f.y + f.h + 18; y += 5) ring.push([f.x - 14, y], [f.x + f.w + 14, y]);
  // and from inside the steps and courts, wherever feet can stand
  for (let y = area.y0; y < area.y0 + area.h; y += 7) for (let x = area.x0; x < area.x0 + area.w; x += 7) if (all.has(x, y) && x > f.x && x < f.x + f.w && y > f.y && y < f.y + f.h) ring.push([x, y]);
  for (const [sx, sy] of ring) {
    if (index.hits(...box(sx, sy))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const [x, y] = walk(index, sx, sy, dx, dy, 70, () => { inWall++; }); tries++;
      let best = 0;
      for (const [ex, ey] of [[-dx, -dy], [0, 1], [0, -1], [1, 0], [-1, 0]]) { if (!ex && !ey) continue; const [ax, ay] = walk(index, x, y, ex, ey, 24, () => { inWall++; }); best = Math.max(best, Math.hypot(ax - x, ay - y)); if (best > 10) break; }
      if (best < 10 && !stuck) stuck = [Math.round(x - O), Math.round(y - O)];
    }
  }
  check(!inWall, `${name}: feet went into a wall ${inWall} time(s)`);
  check(!stuck, `${name}: pushed into a corner at ${stuck} and couldn't walk off`);
  check(tries > 100, `${name}: walked its edges (${tries} pushes)`);
}

// where they stand: every door in the city and the park has open ground in front of it, clear of the neighbours' walls
const cos = JSON.parse(readFileSync(new URL('../../game/src/data/index.json', import.meta.url), 'utf8')).scenarios;
for (const map of [buildCity(cos), buildPark(cos)]) {
  const boxes = map.lots.map(l => [l, lotBoxes(l)]).filter(([, b]) => b);
  const index = new SolidIndex(boxes.flatMap(([, b]) => b.solid || [b.base]));
  const [l0, b0] = boxes[0], doorOf = (b) => [Math.round(b.apron.x + b.apron.w / 2), Math.round(b.apron.y + b.apron.h - 28 + 14)];
  const area = { x0: 8, y0: 8, w: map.W * 16 - 16, h: map.H * 16 - 16 };
  const net = flood(index, area, [doorOf(b0)]);
  for (const [l, b] of boxes) check(net.has(...doorOf(b)), `${l.id || l.kind}: its door can be walked to from ${l0.id || l0.kind}`);
}
console.log(fails ? `${fails} of ${checks} boundary checks failed` : `boundaries: all ${checks} checks pass (${Object.keys(BLD).length} buildings)`);
process.exit(fails ? 1 : 0);
