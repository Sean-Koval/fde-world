// Furniture, wall pieces and finishes for one group of companies. Same rules as furniture.js, mounts.js and grounds.js.
// Schools, a records office and two law firms: Wynmoor, Brookhollow, Pell County, Corran & Vale, Ashby Kerr.
import { P, INK, R, A, mix, line, frame, ell, rr, slab, panel, board, shadow, grain, monitor, keyboard, paper, mug, potted, books, text, centerText, textW, matOf, mulberry32, hash2 } from '../kit.js';
import { add } from '../furniture.js';
import { mount } from '../mounts.js';
import { FLOORS, WALLS } from '../grounds.js';

// ---------------------------------------------------------------- finishes
const checks = (a, b, S, o = {}) => (x, y) => {      // school linoleum: big squares, a fleck, a worn shine
  const tx = Math.floor(x / S), ty = Math.floor(y / S), lx = x - tx * S, ly = y - ty * S, m = (tx + ty) & 1 ? a : b;
  if (!lx || !ly) return mix(m.b, m.s, 0.35);
  const t = mix(m.b, m.l, 0.55 + (hash2(tx, ty) % 3) * 0.12);
  if (lx === 1 || ly === 1) return mix(t, m.h, 0.4);
  const h = hash2(x, y) % 37; return h === 0 ? mix(t, m.s, 0.45) : h === 1 ? mix(t, m.h, 0.7) : o.shine && (lx - ly + 2 * S) % S < 3 ? mix(t, m.h, 0.22) : t;
};
const pale = (a, b, t) => Object.fromEntries(Object.keys(matOf(a)).map(k => [k, mix(matOf(a)[k], matOf(b)[k], t)]));
FLOORS.law_hall = checks(matOf('cream'), pale('cream', 'sky', 0.5), 32, { shine: 1 });
const chips = (m0, cols) => (x, y) => {              // terrazzo with fat chips and brass strips
  const m = matOf(m0), base = mix(m.l, m.h, 0.45), S = 128, lx = ((x % S) + S) % S, ly = ((y % S) + S) % S; if (!lx || !ly) return P.y1; if (lx === 1 || ly === 1) return mix(base, m.h, 0.6);
  const gx = Math.floor(x / 9), gy = Math.floor(y / 8), h = hash2(gx, gy) >>> 0; if (h % 4) { const px = gx * 9 + (h >>> 4) % 5, py = gy * 8 + (h >>> 7) % 4, w = 2 + (h >>> 9) % 3, q = 1 + (h >>> 11) % 3; if (x >= px && x < px + w && y >= py && y < py + q && !((h >>> 14) % 2 && x === px && y === py)) return mix(cols[(h >>> 13) % cols.length], base, 0.45); }
  return (hash2(x, y) >>> 0) % 41 === 0 ? mix(base, m.b, 0.5) : base;
};
FLOORS.law_chips = chips('cream', [P.r3, P.y1, P.t2, P.w4, P.k1]); FLOORS.law_chips_cool = chips('white', [P.s2, P.u3, P.w4, P.s3, P.c1]);
FLOORS.law_sheet = (() => {                          // bare plywood sheets, screwed down
  const m = matOf('honey'), W = 128, H = 64;
  return (x, y) => {
    const row = Math.floor(y / H), ly = y - row * H, k = Math.floor((x + (row & 1) * 64) / W), lx = x + (row & 1) * 64 - k * W;
    if (!lx || !ly) return m.d; if (lx === 1 || ly === 1) return m.h;
    if ((lx === 6 || lx === W - 6 || lx === 64) && (ly === 6 || ly === H - 6 || ly === 32)) return P.s1;
    const w = Math.sin((ly + Math.sin((lx + k * 31) * 0.05) * 5) * 0.55 + k * 2); return w > 0.93 ? mix(m.l, m.b, 0.55) : hash2(x >> 2, y) % 17 === 0 ? mix(m.l, m.h, 0.4) : m.l;
  };
})();
FLOORS.law_lawn = (x, y) => { const h = hash2(x >> 2, y >> 2), t = mix(P.g2, P.g3, (hash2(x >> 5, y >> 5) & 1) ? 0.35 : 0.55); return h % 7 === 0 && (y & 3) > 0 && (x & 3) === 1 ? P.g4 : h % 61 === 0 && (x & 3) < 2 && (y & 3) < 2 ? P.y2 : h % 11 === 0 ? mix(P.g1, P.g2, 0.6) : t; };
Object.assign(WALLS, {
  law_sun: { up: 'cream', low: 'gold', rail: 'honey', pat: 'plain', wains: 'beads' },
  law_school: { up: 'cream', low: 'navy', rail: 'gold', pat: 'plain', wains: 'tile' },
  law_pale: { up: 'white', low: 'ash', rail: 'honey', pat: 'plain', wains: 'beads' },
  law_site: { up: 'steel', low: 'steel', rail: 'gold', pat: 'corr', wains: 'none' },
  law_ball: { up: 'cream', low: 'walnut', rail: 'gold', pat: 'pin', wains: 'panel' },
  law_red: { up: 'red', low: 'walnut', rail: 'gold', pat: 'damask', wains: 'panel' },
  law_vault: { up: 'ash', low: 'ash', rail: 'iron', pat: 'brick', wains: 'none' },
});

// ---------------------------------------------------------------- small things
const placard = (c, x, y, s, m0 = 'white', col = INK) => { const w = textW(s) + 6, m = matOf(m0); A(c, INK, 0.25, x + 1, y + 2, w, 9); R(c, m.o, x, y, w, 9); R(c, m.l, x + 1, y + 1, w - 2, 7); R(c, m.h, x + 1, y + 1, w - 2, 1); text(c, s, x + 3, y + 2, col); return w; };
const wheel = (c, x, y, r = 4) => { ell(c, x, y, r, r, INK); ell(c, x, y, r - 1.3, r - 1.3, P.s1); R(c, P.s4, x - 1, y - 1, 2, 2); };
const stackOf = (c, x, y, w, n, r, edge) => {           // sheets piled up, bottom at y
  for (let k = 0; k < n; k++) { const j = (r() * 3 | 0) - 1, f = r(); R(c, INK, x + j - 1, y - k * 3 - 3, w + 2, 4); R(c, f < 0.12 ? edge : f < 0.24 ? P.y2 : k & 1 ? P.c4 : P.white, x + j, y - k * 3 - 2, w, 2); R(c, P.s4, x + j, y - k * 3 - 1, w, 1); }
  const ty = y - n * 3; R(c, INK, x - 1, ty - 9, w + 2, 10); R(c, P.white, x, ty - 8, w, 8); R(c, edge, x + 2, ty - 7, w * 0.5 | 0, 1); for (let k = 0; k < 2; k++) R(c, P.s3, x + 2, ty - 5 + k * 2, w - 5 - k * 3, 1); return ty - 8;
};
const boxFront = (c, x, y, w, h, m0, tag) => {          // a record box, end on
  const m = matOf(m0); R(c, INK, x, y, w, h); R(c, m.b, x + 1, y + 1, w - 2, h - 2); R(c, m.l, x + 1, y + 1, w - 2, 4); R(c, m.h, x + 1, y + 1, w - 2, 1); R(c, m.s, x + 1, y + 5, w - 2, 1); R(c, m.s, x + w - 2, y + 6, 1, h - 7);
  R(c, m.d, x + (w >> 1) - 3, y + 7, 6, 2); R(c, P.white, x + 3, y + h - 7, w - 6, 5); R(c, tag || P.s2, x + 4, y + h - 6, 3, 3); R(c, P.s3, x + 8, y + h - 5, Math.max(1, w - 13), 1);
};
const slats = (c, x, y, w, h, m, S = 4) => { for (let k = 0; k < w; k++) { const q = k % S; R(c, q === 0 ? m.d : q === 1 ? m.h : q === S - 1 ? m.s : m.b, x + k, y, 1, h); } };

// ---------------------------------------------------------------- counters, rails, columns
add('law_counter', 4, 1, 56, (c, w, d, o) => {          // a public counter: papers on top, glass if asked for
  const m = matOf(o.m || 'oak'), s = slab(c, 0, d - 27, w, 23, 34, m, { top: o.top || 'white', r: 3 }), n = Math.max(1, Math.round((w - 8) / 32)), pw = (w - 8) / n;
  for (let k = 0; k < n; k++) { const x = 4 + k * pw | 0; panel(c, x, s.fy + 2, (pw | 0) - 2, s.fh - 6, m); R(c, m.d, x + 4, s.fy + 6, (pw | 0) - 10, s.fh - 14); R(c, mix(m.b, m.l, 0.4), x + 5, s.fy + 7, (pw | 0) - 12, s.fh - 16); }
  R(c, INK, 2, s.fy + s.fh - 2, w - 4, 3); R(c, P.y1, 2, s.fy + s.fh - 3, w - 4, 1);
  if (o.glass) for (let x = 8, i = 0; x + 52 <= w; x += 60, i++) { monitor(c, x + 28, s.ty - 13, { back: true }); A(c, P.u4, 0.3, x, s.ty - 24, 52, 34); A(c, P.white, 0.55, x + 7, s.ty - 21, 2, 18); A(c, P.white, 0.3, x + 11, s.ty - 23, 1, 18); frame(c, m.o, x, s.ty - 25, 52, 36); R(c, m.h, x + 1, s.ty - 24, 50, 1); R(c, INK, x + 14, s.ty + 5, 24, 6); R(c, P.s1, x + 15, s.ty + 6, 22, 3); paper(c, x + 21, s.ty + 11, 9, 7); placard(c, x + 3, s.ty - 34, String.fromCharCode(65 + i + (o.from || 0)), o.accent || 'red', P.white); }
  else {
    const r = mulberry32((o.seed || 1) * 77); for (let x = 10, k = (o.seed || 0) % 4; x < w - 26; x += 34 + (r() * 10 | 0), k++) {
      const q = k % 4; if (q === 0) { R(c, INK, x, s.ty + 2, 24, 12); R(c, P.s1, x + 1, s.ty + 3, 22, 10); for (let j = 0; j < 3; j++) { R(c, [P.white, P.y3, P.k1][j], x + 2 + j * 7, s.ty + 1, 6, 9); R(c, P.s3, x + 3 + j * 7, s.ty + 4, 4, 1); } }
      else if (q === 1) { ell(c, x + 8, s.ty + 13, 7, 3, INK); ell(c, x + 8, s.ty + 10, 6, 5, (dx, dy) => (dx + dy < -0.4 ? P.white : dx + dy < 0.3 ? P.y2 : P.y0)); R(c, INK, x + 7, s.ty + 3, 3, 2); }
      else if (q === 2) { paper(c, x, s.ty + 4, 13, 14, { head: P.u2 }); line(c, P.u1, x + 15, s.ty + 14, x + 21, s.ty + 7, 1); R(c, P.y2, x + 21, s.ty + 6, 2, 2); }
      else monitor(c, x, s.ty - 13, { back: true });
    }
  }
  if (o.text) placard(c, (w - textW(o.text) - 6) >> 1, s.fy + (s.fh >> 1) - 5, o.text, 'cream', m.d);
}, { stretch: true });
add('law_rail', 3, 1, 12, (c, w, d, o) => {             // a balustrade: turned spindles, a polished top
  const m = matOf(o.m || 'oak'), y0 = d - 40; shadow(c, 0, d - 9, w, 6); R(c, m.o, 0, d - 13, w, 7); R(c, m.b, 1, d - 12, w - 2, 5); R(c, m.h, 1, d - 12, w - 2, 1);
  for (let x = 13; x < w - 14; x += 10) { R(c, INK, x, y0 + 7, 6, d - 20 - y0); R(c, m.b, x + 1, y0 + 7, 4, d - 20 - y0); R(c, m.h, x + 1, y0 + 8, 1, d - 22 - y0); ell(c, x + 3, y0 + 16, 3.4, 5, INK); ell(c, x + 3, y0 + 16, 2.4, 4, (dx, dy) => (dx < -0.2 ? m.h : m.b)); }
  R(c, m.o, 0, y0, w, 9); R(c, m.l, 1, y0 + 1, w - 2, 4); R(c, m.h, 1, y0 + 1, w - 2, 1); R(c, m.s, 1, y0 + 5, w - 2, 3);
  for (const x of [0, w - 12]) { R(c, m.o, x, y0 - 4, 12, d - y0); R(c, m.b, x + 1, y0 - 3, 10, d - y0 - 3); R(c, m.h, x + 1, y0 - 3, 2, d - y0 - 4); R(c, m.s, x + 9, y0 + 1, 2, d - y0 - 8); panel(c, x + 3, y0 + 7, 6, 20, m); R(c, m.o, x - 0, y0 - 6, 12, 5); R(c, m.h, x + 1, y0 - 5, 10, 2); ell(c, x + 6, y0 - 9, 4.5, 4.5, INK); ell(c, x + 6, y0 - 9, 3.5, 3.5, (dx, dy) => (dx + dy < -0.3 ? P.y3 : P.y1)); }
}, { stretch: true, solid: [0, 0.6, 3, 0.28] });
add('law_column', 1, 1, 92, (c, w, d, o) => {           // a fluted column, cut at the ceiling
  const m = matOf(o.m || 'cream'), top = d - 106; ell(c, 19, d - 8, 17, 7, (dx, dy, q) => (q < 0.99 ? mix(P.ink, P.s1, 0.15) : null));
  rr(c, m.o, 1, d - 20, 30, 16, 2); R(c, m.l, 2, d - 19, 28, 6); R(c, m.h, 2, d - 19, 28, 1); R(c, m.s, 2, d - 12, 28, 6); R(c, m.d, 2, d - 7, 28, 1);
  rr(c, m.o, 3, d - 27, 26, 9, 3); R(c, m.b, 5, d - 26, 22, 6); R(c, m.h, 5, d - 26, 14, 1);
  R(c, m.o, 6, top + 14, 20, 66); const T = [m.h, m.h, m.b, m.h, m.l, m.s, m.l, m.l, m.s, m.l, m.b, m.d, m.b, m.s, m.d, m.s, m.s, m.d]; for (let k = 0; k < 18; k++) R(c, T[k], 7 + k, top + 15, 1, 64);
  R(c, m.d, 7, top + 15, 18, 3);
  rr(c, m.o, 3, top + 4, 26, 12, 3); R(c, m.b, 4, top + 7, 24, 7); R(c, m.h, 5, top + 6, 22, 2); ell(c, 7, top + 11, 4, 4, m.o); ell(c, 7, top + 11, 2.6, 2.6, m.l); ell(c, 25, top + 11, 4, 4, m.o); ell(c, 25, top + 11, 2.6, 2.6, m.s);
  R(c, m.o, 1, top, 30, 6); R(c, m.l, 2, top + 1, 28, 4); R(c, m.h, 2, top + 1, 28, 1);
});

