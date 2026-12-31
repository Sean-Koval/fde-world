// What the Harbour Master's office and the Switch House share (scenes/room-harbour.js, scenes/room-switch.js): a room
// drawn at twice the map's density whose walls follow a plan instead of a rectangle, and the layout the Zone scene runs.
// A plan gives the foot of the back wall and the edge of the front wall as points from left to right (world units), so a
// wall can stand forward, step back or run at an angle. The wall is painted unrolled, (u along it, v down it, art px),
// and laid column by column along its foot, which gives an angled wall a real slant; windows are holes in it, and what
// they show is another picture behind. Whatever stands in the room is its own image with its depth at its base, so you
// walk behind it; a thing that stands at an angle is cut into slices, each with its own depth.
import { world } from '../world/state.js';
import { A, ensurePerson } from '../world/assets.js';
import { hash2, shade } from '../world/util.js';
import { textWidth } from '../world/pixelfont.js';
import { addArt } from '../world/density.js';
import { currentSeason, currentWeather } from '../world/seasons.js';
import { playPerson } from '../world/people.js';
import { talkTo } from './plan-room.js';
import { Art, pool, nightTick, NIGHT_DEPTH } from './side-art.js';

export const ROOM = { w: 26, h: 16 }, RW = 416, RH = 256, SIDE = 12, CX = RW / 2, FRONT = 242;   // tiles, then world units
export const GAP = { x0: CX - 16, x1: CX + 16 };       // the doorway at the bottom
const SHADE = '27,18,40';
export const H = (x, y) => hash2(x + 13, y + 57) >>> 1;

/* ------------------------------------------------------------------ the plan */
export function yAt(pts, x) { for (let i = 0; i + 1 < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1]; if (x >= ax && x < bx) return ay + (by - ay) * (x - ax) / (bx - ax); } return pts[pts.length - 1][1]; }
// A column-by-column solid between two lines, as few rectangles as the slant allows.
function strips(x0, x1, top, bot, step = 2) {
  const out = []; for (let x = x0; x < x1; x += step) { const a = top(x + step / 2), b = bot(x + step / 2), w = Math.min(step, x1 - x), l = out[out.length - 1]; if (b - a < 0.5) continue; if (l && Math.abs(l.y - a) < 0.01 && Math.abs(l.y + l.h - b) < 0.01) l.w += w; else out.push({ x, y: a, w, h: b - a }); }
  return out;
}
export function polyStrips(pts, step = 4) {
  const xs = pts.map(p => p[0]), cut = (x, pick) => pick(...pts.flatMap((p, i) => { const q = pts[(i + 1) % pts.length]; return (p[0] <= x) !== (q[0] <= x) ? [p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0])] : []; }));
  return strips(Math.min(...xs), Math.max(...xs), x => cut(x, Math.min), x => cut(x, Math.max), step);
}
// Walls in the way of feet. They go in the scene's solids3d, the list whose small steps the feet slide round.
export function wallSolids(plan) {
  return [{ x: 0, y: 0, w: SIDE, h: RH }, { x: RW - SIDE, y: 0, w: SIDE, h: RH },
    ...strips(SIDE, RW - SIDE, () => -20, x => yAt(plan.back, x) - 2),
    ...strips(SIDE, GAP.x0, x => yAt(plan.front, x) + 2, () => RH + 20), ...strips(GAP.x1, RW - SIDE, x => yAt(plan.front, x) + 2, () => RH + 20)];
}

