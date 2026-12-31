// Drawn on top of the paving: the tram's rails and platform edges, the medallion in each square, the rings of paving
// round the plaza's fountain, and each district's emblem set into the crossing at its doors.
import { C, ramp as tones, mix, frost } from './materials.js';
import { rnd } from './noise.js';
import { put } from './decor.js';
import { drawText, textWidth } from '../pixelfont.js';

const STEEL = ['#3a3848', '#6c6a7c', '#a9aabb', '#e4e6ee'].map(C);
const shadeAt = (B, x, y, k) => { if (x < 0 || y < 0 || x >= B.w || y >= B.h) return; const i = y * B.w + x, c = B.out[i]; B.out[i] = (255 << 24 | Math.round(((c >> 16) & 255) * (k + 0.04)) << 16 | Math.round(((c >> 8) & 255) * k) << 8 | Math.round((c & 255) * k)) >>> 0; };

export function drawRails(B) {
  const { S, X0, Y0, map } = B, set = map.railSet, on = (x, y) => set.has(`${x},${y}`);
  const rail = (x, y, vert) => { for (let e = 0; e < 4; e++) put(B, x + (vert ? e : 0), y + (vert ? 0 : e), STEEL[[0, 3, 2, 0][e]]); };
  for (const [tx, ty] of map.rails) {
    const n = on(tx, ty - 1), s = on(tx, ty + 1), e = on(tx + 1, ty), w = on(tx - 1, ty), px = (tx - X0) * S, py = (ty - Y0) * S;
    const lone = !n && !s && !e && !w;
    const hor = (e && w) || ((e || w) && !(n || s)) || lone, ver = (n && s) || ((n || s) && !(e || w));
    if (hor) for (let k = 0; k < S; k++) { rail(px + k, py + 8, false); rail(px + k, py + 20, false); shadeAt(B, px + k, py + 12, 0.8); shadeAt(B, px + k, py + 24, 0.8); }
    if (ver) for (let k = 0; k < S; k++) { rail(px + 8, py + k, true); rail(px + 20, py + k, true); shadeAt(B, px + 12, py + k, 0.8); shadeAt(B, px + 24, py + k, 0.8); }
    for (const [ve, vs] of [[1, 1], [1, 0], [0, 1], [0, 0]]) {
      if (!(ve ? e : w) || !(vs ? s : n)) continue;
      const ax = ve ? S : 0, ay = vs ? S : 0;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const d = Math.hypot(x + 0.5 - ax, y + 0.5 - ay);
        for (const r of [ve === vs || true ? 10 : 10, 22]) { const k = d - r + 2; if (k >= 0 && k < 4) put(B, px + x, py + y, STEEL[[0, 2, 3, 0][k | 0]]); }
      }
    }
  }
  // the tram's own cutting at the map's edge: hatching and a low fence, so it reads as no way through on foot
  const Y = C('#e8b94a'), K = C('#2e2738'), F = C('#8a8fa5'), FL = C('#d5d7e0');
  for (const [tx, ty] of map.cut || []) {
    const px = (tx - X0) * S, py = (ty - Y0) * S, vert = on(tx, ty - 1) || on(tx, ty + 1);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const along = vert ? x : y; if (along < 7 || along > 24) { if (((x + y) % 12) < 6) put(B, px + x, py + y, Y); else put(B, px + x, py + y, K); }
      if (along < 3 || along > 28) put(B, px + x, py + y, along === 0 || along === 31 ? K : along === 1 || along === 29 ? FL : F);
    }
  }
}

export function drawPlatforms(B) {
  const { S, X0, Y0, map } = B, Y = ['#b98a2c', '#f0c14e', '#ffe59a'].map(C), E = ['#6f6a78', '#e9e4da', '#b9b2ac'].map(C);
  for (const s of map.platforms) {
    const f = s.platform, h = s.axis === 'h';
    for (let ty = f.y0; ty <= f.y1; ty++) for (let tx = f.x0; tx <= f.x1; tx++) for (let k = 0; k < S; k++) for (let e = 0; e < 11; e++) {
      const d = s.side > 0 ? S - 1 - e : e, x = (tx - X0) * S + (h ? k : d), y = (ty - Y0) * S + (h ? d : k), g = k % 4, t = e - 4;
      if (e < 3) put(B, x, y, e === 0 ? E[0] : k % 24 === 0 ? E[0] : e === 1 ? E[1] : E[2]);                 // the platform's stone edge
      else if (t >= 0 && t < 7) put(B, x, y, t % 4 < 2 && g < 2 ? (t % 4 === 0 && g === 0 ? Y[2] : Y[1]) : t % 4 === 2 && g < 2 ? Y[0] : mixY(k)); // raised dots
    }
  }
  function mixY(k) { return C(mix('#e6b445', '#d9a53a', (k >> 3) & 1)); }
}

