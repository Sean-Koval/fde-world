// What people have put on the paving since it was laid: painted lines and bays, a crane's rails, an inlaid star, oil and
// tyre marks. Paint is worn through where feet and wheels go. A place lists them in its ground spec (`marks`), in world tiles:
//   { type: 'line', x0, y0, x1, y1, color?, dash? }   { type: 'bay', x, y, w, h, text?, color? }   { type: 'hatch', x, y, w, h }
//   { type: 'rail', x0, x1, y }                       { type: 'star', x, y, r, points?, colors? }  { type: 'stain', x, y, r }
//   { type: 'tracks', x0, x1, y }
import { C, mix } from './materials.js';
import { rnd, at } from './noise.js';
import { put } from './decor.js';
import { drawText, textWidth } from '../pixelfont.js';

const PAINT = { white: '#eef0f2', yellow: '#efbf4a', red: '#c9574a', blue: '#4b7db8' };
const mul = (c, k) => ((255 << 24) | (Math.round(Math.min(255, ((c >> 16) & 255) * (k + 0.03))) << 16) | (Math.round(Math.min(255, ((c >> 8) & 255) * k)) << 8) | Math.round(Math.min(255, (c & 255) * k))) >>> 0;
const over = (c, p, a) => ((255 << 24) | [16, 8, 0].reduce((v, s) => v | (Math.round(((c >> s) & 255) * (1 - a) + ((p >> s) & 255) * a) << s), 0)) >>> 0;