/* ------------------------------------------------------------------ painting the shell */
// th: { floor(x, y), wall(u, v, seg), cap, trim, door } ; plan.windows: [{ seg, u0, u1, v0, v1, bars, rails, frame }] in art px.
export function paintShell(a, plan, th) {
  const W = RW * 2, HH = plan.H * 2, S = SIDE * 2, foot = x => Math.round(yAt(plan.back, (x + 0.5) / 2) * 2), front = x => Math.round(yAt(plan.front, (x + 0.5) / 2) * 2);
  // floor and wall go down pixel by pixel into one buffer: a fillRect for each would take half a second
  const id = a.ctx.createImageData(W, RH * 2), buf = new Uint32Array(id.data.buffer), seen = new Map(), dot = (x, y, c) => { let v = seen.get(c); if (v === undefined) { const n = parseInt(c.slice(1), 16); v = (255 << 24 | (n & 255) << 16 | (n & 0xff00) | n >> 16) >>> 0; seen.set(c, v); } if (y >= 0) buf[y * W + x] = v; };
  for (let x = S; x < W - S; x++) { const gap = x >= GAP.x0 * 2 && x < GAP.x1 * 2; for (let y = foot(x), y1 = gap ? RH * 2 : front(x); y < y1; y++) dot(x, y, th.floor(x, y)); }
  plan.segs = []; let u = 0;
  for (let i = 0; i + 1 < plan.back.length; i++) {
    const [ax, ay] = plan.back[i], [bx, by] = plan.back[i + 1]; if (bx === ax) { plan.segs.push(null); continue; }
    const dy = by - ay, len = Math.hypot(bx - ax, dy) * 2, lit = dy < 0 ? -0.17 : dy > 0 ? 0.07 : 0; plan.segs.push({ x0: ax * 2, x1: bx * 2, u0: u, len, lit, ay: ay * 2, by: by * 2 });
    for (let x = ax * 2; x < bx * 2; x++) { const y0 = foot(x) - HH, q = (x - ax * 2) / ((bx - ax) * 2) * len; for (let v = 0; v < HH; v++) { const c = th.wall(u + q, v, i, q, len); dot(x, y0 + v, lit ? shade(c, lit) : c); } }
    u += len;
  }
  a.ctx.putImageData(id, 0, 0);
  // shade on the floor along the walls: deepest right under the back wall, softer down the left side
  for (let x = S; x < W - S; x++) { const y = foot(x); for (const [h, k] of [[22, 0.1], [12, 0.13], [5, 0.2]]) a.px(`rgba(${SHADE},${k})`, x, y, 1, h); }
  for (const [w, k] of [[16, 0.09], [7, 0.12]]) a.px(`rgba(${SHADE},${k})`, S, foot(S), w, front(S) - foot(S));
  // the back wall's top, and the dark over it, where the picture behind the windows must not show
  for (let i = 0; i + 1 < plan.back.length; i++) {
    const [ax, ay] = plan.back[i], [bx] = plan.back[i + 1]; if (bx === ax) continue;
    for (let x = ax * 2; x < bx * 2; x++) { const y1 = foot(x) - HH; a.px('#0b0c14', x, 0, 1, Math.max(0, y1 - 9)).px(th.cap, x, y1 - 9, 1, 9).px(shade(th.cap, 0.3), x, y1 - 9, 1, 1).px(shade(th.cap, -0.45), x, y1 - 1, 1, 1); }
    // where a slanted wall meets the next one: a crease; where a wall steps back: its dark end
    if (i) { const prev = plan.back[i - 1]; if (prev[0] === ax) { const hi = Math.min(prev[1], ay) * 2, lo = Math.max(prev[1], ay) * 2; a.px(shade(th.cap, -0.3), ax * 2 - (prev[1] > ay ? 6 : 0), hi - HH - 9, 6, lo - hi + 9); a.px(`rgba(${SHADE},0.35)`, ax * 2 - 1, lo - HH, 2, HH); } else a.px(`rgba(${SHADE},0.32)`, ax * 2 - 1, ay * 2 - HH, 2, HH - 1); }
  }
  for (const w of plan.windows || []) paintWindow(a, plan, w, foot, HH);
  // side walls and the front wall, seen from above: a pale edge toward the room
  const cap = (x, y, w, h) => { a.px(shade(th.cap, -0.62), x, y, w, h); a.px(th.cap, x + 2, y + 2, w - 4, h - 4); };
  a.px('#0b0c14', 0, 0, S, RH * 2).px('#0b0c14', W - S, 0, S, RH * 2);
  { const y0 = foot(S) - HH - 9, y1 = front(S) + 18; cap(4, y0, S - 4, y1 - y0); a.px(shade(th.cap, 0.25), S - 4, foot(S) - HH, 1, front(S) - foot(S) + HH); const r0 = foot(W - S - 1) - HH - 9, r1 = front(W - S - 1) + 18; cap(W - S, r0, S - 4, r1 - r0); a.px(shade(th.cap, 0.3), W - S + 2, r0 + 2, 1, r1 - r0 - 4); }
  for (let x = 4; x < W - 4; x++) {
    const X = Math.max(S, Math.min(W - S - 1, x)), y = front(X); if (x >= GAP.x0 * 2 && x < GAP.x1 * 2) continue; const inside = x >= S && x < W - S;
    a.px(shade(th.cap, -0.62), x, y, 1, 22); if (x > 5 && x < W - 6) a.px(th.cap, x, y + 2, 1, 18); if (inside) { a.px(th.trim, x, y, 1, 2).px(shade(th.trim, -0.4), x, y + 2, 1, 1); if (H(x >> 3, 5) % 5 === 0) a.px(shade(th.cap, 0.08), x, y + 8 + H(x >> 3, 2) % 8, 1, 1); }
  }
  for (const [x0, x1] of plan.sills || []) for (let x = x0 * 2; x < x1 * 2; x++) { const y = front(x), e = x < x0 * 2 + 3 || x >= x1 * 2 - 3 || (x - x0 * 2) % 22 < 2; a.px(shade(th.trim, -0.2), x, y + 4, 1, 13).px(e ? th.trim : '#a9d5e6', x, y + 6, 1, 9); if (!e) a.px('#e3f4f8', x, y + 6, 1, 3); }   // the front windows, from above
  // the doorway: jambs, both leaves folded in, a mat, light from outside
  { const x0 = GAP.x0 * 2, x1 = GAP.x1 * 2, y = FRONT * 2; for (const x of [x0 - 6, x1]) a.px(shade(th.cap, -0.62), x, y - 2, 6, 30).px(th.trim, x + 1, y - 1, 4, 27).px(shade(th.trim, 0.3), x + 1, y - 1, 1, 27);
    for (const s of [-1, 1]) { const X = s < 0 ? x0 - 14 : x1 + 8; a.px(shade(th.door, -0.6), X - 1, y - 24, 8, 26).px(th.door, X, y - 23, 6, 24).px(shade(th.door, 0.28), X, y - 23, 1, 24).px(shade(th.door, -0.3), X + 2, y - 19, 3, 7).px(shade(th.door, -0.3), X + 2, y - 9, 3, 7).px('#e8c25a', s < 0 ? X + 4 : X + 1, y - 11, 1, 3); }
    a.px(`rgba(${SHADE},0.3)`, x0 + 6, y - 24, x1 - x0 - 8, 24); a.px('#4a3424', x0 + 5, y - 26, x1 - x0 - 10, 24); a.rect(x0 + 7, y - 24, x1 - x0 - 14, 20, (x, yy) => ((x + yy) % 4 < 2 ? '#8a6844' : '#7a5a3a')); a.px('#a9855c', x0 + 7, y - 24, x1 - x0 - 14, 1); }
}
// A window in wall segment w.seg: frame, holes for glass, bars, a sill. bars and rails: where they stand, 0..1.
function paintWindow(a, plan, w, foot, HH) {
  const s = plan.segs[w.seg], F = w.frame || '#efe6d0', X = u => s.x0 + u / s.len * (s.x1 - s.x0), xa = Math.round(X(w.u0)), xb = Math.round(X(w.u1)), lo = shade(F, -0.34), k = s.lit, c = q => (k ? shade(q, k) : q);
  const bars = [0, ...(w.bars || []), 1].map(q => Math.round(xa + (xb - xa) * q));
  for (let x = xa - 5; x < xb + 5; x++) {
    const y = foot(x) - HH, t = y + w.v0, h = w.v1 - w.v0;
    a.px(c(shade(F, -0.62)), x, t - 6, 1, h + 12); if (x > xa - 5 && x < xb + 4) a.px(c(F), x, t - 5, 1, h + 8).px(c(shade(F, 0.3)), x, t - 5, 1, 1);
    const onBar = x < xa || x >= xb || bars.some((q, i) => i && i < bars.length - 1 && x >= q - 2 && x < q + 2); if (onBar) { if (x === xb || bars.some(q => x === q + 1)) a.px(c(lo), x, t, 1, h); continue; }
    a.ctx.clearRect(x, t, 1, h); for (const r of w.rails || []) a.px(c(F), x, t + Math.round(h * r), 1, 3).px(c(lo), x, t + Math.round(h * r) + 3, 1, 1);
    a.px('rgba(20,30,50,0.28)', x, t, 1, 2);
  }
  // slanting glints, on every other light
  for (let i = 0; i + 1 < bars.length; i++) if ((i + w.seg) % 2 === 0) for (let j = 0; j < 20; j++) { const x = bars[i] + 7 + j; if (x > bars[i + 1] - 4) break; a.px('rgba(255,255,255,0.2)', x, foot(x) - HH + w.v0 + 25 - j, 1, 7); }
  for (let x = xa - 8; x < xb + 8; x++) { const y = foot(x) - HH + w.v1; a.px(c(shade(F, 0.12)), x, y + 2, 1, 3).px(c(lo), x, y + 5, 1, 3).px(c(shade(F, -0.62)), x, y + 8, 1, 1); }
}
// A shelf or a seat along the back wall: `d` deep, `h` high (units). top and face are fills.
export function ledge(a, plan, x0, x1, d, h, top, face) {
  for (let x = x0 * 2; x < x1 * 2; x++) { const y = Math.round(yAt(plan.back, (x + 0.5) / 2) * 2), b = y + d * 2; a.px(`rgba(${SHADE},0.2)`, x, b, 1, 5); for (let q = 0; q < d * 2; q++) a.px(top(x, q), x, y - h * 2 + q, 1, 1); for (let q = 0; q < h * 2; q++) a.px(face(x, q), x, b - h * 2 + q, 1, 1); a.px('rgba(20,14,26,0.75)', x, b - 1, 1, 1); }
}
// Boards along the room, each its own tone, nailed, with grain and a knot now and then.
export function planks(A0, B0, bh = 14, seed = 0) {
  return (x, y) => {
    const row = Math.floor(y / bh), f = y - row * bh, off = x + H(row, seed) % 97, len = 96 + (H(row, 7) % 3) * 22, k = Math.floor(off / len), g = off - k * len, q = H(k + seed, row * 3), c = shade(q % 2 ? A0 : B0, ((q >> 4) % 5 - 2) * 0.03);
    if (f === 0) return shade(c, 0.13); if (f === bh - 1) return shade(c, -0.34); if (g >= len - 1) return shade(c, -0.42); if (g === 0) return shade(c, 0.1);
    if ((g === 3 || g === len - 5) && (f === 3 || f === bh - 5)) return shade(c, -0.45);
    for (let i = 0; i < 3; i++) { const s = H(q + i, row), sx = s % (len - 30), sl = 12 + (s >> 9) % 26; if (f === 3 + (s >> 6) % (bh - 6) && g > sx && g < sx + sl) return shade(c, i % 2 ? 0.07 : -0.11); }
    if (q % 9 === 0) { const kx = 22 + (q >> 8) % 40, r = ((g - kx) / 4) ** 2 + ((f - bh / 2) / 2.4) ** 2; if (r < 0.4) return shade(c, -0.42); if (r < 1.1) return shade(c, -0.24); }
    return c;
  };
}