// Concentric paving round a point (the plaza's fountain): wedge-shaped setts in rings, a darker ring now and then,
// and a pointed star reaching out toward the ways in.
export function drawPlazaRings(B) {
  const ramp = (...a) => B.season === 'winter' ? frost(tones(...a)) : tones(...a);
  const { S, X0, Y0, map } = B;
  for (const R of map.rings) {
    const cx = R.x * 2 - X0 * S, cy = R.y * 2 - Y0 * S, rad = R.r || 150;
    const sand = ramp('#5b4a4c', '#dccba9', '#fff6df', 0.12), warm = ramp('#5a2f34', '#c58a63', '#ffe2b8', 0.13), dk = ramp('#2b2136', '#7b6a75', '#f0e4e8', 0.14), J = C('#a48f72'), JD = C('#54474f');
    for (let y = Math.floor(cy - rad); y <= cy + rad; y++) for (let x = Math.floor(cx - rad); x <= cx + rad; x++) {
      if (x < 0 || y < 0 || x >= B.w || y >= B.h) continue;
      const tx = Math.floor(x / S), ty = Math.floor(y / S), n = map.ground[ty]?.[tx]; if (n !== 'plaza' && !(R.trim && n === 'plaza_trim')) continue;
      const dx = x + 0.5 - cx, dy = (y + 0.5 - cy) * 1.0, r = Math.hypot(dx, dy); if (r > rad) continue;
      const ring = Math.floor(r / 12), k = r - ring * 12, a = Math.atan2(dy, dx) + Math.PI, segs = Math.max(8, Math.round((ring + 0.5) * 12 * 2 * Math.PI / 19)), g = (a / (2 * Math.PI)) * segs + (ring % 2) * 0.5, seg = Math.floor(g), along = (g - seg) * ((2 * Math.PI * Math.max(6, r)) / segs);
      const star = Math.abs(Math.cos(2 * a)) > 0.985 - ring * 0.0004 && r > 60, edge = r > rad - 13;
      const P = edge || ring === 6 ? dk : star ? warm : ring % 5 === 3 ? warm : sand;
      const id = rnd(ring, ((seg % segs) + segs) % segs, 6);
      let t = 5 + (id < 0.2 ? -1 : id > 0.85 ? 1 : 0); if (k < 2) t += dy > 0 ? 1 : 0; if (k >= 10) t -= 1; if (along < 2) t += 1;
      put(B, x, y, k < 1 || along < 1 ? (P === dk ? JD : J) : P[t]);
    }
  }
}

