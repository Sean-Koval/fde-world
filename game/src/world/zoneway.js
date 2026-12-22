// The way across a side zone: a tap (or the map's "Walk there") sends you straight there when nothing is in the way, and
// round the buildings, fences and water when something is. The city has its own walk grid; a zone's is worked out here,
// once, from what it stands on: every solid thing's body, the 3D buildings' walls and the ground you cannot walk on.
import { Grid, astar, simplify } from './pathfind.js';
import { SolidIndex, feetBetween } from './solid.js';

const T = 16, FW = 10, FH = 6; // the feet, as in solid.js
const feetAt = (index, x, y, m = 0) => index.hits(x - FW / 2 - m, y - FH - 1 - m, FW + m * 2, FH + m * 2);

export function zoneGrid(rects, w, h) {
  const index = new SolidIndex(rects), grid = new Grid(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) grid.set(x, y, feetAt(index, x * T + 8, y * T + 11) ? 0 : 1);
  grid.feet = feetBetween(index); grid.index = index;
  return grid;
}
const straight = (index, ax, ay, bx, by) => {
  const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 3);
  for (let i = 1; i <= n; i++) if (feetAt(index, ax + (bx - ax) * i / n, ay + (by - ay) * i / n, i === n ? 0 : 0.5)) return false;
  return true;
};
// Points to walk through, in order, ending at (or as near as feet can get to) the target. Always at least one.
export function wayTo(grid, x, y, target) {
  const { index } = grid, tile = (px, py) => [Math.floor(px / T), Math.floor((py - 3) / T)];
  if (straight(index, x, y, target.x, target.y)) return [target];
  let [gx, gy] = tile(target.x, target.y); const free = !feetAt(index, target.x, target.y);
  if (!grid.inside(gx, gy)) return [target];
  if (!grid.walkable(gx, gy)) { // on a wall or a roof: the ground in front of it, else the nearest there is
    let down = gy; while (down < gy + 9 && grid.inside(gx, down) && !grid.walkable(gx, down)) down++;
    const n = grid.walkable(gx, down) ? [gx, down] : grid.nearestWalkable(gx, gy, 5); if (!n) return [target]; [gx, gy] = n;
  }
  const s = grid.nearestWalkable(...tile(x, y), 3), raw = s && astar(grid, s[0], s[1], gx, gy, { maxNodes: 9000 });
  if (!raw) return [target];
  const pts = simplify(raw).map(([a, b]) => ({ x: a * T + 8, y: b * T + 11 }));
  if (free && straight(index, pts.at(-1).x, pts.at(-1).y, target.x, target.y)) pts.push({ x: target.x, y: target.y });
  const out = []; let at = { x, y }; // cut the corners that need no turning
  for (let i = 0; i < pts.length;) { let j = pts.length - 1; while (j > i && !straight(index, at.x, at.y, pts[j].x, pts[j].y)) j--; out.push(at = pts[j]); i = j + 1; }
  return out;
}
// Everything solid in a running zone scene, as rectangles
export function zoneRects(scene) {
  const out = scene.colliders.filter(c => c.body && c.body.enable !== false).map(c => ({ x: c.body.x, y: c.body.y, w: c.body.width, h: c.body.height }));
  out.push(...scene.solids3d);
  scene.layer?.forEachTile(t => { if (t.collides) out.push({ x: t.pixelX, y: t.pixelY, w: t.width, h: t.height }); });
  return out;
}
