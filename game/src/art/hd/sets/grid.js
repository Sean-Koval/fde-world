// Furniture, wall pieces and finishes for one group of companies. Same rules as furniture.js, mounts.js and grounds.js.
// The grid: a power company's line depot, a rural electric co-op, a cable company, a mobile network's control room.
import { P, INK, R, A, mix, line, frame, ell, rr, slab, panel, board, shadow, grain, monitor, keyboard, paper, mug, potted, books, screenArt, text, centerText, textW, matOf, mulberry32, hash2, MAT } from '../kit.js';
import { add } from '../furniture.js';
import { mount } from '../mounts.js';
import { FLOORS, WALLS } from '../grounds.js';

// ---------------------------------------------------------------- finishes
// Loose gravel for a yard: stones in three greys, a dark gap beside each.
FLOORS.grid_gravel = (() => {
  const m = MAT.ash, a = mix(m.b, P.s3, 0.35), b = mix(m.b, m.l, 0.45), lo = mix(m.s, P.s1, 0.35), hi = mix(m.l, P.s5, 0.4);
  return (x, y) => { const row = Math.floor(y / 4), cx = Math.floor((x + (row & 1) * 3) / 5), lx = (x + (row & 1) * 3) - cx * 5, ly = y - row * 4, h = hash2(cx, row) % 17; if (h > 11) return hash2(x >> 1, y) % 9 === 0 ? lo : a; if (ly === 3 || lx === 4) return h < 6 ? lo : a; if (ly === 0 && lx < 3) return h < 5 ? hi : b; return h < 3 ? hi : h < 8 ? b : a; };
})();
// Dark raised floor with a lit joint, for a room that lives at night.
FLOORS.grid_deck = (() => {
  const m = MAT.char, a = mix(m.s, m.b, 0.55), b = mix(m.s, m.b, 0.75), hi = mix(m.b, P.u1, 0.45), lo = mix(m.s, INK, 0.4);
  return (x, y) => { const S = 64, tx = Math.floor(x / S), ty = Math.floor(y / S), lx = x - tx * S, ly = y - ty * S; if (!lx || !ly) return lo; if (lx === 1 || ly === 1) return hi; const h = hash2(x, y) % 43; if (h === 0) return hi; if (h === 1) return lo; return ((tx + ty) & 1) ? a : ((x + y) & 3) === 0 ? mix(a, b, 0.5) : b; };
})();
// Cold aisle tiles: perforated squares with blue light coming up through them, every other one plain.
FLOORS.grid_cold = (() => {
  const m = MAT.iron, a = mix(m.s, m.b, 0.55), lo = m.d, hi = mix(m.b, m.l, 0.5), hole = mix(P.u3, P.u4, 0.4), glow = mix(m.d, P.u1, 0.6);
  return (x, y) => { const S = 32, tx = Math.floor(x / S), ty = Math.floor(y / S), lx = x - tx * S, ly = y - ty * S; if (!lx || !ly) return lo; if (lx === 1 || ly === 1) return hi; if (ty % 2 === 0) return hash2(x, y) % 37 === 0 ? m.b : a; if (lx < 4 || ly < 4 || lx > 28 || ly > 28) return a; return (lx & 3) < 2 && (ly & 3) < 2 ? hole : glow; };
})();
// Warm terrazzo for halls people cross in boots: big pale slabs, brass joints, stone chips.
FLOORS.grid_terrazzo = (() => {
  const m = MAT.ash, base = mix(m.l, m.h, 0.25), chips = [P.r2, P.w3, P.c4, P.g2, P.y1, P.s2].map(k => mix(k, base, 0.4)), joint = mix(P.y1, m.b, 0.45), dot = mix(base, m.b, 0.5);
  return (x, y) => { if (x % 96 === 0 || y % 96 === 0) return joint; if (x % 96 === 1 || y % 96 === 1) return m.h; const cx = Math.floor(x / 7), cy = Math.floor(y / 6), h = hash2(cx, cy) >>> 0; if (h % 3) { const px = cx * 7 + (h >>> 4) % 5, py = cy * 6 + (h >>> 7) % 4, w = 1 + (h >>> 9) % 3, q = 1 + (h >>> 11) % 2; if (x >= px && x < px + w && y >= py && y < py + q) return chips[(h >>> 13) % chips.length]; } return (hash2(x, y) >>> 0) % 37 === 0 ? dot : base; };
})();
WALLS.grid_noc = { up: 'char', low: 'iron', rail: 'blue', pat: 'plain', wains: 'flat' };
WALLS.grid_hall = { up: 'navy', low: 'char', rail: 'sky', pat: 'corr', wains: 'none' };
WALLS.grid_depot = { up: 'steel', low: 'navy', rail: 'gold', pat: 'corr', wains: 'flat' };
WALLS.grid_shed = { up: 'red', low: 'red', rail: 'white', pat: 'logs', wains: 'none' };
WALLS.grid_copper = { up: 'cream', low: 'coral', rail: 'white', pat: 'plain', wains: 'flat' };
WALLS.grid_mint = { up: 'white', low: 'mint', rail: 'coral', pat: 'plain', wains: 'beads' };

// ---------------------------------------------------------------- small helpers
const wheel = (c, x, y, r) => { ell(c, x, y, r, r, INK); ell(c, x, y, r - 1, r - 1, (dx, dy) => (dx + dy < -0.7 ? P.s1 : P.ink2)); ell(c, x, y, r * 0.55, r * 0.55, (dx, dy) => (dx + dy < -0.2 ? P.s5 : dx + dy < 0.6 ? P.s3 : P.s2)); ell(c, x, y, 2, 2, P.s0); };
const hazard = (c, x, y, w, h, a = P.y2, b = INK) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) R(c, ((i + j + 64) >> 2) & 1 ? a : b, x + i, y + j); };
const log = (c, x, y, w, h, m) => { R(c, m.o, x, y, w, h); for (let j = 1; j < h - 1; j++) { const t = (j - 1) / (h - 2); R(c, t < 0.15 ? m.h : t < 0.45 ? m.l : t < 0.72 ? m.b : m.s, x + 1, y + j, w - 2, 1); } };
const insulator = (c, x, y, m0 = 'brick', n = 3) => { const m = matOf(m0); R(c, INK, x + 2, y - 2, 3, 3); for (let k = 0; k < n; k++) { R(c, m.o, x - 1, y + k * 4, 9, 4); R(c, m.b, x, y + k * 4, 7, 3); R(c, m.h, x + 1, y + k * 4, 3, 1); R(c, m.s, x + 1, y + 2 + k * 4, 6, 1); } R(c, P.s2, x + 2, y + n * 4, 3, 2); };
const hardhat = (c, x, y, m0 = 'gold') => { const m = matOf(m0); ell(c, x + 7, y + 6, 7, 6, m.o); ell(c, x + 7, y + 6, 6, 5, (dx, dy) => (dx + dy < -0.6 ? m.h : dx + dy < 0.3 ? m.l : m.b)); R(c, m.s, x + 7, y + 1, 1, 5); R(c, m.o, x - 1, y + 7, 17, 3); R(c, m.l, x, y + 8, 15, 1); };
const coil = (c, x, y, col, r = 6) => { ell(c, x + r, y + r, r + 1, r + 1, INK); ell(c, x + r, y + r, r, r, (dx, dy, d) => (d < 0.42 ? null : (d * 9 | 0) % 2 ? col : mix(col, P.white, 0.35))); ell(c, x + r, y + r, r * 0.42, r * 0.42, P.ink2); };
const phone = (c, x, y, m0 = 'char', lit = 1) => { const m = matOf(m0); A(c, INK, 0.25, x + 1, y + 2, 20, 13); rr(c, m.o, x, y, 20, 13, 2); rr(c, m.b, x + 1, y + 1, 18, 11, 2); R(c, m.l, x + 2, y + 1, 16, 1); rr(c, INK, x - 1, y - 1, 6, 15, 2); R(c, m.h, x, y + 1, 3, 11); R(c, m.s, x + 3, y + 3, 1, 7); for (let k = 0; k < 9; k++) R(c, P.s5, x + 7 + (k % 3) * 3, y + 5 + (k / 3 | 0) * 2, 2, 1); R(c, P.t3, x + 7, y + 2, 8, 2); for (let k = 0; k < 3; k++) R(c, k < lit ? P.r3 : m.d, x + 16, y + 5 + k * 2, 2, 1); };
const headset = (c, x, y) => { ell(c, x + 6, y + 6, 6, 6, (dx, dy, d) => (d > 0.72 && dy < 0.25 ? INK : null)); R(c, P.s1, x - 1, y + 5, 4, 5); R(c, P.s1, x + 9, y + 5, 4, 5); R(c, P.s3, x - 1, y + 5, 1, 4); line(c, INK, x + 1, y + 10, x + 5, y + 12); R(c, P.r3, x + 5, y + 11, 2, 2); };
const envelope = (c, x, y, w = 12, h = 8, f = P.white) => { R(c, P.s1, x, y, w, h); R(c, f, x + 1, y + 1, w - 2, h - 2); line(c, P.s3, x + 1, y + 1, x + (w >> 1), y + (h >> 1) + 1); line(c, P.s3, x + w - 2, y + 1, x + (w >> 1), y + (h >> 1) + 1); };

