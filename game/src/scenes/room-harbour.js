// Inside the Harbour Master's office (Decomposition Docks), scenes/room-kit.js. The room is the shape of the house on the
// quay: clipped corners, and at the back a bay you go up two steps into, all glass, looking down the harbour to the
// coaster at her berth and the lighthouse on the breakwater (they keep the hour and the season). Captain Ines Vale has
// her desk turned to the light. On the left wall hangs the manifest board, twelve jobs with the stars you have, under
// a string of signal flags; on the right the stove burns in a brick hearth with the tide clock over it and a ladder goes
// up to the lookout. Stations: the captain, the board (Load the Ship), the chart table (First Crate), the harbour log.
import { bus } from '../bus.js';
import { world } from '../world/state.js';
import { sfx } from '../audio/audio.js';
import { shade } from '../world/util.js';
import { textWidth } from '../world/pixelfont.js';
import { boards, vboards, bricks } from './side-art.js';
import { catTex } from './art-docks.js';
import { crew, roomOf, paintShell, ledge, planks, prism, panelled, grain, sign, papers, wallLamp, piece, cast, castBox, person, lamp, view, shafts, hour, yAt, H, RW, CX, NIGHT_DEPTH } from './room-kit.js';
import sidePlan from '../floors/side/docks.js';
import { PUZZLES, DOCKS, DRILL_N, loadDocks, docksLine, totalStars, maxStars, clearedCount, starsFor, levelOpen } from '../core/docks.js';

const NAME = 'Captain Ines Vale, harbour master';
const CREAM = '#e6dcc2', TEAL = '#2f6a70', TEALD = '#24545a', WOOD = '#96643c', DARK = '#6d4529', BRASS = '#d9a93e', PAPER = '#f4ecd6';

const PLAN = {
  H: 70,
  back: [[12, 114], [38, 92], [150, 92], [172, 74], [300, 74], [322, 92], [404, 92]],
  front: [[12, 208], [46, 242], [360, 242], [404, 210]],
  windows: [{ seg: 2, u0: 9, u1: 48, v0: 30, v1: 92, rails: [0.24] }, { seg: 3, u0: 10, u1: 246, v0: 30, v1: 92, bars: [0.25, 0.5, 0.75], rails: [0.24] }, { seg: 4, u0: 9, u1: 48, v0: 30, v1: 92, rails: [0.24] }],
  sills: [[72, 100], [122, 150], [268, 296], [316, 344]],
};
// The lookout's floor: up in the bay, its edge clipped at the corners; two steps lead down from its middle.
const EDGE = [[150, 106], [168, 122], [304, 122], [322, 106]], STEP = { x0: 214, x1: 262 };
const BOARD = { x: 44, y: 35, w: 96, h: 46 };
const DESK = [[98, 142], [160, 128], [176, 142], [114, 157]], CHART = [[284, 152], [352, 164], [342, 190], [274, 177]];
const VALE = { x: 126, y: 133 };

