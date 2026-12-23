// The 3D buildings in the running game. Pictures and numbers come from tools/art/vol (one model per building: see
// tools/art/vol/README.md); this file puts them on the street:
//   * a building is drawn as upright strips, each sorted at the line where that strip meets the ground, so you pass in
//     front of a wall that runs back from the street and behind one that comes forward
//   * canopies on posts are a layer of their own, so you can walk under them
//   * the night overlay, the snow and the flags and smoke go on top
//   * the ground shadow is thrown from the model's own boxes and swings and stretches with the time of day
//   * what blocks you is the model's own footprint: walls, railings, planters, steps' side walls, posts
import Phaser from 'phaser';
import { BLD } from './bld3d-meta.js';
import { A } from './assets.js';
import { setDensity, artImage, DENSITY } from './density.js';
import { makeCanvas } from './util.js';
import { spillAt } from './bldlights.js';
import { currentSeason } from './seasons.js';
import { behindPeople } from './nightglow.js';
export { SolidIndex, cornerSlip, wallsAhead, atEntrance, feetBetween } from './solid.js';

const PNG = import.meta.glob('../assets/bld_*.png', { eager: true, query: '?url', import: 'default' });
export const ART = DENSITY;           // art pixels per world unit: the atlases' rectangles are in art pixels
const BX = 0.25, CY = 0.5;            // the art's projection: depth runs right and up (tools/art/vol/core.py)
const texKey = (atlas) => 'bld_' + atlas;

export const SHEETS = Object.entries(PNG).map(([p, url]) => [p.match(/(bld_\w+)\.png$/)[1], url]);
// The sheets of buildings a place needs to start with: [[key, url]]. The rest come after (assets.js, allArt).
const HOME = { city: /_(city|tram)$/, park: /_/ };
export const buildingPics = (place) => SHEETS.filter(([k]) => HOME[place].test(k));
// Register every building's frames, and list it with the other art so frame('buildings', name) finds its numbers.
export function registerBuildings(scene) {
  A.frames.buildings = A.frames.buildings || {}; let n = 0;
  for (const [name, m] of Object.entries(BLD)) {
    const key = texKey(m.atlas); if (!scene.textures.exists(key)) continue;
    const tex = scene.textures.get(key);
    if (!tex.customData.density) setDensity(tex, ART);
    const add = (id, x, y, w, h) => { if (!tex.has(id)) tex.add(id, 0, x / ART, y / ART, w / ART, h / ART); };
    for (const [k, f] of Object.entries(m.frames)) add(`${name}|${k}`, f[0], f[1], f[2], f[3]);
    // the strips of the main picture
    const f = m.frames['day:main'];
    m.strips = m.slices.map(([x0, x1, y], i) => {
      const a = Math.max(f[4], x0 * ART), b = Math.min(f[4] + f[2], x1 * ART);
      if (b <= a) return null;
      const id = `${name}|s${i}`;
      add(id, f[0] + a - f[4], f[1], b - a, f[3]);
      return { id, x: a / ART, y: f[5] / ART, line: y };
    }).filter(Boolean);
    A.frames.buildings[name] = { key, frame: `${name}|day:main`, meta: { ...m, windows_lit: null }, placeholder: false, vol: true }; n++;
  }
  return n;
}
export const isVolume = (f) => !!f?.vol;

