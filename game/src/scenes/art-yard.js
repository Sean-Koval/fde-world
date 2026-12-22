// The Integration Yard's landmarks and small things, drawn at twice the tiles' density (scenes/side-art.js): the Switch
// House, the roundhouse and its turntable, nine wagons of different kinds (one per system), the parked stock, the
// shunter, the water tower, the signal mast, the footbridge. Each function returns a texture key; zone-yard.js places them.
import { hash2, shade } from '../world/util.js';
import { textWidth } from '../world/pixelfont.js';
import { tex, win, vboards, bricks, tiles, stone, SNOWC } from './side-art.js';
import { HOUSE, TOWER, MAST } from '../world/yardmap.js';

// a colour under years of dust
const dull = (c) => { const n = parseInt(c.slice(1), 16), v = [n >> 16, (n >> 8) & 255, n & 255], g = 0.4 * v[0] + 0.45 * v[1] + 0.15 * v[2]; return '#' + v.map(q => Math.round((g + (q - g) * 0.42) * 0.72 + 38).toString(16).padStart(2, '0')).join(''); };
const HM = (x, y) => hash2(x + 9, y + 43);
const plate = (a, label, cx, y, { bg = '#23314a', fg = '#f6f1e2', trim = '#e9e0c8', s = 2, pad = 8 } = {}) => { const w = textWidth(label, s) + pad * 2, h = 5 * s + 8, x = Math.round(cx - w / 2); a.px(shade(bg, -0.55), x - 2, y - 2, w + 4, h + 4).px(trim, x - 1, y - 1, w + 2, h + 2).px(bg, x + 1, y + 1, w - 2, h - 2).px(shade(bg, 0.18), x + 1, y + 1, w - 2, 1); a.text(label, x + pad, y + 4, fg, s); };

