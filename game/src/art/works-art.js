// Blueprint Works' own art, drawn in code at 2x: the Test Rig, the blueprint tables, the napkin board
// and the bits around them. Light comes from the upper left; buildings are seen from the front and a little from the
// right, so a front, a side and a roof all show. Each painter returns a Paint (art/paint.js); scenes/zone-works.js
// places them.
import { Paint, tone, textW, hash2 } from './paint.js';

/* ---------- the Test Rig: a wind tunnel for traffic. 336 x 184, its foot on the rig's front line ---------- */
// tube: the glass the packets run through, and the fan's hub, in world units from the picture's top left.
export const RIG_ART = { w: 336, h: 184, tube: { x0: 42, x1: 122, y0: 33, y1: 55 }, fan: { x: 146.5, y: 43 }, screen: [66, 66, 28, 9], lights: [[62, 80], [66, 80], [70, 80]] };
const drum = (ramp, lo = 0.2, hi = 0.8) => (v, x, y) => { const s = Math.sqrt(Math.max(0, 1 - v * v)); return tone(ramp, lo + (hi - lo) * Math.max(0, Math.min(1, 0.5 * s - v * 0.62 + 0.12)), x, y, 0.35); };
// The letters of its sign alone, laid over it after dark: they are what is lit, not the board behind them.
const SIGN = 'TEST RIG';
export function paintRigLetters() { const p = new Paint(336, 32); return p.text(SIGN, 160 - textW(SIGN, 3) / 2, 6, 'y3', 3), p; }
export function paintRig() {
  const p = new Paint(336, 184), cy = 86, steel = drum('s', 0.1, 0.98), blue = drum('u', 0.1, 0.9);
  // the slab, with a hazard edge
  p.rect(10, 168, 316, 14, (i, j, x) => (j < 1 ? 'c4' : j < 5 ? (i % 40 < 1 ? 'c1' : 'c3') : j < 6 ? 'c0' : j < 11 ? ((x + j) % 14 < 7 ? 'y2' : 'ink2') : 'c0'));
  p.face([326, 168], [8, -12], [0, 14], (u, v) => (v < 5 ? 'c2' : 'c0')); p.face([10, 168], [316, 0], [8, -12], (u, v) => (u % 40 < 1 || v < 1 ? 'c1' : hash2(u | 0, v | 0) % 23 ? 'c2' : 'c1'));
  // cradles under the tube
  for (const x of [58, 118, 206, 262]) { p.poly([[x, 166], [x + 6, 112], [x + 18, 112], [x + 24, 166]], (X, Y) => (X - x < 3 + (166 - Y) / 9 ? 's4' : 's1')); p.poly([[x + 7, 160], [x + 10, 124], [x + 14, 124], [x + 17, 160]], 'ink2'); p.rect(x + 7, 140, 10, 2, 's2'); p.rect(x - 2, 164, 28, 4, (i, j) => (j < 1 ? 's4' : 's1')); }
  // the tube's profile, left to right: a bell mouth, the glass, a widening throat, the fan drum
  const R = x => (x < 60 ? 32 + 18 * Math.pow((60 - x) / 40, 1.7) : x < 248 ? 32 : x < 276 ? 32 + (x - 248) * 0.5 : 46);
  for (let x = 20; x < 300; x++) {
    const r = R(x), glass = x > 84 && x < 244;
    for (let j = -Math.round(r); j <= Math.round(r); j++) {
      const v = j / r, y = cy + j; let c;
      if (glass) c = Math.abs(v) > 0.9 ? steel(v, x, y) : (x - 84) % 40 < 2 ? steel(v, x, y) : v < -0.52 && v > -0.68 ? 'u4' : v < -0.46 && v > -0.74 && x % 11 < 8 ? 'u3' : tone('u', 0.2 + 0.18 * (v + 1), x, y, 0.4);
      else if (x < 60) c = x < 24 ? 'y2' : blue(v, x, y);
      else if (x >= 276) c = (x - 276) % 12 < 1 ? 's0' : steel(v, x, y);
      else c = steel(v, x, y);
      p.px(x, y, c);
    }
  }
  // flanges with bolts
  for (const [x, w] of [[60, 5], [80, 5], [243, 5], [272, 5]]) { const r = Math.round(R(x + 2)) + 4; for (let j = -r; j <= r; j++) for (let i = 0; i < w; i++) p.px(x + i, cy + j, i < 1 ? 's5' : i > w - 2 ? 's0' : j % 9 === 0 ? 'y2' : steel(j / r, x + i, cy + j)); }
  // the mouth on the left, dark inside; the fan's end on the right, facing us
  p.disc(21, cy, 7, (x, y) => (x * x / 49 + y * y / 2500 > 0.72 ? (y < 0 ? 'y3' : 'y1') : x * x / 49 + y * y / 2500 > 0.6 ? 'y0' : tone('u', 0.02 + (x + 7) / 60, x + 9, y + 60, 0.3)), 50);
  p.disc(299, cy, 15, (x, y) => { const e = x * x / 225 + y * y / 2116; return e > 0.8 ? (y < 0 && x < 6 ? 's5' : 's2') : e > 0.7 ? 's0' : 'ink'; }, 46);
  // a gantry over the top with a sign, and a ladder up to it
  p.rect(70, 22, 6, 34, (i) => (i < 1 ? 's4' : 's1')); p.rect(252, 22, 6, 34, (i) => (i < 1 ? 's4' : 's1'));
  p.rect(62, 18, 204, 6, (i, j) => (j < 1 ? 's5' : j > 4 ? 's0' : i % 12 < 2 ? 's1' : 's3'));
  for (let x = 66; x < 262; x += 14) { p.line(x, 17, x, 8, 's2'); } p.rect(64, 7, 200, 2, (i, j) => (j < 1 ? 's5' : 's1')); p.rect(64, 12, 200, 1, 's2');
  const nm = SIGN, tw = textW(nm, 3); p.rect(160 - tw / 2 - 8, 1, tw + 16, 25, 'w1'); p.rect(160 - tw / 2 - 6, 3, tw + 12, 21, (i, j) => (i % 8 === 0 || j % 8 === 0 ? 'u2' : 'u1')); p.text(nm, 160 - tw / 2, 6, 'y3', 3, 'u0');
  for (let y = 26; y < 166; y += 7) p.rect(318, y, 9, 2, (i, j) => (j < 1 ? 's4' : 's1')); p.rect(316, 16, 2, 152, 's3'); p.rect(327, 16, 2, 152, 's1'); p.rect(262, 16, 67, 3, (i, j) => (j < 1 ? 's5' : 's1'));
  // pipes and a pressure tank at the left
  p.rect(30, 134, 22, 34, (i, j, x, y) => { const v = (i - 10.5) / 11; return j < 3 ? 's5' : j % 15 < 1 ? 'r0' : tone('r', 0.75 - v * 0.5, x, y, 0.3); }); p.line(40, 134, 40, 122, 's3', 3); p.line(40, 122, 66, 122, 's3', 3); p.disc(33, 128, 5, (x, y) => (x * x + y * y > 15 ? 's0' : 'white')); p.line(33, 128, 35, 125, 'r2');
  // the console, where you stand: a sloped desk with a screen, dials and a big red lever
  p.face([114, 146], [92, 0], [0, 24], (u, v) => (v < 2 ? 's4' : u < 2 ? 's3' : u > 89 ? 's0' : (u | 0) % 30 < 1 ? 's0' : 's1')); p.face([114, 146], [92, 0], [6, -20], (u, v) => (v > 19 ? 's5' : 's2'));
  p.rect(130, 131, 60, 22, 'ink2'); p.rect(132, 133, 56, 18, (i, j) => (j % 4 === 3 ? 't0' : i % 14 === 0 ? 't1' : 't0'));
  for (let i = 0; i < 52; i++) p.px(134 + i, Math.round(143 - 5 * Math.sin(i / 5) * Math.exp(-((i - 30) ** 2) / 300) - (i > 30 && i < 34 ? 3 : 0)), 't3');
  p.rect(124, 156, 5, 5, 'r3'); p.rect(132, 156, 5, 5, 'y2'); p.rect(140, 156, 5, 5, 'g3'); for (const x of [156, 168]) { p.disc(x, 159, 4, (a, b) => (a * a + b * b > 11 ? 's4' : 'white')); p.line(x, 159, x + 2, 157, 'r2'); }
  p.rect(195, 134, 3, 14, (i) => (i < 1 ? 's5' : 's2')); p.disc(196, 132, 4, (x, y) => (x + y < -2 ? 'r3' : 'r2'));
  p.outline(); return p;
}
// Two frames of the fan behind its guard: 26 x 84.
export function paintFan(f) {
  const p = new Paint(26, 84);
  for (let k = 0; k < 5; k++) { const a = (k / 5 + f * 0.1) * Math.PI * 2; for (let q = 6; q < 37; q++) for (let w = -4; w <= 4; w++) { const b = a + w * 0.028 + q * 0.008; p.px(13 + Math.cos(b) * q * 0.31, 42 + Math.sin(b) * q, w < -1 ? 's4' : w > 2 ? 's0' : 's2'); } }
  p.disc(13, 42, 3, (x, y) => (x + y < -3 ? 'y3' : 'y2'), 8); return p;
}