/* ------------------------------------------------------------------ drawing things */
// A solid on the floor from its base's corners (art px, in order round it) and its height: the faces that look at you,
// each shaded by the way it looks, then the top. face(k 0..1 along, y down, len) => colour.
export function prism(a, base, h, top, face) {
  const cx = base.reduce((s, p) => s + p[0], 0) / base.length, cy = base.reduce((s, p) => s + p[1], 0) / base.length;
  base.forEach((p, i) => {
    const q = base[(i + 1) % base.length]; let l = p, r = q; if (l[0] > r[0]) [l, r] = [r, l]; if (r[0] - l[0] < 0.5) return;
    const mid = l[1] + (r[1] - l[1]) * (cx - l[0]) / (r[0] - l[0]), low = (l[0] + r[0]) / 2 === cx ? (l[1] + r[1]) / 2 > cy : mid > cy; if (!low) return;
    const m = (r[1] - l[1]) / (r[0] - l[0]), k = Math.max(-0.3, Math.min(0.1, m * 0.24 - 0.04)), len = Math.hypot(r[0] - l[0], r[1] - l[1]);
    for (let x = Math.round(l[0]); x < Math.round(r[0]); x++) { const t = (x + 0.5 - l[0]) / (r[0] - l[0]), y = Math.round(l[1] + (r[1] - l[1]) * t); for (let v = 0; v < h; v++) { const c = typeof face === 'function' ? face(t * len, v, len, m) : face; if (c) a.px(shade(c, k), x, y - h + v, 1, 1); } }
  });
  a.poly(base.map(([x, y]) => [x, y - h]), top);
}
export const panelled = (c, n, h, o = {}) => (u, v, len) => {      // a front of panels or drawers in one wood
  const w = len / n, g = u % w, i = Math.floor(u / w), rows = o.rows || 1, rh = (h - 6) / rows, f = (v - 4) % rh; if (v < 2) return shade(c, 0.24); if (v < 4) return shade(c, -0.36); if (v > h - 3) return shade(c, -0.45);
  if (g < 3 || g > w - 3 || f < 2 || f > rh - 2) return c; if (g < 4 || f < 3) return shade(c, -0.42); if (g > w - 4 || f > rh - 3) return shade(c, 0.12);
  if (o.knob && Math.abs(g - w / 2) < 3 && Math.abs(f - rh / 2) < 1.2) return o.knob; return shade(c, (i + (rows > 1 ? Math.floor((v - 4) / rh) : 0)) % 2 ? -0.13 : -0.17);
};
export const grain = (c, s = 1) => (x, y) => { const q = H(x >> 4, y * 3 + s); return q % 6 === 0 && (x & 15) > (q >> 5) % 8 ? shade(c, 0.09) : q % 7 === 0 && (x & 15) < 9 ? shade(c, -0.08) : c; };
export function sign(a, label, cx, y, { bg = '#1f3d46', fg = '#f6f1e2', trim = '#d9b25a', s = 2, pad = 8 } = {}) { const w = textWidth(label, s) + pad * 2, h = 5 * s + 8, x = Math.round(cx - w / 2); a.px(shade(bg, -0.6), x - 2, y - 2, w + 4, h + 4).px(trim, x - 1, y - 1, w + 2, h + 2).px(shade(trim, -0.3), x - 1, y + h, w + 2, 1).px(bg, x + 1, y + 1, w - 2, h - 2).px(shade(bg, 0.2), x + 1, y + 1, w - 2, 1); a.text(label, x + pad, y + 4, fg, s); return [x, y, w, h]; }
export const papers = (a, x, y, w, h, c = '#fbf7ea', s = 1) => { a.px('rgba(20,14,26,0.25)', x + 1, y + 1, w, h).px(shade(c, -0.18), x, y, w, h).px(c, x, y, w - 1, h - 1); for (let k = 2; k < h - 2; k += 2) a.px('#9aa0b0', x + 2, y + k, Math.max(2, w - 5 - H(k, s) % 5), 1); };
// A lantern or bulkhead lamp on a wall, and the light it gives at night.
export function wallLamp(a, x, y, c = '#d9b25a') { a.px(shade(c, -0.65), x - 6, y - 1, 12, 4).px(c, x - 5, y, 10, 2).px(shade(c, -0.65), x - 5, y + 3, 10, 15).px('#ffe2a0', x - 4, y + 4, 8, 12).px('#fff7dc', x - 3, y + 5, 3, 8).px(shade(c, -0.3), x - 1, y + 4, 1, 12).px(c, x - 5, y + 16, 10, 2).px(shade(c, -0.65), x - 5, y + 18, 10, 1); }

