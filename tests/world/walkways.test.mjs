// Walkways: the city is for walking, so this checks the built map (no browser) for the things that make a
// street easy to walk: clear walking lanes, a way out of every door, squares you can cross, one joined-up
// network, and tram rails you can step on.
//   node tests/world/walkways.test.mjs
// What it proves, on the map buildCity makes from the real company list (and from a short list, which leaves
// empty lots):
//   1. every walking-lane tile is paved, inside no building, and under no prop (no tree, lamp or bench);
//   2. trees and shrubs on a promenade stand only in its planting strip, never on the paving beside it;
//   3. every door opens onto a clear path that reaches a walking lane within a few steps;
//   4. every square can be crossed straight through north-south and east-west, and its walking ring is clear;
//   5. everywhere you can walk is one connected network (map edges, doors, parks, plaza, tram stops);
//   6. every rail tile is paved and clear, so the tram's track never fences anyone in.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { buildCity, PROP_META, FOLIAGE, lotBoxes, blockedTiles, isPedTile, promTile, W, H, T } from '../../game/src/world/citymap.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const index = JSON.parse(readFileSync(path.join(ROOT, 'game/src/data/index.json'), 'utf8'));
let fails = 0;
const check = (ok, msg) => { if (!ok) { fails++; if (fails < 40) console.error('FAIL', msg); } };

const propBase = (p) => {
  const m = PROP_META[p.name]; const left = p.x - m.a[0] * m.w, top = p.y - m.a[1] * m.h;
  return { x: left + m.c[0], y: top + m.c[1], w: m.c[2], h: m.c[3] };
};

