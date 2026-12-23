// What floats and flies over the water: Harbor Park's boats, the railing along the boardwalk, buoys and gulls.
// The water itself is world/water.js. Where a boat may float comes from parkmap.js harbourBoats (the park test checks
// every hull is over water).
import { world } from './state.js';
import { frame } from './assets.js';
import { harbourBoats, shoreRow } from './parkmap.js';
import { LIT } from './lit.js';

const T = 16;
// where a boat's lamp hangs: right of its middle, up from the water, its colour
const LAMP = { boat_sail: [0, 40, 0xffe2a8], boat_motor: [-4, 14, 0xfff0cc], boat_trawler: [8, 26, 0xffd892], buoy: [0, 15, 0xff7a5c] };
// One boat: the hull, its wavering reflection and a wake. set(x, y) keeps them together; y is the waterline.
export function floatBoat(scene, name, x, y, { flip = false, rock = 2, i = 0 } = {}) {
  const f = frame('props', name); if (!f) return null;
  const mirror = scene.add.image(x, y, f.key, f.frame).setOrigin(0.5, 0).setFlip(flip, true).setDepth(-9.5).setAlpha(0.24).setTint(0x9cc4e8).setScale(1, 0.55);
  const wake = scene.add.graphics().setDepth(-9.45);
  const hull = scene.add.image(x, y, f.key, f.frame).setOrigin(0.5, 1).setFlipX(flip).setDepth(y);
  // after dark: a lamp at the masthead or in the wheelhouse, and its light trembling on the water under it
  const L = LAMP[name], shine = L && [scene.add.image(x, y, 'fx_glow').setBlendMode(LIT).setDepth(9001).setScale(0.32).setTint(L[2]).setAlpha(0), scene.add.image(x, y, 'fx_glow').setBlendMode(LIT).setDepth(9001).setTint(L[2]).setAlpha(0)];
  const b = { hull, mirror, wake, x, y, w: f.meta.w, speed: 0, phase: i * 1.9, flip,
    update(t) {
      const still = world.reducedMotion, bob = still ? 0 : Math.sin(t * 1.5 + b.phase) * 0.9;
      hull.setPosition(b.x, b.y + bob).setAngle(still ? 0 : Math.sin(t * 1.1 + b.phase) * rock * 0.6).setDepth(b.y);
      mirror.setPosition(b.x + (still ? 0 : Math.sin(t * 2.3 + b.phase)), b.y - 1 - bob * 0.5).setScale(1, 0.5 + (still ? 0 : Math.sin(t * 2.7 + b.phase) * 0.05));
      if (shine) {
        const lit = scene.night?.lit || 0, dx = (flip ? -1 : 1) * L[0], q = still ? 0 : Math.sin(t * 5 + b.phase) * 0.06 + Math.sin(t * 2.1 + b.phase) * 0.08;
        shine[0].setPosition(b.x + dx, b.y + bob - L[1]).setAlpha(lit * 0.95); shine[1].setPosition(b.x + dx, b.y + 11).setScale(0.3 + q, 0.62 - q).setAlpha(lit * 0.42);
      }
      wake.clear();
      const half = b.w * 0.42;
      for (let k = 0; k < 14; k++) {                         // foam where the hull meets the water
        const u = -half + (k / 13) * half * 2, on = Math.sin(t * 3 + k * 1.7 + b.phase); if (!still && on < -0.35) continue;
        wake.fillStyle(0xffffff, 0.75).fillRect(b.x + u, b.y - 0.5 + (on > 0.4 ? 0.5 : 0), 2 + (k % 3) * 0.5, 0.5);
      }
      if (b.speed && !still) {
        const dir = flip ? 1 : -1;
        for (let k = 0; k < 16; k++) {                       // two arms opening behind it
          const a = ((t * 0.5 + k / 16) % 1), d = half + a * 46, s = 1 + a * 7; wake.fillStyle(0xe8f8ff, 0.6 * (1 - a));
          wake.fillRect(b.x + dir * d, b.y - 1 + s, 3 + a * 3, 0.5).fillRect(b.x + dir * d, b.y - 1 - s * 0.7, 3 + a * 3, 0.5);
        }
      }
    },
    parts: () => [hull, mirror, wake, ...(shine || [])], destroy() { shine?.forEach((s) => s.destroy()); hull.destroy(); mirror.destroy(); wake.destroy(); } };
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

// The railing along the water's edge and the posts of the pier: a capped timber rail on iron posts. box(colour, x, y, w,
// h, alpha) puts each piece down, in world units: on the map here, and in the street seen from indoors (floors/outside.js).
export function quayside(park, box) {
  const W = park.W, H = park.H, m = park.marina, pierY0 = (H - 3) * T;
  // Level along the water, with a corner post and a side rail wherever the quay steps out or back (parkmap.js SHORE).
  const atPier = (x) => x >= m.x0 && x <= m.x1, post = (X, Y) => { box(0x252a3a, X, Y - 7, 2, 7); box(0x5f6b87, X, Y - 7, 0.5, 6.5); box(0x97a5be, X - 0.5, Y - 8, 3, 0.5); box(0x3b435a, X - 0.5, Y - 7.5, 3, 0.5); };
  for (let x = 0; x < W - 2; x++) {
    if (atPier(x)) continue; const X = x * T, Y = shoreRow(x) * T, next = x + 1 < W - 2 && !atPier(x + 1) ? shoreRow(x + 1) * T : Y;
    box(0x0b0c14, X, Y - 1, T, 1, 0.28);
    box(0x5a3a26, X, Y - 7, T, 2.5); box(0xd9a066, X, Y - 7.5, T, 0.5); box(0xa8693e, X, Y - 7, T, 1); // cap
    box(0x3b435a, X, Y - 3.5, T, 0.5); box(0x5f6b87, X, Y - 4, T, 0.5);                                  // wire
    post(X + 2, Y);
    if (next === Y) continue; const deck = next > Y ? X + T : X + T - 2.5, top = Math.min(Y, next), end = Math.max(Y, next); // seen from its end: the cap runs away from you
    box(0x5a3a26, deck, top - 7, 2.5, end - top); box(0xd9a066, deck + 0.5, top - 7, 0.5, end - top); box(0xa8693e, deck + 1, top - 7, 1, end - top);
    post(deck, top); post(deck, end);
  }
  for (let y = Math.round(pierY0 / T) - 4; y <= H - 3; y += 2) for (const x of [m.x0 * T, (m.x1 + 1) * T - 3.5]) { // mooring posts, a rope round each
    box(0x0b0c14, x, y * T + 11, 4.5, 1, 0.4); box(0x3d2326, x, y * T + 3, 3.5, 8); box(0x935a3c, x, y * T + 3, 1.5, 7.5); box(0xe2ad74, x, y * T + 2.5, 3.5, 1); box(0xeadfc9, x, y * T + 6, 3.5, 0.5); box(0xcdbba6, x, y * T + 7, 3.5, 0.5);
  }
}
export class Harbour {
  constructor(scene, park, { nightDepth = 9000 } = {}) {
    this.scene = scene; this.park = park; this.t = 0;
    this.floats = harbourBoats(park).map((b, i) => { const f = floatBoat(scene, b.art, b.x, b.y, { flip: !!b.flip, i, rock: b.art === 'buoy' ? 5 : 2 }); if (f && b.sails) { f.speed = 9; this.cruiser = f; } return f; }).filter(Boolean);
    this.boats = this.floats.map((b) => b.hull);
    const g = this.rail = scene.add.graphics().setDepth(-9.4);
    quayside(park, (c, x, y, w, h, a = 1) => g.fillStyle(c, a).fillRect(x, y, w, h));
    this.gulls = new Gulls(scene, { depth: nightDepth - 1 });
  }
  update(dt) {
    if (world.reducedMotion) { const l = this.scene.night?.lit || 0; if (l !== this.lit) { this.lit = l; for (const b of this.floats) b.update(0); } return; } // nothing moves, but the lamps still come on
    this.t += dt;
    const c = this.cruiser; if (c) { c.x += dt * c.speed; if (c.x > this.park.W * T + 40) c.x = -40; }  // sails slowly east and comes round again from the west
    const v = this.scene.cameras.main.worldView;
    for (const b of this.floats) if (b.y > v.y - 40 && b.y < v.bottom + 70 && Math.abs(b.x - v.centerX) < v.width / 2 + 70) b.update(this.t);
    this.gulls.update(dt);
  }
  parts() { return [...this.floats.flatMap((b) => b.parts()), ...this.gulls.list]; }
}
