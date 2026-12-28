// What stands at the end of Harbor Park's pier, and the small craft tied up beside it, drawn in the browser at two art
// pixels per unit (docs/ART_CONTRACT.md): the pier light, a coin telescope, a dinghy with its sail furled, a skiff, someone
// rowing, the green twin of the red buoy, gulls at rest, a seal. One texture, 'pier_art'; its frames join the props atlas (assets.js A.frames).
import { A, frame } from './assets.js';
import { artCanvas, addArt, refreshArt, framePixels } from './density.js';
import { PIER_PROP_META } from './parkmap.js';

const INK = '#1b1726', WHITE = ['#6f7a94', '#a3adc0', '#cfd5dc', '#eeede8', '#ffffff'], TEAL = ['#0e3a42', '#18606a', '#2a8b8c', '#58b9ab', '#a4e2cc'];
const STONE = ['#4c4650', '#7b7278', '#a69b95', '#c9bfae', '#ece3d2'], IRON = ['#1d2130', '#2e3447', '#4a5470', '#7685a3', '#b3c0d4'], OAK = ['#3d2326', '#6b4231', '#935a3c', '#b98257', '#e2ad74'];
const BRASS = ['#7a4a1e', '#b87a2a', '#e8b04a', '#ffdc86', '#fff4c8'], RED = ['#6a1f24', '#a83232', '#d9493a', '#f27a55', '#ffb58c'], GLASS = ['#1c3550', '#2f5f86', '#5c9cc0', '#b4e0ee'];
const NAVY = ['#131f3f', '#1f3563', '#30548c', '#4a7cb8', '#86b2dc'];
const COPPER = ['#1f4a4a', '#2f7468', '#57a78c', '#93d4b2', '#d2f2d8'];
const pen = (c) => (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
// one row of something round, lit from the left: f runs 0..1 across it
const roundRow = (P, cx, y, r, R) => { for (let x = -r; x < r; x++) { const f = (x + r + 0.5) / (2 * r); P(cx + x, y, 1, 1, R[f < 0.1 ? 2 : f < 0.36 ? 4 : f < 0.6 ? 3 : f < 0.82 ? 2 : f < 0.94 ? 1 : 0]); } };
function edge(c, w, h) { // the dark line round it, and only round it
  const im = c.getImageData(0, 0, w, h), d = im.data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 200, add = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) add.push([x, y]);
  c.fillStyle = INK; for (const [x, y] of add) c.fillRect(x, y, 1, 1);
}
const line = (P, x0, y0, x1, y1, col) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) P(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1, col); };

