// The Spire itself and the things that stand on its hill, at twice the map's density. See art-spire.js for the brush.
import { hash2 as hash, shade } from '../world/util.js';
import { textWidth } from '../world/pixelfont.js';
import { tex, noise, boulder, shrub, flower, INK } from './art-spire.js';
const hash2 = (x, y) => hash(x, y) >>> 1;                // 31 bits, so shifting it never goes negative

// ------------------------------------------------------------------ the tower
// An octagon seen from the front: a lit left plane, the front, a shaded right plane, all the way up. Five stages, one
// per wing, each ending in a balcony; a hall round its foot with a porch and steps; buttresses with pinnacles; at the
// top a gold crown round an open lantern, and a steep roof with the beacon on its tip.
export const TW = 304, TH = 476, CX = 152;
const LIFT = 0.24;                                         // how far the side planes' far edges sit above the front
// [half width, foot y, head y, band colour]. Wings: the old tower, Scoping, Design, Cloud, Summit.
export const STAGES = [[59, 336, 254, '#c9a05a'], [50, 254, 196, '#3fae9c'], [43, 196, 146, '#5d93d2'], [36, 146, 103, '#b6d4f0'], [27, 103, 64, '#f2c14e']];
const FRONT = 0.48;
// Twelve windows on the front plane, two a row; the same on each side plane (narrower): art px from the picture's corner.
const ROWS = [[298, 15, 27], [264, 15, 27], [212, 13, 25], [159, 12, 22], [113, 9, 19], [73, 8, 18]];   // [top, half gap to its centre, h]
export function towerWindows() {
  const out = [];
  ROWS.forEach(([y, g, h], row) => {
    const w = [13, 13, 12, 10, 8, 6][row], hw = STAGES[[0, 0, 1, 2, 3, 4][row]][0], sx = hw * (FRONT + 1) / 2, sw = [8, 8, 7, 6, 4, 4][row], up = Math.round(hw * LIFT * 0.55);
    for (const s of [-1, 1]) out.push({ x: CX + s * g - w / 2, y, w, h, side: { x: Math.round(CX + s * sx - sw / 2), y: y - up, w: sw, h: h - 1 } });
  });
  return out;
}
// Sixty little lanterns, one a floor: a wing's twelve hang in a row under the balcony at its head (the summit's under the
// eaves), left to right as you climb. Painted dark here; zone-spire-out.js drawHeight lights the ones you have cleared.
const RINGS = [1, 2, 3, 4].map(i => ({ hw: STAGES[i][0] + 10, y: STAGES[i][1] + 8, band: { hw: STAGES[i][0], y: STAGES[i][1] + 17, h: 4 } })).concat({ hw: 41, y: 71, band: { hw: 41, y: 67, h: 3 } });
export function floorLamps() {
  return RINGS.flatMap((r, w) => Array.from({ length: 12 }, (_, i) => { const x = -r.hw + 3 + i * (r.hw * 2 - 6) / 11; return { n: w * 12 + i + 1, x: Math.round(CX + x) - 1, y: Math.round(r.y + ringY(r.hw, x)), w: 3, h: 4 }; }));
}
// The coloured band under each balcony, in the pieces that show between the windows: it lights once the wing is cleared.
export function wingBands() {
  const wins = towerWindows().flatMap(w => [w, w.side]);
  return RINGS.map(({ band: { hw, y, h } }) => {
    const f = Math.round(hw * FRONT), at = x => y + ringY(hw, x), quads = [];
    for (const [x0, x1, plane] of [[-hw, -f, 0], [-f, f, 1], [f, hw, 2]]) for (let x = x0, from = null; x <= x1; x++) {
      const free = x < x1 && !wins.some(w => CX + x >= w.x - 3 && CX + x < w.x + w.w + 3 && at(x) + h > w.y - 3 && at(x) < w.y + w.h + 4);
      if (free && from == null) from = x;
      if (!free && from != null) { quads.push({ plane, q: [[CX + from, at(from)], [CX + x, at(x)], [CX + x, at(x) + h], [CX + from, at(from) + h]] }); from = null; }
    }
    return quads;
  });
}
// Where the pennant flies for a height of n floors: a wing is a stage, so its mast climbs the tower's east edge.
export function pennantAt(n) {
  const w = Math.max(0, Math.min(4, Math.ceil(n / 12) - 1)), [hw, y0, y1] = STAGES[w], k = Math.max(0, Math.min(1, (n - w * 12) / 12)), lo = Math.min(y0, 322) - 16, hi = y1 + 26;
  return { x: CX + hw - 1, y: Math.round(lo + (Math.min(hi, lo) - lo) * k - hw * LIFT) };
}
// The pennant with its number, and the brass height board by the door (its pips are lit by drawHeight).
export const pennantTex = (z, n) => tex(z, `spire_pennant_${n}`, 40, 24, b => {
  b.r(INK, 0, 0, 40, 4); b.r('#c07f34', 0, 1, 39, 2); b.r('#fbe9a6', 0, 1, 39, 1); b.r(INK, 6, 4, 26, 18); b.r('#b2463f', 7, 4, 24, 17); b.r('#dc6b4e', 7, 4, 24, 2); b.r('#7f2e38', 7, 19, 24, 2); b.r('#f2c14e', 7, 17, 24, 1);
  const s = String(n); b.text(s, Math.round(19 - textWidth(s)), 6, '#fff6c4', 2);
});
export const BOARD = { w: 48, h: 66, pip: (n) => { const i = (n - 1) % 12, w = Math.floor((n - 1) / 12); return { x: 7 + i * 3, y: 41 - w * 5, w: 2, h: 3 }; } };
export const boardTex = z => tex(z, 'spire_height_board', BOARD.w, BOARD.h, b => {
  for (const x of [9, 35]) { b.r(INK, x - 1, 46, 6, 20); b.r('#8a5a34', x, 46, 4, 18); b.r('#b37548', x, 46, 1, 18); }
  b.r(INK, 0, 2, 48, 48); b.r('#c07f34', 1, 3, 46, 46); b.r('#fbe9a6', 1, 3, 46, 1); b.r('#f2c14e', 1, 3, 1, 46); b.r('#f2c14e', 2, 4, 44, 1); b.r('#8a5a34', 1, 48, 46, 1); b.r('#23243a', 3, 5, 42, 42);
  for (let n = 1; n <= 60; n++) { const p = BOARD.pip(n); b.r('#454a6a', p.x, p.y, p.w, p.h); }
  for (const [x, y] of [[2, 4], [44, 4], [2, 46], [44, 46]]) b.r('#fff6c4', x, y, 1, 1);
});
const PLANES = [['#cfcade', '#bdb7cf', '#aaa4bf'], ['#aaa5be', '#9a94b0', '#8983a0'], ['#716a8b', '#645d7e', '#565070']];
const JOINT = ['#948eac', '#767090', '#474161'];
const SLATE = [['#9a88dc', '#8573c8', '#6c5bb0'], ['#6f5fb0', '#61519f', '#52448a'], ['#463a74', '#3b3163', '#2f2752']];

