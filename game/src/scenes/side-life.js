// What moves in the side areas: the sea (drifting swell, foam breathing along the quay and the beach, sparkles, rain
// rings), people at work who walk a round and carry things, and gulls. Everything holds still with reduced motion.
import { world } from '../world/state.js';
import { hash2, makeCanvas } from '../world/util.js';
import { currentSeason, currentWeather } from '../world/seasons.js';
import { ensurePerson, A } from '../world/assets.js';
import { LIT } from '../world/lit.js';

const T = 16;
// ------------------------------------------------------------------ the sea
// rects: where the water shows, in tiles [x, y, w, h] (land is painted over it); shore: points along the waterline in
// 2x art px, [x, y, 'wall'|'sand'|'rock'|'side'|'top'] (scenes/side-ground.js finds them).
// reflect: lights that lie on the water at night, [x, y, colour] in world px.
export function seaFx(z, { rects, shore, calm = 1, reflect = [] }) {
  const N = 192, base = [63, 124, 186], tone = (k) => `rgb(${base.map(v => Math.max(0, Math.min(255, Math.round(v + k)))).join(',')})`;
  // two seamless sheets: long low swells, and short bright crests that slide across them
  const wrapDot = (g, x, y, w, h) => { for (const ox of [0, N]) for (const oy of [0, N]) if (x + w > N || y + h > N || (!ox && !oy)) g.fillRect(((x % N) + N) % N - (x + w > N || ox ? ox : 0), ((y % N) + N) % N - oy, w, h); };
  if (!z.textures.exists('hd_sea_a')) {
    const [c, g] = makeCanvas(N, N); g.fillStyle = tone(0); g.fillRect(0, 0, N, N);
    const id = g.getImageData(0, 0, N, N), d = id.data, tau = Math.PI * 2 / N;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const v = Math.sin(tau * (3 * y + 8 * Math.sin(tau * 2 * x))) + 0.7 * Math.sin(tau * (5 * y - 2 * x + 6 * Math.sin(tau * 3 * x + 1))) + 0.5 * Math.sin(tau * (4 * x + 7 * y));
      const k = v > 1.25 ? 11 : v > 0.55 ? 5 : v < -1.2 ? -13 : v < -0.5 ? -6 : 0, o = (y * N + x) * 4; d[o] = base[0] + k; d[o + 1] = base[1] + k * 1.2; d[o + 2] = base[2] + k;
    }
    g.putImageData(id, 0, 0); z.textures.addCanvas('hd_sea_a', c);
    const [c2, g2] = makeCanvas(N, N);
    for (let i = 0; i < 54; i++) {                       // crests: a bright bowed line with a shade under it
      const x = hash2(i, 3) % N, y = hash2(i, 9) % N, w = 7 + hash2(i, 4) % 15, hi = i % 4 === 0;
      for (let k = 0; k < w; k++) { const b = Math.round(-Math.sin(k / (w - 1) * Math.PI) * 2.4); g2.fillStyle = hi ? 'rgba(214,238,248,0.85)' : 'rgba(126,186,224,0.75)'; wrapDot(g2, x + k, y + b + 3, 1, 1); g2.fillStyle = 'rgba(28,70,124,0.45)'; wrapDot(g2, x + k, y + b + 5, 1, 1); }
    }
    z.textures.addCanvas('hd_sea_b', c2);
    const [c3, g3] = makeCanvas(N, N); g3.drawImage(c, 0, 0); g3.globalAlpha = 0.8; g3.drawImage(c2, 0, 0); z.textures.addCanvas('hd_sea_c', c3);   // both in one, for a slow machine
  }
  const sheets = rects.map(([x, y, w, h]) => (world.lite ? ['hd_sea_c'] : ['hd_sea_a', 'hd_sea_b']).map((key, i) => {
    const s = z.add.tileSprite(x * T, y * T, w * T, h * T, key).setOrigin(0, 0).setDepth(-9.9 + i * 0.05); s.setTileScale(0.5, 0.5); s.hx = x * T * 2; s.hy = y * T * 2; return s;
  }));
  const g = z.add.graphics().setDepth(-9.3), season = currentSeason(), winter = season === 'winter';
  const pts = shore.map(([x, y, k], i) => ({ x: x / 2, y: y / 2, k, h: hash2(x, y) })).filter((p, i) => p.k !== 'top' || p.h % 2);
  // open water for sparkles: any point of the rects inside the map that no shore point is near
  const sparks = []; for (let i = 0; i < 150 && sparks.length < 46; i++) { const r = rects[hash2(i, 1) % rects.length], x = (r[0] + (hash2(i, 2) % 1000) / 1000 * r[2]) * T, y = (r[1] + (hash2(i, 5) % 1000) / 1000 * r[3]) * T; if (z.terrain?.kind[Math.floor(y / T)]?.[Math.floor(x / T)] && z.terrain.kind[Math.floor(y / T)][Math.floor(x / T)] !== 'water') continue; sparks.push({ x, y, ph: i * 1.7 }); }
  const lights = z.add.graphics().setDepth(9001).setBlendMode(LIT);
  const rings = []; let t = 0, tick = 0, rain = 0;
  const draw = () => {
    g.clear();
    for (const p of pts) {
      const s = Math.sin(t * 1.5 + p.x * 0.045 + (p.h % 5) * 0.12), q = Math.sin(t * 0.8 + p.x * 0.02);
      if (p.k === 'sand') {                               // the swash: a white lip that runs up and slides back, wet lace behind it
        const o = Math.round((q + 1) * 2.4); g.fillStyle(0xffffff, 0.85).fillRect(p.x, p.y + 1 + o, 1.5, 1); if (p.h % 3) g.fillStyle(0xdaf2f2, 0.45).fillRect(p.x, p.y + 3 + o * 1.3 + (p.h % 3), 1.5, 0.5); if (p.h % 4 === 0) g.fillStyle(0xffffff, 0.35).fillRect(p.x, p.y + 7 + s, 2, 0.5);
      } else if (p.k === 'side') { if (p.h % 3) g.fillStyle(0xe8f5fb, 0.3 + 0.22 * s).fillRect(p.x - 0.5 + (p.h % 2) * 0.5, p.y, 1 + (p.h % 3) * 0.5, 1 + (p.h % 2)); }
      else if (p.k === 'top') g.fillStyle(0xe8f5fb, 0.4 + 0.2 * s).fillRect(p.x, p.y - 0.5 + (s > 0 ? 0 : 0.5), 1.5, 1);
      else {                                              // against stone: a broken line that lifts and drops, flecks below
        const lift = p.k === 'rock' ? s * 1.6 : s * 0.8; if (p.h % 6) g.fillStyle(0xf2fafd, 0.55 + 0.3 * s).fillRect(p.x, p.y + 0.5 - lift, 1.5, p.h % 3 ? 1 : 1.5); if (p.h % 5 === 0) g.fillStyle(0xcfe8f4, 0.4).fillRect(p.x, p.y + 3 + s, 2, 0.5); if (p.k === 'rock' && p.h % 11 === 0 && s > 0.55) g.fillStyle(0xffffff, 0.8).fillRect(p.x, p.y - 3 - (s - 0.55) * 9, 1, 1);
      }
    }
    if ((world.darkness || 0) < 0.5) for (const p of sparks) { const s = Math.sin(t * 1.9 + p.ph); if (s > 0.55) { const a = (s - 0.55) * 1.9; g.fillStyle(0xffffff, a).fillRect(p.x - 1.5, p.y, 3, 0.5).fillRect(p.x, p.y - 1, 0.5, 2.5); } }
    for (const r of rings) { const k = r.a / 1.1, rx = 1 + 5 * k; g.lineStyle(0.5, 0xe0f2fb, 0.6 * (1 - k)).strokeEllipse(r.x, r.y, rx * 2, rx); }
  };
  const shine = () => {                                   // broken gold ladders under the lamps, sliding with the swell
    lights.clear(); const k = Math.max(0, Math.min(1, ((world.darkness || 0) - 0.25) / 0.3)); if (!k) return;
    reflect.forEach(([x, y, col, rungs = 13], n) => { for (let i = 0; i < rungs; i++) { const s = Math.sin(t * 2.1 + i * 1.3 + n * 2), w = (3 + 7 * Math.sin((i + 1) / 14 * Math.PI)) * (0.55 + 0.45 * s); if (w < 1) continue; lights.fillStyle(col, 0.5 * k * (1 - i / 15)).fillRect(x - w / 2 + Math.sin(t * 1.4 + i) * 2, y + i * 3.2, w, 1); } });
  };
  const set = () => { for (const [a, b] of sheets) { a.tilePositionX = a.hx + t * 5 * calm; a.tilePositionY = a.hy + t * 3.4 * calm; if (!b) continue; b.tilePositionX = b.hx - t * 9 * calm + Math.sin(t * 0.6) * 5; b.tilePositionY = b.hy + t * 5.5 * calm; b.setAlpha(0.72 + 0.2 * Math.sin(t * 0.7)); } };
  set(); draw(); shine();
  return { sheets, g, splash(x, y) { rings.push({ x, y, a: 0 }); }, update(dt) {
    if (world.reducedMotion) return; t += dt; set();
    for (const r of rings) r.a += dt; while (rings.length && rings[0].a > 1.1) rings.shift();
    if (!winter && currentWeather(season).kind === 'rain' && (rain -= dt) <= 0 && sparks.length) { rain = 0.05; const p = sparks[hash2(Math.floor(t * 60), 3) % sparks.length]; rings.push({ x: p.x + (hash2(Math.floor(t * 50), 1) % 60) - 30, y: p.y + (hash2(Math.floor(t * 40), 8) % 40) - 20, a: 0 }); }
    if ((tick -= dt) <= 0) { tick = 0.09; draw(); shine(); }
  } };
}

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
