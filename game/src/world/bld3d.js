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

const PNG = import.meta.glob('../assets/bld_*.png', { eager: true, query: '?url', import: 'default' });
export const ART = 2;                 // art pixels per world pixel
const BX = 0.25, CY = 0.5;            // the art's projection: depth runs right and up (tools/art/vol/core.py)
const texKey = (atlas) => 'bld_' + atlas;

export function queueBuildings(scene) {
  for (const [p, url] of Object.entries(PNG)) scene.load.image(p.match(/(bld_\w+)\.png$/)[1], url);
}
// Register every building's frames, and list it with the other art so frame('buildings', name) finds its numbers.
export function registerBuildings(scene) {
  A.frames.buildings = A.frames.buildings || {};
  for (const [name, m] of Object.entries(BLD)) {
    const key = texKey(m.atlas); if (!scene.textures.exists(key)) continue;
    const tex = scene.textures.get(key);
    for (const [k, f] of Object.entries(m.frames)) if (!tex.has(`${name}|${k}`)) tex.add(`${name}|${k}`, 0, f[0], f[1], f[2], f[3]);
    // the strips of the main picture
    const f = m.frames['day:main'];
    m.strips = m.slices.map(([x0, x1, y], i) => {
      const a = Math.max(f[4], x0 * ART), b = Math.min(f[4] + f[2], x1 * ART);
      if (b <= a) return null;
      const id = `${name}|s${i}`;
      if (!tex.has(id)) tex.add(id, 0, f[0] + a - f[4], f[1], b - a, f[3]);
      return { id, x: a / ART, y: f[5] / ART, line: y };
    }).filter(Boolean);
    A.frames.buildings[name] = { key, frame: `${name}|day:main`, meta: { ...m, windows_lit: null }, placeholder: false, vol: true };
  }
}
export const isVolume = (f) => !!f?.vol;

