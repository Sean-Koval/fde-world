// Bakes one company's floor plan into a picture: grounds, walls, what hangs on them, light on the floor. Also cuts the
// plan into solids for walking. Plans live in floors/plans; the format is described in docs/FLOORS.md. No Phaser here.
import { P, INK, TP, WALL_H, LOW_H, CAP_H, R, A, mix, rgba, fill, makeCanvas, MAT, matOf, hash2, hexToRgb, shadow } from './kit.js';
import { floorFn, wallFn } from './grounds.js';
import { MOUNTS } from './mounts.js';
import { PIECES } from './furniture.js';

// tiles drawn round the plan: half a big window past the walls, so the view can stay centred on you in any corner
export const MARGIN = { x: 19, top: 8, bottom: 10 };
const U = 16;                                              // world units per tile

export function parsePlan(plan) {
  const rows = plan.map, H = rows.length, W = Math.max(...rows.map(r => r.length));
  const at = (x, y) => (y < 0 || y >= H || x < 0 || x >= W ? ' ' : rows[y][x] || ' ');
  const wall = (x, y) => at(x, y) === '#', open = (x, y) => { const k = at(x, y); return k !== '#' && k !== ' '; };
  const isV = (x, y) => wall(x, y) && !wall(x - 1, y) && !wall(x + 1, y);
  const cells = [];                                        // horizontal walls, column by column
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
    if (!wall(x, y) || isV(x, y) || (y > 0 && wall(x, y - 1) && !isV(x, y - 1))) continue;
    let b = y; while (wall(x, b + 1) && !isV(x, b + 1)) b++;
    const below = at(x, b + 1);
    cells.push({ x, y0: y, y1: b, low: below === ' ', style: below });
  }
  // Where two roofs step, one column belongs to both bands: cut it in two, so each face carries on to the corner.
  for (const c of [...cells]) { if (c.low || c.y1 - c.y0 < 2) continue; const q = cells.find(k => Math.abs(k.x - c.x) === 1 && k.y0 === c.y0 && k.y1 === c.y0 + 1 && !k.low); if (q && at(c.x + (c.x - q.x), c.y0) === ' ') { cells.push({ ...c, y0: Math.max(c.y1 - 1, c.y0 + 1), step: true }); c.y1 = c.y0 + 1; c.style = '#'; c.under = true; } }
  // A wall column under another wall (a side wall meeting it) takes its look from the nearest room along the band.
  for (const c of cells) if (c.style === '#') { for (let k = 1; k < W; k++) { const l = cells.find(q => q.x === c.x - k && q.y1 === c.y1 && q.style !== '#' && q.style !== ' '), r = cells.find(q => q.x === c.x + k && q.y1 === c.y1 && q.style !== '#' && q.style !== ' '); if (l || r) { c.style = (l || r).style; break; } } }
  // The front wall stepping forward: the corner over the side wall is the front wall's end, not a back wall.
  for (const c of cells) if (!c.low && c.y1 === c.y0 && isV(c.x, c.y1 + 1) && cells.some(q => Math.abs(q.x - c.x) === 1 && q.y1 === c.y1 && q.low)) c.low = true;
  const vs = [];                                           // side walls, thin, cut low
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (isV(x, y) && !(y > 0 && isV(x, y - 1))) { let b = y; while (isV(x, b + 1)) b++; vs.push({ x, y0: y, y1: b, top: wall(x, y - 1), bottom: wall(x, b + 1), outer: !open(x - 1, y) || !open(x + 1, y) }); }
  return { W, H, at, wall, open, isV, cells, vs };
}

// Solid rectangles in world units (16 to a tile), before furniture.
export function wallSolids(g) {
  const out = [], done = new Set();
  for (const c of g.cells) {
    const k = c.x + ':' + c.y0; if (done.has(k)) continue;
    let x1 = c.x; const same = x => g.cells.find(q => q.x === x && q.y0 === c.y0 && q.y1 === c.y1 && q.low === c.low);
    while (same(x1 + 1)) { x1++; done.add(x1 + ':' + c.y0); }
    out.push({ x: c.x * U, y: c.y0 * U - (c.low ? 0 : CAP_H / 2), w: (x1 - c.x + 1) * U, h: (c.y1 - c.y0 + 1) * U + (c.low ? 0 : CAP_H / 2) });
  }
  for (const v of g.vs) out.push({ x: v.x * U + 4, y: v.y0 * U, w: 8, h: (v.y1 - v.y0 + 1) * U });
  return out;
}
export function pieceSolid(p, x, y, o = {}) {
  if (p.solid === false) return null;
  const s = p.solid || [0, p.fd > 1 ? 0.35 : 0.3, p.fw, p.fd > 1 ? p.fd - 0.4 : 0.65];
  const k = (o.w || p.fw) / p.fw;
  return { x: (x + s[0] * k) * U + 1, y: (y + s[1]) * U, w: s[2] * k * U - 2, h: s[3] * U };
}

