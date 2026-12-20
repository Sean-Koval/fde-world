// Terrain for the side zones that are not flat: the Integration Yard and Blueprint Works. Pure (no Phaser), so
// tests/world/sidemaps.test.mjs can load the real maps in node; world/terrain-draw.js draws it in the zone scene.
//
// A map is two grids of the same size, one string per row:
//   mat: one character per tile, looked up in the map's legend: { ground, kind, style }.
//        ground is the tile name the zone scene lays (tiles.json), kind says how you can move on it:
//          walk    ground you stand on
//          block   you can't stand there (the woods, a fence line, a building's plinth drawn on the ground)
//          water   blocked; drawn with a stone kerb
//          face    the front of a drop, seen in 3/4 view on the lower tile south of the higher ground: blocked,
//                  drawn as a retaining wall or a grass bank (style)
//          stairs  the only ways between levels, with ramps: you go up or down them (north-south), never off
//          ramp    their sides
//          bridge  a deck at its own level over lower ground
//   lvl: one character per tile: '0', '1', '2' (the ground's level) or 's' / 'r' on stairs and ramps (between).
// Two tiles side by side you can walk between: both walkable, on the same level, or on a stair or ramp going
// north-south. Everything else is a wall: blocked tiles collide whole, and a drop between two walkable tiles (a lip
// on the north edge of higher ground, a side drop on its east or west edge) gets a thin collider on the boundary.
export const T = 16;

export function buildTerrain({ mat, lvl, legend }) {
  const H = mat.length, W = mat[0].length;
  if (lvl.length !== H) throw new Error(`terrain: ${H} material rows but ${lvl.length} level rows`);
  const ground = [], kind = [], style = [], level = [], code = [];
  for (let y = 0; y < H; y++) {
    if (mat[y].length !== W || lvl[y].length !== W) throw new Error(`terrain: row ${y} is not ${W} wide`);
    ground.push([]); kind.push([]); style.push([]); level.push([]); code.push([]);
    for (let x = 0; x < W; x++) {
      const ch = mat[y][x], L = legend[ch];
      if (!L) throw new Error(`terrain: no legend entry for '${ch}' at ${x},${y}`);
      ground[y].push(L.ground); kind[y].push(L.kind); style[y].push(L.style || null); code[y].push(ch);
      const lc = lvl[y][x];
      level[y].push(/[0-9]/.test(lc) ? +lc : NaN);
    }
  }
  // stairs and ramps sit between the level north of them and the level south of them
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (Number.isNaN(level[y][x])) {
    let n = y - 1; while (n >= 0 && Number.isNaN(level[n][x])) n--;
    let s = y + 1; while (s < H && Number.isNaN(level[s][x])) s++;
    const a = n >= 0 ? level[n][x] : level[s][x], b = s < H ? level[s][x] : a;
    level[y][x] = (a + b) / 2;
  }
  const t = { W, H, ground, kind, style, level, code };
  t.inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  t.walkable = (x, y) => t.inside(x, y) && WALK.has(kind[y][x]);
  t.isStep = (x, y) => t.inside(x, y) && (kind[y][x] === 'stairs' || kind[y][x] === 'ramp');
  t.step = (ax, ay, bx, by) => stepOk(t, ax, ay, bx, by);
  return t;
}
const WALK = new Set(['walk', 'stairs', 'ramp', 'bridge']);

function stepOk(t, ax, ay, bx, by) {
  if (!t.walkable(ax, ay) || !t.walkable(bx, by)) return false;
  if (Math.abs(ax - bx) + Math.abs(ay - by) !== 1) return false;
  const sa = t.isStep(ax, ay), sb = t.isStep(bx, by);
  if (sa || sb) return ax === bx || (sa && sb);        // up and down a stair, never off its side
  return t.level[ay][ax] === t.level[by][bx];
}

// Every boundary you can't cross between two walkable tiles: { x, y, dir } with dir 'n' (the top edge of tile x, y)
// or 'w' (its left edge), and which side is higher.
export function dropEdges(t) {
  const out = [];
  for (let y = 0; y < t.H; y++) for (let x = 0; x < t.W; x++) {
    if (y > 0 && t.walkable(x, y) && t.walkable(x, y - 1) && !t.step(x, y, x, y - 1)) out.push({ x, y, dir: 'n', high: t.level[y][x] > t.level[y - 1][x] ? 'b' : 'a' });
    if (x > 0 && t.walkable(x, y) && t.walkable(x - 1, y) && !t.step(x, y, x - 1, y)) out.push({ x, y, dir: 'w', high: t.level[y][x] > t.level[y][x - 1] ? 'b' : 'a' });
  }
  return out;
}

