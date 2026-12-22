// The Spire's art, drawn in code at twice the map's density (32 art pixels a tile: world/density.js, docs/ART_CONTRACT.md): the hill's
// ground and crags, the tower, and the things that stand on the hill. One light from the upper left, a dark outline
// round everything, colours from art/palette.js. The rooms inside the tower are in art-spire-rooms.js.
import { makeCanvas, hash2 as hash, hexToRgb, shade } from '../world/util.js';
import { addArt } from '../world/density.js';
import { A, tileGid } from '../world/assets.js';
import { PALETTE as P } from '../art/palette.js';
import { drawText, textWidth } from '../world/pixelfont.js';
const hash2 = (x, y) => hash(x, y) >>> 1;                // 31 bits, so shifting it never goes negative

export const D = 2;                                       // art pixels per world pixel
export const INK = P.ink;

// ------------------------------------------------------------------ a small brush for hard-edged pixel art
export function brush(ctx, w, h) {
  const r = (col, x, y, ww = 1, hh = 1) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.round(ww), Math.round(hh)); };
  const ell = (col, cx, cy, rx, ry) => { ctx.fillStyle = col; for (let y = Math.ceil(-ry); y <= ry; y++) { const k = Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry || 1))); const hw = Math.round(rx * k); if (hw > 0) ctx.fillRect(Math.round(cx) - hw, Math.round(cy + y), hw * 2, 1); } };
  // a polygon filled row by row; col is a colour or (x, y, x0, x1) => colour
  const poly = (col, pts) => {
    let y0 = 1e9, y1 = -1e9; for (const [, y] of pts) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    for (let y = Math.round(y0); y < Math.round(y1); y++) {
      const xs = [], yc = y + 0.5;
      for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; if ((ay <= yc) !== (by <= yc)) xs.push(ax + (yc - ay) * (bx - ax) / (by - ay)); }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const a = Math.round(xs[i]), b = Math.round(xs[i + 1]); if (b <= a) continue;
        if (typeof col === 'function') for (let x = a; x < b; x++) { const c = col(x, y, a, b); if (c) { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); } }
        else { ctx.fillStyle = col; ctx.fillRect(a, y, b - a, 1); }
      }
    }
  };
  const line = (col, x0, y0, x1, y1, t = 1) => { ctx.fillStyle = col; const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) ctx.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), t, t); };
  // a dark edge round everything drawn so far
  const outline = (col = INK) => {
    const im = ctx.getImageData(0, 0, w, h), a = im.data, [cr, cg, cb] = hexToRgb(col), src = new Uint8Array(w * h);
    for (let i = 0; i < src.length; i++) src[i] = a[i * 4 + 3] > 120 ? 1 : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (src[i]) continue;
      if ((x && src[i - 1]) || (x < w - 1 && src[i + 1]) || (y && src[i - w]) || (y < h - 1 && src[i + w])) { a[i * 4] = cr; a[i * 4 + 1] = cg; a[i * 4 + 2] = cb; a[i * 4 + 3] = 255; }
    }
    ctx.putImageData(im, 0, 0);
  };
  const text = (s, x, y, col, k = 1) => {
    if (k === 1) { drawText(ctx, s, x, y, col); return; }
    const tw = textWidth(s), [c, cx] = makeCanvas(tw + 2, 12); drawText(cx, s, 0, 1, col); ctx.drawImage(c, 0, 0, tw + 2, 12, x, y - k, (tw + 2) * k, 12 * k);
  };
  return { ctx, w, h, r, ell, poly, line, outline, text };
}
// A texture drawn once, w x h art pixels at density 2; img() places it in world units.
export function tex(z, key, w, h, draw) {
  if (!z.textures.exists(key)) { const [c, ctx] = makeCanvas(w, h); draw(brush(ctx, w, h)); addArt(z.textures, key, c, D); }
  return key;
}
export const img = (z, key, x, y, ox = 0.5, oy = 1) => z.add.image(x, y, key).setOrigin(ox, oy);

