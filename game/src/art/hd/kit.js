// Drawing kit for the walkable interiors: 32 art pixels to a tile (twice the 16-unit world tile), shown at half scale.
// One light, upper left. One view: you see the top of a thing and its front. Colours come from art/palette.js; the
// in-between steps are mixes of it. Everything here draws on a plain 2D context, no Phaser.
import { PALETTE as P } from '../palette.js';
import { drawText, textWidth } from '../../world/pixelfont.js';
import { makeCanvas, hash2, hashStr, mulberry32, hexToRgb } from '../../world/util.js';
export { P, drawText, textWidth, makeCanvas, hash2, hashStr, mulberry32, hexToRgb };

export const TP = 32;                 // art pixels per tile
export const WALL_H = 64;             // a full wall's face: two tiles
export const LOW_H = 26;              // a wall cut low so you can see the room behind it
export const CAP_H = 12;              // the top of a wall
export const INK = P.ink;

const hx = n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
// Floors and walls ask for a mix at every pixel, so what is kept is found without building a key string each time.
const MIX = new Map();
export function mix(a, b, t) {
  let m = MIX.get(a); if (!m) MIX.set(a, m = new Map());
  let n = m.get(b); if (!n) m.set(b, n = new Map());
  let v = n.get(t);
  if (!v) { const A = hexToRgb(a), B = hexToRgb(b); v = '#' + A.map((q, i) => hx(q + (B[i] - q) * t)).join(''); n.set(t, v); }
  return v;
}
export const rgba = (h, a) => { const [r, g, b] = hexToRgb(h); return `rgba(${r},${g},${b},${a})`; };

// ---- materials: o outline, d deep shade, s shade (front planes), b base, l light (top planes), h highlight
const mat = (o, d, s, b, l, h) => ({ o, d, s, b, l, h });
const step = (a, b, t = 0.5) => mix(a, b, t);
export const MAT = {
  oak: mat(P.w0, P.w1, P.w2, P.w3, P.w4, step(P.w4, P.y3, 0.45)),
  honey: mat(P.w0, P.w2, step(P.w2, P.w3), step(P.w3, P.w4), step(P.w4, P.y3, 0.25), step(P.w4, P.y3, 0.65)),
  walnut: mat(INK, P.w0, P.w1, step(P.w1, P.w2), step(P.w2, P.w3, 0.35), P.w3),
  ash: mat(P.c0, step(P.c0, P.c1), P.c1, P.c2, P.c3, P.c4),
  white: mat(P.s1, P.s2, P.s3, P.s4, P.s5, P.white),
  cream: mat(P.c0, P.c1, P.c2, P.c3, P.c4, P.white),
  steel: mat(P.s0, P.s1, P.s2, P.s3, P.s4, P.s5),
  iron: mat(INK, P.ink2, P.s0, P.s1, P.s2, P.s3),
  char: mat(INK, INK, P.ink2, P.s0, P.s1, P.s2),
  navy: mat(INK, P.u0, step(P.u0, P.u1), P.u1, step(P.u1, P.u2), P.u2),
  blue: mat(P.u0, P.u0, P.u1, P.u2, step(P.u2, P.u3), P.u3),
  sky: mat(P.u0, P.u1, P.u2, P.u3, P.u4, P.white),
  teal: mat(INK, P.t0, step(P.t0, P.t1), P.t1, P.t2, P.t3),
  mint: mat(P.t0, P.t1, P.t2, step(P.t2, P.t3), P.t3, step(P.t3, P.white)),
  green: mat(P.g0, P.g0, P.g1, step(P.g1, P.g2), P.g2, P.g3),
  leaf: mat(P.g0, P.g1, P.g2, P.g3, P.g4, step(P.g4, P.y3)),
  red: mat(P.r0, P.r0, P.r1, step(P.r1, P.r2), P.r2, P.r3),
  coral: mat(P.r0, P.r1, P.r2, P.r3, step(P.r3, P.k1, 0.4), P.k1),
  gold: mat(P.w0, P.w2, P.y0, P.y1, P.y2, P.y3),
  plum: mat(INK, step(INK, P.p0), P.p0, step(P.p0, P.p1), P.p1, P.k0),
  pink: mat(P.r1, P.r2, P.k0, step(P.k0, P.k1), P.k1, step(P.k1, P.white)),
  brick: mat(P.r0, P.r0, step(P.r0, P.r1), P.r1, P.r2, P.r3),
};
export const matOf = m => (typeof m === 'string' ? MAT[m] || MAT.oak : m);

