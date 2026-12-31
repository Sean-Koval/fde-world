// Puts a baked ground on screen: one picture at two art pixels per unit, under everything. The tile layer beneath it is
// kept for collisions only. A picture is kept per place and season, so walking back in costs nothing.
import { addArt, setDensity } from '../density.js';
import { baked, bakedDepth } from '../prebaked.js';
import { picTexture } from '../pics.js';
import { currentSeason } from '../seasons.js';
import { notes } from '../notes.js';
import { makeCanvas } from '../util.js';
import { bakeSteps, S } from './bake.js';
import { groundSpec } from './index.js';
import { SKIRT, skirtName, skirtRails, isGrass } from '../skirt.js';

const TILE = 16, depths = notes('ground'), ahead = new Map();
const nameOf = (place, season) => `ground_${place}_${season}`;
// one place's ground is about 16 MB on the graphics card. The city (or the park) sleeps behind a side zone, so its
// picture always stays; of the others the last two do.
function makeRoom(T, key, keep = 1) {
  const home = /^ground_(city|park)_/, mine = home.test(key), old = T.getTextureKeys().filter((k) => k.startsWith('ground_') && home.test(k) === mine);
  for (const k of old.slice(0, -keep)) { T.remove(k); delete depths[k]; }
}
// The published page has the city's and the park's grounds as pictures (world/prebaked.js): fetch one before it is needed.
// Settles at once where there is none, and cityGround() paints it.
export async function loadGround(T, place, season = currentSeason()) {
  const key = nameOf(place, season), b = baked(key); if (!b || T.exists(key)) return;
  const deep = depths[key] ? null : bakedDepth(b); deep?.catch(() => {});
  if (!await picTexture(T, key, b.url)) return;
  setDensity(T.get(key), S / TILE); if (depths[key] || !deep) return;
  try { const d = await deep; if (d) depths[key] = d; } catch (e) { console.warn('[world] no water depths; painting this ground here', key); T.remove(key); return; } // cityGround() paints both
  makeRoom(T, key, 2);
}
// Is this place's ground still to be fetched? Then wait for loadGround() before drawing.
export const groundWaits = (T, place, season) => !!baked(nameOf(place, season)) && !T.exists(nameOf(place, season));
const finish = (g) => { for (;;) { const r = g.next(); if (r.done) return r.value; } };
function put(z, key, spec, depth) {
  if (!z.textures.exists(key)) {
    makeRoom(z.textures, key);
    const g = finish(ahead.get(key) || bakeSteps(spec())), [c] = makeCanvas(g.w, g.h);
    ahead.delete(key);
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(g.data.buffer), g.w, g.h), 0, 0);
    addArt(z.textures, key, c, S / TILE); if (g.depth) depths[key] = g.depth;
  }
  const s = depths[key], img = z.add.image(0, 0, key).setOrigin(0, 0).setDepth(depth);
  return { img, key, depth: s };
}
// Paint the place at the other end of the tram line while you walk about, a few milliseconds a frame, so arriving there
// is instant. map: () => the place, built only when the work starts. Arriving early just finishes what is left.
export function groundAhead(z, place, map) {
  const season = currentSeason(), key = nameOf(place, season);
  if (baked(key)) { const t = setTimeout(() => loadGround(z.textures, place, season), 2500); z.events.once('shutdown', () => clearTimeout(t)); return; }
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
export function cityGround(z, city) {
  const season = currentSeason();
  return put(z, nameOf(city.place, season), () => groundSpec(city, season), -9.9);
}
// A side zone and the scenery past its edges (world/skirt.js) as one picture, so nothing shows where the map stops.
// rails: [[x, y]] inside the map; spec: extra fields for bakeGround (platforms, squares, stamps, district...).
export function zoneGround(z, id, ground, { rails = [], spec = {} } = {}) {
  const season = currentSeason(), H = ground.length, W = ground[0].length, C = SKIRT.cols, R = SKIRT.rows;
  const out = put(z, `ground_${id}_${season}`, () => {
    const g = []; for (let y = -R; y < H + R; y++) { const row = []; for (let x = -C; x < W + C; x++) { const n = skirtName(ground, x, y); row.push(isGrass(n) && (x < -1 || y < -1 || x > W || y > H) ? 'grass_dark' : n); } g.push(row); }
    const rr = skirtRails(rails, W, H);
    return { W: W + 2 * C, H: H + 2 * R, x0: -C, y0: -R, ground: g, season, district: () => id, rails: rr, railSet: new Set(rr.map(([x, y]) => `${x},${y}`)), ...spec };
  }, -9.9);
  out.img.setPosition(-C * TILE, -R * TILE);
  return out;
}
