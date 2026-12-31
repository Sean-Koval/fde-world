// The telescope on the long pier's deck: stand at it, press E (or click the bubble) and look out (round/scopecard.js).
import { world } from './state.js';
import { sfx } from '../audio/audio.js';
import { held } from './held.js';
import { currentSeason } from './seasons.js';
const card = () => import('../round/scopecard.js'); // fetched as you walk up, so the first street doesn't carry it
export class PierScope {
  constructor(scene, park) {
    const p = park.props.find((q) => q.name === 'pier_scope'); this.scene = scene; this.at = p ? { x: p.x - 10, y: p.y - 1 } : { x: -99, y: -99 };
    this.spot = { kind: 'pierscope', id: 'pierscope', door: { x: this.at.x, y: this.at.y }, stand: { x: this.at.x, y: this.at.y }, signTop: this.at.y - 42 };
  }
  near(p) { const n = Math.abs(p.x - this.at.x) < 15 && Math.abs(p.y - this.at.y) < 15; if (n && !this.warm) { this.warm = true; card(); } return n; }
  info() { return { title: 'The telescope', status: 'Different things out there every day.', cls: 'ok', key: world.touch ? 'TAP TO LOOK' : 'E TO LOOK' }; }
  act() { const s = this.scene; s.cancelPath(); s.player.body.setVelocity(0, 0); held.releaseAll?.('pierscope'); sfx('click'); const now = { season: currentSeason(), night: (world.darkness || 0) > 0.45, rain: !!s.rainOn }; card().then((m) => { if (s.sys.isActive() && s.active === this.spot) m.scopeCard(now); }); }
}
