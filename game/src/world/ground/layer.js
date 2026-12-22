// Puts a baked ground on screen: one picture at two art pixels per unit, under everything. The tile layer beneath it is
// kept for collisions only. A picture is kept per place and season, so walking back in costs nothing.
import { addArt } from '../density.js';
import { currentSeason } from '../seasons.js';
import { bakeGround, S } from './bake.js';
import { groundSpec } from './index.js';
import { SKIRT, skirtName, skirtRails, isGrass } from '../skirt.js';

const T = 16, depths = new Map();
function put(z, key, spec, depth) {
  if (!z.textures.exists(key)) {
    // one place's ground is about 16 MB on the graphics card. The city (or the park) sleeps behind a side zone, so its
    // picture always stays; of the others the last two do.
    const home = /^ground_(city|park)_/, mine = home.test(key), old = z.textures.getTextureKeys().filter((k) => k.startsWith('ground_') && home.test(k) === mine);
    for (const k of old.slice(0, -1)) { z.textures.remove(k); depths.delete(k); }
    const g = bakeGround(spec()), c = document.createElement('canvas'); c.width = g.w; c.height = g.h;
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(g.data.buffer), g.w, g.h), 0, 0);
    addArt(z.textures, key, c, S / T); if (g.depth) depths.set(key, g.depth);
  }
  const s = depths.get(key), img = z.add.image(0, 0, key).setOrigin(0, 0).setDepth(depth);
  return { img, key, depth: s };
}
export function cityGround(z, city) {
  const season = currentSeason();
  return put(z, `ground_${city.place}_${season}`, () => groundSpec(city, season), -9.9);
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
  out.img.setPosition(-C * T, -R * T);
  return out;
}