// ---------------------------------------------------------------- the line depot
// A bucket truck, side on: work bed with lockers, cab to the right, the boom folded back over the bed.
add('grid_truck', 6, 2, 44, (c, w, d, o) => {
  const m = matOf(o.m || 'white'), a = matOf(o.a || 'gold'), g = d - 5;
  shadow(c, 6, d - 10, w - 14, 11, 0.3);
  R(c, INK, 8, g - 16, w - 18, 9); R(c, P.s0, 9, g - 15, w - 20, 6);                                         // frame
  // the bed: top plane, lockers on the side
  rr(c, m.o, 6, g - 58, 114, 48, 2); R(c, m.l, 7, g - 57, 112, 21); R(c, m.h, 7, g - 57, 112, 1); R(c, P.s1, 12, g - 53, 102, 13); R(c, P.s0, 12, g - 53, 102, 2); for (let x = 16; x < 112; x += 6) R(c, P.s2, x, g - 50, 3, 9);
  R(c, m.b, 7, g - 36, 112, 25); R(c, m.h, 7, g - 36, 112, 1); R(c, a.b, 7, g - 19, 112, 4); R(c, a.h, 7, g - 19, 112, 1);
  for (const [x, ww] of [[10, 22], [66, 24], [92, 25]]) { R(c, m.d, x, g - 33, ww, 12); R(c, mix(m.b, m.l, 0.5), x + 1, g - 32, ww - 2, 10); R(c, m.h, x + 1, g - 32, ww - 2, 1); R(c, INK, x + (ww >> 1) - 3, g - 27, 6, 2); R(c, P.s5, x + (ww >> 1) - 3, g - 27, 5, 1); }
  coil(c, 38, g - 34, P.s1, 6); hazard(c, 7, g - 13, 10, 3, P.y2, P.r2);
  // the cab
  rr(c, m.o, 119, g - 80, 46, 70, 4); rr(c, m.l, 120, g - 79, 44, 18, 3); R(c, m.h, 123, g - 79, 38, 1); R(c, m.b, 120, g - 62, 44, 51); R(c, m.h, 120, g - 62, 44, 1);
  R(c, INK, 125, g - 59, 34, 19); R(c, P.u1, 126, g - 58, 32, 17); R(c, P.u3, 126, g - 58, 32, 7); line(c, P.u4, 131, g - 43, 142, g - 57, 2); line(c, P.white, 146, g - 43, 156, g - 57); R(c, INK, 141, g - 59, 2, 19);
  R(c, m.d, 142, g - 40, 1, 27); R(c, a.b, 120, g - 19, 44, 4); R(c, a.h, 120, g - 19, 44, 1); R(c, INK, 146, g - 34, 6, 2); R(c, P.s5, 146, g - 34, 5, 1);
  ell(c, 131, g - 28, 6, 6, a.o); ell(c, 131, g - 28, 5, 5, a.l); for (const [q, r] of [[1, -4], [0, -2], [-1, 0], [0, 0], [1, 1], [0, 3]]) R(c, INK, 130 + q, g - 28 + r, 2, 1);
  // bonnet, lamp, bumper
  rr(c, m.o, 163, g - 50, 23, 40, 3); R(c, m.l, 164, g - 49, 21, 12); R(c, m.h, 165, g - 49, 19, 1); R(c, m.b, 164, g - 37, 21, 26); R(c, a.b, 164, g - 19, 21, 4); R(c, INK, 180, g - 33, 6, 8); R(c, P.y3, 181, g - 32, 5, 6); R(c, INK, 178, g - 13, 11, 6); R(c, P.s4, 179, g - 12, 9, 3);
  R(c, INK, 160, g - 52, 7, 9); R(c, P.s3, 161, g - 51, 5, 7);                                                // mirror
  R(c, INK, 134, g - 85, 14, 6); R(c, P.y1, 135, g - 84, 12, 4); R(c, P.y3, 137, g - 84, 3, 2); R(c, P.r2, 143, g - 84, 4, 4);   // beacon
  for (const x of [42, 64, 160]) { ell(c, x - 0.5, g - 10, 14, 12, INK); }
  wheel(c, 42, g - 8, 11); wheel(c, 64, g - 8, 11); wheel(c, 160, g - 8, 11);
  // the boom: turntable, two arms, the bucket behind
  rr(c, INK, 84, g - 66, 24, 18, 3); rr(c, P.s2, 85, g - 65, 22, 15, 2); R(c, P.s4, 87, g - 65, 18, 2);
  const arm = (x0, y0, x1, y1, t, q) => { line(c, INK, x0, y0 - 1, x1, y1 - 1, t + 2); line(c, q.b, x0 + 1, y0, x1 + 1, y1, t); line(c, q.h, x0 + 1, y0, x1 + 1, y1, 1); line(c, q.s, x0 + 1, y0 + t - 1, x1 + 1, y1 + t - 1, 1); };
  arm(93, g - 74, 36, g - 82, 7, a); arm(36, g - 92, 108, g - 97, 6, matOf('white')); ell(c, 40, g - 85, 7, 8, INK); ell(c, 40, g - 85, 5, 6, P.s3); ell(c, 40, g - 85, 2, 2, P.s0); ell(c, 96, g - 69, 6, 6, INK); ell(c, 96, g - 69, 4, 4, P.s4);
  line(c, INK, 84, g - 62, 62, g - 76, 3); line(c, P.s5, 84, g - 61, 62, g - 75, 1);
  rr(c, INK, 100, g - 101, 20, 23, 3); R(c, P.white, 101, g - 100, 18, 5); R(c, P.s3, 103, g - 98, 14, 2); R(c, a.b, 101, g - 95, 18, 15); R(c, a.h, 101, g - 95, 2, 15); R(c, a.s, 115, g - 95, 4, 15); R(c, INK, 104, g - 90, 11, 1);
});
// Wooden poles in a cradle, or (kind: 'arms') cross-arms with their insulators on.
add('grid_poles', 5, 1, 30, (c, w, d, o) => {
  const m = matOf(o.m || 'oak'), L = (y, x0, ww, k) => { const h = 13; log(c, x0, y, ww, h, m); grain(c, x0 + 6, y + 2, ww - 22, 8, m, k + 2, 0.12); ell(c, x0 + ww - 4, y + 6, 6, 7, m.o); ell(c, x0 + ww - 4, y + 6, 5, 6, (dx, dy, q) => (q > 0.75 ? m.b : q > 0.5 ? m.h : q > 0.28 ? m.b : m.l)); R(c, P.y2, x0 + 14 + k * 5, y + 1, 4, 11); };
  shadow(c, 4, d - 8, w - 10, 8);
  if (o.kind === 'arms') {
    for (const x of [16, w - 24]) { R(c, INK, x, d - 46, 7, 42); R(c, P.s2, x + 1, d - 45, 4, 40); R(c, P.s4, x + 1, d - 45, 1, 40); }
    for (let k = 0; k < 3; k++) { const y = d - 14 - k * 17; log(c, 4 + k * 3, y, w - 14 - k * 4, 9, m); R(c, P.s1, 42, y + 3, 3, 3); R(c, P.s1, w - 48, y + 3, 3, 3); for (let j = 0; j < 4 - (k & 1); j++) insulator(c, 28 + j * 31 + k * 6, y - 11, k === 1 ? 'teal' : 'brick', 2); }
    return;
  }
  for (const x of [10, w - 20]) { R(c, INK, x, d - 52, 7, 46); R(c, P.y1, x + 1, d - 51, 5, 44); R(c, P.y3, x + 1, d - 51, 1, 44); }
  L(d - 19, 2, w - 6, 0); L(d - 31, 8, w - 14, 1); L(d - 43, 4, w - 18, 2);
  for (const x of [10, w - 20]) { R(c, INK, x, d - 12, 7, 9); R(c, P.y1, x + 1, d - 11, 5, 6); }
});
// A practice pole set in the ground: two arms, insulators, a can transformer, the pegs you climb by.
add('grid_pole', 2, 1, 118, (c, w, d, o) => {
  const m = matOf('oak'); shadow(c, 18, d - 9, 30, 8); ell(c, 32, d - 9, 14, 5, P.w0); ell(c, 32, d - 10, 13, 4, P.c1);
  R(c, m.o, 27, -114, 11, d + 104); R(c, m.b, 28, -113, 9, d + 102); R(c, m.h, 28, -113, 2, d + 102); R(c, m.s, 35, -113, 2, d + 102); for (let y = -100; y < d - 14; y += 13) { R(c, m.d, 31 + (y & 3), y, 1, 7); }
  for (let y = -20; y < d - 24; y += 9) { R(c, INK, (y / 9 & 1) ? 22 : 37, y, 6, 3); R(c, P.s4, (y / 9 & 1) ? 22 : 38, y, 5, 1); }
  for (const [y, x, ww] of [[-98, 2, 60], [-78, 9, 46]]) { log(c, x, y, ww, 7, matOf('honey')); line(c, INK, x + 12, y + 7, 28, y + 17, 2); line(c, P.s3, x + 12, y + 7, 28, y + 17, 1); line(c, INK, x + ww - 12, y + 7, 37, y + 17, 2); R(c, P.s4, 31, y + 2, 3, 3); }
  insulator(c, 4, -109, 'brick', 2); insulator(c, 17, -109, 'brick', 2); insulator(c, 52, -109, 'brick', 2); insulator(c, 11, -89, 'teal', 2); insulator(c, 46, -89, 'teal', 2);
  rr(c, INK, 38, -62, 22, 34, 4); rr(c, P.s3, 39, -61, 20, 32, 4); R(c, P.s5, 41, -58, 3, 26); R(c, P.s2, 54, -58, 4, 26); R(c, P.s1, 39, -52, 20, 1); R(c, P.s1, 39, -36, 20, 1); R(c, P.y2, 46, -48, 8, 8); R(c, INK, 49, -47, 2, 3); R(c, INK, 48, -44, 2, 3); insulator(c, 43, -73, 'brick', 2); R(c, INK, 35, -54, 5, 4); R(c, INK, 35, -38, 5, 4);
  R(c, P.white, 28, 0, 8, 6); R(c, INK, 29, 2, 6, 1); R(c, INK, 29, 4, 4, 1);
}, { solid: [0.55, 0.4, 0.95, 0.5], front: true });
add('grid_drum', 2, 1, 34, (c, w, d, o) => {
  const m = matOf(o.wood || 'honey'), q = matOf(o.m || 'char'), r = 27, cy = d - 32; shadow(c, 8, d - 8, 50, 8);
  ell(c, 38, cy, r, r, m.o); ell(c, 38, cy, r - 1, r - 1, m.s);
  for (let k = 14; k > 2; k--) ell(c, 24 + k, cy, r - 6, r - 6, k % 3 === 0 ? q.d : k % 3 === 1 ? q.b : q.l);
  ell(c, 27, cy, r, r, m.o); ell(c, 27, cy, r - 1, r - 1, (dx, dy, k) => (k > 0.92 ? (dx + dy < 0 ? m.h : m.s) : (Math.floor((dx + 1) * 5.2) & 1 ? m.l : m.b)));
  for (let x = -18; x <= 18; x += 10) R(c, m.s, 27 + x, cy - 20 + Math.abs(x) / 3, 1, 40 - Math.abs(x) * 0.7);
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; ell(c, 27 + Math.cos(a) * 17, cy + Math.sin(a) * 17, 1.8, 1.8, P.s1); }
  ell(c, 27, cy, 7, 7, m.o); ell(c, 27, cy, 6, 6, P.s2); ell(c, 27, cy, 3, 3, INK); R(c, P.white, 16, cy - 15, 13, 7); R(c, P.r2, 17, cy - 14, 5, 2); R(c, P.s2, 17, cy - 11, 10, 1);
  R(c, INK, 5, d - 9, 9, 6); R(c, P.y1, 6, d - 8, 7, 3); R(c, INK, 48, d - 9, 9, 6); R(c, P.y1, 49, d - 8, 7, 3);
});
// Open steel shelving. kind: 'line' (insulators, hats, coils) or 'tv' (set-top boxes and routers sent back).
add('grid_shelf', 3, 1, 62, (c, w, d, o) => {
  const m = matOf(o.m || 'iron'), top = d - 84, H = 78, r = mulberry32((o.seed || 1) * 37 + 5), tv = o.kind === 'tv'; shadow(c, 1, d - 7, w - 2, 8);
  R(c, m.o, 0, top, w, H); R(c, m.d, 3, top + 6, w - 6, H - 8); for (let x = 8; x < w - 6; x += 10) R(c, mix(m.d, m.s, 0.5), x, top + 6, 1, H - 8);
  R(c, m.l, 1, top + 1, w - 2, 5); R(c, m.h, 1, top + 1, w - 2, 1);
  for (let k = 0; k < 3; k++) {
    const y = top + 27 + k * 24; let x = 7;
    while (x < w - 18) {
      const t = r() * 4 | 0;
      if (tv) {
        if (t < 2) { const n = 2 + (r() * 2 | 0); for (let j = 0; j < n; j++) { R(c, INK, x, y - 5 - j * 5, 22, 5); R(c, j & 1 ? P.s1 : P.s0, x + 1, y - 4 - j * 5, 20, 3); R(c, P.s2, x + 1, y - 4 - j * 5, 20, 1); R(c, [P.g3, P.r3, P.t3][(j + t) % 3], x + 17, y - 3 - j * 5, 2, 1); } x += 25; }
        else if (t === 2) { R(c, INK, x + 2, y - 17, 2, 10); R(c, INK, x + 13, y - 17, 2, 10); rr(c, P.s1, x, y - 9, 18, 9, 2); rr(c, P.white, x + 1, y - 8, 16, 7, 2); R(c, P.g3, x + 4, y - 4, 2, 1); R(c, P.g3, x + 7, y - 4, 2, 1); R(c, P.y1, x + 10, y - 4, 2, 1); x += 21; }
        else { coil(c, x, y - 14, [P.s2, P.r3, P.u2][r() * 3 | 0], 6); x += 17; }
      } else if (t === 0) { hardhat(c, x + 1, y - 10, ['gold', 'white', 'coral'][r() * 3 | 0]); x += 20; }
      else if (t === 1) { insulator(c, x + 1, y - 14, r() < 0.5 ? 'brick' : 'teal', 3); insulator(c, x + 11, y - 14, 'brick', 3); x += 22; }
      else if (t === 2) { coil(c, x, y - 14, [P.y1, P.s1, P.r2][r() * 3 | 0], 6); x += 17; }
      else { R(c, P.w0, x, y - 14, 20, 14); R(c, P.w3, x + 1, y - 13, 18, 12); R(c, P.w4, x + 1, y - 13, 18, 3); R(c, P.white, x + 5, y - 8, 9, 4); x += 23; }
    }
    R(c, m.o, 1, y, w - 2, 5); R(c, m.h, 2, y + 1, w - 4, 1); R(c, m.b, 2, y + 2, w - 4, 2);
  }
  for (const x of [0, w - 5]) { R(c, m.o, x, top, 5, H + 4); R(c, m.l, x + 1, top + 1, 2, H + 2); R(c, m.s, x + 3, top + 1, 1, H + 2); for (let y = top + 9; y < top + H; y += 6) R(c, INK, x + 2, y, 1, 2); }
  if (o.tag) { const tw = textW(o.tag) + 8; R(c, INK, (w - tw) >> 1, top - 4, tw, 11); R(c, P.y2, ((w - tw) >> 1) + 1, top - 3, tw - 2, 9); centerText(c, o.tag, 0, w, top - 1, INK); }
});
// A big plan table: sheets hanging over the edge, weights, a lamp on an arm, rolled drawings underneath.
add('grid_plans', 4, 2, 34, (c, w, d, o) => {
  const m = matOf(o.m || 'ash'), s = slab(c, 2, 8, w - 4, d - 20, 24, m, { r: 3, seed: 7 }), r = mulberry32((o.seed || 2) * 23);
  R(c, m.d, 8, s.fy + 1, w - 18, s.fh); for (let k = 0; k < 9; k++) { const x = 14 + k * 11, f = [P.white, P.u4, P.c4][k % 3]; ell(c, x, s.fy + 9, 5, 5, P.s1); ell(c, x, s.fy + 9, 4, 4, f); ell(c, x, s.fy + 9, 2, 2, P.s2); } for (const x of [4, w - 12]) { R(c, m.o, x, s.fy, 8, s.fh + 2); R(c, m.b, x + 1, s.fy, 5, s.fh + 1); R(c, m.l, x + 1, s.fy, 1, s.fh + 1); }
  const sheet = (x, y, ww, h, blue, k) => { A(c, INK, 0.25, x + 2, y + 2, ww, h); const f = blue ? P.u1 : P.white, g = blue ? P.u4 : P.s2; R(c, blue ? P.u0 : P.s3, x, y, ww, h); R(c, f, x, y, ww - 1, h - 1); frame(c, g, x + 3, y + 3, ww - 7, h - 7); for (let j = 0; j < 3; j++) line(c, g, x + 7 + r() * (ww - 18) | 0, y + 6, x + 7 + r() * (ww - 18) | 0, y + h - 8); line(c, k ? P.r3 : P.y2, x + 5, y + (h >> 1), x + ww - 8, y + (h >> 1) - 3); for (let j = 0; j < 5; j++) { const px = x + 8 + j * ((ww - 18) / 5) | 0; R(c, g, px, y + (h >> 1) - 5, 1, 9); R(c, g, px - 2, y + (h >> 1) - 4, 5, 1); } R(c, g, x + ww - 18, y + h - 10, 12, 1); };
  sheet(10, s.ty + 5, 52, 32, 1, 0); sheet(54, s.ty + 9, 50, 34, 0, 1); if (o.kind !== 'bare') sheet(26, s.ty + 21, 34, 24, 0, 0);
  R(c, INK, 50, s.ty + 7, 5, 5); R(c, P.y1, 51, s.ty + 8, 3, 3); R(c, INK, 98, s.ty + 36, 5, 5); R(c, P.y1, 99, s.ty + 37, 3, 3); line(c, P.w4, 66, s.ty + 40, 96, s.ty + 30, 2); line(c, P.r2, 40, s.ty + 40, 49, s.ty + 35); mug(c, 110, s.ty + 26, 'teal');
  line(c, INK, w - 12, s.ty + 5, w - 16, s.ty - 18, 3); line(c, INK, w - 16, s.ty - 18, w - 34, s.ty - 12, 3); line(c, P.s4, w - 11, s.ty + 5, w - 15, s.ty - 17, 1); line(c, P.s4, w - 16, s.ty - 17, w - 34, s.ty - 11, 1); R(c, INK, w - 44, s.ty - 14, 14, 8); R(c, P.r2, w - 43, s.ty - 13, 12, 5); R(c, P.r3, w - 43, s.ty - 13, 12, 1); R(c, P.y3, w - 42, s.ty - 8, 10, 2); ell(c, w - 11, s.ty + 6, 5, 3, INK);
}, { glow: [90, -58, 0.8] });