/* ---------- the garden: blueprint tables, lanterns, the napkin board, barrels of rolled plans ---------- */
// Each level's sheet carries its own drawing: a plain line, a rush with a queue, a locked room, a line that changes.
const SHEETS = {
  1: p => { for (const [x, c] of [[14, 'u4'], [30, 'y2'], [46, 'u4']]) p.rect(x, 24, 10, 8, (i, j) => (i < 1 || j < 1 || i > 8 || j > 6 ? c : null)); p.line(24, 28, 30, 28, 'u4'); p.line(40, 28, 46, 28, 'u4'); },
  2: p => { for (let k = 0; k < 6; k++) p.rect(12 + k * 4, 26 - (k % 3), 2, 2 + (k % 3), 'u4'); p.rect(38, 22, 11, 12, (i, j) => (i < 1 || j < 1 || i > 9 || j > 10 ? 'y2' : null)); p.line(50, 28, 58, 28, 'u4'); p.line(55, 25, 58, 28, 'u4'); p.line(55, 31, 58, 28, 'u4'); },
  3: p => { p.rect(26, 20, 20, 16, (i, j) => (i < 1 || j < 1 || i > 18 || j > 14 ? 'u4' : null)); p.disc(36, 25, 3, (x, y) => (x * x + y * y > 4 ? 'y2' : null)); p.rect(32, 27, 9, 6, 'y2'); p.px(36, 29, 'u0'); p.px(36, 30, 'u0'); p.line(12, 28, 25, 28, 'u4'); p.line(46, 28, 58, 28, 'u4'); },
  4: p => { p.line(12, 32, 28, 32, 'u4'); for (let k = 0; k < 12; k++) p.px(28 + k * 2, Math.round(32 - Math.sin(k / 11 * 1.57) * 10), 'y2'); p.line(52, 22, 60, 22, 'y2'); p.line(57, 19, 60, 22, 'y2'); p.line(57, 25, 60, 22, 'y2'); for (let x = 30; x < 60; x += 5) p.rect(x, 32, 3, 1, 'u3'); },
};
export function paintTable(n, open, stars) {
  const p = new Paint(76, 74);
  p.rect(6, 68, 66, 5, ['ink', 0.22]);
  for (const x of [9, 60]) { p.rect(x, 40, 5, 31, (i) => (i < 1 ? 'w3' : i > 3 ? 'w0' : 'w1')); } p.rect(12, 58, 50, 3, (i, j) => (j < 1 ? 'w3' : 'w1')); // trestle
  p.face([6, 44], [62, 0], [3, -30], (u, v) => (u < 2 || v < 2 || u > 60 || v > 28 ? 'w3' : (v | 0) % 7 < 1 ? 'w1' : 'w2')); p.rect(5, 44, 64, 5, (i, j) => (j < 1 ? 'w4' : j > 3 ? 'w0' : 'w2'));
  if (open) {
    p.face([10, 41], [55, 0], [2, -24], (u, v) => (u < 1 || v < 1 || u > 53 || v > 22 ? 'u3' : (u | 0) % 7 === 3 || (v | 0) % 6 === 2 ? 'u2' : 'u1')); SHEETS[n](p);
    p.line(58, 17, 50, 41, 'w4', 2); p.rect(46, 39, 14, 3, 'w4'); // a T-square across the sheet
    p.rect(12, 34, 4, 5, (i, j) => (j < 1 ? 'w1' : i < 1 ? 'white' : 'r2')); p.px(16, 36, 'r2');
    for (let k = 0; k < 3; k++) { const x = 24 + k * 11, c = k < stars ? 'y2' : 's1'; p.poly([[x + 4, 4], [x + 6, 8], [x + 9, 8], [x + 7, 11], [x + 8, 14], [x + 4, 12], [x + 1, 14], [x + 2, 11], [x, 8], [x + 3, 8]], c); if (k < stars) p.px(x + 3, 8, 'y3'); }
  } else {
    p.face([5, 46], [64, 0], [3, -33], (u, v, x, y) => tone('s', 0.62 - (u % 16) / 60 + (v < 4 ? -0.2 : 0), x, y, 0.4)); p.rect(4, 45, 67, 8, (i) => (i % 11 < 2 ? 's0' : i % 11 < 5 ? 's3' : 's2')); p.line(5, 38, 70, 36, 'w4'); p.disc(37, 38, 3, (x, y) => (x * x + y * y > 5 ? 'w4' : 'w2'));
  }
  p.rect(27, 50, 22, 12, (i, j) => (i < 1 || j < 1 ? 'y3' : i > 20 || j > 10 ? 'y0' : open ? 'y2' : 's2')); p.text(`L${n}`, 31, 51, 'ink', 2); // a brass plate
  p.outline(); return p;
}
export function paintLantern(on) {
  const p = new Paint(22, 60); p.rect(4, 55, 14, 4, (i, j) => (j < 1 ? 's3' : 's0')); p.rect(9, 20, 4, 36, (i) => (i < 1 ? 's3' : i > 2 ? 'ink2' : 's1')); p.rect(7, 44, 8, 2, 's1');
  p.poly([[11, 1], [19, 7], [3, 7]], 's1'); p.rect(3, 7, 16, 2, 's3'); p.rect(5, 9, 12, 11, (i, j) => (i < 1 || i > 10 || i === 5 ? 's0' : on ? (j < 4 ? 'y3' : j > 8 ? 'y1' : 'y2') : j < 4 ? 'u2' : 'u0')); p.rect(4, 20, 14, 2, 's1'); p.outline(); return p;
}
export function paintNapkin() {
  const p = new Paint(52, 82);
  p.line(26, 14, 26, 74, 'w0', 3); p.line(12, 44, 6, 79, 'w2', 3); p.line(38, 44, 43, 79, 'w1', 3);
  p.rect(2, 4, 48, 46, (i, j) => (i < 1 || j < 1 ? 'w4' : i > 45 || j > 43 ? 'w0' : i < 4 || j < 4 || i > 43 || j > 41 ? 'w2' : (hash2(i, j) % 9 ? 'g0' : 't0')));
  p.text('30K', 9, 10, 'white'); p.text('X', 35, 10, 'white', 2); p.text('1.4', 9, 23, 'white'); p.rect(8, 35, 34, 1, 'white'); p.text('?', 34, 23, 'y2', 2); p.rect(10, 38, 14, 1, 's3'); p.rect(10, 40, 22, 1, 's2');
  p.rect(0, 50, 52, 4, (i, j) => (j < 1 ? 'w4' : 'w2')); p.rect(8, 48, 7, 2, 'white'); p.rect(18, 48, 5, 2, 'y2'); p.rect(34, 46, 10, 4, (i, j) => (j < 1 ? 'c4' : 'r2'));
  p.outline(); return p;
}
// Today's commission, pinned to a tall easel by the hall door: the sheet, the day's stamp on it once it's earned, and a
// pin for each of the last seven days along the tray.
const PINS = ['s1', 'w3', 's4', 'y2'];
export function paintToday(stars, week) {
  const p = new Paint(68, 90);
  p.rect(6, 84, 56, 5, ['ink', 0.22]);
  p.line(34, 6, 34, 78, 'w0', 3); p.line(16, 48, 9, 86, 'w2', 4); p.line(52, 48, 58, 86, 'w1', 4); p.rect(13, 70, 42, 3, (i, j) => (j < 1 ? 'w3' : 'w1'));
  p.rect(4, 4, 60, 54, (i, j) => (i < 1 || j < 1 ? 'w4' : i > 58 || j > 52 ? 'w0' : i < 4 || j < 4 || i > 55 || j > 49 ? 'w2' : 'w1'));
  p.rect(9, 9, 50, 44, (i, j) => (i < 1 || j < 1 ? 'u4' : i > 48 || j > 42 ? 'u0' : i % 7 === 3 || j % 7 === 3 ? 'u2' : 'u1'));
  p.text('TODAY', 14, 13, 'white', 2);
  if (stars) { // the stamp, pressed on a little crooked
    const c = ['', 'w3', 's4', 'y2'][stars], hi = ['', 'w4', 's5', 'y3'][stars], lo = ['', 'w1', 's2', 'y0'][stars];
    p.disc(34, 38, 12, (x, y) => { const d = Math.hypot(x, y), a = Math.atan2(y, x); return d > 10.5 ? (Math.floor((a + 7) * 5) % 2 ? lo : c) : d > 8.5 ? (x + y < 0 ? hi : lo) : c; });
    p.line(29, 38, 32, 42, 'ink', 2); p.line(32, 42, 39, 34, 'ink', 2);
  } else { // three parts in a row, the last still to draw
    for (const [x, c] of [[13, 't2'], [27, 'y1']]) p.rect(x, 33, 11, 11, (i, j) => (i < 1 || j < 1 ? 'white' : j > 9 ? 'ink2' : c));
    p.rect(24, 38, 3, 1, 'u4'); p.rect(38, 38, 3, 1, 'u4'); p.rect(41, 33, 12, 11, (i, j) => ((i < 1 || j < 1 || i > 10 || j > 9) && (i + j) % 4 < 2 ? 'y3' : null));
  }
  for (const [x, y] of [[11, 10], [55, 10]]) p.rect(x, y, 3, 3, (i, j) => (i + j < 1 ? 'white' : 'r2'));
  p.rect(2, 58, 64, 8, (i, j) => (j < 1 ? 'w4' : j > 6 ? 'w0' : 'w2'));
  week.forEach((v, k) => p.rect(6 + k * 8, 60, 5, 4, (i, j) => (i < 1 && j < 1 ? 'white' : j > 2 ? 'ink2' : PINS[v])));
  p.rect(20, 1, 28, 3, (i, j) => (j < 1 ? 'y3' : j > 1 ? 'y0' : 'y2')); p.rect(33, 3, 2, 2, 's1'); // a brass picture light
  p.outline(); return p;
}
export function paintRolls() {
  const p = new Paint(38, 50);
  for (const [x, y, l, c] of [[6, 8, 26, 'u2'], [13, 1, 32, 'u1'], [21, 5, 28, 'c3'], [27, 12, 22, 'u2'], [17, 14, 20, 'c2']]) { p.rect(x, y, 6, l, (i) => (c[0] === 'c' ? (i < 1 ? 'c4' : i > 4 ? 'c1' : c) : i < 1 ? 'u4' : i > 4 ? 'u0' : c)); p.disc(x + 3, y, 2, (a, b) => (a || b ? 'white' : 'ink2'), 1); }
  p.rect(4, 24, 30, 24, (i, j, x, y) => (j < 2 ? 'w4' : j % 11 === 4 || j % 11 === 5 ? 's1' : i % 6 < 1 ? 'w0' : tone('w', 0.72 - i / 60, x, y, 0.2))); p.outline(); return p;
}

