// Furniture for the interiors. Each piece: [fw, fd, rise, draw(c, w, d, o)]: footprint in tiles, how far it reaches above
// its footprint in art pixels, and a painter that works from the footprint's top left corner (0, 0); y grows toward you.
// `o` is the placement's options: { m: material, m2, seed, dir, ... }. solid: false means you can walk over it.
import { P, INK, R, A, mix, line, frame, ell, rr, slab, panel, board, shadow, grain, monitor, keyboard, paper, mug, potted, books, screenArt, text, centerText, textW, matOf, mulberry32, rgba } from './kit.js';

export const PIECES = {};
export const add = (name, fw, fd, rise, draw, extra = {}) => { PIECES[name] = { name, fw, fd, rise, draw, ...extra }; };

// ---------------------------------------------------------------- desks and chairs
const deskTop = (c, w, d, o, H) => {
  const s = slab(c, 0, d - 30, w, 26, H, o.m || 'oak', { seed: o.seed || 3 });
  return s;
};
// A desk whose worker sits behind it, facing you: you see the back of the screens and the front panel.
add('desk', 3, 1, 34, (c, w, d, o) => {
  const H = 22, s = deskTop(c, w, d, o, H), m = matOf(o.m || 'oak');
  panel(c, 6, s.fy + 2, 26, s.fh - 3, m, { knob: P.y2 }); panel(c, w - 32, s.fy + 2, 26, s.fh - 3, m, { knob: P.y2 });
  panel(c, 35, s.fy + 2, w - 70, s.fh - 3, m);
  if (o.bare) return;
  monitor(c, 20, s.ty - 14, { back: true }); if (o.dual) monitor(c, 48, s.ty - 15, { back: true });
  paper(c, 8, s.ty + 6, 9, 11, { head: P.r2 }); paper(c, 11, s.ty + 9, 9, 11, { head: P.u2 });
  mug(c, w - 18, s.ty + 3, ['red', 'teal', 'gold', 'blue'][(o.seed || 0) & 3]);
  if (o.plant) potted(c, w - 30, s.ty - 4); if (o.lamp) lampOn(c, w - 34, s.ty - 12);
}, { seat: 'behind' });
// A desk seen from its worker's side: they sit in front of it with their back to you, and you can read the screen.
add('desk_up', 3, 1, 34, (c, w, d, o) => {
  const H = 22, s = slab(c, 0, 0, w, 26, H, o.m || 'oak', { seed: o.seed || 5 }), m = matOf(o.m || 'oak');
  // open knee space between two drawer units
  R(c, m.d, 28, s.fy, w - 56, s.fh + 1); R(c, INK, 29, s.fy + 1, w - 58, s.fh); panel(c, 5, s.fy + 1, 22, s.fh - 1, m, { knob: P.y2 }); panel(c, w - 27, s.fy + 1, 22, s.fh - 1, m, { knob: P.y2 });
  if (o.bare) return;
  const mx = o.dual ? 20 : 34; monitor(c, mx, s.ty - 14, { art: o.art || 'table', seed: o.seed || 1 }); if (o.dual) monitor(c, mx + 28, s.ty - 15, { art: o.art2 || 'mail', seed: (o.seed || 1) + 3 });
  keyboard(c, (w >> 1) - 10, s.ty + 13); paper(c, 6, s.ty + 8, 10, 12, { head: P.r2 }); mug(c, w - 14, s.ty + 6, ['gold', 'red', 'teal', 'blue'][(o.seed || 0) & 3]);
  if (o.plant) potted(c, 4, s.ty - 6);
}, { seat: 'front' });
function lampOn(c, x, y) { R(c, INK, x + 4, y + 8, 2, 9); ell(c, x + 5, y + 18, 5, 2, INK); for (let i = 0; i < 7; i++) R(c, i === 6 ? INK : P.g2, x + 2 - (i >> 1), y + i + 1, 6 + (i >> 1) * 2, 1); R(c, P.g3, x + 2, y + 2, 2, 4); R(c, P.y3, x, y + 8, 10, 1); }
add('chair', 1, 1, 22, (c, w, d, o) => {
  const m = matOf(o.m || 'navy'), dir = o.dir || 'up', x = 4, W = 24;
  shadow(c, x + 1, d - 10, W - 2, 8);
  for (const [a, b] of [[5, 0], [18, 0], [2, 3], [21, 3], [11, 5]]) { R(c, INK, x + a, d - 9 + b, 3, 3); R(c, P.s2, x + a, d - 9 + b, 2, 1); }
  R(c, INK, x + 11, d - 14, 3, 9);
  const seat = () => { rr(c, m.o, x + 1, d - 22, W - 2, 12, 3); rr(c, m.b, x + 2, d - 21, W - 4, 8, 2); R(c, m.l, x + 4, d - 21, W - 8, 1); R(c, m.s, x + 2, d - 13, W - 4, 2); };
  const back = (y, h) => { rr(c, m.o, x + 2, y, W - 4, h, 3); rr(c, m.s, x + 3, y + 1, W - 6, h - 2, 3); rr(c, m.b, x + 4, y + 2, W - 8, h - 5, 2); R(c, m.l, x + 6, y + 2, W - 12, 1); };
  if (dir === 'up') { seat(); back(d - 36, 20); R(c, m.h, x + 6, d - 33, 1, 8); }                    // you see its back
  else if (dir === 'down') { back(d - 40, 20); seat(); }
  else { const q = dir === 'left' ? x + W - 8 : x + 1; seat(); rr(c, m.o, q, d - 38, 8, 24, 2); rr(c, m.b, q + 1, d - 37, 6, 21, 2); R(c, m.l, q + 1, d - 36, 1, 18); }
});
add('stool', 1, 1, 6, (c, w, d, o) => { const m = matOf(o.m || 'red'); shadow(c, 7, d - 9, 18, 7); R(c, INK, 9, d - 16, 3, 11); R(c, INK, 20, d - 16, 3, 11); R(c, P.s3, 9, d - 16, 1, 9); R(c, INK, 9, d - 10, 14, 2); ell(c, 16, d - 19, 10, 5, m.o); ell(c, 16, d - 20, 9, 4, (dx, dy) => (dy < -0.3 ? m.l : m.b)); });
add('table_round', 2, 2, 8, (c, w, d, o) => {
  const m = matOf(o.m || 'honey'); shadow(c, 16, d - 18, 34, 10); ell(c, 32, d - 13, 12, 5, INK); ell(c, 32, d - 14, 11, 4, P.s2); R(c, INK, 28, d - 30, 8, 17); R(c, P.s2, 29, d - 30, 3, 16);
  ell(c, 32, d - 34, 29, 20, m.o); ell(c, 32, d - 35, 28, 19, m.b); ell(c, 32, d - 38, 28, 19, (dx, dy, r) => (r > 0.96 ? m.h : m.l));
  const r = mulberry32((o.seed || 2) * 3); for (let k = 0; k < 16; k++) R(c, mix(m.l, m.b, 0.5), 12 + r() * 34 | 0, d - 50 + r() * 24 | 0, 5, 1);
  if (o.on === 'coffee') { mug(c, 20, d - 46, 'red'); mug(c, 38, d - 38, 'teal'); paper(c, 27, d - 40, 9, 9); } else if (o.on === 'plant') potted(c, 27, d - 48);
});
// The long table in a meeting or project room. `kind` is its build and `on` is what this team leaves lying on it, so no
// two project rooms need look alike: see TABLES and SPREADS.
const legs = (c, xs, fy, h, m) => { for (const x of xs) { R(c, INK, x, fy, 6, h); R(c, m.b, x + 1, fy, 3, h - 1); R(c, m.h, x + 1, fy, 1, h - 1); } };
const under = (c, x, y, w, h) => A(c, INK, 0.5, x, y, w, h);
const TABLES = {
  slab(c, w, d, o, m) { const s = slab(c, 4, 4, w - 8, d - 14, 20, m, { r: 6, seed: 9 }); under(c, 5, s.fy + 2, w - 10, s.fh); for (const x of [22, w - 40]) slab(c, x, d - 26, 18, 14, 14, m, { shadow: false, flat: true }); return s.ty; },
  // a boardroom oval on two pedestals
  oval(c, w, d, o, m) {
    const cx = w >> 1, cy = 13, rx = cx - 3, ry = 25; shadow(c, 22, d - 14, w - 48, 9);
    for (const x of [44, w - 62]) { rr(c, INK, x - 5, d - 14, 28, 7, 2); R(c, m.s, x - 4, d - 13, 26, 4); R(c, INK, x, d - 34, 18, 22); R(c, m.d, x + 1, d - 34, 16, 21); R(c, m.s, x + 2, d - 34, 4, 21); }
    const boat = (y0, col, k = 0) => { for (let y = -ry; y <= ry; y++) { const q = Math.abs(y) / ry, e = Math.round((rx - k) * Math.pow(Math.max(0, 1 - Math.pow(q, 3.2)), 0.5)); if (e > 0) R(c, col, cx - e, y0 + y, e * 2, 1); } };
    boat(cy + 7, m.o); boat(cy + 6, m.s, 1); boat(cy + 3, m.b, 1); boat(cy, m.o); boat(cy, m.h, 1); boat(cy + 1, m.l, 2); boat(cy + 1, mix(m.l, m.b, 0.55), 13); boat(cy + 1, m.l, 15);
    const r = mulberry32(5); for (let k = 0; k < 34; k++) R(c, mix(m.l, m.b, 0.4), 26 + r() * (w - 66) | 0, cy - 17 + r() * 36 | 0, 6 + r() * 8 | 0, 1);
    return -9;
  },
  // two tables pushed together, never quite level
  pair(c, w, d, o, m) {
    const t = matOf(o.m2 || 'white'), h = (w >> 1) - 5;
    for (const [x, y, q, k] of [[3, 3, m, 9], [w - h - 3, 6, t, 4]]) { const s = slab(c, x, y, h, d - 17, 20, q, { r: 3, seed: k, H: 6 }); R(c, INK, x + 1, s.fy + 1, h - 2, s.fh + 1); legs(c, [x + 3, x + h - 9], s.fy, d - 12 + (y - 3) - s.fy, matOf('steel')); }
    return -15;
  },
  // planks across two trestles
  trestle(c, w, d, o, m) {
    shadow(c, 8, d - 12, w - 20, 7); const fy = 34;
    for (const x of [26, w - 54]) { line(c, INK, x + 6, fy, x - 2, d - 8, 5); line(c, m.b, x + 6, fy, x - 1, d - 9, 3); line(c, INK, x + 20, fy, x + 28, d - 8, 5); line(c, m.b, x + 20, fy, x + 28, d - 9, 3); R(c, INK, x + 2, d - 20, 23, 5); R(c, m.l, x + 3, d - 19, 21, 2); }
    const r = mulberry32(8), n = 4, ph = 13; for (let k = 0; k < n; k++) { const x0 = 3 + (r() * 5 | 0), x1 = w - 4 - (r() * 5 | 0), y = -17 + k * ph; R(c, m.o, x0, y, x1 - x0, ph + 1); R(c, mix(m.l, m.b, r() * 0.5), x0 + 1, y + 1, x1 - x0 - 2, ph - 1); R(c, m.h, x0 + 1, y + 1, x1 - x0 - 2, 1); grain(c, x0 + 3, y + 3, x1 - x0 - 8, ph - 4, m, k + 3, 0.1); for (const q of [34, w - 40]) R(c, P.s0, q, y + 6, 2, 2); }
    R(c, m.o, 5, fy, w - 10, 6); R(c, m.s, 6, fy, w - 12, 4); return -16;
  },
  // a glass top on a steel frame: you see the floor and the frame through it
  glass(c, w, d) {
    const q = matOf('steel'), H = 40; shadow(c, 8, d - 12, w - 18, 6, 0.16);
    for (const x of [16, w - 22]) { R(c, INK, x, -8, 6, d - 2); R(c, q.b, x + 1, -7, 3, d - 4); R(c, q.h, x + 1, -7, 1, d - 4); rr(c, INK, x - 5, d - 13, 16, 5, 2); R(c, q.b, x - 4, d - 12, 14, 2); } R(c, INK, 18, 12, w - 36, 5); R(c, q.b, 18, 13, w - 36, 2);
    c.save(); c.globalAlpha = 0.66; rr(c, P.u4, 3, -16, w - 6, H + 12, 5); c.restore(); A(c, P.white, 0.34, 8, -14, w - 16, 1);
    c.save(); c.beginPath(); c.rect(5, -15, w - 10, H + 9); c.clip(); for (const [x, n, a] of [[40, 12, 0.32], [60, 4, 0.26], [w - 60, 18, 0.24]]) for (let y = 0; y < H + 10; y++) A(c, P.white, a, x - y * 0.8 | 0, y - 15, n, 1); c.restore();
    R(c, P.u1, 6, H - 5, w - 12, 1); R(c, P.t3, 5, H - 4, w - 10, 2); R(c, P.u0, 6, H - 2, w - 12, 1); return -14;
  },
  // a workshop island: a thick top over drawers and open shelves
  island(c, w, d, o, m) {
    const s = slab(c, 4, 4, w - 8, d - 12, 26, matOf(o.m2 || 'navy'), { r: 2, top: m, seed: 6 }), t = matOf(o.m2 || 'navy');
    for (let k = 0; k < 3; k++) { panel(c, 10 + k * 20, s.fy + 1, 18, 8, t, { knob: P.y2 }); panel(c, 10 + k * 20, s.fy + 10, 18, s.fh - 11, t, { knob: P.y2 }); }
    for (const x of [76, 126]) { R(c, INK, x, s.fy + 1, 46, s.fh - 2); R(c, t.d, x + 1, s.fy + 2, 44, s.fh - 5); books(c, x + 3, s.fy + 4, 24, s.fh - 8, x); R(c, P.w3, x + 30, s.fy + 8, 13, s.fh - 12); R(c, P.w4, x + 30, s.fy + 8, 13, 1); } return s.ty;
  },
  // leather let into the top, with a brass line round it
  leather(c, w, d, o, m) {
    const s = slab(c, 4, 4, w - 8, d - 14, 20, m, { r: 8, seed: 9 }), q = matOf(o.m2 || 'green'); under(c, 5, s.fy + 2, w - 10, s.fh);
    for (const x of [16, w - 32]) { slab(c, x, d - 24, 16, 12, 16, m, { shadow: false, flat: true }); R(c, P.y1, x + 2, d - 17, 12, 1); }
    rr(c, m.d, 14, s.ty + 5, w - 28, 38, 4); rr(c, P.y2, 15, s.ty + 6, w - 30, 36, 3); rr(c, q.b, 17, s.ty + 8, w - 34, 32, 2); R(c, q.l, 19, s.ty + 8, w - 38, 1); return s.ty;
  },
  // three folding tables in a row
  folding(c, w, d) {
    const q = matOf('steel'), n = 3, tw = (w - 8) / n | 0;
    for (let k = 0; k < n; k++) { const x = 4 + k * tw, y = [2, 5, 3][k]; shadow(c, x + 4, d - 14 + y, tw - 8, 5); legs(c, [x + 6, x + tw - 13], 32 + y, d - 42, q); rr(c, INK, x, y - 18, tw - 1, 54, 3); rr(c, P.s4, x + 1, y - 17, tw - 3, 49, 2); R(c, P.white, x + 3, y - 17, tw - 7, 1); R(c, P.s5, x + 3, y - 15, tw - 7, 44); R(c, P.s2, x + 1, y + 31, tw - 3, 3); }
    return -13;
  },
};
const stack = (c, x, y, n, seed = 1) => { for (let k = 0; k < n; k++) { const j = (seed * 7 + k * 5) % 3; R(c, P.s2, x + j, y - k * 2 + 1, 13, 10); R(c, k % 3 ? P.s5 : P.white, x + j, y - k * 2, 13, 10); } R(c, P.r2, x + 3, y - n * 2 + 4, 7, 1); R(c, P.s3, x + 3, y - n * 2 + 6, 6, 1); };
const binder = (c, x, y, col) => { A(c, INK, 0.25, x + 2, y + 2, 14, 17); R(c, INK, x, y, 14, 17); R(c, col, x + 1, y + 1, 12, 15); R(c, P.white, x + 4, y + 4, 7, 4); A(c, INK, 0.25, x + 1, y + 1, 2, 15); };
const conf = (c, x, y) => { R(c, INK, x, y, 12, 6); R(c, P.s1, x + 1, y + 1, 10, 3); R(c, P.g3, x + 5, y + 2, 2, 1); };
const SPREADS = {
  papers(c, w, y, r) { const cols = [P.r2, P.u2, P.g2, P.y1]; for (let k = 0; k < 4; k++) paper(c, 18 + k * ((w - 50) / 3) + r() * 8 | 0, y + 8 + (r() * 18 | 0), 12, 14, { head: cols[k] }); laptop(c, (w >> 1) - 12, y + 2); mug(c, 46, y + 6, 'teal'); mug(c, w - 60, y + 24, 'red'); conf(c, (w >> 1) + 24, y + 16); },
  laptops(c, w, y) { ['chart', 'code', 'table', 'mail'].forEach((a, k) => laptop(c, 20 + k * 41, y + 3 + (k % 2) * 13, a)); mug(c, 51, y + 6, 'gold'); mug(c, 133, y + 25, 'blue'); paper(c, 92, y + 3, 9, 10, { fill: P.y3 }); conf(c, 90, y + 32); },
  // one big sheet rolled out and held down at the corners
  plans(c, w, y) { A(c, INK, 0.22, 34, y + 5, 112, 34); R(c, P.u1, 32, y + 3, 112, 34); R(c, P.u2, 33, y + 4, 110, 32); for (let k = 0; k < 10; k++) A(c, P.u4, 0.35, 34 + k * 11, y + 4, 1, 32); for (let k = 1; k < 4; k++) A(c, P.u4, 0.35, 33, y + 4 + k * 8, 110, 1); for (const [a, b, e, f] of [[42, 10, 34, 20], [76, 10, 22, 12], [98, 16, 34, 14]]) frame(c, P.white, a, y + b, e, f); line(c, P.y2, 48, y + 30, 128, y + 9); R(c, P.r2, 126, y + 7, 4, 4); R(c, P.u4, 144, y + 2, 5, 36); R(c, P.u1, 148, y + 2, 1, 36); mug(c, 30, y + 30, 'red'); R(c, INK, 32, y + 1, 9, 6); R(c, P.s3, 33, y + 2, 7, 3); paper(c, 156, y + 10, 12, 14, { head: P.r2 }); R(c, P.y1, 158, y + 30, 14, 2); R(c, P.r2, 172, y + 30, 2, 2); },
  files(c, w, y) { stack(c, 18, y + 22, 7, 2); stack(c, 36, y + 24, 4, 5); [P.r2, P.u1, P.g2].forEach((q, k) => binder(c, 58 + k * 17, y + 8 + (k % 2) * 6, q)); laptop(c, 114, y + 10, 'doc'); stack(c, 146, y + 23, 9, 3); paper(c, 163, y + 20, 11, 13, { head: P.y1 }); mug(c, 100, y + 30, 'gold'); },
  parcels(c, w, y) { for (const [x, z, a, b] of [[20, 0, 26, 20], [48, 9, 18, 14], [138, 2, 30, 19]]) { A(c, INK, 0.25, x + 2, y + z + 3, a, b); R(c, P.w0, x, y + z, a, b); R(c, P.w3, x + 1, y + z + 1, a - 2, b - 2); R(c, P.w4, x + 1, y + z + 1, a - 2, 5); R(c, P.y3, x + (a >> 1) - 2, y + z + 1, 4, b - 2); R(c, P.white, x + 3, y + z + b - 8, 7, 5); } laptop(c, 76, y + 6, 'table'); R(c, INK, 108, y + 20, 14, 8); R(c, P.y1, 109, y + 21, 12, 5); R(c, P.r2, 119, y + 23, 4, 2); paper(c, 30, y + 27, 12, 12, { head: P.u2 }); R(c, INK, 124, y + 6, 9, 9); R(c, P.s3, 125, y + 7, 7, 7); R(c, P.w3, 127, y + 9, 3, 3); },
  charts(c, w, y) { for (const [x, col] of [[20, P.t2], [54, P.r3], [134, P.u2]]) { A(c, INK, 0.22, x + 2, y + 8, 28, 21); R(c, P.s4, x, y + 6, 28, 21); R(c, P.white, x, y + 6, 27, 20); for (let k = 0; k < 5; k++) { const h = 3 + (x * 3 + k * k * 5) % 11; R(c, col, x + 3 + k * 4, y + 23 - h, 3, h); } R(c, P.s2, x + 2, y + 23, 22, 1); } laptop(c, 94, y + 4, 'bars'); mug(c, 84, y + 8, 'plum'); mug(c, 168, y + 8, 'teal'); [P.y2, P.k1, P.u4].forEach((q, k) => { R(c, q, 96 + k * 11, y + 30, 8, 7); A(c, INK, 0.25, 98 + k * 11, y + 32, 4, 1); }); },
  lunch(c, w, y) { ell(c, 46, y + 19, 17, 13, INK); ell(c, 46, y + 18, 16, 12, (dx, dy, q) => (q > 0.8 ? P.w3 : (dx * 9 + dy * 7 | 0) % 4 === 1 && q < 0.7 ? P.r2 : P.y2)); line(c, P.w2, 32, y + 12, 60, y + 24); line(c, P.w2, 46, y + 7, 46, y + 29); laptop(c, 78, y + 4, 'chart'); mug(c, 68, y + 26, 'teal'); mug(c, 110, y + 9, 'red'); mug(c, 122, y + 27, 'gold'); for (const x of [132, 150]) { R(c, INK, x, y + 8, 14, 12); R(c, P.w4, x + 1, y + 9, 12, 10); R(c, P.g3, x + 2, y + 11, 10, 2); R(c, P.r3, x + 3, y + 14, 8, 2); } paper(c, 90, y + 28, 12, 10, { head: P.g2 }); },
  samples(c, w, y) { const cs = [P.r3, P.t2, P.y2, P.u2, P.k1, P.g3]; for (let k = 0; k < 9; k++) { const x = 20 + (k % 5) * 14, z = y + 6 + (k / 5 | 0) * 15; R(c, INK, x, z, 12, 12); R(c, cs[k % 6], x + 1, z + 1, 10, 10); A(c, P.white, 0.4, x + 1, z + 1, 10, 1); if (k % 2) R(c, P.white, x + 4, z + 4, 4, 4); } laptop(c, 102, y + 6, 'table'); paper(c, 138, y + 6, 14, 16, { head: P.r2 }); paper(c, 156, y + 14, 12, 14, { head: P.t2 }); mug(c, 134, y + 28, 'gold'); },
};
add('table_long', 6, 2, 12, (c, w, d, o) => { const y = (TABLES[o.kind] || TABLES.slab)(c, w, d, o, matOf(o.m || 'walnut')); if (!o.bare) (SPREADS[o.on] || SPREADS.papers)(c, w, y, mulberry32(o.seed || 4)); });
export function laptop(c, x, y, art = 'chart') { R(c, INK, x, y, 24, 14); R(c, P.u0, x + 1, y + 1, 22, 12); screenArt(c, x + 2, y + 2, 20, 10, art, 4); R(c, INK, x - 1, y + 14, 26, 8); R(c, P.s4, x, y + 14, 24, 6); R(c, P.s2, x + 2, y + 15, 20, 3); R(c, P.s3, x + 9, y + 18, 6, 2); }
add('table', 2, 1, 14, (c, w, d, o) => { const s = slab(c, 1, d - 28, w - 2, 24, 18, o.m || 'honey', { seed: 6 }), m = matOf(o.m || 'honey'); R(c, INK, 8, s.fy, w - 18, s.fh + 1); if (o.on === 'print') { paper(c, 10, s.ty + 5, 10, 12); paper(c, 24, s.ty + 7, 10, 12, { head: P.r2 }); } if (o.on === 'plant') potted(c, 26, s.ty + 1); if (o.on === 'coffee') { mug(c, 14, s.ty + 8, 'gold'); mug(c, 38, s.ty + 6, 'red'); } if (o.on === 'books') books(c, 14, s.ty - 4, 34, 14, 3); return m; });
add('bench', 3, 1, 10, (c, w, d, o) => { const m = matOf(o.m || 'green'); shadow(c, 2, d - 8, w - 4, 8); for (const x of [6, w - 11]) { R(c, INK, x, d - 14, 5, 10); R(c, P.s2, x + 1, d - 14, 2, 9); } rr(c, m.o, 1, d - 40, w - 2, 14, 3); rr(c, m.b, 2, d - 39, w - 4, 11, 2); R(c, m.l, 4, d - 39, w - 8, 2); rr(c, m.o, 0, d - 28, w, 16, 3); rr(c, m.l, 1, d - 27, w - 2, 9, 2); R(c, m.h, 3, d - 27, w - 6, 1); R(c, m.s, 1, d - 18, w - 2, 5); for (let x = 32; x < w - 4; x += 32) { R(c, m.b, x, d - 27, 1, 9); R(c, m.s, x, d - 38, 1, 9); } });
add('sofa', 4, 1, 16, (c, w, d, o) => {
  const m = matOf(o.m || 'teal'); shadow(c, 2, d - 6, w - 4, 8);
  rr(c, m.o, 4, d - 46, w - 8, 26, 5); rr(c, m.b, 5, d - 45, w - 10, 23, 4); R(c, m.l, 10, d - 45, w - 20, 2); for (let k = 1; k < 3; k++) R(c, m.s, 5 + k * ((w - 10) / 3) | 0, d - 43, 1, 18);
  rr(c, m.o, 8, d - 28, w - 16, 24, 4); rr(c, m.l, 9, d - 27, w - 18, 12, 3); R(c, m.h, 12, d - 27, w - 24, 1); for (let k = 1; k < 3; k++) R(c, m.b, 9 + k * ((w - 18) / 3) | 0, d - 26, 1, 10); R(c, m.s, 9, d - 15, w - 18, 9); R(c, m.d, 9, d - 7, w - 18, 2);
  for (const x of [0, w - 13]) { rr(c, m.o, x, d - 38, 13, 35, 5); rr(c, m.b, x + 1, d - 37, 11, 32, 4); rr(c, m.l, x + 2, d - 37, 9, 8, 3); R(c, m.s, x + 10, d - 28, 2, 22); }
  if (o.cushion !== false) { rr(c, P.w1, 18, d - 38, 15, 13, 3); rr(c, P.y1, 19, d - 37, 13, 11, 2); R(c, P.y2, 21, d - 36, 8, 1); line(c, P.y0, 20, d - 30, 30, d - 30); }
});
add('armchair', 2, 1, 16, (c, w, d, o) => { const m = matOf(o.m || 'coral'); shadow(c, 4, d - 6, w - 8, 8); rr(c, m.o, 8, d - 46, w - 16, 28, 7); rr(c, m.b, 9, d - 45, w - 18, 25, 6); R(c, m.l, 16, d - 45, w - 32, 2); rr(c, m.o, 12, d - 27, w - 24, 23, 4); rr(c, m.l, 13, d - 26, w - 26, 11, 3); R(c, m.s, 13, d - 15, w - 26, 9); for (const x of [3, w - 17]) { rr(c, m.o, x, d - 36, 14, 33, 6); rr(c, m.b, x + 1, d - 35, 12, 30, 5); rr(c, m.l, x + 2, d - 35, 10, 8, 4); } });
add('coffee_table', 2, 1, 2, (c, w, d, o) => { const s = slab(c, 4, d - 28, w - 8, 22, 9, o.m || 'walnut', { seed: 8 }); paper(c, 12, s.ty + 5, 14, 10, { fill: P.u4, head: P.u1 }); paper(c, 18, s.ty + 8, 14, 10, { fill: P.k1, head: P.r2 }); mug(c, 42, s.ty + 6, 'gold'); });

