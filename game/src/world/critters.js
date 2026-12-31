// Small life on the ground: pigeons and sparrows that potter and peck on the paving and burst up when you walk into
// them, and butterflies over the wildflowers on spring and summer days. They block nobody and are nothing to press.
import { world } from './state.js';
import { frame } from './assets.js';
import { currentSeason } from './seasons.js';

const T = 16, SCARE = 26, FLOCKS = 6, SIZE = [3, 6];
const set = (s, n) => { const f = frame('props', n); if (f && s.frame.name !== f.frame) s.setTexture(f.key, f.frame); };

export class Critters {
  // tiles: [[x, y]] open paving a flock may land on. flowers: [{ x, y }] in units.
  constructor(scene, { tiles = [], flowers = [], depth = 9000 }) {
    this.scene = scene; this.t = 0; this.top = depth; this.tiles = tiles; this.flocks = []; this.flies = [];
    if (!frame('props', 'pigeon_0')) return;
    const winter = currentSeason() === 'winter';
    for (let i = 0; i < Math.min(FLOCKS, tiles.length >> 4); i++) {
      const kind = i % 3 === 2 ? 'sparrow' : 'pigeon', n = SIZE[0] + (Math.random() * (SIZE[1] - SIZE[0] + 1) | 0), fl = { kind, birds: [], state: 'down', wait: 0, at: null };
      for (let k = 0; k < n; k++) { const f = frame('props', kind + '_0'); fl.birds.push({ s: scene.add.image(0, 0, f.key, f.frame).setOrigin(0.5, 0.9), x: 0, y: 0, z: 0, tx: 0, ty: 0, wait: Math.random() * 2, face: Math.random() < 0.5 ? -1 : 1, peck: 0 }); }
      this.flocks.push(fl); this.settle(fl, this.pick());
    }
    if (!winter && currentSeason() !== 'fall') for (let i = 0; i < Math.min(12, flowers.length >> 1); i++) {
      const home = flowers[(i * 7919) % flowers.length], f = frame('props', `butterfly${i % 3}_0`);
      if (f) this.flies.push({ s: scene.add.image(home.x, home.y - 10, f.key, f.frame), home, k: i % 3, ph: i * 2.3 });
    }
  }
  pick(away) {
    for (let i = 0; i < 24; i++) { const [x, y] = this.tiles[(Math.random() * this.tiles.length) | 0], p = { x: x * T + 8, y: y * T + 10 }; if (!away || Math.hypot(p.x - away.x, p.y - away.y) > 90) return p; }
    return { x: this.tiles[0][0] * T + 8, y: this.tiles[0][1] * T + 10 };
  }
  settle(fl, at) {
    fl.at = at; fl.state = 'down';
    for (const b of fl.birds) { b.x = b.tx = at.x + (Math.random() - 0.5) * 26; b.y = b.ty = at.y + (Math.random() - 0.5) * 14; b.z = 0; b.s.setVisible(true).setAlpha(1).setPosition(b.x, b.y).setDepth(b.y); }
  }
  scare(fl, from) {
    fl.state = 'up'; fl.clock = 0;
    for (const b of fl.birds) { const a = Math.atan2(b.y - from.y, b.x - from.x) + (Math.random() - 0.5) * 0.9; b.vx = Math.cos(a) * (60 + Math.random() * 40); b.vy = Math.sin(a) * 30; b.vz = 46 + Math.random() * 30; b.face = b.vx < 0 ? -1 : 1; b.beat = Math.random() * 6; }
  }
  update(dt, walkers) {
    if (world.reducedMotion) { for (const f of this.flies) f.s.setVisible(false); return; }
    this.t += dt; const v = this.scene.cameras.main.worldView, wet = /^(rain|snow)/.test(world.weatherNow || ''), dark = (world.darkness || 0) > 0.45;
    for (const fl of this.flocks) {
      const seen = fl.at.x > v.x - 60 && fl.at.x < v.right + 60 && fl.at.y > v.y - 60 && fl.at.y < v.bottom + 60;
      if (fl.state === 'gone') { if ((fl.wait -= dt) <= 0 && !dark) { const p = this.pick(v); if (!(p.x > v.x - 20 && p.x < v.right + 20 && p.y > v.y - 20 && p.y < v.bottom + 20)) this.settle(fl, p); else fl.wait = 1; } continue; }
      if (fl.state === 'down') {
        if (dark || (wet && fl.kind === 'sparrow')) { if (!seen) { fl.state = 'gone'; fl.wait = 5; for (const b of fl.birds) b.s.setVisible(false); continue; } }
        if (!seen) continue;
        const close = walkers.find((w) => w && fl.birds.some((b) => Math.abs(w.x - b.x) < SCARE * (w.gentle ? 0.4 : 1) && Math.abs(w.y - b.y) < SCARE * 0.6 * (w.gentle ? 0.4 : 1)));
        if (close) { this.scare(fl, close); continue; }
        for (const b of fl.birds) {
          const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy);
          if (d > 1) { const s = (fl.kind === 'pigeon' ? 10 : 22) * dt; b.x += dx / d * Math.min(s, d); b.y += dy / d * Math.min(s, d); b.face = dx < 0 ? -1 : 1; set(b.s, `${fl.kind}_${Math.floor(this.t * 7 + b.wait) % 2}`); b.z = fl.kind === 'sparrow' ? Math.abs(Math.sin(this.t * 14)) * 2 : 0; }
          else if ((b.wait -= dt) <= 0) {
            b.z = 0; if (b.peck > 0) { b.peck--; b.wait = 0.16 + Math.random() * 0.12; set(b.s, `${fl.kind}_${b.peck % 2 ? 2 : 0}`); }
            else if (Math.random() < 0.6) { b.peck = 2 + (Math.random() * 3 | 0) * 2; } else { b.wait = 0.6 + Math.random() * 2; b.tx = fl.at.x + (Math.random() - 0.5) * 34; b.ty = fl.at.y + (Math.random() - 0.5) * 18; }
          }
          b.s.setPosition(b.x, b.y - b.z).setDepth(b.y).setFlipX(b.face < 0);
        }
        continue;
      }
      fl.clock += dt; let left = 0;                          // up and away
      for (const b of fl.birds) {
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vx *= 1 + dt * 0.5; const a = Math.max(0, 1 - Math.max(0, fl.clock - 1.4) / 0.7); if (a > 0) left++;
        set(b.s, `${fl.kind}_${Math.floor(fl.clock * 16 + b.beat) % 2 ? 3 : 4}`); b.s.setPosition(b.x, b.y - b.z).setDepth(b.z > 14 ? this.top - 2 : b.y).setFlipX(b.face < 0).setAlpha(a);
      }
      if (!left) { fl.state = 'gone'; fl.wait = 6 + Math.random() * 14; for (const b of fl.birds) b.s.setVisible(false); }
    }
    for (const f of this.flies) {
      const on = !dark && !wet; f.s.setVisible(on); if (!on) continue;
      const t = this.t * 0.7 + f.ph, x = f.home.x + Math.sin(t) * 20 + Math.sin(t * 2.7) * 7, y = f.home.y - 9 + Math.cos(t * 1.3) * 9 + Math.sin(t * 6) * 2.5;
      set(f.s, `butterfly${f.k}_${Math.floor(this.t * 9 + f.ph) % 2}`); f.s.setPosition(x, y).setDepth(f.home.y + 14);
    }
  }
}
