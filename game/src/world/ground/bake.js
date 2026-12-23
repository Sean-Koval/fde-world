// Paints a whole map's ground at 2 art pixels per unit (docs/ART_CONTRACT.md) into one RGBA buffer: paving by district,
// kerbs, lawns, planting beds, gravel, planks, woods floor, still water and its banks, the tram's bed and rails, and the
// artwork in the squares. Pure (typed arrays only), so node can draw it too: tools/ground-preview.mjs.
//
// How a pixel is decided. Every tile has a class: HARD (paving, planks), GRAVEL, WATER, WOODS or LAWN. Near a border the
// four nearest tile centres vote with bilinear weights, which rounds every corner; between soft classes the vote is
// taken at a point pushed about by noise, so a gravel path or a pond has a ragged, natural edge while paving keeps a
// clean kerb. The weights' slope gives the distance to the edge in pixels, which is where kerbs, faces and banks go.
import { noises, at, rnd } from './noise.js';
import { materials, pattern, WATER, CURB, COPING, MID, C, pack } from './materials.js';
import { JOINT } from './patterns.js';
import { stamp, scatter } from './decor.js';
import { drawMarks } from './marks.js';
import { drawRails, drawSquare, drawPlazaRings, drawPlatforms, drawCrossings } from './artwork.js';

export const S = 32;                                      // art pixels per tile
const HARD = 0, GRAVEL = 1, WATER_ = 2, WOODS = 3, LAWN = 4;
const classOf = (n) => !n || n.startsWith('grass_dark') ? WOODS : n.startsWith('grass') || n === 'hedge' || n.startsWith('fence') ? LAWN
  : n.startsWith('water') ? WATER_ : n === 'path' ? GRAVEL : HARD;

