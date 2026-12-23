// What the ground round a company's floor is, tile by tile, for the City's own painter (world/ground). Pure, so
// tests/world/surroundings.test.mjs can check it; floors/outside.js turns it into the picture.
import { groundSpec, partSpec } from '../world/ground/index.js';
import { MARGIN } from '../art/hd/bake.js';

const T = 16;
// Rooms open to the sky whose floor is the town's own ground: the same painter does them, so a courtyard's grass is the
// grass over its wall, under snow when that is.
export const GARDEN = { law_lawn: 'grass', money_lawn: 'grass', health_turf: 'grass', grid_gravel: 'path' };
// The map for it: w x h tiles from (tx, ty) of the company's own place. Pure (tests/world/surroundings.test.mjs).
export function roundSpec(st, season, f, tx, ty, w, h, X0, Y0) {
  const g = f.g, frontRow = MARGIN.top + g.H, base = st ? partSpec(groundSpec(st.city, season), tx, ty, w, h) : { W: w, H: h, x0: tx, y0: ty, season, district: () => 'park' };
  const street = (x, y) => (st ? base.ground[y][x] : 'grass'), yards = (f.plan.outside?.yards || []);
  // the middle of a tile, in the plan's own tiles
  const px = (x) => ((tx + x + 0.5) * T - X0) / T - MARGIN.x, yardAt = (x, y) => yards.find(([a, b, c, d]) => px(x) >= a && px(x) < c && y - MARGIN.top >= b && y - MARGIN.top < d);
  // a garden runs on under half of the walls round it
  const rooms = f.plan.rooms || {}, garden = (x, y) => { const q = y - MARGIN.top; for (let a = Math.floor(px(x) - 0.99); a <= px(x) + 0.99; a++) for (const b of [q, q - 1, q + 1]) { const n = GARDEN[rooms[g.at(a, b)]?.floor]; if (n) return n; } return null; };
  const paved = (n) => !n.startsWith('grass') && !n.startsWith('hedge'), laid = new Map(), ground = [];
  for (let y = 0; y < h; y++) ground.push(Array.from({ length: w }, (_, x) => {
    if (y >= frontRow) return street(x, y);
    const bed = garden(x, y); if (bed) return bed;
    const at = yardAt(x, y); if (at) { laid.set(`${tx + x},${ty + y}`, at[4] || 'concrete'); return 'plaza'; }
    return street(x, frontRow).startsWith('grass_dark') ? 'grass_dark' : 'grass';                  // the woods beside the street go on, too
  }));
  // a yard's way out: down to the street, over whatever verge is between
  for (let x = 0; x < w; x++) { const at = laid.get(`${tx + x},${ty + frontRow - 1}`); if (!at) continue; let y = frontRow; while (y < h && !paved(ground[y][x])) y++; if (y < h) for (let k = frontRow; k < y; k++) { ground[k][x] = 'plaza'; laid.set(`${tx + x},${ty + k}`, at); } }
  // under the building nothing shows, so nothing is painted
  const solid = (x, y) => { const a = Math.floor(px(x)); return [a, a + 1].every((q) => g.at(q, y - MARGIN.top) !== ' '); }, skip = (x, y) => y < frontRow - 1 && [-1, 0, 1].every((a) => [0, 1].every((b) => solid(x + a, y + b))) && ![-1, 0, 1].some((a) => garden(x + a, y));
  return { ...base, ground, skip, paving2: (x, y) => laid.get(`${x},${y}`) || base.paving2?.(x, y), beds: base.beds && new Set([...base.beds].filter((k) => +k.split(',')[1] >= ty + frontRow)), mown: base.mown && ((x, y) => (y >= ty + frontRow ? base.mown(x, y) : 0)),
    rails: (base.rails || []).filter(([, y]) => y >= ty + frontRow), cut: (base.cut || []).filter(([, y]) => y >= ty + frontRow), platforms: (base.platforms || []).filter((p) => p.platform.y0 >= ty + frontRow), crossings: (base.crossings || []).filter((c) => c.y0 >= ty + frontRow), trees: base.trees && base.trees.filter((t) => t.y >= ty + frontRow) };
}