const cos = index.scenarios.map(s => ({ id: s.id, vertical: s.vertical, tier: s.tier, company: s.company }));
for (const [label, list] of [['all companies', cos], ['first five companies', cos.slice(0, 5)]]) {
  const city = buildCity(list);
  const g = city.ground, idx = (x, y) => y * W + x, inMap = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  // what stands where
  const building = new Uint8Array(W * H), prop = new Array(W * H).fill(null);
  const lots = city.lots.map(l => ({ l, b: lotBoxes(l) })).filter(o => o.b);
  for (const { b } of lots) for (const [x, y] of blockedTiles(b.footprint)) building[idx(x, y)] = 1;
  const props = city.props.filter(p => PROP_META[p.name]);
  for (const p of props) for (const [x, y] of blockedTiles(propBase(p))) prop[idx(x, y)] = p;
  const open = (x, y) => inMap(x, y) && isPedTile(g[y][x]) && !building[idx(x, y)] && !prop[idx(x, y)];
  const name = (x, y) => `tile ${x},${y} (${g[y]?.[x]}${prop[idx(x, y)] ? ', ' + prop[idx(x, y)].name : ''}${building[idx(x, y)] ? ', building' : ''})`;
  check(!props.some(p => p.name === 'hydrant'), `${label}: there is a hydrant, but the city has no roads`);

  // 1 + 2. promenades
  const xy = promTile;
  const inSquare = (x, y) => city.squares.some(s => x >= s.x0 && x <= s.x1 && y >= s.y0 && y <= s.y1);
  let laneTiles = 0;
  const planted = new Set(city.borders.map(String)); // garden beds, where a street stops at the trees
  for (const p of city.promenades) {
    for (let pos = p.from; pos <= p.to; pos++) {
      for (const off of p.lanes) {
        const [x, y] = xy(p, pos, off); if (!inMap(x, y)) continue;
        laneTiles++;
        check(open(x, y), `${label}: walking lane of ${p.id} is blocked at ${name(x, y)}`);
      }
      for (const off of [0, 2]) { // the paving either side of the planting strip: furniture only, never a tree
        const [x, y] = xy(p, pos, off); if (!inMap(x, y) || inSquare(x, y)) continue;
        const q = prop[idx(x, y)];
        check(!q || !FOLIAGE.has(q.name) || planted.has(`${x},${y}`), `${label}: ${q?.name} on the paving beside the planting strip of ${p.id} at ${name(x, y)}`);
      }
    }
  }
  check(laneTiles > 1000, `${label}: only ${laneTiles} walking-lane tiles`);

  // 3. doors: from the paving just outside each door, a clear path reaches a walking lane within a few steps
  const lane = new Uint8Array(W * H);
  for (const p of city.promenades) for (let pos = p.from; pos <= p.to; pos++) for (const off of p.lanes) { const [x, y] = xy(p, pos, off); if (inMap(x, y)) lane[idx(x, y)] = 1; }
  const steps = (sx, sy, limit) => { // breadth-first walk over open tiles; distance to the nearest lane tile
    const seen = new Map([[idx(sx, sy), 0]]), q = [[sx, sy]];
    while (q.length) {
      const [x, y] = q.shift(), d = seen.get(idx(x, y));
      if (lane[idx(x, y)]) return d;
      if (d >= limit) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (open(nx, ny) && !seen.has(idx(nx, ny))) { seen.set(idx(nx, ny), d + 1); q.push([nx, ny]); } }
    }
    return Infinity;
  };
  for (const { l, b } of lots) {
    const dx = b.apron.x + b.apron.w / 2, dy = b.footprint.y + b.footprint.h; // the door's centre, at the foot of the wall
    let tx = Math.floor(dx / T), ty = Math.floor(dy / T);
    while (ty < H && !open(tx, ty)) ty++; // the first open tile straight out of the door
    check(ty - Math.floor(dy / T) <= 2, `${label}: nothing open straight out of the door of ${l.id || l.kind} (${name(tx, Math.floor(dy / T))})`);
    const limit = l.kind === 'company' ? 3 : 12; // a company door opens onto a promenade; the plaza's buildings stand back from it
    const d = steps(tx, ty, limit);
    check(d <= limit, `${label}: from the door of ${l.id || l.kind} at ${tx},${ty} the nearest walking lane is ${d} steps away (at most ${limit})`);
  }

  // 4. squares: the ring round the feature is clear, and you can walk straight across both ways
  for (const s of city.squares) {
    for (let y = s.y0; y <= s.y1; y++) for (let x = s.x0; x <= s.x1; x++) {
      if (!inMap(x, y) || (x >= s.c && x <= s.c + 2 && y >= s.r && y <= s.r + 2)) continue;
      check(open(x, y), `${label}: square at ${s.c},${s.r} has its walking ring blocked at ${name(x, y)}`);
    }
    const y1 = Math.min(s.y1, H - 1);
    for (const x of [s.x0, s.x1]) for (let y = s.y0; y <= y1; y++) check(open(x, y), `${label}: can't cross the square at ${s.c},${s.r} north-south at ${name(x, y)}`);
    for (const y of [s.y0, y1]) for (let x = s.x0; x <= s.x1; x++) check(open(x, y), `${label}: can't cross the square at ${s.c},${s.r} east-west at ${name(x, y)}`);
    // and each side opens onto the way on (a promenade, or the road out of town), unless it is the map's edge or the
    // city's border of trees (a road end that isn't a way out stops at the trees: docs/MAP-EDGES.md)
    const sides = { north: [...Array(s.x1 - s.x0 + 1)].map((_, k) => [s.x0 + k, s.y0 - 1]), south: [...Array(s.x1 - s.x0 + 1)].map((_, k) => [s.x0 + k, y1 + 1]),
      west: [...Array(y1 - s.y0 + 1)].map((_, k) => [s.x0 - 1, s.y0 + k]), east: [...Array(y1 - s.y0 + 1)].map((_, k) => [s.x1 + 1, s.y0 + k]) };
    for (const [side, tiles] of Object.entries(sides)) {
      const inside = tiles.filter(([x, y]) => inMap(x, y) && x >= 2 && y >= 2 && x < W - 2 && y < H - 2); if (!inside.length) continue;
      check(inside.some(([x, y]) => open(x, y)), `${label}: the ${side} side of the square at ${s.c},${s.r} leads nowhere`);
    }
  }

  // 5. one network: every open tile reaches every other
  const comp = new Int32Array(W * H).fill(-1), sizes = [];
  for (let i = 0; i < W * H; i++) {
    const x0 = i % W, y0 = (i / W) | 0; if (!open(x0, y0) || comp[i] >= 0) continue;
    const q = [i]; comp[i] = sizes.length; let n = 0;
    while (q.length) { const c = q.pop(); n++; const x = c % W, y = (c / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (open(nx, ny) && comp[idx(nx, ny)] < 0) { comp[idx(nx, ny)] = sizes.length; q.push(idx(nx, ny)); } } }
    sizes.push(n);
  }
  const main = sizes.indexOf(Math.max(...sizes));
  check(sizes.length === 1, `${label}: the walkable area is in ${sizes.length} pieces (${sizes.join(', ')})`);
  if (sizes.length > 1) for (let i = 0; i < W * H; i++) if (comp[i] >= 0 && comp[i] !== main) { check(false, `${label}: cut off at ${name(i % W, (i / W) | 0)}`); break; }
  for (const e of city.ends) { const x = Math.floor(e.x), y = Math.floor(e.y); check(open(x, y) && comp[idx(x, y)] === main, `${label}: the ${e.dir} way out at ${name(x, y)} is not on the network`); }
  for (const s of city.tramStops) check(open(s.x, s.y) || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => open(s.x + dx, s.y + dy)), `${label}: tram stop ${s.id} can't be reached`);

  // 6. rails: paved, clear, walkable
  for (const [x, y] of city.tram.rails) check(open(x, y), `${label}: rail ${name(x, y)} is not walkable`);
  check(city.tram.rails.length > 60, `${label}: only ${city.tram.rails.length} rail tiles`);

  console.log(`${label}: ${laneTiles} walking-lane tiles, ${lots.length} doors, ${city.squares.length} squares, ${city.tram.rails.length} rail tiles, ${sizes.length} walkable piece(s) of ${sizes.reduce((a, b) => a + b, 0)} tiles`);
}
console.log(fails ? `FAIL ${fails} problem(s) with the walkways` : 'ok   walkways are clear and joined up');
process.exit(fails ? 1 : 0);
