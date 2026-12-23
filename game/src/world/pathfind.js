// A* on a tile grid. cost[i] = 0 blocked, otherwise the step cost multiplier. 8 directions, no corner cutting.
export class Grid {
  constructor(w, h) { this.w = w; this.h = h; this.cost = new Uint8Array(w * h).fill(1); }
  idx(x, y) { return y * this.w + x; }
  inside(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  walkable(x, y) { return this.inside(x, y) && this.cost[this.idx(x, y)] > 0; }
  set(x, y, c) { if (this.inside(x, y)) this.cost[this.idx(x, y)] = c; }
  nearestWalkable(x, y, maxR = 6) {
    if (this.walkable(x, y)) return [x, y];
    for (let r = 1; r <= maxR; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      if (this.walkable(x + dx, y + dy)) return [x + dx, y + dy];
    }
    return null;
  }
}

class Heap {
  constructor() { this.a = []; }
  push(n) { const a = this.a; a.push(n); let i = a.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (a[p].f <= a[i].f) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() {
    const a = this.a; const top = a[0]; const last = a.pop();
    if (a.length) { a[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < a.length && a[l].f < a[m].f) m = l; if (r < a.length && a[r].f < a[m].f) m = r; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } }
    return top;
  }
  get size() { return this.a.length; }
}

const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

// Returns [[x,y], ...] tiles from start to goal (inclusive) or null. allow(i) optionally restricts tiles.
// near: when there is no way to the goal, the path to the closest tile you can reach, if one is within that many tiles.
export function astar(grid, sx, sy, gx, gy, { allow = null, maxNodes = 6000, near = 0 } = {}) {
  if (!grid.inside(sx, sy) || !grid.inside(gx, gy)) return null;
  const ok = (x, y) => grid.walkable(x, y) && (!allow || allow(grid.idx(x, y)));
  if (!ok(gx, gy)) return null;
  const W = grid.w;
  const g = new Float32Array(grid.w * grid.h).fill(Infinity);
  const from = new Int32Array(grid.w * grid.h).fill(-1);
  const closed = new Uint8Array(grid.w * grid.h);
  const h = (x, y) => { const dx = Math.abs(x - gx), dy = Math.abs(y - gy); return (dx + dy) + (1.414 - 2) * Math.min(dx, dy); };
  const open = new Heap();
  const s = sy * W + sx; g[s] = 0; open.push({ i: s, f: h(sx, sy) });
  let n = 0, best = -1, bestD = near;
  const back = (c) => { const path = []; while (c !== -1) { path.push([c % W, (c / W) | 0]); c = from[c]; } return path.reverse(); };
  while (open.size) {
    const { i } = open.pop();
    if (closed[i]) continue; closed[i] = 1;
    const x = i % W, y = (i / W) | 0;
    if (x === gx && y === gy) return back(i);
    if (near) { const d = Math.hypot(x - gx, y - gy); if (d <= bestD - (best < 0 ? 0 : 0.01)) { best = i; bestD = d; } }
    if (++n > maxNodes) break;
    for (const [dx, dy, d] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (!ok(nx, ny) && !(nx === sx && ny === sy)) continue;
      if (dx && dy && (!ok(x + dx, y) || !ok(x, y + dy))) continue;
      const j = ny * W + nx; if (closed[j]) continue;
      if (grid.feet && !grid.feet(x, y, nx, ny)) continue; // walls thinner than a tile between the two
      const ng = g[i] + d * grid.cost[j];
      if (ng < g[j]) { g[j] = ng; from[j] = i; open.push({ i: j, f: ng + h(nx, ny) }); }
    }
  }
  return best < 0 ? null : back(best);
}

// Drop collinear points so the walker steers along straight segments.
export function simplify(path) {
  if (!path || path.length < 3) return path;
  const out = [path[0]];
  for (let i = 1; i < path.length - 1; i++) {
    const [ax, ay] = out[out.length - 1], [bx, by] = path[i], [cx, cy] = path[i + 1];
    if ((bx - ax) * (cy - by) !== (by - ay) * (cx - bx)) out.push(path[i]);
  }
  out.push(path[path.length - 1]);
  return out;
}
