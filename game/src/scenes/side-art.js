// A small drawing kit for the side areas' landmarks, at twice the tiles' density (32 art px per tile, shown at half
// scale): polygons filled with a texture, tapering cylinders, lettering, and an outline in the thing's own darker
// colour. The light comes from the upper left everywhere, so right-hand faces and undersides are the dark ones.
import { makeCanvas, hash2, shade } from '../world/util.js';
import { addArt } from '../world/density.js';
import { currentSeason } from '../world/seasons.js';
import { drawText } from '../world/pixelfont.js';
import { world } from '../world/state.js';
import { notes } from '../world/notes.js';
import { behindPeople } from '../world/nightglow.js';

export const NIGHT_DEPTH = 9000;
const H3 = (x, y) => hash2(x + 31, y + 17);
export const SNOWC = '#f1f5fb';

export class Art {
  constructor(w, h) { [this.c, this.ctx] = makeCanvas(w, h); this.w = w; this.h = h; this.winter = currentSeason() === 'winter'; this.season = currentSeason(); }
  px(col, x, y, w = 1, h = 1) { this.ctx.fillStyle = col; this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); return this; }
  // a filled polygon; fill is a colour or (x, y) => colour (equal neighbours are drawn as one run)
  poly(pts, fill) {
    const ys = pts.map(p => p[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
    for (let y = y0; y < y1; y++) {
      const xs = []; const yc = y + 0.5;
      for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; if ((ay <= yc) !== (by <= yc)) xs.push(ax + (yc - ay) * (bx - ax) / (by - ay)); }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) this.span(Math.round(xs[k]), Math.round(xs[k + 1]), y, fill);
    }
    return this;
  }
  span(xa, xb, y, fill) {
    if (typeof fill === 'string') { if (xb > xa) this.px(fill, xa, y, xb - xa, 1); return; }
    let run = xa, col = xb > xa ? fill(xa, y) : null;
    for (let x = xa + 1; x <= xb; x++) { const c = x < xb ? fill(x, y) : null; if (c !== col) { if (col) this.px(col, run, y, x - run, 1); run = x; col = c; } }
  }
  rect(x, y, w, h, fill) { for (let yy = 0; yy < h; yy++) this.span(x, x + w, y + yy, fill); return this; }
  line(col, x0, y0, x1, y1, t = 1) { const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) this.px(col, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, t, t); return this; }
  // a sagging line (rope, wire)
  sag(col, x0, y0, x1, y1, d, t = 1) { const n = Math.max(8, Math.abs(x1 - x0)); for (let i = 0; i <= n; i++) { const k = i / n; this.px(col, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + d * 4 * k * (1 - k), t, t); } return this; }
  oval(cx, cy, rx, ry, fill) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) { const k = 1 - ((y + 0.5 - cy) / ry) ** 2; if (k <= 0) continue; const w = rx * Math.sqrt(k); this.span(Math.round(cx - w), Math.round(cx + w), y, fill); } return this; }
  // a round tower: radius r0 at the top y0, r1 at the bottom y1; col(k 0..1 down) gives its colour, shaded round the curve
  drum(cx, y0, y1, r0, r1, col, { curve = 0.25 } = {}) {
    for (let y = y0; y < y1 + Math.round(r1 * curve); y++) {
      const k = Math.min(1, (y - y0) / (y1 - y0)), r = r0 + (r1 - r0) * k;
      this.span(Math.round(cx - r), Math.round(cx + r), y, (x) => { const u = (x + 0.5 - cx) / r; if (y > y1 + r * curve * Math.sqrt(Math.max(0, 1 - u * u)) - 0.5) return null; const s = u < -0.82 ? 0.02 : u < -0.45 ? 0.16 : u < 0.05 ? 0.05 : u < 0.4 ? -0.08 : u < 0.75 ? -0.22 : -0.36; return shade(col(k, y - Math.round(r * curve * (1 - Math.sqrt(Math.max(0, 1 - u * u)))), u), s); });
    }
    return this;
  }
  text(s, x, y, col, scale = 1) { drawText(this.ctx, s, Math.round(x), Math.round(y), col, scale); return this; }
  // an outline in each edge pixel's own colour, much darker; inside = also line the drawing's own edge
  outline(k = 0.34) {
    const g = this.ctx.getImageData(0, 0, this.w, this.h), d = g.data, src = new Uint8ClampedArray(d), W = this.w;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4; if (src[o + 3] > 200) continue;
      let hit = -1; for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= this.h) continue; const q = (ny * W + nx) * 4; if (src[q + 3] > 200) { hit = q; break; } }
      if (hit >= 0) { d[o] = src[hit] * k + 6; d[o + 1] = src[hit + 1] * k + 6; d[o + 2] = src[hit + 2] * k + 12; d[o + 3] = 255; }
    }
    this.ctx.putImageData(g, 0, 0); return this;
  }
}
// ------------------------------------------------------------------ fills: (x, y) => colour
export const boards = (cols, step = 7, k = 0) => (x, y) => { const r = Math.floor(y / step), f = y - r * step; const c = cols[H3(r, k + Math.floor((x + r * 37) / 58)) % cols.length]; return f === step - 1 ? shade(c, -0.28) : f === 0 ? shade(c, 0.12) : H3(x >> 2, y) % 37 === 0 ? shade(c, -0.07) : c; };
export const vboards = (cols, step = 8) => (x, y) => { const r = Math.floor(x / step), f = x - r * step; const c = cols[H3(r, 3) % cols.length]; return f === step - 1 ? shade(c, -0.32) : f === 0 ? shade(c, 0.13) : H3(x, y >> 2) % 41 === 0 ? shade(c, -0.12) : c; };
export const bricks = (cols, mortar, w = 10, h = 5) => (x, y) => { const r = Math.floor(y / h), xx = x + (r % 2) * (w >> 1), k = Math.floor(xx / w); if (y - r * h === h - 1 || xx - k * w === w - 1) return mortar; const c = cols[H3(k, r) % cols.length]; return y - r * h === 0 ? shade(c, 0.1) : c; };
export const tiles = (cols, w = 9, h = 7, snow = 0) => (x, y) => { const r = Math.floor(y / h), f = y - r * h, xx = x + (r % 2) * (w >> 1), k = Math.floor(xx / w), g = xx - k * w; if (snow && ((H3(k >> 1, r) % 100) / 100 < snow || f < 3)) return f === h - 1 ? '#c9d5e6' : SNOWC; const c = cols[H3(k, r) % cols.length]; return f === h - 1 ? shade(c, -0.36) : g === w - 1 ? shade(c, -0.24) : f === 0 ? shade(c, 0.17) : g === 0 ? shade(c, 0.08) : c; };
export const dark = (fill, k) => (x, y) => shade(typeof fill === 'string' ? fill : fill(x, y), -k);
export const stone = (cols, w = 14, h = 8) => bricks(cols, shade(cols[0], -0.32), w, h);

