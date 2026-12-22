// Seasonal versions of the tiles, props and buildings atlases, made once from the summer art (the art as drawn).
// Pure pixel work on ImageData-like objects ({ data, width, height }): exact palette colours are swapped for seasonal
// ones in named tiles and frames, plus a few deterministic touches (grass poking through snow, leaf litter, blossoms,
// slush at the curbs, snow on roofs, a holiday wreath). No smoothing and no partial alpha: pixels stay crisp, and
// semi-transparent pixels (shadows, glows) are left exactly as they were.
import { PALETTE } from '../art/palette.js';
import { hash2 } from './util.js';

// Three colours beyond the core palette, for autumn lawns only (the palette has no olive or dry-grass tones).
export const SEASON_EXTRA = { olive: '#7f9b48', olive_d: '#5c7a3c', straw: '#c3aa5c' };

const INT = {};
for (const [n, h] of Object.entries({ ...PALETTE, ...SEASON_EXTRA })) INT[n] = parseInt(h.slice(1), 16);
const NAME = new Map(Object.entries(PALETTE).map(([n, h]) => [parseInt(h.slice(1), 16), n]));
const rnd = (x, y, salt = 0) => hash2(x * 7 + salt * 1013, y * 13 + salt * 7919) / 4294967296;

// step: how many real pixels one x or y is. Old 1x art sits enlarged in a 2x atlas, so its rules keep their numbers and
// read and write 2x2 blocks (step 2); art drawn at 2x is worked on pixel by pixel (step 1).
class Px {
  constructor(img, step = 1) { this.d = img.data; this.W = img.width; this.step = step; this.w = Math.floor(img.width / step); this.h = Math.floor(img.height / step); }
  at(x, y) { return (y * this.step * this.W + x * this.step) * 4; }
  get(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
    const i = this.at(x, y), d = this.d;
    if (d[i + 3] !== 255) return null;
    return NAME.get((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]) || null;
  }
  opaque(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h && this.d[this.at(x, y) + 3] > 0; }
  set(x, y, c) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const v = INT[c]; if (v == null) return;
    const d = this.d;
    for (let b = 0; b < this.step; b++) for (let a = 0; a < this.step; a++) {
      const i = this.at(x, y) + (b * this.W + a) * 4;
      d[i] = (v >> 16) & 255; d[i + 1] = (v >> 8) & 255; d[i + 2] = v & 255; d[i + 3] = 255;
    }
  }
  clear(x, y) { for (let b = 0; b < this.step; b++) for (let a = 0; a < this.step; a++) this.d[this.at(x, y) + (b * this.W + a) * 4 + 3] = 0; }
  // copy one rectangle over another of the same size, transparent pixels too
  copy(from, to) {
    const n = to.w * this.step * 4;
    for (let y = 0; y < to.h * this.step; y++) {
      const a = this.at(from.x, from.y) + y * this.W * 4, b = this.at(to.x, to.y) + y * this.W * 4;
      this.d.copyWithin(b, a, a + n);
    }
  }
}

// table: name -> colour name, or (x, y, name) => colour name | null (keep) | 'none' (make transparent).
// x, y given to functions are relative to the rect, so a tile looks the same wherever it sits in the atlas.
function remap(px, r, table) {
  const out = [];
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
    const n = px.get(r.x + x, r.y + y); if (!n) continue;
    let t = table[n]; if (typeof t === 'function') t = t(x, y, n);
    if (t) out.push([x, y, t]);
  }
  // write after reading, so one rule never sees another's output
  for (const [x, y, t] of out) t === 'none' ? px.clear(r.x + x, r.y + y) : px.set(r.x + x, r.y + y, t);
}
const each = (r, fn) => { for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) fn(x, y); };

// ------------------------------------------------------------------ tiles
function tileRects(json, cols, names) {
  const out = [];
  for (const name of names) {
    const v = json[name]; if (v == null) continue;
    for (const i of [].concat(v)) out.push({ name, i, x: (i % cols) * 16, y: Math.floor(i / cols) * 16, w: 16, h: 16 });
  }
  return out;
}
const GRASS = ['grass', 'grass_flowers', 'grass_lush'];
const PAVED = ['sidewalk', 'sidewalk_edge_n', 'sidewalk_edge_s', 'sidewalk_edge_e', 'sidewalk_edge_w', 'sidewalk_corner_ne',
  'sidewalk_corner_nw', 'sidewalk_corner_se', 'sidewalk_corner_sw', 'plaza', 'plaza_trim'];
