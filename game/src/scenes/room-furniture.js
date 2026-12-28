// Furniture and wall pieces for Harbor Park's homes and shops (scenes/room-shops.js, room-home.js), beside what the company
// floors already have. Same rules as art/hd/furniture.js and mounts.js; the shelf and the medal case show what you've earned.
import { P, INK, R, A, mix, ell, rr, slab, panel, board, shadow, text, centerText, matOf, mulberry32, frame } from '../art/hd/kit.js';
import { add } from '../art/hd/furniture.js';
import { mount } from '../art/hd/mounts.js';
import { drawMedal } from '../art/people/medal-art.js';
import { drawBadge, BADGE_W, BADGE_H } from '../art/people/badge-art.js';

const CRUST = [mix(P.w2, P.y0, 0.5), mix(P.w3, P.y1, 0.45), mix(P.w4, P.y2, 0.4), mix(P.w4, P.y3, 0.55)];
// a loaf, w wide: round top, two slashes
const loaf = (c, x, y, w = 13, h = 8) => { rr(c, P.w0, x, y, w, h, 3); rr(c, CRUST[1], x + 1, y + 1, w - 2, h - 2, 2); R(c, CRUST[2], x + 2, y + 1, w - 4, 2); R(c, CRUST[3], x + 3, y + 1, w - 7, 1); for (let k = 3; k < w - 3; k += 4) { R(c, CRUST[0], x + k, y + 2, 1, 3); R(c, CRUST[3], x + k + 1, y + 2, 1, 2); } };
const bun = (c, x, y) => { ell(c, x + 4, y + 3.5, 4, 3.5, P.w0); ell(c, x + 4, y + 3, 3.2, 2.7, CRUST[1]); R(c, CRUST[3], x + 2, y + 1, 3, 1); };
const pretzel = (c, x, y) => { ell(c, x + 5, y + 4, 5.5, 4.5, (dx, dy, d) => (d > 0.55 ? (d > 0.9 ? P.w0 : CRUST[0]) : null)); R(c, CRUST[0], x + 4, y + 2, 2, 5); R(c, P.white, x + 1, y + 2, 1, 1); R(c, P.white, x + 8, y + 5, 1, 1); };
const FLOWERS = [[P.r3, P.y2], [P.y2, P.w3], [P.k0, P.y3], [P.p1, P.y3], [P.white, P.y1], [P.o3 || P.y1, P.w2]];
const bloom = (c, x, y, q) => { const [a, b] = FLOWERS[q % FLOWERS.length]; R(c, a, x, y - 1, 3, 5); R(c, a, x - 1, y, 5, 3); R(c, mix(a, P.white, 0.45), x, y - 1, 2, 1); R(c, b, x + 1, y + 1, 1, 1); };

