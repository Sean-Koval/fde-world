// Floors and wallpaper for the interiors: colour functions of a pixel's place, so any room shape can be filled.
import { P, mix, hash2, MAT, matOf } from './kit.js';

const cache = new Map();
const ramp = (a, b, n) => { const k = a + b + n; let v = cache.get(k); if (!v) { v = Array.from({ length: n }, (_, i) => mix(a, b, i / Math.max(1, n - 1))); cache.set(k, v); } return v; };

// Planks: rows 10 px deep, each board its own tone, seams, a lit top edge, short grain.
function planks(m0, o = {}) {
  const m = matOf(m0), H = o.h || 10, W = o.w || 74, tones = ramp(mix(m.b, m.l, 0.35), mix(m.l, m.h, 0.25), 6), seam = mix(m.b, m.s, 0.7), lite = mix(m.l, m.h, 0.55), gr = mix(m.l, m.b, 0.6);
  return (x, y) => {
    const row = Math.floor(y / H), ly = y - row * H, off = (hash2(row, 71) % W), k = Math.floor((x + off) / W), lx = x + off - k * W;
    if (ly === H - 1) return seam; if (lx === 0) return seam;
    const h = hash2(k, row), t = tones[h % 6];
    if (ly === 0 || lx === 1) return mix(t, lite, 0.5);
    if (hash2((x + off) >> 3, y * 3 + k) % 13 === 0) return mix(t, gr, 0.5);
    if ((lx === 4 || lx === W - 4) && ly === 4) return seam;
    return t;
  };
}
// Herringbone parquet for the grand rooms.
function herring(m0) {
  const m = matOf(m0), a = mix(m.b, m.l, 0.5), b = mix(m.b, m.l, 0.15), s = mix(m.s, m.b, 0.35), h = mix(m.l, m.h, 0.3), L = 24, W = 8;
  return (x, y) => {
    const u = ((x % (2 * L)) + 2 * L) % (2 * L), v = ((y % (2 * L)) + 2 * L) % (2 * L);
    const p = u + v, q = u - v + 2 * L, cell = Math.floor(p / W), cq = Math.floor(q / W), flip = (Math.floor(p / L) + Math.floor(q / L)) & 1;
    const e = flip ? p % W : q % W, f = flip ? q % L : p % L;
    if (e === 0 || f === 0) return s; const t = hash2(flip ? cell : cq, Math.floor((flip ? q : p) / L)) % 5;
    return e === 1 ? h : t < 2 ? a : t < 4 ? mix(a, b, 0.5) : b;
  };
}
// Carpet tiles: quarter-turned nap, a fine fleck.
function carpet(m0, o = {}) {
  const m = matOf(m0), base = o.deep ? m.s : m.b, a = mix(base, m.l, 0.12), b = mix(base, m.s, 0.18), f1 = mix(base, m.h, 0.3), f2 = mix(base, m.d, 0.35), edge = mix(base, m.d, 0.3), S = o.size || 32;
  return (x, y) => {
    const tx = Math.floor(x / S), ty = Math.floor(y / S), odd = (tx + ty) & 1, lx = x - tx * S, ly = y - ty * S;
    if (!o.plain && (lx === 0 || ly === 0)) return edge;
    const h = hash2(x, y) % 29; if (h === 0) return f1; if (h === 1) return f2;
    if (o.stripe && ((lx >> 2) % 4) === 0) return mix(a, m.h, 0.25);
    return ((odd ? x : y) & 1) ? a : b;
  };
}
function terrazzo(m0, chips) {
  const m = matOf(m0), base = mix(m.l, m.h, 0.4), cols = chips || [P.c1, P.r3, P.t2, P.s3, P.w4], jd = mix(m.b, m.l, 0.4);
  return (x, y) => {
    if (x % 96 === 0 || y % 96 === 0) return jd; if (x % 96 === 1 || y % 96 === 1) return m.h;
    const cx = Math.floor(x / 7), cy = Math.floor(y / 6), h = hash2(cx, cy);
    if (h % 3) { const px = cx * 7 + (h >> 4) % 5, py = cy * 6 + (h >> 7) % 4, w = 1 + (h >> 9) % 3, q = 1 + (h >> 11) % 2; if (x >= px && x < px + w && y >= py && y < py + q) return mix(cols[(h >>> 13) % cols.length], base, 0.35); }
    return hash2(x, y) % 37 === 0 ? mix(base, m.b, 0.4) : base;
  };
}
function tiles(m0, o = {}) {
  const m = matOf(m0), S = o.size || 32, alt = o.alt ? matOf(o.alt) : null, gr = o.grout || mix(m.b, m.s, 0.35);
  return (x, y) => {
    const tx = Math.floor(x / S), ty = Math.floor(y / S), lx = x - tx * S, ly = y - ty * S; if (!lx || !ly) return gr;
    const q = alt && ((tx + ty) & 1) ? alt : m, h = hash2(tx, ty) % 4, t = mix(q.l, q.b, h * 0.06);
    if (lx === 1 || ly === 1) return mix(t, q.h, 0.55); if (lx === S - 1 || ly === S - 1) return mix(t, q.b, 0.5);
    if (o.gloss && ((lx - ly + S) % S) > S - 7 && lx > 4 && ly > 4) return mix(t, q.h, 0.3);
    return o.speck && hash2(x, y) % 23 === 0 ? mix(t, q.b, 0.6) : t;
  };
}
function marble(m0) {
  const m = matOf(m0), S = 64;
  return (x, y) => {
    const tx = Math.floor(x / S), ty = Math.floor(y / S), lx = x - tx * S, ly = y - ty * S; if (!lx || !ly) return m.b;
    const h = hash2(tx, ty), t = mix(m.l, m.h, 0.35 + (h % 3) * 0.12);
    const v = Math.sin((lx + (h % 40)) * 0.09 + Math.sin((ly + (h >> 5) % 50) * 0.11) * 2.2 + ly * 0.05);
    if (lx === 1 || ly === 1) return m.h;
    return v > 0.975 ? mix(t, m.b, 0.55) : v > 0.93 ? mix(t, m.b, 0.25) : t;
  };
}
function concrete(m0, o = {}) {
  const m = matOf(m0), a = mix(m.b, m.l, 0.35), b = mix(m.b, m.l, 0.6), J = o.joint || 128, line = o.line && matOf(o.line);
  return (x, y) => {
    if (x % J === 0 || y % J === 0) return m.s; if (x % J === 1 || y % J === 1) return mix(b, m.h, 0.4);
    const n = hash2(x >> 3, y >> 3) % 7, k = hash2(x, y) % 41; if (k === 0) return mix(a, m.s, 0.5); if (k === 1) return m.l;
    return n < 2 ? mix(a, b, 0.75) : n < 4 ? mix(a, b, 0.4) : mix(a, b, 0.55);
  };
}
function studs(m0) {
  const m = matOf(m0), a = m.b, b = mix(m.b, m.l, 0.5), s = mix(m.b, m.s, 0.6);
  return (x, y) => { const lx = x & 7, ly = y & 7; if (lx > 1 && lx < 5 && ly > 1 && ly < 5) return lx === 2 || ly === 2 ? b : a; if (ly === 5 && lx > 1 && lx < 6) return s; return mix(a, m.s, 0.2); };
}
function flags(m0) {
  const m = matOf(m0);
  return (x, y) => {
    const row = Math.floor(y / 26), ly = y - row * 26, off = hash2(row, 5) % 40, W = 38 + hash2(row, 9) % 14, k = Math.floor((x + off) / W), lx = x + off - k * W;
    if (ly < 2 || lx < 2) return m.s; const h = hash2(k, row) % 5, t = mix(m.b, m.l, 0.2 + h * 0.13);
    return ly === 2 || lx === 2 ? mix(t, m.h, 0.45) : hash2(x, y) % 19 === 0 ? mix(t, m.s, 0.3) : t;
  };
}
export const FLOORS = {
  oak: planks('honey'), oakdark: planks('oak'), walnut: planks('walnut', { w: 90 }), ash: planks('ash', { w: 84 }), whitewood: planks('cream', { w: 84 }),
  herring: herring('oak'), herringdark: herring('walnut'),
  carpet_blue: carpet('navy'), carpet_teal: carpet('teal'), carpet_grey: carpet('iron'), carpet_green: carpet('green'), carpet_red: carpet('red', { deep: true, plain: true }), carpet_plum: carpet('plum', { deep: true }), carpet_sand: carpet('ash'),
  carpet_navy: carpet('navy', { deep: true, stripe: true }), carpet_steel: carpet('steel'),
  terrazzo: terrazzo('cream'), terrazzo_cool: terrazzo('white', [P.u3, P.t2, P.s2, P.s3, P.k0]), terrazzo_warm: terrazzo('ash', [P.r2, P.w3, P.c4, P.g2, P.y1]),
  tile_white: tiles('white', { speck: true }), tile_mint: tiles('mint', { gloss: true }), tile_cream: tiles('cream', { speck: true }), tile_check: tiles('white', { alt: 'sky', size: 24 }), tile_diner: tiles('cream', { alt: 'coral', size: 24 }), tile_slate: tiles('iron', { size: 32, gloss: true }), tile_terracotta: tiles('coral', { size: 24, speck: true }),
  marble: marble('white'), marble_cream: marble('cream'), concrete: concrete('steel'), concrete_warm: concrete('ash'), concrete_dark: concrete('iron'), rubber: studs('iron'), rubber_blue: studs('navy'), flagstone: flags('steel'),
  plate: (() => { const m = MAT.steel; return (x, y) => { const lx = x % 12, ly = y % 12; if (x % 96 === 0 || y % 96 === 0) return m.d; const odd = ((Math.floor(x / 12) + Math.floor(y / 12)) & 1); const on = odd ? Math.abs(lx - ly) < 2 && lx > 2 && lx < 10 : Math.abs(lx + ly - 11) < 2 && lx > 2 && lx < 10; return on ? m.h : mix(m.b, m.s, 0.3); }; })(),
};
export const floorFn = n => FLOORS[n] || FLOORS.oak;