// ------------------------------------------------------------------ the medallions in the squares
const SETS = [
  ['#2f6f73', '#e8c56a', '#f3ead2', '#b2543f', '#24445c'], ['#8c3f3a', '#f0c25a', '#f6ecd4', '#2f7a6c', '#4a2b3f'], ['#28527e', '#7cc6dc', '#f3ead2', '#e6a24a', '#1f3357'],
  ['#3f7a48', '#c9d774', '#f6ecd4', '#c86b3c', '#24473a'], ['#57508a', '#c0a6e0', '#f3ead2', '#e6b04e', '#332c57'], ['#9c5636', '#f2d59a', '#f6ecd4', '#2f6f8a', '#4b2b2f'],
];
const DESIGN = [
  (r, a) => { const p = a * 8 / (2 * Math.PI), q = Math.abs(p - Math.round(p)) * 2, long = Math.round(p) % 2 === 0; return r < 0.13 ? 1 : r < (long ? 0.92 : 0.6) * (1 - q * 1.25) ? (p - Math.round(p) < 0 ? 3 : 1) : r < 0.45 ? 0 : 2; },         // a compass rose
  (r, a) => { const w = Math.sin(a * 12) * 0.06; return r < 0.3 ? (r < 0.22 ? 1 : 3) : r < 0.62 + w * 2.2 ? (Math.floor(a * 12 / Math.PI + 0.5) % 2 ? 1 : 2) : r < 0.8 ? 0 : 2; },                                                        // a sun
  (r, a) => { const x = r * Math.cos(a), y = r * Math.sin(a), w = Math.sin(x * 9) * 0.09, b = Math.floor((y + w + 1) * 5); return b % 2 ? (b === 5 ? 1 : 0) : b === 4 ? 3 : 2; },                                                           // waves
  (r, a) => { const p = a * 6 / (2 * Math.PI), q = Math.abs(p - Math.round(p)) * 2, leaf = Math.sin(Math.min(1, r / 0.9) * Math.PI) * 0.8; return r < 0.12 ? 1 : q < 0.07 && r < 0.85 ? 4 : q < leaf ? (p - Math.round(p) < 0 ? 0 : 1) : 2; }, // leaves
  (r, a) => { const t = Math.cos(a * 10) > 0 ? 0.86 : 0.72; return r < 0.2 ? 2 : r < 0.32 ? 4 : r < 0.6 ? (Math.floor(a * 5 / Math.PI) % 2 ? 0 : 1) : r < t ? 3 : 2; },                                                                      // a gear
  (r, a) => { const s = a + r * 5, b = Math.floor((s / (2 * Math.PI)) * 8 + 16) % 8; return r < 0.1 ? 1 : b % 2 ? (b % 4 === 1 ? 0 : 3) : 2; },                                                                                               // a whirl
];
// The outline each of the city's medallions is laid to: a circle, a sunflower, an octagon, a four-leafed one, a wheel and a
// diamond with rounded corners. Each gives a spot's distance from the middle as that shape measures it.
const OUTLINE = [
  (x, y, r) => r, (x, y, r, a) => r * (1 - 0.045 * Math.cos(a * 12)), (x, y) => Math.max(Math.abs(x), Math.abs(y), (Math.abs(x) + Math.abs(y)) * 0.7072),
  (x, y, r, a) => r * (1.02 - 0.1 * Math.abs(Math.cos(a * 2))), (x, y, r) => r * 0.94, (x, y, r) => ((Math.abs(x) + Math.abs(y)) * 0.88 * 2 + r) / 3,
];
export function drawSquare(B, s) {
  const ramp = (...a) => B.season === 'winter' ? frost(tones(...a)) : tones(...a);
  const { S, X0, Y0, map } = B, i = s.i || 0, set = SETS[i % SETS.length].map((h) => ramp('#2b2136', h, '#fff6df', 0.13)), J = C('#8f8071');
  const cx = (s.cx + 0.5 - X0) * S, cy = (s.cy + 0.5 - Y0) * S, R = 46, out = 74, reach = 84, shape = OUTLINE[s.look || 0], f = DESIGN[i % DESIGN.length], full = s.feature === 'mosaic';
  for (let y = Math.floor(cy - reach); y <= cy + reach; y++) for (let x = Math.floor(cx - reach); x <= cx + reach; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, a = Math.atan2(dy, dx) + Math.PI, r = shape(dx, dy, Math.hypot(dx, dy), a); if (r > out) continue;
    const n = map.ground[Math.floor(y / S)]?.[Math.floor(x / S)]; if (!n || !/^(plaza|sidewalk)/.test(n)) continue;
    if (map.railSet?.has(`${Math.floor(x / S) + X0},${Math.floor(y / S) + Y0}`)) continue;
    const ring = Math.floor(r / 6), k = r - ring * 6, segs = Math.max(6, Math.round(((ring + 0.5) * 6 * 2 * Math.PI) / 7)), g = (a / (2 * Math.PI)) * segs, seg = Math.floor(g), along = (g - seg) * ((2 * Math.PI * Math.max(3, r)) / segs), id = rnd(ring, seg, 8 + i);
    const t = 5 + (id < 0.25 ? -1 : id > 0.8 ? 1 : 0) + (k < 2 && dy > 0 ? 1 : k > 4.5 ? -1 : 0);
    if (r <= R && full) {
      const mr = (ring + 0.5) * 6 / R, ma = ((seg + 0.5) / segs) * 2 * Math.PI;
      put(B, x, y, k < 1 || along < 1 ? J : r > R - 5 ? set[4][t] : set[f(mr, ma)][t]);
    } else if (r > out - 6) put(B, x, y, along < 1 || k < 1 ? J : set[4][t + 1]);
    else if (r > out - 12) put(B, x, y, along < 1 || k < 1 ? J : set[ring % 2 || seg % 3 ? 2 : 1][t]);
  }
  if (s.name) drawName(B, s);
}

