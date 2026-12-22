// Decomposition Docks' landmarks and small things, drawn at twice the tiles' density (scenes/side-art.js): the Harbour
// Master's office, the fish market, the warehouses, the lighthouse, the crane, MV First Slice, the harbour's boats and
// everything that stands on the quay. Each function returns a texture key; zone-docks.js places them.
import { hash2, shade } from '../world/util.js';
import { textWidth } from '../world/pixelfont.js';
import { tex, win, boards, vboards, bricks, tiles, stone, dark, SNOWC } from './side-art.js';
import { OFFICE, MARKET, WAREHOUSE, LIGHTHOUSE, CRANE, SHIP } from '../world/docksmap.js';

const HM = (x, y) => hash2(x + 5, y + 71);
const plate = (a, label, cx, y, { bg = '#23314a', fg = '#f6f1e2', trim = '#d9b25a', s = 2, pad = 8 } = {}) => {
  const w = textWidth(label, s) + pad * 2, h = 5 * s + 8, x = Math.round(cx - w / 2);
  a.px(shade(bg, -0.55), x - 2, y - 2, w + 4, h + 4); a.px(trim, x - 1, y - 1, w + 2, h + 2); a.px(bg, x + 1, y + 1, w - 2, h - 2); a.px(shade(bg, 0.18), x + 1, y + 1, w - 2, 1);
  a.text(label, x + pad, y + 4, fg, s); return [x, y, w, h];
};
// a wall lamp's bracket; its light is added by the scene at meta.lamps
const bracket = (a, x, y) => { a.px('#23252f', x - 1, y, 3, 8); a.px('#23252f', x - 5, y + 6, 10, 2); a.px('#f2d28a', x - 3, y + 8, 6, 6); a.px('#fff3cf', x - 3, y + 8, 2, 4); a.px('#23252f', x - 4, y + 14, 8, 2); (a.meta.lamps = a.meta.lamps || []).push([x, y + 11]); };

// ------------------------------------------------------------------ the Harbour Master's office
// Two storeys of cream weatherboard on a stone footing, a hipped teal roof, and a glazed lookout with the harbour lamp.
export const officeTex = (z) => tex(z, 'docks_office', OFFICE.w * 2, OFFICE.h * 2, (a) => {
  a.meta = { glass: [], lamps: [], lookout: [] }; const G = a.meta.glass;
  const x0 = 20, x1 = 194, xs = 214, yE = 104, yB = 212, L = 14;          // front from x0 to x1, side to xs, lifted L
  const wall = ['#ece3cb', '#e7ddc3', '#f0e8d3', '#e4d9be'], bd = boards(wall, 7), sd = boards(wall.map(c => shade(c, -0.24)), 7);
  const teal = ['#2f6a70', '#2b6268', '#357479', '#2a5c63'], rf = tiles(teal, 10, 7, a.winter ? 0.72 : 0), rs = tiles(teal.map(c => shade(c, -0.24)), 10, 7, a.winter ? 0.55 : 0);
  a.poly([[x1, yE - 4], [xs, yE - L - 4], [xs, yB - L], [x1, yB]], (x, y) => sd(x, y + Math.round((x - x1) * 0.7)));
  a.rect(x0, yE, x1 - x0, yB - yE, bd);
  a.rect(x0, yB - 12, x1 - x0, 12, stone(['#a49a8a', '#9a907f', '#b0a696'], 16, 6)); a.poly([[x1, yB - 12], [xs, yB - 12 - L], [xs, yB - L], [x1, yB]], '#6f675b');
  a.px('#fbf6e8', x0, yE, 5, yB - yE - 12).px('#fbf6e8', x1 - 5, yE, 5, yB - yE - 12).px('#c9bd9f', x1 - 2, yE, 2, yB - yE - 12).px('#b7ab8d', xs - 3, yE - L + 2, 3, yB - yE - 14);
  // roof: the front slope, the right-hand hip, the ridge
  a.poly([[54, 52], [170, 52], [x1 + 8, yE], [x0 - 10, yE]], rf); a.poly([[170, 52], [184, 60], [xs + 8, yE - L], [x1 + 8, yE]], rs);
  a.line('#1c4247', x1 + 7, yE, 170, 52, 2); a.line('#4d9096', 54, 52, x0 - 9, yE, 2); a.px('#4d9096', 54, 50, 116, 3); a.px('#8fc0c2', 54, 50, 116, 1);
  a.px('#173a3f', x0 - 10, yE, x1 - x0 + 18, 2).px('#f6f0df', x0 - 8, yE + 2, x1 - x0 + 14, 3).px('#b9ae92', x0 - 8, yE + 5, x1 - x0 + 14, 1).px('rgba(30,24,30,0.3)', x0, yE + 6, x1 - x0, 5);
  a.line('#173a3f', x1 + 8, yE, xs + 8, yE - L, 2); if (a.winter) for (let x = x0 - 6; x < x1 + 6; x += 5) a.px('#dbe9f7', x, yE + 5, 2, 3 + HM(x, 1) % 6);
  // chimney
  a.rect(66, 34, 16, 26, bricks(['#9a5b49', '#8c5040', '#a86a56'], '#6b3f34', 8, 4)); a.px('#6b3f34', 78, 34, 4, 26).px('#cbbfa8', 63, 30, 22, 5).px('#8f8471', 63, 34, 22, 1).px('#5a3a30', 68, 26, 5, 5).px('#5a3a30', 76, 26, 5, 5); if (a.winter) a.px(SNOWC, 63, 28, 22, 3);
  // the lookout: a glazed box with a gallery, a hipped cap and the harbour lamp
  a.rect(116, 38, 46, 22, boards(wall, 6)); a.poly([[162, 38], [172, 31], [172, 58], [162, 60]], '#b4a98c');
  a.px('#2b3040', 110, 36, 60, 3).px('#e7dfcb', 110, 33, 60, 3); for (let x = 110; x < 170; x += 8) a.px('#e7dfcb', x, 27, 2, 8); a.px('#e7dfcb', 110, 26, 60, 2);
  a.px('#23303f', 118, 14, 42, 20); for (let i = 0; i < 4; i++) { const gx = 120 + i * 10; a.rect(gx, 16, 8, 16, (x, y) => (x - gx + y - 16) > 6 && (x - gx + y - 16) < 10 ? '#8fb7cf' : '#4b6b88'); a.meta.lookout.push([gx, 16, 8, 16]); } a.poly([[160, 14], [168, 9], [168, 30], [160, 34]], '#1b2632');
  a.poly([[126, 2], [154, 2], [166, 14], [112, 14]], tiles(teal, 8, 5, a.winter ? 0.8 : 0)); a.poly([[154, 2], [162, 0], [174, 9], [166, 14]], '#1e484d'); a.px('#173a3f', 112, 13, 55, 2); a.px('#23252f', 139, -4, 3, 7);
  // upper windows with flower boxes, the name board, lower bay window, porch and door
  for (const [i, x] of [[0, 34], [1, 66], [2, 128], [3, 160]]) win(a, x, 116, 20, 24, { glass: G, bars: [1, 1], box: i === 1 || i === 2 ? '#d8574f' : null });
  win(a, 98, 114, 18, 18, { glass: G, bars: [1, 1] });
  plate(a, 'HARBOUR MASTER', 107, 145);
  // bay window
  a.px('#8c8069', 28, 168, 58, 38); a.rect(30, 170, 54, 34, boards(wall, 6)); a.poly([[26, 164], [88, 164], [84, 170], [30, 170]], '#2b6268'); a.px('#4d9096', 26, 163, 62, 2); if (a.winter) a.px(SNOWC, 26, 161, 62, 3);
  for (let i = 0; i < 3; i++) win(a, 33 + i * 17, 174, 13, 20, { glass: G, bars: [0, 1], sill: false }); a.px('#cfc4a8', 30, 198, 54, 3);
  win(a, 146, 168, 32, 24, { glass: G, bars: [3, 1], box: '#e8b23c' });
  // porch: a small gable on two posts over the door
  a.px('rgba(30,24,30,0.28)', 92, 170, 42, 36); a.px('#3a2c22', 98, 170, 28, 42); a.rect(100, 172, 24, 40, vboards(['#2e6b73', '#2a636b', '#33757d'], 6)); a.px('#e8dcc0', 104, 176, 16, 12); a.rect(105, 177, 14, 10, '#4b6b88'); a.px('#e8dcc0', 111, 177, 2, 10); G.push([105, 177, 14, 10]); a.px('#e8c25a', 119, 194, 3, 4).px('#c9a04a', 104, 206, 16, 3);
  a.poly([[90, 168], [112, 154], [134, 168]], '#f3ebd6'); a.poly([[86, 168], [112, 150], [138, 168], [134, 171], [112, 156], [90, 171]], a.winter ? SNOWC : '#2f6a70'); a.px('#d9b25a', 108, 160, 8, 6).px('#8a6a2a', 111, 161, 2, 4);
  for (const x of [91, 129]) { a.px('#fbf6e8', x, 170, 4, 42).px('#b9ae92', x + 3, 170, 1, 42); } a.px('#b0a696', 88, 208, 48, 5).px('#d6ccba', 88, 208, 48, 2);
  // life ring, barometer, tide board, a lantern each side of the door
  a.oval(140, 178, 0, 0, '#000'); a.oval(141, 184, 0, 0, '#000');
  a.oval(185, 182, 7, 7, '#e2614f'); a.oval(185, 182, 3, 3, '#cfc4a8'); a.px('#f7f2e4', 183, 175, 4, 4).px('#f7f2e4', 183, 185, 4, 4).px('#f7f2e4', 178, 180, 4, 4).px('#f7f2e4', 188, 180, 4, 4);
  bracket(a, 86, 176); bracket(a, 139, 176);
  // side windows
  for (const y of [118, 170]) { a.poly([[199, y - 2], [210, y - 10], [210, y + 14], [199, y + 22]], '#cfc6ae'); a.poly([[201, y], [208, y - 5], [208, y + 13], [201, y + 18]], '#26304a'); }
  if (!a.winter) for (let i = 0; i < 70; i++) { const y = 211 - (HM(i, 2) % 46) * (1 - (i % 10) / 14), x = x0 + HM(i, 5) % 12; a.px(['#4f8546', '#3c6a3a', '#6aa356'][i % 3], x, y, 3, 3); }   // a climber on the corner
  a.outline();
});