// ---- wall faces. y runs 0 (under the cap) to 63 (the floor). Each style: paint above, a rail, panelling, a skirting.
export const WALLS = {
  plaster: { up: 'cream', low: 'cream', rail: 'oak', pat: 'plain', wains: 'none' },
  bank: { up: 'cream', low: 'green', rail: 'gold', pat: 'pin', wains: 'panel' },
  clinic: { up: 'white', low: 'mint', rail: 'teal', pat: 'plain', wains: 'flat' },
  office: { up: 'white', low: 'sky', rail: 'steel', pat: 'plain', wains: 'none' },
  law: { up: 'green', low: 'walnut', rail: 'gold', pat: 'damask', wains: 'panel' },
  library: { up: 'cream', low: 'oak', rail: 'walnut', pat: 'plain', wains: 'panel' },
  civic: { up: 'cream', low: 'ash', rail: 'gold', pat: 'plain', wains: 'stone' },
  brick: { up: 'brick', low: 'brick', rail: 'steel', pat: 'brick', wains: 'none' },
  whitebrick: { up: 'white', low: 'white', rail: 'iron', pat: 'brick', wains: 'none' },
  navy: { up: 'navy', low: 'navy', rail: 'gold', pat: 'pin', wains: 'panel' },
  teal: { up: 'teal', low: 'white', rail: 'white', pat: 'plain', wains: 'beads' },
  school: { up: 'cream', low: 'blue', rail: 'gold', pat: 'plain', wains: 'flat' },
  steel: { up: 'steel', low: 'iron', rail: 'gold', pat: 'corr', wains: 'flat' },
  control: { up: 'char', low: 'navy', rail: 'teal', pat: 'plain', wains: 'flat' },
  timber: { up: 'honey', low: 'oak', rail: 'walnut', pat: 'logs', wains: 'none' },
  coral: { up: 'coral', low: 'cream', rail: 'white', pat: 'plain', wains: 'beads' },
  plum: { up: 'plum', low: 'walnut', rail: 'gold', pat: 'damask', wains: 'panel' },
  tileblue: { up: 'white', low: 'sky', rail: 'blue', pat: 'plain', wains: 'tile' },
};
export function wallFn(style, H = 64) {
  const W = typeof style === 'object' ? { ...WALLS.plaster, ...style } : WALLS[style] || WALLS.plaster;
  const u = matOf(W.up), l = matOf(W.low), r = matOf(W.rail), rail = Math.round(H * 0.56), skirt = H - 7;
  const uc = mix(u.l, u.h, W.up === 'cream' || W.up === 'white' ? 0.45 : 0), ub = mix(u.l, u.b, 0.35);
  return (x, y) => {
    if (y < 3) return mix(u.b, u.s, 0.6); if (y === 3) return u.h;                              // crown
    if (y < 6) return u.l; if (y === 6) return u.s;
    if (y >= skirt) { const k = y - skirt; return k === 0 ? r.h : k === 1 ? r.l : k < 5 ? r.b : r.s; }
    const lower = W.wains !== 'none' && y >= rail;
    if (!lower) {
      if (W.pat === 'brick') { const row = Math.floor(y / 6), lx = (x + (row & 1) * 8) % 16; if (y % 6 === 5 || lx === 15) return mix(u.b, u.s, 0.8); const h = hash2(row, Math.floor((x + (row & 1) * 8) / 16)) % 6; const t = h === 0 ? u.l : h === 1 ? u.s : u.b; return y % 6 === 0 ? mix(t, u.h, 0.35) : W.up === 'white' ? mix(t, u.h, 0.45) : t; }
      if (W.pat === 'corr') { const k = x % 8; return k < 2 ? u.h : k < 5 ? u.l : k < 7 ? u.b : u.s; }
      if (W.pat === 'logs') { const k = y % 12; return k === 11 ? u.d : k === 0 ? u.h : k < 4 ? u.l : k < 9 ? u.b : u.s; }
      const shade = y < 10 ? mix(uc, ub, 0.55) : uc;
      if (W.pat === 'pin' && x % 12 === 0) return mix(shade, u.b, 0.45);
      if (W.pat === 'damask') { const dx = Math.abs((x % 16) - 8), dy = Math.abs(((y + (Math.floor(x / 16) & 1) * 8) % 16) - 8); const t = mix(u.b, u.s, 0.25); return dx + dy === 6 ? mix(t, u.l, 0.6) : dx + dy < 2 ? mix(t, r.l, 0.5) : t; }
      return shade;
    }
    const k = y - rail; if (k === 0) return r.o; if (k === 1) return r.h; if (k < 4) return r.b; if (k === 4) return r.d;
    const h = skirt - rail - 5, ly = k - 5;
    if (W.wains === 'panel') { const pw = 40, lx = x % pw; if (ly > 2 && ly < h - 3 && lx > 4 && lx < pw - 4) { if (ly === 3 || lx === 5) return l.d; if (ly === h - 4 || lx === pw - 5) return l.l; return mix(l.s, l.b, 0.55); } return ly === 0 ? l.s : l.b; }
    if (W.wains === 'beads') { const q = x % 6; return q === 0 ? l.b : q === 1 ? l.h : l.l; }
    if (W.wains === 'stone') { const row = Math.floor(ly / 10), lx = (x + (row & 1) * 16) % 32; return ly % 10 === 9 || lx === 31 ? l.s : ly % 10 === 0 ? l.h : l.l; }
    if (W.wains === 'tile') { const lx = x % 8, q = ly % 8; return !lx || !q ? l.h : (Math.floor(x / 8) + Math.floor(ly / 8)) % 5 === 0 ? l.b : l.l; }
    return ly === 0 ? l.s : l.l;
  };
}