// ---------------------------------------------------------------- storage
add('bookshelf', 3, 1, 62, (c, w, d, o) => {
  const m = matOf(o.m || 'oak'), H = 76, y0 = d - 14 - H + 14; shadow(c, 1, d - 5, w - 2, 7);
  R(c, m.o, 0, y0 - 14, w, H + 10); R(c, m.l, 1, y0 - 13, w - 2, 8); R(c, m.h, 1, y0 - 13, w - 2, 1); R(c, m.b, 1, y0 - 5, w - 2, 3);
  const y1 = y0 - 2, bh = H - 4; R(c, m.b, 1, y1, w - 2, bh); R(c, m.d, 5, y1 + 2, w - 10, bh - 8);
  const rows = 3, rh = (bh - 10) / rows | 0; for (let k = 0; k < rows; k++) { const y = y1 + 3 + k * rh; books(c, 7, y, w - 14, rh - 4, (o.seed || 1) * 5 + k); R(c, m.h, 5, y + rh - 4, w - 10, 1); R(c, m.b, 5, y + rh - 3, w - 10, 2); }
  if (o.box) { R(c, INK, 10, y1 + 3 + 2 * rh, 18, rh - 4); R(c, P.w3, 11, y1 + 4 + 2 * rh, 16, rh - 6); R(c, P.white, 15, y1 + 7 + 2 * rh, 8, 4); }
});
add('shelf_low', 3, 1, 26, (c, w, d, o) => { const s = slab(c, 0, d - 18, w, 14, 34, o.m || 'honey', { seed: 4 }), m = matOf(o.m || 'honey'); for (let k = 0; k < 2; k++) { const x = 4 + k * ((w - 6) / 2) | 0, ww = (w - 14) / 2 | 0; R(c, m.d, x, s.fy, ww, s.fh); books(c, x + 2, s.fy + 2, ww - 4, s.fh - 3, (o.seed || 1) + k * 3); } if (o.on === 'plant') { potted(c, 12, s.ty - 6); potted(c, 70, s.ty - 5, 'teal'); } if (o.on === 'trophy') { R(c, INK, 44, s.ty - 6, 10, 12); R(c, P.y2, 45, s.ty - 5, 8, 6); R(c, P.y3, 46, s.ty - 5, 1, 5); R(c, P.y1, 47, s.ty + 1, 4, 3); } });
add('files', 1, 1, 44, (c, w, d, o) => { const m = matOf(o.m || 'steel'), s = slab(c, 2, d - 20, w - 4, 16, 54, m, { flat: true }); const n = 4, h = s.fh / n | 0; for (let k = 0; k < n; k++) { panel(c, 5, s.fy + 1 + k * h, w - 10, h - 1, m); R(c, INK, 11, s.fy + 4 + k * h, 10, 3); R(c, P.s5, 12, s.fy + 4 + k * h, 8, 1); R(c, P.white, 12, s.fy + 8 + k * h, 8, 2); } if (o.on === 'plant') potted(c, 10, s.ty - 7); if (o.on === 'box') { R(c, INK, 7, s.ty - 8, 18, 14); R(c, P.w3, 8, s.ty - 7, 16, 12); R(c, P.w4, 8, s.ty - 7, 16, 3); } });
add('files3', 3, 1, 40, (c, w, d, o) => { const m = matOf(o.m || 'steel'), s = slab(c, 1, d - 20, w - 2, 16, 48, m, { flat: true }); for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) { const h = s.fh / 3 | 0, x = 4 + j * 30; panel(c, x, s.fy + 1 + k * h, 28, h - 1, m); R(c, INK, x + 9, s.fy + 4 + k * h, 10, 3); R(c, P.s5, x + 10, s.fy + 4 + k * h, 8, 1); R(c, [P.white, P.y3, P.k1][(j + k) % 3], x + 9, s.fy + 9 + k * h, 10, 2); } if (o.on !== 'none') { for (let k = 0; k < 3; k++) { R(c, INK, 8 + k * 26, s.ty - 9, 22, 15); R(c, P.w3, 9 + k * 26, s.ty - 8, 20, 13); R(c, P.w4, 9 + k * 26, s.ty - 8, 20, 4); R(c, P.white, 14 + k * 26, s.ty - 1, 10, 4); } } });
add('boxes', 2, 1, 24, (c, w, d, o) => { const bx = (x, y, ww, h, t) => { shadow(c, x, y + h - 2, ww, 5); R(c, P.w0, x, y, ww, h); R(c, P.w4, x + 1, y + 1, ww - 2, 8); R(c, mix(P.w4, P.y3, 0.4), x + 1, y + 1, ww - 2, 1); R(c, P.w3, x + 1, y + 9, ww - 2, h - 10); R(c, P.c3, x + (ww >> 1) - 3, y + 1, 6, h - 8); if (t) { R(c, P.white, x + 4, y + 13, 9, 6); R(c, INK, x + 5, y + 15, 6, 1); } }; bx(2, d - 32, 30, 28, 1); bx(33, d - 26, 28, 23, 0); bx(10, d - 52, 26, 22, 1); return o; });
add('safe', 1, 1, 24, (c, w, d) => { const s = slab(c, 1, d - 24, w - 2, 20, 32, 'iron', { flat: true }); panel(c, 5, s.fy + 1, w - 10, s.fh - 2, 'iron'); ell(c, 16, s.fy + 12, 6, 6, INK); ell(c, 16, s.fy + 12, 5, 5, P.s3); ell(c, 16, s.fy + 12, 2, 2, P.y2); R(c, P.y1, 23, s.fy + 5, 2, 12); });