// ------------------------------------------------------------------ the Switch House: a signal box
// A brick base with the double doors, a glazed operating floor over it (you can see the lever frame inside), a slate
// roof, an outside stair, and a signal on the roof.
export const houseTex = (z) => tex(z, 'yard_house', HOUSE.w * 2, HOUSE.h * 2, (a) => {
  a.meta = { glass: [], cabin: [], lamps: [] };
  const x0 = 26, x1 = 212, xs = 232, L = 14, yB = 232, yF = 142, yE = 70, br = bricks(['#a15b47', '#955240', '#ad6751', '#9a5744'], '#6d4236', 10, 5);
  a.poly([[x1, yF], [xs, yF - L], [xs, yB - L], [x1, yB]], (x, y) => shade(br(x, y + Math.round((x - x1) * 0.7)), -0.3)); a.rect(x0, yF, x1 - x0, yB - yF, br);
  a.rect(x0, yB - 12, x1 - x0, 12, stone(['#8f929d', '#878a95', '#989ba6'], 16, 6)); a.poly([[x1, yB - 12], [xs, yB - 12 - L], [xs, yB - L], [x1, yB]], '#5c5f6b');
  for (let y = yF + 4; y < yB - 14; y += 10) { a.px('#c9b79c', x0, y, 8, 5).px('#c9b79c', x1 - 8, y, 8, 5).px('#a8967c', x0, y + 4, 8, 1).px('#a8967c', x1 - 8, y + 4, 8, 1); }   // quoins
  // roof first, so the glazed floor's eaves sit over it
  const slate = ['#565a70', '#4e5267', '#5f647b', '#4a4e62'];
  a.poly([[52, 30], [186, 30], [x1 + 14, yE], [x0 - 14, yE]], tiles(slate, 10, 6, a.winter ? 0.72 : 0)); a.poly([[186, 30], [198, 37], [xs + 12, yE - L], [x1 + 14, yE]], tiles(slate.map(c => shade(c, -0.26)), 10, 6, a.winter ? 0.5 : 0));
  a.px('#8d93ad', 52, 28, 134, 3).px('#b9bed2', 52, 28, 134, 1); a.line('#30333f', 186, 30, x1 + 13, yE, 2); a.line('#8d93ad', 52, 30, x0 - 13, yE, 2);
  for (let i = 0; i < 9; i++) a.poly([[58 + i * 15, 28], [62 + i * 15, 22], [66 + i * 15, 28]], '#7d8298');                                        // ridge crest
  a.px('#f0ead9', x0 - 13, yE, x1 - x0 + 26, 5).px('#b9b098', x0 - 13, yE + 5, x1 - x0 + 26, 2).px('#30333f', x0 - 14, yE - 1, x1 - x0 + 28, 1); a.line('#cfc7b0', x1 + 13, yE + 2, xs + 11, yE - L + 2, 4); if (a.winter) for (let x = x0 - 10; x < x1 + 10; x += 5) a.px('#dbe9f7', x, yE + 7, 2, 3 + HM(x, 1) % 7);
  a.rect(70, 12, 16, 26, bricks(['#a15b47', '#955240'], '#6d4236', 8, 4)); a.px('#6d4236', 82, 12, 4, 26).px('#cbbfa8', 67, 8, 22, 5).px('#5a3a30', 73, 3, 4, 6).px('#5a3a30', 80, 3, 4, 6);
  // the operating floor: windows all the way round, the lever frame and the block shelf inside
  a.poly([[x1 + 2, yE + 7], [xs + 2, yE - L + 7], [xs + 2, yF - L], [x1 + 2, yF]], '#a39a82'); a.rect(x0 - 4, yE + 7, x1 - x0 + 8, yF - yE - 7, '#efe8d5');
  a.px('#d9d0ba', x0 - 4, yF - 22, x1 - x0 + 8, 1); for (let x = x0; x < x1; x += 9) a.px('#d3cab3', x, yF - 20, 1, 18);
  for (let i = 0; i < 7; i++) {
    const wx = x0 + 3 + i * 26.4 | 0, wy = yE + 13, w = 22, h = 34; a.px('#8b8370', wx - 1, wy - 1, w + 2, h + 2); a.rect(wx, wy, w, h, (x, y) => { const d = (x - wx) + (y - wy); return d > 9 && d < 14 ? '#8fb3cb' : d > 17 && d < 20 ? '#7198b3' : y - wy < 4 ? '#22304a' : '#3e5a78'; });
    if (i !== 3) for (let k = 0; k < 3; k++) { a.px(['#e2614f', '#f2c14e', '#6fa7d8'][(i + k) % 3], wx + 4 + k * 6, wy + 16 + HM(i, k) % 4, 2, 12).px('#dfe3ea', wx + 4 + k * 6, wy + 13 + HM(i, k) % 4, 2, 4); }      // levers
    a.px('#efe8d5', wx + 10, wy, 2, h).px('#efe8d5', wx, wy + 16, w, 2); a.meta.cabin.push([wx, wy, w, h]);
  }
  for (const y of [yE + 4]) for (const [dx, w] of [[5, 6], [13, 4]]) a.poly([[x1 + dx, y + 10 - dx * 0.7], [x1 + dx + w, y + 10 - (dx + w) * 0.7], [x1 + dx + w, y + 42 - (dx + w) * 0.7], [x1 + dx, y + 42 - dx * 0.7]], '#30465f');
  a.px('#5d4a38', x0 - 8, yF - 3, x1 - x0 + 16, 7).px('#8a6e52', x0 - 8, yF - 3, x1 - x0 + 16, 2).px('rgba(24,18,24,0.35)', x0, yF + 4, x1 - x0, 6); for (let x = x0; x < x1; x += 22) a.poly([[x, yF + 4], [x + 6, yF + 4], [x, yF + 12]], '#5d4a38');   // brackets
  plate(a, 'SWITCH HOUSE', 119, 154, { bg: '#7a2f27', trim: '#f2d28a' });
  // doors, arched windows either side, the clock
  a.px('rgba(24,18,24,0.3)', 98, 176, 52, 40); a.px('#3a2622', 100, 180, 48, 52); a.oval(124, 183, 24, 9, '#3a2622'); a.rect(103, 184, 42, 48, vboards(['#3d6fae', '#3866a2', '#4478b8'], 7)); a.px('#22304a', 123, 184, 2, 48).px('#5f8fce', 103, 184, 42, 2); for (const x of [107, 129]) { a.px('#22304a', x, 190, 12, 13); a.px('#e9f0f6', x + 1, 191, 10, 11).rect(x + 1, 191, 10, 11, '#4b6b88'); a.px('#22304a', x + 5, 191, 2, 11); a.meta.glass.push([x + 1, 191, 10, 11]); } a.px('#f2c14e', 118, 210, 3, 6).px('#f2c14e', 127, 210, 3, 6);
  a.px('#cdbf9f', 96, 176, 56, 4).px('#a49676', 96, 180, 56, 1); a.px('#8f929d', 94, 228, 60, 5).px('#c4c7d0', 94, 228, 60, 2);
  for (const x of [46, 166]) { a.oval(x + 13, 186, 16, 9, '#c9b79c'); win(a, x, 184, 26, 26, { glass: a.meta.glass, bars: [2, 1], frame: '#efe8d5' }); }
  a.oval(200, 168, 0, 0, '#000'); a.oval(41, 168, 0, 0, '#000');
  for (const x of [90, 154]) { a.px('#23252f', x - 1, 188, 3, 8).px('#23252f', x - 5, 194, 10, 2).px('#f2d28a', x - 3, 196, 6, 6).px('#fff3cf', x - 3, 196, 2, 4).px('#23252f', x - 4, 202, 8, 2); a.meta.lamps.push([x, 199]); }
  // the outside stair up the left end
  for (let i = 0; i < 12; i++) { const x = 24 - i * 1.9, y = 146 + i * 7; a.px('#4a3a2c', x - 4, y, 16, 4).px('#9a7650', x - 4, y, 16, 2); } a.line('#4a3a2c', 14, 146, -4, 232, 3); a.line('#e9e0c8', 10, 120, -6, 204); for (let i = 0; i < 5; i++) a.px('#e9e0c8', 9 - i * 3.6, 126 + i * 19, 1, 24);
  // the signal on the roof
  a.px('#23252f', 168, 2, 4, 36).px('#6d7184', 168, 2, 1, 36).px('#23252f', 160, 0, 20, 14).px('#3b3d4c', 161, 1, 18, 12); a.oval(166, 7, 3, 3, '#e2614f'); a.oval(174, 7, 3, 3, '#6cc48a'); a.meta.sig = [[166, 7], [174, 7]];
  a.outline();
});

