// Inside the Switch House (Integration Yard), scenes/room-kit.js: a railway signal cabin. You come in on the slate floor
// of the relay room; at the back two flights of steps go up to the operating floor, where a long frame of coloured levers
// stands under windows that look out on the yard, and a train goes by now and then. Between the windows hangs the track
// diagram: the real roads of the Yard (world/yardmap.js) with a lamp for every wagon, lit once you have met its system, red while it carries a red card.
// Cables run from the console under steel plates in the floor to everything else. Stations: Juno Okafor at her post, the
// console (the Yard and your rank), the patch panel (Map the Fields), the big night clock (Night Run), the log printer
// (Log Detective) and the service log cabinet.
import { bus } from '../bus.js';
import { world } from '../world/state.js';
import { sfx } from '../audio/audio.js';
import { shade } from '../world/util.js';
import { textWidth } from '../world/pixelfont.js';
import { SYSTEMS, YARD, loadYard, yardLine, rankOf, metCount, levelOf, redOf, reds, ROUND_STARS, LOG_N } from '../core/yard.js';
import { ROADS, roadY, wagonAt, WAGON_X } from '../world/yardmap.js';
import { vboards, boards, bricks } from './side-art.js';
import { shunterTex, parkedTex, smallTex } from './art-yard.js';
import { crew, roomOf, paintShell, planks, prism, panelled, grain, sign, papers, wallLamp, piece, cast, castBox, person, lamp, view, shafts, hour, yAt, H, RW, CX } from './room-kit.js';
import sidePlan from '../floors/side/yard.js';
import { LIT } from '../world/lit.js';

const NAME = 'Juno Okafor, switch operator';
const CUSTARD = '#e2d6b2', BLOOD = '#7d3b34', BRASS = '#d9a93e', IRON = '#4a4e5e', ORANGE = '#f08a4b', PAPER = '#f6f0de';

const PLAN = {
  H: 74,
  back: [[12, 112], [60, 112], [60, 80], [318, 80], [340, 102], [404, 102]],
  front: [[12, 222], [32, 242], [346, 242], [404, 198]],
  windows: [{ seg: 2, u0: 16, u1: 168, v0: 24, v1: 88, bars: [0.25, 0.5, 0.75], rails: [0.3], frame: '#efe6cc' }, { seg: 2, u0: 362, u1: 498, v0: 24, v1: 88, bars: [0.333, 0.667], rails: [0.3], frame: '#efe6cc' }, { seg: 3, u0: 10, u1: 51, v0: 24, v1: 88, rails: [0.3], frame: '#efe6cc' }],
  sills: [[58, 92], [110, 144], [262, 296], [310, 338]],
};
// The operating floor: from the wall out to a line that turns up to the right; two flights of steps.
const EDGE = [[60, 130], [76, 142], [232, 142], [292, 98], [292.1, 80]], STEPS = [[84, 116], [194, 226]], UP = x => (x >= 60 && x < 292 ? yAt(EDGE, x) : 0);
const FRAME = { x: 70, y: 50, w: 168, h: 48 }, DIAG = { x: 148, y: 12, w: 90, h: 42 }, CLOCK = { x: 36, y: 64, r: 20 }, PATCH = { x: 345, y: 36, w: 54, h: 50 };
const CONSOLE = { x: 126, y: 112, w: 58, h: 30 }, JUNO = { x: 210, y: 116 };
// The cable channels in the floor, console to panel, printer and cabinet (world units).
const RUNS = [[[155, 152], [155, 168], [300, 168], [352, 122], [372, 122], [372, 104]], [[155, 168], [122, 168], [122, 180]], [[300, 168], [388, 168], [388, 178]]];
const WIRES = ['#e06e5a', '#4fb0c6', '#f2c14e', '#6cc48a'];

