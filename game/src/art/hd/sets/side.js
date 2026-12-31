// Furniture and wall pieces for the side areas' own buildings: the Harbour Master's office, the Drafting Hall and the
// Switch House (floors/side). Same rules as furniture.js and mounts.js.
import { P, INK, R, A, mix, line, frame, ell, rr, slab, panel, board, shadow, paper, mug, monitor, books, text, centerText, textW, screenArt, matOf, mulberry32, hash2 } from '../kit.js';
import { add } from '../furniture.js';
import { mount } from '../mounts.js';

const BLUE = { b: P.u1, l: P.u2, g: mix(P.u2, P.u3, 0.55), w: P.u4 };
const sheet = (c, x, y, w, h, col = P.white) => { A(c, INK, 0.25, x + 1, y + 1, w, h); R(c, P.c2, x, y, w, h); R(c, col, x, y, w - 1, h - 1); };
// a system drawn in white on blue: boxes and the lines between them
function blueprint(c, x, y, w, h, seed = 1, big = false) {
  R(c, BLUE.b, x, y, w, h); R(c, BLUE.l, x + 1, y + 1, w - 2, h - 2); const s = big ? 8 : 5; for (let i = s; i < w - 1; i += s) A(c, P.u4, 0.16, x + i, y + 1, 1, h - 2); for (let i = s; i < h - 1; i += s) A(c, P.u4, 0.16, x + 1, y + i, w - 2, 1);
  const r = mulberry32(seed * 91 + 7), n = big ? 6 : 4, bw = Math.max(5, w / (n * 1.75) | 0), bh = Math.max(4, h * 0.2 | 0), pts = []; for (let k = 0; k < n; k++) pts.push([x + 4 + k * ((w - bw - 8) / (n - 1)) | 0, y + h * (0.22 + 0.42 * ((k * 2 + seed) % 3) / 2) | 0]);
  pts.forEach(([a, b], k) => { if (k) { const [p, q] = pts[k - 1], m = (p + bw + a) >> 1; R(c, P.u4, p + bw, q + (bh >> 1), Math.max(1, m - p - bw), 1); R(c, P.u4, m, Math.min(q, b) + (bh >> 1), 1, Math.abs(b - q) + 1); R(c, P.u4, m, b + (bh >> 1), Math.max(1, a - m), 1); } });
  pts.forEach(([a, b], k) => { R(c, BLUE.b, a, b, bw, bh); frame(c, P.white, a, b, bw, bh); if (k === (seed % n)) R(c, P.y2, a + 1, b + 1, bw - 2, bh - 2); }); for (let k = 0; k < 3; k++) R(c, P.u4, x + 4 + (r() * w * 0.5 | 0), y + h - 5 - k * 2, 5 + (r() * w * 0.2 | 0), 1);
}