// A sash window; its glass rectangle is pushed to `glass` so night can light it.
export function win(a, x, y, w, h, { frame = '#f0ead9', glass, bars = [1, 1], sill = true, pane = '#2c3650', box } = {}) {
  a.px(shade(frame, -0.55), x - 3, y - 3, w + 6, h + 6); a.px(frame, x - 2, y - 2, w + 4, h + 4); a.px(shade(frame, -0.2), x + w, y - 2, 2, h + 4);
  a.rect(x, y, w, h, (xx, yy) => { const d = (xx - x) + (yy - y); return d > 5 && d < 9 ? shade(pane, 0.32) : d > 11 && d < 13 ? shade(pane, 0.22) : yy - y < 3 ? shade(pane, -0.3) : shade(pane, (yy - y) / h * 0.14); });
  for (let i = 1; i <= bars[0]; i++) a.px(frame, x + Math.round(i * w / (bars[0] + 1)) - 1, y, 2, h);
  for (let i = 1; i <= bars[1]; i++) a.px(frame, x, y + Math.round(i * h / (bars[1] + 1)) - 1, w, 2);
  if (sill) { a.px(shade(frame, 0.05), x - 4, y + h + 2, w + 8, 3); a.px(shade(frame, -0.45), x - 4, y + h + 5, w + 8, 1); if (a.winter) a.px(SNOWC, x - 4, y + h + 1, w + 8, 2); }
  if (box) { a.px('#6e4a30', x - 3, y + h + 3, w + 6, 6); a.px('#8f6240', x - 3, y + h + 3, w + 6, 2); for (let i = 0; i < w + 4; i += 3) { const c = a.winter ? '#4d6b4a' : [box, '#4f8546', '#6aa356'][H3(i, x) % 3]; a.px(c, x - 2 + i, y + h - 1 - H3(i, y) % 3, 3, 4); } }
  glass?.push([x, y, w, h]);
}

