// The ground of a side area, painted at twice the tiles' density (32 art px per tile, shown at half scale). What nature
// makes has soft edges: a beach, a stream, a grass bank and a dirt path are drawn through the tiles' corners as one
// smooth line. What people build is straight (spec.straight): paving, sea walls, quays and retaining walls keep to the
// tiles' own lines with a small cut corner, and get their variety from the map's steps and bays. Higher ground is given a real front: its wall is drawn down the tile south of it,
// lit by which way it faces, with a coping on top and a shadow at its foot.
//
//   hdGround(z, terrain, spec) paints one canvas per season, lays it at depth -9.6 (over the tilemap, under every prop),
//   gives the terrain its colliders and returns { key, shore } (shore: points along the waterline, for the foam).
//
// spec: { id, mat: { <code>: { m: material, cls: 'hi'|'mid'|'low'|'sea' } }, walls: { hi: style, mid: style },
//         fade(x) 0..1 (a wall's height at column x, in tiles), over(ctx, px) draws more on top, under: { <code>: like } }
// Materials: atlas (the city painter's own grass and paths, so it runs on into the scenery past the map), flags, brick, sand, rock,
// concrete, ballast, setts, gravel. The water itself is left clear with only its shallows and depth tinted over it.
import { T, terrainColliders } from '../world/terrain.js';
import { makeCanvas, hash2 } from '../world/util.js';
import { addArt } from '../world/density.js';
import { notes } from '../world/notes.js';
import { currentSeason } from '../world/seasons.js';
import { soilOf } from '../world/ground/soil.js';
import { drawRails } from '../world/ground/artwork.js';

export const S = 2, TP = T * S;                       // art px per world px, art px per tile
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
// smooth noise 0..1 at a scale of `s` px
export function vnoise(x, y, s, seed = 0) {
  const gx = Math.floor(x / s), gy = Math.floor(y / s), fx = x / s - gx, fy = y / s - gy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const n = (i, j) => (hash2(gx + i + seed * 57, gy + j + seed * 131) & 1023) / 1023;
  return (n(0, 0) * (1 - u) + n(1, 0) * u) * (1 - v) + (n(0, 1) * (1 - u) + n(1, 1) * u) * v;
}

