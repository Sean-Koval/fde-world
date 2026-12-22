// Walking inside a building, with no Phaser: solids, sliding along them, the grid people find their way on, and where
// to stand to talk to someone or look at something. World units: 16 to a tile.
import { Grid, astar, simplify } from '../world/pathfind.js';
export const U = 16, CELL = 8, HALF = { w: 4.5, h: 2.5 };

const hit = (s, x, y, hw = HALF.w, hh = HALF.h) => x + hw > s.x && x - hw < s.x + s.w && y + hh > s.y && y - hh < s.y + s.h;
export const blocked = (solids, x, y) => solids.some(s => hit(s, x, y));

// Move by (dx, dy), sliding along what is in the way. A shoulder caught on a corner slips round it.
export function slide(solids, x, y, dx, dy) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 2)), sx = dx / n, sy = dy / n; let bx = false, by = false;
  for (let i = 0; i < n; i++) {
    if (sx) { if (!blocked(solids, x + sx, y)) x += sx; else { bx = true; if (!dy) { const k = nudge(solids, x + sx, y, 'y'), t = y + k * Math.min(1, Math.abs(sx)); if (k && !blocked(solids, x, t)) y = t; } } }
    if (sy) { if (!blocked(solids, x, y + sy)) y += sy; else { by = true; if (!dx) { const k = nudge(solids, x, y + sy, 'x'), t = x + k * Math.min(1, Math.abs(sy)); if (k && !blocked(solids, t, y)) x = t; } } }
  }
  return { x, y, bx, by };
}
function nudge(solids, x, y, axis) { for (let d = 1; d <= 6; d++) { for (const s of [1, -1]) if (!blocked(solids, axis === 'x' ? x + s * d : x, axis === 'y' ? y + s * d : y)) return s; } return 0; }

export function navOf(solids, W, H) {
  const g = new Grid(W * 2, H * 2);
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (solids.some(s => hit(s, x * CELL + 4, y * CELL + 4, 5, 3.4))) g.set(x, y, 0);
  // keep a little clear of furniture where there is room
  const near = []; for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (g.walkable(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !g.walkable(x + a, y + b))) near.push([x, y]);
  for (const [x, y] of near) g.set(x, y, 2);
  return g;
}
export const cellOf = (x, y) => [Math.floor(x / CELL), Math.floor(y / CELL)];
export const mid = ([x, y]) => [x * CELL + 4, y * CELL + 4];
// Every cell that can be walked to from a point.
export function reach(g, x, y) {
  const s = g.nearestWalkable(...cellOf(x, y), 8), seen = new Uint8Array(g.w * g.h); if (!s) return seen;
  const q = [s]; seen[g.idx(...s)] = 1;
  while (q.length) { const [a, b] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = a + dx, ny = b + dy; if (g.walkable(nx, ny) && !seen[g.idx(nx, ny)]) { seen[g.idx(nx, ny)] = 1; q.push([nx, ny]); } } }
  return seen;
}
export function route(g, x0, y0, x1, y1) {
  const s = g.nearestWalkable(...cellOf(x0, y0), 6), e = g.nearestWalkable(...cellOf(x1, y1), 6); if (!s || !e) return null;
  const p = astar(g, s[0], s[1], e[0], e[1], { maxNodes: 20000 }); if (!p) return null;
  return simplify(p).slice(1).map(mid);
}
// The cell nearest to a target you can stand on, preferring the side it faces.
const DIR = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export function standBy(g, ok, x, y, face = 'down', maxR = 64) {
  let best = null, bd = 1e9; const [fx, fy] = DIR[face] || DIR.down;
  for (let cy = 0; cy < g.h; cy++) for (let cx = 0; cx < g.w; cx++) {
    if (!ok[g.idx(cx, cy)]) continue; const [px, py] = mid([cx, cy]), dx = px - x, dy = py - y, d = Math.hypot(dx, dy); if (d > maxR || d < 12) continue;
    const along = (dx * fx + dy * fy) / d, s = d + (1 - along) * 24 + (Math.abs(d - 18) < 5 ? -3 : 0); if (s < bd) { bd = s; best = [px, py]; }
  }
  return best;
}