// ---------------------------------------------------------------- machines and kitchen
add('printer', 2, 1, 26, (c, w, d) => { const s = slab(c, 4, d - 28, w - 8, 24, 30, 'white', { flat: true }); R(c, P.s1, 8, s.ty + 3, 30, 14); R(c, P.s2, 9, s.ty + 4, 28, 3); R(c, P.u1, 42, s.ty + 4, 13, 9); R(c, P.u3, 43, s.ty + 5, 11, 4); R(c, P.g3, 43, s.ty + 14, 3, 2); R(c, P.r2, 48, s.ty + 14, 3, 2); R(c, INK, 10, s.fy + 1, 32, 5); paper(c, 14, s.fy + 2, 22, 7); panel(c, 8, s.fy + 12, w - 18, s.fh - 13, 'white', { knob: P.s1 }); });
add('cooler', 1, 1, 42, (c, w, d) => { shadow(c, 6, d - 7, 20, 7); rr(c, P.u1, 9, d - 70, 14, 24, 4); rr(c, P.u3, 10, d - 69, 12, 22, 3); R(c, P.u4, 11, d - 66, 3, 16); R(c, P.white, 12, d - 65, 1, 8); R(c, P.u2, 10, d - 60, 12, 1); const s = slab(c, 5, d - 22, 22, 16, 30, 'white', { flat: true }); R(c, INK, 10, s.fy + 3, 12, 8); R(c, P.r2, 11, s.fy + 4, 3, 2); R(c, P.u2, 17, s.fy + 4, 3, 2); });
add('counter', 4, 1, 34, (c, w, d, o) => {     // a kitchenette: machine, sink, mugs, cupboards
  const s = slab(c, 0, d - 30, w, 26, 28, o.m || 'white', { top: o.top || 'oak' }), m = matOf(o.m || 'white'), n = 4, pw = (w - 6) / n | 0; for (let k = 0; k < n; k++) panel(c, 3 + k * pw, s.fy + 2, pw - 2, s.fh - 3, m, { knob: P.s1 });
  R(c, INK, 10, s.ty - 16, 22, 26); R(c, P.s1, 11, s.ty - 15, 20, 24); R(c, P.s3, 11, s.ty - 15, 20, 3); R(c, INK, 14, s.ty - 5, 14, 12); R(c, P.r3, 26, s.ty - 9, 3, 2); R(c, P.white, 18, s.ty + 1, 6, 5); R(c, P.y2, 14, s.ty - 9, 4, 2);
  R(c, P.s2, 46, s.ty + 5, 28, 13); R(c, P.s1, 47, s.ty + 6, 26, 11); R(c, P.s3, 47, s.ty + 15, 26, 1); R(c, P.s5, 59, s.ty - 4, 2, 9); R(c, P.s5, 59, s.ty - 4, 6, 2);
  mug(c, 82, s.ty + 8, 'red'); mug(c, 92, s.ty + 5, 'gold'); mug(c, 90, s.ty + 13, 'teal'); R(c, INK, 104, s.ty - 6, 14, 18); R(c, P.k1, 105, s.ty - 5, 12, 16); R(c, P.white, 107, s.ty + 1, 8, 4);
});
add('fridge', 1, 1, 60, (c, w, d) => { const s = slab(c, 1, d - 24, w - 2, 20, 68, 'white', { flat: true }); panel(c, 4, s.fy, w - 8, 18, 'white'); panel(c, 4, s.fy + 19, w - 8, s.fh - 19, 'white'); R(c, P.s1, 7, s.fy + 5, 2, 9); R(c, P.s1, 7, s.fy + 23, 2, 14); R(c, P.r2, 15, s.fy + 5, 4, 4); R(c, P.y2, 20, s.fy + 8, 4, 5); R(c, P.t2, 14, s.fy + 26, 9, 7); });
add('server', 1, 1, 62, (c, w, d, o) => { const s = slab(c, 1, d - 26, w - 2, 22, 70, 'char', { flat: true }); R(c, INK, 4, s.fy, w - 8, s.fh); const r = mulberry32(o.seed || 3); for (let y = s.fy + 2; y < s.fy + s.fh - 4; y += 6) { R(c, P.s0, 5, y, w - 10, 5); R(c, P.s1, 5, y, w - 10, 1); for (let k = 0; k < 4; k++) R(c, [P.g3, P.g3, P.y2, P.t2, P.r3][r() * 5 | 0], 7 + k * 4, y + 2, 2, 1); } }, { blink: true });