// ------------------------------------------------------------------ materials: 128 x 128 px patterns that tile
const P = 128;
const pat = (f) => { const a = new Uint8Array(P * P * 3); for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) { const c = f(x, y); a.set([Math.max(0, Math.min(255, c[0])), Math.max(0, Math.min(255, c[1])), Math.max(0, Math.min(255, c[2]))], (y * P + x) * 3); } return a; };
const runs = (seed, lo, hi) => { const out = [0]; let x = 0, i = 0; while (P - x > hi + lo) { x += lo + hash2(i++, seed) % (hi - lo + 1); out.push(x); } if (P - x > hi) out.push(x + ((P - x) >> 1)); out.push(P); return out; };
function stones(rowsH, lo, hi, cols, mortar, { shift = 0, bevel = 0.09, wear = 0.05 } = {}) {
  const ys = [0]; { let y = 0, i = 0; while (y < P) { y += rowsH[i++ % rowsH.length]; ys.push(Math.min(P, y)); } }
  const rows = ys.slice(0, -1).map((y0, r) => ({ y0, y1: ys[r + 1], xs: runs(r * 7 + 3, lo, hi), off: (r * 13 + shift) % P }));
  return pat((x, y) => {
    const r = rows.findIndex(q => y < q.y1), q = rows[r], xx = (x + q.off) % P; let k = 0; while (xx >= q.xs[k + 1]) k++;
    const x0 = q.xs[k], x1 = q.xs[k + 1], h = hash2(k * 5 + 1, r * 3 + 2);
    if (y === q.y1 - 1 || xx === x1 - 1) return mortar;
    let c = mul(cols[h % cols.length], 1 + ((h >>> 5) % 9 - 4) * 0.008);
    if (y === q.y0 || xx === x0) c = mul(c, 1 + bevel); else if (y === q.y1 - 2 || xx === x1 - 2) c = mul(c, 1 - bevel);
    const n = hash2(x, y) % 97; if (n < 5) c = mul(c, 1 - wear * 2); else if (n > 92) c = mul(c, 1 + wear);
    return c;
  });
}
function cells(n, cols, gap, { flat = 0.5, edge = 1.6 } = {}) {     // irregular stones: the nearest of n scattered points, wrapped
  const all = []; for (let i = 0; i < n; i++) all.push([hash2(i, 11) % P, hash2(i, 23) % P, i]);
  const B = n > 300 ? 8 : 1, bins = Array.from({ length: B * B }, () => []); if (B > 1) for (const p of all) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) bins[((Math.floor(p[1] * B / P) + dy + B) % B) * B + (Math.floor(p[0] * B / P) + dx + B) % B].push(p); else bins[0] = all;
  return pat((x, y) => {
    let a = 1e9, b = 1e9, w = null; const pts = bins[Math.floor(y * B / P) * B + Math.floor(x * B / P)];
    for (const p of pts) { let dx = Math.abs(x - p[0]), dy = Math.abs(y - p[1]); if (dx > P / 2) dx = P - dx; if (dy > P / 2) dy = P - dy; const d = dx * dx + dy * dy * 1.7; if (d < a) { b = a; a = d; w = p; } else if (d < b) b = d; }
    const e = Math.sqrt(b) - Math.sqrt(a), h = hash2(w[2], 5); if (e < edge) return gap;
    let dx = x - w[0], dy = y - w[1]; if (dx > P / 2) dx -= P; if (dx < -P / 2) dx += P; if (dy > P / 2) dy -= P; if (dy < -P / 2) dy += P;
    return mul(cols[h % cols.length], 1 - (dx + dy) * 0.008 * flat * 2 + ((hash2(x, y) % 7) - 3) * 0.008);
  });
}
const H = (...a) => a.map(rgb);
const speck = (base, chips, density) => pat((x, y) => { const h = hash2(x * 3 + 1, y * 7 + 5); if (h % 100 < density) return mul(chips[(h >>> 8) % chips.length], 1); return mul(base[(hash2(x >> 1, y >> 1) >> 3) % base.length], 1); });
const MATS = {
  flags: () => stones([13, 12, 13], 17, 30, H('#d3c4ab', '#cbbba1', '#c4b397', '#d9ccb5', '#cfbfa6'), rgb('#a08c75')),
  setts: () => stones([8], 9, 13, H('#a9a5a6', '#9c989b', '#b3afae', '#a39c98'), rgb('#76727a')),
  brick: () => stones([6, 7, 6, 7, 6], 11, 13, H('#b98d74', '#b0836c', '#c2977d', '#a97c66', '#bb9079'), rgb('#8d6857'), { bevel: 0.07 }),
  sand: () => pat((x, y) => { const w = Math.sin((x + 9 * Math.sin(y * Math.PI / 32)) * Math.PI / 32 + y * Math.PI / 8), h = hash2(x, y); let c = w > 0.86 ? rgb('#d9c291') : rgb('#e8d5a6'); if (h % 61 === 0) c = rgb('#c9ad78'); if (h % 173 === 0) c = rgb('#fbf3dc'); return c; }),
  rock: () => cells(64, H('#8d8d92', '#7f8087', '#9b9a9c', '#86837f', '#a3a09c'), rgb('#4c4e59')),
  concrete: () => pat((x, y) => { if (x % 64 === 63 || y % 64 === 63) return rgb('#8b8d97'); const h = hash2(x, y); let c = mul(rgb('#b3b4bb'), 1 + (vnoise(x, y, 16, 3) - 0.5) * 0.05); if (x % 64 === 0 || y % 64 === 0) c = mul(c, 1.07); if (h % 71 === 0) c = rgb('#9fa0a9'); if (h % 97 === 0) c = rgb('#c6c7cc'); return c; }),
  ballast: () => cells(1100, H('#9a938a', '#8e877e', '#a59d94', '#93887c', '#9c9791', '#867f78'), rgb('#6f6862'), { flat: 1.4, edge: 0.75 }),
  gravel: () => speck(H('#bfae95', '#b8a68c', '#c5b59d'), H('#9c8a72', '#ded2bd', '#a99a86', '#8f8070'), 22),
  asphalt: () => speck(H('#5a5c68', '#565863', '#5e606c'), H('#6d6f7b', '#4b4d58'), 12),
};
const made = {};
const matOf = (n) => made[n] || (made[n] = MATS[n]());
// A material as a texture of its own, for ground that carries on past the map.
export function patTex(z, name) { const key = `hd_mat_${name}`; if (!z.textures.exists(key)) { const [c, g] = makeCanvas(P, P), id = g.createImageData(P, P), m = matOf(name); for (let i = 0; i < P * P; i++) { id.data[i * 4] = m[i * 3]; id.data[i * 4 + 1] = m[i * 3 + 1]; id.data[i * 4 + 2] = m[i * 3 + 2]; id.data[i * 4 + 3] = 255; } g.putImageData(id, 0, 0); z.textures.addCanvas(key, c); } return key; }
const at3 = (a, x, y) => { const i = ((((y % P) + P) % P) * P + (((x % P) + P) % P)) * 3; return [a[i], a[i + 1], a[i + 2]]; };

