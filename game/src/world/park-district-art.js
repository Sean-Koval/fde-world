// The drawings for what each Harbor Park district has of its own (world/park-districts.js says what stands where), at two
// art pixels to a unit. One canvas, 'park_kit', whose frames join the shared props, so the street draws them like any
// other prop; a new season redraws the canvas in place.
import { PALETTE } from '../art/palette.js';
import { A } from './assets.js';
import { artCanvas, addArt, refreshArt } from './density.js';
import { KIT_META } from './park-districts.js';
import { hash2 } from './util.js';

const C = (c) => PALETTE[c] || c;
const rnd = (x, y, s = 0) => hash2(x * 7 + s * 1013 + 5, y * 13 + s * 7919 + 3) / 4294967296;

// A pen on one frame: x, y in art pixels.
function pen(ctx, w, h, season) {
  const snow = season === 'winter';
  const R = (x, y, ww, hh, c) => { if (ww > 0 && hh > 0) { ctx.fillStyle = C(c); ctx.fillRect(Math.round(x), Math.round(y), Math.round(ww), Math.round(hh)); } };
  const k = {
    w, h, season, snow, R, px: (x, y, c) => R(x, y, 1, 1, c),
    // a box seen from the front: its top (d deep), its front lit on the left, its foot dark
    box(x, y, ww, d, hh, [top, lit, front, dark]) {
      R(x, y, ww, d, snow ? 'white' : top); R(x, y, ww, 1, snow ? 'white' : lit); if (snow) R(x, y + d - 1, ww, 1, 's5');
      R(x, y + d, ww, hh, front); R(x, y + d, 1, hh, lit); R(x + ww - 2, y + d, 2, hh, dark); R(x, y + d + hh - 1, ww, 1, dark);
    },
    disc(cx, cy, rx, ry, c) { for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) { const u = Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2)) * rx; if (u < 1 && ry > 2) continue; R(Math.ceil(cx - u), y, Math.floor(cx + u) - Math.ceil(cx - u) + 1, 1, c); } },
    line(x0, y0, x1, y1, c, t = 1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) R(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), t, t, c); },
    // a round of leaves, lit from the upper left, in clumps of three or four pixels; tones run dark to light
    leaves(cx, cy, rx, ry, tones, seed = 0) {
      for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
        const u = (x - cx) / rx, v = (y - cy) / ry, c = rnd((x + (y >> 1)) >> 1, y >> 1, seed), r = u * u + v * v; if (r > 1.02 + (c - 0.5) * 0.36) continue;
        const l = 0.5 - 0.36 * (u * 0.62 + v * 0.95) + (c - 0.5) * 0.5; R(x, y, 1, 1, tones[Math.max(0, Math.min(tones.length - 1, Math.floor(l * tones.length)))]);
      }
      if (snow) for (let x = Math.ceil(cx - rx * 0.8); x <= cx + rx * 0.7; x++) { const top = Math.round(cy - ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2))), d = 2 + Math.floor(rnd(x >> 1, 4, seed) * 3); R(x, top, 1, d, 'white'); R(x, top + d, 1, 1, 's5'); }
    },
    // one dark line round everything drawn so far
    outline(c = 'ink') {
      const im = ctx.getImageData(0, 0, w, h), d = im.data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 200, at = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) at.push(x, y);
      for (let i = 0; i < at.length; i += 2) R(at[i], at[i + 1], 1, 1, c);
    },
    // its shadow on the ground, under everything already drawn
    shade(cx, cy, rx, ry) { ctx.globalCompositeOperation = 'destination-over'; ctx.globalAlpha = 0.25; k.disc(cx, cy, rx, ry, 'ink'); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; },
  };
  return k;
}
const WOOD = ['w4', 'w4', 'w3', 'w2'], IRON = ['s2', 's2h', 's1', 's0'];
const LEAF = { summer: ['g0', 'g1', 'g2', 'g3', 'g4'], spring: ['g1', 'g2', 'g3', 'l1', 'l2'], fall: ['o0', 'o1', 'o1', 'o2', 'o3'], winter: ['g0', 'g1', 'g1', 'g2', 's3h'] };
const DRY = ['e2', 'e3', 'n0', 'n1', 'n2'];

