// What floats and flies over the water: Harbor Park's boats, the railing along the boardwalk, buoys and gulls.
// The water itself is world/water.js. Where a boat may float comes from parkmap.js harbourBoats (the park test checks
// every hull is over water).
import { world } from './state.js';
import { frame } from './assets.js';
import { harbourBoats, shoreRow } from './parkmap.js';
import { PierLight, PierLife } from './pier.js';
import { LIT } from './lit.js';

const T = 16;
// where a boat's lamp hangs: right of its middle, up from the water, its colour
const LAMP = { boat_sail: [0, 40, 0xffe2a8], boat_motor: [-4, 14, 0xfff0cc], boat_trawler: [8, 26, 0xffd892], buoy: [0, 15, 0xff7a5c], buoy_green: [0, 15, 0x6affa0], boat_rower_0: [-12, 14, 0xffe2a8] };
const SLICES = 5; // a reflection is cut across into strips, each shivering by itself, wider apart the further from the hull
// The strips of a boat's picture, from the waterline up, as frames of their own in its texture (made once).
function strips(scene, f) {
  const t = scene.textures.get(f.key), fr = scene.textures.getFrame(f.key, f.frame), h = Math.min(fr.height, 34), n = SLICES, out = [];
  for (let k = 0; k < n; k++) {
    const a = Math.round(h * k / n), b = Math.round(h * (k + 1) / n), name = `${f.frame}~m${k}`;
    if (!t.has(name)) t.add(name, 0, fr.cutX, fr.cutY + fr.cutHeight - b, fr.cutWidth, b - a);
    out.push([name, a, b - a]);
  }
  return out;
}
// One boat: the hull, its shivering reflection and a wake. set x and y to move them together; y is the waterline.
export function floatBoat(scene, name, x, y, { flip = false, rock = 2, i = 0, art2 = null } = {}) {
  const f = frame('props', name); if (!f) return null;
  const f2 = art2 && frame('props', art2), cut = strips(scene, f);
  const mirror = cut.map(([n], k) => scene.add.image(x, y, f.key, n).setOrigin(0.5, 0).setFlip(flip, true).setDepth(-9.5).setAlpha(0.58 - k * 0.09).setTint(0xa8cdee));
  const wake = scene.add.graphics().setDepth(-9.45);
  const hull = scene.add.image(x, y, f.key, f.frame).setOrigin(0.5, 1).setFlipX(flip).setDepth(y);
  // after dark: a lamp at the masthead or in the wheelhouse, and its light trembling on the water under it
  const L = LAMP[name], shine = L && [scene.add.image(x, y, 'fx_glow').setBlendMode(LIT).setDepth(9001).setScale(0.32).setTint(L[2]).setAlpha(0), scene.add.image(x, y, 'fx_glow').setBlendMode(LIT).setDepth(9001).setTint(L[2]).setAlpha(0)];
  const b = { hull, mirror, wake, x, y, w: f.meta.w, speed: 0, phase: i * 1.9, flip,
    update(t) {
      const still = world.reducedMotion, bob = still ? 0 : Math.sin(t * 1.5 + b.phase) * 0.9;
      hull.setPosition(b.x, b.y + bob).setAngle(still ? 0 : Math.sin(t * 1.1 + b.phase) * rock * 0.6).setDepth(b.y);
      const tall = 0.62 + (still ? 0 : Math.sin(t * 1.3 + b.phase) * 0.05);
      mirror.forEach((m, k) => m.setPosition(b.x + (still ? 0 : Math.round(Math.sin(t * 2.6 + b.phase - k * 1.25) * (0.6 + k * 0.55) * 2) / 2), b.y - 0.5 - bob * 0.5 + cut[k][1] * tall).setScale(1, tall * (0.86 + 0.14 * Math.sin(t * 3.1 + k * 2 + b.phase))));
      if (f2) { const g = still || Math.sin(t * 2.4) > 0 ? f : f2; hull.setTexture(g.key, g.frame); }
      if (shine) {
        const lit = scene.night?.lit || 0, dx = (b.flip ? -1 : 1) * L[0], q = still ? 0 : Math.sin(t * 5 + b.phase) * 0.06 + Math.sin(t * 2.1 + b.phase) * 0.08;
        shine[0].setPosition(b.x + dx, b.y + bob - L[1]).setAlpha(lit * 0.95); shine[1].setPosition(b.x + dx, b.y + 11).setScale(0.3 + q, 0.62 - q).setAlpha(lit * 0.42);
      }
      wake.clear();
      const half = b.w * 0.42, way = Math.min(1, b.speed / 5);
      for (let k = 0; k < 14; k++) {                         // foam where the hull meets the water
        const u = -half + (k / 13) * half * 2, on = Math.sin(t * 3 + k * 1.7 + b.phase); if (!still && on < -0.35) continue;
        wake.fillStyle(0xffffff, 0.75).fillRect(b.x + u, b.y - 0.5 + (on > 0.4 ? 0.5 : 0), 2 + (k % 3) * 0.5, 0.5);
      }
      if (b.speed && !still) {
        const dir = b.flip ? 1 : -1;
        for (let k = 0; k < 16; k++) {                       // two arms opening behind it
          const a = ((t * 0.5 + k / 16) % 1), d = half + a * 46, s = 1 + a * 7; wake.fillStyle(0xe8f8ff, 0.6 * (1 - a) * way);
          wake.fillRect(b.x + dir * d, b.y - 1 + s, 3 + a * 3, 0.5).fillRect(b.x + dir * d, b.y - 1 - s * 0.7, 3 + a * 3, 0.5);
        }
      }
    },
    turn(back) { b.flip = back; hull.setFlipX(back); for (const m of mirror) m.setFlipX(back); },
    parts: () => [hull, ...mirror, wake, ...(shine || [])], destroy() { for (const o of b.parts()) o.destroy(); } };
  b.update(0);
  return b;
}
// Gulls that wheel across on stiff wings, a few beats and a long glide.
export class Gulls {
  constructor(scene, { depth, n = 3 }) {
    this.scene = scene; this.wait = 2.5; this.out = null;
    const f = frame('props', 'gull_1');
    this.list = f ? Array.from({ length: n }, () => scene.add.image(-50, -50, f.key, f.frame).setDepth(depth).setVisible(false)) : [];
  }
  update(dt) {
    if (world.reducedMotion || !this.list.length) return;
    const v = this.scene.cameras.main.worldView;
    if (!this.out) {
      if ((this.wait -= dt) > 0) return;
      const left = Math.random() < 0.5; this.out = { t: 0, left, y: v.y + 16 + Math.random() * v.height * 0.45, x: left ? v.x - 20 : v.right + 20, len: v.width + 120, sway: 14 + Math.random() * 26 };
    }
    const o = this.out; o.t += dt; let alive = false;
    this.list.forEach((g, i) => {
      const t = o.t - i * 0.45, k = Math.max(0, t) * 46; if (k > o.len) { g.setVisible(false); return; }
      alive = true;
      const beat = (Math.max(0, t) * 0.6 + i * 0.3) % 1, fr = beat < 0.45 ? Math.floor(Math.max(0, t) * 9) % 4 : 1, fl = frame('props', 'gull_' + fr);
      g.setVisible(t > 0).setTexture(fl.key, fl.frame).setFlipX(!o.left)
        .setPosition(o.x + (o.left ? k : -k), o.y + i * 13 + Math.sin(k / 60 + i) * o.sway).setAngle((o.left ? 1 : -1) * Math.cos(k / 60 + i) * 9);
    });
    if (!alive) { this.out = null; this.wait = 7 + Math.random() * 9; }
  }
}