// ------------------------------------------------------------------ walls: colour of a wall `d` px below its top at x
const WALLS = {
  quay: { h: 1, base: H('#b7a88f', '#ab9b83', '#c0b299', '#a39179'), mortar: '#7a6a58', cap: '#e2d8c4', course: 9, w: 24, tide: true },
  stone: { h: 1, base: H('#b9ad96', '#ad9f88', '#c4b8a1', '#a5967e'), mortar: '#7c6f5e', cap: '#e4dac6', course: 7, w: 18, ivy: true },
  concrete: { h: 1, base: H('#9a9ca6', '#94969f', '#a0a2ab'), mortar: '#6d6f7b', cap: '#c9cad1', course: 32, w: 32, rust: true },
  bank: { bank: true, base: H('#55803f', '#5d8a45', '#4d7539'), cap: '#7fae57', mortar: '#3f5b2c' },
  brick: { h: 1, base: H('#9a5b49', '#8c5040', '#a56553', '#93584a'), mortar: '#6b3f34', cap: '#d3c7b2', course: 5, w: 12 },
};
function wallAt(W, x, d, hgt, tone, winter) {
  if (W.bank) { const h = hash2(x >> 1, d >> 1), t = hash2(x, 3) % 5; if (winter && (d < 9 || h % 3)) return h % 5 ? [236, 241, 248] : [206, 216, 230]; let c = d < 3 + t ? rgb(W.cap) : W.base[h % 3]; if (d > 8 && h % 13 === 0) c = rgb('#8a7049'); if (d > 5 && hash2(x, d >>> 3) % 9 === 0) c = rgb('#3f6331'); return mul(c, 1.02 + tone * 0.16 - (d / hgt) * 0.3); }
  const cap = 6;
  if (d < cap) return d === cap - 1 ? mul(rgb(W.mortar), 0.75) : mul(rgb(W.cap), d < 2 ? 1.05 : 0.97 + tone * 0.1);
  const y = d - cap, r = Math.floor(y / W.course), off = (r * (W.w >> 1) + (hash2(r, 3) % 5)), k = Math.floor((x + off) / W.w), fx = (x + off) - k * W.w, fy = y - r * W.course;
  let c = fy === W.course - 1 || fx === W.w - 1 ? rgb(W.mortar) : W.base[hash2(k, r * 7) % W.base.length];
  if (fy === 0 && W.course > 5) c = mul(c, 1.08);
  if (hash2(x, d) % 41 === 0) c = mul(c, 0.9);
  c = mul(c, 1 + tone * 0.24 - (d / hgt) * 0.13);
  if (W.rust && hash2(k, 77) % 3 === 0 && fx > 6 && fx < 10 && d < hgt * 0.8) c = mix(c, rgb('#8a5a3a'), 0.34 * (1 - d / hgt));
  if (W.ivy && vnoise(x, 0, 26, 9) > 0.62) { const drop = (vnoise(x, 0, 9, 4) * 0.9 + 0.15) * hgt; if (d < drop) { const l = hash2(x >> 1, d >> 1); c = l % 3 === 0 ? rgb('#3c6a3a') : l % 3 === 1 ? rgb('#4f8546') : rgb('#6aa356'); if (l % 11 === 0) c = rgb('#2c4d2e'); } }
  if (W.tide) { const t = hgt - 11 - Math.round(vnoise(x, 5, 14, 2) * 5); if (d > t) c = mix(c, (hash2(x, d) % 4) ? rgb('#4a5b48') : rgb('#35463a'), Math.min(0.85, 0.45 + (d - t) * 0.06)); }
  return c;
}

export function hdGround(z, t, spec) {
  const season = currentSeason(), key = `hd_${spec.id}_${season}`;
  if (!z.textures.exists(key)) {
    const out = paint(z, t, spec, season);
    addArt(z.textures, key, out.canvas, S); SHORE[key] = out.shore;
  }
  const img = z.add.image(0, 0, key).setOrigin(0, 0).setDepth(-9.6);
  for (const r of terrainColliders(t)) z.addStatic(r.x, r.y, r.w, r.h).terrain = true;
  z.layer?.setVisible(false);                              // the painted ground covers every tile (the sea sheets, the water)
  z.terrain = t;
  const pic = z.textures.get(key); return { key, img, canvas: pic.customData.big || pic.getSourceImage(), shore: SHORE[key] };
}
const SHORE = notes('shore');
const LEAF = H('#c8702e', '#d79a3a', '#a8452a', '#f4c3d2', '#f8dbe4', '#eeb0c4');
const KERB = rgb('#d8cdb9'), WET = rgb('#b39a6c');
const RANK = { sea: 0, low: 1, mid: 2, hi: 3 };