// ---------------------------------------------------------------- plants, light, bits
const foliage = (c, cx, cy, rx, ry, seed = 1) => { const r = mulberry32(seed * 17 + 5); const blobs = []; for (let k = 0; k < 16; k++) { const a = r() * 6.28, q = 0.25 + r() * 0.65; blobs.push([cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q, 5 + r() * 4]); } blobs.sort((p, q) => p[1] - q[1]); for (const [x, y, s] of blobs) ell(c, x, y + 1, s + 1.5, s * 0.75 + 1.5, P.g0); for (const [x, y, s] of blobs) ell(c, x, y, s, s * 0.75, (dx, dy, dd) => (dx + dy < -0.55 ? P.g4 : dx + dy < 0.15 ? P.g3 : dd > 0.8 ? P.g1 : P.g2)); };
const pot = (c, x, y, w, h, m0) => { const m = matOf(m0); shadow(c, x + 1, y + h - 3, w - 2, 6); for (let i = 0; i < h; i++) { const k = i * 3 / h | 0; R(c, m.o, x + k, y + i, w - 2 * k, 1); R(c, m.b, x + k + 1, y + i, w - 2 * k - 2, 1); R(c, m.l, x + k + 1, y + i, 3, 1); R(c, m.s, x + w - k - 4, y + i, 3, 1); } R(c, m.o, x - 1, y - 2, w + 2, 6); R(c, m.l, x, y - 1, w, 3); R(c, m.h, x, y - 1, w, 1); R(c, P.w0, x + 2, y, w - 4, 2); };
add('plant', 1, 1, 38, (c, w, d, o) => { pot(c, 8, d - 20, 16, 17, o.m || 'coral'); foliage(c, 16, d - 40, 13, 16, o.seed || 2); }, { sway: true });
add('plant_tall', 1, 1, 62, (c, w, d, o) => { pot(c, 7, d - 21, 18, 18, o.m || 'white'); const r = mulberry32((o.seed || 1) * 9); for (let k = 0; k < 5; k++) line(c, P.g0, 16, d - 22, 6 + k * 5, d - 60 - (r() * 18 | 0), 2); for (let k = 0; k < 9; k++) { const x = 4 + r() * 24, y = d - 84 + r() * 46, L = 9 + r() * 5, s = x < 16 ? -1 : 1; for (let i = 0; i < L; i++) { const ww = Math.max(1, 4 - Math.abs(i - L / 2.4) * 0.7) | 0, px = x + s * i * 0.8, py = y + i * i * 0.09; R(c, P.g0, px - 1, py - 1, ww + 2, ww + 2); } for (let i = 0; i < L; i++) { const ww = Math.max(1, 4 - Math.abs(i - L / 2.4) * 0.7) | 0, px = x + s * i * 0.8, py = y + i * i * 0.09; R(c, i < L / 2 ? P.g3 : P.g2, px, py, ww, ww); R(c, P.g4, px, py, Math.max(1, ww - 2), 1); } } }, { sway: true });
add('planter', 3, 1, 22, (c, w, d, o) => { const s = slab(c, 1, d - 22, w - 2, 18, 18, o.m || 'walnut', { flat: true }); R(c, P.w0, 5, s.ty + 3, w - 10, 11); for (let k = 0; k < 6; k++) { ell(c, 12 + k * 14.5, s.ty + 2, 10, 9, P.g0); } for (let k = 0; k < 6; k++) ell(c, 12 + k * 14.5, s.ty + 1, 9, 8, (dx, dy) => (dx + dy < -0.5 ? P.g4 : dx + dy < 0.3 ? P.g3 : P.g2)); for (let k = 0; k < 7; k++) R(c, [P.k0, P.y2, P.white][k % 3], 9 + k * 12, s.ty - 3 + (k * 5 % 7), 3, 3); }, { sway: true });
add('lamp_floor', 1, 1, 54, (c, w, d) => { shadow(c, 9, d - 8, 14, 6); ell(c, 16, d - 7, 8, 3, INK); ell(c, 16, d - 8, 7, 2.4, P.y1); R(c, INK, 15, d - 60, 3, 52); R(c, P.y1, 15, d - 60, 1, 52); for (let i = 0; i < 18; i++) { const h = 7 + i * 0.35 | 0; R(c, P.w1, 16 - h - 1, d - 78 + i, 2 * h + 3, 1); R(c, i < 2 ? P.white : i > 14 ? P.y2 : P.y3, 16 - h, d - 78 + i, 2 * h + 1, 1); R(c, P.y2, 16 + h - 3, d - 78 + i, 3, 1); } }, { glow: [16, -52, 1.1] });
add('bin', 1, 1, 0, (c, w, d) => { shadow(c, 9, d - 8, 14, 6); ell(c, 16, d - 19, 9, 4, INK); for (let i = 0; i < 14; i++) R(c, i === 13 ? INK : P.s1, 8 + (i >> 3), d - 19 + i, 17 - 2 * (i >> 3), 1); for (let i = 0; i < 11; i += 3) R(c, P.s2, 9, d - 16 + i, 14, 1); ell(c, 16, d - 19, 7, 3, P.s0); paper(c, 12, d - 24, 7, 6); });
add('coat_rack', 1, 1, 50, (c, w, d) => { shadow(c, 8, d - 7, 16, 6); R(c, INK, 8, d - 8, 17, 4); R(c, INK, 14, d - 74, 4, 68); R(c, P.w3, 15, d - 73, 2, 66); for (const s of [-1, 1]) line(c, INK, 16, d - 66, 16 + s * 9, d - 72, 2); rr(c, P.u0, 4, d - 66, 13, 34, 3); rr(c, P.u1, 5, d - 65, 11, 32, 3); R(c, P.u2, 6, d - 62, 2, 24); rr(c, P.r0, 18, d - 62, 10, 26, 3); rr(c, P.r2, 19, d - 61, 8, 24, 2); });
add('whiteboard', 3, 1, 56, (c, w, d, o) => { shadow(c, 8, d - 7, w - 16, 5); for (const x of [10, w - 13]) { R(c, INK, x, d - 60, 4, 55); R(c, P.s3, x + 1, d - 60, 1, 54); R(c, INK, x - 5, d - 7, 14, 4); } board(c, 2, d - 78, w - 4, 52, 'steel', P.white, { shadow: false }); wbArt(c, 6, d - 74, w - 12, 44, o.seed || 1); R(c, P.s2, 12, d - 27, w - 24, 3); R(c, P.r2, 20, d - 29, 6, 2); R(c, P.u2, 30, d - 29, 6, 2); }, { front: true });
export function wbArt(c, x, y, w, h, seed = 1) {
  const r = mulberry32(seed * 41 + 3), ink = [P.u2, P.r2, P.g2, P.s1];
  R(c, ink[0], x + 3, y + 3, w * 0.45 | 0, 2);
  if (seed % 3 === 0) { for (let k = 0; k < 3; k++) { frame(c, ink[k % 3], x + 4 + k * (w / 3 | 0), y + 14, (w / 3 | 0) - 10, 12); if (k < 2) line(c, P.s1, x + (k + 1) * (w / 3 | 0) - 5, y + 20, x + (k + 1) * (w / 3 | 0) + 2, y + 20); } for (let k = 0; k < 3; k++) R(c, P.s2, x + 6, y + 31 + k * 4, 20 + r() * (w - 40) | 0, 1); }
  else if (seed % 3 === 1) { line(c, P.s1, x + 5, y + 10, x + 5, y + h - 5); line(c, P.s1, x + 5, y + h - 5, x + w - 6, y + h - 5); let py = y + h - 9; for (let k = 0; k < 6; k++) { const ny = y + 10 + r() * (h - 20) | 0; line(c, P.r2, x + 6 + k * (w - 14) / 6, py, x + 6 + (k + 1) * (w - 14) / 6, ny, 1); py = ny; } }
  else for (let k = 0; k < 6; k++) { const cx = x + 3 + (k % 3) * (w / 3 | 0), cy = y + 10 + (k / 3 | 0) * 17; R(c, [P.y2, P.k1, P.u4, P.y2, P.g4, P.k1][k], cx, cy, 15, 13); R(c, P.s1, cx + 2, cy + 3, 10, 1); R(c, P.s1, cx + 2, cy + 6, 7, 1); }
}
add('kiosk', 1, 1, 40, (c, w, d) => { const s = slab(c, 8, d - 16, 16, 12, 26, 'teal', { flat: true }); R(c, INK, 4, s.ty - 26, 24, 28); R(c, P.s4, 5, s.ty - 25, 22, 26); R(c, P.u0, 7, s.ty - 23, 18, 18); R(c, P.t2, 8, s.ty - 22, 16, 4); for (let k = 0; k < 3; k++) R(c, P.u4, 9, s.ty - 15 + k * 3, 10 - k * 2, 1); R(c, P.y2, 13, s.ty - 4, 6, 3); });

