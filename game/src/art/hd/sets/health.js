// Furniture, wall pieces and finishes for the health companies: Summit (insurer), Brightwater (clinic), Ridgeview
// (hospital billing), Halvorsen (clinical research). Same rules as furniture.js, mounts.js and grounds.js.
import { P, INK, R, A, mix, line, frame, ell, rr, slab, panel, board, shadow, grain, monitor, keyboard, paper, mug, potted, books, screenArt, text, centerText, textW, matOf, mulberry32, hash2 } from '../kit.js';
import { add, PIECES } from '../furniture.js';
import { mount } from '../mounts.js';
import { FLOORS, WALLS } from '../grounds.js';

// ---------------------------------------------------------------- floors and walls
{ // timber decking for the roof terrace: narrow boards running down, a gap and two screws at each joist
  const m = matOf('honey'), a = mix(m.b, m.l, 0.25), b = mix(m.b, m.s, 0.25), gap = m.d;
  FLOORS.health_deck = (x, y) => { const k = Math.floor(x / 9), lx = x - k * 9, off = (hash2(k, 3) % 3) * 32, ly = (y + off) % 96; if (lx === 0 || ly === 0) return gap; const t = mix(a, b, (hash2(k, Math.floor((y + off) / 96)) % 5) / 5); if (lx === 1) return mix(t, m.h, 0.35); if (ly === 4 && (lx === 3 || lx === 6)) return m.d; return hash2(x, y >> 3) % 11 === 0 ? mix(t, m.s, 0.35) : t; };
}
{ // sheet vinyl for hospital corridors: pale, a polished sheen, and a coloured guide line you follow down the hall
  const m = matOf('white'), s = matOf('sky'), base = mix(m.l, m.h, 0.25), J = 128;
  FLOORS.health_vinyl = (x, y) => { if (x % J === 0) return mix(base, m.b, 0.5); const h = hash2(x, y) % 31; if (h === 0) return mix(base, s.b, 0.35); if (h === 1) return mix(base, m.b, 0.5); return (((x + y) >> 4) % 9) === 0 ? mix(base, m.h, 0.4) : base; };
  const g = matOf('mint'), gb = mix(mix(g.l, g.h, 0.6), m.h, 0.35);
  FLOORS.health_vinyl_mint = (x, y) => { if (x % J === 0 || y % J === 0) return mix(gb, g.b, 0.35); const h = hash2(x, y) % 27; return h === 0 ? mix(gb, g.b, 0.35) : h === 1 ? m.h : gb; };
}
{ // poured floors with a fine fleck: warm for the clinic, cool for the laboratory
  const fleck = (m0, cols, inlay) => { const m = matOf(m0), base = mix(m.l, m.h, 0.4), c = cols.map(k => mix(k, base, 0.4)), j = mix(m.b, m.l, 0.4); return (x, y) => { if (x % 96 === 0 || y % 96 === 0) return j; const cx = Math.floor(x / 6), cy = Math.floor(y / 5), h = hash2(cx, cy) & 0xffff; if (h % 3) { const px = cx * 6 + (h >> 4) % 4, py = cy * 5 + (h >> 7) % 3; if (x >= px && x < px + 1 + (h >> 9) % 2 && y >= py && y < py + 1 + (h >> 11) % 2) return c[(h >> 12) % c.length]; } return x % 96 === 1 || y % 96 === 1 ? m.h : inlay && hash2(x, y) % 41 === 0 ? j : base; }; };
  FLOORS.health_fleck = fleck('cream', [P.r3, P.t2, P.c1, P.y1, P.w4], 1); FLOORS.health_fleck_cool = fleck('white', [P.u3, P.t2, P.s2, P.s3, P.u2], 1);
}
{ // turf, for the planted end of a terrace
  const a = mix(P.g2, P.g3, 0.35), b = mix(P.g2, P.g3, 0.6);
  FLOORS.health_turf = (x, y) => { const h = hash2(x, y) % 17; return h === 0 ? P.g2 : h === 1 ? mix(P.g3, P.g4, 0.4) : (Math.floor(x / 32) & 1) ? a : b; };
}
{ // quilted steel, for a walk-in cold room
  const m = matOf('steel'), u = matOf('sky');
  FLOORS.health_cold = (x, y) => { const lx = x % 16, ly = y % 16; if (x % 64 === 0 || y % 64 === 0) return m.s; if (lx + ly === 15 || lx === ly) return mix(m.l, u.b, 0.35); return mix(m.l, u.h, (lx + ly) % 7 === 0 ? 0.6 : 0.4); };
}
WALLS.health_ward = { up: 'white', low: 'blue', rail: 'steel', pat: 'plain', wains: 'flat' };
WALLS.health_cold = { up: 'steel', low: 'white', rail: 'sky', pat: 'corr', wains: 'beads' };
WALLS.health_leaf = { up: 'cream', low: 'leaf', rail: 'honey', pat: 'plain', wains: 'beads' };
WALLS.health_sun = { up: 'cream', low: 'coral', rail: 'white', pat: 'plain', wains: 'flat' };
WALLS.health_lab = { up: 'white', low: 'white', rail: 'teal', pat: 'plain', wains: 'tile' };

// ---------------------------------------------------------------- small things
const wheels = (c, xs, y) => { for (const x of xs) { ell(c, x, y, 3, 3, INK); ell(c, x - 0.5, y - 0.5, 1.5, 1.5, P.s3); } };
const bottle = (c, x, y, col, h = 9, w = 5) => { R(c, INK, x, y - h, w, h); R(c, P[col], x + 1, y - h + 2, w - 2, h - 3); R(c, P.white, x + 1, y - h + 4, w - 2, 2); R(c, P.s4, x + 1, y - h, w - 2, 2); };
const tubes = (c, x, y, n = 5, seed = 1) => { R(c, INK, x, y, n * 4 + 2, 7); R(c, P.s4, x + 1, y + 1, n * 4, 5); R(c, P.s2, x + 1, y + 4, n * 4, 1); for (let k = 0; k < n; k++) { const q = [P.r2, P.y1, P.p1, P.t2, P.r2, P.u2][(k + seed) % 6]; R(c, INK, x + 1 + k * 4, y - 5, 3, 7); R(c, q, x + 1 + k * 4, y - 5, 3, 3); R(c, P.u4, x + 2 + k * 4, y - 2, 1, 3); } };
const folder = (c, x, y, m0, w = 14, h = 10) => { const m = matOf(m0); R(c, m.o, x, y, w, h); R(c, m.b, x + 1, y + 1, w - 2, h - 2); R(c, m.l, x + 1, y + 1, w - 2, 1); R(c, P.white, x + 3, y + 3, w - 7, 2); };
const phone = (c, x, y) => { R(c, INK, x, y, 15, 11); R(c, P.s1, x + 1, y + 1, 13, 9); R(c, INK, x + 1, y, 4, 11); R(c, P.s0, x + 2, y + 1, 2, 9); R(c, P.t3, x + 7, y + 2, 6, 2); for (let k = 0; k < 6; k++) R(c, P.s4, x + 7 + (k % 3) * 2, y + 6 + (k / 3 | 0) * 2, 1, 1); R(c, P.r3, x + 12, y + 1, 1, 1); };
const headset = (c, x, y) => { R(c, INK, x + 3, y + 4, 3, 13); R(c, P.s3, x + 4, y + 5, 1, 11); R(c, INK, x, y + 16, 9, 3); for (let k = 0; k < 9; k++) { const q = Math.round(4 - Math.sqrt(Math.max(0, 20 - (k - 4) * (k - 4)))); R(c, INK, x + k, y + q, 1, 3); } R(c, INK, x - 2, y + 4, 4, 7); R(c, P.r3, x - 1, y + 5, 2, 5); R(c, INK, x + 7, y + 4, 4, 7); R(c, P.r3, x + 8, y + 5, 2, 5); line(c, INK, x - 1, y + 11, x + 2, y + 14); };

// ---------------------------------------------------------------- glass partitions, waist rail and clear above
add('health_glass', 3, 1, 46, (c, w, d, o) => {
  const m = matOf(o.m || 'steel'); shadow(c, 0, d - 8, w, 5, 0.2);
  A(c, P.u4, 0.26, 0, d - 56, w, 48); A(c, P.white, 0.42, 1, d - 36, w - 2, 9);                    // a frosted band at eye height
  for (let q = 0; q < w; q += 64) for (let k = 0; k < 40; k++) { const x = q + 8 + ((40 - k) >> 1); if (x < w - 3) A(c, P.white, 0.24, x, d - 54 + k, Math.min(5, w - x), 1); }
  R(c, m.o, 0, d - 58, w, 5); R(c, m.l, 1, d - 57, w - 2, 2); R(c, m.h, 1, d - 57, w - 2, 1); R(c, m.s, 1, d - 55, w - 2, 1);
  R(c, m.o, 0, d - 11, w, 7); R(c, m.b, 1, d - 10, w - 2, 4); R(c, m.h, 1, d - 10, w - 2, 1);
  for (let x = 0; x <= w - 3; x += 32) { const q = Math.min(x, w - 4); R(c, m.o, q, d - 54, 4, 46); R(c, m.l, q + 1, d - 54, 1, 44); R(c, m.s, q + 2, d - 54, 1, 44); } R(c, m.o, w - 4, d - 54, 4, 46); R(c, m.b, w - 3, d - 54, 2, 44);
  if (o.text) { const tw = textW(o.text) + 6; const x = ((w >> 6) << 5) + 6; R(c, INK, x - 1, d - 40, tw + 2, 13); R(c, P.white, x, d - 39, tw, 11); centerText(c, o.text, x, tw, d - 36, P.u1); }
}, { stretch: true, solid: [0, 0.6, 3, 0.25], front: true });
for (const n of [2, 3, 4, 5, 6]) add('health_glassv' + n, 1, n, 46, (c, w, d, o) => {      // the same wall seen end on
  const m = matOf(o.m || 'steel'), x = 13; A(c, INK, 0.2, x + 6, 6, 7, d - 12);
  R(c, m.o, x, -48, 6, d + 40); R(c, m.l, x + 1, -47, 2, d + 38); R(c, m.h, x + 1, -47, 1, d + 38); R(c, m.s, x + 4, -47, 1, d + 38);
  for (let y = -47; y < d - 54; y += 32) R(c, m.o, x + 1, y, 4, 1); R(c, m.o, x, d - 56, 6, 50); R(c, mix(P.u4, m.l, 0.4), x + 1, d - 53, 4, 40); R(c, P.white, x + 2, d - 53, 1, 40); R(c, m.b, x + 1, d - 12, 4, 5);
}, { solid: [0.36, 0, 0.28, n] });

