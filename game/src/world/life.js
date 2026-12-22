// City life: pedestrians on the walking lanes. (The city has no cars; the tram is in tram.js.)
// Object counts are modest and pooled (no allocation per frame) to keep 60 fps on mid phones.
import { A, ensurePerson } from './assets.js';
import { astar, simplify } from './pathfind.js';
import { mulberry32 } from './util.js';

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
      const s = scene.add.sprite(x, y, key, 0).setOrigin(0.5, 1).setScale(.5);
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
  // Someone on an errand (a business visit) keeps it: they find another way to the same door, or wait for the
  // way to clear. Only the errand's own time limit (world/visits.js) gives up on it.
  reroute(p, player, avoidPlayer) {
    const avoid = avoidPlayer ? this.aroundPlayer(player) : null;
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
}