// a plane of dressed stone: courses 9 px high that run up and away from the front, offset joints, a few worn blocks
function stone(p, slopeAt, seed) {
  const [L, M, K] = PLANES[p];
  return (x, y, a, bb) => {
    const yy = y + slopeAt(x), c = Math.floor(yy / 9), f = yy - c * 9, off = (c & 1) * 8 + hash2(c, seed) % 4, u = Math.floor((x + off) / 16), fx = (x + off) - u * 16;
    if (f < 1) return JOINT[p]; if (fx < 1) return JOINT[p];
    const h = hash2(u + seed * 7, c), n = noise(x / 26 + seed, y / 60);
    let k = h % 9 === 0 ? 0 : h % 7 === 0 ? 2 : 1; if (n > 0.68) k = Math.max(0, k - 1); if (n < 0.28) k = Math.min(2, k + 1);
    if (f < 2 && k > 0) k--; if (f > 7.6) k = 2;
    if (p === 0 && x - a < 2) k = 0; if (p === 2 && bb - x < 4) k = 2;
    return [L, M, K][k];
  };
}
function octagon(b, hw, y0, y1, seed, hwTop = hw) {        // y0 foot, y1 head (front plane)
  const f0 = hw * FRONT, f1 = hwTop * FRONT, l0 = hw * LIFT, l1 = hwTop * LIFT;
  b.poly(stone(0, x => (CX - f0 - x) * LIFT / (1 - FRONT) * 0.9, seed), [[CX - hw, y0 - l0], [CX - f0, y0], [CX - f1, y1], [CX - hwTop, y1 - l1]]);
  b.poly(stone(2, x => (x - CX - f0) * LIFT / (1 - FRONT) * 0.9, seed + 2), [[CX + f0, y0], [CX + hw, y0 - l0], [CX + hwTop, y1 - l1], [CX + f1, y1]]);
  b.poly(stone(1, () => 0, seed + 1), [[CX - f0, y0], [CX + f0, y0], [CX + f1, y1], [CX - f1, y1]]);
  b.line('#d8d3e6', CX - f0, y0, CX - f1, y1); b.line('#5b5576', CX + f0 - 1, y0, CX + f1 - 1, y1);     // the two front corners
}
function ringBand(b, hw, y, h, cols) {                      // a band that follows the three planes
  const f = Math.round(hw * FRONT), l = hw * LIFT;
  b.poly(cols[0], [[CX - hw, y - l], [CX - f, y], [CX - f, y + h], [CX - hw, y + h - l]]);
  b.poly(cols[1], [[CX - f, y], [CX + f, y], [CX + f, y + h], [CX - f, y + h]]);
  b.poly(cols[2], [[CX + f, y], [CX + hw, y - l], [CX + hw, y + h - l], [CX + f, y + h]]);
}
function ringY(hw, x) { const f = hw * FRONT, d = Math.max(0, Math.abs(x) - f) / (hw - f); return -d * hw * LIFT; }
function balcony(b, hw, y, band) {
  const o = hw + 11, winterless = 0;
  // its shade on the wall below, the corbels that carry it
  ringBand(b, hw, y + 6, 9, ['rgba(40,32,66,0.42)', 'rgba(40,32,66,0.48)', 'rgba(24,18,44,0.45)']);
  ringBand(b, hw, y + 17, 4, [shade(band, 0.22), band, shade(band, -0.4)]);
  for (let x = -hw + 4; x <= hw - 4; x += 9) { const yy = y + ringY(hw, x) + 6; b.r(INK, CX + x - 2, yy, 5, 8); b.r(x < -hw * FRONT ? '#cfcade' : x < hw * FRONT ? '#aaa5be' : '#645d7e', CX + x - 1, yy, 3, 6); }
  // the slab
  ringBand(b, o + 1, y - 1, 9, [INK, INK, INK]);
  ringBand(b, o, y, 6, ['#e6e2f0', '#c4bfd6', '#7d769a']); ringBand(b, o, y, 2, ['#fbf7ef', '#e2ddec', '#938cae']);
  // balusters and a gold rail
  for (let x = -o + 2; x <= o - 2; x += 5) { const yy = y + ringY(o, x); b.r(INK, CX + x - 1, yy - 11, 3, 11); b.r(x < -o * FRONT ? '#f1edf7' : x < o * FRONT ? '#cbc6da' : '#857ea2', CX + x, yy - 11, 1, 11); }
  ringBand(b, o + 1, y - 14, 5, [INK, INK, INK]); ringBand(b, o, y - 13, 3, ['#fbe9a6', '#e8b84a', '#9a6a34']);
  return winterless;
}
// an arched window in its stone frame; the light goes on top (zone-spire-out.js drawWindows)
function windowAt(b, x, y, w, h, p) {
  b.r(INK, x - 2, y, w + 4, h + 3); b.r(INK, x - 1, y - 2, w + 2, 2); b.r(INK, x + 1, y - 3, w - 2, 1);
  b.r(['#ece8f4', '#d0cbe0', '#8a84a4'][p], x - 1, y, w + 2, h + 1); b.r(['#ece8f4', '#d0cbe0', '#8a84a4'][p], x, y - 1, w, 1);
  b.r('#23263f', x, y + 1, w, h - 1); b.r('#23263f', x + 1, y, w - 2, 1); b.r('#343a62', x, y + 1, Math.ceil(w / 2), Math.round(h * 0.4)); b.r('#4a5284', x + 1, y + 2, 2, 4);
  b.r(INK, x + Math.floor(w / 2), y, 1, h); b.r(INK, x, y + Math.round(h * 0.55), w, 1);
  b.r(['#fbf7ef', '#e2ddec', '#938cae'][p], x - 3, y + h + 1, w + 6, 2); b.r(INK, x - 3, y + h + 3, w + 6, 1);
}
function slates(p, y0, slopeAt) { const [L, M, K] = SLATE[p]; return (x, y) => { const yy = y + slopeAt(x), c = Math.floor((yy - y0) / 5), f = (yy - y0) - c * 5, u = Math.floor((x + (c & 1) * 4) / 8), h = hash2(u, c + p * 50); if (f >= 4) return K; if ((x + (c & 1) * 4) % 8 === 0) return K; return h % 6 === 0 ? L : f < 1 ? L : M; }; }