// ---------------------------------------------------------------- the co-op
// A pot-bellied stove on a stone hearth, its pipe going up through the roof.
add('grid_stove', 2, 1, 70, (c, w, d) => {
  const m = MAT.char; const s = slab(c, 2, d - 26, w - 4, 22, 6, 'steel', { flat: true }); for (let x = 8; x < w - 6; x += 15) R(c, P.s2, x, s.ty + 2, 1, 18); R(c, P.s2, 4, s.ty + 10, w - 8, 1);
  const cx = 32, b = d - 14; ell(c, cx + 3, b - 1, 19, 6, INK);
  for (const x of [18, 41]) { R(c, INK, x, b - 9, 6, 9); R(c, m.h, x + 1, b - 9, 2, 8); }
  R(c, INK, cx - 5, -76, 11, 40); R(c, m.b, cx - 4, -76, 9, 40); R(c, m.h, cx - 3, -76, 2, 40); R(c, m.s, cx + 3, -76, 2, 40); for (const y of [-76, -56]) { R(c, INK, cx - 6, y, 13, 4); R(c, m.h, cx - 5, y + 1, 11, 1); }
  for (let y = 0; y < 48; y++) { const t = y / 48, hw = Math.round(11 + Math.sin(Math.PI * Math.min(1, t * 1.08)) * 9); const yy = b - 8 - 48 + y; R(c, INK, cx - hw - 1, yy, hw * 2 + 3, 1); for (let x = -hw; x <= hw; x++) { const q = x / hw; R(c, q < -0.72 ? m.s : q < -0.35 ? m.h : q < 0.1 ? m.l : q < 0.55 ? m.b : m.s, cx + x, yy); } }
  for (const [y, hw] of [[-56, 13], [-36, 20], [-20, 20], [-8, 14]]) { R(c, INK, cx - hw - 2, b + y, hw * 2 + 5, 4); R(c, P.s2, cx - hw - 1, b + y + 1, hw * 2 + 3, 1); R(c, m.b, cx - hw - 1, b + y + 2, hw * 2 + 3, 1); }
  rr(c, INK, cx - 10, b - 33, 21, 14, 2); R(c, P.r2, cx - 8, b - 31, 17, 10); for (let k = 0; k < 5; k++) { const h = 4 + (k * 5 % 6); R(c, P.y1, cx - 7 + k * 3, b - 21 - h, 3, h); R(c, P.y3, cx - 6 + k * 3, b - 21 - (h >> 1), 1, h >> 1); } for (let k = 0; k < 3; k++) R(c, INK, cx - 4 + k * 5, b - 31, 1, 10); R(c, P.y1, cx + 12, b - 27, 3, 2);
  R(c, INK, cx - 14, b - 66, 14, 9); R(c, P.r2, cx - 13, b - 65, 12, 7); R(c, P.r3, cx - 12, b - 65, 3, 6); R(c, INK, cx - 17, b - 64, 4, 2); ell(c, cx - 7, b - 68, 5, 4, (dx, dy, q) => (q > 0.7 && dy < 0.2 ? INK : null));       // kettle
  const lg = (x, y) => { ell(c, x, y, 4, 4, P.w0); ell(c, x, y, 3, 3, P.w4); ell(c, x, y, 1.4, 1.4, P.w3); }; lg(56, d - 13); lg(56, d - 20); lg(59, d - 26); lg(52, d - 27); lg(52, d - 7); lg(60, d - 7);
}, { glow: [32, -34, 1.4], solid: [0.1, 0.25, 1.85, 0.68] });
// The phone bench, from the workers' side: too many phones for the desk they're on.
add('grid_phones', 4, 1, 30, (c, w, d, o) => {
  const m = matOf(o.m || 'honey'), s = slab(c, 0, 0, w, 26, 22, m, { seed: o.seed || 2 }), n = o.n || 5; R(c, INK, 18, s.fy, w - 36, s.fh + 1); R(c, m.d, 62, s.fy, 6, s.fh + 1); panel(c, 3, s.fy + 1, 14, s.fh - 1, m, { knob: P.y2 }); panel(c, w - 17, s.fy + 1, 14, s.fh - 1, m, { knob: P.y2 });
  R(c, m.o, 0, s.ty - 15, w, 17); R(c, m.b, 1, s.ty - 14, w - 2, 15); R(c, m.h, 1, s.ty - 14, w - 2, 1); for (let k = 0; k < 8; k++) { R(c, m.d, 4 + k * 15.4, s.ty - 11, 13, 9); if (k % 3 !== 1) { const f = [P.white, P.y3, P.k1, P.u4][k % 4]; R(c, f, 6 + k * 15.4, s.ty - 9, 9, 6); R(c, P.s2, 7 + k * 15.4, s.ty - 7, 6, 1); } }
  for (let k = 0; k < n; k++) phone(c, 5 + k * ((w - 28) / (n - 1)) | 0, s.ty + 4 + (k & 1) * 6, ['char', 'red', 'cream', 'teal', 'char', 'gold'][(k + (o.seed || 0)) % 6], (k * 2 + (o.seed || 0)) % 4);
  paper(c, 28, s.ty + 12, 9, 11, { fill: P.y3 }); paper(c, 78, s.ty + 13, 9, 11); 
  for (let k = 0; k < 3; k++) for (let j = 0; j < 8; j++) R(c, j & 1 ? INK : P.s1, 24 + k * 38 + (j & 1), s.fy - 1 + j, 2, 1);
}, { seat: 'front' });
// A control desk from the operator's side: screens, a sloped panel of keys and lamps. lit: accent colour.
add('grid_console', 4, 1, 40, (c, w, d, o) => {
  const m = matOf(o.m || 'steel'), a = matOf(o.lit || 'teal'), H = 24, ty = -H; shadow(c, 0, 28, w, 6);
  rr(c, m.o, 0, ty, w, 54, 3); rr(c, m.b, 1, ty + 1, w - 2, 9, 2); R(c, m.h, 3, ty + 1, w - 6, 1);
  for (let y = 0; y < 15; y++) R(c, mix(m.l, m.b, y / 15), 1, ty + 10 + y, w - 2, 1); R(c, m.h, 1, ty + 10, w - 2, 1); R(c, m.o, 1, ty + 25, w - 2, 1); R(c, a.b, 1, ty + 26, w - 2, 1);
  R(c, m.s, 1, ty + 27, w - 2, 25); for (let k = 0; k < 4; k++) { const x = 3 + k * 31; if (k === 1 || k === 2) { R(c, INK, x, ty + 28, 30, 24); } else panel(c, x, ty + 28, 28, 22, m, { knob: a.l }); }
  const r = mulberry32((o.seed || 3) * 11); for (let q = 0; q < 3; q++) for (let x = 5; x < w - 8; x += 5) { if (x > 46 && x < 78) continue; const k = r(); R(c, m.d, x, ty + 12 + q * 4, 4, 3); R(c, k < 0.1 ? P.r3 : k < 0.25 ? P.y2 : k < 0.5 ? a.l : k < 0.7 ? P.s5 : m.b, x, ty + 12 + q * 4, 3, 2); }
  keyboard(c, 50, ty + 14, 18);
  const n = o.n || 3; for (let k = 0; k < n; k++) { const ww = 32, x = (w / n) * k + (w / n - ww) / 2 | 0; monitor(c, x, ty - 16, { w: ww, h: 20, art: (o.art || ['map', 'table', 'chart'])[k % 3], seed: (o.seed || 1) * 3 + k }); }
  if (o.mug !== 0) mug(c, w - 14, ty + 4, 'gold');
}, { seat: 'front' });
// Folding chairs in a row. dir: 'up' (their backs to you) or 'down'.
add('grid_chairs', 4, 1, 14, (c, w, d, o) => {
  const m = matOf(o.m || 'steel'), n = Math.round(w / 32), up = (o.dir || 'up') === 'up'; for (let k = 0; k < n; k++) { const x = k * 32 + 5, ww = 22; shadow(c, x + 2, d - 8, ww - 4, 6);
    for (const q of [2, ww - 5]) { line(c, INK, x + q, d - 20, x + q + (q < 9 ? -1 : 1), d - 6, 3); R(c, P.s3, x + q + 1, d - 18, 1, 11); }
    const seat = () => { rr(c, m.o, x, d - 25, ww, 10, 2); rr(c, m.l, x + 1, d - 24, ww - 2, 6, 2); R(c, m.h, x + 2, d - 24, ww - 4, 1); R(c, m.s, x + 1, d - 18, ww - 2, 2); }, back = y => { R(c, INK, x, y, 3, 22); R(c, INK, x + ww - 3, y, 3, 22); R(c, P.s4, x + 1, y + 1, 1, 20); rr(c, m.o, x, y, ww, 12, 2); rr(c, m.b, x + 1, y + 1, ww - 2, 10, 2); R(c, m.h, x + 2, y + 1, ww - 4, 1); R(c, m.s, x + 3, y + 8, ww - 6, 1); };
    if (up) { seat(); back(d - 37); } else { back(d - 43); seat(); } if (o.bills && k % 2 === 0) { paper(c, x + 7, d - 24, 9, 7, { head: P.r2 }); } }
}, { stretch: true, solid: [0, 0.4, 4, 0.45] });
// A standby generator in its housing: louvres, a panel with gauges, the exhaust stack.
add('grid_gen', 4, 2, 46, (c, w, d, o) => {
  const m = matOf(o.m || 'green'); R(c, INK, 2, d - 14, w - 4, 11); R(c, P.s1, 3, d - 13, w - 6, 6); hazard(c, 6, d - 12, w - 12, 4);
  const s = slab(c, 4, 18, w - 8, 34, 38, m, { flat: true, r: 4, shadow: false });
  R(c, m.d, 14, s.ty + 6, 42, 20); for (let y = 0; y < 18; y += 3) { R(c, m.h, 15, s.ty + 7 + y, 40, 1); R(c, INK, 15, s.ty + 8 + y, 40, 1); }
  ell(c, 78, s.ty + 14, 9, 6, INK); ell(c, 78, s.ty + 13, 7, 4.5, P.s3); R(c, INK, 73, -56, 11, 48); R(c, P.s2, 74, -55, 9, 47); R(c, P.s4, 75, -55, 2, 47); R(c, P.s1, 81, -55, 2, 47); R(c, INK, 70, -58, 17, 5); R(c, P.s3, 71, -57, 15, 2); R(c, P.r2, 74, -34, 9, 3);
  ell(c, 104, s.ty + 14, 5, 4, INK); ell(c, 104, s.ty + 13, 4, 3, P.r2); 
  for (let y = s.fy + 3; y < s.fy + s.fh - 3; y += 4) { R(c, m.h, 12, y, 46, 1); R(c, INK, 12, y + 1, 46, 2); } frame(c, m.o, 11, s.fy + 2, 48, s.fh - 4);
  R(c, INK, 66, s.fy + 2, 46, s.fh - 4); R(c, P.s3, 67, s.fy + 3, 44, s.fh - 6); R(c, P.s5, 67, s.fy + 3, 44, 1); for (let k = 0; k < 2; k++) { ell(c, 76 + k * 15, s.fy + 11, 6, 6, INK); ell(c, 76 + k * 15, s.fy + 11, 5, 5, P.white); line(c, P.r2, 76 + k * 15, s.fy + 11, 76 + k * 15 + 3 - k * 5, s.fy + 8); } for (let k = 0; k < 3; k++) { R(c, INK, 102, s.fy + 5 + k * 6, 5, 5); R(c, [P.g3, P.y2, P.r3][k], 103, s.fy + 6 + k * 6, 3, 3); } R(c, P.s1, 70, s.fy + 20, 26, 2);
});