// ---- primitives
export function R(c, col, x, y, w = 1, h = 1) { c.fillStyle = col; c.fillRect(x | 0, y | 0, w | 0, h | 0); }
export function A(c, col, a, x, y, w = 1, h = 1) { c.fillStyle = rgba(col, a); c.fillRect(x | 0, y | 0, w | 0, h | 0); }
export function frame(c, col, x, y, w, h) { R(c, col, x, y, w, 1); R(c, col, x, y + h - 1, w, 1); R(c, col, x, y, 1, h); R(c, col, x + w - 1, y, 1, h); }
export function line(c, col, x0, y0, x1, y1, w = 1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) R(c, col, Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), w, w);
}
// Filled ellipse, pixel by pixel. fn(dx, dy, d) may give each pixel a colour (d: 0 centre, 1 rim).
export function ell(c, cx, cy, rx, ry, col) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, d = Math.hypot(dx, dy);
    if (d <= 1) { const k = typeof col === 'function' ? col(dx, dy, d) : col; if (k) R(c, k, x, y); }
  }
}
// A box with its corners knocked off, so nothing reads as a hard rectangle.
export function rr(c, col, x, y, w, h, r = 2) {
  for (let i = 0; i < h; i++) {
    const e = Math.min(i, h - 1 - i), cut = e < r ? Math.max(0, r - e - (r > 2 && e > 0 ? 1 : 0)) : 0;
    R(c, col, x + cut, y + i, w - 2 * cut, 1);
  }
}
export function shadow(c, x, y, w, h = 6, a = 0.26) {      // soft contact shadow, thrown to the lower right
  A(c, INK, a, x + 2, y - 2, w, h - 1); A(c, INK, a * 0.55, x + 4, y + h - 3, w - 1, 2); A(c, INK, a * 0.45, x + w + 2, y, 2, h - 3);
}
export function grain(c, x, y, w, h, m, seed = 1, dens = 0.05) {
  const r = mulberry32(seed * 7919 + w * 31 + h), n = Math.round(w * h * dens / 5);
  for (let i = 0; i < n; i++) { const len = 4 + (r() * 9 | 0), px = x + (r() * Math.max(1, w - len) | 0), py = y + (r() * h | 0); R(c, r() < 0.55 ? step(m.l, m.b, 0.45) : step(m.l, m.h, 0.55), px, py, Math.min(len, x + w - px), 1); }
}
// A solid thing on the floor: footprint x, y, w, d (its back edge at y) and height H. Top plane, a lip, a front plane.
export function slab(c, x, y, w, d, H, m0, o = {}) {
  const m = matOf(m0), t = matOf(o.top || m), r = o.r ?? 2, lip = o.lip ?? Math.min(4, Math.max(2, H >> 2));
  const ty = y - H, fy = ty + d;
  if (o.shadow !== false) shadow(c, x, y + d - 4, w, 7);
  rr(c, m.o, x, ty, w, d + H, r);
  rr(c, t.l, x + 1, ty + 1, w - 2, d, Math.max(1, r - 1));                        // top
  if (o.grain !== false && !o.flat) grain(c, x + 2, ty + 2, w - 4, d - 3, t, o.seed || 1, o.dens ?? 0.05);
  R(c, t.h, x + r, ty + 1, w - 2 * r, 1); R(c, step(t.h, t.l), x + 1, ty + r, 1, d - r);
  R(c, step(t.l, t.b), x + w - 2, ty + r, 1, d - r);
  R(c, t.h, x + 1, fy, w - 2, 1); R(c, t.b, x + 1, fy + 1, w - 2, Math.max(1, lip - 1));          // the lip
  if (H > lip + 1) {
    R(c, m.s, x + 1, fy + lip, w - 2, H - lip - 1);
    R(c, m.d, x + 1, fy + lip, w - 2, 1);
    R(c, step(m.s, m.b, 0.6), x + 1, fy + lip + 1, 1, H - lip - 3); R(c, m.d, x + w - 2, fy + lip + 1, 1, H - lip - 2);
    R(c, m.d, x + 1, y + d - 2, w - 2, 1);
  }
  return { tx: x + 1, ty: ty + 1, tw: w - 2, th: d - 1, fx: x + 1, fy: fy + lip + 1, fw: w - 2, fh: H - lip - 3 };
}
// A recessed panel, drawer or door on a front plane.
export function panel(c, x, y, w, h, m0, o = {}) {
  const m = matOf(m0);
  R(c, m.d, x, y, w, h); R(c, o.fill || step(m.s, m.b, 0.45), x + 1, y + 1, w - 2, h - 2);
  R(c, m.b, x + 1, y + h - 2, w - 2, 1); R(c, step(m.d, m.s), x + 1, y + 1, w - 2, 1);
  if (o.knob) R(c, o.knob, x + (w >> 1) - 2, y + Math.min(3, h >> 1), 4, 1);
}
// A picture-flat box standing up: signs, screens, frames.
export function board(c, x, y, w, h, m0, face, o = {}) {
  const m = matOf(m0), b = o.b ?? 2;
  if (o.shadow !== false) A(c, INK, 0.25, x + 2, y + 3, w, h);
  R(c, m.o, x, y, w, h); R(c, m.b, x + 1, y + 1, w - 2, h - 2); R(c, m.h, x + 1, y + 1, w - 2, 1); R(c, m.l, x + 1, y + 1, 1, h - 2);
  R(c, m.s, x + 1, y + h - 2, w - 2, 1); R(c, m.s, x + w - 2, y + 2, 1, h - 3);
  R(c, m.d, x + b, y + b, w - 2 * b, h - 2 * b); R(c, face, x + b + 1, y + b + 1, w - 2 * b - 2, h - 2 * b - 2);
}
// Text at the 3x5 font's own size, or doubled for signs.
export function text(c, s, x, y, col, k = 1) {
  if (k === 1) { drawText(c, s, x, y, col); return; }
  const w = textWidth(s) + 2, [t, tc] = makeCanvas(Math.max(1, w), 9); drawText(tc, s, 0, 1, col);
  c.drawImage(t, 0, 0, w, 9, x, y - k, w * k, 9 * k);
}
export const textW = (s, k = 1) => textWidth(s) * k;
export function centerText(c, s, x, w, y, col, k = 1) { text(c, s, Math.round(x + (w - textW(s, k)) / 2), y, col, k); }

