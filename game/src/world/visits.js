// Townspeople visit businesses near you. One walks up to a door, goes in for a few seconds, comes out and says what
// they think of the place in a speech bubble: a complaint about the company's problem until you finish an engagement
// there, relief once you have. Lines and the town mood are in core/town.js; this file only stages the visit.
import { noticeLine } from '../core/medals.js';
import { worn } from '../core/cosmetics.js';
import { canAct, facePerson } from './people.js';
import { world } from './state.js';
import { visitLine, gossipLine } from '../core/town.js';
import { frontDepth } from './solid.js';
import { doorSwing } from './doorswing.js';
import { mulberry32 } from './util.js';

const NEAR = 380;       // px from the player: only businesses you could see get visitors
const MAX_AT_ONCE = 2;
const KEY = 'town-visit';
// Where a visitor goes in: the top of the steps (they climb between the rails, both ways), or the door itself.
const inAt = lot => (lot.sill ? [lot.sill.x, lot.sill.y + 3] : [lot.door.x, lot.door.y + 3]);

export class Visits {
  constructor(scene, peds, lots, opts = {}) {
    this.scene = scene; this.peds = peds;
    this.lots = () => (typeof lots === 'function' ? lots() : lots).filter(l => l.kind === 'company' && l.door && l.stand);
    this.rnd = opts.rnd || mulberry32((Date.now() >> 4) & 0xffff);
    this.next = opts.firstAfter ?? 4000;     // ms until the first visit
    this.gap = opts.gap || [7000, 13000];    // ms between visits
    this.inside = opts.inside || [2500, 5000];
    this.active = new Set();
    this.lastSaid = -1e9;                    // nothing said yet (times are on this.clock, which starts at 0)
    this.clock = 0;                          // ms of game time (sum of update steps): a slow device slows visits too
    this.said = 0; this.done = 0;            // counters for tests
  }
  busyLot(lot) { for (const p of this.active) if (p.visit && p.visit.lot === lot) return true; return false; }
  update(dt, player) {
    const ms = dt * 1000;
    this.clock += ms;
    const now = this.clock;
    for (const p of [...this.active]) {
      const v = p.visit;
      if (!v) { this.active.delete(p); continue; }
      if (v.phase === 'going' && now - v.t0 > 45000) this.peds.dropVisit(p);       // took too long: forget it
      else if (v.phase === 'inside' && now >= v.outAt) this.comeOut(p, player);
    }
    if (world.mode !== 'city' || this.scene.conversation) return;
    this.gossip(ms, player);
    this.next -= ms;
    if (this.next > 0) return;
    this.next = this.gap[0] + this.rnd() * (this.gap[1] - this.gap[0]);
    if (this.active.size < MAX_AT_ONCE) this.start(player);
  }
  // Pick a business near the player and the nearest free person to send there.
  start(player, lotPick = null) {
    const near = this.lots().filter(l => !this.busyLot(l) && Math.hypot(l.door.x - player.x, l.door.y - player.y) < NEAR &&
      Math.hypot(l.stand.x - player.x, l.stand.y - player.y) > 36);
    const lot = lotPick || near[(this.rnd() * near.length) | 0];
    if (!lot) return false;
    const free = this.peds.list.filter(p => !p.visit && !p.activity && !p.talking && !p.away && Math.hypot(p.s.x - player.x, p.s.y - player.y) > 40)
      .sort((a, b) => Math.hypot(a.s.x - lot.door.x, a.s.y - lot.door.y) - Math.hypot(b.s.x - lot.door.x, b.s.y - lot.door.y));
    for (const p of free.slice(0, 4)) {
      const ok = this.peds.sendTo(p, lot.stand.x, lot.stand.y, [[lot.stand.x, lot.stand.y], [lot.door.x, lot.door.y + 3], inAt(lot)], (q) => this.goIn(q));
      if (!ok) continue;
      p.visit = { lot, phase: 'going', t0: this.clock, cancel: (q) => { this.active.delete(q); q.away = false; q.s.setVisible(true).setAlpha(1); } };
      this.active.add(p);
      return true;
    }
    return false;
  }
  goIn(p) {
    const v = p.visit; if (!v) return;
    v.phase = 'inside';
    v.outAt = this.clock + this.inside[0] + this.rnd() * (this.inside[1] - this.inside[0]);
    p.away = true; p.path = null; p.goal = null;
    const s = p.s;
    if (v.lot.doorFx) doorSwing(this.scene, v.lot).pass(120);
    if (world.reducedMotion || !this.scene.tweens) s.setVisible(false);
    else this.scene.tweens.add({ targets: s, alpha: 0, duration: 180, onComplete: () => { if (p.away) s.setVisible(false); s.setAlpha(1); } });
  }
  comeOut(p, player) {
    const v = p.visit, lot = v.lot, s = p.s;
    this.peds.dropVisit(p); this.active.delete(p);
    p.away = false;
    if (lot.doorFx) doorSwing(this.scene, lot).pass(500);
    s.setPosition(...inAt(lot)).setVisible(true).setAlpha(1); s.setDepth(frontDepth(this.scene.fronts, s.x, s.y));
    p.path = [[lot.door.x, lot.door.y + 3], [lot.stand.x, lot.stand.y], [lot.stand.x + (this.rnd() < 0.5 ? -14 : 14), lot.stand.y + 2]];
    p.goal = null; p.stall = 0; p.held = 0; p.cx = s.x; p.cy = s.y;
    p.wait = 900;
    this.done++;
    const line = visitLine(lot.company || { id: lot.id }, this.rnd);
    p.lastLine = line;
    if (line.tone === 'good' && !world.reducedMotion && this.scene.tweens) this.scene.tweens.add({ targets: s, y: s.y - 4, duration: 120, yoyo: true, repeat: 1 });
    // say it only where you can see it, and not on top of the last visitor's line
    const view = this.scene.cameras?.main?.worldView;
    const seen = !view || (s.x > view.x && s.x < view.x + view.width && s.y > view.y && s.y < view.y + view.height);
    const now = this.clock;
    if (seen && !this.scene.conversation && world.mode === 'city' && now - this.lastSaid > 3500 && world.hud?.say) {
      this.lastSaid = now; this.said++;
      world.hud.say(this.scene, s, { key: KEY, name: `${line.who}, ${(lot.company && lot.company.company) || ''}`.replace(/, $/, ''), text: line.text, tone: line.tone });
    }
  }
  // Now and then someone you walk past says something about the town: its mood, or a business you fixed or haven't.
  gossip(ms, player) {
    this.gossipT = (this.gossipT ?? this.gossipFirst ?? 8000) - ms;
    if (this.gossipT > 0) return;
    this.gossipT = this.gossipGap || 2000;
    const now = this.clock;
    if (now - this.lastSaid < 6000 || now - (this.lastGossip || 0) < (this.gossipEvery || 22000)) return;
    if (this.rnd() > 0.45) return;
    const view = this.scene.cameras?.main?.worldView;
    const near = this.peds.list.filter(p => !p.visit && !p.activity && !p.talking && !p.away && p.s.visible &&
      Math.hypot(p.s.x - player.x, p.s.y - player.y) < 64 && Math.hypot(p.s.x - player.x, p.s.y - player.y) > 10 &&
      (!view || (p.s.x > view.x && p.s.x < view.x + view.width && p.s.y > view.y + 40 && p.s.y < view.y + view.height)));
    const p = near[(this.rnd() * near.length) | 0];
    if (!p || !world.hud?.say) return;
    const companies = this.lots().map(l => l.company).filter(Boolean);
    const seen = noticeLine({ chance: 0.3, worn: worn(), r: this.rnd }); // now and then they've spotted a medal or your hat
    const line = seen ? { text: seen, tone: 'good' } : gossipLine(companies, this.rnd);
    if (canAct(p.s) && !p.path) facePerson(p.s, player.x, player.y, 'talk');
    this.lastSaid = this.lastGossip = now; this.gossiped = (this.gossiped || 0) + 1; p.lastLine = line;
    world.hud.say(this.scene, p.s, { key: 'town-gossip', name: 'Passer-by', text: line.text, tone: line.tone, ms: 5200 });
  }
  clear() { for (const p of [...this.active]) this.peds.dropVisit(p); }
}