// ---------------------------------------------------------------- the insurer
// Four reviewers round one bench: two face you (their screens' backs), two have their backs to you.
add('health_pod', 6, 2, 40, (c, w, d, o) => {
  const m = matOf(o.m || 'ash'), t = matOf(o.m2 || 'teal'), s = slab(c, 0, 6, w, 50, 22, m, { seed: o.seed || 2, r: 4 }), sd = o.seed || 1;
  for (const x of [8, w - 34]) panel(c, x, s.fy + 1, 26, s.fh - 1, m, { knob: P.y2 }); R(c, m.d, 38, s.fy, w - 76, s.fh + 1); R(c, INK, 39, s.fy + 1, w - 78, s.fh); R(c, m.s, (w >> 1) - 4, s.fy, 8, s.fh + 1); R(c, m.b, (w >> 1) - 3, s.fy, 2, s.fh);
  for (const x of [28, 124]) { monitor(c, x, -33, { back: true }); monitor(c, x + 26, -34, { back: true }); }
  // the low fabric screen down the middle, with what people pin to it
  R(c, t.o, 3, -14, w - 6, 19); R(c, t.b, 4, -13, w - 8, 15); R(c, t.l, 4, -13, w - 8, 2); R(c, t.h, 4, -13, w - 8, 1); R(c, t.s, 4, 0, w - 8, 3); for (const x of [w >> 1]) { R(c, t.o, x - 1, -13, 2, 17); }
  paper(c, 9, -10, 8, 9, { fill: P.y3 }); paper(c, 86, -11, 9, 10, { head: P.r2 }); R(c, P.k1, 104, -9, 7, 7); paper(c, 175, -10, 8, 9, { head: P.u2 });
  for (const [x, k] of [[24, 0], [120, 1]]) { monitor(c, x, -8, { art: 'doc', seed: sd + k }); monitor(c, x + 26, -9, { art: k ? 'table' : 'mail', seed: sd + k + 2 }); keyboard(c, x + 16, 18); }
  paper(c, 6, 8, 11, 14, { head: P.r2 }); paper(c, 9, 12, 11, 14, { head: P.u2 }); mug(c, 82, 16, ['gold', 'red', 'blue'][sd % 3]); folder(c, 98, 13, 'gold', 16, 11); folder(c, 100, 10, 'coral', 16, 11); mug(c, w - 14, 14, 'teal'); if (o.plant) potted(c, w - 17, -4);
}, { seat: 'both', solid: [0, 0.2, 6, 1.6] });
// The fax and scan bank: three machines on a cupboard, paper still coming.
add('health_fax', 5, 1, 34, (c, w, d, o) => {
  const m = matOf(o.m || 'white'), s = slab(c, 0, d - 30, w, 26, 24, m, { top: o.top || 'ash' }); for (let k = 0; k < 5; k++) panel(c, 4 + k * 31, s.fy + 1, 28, s.fh - 1, m, { knob: P.s1 });
  for (let k = 0; k < 3; k++) {
    const x = 6 + k * 42, y = s.ty - 6;
    R(c, INK, x + 9, y - 13, 18, 14); R(c, P.white, x + 10, y - 12, 16, 13); for (let q = 0; q < 4; q++) R(c, P.s3, x + 12, y - 10 + q * 2, 12 - (q * 3 % 5), 1);     // the page going in
    rr(c, INK, x, y, 36, 19, 3); rr(c, P.s3, x + 1, y + 1, 34, 17, 2); R(c, P.s5, x + 3, y + 1, 30, 2); R(c, P.s2, x + 1, y + 13, 34, 4);
    R(c, INK, x + 2, y + 3, 7, 13); R(c, P.s1, x + 3, y + 4, 5, 11); R(c, P.s2, x + 3, y + 4, 1, 11); R(c, INK, x + 3, y + 7, 5, 5);                                   // handset
    R(c, P.t0, x + 12, y + 4, 12, 4); R(c, P.t3, x + 13, y + 5, 7, 1); for (let q = 0; q < 6; q++) R(c, INK, x + 12 + (q % 3) * 3, y + 10 + (q / 3 | 0) * 2, 2, 1); R(c, k === 1 ? P.r3 : P.g3, x + 28, y + 5, 3, 2);
    R(c, INK, x + 10, y + 15, 20, 3); paper(c, x + 12, y + 16, 16, 9 + k * 3); if (k !== 2) paper(c, x + 13, y + 20, 15, 9 + k * 3, { head: P.s2 });
  }
  for (let k = 0; k < 7; k++) { R(c, k & 1 ? P.s4 : P.white, 134 + (k * 3 % 3), s.ty + 10 - k * 2, 20, 3); R(c, P.s3, 134 + (k * 3 % 3), s.ty + 12 - k * 2, 20, 1); } R(c, P.y2, 140, s.ty - 5, 9, 2);
});
add('health_scan', 2, 1, 38, (c, w, d) => {     // a production scanner: hopper of pages, arm with a touch screen, out tray
  const s = slab(c, 3, d - 28, w - 8, 24, 26, 'steel', { flat: true }); panel(c, 7, s.fy + 2, 24, s.fh - 3, 'steel', { knob: P.s0 }); panel(c, 33, s.fy + 2, 22, s.fh - 3, 'steel', { knob: P.s0 });
  rr(c, INK, 6, s.ty - 16, 36, 30, 4); rr(c, P.s1, 7, s.ty - 15, 34, 28, 3); R(c, P.s2, 9, s.ty - 15, 30, 2); R(c, P.t2, 9, s.ty + 7, 30, 2); for (let k = 0; k < 6; k++) R(c, k & 1 ? P.s4 : P.white, 12 + (k & 1), s.ty - 17 - k * 2, 24, 2); R(c, INK, 11, s.ty - 6, 26, 5); paper(c, 13, s.ty - 4, 22, 9);
  R(c, INK, 47, s.ty - 12, 3, 20); R(c, INK, 41, s.ty - 25, 19, 15); R(c, P.u1, 42, s.ty - 24, 17, 13); screenArt(c, 43, s.ty - 23, 15, 11, 'doc', 2); R(c, P.g3, 45, s.ty + 9, 3, 2); R(c, P.r2, 50, s.ty + 9, 3, 2);
});
// Provider phones: a long counter you talk across, headsets on their stands.
add('health_phones', 6, 1, 36, (c, w, d, o) => {
  const m = matOf(o.m || 'leaf'), s = slab(c, 0, d - 28, w, 24, 30, m, { top: o.top || 'white', r: 6 });
  for (let k = 0; k < 6; k++) { const x = 5 + k * 31; panel(c, x, s.fy + 3, 28, s.fh - 5, m); } R(c, P.y2, 4, s.fy + s.fh - 1, w - 8, 1);
  { const t = o.sign || 'PROVIDER LINE', tw = textW(t) + 12; R(c, INK, (w - tw) >> 1, s.fy + 4, tw, 13); R(c, P.white, ((w - tw) >> 1) + 1, s.fy + 5, tw - 2, 11); centerText(c, t, 0, w, s.fy + 8, m.d); }
  for (const x of [14, 82, 146]) { monitor(c, x, s.ty - 15, { back: true }); phone(c, x + 25, s.ty + 5); } headset(c, 58, s.ty - 9); headset(c, 128, s.ty - 9); paper(c, 8, s.ty + 8, 10, 11, { head: P.g2 }); paper(c, 72, s.ty + 9, 9, 10); mug(c, 118, s.ty + 10, 'coral'); mug(c, 186 - 12, s.ty - 1, 'gold');
});
add('health_cart', 2, 1, 26, (c, w, d, o) => {   // a records trolley with hanging folders
  shadow(c, 6, d - 7, w - 12, 6); wheels(c, [10, w - 11], d - 7); R(c, INK, 5, d - 16, w - 10, 7); R(c, P.s2, 6, d - 15, w - 12, 3); R(c, P.s1, 6, d - 12, w - 12, 2);
  const cols = o.cols || ['r2', 'y2', 'g3', 'u2', 'k0', 't2']; R(c, INK, 5, d - 42, w - 10, 27); R(c, P.s0, 6, d - 41, w - 12, 25);
  for (let k = 0; k < 11; k++) { const x = 8 + k * 4.4 | 0, q = P[cols[(k * 5) % cols.length]]; R(c, INK, x, d - 48 + (k * 3 % 4), 5, 24); R(c, q, x + 1, d - 47 + (k * 3 % 4), 3, 22); R(c, mix(q, P.white, 0.45), x + 1, d - 47 + (k * 3 % 4), 1, 22); R(c, P.white, x + 1, d - 44 + (k * 3 % 4), 3, 3); }
  R(c, INK, 5, d - 30, w - 10, 15); R(c, P.s3, 6, d - 29, w - 12, 12); R(c, P.s5, 6, d - 29, w - 12, 1); R(c, P.s2, 6, d - 19, w - 12, 2); R(c, P.white, 22, d - 26, 20, 6); R(c, P.s2, 25, d - 24, 13, 1);
  R(c, INK, w - 6, d - 50, 4, 36); R(c, P.s4, w - 5, d - 49, 1, 34);
});
add('health_parasol', 2, 2, 78, (c, w, d, o) => {  // a round table under a parasol, two metal chairs tucked in
  const m = matOf(o.m || 'leaf'); shadow(c, 10, d - 16, 48, 12, 0.22);
  for (const [x, f] of [[2, 1], [46, 0]]) { R(c, INK, x + 2, d - 26, 12, 18); R(c, P.s4, x + 3, d - 25, 10, 5); R(c, P.s2, x + 3, d - 20, 10, 2); R(c, P.s2, x + 4, d - 18, 1, 9); R(c, P.s2, x + 11, d - 18, 1, 9); R(c, INK, f ? x : x + 13, d - 42, 3, 28); R(c, P.s4, f ? x + 1 : x + 14, d - 41, 1, 25); }
  ell(c, 32, d - 24, 20, 13, INK); ell(c, 32, d - 26, 19, 12, P.s2); ell(c, 32, d - 28, 19, 12, (dx, dy, r) => (r > 0.9 ? P.white : (dx * 19 + dy * 12 + 60 | 0) % 6 === 0 ? P.s3 : P.s4)); mug(c, 20, d - 34, 'coral'); paper(c, 38, d - 34, 8, 9);
  R(c, INK, 30, d - 74, 4, 46); R(c, P.w4, 31, d - 74, 1, 46); R(c, P.w2, 32, d - 74, 1, 46);
  const cy = d - 84; for (let x = -29; x <= 29; x++) { const n = Math.sqrt(1 - (x / 30) * (x / 30)), top = Math.round(cy - 22 * n), bot = Math.round(cy + 10 * n + ((((x + 30) / 10) | 0) & 1 ? 2 : 0)), q = Math.abs(((x + 30) / 10 | 0) % 2); const a = q ? m : matOf('cream'); R(c, m.o, 32 + x, top - 1, 1, bot - top + 3); R(c, x < -10 ? a.l : x < 12 ? a.b : a.s, 32 + x, top, 1, bot - top); R(c, a.h, 32 + x, top, 1, x < 6 ? 3 : 1); R(c, a.s, 32 + x, bot - 3, 1, 3); }
  R(c, m.o, 30, cy - 27, 5, 6); R(c, P.y2, 31, cy - 26, 3, 4);
}, { solid: [0.25, 0.9, 1.5, 0.8], sway: false });
add('health_bed', 3, 1, 30, (c, w, d, o) => {    // a raised bed on the roof terrace: lettuces, tomatoes on canes
  const s = slab(c, 0, d - 26, w, 22, 16, 'honey', { flat: true }), r = mulberry32((o.seed || 1) * 11); for (let x = 24; x < w; x += 24) R(c, P.w1, x, s.fy - 1, 1, s.fh + 2); R(c, P.w0, 3, s.ty + 2, w - 6, 17); for (let k = 0; k < 30; k++) R(c, P.w1, 4 + r() * (w - 10) | 0, s.ty + 3 + r() * 14 | 0, 2, 1);
  if (o.on === 'tomato') for (let k = 0; k < 5; k++) { const x = 10 + k * 18; R(c, P.w4, x, s.ty - 30, 2, 40); for (let q = 0; q < 5; q++) { const yy = s.ty - 24 + q * 7, xx = x + (q & 1 ? 4 : -3); ell(c, xx, yy, 6, 5, P.g0); ell(c, xx, yy - 1, 5, 4, (dx, dy) => (dx + dy < -0.3 ? P.g4 : P.g2)); if ((q + k) % 2) { ell(c, xx + 2, yy + 2, 2.4, 2.4, P.r1); ell(c, xx + 2, yy + 2, 1.6, 1.6, P.r3); } } }
  else for (let j = 0; j < 2; j++) for (let k = 0; k < 6; k++) { const x = 9 + k * 15 + j * 3, y = s.ty + 4 + j * 8, q = (k + j) % 3 === 2; ell(c, x, y, 7, 5, q ? P.r0 : P.g0); ell(c, x, y - 1, 6, 4, (dx, dy, dd) => (dd < 0.35 ? (q ? P.k0 : P.y3) : dx + dy < -0.2 ? (q ? P.p1 : P.g4) : (q ? P.p0 : P.g3))); }
}, { sway: false });