// smooth value noise, 0..1, from a wrapped table
let NZ = null;
function noiseTable() { if (NZ) return NZ; NZ = new Float32Array(65536); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) NZ[y * 256 + x] = (hash2(x * 7 + 1, y * 13 + 5) % 1024) / 1023; return NZ; }
export function noise(x, y) {
  const N = noiseTable(), xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = N[((yi & 255) << 8) | (xi & 255)], b = N[((yi & 255) << 8) | ((xi + 1) & 255)], c = N[(((yi + 1) & 255) << 8) | (xi & 255)], d = N[(((yi + 1) & 255) << 8) | ((xi + 1) & 255)];
  return (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy;
}
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// ------------------------------------------------------------------ stone
const ROCK = { summer: ['#c9b9a4', '#a89684', '#857469', '#655750', '#473d3d'] };
ROCK.spring = ROCK.fall = ROCK.summer; ROCK.winter = ['#d5cfca', '#aaa09a', '#867c7a', '#655d5e', '#474146'];
// a boulder: lit from the upper left, flat facets, grass at its foot
export function boulder(b, cx, cy, rx, ry, season, seed = 1) {
  const R = ROCK[season];
  b.ell(INK, cx, cy, rx + 1, ry + 1); b.ell(R[3], cx, cy, rx, ry);
  b.poly((x, y) => { const u = (x - cx) / rx, v = (y - cy) / ry; if (u * u + v * v > 1) return null; const k = -u * 0.7 - v + (noise(x / 5 + seed * 9, y / 5) - 0.5) * 0.7; return k > 0.75 ? R[0] : k > 0.25 ? R[1] : k > -0.35 ? R[2] : null; }, [[cx - rx, cy - ry], [cx + rx, cy - ry], [cx + rx, cy + ry], [cx - rx, cy + ry]]);
  b.line(R[4], cx + rx * 0.1, cy - ry * 0.5, cx + rx * 0.35, cy + ry * 0.4);
  if (season === 'winter') { b.ell('#f4f6fa', cx - rx * 0.1, cy - ry * 0.75, rx * 0.65, ry * 0.3); } else if (seed % 2) { b.ell('#5f8a45', cx - rx * 0.2, cy - ry * 0.7, rx * 0.5, ry * 0.2); b.r('#86ad5a', cx - rx * 0.4, cy - ry * 0.85, rx * 0.5, 1); }
}

// ------------------------------------------------------------------ the hill
// Paints the whole map's ground on one canvas (and the banks that lie over the moving water on a second), from the
// terrain's tiles: grass from the season's own tiles, paths and shores with soft, uneven edges, crags with real rock,
// worn stairs, a round paved court. m: the map module (world/spiremap.js).
export function paintHill(t, season, m) {
  const S = 32, W = t.W * S, H = t.H * S, [c, ctx] = makeCanvas(W, H), b = brush(ctx, W, H);
  const winter = season === 'winter', fall = season === 'fall', R = ROCK[season];
  const kd = (x, y) => t.kind[Math.max(0, Math.min(t.H - 1, y))][Math.max(0, Math.min(t.W - 1, x))];
  const st = (x, y) => t.style[Math.max(0, Math.min(t.H - 1, y))][Math.max(0, Math.min(t.W - 1, x))];
  const gr = (x, y) => t.ground[Math.max(0, Math.min(t.H - 1, y))][Math.max(0, Math.min(t.W - 1, x))];
  // the season's own tiles, so the hill matches the forest round it
  const cut = (name, x, y) => { const g = tileGid(name, x, y); let ts = A.tilesets[0]; for (const s of A.tilesets) if (g >= s.firstgid) ts = s; const i = g - ts.firstgid, im = TEX.get(ts.key).getSourceImage(), n = im.width / ts.columns; return [im, (i % ts.columns) * n, Math.floor(i / ts.columns) * n, n, n]; };
  const avg = name => { const [q, qx] = makeCanvas(1, 1); qx.imageSmoothingEnabled = true; const [tc, tx] = makeCanvas(16, 16); tx.drawImage(...cut(name, 1, 1), 0, 0, 16, 16); const d = tx.getImageData(0, 0, 16, 16).data; let a = [0, 0, 0]; for (let i = 0; i < 1024; i += 4) { a[0] += d[i]; a[1] += d[i + 1]; a[2] += d[i + 2]; } return a.map(v => v / 256); };
  for (let y = 0; y < t.H; y++) for (let x = 0; x < t.W; x++) { const g = gr(x, y); ctx.drawImage(...cut('grass', x, y), x * S, y * S, S, S); }
  const [dc, dx] = makeCanvas(W, H); for (let y = 0; y < t.H; y++) for (let x = 0; x < t.W; x++) dx.drawImage(...cut('grass_dark', x, y), x * S, y * S, S, S);
  const deep = dx.getImageData(0, 0, W, H).data;
  const grass = avg('grass'), dark = mix(grass, [20, 40, 40], 0.35), light = mix(grass, winter ? [255, 255, 255] : [220, 220, 120], 0.28);
  const path = mix(avg('path'), winter ? [214, 214, 222] : [196, 164, 122], winter ? 0.35 : 0.45);

  // big soft patches in the grass, so it isn't one flat green
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
    const n = noise(x / 46, y / 34) * 0.7 + noise(x / 13 + 40, y / 11) * 0.3, dth = ((x >> 1) + (y >> 1)) & 1;
    if (n > 0.66 || (n > 0.6 && dth)) { ctx.fillStyle = `rgba(${light.map(Math.round)},0.3)`; ctx.fillRect(x, y, 2, 2); }
    else if (n < 0.33 || (n < 0.39 && dth)) { ctx.fillStyle = `rgba(${dark.map(Math.round)},0.28)`; ctx.fillRect(x, y, 2, 2); }
  }

  // coverage of a kind of tile, smoothed between tile centres
  const cover = fn => { const g = new Float32Array((t.W + 2) * (t.H + 2)); for (let y = -1; y <= t.H; y++) for (let x = -1; x <= t.W; x++) g[(y + 1) * (t.W + 2) + x + 1] = fn(x, y) ? 1 : 0; return (px, py) => { const u = px / S + 0.5, v = py / S + 0.5, xi = Math.max(0, Math.min(t.W, Math.floor(u))), yi = Math.max(0, Math.min(t.H, Math.floor(v))), fx = u - xi, fy = v - yi, i = yi * (t.W + 2) + xi, a = g[i] + (g[i + 1] - g[i]) * fx, e = g[i + t.W + 2] + (g[i + t.W + 3] - g[i + t.W + 2]) * fx; return a + (e - a) * fy; }; };
  const isPath = (x, y) => gr(x, y) === 'path' || kd(x, y) === 'stairs' || st(x, y) === 'court', isWater = (x, y) => kd(x, y) === 'water' || kd(x, y) === 'bridge';
  const isWoods = (x, y) => st(x, y) === 'woods' || !t.inside(x, y), woodsAt = cover(isWoods), pathAt = cover(isPath), waterAt = cover(isWater), lookAt = cover((x, y) => st(x, y) === 'lookout');
  const im = ctx.getImageData(0, 0, W, H), a = im.data;
  const put = (i, col) => { a[i] = col[0]; a[i + 1] = col[1]; a[i + 2] = col[2]; a[i + 3] = 255; };
  const { x: CX, y: CY, rx: CRX, ry: CRY } = m.COURT, cx = CX * D, cy = CY * D, crx = CRX * D, cry = CRY * D;
  const flag = [[190, 182, 196], [176, 168, 184], [164, 156, 174], [201, 192, 200]].map(v => winter ? mix(v, [236, 240, 248], 0.4) : v), joint = winter ? [142, 142, 164] : [112, 104, 128];
  const WC = { rim: [92, 78, 66], sand: winter ? [226, 230, 238] : [196, 176, 138], shallow: [111, 176, 214], mid: [70, 138, 192], deep: [47, 104, 160], glint: [168, 214, 238] };
  const waterMask = new Uint8Array(W * H);
  for (let ty = 0; ty < t.H; ty++) for (let tx = 0; tx < t.W; tx++) {
    let near = 0, all = 1; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (isWoods(tx + dx, ty + dy)) near = 1; else all = 0;
    if (!near) continue;
    for (let y = ty * S; y < ty * S + S; y++) for (let x = tx * S; x < tx * S + S; x++) {
      const i = (y * W + x) * 4, v = all ? 1 : woodsAt(x, y) + (noise(x / 13 + 31, y / 11) - 0.5) * 0.75 + (noise(x / 4, y / 4 + 50) - 0.5) * 0.3;
      if (v > 0.5) { a[i] = deep[i]; a[i + 1] = deep[i + 1]; a[i + 2] = deep[i + 2]; } else if (v > 0.42) put(i, mix([a[i], a[i + 1], a[i + 2]], dark, 0.55)); else if (v > 0.33 && (x + y) & 1) put(i, mix([a[i], a[i + 1], a[i + 2]], dark, 0.4));
    }
  }
  for (let ty = 0; ty < t.H; ty++) for (let tx = 0; tx < t.W; tx++) {
    let p = false, w = false, l = false, court = false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = tx + dx, Y = ty + dy; if (isPath(X, Y)) p = true; if (isWater(X, Y)) w = true; const s = st(X, Y); if (s === 'court') court = true; if (s === 'lookout') l = true; }
    if (!p && !w && !l && !court) continue;
    const woods = kd(tx, ty) === 'block';
    for (let y = ty * S; y < ty * S + S; y++) for (let x = tx * S; x < tx * S + S; x++) {
      const i = (y * W + x) * 4, n1 = noise(x / 11, y / 9), n2 = noise(x / 4 + 90, y / 4 + 17), nn = n1 * 0.7 + n2 * 0.3;
      if (p && !woods) {
        const v = pathAt(x, y) + (nn - 0.5) * 0.42;
        if (v > 0.5) {
          const h = hash2(x, y) % 61; let k = v > 0.86 ? 0.1 : v < 0.57 ? -0.2 : 0; k += (noise(x / 7 + 5, y / 5) - 0.5) * 0.16; k = Math.round(k * 14) / 14;
          put(i, h === 0 ? mix(path, [250, 244, 230], 0.45) : h === 1 ? mix(path, [70, 52, 48], 0.45) : k >= 0 ? mix(path, [250, 236, 206], k) : mix(path, [84, 58, 48], -k));
        } else if (v > 0.42 && (hash2(x, y) % 3 || v > 0.47)) put(i, mix([a[i], a[i + 1], a[i + 2]], winter ? [168, 160, 158] : [120, 104, 58], 0.38));
      }
      if (court) {
        const u = (x + 0.5 - cx) / crx, v = (y + 0.5 - cy) / cry, d = Math.sqrt(u * u + v * v) + (d => d)(0), edge = 1 + (nn - 0.5) * 0.03;
        if (d < edge) {
          const rings = 8, f = d * rings, ri = Math.floor(f), ang = (Math.atan2(v, u) / (Math.PI * 2) + 1) % 1, cnt = Math.max(6, ri * 7), s = ang * cnt + (ri & 1) * 0.5, si = Math.floor(s), fr = f - ri, fs = s - si, hz = hash2(si + ri * 97, ri * 31);
          let col = flag[hz % 4];
          const jr = fr < 0.09, js = fs < 0.05 * 8 / Math.max(2, ri);
          if (ri === 7) col = mix(flag[hz % 3], [255, 250, 240], 0.22);                             // the kerb ring
          if (ri === 5) col = hz % 2 ? [124, 104, 172] : [214, 176, 98];                             // an inlaid ring, violet and gold
          if (winter && ri === 5) col = mix(col, [236, 240, 248], 0.35);
          if (jr || js) col = joint; else { if (fr > 0.82) col = mix(col, [60, 50, 80], 0.16); if (fs > 0.9) col = mix(col, [60, 50, 80], 0.1); col = mix(col, [70, 60, 84], (n2 - 0.4) * 0.18 > 0 ? (n2 - 0.4) * 0.18 : 0); if (!winter && hz % 11 === 3 && n1 > 0.6) col = mix(col, [92, 132, 76], 0.5); }
          put(i, col);
        } else if (d < edge + 0.025) put(i, [78, 68, 82]);
      }
      if (l) {
        const v = lookAt(x, y) + (nn - 0.5) * 0.2;
        if (v > 0.5) {
          const ry = Math.floor((y + noise(x / 20, 3) * 6) / 15), ox = (hash2(ry, 5) % 22), rx = Math.floor((x + ox) / 24), fx = (x + ox) % 24, fy = (y + Math.floor(noise(x / 20, 3) * 6)) % 15, hz = hash2(rx, ry * 5);
          put(i, fx < 1 || fy < 1 ? joint : fy > 13 ? mix(flag[hz % 4], [60, 50, 80], 0.18) : !winter && hz % 9 === 2 && n1 > 0.5 ? [138, 158, 112] : flag[hz % 4]);
        } else if (v > 0.45) put(i, [96, 86, 92]);
      }
      if (w) {
        const calm = ty < 21 && !(kd(tx, ty) === 'bridge') ? 1 : 0, v = waterAt(x + calm * Math.sin(y / 41) * 4, y) + (nn - 0.5) * 0.34 + calm * (noise(x / 17 + 8, y / 15) - 0.5) * 0.34;
        if (v > 0.5) { const q = v + (noise(x / 9, y / 3) - 0.5) * 0.12; put(i, v < 0.55 ? mix(WC.shallow, [40, 70, 100], 0.4) : q < 0.68 ? WC.shallow : q < 0.9 ? WC.mid : WC.deep); if (q > 0.7 && noise(x / 8, y / 1.6) > 0.86) put(i, WC.glint); waterMask[y * W + x] = 1;
          if (winter && y >= 22 * S && y < 26 * S + noise(x / 11, 4) * 30) {                                              // the pool freezes over: clouded ice, cracks, snow blown in from the banks
            const c1 = noise(x / 30 + 3, y / 18), crack = Math.abs(noise(x / 26 + 9, y / 14 + 5) - 0.5) < 0.012 || Math.abs(noise(x / 17, y / 30 + 8) - 0.52) < 0.009;
            put(i, v < 0.6 ? [238, 243, 250] : crack ? [246, 250, 255] : c1 > 0.6 ? [198, 220, 238] : c1 > 0.42 ? [176, 206, 230] : [156, 190, 220]);
            if (!crack && noise(x / 12, y / 2) > 0.86) put(i, [222, 236, 248]);
          } }
        else if (v > 0.465) put(i, WC.rim);
        else if (v > 0.38) put(i, hash2(x >> 1, y >> 1) % 5 === 0 ? mix(WC.sand, [90, 80, 74], 0.4) : mix(WC.sand, [120, 100, 80], n2 * 0.3));
        else if (v > 0.33 && (x + y) & 1) put(i, WC.sand);
      }
    }
  }

  // crags: every face tile, its top edge fringed with turf, facets lit from the left, rubble and shade at the foot
  // cells of rock: each block has its own tone, a lit upper-left edge, a dark joint round it
  const CW = 15, CH = 11;
  const rockPx = (x, y, k0 = 0) => {
    const gy = Math.floor(y / CH), off = v => ((v & 1) * CW) / 2; let d1 = 1e9, d2 = 1e9, bx = 0, by = 0, bh = 0;
    for (let j = -1; j <= 1; j++) { const cyy = gy + j, gx = Math.floor((x + off(cyy)) / CW); for (let i = -1; i <= 1; i++) { const cxx = gx + i, h = hash2(cxx + k0 * 71, cyy), px = cxx * CW - off(cyy) + 2 + (h % 11), py = cyy * CH + 1 + ((h >> 5) % 9), ddx = (x - px) * 0.72, ddy = y - py, d = ddx * ddx + ddy * ddy; if (d < d1) { d2 = d1; d1 = d; bx = px; by = py; bh = h; } else if (d < d2) d2 = d; } }
    const e = Math.sqrt(d2) - Math.sqrt(d1), tone = 1 + ((bh >> 9) % 3) * 0.5, side = ((x - bx) * 0.7 + (y - by) * 1.1) / 7;
    if (e < 0.9) return 4; if (e < 1.9) return side > 0 ? 4 : 2;
    return Math.max(0, Math.min(3, Math.round(tone + side * 1.15 + (noise(x / 3, y / 3) - 0.5) * 0.5)));
  };
  const RK = R.map(hexToRgb), moss = [96, 128, 66];
  for (let ty = 0; ty < t.H; ty++) for (let tx = 0; tx < t.W; tx++) {
    if (kd(tx, ty) !== 'face') continue;
    const top = kd(tx, ty - 1) !== 'face', foot = kd(tx, ty + 1) !== 'face';
    let up = ty; while (kd(tx, up - 1) === 'face') up--; let dn = ty; while (kd(tx, dn + 1) === 'face') dn++;
    const h = (dn - up + 1) * S, L = kd(tx - 1, ty) !== 'face' && kd(tx - 1, ty) !== 'stairs' && kd(tx - 1, ty) !== 'water', RR = kd(tx + 1, ty) !== 'face' && kd(tx + 1, ty) !== 'stairs' && kd(tx + 1, ty) !== 'water';
    const hiL = !L ? false : t.level[ty][tx - 1] > t.level[ty][tx], hiR = !RR ? false : t.level[ty][tx + 1] > t.level[ty][tx];   // higher ground beside it: its turf hangs over the end
    for (let y = ty * S; y < ty * S + S; y++) for (let x = tx * S; x < tx * S + S; x++) {
      const i = (y * W + x) * 4, v = y - up * S, e = hiL ? x - tx * S : hiR ? (tx + 1) * S - 1 - x : 99;
      if (e < 24) { const q = 7 + noise(y / 7, tx) * 11 - (v / h) * 4; if (e < q - 3) continue; if (e < q) { put(i, e < q - 1.5 ? dark : [40, 44, 40]); continue; } }
      if (L && !hiL && x - tx * S < 3 + noise(y / 5, 9) * 6 - (v / h) * 6) continue;
      if (RR && !hiR && (tx + 1) * S - x < 3 + noise(y / 5, 29) * 6 - (v / h) * 6) continue;
      const fringe = 4 + noise(x / 5, 2) * 9;
      if (top && v < fringe - 3) continue;                                   // the turf rolls over the edge
      if (top && v < fringe) { put(i, v < fringe - 1.5 ? dark : [40, 44, 40]); continue; }
      let k = rockPx(x, y); if (v < fringe + 5) k = Math.min(4, k + 1); if (h - v < 7) k = Math.min(4, k + 1);
      let col = RK[k]; if (!winter && k < 3 && noise(x / 10 + 11, y / 8 + 4) > 0.8) col = mix(col, moss, 0.55);
      if (winter && k === 0) col = [240, 244, 250];
      put(i, col);
    }
  }
  // shade under each crag, and under the drops at its ends
  for (let ty = 0; ty < t.H - 1; ty++) for (let tx = 0; tx < t.W; tx++) {
    if (kd(tx, ty) !== 'face' || kd(tx, ty + 1) === 'face') continue;
    for (let y = 0; y < 13; y++) for (let x = tx * S; x < tx * S + S; x++) { const py = (ty + 1) * S + y; if (py >= H) break; const lim = 8 + noise(x / 9, 77) * 6; if (y > lim || (y > lim - 4 && (x + y) & 1)) continue; const i = (py * W + x) * 4; if (waterMask[py * W + x]) continue; const q = mix([a[i], a[i + 1], a[i + 2]], [26, 22, 44], y < 2 ? 0.6 : 0.36); put(i, q); }
  }
  // side drops: a rocky bank on the lower side
  const solidRock = (x, y) => kd(x, y) === 'water' || kd(x, y) === 'bridge';
  for (let ty = 0; ty < t.H; ty++) for (let tx = 1; tx < t.W; tx++) {
    const l0 = t.level[ty][tx - 1], l1 = t.level[ty][tx]; if (l0 === l1 || t.isStep(tx, ty) || t.isStep(tx - 1, ty) || solidRock(tx, ty) || solidRock(tx - 1, ty)) continue;
    const k0 = kd(tx - 1, ty), k1 = kd(tx, ty), s0 = st(tx - 1, ty), s1 = st(tx, ty);
    if ((s0 === 'woods' && s1 === 'woods') || s0 === 'rocks' || s1 === 'rocks' || (k0 === 'face' && k1 === 'face')) continue;
    const lowRight = l1 < l0, X = tx * S;
    if ((lowRight ? k1 : k0) === 'face') continue;                           // the crag itself closes it
    for (let y = ty * S; y < ty * S + S; y++) {
      const wd = 10 + noise(y / 7, tx * 3) * 8;
      for (let q = -3; q < wd + 8; q++) {
        const x = lowRight ? X + q : X - 1 - q, i = (y * W + x) * 4; if (x < 0 || x >= W) continue;
        if (q < 0) put(i, mix(light, [255, 255, 240], 0.15)); else if (q < 2) put(i, dark);
        else if (q < wd) { let k = rockPx(x, y, 3); k = Math.min(4, k + (lowRight ? 1 : 0) + (q > wd - 3 ? 1 : 0)); put(i, RK[k]); }
        else if (lowRight || q < wd + 3) { if (q > wd + 5 && y & 1) continue; put(i, mix([a[i], a[i + 1], a[i + 2]], [26, 22, 44], 0.32)); }
      }
    }
  }
  ctx.putImageData(im, 0, 0);

  // stairs: old steps, their middles worn pale, kerb blocks down both sides
  for (let ty = 0; ty < t.H; ty++) for (let tx = 0; tx < t.W; tx++) {
    if (!t.isStep(tx, ty)) continue;
    const X = tx * S, Y = ty * S;
    for (let i = 0; i < 4; i++) {
      const y = Y + i * 8;
      b.r(R[1], X, y, S, 5); b.r(R[0], X, y, S, 1); b.r(R[3], X, y + 5, S, 2); b.r(R[4], X, y + 7, S, 1);
      const j = hash2(tx, ty * 9 + i) % 22; b.r(R[3], X + 4 + j, y + 1, 1, 6);
      for (let q = 0; q < 5; q++) { const h = hash2(tx * 5 + q, y); b.r(h % 2 ? R[2] : R[0], X + h % 30, y + 1 + (h >> 5) % 4, 2, 1); }
      if (winter) b.r('#f4f6fa', X + 1, y, S - 2, 2);
      if (!winter && hash2(tx * 3, y) % 5 === 0) { b.r('#5f8a45', X + 6 + j / 2, y + 4, 5, 2); b.r('#86ad5a', X + 7 + j / 2, y + 3, 2, 2); }
    }
    for (const dx of [-1, 1]) {
      if (t.isStep(tx + dx, ty)) continue;
      const x = dx < 0 ? X - 2 : X + S - 6;
      for (let i = 0; i < 2; i++) { const y = Y + i * 16 - 3; b.r(INK, x - 1, y - 1, 10, 18); b.r(R[2], x, y, 8, 16); b.r(R[0], x, y, 8, 3); b.r(R[1], x, y + 3, 8, 3); b.r(R[3], x + 6, y + 4, 2, 12); b.r(R[4], x, y + 14, 8, 2); if (winter) b.r('#f4f6fa', x, y, 8, 2); }
      b.r('rgba(26,22,44,0.35)', x, Y + S - 2, 9, 4);
    }
  }

  // the rocks between the summit and the garden, and the falls' shoulders
  const rocks = []; for (let ty = 0; ty < t.H; ty++) for (let tx = 0; tx < t.W; tx++) if (st(tx, ty) === 'rocks') rocks.push([tx, ty]);
  for (const [tx, ty] of rocks) {
    const h = hash2(tx, ty), x = tx * S + 16 + (h % 13) - 6, y = ty * S + 20 + ((h >> 4) % 9) - 4;
    b.ell('rgba(26,22,44,0.4)', x + 5, y + 9, 21, 10);
    if (h % 5 === 0) shrub(b, x, y, 17, season, h); else { boulder(b, x, y, 16 + (h >> 6) % 6, 14 + (h >> 9) % 5, season, h); boulder(b, x + (h % 2 ? 13 : -13), y + 8, 7 + h % 3, 6, season, h + 1); }
    if (h % 3 === 1) shrub(b, x + 9, y + 12, 9, season, h + 3);
  }
  // stones in the stream and along it
  for (let y = 20; y < 21 * S; y += 34) for (const sd of [-1, 1]) {
    const h = hash2(y, sd + 5); if (h % 5 > 2 || Math.abs(y - 19.5 * S) < 40 || m.FALLS.some(f => y > f.y * S - 14 && y < (f.y + f.rows) * S + 12)) continue;
    const wet = t.kind[Math.floor(y / S)].map((k, c) => (k === 'water' && c < 10 ? c : -1)).filter(c => c >= 0); if (!wet.length) continue;   // the stream bends
    const x = (wet[0] + wet[wet.length - 1] + 1) / 2 * S + sd * ((wet[wet.length - 1] - wet[0] + 1) / 2 * S - 8 + h % 8), rx = 6 + (h >> 4) % 5, ry = 5 + (h >> 7) % 3;
    boulder(b, x, y, rx, ry, season, h);
    for (let yy = -ry - 1; yy <= ry + 1; yy++) for (let xx = -rx - 1; xx <= rx + 1; xx++) if ((xx / (rx + 1)) ** 2 + (yy / (ry + 1)) ** 2 <= 1) waterMask[(y + yy) * W + Math.round(x) + xx] = 0;
  }
  // undergrowth in the woods
  for (let ty = 0; ty < t.H; ty++) for (let tx = 0; tx < t.W; tx++) {
    if (st(tx, ty) !== 'woods') continue;
    for (let i = 0; i < 2; i++) { const h = hash2(tx * 3 + i, ty * 5 + i); shrub(b, tx * S + 4 + h % 24, ty * S + 8 + (h >> 5) % 20, 6 + (h >> 9) % 5, season, h, true); }
  }
  dressing(b, t, season, { grass, dark, light, waterMask, W, H, S, kd, st, gr, isPath, m });

  // the banks that lie over the moving water
  const x0 = 2 * S, x1 = 13 * S, [bc, bx] = makeCanvas(x1 - x0, H), src = ctx.getImageData(x0, 0, x1 - x0, H), sd = src.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < x1 - x0; x++) if (waterMask[y * W + x + x0] && !src._k) sd[(y * (x1 - x0) + x) * 4 + 3] = 0;
  bx.putImageData(src, 0, 0);
  return { ground: c, banks: bc, bankX: x0 / D };
}
let TEX = null;
export const useTextures = (T) => { TEX = T; };