// Stand a building on the street. Returns the pieces the scene keeps: parts (fade together), lit, snow, rects.
export function standBuilding(scene, name, left, top, { nightDepth = 9000 } = {}) {
  const m = BLD[name], key = texKey(m.atlas);
  const parts = [], lit = [], snow = [];
  const put = (id, x, y, depth) => scene.add.image(left + x, top + y, key, id).setOrigin(0, 0).setScale(1 / ART).setDepth(depth);
  // a hair under the line itself, so someone standing right at the wall is always in front of it
  for (const s of m.strips) parts.push(put(s.id, s.x, s.y, top + s.line - 1));
  const back = Math.max(...m.strips.map(s => top + s.line - 1));
  const sets = { lit, snow };
  for (const [k, f] of Object.entries(m.frames)) {
    const [kind, layer] = k.split(':');
    if (kind === 'day' && layer !== 'main') parts.push(put(`${name}|${k}`, f[4] / ART, f[5] / ART, top + m.layers[layer]));
    if (kind === 'lit') sets.lit.push(put(`${name}|${k}`, f[4] / ART, f[5] / ART, nightDepth + 1).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0));
  }
  // snow lies on the roofs and ledges: cut into the same strips, so it sorts with the wall under it
  const sf = m.frames['snow:main'];
  if (sf) {
    const tex = scene.textures.get(key);
    m.slices.forEach(([x0, x1, y], i) => {
      const a = Math.max(sf[4], x0 * ART), b = Math.min(sf[4] + sf[2], x1 * ART); if (b <= a) return;
      const id = `${name}|w${i}`; if (!tex.has(id)) tex.add(id, 0, sf[0] + a - sf[4], sf[1], b - a, sf[3]);
      snow.push(put(id, a / ART, sf[5] / ART, top + y - 0.9).setVisible(false));
    });
  }
  for (const [k, f] of Object.entries(m.frames)) if (k.startsWith('snow:') && k !== 'snow:main') snow.push(put(`${name}|${k}`, f[4] / ART, f[5] / ART, top + m.layers[k.slice(5)] + 0.1).setVisible(false));
  const rects = m.solid.map(([x, y, w, h]) => ({ x: left + x, y: top + y, w, h }));
  return { parts, lit, snow, rects, depth: back, meta: m };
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
    this.rt = scene.add.renderTexture(0, 0, w, h).setOrigin(0, 0).setDepth(depth);
    this.g.setVisible(false);
  }
  add(cast, left, streetY) { this.items.push({ cast, left, streetY }); }
  draw(hour) {
    const sun = sunAt(hour); this.hour = hour;
    const g = this.g; g.clear().setVisible(true); g.fillStyle(0x141226, 1);
    for (const it of this.items) for (const b of it.cast) g.fillPoints(shadowOutline(b, it.left, it.streetY, sun), true);
    this.rt.clear(); this.rt.draw(g); this.rt.setAlpha(sun.k); g.clear().setVisible(false);
  }
  // follows the clock; night has no sun (the lamps have their own pools)
  update(hour, dark) {
    if (this.hour == null || Math.abs(hour - this.hour) > 0.2) this.draw(hour);
    this.rt.setAlpha(sunAt(hour).k * (1 - Math.min(1, dark / 0.6) * 0.75));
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
    if (f.type === 'spin') { const g = scene.add.graphics().setDepth(depth + 0.2); out.push({ type: 'spin', g, x, y, r: f.r || 9, c: f.c }); }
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
      const a = still ? 0.4 : time / 900; f.g.setVisible(true).clear().lineStyle(1, hex(f.c?.[0] || 's4'), 1);
      for (let i = 0; i < 4; i++) f.g.lineBetween(f.x, f.y, f.x + Math.cos(a + i * Math.PI / 2) * f.r, f.y + Math.sin(a + i * Math.PI / 2) * f.r * 0.9);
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

// ------------------------------------------------------------------ walking
// Solid ground kept as rectangles in buckets, for "can feet stand here?" questions.
export class SolidIndex {
  constructor(rects, cell = 32) {
    this.cell = cell; this.map = new Map();
    for (const r of rects) for (let y = Math.floor(r.y / cell); y <= Math.floor((r.y + r.h) / cell); y++) for (let x = Math.floor(r.x / cell); x <= Math.floor((r.x + r.w) / cell); x++) {
      const k = y * 4096 + x; if (!this.map.has(k)) this.map.set(k, []); this.map.get(k).push(r);
    }
  }
  hits(x, y, w, h) {
    const c = this.cell;
    for (let j = Math.floor(y / c); j <= Math.floor((y + h) / c); j++) for (let i = Math.floor(x / c); i <= Math.floor((x + w) / c); i++)
      for (const r of this.map.get(j * 4096 + i) || []) if (x < r.x + r.w && x + w > r.x && y < r.y + r.h && y + h > r.y) return true;
    return false;
  }
}
// Walls run back at a slant, so walking straight up beside one meets its little steps. Rather than stop dead, slide the
// few pixels sideways that clear the way. body: the feet box; vx, vy: where you want to go. Returns a push (px/s) or null.
export function cornerSlip(index, body, vx, vy, reach = 7) {
  const { x, y, width: w, height: h } = body;
  if (Math.abs(vy) > 1 && Math.abs(vx) < Math.abs(vy) * 0.4) {
    const ny = y + Math.sign(vy) * 2;
    if (!index.hits(x, ny, w, h)) return null;
    for (let d = 1; d <= reach; d++) for (const s of [1, -1]) if (!index.hits(x + s * d, ny, w, h) && !index.hits(x + s * d, y, w, h)) return { x: s * 52, y: 0 };
  } else if (Math.abs(vx) > 1 && Math.abs(vy) < Math.abs(vx) * 0.4) {
    const nx = x + Math.sign(vx) * 2;
    if (!index.hits(nx, y, w, h)) return null;
    for (let d = 1; d <= reach; d++) for (const s of [1, -1]) if (!index.hits(nx, y + s * d, w, h) && !index.hits(x, y + s * d, w, h)) return { x: 0, y: s * 52 };
  }
  return null;
}