// ------------------------------------------------------------------ the fish market: an open hall of four bays under a clay roof
export const marketTex = (z) => tex(z, 'docks_market', MARKET.w * 2, MARKET.h * 2, (a) => {
  a.meta = { glass: [], lamps: [] };
  const x0 = 10, x1 = 206, xs = 226, yE = 66, yB = 152, L = 14, clay = ['#c0664a', '#b45c42', '#cb7255', '#a9543c'], br = bricks(['#cdbb9a', '#c5b291', '#d5c4a5'], '#a3916f', 12, 6);
  a.poly([[x1, yE], [xs, yE - L], [xs, yB - L], [x1, yB]], (x, y) => shade(br(x, y + Math.round((x - x1) * 0.7)), -0.26));
  a.rect(x0, yE, x1 - x0, yB - yE, br);
  a.poly([[30, 22], [194, 22], [x1 + 8, yE], [x0 - 9, yE]], tiles(clay, 8, 6, a.winter ? 0.7 : 0)); a.poly([[194, 22], [206, 28], [xs + 7, yE - L], [x1 + 8, yE]], tiles(clay.map(c => shade(c, -0.26)), 8, 6, a.winter ? 0.5 : 0));
  a.px('#e39a7c', 30, 20, 164, 3); a.line('#7c3a29', 194, 22, x1 + 7, yE, 2); a.px('#6e3426', x0 - 9, yE, x1 - x0 + 17, 2).px('#efe5cd', x0 - 6, yE + 2, x1 - x0 + 12, 3); a.line('#6e3426', x1 + 8, yE, xs + 7, yE - L, 2);
  // the lantern along the ridge, letting the light in
  a.rect(66, 8, 92, 12, '#efe5cd'); for (let i = 0; i < 9; i++) { a.px('#4b6b88', 69 + i * 10, 10, 7, 8).px('#7fa6c0', 69 + i * 10, 10, 7, 2); a.meta.glass.push([69 + i * 10, 10, 7, 8]); } a.poly([[68, 0], [156, 0], [164, 8], [60, 8]], tiles(clay, 8, 4, a.winter ? 0.8 : 0)); a.poly([[158, 8], [164, 8], [172, 4], [172, 17], [158, 20]], '#a59a80');
  // four bays: deep shade inside, a stall in each, striped awnings
  const stripes = [['#2f7f86', '#f3ecd9'], ['#c94f45', '#f3ecd9'], ['#d99a35', '#f3ecd9'], ['#3f6fa8', '#f3ecd9']];
  for (let i = 0; i < 4; i++) {
    const bx = 18 + i * 47, bw = 40;
    a.px('#6d5f49', bx - 2, 74, bw + 4, 78); a.rect(bx, 76, bw, 76, (x, y) => y < 96 ? '#231f2b' : y < 112 ? '#2e2934' : '#3a333b');
    for (let k = 0; k < 3; k++) { a.px('#5a4a3a', bx + 6 + k * 12, 92, 1, 7).px('#f6d58c', bx + 4 + k * 12, 99, 5, 3).px('#fff3cf', bx + 5 + k * 12, 99, 2, 2); }  // hanging lamps
    a.meta.lamps.push([bx + 20, 100]);
    // the stall: a sloping bed of ice with the day's catch, a price card, crates below
    a.poly([[bx + 1, 126], [bx + bw - 1, 126], [bx + bw + 1, 138], [bx - 1, 138]], (x, y) => HM(x, y) % 5 === 0 ? '#ffffff' : '#d5e8f2'); a.px('#7a5a3c', bx - 1, 138, bw + 2, 3).px('#9c7650', bx - 1, 138, bw + 2, 1).rect(bx, 141, bw, 11, vboards(['#8a6644', '#7e5c3c'], 7));
    for (let k = 0; k < 7; k++) { const fx = bx + 3 + k * 5, fy = 128 + (k % 2) * 4, c = [['#9fb4c4', '#e8876a', '#7d93a8'], ['#e2614f', '#f09a7c', '#d8574f'], ['#b9c7cf', '#8ea2b0', '#cfd9de'], ['#d8a04a', '#8a5a7a', '#9fb4c4']][i][k % 3]; a.px(shade(c, -0.4), fx, fy, 6, 3).px(c, fx, fy, 5, 2).px('#fff', fx + 1, fy, 1, 1); }
    a.px('#1f2a33', bx + 27, 116, 11, 9).px('#f3ecd9', bx + 29, 118, 6, 1).px('#f3ecd9', bx + 29, 121, 4, 1);
    const [c1, c2] = stripes[i]; for (let k = 0; k < 8; k++) { const col = k % 2 ? c2 : c1, ax = bx - 3 + k * 5.75; a.poly([[ax + 1.5, 76], [ax + 7, 76], [ax + 6, 92], [ax, 92]], (x, y) => shade(col, y < 79 ? 0.15 : -(y - 79) * 0.012)); a.px(shade(col, -0.2), ax, 92, 6, 3).px(shade(col, -0.35), ax + 1, 95, 4, 1); }
    if (a.winter) a.px(SNOWC, bx - 3, 74, 46, 4);
    a.px('rgba(20,16,26,0.35)', bx, 96, bw, 4);
  }
  for (const x of [11, 58, 105, 152, 199]) { a.px('#e3d6b8', x, 72, 6, 80).px('#a3916f', x + 5, 72, 2, 80).px('#f3ecd9', x, 72, 2, 80).px('#b7a98b', x - 1, 146, 9, 6); }
  plate(a, 'FISH MARKET', 112, 44, { bg: '#1f5560', trim: '#efe5cd' }); a.px('#5b3126', 74, 58, 2, 8).px('#5b3126', 148, 58, 2, 8);
  a.outline();
});

