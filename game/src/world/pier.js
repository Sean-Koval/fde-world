// The light at the end of Harbor Park's pier (it stands there as a prop: parkmap.js, pier-art.js). After dark its lantern
// burns and one soft beam goes slowly round, long and low over the water, short and faint when it points inland, with a
// patch of light where it touches the sea. With reduced motion the beam holds still, pointing out.
import { world } from './state.js';
import { frame } from './assets.js';
import { LIT } from './lit.js';
import { PIER_PROP_META } from './parkmap.js';
import { artCanvas, addArt } from './density.js';

const TURN = 0.62, WARM = 0xffe6b4;                       // radians a second: once round in ten seconds
function beamArt(T) {
  if (T.exists('fx_beam')) return;
  const w = 220, h = 44, [c, g] = artCanvas(w, h, 1), im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { // a wedge, in steps of light like the lamps' own pools
    const u = x / w, half = 1.5 + u * (h / 2 - 2), v = Math.abs(y + 0.5 - h / 2) / half; if (v > 1) continue;
    const a = (1 - v * v) * (1 - u) ** 1.3 * Math.min(1, x / 10); im.data.set([255, 255, 255, Math.round(Math.round(a * 16) / 16 * 255)], (y * w + x) * 4);
  }
  g.putImageData(im, 0, 0); addArt(T, 'fx_beam', c);
}
// Who else likes the end of a pier: gulls on its railing, up and away when you come close and back when it is quiet, and a
// seal that puts its head out of the water to look at you, never twice in the same place.
export class PierLife {
  constructor(scene, park) {
    const d = park.pierHead, L = d.x0 * 16, R = (d.x1 + 1) * 16, F = (d.y1 + 1) * 16; this.scene = scene; this.t = 0; this.birds = []; this.seal = null; this.front = F + 1;
    const f = frame('props', 'perched_0'), s = frame('props', 'seal_0'); if (!f || !s) return;
    for (const [i, [x, y]] of [[L + 9, F - 7.5], [d.gap[1] + 21, F - 7.5], [R - 1, d.y0 * 16 + 24.5]].entries()) this.birds.push({ x, y, i, img: scene.add.image(x, y, f.key, f.frame).setOrigin(0.5, 1).setDepth(this.front).setFlipX(i === 1), up: 0, away: 0 });
    this.spots = [[R + 70, F - 30], [L - 84, F - 52], [L + 46, F + 17], [R + 96, F - 4], [R + 62, F - 54]];
    this.rings = scene.add.graphics().setDepth(-9.4); this.seal = { img: scene.add.image(...this.spots[0], s.key, s.frame).setOrigin(0.5, 1).setVisible(false), wait: 5, k: 0 };
  }
  update(dt, p) {
    if (!this.seal || world.reducedMotion) return;
    this.t += dt; const t = this.t, folk = [p, ...(this.scene.peds?.list || []).map((q) => q.s)], nearest = (b) => Math.min(...folk.map((q) => Math.hypot(q.x - b.x, q.y - 4 - b.y)));
    for (const b of this.birds) {
      if (b.away > 0) { // off over the water in a wide curve; back later, the way it went
        b.away -= dt; if (b.away < 4.2 && b.away > 4 && nearest(b) < 40) b.away += 6; const go = 26 - b.away, q = go < 4 ? go : b.away < 4 ? b.away : 4, k = q / 4, side = b.i === 1 ? -1 : 1, g = frame('props', 'gull_' + (Math.floor(t * 9 + b.i) % 4));
        b.img.setVisible(q < 4).setTexture(g.key, g.frame).setPosition(b.x + side * k * k * 190, b.y - 6 - Math.sin(k * 1.9) * 92).setFlipX(side * (go < 4 ? 1 : -1) < 0).setDepth(8000);
        if (b.away <= 0) b.img.setDepth(this.front).setPosition(b.x, b.y).setVisible(true).setFlipX(b.i === 1);
        continue;
      }
      const near = nearest(b), look = near < 60 || Math.sin(t * 0.7 + b.i * 2.4) > 0.72, g = frame('props', look ? 'perched_1' : 'perched_0'); b.img.setTexture(g.key, g.frame);
      if (near < 21) b.away = 26;
    }
    const s = this.seal; this.rings.clear();
    if ((s.wait -= dt) <= 0) { if (s.wait > -5.5) { if (!s.img.visible) { const [x, y] = this.spots[s.k++ % this.spots.length]; s.x = x; s.y = y; s.img.setVisible(true).setFlipX(p.x < x).setDepth(y); } } else { s.img.setVisible(false); s.wait = 9 + (s.k * 7) % 11; } }
    if (!s.img.visible) return;
    const at = -s.wait, low = at < 0.5 || at > 4.9, f = frame('props', low ? 'seal_1' : 'seal_0'); s.img.setTexture(f.key, f.frame).setPosition(s.x, s.y + Math.sin(t * 2) * 0.5);
    for (let r = 0; r < 2; r++) { const a = (at * 0.55 + r * 0.5) % 1, w = 8 + a * 16; this.rings.lineStyle(0.5, 0xe8f8ff, 0.6 * (1 - a)).strokeEllipse(s.x, s.y, w * 2, w * 0.7); }
  }
  parts() { return this.seal ? [...this.birds.map((b) => b.img), this.seal.img, this.rings] : []; }
}
export class PierLight {
  constructor(scene, park, { nightDepth = 9000 } = {}) {
    const p = park.props.find((q) => q.name === 'pier_light'), f = frame('props', 'pier_light_lit'), m = PIER_PROP_META.pier_light;
    this.scene = scene; this.list = []; if (!p || !f) return;
    beamArt(scene.textures);
    this.shade = scene.add.graphics().setDepth(-5); this.shade.fillStyle(0x1b1726, 0.24).fillEllipse(p.x + 3, p.y, 29, 9);
    const top = p.y - m.a[1] * m.h; this.x = p.x; this.y = top + 19; this.sea = p.y - 4; this.a = 0.5;
    const glow = (key, s) => { const o = scene.add.image(this.x, this.y, key, s).setBlendMode(LIT).setDepth(nightDepth + 1).setAlpha(0).setVisible(false); this.list.push(o); return o; };
    this.lit = glow(f.key, f.frame).setOrigin(m.a[0], m.a[1]).setPosition(p.x, p.y);
    this.halo = glow('fx_glow').setTint(WARM); this.beam = glow('fx_beam').setOrigin(0, 0.5).setTint(WARM); this.spot = glow('fx_glow').setTint(WARM);
  }
  update(dt) {
    if (!this.lit) return;
    const on = this.scene.night?.lit || 0, show = on > 0.02; if (show !== this.on) { this.on = show; for (const o of this.list) o.setVisible(show); }
    if (!show) return;
    if (!world.reducedMotion) this.a = (this.a + dt * TURN) % (Math.PI * 2); else this.a = 0.5;
    // the beam runs level over the sea, seen from above and to the south: its reach is half as deep as it is wide
    const c = Math.cos(this.a), s = Math.sin(this.a), reach = 235, dx = c * reach, dy = s * reach * 0.5 + (this.sea - this.y) * 0.55, len = Math.hypot(dx, dy), out = 0.5 + 0.5 * s; // out: 1 to sea, 0 inland
    const at = Math.max(0.3, out);
    this.lit.setAlpha(on);
    this.halo.setScale(0.42 + 0.1 * out).setAlpha(on * (0.5 + 0.35 * out));
    this.beam.setRotation(Math.atan2(dy, dx)).setScale(len / 220, 0.55 + 0.75 * out).setAlpha(on * (0.1 + 0.26 * out));
    this.spot.setPosition(this.x + dx * 0.72 * at, this.y + dy * 0.72 * at + 8).setScale(1.1, 0.4).setAlpha(on * 0.2 * out);
  }
  parts() { return this.list; }
}