// ---------------------------------------------------------------- the cable company
// A cubicle from its worker's side: tall fabric panels, a desk, a screen, a headset. m: the fabric.
add('grid_cube', 3, 1, 44, (c, w, d, o) => {
  const f = matOf(o.m || 'coral'), k0 = o.seed || 1, pan = (x, y, ww, h) => { R(c, P.s1, x, y, ww, h); R(c, P.s5, x + 1, y + 1, ww - 2, 3); R(c, P.s3, x + 1, y + 4, ww - 2, 1); R(c, f.b, x + 1, y + 5, ww - 2, h - 6); R(c, f.l, x + 1, y + 5, ww - 2, 1); };
  shadow(c, 0, d - 6, w, 6); pan(0, -46, w, 50); for (let y = -38; y < -4; y += 2) for (let x = 2 + (y & 2); x < w - 2; x += 5) R(c, mix(f.b, f.s, 0.35), x, y, 2, 1); R(c, P.s2, 48, -41, 1, 38);
  paper(c, 8, -37, 9, 11, { head: P.r2 }); R(c, P.y3, 19, -36, 7, 7); R(c, P.s2, 20, -34, 5, 1); if (k0 % 2) { R(c, INK, 70, -38, 15, 11); R(c, P.u3, 71, -37, 13, 9); ell(c, 77, -32, 3, 3, P.k1); R(c, P.g2, 71, -30, 13, 2); } else { paper(c, 72, -38, 8, 9, { fill: P.k1 }); paper(c, 82, -35, 8, 9, { fill: P.u4 }); }
  const s = slab(c, 3, 0, w - 6, 24, 21, o.top || 'cream', { seed: k0 + 3, shadow: false }); R(c, INK, 20, s.fy, w - 40, s.fh + 1); panel(c, 6, s.fy + 1, 14, s.fh - 1, 'cream', { knob: P.s1 }); panel(c, w - 20, s.fy + 1, 14, s.fh - 1, 'cream', { knob: P.s1 });
  monitor(c, 34, s.ty - 13, { w: 28, h: 18, art: ['doc', 'table', 'mail'][k0 % 3], seed: k0 }); keyboard(c, 36, s.ty + 12); phone(c, 9, s.ty + 7, 'char', k0 % 4); headset(c, 74, s.ty + 6); if (k0 % 3 === 0) potted(c, 67, s.ty - 9, 'mint'); else mug(c, 68, s.ty + 2, ['gold', 'teal', 'red'][k0 % 3]);
  for (const x of [0, w - 6]) { R(c, P.s1, x, -46, 6, d + 40); R(c, P.s5, x + 1, -45, 4, d + 12); R(c, P.s3, x + 4, -45, 1, d + 12); R(c, f.b, x + 1, d - 32, 4, 25); R(c, f.l, x + 1, d - 32, 1, 25); }
}, { seat: 'front' });
// The bill printer: a roll of paper going in on the left, folded bills coming out on the right.
add('grid_press', 6, 2, 34, (c, w, d, o) => {
  const m = matOf(o.m || 'sky'); shadow(c, 4, d - 9, w - 10, 9); c.translate(0, 9);
  // body
  const s = slab(c, 46, 10, 98, 36, 34, 'white', { flat: true, r: 4 }); R(c, m.b, 47, s.fy + 1, 96, 7); R(c, m.h, 47, s.fy + 1, 96, 1);
  for (let k = 0; k < 3; k++) panel(c, 51 + k * 30, s.fy + 11, 28, s.fh - 12, 'white', { knob: P.s1 });
  R(c, INK, 54, s.ty + 6, 50, 22); R(c, P.s0, 55, s.ty + 7, 48, 20); for (let k = 0; k < 4; k++) { R(c, P.s3, 58 + k * 11, s.ty + 8, 7, 18); R(c, P.s5, 59 + k * 11, s.ty + 8, 2, 18); } R(c, P.white, 55, s.ty + 14, 48, 9); for (let k = 0; k < 6; k++) R(c, k & 1 ? P.s2 : P.r3, 58 + k * 7, s.ty + 17, 4, 1); A(c, P.u4, 0.28, 55, s.ty + 7, 48, 20); line(c, P.white, 60, s.ty + 25, 72, s.ty + 8, 2);
  R(c, INK, 112, s.ty + 7, 24, 16); R(c, P.u0, 113, s.ty + 8, 22, 14); screenArt(c, 114, s.ty + 9, 20, 12, 'bars', 4); R(c, P.g3, 114, s.ty + 26, 4, 3); R(c, P.y2, 121, s.ty + 26, 4, 3); R(c, P.r3, 128, s.ty + 26, 6, 4);
  // the roll and its web
  R(c, INK, 6, d - 28, 42, 15); R(c, P.s2, 7, d - 27, 40, 11); R(c, P.s4, 7, d - 27, 40, 1); 
  for (let k = 11; k >= 0; k--) ell(c, 23 + k, 24, 21, 23, k === 11 ? P.s1 : k === 0 ? P.s1 : P.s4); ell(c, 23, 24, 20, 22, (dx, dy, q) => (q < 0.22 ? INK : q < 0.34 ? P.w3 : (q * 11 | 0) % 2 ? P.white : P.s5));
  for (let x = 0; x < 24; x++) { const y = 2 - Math.round(Math.sin(x / 24 * Math.PI) * 6) - x * 0.35 | 0; R(c, P.white, 28 + x, y, 1, 10); R(c, P.s3, 28 + x, y + 10, 1, 1); if (x % 6 === 0) R(c, P.r3, 28 + x, y + 5, 3, 1); }
  // out tray: a stepped belt of bills into tubs
  const q = slab(c, 142, 18, 46, 28, 20, 'steel', { flat: true }); R(c, P.s0, 146, q.ty + 4, 38, 18); for (let k = 0; k < 5; k++) { envelope(c, 147 + k * 6, q.ty + 6 + (k & 1), 14, 9, k % 2 ? P.c4 : P.white); } for (const x of [147, 167]) { R(c, INK, x, q.fy + 1, 17, 12); R(c, m.b, x + 1, q.fy + 2, 15, 10); R(c, m.h, x + 1, q.fy + 2, 15, 1); for (let k = 0; k < 6; k++) R(c, k & 1 ? P.white : P.s4, x + 2 + k * 2, q.fy - 1, 2, 5); }
});
// Where envelopes get stuffed: tubs of mail, a folding machine, a stack waiting. m: the tubs.
add('grid_mail', 3, 1, 22, (c, w, d, o) => {
  const m = matOf(o.m || 'sky'), s = slab(c, 0, d - 30, w, 26, 22, o.wood || 'cream', { seed: 3 }); R(c, INK, 6, s.fy + 1, w - 12, s.fh); for (const x of [2, w - 8]) { R(c, matOf(o.wood || 'cream').b, x, s.fy, 5, s.fh + 1); }
  const tub = (x, y, n) => { A(c, INK, 0.3, x + 2, y + 3, 26, 14); R(c, INK, x, y, 26, 15); R(c, P.s1, x + 1, y + 1, 24, 7); for (let k = 0; k < n; k++) { R(c, k % 3 === 1 ? P.c4 : P.white, x + 2 + k * 3, y - 3 + (k & 1), 2, 11); R(c, P.s3, x + 4 + k * 3, y - 2 + (k & 1), 1, 10); } R(c, m.b, x + 1, y + 7, 24, 7); R(c, m.h, x + 1, y + 7, 24, 1); R(c, INK, x + 9, y + 9, 8, 2); };
  tub(4, s.ty + 5, 7); tub(33, s.ty + 7, 6); R(c, INK, 5, s.fy + 5, 26, 12); R(c, m.s, 6, s.fy + 6, 24, 10); R(c, m.l, 6, s.fy + 6, 24, 1); for (let k = 0; k < 5; k++) envelope(c, 64 + (k & 1), s.ty + 12 - k * 2, 14, 9); R(c, P.y1, 63, s.ty + 14, 17, 2); envelope(c, 82, s.ty + 4, 12, 8, P.c4); envelope(c, 80, s.ty + 14, 12, 8, P.k1);
});
add('grid_vend', 2, 1, 70, (c, w, d, o) => {
  const m = matOf(o.m || 'red'); const s = slab(c, 6, d - 26, w - 12, 22, 78, m, { flat: true, r: 3 }); R(c, INK, 10, s.fy + 1, 32, 50); R(c, P.s0, 11, s.fy + 2, 30, 48);
  const cols = [P.y2, P.r3, P.u3, P.g3, P.k0, P.t2, P.y1, P.c4]; for (let j = 0; j < 5; j++) { R(c, P.s2, 11, s.fy + 11 + j * 9, 30, 1); for (let k = 0; k < 5; k++) { const f = cols[(j * 3 + k * (o.seed || 1)) % 8]; if (o.kind === 'cans') { R(c, f, 13 + k * 6, s.fy + 4 + j * 9, 4, 7); R(c, P.white, 13 + k * 6, s.fy + 4 + j * 9, 1, 7); R(c, P.s4, 13 + k * 6, s.fy + 4 + j * 9, 4, 1); } else { R(c, f, 12 + k * 6, s.fy + 5 + j * 9, 5, 6); R(c, mix(f, P.white, 0.5), 13 + k * 6, s.fy + 6 + j * 9, 3, 2); } } } A(c, P.white, 0.22, 13, s.fy + 2, 4, 48); A(c, P.u4, 0.14, 11, s.fy + 2, 30, 48);
  R(c, INK, 44, s.fy + 3, 11, 26); R(c, P.s3, 45, s.fy + 4, 9, 24); R(c, P.t3, 46, s.fy + 6, 7, 4); for (let k = 0; k < 6; k++) R(c, INK, 46 + (k % 3) * 3, s.fy + 13 + (k / 3 | 0) * 3, 2, 2); R(c, INK, 48, s.fy + 21, 4, 2); R(c, INK, 10, s.fy + 54, 32, 9); R(c, P.s1, 11, s.fy + 55, 30, 3); R(c, m.h, 44, s.fy + 34, 11, 1); R(c, m.d, 44, s.fy + 40, 11, 1);
}, { glow: [28, -40, 0.9], solid: [0.15, 0.3, 1.7, 0.65] });

// ---------------------------------------------------------------- racks, glass and the control room
// A run of racks. kind: 'head' (open, patch leads everywhere) or 'cold' (shut doors, blue light down the edges).
add('grid_rack', 3, 1, 70, (c, w, d, o) => {
  const m = matOf(o.m || 'char'), head = (o.kind || 'head') === 'head', s = slab(c, 0, d - 26, w, 22, 78, m, { flat: true }), r = mulberry32((o.seed || 2) * 29), n = Math.round(w / 32);
  for (let y = 4; y < 18; y += 3) R(c, m.d, 6, s.ty + y, w - 14, 1);
  for (let k = 0; k < n; k++) {
    const x = 2 + k * 32; R(c, INK, x, s.fy, 28, s.fh + 1); R(c, m.h, x + 28, s.fy, 1, s.fh);
    if (head) {
      for (let y = s.fy + 2; y < s.fy + s.fh - 5; y += 8) { const t = r(); if (t < 0.55) { R(c, t < 0.25 ? P.s2 : P.s1, x + 2, y, 24, 6); R(c, t < 0.25 ? P.s4 : P.s3, x + 2, y, 24, 1); for (let j = 0; j < 6; j++) R(c, INK, x + 5 + j * 3, y + 3, 2, 2); R(c, P.g3, x + 23, y + 2, 2, 1); } else { R(c, P.s0, x + 2, y, 24, 6); for (let j = 0; j < 5; j++) R(c, [P.g3, P.y2, P.t3, P.r3][r() * 4 | 0], x + 4 + j * 4, y + 2, 2, 2); } }
      for (let j = 0; j < 7; j++) { const col = [P.y2, P.r3, P.u3, P.k0, P.y1, P.t2, P.white][(j + k * 3) % 7], x0 = x + 4 + (r() * 18 | 0), y0 = s.fy + 4 + (r() * 24 | 0), x1 = x + 3 + (r() * 20 | 0), L = 14 + r() * 26; for (let i = 0; i <= 18; i++) { const t = i / 18; R(c, col, x0 + (x1 - x0) * t, y0 + L * t + Math.sin(t * Math.PI) * 5, 1, 2); } }
    } else {
      R(c, P.ink2, x + 1, s.fy + 1, 26, s.fh - 1); for (let y = s.fy + 3; y < s.fy + s.fh - 2; y += 4) for (let q = x + 5 + (y >> 2 & 1) * 2; q < x + 24; q += 4) R(c, P.s0, q, y, 2, 2); for (let j = 0; j < 9; j++) R(c, [P.t3, P.g3, P.u3, P.t3, P.y2][r() * 5 | 0], x + 5 + (r() * 17 | 0), s.fy + 4 + (r() * (s.fh - 10) | 0), 2, 1); const g = matOf(o.lit || 'sky'); R(c, g.b, x + 1, s.fy + 1, 2, s.fh - 1); R(c, g.h, x + 1, s.fy + 1, 1, s.fh - 1); R(c, P.s3, x + 24, s.fy + 26, 2, 10); R(c, g.l, x + 6, s.fy + 1, 14, 2);
    }
  }
  if (head) { R(c, P.y1, 4, s.ty - 6, w - 8, 6); R(c, P.y3, 4, s.ty - 6, w - 8, 1); for (let x = 6; x < w - 8; x += 5) R(c, [P.r3, P.u3, P.t2, P.k0][(x / 5 | 0) % 4], x, s.ty - 3, 4, 2); frame(c, INK, 3, s.ty - 7, w - 6, 8); }
}, { stretch: true, blink: true });
// A glass wall standing on the floor, seen through. m: its frame.
add('grid_glass', 4, 1, 46, (c, w, d, o) => {
  const m = matOf(o.m || 'steel'), y0 = d - 70, h = 62, n = Math.max(1, Math.round(w / 64)); A(c, INK, 0.25, 0, d - 8, w, 5);
  A(c, P.u4, o.dark ? 0.12 : 0.2, 2, y0 + 4, w - 4, h - 8); for (let k = 0; k < n; k++) { const x = 8 + k * (w / n); for (let i = 0; i < h - 14; i++) { A(c, P.white, 0.26, x + 28 - (i * 0.45 | 0), y0 + 6 + i, 5, 1); A(c, P.white, 0.16, x + 38 - (i * 0.45 | 0), y0 + 6 + i, 2, 1); } }
  R(c, m.o, 0, y0, w, 5); R(c, m.h, 0, y0 + 1, w, 1); R(c, m.b, 0, y0 + 2, w, 2); R(c, m.o, 0, y0 + h - 6, w, 9); R(c, m.l, 0, y0 + h - 5, w, 2); R(c, m.s, 0, y0 + h - 3, w, 4);
  A(c, P.white, 0.55, 3, y0 + 30, w - 6, 1); A(c, P.white, 0.35, 3, y0 + 33, w - 6, 2);
  for (let k = 0; k <= n; k++) { const x = Math.min(w - 4, k * (w / n) - (k ? 2 : 0)); R(c, m.o, x, y0, 4, h + 2); R(c, m.l, x + 1, y0 + 1, 1, h); R(c, m.b, x + 2, y0 + 1, 1, h); }
}, { stretch: true, solid: [0, 0.55, 4, 0.35], front: true });
// One row of the control room: a long curved desk, ends swinging toward you. Its people sit inside the curve.
add('grid_arc', 10, 1, 44, (c, w, d, o) => {
  const m = matOf(o.m || 'char'), a = matOf(o.lit || 'sky'), sag = o.sag ?? 16, H = 22, yo = x => Math.round(sag * ((x - w / 2) / (w / 2)) ** 2);
  for (let x = 0; x < w; x++) { const y = yo(x); A(c, INK, 0.3, x + 3, y + 22, 1, 7); }
  for (let x = 0; x < w; x++) {
    const y = yo(x) - H, e = x === 0 || x === w - 1; R(c, m.o, x, y, 1, 47); if (e) continue;
    R(c, m.h, x, y + 1, 1, 1); R(c, m.l, x, y + 2, 1, 6); R(c, m.b, x, y + 8, 1, 14); R(c, m.h, x, y + 21, 1, 1); R(c, a.b, x, y + 22, 1, 2); R(c, a.h, x, y + 22, 1, 1);
    const q = x % 40; R(c, q === 0 ? INK : q === 1 ? m.b : m.s, x, y + 25, 1, 20); if (q > 7 && q < 34) R(c, mix(a.d, INK, 0.45), x, y + 27, 1, 14); A(c, a.h, 0.16, x, y + 24, 1, 5);
  }
  const n = o.n || Math.round(w / 40), sp = (w - 12) / n, arts = o.art || ['map', 'table', 'chart', 'code', 'bars', 'table'];
  for (let k = 0; k < n; k++) { const x = 6 + k * sp + (sp - 32) / 2 | 0, y = yo(x + 16) - H; monitor(c, x, y - 15, { w: 32, h: 18, art: arts[(k + (o.seed || 0)) % arts.length], seed: k * 3 + (o.seed || 1) }); if (k % 2 === 0) keyboard(c, x + 6, y + 12); else { paper(c, x + 2, y + 10, 9, 9, { fill: P.c4 }); mug(c, x + 20, y + 10, ['red', 'gold', 'teal'][k % 3]); } if (k % 3 === 1) headset(c, x + 30, y + 7); }
}, { stretch: true, solid: [0, 0.15, 10, 0.95], seat: 'front' });
// Two bunks for the night shift, a curtain half drawn, a ladder. m: blankets.
add('grid_bunk', 3, 1, 62, (c, w, d, o) => {
  const m = matOf(o.wood || 'iron'), b = matOf(o.m || 'navy'), bed = (y, k) => { R(c, m.o, 2, y - 2, w - 4, 20); R(c, P.s5, 4, y, w - 8, 11); R(c, P.white, 4, y, w - 8, 1); rr(c, P.s2, 6, y - 3, 20, 11, 3); rr(c, P.white, 7, y - 2, 18, 9, 3); R(c, b.b, 32, y - 1, w - 37, 13); R(c, b.l, 32, y - 1, w - 37, 2); R(c, b.h, 32, y - 1, 5, 13); for (let x = 44; x < w - 8; x += 9) line(c, b.s, x, y + 3, x + 3, y + 10); R(c, m.b, 3, y + 12, w - 6, 5); R(c, m.h, 3, y + 12, w - 6, 1); if (k) { rr(c, b.o, 58, y - 6, 24, 8, 3); rr(c, b.l, 59, y - 5, 22, 6, 3); } };
  shadow(c, 2, d - 8, w - 4, 8); R(c, m.d, 3, -52, w - 6, 74); for (let x = 10; x < w - 6; x += 12) R(c, m.s, x, -50, 1, 70);
  bed(-34, 0); bed(6, 1); R(c, P.y3, 8, -12, 6, 3); A(c, P.y3, 0.2, 5, -9, 14, 9);
  const cur = matOf(o.curtain || 'teal'); R(c, INK, 3, -53, w - 6, 3); for (let x = 0; x < 25; x++) R(c, [cur.l, cur.b, cur.b, cur.s, cur.d][x % 5], w - 31 + x, -50, 1, 39); R(c, cur.o, w - 32, -50, 1, 39); R(c, cur.o, w - 32, -11, 26, 1);
  for (const x of [0, w - 5]) { R(c, m.o, x, -58, 5, d + 54); R(c, m.l, x + 1, -57, 2, d + 52); R(c, m.h, x, -59, 5, 2); }
  for (const x of [38, 50]) { R(c, INK, x, -36, 3, d + 32); R(c, P.s4, x + 1, -36, 1, d + 31); } for (let y = -30; y < d - 6; y += 9) { R(c, INK, 40, y, 11, 3); R(c, P.s4, 40, y, 11, 1); }
});
// Paint on the floor. kind: 'bay' a parking box, 'step' the lit edge between two levels of a tiered room.
add('grid_marks', 6, 3, 0, (c, w, d, o) => {
  if (o.kind === 'step') { const a = matOf(o.m || 'sky'); A(c, INK, 0.5, 0, 0, w, 14); R(c, INK, 0, 14, w, 2); R(c, a.b, 0, 11, w, 2); R(c, a.h, 0, 11, w, 1); for (let k = 0; k < 9; k++) A(c, a.b, 0.17 - k * 0.018, 0, 16 + k, w, 1); for (let x = 16; x < w - 8; x += 64) { R(c, P.y3, x, 5, 8, 2); } return; }
  const f = matOf(o.m || 'gold'), wear = (x, y) => hash2(x >> 2, y >> 1) % 9 > 0, bar = (x, y, ww, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < ww; i += 4) if (wear(x + i, y + j)) R(c, j ? f.l : f.h, x + i, y + j, Math.min(4, ww - i), 1); };
  bar(0, 0, w, 4); bar(0, 0, 4, d); bar(w - 4, 0, 4, d); if (o.closed) bar(0, d - 4, w, 4); if (o.text) { const tw = textW(o.text, 2); text(c, o.text, (w - tw) / 2 | 0, d - 24, f.l, 2); }
}, { solid: false, flat: true, stretch: true });