// ---------------------------------------------------------------- the clinic
add('health_exam', 3, 1, 22, (c, w, d, o) => {   // an exam table: drawers under, a raised back, paper down the middle
  const m = matOf(o.m || 'mint'), s = slab(c, 3, d - 28, w - 10, 24, 20, 'white', { flat: true });
  for (let k = 0; k < 3; k++) panel(c, 7 + k * 26, s.fy + 3, 24, s.fh - 4, 'white', { knob: P.s1 });
  rr(c, m.o, 1, s.ty - 6, w - 6, 27, 4); rr(c, m.b, 2, s.ty - 5, w - 8, 25, 3); rr(c, m.l, 3, s.ty - 5, w - 10, 19, 3); R(c, m.h, 6, s.ty - 5, w - 16, 1); R(c, m.s, 3, s.ty + 16, w - 10, 3);
  rr(c, m.o, 0, s.ty - 16, 30, 30, 4); rr(c, m.b, 1, s.ty - 15, 28, 28, 3); rr(c, m.l, 2, s.ty - 15, 26, 20, 3); R(c, m.h, 5, s.ty - 15, 20, 1); rr(c, P.white, 5, s.ty - 11, 17, 12, 3); R(c, P.s4, 6, s.ty - 1, 15, 2);        // head end and pillow
  R(c, P.white, 28, s.ty - 1, w - 38, 12); R(c, P.s4, 28, s.ty + 10, w - 38, 1); for (let x = 34; x < w - 12; x += 9) R(c, P.s5, x, s.ty, 1, 9); R(c, P.white, w - 11, s.ty - 1, 6, 17); R(c, P.s4, w - 7, s.ty, 1, 17); ell(c, w - 8, s.ty + 5, 3, 7, P.s4); ell(c, w - 8, s.ty + 5, 2, 5, P.white);
  R(c, INK, w - 17, d - 12, 14, 8); R(c, P.s1, w - 16, d - 11, 12, 3); R(c, P.s0, w - 16, d - 8, 12, 3);                         // the step
});
add('health_scale', 1, 1, 52, (c, w, d) => {
  shadow(c, 5, d - 8, 22, 6); const s = slab(c, 4, d - 20, 24, 14, 5, 'white', { flat: true }); R(c, P.s0, 7, s.ty + 2, 18, 9); for (let y = 0; y < 9; y += 2) R(c, P.s1, 7, s.ty + 2 + y, 18, 1);
  R(c, INK, 13, d - 76, 6, 60); R(c, P.s4, 14, d - 75, 3, 58); R(c, P.white, 14, d - 75, 1, 58); for (let y = d - 72; y < d - 46; y += 4) R(c, P.s1, 16, y, 2, 1); R(c, INK, 5, d - 78, 15, 4); R(c, P.s4, 6, d - 77, 13, 1);
  R(c, INK, 2, d - 54, 28, 8); R(c, P.s5, 3, d - 53, 26, 6); R(c, P.s3, 3, d - 49, 26, 2); for (let x = 5; x < 28; x += 3) R(c, P.s1, x, d - 52, 1, 2); R(c, INK, 9, d - 56, 5, 7); R(c, P.y2, 10, d - 55, 3, 5); R(c, INK, 21, d - 50, 4, 7); R(c, P.y2, 22, d - 49, 2, 5);
});
add('health_tank', 3, 1, 46, (c, w, d, o) => {   // a fish tank on its cabinet
  const m = matOf(o.m || 'honey'), s = slab(c, 1, d - 26, w - 2, 22, 22, m); for (let k = 0; k < 3; k++) panel(c, 5 + k * 29, s.fy + 1, 27, s.fh - 1, m, { knob: P.y2 });
  const x = 6, y = s.ty - 32, W = w - 12, H = 44; rr(c, INK, x, y, W, H, 2); R(c, P.s1, x + 1, y + 1, W - 2, 6); R(c, P.y3, x + 5, y + 5, W - 10, 2); R(c, P.s3, x + 1, y + 1, W - 2, 1);
  for (let k = 0; k < H - 10; k++) R(c, mix(P.u4, P.u2, Math.min(1, k / (H - 14))), x + 2, y + 8 + k, W - 4, 1); R(c, P.u4, x + 2, y + 8, W - 4, 1);
  const r = mulberry32(o.seed || 7); for (let k = 0; k < W - 4; k++) { const h = 4 + (Math.sin(k * 0.13) * 2 | 0); R(c, r() < 0.3 ? P.w4 : r() < 0.5 ? P.y3 : P.c3, x + 2 + k, y + H - 2 - h, 1, h); }
  for (const [px, ph, q] of [[9, 20, 'g3'], [13, 26, 'g2'], [17, 16, 'g4'], [60, 23, 'g3'], [64, 15, 'g2'], [68, 27, 'g4']]) for (let k = 0; k < ph; k++) R(c, P[q], x + px + Math.round(Math.sin(k * 0.4 + px) * 1.5), y + H - 6 - k, 2, 1);
  ell(c, x + 41, y + H - 9, 9, 6, P.s0); ell(c, x + 41, y + H - 10, 8, 5, P.s2); ell(c, x + 41, y + H - 8, 4, 3, INK);            // a little arch
  for (const [fx, fy, a, b, dir] of [[26, 15, 'y1', 'y2', 1], [50, 20, 'r3', 'white', -1], [36, 25, 'k0', 'k1', 1], [58, 12, 'y1', 'y2', -1]]) { ell(c, x + fx, y + fy, 4.5, 3, P[a]); R(c, P[b], x + fx - 2, y + fy - 1, 4, 1); const t = dir > 0 ? fx - 7 : fx + 4; R(c, P[a], x + t, y + fy - 2, 2, 5); R(c, P[a], x + t + (dir > 0 ? 1 : 0), y + fy - 1, 2, 2); R(c, INK, x + fx + (dir > 0 ? 2 : -3), y + fy - 1, 1, 1); }
  for (const [bx, by] of [[42, 26], [43, 20], [41, 14], [70, 18]]) R(c, P.white, x + bx, y + by, 2, 2); A(c, P.white, 0.4, x + 5, y + 10, 3, 26); A(c, P.white, 0.25, x + 10, y + 10, 1, 26);
}, { glow: [48, -34, 0.9] });
// The nurses' station: a front counter and two returns make a horseshoe.
add('health_station', 8, 1, 38, (c, w, d, o) => {
  const m = matOf(o.m || 'teal'), s = slab(c, 0, d - 28, w, 24, 32, m, { top: o.top || 'cream', r: 5 }), n = 8, pw = (w - 8) / n | 0;
  for (let k = 0; k < n; k++) panel(c, 5 + k * pw, s.fy + 4, pw - 3, s.fh - 7, m); R(c, m.h, 2, s.fy + 1, w - 4, 1); R(c, P.y2, 2, s.fy + s.fh - 1, w - 4, 1);
  for (const x of [22, 122, 196]) monitor(c, x, s.ty - 15, { back: true }); phone(c, 150, s.ty + 4);
  for (let k = 0; k < 6; k++) { const x = 54 + k * 7, q = P[['r2', 'y2', 'u2', 'g3', 'k0', 't2'][k]]; R(c, INK, x, s.ty - 12, 8, 22); R(c, q, x + 1, s.ty - 11, 6, 20); R(c, mix(q, P.white, 0.4), x + 1, s.ty - 11, 1, 20); R(c, P.white, x + 2, s.ty - 7, 4, 5); }                 // chart rack
  paper(c, 104, s.ty + 6, 11, 13, { head: P.t1 }); mug(c, 176, s.ty + 6, 'coral'); potted(c, 230, s.ty - 6); R(c, INK, 8, s.ty + 5, 8, 11); R(c, P.t3, 9, s.ty + 8, 6, 7); R(c, P.white, 10, s.ty + 4, 4, 3);
  if (o.sign) { const tw = textW(o.sign) + 12; R(c, INK, (w - tw) >> 1, s.fy + 5, tw, 13); R(c, P.white, ((w - tw) >> 1) + 1, s.fy + 6, tw - 2, 11); centerText(c, o.sign, 0, w, s.fy + 9, m.d); }
});
for (const n of [2, 3]) add('health_return' + n, 1, n, 34, (c, w, d, o) => {
  const m = matOf(o.m || 'teal'), s = slab(c, 2, 2, w - 4, d - 6, 32, m, { top: o.top || 'cream', r: 4 }); panel(c, 6, s.fy + 4, w - 12, s.fh - 6, m); R(c, P.y2, 4, s.fy + s.fh - 1, w - 8, 1);
  paper(c, 8, s.ty + 6, 12, 14, { head: P.r2 }); paper(c, 11, s.ty + 26, 12, 14, { head: P.u2 }); if (o.on === 'flowers') { R(c, INK, 11, s.ty + 2, 10, 12); R(c, P.u3, 12, s.ty + 3, 8, 10); for (const [x, y, q] of [[8, -6, 'k0'], [15, -10, 'y2'], [21, -5, 'r3'], [13, -3, 'white']]) { ell(c, x, s.ty + y, 4, 4, INK); ell(c, x, s.ty + y, 3, 3, P[q]); } }
}, { solid: [0, 0.1, 1, n - 0.2] });
add('health_toys', 2, 1, 26, (c, w, d) => {      // a bead maze on a toy box
  const s = slab(c, 4, d - 26, w - 8, 22, 14, 'gold', { flat: true }); for (let k = 0; k < 3; k++) { R(c, INK, 9 + k * 16, s.fy + 1, 13, s.fh); R(c, [P.r2, P.u2, P.g3][k], 10 + k * 16, s.fy + 2, 11, s.fh - 2); centerText(c, 'ABC'[k], 10 + k * 16, 11, s.fy + 2, P.white); }
  const arc = (x0, x1, h, q, beads) => { for (let k = 0; k <= 40; k++) { const t = k / 40, x = x0 + (x1 - x0) * t, y = s.ty + 12 - Math.sin(Math.PI * t) * h + Math.sin(t * 12) * 3; R(c, INK, x, y, 3, 3); } for (let k = 0; k <= 60; k++) { const t = k / 60, x = x0 + (x1 - x0) * t, y = s.ty + 12 - Math.sin(Math.PI * t) * h + Math.sin(t * 12) * 3; R(c, P[q], x + 1, y + 1, 1, 1); } beads.forEach(([t, b]) => { const x = x0 + (x1 - x0) * t, y = s.ty + 12 - Math.sin(Math.PI * t) * h + Math.sin(t * 12) * 3; ell(c, x + 1, y + 1, 4, 4, INK); ell(c, x + 1, y + 1, 3, 3, P[b]); R(c, P.white, x, y - 1, 1, 1); }); };
  arc(10, 52, 28, 'u3', [[0.2, 'r3'], [0.32, 'y2'], [0.7, 'g3']]); arc(14, 40, 14, 'r3', [[0.5, 'u2'], [0.75, 'k0']]);
});
add('health_seats', 3, 1, 22, (c, w, d, o) => {  // three moulded waiting chairs on one beam, facing you
  const cols = o.cols || [o.m || 'coral', o.m || 'coral', o.m || 'coral'], up = o.dir === 'up'; shadow(c, 3, d - 8, w - 6, 7); R(c, INK, 4, d - 16, w - 8, 4); R(c, P.s3, 5, d - 15, w - 10, 1);
  for (const x of [8, w - 13]) { R(c, INK, x, d - 16, 5, 11); R(c, P.s3, x + 1, d - 15, 2, 8); R(c, INK, x - 3, d - 7, 11, 3); }
  for (let k = 0; k < 3; k++) { const m = matOf(cols[k % cols.length]), x = 2 + k * 31, back = y => { rr(c, m.o, x + 2, y, 26, 21, 4); rr(c, up ? m.s : m.b, x + 3, y + 1, 24, 19, 3); R(c, m.l, x + 6, y + 1, 18, 1); if (!up) { rr(c, m.l, x + 6, y + 4, 18, 10, 3); R(c, m.b, x + 11, y + 6, 8, 2); } else { R(c, m.d, x + 11, y + 6, 8, 3); R(c, m.b, x + 4, y + 3, 1, 14); } }, seat = () => { rr(c, m.o, x, d - 28, 30, 15, 4); rr(c, m.b, x + 1, d - 27, 28, 13, 3); rr(c, m.l, x + 2, d - 27, 26, 8, 3); R(c, m.h, x + 5, d - 27, 20, 1); R(c, m.s, x + 2, d - 17, 26, 2); }; if (up) { seat(); back(d - 36); } else { back(d - 44); seat(); } }
}, { solid: [0, 0.2, 3, 0.4], seat: 'front' });
const LAB = {     // what stands on a lab bench, at x along it, on a top whose back edge is y
  scope: (c, x, y) => { R(c, INK, x, y + 12, 18, 5); R(c, P.s2, x + 1, y + 13, 16, 2); R(c, INK, x + 11, y - 8, 6, 21); R(c, P.s5, x + 12, y - 7, 3, 19); R(c, INK, x + 2, y + 5, 12, 4); R(c, P.s1, x + 3, y + 6, 10, 1); line(c, INK, x + 1, y - 13, x + 9, y + 1, 6); line(c, P.s5, x + 2, y - 12, x + 9, y, 4); R(c, INK, x, y - 15, 7, 5); R(c, P.s0, x + 1, y - 14, 5, 2); R(c, P.t2, x + 7, y + 2, 4, 3); },
  centrifuge: (c, x, y) => { rr(c, INK, x, y - 8, 32, 25, 5); rr(c, P.s4, x + 1, y - 7, 30, 23, 4); R(c, P.white, x + 5, y - 7, 22, 1); ell(c, x + 16, y - 1, 12, 7, INK); ell(c, x + 16, y - 1, 11, 6, P.s1); ell(c, x + 16, y - 1, 9, 5, P.s0); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; R(c, [P.r3, P.y2, P.p1][k % 3], x + 15 + Math.cos(a) * 7, y - 2 + Math.sin(a) * 3.4, 2, 2); } ell(c, x + 16, y - 1, 2, 1.5, P.s4); A(c, P.white, 0.4, x + 8, y - 5, 7, 2); R(c, P.t0, x + 5, y + 9, 12, 5); R(c, P.t3, x + 6, y + 10, 7, 2); R(c, P.g3, x + 21, y + 10, 3, 3); R(c, P.r2, x + 26, y + 10, 3, 3); },
  tubes: (c, x, y) => { tubes(c, x, y + 7, 5, 1); tubes(c, x + 5, y + 14, 5, 3); },
  sink: (c, x, y) => { R(c, P.s2, x, y + 3, 28, 15); R(c, P.s0, x + 1, y + 4, 26, 13); R(c, P.s1, x + 1, y + 14, 26, 2); R(c, INK, x + 12, y - 9, 4, 13); R(c, P.s5, x + 13, y - 8, 2, 11); R(c, INK, x + 13, y - 10, 10, 4); R(c, P.s5, x + 14, y - 9, 8, 2); R(c, P.r2, x + 8, y - 1, 3, 3); R(c, P.u2, x + 18, y - 1, 3, 3); },
  flasks: (c, x, y) => { for (const [q, col, h] of [[0, 't2', 14], [14, 'y2', 12], [27, 'k0', 14]]) { const X = x + q, Y = y + 15; for (let k = 0; k < h; k++) { const ww = k < 5 ? 3 : 3 + Math.round((k - 4) * 1.0); R(c, INK, X + 6 - (ww >> 1) - 1, Y - h + k, ww + 2, 1); R(c, k > h - 6 ? P[col] : P.u4, X + 6 - (ww >> 1), Y - h + k, ww, 1); } R(c, INK, X, Y, 13, 1); R(c, P.white, X + 4, Y - 6, 1, 3); } },
  monitor: (c, x, y) => { monitor(c, x, y - 12, { art: 'chart', seed: 4 }); keyboard(c, x + 2, y + 13); },
  dipper: (c, x, y) => { R(c, INK, x, y - 4, 22, 20); R(c, P.white, x + 1, y - 3, 20, 18); R(c, P.u2, x + 1, y - 3, 20, 4); R(c, P.t0, x + 4, y + 3, 9, 5); R(c, P.t3, x + 5, y + 4, 5, 1); R(c, P.y2, x + 15, y + 4, 3, 3); paper(c, x + 5, y + 12, 9, 9); },
  pipettes: (c, x, y) => { R(c, INK, x, y + 12, 24, 5); R(c, P.s3, x + 1, y + 13, 22, 2); R(c, INK, x + 2, y - 4, 20, 3); R(c, P.s4, x + 3, y - 3, 18, 1); for (let k = 0; k < 4; k++) { R(c, INK, x + 3 + k * 5, y - 10, 4, 22); R(c, P[['u2', 'y2', 'r3', 'g3'][k]], x + 4 + k * 5, y - 9, 2, 8); R(c, P.s5, x + 4 + k * 5, y - 1, 2, 9); } },
};
add('health_bench', 5, 1, 36, (c, w, d, o) => {  // a laboratory bench: dark worktop, cupboards, a bottle shelf if asked
  const m = matOf(o.m || 'white'), s = slab(c, 0, d - 30, w, 26, 26, m, { top: o.top || 'iron', dens: 0.01 }), n = Math.round(w / 32);
  for (let k = 0; k < n; k++) { const x = 4 + k * ((w - 6) / n) | 0, ww = ((w - 6) / n | 0) - 2; if (k % 3 === 1) { panel(c, x, s.fy + 1, ww, (s.fh >> 1) - 1, m, { knob: P.s1 }); panel(c, x, s.fy + (s.fh >> 1), ww, s.fh - (s.fh >> 1), m, { knob: P.s1 }); } else panel(c, x, s.fy + 1, ww, s.fh - 1, m, { knob: P.s1 }); }
  (o.on || ['scope', 'tubes', 'sink', 'flasks']).forEach((k, i, l) => k && LAB[k] && LAB[k](c, 8 + Math.round(i * (w - 12) / l.length), s.ty));
}, { stretch: true });
add('health_meds', 3, 1, 66, (c, w, d, o) => {   // medicine shelves: bottles, boxes, a locked cupboard below
  const m = matOf(o.m || 'white'), y0 = d - 90; shadow(c, 1, d - 6, w - 2, 7); R(c, m.o, 0, y0, w, 86); R(c, m.l, 1, y0 + 1, w - 2, 7); R(c, m.h, 1, y0 + 1, w - 2, 1); R(c, m.b, 1, y0 + 8, w - 2, 76); R(c, matOf(o.m2 || 'mint').s, 5, y0 + 10, w - 10, 48);
  const r = mulberry32((o.seed || 1) * 23); for (let k = 0; k < 3; k++) { const y = y0 + 25 + k * 16; let x = 7; while (x < w - 14) { const q = r(); if (q < 0.45) { bottle(c, x, y, ['r3', 'y1', 'y0', 'u2', 'g2'][r() * 5 | 0], 9 + (r() * 3 | 0), 6); x += 7; } else if (q < 0.85) { const ww = 9 + (r() * 6 | 0), h = 6 + (r() * 5 | 0); R(c, INK, x, y - h, ww, h); R(c, P.white, x + 1, y - h + 1, ww - 2, h - 1); R(c, P[['t2', 'k0', 'u3', 'y2', 'r3'][r() * 5 | 0]], x + 1, y - h + 1, ww - 2, 3); x += ww + 1; } else x += 5; } R(c, m.h, 4, y, w - 8, 1); R(c, m.b, 4, y + 1, w - 8, 2); }
  panel(c, 4, y0 + 60, (w >> 1) - 5, 23, m); panel(c, (w >> 1) + 1, y0 + 60, (w >> 1) - 5, 23, m); R(c, INK, (w >> 1) - 4, y0 + 68, 8, 7); R(c, P.y2, (w >> 1) - 3, y0 + 69, 6, 5); R(c, INK, (w >> 1) - 1, y0 + 71, 2, 2);
});
add('health_trolley', 1, 1, 34, (c, w, d, o) => { // a medicine trolley
  const m = matOf(o.m || 'red'); shadow(c, 4, d - 7, w - 8, 6); wheels(c, [8, w - 9], d - 6); const s = slab(c, 3, d - 24, w - 6, 16, 36, m, { flat: true, shadow: false, top: 'steel' });
  for (let k = 0; k < 4; k++) { panel(c, 6, s.fy + 1 + k * 7, w - 12, 6, m); R(c, P.s5, 12, s.fy + 3 + k * 7, 8, 1); } R(c, P.white, 7, s.ty + 5, 9, 6); bottle(c, 18, s.ty + 9, 'y1', 10); bottle(c, 23, s.ty + 11, 'u2', 8, 4); R(c, INK, w - 4, s.ty + 2, 4, 14); R(c, P.s4, w - 3, s.ty + 3, 1, 12);
});
add('health_stool', 1, 1, 6, (c, w, d, o) => {   // a doctor's rolling stool
  const m = matOf(o.m || 'navy'); shadow(c, 7, d - 8, 18, 6); for (const [a, b] of [[6, 0], [23, 0], [9, 4], [20, 4]]) { R(c, INK, a, d - 10 + b, 3, 3); line(c, P.s2, a + 1, d - 10 + b, 16, d - 12); } R(c, INK, 14, d - 20, 4, 10); R(c, P.s4, 15, d - 20, 1, 9);
  ell(c, 16, d - 21, 11, 6, m.o); ell(c, 16, d - 22, 10, 5, m.s); ell(c, 16, d - 24, 10, 5, (dx, dy, q) => (q > 0.85 ? m.h : dx + dy < -0.2 ? m.l : m.b));
}, { solid: [0.2, 0.35, 0.6, 0.5] });
add('health_bones', 1, 1, 66, (c, w, d) => {     // the teaching skeleton
  shadow(c, 8, d - 7, 16, 6); wheels(c, [8, 24], d - 7); R(c, INK, 6, d - 10, 21, 3); R(c, INK, 24, d - 92, 3, 84); R(c, P.s3, 25, d - 91, 1, 82); R(c, INK, 15, d - 93, 11, 3); const b = P.c4, s = P.c2, Y = d - 90;
  rr(c, INK, 8, Y, 15, 16, 5); rr(c, b, 9, Y + 1, 13, 13, 4); R(c, INK, 11, Y + 6, 4, 4); R(c, INK, 17, Y + 6, 4, 4); R(c, s, 15, Y + 10, 2, 2); R(c, INK, 11, Y + 13, 9, 1); for (let k = 0; k < 4; k++) R(c, b, 11 + k * 2, Y + 13, 1, 2);
  const bone = (x0, y0, x1, y1, w0 = 2) => { line(c, INK, x0 - 1, y0 - 1, x1 - 1, y1 - 1, w0 + 2); line(c, b, x0, y0, x1, y1, w0); };
  R(c, INK, 14, Y + 15, 4, 30); for (let k = 0; k < 9; k++) R(c, k & 1 ? s : b, 15, Y + 16 + k * 3, 2, 2);
  R(c, INK, 6, Y + 18, 20, 4); R(c, b, 7, Y + 19, 18, 2); for (let k = 0; k < 5; k++) { const e = k < 3 ? 0 : k - 2; R(c, INK, 8 + e, Y + 23 + k * 4, 16 - 2 * e, 3); R(c, b, 9 + e, Y + 23 + k * 4, 14 - 2 * e, 1); R(c, s, 9 + e, Y + 24 + k * 4, 14 - 2 * e, 1); }
  bone(6, Y + 20, 4, Y + 34); bone(4, Y + 35, 5, Y + 47); bone(25, Y + 20, 27, Y + 34); bone(27, Y + 35, 26, Y + 47); rr(c, INK, 7, Y + 43, 18, 9, 3); rr(c, b, 8, Y + 44, 16, 6, 3); R(c, INK, 13, Y + 46, 6, 3);
  bone(11, Y + 51, 10, Y + 65); bone(10, Y + 67, 11, Y + 78); bone(20, Y + 51, 21, Y + 65); bone(21, Y + 67, 20, Y + 78); R(c, INK, 7, Y + 79, 7, 4); R(c, b, 8, Y + 80, 5, 2); R(c, INK, 18, Y + 79, 7, 4); R(c, b, 19, Y + 80, 5, 2);
});