// map: { W, H, ground, x0, y0 (tiles, for a map with scenery past its edges), season, district(tx, ty), beds: Set of
//   'x,y', rails, cut, squares, platforms, crossings, rings: { x, y } (px of a fountain the paving circles), clear(tx,ty) }
export function bakeGround(map) { const g = bakeSteps(map); for (;;) { const r = g.next(); if (r.done) return r.value; } }
// The same, a row of tiles at a time, so a place can be painted ahead of a visit without holding up a frame.
export function* bakeSteps(map) {
  const { W, H, ground, season = 'summer' } = map, X0 = map.x0 || 0, Y0 = map.y0 || 0;
  const w = W * S, h = H * S, out = new Uint32Array(w * h), nz = noises(), mats = materials(season);
  const cls = new Uint8Array(W * H), bed = new Uint8Array(W * H);
  const mat = new Array(W * H);
  const dist = map.district || (() => 'park');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = ground[y][x], i = y * W + x, c = classOf(n); cls[i] = c;
    if (c === LAWN && map.beds?.has(`${x + X0},${y + Y0}`)) bed[i] = 1;
    if (c === LAWN && map.borders?.has(`${x + X0},${y + Y0}`)) bed[i] = 2;       // a garden border: dug soil with a stone edging
    if (c !== HARD) continue;
    const D = mats.DISTRICT[dist(x + X0, y + Y0)] || mats.DISTRICT.park;
    mat[i] = n.startsWith('floor') ? (map.planksH ? mats.woodH : mats.wood) : n === 'plaza_trim' ? mats.TRIM : n.startsWith('sidewalk') ? D.lane : D.deck;
    const laid = map.paving2?.(x + X0, y + Y0); if (laid && mats.EXTRA[laid]) mat[i] = mats.EXTRA[laid];     // one tile's own paving
    if (map.railSet?.has(`${x + X0},${y + Y0}`)) mat[i] = mats.BED;
  }
  const wet = new Uint8Array(w * h), WX = new Float64Array(3), WY = new Float64Array(3), vote = new Float64Array(5), bdw = new Float64Array(3);
  const cl = (x, y) => cls[Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))];
  const soft = mats.SOFT, water = WATER[season].map(C), curb = CURB[season] || CURB.summer, winter = season === 'winter';
  const soil = soft.soil.map(C);
  const big = nz.big, mid = nz.mid, fine = nz.fine, wob = nz.wob;

  // one pixel of a patterned material; ox, oy: the pixel's place on the endless plane, so neighbouring maps line up
  let lid = -1, lcx = 0, lcy = 0, lr = 0, lq = 0, lb = 0;
  const tone = (M, P, x, y, extra) => {
    const i = ((y & 255) << 8) | (x & 255), d = P.det[i];
    if (d === JOINT) return M.joint;
    const id = P.sid[i], cx = x >> 8, cy = y >> 8;
    if (id !== lid || cx !== lcx || cy !== lcy) { lid = id; lcx = cx; lcy = cy; lr = rnd(id + cx * 57, id * 3 + cy * 91, 2); lq = rnd(id, id ^ 77, 4) * 46; lb = big[home(P)[id]]; }
    let t = MID + d + extra + (M.tint ? (lr < 0.13 ? -1 : lr > 0.88 ? 1 : 0) : 0);
    if (M.big) t += lb + lq < 100 ? -1 : lb - lq > 168 ? 1 : 0;  // worn stretches, stone by stone
    return M.ramp[t < 0 ? 0 : t > 10 ? 10 : t];
  };
  // grass has no joints: its patches of tone are ragged, and thicker lawn is darker and longer
  const mown = season === 'winter' ? null : map.mown;
  const PL = pattern(soft.lawn.pat), PG = pattern(soft.long.pat), PW = pattern(soft.wood.pat), PV = pattern(soft.path.pat);
  const grass = (x, y, extra) => {
    const i = ((y & 255) << 8) | (x & 255), f = (fine[i] - 128) * 0.55, b = at(big, x >> 1, y >> 1) + f * 0.5;
    const cut = mown ? mown(x >> 5, y >> 5) : 0;                             // a mown lawn: broad stripes, one way light, one way dark
    const lush = b > 150 && !cut, P = lush ? PG : PL, M = lush ? soft.long : soft.lawn;
    if (cut && ((((cut === 2 ? x + y : cut === 3 ? y : x) + ((wob[i] - 128) >> 5)) / 44) & 1) && (fine[i] & 3) !== 0) extra += 1;
    const t = MID + P.det[i] + extra + (mid[i] + f > 196 ? 1 : mid[i] + f < 52 ? -1 : 0);
    return M.ramp[t < 0 ? 0 : t > 10 ? 10 : t];
  };
  const plain = (M, P, x, y, extra) => { const i = ((y & 255) << 8) | (x & 255); const t = MID + P.det[i] + extra + (mid[i] > 180 ? 1 : mid[i] < 62 ? -1 : 0); return M.ramp[t < 0 ? 0 : t > 10 ? 10 : t]; };

  // how far inside a garden border a spot is, in px: worked out without the wandering, so its edging runs true
  const borderShare = (px, py) => {
    const qx = px / S - X0, qy = py / S - Y0, bx = Math.floor(qx), by = Math.floor(qy), p = qx - bx, q = qy - by, a = [(1 - p) * (1 - p) / 2, 0, p * p / 2], b = [(1 - q) * (1 - q) / 2, 0, q * q / 2]; a[1] = 1 - a[0] - a[2]; b[1] = 1 - b[0] - b[2];
    let v = 0; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) if (bed[Math.max(0, Math.min(H - 1, by + j - 1)) * W + Math.max(0, Math.min(W - 1, bx + i - 1))] === 2) v += a[i] * b[j];
    return (v - 0.42) * S;
  };
  // Streets that curve (map.bends, world/citymap.js BENDS): the tiles go round in whole steps, the paint in one smooth
  // line. Near a bent street a pixel is worked out as if the street were straight: it is moved back along the curve, and
  // the tiles it asks about are the ones that street's steps have put there. BD: which bend a tile belongs to, plus one.
  const BD = new Uint8Array(W * H), bends = (map.bends || []).map((b) => {
    const n = b.axis === 'h' ? W : H, off = b.axis === 'h' ? X0 : Y0, step = new Int8Array(n), curve = new Float32Array(n * S);
    for (let k = 0; k < n; k++) step[k] = b.step(k + off);
    for (let k = 0; k < n * S; k++) curve[k] = b.at((k + 0.5) / S + off);
    return { h: b.axis === 'h', at: b.at0 - (b.axis === 'h' ? Y0 : X0), lo: b.lo, hi: b.hi, step, curve };
  });
  bends.forEach((b, i) => { const n = b.h ? W : H; for (let k = 0; k < n; k++) { let any = 0; for (let j = 0; j < S; j += 4) if (Math.abs(b.curve[k * S + j]) > 0.01) any = 1; if (!any) continue; for (let o = b.lo; o <= b.hi; o++) { const q = b.at + o + b.step[k], x = b.h ? k : q, y = b.h ? q : k; if (x >= 0 && y >= 0 && x < W && y < H) BD[y * W + x] = i + 1; } } });
  let bend = null;
  const clampW = (x) => x < 0 ? 0 : x >= W ? W - 1 : x, clampH = (y) => y < 0 ? 0 : y >= H ? H - 1 : y;
  const cell = (x, y) => { if (bend) { if (bend.h) y += bend.step[clampW(x)]; else x += bend.step[clampH(y)]; } return clampH(y) * W + clampW(x); };
  // one tile. A function of its own, not the body of the generator: browsers run it about twice as fast that way.
  const tile = (tx, ty) => {
    const ti = ty * W + tx, c0 = cls[ti], ox = (tx + X0) * S, oy = (ty + Y0) * S;
    bend = BD[ti] ? bends[BD[ti] - 1] : null;
    let same = !bend;
    for (let b = -1; b <= 1 && same; b++) for (let a = -1; a <= 1; a++) if (cl(tx + a, ty + b) !== c0 || bed[Math.max(0, Math.min(H - 1, ty + b)) * W + Math.max(0, Math.min(W - 1, tx + a))] === 2) { same = false; break; }
    if (same) {                                            // the middle of something: no edges to work out
      const M = mat[ti], P = M && pattern(M.pat);
      for (let y = 0; y < S; y++) { let o = (ty * S + y) * w + tx * S; for (let x = 0; x < S; x++, o++) {
        const px = ox + x, py = oy + y;
        out[o] = c0 === HARD ? tone(M, P, px, py, 0) : c0 === GRAVEL ? plain(soft.path, PV, px, py, 0) : c0 === WATER_ ? (wet[o] = 1) : c0 === WOODS ? plain(soft.wood, PW, px, py, 0) : grass(px, py, 0);
      } }
      return;
    }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const px = ox + x, py = oy + y, o = (ty * S + y) * w + tx * S + x;
      // the four nearest tile centres
      let fx = (x + 0.5) / S - 0.5, fy = (y + 0.5) / S - 0.5, sx = 0, sy = 0;   // sx, sy: how far the street has curved away here, in tiles
      if (bend) { if (bend.h) fy -= sy = bend.curve[tx * S + x]; else fx -= sx = bend.curve[ty * S + y]; }
      const gx0 = Math.floor(fx), gy0 = Math.floor(fy), ax = tx + gx0, ay = ty + gy0, u = fx - gx0, v = fy - gy0;
      const ia = cell(ax, ay), ib = cell(ax + 1, ay), ic = cell(ax, ay + 1), id4 = cell(ax + 1, ay + 1), a = cls[ia], b = cls[ib], c = cls[ic], d = cls[id4];
      const ux = px - Math.round(sx * S), uy = py - Math.round(sy * S);         // the pixel's place in the paving, which curves with the street
      const ha = a === HARD ? 1 : 0, hb = b === HARD ? 1 : 0, hc = c === HARD ? 1 : 0, hd = d === HARD ? 1 : 0;
      let D = -99, gx = 0, gy = 0;
      if (ha + hb + hc + hd) {
        const f = ha * (1 - u) * (1 - v) + hb * u * (1 - v) + hc * (1 - u) * v + hd * u * v;
        gx = ((hb - ha) * (1 - v) + (hd - hc) * v) / S; gy = ((hc - ha) * (1 - u) + (hd - hb) * u) / S;
        const g = Math.sqrt(gx * gx + gy * gy); D = g > 1e-6 ? (f - 0.5) / g : f > 0.5 ? 99 : -99;
        if (g > 1e-6) { gx /= g; gy /= g; }
      }
      if (D >= 0) {                                        // paving
        let mi = bend ? cell(tx + Math.floor(fx + 0.5), ty + Math.floor(fy + 0.5)) : ti;
        if (!mat[mi]) { let bw = -1; for (const [qi, k] of [[ia, (1 - u) * (1 - v)], [ib, u * (1 - v)], [ic, (1 - u) * v], [id4, u * v]]) if (k > bw && mat[qi]) { bw = k; mi = qi; } }
        const M = mat[mi] || mats.TRIM, P = pattern(M.pat);
        const quay = a === WATER_ || b === WATER_ || c === WATER_ || d === WATER_, wide = quay ? 9 : 5;
        if (D < wide && !(M === mats.wood || M === mats.woodH)) {        // the kerb: long stones, lit on top, joints every so often
          const along = Math.abs(gy) > Math.abs(gx) ? px : py, L = quay ? 28 : 22, j = ((along + (((px >> 7) + (py >> 7)) * 5)) % L + L) % L, R = quay ? COPING : curb;
          const id = Math.floor(along / L); let t = MID + (rnd(id, px >> 6, 9) < 0.25 ? -1 : 0);
          if (D < 1) t += gy < -0.3 || gx < -0.3 ? -2 : 2; else if (D < 2) t += gy < -0.3 || gx < -0.3 ? 0 : 1; else if (D >= wide - 1) t -= 3;
          if (j === 0 && D < wide - 1) t -= 2;
          out[o] = R[Math.max(0, Math.min(10, t))];
        } else if (M === mats.wood || M === mats.woodH) out[o] = D < 2 ? M.ramp[D < 1 ? 1 : 7] : tone(M, P, ux, uy, 0);
        else out[o] = tone(M, P, ux, uy, D < wide + 2 && (gy > 0.3 || gx > 0.3) ? 0 : D < wide + 1 ? -1 : 0);
        continue;
      }
      // soft ground: vote again, now over nine tiles (a quadratic spline: corners come out rounder than a kerb's), at a
      // point that wanders with slow noise, so a path meanders, and is nudged by quick noise, so its edge is ragged
      const nx = px + (at(big, px + 60, py) - 128) * 0.06 + (at(wob, px, py) - 128) * 0.045, ny = py + (at(big, px, py + 120) - 128) * 0.06 + (at(wob, px + 97, py + 53) - 128) * 0.045;
      const qx = nx / S - X0 - sx, qy = ny / S - Y0 - sy, bx = Math.floor(qx), by = Math.floor(qy), p = qx - bx, q = qy - by;
      WX[0] = (1 - p) * (1 - p) / 2; WX[2] = p * p / 2; WX[1] = 1 - WX[0] - WX[2]; WY[0] = (1 - q) * (1 - q) / 2; WY[2] = q * q / 2; WY[1] = 1 - WY[0] - WY[2];
      vote[0] = vote[1] = vote[2] = vote[3] = vote[4] = 0; bdw[0] = bdw[1] = bdw[2] = 0;
      for (let j = 0; j < 3; j++) { for (let i = 0; i < 3; i++) { const ci = cell(bx + i - 1, by + j - 1), k = WX[i] * WY[j], k2 = cls[ci]; vote[k2] += k; if (k2 === LAWN) bdw[bed[ci]] += k; } }
      let best = LAWN, bv = -1; for (let k = 1; k < 5; k++) if (vote[k] > bv) { bv = vote[k]; best = k; }
      const others = 1 - vote[HARD] || 1, share = bv / others, edge = (share - 0.5) * S;   // px in from the soft edge, roughly
      const f2 = (fine[((py & 255) << 8) | (px & 255)] - 128) / 40;
      let col;
      if (best === GRAVEL) {
        const e = edge + f2;
        col = e < 1.2 && vote[LAWN] + vote[WOODS] > 0.02 ? soft.path.ramp[2] : plain(soft.path, PV, px, py, e < 5 ? -1 : e > 12 ? 0 : 0);
      } else if (best === WATER_) {
        wet[o] = 1; col = 0;                                 // painted once the whole shore is known
      } else {
        const isBed = best === LAWN && bdw[1] > bdw[0], dug = best === LAWN && map.borders ? borderShare(px, py) : -9;
        if (best === LAWN && vote[WATER_] > 0.26) {   // a natural bank: wet mud, then sand and grass
          const e = (0.5 - vote[WATER_] / others) * S + f2 * 0.35; col = e < 0.8 ? soil[1] : e < 2 ? soil[2] : e < 4 ? soft.path.ramp[winter ? 9 : 5] : grass(px, py, -1);
        } else if (dug > -1.5) {                              // the edging: rounded cobbles, lit on top; then turned earth
          const i2 = ((py & 255) << 8) | (px & 255), g = (px + py * 3) % 9, e = dug + 1.5; col = e < 4.5 ? COPING[g === 0 ? 1 : e < 1.2 ? 3 : e < 3 ? 7 : 4] : e < 6 ? soil[0] : soil[fine[i2] + (mid[i2] >> 1) > 200 ? 2 : 1];
        } else if (isBed) col = D > -5 + f2 * 0.6 ? soil[D > -2 ? 0 : 1] : plain(soft.long, PG, px, py, D > -8 ? -1 : 0);
        else if (best === WOODS) col = plain(soft.wood, PW, px, py, 0);
        else col = grass(px, py, vote[WOODS] > 0.3 ? -1 : 0);
      }
      // what the paving's edge does to the ground beside it
      if (D > -7 && best !== WATER_) {
        if (gy < -0.45) { if (D > -4) col = curb[D > -1 ? 4 : D > -3 ? 2 : 1]; else col = dark(col, 0.72); }          // its front face, and the shadow at its foot
        else if (gx < -0.45 && D > -4) col = dark(col, 0.74);
        else if (D > -1.2) col = dark(col, 0.7);
      } else if (D > -5 && best === WATER_ && gy < -0.45) { col = COPING[D > -1 ? 3 : 1]; wet[o] = 2; }     // a quay's wall
      out[o] = col;
    }
  };
  for (let ty = 0; ty < H; ty++) { yield; for (let tx = 0; tx < W; tx++) tile(tx, ty); }
  bend = null;
  yield;
  const depth = cls.includes(WATER_) ? paintWater(out, wet, w, h, X0 * S, Y0 * S, water, nz, curb) : null;
  // how many pixels a mark on a tile moves to lie along its street's true curve, at a pixel along the street
  const lean = (x, y, k) => { const i = BD[y * W + x]; if (!i) return 0; const b = bends[i - 1]; return Math.round((b.curve[k] - b.step[b.h ? x : y]) * S); };
  const B = { lean, stepAt: (x, y) => { const i = BD[y * W + x]; return i ? bends[i - 1] : null; }, out, w, h, W, H, X0, Y0, S, season, map, cls: cl, bedAt: (x, y) => x >= 0 && y >= 0 && x < W && y < H && !!bed[y * W + x], mats, nz, dist, HARD, GRAVEL, WATER: WATER_, WOODS, LAWN };
  yield; bands(B, mat);
  if (map.crossings) drawCrossings(B);
  if (map.rings) drawPlazaRings(B);
  for (const s of map.squares || []) drawSquare(B, s);
  if (map.marks) drawMarks(B);
  if (map.platforms) drawPlatforms(B);
  if (map.rails?.length) drawRails(B);
  yield; scatter(B); yield;
  for (const s of map.stamps || []) stamp(B, s);
  return { w, h, data: out, depth };
}
// Still water, by how far each spot is from the shore: foam, shallows over sand, then deeper blues in ragged bands.
// Returns the distance too, one byte per world unit (0: land), which is what the moving water reads (world/water.js).
function paintWater(out, wet, w, h, ox, oy, water, nz) {
  const W2 = w >> 1, H2 = h >> 1, d = new Uint16Array(W2 * H2);
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) d[y * W2 + x] = wet[y * 2 * w + x * 2] === 1 ? 9999 : 0;
  const g = (x, y) => x < 0 || y < 0 || x >= W2 || y >= H2 ? 9999 : d[y * W2 + x];
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) { const i = y * W2 + x; if (d[i]) d[i] = Math.min(d[i], g(x - 1, y) + 3, g(x, y - 1) + 3, g(x - 1, y - 1) + 4, g(x + 1, y - 1) + 4); }
  for (let y = H2 - 1; y >= 0; y--) for (let x = W2 - 1; x >= 0; x--) { const i = y * W2 + x; if (d[i]) d[i] = Math.min(d[i], g(x + 1, y) + 3, g(x, y + 1) + 3, g(x + 1, y + 1) + 4, g(x - 1, y + 1) + 4); }
  const depth = new Uint8Array(W2 * H2);
  for (let i = 0; i < d.length; i++) depth[i] = d[i] ? Math.min(255, Math.max(1, Math.round(d[i] * 0.667))) : 0;   // half units
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = y * w + x; if (wet[o] !== 1) continue;
    const e = depth[(y >> 1) * W2 + (x >> 1)], j = (at(nz.mid, x + ox, y + oy) - 128) / 128, b = (at(nz.big, x + ox, y + oy) - 128) / 128;
    out[o] = water[e < 3 + j ? 5 : e < 8 + j * 3 ? 4 : e < 19 + j * 6 ? 3 : e < 44 + j * 9 + b * 10 ? 2 : e < 88 + j * 10 + b * 34 ? 1 : 0];
  }
  return { w: W2, h: H2, data: depth };
}
// where each stone of a pattern starts, so wear is read once per stone and never stops half way across one
function home(P) { if (!P.home) { P.home = new Uint32Array(65536); for (let i = 65535; i >= 0; i--) if (P.det[i] !== JOINT) P.home[P.sid[i]] = i; } return P.home; }
export function dark(c, k) { return pack(Math.round((c & 255) * k), Math.round(((c >> 8) & 255) * k * 1.01), Math.round(Math.min(255, ((c >> 16) & 255) * (k + 0.06)))); }