// ------------------------------------------------------------------ textures and images
// One canvas per key and season, drawn once.
export function tex(z, name, w, h, draw) {
  const key = `hd_${name}_${currentSeason() === 'winter' ? 'w' : 's'}`;
  if (!z.textures.exists(key)) { const a = new Art(w, h); draw(a); META[key] = a.meta || {}; addArt(z.textures, key, a.c, 2); }
  return key;
}
const META = notes('side');
export const metaOf = (key) => META[key] || {};
// Adds a texture at half scale with its bottom centre (or origin) at x, y.
export function put(z, key, x, y, { depth = y, ox = 0.5, oy = 1, flip = false } = {}) { return z.add.image(x, y, key).setOrigin(ox, oy).setDepth(depth).setFlipX(flip); }
// A cast shadow on the ground: a soft-edged slab falling to the lower right of a w px wide base at (x, y), len px long.
export function shadow(z, x, y, w, len, a = 0.24) {
  const P = [[-w / 2 + 2, -3], [w / 2, -len * 0.55], [w / 2 + len, -len * 0.2], [w / 2 + len * 0.8, 4], [-w / 2 + 8, 5]], key = `hd_sh_${Math.round(w)}_${len}`, up = Math.ceil(len * 0.55) + 2;
  if (!z.textures.exists(key)) { const [c, g] = makeCanvas(Math.ceil(w + len) * 2 + 4, (up + 7) * 2); g.fillStyle = '#10131f'; g.beginPath(); P.forEach(([px, py], i) => g[i ? 'lineTo' : 'moveTo']((px + w / 2) * 2, (py + up) * 2)); g.fill(); addArt(z.textures, key, c, 2); }
  return z.add.image(x - w / 2, y - up, key).setOrigin(0, 0).setDepth(-5).setAlpha(a);
}
// The soft dark oval under a small thing (one picture for all of them), w x h px round (x, y).
export function blob(z, x, y, w, h = 6, a = 0.2, depth = -5) {
  if (!z.textures.exists('hd_shade')) { const [c, g] = makeCanvas(96, 24); g.fillStyle = '#0d1424'; g.beginPath(); g.ellipse(48, 12, 47, 11, 0, 0, Math.PI * 2); g.fill(); z.textures.addCanvas('hd_shade', c); }
  return z.add.image(x, y, 'hd_shade').setDisplaySize(w, h).setDepth(depth).setAlpha(a);
}

