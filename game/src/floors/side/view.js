// What is outside the side areas' own buildings: the water behind the Harbour Master's, the roofs round the Drafting Hall,
// the sidings behind the Switch House. The same live picture the companies' windows have (floors/outside.js), with its own
// scene, and the ground that shows round the walls.
import { Outside, VIEW, weathered } from '../outside.js';
import { P, INK, R, A, mix, line, ell, rr, makeCanvas, mulberry32, hash2 } from '../../art/hd/kit.js';
import { pieceCanvas, MARGIN } from '../../art/hd/bake.js';

const BOX = [P.r2, P.t2, P.y1, P.u2, P.g2, P.s3];
const SCENE = {
  quay(c, r, W, G) {
    R(c, P.u2, 0, G - 15, W, 16); for (let k = 0; k < 90; k++) R(c, k % 3 ? P.u3 : P.t2, r() * W | 0, G - 14 + (r() * 14 | 0), 3 + (r() * 7 | 0), 1); R(c, mix(P.u3, P.white, 0.4), 0, G - 15, W, 1);
    for (let x = 250; x < W; x++) { const h = 5 + Math.sin(x * 0.05) * 3 + Math.sin(x * 0.17) * 1.5; R(c, mix(P.g1, P.u2, 0.35), x, G - 15 - h, 1, h); } R(c, P.white, 356, G - 34, 6, 14); R(c, P.r2, 356, G - 30, 6, 3); R(c, P.r2, 356, G - 24, 6, 3); R(c, INK, 355, G - 36, 8, 2); R(c, P.y2, 357, G - 39, 4, 3);
    // a loaded ship and the crane that is filling it
    for (let k = 0; k < 9; k++) R(c, k < 7 ? P.u1 : P.r1, 60 + k, G - 14 + k, 118 - k * 2, 1); for (let a = 0; a < 13; a++) for (let b = 0; b < 2 + (a * 5 % 3); b++) { R(c, BOX[(a * 3 + b) % 6], 82 + a * 7, G - 18 - b * 4, 6, 4); A(c, INK, 0.3, 82 + a * 7, G - 15 - b * 4, 6, 1); } R(c, P.white, 64, G - 29, 13, 15); for (let k = 0; k < 3; k++) R(c, P.u1, 66, G - 27 + k * 4, 9, 2); R(c, P.r2, 68, G - 35, 5, 6);
    for (const x of [130, 214]) { R(c, P.r2, x, G - 42, 3, 42); R(c, P.r2, x + 14, G - 42, 3, 42); R(c, P.r2, x - 34, G - 42, 70, 3); line(c, P.r1, x, G - 42, x + 8, G - 50, 1); line(c, P.r1, x + 8, G - 50, x + 34, G - 42, 1); line(c, P.r1, x + 8, G - 50, x - 32, G - 42, 1); R(c, INK, x - 22, G - 39, 1, 12); }
  },
  works(c, r, W, G) {
    for (let x = -6, k = 0; x < W; k++) { const w = 46 + (r() * 34 | 0), h = 15 + (r() * 11 | 0), col = [P.r1, P.w2, P.s2, P.r2][k % 4]; R(c, mix(col, INK, 0.12), x, G - h, w, h); for (let y = 2; y < h; y += 3) A(c, INK, 0.12, x, G - h + y, w, 1); for (let t = 0; t < w - 8; t += 12) { for (let i = 0; i < 8; i++) R(c, i ? mix(P.u4, P.s4, 0.3) : INK, x + t + Math.round(i * 1.4), G - h - 8 + i, 12 - Math.round(i * 1.4), 1); } for (let t = 4; t < w - 6; t += 9) { R(c, INK, x + t, G - h + 6, 6, 6); R(c, P.u3, x + t + 1, G - h + 7, 4, 4); }
      if (k % 2) { R(c, mix(P.r1, INK, 0.2), x + w - 12, G - h - 24, 6, 24); R(c, P.s1, x + w - 13, G - h - 25, 8, 2); (this.stacks ||= []).push([x + w - 9, G - h - 26]); } x += w + 5 + (r() * 9 | 0); }
    for (let x = 0; x < W; x += 3) R(c, x % 9 ? P.s1 : P.s2, x, G - 5, 1, 5); R(c, P.s2, 0, G - 5, W, 1);
  },
  yard(c, r, W, G) {
    for (let x = 0; x < W; x++) { const h = 6 + Math.sin(x * 0.04 + 1) * 3; R(c, mix(P.g1, P.s2, 0.5), x, G - 12 - h, 1, h + 3); } R(c, mix(P.w1, P.s2, 0.5), 0, G - 11, W, 12); for (let k = 0; k < 160; k++) R(c, k % 2 ? P.s2 : P.w2, r() * W | 0, G - 10 + (r() * 10 | 0), 2, 1);
    for (const y of [G - 9, G - 4, G + 1]) { for (let x = 0; x < W; x += 5) R(c, P.w1, x, y, 3, 2); R(c, P.s4, 0, y, W, 1); }
    for (const [x0, n, y] of [[28, 6, G - 9], [214, 8, G - 9], [330, 4, G - 4]]) for (let k = 0; k < n; k++) { const x = x0 + k * 21, q = BOX[(k * 5 + x0) % 6]; R(c, INK, x, y - 11, 20, 11); R(c, q, x + 1, y - 10, 18, 8); R(c, mix(q, P.white, 0.3), x + 1, y - 10, 18, 1); for (let j = 4; j < 18; j += 4) A(c, INK, 0.25, x + j, y - 10, 1, 8); R(c, INK, x + 3, y - 1, 3, 2); R(c, INK, x + 14, y - 1, 3, 2); }
    for (const [x, q] of [[18, P.g4], [160, P.r3], [292, P.g4], [398, P.y2]]) { R(c, INK, x, G - 30, 2, 28); R(c, INK, x - 2, G - 34, 6, 10); R(c, q, x - 1, G - 33, 4, 4); } R(c, P.w3, 140, G - 30, 14, 18); R(c, INK, 138, G - 33, 18, 3); R(c, P.u4, 142, G - 28, 10, 6);
  },
};
export class SideView extends Outside {
  constructor(T2, kind) { super(T2, null); this.kind = kind; this.key = null; this.refresh(); }
  verge(c, r) {
    if (!this.kind) return; const { w: W, h: H, ground: G } = VIEW, [cv, k] = makeCanvas(W, H); this.stacks = null; SCENE[this.kind].call(this, k, r, W, G);
    const pave = this.kind === 'quay' ? [P.w2, P.w3] : this.kind === 'works' ? [P.s2, P.s3] : [mix(P.s1, P.w1, 0.4), P.s2]; R(k, pave[1], 0, G + 1, W, H - G); for (let x = 0; x < W; x += 9) R(k, pave[0], x, G + 1, 1, H - G); R(k, pave[0], 0, G + 1, W, 1); R(k, pave[0], 0, G + 7, W, 1);
    if (this.sky.season === 'winter' && this.sky.weather !== 'rain') { A(k, P.white, 0.45, 0, G + 1, W, H - G); for (let q = 0; q < 40; q++) A(k, P.white, 0.6, r() * W | 0, G + 1 + (r() * (H - G) | 0), 8 + (r() * 20 | 0), 2); }
    c.drawImage(weathered(cv, this.sky), 0, 0);
    if (this.sky.night > 0.4) for (let q = 0; q < 26; q++) { const x = 8 + r() * (W - 16) | 0, y = G - 6 - (r() * 24 | 0); A(c, P.y2, 0.8, x, y, 2, 2); A(c, P.y2, 0.18, x - 1, y - 1, 4, 4); }
  }
  tick(dt) {
    super.tick(dt); if (!this.kind) return; const c = this.c, { w: W, ground: G } = VIEW, t = this.t, n = this.sky.night > 0.5, q = (col) => (n ? mix(col, P.u0, 0.5) : col);
    if (this.kind === 'quay') { for (const [v, off, col, y] of [[5, 0, P.r2, 3], [-3.4, 190, P.t1, 9]]) { const x = ((off + t * v) % (W + 60) + W + 60) % (W + 60) - 30 | 0, b = G - y + Math.round(Math.sin(t * 1.4 + off)); R(c, q(col), x, b, 17, 3); R(c, INK, x + 1, b + 3, 15, 1); R(c, INK, x + 8, b - 15, 1, 15); for (let k = 0; k < 12; k++) R(c, q(P.white), v > 0 ? x + 9 : x + 8 - (k * 0.6 | 0), b - 14 + k, 1 + (k * 0.6 | 0), 1); } }
    if (this.kind === 'works') for (const [i, [x, y]] of (this.stacks || []).entries()) for (let k = 0; k < 6; k++) { const a = ((t * 0.16 + k / 6 + i * 0.3) % 1), s = 2 + a * 7 | 0; A(c, n ? P.s2 : P.white, 0.5 * (1 - a), x + a * 18 + Math.sin(t + k) * 1.5 | 0, y - a * 20 | 0, s, s * 0.7 | 0); }
    if (this.kind === 'yard') { const x = W + 40 - (t * 34) % (W + 520) | 0, y = G + 1; R(c, INK, x, y - 17, 34, 17); R(c, q(P.y1), x + 1, y - 16, 32, 7); R(c, q(P.r2), x + 1, y - 9, 32, 6); R(c, n ? P.y3 : P.u4, x + 3, y - 15, 8, 5); A(c, P.y3, n ? 0.5 : 0.15, x - 12, y - 8, 12, 4); for (let k = 0; k < 9; k++) { const a = x + 37 + k * 25, col = q(BOX[k % 6]); R(c, INK, a, y - 14, 23, 14); R(c, col, a + 1, y - 13, 21, 10); A(c, P.white, 0.25, a + 1, y - 13, 21, 1); R(c, INK, a + 3, y - 2, 4, 3); R(c, INK, a + 16, y - 2, 4, 3); } }
  }
}