// ---------------------------------------------------------------- front of house
add('reception', 5, 1, 34, (c, w, d, o) => {
  const m = matOf(o.m || 'teal'), s = slab(c, 0, d - 28, w, 24, 32, m, { top: o.top || 'white', r: 6 }); for (let k = 0; k < 5; k++) panel(c, 6 + k * 30, s.fy + 3, 27, s.fh - 5, m);
  R(c, P.y2, 4, s.fy + s.fh - 1, w - 8, 1); monitor(c, 24, s.ty - 14, { back: true }); potted(c, 118, s.ty - 5); paper(c, 62, s.ty + 6, 11, 13, { head: P.u2 }); R(c, INK, 90, s.ty + 9, 9, 6); R(c, P.y2, 91, s.ty + 8, 7, 4); R(c, P.y3, 92, s.ty + 8, 2, 2);
  if (o.sign) { const tw = textW(o.sign, 1) + 10; R(c, INK, (w - tw) >> 1, s.fy + 6, tw, 13); R(c, P.white, ((w - tw) >> 1) + 1, s.fy + 7, tw - 2, 11); centerText(c, o.sign, 0, w, s.fy + 10, m.d); }
});
add('teller', 8, 1, 40, (c, w, d, o) => {        // a counter with glass, three windows
  const m = matOf(o.m || 'green'), s = slab(c, 0, d - 28, w, 24, 34, 'oak', { top: 'white', r: 3 }); const n = 6, pw = (w - 8) / n | 0;
  for (let k = 0; k < n; k++) { panel(c, 5 + k * pw, s.fy + 3, pw - 3, s.fh - 6, 'oak'); R(c, m.b, 9 + k * pw, s.fy + 7, pw - 11, s.fh - 14); R(c, m.l, 9 + k * pw, s.fy + 7, pw - 11, 1); } R(c, P.y1, 2, s.fy + s.fh, w - 4, 1);
  for (let k = 0; k < 3; k++) { const x = 12 + k * 82; monitor(c, x + 34, s.ty - 13, { back: true }); A(c, P.u4, 0.32, x, s.ty - 20, 66, 30); A(c, P.white, 0.55, x + 8, s.ty - 17, 2, 14); A(c, P.white, 0.35, x + 12, s.ty - 19, 1, 14); frame(c, P.y1, x, s.ty - 21, 66, 32); R(c, P.y3, x, s.ty - 21, 66, 1); R(c, INK, x + 22, s.ty + 6, 20, 5); R(c, P.s1, x + 23, s.ty + 7, 18, 2); R(c, INK, x + 4, s.ty - 31, 15, 12); R(c, m.b, x + 5, s.ty - 30, 13, 10); text(c, String(k + 1), x + 10, s.ty - 28, P.y3); paper(c, x + 50, s.ty + 12, 9, 7); }
});
add('rope', 3, 1, 14, (c, w, d) => { const post = x => { ell(c, x + 3, d - 7, 7, 3, rgba(INK, 0.3)); ell(c, x + 3, d - 9, 6, 2.5, P.w1); ell(c, x + 3, d - 10, 5, 2, P.y1); R(c, P.w1, x + 1, d - 36, 5, 27); R(c, P.y1, x + 2, d - 36, 3, 26); R(c, P.y3, x + 2, d - 36, 1, 24); ell(c, x + 3.5, d - 38, 4, 4, P.w1); ell(c, x + 3.5, d - 38, 3, 3, (dx, dy) => (dx + dy < -0.3 ? P.y3 : P.y1)); }; for (let i = 0; i <= 78; i++) { const t = i / 78, y = d - 32 + Math.sin(Math.PI * t) * 9; R(c, P.r0, 9 + i, y - 1, 1, 5); R(c, P.r2, 9 + i, y, 1, 2); } post(4); post(w - 12); }, { solid: [0, 0.72, 3, 0.16] });
// `kind`: field (a border and small flowers), stripe, check, round, medallion or plain with a fringe.
add('rug', 5, 3, 0, (c, w, d, o) => {
  const m = matOf(o.m || 'green'), e = matOf(o.m2 || 'cream'), k = o.kind || 'field', W = w - 2, D = d - 3;
  if (k === 'round') { const cx = w / 2, cy = d / 2; ell(c, cx + 1, cy + 1, W / 2, D / 2, mix(e.b, INK, 0.15)); ell(c, cx, cy, W / 2, D / 2, (dx, dy, q) => (q > 0.95 ? e.l : q > 0.86 ? m.s : q > 0.82 ? e.l : q > 0.55 ? m.b : q > 0.51 ? e.l : q > 0.2 ? m.s : m.b)); return; }
  R(c, mix(e.b, INK, 0.15), 2, 3, w - 3, d - 4); R(c, e.l, 0, 0, W, D);
  for (let y = 0; y < D; y += 3) { R(c, e.h, 0, y, 2, 1); R(c, e.h, w - 4, y, 2, 1); }
  if (k === 'stripe') { for (let x = 4, n = 0; x < W - 4; n++) { const s = [18, 6, 10, 6][n % 4], q = Math.min(s, W - 4 - x); R(c, [m.b, e.l, m.s, e.b][n % 4], x, 2, q, D - 4); x += s; } for (let y = 4; y < D - 3; y += 4) A(c, INK, 0.07, 4, y, W - 8, 1); return; }
  if (k === 'check') { const s = 16; for (let y = 4; y < D - 4; y += s) for (let x = 4; x < W - 4; x += s) { const a = ((x + y - 8) / s) & 1; R(c, a ? m.b : m.s, x, y, Math.min(s, W - 4 - x), Math.min(s, D - 4 - y)); if (a && x + 10 < W - 4 && y + 10 < D - 4) R(c, m.l, x + 7, y + 7, 2, 2); } return; }
  R(c, m.s, 5, 4, w - 12, d - 11); R(c, m.b, 7, 6, w - 16, d - 15);
  if (k === 'plain') { R(c, m.l, 7, 6, w - 16, 1); for (let y = 10; y < d - 12; y += 4) A(c, INK, 0.08, 8, y, w - 18, 1); return; }
  R(c, e.l, 11, 10, w - 24, 1); R(c, e.l, 11, d - 14, w - 24, 1); R(c, e.l, 11, 10, 1, d - 24); R(c, e.l, w - 14, 10, 1, d - 24);
  if (k === 'medallion') { const cx = w / 2 - 1, cy = d / 2 - 1; for (let x = 16; x < w - 20; x += 8) for (const y of [6, d - 12]) R(c, e.b, x, y + 1, 3, 2); for (const [a, col] of [[1, e.l], [0.9, m.d], [0.62, e.b], [0.5, m.s], [0.2, e.l]]) { const ry = (d / 2 - 20) * a, rx = ry * 2.1; for (let y = -ry | 0; y <= ry; y++) { const q = Math.round(rx * (1 - Math.abs(y) / ry)); R(c, col, cx - q, cy + y, q * 2, 1); } } for (const [x, y] of [[18, 16], [w - 28, 16], [18, d - 26], [w - 28, d - 26]]) { R(c, e.b, x, y, 6, 6); R(c, m.d, x + 2, y + 2, 2, 2); } return; }
  for (let y = 16; y < d - 16; y += 10) for (let x = 18 + ((y / 10 | 0) % 2) * 8; x < w - 20; x += 16) { R(c, m.l, x, y, 3, 1); R(c, m.l, x + 1, y - 1, 1, 3); }
}, { solid: false, flat: true, stretch: true });
add('mat', 2, 1, 0, (c, w, d, o) => { const m = matOf(o.m || 'iron'); rr(c, m.o, 2, 6, w - 4, d - 10, 2); rr(c, m.s, 3, 7, w - 6, d - 12, 2); for (let y = 9; y < d - 6; y += 3) R(c, m.b, 5, y, w - 10, 1); if (o.text) centerText(c, o.text, 0, w, 14, P.y2); }, { solid: false, flat: true });
add('kids_table', 2, 2, 4, (c, w, d) => { const s = slab(c, 8, 14, w - 16, 26, 12, 'gold', { flat: true }); for (let k = 0; k < 6; k++) R(c, [P.r2, P.u2, P.g3, P.k0, P.t2, P.w3][k], 14 + k * 6, s.ty + 6 + (k * 7 % 9), 5, 5); paper(c, 34, s.ty + 13, 11, 8); for (const [x, m] of [[0, 'red'], [w - 18, 'blue']]) { const q = matOf(m); shadow(c, x + 1, d - 8, 15, 5); rr(c, q.o, x, d - 24, 18, 18, 4); rr(c, q.l, x + 1, d - 23, 16, 9, 3); R(c, q.b, x + 1, d - 14, 16, 6); } });
add('kids_rug', 4, 3, 0, (c, w, d) => { const cols = [P.k1, P.y3, P.u4, P.t3, P.r3, P.g4]; for (let y = 0; y < d; y += 16) for (let x = 0; x < w; x += 16) { const k = cols[((x >> 4) * 2 + (y >> 4) * 3) % 6]; R(c, mix(k, P.white, 0.15), x, y, 16, 16); R(c, mix(k, INK, 0.12), x, y + 15, 16, 1); R(c, mix(k, INK, 0.12), x + 15, y, 1, 16); } }, { solid: false, flat: true });
add('partition', 3, 1, 8, (c, w, d, o) => { const m = matOf(o.m || 'navy'); shadow(c, 0, d - 6, w, 6); R(c, P.s1, 0, d - 38, w, 34); R(c, P.s4, 1, d - 37, w - 2, 4); R(c, P.white, 1, d - 37, w - 2, 1); R(c, m.b, 2, d - 32, w - 4, 26); R(c, m.l, 2, d - 32, w - 4, 1); for (let x = 32; x < w; x += 32) R(c, P.s2, x, d - 33, 1, 28); R(c, INK, 0, d - 5, w, 1); if (o.notes) { paper(c, 10, d - 29, 9, 9, { fill: P.y3 }); paper(c, 40, d - 27, 11, 13); R(c, P.k1, 70, d - 28, 8, 8); } }, { stretch: true, solid: [0, 0.55, 3, 0.35] });
add('counter_high', 3, 1, 26, (c, w, d, o) => { const m = matOf(o.m || 'oak'), s = slab(c, 0, d - 26, w, 22, 32, m, { top: o.top }); for (let k = 0; k * 32 < w - 8; k++) panel(c, 4 + k * 31, s.fy + 2, 28, s.fh - 4, m); if (o.on === 'pastry') { R(c, INK, 10, s.ty - 12, 40, 18); A(c, P.u4, 0.5, 11, s.ty - 11, 38, 16); for (let k = 0; k < 4; k++) ell(c, 17 + k * 9, s.ty + 1, 4, 3, [P.y1, P.w3, P.k0, P.w4][k]); } }, { stretch: true });
