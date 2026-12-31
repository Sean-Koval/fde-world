// The tram: a two-car tram that runs round its loop of rails (citymap.js buildCity -> city.tram), stops at each
// stop for a few seconds and rings a soft bell. The rails are ordinary paving you can walk on, but the tram itself is
// solid (hits): you walk round it. It never runs you down: it waits while you stand on the rails in front of it, or
// anywhere it would touch you, and rings now and then if you keep it waiting. It turns see-through while it hides you.
// When you ride to the other place it leaves the loop at the junction and runs out along the Harbor Park line
// (city.tram.branch) past the map's edge; in the other place it comes in along that place's end of the line.
// The rails, the platforms' edges and the squares' artwork are part of the ground (world/ground/artwork.js).
import { makeCanvas } from './util.js';
import { setDensity, artCanvas, addArt } from './density.js';
import { TRAM, STOP_META } from './tram-meta.js';
import { doorPhase } from './street-detail.js';
import { world } from './state.js';
import { sfx } from '../audio/audio.js';
import { LIT } from './lit.js';

const T = 16;
const CAR = 40, GAP = 2;          // car length along the rails and the gap between the two cars (px)
const VMAX = 38, ACC = 16, DEC = 34; // px/s, px/s^2
const DWELL = 4.2;                // seconds at a stop
const HOLD = 14;                  // how much longer it waits for you on the platform
const BODY = CAR * 2 + GAP;       // the whole tram, front to back
const LATERAL = 12;               // how close to the rails' middle counts as "on the rails" (px)

// ------------------------------------------------------------------ art
// The cars are drawn by tools/art/vol/tram.py, one picture for each way a car can run (e, w, n, s), as the leading or the
// trailing car, with its doors shut, sliding or open, and one every nine degrees between those for the corners. Every picture's origin is the middle of the car on the rails.
export function makeTramTextures(scene) {
  const tex = scene.textures.get('bld_tram'); if (!tex || tex.has('e_front_0|day')) return;
  if (!tex.customData.density) setDensity(tex, 2);
  for (const [n, m] of Object.entries(TRAM)) for (const [k, f] of Object.entries(m.f)) if (!tex.has(`${n}|${k}`)) tex.add(`${n}|${k}`, 0, f[0] / 2, f[1] / 2, f[2] / 2, f[3] / 2);
}
// The stops' shelters stand among the street furniture (world/assets.js): their frame, size, anchor and what blocks you.
export function tramProps(scene) {
  if (!scene.textures.exists('bld_tram')) return {};
  makeTramTextures(scene);
  const out = {};
  for (const name of ['tram_stop', 'tram_stop_v']) { const m = STOP_META[name]; out[name] = { key: 'bld_tram', frame: `${name}|day`, meta: { w: m.w, h: m.h, anchor: m.a, collide: { x: m.c[0], y: m.c[1], w: m.c[2], h: m.c[3] }, over: ['lit', 'snow'].map(k => { const f = TRAM[name].f, [, , , , ox, oy] = f[k]; return { kind: k, frame: `${name}|${k}`, x: (ox - f.day[4]) / 2, y: (oy - f.day[5]) / 2 }; }) }, placeholder: false }; }
  return out;
}
// Round a corner the rails bend through a quarter circle (world/ground/artwork.js), and a car stands on two sets of
// wheels: the front ones follow the bend first, the back ones after, and the car lies along the line between them.
const BEND = 8, WHEELS = 12, STEP = 9;   // the bend's radius; wheels this far from the car's middle; degrees between pictures
export function bendAt(segs, i, t, loop) {
  const g = segs[i], n = segs.length, prev = loop ? segs[(i + n - 1) % n] : segs[i - 1], next = loop ? segs[(i + 1) % n] : segs[i + 1];
  let a = null, b = null, u = 0;
  if (prev && prev.axis !== g.axis && t >= 0 && t < BEND) { a = prev; b = g; u = (BEND + t) / (2 * BEND); }
  else if (next && next.axis !== g.axis && t <= g.len && g.len - t < BEND) { a = g; b = next; u = (BEND - g.len + t) / (2 * BEND); }
  if (!a) return { x: g.a[0] + g.dx * t, y: g.a[1] + g.dy * t };
  const [cx, cy] = b.a, c = BEND * (1 - Math.cos(u * Math.PI / 2)), s = BEND * (1 - Math.sin(u * Math.PI / 2));
  return { x: cx + b.dx * c - a.dx * s, y: cy + b.dy * c - a.dy * s };
}
// Where a car stands: its middle, and its heading in degrees clockwise from east. bend(back): a point on the bent rails.
export function carPose(bend, back) {
  const f = bend(back - WHEELS), r = bend(back + WHEELS), deg = (Math.atan2(f.y - r.y, f.x - r.x) * 180 / Math.PI + 360) % 360;
  return { x: (f.x + r.x) / 2, y: (f.y + r.y) / 2, deg, up: Math.abs(Math.sin(deg * Math.PI / 180)) };
}
const WAY = { 0: 'e', 90: 's', 180: 'w', 270: 'n' };
function dressCar(c, at, phase, dark) {
  const d = (Math.round(at.deg / STEP) * STEP) % 360, end = c.front ? 'front' : 'rear', n = WAY[d] ? `${WAY[d]}_${end}_${d % 180 ? Math.min(1, phase) : phase}` : `t${d}_${end}`;
  const m = TRAM[n], tilt = 2 / Math.PI * Math.asin(Math.min(1, at.up)), x = Math.round(at.x * 2) / 2, y = Math.round((at.y + 3 * (1 - tilt)) * 2) / 2;
  if (c.name !== n) { c.name = n; c.s.setTexture('bld_tram', `${n}|day`).setOrigin(0, 0); c.lit.setTexture('bld_tram', m.f.lit ? `${n}|lit` : `${n}|day`).setOrigin(0, 0); }
  // x0, u1: the frame's left and top measured from the car's middle on the rails
  c.s.setPosition(x + m.x0 + m.f.day[4] / 2, y - m.u1 + m.f.day[5] / 2);
  const l = m.f.lit || m.f.day; // the gangway end of a car has nothing that shines
  c.lit.setPosition(x + m.x0 + l[4] / 2, y - m.u1 + l[5] / 2).setAlpha(m.f.lit && dark > 0.25 ? Math.min(0.95, dark * 1.2) : 0);
  c.s.setDepth(at.y + 6 + (CAR / 2 - 6) * at.up);
}