/* ------------------------------------------------------------------ the shell */
const brick = bricks(['#8f4f40', '#844737', '#99584a', '#7c4234'], '#5d3229', 12, 6), cream = vboards([CUSTARD, '#ddd0aa', '#e7dcba'], 12), dado = vboards([BLOOD, '#76372f', '#84413a'], 12);
function wall(u, v, seg, q, len) {
  if (v < 6) return v ? (v === 5 ? '#4a2a24' : '#8a4a3e') : '#b06a58';
  if (v > 140) return v === 141 ? '#5d6272' : '#2b2e3a';
  if (seg === 0 || seg === 4) { if (v > 95 && v < 100) return v === 96 ? '#f2e8cc' : v === 99 ? '#8f8567' : '#d8cba6'; return v < 98 ? brick(u, v) : dado(u, v); }
  if (v >= 98) return v < 100 ? '#f6edd2' : v < 103 ? '#b8ab86' : v === 103 ? '#4a221d' : dado(u, v);
  if (q < 5 || q > len - 5) return shade(CUSTARD, q > 4 ? -0.28 : -0.08);
  return cream(u, v);
}
const deck = planks('#a87c50', '#9b7045', 12, 21);
function slate(x, y) {                                       // slate flags, worn pale where people walk
  const r = Math.floor(y / 26), f = y - r * 26, xx = x + (r % 2) * 22 + (H(r, 9) % 9), k = Math.floor(xx / 44), g = xx - k * 44, q = H(k, r * 5 + 2), c = shade(q % 3 ? '#535a70' : q % 2 ? '#4b5167' : '#5b6278', ((q >> 5) % 5 - 2) * 0.025);
  if (f === 25 || g === 43) return '#343849'; if (f === 0 || g === 0) return shade(c, 0.16); if (f === 24) return shade(c, -0.14);
  const w = ((x / 2 - CX) / 46) ** 2 + ((y / 2 - 200) / 40) ** 2, n = H(x >> 2, y); if (n % 61 === 0) return shade(c, 0.1); if (n % 53 === 0) return shade(c, -0.12); if (q % 11 === 0 && Math.abs(g - f * 0.8 - 9) < 1 && f > 5) return shade(c, -0.25); return w < 1 && n % 5 === 0 ? shade(c, 0.05) : c;
}
function floor(x, y) {
  const X = x / 2, Y = y / 2, e = UP(X);
  if (Y < e) { const d = e * 2 - y; return d < 6 ? (d < 2 ? '#fff0b0' : ((x + y) >> 3) % 2 ? '#e9b93c' : '#e2ac30') : d < 8 ? '#6d4a2d' : deck(x, y); }     // a painted edge, so nobody steps off it
  if (e && Y < e + 9) { const v = y - e * 2, sl = X > 232; return v < 1 ? '#3a2018' : v > 16 ? '#241612' : (x + (v > 8 ? 9 : 0)) % 18 < 1 || v === 8 ? '#4a2a22' : shade('#8a4a3c', sl ? -0.02 : X < 76 ? -0.3 : -0.16); }
  if (e && Y < e + 13) return shade(slate(x, y), -0.3 + (Y - e - 9) * 0.05);
  return slate(x, y);
}
function channel(a) {                                       // the cable channels: a steel frame, wires under a run of open grating
  const seg = (f) => { for (const R of RUNS) for (let i = 0; i + 1 < R.length; i++) { const [x0, y0] = R[i], [x1, y1] = R[i + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2), h = Math.abs(x1 - x0) > Math.abs(y1 - y0) * 0.2; for (let k = 0; k <= n; k++) f((x0 + (x1 - x0) * k / n) * 2, (y0 + (y1 - y0) * k / n) * 2, h, k, i); } };
  seg((x, y) => a.px('#23252f', x - 8, y - 8, 17, 17)); seg((x, y) => a.px('#8c93a6', x - 7, y - 7, 15, 15)); seg((x, y) => a.px('#5d6375', x - 6, y - 6, 14, 14)); seg((x, y) => a.px('#1b1d28', x - 5, y - 5, 11, 11));
  WIRES.forEach((c, j) => seg((x, y) => a.px(shade(c, -0.36), x - 4 + j * 2.6, y - 4 + j * 2.6, 1.5, 1.5))); seg((x, y, h, k) => { if (k % 9 < 2) (h ? a.px('#5d6375', x, y - 5, 1, 11) : a.px('#5d6375', x - 5, y, 11, 1)); });
  for (const R of RUNS) for (const [x, y] of R.slice(1, -1)) { a.px('#23252f', x * 2 - 10, y * 2 - 10, 21, 21).px('#7d8397', x * 2 - 9, y * 2 - 9, 19, 19).px('#a9afbf', x * 2 - 9, y * 2 - 9, 19, 1); for (let k = 0; k < 16; k += 4) for (let q = 0; q < 16; q += 4) a.px('#666c80', x * 2 - 7 + k + (q % 8 ? 2 : 0), y * 2 - 7 + q, 2, 1); for (const s of [-7, 6]) for (const t of [-7, 6]) a.px('#2b2e3a', x * 2 + s, y * 2 + t, 2, 2); }
}
function paint(a) {
  paintShell(a, PLAN, { wall, floor, cap: '#51362f', trim: ORANGE, door: '#3c6db0' });
  // the walked way from the door to the steps, between worn yellow lines; a mat for the stove
  for (let y = 322; y < 478; y++) for (const [x0, k] of [[384, 1], [452, 2]]) { const x = x0 + Math.round(Math.sin((y - 322) / 156 * Math.PI) * -7); if (H(y >> 2, k) % 7 && !(y > 326 && y < 350)) a.px(H(y >> 1, k + 3) % 5 ? '#c9a03a' : '#a98a48', x, y, 4, 1); }
  a.rect(26, 352, 112, 62, (x, y) => { const e = Math.min(x - 26, 137 - x, y - 352, 413 - y); return e < 2 ? '#5a221d' : e < 5 ? '#d9b46a' : e < 7 ? '#5a221d' : (Math.abs((x - 82) % 22) + Math.abs((y - 383) % 22)) % 22 < 3 ? '#d9b46a' : (x + y) % 3 ? '#8f3a32' : '#86352e'; }); for (let y = 353; y < 413; y += 4) a.px('#d9b46a', 138, y, 4, 2);
  channel(a);
  for (const [x0, x1] of STEPS) { const X = x0 * 2, w = (x1 - x0) * 2, y = 284; a.px('rgba(16,14,28,0.35)', X + 5, y + 32, w + 2, 8); for (const [dy, h, g] of [[1, 12, 0], [18, 10, 4]]) { a.rect(X - g, y + dy, w + g * 2, h, (x, yy) => shade(deck(x, yy + dy), dy > 5 ? -0.1 : -0.03)); a.px('#fff0b0', X - g, y + dy + h - 3, w + g * 2, 1).px('#e2ac30', X - g, y + dy + h - 2, w + g * 2, 2).px('#5a2f27', X - g, y + dy + h, w + g * 2, 6).px('#241612', X - g, y + dy + h + 5, w + g * 2, 1); } }
  // a rubber mat along the levers, worn by a century of feet
  a.rect(148, 200, 320, 18, (x, y) => (y < 201 ? '#6a6f80' : (x + (y >> 1) * 3) % 6 < 1 ? '#23252f' : '#363a48')); a.px('rgba(16,12,20,0.3)', 148, 218, 322, 2);
  // the night clock's plate, the panel's plate; a semaphore arm hung up over the panel; lamps
  sign(a, 'NIGHT CLOCK', 73, 180, { bg: '#23314a', pad: 4, trim: '#efe6cc' });
  { const x = 700, y = 73 - 13; a.px('#5a1f1a', x, y - 1, 84, 12).px('#d8493d', x + 1, y, 82, 9).px('#f08a7c', x + 1, y, 82, 1).px('#f6f1e2', x + 12, y, 10, 9).px('#23252f', x + 72, y - 3, 15, 15).px('#c94f45', x + 74, y - 1, 5, 5).px('#6cc48a', x + 80, y + 5, 5, 5); }
  wallLamp(a, 130, 62);
  // the block shelf under the right-hand windows: three instruments and their bells
  { a.px('#4a2f1c', 486, 144, 140, 9).px('#b98a58', 487, 144, 138, 5).px('#e0b987', 487, 144, 138, 1); for (const x of [500, 600]) a.px('#4a2f1c', x, 153, 6, 10); for (let i = 0; i < 3; i++) { const x = 492 + i * 44; a.px('#3a2217', x, 110, 26, 34).px('#8f5b3c', x + 1, 111, 24, 32).px('#c08a58', x + 1, 111, 24, 1).px('#c08a58', x + 1, 111, 1, 32).oval(x + 13, 124, 9, 9, '#8a5f24').oval(x + 13, 124, 8, 8, '#f6efd8').px('#c94f45', x + 6, 120, 4, 3).px('#4f9a62', x + 17, 120, 4, 3).px('#23252f', x + 8, 137, 10, 4).px(BRASS, x + 9, 138, 8, 2); a.oval(x + 34, 141, 6, 6, '#8a5f24').oval(x + 33, 139, 5, 5, BRASS).px('#f7e2a0', x + 30, 136, 3, 2).px('#4a2f1c', x + 28, 143, 12, 2); } }
}

