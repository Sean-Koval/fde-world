// The painted maps: one illustrated pixel map of the whole world, painted at whatever size a map asks for. The World
// Map, the City Map, the minimap and the side zones' small maps all come from paintMap(), so they always match.
// Two steps:
//   terrain()  once per page: the shared map as fields (how far each spot is from the sea, a river, a road; the lie of
//              the land; where the woods are), read from the real tiles each place is walked on
//   paintMap() a window of that at S map pixels a tile, one pixel at a time: relief from the north-west, sea in depth
//              bands with ripples along the shore, cliffs, roads with an edge, then woods and buildings front to back
import { hash2, makeCanvas, hexToRgb } from './util.js';
import { REGIONS, WORLD, LINKS, linkPoints, coastRow, outlineOf, inPoly } from './worldgeo.js';
import { mapPalette, groundKind, GROUND as K, STATE_COLOR } from './minimap-colors.js';
import { icon, onIcons } from './mapicons.js';
import { drawText } from './pixelfont.js';
export { onIcons };

const T = 16;
// the fields reach past the world's box, so a window of any shape is filled with woods and sea, never a blank band
const EX = -48, EY = -48, EW = WORLD.w + 96, EH = WORLD.h + 108, G = 2, GW = EW * G, GH = EH * G;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const rnd = (a, b) => (hash2(a + 4099, b + 7919) % 4096) / 4096;
function noise(x, y, sc) {
  const X = x / sc, Y = y / sc, cx = Math.floor(X), cy = Math.floor(Y), fx = sm(X - cx), fy = sm(Y - cy);
  const a = rnd(cx, cy), b = rnd(cx + 1, cy), c = rnd(cx, cy + 1), d = rnd(cx + 1, cy + 1);
  return a + (b - a) * fx + (c + (d - c) * fx - a - (b - a) * fx) * fy;
}
// Hills and peaks in the corners the places leave free: [x, y of the foot, half width, height] in tiles
const PEAKS = [[16, 26, 9, 15], [30, 20, 8, 13], [44, 25, 10, 17], [58, 20, 7, 11], [8, 36, 7, 10], [24, 36, 9, 13], [38, 38, 7, 9], [52, 34, 6, 8], [2, 22, 9, 14], [-12, 30, 11, 18], [-26, 24, 12, 19], [-20, 40, 9, 12],
  [134, 20, 7, 10], [148, 25, 10, 16], [163, 20, 9, 14], [177, 27, 11, 18], [192, 21, 9, 14], [206, 28, 10, 16], [156, 35, 7, 9], [186, 38, 8, 10], [220, 22, 11, 18], [236, 30, 12, 19], [201, 40, 6, 7], [142, 34, 5, 6]].sort((a, b) => a[1] - b[1]);
// The stream past Blueprint Works, from the hills to the sea (its middle stretch is the Works' own)
const RIVER = [[[29, 37], [25, 42], [17, 46], [13.2, 50], [13, 55]], [[13, 80], [13.4, 88], [19, 96], [17, 106], [9, 114], [10, 126], [18, 134], [20, 141], [18, 150]]];
const cliffAt = x => sm((x - 0) / 14) * sm((58 - x) / 16) * 0.9 + sm((x - 201) / 5) * 0.9 + sm((-6 - x) / 10) * 0.9;