// ---------------------------------------------------------------- on the walls
// The video wall: nine panels showing one network. Nothing on it is a number.
mount('grid_wall', 480, 58, 3, (c, o) => {
  const w = 480, h = 58; A(c, INK, 0.4, 4, 5, w, h); R(c, INK, 0, 0, w, h); R(c, P.s1, 1, 1, w - 2, 1); R(c, P.u0, 3, 3, w - 6, h - 6); const r = mulberry32(o.seed || 5);
  // the middle: a coast, sites, links between them
  for (let x = 118; x < 362; x++) { const e = 40 + Math.sin(x * 0.045) * 6 + Math.sin(x * 0.13) * 3 | 0; for (let y = 4; y < e; y++) R(c, (x + y) % 5 === 0 || y % 6 === 0 ? P.u1 : mix(P.u0, P.t0, 0.6), x, y); R(c, P.t2, x, e, 1, 1); R(c, P.u1, x, e + 3, 1, 1); }
  const pts = Array.from({ length: 26 }, () => [126 + r() * 226 | 0, 8 + r() * 28 | 0]); pts.sort((a, b) => a[0] - b[0]); for (let k = 1; k < pts.length; k++) line(c, mix(P.t1, P.u2, 0.4), ...pts[k - 1], ...pts[Math.min(pts.length - 1, k + (k % 3))]);
  pts.forEach(([x, y], k) => { const col = k % 7 === 3 ? P.r3 : k % 5 === 1 ? P.y2 : P.t3; if (k % 4 === 0) ell(c, x + 1, y + 1, 6, 5, (dx, dy, q) => (q > 0.75 ? mix(col, P.u0, 0.45) : null)); R(c, INK, x - 1, y - 1, 5, 5); R(c, col, x, y, 3, 3); R(c, P.white, x, y, 1, 1); });
  // the wings
  screenArt(c, 7, 7, 50, 20, 'chart', 7); screenArt(c, 7, 32, 50, 20, 'table', 8); screenArt(c, 62, 7, 50, 20, 'table', 3); screenArt(c, 62, 32, 50, 20, 'bars', 5);
  screenArt(c, 368, 7, 50, 20, 'bars', 9); screenArt(c, 368, 32, 50, 20, 'chart', 11); screenArt(c, 423, 7, 50, 45, 'table', 12);
  text(c, 'NETWORK', 124, 46, P.u4); for (let k = 0; k < 5; k++) { R(c, [P.t3, P.y2, P.r3, P.t3, P.u3][k], 170 + k * 38, 47, 4, 4); R(c, P.u2, 177 + k * 38, 48, 22, 1); R(c, P.u2, 177 + k * 38, 50, 14, 1); }
  for (const x of [59, 115, 197, 279, 363, 420]) R(c, INK, x, 3, 2, h - 6); R(c, INK, 3, 28, 112, 2); R(c, INK, 365, 28, 56, 2);
  for (let k = 0; k < 6; k++) A(c, P.white, 0.05, 130 + k * 82, 3, 24, h - 6); R(c, P.t2, 0, h, w, 1);
}, { glow: true });
// A wall map. kind: 'plat' (paper, pole by pole) or 'feeder' (a dark board with coloured lines and lamps).
mount('grid_map', 160, 54, 5, (c, o) => {
  const w = 160, h = 54, dark = o.kind === 'feeder', r = mulberry32((o.seed || 2) * 61); board(c, 0, 0, w, h, o.m || (dark ? 'iron' : 'walnut'), dark ? P.ink2 : P.c4, { b: 2 });
  if (dark) {
    for (let x = 12; x < w - 6; x += 12) for (let y = 9; y < h - 5; y += 10) R(c, P.s0, x, y, 1, 1);
    const cols = [P.y2, P.t3, P.k0, P.u3, P.r3, P.g3]; for (const [sx, sy] of [[34, 27], [92, 18], [128, 36]]) { for (let k = 0; k < 4; k++) { let x = sx, y = sy; const col = cols[(k + sx) % 6]; const dx = k & 1 ? 1 : -1, dy = k < 2 ? 1 : -1; for (let j = 0; j < 3; j++) { const nx = Math.max(7, Math.min(w - 9, x + dx * (6 + r() * 15 | 0))), ny = Math.max(7, Math.min(h - 8, y + dy * (2 + r() * 10 | 0))); line(c, col, x, y, nx, y, 1); line(c, col, nx, y, nx, ny, 1); x = nx; y = ny; R(c, INK, x - 1, y - 1, 4, 4); R(c, mix(col, P.white, 0.5), x, y, 2, 2); } } R(c, INK, sx - 5, sy - 4, 11, 9); R(c, P.s4, sx - 4, sy - 3, 9, 7); R(c, P.white, sx - 4, sy - 3, 9, 1); R(c, P.r2, sx - 1, sy - 1, 3, 3); }
    if (o.text) { const tw = textW(o.text) + 6; R(c, P.s4, 5, 4, tw, 9); text(c, o.text, 8, 6, INK); } return;
  }
  for (let k = 0; k < 9; k++) ell(c, 14 + r() * 132, 10 + r() * 34, 9 + r() * 14, 5 + r() * 6, k % 3 ? mix(P.g4, P.c4, 0.35) : mix(P.g3, P.c4, 0.35)); for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x += (y % 13 === 3 ? 1 : 20)) R(c, mix(P.c1, P.c4, 0.4), x, y);
  let ry = 32; for (let x = 4; x < w - 4; x++) { ry += (r() - 0.5) * 1.6; R(c, P.u3, x, ry | 0, 1, 3); R(c, P.u4, x, ry | 0, 1, 1); }
  for (let k = 0; k < 4; k++) { let x = 5 + k * 6, y = 8 + k * 11; const ys = (r() - 0.5) * 0.35; while (x < w - 8) { R(c, P.w1, x, y | 0, 2, 2); const nx = x + 7 + (r() * 3 | 0), ny = Math.max(6, Math.min(h - 8, y + ys * 9)); line(c, P.r2, x + 2, y | 0, nx, ny | 0); x = nx; y = ny; } }
  for (let k = 0; k < 8; k++) { const x = 10 + r() * 138 | 0, y = 7 + r() * 34 | 0; R(c, INK, x + 1, y + 3, 1, 4); R(c, INK, x - 1, y - 1, 5, 5); R(c, [P.u2, P.y2, P.g2][k % 3], x, y, 3, 3); } R(c, P.white, 132, 40, 22, 9); frame(c, P.s1, 132, 40, 22, 9); R(c, P.s1, 135, 43, 14, 1); R(c, P.s1, 135, 45, 9, 1);
});
// A roller door in a depot wall, its wicket window row and the painted posts either side.
mount('grid_roller', 128, 60, 4, (c, o) => {
  const m = matOf(o.m || 'steel'), w = 128, h = 60; R(c, INK, 0, 0, w, h); R(c, P.s1, 1, 1, w - 2, 9); R(c, P.s3, 1, 1, w - 2, 1); R(c, P.s0, 1, 8, w - 2, 1); 
  for (let y = 10; y < h; y++) { const k = (y - 10) % 7; R(c, k === 0 ? m.h : k < 3 ? m.l : k < 5 ? m.b : k === 5 ? m.s : m.d, 9, y, w - 18, 1); }
  for (let k = 0; k < 4; k++) { R(c, INK, 18 + k * 24, 18, 18, 9); R(c, P.u3, 19 + k * 24, 19, 16, 7); R(c, P.u4, 19 + k * 24, 19, 16, 2); line(c, P.white, 22 + k * 24, 25, 27 + k * 24, 19); }
  hazard(c, 1, 10, 7, h - 10); hazard(c, w - 8, 10, 7, h - 10); R(c, INK, 8, 10, 1, h - 10); R(c, INK, w - 9, 10, 1, h - 10); R(c, INK, 9, h - 4, w - 18, 3); R(c, P.y2, 9, h - 4, w - 18, 1); R(c, INK, 58, 48, 12, 4); R(c, P.s5, 59, 48, 10, 2);
  if (o.text) { const tw = textW(o.text, 1) + 10; R(c, INK, (w - tw) >> 1, -1, tw, 12); R(c, P.y2, ((w - tw) >> 1) + 1, 0, tw - 2, 10); centerText(c, o.text, 0, w, 3, INK); }
});
// What hangs by the door. kind: 'harness' (climbing gear, hard hats) or 'rain' (yellow slickers).
mount('grid_hang', 92, 56, 6, (c, o) => {
  const rain = o.kind === 'rain'; R(c, P.w0, 0, 12, 92, 6); R(c, P.w3, 1, 13, 90, 3); R(c, P.w4, 1, 13, 90, 1);
  for (let k = 0; k < 5; k++) { const x = 2 + k * 18; R(c, INK, x + 7, 16, 2, 4);
    if (rain) { const m = matOf(k === 3 ? 'teal' : 'gold'); A(c, INK, 0.2, x + 2, 22, 16, 27); rr(c, m.o, x, 19, 16, 29, 3); rr(c, m.b, x + 1, 20, 14, 27, 3); R(c, m.h, x + 2, 23, 2, 22); R(c, m.s, x + 11, 23, 3, 22); R(c, m.o, x + 7, 24, 1, 22); for (const y of [27, 33, 39]) R(c, INK, x + 9, y, 2, 2); ell(c, x + 8, 21, 5, 3, m.o); ell(c, x + 8, 21, 4, 2, m.s); if (k % 2 === 0) { ell(c, x + 8, 7, 8, 4, m.o); ell(c, x + 8, 7, 7, 3, m.b); ell(c, x + 8, 5, 5, 4, m.o); ell(c, x + 8, 5, 4, 3, m.l); } for (const q of [0, 8]) { const b = matOf(k & 1 ? 'red' : 'char'); R(c, INK, x + q, 47, 6, 9); R(c, INK, x + q, 53, 8, 4); R(c, b.l, x + q + 1, 48, 4, 6); R(c, b.h, x + q + 1, 48, 1, 6); R(c, b.b, x + q + 1, 54, 6, 1); } }
    else if (k % 2 === 0) { const a = [P.r2, P.y1, P.u2][k >> 1], b = mix(a, P.white, 0.4); for (const q of [3, 11]) { R(c, INK, x + q - 1, 18, 4, 28); R(c, a, x + q, 18, 2, 27); R(c, b, x + q, 18, 1, 27); } R(c, INK, x, 32, 16, 5); R(c, P.w3, x + 1, 33, 14, 3); R(c, P.s5, x + 6, 32, 4, 5); R(c, INK, x + 7, 34, 2, 1); ell(c, x + 3, 45, 3, 3, (dx, dy, d) => (d > 0.55 ? P.s4 : INK)); ell(c, x + 12, 45, 3, 3, (dx, dy, d) => (d > 0.55 ? P.s4 : INK)); hardhat(c, x + 1, 2, ['gold', 'white', 'coral'][k >> 1]); }
    else { coil(c, x + 1, 20, [P.y1, P.k1][k >> 1], 7); line(c, INK, x + 5, 34, x + 9, 46, 2); line(c, P.y1, x + 5, 34, x + 9, 46); hardhat(c, x + 1, 2, k === 1 ? 'white' : 'gold'); } }
});
// A planning wall. kind: 'cal' (a year of weeks, coloured slips), 'storm' (a ruled board with magnets), 'calls' (a lamp board).
mount('grid_planner', 128, 50, 6, (c, o) => {
  const w = 128, h = 50, r = mulberry32((o.seed || 3) * 71), kind = o.kind || 'cal';
  if (kind === 'calls') {
    A(c, INK, 0.3, 3, 4, w, h); rr(c, INK, 0, 0, w, h, 2); R(c, P.s1, 1, 1, w - 2, 1); R(c, P.ink2, 3, 3, w - 6, h - 6); const dots = (x, y, s, col, k) => { text(c, s, x, y, col, k); };
    dots(8, 7, o.a || 'WAITING', P.y3, 1); dots(8, 18, o.n || '52', P.r3, 2); dots(52, 7, o.b || 'ON CALLS', P.y3, 1); dots(52, 18, o.n2 || '88', P.t3, 2); R(c, P.s0, 46, 6, 1, 26); R(c, P.s0, 96, 6, 1, 26); for (let k = 0; k < 3; k++) { R(c, [P.t3, P.y2, P.r3][k], 102, 9 + k * 8, 5, 5); R(c, P.s2, 110, 11 + k * 8, 10, 1); } for (let k = 0; k < 28; k++) { const b = 2 + (r() * 7 | 0); R(c, k > 20 ? P.r3 : k > 12 ? P.y2 : P.t2, 6 + k * 4, h - 6 - b, 3, b); } return;
  }
  board(c, 0, 0, w, h, kind === 'storm' ? 'honey' : 'steel', kind === 'storm' ? P.g0 : P.white, { b: 2 });
  if (kind === 'storm') {
    text(c, o.text || 'STORM BOARD', 7, 6, P.y3); for (let y = 15; y < h - 5; y += 8) R(c, P.g2, 5, y, w - 10, 1); for (const x of [38, 72, 100]) R(c, P.g2, x, 13, 1, h - 18); for (let k = 0; k < 4; k++) { const y = 18 + k * 8; R(c, P.c4, 8, y, 14 + (k * 7 % 12), 2); R(c, [P.y2, P.r3, P.y2, P.u3][k], 44, y - 1, 5, 5); if (k % 2) R(c, P.t3, 53, y - 1, 5, 5); R(c, P.c3, 77, y, 9 + (k * 5 % 10), 1); R(c, P.c3, 77, y + 2, 7, 1); R(c, P.white, 105, y - 1, 12, 5); } return;
  }
  for (let q = 0; q < 6; q++) { const x = 6 + q * 20; R(c, [P.u2, P.t2, P.p1, P.y1, P.r3, P.g2][q], x, 5, 18, 4); for (let y = 0; y < 8; y++) for (let k = 0; k < 5; k++) { const t = r(); R(c, t < 0.12 ? P.r3 : t < 0.24 ? P.y2 : t < 0.36 ? P.u3 : t < 0.42 ? P.t2 : P.s5, x + k * 4 - (k ? 1 : 0) + (k ? 1 : 0), 11 + y * 4, 3, 3); } }
  for (const [x, y, f] of [[22, 30, P.y3], [66, 16, P.k1], [96, 34, P.u4]]) { A(c, INK, 0.25, x + 1, y + 1, 9, 9); R(c, f, x, y, 9, 9); R(c, P.s1, x + 2, y + 3, 5, 1); R(c, P.s1, x + 2, y + 5, 4, 1); } R(c, P.r2, 48, 3, 1, h - 6);
});