/* ------------------------------------------------------------------ putting things in a room */
// One canvas per key; `state` parts of a name (a board with its stars) replace the last picture of that name.
export function tex2(z, name, w, h, draw, { line = 0.34, state = '' } = {}) {
  const base = `biz_${name}_${currentSeason() === 'winter' ? 'w' : 's'}`, key = state === '' ? base : `${base}_${state}`;
  if (!z.textures.exists(key)) { const a = new Art(w * 2, h * 2); draw(a, w * 2, h * 2); if (line) a.outline(line); addArt(z.textures, key, a.c, 2); }
  return key;
}
// Stands a picture in the room. at: its top left; box: where it touches the floor (x, y, w, h), which is also what
// stops your feet, or `poly`, the corners of a base that stands at an angle. Returns { img, door, top }.
export function piece(z, name, w, h, draw, x, y, { box = null, poly = null, depth = null, state, line, solid = true } = {}) {
  const key = tex2(z, name, w, h, draw, { state, line }), part = { k: name, x, y, w, h, imgs: [] };
  if (poly) {
    const t = z.textures.get(key), n = Math.ceil(w / 8), front = polyStrips(poly, 8), low = X => { let d = -1; for (const s of front) if (X + 8 > s.x && X < s.x + s.w) d = Math.max(d, s.y + s.h); return d < 0 ? Math.max(...poly.map(p => p[1])) : d; };
    for (let i = 0; i < n; i++) { const f = `s${i}`; if (!t.has?.(f)) t.add(f, 0, i * 8, 0, Math.min(8, w - i * 8), h); part.imgs.push(z.add.image(x + i * 8, y, key, f).setOrigin(0, 0).setDepth(low(x + i * 8))); }
    part.solids = polyStrips(poly, 4);
  } else { part.imgs.push(z.add.image(x, y, key).setOrigin(0, 0).setDepth(depth ?? y + h)); part.solids = box ? [{ x: box[0], y: box[1], w: box[2], h: box[3] }] : []; }
  if (solid) for (const s of part.solids) z.solids3d.push(s); (z.roomParts = z.roomParts || []).push(part);
  part.img = part.imgs[part.imgs.length >> 1]; part.door = { x: Math.round(x + w / 2), y: y + h }; part.top = y; return part;
}
// The soft shade a thing throws to its lower right; pts: its base's corners (world units).
export function cast(z, pts, dx = 7, dy = 3, a = 0.22) { const g = z.roomShade || (z.roomShade = z.add.graphics().setDepth(-8.6)); g.fillStyle(0x1b1230, a).fillPoints(pts.map(([x, y]) => ({ x: x + dx, y: y + dy })), true); }
export const castBox = (z, [x, y, w, h], ...r) => cast(z, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], ...r);
// The people at work: those of the floor plan (floors/side) whose places in this room are given, { id: [x, y, face, 'write'] }.
export const crew = (plan, at) => plan.staff.filter(p => at[p.id]).map(p => { const [x, y, face, act, near] = at[p.id]; return { id: p.id, name: p.name, role: p.role, lines: p.lines, x, y, face, act, near }; });
const NEAR = { up: [0, 20], down: [0, 20], left: [-20, 6], right: [20, 6] };              // where you stand to talk to them
function worker(z, p) {
  const g = person(z, p.id, p.role, undefined, p.x, p.y, p.face); g.p = p; g.rest = () => playPerson(g.s, p.act || 'idle', p.face); castBox(z, [p.x - 6, p.y - 4, 12, 4], 3, 1, 0.18); g.rest(); return g;
}
export function person(z, id, title, seed, x, y, facing = 'down') {
  let spec; try { spec = A.people.lookFor(id, title, { seed }); } catch (e) { spec = null; }
  const key = ensurePerson(z, `ppl_${id.replace(/-/g, '_')}`, spec || A.people.lookFor(id, ''));
  const s = z.add.sprite(x, y, key, 0).setOrigin(0.5, 1).setDepth(y);
  s.play(`${key}_idle_${facing}`); z.addStatic(x - 5, y - 5, 10, 5); return { s, key, line: 0 };
}
// A lamp's light: small and bright at the lamp, wide and low on the floor. Both come up with the dark (side-art.js).
export function lamp(z, x, y, { floor = null, s = 0.55, col = 0xffc87a, a = 0.95 } = {}) { pool(z, x, y, s, s, { col, a }); if (floor) pool(z, floor[0], floor[1], floor[2], floor[2] * 0.6, { col: 0xffb566, a: 0.5 }); }

