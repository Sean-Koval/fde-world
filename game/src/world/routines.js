// Feet use the same 16px ground grid as the player. The seat itself can be solid.
// Only route to the tile immediately in front of it, never to a "nearby" tile
// that might be on the far side of a planting strip or railing.
import { BENCH_FACING, propBoxes, T } from './citymap.js';

const front = { s: [0, 1, 'down'], n: [0, -1, 'up'], e: [1, 0, 'right'], w: [-1, 0, 'left'] };
export function activitySpots(map, grid, mask) {
  const spots = [];
  const rails = new Set((map.tram?.rails || []).map(([x, y]) => grid.idx(x, y)));
  const doors = (map.lots || []).map(l => l.stand).filter(Boolean);
  const open = (tx, ty) => grid.walkable(tx, ty) && mask[grid.idx(tx, ty)] && !rails.has(grid.idx(tx, ty));
  function place(tx, ty, dir) {
    if (!open(tx, ty)) return null;
    const x = tx * T + 8, y = ty * T + 12;
    if (doors.some(d => Math.hypot(d.x - x, d.y - y) < 30)) return null;
    return { tx, ty, x, y, dir };
  }
  for (const prop of map.props) {
    const meal = prop.name === 'cafe_table';
    const facing = meal ? 'n' : BENCH_FACING[prop.name];
    if (!facing) continue;
    const [dx, dy, dir] = front[facing];
    const b = propBoxes(prop.name, prop.x, prop.y).base;
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    const a = place(Math.floor(cx / T) + dx, Math.floor(cy / T) + dy, meal ? 'down' : dir);
    if (!a || Math.hypot(prop.x - a.x, prop.y - a.y) > 28) continue;
    spots.push({ kind: meal ? 'meal' : 'bench', prop, places: [a] });
  }
  // Two people stand on the same side of a path with a full lane left for passing.
  for (let y = 1; y < grid.h - 1; y++) for (let x = 1; x < grid.w - 2; x += 2) {
    if (![y - 1, y + 1].some(row => open(x, row) && open(x + 1, row))) continue;
    const a = place(x, y, 'right'), b = place(x + 1, y, 'left');
    if (a && b) spots.push({ kind: 'chat', places: [a, b] });
  }
  return spots;
}

// Reserve a whole group at once. A missed connection or an interrupted walk
// releases both ends, including anyone already waiting at the meeting point.
export class Reservations {
  active = new Set();

  reserve(spot, people, duration, release) {
    if (people.length !== spot.places.length || new Set(people).size !== people.length ||
        people.some(p => p.activity || p.visit || p.away || p.talking)) return null;
    for (const plan of this.active) {
      if (plan.spot.places.some(a => spot.places.some(b => a.tx === b.tx && a.ty === b.ty))) return null;
    }
    const plan = { spot, people, duration, release, phase: 'going', elapsed: 0, arrived: new Set() };
    this.active.add(plan);
    for (const p of people) p.activity = plan;
    return plan;
  }
  arrive(p) {
    const plan = p.activity;
    if (!plan || plan.phase !== 'going') return;
    plan.arrived.add(p);
    if (plan.arrived.size === plan.people.length) { plan.phase = 'active'; plan.elapsed = 0; }
  }
  advance(ms) {
    for (const plan of this.active) {
      if (plan.people.some(p => p.talking)) continue;
      plan.elapsed += ms;
      if (plan.elapsed >= (plan.phase === 'going' ? 24000 : plan.duration)) this.cancel(plan);
    }
  }
  cancel(plan) {
    if (!this.active.delete(plan)) return;
    for (const p of plan.people) { p.activity = null; plan.release?.(p, plan); }
  }
  clear() { for (const plan of this.active) this.cancel(plan); }
}
