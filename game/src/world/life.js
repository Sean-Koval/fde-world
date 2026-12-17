// City life: pedestrians on sidewalk routes and cars on lanes that stop for the player at crosswalks.
// Object counts are modest and pooled (no allocation per frame) to keep 60 fps on mid phones.
import { A, ensurePerson, frame, originOf } from './assets.js';
import { astar, simplify } from './pathfind.js';
import { world } from './state.js';
import { mulberry32 } from './util.js';
import { sfx } from '../audio/audio.js';

const T = 16;
const dirName = (dx, dy) => (Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'));
const ROLES = ['', '', '', 'Director', '', 'Analyst', '', 'VP of Sales', '', ''];

export class Pedestrians {
  constructor(scene, city, grid, pedMask, count = 11) {
    this.scene = scene; this.grid = grid; this.mask = pedMask; this.list = [];
    this.tiles = []; for (let i = 0; i < pedMask.length; i++) if (pedMask[i]) this.tiles.push(i);
    const rnd = mulberry32(Date.now() & 0xffff);
    this.rnd = rnd;
    for (let i = 0; i < count; i++) {
      const id = 'ped' + i + '_' + ((rnd() * 9999) | 0);
      let spec; try { spec = A.people.lookFor(id, ROLES[i % ROLES.length], { seed: i }); } catch (e) { spec = null; }
      const key = ensurePerson(scene, 'ppl_ped' + i, spec || A.people.lookFor('ped' + i, ''));
      const t = this.tiles[(rnd() * this.tiles.length) | 0];
      const x = (t % grid.w) * T + 8, y = ((t / grid.w) | 0) * T + 12;
      const s = scene.add.sprite(x, y, key, 0).setOrigin(0.5, 1);
      s.play(`${key}_idle_down`);
      this.list.push({ s, key, path: null, goal: null, wait: rnd() * 2000, speed: 26 + rnd() * 14, dir: 'down', held: 0, blocked: 0, passing: 0, stall: 0, cx: x, cy: y });
    }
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
  reroute(p, player, avoidPlayer) {
    if (p.visit) this.dropVisit(p);
    const avoid = avoidPlayer ? this.aroundPlayer(player) : null;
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
  sendTo(p, x, y, extra, onArrive) {
    const W = this.grid.w;
    let cx = Math.floor(p.s.x / T), cy = Math.floor((p.s.y - 4) / T);
    if (!this.mask[cy * W + cx]) { const n = this.nearestPed(cx, cy); if (!n) return false; [cx, cy] = n; }
    let tx = Math.floor(x / T), ty = Math.floor((y - 4) / T);
    if (!this.grid.inside(tx, ty) || !this.mask[ty * W + tx]) { const n = this.nearestPed(tx, ty); if (!n) return false; [tx, ty] = n; }
    const path = astar(this.grid, cx, cy, tx, ty, { allow: (i) => this.mask[i] === 1, maxNodes: 4000 });
    if (!path) return false;
    const pts = (path.length > 1 ? simplify(path).slice(1) : []).map(([px, py]) => [px * T + 8, py * T + 12]);
    p.path = pts.concat(extra || []);
    if (!p.path.length) return false;
    p.goal = [tx, ty]; p.wait = 0; p.held = 0; p.stall = 0; p.passing = 0; p.cx = p.s.x; p.cy = p.s.y;
    p.onArrive = onArrive || null;
    return true;
  }
  dropVisit(p) {
    const v = p.visit; p.visit = null; p.onArrive = null;
    if (v && v.cancel) try { v.cancel(p); } catch (e) { /* ignore */ }
  }
  idle(p, dir) {
    p.dir = dir;
    if (p.s.anims.currentAnim?.key !== `${p.key}_idle_${dir}`) p.s.play(`${p.key}_idle_${dir}`, true);
  }
  update(dt, player) {
    const ms = dt * 1000;
    this.list.forEach((p, i) => {
      const s = p.s;
      if (p.away) return; // inside a business (see world/visits.js)
      if (!p.path) {
        p.wait -= ms;
        // don't linger right next to the player or on top of someone else who is standing
        const crowded = Math.hypot(player.x - s.x, player.y - s.y) < 24 ||
          this.list.some(q => q !== p && !q.path && !q.away && Math.hypot(q.s.x - s.x, q.s.y - s.y) < 14);
        if (crowded) p.wait = Math.min(p.wait, 250);
        if (p.wait <= 0) { p.path = this.pickTarget(p, player); p.held = 0; p.stall = 0; p.cx = s.x; p.cy = s.y; if (!p.path) p.wait = 800; }
        return;
      }
      const [tx, ty] = p.path[0];
      const dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy);
      // the player is right in front: wait a moment, then walk round them or turn back
      const px = player.x - s.x, py = player.y - s.y;
      if (px * dx + py * dy > 0 && Math.hypot(px, py) < 14) {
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
          this.idle(p, ['down', 'left', 'right', 'down'][(this.rnd() * 4) | 0]);
        }
        return;
      }
      if (speed <= 0) { this.idle(p, p.dir); return; }
      const step = Math.min(d, speed * dt);
      s.x += (dx / d) * step; s.y += (dy / d) * step;
      const nd = dirName(dx, dy);
      if (nd !== p.dir || s.anims.currentAnim?.key !== `${p.key}_walk_${nd}`) { p.dir = nd; s.play(`${p.key}_walk_${nd}`, true); s.anims.timeScale = p.speed / 60; }
      s.setDepth(s.y);
    });
  }
  onCrosswalk(rect) {
    for (const p of this.list) { if (p.away) continue; const s = p.s; if (s.x > rect.x && s.x < rect.x + rect.w && s.y - 4 > rect.y && s.y - 4 < rect.y + rect.h) return true; }
    return false;
  }
}

const COLORS = ['red', 'blue', 'white'];
export class Traffic {
  constructor(scene, city, count = 8) {
    this.scene = scene; this.city = city; this.cars = [];
    this.mapW = city.W * T; this.mapH = city.H * T;
    this.lights = [];
    const rnd = mulberry32(42);
    this.rnd = rnd;
    for (let i = 0; i < count; i++) {
      const lane = city.lanes[i % city.lanes.length];
      const car = this.makeCar(lane);
      // stagger along the lane, away from intersections
      const len = lane.axis === 'h' ? this.mapW : this.mapH;
      car.pos = 60 + rnd() * (len - 120);
      this.place(car);
      this.cars.push(car);
    }
    this.honkT = 0;
  }
  makeCar(lane) {
    const col = COLORS[(this.rnd() * COLORS.length) | 0];
    const f = frame('props', `car_${col}_${lane.axis}`);
    const s = this.scene.add.image(0, 0, f.key, f.frame);
    const [ox, oy] = originOf(f.meta, 0.5, 0.75);
    s.setOrigin(ox, oy);
    s.setFlipX(lane.axis === 'h' && lane.dir < 0);
    s.setFlipY(lane.axis === 'v' && (f.placeholder ? lane.dir > 0 : lane.dir < 0)); // art _v faces down; placeholder faces up
    const glow = this.scene.add.image(0, 0, 'fx_glow').setBlendMode('ADD').setScale(0.45).setAlpha(0).setDepth(9001);
    return { s, lane, pos: 0, v: 40 + this.rnd() * 25, vmax: 42 + this.rnd() * 26, len: lane.axis === 'h' ? 30 : 28, glow, blocked: 0, wait: 0 };
  }
  respawn(car) {
    const lanes = this.city.lanes;
    car.lane = lanes[(this.rnd() * lanes.length) | 0];
    const col = COLORS[(this.rnd() * COLORS.length) | 0];
    const f = frame('props', `car_${col}_${car.lane.axis}`);
    car.s.setTexture(f.key, f.frame);
    const [ox, oy] = originOf(f.meta, 0.5, 0.75); car.s.setOrigin(ox, oy);
    car.s.setFlipX(car.lane.axis === 'h' && car.lane.dir < 0); car.s.setFlipY(car.lane.axis === 'v' && (f.placeholder ? car.lane.dir > 0 : car.lane.dir < 0));
    const len = car.lane.axis === 'h' ? this.mapW : this.mapH;
    car.pos = car.lane.dir > 0 ? -40 : len + 40;
    car.vmax = 42 + this.rnd() * 26; car.v = car.vmax;
    car.len = car.lane.axis === 'h' ? 30 : 28;
    car.wait = this.rnd() * 2500;
  }
  place(car) {
    const { lane } = car;
    if (lane.axis === 'h') { car.s.x = car.pos; car.s.y = lane.at + 6; }
    else { car.s.x = lane.at; car.s.y = car.pos + 10; }
    car.s.setDepth(car.s.y);
  }
  // front point of a car and the box just ahead of it
  aheadBox(car, dist) {
    const { lane } = car; const h = car.len / 2;
    if (lane.axis === 'h') { const fx = car.pos + lane.dir * h; return lane.dir > 0 ? { x: fx, y: lane.at - 7, w: dist, h: 14 } : { x: fx - dist, y: lane.at - 7, w: dist, h: 14 }; }
    const fy = car.pos + lane.dir * h; return lane.dir > 0 ? { x: lane.at - 7, y: fy, w: 14, h: dist } : { x: lane.at - 7, y: fy - dist, w: 14, h: dist };
  }
  // Intersection rule (no gridlock): only a car whose front or centre is already inside an
  // intersection holds it. A car waiting at the edge never blocks the cross street, and a car enters only when
  // there is room for it on the far side, so a queue can't back up into the box.
  update(dt, player, peds) {
    dt = Math.min(dt, 1 / 30); // big frame gaps would make cars overshoot into each other
    const city = this.city;
    const inR = (px, py, r) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
    const over = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    const pfx = player.x, pfy = player.y - 3;
    const live = this.cars.filter(c => c.wait <= 0);
    // centre point of a car along the road (sprite y sits below the lane line)
    const centre = (c) => c.lane.axis === 'h' ? { x: c.pos, y: c.lane.at } : { x: c.lane.at, y: c.pos };
    const front = (c) => { const p = centre(c); const h = c.len / 2 * c.lane.dir; return c.lane.axis === 'h' ? { x: p.x + h, y: p.y } : { x: p.x, y: p.y + h }; };
    // a car holds an intersection once its front or centre is in it; it never waits on the cross street after that
    const inside = (c, r) => { const R = { x: r.x - 1, y: r.y - 1, w: r.w + 2, h: r.h + 2 }; const p = centre(c), f = front(c); return inR(p.x, p.y, R) || inR(f.x, f.y, R); };
    // seconds until a car's front bumper reaches an intersection's near edge
    const eta = (c, r) => { const f = front(c); const edge = c.lane.axis === 'h' ? (c.lane.dir > 0 ? r.x : r.x + r.w) : (c.lane.dir > 0 ? r.y : r.y + r.h); const d = ((c.lane.axis === 'h' ? edge - f.x : edge - f.y) * c.lane.dir); return Math.max(0, d) / Math.max(c.v, 1); };
    // which crosswalks are occupied (player or a pedestrian)
    const busyCross = city.crosswalks.filter(c => inR(pfx, pfy, { x: c.x - 4, y: c.y - 4, w: c.w + 8, h: c.h + 8 }) || peds.onCrosswalk(c));
    // intersection holders by axis: cars whose centre is inside
    const occ = city.intersections.map(r => ({ r, h: false, v: false }));
    for (const c of live) for (const o of occ) if (inside(c, o.r)) o[c.lane.axis] = true;
    let honk = false;
    for (const car of this.cars) {
      if (car.wait > 0) {
        car.wait -= dt * 1000; car.s.setVisible(false); car.glow.setVisible(false);
        // don't enter the map on top of a car already near the lane's start
        if (car.wait <= 0 && live.some(o => o.lane === car.lane && Math.abs(o.pos - car.pos) < car.len + 40)) car.wait = 600;
        continue;
      }
      car.s.setVisible(true);
      let target = car.vmax, byPlayer = false; car.why = '';
      const look = this.aheadBox(car, 26);
      // player in the lane right ahead
      if (inR(pfx, pfy, { x: look.x - 4, y: look.y - 6, w: look.w + 8, h: look.h + 12 })) { target = 0; byPlayer = true; car.why = 'player'; car.blocked += dt; if (car.blocked > 2.5) { honk = true; car.blocked = -4; } }
      else car.blocked = Math.max(0, car.blocked - dt);
      // crosswalk ahead busy (a car already on it carries on)
      for (const c of busyCross) if (over(look, c) && !over({ x: car.s.x - 2, y: car.s.y - 4, w: 4, h: 4 }, c)) { target = 0; car.why = 'crossing'; }
      // car ahead in the same lane
      let ahead = null, gapAhead = Infinity;
      for (const o of live) if (o !== car && o.lane === car.lane) {
        const gap = (o.pos - car.pos) * car.lane.dir;
        if (gap > 0 && gap < gapAhead) { gapAhead = gap; ahead = o; }
      }
      if (ahead && gapAhead < car.len + 18) { target = Math.min(target, gapAhead < car.len + 6 ? 0 : ahead.v * 0.8); if (target === 0 && !car.why) car.why = 'queue'; }
      // intersection ahead: enter only if the cross street isn't holding it and there's room past it
      const stopDist = (car.v * car.v) / (2 * 160) + 8; // braking distance from the front bumper
      const near = this.aheadBox(car, Math.max(10, stopDist));
      for (const o of occ) {
        if (inside(car, o.r) || !over(near, o.r)) continue;
        // a moving car on the cross street that will get there first has the right of way
        // (a stopped car never does, so two queues can't hold each other up)
        const myEta = eta(car, o.r);
        const firstOther = live.some(c => c !== car && c.lane.axis !== car.lane.axis && c.v > 5 && !inside(c, o.r) &&
          over(this.aheadBox(c, (c.v * c.v) / 320 + 8), o.r) && (eta(c, o.r) < myEta || (eta(c, o.r) === myEta && c.lane.axis === 'h')));
        const cross = (car.lane.axis === 'h' ? o.v : o.h) || firstOther;
        const far = car.lane.axis === 'h' ? (car.lane.dir > 0 ? o.r.x + o.r.w : o.r.x) : (car.lane.dir > 0 ? o.r.y + o.r.h : o.r.y);
        const roomPast = !ahead || (ahead.pos - far) * car.lane.dir > car.len + 4;
        if (cross || !roomPast) { target = 0; car.why = car.why || (cross ? 'cross-traffic' : 'no-room'); }
      }
      // safety valve: a car held for a long time (not by the player) leaves and comes back later
      if (car.v < 2 && target === 0 && !byPlayer) car.stuck = (car.stuck || 0) + dt; else car.stuck = 0;
      if (car.stuck > 8) { car.stuck = 0; this.valves = (this.valves || 0) + 1; this.respawn(car); car.s.setVisible(false); car.glow.setVisible(false); continue; }
      const a = target < car.v ? 160 : 45;
      car.v += Math.sign(target - car.v) * Math.min(Math.abs(target - car.v), a * dt);
      car.pos += car.lane.dir * car.v * dt;
      this.place(car);
      const len = car.lane.axis === 'h' ? this.mapW : this.mapH;
      if (car.pos < -60 || car.pos > len + 60) this.respawn(car);
      // headlights at night
      const dark = world.darkness || 0;
      if (dark > 0.3) {
        const fx = car.lane.axis === 'h' ? car.s.x + car.lane.dir * 22 : car.s.x;
        const fy = car.lane.axis === 'h' ? car.s.y - 4 : car.s.y - 10 + car.lane.dir * 20;
        car.glow.setVisible(true).setPosition(fx, fy).setAlpha(Math.min(0.85, dark));
      } else car.glow.setVisible(false);
    }
    if (honk) sfx('honk');
  }
  bodies() { return this.cars.map(c => c.s); }
}