/* ---------------------------------------------------------------- the bakery */
add('hill_oven', 4, 1, 86, (c, w, d) => {                  // the brick oven: an arched mouth with loaves in the glow, wood under it
  const y0 = d - 112; shadow(c, 2, d - 6, w - 4, 8); const r = mulberry32(5), B = matOf('brick'); R(c, INK, 0, y0 + 20, w, 90); R(c, B.b, 1, y0 + 21, w - 2, 88);
  for (let y = 0; y < 88; y++) for (let x = 1; x < w - 1; x++) { const row = y >> 3, lx = (x + (row & 1) * 8) % 16; if (lx === 0 || y % 8 === 7) { R(c, B.d, x, y0 + 21 + y); } else if (lx === 1) { const q = (row * 7 + ((x + (row & 1) * 8) >> 4) * 5) % 6; R(c, q === 0 ? B.l : q < 3 ? mix(B.b, B.s, 0.5) : B.b, x, y0 + 21 + y, Math.min(15, w - 1 - x), 1); if (y % 8 === 0) R(c, mix(B.l, P.white, 0.1), x, y0 + 21 + y, Math.min(14, w - 1 - x), 1); } }
  R(c, INK, 40, 0 + y0 - 6, 48, 28); R(c, B.s, 41, y0 - 5, 46, 26); for (let y = 0; y < 26; y += 6) R(c, B.d, 41, y0 - 5 + y, 46, 1); R(c, B.l, 41, y0 - 5, 46, 1);                                   // the flue
  slab(c, -2, y0 + 50, w + 4, 8, 6, 'steel', { shadow: false, flat: true });
  const cx = w >> 1, my = y0 + 88; ell(c, cx, my, 37, 31, (dx, dy, q) => (dy > 0 ? null : q > 0.86 ? (Math.floor(Math.atan2(dy, dx) * 6) % 2 ? P.s3 : P.s4) : q > 0.82 ? INK : mix(P.r1, P.y2, Math.max(0, 0.75 - q)))); R(c, INK, cx - 31, my, 62, 2); R(c, P.y2, cx - 24, my - 4, 48, 3); R(c, P.y3, cx - 14, my - 5, 28, 2);
  for (const [x, y] of [[cx - 24, my - 13], [cx - 7, my - 15], [cx + 10, my - 13]]) loaf(c, x, y, 15, 9); A(c, P.y2, 0.25, cx - 30, my - 18, 60, 18);
  R(c, P.s1, cx - 33, my + 2, 66, 4); R(c, P.s4, cx - 33, my + 2, 66, 1);
  R(c, INK, cx - 28, my + 9, 56, 13); for (let k = 0; k < 9; k++) { ell(c, cx - 23 + k * 6, my + 16, 3.4, 3.6, P.w1); ell(c, cx - 23 + k * 6, my + 15.6, 2.4, 2.5, k % 2 ? P.w4 : P.w3); }
  for (let k = 0; k < 6; k++) A(c, INK, 0.12, r() * w | 0, y0 + 24 + r() * 60 | 0, 10, 2);
}, { glow: [64, -30, 1.6] });
add('hill_racks', 3, 1, 70, (c, w, d, o) => {              // bread on open shelves, each kind on its own board
  const m = matOf('oak'), y0 = d - 94; shadow(c, 2, d - 6, w - 4, 7); R(c, m.o, 0, y0, w, 92); R(c, m.d, 3, y0 + 3, w - 6, 86); R(c, m.b, 1, y0 + 1, w - 2, 4); R(c, m.h, 1, y0 + 1, w - 2, 1); for (const x of [1, w - 4]) { R(c, m.b, x, y0 + 4, 3, 86); R(c, m.l, x, y0 + 4, 1, 86); }
  for (let j = 0; j < 4; j++) { const y = y0 + 22 + j * 21; for (let k = 0; k < (j === 1 ? 9 : j === 3 ? 7 : 6); k++) { if ((k * 3 + j * 5 + (o.seed || 0)) % 11 === 0) continue; if (j === 1) bun(c, 6 + k * 9.5 | 0, y - 7); else if (j === 3) pretzel(c, 6 + k * 12, y - 9); else loaf(c, 5 + k * 14.5 | 0, y - (j ? 9 : 10), 13, j ? 9 : 10); } R(c, m.o, 3, y, w - 6, 5); R(c, m.l, 3, y, w - 6, 2); R(c, m.h, 3, y, w - 6, 1); R(c, P.c4, 12 + j * 9, y + 1, 12, 4); R(c, P.s1, 14 + j * 9, y + 2, 8, 1); }
});
add('hill_counter', 5, 1, 34, (c, w, d) => {               // the counter: buns under glass, a till, paper bags
  const s = slab(c, 0, d - 28, w, 24, 28, 'cream', { top: 'honey', r: 3 }); for (let k = 0; k < 5; k++) panel(c, 4 + k * 31, s.fy + 1, 28, s.fh - 2, matOf('cream')); R(c, P.t1, 1, s.fy + s.fh - 1, w - 2, 2);
  R(c, INK, 8, s.ty - 14, 86, 27); A(c, P.u4, 0.9, 9, s.ty - 13, 84, 25); R(c, P.s3, 9, s.ty - 1, 84, 1); for (let k = 0; k < 8; k++) (k % 3 === 2 ? pretzel : bun)(c, 12 + k * 10, s.ty - 9); for (let k = 0; k < 5; k++) loaf(c, 12 + k * 16, s.ty + 2, 14, 9); A(c, P.white, 0.4, 13, s.ty - 12, 2, 23); A(c, P.white, 0.3, 58, s.ty - 12, 3, 23); frame(c, P.y1, 8, s.ty - 14, 86, 27);
  R(c, INK, 106, s.ty - 12, 22, 20); R(c, P.t1, 107, s.ty - 11, 20, 13); R(c, P.t3, 109, s.ty - 9, 16, 5); for (let k = 0; k < 6; k++) R(c, P.c4, 109 + (k % 3) * 6, s.ty + 3 + (k > 2 ? 2 : 0), 4, 1);
  for (const [x, y] of [[136, 0], [143, 3]]) { R(c, INK, x, s.ty - 12 + y, 12, 17); R(c, P.w4, x + 1, s.ty - 11 + y, 10, 15); R(c, P.c3, x + 1, s.ty - 11 + y, 10, 2); R(c, P.w3, x + 9, s.ty - 9 + y, 1, 12); }
});
add('hill_table', 3, 1, 26, (c, w, d) => {                 // the work table: dough, a rolling pin, flour everywhere
  const s = slab(c, 0, 0, w, 28, 20, 'ash', { r: 2, seed: 4 }); R(c, INK, 8, s.fy + 3, w - 16, s.fh - 2); const r = mulberry32(12); for (let k = 0; k < 40; k++) A(c, P.white, 0.7, 6 + r() * (w - 14) | 0, s.ty + 2 + r() * 20 | 0, 1 + r() * 4 | 0, 1);
  for (const [x, y] of [[14, 8], [30, 6], [20, 17]]) { ell(c, x + 6, s.ty + y, 7, 5, P.c1); ell(c, x + 6, s.ty + y - 1, 6, 4, P.c4); R(c, P.white, x + 3, s.ty + y - 4, 5, 1); } R(c, INK, 50, s.ty + 10, 38, 7); R(c, P.w4, 55, s.ty + 11, 28, 5); R(c, P.y3, 55, s.ty + 11, 28, 1); R(c, P.w2, 51, s.ty + 12, 4, 3); R(c, P.w2, 83, s.ty + 12, 4, 3);
  R(c, INK, 66, s.ty - 10, 16, 14); R(c, P.u3, 67, s.ty - 9, 14, 12); R(c, P.white, 67, s.ty - 9, 14, 3); R(c, P.u4, 67, s.ty - 6, 2, 8);
});
add('hill_flour', 2, 1, 26, (c, w, d) => {                 // flour sacks, one open with the scoop in it
  shadow(c, 4, d - 8, w - 8, 8); for (const [x, y, t] of [[4, -44, 'RYE'], [32, -46, 'WHEAT'], [18, -30, 'FLOUR']]) { rr(c, P.w0, x, d + y, 27, 27, 5); rr(c, P.c3, x + 1, d + y + 1, 25, 25, 4); R(c, P.white, x + 4, d + y + 2, 15, 1); R(c, P.c1, x + 22, d + y + 5, 3, 18); R(c, P.c2, x + 3, d + y + 22, 20, 2); centerText(c, t, x, 27, d + y + 11, P.r1); R(c, P.r2, x + 5, d + y + 18, 17, 1); }
  ell(c, 31, d - 28, 10, 3, P.c1); ell(c, 31, d - 28.5, 8.5, 2.2, P.white); R(c, INK, 34, d - 36, 3, 8); R(c, P.s4, 34, d - 35, 2, 7);
});

