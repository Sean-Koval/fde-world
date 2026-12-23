// One kind of ground on its own (grass, woodland floor, a path), as the city's ground painter draws it: 16 x 16 tiles that
// repeat without a seam. The side areas cut their curved grass and paths out of these, so an area's own ground runs on into
// the scenery past its edges (ground/layer.js zoneGround) with nothing to show where one picture stops.
import { bakeGround, S } from './bake.js';
export const SOIL = 16 * S;
const kept = new Map();
export function soilOf(name, season) {
  const k = `${name}@${season}`; if (kept.has(k)) return kept.get(k);
  if (kept.size && ![...kept.keys()][0].endsWith('@' + season)) kept.clear();
  const g = bakeGround({ W: 16, H: 16, season, ground: Array.from({ length: 16 }, () => new Array(16).fill(name)) });
  const d = new Uint8ClampedArray(g.data.buffer); kept.set(k, d); return d;
}
export function soilCanvas(name, season) {
  const c = document.createElement('canvas'); c.width = c.height = SOIL; c.getContext('2d').putImageData(new ImageData(soilOf(name, season), SOIL, SOIL), 0, 0); return c;
}
