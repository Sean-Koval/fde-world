// The street as you see it from indoors. Everything here is painted from the city's own map and art (its lots, trees,
// lamps, tiles, in this season's colours), so what is across the road from a company is what you see from its windows.
//   surroundings()  the ground all round the building, from above: the street in front of the door as the City draws
//                   it, grass or woods round the other sides, and the plan's own yards
//   Outside         the view through the windows: one small live picture (sky, far rows, the street, people, weather)
//                   that every window on the floor shows its own part of
// World units: 16 to a tile, 2 art pixels to a unit.
import { frame, originOf } from '../world/assets.js';
import { BLD } from '../world/bld3d-meta.js';
import { buildCity, LAMPS, T } from '../world/citymap.js';
import { buildPark } from '../world/parkmap.js';
import { listCompanies } from '../core/progress.js';
import { currentSeason, currentWeather } from '../world/seasons.js';
import { treeFrameName } from '../world/trees.js';
import { framePixels } from '../world/density.js';
import { world } from '../world/state.js';
import { MARGIN } from '../art/hd/bake.js';
import { notes } from '../world/notes.js';
import { hash2, hashStr, makeCanvas, mulberry32 } from '../world/util.js';
import { roundSpec } from './round.js';
import { bakeGround, S } from '../world/ground/bake.js';
import { greenery, forest } from '../world/greenery.js';
import { quayside } from '../world/harbour.js';

const lerp = (a, b, k) => a + (b - a) * k;
const rgb = (c) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
const blend = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

// ------------------------------------------------------------------ which street
const maps = {};
export function streetOf(id) {
  const has = (c) => c?.lots.find(l => l.id === id);
  let city = world.city?.city, place = world.city?.place;
  if (!has(city)) {
    city = null;
    for (const p of ['city', 'park']) { try { const m = maps[p] = maps[p] || (p === 'park' ? buildPark(listCompanies()) : buildCity(listCompanies())); if (has(m)) { city = m; place = p; break; } } catch (e) { /* try the other place */ } }
  }
  const lot = has(city); if (!lot) return null;
  return { city, place, lot, doorX: lot.door?.x ?? lot.cx + ((BLD[styleOf(lot)]?.door.x ?? 0) - (BLD[styleOf(lot)]?.w ?? 0) / 2) };
}
const styleOf = (lot) => [lot.style, `${lot.style}_${lot.variant}`, `${lot.style}_a`].find(n => BLD[n]) || (lot.kind === 'learn' ? ['learn', 'hq'].find(n => BLD[n]) : null) || lot.style;

// What the sky is doing: the darkness the City drew last, the season, the weather. A key says when to repaint.
export function skyNow() {
  const season = currentSeason(), weather = currentWeather(season), d = new Date();
  const hour = Number.isFinite(world.forceHour) ? world.forceHour : world.forceNight != null ? (world.forceNight > 0.2 ? 20 : 12.5) : d.getHours() + d.getMinutes() / 60;
  const night = Math.max(0, Math.min(1, (world.darkness || 0) / 0.78));
  return { season, weather: weather.kind, heavy: weather.heavy, night, hour, dusk: Math.max(0, 1 - Math.abs(night - 0.45) / 0.45), key: [season, weather.kind, weather.heavy ? 1 : 0, Math.round(night * 5)].join('-') };
}

// ------------------------------------------------------------------ painting from the atlases
const px = (T2, f, name = f.frame) => { const t = T2.exists(f.key) && T2.get(f.key); return t && t.has(name) ? framePixels(t.get(name)) : null; };
function draw(c, p, x, y, k = 2) { if (p) c.drawImage(p.img, p.x, p.y, p.w, p.h, Math.round(x), Math.round(y), Math.round(p.w / p.d * k), Math.round(p.h / p.d * k)); }