// ---------------------------------------------------------------- records
add('law_stack', 4, 1, 84, (c, w, d, o) => {
  const r = mulberry32((o.seed || 1) * 313 + 5), full = o.kind === 'roll' ? 4 : o.rows || 4, top = d - 12 - full * 22; shadow(c, 0, d - 6, w, 8);
  if (o.kind === 'roll') {                              // rolling shelves: each bay an end panel with a hand wheel
    const m = matOf(o.m || 'teal'), n = Math.round(w / 32), open = o.open ?? n >> 1; R(c, INK, 0, d - 7, w, 5); R(c, P.s3, 0, d - 6, w, 1); R(c, P.s1, 0, d - 4, w, 1);
    for (let k = 0; k < n; k++) {
      const x = k * 32; R(c, INK, x, top + 8, 32, 86);
      if (k === open) { R(c, m.d, x + 2, top + 12, 28, 80); for (let j = 0; j < 4; j++) { const y = top + 13 + j * 20; for (let q = 0; q < 12; q++) { const col = [P.c3, P.c4, P.w4, P.y3, P.c2][r() * 5 | 0], h = 12 + (r() * 4 | 0); R(c, col, x + 4 + q * 2, y + 17 - h, 2, h); R(c, mix(col, INK, 0.35), x + 5 + q * 2, y + 17 - h, 1, h); if (r() < 0.3) R(c, P.r2, x + 4 + q * 2, y + 17 - h, 2, 2); } R(c, P.s3, x + 2, y + 17, 28, 2); R(c, P.s1, x + 2, y + 19, 28, 1); } R(c, INK, x, top + 8, 32, 3); }
      else {
        R(c, m.b, x + 1, top + 18, 30, 74); R(c, m.h, x + 1, top + 18, 1, 74); R(c, m.s, x + 28, top + 18, 3, 74); R(c, m.l, x + 1, top + 9, 30, 8); R(c, m.h, x + 1, top + 9, 30, 1); R(c, m.d, x + 1, top + 17, 30, 1);
        panel(c, x + 5, top + 22, 21, 16, m); R(c, P.white, x + 8, top + 25, 15, 9); text(c, ['A-C', 'D-G', 'H-L', 'M-P', 'Q-S', 'T-Z'][k % 6], x + 10, top + 27, m.d);
        const cx = x + 15.5, cy = top + 60; ell(c, cx + 1, cy + 2, 11, 11, mix(m.b, INK, 0.35)); ell(c, cx, cy, 11, 11, (dx, dy, q) => (q > 0.9 ? INK : q > 0.66 ? (dx + dy < 0 ? P.s5 : P.s3) : q > 0.56 ? INK : null)); for (let j = 0; j < 3; j++) { const a = j * 2.094 + k; line(c, P.s4, cx | 0, cy, cx + Math.cos(a) * 6 | 0, cy + Math.sin(a) * 6 | 0, 2); } ell(c, cx, cy, 3, 3, INK); ell(c, cx, cy, 2, 2, P.y2);
        R(c, m.d, x + 4, top + 86, 24, 1);
      }
    }
    return;
  }
  const m = matOf(o.m || 'iron'), bw = Math.floor((w - 9) / Math.round((w - 9) / 21)) - 1, rows = o.rows || 4, rh = 22;    // steel racking, four shelves of record boxes
  R(c, INK, 0, top + 6, w, rows * 22 + 2); R(c, mix(m.d, INK, 0.4), 3, top + 8, w - 6, rows * 22 - 4);
  for (let j = 0; j < rows; j++) {
    const y = top + 8 + j * rh; for (let x = 5; x + bw <= w - 4; x += bw + 1) { const q = r(); if (q < 0.08) { R(c, mix(m.d, INK, 0.2), x, y + 3, bw, rh - 6); continue; } const h = q < 0.2 ? 14 : 18; boxFront(c, x, y + rh - 4 - h, bw, h, q < 0.72 ? (o.box || 'honey') : q < 0.88 ? 'oak' : 'cream', [P.r2, P.u2, P.s2, P.g2, P.y1][r() * 5 | 0]); }
    R(c, INK, 0, y + rh - 4, w, 4); R(c, m.h, 0, y + rh - 4, w, 1); R(c, m.b, 0, y + rh - 3, w, 2);
  }
  for (let x = 0; x < w - 40; x += Math.max(60, (w - 5) / Math.round(w / 96) | 0)) { const q = x ? 2 + Math.round((x - 2) / (bw + 1)) * (bw + 1) : 0; const ph = rows * 22 + 8; R(c, INK, q, top + 2, 5, ph); R(c, m.l, q + 1, top + 3, 2, ph - 2); R(c, m.h, q + 1, top + 3, 1, ph - 2); for (let y = top + 8; y < d - 6; y += 6) R(c, INK, q + 2, y, 1, 2); } R(c, INK, w - 5, top + 2, 5, rows * 22 + 8); R(c, m.l, w - 4, top + 3, 2, rows * 22 + 6);
  placard(c, 10, top + 1, o.text || 'AISLE ' + (o.seed || 1), 'gold');
}, { stretch: true });
add('law_ladder', 1, 1, 88, (c, w, d, o) => {           // a rolling ladder leaning on the shelves behind it
  const m = matOf(o.m || 'honey'), n = 9; ell(c, 17, d - 5, 13, 3, mix(P.ink, P.s0, 0.2));
  const X = t => 9 - t * 5, y0 = d - 112, H = 102;
  for (let k = 1; k < n; k++) { const t = k / n, y = y0 + t * H | 0, x = X(t) | 0, ww = 32 - 2 * x; A(c, INK, 0.3, x + 2, y + 4, ww - 2, 2); R(c, m.o, x, y, ww, 5); R(c, m.l, x, y + 1, ww, 2); R(c, m.h, x, y + 1, ww, 1); R(c, m.s, x, y + 3, ww, 1); }
  for (let i = 0; i < H; i++) { const x = X(i / H) | 0, y = y0 + i; R(c, m.o, x - 1, y, 5, 1); R(c, m.h, x, y, 1, 1); R(c, m.b, x + 1, y, 2, 1); R(c, m.o, 28 - x, y, 5, 1); R(c, m.l, 29 - x, y, 1, 1); R(c, m.s, 30 - x, y, 2, 1); }
  for (const x of [8, 20]) { R(c, INK, x, y0 - 3, 5, 6); R(c, P.y2, x + 1, y0 - 2, 3, 3); } wheel(c, 5, d - 7); wheel(c, 28, d - 7);
}, { solid: [0.1, 0.5, 0.8, 0.4] });
add('law_piles', 1, 1, 34, (c, w, d, o) => {             // stacks of paper nobody has got to yet
  const r = mulberry32((o.seed || 1) * 57), e = matOf(o.m || 'red').b, k = o.n || 9; if (o.up) c.translate(0, -o.up); else shadow(c, 2, d - 6, 27, 7);
  stackOf(c, 13, d - 12, 16, k, r, e); stackOf(c, 2, d - 6, 16, Math.max(2, k - 4), r, P.u2); if (o.band !== false) { R(c, P.r2, 19, d - 11 - k * 3, 2, k * 3); }
}, { solid: [0.05, 0.45, 0.9, 0.5] });
add('law_sealed', 2, 1, 38, (c, w, d, o) => {            // a steel trolley: sealed boxes, or hanging files
  shadow(c, 3, d - 5, w - 8, 6); for (const x of [8, w - 9]) wheel(c, x, d - 6);
  R(c, INK, 2, d - 16, w - 4, 6); R(c, P.s4, 3, d - 15, w - 6, 2); R(c, P.s2, 3, d - 13, w - 6, 2);
  if (o.kind === 'files') {
    const r = mulberry32((o.seed || 1) * 91); for (const y of [d - 38, d - 62]) { R(c, INK, 4, y, w - 8, 22); R(c, P.s0, 5, y + 1, w - 10, 20); for (let x = 7; x < w - 10; x += 4) { const col = [P.w4, P.c3, P.y3, P.k1, P.u4, P.c4][r() * 6 | 0], h = 13 + (r() * 5 | 0); R(c, INK, x, y + 19 - h, 5, h); R(c, col, x + 1, y + 20 - h, 3, h - 1); R(c, mix(col, P.white, 0.5), x + 1, y + 20 - h, 1, h - 1); } R(c, INK, 3, y + 18, w - 6, 5); R(c, P.s3, 4, y + 19, w - 8, 2); }
  } else {
    const bx = (x, y, ww, h) => { R(c, INK, x, y, ww, h); R(c, P.s5, x + 1, y + 1, ww - 2, 7); R(c, P.white, x + 1, y + 1, ww - 2, 1); R(c, P.s4, x + 1, y + 8, ww - 2, h - 9); R(c, P.s3, x + ww - 3, y + 8, 2, h - 9); R(c, P.r1, x + 1, y + 12, ww - 2, 5); R(c, P.r3, x + 1, y + 12, ww - 2, 1); R(c, P.r2, x + (ww >> 1) - 2, y + 1, 4, h - 2); ell(c, x + (ww >> 1), y + 14.5, 4, 4, INK); ell(c, x + (ww >> 1), y + 14.5, 3, 3, P.y2); };
    bx(5, d - 37, 26, 22); bx(32, d - 37, 26, 22); bx(18, d - 58, 26, 22);
  }
  for (const x of [1, w - 5]) { R(c, INK, x, d - 64, 4, 52); R(c, P.s4, x + 1, d - 63, 1, 50); R(c, P.s2, x + 2, d - 63, 1, 50); }
});
add('law_scanner', 3, 1, 52, (c, w, d, o) => {           // an overhead scanner: a cradle, two lamps, a camera arm
  const m = matOf(o.m || 'steel'), s = slab(c, 0, d - 30, w, 26, 24, m, { top: 'char', flat: true });
  panel(c, 5, s.fy + 1, 26, s.fh - 1, m, { knob: INK }); panel(c, w - 31, s.fy + 1, 26, s.fh - 1, m, { knob: INK }); R(c, INK, 34, s.fy + 1, w - 68, s.fh);
  A(c, P.y3, 0.35, 14, s.ty + 2, 46, 20);
  R(c, INK, 18, s.ty + 5, 38, 15); for (let k = 0; k < 2; k++) { R(c, k ? P.white : P.c4, 19 + k * 18, s.ty + 6, 18, 12); for (let j = 0; j < 4; j++) R(c, P.s3, 21 + k * 18, s.ty + 8 + j * 2, 12 - (j * 3) % 5, 1); } R(c, P.s2, 36, s.ty + 5, 1, 14);
  R(c, INK, 35, s.ty - 40, 5, 42); R(c, P.s3, 36, s.ty - 39, 1, 40); R(c, P.s1, 37, s.ty - 39, 2, 40);
  R(c, INK, 6, s.ty - 34, 62, 5); R(c, P.s4, 7, s.ty - 33, 60, 1); R(c, P.s2, 7, s.ty - 32, 60, 2);
  for (const x of [2, 56]) { R(c, INK, x, s.ty - 31, 16, 8); R(c, P.s2, x + 1, s.ty - 30, 14, 3); R(c, P.y3, x + 1, s.ty - 26, 14, 2); A(c, P.y3, 0.2, x - 1, s.ty - 23, 18, 22); }
  R(c, INK, 31, s.ty - 44, 13, 12); R(c, P.s1, 32, s.ty - 43, 11, 10); ell(c, 37.5, s.ty - 38, 3, 3, INK); R(c, P.u3, 36, s.ty - 40, 2, 2);
  monitor(c, 70, s.ty - 12, { art: 'doc', w: 22 }); R(c, P.g3, 64, s.ty + 14, 3, 2);
});
add('law_reading', 5, 2, 22, (c, w, d, o) => {           // a reading table with green shades down the middle
  const m = matOf(o.m || 'oak'), s = slab(c, 2, 6, w - 4, d - 18, 22, m, { r: 4, seed: o.seed || 3 }); A(c, INK, 0.5, 4, s.fy + 3, w - 8, s.fh - 2); for (const x of [8, w - 22]) { R(c, m.o, x, s.fy, 14, s.fh + 3); R(c, m.b, x + 1, s.fy, 12, s.fh + 2); R(c, m.h, x + 1, s.fy, 1, s.fh + 1); R(c, m.s, x + 10, s.fy, 3, s.fh + 2); }
  R(c, m.d, 8, s.ty + (s.th >> 1), w - 16, 1); const r = mulberry32((o.seed || 1) * 37), n = Math.max(2, Math.round(w / 66)), g = matOf(o.shade || 'green');
  for (let k = 0; k < n * 2; k++) { const x = 12 + (k >> 1) * ((w - 24) / n) + (r() * 14 | 0) | 0, y = s.ty + (k & 1 ? 29 : 2) + (r() * 4 | 0); if (r() < 0.45) { R(c, INK, x, y, 26, 13); R(c, P.c4, x + 1, y + 1, 12, 10); R(c, P.white, x + 13, y + 1, 12, 10); for (let j = 0; j < 4; j++) { R(c, P.s3, x + 3, y + 3 + j * 2, 8, 1); R(c, P.s3, x + 15, y + 3 + j * 2, 7, 1); } R(c, m.d, x + 13, y + 1, 1, 11); } else if (r() < 0.6) { paper(c, x, y, 11, 13, { head: P.r2 }); paper(c, x + 9, y + 1, 11, 12); } else { R(c, INK, x, y + 3, 20, 8); R(c, [P.r2, P.u2, P.g2][r() * 3 | 0], x + 1, y + 4, 18, 4); R(c, P.c4, x + 1, y + 8, 18, 2); } }
  for (let k = 0; k < n; k++) { const x = (k + 0.5) * w / n | 0, y = s.ty + (s.th >> 1); A(c, P.y3, 0.22, x - 22, y - 7, 44, 14); ell(c, x, y + 2, 7, 3, INK); ell(c, x, y + 1, 6, 2.4, P.y1); R(c, INK, x - 2, y - 14, 4, 16); R(c, P.y2, x - 1, y - 14, 1, 15); rr(c, INK, x - 15, y - 24, 30, 11, 4); rr(c, g.b, x - 14, y - 23, 28, 9, 4); R(c, g.h, x - 11, y - 22, 20, 1); R(c, g.l, x - 12, y - 21, 23, 2); R(c, P.y3, x - 13, y - 15, 26, 1); }
}, { stretch: true });

