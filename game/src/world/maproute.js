// The way from where you stand to a place or a company, as lines on the shared map: on foot round the real buildings
// (the same tile search the game walks by), along the roads between the places, and by tram where the way needs it.
import { Grid, astar, simplify } from './pathfind.js';
import { SOLID_TILES, BUILDING_META, lotBoxes, blockedTiles } from './citymap.js';
import { LINKS, linkPoints, regionById, routeOf } from './worldgeo.js';
import { TRAM_NETWORK } from './places.js';

const T = 16, clampTo = (r, x, y) => [Math.max(0, Math.min(r.w - 1, Math.floor(x))), Math.max(0, Math.min(r.h - 1, Math.floor(y)))];
// where a side zone's way ends: by its main door
const HEART = { spire: [20, 13], works: [13, 14], yard: [22, 18], docks: [10, 14], city: null, park: null };
const grids = new WeakMap();
function gridOf(P, place) {
  if (!grids.has(P)) grids.set(P, {});
  const g = grids.get(P); if (g[place]) return g[place];
  const r = regionById(place), ground = P[place].ground, grid = new Grid(r.w, r.h);
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const n = ground[y][x]; grid.set(x, y, SOLID_TILES.has(n) || n === 'grass_dark' && x > 1 && y > 1 && x < r.w - 2 && y < r.h - 2 ? 0 : /^(sidewalk|plaza|path|floor_wood|crosswalk)/.test(n) ? 1 : n.startsWith('road') ? 3 : 4); }
  for (const lot of P[place].lots) { const b = lotBoxes(lot); if (b) for (const s of b.solid || [b.base]) for (const [x, y] of blockedTiles(s) || []) grid.set(x, y, 0); }
  return (g[place] = grid);
}
// The tile in front of a lot's door
export function doorTile(lot) { const m = BUILDING_META[lot.style] || { w: 112, door: [56] }; return [Math.floor((lot.cx - m.w / 2 + m.door[0]) / T), Math.floor(lot.bottom / T) + 1]; }
function walk(grid, r, a, b) {
  const s = grid.nearestWalkable(...clampTo(r, ...a), 8), g = grid.nearestWalkable(...clampTo(r, ...b), 8);
  const p = s && g && astar(grid, s[0], s[1], g[0], g[1], { maxNodes: 12000 });
  return (p ? simplify(p) : [a, b]).map(([x, y]) => [r.x + x + 0.5, r.y + y + 0.5]);
}
// Along the rails of one place, from one tile to another.
function ride(P, place, a, b) {
  const r = regionById(place), on = new Set(P[place].rails.map(([x, y]) => y * r.w + x)), grid = new Grid(r.w, r.h);
  const near = ([x, y]) => P[place].rails.reduce((m, q) => (Math.hypot(q[0] - x, q[1] - y) < Math.hypot(m[0] - x, m[1] - y) ? q : m));
  const p = P[place].rails.length ? astar(grid, ...near(a), ...near(b), { allow: i => on.has(i) }) : null;
  return (p ? simplify(p) : [a, b]).map(([x, y]) => [r.x + x + 0.5, r.y + y + 0.5]);
}
const LINE = LINKS.filter(l => l.kind === 'tram'), local = (id, p) => { const r = regionById(id); return [p[0] - r.x, p[1] - r.y]; };

// P: mapPlaces(); here: the place you're in; at: your tile there; to: { place, lot? } ; live: the city's own walk grid
// when it is the place you're in. Returns { legs: [{ by: 'walk' | 'tram', pts: [[x, y], ...] }], board, alight } or null.
export function planRoute(P, here, at, to, live = null) {
  const hops = routeOf(here, to.place); if (!hops) return null;
  const legs = [], add = (by, pts) => { const l = legs[legs.length - 1]; if (l && l.by === by) l.pts.push(...pts); else legs.push({ by, pts: [...(l ? [l.pts[l.pts.length - 1]] : []), ...pts] }); };
  let pos = at, board = null, alight = null;
  const g = id => (id === here && live) || gridOf(P, id);
  for (let i = 0; i < hops.length - 1; i++) {
    const a = hops[i], b = hops[i + 1], ra = regionById(a);
    const l = LINKS.find(k => k.kind === 'walk' && ((k.a === a && k.b === b) || (k.a === b && k.b === a)));
    if (l) {
      const pts = linkPoints(l, 1), way = l.a === a ? pts : pts.slice().reverse();
      add('walk', [...walk(g(a), ra, pos, local(a, way[0])), ...way]); pos = local(b, way[way.length - 1]);
    } else { // the tram: to the nearest stop, round the loop, down the line through the Docks, and off
      const stops = P[a].stops, far = P[b].stops, st = stops.slice().sort((u, v) => Math.hypot(u.x - pos[0], u.y - pos[1]) - Math.hypot(v.x - pos[0], v.y - pos[1]))[0];
      const off = b === 'city' ? far.find(s => s.id === TRAM_NETWORK.junction) : far[0]; if (!st || !off) return null;
      add('walk', walk(g(a), ra, pos, [st.x, st.y]));
      const [cd, dp] = LINE.map(k => linkPoints(k, 1)), down = [...cd, ...ride(P, 'docks', local('docks', cd[cd.length - 1]), local('docks', dp[0])), ...dp];
      const mid = a === 'city' ? down : down.slice().reverse();
      add('tram', [...ride(P, a, [st.rail ? st.rail.x / T : st.x, st.rail ? st.rail.y / T : st.y], local(a, mid[0])), ...mid, ...ride(P, b, local(b, mid[mid.length - 1]), [off.x, off.y])]);
      board = { place: a, id: st.id, name: st.name, x: ra.x + st.x + 0.5, y: ra.y + st.y + 0.5 }; const rb = regionById(b); alight = { place: b, id: off.id, name: off.name, x: rb.x + off.x + 0.5, y: rb.y + off.y + 0.5 };
      pos = [off.x, off.y];
    }
  }
  const r = regionById(to.place), end = to.at || (to.lot ? doorTile(to.lot) : HEART[to.place]);
  if (end) add('walk', walk(g(to.place), r, pos, end));
  return { legs, hops, board, alight };
}
// How long a route is, in tiles.
export const routeLength = rt => rt.legs.reduce((s, l) => s + l.pts.reduce((a, p, i) => a + (i ? Math.hypot(p[0] - l.pts[i - 1][0], p[1] - l.pts[i - 1][1]) : 0), 0), 0);