// ------------------------------------------------------------------ the roundhouse: five bays on a curve facing the turntable
export const RH = { w: 352, h: 176 };
export const roundhouseTex = (z) => tex(z, 'yard_roundhouse', RH.w, RH.h, (a) => {
  a.meta = { bays: [], vents: [] }; const cx = 176, hw = 162, u = x => (x - cx) / hw, eave = x => 84 + 20 * u(x) ** 2, ridge = x => 30 + 24 * u(x) ** 2, foot = x => eave(x) + 62;
  const br = bricks(['#8f5a4b', '#865345', '#996354', '#8b5748'], '#5f3a30', 10, 5), metal = ['#6f7787', '#687080', '#78808f'];
  for (let x = cx - hw; x < cx + hw; x++) {
    const r = Math.round(ridge(x)), e = Math.round(eave(x)), f = Math.round(foot(x)), lit = 0.1 - u(x) * 0.16;
    for (let y = r; y < e; y++) { const v = (y - r) / (e - r), sx = cx + (x - cx) * (1 + (1 - v) * 0.1), seam = ((Math.round(sx) % 18) + 18) % 18; let c = metal[HM(Math.floor(sx / 18), Math.floor(v * 3)) % 3]; c = seam === 0 ? shade(c, -0.3) : seam === 1 ? shade(c, 0.25) : c; if (Math.abs(v - 0.5) < 0.012) c = shade(c, -0.25); if (HM(Math.floor(sx / 18), 7) % 4 === 0 && v > 0.55 && seam > 4 && seam < 9) c = '#8a6a55'; if (a.winter && (v < 0.8 || HM(x >> 2, 3) % 2) && seam !== 0) c = SNOWC; a.px(shade(c, lit - v * 0.1), x, y, 1, 1); }
    a.px('#3a3f4c', x, r - 3, 1, 3).px('#aab0be', x, r - 3, 1, 1).px('#e6dcc4', x, e, 1, 4).px('#a89c82', x, e + 4, 1, 1).px('rgba(20,14,20,0.35)', x, e + 5, 1, 5);
    for (let y = e + 5; y < f; y++) a.px(shade(br(x, y - e), lit * 0.8 - (y - e < 11 ? 0.22 : 0)), x, y, 1, 1);
    a.px('#77706c', x, f - 7, 1, 7).px('#a29a94', x, f - 7, 1, 1);
  }
  for (let i = 0; i < 5; i++) {
    const bx = Math.round(cx - 128 + i * 64), w = 23, e = Math.round(eave(bx)), f = Math.round(foot(bx)); a.meta.bays.push([bx, f]);
    for (let x = -w - 4; x < w + 4; x++) { const X = bx + x, arch = Math.round(12 * (1 - Math.sqrt(Math.max(0, 1 - (x / (w + 4)) ** 2)))), top = e + 13 + arch, ff = Math.round(foot(X)); a.px('#cdbf9f', X, top - 4, 1, 4).px('#8f8266', X, top - 1, 1, 1); if (Math.abs(x) >= w) { a.px('#cdbf9f', X, top, 1, ff - top); continue; } for (let y = top; y < ff; y++) a.px(y - top < 6 ? '#15131c' : y > ff - 6 ? '#3a333b' : '#221e2a', X, y, 1, 1); }
    // doors folded back, green; rails running in; something in each bay
    for (const s of [-1, 1]) { const dx = bx + s * (w + 1); for (let k = 0; k < 9; k++) { const X = dx + s * k, ff = Math.round(foot(X)); a.px(shade('#3a6b57', s < 0 ? 0.08 : -0.18), X, e + 27, 1, ff - e - 27); if (k % 4 === 0) a.px('#264a3b', X, e + 27, 1, ff - e - 27); } a.px('#23252f', Math.min(dx, dx + s * 8), e + 38, 9, 2).px('#23252f', Math.min(dx, dx + s * 8), f - 14, 9, 2); }
    for (const dx of [-7, 5]) a.px('#8c8f9b', bx + dx, f - 8, 2, 8);
    if (i === 1 || i === 4) { const c = i === 1 ? '#2f5f8f' : '#3c7a4c', y = f - 38; a.oval(bx, y + 10, 14, 14, '#16171f'); a.oval(bx, y + 9, 12, 12, c); a.oval(bx, y + 9, 8, 8, shade(c, -0.35)); a.px('#f2c14e', bx - 3, y - 4, 6, 6).px('#fff3cf', bx - 2, y - 3, 3, 3).px('#16171f', bx - 17, y + 21, 34, 11).px('#c94f45', bx - 16, y + 22, 32, 5).px('#8c8f9b', bx - 14, y + 28, 6, 4).px('#8c8f9b', bx + 8, y + 28, 6, 4).px('#16171f', bx - 4, y - 10, 8, 6); }   // an engine's nose
    else if (i === 2) { a.px('#8a6238', bx - 14, f - 20, 14, 12).px('#b98a55', bx - 14, f - 20, 14, 2).px('#5d6070', bx + 4, f - 26, 10, 18).px('#8c8f9b', bx + 4, f - 26, 10, 2).px('#f2c14e', bx + 7, f - 18, 4, 3); }
    a.text(String(i + 1), bx - 2, e + 7, '#3a2622', 1);
    // a smoke vent over each bay
    const vy = Math.round(ridge(bx)) - 8; a.px('#4a4f5e', bx - 9, vy, 18, 12).px('#7d8494', bx - 9, vy, 18, 3).px('#2b2f3b', bx - 7, vy + 5, 14, 2).px('#2b2f3b', bx - 7, vy + 8, 14, 2).poly([[bx - 12, vy], [bx, vy - 7], [bx + 12, vy]], a.winter ? SNOWC : '#5d6474'); a.meta.vents.push([bx, vy - 6]);
  }
  a.outline();
});
export const tableTex = (z) => tex(z, 'yard_table', 176, 44, (a) => {      // the turntable's bridge, seen from above; the scene turns it
  a.px('#3a3f4c', 2, 6, 172, 32).px('#8a5a34', 4, 9, 168, 26); for (let x = 6; x < 170; x += 7) a.px('#6b4426', x, 10, 5, 24).px('#a3703f', x, 10, 1, 24);
  for (const y of [14, 27]) a.px('#23252f', 2, y, 172, 4).px('#d3d7e0', 2, y, 172, 1).px('#8c8f9b', 2, y + 1, 172, 1); for (const y of [5, 35]) { a.px('#c98a2e', 2, y, 172, 4).px('#f2c14e', 2, y, 172, 1); for (let x = 6; x < 172; x += 12) a.px('#6e4a14', x, y + 1, 2, 2); }
  a.px('#23252f', 78, 0, 20, 7).px('#f0ead9', 80, 0, 16, 5); a.outline();
});