// ---------------------------------------------------------------- the hospital's business wing
add('health_gurney', 3, 1, 26, (c, w, d, o) => {
  const m = matOf(o.m || 'sky'); shadow(c, 6, d - 7, w - 12, 7); wheels(c, [14, w - 15], d - 7); for (const x of [13, w - 16]) { R(c, INK, x, d - 26, 4, 17); R(c, P.s4, x + 1, d - 26, 1, 16); } line(c, INK, 16, d - 11, w - 18, d - 24, 3); line(c, P.s3, 16, d - 10, w - 18, d - 23, 1);
  R(c, INK, 4, d - 32, w - 8, 7); R(c, P.s3, 5, d - 31, w - 10, 2); R(c, P.s1, 5, d - 29, w - 10, 3);
  rr(c, m.o, 3, d - 52, w - 6, 23, 4); rr(c, P.s4, 4, d - 51, w - 8, 21, 3); rr(c, P.white, 5, d - 51, w - 10, 16, 3); R(c, P.s3, 5, d - 34, w - 10, 3); rr(c, P.s3, 8, d - 49, 18, 14, 4); rr(c, P.white, 8, d - 50, 17, 13, 4);                                          // mattress, pillow
  rr(c, m.o, 36, d - 53, w - 42, 25, 3); rr(c, m.b, 37, d - 52, w - 44, 23, 3); rr(c, m.l, 37, d - 52, w - 44, 16, 3); R(c, m.h, 40, d - 52, w - 50, 1); R(c, m.h, 37, d - 52, 5, 16); for (let x = 50; x < w - 12; x += 11) R(c, m.b, x, d - 49, 1, 12); R(c, m.s, 37, d - 34, w - 44, 4);
  R(c, INK, 30, d - 40, w - 48, 3); R(c, P.s5, 31, d - 39, w - 50, 1); for (const x of [32, 50, w - 22]) { R(c, INK, x, d - 38, 3, 11); R(c, P.s4, x + 1, d - 38, 1, 10); }
});
// Coloured lines on the floor that take you to a department. dir 'v' runs down the screen; end: 'arrow' points the way.
add('health_line', 4, 1, 0, (c, w, d, o) => {
  const cols = o.cols || ['r3', 'y1', 'g3'], v = o.dir === 'v', L = v ? d : w; cols.forEach((k, i) => { const q = mix(P[k], P.white, 0.18), e = 8 + i * 7, n = o.nest ? i * 7 : 0; if (v) { R(c, q, e, n, 4, L - n); R(c, mix(q, P.white, 0.4), e, n, 1, L - n); } else { R(c, q, n, e, L - n, 4); R(c, mix(q, P.white, 0.4), n, e, L - n, 1); } for (let t = 40; t < L; t += 96) A(c, P.white, 0.4, v ? e : t, v ? t : e, v ? 4 : 9, v ? 9 : 4); });
  if (o.end === 'arrow') cols.forEach((k, i) => { const q = mix(P[k], P.white, 0.18), e = 8 + i * 7; for (let t = 0; t < 5; t++) { if (v) R(c, q, e - 4 + t, L + t, 12 - 2 * t, 1); else R(c, q, L + t, e - 4 + t, 1, 12 - 2 * t); } });
}, { solid: false, flat: true, stretch: true });
add('health_pigeon', 6, 1, 72, (c, w, d, o) => { // a wall of pigeonholes with slips in them
  const m = matOf(o.m || 'honey'), y0 = d - 96; shadow(c, 1, d - 6, w - 2, 7); R(c, m.o, 0, y0, w, 92); R(c, m.l, 1, y0 + 1, w - 2, 7); R(c, m.h, 1, y0 + 1, w - 2, 1); grain(c, 2, y0 + 2, w - 4, 5, m, 3); R(c, m.b, 1, y0 + 8, w - 2, 82);
  const n = Math.floor((w - 6) / 15), r = mulberry32((o.seed || 1) * 29), f = [P.white, P.y3, P.k1, P.white, P.u4, P.white];
  for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { const x = 4 + i * 15, y = y0 + 11 + j * 16; R(c, m.d, x, y, 13, 14); R(c, INK, x + 1, y + 1, 11, 4); const k = 1 + (r() * 5 | 0); for (let q = 0; q < k; q++) { R(c, f[(r() * 6) | 0], x + 1 + (r() * 2 | 0), y + 11 - q * 2, 10, 2); R(c, P.s3, x + 1, y + 12 - q * 2, 10, 1); } if (r() < 0.3) { R(c, f[(r() * 3) | 0], x + 3, y + 5, 7, 11); R(c, P.s3, x + 4, y + 9, 5, 1); } R(c, m.h, x, y + 14, 13, 1); }
  for (let i = 0; i < n; i++) { R(c, P.white, 7 + i * 15, y0 + 3, 7, 3); R(c, [P.r2, P.u2, P.g2][i % 3], 8 + i * 15, y0 + 4, 5, 1); } for (let k = 0; k < 4; k++) panel(c, 4 + k * ((w - 8) / 4), y0 + 76, (w - 8) / 4 - 2, 14, m, { knob: P.y2 });
}, { stretch: true });
add('health_carrel', 2, 1, 44, (c, w, d, o) => { // a coder's carrel: high felt sides, two screens, headphones
  const m = matOf(o.m || 'honey'), t = matOf(o.m2 || 'navy'), s = slab(c, 3, 0, w - 6, 26, 22, m, { seed: o.seed || 3 }); R(c, INK, 8, s.fy + 1, w - 16, s.fh);
  R(c, t.o, 0, -46, w, 28); R(c, t.b, 1, -45, w - 2, 26); R(c, t.l, 1, -45, w - 2, 3); R(c, t.h, 1, -45, w - 2, 1); for (let x = 9; x < w - 4; x += 8) R(c, mix(t.b, t.s, 0.5), x, -41, 1, 20); paper(c, 7, -39, 8, 9, { fill: P.y3 }); R(c, P.k1, 49, -38, 7, 7);
  monitor(c, 8, -30, { art: o.art || 'doc', seed: o.seed || 1, w: 24, h: 20 }); monitor(c, 33, -30, { art: o.art2 || 'code', seed: (o.seed || 1) + 1, w: 24, h: 20 }); keyboard(c, 19, s.ty + 12, 18); mug(c, w - 16, s.ty + 11, ['gold', 'red', 'teal', 'blue'][(o.seed || 0) & 3]); R(c, INK, 7, s.ty + 13, 10, 8); R(c, P.r2, 8, s.ty + 14, 8, 6); R(c, P.white, 9, s.ty + 16, 5, 1);
  for (const x of [0, w - 5]) { R(c, t.o, x, -46, 5, 68); R(c, t.l, x + 1, -45, 2, 48); R(c, t.b, x + 3, -45, 1, 48); R(c, t.s, x + 1, 3, 3, 18); }
}, { seat: 'front' });
add('health_cafe', 5, 1, 44, (c, w, d, o) => {   // the corner cafe: espresso machine, pastry glass, stacked cups
  const m = matOf(o.m || 'coral'), s = slab(c, 0, d - 28, w, 24, 32, m, { top: 'honey', r: 4 }); for (let x = 3; x < w - 4; x += 6) { R(c, m.b, x, s.fy + 1, 4, s.fh - 3); R(c, m.l, x, s.fy + 1, 1, s.fh - 3); } R(c, P.w0, 1, s.fy + s.fh - 2, w - 2, 3);
  rr(c, INK, 8, s.ty - 22, 46, 34, 4); rr(c, P.s3, 9, s.ty - 21, 44, 32, 3); R(c, P.white, 11, s.ty - 21, 40, 2); R(c, P.r2, 9, s.ty - 14, 44, 4); R(c, P.s0, 12, s.ty - 8, 38, 15); for (const x of [18, 36]) { R(c, INK, x, s.ty - 9, 8, 4); R(c, INK, x + 3, s.ty - 5, 2, 3); R(c, P.white, x + 1, s.ty, 6, 5); R(c, P.w2, x + 2, s.ty, 4, 1); } ell(c, 48, s.ty - 17, 2, 2, P.y2); for (let k = 0; k < 5; k++) { R(c, INK, 13 + k * 7, s.ty - 28, 6, 7); R(c, P.white, 14 + k * 7, s.ty - 27, 4, 5); }
  R(c, INK, 66, s.ty - 16, 58, 28); A(c, P.u4, 0.9, 67, s.ty - 15, 56, 26); R(c, P.y3, 67, s.ty - 15, 56, 2); R(c, P.s2, 67, s.ty - 3, 56, 1); for (let k = 0; k < 6; k++) { ell(c, 73 + k * 9, s.ty - 6, 4, 3, [P.w3, P.k0, P.y1, P.w2, P.r3, P.y1][k]); R(c, P.y3, 72 + k * 9, s.ty - 9, 2, 1); ell(c, 73 + k * 9, s.ty + 7, 4, 3, [P.y1, P.w2, P.k1, P.y2, P.w3, P.k0][k]); } A(c, P.white, 0.5, 70, s.ty - 13, 2, 22); frame(c, P.y1, 66, s.ty - 16, 58, 28);
  R(c, INK, 134, s.ty - 10, 16, 15); R(c, P.s1, 135, s.ty - 9, 14, 11); R(c, P.t3, 136, s.ty - 8, 12, 5); R(c, INK, 131, s.ty + 6, 22, 9); R(c, P.s4, 132, s.ty + 7, 20, 6);
});
add('health_vend', 1, 1, 70, (c, w, d, o) => {
  const m = matOf(o.m || 'blue'), s = slab(c, 0, d - 24, w, 20, 74, m, { flat: true }); R(c, INK, 4, s.fy, 18, 46); R(c, P.u0, 5, s.fy + 1, 16, 44); const r = mulberry32((o.seed || 1) * 31); for (let k = 0; k < 5; k++) { for (let q = 0; q < 4; q++) R(c, [P.r3, P.y2, P.g3, P.k0, P.t2, P.y1][r() * 6 | 0], 6 + q * 4, s.fy + 3 + k * 9, 3, 6); R(c, P.s3, 5, s.fy + 9 + k * 9, 16, 1); } A(c, P.white, 0.25, 7, s.fy + 1, 3, 44);
  R(c, INK, 24, s.fy + 3, 6, 9); R(c, P.t3, 25, s.fy + 4, 4, 3); R(c, P.s4, 25, s.fy + 8, 4, 3); R(c, INK, 24, s.fy + 16, 6, 7); R(c, P.y1, 26, s.fy + 18, 2, 3); R(c, INK, 5, s.fy + 50, 20, 10); R(c, m.d, 6, s.fy + 51, 18, 4);
}, { glow: [16, -46, 0.8] });
add('health_wheelchair', 1, 1, 24, (c, w, d, o) => {
  const m = matOf(o.m || 'navy'); shadow(c, 4, d - 7, 24, 6); const wheel = (x, y) => { ell(c, x, y, 4, 11, INK); ell(c, x, y, 2.6, 9.4, P.s4); ell(c, x, y, 1.6, 8, P.s0); R(c, P.s4, x - 1, y - 1, 2, 2); };
  R(c, INK, 5, d - 48, 4, 10); R(c, INK, 23, d - 48, 4, 10); R(c, P.r2, 5, d - 48, 4, 3); R(c, P.r2, 23, d - 48, 4, 3); rr(c, m.o, 6, d - 42, 20, 20, 2); rr(c, m.b, 7, d - 41, 18, 18, 2); R(c, m.l, 8, d - 41, 16, 1); R(c, m.s, 15, d - 40, 1, 16);
  R(c, m.o, 6, d - 25, 20, 11); R(c, m.l, 7, d - 24, 18, 6); R(c, m.b, 7, d - 18, 18, 3); wheel(5, d - 17); wheel(27, d - 17); for (const x of [6, 22]) { R(c, INK, x, d - 32, 4, 4); R(c, P.s1, x, d - 32, 4, 2); } R(c, INK, 9, d - 8, 6, 4); R(c, P.s3, 10, d - 7, 4, 1); R(c, INK, 17, d - 8, 6, 4); R(c, P.s3, 18, d - 7, 4, 1);
}, { solid: [0.05, 0.35, 0.9, 0.55] });

