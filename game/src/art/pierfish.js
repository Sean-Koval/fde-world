// The catches at the end of the long pier (core/harbourlog.js), drawn in code: 56 x 36 art pixels each, lit from the
// upper left. paintCatch(ctx, id) draws one at 0,0. Used in the street (world/pierline.js) and enlarged on its card.
export const CW = 56, CH = 36;
const INK = '#1b1726';
// a fish: o = { x0, len, top, low (half heights), back, side, belly, shine, fin, tail, spots, bars }
function fish(P, o) {
  const cy = o.cy || 18, hh = (t) => Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.06)), o.blunt || 0.75);
  const x1 = o.x0 + o.len;
  // tail behind (right), fins, then the body over them
  for (let i = 0; i < o.tail; i++) { const h = Math.round(1 + i * (o.fork ? 0.95 : 0.8)); for (let y = -h; y <= h; y++) if (!o.fork || Math.abs(y) > i - o.tail * 0.62) P(x1 - 3 + i, cy + y, y < 0 ? o.fin : o.fin2 || o.back); }
  const dorsal = (a, b, k, dir) => { for (let x = a; x < b; x++) { const t = (x - o.x0) / o.len, f = (x - a) / (b - a), n = Math.round(k * Math.sin(Math.PI * Math.min(1, f * 0.8 + 0.2))); const e = Math.round(hh(t) * (dir < 0 ? o.top : o.low)); for (let i = 1; i <= n; i++) P(x, cy + dir * (e + i), (x - a) % 3 === 0 ? o.back : o.fin); } };
  dorsal(o.x0 + (o.len * 0.3 | 0), o.x0 + (o.len * 0.78 | 0), o.dorsal || 4, -1); dorsal(o.x0 + (o.len * 0.52 | 0), o.x0 + (o.len * 0.8 | 0), 3, 1);
  for (let x = o.x0; x < x1; x++) {
    const t = (x - o.x0) / o.len, a = Math.round(hh(t) * o.top), b = Math.round(hh(t) * o.low);
    for (let y = -a; y <= b; y++) {
      const k = y < 0 ? y / (a || 1) : y / (b || 1); let c = k < -0.55 ? o.back : k < 0.35 ? o.side : o.belly;
      if (k > -0.5 && k < -0.2 && t > 0.24 && t < 0.86) c = o.shine;
      if (t > 0.3 && k > -0.15 && k < 0.5 && (x + (y & 1) * 2) % 4 === 0 && !(y & 1)) c = o.scale || o.shine;
      if (o.bars && t > 0.3 && Math.floor((x + y * 0.4) / 5) % 2 === 0 && k < 0.45) c = k < -0.4 ? o.back : o.bars;
      if (o.spots && t > 0.28 && (x * 7 + y * 13) % 23 < 2) c = o.spots;
      P(x, cy + y, c);
    }
  }
  const gx = o.x0 + Math.round(o.len * 0.27); for (let y = -3; y <= 4; y++) P(gx + (Math.abs(y - 0.5) < 2 ? 1 : 0), cy + y, o.back);      // gill
  for (let i = 0; i < 5; i++) for (let y = 0; y <= Math.min(2, i); y++) P(gx + 3 + i, cy + 2 + y + (i >> 1), y === 0 ? o.fin : o.back);         // the small fin on its side
  const ex = o.x0 + Math.round(o.len * 0.14), ey = cy - 2; for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1], [2, 1], [1, 2]]) P(ex + x, ey + y, '#fbf7ef'); for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) P(ex + x, ey + y, INK); P(ex, ey, '#ffffff');
  P(o.x0 + 1, cy + 2, INK); P(o.x0 + 2, cy + 3, INK); P(o.x0 + 3, cy + 3, INK);
}
const rows = (P, x0, y0, art, pal) => art.forEach((r, y) => [...r].forEach((ch, x) => pal[ch] && P(x0 + x, y0 + y, pal[ch])));
const box = (P, x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P(x + i, y + j, c); };
const PAINT = {
  brinkle: (P) => fish(P, { x0: 8, len: 32, top: 6, low: 6, tail: 9, fork: true, back: '#4a6f9c', side: '#9fb9d3', shine: '#e6eff6', belly: '#f3f6f8', fin: '#7d9fc4', scale: '#c4d6e6' }),
  dab: (P) => fish(P, { x0: 7, len: 34, top: 11, low: 10, blunt: 0.6, tail: 7, dorsal: 3, back: '#6b4a34', side: '#a87f57', shine: '#c9a176', belly: '#d9bd93', fin: '#8a6243', spots: '#e2703f', scale: '#b88d63' }),
  perch: (P) => fish(P, { x0: 8, len: 32, top: 9, low: 8, tail: 8, fork: true, dorsal: 5, back: '#a8486f', side: '#e58fae', shine: '#ffd0dc', belly: '#fff0ef', fin: '#cf6a90', bars: '#d27397', scale: '#f3b3c6' }),
  jack: (P) => fish(P, { x0: 7, len: 34, top: 9, low: 7, tail: 9, fork: true, dorsal: 4, back: '#1f7a78', side: '#f0b93f', shine: '#ffe795', belly: '#fff3c9', fin: '#e08a2c', scale: '#f8d468' }),
  bream: (P) => fish(P, { x0: 8, len: 31, top: 10, low: 9, tail: 8, dorsal: 5, back: '#6e2f24', side: '#c2602f', shine: '#ee9a4e', belly: '#f6cf94', fin: '#96402a', scale: '#d97b3c', spots: '#7f3626' }),
  smelt: (P) => fish(P, { x0: 6, len: 37, top: 5, low: 4, tail: 8, fork: true, dorsal: 3, back: '#5f86a8', side: '#c5dfec', shine: '#ffffff', belly: '#eef8fb', fin: '#93b8d0', scale: '#dcedf4' }),
  goby: (P) => {
    fish(P, { x0: 9, len: 30, top: 9, low: 9, blunt: 0.55, tail: 7, dorsal: 4, back: '#2b2850', side: '#4b4580', shine: '#7a74b8', belly: '#8a86bd', fin: '#5d4a96', spots: '#8ff0dc', scale: '#565091' });
    for (const [x, y] of [[13, 8], [12, 7], [11, 6], [10, 5], [9, 5], [8, 6]]) P(x, y, '#5d4a96'); box(P, 5, 6, 4, 4, '#ffd77a'); box(P, 6, 7, 2, 2, '#fff6d2'); P(4, 7, '#e8a64a'); P(9, 8, '#e8a64a'); P(6, 10, '#e8a64a');
  },
  eel: (P) => {
    for (let i = 0; i < 46; i++) { const x = 5 + i, y = 18 + Math.sin(i / 5.2) * 7 * Math.min(1, i / 9 + 0.3), r = i < 6 ? 3 : i > 38 ? Math.max(1, (46 - i) >> 1) - 1 : 3;
      for (let k = -r - 1; k <= r; k++) P(x, Math.round(y + k), k < -r ? '#8f9a4a' : k < -1 ? '#5d6b34' : k < 1 ? '#7e8b45' : '#cfc58a'); if (i > 8 && i % 5 === 0) { P(x, Math.round(y - 1), '#4a5529'); P(x + 1, Math.round(y), '#4a5529'); } }
    const y = Math.round(18 + Math.sin(0.4) * 7 * 0.5); P(8, y - 1, '#fbf7ef'); P(9, y - 1, INK); P(8, y - 2, '#fbf7ef'); P(5, y + 1, INK); P(6, y + 1, INK); P(7, y + 2, INK);
  },
  crab: (P) => {
    const D = '#7f2e38', M = '#c94a3f', L = '#ef8159', S = '#ffc09a';
    for (let s = -1; s <= 1; s += 2) { const X = (d) => 28 + s * d - (s < 0 ? 1 : 0);
      for (const [a, b] of [[0, 0], [3, 3], [6, 5]]) for (let i = 0; i < 7; i++) P(X(11 + i - a * 0.6 | 0), 21 + b + (i < 4 ? i >> 1 : i - 2), i < 4 ? M : D);
      for (let i = 0; i < 6; i++) { P(X(11 + i), 18 - i, M); P(X(12 + i), 18 - i, D); }
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (Math.hypot(x - 3.5, y - 3.5) < 4.1 && !(y < 4 && Math.abs(x - 3) < 1 + (3 - y) * 0.4)) P(X(14 + x), 5 + y, y < 3 ? L : y < 6 ? M : D);
      box(P, X(4), 10, 1, 5, D); box(P, X(4) - (s < 0 ? 1 : 0), 8, 2, 3, '#fbf7ef'); P(X(4), 9, INK); }
    for (let y = -7; y <= 7; y++) for (let x = -12; x <= 12; x++) if ((x * x) / 150 + (y * y) / 50 < 1) P(28 + x, 20 + y, y < -4 ? L : y < 2 ? M : y < 5 ? '#a83b3a' : D);
    for (const [x, y] of [[-6, -4], [-5, -5], [-7, -3], [-2, -5]]) P(28 + x, 20 + y, S); for (const x of [-3, -2, -1, 0, 1, 2]) P(28 + x, 23 + (Math.abs(x + 0.5) < 2 ? 1 : 0), INK);
  },
  ray: (P) => {
    for (let x = -20; x <= 20; x++) { const a = Math.abs(x), t = a / 20, up = Math.round(9 * (1 - t) - 2 * Math.sin(t * 3.14)), dn = Math.round(8 * Math.sqrt(1 - t) - 1 + 3 * t); for (let y = -up; y <= dn; y++) P(28 + x, 15 + y + Math.round(t * 3), y < -up + 2 ? '#8fb0cc' : y > dn - 2 ? '#2c4668' : a < 6 ? '#5f82a8' : '#4c6c92'); }
    for (const [x, y] of [[-10, 1], [-7, 5], [9, 2], [6, 6], [-13, 4], [12, 5], [-3, 7], [2, 3]]) { box(P, 28 + x, 15 + y, 2, 2, '#bfe0f0'); }
    for (let i = 0; i < 13; i++) { const x = 28 + Math.round(Math.sin(i / 3) * 2); P(x, 22 + i, '#4c6c92'); P(x + 1, 22 + i, '#2c4668'); }
    for (const s of [-4, 3]) { box(P, 28 + s, 9, 2, 2, '#fbf7ef'); P(28 + s, 10, INK); P(29 + s, 10, INK); }
  },
  boot: (P) => {
    const D = '#4a2c24', M = '#7b4b33', L = '#a86c45';
    box(P, 18, 4, 15, 20, M); box(P, 18, 4, 4, 20, L); box(P, 30, 4, 3, 20, D); for (let i = 0; i < 24; i++) { const h = i < 15 ? 9 : 9 - ((i - 15) * 0.55 | 0); box(P, 18 + i, 30 - h, 1, h, i < 4 ? L : i > 20 ? D : M); }
    box(P, 17, 3, 17, 3, '#c9a176'); box(P, 17, 5, 17, 1, D); box(P, 17, 29, 26, 3, '#2e2738'); box(P, 17, 31, 9, 2, '#1b1726');
    for (let i = 0; i < 4; i++) { box(P, 26 - i % 2, 10 + i * 4, 7, 1, '#eadfc9'); P(25, 10 + i * 4, '#f2c14e'); P(33, 10 + i * 4, '#f2c14e'); }
    box(P, 20, 25, 5, 1, '#5f9a5a'); box(P, 22, 24, 2, 4, '#3f8443'); P(24, 28, '#6aa84f'); box(P, 36, 25, 3, 1, L);
  },
  kettle: (P) => {
    const D = '#3b4a5e', M = '#6f879c', L = '#a9c0cf', H = '#e6eff4';
    for (let y = 0; y < 18; y++) { const h = y < 4 ? 8 + y * 2 : y < 13 ? 15 : 15 - (y - 13); for (let x = -h; x < h; x++) P(27 + x, 14 + y, x < -h + 3 ? L : x > h - 5 ? D : y > 14 ? D : M); }
    box(P, 17, 18, 3, 7, H); box(P, 22, 11, 10, 3, D); box(P, 23, 10, 8, 2, M); box(P, 26, 7, 3, 3, INK);
    for (let i = 0; i < 9; i++) { box(P, 41 + i * 0.7 | 0, 24 - i * 1.3 | 0, 4, 2, i < 5 ? M : L); } for (let a = 0; a <= 20; a++) { const t = Math.PI * a / 20; box(P, Math.round(27 - Math.cos(t) * 13), Math.round(14 - Math.sin(t) * 11), 2, 2, a < 8 ? '#a86c45' : '#7b4b33'); }
    for (const [x, y] of [[31, 21], [32, 21], [33, 22], [31, 22], [32, 23], [30, 23]]) P(x, y, D); P(33, 23, L); P(32, 24, L);
  },
  note: (P) => {
    const G = '#3fae9c', L = '#8fdcc3', D = '#217a78', W = '#d8f5ea';
    for (let x = 0; x < 30; x++) { const h = x < 2 ? 5 + x : 7; for (let y = -h; y <= h; y++) P(8 + x, 19 + y, y < -h + 2 ? L : y > h - 3 ? D : G); }
    for (let x = 0; x < 5; x++) for (let y = -6 + x; y <= 6 - x; y++) P(38 + x, 19 + y, y < 0 ? L : D); box(P, 42, 17, 5, 5, G); box(P, 42, 17, 5, 1, L); box(P, 46, 16, 2, 7, L); box(P, 48, 17, 4, 5, '#b37548'); box(P, 48, 17, 4, 1, '#dba36a');
    box(P, 13, 15, 20, 9, '#f3ecdc'); box(P, 13, 23, 20, 1, '#c2ae98'); box(P, 32, 15, 1, 9, '#c2ae98'); for (const [x, y, w] of [[15, 17, 12], [15, 19, 15], [15, 21, 9]]) box(P, x, y, w, 1, '#767c94'); box(P, 21, 14, 2, 11, '#dc6b4e');
    box(P, 11, 14, 12, 1, W); box(P, 11, 15, 2, 1, W);
  },
};
export function paintCatch(ctx, id) {
  const px = new Map(), put = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x > 0 && y > 0 && x < CW - 1 && y < CH - 1) px.set(y * CW + x, c); };
  (PAINT[id] || PAINT.note)(put);
  ctx.fillStyle = INK; for (const k of px.keys()) for (const d of [1, -1, CW, -CW]) if (!px.has(k + d)) ctx.fillRect((k + d) % CW, (k + d) / CW | 0, 1, 1);
  for (const [k, c] of px) { ctx.fillStyle = c; ctx.fillRect(k % CW, k / CW | 0, 1, 1); }
}
const urls = new Map();
export function catchURL(id) { // for the card, enlarged there with hard edges
  if (!urls.has(id)) { const c = document.createElement('canvas'); c.width = CW; c.height = CH; paintCatch(c.getContext('2d'), id); urls.set(id, c.toDataURL()); }
  return urls.get(id);
}