/* ---------------------------------------------------------------- the flower shop */
add('pond_buckets', 3, 1, 34, (c, w, d, o) => {            // zinc buckets, one kind to a bucket
  shadow(c, 3, d - 7, w - 6, 8); const seed = o.seed || 0;
  for (const [i, x] of [2, 33, 64].entries()) { const y = d - 26, q = seed + i; for (let k = 0; k < 9; k++) { const a = x + 3 + (k * 7) % 23, b = y - 16 + (k * 5) % 13; R(c, k % 2 ? P.g2 : P.g3, a + 1, b + 3, 1, y - b); R(c, P.g1, a - 1, b + 9, 2, 3); } for (let k = 0; k < 9; k++) bloom(c, x + 2 + (k * 7) % 23, y - 16 + (k * 5) % 13, q); for (let k = 0; k < 20; k++) { const e = k * 0.18 | 0; R(c, INK, x + e, y + k, 29 - 2 * e, 1); R(c, k < 2 ? P.s5 : k > 16 ? P.s2 : P.s3, x + 1 + e, y + k, 27 - 2 * e, 1); R(c, P.s5, x + 4 + e, y + k, 2, 1); R(c, P.s2, x + 22 - e, y + k, 3, 1); } R(c, P.s2, x + 2, y + 6, 25, 1); R(c, INK, x + 4, y + 19, 21, 1); }
});
add('pond_bench', 5, 1, 34, (c, w, d) => {                 // the binding bench: stems, ribbon, a half made bunch
  const s = slab(c, 0, d - 30, w, 26, 26, 'green', { top: 'honey', r: 3 }); for (let k = 0; k < 4; k++) panel(c, 5 + k * 38, s.fy + 1, 35, s.fh - 2, matOf('green'), { knob: P.y2 });
  for (let k = 0; k < 7; k++) { R(c, k % 2 ? P.g2 : P.g1, 12 + k * 2, s.ty + 6 + (k % 3), 26, 1); bloom(c, 36 + (k % 3) * 4, s.ty + 3 + k * 2, k); } R(c, P.c4, 60, s.ty + 2, 26, 18); R(c, P.w3, 60, s.ty + 2, 26, 1); for (let k = 0; k < 6; k++) bloom(c, 62 + (k % 3) * 6, s.ty + 2 + (k >> 1) * 4, k + 1); R(c, P.r2, 68, s.ty + 15, 10, 2);
  for (const [x, q] of [[98, P.r3], [108, P.y2], [118, P.u3]]) { ell(c, x + 4, s.ty + 10, 5, 5, INK); ell(c, x + 4, s.ty + 10, 4, 4, q); ell(c, x + 4, s.ty + 10, 1.6, 1.6, P.c4); } for (let k = 0; k < 4; k++) { R(c, P.g2, 134 + k * 3, s.ty - 12, 1, 8); bloom(c, 132 + k * 4, s.ty - 17 + (k % 2) * 4, k + 2); } R(c, INK, 132, s.ty - 6, 14, 18); R(c, P.u4, 133, s.ty - 5, 12, 16); R(c, mix(P.u4, P.t2, 0.4), 133, s.ty + 1, 12, 10); A(c, P.white, 0.6, 134, s.ty - 5, 2, 15);
});
add('pond_stand', 2, 1, 58, (c, w, d, o) => {              // a stepped stand of pots
  shadow(c, 3, d - 6, w - 6, 7); const m = matOf('white'); for (let j = 0; j < 3; j++) { const y = d - 60 + j * 19, x = 10 - j * 4, W = w - 2 * x; for (const q of [x, x + W - 3]) R(c, m.s, q, y, 3, d - 6 - y); for (let k = 0; k < 3 + (j > 1 ? 1 : 0); k++) { const a = x + 2 + k * 15; ell(c, a + 5, y - 13, 6.5, 6, (dx, dy, q) => (q > 0.85 ? P.g0 : dx + dy < -0.4 ? P.g4 : P.g2)); bloom(c, a + 2, y - 16, k + j + (o.seed || 0)); bloom(c, a + 7, y - 13, k + j + 2 + (o.seed || 0)); R(c, P.r0, a, y - 9, 11, 9); R(c, P.r2, a + 1, y - 9, 9, 7); R(c, P.r3, a, y - 9, 11, 2); } R(c, INK, x, y, W, 5); R(c, m.l, x + 1, y, W - 2, 3); R(c, m.h, x + 1, y, W - 2, 1); }
});