// The railing along the water's edge, the pier's posts and the rail round the deck at its end: a capped timber rail on
// iron posts. box(colour, x, y, w, h, alpha) puts each piece down, in world units: on the map here, and in the street seen
// from indoors (floors/outside.js).
export function quayside(park, box) {
  const W = park.W, m = park.marina, d = park.pierHead;
  // Level along the water, with a corner post and a side rail wherever the quay steps out or back (parkmap.js SHORE).
  const atPier = (x) => x >= m.x0 && x <= m.x1, post = (X, Y) => { box(0x252a3a, X, Y - 7, 2, 7); box(0x5f6b87, X, Y - 7, 0.5, 6.5); box(0x97a5be, X - 0.5, Y - 8, 3, 0.5); box(0x3b435a, X - 0.5, Y - 7.5, 3, 0.5); };
  const level = (X, Y, w, wet = true) => {
    if (wet) box(0x0b0c14, X, Y - 1, w, 1, 0.28);
    box(0x5a3a26, X, Y - 7, w, 2.5); box(0xd9a066, X, Y - 7.5, w, 0.5); box(0xa8693e, X, Y - 7, w, 1); // cap
    box(0x3b435a, X, Y - 3.5, w, 0.5); box(0x5f6b87, X, Y - 4, w, 0.5);                                  // wire
  };
  const side = (X, top, end) => { box(0x5a3a26, X, top - 7, 2.5, end - top); box(0xd9a066, X + 0.5, top - 7, 0.5, end - top); box(0xa8693e, X + 1, top - 7, 1, end - top); }; // seen from its end: the cap runs away from you
  for (let x = 0; x < W - 2; x++) {
    if (atPier(x)) continue; const X = x * T, Y = shoreRow(x) * T, next = x + 1 < W - 2 && !atPier(x + 1) ? shoreRow(x + 1) * T : Y;
    level(X, Y, T); post(X + 2, Y);
    if (next === Y) continue; const deck = next > Y ? X + T : X + T - 2.5, top = Math.min(Y, next), end = Math.max(Y, next);
    side(deck, top, end); post(deck, top); post(deck, end);
  }
  const bitt = (x, y) => { box(0x0b0c14, x, y + 8, 4.5, 1, 0.4); box(0x3d2326, x, y, 3.5, 8); box(0x935a3c, x, y, 1.5, 7.5); box(0xe2ad74, x, y - 0.5, 3.5, 1); box(0xeadfc9, x, y + 3, 3.5, 0.5); box(0xcdbba6, x, y + 4, 3.5, 0.5); }; // a mooring post, a rope round it
  for (let y = shoreRow(m.x0); y < d.y0; y++) for (const x of [m.x0 * T, (m.x1 + 1) * T - 3.5]) if ((y - shoreRow(m.x0)) % 2 === 1 || y === shoreRow(m.x0)) bitt(x, y * T - 3);
  // the deck at the end: rail along its back, down both sides and along the front, with a gap to cast from or step ashore
  const L = d.x0 * T, R = (d.x1 + 1) * T, B = d.y0 * T, F = (d.y1 + 1) * T, sx0 = d.sx0 * T, sx1 = (d.sx1 + 1) * T;
  for (const [a, b] of [[L, sx0], [sx1, R]]) { level(a, B + 1, b - a, false); for (let x = a; x < b; x += T) post(x + (x === a ? 0 : 1), B + 1); post(b - 2, B + 1); }
  side(L, B, F); side(R - 2.5, B, F); for (let y = B + T; y < F; y += T) { post(L, y); post(R - 2, y); }
  for (const [a, b] of [[L, d.gap[0]], [d.gap[1], R]]) { level(a, F, b - a); for (let x = a; x < b; x += T) post(x, F); post(b - 2, F); }
  for (const x of [d.gap[0] + 6, d.gap[0] + 11]) box(0x4a5470, x, F - 2, 0.5, 6); for (let k = 0; k < 3; k++) box(0x97a5be, d.gap[0] + 6, F + k * 1.5, 5.5, 0.5); // a ladder down to the water
}
export class Harbour {
  constructor(scene, park, { nightDepth = 9000 } = {}) {
    this.scene = scene; this.park = park; this.t = 0;
    this.floats = harbourBoats(park).map((b, i) => {
      const f = floatBoat(scene, b.art, b.x, b.y, { flip: !!b.flip, i, art2: b.art2, rock: b.art.startsWith('buoy') ? 5 : 2 }); if (!f) return null;
      if (b.run) { f.trip = b; f.speed = b.speed; }
      if (b.tie) { f.tie = b.tie; f.rope = scene.add.graphics().setDepth(b.y + 0.2); }
      return f;
    }).filter(Boolean);
    this.cruiser = this.floats.find((f) => f.trip && !f.trip.back);
    this.boats = this.floats.map((b) => b.hull);
    const g = this.rail = scene.add.graphics().setDepth(-9.4);
    quayside(park, (c, x, y, w, h, a = 1) => g.fillStyle(c, a).fillRect(x, y, w, h));
    this.gulls = new Gulls(scene, { depth: nightDepth - 1 });
    this.light = new PierLight(scene, park, { nightDepth }); this.life = new PierLife(scene, park);
    for (const f of this.floats) if (f.rope) this.moor(f, 0);
  }
  // Ropes hang in a curve from the hull to the quay and lift with the boat.
  moor(f, bob) {
    const g = f.rope.clear();
    for (const [dx, up, X, Y] of f.tie) {
      const x0 = f.x + dx, y0 = f.y - up + bob, n = Math.max(4, Math.round(Math.hypot(X - x0, Y - y0)));
      for (let k = 0; k <= n; k++) { const u = k / n, x = x0 + (X - x0) * u, y = y0 + (Y - y0) * u + Math.sin(u * Math.PI) * (3 - bob); g.fillStyle(k % 3 ? 0xeadfc9 : 0xa8937c).fillRect(Math.round(x * 2) / 2, Math.round(y * 2) / 2, 1, 0.5); }
    }
  }
  // A boat under way: round again from the other side, or to the end of its run, where it slows, turns about and comes back.
  sail(f, dt) {
    const { run: [a, b], back, speed } = f.trip, dir = f.flip ? -1 : 1;
    if (!back) { f.x += dt * speed * dir; if (dir > 0 ? f.x > b : f.x < a) f.x = dir > 0 ? a : b; return; }
    const left = Math.max(0, dir > 0 ? b - f.x : f.x - a), run = Math.max(0, dir > 0 ? f.x - a : b - f.x); f.speed = speed * Math.min(1, 0.12 + left / 26, 0.12 + run / 26);
    f.x += dt * f.speed * dir; if (left <= 0.2) f.turn(!f.flip);
  }
  update(dt) {
    this.light.update(dt);
    if (world.reducedMotion) { const l = this.scene.night?.lit || 0; if (l !== this.lit) { this.lit = l; for (const b of this.floats) b.update(0); } return; } // nothing moves, but the lamps still come on
    this.t += dt;
    for (const f of this.floats) if (f.trip) this.sail(f, dt);
    const v = this.scene.cameras.main.worldView;
    for (const b of this.floats) if (b.y > v.y - 40 && b.y < v.bottom + 70 && Math.abs(b.x - v.centerX) < v.width / 2 + 70) { b.update(this.t); if (b.rope) this.moor(b, b.hull.y - b.y); }
    this.gulls.update(dt); if (v.bottom > this.park.pierHead.y0 * T - 60 && v.right > this.park.pierHead.x0 * T - 60) this.life.update(dt, this.scene.player);
  }
  parts() { return [...this.floats.flatMap((b) => b.parts()), ...this.floats.map((b) => b.rope).filter(Boolean), ...this.light.parts(), ...this.life.parts(), ...this.gulls.list]; }
}
