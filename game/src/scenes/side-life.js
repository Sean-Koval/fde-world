// What moves in the side areas (the sea itself: world/water.js): people at work who walk a round and carry things, and gulls. Everything holds still with reduced motion.
import { world } from '../world/state.js';
import { hash2 } from '../world/util.js';

import { ensurePerson, A } from '../world/assets.js';

const T = 16;
// ------------------------------------------------------------------ people
export function person(z, id, role, opts = {}) { let spec; try { spec = A.people.lookFor(id, role, opts); } catch (e) { spec = A.people.lookFor(id, ''); } return ensurePerson(z, `ppl_${id.replace(/-/g, '_')}`, spec); }
export function stander(z, key, x, y, face = 'down') { const s = z.add.sprite(x, y, key, 0).setOrigin(0.5, 1).setDepth(y); if (world.reducedMotion) s.setFrame(z.textures.get(key).customData.cols * ['down', 'left', 'right', 'up'].indexOf(face) || 0); else s.play(`${key}_idle_${face}`); return s; }
// Someone walking a round: stops = [{ x, y, wait, face, carry }]; between stops they go in straight legs (by way of
// `via` points), carrying a crate where the leg says so. They wait for you rather than walk through you.
export class Rounds {
  constructor(z, key, stops, { speed = 24, carryKey = null, start = 0 } = {}) {
    this.z = z; this.key = key; this.stops = stops; this.speed = speed; this.i = start % stops.length; const a = stops[this.i];
    this.s = stander(z, key, a.x, a.y, a.face || 'down'); this.wait = a.wait || 1; this.dir = a.face || 'down'; this.legs = [];
    this.box = carryKey ? z.add.image(a.x, a.y, carryKey).setOrigin(0.5, 1).setVisible(false) : null; this.carry = false;
  }
  play(kind, dir) { const k = `${this.key}_${kind}_${dir}`; if (this.s.anims.currentAnim?.key !== k || !this.s.anims.isPlaying) this.s.play(k); }
  update(dt, player) {
    if (world.reducedMotion) return; dt = Math.min(dt, 0.1); const s = this.s;
    if (this.wait > 0) { this.wait -= dt; if (this.wait > 0) return; const from = this.stops[this.i], next = this.stops[(this.i + 1) % this.stops.length]; this.legs = [...(from.via || []), [next.x, next.y]]; this.carry = !!from.carry; this.i = (this.i + 1) % this.stops.length; }
    const [gx, gy] = this.legs[0], dx = gx - s.x, dy = gy - s.y, d = Math.hypot(dx, dy);
    const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'; if (d > 1) this.dir = dir;
    if (player) { const px = player.x - s.x, py = player.y - s.y, near = Math.hypot(px, py * 1.4); if (near < 15 && px * dx + py * dy > 0) { this.play('idle', this.dir); this.held = (this.held || 0) + dt; if (this.held < 4) { this.place(); return; } } else this.held = 0; }
    const step = this.speed * dt;
    if (d <= step) { s.setPosition(gx, gy); this.legs.shift(); if (!this.legs.length) { const a = this.stops[this.i]; this.wait = Math.max(0.05, a.wait ?? 1.5); this.carry = false; this.dir = a.face || this.dir; this.play('idle', this.dir); } }
    else { s.x += dx / d * step; s.y += dy / d * step; this.play('walk', this.dir); }
    this.place();
  }
  place() { const s = this.s; s.setDepth(s.y); if (this.box) { const o = { left: [-6, 0.1], right: [6, 0.1], down: [0, 0.1], up: [0, -0.1] }[this.dir]; this.box.setVisible(this.carry).setPosition(s.x + o[0], s.y - 6).setDepth(s.y + o[1]); } }
}
// Gulls: some stand about and fly off when you come close, some wheel over the water.
export class Gulls {
  constructor(z, keys, { perches, wheel }) {
    this.z = z; this.k = keys; this.t = 0;
    this.list = [...perches.map(([x, y], i) => ({ x, y, hx: x, hy: y, st: 'sit', t: i * 1.3, i, high: 0 })), ...wheel.map(([cx, cy, r], i) => ({ cx, cy, r, st: 'wheel', t: i * 2.1, i, high: 34 + i * 7 }))];
    for (const b of this.list) { b.s = z.add.image(b.x ?? b.cx, b.y ?? b.cy, keys[b.st === 'sit' ? 0 : 1]).setOrigin(0.5, 1).setDepth(b.st === 'sit' ? b.y + 1 : 8000); b.sh = z.add.ellipse(0, 0, 7, 2.5, 0x0b1020, 0.22).setDepth(-5).setVisible(b.st !== 'sit'); if (b.st === 'wheel') this.fly(b, 0); }
  }
  fly(b, dt) { b.t += dt; const a = b.t * 0.55 + b.i, x = b.cx + Math.cos(a) * b.r, y = b.cy + Math.sin(a) * b.r * 0.42; b.s.setPosition(x, y - b.high + Math.sin(b.t * 1.3) * 3).setFlipX(Math.sin(a) > 0); b.sh.setPosition(x, y); const f = Math.sin(b.t * 0.9 + b.i) > 0.25 ? 2 : [1, 2, 3, 2][Math.floor(b.t * 8) % 4]; if (b.f !== f) { b.f = f; b.s.setTexture(this.k[f]); } }
  update(dt, player) {
    if (world.reducedMotion) return;
    for (const b of this.list) {
      if (b.st === 'wheel') { this.fly(b, dt); continue; }
      b.t += dt; const near = player ? Math.hypot(player.x - b.hx, player.y - b.hy) : 99;
      if (b.st === 'sit') { if (near < 34) { b.st = 'off'; b.u = 0; b.side = player.x > b.hx ? -1 : 1; b.sh.setVisible(true); } else if (Math.floor(b.t * 0.7) % 5 === 0 && b.look !== Math.floor(b.t * 0.7)) { b.look = Math.floor(b.t * 0.7); b.s.setFlipX(hash2(b.look, b.i) % 2 === 0); } continue; }
      b.u += dt * (b.st === 'off' ? 0.5 : -0.4); if (b.u >= 1) { b.u = 1; if (near > 70) b.st = 'back'; } if (b.u <= 0) { b.st = 'sit'; b.s.setTexture(this.k[0]).setPosition(b.hx, b.hy).setDepth(b.hy + 1); b.sh.setVisible(false); continue; }
      const u = b.u, x = b.hx + b.side * u * 90 + Math.sin(b.t) * 8 * u, y = b.hy + u * 26; b.s.setPosition(x, y - u * 60).setDepth(8000).setFlipX((b.st === 'off' ? b.side : -b.side) < 0).setTexture(this.k[[1, 2, 3, 2][Math.floor(b.t * 10) % 4]]); b.sh.setPosition(x, y);
    }
  }
}