const DRAW = {
  // white with two teal bands on a stone foot, an iron gallery, a glass lantern under a green copper cap
  pier_light(P, w, h, snow) {
    const cx = 32, foot = h - 8;
    for (let y = 0; y < 14; y++) roundRow(P, cx, foot - 14 + y, 24 - (y < 2 ? 2 : 0) + (y > 9 ? 1 : 0), y < 2 ? STONE.map((_, i) => STONE[Math.min(4, i + 1)]) : y % 6 === 5 ? STONE.map((_, i) => STONE[Math.max(0, i - 1)]) : STONE);
    for (let row = 0; row < 2; row++) for (let k = 0; k < 6; k++) P(cx - 20 + k * 8 + row * 4, foot - 12 + row * 6, 1, 5, STONE[0]);
    const y0 = 56, y1 = foot - 14; // the tower, a little narrower toward the top
    for (let y = y0; y < y1; y++) {
      const t = (y - y0) / (y1 - y0), band = (t > 0.16 && t < 0.34) || (t > 0.56 && t < 0.74);
      roundRow(P, cx, y, Math.round(14 + t * 6), band ? TEAL : WHITE);
    }
    for (const [t, R] of [[0.16, TEAL], [0.34, WHITE], [0.56, TEAL], [0.74, WHITE]]) { const y = Math.round(y0 + (y1 - y0) * t), r = Math.round(14 + t * 6); for (let x = -r + 1; x < r; x++) P(cx + x, y, 1, 1, x > r * 0.5 ? R[0] : R[1]); }
    for (let i = 0; i < 26; i++) { const y = y0 + 4 + (i * 37) % (y1 - y0 - 8), x = cx - 11 + (i * 53) % 24; P(x, y, 2 + i % 3, 1, i % 2 ? 'rgba(40,50,80,.10)' : 'rgba(255,255,255,.22)'); } // years of weather
    // the way in, up one step, and the light on the stair
    const dy = y1 - 1; P(cx - 7, dy - 23, 14, 24, INK); P(cx - 6, dy - 22, 12, 22, RED[1]); P(cx - 6, dy - 22, 12, 1, RED[3]); P(cx - 6, dy - 22, 2, 22, RED[2]); P(cx, dy - 21, 1, 21, RED[0]); P(cx + 3, dy - 11, 2, 2, BRASS[3]);
    P(cx - 4, dy - 19, 3, 5, GLASS[1]); P(cx + 1, dy - 19, 4, 5, GLASS[1]); P(cx - 4, dy - 19, 1, 3, GLASS[3]); P(cx - 9, dy + 1, 18, 3, STONE[4]); P(cx - 9, dy + 4, 18, 2, STONE[1]);
    P(cx - 4, y0 + 30, 7, 11, INK); P(cx - 3, y0 + 31, 5, 9, GLASS[1]); P(cx - 3, y0 + 31, 2, 4, GLASS[3]); P(cx - 5, y0 + 41, 9, 1, WHITE[4]);
    // a life ring on its hook by the door
    for (let a = 0; a < 44; a++) for (const r of [4.6, 3.7, 3]) { const q = a / 44 * Math.PI * 2; P(Math.round(cx + 13 + Math.cos(q) * r), Math.round(dy - 13 + Math.sin(q) * r * 1.1), 1, 1, (Math.floor(a / 5.5) % 2) ? RED[r > 4 ? 3 : 2] : WHITE[r > 4 ? 4 : 3]); }
    // the gallery: brackets, deck, rail
    for (let y = 0; y < 5; y++) roundRow(P, cx, y0 - 5 + y, 20 - y, IRON.slice(0, 2).concat(IRON.slice(1, 4)));
    P(cx - 21, y0 - 7, 42, 2, IRON[4]); P(cx + 6, y0 - 7, 15, 2, IRON[3]);
    // the lantern
    for (let y = 26; y < y0 - 7; y++) for (let x = -11; x < 11; x++) P(cx + x, y, 1, 1, x < -8 ? GLASS[1] : x < -3 ? GLASS[3] : x < 5 ? GLASS[2] : GLASS[1]);
    P(cx - 4, 32, 8, 13, BRASS[1]); P(cx - 4, 32, 3, 13, BRASS[3]); P(cx - 3, 34, 6, 9, BRASS[4]); P(cx + 2, 34, 1, 9, BRASS[2]);
    for (const x of [-11, -4, 4, 10]) P(cx + x, 26, 1, y0 - 33, IRON[1]); P(cx - 11, 37, 22, 1, IRON[1]);
    P(cx - 21, y0 - 15, 42, 1, IRON[3]); P(cx - 21, y0 - 11, 42, 1, IRON[2]); for (let x = -21; x <= 21; x += 7) P(cx + x - (x > 0 ? 1 : 0), y0 - 15, 1, 9, IRON[x < 0 ? 3 : 1]);
    // the cap
    const cap = [2, 4, 6, 8, 9, 11, 12, 13, 13, 14, 15, 15]; cap.forEach((r, i) => roundRow(P, cx, 14 + i, r, snow && i < 9 ? ['#b9c8dc', '#d3deeb', '#e8eff6', '#ffffff', '#ffffff'] : COPPER)); P(cx - 15, 25, 30, 1, COPPER[0]);
    P(cx - 2, 11, 4, 3, BRASS[2]); P(cx - 2, 11, 1, 3, BRASS[4]); P(cx - 0, 3, 1, 8, IRON[3]); P(cx - 7, 5, 13, 1, IRON[3]); P(cx - 9, 4, 3, 3, IRON[3]); P(cx + 5, 3, 2, 5, IRON[2]); // a vane
    if (snow) { P(cx - 21, y0 - 8, 42, 2, '#ffffff'); P(cx - 9, dy, 18, 2, '#ffffff'); P(cx - 24, foot - 15, 14, 2, '#ffffff'); P(cx + 11, foot - 15, 12, 2, '#e8eff6'); P(cx - 5, y0 + 40, 9, 1, '#ffffff'); }
  },
  // what is lit of it after dark
  pier_light_lit(P, w, h) {
    const cx = 32, y0 = 56, dy = h - 23;
    P(cx - 10, 27, 21, y0 - 34, 'rgba(255,214,130,.62)'); P(cx - 5, 30, 10, 17, 'rgba(255,238,190,.9)'); P(cx - 3, 33, 6, 11, '#fffdf0');
    for (const x of [-4, 4]) P(cx + x, 27, 1, y0 - 34, 'rgba(120,70,30,.7)');
    P(cx - 3, y0 + 31, 5, 9, '#ffd98a'); P(cx - 3, y0 + 35, 5, 1, '#b87a2a'); P(cx - 4, dy - 19, 3, 5, '#ffd98a'); P(cx + 1, dy - 19, 4, 5, '#ffd98a');
  },
  // a coin telescope on its post, looking out to the right and down the water
  pier_scope(P, w, h, snow) {
    P(9, h - 6, 10, 4, IRON[1]); P(9, h - 6, 10, 1, IRON[3]); P(12, 20, 4, h - 25, IRON[2]); P(12, 20, 1, h - 25, IRON[4]); P(10, 22, 8, 9, TEAL[2]); P(10, 22, 8, 1, TEAL[4]); P(10, 22, 1, 9, TEAL[3]); P(13, 25, 2, 3, BRASS[3]);
    for (let i = 0; i < 20; i++) { const y = 11 + Math.floor(i / 5), r = i > 14 ? 5 : i > 4 ? 4 : 3; P(3 + i, y - r + 3, 1, 1, IRON[4]); P(3 + i, y - r + 4, 1, r * 2 - 3, i > 14 || i === 5 ? BRASS[2] : IRON[2]); P(3 + i, y + r, 1, 1, IRON[0]); }
    P(22, 11, 2, 7, GLASS[3]); P(1, 9, 3, 5, IRON[0]); P(12, 17, 4, 4, IRON[1]);
    if (snow) { P(6, 7, 12, 2, '#ffffff'); P(10, 21, 8, 2, '#ffffff'); }
  },
  // a sailing dinghy put to bed: bare mast, the sail rolled on its boom under a blue cover
  boat_dinghy(P, w, h) {
    hull(P, 4, 58, h - 15, h, NAVY, 8, RED[3]);
    P(29, 3, 2, h - 17, OAK[3]); P(29, 3, 1, h - 17, OAK[4]); P(31, 3, 1, h - 17, OAK[1]);
    line(P, 30, 5, 5, h - 16, IRON[3]); line(P, 31, 5, 57, h - 17, IRON[3]);
    for (let x = 7; x < 30; x++) { P(x, h - 25, 1, 1, '#6a94cc'); P(x, h - 24, 1, 3, x % 6 === 0 ? OAK[3] : '#30548c'); P(x, h - 21, 1, 1, '#1f3563'); }
    P(32, 4, 6, 1, RED[3]); P(32, 5, 5, 1, RED[2]); P(32, 6, 3, 1, RED[1]);
  },
  // an open work skiff with an outboard tipped up and two crab pots
  boat_skiff(P, w, h) {
    hull(P, 6, 54, h - 14, h, RED, 7, WHITE[4]);
    P(2, h - 20, 6, 5, IRON[1]); P(2, h - 20, 6, 1, IRON[4]); P(3, h - 15, 2, 6, IRON[2]);
    for (const x of [16, 28]) { P(x, h - 21, 11, 9, OAK[1]); for (let k = 0; k < 11; k += 2) P(x + k, h - 21, 1, 9, OAK[3]); P(x, h - 21, 11, 1, OAK[4]); P(x, h - 17, 11, 1, OAK[2]); }
    P(20, h - 24, 4, 3, '#f58a3c'); P(20, h - 24, 1, 3, '#ffc07a');
  },
};
// a gull at rest, looking right: one asleep on its feet, one with its head up; a seal's head, and the same going under
const GULL = (P, up) => {
  P(6, 17, 1, 3, BRASS[2]); P(9, 17, 1, 3, BRASS[1]);
  for (const [x, y, w, c] of [[2, 11, 4, IRON[2]], [3, 12, 10, IRON[4]], [4, 11, 8, IRON[4]], [4, 13, 11, '#c9d2de'], [5, 14, 10, WHITE[3]], [6, 15, 8, WHITE[2]], [7, 16, 5, WHITE[1]], [0, 12, 4, IRON[0]]]) P(x, y, w, 1, c);
  const y = up ? 4 : 7; P(11, y + 2, 4, 6 - (up ? 0 : 2), WHITE[3]); P(11, y, 5, 4, WHITE[4]); P(12, y + 4, 4, 1, WHITE[2]); P(14, y + 1, 1, 1, INK); P(16, y + 2, 3, 1, BRASS[2]); P(16, y + 3, 2, 1, BRASS[1]);
};
const SEAL = (P, sink) => {
  const y = sink; for (const [dx, dy, w, c] of [[11, 3, 6, '#6b748b'], [9, 4, 10, '#5b6378'], [8, 5, 12, '#5b6378'], [7, 6, 14, '#4c5468'], [6, 7, 16, '#4c5468'], [6, 8, 17, '#444b5e'], [5, 9, 18, '#444b5e'], [5, 10, 17, '#3b4152'], [4, 11, 17, '#3b4152'], [4, 12, 17, '#333848'], [3, 13, 19, '#333848']]) if (dy + y < 14) P(dx, dy + y, w, 1, c);
  if (y < 7) { P(11, 3 + y, 4, 1, '#8b95ad'); P(8, 5 + y, 4, 1, '#7a849b'); P(16, 6 + y, 2, 2, INK); P(16, 6 + y, 1, 1, '#ffffff'); P(21, 7 + y, 2, 1, INK); P(20, 9 + y, 3, 1, '#a8b1c4'); }
};
Object.assign(DRAW, { perched_0: (P) => GULL(P, false), perched_1: (P) => GULL(P, true), seal_0: (P) => SEAL(P, 0), seal_1: (P) => SEAL(P, 5) });
function hull(P, x0, x1, top, wl, R, rake, stripe) { // like the boats of the atlas (tools/art/boats.py): bow to the right
  for (let x = x0; x <= x1; x++) {
    const f = (x - x0) / (x1 - x0), yt = top + Math.round(3 * (1 - (2 * f - 0.9) ** 2));
    for (let y = Math.max(top - 1, yt); y < wl; y++) { const k = (y - top) / (wl - top); if (x > x1 - rake * k || x < x0 + 3 * k) continue; P(x, y, 1, 1, y <= yt ? OAK[4] : y === yt + 1 ? OAK[2] : y === yt + 4 ? stripe : y >= wl - 2 ? R[0] : R[f < 0.06 ? 4 : k < 0.45 ? 3 - (f > 0.85) : 2 - (f > 0.85)]); }
  }
}
// someone at the oars, facing the stern: hands forward, then back
function rower(P, dx, dy, k) {
  const x = 26 + dx + (k ? 2 : 0), y = dy;
  P(x, y - 13, 9, 11, '#d9a03a'); P(x, y - 13, 3, 11, '#f5c85a'); P(x + 7, y - 13, 2, 11, '#a86c22'); P(x, y - 8, 9, 1, WHITE[3]);            // a yellow jersey
  P(x + 1, y - 21, 7, 8, '#c98a5e'); P(x + 1, y - 21, 3, 7, '#e8b088'); P(x, y - 23, 9, 3, '#30548c'); P(x - 2, y - 21, 11, 1, '#1f3563'); P(x, y - 23, 4, 1, '#6a94cc'); // and a blue cap
  const hx = k ? x - 1 : x - 7; for (const s of [0, 1]) { P(Math.min(hx, x), y - 9 + s * 3, Math.abs(x - hx) + 2, 2, s ? '#c98a5e' : '#e8b088'); }
  const ox = k ? 14 : -10; line(P, hx, y - 7, hx + ox + 14, y + 9, OAK[4]); line(P, hx, y - 6, hx + ox + 14, y + 10, OAK[2]); P(hx + ox + 12, y + 9, 5, 2, OAK[4]);
}
const SIZES = { pier_light: [32, 92], pier_light_lit: [32, 92], pier_scope: [14, 24], boat_dinghy: [32, 40], boat_skiff: [30, 14], boat_rower_0: [36, 24], boat_rower_1: [36, 24], buoy_green: [10, 18], perched_0: [10, 10], perched_1: [10, 10], seal_0: [13, 7], seal_1: [13, 7] };
let sheet = null; // { c, ctx, frames, snow }
function paint(snow, T) {
  const { ctx } = sheet; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, sheet.c.width, sheet.c.height);
  for (const [name, f] of Object.entries(sheet.frames)) {
    const w = f.w * 2, h = f.h * 2, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }), P = pen(g);
    if (DRAW[name]) DRAW[name](P, w, h, snow);
    const from = (n, dy = 0) => { const a = frame('props', n); if (!a) return; const q = framePixels(T.getFrame(a.key, a.frame)); g.imageSmoothingEnabled = false; g.drawImage(q.img, q.x, q.y, q.w, q.h, 0, dy, q.w, q.h); };
    if (name.startsWith('boat_rower')) { from('boat_row', h - 32); rower(P, 0, h - 14, +name.at(-1)); }
    else if (name === 'buoy_green') { from('buoy'); const im = g.getImageData(0, 0, w, h), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i] > d[i + 1] * 1.25 && d[i + 2] > 34) { const r = d[i]; d[i] = d[i + 1] * 0.7; d[i + 1] = r * 0.82; d[i + 2] = r * 0.5; } g.putImageData(im, 0, 0); }
    else if (!name.endsWith('_lit') && !name.startsWith('seal')) edge(g, w, h);
    ctx.drawImage(c, f.x * 2, f.y * 2);
  }
  sheet.snow = snow;
}
// Make the texture and register its frames, once a game; again when the season turns (snow on what looks up).
export function ensurePierArt(scene, season = 'summer') {
  const T = scene.textures, snow = season === 'winter';
  if (sheet && T.exists('pier_art')) { if (sheet.snow !== snow) { paint(snow, T); refreshArt(T.get('pier_art')); } return; }
  const [c, ctx] = artCanvas(310, 94); sheet = { c, ctx, frames: {} };
  let x = 0; for (const [n, [w, h]] of Object.entries(SIZES)) { sheet.frames[n] = { x, y: 0, w, h }; x += w + 1; }
  paint(snow, T);
  const tex = addArt(T, 'pier_art', c);
  for (const [n, f] of Object.entries(sheet.frames)) {
    tex.add(n, 0, f.x, f.y, f.w, f.h); const m = PIER_PROP_META[n];
    A.frames.props[n] = { key: 'pier_art', frame: n, meta: { w: f.w, h: f.h, anchor: m?.a || [0.5, 1], collide: m ? { x: m.c[0], y: m.c[1], w: m.c[2], h: m.c[3] } : null }, placeholder: false };
  }
}