// ---------------------------------------------------------------- the college
add('law_ticket', 1, 1, 46, (c, w, d, o) => {            // take a number
  const m = matOf(o.m || 'red'); shadow(c, 8, d - 7, 16, 6); ell(c, 16, d - 7, 10, 4, INK); ell(c, 16, d - 8, 9, 3, (dx) => (dx < -0.2 ? P.s4 : P.s2)); R(c, INK, 13, d - 44, 6, 37); R(c, P.s4, 14, d - 44, 1, 36); R(c, P.s2, 15, d - 44, 3, 36);
  ell(c, 16, d - 50, 11, 10, INK); ell(c, 16, d - 50, 10, 9, (dx, dy) => (dx + dy < -0.55 ? m.h : dx + dy < 0.35 ? m.l : m.s)); ell(c, 16, d - 51, 5, 4, INK); ell(c, 16, d - 51, 4, 3, P.white); R(c, INK, 11, d - 44, 11, 4); R(c, P.white, 13, d - 42, 7, 9); R(c, P.s3, 13, d - 34, 7, 1); text(c, '7', 15, d - 41, m.b);
  R(c, INK, 3, d - 77, 26, 16); R(c, P.white, 4, d - 76, 24, 14); R(c, m.b, 4, d - 76, 24, 4); R(c, P.s1, 7, d - 69, 18, 1); R(c, P.s1, 9, d - 66, 14, 1); R(c, INK, 15, d - 61, 2, 3);
});
add('law_booth', 4, 1, 46, (c, w, d, o) => {              // the padded back of a booth, with short wings
  const m = matOf(o.m || 'coral'), t = matOf(o.trim || 'honey'), y0 = d - 64; shadow(c, 0, d - 14, w, 8);
  R(c, t.o, 0, y0, w, 50); R(c, t.l, 1, y0 + 1, w - 2, 5); R(c, t.h, 1, y0 + 1, w - 2, 1); R(c, t.s, 1, y0 + 6, w - 2, 1);
  for (let x = 4; x < w - 6; x += 24) { const q = Math.min(24, w - 4 - x); R(c, m.s, x, y0 + 7, q, 40); R(c, m.b, x + 1, y0 + 8, q - 2, 37); R(c, m.l, x + 1, y0 + 8, q - 2, 1); R(c, m.l, x + 1, y0 + 8, 1, 36); A(c, INK, 0.12, x + q - 5, y0 + 9, 3, 36); }
  if (o.notes !== false) { const r = mulberry32((o.seed || 1) * 19); for (let k = 0; k < (w >> 5) + 1; k++) { const x = 12 + k * 30 + (r() * 9 | 0); if (x > w - 24) break; const q = r(); if (q < 0.55) paper(c, x, y0 + 11 + (r() * 7 | 0), 8, 9, { fill: [P.y3, P.k1, P.u4, P.g4][r() * 4 | 0] }); else paper(c, x, y0 + 11, 11, 14, { head: P.r2 }); } }
  if (o.n) { ell(c, w >> 1, y0 - 1, 9, 9, INK); ell(c, w >> 1, y0 - 1, 8, 8, P.white); centerText(c, String(o.n), (w >> 1) - 10, 21, y0 - 3, m.d); }
  for (const x of [0, w - 9]) { rr(c, t.o, x, y0 - 1, 9, d - 6 - y0, 2); R(c, t.b, x + 1, y0, 7, d - 9 - y0); R(c, t.h, x + 1, y0, 1, d - 9 - y0); R(c, t.l, x + 1, y0, 7, 12); R(c, t.s, x + 6, y0 + 12, 2, d - 22 - y0); }
}, { stretch: true, solid: [0, 0.35, 4, 0.4] });
add('law_lab', 4, 1, 34, (c, w, d, o) => {                // a long bench of screens. back: true shows the cables instead
  const m = matOf(o.m || 'white'), H = 22, s = slab(c, 0, o.back ? d - 30 : 2, w, 26, H, m, { top: o.top, flat: !o.top }), S = o.step || 40, n = Math.floor((w - 4) / S), x0 = (w - n * S) >> 1, r = mulberry32((o.seed || 1) * 47);
  if (o.back) for (let k = 0; k < Math.round(w / 32); k++) panel(c, 3 + k * 32, s.fy + 1, 26, s.fh - 1, m); else { R(c, INK, 5, s.fy, w - 10, s.fh + 1); for (let k = 0; k <= n; k++) { const x = Math.min(w - 9, 3 + k * S); R(c, m.o, x, s.fy, 6, s.fh + 2); R(c, m.b, x + 1, s.fy, 3, s.fh + 1); } for (let k = 0; k < n; k++) line(c, P.s1, x0 + k * S + 14, s.fy, x0 + k * S + 26, s.fy + 6); }
  for (let k = 0; k < n; k++) {
    const x = x0 + k * S, a = (o.arts || ['doc', 'table', 'mail', 'doc'])[(k + (o.seed || 0)) % 4];
    monitor(c, x + ((S - 24) >> 1), s.ty - 13, o.back ? { back: true } : { art: a, seed: (o.seed || 1) * 5 + k });
    if (o.back) { line(c, INK, x + (S >> 1), s.ty + 10, x + (S >> 1) + 5, s.ty + 22); } else keyboard(c, x + ((S - 24) >> 1), s.ty + 13, 15);
    const q = r(); if (q < 0.3) mug(c, x + S - 9, s.ty + 8, ['red', 'gold', 'teal'][k % 3]); else if (q < 0.6) paper(c, x - 1, s.ty + 9, 8, 10, { fill: q < 0.4 ? P.y3 : P.white });
  }
}, { stretch: true, seat: 'front' });
add('law_cart', 3, 1, 84, (c, w, d, o) => {               // the coffee cart: awning, urn, buns under glass
  const m = matOf(o.m || 'coral'), t = matOf(o.wood || 'honey'), s = slab(c, 5, d - 34, w - 12, 24, 26, t, { r: 2 }); wheel(c, 18, d - 8, 8); wheel(c, w - 22, d - 8, 8);
  slats(c, 8, s.fy + 1, w - 18, s.fh - 4, matOf(t), 8); R(c, INK, 34, s.fy + 2, 30, 13); R(c, P.g0, 35, s.fy + 3, 28, 11); text(c, 'COFFEE', 38, s.fy + 6, P.y3);
  R(c, INK, 13, s.ty - 17, 17, 24); R(c, P.s4, 14, s.ty - 16, 15, 22); R(c, P.white, 15, s.ty - 16, 2, 20); R(c, P.s2, 26, s.ty - 16, 3, 22); ell(c, 21, s.ty - 18, 6, 3, INK); ell(c, 21, s.ty - 18, 5, 2, P.s5); R(c, INK, 19, s.ty + 1, 6, 3); R(c, P.r3, 20, s.ty - 4, 3, 2);
  for (let k = 0; k < 3; k++) { R(c, INK, 33 + k * 6, s.ty - 6 + k, 7, 12); R(c, P.white, 34 + k * 6, s.ty - 5 + k, 5, 10); R(c, m.b, 34 + k * 6, s.ty - 1 + k, 5, 3); }
  R(c, INK, 54, s.ty - 9, 28, 19); for (let j = 0; j < 2; j++) for (let k = 0; k < 4; k++) ell(c, 58.5 + k * 6.4, s.ty - 1 + j * 7, 3, 2.4, [P.w4, P.y1, P.w3, P.k1][(k + j) % 4]); A(c, P.u4, 0.32, 55, s.ty - 8, 26, 17); A(c, P.white, 0.6, 57, s.ty - 7, 2, 14); R(c, P.s4, 55, s.ty, 26, 1);
  for (const x of [6, w - 12]) { R(c, INK, x, s.ty - 48, 5, 54); R(c, t.l, x + 1, s.ty - 48, 1, 53); R(c, t.b, x + 2, s.ty - 48, 2, 53); }
  const ay = s.ty - 68; A(c, INK, 0.2, 6, ay + 28, w - 12, 5); R(c, INK, 0, ay, w - 1, 24); for (let x = 1; x < w - 2; x++) { const q = ((x - 1) / 10 | 0) & 1, f = q ? P.white : m.b; R(c, q ? P.white : m.l, x, ay + 1, 1, 7); R(c, f, x, ay + 8, 1, 14); } R(c, P.white, 1, ay + 1, w - 3, 1); A(c, INK, 0.12, 1, ay + 15, w - 3, 7);
  for (let k = 0; k * 10 < w - 6; k++) { ell(c, 6 + k * 10, ay + 23, 5.5, 5.5, (dx, dy) => (dy > 0 ? INK : null)); ell(c, 6 + k * 10, ay + 22.5, 4.4, 4.4, (dx, dy) => (dy > -0.1 ? (k & 1 ? P.s5 : m.b) : null)); }
});
const blobs = (c, cx, cy, rx, ry, seed, n, size) => { const r = mulberry32(seed * 17 + 5), L = []; for (let k = 0; k < n; k++) { const a = r() * 6.28, q = Math.sqrt(r()) * 0.92; L.push([cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q, size + r() * size * 0.6]); } L.sort((p, q) => p[1] - q[1]); for (const [x, y, s] of L) ell(c, x, y + 1, s + 1.6, s * 0.78 + 1.6, P.g0); for (const [x, y, s] of L) { const sh = (y - cy) / ry * 0.35 + (x - cx) / rx * 0.25; ell(c, x, y, s, s * 0.78, (dx, dy, dd) => { const l = dx + dy + sh; return l < -0.75 ? P.g4 : l < 0.05 ? P.g3 : dd > 0.82 || l > 0.75 ? P.g1 : P.g2; }); } };
add('law_tree', 2, 2, 78, (c, w, d, o) => {                // an indoor tree with a bench round it
  const m = matOf(o.m || 'honey'); ell(c, 35, d - 16, 30, 14, mix(P.ink, P.s1, 0.2)); ell(c, 32, d - 19, 31, 15, m.o); ell(c, 32, d - 20, 30, 14, (dx, dy) => (((dx + 1) * 30 | 0) % 6 === 0 ? m.d : dx < 0 ? m.b : m.s)); ell(c, 32, d - 27, 31, 15, m.o); ell(c, 32, d - 28, 30, 14, (dx, dy, q) => (q > 0.95 ? m.h : Math.floor(Math.atan2(dy, dx) * 5) % 2 ? m.l : mix(m.l, m.b, 0.35)));
  ell(c, 32, d - 30, 19, 9, m.o); ell(c, 32, d - 29, 18, 8, P.w0); ell(c, 32, d - 28, 16, 6, P.w1); for (let k = 0; k < 7; k++) R(c, k & 1 ? P.g2 : P.g3, 18 + k * 4, d - 31 + (k * 5 % 6), 3, 2);
  for (let i = 0; i < 44; i++) { const q = i > 36 ? (i - 36) >> 1 : 0; R(c, INK, 28 - q, d - 70 + i, 9 + 2 * q, 1); R(c, P.w2, 29 - q, d - 70 + i, 7 + 2 * q, 1); R(c, P.w3, 29 - q, d - 70 + i, 2, 1); if (i % 5 === 0) R(c, P.w1, 33, d - 70 + i, 2, 2); }
  line(c, INK, 31, d - 56, 14, d - 76, 3); line(c, P.w2, 31, d - 56, 14, d - 76, 1); line(c, INK, 34, d - 58, 50, d - 78, 3); line(c, P.w2, 34, d - 58, 50, d - 78, 1);
  blobs(c, 32, d - 100, 30, 28, o.seed || 3, 34, 7);
}, { sway: true });