// ---------------------------------------------------------------- the harbour
add('side_chart', 4, 2, 14, (c, w, d) => {                 // the chart table: a sea chart, dividers, two small ships
  const s = slab(c, 2, 6, w - 4, d - 18, 22, 'walnut', { r: 3, seed: 5 }), m = matOf('walnut'); for (let k = 0; k < 4; k++) panel(c, 6 + k * 29, s.fy + 1, 27, s.fh - 2, m, { knob: P.y2 });
  const x = 12, y = s.ty + 5, W = w - 26, H = 34; A(c, INK, 0.3, x + 2, y + 2, W, H); R(c, P.c2, x, y, W, H); R(c, mix(P.u4, P.c4, 0.35), x + 1, y + 1, W - 2, H - 2);
  ell(c, x + 12, y + 7, 17, 9, (a, b, q) => (q > 0.86 ? P.w3 : P.c3)); ell(c, x + W - 12, y + H - 6, 21, 9, (a, b, q) => (q > 0.86 ? P.w3 : P.c3)); R(c, mix(P.u4, P.c4, 0.35), x - 4, y - 4, 4, H + 8); A(c, INK, 0, 0, 0, 0);
  for (let k = 0; k < 4; k++) A(c, P.u2, 0.35, x + 26 + k * 15, y + 1, 1, H - 2); for (let k = 0; k < 3; k++) A(c, P.u2, 0.35, x + 1, y + 8 + k * 9, W - 2, 1);
  for (let k = 0; k < 9; k++) R(c, P.r2, x + 20 + k * 6, y + 10 + Math.round(Math.sin(k * 0.7) * 3 + k * 1.2), 3, 1); R(c, P.r1, x + 74, y + 20, 4, 1); R(c, P.r1, x + 75, y + 19, 2, 3);
  for (const [a, b, q] of [[x + 18, y + 14, P.r2], [x + 50, y + 22, P.t1]]) { R(c, INK, a - 1, b, 12, 4); R(c, q, a, b, 10, 3); R(c, P.white, a + 3, b - 4, 4, 4); R(c, INK, a + 5, b - 7, 1, 3); }
  line(c, INK, x + 62, y + 5, x + 57, y + 16, 1); line(c, INK, x + 62, y + 5, x + 67, y + 16, 1); R(c, P.y2, x + 61, y + 3, 3, 3); mug(c, w - 14, s.ty + 6, 'navy');
});
add('side_log', 1, 1, 34, (c, w, d) => {                   // the log on its stand, open, a ribbon down the page
  shadow(c, 5, d - 7, 22, 6); rr(c, INK, 6, d - 9, 20, 7, 2); R(c, P.w2, 7, d - 8, 18, 4); R(c, INK, 13, d - 32, 6, 24); R(c, P.w2, 14, d - 32, 3, 23); R(c, P.w3, 14, d - 32, 1, 23);
  R(c, INK, 1, d - 50, 30, 20); R(c, P.w1, 2, d - 49, 28, 18); R(c, P.w3, 2, d - 49, 28, 1); R(c, P.c2, 3, d - 47, 26, 14); R(c, P.white, 4, d - 48, 11, 13); R(c, P.c4, 17, d - 48, 11, 13); R(c, P.c1, 15, d - 47, 2, 14); for (let k = 0; k < 5; k++) { R(c, P.s3, 5, d - 46 + k * 2, 8 - (k % 3), 1); if (k < 3) R(c, P.s3, 18, d - 46 + k * 2, 8 - (k % 2) * 2, 1); } R(c, P.r2, 22, d - 47, 2, 17);
});
add('side_helm', 2, 1, 44, (c, w, d) => {                  // a ship's wheel on its pedestal
  shadow(c, 14, d - 8, 38, 7); rr(c, INK, 18, d - 12, 28, 10, 2); R(c, P.w1, 19, d - 11, 26, 7); R(c, P.w3, 19, d - 11, 26, 1); R(c, INK, 26, d - 38, 12, 28); R(c, P.w2, 27, d - 38, 9, 27); R(c, P.w3, 27, d - 38, 2, 27);
  const cx = 32, cy = d - 44; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, x = Math.cos(a), y = Math.sin(a); line(c, INK, cx, cy, cx + x * 25, cy + y * 25, 5); } for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, x = Math.cos(a), y = Math.sin(a); line(c, P.w3, cx, cy, cx + x * 24, cy + y * 24, 3); line(c, P.w4, cx + x * 18, cy + y * 18 - 1, cx + x * 24, cy + y * 24 - 1, 1); }
  for (let y = -20; y <= 20; y++) for (let x = -20; x <= 20; x++) { const q = Math.hypot(x, y); if (q > 12.5 && q < 19) R(c, q > 18 || q < 13.5 ? INK : x + y < -8 ? P.w4 : x + y > 10 ? P.w2 : P.w3, cx + x, cy + y); } ell(c, cx, cy, 6, 6, INK); ell(c, cx, cy, 4.6, 4.6, (a, b) => (a + b < -0.3 ? P.y3 : P.y1));
}, { front: true });
add('side_barrels', 2, 1, 26, (c, w, d) => { for (const [x, y] of [[2, 0], [32, 2], [17, -6]]) { shadow(c, x + 2, d - 9 + y, 24, 6); const t = d - 40 + y; rr(c, INK, x, t, 28, 37, 5); rr(c, P.w2, x + 1, t + 1, 26, 35, 4); for (let k = 0; k < 5; k++) R(c, k < 2 ? P.w3 : P.w1, x + 5 + k * 5, t + 6, 1, 28); R(c, P.w3, x + 3, t + 7, 2, 24); for (const q of [11, 27]) { R(c, INK, x, t + q, 28, 5); R(c, P.s2, x + 1, t + q + 1, 26, 3); R(c, P.s4, x + 3, t + q + 1, 6, 1); } ell(c, x + 14, t + 5, 13, 5, INK); ell(c, x + 14, t + 5, 12, 4, (a, b, q) => (q > 0.85 ? P.w4 : P.w2)); } });
add('side_rope', 1, 1, 2, (c, w, d) => { shadow(c, 3, d - 8, 26, 7); for (let k = 0; k < 4; k++) { ell(c, 16, d - 9 - k * 4, 14 - k, 7 - k * 0.6, INK); ell(c, 16, d - 10 - k * 4, 13 - k, 6 - k * 0.6, (a, b, q) => (((a * 9 + b * 5) | 0) & 1 ? P.w4 : P.w3)); } ell(c, 16, d - 23, 5, 2.4, P.w1); });
add('side_hammock', 3, 1, 30, (c, w, d) => { shadow(c, 14, d - 8, w - 28, 6, 0.18); for (const x of [2, w - 8]) { R(c, INK, x, d - 48, 6, 46); R(c, P.w3, x + 1, d - 47, 3, 44); R(c, P.w4, x + 1, d - 47, 1, 44); } for (let x = 8; x < w - 8; x++) { const t = (x - 8) / (w - 16), y = d - 40 + Math.sin(t * Math.PI) * 20 | 0; if (t < 0.12 || t > 0.88) { R(c, P.w4, x, y, 1, 2); continue; } R(c, INK, x, y - 1, 1, 13); R(c, (x >> 3) & 1 ? P.c4 : P.t2, x, y, 1, 11); A(c, INK, 0.2, x, y + 7, 1, 4); } rr(c, P.white, 20, d - 32, 16, 8, 3); });
mount('side_manifest', 160, 54, 4, (c) => {                // every job waiting to sail, pinned under its ship
  board(c, 0, 0, 160, 54, 'walnut', '#b98a56'); for (let y = 4; y < 50; y += 5) for (let x = 4 + (y % 2) * 3; x < 156; x += 7) A(c, P.w1, 0.35, x, y);
  R(c, P.u1, 50, 4, 60, 11); centerText(c, 'SAILINGS', 0, 160, 7, P.white); const cs = [P.r2, P.t2, P.y1, P.u2, P.g2];
  for (let k = 0; k < 10; k++) { const x = 7 + (k % 5) * 30, y = 18 + (k / 5 | 0) * 17; sheet(c, x, y, 25, 14, k % 3 ? P.white : P.c4); R(c, cs[k % 5], x + 1, y + 1, 5, 11); for (let j = 0; j < 4; j++) R(c, P.s3, x + 8, y + 3 + j * 2, 13 - (j * k % 6), 1); R(c, INK, x + 11, y - 1, 3, 3); R(c, cs[(k + 2) % 5], x + 11, y - 1, 2, 2); }
  A(c, P.r2, 0.9, 98, 36, 14, 1); A(c, P.r2, 0.9, 111, 27, 1, 10);
}, { front: true });
mount('side_bell', 26, 34, 10, (c) => { R(c, INK, 0, 0, 26, 5); R(c, P.w3, 1, 1, 24, 3); R(c, INK, 11, 4, 4, 5); for (let y = 0; y < 18; y++) { const q = 5 + (y > 13 ? (y - 13) * 1.3 : y * 0.22) | 0; R(c, INK, 13 - q - 1, 8 + y, q * 2 + 2, 1); R(c, P.y1, 13 - q, 8 + y, q * 2, 1); R(c, P.y3, 13 - q + 1, 8 + y, 2, 1); R(c, P.y0, 13 + q - 3, 8 + y, 2, 1); } R(c, INK, 5, 25, 16, 2); ell(c, 13, 28, 3, 3, INK); R(c, P.w4, 13, 30, 1, 4); });
mount('side_tide', 34, 34, 8, (c) => { ell(c, 17, 17, 17, 17, INK); ell(c, 17, 17, 15.6, 15.6, P.y1); ell(c, 17, 17, 12.5, 12.5, (a, b) => (b > 0.12 + Math.sin(a * 6) * 0.08 ? P.u3 : P.c4)); for (let k = 0; k < 12; k++) R(c, INK, 16 + Math.cos(k * 0.5236) * 10.5, 16 + Math.sin(k * 0.5236) * 10.5, 2, 2); line(c, P.r2, 17, 17, 24, 11, 2); R(c, INK, 15, 15, 4, 4); });