// Fill a block from a colour function in one go (floors and wallpaper). fn(x, y) in canvas coordinates.
const RGB = new Map(), ONE = new Uint8ClampedArray(4), ONE32 = new Uint32Array(ONE.buffer); // a colour as one number, in this machine's byte order
export function fill(c, x0, y0, w, h, fn, ox = 0, oy = 0) {
  if (w <= 0 || h <= 0) return;
  const img = c.createImageData(w, h), d = new Uint32Array(img.data.buffer); let last = null, px = 0;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const k = fn(x0 + x, y0 + y); if (!k) continue;
    if (k !== last) { last = k; px = RGB.get(k); if (px === undefined) { ONE.set([...hexToRgb(k), 255]); px = ONE32[0]; RGB.set(k, px); } }
    d[i] = px;
  }
  c.putImageData(img, x0 + ox, y0 + oy);
}

// ---- small things that sit on furniture
export function paper(c, x, y, w = 8, h = 10, o = {}) {
  A(c, INK, 0.2, x + 1, y + 1, w, h); R(c, o.edge || P.s4, x, y, w, h); R(c, o.fill || P.white, x, y, w - 1, h - 1);
  for (let k = 2; k < h - 2; k += 2) R(c, k === 2 && o.head ? o.head : P.s3, x + 1, y + k, Math.max(1, (w - 3) - ((k * 5) % 4)), 1);
}
export function mug(c, x, y, m0 = 'red') { const m = matOf(m0); R(c, m.o, x, y, 6, 7); R(c, m.b, x + 1, y + 2, 4, 4); R(c, m.h, x + 1, y + 2, 1, 3); R(c, P.w1, x + 1, y + 1, 4, 1); R(c, m.o, x + 6, y + 2, 1, 1); R(c, m.o, x + 7, y + 3, 1, 1); R(c, m.o, x + 6, y + 4, 1, 1); }
export function potted(c, x, y, m0 = 'gold') {            // a small desk plant, 10 x 14, top left at x, y
  const m = matOf(m0);
  ell(c, x + 5, y + 5, 5.5, 5, (dx, dy, d) => (d > 0.86 ? P.g0 : dx + dy < -0.5 ? P.g4 : (dx * 7 + dy * 11 | 0) % 3 ? P.g2 : P.g3));
  R(c, m.o, x + 2, y + 9, 7, 5); R(c, m.b, x + 3, y + 10, 5, 3); R(c, m.h, x + 3, y + 10, 1, 3);
}
// A monitor seen from the front (you face its screen) or from behind. x, y: top left, 24 x 22 with its stand.
export function monitor(c, x, y, o = {}) {
  const w = o.w || 24, h = o.h || 17;
  R(c, INK, x + (w >> 1) - 5, y + h + 3, 10, 2); R(c, P.s1, x + (w >> 1) - 4, y + h + 3, 8, 1); R(c, INK, x + (w >> 1) - 2, y + h, 4, 4); R(c, P.s1, x + (w >> 1) - 1, y + h, 1, 3);
  rr(c, INK, x, y, w, h, 1);
  if (o.back) { R(c, P.s1, x + 1, y + 1, w - 2, h - 2); R(c, P.s2, x + 1, y + 1, w - 2, 1); R(c, P.s0, x + 4, y + 4, w - 8, h - 8); R(c, P.s2, x + (w >> 1) - 1, y + (h >> 1), 2, 1); return; }
  R(c, o.bg || P.u0, x + 2, y + 2, w - 4, h - 4);
  screenArt(c, x + 2, y + 2, w - 4, h - 4, o.art || 'table', o.seed || 1);
  A(c, P.white, 0.14, x + 2, y + 2, (w >> 1) - 3, 1); A(c, P.white, 0.1, x + 2, y + 3, (w >> 1) - 5, 1);
}
export function screenArt(c, x, y, w, h, kind, seed = 1) {
  const r = mulberry32(seed * 977 + 13);
  if (kind === 'table') { R(c, P.u2, x, y, w, 2); for (let k = 4; k < h; k += 2) { R(c, r() < 0.25 ? P.r3 : P.u3, x + 1, y + k, 2, 1); R(c, P.u4, x + 4, y + k, 3 + (r() * (w - 9) | 0), 1); } }
  else if (kind === 'chart') { let v = h * 0.6; for (let k = 1; k < w - 1; k++) { v = Math.max(1, Math.min(h - 2, v + (r() - 0.55) * 3)); R(c, P.t2, x + k, y + (v | 0), 1, h - (v | 0) - 1); R(c, P.t3, x + k, y + (v | 0), 1, 1); } }
  else if (kind === 'bars') for (let k = 1; k < w - 2; k += 4) { const b = 2 + (r() * (h - 4) | 0); R(c, k % 8 === 1 ? P.y1 : P.u3, x + k, y + h - b, 3, b); }
  else if (kind === 'doc') { R(c, P.c4, x + 3, y, w - 6, h); for (let k = 2; k < h - 1; k += 2) R(c, P.c1, x + 5, y + k, (w - 11) - ((k * 3) % 5), 1); }
  else if (kind === 'map') { R(c, P.t0, x, y, w, h); for (let k = 0; k < 5; k++) line(c, P.t2, x + (r() * w | 0), y + 1, x + (r() * (w - 1) | 0), y + h - 2); for (let k = 0; k < 4; k++) R(c, k ? P.y2 : P.r3, x + 2 + (r() * (w - 5) | 0), y + 1 + (r() * (h - 3) | 0), 2, 2); }
  else if (kind === 'code') { R(c, INK, x, y, w, h); for (let k = 1; k < h - 1; k += 2) R(c, [P.t3, P.y2, P.k1, P.u3][k % 4], x + 1 + (k * 3 % 5), y + k, 3 + (r() * (w - 10) | 0), 1); }
  else if (kind === 'mail') { R(c, P.white, x, y, w, h); for (let k = 1; k < h - 1; k += 3) { R(c, k === 1 ? P.y1 : P.s4, x + 1, y + k, 2, 2); R(c, P.s2, x + 4, y + k, w - 8, 1); } }
}
export function keyboard(c, x, y, w = 16) { R(c, INK, x, y, w, 5); R(c, P.s4, x + 1, y + 1, w - 2, 3); for (let k = 0; k < w - 3; k += 2) { R(c, P.s2, x + 1 + k, y + 1, 1, 1); R(c, P.s2, x + 2 + k, y + 3, 1, 1); } R(c, INK, x + w + 2, y + 1, 4, 4); R(c, P.s4, x + w + 3, y + 1, 2, 3); }
export function books(c, x, y, w, h, seed = 1) {
  const r = mulberry32(seed * 131 + 7), cols = [['r1', 'r2'], ['u1', 'u2'], ['g1', 'g2'], ['y0', 'y1'], ['p0', 'p1'], ['w1', 'w3'], ['t0', 't1'], ['s1', 's3'], ['c1', 'c3']];
  let q = x; while (q < x + w - 1) {
    const bw = Math.min(3 + (r() * 3 | 0), x + w - q), bh = Math.max(4, h - (r() * 5 | 0)), [a, b] = cols[r() * cols.length | 0];
    if (r() < 0.08) { q += 3; continue; }
    R(c, P[a], q, y + h - bh, bw, bh); R(c, P[b], q, y + h - bh, bw - 1, bh); R(c, step(P[b], P.white, 0.3), q, y + h - bh, 1, bh);
    if (bw > 3 && r() < 0.6) R(c, P.y2, q + 1, y + h - bh + 2, bw - 3, 1);
    q += bw;
  }
}