// ------------------------------------------------------------------ two brick warehouses, gable to the quay
export const warehouseTex = (z) => tex(z, 'docks_warehouse', WAREHOUSE.w * 2, WAREHOUSE.h * 2, (a) => {
  a.meta = { glass: [], lamps: [] }; const yB = 180;
  const house = (x0, x1, yE, yP, cols, mortar, no, slate) => {
    const mid = (x0 + x1) / 2, br = bricks(cols, mortar, 10, 5), L = 16, sw = 14;
    if (slate) { a.poly([[x1, yE], [x1 + sw, yE - L], [x1 + sw, yB - L], [x1, yB]], (x, y) => shade(br(x, y + Math.round((x - x1) * 1.1)), -0.3)); a.poly([[mid, yP], [mid + sw, yP - L], [x1 + sw + 5, yE - L + 3], [x1 + 5, yE + 4]], tiles(['#56586a', '#4d4f61', '#5f6175'], 9, 6, a.winter ? 0.7 : 0)); a.line('#83869c', mid, yP - 1, mid + sw, yP - L, 2); }
    a.poly([[x0, yE], [mid, yP], [x1, yE], [x1, yB], [x0, yB]], br);
    for (const s of [-1, 1]) { const ex = s < 0 ? x0 - 5 : x1 + 5; a.poly([[mid, yP - 7], [ex, yE - 1], [ex, yE + 5], [mid, yP + 1]], s < 0 ? '#e6dac0' : '#c4b799'); if (a.winter) a.line(SNOWC, mid, yP - 9, ex, yE - 3, 3); }
    a.px('#efe5cd', mid - 5, yP - 9, 10, 6);
    // stone bands, pilasters
    a.px('#d8cbb0', x0, 122, x1 - x0, 4).px('#a3967c', x0, 126, x1 - x0, 1); a.px(shade(cols[0], 0.14), x0, yE + 2, 5, yB - yE - 2).px(shade(cols[0], -0.2), x1 - 5, yE + 2, 5, yB - yE - 2); a.rect(x0, yB - 8, x1 - x0, 8, stone(['#9a9186', '#8f867b'], 14, 8));
    // the hoist beam and its loft doors
    a.px('#2b2c36', mid - 2, yP + 8, 4, 14).px('#4a4c5a', mid - 1, yP + 8, 1, 14).px('#2b2c36', mid - 1, yP + 22, 1, 8).px('#2b2c36', mid - 3, yP + 29, 5, 2);
    for (const y of [yP + 34, 92]) { if (y > 96) continue; a.px('#3a2a20', mid - 13, y - 2, 26, 28); a.rect(mid - 11, y, 22, 24, vboards(['#3f7d86', '#387079', '#468892'], 6)); a.px('#2a565d', mid, y, 1, 24).px('#23252f', mid - 9, y + 4, 7, 2).px('#23252f', mid + 3, y + 4, 7, 2).px('#d8cbb0', mid - 14, y + 24, 28, 3); }
    for (const wx of [x0 + 10, x1 - 22]) if (x1 - x0 > 70) { win(a, wx, 94, 12, 16, { frame: '#d8cbb0', glass: a.meta.glass, bars: [1, 2] }); a.px('#d8cbb0', wx - 3, 88, 18, 3); }
    // the big sliding door on its rail, half open, sacks and crates in the dark inside
    a.px('#3a2a20', mid - 24, 132, 48, 48); a.rect(mid - 22, 134, 44, 46, '#201c26'); a.rect(mid - 22, 134, 25, 46, vboards(['#8a5a3a', '#7e5134', '#956343'], 7)); a.line('#5d3a24', mid - 21, 136, mid + 2, 178, 2); a.px('#5d3a24', mid - 22, 154, 25, 3); a.px('#4a4c5a', mid - 27, 130, 54, 3).px('#7d8090', mid - 27, 130, 54, 1);
    a.px('#9c7650', mid + 6, 164, 13, 16).px('#7a5636', mid + 6, 171, 13, 1).px('#c9a878', mid + 8, 154, 10, 10).px('#a5855a', mid + 8, 161, 10, 3);
    a.px('#d8cbb0', x0 + 8, 136, 16, 14).px('#6b3f34', x0 + 9, 137, 14, 12); a.text(no, x0 + 13, 139, '#f3ecd9', 2); bracket(a, x1 - 12, 134);
  };
  house(92, 176, 78, 36, ['#a5604c', '#985543', '#b06b56', '#9d5a48'], '#6f4237', '8', true);
  house(8, 92, 66, 22, ['#8f4f45', '#84473e', '#99584c', '#8a4b41'], '#5d332d', '7', false);
  a.poly([[50, 15], [66, 3], [176, 12], [134, 29], [92, 60]], () => null);
  a.outline();
});

// ------------------------------------------------------------------ the lighthouse at the end of the breakwater
export const lighthouseTex = (z) => tex(z, 'docks_lighthouse', LIGHTHOUSE.w * 2, LIGHTHOUSE.h * 2, (a) => {
  const cx = 42; a.meta = { lamp: [cx, 27], glass: [] };
  // keeper's hut leaning on the tower, to the right
  a.rect(56, 162, 26, 36, stone(['#d9d2c2', '#cfc7b5', '#e2dccd'], 12, 7)); a.poly([[52, 163], [58, 148], [80, 148], [87, 163]], tiles(['#a9443a', '#9c3c33', '#b54f44'], 8, 5, a.winter ? 0.8 : 0)); a.px('#3a2a20', 64, 176, 13, 22).rect(65, 177, 11, 21, vboards(['#2e6b73', '#2a636b'], 5)); a.px('#e8c25a', 73, 187, 2, 2);
  a.drum(cx, 190, 198, 26, 28, () => '#9a958c', { curve: 0.3 });
  a.drum(cx, 48, 190, 15, 23, (k, y) => (y > 78 && y < 104) || (y > 138 && y < 166) ? ((y - 78) % 9 === 0 ? '#9c3c33' : '#c2493d') : (Math.floor(y) % 11 === 0 ? '#d8d2c4' : '#f1ecdf'), { curve: 0.24 });
  for (const y of [64, 118, 172]) { a.px('#6b6458', cx - 5, y - 2, 10, 14).px('#22304a', cx - 3, y, 6, 10).px('#4b6b88', cx - 3, y, 6, 2); a.meta.glass.push([cx - 3, y, 6, 10]); }
  // gallery, lantern room, cap and vane
  a.drum(cx, 42, 48, 21, 19, () => '#3b3f50', { curve: 0.22 }); for (let x = cx - 21; x <= cx + 20; x += 5) a.px('#d9d2c2', x, 32, 1, 12); a.px('#d9d2c2', cx - 21, 32, 42, 1).px('#aaa394', cx - 21, 37, 42, 1);
  a.rect(cx - 11, 17, 22, 24, (x, y) => { const u = (x - cx) / 11; return Math.abs(((x - cx + 11) % 7) - 6) < 1 ? '#2b2f3e' : u < -0.3 ? '#a9cfe0' : u < 0.35 ? '#ffe9a6' : '#5f8296'; }); a.px('#fff7d6', cx - 3, 22, 6, 12).px('#f2c14e', cx - 2, 34, 4, 3);
  a.poly([[cx - 4, 4], [cx + 4, 4], [cx + 14, 17], [cx - 14, 17]], (x) => shade('#b8423a', x < cx - 4 ? 0.18 : x < cx + 3 ? 0 : -0.26)); a.px('#7c2a25', cx - 14, 16, 28, 2).px('#2b2f3e', cx - 1, 0, 2, 5); if (a.winter) a.poly([[cx - 4, 4], [cx + 2, 4], [cx + 4, 11], [cx - 10, 12]], SNOWC);
  a.outline();
});