export const hour = () => { const d = world.darkness || 0; return d < 0.18 ? 'day' : d < 0.5 ? 'dusk' : 'night'; };
// What the windows show, drawn again when the hour turns. paint(art, hour, season)
export function view(z, id, x, y, w, h, paint) {
  const key = () => `roomview_${id}_${hour()}_${currentSeason()}`, make = k => { if (!z.textures.exists(k)) { const a = new Art(w * 2, h * 2); paint(a, hour(), currentSeason()); addArt(z.textures, k, a.c, 2); } return k; };
  for (const k of z.textures.getTextureKeys()) if (k.startsWith('roomview_') && k !== key()) z.textures.remove(k);
  const img = z.add.image(x, y, make(key())).setOrigin(0, 0).setDepth(-10.4);
  z.roomView = { img, turn() { const k = key(), old = img.texture.key; if (old === k) return false; img.setTexture(make(k)); z.textures.remove(old); return true; } };
}
// Daylight through the windows onto the floor: panes = [[x0, x1, y, length]] in world units, falling down and to the right.
export function shafts(z, panes, slope = 0.34) {
  const g = z.add.graphics().setDepth(-8.8).setBlendMode('ADD');
  for (const [x0, x1, y, len] of panes) for (const [k, a] of [[0, 0.5], [3, 0.5]]) g.fillStyle(0xffffff, a).fillPoints([{ x: x0 + k, y }, { x: x1 - k, y }, { x: x1 - k + len * slope + 5, y: y + len - k * 2 }, { x: x0 + k + len * slope, y: y + len - k * 2 }], true);
  z.roomShafts = g;
}
const DAYLIGHT = { day: [0xfff0c8, 0.17], dusk: [0xffb070, 0.15], night: [0x9fc0ff, 0.045] };
function lightRoom(z) { const g = z.roomShafts, [, a] = DAYLIGHT[hour()]; if (g) g.setAlpha(a * (currentWeather(currentSeason()).kind === 'clear' ? 1 : 0.6)); }