// Where one paving meets another, an edging course: a line of long narrow stones in the district's own colour.
function bands(B, mat) {
  const { out, w, W, H, X0, Y0, mats, dist } = B, plankish = (m) => m === mats.wood || m === mats.woodH || m === mats.BED;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const m = mat[y * W + x]; if (!m || plankish(m)) continue;
    const D = mats.DISTRICT[dist(x + X0, y + Y0)] || mats.DISTRICT.park, deck = m === D.deck && m !== D.lane || m === mats.TRIM;
    const R = bandRamp(D.band);
    const bd = B.stepAt(x, y);
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      let nx = x + dx, ny = y + dy;
      if (bd) { if (bd.h && dx && nx >= 0 && nx < W) ny += bd.step[nx] - bd.step[x]; if (!bd.h && dy && ny >= 0 && ny < H) nx += bd.step[ny] - bd.step[y]; }   // its neighbour along the street, a step up or down where it curves
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const n = mat[ny * W + nx]; if (!n || n === m || plankish(n)) continue;
      if (!deck && (dx + dy < 0 || n !== (mats.DISTRICT[dist(nx + X0, ny + Y0)] || mats.DISTRICT.park).lane)) continue;   // two districts' lanes: one course between them
      for (let k = 0; k < S; k++) for (let e = 0; e < 5; e++) {
        let ax = x * S + (dx ? (dx < 0 ? e : S - 1 - e) : k), ay = y * S + (dy ? (dy < 0 ? e : S - 1 - e) : k);
        if (bd) { if (bd.h) ay += B.lean(x, y, ax); else ax += B.lean(x, y, ay); if (ay < 0 || ax < 0 || ax >= w || ay >= B.h) continue; }
        const g = dx ? ay + Y0 * S : ax + X0 * S, j = ((g % 20) + 20) % 20, lit = (dx < 0 || dy < 0) ? e === 1 : e === 3;
        out[ay * w + ax] = e === 0 || e === 4 ? R[1] : j === 0 ? R[1] : lit ? R[7] : R[(Math.floor(g / 20) * 7) % 5 === 0 ? 4 : 5];
      }
    }
  }
}
const ramps = new Map();
function bandRamp(base) { if (!ramps.has(base)) ramps.set(base, makeRamp(base)); return ramps.get(base); }
import { ramp } from './materials.js';
function makeRamp(b) { return ramp('#2b2136', b, '#fff3dc', 0.15); }