// ---------------------------------------------------------------- the trades at work
const radio = (c, x, y, m0 = 'gold', led = P.g3) => { const m = matOf(m0); R(c, INK, x + 1, y - 6, 2, 7); R(c, INK, x, y, 9, 14); R(c, m.b, x + 1, y + 1, 7, 12); R(c, m.h, x + 1, y + 1, 1, 12); R(c, INK, x + 3, y + 2, 5, 3); R(c, P.t3, x + 4, y + 3, 3, 1); for (let k = 0; k < 3; k++) R(c, m.d, x + 3, y + 7 + k * 2, 5, 1); R(c, led, x + 6, y - 1, 2, 2); };
const glove = (c, x, y, m0) => { const m = matOf(m0); R(c, m.o, x, y + 4, 11, 15); R(c, m.b, x + 1, y + 5, 9, 14); R(c, m.h, x + 1, y + 5, 2, 13); R(c, m.s, x + 8, y + 5, 2, 14); for (let k = 0; k < 4; k++) { const h = [6, 8, 8, 6][k]; R(c, m.o, x + k * 3 - 1, y + 5 - h, 4, h + 2); R(c, k < 2 ? m.l : m.b, x + k * 3, y + 6 - h, 2, h + 2); } R(c, m.o, x + 10, y + 8, 4, 6); R(c, m.b, x + 10, y + 9, 3, 4); R(c, m.d, x + 1, y + 16, 9, 1); R(c, m.l, x + 1, y + 17, 9, 2); };
const boots = (c, x, y, m0 = 'walnut') => { const m = matOf(m0); for (const q of [0, 9]) { R(c, m.o, x + q, y, 7, 11); R(c, m.b, x + q + 1, y + 1, 5, 9); R(c, m.h, x + q + 1, y + 1, 1, 8); R(c, m.o, x + q - 1, y + 8, 9, 5); R(c, m.l, x + q, y + 9, 7, 2); R(c, P.y1, x + q + 2, y + 4, 3, 1); } };
// Open lockers for climbing gear: hats on the shelf, harness or slicker on the hook, boots below. m: the steel.
add('grid_lockers', 4, 1, 60, (c, w, d, o) => {
  const m = matOf(o.m || 'navy'), top = d - 90, n = Math.round(w / 32), H = 84, r = mulberry32((o.seed || 1) * 43); shadow(c, 1, d - 7, w - 2, 8);
  R(c, m.o, 0, top, w, H + 2); R(c, m.l, 1, top + 1, w - 2, 5); R(c, m.h, 1, top + 1, w - 2, 1);
  for (let k = 0; k < n; k++) {
    const x = k * 32 + 1, t = (k + (o.seed || 0)) % 4; R(c, m.d, x + 1, top + 7, 28, H - 7); R(c, mix(m.d, m.s, 0.5), x + 3, top + 8, 24, H - 12); R(c, INK, x + 1, top + 7, 28, 2);
    if (r() < 0.85) hardhat(c, x + 7, top + 12, ['gold', 'white', 'coral', 'gold'][t]); R(c, m.o, x + 1, top + 24, 28, 3); R(c, m.h, x + 1, top + 24, 28, 1); R(c, P.s4, x + 14, top + 28, 2, 4);
    if (t === 0) { for (const q of [8, 19]) { R(c, INK, x + q - 1, top + 30, 5, 28); R(c, P.y1, x + q, top + 30, 3, 27); R(c, P.y3, x + q, top + 30, 1, 27); } R(c, INK, x + 5, top + 43, 20, 6); R(c, P.w3, x + 6, top + 44, 18, 3); R(c, P.s5, x + 13, top + 43, 5, 5); for (const q of [5, 21]) ell(c, x + q + 1, top + 52, 3, 4, (dx, dy, z) => (z > 0.5 ? P.s4 : null)); }
    else if (t === 1) { const q = matOf('gold'); rr(c, q.o, x + 5, top + 29, 20, 32, 3); rr(c, q.b, x + 6, top + 30, 18, 30, 3); R(c, q.h, x + 7, top + 32, 2, 26); R(c, q.s, x + 20, top + 31, 3, 28); R(c, P.s5, x + 6, top + 42, 18, 3); R(c, P.s5, x + 6, top + 50, 18, 3); R(c, q.o, x + 14, top + 31, 1, 29); }
    else if (t === 2) { coil(c, x + 5, top + 31, P.r3, 9); coil(c, x + 8, top + 45, P.y1, 7); R(c, P.s4, x + 23, top + 30, 1, 20); R(c, INK, x + 22, top + 49, 3, 6); }
    else { const q = matOf('coral'); rr(c, q.o, x + 6, top + 29, 18, 27, 3); rr(c, q.b, x + 7, top + 30, 16, 25, 3); R(c, q.h, x + 8, top + 32, 2, 21); R(c, P.y2, x + 7, top + 41, 16, 3); R(c, P.y2, x + 10, top + 30, 2, 24); R(c, P.y2, x + 18, top + 30, 2, 24); }
    R(c, m.o, x + 1, top + 64, 28, 2); if (r() < 0.8) boots(c, x + 7, top + 69, t & 1 ? 'char' : 'walnut'); R(c, m.o, x + 29, top + 6, 3, H - 4); R(c, m.l, x + 30, top + 7, 1, H - 6); R(c, P.white, x + 9, top + 2, 12, 3); R(c, P.s2, x + 11, top + 3, 7, 1);
  }
}, { stretch: true });
// Rubber gloves on the test bench: blown up on their pegs, a water tank, the dial and its lamp.
add('grid_glove', 4, 1, 38, (c, w, d, o) => {
  const s = slab(c, 0, d - 30, w, 26, 24, o.m || 'steel', { flat: true }), y = s.ty; for (let k = 0; k < 4; k++) panel(c, 4 + k * 30, s.fy + 1, 28, s.fh - 2, o.m || 'steel', { knob: P.y2 });
  R(c, INK, 3, y + 14, 60, 6); R(c, P.w3, 4, y + 15, 58, 3); R(c, P.w4, 4, y + 15, 58, 1); ['coral', 'gold', 'coral', 'red'].forEach((m, k) => { A(c, INK, 0.25, 6 + k * 14, y + 17, 13, 3); glove(c, 5 + k * 14, y - 3, m); });
  R(c, INK, 66, y - 6, 32, 26); R(c, P.u1, 67, y - 5, 30, 24); R(c, P.u3, 67, y + 1, 30, 18); R(c, P.u4, 67, y + 1, 30, 1); A(c, P.white, 0.35, 70, y - 4, 3, 21); glove(c, 77, y - 9, 'coral'); A(c, P.u3, 0.5, 74, y + 1, 18, 17); frame(c, P.s4, 66, y - 6, 32, 26);
  R(c, INK, 102, y - 12, 22, 26); R(c, P.s1, 103, y - 11, 20, 24); R(c, P.s3, 103, y - 11, 20, 1); ell(c, 113, y - 3, 7, 7, INK); ell(c, 113, y - 3, 6, 6, P.white); line(c, P.r2, 113, y - 3, 116, y - 7); R(c, P.g3, 105, y + 7, 4, 3); R(c, P.r2, 111, y + 7, 4, 3); R(c, P.y2, 117, y + 7, 4, 3); line(c, INK, 102, y + 8, 97, y + 12, 2);
});
// Hand radios standing in their charger, one slot empty.
add('grid_radios', 2, 1, 46, (c, w, d, o) => {
  const m = matOf(o.m || 'navy'), s = slab(c, 1, d - 26, w - 2, 22, 22, m, { flat: true }); panel(c, 4, s.fy + 1, 27, s.fh - 2, m, { knob: P.y2 }); panel(c, 33, s.fy + 1, 27, s.fh - 2, m, { knob: P.y2 });
  for (let j = 0; j < 2; j++) { const y = s.ty - 18 + j * 21; R(c, INK, 3, y - 2, w - 6, 19); R(c, P.s1, 4, y - 1, w - 8, 17); for (let k = 0; k < 5; k++) { if (j * 5 + k === (o.gap ?? 7)) { R(c, INK, 7 + k * 11, y + 4, 9, 9); continue; } radio(c, 6 + k * 11, y - 2, k % 3 === 2 ? 'coral' : 'gold', (j + k) % 4 === 1 ? P.r3 : P.g3); } R(c, INK, 3, y + 10, w - 6, 7); R(c, P.s2, 4, y + 11, w - 8, 5); R(c, P.s4, 4, y + 11, w - 8, 1); for (let k = 0; k < 5; k++) R(c, INK, 8 + k * 11, y + 13, 6, 1); }
});
// Retired kit on a plinth: insulators off the high line, a can transformer cut open to show its copper.
add('grid_relics', 4, 1, 52, (c, w, d, o) => {
  const m = matOf(o.m || 'walnut'), s = slab(c, 0, d - 28, w, 24, 16, m, { seed: 4 }), y = s.ty + 16; R(c, INK, 44, s.fy + 2, 40, 8); R(c, P.y1, 45, s.fy + 3, 38, 6); R(c, P.y3, 45, s.fy + 3, 38, 1); for (let k = 0; k < 6; k++) R(c, P.w1, 49 + k * 5, s.fy + 6, 4, 1);
  for (const [x, n, a] of [[12, 6, 'brick'], [28, 4, 'teal'], [98, 5, 'sky'], [113, 3, 'brick']]) { A(c, INK, 0.3, x - 2, y - 1, 15, 4); R(c, P.s1, x + 1, y - 3, 6, 4); const q = matOf(a); for (let k = 0; k < n; k++) { const yy = y - 7 - k * 6; R(c, q.o, x - 3, yy, 14, 5); R(c, q.b, x - 2, yy + 1, 12, 3); R(c, q.h, x - 1, yy + 1, 4, 1); R(c, q.s, x + 6, yy + 2, 4, 2); R(c, q.d, x + 1, yy - 1, 6, 1); } R(c, INK, x + 1, y - 6 - n * 6, 6, 5); R(c, P.s4, x + 2, y - 5 - n * 6, 3, 3); }
  A(c, INK, 0.3, 47, y - 1, 40, 5); rr(c, INK, 46, y - 45, 38, 46, 5); rr(c, P.s3, 47, y - 44, 36, 44, 5); R(c, P.s5, 50, y - 42, 3, 39); R(c, P.s2, 76, y - 42, 5, 39); R(c, P.s1, 47, y - 38, 36, 1); insulator(c, 52, y - 53, 'brick', 2); insulator(c, 71, y - 53, 'brick', 2);
  R(c, INK, 55, y - 34, 20, 29); R(c, P.w0, 56, y - 33, 18, 27); for (const x of [57, 66]) { for (let k = 0; k < 8; k++) { R(c, P.w3, x, y - 30 + k * 3, 7, 2); R(c, P.y2, x, y - 30 + k * 3, 3, 1); } } R(c, P.s4, 56, y - 33, 18, 2); R(c, P.s4, 56, y - 7, 18, 2); R(c, P.s2, 64, y - 33, 2, 27);
}, { glow: [64, -20, 0.6] });
// Crews and trucks for the day: a column each, tags on hooks. The tags carry colours, never words.
mount('grid_jobs', 128, 54, 5, (c, o) => {
  const w = 128, h = 54, r = mulberry32((o.seed || 2) * 47); board(c, 0, 0, w, h, 'walnut', mix(P.c4, P.white, 0.4), { b: 2 }); const cols = [P.u2, P.t2, P.y1, P.r2, P.g2, P.p1];
  for (let k = 0; k < 6; k++) { const x = 5 + k * 20; R(c, INK, x, 4, 18, 9); R(c, cols[k], x + 1, 5, 16, 7); R(c, mix(cols[k], P.white, 0.45), x + 1, 5, 16, 1); R(c, P.white, x + 3, 7, 7, 3); R(c, P.white, x + 10, 8, 4, 2); R(c, INK, x + 4, 10, 2, 1); R(c, INK, x + 11, 10, 2, 1); if (k) R(c, P.c2, x - 2, 4, 1, h - 8);
    for (let j = 0; j < 3; j++) { const y = 17 + j * 12; R(c, P.s1, x + 8, y - 2, 2, 2); if (r() < 0.24) continue; const q = [P.y3, P.white, P.k1, P.u4, P.g4][r() * 5 | 0], t = r() < 0.5 ? 1 : 0; A(c, INK, 0.28, x + 3 + t, y + 1, 13, 9); R(c, P.s1, x + 2 + t, y, 13, 9); R(c, q, x + 3 + t, y + 1, 11, 7); R(c, INK, x + 8, y + 1, 1, 1); R(c, P.s2, x + 5 + t, y + 4, 7, 1); R(c, P.s2, x + 5 + t, y + 6, 4, 1); } }
});

