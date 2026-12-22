// The company floors: which plan belongs to which company, and everything the scene works out from one (solids, the
// walking grid, where people stand, what can be looked at). Plans are public: rooms, furniture and who stands where.
// What you learn by looking lives with the scenario (scenarios/floors/*.yaml), never here. Format: docs/FLOORS.md.
import { parsePlan, wallSolids, pieceSolid } from '../art/hd/bake.js';
import { PIECES } from '../art/hd/furniture.js';
import { MOUNTS } from '../art/hd/mounts.js';
import { navOf, reach, standBy, U } from './walk.js';

let mods = {}; try { mods = import.meta.glob('./plans/*.js', { eager: true, import: 'default' }); } catch (e) { /* node tests load plans themselves (tests/floors.mjs) */ }
export const PLANS = {};
for (const p of Object.values(mods)) if (p && p.id) PLANS[p.id] = p;
// A company whose plan isn't drawn yet borrows the first one, without its name on the wall.
let spare = null;
export const planFor = id => PLANS[id] || (spare = spare || (p => ({ ...p, id: 'spare', walls: p.walls.filter(w => !['sign_big', 'crest'].includes(w[0])), staff: [], people: {} }))(PLANS['fs-onboard-01']));

// Everything about a plan that doesn't need a picture. Cached: plans never change while the game runs.
const DONE = new Map();
export function floorOf(id, plan = planFor(id)) {
  if (DONE.has(plan)) return DONE.get(plan);
  const g = parsePlan(plan), solids = wallSolids(g), spots = {};
  (plan.items || []).forEach(([n, x, y, o = {}]) => {
    const p = PIECES[n]; if (!p) return; const s = pieceSolid(p, x, y, o); if (s) solids.push(s);
    if (o.id) spots[o.id] = { id: o.id, x: (x + (o.w || p.fw) / 2) * U, y: (y + p.fd) * U, top: y * U - p.rise / 2, face: o.look || (p.seat === 'front' ? 'down' : 'down'), item: n };
  });
  (plan.walls || []).forEach(([n, x, y, o = {}]) => { const m = MOUNTS[n]; if (m && o.id) spots[o.id] = { id: o.id, x: x * U + m.w / 4, y: (y + 2) * U, top: y * U + (o.y ?? m.y) / 2, face: 'down', mount: n }; });
  const nav = navOf(solids, g.W, g.H);
  // the front door: the gap in the front wall
  const low = g.cells.filter(c => c.low).map(c => c.x), row = Math.max(...g.cells.filter(c => c.low).map(c => c.y1)); let d0 = 0, d1 = 0;
  for (let x = 1; x < g.W; x++) if (!low.includes(x) && g.open(x, row)) { d0 = d0 || x; d1 = x + 1; }
  const door = { x: (d0 + d1) / 2 * U, y: (row + 1) * U, x0: d0 * U, x1: d1 * U, inside: { x: (d0 + d1) / 2 * U, y: row * U - 18 } };
  const ok = reach(nav, door.inside.x, door.inside.y);
  const out = { plan, g, solids, nav, door, ok, W: g.W * U, H: g.H * U, spots };
  for (const s of Object.values(spots)) s.stand = standBy(nav, ok, s.x, s.y - 4, s.face);
  out.roomAt = (x, y) => { const k = g.at(Math.floor(x / U), Math.floor(y / U)); return plan.rooms[k] ? plan.rooms[k].name : ''; };
  DONE.set(plan, out);
  return out;
}
export const standFor = (f, p) => { const [x, y] = p.stand ? [p.stand[0] * U, p.stand[1] * U] : standBy(f.nav, f.ok, p.x * U, p.y * U, p.face || 'down') || [p.x * U, p.y * U]; return { x, y }; };