// ------------------------------------------------------------------ its light after dark
// The windows throw a warm patch each on the paving, the leading lamp a beam along the rails ahead, and the last car
// carries a red tail lamp. Flat steps of light, like the lamps' pools (world/light.js), never a smooth blur.
const STEPS = [[1, 0.16], [0.74, 0.14], [0.46, 0.12]];
function lightTextures(T) {
  if (T.exists('tram_spill')) return;
  const make = (key, w, h, draw) => { const [c, x] = artCanvas(w, h); draw(x, w * 2, h * 2); addArt(T, key, c); };
  // seen from the south the light falls towards you: brightest by the car, gone a few steps out
  const fall = (k, i, n) => { const g = i / n; return `rgba(255,178,88,${(STEPS[k][1] * (1 - Math.floor(g * 5) / 5) ** 1.3).toFixed(3)})`; };
  make('tram_spill', 48, 17, (x, w, h) => { for (const px of [16, 48, 80]) STEPS.forEach(([k], n) => { for (let y = 0; y < h; y += 2) { const half = (9 + (y / h) * 7) * k; x.fillStyle = fall(n, y, h); x.fillRect(Math.round((px - half) / 2) * 2, y, Math.round(half) * 2, 2); } }); });
  make('tram_spill_v', 17, 42, (x, w, h) => { for (const py of [14, 42, 70]) STEPS.forEach(([k], n) => { for (let i = 0; i < w; i += 2) { const half = (8 + (i / w) * 6) * k; x.fillStyle = fall(n, i, w); x.fillRect(i, Math.round((py - half) / 2) * 2, 2, Math.round(half) * 2); } }); });
  make('tram_beam', 74, 40, (x, w, h) => { for (const [k, a] of [[1, 0.1], [0.78, 0.12], [0.52, 0.16], [0.28, 0.2]]) { x.fillStyle = `rgba(255,232,176,${a})`; for (let i = 0; i < w * k; i += 2) { const e = i / (w * k), half = (4 + (h / 2 - 4) * (i / w)) * k ** 0.5 * (e > 0.86 ? Math.sqrt(1 - ((e - 0.86) / 0.14) ** 2) : 1); x.fillRect(i, Math.round((h / 2 - half) / 2) * 2, 2, Math.round(half) * 2); } } });
}
class TramLight {
  constructor(scene, depth) {
    lightTextures(scene.textures);
    const add = (key, d = 1) => scene.add.image(0, 0, key).setBlendMode(LIT).setDepth(depth + d).setVisible(false);
    this.beam = add('tram_beam').setOrigin(0, 0.5); this.tail = add('fx_glow').setTint(0xff4a3a).setScale(0.2);
    this.spill = [0, 1].map(() => [add('tram_spill').setOrigin(0.5, 0), add('tram_spill_v').setOrigin(0, 0.5), add('tram_spill_v').setOrigin(1, 0.5).setFlipX(true)]);
  }
  // poses: carPose of the leading and the trailing car
  place(poses, dark, on = true) {
    const a = on ? Math.max(0, Math.min(1, (dark - 0.3) * 2.2)) : 0;
    if (!a) { if (this.lit) this.parts().forEach(p => p.setVisible(false)); this.lit = false; return; }
    this.lit = true;
    const f = poses[0], b = poses[1], r = f.deg * Math.PI / 180, q = b.deg * Math.PI / 180;
    this.beam.setVisible(true).setPosition(f.x + Math.cos(r) * 21, f.y + Math.sin(r) * 20 - 2 * (1 - f.up)).setAngle(f.deg).setScale(1 - 0.3 * f.up, 0.62 + 0.3 * f.up).setAlpha(a * 0.8);
    this.tail.setVisible(b.up < 0.5 || Math.sin(q) < 0).setPosition(b.x - Math.cos(q) * 21, b.y - Math.sin(q) * 20 - 6).setAlpha(a * 0.85);
    poses.forEach((p, i) => {
      const [h, l, rr] = [this.spill[i][0], this.spill[i][2], this.spill[i][1]], flat = Math.max(0, 1 - p.up * 3), tall = Math.max(0, p.up * 3 - 2); // gone while it turns
      h.setVisible(flat > 0).setPosition(p.x, p.y + 8).setAlpha(a * flat * 0.8);
      l.setVisible(tall > 0).setPosition(p.x - 9, p.y - 3).setAlpha(a * tall * 0.8); rr.setVisible(tall > 0).setPosition(p.x + 9, p.y - 3).setAlpha(a * tall * 0.8);
    });
  }
  parts() { return [this.beam, this.tail, ...this.spill.flat()]; }
}