// ---------------------------------------------------------------- the drafting hall
add('side_draft', 2, 1, 30, (c, w, d, o) => {              // one drafter's tilted board
  shadow(c, 6, d - 8, 52, 7); for (const x of [10, 48]) { line(c, INK, x, d - 26, x + (x < 30 ? -5 : 5), d - 4, 5); line(c, P.s3, x, d - 26, x + (x < 30 ? -5 : 5), d - 5, 3); } R(c, INK, 10, d - 13, 42, 4); R(c, P.s2, 10, d - 12, 42, 2);
  A(c, INK, 0.3, 3, d - 25, 60, 4); rr(c, INK, 0, d - 58, 64, 35, 2); R(c, P.w3, 1, d - 57, 62, 33); R(c, P.w4, 1, d - 57, 62, 1); sheet(c, 5, d - 54, 46, 26, P.white); if (o.blue) blueprint(c, 5, d - 54, 46, 26, o.seed || 1); else { const r = mulberry32((o.seed || 1) * 5); for (let k = 0; k < 4; k++) frame(c, P.s1, 9 + k * 10, d - 48 + (r() * 9 | 0), 8, 6); R(c, P.r2, 12, d - 33, 22, 1); }
  R(c, INK, 5, d - 40, 52, 4); R(c, P.y2, 6, d - 39, 50, 2); R(c, INK, 1, d - 26, 62, 4); R(c, P.w2, 2, d - 25, 60, 2); for (let k = 0; k < 3; k++) R(c, [P.r2, P.u2, INK][k], 54, d - 52 + k * 4, 6, 2); line(c, INK, 60, d - 57, 54, d - 70, 2); rr(c, INK, 42, d - 74, 14, 7, 2); R(c, P.g2, 43, d - 73, 12, 4); R(c, P.y3, 44, d - 69, 10, 1);
}, { seat: 'front' });
add('side_bigboard', 5, 2, 46, (c, w, d) => {              // the hall's big board: a whole system on one sheet
  shadow(c, 10, d - 9, w - 22, 8); for (const x of [16, w - 26]) { R(c, INK, x, d - 40, 10, 36); R(c, P.w2, x + 1, d - 40, 7, 34); R(c, P.w3, x + 1, d - 40, 2, 34); rr(c, INK, x - 8, d - 8, 26, 6, 2); R(c, P.w2, x - 7, d - 7, 24, 3); } R(c, INK, 22, d - 22, w - 46, 5); R(c, P.w2, 22, d - 21, w - 46, 3);
  A(c, INK, 0.3, 4, d - 32, w - 4, 5); rr(c, INK, 0, -42, w, d + 12, 3); R(c, P.w3, 1, -41, w - 2, d + 10); R(c, P.w4, 1, -41, w - 2, 2); R(c, P.w2, 1, d - 33, w - 2, 2); blueprint(c, 7, -34, w - 14, d - 4, 3, true);
  R(c, INK, 5, 6, w - 10, 6); R(c, P.y1, 6, 7, w - 12, 4); for (let x = 9; x < w - 8; x += 4) R(c, INK, x, 7, 1, (x >> 2) % 4 ? 1 : 2); R(c, INK, 0, d - 32, w, 7); R(c, P.w2, 1, d - 31, w - 2, 5); for (let k = 0; k < 6; k++) { R(c, [P.r2, P.y2, P.t2, P.u2, P.white, P.k1][k], 14 + k * 9, d - 33, 6, 3); } rr(c, P.white, w - 34, d - 34, 12, 5, 1);
}, { front: true });
add('side_chest', 3, 1, 30, (c, w, d) => { const s = slab(c, 0, d - 28, w, 24, 34, 'steel', { flat: true, r: 2 }); for (let k = 0; k < 5; k++) { const y = s.fy + 1 + k * 6; R(c, P.s1, 3, y, w - 6, 5); R(c, P.s3, 4, y + 1, w - 8, 3); R(c, P.y2, 14, y + 2, 8, 1); R(c, P.y2, w - 22, y + 2, 8, 1); R(c, P.white, (w >> 1) - 6, y + 1, 12, 2); } blueprint(c, 10, s.ty + 3, 40, 16, 2); sheet(c, 56, s.ty + 5, 26, 14); for (let k = 0; k < 3; k++) R(c, P.s3, 59, s.ty + 8 + k * 3, 18 - k * 4, 1); });
add('side_rolls', 1, 1, 30, (c, w, d) => { shadow(c, 4, d - 8, 24, 7); for (const [x, y, q] of [[7, -44, P.white], [13, -50, P.u3], [19, -42, P.c4], [10, -38, P.u4], [17, -36, P.white]]) { rr(c, INK, x, d + y, 7, 34, 2); R(c, q, x + 1, d + y + 1, 5, 32); A(c, INK, 0.2, x + 4, d + y + 1, 2, 32); R(c, INK, x + 2, d + y + 2, 3, 2); } rr(c, INK, 3, d - 26, 26, 22, 3); rr(c, P.w2, 4, d - 25, 24, 20, 2); for (let k = 0; k < 4; k++) R(c, P.w1, 4, d - 21 + k * 5, 24, 1); R(c, P.w4, 4, d - 25, 24, 1); });
add('side_model', 2, 2, 26, (c, w, d) => {                 // a system you can walk round: blocks, pipes and a light that says it works
  const s = slab(c, 2, 14, w - 4, d - 24, 20, 'white', { flat: true, r: 2 }), y = s.ty, b = (x, z, a, e, h, m) => slab(c, x, z, a, e, h, m, { flat: true, shadow: false, r: 1 }); A(c, P.u4, 0.5, 6, y + 3, w - 12, 34); for (let k = 0; k < 6; k++) A(c, P.u2, 0.3, 6 + k * 10, y + 3, 1, 34);
  line(c, P.y1, 15, y + 14, 46, y + 14, 2); line(c, P.y1, 32, y + 14, 32, y + 28, 2); line(c, P.t2, 14, y + 29, 50, y + 29, 2); b(8, y + 14, 13, 8, 12, 'blue'); b(27, y + 12, 12, 8, 20, 'coral'); b(44, y + 14, 12, 8, 9, 'teal'); b(10, y + 30, 12, 7, 7, 'gold'); b(40, y + 30, 14, 7, 11, 'plum'); R(c, INK, 31, y - 13, 4, 4); R(c, P.g4, 32, y - 12, 2, 2); R(c, P.white, 16, s.fy + 5, 32, 8); centerText(c, 'MODEL', 16, 32, s.fy + 7, P.u1);
});
mount('side_incident', 160, 54, 4, (c) => {                // designs that broke, and a red string to the part that went first
  board(c, 0, 0, 160, 54, 'oak', '#b98a56'); for (let y = 4; y < 50; y += 5) for (let x = 4 + (y % 2) * 3; x < 156; x += 7) A(c, P.w1, 0.35, x, y);
  const at = [[8, 7], [44, 5], [82, 9], [120, 6], [22, 30], [62, 31], [102, 30], [128, 31]]; at.forEach(([x, y], k) => { if (k % 3 === 2) { sheet(c, x, y, 22, 16, P.y3); for (let j = 0; j < 4; j++) R(c, P.w1, x + 3, y + 4 + j * 3, 14 - (j * 5 % 7), 1); } else { sheet(c, x - 1, y - 1, 28, 19); blueprint(c, x, y, 26, 17, k + 2); } });
  const pins = [[20, 15], [56, 13], [92, 17], [115, 38], [75, 40], [35, 39], [132, 14]]; for (let k = 1; k < pins.length; k++) line(c, P.r2, pins[k - 1][0], pins[k - 1][1], pins[k][0], pins[k][1], 1); for (const [x, y] of pins) { R(c, INK, x - 1, y - 1, 4, 4); R(c, P.r3, x, y, 2, 2); } for (const [x, y] of [[92, 17], [115, 38]]) for (let a = 0; a < 40; a++) R(c, P.r2, x + 1 + Math.cos(a / 6.4) * 9, y + 1 + Math.sin(a / 6.4) * 7, 1, 1);
}, { front: true });
mount('side_prints', 100, 40, 8, (c, o) => { for (let k = 0; k < 3; k++) { const x = k * 34, y = [2, 0, 4][k]; A(c, INK, 0.25, x + 2, y + 3, 31, 34); R(c, INK, x, y, 31, 34); blueprint(c, x + 1, y + 1, 29, 32, (o.seed || 1) + k); R(c, P.c4, x + 11, y - 1, 9, 4); } });
mount('side_teeth', 320, 26, 0, (c, o, env) => {           // the saw-tooth roof from below: glass that leans north
  for (let k = 0; k < 5; k++) { const x = k * 64; for (let i = 0; i < 24; i++) { const a = Math.round(i * 2.5); R(c, INK, x + a, i, 64 - a, 1); } for (let i = 1; i < 23; i++) { const a = Math.round(i * 2.5) + 3; R(c, env.night > 0.5 ? mix(P.u0, P.u1, i / 30) : mix(P.u4, P.white, i / 34), x + a, i, Math.max(0, 61 - a), 1); } for (let j = 1; j < 4; j++) R(c, P.s1, x + j * 16, 0, 2, Math.min(23, j * 6)); }
});