// tile families added with the street layout: curb ramps and tree pits are paving, pond edges are water
const family = (json, prefix) => Object.keys(json).filter((n) => n.startsWith(prefix));
const LEAVES = ['y1', 'r3', 'y0', 'r2', 'w3', 'y2'];
const FLOWERS = [['k1', 'white'], ['white', 'y2'], ['y3', 'y2'], ['k1', 'y3'], ['u4', 'white']];

// a green pixel poking out of snow casts a 1 px cool shadow below it
function snowShadows(px, r) {
  const marks = [];
  each(r, (x, y) => { const n = px.get(r.x + x, r.y + y); if (n && n[0] === 'g' && y < 15 && px.get(r.x + x, r.y + y + 1) === 's5') marks.push([x, y + 1]); });
  for (const [x, y] of marks) px.set(r.x + x, r.y + y, 's4');
}
function litter(px, r, base, p, salt) {
  each(r, (x, y) => {
    if (px.get(r.x + x, r.y + y) !== base || rnd(x + r.i * 16, y, salt) >= p) return;
    const c = LEAVES[hash2(x + r.i * 31, y + salt) % LEAVES.length];
    px.set(r.x + x, r.y + y, c);
    if (x < 15 && rnd(x, y, salt + 1) < 0.5 && px.get(r.x + x + 1, r.y + y) === base) px.set(r.x + x + 1, r.y + y, c);
  });
}
function flower(px, r, x, y, base, petal, centre) {
  const pts = [[1, 0], [0, 1], [2, 1], [1, 2], [1, 1]];
  if (!pts.every(([dx, dy]) => px.get(r.x + x + dx, r.y + y + dy) === base)) return false;
  for (const [dx, dy] of pts.slice(0, 4)) px.set(r.x + x + dx, r.y + y + dy, petal);
  px.set(r.x + x + 1, r.y + y + 1, centre);
  return true;
}