// ------------------------------------------------------------------ what it blocks
const HALF = { h: 6, v: 7 };      // half the car's width on the ground (px): the street is drawn half as deep as it is wide
// The ground a tram covers, a box per car. at(back): the point that far behind its leading end.
export function tramRects(at) {
  return [0, 1].map(i => {
    const p = at(CAR / 2 + i * (CAR + GAP)), l = (CAR + GAP) / 2;
    return p.seg.axis === 'h' ? { x: p.x - l, y: p.y - HALF.h, w: l * 2, h: HALF.h * 2 } : { x: p.x - HALF.v, y: p.y - l, w: HALF.v * 2, h: l * 2 };
  });
}
const touches = (rects, x, y, w, h) => rects.some(r => x < r.x + r.w && x + w > r.x && y < r.y + r.h && y + h > r.y);
// Someone's feet, as people.js fitFeet has them, a hair smaller: standing right against the side is not in the way.
const feetIn = (rects, p) => touches(rects, p.x - 4.5, p.y - 6.5, 9, 5);
// Does a car's picture cover a good part of someone standing behind it?
const hides = (cars, p) => cars.some(({ s }) => s.visible && p.y < s.depth && Math.min(s.x + s.displayWidth, p.x + 6) - Math.max(s.x, p.x - 6) > 4 && Math.min(s.y + s.displayHeight, p.y) - Math.max(s.y, p.y - 26) > 9);

