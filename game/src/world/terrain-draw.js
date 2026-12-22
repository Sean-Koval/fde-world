// Draws a side zone's terrain (world/terrain.js) in the game's 3/4 view and gives it colliders: retaining walls and
// grass banks on the lower tile south of each drop, a lip along higher ground's north edge, a thin side face on east
// and west drops, stairs and ramps, gravel and ballast (painted by world/terrain-paint.js; the water is the ground's own).
// One picture per zone and season, drawn under the props. Faces that meet the map's east or west edge carry on past
// it, so a window wider than the map (and the scenery past its edges) never shows a wall cut off in mid air.
// Also the walk across levels for a tap: Zone.js walks straight at a tapped point, which would stop at a wall, so
// terrainWalk() turns a tap into a route along the stairs (world/terrain.js route()).
import { T, terrainColliders, route, turns } from './terrain.js';
import { paintTerrain } from './terrain-paint.js';
import { addArt } from './density.js';
import { hash2 } from './util.js';
import { currentSeason } from './seasons.js';
import { standing } from './follow.js';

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

// A tap on the other side of a wall: walk there by the stairs. Call from the layout's update(z, dt); it reads and
// sets z.target, the point Zone.js walks the player toward, one leg at a time.
export function terrainWalk(z) {
  const t = z.terrain, p = z.player; if (!t || !p) return;
  // tiles where a prop, a building's base or a person is in the way of your feet at the tile's walking point
  // (the middle, feet 12 px down: where a route's legs go); the terrain's own colliders are the route's drops
  if (!z.walkBlock || z.walkBlockN !== z.colliders.length) {
    const set = new Set();
    for (const c of z.colliders) {
      if (c.terrain) continue;
      const x0 = c.x - c.width / 2, y0 = c.y - c.height / 2, x1 = x0 + c.width, y1 = y0 + c.height;
      for (let ty = Math.floor(y0 / T); ty <= Math.floor(y1 / T); ty++) for (let tx = Math.floor(x0 / T); tx <= Math.floor(x1 / T); tx++) {
        if (x0 < tx * T + 13 && x1 > tx * T + 3 && y0 < ty * T + 13 && y1 > ty * T + 6) set.add(`${tx},${ty}`);
      }
    }
    z.walkBlock = set; z.walkBlockN = z.colliders.length;
  }
  const block = (x, y) => z.walkBlock.has(`${x},${y}`);
  const tileOf = (x, y) => [Math.max(0, Math.min(t.W - 1, Math.floor(x / T))), Math.max(0, Math.min(t.H - 1, Math.floor((y - 2) / T)))];
  // a new tap: route to it if a straight walk would cross a drop
  if (z.target && z.target !== z.walkLeg) {
    z.walkRoute = null;
    const from = tileOf(p.x, p.y), to = tileOf(z.target.x, z.target.y);
    if (from[0] !== to[0] || from[1] !== to[1]) {
      const r = route(t, from, to, block);
      if (r && r.length > 2 && (crossesDrop(t, from, to) || crossesBlock(from, to, block))) {
        const legs = turns(r).slice(1, -1).map(([x, y]) => ({ x: x * T + 8, y: y * T + 12 }));
        z.walkRoute = { legs, goal: z.target };
        z.walkLeg = legs.length ? legs.shift() : z.target;
        z.target = z.walkLeg; z.stuck = 0;
      } else z.walkLeg = z.target;
    } else z.walkLeg = z.target;
    return;
  }
  // between legs: Zone.js clears the target on arrival (or when you take over with keys, or get stuck)
  if (z.walkRoute && !z.target) {
    const leg = z.walkLeg, at = standing(p), close = leg && Math.hypot(at.x - leg.x, at.y - leg.y) < 6;
    if (!close) { z.walkRoute = null; return; }
    const next = z.walkRoute.legs.length ? z.walkRoute.legs.shift() : z.walkRoute.goal;
    if (next === z.walkRoute.goal) z.walkRoute = null;
    z.walkLeg = next; z.target = next; z.stuck = 0;
  }
}
// Would a straight line between two tiles run through a prop or a building?
function crossesBlock([ax, ay], [bx, by], block) {
  const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2;
  for (let i = 1; i < n; i++) if (block(Math.round(ax + (bx - ax) * i / n), Math.round(ay + (by - ay) * i / n))) return true;
  return false;
}
// Would a straight line between two tiles cross a drop, a wall or water?
function crossesDrop(t, [ax, ay], [bx, by]) {
  const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2;
  let px = ax, py = ay;
  for (let i = 1; i <= n; i++) {
    const x = Math.round(ax + (bx - ax) * i / n), y = Math.round(ay + (by - ay) * i / n);
    if (x === px && y === py) continue;
    if (!t.walkable(x, y)) return true;
    if (x !== px && y !== py) { if (!(t.step(px, py, x, py) && t.step(x, py, x, y)) && !(t.step(px, py, px, y) && t.step(px, y, x, y))) return true; }
    else if (!t.step(px, py, x, y)) return true;
    px = x; py = y;
  }
  return false;
}