// A demo wall: televisions showing something pretty, the boxes that feed them lined up underneath. seed: what's on.
add('grid_demo', 5, 1, 62, (c, w, d, o) => {
  const m = matOf(o.m || 'coral'), top = d - 92, r = mulberry32((o.seed || 1) * 31), n = Math.max(2, Math.round((w - 8) / 50)), sp = (w - 8) / n; shadow(c, 1, d - 7, w - 2, 8);
  R(c, m.o, 0, top, w, 88); R(c, m.b, 1, top + 1, w - 2, 86); R(c, m.h, 1, top + 1, w - 2, 1); R(c, m.l, 1, top + 2, w - 2, 3); for (let x = 6; x < w - 4; x += 10) R(c, m.s, x, top + 7, 1, 44);
  for (let k = 0; k < n; k++) {
    const x = 4 + k * sp + (sp - 44) / 2 | 0, y = top + 11, t = (k + (o.seed || 0)) % 4; A(c, INK, 0.3, x + 2, y + 3, 44, 30); R(c, INK, x, y, 44, 30); R(c, P.s1, x + 1, y, 42, 1);
    const X = x + 2, Y = y + 2, W = 40, H = 25;
    if (t === 0) { R(c, P.u3, X, Y, W, H); R(c, P.u4, X, Y + 8, W, 5); ell(c, X + 31, Y + 6, 3, 3, P.y3); for (let q = 0; q < W; q++) { const a = Math.abs(((q + 5) % 22) - 11), hh = 14 - a; R(c, a < 3 ? P.white : P.s3, X + q, Y + H - 7 - hh, 1, hh); } R(c, P.g2, X, Y + H - 8, W, 8); R(c, P.g3, X, Y + H - 8, W, 2); }
    else if (t === 1) { R(c, P.t0, X, Y, W, H); R(c, P.u1, X, Y, W, 9); for (const [a, b, q] of [[8, 8, P.y2], [22, 14, P.r3], [30, 6, P.k1]]) { ell(c, X + a, Y + b, 4, 2.5, q); R(c, q, X + a + 4, Y + b - 2, 2, 5); R(c, INK, X + a - 3, Y + b - 1, 1, 1); } for (let q = 3; q < W; q += 7) R(c, P.g3, X + q, Y + H - 4 - (q % 5), 2, 4 + (q % 5)); }
    else if (t === 2) { R(c, P.g2, X, Y, W, H); for (let q = 0; q < W; q += 10) R(c, P.g3, X + q, Y, 5, H); R(c, P.white, X + 20, Y, 1, H); ell(c, X + 20, Y + 12, 6, 6, (dx, dy, q) => (q > 0.75 ? P.white : null)); for (const [a, b, q] of [[8, 7, P.r2], [14, 17, P.r2], [27, 8, P.u1], [32, 18, P.u1]]) { R(c, q, X + a, Y + b, 3, 4); R(c, P.w4, X + a, Y + b - 2, 3, 2); } R(c, P.white, X + 22, Y + 15, 2, 2); }
    else { R(c, P.p0, X, Y, W, H); for (let q = 0; q < 6; q++) R(c, [P.k0, P.y2, P.t2, P.r3, P.u3, P.g3][q], X + 3 + q * 6, Y + 5 + (q * 5 % 9), 4, H - 9 - (q * 5 % 9)); R(c, P.k1, X, Y + H - 4, W, 1); }
    A(c, P.white, 0.16, X + 4, Y, 5, H); A(c, P.white, 0.1, X + 12, Y, 3, H); R(c, P.g3, x + 39, y + 28, 2, 1); R(c, INK, x + 6, y + 30, 32, 3); R(c, P.s2, x + 7, y + 30, 30, 1);
  }
  const y = top + 58; R(c, m.o, 1, y - 9, w - 2, 1); R(c, P.white, 1, y + 6, w - 2, 5); R(c, P.s3, 1, y + 10, w - 2, 2); R(c, m.o, 1, y + 12, w - 2, 1); R(c, m.s, 2, y + 13, w - 4, 16); for (let x = 4; x < w - 26; x += 31) { R(c, m.d, x, y + 14, 28, 13); for (let k = 0; k < 3; k++) { const q = [P.white, P.y3, P.u4][(k + x) % 3]; R(c, INK, x + 2 + k * 8, y + 17, 8, 10); R(c, q, x + 3 + k * 8, y + 18, 6, 8); R(c, m.b, x + 3 + k * 8, y + 21, 6, 2); } }
  let x = 6; while (x < w - 24) { if (r() < 0.55) { R(c, INK, x + 2, y - 7, 2, 9); R(c, INK, x + 15, y - 7, 2, 9); rr(c, P.s1, x, y, 20, 8, 2); rr(c, P.s5, x + 1, y + 1, 18, 6, 2); R(c, P.white, x + 2, y + 1, 16, 1); for (let k = 0; k < 4; k++) R(c, k === 3 ? P.y1 : P.g3, x + 5 + k * 3, y + 4, 2, 1); } else { R(c, INK, x, y, 22, 8); R(c, P.s0, x + 1, y + 1, 20, 5); R(c, P.s2, x + 1, y + 1, 20, 1); R(c, P.t3, x + 13, y + 3, 6, 2); } R(c, P.white, x + 4, y + 9, 10, 5); R(c, P.r2, x + 5, y + 10, 5, 1); R(c, P.s3, x + 5, y + 12, 8, 1); x += 30; }
}, { stretch: true, glow: [80, -44, 1] });
// Where boxes come back: a scanner on the counter, a pile checked in, bins of leads and remotes under it.
add('grid_dropoff', 3, 1, 34, (c, w, d, o) => {
  const m = matOf(o.m || 'teal'), s = slab(c, 0, d - 30, w, 26, 26, m, { top: 'cream', flat: true }), y = s.ty;
  for (let k = 0; k < 2; k++) { const x = 5 + k * 44; R(c, INK, x, s.fy + 2, 42, s.fh - 3); R(c, m.d, x + 1, s.fy + 3, 40, 5); R(c, P.s3, x + 2, s.fy + 8, 38, s.fh - 10); R(c, P.s5, x + 2, s.fy + 8, 38, 1); for (let j = 0; j < 4; j++) { if (k) { R(c, INK, x + 5 + j * 9, s.fy + 2, 5, 9); R(c, P.s1, x + 6 + j * 9, s.fy + 3, 3, 7); R(c, P.r3, x + 6 + j * 9, s.fy + 3, 2, 1); } else ell(c, x + 8 + j * 9, s.fy + 7, 5, 3.5, (dx, dy, q) => (q > 0.45 ? [P.s1, P.r2, P.s1, P.u2][j] : null)); } R(c, P.white, x + 14, s.fy + 12, 14, 5); R(c, P.s2, x + 16, s.fy + 14, 10, 1); }
  for (let k = 0; k < 4; k++) { R(c, INK, 6 + (k & 1), y + 9 - k * 6, 28, 7); R(c, k & 1 ? P.s1 : P.s0, 7 + (k & 1), y + 10 - k * 6, 26, 5); R(c, P.s3, 7 + (k & 1), y + 10 - k * 6, 26, 1); R(c, [P.g3, P.r3, P.t3, P.y2][k], 28, y + 12 - k * 6, 3, 1); } R(c, INK, 6, y + 16, 28, 2);
  R(c, INK, 45, y - 9, 4, 22); R(c, P.s3, 46, y - 8, 1, 20); rr(c, INK, 41, y - 13, 18, 9, 2); rr(c, P.y1, 42, y - 12, 16, 7, 2); R(c, P.y3, 43, y - 12, 14, 1); R(c, P.r3, 55, y - 9, 4, 3); ell(c, 47, y + 14, 6, 3, INK); A(c, P.r3, 0.4, 52, y - 4, 5, 18); monitor(c, 66, y - 12, { w: 22, h: 16, back: true }); paper(c, 70, y + 11, 9, 10, { head: P.t2 });
}, { stretch: false });
// Coax and drop cable on an A-frame, two bars of reels.
add('grid_reels', 3, 1, 54, (c, w, d, o) => {
  const m = matOf(o.m || 'steel'), cs = [P.r2, P.s1, P.y1, P.t2, P.white, P.u2, P.k0], reel = (x, y, r, q) => { ell(c, x, y, r + 1, r + 1, INK); ell(c, x, y, r, r, (dx, dy) => (dx + dy < -0.5 ? P.w4 : P.w3)); ell(c, x, y, r - 3, r - 3, (dx, dy, z) => (Math.floor(z * (r - 3) / 1.6) & 1 ? mix(q, INK, 0.28) : q)); ell(c, x, y, 5, 5, P.w0); ell(c, x, y, 4, 4, P.w3); R(c, INK, x - 1, y - 1, 3, 3); };
  shadow(c, 3, d - 8, w - 6, 8); for (const x of [4, w - 8]) { line(c, INK, x + 2, d - 82, x - 2, d - 6, 5); line(c, m.l, x + 3, d - 81, x - 1, d - 7, 2); R(c, INK, x - 5, d - 8, 16, 4); } for (const y of [d - 66, d - 26]) { R(c, INK, 4, y - 2, w - 8, 5); R(c, m.l, 4, y - 1, w - 8, 1); R(c, m.b, 4, y, w - 8, 2); }
  for (let k = 0; k < 3; k++) { reel(20 + k * 28, d - 65, 12, cs[(k + (o.seed || 0)) % 7]); reel(20 + k * 28, d - 25, 13, cs[(k + 3 + (o.seed || 0)) % 7]); } line(c, P.r2, 31, d - 60, 34, d - 44, 1);
});