// ---------------------------------------------------------------- the research unit
add('health_hood', 4, 1, 80, (c, w, d) => {      // a fume hood: the lit work space behind a sliding sash
  const y0 = d - 100; shadow(c, 1, d - 6, w - 2, 7); R(c, INK, 0, y0, w, 96); R(c, P.s4, 1, y0 + 1, w - 2, 8); R(c, P.white, 1, y0 + 1, w - 2, 1); R(c, P.s3, 1, y0 + 9, w - 2, 86); R(c, P.s5, 1, y0 + 9, 2, 86); R(c, P.s2, w - 4, y0 + 9, 3, 86);
  R(c, INK, 40, y0 - 9, 48, 11); R(c, P.s3, 41, y0 - 8, 46, 9); R(c, P.s5, 41, y0 - 8, 46, 1); for (let x = 48; x < 86; x += 8) R(c, P.s1, x, y0 - 7, 1, 8);
  R(c, INK, 8, y0 + 13, w - 30, 46); R(c, P.y3, 9, y0 + 14, w - 32, 3); for (let k = 0; k < 41; k++) R(c, mix(P.white, P.s4, k / 40), 9, y0 + 17 + k, w - 32, 1); R(c, P.s2, 9, y0 + 52, w - 32, 6);
  R(c, INK, 20, y0 + 32, 2, 22); R(c, INK, 17, y0 + 37, 14, 2); ell(c, 29, y0 + 41, 5, 5, INK); ell(c, 29, y0 + 41, 4, 4, P.u4); ell(c, 29, y0 + 43, 3.4, 2.4, P.t2); R(c, INK, 24, y0 + 49, 11, 5); R(c, P.r3, 27, y0 + 47, 4, 2); tubes(c, 42, y0 + 49, 6, 2); bottle(c, 74, y0 + 55, 'y1', 15, 8); bottle(c, 84, y0 + 55, 'u2', 12, 7); bottle(c, 93, y0 + 55, 'r2', 14, 7);
  A(c, P.u4, 0.42, 9, y0 + 14, w - 32, 20); for (let k = 0; k < 18; k++) A(c, P.white, 0.4, 20 + ((20 - k) >> 1), y0 + 15 + k, 5, 1); R(c, INK, 8, y0 + 33, w - 30, 5); R(c, P.y1, 9, y0 + 34, w - 32, 3); R(c, P.y3, 9, y0 + 34, w - 32, 1); R(c, INK, 46, y0 + 35, 14, 2);
  R(c, INK, w - 18, y0 + 14, 12, 16); R(c, P.t0, w - 17, y0 + 15, 10, 8); R(c, P.t3, w - 15, y0 + 17, 6, 1); R(c, P.g3, w - 16, y0 + 25, 3, 3); R(c, P.r3, w - 11, y0 + 25, 3, 3); for (let k = 0; k < 3; k++) { ell(c, w - 12, y0 + 38 + k * 8, 3, 3, INK); ell(c, w - 12, y0 + 38 + k * 8, 2, 2, [P.y2, P.u3, P.r3][k]); }
  R(c, INK, 1, y0 + 61, w - 2, 5); R(c, P.s1, 1, y0 + 62, w - 2, 3); for (let k = 0; k < 3; k++) { panel(c, 6 + k * 40, y0 + 69, 36, 25, 'white', { knob: P.s1 }); } R(c, P.y1, 18, y0 + 76, 12, 11); R(c, P.y3, 19, y0 + 77, 10, 1); R(c, INK, 23, y0 + 78, 2, 5); R(c, INK, 23, y0 + 84, 2, 2);
}, { glow: [54, -66, 1.1] });
add('health_freezer', 1, 1, 66, (c, w, d, o) => { // an upright sample freezer with its temperature up top
  const m = matOf(o.m || 'white'), s = slab(c, 0, d - 26, w, 22, 70, m, { flat: true }); R(c, P.u1, 2, s.fy - 1, w - 4, 11); R(c, P.u0, 5, s.fy + 1, 14, 7); text(c, o.t || '-80', 6, s.fy + 2, P.r3); R(c, P.g3, 22, s.fy + 2, 2, 2); R(c, P.y2, 25, s.fy + 2, 2, 2); R(c, P.s4, 22, s.fy + 6, 6, 1);
  R(c, m.d, 3, s.fy + 12, w - 6, s.fh - 13); R(c, m.l, 4, s.fy + 13, w - 8, s.fh - 15); R(c, m.h, 4, s.fy + 13, 1, s.fh - 15); R(c, m.b, w - 7, s.fy + 13, 3, s.fh - 15); R(c, INK, 22, s.fy + 22, 5, 18); R(c, P.s2, 23, s.fy + 23, 2, 16);
  paper(c, 7, s.fy + 18, 11, 12, { head: P.r2 }); R(c, P.u4, 6, s.fy + 13, 5, 2); R(c, P.white, 6, s.fy + 13, 2, 4); R(c, P.y2, 8, s.fy + 34, 8, 6); R(c, P.y0, 11, s.fy + 35, 2, 4);
}, { blink: true });
add('health_rack', 3, 1, 58, (c, w, d, o) => {   // wire shelving with boxes of samples
  shadow(c, 2, d - 6, w - 4, 6); const cols = o.cols || ['u2', 't2', 'y2', 'r3', 'g3', 'k0'], r = mulberry32((o.seed || 1) * 37); for (const x of [2, w - 6]) { R(c, INK, x, d - 88, 4, 84); }
  R(c, P.s1, 6, d - 84, w - 12, 76); for (let y = d - 80; y < d - 9; y += 5) R(c, P.s0, 6, y, w - 12, 1);
  for (let k = 0; k < 4; k++) { const y = d - 66 + k * 19; let x = 7; while (x < w - 16) { if (r() < 0.12) { x += 8; continue; } const ww = 14, h = 9 + (r() * 4 | 0), q = P[cols[r() * cols.length | 0]]; R(c, INK, x, y - h, ww, h); R(c, P.white, x + 1, y - h + 1, ww - 2, h - 2); R(c, P.s4, x + 1, y - 3, ww - 2, 2); R(c, q, x + 1, y - h + 1, ww - 2, 3); R(c, INK, x + 4, y - 5, 6, 1); x += ww + 1; } R(c, INK, 2, y, w - 4, 4); R(c, P.s4, 3, y + 1, w - 6, 1); for (let q = 4; q < w - 6; q += 3) R(c, P.s2, q, y + 2, 1, 1); }
  for (const x of [2, w - 6]) R(c, P.s4, x + 1, d - 87, 1, 82);
});
add('health_recliner', 2, 2, 20, (c, w, d, o) => { // a visit-room recliner, facing you, foot up
  const m = matOf(o.m || 'teal'); shadow(c, 8, d - 10, w - 16, 8); rr(c, m.o, 13, d - 82, w - 26, 40, 7); rr(c, m.b, 14, d - 81, w - 28, 38, 6); rr(c, m.l, 17, d - 80, w - 34, 28, 5); R(c, m.h, 22, d - 80, w - 44, 1); rr(c, P.white, 20, d - 78, w - 40, 12, 3); R(c, P.s4, 21, d - 68, w - 42, 2); for (const y of [d - 62, d - 56]) R(c, m.b, 20, y, w - 40, 1);
  rr(c, m.o, 14, d - 48, w - 28, 22, 4); rr(c, m.l, 15, d - 47, w - 30, 17, 3); R(c, m.h, 19, d - 47, w - 38, 1); R(c, m.s, 15, d - 31, w - 30, 4); rr(c, m.o, 16, d - 28, w - 32, 22, 4); rr(c, m.b, 17, d - 27, w - 34, 15, 3); R(c, m.l, 19, d - 27, w - 38, 2); R(c, m.s, 17, d - 12, w - 34, 5);
  for (const x of [4, w - 17]) { rr(c, m.o, x, d - 60, 13, 40, 5); rr(c, m.b, x + 1, d - 59, 11, 38, 4); rr(c, m.l, x + 2, d - 59, 8, 24, 3); R(c, m.s, x + 2, d - 30, 9, 8); } R(c, P.u3, 24, d - 44, 22, 12); R(c, P.u4, 24, d - 44, 22, 2); R(c, P.u2, 24, d - 34, 22, 2);
}, { solid: [0.15, 0.4, 1.7, 1.35] });
add('health_drip', 1, 1, 70, (c, w, d) => {      // a drip stand with a pump
  shadow(c, 8, d - 7, 16, 5); for (const [a, b] of [[7, 0], [24, 0], [15, 4]]) { line(c, INK, 16, d - 11, a + 1, d - 8 + b, 2); wheels(c, [a + 1], d - 7 + b); } R(c, INK, 15, d - 92, 3, 82); R(c, P.s4, 15, d - 92, 1, 82); R(c, INK, 7, d - 93, 19, 3); R(c, P.s4, 8, d - 92, 17, 1);
  rr(c, INK, 5, d - 90, 11, 20, 2); rr(c, P.u4, 6, d - 89, 9, 18, 2); R(c, P.u3, 6, d - 83, 9, 10); R(c, P.white, 7, d - 88, 2, 14); R(c, P.s1, 9, d - 80, 4, 1); rr(c, INK, 18, d - 90, 9, 15, 2); rr(c, P.y3, 19, d - 89, 7, 13, 2); R(c, P.y1, 19, d - 82, 7, 5); line(c, P.s2, 10, d - 70, 12, d - 58); line(c, P.s2, 22, d - 75, 21, d - 58);
  R(c, INK, 9, d - 60, 16, 19); R(c, P.s4, 10, d - 59, 14, 17); R(c, P.white, 10, d - 59, 14, 1); R(c, P.t0, 12, d - 56, 10, 6); R(c, P.t3, 13, d - 55, 6, 1); R(c, P.t3, 13, d - 53, 4, 1); for (let k = 0; k < 3; k++) R(c, [P.g3, P.y2, P.r3][k], 12 + k * 4, d - 47, 3, 3); line(c, P.s2, 11, d - 41, 7, d - 26); line(c, P.s2, 7, d - 26, 10, d - 16);
}, { solid: [0.2, 0.45, 0.6, 0.4] });
add('health_binders', 4, 1, 62, (c, w, d, o) => { // study folders, one colour to a trial
  const m = matOf(o.m || 'ash'), y0 = d - 88; shadow(c, 1, d - 5, w - 2, 7); R(c, m.o, 0, y0, w, 84); R(c, m.l, 1, y0 + 1, w - 2, 8); R(c, m.h, 1, y0 + 1, w - 2, 1); grain(c, 3, y0 + 2, w - 6, 5, m, 4); R(c, m.b, 1, y0 + 9, w - 2, 74); const cols = ['r2', 'y1', 'g2', 'u2', 'p1', 't2', 'k0', 'w3', 'u3'], n = Math.floor((w - 10) / 9);
  for (let j = 0; j < 3; j++) { const y = y0 + 12 + j * 24; R(c, m.d, 4, y, w - 8, 21); for (let i = 0; i < n; i++) { const q = P[cols[((i / 3 | 0) + j * 4 + (o.seed || 0)) % cols.length]], x = 5 + i * 9; if ((i * 7 + j * 5) % 13 === 0) { line(c, INK, x + 2, y + 20, x + 7, y + 3, 3); line(c, q, x + 3, y + 19, x + 7, y + 4, 2); continue; } R(c, INK, x, y + 2, 9, 19); R(c, q, x + 1, y + 3, 7, 18); R(c, mix(q, P.white, 0.4), x + 1, y + 3, 1, 18); R(c, P.white, x + 2, y + 5, 5, 7); R(c, P.s2, x + 3, y + 7, 3, 1); ell(c, x + 4.5, y + 17, 1.5, 1.5, INK); } R(c, m.h, 3, y + 21, w - 6, 1); }
});