// Stand a building on the street. Returns the pieces the scene keeps: parts (fade together), lit, snow, rects.
export function standBuilding(scene, name, left, top, { nightDepth = 9000 } = {}) {
  const m = BLD[name], key = texKey(m.atlas);
  const parts = [], lit = [], snow = [];
  const put = (id, x, y, depth) => scene.add.image(left + x, top + y, key, id).setOrigin(0, 0).setDepth(depth);
  // a hair under the line itself, so someone standing right at the wall is always in front of it
  for (const s of m.strips) parts.push(put(s.id, s.x, s.y, top + s.line - 1));
  const back = Math.max(...m.strips.map(s => top + s.line - 1));
  const sets = { lit, snow };
  for (const [k, f] of Object.entries(m.frames)) {
    const [kind, layer] = k.split(':');
    if (kind === 'day' && layer !== 'main') parts.push(put(`${name}|${k}`, f[4] / ART, f[5] / ART, top + m.layers[layer]));
    if (kind === 'lit' && layer !== 'main') sets.lit.push(behindPeople(scene, put(`${name}|${k}`, f[4] / ART, f[5] / ART, nightDepth + 1).setAlpha(0), top + m.layers[layer] + 0.15));
  }
  // the lit windows and doors, in the same strips: each shines from its own piece of wall, behind whoever stands before it
  const lf = m.frames['lit:main'];
  if (lf) {
    const tex = scene.textures.get(key), n = m.slices.length;
    m.slices.forEach(([x0, x1, y], i) => {
      const a = i ? Math.max(lf[4], x0 * ART) : lf[4], b = i < n - 1 ? Math.min(lf[4] + lf[2], x1 * ART) : lf[4] + lf[2]; if (b <= a) return;
      const id = `${name}|l${i}`; if (!tex.has(id)) tex.add(id, 0, (lf[0] + a - lf[4]) / ART, lf[1] / ART, (b - a) / ART, lf[3] / ART);
      lit.push(behindPeople(scene, put(id, a / ART, lf[5] / ART, nightDepth + 1).setAlpha(0), top + y - 0.85));
    });
  }
  // snow lies on the roofs and ledges: cut into the same strips, so it sorts with the wall under it
  const sf = m.frames['snow:main'];
  if (sf) {
    const tex = scene.textures.get(key);
    m.slices.forEach(([x0, x1, y], i) => {
      const a = Math.max(sf[4], x0 * ART), b = Math.min(sf[4] + sf[2], x1 * ART); if (b <= a) return;
      const id = `${name}|w${i}`; if (!tex.has(id)) tex.add(id, 0, (sf[0] + a - sf[4]) / ART, sf[1] / ART, (b - a) / ART, sf[3] / ART);
      snow.push(put(id, a / ART, sf[5] / ART, top + y - 0.9).setVisible(false));
    });
  }
  for (const [k, f] of Object.entries(m.frames)) if (k.startsWith('snow:') && k !== 'snow:main') snow.push(put(`${name}|${k}`, f[4] / ART, f[5] / ART, top + m.layers[k.slice(5)] + 0.1).setVisible(false));
  // the light it throws on the ground, under its own lit windows
  const pool = spillAt(name, m);
  const spill = pool ? { key: pool.key, name, x: left + pool.x, y: top + pool.y } : null; // painted into the night's lamplight picture (world/light.js)
  const rects = m.solid.map(([x, y, w, h]) => ({ x: left + x, y: top + y, w, h }));
  (scene.fronts = scene.fronts || []).push({ x0: left, x1: left + m.w, y0: top, y1: top + m.h, rects,
    strips: m.strips.map((s, i) => ({ x0: i ? left + s.x : left - 99, x1: m.strips[i + 1] ? left + m.strips[i + 1].x : left + m.w + 99, depth: top + s.line - 1 })),
    lids: Object.entries(m.layers).filter(([, y]) => y != null).map(([, y]) => top + y) });
  return { parts, lit, snow, spill, rects, depth: back, meta: m };
}
export { frontDepth } from './solid.js';

