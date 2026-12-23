// Draws a side zone's terrain (world/terrain.js) in the game's 3/4 view and gives it colliders: retaining walls and
// grass banks on the lower tile south of each drop, a lip along higher ground's north edge, a thin side face on east
// and west drops, stairs and ramps, gravel and ballast (painted by world/terrain-paint.js; the water is the ground's own).
// One picture per zone and season, drawn under the props. Faces that meet the map's east or west edge carry on past
// it, so a window wider than the map (and the scenery past its edges) never shows a wall cut off in mid air.
// A tap across levels is routed by world/zoneway.js, which reads these colliders.
import { T, terrainColliders } from './terrain.js';
import { paintTerrain } from './terrain-paint.js';
import { addArt } from './density.js';
import { hash2 } from './util.js';
import { currentSeason } from './seasons.js';

export const EXTRA = 24;            // tiles drawn past the east and west edges
// Puddles: on flat gravel (ballast) away from walls and rails, a few per map, always in the same places.
export function puddlesOf(t) {
  const out = [];
  for (let y = 1; y < t.H - 1; y++) for (let x = 1; x < t.W - 1; x++) {
    const h = hash2(x * 17 + 3, y * 29 + 1);
    if (h % 13 || t.style[y][x] !== 'ballast' || t.kind[y][x] !== 'walk') continue;
    if ([[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => t.kind[y + dy][x + dx] !== 'walk' || t.level[y + dy][x + dx] !== t.level[y][x])) continue;
    out.push({ x: x * T + 1 + h % 3, y: y * T + 4 + (h >> 4) % 4, w: 12 + (h >> 7) % 3, h: 6 });
  }
  return out;
}

export function drawTerrain(z, t, { id }) {
  const season = currentSeason(), key = `terrain_${id}_${season}`;
  if (!z.textures.exists(key)) {
    const p = paintTerrain(t, season, { extra: EXTRA, puddles: puddlesOf(t) }), c = document.createElement('canvas'); c.width = p.w; c.height = p.h;
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(p.data.buffer), p.w, p.h), 0, 0); addArt(z.textures, key, c, 2);
  }
  z.add.image(-EXTRA * T, 0, key).setOrigin(0, 0).setDepth(-9.58);
  for (const r of terrainColliders(t)) z.addStatic(r.x, r.y, r.w, r.h).terrain = true;
  z.terrain = t;
}