/* ------------------------------------------------------------------ the shell */
const cream = boards([CREAM, '#e1d6ba', '#eae1ca'], 9), dado = vboards([TEAL, '#2c656b', '#336f75'], 11), brick = bricks(['#a5604c', '#985543', '#b06b56', '#9d5a48'], '#6f4237', 12, 6);
function wall(u, v, seg, q, len) {
  if (v < 5) return v === 4 ? shade(TEALD, -0.4) : v ? TEAL : shade(TEAL, 0.3);                                   // the beam under the ceiling
  if (seg === 5 && q > 52 && q < 152) { const e = v > 66 ? 0 : v > 58 ? Math.round((66 - v) * 1.2) : 10; if (q > 52 + e && q < 152 - e) return q < 55 + e ? shade(brick(q, v), 0.16) : q > 148 - e ? shade(brick(q, v), -0.3) : brick(q, v); }   // the chimney breast, wider below
  if (v > 133) return v === 134 ? '#8a5f3c' : v > 137 ? '#4a3022' : DARK;                                           // the skirting
  if (v >= 98) return v < 100 ? '#f2ead4' : v < 102 ? '#b9ad8e' : v === 102 ? shade(TEALD, -0.3) : dado(u, v);        // rail and panelling
  const post = seg !== 3 && (q < 5 || q > len - 5); if (post) return q < 1 || (q > len - 5 && q < len - 4) ? '#f7f0dd' : shade(CREAM, q > 4 && q < len - 5 ? -0.3 : -0.06);
  return cream(u, v);
}
const wood = planks('#a5774b', '#98693f', 14, 3), deck = planks('#b98a58', '#ab7c4c', 12, 8);
function floor(x, y) {
  const X = x / 2, Y = y / 2, e = X > 150 && X < 322 ? yAt(EDGE, X) : 0;
  if (Y < e) { const d = e * 2 - y; return d < 5 ? (d < 2 ? '#d8b27c' : '#c0905c') : d < 7 ? '#7c5432' : deck(x, y); }
  if (e && Y < e + 8) { const v = y - e * 2; return v < 1 ? '#5d3d25' : v > 14 ? '#3a2618' : (x + (X < 168 || X > 304 ? 4 : 0)) % 26 < 2 ? '#5d3d25' : X < 168 ? '#6d4a2d' : X > 304 ? '#8a6240' : '#7c5534'; }
  if (e && Y < e + 12) return shade(wood(x, y), -0.3 + (Y - e - 8) * 0.05);
  // a darker margin board that follows the walls
  const b = Y - yAt(PLAN.back, X), f = yAt(PLAN.front, X) - Y, s = Math.min(X - 12, 404 - X), m = Math.min(e ? 99 : b, f, s);
  if (m < 7) return m > 6.4 ? '#4f3420' : m > 5.6 ? '#b98a58' : shade(planks('#7d5434', '#734c2e', 14, 5)(x, y), 0);
  return wood(x, y);
}
function rose(a, cx, cy) {                                  // a compass rose let into the boards
  const f = 0.68, R = 62, A = '#e0b56a', B = '#5a3a26', C = '#c98f4e', T = '#2f6a70';
  a.oval(cx, cy + 1, R + 3, (R + 3) * f, '#56371f').oval(cx, cy, R, R * f, C).oval(cx, cy, R - 3, (R - 3) * f, B).oval(cx, cy, R - 5, (R - 5) * f, (x, y) => ((x + y) % 23 === 0 ? '#8a5c38' : '#966540'));
  for (let i = 0; i < 32; i++) { const t = i / 32 * Math.PI * 2, r = R - (i % 8 ? 12 : 16); a.line(i % 2 ? B : A, cx + Math.cos(t) * r, cy + Math.sin(t) * r * f, cx + Math.cos(t) * (R - 7), cy + Math.sin(t) * (R - 7) * f); }
  for (const [n, r, w] of [[1, 34, 0.3], [0, 47, 0.27]]) for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2 + n * Math.PI / 4, p = (k, q) => [cx + Math.cos(t + k) * q, cy + Math.sin(t + k) * q * f]; a.poly([[cx, cy], p(-w, 14), p(0, r)], n ? T : A).poly([[cx, cy], p(w, 14), p(0, r)], n ? shade(T, -0.35) : shade(A, -0.42)); }
  a.oval(cx, cy, 6, 4, B).oval(cx, cy - 1, 4, 3, '#f6dc98'); a.text('N', cx - 3, cy - R * f + 6, '#f6dc98', 2);
}
function paint(a) {
  paintShell(a, PLAN, { wall, floor, cap: '#3a4f56', trim: '#5fa3a4', door: TEAL });
  // two steps down from the lookout
  { const x0 = STEP.x0 * 2, w = (STEP.x1 - STEP.x0) * 2, y = 122 * 2; a.px('rgba(27,18,40,0.3)', x0 + 6, y + 30, w, 8); for (const [dy, h, g] of [[2, 11, 0], [18, 9, 5]]) { a.rect(x0 - g, y + dy, w + g * 2, h, (x, yy) => shade(deck(x, yy + 3), dy > 5 ? -0.08 : -0.02)); a.px('#e6c48c', x0 - g, y + dy + h - 2, w + g * 2, 1).px('#d9a93e', x0 - g, y + dy + h - 1, w + g * 2, 2).px('#5d3d25', x0 - g, y + dy + h + 1, w + g * 2, 5).px('#3a2618', x0 - g, y + dy + h + 5, w + g * 2, 1); } }
  // the seat round the bay, with cushions
  ledge(a, PLAN, 156, 316, 9, 9, (x, q) => (q < 1 ? '#8fc0b8' : q > 15 ? '#2b6a68' : (x % 51) < 2 ? '#2f6f6c' : (x % 51) < 4 ? '#6fb0a8' : (x % 17) === 9 && q === 8 ? '#e8c25a' : q < 4 ? '#5aa39c' : '#4a938d'), (x, v) => (v < 2 ? '#e8d9b4' : v < 3 ? '#8a5f3c' : (x % 34) < 2 ? '#5d3d25' : (x % 34) === 2 ? '#a5774b' : v > 14 ? '#5d3d25' : '#855a37'));
  rose(a, 420, 366);
  // the name over the bay, the flags over the board
  sign(a, 'HARBOUR MASTER', 472, 12, { bg: TEALD });
  a.sag('#4a3a2c', 78, 48, 300, 46, 5); const F = [['#d8493d', '#f6f1e2'], ['#2f5fa8', '#f6f1e2'], ['#f2c14e', '#23314a'], ['#f6f1e2', '#d8493d'], ['#3f8f6a', '#f6f1e2'], ['#23314a', '#f2c14e']];
  for (let i = 0; i < 12; i++) { const x = 84 + i * 18, k = (x - 78) / 222, y = 49 + 20 * k * (1 - k), [c, d] = F[(i * 5 + 1) % 6]; a.px(shade(c, -0.55), x - 1, y, 14, 15).px(c, x, y + 1, 12, 13); if (i % 3 === 0) a.px(d, x + 4, y + 1, 4, 13).px(d, x, y + 6, 12, 3); else if (i % 3 === 1) a.px(d, x + 6, y + 1, 6, 6).px(d, x, y + 7, 6, 7); else a.px(d, x + 3, y + 4, 6, 6); a.px(shade(c, 0.35), x, y + 1, 1, 13); }
  // a lifebuoy on the slanted wall, a barometer by the ladder
  { const x = 50, y = 156; a.oval(x + 2, y + 3, 15, 17, 'rgba(27,18,40,0.3)'); const ring = (r, q, f) => a.oval(x, y, r, r + 2, (xx, yy) => (((xx + 0.5 - x) / q) ** 2 + ((yy + 0.5 - y) / (q + 1)) ** 2 < 1 ? null : f(xx, yy))); ring(15, 6, () => '#8a2f28'); ring(14, 7, (xx, yy) => ((xx - x) * (yy - y) > 0 ? '#d8574f' : yy < y - 5 ? '#fffaf0' : '#ece4d2')); }
  // the ladder to the lookout and its hatch
  { const x = 656, y0 = 44, y1 = 192; a.px('#2b1e18', x - 8, y0 - 1, 50, 20).px('#8a5f3c', x - 8, y0 - 1, 50, 3).px('#191320', x - 3, y0 + 3, 40, 14); for (let k = 0; k < 9; k++) { const y = y0 + 14 + k * 15; a.px('#4a2f1c', x + 2, y, 30, 6).px(k < 1 ? '#7c5534' : '#c0905c', x + 2, y, 30, 3).px('#e6c48c', x + 2, y, 30, 1); } for (const s of [0, 30]) a.px('#4a2f1c', x + s - 1, y0 + 4, 7, y1 - y0 - 2).px('#a5774b', x + s, y0 + 5, 5, y1 - y0 - 4).px('#d8b27c', x + s, y0 + 5, 1, y1 - y0 - 4); a.px('rgba(27,18,40,0.3)', x + 2, y1 + 2, 42, 5); }
  // the hearth: a stone slab, the mantel, the tide clock's place, brass on the shelf
  { const y = 184; a.px('rgba(27,18,40,0.28)', 690, y + 30, 112, 7); a.rect(690, y, 108, 28, (x, yy) => ((x - 690) % 27 < 1 || yy === y + 13 ? '#6a6570' : H(x >> 2, yy >> 1) % 9 ? '#a39da6' : '#948e99')); a.px('#c9c3cb', 690, y, 108, 1).px('#5b5662', 690, y + 28, 108, 4); a.rect(704, 106, 80, 78, (x, yy) => shade(brick(x, yy), -0.5 - (yy - 106) * 0.002)); a.px('#3a231d', 702, 104, 84, 3).px('#3a231d', 702, 104, 3, 80).px('#7a4a3b', 783, 104, 3, 80);
    a.px('#3a2618', 694, 94, 100, 10).px('#b98a58', 695, 92, 98, 7).px('#e0b987', 695, 92, 98, 1).px('#7c5432', 695, 99, 98, 4); }
  { const cx = 744, cy = 66; a.oval(cx + 2, cy + 3, 24, 24, 'rgba(27,18,40,0.35)').oval(cx, cy, 24, 24, '#5a3a1c').oval(cx, cy, 23, 23, BRASS).oval(cx - 1, cy - 1, 21, 21, '#f3d27c').oval(cx, cy, 20, 20, '#8a5f24').oval(cx, cy, 18, 18, '#f7f0da'); for (let y = cy + 2; y < cy + 18; y++) { const w = Math.sqrt(Math.max(0, 324 - (y + 0.5 - cy) ** 2)); a.px('#a9d5e6', cx - w, y, w * 2, 1); } for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6; a.px('#23314a', cx + Math.cos(t) * 15 - 1, cy + Math.sin(t) * 15 - 1, i % 3 ? 1 : 2, i % 3 ? 1 : 2); } a.text('HIGH', cx - 7, cy - 11, '#c94f45').text('LOW', cx - 5, cy + 7, '#23314a'); }
  a.px('#5a3a1c', 702, 80, 10, 12).px(BRASS, 703, 81, 8, 11).px('#f7e2a0', 704, 82, 2, 8).px('#3a2618', 706, 76, 2, 5); a.px('#2f5490', 772, 85, 16, 6).px('#f6f1e2', 776, 80, 7, 5).px('#d8574f', 779, 76, 3, 4).px('#cfe4ea', 770, 90, 20, 2);
  wallLamp(a, 291, 104);
  // a braided rug before the stove
  for (const [r, c] of [[52, '#5d3d25'], [51, '#a8443a'], [43, '#e6d3a4'], [38, '#2f6a70'], [28, '#e6d3a4'], [24, '#a8443a'], [13, '#d9a93e']]) a.oval(690, 262, r, r * 0.5, (x, y) => ((x + (y % 2) * 2) % 5 === 0 ? shade(c, -0.14) : c));
}

