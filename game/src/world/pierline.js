// Casting a line at the end of Harbor Park's long pier: stand at the front edge, press E (or click the bubble), wait for
// the dip, press E again. Walk off, press Esc or miss it and the line simply comes in. What bites and what is remembered
// is core/harbourlog.js; the pictures are art/pierfish.js; the card is round/harbourcard.js. City.js asks near(), info()
// and act(), and calls update() each frame.
import { world } from './state.js';
import { sfx } from '../audio/audio.js';
import { artCanvas, addArt } from './density.js';
import { currentSeason } from './seasons.js';
import { keysTaken, held } from './held.js';
import { stepPerson } from './people.js';
import { LIT } from './lit.js';
import { paintCatch } from '../art/pierfish.js';
import { loadLog, keep, pick, waitOf, found, catchById, BITE, TOTAL } from '../core/harbourlog.js';
import { catchCard, logCard, closeCard } from '../round/harbourcard.js';

const T = 16, FLING = 0.42, LAND = 0.55;
// where you stand: the middle of the gap in the deck's railing
export const castSpot = ({ pierHead: h }) => ({ x: (h.gap[0] + h.gap[1]) / 2, y: (h.y1 + 1) * T - 6 });

export class PierLine {
  constructor(scene, park) {
    const at = castSpot(park); this.scene = scene; this.at = at; this.edge = at.y + 6; this.state = 'idle'; this.t = 0;
    this.spot = { kind: 'pierline', id: 'pierline', door: { x: at.x, y: at.y }, stand: { x: at.x, y: at.y }, signTop: at.y - 42 };
    this.low = scene.add.graphics().setDepth(-9.3); this.top = scene.add.graphics();
    this.glow = scene.add.image(at.x, at.y, 'fx_glow').setBlendMode(LIT).setDepth(9001).setScale(0.3).setTint(0xffb08a).setAlpha(0); // the float has a little lamp in it after dark
    this.stand();
    const key = (e) => {
      if (keysTaken() || world.paused || e.repeat || e.ctrlKey || e.metaKey || e.altKey || scene.active !== this.spot || /INPUT|TEXTAREA/.test(e.target?.tagName || '')) return;
      if (e.key === 'Escape' && this.state !== 'idle') { e.preventDefault(); e.stopImmediatePropagation(); this.reel(); }
      else if (e.key.toLowerCase() === 'l' && this.state === 'idle') { e.preventDefault(); logCard(this.hooks()); }
    };
    window.addEventListener('keydown', key, true);
    scene.events.once('shutdown', () => { window.removeEventListener('keydown', key, true); closeCard(); });
  }
  // a rod in its holder and a bucket, so the end of the pier says what it is for
  stand() {
    const s = this.scene, k = 'pier_rod';
    if (!s.textures.exists(k)) {
      const [c, g] = artCanvas(20, 40), R = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
      for (let i = 0; i < 58; i++) { const x = 30 - Math.round(i * 0.3 + Math.pow(i / 58, 3) * 5), y = 70 - i; R(x - 1, y, 4, 1, '#1b1726'); R(x, y, i < 14 ? 2 : 1, 1, i < 14 ? '#dba36a' : i % 12 < 2 ? '#dc6b4e' : '#874f3a'); if (i >= 14) R(x + 1, y, 1, 1, '#5c3830'); }
      R(25, 56, 7, 7, '#1b1726'); R(26, 57, 5, 5, '#767c94'); R(27, 58, 2, 2, '#e6e7ec');
      R(25, 64, 9, 13, '#1b1726'); R(26, 65, 7, 11, '#555a72'); R(26, 65, 2, 11, '#9da2b6');
      R(3, 62, 18, 16, '#1b1726'); R(4, 63, 16, 14, '#3f7cba'); R(4, 63, 4, 14, '#6db1dc'); R(16, 63, 4, 14, '#2c4d86'); R(4, 63, 16, 3, '#b6e1f0'); R(6, 64, 12, 2, '#1e2a4f'); R(4, 70, 16, 1, '#1e2a4f'); R(3, 77, 3, 1, 'rgba(0,0,0,0)');
      addArt(s.textures, k, c);
    }
    this.rod = s.add.image(this.at.x + 23, this.edge - 7, k).setOrigin(0.5, 1).setDepth(this.edge - 8);
  }
  now() { return { season: currentSeason(), night: (world.darkness || 0) > 0.45, rain: !!this.scene.rainOn }; }
  near(p) { return Math.abs(p.x - this.at.x) < 19 && Math.abs(p.y - this.at.y) < 15; }
  info() {
    const K = world.touch ? 'TAP TO ' : 'E TO ';
    if (this.state === 'bite') return { title: 'A bite!', status: 'Now.', cls: 'ok', key: K + 'LAND IT' };
    if (this.state === 'land') return { title: 'Got it', status: ' ', cls: 'ok', locked: true };
    if (this.state !== 'idle') return { title: 'Line in the water', status: this.state === 'wait' ? 'Watch the float. Walk off to stop.' : ' ', cls: 'done', key: K + 'REEL IN' };
    const n = found(this.log || (this.log = loadLog()));
    return { title: 'The end of the pier', status: n ? `${n} of ${TOTAL} in your harbor log. L opens it.` : 'Someone left a rod. Something is always moving down there.', cls: 'ok', key: K + 'CAST' };
  }
  act() { if (this.state === 'idle') this.cast(); else if (this.state === 'bite') this.land(); else if (this.state === 'wait') this.reel(); }
  cast() {
    const s = this.scene, p = s.player; s.cancelPath(); p.body.setVelocity(0, 0); s.facing = 'down';
    this.from = { x: p.x, y: p.y }; this.next = pick(loadLog(), this.now()).id; this.wait = waitOf(); this.hold = BITE * (world.reducedMotion ? 1.6 : 1);
    if (this.force) { this.next = this.force.id || this.next; this.wait = this.force.wait ?? this.wait; this.hold = this.force.hold ?? this.hold; }       // (tests)
    this.aim = { x: this.at.x + 9 + Math.random() * 12, y: this.edge + 15 + Math.random() * 6 };
    sfx('whoosh', { vol: 0.5 }); this.go('fling');
  }
  go(state) { this.state = state; this.t = 0; this.spot.signTop = this.at.y - (state === 'idle' ? 42 : 66); } // the bubble leaves room for what comes up
  reel() { if (this.state === 'idle') return; sfx('step', { vol: 0.2 }); this.go('in'); }
  land() { sfx('pop'); this.pull = this.next; this.go('land'); }
  hooks() { return { again: () => { if (this.scene.sys.isActive() && this.scene.active === this.spot && this.state === 'idle') this.cast(); } }; }
  show(id) {
    const { log, first } = keep(id); this.log = log; const c = catchById(id);
    // the same fish again needs no card: a line of text, and you can cast straight away
    if (!first && c.kind === 'find') { sfx('blip'); world.hud?.toast(`${c.name} again. Back it goes.`, 2400); return; }
    sfx(c.kind === 'note' ? 'paper' : 'success'); held.releaseAll?.('pierline'); catchCard(c, { log, first, ...this.hooks() });
  }
  update(p) {
    const now = performance.now(), dt = Math.min(0.5, (now - (this.last || now)) / 1000); this.last = now; // by the clock, so a wait is as long on a slow machine
    const s = this.scene, still = world.reducedMotion, G = this.top, W = this.low, was = this.state;
    if (was === 'idle') { if (this.drawn) { G.clear(); W.clear(); this.drawn = false; this.fish?.setVisible(false); this.glow.setAlpha(0); this.rod.setVisible(true); } return; }
    this.t += dt; this.drawn = true; if (was === 'fling' && this.t < 0.2) this.from = { x: p.x, y: p.y }; // (the last of your step still counts as standing here)
    this.rod.setVisible(false);
    if (was !== 'in' && was !== 'land' && (Math.hypot(p.x - this.from.x, p.y - this.from.y) > 7 || s.state !== 'city' || keysTaken())) this.reel();
    else if (p.body.speed < 10) s.facing = stepPerson(p, 0, 0, { dt, face: 'down', still, fidget: false }) && 'down';
    if (this.state === 'fling' && this.t > FLING) { sfx('step', { vol: 0.25 }); this.go('wait'); }
    else if (this.state === 'wait' && this.t > this.wait) { sfx('pop'); this.go('bite'); }
    else if (this.state === 'bite' && this.t > this.hold) { world.hud?.toast('It got away. They do that.', 1800); this.reel(); }
    else if (this.state === 'in' && this.t > 0.22) this.go('idle');
    else if (this.state === 'land' && this.t > LAND) { const id = this.pull; this.go('idle'); this.show(id); }
    if (this.state === 'idle') return;
    this.draw(p, G, W, still);
  }
  draw(p, G, W, still) {
    const st = this.state, t = this.t, B = (g, c, x, y, w, h, a = 1) => g.fillStyle(c, a).fillRect(Math.round(x * 2) / 2, Math.round(y * 2) / 2, w, h);
    G.clear().setDepth(Math.max(p.depth, this.edge) + 2); W.clear();
    const bend = st === 'bite' || st === 'land' ? 5 : 0, hand = { x: p.x + 5, y: p.y - 11 }, tip = { x: hand.x + 13 - bend * 0.4, y: hand.y - 17 + bend + (st === 'wait' && !still ? Math.sin(t * 1.7) * 0.5 : 0) };
    let f = { x: this.aim.x, y: this.aim.y };
    if (st === 'fling') { const k = Math.min(1, t / FLING); f = { x: tip.x + (f.x - tip.x) * k, y: tip.y + (f.y - tip.y) * k - Math.sin(Math.PI * k) * 16 }; }
    if (st === 'in') { const k = Math.min(1, t / 0.22); f = { x: f.x + (tip.x - f.x) * k, y: f.y + (tip.y + 4 - f.y) * k }; }
    if (st === 'wait' && !still) f.y += Math.sin(t * 2.3) * 0.7;
    if (st === 'bite') f.y += still ? 2 : 2.2 + Math.sin(t * 22) * 0.9;
    // rings where the float sits, quicker and whiter when something has it
    if (st === 'wait' || st === 'bite') for (let k = 0; k < 2; k++) {
      const a = still ? 0.35 + k * 0.3 : (t * (st === 'bite' ? 1.9 : 0.55) + k / 2) % 1, r = 2.5 + a * (st === 'bite' ? 12 : 8);
      for (let i = 0; i < 44; i++) { const q = i / 44 * Math.PI * 2; if ((i + k * 3) % 11 < 9) B(W, 0xf4fdff, this.aim.x + 0.5 + Math.cos(q) * r, this.aim.y + 1 + Math.sin(q) * r * 0.45, 1, st === 'bite' ? 1 : 0.5, 1 - a * a); }
    }
    if (st === 'bite' && !still) for (let i = 0; i < 5; i++) { const a = (t * 2.4 + i / 5) % 1; B(G, 0xffffff, f.x + (i - 2) * 3 * a, f.y - Math.sin(a * Math.PI) * 6, 1, 1, 1 - a); }
    this.glow.setPosition(f.x + 0.5, f.y - 1).setAlpha(st === 'land' ? 0 : (this.scene.night?.lit || 0) * (st === 'bite' ? 0.9 : 0.55));
    // the rod, then the line hanging from its tip
    for (let i = 0; i <= 24; i++) { const k = i / 24, x = hand.x + (tip.x - hand.x) * k, y = hand.y + (tip.y - hand.y) * (k + bend * 0.035 * Math.sin(Math.PI * k)); B(G, 0x1b1726, x - 0.5, y - 0.5, i < 7 ? 2.5 : 1.5, 1.5); }
    for (let i = 0; i <= 24; i++) { const k = i / 24, x = hand.x + (tip.x - hand.x) * k, y = hand.y + (tip.y - hand.y) * (k + bend * 0.035 * Math.sin(Math.PI * k)); B(G, i < 7 ? 0xdba36a : i % 6 === 0 ? 0xdc6b4e : 0xa8693e, x, y - 0.5, i < 7 ? 1.5 : 0.5, 1); }
    let end = f;
    if (st === 'land') { // up it comes, over the railing, to where you can see it
      const k = Math.min(1, t / LAND), e = still ? 1 : 1 - Math.pow(1 - k, 2); end = { x: f.x + (p.x - 2 - f.x) * e, y: f.y + (p.y - 47 - f.y) * e - Math.sin(Math.PI * e) * 14 };
      this.sprite(this.pull, end.x, end.y + 7, still ? 0 : (1 - k) * 50);
      if (k < 0.5 && !still) for (let i = 0; i < 7; i++) B(G, 0xffffff, f.x + (i - 3) * 5 * k * 2, f.y - Math.sin(k * 2 * Math.PI) * (5 + i % 3 * 3), 1, 1, 1 - k * 2);
    } else this.fish?.setVisible(false);
    const slack = st === 'wait' ? 5 : st === 'fling' ? 7 : 0, n = 26;
    for (let i = 0; i <= n; i++) { const k = i / n; B(G, 0xf4f7ff, tip.x + (end.x - tip.x) * k, tip.y + (end.y - tip.y) * k + Math.sin(Math.PI * k) * slack, 0.5, st === 'fling' ? 0.5 : Math.max(0.5, Math.abs(end.y - tip.y) / n), 0.72); }
    if (st !== 'land') { B(G, 0x1b1726, f.x - 1.5, f.y - 3.5, 4, 5); B(G, 0xfbf7ef, f.x - 1, f.y - 1, 3, 2); B(G, 0xe2503f, f.x - 1, f.y - 3, 3, 2); B(G, 0xff9a80, f.x - 1, f.y - 3, 1, 1); B(G, 0x1b1726, f.x, f.y - 5, 1, 2); }
    if (st === 'bite') { const y = p.y - 47 - (still ? 0 : Math.abs(Math.sin(t * 9)) * 2); B(G, 0x1b1726, p.x - 2, y - 1, 4, 11); B(G, 0xffd34d, p.x - 1, y, 2, 6); B(G, 0xffd34d, p.x - 1, y + 7, 2, 2); }
  }
  sprite(id, x, y, angle) {
    const s = this.scene, look = catchById(id).kind === 'note' ? 'note' : id, key = 'pierfish_' + look;
    if (!s.textures.exists(key)) { const [c, g] = artCanvas(28, 18); paintCatch(g, look); addArt(s.textures, key, c); }
    if (!this.fish) this.fish = s.add.image(x, y, key);
    this.fish.setTexture(key).setPosition(x, y).setAngle(angle).setDepth(Math.max(s.player.depth, this.edge) + 3).setVisible(true);
  }
}