// ------------------------------------------------------------------ wagons: one kind per system
export const WAGON = { w: 96, h: 60 };
const under = (a, w, h, { bogies = false } = {}) => {
  a.px('#16171f', 4, h - 17, w - 8, 6).px('#4a4c5a', 4, h - 17, w - 8, 2); for (const x of [0, w - 5]) a.px('#16171f', x, h - 18, 5, 7).px('#8c8f9b', x + 1, h - 17, 3, 2);
  const wheel = (x) => { a.oval(x, h - 7, 7, 7, '#16171f'); a.oval(x, h - 7, 5, 5, '#6d7184'); a.oval(x, h - 7, 3, 3, '#3b3d4c'); a.px('#aab0be', x - 4, h - 10, 3, 1).px('#d9b25a', x - 1, h - 8, 2, 2); };
  if (bogies) { for (const x of [16, w - 30]) { a.px('#23252f', x - 5, h - 13, 24, 5).px('#5d6070', x - 5, h - 13, 24, 1); wheel(x); wheel(x + 14); } } else { wheel(20); wheel(w - 20); a.px('#23252f', 30, h - 12, w - 60, 2); }
};
const end = (a, x, y, h, c) => a.poly([[x, y], [x + 7, y - 6], [x + 7, y + h - 6], [x, y + h]], shade(c, -0.36));      // the wagon's far end, in shade
const roofStrip = (a, x, y, w, c, d = 6) => { a.poly([[x - 1, y], [x + 6, y - d], [x + w + 7, y - d], [x + w + 1, y]], a.winter ? SNOWC : c); a.px(shade(c, -0.4), x - 1, y, w + 2, 2); };
const KIND = {
  box(a, c, w, h) { a.rect(5, 14, w - 17, h - 31, vboards([c, shade(c, -0.05), shade(c, 0.05)], 7)); end(a, w - 12, 14, h - 31, c); roofStrip(a, 5, 13, w - 17, '#6d7184', 8); const m = w / 2 - 5; a.px(shade(c, -0.5), m - 13, 15, 26, h - 33).rect(m - 12, 16, 24, h - 35, vboards([shade(c, 0.16), shade(c, 0.1)], 6)); a.px('#23252f', m - 16, 14, 34, 2); },
  mail(a, c, w, h) { a.rect(5, 14, w - 17, h - 31, (x, y) => y < 28 ? shade('#f0ead9', 0) : y === 28 ? shade(c, -0.4) : shade(c, 0)); end(a, w - 12, 14, h - 31, c); roofStrip(a, 5, 13, w - 17, '#8c4a40', 8); for (let i = 0; i < 5; i++) { a.px('#23314a', 10 + i * 14, 17, 9, 8).px('#7fa6c0', 10 + i * 14, 17, 9, 3); } a.px(shade(c, -0.45), 38, 15, 1, 28).px(shade(c, -0.45), 52, 15, 1, 28); },
  flat(a, c, w, h) { a.px('#6b4a30', 4, h - 20, w - 8, 4).px('#9a7650', 4, h - 20, w - 8, 1); const y = 16, hh = h - 36; a.rect(9, y, w - 26, hh, (x) => (x - 9) % 6 === 5 ? shade(c, -0.3) : (x - 9) % 6 === 0 ? shade(c, 0.18) : c); end(a, w - 17, y, hh, c); roofStrip(a, 9, y, w - 26, shade(c, 0.12), 6); a.px(shade(c, -0.4), 9, y, 2, hh).px(shade(c, -0.4), w - 19, y, 2, hh).px(shade(c, -0.4), 9, y + hh - 2, w - 26, 2); },
  hopper(a, c, w, h) { for (let i = 0; i < 40; i++) { const x = 8 + HM(i, 2) % (w - 24), y = 14 - Math.round(Math.sin((x - 8) / (w - 24) * Math.PI) * 7) + HM(i, 5) % 5; a.px(['#9c978f', '#857f77', '#b3aea6', '#6f6a63'][i % 4], x, y, 6, 5); } a.poly([[4, 17], [w - 11, 17], [w - 22, h - 17], [16, h - 17]], (x, y) => (x % 15 === 0) ? shade(c, -0.4) : x % 15 === 1 ? shade(c, 0.2) : shade(c, -(y - 17) * 0.006)); a.poly([[w - 11, 17], [w - 5, 12], [w - 15, h - 22], [w - 22, h - 17]], shade(c, -0.4)); a.px(shade(c, 0.25), 3, 15, w - 13, 3).px(shade(c, -0.4), 3, 18, w - 13, 1); if (a.winter) a.px(SNOWC, 10, 9, w - 30, 5); },
  guard(a, c, w, h) { a.px('#6b4a30', 3, h - 20, w - 6, 4); a.rect(17, 16, w - 40, h - 35, vboards([c, shade(c, 0.05)], 6)); end(a, w - 23, 16, h - 35, c); roofStrip(a, 6, 15, w - 18, '#4a4e62', 7); a.rect(38, 2, 22, 10, c); a.px('#7fa6c0', 41, 4, 6, 5).px('#7fa6c0', 51, 4, 6, 5); roofStrip(a, 37, 3, 23, '#4a4e62', 4); for (const x of [23, 52]) win(a, x, 21, 9, 9, { frame: '#f0ead9', bars: [0, 1], sill: false }); for (const [x, q] of [[5, 1], [w - 16, 1]]) { a.px('#e9e0c8', x, 26, 11, 1).px('#e9e0c8', x, 32, 11, 1); for (let k = 0; k < 11; k += 5) a.px('#e9e0c8', x + k, 16, q, h - 35); } a.px('#5a3a30', 28, 2, 4, 9); },
  vault(a, c, w, h) { a.rect(5, 14, w - 17, h - 31, (x, y) => (x % 16 === 0 || y === 27) ? shade(c, -0.3) : (x % 16 === 1) ? shade(c, 0.22) : c); end(a, w - 12, 14, h - 31, c); roofStrip(a, 5, 13, w - 17, '#8c8f9b', 7); for (let x = 9; x < w - 14; x += 8) a.px('#f0ead9', x, 16, 1, 1).px('#f0ead9', x, h - 20, 1, 1); a.oval(18, 27, 11, 11, shade(c, -0.5)); a.oval(18, 27, 9, 9, '#aab0be'); a.oval(18, 27, 6, 6, '#6d7184'); a.px('#e9ecf2', 17, 19, 2, 16).px('#e9ecf2', 10, 26, 16, 2); a.oval(18, 27, 2, 2, '#f2c14e'); },
  tank(a, c, w, h) { a.px('#6b4a30', 4, h - 20, w - 8, 3); a.poly([[10, 13], [w - 14, 13], [w - 9, 18], [w - 9, h - 25], [w - 14, h - 19], [10, h - 19], [5, h - 25], [5, 18]], (x, y) => { const v = (y - 13) / (h - 32); return shade(c, v < 0.12 ? 0.12 : v < 0.3 ? 0.34 : v < 0.55 ? 0.05 : v < 0.8 ? -0.16 : -0.34); }); for (const x of [20, w - 25]) a.px(shade(c, -0.45), x, 13, 3, h - 32); a.px('#23252f', 40, 5, 14, 9).px('#8c8f9b', 41, 6, 12, 3); a.px('#e9e0c8', 26, 9, 42, 1); for (const x of [26, 38, 56, 67]) a.px('#e9e0c8', x, 9, 1, 5); a.px('#aab0be', 8, 14, 2, h - 32).px('#aab0be', 13, 14, 2, h - 32); for (let y = 17; y < h - 20; y += 5) a.px('#aab0be', 9, y, 5, 1); if (a.winter) a.px(SNOWC, 12, 11, w - 28, 3); },
  stake(a, c, w, h) { a.px('#6b4a30', 4, h - 20, w - 8, 4); for (const [x, y] of [[0, 0], [1, 0], [2, 0], [3, 0], [0.5, 1], [1.5, 1], [2.5, 1], [1, 2], [2, 2]]) { const X = 12 + x * 18, Y = h - 27 - y * 9; a.rect(X - 2, Y - 5, 20, 10, (xx, yy) => shade('#a9774a', (yy - Y) < -2 ? 0.2 : (yy - Y) > 2 ? -0.3 : (xx % 11 === 0 ? -0.15 : 0))); a.oval(X, Y, 5, 5, '#e0b98a'); a.oval(X, Y, 2.5, 2.5, '#b98a55'); } for (const x of [8, 32, 58, w - 14]) a.px(shade(c, -0.35), x, 14, 4, h - 34).px(c, x, 14, 2, h - 34); a.rect(5, h - 28, w - 14, 9, c); a.px(shade(c, 0.25), 5, h - 28, w - 14, 1); },
  power(a, c, w, h) { a.px('#6b4a30', 4, h - 20, w - 8, 4); a.rect(8, 20, 30, h - 40, (x) => (x % 5 === 0) ? shade(c, -0.35) : c); end(a, 38, 20, h - 40, c); roofStrip(a, 8, 20, 30, '#8c8f9b', 5); a.rect(50, 14, 26, h - 34, c); end(a, 76, 14, h - 34, c); roofStrip(a, 50, 14, 26, '#aab0be', 5); a.px('#16171f', 54, 17, 18, 8).px('#6fe0b0', 56, 19, 4, 2).px('#6fe0b0', 62, 21, 8, 1).px('#f2c14e', 62, 19, 3, 1); a.px('#23252f', 14, 6, 3, 13).px('#23252f', 22, 6, 3, 13).px('#e9e0c8', 13, 4, 5, 3).px('#e9e0c8', 21, 4, 5, 3); a.sag('#16171f', 24, 7, 58, 12, 5); a.px('#f2c14e', 26, 26, 8, 8).px('#23252f', 29, 27, 2, 3).px('#23252f', 28, 30, 2, 3); },
};
export const WAGON_KINDS = { paperline: 'box', ticketdesk: 'mail', relaydesk: 'flat', quarry: 'hopper', gatekeeper: 'guard', vaultline: 'vault', chartbridge: 'tank', policycore: 'stake', clientmcp: 'power' };
// A wagon: in its own colour once you've met the system, in grey primer until then; its name on a board, a lamp on top.
export const wagonTex = (z, id, label, colour, lit) => tex(z, `yard_wagon_${id}_${lit ? 1 : 0}`, WAGON.w, WAGON.h, (a) => {
  const { w, h } = WAGON, kind = WAGON_KINDS[id] || 'box', c = lit ? colour : dull(colour); under(a, w, h, { bogies: ['tank', 'flat', 'stake', 'mail'].includes(kind) }); KIND[kind](a, c, w, h);
  const tw = textWidth(label, 2), x = Math.max(4, Math.round((w - 8 - tw) / 2)), y = h - 34; a.px('#16171f', x - 4, y - 3, tw + 8, 16).px(lit ? '#f2e6c4' : '#aab0be', x - 3, y - 2, tw + 6, 14); a.text(label, x, y, lit ? '#23252f' : '#3b3d4c', 2);
  a.px('#23252f', w - 14, 5, 2, 9).px('#23252f', w - 17, 0, 8, 7).px(lit ? '#ffd76a' : '#4a4c5a', w - 16, 1, 6, 5).px(lit ? '#fff7d6' : '#5d6070', w - 16, 1, 2, 2); a.meta = { lamp: [w - 13, 3] };
  a.outline();
});
export const parkedTex = (z, kind) => tex(z, `yard_parked_${kind}`, 96, 60, (a) => { const w = 96, h = 60; under(a, w, h, { bogies: true }); if (kind === 'box') { KIND.box(a, '#9c4a3a', w, h); for (const [x, l] of [[14, 20], [30, 12], [74, 17]]) a.px('rgba(214,144,96,0.45)', x, 16, 2, l); a.text('NO 4471', 10, h - 26, '#f3ecd9', 1); } else { KIND.tank(a, '#3b3f4e', w, h); a.px('#f2c14e', 28, 28, 38, 4).px('#23252f', 28, 32, 38, 1); } a.outline(); });
export const shunterTex = (z) => tex(z, 'yard_shunter', 112, 78, (a) => {   // the yard's little diesel, facing west
  const w = 112, h = 78, c = '#e2792f'; a.meta = { lamp: [6, 42], stack: [32, 14], glass: [[66, 22, 13, 14], [83, 22, 13, 14]] };
  a.px('#16171f', 3, h - 20, w - 8, 8).px('#5d6070', 3, h - 20, w - 8, 2); for (let i = 0; i < 6; i++) a.px(i % 2 ? '#16171f' : '#f2c14e', 1, h - 34 + i * 4, 4, 4).px(i % 2 ? '#16171f' : '#f2c14e', w - 6, h - 34 + i * 4, 4, 4);
  for (const x of [22, 52, 84]) { a.oval(x, h - 9, 9, 9, '#16171f'); a.oval(x, h - 9, 7, 7, '#7d8296'); a.oval(x, h - 9, 4, 4, '#3b3d4c'); a.px('#c94f45', x - 1, h - 14, 2, 10); } a.px('#c94f45', 22, h - 10, 64, 3).px('#8a322b', 22, h - 8, 64, 1);
  a.rect(8, 30, 50, h - 50, (x, y) => (x % 9 === 0 && y > 34 && y < 52) ? shade(c, -0.35) : y > 53 ? shade(c, -0.18) : c); a.poly([[7, 30], [14, 23], [62, 23], [58, 30]], a.winter ? SNOWC : shade(c, 0.28)); a.px('#f2ecd9', 8, 46, 50, 4).px('#23252f', 27, 13, 10, 11).px('#6d7184', 27, 13, 10, 2);
  a.rect(58, 16, 42, h - 36, (x, y) => y > 40 ? c : '#f0ead9'); a.poly([[100, 16], [107, 10], [107, h - 26], [100, h - 20]], shade(c, -0.36)); a.poly([[54, 16], [62, 8], [112, 8], [104, 16]], a.winter ? SNOWC : '#4a4e62'); a.px('#30333f', 54, 16, 50, 2); for (const x of [66, 83]) a.px('#23314a', x - 1, 21, 15, 16).px('#5f87a8', x, 22, 13, 14).px('#a9d0e4', x, 22, 5, 5);
  a.text('08', 72, 44, '#f6f1e2', 2); a.oval(6, 42, 4, 4, '#23252f'); a.oval(6, 42, 3, 3, '#fff3cf'); a.px('#e9e0c8', 8, 20, 1, 10).px('#e9e0c8', 24, 20, 1, 5).px('#e9e0c8', 8, 19, 17, 1); a.outline();
});