// The co-op's refreshment table: a checked cloth, the big urn, pies, a stack of cups.
add('grid_spread', 4, 1, 34, (c, w, d, o) => {
  const m = matOf(o.m || 'red'), s = slab(c, 0, d - 30, w, 26, 22, 'white', { flat: true }), y = s.ty; for (let j = 0; j < 25; j++) for (let x = 1; x < w - 1; x += 6) { const a = ((x / 6 | 0) & 1), b = ((j / 5 | 0) & 1); if (a || b) R(c, a && b ? m.b : mix(m.l, P.white, 0.5), x, y + j, Math.min(6, w - 1 - x), 1); } for (let j = 0; j < 13; j++) for (let x = 1; x < w - 1; x += 6) { const a = ((x / 6 | 0) & 1), b = ((j / 5 | 0) & 1); R(c, a && b ? m.s : a || b ? mix(m.b, P.s5, 0.5) : P.s5, x, s.fy - 2 + j, Math.min(6, w - 1 - x), 1); } R(c, INK, 6, s.fy + 11, w - 12, s.fh - 8); for (const x of [4, w - 9]) { R(c, INK, x, s.fy + 11, 5, s.fh - 8); R(c, P.w3, x + 1, s.fy + 11, 2, s.fh - 9); }
  A(c, INK, 0.3, 9, y + 11, 22, 5); rr(c, INK, 7, y - 19, 20, 33, 4); rr(c, P.s3, 8, y - 18, 18, 31, 4); R(c, P.white, 10, y - 15, 3, 25); R(c, P.s2, 21, y - 15, 4, 25); R(c, INK, 7, y - 13, 20, 1); R(c, INK, 13, y - 23, 8, 5); R(c, P.r2, 14, y - 22, 6, 3); R(c, INK, 15, y + 5, 5, 5); R(c, P.r3, 16, y + 4, 3, 3);
  for (let k = 0; k < 3; k++) { R(c, P.s2, 33 + k * 8, y - 1 - k, 7, 14 + k); R(c, P.white, 34 + k * 8, y - k, 5, 12 + k); for (let j = 2; j < 11; j += 3) R(c, P.s4, 34 + k * 8, y + j - k, 5, 1); }
  const pie = (x, yy, f, cut) => { A(c, INK, 0.28, x - 10, yy + 2, 22, 7); ell(c, x, yy, 11, 7, P.s1); ell(c, x, yy, 10, 6, P.s4); ell(c, x, yy - 1, 9, 5.5, P.w3); ell(c, x, yy - 1, 7, 4, f); for (let k = -5; k < 6; k += 3) { line(c, P.w4, x + k, yy - 4, x + k, yy + 2); } R(c, P.w4, x - 6, yy - 2, 12, 1); R(c, P.y3, x - 5, yy - 5, 5, 1); if (cut) { for (let k = 0; k < 7; k++) R(c, P.s4, x + 1, yy - 1 + (k >> 1), 9 - k, 1); } }; pie(74, y + 6, P.r2, 0); pie(98, y + 12, P.p1, 1); pie(114, y + 2, P.y1, 0); paper(c, 78, y + 14, 8, 7, { fill: P.y3 });
});
// A lectern with a pine tree on the front and a bent microphone.
add('grid_lectern', 1, 1, 34, (c, w, d, o) => {
  const m = matOf(o.m || 'oak'); shadow(c, 5, d - 7, 22, 7); R(c, m.o, 3, d - 9, 26, 6); R(c, m.b, 4, d - 8, 24, 3); R(c, m.o, 6, d - 42, 20, 35); R(c, m.b, 7, d - 41, 18, 33); R(c, m.h, 7, d - 41, 1, 33); R(c, m.s, 22, d - 41, 3, 33); rr(c, m.o, 1, d - 54, 30, 16, 2); R(c, m.l, 2, d - 53, 28, 10); R(c, m.h, 2, d - 53, 28, 1); R(c, m.s, 2, d - 43, 28, 4); paper(c, 9, d - 52, 13, 8);
  for (let k = 0; k < 4; k++) { R(c, P.g0, 15 - k * 2, d - 33 + k * 4, 3 + k * 4, 4); R(c, P.g2, 15 - k * 2, d - 33 + k * 4, 2 + k * 2, 2); } R(c, P.w1, 15, d - 17, 3, 4); line(c, INK, 25, d - 50, 25, d - 62, 1); line(c, INK, 25, d - 62, 20, d - 65, 1); R(c, INK, 17, d - 67, 5, 4); R(c, P.s2, 18, d - 66, 2, 1);
});
// A quilt the members made: pines, stars and plain blocks.
mount('grid_quilt', 84, 52, 5, (c, o) => {
  R(c, INK, -3, 0, 90, 4); R(c, P.w3, -2, 1, 88, 2); R(c, P.w4, -2, 1, 88, 1); A(c, INK, 0.25, 3, 6, 84, 48); R(c, P.g0, 0, 3, 84, 49); R(c, P.g1, 1, 4, 82, 47); for (let x = 3; x < 82; x += 4) { R(c, P.c4, x, 5, 2, 1); R(c, P.c3, x, 49, 2, 1); }
  for (let j = 0; j < 3; j++) for (let k = 0; k < 5; k++) { const x = 5 + k * 15, y = 7 + j * 14, t = (j * 2 + k + (o.seed || 0)) % 3, b = [P.c4, P.y3, P.k1, P.u4][(j + k * 3) % 4]; R(c, b, x, y, 14, 13); R(c, mix(b, P.white, 0.5), x, y, 14, 1); if (t === 0) { for (let q = 0; q < 3; q++) R(c, P.g1, x + 6 - q * 2, y + 2 + q * 3, 2 + q * 4, 3); R(c, P.w2, x + 6, y + 11, 2, 2); } else if (t === 1) { ell(c, x + 6.5, y + 6, 5, 5, (dx, dy) => (Math.abs(dx) + Math.abs(dy) < 0.95 ? P.r2 : null)); R(c, P.y2, x + 5, y + 5, 4, 3); } else for (let q = 0; q < 13; q++) R(c, P.t1, x, y + q, 13 - q, 1); }
});

// A model of a phone mast on a plinth: lattice, aerial panels, a dish, a red lamp on top.
add('grid_mast', 2, 1, 104, (c, w, d, o) => {
  const m = matOf(o.m || 'navy'), s = slab(c, 4, d - 28, w - 8, 24, 20, m, { flat: true }), by = s.ty + 16, ty = -92; R(c, matOf(o.lit || 'sky').b, 5, s.fy + 1, w - 10, 2); R(c, P.y1, 20, s.fy + 6, 24, 6); R(c, P.y3, 20, s.fy + 6, 24, 1); ell(c, 32, by - 1, 21, 7, P.g1); ell(c, 32, by - 2, 20, 6, P.g2); for (const x of [16, 45]) { ell(c, x, by - 5, 4, 5, P.g0); ell(c, x - 1, by - 6, 3, 3, P.g3); }
  const hw = y => 3 + (y - ty) / (by - ty) * 11, H = by - ty; for (let y = ty + 6; y < by - 8; y += 11) { const a = hw(y), b = hw(y + 11), q = ((y - ty) / 22 | 0) & 1 ? P.r3 : P.s5; line(c, INK, 32 - a, y, 32 + b, y + 11, 2); line(c, INK, 32 + a, y, 32 - b, y + 11, 2); line(c, P.s3, 32 - a, y, 32 + b, y + 11); line(c, P.s3, 32 + a, y, 32 - b, y + 11); line(c, INK, 31 - a, y, 31 - b, y + 11, 4); line(c, INK, 31 + a, y, 31 + b, y + 11, 4); line(c, q, 32 - a, y, 32 - b, y + 11, 2); line(c, q, 32 + a, y, 32 + b, y + 11, 2); R(c, P.s1, 32 - a, y, a * 2, 1); }
  for (const [x, y] of [[17, ty + 9], [28, ty + 7], [40, ty + 9]]) { R(c, INK, x, y, 9, 23); R(c, P.s5, x + 1, y + 1, 7, 21); R(c, P.white, x + 1, y + 1, 2, 21); R(c, P.s3, x + 6, y + 1, 2, 21); } R(c, INK, 15, ty + 34, 35, 3); R(c, P.s4, 16, ty + 34, 33, 1);
  ell(c, 44, ty + 50, 8, 8, INK); ell(c, 44, ty + 50, 7, 7, (dx, dy) => (dx + dy < -0.3 ? P.white : dx + dy < 0.6 ? P.s4 : P.s3)); ell(c, 43, ty + 49, 2, 2, P.s1); R(c, INK, 31, ty - 6, 2, 14); ell(c, 32, ty - 7, 4, 4, INK); ell(c, 32, ty - 7, 3, 3, P.r3); R(c, P.k1, 30, ty - 9, 2, 2);
}, { glow: [32, -92, 0.6] });
// A lit case of old handsets, from the one like a brick to the one like a slate.
add('grid_handsets', 4, 1, 36, (c, w, d, o) => {
  const m = matOf(o.m || 'char'), a = matOf(o.lit || 'sky'), s = slab(c, 0, d - 28, w, 24, 24, m, { flat: true }), y = s.ty - 20; R(c, a.b, 1, s.fy + 1, w - 2, 2); R(c, a.h, 1, s.fy + 1, w - 2, 1); for (let k = 0; k < 3; k++) panel(c, 4 + k * 41, s.fy + 5, 38, s.fh - 6, m);
  R(c, INK, 3, y, w - 6, 38); R(c, P.u0, 4, y + 1, w - 8, 36); R(c, mix(P.u0, P.u1, 0.6), 4, y + 1, w - 8, 14); R(c, a.b, 4, y + 29, w - 8, 8); R(c, a.l, 4, y + 29, w - 8, 1); R(c, P.y3, 4, y + 1, w - 8, 1);
  const h = (x, ww, hh, q, ant, scr) => { const Y = y + 32 - hh; if (ant) { R(c, INK, x + 1, Y - 7, 3, 8); R(c, P.s2, x + 2, Y - 6, 1, 6); } A(c, INK, 0.4, x + 1, y + 32, ww, 2); rr(c, INK, x, Y, ww, hh, 1); const b = matOf(q); R(c, b.b, x + 1, Y + 1, ww - 2, hh - 2); R(c, b.h, x + 1, Y + 1, 1, hh - 2); R(c, scr > 9 ? P.u3 : P.t2, x + 2, Y + 3, ww - 4, scr); if (scr < 9) for (let j = Y + scr + 5; j < Y + hh - 2; j += 2) for (let i = x + 2; i < x + ww - 2; i += 2) R(c, P.s5, i, j, 1, 1); else { R(c, P.white, x + 3, Y + 4, 2, 2); R(c, P.y2, x + 6, Y + 4, 2, 2); R(c, P.k1, x + 3, Y + 8, 2, 2); } R(c, P.white, x + (ww >> 1) - 3, y + 34, 6, 2); };
  h(11, 13, 25, 'cream', 1, 4); h(33, 11, 21, 'steel', 1, 4); h(53, 10, 17, 'blue', 0, 5); h(71, 11, 19, 'red', 1, 7); h(90, 11, 18, 'white', 0, 13); h(108, 11, 21, 'char', 0, 16); for (let i = 0; i < 30; i++) { A(c, P.white, 0.14, 28 - (i >> 1), y + 3 + i, 6, 1); A(c, P.white, 0.1, 88 - (i >> 1), y + 3 + i, 10, 1); }
}, { glow: [64, -20, 0.9] });
// Table football for a long night. m: the box; two sides, four rods each way.
add('grid_footy', 3, 2, 20, (c, w, d, o) => {
  const m = matOf(o.m || 'walnut'), s = slab(c, 8, 12, w - 16, d - 26, 26, m, { flat: true }), X = 13, Y = s.ty + 5, W = w - 26, H = d - 36; for (const x of [10, w - 17]) { R(c, INK, x, s.fy + 14, 8, s.fh - 10); R(c, m.b, x + 1, s.fy + 14, 5, s.fh - 11); } R(c, INK, 18, s.fy + 14, w - 36, s.fh - 8); R(c, INK, X - 1, Y - 1, W + 2, H + 2); R(c, P.g2, X, Y, W, H); for (let x = 0; x < W; x += 14) R(c, P.g1, X + x, Y, 7, H); R(c, P.white, X + (W >> 1), Y, 1, H); ell(c, X + W / 2, Y + H / 2, 6, 6, (dx, dy, q) => (q > 0.75 ? P.white : null)); frame(c, P.white, X, Y + 7, 8, H - 14); frame(c, P.white, X + W - 8, Y + 7, 8, H - 14); A(c, INK, 0.3, X, Y, W, 2);
  for (let k = 0; k < 6; k++) { const x = X + 6 + k * 11, q = k % 2 ? P.u2 : P.r2, e = (k * 5) % 7; R(c, INK, x, Y - 9 + e, 3, H + 17); R(c, P.s4, x, Y - 8 + e, 1, H + 15); const y1 = k % 2 ? Y + H + 5 + e : Y - 13 + e; R(c, INK, x - 1, y1, 5, 7); R(c, P.w3, x, y1 + 1, 3, 5); for (let j = 0; j < 3; j++) { const y = Y + 3 + e * 0.7 + j * 9 | 0; R(c, INK, x - 2, y, 7, 6); R(c, q, x - 1, y + 1, 5, 4); R(c, P.w4, x, y + 1, 3, 2); } } R(c, P.white, X + 30, Y + 14, 3, 3);
});