// ---------------------------------------------------------------- people being looked after, and the paper it makes
// Someone lying down, head to the left on the pillow at x, y (its middle), a blanket over them to `len` along the bed.
const SKINS = [['#f0c4a0', '#d49a78'], ['#c98f63', '#a26c47'], ['#8d5a3c', '#6c412b'], ['#e3ab80', '#c2855d']], HAIRS = [P.w0, P.s4, INK, P.y0];
const lying = (c, x, y, len, o = {}) => {
  const [sk, sd] = SKINS[(o.who || 1) % 4], hr = HAIRS[(o.hair ?? o.who ?? 0) % 4], hl = mix(hr, P.white, 0.25), m = matOf(o.blanket || 'sky');
  A(c, INK, 0.18, x - 7, y + 6, 15, 3); ell(c, x - 1, y, 8, 7, INK); ell(c, x - 2, y, 6.5, 6, (dx, dy) => (dy < -0.4 ? hl : hr)); ell(c, x + 1.5, y + 0.5, 5.5, 5.5, (dx, dy) => (dx + dy > 0.75 ? sd : sk));          // hair spread on the pillow, face up
  R(c, INK, x + 1, y - 1, 2, 1); R(c, INK, x + 1, y + 3, 2, 1); R(c, sd, x + 4, y + 1, 2, 1); R(c, mix(P.r3, sk, 0.5), x + 5, y + 3, 1, 2);
  R(c, INK, x + 7, y - 6, 9, 14); R(c, P.white, x + 8, y - 5, 8, 12); R(c, P.u4, x + 8, y + 3, 8, 4); R(c, P.u3, x + 11, y - 3, 1, 2); R(c, P.u3, x + 13, y, 1, 2);                                              // gown
  const X = x + 15, W = len - 15, prof = k => { const t = k / W; return Math.round(t < 0.45 ? 2 * Math.sin(t * 3.5) : t < 0.62 ? 4 * Math.sin((t - 0.38) * 9) : t > 0.86 ? 4 * Math.sin((t - 0.86) * 20) : 1); };
  for (let k = 0; k < W; k++) { const h = Math.max(0, prof(k)), top = y - 7 - h; R(c, m.o, X + k, top - 1, 1, 18 + h + 2); R(c, k < 5 ? P.white : m.l, X + k, top, 1, 9 + h); R(c, k < 5 ? P.s5 : m.b, X + k, top + 9 + h, 1, 5); R(c, k < 5 ? P.s4 : m.s, X + k, top + 14 + h, 1, 4); R(c, k < 5 ? P.white : m.h, X + k, top, 1, 1); }
  R(c, m.o, X - 1, y - 7, 1, 18); R(c, m.o, X + W, y - 8, 1, 18); for (let k = 14; k < W - 4; k += 12) { R(c, m.b, X + k, y - 5, 1, 10); R(c, m.h, X + k + 1, y - 5, 1, 7); }
  R(c, INK, X + 5, y + 1, 10, 6); R(c, sk, X + 5, y + 2, 9, 4); R(c, sd, X + 5, y + 5, 9, 1);                                                                                                                            // an arm out on top
};
for (const [base, dx, dy, len] of [['health_exam', 14, -30, 68], ['health_gurney', 18, -44, 70]]) {   // the same bed with someone in it
  const p = PIECES[base]; add(base + '_in', p.fw, p.fd, p.rise, (c, w, d, o) => { p.draw(c, w, d, o); lying(c, dx, d + dy, len, o); }, {});
}
// A privacy curtain on its own wheeled frame, half drawn.
add('health_curtain', 2, 1, 58, (c, w, d, o) => {
  const m = matOf(o.m || 'mint'), y0 = d - 84; shadow(c, 3, d - 7, w - 6, 5, 0.2); wheels(c, [5, w - 6], d - 6);
  for (const x of [3, w - 7]) { R(c, INK, x, y0, 4, 78); R(c, P.s5, x + 1, y0 + 1, 1, 76); R(c, P.s3, x + 2, y0 + 1, 1, 76); R(c, INK, x - 3, d - 9, 10, 3); R(c, P.s4, x - 2, d - 8, 8, 1); }
  R(c, INK, 2, y0 - 2, w - 4, 4); R(c, P.s5, 3, y0 - 1, w - 6, 1); R(c, P.s3, 3, y0, w - 6, 1);
  const L = 7, W = (o.w2 || 44), H = 66; for (let k = 0; k < W; k++) { const t = Math.sin(k * 0.9 + Math.sin(k * 0.21) * 1.4), h = H + Math.round(Math.sin(k * 0.45) * 1.5), q = t > 0.55 ? m.h : t > 0 ? m.l : t > -0.6 ? m.b : m.s; R(c, m.o, L + k, y0 + 3, 1, h + 2); R(c, q, L + k, y0 + 4, 1, h); R(c, P.white, L + k, y0 + 4, 1, 6); if ((k + 1) % 3) R(c, P.s4, L + k, y0 + 9, 1, 1); R(c, m.s, L + k, y0 + 2 + h, 1, 2); }
  for (let k = 2; k < W; k += 7) { R(c, INK, L + k, y0 + 1, 2, 4); R(c, P.y2, L + k, y0 + 2, 1, 2); } R(c, m.o, L - 1, y0 + 4, 1, H); R(c, m.o, L + W, y0 + 4, 1, H);
  if (o.dots !== 0) for (let j = 0; j < 5; j++) for (let k = 0; k < 4; k++) { const x = L + 5 + k * 11 + (j & 1) * 5; if (x < L + W - 3) { R(c, P.white, x, y0 + 17 + j * 10, 2, 2); R(c, m.s, x, y0 + 19 + j * 10, 2, 1); } }
}, { solid: [0.05, 0.55, 1.9, 0.35] });
// Where refills are put together: amber bottles waiting in trays, paper bags with slips, a label printer.
add('health_refills', 3, 1, 34, (c, w, d, o) => {
  const m = matOf(o.m || 'teal'), s = slab(c, 0, d - 28, w, 24, 28, m, { top: o.top || 'honey', r: 4 }), n = 3; for (let k = 0; k < n; k++) panel(c, 5 + k * 30, s.fy + 3, 27, s.fh - 5, m, { knob: P.y2 }); R(c, m.h, 2, s.fy + 1, w - 4, 1);
  R(c, INK, 4, s.ty - 15, 40, 26); R(c, P.s4, 5, s.ty - 14, 38, 24); R(c, P.s2, 5, s.ty - 3, 38, 2); R(c, P.s2, 5, s.ty + 8, 38, 2); R(c, P.white, 5, s.ty - 14, 38, 1);                               // a two-shelf rack of bottles
  for (let j = 0; j < 2; j++) for (let k = 0; k < 6; k++) { if ((k + j * 4) % 7 === 5) continue; const x = 6 + k * 6, y = s.ty - 3 + j * 11; R(c, INK, x, y - 9, 6, 9); R(c, P.y0, x + 1, y - 7, 4, 7); R(c, P.y1, x + 1, y - 7, 2, 7); R(c, P.white, x + 1, y - 5, 4, 3); R(c, P.s5, x + 1, y - 9, 4, 2); R(c, (k + j) % 3 ? P.t2 : P.r3, x + 2, y - 4, 2, 1); }
  for (const [x, q] of [[48, 'r3'], [58, 't2'], [67, 'u2']]) { const y = s.ty + (x % 3) * 2; R(c, INK, x, y - 8, 11, 17); R(c, P.w4, x + 1, y - 7, 9, 15); R(c, P.c4, x + 1, y - 7, 9, 3); R(c, P.w3, x + 9, y - 4, 1, 12); R(c, P.white, x + 3, y - 2, 6, 7); R(c, P[q], x + 3, y - 2, 6, 2); R(c, P.s3, x + 4, y + 2, 4, 1); }      // bags with slips
  rr(c, INK, w - 18, s.ty - 4, 16, 14, 2); rr(c, P.s1, w - 17, s.ty - 3, 14, 12, 2); R(c, P.s3, w - 15, s.ty - 3, 10, 1); R(c, INK, w - 15, s.ty + 3, 10, 2); R(c, P.white, w - 14, s.ty + 4, 8, 7); R(c, P.t2, w - 14, s.ty + 5, 8, 1); R(c, P.s3, w - 13, s.ty + 7, 5, 1); R(c, P.g3, w - 6, s.ty, 2, 2);
});
// Open shelving for case files: end tabs in runs of colour, a few pulled out, a marker where one is missing.
add('health_records', 4, 1, 52, (c, w, d, o) => {
  const m = matOf(o.m || 'ash'), y0 = d - 78, r = mulberry32((o.seed || 1) * 37), cols = o.cols || ['r3', 'y2', 'g3', 'u3', 'k1', 'c3', 't2']; shadow(c, 1, d - 5, w - 2, 7);
  R(c, m.o, 0, y0, w, 74); R(c, m.l, 1, y0 + 1, w - 2, 8); R(c, m.h, 1, y0 + 1, w - 2, 1); grain(c, 3, y0 + 2, w - 6, 5, m, o.seed || 3); R(c, m.b, 1, y0 + 9, w - 2, 64);
  const bays = Math.max(1, Math.round(w / 64)), bw = (w - 4) / bays;
  for (let b = 0; b < bays; b++) for (let j = 0; j < 3; j++) {
    const X = Math.round(3 + b * bw), W = Math.round(bw) - 3, y = y0 + 11 + j * 20; R(c, m.d, X, y, W, 18); A(c, INK, 0.35, X, y, W, 3); let x = X + 1, run = 0, q = cols[(b * 3 + j * 2) % cols.length];
    while (x < X + W - 4) { if (run-- <= 0) { run = 2 + (r() * 5 | 0); q = cols[r() * cols.length | 0]; } if (r() < 0.07) { x += 5; continue; } const up = r() < 0.07 ? 3 : 0, ww = 3, h = 13 + (r() * 2 | 0); R(c, INK, x, y + 17 - h - up, ww + 1, h + 1); R(c, P.c3, x, y + 18 - h - up, ww, h - 1); R(c, P.white, x, y + 18 - h - up, 1, h - 1); R(c, P[q], x, y + 20 - h - up, ww, 4); R(c, P[cols[(x * 7) % cols.length]], x, y + 26 - h - up, ww, 2); x += ww; }
    R(c, m.h, X - 1, y + 18, W + 2, 1); R(c, m.s, X - 1, y + 19, W + 2, 1);
  }
  const bx = w - 30; R(c, INK, bx, y0 - 9, 22, 14); R(c, P.w3, bx + 1, y0 - 8, 20, 12); R(c, P.w4, bx + 1, y0 - 8, 20, 3); R(c, P.w1, bx + 7, y0 - 2, 8, 2); if (o.plant) potted(c, 8, y0 - 9);
}, { stretch: true });
// Post tubs: two stacked crates of envelopes on a low trolley, one still full.
add('health_mailtubs', 2, 1, 20, (c, w, d, o) => {
  shadow(c, 5, d - 7, w - 10, 6); wheels(c, [10, w - 11], d - 6); R(c, INK, 3, d - 13, w - 6, 6); R(c, P.s3, 4, d - 12, w - 8, 2); R(c, P.s1, 4, d - 10, w - 8, 2);
  const tub = (x, y, W, q, full) => { const m = matOf(q); if (full) for (let k = 0; k < W - 6; k += 3) { const h = 6 + (k * 5 % 4); R(c, INK, x + 3 + k, y - h, 4, h + 2); R(c, k % 9 === 3 ? P.c3 : k % 12 === 6 ? P.u4 : P.white, x + 3 + k, y - h + 1, 3, h); R(c, P.s4, x + 5 + k, y - h + 1, 1, h); } R(c, m.o, x, y, W, 16); R(c, m.b, x + 1, y + 1, W - 2, 14); R(c, m.h, x + 1, y + 1, W - 2, 2); R(c, m.s, x + 1, y + 12, W - 2, 3); for (let k = 5; k < W - 4; k += 6) R(c, m.s, x + k, y + 4, 1, 8); rr(c, m.o, x + (W >> 1) - 7, y + 5, 14, 5, 2); R(c, P.white, x + 4, y + 6, 5, 4); };
  tub(5, d - 29, w - 10, o.m || 'sky', !o.stack); if (o.stack) { tub(7, d - 44, w - 16, o.m2 || 'white', true); }
});
// The doctors' light table: films and scans lit from below, a magnifier on an arm.
add('health_lighttable', 3, 1, 30, (c, w, d, o) => {
  const m = matOf(o.m || 'steel'), s = slab(c, 0, d - 30, w, 26, 24, m, { flat: true }); panel(c, 4, s.fy + 1, 26, s.fh - 2, m, { knob: P.s0 }); panel(c, w - 30, s.fy + 1, 26, s.fh - 2, m, { knob: P.s0 }); R(c, m.d, 32, s.fy, w - 64, s.fh + 1); R(c, INK, 33, s.fy + 1, w - 66, s.fh);
  R(c, INK, 4, s.ty + 2, w - 8, 20); R(c, P.u4, 5, s.ty + 3, w - 10, 18); R(c, P.white, 6, s.ty + 4, w - 12, 15);
  const film = (x, y, W, H, k) => { R(c, INK, x, y, W, H); R(c, P.u0, x + 1, y + 1, W - 2, H - 2); if (k === 0) { R(c, P.u4, x + (W >> 1), y + 2, 1, H - 4); for (let q = 0; q < 4; q++) { R(c, P.u3, x + 3, y + 3 + q * 2, (W >> 1) - 4, 1); R(c, P.u3, x + (W >> 1) + 2, y + 3 + q * 2, (W >> 1) - 5, 1); } } else if (k === 1) { ell(c, x + W / 2, y + H / 2, W / 2 - 3, H / 2 - 2, P.u2); ell(c, x + W / 2, y + H / 2, W / 2 - 5, H / 2 - 4, P.u4); R(c, P.u1, x + (W >> 1), y + 3, 1, H - 6); } else { line(c, P.u4, x + 3, y + H - 4, x + W - 6, y + 3, 2); ell(c, x + W - 5, y + 4, 2.5, 2.5, P.white); ell(c, x + 4, y + H - 4, 2.5, 2.5, P.white); } };
  film(9, s.ty + 4, 20, 15, 0); film(32, s.ty + 5, 16, 14, 1); film(51, s.ty + 4, 17, 14, 2); paper(c, w - 24, s.ty + 5, 11, 13, { head: P.t1 }); A(c, P.u4, 0.35, 4, s.ty - 3, w - 8, 5);
  line(c, INK, w - 8, s.ty + 2, w - 14, s.ty - 17, 3); line(c, P.s4, w - 7, s.ty + 2, w - 13, s.ty - 17, 1); line(c, INK, w - 14, s.ty - 17, w - 32, s.ty - 12, 3); line(c, P.s4, w - 14, s.ty - 16, w - 32, s.ty - 11, 1); ell(c, w - 37, s.ty - 9, 8, 6, INK); ell(c, w - 37, s.ty - 9, 7, 5, P.s4); ell(c, w - 37, s.ty - 9, 5, 3.5, P.u4); R(c, P.white, w - 40, s.ty - 11, 3, 1);
}, { glow: [48, -10, 0.6] });
// The statement machine: folds the page, feeds the envelope, drops it in the tray.
add('health_inserter', 4, 1, 34, (c, w, d, o) => {
  const s = slab(c, 0, d - 28, w, 24, 24, 'white', { flat: true, top: 'steel' }); for (let k = 0; k < 4; k++) panel(c, 4 + k * 31, s.fy + 1, 28, s.fh - 2, 'white', { knob: P.s1 });
  rr(c, INK, 5, s.ty - 16, 40, 30, 3); rr(c, P.s4, 6, s.ty - 15, 38, 28, 2); R(c, P.white, 7, s.ty - 15, 36, 1); R(c, P.u2, 6, s.ty + 6, 38, 3); R(c, P.s2, 6, s.ty + 9, 38, 4); for (let k = 0; k < 6; k++) R(c, k & 1 ? P.s4 : P.white, 11 + (k & 1), s.ty - 17 - k * 2, 24, 2); R(c, INK, 10, s.ty - 16, 28, 2); R(c, P.t0, 11, s.ty - 9, 14, 7); R(c, P.t3, 12, s.ty - 8, 8, 1); R(c, P.t3, 12, s.ty - 6, 5, 1); R(c, P.g3, 30, s.ty - 8, 3, 3); R(c, P.r3, 35, s.ty - 8, 3, 3);
  R(c, INK, 45, s.ty + 1, 46, 13); R(c, P.s0, 46, s.ty + 2, 44, 11); for (let x = 48; x < 90; x += 5) R(c, P.s2, x, s.ty + 2, 1, 11); for (const x of [49, 64, 78]) { R(c, INK, x, s.ty + 2, 13, 9); R(c, P.white, x + 1, s.ty + 3, 11, 7); line(c, P.s3, x + 1, s.ty + 3, x + 6, s.ty + 6); line(c, P.s3, x + 6, s.ty + 6, x + 11, s.ty + 3); }     // envelopes on the belt
  R(c, INK, 91, s.ty - 4, 32, 21); R(c, P.u1, 92, s.ty - 3, 30, 19); R(c, P.u3, 92, s.ty - 3, 30, 1); R(c, P.u0, 94, s.ty - 1, 26, 9); for (let k = 0; k < 8; k++) { R(c, INK, 95 + k * 3, s.ty - 9 + (k * 5 % 3), 3, 15); R(c, k === 5 ? P.y3 : P.white, 95 + k * 3, s.ty - 8 + (k * 5 % 3), 2, 14); } R(c, P.white, 100, s.ty + 10, 14, 4);
});
// ---- on the walls: the muscles-and-bones chart, a rack of leaflets
mount('health_anatomy', 34, 46, 5, (c) => {
  A(c, INK, 0.22, 3, 4, 34, 46); R(c, INK, 0, 2, 34, 42); R(c, P.c4, 1, 3, 32, 40); R(c, P.w1, 0, 0, 34, 4); R(c, P.w3, 1, 1, 32, 1); R(c, P.w1, 0, 42, 34, 4); R(c, P.w3, 1, 43, 32, 1);
  const red = P.r2, lt = P.r3, dk = P.r1; ell(c, 17, 10, 3.5, 4, dk); ell(c, 16.5, 9.5, 2.5, 3, lt); R(c, red, 15, 13, 4, 2); rr(c, dk, 11, 15, 12, 11, 3); R(c, lt, 12, 16, 4, 4); R(c, lt, 18, 16, 4, 4); R(c, red, 14, 21, 6, 5); R(c, P.c4, 17, 16, 1, 10); for (const [a, b] of [[8, 0], [24, 1]]) { R(c, dk, a, 16, 3, 13); R(c, lt, a + b, 17, 1, 5); R(c, red, a, 24, 2, 5); } for (const x of [12, 18]) { R(c, dk, x, 26, 4, 14); R(c, lt, x + 1, 27, 1, 6); R(c, red, x + 1, 34, 2, 5); }
  for (const [x, y, w] of [[2, 12, 5], [27, 14, 5], [2, 24, 5], [27, 28, 5], [2, 35, 7], [25, 36, 7]]) { R(c, P.s2, x, y, w, 1); R(c, P.s3, x, y + 2, w - 2, 1); }
});
mount('health_leaflets', 44, 40, 10, (c) => {
  A(c, INK, 0.24, 3, 3, 44, 40); R(c, INK, 0, 0, 44, 40); R(c, P.w3, 1, 1, 42, 38); R(c, P.w4, 1, 1, 42, 2); R(c, P.w2, 1, 37, 42, 2); const q = ['t2', 'r3', 'u3', 'y2', 'g3', 'k1', 'u2', 'y3', 't3', 'p1', 'r3', 'g4'];
  for (let j = 0; j < 3; j++) { for (let k = 0; k < 4; k++) { const x = 3 + k * 10, y = 4 + j * 12; if ((j * 4 + k) === 6) { R(c, P.w1, x, y, 9, 9); continue; } R(c, INK, x, y - 1, 9, 11); R(c, P[q[j * 4 + k]], x + 1, y, 7, 9); R(c, P.white, x + 2, y + 1, 5, 2); ell(c, x + 4.5, y + 6, 2, 1.8, P.white); } R(c, P.w1, 2, 11 + j * 12, 40, 3); R(c, P.w4, 2, 11 + j * 12, 40, 1); }
});

