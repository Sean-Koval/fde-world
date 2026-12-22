// Blueprint Works' own art, drawn in code at 2x: the Drafting Hall, the Test Rig, the blueprint tables, the napkin board
// and the bits around them. Light comes from the upper left; buildings are seen from the front and a little from the
// right, so a front, a side and a roof all show. Each painter returns a Paint (art/paint.js); scenes/zone-works.js
// places them at half size.
import { Paint, tone, textW, hash2 } from './paint.js';

const BRICK = ['w2', 'w2', 'w2', 'r1', 'w3', 'w2', 'w1'];
// Brick courses. u along, v down, in art pixels; k darkens a face that's out of the light.
const brick = (dark = 0) => (u, v) => {
  const c = Math.floor(v / 5), b = Math.floor((u + (c % 2 ? 5 : 0)) / 10), fu = (u + (c % 2 ? 5 : 0)) % 10, fv = v % 5;
  if (fv >= 4 || fu >= 9) return dark ? 'w0' : 'w1';
  const h = hash2(b + 7, c * 13) % 40, n = h < 2 ? 'w3' : h < 5 ? 'r1' : h < 7 ? 'w1' : 'w2';
  if (dark) return n === 'w3' ? 'w2' : n === 'w2' ? (fv < 1 ? 'w1' : 'w1') : 'r0';
  return fv < 1 && h > 18 ? 'w3' : n;
};
const stone = (dark = 0, bw = 18, bh = 9) => (u, v) => {
  const c = Math.floor(v / bh), o = c % 2 ? bw / 2 : 0, fu = (u + o) % bw, fv = v % bh, h = hash2(Math.floor((u + o) / bw), c) % 10;
  if (fv >= bh - 1 || fu >= bw - 1) return dark ? 'c0' : 'c1';
  if (fv < 1 || fu < 1) return dark ? 'c1' : 'c4';
  return dark ? (h < 5 ? 'c0' : 'c1') : h < 3 ? 'c2' : 'c3';
};
// Standing-seam slate: seams run up the slope.
const slate = t => (u, v, x, y) => (u % 9 < 1 ? 's0' : u % 9 < 2 ? 's4' : v % 12 < 1 ? 's1' : hash2(Math.floor(u / 9), Math.floor(v / 12)) % 5 ? 's2' : 's3');
const glassAt = (u, v, x, y, w, h) => { const d = (u / w + v / h); return d > 0.55 && d < 0.75 ? 'u4' : d > 0.8 && d < 0.88 ? 'u3' : tone('u', 0.32 + 0.3 * (1 - v / h), x, y, 0.35); };

/* ---------- the Drafting Hall: 288 x 240 (144 x 120 in the world) ---------- */
export const HALL_ART = { w: 292, h: 240,
  // lit at night, in world units from the building's top left: [x, y, w, h]
  windows: [[14, 70, 18, 32], [35, 70, 18, 32], [91, 70, 18, 32], [112, 70, 18, 32]], fan: [62, 79, 20, 8], gable: [0, 1, 2, 3].map(k => [11 + 30.5 * (k + 1), 14, 11, 32]), chimney: [7, 4] };