// Is a point (world units from the picture's top left) on the building as drawn, not on the empty corners of its frame?
// Read from a small outline of each building, made once: clicks and "am I behind this?" both ask.
const outlines = new Map();
export function onBuilding(scene, name, x, y) {
  const m = BLD[name]; if (!m) return false;
  let o = outlines.get(name);
  if (!o) {
    const w = Math.ceil(m.w), h = Math.ceil(m.h), img = artImage(scene.textures.get(texKey(m.atlas))), [, ctx] = makeCanvas(w, h);
    for (const [k, f] of Object.entries(m.frames)) if (k.startsWith('day:')) ctx.drawImage(img, f[0], f[1], f[2], f[3], f[4] / ART, f[5] / ART, f[2] / ART, f[3] / ART);
    const d = ctx.getImageData(0, 0, w, h).data, on = new Uint8Array(w * h); for (let i = 0; i < on.length; i++) on[i] = d[i * 4 + 3] > 40 ? 1 : 0;
    outlines.set(name, o = { w, h, on });
  }
  x = Math.floor(x); y = Math.floor(y);
  return x >= 0 && y >= 0 && x < o.w && y < o.h && o.on[y * o.w + x] === 1;
}

// Stand one in a side zone (scenes/Zone.js and its layouts): the building, its walls, shadow, flags and night windows, all
// kept by the scene, which only has to know the record it gets back. Placed by its left edge, or with its door at doorX.
export function standInZone(z, name, { left, doorX, bottom, id }) {
  const m = BLD[name];
  left = Math.round(left ?? doorX - m.door.x); const top = bottom - m.h;
  const b = standBuilding(z, name, left, top);
  for (const r of b.rects) z.addStatic(r.x, r.y, r.w, r.h);
  const o = { left, top, w: m.w, h: m.h, door: { x: left + m.door.x, y: bottom - 1 }, sill: { x: left + m.sill.x, y: top + m.sill.y }, vol: true,
    base: { x: left + m.footprint.x, y: top + m.footprint.y, w: m.footprint.w, h: m.footprint.h }, parts: b.parts, img: b.parts[0], lit: b.lit, snow: b.snow, solid: b.rects };
  const g = z.add.graphics().setDepth(-5), hour = 15; // a fixed afternoon sun: the zones' own shadows don't move either
  g.fillStyle(0x141226, 1); for (const c of m.cast) g.fillPoints(shadowOutline(c, left, top + m.base, sunAt(hour)), true);
  // one flat layer: draw the outlines solid into a texture, then fade the whole
  const x0 = left - 60, y0 = top + m.footprint.y - 70, w = m.w + 170, h = m.h - m.footprint.y + 130, rt = z.add.renderTexture(x0, y0, w, h).setOrigin(0, 0).setDepth(-5).setAlpha(sunAt(hour).k);
  rt.draw(g, -x0, -y0); g.destroy(); o.shade = rt;
  const winter = currentSeason() === 'winter'; for (const s of b.snow) s.setVisible(winter);
  z.solids3d = z.solids3d || []; z.solids3d.push(...b.rects);
  if (b.spill) (z.spills = z.spills || []).push(b.spill);
  z.litParts = z.litParts || []; z.litParts.push(...b.lit);
  z.flourishes = z.flourishes || []; z.flourishes.push(...addFlourishes(z, name, left, top, Math.max(...b.parts.map(p => p.depth)), o));
  z.occ?.add({ id, rect: { x: left, y: top, w: m.w, h: m.h }, front: o.base.y + 4, parts: () => [...o.parts, ...o.snow], covers: (x, y) => onBuilding(z, name, x - left, y - top) });
  return o;
}

