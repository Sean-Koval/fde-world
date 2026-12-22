// The real street outside a company's windows. Rooms have their windows in the back wall, so what you see is whatever
// stands north of the building on its own map: the neighbours' own 3D pictures at their true places, the plaza or the
// green, the Learning Center, the Spire over the trees, and the woods and hills past the last street.
//   streetScene(id, { night 0..1, winter }) -> painter(c, x, y, w, h) for bakeFloor's env.scene (art/hd/mounts.js),
// or null for an id with no building. Each window looks a little further along than the one to its left.
import { mapPlaces } from './mapdata.js';
import { icon, hasArt } from './mapicons.js';
import { BLD } from './bld3d-meta.js';
import { listCompanies } from '../core/progress.js';
import { hash2, shade, hexToRgb } from './util.js';

const T = 16, mix = (a, b, k) => { const A = hexToRgb(a), B = hexToRgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };
const SKY = { day: ['#7fb9e6', '#cfe8f5'], dusk: ['#5b5a9c', '#f0a878'], night: ['#151b3d', '#2f3c70'] };
const styleOf = l => (l.kind === 'learn' ? 'learn' : l.kind === 'hq' ? 'hq' : l.style);

export function streetScene(id, { night = 0, winter = false } = {}) {
  let P; try { P = mapPlaces(listCompanies()); } catch (e) { return null; }
  const place = ['city', 'park'].find(p => P[p].lots.some(l => (l.id || l.kind) === id)); if (!place) return null;
  const map = P[place], me = map.lots.find(l => (l.id || l.kind) === id), dark = night > 0.5;
  const [hi, lo] = SKY[dark ? 'night' : night > 0.2 ? 'dusk' : 'day'], dim = c => (dark ? mix(c, '#101a3c', 0.62) : night > 0.2 ? mix(c, '#5b4a78', 0.25) : c);
  // what stands north of us, near to far
  const seen = map.lots.filter(l => l !== me && hasArt(styleOf(l)) && me.bottom - l.bottom > 3 * T && Math.abs(l.cx - me.cx) < 30 * T).map(l => ({ l, d: (me.bottom - l.bottom) / T })).sort((a, b) => b.d - a.d);
  const lastRow = me.bottom / T < 16; // nothing but the edge of town behind the northernmost row
  return (c, x, y, w, h) => {
    const t = c.getTransform(), u = Math.max(0, Math.min(1, (t.e + x) / c.canvas.width)); // how far along the wall this window is
    const eye = me.cx + (u - 0.5) * 13 * T, hz = Math.round(h * 0.66), R = (col, a, b, ww, hh) => { c.fillStyle = col; c.fillRect(Math.round(a), Math.round(b), Math.ceil(ww), Math.ceil(hh)); };
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.imageSmoothingEnabled = false;
    for (let k = 0; k < h; k += 2) R(mix(hi, lo, Math.min(1, Math.round(k / hz * 6) / 6)), x, y + k, w, 2);
    const seed = Math.round(eye) + me.cx;
    if (dark) for (let k = 0; k < 7; k++) R('#fff3c4', x + hash2(k, seed) % w, y + hash2(seed, k) % Math.max(1, hz >> 1), 1, 1);
    else { const q = x + hash2(seed, 3) % Math.max(1, w - 10); R('#ffffff', q, y + 5, 10, 2); R('#ffffff', q + 3, y + 3, 5, 2); }
    // hills, then the line of the woods, moving slowly as the eye moves along
    for (let i = -1; i < w + 2; i += 2) { const p = eye / 26 + i, a = Math.sin(p / 11) * 3 + Math.sin(p / 5 + 2) * 1.6; R(dim(winter ? '#c9d7e6' : '#8fb7b0'), x + i, y + hz - 9 - a, 2, h); }
    if (place === 'city') tower(c, x + w / 2 + (28 * T - eye) * 0.09, y + hz + 1, R, dim, dark, winter);
    for (let i = -4; i < w + 6; i += 5) {
      const p = Math.round(eye / 9 / 5) * 5 + i, n = hash2(p, 71), tall = 7 + n % 6, gx = x + i - (eye / 9 % 5), g = dim(['#2f6b4a', '#3b7a4f', '#28603f'][n % 3]);
      for (let k = 0; k < tall; k += 2) R(g, gx - (k * 0.32 + 0.5), y + hz + 2 - tall + k, k * 0.64 + 1, 2);
      if (winter) { for (let k = 0; k < tall - 3; k += 2) R(dim('#dfe9f4'), gx - (k * 0.32 + 0.5), y + hz + 2 - tall + k, k ? 1 : 2, k ? 1 : 2); }
    }
    // the ground: lawn at the edge of town, paving with a kerb where there is a street, snow over either in winter
    const lawn = place === 'park' || lastRow, base = winter ? '#e4ecf5' : lawn ? '#6aa84f' : '#cdbfa6';
    R(dim(base), x, y + hz, w, h - hz); R(dim(winter ? '#cddaea' : lawn ? '#588f43' : '#b5a68d'), x, y + hz, w, 1);
    if (!lastRow) { R(dim(winter ? '#d5e0ee' : '#a9a2b4'), x, y + hz + 4, w, 3); R(dim('#8a8398'), x, y + hz + 7, w, 1); }
    for (const { l, d } of seen) {
      const s = styleOf(l), m = BLD[s], k = 0.62 / (1 + d / 9), pw = Math.max(5, Math.round(m.w * k)), ph = Math.max(5, Math.round(m.h * k));
      const px = x + w / 2 + (l.cx - eye) * k - pw / 2, foot = y + hz + Math.round(9 / (1 + d / 5)); if (px > x + w || px + pw < x) continue;
      const pic = icon(s, m.w, m.h, pw, ph, { season: winter ? 'winter' : 'summer', night: dark });
      c.fillStyle = '#1b172640'; c.fillRect(Math.round(px), foot - 1, pw + 2, 2);
      c.drawImage(pic.c, Math.round(px) - pic.pad, foot - ph - pic.pad);
      if (dark) { c.globalAlpha = 0.22; c.fillStyle = '#ffd890'; c.fillRect(Math.round(px + pw * 0.2), foot, Math.round(pw * 0.6), 2); c.globalAlpha = 1; }
    }
    // a hedge or a snow bank right under the sill
    for (let i = 0; i < w; i += 3) { const n = hash2(i + seed, 9) % 3; R(dim(winter ? '#f4f8fc' : n ? '#3f7f45' : '#4f9450'), x + i, y + h - 3 - n, 3, 5); }
    if (dark) { c.globalAlpha = 0.12; R('#101a3c', x, y, w, h); c.globalAlpha = 1; }
    c.restore();
  };
}
// The Spire, far off to the north, over the trees
function tower(c, x, foot, R, dim, dark, winter) {
  R(dim('#8d88a8'), x - 3, foot - 19, 6, 19); R(dim('#b3afc8'), x - 3, foot - 19, 2, 19); R(dim('#6f6b8c'), x + 2, foot - 19, 1, 19);
  for (let k = 0; k < 6; k++) R(winter && k < 3 ? dim('#eef3f9') : dim('#6a55a8'), x - 3 + k * 0.5, foot - 19 - k, 6 - k, 1);
  for (let k = 0; k < 4; k++) R(dark ? '#ffd86a' : dim('#4a4668'), x - 1, foot - 16 + k * 4, 1, 2);
}