function tilesWinter(px, json, cols) {
  const snow = (salt) => (x, y) => rnd(x, y, salt) < 0.05 ? 'white' : 's5';
  for (const r of tileRects(json, cols, GRASS)) {
    // the lawn is under snow; the drawn tufts are the grass still showing through
    remap(px, r, { g3: snow(r.i), g4: 'g3', g2: 'g1', k1: 's5', y3: 's5', u4: 's5', y2: 's4', white: 's5' });
    snowShadows(px, r);
  }
  for (const r of tileRects(json, cols, ['grass_dark'])) { remap(px, r, { g2: (x, y) => rnd(x, y, r.i + 40) < 0.16 ? 's4' : 's5', g3: 'g2', g1: 'g1' }); snowShadows(px, r); }
  for (const r of tileRects(json, cols, ['fence_h', 'fence_v'])) remap(px, r, { g3: snow(r.i), g2: 's4', g4: 's5', g1: 's4' });
  for (const r of tileRects(json, cols, ['hedge'])) remap(px, r, { g4: 'white', g3: 's5' });
  for (const r of tileRects(json, cols, ['path'])) remap(px, r, { c2: 's4', c1: 's3', c3: 's5', c4: 'white' });
  for (const r of tileRects(json, cols, family(json, 'water'))) remap(px, r, { u2: 'u4', u1: 'u3', u3: 's5', u4: 'white' }); // frozen pond
  // sidewalks are cleared: a few flecks of snow, a weed buried, slush banked along each curb
  for (const r of tileRects(json, cols, [...PAVED, 'sidewalk_pit', ...family(json, 'sidewalk_ramp')])) {
    remap(px, r, { c3: (x, y) => rnd(x, y, r.i + 9) < 0.02 ? 's5' : null, g2: 'c2', g3: 'c3' });
    const sides = (r.name.match(/_(?:edge|corner)_([nsew]+)$/) || [])[1] || '';
    const band = { n: [[0, 16], [4, 6]], s: [[0, 16], [10, 12]], w: [[4, 6], [0, 16]], e: [[10, 12], [0, 16]] };
    const lit = { n: [[0, 16], [1, 2]], s: [[0, 16], [12, 13]], w: [[1, 2], [0, 16]] };
    for (const s of sides) {
      const [[x0, x1], [y0, y1]] = band[s];
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const k = rnd(x, y, r.i * 3 + s.charCodeAt(0));
        const near = s === 'n' ? y === 4 : s === 's' ? y === 11 : s === 'w' ? x === 4 : x === 11;
        if (k < (near ? 0.75 : 0.35) && /^c/.test(px.get(r.x + x, r.y + y) || '')) px.set(r.x + x, r.y + y, k < 0.25 ? 'white' : 's5');
      }
      if (lit[s]) { const [[a0, a1], [b0, b1]] = lit[s]; for (let y = b0; y < b1; y++) for (let x = a0; x < a1; x++) if (px.get(r.x + x, r.y + y) === 's5') px.set(r.x + x, r.y + y, 'white'); }
    }
  }
  // grey slush in the gutters
  for (const r of tileRects(json, cols, ['road_curb_n', 'road_curb_s', 'road_curb_e', 'road_curb_w'])) {
    const s = r.name.slice(-1);
    const near = { n: (x, y) => y >= 3 && y <= 4, s: (x, y) => y >= 12 && y <= 13, w: (x, y) => x >= 3 && x <= 4, e: (x, y) => x >= 11 && x <= 12 }[s];
    const edge = { n: (x, y) => y === 3, s: (x, y) => y === 13, w: (x, y) => x === 3, e: (x, y) => x === 12 }[s];
    remap(px, r, { s1: (x, y) => near(x, y) && rnd(x, y, r.i + 5) < (edge(x, y) ? 0.6 : 0.3) ? (rnd(x, y, 3) < 0.4 ? 's4' : 's3') : null });
  }
}
function tilesFall(px, json, cols) {
  for (const r of tileRects(json, cols, [...GRASS, 'fence_h', 'fence_v'])) { litter(px, r, 'g3', 0.035, 11); remap(px, r, { g3: 'olive', g2: 'olive_d', g4: 'straw' }); }
  for (const r of tileRects(json, cols, ['grass_dark'])) { litter(px, r, 'g2', 0.05, 12); remap(px, r, { g2: 'olive_d', g3: 'olive' }); }
  for (const r of tileRects(json, cols, ['hedge'])) remap(px, r, { g4: 'straw' });
  for (const r of tileRects(json, cols, [...PAVED, 'sidewalk_pit', ...family(json, 'sidewalk_ramp')])) litter(px, r, 'c3', 0.012, 13);
  for (const r of tileRects(json, cols, ['path'])) litter(px, r, 'c2', 0.03, 14);
}
function tilesSpring(px, json, cols) {
  for (const r of tileRects(json, cols, [...GRASS, 'fence_h', 'fence_v'])) {
    const n = r.name === 'grass_flowers' ? 2 : r.name === 'grass' ? (rnd(r.i, 0, 77) < 0.75 ? 1 : 0) : 0;
    for (let k = 0, tries = 0; k < n && tries < 12; tries++) {
      const [petal, centre] = FLOWERS[hash2(r.i, tries) % FLOWERS.length];
      if (flower(px, r, 1 + hash2(r.i * 3, tries) % 12, 1 + hash2(tries, r.i * 5) % 12, 'g3', petal, centre)) k++;
    }
    remap(px, r, { g3: (x, y) => rnd(x, y, r.i + 21) < 0.012 ? (rnd(x, y, 2) < 0.5 ? 'white' : 'k1') : null });
  }
  for (const r of tileRects(json, cols, ['grass_dark'])) remap(px, r, { g2: (x, y) => rnd(x, y, r.i + 22) < 0.01 ? 'white' : null });
  for (const r of tileRects(json, cols, ['hedge'])) remap(px, r, { g4: (x, y) => rnd(x, y, 23) < 0.3 ? 'white' : null });
}