let field = null;
function sdf(mask) { // tiles to the mask's edge: positive inside it, negative outside
  const n = GW * GH, inn = new Float32Array(n), out = new Float32Array(n);
  for (let i = 0; i < n; i++) if (mask[i]) inn[i] = 1e4; else out[i] = 1e4;
  for (const f of [inn, out]) {
    for (let y = 0, i = 0; y < GH; y++) for (let x = 0; x < GW; x++, i++) { let v = f[i]; if (!v) continue; if (x && f[i - 1] + 1 < v) v = f[i - 1] + 1; if (y) { if (f[i - GW] + 1 < v) v = f[i - GW] + 1; if (x && f[i - GW - 1] + 1.41 < v) v = f[i - GW - 1] + 1.41; if (x < GW - 1 && f[i - GW + 1] + 1.41 < v) v = f[i - GW + 1] + 1.41; } f[i] = v; }
    for (let y = GH - 1, i = n - 1; y >= 0; y--) for (let x = GW - 1; x >= 0; x--, i--) { let v = f[i]; if (!v) continue; if (x < GW - 1 && f[i + 1] + 1 < v) v = f[i + 1] + 1; if (y < GH - 1) { if (f[i + GW] + 1 < v) v = f[i + GW] + 1; if (x < GW - 1 && f[i + GW + 1] + 1.41 < v) v = f[i + GW + 1] + 1.41; if (x && f[i + GW - 1] + 1.41 < v) v = f[i + GW - 1] + 1.41; } f[i] = v; }
  }
  const o = new Float32Array(n), r = new Float32Array(n);
  for (let i = 0; i < n; i++) o[i] = (inn[i] ? inn[i] - 0.5 : 0.5 - out[i]) / G;
  for (let y = 1; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++) { const i = y * GW + x; r[i] = (o[i] * 4 + (o[i - 1] + o[i + 1] + o[i - GW] + o[i + GW]) * 2 + o[i - GW - 1] + o[i - GW + 1] + o[i + GW - 1] + o[i + GW + 1]) / 16; }
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (!x || !y || x === GW - 1 || y === GH - 1) r[y * GW + x] = o[y * GW + x];
  return r;
}
export function terrain(P) {
  if (field && field.P === P) return field;
  const kind = new Uint8Array(EW * EH), place = new Uint8Array(EW * EH), n = GW * GH;
  REGIONS.forEach((r, ri) => {
    const out = outlineOf(r.id), g = P[r.id].ground;
    for (let y = -3; y < r.h + 3; y++) for (let x = -3; x < r.w + 3; x++) {
      const wx = r.x + x, wy = r.y + y, own = x >= 0 && y >= 0 && x < r.w && y < r.h;
      if (!inPoly(out, wx + 0.5, wy + 0.5)) continue;
      const i = (wy - EY) * EW + wx - EX; place[i] = ri + 1;
      kind[i] = own ? (g[y][x] === 'grass_dark' ? K.grass : groundKind(g[y][x])) : K.grass;
      if (kind[i] === K.fresh && wy >= coastRow(wx)) kind[i] = K.sea;
    }
  });
  const line = (pts, r, f) => { for (const [px, py] of pts) { const cx = (px - EX) * G, cy = (py - EY) * G, R = r * G; for (let y = Math.max(0, Math.floor(cy - R)); y <= cy + R && y < GH; y++) for (let x = Math.max(0, Math.floor(cx - R)); x <= cx + R && x < GW; x++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / G, i = y * GW + x; if (d < f[i]) f[i] = d; } } };
  const road = new Float32Array(n).fill(9), rail = new Float32Array(n).fill(9), stream = new Float32Array(n).fill(9);
  for (const l of LINKS) line(linkPoints(l, 0.4), 3.5, l.kind === 'tram' ? rail : road);
  for (const pts of RIVER) line(linkPoints({ pts }, 0.4), 3, stream);
  const sea = new Uint8Array(n), fresh = new Uint8Array(n), inside = new Uint8Array(n);
  const rows = new Float32Array(EW + 1); for (let x = 0; x <= EW; x++) rows[x] = coastRow(x + EX);
  for (let y = 0, i = 0; y < GH; y++) for (let x = 0; x < GW; x++, i++) {
    const u = EX + (x + 0.5) / G, v = EY + (y + 0.5) / G, tx = x >> 1, k = (y >> 1) * EW + tx, pl = place[k];
    const own = pl && (pl === 5 || pl === 6);
    const c = own ? rows[tx] : (() => { const f = u - EX - 0.5, a = clamp(Math.floor(f), 0, EW - 1); return rows[a] + (rows[a + 1] - rows[a]) * (f - a) + 0.9 * (noise(u, 7, 3) - 0.5); })();
    if (v >= c) sea[i] = 1;
    else if (kind[k] === K.fresh || stream[i] < 0.75 + 0.35 * noise(u, v, 5) + (v > 128 ? (v - 128) * 0.03 : 0)) fresh[i] = 1;
    if (pl) inside[i] = 1;
  }
  const S = sdf(sea), F = sdf(fresh), I = sdf(inside);
  // the lie of the land: rolling hills in the wild, nearly flat in the places, rising to the peaks and the cliffs
  const hill = new Float32Array(n), h = new Float32Array(n), shade = new Float32Array(n), wood = new Float32Array(n);
  for (const [px, py, pw, ph] of PEAKS) {
    const X = (px - EX) * G, Y = (py - 1 - EY) * G, a = pw * 1.5 * 1.5 * G, b = pw * 1.5 * G;
    for (let y = Math.max(0, Math.floor(Y - b)); y < Y + b && y < GH; y++) for (let x = Math.max(0, Math.floor(X - a)); x < X + a && x < GW; x++) { const d = 1.5 * (1 - Math.hypot((x - X) / a, (y - Y) / b)); if (d > 0) hill[y * GW + x] += d * d * ph * 0.16; }
  }
  for (let y = 0, i = 0; y < GH; y++) for (let x = 0; x < GW; x++, i++) {
    if (sea[i]) continue;
    const u = EX + x / G, v = EY + y / G, w = sm((-I[i] - 0.5) / 7);
    let a = (noise(u, v, 23) * 5 + noise(u + 50, v, 9) * 2.2 + noise(u, v + 90, 4) * 0.7) * (0.12 + 0.88 * w);
    a += hill[i]; a *= sm((-F[i]) / 3 + 0.3); a *= sm(-S[i] / 5 + 0.25 + cliffAt(u)); h[i] = a;
    const near = Math.min(road[i] - 1.1, rail[i] - 1, -F[i] - 1.1, (-S[i] - 2.2 - cliffAt(u) * 1.2));
    wood[i] = near <= 0 || I[i] > -1.2 ? 0 : (noise(u, v, 13) * 0.62 + noise(u + 300, v, 5) * 0.38 + 0.1 * w) * sm(near / 1.2 + 0.4);
  }
  for (let y = 1; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++) { const i = y * GW + x; shade[i] = clamp(0.5 + ((h[i + 1] - h[i - 1]) + (h[i + GW] - h[i - GW])) * 0.34, 0, 1); }
  // each district's ground, tinted with its colour under its own buildings
  return (field = { P, kind, place, S, F, I, road, rail, shade, wood, tints: new Map() });
}
function tintsOf(f, sites) {
  const key = sites.length; if (f.tints.has(key)) return f.tints.get(key);
  const cols = [], idx = new Uint8Array(EW * EH);
  for (const s of sites) {
    if (!s.district) continue;
    let c = cols.indexOf(s.color); if (c < 0) c = cols.push(s.color) - 1;
    for (let y = Math.floor(s.base - 8.6); y <= s.base + 0.4; y++) for (let x = Math.floor(s.x - 4.6); x <= s.x + 4.4; x++) { const i = (y - EY) * EW + x - EX; if (f.kind[i] === K.grass) idx[i] = c + 1; }
  }
  const out = { cols, idx }; f.tints.set(key, out); return out;
}