// ------------------------------------------------------------------ the tram itself
// An open line of corner points (px) as segments, and the point `u` px along it (clamped to its ends).
function makePoly(pts) {
  const segs = []; let L = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.01) continue;
    segs.push({ a, b, len, s0: L, axis: Math.abs(b[1] - a[1]) < 0.01 ? 'h' : 'v', dx: Math.sign(b[0] - a[0]), dy: Math.sign(b[1] - a[1]) });
    L += len;
  }
  return { segs, L };
}
function polyAt(r, u) {
  const segs = r.segs; if (!segs.length) return { x: 0, y: 0, seg: { axis: 'h', dx: 1, dy: 0 } };
  if (u <= 0) { const g = segs[0]; return { x: g.a[0] + g.dx * u, y: g.a[1] + g.dy * u, seg: g }; }
  for (const g of segs) if (u <= g.s0 + g.len) { const t = u - g.s0; return { x: g.a[0] + g.dx * t, y: g.a[1] + g.dy * t, seg: g }; }
  const g = segs[segs.length - 1], t = u - g.s0; return { x: g.a[0] + g.dx * t, y: g.a[1] + g.dy * t, seg: g };
}
// The same point with the corners rounded as the rails are.
function polyBend(r, u) { const i = r.segs.findIndex(g => u <= g.s0 + g.len); return u <= 0 || i < 0 ? polyAt(r, u) : bendAt(r.segs, i, u - r.segs[i].s0, false); }
export class Tram {
  constructor(scene, city, { nightDepth = 9000 } = {}) {
    this.scene = scene; this.city = city;
    makeTramTextures(scene);
    const pts = city.tram.path;
    this.segs = []; let L = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      this.segs.push({ a, b, len, s0: L, axis: a[1] === b[1] ? 'h' : 'v', dx: Math.sign(b[0] - a[0]), dy: Math.sign(b[1] - a[1]) });
      L += len;
    }
    this.L = L;
    this.stops = city.tram.stops.map(st => ({ ...st, s: this.project(st.rail.x, st.rail.y).s }));
    this.stops.sort((a, b) => a.s - b.s);
    // start standing at the first stop
    this.next = 0; this.s = this.wrap(this.stops[0].s + BODY / 2); this.v = 0; this.dwell = 1.5; this.stopped = this.stops[0].id;
    this.cars = [true, false].map(front => {
      const s = scene.add.image(0, 0, 'bld_tram', 'e_front_0|day');
      const lit = scene.add.image(0, 0, 'bld_tram', 'e_front_0|lit').setBlendMode(LIT).setDepth(nightDepth + 1).setAlpha(0);
      return { front, s, lit };
    });
    this.glow = scene.add.image(0, 0, 'fx_glow').setBlendMode(LIT).setScale(0.45).setAlpha(0).setDepth(nightDepth + 1);
    this.light = new TramLight(scene, nightDepth);
    this.heldFor = 0; this.bellCool = 0; this.pedWait = 0; this.held = 0; this.pedIgnore = 0; this.laps = 0; this.visits = [];
    this.place();
  }
  wrap(s) { return ((s % this.L) + this.L) % this.L; }
  pointAt(s) {
    s = this.wrap(s);
    for (const g of this.segs) if (s <= g.s0 + g.len) { const t = s - g.s0; return { x: g.a[0] + g.dx * t, y: g.a[1] + g.dy * t, seg: g }; }
    const g = this.segs[0]; return { x: g.a[0], y: g.a[1], seg: g };
  }
  // the nearest point on the loop to (x, y): its distance along the loop and how far off to the side it is
  project(x, y) {
    let best = null;
    for (const g of this.segs) {
      const t = Math.max(0, Math.min(g.len, (x - g.a[0]) * g.dx + (y - g.a[1]) * g.dy));
      const px = g.a[0] + g.dx * t, py = g.a[1] + g.dy * t, d = Math.hypot(x - px, y - py);
      if (!best || d < best.d) best = { s: g.s0 + t, d };
    }
    return best;
  }
  // where something at (x, y) is relative to the tram's front: > 0 ahead, < 0 behind; null when off the rails
  relative(x, y) {
    const p = this.project(x, y); if (p.d > LATERAL) return null;
    let r = this.wrap(p.s - this.s); if (r > this.L / 2) r -= this.L;
    return r;
  }
  // A point `back` px behind the tram's leading end: on the loop, or on the line while it runs off or on it.
  at(back) { return this.run ? polyAt(this.run, this.run.u - back) : this.pointAt(this.s - back); }
  bend(back) {
    if (this.run) return polyBend(this.run, this.run.u - back);
    const s = this.wrap(this.s - back), i = Math.max(0, this.segs.findIndex(g => s <= g.s0 + g.len)); return bendAt(this.segs, i, s - this.segs[i].s0, true);
  }
  place() {
    const dark = world.darkness || 0;
    this.cars.forEach((c, i) => {
      c.pose = carPose(b => this.bend(b), CAR / 2 + i * (CAR + GAP));
      dressCar(c, c.pose, doorPhase(this.stopped, this.dwell), dark);
    });
    const f = this.cars[0].pose, a = f.deg * Math.PI / 180;
    if (dark > 0.3) this.glow.setVisible(true).setPosition(f.x + Math.cos(a) * 23, f.y + Math.sin(a) * 28 - 2 * (1 - f.up)).setAlpha(Math.min(0.8, dark));
    else this.glow.setVisible(false);
    this.light.place(this.cars.map(c => c.pose), dark);
  }
  // Is the player standing on the platform it is stopped at?
  waits(p) { const r = this.stops.find(s => s.id === this.stopped)?.platform, x = p.x / T, y = (p.y - 3) / T; return !!r && x >= r.x0 - 0.5 && x <= r.x1 + 1.5 && y >= r.y0 - 0.5 && y <= r.y1 + 1.5; }
  // Is any of this box (world px) where the tram stands now? The city asks before every step.
  hits(x, y, w, h) { return !this.run?.done && touches(tramRects(b => this.at(b)), x, y, w, h); }
  bell(player, vol = 1) {
    const d = Math.hypot(player.x - this.pointAt(this.s - BODY / 2).x, player.y - this.pointAt(this.s - BODY / 2).y);
    if (d < 360) sfx('bell', { vol: vol * (1 - d / 420) });
  }
  // Stand at a stop, doors open, for a while (arriving somewhere by tram).
  standAt(id, dwell = DWELL) {
    const i = this.stops.findIndex(st => st.id === id); if (i < 0) return;
    this.next = i; this.s = this.wrap(this.stops[i].s + BODY / 2); this.v = 0; this.dwell = dwell; this.stopped = id; this.glide = null;
    this.place();
  }
  // The ride: the tram pulls into a stop over ms milliseconds (slowing as it comes in), then stands there.
  // Settles when it has stopped; skip() lands it at once. Already standing there: settles straight away.
  glideTo(id, ms = 700) {
    const i = this.stops.findIndex(st => st.id === id); if (i < 0) return Promise.resolve();
    const to = this.wrap(this.stops[i].s + BODY / 2);
    if (this.stopped === id && this.dwell > 0) { this.dwell = Math.max(this.dwell, 3); return Promise.resolve(); }
    return new Promise((res) => {
      const from = to - Math.min(110, this.L / 3);
      this.glide = { from, to, t: 0, ms, i, id, res };
      this.s = this.wrap(from);
    });
  }
  skipGlide() { if (this.glide) this.glide.t = this.glide.ms; if (this.run) this.run.t = this.run.ms; }

  // ---------------- the Harbor Park line (city.tram.branch): one network with the other place's loop
  // The loop from distance a to distance b, forwards (dir 1) or backwards (-1), as points with its corners.
  loopPoints(a, b, dir) {
    const d = dir > 0 ? this.wrap(b - a) : this.wrap(a - b);
    const corners = this.segs.map(g => ({ c: g.s0, k: dir > 0 ? this.wrap(g.s0 - a) : this.wrap(a - g.s0) }))
      .filter(o => o.k > 0.5 && o.k < d - 0.5).sort((u, v) => u.k - v.k);
    return [a, ...corners.map(o => o.c), b].map(v => { const p = this.pointAt(v); return [p.x, p.y]; });
  }
  // The way off the loop: from just behind the tram, the short way round to the junction, then out along the
  // branch past the map's edge. Its leading end starts `lead` px along the line.
  lineOut() {
    const b = this.city.tram.branch; if (!b) return null;
    const sj = this.project(...b.junction).s;
    const fwd = this.wrap(sj - this.s), back = this.wrap(this.s - BODY - sj);
    const pts = fwd <= back ? this.loopPoints(this.s - BODY - 8, sj, 1) : this.loopPoints(this.s + 8, sj, -1);
    pts.push(b.edge);
    return { pts, lead: BODY + 8 };
  }
  // The way on: in from past the map's edge along the branch to the junction, then the short way round the loop
  // until the middle of the tram stands at the stop. Its leading end finishes at the line's last point.
  lineIn(id) {
    const b = this.city.tram.branch, st = this.stops.find(x => x.id === id); if (!b || !st) return null;
    const sj = this.project(...b.junction).s;
    const dir = this.wrap(st.s - sj) <= this.wrap(sj - st.s) ? 1 : -1;
    return { pts: [b.edge, ...this.loopPoints(sj, st.s + dir * BODY / 2, dir)] };
  }
  // Run along a line (from lineOut or lineIn) over ms milliseconds of real time; settles at the end.
  // out: leaving (it speeds up and runs off the map); else arriving (it slows into the stop, then stands there).
  runLine(line, { ms = 650, out = true, stop = null } = {}) {
    if (!line) return Promise.resolve();
    ms *= world.tramSlow || 1; // tests slow it down to take pictures of the ride
    return new Promise((res) => {
      const r = makePoly(line.pts);
      r.u0 = out ? line.lead : BODY + 4; r.u1 = out ? r.L + BODY + 24 : r.L;
      Object.assign(r, { u: r.u0, t: 0, ms, out, stop, res });
      this.glide = null; this.v = 0; this.run = r;
      this.cars.forEach(c => c.s.setAlpha(1).setVisible(true));
      this.place();
    });
  }
  update(dt, player, peds) {
    dt = Math.min(dt, 1 / 20);
    if (this.run) {
      if (this.run.done) return; // ran off the map: it stays gone until this place is built again
      const r = this.run, now = performance.now(); r.t = Math.max(r.t, now - (r.t0 ??= now));
      const k = Math.min(1, r.t / r.ms), e = r.out ? k * k : 1 - (1 - k) * (1 - k);
      r.u = r.u0 + (r.u1 - r.u0) * e; this.v = VMAX * (r.out ? 1 + k : 1 - k);
      this.place();
      if (k >= 1) { if (r.out) r.done = true; else { this.run = null; if (r.stop) this.standAt(r.stop, 3); } r.res(); }
      return;
    }
    if (this.glide) {
      const g = this.glide, now = performance.now(); g.t = Math.max(g.t, now - (g.t0 ??= now)); // real time: a slow frame never drags the ride out
      const k = Math.min(1, g.t / g.ms), e = 1 - (1 - k) * (1 - k);
      this.s = this.wrap(g.from + (g.to - g.from) * e); this.v = k < 1 ? VMAX * (1 - k) : 0;
      this.cars.forEach(c => c.s.setAlpha(1));
      if (k >= 1) { this.glide = null; this.next = g.i; this.dwell = 3; this.stopped = g.id; g.res(); }
      this.place();
      return;
    }
    this.bellCool = Math.max(0, this.bellCool - dt);
    const fx = player.x, fy = player.y - 3;
    // the player: where the tram would touch you it doesn't move; on the rails ahead it stops short and waits
    const rp = this.relative(fx, fy);
    const step = this.v * dt + 1.5, inside = feetIn(tramRects(b => this.at(b - step)), player) || feetIn(tramRects(b => this.at(b)), player);
    const ahead = rp !== null && rp >= 8 ? rp : null;
    { const a = hides(this.cars, player) || feetIn(tramRects(b => this.at(b)), player) ? 0.55 : 1; this.cars.forEach(c => c.s.setAlpha(a)); }
    // people on the street: the tram waits for them a moment too, then edges on (they always step off)
    let pedAhead = null;
    if (this.pedIgnore > 0) this.pedIgnore -= dt;
    else for (const p of peds?.list || []) { if (p.away) continue; const r = this.relative(p.s.x, p.s.y - 4); if (r !== null && r > -4 && (pedAhead === null || r < pedAhead)) pedAhead = r; }
    let target = VMAX;
    if (this.dwell > 0) {
      // you're on the platform: the doors wait for you, for a while
      if (this.dwell <= 1.2 && this.held < HOLD && this.waits(player)) this.held += dt; else this.dwell -= dt;
      target = 0;
      if (this.dwell <= 0) { this.next = (this.next + 1) % this.stops.length; this.stopped = null; this.held = 0; }
    } else {
      const st = this.stops[this.next];
      const toStop = this.wrap(st.s + BODY / 2 - this.s);
      target = Math.min(target, Math.sqrt(2 * DEC * Math.max(0, toStop)) + 2);
      if (toStop < 1.5 || (toStop > this.L - 4)) {
        this.s = this.wrap(st.s + BODY / 2); this.v = 0; this.dwell = DWELL; this.stopped = st.id;
        this.visits.push(st.id); if (st.id === this.stops[0].id) this.laps++;
        this.bell(player, 0.8);
      }
    }
    const room = (r) => Math.max(0, r - 14);
    let byPlayer = false;
    if (inside) { target = 0; this.v = 0; byPlayer = true; }
    else if (ahead !== null && ahead < 90) { const lim = Math.sqrt(2 * DEC * room(ahead)); if (lim < target) { target = lim < 3 ? 0 : lim; byPlayer = target === 0; } }
    if (pedAhead !== null && pedAhead < 60) {
      const lim = Math.sqrt(2 * DEC * room(pedAhead));
      if (lim < target) { target = lim < 3 ? 0 : lim; this.pedWait += dt; if (this.pedWait > 2.5) { this.pedIgnore = 2; this.pedWait = 0; } }
    } else this.pedWait = 0;
    // kept waiting by the player: a soft ring now and then
    if (byPlayer && this.dwell <= 0) { this.heldFor += dt; if (this.heldFor > 2.5 && this.bellCool <= 0) { this.bell(player, 1); this.bellCool = 6; } }
    else this.heldFor = 0;
    if (target < this.v) this.v = Math.max(target, this.v - DEC * 1.6 * dt); else this.v = Math.min(target, this.v + ACC * dt);
    if (inside) this.v = 0;
    this.s = this.wrap(this.s + this.v * dt);
    this.place();
  }
  // every sprite the tram draws (for tests that hide moving things)
  parts() { return [...this.cars.flatMap(c => [c.s, c.lit]), this.glow, ...this.light.parts()]; }
}