// ---------------------------------------------------------------- the school
const pupil = (c, w, d, o, part) => {                          // a pupil's desk and chair, seen from the back of the class
  const m = matOf(o.m || 'blue'), r = mulberry32((o.seed || 1) * 71); if (part !== 'chair') { const s = slab(c, 1, 0, 30, 18, 16, 'honey', { r: 3, seed: o.seed || 1 }); R(c, INK, 2, s.fy + 2, 28, s.fh); for (const x of [3, 26]) { R(c, INK, x, s.fy, 3, 14); R(c, P.s3, x, s.fy, 1, 13); }
  const q = (o.seed || 1) % 4; if (q === 0) paper(c, 7, s.ty + 3, 11, 12, { head: P.r2 }); else if (q === 1) { R(c, INK, 6, s.ty + 4, 16, 10); R(c, P.t2, 7, s.ty + 5, 14, 8); R(c, P.t3, 7, s.ty + 5, 2, 8); R(c, P.white, 11, s.ty + 7, 7, 3); } else if (q === 2) { paper(c, 5, s.ty + 4, 10, 11); R(c, INK, 18, s.ty + 5, 9, 7); R(c, P.k0, 19, s.ty + 6, 7, 5); } line(c, P.y1, 21, s.ty + 13, 26, s.ty + 9); }
  if (part === 'desk') return; const y = d - 25; A(c, INK, 0.25, 6, d - 5, 23, 5); for (const x of [7, 23]) { R(c, INK, x, y + 8, 3, 15); R(c, P.s3, x, y + 8, 1, 14); } rr(c, INK, 5, y + 4, 22, 8, 2); R(c, m.l, 6, y + 5, 20, 4); rr(c, INK, 5, y - 5 + (r() * 2 | 0), 22, 12, 3); rr(c, m.b, 6, y - 4, 20, 10, 3); R(c, m.h, 8, y - 4, 16, 1); R(c, m.s, 7, y + 3, 18, 2); R(c, INK, 12, y - 1, 8, 2);
};
add('law_sdesk', 1, 1, 18, (c, w, d, o) => pupil(c, w, d, o), { solid: [0.04, 0.05, 0.92, 0.9] });
add('law_pdesk', 1, 1, 18, (c, w, d, o) => pupil(c, w, d, o, 'desk'), { solid: [0.04, 0.05, 0.92, 0.4] });   // the same in two parts, so someone can sit between them
add('law_pchair', 1, 1, 18, (c, w, d, o) => pupil(c, w, d, o, 'chair'), { solid: [0.04, 0.45, 0.92, 0.5] });
add('law_lockers', 4, 1, 66, (c, w, d, o) => {
  const m1 = matOf(o.m || 'blue'), m2 = matOf(o.m2 || o.m || 'blue'), top = d - 82, r = mulberry32((o.seed || 1) * 29); shadow(c, 0, d - 6, w, 7); R(c, INK, 0, top, w, 78); R(c, m1.l, 1, top + 1, w - 2, 8); R(c, m1.h, 1, top + 1, w - 2, 1);
  for (let x = 0, k = 0; x + 16 <= w; x += 16, k++) {
    const m = (k >> 1) & 1 ? m2 : m1, y = top + 10; R(c, INK, x, y, 16, 62); R(c, m.b, x + 1, y + 1, 14, 60); R(c, m.h, x + 1, y + 1, 1, 60); R(c, m.l, x + 2, y + 1, 12, 1); R(c, m.s, x + 13, y + 2, 2, 59);
    for (let j = 0; j < 3; j++) { R(c, m.d, x + 4, y + 5 + j * 3, 8, 1); R(c, m.d, x + 4, y + 50 + j * 3, 8, 1); } R(c, P.white, x + 5, y + 17, 6, 4); R(c, m.d, x + 6, y + 18, 3, 1); R(c, INK, x + 9, y + 27, 4, 8); R(c, P.s4, x + 10, y + 28, 2, 6); if (r() < 0.4) { ell(c, x + 11, y + 36, 2.4, 2.4, INK); R(c, P.y2, x + 10, y + 35, 2, 2); }
    const q = r(); if (q < 0.1) R(c, P.y2, x + 3, y + 39, 5, 5); else if (q < 0.2) { R(c, P.k1, x + 3, y + 40, 6, 5); R(c, P.r2, x + 4, y + 41, 2, 2); } else if (q < 0.26) { R(c, P.r2, x + 13, y + 44, 2, 12); R(c, P.r3, x + 12, y + 50, 2, 9); }
  }
  R(c, INK, 0, d - 10, w, 6); R(c, m1.d, 1, d - 9, w - 2, 3);
  if (o.on !== 'none') { ell(c, 24, top - 3, 7, 7, INK); ell(c, 24, top - 3, 6, 6, (dx, dy) => (Math.abs(dx) < 0.15 || Math.abs(dy) < 0.15 ? P.w1 : dx + dy < -0.3 ? P.y1 : P.w3)); boxFront(c, w - 44, top - 14, 26, 18, 'honey', P.r2); }
}, { stretch: true });
add('law_trophy', 3, 1, 66, (c, w, d, o) => {
  const m = matOf(o.m || 'walnut'), top = d - 82; shadow(c, 0, d - 6, w, 7); R(c, m.o, 0, top, w, 78); R(c, m.l, 1, top + 1, w - 2, 8); R(c, m.h, 1, top + 1, w - 2, 1); R(c, m.b, 1, top + 9, w - 2, 66); R(c, INK, 5, top + 12, w - 10, 46); R(c, mix(P.w1, P.y1, 0.35), 6, top + 13, w - 12, 44); R(c, mix(P.y1, P.y3, 0.4), 6, top + 13, w - 12, 2);
  const cup = (x, y, k, a, b, h) => { R(c, INK, x - 1, y - 4, 10, 5); R(c, P.w0, x, y - 3, 8, 3); R(c, b, x + 3, y - 7, 2, 4); const t = y - 7 - h; R(c, INK, x - 2, t - 1, 12, h + 1); R(c, a, x, t, 8, h - 1); R(c, P.white, x + 1, t, 1, h - 2); R(c, b, x + 6, t, 2, h - 1); R(c, mix(P.w1, P.y1, 0.35), x - 1, t + 3, 1, h - 5); R(c, a, x - 2, t + 1, 1, 3); R(c, a, x + 9, t + 1, 1, 3); };
  for (let k = 0; k < 5; k++) cup(12 + k * 16, top + 34, k, k % 2 ? P.s5 : P.y2, k % 2 ? P.s3 : P.y0, 8 + (k * 5 % 6)); R(c, m.l, 6, top + 34, w - 12, 2); R(c, m.d, 6, top + 36, w - 12, 1);
  board(c, 10, top + 40, 18, 14, 'gold', P.u1, { shadow: false, b: 1 }); R(c, P.y3, 14, top + 46, 10, 1); cup(38, top + 56, 0, P.y2, P.y0, 9); ell(c, 60, top + 50, 5.5, 5.5, INK); ell(c, 60, top + 50, 4.6, 4.6, (dx, dy) => (Math.abs(dx + dy) < 0.2 ? P.white : P.w3)); board(c, 70, top + 39, 16, 16, 'gold', P.c4, { shadow: false, b: 1 }); R(c, P.r2, 75, top + 45, 6, 5);
  A(c, P.white, 0.28, 12, top + 13, 5, 44); A(c, P.white, 0.18, 20, top + 13, 2, 44); R(c, m.o, (w >> 1) - 1, top + 12, 3, 46); R(c, P.y2, (w >> 1) + 3, top + 33, 1, 5);
  panel(c, 6, top + 61, (w >> 1) - 9, 12, m, { knob: P.y2 }); panel(c, (w >> 1) + 3, top + 61, (w >> 1) - 9, 12, m, { knob: P.y2 });
}, { glow: [48, -30, 0.7] });