// Colliders in pixels: blocked tiles merged into rectangles, plus a strip 8 px thick centred on every drop between
// walkable tiles, merged along each straight run. Merging keeps the count low and leaves no seams to snag on.
export function terrainColliders(t, { strip = 8 } = {}) {
  const rects = [];
  // blocked tiles: runs per row, then stack equal runs downward
  const runs = new Map();
  for (let y = 0; y < t.H; y++) {
    let x = 0;
    while (x < t.W) {
      if (t.walkable(x, y)) { x++; continue; }
      const x0 = x; while (x < t.W && !t.walkable(x, y)) x++;
      const key = `${x0},${x}`, prev = runs.get(key);
      if (prev && prev.y1 === y) prev.y1 = y + 1; else { const r = { x0, x1: x, y0: y, y1: y + 1 }; runs.set(key, r); rects.push(r); }
    }
  }
  const out = rects.map(r => ({ x: r.x0 * T, y: r.y0 * T, w: (r.x1 - r.x0) * T, h: (r.y1 - r.y0) * T, kind: 'block' }));
  // drops: merge along rows (top edges) and columns (left edges)
  const edges = dropEdges(t), h = strip / 2;
  const top = new Set(edges.filter(e => e.dir === 'n').map(e => `${e.x},${e.y}`));
  const left = new Set(edges.filter(e => e.dir === 'w').map(e => `${e.x},${e.y}`));
  for (let y = 0; y < t.H; y++) for (let x = 0; x < t.W; x++) {
    if (top.has(`${x},${y}`) && !top.has(`${x - 1},${y}`)) { let x1 = x; while (top.has(`${x1 + 1},${y}`)) x1++; out.push({ x: x * T, y: y * T - h, w: (x1 - x + 1) * T, h: strip, kind: 'lip' }); }
    if (left.has(`${x},${y}`) && !left.has(`${x},${y - 1}`)) { let y1 = y; while (left.has(`${x},${y1 + 1}`)) y1++; out.push({ x: x * T - h, y: y * T, w: strip, h: (y1 - y + 1) * T, kind: 'side' }); }
  }
  return out;
}

// Every tile reachable on foot from (sx, sy), as a Set of 'x,y'. block(x, y) marks extra tiles you can't stand on
// (props, building bases, people).
export function reachable(t, sx, sy, block = () => false) {
  const seen = new Set(), q = [[sx, sy]];
  if (!t.walkable(sx, sy) || block(sx, sy)) return seen;
  seen.add(`${sx},${sy}`);
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (seen.has(k) || block(nx, ny) || !t.step(x, y, nx, ny)) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  return seen;
}

// The tiles of a walk from a to b (both [x, y]), honouring drops and stairs; null if there is none. 4 directions.
export function route(t, [sx, sy], [gx, gy], block = () => false) {
  if (!t.walkable(sx, sy) || !t.walkable(gx, gy)) return null;
  const W = t.W, from = new Int32Array(W * t.H).fill(-2), q = [sy * W + sx];
  from[sy * W + sx] = -1;
  while (q.length) {
    const i = q.shift(), x = i % W, y = (i / W) | 0;
    if (x === gx && y === gy) { const p = []; let c = i; while (c !== -1) { p.push([c % W, (c / W) | 0]); c = from[c]; } return p.reverse(); }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, j = ny * W + nx;
      if (!t.inside(nx, ny) || from[j] !== -2 || !t.step(x, y, nx, ny) || (block(nx, ny) && !(nx === gx && ny === gy))) continue;
      from[j] = i; q.push(j);
    }
  }
  return null;
}

// Keep the turns of a route only (tiles where the direction changes), so the walker goes in straight legs.
export function turns(path) {
  if (!path || path.length < 3) return path;
  const out = [path[0]];
  for (let i = 1; i < path.length - 1; i++) {
    const [ax, ay] = out[out.length - 1], [bx, by] = path[i], [cx, cy] = path[i + 1];
    if ((bx - ax) * (cy - by) !== (by - ay) * (cx - bx)) out.push(path[i]);
  }
  out.push(path[path.length - 1]);
  return out;
}

// Shape checks the test uses (and anyone tuning a map): is the walkable ground a plain rectangle, and how many
// levels does it have?
export function shapeOf(t) {
  let n = 0, x0 = t.W, x1 = -1, y0 = t.H, y1 = -1;
  const levels = new Map();
  for (let y = 0; y < t.H; y++) for (let x = 0; x < t.W; x++) {
    if (!t.walkable(x, y) || t.isStep(x, y)) continue;
    n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    const L = t.level[y][x]; levels.set(L, (levels.get(L) || 0) + 1);
  }
  const box = (x1 - x0 + 1) * (y1 - y0 + 1);
  let corners = 0; // outline corners of the walkable area: 2x2 windows with 1 or 3 walkable tiles, or a diagonal pair
  const w = (x, y) => t.walkable(x, y) ? 1 : 0;
  for (let y = -1; y < t.H; y++) for (let x = -1; x < t.W; x++) {
    const a = w(x, y), b = w(x + 1, y), c = w(x, y + 1), d = w(x + 1, y + 1), s = a + b + c + d;
    if (s === 1 || s === 3) corners++; else if (s === 2 && a === d) corners += 2;
  }
  return { tiles: n, box, fill: n / box, corners, levels: [...levels.entries()].sort((p, q) => p[0] - q[0]) };
}