export function paintTower(b, season) {
  const winter = season === 'winter', SNOW = '#f4f6fa', cx = CX;
  // ---- the shaft, stage by stage from the top down so each balcony overlaps the stage above
  // the lantern under the crown: open arches with light inside
  for (let i = 4; i >= 0; i--) {
    const [hw, y0, y1, band] = STAGES[i];
    b.poly(INK, [[cx - hw - 2, y0 - hw * LIFT], [cx - hw * FRONT, y0 + 2], [cx + hw * FRONT, y0 + 2], [cx + hw + 2, y0 - hw * LIFT], [cx + hw + 1, y1 - hw * LIFT - 2], [cx - hw - 1, y1 - hw * LIFT - 2]]);
    octagon(b, hw, y0, y1 - 2, i * 5 + 1, hw - 1);
    // pilasters on the front corners
    for (const s of [-1, 1]) { const x = cx + s * hw * FRONT; b.r(INK, x - 4, y1, 8, y0 - y1); b.r('#ded9ea', x - 3, y1, 2, y0 - y1); b.r(s < 0 ? '#bdb7cf' : '#9a94b0', x - 1, y1, 3, y0 - y1); b.r('#6b6486', x + 2, y1, 1, y0 - y1); for (let y = y1 + 8; y < y0; y += 12) b.r('#8983a0', x - 3, y, 6, 1); }
    if (i < 4) continue;
  }
  const wins = towerWindows();
  // ---- the roof: three slate planes to a gold tip, dormers, ribs
  const eave = 40, ey = 66, tip = 12;
  b.poly(INK, [[cx - eave - 3, ey - eave * LIFT], [cx - eave * FRONT, ey + 4], [cx + eave * FRONT, ey + 4], [cx + eave + 3, ey - eave * LIFT], [cx + 2, tip - 4], [cx - 2, tip - 4]]);
  b.poly(slates(0, 0, x => (cx - eave * FRONT - x) * 0.4), [[cx - eave - 1, ey - eave * LIFT], [cx - eave * FRONT, ey + 2], [cx - 1, tip], [cx - 2, tip]]);
  b.poly(slates(2, 0, x => (x - cx - eave * FRONT) * 0.4), [[cx + eave * FRONT, ey + 2], [cx + eave + 1, ey - eave * LIFT], [cx + 2, tip], [cx + 1, tip]]);
  b.poly(slates(1, 0, () => 0), [[cx - eave * FRONT, ey + 2], [cx + eave * FRONT, ey + 2], [cx + 1, tip], [cx - 1, tip]]);
  b.line('#b9a9f0', cx - eave * FRONT, ey, cx - 1, tip); b.line('#352b5c', cx + eave * FRONT, ey, cx + 1, tip);
  ringBand(b, eave + 1, ey + 1, 3, ['#fbe9a6', '#e8b84a', '#9a6a34']);
  if (winter) { b.poly((x, y) => (hash2(x >> 1, y >> 1) % 5 ? SNOW : null), [[cx - eave - 1, ey - eave * LIFT], [cx - eave * FRONT, ey + 1], [cx - 6, tip + 20], [cx - 9, tip + 20]]); b.poly((x, y) => (hash2(x >> 1, y >> 1) % 3 ? '#e2e8f2' : null), [[cx - 14, ey], [cx + 12, ey], [cx + 5, tip + 26], [cx - 5, tip + 26]]); }
  b.r(INK, cx - 7, 40, 14, 17); b.poly(INK, [[cx - 9, 41], [cx + 9, 41], [cx, 31]]); b.r('#cfcade', cx - 5, 42, 10, 14); b.poly('#8573c8', [[cx - 7, 41], [cx + 7, 41], [cx, 33]]); b.r('#23263f', cx - 3, 44, 6, 10); b.r('#f2c14e', cx - 2, 46, 4, 8);
  // the finial: a gold mast, a ring and the beacon's lamp
  b.r(INK, cx - 2, 0, 4, 14); b.r('#f2c14e', cx - 1, 1, 2, 13); b.ell(INK, cx, 8, 7, 5); b.ell('#e89a3c', cx, 8, 6, 4); b.ell('#fbe9a6', cx, 7, 4, 3); b.r('#ffffff', cx - 2, 5, 2, 2);
  // ---- balconies, top down; the crown stands on the last one
  for (let i = 4; i >= 1; i--) balcony(b, STAGES[i][0], STAGES[i][1], STAGES[i - 1][3]);
  { // the crown: gold tines round the top balcony
    const o = STAGES[4][0] + 11, y = STAGES[4][1] - 14;
    for (const x of [-o + 1, -o * FRONT, 0, o * FRONT, o - 1]) { const X = Math.round(cx + x), Y = Math.round(y + ringY(o, x)); b.r(INK, X - 3, Y - 13, 6, 16); b.poly(INK, [[X - 4, Y - 12], [X + 4, Y - 12], [X, Y - 24]]); b.r(x > 5 ? '#c07f34' : '#f2c14e', X - 2, Y - 12, 4, 14); b.poly(x > 5 ? '#d99a40' : '#fbe9a6', [[X - 3, Y - 12], [X + 3, Y - 12], [X, Y - 21]]); b.r('#fff6c4', X - 1, Y - 14, 1, 8); b.r('#b2463f', X - 1, Y - 5, 2, 3); }
  }
  wins.forEach((w, i) => { windowAt(b, Math.round(w.x), w.y, w.w, w.h, 1); windowAt(b, w.side.x, w.side.y, w.side.w, w.side.h, i % 2 ? 2 : 0); });
  for (const l of floorLamps()) { b.r(INK, l.x - 1, l.y - 1, l.w + 2, l.h + 2); b.r('#4a4d6b', l.x, l.y, l.w, l.h); b.r('#767ba0', l.x, l.y + 1, 1, 1); }
  if (winter) for (let i = 1; i < 5; i++) ringBand(b, STAGES[i][0] + 11, STAGES[i][1] - 15, 2, [SNOW, SNOW, '#c9d2df']);

  // ---- the hall round its foot
  const H = 116, hf = 64, wallFoot = 456, wallHead = 384, up = 26;     // half width, front half, front foot, front head, side rise
  const side = (y, s) => [[cx + s * hf, y], [cx + s * H, y - up]];
  // its roof: slate, from the eaves up to the tower
  const rh = 334, rw = 60;
  b.poly(INK, [[cx - H - 9, wallHead - up + 2], [cx - hf - 2, wallHead + 5], [cx + hf + 2, wallHead + 5], [cx + H + 9, wallHead - up + 2], [cx + rw + 2, rh - 16], [cx + rw * FRONT, rh - 2], [cx - rw * FRONT, rh - 2], [cx - rw - 2, rh - 16]]);
  b.poly(slates(0, 0, x => (cx - hf - x) * 0.45), [[cx - H - 7, wallHead - up + 1], [cx - hf - 1, wallHead + 3], [cx - rw * FRONT, rh], [cx - rw, rh - 14]]);
  b.poly(slates(2, 0, x => (x - cx - hf) * 0.45), [[cx + hf + 1, wallHead + 3], [cx + H + 7, wallHead - up + 1], [cx + rw, rh - 14], [cx + rw * FRONT, rh]]);
  b.poly(slates(1, 0, () => 0), [[cx - hf - 1, wallHead + 3], [cx + hf + 1, wallHead + 3], [cx + rw * FRONT, rh], [cx - rw * FRONT, rh]]);
  b.line('#b9a9f0', cx - hf, wallHead + 2, cx - rw * FRONT, rh, 2); b.line('#352b5c', cx + hf, wallHead + 2, cx + rw * FRONT, rh, 2);
  if (winter) { b.poly((x, y) => (noise(x / 9, y / 6) > 0.3 ? SNOW : null), [[cx - H - 7, wallHead - up + 1], [cx - hf - 1, wallHead + 2], [cx - rw * FRONT, rh], [cx - rw, rh - 14]]); b.poly((x, y) => (noise(x / 9, y / 6) > 0.36 ? '#e6ecf4' : null), [[cx - hf, wallHead + 2], [cx + hf, wallHead + 2], [cx + rw * FRONT, rh], [cx - rw * FRONT, rh]]); }
  // its walls
  b.poly(INK, [[cx - H - 2, wallHead - up + 4], [cx - H - 2, wallFoot - up + 3], [cx - hf, wallFoot + 4], [cx + hf, wallFoot + 4], [cx + H + 2, wallFoot - up + 3], [cx + H + 2, wallHead - up + 4], [cx + hf, wallHead + 4], [cx - hf, wallHead + 4]]);
  const rise = up / (H - hf);
  b.poly(stone(0, x => (cx - hf - x) * rise, 31), [side(wallFoot, -1)[1], side(wallFoot, -1)[0], [cx - hf, wallHead + 5], [cx - H, wallHead - up + 5]]);
  b.poly(stone(2, x => (x - cx - hf) * rise, 33), [side(wallFoot, 1)[0], side(wallFoot, 1)[1], [cx + H, wallHead - up + 5], [cx + hf, wallHead + 5]]);
  b.poly(stone(1, () => 0, 32), [[cx - hf, wallFoot], [cx + hf, wallFoot], [cx + hf, wallHead + 5], [cx - hf, wallHead + 5]]);
  // eaves shade, gutter, plinth
  for (const [s, c0, c1] of [[-1, 'rgba(40,32,66,0.38)', '#e6e2f0'], [1, 'rgba(20,14,40,0.4)', '#7d769a']]) {
    b.poly(c0, [[cx + s * hf, wallHead + 5], [cx + s * H, wallHead - up + 5], [cx + s * H, wallHead - up + 13], [cx + s * hf, wallHead + 13]]);
    b.poly(c1, [[cx + s * hf, wallFoot - 9], [cx + s * H, wallFoot - up - 9], [cx + s * H, wallFoot - up], [cx + s * hf, wallFoot]]);
    b.line(INK, cx + s * hf, wallFoot - 10, cx + s * H, wallFoot - up - 10);
  }
  b.r('rgba(40,32,66,0.42)', cx - hf, wallHead + 5, hf * 2, 8); b.r('#c4bfd6', cx - hf, wallFoot - 9, hf * 2, 9); b.r('#e2ddec', cx - hf, wallFoot - 9, hf * 2, 2); b.r(INK, cx - hf, wallFoot - 10, hf * 2, 1);
  // tall stained windows in the side walls (the hall is always lit at night: hallWindows)
  for (const w of hallWindows()) stained(b, w);
  // buttresses: a stepped pier on each corner of the front, a flyer from it to the tower, a pinnacle on top
  for (const [s, x, foot, head] of [[-1, cx - H + 1, wallFoot - up + 3, 340], [1, cx + H - 1, wallFoot - up + 3, 340], [-1, cx - hf, wallFoot + 3, 352], [1, cx + hf, wallFoot + 3, 352]]) {
    const inner = Math.abs(x - cx) < 80, tx = cx + s * (inner ? 32 : 58), ty = inner ? 306 : 288;
    for (let i = 0; i <= 26; i++) { const k = i / 26, X = x + (tx - x) * k, Y = head + 14 + (ty - head - 14) * k + Math.sin(k * Math.PI) * 9; b.r(INK, X - 2, Y - 2, 5, 10); }
    for (let i = 0; i <= 26; i++) { const k = i / 26, X = x + (tx - x) * k, Y = head + 14 + (ty - head - 14) * k + Math.sin(k * Math.PI) * 9; b.r(s < 0 ? '#cfcade' : '#8a84a4', X - 1, Y - 1, 3, 3); b.r(s < 0 ? '#9a94b0' : '#645d7e', X - 1, Y + 2, 3, 4); }
    b.r(INK, x - 8, head + 2, 16, foot - head - 2); b.r(INK, x - 10, foot - 34, 20, 34);
    b.r('#cfcade', x - 7, head + 3, 5, foot - head - 4); b.r('#a49eb9', x - 2, head + 3, 5, foot - head - 4); b.r('#645d7e', x + 3, head + 3, 4, foot - head - 4);
    b.r('#cfcade', x - 9, foot - 33, 6, 32); b.r('#aaa5be', x - 3, foot - 33, 7, 32); b.r('#645d7e', x + 4, foot - 33, 5, 32); b.r('#fbf7ef', x - 9, foot - 34, 18, 2);
    for (let y = head + 12; y < foot - 4; y += 10) b.r('#767090', x - 7, y, 14, 1);
    b.poly(INK, [[x - 9, head + 4], [x + 9, head + 4], [x, head - 25]]); b.poly('#8573c8', [[x - 7, head + 2], [x, head + 2], [x, head - 21]]); b.poly('#463a74', [[x, head + 2], [x + 7, head + 2], [x, head - 21]]);
    b.r(INK, x - 2, head - 29, 4, 7); b.r('#f2c14e', x - 1, head - 28, 2, 6);
    if (winter) { b.r(SNOW, x - 9, foot - 36, 18, 3); b.poly(SNOW, [[x - 5, head - 6], [x + 3, head - 6], [x, head - 21]]); }
  }
  porch(b, wallFoot, winter);
  // ivy up the west corner
  if (!winter) for (let i = 0; i < 70; i++) { const h = hash2(i, 77), y = 428 - (h % 60), x = cx - 108 + ((h >> 6) % Math.max(8, 40 - (428 - y) * 0.5)); const c = season === 'fall' ? ['#7f2e38', '#b2463f', '#dc6b4e'] : ['#1f3d33', '#2d5e3e', '#6aa84f']; b.r(c[0], x - 1, y, 5, 4); b.r(c[1], x, y - 1, 4, 3); b.r(c[2], x, y - 1, 2, 1); }
}
export function hallWindows() { return [{ x: 50, y: 384, w: 13, h: 34, p: 0 }, { x: 70, y: 392, w: 13, h: 34, p: 0 }, { x: 221, y: 392, w: 13, h: 34, p: 2 }, { x: 241, y: 384, w: 13, h: 34, p: 2 }]; }
function stained(b, { x, y, w, h, p }) {
  b.r(INK, x - 2, y, w + 4, h + 3); b.poly(INK, [[x - 2, y + 1], [x + w + 2, y + 1], [x + w / 2, y - 10]]); b.r(['#ece8f4', '#d0cbe0', '#8a84a4'][p], x - 1, y, w + 2, h + 1); b.poly(['#ece8f4', '#d0cbe0', '#8a84a4'][p], [[x - 1, y + 1], [x + w + 1, y + 1], [x + w / 2, y - 8]]);
  b.r('#1e2a4f', x, y + 1, w, h - 1); b.poly('#1e2a4f', [[x, y + 1], [x + w, y + 1], [x + w / 2, y - 6]]);
  const C = ['#2c4d86', '#3f7cba', '#8c5aa0', '#217a78', '#c06a2b', '#e89a3c'];
  for (let yy = y + 2; yy < y + h - 3; yy += 6) for (let xx = x + 1; xx < x + w - 3; xx += 6) { b.r(C[hash2(xx - x, yy - y) % 6], xx, yy, 5, 5); b.r('#b6e1f0', xx + 1, yy + 1, 1, 1); }
  b.r('#fbf7ef', x - 3, y + h + 1, w + 6, 2);
}
function porch(b, foot, winter) {
  const cx = CX, hw = 45, top = 392;
  b.poly(INK, [[cx - hw - 7, top + 4], [cx + hw + 7, top + 4], [cx, top - 44]]); b.r(INK, cx - hw - 2, top, hw * 2 + 4, foot - top + 4);
  // the gable: a slate edge, stone inside, a round window
  b.poly('#8573c8', [[cx - hw - 5, top + 2], [cx, top + 2], [cx, top - 41]]); b.poly('#52448a', [[cx, top + 2], [cx + hw + 5, top + 2], [cx, top - 41]]);
  b.poly(stone(1, () => 0, 41), [[cx - hw + 5, top + 2], [cx + hw - 5, top + 2], [cx, top - 31]]);
  if (winter) { b.poly('#f4f6fa', [[cx - hw - 5, top + 1], [cx - hw + 4, top + 1], [cx, top - 33], [cx, top - 41]]); b.poly('#dfe5ee', [[cx + hw + 5, top + 1], [cx + hw - 4, top + 1], [cx, top - 33], [cx, top - 41]]); }
  b.ell(INK, cx, top - 12, 10, 10); b.ell('#fbe9a6', cx, top - 12, 9, 9); b.ell('#1e2a4f', cx, top - 12, 7, 7);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; b.line(['#dc6b4e', '#3f7cba', '#f2c14e', '#3fae9c'][i % 4], cx + Math.cos(a) * 3, top - 12 + Math.sin(a) * 3, cx + Math.cos(a) * 5, top - 12 + Math.sin(a) * 5, 2); } b.r('#fff6c4', cx - 1, top - 13, 2, 2);
  b.r(INK, cx - 2, top - 52, 4, 12); b.r('#f2c14e', cx - 1, top - 51, 2, 10);
  // its front
  b.poly(stone(1, () => 0, 43), [[cx - hw, foot], [cx + hw, foot], [cx + hw, top + 2], [cx - hw, top + 2]]); b.r('#d8d3e6', cx - hw, top + 2, 2, foot - top - 2); b.r('#6b6486', cx + hw - 3, top + 2, 3, foot - top - 2);
  // name plate
  const label = 'THE SPIRE', tw = textWidth(label) * 2;
  b.r(INK, cx - tw / 2 - 7, top + 3, tw + 14, 17); b.r('#f2c14e', cx - tw / 2 - 6, top + 4, tw + 12, 15); b.r('#23243a', cx - tw / 2 - 4, top + 6, tw + 8, 11); b.text(label, Math.round(cx - tw / 2) + 1, top + 7, '#fbf7ef', 2);
  // the doorway: three nested arches, oak doors with iron hinges, a fanlight
  const dy = top + 40;
  for (const [r, c] of [[22, INK], [21, '#e2ddec'], [18, '#8983a0'], [17, '#bdb7cf'], [15, INK]]) { b.ell(c, cx, dy, r, r - 3); b.r(c, cx - r, dy, r * 2, foot - dy); }
  b.ell('#4a2f22', cx, dy, 14, 11); b.r('#874f3a', cx - 14, dy, 28, foot - dy); b.r('#5c3830', cx - 14, dy, 28, 2);
  for (let i = 0; i < 28; i += 4) b.r(i < 14 ? '#6d3f2e' : '#5c3830', cx - 14 + i, dy + 2, 1, foot - dy - 2);
  b.r('#b37548', cx - 13, dy + 2, 1, foot - dy - 2); b.r(INK, cx - 1, dy + 1, 2, foot - dy - 1);
  b.ell('#f5c85a', cx, dy, 12, 9); b.r('#874f3a', cx - 14, dy, 28, 1); for (let i = -2; i <= 2; i++) b.line(INK, cx, dy, cx + i * 6, dy - 11 + Math.abs(i) * 2);
  b.r('#fbe9a6', cx - 7, dy - 6, 3, 2); b.r(INK, cx - 14, dy - 1, 28, 2);
  for (const s of [-1, 1]) for (const yy of [dy + 6, foot - 8]) { b.r(INK, s < 0 ? cx - 14 : cx + 4, yy, 10, 2); }
  b.r('#f2c14e', cx - 4, dy + 12, 2, 4); b.r('#f2c14e', cx + 2, dy + 12, 2, 4);
  // two lamps on brackets
  for (const s of [-1, 1]) { const x = cx + s * 33; b.r(INK, x - 4, dy - 8, 9, 14); b.r('#3b3d52', x - 5, dy - 10, 11, 3); b.r('#ffd77a', x - 3, dy - 6, 7, 9); b.r('#fff6c4', x - 1, dy - 5, 2, 5); b.r(INK, x, dy + 5, 1, 7); }
  // the steps, five of them, spreading
  for (let i = 0; i < 5; i++) { const y = foot + i * 4, w = 32 + i * 7; b.r(INK, cx - w - 1, y - 1, w * 2 + 2, 6); b.r('#e2ddec', cx - w, y, w * 2, 2); b.r('#b0aac4', cx - w, y + 2, w * 2, 1); b.r('#7d769a', cx - w, y + 3, w * 2, 1); if (winter) { b.r('#f4f6fa', cx - w, y, 9, 2); b.r('#f4f6fa', cx + w - 9, y, 9, 2); } b.r('#8983a0', cx - w + 14 + (i * 23) % 50, y, 1, 3); }
  b.r('#b2463f', cx - 11, foot - 1, 22, 21); b.r('#7f2e38', cx - 11, foot + 3, 22, 1); b.r('#7f2e38', cx - 11, foot + 7, 22, 1); b.r('#7f2e38', cx - 11, foot + 11, 22, 1); b.r('#7f2e38', cx - 11, foot + 15, 22, 1); b.r('#f2c14e', cx - 11, foot - 1, 1, 21); b.r('#f2c14e', cx + 10, foot - 1, 1, 21);
}