// ------------------------------------------------------------------ the ground round the walls
const GROUND = {
  quay(x, y) { const row = y >> 4, ly = y & 15, off = hash2(row, 5) % 96, k = (x + off) / 96 | 0, lx = (x + off) % 96; if (ly === 15 || !lx) return mix(P.w0, P.s1, 0.5); if ((lx === 4 || lx === 91) && (ly === 4 || ly === 11)) return P.s1; const t = [mix(P.w2, P.s2, 0.7), mix(P.w3, P.s2, 0.72), mix(P.w2, P.s3, 0.62)][hash2(k, row) % 3]; return ly === 0 ? mix(t, P.white, 0.2) : hash2(x >> 3, y) % 9 === 0 ? mix(t, P.s1, 0.3) : t; },
  works(x, y) { const row = y >> 4, off = (row & 1) * 16; return (y & 15) === 15 || (x + off) % 32 === 0 ? P.s1 : (y & 15) === 0 ? P.s4 : [P.s2, mix(P.s2, P.s3, 0.5), P.s3][hash2((x + off) >> 5, row) % 3]; },
  yard(x, y) { const h = hash2(x >> 1, y >> 1) % 11; return h < 2 ? P.s1 : h < 5 ? mix(P.w1, P.s1, 0.5) : h < 8 ? mix(P.w2, P.s2, 0.6) : P.s2; },
};
export function sideGround(kind, sky) {
  const n = 384, [cv, c] = makeCanvas(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) R(c, GROUND[kind](x, y), x, y);
  if (sky.season === 'winter' && sky.weather !== 'rain') {   // trodden snow: drifts with the ground showing through
    const lat = (x, y, m) => hash2(((x % m) + m) % m * 7 + m, ((y % m) + m) % m * 13 + 5) % 1000 / 1000, noise = (x, y, m) => { const u = x / n * m, v = y / n * m, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, q = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g); return (lat(i, j, m) * (1 - q) + lat(i + 1, j, m) * q) * (1 - w) + (lat(i, j + 1, m) * (1 - q) + lat(i + 1, j + 1, m) * q) * w; };
    const deep = (x, y) => noise(x, y, 7) * 0.5 + noise(x, y, 17) * 0.34 + noise(x, y, 61) * 0.16; const snow = [mix(P.white, P.u4, 0.12), mix(P.white, P.u4, 0.3), mix(P.white, P.u3, 0.35)];
    for (let y = 0; y < n; y += 2) for (let x = 0; x < n; x += 2) { const d = deep(x, y); if (d > 0.44) R(c, d > 0.6 ? snow[0] : d > 0.49 ? snow[hash2(x, y) % 9 ? 0 : 1] : deep(x, y + 4) > 0.44 ? snow[1] : snow[2], x, y, 2, 2); }
  }
  return weathered(cv, sky);
}
// What stands about outside, by hand, in tiles of the plan. Nobody walks here.
const ABOUT = {
  quay: [['goods_container', -5.6, 3], ['goods_crate', -2.6, 6, { seed: 3 }], ['side_barrels', -3, 10], ['goods_container', 31, 5], ['side_rope', 30.6, 9], ['goods_crate', 31, 12, { seed: 6 }], ['side_barrels', 32, 15], ['side_rope', -1.8, 15], ['goods_pallet', -5, 13]],
  works: [['grid_poles', -5.4, 4], ['goods_pallet', -2.6, 8], ['grid_drum', -3.4, 12, { m: 'steel' }], ['planter', -4, 16], ['goods_crate', 32.8, 4, { seed: 2 }], ['grid_drum', 33, 8], ['goods_pallet', 34, 12], ['planter', 33, 16]],
  yard: [['goods_container', -5.8, 4], ['grid_drum', -2.6, 8], ['grid_poles', -5.4, 12.4], ['goods_container', 32.8, 4], ['grid_drum', 33, 9, { m: 'char' }], ['goods_crate', 35.4, 9.4, { seed: 4 }], ['goods_container', 33, 14]],
};
export function sideAbout(kind, sky) {
  return (c, g) => {
    const T = 32;
    if (kind === 'yard') for (const y of [6.4, 11.4, 17.4]) for (const [x0, x1] of [[-MARGIN.x, -0.2], [g.W + 0.2, g.W + MARGIN.x]]) { const [cv, k] = makeCanvas((x1 - x0) * T, 24); for (let x = 0; x < cv.width; x += 13) { R(k, INK, x, 0, 8, 22); R(k, P.w1, x + 1, 1, 6, 19); R(k, P.w2, x + 1, 1, 6, 2); } for (const q of [4, 15]) { R(k, INK, 0, q, cv.width, 4); R(k, P.s4, 0, q, cv.width, 2); } c.drawImage(weathered(cv, sky), x0 * T, y * T); }
    if (kind === 'quay') { const [cv, k] = makeCanvas((g.W + 2 * MARGIN.x) * T, 44); R(k, P.u2, 0, 0, cv.width, 44); for (let q = 0; q < 240; q++) R(k, q % 3 ? P.u3 : P.t2, hash2(q, 3) % cv.width, hash2(q, 9) % 40, 6 + hash2(q, 1) % 12, 1); R(k, INK, 0, 38, cv.width, 6); R(k, P.w3, 0, 39, cv.width, 4); for (let x = 14; x < cv.width; x += 70) { R(k, INK, x, 26, 12, 18); R(k, P.s1, x + 1, 27, 10, 16); R(k, P.s3, x + 1, 27, 10, 3); } c.drawImage(weathered(cv, sky), -MARGIN.x * T, -2 * T); }
    for (const [n, x, y, o = {}] of ABOUT[kind] || []) { const p = pieceCanvas(n, o); if (p) c.drawImage(weathered(p.canvas, sky), Math.round(x * T) + p.dx, Math.round(y * T) + p.dy); }
  };
}