// ------------------------------------------------------------------ the water tower, the mast, the footbridge
export const towerTex = (z) => tex(z, 'yard_tower', 100, 196, (a) => {
  const w = 64; for (const [x0, x1] of [[16, 12], [46, 50]]) a.poly([[x0, 74], [x0 + 4, 74], [x1 + 4, 172], [x1, 172]], '#4a4e5c');
  for (let y = 96; y < 176; y += 26) { a.line('#5d6272', 8, y, 56, y + 24, 2); a.line('#4a4e5c', 56, y, 8, y + 24, 2); a.px('#7d8294', 7, y, 50, 3); }
  for (const [x0, x1] of [[8, 3], [52, 57]]) { a.poly([[x0, 74], [x0 + 6, 74], [x1 + 6, 190], [x1, 190]], '#7d8294'); a.line('#aab0be', x0, 74, x1, 190); a.px('#8c8f9b', x1 - 3, 188, 13, 7).px('#c4c7d0', x1 - 3, 188, 13, 2); }
  a.drum(32, 24, 72, 29, 29, (k, y, u) => (k > 0.1 && k < 0.16) || (k > 0.48 && k < 0.54) || (k > 0.86 && k < 0.92) ? '#3b3f4e' : (Math.round((Math.asin(Math.max(-1, Math.min(1, u))) + 2) * 9) % 2 ? '#8a5c3c' : '#956543'), { curve: 0.16 });
  a.poly([[32, 2], [66, 24], [-2, 24]], (x, y) => a.winter ? SNOWC : shade('#565a70', x < 24 ? 0.18 : x < 40 ? 0 : -0.24)); a.oval(32, 24, 33, 5, a.winter ? '#dfe6f0' : '#3f4354'); a.px('#23252f', 31, -2, 3, 6);
  a.px('#f3ecd9', 24, 44, 3, 9).px('#f3ecd9', 30, 44, 7, 2).px('#f3ecd9', 35, 46, 2, 2).px('#f3ecd9', 30, 48, 7, 2).px('#f3ecd9', 30, 50, 2, 2).px('#f3ecd9', 30, 52, 7, 2);
  a.px('#3b3f4e', 2, 72, 60, 5).px('#7d8294', 2, 72, 60, 1); a.poly([[60, 60], [90, 66], [90, 72], [60, 67]], '#5d6272'); a.px('#8c8f9b', 60, 60, 30, 1); a.poly([[86, 66], [94, 66], [92, 92], [88, 92]], '#4a3b2f'); a.line('#23252f', 88, 66, 60, 42); for (let y = 78; y < 188; y += 6) a.px('#c4c7d0', 20, y, 8, 1); a.px('#aab0be', 20, 74, 1, 116).px('#aab0be', 28, 74, 1, 116);
  if (a.winter) for (let x = 4; x < 60; x += 4) a.px('#d8ecfa', x, 77, 2, 3 + HM(x, 2) % 9); a.outline();
});
export const mastTex = (z) => tex(z, 'yard_mast', 56, 176, (a) => {
  a.rect(12, 146, 32, 12, '#b7bac4'); a.px('#d6d8df', 12, 144, 32, 3); a.rect(12, 158, 32, 17, stone(['#8f929d', '#878a95'], 16, 8)); a.px('#6f7280', 32, 122, 14, 25).px('#a9adba', 32, 122, 14, 3).px('#4a4c5a', 38, 126, 1, 18).px('#f2c14e', 34, 130, 4, 4);
  for (const x of [20, 30]) a.px('#5d6272', x, 32, 3, 114).px('#8f95a6', x, 32, 1, 114); for (let y = 90; y < 144; y += 10) { a.line('#4a4e5c', 22, y, 31, y + 10); a.line('#4a4e5c', 31, y, 22, y + 10); } for (let y = 88; y < 144; y += 6) a.px('#c4c7d0', 12, y, 7, 1); a.px('#aab0be', 11, 84, 1, 62).px('#aab0be', 18, 84, 1, 62);
  a.px('#16171f', 13, 0, 28, 84).px('#2b2e3b', 15, 2, 24, 80).px('#f2c14e', 15, 2, 24, 2).px('#4a4e5c', 38, 2, 2, 80); for (let k = 0; k < 5; k++) { a.px('#0d0e14', 18, 7 + k * 15, 18, 3).px('#5d6272', 18, 6 + k * 15, 18, 1); a.oval(27, 14 + k * 15, 5, 5, '#0d0e14'); }
  a.px('#5d6272', 7, 84, 40, 4).px('#aab0be', 7, 84, 40, 1); for (let x = 7; x < 48; x += 8) a.px('#aab0be', x, 74, 1, 10); a.outline();
});
export const bridgeTex = (z, rows) => tex(z, 'yard_bridge', 76, rows * 32 + 30, (a) => {
  const h = rows * 32; a.meta = { lamps: [[6, 12], [70, 12], [6, h - 8], [70, h - 8]] };
  for (let y = 0; y < h; y += 7) { a.px(['#9a7048', '#916841', '#a57a50'][HM(y, 1) % 3], 8, 14 + y, 60, 7).px('#5d3d25', 8, 20 + y, 60, 1).px('rgba(255,232,196,0.2)', 8, 14 + y, 60, 1); if (a.winter) a.px('rgba(244,247,251,0.85)', 10, 14 + y, 16, 4).px('rgba(244,247,251,0.85)', 48, 15 + y, 18, 4); }
  for (const x of [2, 66]) { a.px('#2f5f58', x, 8, 8, h + 8).px('#4f8a80', x, 8, 3, h + 8).px('#1e403b', x + 6, 8, 2, h + 8); for (let y = 12; y < h + 8; y += 10) a.px('#8fc0b6', x + 1, y, 2, 2); }                       // plate girders
  for (const x of [0, 62]) for (const y of [0, h - 2]) { a.rect(x, y + 4, 14, 26, bricks(['#9a5b49', '#8c5040'], '#6b3f34', 8, 4)); a.px('#d8cbb0', x - 1, y + 2, 16, 4).px('#23252f', x + 5, y - 6, 4, 8).px('#ffe2a0', x + 4, y - 8, 6, 6); if (a.winter) a.px(SNOWC, x - 1, y, 5, 3).px(SNOWC, x + 10, y, 5, 3); }
  a.outline();
});