// ------------------------------------------------------------------ the crane: a portal on rails, a turning cab, a long lattice jib
export const craneTex = (z) => tex(z, 'docks_crane', CRANE.w * 2, CRANE.h * 2, (a) => {
  const Y = '#e6a52e', YL = '#f7c95c', YD = '#a9701c', yB = CRANE.h * 2 - 2;
  const beam = (x0, y0, x1, y1, t) => { a.poly([[x0, y0], [x0 + t, y0], [x1 + t, y1], [x1, y1]], Y); a.line(YL, x0, y0, x1, y1, 2); a.line(YD, x0 + t - 2, y0, x1 + t - 2, y1, 2); };
  // far legs, then near legs with cross bracing
  for (const [x0, x1] of [[34, 28], [80, 86]]) a.poly([[x0, 128], [x0 + 6, 128], [x1 + 6, yB - 22], [x1, yB - 22]], YD);
  for (const [xa, xb, ya, yb] of [[26, 88, 158, 208], [88, 26, 158, 208]]) a.line(YD, xa, ya, xb, yb, 3);
  beam(22, 122, 6, yB - 12, 11); beam(88, 122, 104, yB - 12, 11);
  for (const bx of [1, 97]) { a.px('#2b2c36', bx, yB - 14, 24, 9).px('#5d6070', bx, yB - 14, 24, 2); for (const wx of [bx + 2, bx + 14]) { a.oval(wx + 4, yB - 4, 4, 4, '#16171f'); a.px('#8c8f9b', wx + 3, yB - 5, 2, 2); } a.px('#f7c95c', bx + 2, yB - 11, 4, 3).px('#16171f', bx + 6, yB - 11, 4, 3).px('#f7c95c', bx + 10, yB - 11, 4, 3).px('#16171f', bx + 14, yB - 11, 4, 3); }
  a.px(YD, 14, 150, 94, 10).px(Y, 14, 150, 94, 7).px(YL, 14, 150, 94, 2);                              // the portal's girder
  a.px('#16171f', 18, 153, 34, 1); a.text('PORT 1', 44, 152, '#5d3a10', 1);
  // ladder up the left leg, a stair landing
  for (let y = 164; y < yB - 16; y += 6) a.px('#2b2c36', 22 - (y - 164) * 0.13, y, 7, 1);
  a.px('#4a4c5a', 12, 118, 96, 6).px('#8c8f9b', 12, 118, 96, 2); for (let x = 12; x < 108; x += 8) a.px('#f7c95c', x, 106, 1, 12); a.px('#f7c95c', 12, 106, 96, 1);  // deck and rail
  a.drum(60, 104, 118, 22, 22, () => '#6f7280', { curve: 0.2 });                                            // slewing ring
  // machine house with counterweight, the driver's cab
  a.px('#33343f', 82, 66, 30, 40); a.rect(84, 68, 26, 36, stone(['#8c8f9b', '#83868f'], 26, 9)); a.text('12T', 90, 82, '#23252f', 1);
  a.rect(40, 58, 46, 48, (x, y) => { const f = (x - 40) % 8; return f === 7 ? YD : f === 0 ? YL : Y; }); a.px(YL, 40, 56, 46, 3).px(YD, 40, 100, 46, 6); a.poly([[86, 58], [96, 50], [96, 68], [86, 104]], YD); a.poly([[40, 56], [50, 48], [96, 48], [86, 56]], a.winter ? SNOWC : '#f3d283');
  a.px('#2b2c36', 52, 66, 26, 3).px('#2b2c36', 52, 72, 26, 3).px('#2b2c36', 52, 78, 26, 3);
  a.rect(12, 62, 28, 38, '#d8dbe2'); a.poly([[12, 62], [20, 55], [48, 55], [40, 62]], a.winter ? SNOWC : '#eef0f4'); a.rect(14, 65, 16, 22, (x, y) => (x + y) % 23 > 5 && (x + y) % 23 < 10 ? '#a9d3e8' : '#5d8ba8'); a.px('#d8dbe2', 21, 65, 2, 22).rect(33, 66, 6, 18, '#5d8ba8'); a.px('#c94f45', 12, 92, 28, 4).px('#9aa0ae', 36, 62, 4, 38);
  // the A-frame mast that holds the jib's stays
  a.line(YD, 78, 56, 70, 6, 4); a.line(Y, 58, 56, 68, 6, 5); a.line(YL, 58, 56, 68, 6, 1); a.px('#2b2c36', 64, 2, 12, 7).px('#c94f45', 68, 0, 4, 3);
  a.meta = { pivot: [44, 62], mast: [68, 6], beacon: [70, 1] };
  a.outline();
});
export const JIB = { w: 200, h: 26 };
export const jibTex = (z) => tex(z, 'docks_jib', JIB.w, JIB.h, (a) => {
  // drawn level, pointing left from its foot at the right; the scene tilts it
  const Y = '#e6a52e', YL = '#f7c95c', YD = '#a9701c', W = JIB.w;
  const top = x => 11 - 7 * Math.min(1, x / 60) * (x > 150 ? (W - x) / 50 : 1), bot = x => 15 + 6 * Math.min(1, x / 60) * (x > 150 ? (W - x) / 50 : 1);
  for (let x = 6; x < W - 4; x += 11) { a.line(YD, x, top(x), x + 5, bot(x + 5), 2); a.line(Y, x + 5, bot(x + 5), x + 11, top(x + 11), 2); }
  for (let x = 2; x < W - 2; x++) { a.px(YL, x, top(x), 1, 1).px(Y, x, top(x) + 1, 1, 2).px(Y, x, bot(x), 1, 2).px(YD, x, bot(x) + 2, 1, 1); }
  a.oval(5, 13, 5, 5, '#3b3d4c'); a.oval(5, 13, 2, 2, '#aab0be'); a.px('#c94f45', 12, 3, 5, 3); a.oval(W - 6, 13, 5, 6, '#4a4c5a');
  a.outline();
});
export const crateTex = (z) => tex(z, 'docks_hookcrate', 40, 46, (a) => {
  a.px('#2b2c36', 17, 0, 6, 7).px('#c94f45', 15, 4, 10, 5).px('#2b2c36', 19, 9, 2, 4); a.line('#3b3d4c', 20, 12, 5, 21); a.line('#3b3d4c', 20, 12, 35, 21);
  a.poly([[4, 20], [10, 15], [38, 15], [33, 20]], '#c99a66'); a.poly([[33, 20], [38, 15], [38, 38], [33, 44]], '#7c5432'); a.rect(4, 20, 29, 24, vboards(['#a97a4e', '#9d7046', '#b38458'], 7)); a.px('#7c5432', 4, 20, 29, 3).px('#7c5432', 4, 41, 29, 3).px('#7c5432', 4, 20, 3, 24).px('#7c5432', 30, 20, 3, 24); a.line('#7c5432', 7, 40, 29, 23, 3); a.outline();
});