// ---------------------------------------------------------------- the firms
add('law_recep', 5, 2, 24, (c, w, d, o) => {                // a curved desk: slatted front, one long white top
  const m = matOf(o.m || 'honey'), t = matOf(o.top || 'white'), H = 30, D = 22, f = x => { const q = (x + 0.5 - w / 2) / (w / 2); return Math.round(d - 6 - q * q * 24); };
  for (let x = 2; x < w; x++) { const y = f(x); A(c, INK, 0.26, x + 2, y - 2, 1, 6); }
  for (let x = 0; x < w; x++) {
    const y = f(x), q = x / w, e = x < 1 || x > w - 2, k = x % 6; R(c, INK, x, y - H - D - 1, 1, H + D + 1); if (e) continue;
    R(c, t.l, x, y - H - D, 1, D); R(c, t.h, x, y - H - D, 1, 1); R(c, t.h, x, y - H - 1, 1, 2); R(c, t.b, x, y - H + 1, 1, 2);
    const b = k === 0 ? m.d : k === 1 ? m.h : k === 5 ? m.s : m.b; R(c, q > 0.72 ? mix(b, m.d, 0.35) : q < 0.2 ? mix(b, m.h, 0.25) : b, x, y - H + 4, 1, H - 7); R(c, m.d, x, y - H + 3, 1, 1); R(c, P.y2, x, y - 4, 1, 1);
  }
  const y = f(w >> 1) - H - D; monitor(c, 52, y - 10, { back: true }); paper(c, 88, y + 6, 12, 12, { head: P.u2 }); R(c, INK, 106, y + 5, 12, 9); R(c, P.s1, 107, y + 6, 10, 6); R(c, P.g3, 108, y + 7, 3, 2);
  R(c, INK, 22, y - 14, 8, 14); R(c, P.u3, 23, y - 13, 6, 12); R(c, P.white, 24, y - 13, 1, 10); line(c, P.g1, 26, y - 13, 22, y - 27); line(c, P.g1, 26, y - 13, 31, y - 25); for (const [a, b] of [[20, -30], [29, -29], [24, -23], [26, -34]]) { ell(c, a + 2, y + b + 2, 3.6, 3.6, INK); ell(c, a + 2, y + b + 2, 2.7, 2.7, (dx, dy) => (dx + dy < 0 ? P.white : P.k1)); }
  if (o.sign) { const ww = textW(o.sign) + 12, x = (w - ww) >> 1, yy = f(w >> 1) - 20; R(c, INK, x, yy, ww, 11); R(c, P.c4, x + 1, yy + 1, ww - 2, 9); centerText(c, o.sign, x, ww + 1, yy + 3, INK); }
}, { solid: [0, 0.45, 5, 1.3] });
add('law_espresso', 4, 1, 52, (c, w, d, o) => {              // an espresso bar
  const m = matOf(o.m || 'honey'), s = slab(c, 0, d - 28, w, 24, 33, m, { top: o.top || 'white', flat: true, r: 2 }); slats(c, 2, s.fy + 1, w - 4, s.fh - 3, m, 5); R(c, INK, 2, s.fy + s.fh - 2, w - 4, 3);
  const y = s.ty; R(c, INK, 34, y - 24, 46, 32); R(c, P.s4, 35, y - 23, 44, 12); R(c, P.white, 35, y - 23, 44, 2); R(c, P.s2, 35, y - 11, 44, 3); R(c, P.s1, 37, y - 8, 40, 12); R(c, P.s3, 35, y + 4, 44, 3); for (const x of [43, 61]) { R(c, INK, x, y - 8, 9, 4); R(c, P.w1, x + 8, y - 7, 6, 2); R(c, P.white, x + 1, y - 1, 6, 5); R(c, P.w2, x + 4, y - 4, 1, 3); } for (let k = 0; k < 3; k++) R(c, [P.r3, P.y2, P.g3][k], 40 + k * 5, y - 17, 3, 2); ell(c, 68, y - 16, 4, 4, INK); ell(c, 68, y - 16, 3, 3, P.white); R(c, P.r2, 68, y - 18, 1, 3);
  for (let k = 0; k < 5; k++) { R(c, INK, 38 + k * 8, y - 29, 7, 6); R(c, k & 1 ? P.white : P.c4, 39 + k * 8, y - 28, 5, 4); }
  R(c, INK, 14, y - 12, 13, 20); R(c, P.s1, 15, y - 3, 11, 10); R(c, P.w2, 16, y - 11, 9, 8); R(c, P.w4, 17, y - 11, 2, 7); R(c, P.s4, 15, y - 13, 11, 2);
  ell(c, 99, y + 5, 12, 4, INK); ell(c, 99, y + 4, 11, 3, P.white); for (let k = 0; k < 3; k++) { ell(c, 93 + k * 6, y + 1, 4, 3, P.w2); ell(c, 93 + k * 6, y, 3, 2.4, k & 1 ? P.y1 : P.w4); } ell(c, 99, y - 2, 11, 9, (dx, dy, q) => (q > 0.9 && dy < 0.6 ? P.s3 : null)); A(c, P.white, 0.6, 91, y - 6, 2, 6); R(c, INK, 98, y - 13, 3, 3);
  for (let k = 0; k < 2; k++) { R(c, INK, 114 + k * 6, y - 11, 6, 17); R(c, k ? P.w3 : P.g2, 115 + k * 6, y - 8, 4, 13); R(c, P.white, 115 + k * 6, y - 3, 4, 4); }
});
add('law_exhibit', 2, 1, 70, (c, w, d, o) => {               // a trial exhibit on an easel
  const m = matOf(o.m || 'honey'), q = o.kind ?? 0, y = d - 80; shadow(c, 8, d - 6, w - 18, 5); line(c, m.o, 14, d - 44, 6, d - 6, 4); line(c, m.b, 15, d - 44, 7, d - 6, 2); line(c, m.o, w - 18, d - 44, w - 10, d - 6, 4); line(c, m.b, w - 17, d - 44, w - 9, d - 6, 2); line(c, m.o, 30, d - 44, 30, d - 12, 3); R(c, m.o, 28, y - 6, 6, 8); R(c, m.l, 29, y - 5, 3, 7);
  board(c, 2, y, w - 5, 48, 'char', P.white, { b: 1 }); const X = 6, W = w - 13;
  if (q === 0) { for (let k = 0; k < 5; k++) { const h = [9, 15, 12, 21, 17][k]; R(c, [P.u2, P.u2, P.u3, P.r3, P.u2][k], X + 3 + k * 9, y + 33 - h, 7, h); R(c, P.white, X + 3 + k * 9, y + 33 - h, 1, h); } R(c, INK, X, y + 33, W - 2, 1); R(c, P.s1, X, y + 4, 26, 2); }
  else if (q === 1) { R(c, P.s1, X, y + 4, 30, 2); R(c, P.r2, X + 1, y + 20, W - 4, 2); for (let k = 0; k < 5; k++) { const x = X + 2 + k * 10; ell(c, x + 2, y + 21, 3, 3, INK); ell(c, x + 2, y + 21, 2, 2, P.y2); R(c, P.s2, x - 1, y + (k & 1 ? 26 : 11), 8, 1); R(c, P.s3, x - 1, y + (k & 1 ? 29 : 14), 6, 1); } }
  else if (q === 2) { R(c, P.s1, X, y + 4, 22, 2); ell(c, 29, y + 21, 12, 10, P.s1); ell(c, 29, y + 21, 11, 9, P.s4); ell(c, 29, y + 21, 6, 5, P.s1); ell(c, 29, y + 21, 5, 4, P.u3); R(c, P.s2, 41, y + 18, 10, 6); R(c, P.s4, 41, y + 19, 10, 2); for (const [a, b, e, f] of [[20, 13, 9, 9], [36, 28, 48, 33], [45, 18, 50, 11]]) { line(c, P.r2, a, y + b, e, y + f); R(c, P.r2, e - 2, y + f - 1, 5, 3); } }
  else { R(c, P.c3, X, y + 4, 22, 26); for (let k = 0; k < 9; k++) R(c, k === 4 ? P.y2 : P.s2, X + 3, y + 7 + k * 2.4 | 0, k === 4 ? 16 : 10 + (k * 5 % 7), k === 4 ? 2 : 1); frame(c, P.r2, X + 1, y + 14, 20, 7); R(c, P.y3, X + 25, y + 8, 22, 12); for (let k = 0; k < 3; k++) R(c, P.s1, X + 27, y + 10 + k * 3, 17 - k * 4, 1); line(c, P.r2, X + 21, y + 17, X + 25, y + 14); }
  R(c, P.y2, 3, y + 38, w - 8, 7); text(c, 'EXHIBIT ' + (o.letter || 'ABCDEFG'[q]), 9, y + 39, INK); R(c, m.o, 6, y + 47, w - 13, 5); R(c, m.l, 7, y + 48, w - 15, 2);
});
add('law_bench', 6, 2, 62, (c, w, d, o) => {                 // the bench of a practice courtroom, with a witness box beside it
  const m = matOf(o.m || 'walnut'); shadow(c, 0, d - 6, w, 8); c.save(); c.translate(0, 18);
  rr(c, INK, 48, -58, 40, 60, 6); rr(c, P.g1, 49, -57, 38, 58, 6); rr(c, P.g2, 52, -54, 32, 50, 5); R(c, P.g3, 56, -54, 24, 1); for (let k = 0; k < 9; k++) R(c, P.y2, 57 + (k % 3) * 10, -46 + (k / 3 | 0) * 12, 2, 2);
  const s = slab(c, 8, 16, 120, 26, 50, m, { r: 2, top: 'oak' }), h = s.fh; for (let k = 0; k < 3; k++) { panel(c, 14 + k * 37, s.fy + 4, 34, h - 16, m); panel(c, 18 + k * 37, s.fy + 9, 26, h - 26, m); } R(c, P.y1, 9, s.fy + h - 9, 118, 1); R(c, m.d, 9, s.fy + h - 7, 118, 8);
  const cx = 68, cy = s.fy + (h >> 1) - 6; ell(c, cx, cy, 13, 13, INK); ell(c, cx, cy, 12, 12, (dx, dy, q) => (q > 0.8 ? P.y2 : q > 0.72 ? P.y0 : m.s)); R(c, P.y2, cx - 1, cy - 7, 2, 13); R(c, P.y2, cx - 7, cy - 6, 14, 1); for (const a of [-7, 5]) { line(c, P.y1, cx + a + 1, cy - 5, cx + a + 1, cy - 1); R(c, P.y3, cx + a - 1, cy, 5, 2); } R(c, P.y2, cx - 4, cy + 6, 8, 1);
  R(c, INK, 24, s.ty + 5, 22, 13); R(c, P.r1, 25, s.ty + 6, 20, 9); R(c, P.y2, 28, s.ty + 8, 14, 1); R(c, P.c4, 25, s.ty + 15, 20, 2); ell(c, 96, s.ty + 13, 8, 3, INK); ell(c, 96, s.ty + 12, 7, 2.4, P.w3); R(c, INK, 98, s.ty + 3, 13, 7); R(c, P.w2, 99, s.ty + 4, 11, 4); R(c, P.y1, 103, s.ty + 4, 2, 5); line(c, P.w3, 104, s.ty + 9, 114, s.ty + 17, 2);
  R(c, INK, 58, s.ty - 4, 16, 9); R(c, P.s5, 59, s.ty - 3, 14, 7); R(c, P.s3, 61, s.ty - 1, 10, 1); c.restore();
  const b = slab(c, 136, d - 30, w - 140, 24, 34, m, { r: 2, top: 'oak' }); panel(c, 140, b.fy + 3, w - 149, b.fh - 6, m); R(c, INK, 144, b.ty + 4, w - 157, 11); R(c, m.d, 145, b.ty + 5, w - 159, 9); R(c, INK, 172, b.ty - 12, 2, 16); ell(c, 173, b.ty - 13, 3, 4, INK); ell(c, 173, b.ty - 13, 2, 3, P.s2); R(c, P.y1, 137, b.fy + b.fh - 1, w - 142, 1);
}, { solid: [0, 0.5, 6, 1.4] });