// Does this thing stand outdoors: off the plan, or in a room with no roof?
export function offPlan(g, n, x, y, o = {}, rooms = null) { const p = PIECES[n], k = g.at(Math.floor(x + (o.w || p.fw) / 2), Math.floor(y + (o.h || p.fd) / 2)); return k === ' ' || !!rooms?.[k]?.out; }

const PX = new Map(), ONE = new Uint8ClampedArray(4), ONE32 = new Uint32Array(ONE.buffer); // a colour as one number, in this machine's byte order
const pxOf = k => { let v = PX.get(k); if (v === undefined) { ONE.set([...hexToRgb(k), 255]); PX.set(k, v = ONE32[0]); } return v; };
const CAP = { b: '#54506a', l: '#6f6a86', h: '#918caa', d: '#383449', o: INK };
function capH(c, x, y, w) { R(c, CAP.o, x, y, w, 1); R(c, CAP.h, x, y + 1, w, 1); R(c, CAP.l, x, y + 2, w, 3); R(c, CAP.b, x, y + 5, w, CAP_H - 7); R(c, CAP.d, x, y + CAP_H - 2, w, 1); R(c, CAP.o, x, y + CAP_H - 1, w, 1); }

// ---- daylight indoors. Each kind of light has a few flat steps: the shade along the walls, the light where people work, the
// warmth round a lamp, the sun under a window. They are worked out together as one picture and laid over the floor and its
// rugs, so where two pools meet they join instead of adding up. Rooms with no roof get none. Costs nothing once baked.
const EDGE = 0, WORK = 2, WARM = 4, SUN = 6;               // two bits each: 0 none, up to 3 steps
const DESK = /^(desk|workbench)|desk/, AT_WORK = new Set(['type', 'write', 'read', 'phone', 'sittalk', 'cross', 'talk', 'listen', 'point']);
// Is this floor pale or dark, 0..1? Pale floors show light by the shade beside it, dark ones by the light itself.
const PALE = new Map();
function paleOf(name) { let v = PALE.get(name); if (v === undefined) { const fn = floorFn(name); v = 0; for (let i = 0; i < 40; i++) { const [r, q, b] = hexToRgb(fn(5 + i * 7, 9 + i * 11)); v += (r * 0.3 + q * 0.59 + b * 0.11) / 255 / 40; } PALE.set(name, v); } return v; }
// One number per mix of steps: the flat colour to lay over the floor there.
function lightTable(pale, o) {
  const T = new Uint32Array(256), M = new Float32Array(1024), one = new Uint8ClampedArray(4), n32 = new Uint32Array(one.buffer), k = o.day, ink = hexToRgb(P.u0), cream = hexToRgb(P.c4), warm = hexToRgb(P.y2);
  const sun = hexToRgb(o.grey ? P.u4 : o.dusk ? P.o3 || P.y2 : pale > 0.62 ? mix(P.y3, P.y2, 0.2) : P.y3), sunA = (o.grey ? [0, 0.06, 0.09, 0.12] : pale > 0.62 ? [0, 0.15, 0.25, 0.34] : [0, 0.09, 0.15, 0.21]).map(a => a * Math.max(o.day, 0.45));
  const edgeA = pale > 0.62 ? [0.035, 0.08, 0.135] : pale > 0.3 ? [0.02, 0.085, 0.16] : [0, 0.12, 0.22], workA = pale > 0.62 ? [0, 0.04, 0.09] : pale > 0.3 ? [0, 0.05, 0.095] : [0, 0.035, 0.065], warmA = pale > 0.62 ? [0, 0.12, 0.22] : [0, 0.07, 0.13];
  for (let i = 0; i < 256; i++) {
    const e = (i >> EDGE) & 3, w = (i >> WORK) & 3, l = (i >> WARM) & 3, q = (i >> SUN) & 3; let r = 0, g = 0, b = 0, a = 0;
    const lay = (col, t) => { r = r * (1 - t) + col[0] * t; g = g * (1 - t) + col[1] * t; b = b * (1 - t) + col[2] * t; a = a * (1 - t) + t; };
    lay(ink, (edgeA[Math.min(e, 2)] * (w > 1 || q ? 0.1 : w || l ? 0.5 : 1)) * k); lay(cream, (workA[Math.min(w, 2)]) * k); lay(warm, warmA[Math.min(l, 2)] * Math.max(k, 0.5)); lay(sun, sunA[q]);
    if (e === 3) { M[i * 4 + 3] = 1; continue; }               // lit already
    M[i * 4] = r; M[i * 4 + 1] = g; M[i * 4 + 2] = b; M[i * 4 + 3] = 1 - a;
    if (a > 0.004) { one[0] = r / a; one[1] = g / a; one[2] = b / a; one[3] = a * 255; T[i] = n32[0]; }
  }
  return { lay: T, mul: M, seen: new Map() };                 // lay: over a picture; mul: worked into a colour
}
const litSet = (T, k) => { const a = new Uint32Array(256); T.seen.set(k, a); return a; };
function litPx(T, k, of, i) { const [r, g, b] = hexToRgb(k), m = T.mul, n = m[i * 4 + 3]; ONE[0] = r * n + m[i * 4]; ONE[1] = g * n + m[i * 4 + 1]; ONE[2] = b * n + m[i * 4 + 2]; ONE[3] = 255; return (of[i] = ONE32[0]); }
function dayLight(g, plan, room, o) {
  const W = g.W * TP, H = g.H * TP, L = new Uint8Array(W * H), rows = new Map(), indoors = k => k !== ' ' && k !== '#' && !room(k).out;
  // what each room's floor covers, row of tiles by row of tiles: pairs of x. A thin side wall's tile is half each room's.
  const span = (k, y, a, b) => { let r = rows.get(k); if (!r) rows.set(k, r = Array.from({ length: g.H }, () => [])); const q = r[y]; if (q.length && q[q.length - 1] === a) q[q.length - 1] = b; else q.push(a, b); };
  for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) {
    const k = g.at(x, y); if (indoors(k)) span(k, y, x * TP, x * TP + TP);
    else if (g.isV(x, y)) { const l = g.at(x - 1, y), r = g.at(x + 1, y); if (indoors(l)) span(l, y, x * TP, x * TP + 16); if (indoors(r)) span(r, y, x * TP + 16, x * TP + TP); }
  }
  const row = (k, y, x0, x1, sh, lv) => { // work goes on first, its lower step before its upper one, so it can be set straight
    if (y < 0 || y >= H) return; const q = rows.get(k)?.[(y / TP) | 0]; if (!q) return; x0 |= 0; x1 |= 0;
    for (let i = 0; i < q.length; i += 2) { const a = Math.max(q[i], x0), b = Math.min(q[i + 1], x1); if (b <= a) continue; if (sh === WORK) { L.fill(lv << WORK, y * W + a, y * W + b); continue; } for (let p = y * W + a, e = y * W + b; p < e; p++) { const v = (L[p] >> sh) & 3; if (v < lv) L[p] += (lv - v) << sh; } }
  };
  const block = (k, x, y, w, h, lv) => {
    for (let e = Math.min(H, y + h); y < e;) { const ty = (y / TP) | 0, to = Math.min(e, (ty + 1) * TP), q = rows.get(k)[ty]; for (let i = 0; i < q.length; i += 2) { const a = Math.max(q[i], x), b = Math.min(q[i + 1], x + w); if (b > a) for (let j = y; j < to; j++) for (let p = j * W + a, z = j * W + b; p < z; p++) { const v = L[p]; if ((v & 3) < lv) L[p] = (v & 252) | lv; } } y = to; }
  };
  const pool = (cx, cy, rx, ry, sh, lv, n = 2) => { const k = g.at((cx / TP) | 0, (cy / TP) | 0); if (!indoors(k)) return; for (let y = -ry; y < ry; y++) { const t = (y + 0.5) / ry, w = Math.round(rx * (n === 2 ? Math.sqrt(1 - t * t) : Math.pow(1 - Math.pow(Math.abs(t), n), 1 / n))); row(k, Math.round(cy) + y, Math.round(cx) - w, Math.round(cx) + w, sh, lv); } };
  // where people work: over whoever sits, writes or serves there, and a little over every desk
  const seen = (q, act) => { const dx = q.face === 'left' ? -18 : q.face === 'right' ? 18 : 0, dy = q.face === 'down' ? 14 : q.face === 'up' ? -26 : -6; const X = q.x * TP + dx, Y = q.y * TP + dy; at.push([X, Y, act]); }, at = [], desks = [];
  for (const q of Object.values(plan.people || {})) seen(q, true);
  for (const q of plan.staff || []) if (!q.walk && q.work) seen(q, true);
  for (const q of plan.extras || []) { const e = Array.isArray(q) ? { x: q[0], y: q[1], face: q[2], do: q[3] } : q; if (!e.do || AT_WORK.has(e.do)) seen({ ...e, face: e.face || 'up' }, !e.do || e.do === 'type' || e.do === 'write'); }
  for (const [n, x, y, q = {}] of plan.items || []) {
    const p = PIECES[n]; if (!p || p.flat) continue; const w = (q.w || p.fw) * TP, base = (y + (q.h || p.fd)) * TP;
    if (DESK.test(n) && !at.some(([a, b]) => Math.abs(a - x * TP - w / 2) < w / 2 + 40 && Math.abs(b - base) < 70)) desks.push([x * TP + w / 2, base - 8, (w >> 1) + 50]);
  }
  for (const [X, Y, w] of desks) pool(X, Y, w, 62, WORK, 1, 3); for (const [X, Y] of at) pool(X, Y, 118, 78, WORK, 1, 3); for (const [X, Y, act] of at) if (act) pool(X, Y, 82, 50, WORK, 2, 3);
  // along the walls: a wide quiet step and a narrow deeper one, the corners rounded off
  const low = new Set(); for (const q of g.cells) if (q.low) low.add(q.x + q.y0 * g.W);
  for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) {
    const k = g.at(x, y); if (!indoors(k)) continue; const X = x * TP, Y = y * TP, l = g.wall(x - 1, y), r = g.wall(x + 1, y), t = g.wall(x, y - 1), b = g.wall(x, y + 1), foot = b && !g.isV(x, y + 1) ? Y + TP - (low.has(x + (y + 1) * g.W) ? 0 : CAP_H) : 0;
    if (l) { block(k, X - 9, Y, 27, TP, 1); block(k, X - 9, Y, 14, TP, 2); }
    if (r) { block(k, X + TP - 18, Y, 27, TP, 1); block(k, X + TP - 5, Y, 14, TP, 2); }
    if (t && !g.isV(x, y - 1)) { block(k, X, Y, TP, 26, 1); block(k, X, Y, TP, 14, 2); }
    if (foot) { block(k, X, foot - 16, TP, 40, 1); block(k, X, foot - 5, TP, 28, 2); }
    if ((l || r) && ((t && !g.isV(x, y - 1)) || foot)) for (let i = 0; i < 16; i++) { const w = Math.round(16 - Math.sqrt(256 - (16 - i) * (16 - i))); for (const [on, yy] of [[t && !g.isV(x, y - 1), Y + 26 + i], [foot, foot - 17 - i]]) if (on) { if (l) row(k, yy, X + 18, X + 18 + w, EDGE, 1); if (r) row(k, yy, X + TP - 18 - w, X + TP - 18, EDGE, 1); } }
  }
  for (const [n, x, y, q = {}] of plan.items || []) {
    const p = PIECES[n]; if (!p || p.flat || !(p.glow || q.lamp)) continue; const w = (q.w || p.fw) * TP, base = (y + (q.h || p.fd)) * TP;
    // lamps: a small warm pool on the floor round them, by day too
    const lit = p.glow ? [x * TP + p.glow[0], p.glow[1] > 0 ? y * TP + 2 * p.glow[1] : base - 6, p.glow[2]] : q.lamp ? [x * TP + w - 28, base - 2, 0.8] : null;
    if (lit) { const [X, Y, k] = lit; pool(X, Y, Math.round(56 * k), Math.round(34 * k), WARM, 1); pool(X, Y, Math.round(34 * k), Math.round(20 * k), WARM, 2); }
  }
  for (const [n, x, y] of plan.walls || []) { const m = MOUNTS[n]; if (!m?.lamp) continue; const X = x * TP + m.w / 2, Y = (y + 2) * TP + 2; pool(X, Y, 40, 26, WARM, 1); pool(X, Y, 24, 15, WARM, 2); }
  // the sun through each window, two panes of it, leaning; three steps, fainter further in
  for (const [x0, y0, w] of o.beams) for (let k = 0; k < o.long; k++) {
    const xs = x0 + Math.round(k * o.lean), r = g.at(Math.floor((xs + w / 2) / TP), Math.floor((y0 + k) / TP)); if (!indoors(r)) break; if (!o.grey && Math.abs(k - o.long * 0.46) < 1.5) continue;
    const lv = k < o.long * 0.46 ? 3 : k < o.long * 0.76 ? 2 : 1; row(r, y0 + k, xs, xs + (w >> 1) - 2, SUN, lv); row(r, y0 + k, xs + (w >> 1) + 2, xs + (w >> 1) * 2, SUN, lv);
  }
  const tables = new Map(), tableOf = k => { const pale = paleOf(room(k).floor); let T = tables.get(pale); if (!T) tables.set(pale, T = lightTable(pale, o)); return T; };
  return {
    steps: L, tone: tableOf,
    // over the rugs and mats, each spot once. They share one picture, one under the other.
    over(c) {
      const list = []; let mw = 0, mh = 0;
      for (const [n, x, y, q = {}] of plan.items || []) {
        const p = PIECES[n]; if (!p?.flat || !indoors(g.at((x + (q.w || p.fw) / 2) | 0, (y + (q.h || p.fd) / 2) | 0))) continue;
        const X = Math.max(0, Math.round(x * TP)), Y = Math.max(0, Math.round(y * TP)), w = Math.min(W - X, (q.w || p.fw) * TP | 0), h = Math.min(H - Y, (q.h || p.fd) * TP | 0); if (w > 0 && h > 0) { list.push([X, Y, w, h, mh]); mw = Math.max(mw, w); mh += h; }
      }
      if (!list.length) return; const [cv, k] = makeCanvas(mw, mh), img = k.createImageData(mw, mh), d = new Uint32Array(img.data.buffer);
      for (const [X, Y, w, h, at] of list) for (let j = 0; j < h; j++) for (let ty = ((Y + j) / TP) | 0, a = 0; a < w;) { const e = Math.min(w, (((X + a) / TP | 0) + 1) * TP - X), r = g.at((X + a) / TP | 0, ty); if (indoors(r)) { const T = tableOf(r).lay; for (let i = a, o = (Y + j) * W + X + a; i < e; i++, o++) { d[(at + j) * mw + i] = T[L[o]]; L[o] = 3; } } a = e; }
      k.putImageData(img, 0, 0); for (const [X, Y, w, h, at] of list) c.drawImage(cv, 0, at, w, h, X, Y, w, h);
    },
  };
}