export function paintHall() {
  const p = new Paint(292, 240), X0 = 22, X1 = 266, YT = 104, YB = 235, E = [22, -40], TW = 61, RISE = 36;
  // the side, out of the light
  p.face([X1, YT], [E[0], E[1]], [0, YB - YT], (u, v) => (v > YB - YT - 16 ? stone(1)(u, v) : v < 7 ? 'c1' : brick(1)(u, v)));
  p.face([X1 + 6, YT + 24], [10, -18], [0, 50], (u, v) => (u < 2 || v < 2 || v > 47 ? 'w0' : v % 16 < 2 ? 's0' : 'u1'));
  // the roof, far tooth first: slates on the slope that faces the light, glass on the upright
  for (let k = 3; k >= 0; k--) {
    const x0 = X0 + TW * k, x1 = x0 + TW;
    p.face([x0, YT], [TW, -RISE], E, (u, v, x, y) => { const L = Math.hypot(TW, RISE); if (v > 40) return 's4'; if (u > L - 3) return 's5'; if (u > 14 && u < 44 && v > 9 && v < 35) { const a = (u - 14) % 10, b = (v - 9) % 13; return a < 1.2 || b < 1.2 ? 's0' : glassAt(u - 14, v - 9, x, y, 30, 26); } return slate(0.52)(v * 1, u, x, y); });
    p.face([x1, YT - RISE], E, [0, RISE], (u, v, x, y) => (v < 2 || v > RISE - 3 ? 's1' : u % 9 < 1.4 || Math.abs(v - RISE / 2) < 1 ? 's1' : tone('u', 0.42 + (u / 45) * 0.35, x, y, 0.3)));
    // the brick gable under each tooth
    p.poly([[x0, YT + 1], [x1, YT - RISE + 1], [x1, YT + 1]], (x, y) => { const t = (x - x0) / TW, top = YT - RISE * t; return y - top < 3 ? 'c3' : y - top < 4 ? 'c0' : brick()(x, y); });
    p.disc(x1 - 13, YT - 11, 5, (x, y) => (x * x + y * y > 17 ? 'c3' : 'u1')); p.px(x1 - 15, YT - 13, 'u4'); p.px(x1 - 14, YT - 13, 'u4');
  }
  // the front
  p.rect(X0, YT, X1 - X0, YB - YT, (i, j, x, y) => (j > 114 ? stone()(x, j - 114) : brick()(x, y)));
  p.rect(X0 - 2, YT - 1, X1 - X0 + 2, 8, (i, j) => (j < 2 ? 'c4' : j < 5 ? (i % 12 < 1 ? 'c1' : 'c3') : j < 6 ? 'c1' : 'w0'));
  p.rect(X0, YT + 7, X1 - X0, 3, ['ink', 0.25]);
  for (const x of [X0, 100, 182, X1 - 9]) { p.rect(x, YT + 7, 9, 108, (i, j) => (i < 1 ? 'c4' : i > 7 ? 'c0' : j % 12 < 1 ? 'c1' : 'c2')); p.rect(x - 1, YT + 110, 11, 6, (i, j) => (j < 1 ? 'c4' : 'c2')); p.rect(x + 9, YT + 10, 2, 104, ['ink', 0.2]); }
  // studio windows: arched, with a drafting desk and its lamp behind the glass
  for (const [wx, wy] of HALL_ART.windows) {
    const x = wx * 2, y = wy * 2, w = 36, h = 64;
    const arch = (i, j, g) => { const cx = w / 2 - 0.5, r = w / 2 + g; const dx = i - cx; return j >= r ? (i >= -g && i < w + g) : dx * dx + (j - r + g) * (j - r + g) <= r * r; };
    for (let j = -4; j < h + 5; j++) for (let i = -4; i < w + 4; i++) {
      if (!arch(i, j, 4) && j < h) continue;
      if (j >= h) { p.px(x + i, y + j, j < h + 1 ? 'c4' : j > h + 3 ? 'c0' : 'c3'); continue; }
      if (!arch(i, j, 0) || j < 0) { p.px(x + i, y + j, (i + j) % 7 === 0 ? 'c1' : i < w / 2 ? 'c4' : 'c2'); continue; }
      const mull = i === 11 || i === 12 || i === 23 || i === 24 || (j % 16 < 2 && j > 14);
      p.px(x + i, y + j, mull ? 's0' : !arch(i, j, -2) ? 's1' : glassAt(i, j, x + i, y + j, w, h));
    }
    p.face([x + 5, y + h - 12], [24, -8], [0, 4], (u, v) => (v < 1 ? 'w4' : 'w1')); p.line(x + 10, y + h - 10, x + 7, y + h - 1, 'w1', 2); p.line(x + 24, y + h - 14, x + 28, y + h - 1, 'w1', 2);
    p.line(x + 27, y + h - 20, x + 24, y + h - 32, 's0'); p.line(x + 24, y + h - 32, x + 16, y + h - 34, 's0'); p.poly([[x + 12, y + h - 30], [x + 15, y + h - 35], [x + 19, y + h - 34], [x + 19, y + h - 29]], 'y2');
  }
  // window boxes
  for (const [wx, wy] of HALL_ART.windows) { const x = wx * 2, y = (wy + 32) * 2 + 4; p.rect(x + 1, y, 34, 7, (i, j) => (j < 1 ? 'w4' : i % 9 < 1 ? 'w1' : 'w3')); p.leaves(x + 9, y - 2, 8, 4, x, 'g', 'k0'); p.leaves(x + 25, y - 2, 9, 4, x + 3, 'g', 'y2'); }
  // the porch: steps, a stone arch, blue double doors under a fanlight, a lamp each side
  p.rect(112, 230, 64, 9, (i, j) => (j < 1 ? 'c4' : j < 4 ? 'c3' : j === 4 ? 'c0' : j === 5 ? 'c4' : 'c2'));
  p.rect(116, 156, 56, 75, (i, j) => (i < 1 ? 'c4' : i > 53 ? 'c0' : j % 11 < 1 ? 'c1' : i < 6 || i > 49 ? 'c3' : 'c2'));
  p.disc(144, 176, 23, (x, y) => (y > 0 ? null : x * x + y * y > 400 ? 'c4' : (Math.abs(x) < 1 || Math.abs(Math.abs(x) - Math.abs(y) * 0.9) < 1.1 || y > -2) ? 's0' : tone('u', 0.6 + y / 60, x + 40, y + 40, 0.3)));
  p.rect(123, 177, 42, 53, (i, j) => { const l = i < 21 ? i : i - 21; if (i === 20 || i === 21) return 'u0'; if (l < 1 || j < 2) return 'u0'; const m = (l > 3 && l < 17) && ((j > 6 && j < 24) || (j > 29 && j < 48)); if (m) return j < 24 ? (l === 4 || j === 7 || l === 10 || j === 15 ? 'u0' : (l + j) % 9 < 3 ? 'u4' : 'u3') : (l === 4 || j === 30 ? 'u0' : l === 16 || j === 47 ? 'u3' : 'u1'); return l < 2 ? 'u3' : 'u2'; });
  p.rect(139, 203, 3, 6, 'y2'); p.rect(146, 203, 3, 6, 'y2'); p.px(139, 203, 'y3'); p.px(146, 203, 'y3');
  for (const x of [106, 176]) { p.rect(x + 1, 178, 6, 2, 's1'); p.rect(x, 180, 8, 12, (i, j) => (i < 1 || i > 6 || j < 1 || j > 10 ? 's0' : j < 6 ? 'y3' : 'y2')); p.rect(x + 2, 176, 4, 2, 's0'); }
  // the name, on a drawn blueprint: grid, border, a dimension line under it
  const name = 'DRAFTING HALL', tw = textW(name), bx = 144 - 64, by = 114;
  p.rect(bx - 2, by - 2, 132, 30, 'w1'); p.rect(bx - 2, by - 2, 132, 1, 'w4'); p.rect(bx, by, 128, 26, (i, j) => (i % 8 === 0 || j % 8 === 0 ? 'u2' : 'u1')); p.frame(bx + 2, by + 2, 124, 22, 'u3');
  p.text(name, 144 - tw / 2, by + 6, 'white', 2, 'u0'); p.line(144 - tw / 2, by + 20, 144 + tw / 2 - 1, by + 20, 'u4'); for (const s of [-1, 1]) p.line(144 + s * tw / 2 - (s > 0), by + 18, 144 + s * tw / 2 - (s > 0), by + 22, 'u4');
  // the chimney breast on the left, with a trellis of roses at its foot
  p.rect(5, 18, 17, 217, (i, j, x, y) => (j > 201 ? stone()(x, j - 201) : j < 5 ? (j < 1 ? 'c4' : 'c2') : i < 1 ? 'w3' : i > 14 ? 'w1' : brick()(x + 3, y))); p.rect(3, 16, 21, 5, (i, j) => (j < 1 ? 'c4' : j > 3 ? 'c0' : 'c2')); p.rect(8, 8, 4, 8, (i) => (i < 1 ? 'r3' : i > 2 ? 'r1' : 'r2')); p.rect(15, 10, 4, 6, (i) => (i < 1 ? 'r3' : i > 2 ? 'r1' : 'r2'));
  p.leaves(12, 214, 12, 22, 5, 'g', 'k1'); p.leaves(15, 180, 8, 20, 8, 'g', 'k0'); p.leaves(8, 152, 5, 13, 9, 'g');
  // ivy down the far corner, a drainpipe, vents on the roof
  p.leaves(258, 128, 10, 20, 11); p.leaves(262, 160, 6, 16, 12); p.leaves(248, 114, 14, 7, 13);
  p.rect(X1 - 13, YT + 8, 3, 122, (i, j) => (j % 40 < 2 ? 's0' : i < 1 ? 's3' : 's1'));
  p.outline(); p.rect(0, 239, 288, 1, null);
  return p;
}

/* ---------- the Test Rig: a wind tunnel for traffic. 336 x 184, its foot on the rig's front line ---------- */
// tube: the glass the packets run through, and the fan's hub, in world units from the picture's top left.
export const RIG_ART = { w: 336, h: 184, tube: { x0: 42, x1: 122, y0: 33, y1: 55 }, fan: { x: 146.5, y: 43 }, screen: [66, 66, 28, 9], lights: [[62, 80], [66, 80], [70, 80]] };
const drum = (ramp, lo = 0.2, hi = 0.8) => (v, x, y) => { const s = Math.sqrt(Math.max(0, 1 - v * v)); return tone(ramp, lo + (hi - lo) * Math.max(0, Math.min(1, 0.5 * s - v * 0.62 + 0.12)), x, y, 0.35); };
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
  const nm = 'TEST RIG', tw = textW(nm, 3); p.rect(160 - tw / 2 - 8, 1, tw + 16, 25, 'w1'); p.rect(160 - tw / 2 - 6, 3, tw + 12, 21, (i, j) => (i % 8 === 0 || j % 8 === 0 ? 'u2' : 'u1')); p.text(nm, 160 - tw / 2, 6, 'y3', 3, 'u0');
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