const hard = k => (k >= K.path && k <= K.boards) || k === K.bed;
const samp = (F, i, a, b, c, d) => F[i] * a + F[i + 1] * b + F[i + GW] * c + F[i + GW + 1] * d;
const pack = hex => { const [r, g, b] = hexToRgb(hex); return (255 << 24 | b << 16 | g << 8 | r) >>> 0; };
const mix = (a, b, t) => { const A = hexToRgb(a), B = hexToRgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16 - 0.5);

// ------------------------------------------------------------------ trees and peaks
const spriteCache = new Map();
function treeSprite(pal, key, kind, v, r) { // kind: 0 a round crown, 1 a conifer; r: its half width in map pixels
  const id = `${key}|${kind}|${v}|${r}`; if (spriteCache.has(id)) return spriteCache.get(id);
  const ramp = (kind ? pal.pine : pal.round)[v % (kind ? pal.pine.length : pal.round.length)];
  const w = r * 2 + 1, hgt = kind ? Math.round(r * 3.1) : Math.round(r * 2.3), [c, ctx] = makeCanvas(w + r, hgt + 1), im = ctx.createImageData(w + r, hgt + 1), d = new Uint32Array(im.data.buffer), W = w + r, C = ramp.map(pack);
  const put = (x, y, col) => { if (x >= 0 && y >= 0 && x < W && y <= hgt) d[y * W + x] = col; };
  for (let y = 0; y < Math.max(2, r * 0.8); y++) for (let x = r * 0.5; x < W; x++) { const e = (x - r * 1.5) / (r * 1.45), g = (y - r * 0.4) / (r * 0.45); if (e * e + g * g < 1) put(Math.floor(x), Math.floor(hgt - r * 0.8 + y), 0x50281a14); }
  if (!kind) {
    for (let y = 0; y <= r * 2; y++) for (let x = 0; x < w; x++) {
      const nx = (x - r) / (r + 0.35), ny = (y - r) / (r + 0.35), q = nx * nx + ny * ny; if (q > 1) continue;
      const l = 0.56 - nx * 0.34 - ny * 0.46 + (rnd(x + v * 7, y + r * 3) - 0.5) * 0.3 - (q > 0.8 ? 0.2 : 0) + BAYER[(y & 3) * 4 + (x & 3)] * 0.2;
      put(x, y, C[q > 0.72 && nx + ny > 0.35 ? 0 : clamp(Math.floor(l * 5), 0, 4)]);
    }
  } else {
    for (let y = 0; y < hgt; y++) {
      const t = y / (hgt - 1), tier = (t * 3) % 1, half = Math.min(r, (0.25 + t * 0.75) * r * (0.55 + tier * 0.55));
      for (let x = Math.ceil(r - half); x <= r + half; x++) { const s = (x - r) / (half + 0.5), l = 0.62 - s * 0.5 - tier * 0.28 + BAYER[(y & 3) * 4 + (x & 3)] * 0.2; put(x, y, C[y === hgt - 1 || s > 0.75 ? 0 : clamp(Math.floor(l * 4.6), 0, 4)]); }
    }
  }
  ctx.putImageData(im, 0, 0);
  const o = { c, w, h: hgt }; if (spriteCache.size > 400) spriteCache.clear(); spriteCache.set(id, o); return o;
}
function peakSprite(pal, key, w, h, seed) {
  const id = `peak|${key}|${w}|${h}|${seed}`; if (spriteCache.has(id)) return spriteCache.get(id);
  const [c, ctx] = makeCanvas(w, h), im = ctx.createImageData(w, h), d = new Uint32Array(im.data.buffer), C = pal.peak.map(pack), S = pal.cap.map(pack), g = pack(pal.grass[1]), gl = pack(pal.grass[2]), mid = w * (0.44 + 0.12 * rnd(seed, 1));
  const top = x => { const t = x < mid ? x / mid : (w - x) / (w - mid); return h - h * Math.pow(clamp(t, 0, 1), 1.12) * (0.9 + 0.1 * Math.sin(t * 9 + seed)) + (noise(x + seed * 31, 3, Math.max(3, w / 9)) - 0.5) * h * 0.16 * t; };
  for (let x = 0; x < w; x++) {
    const y0 = Math.max(0, Math.round(top(x)));
    for (let y = y0; y < h; y++) {
      const t = y / h, ridge = mid + (noise(y, seed, Math.max(3, h / 5)) - 0.5) * w * 0.3 * t, lit = x < ridge;
      const rib = noise(x * 0.9 + (lit ? y * 0.7 : -y * 0.7) + seed * 17, y * 0.35, Math.max(2, w / 14)), snow = t < 0.36 + rib * 0.2 - (lit ? 0 : 0.03), foot = t > 0.8 - rib * 0.22;
      const q = (lit ? 2.5 : 0.75) + (rib - 0.5) * 2 + BAYER[(y & 3) * 4 + (x & 3)] * 0.7;
      d[y * w + x] = y === y0 ? (snow ? S[lit ? 1 : 0] : C[lit ? 3 : 1]) : snow ? S[lit && rib > 0.22 ? 1 : 0] : foot ? (lit ? gl : g) : C[clamp(Math.round(q), 0, 3)];
    }
  }
  ctx.putImageData(im, 0, 0); spriteCache.set(id, c); return c;
}