// ------------------------------------------------------------------ things on the hill
const ST = ['#d8cbb6', '#b7a794', '#91816f', '#6c5e55'];     // old weathered stone, warmer than the tower's
const GL = [ // a wing's mark, 9 x 9: a tower, a lens, a set square, a cloud, a peak
  ['...#.#...', '..#####..', '..#.#.#..', '..#####..', '...###...', '...#.#...', '...###...', '..#####..', '.#######.'],
  ['..####...', '.#....#..', '#..##..#.', '#.#....#.', '#......#.', '.#....#..', '..####.#.', '.......##', '........#'],
  ['#........', '##.......', '#.#......', '#..#.....', '#...#....', '#.#..#...', '#.##..#..', '#......#.', '#########'],
  ['.........', '...###...', '..#...##.', '.#......#', '#.......#', '#.......#', '.#######.', '..#..#...', '.#..#....'],
  ['....#....', '...###...', '...#.#...', '..#...#..', '..##.##..', '.#..#..#.', '.#.....#.', '#.......#', '#########'],
];
export function markerTex(z, season, wing, done) {
  return tex(z, `sp_marker_${wing}_${done ? 1 : 0}_${season}`, 30, 50, b => {
    const h = hash2(wing, 3) % 6;
    b.poly(ST[1], [[3, 48], [27, 48], [25, 10 + h], [20, 3], [11, 1], [5, 7 + h]]); b.poly(ST[0], [[3, 48], [8, 48], [9, 9 + h], [11, 1], [5, 7 + h]]); b.poly(ST[2], [[21, 48], [27, 48], [25, 10 + h], [20, 3]]);
    for (let i = 0; i < 26; i++) { const q = hash2(i, wing * 9); b.r(q % 2 ? ST[2] : ST[0], 6 + q % 17, 6 + (q >> 5) % 38, 2, 1); }
    b.r(ST[3], 7, 12, 17, 17); b.r('#4b4340', 8, 13, 15, 15); const col = done ? '#f5c85a' : '#b8ab9c';
    GL[wing - 1].forEach((row, y) => { for (let x = 0; x < 9; x++) if (row[x] === '#') { b.r(col, 11 + x, 16 + y, 1, 1); } });
    b.outline(); if (season === 'winter') { b.r('#f4f6fa', 7, 2, 14, 4); b.r('#f4f6fa', 5, 5, 6, 3); } else { b.ell('#5f8a45', 6, 44, 5, 3); b.r('#86ad5a', 4, 42, 4, 1); b.ell('#5f8a45', 24, 46, 4, 3); }
    for (let i = 0; i < 4; i++) { const x = 3 + i * 7; b.r('#2d5e3e', x, 44, 1, 6); b.r(season === 'winter' ? '#dfe5ee' : '#6aa84f', x + 1, 46, 1, 4); }
  });
}
function sideBench(b, season) {
  const { r } = b, W = ['#dba36a', '#b37548', '#874f3a', '#5c3830'], I = ['#767c94', '#4a4e64', '#2e3044'];
  r('#241a2c', 9, 21, 22, 34); for (let i = 0; i < 4; i++) { const x = 10 + i * 5; r(W[i === 3 ? 2 : 1], x, 22, 4, 32); r(W[i === 3 ? 1 : 0], x, 22, 1, 32); for (let k = 0; k < 3; k++) r(W[2], x + 2, 26 + (i * 7 + k * 11) % 26, 1, 4); }   // the seat
  r('#241a2c', 2, 2, 9, 48); r(W[1], 3, 3, 3, 46); r(W[0], 3, 3, 1, 46); r(W[2], 6, 3, 4, 46); for (const y of [12, 24, 36]) r(W[3], 6, y, 4, 1); r(W[0], 3, 3, 7, 2);                                   // the back
  for (const y of [14, 46]) { r('#241a2c', 9, y, 21, 6); r(I[1], 10, y + 1, 19, 4); r(I[0], 10, y + 1, 19, 1); r('#241a2c', 26, y + 4, 5, 9); r(I[1], 27, y + 5, 3, 7); r(I[0], 27, y + 5, 1, 7); }                          // armrests
  r('#241a2c', 4, 50, 5, 14); r(I[1], 5, 50, 3, 13); r('#241a2c', 25, 54, 5, 10); r(I[1], 26, 54, 3, 9); r(I[2], 9, 57, 16, 2);                                                            // legs
  if (season === 'winter') { r('#f4f6fa', 3, 2, 7, 3); r('#dfe6f0', 11, 24, 13, 16); r('#f4f6fa', 11, 23, 12, 14); }
}
const DRAW = {
  sp_lantern: [18, 62, (b, s) => { b.r('#3b3d52', 7, 22, 4, 38); b.r('#767c94', 7, 22, 1, 38); b.r('#3b3d52', 4, 56, 10, 5); b.r('#767c94', 4, 56, 10, 1); b.r('#3b3d52', 6, 34, 6, 2); b.r('#3b3d52', 3, 8, 12, 14); b.r('#ffd77a', 5, 10, 8, 10); b.r('#fff6c4', 6, 11, 3, 6); b.r('#3b3d52', 9, 9, 1, 12); b.poly('#5f4f9e', [[1, 9], [17, 9], [12, 3], [6, 3]]); b.r('#8573c8', 4, 6, 5, 2); b.r('#f2c14e', 8, 0, 2, 4); b.outline(); if (s === 'winter') { b.r('#f4f6fa', 5, 3, 8, 2); b.r('#f4f6fa', 3, 6, 4, 2); } }],
  sp_banner: [22, 92, (b, s) => { b.r('#874f3a', 10, 6, 3, 84); b.r('#dba36a', 10, 6, 1, 84); b.r('#f2c14e', 9, 1, 5, 6); b.r('#767c94', 6, 84, 11, 7); b.r('#c4c7d3', 6, 84, 11, 2); b.outline(); if (s === 'winter') b.r('#f4f6fa', 6, 83, 11, 2); }],
  sp_rock: [50, 34, (b, s) => { boulder(b, 28, 18, 18, 13, s, 3); boulder(b, 11, 24, 9, 7, s, 4); boulder(b, 41, 26, 7, 5, s, 6); for (let i = 0; i < 6; i++) { b.r(s === 'winter' ? '#dfe5ee' : '#3f8443', 6 + i * 7, 28 + i % 3, 1, 5); b.r(s === 'winter' ? '#f4f6fa' : '#6aa84f', 7 + i * 7, 27 + i % 3, 1, 5); } }],
  sp_cairn: [28, 40, (b, s) => { [[14, 34, 12, 5], [13, 26, 9, 4], [15, 19, 8, 4], [14, 12, 5, 3], [14, 7, 3, 2]].forEach(([x, y, rx, ry], i) => { b.ell(ST[3], x, y, rx, ry); b.ell(ST[1], x - 1, y - 1, rx - 1, ry - 1); b.r(ST[0], x - rx * 0.6, y - ry * 0.7, rx, 1); }); b.outline(); if (s === 'winter') b.r('#f4f6fa', 11, 4, 6, 2); }],
  // a bench seen from its end: the back to one side, the seat's slats running away from you, an iron end with an armrest
  sp_bench_e: [34, 66, (b, s) => sideBench(b, s)], sp_bench_w: [34, 66, (b, s) => { b.ctx.save(); b.ctx.translate(34, 0); b.ctx.scale(-1, 1); sideBench(b, s); b.ctx.restore(); }],
  sp_log: [56, 26, (b, s) => { b.r('#5c3830', 6, 8, 44, 14); b.r('#874f3a', 6, 8, 44, 6); b.r('#b37548', 6, 8, 44, 2); for (let i = 0; i < 16; i++) { const h = hash2(i, 4); b.r('#3a2329', 8 + h % 38, 11 + (h >> 4) % 9, 5, 1); } b.ell('#b37548', 50, 15, 5, 8); b.ell('#dba36a', 50, 15, 4, 6); b.ell('#874f3a', 50, 15, 2, 3); b.r('#5c3830', 16, 2, 4, 8); b.outline(); if (s === 'winter') b.r('#f4f6fa', 8, 7, 38, 3); else { b.ell('#5f8a45', 20, 8, 9, 2); b.r('#86ad5a', 14, 7, 8, 1); b.r('#fbf7ef', 32, 17, 2, 3); b.r('#dc6b4e', 30, 15, 6, 3); b.r('#fbf7ef', 32, 15, 1, 1); } for (let i = 0; i < 4; i++) flower(b, 4 + i * 16, 25, s, i); }],
  sp_library: [36, 56, (b, s) => { b.r('#5c3830', 15, 36, 6, 19); b.r('#874f3a', 15, 36, 2, 19); b.r('#874f3a', 4, 12, 28, 26); b.r('#b37548', 4, 12, 3, 26); b.r('#3a2329', 8, 15, 20, 20); b.r('#874f3a', 8, 24, 20, 2); const C = ['#b2463f', '#f5c85a', '#3f7cba', '#3fae9c', '#fbf7ef', '#8c5aa0', '#dc6b4e']; for (let i = 0; i < 9; i++) { b.r(C[i % 7], 9 + i * 2, 17 + i % 3, 2, 7 - i % 3); b.r(C[(i + 3) % 7], 9 + i * 2, 27 + (i * 2) % 3, 2, 8 - (i * 2) % 3); } b.poly('#5f4f9e', [[0, 13], [36, 13], [29, 3], [7, 3]]); b.r('#8573c8', 5, 6, 14, 3); b.outline(); b.r('rgba(182,225,240,0.35)', 9, 16, 4, 18); if (s === 'winter') b.r('#f4f6fa', 7, 3, 22, 4); }],
  sp_sundial: [34, 42, (b, s) => { b.ell(ST[2], 17, 37, 14, 4); b.ell(ST[0], 17, 35, 14, 4); b.r(ST[1], 11, 16, 12, 19); b.r(ST[0], 11, 16, 3, 19); b.r(ST[2], 20, 16, 3, 19); b.ell(ST[2], 17, 15, 14, 6); b.ell(ST[0], 17, 13, 14, 6); b.ell('#f3ecdc', 17, 13, 10, 4); for (let i = 0; i < 12; i++) b.r('#6c5e55', 17 + Math.cos(i * 0.52) * 9, 13 + Math.sin(i * 0.52) * 3.5, 1, 1); b.poly('#c07f34', [[17, 14], [26, 12], [17, 2]]); b.poly('#f2c14e', [[17, 13], [22, 12], [17, 3]]); b.outline(); if (s === 'winter') b.r('#f4f6fa', 6, 11, 8, 2); }],
  sp_scope: [34, 52, (b) => { b.r('#3b3d52', 16, 26, 4, 24); b.r('#767c94', 16, 26, 1, 24); b.r('#3b3d52', 10, 46, 16, 5); b.r('#767c94', 10, 46, 16, 1); b.r('#555a72', 13, 20, 10, 8); for (let i = 0; i < 26; i++) { const x = 4 + i, y = 22 - i * 0.5; b.r(i < 8 ? '#c07f34' : '#2c4d86', x, y - (i > 18 ? 5 : 3), 1, i > 18 ? 10 : 7); b.r(i < 8 ? '#f5c85a' : '#6db1dc', x, y - (i > 18 ? 5 : 3) + 1, 1, 2); } b.r('#f2c14e', 22, 7, 2, 9); b.r('#f2c14e', 16, 33, 4, 5); b.outline(); }],
  sp_barrow: [46, 38, (b, s) => { b.poly('#217a78', [[8, 12], [38, 12], [32, 28], [15, 28]]); b.poly('#3fae9c', [[8, 12], [38, 12], [37, 16], [10, 16]]); b.ell('#5c3830', 23, 11, 14, 4); shrub(b, 17, 8, 7, s, 5); shrub(b, 29, 8, 6, s, 8); b.ell(INK, 13, 31, 6, 6); b.ell('#767c94', 13, 31, 4, 4); b.ell(INK, 13, 31, 1, 1); b.r('#874f3a', 30, 24, 14, 2); b.r('#874f3a', 34, 26, 2, 10); b.outline(); for (let i = 0; i < 6; i++) flower(b, 13 + i * 4, 8, s, i); }],
  sp_armillary: [40, 58, (b, s) => { b.ell(ST[2], 20, 53, 15, 4); b.ell(ST[0], 20, 51, 15, 4); b.r(ST[1], 15, 34, 10, 17); b.r(ST[0], 15, 34, 3, 17); b.r(ST[2], 23, 34, 2, 17); b.r(ST[0], 12, 32, 16, 3); const ring = (rx, ry, c, k = 0) => { for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry; b.r(c, 20 + x * Math.cos(k) - y * Math.sin(k), 17 + x * Math.sin(k) + y * Math.cos(k), 2, 2); } }; ring(15, 15, '#c07f34'); ring(15, 5, '#f2c14e', -0.4); ring(5, 15, '#e89a3c', 0.3); b.line('#fbe9a6', 8, 28, 32, 5, 1); b.ell('#2c4d86', 20, 17, 5, 5); b.ell('#6db1dc', 19, 16, 3, 3); b.outline(); if (s === 'winter') b.r('#f4f6fa', 12, 31, 16, 2); }],
};
export function thingTex(z, name, season) { const d = DRAW[name]; if (!d) return null; return tex(z, `${name}_${season}`, d[0], d[1], b => d[2](b, season)); }