// a low round shrub
export function shrub(b, x, y, r, season, seed = 1, deep = false) {
  const C = season === 'winter' ? ['#5d7370', '#8b9aa0', '#eef2f8'] : season === 'fall' && seed % 3 === 0 ? ['#7a3f2a', '#b2663a', '#dc9a4e'] : deep ? ['#1f3d33', '#2d5e3e', '#3f8443'] : ['#2d5e3e', '#3f8443', '#6aa84f'];
  b.ell('#17302c', x, y + 1, r + 1, r * 0.72 + 1); b.ell(C[0], x, y, r, r * 0.72); b.ell(C[1], x - r * 0.15, y - r * 0.15, r * 0.78, r * 0.52);
  for (let i = 0; i < r; i++) { const h = hash2(i * 7 + seed, i + seed), u = ((h % 100) / 50 - 1) * 0.7, v = (((h >> 7) % 100) / 50 - 1) * 0.5; b.r(u + v < 0.2 ? C[2] : C[0], x + u * r, y + v * r * 0.72 - 1, 2, 1); }
}
const BLOOM = { spring: ['#f2aebe', '#fbf7ef', '#f5c85a', '#8c5aa0'], summer: ['#dc6b4e', '#f5c85a', '#fbf7ef', '#8c5aa0', '#6db1dc'], fall: ['#e89a3c', '#b2463f', '#c4a35a'], winter: [] };
export function flower(b, x, y, season, seed) {
  const cols = BLOOM[season], h = hash2(seed, x + y * 3), t = 4 + h % 5;
  if (!cols.length) { b.r('#a08a68', x, y - t, 1, t); b.r('#c4ae88', x - 1, y - t, 3, 1); return; }
  const c = cols[(seed + h % 2) % cols.length];
  b.r('#2d5e3e', x, y - t, 1, t); b.r('#6aa84f', x + 1, y - t / 2, 1, 1);
  b.r(c, x - 1, y - t - 1, 3, 1); b.r(c, x, y - t - 2, 1, 3); b.r(shade(c, 0.45), x, y - t - 1, 1, 1); if (h % 3 === 0) { b.r(c, x - 2, y - t - 1, 5, 1); b.r(c, x, y - t - 3, 1, 5); }
}
function dressing(b, t, season, { grass, dark, light, waterMask, W, S, kd, st, gr, m }) {
  const winter = season === 'winter', css = v => `rgb(${v.map(Math.round)})`, G = [css(dark), css(mix(grass, [30, 60, 40], 0.18)), css(light)];
  for (let ty = 0; ty < t.H; ty++) for (let tx = 0; tx < t.W; tx++) {
    const g = gr(tx, ty), k = kd(tx, ty), X = tx * S, Y = ty * S;
    if (k !== 'walk' || !g.startsWith('grass')) continue;
    // tufts
    for (let i = 0; i < 4; i++) {
      const h = hash2(tx * 11 + i, ty * 17 - i); if (h % 5 > 2) continue;
      const x = X + 2 + (h >> 4) % 26, y = Y + 8 + (h >> 9) % 22; if (waterMask[y * W + x]) continue;
      b.r(G[0], x, y - 4, 1, 5); b.r(G[1], x + 1, y - 6, 1, 7); b.r(G[2], x + 2, y - 5, 1, 3); b.r(G[0], x + 3, y - 3, 1, 4);
    }
    // wildflowers grow in drifts
    const drift = g === 'grass_flowers' ? 15 : noise(tx / 2.2 + 3, ty / 2.2) > 0.7 ? 7 : 0, kind = hash2(tx >> 1, ty >> 1) % 5;
    for (let i = 0; i < drift; i++) { const h = hash2(tx * 5 + i * 3, ty * 7 + i), x = X + h % 31, y = Y + 9 + (h >> 6) % 22; if (!waterMask[y * W + x]) flower(b, x, y, season, i % 4 === 3 ? kind + 1 : kind); }
    if (season === 'fall') for (let i = 0; i < 3; i++) { const h = hash2(tx * 9 + i, ty * 3 + i); if (h % 3 === 0) { b.r(['#e89a3c', '#c06a2b', '#b2463f', '#f5c85a'][(h >> 3) % 4], X + (h >> 5) % 30, Y + (h >> 10) % 30, 2, 1); } }
    // (paths are done below)
    // loose stones by the path
    if (hash2(tx, ty * 3) % 7 === 0) { const h = hash2(ty, tx); const x = X + 6 + h % 18, y = Y + 8 + (h >> 5) % 16; b.r(INK, x - 1, y - 1, 7, 5); b.r(ROCK[season][2], x, y, 5, 3); b.r(ROCK[season][0], x, y, 3, 1); }
    // ferns against the foot of a crag
    if (kd(tx, ty - 1) === 'face' && hash2(tx * 3, ty) % 3) { const h = hash2(tx, ty * 7), x = X + 6 + h % 20, y = Y + 4 + (h >> 6) % 5; shrub(b, x, y, 6 + h % 4, season, h); }
  }
  // flat stones trodden into the path, most of them near the stairs
  for (let ty = 0; ty < t.H; ty++) for (let tx = 0; tx < t.W; tx++) {
    if (gr(tx, ty) !== 'path' || kd(tx, ty) !== 'walk') continue;
    const by = t.isStep(tx, ty - 1) || t.isStep(tx, ty + 1);
    for (let i = 0; i < 3; i++) { const h = hash2(tx * 7 + i, ty * 11 + i); if (!by && h % 4) continue; const x = tx * S + 6 + (h >> 3) % 20, y = ty * S + 5 + (h >> 8) % 22, w = 9 + (h >> 13) % 6, q = 6 + (h >> 16) % 3; b.ell(ROCK[season][3], x, y + 1, w / 2 + 1, q / 2 + 1); b.ell(ROCK[season][1], x, y, w / 2, q / 2); b.r(ROCK[season][0], x - w / 3, y - q / 2 + 1, w / 2, 1); }
  }
  // reeds and stones round the pool
  for (let ty = 21; ty < 27; ty++) for (let tx = 3; tx < 13; tx++) for (let i = 0; i < 5; i++) {
    const h = hash2(tx * 13 + i, ty * 19 + i * 5), x = tx * S + h % S, y = ty * S + (h >> 5) % S, w = waterMask[y * W + x], near = waterMask[y * W + x + 6] !== w || waterMask[y * W + x - 6] !== w || waterMask[Math.min(t.H * S - 1, y + 5) * W + x] !== w;
    if (!near || kd(tx, ty) === 'face') continue;
    if (i < 2) boulder(b, x, y, 4 + h % 3, 3 + h % 2, season, h);
    else if (!winter) { const n = 7 + h % 8; b.r('#2d5e3e', x, y - n, 1, n); b.r('#6aa84f', x + 2, y - n + 3, 1, n - 2); b.r('#3f8443', x - 2, y - n + 5, 1, n - 5); if (h % 3 === 0) b.r('#5c3830', x, y - n - 3, 1, 4); } else { b.r('#b39a70', x, y - 9, 1, 9); b.r('#c9b48c', x + 2, y - 6, 1, 6); }
  }
}