/* ---------------------------------------------------------------- your home */
add('home_bed', 3, 3, 26, (c, w, d, o) => {                // a wide bed, its head against the wall, a patched quilt
  shadow(c, 2, d - 10, w - 4, 10); const m = matOf('oak'), Q = [P.t2, P.y2, P.r3, P.u3, P.c4, P.g3]; R(c, m.o, 0, -24, w, 40); R(c, m.b, 1, -23, w - 2, 38); R(c, m.h, 1, -23, w - 2, 1); for (let k = 0; k < 3; k++) panel(c, 5 + k * 29, -19, 27, 22, m);
  rr(c, INK, 1, 0, w - 2, d - 6, 3); R(c, P.white, 2, 1, w - 4, 26); R(c, P.s5, 2, 24, w - 4, 3); for (const x of [8, 51]) { rr(c, P.s3, x, 3, 37, 17, 4); rr(c, P.white, x + 1, 3, 35, 15, 4); R(c, P.s5, x + 5, 15, 27, 1); }
  for (let j = 0; j < 4; j++) for (let k = 0; k < 6; k++) { const x = 2 + k * 15.4 | 0, y = 27 + j * 12, q = Q[(k * 2 + j * 3 + (o.seed || 0)) % 6]; R(c, q, x, y, 16, 12); R(c, mix(q, P.white, 0.3), x, y, 16, 1); R(c, mix(q, INK, 0.2), x, y + 11, 16, 1); if ((k + j) % 2) R(c, mix(q, P.white, 0.45), x + 6, y + 4, 4, 4); } R(c, P.white, 2, 25, w - 4, 4); R(c, P.s4, 2, 29, w - 4, 1);
  R(c, mix(P.t2, INK, 0.35), 2, 75, w - 4, 8); R(c, m.o, 1, d - 13, w - 2, 9); R(c, m.b, 2, d - 12, w - 4, 6); R(c, m.h, 2, d - 12, w - 4, 1);
}, { solid: [0, 0, 3, 2.7] });
add('home_wardrobe', 2, 1, 74, (c, w, d) => {              // the wardrobe, one door a mirror
  const m = matOf('teal'), y0 = d - 98; shadow(c, 2, d - 6, w - 4, 7); R(c, m.o, 1, y0, w - 2, 95); R(c, m.b, 2, y0 + 1, w - 4, 92); R(c, m.l, 0, y0, w, 5); R(c, m.h, 0, y0, w, 1); R(c, m.o, 0, y0 + 5, w, 1); panel(c, 5, y0 + 10, 25, 74, m); R(c, P.y2, 27, y0 + 46, 2, 7);
  R(c, m.d, 33, y0 + 10, 26, 74); R(c, P.y1, 34, y0 + 11, 24, 72); R(c, P.u4, 36, y0 + 13, 20, 68); R(c, mix(P.u4, P.white, 0.5), 36, y0 + 13, 20, 30); for (let k = 0; k < 18; k++) { A(c, P.white, 0.8, 38 + k, y0 + 44 - k, 1, 5); A(c, P.white, 0.6, 38 + k, y0 + 62 - k, 1, 2); } R(c, m.d, 2, d - 9, w - 4, 3);
});
add('home_kitchen', 4, 1, 40, (c, w, d) => {               // stove, sink, a kettle on, a bowl of lemons
  const s = slab(c, 0, d - 28, w, 24, 30, 'white', { top: 'oak', r: 2 }); for (const x of [42, 70, 98]) panel(c, x, s.fy + 1, 26, s.fh - 2, matOf('sky'), { knob: P.y2 }); R(c, INK, 4, s.fy, 34, s.fh + 1); R(c, P.s2, 5, s.fy + 1, 32, s.fh - 1); R(c, P.u0, 8, s.fy + 7, 26, 11); R(c, P.y1, 9, s.fy + 15, 24, 2); for (let k = 0; k < 4; k++) R(c, P.r3, 8 + k * 7, s.fy + 3, 3, 2);
  R(c, INK, 4, s.ty + 1, 34, 19); R(c, P.s1, 5, s.ty + 2, 32, 17); for (const [x, y] of [[13, 7], [29, 7], [13, 15], [29, 15]]) ell(c, x, s.ty + y, 5, 3, P.ink2); ell(c, 14, s.ty - 1, 9, 7, INK); ell(c, 14, s.ty - 1.5, 8, 6, P.r2); R(c, P.r3, 9, s.ty - 5, 5, 1); R(c, INK, 10, s.ty - 12, 9, 2); R(c, INK, 9, s.ty - 11, 2, 5); R(c, INK, 18, s.ty - 11, 2, 5); R(c, P.r2, 22, s.ty - 4, 5, 2);
  R(c, INK, 52, s.ty + 4, 30, 14); R(c, P.s4, 53, s.ty + 5, 28, 12); R(c, P.s2, 55, s.ty + 7, 24, 9); R(c, INK, 66, s.ty - 9, 3, 13); R(c, P.s5, 67, s.ty - 9, 1, 12); R(c, INK, 66, s.ty - 9, 9, 3); ell(c, 105, s.ty + 9, 12, 6, INK); ell(c, 105, s.ty + 8, 11, 5, P.u3); for (const [x, y] of [[99, 3], [106, 2], [103, 6], [110, 5]]) { ell(c, x, s.ty + y, 4, 3.2, P.y0); ell(c, x, s.ty + y - 0.6, 3.2, 2.4, P.y3); }
});
add('home_cat', 1, 1, 6, (c, w, d, o) => {                 // the cat, asleep; it has always lived here
  const a = o.m === 'grey' ? [P.s1, P.s3, P.s4] : [P.w2, mix(P.w4, P.y1, 0.4), P.y2]; shadow(c, 5, d - 11, 20, 6); ell(c, 15, d - 13, 12, 8, INK); ell(c, 15, d - 13.5, 11, 7, a[1]); ell(c, 14, d - 16, 8, 4, a[2]); for (let k = 0; k < 4; k++) R(c, a[0], 10 + k * 4, d - 20 + (k % 2), 2, 4); ell(c, 7, d - 11, 5.5, 4.6, INK); ell(c, 7, d - 11, 4.6, 3.8, a[1]); R(c, INK, 2, d - 17, 3, 4); R(c, a[1], 3, d - 16, 1, 3); R(c, INK, 9, d - 17, 3, 4); R(c, a[1], 10, d - 16, 1, 3); R(c, INK, 4, d - 11, 2, 1); R(c, INK, 8, d - 11, 2, 1); R(c, P.k1, 6, d - 9, 1, 1); ell(c, 21, d - 8, 7, 2.6, INK); ell(c, 21, d - 8.4, 6, 1.7, a[0]);
}, { solid: [0.15, 0.45, 0.7, 0.4] });
// Your medals, each on its own hook; an empty place shows what is still to come. o.medals: [{ id, got }]
mount('home_medals', 184, 56, 3, (c, o) => {
  board(c, 0, 0, 184, 56, 'walnut', P.u0, { b: 3 }); R(c, mix(P.u0, P.p0, 0.4), 4, 4, 176, 48); const list = o.medals || [], [mx, mc] = small(BADGE_W, BADGE_H);   // six craft badges and five medals above, fifteen below
  list.slice(0, 26).forEach((m, i) => {
    mc.clearRect(0, 0, BADGE_W, BADGE_H); if (m.craft) { drawBadge(mc, m.id, 0, 0, { level: m.lv || 1, locked: !m.got }); half(c, mx, 0, 0, BADGE_W, BADGE_H, 6 + i * 18, 6); return; }
    const top = i < 11, x = top ? 118 + (i - 6) * 12 : 5 + (i - 11) * 11.6; drawMedal(mc, m.id, 0, 0, { locked: !m.got }); half(c, mx, 4, 0, 24, 40, Math.round(x), top ? 5 : 30);
  });
  A(c, P.white, 0.09, 5, 5, 50, 46); A(c, P.white, 0.06, 60, 5, 12, 46); R(c, P.y1, 72, 53, 40, 2);
});
// The shelf for what the shops gave you. o.keeps: [{ id, got, gold }]
mount('home_keeps', 124, 34, 14, (c, o) => {
  const m = matOf('oak'), at = [10, 40, 70, 98], K = o.keeps || [];
  K.forEach((k, i) => {
    const x = at[i], y = 25; if (!k.got) { A(c, INK, 0.16, x, y - 2, 16, 2); A(c, INK, 0.1, x + 2, y - 12, 12, 10); return; }
    if (k.id === 'mug') { R(c, INK, x, y - 13, 13, 13); R(c, P.u2, x + 1, y - 12, 11, 11); R(c, P.u4, x + 1, y - 12, 2, 10); R(c, P.w1, x + 1, y - 12, 11, 2); R(c, INK, x + 13, y - 10, 4, 1); R(c, INK, x + 16, y - 10, 1, 6); R(c, INK, x + 13, y - 5, 4, 1); }
    if (k.id === 'loaf') { loaf(c, x + 1, y - 13, 18, 10); R(c, INK, x, y - 7, 20, 7); R(c, P.s3, x + 1, y - 6, 18, 5); R(c, P.s5, x + 1, y - 6, 18, 1); R(c, P.s1, x + 12, y - 4, 3, 2); }
    if (k.id === 'book') { for (const [a, b, q] of [[0, 14, P.r2]]) { R(c, INK, x + a, y - 17, b, 17); R(c, q, x + a + 1, y - 16, b - 2, 15); R(c, mix(q, P.white, 0.3), x + a + 1, y - 16, 1, 15); R(c, P.y2, x + a + 4, y - 13, 7, 1); R(c, P.y2, x + a + 4, y - 11, 5, 1); } R(c, P.c4, x + 8, y - 20, 2, 5); }
    if (k.id === 'stem') { R(c, INK, x + 3, y - 12, 8, 12); R(c, P.u4, x + 4, y - 8, 6, 7); R(c, mix(P.u4, P.t2, 0.4), x + 4, y - 5, 6, 4); R(c, P.g2, x + 6, y - 19, 1, 13); R(c, P.g3, x + 7, y - 15, 3, 1); bloom(c, x + 5, y - 23, 1); }
    if (k.gold) { R(c, P.y1, x + 4, y + 1, 9, 5); R(c, P.y3, x + 5, y + 2, 7, 1); }
  });
  R(c, m.o, 0, 25, 124, 7); R(c, m.h, 1, 26, 122, 1); R(c, m.l, 1, 27, 122, 2); R(c, m.s, 1, 29, 122, 2); K.forEach((k, i) => { if (k.gold) { R(c, P.y0, at[i] + 2, 27, 11, 4); R(c, P.y3, at[i] + 3, 28, 9, 1); } }); for (const x of [14, 104]) { R(c, m.o, x, 32, 5, 4); R(c, m.b, x + 1, 32, 3, 3); } A(c, INK, 0.25, 4, 33, 118, 3);
});
// A picture brought down to half size by its middle colour, so the ribbon and the disc stay clear.
function half(c, cv, sx, sy, w, h, x, y) {
  const d = cv.getContext('2d').getImageData(sx, sy, w, h).data;
  for (let b = 0; b < h; b += 2) for (let a = 0; a < w; a += 2) { let r = 0, g = 0, q = 0, n = 0; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const k = ((b + j) * w + a + i) * 4; const al = d[k + 3] / 255; r += d[k] * al; g += d[k + 1] * al; q += d[k + 2] * al; n += al; } if (n > 1) { c.fillStyle = `rgba(${r / n | 0},${g / n | 0},${q / n | 0},${Math.min(1, n / 4 + 0.1)})`; c.fillRect(x + a / 2, y + b / 2, 1, 1); } }
}
function small(w, h) { const cv = typeof document === 'undefined' ? new OffscreenCanvas(w, h) : document.createElement('canvas'); cv.width = w; cv.height = h; return [cv, cv.getContext('2d', { willReadFrequently: true })]; }
// A chalkboard with a heading and lines, in a frame as wide as they need.
mount('shop_board', 96, 46, 5, (c, o) => { board(c, 0, 0, 96, 46, o.m || 'oak', P.g0, { b: 2 }); centerText(c, o.head || 'TODAY', 0, 96, 6, P.y3); R(c, P.c1, 26, 13, 44, 1); (o.lines || []).slice(0, 4).forEach(([a, b], i) => { text(c, a, 7, 17 + i * 7, P.c4); if (b) text(c, b, 90 - b.length * 4, 17 + i * 7, P.y2); }); });