// The ruined arch over the path: two piers and what is left of the span, with a broken stretch of the ring wall either
// side. Drawn as two pictures so you walk through it: the piers and walls stand on the ground, the span is over you.
export function archTex(z, season) {
  return tex(z, `sp_arch_${season}`, 176, 124, b => {
    const winter = season === 'winter';
    const block = (x, y, w, h, i) => { const c = ST[hash2(i, x) % 5 === 0 ? 0 : 1]; b.r(ST[3], x, y, w, h); b.r(c, x, y, w - 1, h - 1); b.r(ST[0], x, y, w - 1, 2); b.r(ST[0], x, y, 1, h - 1); b.r(ST[2], x + w - 3, y + 2, 2, h - 3); };
    // piers
    for (const x of [8, 136]) { for (let y = 40; y < 122; y += 9) { const o = (y / 9) & 1; block(x, y, o ? 18 : 14, 9, y); block(x + (o ? 18 : 14), y, o ? 14 : 18, 9, y + 1); } b.r(ST[0], x - 3, 36, 38, 5); b.r(ST[2], x - 3, 41, 38, 2); b.r(ST[0], x - 2, 112, 36, 3); block(x - 3, 114, 38, 9, 4); }
    // the span: voussoirs over a half circle, the right shoulder gone
    for (let i = 0; i <= 15; i++) { const a = Math.PI * (1 - i / 15); if (i === 12 || i === 13) continue; const cx = 88 + Math.cos(a) * 56, cy = 42 - Math.sin(a) * 34, tx = 88 + Math.cos(a) * 40, ty = 42 - Math.sin(a) * 22, w = 6; b.poly(i % 3 ? ST[1] : ST[0], [[tx - w, ty], [tx + w, ty], [cx + w + 1, cy], [cx - w - 1, cy]]); b.line(ST[3], tx - w, ty, cx - w - 1, cy); b.line(ST[0], cx - w, cy, cx + w, cy); }
    block(80, 2, 16, 20, 7); b.r('#4b4340', 85, 7, 6, 9); b.r('#f2c14e', 87, 8, 2, 7);
    b.r(ST[1], 14, 24, 40, 12); for (let x = 14; x < 54; x += 13) block(x, 22 + (x & 3), 13, 14, x); block(20, 12, 14, 11, 3); block(140, 26, 14, 11, 9); block(153, 30, 12, 7, 2);
    b.outline();
    if (winter) { for (const [x, y, w] of [[14, 21, 40], [20, 11, 14], [80, 1, 16], [138, 25, 28]]) b.r('#f4f6fa', x, y, w, 3); }
    else { const C = season === 'fall' ? ['#7f2e38', '#b2463f', '#e89a3c'] : ['#1f3d33', '#3f8443', '#86ad5a']; for (let i = 0; i < 90; i++) { const h = hash2(i, 5), x = 10 + h % 46, y = 20 + (h >> 6) % (x < 30 ? 80 : 26); b.r(C[0], x, y, 5, 4); b.r(C[1], x + 1, y - 1, 3, 3); if (i % 2) b.r(C[2], x + 1, y - 1, 2, 1); } for (let i = 0; i < 18; i++) { const h = hash2(i, 9); b.r(C[0], 138 + h % 14, 96 + (h >> 5) % 22, 5, 4); b.r(C[1], 139 + h % 14, 95 + (h >> 5) % 22, 3, 3); } }
  });
}
export function wallTex(z, season, k, tiles) {
  const w = tiles * 32 + 4, h = 52;
  return tex(z, `sp_wall_${k}_${season}`, w, h, b => {
    for (let x = 2; x < w - 3; x += 13) { const f = k ? x / w : 1 - x / w, H = Math.round(10 + f * 24 + noise(x / 9, k * 5) * 10); for (let y = h - 3; y > h - H; y -= 9) { const o = ((h - y) / 9 | 0) & 1 ? 5 : 0, X = Math.max(1, Math.min(w - 15, x - o)), hz = hash2(x, y); b.r(ST[3], X, y - 9, 13, 9); b.r(ST[hz % 5 === 0 ? 0 : 1], X, y - 9, 12, 8); b.r(ST[0], X, y - 9, 12, 2); b.r(ST[2], X + 10, y - 7, 2, 6); } }
    b.r(ST[2], 2, h - 5, w - 5, 4); b.outline();
    for (let i = 0; i < tiles * 5; i++) { const q = hash2(i, k + 40), x = 3 + q % (w - 8); if (season === 'winter') b.r('#dfe5ee', x, h - 7 + q % 4, 4, 2); else { b.r('#2d5e3e', x, h - 9, 1, 8); b.r('#6aa84f', x + 1, h - 7, 1, 6); if (i % 3 === 0) flower(b, x + 2, h - 2, season, i); } }
  });
}
// The lookout's parapet: seen from inside, so only its top and inner face show.
export function parapetTex(z, season, tiles) {
  const w = tiles * 32, h = 30;
  return tex(z, `sp_parapet_${season}`, w, h, b => {
    for (let x = 0; x < w; x += 32) { b.r(ST[1], x, 12, 32, 16); b.r(ST[0], x, 12, 32, 4); b.r(ST[3], x + 15, 16, 1, 12); b.r(ST[2], x, 24, 32, 4); b.r(ST[1], x + 5, 3, 18, 11); b.r(ST[0], x + 5, 3, 18, 4); b.r(ST[2], x + 21, 7, 2, 7); b.r(ST[3], x + 31, 13, 1, 14); if (season === 'winter') { b.r('#f4f6fa', x + 5, 2, 18, 3); b.r('#f4f6fa', x + 24, 11, 12, 2); } else if (hash2(x, 3) % 2) { b.r('#5f8a45', x + 4, 20, 8, 5); b.r('#86ad5a', x + 5, 19, 4, 2); } }
    b.outline();
  });
}
export function bridgeTex(z, season) {
  return tex(z, `sp_bridge_${season}`, 80, 56, b => {
    for (let x = 4; x < 76; x += 6) { const y = 20 - Math.round(Math.sin((x - 4) / 72 * Math.PI) * 6); b.r('#5c3830', x, y, 6, 28); b.r(x % 4 ? '#b37548' : '#c98a58', x, y, 5, 25); b.r('#dba36a', x, y, 5, 1); b.r('#874f3a', x + 2, y + 9, 1, 7); b.r('#3a2329', x, y + 25, 6, 3); if (season === 'winter') b.r('#f4f6fa', x, y + 1, 5, 3); }
    b.outline();
  });
}
export function bridgeRail(z, season) {
  return tex(z, `sp_brail_${season}`, 80, 34, b => {
    for (let x = 4; x < 76; x++) { const y = 13 - Math.round(Math.sin((x - 4) / 72 * Math.PI) * 6); b.r('#b37548', x, y, 1, 3); b.r('#5c3830', x, y + 3, 1, 1); b.r('#874f3a', x, y + 9, 1, 2); }
    for (const x of [3, 21, 39, 57, 73]) { const y = 11 - Math.round(Math.sin((x - 2) / 74 * Math.PI) * 6); b.r('#5c3830', x, y, 4, 21); b.r('#b37548', x, y, 1, 21); b.r('#dba36a', x, y - 1, 4, 2); if (season === 'winter') b.r('#f4f6fa', x, y - 2, 4, 2); }
    b.outline();
  });
}
// The observatory in the garden: a drum of the tower's stone, a copper dome with its shutter open, a brass telescope.
export function domeTex(z, season, W, H) {
  return tex(z, `sp_dome_${season}`, W, H, b => {
    const cx = W / 2, foot = H - 3, head = 70, hw = 62;
    // drum: shaded round
    for (let x = -hw; x <= hw; x++) { const k = x / hw, bow = Math.round(Math.sqrt(1 - k * k) * 11), c = k < -0.5 ? '#c4bfd6' : k < 0.1 ? '#b0aac4' : k < 0.6 ? '#928cab' : '#6b6486'; b.r(c, cx + x, head - 4, 1, foot - head - 7 + bow); for (let r = 0; r < 6; r++) b.r(k < 0.6 ? '#8983a0' : '#4c4668', cx + x, head + 6 + r * 9 + bow - 6, 1, 1); if ((x + 200) % 16 === 0) b.r('#8983a0', cx + x, head + 6 + bow, 1, 8); b.r('#e2ddec', cx + x, foot - 14 + bow - 4, 1, 2); }
    // dome: copper gone green
    for (let y = 0; y < 62; y++) { const v = 1 - y / 62, w = Math.round(Math.sqrt(Math.max(0, 1 - v * v)) * 66), Y = 8 + y; for (let x = -w; x <= w; x++) { const u = x / 66, l = -u * 0.8 + v * 0.55 + (noise(x / 9, y / 9) - 0.5) * 0.25; b.r(l > 0.62 ? '#a8e6cf' : l > 0.32 ? '#6fc9b0' : l > 0 ? '#3fa58f' : l > -0.4 ? '#2a807a' : '#1c5c60', cx + x, Y, 1, 1); } }
    for (const k of [-0.75, -0.4, 0.45, 0.78]) for (let y = 0; y < 62; y++) { const v = 1 - y / 62, w = Math.sqrt(Math.max(0, 1 - v * v)) * 66; b.r('rgba(18,60,66,0.55)', cx + w * k, 8 + y, 1, 1); }
    for (let x = -66; x <= 66; x++) { const bow = Math.round(Math.sqrt(1 - (x / 67) ** 2) * 9); b.r('#f2c14e', cx + x, head - 7 + bow, 1, 3); b.r('#8a5a2c', cx + x, head - 4 + bow, 1, 1); }
    // the slit, night-dark inside, and the telescope looking out of it
    b.poly('#16182c', [[cx - 4, 10], [cx + 15, 12], [cx + 24, 62], [cx - 2, 64]]); b.line('#d6f3e6', cx - 5, 10, cx - 3, 64, 2); b.line('#174b52', cx + 15, 12, cx + 24, 62, 2);
    for (let i = 0; i < 34; i++) { b.r('#c07f34', cx + 3 + i * 0.75, 50 - i * 1.25, 11 - i * 0.05, 3); b.r('#f5c85a', cx + 4 + i * 0.75, 50 - i * 1.25, 3, 2); } b.r('#fbe9a6', cx + 27, 5, 11, 5); b.r('#6db1dc', cx + 28, 4, 9, 2);
    // door and windows
    const dy = head + 22; b.ell(INK, cx, dy, 12, 10); b.r(INK, cx - 12, dy, 24, foot - dy); b.ell('#d0cbe0', cx, dy, 11, 9); b.r('#d0cbe0', cx - 11, dy, 22, foot - dy); b.ell('#5c3830', cx, dy, 8, 7); b.r('#874f3a', cx - 8, dy, 16, foot - dy); b.r(INK, cx, dy - 6, 1, foot - dy + 6); b.r('#f2c14e', cx + 2, dy + 14, 2, 2); b.r('#f5c85a', cx - 5, dy - 3, 4, 5); b.r('#f5c85a', cx + 2, dy - 3, 4, 5);
    for (const s of [-1, 1]) { const x = cx + s * 36; b.ell(INK, x, head + 24, 8, 8); b.ell('#d0cbe0', x, head + 24, 7, 7); b.ell('#1e2a4f', x, head + 24, 5, 5); b.r('#6db1dc', x - 3, head + 21, 3, 2); b.r(INK, x, head + 19, 1, 10); b.r(INK, x - 5, head + 24, 10, 1); }
    b.outline(); if (season === 'winter') { for (let x = -50; x < 10; x++) { const y = 8 + 62 - Math.sqrt(1 - (x / 67) ** 2) * 62; b.r('#f4f6fa', cx + x, y, 1, 7 + noise(x / 6, 2) * 5); } } else for (let i = 0; i < 40; i++) { const h = hash2(i, 12), x = cx - 62 + h % 22, y = foot - 2 - (h >> 5) % 34; b.r(season === 'fall' ? '#b2463f' : '#2d5e3e', x, y, 4, 4); b.r(season === 'fall' ? '#dc6b4e' : '#6aa84f', x, y - 1, 2, 2); }
  });
}
