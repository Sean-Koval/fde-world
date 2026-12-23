// Puts a baked ground on screen: one picture at two art pixels per unit, under everything. The tile layer beneath it is
// kept for collisions only. A picture is kept per place and season, so walking back in costs nothing.
import { addArt } from '../density.js';
import { currentSeason } from '../seasons.js';
import { bakeSteps, shoreDepth, S } from './bake.js';
import { groundSpec } from './index.js';
import { SKIRT, skirtName, skirtRails, isGrass } from '../skirt.js';

const T = 16, depths = new Map(), ahead = new Map();
const finish = (g) => { for (;;) { const r = g.next(); if (r.done) return r.value; } };
function put(z, key, spec, depth) {
  if (!z.textures.exists(key)) {
    // one place's ground is about 16 MB on the graphics card. The city (or the park) sleeps behind a side zone, so its
    // picture always stays; of the others the last two do.
    const home = /^ground_(city|park)_/, mine = home.test(key), old = z.textures.getTextureKeys().filter((k) => k.startsWith('ground_') && home.test(k) === mine);
    for (const k of old.slice(0, -1)) { z.textures.remove(k); depths.delete(k); }
    const g = finish(ahead.get(key) || bakeSteps(spec())), c = document.createElement('canvas'); c.width = g.w; c.height = g.h;
    ahead.delete(key);
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(g.data.buffer), g.w, g.h), 0, 0);
    addArt(z.textures, key, c, S / T); if (g.depth) depths.set(key, g.depth);
  }
  const s = depths.get(key), img = z.add.image(0, 0, key).setOrigin(0, 0).setDepth(depth);
  return { img, key, depth: s };
}
// Paint the place at the other end of the tram line while you walk about, a few milliseconds a frame, so arriving there
// is instant. map: () => the place, built only when the work starts. Arriving early just finishes what is left.
export function groundAhead(z, place, map) {
  const season = currentSeason(), key = `ground_${place}_${season}`;
  let done = false;
  const step = () => {
    if (done || z.textures.exists(key)) { z.events.off('update', step); return; }
    if (z.time.now < start || document.hidden) return;
    if (!ahead.has(key)) { ahead.clear(); ahead.set(key, bakeSteps(groundSpec(map(), season))); return; }
    const g = ahead.get(key), t = performance.now(); if (g.next === DONE) { done = true; return; }
    while (performance.now() - t < 5) { const r = g.next(); if (r.done) { ahead.set(key, { next: DONE, value: r.value }); done = true; break; } }
  };
  const start = z.time.now + 2500;
  z.events.on('update', step); z.events.once('shutdown', () => z.events.off('update', step));
}
function DONE() { return { done: true, value: this.value }; }
// A place whose own picture bends the shore (scenes/side-ground.js) says where open water really is, one byte per unit of
// the map; past the map's edges the bake's own water stands.
const shores = new Map();
export function trueShore(g, sea, w, h, ox, oy) {
  if (!sea || !g.depth) return g;
  if (!shores.has(g.key)) {
    const D = g.depth; if (shores.size > 3) shores.clear();
    shores.set(g.key, { w: D.w, h: D.h, data: shoreDepth(D.w, D.h, (x, y) => { const a = x - ox, b = y - oy; return a >= 0 && b >= 0 && a < w && b < h ? sea[b * w + a] : D.data[y * D.w + x] > 0; }) });
  }
  return { ...g, depth: shores.get(g.key) };
}
export function cityGround(z, city) {
  const season = currentSeason();
  return put(z, `ground_${city.place}_${season}`, () => groundSpec(city, season), -9.9);
}
// A side zone and the scenery past its edges (world/skirt.js) as one picture, so nothing shows where the map stops.
// under: (x, y, name) => name, for a place that paints its own paving on top (scenes/side-ground.js): what lies below it.
// rails: [[x, y]] inside the map; spec: extra fields for bakeGround (platforms, squares, stamps, district...).
export function zoneGround(z, id, ground, { rails = [], spec = {}, under } = {}) {
  const season = currentSeason(), H = ground.length, W = ground[0].length, C = SKIRT.cols, R = SKIRT.rows;
  const out = put(z, `ground_${id}_${season}`, () => {
    const g = []; for (let y = -R; y < H + R; y++) { const row = []; for (let x = -C; x < W + C; x++) { const n = under && x >= 0 && y >= 0 && x < W && y < H ? under(x, y, ground[y][x]) : skirtName(ground, x, y); row.push(isGrass(n) && (x < -1 || y < -1 || x > W || y > H) ? 'grass_dark' : n); } g.push(row); }
    const rr = skirtRails(rails, W, H);
    return { W: W + 2 * C, H: H + 2 * R, x0: -C, y0: -R, ground: g, season, district: () => id, rails: rr, railSet: new Set(rr.map(([x, y]) => `${x},${y}`)), ...spec };
  }, -9.9);
  out.img.setPosition(-C * T, -R * T);
  return out;
}