/* ---------- the walk in: what to ask before you draw, in brass and tile set into the paving ---------- */
// Five medallions from the way in to the hall door. World size 292 x 40; stops are x in art pixels from the hall's end.
export const INLAY = { w: 584, h: 80, y: 40, stops: [['PROOF', 'g', 88], ['RISK', 'r', 184], ['DATA', 't', 284], ['LOAD', 's', 380], ['WHO', 'u', 520]] };
export function paintInlay() {
  const p = new Paint(INLAY.w, INLAY.h), y = INLAY.y;
  p.rect(0, y - 3, 560, 7, (i, j) => (j < 1 || j > 5 ? 'w1' : j === 3 ? 'y2' : i % 24 < 2 ? 'w3' : 'y0'));
  for (let x = 20; x < 540; x += 40) { p.line(x + 5, y - 7, x, y, 'w4', 2); p.line(x + 5, y + 7, x, y, 'w4', 2); }
  for (const [name, r, x] of INLAY.stops) {
    p.disc(x, y, 34, (a, b) => {
      const d = Math.hypot(a, b); if (d > 32.5 || (d > 28.5 && d <= 30) || (d > 22.5 && d <= 24)) return 'w1';
      if (d > 30) return a + b < 0 ? 'y2' : 'y0';
      if (d > 24) return Math.floor(Math.atan2(b, a) / Math.PI * 12) & 1 ? 'c3' : 'c1';
      return tone(r, hash2((a + 60) >> 1, (b + 60) >> 1) % 6 ? 0.3 : 0.45, a + 40, b + 40, 0);
    });
    p.text(name, x - (name.length * 8 - 2) / 2, y - 5, 'c4', 2, 'ink');
  }
  return p;
}