const canvasOf = (g) => { const [cv, c] = makeCanvas(g.w, g.h); c.putImageData(new ImageData(new Uint8ClampedArray(g.data.buffer), g.w, g.h), 0, 0); return cv; };
// What grows by itself out there, worked out once for a map.
const wilds = new WeakMap(), wild = (city) => { if (!wilds.has(city)) wilds.set(city, [...forest(city), ...greenery(city)]); return wilds.get(city); };
const propFrame = (p) => frame('props', treeFrameName(p.name, p.x, p.y)) || frame('props', p.name);
function drawProp(T2, c, p, X0, Y0, lit) {
  let f = propFrame(p); if (!f) return; if (lit && LAMPS.has(p.name)) f = frame('props', p.name + '_lit', 'lamp_lit') || f;
  const q = px(T2, f); if (!q) return; const [ox, oy] = originOf(f.meta); draw(c, q, (p.x - X0 - ox * q.w / q.d) * 2, (p.y - Y0 - oy * q.h / q.d) * 2);
}
function glow(c, x, y, rx, ry, col, a) {
  c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, y); c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.5, `rgba(${col},${a * 0.4})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(-rx, -rx, 2 * rx, 2 * rx); c.restore();
}
// The City's own night: day, then warm dusk, then blue (scenes/City.js updateDarkness).
function nightTint(sky) {
  const d = sky.night * 0.78, day = [255, 255, 255], dusk = [255, 196, 150], nt = [70, 86, 150];
  let c = d < 0.3 ? blend(day, dusk, d / 0.3) : blend(dusk, nt, Math.min(1, (d - 0.3) / 0.48));
  if (d < 0.3) { if (sky.weather === 'rain') c = c.map(v => v * 0.86); if (sky.weather === 'snow') c = [c[0] * 0.94, c[1] * 0.96, c[2]]; if (sky.weather === 'fog') c = c.map(v => v * 0.95); }
  return c;
}
// The ground seen from indoors: a shade deeper at night than the City's, since your eyes are used to the lit room.
const groundTint = (sky) => { const k = 1 - 0.36 * Math.max(0, sky.night - 0.3) / 0.7; return nightTint(sky).map((v, i) => v * (i === 2 ? lerp(1, k, 0.8) : k)); };
function tint(c, w, h, col) { c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = rgb(col); c.fillRect(0, 0, w, h); c.restore(); }

// Everything round the building, from above, as one picture the size of the floor's own (art/hd/bake.js: MARGIN tiles past
// the plan on each side). The street in front is the City's own map and painter, so it is right however you came in; the
// grass beside the building carries on from its verge, with a kerb where it meets the paving. f: the floor (floors/index.js).
let last = { key: '' };                                       // the ground of the last floor seen: stepping back in is instant
export function surroundings(T2, st, sky, f) {
  const plan = f.plan, W = f.W + 2 * MARGIN.x * T, H = f.H + (MARGIN.top + MARGIN.bottom) * T, front = f.H + MARGIN.top * T, doorX = f.door.x + MARGIN.x * T;
  const X0 = st ? Math.round(st.doorX - doorX) : 0, Y0 = st ? st.lot.bottom - front : 0, [cv, c] = makeCanvas(W * 2, H * 2); c.imageSmoothingEnabled = false;
  const tx = Math.floor(X0 / T), ty = Math.floor(Y0 / T), key = [plan.id, st?.place, sky.season].join();
  if (last.key !== key) last = { key, cv: canvasOf(bakeGround(roundSpec(st, sky.season, f, tx, ty, Math.ceil((X0 + W) / T) - tx, Math.ceil((Y0 + H) / T) - ty, X0, Y0))) };
  c.drawImage(last.cv, tx * S - X0 * 2, ty * S - Y0 * 2);
  const lamps = [], S0 = Y0 + front, h = MARGIN.bottom * T;
  if (st) {
    if (st.place === 'park') quayside(st.city, (col, x, y, w, k, a = 1) => { if (y < S0 || y > Y0 + H || x > X0 + W || x + w < X0) return; c.globalAlpha = a; c.fillStyle = '#' + col.toString(16).padStart(6, '0'); c.fillRect((x - X0) * 2, (y - Y0) * 2, w * 2, k * 2); c.globalAlpha = 1; });
    for (const p of [...st.city.props, ...wild(st.city)].sort((a, b) => a.y - b.y)) {
      if (p.y < S0 - 2 || p.y > S0 + h + 60 || p.x < X0 - 40 || p.x > X0 + W + 40) continue;
      const q = propFrame(p); if (!q) continue; const top = p.y - originOf(q.meta)[1] * q.meta.h; if (top < S0 + 1) continue; // nothing that would stand up over the front rooms
      drawProp(T2, c, p, X0, Y0, sky.night > 0.3); if (LAMPS.has(p.name)) lamps.push([(p.x - X0) * 2, (p.y - Y0) * 2, (top - Y0) * 2]);
    }
  }
  tint(c, W * 2, H * 2, groundTint(sky));
  if (sky.night > 0.25) { for (const [x, y, t] of lamps) { glow(c, x, y - 4, 90, 44, '255,196,110', 0.5 * sky.night); glow(c, x, t + 10, 26, 26, '255,220,150', 0.8 * sky.night); } glow(c, doorX * 2, front * 2, 120, 70, '255,190,110', 0.55 * sky.night); }
  return cv;
}
// Trees and bushes from the city's own planting on the empty ground round the building: g is the parsed plan, taken(x, y)
// says what the plan already stands there. Nothing overhangs a room. c is in floor pixels (32 to a tile).
export function plantRound(T2, c, g, taken, sky, seed, plan = {}) {
  const r = mulberry32(seed), yard = (x, y) => (plan.outside?.yards || []).some(([a, b, q, d]) => x + 1 > a - 0.5 && x < q + 0.5 && y + 1 > b && y < d + 1), free = (x, y) => y < g.H && g.at(x, y) === ' ' && !taken(x, y) && !yard(x, y), put = [];
  const one = (name, x, y) => { const f = frame('props', treeFrameName(name, x * 16 | 0, y * 16 | 0)) || frame('props', name), q = f && px(T2, f); if (!q) return; const w = q.w / q.d * 2, h = q.h / q.d * 2, [cv, k] = makeCanvas(w, h); draw(k, q, 0, 0); put.push([y, shaded(cv, sky, null), Math.round(x * 32 - w / 2), Math.round(y * 32 - h)]); };
  for (let y = 3 - MARGIN.top; y < g.H; y += 1) for (let x = -MARGIN.x; x < g.W + MARGIN.x; x += 1) {
    if (y < 0 && y > -3) continue; // the hedge's own ground
    if (r() > 0.2 || put.some(p => Math.abs(p[0] - y - 0.8) < 2 && Math.abs(p[4] - x - 0.5) < 2.2)) continue;
    let ok = true; for (let a = -1; a <= 1 && ok; a++) for (let b = -3; b <= 0; b++) { const X = x + a, Y = y + b; if (Y < -MARGIN.top || !(Y < 0 || free(X, Y) || X < -MARGIN.x || X >= g.W + MARGIN.x)) { ok = false; break; } }
    if (!ok) continue; one(r() < 0.35 ? 'tree_pine' : 'tree_round', x + 0.5, y + 0.8); if (put.length) put[put.length - 1][4] = x + 0.5;
  }
  for (let x = 0.4 - MARGIN.x; x < g.W + MARGIN.x; x += 1.6 + r() * 2.6) if (free(Math.floor(x), -1)) one('bush', x, -0.75 + r() * 0.2); // a hedge line behind the back wall
  put.sort((a, b) => a[0] - b[0]); for (const [, cv, x, y] of put) c.drawImage(cv, x, y);
}
// Weather on things that stand outdoors: night colours, and snow on whatever is green in winter.
export function weathered(cv, sky) {
  const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0);
  if (sky.season === 'winter') { const d = c.getImageData(0, 0, cv.width, cv.height), a = d.data; for (let i = 0; i < a.length; i += 4) { if (a[i + 3] < 200) continue; const R = a[i], G = a[i + 1], B = a[i + 2]; if (G <= R + 8 || G <= B + 18) continue; const x = i / 4 % cv.width, y = i / 4 / cv.width | 0; if (G < 84 || hash2(x >> 2, y >> 1) % 7 === 0) continue; const k = 200 + Math.min(50, G * 0.3); a[i] = k - 8; a[i + 1] = k; a[i + 2] = Math.min(255, k + 10); } c.putImageData(d, 0, 0); }
  const n = nightTint(sky); if (n[0] + n[1] + n[2] < 750) { c.save(); c.globalCompositeOperation = 'source-atop'; const k = 1 - (n[0] + n[1] + n[2]) / 765; c.fillStyle = `rgba(${sky.night > 0.6 ? '18,24,60' : '120,70,60'},${Math.min(0.68, k * 1.15)})`; c.fillRect(0, 0, cv.width, cv.height); c.restore(); }
  return cv;
}

// ------------------------------------------------------------------ the view
// One building's front, whole, at 2 art pixels a unit, in this light.
function facade(T2, lot, sky) {
  const name = styleOf(lot), m = BLD[name];
  if (!m) { const f = frame('buildings', name), q = f && px(T2, f); if (!q) return null; const [cv, c] = makeCanvas(q.w / q.d * 2, q.h / q.d * 2); draw(c, q, 0, 0); return shaded(cv, sky, null); }
  const t = T2.exists('bld_' + m.atlas) && T2.get('bld_' + m.atlas); if (!t) return null;
  const [cv, c] = makeCanvas(m.w * 2, m.h * 2), [lv, l] = makeCanvas(m.w * 2, m.h * 2); c.imageSmoothingEnabled = l.imageSmoothingEnabled = false;
  const put = (cx, k, f) => { const id = `${name}|${k}`; if (t.has(id)) draw(cx, framePixels(t.get(id)), f[4], f[5]); };
  const all = Object.entries(m.frames);
  for (const [k, f] of all) if (k === 'day:main') put(c, k, f);
  for (const [k, f] of all) if (k.startsWith('day:') && k !== 'day:main') put(c, k, f);
  if (sky.season === 'winter') for (const [k, f] of all) if (k.startsWith('snow:')) put(c, k, f);
  for (const [k, f] of all) if (k.startsWith('lit:')) put(l, k, f);
  return shaded(cv, sky, lv);
}
function shaded(cv, sky, lit) {
  const c = cv.getContext('2d'); c.globalCompositeOperation = 'source-atop'; const n = nightTint(sky), k = 1 - (n[0] + n[1] + n[2]) / 765;
  if (k > 0.02) { c.fillStyle = `rgba(${sky.night > 0.6 ? '16,22,60' : '110,50,40'},${Math.min(0.72, k * 1.15)})`; c.fillRect(0, 0, cv.width, cv.height); }
  if (lit && sky.night > 0.2) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, sky.night * 1.3); c.drawImage(lit, 0, 0); c.drawImage(lit, 0, 0); }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; return cv;
}
// Shrink a picture by halves, then to size, so windows and doors survive the trip.
function shrink(cv, k) { let s = cv, w = cv.width, h = cv.height, r = k; while (r < 0.5) { const [n, c] = makeCanvas(Math.max(1, w >> 1), Math.max(1, h >> 1)); c.imageSmoothingEnabled = true; c.drawImage(s, 0, 0, w, h, 0, 0, w >> 1, h >> 1); s = n; w >>= 1; h >>= 1; r *= 2; } const [o, c] = makeCanvas(Math.max(1, Math.round(cv.width * k)), Math.max(1, Math.round(cv.height * k))); c.imageSmoothingEnabled = true; c.drawImage(s, 0, 0, o.width, o.height); return crisp(o); }
// Harden the edge: a tiny picture with soft sides reads as a smudge.
function crisp(cv) { const c = cv.getContext('2d'), d = c.getImageData(0, 0, cv.width, cv.height), a = d.data; for (let i = 0; i < a.length; i += 4) { a[i + 3] = a[i + 3] > 110 ? 255 : 0; for (let j = 0; j < 3; j++) a[i + j] = Math.max(0, Math.min(255, (a[i + j] - 128) * 1.14 + 130)); } c.putImageData(d, 0, 0); return cv; }

const VIEWS = notes('views'); // what was seen from each company, by picture
export const VIEW = { w: 420, h: 62, ground: 48 };         // art pixels; the far kerb is at `ground`
const NEAR = 0.18, FAR = 0.115;                              // art pixels of the view per art pixel of the street, across the road and a row behind
export class Outside {
  constructor(T2, id) { this.T = T2; this.id = id; this.st = streetOf(id); this.seed = hashStr(id || 'x'); const [cv, c] = makeCanvas(VIEW.w, VIEW.h); this.canvas = cv; this.c = c; this.t = 0; this.refresh(); }
  refresh() { this.sky = skyNow(); if (this.key === this.sky.key) return false; this.key = this.sky.key; this.paint(); this.folk(); this.tick(0); return true; }
  // the still part: sky, far rows, the buildings across the road, trees, the road
  paint() {
    const { w: W, h: H, ground: G } = VIEW, s = this.sky, pic = `view_${this.id}_${s.key}`;
    if (VIEWS[pic] && this.T.exists(pic)) { this.still = this.T.get(pic).getSourceImage(); Object.assign(this, VIEWS[pic]); return; }
    const r = mulberry32(this.seed), [cv, c] = makeCanvas(W, H), grey = s.weather !== 'clear';
    const dayT = grey ? [168, 180, 196] : [96, 160, 224], dayL = grey ? [206, 212, 220] : [196, 226, 244], duskT = grey ? [104, 92, 122] : [92, 84, 150], duskL = grey ? [190, 150, 142] : [250, 172, 116], nT = [14, 18, 46], nL = grey ? [48, 52, 84] : [44, 54, 104];
    const at = (d, k, n) => s.night < 0.45 ? blend(d, k, s.night / 0.45) : blend(k, n, (s.night - 0.45) / 0.55), top = at(dayT, duskT, nT), low = at(dayL, duskL, nL);
    for (let y = 0; y < G; y++) { c.fillStyle = rgb(blend(top, low, Math.round(y / G * 8) / 8)); c.fillRect(0, y, W, 1); }
    if (!grey) {
      if (s.night > 0.6) { for (let i = 0; i < 60; i++) { c.fillStyle = r() < 0.2 ? '#fff6d8' : 'rgba(220,226,255,0.6)'; c.fillRect(r() * W | 0, r() * G * 0.6 | 0, 1, 1); } const mx = 70 + (r() * 250 | 0); c.fillStyle = '#f3ead0'; for (const [x, y, w] of [[1, 0, 4], [0, 1, 6], [0, 2, 6], [0, 3, 6], [0, 4, 6], [1, 5, 4]]) c.fillRect(mx + x, 3 + y, w, 1); c.fillStyle = '#d8cda8'; c.fillRect(mx + 1, 3, 2, 1); c.fillRect(mx + 3, 5, 2, 1); }
      else for (let i = 0; i < 7; i++) { const x = r() * W | 0, y = 2 + (r() * 11 | 0), q = 9 + (r() * 12 | 0), col = blend([255, 255, 255], low, 0.25 + s.dusk * 0.4); c.fillStyle = rgb(col); c.fillRect(x, y + 2, q, 2); c.fillRect(x + 2, y + 1, q - 5, 1); c.fillRect(x + 4, y, q - 10, 1); c.fillStyle = rgb(blend(col, top, 0.3)); c.fillRect(x + 1, y + 4, q - 3, 1); }
    }
    const haze = blend(low, [128, 136, 160], 0.2), st = this.st;
    // the city's own skyline, faint, all the way along
    for (let x = -4; x < W;) { const bw = 5 + (r() * 9 | 0), bh = 7 + (r() * r() * 17 | 0); c.fillStyle = rgb(blend(haze, s.night > 0.6 ? [22, 26, 56] : [104, 116, 146], s.weather === 'fog' ? 0.12 : 0.42)); c.fillRect(x, G - 3 - bh, bw, bh + 3); if (s.night > 0.35) for (let k = 0; k < bw * bh / 16; k++) if (r() < 0.55) { c.fillStyle = r() < 0.7 ? 'rgba(255,214,130,0.75)' : 'rgba(190,214,255,0.6)'; c.fillRect(x + 1 + (r() * (bw - 2) | 0), G - 2 - bh + (r() * (bh - 3) | 0), 1, 1); } x += bw + (r() < 0.25 ? 2 : 0); }
    this.water = false; this.lampsAt = [];
    if (st) this.street(c, st, haze, r); else this.verge(c, r, true);
    this.still = cv; VIEWS[pic] = { water: this.water, lampsAt: this.lampsAt }; if (this.id) this.T.addCanvas(pic, cv);
  }
  street(c, st, haze, r) {
    const { w: W, ground: G, h: H } = VIEW, s = this.sky, T2 = this.T, cx = W / 2, by = st.lot.bottom, rows = {};
    for (const l of st.city.lots) if (l.bottom > by + 60 && l !== st.lot) (rows[l.bottom > by + 60 ? Math.round(l.bottom / 100) : 0] = rows[Math.round(l.bottom / 100)] || []).push(l);
    const R = Object.keys(rows).map(Number).sort((a, b) => a - b), X = (x, k) => cx + (x - st.doorX) * 2 * k;
    const put = (lots, k, y, fog) => { for (const l of lots) { const f = facade(T2, l, s); if (!f) continue; const q = shrink(f, k); if (fog) { const g = q.getContext('2d'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(${haze.map(v => v | 0).join()},${fog})`; g.fillRect(0, 0, q.width, q.height); } c.drawImage(q, Math.round(X(l.cx, k) - q.width / 2), Math.round(y - q.height)); } };
    const thick = s.weather === 'fog' ? 0.45 : s.weather === 'clear' ? 0 : 0.16;
    if (R[1] != null) put(rows[R[1]], FAR, G - 3, 0.3 + thick);
    // what the ground beyond the road is made of: a park, a square, the harbour
    const wet = (() => { let n = 0, t = 0; const y0 = Math.floor(by / T) + 2; for (let y = y0; y < Math.min(st.city.H, y0 + 14); y++) for (let x = Math.floor(st.doorX / T) - 12; x < st.doorX / T + 12; x++) { const g = st.city.ground[y]?.[x]; if (!g) continue; t++; if (g.startsWith('water')) n++; } return n / Math.max(1, t); })();
    this.water = !R.length && wet > 0.12;
    if (this.water) { const sea = s.night > 0.6 ? [24, 40, 82] : blend([66, 142, 182], [150, 110, 130], s.dusk * 0.6); c.fillStyle = rgb(blend(sea, haze, 0.35)); c.fillRect(0, G - 9, W, 3); c.fillStyle = rgb(sea); c.fillRect(0, G - 6, W, 7); for (let i = 0; i < 120; i++) { c.fillStyle = rgb(blend(sea, [255, 255, 255], 0.25 + r() * 0.3)); c.fillRect(r() * W | 0, G - 8 + (r() * 8 | 0), 2 + (r() * 3 | 0), 1); } }
    if (this.water && st.lot.cx < 360) this.docks(c, X, haze, s);
    // trees between here and there, the nearer the bigger; then the row across the road
    const trees = st.city.props.filter(p => p.name.startsWith('tree') && p.y > by + 40 && p.y < by + 330).sort((a, b) => a.y - b.y), base = (p) => (p.y - by) / 330;
    const front = R.length ? rows[R[0]] : [], fy = front.length ? Math.min(...front.map(l => l.bottom)) : by + 300;
    const plant = (list, k, y) => { for (const p of list) { const f = propFrame(p.name === 'tree_seat' ? { ...p, name: 'tree_round' } : p), q = f && px(T2, f); if (!q) continue; const [cv, g] = makeCanvas(q.w / q.d * 2, q.h / q.d * 2); draw(g, q, 0, 0); const t = shrink(shaded(cv, s, null), k); c.drawImage(t, Math.round(X(p.x, k) - t.width / 2), Math.round(y - t.height)); } };
    if (!this.water) this.verge(c, r, !front.length);
    plant(trees.filter(p => p.y >= fy - 60), NEAR, G - 1);
    put(front, NEAR, G, thick * 0.6);
    plant(trees.filter(p => p.y < fy - 60 && base(p) > 0.35), NEAR * 1.35, G + 1);
    // the road itself: far kerb, the way across, near kerb
    const L = nightTint(s), col = (a) => rgb(a.map((v, i) => v * L[i] / 255)), snow = s.season === 'winter' && s.weather !== 'rain', wetR = s.weather === 'rain';
    const pave = snow ? [222, 230, 240] : [196, 190, 178], road = this.water ? [176, 142, 104] : snow ? [190, 200, 214] : wetR ? [96, 104, 120] : [150, 146, 144];
    c.fillStyle = col(pave); c.fillRect(0, G, W, 3); c.fillStyle = col(blend(pave, [60, 60, 80], 0.35)); c.fillRect(0, G + 3, W, 1); c.fillStyle = col(road); c.fillRect(0, G + 4, W, 6); c.fillStyle = col(blend(road, [40, 40, 60], 0.25)); for (let x = 0; x < W; x += 9) c.fillRect(x + (r() * 4 | 0), G + 5 + (r() * 4 | 0), 3, 1);
    c.fillStyle = col(blend(pave, [255, 255, 255], 0.3)); c.fillRect(0, G + 10, W, 1); c.fillStyle = col(pave); c.fillRect(0, G + 11, W, H - G - 11);
    if (wetR) for (let i = 0; i < 50; i++) { c.fillStyle = s.night > 0.3 ? 'rgba(255,206,130,0.28)' : 'rgba(235,242,255,0.3)'; c.fillRect(r() * W | 0, G + 4 + (r() * 6 | 0), 3 + (r() * 5 | 0), 1); }
    // lamps on the near kerb, where the street has them
    const lamps = st.city.props.filter(p => LAMPS.has(p.name) && p.y > by - 10 && p.y < by + 130), seen = [];
    for (const p of lamps) { const k = 0.3, x = X(p.x, k * 0.62); if (seen.some(q => Math.abs(q - x) < 26)) continue; seen.push(x); const f = (s.night > 0.3 && frame('props', p.name + '_lit', 'lamp_lit')) || propFrame(p), q = f && px(T2, f); if (!q) continue; const [cv, g] = makeCanvas(q.w / q.d * 2, q.h / q.d * 2); draw(g, q, 0, 0); const t = shrink(s.night > 0.3 ? cv : shaded(cv, s, null), k); c.drawImage(t, Math.round(x - t.width / 2), G + 12 - t.height); if (s.night > 0.25) { glow(c, x, G + 15 - t.height, 13, 13, '255,214,140', 0.8 * s.night); glow(c, x, G + 9, 22, 6, '255,190,110', 0.5 * s.night); } }
  }
  // the working end of the harbour: two cranes and a ship being loaded
  docks(c, X, haze, s) {
    const G = VIEW.ground, n = s.night > 0.5, mix = (a, k = 0.18) => rgb(blend(blend(a, haze, k), [16, 20, 52], s.night * 0.55)), red = mix([196, 74, 60]), hull = mix([44, 58, 104]), white = mix([240, 236, 226]), boxes = [[206, 82, 66], [240, 184, 76], [64, 150, 142], [74, 116, 190], [170, 92, 160], [226, 226, 230]];
    const x0 = 150; c.fillStyle = hull; for (let i = 0; i < 6; i++) c.fillRect(x0 + i, G - 9 + i, 96 - i * 2, 1); c.fillStyle = mix([150, 50, 44]); c.fillRect(x0 + 6, G - 4, 84, 1);
    for (let a = 0; a < 12; a++) for (let b = 0; b < 2 + (a * 5 % 3); b++) { c.fillStyle = mix(boxes[(a * 3 + b * 2) % 6]); c.fillRect(x0 + 18 + a * 6, G - 12 - b * 3, 6, 3); c.fillStyle = 'rgba(16,14,34,0.25)'; c.fillRect(x0 + 18 + a * 6, G - 10 - b * 3, 6, 1); }
    c.fillStyle = white; c.fillRect(x0 + 5, G - 21, 9, 12); c.fillStyle = n ? '#ffdf9a' : mix([70, 100, 140]); for (let k = 0; k < 3; k++) c.fillRect(x0 + 6, G - 19 + k * 3, 7, 1); c.fillStyle = red; c.fillRect(x0 + 8, G - 25, 3, 4);
    for (const x of [198, 262]) { c.fillStyle = red; c.fillRect(x, G - 30, 2, 30); c.fillRect(x + 11, G - 30, 2, 30); c.fillRect(x - 22, G - 30, 48, 2); c.fillRect(x, G - 16, 12, 1); for (let k = 0; k < 9; k++) { c.fillRect(x + k * 0.75, G - 31 - k, 1, 1); c.fillRect(x + 12 - k * 0.75, G - 31 - k, 1, 1); } for (let k = 0; k < 22; k++) c.fillRect(x + 5 - k, G - 40 + (k * 0.45 | 0), 1, 1); c.fillStyle = mix([240, 196, 92]); c.fillRect(x - 15, G - 28, 5, 2); c.fillStyle = mix([60, 60, 80]); c.fillRect(x - 13, G - 26, 1, 7); if (n) { c.fillStyle = '#ff6a5a'; c.fillRect(x + 6, G - 41, 1, 1); } }
  }
  // green beyond the road: hedges and wood where the map ends, a lower line of planting where it doesn't
  verge(c, r, deep) {
    const { w: W, ground: G } = VIEW, s = this.sky, L = nightTint(s), col = (a) => rgb(a.map((v, i) => v * L[i] / 255));
    const pal = { spring: [[92, 156, 88], [124, 184, 104], [220, 160, 186]], summer: [[58, 122, 74], [84, 150, 84], [104, 168, 92]], fall: [[176, 98, 52], [206, 138, 62], [150, 74, 52]], winter: [[108, 124, 140], [206, 218, 230], [232, 238, 246]] }[s.season];
    if (deep) for (let x = -4; x < W; x += 5) { const h = 9 + (r() * 9 | 0); c.fillStyle = col(blend(pal[r() * 2 | 0], [70, 90, 120], 0.35)); c.fillRect(x, G - h, 9, h); c.fillRect(x + 2, G - h - 2, 5, 2); }
    for (let x = -3; x < W; x += 4) { const h = (deep ? 5 : 2) + (r() * 4 | 0); c.fillStyle = col(pal[r() * 3 | 0]); c.fillRect(x, G - h, 7, h); c.fillRect(x + 1, G - h - 1, 4, 1); }
  }
  // ------------------------------------------------------------------ the moving part
  folk() {
    const r = mulberry32(this.seed + 5), s = this.sky, n = s.weather === 'clear' ? (s.night > 0.7 ? 4 : 8) : 4, L = nightTint(s), dim = (a) => rgb(a.map((v, i) => v * lerp(1, L[i] / 255, 0.8)));
    const coats = [[196, 84, 74], [74, 116, 190], [232, 178, 82], [96, 148, 104], [150, 104, 176], [220, 214, 204], [72, 78, 100], [226, 132, 92]], skins = [[244, 206, 170], [214, 160, 120], [150, 100, 72], [104, 70, 54]], hairs = [[52, 38, 34], [120, 78, 48], [212, 172, 100], [40, 38, 46]];
    this.people = Array.from({ length: n }, (_, i) => ({ x: r() * VIEW.w, v: (r() < 0.5 ? -1 : 1) * (5 + r() * 5), y: i % 3 ? VIEW.ground + 13 : VIEW.ground + 2, big: !!(i % 3), coat: dim(coats[r() * 8 | 0]), skin: dim(skins[r() * 4 | 0]), hair: dim(hairs[r() * 4 | 0]), leg: dim([56, 60, 82]), umb: s.weather === 'rain' ? dim(coats[r() * 5 | 0]) : null, ph: r() * 9 }));
    const q = mulberry32(this.seed + 9); this.drops = Array.from({ length: s.weather === 'rain' ? (s.heavy ? 150 : 90) : s.weather === 'snow' ? (s.heavy ? 150 : 90) : 0 }, () => [q() * VIEW.w, q() * VIEW.h, 0.6 + q() * 0.8]);
    this.boat = this.water ? { x: r() * VIEW.w, v: 2.4 } : null; const rails = this.st?.city.tram?.rails || [], ry = this.st ? this.st.lot.bottom / T : 0, rx = this.st ? this.st.doorX / T : 0;
    this.tram = !this.water && rails.some(([x, y]) => y > ry && y < ry + 9 && Math.abs(x - rx) < 12) ? { x: -90, wait: 6 + r() * 12, dir: 1 } : null;
  }
  tick(dt) {
    const { w: W, h: H, ground: G } = VIEW, c = this.c, s = this.sky; this.t += dt; const t = this.t; c.globalAlpha = 1; c.drawImage(this.still, 0, 0);
    if (this.boat) { const b = this.boat; b.x += b.v * dt; if (b.x > W + 20) b.x = -20; const x = Math.round(b.x), y = G - 5, n = s.night > 0.5; c.fillStyle = n ? '#8b8fae' : '#f6f1e6'; c.fillRect(x + 5, y - 9, 1, 9); for (let k = 0; k < 7; k++) c.fillRect(x + 6, y - 9 + k, 1 + (k * 0.8 | 0), 1); c.fillStyle = n ? '#4a3a4c' : '#a8583c'; c.fillRect(x, y, 13, 2); c.fillRect(x + 1, y + 2, 11, 1); }
    for (const p of this.people) if (!p.big) this.person(c, p, dt, W);
    if (this.tram) this.drawTram(c, dt, W, G, s);
    for (const p of this.people) if (p.big) this.person(c, p, dt, W);
    if (s.weather === 'rain') { c.fillStyle = 'rgba(214,228,250,0.5)'; for (const d of this.drops) { d[1] += 130 * d[2] * dt; d[0] -= 22 * dt; if (d[1] > H) { d[1] -= H; d[0] += 9; } if (d[0] < 0) d[0] += W; c.fillRect(d[0] | 0, d[1] | 0, 1, 3); } }
    if (s.weather === 'snow') { for (const d of this.drops) { d[1] += 13 * d[2] * dt; d[0] += Math.sin(t * d[2] + d[1] * 0.2) * 5 * dt; if (d[1] > H) d[1] -= H; if (d[0] < 0) d[0] += W; if (d[0] > W) d[0] -= W; c.fillStyle = d[2] > 1 ? '#ffffff' : 'rgba(240,246,255,0.7)'; c.fillRect(d[0] | 0, d[1] | 0, 1, 1); } }
    if (s.weather === 'fog') { const f = s.night > 0.5 ? '70,78,112' : '214,220,228'; for (let y = 0; y < H; y += 2) { c.fillStyle = `rgba(${f},${0.3 + 0.12 * Math.sin(y * 0.3 + t * 0.25)})`; c.fillRect(0, y, W, 2); } }
  }
  person(c, p, dt, W) {
    p.x += p.v * dt; if (p.x < -8) p.x = W + 6; if (p.x > W + 8) p.x = -6; const x = Math.round(p.x), y = p.y, st = Math.sin(this.t * 9 + p.ph) > 0;
    if (p.big) { c.fillStyle = 'rgba(20,18,40,0.25)'; c.fillRect(x - 3, y, 7, 1); c.fillStyle = p.leg; c.fillRect(x - 1 - (st ? 1 : 0), y - 4, 2, 4); c.fillRect(x + 1 + (st ? 0 : 1) - 1, y - 4, 1, 4); c.fillStyle = p.coat; c.fillRect(x - 2, y - 9, 5, 6); c.fillStyle = p.skin; c.fillRect(x - 1, y - 12, 3, 3); c.fillStyle = p.hair; c.fillRect(x - 1, y - 13, 3, 1); c.fillRect(p.v > 0 ? x - 1 : x + 1, y - 12, 1, 2); if (p.umb) { c.fillStyle = p.umb; c.fillRect(x - 4, y - 15, 9, 2); c.fillRect(x - 2, y - 16, 5, 1); } }
    else { c.fillStyle = p.leg; c.fillRect(x, y - 2, 1, 2); if (st) c.fillRect(x + 1, y - 2, 1, 2); c.fillStyle = p.coat; c.fillRect(x, y - 5, 2, 3); c.fillStyle = p.skin; c.fillRect(x, y - 7, 2, 2); c.fillStyle = p.hair; c.fillRect(x, y - 7, 2, 1); if (p.umb) { c.fillStyle = p.umb; c.fillRect(x - 2, y - 8, 6, 1); } }
  }
  drawTram(c, dt, W, G, s) {
    const m = this.tram; if (m.wait > 0) { m.wait -= dt; if (m.wait <= 0) { m.dir = -m.dir; m.x = m.dir > 0 ? -84 : W + 4; } return; } m.x += m.dir * 46 * dt; if (m.x < -90 || m.x > W + 10) { m.wait = 22 + (this.t * 7 % 20); return; }
    const x = Math.round(m.x), y = G + 9, n = s.night > 0.3, L = nightTint(s), k = (a) => rgb(a.map((v, i) => v * L[i] / 255)); c.fillStyle = 'rgba(16,14,34,0.35)'; c.fillRect(x + 2, y, 78, 1);
    c.fillStyle = k([232, 226, 212]); c.fillRect(x + 1, y - 17, 80, 9); c.fillStyle = k([206, 82, 66]); c.fillRect(x, y - 8, 82, 7); c.fillStyle = k([244, 196, 92]); c.fillRect(x, y - 9, 82, 1); c.fillStyle = k([90, 84, 104]); c.fillRect(x + 2, y - 18, 78, 1); c.fillRect(x + 38, y - 21, 1, 3); c.fillRect(x + 34, y - 22, 9, 1);
    for (let i = 0; i < 8; i++) { c.fillStyle = n ? '#ffe2a0' : k([128, 176, 204]); c.fillRect(x + 4 + i * 10, y - 15, 6, 5); if (i % 3 === 1) { c.fillStyle = k([60, 58, 84]); c.fillRect(x + 6 + i * 10, y - 13, 2, 3); } } c.fillStyle = k([48, 46, 64]); c.fillRect(x + 6, y - 1, 12, 1); c.fillRect(x + 62, y - 1, 12, 1); if (n) { c.fillStyle = '#fff2c0'; c.fillRect(m.dir > 0 ? x + 81 : x, y - 5, 1, 2); }
  }
}