// ------------------------------------------------------------------ MV First Slice, a small coaster, bow to the east
export const shipTex = (z) => tex(z, 'docks_ship', SHIP.w * 2, SHIP.h * 2, (a) => {
  const W = SHIP.w * 2, HH = SHIP.h * 2, keel = HH - 3; a.meta = { glass: [], lamps: [], mast: [322, 14], bridge: [84, 40] };
  const sheer = (x) => 176 - 0.00033 * (x - 150) ** 2 * (x > 150 ? 1.05 : 0.5) - (x > 350 ? (x - 350) * 0.12 : 0);     // the deck line, rising to the bow
  const xl = (y) => 10 + Math.max(0, (y - 172)) ** 1.35 * 0.09, xr = (y) => 420 - Math.max(0, y - 150) * 0.62 - Math.max(0, y - 215) * 0.9;
  // the deck, seen from above: the far bulwark, steel deck, coamings
  a.poly([[22, 158], [330, 150], [404, 140], [418, 138], [400, 160], [340, 176], [14, 176]], (x, y) => (y + x) % 29 === 0 ? '#6d4a43' : HM(x >> 2, y >> 1) % 9 === 0 ? '#84584e' : '#8e6056');
  for (let x = 20; x < 414; x++) { const y = sheer(x) - 20 + (x > 340 ? (x - 340) * 0.09 : 0); a.px('#dcd6c7', x, y, 1, 5).px('#9d978a', x, y + 5, 1, 2); }
  // hull: white rail strake, blue topsides, red bottom, shaded toward stern and bow
  for (let x = 8; x < 422; x++) for (let y = Math.round(sheer(x)); y <= keel; y++) {
    if (x < xl(y) || x > xr(y)) continue; const d = y - sheer(x), u = x / W;
    let c = d < 3 ? '#fbf8ef' : d < 9 ? '#e9e4d6' : d < 11 ? '#1c2f52' : y > keel - 21 ? '#b0443a' : y > keel - 24 ? '#f1ece0' : '#2f5490';
    let k = u < 0.05 ? -0.25 : u < 0.5 ? 0.06 - Math.abs(u - 0.3) * 0.16 : -(u - 0.5) * 0.52; k -= (d / 90) * 0.16; if (d >= 11 && y <= keel - 24) { if ((x + 11) % 44 === 0 || Math.round(d) === 30) k -= 0.12; if (HM(x >> 1, y >> 2) % 31 === 0) k -= 0.05; }
    a.px(shade(c, k), x, y, 1, 1);
  }
  for (const [x, l] of [[44, 26], [126, 18], [214, 22], [292, 15], [362, 24]]) for (let i = 0; i < l; i++) a.px(`rgba(150,84,48,${(0.5 * (1 - i / l)).toFixed(2)})`, x + (HM(i, x) % 2), sheer(x) + 12 + i, 2, 1);  // rust from the scuppers
  for (let x = 26; x < 400; x += 24) { const y = sheer(x) + 14; if (x > 104 && x < 230) continue; a.oval(x, y + 6, 4, 4, '#cfd6e2'); a.oval(x, y + 6, 3, 3, '#1b2436'); a.px('#6d8db0', x - 2, y + 4, 2, 2); a.meta.glass.push([x - 2, y + 4, 4, 4]); }
  a.text('MV FIRST SLICE', 122, 193, '#fbf8ef', 2); for (let i = 0; i < 4; i++) a.text(String(8 - i * 2), 26, 196 + i * 9, '#f1ece0', 1);
  a.px('#16171f', 384, 172, 8, 8).px('#c9ced8', 386, 178, 2, 12).px('#c9ced8', 381, 188, 12, 3).px('#c9ced8', 380, 184, 3, 5).px('#c9ced8', 391, 184, 3, 5);  // anchor
  // hatches with their covers, a stack of the crates that made the cut, deck pipes
  for (let i = 0; i < 4; i++) { const hx = 118 + i * 50, hy = sheer(hx + 20) - 20; a.poly([[hx, hy + 6], [hx + 7, hy], [hx + 44, hy], [hx + 40, hy + 6]], '#c0905a'); a.rect(hx, hy + 6, 40, 11, vboards(['#a5793f', '#98703a', '#b08347'], 8)); a.px('#5f4522', hx, hy + 15, 40, 3).px('#dcb27a', hx, hy + 6, 40, 1).px('#5f4522', hx + 19, hy, 2, 17); a.poly([[hx + 40, hy + 6], [hx + 44, hy], [hx + 44, hy + 11], [hx + 40, hy + 18]], '#6e5128'); }
  const box = (x, y, w, h, c) => { a.poly([[x, y], [x + 5, y - 4], [x + w + 5, y - 4], [x + w, y]], shade(c, 0.25)); a.rect(x, y, w, h, (xx) => (xx - x) % 5 === 4 ? shade(c, -0.22) : c); a.poly([[x + w, y], [x + w + 5, y - 4], [x + w + 5, y + h - 5], [x + w, y + h]], shade(c, -0.34)); a.px(shade(c, -0.3), x, y + h - 2, w, 2); };
  box(124, 137, 28, 15, '#4f9a62'); box(156, 137, 22, 15, '#d0604a'); box(226, 134, 30, 15, '#3f74b8'); box(134, 122, 26, 14, '#dba33c');
  // superstructure at the stern: three decks stepping up, bridge wings, a raked funnel, mast and radar
  const house = (x, y, w, h, sw = 10, l = 8) => { a.poly([[x + w, y], [x + w + sw, y - l], [x + w + sw, y + h - l], [x + w, y + h]], '#b3b0a6'); a.rect(x, y, w, h, (xx, yy) => yy - y < 2 ? '#ffffff' : (yy - y) % 26 === 25 ? '#cfccc2' : '#f0ede4'); a.poly([[x - 2, y], [x + 7, y - l], [x + w + sw + 2, y - l], [x + w + 2, y]], a.winter ? SNOWC : '#c9c6ba'); };
  house(20, 128, 82, 46); house(26, 96, 68, 32); house(32, 66, 56, 30);
  a.px('#d8d4c8', 14, 94, 92, 4).px('#8f8c82', 14, 98, 92, 2); for (let x = 14; x < 106; x += 7) a.px('#f7f4ec', x, 86, 1, 8); a.px('#f7f4ec', 14, 85, 92, 1);
  a.rect(34, 72, 52, 13, '#22304a'); for (let i = 0; i < 6; i++) { a.px('#5f87a8', 35 + i * 9, 73, 6, 11).px('#a9d0e4', 35 + i * 9, 73, 3, 4); a.meta.glass.push([35 + i * 9, 73, 7, 11]); }
  for (let i = 0; i < 5; i++) { a.px('#22304a', 31 + i * 12, 105, 8, 9).px('#5f87a8', 31 + i * 12, 105, 8, 3); a.meta.glass.push([31 + i * 12, 105, 8, 9]); }
  for (let i = 0; i < 4; i++) { a.oval(32 + i * 15, 144, 4, 4, '#8f8c82'); a.oval(32 + i * 15, 144, 3, 3, '#22304a'); a.meta.glass.push([30 + i * 15, 142, 4, 4]); } a.px('#6d6a60', 88, 140, 12, 28).rect(89, 141, 10, 27, '#b9b5a8'); a.px('#8f8c82', 97, 153, 1, 3);
  a.poly([[44, 34], [72, 30], [74, 58], [42, 58]], (x, y) => { const k = x < 50 ? 0.16 : x > 64 ? -0.25 : 0; return shade(y > 40 && y < 50 ? '#f3ecd9' : '#d9a03a', k); }); a.oval(58, 32, 14, 3, '#2b2c36'); a.px('#23252f', 78, 14, 3, 52).px('#6f7280', 78, 14, 1, 52).px('#23252f', 68, 22, 24, 2).px('#dfe3ea', 72, 18, 15, 4).px('#c94f45', 78, 10, 3, 4);
  a.poly([[22, 118], [28, 114], [56, 114], [60, 118], [56, 125], [26, 125]], (x, y) => y < 118 ? '#f7c08a' : '#ee7b34'); a.px('#3b3d4c', 26, 108, 2, 8).px('#3b3d4c', 55, 108, 2, 8);   // lifeboat
  // foremast with a derrick, forecastle rail
  a.px('#23252f', 320, 12, 5, 146).px('#d7b36a', 321, 12, 3, 146).px('#f3dca2', 321, 12, 1, 146).px('#23252f', 306, 44, 33, 3).px('#a8843f', 306, 44, 33, 1); a.line('#8a6a2f', 322, 120, 262, 96, 3); a.line('#23252f', 322, 46, 262, 96); a.line('#23252f', 324, 16, 414, 136);
  for (let x = 346; x < 416; x += 8) a.px('#f7f4ec', x, sheer(x) - 12, 1, 13); for (let x = 346; x < 412; x++) a.px('#f7f4ec', x, sheer(x) - 12, 1, 1); a.px('#4a4c5a', 356, sheer(356) - 10, 16, 8).px('#8c8f9b', 356, sheer(356) - 10, 16, 2);  // windlass
  for (const x of [100, 250, 300]) { a.oval(x, 204, 6, 6, '#16171f'); a.oval(x, 204, 3, 3, '#3b3d4c'); }
  if (a.winter) for (let x = 24; x < 410; x += 3) if (HM(x, 9) % 3) a.px(SNOWC, x, sheer(x) - 1, 3, 2);
  a.outline();
});