/* ------------------------------------------------------------------ the layout the Zone scene runs */
export function roomOf(def) {
  return {
    size: ROOM, exit: 'none', indoor: true, fit: true, staff: def.staff || [],
    setup(z) { Object.assign(z, { nightLights: null, nightK: -1, nightT: 0, roomParts: [], roomShade: null, roomView: null, roomShafts: null, roomT: 0, roomTick: 0 }); z.events?.once('shutdown', () => { z.roomParts = null; }); def.setup(z); },
    spawn: () => ({ x: CX, y: FRONT - 6, facing: 'up' }),
    ground(z) {
      def.view?.(z);
      const key = tex2(z, `${def.id}_room`, RW, RH, a => def.paint(a), { line: 0 });
      z.add.image(0, 0, key).setOrigin(0, 0).setDepth(-10); z.solids3d.push(...wallSolids(def.plan), ...(def.solids || []));
    },
    props: () => [],
    landmark(z) { def.furnish(z); lightRoom(z); },
    guide(z) { def.people(z); z.bizStaff = (def.staff || []).map(p => worker(z, p)); def.draw?.(z, 0); nightTick(z, 9); },
    refresh: z => def.refresh?.(z),
    update(z, dt) {
      if (!z.conversation) for (const g of z.bizStaff || []) if (g.busy) { g.busy = false; g.rest(); }     // back to work when you are done
      nightTick(z, dt); if ((z.roomTick -= dt) <= 0) { z.roomTick = 0.08; const turned = z.roomView?.turn(); if (turned) def.turned?.(z); lightRoom(z); if (!world.reducedMotion || turned || (z.roomStill = (z.roomStill || 0) + 1) % 120 === 0) def.draw?.(z, z.roomT); } if (!world.reducedMotion) { z.roomT += Math.min(dt, 0.1); def.move?.(z, Math.min(dt, 0.1)); }
    },
    exitCheck(z) { const p = z.player; if (p.y > RH - 5 && p.body.velocity.y > 5 && p.x > GAP.x0 && p.x < GAP.x1) z.goRoom(null, 'inside'); },
    hint: touch => def.hint(touch),
    spots: z => [...def.spots(z), ...(def.staff || []).map((p, n) => ({ kind: 'worker', n, door: { x: p.x + (p.near || NEAR[p.face])[0], y: p.y + (p.near || NEAR[p.face])[1] - 10 }, top: p.y - 34 })), { kind: 'door', door: { x: CX, y: FRONT - 18 }, top: FRONT - 30 }],
    info(z, spot) { if (spot.kind === 'worker') { const p = def.staff[spot.n]; return { title: p.name, status: p.role, cls: 'done', key: world.touch ? 'TAP TO TALK' : 'E TO TALK' }; } return spot.kind === 'door' ? { title: 'Door', status: `Back out to ${def.outside}.`, cls: 'done', key: world.touch ? 'TAP TO LEAVE' : 'E TO LEAVE' } : def.info(z, spot); },
    interact(z, spot) { if (spot.kind === 'door') { z.goRoom(null, 'inside'); return; } if (spot.kind === 'worker') { const p = def.staff[spot.n]; talkTo(z, z.bizStaff[spot.n], p.lines, 'side-worker', `${p.name}, ${p.role.toLowerCase()}`); return; } def.interact(z, spot); },
  };
}
export { NIGHT_DEPTH };