// ------------------------------------------------------------------ a tram passing through a zone
// The Harbor Park line where it crosses a zone (the Docks: world/docksline.js) is an open line, not a loop. Every
// so often a tram runs its length, one way and then the other, ringing as it comes in. Like the loop's tram it is
// solid, and it stops short and waits while the player stands on the rails ahead or anywhere it would touch them.
export class PassingTram {
  constructor(scene, pts, { nightDepth = 9000, every = 22, first = 3 } = {}) {
    makeTramTextures(scene);
    this.light = new TramLight(scene, nightDepth);
    this.scene = scene; this.lines = [makePoly(pts), makePoly([...pts].reverse())];
    this.every = every; this.wait = first; this.run = null; this.next = 0; this.u = 0; this.v = 0; this.passes = 0; this.heldFor = 0;
    this.cars = [true, false].map(front => {
      const s = scene.add.image(-999, -999, 'bld_tram', 'e_front_0|day').setVisible(false);
      return { front, s, lit: scene.add.image(-999, -999, 'bld_tram', 'e_front_0|lit').setBlendMode(LIT).setDepth(nightDepth + 1).setAlpha(0).setVisible(false) };
    });
  }
  hits(x, y, w, h) { return !!this.run && touches(tramRects(b => this.at(b)), x, y, w, h); }
  at(back) { return polyAt(this.run, this.u - back); }
  // where (x, y) is along the running line, if it is on the rails: px from the line's start, else null
  along(x, y) {
    let best = null;
    for (const g of this.run.segs) {
      const t = Math.max(0, Math.min(g.len, (x - g.a[0]) * g.dx + (y - g.a[1]) * g.dy));
      const d = Math.hypot(x - (g.a[0] + g.dx * t), y - (g.a[1] + g.dy * t));
      if (!best || d < best.d) best = { s: g.s0 + t, d };
    }
    return best && best.d <= LATERAL ? best.s : null;
  }
  show(on) { this.cars.forEach(c => { c.s.setVisible(on); c.lit.setVisible(on); }); if (!on) this.light.place([], 0, false); }
  place() {
    const dark = world.darkness || 0;
    this.cars.forEach((c, i) => { c.pose = carPose(b => polyBend(this.run, this.u - b), CAR / 2 + i * (CAR + GAP)); dressCar(c, c.pose, 0, dark); });
    this.light.place(this.cars.map(c => c.pose), dark);
  }
  start() {
    this.run = this.lines[this.next]; this.next = 1 - this.next; this.u = 0; this.v = VMAX; this.heldFor = 0;
    this.show(true); this.place();
  }
  update(dt, player) {
    dt = Math.min(dt, 1 / 20);
    if (!this.run) { this.wait -= dt; if (this.wait <= 0) this.start(); return; }
    let target = VMAX * 1.3;
    const r = player ? this.along(player.x, player.y - 3) : null, rel = r === null ? null : r - this.u;
    const step = this.v * dt + 1.5, inside = !!player && (feetIn(tramRects(b => this.at(b - step)), player) || feetIn(tramRects(b => this.at(b)), player));
    { const a = player && hides(this.cars, player) ? 0.55 : 1; this.cars.forEach(c => c.s.setAlpha(a)); }
    if (inside) target = 0;
    else if (rel !== null && rel >= 8 && rel < 90) { const lim = Math.sqrt(2 * DEC * Math.max(0, rel - 14)); if (lim < target) target = lim < 3 ? 0 : lim; }
    if (target === 0) { this.heldFor += dt; if (this.heldFor > 2.5 && player) { const f = this.at(0); if (Math.hypot(player.x - f.x, player.y - f.y) < 300) sfx('bell', { vol: 0.6 }); this.heldFor = -3.5; } }
    else this.heldFor = 0;
    if (target < this.v) this.v = Math.max(target, this.v - DEC * 1.6 * dt); else this.v = Math.min(target, this.v + ACC * dt);
    if (inside) this.v = 0;
    const was = this.u;
    this.u += this.v * dt;
    if (was < BODY + 40 && this.u >= BODY + 40 && player) { const f = this.at(0); if (Math.hypot(player.x - f.x, player.y - f.y) < 360) sfx('bell', { vol: 0.5 }); }
    if (this.u - BODY > this.run.L) { this.run = null; this.show(false); this.wait = this.every; this.passes++; return; }
    this.place();
  }
  parts() { return [...this.cars.flatMap(c => [c.s, c.lit]), ...this.light.parts()]; }
}
