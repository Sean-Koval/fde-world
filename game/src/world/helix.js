// Halvorsen's double helix, turning slowly in its glass drum. The building's picture holds a still one (windows, maps and
// anything else that copies the picture see that); on the street this draws over it. The atlas has the drum's glass once
// more with nothing in it (`bare:<layer>`, from tools/art/vol/export.py), which is both the background and the outline:
// whatever stands in front of the drum is already cut out of it. A turning helix looks just like one sliding upwards, so
// a step is one art pixel of the pattern, wrapped round the drum's curve. The numbers come from the model (m.fx).
import { PALETTE } from '../art/palette.js';
import { artCanvas, addArt, framePixels, refreshArt, DENSITY as D } from './density.js';
import { LIT } from './lit.js';

const rgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const INK = rgb(PALETTE.ink), WHITE = rgb(PALETTE.white);
const strand = (c) => { const f = rgb(PALETTE[c]), b = mix(f, INK, .3); return [f, mix(f, WHITE, .45), mix(f, INK, .3), b, mix(b, WHITE, .15), mix(b, INK, .3)]; };
const RUNG = ['white', 's5', 's3'].map(c => rgb(PALETTE[c]));
const GLOW = { a: [101, 202, 147], b: [234, 217, 165], rung: [125, 157, 174] };
export const MS_A_STEP = 80;           // 112 steps to a turn: nine seconds

// Where each art pixel of the drum lies on its unrolled glass: [column, row], or -1 outside.
export function unroll(q, w, h) {
  const map = new Int16Array(w * h * 2).fill(-1), { cx, cy, r, zt, bx, cyk } = q, W = 4 * r, half = Math.sqrt(r * r + (bx * r) ** 2);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const X = q.x0 + (i + .5) / D, U = q.u1 - (j + .5) / D, a = (bx * bx + 1) / (r * r), b = -2 * (X - cx) * bx / (r * r) - 2 * cy / (r * r), c = ((X - cx) ** 2 + cy * cy) / (r * r) - 1;
    const d = b * b - 4 * a * c; if (d < 0) continue;
    const y = (-b - Math.sqrt(d)) / (2 * a), z = U - cyk * y, k = (j * w + i) * 2;
    map[k] = Math.max(0, Math.min(W - 1, Math.floor((X - (cx + bx * cy) + half) / (2 * half) * W)));
    map[k + 1] = Math.floor((zt - z) * D);
  }
  return map;
}
// Paint one position into two RGBA arrays: the drum by day (over the bare glass) and its glow by night.
export function paintHelix(q, map, bare, day, lit, step) {
  day.set(bare); lit.fill(0);
  const P = q.period, mid = 2 * q.r, a = q.amp, sin = [], cos = [];
  for (let t = 0; t < P; t++) { sin.push(Math.sin(2 * Math.PI * t / P)); cos.push(Math.cos(2 * Math.PI * t / P)); }
  const A = strand(q.a), B = strand(q.b), wide = q.wide / 2;
  for (let k = 0, i = 0; i < bare.length; i += 4, k += 2) {
    const c = map[k], r = map[k + 1]; if (!bare[i + 3] || c < 0 || r < q.top || r >= q.bottom) continue;
    const t = (r - q.top + step) % P, p = Math.round(mid + a * sin[t] - wide), s = Math.round(mid - a * sin[t] - wide), front = cos[t] > 0;
    const inA = c >= p && c < p + q.wide, inB = c >= s && c < s + q.wide;
    let col = null, glow = null, f = 1;
    if (inA || inB) {
      const useA = inA && (front || !inB), near = useA ? front : !front, at = c - (useA ? p : s), set = useA ? A : B;
      col = set[(near ? 0 : 3) + (at < 2 ? 1 : at >= q.wide - 2 ? 2 : 0)]; glow = useA ? GLOW.a : GLOW.b; f = near ? 1 : .5;
    } else if (Math.abs(p - s) > q.wide * 2.2 && c > Math.min(p, s) && c < Math.max(p, s) && t % q.rung >= 5 && t % q.rung <= 7) { col = RUNG[t % q.rung - 5]; glow = GLOW.rung; }
    if (!col) continue;
    const n = (c - mid) / mid, shade = n < -.5 ? 1.13 : n < .05 ? 1 : n < .35 ? .9 : n < .7 ? .74 : .66;     // round, lit from the left, bluer in the shade
    for (let e = 0; e < 3; e++) { day[i + e] = Math.min(255, col[e] * (e === 2 && shade < .95 ? shade * 1.12 : shade)); lit[i + e] = glow[e] * f; }
    lit[i + 3] = 255;
  }
}
// Hang one on a building that stands. lot.parts and lot.litParts (or lot.lit, in a side zone) fade and light with it.
export function hangHelix(scene, name, fx, left, top, depth, lot, sheet) {
  const fr = scene.textures.get(sheet).get(`${name}|bare:main`), px = framePixels(fr), [w, h] = fx.size, x = left + fx.at[0], y = top + fx.at[1];
  const [cb, tb] = artCanvas(w / D, h / D, D), kb = px.d / D;       // the bare glass at full size, whichever renderer
  tb.imageSmoothingEnabled = false; tb.drawImage(px.img, px.x, px.y, px.w, px.h, 0, 0, px.w / kb, px.h / kb);
  const bare = tb.getImageData(0, 0, w, h).data, map = unroll(fx.drum, w, h);
  const make = (id) => { const [c, ctx] = artCanvas(w / D, h / D, D), key = `helix_${id}_${name}`, tex = addArt(scene.textures, key, c); return { ctx, tex, key, im: ctx.createImageData(w, h) }; };
  const day = make('day'), lit = make('lit');
  const o = { type: 'helix', x: x + w / D / 2, y: y + h / D / 2, step: -1 };
  o.day = scene.add.image(x, y, day.key).setOrigin(0, 0).setDepth(depth + 0.1);
  o.lit = scene.add.image(x, y, lit.key).setOrigin(0, 0).setDepth(9001).setBlendMode(LIT).setAlpha(0);
  lot?.parts?.push(o.day); (lot?.litParts || lot?.lit)?.push?.(o.lit);
  o.turn = (step) => {
    if (step === o.step) return; o.step = step;
    paintHelix(fx.drum, map, bare, day.im.data, lit.im.data, step);
    for (const t of [day, lit]) { t.ctx.putImageData(t.im, 0, 0); refreshArt(t.tex); }
  };
  o.turn(0);
  return o;
}