const DRAW = {
  // Campus Commons: a lesson out of doors. A blackboard on its stand, four log seats round it, somebody's satchel.
  kit_class(k) {
    const { R, px, line, disc } = k, seat = (x, y) => { R(x, y + 3, 14, 9, 'w2'); R(x, y + 3, 2, 9, 'w3'); R(x + 11, y + 3, 3, 9, 'w1'); for (let i = 3; i < 12; i += 4) R(x + i, y + 5, 1, 6, 'w1'); disc(x + 6.5, y + 3, 7, 3.4, k.snow ? 'white' : 'n1'); if (!k.snow) { disc(x + 6.5, y + 3, 5, 2.2, 'n2'); disc(x + 6.5, y + 3, 2.6, 1, 'n0'); } };
    line(36, 8, 30, 44, 'w1', 3); line(80, 8, 86, 44, 'w1', 3); line(36, 8, 30, 44, 'w3', 1); line(80, 8, 85, 44, 'w3', 1);    // the easel's legs
    R(26, 4, 66, 34, 'w2'); R(26, 4, 66, 2, k.snow ? 'white' : 'w4'); R(26, 4, 2, 34, 'w4'); R(90, 6, 2, 32, 'w1'); R(29, 7, 60, 28, 'g0'); R(29, 7, 60, 1, '#152c26'); R(29, 7, 1, 28, '#152c26');
    // the lesson: a line of boxes with arrows, a curve, some writing
    for (const x of [33, 47, 61]) { R(x, 12, 9, 7, 'c4'); R(x + 1, 13, 7, 5, 'g0'); } for (const x of [43, 57]) { R(x, 15, 3, 1, 'y2'); px(x + 2, 14, 'y2'); px(x + 2, 16, 'y2'); }
    R(74, 12, 10, 1, 'c3'); R(74, 15, 7, 1, 'c3'); R(74, 18, 9, 1, 'c3'); for (let i = 0; i < 34; i++) px(34 + i, Math.round(30 - 5 * (i / 33) ** 2 - (i % 5 === 0 ? 1 : 0)), 'k1'); R(33, 24, 1, 8, 'c3'); R(33, 31, 38, 1, 'c3'); R(76, 25, 8, 5, 'u3'); R(77, 26, 6, 3, 'g0');
    R(24, 38, 70, 3, 'w3'); R(24, 38, 70, 1, k.snow ? 'white' : 'w4'); R(24, 41, 70, 1, 'w1'); R(38, 37, 5, 1, 'white'); R(46, 37, 4, 1, 'y2'); R(64, 36, 8, 2, 's1');   // the ledge, chalk and a rubber
    seat(4, 39); seat(32, 49); seat(66, 50); seat(97, 38);
    R(84, 55, 11, 9, 'r2'); R(84, 55, 11, 1, 'r3'); R(84, 58, 11, 1, 'r1'); R(88, 57, 3, 3, 'y2'); R(87, 52, 5, 1, 'r1'); R(86, 53, 1, 2, 'r1'); R(92, 53, 1, 2, 'r1');         // the satchel
    k.outline(); k.shade(62, 45, 34, 3); for (const [x, y] of [[13, 51], [41, 61], [75, 62], [106, 50]]) k.shade(x + 2, y, 9, 3); k.shade(92, 64, 8, 2);
  },
  // A sundial on a turned stone column.
  kit_sundial(k) {
    const { R, disc, line } = k;
    k.box(6, 34, 24, 4, 5, ['s4', 'white', 's3', 's2']); R(12, 20, 12, 15, 's4'); R(12, 20, 2, 15, 's5'); R(20, 20, 4, 15, 's2'); R(14, 24, 6, 1, 's3'); R(14, 30, 6, 1, 's3');
    disc(17.5, 16, 14, 6.4, 's2'); disc(17.5, 14, 14, 6.4, k.snow ? 'white' : 's5'); if (!k.snow) { disc(17.5, 14, 11.5, 5, 'n2'); for (const [x, y] of [[8, 12], [7, 15], [11, 18], [17, 19], [23, 18], [27, 15], [26, 12]]) R(x, y, 2, 1, 'c0'); line(18, 14, 26, 17, 'c1'); }
    for (let i = 0; i < 9; i++) R(17 - (i >> 2), 5 + i, 1 + (i >> 1), 1, i < 2 ? 'y3' : 'y1'); R(17, 5, 1, 9, 'y3'); // the brass gnomon
    k.outline('ink2'); k.shade(20, 41, 15, 3);
  },
  // Telecom Hill: a semaphore, how the hill sent messages before it had masts. Its two arms spell something, slowly.
  kit_semaphore(k, i) {
    const { R, line, disc } = k, X = 32;
    k.box(X - 9, 100, 18, 4, 6, ['s4', 'white', 's3', 's1']);
    R(X - 2, 10, 5, 92, 'w2'); R(X - 2, 10, 1, 92, 'w4'); R(X + 2, 10, 1, 92, 'w0'); for (let y = 52; y < 98; y += 8) { R(X - 6, y, 13, 2, 's1'); R(X - 6, y, 13, 1, 's3'); }                   // the climbing irons
    R(X - 3, 8, 7, 3, 'y1'); R(X - 3, 8, 7, 1, 'y3'); disc(X + 0.5, 5, 2.4, 2.4, 'y2');
    const arm = (a, y, c, d) => { const cx = X + 0.5, dx = Math.cos(a), dy = Math.sin(a); for (let t = 3; t < 25; t++) for (let s = -3; s <= 3; s++) { const stripe = t > 14 && t < 19; R(cx + dx * t - dy * s, y + dy * t + dx * s, 1.6, 1.6, stripe ? 'white' : s * Math.sign(dx || 1) < -1 ? d : c); } disc(cx, y, 3.4, 3.4, 's0'); disc(cx - 0.5, y - 0.5, 1.6, 1.6, 's4'); };
    const q = Math.PI / 4, [a, b] = [[-3 * q, 0], [4 * q, -q], [3 * q, 0], [-3 * q, -q]][i]; arm(a, 22, 'r2', 'r3'); arm(b, 38, 'u2', 'u3');
    if (k.snow) { R(X - 3, 7, 7, 1, 'white'); R(X - 9, 100, 18, 3, 'white'); } k.outline('ink2'); k.shade(X + 8, 109, 16, 3);
  },
  // A relay cabinet with its door open: rows of small lights (they blink), a coil of wire on the hook.
  kit_relay(k, i, lit) {
    const { R, px, disc } = k, lamps = () => { for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) if (rnd(c + i * 11, r, 8) > 0.38) { const col = ['t3', 'y2', 't2', 'r3'][(r + c) % 4]; R(15 + c * 4, 17 + r * 6, 2, 2, col); if (!lit) px(15 + c * 4, 17 + r * 6, 'white'); } };
    if (lit) { lamps(); return; }
    k.box(8, 6, 32, 6, 34, ['u2', 'u3', 'u1', 'u0']); R(12, 14, 24, 25, 's0'); R(12, 14, 24, 1, 'ink'); for (let r = 0; r < 4; r++) { R(13, 15 + r * 6, 22, 5, 'ink2'); R(13, 19 + r * 6, 22, 1, 's1'); }
    lamps(); R(40, 11, 7, 30, 'u1'); R(40, 11, 1, 30, 'u3'); R(46, 12, 1, 28, 'u0'); R(42, 16, 3, 1, 'u3'); R(42, 18, 3, 1, 'u3'); R(42, 28, 2, 4, 'y2');                                     // the door, swung out
    R(4, 46, 40, 3, 's2'); R(4, 46, 40, 1, 's4'); R(4, 48, 40, 1, 's0'); disc(6, 30, 4, 5.5, 'y0'); disc(5.5, 29.5, 2.4, 3.6, 'y1'); disc(6, 30, 1.6, 2.6, 'u0');
    k.outline(); k.shade(29, 48, 21, 4);
  },
  // Power & Grid: a row of pinwheels, turning.
  kit_pinwheels(k, i) {
    const { R, disc } = k, wheel = (cx, cy, r, cols, a0) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y); if (d > r || d < 1) continue; let a = (Math.atan2(y, x) + a0 + Math.PI * 4) % (Math.PI / 2); const e = a / (Math.PI / 2); if (d > r * (1 - e * 0.72)) continue; R(cx + x, cy + y, 1, 1, e < 0.3 ? cols[2] : e < 0.6 ? cols[1] : cols[0]); } disc(cx, cy, 1.5, 1.5, 'white'); };
    const a = i * Math.PI / 8;
    for (const [x, y] of [[13, 24], [37, 15], [60, 27]]) { R(x, y, 2, 50 - y, 'c4'); R(x + 1, y, 1, 50 - y, 'c1'); }
    wheel(13, 24, 11, ['r2', 'r3', 'y3'], a); wheel(37, 15, 12, ['y1', 'y2', 'white'], a * 1 + 0.4); wheel(60, 27, 10, ['t1', 't2', 't3'], a + 0.9);
    k.outline('ink2'); for (const x of [13, 37, 60]) { k.leaves(x, 50, 6, 3, k.snow ? ['s4', 's5', 'white'] : LEAF[k.season].slice(1), x); } k.shade(38, 52, 34, 3);
  },
  // A small electric cart on its charger: the post's light is green when it is full.
  kit_cart(k, i, lit) {
    const { R, px, disc } = k;
    if (lit) { R(84, 16, 4, 2, i % 2 ? 't2' : 't3'); R(4, 38, 2, 3, 'y3'); return; }
    R(12, 8, 50, 5, 'white'); R(12, 8, 50, 1, 'white'); R(12, 12, 50, 2, 's3'); R(14, 6, 46, 2, k.snow ? 'white' : 's5'); for (const x of [15, 57]) { R(x, 14, 2, 22, 's2'); R(x, 14, 1, 22, 's4'); }                                    // roof on its posts
    R(18, 15, 1, 16, 'u4'); R(19, 15, 6, 16, '#8fc4dd'); for (let j = 0; j < 6; j++) px(19 + j, 26 - j, 'white');                                                              // windscreen
    R(30, 24, 12, 12, 'e1'); R(30, 24, 12, 2, 'w3'); R(42, 18, 3, 18, 'e1'); R(42, 18, 1, 18, 'w3'); R(26, 26, 5, 1, 'ink2'); R(25, 24, 2, 4, 'ink2');                         // the seat and the wheel
    R(5, 34, 59, 13, 'g3'); R(5, 34, 59, 2, 'g4'); R(5, 34, 2, 13, 'g4'); R(5, 44, 59, 3, 'g1'); R(48, 26, 18, 10, 'g2'); R(48, 26, 18, 2, 'g4'); R(64, 27, 2, 20, 'g1'); R(50, 23, 14, 3, 'w3'); R(50, 23, 14, 1, 'w4'); R(4, 38, 2, 3, 'y3'); // body, bed, crates
    R(26, 37, 14, 6, 'white'); R(32, 38, 3, 2, 'y1'); R(31, 40, 3, 2, 'y1');
    for (const x of [16, 53]) { disc(x, 48, 6, 6, 'ink'); disc(x, 48, 3, 3, 's3'); px(x - 1, 47, 'white'); }
    k.box(80, 8, 12, 4, 38, ['s5', 'white', 's4', 's2']); R(82, 14, 8, 8, 'ink2'); R(84, 16, 4, 2, 't2'); R(84, 25, 4, 7, 'g3'); R(85, 27, 2, 3, 'y2');                                                       // the post
    for (let j = 0; j <= 14; j++) { const x = 66 + j, y = Math.round(34 + 8 * Math.sin(j / 14 * Math.PI) - j * 0.2); R(x, y, 1, 2, 'ink2'); } R(64, 33, 3, 3, 'y2');            // the cable
    k.outline(); k.shade(46, 53, 46, 4);
  },
  // Retail Row: a produce stand under a striped awning.
  kit_stand(k, i, lit) {
    const { R, disc, px } = k;
    if (lit) { for (const x of [13, 28, 43]) R(x, 24, 2, 3, 'y3'); return; }
    for (const x of [6, 50]) { R(x, 20, 3, 46, 'w2'); R(x, 20, 1, 46, 'w4'); } R(9, 24, 41, 14, 'w0');
    for (let x = 0; x < 52; x++) { const s = Math.floor(x / 6) % 2; for (let y = 0; y < 14; y++) { const d = Math.round(y * 0.25); if (x < 3 - d || x > 48 + d) continue; R(x + 3, 6 + y, 1, 1, k.snow && y < 7 ? (y === 6 ? 's5' : 'white') : s ? (y < 2 ? 'white' : y > 10 ? 'c3' : 'c4') : (y < 2 ? 'k1' : y > 10 ? 'r1' : 'r2')); } const dr = 20 + ((x % 6) > 0 && (x % 6) < 5 ? 3 : 2); R(x + 3, 20, 1, dr - 20, s ? 'c3' : 'r1'); }
    for (const x of [13, 28, 43]) { R(x, 22, 1, 2, 'ink2'); R(x, 24, 2, 3, 'c4'); }
    const crate = (x, y, cols, seed) => { for (let a = 0; a < 5; a++) for (let b = 0; b < 2; b++) { const c = cols[Math.floor(rnd(a, b, seed) * (cols.length - 1))]; disc(x + 2 + a * 3, y + 1 + b * 3 - (a % 2), 1.8, 1.8, c); px(x + 1 + a * 3, y + b * 3 - (a % 2), cols[cols.length - 1]); } R(x, y + 5, 16, 6, 'w3'); R(x, y + 5, 16, 1, 'w4'); R(x, y + 8, 16, 1, 'w1'); R(x + 14, y + 5, 2, 6, 'w2'); };
    const s = k.season, top = s === 'fall' ? [['y0', 'y1', 'y2'], ['r1', 'r2', 'r3'], ['p0', 'p1', 'k0']] : s === 'winter' ? [['y1', 'y1', 'y3'], ['g1', 'g2', 'g4'], ['r1', 'r2', 'r3']] : s === 'spring' ? [['k0', 'k1', 'white'], ['g2', 'l1', 'l2'], ['r2', 'r3', 'k1']] : [['r2', 'r3', 'k1'], ['g2', 'g3', 'g4'], ['y1', 'y2', 'y3']];
    R(4, 42, 52, 6, 'w3'); crate(6, 32, top[0], 1); crate(22, 33, top[1], 2); crate(38, 32, top[2], 3); crate(12, 46, top[1], 4); crate(31, 46, top[0], 5);
    R(4, 57, 52, 10, 'w2'); R(4, 57, 52, 2, 'w4'); R(4, 65, 52, 2, 'w1'); for (let x = 10; x < 54; x += 7) R(x, 59, 1, 6, 'w1'); R(22, 59, 16, 6, 'c4'); R(24, 61, 7, 1, 'c0'); R(24, 63, 10, 1, 'c0');
    k.outline(); k.shade(33, 67, 29, 4);
  },
  // A chalk board on the pavement with a cup and an arrow on it.
  kit_board(k) {
    const { R, px, line } = k;
    line(5, 6, 2, 36, 'w1', 3); line(24, 6, 27, 36, 'w1', 3); R(4, 4, 24, 28, 'w2'); R(4, 4, 24, 1, k.snow ? 'white' : 'w4'); R(4, 4, 1, 28, 'w4'); R(26, 5, 2, 27, 'w1'); R(7, 7, 18, 22, 's0'); R(7, 7, 18, 1, 'ink');
    R(11, 10, 9, 1, 'k1'); R(10, 13, 8, 6, 'c4'); R(11, 14, 6, 4, 's0'); R(18, 14, 2, 1, 'c4'); R(19, 15, 1, 2, 'c4'); R(18, 17, 2, 1, 'c4'); px(12, 11, 'c4'); R(10, 22, 11, 1, 'y2'); px(19, 21, 'y2'); px(19, 23, 'y2'); R(10, 26, 7, 1, 'c3');
    if (k.snow) R(5, 2, 22, 2, 'white'); k.outline(); k.shade(18, 38, 14, 2.5);
  },
  // Freight Yard: two containers in the yard's colours, one on the other, a little askew.
  kit_containers(k) {
    const { R, px } = k, one = (x, y, ww, top, [l, m, d, dd], n) => {
      R(x, y, ww, top, k.snow ? 'white' : l); if (!k.snow) for (let i = 4; i < ww; i += 6) R(x + i, y + 1, 1, top - 1, m); else R(x, y + top - 1, ww, 1, 's5');
      R(x, y + top, ww, 25, m); for (let i = 0; i < ww - 22; i += 5) { R(x + i, y + top + 2, 2, 21, d); R(x + i + 2, y + top + 2, 1, 21, l); }
      R(x, y + top, ww, 2, l); R(x, y + top + 23, ww, 2, dd); R(x + ww - 21, y + top + 2, 1, 21, dd); R(x + ww - 20, y + top + 2, 18, 21, m); R(x + ww - 11, y + top + 2, 1, 21, dd); R(x + ww - 2, y + top, 2, 25, dd);    // the doors at the end
      for (const b of [15, 7]) { R(x + ww - b, y + top + 3, 1, 19, 's4'); R(x + ww - b - 1, y + top + 12, 3, 2, 's2'); } for (const [a, b] of [[0, 0], [ww - 3, 0], [0, 22], [ww - 3, 22]]) { R(x + a, y + top + b, 3, 3, 's1'); px(x + a, y + top + b, 's3'); }
      R(x + 9, y + top + 7, 26, 9, m); for (let j = 0; j < 3; j++) { const q = x + 11 + j * 8; R(q, y + top + 9, 6, 5, 'c4'); R(q + 1 + ((n >> j) & 1), y + top + 10, 3, 1, m); R(q + 1 + ((n >> (j + 1)) & 1), y + top + 12, 3, 1, m); }  // its number
    };
    one(3, 34, 108, 8, ['y2', 'y1', 'y0', 'w1'], 5); one(12, 4, 88, 8, ['t2', 't1', 't0', 't0'], 2); R(12, 37, 88, 2, 'w1');
    k.outline(); k.shade(62, 67, 57, 4);
  },
  // A forklift with a crate on its forks.
  kit_forklift(k) {
    const { R, px, disc, line } = k;
    R(22, 6, 26, 3, 's0'); R(22, 6, 26, 1, k.snow ? 'white' : 's2'); line(23, 9, 20, 30, 's0', 2); line(45, 9, 48, 30, 's0', 2); R(32, 9, 1, 20, 's1');              // the guard over the driver
    R(33, 22, 9, 10, 'ink2'); R(33, 22, 9, 1, 's1'); R(26, 24, 1, 8, 'ink2'); R(24, 23, 5, 1, 'ink2');
    R(20, 31, 36, 14, 'y1'); R(20, 31, 36, 2, 'y3'); R(20, 31, 1, 14, 'y3'); R(46, 27, 11, 18, 'y1'); R(46, 27, 11, 2, 'y3'); R(54, 29, 3, 16, 'y0'); R(20, 43, 36, 2, 'y0'); for (let i = 0; i < 4; i++) R(48 + i * 2, 33, 1, 7, 'w1'); R(28, 36, 11, 5, 'ink2'); R(30, 38, 7, 1, 'y2');
    R(14, 8, 3, 40, 's1'); R(14, 8, 1, 40, 's3'); R(17, 12, 3, 2, 's1'); R(17, 40, 3, 2, 's1'); R(0, 45, 15, 2, 's2'); R(0, 45, 15, 1, 's4');                                             // the mast and the forks
    R(1, 28, 13, 16, 'w3'); R(1, 28, 13, 2, k.snow ? 'white' : 'w4'); R(1, 28, 1, 16, 'w4'); R(12, 30, 2, 14, 'w1'); R(1, 35, 13, 1, 'w1'); line(3, 42, 11, 31, 'w2');
    for (const [x, r] of [[26, 6], [49, 5]]) { disc(x, 47, r, r, 'ink'); disc(x, 47, r - 3, r - 3, 's3'); px(x - 1, 46, 'white'); }
    k.outline(); k.shade(32, 52, 30, 3.5);
  },
  kit_barrels(k) {
    const { R, disc } = k, one = (x, y, [l, m, d]) => { R(x, y, 13, 18, m); R(x, y, 3, 18, l); R(x + 10, y, 3, 18, d); disc(x + 6, y + 18, 6.5, 2.4, d); R(x, y + 5, 13, 1, d); R(x, y + 12, 13, 1, d); disc(x + 6, y, 6.5, 2.8, k.snow ? 'white' : l); if (!k.snow) { disc(x + 6, y, 4.8, 1.8, m); R(x + 7, y - 1, 2, 1, d); } };
    one(16, 5, ['u3', 'u2', 'u1']); one(4, 13, ['r3', 'r2', 'r1']); one(20, 15, ['u3', 'u2', 'u1']); k.outline(); k.shade(21, 35, 18, 3);
  },
  // The green: a kite that did not make it over the trees, tail and all.
  kit_kite(k, i) {
    const { R, line } = k; for (let y = 0; y < 22; y++) { const u = y < 9 ? y / 9 : (22 - y) / 13, n = Math.round(u * 9); for (let x = -n; x <= n; x++) R(13 + x + (y >> 3), 2 + y, 1, 1, x < 0 ? (y < 9 ? 'y2' : 'r3') : (y < 9 ? 'r2' : 'u2')); }
    line(13, 2, 15, 23, 'c4'); line(4, 11, 23, 11, 'c4'); k.outline('ink2'); let x = 16, y = 25; for (let j = 0; j < 13; j++) { x += Math.sin(j * 0.8 + i * 1.57) * 1.5; y += 1.6; R(x, y, 1, 2, 'c4'); if (j % 4 === 2) { R(x - 2, y, 2, 2, ['r3', 'y2', 'u3'][j >> 2]); R(x + 1, y, 2, 2, ['r2', 'y1', 'u2'][j >> 2]); } }
  },
  // The pond garden: a bird table with a shingled roof, seed on the tray.
  kit_birds(k) {
    const { R, px } = k; R(15, 24, 4, 38, 'w2'); R(15, 24, 1, 38, 'w4'); R(18, 24, 1, 38, 'w1'); R(10, 60, 14, 3, 'w1'); R(10, 60, 14, 1, 'w3'); R(3, 22, 28, 4, 'w3'); R(3, 22, 28, 1, 'w4'); R(3, 25, 28, 1, 'w1');
    for (const x of [6, 26]) { R(x, 11, 2, 11, 'w2'); R(x, 11, 1, 11, 'w4'); } for (let y = 0; y < 10; y++) { const n = 5 + y; R(17 - n, 2 + y, n * 2, 1, k.snow ? (y > 7 ? 's5' : 'white') : y % 3 === 2 ? 'q0' : y % 3 ? 'q1' : 'q2'); }
    for (let x = 9; x < 25; x += 2) px(x, 21, x % 4 === 1 ? 'y2' : 'n1'); R(19, 15, 6, 4, 'u2'); R(18, 14, 3, 3, 'u2'); R(19, 17, 4, 2, 'y2'); px(17, 15, 'y1'); px(19, 14, 'ink'); R(25, 16, 3, 1, 'u1'); R(20, 19, 1, 2, 'ink2'); // a visitor
    k.outline('ink2'); k.shade(21, 62, 11, 2.5);
  },
  // ---- each district's own shrub, in place of the common one by its front doors
  kit_lavender(k) {
    const { R, px } = k, t = k.snow ? ['g0', 'g1', 's2h', 's4', 'white'] : k.season === 'fall' ? ['o0', 'o1', 'o2', 'o3', 'n1'] : ['g0', 'g1', 't1', 'g3', 'l1'];
    k.leaves(22, 26, 18, 7, t, 3);
    for (let i = 0; i < 17; i++) { const a = (i - 8) / 8, x = 22 + a * 18 + (rnd(i, 1) - 0.5) * 2, top = 5 + Math.abs(a) * 9 + rnd(i, 2) * 5, x0 = 22 + a * 11; k.line(x0, 24, x, top + 6, t[2]); const c = k.snow ? ['c2', 'c1', 'white'] : k.season === 'fall' ? ['c1', 'c0', 'c2'] : ['p1', 'p0', '#c79ad6']; R(x - 1, top, 3, 8, c[0]); R(x + 1, top + 1, 1, 7, c[1]); px(x - 1, top + 1, c[2]); px(x - 1, top + 4, c[2]); px(x, top - 1, c[0]); }
    k.shade(24, 31, 19, 3);
  },
  kit_plume(k) {
    const t = k.snow ? ['c0', 'c1', 'c2', 'c3', 'white'] : k.season === 'fall' ? ['y0', 'e3', 'n0', 'n1', 'n2'] : k.season === 'spring' ? LEAF.spring : ['g1', 'o1', 'g3', 'o2', 'l2'];
    for (let i = 0; i < 46; i++) { const a = (rnd(i, 1) - 0.5) * 2, h = 12 + rnd(i, 2) * 9, c = t[1 + Math.floor(rnd(i, 3) * 4)]; for (let j = 0; j < h; j++) { const u = j / h; k.px(22 + a * 5 + a * 14 * u * u, 31 - j + a * a * u * u * 10, u < 0.25 ? t[0] : c); } }
    for (let i = 0; i < 7; i++) { const a = (i - 3) / 3, x = 22 + a * 13, y = 4 + Math.abs(a) * 6 + rnd(i, 7) * 3, c = k.season === 'fall' ? ['q2', 'q3'] : ['n2', 'n3']; k.line(22 + a * 5, 26, x, y + 6, t[2]); k.R(x - 1, y, 3, 8, c[0]); k.R(x - 1, y + 1, 1, 6, c[1]); k.px(x, y - 1, c[1]); }
    k.shade(24, 31, 16, 3);
  },
  kit_sunflowers(k) {
    const { R, disc, px } = k, t = k.snow ? DRY : LEAF[k.season], dead = k.snow;
    for (const [x, y, r] of [[32, 14, 6], [11, 17, 6], [21, 8, 7]]) {
      R(x, y, 2, 52 - y, dead ? 'e3' : 'g2'); R(x, y, 1, 52 - y, dead ? 'n0' : 'g3'); for (const [d, s] of x === 21 ? [[17, 1], [29, -1]] : x > 21 ? [[13, 1], [24, 1]] : [[14, -1], [25, -1]]) for (let j = 0; j < 7; j++) R(x + (s > 0 ? 2 + j : -1 - j), y + d - Math.round(3.4 * Math.sin(j / 6 * 2.4)) + (j > 4 ? 1 : 0), 1, j < 1 || j > 5 ? 1 : 3, j > 3 ? t[3] : t[2]);
      if (dead) { disc(x + 1, y + 2, 5, 4.4, 'e2'); disc(x, y + 1, 3, 2.6, 'e3'); R(x - 3, y - 3, 8, 2, 'white'); continue; }
      const c = k.season === 'fall' ? ['y0', 'y1'] : ['y1', 'y2']; for (let a = 0; a < 12; a++) disc(x + 0.5 + Math.cos(a * 0.524) * (r - 1), y + Math.sin(a * 0.524) * (r - 1.4), 1.9, 1.9, c[(a & 1)]); px(x - 3, y - r + 1, 'y3'); px(x + 1, y - r, 'y3'); disc(x + 0.5, y, r * 0.5, r * 0.46, 'e1'); px(x - 1, y - 1, 'w3'); px(x, y - 2, 'w3');
    }
    k.outline('g0'); k.leaves(22, 51, 17, 4, t, 6); k.shade(24, 54, 18, 2.6);
  },
  kit_boxball(k) { k.R(8, 24, 28, 8, 'q1'); k.R(6, 21, 32, 4, 'q2'); k.R(6, 21, 32, 1, 'q3'); k.R(8, 25, 2, 7, 'q3'); k.R(33, 25, 3, 7, 'q0'); k.R(6, 24, 32, 1, 'q0'); k.leaves(22, 12, 11.5, 10.5, k.season === 'fall' ? ['g0', 'g1', 'g2', 'o2', 'o3'] : LEAF[k.season], 9); k.outline('g0'); k.shade(24, 32, 18, 2.6); },
  kit_thrift(k) {
    const { px } = k, f = k.season === 'fall' ? ['q1', 'q3'] : ['k0', 'k1']; k.leaves(15, 24, 13, 8, k.snow ? LEAF.winter : k.season === 'fall' ? LEAF.fall : ['g0', 'g1', 't1', 'g3', 'l1'], 2); k.leaves(32, 27, 10, 6, k.snow ? LEAF.winter : LEAF[k.season], 5);
    if (!k.snow) for (let i = 0; i < 26; i++) { const a = rnd(i, 1) * 6.28, r = Math.sqrt(rnd(i, 2)), left = i % 3, x = Math.round((left ? 15 : 32) + Math.cos(a) * r * (left ? 11 : 8)), y = Math.round((left ? 21 : 25) + Math.sin(a) * r * (left ? 7 : 5)); k.R(x, y, 2, 2, f[0]); px(x, y, f[1]); }
    k.R(4, 30, 7, 3, 's3'); k.R(4, 30, 6, 1, k.snow ? 'white' : 's5'); k.R(24, 32, 5, 2, 's2'); k.outline('g0'); k.shade(23, 32, 20, 2.6);
  },
};