/* ------------------------------------------------------------------ the harbour outside the bay */
const VX = 148, VW = 176, VH = 86, SEA = 62;              // the picture behind the glass (units), its horizon (art px)
function harbour(a, when, season) {
  const W = VW * 2, day = when === 'day', night = when === 'night', winter = season === 'winter', N = (d, k, n) => (day ? d : night ? n : k);
  const sky = N(['#86c3e6', '#9bcfeb', '#b2dbf0', '#cbe7f3', '#e2f1f3'], ['#6a5f96', '#a26f92', '#d98a78', '#f2b072', '#f9d48e'], ['#1a2450', '#20305f', '#28396d', '#32477c', '#3f578a']); sky.forEach((c, i) => a.px(c, 0, i * 13, W, 14));
  if (night) { for (let i = 0; i < 40; i++) a.px(i % 5 ? '#8fa3cf' : '#ffffff', H(i, 3) % W, 24 + H(i, 8) % 30, 1, 1); a.oval(90, 42, 7, 7, '#f3efd8').oval(88, 40, 6, 6, '#fffbe9'); }
  const cloud = (x, y, s) => { const [c, d] = N(['#ffffff', '#dcebf4'], ['#ffd9b0', '#d98f86'], ['#33446f', '#2a3a63']); a.oval(x, y + 2, 20 * s, 4 * s, d).oval(x - 7 * s, y - 2 * s, 9 * s, 5 * s, c).oval(x + 5 * s, y - 4 * s, 10 * s, 6 * s, c).oval(x, y + 1, 18 * s, 3 * s, c); }; cloud(66, 42, 1); cloud(206, 38, 0.8); cloud(300, 45, 0.9);
  // the far shore: hills with their woods
  const hill = N({ summer: ['#7fa8a0', '#4f8a5a'], spring: ['#8ab0a2', '#66a05a'], fall: ['#a09a8a', '#b98644'], winter: ['#c4d2de', '#e6edf3'] }[season], ['#7a6a8e', '#5a5a78'], ['#22305a', '#1b2748']);
  for (let x = 0; x < W; x++) { const h1 = 9 + 5 * Math.sin(x / 41) + 3 * Math.sin(x / 17 + 2), h2 = Math.max(0, 8 * Math.sin((x + 30) / 60) + H(x >> 2, 4) % 3); a.px(hill[0], x, SEA - h1, 1, h1).px(hill[1], x, SEA - h2, 1, h2); }
  // the water, from the horizon to the quay under the window
  const sea = N(['#7fb6d6', '#5a9bca', '#4a8bc0', '#3f7cb8', '#376fa9'], ['#c98f86', '#96749a', '#6f6496', '#54578c', '#454c80'], ['#3a5088', '#30457b', '#283b6e', '#223363', '#1d2c59']);
  for (let y = SEA; y < VH * 2; y++) { const k = Math.min(4, Math.floor((y - SEA) / 11)); a.px(sea[k], 0, y, W, 1); } for (let i = 0; i < 120; i++) { const y = SEA + 2 + Math.floor((H(i, 5) % 1000 / 1000) ** 1.4 * 96), k = Math.min(4, Math.floor((y - SEA) / 11)); a.px(shade(sea[k], i % 3 ? 0.2 : -0.16), H(i, 9) % W, y, 4 + (y - SEA) / 6, 1); }
  if (!day) for (let i = 0; i < 16; i++) { const w = 3 + H(i, 2) % 10; a.px(night ? '#8fa3cf' : '#ffd08a', (night ? 90 : 148) - w / 2 + (H(i, 6) % 5) - 2, SEA + 1 + i * 3, w, 1); }
  // the breakwater and the lighthouse
  const rock = N(['#8d8f9d', '#6f7181', '#a9abb6'], ['#6d5f7e', '#574c6c', '#8a7690'], ['#2c3558', '#232b4a', '#39446b']);
  for (let x = 232; x < W; x++) { const h = Math.min(13, (x - 232) / 4) + H(x >> 2, 3) % 4, y = 80 + (x - 232) * 0.02; for (let k = 0; k < h; k++) a.px(k < 2 ? (winter && !night ? '#eef3f8' : rock[2]) : H(x >> 2, k >> 1) % 3 ? rock[0] : rock[1], x, y - h + k, 1, 1); a.px(N('#d8ecf4', '#e8b8a0', '#3f5488'), x, y, 1, 1); }
  { const x = 270, r = N(['#c2493d', '#f1ecdf'], ['#9a4456', '#d6b0a6'], ['#7a3f58', '#8a94bc']); for (let y = 48; y < 74; y++) { const w = 5 + (y - 48) * 0.1, c = Math.floor((y - 48) / 6) % 2 ? r[0] : r[1]; a.px(shade(c, -0.55), x - w - 1, y, w * 2 + 2, 1).px(c, x - w, y, w * 2, 1).px(shade(c, 0.16), x - w, y, 2, 1).px(shade(c, -0.25), x + w - 3, y, 3, 1); } a.px('#23252f', x - 8, 46, 16, 3).px(N('#6d7184', '#5a5470', '#3a4366'), x - 7, 45, 14, 2).px(N('#cfe4ea', '#ffe2a0', '#fff3cf'), x - 4, 38, 8, 7).px('#23252f', x - 5, 38, 1, 7).px('#23252f', x + 4, 38, 1, 7).poly([[x - 6, 38], [x, 32], [x + 6, 38]], r[0]); }
  // the quay's edge right under the window
  { const q = N(['#cbb994', '#a99a78', '#e0d2b0'], ['#94798a', '#7a6478', '#b0909a'], ['#343d62', '#2a3254', '#414c76']); for (let x = 0; x < W; x++) { const y = 122 + Math.round(4 * Math.sin(x / 50)); a.px(q[2], x, y, 1, 3).px((x % 27) < 1 ? q[1] : q[0], x, y + 3, 1, 60); } }
}
const shipArt = (a) => {                                       // MV First Slice, seen from the office
  a.poly([[2, 26], [118, 26], [126, 22], [118, 40], [10, 40]], (x, y) => (y > 36 ? '#b0443a' : y < 28 ? '#f1ece0' : x > 90 ? '#28497f' : '#2f5490')); a.px('#f3eee0', 10, 12, 24, 14).px('#c9c2b0', 30, 12, 4, 14).px('#f3eee0', 14, 5, 16, 7).px('#5f87a8', 15, 7, 13, 3).px('#e2a13a', 18, 0, 6, 5).px('#23252f', 18, 0, 6, 2); for (let i = 0; i < 3; i++) a.px('#5f87a8', 13 + i * 6, 16, 3, 3);
  for (const [x, w, c] of [[42, 14, '#3f8f6a'], [57, 14, '#d8574f'], [73, 14, '#e2a13a'], [50, 14, '#3f74b8']]) { const y = x === 50 ? 13 : 19; a.px(shade(c, -0.35), x, y, w, 7).px(c, x, y, w - 2, 6).px(shade(c, 0.25), x, y, w - 2, 1); } a.px('#4a4c5a', 94, 4, 2, 22).line('#4a4c5a', 95, 6, 70, 14).line('#4a4c5a', 95, 5, 122, 23); a.text('FIRST SLICE', 46, 30, '#f6f1e2');
};
const sailArt = (a) => { a.poly([[2, 22], [22, 22], [19, 27], [5, 27]], '#f3eee0'); a.px('#6b4a30', 11, 1, 1, 21); a.poly([[12, 2], [21, 20], [12, 20]], '#f6f1e2').poly([[10, 5], [10, 20], [3, 20]], '#d8574f'); };