/* ------------------------------------------------------------------ the yard outside */
const VX = 64, VW = 280, VH = 70, GROUND = 63;
function yard(a, when, season) {
  const W = VW * 2, day = when === 'day', night = when === 'night', winter = season === 'winter', N = (d, k, n) => (day ? d : night ? n : k);
  N(['#8cc6e8', '#a6d4ee', '#c2e2f2', '#ddeef2'], ['#74639a', '#b8788e', '#e59c78', '#f6c483'], ['#1b2551', '#223163', '#2c3e75', '#3a4f88']).forEach((c, i) => a.px(c, 0, 10 + i * 13, W, 15)); a.px(N('#8cc6e8', '#74639a', '#141b3b'), 0, 0, W, 11);
  if (night) { for (let i = 0; i < 50; i++) a.px(i % 5 ? '#8fa3cf' : '#ffffff', H(i, 3) % W, 24 + H(i, 8) % 26, 1, 1); a.oval(430, 38, 7, 7, '#f3efd8').oval(426, 36, 6, 6, '#fffbe9'); }
  for (const [x, y, s] of [[50, 32, 1], [150, 40, 0.7], [390, 34, 0.9], [500, 42, 0.8]]) { const [c, d] = N(['#ffffff', '#dcebf4'], ['#ffd9b0', '#d98f86'], ['#33446f', '#2a3a63']); a.oval(x, y + 2, 20 * s, 4 * s, d).oval(x - 7 * s, y - 2 * s, 9 * s, 5 * s, c).oval(x + 5 * s, y - 4 * s, 10 * s, 6 * s, c).oval(x, y + 1, 18 * s, 3 * s, c); }
  // the woods over the yard, conifers and round crowns
  const wood = N({ summer: ['#2f6b3c', '#3f8a48', '#5aa656'], spring: ['#3a7a44', '#5a9e50', '#86c064'], fall: ['#7a4a2a', '#b0672e', '#d9943e'], winter: ['#4d6b5c', '#9fb4bd', '#eef3f8'] }[season], ['#3d3a58', '#57486a', '#7a5a72'], ['#141f38', '#1b2a48', '#24365a']);
  for (let i = 0; i < 90; i++) { const x = i * 6.4 - 4, h = 12 + H(i, 3) % 12, y = GROUND; if (H(i, 5) % 3) for (let k = 0; k < h; k++) { const w = (k % 5) * 0.5 + k * 0.32; a.px(wood[0], x - w, y - h + k, w * 2 + 1, 1).px(k % 5 < 2 ? wood[2] : wood[1], x - w, y - h + k, w, 1); } else a.oval(x, y - h * 0.6, 7, 7, wood[0]).oval(x - 1, y - h * 0.6 - 1, 5, 5, wood[1]).oval(x - 2, y - h * 0.6 - 3, 3, 2, wood[2]); }
  // the roundhouse on the left, the water tower on the right, a semaphore
  const T = (c) => N(c, shade(c, -0.22), shade(c, -0.62)), glow = N('#22202b', '#ffb866', '#ffcf80');
  { const x = 26; a.poly([[x, 48], [x + 12, 38], [x + 108, 38], [x + 120, 48]], T(winter ? '#e8eef5' : '#6f7787')).rect(x + 2, 48, 116, 20, (xx, y) => T(bricks(['#8f5a4b', '#865345'], '#5f3a30', 8, 4)(xx, y))); for (let i = 0; i < 5; i++) a.px(T('#cdbf9f'), x + 7 + i * 22, 50, 16, 18).px(glow, x + 9 + i * 22, 53, 12, 15); for (let i = 0; i < 3; i++) a.px(T('#4a4f5e'), x + 24 + i * 32, 32, 7, 7); }
  { const x = 474; for (const s of [0, 22]) a.px(T('#5d6272'), x + s, 46, 3, 24); a.line(T('#5d6272'), x, 48, x + 24, 66).line(T('#5d6272'), x + 24, 48, x, 66); a.rect(x - 5, 28, 35, 19, (xx) => T((xx - x) % 6 === 0 ? '#6d4529' : xx < x + 6 ? '#a8714a' : xx > x + 20 ? '#7a4d30' : '#956543')).poly([[x - 8, 28], [x + 12, 18], [x + 33, 28]], T(winter ? '#eef3f8' : '#565a70')); }
  { const x = 556; a.px(T('#e9e6dc'), x - 40, 30, 3, 40).px(T('#d8493d'), x - 56, 33, 17, 6).px(N('#6cc48a', '#8cf0a8', '#8cf0a8'), x - 38, 33, 3, 3); }
  // ballast, two roads, a platform edge right under the glass
  const G = N(winter ? ['#d5dbe2', '#b6bcc6', '#eef2f7'] : ['#8a8178', '#6f675f', '#a39a8f'], ['#6d5a68', '#574a5a', '#86707a'], ['#2a3150', '#222843', '#363f62']); a.rect(0, GROUND, W, 90, (x, y) => { const n = H(x >> 1, y); return n % 7 === 0 ? G[2] : n % 4 === 0 ? G[1] : G[0]; });
  for (const [y, g, k] of [[69, 5, 9], [84, 9, 15]]) { for (let x = 0; x < W; x += k) a.px(k > 9 ? T('#5a4334') : G[1], x, y - 2, k * 0.55, g + 7).px(k > 9 ? T('#7a5c48') : G[1], x, y - 2, k * 0.55, 1); for (const q of [0, g]) a.px('#23252f', 0, y + q + 1, W, 1 + (k > 9)).px(N('#dfe3ea', '#e8c0a0', '#7f8fc0'), 0, y + q, W, 1); } a.px(T('#d9d0ba'), 0, 104, W, 6).px(T('#eab93c'), 0, 106, W, 2).px(T('#a99f8c'), 0, 110, W, 40);
  if (night) for (const x of [96, 250, 400]) { a.oval(x, 58, 12, 9, 'rgba(255,196,110,0.18)').oval(x, 58, 6, 5, 'rgba(255,214,140,0.4)').px('#ffe9b0', x - 2, 55, 4, 5); }
}