// env: { night 0..1,
//   sky?: { hour, dusk, weather }   what the light through the windows is like
//   around?: canvas                 the real ground all round (floors/outside.js), the size of the picture
//   garden?: { floor: 1 }           floors that `around` has already painted
//   lawn?: canvas                   or a patch of ground to repeat; plant?(c, g, taken) puts trees on what is left
//   wear?(canvas)                   weather on what stands outdoors: rooms marked `out`, things off the plan
//   view?: true }                   leave the glass open: the scene hangs the live view behind it (result.glass says where)
export function bakeFloor(plan, env = {}) {
  const g = parsePlan(plan), night = env.night || 0, day = Math.max(0, 1 - night * 1.4);
  const ox = MARGIN.x * TP, oy = MARGIN.top * TP, CW = (g.W + 2 * MARGIN.x) * TP, CH = (g.H + MARGIN.top + MARGIN.bottom) * TP;
  const [cv, c] = makeCanvas(CW, CH); c.translate(ox, oy);
  const put = (fn, x, y, w, h) => fill(c, x, y, w, h, fn, ox, oy);
  const room = k => plan.rooms[k] || Object.values(plan.rooms)[0], natural = k => !!env.around && !!env.garden?.[plan.rooms[k]?.floor]; // its ground is already there

  // outside: paving in front, planting round the sides
  const gd = MAT[plan.outside?.ground || 'steel'], lawn = [mix(P.g1, P.g2, 0.3), mix(P.g1, P.g2, 0.42)], shade = k => mix(k, P.u0, night * 0.55);
  if (!env.lawn && !env.around) put((x, y) => { // the season's own lawn covers all of this
    const ty = Math.floor(y / TP);
    if (ty >= g.H) { const lx = ((x % 48) + 48) % 48, row = Math.floor(y / 24), ly = y - row * 24, l = (lx + (row & 1) * 24) % 48; if (ty >= g.H + 3) return shade(P.s0); return shade(!l || !ly ? gd.s : ly === 1 || l === 1 ? gd.l : hash2(x, y) % 31 === 0 ? gd.s : mix(gd.b, gd.l, 0.35)); }
    const h = hash2(x >> 3, y >> 3), tx = ((x % 8) + 8) % 8, ty8 = ((y % 8) + 8) % 8, tuft = h % 5 === 0 && ty8 > 2 && ty8 < 6 && (tx === 2 + (h >> 4) % 3 || (tx === 4 + (h >> 4) % 3 && ty8 > 3)); return shade(tuft ? mix(P.g2, P.g3, 0.35) : lawn[hash2(x >> 5, y >> 4) & 1]);
  }, -ox, -oy, CW, CH);
  if (env.lawn) { c.fillStyle = c.createPattern(env.lawn, 'repeat'); c.fillRect(-ox, -oy, CW, CH); }
  if (env.around) c.drawImage(env.around, -ox, -oy);

  // light through the windows, thrown on the floor under them: it leans with the sun, reddens at dusk, goes flat and grey
  // under cloud, and after dark is only the street lamps' glow
  const sky = env.sky || { hour: 10, dusk: 0, weather: 'clear' }, grey = sky.weather !== 'clear', lamp = night > 0.6;
  const lean = grey || lamp ? 0 : Math.max(-0.75, Math.min(0.75, (12.6 - sky.hour) * 0.16)), beam = P.y2, force = 0.07, long = lamp ? 40 : grey ? 48 : 74;
  const beams = []; for (const [n, x, y] of plan.walls || []) { const m = MOUNTS[n]; if (m?.light) beams.push([Math.round(x * TP) + 4, (y + 2) * TP, m.light - 8]); }
  const light = lamp ? null : dayLight(g, plan, room, { beams, lean, long, grey, dusk: sky.dusk > 0.4, day });
  // floors, each tile from its room; a thin wall's tile is shared by the rooms beside it. Painted a row
  // of tiles at a time on one strip, with the daylight already in it, and laid down room by room.
  const PW = g.W * TP, strip = c.createImageData(PW, TP), fd = new Uint32Array(strip.data.buffer), lay = (x, y, w, h) => c.putImageData(strip, ox, oy + y, x, 0, w, h);
  // what a wall's top will cover needs no floor: the foot of a row above a back wall, the middle of a side wall
  const back = new Set(); for (const q of g.cells) if (!q.low) back.add(q.x + q.y0 * g.W);
  const hides = (a, b, y) => { for (let x = a; x < b; x++) if (!back.has(x + (y + 1) * g.W)) return false; return true; };
  const paint = (key, x0, y0, w, h = TP) => {
    const fn = floorFn(room(key).floor); let last = null, px = 0;
    if (!light || room(key).out) { for (let y = y0; y < y0 + h; y++) for (let x = x0, i = (y - y0) * PW + x0; x < x0 + w; x++, i++) { const k = fn(x, y); if (k !== last) { last = k; px = pxOf(k); } fd[i] = px; } lay(x0, y0, w, h); return; }
    const L = light.steps, T = light.tone(key); let of = null; // a colour and a step make one number, worked out once
    for (let y = y0, i = x0; y < y0 + h; y++, i += PW - w) for (let x = x0, j = y * PW + x0; x < x0 + w; x++, i++, j++) { const k = fn(x, y), l = L[j]; if (k !== last) { last = k; of = T.seen.get(k) || litSet(T, k); } fd[i] = of[l] || litPx(T, k, of, l); }
    lay(x0, y0, w, h);
  };
  for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) {
    const k = g.at(x, y); if (k === ' ' || natural(k)) continue;
    if (k !== '#') { let n = x + 1; while (n < g.W && g.at(n, y) === k) n++; paint(k, x * TP, y * TP, (n - x) * TP, hides(x, n, y) ? TP - CAP_H : TP); x = n - 1; continue; }
    if (g.isV(x, y)) for (const [sx, q] of [[0, g.at(x - 1, y)], [16, g.at(x + 1, y)]]) if (natural(q)) continue; else if (q !== ' ' && q !== '#') { const mid = g.isV(x, y - 1) && g.isV(x, y + 1); paint(q, x * TP + sx + (mid && sx ? 6 : 0), y * TP, mid ? 10 : 16); } else if (q === '#') R(c, INK, x * TP + sx, y * TP, 16, TP);
  }
  // thresholds where one floor meets another
  for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) if (g.open(x, y)) {
    const a = room(g.at(x, y)), d = g.open(x, y + 1) && room(g.at(x, y + 1)), r = g.open(x + 1, y) && room(g.at(x + 1, y));
    if (d && d.floor !== a.floor && !(natural(g.at(x, y)) && natural(g.at(x, y + 1)))) { R(c, P.w1, x * TP, (y + 1) * TP - 2, TP, 5); R(c, P.w4, x * TP, (y + 1) * TP - 1, TP, 2); }
    if (r && r.floor !== a.floor) { R(c, P.w1, (x + 1) * TP - 2, y * TP, 5, TP); R(c, P.w4, (x + 1) * TP - 1, y * TP, 2, TP); }
  }
  if (env.plant) env.plant(c, g, (x, y) => (plan.items || []).some(([n, a, b, o = {}]) => { const p = PIECES[n]; return p && x + 1 > a && x < a + (o.w || p.fw) && y + 1 > b && y - 1 < b + (o.h || p.fd); }));
  // flat things: rugs, mats
  for (const [n, x, y, o = {}] of plan.items || []) { const p = PIECES[n]; if (!p || !p.flat) continue; const w = (o.w || p.fw) * TP, h = (o.h || p.fd) * TP;
    if (env.wear && offPlan(g, n, x, y, o)) { const [k, q] = makeCanvas(w, h); p.draw(q, w, h, o); c.drawImage(env.wear(k), Math.round(x * TP), Math.round(y * TP)); continue; }
    c.save(); c.translate(Math.round(x * TP), Math.round(y * TP)); p.draw(c, w, h, o); c.restore(); }

  // rooms with no roof get the weather too
  if (env.wear) for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) if (g.open(x, y) && room(g.at(x, y)).out && !natural(g.at(x, y))) { const [k, q] = makeCanvas(TP, TP); q.drawImage(cv, x * TP + ox, y * TP + oy, TP, TP, 0, 0, TP, TP); c.drawImage(env.wear(k), x * TP, y * TP); }
    else if (env.wear && g.isV(x, y)) for (const [sx, k0] of [[0, g.at(x - 1, y)], [16, g.at(x + 1, y)]]) if (k0 !== ' ' && k0 !== '#' && room(k0).out && !natural(k0)) { const [k, q] = makeCanvas(16, TP); q.drawImage(cv, x * TP + sx + ox, y * TP + oy, 16, TP, 0, 0, 16, TP); c.drawImage(env.wear(k), x * TP + sx, y * TP); }
  if (light) light.over(c); // the same light on the rugs
  else for (const [x0, y0, w] of beams) for (let k = 0; k < long; k++) { if (!g.open(Math.floor((x0 + w / 2) / TP), Math.floor((y0 + k) / TP))) break; const a = force * (1 - k / (long * 1.4)); A(c, beam, a, x0, y0 + k, (w >> 1) - 2, 1); A(c, beam, a, x0 + (w >> 1) + 2, y0 + k, (w >> 1) - 2, 1); }
  // the room's own shade: under the back walls and beside the side walls
  for (const q of g.cells) if (!q.low && g.open(q.x, q.y1 + 1)) { const y = (q.y1 + 1) * TP; A(c, INK, 0.3, q.x * TP, y, TP, 3); A(c, INK, 0.18, q.x * TP, y + 3, TP, 4); A(c, INK, 0.08, q.x * TP, y + 7, TP, 6); }
  for (const v of g.vs) for (let y = v.y0; y <= v.y1; y++) { if (g.open(v.x + 1, y)) { A(c, INK, 0.26, v.x * TP + 23, y * TP, 4, TP); A(c, INK, 0.12, v.x * TP + 27, y * TP, 6, TP); } if (g.open(v.x - 1, y)) A(c, INK, 0.12, v.x * TP + 5, y * TP, 4, TP); }

  // back walls: face, then cap
  const faces = g.cells.filter(q => !q.low).map(q => ({ x: q.x, y1: q.y1, wall: room(q.style).wall || 'plaster' })).sort((a, b) => a.y1 - b.y1 || a.x - b.x);
  for (let i = 0; i < faces.length;) { const f = faces[i]; let n = 1; while (faces[i + n]?.y1 === f.y1 && faces[i + n].x === f.x + n && faces[i + n].wall === f.wall) n++; const fy = (f.y1 - 1) * TP, fn = wallFn(f.wall, WALL_H); put((x, y) => fn(x, y - fy), f.x * TP, fy, n * TP, WALL_H); i += n; }
  for (const q of g.cells) if (!q.low) { const solid = q.y1 - q.y0 - 1; if (solid > 0) R(c, CAP.d, q.x * TP, q.y0 * TP, TP, solid * TP); }
  for (const q of g.cells) if (!q.low) {                     // corners and ends read as edges
    const n = dx => g.cells.find(k => k.x === q.x + dx && !k.low && k.y1 === q.y1), fy = (q.y1 - 1) * TP;
    if (!n(-1)) { R(c, INK, q.x * TP, fy, 1, WALL_H); A(c, P.white, 0.25, q.x * TP + 1, fy, 2, WALL_H); }
    if (!n(1)) { R(c, INK, (q.x + 1) * TP - 1, fy, 1, WALL_H); A(c, INK, 0.25, (q.x + 1) * TP - 5, fy, 4, WALL_H); }
  }
  const lamps = [], screens = [], glass = [];
  const pane = (k, x, y, w, h) => { const t = k.getTransform(); glass.push({ x: t.e + x, y: t.f + y, w, h }); };
  const hole = env.view ? (k, x, y, w, h) => { k.clearRect(x, y, w, h); pane(k, x, y, w, h); } : null;
  for (const [n, x, y, o = {}] of plan.walls || []) {
    const m = MOUNTS[n]; if (!m) continue; const px = Math.round(x * TP), py = y * TP + (o.y ?? m.y);
    c.save(); c.translate(px, py); m.draw(c, o, { ...env, night, hole, glass: pane }); c.restore();
    if (m.lamp) lamps.push([(px + m.w / 2) / 2, (py + 6) / 2]); if (m.glow) screens.push([px / 2, py / 2, m.w / 2, m.h / 2]);
  }
  for (const q of g.cells) if (!q.low) capH(c, q.x * TP, q.y0 * TP - CAP_H, TP);
  // the front wall: cut low, its outer face below it
  for (const q of g.cells) if (q.low) {
    const x = q.x * TP, y = (q.y1 + 1) * TP - LOW_H - CAP_H + 6, m = matOf(plan.outside?.wall || 'brick'), fn = wallFn({ up: plan.outside?.wall || 'brick', pat: plan.outside?.pat || 'brick', wains: 'none', rail: 'steel' });
    for (let k = q.y0; k <= q.y1; k++) { const f = g.at(q.x, k - 1); if (k === q.y0 && f !== ' ' && f !== '#') put(floorFn(room(f).floor), x, k * TP, TP, Math.max(0, y - k * TP)); }
    if (!g.cells.some(k => k.low && k.x === q.x - 1 && k.y1 === q.y1)) { let n = 1; while (g.cells.some(k => k.low && k.x === q.x + n && k.y1 === q.y1)) n++; put((px, py) => fn(px, 10 + (py - y) % 18), x, y + CAP_H, n * TP, LOW_H); }
    capH(c, x, y, TP); R(c, m.o, x, y + CAP_H + LOW_H - 1, TP, 1); A(c, INK, 0.35, x, y + CAP_H + LOW_H, TP, 4); A(c, INK, 0.16, x, y + CAP_H + LOW_H + 4, TP, 5);
  }
  // side walls: a cap down the screen; a free end shows its cut face
  for (const v of g.vs) {
    // A wall under it is met at its cap: a back wall's stands above its tile, the front wall's sits lower down.
    const lowEnd = v.bottom && g.cells.find(q => q.low && q.x === v.x && q.y0 === v.y1 + 1);
    const x = v.x * TP + 9, w = 14, y0 = v.top ? v.y0 * TP - 2 : v.y0 * TP - LOW_H, y1 = lowEnd ? (lowEnd.y1 + 1) * TP - LOW_H - CAP_H + 7 : (v.y1 + 1) * TP + (v.bottom ? -CAP_H + 1 : -LOW_H);
    drawV(c, x, y0, w, y1 - y0, v.bottom);
  }
  return { canvas: cv, g, lamps, screens, glass, ox: ox / 2, oy: oy / 2 };
}
function drawV(c, x, y, w, h, bottom) {
  R(c, CAP.o, x, y, w, h); R(c, CAP.b, x + 1, y, w - 2, h); R(c, CAP.h, x + 1, y, 1, h); R(c, CAP.l, x + 2, y, 4, h); R(c, CAP.d, x + w - 2, y, 1, h);
  if (!bottom) { R(c, CAP.o, x, y + h - 1, w, LOW_H + 1); R(c, P.c3, x + 1, y + h, w - 2, LOW_H - 1); R(c, P.c4, x + 1, y + h, 2, LOW_H - 1); R(c, P.c1, x + 1, y + h + LOW_H - 6, w - 2, 5); R(c, P.c2, x + w - 4, y + h, 3, LOW_H - 6); A(c, INK, 0.25, x + 2, y + h + LOW_H, w, 3); }
}
// The piece of a side wall that rises in front of the opening above it: a sprite, so people pass behind it.
export function wallTops(g) { return g.vs.filter(v => !v.top).map(v => { const [cv, c] = makeCanvas(14, LOW_H); drawV(c, 0, 0, 14, LOW_H, true); R(c, CAP.o, 0, 0, 14, 1); return { canvas: cv, x: v.x * U + 4.5, y: v.y0 * U - LOW_H / 2, depth: v.y0 * U }; }); }
// The header over a doorway in a back wall: a sprite in front of whoever walks through. Doorways are the gaps in a band.
export function doorHeads(g) {
  const out = [];
  const rows = new Map(); for (const q of g.cells) if (!q.low) { const k = q.y1; if (!rows.has(k)) rows.set(k, []); rows.get(k).push(q.x); }
  for (const [y1, xs] of rows) { xs.sort((a, b) => a - b); for (let i = 1; i < xs.length; i++) { const gap = xs[i] - xs[i - 1] - 1; if (gap > 0 && gap < 6 && g.open(xs[i - 1] + 1, y1)) out.push({ x: xs[i - 1] + 1, w: gap, y1 }); } }
  return out;
}
export function doorHeadArt(w, m0 = 'oak') {
  const m = matOf(m0), W = w * TP + 12, [cv, c] = makeCanvas(W, WALL_H + CAP_H);
  capH(c, 0, 0, W); R(c, m.o, 0, CAP_H, W, 11); R(c, m.l, 1, CAP_H + 1, W - 2, 3); R(c, m.h, 1, CAP_H + 1, W - 2, 1); R(c, m.b, 1, CAP_H + 4, W - 2, 6);
  for (const x of [0, W - 7]) { R(c, m.o, x, CAP_H, 7, WALL_H); R(c, m.b, x + 1, CAP_H + 1, 5, WALL_H - 2); R(c, m.h, x + 1, CAP_H + 1, 1, WALL_H - 2); R(c, m.s, x + 5, CAP_H + 2, 1, WALL_H - 3); }
  A(c, INK, 0.3, 7, CAP_H + 11, W - 14, 5);
  return cv;
}
const BARE = { law_column: 3, law_tree: 10, goods_boots: 3, grid_gen: 3, money_stack: 3 }; // drawn without a shadow where they touch the floor
export function pieceCanvas(name, o = {}) {
  const p = PIECES[name]; if (!p) return null; const w = (o.w || p.fw) * TP, d = (o.h || p.fd) * TP, pad = 8, [cv, c] = makeCanvas(w + 2 * pad, d + p.rise + 12 + pad);
  c.translate(pad, p.rise + 12); if (BARE[name]) shadow(c, BARE[name], d - 6, w - 2 * BARE[name] - 1, 7); p.draw(c, w, d, o); return { canvas: cv, dx: -pad, dy: -(p.rise + 12), w: w + 2 * pad, h: d + p.rise + 12 + pad };
}