// ------------------------------------------------------------------ props
// frames: name -> {x, y, w, h} (atlas pixels)
function treeWinter(px, r) {
  // bare crown: the canopy becomes a lacy tangle of twigs with snow on the top surfaces
  remap(px, r, {
    g4: 'white',
    g3: (x, y) => rnd(x, y, 31) < 0.35 ? 'none' : rnd(x, y, 32) < 0.45 ? 's5' : 'c1',
    g2: (x, y) => rnd(x, y, 33) < 0.4 ? 'none' : rnd(x, y, 34) < 0.5 ? 'c0' : 'w1',
    g1: (x, y) => rnd(x, y, 35) < 0.3 ? 'none' : 'w1',
    g0: 'w0',
  });
}
function treeFall(px, r) {
  const red = (x, y) => rnd(x >> 1, y >> 1, 41) < 0.36;
  remap(px, r, {
    g4: (x, y) => red(x, y) ? 'r3' : 'y2', g3: (x, y) => red(x, y) ? 'r3' : 'y1',
    g2: (x, y) => red(x, y) ? 'r2' : 'y0', g1: (x, y) => red(x, y) ? 'r1' : 'w2', g0: 'r0',
  });
}
function treeSpring(px, r, p = 0.45) {
  // blossom in clumps of 2x2, pale on the lit side, deeper pink in the shade
  const bloom = (x, y) => rnd(x >> 1, y >> 1, 51) < p;
  remap(px, r, { g4: (x, y) => bloom(x, y) ? 'white' : null, g3: (x, y) => bloom(x, y) ? 'k1' : null, g2: (x, y) => bloom(x, y) ? (rnd(x, y, 52) < 0.6 ? 'k1' : 'k0') : null, g1: (x, y) => bloom(x, y) && rnd(x, y, 53) < 0.5 ? 'k0' : null });
}
function wreath(px, r) {
  // a small wreath with a red bow, hung on the lamp post (post at x 11-12)
  const cx = 11.5, cy = 27.5, pts = [];
  for (let y = 23; y <= 32; y++) for (let x = 7; x <= 16; x++) {
    const d = Math.hypot(x - cx, y - cy);
    if (d >= 1.6 && d <= 3.3) pts.push([x, y, (x < cx && y < cy + 1) ? 'g2' : 'g1']);
  }
  const ring = new Set(pts.map(([x, y]) => x + ',' + y));
  for (const [x, y] of pts) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const k = (x + dx) + ',' + (y + dy);
    if (!ring.has(k) && !px.opaque(r.x + x + dx, r.y + y + dy)) { ring.add(k); px.set(r.x + x + dx, r.y + y + dy, 'ink2'); }
  }
  for (const [x, y, c] of pts) px.set(r.x + x, r.y + y, c);
  for (const [x, y, c] of [[9, 25, 'r3'], [14, 28, 'r3'], [10, 30, 'r2'], [11, 30, 'r3'], [12, 30, 'r3'], [13, 30, 'r2'], [11, 31, 'r2'], [12, 31, 'r1']]) px.set(r.x + x, r.y + y, c);
}

function propsSeason(px, frames, season, holiday) {
  const f = (n) => frames[n];
  const ICE = { u2: 'u4', u1: 'u3', u3: 's5', u4: 'white', u0: 'u2' };
  if (season === 'winter') {
    for (const n of ['tree_round', 'tree_round_b']) if (f(n)) treeWinter(px, f(n));
    if (f('tree_seat')) treeWinter(px, f('tree_seat'));
    for (const n of ['tree_pine', 'tree_pine_b']) if (f(n)) remap(px, f(n), { g4: 'white', g3: (x, y) => rnd(x, y, 61) < 0.6 ? 's5' : 'g2', g2: 'g1', g1: 'g0' });
    if (f('bush')) remap(px, f('bush'), { g4: 'white', g3: 's5', g2: 'g1', g1: 'g0', k1: 's5', k0: 's4' });
    if (f('flower_bed')) remap(px, f('flower_bed'), { g1: 's4', g2: 's4', g3: 's5', g4: 'white', r2: 's5', r3: 's5', y2: 's5', y3: 'white', k0: 's5', k1: 'white', p1: 's4' });
    for (const n of ['fountain_0', 'fountain_1', 'fountain_2', 'fountain_lg_0', 'fountain_lg_1', 'fountain_lg_2']) if (f(n)) remap(px, f(n), ICE);
    if (f('planter')) remap(px, f('planter'), { g4: 'white', g3: 's5', g2: 'g1', k1: 's5', k0: 's4', y2: 's5' });
    if (holiday) for (const n of ['lamp', 'lamp_lit', 'lamp_iron', 'lamp_iron_lit']) if (f(n)) wreath(px, f(n));
  } else if (season === 'fall') {
    for (const n of ['tree_round', 'tree_round_b']) if (f(n)) treeFall(px, f(n));
    if (f('tree_seat')) treeFall(px, f('tree_seat'));
    if (f('bush')) remap(px, f('bush'), { g4: 'r3', g3: 'r2', g2: 'r1', g1: 'r0', g0: 'r0' });
  } else if (season === 'spring') {
    for (const n of ['tree_round', 'tree_round_b']) if (f(n)) treeSpring(px, f(n));
    if (f('tree_seat')) treeSpring(px, f('tree_seat'));
    if (f('bush')) treeSpring(px, f('bush'), 0.3);
  }
}