// ------------------------------------------------------------------ night
// Lit things: each has a full alpha that comes up with the dark. Windows are painted warm over the night shade; lamps
// throw a pool on the ground. nightTick (from the layout's update) keeps them in step with world.darkness.
export function nightLights(z) { return z.nightLights || (z.nightLights = []); }
export function litWindows(z, name, left, top, rects, { col = 0xffd58a, depth = NIGHT_DEPTH + 1, a = 0.92, skip = 0, line = null } = {}) {
  // drawn once onto two pictures (the panes, and the haze round them that is added on top): as live shapes they would be
  // cut into triangles again every frame
  const on = rects.filter((r, i) => !(skip && H3(i * 7, rects.length) % skip === 0)), M = 18;            // the others have gone home
  const x0 = Math.min(...on.map(r => r[0])) - M, y0 = Math.min(...on.map(r => r[1])) - M, w = Math.max(...on.map(r => r[0] + r[2])) + M - x0, h = Math.max(...on.map(r => r[1] + r[3])) + M - y0;
  const panes = `hd_lit_${name}`, haze = `hd_haze_${name}`, css = (c, al) => `rgba(${c >> 16},${(c >> 8) & 255},${c & 255},${al})`;
  if (!z.textures.exists(panes)) {
    const [c, g] = makeCanvas(w, h), [c2, g2] = makeCanvas(w, h);
    for (const [rx, ry, rw, rh] of on) {
      const x = rx - x0, y = ry - y0; g.fillStyle = css(col, 1); g.fillRect(x, y, rw, rh); g.fillStyle = css(0xfff0c4, 1); g.fillRect(x, y, rw, Math.round(rh * 0.45)); g.fillStyle = css(0xb9853e, 0.75); g.fillRect(x + (rw >> 1) - 1, y, 2, rh); g.fillRect(x, y + (rh >> 1) - 1, rw, 2);
      const small = Math.min(rw, rh) < 12; g2.fillStyle = 'rgba(255,184,92,0.09)'; for (const r of small ? [2, 4, 6, 9] : [3, 6, 9, 13, 17]) { g2.beginPath(); g2.roundRect(x - r, y - r, rw + 2 * r, rh + 2 * r, Math.min(r + 2, rh / 2 + r, rw / 2 + r)); g2.fill(); }
    }
    addArt(z.textures, panes, c, 2); addArt(z.textures, haze, c2, 2);
  }
  const at = (key) => z.add.image(left + x0 / 2, top + y0 / 2, key).setOrigin(0, 0).setDepth(depth), g = at(panes), glow = at(haze).setBlendMode('ADD');
  if (line != null) for (const o of [g, glow]) behindPeople(z, o, line); // the wall they are in: whoever stands before it covers them
  nightLights(z).push({ o: g, a }, { o: glow, a: 1 }); return [g, glow];
}
export function pool(z, x, y, sx, sy, { col = 0xffc87a, a = 0.5, depth = NIGHT_DEPTH + 1 } = {}) { const o = z.add.image(x, y, 'fx_glow').setBlendMode('ADD').setDepth(depth).setScale(sx, sy).setTint(col).setAlpha(0); nightLights(z).push({ o, a }); return o; }
// Every glow standing in the area, as light on the ground and on whatever stands in it (world/light.js). The glow itself
// is then only the shine in the air. Lamps from the props list are lit by the scene.
export function glowLights(z) {
  const own = new Set((z.lamps || []).flatMap(l => [l.glow, l.pool]));
  return z.children.list.filter(o => o.texture?.key === 'fx_glow' && !own.has(o) && o.displayWidth > 26).map(o => {
    const c = o.tintTopLeft ?? 0xffffff; return { x: o.x, y: o.y + 2, rx: o.displayWidth * 0.62, ry: o.displayHeight * 0.62, a: 0.8, color: c === 0xffffff ? undefined : [(c >> 16) & 255, (c >> 8) & 255, c & 255] };
  });
}
export function nightTick(z, dt) {
  z.nightT = (z.nightT || 0) - dt; if (z.nightT > 0) return; z.nightT = 0.4;
  const d = world.darkness || 0, k = Math.max(0, Math.min(1, (d - 0.2) / 0.32)); if (z.nightK === k) return; z.nightK = k;
  for (const l of nightLights(z)) if (l.o.active !== false) l.o.setAlpha(l.a * k).setVisible(k > 0.01);
}