// ------------------------------------------------------------------ the sun
// The street looks west: morning sun comes over your shoulder (shadows fall away behind the buildings), midday sun
// stands to the left (short shadows to the right), and the evening sun is low behind the roofs, so long shadows lie
// across the promenades towards you. Faces are drawn for a late-morning sun, which every hour of the day agrees with.
export function sunAt(hour) {
  const t = Math.max(0, Math.min(1, (hour - 7) / 11.5));      // 7:00 .. 18:30
  const az = -0.95 + t * 1.75;                                 // radians: -0.95 behind the building, 0 right, 0.8 towards you
  const len = 0.24 + 0.62 * Math.pow(Math.abs(t - 0.45) / 0.55, 1.6);
  return { dx: Math.cos(az) * len, dy: -Math.sin(az) * len, k: 0.30 - 0.06 * Math.abs(t - 0.45) };
}
const hull = (pts) => {
  pts.sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const half = (src) => { const h = []; for (const p of src) { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  return [...half(pts), ...half([...pts].reverse())];
};
// The outline on the ground (screen px) of one box's shadow. box: [x, depth, w, d, z0, z1] in the frame; base: street line.
export function shadowOutline(box, left, streetY, sun) {
  const [x, y, w, d, z0, z1] = box, pts = [];
  const zt = Math.min(z1, 96);                                  // very tall towers would shade the next block
  for (const z of [z0, zt]) for (const a of [x, x + w]) for (const b of [y, y + d]) {
    const gx = a + sun.dx * z, gy = b + sun.dy * z * 1.4;       // where that corner's shadow falls, model ground units
    pts.push({ x: left + gx + gy * BX, y: streetY - gy * CY });
  }
  return hull(pts);
}
export class GroundShadows {
  constructor(scene, w, h, depth = -5) {
    this.scene = scene; this.items = []; this.hour = null;
    // one flat layer at a single alpha: overlapping shadows don't add up into dark blotches
    this.g = scene.add.graphics().setDepth(depth);
    this.rt = scene.make.renderTexture({ x: 0, y: 0, width: w, height: h }, false).setOrigin(0, 0);
    // shown in squares, and only the squares that hold any shadow, so bare ground costs nothing to draw
    this.cells = []; this.cell = 96;
    for (let y = 0; y < h; y += 96) for (let x = 0; x < w; x += 96) {
      const id = `sh${x}_${y}`, tex = this.rt.texture; if (!tex.has(id)) tex.add(id, 0, x, y, Math.min(96, w - x), Math.min(96, h - y));
      this.cells.push(scene.add.image(x, y, tex, id).setOrigin(0, 0).setDepth(depth).setVisible(false));
    }
    this.cols = Math.ceil(w / 96); this.rows = Math.ceil(h / 96);
    this.g.setVisible(false);
    scene.events.once('shutdown', () => this.rt.destroy());
  }
  add(cast, left, streetY) { this.items.push({ cast, left, streetY }); }
  draw(hour) {
    const sun = sunAt(hour); this.hour = hour;
    const g = this.g; g.clear().setVisible(true); g.fillStyle(0x141226, 1);
    const used = new Uint8Array(this.cells.length), n = (v, max) => Math.max(0, Math.min(max - 1, Math.floor(v / this.cell)));
    for (const it of this.items) for (const b of it.cast) {
      const pts = shadowOutline(b, it.left, it.streetY, sun); g.fillPoints(pts, true);
      const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
      for (let y = n(Math.min(...ys), this.rows); y <= n(Math.max(...ys), this.rows); y++) for (let x = n(Math.min(...xs), this.cols); x <= n(Math.max(...xs), this.cols); x++) used[y * this.cols + x] = 1;
    }
    this.rt.clear(); this.rt.draw(g); g.clear().setVisible(false);
    this.cells.forEach((c, i) => c.setVisible(!!used[i]).setAlpha(sun.k));
  }
  // follows the clock; night has no sun (the lamps have their own pools)
  update(hour, dark) {
    if (this.hour == null || Math.abs(hour - this.hour) > 0.2) this.draw(hour);
    const a = sunAt(hour).k * (1 - Math.min(1, dark / 0.6) * 0.88);
    if (a !== this.alpha) { this.alpha = a; for (const c of this.cells) c.setAlpha(a); }
  }
}

// ------------------------------------------------------------------ flags and smoke
export function addFlourishes(scene, name, left, top, depth, lot) {
  const m = BLD[name], out = [];
  for (const f of m.fx || []) {
    const x = left + f.at[0], y = top + f.at[1];
    if (f.type === 'flag') { const g = scene.add.graphics().setDepth(depth + 0.2); out.push({ type: 'flag', g, x, y, c: f.c, ph: (x * 7 + y) % 6 }); }
    if (f.type === 'smoke') out.push({ type: 'smoke', g: scene.add.graphics().setDepth(9000 - 2).setAlpha(0.75), x, y, ph: (x * 5) % 9 });
    if (f.type === 'blink') { const s = scene.add.image(x, y, 'fx_glow').setBlendMode(Phaser.BlendModes.ADD).setTint(f.tint || 0xff5a4a).setScale(0.16).setDepth(9002); out.push({ type: 'blink', s, ph: (x * 3) % 5 }); }
    if (f.type === 'spin') { const g = scene.add.graphics().setDepth(depth + 0.2); out.push({ type: 'spin', g, x, y, r: f.r || 9, ky: f.ky || 0.9, n: f.n || 4, rate: f.rate || 1, c: f.c }); }
  }
  return out;
}
const FLAG_COLORS = { u1: 0x2c4d86, u2: 0x3f7cba, white: 0xfbf7ef, r2: 0xb2463f, r3: 0xdc6b4e, y2: 0xf5c85a, y1: 0xe89a3c, g2: 0x3f8443, t1: 0x217a78, t2: 0x3fae9c, p1: 0x8c5aa0, ink2: 0x2e2738, c4: 0xf3ecdc, s4: 0xc4c7d3, s2: 0x767c94, u0: 0x1e2a4f };
const hex = (c) => FLAG_COLORS[c] ?? 0xfbf7ef;
export function updateFlourishes(list, time, view, still) {
  for (const f of list) {
    if (f.x != null && (f.x < view.x - 40 || f.x > view.right + 40 || f.y < view.y - 40 || f.y > view.bottom + 60)) { if (f.g) f.g.setVisible(false); continue; }
    if (f.type === 'flag') {
      const t = still ? 0 : time / 170, step = Math.floor(t);
      f.g.setVisible(true);
      if (f.step === step) continue; f.step = step;
      f.g.clear();
      for (let i = 0; i < 22; i++) { // half-pixel columns of cloth
        const w = Math.sin(step * 0.9 - i * 0.42 + f.ph) * Math.min(1, i / 6) * 1.1, x = f.x + i * 0.5, y = Math.round((f.y + w) * 2) / 2;
        const shade = Math.cos(step * 0.9 - i * 0.42 + f.ph) > 0.35 && i > 2;
        f.g.fillStyle(hex(f.c[0]), 1).fillRect(x, y, 0.5, 6.5);
        f.g.fillStyle(hex(f.c[1]), 1).fillRect(x, y + 2.25, 0.5, 2);
        if (shade) f.g.fillStyle(0x1b1726, 0.22).fillRect(x, y, 0.5, 6.5);
      }
    } else if (f.type === 'blink') f.s.setAlpha(still ? 0.6 : (Math.sin(time / 420 + f.ph) > 0.2 ? 0.9 : 0.12));
    else if (f.type === 'spin') {
      const a = still ? 0.4 : time * f.rate / 900; f.g.setVisible(true).clear().lineStyle(1, hex(f.c?.[0] || 's4'), 1);
      for (let i = 0; i < f.n; i++) f.g.lineBetween(f.x, f.y, f.x + Math.cos(a + i * 2 * Math.PI / f.n) * f.r, f.y + Math.sin(a + i * 2 * Math.PI / f.n) * f.r * f.ky);
    } else if (f.type === 'smoke') {
      f.g.setVisible(!still); if (still) continue;
      const step = Math.floor(time / 110); if (f.step === step) continue; f.step = step;
      f.g.clear();
      for (let i = 0; i < 6; i++) { // six puffs in turn: they rise, lean with the wind, swell and thin out
        const t = ((step / 34 + i / 6 + f.ph) % 1), r = 1 + t * 3.4;
        f.g.fillStyle(t < 0.35 ? 0xe6e7ec : 0xc4c7d3, 0.55 * (1 - t)).fillCircle(Math.round((f.x + t * 11 + Math.sin(t * 7 + i) * 1.2) * 2) / 2, Math.round((f.y - t * 24) * 2) / 2, r);
      }
    }
  }
}