// A square's name, cut into the paving under its medallion (or `nameRow` tiles from its middle): dark letters with the light catching their lower edge. Where the
// rails run down one side it is set in the middle of what is left.
function drawName(B, s) {
  const { S, X0, Y0, map } = B, Q = 3, winter = B.season === 'winter', ink = C(winter ? '#5d6480' : mix(SETS[s.i % SETS.length][4], '#8a7a72', 0.25)), lit = C(winter ? '#ffffff' : '#fff8e6');
  const row = s.cy + (s.nameRow || 3), free = []; for (let x = s.cx - 3; x <= s.cx + 3; x++) if (!map.railSet?.has(`${x},${row}`)) free.push(x); else if (x >= s.cx) break; else free.length = 0;
  const w = textWidth(s.name.toUpperCase()) * Q, x0 = Math.round(((free[0] + free[free.length - 1] + 1) / 2 - X0) * S - w / 2), y0 = Math.round((row - Y0) * S + 6);
  const bits = new Set(), g = { fillStyle: '', fillRect(X, Y, W, H) { for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) bits.add((Y + b) * 1000 + X + a); } };
  drawText(g, s.name.toUpperCase(), 0, 0, '#fff');
  for (const b of bits) { const a = b % 1000, c = (b / 1000) | 0; for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) put(B, x0 + a * Q + i, y0 + c * Q + j, ink); if (!bits.has(b + 1000)) for (let i = 0; i < Q; i++) put(B, x0 + a * Q + i, y0 + (c + 1) * Q, lit); }
}

// ------------------------------------------------------------------ each district's emblem, set in the crossing at a door
const EMBLEM = { // 1: accent, 2: light, 3: dark
  financial: ['......111111......', '....1122222211....', '...122233332221...', '..12223....32221..', '.1222.3.33.3.2221.', '.122.33.33.33.221.', '12222.3.33.3.22221', '12222.3.33.3.22221', '12222.3.33.3.22221', '12222.3.33.3.22221', '.122.33333333.221.', '.1222222222222221.', '..12222222222221..', '...122222222221...', '....1122222211....', '......111111......'],
  health: ['......111111......', '....1122222211....', '...122211112221...', '..12222111122221..', '.1222221111222221.', '.1221111111111221.', '122211111111112221', '122211111111112221', '122211111111112221', '.1221111111111221.', '.1222221111222221.', '..12222111122221..', '...122211112221...', '....1122222211....', '......111111......'],
  insurance: ['......111111......', '....1122222211....', '...122222222221...', '..12331133113321..', '.1223111331113221.', '.1223111331113221.', '122233333333332221', '122231113311132221', '.1223111331113221.', '.1222311331132221.', '..12223133132221..', '...122233332221...', '....1122332211....', '......111111......'],
  legal: ['......111111......', '....1122222211....', '...122223322221...', '..12222233222221..', '.1223333333333221.', '.1223222332223221.', '122333223322333221', '123333323323333321', '122333223322333221', '.1222222332222221.', '.1222222332222221.', '..12222333322221..', '...122233332221...', '....1122222211....', '......111111......'],
  civic: ['......111111......', '....1122332211....', '...122223322221...', '..12222233222221..', '.1222223333222221.', '.1333333333333331.', '122333333333333221', '122233333333332221', '.1222333333332221.', '.1222333223332221.', '..12333222233321..', '...132222222231...', '....1122222211....', '......111111......'],
};
const INK = { financial: ['#5d6279', '#d9dbe3', '#474b61'], health: ['#3f9e8f', '#f2f7f3', '#2f7d77'], insurance: ['#a8482f', '#f3dcc0', '#7f3a34'], legal: ['#b07b3f', '#d9d0cc', '#4b4560'], civic: ['#4a7cb5', '#f3ead6', '#b98a3c'] };
export function drawCrossings(B) {
  const ramp = (...a) => B.season === 'winter' ? frost(tones(...a)) : tones(...a);
  const { S, X0, Y0, map, w, out } = B;
  for (const c of map.crossings) {
    const em = EMBLEM[c.district], ink = INK[c.district]; if (!em) continue;
    const x0 = (c.x0 - X0) * S, x1 = (c.x1 + 1 - X0) * S, y0 = (c.y0 - Y0) * S, y1 = (c.y1 + 1 - Y0) * S, R = ramp('#2b2136', ink[0], '#fff6df', 0.14);
    for (let y = y0; y < y1; y++) for (const [e, x] of [0, 1, 2, 3, 4, 5].flatMap((e) => [[e, x0 + e], [5 - e, x1 - 1 - e]])) { const j = y % 14 === 0; out[y * w + x] = e === 0 || e === 5 || j ? R[2] : R[e === 1 ? 7 : 5]; }
    const cols = ink.map((h) => C(h)), ex = Math.round((x0 + x1) / 2 - em[0].length), ey = Math.round((y0 + y1) / 2 - em.length);
    em.forEach((row, b) => [...row].forEach((ch, a) => { if (ch === '.') return; for (let p = 0; p < 2; p++) for (let q = 0; q < 2; q++) { const wear = rnd(ex + a * 2 + p, ey + b * 2 + q, 12) < 0.05; if (!wear) put(B, ex + a * 2 + p, ey + b * 2 + q, cols[+ch - 1]); } }));
  }
}