/* ------------------------------------------------------------------ the furniture */
const N_LEVER = 22, KIND = 'RYRBBUBBRRWBBURBBWRRYR', LCOL = { R: '#d8493d', Y: '#f2c14e', B: '#2f3342', U: '#3f74c4', W: '#f1ece0' }, PULLED = new Set([2, 5, 9, 16]), LIVE = [3, 4, 14];
const leverX = i => 9 + i * 14.6;
function lever(a, x, foot, c, down) {                         // standing, or pulled over toward you
  const hi = down ? 30 : 58, y = foot - hi, dx = down ? 0 : 0; a.px('#16171f', x - 1 + dx, y + 4, 7, hi - 4).px(c, x + dx, y + 4, 5, hi - 6).px(shade(c, 0.32), x + dx, y + 4, 1, hi - 6).px(shade(c, -0.3), x + 3 + dx, y + 4, 2, hi - 6);
  a.px('#16171f', x - 1, y - 12, 7, 17).px('#c4cad6', x, y - 11, 5, 15).px('#ffffff', x, y - 11, 1, 15).px('#7d8397', x + 4, y - 11, 1, 15); a.px('#16171f', x + 5, y - 2, 3, 12).px('#aab0be', x + 6, y - 1, 1, 10); if (down) a.px('#f7e2a0', x, y - 12, 5, 1);
}
const drawFrame = (a, w, h) => {
  a.rect(0, h - 22, w, 21, (x, y) => (y < h - 20 ? '#8c93a6' : y < h - 14 ? '#5d6375' : (x % 42) < 1 ? '#23252f' : (x % 42) === 1 ? '#5d6375' : '#3f4353')).px('#23252f', 0, h - 14, w, 1);
  a.px('#2b2e3a', 0, h - 20, w, 6); for (let i = 0; i < N_LEVER; i++) { const x = leverX(i); a.px('#16171f', x - 1, h - 20, 7, 6).px('#e8c25a', x - 1, h - 11, 7, 6).px('#8a5f24', x - 1, h - 6, 7, 1).px('#3a2618', x + 1, h - 9, 1 + (i % 3), 2); if (!LIVE.includes(i)) lever(a, x, h - 16, LCOL[KIND[i]], PULLED.has(i)); }
  for (const x of [0, w - 5]) a.px('#5d6375', x, h - 26, 5, 24).px('#aab0be', x, h - 26, 1, 24); a.px('#8a5f24', 0, h - 3, w, 2);
};
// the diagram's own small map of the Yard: tiles to art px
const MX = x => 8 + (x - 3) * 4.55, MY = y => 21 + (y - 3) * 2.75;
const drawDiagram = (a, w, h) => {
  a.px('#23140f', 0, 0, w, h).px('#8a5f3c', 1, 1, w - 2, h - 2).px('#c08f5c', 1, 1, w - 2, 2).px('#5d3d25', 1, h - 3, w - 2, 2).px('#101722', 5, 15, w - 10, h - 20).px('#16212f', 6, 16, w - 12, h - 22); for (let x = 12; x < w - 8; x += 12) a.px('#1b2938', x, 16, 1, h - 22); for (let y = 22; y < h - 6; y += 12) a.px('#1b2938', 6, y, w - 12, 1);
  const t = 'SWITCH HOUSE', tw = textWidth(t, 2); a.text(t, (w - tw) / 2, 3, '#f7ecd0', 2); a.px(ORANGE, 8, 8, (w - tw) / 2 - 14, 2).px(ORANGE, (w + tw) / 2 + 6, 8, (w - tw) / 2 - 14, 2);
  a.oval(MX(8), MY(7), 9, 8, '#c9d2de').oval(MX(8), MY(7), 7, 6, '#16212f').px('#c9d2de', MX(8) - 8, MY(7) - 1, 16, 2); for (let i = 0; i < 5; i++) a.px('#7d8aa0', MX(4.2) + i * 7, MY(3) - 1, 5, 6);
  for (const [id, x0, x1, c] of [['siding', ROADS.siding[0][0], 38.6, '#7d8aa0'], ['top', 10.4, 39.6, '#e9d9a0'], ['loop', 17.4, 38.6, '#7d8aa0'], ['bottom', 13.8, 39.6, '#e9d9a0']]) for (let x = MX(x0); x < MX(x1); x++) { const X = 3 + (x - 8) / 4.55; const y = MY(roadY(id, X)), gap = Math.floor(x) % 23 === 0; a.px('#05070c', x, y - 1, 1, 5).px(gap ? '#05070c' : c, x, y, 1, 3); }
  a.px('#f08a4b', MX(20), MY(13), 24, 7).px('#5a2f1c', MX(20) + 1, MY(13) + 1, 22, 5).text('HERE', MX(20) + 5, MY(13) + 1, '#ffe2a0'); a.px('#7d8aa0', MX(35), MY(19), 3, 13).px('#7d8aa0', MX(37.4), MY(19), 3, 13);
  let i = 0; WAGON_X.forEach((row, r) => row.forEach(c => { const s = SYSTEMS[i++]; if (!s) return; const p = wagonAt(r, c), on = levelOf(s.id) > 0, bad = !!redOf(s.id), x = MX(p.x / 16), y = MY(roadY(r ? 'bottom' : 'top', p.x / 16)) - 5; a.px('#05070c', x - 5, y - 5, 11, 8).px(bad ? '#a8331f' : on ? '#e09a2c' : '#4b5b7a', x - 4, y - 4, 9, 6).px(bad ? '#f0604e' : on ? '#ffd76a' : '#263248', x - 3, y - 3, 7, 4); if (on) a.px('#fff7d6', x - 3, y - 3, 3, 2); }));
};
const drawClock = (a, w) => {                                // the night clock: noon to noon, the dark hours marked in blue
  const c = w / 2; a.oval(c + 3, c + 4, c - 4, c - 4, 'rgba(16,12,20,0.4)').oval(c, c, c - 2, c - 2, '#1d1f2a').oval(c, c, c - 3, c - 3, '#4a4e5e').oval(c - 1, c - 1, c - 5, c - 5, '#8c93a6').oval(c, c, c - 7, c - 7, '#23252f').oval(c, c, c - 9, c - 9, (x, y) => { const r = Math.hypot(x - c, y - c), an = Math.atan2(y - c, x - c); return r > c - 15 ? (an > -2.7 && an < 0 ? '#2c4d86' : '#dfd6bc') : '#f8f2dc'; });
  for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6 - Math.PI / 2, q = i % 3 === 0; a.line('#23252f', c + Math.cos(t) * (c - 17), c + Math.sin(t) * (c - 17), c + Math.cos(t) * (c - (q ? 25 : 21)), c + Math.sin(t) * (c - (q ? 25 : 21)), q ? 3 : 2); } a.oval(c - 1, c + 14, 5, 5, '#2c4d86').oval(c + 1, c + 12, 4, 4, '#f8f2dc'); for (let i = 0; i < 4; i++) a.px('#fff', c - 14 + i * 9, 16 + (i % 2) * 3, 1, 1); a.px('#1d1f2a', c - 6, 0, 12, 4);
};
const drawPatch = (a, w, h) => {                              // the patch panel: rows of jacks, wires between them, a shelf of spares
  a.px('#1d1f2a', 0, 0, w, h).px('#6d7184', 1, 1, w - 2, h - 2).px('#a9afbf', 1, 1, w - 2, 1).px('#a9afbf', 1, 1, 1, h - 2).px('#3f4353', w - 3, 2, 2, h - 4).px('#343847', 5, 5, w - 10, h - 23).px('#23252f', 5, 5, w - 10, 1);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 10; c++) { const x = 10 + c * 9.2, y = 13 + r * 13; if (c % 5 === 0) a.px('#e9e0c8', x - 1, y - 6, 34, 3).px('#8d8773', x + 1, y - 5, 18 + (r * 7 % 9), 1); a.oval(x + 2, y + 1, 3, 3, '#d9a93e').oval(x + 2, y + 1, 2, 2, '#0d0e14'); }
  const J = (c, r) => [12 + c * 9.2, 14 + r * 13], wire = (col, p, q, d) => { const [x0, y0] = J(...p), [x1, y1] = J(...q); a.sag(shade(col, -0.55), x0, y0 + 1, x1, y1 + 1, d, 3).sag(col, x0, y0, x1, y1, d, 2); for (const [x, y] of [[x0, y0], [x1, y1]]) a.px('#16171f', x - 2, y - 3, 6, 6).px(col, x - 1, y - 2, 4, 4).px(shade(col, 0.4), x - 1, y - 2, 2, 1); };
  wire(WIRES[0], [0, 0], [6, 1], 9); wire(WIRES[1], [2, 2], [8, 3], 7); wire(WIRES[2], [3, 0], [9, 2], 10); wire(WIRES[3], [1, 3], [5, 4], 5); wire('#c78ad0', [5, 2], [1, 1], 8); wire('#f1ece0', [7, 0], [4, 3], 4);
  a.px('#4a4e5e', 3, h - 17, w - 6, 13).px('#8c93a6', 3, h - 17, w - 6, 1); const l = 'PATCH PANEL', tw = textWidth(l, 2); a.px('#1d1f2a', (w - tw) / 2 - 4, h - 16, tw + 8, 12).text(l, (w - tw) / 2, h - 15, '#ffe2a0', 2);
};
const drawConsole = (a, w, h) => {                            // the console: a steel desk with a sloping top, dials, keys and a screen
  a.rect(3, 30, w - 6, h - 31, (x, y) => (y < 32 ? '#23252f' : (x - 3) % 36 < 2 ? '#343847' : (x - 3) % 36 === 2 ? '#7d8397' : y > h - 6 ? '#343847' : '#565c70')); for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) a.px('#3a3e4d', 13 + i * 36, 38 + k * 4, 18, 2);
  a.poly([[8, 8], [w - 8, 8], [w - 1, 31], [1, 31]], (x, y) => (y < 10 ? '#c9ced8' : y > 28 ? '#5d6375' : '#8c93a6')); a.px(ORANGE, 1, 31, w - 2, 2);
  a.poly([[40, 2], [77, 2], [79, 24], [38, 24]], '#1d1f2a').poly([[42, 4], [75, 4], [77, 21], [40, 21]], '#123428'); for (let k = 0; k < 4; k++) a.px('#7fe0a8', 45, 7 + k * 4, [20, 13, 24, 9][k], 1); a.px('#c9ffe0', 45 + 11, 19, 3, 2);
  for (const [x, c] of [[14, '#d8574f'], [21, '#f2c14e'], [28, '#6cc48a'], [84, '#4fb0c6'], [91, '#f2c14e']]) a.px('#23252f', x, 13, 5, 5).px(c, x + 1, 13, 3, 3).px('#23252f', x - 1, 22, 6, 5).px('#e9e0c8', x, 22, 4, 3); a.oval(102, 19, 5, 5, '#1d1f2a').oval(102, 19, 4, 4, '#f8f2dc').px('#d8493d', 102, 16, 1, 4);
};
const drawPrinter = (a, w, h) => {                            // the log printer: a teleprinter on its table, paper running over the back and down to the floor
  for (const x of [4, w - 9]) a.px('#3a2217', x, 44, 6, h - 46).px('#8f5b3c', x + 1, 44, 2, h - 46); a.px('#4a2f1c', 6, h - 14, w - 12, 3); a.px('#3a2217', 0, 38, w, 8).px('#a5774b', 1, 38, w - 2, 4).px('#d8b27c', 1, 38, w - 2, 1).px('#5d3d25', 1, 42, w - 2, 3);
  a.px('#d8cfae', 24, 2, 38, 18).px(PAPER, 24, 2, 36, 18); for (let k = 0; k < 7; k++) a.px(k === 4 ? '#c94f45' : '#8b93a8', 28, 4 + k * 2.2, [22, 15, 26, 12, 24, 18, 9][k], 1);
  a.poly([[14, 18], [w - 14, 18], [w - 6, 40], [6, 40]], (x, y) => (y < 20 ? '#a8d0b8' : y > 37 ? '#2f5a49' : x < 22 ? '#6fa68a' : '#4f8a6e')).px('#23252f', 22, 18, 42, 4).px('#8c93a6', 18, 16, 50, 3).px('#e9ecf2', 18, 16, 50, 1); for (const x of [14, 68]) a.px('#23252f', x, 15, 5, 5); for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) a.px('#23392f', 20 + c * 5 - r, 26 + r * 4, 4, 3).px('#e9e0c8', 20 + c * 5 - r, 26 + r * 4, 3, 2);
};
const drawPaper = (a, w, h) => {                              // what it has printed since midnight, folded in heaps on the floor
  const f = (x, y, ww, hh, k) => { a.poly([[x, y], [x + ww, y + k], [x + ww - 3, y + hh + k], [x - 3, y + hh]], (xx, yy) => (Math.floor((xx - x + yy) / 13) % 2 ? '#efe7d0' : PAPER)); for (let i = 3; i < hh - 1; i += 3) a.px((i + x) % 5 === 0 ? '#c94f45' : '#a4abbb', x + 4, y + i + k * 0.4, ww - 12 - H(i, x) % 12, 1); a.px('#cfc5a6', x - 3, y + hh, ww, 1); };
  f(8, 6, 36, 12, 3); f(28, 15, 40, 13, -3); f(5, 23, 38, 11, 2); void w; void h;
};
const drawCabinet = (a, w, h) => {                             // the service log: a blue steel cabinet, a card on every drawer
  a.rect(1, 9, w - 2, h - 10, (x) => (x < 4 ? '#6f9ad8' : x > w - 6 ? '#274a80' : '#3c6db0')); a.poly([[4, 1], [w - 4, 1], [w - 1, 9], [1, 9]], '#7ba6e0').px('#a9c8f0', 4, 1, w - 8, 1); for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) { const x = 6 + c * 25, y = 13 + r * 17; a.px('#23406e', x, y, 23, 15).px('#4a7cc2', x + 1, y + 1, 21, 13).px('#7ba6e0', x + 1, y + 1, 21, 1); if (r * 2 + c < 9) a.px('#f6f0de', x + 5, y + 4, 13, 5).px('#8b93a8', x + 7, y + 6, 8, 1); a.px('#23252f', x + 8, y + 11, 7, 2).px('#e8c25a', x + 8, y + 10, 7, 2); }
  a.px('#8a5f24', 9, -1, 18, 4); a.px('#c94f45', 11, 0, 14, 2);
};
const drawStove = (a, w, h) => {                               // the stove, its pipe bent into the wall, the kettle on
  a.rect(18, 8, 8, 26, x => (x < 20 ? '#6d7184' : x > 23 ? '#23252f' : '#3b3f4e')).rect(0, 6, 26, 8, (x, y) => (y < 8 ? '#6d7184' : y > 11 ? '#23252f' : '#3b3f4e')); for (const x of [5, w - 12]) a.px('#23252f', x, h - 7, 5, 6);
  a.rect(3, 34, w - 8, h - 40, (x, y) => (y < 37 ? '#7d8397' : x < 6 ? '#5d6272' : x > w - 10 ? '#2b2e3a' : '#474b5b')).px('#23252f', 3, 37, w - 8, 2); a.px('#16171f', 11, 44, w - 24, 16).px('#2a1410', 13, 46, w - 28, 12); a.px(BRASS, w - 12, 50, 3, 5); a.oval(w - 16, 30, 8, 6, '#3f8f6a').oval(w - 18, 28, 4, 3, '#8fd0b0').px('#2f6a4e', w - 27, 28, 4, 2).px('#23252f', w - 21, 19, 11, 2).px('#23252f', w - 22, 20, 2, 5).px('#23252f', w - 11, 20, 2, 5); a.meta = {};
};
const drawReel = (a, w, h) => { const rim = (x, c) => { a.oval(x, h - 25, 13, 23, shade(c, -0.45)).oval(x - 1, h - 25, 12, 22, (xx, yy) => ((xx + 60) % 7 < 1 ? shade(c, -0.25) : yy < h - 38 ? shade(c, 0.12) : c)); }; rim(w - 16, '#8a5f3c'); a.rect(16, h - 42, w - 34, 34, (x, y) => shade(['#f08a4b', '#d9743a', '#f29c62'][(x >> 1) % 3], y < h - 34 ? 0.15 : y > h - 16 ? -0.3 : 0)); rim(16, '#a5774b'); a.oval(15, h - 25, 5, 8, '#5d3d25').oval(15, h - 25, 3, 5, '#1b1420'); for (const y of [h - 42, h - 9]) a.px('#5d6272', 13, y, 4, 3); a.sag('#f08a4b', 40, h - 12, w - 1, h - 3, 3, 2); };
const drawBuckets = (a, w, h) => {                             // fire buckets on their stand, red outside, sand in them
  a.px('#3a2217', 2, h - 10, 5, 9).px('#3a2217', w - 7, h - 10, 5, 9).px('#8f5b3c', 1, h - 15, w - 2, 5).px('#c08f5c', 1, h - 15, w - 2, 1).px('#4a2f1c', 1, h - 10, w - 2, 2);
  for (let i = 0; i < 3; i++) { const x = 11 + i * 17; a.poly([[x - 7, 8], [x + 7, 8], [x + 5, h - 15], [x - 5, h - 15]], (xx) => (xx < x - 3 ? '#f08a7c' : xx > x + 3 ? '#8f2a24' : '#d8493d')).oval(x, 8, 7, 3, '#8f2a24').oval(x, 8, 6, 2, '#d9bd86').px('#f6f1e2', x - 3, 15, 6, 5).px('#d8493d', x - 2, 16, 4, 1); for (let k = 0; k <= 12; k++) a.px('#8c93a6', x - 6 + k, 7 - Math.sin(k / 12 * Math.PI) * 6, 1, 1); }
};
const drawTable = (a, w, h) => { a.px('#3a2217', 6, 26, 5, h - 28).px('#3a2217', w - 11, 26, 5, h - 28).px('#8f5b3c', 6, 26, 2, h - 28).oval(w / 2, 20, w / 2 - 1, 10, '#3a2217').oval(w / 2, 18, w / 2 - 2, 9, (x, y) => (y < 11 ? '#c08f5c' : grain('#a5774b', 7)(x, y))); a.px('#23252f', 12, 9, 8, 9).px('#d8574f', 13, 10, 6, 7).px('#f0988c', 13, 10, 2, 7).px('#23252f', 26, 13, 8, 9).px('#4fb0c6', 27, 14, 6, 7).px('#f6f0de', 36, 12, 11, 7).px('#e2ac60', 38, 9, 7, 4); };
const drawStool = (a, w, h) => { for (const [x0, x1] of [[9, 6], [w - 10, w - 7], [w / 2, w / 2]]) a.line('#3a2217', x0, 10, x1, h - 4, 3); a.px('#8a5f24', 8, h - 12, w - 16, 2).oval(w / 2, 8, w / 2 - 2, 6, '#5a221d').oval(w / 2, 6, w / 2 - 3, 5, '#a8443a').px('#d8806f', 9, 3, 8, 1); };
const drawRail = (x0, x1) => (a, w) => {                        // the operating floor's rail: iron posts, two orange bars
  const y = x => (UP(Math.min(291.5, x0 + x / 2)) - 96) * 2; for (let x = 0; x < w; x++) { const Y = y(x); a.px('#7a3a1a', x, Y, 1, 5).px('#ffb27c', x, Y, 1, 1).px(ORANGE, x, Y + 1, 1, 2).px('#7a3a1a', x, Y + 15, 1, 3).px(ORANGE, x, Y + 15, 1, 1); }
  const n = Math.max(1, Math.round(w / 28)); for (let i = 0; i <= n; i++) { const x = Math.min(w - 5, Math.round(i * (w - 5) / n)), Y = y(x + 2) - 3; a.px('#23252f', x, Y, 5, 42).px('#6d7184', x + 1, Y, 1, 41).px('#aab0be', x, Y - 2, 5, 2); }
};

