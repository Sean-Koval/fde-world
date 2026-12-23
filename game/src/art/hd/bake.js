// Bakes one company's floor plan into a picture: grounds, walls, what hangs on them, light on the floor. Also cuts the
// plan into solids for walking. Plans live in floors/plans; the format is described in docs/FLOORS.md. No Phaser here.
import { P, INK, TP, WALL_H, LOW_H, CAP_H, R, A, mix, rgba, fill, makeCanvas, MAT, matOf, hash2 } from './kit.js';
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

const CAP = { b: '#54506a', l: '#6f6a86', h: '#918caa', d: '#383449', o: INK };
function capH(c, x, y, w) { R(c, CAP.o, x, y, w, 1); R(c, CAP.h, x, y + 1, w, 1); R(c, CAP.l, x, y + 2, w, 3); R(c, CAP.b, x, y + 5, w, CAP_H - 7); R(c, CAP.d, x, y + CAP_H - 2, w, 1); R(c, CAP.o, x, y + CAP_H - 1, w, 1); }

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

  // floors, each tile from its room; a thin wall's tile is shared by the rooms beside it
  for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) {
    const k = g.at(x, y); if (k === ' ' || natural(k)) continue;
    if (k !== '#') { put(floorFn(room(k).floor), x * TP, y * TP, TP, TP); continue; }
    if (g.isV(x, y)) for (const [sx, q] of [[0, g.at(x - 1, y)], [16, g.at(x + 1, y)]]) if (natural(q)) continue; else if (q !== ' ' && q !== '#') put(floorFn(room(q).floor), x * TP + sx, y * TP, 16, TP); else if (q === '#') R(c, INK, x * TP + sx, y * TP, 16, TP);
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
  // light through the windows, thrown on the floor under them: it leans with the sun, reddens at dusk, goes flat and grey
  // under cloud, and after dark is only the street lamps' glow
  const sky = env.sky || { hour: 10, dusk: 0, weather: 'clear' }, grey = sky.weather !== 'clear', lamp = night > 0.6;
  const lean = grey || lamp ? 0 : Math.max(-0.75, Math.min(0.75, (12.6 - sky.hour) * 0.16)), beam = lamp ? P.y2 : grey ? P.u4 : sky.dusk > 0.4 ? P.o3 || P.y2 : P.y3, force = lamp ? 0.07 : grey ? 0.09 : 0.17 * Math.max(day, 0.4), long = lamp ? 40 : grey ? 48 : 74;
  for (const [n, x, y] of plan.walls || []) {
    const m = MOUNTS[n]; if (!m || !m.light) continue;
    const y0 = (y + 2) * TP, w = m.light - 8, x0 = Math.round(x * TP) + 4;
    for (let k = 0; k < long; k++) { const xs = x0 + Math.round(k * lean), a = force * (1 - k / (long * 1.4)); if (!g.open(Math.floor((xs + w / 2) / TP), Math.floor((y0 + k) / TP))) break; if (!grey && !lamp && Math.abs(k - long * 0.46) < 1.5) continue; A(c, beam, a, xs, y0 + k, (w >> 1) - 2, 1); A(c, beam, a, xs + (w >> 1) + 2, y0 + k, (w >> 1) - 2, 1); }
  }
  // the room's own shade: under the back walls and beside the side walls
  for (const q of g.cells) if (!q.low && g.open(q.x, q.y1 + 1)) { const y = (q.y1 + 1) * TP; A(c, INK, 0.3, q.x * TP, y, TP, 3); A(c, INK, 0.18, q.x * TP, y + 3, TP, 4); A(c, INK, 0.08, q.x * TP, y + 7, TP, 6); }
  for (const v of g.vs) for (let y = v.y0; y <= v.y1; y++) { if (g.open(v.x + 1, y)) { A(c, INK, 0.26, v.x * TP + 23, y * TP, 4, TP); A(c, INK, 0.12, v.x * TP + 27, y * TP, 6, TP); } if (g.open(v.x - 1, y)) A(c, INK, 0.12, v.x * TP + 5, y * TP, 4, TP); }

  // back walls: face, then cap
  for (const q of g.cells) if (!q.low) {
    const fy = (q.y1 - 1) * TP, fn = wallFn(room(q.style).wall || 'plaster', WALL_H);
    put((x, y) => fn(x, y - fy), q.x * TP, fy, TP, WALL_H);
    const solid = q.y1 - q.y0 - 1; if (solid > 0) R(c, CAP.d, q.x * TP, q.y0 * TP, TP, solid * TP);
  }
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
    put((px, py) => fn(px, 10 + (py - y) % 18), x, y + CAP_H, TP, LOW_H); capH(c, x, y, TP); R(c, m.o, x, y + CAP_H + LOW_H - 1, TP, 1); A(c, INK, 0.35, x, y + CAP_H + LOW_H, TP, 4); A(c, INK, 0.16, x, y + CAP_H + LOW_H + 4, TP, 5);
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
export function pieceCanvas(name, o = {}) {
  const p = PIECES[name]; if (!p) return null; const w = (o.w || p.fw) * TP, d = (o.h || p.fd) * TP, pad = 8, [cv, c] = makeCanvas(w + 2 * pad, d + p.rise + 12 + pad);
  c.translate(pad, p.rise + 12); p.draw(c, w, d, o); return { canvas: cv, dx: -pad, dy: -(p.rise + 12), w: w + 2 * pad, h: d + p.rise + 12 + pad };
}