// ------------------------------------------------------------------ boats
// A clinker boat side-on, drawn to its waterline: w, colour, and what's in it.
function hull(a, x0, x1, y, h, col, inside = '#c9a06a') {
  const W = x1 - x0; a.poly([[x0 + 2, y], [x0 + W * 0.12, y - 5], [x1 - W * 0.14, y - 5], [x1, y - 1], [x1 - W * 0.12, y + 3], [x0 + W * 0.08, y + 3]], inside); a.poly([[x0 + W * 0.1, y - 3], [x1 - W * 0.16, y - 3], [x1 - W * 0.16, y], [x0 + W * 0.1, y]], shade(inside, -0.45));
  for (let i = 0; i < h; i++) { const k = i / h, a0 = x0 + k * k * W * 0.16, a1 = x1 - k * W * 0.2 - k * k * 6; a.span(Math.round(a0), Math.round(a1), y + i, (x) => shade(i < 2 ? '#f3ead2' : i % 5 === 4 ? shade(col, -0.24) : col, (x - x0) / W > 0.7 ? -0.16 : (x - x0) / W < 0.2 ? 0.1 : 0)); }
}
export const rowboatTex = (z, i = 0) => tex(z, `docks_rowboat${i}`, 72, 30, (a) => { hull(a, 3, 68, 11, 15, ['#c86b3c', '#3f8f86', '#e4b545'][i]); for (const x of [18, 34, 48]) a.px('#8a6238', x, 6, 7, 6).px('#b98a55', x, 6, 7, 2); a.line('#7a5636', 8, 3, 60, 14, 2); a.outline(); });
export const sailboatTex = (z) => tex(z, 'docks_sailboat', 92, 118, (a) => {
  hull(a, 4, 88, 92, 20, '#f1ece0', '#c9a06a'); a.px('#2f5490', 10, 98, 66, 3); a.rect(38, 80, 24, 9, '#e9e4d6'); a.px('#5f87a8', 42, 82, 6, 4).px('#5f87a8', 51, 82, 6, 4); a.px('#8a6238', 40, 4, 3, 84).px('#c99a66', 40, 4, 1, 84);
  a.poly([[38, 12], [38, 74], [12, 74]], (x, y) => shade('#fbf6ea', (y % 13 === 0 ? -0.14 : 0) - (38 - x) * 0.003)); a.poly([[45, 8], [45, 78], [80, 78], [66, 46]], (x, y) => shade(y > 60 ? '#d8574f' : '#fbf6ea', (y % 13 === 0 ? -0.14 : 0) - (x - 45) * 0.004)); a.line('#8a6238', 44, 79, 82, 79, 2); a.px('#d8574f', 34, 2, 7, 4); a.outline();
});
export const tugTex = (z) => tex(z, 'docks_tug', 150, 96, (a) => {
  a.meta = { glass: [], lamps: [[70, 14]] }; hull(a, 4, 144, 60, 28, '#24604f', '#8a6a52'); for (let x = 10; x < 134; x += 12) { a.oval(x, 68, 5, 5, '#16171f'); a.oval(x, 68, 2, 2, '#3b3d4c'); }
  a.rect(52, 30, 46, 30, '#f0ead9'); a.poly([[98, 30], [106, 25], [106, 54], [98, 60]], '#b7b09c'); a.poly([[48, 30], [56, 24], [110, 24], [102, 30]], a.winter ? SNOWC : '#c94f45'); for (let i = 0; i < 4; i++) { a.px('#22304a', 56 + i * 11, 35, 8, 10).px('#7fa6c0', 56 + i * 11, 35, 8, 3); a.meta.glass.push([56 + i * 11, 35, 8, 10]); }
  a.poly([[24, 26], [42, 24], [43, 56], [23, 56]], (x, y) => shade(y > 32 && y < 40 ? '#f3ecd9' : '#c94f45', x > 36 ? -0.25 : 0)); a.oval(33, 25, 9, 2, '#23252f'); a.px('#4a4c5a', 69, 4, 3, 21).px('#f2c14e', 68, 12, 5, 4); a.px('#8f8c82', 112, 50, 14, 8); a.outline();
});
export const taxiTex = (z) => tex(z, 'docks_taxi', 116, 62, (a) => {
  a.meta = { glass: [] }; hull(a, 3, 112, 40, 18, '#e4b545', '#d9cba8'); a.px('#23252f', 14, 46, 78, 4); for (let i = 0; i < 10; i++) a.px('#f3ecd9', 14 + i * 8, 46, 4, 4);
  a.px('#f0ead9', 24, 14, 66, 5).px('#f3dca2', 24, 12, 66, 3); if (a.winter) a.px(SNOWC, 24, 10, 66, 4); for (const x of [26, 46, 66, 86]) a.px('#f0ead9', x, 18, 3, 20); a.rect(29, 20, 57, 14, 'rgba(120,170,196,0.55)'); for (const x of [32, 50, 70]) { a.px('#4a6a8a', x, 28, 12, 8); } a.meta.glass.push([29, 20, 17, 13], [49, 20, 17, 13], [69, 20, 17, 13]); a.text('WATER TAXI', 38, 51, '#5d3a10', 1); a.outline();
});
export const beachBoatTex = (z, i) => tex(z, `docks_beachboat${i}`, 88, 48, (a) => {
  if (i) { for (const x of [16, 58]) { a.line('#5d3d25', x, 46, x + 7, 30, 3); a.line('#8a6238', x + 14, 46, x + 7, 30, 3); } hull(a, 4, 82, 16, 17, '#f1ece0'); a.rect(20, 22, 26, 8, '#c94f45'); a.px('#e9e4d6', 46, 24, 12, 2); a.px('#8a6a2a', 66, 34, 12, 11).px('#e4b545', 66, 34, 12, 3); }    // on trestles, half painted
  else { hull(a, 3, 72, 18, 20, '#3f74b8'); a.px('#8a6238', 20, 12, 8, 7).px('#8a6238', 40, 12, 8, 7); a.line('#7a5636', 14, 8, 66, 20, 2); a.px('rgba(120,96,56,0.4)', 14, 38, 46, 3); }
  a.outline();
});