function furnish(z) {
  const P = z.room3 = {};
  boardsOf(z);
  P.frame = piece(z, 'sh_frame', FRAME.w, FRAME.h, drawFrame, FRAME.x, FRAME.y, { box: [FRAME.x, 84, FRAME.w, 14] });
  z.shLevers = LIVE.map(i => [0, 1].map(d => { const p = piece(z, `sh_lever_${KIND[i]}${d}`, 6, 48, (a, w, h) => lever(a, 2, h - 16, LCOL[KIND[i]], !!d), FRAME.x + leverX(i) / 2 - 1, FRAME.y, { solid: false, depth: 98.1 }); z.roomParts.pop(); return p.img.setVisible(!d); }));
  P.clock = piece(z, 'sh_clock', 42, 42, drawClock, CLOCK.x - 21, CLOCK.y - 21, { depth: -9 });
  P.patch = piece(z, 'sh_patch', PATCH.w, PATCH.h, drawPatch, PATCH.x, PATCH.y, { depth: -9 });
  P.console = piece(z, 'sh_console', CONSOLE.w, CONSOLE.h, drawConsole, CONSOLE.x, CONSOLE.y, { box: [CONSOLE.x + 1, 131, CONSOLE.w - 2, 11] });
  P.paper = piece(z, 'sh_paper', 36, 19, drawPaper, 124, 204, { depth: -8, solid: false });
  P.printer = piece(z, 'sh_printer', 43, 36, drawPrinter, 96, 172, { box: [97, 195, 41, 12] }); castBox(z, [98, 195, 40, 12]);
  P.cabinet = piece(z, 'sh_cabinet', 29, 42, drawCabinet, 374, 140, { box: [374, 170, 29, 12] }); castBox(z, [374, 171, 28, 11], 3, 3);
  P.stove = piece(z, 'sh_stove', 28, 38, drawStove, 13, 142, { box: [14, 168, 24, 11] }); castBox(z, [14, 168, 24, 11]);
  P.table = piece(z, 'sh_table', 27, 24, drawTable, 44, 178, { box: [46, 192, 23, 9] }); castBox(z, [47, 193, 21, 8], 5, 3);
  P.reel = piece(z, 'sh_reel', 32, 26, drawReel, 352, 188, { box: [354, 204, 27, 9] }); castBox(z, [354, 205, 27, 8], 6, 3);
  P.buckets = piece(z, 'sh_buckets', 28, 21, drawBuckets, 312, 96, { box: [313, 106, 26, 10] }); castBox(z, [313, 107, 26, 9], 5, 2);
  for (const [n, x, y, b] of [['trolley', 306, 226, [26, 8]], ['toolbox', 336, 234, [14, 6]]]) { const im = z.add.image(x, y, smallTex(z, n)).setOrigin(0.5, 1).setDepth(y), B = [x - b[0] / 2, y - b[1], b[0], b[1]]; z.solids3d.push({ x: B[0], y: B[1], w: B[2], h: B[3] }); castBox(z, B, 5, 2); z.roomParts.push({ k: n, x: im.x, y, solids: [{ x: B[0], y: B[1], w: B[2], h: B[3] }] }); }
  P.stool = piece(z, 'sh_stool', 15, 17, drawStool, 246, 100, { box: [248, 110, 11, 6] }); castBox(z, [249, 110, 10, 6], 4, 2);
  const cut = [[60, STEPS[0][0]], [STEPS[0][1], CONSOLE.x - 2], [CONSOLE.x + CONSOLE.w + 2, STEPS[1][0]], [STEPS[1][1], 292]];
  cut.forEach(([x0, x1], i) => piece(z, `sh_rail_${i}`, x1 - x0, 80, drawRail(x0, x1), x0, 76, { depth: i === 3 ? 119 : 143 }));
  // the train that goes by, on the near road
  z.shTrain = [shunterTex(z), parkedTex(z, 'tank'), parkedTex(z, 'box')].map(k => z.add.image(-200, 49, k).setOrigin(0.5, 1).setDepth(-10.3).setVisible(false)); z.shT = { x: 420, wait: 3, on: false };
  z.shLive = z.add.graphics().setDepth(-8.7); z.shFire = z.add.graphics().setDepth(180.1); z.shOver = z.add.graphics().setDepth(208.1); z.shGlow = z.add.graphics().setDepth(9001).setBlendMode(LIT);
  shafts(z, [[69, 86, 98, 70], [89, 105, 98, 70], [108, 124, 98, 70], [127, 143, 98, 70], [242, 262, 80, 96], [265, 285, 80, 96], [288, 308, 80, 96]]);
  if (world.reducedMotion) { z.shT = { x: 270, wait: 1e9, on: true }; move(z, 0); }                       // it stands at the platform instead
  tint(z);
  lamp(z, 65, 37, { floor: [70, 108, 1] }); lamp(z, 36, 64, { s: 1, col: 0xfff0c8, a: 0.75, floor: [38, 124, 1.2] }); lamp(z, 193, 33, { s: 1, col: 0xbfd8ff, a: 0.4, floor: [193, 110, 1.6] }); lamp(z, 329, 104, { s: 0.01, floor: [300, 112, 1] }); lamp(z, 155, 120, { col: 0x8cf0b8, a: 0.5, s: 0.5, floor: [155, 158, 0.9] });
  lamp(z, 118, 178, { floor: [122, 206, 1.4], s: 0.45, a: 0.6 }); lamp(z, 372, 34, { floor: [372, 118, 1.4], s: 0.7 }); lamp(z, 25, 168, { col: 0xff9a4a, floor: [32, 186, 1.2], s: 0.6 }); lamp(z, 208, 236, { s: 1.3, a: 0.2 });
}
function boardsOf(z) { const P = z.room3, old = P.diagram; if (old) { old.img.destroy(); z.roomParts.splice(z.roomParts.indexOf(old), 1); } P.diagram = piece(z, 'sh_diagram', DIAG.w, DIAG.h, drawDiagram, DIAG.x, DIAG.y, { depth: -9, state: SYSTEMS.map(s => (redOf(s.id) ? 2 : levelOf(s.id) ? 1 : 0)).join('') }); }
function tint(z) { const h = hour(), c = h === 'day' ? 0xffffff : h === 'dusk' ? 0xe0a8a4 : 0x8492c0; for (const s of z.shTrain || []) s.setTint(c); }
function move(z, dt) {                                        // the train: in from the east behind the glass, and away west
  const t = z.shT; if (!t.on) { if ((t.wait -= dt) <= 0) { t.on = true; t.x = 420; } } else { t.x -= dt * 34; if (t.x < -120) { t.on = false; t.wait = 16; } }
  if (t.on !== t.was) { t.was = t.on; for (const [a, b] of z.shLevers) { a.setVisible(!t.on); b.setVisible(t.on); } }
  z.shTrain.forEach((s, i) => s.setVisible(t.on).setPosition(Math.round((t.x + i * 51 + (i ? 4 : 0)) * 2) / 2, 49 + (Math.sin(t.x * 0.9 + i) > 0.6 ? 0.5 : 0)));
}
const px = (g, c, a, x, y, w, h) => g.fillStyle(c, a).fillRect(x, y, w, h);
function hand(g, c, x, y, a, len, w) { g.fillStyle(c, 1); for (let r = -3; r < len; r += 0.5) g.fillRect(Math.round((x + Math.cos(a) * r - w / 2) * 2) / 2, Math.round((y + Math.sin(a) * r - w / 2) * 2) / 2, w, w); }
function draw(z, t) {
  const L = z.shLive, tr = z.shT; L.clear();
  // the night clock keeps your own time
  { const d = new Date(), m = d.getMinutes(), hr = d.getHours() % 12 + m / 60, { x, y } = CLOCK, q = Math.PI / 6; hand(L, 0x23252f, x, y, hr * q - Math.PI / 2, 9, 1.5); hand(L, 0x23252f, x, y, m / 60 * Math.PI * 2 - Math.PI / 2, 14, 1); if (!world.reducedMotion) hand(L, 0xd8493d, x, y, d.getSeconds() / 60 * Math.PI * 2 - Math.PI / 2, 15, 0.5); px(L, 0xd9a93e, 1, x - 1, y - 1, 2, 2); }
  // the diagram: signals, and the train's lamp crossing the bottom road
  { const X = x => DIAG.x + MX(x) / 2, Y = (id, x) => DIAG.y + MY(roadY(id, x)) / 2; [[14.4, 'top'], [27, 'top'], [16, 'bottom'], [33.6, 'bottom'], [24, 'siding']].forEach(([x, id], i) => px(L, tr.on && id === 'bottom' ? 0x6cf0a0 : i % 2 ? 0x6cc48a : 0xe06e5a, 1, X(x), Y(id, x) + 2, 1, 1.5)); if (tr.on) { const k = Math.max(0, Math.min(1, (tr.x + 60) / 420)), x = 14 + 24 * k; for (let i = 0; i < 3; i++) if (x + i < 39) px(L, 0xff6a4a, 1, X(x + i * 1.1), Y('bottom', x + i * 1.1) - 0.5, 2, 1.5); } }
  // the block instruments' needles, and a bell that shakes when the train is offered
  for (let i = 0; i < 3; i++) { const a = tr.on ? -0.9 + i * 0.1 : -2.3 + i * 0.25; hand(L, 0x23252f, 246 + 6.5 + i * 22, 62.5, a, 3.5, 0.5); }
  if (tr.on && tr.x > 340 && Math.floor(t * 12) % 2) px(L, 0xfff6cf, 0.9, 262, 67, 1.5, 1.5);
  // signals under the floor plates: each run has a pulse on every wire
  if (!world.reducedMotion) RUNS.forEach((R, n) => { let len = 0; const S = R.slice(1).map((p, i) => { const l = Math.hypot(p[0] - R[i][0], p[1] - R[i][1]); len += l; return l; }); for (let j = 0; j < 4; j++) { let u = (t * (26 + j * 7) + j * 61 + n * 40) % (len + 50); if (u > len) continue; let i = 0; while (u > S[i]) u -= S[i++]; const k = u / S[i], x = R[i][0] + (R[i + 1][0] - R[i][0]) * k, y = R[i][1] + (R[i + 1][1] - R[i][1]) * k; if (R.slice(1, -1).some(p => Math.abs(p[0] - x) < 5 && Math.abs(p[1] - y) < 5)) continue; px(L, 0xffffff, 0.95, Math.round((x - 2 + j * 1.3) * 2) / 2, Math.round((y - 2 + j * 1.3) * 2) / 2, 1, 1); px(L, parseInt(WIRES[j].slice(1), 16), 0.5, x - 2.5 + j * 1.3, y - 2.5 + j * 1.3, 2, 2); } });
  // the patch panel's lamps
  for (let i = 0; i < 10; i++) px(L, [0x6cc48a, 0xf2c14e, 0x4fb0c6][i % 3], (Math.floor(t * 2) + i * 5) % 7 < 4 ? 1 : 0.2, PATCH.x + 6 + i * 4.6, PATCH.y + 33.5, 1, 1);
  // the stove and the kettle; the printer's head
  const F = z.shFire, still = world.reducedMotion; F.clear(); for (let i = 0; i < 6; i++) { const q = still ? 0.6 : 0.5 + 0.5 * Math.sin(t * (6 + i) + i * 2.3), hh = 1.5 + q * 3.5; px(F, [0xe2532f, 0xf08a34, 0xffc24e][i % 3], 1, 13 + 7 + i * 2, 142 + 28.5 - hh, 1.5, hh); } for (let k = 0; k < 5; k++) px(F, 0x16171f, 1, 13 + 7.5 + k * 2.6, 142 + 23, 0.5, 6);
  if (!still) for (let i = 0; i < 5; i++) { const k = (t * 0.35 + i / 5) % 1; F.fillStyle(0xf4f7fa, 0.38 * (1 - k)).fillCircle(28 + Math.sin(k * 5 + i) * 2.5, 152 - k * 16, 1 + k * 2.2); }
  const O = z.shOver; O.clear(); const k = still ? 0.4 : (t * 0.8) % 1; px(O, 0x23252f, 1, 96 + 12 + k * 17, 172 + 8.5, 3, 2); px(O, 0xd8493d, 1, 96 + 12.5 + k * 17, 172 + 8.5, 2, 0.5); if (!still) px(O, 0x8b93a8, 1, 96 + 14, 172 + 7.5, k * 15, 0.5);
}