/* ---------- planting and stones ---------- */
// A bed of mixed flowers with a stone edge, w x 26 art pixels. Taller plants stand at the back.
export function paintBed(w, seed = 1, winter = false) {
  const h = 34, p = new Paint(w, h), H = (a, b) => hash2(a + seed * 97, b + seed * 13);
  p.poly([[5, 14], [w - 5, 14], [w - 1, 20], [w - 2, 31], [2, 31], [1, 20]], (x, y) => (H(x >> 1, y) % 7 ? 'w0' : 'w1'));
  for (let x = 1, k = 0; x < w - 6; k++) { const l = 7 + H(k, 3) % 5; p.rect(x, 28 + (H(k, 5) % 2), Math.min(l, w - x - 1), 5, (i, j) => (j < 1 ? 'c4' : i > l - 2 || j > 3 ? 'c0' : H(k, 9) % 3 ? 'c2' : 'c1')); x += l; }
  for (let x = 9; x < w - 6; x += 9) p.leaves(x, 17 - H(x, 8) % 3, 7, 6, seed + x, 'g');
  const kinds = [['p1', 'k1', 15], ['r3', 'y2', 9], ['white', 'y2', 8], ['u3', 'u4', 13], ['y2', 'y3', 10], ['k0', 'k1', 9]];
  for (let row = 0; row < 3; row++) for (let x = 5 + row * 2; x < w - 5; x += 4) {
    const cl = kinds[H((x / 17) | 0, row) % kinds.length], t = Math.max(5, cl[2] - row * 3 + H(x, row) % 4), y = 20 + row * 4;
    p.line(x, y, x + (H(x, 1) % 3) - 1, y - t, H(x, 2) % 2 ? 'g2' : 'g1'); p.px(x + 1, y - (t >> 1), 'g3'); p.px(x - 1, y - (t >> 1) + 2, 'g2');
    if (!winter && H(x, row + 7) % 5) { const fx = x + (H(x, 1) % 3) - 1, fy = y - t; if (cl[2] > 12) { p.rect(fx, fy - 3, 2, 5, cl[0]); p.px(fx, fy - 3, cl[1]); } else { p.rect(fx - 1, fy - 1, 3, 3, cl[0]); p.px(fx, fy, cl[1]); } }
  }
  p.outline(); return p;
}
export function paintReeds(seed = 1) {
  const p = new Paint(44, 52), H = (a, b) => hash2(a + seed * 71, b);
  for (let k = 0; k < 17; k++) { const x = 6 + k * 2 + H(k, 1) % 3, t = 22 + H(k, 2) % 24, lean = (H(k, 3) % 9) - 4; p.line(x, 50, x + lean, 50 - t, k % 3 ? 'g2' : 'g1'); p.line(x + 1, 50, x + lean + 1, 52 - t, 'g3'); if (H(k, 4) % 3 === 0) p.rect(x + lean, 44 - t, 2, 7, (i) => (i ? 'w1' : 'w3')); }
  p.rect(5, 48, 34, 3, (i, j, x) => (H(x, j) % 3 ? 'g1' : null)); p.outline(); return p;
}
export function paintBoulders(seed = 1) {
  const p = new Paint(56, 34), rock = (cx, cy, rx, ry, k) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const wob = 1 - (hash2((x >> 2) + k, (y >> 2) + k) % 14) / 100; if (x * x / (rx * rx) + y * y / (ry * ry) > wob) continue; const t = 0.62 - x / rx * 0.24 - y / ry * 0.42; p.px(cx + x, cy + y, y > ry * 0.55 && hash2(x, y) % 3 === 0 ? 'g2' : tone('c', t, cx + x, cy + y, 0.4)); } };
  p.disc(28, 29, 24, ['ink', 0.2], 3); rock(20, 18, 16, 12, seed); rock(40, 23, 11, 8, seed + 5); if (seed % 2) rock(8, 26, 6, 5, seed + 9); p.outline(); return p;
}
// The compass in the garden: brass dividers twice a person's height, mid-stroke on the arc they have drawn in the lawn.
export function paintCompass() {
  const p = new Paint(96, 128), leg = (x0, y0, x1, y1, a, b, c) => { for (let q = 0; q <= 100; q++) { const f = q / 100, x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f, w = Math.round(5 - f * 3); for (let i = -w; i <= w; i++) p.px(x + i, y, i < -w * 0.3 ? a : i > w * 0.4 ? c : b); } };
  for (let y = -6; y <= 6; y++) for (let x = -36; x <= 36; x++) if (x * x / 1296 + y * y / 36 <= 1) p.px(50 + x, 120 + y, ['ink', 0.22]);
  leg(50, 24, 18, 116, 'y3', 'y2', 'y0'); leg(52, 24, 80, 100, 'y2', 'y1', 'y0');
  p.poly([[16, 114], [20, 114], [18, 122]], 's4'); p.poly([[76, 98], [84, 98], [82, 116], [80, 120], [78, 116]], (x, y) => (y > 113 ? 'ink2' : x < 80 ? 'r3' : 'r1')); // steel point, red pencil
  p.line(28, 74, 72, 74, 'y0', 2); p.line(28, 73, 72, 73, 'y3'); p.rect(48, 70, 7, 8, (i, j) => (i < 1 || j < 1 ? 'y3' : 'y1')); // the setting bar
  p.disc(51, 22, 10, (x, y) => (x * x + y * y > 78 ? 'y0' : x + y < -5 ? 'y3' : x + y > 6 ? 'y0' : 'y2')); p.disc(51, 22, 4, (x, y) => (x + y < 0 ? 'y0' : 'w1')); p.rect(48, 3, 7, 11, (i, j) => (i < 2 ? 'y3' : i > 4 ? 'y0' : j % 3 === 2 ? 'y0' : 'y2'));
  p.outline(); return p;
}
// The arc it drew: a ring of pale stone in the grass, seen flat. Art size 2rx x 2ry.
export function paintArc(rx, ry) {
  const p = new Paint(rx * 2 + 2, ry * 2 + 2);
  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const d = Math.sqrt(x * x / (rx * rx) + y * y / (ry * ry)), a = Math.atan2(y / ry, x / rx), n = Math.floor((a + Math.PI) / Math.PI * 46); if (d > 1 || d < 0.955) continue; if (hash2(n, 4) % 11 === 0) continue; const seam = ((a + Math.PI) / Math.PI * 46) % 1 < 0.1; p.px(rx + x, ry + y, seam ? 'c0' : d > 0.985 ? 'c1' : hash2(n, 2) % 3 ? 'c3' : 'c2'); }
  return p;
}
