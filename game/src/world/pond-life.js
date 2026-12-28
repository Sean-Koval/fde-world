// Who lives on the ponds: a pair of ducks that paddle about, put their tails up to feed and tuck their heads in after
// dark (in spring with two ducklings behind them), and a fish that jumps now and then, in the harbour too. Stand still
// by the water and the ducks come over to look; run at them and they make for the far side. On a frozen pond they
// stand about on the ice. Only what is on screen is worked out, and with reduced motion everyone holds still.
//
//   new PondLife(scene, ground, sea)   ground: what cityGround returned (its depth map); sea: movingWater's answer
import { world } from './state.js';
import { artCanvas, addArt } from './density.js';
import { currentSeason } from './seasons.js';

const DRAKE = { K: '#1b1726', H: '#2d7a55', h: '#4fae7c', W: '#fbf7ef', B: '#6e3f36', b: '#94604a', S: '#9da2b6', s: '#c4c7d3', D: '#6a6f88', Y: '#f2b23e', y: '#c06a2b', T: '#2e2738' };
const HEN = { K: '#2a1c22', H: '#7a5238', h: '#a57a50', W: '#c79a68', B: '#8a5c3c', b: '#b08050', S: '#93683f', s: '#bb9058', D: '#5f3f2e', Y: '#e09a48', y: '#a85e30', T: '#5f3f2e' };
const CHICK = { K: '#5a3b22', Y: '#f7d25a', y: '#e0a53a', L: '#fdeb9a', O: '#e07b2e', E: '#1b1726', D: '#a8793a' };
// two art pixels to a unit, facing right; the bottom row is the waterline
const SWIM = [
  '............KKKK', '...........KHhhHK', '..........KHhHHHKK', '..........KHHKHHYYK', '..........KHHHHHYyyK', '..........KKHHHHKKK', '.K.........KWWWK', 'KTK...KKKKKKBBBK',
  'KTTKKKssssssBBbBK', '.KTTKsssSSSSSBBBK', '.KWTSSSSDDSSSBBBK', '..KWSSSSSSDDSSBBK', '...KKSSSSSSSSSBK', '.....KKKKKKKKKK'];
const PADDLE = ['............KKKK', ...SWIM.slice(0, 6).map((r) => '.' + r), 'KTK...KKKKKKWWWK', ...SWIM.slice(8)].slice(1);
const FEED = ['.......KK', '......KTTK', '.....KTTTK', '....KWWTSSK', '....KsssSSSK', '...KsssSSSSSK', '...KssSSSSDSK', '...KSSSSSDDSK', '....KSSSSSSK'];
const SLEEP = ['.K', 'KTK.....KKKK', 'KTTKKKKKHhhHK', '.KTTssKHhHHHKKKK', '.KWTssYYHHHHHBBBK', '..KWSSSyBHHHSBBBK', '...KSSSSSSSSSBBBK', '....KKSSSSSSSSBK', '......KKKKKKKK'];
const CHICK_SWIM = ['.....KKK', '....KLYYK', '....KYEYOO', 'K...KYYYKO', 'KYKKKYYYK', 'KDYYLYYYK', '.KDYYYyK', '..KKKKK'];
const CHICK_SLEEP = ['...KKK', 'K.KLYYK', 'KYYYYYYK', 'KDYYLYYK', '.KDYYyK', '..KKKK'];
const FISH = [['..KK', '.KSSKK.K', 'KEssSSKSK', '.KWWSKKSK', '..KKK..K'], { K: '#1e2a4f', E: '#1b1726', S: '#5f86a8', s: '#9fc6d8', W: '#e6eef4' }];
const FRAMES = [['drake', DRAKE], ['hen', HEN]].flatMap(([n, p]) => [[`${n}_0`, SWIM, p], [`${n}_1`, PADDLE, p], [`${n}_feed`, FEED, p], [`${n}_sleep`, SLEEP, p]])
  .concat([['chick_0', CHICK_SWIM, CHICK], ['chick_1', CHICK_SWIM, CHICK], ['chick_sleep', CHICK_SLEEP, CHICK], ['chick_feed', CHICK_SLEEP, CHICK], ['fish', ...FISH]]);