export function drawMarks(B) {
  const { S, X0, Y0, map, nz } = B, px = (v) => Math.round((v - X0) * S), py = (v) => Math.round((v - Y0) * S);
  const get = (x, y) => (x >= 0 && y >= 0 && x < B.w && y < B.h ? B.out[y * B.w + x] : 0);
  // paint lets the stone through where it is worn: the big noise says where, the fine one how it breaks up
  const paint = (x, y, col, strong = 1) => {
    const wear = at(nz.big, x, y) * 0.55 + at(nz.fine, x * 2, y * 2) * 0.6; if (wear > 182 * strong) return;
    const c = get(x, y); if (c) put(B, x, y, over(c, C(col), wear > 156 * strong ? 0.5 : 0.92));
  };
  const winter = B.season === 'winter';
  for (const m of map.marks || []) {
    const col = PAINT[m.color] || m.color || PAINT.white;
    if (m.type === 'line') {
      const a = px(m.x0), b = py(m.y0), c = px(m.x1), d = py(m.y1), t = m.w || 3, hor = Math.abs(c - a) > Math.abs(d - b);
      for (let k = 0; k <= Math.max(Math.abs(c - a), Math.abs(d - b)); k++) { if (m.dash && Math.floor(k / m.dash) % 2) continue; for (let e = 0; e < t; e++) paint(hor ? Math.min(a, c) + k : a + e, hor ? b + e : Math.min(b, d) + k, col); }
    } else if (m.type === 'bay') {
      const x = px(m.x), y = py(m.y), w = Math.round(m.w * S), h = Math.round(m.h * S);
      for (let k = 0; k < w; k++) if (k < 16 || k > w - 17 || !m.corners) for (let e = 0; e < 2; e++) { paint(x + k, y + e, col); paint(x + k, y + h - 1 - e, col); }
      for (let k = 0; k < h; k++) if (k < 16 || k > h - 17 || !m.corners) for (let e = 0; e < 2; e++) { paint(x + e, y + k, col); paint(x + w - 1 - e, y + k, col); }
      if (m.text) { // stencilled, two art pixels to a letter pixel
        const tw = textWidth(m.text), bits = new Set(), g = { fillStyle: '', fillRect(X, Y, W, H) { for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) bits.add(`${X + a},${Y + b}`); } };
        drawText(g, m.text, 0, 0, '#fff'); const q = m.size || 3, tx = x + Math.round((w - tw * q) / 2), ty = y + Math.round((h - 5 * q) / 2);
        for (const b of bits) { const [a, c] = b.split(',').map(Number); for (let i = 0; i < q; i++) for (let j = 0; j < q; j++) paint(tx + a * q + i, ty + c * q + j, col); }
      }
    } else if (m.type === 'hatch') {
      const x = px(m.x), y = py(m.y), w = Math.round(m.w * S), h = Math.round(m.h * S);
      for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { const edge = a < 2 || b < 2 || a >= w - 2 || b >= h - 2; if (edge || (a + b) % 18 < 7) paint(x + a, y + b, m.color ? col : PAINT.yellow, 1.12); }
    } else if (m.type === 'rail') {   // a grooved rail let into the paving, for the crane to roll along
      const y = py(m.y); for (let x = px(m.x0); x < px(m.x1); x++) ['#4c4a58', '#6c6a7c', '#c9cbd8', '#8a8a9c', '#37353f', '#57525c'].forEach((c, e) => put(B, x, y + e, C(e === 2 && x % 64 < 2 ? '#57525c' : c)));
    } else if (m.type === 'star') {   // an inlay: a compass rose, or the Spire's star
      const cx = px(m.x), cy = py(m.y), R = m.r * S, n = m.points || 8, K = (m.colors || ['#41557f', '#d9b56a', '#efe6d2', '#8d5a4c']).map((c) => (winter ? mix(c, '#c9d1e2', 0.3) : c)), D = K.map(C), half = Math.PI / n;
      for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
        const d = Math.hypot(x, y) / R; if (d > 1) continue;
        const X = cx + Math.round(x), Y = cy + Math.round(y), a = Math.atan2(y, x) + Math.PI / 2, i = Math.round(a / (2 * half)), f = a - i * 2 * half, long = ((i % 2) + 2) % 2 === 0;
        let c = null;
        if (d > 0.95) c = D[0]; else if (d > 0.91) c = D[1]; else if (d > 0.72 && d < 0.75) c = D[0];
        else if (d > 0.75 && d < 0.91) c = Math.abs(((a / (2 * Math.PI) * 32) % 1 + 1) % 1 - 0.5) < 0.09 ? D[0] : D[2];
        if (d <= 0.72) c = D[2];
        const tip = long ? 0.9 : 0.6, wide = long ? 0.17 : 0.13, q = d * Math.cos(f), p = d * Math.sin(f);     // a point, split into a lit and a dark half
        const at0 = wide * (1 - q / tip); if (q > 0 && q < tip && Math.abs(p) < Math.min(at0, q * 0.7)) c = (p < 0) === (a < Math.PI) ? D[long ? 0 : 3] : D[1];
        if (d < 0.09) c = D[d < 0.055 ? 1 : 0];
        if (!c) continue;
        const grain = 0.93 + (at(nz.mid, X, Y) / 255) * 0.1 + (rnd(X >> 1, Y >> 1, 4) < 0.06 ? -0.07 : 0);
        put(B, X, Y, mul(c, grain));
      }
    } else if (m.type === 'stain') {
      const cx = px(m.x), cy = py(m.y), R = (m.r || 0.6) * S;
      for (let y = -R; y <= R; y++) for (let x = -R * 1.5; x <= R * 1.5; x++) { const X = Math.round(cx + x), Y = Math.round(cy + y), d = Math.hypot(x / 1.5, y) / R + (at(nz.fine, X, Y) - 128) / 500 + (at(nz.mid, X, Y) - 128) / 300; if (d < 1 && !winter) { const c = get(X, Y); if (c) put(B, X, Y, mul(c, d < 0.55 ? 0.76 : 0.87)); } }
    } else if (m.type === 'tracks') {
      for (const off of [0, 1.1]) for (let x = px(m.x0); x < px(m.x1); x++) { const Y0_ = py(m.y + off) + Math.round(Math.sin(x / 90 + off) * 3); for (let e = 0; e < 7; e++) if (at(nz.big, x, Y0_) > 90 && (x + e * 2) % 6 < 4) { const c = get(x, Y0_ + e); if (c) put(B, x, Y0_ + e, mul(c, 0.88)); } }
    }
  }
}