function paint(z, t, spec, season) {
  const winter = season === 'winter', fall = season === 'fall', spring = season === 'spring';
  const W = t.W * TP, HH = t.H * TP, [canvas, ctx] = makeCanvas(W, HH), id = ctx.createImageData(W, HH), D = id.data;
  // each tile's class and material; walls, steps and decks take what lies south of them (what you'd see at their foot)
  const mats = [], tile = new Int16Array(t.W * t.H), cls = new Uint8Array(t.W * t.H);
  const idOf = (m, g) => { const k = m === 'atlas' ? 'atlas:' + g : m; let i = mats.findIndex(q => q.k === k); if (i < 0) { mats.push({ k, m, g, a: m === 'atlas' ? null : matOf(m) }); i = mats.length - 1; } return i; };
  for (let x = 0; x < t.W; x++) for (let y = t.H - 1; y >= 0; y--) {
    const i = y * t.W + x, kd = t.kind[y][x]; let c = spec.mat[t.code[y][x]];
    if (!c && spec.under?.[t.code[y][x]]) c = spec.under[t.code[y][x]];
    if (!c && (kd === 'face' || kd === 'stairs' || kd === 'ramp' || kd === 'bridge') && y < t.H - 1) { tile[i] = tile[i + t.W]; cls[i] = cls[i + t.W]; continue; }
    c = c || { m: 'atlas' };
    tile[i] = idOf(c.m, c.g || t.ground[y][x]);
    cls[i] = RANK[c.cls || (kd === 'water' ? 'sea' : t.level[y][x] >= 2 ? 'hi' : t.level[y][x] >= 1 ? 'mid' : 'low')];
  }
  // grass and paths, as the city's ground painter draws them (world/ground/soil.js)
  const soils = {}, soil = (n) => soils[n] || (soils[n] = soilOf(n, season)), atlas = (name, x, y) => { const d = soil(name), o = ((y & 511) * 512 + (x & 511)) * 4; return [d[o], d[o + 1], d[o + 2]]; };
  // how far each tile of water is from land, smoothed: the sea gets deeper as it leaves the shore
  const far = new Float32Array(t.W * t.H).fill(99); { const q = []; for (let i = 0; i < far.length; i++) if (cls[i]) { far[i] = 0; q.push(i); } while (q.length) { const i = q.shift(), x = i % t.W, y = (i / t.W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, j = ny * t.W + nx; if (nx < 0 || ny < 0 || nx >= t.W || ny >= t.H || far[j] <= far[i] + 1) continue; far[j] = far[i] + 1; q.push(j); } } }
  // quadratic B-spline weights: an edge between two tiles runs straight along their border, and rounds every corner
  const wt = []; for (let k = 0; k < TP; k++) { const u = (k + 0.5) / TP - 0.5; wt.push([0.5 * (0.5 - u) ** 2, 0.75 - u * u, 0.5 * (0.5 + u) ** 2]); }
  const CL = new Uint8Array(W * HH), MT = new Int16Array(W * HH), depth = new Float32Array(W * HH), WHO = new Int32Array(W * HH), uni = new Uint8Array(t.W * t.H);
  const W9 = new Float32Array(TP * TP * 9), nc = [0, 0, 0, 0, 0, 0, 0, 0, 0], nm = nc.slice(), sum = new Float64Array(64); for (let y = 0; y < TP; y++) for (let x = 0; x < TP; x++) for (let k = 0; k < 9; k++) W9[(y * TP + x) * 9 + k] = wt[x][k % 3] * wt[y][(k / 3) | 0];
  const cx = v => v < 0 ? 0 : v >= t.W ? t.W - 1 : v, cy = v => v < 0 ? 0 : v >= t.H ? t.H - 1 : v;
  // (small functions called many times: the browser gets those running fast much sooner than one long loop)
  // spec.straight: the ground a px belongs to when its tile, or the ground creeping into it, is something built
  const built = mats.map(q => !['atlas', 'sand', 'rock', 'ballast', 'gravel'].includes(q.m)), CUT = 9;
  const wallsUp = (i, c, x, y) => { const k = Math.max(cls[i], c); return k >= 2 && cls[i] !== c && spec.wallStyle?.(x / TP, y / TP, k) !== 'bank'; };
  const square = (tx, ty, px, py, me) => {                // the tile's own ground, or its neighbour's across a cut corner
    const l = px < TP / 2, u = py < TP / 2, dx = l ? px : TP - 1 - px, dy = u ? py : TP - 1 - py; if (dx + dy >= CUT) return me;
    const a = cy(ty) * t.W + cx(tx + (l ? -1 : 1)), b = cy(ty + (u ? -1 : 1)) * t.W + cx(tx), d = cy(ty + (u ? -1 : 1)) * t.W + cx(tx + (l ? -1 : 1)), like = (i, j) => cls[i] === cls[j] && tile[i] === tile[j];
    return like(a, b) && like(b, d) && !like(a, me) && (built[tile[me]] || cls[me] > cls[a]) && !(built[tile[a]] && cls[a] === cls[me]) ? a : me;
  };
  const settle = (tx, ty) => {
    const n = []; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) n.push(cy(ty + j) * t.W + cx(tx + i));
    const me = n[4], same = n.every(q => tile[q] === tile[me] && cls[q] === cls[me]); uni[me] = same ? 1 : 0;
    if (same) {                                          // nothing changes round here: one class, one material (and the sea's depth, in 4 px steps)
      for (let py = 0; py < TP; py++) { const o = (ty * TP + py) * W + tx * TP; CL.fill(cls[me], o, o + TP); MT.fill(tile[me], o, o + TP); WHO.fill(me, o, o + TP); }
      if (cls[me] === 0) for (let py = 0; py < TP; py += 4) for (let px = 0; px < TP; px += 4) { let d = 0; for (let k = 0; k < 9; k++) d += far[n[k]] * wt[px + 2][k % 3] * wt[py + 2][(k / 3) | 0]; for (let j = 0; j < 4; j++) { const o = (ty * TP + py + j) * W + tx * TP + px; depth[o] = depth[o + 1] = depth[o + 2] = depth[o + 3] = d; } }
      return;
    }
    for (let k = 0; k < 9; k++) { nc[k] = cls[n[k]]; nm[k] = tile[n[k]]; }
    const sea = nc.includes(0); for (let py = 0; py < TP; py++) settleRow(tx, ty, py, n, me, sea);
  };
  const settleRow = (tx, ty, py, n, me, sea) => {
    for (let px = 0; px < TP; px++) {
      const o = (ty * TP + py) * W + tx * TP + px, wo = (py * TP + px) * 9;
      if (sea) { let d = 0; for (let k = 0; k < 9; k++) d += far[n[k]] * W9[wo + k]; depth[o] = d; }
      let c0 = 0, c1 = 0, c2 = 0, c3 = 0; for (let k = 0; k < 9; k++) { const w = W9[wo + k], c = nc[k]; if (c === 0) c0 += w; else if (c === 1) c1 += w; else if (c === 2) c2 += w; else c3 += w; }
      let c = 0, cm = c0; if (c1 > cm) { c = 1; cm = c1; } if (c2 > cm) { c = 2; cm = c2; } if (c3 > cm) c = 3;
      let best = -1, bw = -1, who = me, ww = -1; for (let k = 0; k < 9; k++) sum[nm[k]] = 0;
      for (let k = 0; k < 9; k++) if (nc[k] === c) { const m = nm[k], q = (sum[m] += W9[wo + k]); if (q > bw) { bw = q; best = m; } }
      for (let k = 0; k < 9; k++) if (nc[k] === c && nm[k] === best && W9[wo + k] > ww) { ww = W9[wo + k]; who = n[k]; }
      if (spec.straight && (c !== cls[me] || best !== tile[me] || built[tile[me]]) && (built[tile[me]] || built[best] || wallsUp(me, c, tx * TP + px, ty * TP + py))) { who = square(tx, ty, px, py, me); c = cls[who]; best = tile[who]; }
      CL[o] = c; MT[o] = best; WHO[o] = who;
    }
  };
  for (let ty = 0; ty < t.H; ty++) for (let tx = 0; tx < t.W; tx++) settle(tx, ty);
  // the foot of higher ground, column by column: how far below its edge each px is (0 = not on a wall)
  const WL = new Uint8Array(W * HH), WHI = new Uint8Array(W * HH), topY = [new Int16Array(W * HH), null];
  const hOf = (x, c) => Math.round(TP * (spec.fade ? spec.fade(x / TP, c) : 1));
  const rockId = mats.findIndex(q => q.m === 'rock');
  for (let x = 0; x < W; x++) {
    const last = [-999, -999, -999, -999];
    const h3 = hOf(x, 'hi'), h2 = hOf(x, 'mid');
    for (let y = 0; y < HH; y++) {
      const o = y * W + x, c = CL[o]; for (let k = 1; k <= c; k++) last[k] = y;
      if (c < 3 && y - last[3] <= h3 && last[3] >= 0) { WL[o] = y - last[3]; WHI[o] = 3; topY[0][o] = last[3]; }
      else if (c < 2 && y - last[2] <= h2 && last[2] >= 0) { WL[o] = y - last[2]; WHI[o] = 2; topY[0][o] = last[2]; }
      else if (c < 1 && rockId >= 0 && y - last[1] <= 9 && last[1] >= 0 && MT[last[1] * W + x] === rockId) { WL[o] = y - last[1]; WHI[o] = 1; topY[0][o] = last[1]; }
    }
  }
  const lowEdge = (x, y, c, r) => {                    // within r px of ground lower than class c: a coping
    for (let k = 1; k <= r; k++) if ((y + k < HH && CL[(y + k) * W + x] < c) || (x + k < W && CL[y * W + x + k] < c) || (x - k >= 0 && CL[y * W + x - k] < c) || (y - k >= 0 && CL[(y - k) * W + x] < c)) return k;
    return 0;
  };
  const SNOW = [240, 244, 250];
  // soft drifts of light and dark, worked out once per 4 px (snow: once per 2)
  const field = (sc, seed, q) => { const w = W / q, a = new Float32Array(w * (HH / q)); for (let y = 0; y < HH / q; y++) for (let x = 0; x < w; x++) a[y * w + x] = vnoise(x * q + q / 2, y * q + q / 2, sc, seed); return a; };
  const N74 = field(74, 1, 4), N60 = field(60, 7, 4), N17 = field(17, 8, 4), N44 = fall || spring ? field(44, 12, 4) : null, S26 = winter ? field(26, 5, 2) : null, S8 = winter ? field(8, 6, 2) : null, W4 = W / 4, W2 = W / 2;
  // tiles with nothing but their own ground in them and round them are painted straight off
  const walled = new Uint8Array(t.W * t.H); for (let ty = 0; ty < t.H; ty++) for (let tx = 0; tx < t.W; tx++) { let hit = 0; for (let y = ty * TP; y < (ty + 1) * TP && !hit; y += 3) for (let x = tx * TP; x < (tx + 1) * TP; x += 5) if (WL[y * W + x]) { hit = 1; break; } walled[ty * t.W + tx] = hit; }
  const plain = new Uint8Array(t.W * t.H);
  for (let ty = 0; ty < t.H; ty++) for (let tx = 0; tx < t.W; tx++) {
    const me = ty * t.W + tx, m = mats[tile[me]]; if (!uni[me] || winter && m.m !== 'atlas' && cls[me]) continue; let w = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) w |= walled[cy(ty + j) * t.W + cx(tx + i)]; if (w) continue; plain[me] = 1;
    const grass = m.m === 'atlas' && m.g.startsWith('grass'); let img = null; if (cls[me] && m.m === 'atlas') { img = soil(m.g); }
    for (let py = 0; py < TP; py++) for (let px = 0; px < TP; px++) {
      const x = tx * TP + px, y = ty * TP + py, o = y * W + x, q = o * 4;
      if (!cls[me]) { D[q] = 16; D[q + 1] = 44; D[q + 2] = 92; D[q + 3] = Math.min(95, Math.max(0, (depth[o] - 1.4) * 26)); if (depth[o] < 1.6 && spec.sandy) { D[q] = 116; D[q + 1] = 200; D[q + 2] = 196; D[q + 3] = Math.max(0, 1 - depth[o] / 1.6) * 150; } continue; }
      let r, g, b, k; const f = (y >> 2) * W4 + (x >> 2);
      if (img) { const i = ((y & 511) * 512 + (x & 511)) * 4; r = img[i]; g = img[i + 1]; b = img[i + 2]; k = 1; if (grass) { const e = Math.min(1, Math.min(x, W - x, y, HH - y) / 70); k = 1 + (N74[f] - 0.5) * 0.13 * e; if (!winter && e > 0.3) { const h = hash2(x >> 1, y); if (h % 53 === 0) k *= 0.88; else if (h % 67 === 0) k *= 1.1; } } }
      else { const i = ((y & 127) * P + (x & 127)) * 3; r = m.a[i]; g = m.a[i + 1]; b = m.a[i + 2]; k = 1 + (N60[f] - 0.5) * 0.12 + (N17[f] - 0.5) * 0.05; if (N44 && m.m !== 'sand' && N44[f] > 0.6) { const h = hash2(x >> 1, (y >> 1) + 9); if (h % 47 === 0) { [r, g, b] = LEAF[(fall ? 0 : 3) + (h >>> 8) % 3]; k = 1; } } }
      D[q] = Math.min(255, r * k); D[q + 1] = Math.min(255, g * k); D[q + 2] = Math.min(255, b * k); D[q + 3] = 255;
    }
  }
  const put = (o, c, a = 255) => { D[o * 4] = c[0]; D[o * 4 + 1] = c[1]; D[o * 4 + 2] = c[2]; D[o * 4 + 3] = a; };
  // px within 15 of a change of ground: only these need their edges looked at
  const near = new Uint8Array(W * HH); { const R = 15, tmp = new Uint8Array(W * HH);
    for (let y = 0; y < HH; y++) { let last = -99; for (let x = 0; x < W; x++) { const o = y * W + x; if (WL[o] || (x + 1 < W && (CL[o] !== CL[o + 1] || MT[o] !== MT[o + 1])) || (y + 1 < HH && (CL[o] !== CL[o + W] || MT[o] !== MT[o + W]))) { last = x; for (let k = 1; k <= R && x - k >= 0 && !tmp[o - k]; k++) tmp[o - k] = 1; } if (x - last <= R) tmp[o] = 1; } }
    for (let x = 0; x < W; x++) { let last = -99; for (let y = 0; y < HH; y++) { const o = y * W + x; if (tmp[o]) { last = y; for (let k = 1; k <= R && y - k >= 0 && !near[o - k * W]; k++) near[o - k * W] = 1; } if (y - last <= R) near[o] = 1; } } }
  const kindOf = mats.map(q => ({ grass: q.m === 'atlas' && q.g.startsWith('grass'), hard: !['atlas', 'sand', 'rock', 'ballast', 'gravel'].includes(q.m) }));
  const shore = [];
  const pixel = (x, y) => {
    const o = y * W + x, c = CL[o], m = mats[MT[o]];
    if (WL[o]) {                                         // a wall's face
      const d = WL[o], k = WHI[o];
      if (k === 1) { const s = at3(matOf('rock'), x, y); put(o, mul(s, 0.72 - d * 0.02)); return; }
      const yt = topY[0][o], hgt = hOf(x, k === 3 ? 'hi' : 'mid'), xl = Math.max(0, x - 6), xr = Math.min(W - 1, x + 6);
      let yl = yt, yr = yt; while (yl > yt - 14 && CL[yl * W + xl] < k) yl--; while (yl < yt + 14 && yl + 1 < HH && CL[(yl + 1) * W + xl] >= k) yl++;
      while (yr > yt - 14 && CL[yr * W + xr] < k) yr--; while (yr < yt + 14 && yr + 1 < HH && CL[(yr + 1) * W + xr] >= k) yr++;
      const tone = Math.max(-1, Math.min(1, (yr - yl) / 14));      // the edge falls to the right: it faces the light
      const style = spec.wallStyle?.(x / TP, yt / TP, k) || (k === 3 ? spec.walls.hi : spec.walls.mid); let col = wallAt(WALLS[style], x, d, hgt, tone, winter);
      if (winter && d < 5) col = SNOW;
      put(o, col); return;
    }
    if (c === 0) {                                       // water: shallows over sand, deep blue further out
      const dp = depth[o];
      let col = [16, 44, 92], a = Math.min(95, Math.max(0, (dp - 1.4) * 26));
      const lowNear = CL[Math.max(0, o - W * 14)] === 1 || CL[Math.min(W * HH - 1, o + W * 10)] === 1 || CL[Math.max(0, o - 14)] === 1 || CL[Math.min(W * HH - 1, o + 14)] === 1;
      if (dp < 1.6) { const k = Math.max(0, 1 - dp / 1.6); if (spec.sandy) { col = [116, 200, 196]; a = k * 150; } }
      const up = y > 0 ? WL[o - W] : 0; let sh = 0; for (let k = 1; k <= 12; k += 1) if (y - k >= 0 && WL[o - W * k]) { sh = k; break; }
      if (sh) { col = [14, 34, 58]; a = Math.max(a, 150 - sh * 11 + ((x + (sh >> 1) * 5) % 9 < 3 ? -40 : 0)); }
      if (up || (lowNear && y > 0 && CL[o - W] === 1)) { if (x % 3 === 0) shore.push([x, y, up ? (WHI[o - W] === 1 ? 'rock' : 'wall') : 'sand']); }
      else if (x % 2 === 0 && y % 3 === 0 && ((x + 1 < W && CL[o + 1] > 0) || (x > 0 && CL[o - 1] > 0))) shore.push([x, y, 'side']);
      else if (x % 3 === 0 && y + 1 < HH && CL[o + W] === 1) shore.push([x, y, 'top']);
      put(o, col, a); return;
    }
    let col;
    if (m.m === 'atlas') {
      col = atlas(m.g, x, y);
      if (m.g.startsWith('grass')) {                     // blades between the tile's own, and slow light and dark drifts
        const e = Math.min(1, Math.min(x, W - x, y, HH - y) / 70), n = N74[(y >> 2) * W4 + (x >> 2)] - 0.5; col = mul(col, 1 + n * 0.13 * e);
        const h = hash2(x >> 1, y); if (e > 0.3 && !winter && h % 53 === 0) col = mul(col, 0.88); else if (e > 0.3 && !winter && h % 67 === 0) col = mul(col, 1.1);
      }
    } else {
      col = mul(at3(m.a, x, y), 1 + (N60[(y >> 2) * W4 + (x >> 2)] - 0.5) * 0.12 + (N17[(y >> 2) * W4 + (x >> 2)] - 0.5) * 0.05);
      if (m.m === 'sand' && near[o]) { let wet = 99; for (let k = 1; k < 15; k++) if ((y + k < HH && CL[o + W * k] === 0) || (x + k < W && CL[o + k] === 0) || (x - k >= 0 && CL[o - k] === 0)) { wet = k; break; } if (wet < 14) col = mix(col, WET, 0.75 - wet * 0.045); }
    }
    if (near[o]) {
    // coping along a drop, and a kerb where paving meets grass
    const hard = kindOf[MT[o]].hard;
    if (c >= 2 && hard) { const e = lowEdge(x, y, c, 9); if (e) { const j = ((x >> 1) + (y >> 1)) % 17 === 0; col = e === 9 ? rgb('#8f7f6b') : j ? rgb('#a49680') : mul(rgb(spec.coping || '#ddd2bd'), e < 2 ? 1.05 : 0.98 + ((hash2(x >> 3, y >> 3) % 5) - 2) * 0.012); } }
    const R = x + 1 < W && !WL[o + 1] && CL[o + 1] === c ? MT[o + 1] : MT[o], B = y + 1 < HH && !WL[o + W] && CL[o + W] === c ? MT[o + W] : MT[o];
    const L2 = x > 2 && CL[o - 3] === c ? MT[o - 3] : MT[o], U2 = y > 2 && CL[o - W * 3] === c ? MT[o - W * 3] : MT[o], R2 = x + 3 < W && CL[o + 3] === c ? MT[o + 3] : MT[o], B2 = y + 3 < HH && CL[o + W * 3] === c ? MT[o + W * 3] : MT[o];
        if (hard && (kindOf[R2].grass || kindOf[B2].grass || kindOf[L2].grass || kindOf[U2].grass)) col = mul(KERB, (kindOf[R].grass || kindOf[B].grass) ? 0.72 : ((x + y) >> 1) % 13 === 0 ? 0.86 : 1);
    else if (kindOf[MT[o]].grass && (kindOf[R].hard || kindOf[B].hard)) col = mul(col, 0.8);
    else if (!hard && (R !== MT[o] || B !== MT[o]) && !(kindOf[MT[o]].grass && kindOf[R].grass && kindOf[B].grass)) { if (hash2(x, y) % 3) col = mul(col, 0.86); }
    // light and shadow: ground at the foot of a wall, and to the right of higher ground, lies in shade
    let sh = 0; for (let k = 1; k <= 10; k++) if (y - k >= 0 && WL[o - W * k]) { sh = 0.34 * (1 - k / 11); break; }
    if (!sh && c < 3) for (let k = 2; k <= 10; k += 2) if (x - k >= 0 && y - (k >> 1) >= 0 && CL[o - k - W * (k >> 1)] > c) { sh = 0.26 * (1 - k / 12); break; }
    if (sh) col = mul(col, 1 - sh);
    if (c >= 2 && y > 0 && CL[o - W] < c && !WL[o - W]) col = mul(col, 0.62);
    }
    if (winter && m.m !== 'atlas') { const n = S26[(y >> 1) * W2 + (x >> 1)] * 0.65 + S8[(y >> 1) * W2 + (x >> 1)] * 0.35, trod = spec.trod ? spec.trod(x / TP, y / TP) : 0; if (n > 0.46 + trod * 0.3) col = mix(col, SNOW, n > 0.5 + trod * 0.3 ? 0.88 : 0.5); }
    if ((fall || spring) && m.m !== 'atlas' && m.m !== 'sand') { const h = hash2(x >> 1, (y >> 1) + 9), near = N44[(y >> 2) * W4 + (x >> 2)]; if (near > 0.6 && h % 47 === 0) col = LEAF[(fall ? 0 : 3) + (h >>> 8) % 3]; }
    put(o, col);
  };
  const row = (ty, tx) => { for (let y = ty * TP; y < (ty + 1) * TP; y++) for (let x = tx * TP; x < (tx + 1) * TP; x++) pixel(x, y); };
  for (let ty = 0; ty < t.H; ty++) for (let tx = 0; tx < t.W; tx++) if (!plain[ty * t.W + tx]) row(ty, tx);
  ctx.putImageData(id, 0, 0);
  spec.over?.(ctx, { season, winter, fall, spring, W, H: HH, mat: (name, x, y) => { const c = at3(matOf(name), Math.round(x), Math.round(y)); return `rgb(${c.map(Math.round).join(',')})`; }, px: (col, x, y, w = 1, h = 1) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), w, h); } });
  return { canvas, shore };
}