/* ------------------------------------------------------------------ the furniture */
const drawBoard = (a, w, h) => {                               // the manifest board: twelve jobs, four to a row, the stars you have on each
  a.px('#5d3d25', 1, 1, w - 2, h - 2).px('#a5774b', 2, 2, w - 4, 2).px('#8a5f3c', 2, 4, w - 4, h - 7).rect(6, 6, w - 12, h - 12, (x, y) => (H(x >> 1, y >> 1) % 7 === 0 ? '#c08c58' : H(x >> 1, y >> 1) % 5 === 0 ? '#d3a270' : '#ca9764')); a.px('rgba(40,24,16,0.35)', 6, 6, w - 12, 2).px('rgba(40,24,16,0.25)', 6, 6, 2, h - 12);
  const pin = ['#3f8f6a', '#3f74b8', '#e2a13a', '#c94f45']; PUZZLES.slice(0, 12).forEach((p, i) => {
    const x = 9 + (i % 4) * 44, y = 9 + Math.floor(i / 4) * 25, open = levelOpen(p.level), c = open ? PAPER : '#c9bda2', t = p.company.split(' ')[0].toUpperCase().slice(0, 10), j = H(i, 3) % 2;
    a.px('rgba(40,24,16,0.35)', x + 1, y + 2 + j, 42, 21).px(shade(c, -0.22), x, y + j, 42, 21).px(c, x, y + j, 41, 20); a.px(pin[(p.level - 1) % 4], x, y + j, 41, 2); a.text(t, x + Math.round((42 - textWidth(t)) / 2), y + 5 + j, open ? '#23314a' : '#8d8066');
    for (let s = 0; s < 3; s++) { const on = s < starsFor(p.id), X = x + 11 + s * 8, Y = y + 14 + j, k = on ? '#e39a24' : open ? '#cbbd9c' : '#b5a88c'; a.px(k, X + 1, Y - 2, 1, 5).px(k, X - 1, Y - 1, 5, 2).px(k, X, Y + 1, 3, 1).px(k, X - 1, Y + 2, 1, 1).px(k, X + 3, Y + 2, 1, 1); if (on) a.px('#ffe08a', X + 1, Y - 1, 1, 1); }
    a.px(shade(pin[(p.level - 1) % 4], -0.35), x + 19, y - 1 + j, 4, 4).px(shade(pin[(p.level - 1) % 4], 0.35), x + 19, y - 1 + j, 2, 2);
  });
};
const rel = (pts, x, y) => pts.map(([a, b]) => [(a - x) * 2, (b - y) * 2]);
const drawDesk = (ox, oy) => (a) => {                          // the captain's desk, turned to the light: ledger, papers, a brass lamp
  const B = rel(DESK, ox, oy), h = 28; a.poly(B.map(([x, y]) => [x, y - 6]), '#2b1c14');
  prism(a, B, h, grain('#a86c3e', 2), (u, v, len, m) => (m < 0 ? panelled(DARK, 4, h, { rows: v > 0 ? 2 : 1, knob: BRASS })(u, v, len) : panelled(DARK, 1, h)(u, v, len)));
  const T = B.map(([x, y]) => [x, y - h]), P = (s, t) => [T[0][0] + (T[1][0] - T[0][0]) * s + (T[3][0] - T[0][0]) * t, T[0][1] + (T[1][1] - T[0][1]) * s + (T[3][1] - T[0][1]) * t], quad = (s0, t0, s1, t1, c) => a.poly([P(s0, t0), P(s1, t0), P(s1, t1), P(s0, t1)], c);
  a.line('#d39a62', ...P(0, 0.98), ...P(1, 0.98)); quad(0.2, 0.14, 0.86, 0.9, '#1f4a50'); quad(0.22, 0.2, 0.84, 0.84, '#2b6067');    // the leather
  quad(0.3, 0.24, 0.47, 0.82, '#d8cba6'); quad(0.3, 0.24, 0.46, 0.76, '#fbf5e4'); quad(0.47, 0.24, 0.64, 0.82, '#cbbd96'); quad(0.475, 0.24, 0.63, 0.76, '#f3ebd4'); for (const s of [0.32, 0.5]) for (let k = 0; k < 4; k++) a.line('#8b93a8', ...P(s, 0.34 + k * 0.11), ...P(s + 0.11, 0.34 + k * 0.11));    // the ledger
  quad(0.7, 0.3, 0.8, 0.74, '#fbf5e4'); { const [x, y] = P(0.72, 0.5); a.px('#d8574f', x, y - 2, 4, 3); }
  { const [x, y] = P(0.09, 0.45); a.px('#3a2618', x - 5, y - 2, 11, 3).px(BRASS, x - 4, y - 3, 9, 3).px('#f7e2a0', x - 4, y - 3, 3, 1).px(BRASS, x, y - 16, 2, 14).poly([[x - 7, y - 14], [x - 3, y - 22], [x + 5, y - 22], [x + 9, y - 14]], (xx) => (xx < x - 1 ? '#5fae8e' : '#3f8f6a')).px('#ffe9b0', x - 6, y - 14, 14, 2); a.meta = { lamp: [x + 1, y - 13] }; }   // the lamp
  { const [x, y] = P(0.94, 0.4); a.px('#23314a', x - 4, y - 7, 7, 7).px('#3f74b8', x - 3, y - 6, 5, 6).px('#4a2f1c', x - 3, y - 7, 5, 2).px('#23314a', x + 3, y - 5, 2, 4); }
};
const drawChart = (ox, oy) => (a) => {                         // the chart table: a chart of the bay held down with brass, dividers, a lamp
  const B = rel(CHART, ox, oy), h = 30; a.poly(B.map(([x, y]) => [x, y - 6]), '#3a261a');
  for (const [i, dx, dy] of [[0, 4, 4], [1, -10, 4], [2, -10, -8], [3, 6, -8]]) { const [x, y] = B[i]; a.px('#4a2f1c', x + dx, y + dy - h + 6, 8, h - 6).px(WOOD, x + dx, y + dy - h + 6, 3, h - 6); }
  a.line('#5d3d25', B[3][0] + 9, B[3][1] - 10, B[2][0] - 8, B[2][1] - 10, 3);
  const top = B.map(([x, y]) => [x, y - h + 8]); prism(a, top, 10, grain('#9a6339', 5), (u, v) => (v < 2 ? '#c98f58' : v > 8 ? '#3a2618' : '#74492b'));
  const T = top.map(([x, y]) => [x, y - 10]), P = (s, t) => [T[0][0] + (T[1][0] - T[0][0]) * s + (T[3][0] - T[0][0]) * t, T[0][1] + (T[1][1] - T[0][1]) * s + (T[3][1] - T[0][1]) * t], quad = (s0, t0, s1, t1, c) => a.poly([P(s0, t0), P(s1, t0), P(s1, t1), P(s0, t1)], c);
  quad(0.08, 0.1, 0.9, 0.93, '#7c5432'); quad(0.07, 0.07, 0.89, 0.9, '#efe2bf'); quad(0.09, 0.11, 0.87, 0.86, '#b4dbe6');
  for (let k = 1; k < 6; k++) a.line('#9ccbd9', ...P(0.09 + k * 0.13, 0.11), ...P(0.09 + k * 0.13, 0.86)); for (let k = 1; k < 4; k++) a.line('#9ccbd9', ...P(0.09, 0.11 + k * 0.19), ...P(0.87, 0.11 + k * 0.19));
  a.poly([P(0.09, 0.11), P(0.4, 0.11), P(0.33, 0.3), P(0.2, 0.36), P(0.14, 0.6), P(0.09, 0.62)], '#e8cf94').poly([P(0.09, 0.11), P(0.34, 0.11), P(0.26, 0.24), P(0.13, 0.32), P(0.09, 0.46)], '#a9c27a').poly([P(0.62, 0.86), P(0.7, 0.62), P(0.8, 0.56), P(0.87, 0.6), P(0.87, 0.86)], '#e8cf94').poly([P(0.7, 0.86), P(0.76, 0.68), P(0.87, 0.68), P(0.87, 0.86)], '#a9c27a');
  { const R = [[0.36, 0.34], [0.45, 0.5], [0.54, 0.46], [0.63, 0.55]]; for (let i = 0; i + 1 < R.length; i++) for (let k = 0; k < 5; k++) { const [x, y] = P(R[i][0] + (R[i + 1][0] - R[i][0]) * k / 5, R[i][1] + (R[i + 1][1] - R[i][1]) * k / 5); a.px('#d8493d', x, y, 2, 1); } const [x, y] = P(0.63, 0.55); a.line('#d8493d', x - 2, y - 2, x + 2, y + 2).line('#d8493d', x + 2, y - 2, x - 2, y + 2); }
  { const [x, y] = P(0.6, 0.26); a.oval(x, y, 6, 4, '#efe2bf').px('#c94f45', x, y - 5, 1, 5).px('#23314a', x, y, 1, 4).px('#23314a', x - 6, y, 13, 1); } { const [x, y] = P(0.47, 0.72); a.line('#8a5f24', x, y - 9, x - 5, y + 2, 2).line('#f3d27c', x, y - 9, x + 5, y + 1, 2).px(BRASS, x - 1, y - 12, 4, 4); }
  for (const [s, t] of [[0.09, 0.84], [0.84, 0.12]]) { const [x, y] = P(s, t); a.px('#5a3a1c', x - 3, y - 4, 8, 6).px(BRASS, x - 2, y - 4, 6, 4).px('#f7e2a0', x - 2, y - 4, 2, 2); }
  { const [x, y] = P(0.96, 0.6); a.px('#f4ecd6', x - 3, y - 10, 5, 12).px('#c9bda2', x + 1, y - 10, 2, 12).px('#d8574f', x - 3, y - 5, 6, 2); } { const [x, y] = P(0.03, 0.22); a.px('#3a2618', x - 1, y - 24, 2, 24).line('#3a2618', x, y - 24, x + 13, y - 31, 2).poly([[x + 8, y - 26], [x + 11, y - 34], [x + 17, y - 34], [x + 22, y - 25]], (xx) => (xx < x + 14 ? '#f0d082' : BRASS)).px('#fff3cf', x + 9, y - 26, 12, 2); a.meta = { lamp: [x + 15, y - 24] }; }
};
const drawLog = (a, w, h) => {                                // the harbour log, open on a lectern
  a.px('#4a2f1c', 14, h - 7, w - 28, 6).px(WOOD, 14, h - 7, w - 28, 2).rect(w / 2 - 6, 24, 12, h - 30, x => (x < w / 2 - 3 ? '#a5774b' : x > w / 2 + 2 ? '#5d3d25' : '#855a37')); a.poly([[4, 26], [w - 4, 26], [w - 8, 32], [8, 32]], '#5d3d25');
  a.poly([[8, 6], [w - 8, 6], [w - 1, 27], [1, 27]], '#8a5f3c').px('#d8b27c', 1, 26, w - 2, 1).poly([[11, 4], [w / 2 - 1, 7], [w / 2 - 1, 24], [5, 22]], '#fbf5e4').poly([[w / 2 + 1, 7], [w - 11, 4], [w - 5, 22], [w / 2 + 1, 24]], '#efe5cc').px('#b9ab88', w / 2 - 1, 6, 2, 18); for (let k = 0; k < 5; k++) a.px('#8b93a8', 11 - k * 0.6, 8 + k * 3, 13 + k, 1).px('#8b93a8', w / 2 + 5, 9 + k * 3, 12 + k * 0.6 - (k % 2) * 4, 1); a.px('#c94f45', w / 2 + 1, 20, 3, 9);
};
const drawStove = (a, w, h) => {                              // a pot-bellied stove, its pipe going into the chimney, a kettle on top
  const cx = w / 2; a.rect(cx - 5, 0, 11, 30, x => (x < cx - 2 ? '#6d7184' : x > cx + 2 ? '#23252f' : '#3b3f4e')); a.px('#8c8f9b', cx - 7, 20, 15, 3).px('#23252f', cx - 7, 23, 15, 2);
  for (const x of [cx - 16, cx + 12]) a.px('#23252f', x, h - 10, 5, 9); a.drum(cx, 34, h - 12, 18, 20, (k) => (k < 0.08 ? '#5d6272' : k > 0.44 && k < 0.5 ? '#2b2e3a' : k > 0.92 ? '#5d6272' : '#474b5b'), { curve: 0.2 }); a.oval(cx, 34, 20, 5, '#2b2e3a').oval(cx, 33, 19, 4, '#5d6272');
  a.px('#16171f', cx - 11, 48, 22, 18).px('#2a1410', cx - 9, 50, 18, 14).px(BRASS, cx + 9, 56, 4, 3); a.meta = { fire: [cx - 9, 50, 18, 14] }; for (let k = 0; k < 4; k++) a.px('#16171f', cx - 6 + k * 4, 50, 1, 14);
  a.oval(cx + 7, 27, 8, 6, '#b3572e').oval(cx + 5, 25, 4, 3, '#e8976a').px('#8a3f20', cx - 3, 25, 4, 2).px('#3a2618', cx + 2, 16, 11, 2).px('#3a2618', cx + 1, 17, 2, 5).px('#3a2618', cx + 12, 17, 2, 5);
};
const drawCase = (a, w, h) => {                               // a model of the coaster in a glass case
  a.rect(3, h - 22, w - 6, 21, (x, y) => panelled(DARK, 3, 21)(x - 3, y - h + 22, w - 6)); a.px('#b98a58', 1, h - 25, w - 2, 5).px('#e0b987', 1, h - 25, w - 2, 1); a.rect(4, 4, w - 8, h - 29, (x, y) => ((x - y + 200) % 46 < 5 ? '#cfe6ea' : y < 12 ? '#9fc4cc' : '#b0d2d8')); a.px('#dfeff2', 6, h - 34, w - 12, 8).px('#8fb8c4', 6, h - 27, w - 12, 2);
  const y = h - 38; a.poly([[14, y], [w - 20, y], [w - 10, y - 5], [w - 18, y + 9], [18, y + 9]], (x, yy) => (yy > y + 5 ? '#b0443a' : yy < y + 1 ? '#f1ece0' : '#2f5490')); a.px('#f6f1e2', 20, y - 13, 15, 13).px('#5f87a8', 22, y - 10, 11, 3).px('#e2a13a', 25, y - 19, 5, 6).px('#3f8f6a', 42, y - 5, 9, 5).px('#d8574f', 52, y - 5, 9, 5).px('#e2a13a', 62, y - 5, 9, 5).px('#4a4c5a', 74, y - 18, 1, 18).line('#4a4c5a', 74, y - 17, w - 12, y - 5).line('#4a4c5a', 74, y - 17, 56, y - 6);
  a.px('#8a5f24', 2, 2, w - 4, 3).px('#f3d27c', 2, 2, w - 4, 1); for (const x of [2, w - 5]) a.px('#8a5f24', x, 4, 3, h - 28).px('#f3d27c', x, 4, 1, h - 28); a.px('#d9b25a', w / 2 - 14, h - 15, 28, 7).px('#5a3a1c', w / 2 - 11, h - 12, 22, 1);
};
const drawRail = (x0, x1) => (a, w) => {                         // the lookout's rail, brass on turned posts, along the edge from x0 to x1
  const y = x => (yAt(EDGE, x0 + x / 2) - 104) * 2 + 2 + 4; for (let x = 0; x < w; x++) { const Y = y(x) + 30 - 32; a.px('#8a5f24', x, Y, 1, 4).px('#f3d27c', x, Y, 1, 1).px(BRASS, x, Y + 1, 1, 2).px('#5d3d25', x, Y + 14, 1, 2); }
  const n = Math.max(1, Math.round(w / 26)); for (let i = 0; i <= n; i++) { const x = Math.min(w - 6, Math.round(i * (w - 6) / n)), Y = y(x + 3) - 4; a.px('#5d3d25', x, Y, 6, 38).px('#a5774b', x + 1, Y, 2, 37).px('#7c5534', x + 3, Y, 2, 37).px(BRASS, x, Y - 4, 6, 5).px('#f7e2a0', x + 1, Y - 4, 2, 2); }
};
const drawScope = (a) => {                                   // the brass telescope on its tripod
  for (const [x, c] of [[8, '#5d3d25'], [44, '#5d3d25'], [27, '#855a37']]) a.line(c, 27, 34, x, x === 27 ? 72 : 76, 4); a.line('#a5774b', 26, 34, 8, 76, 1); a.oval(28, 34, 6, 5, '#8a5f24').oval(27, 33, 4, 3, BRASS);
  for (let i = 0; i <= 52; i++) { const x = 4 + i, y = 40 - i * 0.6, t = i < 12 ? 3 : i < 32 ? 4 : 6; for (let q = -t; q <= t; q++) a.px(q < -t * 0.35 ? '#f7e2a0' : q < t * 0.4 ? BRASS : '#8a5f24', x + q * 0.4, y + q * 0.85, 2, 1); } for (const i of [12, 32]) a.line('#5a3a1c', 2 + i, 36 - i * 0.6, 6 + i, 45 - i * 0.6, 1); a.line('#bfe3f2', 58, 3, 62, 13, 3);
};
const drawBarrel = (a, w, h) => { a.drum(16, 18, h - 7, 13, 13, (k, y, u) => (Math.abs(k - 0.2) < 0.06 || Math.abs(k - 0.8) < 0.06 ? '#5d6272' : Math.round((u + 1) * 5) % 2 ? '#96643c' : '#8a5a34'), { curve: 0.3 }); a.oval(16, 18, 13, 4, '#5d3d25').oval(16, 18, 11, 3, '#2b1c14'); for (const [x, y, c] of [[8, 4, PAPER], [14, 0, '#e2d3ac'], [19, 6, '#a9d5e6']]) a.px(shade(c, -0.3), x, y, 6, 18).px(c, x, y, 4, 18).px(shade(c, -0.5), x + 1, y, 3, 2); };
const drawRope = (a) => { for (const [y, r] of [[15, 15], [11, 14], [7, 12]]) { a.oval(18, y, r, r * 0.4, '#8a6a3e').oval(18, y - 1, r, r * 0.4, (x) => (x % 4 < 2 ? '#d9b98a' : '#c4a06c')); } a.oval(18, 5, 6, 2, '#5a4326').line('#c4a06c', 30, 16, 40, 19, 2); };
const drawFlags = (a, w, h) => {                              // the flag locker: rolled signal flags in pigeonholes
  a.rect(1, 1, w - 2, h - 2, grain('#8a5f3c', 4)).px('#d0a26c', 1, 1, w - 2, 2).px('#5d3d25', w - 4, 3, 3, h - 5); const C = ['#d8493d', '#2f5fa8', '#f2c14e', '#f6f1e2', '#3f8f6a', '#23314a']; for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const x = 5 + c * 13, y = 7 + r * 13, k = C[(r * 4 + c * 5) % 6]; a.px('#2b1c14', x, y, 11, 11); if ((r * 3 + c) % 7 === 5) continue; a.oval(x + 5.5, y + 6, 4.5, 4.5, shade(k, -0.3)).oval(x + 5, y + 5.5, 4, 4, k).px(C[(r + c * 3 + 2) % 6], x + 3, y + 5, 4, 2); }
  a.px('#4a2f1c', 1, h - 7, w - 2, 6).px('#23314a', 8, 0, 14, 2);
};
const drawCoat = (a, w, h) => {                               // oilskins and a sou'wester on a stand
  a.px('#5d3d25', w / 2 - 2, 4, 4, h - 10).px('#a5774b', w / 2 - 2, 4, 1, h - 10); for (const x of [6, w / 2 - 2, w - 10]) a.px('#5d3d25', x, h - 9, 4, 6); a.px('#5d3d25', 9, h - 11, w - 18, 4);
  a.poly([[13, 16], [25, 16], [31, 30], [31, 58], [26, 62], [9, 62], [5, 56], [6, 30]], (x, y) => (x < 11 ? '#f6d465' : x > 25 ? '#c98f22' : (x + (y >> 3)) % 9 === 0 ? '#d9a42e' : '#eab93c')).px('#a8741a', 18, 20, 1, 40).px('#8a5f24', 20, 26, 2, 2).px('#8a5f24', 20, 36, 2, 2).px('#8a5f24', 20, 46, 2, 2); a.poly([[7, 12], [29, 12], [32, 16], [4, 16]], '#d9a42e').oval(18, 9, 8, 6, '#eab93c').px('#f6d465', 12, 6, 5, 2);
};
const drawChest = (a, w, h) => {                              // a sea chest, bound in brass, somebody's labels on it
  a.poly([[8, 4], [w - 12, 4], [w - 4, 18], [2, 18]], (x, y) => (y < 7 ? '#b98a58' : (x % 13) < 1 ? '#6d4529' : '#96643c')); a.rect(2, 18, w - 8, 38, (x, y) => ((y - 18) % 12 < 1 ? '#4a2f1c' : grain('#7f5231', 3)(x, y))); a.poly([[w - 6, 18], [w - 2, 14], [w - 2, 50], [w - 6, 56]], '#4a2f1c'); a.px('#4a2f1c', 2, 18, w - 8, 3).px('#d39a62', 2, 21, w - 8, 1);
  for (const x of [10, w - 20]) a.poly([[x + 3, 4], [x + 8, 4], [x + 6, 18], [x, 18]], BRASS).px(BRASS, x, 18, 6, 38).px('#f7e2a0', x, 18, 1, 38).px('#8a5f24', x + 5, 18, 1, 38); a.px('#8a5f24', w / 2 - 7, 17, 12, 12).px('#f3d27c', w / 2 - 6, 18, 10, 9).px('#3a2618', w / 2 - 2, 21, 3, 4); a.px('#e6d3a4', 20, 34, 12, 9).px('#c94f45', 21, 36, 10, 2).px('#5fa3a4', 40, 38, 10, 10).px('#f6f1e2', 42, 41, 6, 3);
};
const drawChair = (a, w, h) => { a.rect(6, 4, w - 12, 34, (x, y) => (y < 7 ? '#c96a5a' : (x + y) % 12 === 0 ? '#8a322b' : '#a8443a')); a.poly([[8, 30], [w - 8, 30], [w - 6, 46], [6, 46]], '#c0564a').px('#d8806f', 9, 30, w - 18, 2).px('#7a2a25', 6, 46, w - 12, 8); for (const x of [1, w - 11]) a.rect(x, 22, 10, 31, (xx, y) => (y < 26 ? '#d8806f' : xx < x + 3 ? '#b84f43' : '#94382f')); for (const x of [4, w - 8]) a.px('#4a2f1c', x, h - 5, 4, 4); a.px('#e8c25a', 16, 25, 13, 9).px('#f3d27c', 16, 25, 13, 2); };