const CELL = 12, KEY = 'pond_life';

function art(textures) {
  if (textures.exists(KEY)) return;
  const [c, ctx] = artCanvas(CELL * FRAMES.length, CELL);
  FRAMES.forEach(([, rows, pal], i) => rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '.') return; ctx.fillStyle = pal[ch]; ctx.fillRect(i * CELL * 2 + x + 1, CELL * 2 - rows.length + y, 1, 1); })));
  const tex = addArt(textures, KEY, c);
  FRAMES.forEach(([name], i) => tex.add(name, 0, i * CELL, 0, CELL, CELL));
}

export class PondLife {
  constructor(scene, ground, sea, { rand = Math.random } = {}) {
    this.scene = scene; this.rand = rand; this.t = 0; this.flocks = []; this.fish = null; this.fishWait = 5;
    const dep = ground?.depth; if (!dep || !sea?.quads?.length) return;
    this.dep = dep; this.ox = ground.img.x; this.oy = ground.img.y; this.season = currentSeason(); art(scene.textures);
    this.rings = scene.add.graphics().setDepth(-9.43); this.rings.followsView = true;
    this.bodies = sea.quads;
    for (const box of sea.quads) { if (box.still && box.w >= 64 && box.h >= 40) this.flocks.push(this.flock(box)); }
    this.leap = scene.add.image(0, 0, KEY, 'fish').setVisible(false);
  }
  depth(x, y) { x = Math.floor(x - this.ox); y = Math.floor(y - this.oy); return x < 0 || y < 0 || x >= this.dep.w || y >= this.dep.h ? 0 : this.dep.data[y * this.dep.w + x] / 2; }
  // a spot in a pond at least `deep` units from any bank
  spot(box, deep, from = null) {
    for (let k = 0; k < 24; k++) {
      const x = box.x + this.rand() * box.w, y = box.y + this.rand() * box.h; if (this.depth(x, y) < deep) continue;
      if (from && ![0.25, 0.5, 0.75].every((u) => this.depth(from.x + (x - from.x) * u, from.y + (y - from.y) * u) > deep * 0.7)) continue;
      return { x, y };
    }
    return null;
  }
  flock(box) {
    const at = this.spot(box, 12) || { x: box.x + box.w / 2, y: box.y + box.h / 2 }, kinds = ['drake', 'hen', ...(this.season === 'spring' ? ['chick', 'chick'] : [])];
    const birds = kinds.map((kind, i) => {
      const img = this.scene.add.image(at.x, at.y, KEY, `${kind}_0`).setOrigin(0.5, 1), mirror = this.scene.add.image(at.x, at.y, KEY, `${kind}_0`).setOrigin(0.5, 0).setFlipY(true).setAlpha(0.26).setTint(0x9cc4e8).setDepth(-9.44);
      const [x, y] = [[-i * 9, (i % 2) * 5], [i * 9, 4], [0, i * 5], [0, 0]].map(([a, b]) => [at.x + a, at.y + b]).find(([a, b]) => this.depth(a, b) > 5) || [at.x, at.y];
      return { kind, img, mirror, x, y, vx: 0, vy: 0, left: false, pose: null, until: 0, i };
    });
    return { box, birds, to: null, rest: 1 + this.rand() * 3 };
  }
  update(dt, player) {
    if (!this.dep) return;
    const v = this.scene.cameras.main.worldView, still = world.reducedMotion, dark = world.darkness || 0, seen = (b) => b.x < v.right + 16 && b.x + b.w > v.x - 16 && b.y < v.bottom + 16 && b.y + b.h > v.y - 16;
    const ice = this.season === 'winter'; this.t += dt; this.rings.clear();
    const pv = player?.body?.velocity, speed = pv ? Math.hypot(pv.x, pv.y) : 0; this.quiet = speed > 6 ? 0 : (this.quiet || 0) + dt;
    for (const f of this.flocks) {
      const on = seen(f.box); if (on !== f.on) { f.on = on; for (const b of f.birds) { b.img.setVisible(on); b.mirror.setVisible(on && !ice); } }
      if (!on) continue;
      if (!still || !f.set) { f.set = true; this.steer(f, still ? 0 : dt, player, speed, dark, ice); }
    }
    if (!still && !ice) this.jump(dt, v, seen); else this.leap.setVisible(false);
  }
  steer(f, dt, player, speed, dark, ice) {
    const lead = f.birds[0], near = player ? Math.hypot(player.x - lead.x, player.y - 4 - lead.y) : 999, asleep = dark > 0.6 && near > 40, scared = speed > 90 && near < 52;
    if (scared && !(f.flee > 0)) { f.flee = 2.2; f.to = null; for (let k = 0; k < 6; k++) { const s = this.spot(f.box, 9); if (s && (!f.to || Math.hypot(s.x - player.x, s.y - player.y) > Math.hypot(f.to.x - player.x, f.to.y - player.y))) f.to = s; } }
    f.flee = Math.max(0, (f.flee || 0) - dt); f.rest -= dt;
    if (!f.to && f.rest <= 0 && !asleep) {
      if (this.quiet > 2 && near < 110 && near > 20) { // somebody quiet on the bank: worth a look
        for (let u = 0.9; u > 0.1 && !f.to; u -= 0.1) { const x = lead.x + (player.x - lead.x) * u, y = lead.y + (player.y - 6 - lead.y) * u; if (this.depth(x, y) > 5) f.to = { x, y, look: true }; }
        if (f.to && Math.hypot(f.to.x - lead.x, f.to.y - lead.y) < 6) { f.to = null; f.rest = 2 + this.rand() * 3; }
      }
      f.to = f.to || (f.rest <= 0 ? this.spot(f.box, 11, lead) : null); if (!f.to) f.rest = Math.max(f.rest, 1);
    }
    f.birds.forEach((b, i) => {
      let tx = b.x, ty = b.y, top = 0;
      if (i === 0) { if (f.to) { tx = f.to.x; ty = f.to.y; top = ice ? 6 : f.flee > 0 ? 34 : 11; } }
      else { const a = f.birds[i - 1], gap = b.kind === 'chick' ? 8 : 12, d = Math.hypot(a.x - b.x, a.y - b.y); if (d > gap) { tx = a.x; ty = a.y; top = Math.min(f.flee > 0 ? 36 : 14, (d - gap) * 2.2); } }
      const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy), k = 1 - Math.exp(-3 * dt);
      if (i === 0 && f.to && d < 3) { f.to = null; f.rest = 1.5 + this.rand() * 4; top = 0; }
      b.vx += ((d > 0.5 ? dx / d * top : 0) - b.vx) * k; b.vy += ((d > 0.5 ? dy / d * top : 0) - b.vy) * k;
      const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
      if (this.depth(nx, ny) > 4 || this.depth(b.x, b.y) <= 4) { b.x = nx; b.y = ny; } else { b.vx = b.vy = 0; if (i === 0) f.to = null; }
      const v = Math.hypot(b.vx, b.vy); if (Math.abs(b.vx) > 1.2) b.left = b.vx < 0;
      if (this.t > b.until) { // what it does next: feed for a moment, or go on
        b.pose = !asleep && !ice && v < 3 && this.rand() < 0.3 && b.kind !== 'chick' ? 'feed' : null; b.until = this.t + (b.pose ? 1.1 + this.rand() : 0.8 + this.rand() * 2); if (b.pose) b.ringAt = this.t;
      }
      const pose = asleep && v < 1 ? 'sleep' : b.pose && v < 4 ? b.pose : Math.floor(this.t * (v > 4 ? 3.2 : 0.8) + i * 0.7) % 2, frame = `${b.kind}_${pose}`;
      if (b.frame !== frame) { b.frame = frame; b.img.setFrame(frame); b.mirror.setFrame(frame); }
      const bob = ice ? 0 : Math.sin(this.t * 2 + i * 1.7) * 0.5, x = Math.round(b.x * 2) / 2, y = Math.round((b.y + bob) * 2) / 2;
      b.img.setPosition(x, y).setFlipX(b.left).setDepth(b.y); b.mirror.setPosition(x + Math.round(Math.sin(this.t * 2.6 + i) * 2) / 2, y - 0.5).setFlipX(b.left).setScale(1, 0.55);
      if (ice) return;
      const g = this.rings, half = b.kind === 'chick' ? 2 : 4;
      if (v > 3) for (let s = 0; s < 7; s++) { // two arms of a wake, opening behind it
        const a = (this.t * 0.9 + s / 7) % 1, w = half + a * (8 + v * 0.35), ux = b.vx / v, uy = b.vy / v, o = 1 + a * (2 + v * 0.12); g.fillStyle(0xe8f8ff, 0.6 * (1 - a));
        for (const q of [-1, 1]) g.fillRect(Math.round((x - ux * w - uy * o * q) * 2) / 2, Math.round((y - 0.5 - uy * w + ux * o * q) * 2) / 2, 1.5, 0.5);
      }
      if (pose === 'feed') this.ring(b.x, b.y, (this.t - b.ringAt) * 0.9 % 1, 7);
    });
  }
  ring(x, y, a, r) { if (a <= 0 || a >= 1) return; const R = 1.5 + a * r, g = this.rings; g.fillStyle(0xe8f8ff, 0.75 * (1 - a)); for (let k = 0; k < 18; k++) { const q = k / 18 * 6.283; g.fillRect(Math.round((x + Math.cos(q) * R) * 2) / 2, Math.round((y + Math.sin(q) * R * 0.5) * 2) / 2, 1, 0.5); } }
  // a fish clears the water in a short arc, a ring where it leaves and a ring where it lands
  jump(dt, v, seen) {
    const L = this.leap;
    if (!this.fish) {
      if ((this.fishWait -= dt) > 0) return;
      this.fishWait = 1.5; const box = this.bodies.find((b) => seen(b) && b.w >= 64); if (!box) return;
      const view = { x: Math.max(v.x, box.x), y: Math.max(v.y, box.y) }; view.w = Math.min(v.right, box.x + box.w) - view.x; view.h = Math.min(v.bottom, box.y + box.h) - view.y;
      const s = this.spot(view, 16), dir = this.rand() < 0.5 ? -1 : 1; if (!s || this.depth(s.x + dir * 14, s.y) < 10) return;
      if (this.flocks.some((f) => f.birds.some((b) => Math.hypot(b.x - s.x, b.y - s.y) < 24))) return;
      this.fish = { ...s, dir, t: 0 };
    }
    const F = this.fish; F.t += dt; const u = F.t / 0.75;
    if (u < 1) { const up = Math.sin(u * Math.PI) * 11; L.setVisible(true).setPosition(Math.round((F.x + F.dir * 14 * u) * 2) / 2, Math.round((F.y - up) * 2) / 2).setOrigin(0.4, 0.85).setFlipX(F.dir > 0).setAngle(F.dir * (u - 0.5) * 90).setDepth(F.y); } else L.setVisible(false);
    this.ring(F.x, F.y, F.t / 1.1, 8); this.ring(F.x + F.dir * 14, F.y, (F.t - 0.7) / 1.1, 10);
    if (F.t > 2) { this.fish = null; this.fishWait = 7 + this.rand() * 10; }
  }
  destroy() { for (const f of this.flocks) for (const b of f.birds) { b.img.destroy(); b.mirror.destroy(); } this.rings?.destroy(); this.leap?.destroy(); this.dep = null; this.flocks = []; }
}