/* ------------------------------------------------------------------ what you can do here */
function switchLines() {
  const r = rankOf(), bad = reds();
  return [
    ...(bad.length ? [`${bad.length === 1 ? `${bad[0].name} is` : `${bad[0].name} and ${bad.length === 2 ? bad[1].name : `${bad.length - 1} more`} are`} red on my diagram. The last round there went wrong. Read the card on the wagon, or open the console, and try again.`] : []),
    'Switch House. Every system in the Yard is wired through this room, and every one of them has a quirk.',
    'The patch panel is Map the Fields: two systems that both hold the same records, and names that lie. Look at the values before you join anything.',
    'The night clock is Night Run. Set how a job behaves when things go wrong, then go home. You find out in the morning.',
    'The printer is Log Detective. Find the line where the job first broke, not the loudest error after it.',
    'Rate limits, pagination, time zones, webhooks that arrive twice. Ask before you wire anything the obvious way.',
    'The cabinet keeps your service log: every system you have met, and how well you know it.',
    r.next ? `You're ${r.name} right now. ${r.need} more point${r.need === 1 ? '' : 's'} to ${r.next}.` : `You're ${r.name}. Nobody in the Yard knows these systems better.`,
  ];
}
const along = (x0, x1) => { const o = []; for (let x = x0; x < x1; x += 2) o.push({ x, y: UP(x + 1), w: 2, h: 9 }); return o; };
export const SWITCH_ROOM = roomOf({
  id: 'sh', outside: 'the yard', staff: crew(sidePlan, { signal1: [100, 110, 'up', 'write'], wiring: [334, 190, 'right', 'write', [-2, 20]], printer: [152, 204, 'left', 'write', [4, 20]] }), plan: PLAN, paint, furnish, draw, move, turned: tint,
  // the operating floor's edge but for the steps, its left side, its short right side
  solids: [...along(60, STEPS[0][0]), ...along(STEPS[0][1], STEPS[1][0]), ...along(STEPS[1][1], 292), { x: 57, y: 100, w: 4, h: 36 }, { x: 290, y: 78, w: 4, h: 28 }],
  view: z => view(z, 'sh', VX, 0, VW, VH, yard),
  setup: () => loadYard(),
  people(z) { z.bizHost = person(z, 'yard-operator', 'Switch operator', 83, JUNO.x, JUNO.y, 'down'); },
  refresh: z => { if (z.room3) boardsOf(z); },
  hint: touch => `The Switch House. ${touch ? 'Tap' : 'Walk up to'} the patch panel for Map the Fields, the night clock for Night Run, the printer for Log Detective, or the console for your rank. Walk out the door at the bottom to go back.`,
  spots: () => [
    { kind: 'operator', door: { x: JUNO.x, y: JUNO.y + 4 }, top: JUNO.y - 34 },   // talk from in front of her, not on top of her
    { kind: 'console', door: { x: 155, y: 150 }, top: CONSOLE.y },
    { kind: 'patch', door: { x: 372, y: 105 }, top: PATCH.y },
    { kind: 'clock', door: { x: CLOCK.x, y: 115 }, top: CLOCK.y - CLOCK.r },
    { kind: 'printer', door: { x: 112, y: 208 }, top: 172 },
    { kind: 'cabinet', door: { x: 386, y: 183 }, top: 140 },
  ],
  info(z, spot) {
    const tap = world.touch, best = (w, name, none) => (w.tries ? `${name}, best ${w.stars} of ${ROUND_STARS} stars` : none);
    if (spot.kind === 'operator') return { title: NAME, status: 'Keeps every circuit in the Yard switched right.', cls: 'done', key: tap ? 'TAP TO TALK' : 'E TO TALK' };
    if (spot.kind === 'console') { const r = rankOf(); return { title: 'Switch console', status: `Yard rank: ${r.name}. ${reds().length ? `${reds().length} red card${reds().length === 1 ? '' : 's'} to clear.` : yardLine()}`, cls: 'ok', key: tap ? 'TAP TO OPEN' : 'E TO OPEN' }; }
    if (spot.kind === 'patch') return { title: 'Patch panel', status: best(YARD.maps, 'Map the Fields', 'Map the Fields: join two systems that disagree.'), cls: 'ok', key: tap ? 'TAP TO WIRE' : 'E TO WIRE' };
    if (spot.kind === 'clock') return { title: 'Night clock', status: best(YARD.nights, 'Night Run', 'Night Run: set the job, then go home.'), cls: 'ok', key: tap ? 'TAP TO PLAY' : 'E TO PLAY' };
    if (spot.kind === 'printer') { const l = YARD.logs; return { title: 'Log printer', status: l.tries ? `Log Detective, best ${l.best} of ${LOG_N}` : 'Log Detective: where did the job first break?', cls: 'ok', key: tap ? 'TAP TO READ' : 'E TO READ' }; }
    return { title: 'Service log', status: `${metCount()} of ${SYSTEMS.length} systems met.`, cls: 'done', key: tap ? 'TAP TO OPEN' : 'E TO OPEN' };
  },
  interact(z, spot) {
    const stop = () => z.stopMoving();
    if (spot.kind === 'operator') { z.talk(z.bizHost, switchLines(), 'yard-operator', NAME); return; }
    if (spot.kind === 'console') { sfx('click'); stop(); bus.emit('hud:yard', {}); return; }
    if (spot.kind === 'patch') { sfx('click'); stop(); bus.emit('hud:yard', { game: 'map' }); return; }
    if (spot.kind === 'clock') { sfx('click'); stop(); bus.emit('hud:yard', { game: 'night' }); return; }
    if (spot.kind === 'printer') { sfx('paper'); stop(); bus.emit('hud:yard', { game: 'logs' }); return; }
    sfx('paper'); stop(); bus.emit('hud:career', { tab: 'systems' });
  },
});
