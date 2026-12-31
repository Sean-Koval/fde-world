// Seamless lookup noise for the ground painter. Pure: runs in the browser and in node.
import { hash2 } from '../util.js';

export const N = 256;            // every pattern and noise tile is 256 x 256 art pixels (8 x 8 tiles) and wraps
const M = N - 1;
export const rnd = (a, b, s = 0) => (hash2(a * 7 + s * 1013 + 17, b * 13 + s * 7919 + 5) >>> 8) / 16777216;

// smooth value noise with `cells` cells across the tile, 0..255
function layer(cells, seed) {
  const out = new Float32Array(N * N), k = N / cells, v = new Float32Array(cells * cells);
  for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) v[y * cells + x] = rnd(x, y, seed);
  const s = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < N; y++) {
    const gy = Math.floor(y / k), fy = s((y - gy * k) / k), y1 = (gy + 1) % cells;
    for (let x = 0; x < N; x++) {
      const gx = Math.floor(x / k), fx = s((x - gx * k) / k), x1 = (gx + 1) % cells;
      const a = v[gy * cells + gx], b = v[gy * cells + x1], c = v[y1 * cells + gx], d = v[y1 * cells + x1];
      out[y * N + x] = (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
    }
  }
  return out;
}
export function fbm(cells, octaves, seed) {
  const sum = new Float32Array(N * N); let amp = 1, tot = 0;
  for (let o = 0; o < octaves; o++) { const l = layer(cells << o, seed + o * 31); for (let i = 0; i < sum.length; i++) sum[i] += l[i] * amp; tot += amp; amp *= 0.5; }
  const out = new Uint8Array(N * N); let lo = 1e9, hi = -1e9;
  for (const x of sum) { if (x < lo) lo = x; if (x > hi) hi = x; }
  for (let i = 0; i < out.length; i++) out[i] = Math.round(((sum[i] - lo) / (hi - lo)) * 255);
  void tot;
  return out;
}
let cache = null;
export function noises() {
  if (cache) return cache;
  // big: drifts of tone over a street; mid: patches; fine: ragged edges, 3 to 6 px clumps
  cache = { big: fbm(4, 3, 3), mid: fbm(16, 2, 71), fine: fbm(64, 1, 19), wob: fbm(32, 2, 43) };
  return cache;
}
export const at = (a, x, y) => a[((y & M) << 8) | (x & M)];