// ---------------------------------------------------------------- on the walls
mount('health_lightbox', 88, 40, 7, (c) => {     // two x-ray viewers: a chest, a hand
  A(c, INK, 0.28, 3, 4, 88, 40); R(c, INK, 0, 0, 88, 40); R(c, P.s3, 1, 1, 86, 38); R(c, P.s5, 1, 1, 86, 2); for (const x of [4, 46]) { R(c, INK, x, 4, 38, 31); R(c, P.u4, x + 1, 5, 36, 29); R(c, P.white, x + 1, 5, 36, 3); }
  R(c, P.u0, 9, 7, 28, 25); const b = mix(P.u3, P.u4, 0.5); R(c, b, 22, 8, 2, 23); for (let k = 0; k < 6; k++) for (const s of [-1, 1]) line(c, mix(P.u2, b, 0.6), 23, 10 + k * 3, 23 + s * (6 + Math.min(k, 3) * 1.4), 12 + k * 3.4); ell(c, 25, 23, 4, 4, P.u2); R(c, b, 12, 9, 9, 1); R(c, b, 25, 9, 9, 1);
  R(c, P.u0, 53, 7, 24, 25); for (let k = 0; k < 4; k++) { R(c, b, 58 + k * 4, 10 + [3, 0, 1, 4][k], 2, 5); R(c, b, 58 + k * 4, 16 + [2, 0, 1, 3][k], 2, 4); } line(c, b, 55, 21, 59, 25, 2); rr(c, mix(P.u2, b, 0.6), 58, 21, 14, 6, 2); R(c, b, 61, 27, 3, 4); R(c, b, 66, 27, 3, 4); R(c, P.g3, 80, 36, 3, 2); R(c, P.s0, 38, 36, 6, 2);
}, { glow: true });
mount('health_eyechart', 28, 40, 8, (c) => { A(c, INK, 0.22, 2, 3, 28, 40); R(c, INK, 0, 0, 28, 40); R(c, P.white, 1, 1, 26, 38); text(c, 'E', 11, 5, INK, 2); centerText(c, 'F P', 0, 29, 17, INK); centerText(c, 'TOZ', 0, 29, 24, INK); R(c, P.g2, 5, 30, 18, 1); for (let k = 0; k < 6; k++) R(c, P.s1, 6 + k * 3, 32, 2, 1); R(c, P.r2, 5, 34, 18, 1); for (let k = 0; k < 6; k++) R(c, P.s3, 6 + k * 3, 36, 1, 1); });
mount('health_gloves', 36, 40, 10, (c) => {      // glove boxes, a sanitiser, a sharps bin
  for (let k = 0; k < 3; k++) { R(c, INK, 0, k * 12, 20, 12); R(c, [P.u3, P.k1, P.t3][k], 1, k * 12 + 1, 18, 10); R(c, P.white, 1, k * 12 + 1, 18, 2); ell(c, 10, k * 12 + 7, 5, 2.6, INK); R(c, [P.u4, P.white, P.white][k], 7, k * 12 + 4, 5, 4); }
  R(c, INK, 24, 0, 11, 17); R(c, P.white, 25, 1, 9, 12); R(c, P.t2, 25, 4, 9, 6); R(c, P.s2, 26, 13, 7, 2); R(c, INK, 24, 21, 12, 16); R(c, P.y2, 25, 24, 10, 12); R(c, P.r2, 25, 22, 10, 3); ell(c, 30, 30, 2.5, 2.5, INK); ell(c, 30, 30, 1.2, 1.2, P.y2);
});
mount('health_vitals', 40, 42, 8, (c) => {       // blood pressure dial and cuff, two scopes on their cords
  R(c, INK, 0, 0, 40, 10); R(c, P.s4, 1, 1, 38, 8); R(c, P.white, 1, 1, 38, 1); ell(c, 10, 9, 9, 9, INK); ell(c, 10, 9, 8, 8, P.white); for (let k = 0; k < 7; k++) { const a = Math.PI * (0.8 + k * 0.23); R(c, P.s1, 10 + Math.cos(a) * 6, 9 + Math.sin(a) * 6, 1, 1); } line(c, P.r2, 10, 9, 14, 5); for (const x of [25, 33]) { R(c, INK, x, 3, 5, 14); R(c, P.s1, x + 1, 4, 3, 12); R(c, P.t2, x + 1, 4, 3, 2); } for (let k = 0; k < 18; k++) { R(c, INK, 27 + Math.round(Math.sin(k * 0.8) * 2), 17 + k, 2, 1); R(c, INK, 35 + Math.round(Math.cos(k * 0.8) * 2), 17 + k, 2, 1); }
  rr(c, INK, 2, 22, 17, 18, 3); rr(c, P.u1, 3, 23, 15, 16, 2); R(c, P.u2, 4, 23, 13, 2); R(c, P.s4, 5, 30, 11, 2); line(c, INK, 10, 18, 10, 23, 2);
});
mount('health_rail', 128, 12, 30, (c, o) => { const w = (o.w || 4) * 32, m = matOf(o.m || 'honey'); A(c, INK, 0.25, 2, 9, w, 4); for (let x = 10; x < w; x += 44) { R(c, INK, x, 4, 7, 7); R(c, P.s3, x + 1, 5, 5, 5); } rr(c, m.o, 0, 0, w, 9, 2); R(c, m.l, 1, 1, w - 2, 3); R(c, m.h, 2, 1, w - 4, 1); R(c, m.b, 1, 4, w - 2, 2); R(c, m.s, 1, 6, w - 2, 2); });
mount('health_window', 96, 52, 5, (c, o) => {    // a sliding service window, its ledge and its sign
  const m = matOf(o.m || 'honey'), s = o.text || 'ADMISSIONS', w = textW(s) + 14; A(c, INK, 0.25, 3, 14, 96, 36); R(c, m.o, 0, 11, 96, 36); R(c, m.l, 1, 12, 94, 34); R(c, m.h, 1, 12, 94, 1); R(c, m.s, 3, 14, 90, 30); for (let k = 0; k < 28; k++) R(c, mix(P.y3, P.c3, k / 27), 4, 15 + k, 88, 1);
  R(c, P.c2, 4, 32, 88, 11); R(c, P.s2, 12, 20, 12, 23); R(c, P.s1, 12, 26, 12, 1); R(c, P.s1, 12, 32, 12, 1); books(c, 60, 20, 26, 11, 6); R(c, P.w3, 58, 31, 30, 2); monitor(c, 32, 21, { back: true, w: 20, h: 13 }); A(c, P.u4, 0.35, 4, 15, 45, 28); R(c, m.b, 47, 14, 4, 30); R(c, m.h, 47, 14, 1, 30); for (let k = 0; k < 24; k++) A(c, P.white, 0.35, 10 + ((24 - k) >> 1), 16 + k, 4, 1);
  R(c, m.o, -4, 45, 104, 7); R(c, m.h, -3, 46, 102, 1); R(c, m.l, -3, 47, 102, 2); R(c, m.s, -3, 49, 102, 2); R(c, INK, 74, 39, 8, 7); R(c, P.y2, 75, 41, 6, 4); R(c, P.y3, 76, 40, 3, 2); paper(c, 12, 41, 13, 6);
  R(c, INK, (96 - w) >> 1, 0, w, 13); R(c, matOf(o.m2 || 'blue').b, ((96 - w) >> 1) + 1, 1, w - 2, 11); R(c, matOf(o.m2 || 'blue').h, ((96 - w) >> 1) + 1, 1, w - 2, 1); centerText(c, s, 0, 97, 4, P.white);
}, { glow: false });
mount('health_ways', 78, 40, 6, (c, o) => {      // a hospital way-finding board
  const L = o.lines || ['BILLING', 'CAFE', 'EXECUTIVE'], cols = [P.r2, P.y1, P.g2, P.p1]; A(c, INK, 0.25, 3, 3, 78, L.length * 12 + 2); R(c, INK, 0, 0, 78, L.length * 12 + 2); L.forEach((s, i) => { const dir = s[0] === '<' ? -1 : 1, t = s.replace(/^[<>]/, ''), y = 1 + i * 12; R(c, P.u1, 1, y, 76, 11); R(c, P.u2, 1, y, 76, 1); R(c, cols[i % 4], 1, y, 11, 11); for (let k = 0; k < 4; k++) R(c, P.white, dir > 0 ? 5 + k : 7 - k, y + 2 + k, 1, 7 - 2 * k); text(c, t, 16, y + 3, P.white); });
});
mount('health_trialboard', 128, 48, 4, (c, o) => { // study cards by colour in a peg grid
  board(c, 0, 0, 128, 48, 'steel', P.white, { b: 1 }); R(c, P.u1, 3, 3, 122, 8); text(c, o.title || 'STUDIES', 6, 5, P.white); const cols = ['r3', 'y2', 'g3', 'u3', 'k0', 't2', 'p1', 'y1', 'u2']; for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const x = 5 + i * 20, y = 14 + j * 11, q = P[cols[(i + j * 4) % 9]]; R(c, INK, x, y, 18, 9); R(c, q, x + 1, y + 1, 4, 7); R(c, P.c4, x + 5, y + 1, 12, 7); R(c, P.s2, x + 6, y + 3, 5 + (i * 3 + j * 5) % 6, 1); R(c, P.s3, x + 6, y + 5, 3 + (i * 5 + j) % 6, 1); } for (const [x, y] of [[21, 13], [61, 24], [101, 35]]) { ell(c, x, y, 2.5, 2.5, INK); ell(c, x, y, 1.7, 1.7, P.r2); }
});
mount('health_colddoor', 66, 58, 5, (c) => {     // the cold room's insulated door, seen from outside
  R(c, INK, 0, 0, 66, 58); R(c, P.s3, 1, 1, 64, 57); R(c, P.s5, 1, 1, 64, 1); R(c, P.s1, 5, 5, 44, 53); R(c, P.s4, 6, 6, 42, 52); R(c, P.white, 6, 6, 42, 1); R(c, P.white, 6, 6, 1, 52); R(c, P.s3, 45, 7, 3, 51); R(c, INK, 15, 12, 20, 15); R(c, P.u3, 16, 13, 18, 13); R(c, P.white, 16, 13, 18, 3); R(c, P.white, 16, 13, 4, 8); R(c, P.u4, 24, 18, 8, 6); R(c, INK, 38, 28, 14, 6); R(c, P.y2, 39, 29, 12, 3); R(c, P.y3, 39, 29, 12, 1);
  for (const y of [10, 44]) { R(c, INK, 1, y, 9, 7); R(c, P.s2, 2, y + 1, 7, 4); } R(c, INK, 52, 10, 12, 11); R(c, P.u0, 53, 11, 10, 9); text(c, '4C', 54, 13, P.t3); R(c, P.u1, 9, 34, 26, 12); centerText(c, 'COLD', 9, 27, 37, P.white);
});
mount('health_coats', 52, 40, 12, (c, o) => {    // white coats on pegs, one with a stethoscope
  R(c, P.w0, 0, 0, 52, 5); R(c, P.w3, 1, 1, 50, 3); R(c, P.w4, 1, 1, 50, 1); [[3, 0], [20, 1], [37, 0]].forEach(([x, s]) => { R(c, INK, x + 4, 4, 3, 4); rr(c, INK, x - 1, 7, 14, 31, 4); rr(c, P.s5, x, 8, 12, 29, 3); R(c, P.white, x + 1, 9, 3, 26); R(c, P.s3, x + 6, 11, 1, 25); R(c, P.s4, x + 8, 22, 3, 5); R(c, P.u2, x + 8, 15, 2, 3); if (s || o.all) { R(c, INK, x + 2, 9, 1, 9); R(c, INK, x + 9, 9, 1, 11); ell(c, x + 9, 21, 2, 2, P.s2); } });
});