// ---------------------------------------------------------------- on the walls
mount('law_hatch', 96, 56, 6, (c, o) => {                    // a service window with its shutter half up
  const m = matOf(o.m || 'honey'), w = 96; A(c, INK, 0.25, 3, 4, w, 52); R(c, m.o, 0, 0, w, 52); R(c, m.l, 1, 1, w - 2, 50); R(c, m.h, 1, 1, w - 2, 1); R(c, m.s, 4, 13, w - 8, 36); R(c, P.w0, 5, 14, w - 10, 34);
  for (let j = 0; j < 2; j++) { books(c, 7, 24 + j * 11, w - 16, 9, (o.seed || 3) + j * 4); R(c, P.w3, 6, 33 + j * 11, w - 12, 1); } R(c, INK, 5, 14, w - 10, 11); for (let y = 0; y < 10; y += 3) { R(c, P.s4, 6, 14 + y, w - 12, 2); R(c, P.s2, 6, 16 + y, w - 12, 1); } R(c, INK, 42, 23, 12, 3); A(c, P.y3, 0.14, 6, 25, w - 12, 23);
  R(c, m.o, -4, 47, w + 8, 8); R(c, m.h, -3, 48, w + 6, 1); R(c, m.l, -3, 49, w + 6, 3); R(c, m.s, -3, 52, w + 6, 2); paper(c, 12, 42, 9, 7); R(c, INK, 72, 43, 10, 6); R(c, P.y2, 73, 42, 8, 5); centerText(c, o.text || 'REGISTRAR', 0, w + 1, 4, m.d);
});
const HANG = {
  clubs: [100, 44, (c, o) => {                                // club posters, one over another
    const r = mulberry32((o.seed || 1) * 83), T = ['CHESS', 'CHOIR', 'HIKE', 'ROBOTS', 'FILM', 'BIKES', 'JAZZ', 'ART']; let k = (o.seed || 0) % 3; for (const [x, y, w, h] of [[0, 3, 25, 34], [24, 8, 26, 32], [49, 1, 27, 36], [75, 7, 25, 31]]) { const f = [P.r3, P.u2, P.y2, P.t2, P.p1, P.g2][(k * 5 + 1) % 6], s = T[(k * 3) % 8]; A(c, INK, 0.25, x + 2, y + 2, w, h); R(c, mix(f, INK, 0.5), x, y, w, h); R(c, f, x + 1, y + 1, w - 2, h - 2); R(c, P.white, x + 1, y + h - 10, w - 2, 9); if (textW(s) <= w - 3) centerText(c, s, x, w + 1, y + h - 8, INK); else { R(c, INK, x + 4, y + h - 7, w - 9, 1); R(c, INK, x + 4, y + h - 4, w - 12, 1); } const a = mix(f, P.white, 0.55); if (k % 3 === 0) { ell(c, x + w / 2, y + 12, 7, 7, a); R(c, f, x + (w >> 1) - 2, y + 8, 4, 8); } else if (k % 3 === 1) for (let j = 0; j < 9; j++) R(c, a, x + 4 + j, y + 20 - j, w - 8 - 2 * j > 0 ? w - 8 - 2 * j : 1, 1); else for (let j = 0; j < 4; j++) R(c, a, x + 4 + j * 5, y + 17 - (r() * 11 | 0), 3, 9); R(c, P.y3, x + (w >> 1) - 1, y - 1, 3, 2); k++; } }],
  abstract: [76, 42, (c, o) => {                             // one big quiet painting
    const s = o.seed || 1, C = [[P.c4, P.u1, P.y1, P.t2], [P.s5, P.r2, P.u3, INK], [P.c3, P.g1, P.k1, P.y2]][s % 3]; board(c, 0, 0, 76, 42, o.m || 'honey', C[0], { b: 0 }); const q = mulberry32(s * 61); for (let k = 0; k < 40; k++) R(c, mix(C[0], P.white, 0.4), 4 + q() * 60, 3 + q() * 34, 5, 1);
    ell(c, 24, 22, 13, 13, (dx, dy, d) => (d > 0.95 ? mix(C[1], INK, 0.3) : (dx * 40 + dy * 23 | 0) % 7 === 0 ? mix(C[1], P.white, 0.18) : C[1])); for (let k = 0; k < 24; k++) R(c, C[3], 36 + k, 34 - (Math.sin(k / 7) * 13 | 0) - (k >> 2), 9, 3); ell(c, 57, 13, 6, 6, C[2]); R(c, C[2], 7, 35, 30, 2); }],
  portrait: [32, 42, (c, o) => {                             // a founder in oils
    const s = o.seed || 1, sk = [P.w4, P.w3, P.w2, P.c2][s % 4], hr = [P.s4, P.w0, INK, P.s3][(s * 3) % 4]; board(c, 0, 0, 32, 38, 'gold', P.w0, { b: 3 }); R(c, mix(P.w0, P.g1, 0.35), 5, 5, 22, 28); ell(c, 16, 15, 5, 6.5, sk); R(c, mix(sk, P.white, 0.3), 13, 13, 2, 5); R(c, hr, 11, 8, 10, 4); R(c, hr, 10, 10, 2, 6); if (s & 1) R(c, hr, 20, 10, 2, 9); R(c, INK, 13, 15, 1, 1); R(c, INK, 18, 15, 1, 1); R(c, P.r1, 14, 19, 4, 1); for (let k = 0; k < 9; k++) R(c, INK, 13 - Math.min(7, k + 2), 24 + k, 7 + 2 * Math.min(7, k + 2), 1); R(c, P.white, 14, 23, 5, 5); R(c, P.r2, 16, 25, 1, 7); R(c, P.y2, 11, 39, 10, 3); R(c, P.w1, 12, 40, 7, 1); R(c, P.y3, 6, 1, 20, 1); }],
  pennants: [104, 24, (c, o) => { const a = matOf(o.m || 'navy'), b = matOf(o.m2 || 'gold'); for (let i = 0; i <= 103; i++) R(c, INK, i, 2 + Math.sin(i / 103 * 3.14) * 5 | 0, 1, 1); for (let k = 0; k < 7; k++) { const m = k & 1 ? b : a, x = 3 + k * 14.5 | 0, y = 3 + Math.sin((x + 6) / 103 * 3.14) * 5 | 0; for (let i = 0; i < 15; i++) { const q = i * 0.42 | 0; R(c, m.o, x + q, y + i, 13 - 2 * q, 1); if (11 - 2 * q > 0) R(c, i < 2 ? m.h : m.l, x + q + 1, y + i, 11 - 2 * q, 1); } } }],
  mirror: [34, 54, (c, o, env) => {                          // a tall gilt mirror from the ballroom days
    for (let i = 0; i < 52; i++) { const k = i < 14 ? 15 - Math.sqrt(225 - (14 - i) * (14 - i)) | 0 : 0; R(c, P.w1, k, i, 34 - 2 * k, 1); if (32 - 2 * k > 0) R(c, i < 3 ? P.y3 : P.y1, k + 1, i + 1, 32 - 2 * k, 1); if (i > 3 && i < 48 && 24 - 2 * k > 0) { const dim = env && env.night > 0.5; R(c, mix(dim ? P.u1 : P.u4, dim ? P.w2 : P.c3, i / 60), k + 5, i, 24 - 2 * k, 1); } } for (let k = 0; k < 30; k++) A(c, P.white, 0.45, 9 + (30 - k >> 1), 12 + k, 4, 1); R(c, P.y3, 2, 16, 1, 34); ell(c, 17, 2, 5, 3, P.w1); ell(c, 17, 1.5, 4, 2, P.y2); R(c, P.y3, 2, 50, 30, 1); }],
  pigeon: [76, 44, (c, o) => {                                // pigeonholes, most of them full
    const m = matOf(o.m || 'oak'), r = mulberry32((o.seed || 1) * 23); A(c, INK, 0.25, 3, 4, 76, 44); R(c, m.o, 0, 0, 76, 44); R(c, m.l, 1, 1, 74, 42); R(c, m.h, 1, 1, 74, 1); for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) { const X = 3 + x * 14.4 | 0, Y = 4 + y * 13; R(c, m.d, X, Y, 13, 11); R(c, INK, X, Y, 13, 2); const n = r() * 4.4 | 0; for (let k = 0; k < n; k++) R(c, [P.white, P.c4, P.y3, P.white, P.k1][r() * 5 | 0], X + 1 + (r() * 2 | 0), Y + 9 - k * 2, 10, 1); R(c, P.y2, X + 4, Y + 11, 5, 1); } }],
  evidence: [112, 46, (c, o) => {                             // a wall of pinned pages and thread
    board(c, 0, 0, 112, 46, 'walnut', P.w4, { b: 1 }); const r = mulberry32((o.seed || 1) * 67), at = []; for (let k = 0; k < 90; k++) R(c, P.w3, 3 + r() * 104, 3 + r() * 38, 1, 1); for (let k = 0; k < 9; k++) { const x = 6 + (k % 5) * 21 + (k > 4 ? 10 : 0) + (r() * 4 | 0), y = 5 + (k > 4 ? 21 : 0) + (r() * 4 | 0); if (k % 3 === 1) { R(c, INK, x, y, 15, 13); R(c, P.white, x + 1, y + 1, 13, 11); R(c, [P.u2, P.g1, P.s1][k % 3], x + 2, y + 2, 11, 7); ell(c, x + 7, y + 6, 2, 2, P.s4); } else paper(c, x, y, 11, 14, { fill: k % 4 === 2 ? P.y3 : P.white, head: P.s1 }); at.push([x + 6, y]); } for (let k = 1; k < at.length; k += 1) if (k !== 5) line(c, P.r2, ...at[k - 1], ...at[k]); line(c, P.r2, ...at[1], ...at[6]); for (const [x, y] of at) { R(c, INK, x - 1, y - 1, 3, 3); R(c, P.r3, x - 1, y - 1, 2, 2); } }],
  cables: [128, 60, (c, o) => {                               // conduit and a cable tray run over the wall, a patch panel
    R(c, INK, 0, 3, 128, 9); R(c, P.s3, 0, 4, 128, 2); R(c, P.s1, 0, 9, 128, 2); for (let x = 2; x < 128; x += 8) R(c, INK, x, 6, 5, 3); for (const [y, f] of [[6, P.u3], [7, P.y2], [8, P.r3]]) R(c, f, 0, y, 128, 1); R(c, INK, 40, 16, 44, 30); R(c, P.s1, 41, 17, 42, 28); R(c, P.s3, 41, 17, 42, 1); for (let j = 0; j < 3; j++) { R(c, INK, 44, 20 + j * 8, 36, 6); for (let k = 0; k < 8; k++) { R(c, P.s4, 46 + k * 4, 22 + j * 8, 2, 2); if ((k * 7 + j * 3) % 5 < 2) R(c, k & 1 ? P.g3 : P.y2, 46 + k * 4, 20 + j * 8, 2, 1); } } for (const [x, f] of [[48, P.u3], [56, P.y2], [64, P.r3], [72, P.u3]]) line(c, f, x, 12, x + 2, 22); for (let y = 12; y < 58; y++) { R(c, INK, 104, y, 5, 1); R(c, P.y1, 105, y, 2, 1); R(c, P.y3, 105, y, 1, 1); } R(c, INK, 99, 32, 15, 12); R(c, P.y1, 100, 33, 13, 10); R(c, INK, 104, 36, 4, 4); }],
};
mount('law_hang', 76, 42, 9, (c, o, env) => { const h = HANG[o.kind || 'abstract']; h[2](c, o, env); }, { kinds: Object.keys(HANG) });
mount('law_slats', 160, 50, 6, (c, o, env) => {               // timber slats with the name standing off them, lit from behind
  const m = matOf(o.m || 'honey'), w = o.wide || 160, s = o.text || 'CORRAN & VALE', k = 2, tw = textW(s, k), x = (w - tw) >> 1; A(c, INK, 0.2, 3, 3, w, 50); R(c, m.o, 0, 0, w, 50); for (let i = 1; i < w - 1; i++) { const q = i % 6; R(c, q === 0 ? m.d : q === 1 ? m.h : q === 5 ? m.s : m.b, i, 1, 1, 48); }
  for (let j = 10; j > 0; j -= 2) A(c, P.y3, 0.09, x - j - 4, 15 - j, tw + 2 * j + 8, 18 + 2 * j); text(c, s, x + 1, 20, m.d, k); text(c, s, x, 19, P.white, k); R(c, P.y2, x, 35, tw, 1);
});
mount('law_drape', 160, 62, 1, (c, o) => {                    // the old stage: velvet under a gilt pelmet
  const m = matOf(o.m || 'red'), w = o.wide || 160; R(c, INK, 0, 0, w, 62); for (let x = 1; x < w - 1; x++) { const q = x % 14, f = q < 2 ? m.o : q < 4 ? m.s : q < 8 ? m.b : q < 10 ? m.l : q < 11 ? m.h : m.b; R(c, f, x, 14, 1, 45 + ((x / 7 | 0) & 1)); } A(c, INK, 0.25, 1, 14, w - 2, 5); R(c, P.y1, 1, 55, w - 2, 3); for (let x = 2; x < w - 2; x += 3) R(c, P.y3, x, 57, 1, 3); R(c, INK, w >> 1, 16, 2, 44);
  R(c, P.w1, 0, 0, w, 11); R(c, P.y1, 1, 1, w - 2, 8); R(c, P.y3, 1, 1, w - 2, 1); R(c, P.y0, 1, 7, w - 2, 2); for (let x = 10; x < w - 8; x += 20) { ell(c, x, 5, 3, 2.6, P.y3); ell(c, x, 5.5, 2, 1.6, P.y0); } for (let x = 0; x + 20 <= w; x += 20) ell(c, x + 10, 11, 11, 9, (dx, dy, d) => (dy < 0 ? null : d > 0.86 ? P.y1 : (dy * 10 | 0) % 3 === 0 ? m.s : m.b));
});

