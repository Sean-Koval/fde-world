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
export class PierLight {
  constructor(scene, park, { nightDepth = 9000 } = {}) {
    const p = park.props.find((q) => q.name === 'pier_light'), f = frame('props', 'pier_light_lit'), m = PIER_PROP_META.pier_light;
    this.scene = scene; this.list = []; if (!p || !f) return;
    beamArt(scene.textures);
    this.shade = scene.add.graphics().setDepth(-5); this.shade.fillStyle(0x1b1726, 0.24).fillEllipse(p.x + 7, p.y - 1, 32, 9).fillPoints([[-2, -9], [11, -13], [27, -4], [23, 2], [8, 3]].map(([x, y]) => ({ x: p.x + x, y: p.y + y })), true);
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
