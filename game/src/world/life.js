// City life: pedestrians on the walking lanes. (The city has no cars; the tram is in tram.js.)
import { world } from './state.js';
import { activitySpots, Reservations } from './routines.js';
import { showActivity, clearActivity } from './activity-art.js';
import { residentNames, residentLines, status } from './residents.js';
import { converse } from './conversation.js';
import { A, ensurePerson } from './assets.js';
import { astar, simplify } from './pathfind.js';
import { mulberry32 } from './util.js';
import { frontDepth } from './solid.js';

const T = 16;
const dirName = (dx, dy) => (Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'));
const ROLES = ['', '', '', 'Director', '', 'Analyst', '', 'VP of Sales', '', ''];

export class Pedestrians {
  constructor(scene, city, grid, pedMask, count = 11) {
    this.scene = scene; this.grid = grid; this.mask = pedMask; this.list = [];
    this.docks = city.place === 'docks';
    this.spots = activitySpots(city, grid, pedMask);
    this.routines = new Reservations();
    this.turn = 0; this.nextActivity = this.docks ? 100 : 1100;
    scene.events.once('shutdown', () => this.routines.clear());
    const rails = new Set((city.tram?.rails || []).map(([x, y]) => grid.idx(x, y)));
    const doors = (city.lots || []).map(l => l.stand).filter(Boolean);
    this.tiles = [];
    for (let i = 0; i < pedMask.length; i++) {
      if (!pedMask[i] || rails.has(i)) continue;
      const x = (i % grid.w) * T + 8, y = Math.floor(i / grid.w) * T + 12;
      if (!doors.some(d => Math.hypot(d.x - x, d.y - y) < 25)) this.tiles.push(i);
    }
    const rnd = mulberry32(Date.now() & 0xffff);
    this.rnd = rnd;
    // Leave the old number of walkers even with a pair talking and two seated.
    if (!this.docks) count += 4;
    for (let i = 0; i < count; i++) {
      const id = city.place + '_ped_' + i;
      let spec; try { spec = A.people.lookFor(id, ROLES[i % ROLES.length], { seed: i }); } catch (e) { spec = null; }
      const key = ensurePerson(scene, 'ppl_' + id, spec || A.people.lookFor('ped' + i, ''));
      const t = city.starts?.[i] ?? this.tiles[(rnd() * this.tiles.length) | 0];
      const x = (t % grid.w) * T + 8, y = ((t / grid.w) | 0) * T + 12;
      const s = scene.add.sprite(x, y, key, 0).setOrigin(0.5, 1);
      s.play(`${key}_idle_down`);
      s.setDepth(y);
      const person = { s, key, index: i, name: residentNames[(i + (this.docks ? 7 : 0)) % residentNames.length], path: null, goal: null, wait: rnd() * 2000, speed: 26 + rnd() * 14, dir: 'down', held: 0, blocked: 0, passing: 0, stall: 0, cx: x, cy: y };
      person.spot = { kind: 'resident', id, person, door: { x, y }, stand: s };
      this.list.push(person);
    }
  }
  // Demand is weighted toward the current neighborhood. Keep other people
  // available for business visits, free walking and spontaneous conversations.
  schedule(player) {
    const kinds = this.docks ? ['fish'] : ['chat', 'bench', 'meal'];
    const kind = kinds[this.turn++ % kinds.length];
    if ([...this.routines.active].some(r => r.spot.kind === kind)) return;
    const distance = a => Math.hypot(a.x - player.x, a.y - player.y);
    const candidates = this.spots.filter(s => s.kind === kind && s.places.every(a => distance(a) > 48));
    candidates.sort((a, b) => distance(a.places[0]) - distance(b.places[0]));
    for (const spot of candidates.slice(0, 6)) if (this.startActivity(spot, player)) return;
  }
  startActivity(spot, player) {
    const free = this.list.filter(p => !p.visit && !p.away && !p.activity && !p.talking &&
      !p.cooldown && (!p.path || p.goal) && Math.hypot(player.x - p.s.x, player.y - p.s.y) > 30);
    const people = [];
    for (const a of spot.places) {
      const distance = p => Math.hypot(p.s.x - a.x, p.s.y - a.y);
      const p = free.filter(q => !people.includes(q)).sort((u, v) => distance(u) - distance(v))[0];
      if (!p || distance(p) > 540) return false;
      people.push(p);
    }
    const duration = { chat: 8700, bench: 13500, meal: 16500, fish: 24000 }[spot.kind] + this.rnd() * 3800;
    const plan = this.routines.reserve(spot, people, duration, (p, r) => {
      clearActivity(p, r);
      p.path = p.goal = p.dest = p.onArrive = null;
      p.wait = 80 + this.rnd() * 350;
      p.cooldown = 4000;
    });
    if (!plan) return false;
    for (const [i, p] of people.entries()) {
      const a = spot.places[i];
      const ok = this.sendTo(p, a.x, a.y, [[a.x, a.y]], q => {
        if (q.activity !== plan) return;
        q.s.setPosition(a.x, a.y).setDepth(a.y);
        this.idle(q, a.dir);
        this.routines.arrive(q);
      });
      if (!ok) { this.routines.cancel(plan); return false; }
    }
    return true;
  }
  nearby(player) {
    if (this.scene.conversation || !player) return null;
    let best = null, closest = 27;
    for (const p of this.list) {
      if (p.path || p.away || p.visit || p.talking || !p.s.visible || p.activity?.phase === 'going') continue;
      const d = Math.hypot(p.s.x - player.x, p.s.y - player.y);
      if (d >= closest) continue;
      best = p.spot; closest = d;
      best.door.x = p.s.x; best.door.y = p.s.y - (this.docks ? 10 : 0);
      best.top = p.s.y - 35;
    }
    return best;
  }
  info({ person: p }) {
    return { title: p.name, status: status[p.activity?.spot.kind] || 'Out for a walk', cls: 'done',
      key: world.touch ? 'TAP TO TALK' : 'E TO TALK' };
  }
  talk({ person: p }) {
    if (p.away || p.visit || p.path || p.talking) return;
    if (!p.activity) this.idle(p, dirName(this.scene.player.x - p.s.x, this.scene.player.y - p.s.y));
    converse(this.scene, p, residentLines(p), 'town-resident', p.name);
  }
  // Pick somewhere to walk to. Targets stay away from the player and from where other people are
  // standing or heading, so people spread out instead of gathering round someone who stands still.
  // avoid: tile indexes the route may not use (the tiles round the player when routing past them).
  pickTarget(p, player, avoid = null, tries = 12) {
    const W = this.grid.w;
    let cx = Math.floor(p.s.x / T), cy = Math.floor((p.s.y - 4) / T);
    if (!this.mask[cy * W + cx]) { const n = this.nearestPed(cx, cy); if (n) [cx, cy] = n; }
    const ptx = player ? Math.floor(player.x / T) : -99, pty = player ? Math.floor((player.y - 4) / T) : -99;
    const taken = [];
    for (const q of this.list) {
      if (q === p || q.away) continue;
      if (q.goal) taken.push(q.goal);
      if (!q.path) taken.push([Math.floor(q.s.x / T), Math.floor((q.s.y - 4) / T)]);
    }
    for (let k = 0; k < tries; k++) {
      const t = this.tiles[(this.rnd() * this.tiles.length) | 0];
      const tx = t % W, ty = (t / W) | 0;
      const d = Math.abs(tx - cx) + Math.abs(ty - cy);
      if (d < 4 || d > 28) continue;
      if (Math.abs(tx - ptx) + Math.abs(ty - pty) < 4) continue;
      if (taken.some(([gx, gy]) => Math.abs(gx - tx) + Math.abs(gy - ty) < 3)) continue;
      const path = astar(this.grid, cx, cy, tx, ty, { allow: (i) => this.mask[i] === 1 && !(avoid && avoid.has(i)), maxNodes: 2500 });
      if (!path || path.length < 2) continue;
      const pts = simplify(path).slice(1).map(([x, y]) => [x * T + 8, y * T + 12]);
      // standing right by the player: only set off in a direction that leads away from them
      if (player && !avoid) {
        const vx = player.x - p.s.x, vy = player.y - p.s.y;
        if (Math.hypot(vx, vy) < 22 && (pts[0][0] - p.s.x) * vx + (pts[0][1] - p.s.y) * vy > 0) continue;
      }
      p.goal = [tx, ty];
      return pts;
    }
    p.goal = null;
    return null;
  }
  nearestPed(x, y) {
    const W = this.grid.w;
    for (let r = 1; r <= 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const i = (y + dy) * W + x + dx;
      if (this.grid.inside(x + dx, y + dy) && this.mask[i]) return [x + dx, y + dy];
    }
    return null;
  }
  // The tiles the player's feet cover, which a route round them must not use. Sidewalks are two tiles
  // wide, so this leaves the other half free to walk past on.
  aroundPlayer(player) {
    const W = this.grid.w, set = new Set();
    for (const [ox, oy] of [[-6, -8], [6, -8], [-6, 0], [6, 0]]) {
      const x = Math.floor((player.x + ox) / T), y = Math.floor((player.y - 4 + oy / 2) / T);
      if (this.grid.inside(x, y)) set.add(y * W + x);
    }
    return set;
  }
  // Something stands in the way: find another way round, or turn and go somewhere else.
  // Someone on an errand (a business visit) keeps it: they find another way to the same door, or wait for the
  // way to clear. Only the errand's own time limit (world/visits.js) gives up on it.
  reroute(p, player, avoidPlayer) {
    const avoid = avoidPlayer ? this.aroundPlayer(player) : null;
    // A blocked social outing can be abandoned. Both people are freed,
    // and a pending arrival callback cannot restart an expired activity.
    if (p.activity) this.routines.cancel(p.activity);
    if (p.visit && p.dest) {
      const { x, y, extra } = p.dest, onArrive = p.onArrive;
      if (!this.sendTo(p, x, y, extra, onArrive, avoid)) { p.held = 0; p.stall = 0; p.cx = p.s.x; p.cy = p.s.y; this.idle(p, p.dir); }
      else p.dodge = 900;   // the new route already keeps off the player's tiles: walk it without stopping again
      return;
    }
    if (p.visit) this.dropVisit(p);
    p.path = this.pickTarget(p, player, avoid, 20) || this.retreat(p, avoid);
    p.held = 0; p.stall = 0; p.passing = 0; p.cx = p.s.x; p.cy = p.s.y;
    if (!p.path) { p.wait = 300 + this.rnd() * 500; this.idle(p, p.dir); }
  }
  // No way past: walk off to a nearby spot that can be reached without going through the player.
  retreat(p, avoid) {
    const W = this.grid.w;
    let cx = Math.floor(p.s.x / T), cy = Math.floor((p.s.y - 4) / T);
    if (!this.mask[cy * W + cx]) { const n = this.nearestPed(cx, cy); if (!n) return null; [cx, cy] = n; }
    const start = cy * W + cx, depth = new Map([[start, 0]]), q = [start], far = [];
    while (q.length && depth.size < 600) {
      const i = q.shift(), d = depth.get(i), x = i % W, y = (i / W) | 0;
      if (d >= 5) far.push(i);
      if (d >= 12) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, j = ny * W + nx;
        if (!this.grid.inside(nx, ny) || depth.has(j) || !this.mask[j] || !this.grid.walkable(nx, ny) || (avoid && avoid.has(j))) continue;
        depth.set(j, d + 1); q.push(j);
      }
    }
    for (let k = 0; k < 6 && far.length; k++) {
      const t = far[(this.rnd() * far.length) | 0], tx = t % W, ty = (t / W) | 0;
      const path = astar(this.grid, cx, cy, tx, ty, { allow: (i) => this.mask[i] === 1 && !(avoid && avoid.has(i)), maxNodes: 1500 });
      if (path && path.length > 1) { p.goal = [tx, ty]; return simplify(path).slice(1).map(([x, y]) => [x * T + 8, y * T + 12]); }
    }
    return null;
  }
  // Send someone to a spot off the sidewalk (a business door): route along the sidewalk to the tile nearest it,
  // then walk the last few steps straight (extra: [[x, y], ...] in px). onArrive(p) runs when they get there.
  // Returns false when there is no route, and leaves them as they were.
  // avoid: tile indexes the sidewalk part of the route may not use (the tiles round the player, when rerouting).
  sendTo(p, x, y, extra, onArrive, avoid = null) {
    const W = this.grid.w;
    let cx = Math.floor(p.s.x / T), cy = Math.floor((p.s.y - 4) / T);
    if (!this.mask[cy * W + cx]) { const n = this.nearestPed(cx, cy); if (!n) return false; [cx, cy] = n; }
    let tx = Math.floor(x / T), ty = Math.floor((y - 4) / T);
    if (!this.grid.inside(tx, ty) || !this.mask[ty * W + tx]) { const n = this.nearestPed(tx, ty); if (!n) return false; [tx, ty] = n; }
    const path = astar(this.grid, cx, cy, tx, ty, { allow: (i) => this.mask[i] === 1 && !(avoid && avoid.has(i)), maxNodes: 4000 });
    if (!path) return false;
    const pts = (path.length > 1 ? simplify(path).slice(1) : []).map(([px, py]) => [px * T + 8, py * T + 12]);
    const route = pts.concat(extra || []);
    if (!route.length) return false;
    p.path = route;
    p.goal = [tx, ty]; p.wait = 0; p.held = 0; p.stall = 0; p.passing = 0; p.cx = p.s.x; p.cy = p.s.y;
    p.onArrive = onArrive || null;
    p.dest = { x, y, extra };
    return true;
  }
  dropVisit(p) {
    const v = p.visit; p.visit = null; p.onArrive = null; p.dest = null;
    if (v?.phase === 'going') { p.path = p.goal = null; p.wait = 0; }
    if (v && v.cancel) try { v.cancel(p); } catch (e) { /* ignore */ }
  }
  idle(p, dir, doing = 'idle') {
    p.dir = dir;
    if (p.s.anims.currentAnim?.key !== `${p.key}_${doing}_${dir}`) { p.s.play(`${p.key}_${doing}_${dir}`, true); p.s.anims.timeScale = 1; }
  }
  // They have arrived somewhere and have a moment: check a phone, think, fold their arms, or just stand.
  settle(p) {
    const r = this.rnd(), dir = ['down', 'left', 'right', 'downleft', 'downright', 'down'][(this.rnd() * 6) | 0];
    this.idle(p, dir, r < 0.22 ? 'phone' : r < 0.32 ? 'think' : r < 0.38 ? 'cross' : 'idle');
    if (r < 0.38) p.wait += 1800;
  }
  update(dt, player) {
    const ms = dt * 1000;
    this.routines.advance(ms);
    this.nextActivity -= ms;
    if (this.nextActivity <= 0 && !world.paused && !this.scene.conversation) {
      this.nextActivity = this.docks ? 1800 : 2600;
      this.schedule(player);
    }
    this.list.forEach((p, i) => {
      const s = p.s;
      if (p.cooldown > 0) p.cooldown = Math.max(0, p.cooldown - ms);
      if (p.talking) return;
      if (p.activity?.arrived.has(p)) {
        if (p.activity.phase === 'active') showActivity(this.scene, p);
        return;
      }
      if (p.away) return; // inside a business (see world/visits.js)
      if (!p.path) {
        p.wait -= ms;
        // don't linger right next to the player or on top of someone else who is standing
        const crowded = Math.hypot(player.x - s.x, player.y - s.y) < 24 ||
          this.list.some(q => q !== p && !q.path && !q.away && Math.hypot(q.s.x - s.x, q.s.y - s.y) < 14);
        if (crowded && this.scene.active !== p.spot) p.wait = Math.min(p.wait, 250);
        if (p.wait <= 0) { p.path = this.pickTarget(p, player); p.held = 0; p.stall = 0; p.cx = s.x; p.cy = s.y; if (!p.path) p.wait = 800; }
        return;
      }
      const [tx, ty] = p.path[0];
      const dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy);
      // the player is right in front: wait a moment, then walk round them or turn back
      const px = player.x - s.x, py = player.y - s.y;
      if (p.dodge > 0) p.dodge -= ms;
      else if (px * dx + py * dy > 0 && Math.hypot(px, py) < 14) {
        p.held = (p.held || 0) + ms;
        this.idle(p, p.dir);
        if (p.held > 600) this.reroute(p, player, true);
        return;
      }
      // someone else is right in front: slow down and give way for a moment, then step past
      let speed = p.speed;
      if (p.passing > 0) p.passing -= ms;
      else {
        for (let j = 0; j < this.list.length; j++) {
          if (j === i || this.list[j].away) continue;
          const q = this.list[j].s, ox = q.x - s.x, oy = q.y - s.y, od = Math.hypot(ox, oy);
          if (od < 11 && d > 0 && (ox * dx + oy * dy) / d > od * 0.5) {
            p.blocked = (p.blocked || 0) + ms;
            speed = p.blocked > 700 ? p.speed : (j < i || !this.list[j].path ? 0 : p.speed * 0.4);
            if (p.blocked > 700) { p.passing = 900; p.blocked = 0; }
            break;
          }
        }
        if (speed === p.speed) p.blocked = 0;
      }
      // no headway for a while (anything at all in the way): plan a fresh route from the nearest sidewalk tile
      p.stall = (p.stall || 0) + ms;
      if (p.stall > 1800) {
        const moved = Math.hypot(s.x - p.cx, s.y - p.cy);
        p.stall = 0; p.cx = s.x; p.cy = s.y;
        if (moved < 4) { this.reroute(p, player, true); return; }
      }
      if (d < 1.5) {
        p.path.shift();
        if (!p.path.length) {
          p.path = null; p.goal = null; p.wait = 1200 + this.rnd() * 3800;
          if (p.onArrive) { const f = p.onArrive; p.onArrive = null; f(p); return; }
          this.settle(p);
        }
        return;
      }
      if (speed <= 0) { this.idle(p, p.dir); return; }
      const step = Math.min(d, speed * dt), nx = s.x + (dx / d) * step, ny = s.y + (dy / d) * step;
      const tram = this.scene.tram || this.scene.passingTram; // it is in the way: wait at its side until it has gone
      if (tram?.hits(nx - 5, ny - 7, 10, 6) && !tram.hits(s.x - 5, s.y - 7, 10, 6)) { p.stall = 0; this.idle(p, p.dir); return; }
      s.x = nx; s.y = ny;
      const nd = dirName(dx, dy);
      if (nd !== p.dir || s.anims.currentAnim?.key !== `${p.key}_walk_${nd}`) { p.dir = nd; s.play(`${p.key}_walk_${nd}`, true); s.anims.timeScale = Math.max(0.62, p.speed / 50); }
      s.setDepth(frontDepth(this.scene.fronts, s.x, s.y));
    });
  }
}