// ------------------------------------------------------------------ the sheet
const PAD = 2, WIDE = 256; let sheet = null;
function layout() {
  const at = {}; let x = 0, y = 0, row = 0;
  for (const [name, m] of Object.entries(KIT_META)) for (const f of [...Array.from({ length: m.frames || 1 }, (_, i) => ({ id: i ? `${name}_${i}` : name, i })), ...(m.lit ? [{ id: name + '_lit', i: 0, lit: true }] : [])]) {
    if (x + m.w > WIDE) { x = 0; y += row + PAD; row = 0; }
    at[f.id] = { name, m, x, y, i: f.i, lit: !!f.lit }; x += m.w + PAD; row = Math.max(row, m.h);
  }
  return { at, w: WIDE, h: y + row };
}
function paint(ctx, season) {
  for (const f of Object.values(sheet.at)) { const [c, g] = artCanvas(f.m.w, f.m.h); DRAW[f.name](pen(g, c.width, c.height, season), f.i, f.lit); ctx.clearRect(f.x * 2, f.y * 2, c.width, c.height); ctx.drawImage(c, f.x * 2, f.y * 2); }
}
// Draw the kit (once a game) or, for a new season, draw it again in place. Its frames join the shared props.
export function parkKit(scene, season) {
  const T = scene.textures, key = 'park_kit';
  if (!sheet) sheet = layout();
  if (T.exists(key)) { if (sheet.season === season) return; paint(sheet.ctx, season); refreshArt(T.get(key)); sheet.season = season; return; }
  const [c, ctx] = artCanvas(sheet.w, sheet.h); sheet.ctx = ctx; sheet.season = season; paint(ctx, season);
  const tex = addArt(T, key, c);
  for (const [id, f] of Object.entries(sheet.at)) {
    const m = f.m, step = m.hold || 1, n = m.frames || 1;
    tex.add(id, 0, f.x, f.y, m.w, m.h);
    const meta = { w: m.w, h: m.h, anchor: m.a };
    if (m.c[2]) meta.collide = { x: m.c[0], y: m.c[1], w: m.c[2], h: m.c[3] };
    if (n > 1 && id === f.name) meta.anim = Array.from({ length: n * step }, (_, i) => (Math.floor(i / step) ? `${f.name}_${Math.floor(i / step)}` : f.name));
    if (m.lit && id === f.name) meta.over = [{ x: 0, y: 0, frame: f.name + '_lit', kind: 'lit' }];
    (A.frames.props = A.frames.props || {})[id] = { key, frame: id, meta, placeholder: false };
  }
}
