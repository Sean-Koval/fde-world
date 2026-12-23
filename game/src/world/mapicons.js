// The little pictures on the painted maps: each building's own 3D art, brought down to icon size and kept crisp (area
// average, a touch of sharpening, a hard edge and a dark outline), or, for the moment before that art has loaded, a small
// block with a roof and a side wall in the same projection, in its district's colour.
import { BLD } from './bld3d-meta.js';
import { world } from './state.js';
import { artImage } from './density.js';
import { makeCanvas, hashStr, shade, hexToRgb } from './util.js';

const PNG = import.meta.glob('../assets/bld_*.png', { eager: true, query: '?url', import: 'default' });
const imgs = {}, waiting = new Set();
const URLS = Object.fromEntries(Object.entries(PNG).map(([p, u]) => [p.match(/bld_(\w+)\.png$/)[1], u]));
export const iconsVersion = { n: 0 };
// An atlas picture: the one the game already loaded, else its own copy, once. null until it is ready (onReady tells).
function atlas(name) {
  if (imgs[name]) return imgs[name].ok ? imgs[name].img : null;
  const tex = world.game?.textures;
  if (tex?.exists?.('bld_' + name)) { imgs[name] = { ok: true, img: artImage(tex.get('bld_' + name)) }; return imgs[name].img; }
  if (!URLS[name] || typeof Image === 'undefined') return null;
  const img = new Image(), e = imgs[name] = { ok: false, img };
  img.onload = () => { e.ok = true; iconsVersion.n++; cache.clear(); [...waiting].forEach(f => { try { f(); } catch (err) { /* the map has gone */ } }); };
  img.src = URLS[name];
  return null;
}
export const onIcons = fn => { waiting.add(fn); return () => waiting.delete(fn); };

