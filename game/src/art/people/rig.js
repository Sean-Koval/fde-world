// A tiny software renderer for pixel people (no DOM, no Phaser). A figure is a set of simple solids (ellipsoids,
// round cones, frusta, boxes) placed on a skeleton. Each solid is traced straight along the view, so any pose, any
// of the eight directions and any layer of clothing comes out right without a hand-drawn frame for each.
//
// What makes it read as pixel art and not as a 3D render:
//   - light is snapped to a few flat tones of a hue-shifted ramp (see ramp6), never a gradient
//   - four samples per pixel vote on what the pixel is, so edges are clean and nothing is blurred
//   - where one part passes in front of another, the part behind gets a dark contact line
//   - the figure gets a one-pixel outline in the darkest colour of whatever it wraps
//
// Figure space: 1 unit = 1 art pixel, origin on the ground between the feet, +y up, +z the way the figure faces,
// +x its own left. The camera looks down a little (PITCH), like the rest of the town.

export const PITCH = 17 * Math.PI / 180;

// ------------------------------------------------------------------ small maths ---
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = a => Math.hypot(a[0], a[1], a[2]);
export const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const lerp = (a, b, t) => a + (b - a) * t;
export const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const rad = d => d * Math.PI / 180;
// 3x3 matrices as three columns [X, Y, Z]
export const ID = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
export const mv = (m, v) => [
  m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2],
  m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2],
  m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2]];
export const mm = (a, b) => [mv(a, b[0]), mv(a, b[1]), mv(a, b[2])];
export const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0], [0, c, s], [0, -s, c]]; };
export const rotY = a => { const c = Math.cos(a), s = Math.sin(a); return [[c, 0, -s], [0, 1, 0], [s, 0, c]]; };
export const rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return [[c, s, 0], [-s, c, 0], [0, 0, 1]]; };
// yaw, then pitch (+ = bow forward), then roll (+ = towards the figure's right)
export const euler = (yaw = 0, pitch = 0, roll = 0) => mm(rotY(rad(yaw)), mm(rotX(rad(pitch)), rotZ(rad(roll))));