// ------------------------------------------------------------------ small things on the quay
const S = {};
S.bollard = [20, 24, (a) => { a.px('#23252f', 3, 19, 14, 4); a.drum(10, 6, 19, 5, 6, () => '#3f4252', { curve: 0.3 }); a.oval(10, 6, 8, 4, '#565a6e'); a.oval(9, 5, 5, 2, '#7d8296'); a.px('#d9c08a', 3, 12, 14, 2).px('#a98f58', 3, 14, 14, 2); if (a.winter) a.oval(10, 4, 7, 2, SNOWC); }];
S.cargo = [76, 72, (a) => {
  const box = (x, y, w, h, c, mark) => { a.poly([[x, y], [x + 9, y - 8], [x + w + 9, y - 8], [x + w, y]], a.winter ? SNOWC : shade(c, 0.22)); a.rect(x, y, w, h, vboards([c, shade(c, -0.06), shade(c, 0.05)], 7)); a.poly([[x + w, y], [x + w + 9, y - 8], [x + w + 9, y + h - 8], [x + w, y + h]], (xx, yy) => (yy + xx) % 9 === 0 ? shade(c, -0.5) : shade(c, -0.36)); const e = shade(c, -0.3); a.px(e, x, y, w, 3).px(e, x, y + h - 3, w, 3).px(e, x, y, 3, h).px(e, x + w - 3, y, 3, h); if (mark) a.text(mark, x + w / 2 - textWidth(mark, 2) / 2, y + h / 2 - 5, '#f6f1e2', 2); };
  box(2, 40, 32, 30, '#4f8f5c', 'V1'); box(36, 42, 28, 28, '#3f6fae'); box(12, 12, 30, 27, '#c2604c'); a.px('#d9c08a', 25, 12, 3, 27); a.drum(56, 22, 40, 7, 7, (k) => (k > 0.2 && k < 0.3) || (k > 0.7 && k < 0.8) ? '#4a4c5a' : '#a97a4e', { curve: 0.3 }); a.oval(56, 22, 7, 2.5, '#c99a66');
}];
S.cargo2 = [72, 62, (a) => {
  const pal = '#8a6238'; a.px(pal, 3, 54, 62, 6).px('#5d3d25', 3, 58, 62, 2); const sack = (x, y, c) => { a.oval(x, y, 11, 8, c); a.oval(x - 3, y - 3, 6, 3, shade(c, 0.22)); a.px(shade(c, -0.35), x - 1, y - 9, 4, 3).px(shade(c, -0.2), x - 7, y + 3, 14, 2); };
  sack(15, 46, '#cbb48a'); sack(36, 47, '#c2a97d'); sack(56, 46, '#d3bd95'); sack(25, 34, '#d3bd95'); sack(46, 34, '#cbb48a'); sack(35, 22, '#c9b084'); if (a.winter) { a.oval(35, 15, 9, 3, SNOWC); }
}];
S.barrels = [48, 44, (a) => { for (const [x, y] of [[13, 10], [34, 10], [23, 16]]) { a.drum(x, y, y + 22, 9, 9, (k) => (k > 0.14 && k < 0.24) || (k > 0.74 && k < 0.84) ? '#3f4252' : (Math.round(k * 22) % 2 ? '#9d6f43' : '#a5764a'), { curve: 0.3 }); a.oval(x, y, 9, 3, '#6e4a2c'); a.oval(x, y, 7, 2, a.winter ? SNOWC : '#c08e5a'); } }];
S.crabpots = [46, 44, (a) => { const pot = (x, y) => { a.px('#5d3d25', x, y + 12, 26, 3); a.rect(x, y, 26, 13, (xx, yy) => (xx + yy) % 5 === 0 || (xx - yy + 60) % 5 === 0 ? '#c7a566' : '#4a3a2a'); a.px('#8a6238', x, y - 1, 26, 2).px('#8a6238', x, y, 2, 14).px('#8a6238', x + 24, y, 2, 14); }; pot(2, 26); pot(16, 26); pot(9, 11); a.oval(38, 38, 5, 5, '#e2614f'); a.px('#fff', 35, 37, 6, 2); }];
S.fishcrates = [52, 40, (a) => { const c = (x, y, col) => { a.poly([[x, y], [x + 4, y - 5], [x + 28, y - 5], [x + 24, y]], '#d5e8f2'); for (let i = 0; i < 4; i++) a.px(['#9fb4c4', '#e8876a', '#7d93a8'][i % 3], x + 4 + i * 5, y - 4 + (i % 2), 6, 2); a.rect(x, y, 24, 10, (xx, yy) => yy - y === 5 ? shade(col, -0.3) : col); a.poly([[x + 24, y], [x + 28, y - 5], [x + 28, y + 5], [x + 24, y + 10]], shade(col, -0.35)); }; c(2, 28, '#3f8f86'); c(22, 28, '#e4b545'); c(10, 15, '#3f74b8'); }];
S.handcart = [48, 36, (a) => { a.line('#5d3d25', 2, 16, 14, 22, 3); a.rect(12, 18, 30, 6, vboards(['#a97a4e', '#9d7046'], 6)); a.px('#6e4a2c', 12, 23, 30, 2); a.rect(18, 8, 16, 11, '#c9a878'); a.px('#a5855a', 18, 15, 16, 4).px('#e0c79a', 18, 8, 16, 2); a.oval(27, 27, 8, 8, '#3a2a20'); a.oval(27, 27, 5, 5, '#a97a4e'); a.px('#3a2a20', 26, 19, 2, 16).px('#3a2a20', 19, 26, 16, 2); }];
S.anchor = [40, 52, (a) => { a.rect(4, 42, 32, 9, stone(['#a49a8a', '#988e7d'], 16, 9)); a.px('#c9bfae', 4, 41, 32, 2); const c = '#3f4252', l = '#6d7288'; a.oval(20, 6, 5, 5, c); a.oval(20, 6, 2, 2, '#c3ae98'); a.px(c, 18, 10, 5, 32).px(l, 18, 10, 1, 32).px(c, 9, 14, 22, 4).px(l, 9, 14, 22, 1); for (let i = 0; i <= 12; i++) { const t = i / 12, x = 13 * t, y = 41 - 12 * t * t; a.px(c, 20 + x, y - 3, 3, 6).px(c, 20 - x, y - 3, 3, 6); } a.poly([[3, 32], [6, 22], [12, 31]], c); a.poly([[37, 32], [34, 22], [28, 31]], c); }];
S.telescope = [36, 56, (a) => { a.px('#4a4c5a', 15, 26, 5, 26).px('#7d8296', 15, 26, 2, 26).px('#2b2c36', 9, 50, 17, 5).px('#5d6070', 9, 50, 17, 2); a.poly([[4, 14], [28, 20], [28, 28], [4, 24]], (x, y) => shade('#3f7d86', y < 19 ? 0.2 : -0.12)); a.poly([[1, 11], [6, 12], [6, 27], [1, 26]], '#d9b25a'); a.px('#2b2c36', 28, 21, 5, 6).px('#d9b25a', 17, 17, 3, 11); }];
S.signalmast = [96, 172, (a) => { a.rect(38, 156, 20, 14, stone(['#a49a8a', '#988e7d', '#b0a696'], 10, 7)); a.px('#d6ccba', 36, 154, 24, 3); a.px('#e9e4d6', 46, 6, 4, 150).px('#b3ae9f', 49, 6, 1, 150).px('#23252f', 45, 60, 6, 4); a.px('#e9e4d6', 14, 36, 68, 3).px('#b3ae9f', 14, 39, 68, 1); a.oval(48, 5, 3, 3, '#d9b25a'); a.line('#4a4c5a', 16, 38, 45, 150); a.line('#4a4c5a', 80, 38, 51, 150); a.line('#4a4c5a', 48, 8, 16, 37); a.line('#4a4c5a', 48, 8, 80, 37); }];
S.parksign = [116, 58, (a) => { a.px('#5d3d25', 54, 24, 7, 33).px('#8a6238', 54, 24, 2, 33); a.poly([[2, 4], [98, 4], [113, 15], [98, 27], [2, 27]], (x, y) => (y - 4) % 8 === 7 ? '#224a3b' : '#2f6350'); a.px('#4fb0c6', 4, 23, 92, 2).px('#4a8a70', 3, 4, 95, 1); a.text('HARBOR PARK', 8, 9, '#f6f1e2', 2); if (a.winter) a.px(SNOWC, 2, 1, 96, 4); }];
S.nets = [56, 52, (a) => { a.px('#8a6238', 4, 8, 4, 42).px('#8a6238', 47, 8, 4, 42).px('#8a6238', 2, 8, 52, 4).px('#b98a55', 2, 8, 52, 1); for (let y = 12; y < 44; y++) for (let x = 8; x < 47; x++) { const dy = y - 12 - Math.round(6 * Math.sin((x - 8) / 39 * Math.PI)); if (dy > 22) continue; if ((x + y) % 6 === 0 || (x - y + 66) % 6 === 0) a.px('#5a8a86', x, y, 1, 1); } for (let x = 10; x < 46; x += 6) a.oval(x, 35 + 6 * Math.sin((x - 8) / 39 * Math.PI), 2.5, 2.5, x % 12 === 10 ? '#e2614f' : '#e4b545'); }];
S.winch = [40, 38, (a) => { a.px('#5d3d25', 3, 30, 34, 6).px('#8a6238', 3, 30, 34, 2).poly([[6, 30], [13, 10], [18, 10], [14, 30]], '#5d6070').poly([[34, 30], [27, 10], [22, 10], [26, 30]], '#4a4c5a'); a.drum(20, 12, 24, 8, 8, (k, y) => Math.floor(y) % 3 ? '#c7a566' : '#8f7340', { curve: 0.2 }); a.px('#2b2c36', 30, 14, 8, 2).px('#2b2c36', 36, 8, 2, 8).px('#c94f45', 35, 6, 4, 4); }];
export const smallTex = (z, name) => tex(z, `docks_${name}`, S[name][0], S[name][1], (a) => { S[name][2](a); a.outline(); });
export const hasSmall = (name) => name in S;