// ------------------------------------------------------------------ marks: this week, worked, locked
const GLYPH = { star: ['...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '.#...#.'], lock: ['.###.', '#...#', '#...#', '#####', '##.##', '#####'], hollow: ['...#...', '..#.#..', '###.###', '.#...#.', '..#.#..', '.#.#.#.', '.#...#.'], flag: ['#....', '####.', '#####', '####.', '#....', '#....'] };
export function glyph(ctx, name, x, y, u, col) { ctx.fillStyle = col; GLYPH[name].forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') ctx.fillRect(x + i * u, y + j * u, u, u); }); }
export const glyphSvg = (name, col) => { const g = GLYPH[name]; return `<svg class="wm-gl" viewBox="0 0 ${g[0].length} ${g.length}" width="${g[0].length * 2}" height="${g.length * 2}" aria-hidden="true"><path fill="${col}" d="${g.map((r, y) => [...r].map((c, x) => (c === '#' ? `M${x} ${y}h1v1h-1z` : '')).join('')).join('')}"/></svg>`; };
const glyphW = name => GLYPH[name][0].length;
function badge(ctx, s, cx, y, u) {
  const list = s.state === 'locked' ? ['lock'] : s.state === 'weekly' ? ['flag', ...Array(s.stars).fill('star')] : s.state === 'played' ? (s.stars ? Array(s.stars).fill('star') : ['hollow']) : [];
  if (!list.length) return;
  const w = list.reduce((a, n) => a + (glyphW(n) + 1) * u, -u) + 4 * u, h = 11 * u, x = Math.round(cx - w / 2);
  ctx.fillStyle = s.state === 'weekly' ? '#f2c14e' : '#1b1726'; ctx.fillRect(x + u, y, w - 2 * u, h); ctx.fillRect(x, y + u, w, h - 2 * u);
  let gx = x + 2 * u;
  for (const n of list) { glyph(ctx, n, gx, y + 2 * u, u, s.state === 'weekly' ? '#1b1726' : s.state === 'locked' ? '#c9c6d2' : n === 'star' ? '#ffd86a' : STATE_COLOR.played); gx += (glyphW(n) + 1) * u; }
}

// ------------------------------------------------------------------ painting
// o: { x0, y0 the top-left in tiles; w, h the size in map pixels; S map pixels a tile; season; P mapPlaces(); sites;
//      u pixels a badge dot (0: no badges); compass }. Returns a canvas.
export function paintMap(o) {
  const { x0, y0, w, h, S, season, P, sites, u = 1 } = o, pal = mapPalette(season), f = terrain(P), winter = season === 'winter';
  const [cv, ctx] = makeCanvas(w, h), im = ctx.createImageData(w, h), D = new Uint32Array(im.data.buffer);
  const R = Object.fromEntries(Object.entries(pal).filter(([, v]) => Array.isArray(v) && typeof v[0] === 'string').map(([k, v]) => [k, v.map(pack)]));
  const foam = pack(pal.foam), mark = pack(pal.mark), bank = pack(pal.bank), px1 = 1 / S;
  const { cols, idx } = tintsOf(f, sites), tint = cols.map(c => pal.meadow.map((m, i) => pack(mix(m, c, winter ? 0.34 : 0.42 - i * 0.02))));
  const fleck = season === 'spring' ? [pack('#f7c3d0'), pack('#ffffff')] : season === 'fall' ? [pack('#e08b41'), pack('#c76832')] : winter ? [pack('#ffffff'), pack('#9fb6cc')] : [pack('#b9d97a'), pack('#f2e08a')];
  const tx = new Int32Array(w), gx = new Int32Array(w), wx = new Float32Array(w), fu = new Float32Array(w);
  for (let i = 0; i < w; i++) { const uu = clamp(x0 + (i + 0.5) / S, EX + 1, EX + EW - 2); tx[i] = Math.floor(uu); fu[i] = uu - tx[i]; const q = (uu - EX) * G - 0.5; gx[i] = q | 0; wx[i] = q - gx[i]; }
  const HARD = []; for (const [k, v] of [[K.path, R.path], [K.walk, R.walk], [K.plaza, R.plaza], [K.trim, R.plaza], [K.boards, R.boards], [K.bed, R.bed]]) HARD[k] = v;
  for (let j = 0, p = 0; j < h; j++) {
    const v = clamp(y0 + (j + 0.5) / S, EY + 1, EY + EH - 2), ty = Math.floor(v), fv = v - ty, q = (v - EY) * G - 0.5, gy = q | 0, wy = q - gy, row = gy * GW, trow = (ty - EY) * EW - EX;
    for (let i = 0; i < w; i++, p++) {
      const g0 = row + gx[i], a = wx[i], w00 = (1 - a) * (1 - wy), w10 = a * (1 - wy), w01 = (1 - a) * wy, w11 = a * wy, X = tx[i], t = trow + X, k = f.kind[t], B = BAYER[(j & 3) * 4 + (i & 3)];
      if (hard(k)) { // paving, paths, boards: crisp tiles with a lit edge, a shaded edge and, up close, their joints
        const r = HARD[k], xf = fu[i], n = f.kind[t - EW], s = f.kind[t + EW], e = f.kind[t + 1], wst = f.kind[t - 1];
        let c = r[1];
        if ((!hard(s) && fv > 1 - px1 * 1.2) || (!hard(e) && xf > 1 - px1 * 1.2)) c = r[0];
        else if ((!hard(n) && fv < px1 * 1.2) || (!hard(wst) && xf < px1 * 1.2)) c = r[2];
        else if (k === K.boards) c = S >= 7 ? (xf * 2 % 1 < 2 * px1 ? r[0] : r[1 + ((X * 2 + (xf * 2 | 0)) % 3 === 0 ? 1 : 0)]) : (i % 3 === 0 ? r[0] : r[1]);
        else if (k === K.trim) c = r[2];
        else if (k === K.bed) c = r[(i + j) % 3 ? 1 : 0];
        else if (S >= 9 && ((k === K.walk ? xf : (xf + (ty & 1) * 0.5) % 1) < px1 || fv < px1)) c = r[2];
        D[p] = c; continue;
      }
      const sea = samp(f.S, g0, w00, w10, w01, w11), dIn = samp(f.F, g0, w00, w10, w01, w11);
      if (sea > 0 || k === K.sea) {
        const d = Math.max(sea, 0.02), north = f.kind[t - EW], wall = hard(north) && north !== K.boards && fv < 0.42;
        const gap = noise(X + fu[i] + 40, v * 1.4, 2.2);
        let c;
        if (wall) c = R.rock[fv < 0.3 ? 1 : 0];
        else if (hard(north) && fv < 0.62) c = R.sea[1]; // the shadow under a pier or a quay
        else if (d < px1 * 1.3 + 0.1) c = foam;
        else if (d > 0.95 && d < 0.95 + Math.max(px1, 0.13) && gap > 0.36) c = foam;
        else if (d > 2.1 && d < 2.1 + Math.max(px1, 0.12) && gap > 0.5) c = R.sea[5];
        else if (d > 3.8 && d < 3.8 + Math.max(px1, 0.12) && gap > 0.6) c = R.sea[4];
        else c = R.sea[clamp(Math.floor(5.4 - Math.sqrt(d) * 1.18 + B * 0.34 + (gap - 0.5) * 0.7), 0, 5)];
        D[p] = c; continue;
      }
      if (dIn > 0) { D[p] = dIn < px1 * 1.2 ? bank : dIn < 0.3 ? R.fresh[2] : R.fresh[B + dIn > 0.75 ? 0 : 1]; continue; }
      const cl = k === K.wild ? cliffAt(X + fu[i]) : 0, sh = samp(f.shade, g0, w00, w10, w01, w11);
      if (cl > 0.18 && -sea < 2.6 * cl) { // a cliff: the rock face under a lip of grass
        const z = -sea / (2.6 * cl), st = noise((X + fu[i]) * 1.6, z * 1.2 + 9, 1.1);
        D[p] = z > 0.9 ? R.grass[4] : R.rock[clamp(Math.floor(z * 2.1 + st * 2.3 - 0.5 + B * 0.6), 0, 3)]; continue;
      }
      if (-sea < 1.5 && k !== K.hedge) { D[p] = -sea < 0.32 ? R.sand[0] : R.sand[B * 0.5 + sh + (-sea) * 0.3 > 0.75 ? 2 : 1]; continue; }
      const rd = (f.road[g0] > 3 ? 9 : samp(f.road, g0, w00, w10, w01, w11));
      if (rd < 1.15 && !(k && f.I[g0] > 1.5)) { D[p] = rd > 1.15 - Math.max(px1 * 1.1, 0.16) ? R.path[0] : R.path[B * 0.6 + sh > 0.62 ? 2 : 1]; continue; }
      if (k === K.hedge) { D[p] = R.hedge[fv < 0.3 ? 2 : fv > 0.8 ? 0 : 1]; continue; }
      const di = idx[t], ramp = di ? tint[di - 1] : k ? R.meadow : R.grass;
      const tone = clamp(Math.floor((k ? 1.9 + (sh - 0.5) * 2.6 : sh * 4.9) + B * 0.42 + (noise(X + fu[i], v, 6) - 0.5) * (k ? 1.3 : 0.9)), 0, 4);
      D[p] = ramp[tone];
      if (hash2(i + Math.round(x0 * S), j + Math.round(y0 * S)) % (winter ? 260 : 150) === 0) D[p] = fleck[(i ^ j) & 1];
    }
  }
  ctx.putImageData(im, 0, 0);
  const sx = v => Math.round((v - x0) * S), sy = v => Math.round((v - y0) * S), rect = (c, x, y, a, b) => { ctx.fillStyle = c; ctx.fillRect(x, y, a, b); };
  const seen = (x, y, m = 4) => x > x0 - m && y > y0 - m && x < x0 + w / S + m && y < y0 + h / S + m;
  drawRails(ctx, P, sx, sy, S, winter);
  // little waves out at sea
  const wv = Math.max(2, Math.round(S * 0.42));
  for (let y = Math.floor(y0 / 3); y < (y0 + h / S) / 3; y++) for (let x = Math.floor(x0 / 5); x < (x0 + w / S) / 5; x++) {
    const X = x * 5 + rnd(x, y) * 4, Y = y * 3 + rnd(y, x) * 2, i = Math.round((Y - EY) * G) * GW + Math.round((X - EX) * G);
    if (!(f.S[i] > 4.5) || rnd(x + 9, y) > 0.55) continue;
    const a = sx(X), b = sy(Y); rect(pal.mark, a, b, wv, 1); rect(pal.mark, a - 1, b + 1, 1, 1); rect(pal.mark, a + wv, b + 1, 1, 1); rect(pal.mark, a + wv + 1, b, wv >> 1, 1);
  }
  // ---- everything that stands up, from the back to the front
  const up = [];
  const r0 = Math.max(2, Math.round(S * 0.82)), sizes = [r0, Math.max(2, r0 - 1), r0 + (S > 5 ? 1 : 0)], step = 1.3;
  const plant = (X, Y, kind, v, big) => { const t = treeSprite(pal, season, kind, v, sizes[big % 3]); up.push([Y, t.c, sx(X) - (t.w >> 1), sy(Y) - t.h]); };
  for (let y = Math.floor((y0 - 1) / 1); y < y0 + h / S + 4; y++) for (let x = Math.floor((x0 - 2) / step); x < (x0 + w / S + 2) / step; x++) {
    const q = hash2(x + 700, y + 900), X = x * step + (y & 1) * 0.6 + (q % 16) / 26, Y = y + ((q >>> 4) % 16) / 22; if (X < EX + 1 || Y < EY + 1 || X > EX + EW - 2 || Y > EY + EH - 2) continue;
    const i = Math.floor((Y - EY) * G) * GW + Math.floor((X - EX) * G), d = f.wood[i];
    if (d < 0.47 && !(d > 0.3 && (q >>> 9) % 13 === 0)) continue;
    if (PEAKS.some(([a, b, c, e]) => Y < b + 0.4 && Y > b - e * 0.8 && Math.abs(X - a) < c * (1 - (b - Y) / e) * 0.95)) continue;
    const pine = noise(X, Y, 16) + (Y < 40 ? 0.22 : -0.04) + (winter ? 0.16 : 0) > 0.6 !== ((q >>> 13) % 9 === 0);
    plant(X, Y, pine ? 1 : 0, (q >>> 16) % 7 === 0 ? 1 : season === 'fall' || season === 'spring' ? (q >>> 18) % 5 % 3 : (q >>> 18) % 3 === 2 ? 2 : 0, q >>> 21);
  }
  PEAKS.forEach(([a, b, c, e], n) => { if (!seen(a, b - e / 2, 14)) return; const pw = Math.round(c * 2 * S), ph = Math.round(e * S * 0.92); up.push([b, peakSprite(pal, season, pw, ph, n), sx(a) - (pw >> 1), sy(b) - ph]); });
  for (const r of REGIONS) for (const pr of P[r.id].props) {
    const X = r.x + pr.x / T, Y = r.y + pr.y / T; if (!seen(X, Y)) continue;
    if (/^tree_seat/.test(pr.name)) continue;
    if (/^tree/.test(pr.name)) { const q = hash2(pr.x, pr.y); plant(X, Y, /pine/.test(pr.name) ? 1 : 0, q % 3, S > 8 ? 1 : 0); }
    else if (/^bush|^flower_bed|^planter/.test(pr.name) && S >= 7) { const t = treeSprite(pal, season, 0, 0, Math.max(2, Math.round(S * 0.36))); up.push([Y, t.c, sx(X) - (t.w >> 1), sy(Y) - t.h]); }
    else if (/^fountain|^turbine|^statue$/.test(pr.name)) stand(pr.name === 'statue' ? ['statue', 48, 74, 1.1] : pr.name === 'turbine' ? ['turbine', 60, 120, 1.1] : ['fountain', 64, 48, 1.1], X, Y);
  }
  function stand([style, a, b, k], X, Y, look = '', extra = {}) {
    const pw = Math.max(3, Math.round(a / T * k * S)), ph = Math.max(3, Math.round(b / T * k * S)), ic = icon(style, a, b, pw, ph, { season, look, ...extra });
    up.push([Y, ic.c, sx(X) - (pw >> 1) - ic.pad, sy(Y) - ph - ic.pad, /boat|ship|light|crane|turbine|fountain|statue|table/.test(style) ? 0 : ph]);
  }
  for (const [X, Y, k] of [[78, 137, 1.5], [121, 143, 1.2], [44, 153, 1.6], [172, 151.5, 1.3], [100, 158, 1.4]]) if (seen(X, Y)) stand(['boat', 40, 46, k], X, Y);
  if (seen(130, 154, 8)) stand(['light', 72, 130, 1.25], 130, 154);
  const tops = [];
  for (const s of sites) {
    if (!seen(s.x, s.base - s.h / 2, 12)) continue;
    const a = s.w * T, b = s.h * T;
    stand([s.style, a, b, 1], s.x, s.base, s.state === 'locked' ? 'locked' : s.state === 'weekly' ? 'gold' : '', { tint: s.color }); up[up.length - 1][5] = s;
  }
  up.sort((a, b) => a[0] - b[0]);
  for (const [Y, c, x, y, ph, s] of up) {
    if (ph) { const H = Math.round(ph * 0.32), L = Math.max(2, S * 0.95), b = y + c.height - 3; ctx.fillStyle = winter ? '#14103038' : '#140f264a'; for (let i = 0; i < H; i++) ctx.fillRect(x + c.width - 5, b - i, 3 + Math.round(L * (1 - i / H * 0.5)), 1); ctx.fillRect(x + 3, b + 1, c.width - 2, Math.max(1, Math.round(S * 0.16))); }
    ctx.drawImage(c, x, y);
    if (s && u) tops.push([s, x + c.width / 2 - s.w * S * 0.05, y + c.height - 2 - 11 * u]);
  }
  for (const [s, x, y] of tops) badge(ctx, s, x, y, u);
  drawStops(ctx, P, sx, sy, S);
  if (o.compass) drawCompass(ctx, sx(o.compass[0]), sy(o.compass[1]), Math.max(16, Math.round(S * o.compass[2])));
  return cv;
}
// The tram: dark bed, pale sleepers, so it never reads as a road; the stops are little green plates.
function drawRails(ctx, P, sx, sy, S, winter) {
  const wd = Math.max(3, Math.round(S * 0.62)), a = wd >> 1, bed = '#3b3846', tie = winter ? '#d9e0ea' : '#c9b89a', seg = [];
  for (const r of REGIONS) { const on = new Set(P[r.id].rails.map(([x, y]) => y * 999 + x)); for (const [x, y] of P[r.id].rails) { if (on.has(y * 999 + x + 1)) seg.push([r.x + x + 0.5, r.y + y + 0.5, r.x + x + 1.5, r.y + y + 0.5]); if (on.has((y + 1) * 999 + x)) seg.push([r.x + x + 0.5, r.y + y + 0.5, r.x + x + 0.5, r.y + y + 1.5]); } }
  if (S > 8) { // near: two rails on their sleepers, set in the paving
    const g = Math.round(S * 0.3), t = Math.max(1, Math.round(S * 0.13)), rl = winter ? '#5c5f70' : '#4a4756', sl = winter ? '#a9a3a4' : '#8a705a';
    const run = (x0, y0, h, len) => { ctx.fillStyle = sl; for (let q = 1; q < len; q += t * 3) h ? ctx.fillRect(x0 + q, y0 - g - t, t, g * 2 + t * 2) : ctx.fillRect(x0 - g - t, y0 + q, g * 2 + t * 2, t); ctx.fillStyle = rl; for (const o of [-g, g - 1]) h ? ctx.fillRect(x0, y0 + o, len + 1, Math.max(1, t - 1)) : ctx.fillRect(x0 + o, y0, Math.max(1, t - 1), len + 1); };
    for (const [x, y, X, Y] of seg) run(sx(x), sy(y), Y === y, Y === y ? sx(X) - sx(x) : sy(Y) - sy(y));
    for (const l of LINKS) if (l.kind === 'tram') { const p = linkPoints(l, 0.1); ctx.fillStyle = sl; for (let i = 0; i < p.length; i += 4) ctx.fillRect(sx(p[i][0]) - g, sy(p[i][1]) - g, g * 2, g * 2); ctx.fillStyle = rl; for (const [x, y] of p) { ctx.fillRect(sx(x) - g + 1, sy(y) - g + 1, t, t); ctx.fillRect(sx(x) + g - t, sy(y) + g - t, t, t); } }
    return;
  }
  ctx.fillStyle = bed;
  for (const [x, y, X, Y] of seg) ctx.fillRect(sx(x) - a, sy(y) - a, sx(X) - sx(x) + wd, sy(Y) - sy(y) + wd);
  const links = LINKS.filter(l => l.kind === 'tram').map(l => linkPoints(l, 0.2));
  for (const pts of links) for (const [x, y] of pts) ctx.fillRect(sx(x) - a, sy(y) - a, wd, wd);
  ctx.fillStyle = tie; const n = Math.max(1, Math.round(S * 0.16)), i2 = Math.max(1, wd - 2);
  for (const [x, y, X, Y] of seg) { const k = 0.5; const h = Y === y; ctx.fillRect(sx(x + (X - x) * k) - (h ? n >> 1 : i2 >> 1), sy(y + (Y - y) * k) - (h ? i2 >> 1 : n >> 1), h ? n : i2, h ? i2 : n); }
  for (const pts of links) for (let i = 2; i < pts.length; i += 5) ctx.fillRect(sx(pts[i][0]) - (n >> 1), sy(pts[i][1]) - (n >> 1), Math.max(n, i2 >> 1), Math.max(n, i2 >> 1));
}
export const stopSize = S => Math.max(7, Math.min(17, Math.round(S * 1.25))) | 1;
function drawStops(ctx, P, sx, sy, S) {
  const z = stopSize(S), a = z >> 1;
  for (const r of REGIONS) for (const s of P[r.id].stops) {
    const x = sx(r.x + s.x + 0.5) - a, y = sy(r.y + s.y + 0.5) - a;
    ctx.fillStyle = '#12201d'; ctx.fillRect(x - 1, y, z + 2, z); ctx.fillRect(x, y - 1, z, z + 2);
    ctx.fillStyle = '#2f8a70'; ctx.fillRect(x, y, z, z); ctx.fillStyle = '#5fc0a0'; ctx.fillRect(x, y, z, 1);
    ctx.fillStyle = '#ffffff'; const t = Math.max(1, Math.round(z / 7)), m = Math.round(z * 0.22); ctx.fillRect(x + m, y + m, z - 2 * m, t); ctx.fillRect(x + a - (t >> 1), y + m, t, z - 2 * m);
  }
}
function drawCompass(ctx, x, y, r) {
  const tri = (c, pts) => { ctx.fillStyle = c; ctx.beginPath(); pts.forEach(([a, b], i) => (i ? ctx.lineTo(x + a, y + b) : ctx.moveTo(x + a, y + b))); ctx.fill(); };
  ctx.lineWidth = 2; ctx.strokeStyle = '#f1e3bf'; ctx.globalAlpha = 0.65; ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, l = i % 2 ? r * 0.55 : r, s = r * 0.17, c = Math.cos(a), d = Math.sin(a); tri('#1b1726', [[c * (l + 2), d * (l + 2)], [-d * (s + 2), c * (s + 2)], [d * (s + 2), -c * (s + 2)]]); }
  for (const i of [1, 3, 5, 7, 0, 2, 4, 6]) { const a = i * Math.PI / 4, l = i % 2 ? r * 0.55 : r, s = r * 0.17, c = Math.cos(a), d = Math.sin(a), n = i === 6; tri(n ? '#e8604c' : '#f7ecd0', [[0, 0], [c * l, d * l], [-d * s + c * s, c * s + d * s]]); tri(n ? '#a83a30' : '#b9a57c', [[0, 0], [c * l, d * l], [d * s + c * s, -c * s + d * s]]); }
  const t = Math.max(2, Math.round(r / 12)); drawText(ctx, 'N', x - Math.round(t * 1.5) + t, y - r - 6 * t, '#1b1726', t); drawText(ctx, 'N', x - Math.round(t * 1.5), y - r - 7 * t, '#f7ecd0', t);
}
