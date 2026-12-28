// Small animals on the ground, beside the birds of critters.js: cats that nap, sit and stroll, squirrels that run up the
// nearest tree when someone comes close, rabbits that nibble on the lawns, and fireflies over the flowers on warm nights.
// They walk only where feet can, they block nobody and are nothing to press. One that is off the screen costs nothing.
import Phaser from 'phaser';
import { world } from './state.js';
import { frame } from './assets.js';
import { currentSeason } from './seasons.js';

const T = 16, CATS = 3, SQUIRRELS = 4, RABBITS = 5, SWARMS = 10, SWARM = 4, HIGH = 26;
const any = (a) => a[(Math.random() * a.length) | 0], between = (a, b) => a + Math.random() * (b - a);
const show = (s, n) => { const f = frame('props', n); if (f && s.frame.name !== f.frame) s.setTexture(f.key, f.frame); };

export class Beasts {
  // map: the place (ground, W, H). grid: where feet can go. trees: [{ x, y }] a trunk's foot. flowers: [{ x, y }]. top: the night layer's depth.
  // few: a side area, with fewer of each. walls: buildings, trees and benches as drawn (nothing rests behind one, where nobody would see it). near: where the first cat lives, by your own front door.
  constructor(scene, { map, grid, trees = [], flowers = [], walls = [], near: door = null, top = 9000, few = false }) {
    this.scene = scene; this.map = map; this.grid = grid; this.t = 0; this.top = top; this.walls = walls; this.list = []; this.flies = [];
    if (!frame('props', 'cat0_sit0')) return;
    const g = map.ground, season = currentSeason(), { W, H } = map;
    this.lawn = (x, y) => { const n = g[y]?.[x]; return !!n && n.startsWith('grass') && !n.startsWith('grass_dark'); };
    const lawns = [], paving = [];
    for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) if (this.open(x, y)) { if (this.lawn(x, y) && this.lawn(x - 1, y) && this.lawn(x + 1, y)) lawns.push([x, y]); else if (/^(plaza|sidewalk)/.test(g[y][x]) && this.lawn(x, y - 1)) paving.push([x, y]); }
    const at = ([x, y]) => ({ x: x * T + 8, y: y * T + 11 }), add = (kind, p, extra) => { const f = frame('props', extra.first); this.list.push({ kind, s: scene.add.image(p.x, p.y, f.key, f.frame).setOrigin(...f.meta.anchor).setDepth(p.y), x: p.x, y: p.y, home: p, wait: between(1, 6), face: Math.random() < 0.5 ? -1 : 1, state: 'rest', ph: Math.random() * 9, ...extra }); };
    if (lawns.length < 12) return;
    const [cats, squirrels, rabbits, swarms] = few ? [1, 2, 2, 4] : [CATS, SQUIRRELS, RABBITS, SWARMS], coat = few ? map.ground.flat().filter((n) => n === 'grass').length % 3 : 0;   // a side area is smaller, and its cat is always the same one
    const step = []; if (door) for (let y = -3; y <= 4; y++) for (let x = -7; x <= 7; x++) { const X = Math.floor(door.x / T) + x, Y = Math.floor(door.y / T) + y; if (Math.abs(x) > 2 && this.open(X, Y) && /^plaza/.test(g[Y][X])) step.push([X, Y]); }
    for (let i = 0; i < cats; i++) add('cat', at(any(!i && step.length ? step : paving.length ? paving : lawns)), { coat: (i + coat) % 3, first: `cat${(i + coat) % 3}_sit0`, pose: i % 2 ? 'sit' : 'nap' });
    const near = trees.filter((t) => !this.hidden(t.x, t.y + 6) && lawns.some(([x, y]) => Math.abs(x * T + 8 - t.x) < 40 && Math.abs(y * T + 11 - t.y) < 40));
    for (let i = 0; i < Math.min(squirrels, near.length); i++) { const t = near[(i * 7 + 3) % near.length]; add('squirrel', { x: t.x + between(-14, 14), y: t.y + between(3, 9) }, { tree: t, first: 'squirrel_sit0' }); }
    if (season !== 'winter') for (let i = 0; i < rabbits; i++) add('rabbit', at(any(lawns)), { first: 'rabbit_sit0' });
    // fireflies in small swarms, each over one patch of flowers in the open
    if ((season === 'summer' || season === 'spring') && scene.textures.exists('fx_dot')) {
      const patch = flowers.filter((f) => this.open(Math.floor(f.x / T), Math.floor(f.y / T)));
      for (let i = 0; i < Math.min(swarms, patch.length) * SWARM; i++) {
        const f = patch[(Math.floor(i / SWARM) * 6151) % patch.length], lamp = (k, tint, size) => scene.add.image(f.x, f.y, k).setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setDepth(top + 2).setScale(size).setVisible(false);
        this.flies.push({ home: f, ph: i * 1.7, r: 12 + (i % SWARM) * 7, s: lamp('fx_dot', 0xf4ffb0, 0.7), glow: lamp('fx_glow', 0xc8f060, 0.15) });
      }
    }
  }
  hidden(px, py) { return this.walls.some((w) => px > w.x - 6 && px < w.x + w.w + 6 && py > w.y && py < w.y + w.h); }
  open(x, y) { return this.grid.walkable(x, y) && !this.hidden(x * T + 8, y * T + 11); }
  // a straight walk over open ground, all of it where feet can go
  clear(a, b, grassOnly, behind) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 6);
    for (let i = 1; i <= n; i++) { const x = Math.floor((a.x + (b.x - a.x) * i / n) / T), y = Math.floor((a.y + (b.y - a.y) * i / n - 1) / T); if (!(behind ? this.grid.walkable(x, y) : this.open(x, y)) || (grassOnly && !this.lawn(x, y))) return false; }
    return true;
  }
  // somewhere to go, up to `far` away, and if `from` is given, away from it
  aim(b, far, grassOnly, from) {
    for (let i = 0; i < 10; i++) {
      const a = from ? Math.atan2(b.y - from.y, b.x - from.x) + between(-0.9, 0.9) : Math.random() * Math.PI * 2, d = between(far * 0.4, far), p = { x: b.x + Math.cos(a) * d, y: b.y + Math.sin(a) * d * 0.7 };
      if (this.clear(b, p, grassOnly)) { b.to = p; return true; }
    }
    return false;
  }
  step(b, speed, dt) {
    const dx = b.to.x - b.x, dy = b.to.y - b.y, d = Math.hypot(dx, dy), k = Math.min(1, speed * dt / (d || 1));
    b.x += dx * k; b.y += dy * k; if (Math.abs(dx) > 0.5) b.face = dx < 0 ? 1 : -1;       // drawn facing left
    return d <= speed * dt;
  }
  update(dt, walkers) {
    const v = this.scene.cameras.main.worldView, wet = /^(rain|snow)/.test(world.weatherNow || ''), dark = (world.darkness || 0) > 0.45, still = world.reducedMotion;
    this.t += dt;
    for (const f of this.flies) {
      const on = dark && !wet && !still && f.home.x > v.x - 30 && f.home.x < v.right + 30 && f.home.y > v.y - 30 && f.home.y < v.bottom + 30;
      if (f.s.visible !== on) { f.s.setVisible(on); f.glow.setVisible(on); } if (!on) continue;
      const t = this.t * 0.5 + f.ph; const x = f.home.x + Math.sin(t) * f.r + Math.sin(t * 2.3) * 5, y = f.home.y - 10 + Math.cos(t * 1.4) * f.r * 0.5, a = Math.max(0, Math.sin(this.t * 1.6 + f.ph * 3) + 0.25) / 1.25;
      f.s.setPosition(x, y).setAlpha(a); f.glow.setPosition(x, y).setAlpha(a * 0.7);
    }
    for (const b of this.list) {
      const seen = b.x > v.x - 40 && b.x < v.right + 40 && b.y > v.y - 40 && b.y < v.bottom + 40;
      if (!seen) { const out = (wet && b.kind !== 'squirrel') || (dark && b.kind === 'squirrel'); if (b.s.visible === out) b.s.setVisible(!out); continue; } // nobody sees them come or go
      if (!b.s.visible || still) continue;
      b.lift = 0; this[b.kind](b, dt, walkers);
      b.s.setPosition(b.x, b.y - b.lift).setDepth(b.y + (b.up ? 1 : 0)).setFlipX(b.face < 0);
    }
  }
  close(b, walkers, d) { let best = null, m = d; for (const w of walkers) { if (!w) continue; const q = Math.hypot(w.x - b.x, (w.y - b.y) * 1.4) * (w.gentle ? 2 : 1); if (q < m) { m = q; best = w; } } return best; }

  cat(b, dt, walkers) {
    const c = `cat${b.coat}_`;
    if (b.state === 'walk') { show(b.s, c + 'walk' + (Math.floor(this.t * 7) % 4)); if (this.step(b, 17, dt)) { b.state = 'rest'; b.pose = Math.random() < 0.5 ? 'sit' : 'nap'; b.wait = between(6, 18); } return; }
    const you = this.close(b, walkers, 26);
    if (you) { b.pose = 'sit'; b.face = you.x < b.x ? 1 : -1; b.wait = Math.max(b.wait, 2.5); }   // it sits up and looks at you
    show(b.s, c + b.pose + (b.pose === 'nap' ? (Math.sin(this.t * 1.7 + b.ph) > 0.2 ? 1 : 0) : (this.t * 0.9 + b.ph) % 3 < 0.7 ? 1 : 0));
    if ((b.wait -= dt) <= 0) { if (this.aim(b, 80, false)) b.state = 'walk'; else b.wait = 3; }
  }
  squirrel(b, dt, walkers) {
    if (b.state === 'up') {                                    // up the trunk and into the leaves; down again once it is quiet
      b.up = Math.min(HIGH, b.up + 46 * dt); b.lift = b.up; b.face = Math.floor(this.t * 9) % 2 ? 1 : -1; show(b.s, 'squirrel_climb'); b.s.setAlpha(Math.max(0, 1 - Math.max(0, b.up - HIGH + 9) / 9));
      if (b.up >= HIGH && !this.close(b, walkers, 70) && (b.wait -= dt) <= 0) b.state = 'down';
      return;
    }
    if (b.state === 'down') { b.up -= 34 * dt; b.lift = b.up; b.s.setAlpha(Math.min(1, Math.max(0, 1 - Math.max(0, b.up - HIGH + 9) / 9))); show(b.s, 'squirrel_climb'); if (b.up <= 0) { b.up = 0; b.lift = 0; b.s.setAlpha(1); b.state = 'rest'; b.wait = 1; } return; }
    if (b.state === 'flee' || b.state === 'walk') {
      show(b.s, 'squirrel_run' + (Math.floor(this.t * 13) % 2)); b.lift = Math.abs(Math.sin(this.t * 20)) * 1.6;
      if (this.step(b, b.state === 'flee' ? 105 : 52, dt)) { if (b.state === 'flee') { b.state = 'up'; b.up = 0.1; b.wait = between(3, 7); } else { b.state = 'rest'; b.wait = between(1, 4); } }
      return;
    }
    const foot = { x: b.tree.x, y: b.tree.y + 1 };
    if (this.close(b, walkers, 38)) { b.to = foot; b.state = 'flee'; return; }
    show(b.s, 'squirrel_sit' + ((this.t * 3 + b.ph) % 4 < 1.4 ? 1 : 0));
    if ((b.wait -= dt) <= 0) {                                 // never far from its tree
      const p = { x: foot.x + between(-34, 34), y: foot.y + between(2, 18) };
      if (this.clear(b, p, true, true)) { b.to = p; b.state = 'walk'; } else b.wait = 1;
    }
  }
  rabbit(b, dt, walkers) {
    if (b.state === 'hop') {
      const h = Math.abs(Math.sin(this.t * 9 + b.ph)); b.lift = h * 5; show(b.s, h > 0.35 ? 'rabbit_hop' : 'rabbit_sit0');
      if (this.step(b, (b.fast ? 78 : 30) * (h > 0.2 ? 1.2 : 0.3), dt)) { b.state = 'rest'; b.wait = between(2, 7); }
      return;
    }
    const you = this.close(b, walkers, 34);
    if (you && this.aim(b, 64, true, you)) { b.state = 'hop'; b.fast = true; return; }
    show(b.s, 'rabbit_sit' + ((this.t * 2.4 + b.ph) % 5 < 1 ? 1 : 0));
    if ((b.wait -= dt) <= 0) { if (this.aim(b, 40, true)) { b.state = 'hop'; b.fast = false; } else b.wait = 2; }
  }
}