// ---------------------------------------------------------------- the contracts firm: signing, sealing, binding, sending
const tome = (c, x, y, w, h, m, band = P.y2) => { R(c, m.o, x, y, w, h); R(c, m.b, x, y + 1, w - 1, h - 1); R(c, m.h, x, y + 1, 1, h - 1); R(c, m.s, x + w - 2, y + 1, 1, h - 1); R(c, band, x + 1, y + 3, w - 3, 1); R(c, band, x + 1, y + h - 3, w - 3, 1); R(c, P.c4, x + 1, y + 5, w - 3, 3); };
add('law_deals', 6, 1, 70, (c, w, d, o) => {               // closed deals, bound and shelved by the matter, with the keepsakes between them
  const m = matOf(o.m || 'honey'), top = d - 98, r = mulberry32((o.seed || 1) * 131 + 3), n = Math.max(1, Math.round(w / 66)), bw = (w - 4) / n, back = mix(P.w0, P.u0, 0.45); shadow(c, 0, d - 6, w, 8);
  R(c, m.o, 0, top, w, 95); R(c, m.b, 1, top + 1, w - 2, 93); R(c, m.l, 1, top + 1, w - 2, 7); R(c, m.h, 1, top + 1, w - 2, 1); R(c, m.d, 1, top + 8, w - 2, 1); R(c, m.s, 1, d - 13, w - 2, 9); R(c, m.d, 1, d - 13, w - 2, 1); R(c, INK, 2, d - 5, w - 4, 2);
  for (let b = 0; b < n; b++) {
    const X = 4 + b * bw | 0, W = (bw | 0) - 4; R(c, m.o, X - 1, top + 10, W + 2, 75);
    for (let j = 0; j < 4; j++) {
      const y = top + 11 + j * 18.5 | 0, H = 16; R(c, back, X, y, W, H); A(c, P.y3, 0.3, X, y, W, 2); A(c, P.y3, 0.12, X, y + 2, W, 3);
      let x = X + 1, k = 0; const gift = (b * 3 + j * 2 + (o.seed || 0)) % 5 === 0;
      if (gift) { for (let g = 0; g < 2; g++) { const q = X + 3 + g * 13; R(c, P.w0, q - 1, y + 13, 11, 3); R(c, P.y1, q, y + 13, 9, 1); R(c, P.u3, q, y + 4, 9, 9); R(c, P.u4, q, y + 4, 8, 8); R(c, P.white, q + 1, y + 4, 1, 8); R(c, P.y2, q + 3, y + 6, 4, 3); R(c, P.s2, q + 3, y + 10, 4, 1); } x = X + 30; }
      while (x < X + W - 8) { const col = matOf(['navy', 'red', 'green', 'cream', 'plum', 'navy', 'teal'][(r() * 7) | 0]), run = 3 + (r() * 4 | 0); for (let q = 0; q < run && x < X + W - 5; q++, k++) { tome(c, x, y + 2, 6, H - 2, col); x += 6; } if (r() < 0.35) x += 3; }
      R(c, m.h, X - 1, y + H, W + 2, 1); R(c, m.l, X - 1, y + H + 1, W + 2, 1); R(c, m.d, X - 1, y + H + 2, W + 2, 1);
    }
    for (const q of [0.28, 0.72]) R(c, P.y2, X + W * q | 0, d - 10, 6, 2); if (b) R(c, m.d, X - 3, top + 9, 1, 77);
  }
}, { stretch: true });
add('law_signing', 5, 2, 20, (c, w, d, o) => {             // the table where it all gets signed: sets laid out, flags on the lines, ribbon and pens
  const m = matOf(o.m || 'walnut'), lea = matOf(o.m2 || 'navy'), s = slab(c, 2, 8, w - 4, d - 22, 24, m, { r: 4, seed: o.seed || 2 });
  A(c, INK, 0.5, 5, s.fy + 3, w - 10, s.fh - 2); for (const x of [8, w - 24]) { R(c, m.o, x, s.fy, 16, s.fh + 3); R(c, m.b, x + 1, s.fy, 14, s.fh + 2); R(c, m.h, x + 1, s.fy, 1, s.fh + 1); R(c, m.s, x + 12, s.fy, 3, s.fh + 2); }
  R(c, lea.o, 9, s.ty + 4, w - 18, s.th - 9); R(c, lea.b, 10, s.ty + 5, w - 20, s.th - 11); frame(c, P.y1, 12, s.ty + 7, w - 24, s.th - 15); R(c, lea.h, 10, s.ty + 5, w - 20, 1);
  const S = 44, n = Math.max(1, Math.floor((w - 24) / S)), x0 = (w - n * S) >> 1;
  for (let k = 0; k < n; k++) {
    const x = x0 + k * S + 4, y = s.ty + 9; A(c, INK, 0.3, x + 1, y + 2, 32, 20); R(c, P.c1, x, y, 32, 20); for (let q = 0; q < 2; q++) { const X = x + 1 + q * 15; R(c, q ? P.white : P.c4, X, y + 1, 15, 17); for (let j = 0; j < 5; j++) R(c, P.s3, X + 2, y + 3 + j * 2, 11 - (j * 3 + k) % 4, 1); } R(c, P.s2, x + 16, y + 1, 1, 18);
    R(c, P.s1, x + 18, y + 15, 9, 1); R(c, [P.y2, P.r3, P.k1][k % 3], x + 28, y + 13, 5, 3); R(c, P.r1, x + 3, y - 1, 3, 22); R(c, P.r3, x + 3, y - 1, 1, 22); if (k % 2 === 0) { ell(c, x + 5, y + 16, 3.4, 3.4, P.r0); ell(c, x + 5, y + 15.6, 2.4, 2.4, (dx, dy) => (dx + dy < 0 ? P.r3 : P.r2)); }
    line(c, INK, x + 21, y + 13, x + 29, y + 5, 2); line(c, P.y2, x + 22, y + 12, x + 28, y + 6); R(c, P.white, x + 20, y + 14, 1, 1);
    if (k < n - 1) { const q = x + 37; if (k % 2) { ell(c, q + 1, y + 8, 5, 4, INK); ell(c, q + 1, y + 7, 4, 3, P.r2); ell(c, q + 1, y + 7, 1.6, 1.2, P.c4); line(c, P.r2, q + 4, y + 9, q + 1, y + 17); } else { R(c, INK, q - 3, y + 7, 9, 6); R(c, P.y1, q - 2, y + 8, 7, 3); R(c, P.y3, q - 2, y + 8, 7, 1); for (const [a, f] of [[-1, P.u1], [2, INK], [4, P.r1]]) { R(c, f, q + a, y - 1, 1, 9); R(c, P.y2, q + a, y + 3, 1, 1); } } }
  }
}, { stretch: true });
add('law_seal', 1, 1, 40, (c, w, d, o) => {                // an old hand press that puts the firm's seal on paper
  const m = matOf(o.m || 'honey'), i = matOf('iron'), s = slab(c, 3, d - 24, 26, 18, 28, m, { r: 2, seed: 3 }); panel(c, 6, s.fy + 2, 20, s.fh - 4, m, { knob: P.y2 });
  const y = s.ty; paper(c, 5, y + 6, 14, 8); ell(c, 15, y + 9, 2.6, 2, P.y1); R(c, INK, 11, y + 4, 14, 8); R(c, i.b, 12, y + 5, 12, 5); R(c, i.h, 12, y + 5, 12, 1);
  R(c, INK, 18, y - 18, 7, 24); R(c, i.b, 19, y - 17, 5, 22); R(c, i.h, 19, y - 17, 1, 22); R(c, INK, 10, y - 20, 15, 7); R(c, i.l, 11, y - 19, 13, 4); R(c, i.h, 11, y - 19, 13, 1); R(c, INK, 12, y - 13, 5, 12); R(c, P.s4, 13, y - 13, 1, 11); R(c, P.s2, 14, y - 13, 2, 11); R(c, INK, 10, y - 3, 9, 5); R(c, P.y2, 11, y - 2, 7, 2); R(c, P.y0, 11, y, 7, 1);
  line(c, INK, 13, y - 21, 27, y - 32, 4); line(c, P.s3, 14, y - 20, 27, y - 31, 1); ell(c, 28, y - 32, 4, 4, INK); ell(c, 28, y - 32, 3, 3, (dx, dy) => (dx + dy < -0.3 ? P.r3 : P.r2)); ell(c, 21.5, y - 9, 2, 2, P.y2);
});
add('law_lift', 2, 1, 72, (c, w, d, o) => {                // the document lift: a steel hatch, and the courier shelf under it
  const m = matOf('steel'), t = matOf(o.m || 'honey'), top = d - 100; shadow(c, 0, d - 6, w, 7); R(c, m.o, 0, top, w, 97); R(c, m.b, 1, top + 1, w - 2, 95); R(c, m.h, 1, top + 1, w - 2, 1); R(c, m.h, 1, top + 1, 1, 94); R(c, m.s, w - 3, top + 2, 2, 93);
  for (let k = 0; k < 3; k++) R(c, k === 1 ? P.y3 : P.s0, 23 + k * 7, top + 4, 5, 4); R(c, INK, 6, top + 11, w - 12, 42); R(c, P.w0, 7, top + 12, w - 14, 40); A(c, P.y3, 0.3, 7, top + 27, w - 14, 25); R(c, INK, 7, top + 12, w - 14, 17); R(c, m.l, 8, top + 12, w - 16, 15); R(c, m.h, 8, top + 12, w - 16, 1); for (let y = 15; y < 26; y += 4) R(c, m.s, 8, top + y, w - 16, 1); R(c, INK, 26, top + 23, 12, 2);
  for (let k = 0; k < 3; k++) { const x = 11 + k * 14, h = [15, 19, 12][k]; R(c, INK, x, top + 51 - h, 13, h); R(c, [P.u2, P.c4, P.r2][k], x + 1, top + 52 - h, 11, h - 2); R(c, [P.u3, P.white, P.r3][k], x + 1, top + 52 - h, 11, 2); R(c, k === 1 ? P.r2 : P.white, x + 3, top + 56 - h, 7, 2); }
  R(c, m.o, 2, top + 53, w - 4, 5); R(c, m.h, 3, top + 54, w - 6, 1); R(c, m.l, 3, top + 55, w - 6, 2); R(c, INK, 5, top + 61, w - 10, 30); for (let j = 0; j < 2; j++) for (let k = 0; k < 3; k++) { const x = 6 + k * 18, y = top + 62 + j * 15; R(c, t.d, x, y, 16, 13); const q = (k * 2 + j + (o.seed || 0)) % 4; if (q < 3) { R(c, [P.y1, P.white, P.w3][q], x + 1, y + 4, 14, 9); R(c, [P.y3, P.s5, P.w4][q], x + 1, y + 4, 14, 1); line(c, [P.y0, P.s3, P.w2][q], x + 1, y + 5, x + 8, y + 9); line(c, [P.y0, P.s3, P.w2][q], x + 14, y + 5, x + 8, y + 9); R(c, P.r2, x + 11, y + 9, 3, 3); } R(c, t.l, x, y + 13, 16, 1); }
});
add('law_podseat', 3, 1, 66, (c, w, d, o) => {              // a glass booth for one call: panes, a padded back, a seat, a lamp
  const m = matOf(o.m || 'navy'), u = matOf(o.m2 || 'teal'), top = d - 88; shadow(c, 0, d - 5, w, 7);
  R(c, m.o, 0, top, w, 9); R(c, m.l, 1, top + 1, w - 2, 5); R(c, m.h, 1, top + 1, w - 2, 1); R(c, m.d, 1, top + 6, w - 2, 2);
  for (const [x, ww] of [[4, w - 8]]) { R(c, mix(P.u4, P.s5, 0.5), x, top + 9, ww, 42); for (let k = 0; k < ww; k += 3) A(c, P.white, 0.25, x + k, top + 27, 2, 9); A(c, P.white, 0.55, x + 8, top + 10, 5, 40); A(c, P.white, 0.35, x + 17, top + 10, 2, 40); A(c, P.u2, 0.25, x + ww - 22, top + 10, 20, 40); A(c, P.y3, 0.35, x + (ww >> 1) - 16, top + 9, 32, 16); }
  for (const x of [w / 3 | 0, w * 2 / 3 | 0]) { R(c, m.o, x, top + 8, 3, 44); R(c, m.l, x + 1, top + 8, 1, 44); } R(c, INK, (w >> 1) - 7, top + 8, 14, 5); R(c, P.y3, (w >> 1) - 6, top + 10, 12, 2);
  rr(c, u.o, 8, d - 44, w - 16, 26, 4); rr(c, u.b, 9, d - 43, w - 18, 24, 4); R(c, u.h, 12, d - 43, w - 24, 1); for (let x = 20; x < w - 14; x += 14) { R(c, u.s, x, d - 41, 1, 18); R(c, u.l, x + 1, d - 41, 1, 18); }
  rr(c, u.o, 7, d - 24, w - 14, 19, 3); rr(c, u.l, 8, d - 23, w - 16, 9, 2); R(c, u.h, 10, d - 23, w - 20, 1); R(c, u.s, 8, d - 14, w - 16, 7); R(c, INK, 9, d - 7, w - 18, 2);
  for (const x of [0, w - 7]) { R(c, m.o, x, top + 4, 7, 82); R(c, m.b, x + 1, top + 5, 5, 80); R(c, m.h, x + 1, top + 5, 1, 80); A(c, P.u4, 0.55, x + 2, top + 12, 3, 60); }
}, { stretch: true, solid: [0, 0.3, 3, 0.5] });
mount('law_compare', 128, 48, 5, (c, o) => {                // two drafts side by side, what was struck and what went in, joined across the gap
  board(c, 0, 0, 128, 48, o.m || 'steel', P.u0, { b: 1 }); A(c, P.u3, 0.12, 3, 3, 122, 20);
  const pg = (x, f) => { R(c, INK, x, 4, 46, 40); R(c, f, x + 1, 5, 44, 38); R(c, P.white, x + 1, 5, 44, 1); }; pg(6, P.c4); pg(76, P.white); const r = mulberry32((o.seed || 1) * 43);
  for (let k = 0; k < 11; k++) { const y = 8 + k * 3, a = 24 + (r() * 14 | 0), b = 24 + (r() * 14 | 0), cut = k % 4 === 2, put = k % 5 === 3; if (cut) { R(c, P.k1, 9, y - 1, a + 2, 3); R(c, P.r2, 10, y, a, 1); } else R(c, k === 0 ? P.s1 : P.s3, 10, y, k ? a : 18, 1); if (put) { R(c, P.t3, 79, y - 1, b + 2, 3); R(c, P.t1, 80, y, b, 1); } else R(c, k === 0 ? P.s1 : P.s3, 80, y, k ? b : 18, 1); }
  for (const [a, b, f] of [[14, 17, P.r3], [26, 32, P.r3], [38, 38, P.t3]]) { line(c, f, 52, a, 58, a); line(c, f, 58, a, 70, b); line(c, f, 70, b, 76, b); ell(c, 53, a, 2, 2, f); ell(c, 75, b, 2, 2, f); }
  R(c, P.y2, 48, 12, 4, 4); R(c, P.k1, 118, 30, 4, 4); R(c, P.y2, 118, 15, 4, 4);
});