// ------------------------------------------------------------------ shared pieces for spec.over
// A flight of steps over tiles x0..x1, y0..y1 (tiles), going down to the south, with stone cheeks.
export function steps(g, x0, x1, y0, y1, { tread = '#d9cdb8', riser = '#a08f79', cheek = '#c2b49c', dark = '#6e604f', cheekW = 6, n = 4, lip = 6 } = {}) {
  const X = x0 * TP, Y = y0 * TP, w = (x1 - x0 + 1) * TP, h = (y1 - y0 + 1) * TP, k = n * (y1 - y0 + 1);
  for (let i = 0; i < k; i++) {
    const yy = Y + Math.round(i * h / k), hh = Math.round((i + 1) * h / k) - Math.round(i * h / k);
    g.px(tread, X, yy, w, hh); g.px('rgba(255,255,255,0.35)', X, yy, w, 1); g.px(riser, X, yy + hh - 3, w, 3); g.px(dark, X, yy + hh - 1, w, 1);
    for (let q = 0; q < w; q += 7) if (hash2(q, i) % 5 === 0) g.px('rgba(60,46,30,0.18)', X + q, yy + 2, 3, 1);
    if (g.winter) { g.px('rgba(244,247,251,0.9)', X + cheekW + 2, yy, w - 2 * cheekW - 4, 2); }
  }
  g.px('rgba(20,16,24,0.16)', X + cheekW, Y, 5, h);
  for (const cxx of [X, X + w - cheekW]) { g.px(dark, cxx - 1, Y - lip, cheekW + 2, h + lip); g.px(cheek, cxx, Y - lip + 1, cheekW, h + lip - 5); g.px('rgba(255,255,255,0.4)', cxx, Y - lip + 1, 2, h + lip - 6); g.px('rgba(0,0,0,0.2)', cxx, Y + h - 8, cheekW, 7); if (g.winter) g.px('#f0f4fa', cxx, Y - lip + 1, cheekW, 4); }
}
// Planks over a run of tiles (a pier's deck). dir 'v': the pier runs north-south, so its boards lie across it.
export function planks(g, X, Y, w, h, dir = 'v') {
  const cols = ['#a97a4e', '#a07146', '#b28357', '#97683f', '#aa7d53'], L = dir === 'v' ? h : w;
  for (let i = 0; i < L; i += 6) {
    const c = cols[hash2(i + X, Y) % cols.length], n = Math.min(6, L - i);
    if (dir === 'v') { g.px(c, X, Y + i, w, n); g.px('rgba(255,232,196,0.22)', X, Y + i, w, 1); g.px('#5d3d25', X, Y + i + n - 1, w, 1); for (let q = 3; q < w; q += 9) if (hash2(q + X, i + Y) % 3 === 0) g.px('rgba(70,42,22,0.35)', X + q, Y + i + 2 + (hash2(i, q) % 2), 5, 1); g.px('#4a3222', X + 5, Y + i + 2, 1, 1); g.px('#4a3222', X + w - 6, Y + i + 2, 1, 1); }
    else { g.px(c, X + i, Y, n, h); g.px('rgba(255,232,196,0.22)', X + i, Y, 1, h); g.px('#5d3d25', X + i + n - 1, Y, 1, h); for (let q = 3; q < h; q += 9) if (hash2(q + Y, i + X) % 3 === 0) g.px('rgba(70,42,22,0.35)', X + i + 2 + (hash2(i, q) % 2), Y + q, 1, 5); g.px('#4a3222', X + i + 2, Y + 5, 1, 1); g.px('#4a3222', X + i + 2, Y + h - 6, 1, 1); }
  }
  if (g.winter) for (let i = 0; i < w * h / 40; i++) { const x = hash2(i, X) % w, y = hash2(i, Y + 7) % h; if (x > w * 0.25 && x < w * 0.7) continue; g.px('rgba(244,247,251,0.85)', X + x, Y + y, Math.min(5, w - x), 2); }
}

// The tram's rails (and the fenced cuttings where they leave the map), as the city's own streets draw them.
export function railArt(W, H, rails, cut) {
  const N = 32, [c, ctx] = makeCanvas(W * N, H * N), im = ctx.createImageData(W * N, H * N);
  drawRails({ S: N, X0: 0, Y0: 0, w: W * N, h: H * N, out: new Uint32Array(im.data.buffer), map: { rails, cut, railSet: new Set(rails.map(([x, y]) => `${x},${y}`)) } });
  ctx.putImageData(im, 0, 0); return c;
}