// ------------------------------------------------------------------ a block to stand in until the art is ready
// roof: flat | gable | hip | dome | saw | mast | spire. f: floors. Same projection as the art: depth runs right and up.
const poly = (c, col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
function block(style, w, h, tint, winter) {
  const W = Math.round(w * 2), H = Math.round(h * 2), [cv, c] = makeCanvas(W, H);
  const [roof, wall, floors, top] = [['flat', 'gable', 'hip', 'mast'][hashStr(style) % 4], shade(tint, 0.35), 2 + hashStr(style) % 4, shade(tint, -0.35)];
  const dx = Math.round(W * 0.15), dy = Math.round(Math.min(H * 0.2, dx * 1.7)), fw = W - dx, tall = { gable: 0.24, hip: 0.18, dome: 0.26, saw: 0.12, mast: 0.17, spire: 0.36, flat: 0.03 }[roof];
  const y0 = Math.round(H * tall) + dy, side = shade(wall, -0.36), lit = shade(wall, 0.12), snow = '#eef3f9', rc = winter ? snow : top, rd = winter ? '#c3d0e2' : shade(top, -0.3), rl = winter ? '#ffffff' : shade(top, 0.22);
  poly(c, side, [[fw, y0], [W, y0 - dy], [W, H - dy], [fw, H]]);
  c.fillStyle = wall; c.fillRect(0, y0, fw, H - y0); c.fillStyle = lit; c.fillRect(0, y0, Math.round(fw * 0.06), H - y0);
  c.fillStyle = shade(wall, -0.2); c.fillRect(0, H - 10, fw, 10);
  // windows: glass with a lit top, on the front and, slanted, on the side wall
  const cols = Math.max(3, Math.round(fw / 44)), fh = (H - y0 - 44) / floors;
  for (let f = 0; f < floors; f++) {
    const wy = y0 + 14 + f * fh, wh = Math.max(12, fh * 0.56);
    for (let i = 0; i < cols; i++) {
      const cw = fw / cols, wx = i * cw + cw * 0.22, ww = cw * 0.56;
      if (f === floors - 1 && i === cols >> 1) continue;
      c.fillStyle = '#2c3f66'; c.fillRect(wx, wy, ww, wh); c.fillStyle = '#7fb8dc'; c.fillRect(wx + 3, wy + 3, ww - 6, wh * 0.45);
    }
    for (const t of [0.22, 0.62]) { const a = fw + dx * t, b = a + dx * 0.22, k = dy / dx; poly(c, '#26324f', [[a, wy - (a - fw) * k], [b, wy - (b - fw) * k], [b, wy + wh - (b - fw) * k], [a, wy + wh - (a - fw) * k]]); }
  }
  c.fillStyle = tint; c.fillRect(fw * 0.1, H - 56, fw * 0.8, 14); c.fillStyle = shade(tint, 0.35); c.fillRect(fw * 0.1, H - 56, fw * 0.8, 4); // the sign band
  c.fillStyle = '#2b2430'; c.fillRect(fw / 2 - 13, H - 38, 26, 38); c.fillStyle = '#c98a4a'; c.fillRect(fw / 2 - 9, H - 34, 18, 34);
  const deck = () => { poly(c, rc, [[0, y0], [dx, y0 - dy], [W, y0 - dy], [fw, y0]]); c.fillStyle = rl; c.fillRect(0, y0 - 2, fw, 5); };
  const rh = Math.round(H * tall);
  if (roof === 'gable') {
    poly(c, wall, [[0, y0 + 1], [fw / 2, y0 - rh], [fw, y0 + 1]]); poly(c, rd, [[fw / 2, y0 - rh], [fw / 2 + dx, y0 - rh - dy], [W + 4, y0 - dy + 4], [fw + 6, y0 + 6]]);
    poly(c, rl, [[-4, y0 + 6], [fw / 2, y0 - rh - 6], [fw / 2 + 10, y0 - rh], [4, y0 + 12]]); c.fillStyle = '#7fb8dc'; c.fillRect(fw / 2 - 9, y0 - rh * 0.5, 18, 18);
  } else if (roof === 'hip') {
    poly(c, rc, [[-4, y0 + 4], [fw * 0.24 + dx / 2, y0 - rh - dy / 2], [fw * 0.76 + dx / 2, y0 - rh - dy / 2], [fw + 4, y0 + 4]]); poly(c, rd, [[fw + 4, y0 + 4], [fw * 0.76 + dx / 2, y0 - rh - dy / 2], [W, y0 - dy]]);
    c.fillStyle = rl; c.fillRect(fw * 0.24 + dx / 2, y0 - rh - dy / 2, fw * 0.52, 5);
  } else if (roof === 'saw') {
    deck(); const n = 3; for (let i = 0; i < n; i++) { const a = i * fw / n, b = (i + 1) * fw / n; poly(c, rl, [[a, y0 + 2], [a, y0 - rh], [b, y0 + 2]]); poly(c, rc, [[a, y0 - rh], [a + dx, y0 - rh - dy], [b + dx, y0 - dy], [b, y0 + 2]]); c.fillStyle = rd; c.fillRect(a, y0 - rh, 4, rh); }
  } else {
    deck();
    if (roof === 'dome') { const r = fw * 0.26, x = fw / 2 + dx / 2, y = y0 - dy * 0.55; c.fillStyle = side; c.fillRect(x - r, y - 14, r * 2, 18); for (const [k, col] of [[1, rd], [0.8, rc], [0.34, rl]]) { c.fillStyle = col; c.beginPath(); c.ellipse(x - r * (1 - k) * 0.7, y - 12, r * k, r * 1.05 * k + (1 - k) * r * 0.2, 0, Math.PI, 0); c.fill(); } c.fillStyle = rl; c.fillRect(x - 3, y - 26 - r, 6, 16); }
    if (roof === 'mast') { c.fillStyle = shade(wall, -0.1); c.fillRect(fw * 0.3, y0 - dy * 0.6 - 26, fw * 0.36, 30); c.fillStyle = side; c.fillRect(fw * 0.66, y0 - dy * 0.6 - 26, 10, 30); c.fillStyle = top; c.fillRect(fw * 0.5, y0 - dy * 0.6 - 26 - rh * 0.7, 6, rh * 0.7); }
    if (roof === 'spire') { const x = fw * 0.34, tw = fw * 0.3, th = H * 0.18; c.fillStyle = lit; c.fillRect(x, y0 - th, tw, th); c.fillStyle = side; c.fillRect(x + tw, y0 - th, 8, th); poly(c, rc, [[x - 4, y0 - th], [x + tw / 2 + 4, y0 - th - H * 0.17], [x + tw + 12, y0 - th]]); c.fillStyle = '#fbf7ef'; c.beginPath(); c.arc(x + tw / 2, y0 - th * 0.55, tw * 0.28, 0, 7); c.fill(); }
  }
  return cv;
}
// The landmarks that aren't buildings
const WAGON = ['#3c6db0', '#c0504d', '#3f8f50', '#b98a3c', '#7a5a9a', '#4a6a8a', '#4f8a72', '#a08a4a', '#b0603c'];
const DRAW = {
  ship(c, W, H) {
    c.fillStyle = '#efe6cf'; c.fillRect(W * 0.08, H * 0.2, W * 0.2, H * 0.36); c.fillStyle = '#2c3f66'; c.fillRect(W * 0.1, H * 0.27, W * 0.16, 14); c.fillStyle = '#c0504d'; c.fillRect(W * 0.14, 0, W * 0.07, H * 0.2); c.fillStyle = '#2b2430'; c.fillRect(W * 0.14, 0, W * 0.07, 10);
    const cols = ['#3c6db0', '#e0a33a', '#3f8f50', '#c0504d', '#8fb0c8', '#e0a33a', '#7a5a9a', '#3f8f50'];
    cols.forEach((k, i) => { const x = W * (0.32 + (i % 4) * 0.14), y = H * (i < 4 ? 0.36 : 0.16); if (i > 6) return; c.fillStyle = shade(k, -0.3); c.fillRect(x, y, W * 0.13, H * 0.2); c.fillStyle = k; c.fillRect(x, y, W * 0.12, H * 0.17); c.fillStyle = shade(k, 0.35); c.fillRect(x, y, W * 0.12, 6); });
    poly(c, '#7a3f34', [[2, H * 0.56], [W - 2, H * 0.52], [W * 0.92, H * 0.95], [W * 0.06, H * 0.95]]); c.fillStyle = '#efe6cf'; c.fillRect(4, H * 0.56, W * 0.95, 8); c.fillStyle = '#2b2430'; c.fillRect(W * 0.06, H * 0.84, W * 0.86, H * 0.11);
  },
  crane(c, W, H) {
    c.fillStyle = '#e0a33a'; c.fillRect(W * 0.3, H * 0.24, 13, H * 0.76); c.fillRect(W * 0.62, H * 0.24, 13, H * 0.76); c.fillStyle = '#a9762a';
    for (let i = 0; i < 6; i++) c.fillRect(W * 0.3, H * (0.34 + i * 0.11), W * 0.42, 7);
    c.fillStyle = '#f2b94a'; c.fillRect(0, H * 0.16, W, 15); c.fillStyle = '#3b3d4c'; c.fillRect(W * 0.34, H * 0.04, W * 0.34, H * 0.13); c.fillRect(W * 0.06, H * 0.2, 5, H * 0.34); c.fillStyle = '#c0504d'; c.fillRect(0, H * 0.54, 26, 20);
  },
  wagon(c, W, H, winter, i) {
    const k = WAGON[i % 9]; c.fillStyle = '#23222c'; c.fillRect(6, H - 14, W - 18, 9); for (const x of [0.18, 0.7]) { c.beginPath(); c.arc(W * x, H - 8, 8, 0, 7); c.fill(); }
    poly(c, shade(k, -0.35), [[W - 14, 14], [W - 2, 4], [W - 2, H - 22], [W - 14, H - 12]]); c.fillStyle = k; c.fillRect(2, 14, W - 16, H - 26); poly(c, winter ? '#eef3f9' : shade(k, 0.35), [[2, 14], [14, 4], [W - 2, 4], [W - 14, 14]]); c.fillStyle = shade(k, 0.2); c.fillRect(W * 0.38, 18, W * 0.2, H - 34);
  },
  rig(c, W, H, winter) { // the wind tunnel
    c.fillStyle = '#3b3d4c'; for (const x of [0.12, 0.5, 0.82]) c.fillRect(W * x, H * 0.7, 14, H * 0.3);
    c.fillStyle = '#7d93a6'; c.fillRect(W * 0.1, H * 0.22, W * 0.72, H * 0.52); c.fillStyle = winter ? '#eef3f9' : '#b9cbd8'; c.fillRect(W * 0.1, H * 0.22, W * 0.72, H * 0.14); c.fillStyle = '#5a6f82'; c.fillRect(W * 0.1, H * 0.64, W * 0.72, H * 0.1);
    c.fillStyle = '#9fe0f0'; c.fillRect(W * 0.3, H * 0.38, W * 0.3, H * 0.22); poly(c, '#93a9ba', [[W * 0.82, H * 0.22], [W, H * 0.04], [W, H * 0.92], [W * 0.82, H * 0.74]]); poly(c, '#4b5a6e', [[0, H * 0.06], [W * 0.1, H * 0.22], [W * 0.1, H * 0.74], [0, H * 0.9]]);
  },
  table(c, W, H) { c.fillStyle = '#6d4a2d'; c.fillRect(6, H * 0.5, 7, H * 0.5); c.fillRect(W - 14, H * 0.5, 7, H * 0.5); poly(c, '#4a86bc', [[2, H * 0.6], [W * 0.16, 4], [W - 2, 4], [W * 0.86, H * 0.6]]); c.fillStyle = '#cfe6f5'; c.fillRect(W * 0.26, H * 0.18, W * 0.46, 4); c.fillRect(W * 0.3, H * 0.36, W * 0.3, 4); },
  turbine(c, W, H) { c.fillStyle = '#c9d2da'; c.fillRect(W / 2 - 4, H * 0.3, 9, H * 0.7); c.fillStyle = '#f7fafc'; c.fillRect(W / 2 - 4, H * 0.3, 4, H * 0.7); for (const a of [-1.2, 0.9, 3]) poly(c, '#f7fafc', [[W / 2 - 4, H * 0.3 - 4], [W / 2 + Math.cos(a) * W * 0.5, H * 0.3 + Math.sin(a) * W * 0.5], [W / 2 + 5, H * 0.3 + 5]]); c.fillStyle = '#c0504d'; c.fillRect(W / 2 - 5, H * 0.3 - 5, 11, 11); },
  fountain(c, W, H, winter) { c.fillStyle = '#8f8b9a'; c.beginPath(); c.ellipse(W / 2, H * 0.68, W * 0.48, H * 0.3, 0, 0, 7); c.fill(); c.fillStyle = '#dcd8e2'; c.beginPath(); c.ellipse(W / 2, H * 0.62, W * 0.48, H * 0.28, 0, 0, 7); c.fill(); c.fillStyle = winter ? '#d3edf4' : '#4a96ca'; c.beginPath(); c.ellipse(W / 2, H * 0.62, W * 0.38, H * 0.2, 0, 0, 7); c.fill(); c.fillStyle = '#efeaf0'; c.fillRect(W / 2 - 6, H * 0.12, 12, H * 0.5); c.fillStyle = '#e6f5f4'; c.fillRect(W / 2 - 18, H * 0.1, 36, 8); },
  statue(c, W, H, winter) { // the field engineer on the green: a bronze figure with a satchel, on a stone block
    c.fillStyle = '#6f6b7c'; c.fillRect(W * 0.1, H * 0.86, W * 0.8, H * 0.14); c.fillStyle = '#cfcad6'; c.fillRect(W * 0.1, H * 0.86, W * 0.8, H * 0.05); c.fillStyle = '#a9a4b4'; c.fillRect(W * 0.2, H * 0.62, W * 0.6, H * 0.25); c.fillStyle = '#dcd8e2'; c.fillRect(W * 0.2, H * 0.62, W * 0.6, H * 0.05); c.fillStyle = '#e0b04a'; c.fillRect(W * 0.36, H * 0.71, W * 0.28, H * 0.08);
    c.fillStyle = '#8a5a2c'; c.fillRect(W * 0.34, H * 0.24, W * 0.32, H * 0.38); c.fillStyle = '#c98a44'; c.fillRect(W * 0.34, H * 0.24, W * 0.12, H * 0.38); c.fillStyle = '#8a5a2c'; c.fillRect(W * 0.62, H * 0.02, W * 0.1, H * 0.28); c.fillStyle = '#6b431f'; c.fillRect(W * 0.24, H * 0.4, W * 0.14, H * 0.12);
    c.fillStyle = winter ? '#eef3f9' : '#d79a54'; c.beginPath(); c.arc(W * 0.48, H * 0.17, W * 0.13, 0, 7); c.fill();
  },
  boat(c, W, H) { poly(c, '#fbf7ef', [[W * 0.52, 0], [W * 0.52, H * 0.66], [W * 0.92, H * 0.66]]); poly(c, '#d5dbe2', [[W * 0.46, H * 0.1], [W * 0.46, H * 0.66], [W * 0.14, H * 0.66]]); poly(c, '#a0503c', [[W * 0.04, H * 0.74], [W * 0.96, H * 0.74], [W * 0.8, H], [W * 0.2, H]]); },
  steeple(c, W, H, winter) { // the Spire: a tower that narrows in five stages over a purple-roofed hall, on its round of paving
    const snow = winter ? '#eef3f9' : null;
    c.fillStyle = '#9b97ab'; c.beginPath(); c.ellipse(W / 2, H * 0.93, W * 0.5, H * 0.07, 0, 0, 7); c.fill(); c.fillStyle = '#c3bfd0'; c.beginPath(); c.ellipse(W / 2, H * 0.925, W * 0.42, H * 0.055, 0, 0, 7); c.fill();
    c.fillStyle = '#b7b1c8'; c.fillRect(W * 0.24, H * 0.76, W * 0.52, H * 0.17); c.fillStyle = '#8e88a4'; c.fillRect(W * 0.62, H * 0.76, W * 0.14, H * 0.17); poly(c, snow || '#6a4fa3', [[W * 0.18, H * 0.78], [W * 0.36, H * 0.66], [W * 0.64, H * 0.66], [W * 0.82, H * 0.78]]);
    for (let i = 0; i < 5; i++) { const k = 0.2 - i * 0.018, y = H * (0.6 - i * 0.105), h = H * 0.105; c.fillStyle = '#c9c4d8'; c.fillRect(W * (0.5 - k), y, W * k * 2, h); c.fillStyle = '#8e88a4'; c.fillRect(W * (0.5 + k * 0.4), y, W * k * 0.6, h); c.fillStyle = '#ffd774'; for (const o of [-0.09, 0.02]) c.fillRect(W * (0.5 + o), y + h * 0.3, W * 0.06, h * 0.5); c.fillStyle = '#4b4560'; c.fillRect(W * (0.48 - k), y + h - 4, W * (k * 2 + 0.04), 5); }
    poly(c, snow || '#6a4fa3', [[W * 0.32, H * 0.185], [W / 2, H * 0.035], [W * 0.68, H * 0.185]]); c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(W / 2, H * 0.03, 6, 0, 7); c.fill(); c.fillStyle = '#5a3d2a'; c.fillRect(W * 0.45, H * 0.85, W * 0.1, H * 0.08);
  },
  dome(c, W, H, winter) { c.fillStyle = '#b7b1c8'; c.fillRect(W * 0.1, H * 0.45, W * 0.8, H * 0.55); c.fillStyle = '#8e88a4'; c.fillRect(W * 0.62, H * 0.45, W * 0.28, H * 0.55); c.fillStyle = winter ? '#eef3f9' : '#3fae9c'; c.beginPath(); c.arc(W / 2, H * 0.48, W * 0.42, Math.PI, 0); c.fill(); c.fillStyle = '#20313a'; c.fillRect(W * 0.46, H * 0.12, W * 0.12, H * 0.34); c.fillStyle = '#7a4a2c'; c.fillRect(W * 0.42, H * 0.66, W * 0.16, H * 0.34); },
  market(c, W, H, winter) { c.fillStyle = '#efe6cf'; c.fillRect(0, H * 0.4, W, H * 0.6); c.fillStyle = '#3a4650'; c.fillRect(W * 0.05, H * 0.62, W * 0.9, H * 0.28); poly(c, winter ? '#eef3f9' : '#b9553f', [[-2, H * 0.42], [W * 0.1, H * 0.08], [W * 0.9, H * 0.08], [W + 2, H * 0.42]]); for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#fbf7ef' : '#4f9a8a'; c.fillRect(W * i / 12, H * 0.5, W / 12 + 1, H * 0.14); } },
  warehouse(c, W, H, winter) { for (const x of [0, 0.5]) { poly(c, '#a15b47', [[W * x, H], [W * x, H * 0.4], [W * (x + 0.24), H * 0.08], [W * (x + 0.48), H * 0.4], [W * (x + 0.48), H]]); c.strokeStyle = winter ? '#eef3f9' : '#4e5267'; c.lineWidth = 9; c.beginPath(); c.moveTo(W * x, H * 0.4); c.lineTo(W * (x + 0.24), H * 0.08); c.lineTo(W * (x + 0.48), H * 0.4); c.stroke(); c.fillStyle = '#2f6a70'; c.fillRect(W * (x + 0.17), H * 0.36, W * 0.14, H * 0.2); c.fillStyle = '#5a3a26'; c.fillRect(W * (x + 0.14), H * 0.7, W * 0.2, H * 0.3); } },
  roundhouse(c, W, H, winter) { c.fillStyle = '#8f5a4b'; c.fillRect(0, H * 0.42, W, H * 0.58); c.fillStyle = winter ? '#eef3f9' : '#6f7787'; c.fillRect(0, 2, W, H * 0.46); c.fillStyle = '#8f5a4b'; c.fillRect(W * 0.41, H * 0.1, W * 0.18, H * 0.5); c.fillStyle = '#f6f1e2'; c.beginPath(); c.arc(W / 2, H * 0.3, W * 0.03, 0, 7); c.fill(); for (let i = 0; i < 5; i++) { c.fillStyle = '#23222c'; c.beginPath(); c.arc(W * (0.1 + i * 0.2), H * 0.72, W * 0.065, Math.PI, 0); c.fill(); c.fillRect(W * (0.035 + i * 0.2), H * 0.72, W * 0.13, H * 0.28); } },
  turntable(c, W, H) { c.fillStyle = '#d9d0be'; c.beginPath(); c.ellipse(W / 2, H / 2, W / 2, H / 2, 0, 0, 7); c.fill(); c.fillStyle = '#5d5552'; c.beginPath(); c.ellipse(W / 2, H / 2, W * 0.42, H * 0.42, 0, 0, 7); c.fill(); c.fillStyle = '#e0a33a'; c.fillRect(W * 0.08, H * 0.42, W * 0.84, H * 0.16); c.fillStyle = '#4a3222'; c.fillRect(W * 0.08, H * 0.46, W * 0.84, H * 0.08); },
  watertower(c, W, H, winter) { c.fillStyle = '#565a70'; for (const x of [0.2, 0.7]) c.fillRect(W * x, H * 0.4, 8, H * 0.6); c.fillRect(W * 0.2, H * 0.66, W * 0.55, 5); c.fillStyle = '#8a5c3c'; c.fillRect(W * 0.1, H * 0.16, W * 0.8, H * 0.28); c.fillStyle = '#6b4429'; c.fillRect(W * 0.62, H * 0.16, W * 0.28, H * 0.28); poly(c, winter ? '#eef3f9' : '#4e5267', [[0, H * 0.18], [W / 2, 0], [W, H * 0.18]]); },
  light(c, W, H) { // the lighthouse on its rock
    c.fillStyle = '#74665a'; c.beginPath(); c.ellipse(W / 2, H * 0.88, W * 0.48, H * 0.12, 0, 0, 7); c.fill(); c.fillStyle = '#948573'; c.beginPath(); c.ellipse(W * 0.46, H * 0.85, W * 0.36, H * 0.08, 0, 0, 7); c.fill();
    for (let i = 0; i < 5; i++) { const y = H * (0.24 + i * 0.12), k = W * (0.13 + i * 0.012); c.fillStyle = i % 2 ? '#c0504d' : '#fbf7ef'; c.fillRect(W / 2 - k, y, k * 2, H * 0.12 + 1); c.fillStyle = i % 2 ? '#8f3532' : '#c9ccd6'; c.fillRect(W / 2 + k * 0.4, y, k * 0.6, H * 0.12 + 1); }
    c.fillStyle = '#2b2430'; c.fillRect(W * 0.34, H * 0.22, W * 0.32, 5); c.fillStyle = '#ffe08a'; c.fillRect(W * 0.41, H * 0.13, W * 0.18, H * 0.09); poly(c, '#8f3532', [[W * 0.36, H * 0.14], [W / 2, H * 0.03], [W * 0.64, H * 0.14]]);
  },
};
const cache = new Map(), full = new Map();
// The full-size picture of a site: its atlas frames put together (snow on top in winter), or a drawn one.
function source(style, w, h, tint, season, night) {
  const winter = season === 'winter', key = `${style}|${tint}|${winter}|${night}`, had = full.get(key);
  if (had && (had.real || !BLD[style])) return had;
  let out = null;
  const m = BLD[style];
  if (m) {
    const img = atlas(m.atlas);
    if (img) {
      const [c, ctx] = makeCanvas(m.w * 2, m.h * 2);
      const put = k => { const f = m.frames[k]; if (f) ctx.drawImage(img, f[0], f[1], f[2], f[3], f[4], f[5], f[2], f[3]); };
      for (const k of Object.keys(m.frames)) if (k.startsWith('day:')) put(k);
      if (winter) for (const k of Object.keys(m.frames)) if (k.startsWith('snow:')) put(k);
      if (night) { // the walls go blue, then the lit windows, doors and signs on top
        ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = '#101a3cb8'; ctx.fillRect(0, 0, c.width, c.height); ctx.globalCompositeOperation = 'source-over';
        for (const k of Object.keys(m.frames)) if (k.startsWith('lit:')) put(k);
      }
      out = { cv: c, real: true };
    }
  }
  if (!out) {
    const base = style.replace(/\d+$/, '');
    if (DRAW[base]) { const [c, ctx] = makeCanvas(Math.round(w * 2), Math.round(h * 2)); DRAW[base](ctx, c.width, c.height, winter, +(style.match(/\d+$/) || [0])[0]); out = { cv: c }; } else out = { cv: block(style, w, h, tint, winter) };
  }
  out.w = out.cv.width; out.h = out.cv.height;
  out.data = out.cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, out.w, out.h).data;
  full.set(key, out);
  return out;
}
export const hasArt = style => !!BLD[style];

// The icon: pw x ph map pixels. look: '' | 'locked' (dimmed) | 'gold' (this week's, with a gold edge). A canvas with a
// margin of `pad` pixels all round for its outline.
export function icon(style, w, h, pw, ph, { tint = '#8a8798', season = 'summer', look = '', night = false } = {}) {
  const key = `${style}|${tint}|${season === 'winter'}|${pw}x${ph}|${look}|${night}`;
  if (cache.has(key)) return cache.get(key);
  const src = source(style, w, h, tint, season, night), sw = src.w, sh = src.h, d = src.data, pad = 2, W = pw + pad * 2, H = ph + pad * 2;
  const n = pw * ph, R = new Float32Array(n), G = new Float32Array(n), B = new Float32Array(n), Al = new Float32Array(n);
  // area average, colours weighted by how solid they are, so edges never go dark or milky
  for (let y = 0; y < ph; y++) {
    const y0 = y * sh / ph, y1 = Math.max(y0 + 1, (y + 1) * sh / ph);
    for (let x = 0; x < pw; x++) {
      const x0 = x * sw / pw, x1 = Math.max(x0 + 1, (x + 1) * sw / pw); let r = 0, g = 0, b = 0, a = 0, t = 0;
      for (let v = Math.floor(y0); v < y1 && v < sh; v++) { const wy = Math.min(v + 1, y1) - Math.max(v, y0); for (let u = Math.floor(x0); u < x1 && u < sw; u++) { const i = (v * sw + u) * 4, k = wy * (Math.min(u + 1, x1) - Math.max(u, x0)), al = d[i + 3] / 255 * k; r += d[i] * al; g += d[i + 1] * al; b += d[i + 2] * al; a += al; t += k; } }
      const i = y * pw + x; if (a > 0) { R[i] = r / a; G[i] = g / a; B[i] = b / a; } Al[i] = a / t;
    }
  }
  const [c, ctx] = makeCanvas(W, H), im = ctx.createImageData(W, H), o = im.data, solid = (x, y) => x >= 0 && y >= 0 && x < pw && y < ph && Al[y * pw + x] > 0.42;
  const sharp = sw / pw > 1.6 ? 0.55 : 0.2, q = 10; // sharpen what the averaging softened, then round to steps so flat walls stay flat
  const px = (ch, x, y) => { const i = y * pw + x, v = ch[i]; let s = 0, m = 0; for (const [a, b] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) if (solid(a, b)) { s += ch[b * pw + a]; m++; } return m ? v + (v - s / m) * sharp : v; };
  const edge = look === 'gold' ? hexToRgb('#f2c14e') : [27, 23, 38];
  for (let y = -pad; y < ph + pad; y++) for (let x = -pad; x < pw + pad; x++) {
    const j = ((y + pad) * W + x + pad) * 4;
    if (solid(x, y)) {
      let r = px(R, x, y), g = px(G, x, y), b = px(B, x, y); const l = r * 0.3 + g * 0.59 + b * 0.11;
      if (look === 'locked') { r = (l + (r - l) * 0.3) * 0.62 + 34; g = (l + (g - l) * 0.3) * 0.62 + 36; b = (l + (b - l) * 0.3) * 0.62 + 50; } else { r = l + (r - l) * 1.14 + 5; g = l + (g - l) * 1.14 + 4; b = l + (b - l) * 1.14; }
      o[j] = Math.round(r / q) * q; o[j + 1] = Math.round(g / q) * q; o[j + 2] = Math.round(b / q) * q; o[j + 3] = 255;
    } else if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) { o[j] = edge[0]; o[j + 1] = edge[1]; o[j + 2] = edge[2]; o[j + 3] = 255; } else if (look === 'gold' && (solid(x - 2, y) || solid(x + 2, y) || solid(x, y - 2) || solid(x, y + 2) || solid(x - 1, y - 1) || solid(x + 1, y + 1) || solid(x + 1, y - 1) || solid(x - 1, y + 1))) { o[j] = 255; o[j + 1] = 232; o[j + 2] = 160; o[j + 3] = 200; }
  }
  ctx.putImageData(im, 0, 0);
  const out = { c, pad };
  if (cache.size > 900) cache.clear();
  cache.set(key, out);
  return out;
}
if (typeof window !== 'undefined') window.__mapIcon = icon; // for the tests
