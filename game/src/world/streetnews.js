// The street knows what you have just done. Come out of a business, the Learning Center or a side area, or earn a medal,
// and a neighbour walks over to say something short; after a good round the people near you clap. Words: data/street.json.
import { bus } from '../bus.js';
import { world } from './state.js';
import { actPerson, dir4, dir8 } from './people.js';
import { hello, newsKind, newsLine, runLine } from './residents.js';

// One page, one piece of news: it waits here while the city sleeps or is built again.
let news = null, clapped = 0;
const hear = (what) => {
  const kind = newsKind(what); if (!kind) return;
  if (kind === 'medal' && news) return;              // the round itself is the bigger story
  news = { kind, id: what.scenarioId || null, wait: 1500, tries: 0 };
};
bus.on('round:closed', (e = {}) => hear({ verdict: e.verdict, scenarioId: e.scenarioId, left: !!e.scenarioId && Math.random() < 0.3 }));
bus.on('zone:leave', (e = {}) => hear({ zone: e.id }));
bus.on('medal:earned', () => { if (world.mode === 'city') hear({ medal: true }); });

export class StreetNews {
  constructor(peds) { this.peds = peds; this.quiet = 0; this.teller = null; this.told = 0; }
  stop() { if (this.teller) this.teller.errand = null; this.teller = null; }
  update(ms, player) {
    if (this.quiet > 0) this.quiet -= ms;
    const t = this.teller;
    if (t && (t.errand !== this || (this.left -= ms) < 0 || t.talking)) { if (t.errand === this) { t.errand = null; t.rush = 0; } this.teller = null; }
    if (!news || this.peds.docks || this.teller || world.mode !== 'city' || this.peds.scene.state !== 'city' || this.peds.scene.conversation || world.paused) return;
    if ((news.wait -= ms) > 0) return;
    const n = news; n.wait = 700;
    if (++n.tries > 12) { news = null; return; }
    if (this.send(n, player)) news = null;
  }
  send(n, player) {
    const P = this.peds, far = p => Math.hypot(p.s.x - player.x, p.s.y - player.y);
    const near = P.list.filter(p => !p.visit && !p.away && !p.activity && !p.talking && !p.errand && far(p) < 300).sort((a, b) => far(a) - far(b));
    const avoid = P.aroundPlayer(player);
    for (const p of near.slice(0, 4)) {
      if (far(p) < 46) { this.teller = p; p.errand = this; this.left = 4000; this.tell(p, n, player); return true; }
      for (const [ox, oy] of [[22, 4], [-22, 4], [20, 18], [-20, 18], [0, 24], [30, 0], [-30, 0]]) {
        const tx = Math.floor((player.x + ox) / 16), ty = Math.floor((player.y + oy - 4) / 16), i = ty * P.grid.w + tx;
        if (!P.grid.inside(tx, ty) || !P.mask[i] || !P.grid.walkable(tx, ty) || avoid.has(i)) continue;
        if (!P.sendTo(p, tx * 16 + 8, ty * 16 + 12, null, q => this.tell(q, n, player), avoid)) continue;
        this.teller = p; p.errand = this; p.rush = 1.7; this.left = 9000;
        return true;
      }
    }
    return false;
  }
  tell(p, n, player) {
    const P = this.peds, d = Math.hypot(p.s.x - player.x, p.s.y - player.y);
    p.errand = null; p.rush = 0; this.teller = null; p.path = p.goal = null;
    if (d > 110 || !world.hud?.say) return;
    const company = (P.scene.lots || []).find(l => l.id === n.id)?.company?.company || '';
    const text = newsLine(n.kind, company, P.rnd); if (!text) return;
    const dir = dir4(dir8(player.x - p.s.x, player.y - p.s.y), 'down');
    p.dir = dir; p.wait = 5200; p.seen = true; p.shy = 6000;
    const good = n.kind === 'good' || n.kind === 'medal';
    if (!world.reducedMotion) {
      actPerson(p.s, good ? 'cheer' : 'wave', { dir, times: good ? 2 : 3, next: 'talk' }).then(ok => { if (ok) setTimeout(() => { if (p.s.active && !p.path && !p.talking) P.idle(p, dir); }, 1800); });
      if (good) for (const q of P.list) {
        if (q === p || q.path || q.away || q.visit || q.activity || q.talking || Math.hypot(q.s.x - player.x, q.s.y - player.y) > 130) continue;
        const qd = dir4(dir8(player.x - q.s.x, player.y - q.s.y), 'down');
        q.dir = qd; q.wait = Math.max(q.wait, 2600); actPerson(q.s, 'clap', { dir: qd, times: 10 }); clapped++;
      }
    }
    this.told++; this.quiet = 6000;
    this.lastText = text;
    if (P.visits) P.visits.lastSaid = P.visits.clock; // nobody talks over them
    world.hud.say(P.scene, p.s, { near: () => p.s.active && Math.hypot(p.s.x - P.scene.player.x, p.s.y - P.scene.player.y) < 130, key: 'town-news', name: p.name, text, tone: good ? 'good' : n.kind === 'low' ? '' : '' });
  }
  // Someone you have talked to before says hello, if nobody has spoken for a while.
  again(p) {
    if (this.quiet > 0 || news || this.teller || this.peds.scene.conversation || !world.hud?.say || world.mode === 'transition' || this.peds.rnd() > 0.5) return;
    this.quiet = 20000;
    world.hud.say(this.peds.scene, p.s, { near: () => p.s.active && !p.talking, key: 'town-gossip', name: p.name, text: hello(this.peds.rnd), ms: 2600 });
  }
  // You brushed past at a run. Not every time.
  ranPast(p) {
    if (this.quiet > 0 || p.activity || this.peds.scene.conversation || this.peds.rnd() > 0.45 || !world.hud?.say || world.mode === 'transition') return;
    this.quiet = 25000;
    world.hud.say(this.peds.scene, p.s, { key: 'town-gossip', name: p.name, text: runLine(this.peds.rnd), ms: 2600 });
  }
  static hear(what) { hear(what); }
}