function furnish(z) {
  const P = z.room3 = {};
  P.board = piece(z, 'hm_board', BOARD.w, BOARD.h, drawBoard, BOARD.x, BOARD.y, { depth: -9, state: PUZZLES.map(p => starsFor(p.id)).join('') });
  const d = { x: 94, y: 98, w: 86, h: 64 }; P.desk = piece(z, 'hm_desk', d.w, d.h, drawDesk(d.x, d.y), d.x, d.y, { poly: DESK }); cast(z, DESK, 6, 4);
  const c = { x: 270, y: 116, w: 86, h: 78 }; P.chart = piece(z, 'hm_chart', c.w, c.h, drawChart(c.x, c.y), c.x, c.y, { poly: CHART }); cast(z, CHART, 6, 4);
  P.log = piece(z, 'hm_log', 28, 38, drawLog, 34, 142, { box: [39, 170, 18, 10] }); castBox(z, [38, 170, 20, 9]);
  P.stove = piece(z, 'hm_stove', 44, 56, drawStove, 350, 54, { box: [352, 90, 40, 18] });
  P.coat = piece(z, 'hm_coat', 18, 40, drawCoat, 16, 108, { box: [19, 142, 12, 6] }); castBox(z, [19, 142, 12, 6], 5, 2);
  P.scope = piece(z, 'hm_scope', 34, 39, drawScope, 278, 73, { box: [283, 104, 22, 7] }); castBox(z, [283, 103, 22, 7], 5, 2);
  P.case = piece(z, 'hm_case', 54, 42, drawCase, 74, 186, { box: [75, 216, 52, 12] }); castBox(z, [75, 217, 52, 11]);
  P.barrel = piece(z, 'hm_barrel', 17, 30, drawBarrel, 385, 177, { box: [386, 197, 15, 9] }); castBox(z, [386, 198, 14, 8], 5, 2);
  P.trunk = piece(z, 'hm_chest', 36, 30, drawChest, 324, 200, { box: [325, 219, 33, 10] }); castBox(z, [325, 219, 33, 11], 6, 3); P.rope = piece(z, 'hm_rope', 22, 12, drawRope, 364, 214, { box: [365, 218, 18, 7] });
  P.flags = piece(z, 'hm_flags', 23, 32, drawFlags, 381, 146, { box: [381, 167, 23, 11] });
  P.chair = piece(z, 'hm_chair', 30, 32, drawChair, 374, 108, { box: [376, 129, 27, 10] }); castBox(z, [376, 129, 24, 10], 4, 3);
  for (const [n, x0, x1] of [['l', 150, STEP.x0], ['r', STEP.x1, 322]]) piece(z, `hm_rail_${n}`, x1 - x0, 40, drawRail(x0, x1), x0, 104 - 14, { depth: 125 });
  // what moves in the view: the coaster on her lines, a sail, gulls, light on the water, the lighthouse
  const art = (k, w, h, f) => piece(z, k, w, h, f, 0, 0, { solid: false }).img; z.hmShip = art('hm_ship', 66, 22, shipArt).setPosition(215, 28).setDepth(-10.3); z.hmSail = art('hm_sail', 13, 15, sailArt).setPosition(260, 27).setDepth(-10.35); z.roomParts.length -= 2;
  z.hmSea = z.add.graphics().setDepth(-10.25); z.hmBeam = z.add.graphics().setDepth(-10.38); z.hmLive = z.add.graphics().setDepth(-8.9); z.hmFire = z.add.graphics().setDepth(110.1); z.hmSteam = z.add.graphics().setDepth(111);
  z.hmCat = z.add.image(346, 134, catTex(z, 0)).setOrigin(0.5, 1).setDepth(134); z.solids3d.push({ x: 339, y: 128, w: 14, h: 6 });
  shafts(z, [[178, 204, 74, 98], [208, 234, 74, 98], [237, 263, 74, 98], [266, 293, 74, 98]]);
  tint(z);
  // the lamps
  lamp(z, 145.5, 58, { floor: [145, 102, 1.1] }); lamp(z, 353.5, 43, { s: 0.35 });
  { const [x, y] = [105, 118]; lamp(z, x, y, { floor: [132, 148, 1.5], s: 0.6 }); } lamp(z, 290, 128, { floor: [312, 166, 1.6], s: 0.6 }); lamp(z, 372, 84, { col: 0xff9a4a, floor: [366, 122, 1.5], s: 0.7 });
  lamp(z, 208, 236, { s: 1.3, a: 0.2 });
}
// Things outside take the hour's colour too.
function tint(z) { const h = hour(), c = h === 'day' ? 0xffffff : h === 'dusk' ? 0xe0a8a4 : 0x7e8ec4; z.hmShip?.setTint(c); z.hmSail?.setTint(c); }
function draw(z, t) {
  const h = hour(), night = h === 'night', still = world.reducedMotion, sea = z.hmSea, beam = z.hmBeam;
  z.hmShip.setPosition(215, 28 + Math.round(Math.sin(t * 0.9) * 1.2) / 2); const sx = 330 - (t * 2.4 + 40) % 200; z.hmSail.setPosition(Math.round(sx * 2) / 2, 27 + Math.round(Math.sin(t * 1.3 + 1)) / 2).setVisible(!night);
  sea.clear(); for (let i = 0; i < 26; i++) { const s = Math.sin(t * 1.7 + i * 2.1); if (s < 0.2) continue; const x = 150 + (i * 47) % 170, y = 34 + (i * 13) % 26; sea.fillStyle(night ? 0x9fb4e8 : h === 'dusk' ? 0xffd9a0 : 0xffffff, (s - 0.2) * 0.8).fillRect(x, y, 1 + (i % 3), 0.5); }
  // her lights at night, and what they do to the water
  if (h !== 'day') { const x = z.hmShip.x, y = z.hmShip.y; sea.fillStyle(0xffd98a, 1).fillRect(x + 7.5, y + 3.5, 6.5, 1.5).fillRect(x + 6.5, y + 8, 1.5, 1.5).fillRect(x + 9.5, y + 8, 1.5, 1.5).fillRect(x + 12.5, y + 8, 1.5, 1.5).fillRect(x + 47, y + 1, 1, 1); for (let i = 0; i < 6; i++) { const s = Math.sin(t * 2 + i * 1.7); if (s > -0.5) sea.fillStyle(0xffd08a, 0.35).fillRect(x + 9 - s * 2, y + 21.5 + i * 1.5, 3 + s * 2, 0.5); } }
  if (!night) for (let i = 0; i < 3; i++) { const x = 330 - (t * (7 + i * 2) + i * 70) % 220, y = 20 + i * 4 + Math.sin(t * 0.8 + i) * 2, f = Math.sin(t * 7 + i * 2) > 0 ? 0.5 : -0.5; sea.fillStyle(h === 'day' ? 0x4a5a70 : 0x5a4a68, 1).fillRect(x, y, 1, 0.5).fillRect(x - 2, y - 0.5 + f, 2, 0.5).fillRect(x + 1, y - 0.5 + f, 2, 0.5); }
  // the lighthouse: a flash by day's end, a beam at night
  beam.clear(); if (h !== 'day') { const lx = VX + 135, ly = 20.5, a = still ? 2.7 : t * 0.7, k = night ? 0.5 : 0.25; for (const q of [a, a + Math.PI]) { const c = Math.cos(q), w = 90 * c; for (const [f, al] of [[9, 0.25], [5, 0.35]]) beam.fillStyle(0xfff0b8, al * k).fillTriangle(lx, ly, lx + w, ly - f + Math.sin(q) * 6, lx + w, ly + f + Math.sin(q) * 6); } beam.fillStyle(0xfff7d8, 0.9).fillCircle(lx, ly, 2 + Math.abs(Math.sin(a)) * 1.5); }
  // the tide clock's hand, dust in the light by day
  const L = z.hmLive; L.clear(); { const a = -Math.PI / 2 + t * 0.03 + 0.9, x = 372, y = 33; L.fillStyle(0x23314a, 1); for (let r = -2; r < 7; r += 0.5) L.fillRect(Math.round((x + Math.cos(a) * r) * 2) / 2 - 0.25, Math.round((y + Math.sin(a) * r) * 2) / 2 - 0.25, 1, 1); L.fillStyle(0xd9a93e, 1).fillRect(x - 0.5, y - 0.5, 1.5, 1.5); }
  if (h === 'day') for (let i = 0; i < 14; i++) { const x = 190 + (i * 37 + t * 2) % 130, y = 90 + (i * 29 + t * 3) % 80, s = Math.sin(t * 0.7 + i * 1.9); if (s > 0) L.fillStyle(0xfff6d8, s * 0.4).fillRect(x, y, 0.5, 0.5); }
  // the fire, the kettle's steam, the cat's tail
  const F = z.hmFire; F.clear(); const fx = 350 + 13, fy = 54 + 25; for (let i = 0; i < 6; i++) { const q = still ? 0.6 : 0.5 + 0.5 * Math.sin(t * (6 + i) + i * 2.3), hh = 2 + q * 4; F.fillStyle([0xe2532f, 0xf08a34, 0xffc24e][i % 3], 1).fillRect(fx + 0.5 + i * 1.4, fy + 6.5 - hh, 1.5, hh); } F.fillStyle(0xffe9a8, 0.9).fillRect(fx + 2.5, fy + 5, 3, 1.5); F.fillStyle(0x16171f, 1); for (let k = 0; k < 4; k++) F.fillRect(fx + 1.5 + k * 2, fy, 0.5, 7);
  F.fillStyle(0xffa04a, (h === 'day' ? 0.05 : 0.12) + (still ? 0 : 0.03 * Math.sin(t * 5))).fillEllipse(372, 106, 44, 12);
  const S = z.hmSteam; S.clear(); if (!still) for (let i = 0; i < 5; i++) { const k = (t * 0.35 + i / 5) % 1; S.fillStyle(0xf4f7fa, 0.4 * (1 - k)).fillCircle(369 + Math.sin(k * 5 + i) * 2.5, 66 - k * 18, 1 + k * 2.4); }
  z.hmCat.setTexture(catTex(z, Math.sin(t * 1.1) > 0.4 ? 1 : 0));
}