// ------------------------------------------------------------------ small things
const S = {
  crates: [52, 50, (a) => { const b = (x, y, w, h, c) => { a.poly([[x, y], [x + 6, y - 5], [x + w + 6, y - 5], [x + w, y]], a.winter ? SNOWC : shade(c, 0.25)); a.rect(x, y, w, h, vboards([c, shade(c, -0.06)], 6)); a.poly([[x + w, y], [x + w + 6, y - 5], [x + w + 6, y + h - 5], [x + w, y + h]], shade(c, -0.36)); a.px(shade(c, -0.3), x, y, w, 2).px(shade(c, -0.3), x, y + h - 2, w, 2).line(shade(c, -0.3), x + 1, y + h - 2, x + w - 2, y + 2, 2); }; b(2, 28, 22, 20, '#a97a4e'); b(26, 30, 18, 18, '#9d7046'); b(11, 9, 20, 18, '#b58a5a'); }],
  trolley: [56, 50, (a) => { a.px('#8c8f9b', 48, 4, 3, 36).px('#8c8f9b', 40, 4, 11, 2).px('#5d6070', 4, 38, 46, 5).px('#aab0be', 4, 38, 46, 1); for (const x of [12, 42]) { a.oval(x, 45, 4, 4, '#16171f'); a.px('#8c8f9b', x - 1, 44, 2, 2); } a.rect(6, 20, 20, 18, '#3f74b8'); a.px('#6f9ad0', 6, 20, 20, 2).px('#f3ecd9', 10, 26, 12, 5).rect(27, 24, 16, 14, '#c9a878'); a.px('#a5855a', 27, 30, 16, 2).rect(10, 9, 14, 11, '#d8574f'); a.px('#f0988c', 10, 9, 14, 2); }],
  sacks: [56, 42, (a) => { const s = (x, y, c) => { a.oval(x, y, 11, 8, c); a.oval(x - 3, y - 3, 6, 3, shade(c, 0.22)); a.px(shade(c, -0.35), x - 1, y - 9, 4, 3); }; s(14, 32, '#cbb48a'); s(34, 33, '#c2a97d'); s(45, 31, '#d3bd95'); s(24, 21, '#d3bd95'); s(38, 19, '#c9b084'); if (a.winter) a.oval(24, 15, 8, 3, SNOWC); }],
  drums: [50, 46, (a) => { for (const [x, y, c] of [[14, 10, '#3f74b8'], [36, 11, '#c94f45'], [25, 18, '#e2a13a']]) { a.drum(x, y, y + 22, 9, 9, (k) => (k > 0.3 && k < 0.36) || (k > 0.66 && k < 0.72) ? shade(c, -0.3) : c, { curve: 0.3 }); a.oval(x, y, 9, 3, shade(c, 0.25)); a.oval(x, y, 7, 2, a.winter ? SNOWC : shade(c, -0.1)); a.px('#23252f', x + 2, y - 1, 3, 2); } }],
  toolbox: [36, 28, (a) => { a.poly([[3, 12], [8, 7], [33, 7], [28, 12]], '#e0695c'); a.rect(3, 12, 25, 14, '#c94f45'); a.poly([[28, 12], [33, 7], [33, 20], [28, 26]], '#8a322b'); a.px('#aab0be', 10, 3, 14, 2).px('#aab0be', 10, 3, 2, 5).px('#aab0be', 22, 3, 2, 5).px('#f2c14e', 13, 16, 6, 4).px('#8c8f9b', 5, 1, 3, 8); }],
  scarecrow: [44, 72, (a) => { a.px('#8a6238', 20, 22, 4, 48).px('#8a6238', 6, 30, 32, 3); a.poly([[10, 28], [34, 28], [32, 50], [12, 50]], '#3f74b8'); a.px('#f2c14e', 6, 28, 6, 5).px('#f2c14e', 32, 28, 6, 5).px('#c94f45', 18, 36, 8, 7); a.oval(22, 19, 7, 7, '#e8cf9a'); a.px('#23252f', 19, 18, 2, 2).px('#23252f', 24, 18, 2, 2); a.poly([[10, 14], [34, 14], [28, 11], [26, 3], [18, 3], [16, 11]], '#a9774a'); if (a.winter) a.px(SNOWC, 17, 1, 10, 3); }],
  hut: [84, 92, (a) => { const c = ['#7a8a5a', '#728252', '#839463']; a.rect(8, 38, 56, 50, vboards(c, 7)); a.poly([[64, 38], [76, 30], [76, 80], [64, 88]], '#4d5a38'); a.poly([[4, 40], [14, 16], [70, 16], [68, 40]], tiles(['#6d7184', '#646879', '#767b8f'], 9, 6, a.winter ? 0.8 : 0)); a.poly([[70, 16], [80, 30], [68, 40]], '#454857'); a.px('#30333f', 4, 39, 65, 2).px('#5a3a30', 20, 4, 7, 14).px('#7a5244', 20, 4, 7, 2); a.px('#2f2a26', 34, 50, 20, 38).rect(36, 52, 16, 36, vboards(['#5d4a38', '#54422f'], 6)); a.px('#f2c14e', 48, 70, 2, 3); a.meta = { glass: [] }; win(a, 14, 52, 13, 12, { glass: a.meta.glass, bars: [1, 1] }); a.px('#8a6238', 58, 60, 3, 28).px('#8c8f9b', 55, 56, 9, 6); }],
};
export const smallTex = (z, name) => tex(z, `yard_${name}`, S[name][0], S[name][1], (a) => { S[name][2](a); a.outline(); });
export const hasSmall = (name) => name in S;
// A semaphore: its arm level for stop, dropped for clear.
export const semaphoreTex = (z, clear) => tex(z, `yard_semaphore${clear ? 1 : 0}`, 60, 118, (a) => {
  a.px('#5d6272', 33, 108, 14, 8).px('#e9e6dc', 38, 8, 5, 102).px('#b3b0a6', 41, 8, 2, 102).px('#23252f', 38, 90, 5, 20).px('#23252f', 36, 4, 9, 5); for (let y = 44; y < 106; y += 7) a.px('#8c8f9b', 43, y, 6, 1); a.px('#8c8f9b', 48, 42, 1, 66);
  const s = clear ? 0.72 : 0; for (let k = 0; k < 34; k++) { const x = 36 - k, y = 14 + k * s; a.px(k > 23 && k < 28 ? '#f6f1e2' : '#d8493d', x, y, 1, 10).px('#f08a7c', x, y, 1, 1); } a.oval(44, 19, 6, 6, '#23252f'); a.oval(44, 19, 4, 4, clear ? '#6cc48a' : '#e2614f'); a.meta = { lamp: [44, 19] }; a.outline();
});
export { HOUSE, TOWER, MAST };
