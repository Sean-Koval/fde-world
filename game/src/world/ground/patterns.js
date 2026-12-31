// Paving, gravel, grass and plank patterns, each a seamless 256 x 256 tile (8 x 8 game tiles) of two layers:
//   det: tone steps from the material's middle tone (negative darker). JOINT marks the gap between stones.
//   sid: which stone (or tuft) the pixel belongs to, so the painter can tint whole stones and never repeat the tile.
// Pure: no canvas, so tools/ground-preview.mjs can draw a whole map in node.
import { N, rnd } from './noise.js';

export const JOINT = -9;
const make = () => ({ det: new Int8Array(N * N), sid: new Uint16Array(N * N) });
const put = (p, x, y, d, s) => { const i = (((y % N) + N) % N) * N + (((x % N) + N) % N); p.det[i] = d; if (s != null) p.sid[i] = s; };
const add = (p, x, y, d) => { const i = (((y % N) + N) % N) * N + (((x % N) + N) % N); if (p.det[i] !== JOINT) p.det[i] += d; };

// One dressed stone: a dark joint on its top and left, a lit edge inside it, a shaded foot. round: clipped corners.
function stone(p, x, y, w, h, id, { hi = 1, lo = -1, round = 1, joint = 1, wear = 0.35 } = {}) {
  for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) {
    let d = 0;
    if (a < joint || b < joint) d = JOINT;
    else {
      const l = a - joint, t = b - joint, r = w - 1 - a, u = h - 1 - b;
      if (round && ((l < round && t < round) || (r < round && t < round) || (l < round && u < round) || (r < round && u < round))) d = JOINT;
      else if (t === 0 || l === 0) d = hi; else if (u === 0 || r === 0) d = lo;
    }
    put(p, x + a, y + b, d, id);
  }
  // a chipped edge or a worn patch on some of them, in small clusters
  if (rnd(id, 5) < wear && w > 9 && h > 6) {
    const cx = x + joint + 2 + Math.floor(rnd(id, 6) * (w - 8)), cy = y + joint + 2 + Math.floor(rnd(id, 7) * (h - 6)), s = rnd(id, 8) < 0.6 ? -1 : 1;
    for (const [a, b] of [[0, 0], [1, 0], [2, 0], [1, 1], [2, 1], [3, 1]]) if (cx + a < x + w - 1 && cy + b < y + h - 1) add(p, cx + a, cy + b, s);
  }
}
// Courses of dressed stone with random lengths; heights: the course heights in turn (their sum must divide 256).
export function ashlar(heights, minW, maxW, seed, opt) {
  const p = make(); let id = 1, y = 0, k = 0;
  while (y < N) {
    const h = heights[k++ % heights.length], cuts = []; let x = 0;
    while (N - x > maxW) { let w = minW + Math.round((rnd(id, y, seed) * (maxW - minW)) / 2) * 2; if (N - x - w < minW) w = Math.floor((N - x) / 4) * 2; cuts.push([x, w]); x += w; id++; }
    cuts.push([x, N - x]); id++;
    const off = Math.floor(rnd(k, 3, seed) * 32);
    cuts.forEach(([cx, w], i) => stone(p, cx + off, y, w, h, (id * 7 + i * 13 + k * 101) & 1023, opt));
    y += h;
  }
  return p;
}
// Brick in a herringbone at right angles: 8 x 16 bricks
export function herringbone(u, seed, opt = {}) {
  const p = make(), n = N / u;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const m = (((i - j) % 4) + 4) % 4, id = (i * 37 + j * 91 + seed) & 1023;
    if (m === 0) stone(p, i * u, j * u, 2 * u, u, id, { round: 0, wear: 0.12, ...opt });
    else if (m === 3) stone(p, i * u, j * u, u, 2 * u, id, { round: 0, wear: 0.12, ...opt });
  }
  return p;
}
export function basket(u, seed, opt = {}) {
  const p = make(), n = N / (2 * u);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) {
    const id = (i * 53 + j * 97 + k * 11 + seed) & 1023;
    if ((i + j) & 1) stone(p, i * 2 * u, j * 2 * u + k * u, 2 * u, u, id, { round: 0, wear: 0.15, ...opt });
    else stone(p, i * 2 * u + k * u, j * 2 * u, u, 2 * u, id, { round: 0, wear: 0.15, ...opt });
  }
  return p;
}
// Setts: small, uneven, rounded stones in wavering courses
export function setts(w, h, seed, wave = 1) {
  const p = make(); p.det.fill(JOINT);
  for (let r = 0; r < N / h; r++) for (let c = 0; c < N / w; c++) {
    const id = (r * 67 + c * 29 + seed) & 1023, sw = w - 1 - (rnd(c, r, seed) < 0.3 ? 1 : 0), x0 = c * w + (r % 2 ? w >> 1 : 0);
    const y0 = r * h + Math.round(Math.sin(((c + (r % 2) / 2) / (N / w)) * Math.PI * 8) * wave);
    for (let b = 0; b < h - 1; b++) for (let a = 0; a < sw; a++) {
      const corner = (a === 0 || a === sw - 1) && (b === 0 || b === h - 2); if (corner) continue;
      put(p, x0 + a, y0 + b, b === 0 ? 1 : a === 0 && b < h - 3 ? 1 : b === h - 2 || a === sw - 1 ? -1 : 0, id);
    }
  }
  return p;
}
// Large square slabs set in a border: checker of two sizes
export function checker(s, seed, opt = {}) {
  const p = make(), n = N / s;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const id = ((i * 41 + j * 83 + seed) & 511) * 2 + ((i + j) & 1);
    stone(p, i * s, j * s, s, s, id, { round: 1, ...opt });
    if ((i + j) & 1) { const c = s >> 1; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (Math.abs(a) + Math.abs(b) <= 3) put(p, i * s + c + a, j * s + c + b, Math.abs(a) + Math.abs(b) === 3 ? -1 : a + b < 0 ? 2 : 1, id); }
  }
  return p;
}
// Pointy hexagon pavers, 16 wide
export function hexes(seed) {
  const p = make(), w = 16, rh = 16;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const r = Math.floor(y / rh), yy = y - r * rh, off = r % 2 ? w / 2 : 0; let c = Math.floor((x - off) / w), xx = x - off - c * w, rr = r;
    const slope = Math.abs(xx - w / 2) / 2;                       // the cap of the row below reaches up here
    if (yy > rh - 5 + (w / 4 - slope) - 0.01 && yy > 11) { const q = yy - 11; if (q > slope) { rr = r + 1; const o2 = rr % 2 ? w / 2 : 0; c = Math.floor((x - o2) / w); xx = x - o2 - c * w; } }
    p.sid[y * N + x] = ((((c % 16) + 16) % 16) * 31 + (rr % 16) * 57 + seed) & 1023;
  }
  // joints where the id changes, a lit edge below and right of them
  const id = p.sid, g = (x, y) => id[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const me = g(x, y);
    if (g(x - 1, y) !== me || g(x, y - 1) !== me) p.det[y * N + x] = JOINT;
    else if (g(x - 2, y) !== me || g(x, y - 2) !== me) p.det[y * N + x] = 1;
    else if (g(x + 1, y) !== me || g(x, y + 1) !== me) p.det[y * N + x] = -1;
  }
  return p;
}
// Deck planks: boards across the walk, staggered ends, nail heads, a gap you can see the dark through
export function planks(vertical, seed) {
  const p = make(), bw = 8;
  for (let r = 0; r < N / bw; r++) {
    const off = Math.floor(rnd(r, 1, seed) * 8) * 16;
    for (let s = 0; s < 4; s++) for (let t = 0; t < 64; t++) for (let b = 0; b < bw; b++) {
      const id = (r * 19 + s * 211 + seed) & 1023, L = off + s * 64 + t; let d = 0;
      if (b === 0) d = JOINT; else if (t === 0) d = JOINT; else if (b === 1) d = 1; else if (b === bw - 1) d = -1;
      if ((t === 3 || t === 61) && (b === 3 || b === 5)) d = -3;                          // nails
      else if (b > 1 && b < bw - 1) { const g = rnd((t >> 3) + s * 9, b + r * 11, seed + 2); if (g < 0.16) d = -1; else if (g > 0.93) d = 1; } // grain, in streaks
      if (vertical) put(p, r * bw + b, L, d, id); else put(p, L, r * bw + b, d, id);
    }
  }
  return p;
}
// Packed gravel: stones of 2 to 4 px pressed into sand
export function gravel(seed) {
  const p = make();
  for (let k = 0; k < 1500; k++) {
    const x = Math.floor(rnd(k, 1, seed) * N), y = Math.floor(rnd(k, 2, seed) * N), t = rnd(k, 3, seed), id = 1 + (k % 1000);
    if (t < 0.5) { put(p, x, y, 1, id); put(p, x + 1, y, 1, id); put(p, x, y + 1, -1, id); put(p, x + 1, y + 1, -1, id); }
    else if (t < 0.8) { put(p, x, y, -1, id); put(p, x + 1, y, -1, id); }
    else { for (const [a, b, d] of [[0, 0, 1], [1, 0, 2], [2, 0, 1], [-1, 1, 1], [0, 1, 1], [1, 1, 1], [2, 1, 0], [3, 1, -1], [0, 2, -1], [1, 2, -2], [2, 2, -2]]) put(p, x + a, y + b, d, id); }
  }
  return p;
}
// Lawn: blades in small tufts, dark at the root and light at the tip, thicker in some places than others
export function lawn(seed, count = 620, long = false) {
  const p = make();
  const TUFT = [
    [[0, 2, -1], [1, 1, -1], [2, 2, -1], [1, 0, 1]], [[0, 1, -1], [1, 2, -1], [2, 0, 1], [2, 1, -1], [3, 2, -1]],
    [[0, 0, 1], [0, 1, 0], [1, 2, -1], [2, 1, -1], [3, 0, 1], [3, 1, 0]], [[0, 1, 1], [1, 1, 1], [1, 2, -1]], [[0, 2, -1], [1, 2, -1], [2, 1, 1]],
  ];
  const TALL = [
    [[0, 5, -1], [0, 4, -1], [1, 3, 0], [1, 2, 1], [2, 1, 1], [3, 5, -1], [3, 4, 0], [4, 3, 1], [4, 2, 1], [2, 5, -2]],
    [[1, 5, -2], [1, 4, -1], [0, 3, 0], [0, 2, 1], [2, 4, 0], [3, 3, 1], [3, 2, 1], [3, 1, 2], [2, 5, -1]],
  ];
  for (let k = 0; k < count; k++) {
    const x = Math.floor(rnd(k, 1, seed) * N), y = Math.floor(rnd(k, 2, seed) * N), set = long && rnd(k, 4, seed) < 0.6 ? TALL : TUFT, t = set[Math.floor(rnd(k, 3, seed) * set.length)];
    for (const [a, b, d] of t) put(p, x + a, y + b, d, 1 + (k & 1023));
  }
  return p;
}
// The floor of the woods: leaf mould, twigs, moss
export function duff(seed) {
  const p = make();
  for (let k = 0; k < 900; k++) {
    const x = Math.floor(rnd(k, 1, seed) * N), y = Math.floor(rnd(k, 2, seed) * N), t = rnd(k, 3, seed);
    if (t < 0.45) { for (const [a, b, d] of [[0, 1, -1], [1, 0, 1], [2, 0, 1], [1, 1, -1], [3, 1, -1]]) put(p, x + a, y + b, d, k & 1023); }
    else if (t < 0.7) for (let a = 0; a < 4; a++) put(p, x + a, y + (a >> 1), -2, k & 1023);
    else { put(p, x, y, 2, k & 1023); put(p, x + 1, y, 1, k & 1023); put(p, x, y + 1, -1, k & 1023); }
  }
  return p;
}
