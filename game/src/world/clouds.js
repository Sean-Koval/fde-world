// Cloud shadows on a fair day: a few broad, faint shapes that drift over streets, roofs and people with the wind, so the
// light by day is never quite still. Flat, hard-edged shapes like every other shadow here (docs/ART_CONTRACT.md). They fade
// out as the sun goes down and are gone in rain, snow and fog. Left out on a machine with no graphics chip, and for
// anyone who asked for less motion. Two small pictures, shared by every place.
import { world } from './state.js';
import { hash2, makeCanvas } from './util.js';

const SHADE = 0x1f2a57, DEEP = 0.16, WIND = [6.5, 1.6], CELL = [430, 330];   // units a second; one cloud to a cell, not every cell has one
export const EDGE = 300;   // how far outside the place a cloud goes before it comes back in on the other side: more than half the widest one
export const cloudK = (dark, weather = 'clear') => (/^(rain|snow|fog)/.test(weather) ? 0 : Math.max(0, Math.min(1, 1 - dark / 0.26)));
// The clouds over a place w x h units: where each starts, which picture, how big. The sky is a tile that wraps, with a margin
// wider than a cloud, so one never appears or vanishes in view.
export function sky(w, h) {
  const nx = Math.ceil(w / CELL[0]) + 1, ny = Math.ceil(h / CELL[1]) + 1, list = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const r = hash2(i * 31 + 5, j * 17 + 3); if (r % 5 === 0) continue; list.push({ x: (i + ((r >> 4) % 60) / 100) * CELL[0], y: (j + ((r >> 11) % 60) / 100) * CELL[1], kind: (r >> 3) & 1, size: 0.8 + ((r >> 17) % 40) / 100, flip: !!((r >> 7) & 1) }); }
  return { w: nx * CELL[0], h: ny * CELL[1], list };
}
function picture(T, kind) {
  const key = 'cloud_shade_' + kind; if (T.exists(key)) return key;
  const W = 300, H = 150, [c, ctx] = makeCanvas(W, H), im = ctx.createImageData(W, H), puffs = [];
  for (let i = 0; i < 13; i++) { const r = hash2(i * 7 + kind * 101, 77 + kind), a = (i + 0.5) / 13, up = Math.sin(a * Math.PI); puffs.push([26 + a * (W - 52), H / 2 + ((r % 100) / 100 - 0.5) * 56 * up, 20 + up * 24 + (r >> 8) % 12, 13 + up * 17 + (r >> 14) % 8]); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const px = x + Math.sin(y * 0.21 + kind) * 2.2, py = y + Math.sin(x * 0.17) * 1.8; let d = 9;
    for (const [a, b, rx, ry] of puffs) d = Math.min(d, Math.hypot((px - a) / rx, (py - b) / ry));
    if (d < 1) { const o = (y * W + x) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = 255; im.data[o + 3] = d < 0.8 ? 255 : 128; }   // a thinner rim, one step
  }
  ctx.putImageData(im, 0, 0); T.addCanvas(key, c); return key;
}
export function cloudShadows(scene, w, h, depth) {
  if (world.lite || world.reducedMotion || !scene.game.renderer?.gl) return null;
  const S = sky(w, h), M = 2 * EDGE, all = S.list.map((s) => ({ ...s, o: scene.add.image(-9999, -9999, picture(scene.textures, s.kind)).setDepth(depth).setTint(SHADE).setScale(s.size * 1.5, s.size * 1.35).setFlipX(s.flip).setAlpha(0).setVisible(false) }));
  let shown = 0;
  const tick = () => {
    const k = world.reducedMotion || world.lite ? 0 : cloudK(world.darkness || 0, world.weatherNow || 'clear'), t = scene.time.now / 1000;
    if (!k && !shown) return; shown = k;
    for (const s of all) { s.o.setVisible(k > 0); if (k > 0) s.o.setAlpha(k * DEEP).setPosition(((s.x + t * WIND[0]) % (S.w + M)) - M / 2, ((s.y + t * WIND[1]) % (S.h + M)) - M / 2); }
  };
  scene.events.on('update', tick); scene.events.once('shutdown', () => scene.events.off('update', tick));
  return { clouds: all, tick };
}