// Two bones from a to t (or as near as they reach), bending towards pole. Returns [joint, end].
export function ik(a, t, l1, l2, pole) {
  let d = sub(t, a), L = len(d);
  const max = l1 + l2 - 0.01;
  if (L > max) { d = mul(d, max / L); L = max; t = add(a, d); }
  if (L < 0.01) { d = [0, -0.01, 0]; L = 0.01; }
  const n = mul(d, 1 / L), x = clamp((l1 * l1 - l2 * l2 + L * L) / (2 * L), -l1, l1), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  let p = sub(pole, mul(n, dot(pole, n)));
  if (len(p) < 0.01) p = Math.abs(n[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0];
  p = norm(p);
  return [add(add(a, mul(n, x)), mul(p, h)), t];
}

// ------------------------------------------------------------------ colour ---
export const hexRgb = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mix = (a, b, t) => [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];
const _r6 = new Map();
// [outline, shadow, base, highlight] hex -> six tones: outline, deep, shadow, base, light, glint
export function ramp6(r4) {
  const k = r4.join();
  let r = _r6.get(k);
  if (!r) {
    const [o, s, b, h] = r4.map(hexRgb);
    r = [o, mix(o, s, 0.55), s, b, h, mix(h, [255, 252, 240], 0.45)];
    _r6.set(k, r);
  }
  return r;
}

// Where light turns into the next tone, per kind of surface. [deep|shadow, shadow|base, base|light, light|glint]
const KINDS = {
  cloth: [-0.42, 0.14, 0.80, 9],
  soft: [-0.55, 0.02, 0.76, 9],     // skin: mostly base, a little shadow
  hair: [-0.35, 0.20, 0.74, 0.965],
  shine: [-0.35, 0.22, 0.66, 0.88], // leather, metal, glass
  flat: [-9, -9, 9, 9],
  glow: [-9, -9, -9, 0.6],
};

export const SS = 2;                 // samples per pixel, each way
const LX = -0.50, LY = 0.62, LZ = 0.605;   // from the upper left, a little in front

// ------------------------------------------------------------------ the canvas ---
// w, h in art pixels; (ox, oy) is where the figure's origin lands; k is art pixels per unit (1 for sprites).
export class Raster {
  constructor(w, h, ox, oy, k = 1, pitch = PITCH) {
    this.w = w; this.h = h; this.ox = ox; this.oy = oy; this.k = k; this.pitch = pitch;
    const n = w * h * SS * SS;
    this.sw = w * SS; this.sh = h * SS;
    this.z = new Float32Array(n); this.li = new Float32Array(n); this.ma = new Uint8Array(n); this.gr = new Uint8Array(n);
    const m = w * h;
    this.pz = new Float32Array(m); this.pl = new Float32Array(m); this.pm = new Uint8Array(m); this.pg = new Uint8Array(m);
    this.tone = new Int8Array(m);
    this.over = new Int32Array(m);   // stamped pixels (faces): 0xRRGGBB + 1, or 0
    this.mats = []; this.names = new Map();
    this.pt = { m: 0, b: 0 };        // what a paint function writes: material and tone bias
    this.view(0);
  }
  begin(yawDeg) {
    this.z.fill(-1e9); this.ma.fill(0); this.over.fill(0);
    this.bx0 = this.sw; this.by0 = this.sh; this.bx1 = -1; this.by1 = -1;
    this.view(yawDeg);
  }
  view(yawDeg) {
    const a = rad(yawDeg), c = Math.cos(a), s = Math.sin(a), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    // columns: where figure x, y, z go in (screen right, screen up, towards you)
    this.V = [[c, s * sp, -s * cp], [0, cp, sp], [s, -c * sp, c * cp]];
    this.yaw = yawDeg;
  }
  resetMats() { this.mats.length = 0; this.names.clear(); this.mat('none', ['#000000', '#000000', '#000000', '#000000'], 'flat'); }
  // Register a material; returns its number. prio decides whose colour the outline takes.
  mat(name, ramp, kind = 'cloth', prio = 5) {
    let i = this.names.get(name);
    if (i == null) { i = this.mats.length; this.names.set(name, i); this.mats.push(null); }
    this.mats[i] = { ramp: ramp6(ramp), kind: KINDS[kind], prio, name };
    return i;
  }
  m(name) { return this.names.get(name) || 0; }
  // figure point -> [x, y, depth] in art pixels
  project(p) {
    const v = mv(this.V, p);
    return [this.ox + v[0] * this.k, this.oy - v[1] * this.k, v[2]];
  }

  // ---------------------------------------------------------------- solids ---
  // c centre, r radii, M orientation columns
  ell(c, r, M, mat, grp, o = null) {
    const V = this.V, C = mv(V, c), X = mv(V, M[0]), Y = mv(V, M[1]), Z = mv(V, M[2]);
    const rx = r[0], ry = r[1], rz = r[2];
    const ex = Math.hypot(X[0] * rx, Y[0] * ry, Z[0] * rz), ey = Math.hypot(X[1] * rx, Y[1] * ry, Z[1] * rz);
    const a0 = X[0] / rx, a1 = X[1] / rx, a2 = X[2] / rx, b0 = Y[0] / ry, b1 = Y[1] / ry, b2 = Y[2] / ry, c0 = Z[0] / rz, c1 = Z[1] / rz, c2 = Z[2] / rz;
    const A = a2 * a2 + b2 * b2 + c2 * c2;
    if (!this._box(C, ex, ey)) return;
    const { x0, x1, y0, y1, cx, cy } = B, k = 1 / (this.k * SS), sw = this.sw, Zb = this.z, Li = this.li, Ma = this.ma, Gr = this.gr, pt = this.pt;
    const paint = o && o.paint, bias = (o && o.bias) || 0, z0 = C[2] + ((o && o.lift) || 0);
    for (let y = y0; y <= y1; y++) {
      const py = -(y + 0.5 - cy) * k;
      for (let x = x0, i = y * sw + x0; x <= x1; x++, i++) {
        const px = (x + 0.5 - cx) * k, qx = a0 * px + a1 * py, qy = b0 * px + b1 * py, qz = c0 * px + c1 * py;
        const b = qx * a2 + qy * b2 + qz * c2, h = b * b - A * (qx * qx + qy * qy + qz * qz - 1);
        if (h < 0) continue;
        const t = (-b + Math.sqrt(h)) / A, z = z0 + t;
        if (z <= Zb[i]) continue;
        const lx = qx + a2 * t, ly = qy + b2 * t, lz = qz + c2 * t;
        let m = mat, bi = bias;
        if (paint) { pt.m = mat; pt.b = 0; if (paint(lx, ly, lz, pt, H) === false) continue; m = pt.m; bi += pt.b; }
        const nx = a0 * lx + b0 * ly + c0 * lz, ny = a1 * lx + b1 * ly + c1 * lz, nz = a2 * lx + b2 * ly + c2 * lz;
        Zb[i] = z; Ma[i] = m; Gr[i] = grp; Li[i] = (nx * LX + ny * LY + nz * LZ) / Math.sqrt(nx * nx + ny * ny + nz * nz) + bi * 16;
      }
    }
  }
  // Pixel box of a solid, clipped to the canvas, into B. False when it is off the canvas.
  _box(C, ex, ey) {
    const k = this.k * SS, X = this.ox * SS + C[0] * k, Y = this.oy * SS - C[1] * k;
    B.cx = X; B.cy = Y;
    B.x0 = Math.max(0, Math.floor(X - ex * k)); B.x1 = Math.min(this.sw - 1, Math.ceil(X + ex * k));
    B.y0 = Math.max(0, Math.floor(Y - ey * k)); B.y1 = Math.min(this.sh - 1, Math.ceil(Y + ey * k));
    if (B.x0 > B.x1 || B.y0 > B.y1) return false;
    if (B.x0 < this.bx0) this.bx0 = B.x0; if (B.x1 > this.bx1) this.bx1 = B.x1;
    if (B.y0 < this.by0) this.by0 = B.y0; if (B.y1 > this.by1) this.by1 = B.y1;
    return true;
  }
  // Frame for a solid along a -> b: v is the axis; side is roughly the figure's x, for flattened sections.
  _axis(a, b, side) {
    const ax = sub(b, a), h = len(ax) || 1e-4, v = mul(ax, 1 / h);
    let u = sub(side, mul(v, dot(side, v)));
    if (len(u) < 1e-3) u = Math.abs(v[0]) < 0.8 ? cross(v, [0, 0, 1]) : cross(v, [0, 1, 0]);
    u = norm(u);
    return { h, u, v, w: cross(u, v) };
  }
  // Round cone from a (radius ra) to b (radius rb). o.sx, o.sz squash the section across and front to back.
  cone(a, b, ra, rb, mat, grp, o = null) {
    const side = (o && o.side) || SIDE, sx = (o && o.sx) || 1, sz = (o && o.sz) || 1;
    const { h, u, v, w } = this._axis(a, b, side), V = this.V;
    const C = mv(V, a), E = mv(V, b), U = mv(V, u), W = mv(V, w), Q = mv(V, v), ms = Math.max(sx, sz);
    const a0 = U[0] / sx, a1 = U[1] / sx, a2 = U[2] / sx, b0 = Q[0], b1 = Q[1], b2 = Q[2], c0 = W[0] / sz, c1 = W[1] / sz, c2 = W[2] / sz;
    const rl = Math.hypot(a2, b2, c2), dx = a2 / rl, dy = b2 / rl, dz = c2 / rl;   // unit local ray, towards you
    const rr = ra - rb, m0 = h * h, d2 = m0 - rr * rr;
    const cx = (C[0] + E[0]) / 2, cy = (C[1] + E[1]) / 2, R = Math.max(ra, rb) * ms;
    const ex = Math.abs(C[0] - E[0]) / 2 + R, ey = Math.abs(C[1] - E[1]) / 2 + R;
    if (!this._box([cx, cy, 0], ex, ey)) return;
    const { x0, x1, y0, y1 } = B, k = 1 / (this.k * SS), qx = B.cx - (cx - C[0]) / k, qy = B.cy + (cy - C[1]) / k;
    const sw = this.sw, Zb = this.z, Li = this.li, Ma = this.ma, Gr = this.gr, pt = this.pt;
    const paint = o && o.paint, bias = (o && o.bias) || 0, z0 = C[2] + ((o && o.lift) || 0);
    const m2 = -h * dy, k2 = d2 - m2 * m2, hrr = rr * ra, h2r = hrr * 2, m0r = m0 * ra * ra, ra2 = ra * ra, rb2 = rb * rb, round = d2 > 0 && Math.abs(k2) > 1e-9, irl = 1 / rl;
    for (let y = y0; y <= y1; y++) {
      const py = -(y + 0.5 - qy) * k;
      for (let x = x0, i = y * sw + x0; x <= x1; x++, i++) {
        const px = (x + 0.5 - qx) * k;
        const ox = a0 * px + a1 * py, oy = b0 * px + b1 * py, oz = c0 * px + c1 * py;
        // the ray runs away from you (-d), so the largest t along +d is the near side
        const oa = ox * dx + oy * dy + oz * dz, oo = ox * ox + oy * oy + oz * oz;
        let best = -1e9, nx = 0, ny = 0, nz = 0;
        if (round) {
          const m1 = h * oy, k1 = -d2 * oa - m1 * m2 + m2 * hrr, k0 = d2 * oo - m1 * m1 + m1 * h2r - m0r, q = k1 * k1 - k0 * k2;
          if (q >= 0) {
            const s = (-Math.sqrt(q) - k1) / k2, Y = m1 - hrr + s * m2;
            if (Y > 0 && Y < d2) { best = -s; nx = d2 * (ox - dx * s); ny = d2 * (oy - dy * s) - h * Y; nz = d2 * (oz - dz * s); }
          }
        }
        const h1 = oa * oa - oo + ra2;
        if (h1 > 0) { const t = -oa + Math.sqrt(h1); if (t > best) { best = t; nx = ox + dx * t; ny = oy + dy * t; nz = oz + dz * t; } }
        const obo = oy - h, ob = ox * dx + obo * dy + oz * dz, h2 = ob * ob - (ox * ox + obo * obo + oz * oz) + rb2;
        if (h2 > 0) { const t = -ob + Math.sqrt(h2); if (t > best) { best = t; nx = ox + dx * t; ny = obo + dy * t; nz = oz + dz * t; } }
        if (best < -1e8) continue;
        const z = z0 + best * irl;
        if (z <= Zb[i]) continue;
        let m = mat, bi = bias;
        if (paint) { pt.m = mat; pt.b = 0; if (paint((ox + dx * best) * sx, oy + dy * best, (oz + dz * best) * sz, pt, H) === false) continue; m = pt.m; bi += pt.b; }
        const vx = a0 * nx + b0 * ny + c0 * nz, vy = a1 * nx + b1 * ny + c1 * nz, vz = a2 * nx + b2 * ny + c2 * nz;
        Zb[i] = z; Ma[i] = m; Gr[i] = grp; Li[i] = (vx * LX + vy * LY + vz * LZ) / (Math.sqrt(vx * vx + vy * vy + vz * vz) || 1) + bi * 16;
      }
    }
  }
  // Straight-sided cup from a (radius ra) to b (radius rb), flat ends unless o.open. A paint that returns false cuts
  // a hole, and the far inside wall shows through it (coats, skirts, hat brims, hoops).
  cup(a, b, ra, rb, mat, grp, o = null) {
    const side = (o && o.side) || SIDE, sx = (o && o.sx) || 1, sz = (o && o.sz) || 1, open = !!(o && o.open), paint = o && o.paint;
    const { h, u, v, w } = this._axis(a, b, side), V = this.V;
    const C = mv(V, a), E = mv(V, b), U = mv(V, u), W = mv(V, w), Q = mv(V, v), ms = Math.max(sx, sz);
    const a0 = U[0] / sx, a1 = U[1] / sx, a2 = U[2] / sx, b0 = Q[0], b1 = Q[1], b2 = Q[2], c0 = W[0] / sz, c1 = W[1] / sz, c2 = W[2] / sz;
    const cx = (C[0] + E[0]) / 2, cy = (C[1] + E[1]) / 2, R = Math.max(ra, rb) * ms;
    const ex = Math.abs(C[0] - E[0]) / 2 + R, ey = Math.abs(C[1] - E[1]) / 2 + R;
    const C2 = [cx, cy, C[2]], ddx = cx - C[0], ddy = cy - C[1], g = (rb - ra) / h, pt = this.pt;
    const qa = a2 * a2 + c2 * c2 - g * g * b2 * b2;
    this._scan(C2, ex, ey, (px, py) => {
      px += ddx; py += ddy;
      const ox = a0 * px + a1 * py, oy = b0 * px + b1 * py, oz = c0 * px + c1 * py;
      const r0 = ra + g * oy, B = ox * a2 + oz * c2 - r0 * g * b2, D = ox * ox + oz * oz - r0 * r0;
      const cand = [];
      if (Math.abs(qa) > 1e-9) {
        const q = B * B - qa * D;
        if (q >= 0) { const s = Math.sqrt(q); for (const t of [(-B + s) / qa, (-B - s) / qa]) { const Y = oy + b2 * t; if (Y >= 0 && Y <= h && ra + g * Y >= 0) cand.push([t, 0]); } }
      }
      if (!open && Math.abs(b2) > 1e-6) for (const [Y, r, s] of [[0, ra, -1], [h, rb, 1]]) {
        const t = (Y - oy) / b2, X = ox + a2 * t, Z = oz + c2 * t; if (X * X + Z * Z <= r * r) cand.push([t, s]);
      }
      if (!cand.length) return false;
      cand.sort((p, q) => q[0] - p[0]);
      for (const [t, cap] of cand) {
        const X = ox + a2 * t, Y = oy + b2 * t, Z = oz + c2 * t;
        let nx = X, ny = -(ra + g * Y) * g, nz = Z;
        if (cap) { nx = 0; ny = cap; nz = 0; }
        let vx = a0 * nx + b0 * ny + c0 * nz, vy = a1 * nx + b1 * ny + c1 * nz, vz = a2 * nx + b2 * ny + c2 * nz;
        const inside = vz < 0; if (inside) { vx = -vx; vy = -vy; vz = -vz; }
        H.t = t; H.x = X * sx; H.y = Y; H.z = Z * sz; H.nx = vx; H.ny = vy; H.nz = vz; H.cap = cap; H.inside = inside;
        if (paint) { pt.m = mat; pt.b = inside ? -1.2 : 0; if (paint(H.x, H.y, H.z, pt, H) === false) continue; H.done = true; return true; }
        pt.m = mat; pt.b = inside ? -1.2 : 0; H.done = true;
        return true;
      }
      return false;
    }, mat, grp, o);
  }
  // c centre, r half sizes, M orientation
  box(c, r, M, mat, grp, o = null) {
    const V = this.V, C = mv(V, c), X = mv(V, M[0]), Y = mv(V, M[1]), Z = mv(V, M[2]);
    const ex = Math.abs(X[0]) * r[0] + Math.abs(Y[0]) * r[1] + Math.abs(Z[0]) * r[2], ey = Math.abs(X[1]) * r[0] + Math.abs(Y[1]) * r[1] + Math.abs(Z[1]) * r[2];
    const ax = [X, Y, Z];
    this._scan(C, ex, ey, (px, py) => {
      let hi = 1e9, lo = -1e9, face = -1, sg = 1;
      for (let i = 0; i < 3; i++) {
        const q = ax[i][0] * px + ax[i][1] * py, d = ax[i][2];
        if (Math.abs(d) < 1e-6) { if (Math.abs(q) > r[i]) return false; continue; }
        const t1 = (r[i] - q) / d, t2 = (-r[i] - q) / d, far = Math.max(t1, t2), near = Math.min(t1, t2);
        if (far < hi) { hi = far; face = i; sg = d > 0 ? 1 : -1; }
        if (near > lo) lo = near;
      }
      if (hi < lo || face < 0) return false;
      H.t = hi;
      H.x = ax[0][0] * px + ax[0][1] * py + ax[0][2] * hi; H.y = ax[1][0] * px + ax[1][1] * py + ax[1][2] * hi; H.z = ax[2][0] * px + ax[2][1] * py + ax[2][2] * hi;
      H.face = face * 2 + (sg > 0 ? 0 : 1);
      H.nx = ax[face][0] * sg; H.ny = ax[face][1] * sg; H.nz = ax[face][2] * sg;
      return true;
    }, mat, grp, o);
  }
  _scan(C, ex, ey, hit, mat, grp, o) {
    const k = this.k * SS, sw = this.sw, sh = this.sh, paint = o && o.paint, bias = (o && o.bias) || 0, lift = (o && o.lift) || 0, pt = this.pt;
    const X = this.ox * SS + C[0] * k, Y = this.oy * SS - C[1] * k;
    const x0 = Math.max(0, Math.floor(X - ex * k)), x1 = Math.min(sw - 1, Math.ceil(X + ex * k));
    const y0 = Math.max(0, Math.floor(Y - ey * k)), y1 = Math.min(sh - 1, Math.ceil(Y + ey * k));
    if (!this._box(C, ex, ey)) return;
    const Zb = this.z, Li = this.li, Ma = this.ma, Gr = this.gr;
    for (let y = y0; y <= y1; y++) {
      const py = -(y + 0.5 - Y) / k;
      for (let x = x0, i = y * sw + x0; x <= x1; x++, i++) {
        const px = (x + 0.5 - X) / k;
        H.done = false;
        if (!hit(px, py)) continue;
        const z = C[2] + H.t + lift;
        if (z <= Zb[i]) continue;
        let m = mat, b = bias;
        if (H.done) { m = pt.m; b += pt.b; } else if (paint) {
          pt.m = mat; pt.b = 0;
          if (paint(H.x, H.y, H.z, pt, H) === false) continue;
          m = pt.m; b += pt.b;
        }
        const nl = Math.sqrt(H.nx * H.nx + H.ny * H.ny + H.nz * H.nz) || 1;
        Zb[i] = z; Ma[i] = m; Gr[i] = grp;
        // the light is kept with the tone bias folded in: +1 bias = one tone up
        Li[i] = (H.nx * LX + H.ny * LY + H.nz * LZ) / nl + b * 16;
      }
    }
  }

  // ---------------------------------------------------------------- pixels ---
  // Four samples vote; then contact lines, then the outline. Call stamp() between settle() and ink().
  settle() {
    const { w, h, sw, z, li, ma, gr, pz, pl, pm, pg, tone, mats } = this;
    pm.fill(0); pg.fill(0);
    const X0 = this.X0 = Math.max(0, (this.bx0 >> 1)), X1 = this.X1 = Math.min(w - 1, (this.bx1 >> 1)), Y0 = this.Y0 = Math.max(0, (this.by0 >> 1)), Y1 = this.Y1 = Math.min(h - 1, (this.by1 >> 1));
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const i = y * w + x, a = y * 2 * sw + x * 2, b = a + 1, c = a + sw, d = c + 1;
      const ma0 = ma[a], mb = ma[b], mc = ma[c], md = ma[d], n = (ma0 ? 1 : 0) + (mb ? 1 : 0) + (mc ? 1 : 0) + (md ? 1 : 0);
      if (n < 2) { pz[i] = -1e9; continue; }
      let bm;
      if (ma0 === mb && mb === mc && mc === md && gr[a] === gr[b] && gr[b] === gr[c] && gr[c] === gr[d]) bm = a; else {
        // the part most samples agree on; the nearest one on a tie
        const ka = ma0 && ma0 * 64 + gr[a], kb = mb && mb * 64 + gr[b], kc = mc && mc * 64 + gr[c], kd = md && md * 64 + gr[d];
        let bc = 0, bz = -1e9; bm = a;
        if (ka) { const v = 1 + (kb === ka) + (kc === ka) + (kd === ka); bc = v; bz = z[a]; bm = a; }
        if (kb) { const v = 1 + (ka === kb) + (kc === kb) + (kd === kb); if (v > bc || (v === bc && z[b] > bz)) { bc = v; bz = z[b]; bm = b; } }
        if (kc) { const v = 1 + (ka === kc) + (kb === kc) + (kd === kc); if (v > bc || (v === bc && z[c] > bz)) { bc = v; bz = z[c]; bm = c; } }
        if (kd) { const v = 1 + (ka === kd) + (kb === kd) + (kc === kd); if (v > bc || (v === bc && z[d] > bz)) { bc = v; bz = z[d]; bm = d; } }
      }
      const M = ma[bm], G = gr[bm];
      let L = 0, Z = 0, k = 0, B = 0;
      if (ma0 === M && gr[a] === G) { const v = Math.round(li[a] / 8) / 2; B += v; L += li[a] - v * 16; Z += z[a]; k++; }
      if (mb === M && gr[b] === G) { const v = Math.round(li[b] / 8) / 2; B += v; L += li[b] - v * 16; Z += z[b]; k++; }
      if (mc === M && gr[c] === G) { const v = Math.round(li[c] / 8) / 2; B += v; L += li[c] - v * 16; Z += z[c]; k++; }
      if (md === M && gr[d] === G) { const v = Math.round(li[d] / 8) / 2; B += v; L += li[d] - v * 16; Z += z[d]; k++; }
      L /= k; Z /= k; B /= k;
      pm[i] = M; pg[i] = G; pz[i] = Z; pl[i] = L;
      const t = mats[M].kind, T = Math.round((L < t[0] ? 1 : L < t[1] ? 2 : L < t[2] ? 3 : L < t[3] ? 4 : 5) + B);
      tone[i] = T < 0 ? 0 : T > 5 ? 5 : T;
    }
    // contact lines and small cast shadows
    const cut = 1.5, src = this._t || (this._t = new Int8Array(w * h));
    src.set(tone);
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const i = y * w + x; if (!pm[i]) continue;
      const g = pg[i], zc = pz[i] + cut;
      if (y > 0 && pm[i - w] && pg[i - w] !== g && pz[i - w] > zc) tone[i] = Math.max(1, Math.min(2, src[i] - 1));
      else if ((x > 0 && pm[i - 1] && pg[i - 1] !== g && pz[i - 1] > zc) || (x < w - 1 && pm[i + 1] && pg[i + 1] !== g && pz[i + 1] > zc) || (y < h - 1 && pm[i + w] && pg[i + w] !== g && pz[i + w] > zc)) tone[i] = Math.max(1, src[i] - 1);
      else if (y > 1 && pm[i - 2 * w] && pg[i - 2 * w] !== g && pz[i - 2 * w] > zc + 1) tone[i] = Math.max(1, src[i] - 1);
    }
  }
  // Paint a colour straight on a pixel (faces). Only over the groups named, so hair and hands stay in front.
  dab(x, y, rgb, groups = null) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return false;
    const i = y * this.w + x;
    if (!this.pm[i] || (groups && !groups.includes(this.pg[i]))) return false;
    this.over[i] = ((rgb[0] << 16) | (rgb[1] << 8) | rgb[2]) + 1;
    return true;
  }
  // Write the finished figure into RGBA data (dw wide) at (dx, dy).
  ink(data, dw, dx, dy, outline = true) {
    const { w, h, pm, tone, mats, over } = this;
    const xa = Math.max(0, this.X0 - 1), xb = Math.min(w - 1, this.X1 + 1), ya = Math.max(0, this.Y0 - 1), yb = Math.min(h - 1, this.Y1 + 1);
    for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
      const i = y * w + x, o = ((dy + y) * dw + dx + x) * 4;
      if (pm[i]) {
        if (over[i]) { const v = over[i] - 1; data[o] = v >> 16 & 255; data[o + 1] = v >> 8 & 255; data[o + 2] = v & 255; } else { const c = mats[pm[i]].ramp[tone[i]]; data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; }
        data[o + 3] = 255;
      } else if (outline) {
        let best = 0, bp = -1;
        if (y > 0 && pm[i - w] && mats[pm[i - w]].prio > bp) { best = pm[i - w]; bp = mats[best].prio; }
        if (x > 0 && pm[i - 1] && mats[pm[i - 1]].prio > bp) { best = pm[i - 1]; bp = mats[best].prio; }
        if (x < w - 1 && pm[i + 1] && mats[pm[i + 1]].prio > bp) { best = pm[i + 1]; bp = mats[best].prio; }
        if (y < h - 1 && pm[i + w] && mats[pm[i + w]].prio > bp) { best = pm[i + w]; bp = mats[best].prio; }
        if (best && bp > 0) { const c = mats[best].ramp[0]; data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; data[o + 3] = 255; }
      }
    }
  }
}
const SIDE = [1, 0, 0];
const B = { x0: 0, x1: 0, y0: 0, y1: 0, cx: 0, cy: 0 };
const H = { t: 0, x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, cap: 0, inside: false, face: 0, done: false };