// ---------------------------------------------------------------- the switch house
add('side_levers', 5, 1, 34, (c, w, d) => {                // the lever frame: one for every set of points
  const s = slab(c, 0, d - 26, w, 20, 26, 'iron', { flat: true, r: 2 }); for (let k = 0; k < 5; k++) panel(c, 4 + k * 31, s.fy + 2, 28, s.fh - 4, matOf('iron')); R(c, P.y1, 3, s.fy - 1, w - 6, 1);
  const cs = [P.r2, P.r2, P.u3, P.y2, P.g3, P.white, P.r2, P.u3, P.y2, P.g3, P.r2, P.white, P.u3, P.y2]; for (let k = 0; k < 14; k++) { const x = 10 + k * 10.6 | 0, p = hash2(k, 7) % 3 === 0, y = p ? s.ty - 14 : s.ty - 22; R(c, P.s0, x - 2, s.ty + 6, 7, 8); R(c, INK, x, y, 4, s.ty + 12 - y); R(c, P.s4, x + 1, y + 6, 1, s.ty + 5 - y); R(c, INK, x - 1, y - 1, 6, 9); R(c, cs[k], x, y, 4, 7); R(c, P.white, x, y + 1, 1, 4); R(c, P.white, x - 1, s.ty + 16, 6, 3); }
}, { seat: 'front' });
add('side_printer', 2, 1, 26, (c, w, d) => {               // the teleprinter, a night's log folding itself on the floor
  shadow(c, 4, d - 8, 54, 7); R(c, INK, 6, d - 22, 5, 20); R(c, P.s2, 7, d - 22, 3, 19); R(c, INK, 53, d - 22, 5, 20); R(c, P.s2, 54, d - 22, 3, 19); slab(c, 2, d - 26, 60, 18, 20, 'teal', { flat: true, shadow: false, r: 3 });
  R(c, INK, 10, d - 52, 44, 9); R(c, P.s0, 11, d - 51, 42, 7); R(c, P.c4, 16, d - 66, 32, 19); R(c, P.white, 16, d - 66, 31, 18); for (let k = 0; k < 7; k++) R(c, k === 4 ? P.r2 : P.s2, 19, d - 64 + k * 2, 12 + (k * 7 % 14), 1); for (let r = 0; r < 2; r++) for (let k = 0; k < 9; k++) { R(c, INK, 11 + k * 5, d - 40 + r * 5, 4, 4); R(c, P.c4, 12 + k * 5, d - 40 + r * 5, 2, 2); }
  for (let k = 0; k < 4; k++) { R(c, P.c2, 17 + (k & 1) * 3, d - 6 - k * 3, 28, 4); R(c, P.white, 17 + (k & 1) * 3, d - 6 - k * 3, 28, 2); } R(c, P.r2, 57, d - 40, 3, 3);
}, { front: true });
add('side_cards', 3, 1, 44, (c, w, d) => { const s = slab(c, 0, d - 26, w, 22, 48, 'oak', { r: 2, seed: 4 }), m = matOf('oak'); for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) { const x = 4 + k * 15, y = s.fy + 1 + r * 11, open = r === 1 && k === 3; panel(c, x, y, 14, 10, m); R(c, P.white, x + 3, y + 2, 8, 3); R(c, P.y2, x + 5, y + 7, 4, 1); if (open) { R(c, INK, x - 1, y + 1, 16, 12); R(c, m.l, x, y + 2, 14, 4); R(c, P.white, x + 1, y + 1, 12, 3); R(c, m.b, x, y + 6, 14, 6); R(c, P.white, x + 3, y + 7, 8, 3); } } R(c, P.g1, 8, s.ty + 3, 18, 12); R(c, P.g2, 8, s.ty + 3, 18, 1); paper(c, 34, s.ty + 4, 12, 12, { head: P.y1 }); mug(c, w - 16, s.ty + 5, 'coral'); });
add('side_bench', 4, 1, 26, (c, w, d) => {                 // the wiring bench: connectors, a meter, coils of cable
  const s = slab(c, 0, d - 28, w, 24, 24, 'honey', { r: 2, seed: 7 }); R(c, INK, 28, s.fy + 1, w - 56, s.fh); panel(c, 4, s.fy + 1, 22, s.fh - 1, matOf('honey'), { knob: P.y2 }); panel(c, w - 26, s.fy + 1, 22, s.fh - 1, matOf('honey'), { knob: P.y2 }); for (const [x, q] of [[14, P.r2], [30, P.t2], [46, P.y2]]) { ell(c, x, s.ty + 11, 7, 5, INK); ell(c, x, s.ty + 10, 6, 4, (a, b, k) => (k < 0.4 ? P.w3 : q)); }
  rr(c, INK, 60, s.ty + 2, 18, 15, 2); R(c, P.y1, 61, s.ty + 3, 16, 13); R(c, P.g4, 63, s.ty + 5, 12, 4); R(c, INK, 65, s.ty + 6, 6, 1); for (let k = 0; k < 3; k++) R(c, INK, 63 + k * 5, s.ty + 12, 3, 2); line(c, P.r2, 78, s.ty + 14, 96, s.ty + 7, 1); line(c, INK, 78, s.ty + 15, 98, s.ty + 14, 1); for (let k = 0; k < 4; k++) { R(c, INK, 98 + (k % 2) * 12, s.ty + 4 + (k >> 1) * 8, 9, 6); R(c, P.s3, 99 + (k % 2) * 12, s.ty + 5 + (k >> 1) * 8, 7, 3); }
}, { seat: 'front' });
export const SIGNALS = { cols: 26, rows: 4, x: 11, y: 18, dx: 11.6, dy: 8 };   // the lamps on the signal board, art pixels
mount('side_signals', 320, 56, 3, (c) => {                 // a lamp for every circuit; the scene lights them
  board(c, 0, 0, 320, 56, 'iron', P.ink2 || INK); R(c, P.y1, 5, 14, 310, 1); text(c, 'SWITCH HOUSE', 12, 6, P.y2); text(c, 'EVERY LINE IN THE YARD', 316 - textW('EVERY LINE IN THE YARD') - 4, 6, P.s3);
  const S = SIGNALS; for (let r = 0; r < S.rows; r++) for (let k = 0; k < S.cols; k++) { const x = S.x + k * S.dx | 0, y = S.y + r * S.dy; if (k % 6 !== 5) R(c, P.s0, x + 6, y + 2, 6, 1); R(c, INK, x - 1, y - 1, 8, 7); R(c, P.s1, x, y, 6, 5); R(c, P.s0, x + 1, y + 1, 4, 3); }
}, { front: true, glow: true });
mount('side_patch', 128, 54, 4, (c) => {                   // jacks, and cables between them
  board(c, 0, 0, 128, 54, 'steel', P.s0); text(c, 'PATCH', 6, 5, P.y2); for (let r = 0; r < 4; r++) { R(c, P.s1, 5, 13 + r * 10, 118, 7); for (let k = 0; k < 14; k++) { R(c, INK, 8 + k * 8, 14 + r * 10, 5, 5); R(c, P.y1, 9 + k * 8, 15 + r * 10, 3, 3); R(c, INK, 10 + k * 8, 16 + r * 10, 1, 1); } }
  for (const [col, a, b, e, f] of [[P.r2, 2, 0, 7, 2], [P.t3, 4, 1, 11, 3], [P.y2, 9, 0, 3, 3], [P.g3, 12, 2, 8, 1], [P.u3, 0, 2, 5, 3], [P.k1, 13, 0, 10, 2]]) { const x0 = 10 + a * 8, y0 = 16 + b * 10, x1 = 10 + e * 8, y1 = 16 + f * 10, n = 60; for (let k = 0; k <= n; k++) { const t = k / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 9; A(c, INK, 0.4, x + 1, y + 2, 2, 2); R(c, col, x, y, 2, 2); } R(c, INK, x0 - 2, y0 - 2, 5, 5); R(c, col, x0 - 1, y0 - 1, 3, 3); R(c, INK, x1 - 2, y1 - 2, 5, 5); R(c, col, x1 - 1, y1 - 1, 3, 3); }
}, { front: true });
mount('side_track', 128, 48, 6, (c) => {                   // the yard from above: roads, points, and what stands on them
  board(c, 0, 0, 128, 48, 'char', P.u0); text(c, 'TRACKS', 6, 5, P.u3); for (let k = 0; k < 4; k++) { const y = 15 + k * 8; R(c, P.s3, 18 + k * 5, y, 100 - k * 9, 1); line(c, P.s3, 6, 27, 18 + k * 5, y, 1); R(c, [P.g3, P.r3, P.g3, P.y2][k], 22 + k * 5, y - 2, 3, 3); } for (const [x, y, w, q] of [[52, 13, 26, P.y1], [70, 21, 18, P.t2], [44, 29, 34, P.r2], [74, 37, 14, P.u3]]) { R(c, INK, x - 1, y, w + 2, 5); for (let k = 0; k < w; k += 9) R(c, q, x + k, y + 1, 8, 3); }
}, { glow: true });