// ------------------------------------------------------------------ buildings (winter: snow on the roofs)
const SLATE_SNOW = { s0: 's4', s1: 's5', s2: 'white', s3: 'white', s4: 'white', s5: 'white' };
// roof geometry per style, from tools/art/buildings.py
const FLAT = { bank: [2, 0, 124, 26], clinic: [0, 0, 112, 22], insurer: [0, 0, 112, 22], lawfirm: [0, 0, 96, 16], apartments: [0, 0, 112, 20] };
// The per-business buildings (tools/art/bld_*.py) have varied roofs, so snow settles wherever a surface faces up:
// under every top edge of the silhouette (roofs, ledges, cornices, dormers), the outline row kept.
function snowCaps(px, fr) {
  for (let x = 0; x < fr.w; x++) for (let y = 0; y < fr.h - 6; y++) {
    const X = fr.x + x, Y = fr.y + y;
    if (!px.opaque(X, Y) || (y > 0 && px.opaque(X, Y - 1))) continue;
    if (px.opaque(X, Y + 1)) px.set(X, Y + 1, 'white');
    if (px.opaque(X, Y + 2)) px.set(X, Y + 2, 's5');
  }
}
function buildingsWinter(px, frames) {
  for (const [name, fr] of Object.entries(frames)) {
    if (name.startsWith('co_') && !fr.overlay_for && !name.endsWith('_lit')) { snowCaps(px, fr); continue; }
    const m = name.match(/^([a-z]+)_([ab])$/); if (!m) continue;
    const style = m[1], v = m[2];
    if (FLAT[style]) {
      const [x, y, w, h] = FLAT[style];
      remap(px, { x: fr.x + x + 3, y: fr.y + y + 3, w: w - 6, h: h - 7 }, SLATE_SNOW);
      // snow along the parapet copings
      for (const yy of [y, y + h - 4]) remap(px, { x: fr.x + x, y: fr.y + yy, w, h: 1 }, Object.fromEntries(Object.keys(PALETTE).filter(k => !/^ink/.test(k)).map(k => [k, 'white'])));
    } else if (style === 'hq') {
      remap(px, { x: fr.x, y: fr.y, w: fr.w, h: 28 }, { s2: 's5', s3: 'white' });
      remap(px, { x: fr.x, y: fr.y + 28, w: fr.w, h: 1 }, { s4: 'white' });
    } else if (style === 'cafe') {
      const roof = v === 'a' ? ['u0', 'u1', 'u2', 'u3'] : ['r0', 'r1', 'r2', 'r3'];
      const t = { [roof[0]]: 's4', [roof[1]]: 's5', [roof[2]]: 'white', [roof[3]]: 'white' };
      const keep = (x, y) => (x >= 30 && x < 54 && y >= 15 && y < 30) || (x >= 71 && x < 83 && y < 14);
      remap(px, { x: fr.x, y: fr.y + 2, w: fr.w, h: 36 }, Object.fromEntries(Object.entries(t).map(([k, c]) => [k, (x, y) => keep(x, y + 2) ? null : c])));
      remap(px, { x: fr.x + 71, y: fr.y, w: 12, h: 2 }, { s2: 'white', s4: 'white' }); // snow cap on the chimney
    }
  }
}

// Build one season's copy of an atlas. kind: tiles | props | buildings. img is modified in place.
// meta: tiles -> { json, cols }; props/buildings -> { frames }.
export function seasonAtlas(kind, img, season, meta, opts = {}) {
  const D = meta.density || 1;
  if (kind !== 'tiles') {
    // Frames that come with their own drawing for the season ('tree_round@winter', the same size) are simply swapped
    // in. What is left is old 1x art, repainted by the rules below, and 2x art with none, which keeps its summer look
    // (2x buildings still get snow on every upward edge in winter).
    const fine = new Px(img, 1), old = {}, up = (f) => ({ x: f.x * D, y: f.y * D, w: f.w * D, h: f.h * D });
    const pick = (n) => (opts.holiday && meta.frames[`${n}@${season}_holiday`]) || meta.frames[`${n}@${season}`];
    for (const [name, f] of Object.entries(meta.frames)) {
      if (name.includes('@') || name === '__BASE') continue;
      const s = pick(name);
      if (s && s.w === f.w && s.h === f.h) { if (f.w) fine.copy(up(s), up(f)); }
      else if (f.px > 1) { if (kind === 'buildings' && season === 'winter' && name.startsWith('co_') && !name.endsWith('_lit')) snowCaps(fine, up(f)); }
      else old[name] = f;
    }
    const px = new Px(img, D);
    if (kind === 'props') propsSeason(px, old, season, !!opts.holiday);
    else if (season === 'winter') buildingsWinter(px, old);
    return img;
  }
  const px = new Px(img);
  {
    if (season === 'winter') tilesWinter(px, meta.json, meta.cols);
    else if (season === 'fall') tilesFall(px, meta.json, meta.cols);
    else if (season === 'spring') tilesSpring(px, meta.json, meta.cols);
  }
  return img;
}
// Which atlases a season changes (the rest keep the summer art).
export const CHANGES = { tiles: ['spring', 'fall', 'winter'], props: ['spring', 'fall', 'winter'], buildings: ['winter'] };
