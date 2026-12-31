// City life: pedestrians on the walking lanes. (The city has no cars; the tram is in tram.js.)
import { world } from './state.js';
import { activitySpots, Reservations, timeOfDay } from './routines.js';
import { showActivity, clearActivity } from './activity-art.js';
import { residentAt, residentLines, status, wishes, suits, hasUmbrella, indoors, skyOf } from './residents.js';
import { converse } from './conversation.js';
import { actPerson, facePerson } from './people.js';
import { Brollies, emote, clearEmotes } from './brolly.js';
import { Riders } from './riders.js';
import { Dogs } from './dogs.js';
import { StreetNews } from './streetnews.js';
import { A, ensurePerson } from './assets.js';
import { astar, simplify } from './pathfind.js';
import { mulberry32 } from './util.js';
import { frontDepth } from './solid.js';
import { scoreline, HIRE } from '../core/scoreline.js';

const T = 16;
const dirName = (dx, dy) => (Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'));
export const CLEAR = 13.5;     // how much room a walker leaves round someone standing
const CLOSEST = 10;            // and the nearest they ever step to them
const weakest = () => { try { const w = scoreline().weakest; return w && w.now < HIRE ? w.k : null; } catch (e) { return null; } };
const met = new Map();         // name -> how often you have talked, for as long as the page is open

export class Pedestrians {
  constructor(scene, city, grid, pedMask, count = 11) {
    this.scene = scene; this.grid = grid; this.mask = pedMask; this.list = [];
    this.docks = city.place === 'docks';
    // a spot behind a building's picture is a poor place to meet: nobody would see them
    const behind = a => (city.lots || []).some(l => l.left != null && a.x > l.left - 6 && a.x < l.left + l.w + 6 && a.y > l.top && a.y - 12 < l.bottom);
    this.spots = activitySpots(city, grid, pedMask).filter(s => !s.places.some(behind));
    this.routines = new Reservations();
    this.turn = 0; this.nextActivity = this.docks ? 100 : 1100; this.clock = 0;
    this.brollies = new Brollies(scene);
    this.news = new StreetNews(this);
    scene.events.once('shutdown', () => { this.routines.clear(); this.news.stop(); this.brollies.clear(); clearEmotes(scene); });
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
      const from = this.docks ? 7 : 0, r = residentAt(i + from);
      let spec; try { spec = A.people.lookFor('res-' + r.name.toLowerCase(), r.job); } catch (e) { spec = null; }
      const key = ensurePerson(scene, 'ppl_' + id, spec || A.people.lookFor('ped' + i, ''), { soft: true });
      const t = city.starts?.[i] ?? this.tiles[(rnd() * this.tiles.length) | 0];
      const x = (t % grid.w) * T + 8, y = ((t / grid.w) | 0) * T + 12;
      const s = scene.add.sprite(x, y, key, 0).setOrigin(0.5, 1);
      s.play(`${key}_idle_down`);
      s.setDepth(y);
      const person = { s, key, index: i, from, r, name: r.name, job: r.job, brolly: hasUmbrella(i), path: null, goal: null, wait: rnd() * 2000, speed: 27 + ((i * 7) % 15), v: 0, dir: 'down', held: 0, blocked: 0, passing: 0, stall: 0, cx: x, cy: y };
      person.spot = { kind: 'resident', id, person, door: { x, y }, stand: s };
      this.list.push(person);
    }
    this.dogs = new Dogs(scene, this.list);
    this.riders = new Riders(this);
  }
  // The hour and the sky, as everybody on the street sees them.
  now() {
    const hour = this.scene.hourNow?.() ?? this.scene.scene?.get?.('City')?.hourNow?.() ?? new Date().getHours();
    return { period: timeOfDay(hour), sky: skyOf(world.weatherNow || '') };
  }
  isFree(p) { return !p.visit && !p.away && !p.activity && !p.talking && !p.cooldown && !p.errand && (!p.path || p.goal); }
  // Someone near you decides what to do next: their own habit at this hour, or what the town does then. Most people
  // stay free for errands, walks and a word with you.
  schedule(player) {
    const distance = a => Math.hypot(a.x - player.x, a.y - player.y), { period, sky } = this.now();
    if (this.docks) return this.seat('fish', player, null, distance);
    if (this.routines.active.size >= 5) return;
    const near = this.list.filter(p => this.isFree(p)).sort((a, b) => distance(a.s) - distance(b.s));
    const p = near[(this.rnd() * Math.min(8, near.length)) | 0];
    if (!p) return;
    const want = wishes(p.r, period).filter(k => suits(k, sky));
    for (const kind of [want[0], want[1 + ((this.rnd() * (want.length - 1)) | 0)], ['chat', 'look', 'wait'][this.turn++ % 3]]) {
      if (kind === 'errand' || kind === 'home') { if (this.goIndoors?.(p, player, kind === 'home' ? 26000 : 6000)) return; }
      else if (kind && this.seat(kind, player, p, distance)) return;
    }
  }
  seat(kind, player, p, distance) {
    if ([...this.routines.active].filter(r => r.spot.kind === kind).length >= (kind === 'chat' || kind === 'look' || kind === 'wait' ? 2 : 1)) return false;
    const candidates = this.spots.filter(s => s.kind === kind && s.places.every(a => distance(a) > 48) && distance(s.places[0]) < 620);
    candidates.sort((a, b) => distance(a.places[0]) - distance(b.places[0]));
    // not always the nearest: any of the first few, starting somewhere different each time
    const few = candidates.slice(0, 9), at = (this.rnd() * few.length) | 0;
    for (let i = 0; i < Math.min(6, few.length); i++) if (this.startActivity(few[(at + i) % few.length], player, p)) return true;
    return false;
  }
  startActivity(spot, player, lead = null) {
    const free = this.list.filter(p => !p.visit && !p.away && !p.activity && !p.talking && !p.errand &&
      !p.cooldown && (!p.path || p.goal) && Math.hypot(player.x - p.s.x, player.y - p.s.y) > 30);
    const people = [];
    for (const a of spot.places) {
      const distance = p => Math.hypot(p.s.x - a.x, p.s.y - a.y);
      const p = !people.length && lead && free.includes(lead) && distance(lead) < 540 ? lead
        : free.filter(q => !people.includes(q)).sort((u, v) => distance(u) - distance(v))[0];
      if (!p || distance(p) > 540) return false;
      people.push(p);
    }
    const duration = { chat: 9500, group: 13000, bench: 13500, meal: 16500, fish: 24000, look: 6500, wait: 30000 }[spot.kind] + this.rnd() * 3800;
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
    return { title: p.name, status: status[p.activity?.spot.kind] || p.job, cls: 'done',
      key: world.touch ? 'TAP TO TALK' : 'E TO TALK' };
  }
  talk({ person: p }) {
    if (p.away || p.visit || p.path || p.talking) return;
    const n = met.get(p.name) || 0, { period, sky } = this.now(), pl = this.scene.player;
    if (!p.activity) this.idle(p, dirName(pl.x - p.s.x, pl.y - p.s.y));
    met.set(p.name, n + 1);
    p.wait = Math.max(p.wait, 1500);
    converse(this.scene, p, residentLines(p, { period, sky, met: n, need: weakest(), rnd: this.rnd }), 'town-resident', `${p.name}, ${p.job}`, { period, sky });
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
  // The tiles nobody may stop in or walk through without brushing the player. Measured from where feet stand in a
  // tile (its middle, low down). It used to count only the tiles the player's own feet covered, and the next row down
  // starts 8 px away: a way round that led straight back into the player, again and again.
  aroundPlayer(player) {
    const W = this.grid.w, set = new Set(), cx = Math.floor(player.x / T), cy = Math.floor((player.y - 4) / T);
    for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++)
      if (this.grid.inside(x, y) && (Math.hypot(x * T + 8 - player.x, y * T + 12 - player.y) < CLEAR || (x === cx && y === cy))) set.add(y * W + x);
    return set;
  }
  // Someone stands on the way ahead: bend the route round them and carry on to the same place, without stopping.
  bypass(p, player) {
    const W = this.grid.w, avoid = this.aroundPlayer(player), route = p.path;
    // join the old route again at its first point clear of them
    let j = 0;
    while (j < route.length && Math.hypot(route[j][0] - player.x, route[j][1] - player.y) < CLEAR + 8) j++;
    if (j >= route.length) return false;
    let cx = Math.floor(p.s.x / T), cy = Math.floor((p.s.y - 4) / T);
    if (!this.mask[cy * W + cx]) return false;
    const [jx, jy] = route[j], tx = Math.floor(jx / T), ty = Math.floor((jy - 4) / T);
    if (!this.grid.inside(tx, ty) || !this.mask[ty * W + tx]) return false;
    const path = astar(this.grid, cx, cy, tx, ty, { allow: i => this.mask[i] === 1 && !avoid.has(i), maxNodes: 700 });
    if (!path || path.length > 14) return false;
    const pts = simplify(path).slice(1).map(([x, y]) => [x * T + 8, y * T + 12]);
    p.path = pts.concat(route.slice(j + (pts.length ? 1 : 0)));
    return p.path.length > 0;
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
      else {
        p.dodge = 900;   // the new route already keeps off the player's tiles
        if (avoid && !this.opens(p, p.path, player)) { const step = this.nearestAway(p, player, avoid); if (step) this.sendTo(p, x, y, extra, onArrive, avoid, step); }
      }
      // you are standing on their very doorstep: after a polite moment they slip past your shoulder
      if (avoidPlayer && (p.kept = (p.kept || 0) + 1) > 4) { p.kept = 0; p.squeeze = 1100; }
      return;
    }
    if (p.visit) this.dropVisit(p);
    p.rush = 0; p.errand = null;
    // a way whose first steps don't brush past them either; failing that, straight back
    p.path = null;
    for (let i = 0; i < 5 && !p.path; i++) { const r = i < 3 ? this.pickTarget(p, player, avoid, 12) : this.retreat(p, avoid); if (r && (!avoid || this.opens(p, r, player))) p.path = r; }
    if (!p.path && avoid) { const home = this.nearestAway(p, player, avoid); if (home) p.path = [home]; }
    p.held = 0; p.stall = 0; p.passing = 0; p.cx = p.s.x; p.cy = p.s.y;
    if (!p.path) { p.wait = 300 + this.rnd() * 500; this.idle(p, p.dir); }
  }
  // Do the first steps of this route lead clear of the player?
  opens(p, r, player) {
    const [x, y] = r[0], dx = x - p.s.x, dy = y - p.s.y, l = Math.hypot(dx, dy) || 1, px = player.x - p.s.x, py = player.y - p.s.y;
    return (px * dx + py * dy) / l <= 0 || Math.abs(px * dy - py * dx) / l >= CLOSEST;
  }
  // The middle of a tile beside them that is further from the player than they are now.
  nearestAway(p, player, avoid) {
    const W = this.grid.w, cx = Math.floor(p.s.x / T), cy = Math.floor((p.s.y - 4) / T), now = Math.hypot(player.x - p.s.x, player.y - p.s.y); let best = null, bd = now;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = cx + dx, y = cy + dy, i = y * W + x; if ((dx && dy) || !this.grid.inside(x, y) || !this.mask[i] || !this.grid.walkable(x, y) || avoid.has(i)) continue;
      const d = Math.hypot(player.x - x * T - 8, player.y - y * T - 12); if (d > bd) { bd = d; best = [x * T + 8, y * T + 12]; }
    }
    return best;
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
  // from: start from this point ([x, y] in px, one step away) instead of from where they stand.
  sendTo(p, x, y, extra, onArrive, avoid = null, from = null) {
    const W = this.grid.w;
    let cx = Math.floor((from ? from[0] : p.s.x) / T), cy = Math.floor(((from ? from[1] : p.s.y) - 4) / T);
    if (!this.mask[cy * W + cx]) { const n = this.nearestPed(cx, cy); if (!n) return false; [cx, cy] = n; }
    let tx = Math.floor(x / T), ty = Math.floor((y - 4) / T);
    if (!this.grid.inside(tx, ty) || !this.mask[ty * W + tx]) { const n = this.nearestPed(tx, ty); if (!n) return false; [tx, ty] = n; }
    const path = astar(this.grid, cx, cy, tx, ty, { allow: (i) => this.mask[i] === 1 && !(avoid && avoid.has(i)), maxNodes: 4000 });
    if (!path) return false;
    const pts = (path.length > 1 ? simplify(path).slice(1) : []).map(([px, py]) => [px * T + 8, py * T + 12]);
    const route = (from ? [from] : []).concat(pts, extra || []);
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
    p.dir = dir; p.s.personDir = dir;
    if (p.brolly && this.sky?.sky === 'rain') doing = 'brolly';
    if (p.s.anims.currentAnim?.key !== `${p.key}_${doing}_${dir}`) { p.s.play(`${p.key}_${doing}_${dir}`, true); p.s.anims.timeScale = 1; }
  }
  // They have arrived somewhere and have a moment: check a phone, think, fold their arms, or just stand.
  settle(p) {
    const r = this.rnd(), dir = ['down', 'left', 'right', 'downleft', 'downright', 'down'][(this.rnd() * 6) | 0];
    this.idle(p, dir, r < 0.34 ? p.r.habit || 'idle' : r < 0.42 ? 'phone' : r < 0.48 ? 'think' : 'idle');
    if (r < 0.48) p.wait += 1800;
  }
  update(dt, player) {
    const ms = dt * 1000;
    this.clock += ms;
    this.routines.advance(ms);
    this.nextActivity -= ms;
    const { sky } = this.sky = this.now();
    if (this.nextActivity <= 0 && !world.paused && !this.scene.conversation) {
      this.nextActivity = this.docks ? 1800 : 1500;
      this.schedule(player);
    }
    // the first drops: whoever is sitting outside gets up
    if (sky === 'rain' && this.wasSky !== 'rain') for (const r of [...this.routines.active]) if (!suits(r.spot.kind, sky)) this.routines.cancel(r);
    this.wasSky = sky;
    this.news.update(ms, player);
    const pv = player.body?.velocity, pace = pv ? Math.hypot(pv.x, pv.y) : 0;
    if ((this.nodT = (this.nodT || 0) - ms) <= 0) { this.nodT = 700; this.greet(); }
    for (let i = 0; i < this.list.length; i++) this.step(this.list[i], i, dt, ms, player, pace, sky);
    this.brollies.update(this.list, sky === 'rain');
    this.dogs.update(dt, player);
    this.riders.update(ms);
  }
  // Neighbours know each other: whoever is standing waves at somebody walking by.
  greet() {
    if (world.reducedMotion || this.scene.conversation) return;
    for (const p of this.list) {
      if (p.path || !this.isFree(p) || p.waved > this.clock) continue;
      const q = this.list.find(o => o !== p && o.path && !o.away && Math.abs(o.s.x - p.s.x) < 38 && Math.abs(o.s.y - p.s.y) < 26);
      if (!q) continue;
      p.waved = this.clock + 15000 + this.rnd() * 15000;
      if (this.rnd() < 0.4) continue;
      p.dir = dirName(q.s.x - p.s.x, q.s.y - p.s.y); p.wait = Math.max(p.wait, 1300);
      actPerson(p.s, 'wave', { dir: p.dir, times: 3 });
      return;
    }
  }
  // Notice the player: look up as they come by, wave if you have talked, and step back from a runner.
  notice(p, ms, player, pace) {
    const dx = player.x - p.s.x, dy = player.y - p.s.y, d = Math.hypot(dx, dy);
    if (p.shy > 0) p.shy -= ms;
    if (d > 60) p.seen = false;
    if (pace > 100 && d < 22 && !(p.shy > 0)) {
      p.shy = 14000; p.seen = true;
      emote(this.scene, p.s, '!');
      if (!p.path) { facePerson(p.s, player.x, player.y, 'idle'); p.dir = dirName(dx, dy); p.wait = Math.max(p.wait, 700); }
      this.news.ranPast(p);
    } else if (d < 40 && !p.seen && !p.path && !p.activity && pace < 100) {
      p.seen = true; p.dir = dirName(dx, dy);
      p.wait = Math.max(p.wait, 1600);
      if (met.has(p.name)) { emote(this.scene, p.s, 'note'); this.news.again(p); if (!world.reducedMotion) { actPerson(p.s, 'wave', { dir: p.dir, times: 3 }); return; } }
      this.idle(p, p.dir);
    }
  }
  step(p, i, dt, ms, player, pace, sky) {
    const s = p.s;
    if (p.cooldown > 0) p.cooldown = Math.max(0, p.cooldown - ms);
    if (p.talking || p.away) return;
    if (p.activity?.arrived.has(p)) {
      if (p.activity.phase === 'active') showActivity(this.scene, p);
      return;
    }
    this.notice(p, ms, player, pace);
    if (!p.path) {
      p.v = 0; p.wait -= ms;
      // don't linger right next to the player or on top of someone else who is standing
      const crowded = Math.hypot(player.x - s.x, player.y - s.y) < 20 ||
        this.list.some(q => q !== p && !q.path && !q.away && Math.hypot(q.s.x - s.x, q.s.y - s.y) < 14);
      if (crowded && this.scene.active !== p.spot) p.wait = Math.min(p.wait, 250);
      if (p.wait <= 0) { p.path = this.pickTarget(p, player); p.held = 0; p.stall = 0; p.cx = s.x; p.cy = s.y; if (!p.path) p.wait = 800; }
      return;
    }
    const [tx, ty] = p.path[0], last = p.path.length === 1;
    const dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy);
    const px = player.x - s.x, py = player.y - s.y, pd = Math.hypot(px, py);
    // the player is on the way ahead: curve past them while there is still room, and only then wait or turn back
    if (p.dodge > 0) p.dodge -= ms;
    if (p.squeeze > 0) p.squeeze -= ms;
    else if (pd < 40 && d > 0) {
      const along = (px * dx + py * dy) / d, off = Math.abs(px * dy - py * dx) / d;
      const inWay = along > 0 && off < CLOSEST + 1.5 && along - CLEAR < d;
      if (inWay && !(p.dodge > 0) && pace < 20) { p.dodge = 450; if (this.bypass(p, player)) return; }
      if (inWay && off < CLOSEST && pd < CLEAR) {
        p.held = (p.held || 0) + ms; p.v = 0;
        this.idle(p, p.dir);
        if (p.held > 350) this.reroute(p, player, true);
        return;
      }
    }
    // someone else is right in front: slow down and give way for a moment, then step past
    const hurry = p.rush || (sky === 'rain' && !p.brolly ? 1.45 : 1);
    let speed = p.speed * hurry;
    const full = speed;
    if (p.passing > 0) p.passing -= ms;
    else {
      for (let j = 0; j < this.list.length; j++) {
        if (j === i || this.list[j].away) continue;
        const q = this.list[j].s, ox = q.x - s.x, oy = q.y - s.y;
        if (ox > 11 || ox < -11 || oy > 11 || oy < -11) continue;
        const od = Math.hypot(ox, oy);
        if (od < 11 && d > 0 && (ox * dx + oy * dy) / d > od * 0.5) {
          p.blocked = (p.blocked || 0) + ms;
          speed = p.blocked > 700 ? full : (j < i || !this.list[j].path ? 0 : full * 0.4);
          if (p.blocked > 700) { p.passing = 900; p.blocked = 0; }
          break;
        }
      }
      if (speed === full) p.blocked = 0;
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
        p.path = null; p.goal = null; p.v = 0; p.wait = 1200 + this.rnd() * 3800;
        if (p.onArrive) { const f = p.onArrive; p.onArrive = null; f(p); return; }
        this.settle(p);
      }
      return;
    }
    if (speed <= 0) { p.v = 0; this.idle(p, p.dir); return; }
    // set off and pull up like someone with weight: a step to get going, a step to stop
    if (last && !p.visit) speed = Math.min(speed, Math.max(11, d * 3.2));
    p.v += Math.max(-140 * dt, Math.min(95 * dt, speed - p.v)); if (p.v < 9) p.v = 9;
    const go = Math.min(d, p.v * dt), nx = s.x + (dx / d) * go, ny = s.y + (dy / d) * go;
    // never a step closer to someone they are already beside
    const nd2 = Math.hypot(player.x - nx, player.y - ny);
    if (nd2 < CLOSEST && nd2 < pd && !(p.squeeze > 0)) { p.held = (p.held || 0) + ms; p.v = 0; this.idle(p, p.dir); if (p.held > 350) this.reroute(p, player, true); return; }
    p.held = 0;
    const tram = this.scene.tram || this.scene.passingTram; // it is in the way: wait at its side until it has gone
    if (tram?.hits(nx - 5, ny - 7, 10, 6) && !tram.hits(s.x - 5, s.y - 7, 10, 6)) { p.stall = 0; p.v = 0; this.idle(p, p.dir); return; }
    s.x = nx; s.y = ny;
    const nd = dirName(dx, dy), wet = sky === 'rain' && p.brolly;
    const gait = wet ? 'brollywalk' : hurry > 1.3 && p.v > 46 ? 'run' : 'walk', id = `${p.key}_${gait}_${nd}`;
    if (nd !== p.dir || s.anims.currentAnim?.key !== id) {
      const cur = s.anims.currentAnim?.key || '', on = /_(walk|run|brollywalk)_/.test(cur) ? (s.anims.currentFrame?.index || 1) - 1 : 0;
      p.dir = nd; s.personDir = nd; s.play(on ? { key: id, startFrame: on } : id, true); // the same foot stays in front
    }
    s.anims.timeScale = Math.max(0.5, p.v / (gait === 'run' ? 78 : 52)); // feet keep up with the ground
    s.setDepth(frontDepth(this.scene.fronts, s.x, s.y));
  }
}
