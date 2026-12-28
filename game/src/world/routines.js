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
    // The bypass must reconnect at both ends. An adjacent row alone could
    // be the next section of a narrow path running north to south.
    if (!open(x - 1, y) || !open(x + 2, y)) continue;
    const row = [y - 1, y + 1].find(ty => open(x - 1, ty) && open(x, ty) && open(x + 1, ty) && open(x + 2, ty));
    if (row == null) continue;
    const a = place(x, y, 'right'), b = place(x + 1, y, 'left');
    if (a && b) spots.push({ kind: 'chat', places: [a, b], passage: [
      { tx: x - 1, ty: y }, ...[x - 1, x, x + 1, x + 2].map(tx => ({ tx, ty: row })), { tx: x + 2, ty: y },
    ] });
  }
  // Three in a ring on an open square: two face each other and the third stands in front, with room to pass all round.
  const rings = [];
  for (let y = 2; y < grid.h - 3; y++) for (let x = 2; x < grid.w - 3; x++) {
    let clear = open(x, y) && !rings.some(r => Math.abs(r[0] - x) < 5 && Math.abs(r[1] - y) < 4);
    for (let ty = y - 1; ty <= y + 2 && clear; ty++) for (let tx = x - 1; tx <= x + 2; tx++) if (!open(tx, ty)) { clear = false; break; }
    if (!clear) continue;
    const a = place(x, y, 'right'), b = place(x + 1, y, 'left'), c = place(x, y + 1, 'up');
    if (!a || !b || !c) continue;
    c.x += 8; c.y -= 4;
    rings.push([x, y]);
    spots.push({ kind: 'group', places: [a, b, c], passage: [
      ...[x - 1, x, x + 1, x + 2].map(tx => ({ tx, ty: y - 1 })), { tx: x - 1, ty: y }, { tx: x + 2, ty: y }, { tx: x + 1, ty: y + 1 },
    ] });
  }
  // Things worth stopping at: stand in front, look up at it.
  for (const prop of map.props) {
    if (!LOOK.test(prop.name)) continue;
    const b = propBoxes(prop.name, prop.x, prop.y)?.base; if (!b) continue;
    const a = place(Math.floor((b.x + b.w / 2) / T), Math.floor((b.y + b.h + 5) / T), 'up');
    if (a && Math.abs(prop.x - a.x) < 40) spots.push({ kind: 'look', prop, places: [a] });
  }
  // Waiting for the tram: on the platform, facing the rails.
  for (const st of map.tramStops || []) {
    const pf = st.platform, v = st.axis === 'v';
    for (let y = pf.y0; y <= pf.y1; y++) for (let x = pf.x0; x <= pf.x1; x++) {
      // (the platform itself is not a walking lane: it is enough that one runs right beside it)
      if (!grid.walkable(x, y) || rails.has(grid.idx(x, y)) || ![[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => open(x + i, y + j))) continue;
      const a = { tx: x, ty: y, x: x * T + 8, y: y * T + 12, dir: 'down' };
      if (doors.some(d => Math.hypot(d.x - a.x, d.y - a.y) < 30)) continue;
      const off = v ? st.rail.x - a.x : st.rail.y - a.y;
      if (Math.abs(off) < 11 || Math.abs(off) > 44) continue;
      a.dir = v ? (off > 0 ? 'right' : 'left') : off > 0 ? 'down' : 'up';
      spots.push({ kind: 'wait', stop: st.id, places: [a] });
    }
  }
  return spots;
}
const LOOK = /^(wayfinder|statue|kiosk|fountain|flower_bed|planter$|mailbox|coffee_cart|tree_seat$)/;

// Use the scene's clock, including the day/night override. A lunch table is
// busy at noon, while people linger on the pier at dawn and after work.
export function timeOfDay(hour) {
  if (hour < 5 || hour >= 21) return 'night';
  if (hour < 11) return 'morning';
  if (hour < 14) return 'lunch';
  if (hour < 17) return 'afternoon';
  return 'evening';
}
const pace = {
  morning: { meal: .68, fish: 1.24, chat: .82, look: 1.2 },
  lunch: { meal: 1.32, chat: 1.15, bench: .85 },
  afternoon: { bench: 1.25, fish: .85 },
  evening: { meal: 1.15, chat: 1.3, fish: 1.2 },
  night: { meal: .72, chat: .85, bench: .68, fish: 1.25 },
};
function clock(scene) {
  // The Docks use the city's lighting while its city scene sleeps.
  const city = scene?.hourNow ? scene : scene?.scene?.get?.('City');
  return city?.hourNow ? timeOfDay(city.hourNow()) : null;
}
const intersects = (a, b) => a?.some(p => b.some(q => p.tx === q.tx && p.ty === q.ty));
function occupied(spot, player) {
  return player && spot.places.some(p => Math.hypot(p.x - player.x, p.y - player.y) < 12);
}

// Reserve a whole group at once. A missed connection or an interrupted walk
// releases both ends, including anyone already waiting at the meeting point.
export class Reservations {
  active = new Set();

  reserve(spot, people, duration, release) {
    if (!people.length || people.length !== spot.places.length || new Set(people).size !== people.length ||
        people.some(p => p.activity || p.visit || p.away || p.talking)) return null;
    const scene = people[0].s?.scene;
    if (occupied(spot, scene?.player)) return null;
    for (const { spot: other } of this.active) {
      if (spot.prop && spot.prop === other.prop) return null;
      if (intersects(other.places, spot.places) || intersects(other.passage, spot.places) ||
          intersects(spot.passage, other.places)) return null;
    }
    const period = clock(scene);
    const stay = Math.round(duration * (pace[period]?.[spot.kind] ?? 1));
    const plan = { spot, people, period, duration: stay, release, phase: 'going', elapsed: 0, blocked: 0, arrived: new Set() };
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
      if (plan.people.some(p => p.away || p.s?.active === false)) { this.cancel(plan); continue; }
      if (plan.people.some(p => p.talking)) continue;
      // A player crossing a meeting point shouldn't break a plan. If the player
      // stays there, let both walkers turn aside instead of crowding them.
      plan.blocked = occupied(plan.spot, plan.people[0].s?.scene?.player) ? plan.blocked + ms : 0;
      plan.elapsed += ms;
      if (plan.blocked >= 1200 || plan.elapsed >= (plan.phase === 'going' ? 24000 : plan.duration)) this.cancel(plan);
    }
  }
  cancel(plan) {
    if (!this.active.delete(plan)) return;
    for (const p of plan.people) p.activity = null;
    for (const p of plan.people) plan.release?.(p, plan);
  }
  clear() { for (const plan of this.active) this.cancel(plan); }
}