/* ------------------------------------------------------------------ what you can do here */
function harbourLines() {
  const n = clearedCount(), sailed = n ? `${n} of ${PUZZLES.length} jobs have sailed with two stars or more. ` : '';
  return [
    'Welcome aboard. Every ship out of this harbour carries the first slice of somebody\'s job, and nothing more.',
    'The manifest board has every job waiting. Load the crates that belong in the first sailing and leave the rest on the dock.',
    'Three piles: sails now, waits for somebody\'s yes, or not this time. Then the order. A crate loaded before the one it needs just sits there.',
    'Don\'t sail on what worked last time. The customer\'s news is different every voyage, and it moves crates.',
    'The ship leaves on a fixed day. Look for the longest chain of waits: that is your voyage, and everything else fits around it.',
    `${sailed}The chart table runs First Crate: two crates from one job, which goes first. Quick practice between sailings.`,
  ];
}
const stop = (z) => z.stopMoving();
export const HARBOUR_ROOM = roomOf({
  id: 'hm', outside: 'the quay', staff: crew(sidePlan, { pilot: [196, 104, 'up'], charts: [258, 178, 'right', 'write'], cook: [300, 222, 'down'] }), plan: PLAN, paint, furnish, draw, turned: tint,
  // the lookout's edge, but for the steps; the seat round the bay; the ladder's foot
  solids: [...[[150, STEP.x0], [STEP.x1, 322]].flatMap(([a, b]) => { const o = []; for (let x = a; x < b; x += 2) o.push({ x, y: yAt(EDGE, x + 1), w: 2, h: 8 }); return o; }), ...(() => { const o = []; for (let x = 156; x < 316; x += 2) o.push({ x, y: yAt(PLAN.back, x + 1) - 3, w: 2, h: 11 }); return o; })(), { x: 327, y: 88, w: 20, h: 9 }],
  view: (z) => view(z, 'hm', VX, 0, VW, VH, harbour),
  setup: () => loadDocks(),
  people(z) { z.bizHost = person(z, 'docks-master', 'Harbour master', 61, VALE.x, VALE.y, 'down'); },
  refresh(z) { const p = z.room3?.board; if (!p) return; const i = z.roomParts.indexOf(p); p.img.destroy(); z.roomParts.splice(i, 1); z.room3.board = piece(z, 'hm_board', BOARD.w, BOARD.h, drawBoard, BOARD.x, BOARD.y, { depth: -9, state: PUZZLES.map(q => starsFor(q.id)).join('') }); },
  hint: touch => `The Harbour Master's office. ${touch ? 'Tap' : 'Walk up to'} the manifest board for Load the Ship, or the chart table for First Crate. Walk out the door at the bottom to go back.`,
  spots: () => [
    { kind: 'harbourmaster', door: { x: 142, y: 152 }, top: VALE.y - 34 },
    { kind: 'board', door: { x: BOARD.x + BOARD.w / 2, y: 95 }, top: BOARD.y },
    { kind: 'chart', door: { x: 308, y: 184 }, top: 126 },
    { kind: 'log', door: { x: 48, y: 180 }, top: 142 },
  ],
  info(z, spot) {
    const tap = world.touch;
    if (spot.kind === 'harbourmaster') return { title: NAME, status: 'Runs the harbour and every sailing.', cls: 'done', key: tap ? 'TAP TO TALK' : 'E TO TALK' };
    if (spot.kind === 'board') return { title: 'Manifest board', status: `Load the Ship · ${totalStars()} of ${maxStars()} stars`, cls: 'ok', key: tap ? 'TAP TO PICK A JOB' : 'E TO PICK A JOB' };
    if (spot.kind === 'chart') { const d = DOCKS.drill; return { title: 'Chart table', status: d.tries ? `First Crate · best ${d.best} of ${DRILL_N}` : 'First Crate: which crate loads first?', cls: 'ok', key: tap ? 'TAP TO PLAY' : 'E TO PLAY' }; }
    return { title: 'Harbour log', status: docksLine(), cls: 'done', key: tap ? 'TAP TO READ' : 'E TO READ' };
  },
  interact(z, spot) {
    if (spot.kind === 'harbourmaster') { z.talk(z.bizHost, harbourLines(), 'docks-master', NAME); return; }
    if (spot.kind === 'board') { sfx('paper'); stop(z); bus.emit('hud:docks', { view: 'jobs' }); return; }
    if (spot.kind === 'chart') { sfx('paper'); stop(z); bus.emit('hud:docks', { view: 'drill' }); return; }
    sfx('paper');
    const n = clearedCount();
    world.hud?.say(z, z.room3.log.img, { key: 'biz-note', name: 'Harbour log', text: n ? `${n} of ${PUZZLES.length} jobs sailed with two stars or more, ${totalStars()} of ${maxStars()} stars in all. ${DOCKS.drill.tries ? `Best First Crate run: ${DOCKS.drill.best} of ${DRILL_N}.` : 'No First Crate runs logged yet.'}` : 'No sailings logged yet. The first job on the manifest board is a gentle one.' });
  },
});
