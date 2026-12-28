// Neighbours use the tram. Someone waiting on a platform gets on when it stands there with its doors open, and somebody
// who has ridden round for a while gets off at a stop you can see happen. The tram itself (world/tram.js) knows nothing of it.
import { world } from './state.js';
import { frontDepth } from './solid.js';

export class Riders {
  constructor(peds) { this.peds = peds; this.riding = []; this.on = 0; this.off = 0; this.last = null; }
  update(ms) {
    const P = this.peds, t = P.scene.tram; if (!t || !t.stops || world.mode !== 'city') return;
    for (const r of this.riding) r.left -= ms;
    const open = t.stopped && !t.run && !t.glide && t.dwell > 0.9 && t.dwell < 2.6 ? t.stopped : null;
    if (!open) { this.last = null; return; }
    const stop = t.stops.find(s => s.id === open); if (!stop) return;
    if (this.last !== open) { // doors have just opened: one gets off
      this.last = open;
      const i = this.riding.findIndex(r => r.left <= 0 && (r.from !== open || t.stops.length === 1));
      if (i >= 0) this.alight(this.riding.splice(i, 1)[0].p, stop);
      return;
    }
    if (t.dwell > 2) return; // let them off first
    for (const p of P.list) {
      const a = p.activity;
      if (a?.phase !== 'active' || a.spot.kind !== 'wait' || a.spot.stop !== open || p.talking || p.away) continue;
      if (this.riding.length >= 4) return;
      this.board(p, stop); return;
    }
  }
  // from where they stand to the tram's side, straight across the platform's edge
  door(p, stop) { const v = stop.axis === 'v', d = v ? Math.sign(stop.rail.x - p.s.x) : Math.sign(stop.rail.y - p.s.y); return v ? { x: stop.rail.x - d * 9, y: p.s.y, dir: d > 0 ? 'right' : 'left' } : { x: p.s.x, y: stop.rail.y - d * 9, dir: d > 0 ? 'down' : 'up' }; }
  board(p, stop) {
    const P = this.peds, s = p.s, to = this.door(p, stop);
    P.routines.cancel(p.activity);
    p.path = p.goal = null; p.away = true; this.on++;
    this.riding.push({ p, from: stop.id, left: 18000 + P.rnd() * 26000 });
    P.idle(p, to.dir);
    if (world.reducedMotion || !P.scene.tweens) { s.setVisible(false); return; }
    s.play(`${p.key}_walk_${to.dir}`);
    P.scene.tweens.add({ targets: s, x: to.x, y: to.y, duration: 480, onComplete: () => { if (p.away) P.scene.tweens.add({ targets: s, alpha: 0, duration: 140, onComplete: () => { s.setVisible(!p.away).setAlpha(1); } }); } });
  }
  alight(p, stop) {
    const P = this.peds, s = p.s, spot = P.spots.filter(a => a.kind === 'wait' && a.stop === stop.id)[(P.rnd() * 2) | 0] || P.spots.find(a => a.kind === 'wait' && a.stop === stop.id);
    this.off++;
    const a = spot ? spot.places[0] : { x: s.x, y: s.y };
    s.setPosition(a.x, a.y);
    const at = this.door(p, stop), out = { down: 'up', up: 'down', left: 'right', right: 'left' }[at.dir];
    const free = () => { p.away = false; p.path = p.goal = null; p.wait = 500; p.cooldown = 6000; p.cx = s.x; p.cy = s.y; P.idle(p, out); };
    s.setVisible(true).setAlpha(1).setDepth(frontDepth(P.scene.fronts, a.x, a.y));
    if (world.reducedMotion || !P.scene.tweens) { free(); return; }
    s.setPosition(at.x, at.y).setAlpha(0).play(`${p.key}_walk_${out}`);
    P.scene.tweens.add({ targets: s, alpha: 1, duration: 140 });
    P.scene.tweens.add({ targets: s, x: a.x, y: a.y, duration: 560, onComplete: free });
  }
}