// The job board: the next job, how big its hold is and how many crates are on the dock (facts, never which to load).
export const jobBoardTex = (z, key, { title, lines, stars }) => tex(z, `docks_jobboard_${key}`, 100, 86, (a) => {
  for (const x of [10, 84]) a.px('#5d3d25', x, 14, 6, 70).px('#8a6238', x, 14, 2, 70); a.poly([[0, 14], [8, 2], [92, 2], [100, 14]], a.winter ? SNOWC : (x, y) => (y - 2) % 6 === 5 ? '#224f55' : '#2f6a70'); a.px('#173a3f', 0, 13, 100, 2);
  a.px('#5d3d25', 6, 16, 88, 52).px('#8a6238', 6, 16, 88, 3); a.rect(9, 19, 82, 46, (x, y) => HM(x, y) % 7 === 0 ? '#b98f5e' : '#c79d6b'); a.px('#f7f2e4', 13, 22, 74, 28).px('#d4cbb4', 13, 48, 74, 2); a.text(title, 17, 25, '#23314a', 1); lines.forEach((l, i) => a.text(l, 17, 33 + i * 8, '#6a6152', 1)); a.oval(50, 22, 2, 2, '#d8574f');
  for (let i = 0; i < 3; i++) { const sx = 14 + i * 13; a.px(i < stars ? '#f2c14e' : '#9c7a50', sx + 3, 54, 3, 9).px(i < stars ? '#f2c14e' : '#9c7a50', sx, 57, 9, 3); } a.px('#dfeaf2', 60, 53, 12, 10).px('#8fa3b0', 62, 55, 7, 1).px('#8fa3b0', 62, 58, 5, 1).px('#f7e3a8', 75, 53, 11, 9).px('#b39a5a', 77, 55, 6, 1).px('#b39a5a', 77, 58, 4, 1);
  a.outline();
});
export const berthSignTex = (z, key, label, col) => { const w = Math.max(70, textWidth(label, 2) + 20); return tex(z, `docks_berth_${key}`, w, 66, (a) => { const m = w >> 1; a.px('#4a4c5a', m - 3, 30, 6, 36).px('#7d8296', m - 3, 30, 2, 36).px('#2b2c36', m - 8, 62, 16, 4); a.px('#16171f', 1, 4, w - 2, 30).px(col, 3, 6, w - 6, 26).px('#f6f1e2', 5, 8, w - 10, 22); a.text('BERTH 1', 10, 11, '#8a7f6a', 1); a.text(label, 10, 18, '#23314a', 2); a.outline(); }); };
// An iron rail along the promenade's edge, one tile long at a time: ys = the edge's height at 0, 16 and 32 px across.
export const railTex = (z, dy1, dy2) => tex(z, `docks_rail_${dy1}_${dy2}`, 34, 64, (a) => { const y = x => 26 + (x < 16 ? dy1 * x / 16 : dy1 + (dy2 - dy1) * (x - 16) / 16); for (let x = 0; x < 33; x++) { a.px('#2c3444', x, y(x), 1, 3).px('#77839a', x, y(x), 1, 1).px('#2c3444', x, y(x) + 9, 1, 1); } for (const x of [0, 16]) { a.px('#2c3444', x, y(x) - 2, 4, 23).px('#5d6880', x, y(x) - 2, 1, 23); a.px('#8b97ae', x, y(x) - 3, 4, 2); } for (const x of [6, 11, 22, 27]) a.px('#3b4559', x, y(x), 1, 19); });
// A gull, four frames: standing, wings up, level, down.
export const gullTex = (z, f) => tex(z, `docks_gull${f}`, 32, 22, (a) => {
  if (f === 0) { a.oval(14, 12, 7, 4, '#f7f7f4'); a.px('#aeb6c0', 9, 10, 10, 3).px('#4a4c5a', 5, 11, 5, 2); a.oval(20, 7, 3.5, 3, '#ffffff'); a.px('#1b1d26', 21, 6, 1, 1).px('#e8a23c', 23, 7, 4, 2).px('#e8a23c', 13, 16, 1, 5).px('#e8a23c', 16, 16, 1, 5); }
  else { const u = [0, -7, 0, 5][f]; a.oval(16, 11, 6, 2.5, '#f7f7f4'); a.oval(22, 10, 2.5, 2, '#fff'); a.px('#e8a23c', 24, 10, 3, 1); a.poly([[13, 10], [18, 10], [10, 11 + u], [2, 10 + u]], '#c3cad3'); a.poly([[14, 11], [19, 11], [22, 12 + u], [30, 11 + u]], '#e6eaee'); a.px('#4a4c5a', 1, 10 + u, 3, 1).px('#4a4c5a', 28, 11 + u, 3, 1); }
  a.outline(0.4);
});
export const catTex = (z, f) => tex(z, `docks_cat${f}`, 40, 30, (a) => {
  const c = '#e0913f', d = '#b56a28', w = '#f7ecd9';
  if (f === 0 || f === 1) { a.oval(18, 21, 11, 7, c); a.px(d, 12, 15, 3, 7).px(d, 18, 14, 3, 7).px(d, 24, 16, 2, 6); a.oval(29, 16, 6, 5, c); a.poly([[24, 13], [25, 7], [29, 11]], c); a.poly([[30, 11], [34, 7], [35, 13]], c); a.px(w, 29, 18, 5, 3).px('#23252f', 28, 15, f ? 1 : 2, 1).px('#23252f', 32, 15, f ? 1 : 2, 1).px(w, 24, 26, 7, 2); if (f) a.line(c, 8, 22, 2, 14, 3); else a.line(c, 8, 24, 4, 27, 3); }
  a.outline(0.4);
});
export const workerCrateTex = (z) => tex(z, 'docks_carry', 24, 22, (a) => { a.poly([[2, 7], [6, 3], [22, 3], [19, 7]], '#c99a66'); a.rect(2, 7, 17, 13, vboards(['#a97a4e', '#9d7046'], 6)); a.poly([[19, 7], [22, 3], [22, 16], [19, 20]], '#7c5432'); a.px('#7c5432', 2, 7, 17, 2).px('#7c5432', 2, 18, 17, 2); a.outline(); });
export const buoyTex = (z) => tex(z, 'docks_buoy', 24, 44, (a) => { a.drum(12, 28, 38, 9, 10, (k) => k > 0.3 && k < 0.6 ? '#f1ece0' : '#d8574f', { curve: 0.3 }); a.poly([[7, 28], [17, 28], [14, 9], [10, 9]], (x, y) => (x + y) % 5 === 0 ? '#7c2a25' : '#c2493d'); a.px('#f2c14e', 9, 3, 6, 6).px('#fff3cf', 9, 3, 2, 3); a.outline(); });
export { dark };