// ---------------------------------------------------------------- the college, the school, the county
mount('law_routes', 116, 46, 6, (c, o) => {                 // ways through a degree, drawn like lines on a tram map
  board(c, 0, 0, 116, 46, o.m || 'honey', P.c4, { b: 1 }); const L = [[P.r3, 9, 9, 24], [P.u2, 18, 18, 24], [P.g2, 28, 28, 24], [P.y1, 37, 34, 24]];
  for (const [f, a, b, e] of L) { line(c, f, 8, a, 34, a, 2); line(c, f, 34, a, 46, b, 2); line(c, f, 46, b, 74, b, 2); line(c, f, 74, b, 92, e - 1, 2); }
  for (let j = 0; j < 4; j++) for (const x of [10, 24, 50, 64]) { const y = (x < 40 ? L[j][1] : L[j][2]) + 1; if ((x + j * 3) % 7 === 3) continue; ell(c, x, y, 3.2, 3.2, INK); ell(c, x, y, 2.2, 2.2, P.white); R(c, P.s3, x + 5, y - 4, 7, 1); }
  ell(c, 98, 24, 10, 10, P.y0); ell(c, 98, 24, 9, 9, P.y3); for (let k = 0; k < 5; k++) R(c, INK, 98 - 1 - k * 1.6 | 0, 18 + k, 2 + k * 3.2 | 0, 1); for (let k = 0; k < 4; k++) R(c, INK, 90 + k * 2, 23 + k, 16 - k * 4, 1); R(c, P.u1, 94, 26, 8, 4); line(c, P.r2, 105, 23, 105, 29);
});
add('law_fair', 3, 1, 50, (c, w, d, o) => {                 // a table at the transfer fair: a cloth, a folding display, things to take
  const m = matOf(o.m || 'coral'), a = matOf(o.m2 || 'teal'), s = slab(c, 1, d - 30, w - 2, 24, 24, m, { flat: true, r: 2 }); for (let x = 5; x < w - 6; x += 9) { R(c, m.d, x, s.fy + 1, 1, s.fh + 1); R(c, m.b, x + 1, s.fy + 1, 2, s.fh); } R(c, P.white, 30, s.fy + 3, w - 60, 9); R(c, a.b, 33, s.fy + 5, w - 66, 2); R(c, P.s3, 36, s.fy + 9, w - 72, 1);
  const y = s.ty - 34; R(c, INK, 16, y, 64, 37); R(c, a.s, 17, y + 2, 14, 34); R(c, a.b, 32, y + 1, 32, 35); R(c, a.s, 65, y + 2, 14, 34); R(c, a.h, 32, y + 1, 32, 1); R(c, P.white, 35, y + 4, 26, 6); R(c, a.d, 38, y + 6, 20, 2); R(c, P.y3, 35, y + 13, 12, 10); ell(c, 41, y + 18, 3, 3, P.r3); R(c, P.u4, 49, y + 13, 12, 10); for (let k = 0; k < 4; k++) R(c, P.g2, 50 + k * 3, y + 21 - k * 2, 2, 1 + k * 2); for (let k = 0; k < 3; k++) R(c, P.white, 36, y + 26 + k * 3, 23 - k * 5, 1);
  for (const x of [19, 67]) { R(c, P.white, x, y + 6, 10, 11); R(c, P.k1, x + 1, y + 7, 8, 5); R(c, P.s3, x + 2, y + 14, 6, 1); R(c, P.y2, x, y + 21, 10, 8); }
  for (let k = 0; k < 3; k++) paper(c, 7 + k * 8, s.ty + 7 + (k & 1), 7, 10, { fill: [P.y3, P.white, P.u4][k], head: P.r2 }); R(c, INK, 68, s.ty + 5, 9, 10); R(c, P.u3, 69, s.ty + 6, 7, 8); for (let k = 0; k < 4; k++) line(c, [P.r2, P.y2, P.g2, P.p1][k], 69 + k * 2, s.ty + 5, 67 + k * 3, s.ty - 2); ell(c, 85, s.ty + 11, 5, 3.4, INK); ell(c, 85, s.ty + 10, 4, 2.6, P.k1); R(c, P.r3, 83, s.ty + 8, 2, 2); R(c, P.y2, 86, s.ty + 9, 2, 2);
});
mount('law_packs', 96, 46, 10, (c, o) => {                  // a row of hooks: rucksacks, a raincoat, a lunch bag
  const m = matOf(o.m || 'honey'), r = mulberry32((o.seed || 1) * 59); A(c, INK, 0.22, 2, 3, 96, 7); R(c, m.o, 0, 0, 96, 8); R(c, m.l, 1, 1, 94, 4); R(c, m.h, 1, 1, 94, 1); R(c, m.s, 1, 5, 94, 2);
  for (let k = 0; k < 5; k++) { const x = 3 + k * 19, q = (k * 2 + (o.seed || 0)) % 5; R(c, INK, x + 6, 4, 3, 5); R(c, P.y2, x + 6, 4, 2, 3); if (q === 3) { const f = matOf('gold'); for (let i = 0; i < 28; i++) { const e = Math.min(6, 2 + (i >> 2)); R(c, f.o, x + 7 - e - 1, 9 + i, 2 * e + 3, 1); R(c, f.b, x + 7 - e, 9 + i, 2 * e + 1, 1); R(c, f.h, x + 7 - e, 9 + i, 2, 1); } R(c, f.d, x + 7, 13, 1, 24); R(c, f.o, x, 37, 15, 1); continue; }
    const f = matOf(['red', 'blue', 'green', 'gold', 'plum', 'teal'][(r() * 6 + k) % 6 | 0]); A(c, INK, 0.25, x + 1, 15, 16, 24); rr(c, INK, x, 10, 16, 27, 4); rr(c, f.b, x + 1, 11, 14, 25, 4); R(c, f.h, x + 4, 11, 7, 1); R(c, f.l, x + 1, 15, 2, 17); R(c, f.s, x + 12, 15, 2, 18); rr(c, f.o, x + 3, 22, 10, 11, 2); rr(c, f.l, x + 4, 23, 8, 9, 2); R(c, f.d, x + 4, 25, 8, 1); R(c, P.y2, x + 8, 25, 1, 3); if (k & 1) { ell(c, x + 14, 34, 2.4, 2.4, INK); ell(c, x + 14, 34, 1.5, 1.5, P.k1); } }
});
add('law_globe', 1, 1, 34, (c, w, d, o) => {                // a floor globe in a brass ring
  const m = matOf(o.m || 'walnut'); ell(c, 17, d - 6, 11, 4, mix(P.ink, P.s0, 0.2)); for (const [a, b] of [[8, 5], [22, 25]]) { line(c, INK, 15, d - 22, a - (a < 15 ? 1 : 0), d - 6, 3); line(c, m.b, 16, d - 21, b + (a < 15 ? 3 : -1), d - 7); } R(c, INK, 13, d - 22, 6, 10); R(c, m.l, 14, d - 21, 2, 8);
  ell(c, 16, d - 36, 14, 14, P.y0); ell(c, 16, d - 36, 13, 13, P.y2); ell(c, 16, d - 36, 11.6, 11.6, INK); ell(c, 16, d - 36, 10.8, 10.8, (dx, dy) => { const land = Math.sin(dx * 4.2 + 1) + Math.cos(dy * 5 + dx * 3) > 0.75, lit = dx + dy; return land ? (lit < 0 ? P.g3 : P.g2) : lit < -0.7 ? P.u4 : lit < 0.45 ? P.u3 : P.u2; }); R(c, P.white, 10, d - 43, 3, 2);
});
add('law_plats', 3, 1, 34, (c, w, d, o) => {                 // wide flat drawers of parcel maps, one spread on top under a glass
  const m = matOf(o.m || 'oak'), s = slab(c, 0, d - 31, w, 27, 34, m, { seed: o.seed || 2 }), n = 5, h = (s.fh - 2) / n; for (let k = 0; k < n; k++) { const y = s.fy + 1 + k * h | 0; panel(c, 4, y, w - 8, Math.max(4, h - 1 | 0), m); R(c, P.white, (w >> 1) - 7, y + 1, 14, 3); R(c, P.s2, (w >> 1) - 5, y + 2, 8, 1); for (const x of [14, w - 22]) { R(c, P.y0, x, y + 2, 8, 2); R(c, P.y3, x, y + 2, 8, 1); } }
  A(c, INK, 0.25, 9, s.ty + 4, 66, 20); R(c, P.c1, 8, s.ty + 2, 66, 20); R(c, P.c4, 8, s.ty + 2, 65, 19); R(c, P.u3, 8, s.ty + 2, 1, 1); const x0 = 10, y0 = s.ty + 4; for (const [x, y, a, b, f] of [[0, 0, 14, 7, P.g4], [15, 0, 18, 7, P.y3], [34, 0, 10, 9, P.k1], [0, 8, 20, 8, P.y3], [21, 8, 12, 8, P.g4], [46, 5, 15, 11, P.g4], [34, 10, 11, 6, P.c3]]) { R(c, mix(f, P.c4, 0.35), x0 + x, y0 + y, a, b); frame(c, P.w2, x0 + x, y0 + y, a + 1, b + 1); } line(c, P.u2, x0 + 45, y0, x0 + 33, y0 + 15);
  ell(c, 55, s.ty + 12, 6, 5, INK); ell(c, 55, s.ty + 12, 5, 4, (dx, dy) => (dx + dy < -0.5 ? P.white : P.u4)); line(c, INK, 60, s.ty + 15, 67, s.ty + 19, 2); for (let k = 0; k < 3; k++) { const x = 77 + k * 5; R(c, INK, x, s.ty - 9 + k * 2, 5, 24); R(c, k & 1 ? P.c4 : P.white, x + 1, s.ty - 8 + k * 2, 3, 22); R(c, P.s3, x + 3, s.ty - 7 + k * 2, 1, 20); R(c, P.r2, x + 1, s.ty + 2 + k, 3, 2); }
});
add('law_film', 2, 1, 50, (c, w, d, o) => {                  // a film reader: old pages, white on blue, a crank and a drawer of reels
  const m = matOf(o.m || 'steel'), s = slab(c, 1, 2, w - 2, 26, 22, o.wood || 'oak', { seed: o.seed || 1 }); R(c, INK, 12, s.fy, w - 24, s.fh + 1); const y = s.ty - 32; A(c, P.u4, 0.25, 6, s.ty + 6, 46, 14);
  rr(c, INK, 7, y, 44, 37, 3); rr(c, m.b, 8, y + 1, 42, 35, 3); R(c, m.h, 10, y + 1, 38, 1); R(c, m.s, 47, y + 4, 3, 30); R(c, INK, 11, y + 4, 34, 26); R(c, P.u1, 12, y + 5, 32, 24); A(c, P.u4, 0.25, 12, y + 5, 32, 24); for (let k = 0; k < 9; k++) R(c, P.u4, 15, y + 7 + k * 2.4 | 0, 25 - (k * 7 + (o.seed || 0) * 5) % 11, 1); R(c, P.white, 15, y + 7, 12, 1); A(c, P.white, 0.25, 13, y + 6, 4, 20);
  R(c, INK, 14, s.ty + 5, 30, 8); R(c, m.l, 15, s.ty + 6, 28, 5); R(c, P.u4, 24, s.ty + 7, 10, 3); for (const x of [11, 47]) { ell(c, x, s.ty + 9, 5, 5, INK); ell(c, x, s.ty + 9, 4, 4, P.s2); ell(c, x, s.ty + 9, 1.5, 1.5, P.y2); } R(c, INK, 54, s.ty + 2, 7, 5); R(c, P.y1, 55, s.ty + 3, 5, 3); R(c, INK, 54, s.ty + 8, 7, 5); R(c, P.y1, 55, s.ty + 9, 5, 3);
}, { seat: 'front' });

// ---------------------------------------------------------------- the litigators: long nights, and practice on your feet
add('law_supper', 2, 1, 40, (c, w, d, o) => {                // supper for a room that isn't going home: an urn, pizza, noodles
  const m = matOf(o.m || 'walnut'), s = slab(c, 1, d - 28, w - 2, 24, 18, m, { seed: 4 }); R(c, INK, 6, s.fy + 1, w - 12, s.fh); const y = s.ty;
  R(c, INK, 5, y - 17, 15, 23); R(c, P.s4, 6, y - 16, 13, 21); R(c, P.white, 7, y - 16, 2, 19); R(c, P.s2, 16, y - 16, 3, 21); ell(c, 12.5, y - 17, 6, 3, INK); ell(c, 12.5, y - 17.5, 5, 2, P.s5); R(c, INK, 11, y - 22, 3, 3); R(c, INK, 9, y + 1, 6, 3); R(c, P.r3, 11, y - 2, 2, 2); for (let k = 0; k < 2; k++) { R(c, INK, 6 + k * 8, y + 9, 6, 7); R(c, P.white, 7 + k * 8, y + 10, 4, 5); R(c, P.w1, 7 + k * 8, y + 10, 4, 1); }
  for (let k = 0; k < 2; k++) { R(c, INK, 24, y + 8 - k * 4, 25, 6); R(c, P.c4, 25, y + 9 - k * 4, 23, 2); R(c, P.c2, 25, y + 11 - k * 4, 23, 2); } R(c, INK, 23, y - 10, 27, 15); R(c, P.w4, 24, y - 9, 25, 13); ell(c, 36.5, y - 2.5, 10, 6, P.w2); ell(c, 36.5, y - 2.5, 9, 5, P.y2); for (const [a, b] of [[31, -4], [37, -6], [41, -2], [35, 0]]) { R(c, P.r2, a, y + b, 3, 2); R(c, P.r3, a, y + b, 2, 1); } line(c, P.w2, 36, y - 8, 36, y + 2); line(c, P.w2, 28, y - 3, 45, y - 3);
  for (const [x, z] of [[52, -5], [55, 4]]) { R(c, INK, x - 1, y + z - 1, 9, 11); R(c, P.white, x, y + z, 7, 9); R(c, P.s4, x + 5, y + z, 2, 9); R(c, P.r2, x + 1, y + z + 3, 4, 3); line(c, P.w3, x + 2, y + z - 1, x + 5, y + z - 7); line(c, P.w4, x + 4, y + z - 1, x + 7, y + z - 6); }
});
add('law_lectern', 1, 1, 30, (c, w, d, o) => {               // a lectern: a slanted top, notes on it, a thin microphone
  const m = matOf(o.m || 'walnut'); shadow(c, 3, d - 6, 25, 6); R(c, m.o, 3, d - 13, 26, 9); R(c, m.b, 4, d - 12, 24, 7); R(c, m.h, 4, d - 12, 24, 1); R(c, m.d, 4, d - 7, 24, 2); R(c, m.o, 6, d - 38, 20, 27); R(c, m.s, 7, d - 37, 18, 26); panel(c, 9, d - 32, 14, 17, m); R(c, P.y1, 13, d - 27, 6, 6); R(c, P.y3, 13, d - 27, 6, 1); R(c, P.y0, 15, d - 25, 2, 3);
  rr(c, m.o, 2, d - 52, 28, 18, 2); R(c, m.l, 3, d - 51, 26, 13); R(c, m.h, 3, d - 51, 26, 1); R(c, m.b, 3, d - 38, 26, 3); R(c, m.d, 3, d - 36, 26, 1); paper(c, 7, d - 49, 9, 10, { head: P.r2 }); paper(c, 16, d - 48, 9, 10); line(c, INK, 26, d - 50, 23, d - 59); ell(c, 22.5, d - 60, 2.4, 2.4, INK); R(c, P.s3, 21, d - 61, 2, 1);
});
