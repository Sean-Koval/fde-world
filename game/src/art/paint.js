// A small software painter for art drawn in code at 2x (docs/ART_CONTRACT.md): flat pixels, no smoothing, the game's own
// palette (art/palette.js, the same names as tools/art/pix.py). It works in art pixels, two to a world unit. Pure: it paints into a buffer, so node can preview it and
// tests can read it. toCanvas(artCanvas) hands it to the browser.
import { hash2 } from '../world/util.js';
import { PALETTE } from './palette.js';
import { G } from '../world/pixelfont.js';

const RAMPS = { s: 's0 s1 s2 s3 s4 s5', c: 'c0 c1 c2 c3 c4', g: 'g0 g1 g2 g3 g4', w: 'w0 w1 w2 w3 w4', r: 'r0 r1 r2 r3', y: 'y0 y1 y2 y3', u: 'u0 u1 u2 u3 u4', t: 't0 t1 t2 t3' };
export const PAL = PALETTE;
// Every ramp with its half steps in between (g2h lies between g2 and g3): for form, so a round thing turns in clean bands.
export const RAMP = Object.fromEntries(Object.entries(RAMPS).map(([k, v]) => [k, v.split(' ').flatMap((n, i, a) => (i < a.length - 1 && PALETTE[n + 'h'] ? [n, n + 'h'] : [n]))]));
const RGBA = {}; for (const [k, h] of Object.entries(PAL)) RGBA[k] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 255];
const DARK = {}; for (const r of Object.values(RAMP)) r.forEach((n, i) => { if (!(n in DARK)) DARK[n] = i <= 2 ? 'ink' : r[0]; });
// A colour from a ramp for a brightness 0 to 1, in clean bands. rough: how much small clusters (2 x 2) stray over a band's
// edge, so a big face has a little grain. No checkerboards and no smooth gradients (docs/ART_CONTRACT.md).
export function tone(ramp, t, x, y, rough = 0) {
  const r = RAMP[ramp], grain = rough ? (hash2((x >> 1) + 11, (y >> 1) + 5) % 16 / 16 - 0.5) * rough * 0.5 / r.length : 0;
  return r[Math.floor(Math.max(0, Math.min(0.9999, t + grain)) * r.length)];
}

export class Paint {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); this.n = new Array(w * h).fill(null); }
  // c: a palette name, null to leave alone, or [name, alpha] for soft shadows and glows
  px(x, y, c) {
    x |= 0; y |= 0; if (c == null || x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x, k = i * 4;
    if (Array.isArray(c)) {
      const [r, g, b] = RGBA[c[0]], a = c[1], A = this.d[k + 3] / 255, o = a + A * (1 - a); if (!o) return;
      this.d[k] = (r * a + this.d[k] * A * (1 - a)) / o; this.d[k + 1] = (g * a + this.d[k + 1] * A * (1 - a)) / o; this.d[k + 2] = (b * a + this.d[k + 2] * A * (1 - a)) / o; this.d[k + 3] = o * 255; return;
    }
    const p = RGBA[c]; this.d[k] = p[0]; this.d[k + 1] = p[1]; this.d[k + 2] = p[2]; this.d[k + 3] = 255; this.n[i] = c;
  }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, typeof c === 'function' ? c(i, j, x + i, y + j) : c); return this; }
  frame(x, y, w, h, c) { this.rect(x, y, w, 1, c); this.rect(x, y + h - 1, w, 1, c); this.rect(x, y, 1, h, c); this.rect(x + w - 1, y, 1, h, c); return this; }
  line(x0, y0, x1, y1, c, wide = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let k = 0; k <= n; k++) { const x = Math.round(x0 + (x1 - x0) * k / n), y = Math.round(y0 + (y1 - y0) * k / n); if (wide > 1) this.rect(x, y, wide, wide, c); else this.px(x, y, c); }
    return this;
  }
  // A four-cornered face: from o along a (u, in pixels) and b (v, in pixels). c(u, v, x, y) paints it, so courses and
  // panes follow the slope.
  face(o, a, b, c) {
    const [ox, oy] = o, ax = a[0], ay = a[1], bx = b[0], by = b[1], det = ax * by - ay * bx; if (!det) return this;
    const xs = [ox, ox + ax, ox + bx, ox + ax + bx], ys = [oy, oy + ay, oy + by, oy + ay + by], la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
      const px = x + 0.5 - ox, py = y + 0.5 - oy, u = (px * by - py * bx) / det, v = (ax * py - ay * px) / det;
      if (u >= 0 && u < 1 && v >= 0 && v < 1) this.px(x, y, typeof c === 'function' ? c(u * la, v * lb, x, y) : c);
    }
    return this;
  }
  poly(p, c) {
    const ys = p.map(q => q[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const X = []; for (let i = 0; i < p.length; i++) { const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % p.length], yy = y + 0.5; if ((y0 <= yy) !== (y1 <= yy)) X.push(x0 + (yy - y0) / (y1 - y0) * (x1 - x0)); }
      X.sort((a, b) => a - b);
      for (let i = 0; i + 1 < X.length; i += 2) for (let x = Math.round(X[i]); x < Math.round(X[i + 1]); x++) this.px(x, y, typeof c === 'function' ? c(x, y) : c);
    }
    return this;
  }
  disc(cx, cy, r, c, ry = r) { for (let y = -ry; y <= ry; y++) for (let x = -r; x <= r; x++) if ((x * x) / ((r + 0.3) * (r + 0.3)) + (y * y) / ((ry + 0.3) * (ry + 0.3)) <= 1) this.px(cx + x, cy + y, typeof c === 'function' ? c(x, y) : c); return this; }
  text(s, x, y, c, scale = 2, shadow) {
    let cx = x;
    for (const ch of String(s).toUpperCase()) { const g = G[ch] || G['?']; for (let i = 0; i < 15; i++) if (g[i] === '1') { const X = cx + (i % 3) * scale, Y = y + ((i / 3) | 0) * scale; if (shadow) this.rect(X + 1, Y + 1, scale, scale, shadow); this.rect(X, Y, scale, scale, c); } cx += 4 * scale; }
    return this;
  }
  // Leaves: a clump lit from the upper left.
  leaves(cx, cy, rx, ry, seed = 1, ramp = 'g', bloom) {
    for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
      const e = (x * x) / (rx * rx) + (y * y) / (ry * ry), h = hash2(cx + x + seed * 31, cy + y) % 100; if (e > 1 - (h % 30) / 100) continue;
      const cl = hash2(((cx + x) >> 2) + seed, (cy + y) >> 2) % 100, t = 0.52 - x / rx * 0.2 - y / ry * 0.3 + (cl - 50) / 260;
      this.px(cx + x, cy + y, bloom && h > 95 && e < 0.8 ? bloom : tone(ramp, t, cx + x, cy + y, 0.3));
    }
    return this;
  }
  // The dark edge round everything painted so far, each colour in its own family's dark.
  outline(c) {
    const add = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const i = y * this.w + x; if (this.d[i * 4 + 3] > 200) continue;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue; const q = this.n[Y * this.w + X]; if (q && this.d[(Y * this.w + X) * 4 + 3] > 200) { add.push([x, y, c || DARK[q] || 'ink']); break; } }
    }
    for (const a of add) this.px(...a); return this;
  }
  toCanvas(make) { const [c, ctx] = make(this.w / 2, this.h / 2), im = ctx.createImageData(this.w, this.h); im.data.set(this.d); ctx.putImageData(im, 0, 0); return c; }
}
export const textW = (s, scale = 2) => (s.length * 4 - 1) * scale;
export { hash2 };
