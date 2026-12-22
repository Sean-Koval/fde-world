// Feet against walls: what the 3D buildings (bld3d.js) and the tests share. No Phaser here, so node can run it.
// Are feet at (x, y) at this building's door? In front of the steps, or anywhere up them (the steps run back at a
// slant, so the middle of the way in moves right as you climb). Never from beside or behind.
export function atEntrance(lot, x, y) {
  if (!lot.sill) return Math.abs(x - lot.door.x) < 17 && y - lot.door.y > -2 && y - lot.door.y < 26;
  if (y < lot.sill.y - 3 || y > lot.door.y + 26) return false;
  const run = Math.max(1, lot.door.y - lot.sill.y), k = Math.max(0, Math.min(1, (lot.door.y - y) / run));
  return Math.abs(x - (lot.door.x + (lot.sill.x - lot.door.x) * k)) < 17;
}

// Solid ground kept as rectangles in buckets, for "can feet stand here?" questions.
export class SolidIndex {
  constructor(rects, cell = 32) {
    this.cell = cell; this.map = new Map();
    for (const r of rects) for (let y = Math.floor(r.y / cell); y <= Math.floor((r.y + r.h) / cell); y++) for (let x = Math.floor(r.x / cell); x <= Math.floor((r.x + r.w) / cell); x++) {
      const k = y * 4096 + x; if (!this.map.has(k)) this.map.set(k, []); this.map.get(k).push(r);
    }
  }
  hits(x, y, w, h) {
    const c = this.cell;
    for (let j = Math.floor(y / c); j <= Math.floor((y + h) / c); j++) for (let i = Math.floor(x / c); i <= Math.floor((x + w) / c); i++)
      for (const r of this.map.get(j * 4096 + i) || []) if (x < r.x + r.w && x + w > r.x && y < r.y + r.h && y + h > r.y) return true;
    return false;
  }
}
// Walls run back at a slant, so walking straight up beside one meets its little steps. Rather than stop dead, slide the
// few pixels sideways that clear the way. Pressing sideways into a rail only rounds a clipped corner: it must stop you. body: the feet box; vx, vy: where you want to go. Returns a push (px/s) or null.
export function cornerSlip(index, body, vx, vy, reach = 12) {
  const { x, y, width: w, height: h } = body;
  if (Math.abs(vy) > 1 && Math.abs(vx) < Math.abs(vy) * 0.4) {
    const ny = y + Math.sign(vy) * 2;
    if (!index.hits(x, ny, w, h)) return null;
    for (let d = 1; d <= reach; d++) for (const s of [1, -1]) if (!index.hits(x + s * d, ny, w, h) && !index.hits(x + s * d, y, w, h)) return { x: s * 52, y: 0 };
  } else if (Math.abs(vx) > 1 && Math.abs(vy) < Math.abs(vx) * 0.4) {
    const nx = x + Math.sign(vx) * 2;
    if (!index.hits(nx, y, w, h)) return null;
    for (let d = 1; d <= 3; d++) for (const s of [1, -1]) if (!index.hits(nx, y + s * d, w, h) && !index.hits(x, y + s * d, w, h) && !index.hits(x + Math.sign(vx) * 10, y + s * d, w, h)) return { x: 0, y: s * 52 };
  }
  return null;
}

// How fast feet may go without entering a wall in the next `dt` seconds: each axis on its own, so you slide along what
// stops you. Arcade's push-out alone lets a corner between two of the many small pieces swallow a few pixels.
export function wallsAhead(index, body, vx, vy, dt = 1 / 30) {
  const { x, y, width: w, height: h } = body, e = 0.02;
  if (index.hits(x + e, y + e, w - 2 * e, h - 2 * e)) return { x: vx, y: vy }; // already inside something: let the push-out work
  const at = (dx, dy) => index.hits(x + dx + e, y + dy + e, w - 2 * e, h - 2 * e);
  // the feet may be asked for anywhere on the way (one physics step or two), so the half-way spot counts as well
  const free = (v, hit) => { if (!v || !hit(v * dt)) return v; const room = Math.abs(v * dt), sg = Math.sign(v); let d = 0; while (d + 0.25 < room && !hit(sg * (d + 0.25))) d += 0.25; return sg * d / dt; };
  const ax = free(vx, d => at(d, 0) || at(d / 2, 0)), mx = ax * dt;
  const ay = free(vy, d => at(mx, d) || at(mx / 2, d / 2) || at(mx / 2, d));
  return { x: ax, y: ay };
}

// Can feet walk straight from one tile's middle to the next? The walk grid only knows whole tiles; two walls half a tile
// apart (a hedge beside a house) leave a tile open that nobody fits through. Answers are kept: walls don't move.
export function feetBetween(index, T = 16, FW = 10, FH = 6) {
  const known = new Map(), clear = (x, y) => !index.hits(x - FW / 2 + 0.5, y - FH - 1 + 0.5, FW - 1, FH - 1);
  return (ax, ay, bx, by) => {
    const k = (ay * 1024 + ax) * 16 + (by - ay + 1) * 4 + bx - ax + 1; let ok = known.get(k);
    if (ok === undefined) {
      ok = false;
      const x0 = ax * T + 8, y0 = ay * T + 11, dx = (bx - ax) * T, dy = (by - ay) * T;
      // the walker slides round a clipped corner, so a few pixels off the line is still a way through
      for (const s of [0, 3, -3]) { let free = true; for (let i = 0; i <= 8 && free; i++) free = clear(x0 + dx * i / 8 + (dy ? s : 0), y0 + dy * i / 8 + (dy ? 0 : s)); if (free) { ok = true; break; } }
      known.set(k, ok);
    }
    return ok;
  };
}
