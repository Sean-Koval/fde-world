// Harbor Park's art, drawn in code in the city's pixel style (front elevations, a strip of roof seen from above, a
// dark outline): ten company buildings whose look fits the business, their lit-window overlays, a few props (box
// trucks, a wind turbine, pallets) and the harbour's life (boats, gulls, glints on the water).
// Everything goes into one canvas texture, 'park_art', whose frames are registered with the world's atlases
// (assets.js A.frames), so the city scene draws them like any other building or prop. In winter the roofs carry
// snow: applyParkSeason redraws the canvas in place.
import Phaser from 'phaser';
import { A } from './assets.js';
import { makeCanvas } from './util.js';
import { BLD } from './bld3d-meta.js';
import { PARK_BUILDING_META, PARK_PROP_META, harbourBoats } from './parkmap.js';
import { world } from './state.js';

const INK = '#1d1a24';
const GLASS = '#3f6f9e', GLASS_D = '#2c4f78', GLASS_L = '#9fd0ea', LIT = '#ffd77a', LIT_D = '#e8a64a';
const shade = (hex, k) => { // k > 0 lighter, < 0 darker
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = (v) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
  return '#' + [f(r), f(g), f(b)].map(v => v.toString(16).padStart(2, '0')).join('');
};
function outline(ctx, w, h) {
  const img = ctx.getImageData(0, 0, w, h), d = img.data, out = new Uint8ClampedArray(d);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (d[i + 3] > 0) continue;
    const n = (a, b) => a >= 0 && b >= 0 && a < w && b < h && d[(b * w + a) * 4 + 3] > 128;
    if (n(x - 1, y) || n(x + 1, y) || n(x, y - 1) || n(x, y + 1)) { out[i] = 0x1d; out[i + 1] = 0x1a; out[i + 2] = 0x24; out[i + 3] = 255; }
  }
  ctx.putImageData(new ImageData(out, w, h), 0, 0);
}

// The city's palette (game/src/art/palette.js, from tools/art/pix.py): the park draws with the same named colours.
const P = {
  ink: '#1b1726', ink2: '#2e2738', white: '#fbf7ef',
  s0: '#3b3d52', s1: '#555a72', s2: '#767c94', s3: '#9da2b6', s4: '#c4c7d3', s5: '#e6e7ec',
  c0: '#6e5c55', c1: '#9a8578', c2: '#c2ae98', c3: '#ddd0b8', c4: '#f3ecdc',
  g0: '#1f3d33', g1: '#2d5e3e', g2: '#3f8443', g3: '#6aa84f', g4: '#a6cf62',
  w0: '#3a2329', w1: '#5c3830', w2: '#874f3a', w3: '#b37548', w4: '#dba36a',
  r0: '#4f1f2e', r1: '#7f2e38', r2: '#b2463f', r3: '#dc6b4e',
  y0: '#c06a2b', y1: '#e89a3c', y2: '#f5c85a', y3: '#fbe9a6',
  u0: '#1e2a4f', u1: '#2c4d86', u2: '#3f7cba', u3: '#6db1dc', u4: '#b6e1f0',
  t0: '#164a4f', t1: '#217a78', t2: '#3fae9c', t3: '#8fdcc3',
  p0: '#5b3a6e', p1: '#8c5aa0', k0: '#d9779a', k1: '#f2aebe',
};
const C = (c) => P[c] || c;
const sh = (c, k) => shade(C(c), k);
// a deterministic hash in [0, 1), so the texture of brick and gravel is the same on every load
const hash = (x, y, s = 0) => {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) >>> 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

// A kit for drawing one building, lit from the upper left. Colours are palette names (or hex). Windows and lamps
// are remembered in `lit`, so the night overlay lights the same panes. In winter (`snow`) roofs, ledges and canopy
// tops turn white.
function kit(ctx, snow) {
  const R = (x, y, w, h, c) => { if (w <= 0 || h <= 0) return; ctx.fillStyle = C(c); ctx.fillRect(x, y, w, h); };
  const hl = (x, y, w, c) => R(x, y, w, 1, c), vl = (x, y, h, c) => R(x, y, 1, h, c), px = (x, y, c) => R(x, y, 1, 1, c);
  const tint = (x, y, w, h, c, a) => { ctx.globalAlpha = a; R(x, y, w, h, c); ctx.globalAlpha = 1; };
  const lit = [];
  const k = {
    R, hl, vl, px, tint, lit, snow,
    // light on a wall: a lit left edge, a shaded right edge
    mass(x, y, w, h) { tint(x, y, 1, h, 'white', 0.25); tint(x + w - 1, y, 1, h, 'ink', 0.35); tint(x + w - 2, y, 1, h, 'ink', 0.14); },
    // the shadow an eave, ledge or canopy throws on the wall under it
    eave(x, y, w, d = 3) { for (let i = 0; i < d; i++) tint(x, y + i, w, 1, 'ink', 0.34 - i * 0.11); },
    // snow lying along a ledge, sill or canopy top (winter only)
    cap(x, y, w) { if (!snow) return; R(x, y, w, 1, 'white'); R(x + 1, y - 1, w - 2, 1, 'white'); px(x + w - 1, y, 's4'); },
    // a flat roof seen from above: a parapet coping round gravel or membrane
    roof(x, y, w, h, col = 's1') {
      if (snow) {
        R(x, y, w, h, 'white'); hl(x, y + 1, w, 's5');
        for (let i = 0; i < w; i += 3) for (let j = 2; j < h - 2; j += 3) if (hash(x + i, y + j, 3) < 0.25) px(x + i + 1, y + j, 's5');
        hl(x, y + h - 2, w, 's5'); hl(x, y + h - 1, w, 's4'); return;
      }
      const c = C(col);
      R(x, y, w, h, c);
      for (let i = 0; i < w; i++) for (let j = 2; j < h - 2; j++) { const r = hash(x + i, y + j, 7); if (r < 0.14) px(x + i, y + j, shade(c, 0.16)); else if (r > 0.88) px(x + i, y + j, shade(c, -0.16)); }
      hl(x, y, w, shade(c, 0.42)); hl(x, y + 1, w, shade(c, 0.2)); hl(x, y + 2, w, shade(c, -0.22)); // back coping, its shadow
      vl(x, y, h, shade(c, 0.35)); vl(x + w - 1, y, h, shade(c, -0.3));
      hl(x, y + h - 3, w, shade(c, 0.12)); hl(x, y + h - 2, w, shade(c, 0.38)); hl(x, y + h - 1, w, shade(c, -0.3)); // front coping
    },
    // standing-seam metal seen from above
    metalRoof(x, y, w, h, col) {
      const c = snow ? C('white') : C(col);
      R(x, y, w, h, c);
      for (let i = x + 2; i < x + w - 1; i += 4) { vl(i, y + 1, h - 2, snow ? 's5' : shade(c, 0.28)); if (!snow) vl(i + 1, y + 1, h - 2, shade(c, -0.22)); }
      hl(x, y, w, snow ? 'white' : shade(c, 0.4)); hl(x, y + h - 2, w, snow ? 's5' : shade(c, 0.15)); hl(x, y + h - 1, w, snow ? 's4' : shade(c, -0.35));
    },
    // a sloping roof seen from the front, rows of shingles; inset > 0 makes a hip (the top narrower)
    slope(x, y, w, h, col, inset = 0, seed = 0) {
      const c = C(col);
      for (let i = 0; i < h; i++) {
        const sx = x + Math.round(inset * (1 - i / h)), sw = w - 2 * Math.round(inset * (1 - i / h));
        const row = i % 3;
        R(sx, y + i, sw, 1, snow ? (row === 2 ? 's5' : 'white') : (row === 2 ? shade(c, -0.28) : row === 0 ? shade(c, 0.12) : c));
        if (!snow && row === 1) for (let xx = sx + ((Math.floor(i / 3) % 2) ? 2 : 5); xx < sx + sw; xx += 6) px(xx, y + i, shade(c, -0.2));
        if (!snow && hash(i, seed, 5) < 0.5) px(sx + Math.floor(hash(i, seed, 6) * sw), y + i, shade(c, 0.22));
        px(sx, y + i, snow ? 's5' : shade(c, 0.3)); px(sx + sw - 1, y + i, snow ? 's4' : shade(c, -0.3));
      }
      hl(x - 1, y + h, w + 2, snow ? 's4' : shade(c, -0.45));
    },
    // a pitched roof seen from the front (a gable end)
    gable(x, y, w, h, col) {
      const c = C(col);
      for (let i = 0; i < h; i++) {
        const half = Math.round((w / 2) * (i + 1) / h), cx = x + w / 2, row = i % 3;
        R(cx - half, y + i, half * 2, 1, snow ? (row === 2 ? 's5' : 'white') : (row === 2 ? shade(c, -0.28) : row === 0 ? shade(c, 0.12) : c));
        if (!snow && row === 1) for (let xx = cx - half + (i % 2 ? 2 : 4); xx < cx + half; xx += 5) px(xx, y + i, shade(c, -0.2));
        px(cx - half, y + i, snow ? 's5' : shade(c, 0.35)); px(cx + half - 1, y + i, snow ? 's4' : shade(c, -0.35));
      }
    },
    // brick in running bond: 3px courses, odd bricks a shade off, a lit top edge on some
    brick(x, y, w, h, base, mortar, seed = 0) {
      const b = C(base), m = C(mortar);
      R(x, y, w, h, b);
      for (let yy = y, row = 0; yy < y + h; yy += 4, row++) {
        R(x, yy + 3, w, 1, m);
        for (let xx = x - (row % 2 ? 4 : 0); xx < x + w; xx += 8) {
          if (xx > x) vl(xx, yy, Math.min(3, y + h - yy), m);
          const r = hash(xx, yy, seed), bx = Math.max(x, xx + 1), bw = Math.min(xx + 8, x + w) - bx;
          if (r < 0.22) R(bx, yy, bw, Math.min(3, y + h - yy), shade(b, 0.09));
          else if (r > 0.8) R(bx, yy, bw, Math.min(3, y + h - yy), shade(b, -0.1));
          if (r > 0.45 && r < 0.6) hl(bx, yy, Math.max(1, bw - 2), shade(b, 0.2));
        }
      }
    },
    // dressed stone in courses
    stone(x, y, w, h, base, bh = 6, bw = 14, seed = 0) {
      const b = C(base);
      R(x, y, w, h, b);
      for (let yy = y, row = 0; yy < y + h; yy += bh, row++) {
        hl(x, yy, w, shade(b, -0.18)); if (yy + 1 < y + h) hl(x, yy + 1, w, shade(b, 0.22));
        for (let xx = x - (row % 2 ? bw / 2 : 0); xx < x + w; xx += bw) {
          if (xx > x) { vl(xx, yy, Math.min(bh, y + h - yy), shade(b, -0.18)); vl(xx + 1, yy + 1, Math.min(bh - 1, y + h - yy - 1), shade(b, 0.12)); }
          if (hash(xx, yy, seed) < 0.3) hl(Math.max(x, xx + 3), yy + Math.floor(bh / 2), 3, shade(b, -0.08));
        }
      }
    },
    // rough fieldstone: rounded stones of several tones in dark mortar
    fieldstone(x, y, w, h, base, seed = 0) {
      const b = C(base);
      R(x, y, w, h, shade(b, -0.45));
      for (let yy = y, row = 0; yy < y + h; yy += 4, row++) {
        let xx = x - (row % 2) * 3;
        while (xx < x + w) {
          const sw = 4 + Math.floor(hash(xx, yy, seed) * 5), t = hash(xx, yy, seed + 1);
          const col = shade(b, t < 0.3 ? -0.12 : t > 0.75 ? 0.14 : 0);
          const x0 = Math.max(x, xx + 1), x1 = Math.min(x + w, xx + sw), hh = Math.min(3, y + h - yy);
          if (x1 > x0) { R(x0, yy, x1 - x0, hh, col); hl(x0 + 1, yy, Math.max(0, x1 - x0 - 2), shade(col, 0.25)); if (hh === 3) hl(x0 + 1, yy + 2, Math.max(0, x1 - x0 - 1), shade(col, -0.2)); }
          xx += sw;
        }
      }
    },
    // horizontal lap siding
    boards(x, y, w, h, base, line, light) {
      R(x, y, w, h, base);
      for (let yy = y; yy < y + h; yy += 3) { hl(x, yy, w, light || sh(base, 0.18)); if (yy + 2 < y + h) hl(x, yy + 2, w, line || sh(base, -0.22)); }
    },
    // vertical board and batten
    batten(x, y, w, h, base, pitch = 6, seed = 0) {
      const b = C(base);
      R(x, y, w, h, b);
      for (let xx = x; xx < x + w; xx += pitch) { vl(xx, y, h, shade(b, 0.22)); vl(xx + 1, y, h, shade(b, -0.25)); }
      for (let i = 0; i < w * h / 30; i++) { const xx = x + Math.floor(hash(i, seed, 9) * w), yy = y + Math.floor(hash(i, seed, 10) * (h - 3)); vl(xx, yy, 3, shade(b, hash(i, seed, 11) < 0.5 ? -0.1 : 0.08)); }
    },
    // corrugated sheet: ridges catch the light on their left
    ribs(x, y, w, h, base, pitch = 3) { const b = C(base); R(x, y, w, h, b); for (let xx = x; xx < x + w; xx += pitch) { vl(xx, y, h, shade(b, 0.24)); vl(xx + pitch - 1, y, h, shade(b, -0.2)); } },
    // metal cladding panels with reveal joints and fixings
    panels(x, y, w, h, base, pw = 16, ph = 12) {
      const b = C(base);
      R(x, y, w, h, b);
      for (let xx = x + pw - 1; xx < x + w; xx += pw) { vl(xx, y, h, shade(b, -0.2)); vl(xx + 1, y, h, shade(b, 0.18)); }
      for (let yy = y + ph - 1; yy < y + h; yy += ph) { hl(x, yy, w, shade(b, -0.16)); hl(x, yy + 1, w, shade(b, 0.14)); }
      R(x, y, w, 1, shade(b, 0.25));
    },
    // a window: frame, glass shaded deep at the top-left, two reflections, a glint; mullions; optional sill,
    // lintel, keystone, curtain, arched head. o may be a number (that many vertical mullions).
    win(x, y, w, h, frame = 'c4', o = {}) {
      if (typeof o === 'number') o = { mull: o };
      const f = C(frame), light = o.light !== false;
      if (o.lintel) { R(x - 2, y - 3, w + 4, 2, o.lintel); hl(x - 2, y - 3, w + 4, sh(o.lintel, 0.3)); k.cap(x - 2, y - 3, w + 4); }
      R(x - 1, y - 1, w + 2, h + 2, f);
      R(x, y, w, h, o.glass || 'u1');
      if (!o.glass) {
        R(x, y + Math.ceil(h * 0.55), w, h - Math.ceil(h * 0.55), 'u2');
        for (let s = 0; s < 2; s++) for (let i = 0; i < h; i++) { const xx = x + Math.floor(w * 0.45) + s * 3 + i - Math.floor(h / 2); if (xx >= x + 1 && xx < x + w) px(xx, y + h - 1 - i, s ? 'u3' : 'u4'); }
      }
      hl(x, y, w, 'u0'); vl(x, y, h, 'u0');
      px(x + w - 2, y + 1, 'u4');
      if (o.curtain) { R(x + 1, y + 1, Math.max(1, Math.floor(w / 4)), h - 1, o.curtain); vl(x + 1 + Math.max(1, Math.floor(w / 4)), y + 1, h - 1, sh(o.curtain, -0.3)); }
      let top = y;
      if (o.arch) { // round head: frame colour fills the corners above the arc
        const r = Math.floor(w / 2);
        for (let j = 0; j < r; j++) { const ins = r - Math.round(Math.sqrt(r * r - (r - j - 0.5) ** 2)); if (ins > 0) { R(x, y + j, ins, 1, f); R(x + w - ins, y + j, ins, 1, f); } }
        top = y + Math.ceil(r * 0.45);
        if (o.key) { R(x + Math.floor(w / 2) - 1, y - 3, 3, 4, o.key); hl(x + Math.floor(w / 2) - 1, y - 3, 3, sh(o.key, 0.3)); }
      } else if (o.key) { R(x + Math.floor(w / 2) - 1, y - 4, 3, 4, o.key); hl(x + Math.floor(w / 2) - 1, y - 4, 3, sh(o.key, 0.3)); }
      // mullions, and the panes they make
      let xs = [x], ys = [top];
      const m = o.mull || 0;
      if (typeof m === 'number' && m > 0) for (let i = 1; i <= m; i++) xs.push(x + Math.round(w * i / (m + 1)));
      if (m === 'cross' || m === 'grid' || m === 'v') xs.push(x + Math.floor(w / 2));
      if (m === 'grid') { xs = [x]; for (let xx = x + 4; xx < x + w - 2; xx += 4) xs.push(xx); }
      if (m === 'cross' || m === 'h') ys.push(y + Math.floor(h * 0.4));
      if (m === 'grid') { ys = [top]; for (let yy = y + 5; yy < y + h - 2; yy += 5) ys.push(yy); }
      for (const xx of xs.slice(1)) vl(xx, y, h, f);
      for (const yy of ys.slice(1)) hl(x, yy, w, f);
      if (o.sill) { hl(x - 2, y + h + 1, w + 4, o.sill); hl(x - 1, y + h + 2, w + 2, sh(o.sill, -0.35)); k.cap(x - 2, y + h + 1, w + 4); }
      if (light) {
        const xe = [...xs.slice(1), x + w], ye = [...ys.slice(1), y + h];
        xs.forEach((x0, i) => ys.forEach((y0, j) => { const x1 = xe[i], y1 = ye[j]; const px0 = i ? x0 + 1 : x0, py0 = j ? y0 + 1 : y0; if (x1 - px0 > 0 && y1 - py0 > 0) lit.push([px0, py0, x1 - px0, y1 - py0, 0, f]); }));
      }
    },
    // a door: x, y is its top-left, it stands on y + h. Double leaves when wide, glass lights in the upper half.
    door(x, y, w, h, col, o = {}) {
      if (typeof o === 'boolean') o = { glass: o };
      const glass = o.glass !== false, dbl = o.double ?? w >= 16, c = C(col);
      R(x - 1, y - 1, w + 2, h + 1, o.frame || 'ink2');
      R(x, y, w, h, c); hl(x, y, w, shade(c, 0.3)); vl(x, y, h, shade(c, 0.18));
      const leaves = dbl ? [[x, Math.floor(w / 2)], [x + Math.floor(w / 2), w - Math.floor(w / 2)]] : [[x, w]];
      if (dbl) { vl(x + Math.floor(w / 2), y, h, shade(c, -0.4)); vl(x + Math.floor(w / 2) - 1, y, h, shade(c, -0.15)); }
      for (const [lx, lw] of leaves) {
        const gx = lx + 2, gw = lw - 4, gh = o.full ? h - 6 : Math.floor(h * 0.48);
        if (gw < 1) continue;
        if (glass) {
          R(gx, y + 3, gw, gh, 'u1'); hl(gx, y + 3, gw, 'u0'); vl(gx, y + 3, gh, 'u0');
          for (let i = 0; i < gh - 1; i++) { const xx = gx + 1 + Math.floor(gw / 2) + i - Math.floor(gh / 2); if (xx > gx && xx < gx + gw) px(xx, y + 3 + gh - 1 - i, 'u3'); }
          px(gx + gw - 1, y + 4, 'u4'); lit.push([gx, y + 3, gw, gh, 0, c]);
        } else { R(gx, y + 3, gw, gh, shade(c, -0.14)); hl(gx, y + 3, gw, shade(c, -0.3)); hl(gx, y + 3 + gh, gw, shade(c, 0.25)); }
        if (!o.full) { const py = y + 5 + gh; R(gx, py, gw, h - gh - 9, shade(c, -0.14)); hl(gx, py, gw, shade(c, -0.3)); hl(gx, py + h - gh - 10, gw, shade(c, 0.22)); }
      }
      if (dbl) { px(x + Math.floor(w / 2) - 2, y + Math.floor(h * 0.55), 'y2'); px(x + Math.floor(w / 2) + 1, y + Math.floor(h * 0.55), 'y2'); }
      else px(x + w - 3, y + Math.floor(h * 0.55), 'y2');
      hl(x, y + h - 2, w, 's3'); hl(x - 1, y + h - 1, w + 2, 's2'); // kick plate and threshold
    },
    shadow(w, h) { tint(2, h - 3, w - 2, 3, '#141020', 0.25); },
    // the sign plate the game paints the name on: a rim with fixings, a dark edge, the face
    plate(p, rim = 's1') {
      R(p.x - 2, p.y - 2, p.w + 4, p.h + 4, rim); hl(p.x - 2, p.y - 2, p.w + 4, sh(rim, 0.35)); hl(p.x - 2, p.y + p.h + 1, p.w + 4, sh(rim, -0.4));
      R(p.x - 1, p.y - 1, p.w + 2, p.h + 2, INK); R(p.x, p.y, p.w, p.h, p.face);
      for (const xx of [p.x - 2, p.x + p.w + 1]) { px(xx, p.y + 1, sh(rim, 0.45)); px(xx, p.y + p.h - 2, sh(rim, 0.45)); }
      k.cap(p.x - 2, p.y - 2, p.w + 4);
    },
    // a flat canopy slab: lit top, a fascia, its shadow on the wall
    canopy(x, y, w, h, col, under = true) {
      const c = C(col);
      R(x, y, w, h, c); hl(x, y, w, shade(c, 0.35)); hl(x, y + h - 1, w, shade(c, -0.35)); px(x, y + 1, shade(c, 0.3)); px(x + w - 1, y + 1, shade(c, -0.3));
      if (snow) { R(x, y - 1, w, 2, 'white'); hl(x + 1, y - 2, w - 2, 'white'); px(x, y, 's4'); }
      if (under) k.eave(x + 1, y + h, w - 2, 3);
    },
    // a striped fabric awning with a scalloped valance
    awning(x, y, w, h, c1, c2, stripe = 4) {
      for (let xx = x; xx < x + w; xx++) {
        const c = Math.floor((xx - x) / stripe) % 2 ? c2 : c1;
        for (let yy = y; yy < y + h; yy++) px(xx, yy, yy - y < 1 ? sh(c, 0.25) : yy - y > h - 3 ? sh(c, -0.18) : c);
        if ((xx - x) % stripe !== stripe - 1) px(xx, y + h, sh(c, -0.18));
      }
      hl(x, y, w, sh(c1, -0.4));
      if (snow) { R(x, y - 1, w, 2, 'white'); hl(x + 1, y + 1, w - 2, 's5'); }
      k.eave(x + 1, y + h + 1, w - 2, 3);
    },
    // a wall lantern on a bracket (its glass glows at night)
    lamp(x, y, body = 'ink2') { hl(x, y, 3, body); px(x + 1, y - 1, body); R(x + 1, y + 1, 3, 5, body); R(x + 2, y + 2, 1, 3, 'y3'); px(x + 2, y + 2, 'white'); hl(x, y + 6, 5, body); lit.push([x + 2, y + 2, 1, 3, 0, C(body)]); },
    // a globe lamp on a short post (for steps and landings)
    globe(x, y, h = 8) { R(x, y + 3, 1, h, 'ink2'); R(x - 1, y + 3 + h, 3, 1, 'ink2'); R(x - 1, y, 3, 3, 'c4'); px(x - 1, y, 'white'); px(x + 1, y + 2, 'c2'); lit.push([x - 1, y, 3, 3, 0, C('ink2')]); },
    // steps: each lower tread wider by `spread` each side
    steps(x, y, w, n, col, spread = 2) {
      const c = C(col);
      for (let i = 0; i < n; i++) { const sx = x - i * spread, sw = w + i * 2 * spread; R(sx, y + i * 2, sw, 2, c); hl(sx, y + i * 2, sw, snow ? 'white' : shade(c, 0.3)); px(sx + sw - 1, y + i * 2 + 1, shade(c, -0.3)); }
    },
    // a rounded shrub
    bush(x, y, w, h, seed = 0) {
      for (let j = 0; j < h; j++) {
        const t = (j + 0.5) / h, half = (w / 2) * Math.sqrt(Math.max(0, 1 - (1 - t * 2) ** 2 * (j < h / 2 ? 1 : 0.25)));
        const x0 = Math.round(x + w / 2 - half), x1 = Math.round(x + w / 2 + half);
        R(x0, y + j, x1 - x0, 1, j < h * 0.35 ? 'g3' : j > h * 0.72 ? 'g1' : 'g2');
        if (j < h * 0.6) px(x0 + 1, y + j, 'g4');
      }
      for (let i = 0; i < w * h / 10; i++) { const xx = x + 1 + Math.floor(hash(i, seed, 21) * (w - 2)), yy = y + 1 + Math.floor(hash(i, seed, 22) * (h - 2)); px(xx, yy, hash(i, seed, 23) < 0.5 ? 'g1' : 'g3'); }
      if (snow) { hl(x + Math.floor(w * 0.25), y, Math.ceil(w * 0.5), 'white'); hl(x + 1, y + 1, w - 2, 'white'); }
    },
    planter(x, y, w, h = 5, box = 'c1') { k.bush(x, y - 5, w, 7, x); R(x, y, w, h, box); hl(x, y, w, sh(box, 0.3)); hl(x, y + h - 1, w, sh(box, -0.35)); },
    flowerbox(x, y, w, box = 'w2', blooms = ['r3', 'k1', 'y2']) {
      R(x, y - 2, w, 2, 'g2'); for (let i = 0; i < w; i += 2) px(x + i, y - 3 + (i % 4 ? 1 : 0), blooms[(i / 2) % blooms.length]);
      if (snow) hl(x, y - 3, w, 'white');
      R(x, y, w, 3, box); hl(x, y, w, sh(box, 0.3)); hl(x, y + 2, w, sh(box, -0.35));
    },
    downspout(x, y, h, col = 's2') { R(x, y, 2, h, col); vl(x, y, h, sh(col, 0.3)); R(x - 1, y, 4, 2, col); R(x - 1, y + h - 2, 3, 2, sh(col, -0.2)); for (let yy = y + 8; yy < y + h - 4; yy += 12) hl(x - 1, yy, 4, sh(col, -0.35)); },
    // a bench seen from the front
    bench(x, y, w = 14) { R(x, y, w, 2, 'w3'); hl(x, y, w, 'w4'); R(x, y + 3, w, 2, 'w2'); hl(x, y + 3, w, 'w3'); R(x + 1, y + 5, 1, 3, 'ink2'); R(x + w - 2, y + 5, 1, 3, 'ink2'); R(x + 1, y + 2, 1, 1, 'ink2'); R(x + w - 2, y + 2, 1, 1, 'ink2'); },
    // an upright bike seen side-on
    bike(x, y, frame = 'u2') {
      for (const wx of [x, x + 8]) { R(wx, y + 3, 5, 1, 'ink2'); R(wx, y + 7, 5, 1, 'ink2'); vl(wx - 1, y + 4, 3, 'ink2'); vl(wx + 5, y + 4, 3, 'ink2'); px(wx + 2, y + 5, 's3'); }
      hl(x + 3, y + 2, 7, frame); px(x + 4, y + 3, frame); px(x + 5, y + 4, frame); px(x + 9, y + 3, frame); px(x + 10, y + 4, frame); R(x + 2, y, 3, 1, 'ink2'); R(x + 10, y, 2, 1, 's2'); px(x + 10, y + 1, 's2');
    },
    // a small flag on a pole, flying left from it
    flag(x, y, w, h, draw) { R(x + w, y - 2, 1, h + 10, 's3'); px(x + w, y - 3, 'y2'); draw(x, y, w, h); },
  };
  return k;
}

// ------------------------------------------------------------------ the buildings
// Each draws into a canvas the size of its meta and returns { sign } (the blank plate the scene paints the name on).
// Doors are drawn centred on the meta's door.x and stand on the sprite's bottom row, as the meta says.

// a kayak on a roof rack, seen from above
function kayak(k, x, y, len, c, dark, light) {
  const { R, hl, px } = k;
  R(x + 3, y, len - 6, 1, light); R(x + 1, y + 1, len - 2, 2, c); R(x + 3, y + 3, len - 6, 1, dark);
  px(x, y + 2, dark); px(x + len - 1, y + 1, c);
  R(x + Math.floor(len / 2) - 3, y + 1, 6, 2, 'ink2'); hl(x + Math.floor(len / 2) - 3, y + 1, 6, 's1'); // the cockpit
  hl(x + 4, y + 1, Math.floor(len / 2) - 8, light);
  if (k.snow) hl(x + 3, y, len - 6, 'white');
}
// a rooftop air handler seen from above and in front
function hvac(k, x, y, w = 14, h = 9) {
  const { R, hl, vl, px } = k;
  R(x, y, w, h, 's3'); hl(x, y, w, 's5'); vl(x, y, h, 's4'); vl(x + w - 1, y, h, 's1'); hl(x, y + h - 1, w, 's1');
  R(x + 2, y + 2, 5, 4, 's1'); R(x + 3, y + 3, 3, 2, 's0'); px(x + 4, y + 3, 's2'); // the fan
  for (let xx = x + 9; xx < x + w - 1; xx += 2) vl(xx, y + 2, h - 4, 's2');         // louvres
  if (k.snow) { hl(x, y - 1, w, 'white'); hl(x + 1, y, w - 2, 'white'); }
}
function vent(k, x, y) { const { R, hl, px } = k; R(x, y + 1, 4, 4, 's2'); hl(x, y + 1, 4, 's4'); R(x - 1, y, 6, 2, 's1'); hl(x - 1, y, 6, k.snow ? 'white' : 's3'); px(x + 3, y + 4, 's0'); }
function skylight(k, x, y, w, h) { const { R, hl, vl } = k; R(x - 1, y - 1, w + 2, h + 2, 's4'); R(x, y, w, h, 'u1'); hl(x, y, w, 'u3'); vl(x + Math.floor(w / 2), y, h, 's4'); hl(x - 1, y + h, w + 2, 's1'); if (k.snow) R(x, y, w, Math.ceil(h / 2), 'white'); }
// a hazard stripe, yellow and black on the diagonal
function hazard(k, x, y, w, h) { for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) k.px(x + xx, y + yy, ((xx + yy) >> 1) % 2 ? 'ink2' : 'y2'); }

const BUILD = {
  // Cairnline Outfitters: a mountain outfitter in cedar board-and-batten on a fieldstone base, a green standing-seam
  // roof with kayaks on its rack, a shake porch on timber posts, a stone cairn for its mark, display windows with a
  // tent and a pack, skis leaning on the post and a chalkboard trail report by the door.
  park_gear(k, w, h) {
    const { R, hl, vl, px } = k;
    // roof and its rack
    k.metalRoof(1, 2, w - 2, 14, 'g1');
    for (const x of [18, 54, 90]) { R(x, 3, 2, 12, 's0'); px(x, 3, 's2'); }
    R(16, 5, 80, 1, 's2'); R(16, 11, 80, 1, 's2'); hl(16, 6, 80, 's0'); hl(16, 12, 80, 's0');
    kayak(k, 20, 4, 34, 'y1', 'y0', 'y2');
    kayak(k, 58, 8, 32, 't2', 't1', 't3');
    for (const x of [30, 46, 66, 82]) { k.vl(x, 3, 10, 'ink2'); }          // straps
    vent(k, 100, 6); vent(k, 6, 7);
    // timber fascia
    R(1, 16, w - 2, 3, 'w2'); hl(1, 16, w - 2, 'w4'); hl(1, 18, w - 2, 'w1');
    // cedar walls, darker on the ground floor
    k.batten(1, 19, w - 2, 30, 'w3', 6, 1);
    k.batten(1, 56, w - 2, 38, 'w2', 6, 2);
    k.eave(1, 19, w - 2, 3);
    // upper windows with flower boxes
    for (const x of [8, 88]) { k.win(x, 24, 16, 13, 'c4', { mull: 'cross', lintel: 'w1' }); k.flowerbox(x - 1, 39, 18, 'w1'); }
    // the cairn: stacked stones over the sign
    const cx = 56;
    for (const [dy, sw, c] of [[0, 3, 'c3'], [2, 5, 'c2'], [4, 7, 'c3'], [7, 11, 'c2']]) {
      const x0 = cx - Math.floor(sw / 2), hh = dy === 7 ? 3 : 2;
      R(x0, 21 + dy, sw, hh, c); hl(x0, 21 + dy, sw, 'c4'); hl(x0, 21 + dy + hh - 1, sw, 'c1'); px(x0 + sw - 1, 21 + dy, 'c1');
    }
    hl(cx - 9, 31, 19, 'w1');
    const sign = { x: 28, y: 34, w: 56, h: 8, face: '#1f3d33', text: '#f4e8c8' };
    k.plate(sign, 'w1');
    // the porch: a shake roof on knee brackets
    const PY = 47;
    for (let i = 0; i < 9; i++) {
      const yy = PY + i, row = i % 3;
      R(1, yy, w - 2, 1, k.snow ? (row === 2 ? 's5' : 'white') : row === 0 ? 'w3' : row === 2 ? 'w1' : 'w2');
      if (!k.snow && row === 1) for (let xx = 1 + ((i / 3) % 2 ? 3 : 0); xx < w - 1; xx += 6) px(xx, yy, 'w1');
    }
    hl(0, PY + 9, w, 'w1'); hl(0, PY + 10, w, 'w0');
    k.eave(1, PY + 11, w - 2, 3);
    for (const x of [4, 38, 72, 106]) { px(x, PY + 11, 'w1'); px(x + 1, PY + 12, 'w1'); px(x + 2, PY + 13, 'w1'); vl(x, PY + 11, 4, 'w1'); }
    // display windows
    k.win(5, 62, 30, 26, 'w1', { sill: 'c3' });
    k.win(77, 62, 30, 26, 'w1', { sill: 'c3' });
    // left: an orange tent on the floor, a red jacket hanging
    for (let i = 0; i < 9; i++) R(16 - i, 78 + i, 1 + i * 2, 1, i % 3 === 0 ? 'y2' : 'y1');
    R(15, 82, 3, 5, 'y0'); hl(7, 87, 20, 'w1');
    hl(8, 64, 18, 's1'); R(9, 65, 7, 9, 'r2'); hl(9, 65, 7, 'r3'); vl(12, 66, 8, 'r1'); R(19, 65, 5, 8, 't1'); hl(19, 65, 5, 't2');
    // right: a pack on a stand, a coil of rope, a pair of boots
    R(84, 68, 10, 13, 'g2'); R(85, 66, 8, 3, 'g1'); hl(85, 68, 8, 'g3'); R(86, 74, 6, 3, 'g1'); px(88, 72, 'y2'); vl(89, 81, 6, 's1'); hl(86, 87, 7, 's1');
    for (const [dx, dy] of [[0, 1], [1, 0], [2, 0], [3, 1], [3, 2], [2, 3], [1, 3], [0, 2]]) px(98 + dx, 82 + dy, 'y1');
    R(99, 76, 4, 3, 'w1'); R(99, 79, 5, 2, 'w0');
    // timber posts framing the door bay, lanterns on them, the transom
    for (const x of [40, 69]) { R(x, PY + 11, 4, 46, 'w2'); vl(x, PY + 11, 46, 'w3'); vl(x + 3, PY + 11, 46, 'w1'); }
    k.win(46, 64, 20, 6, 'w1', { mull: 2 });
    k.lamp(35, 62); k.lamp(73, 62);
    k.door(46, 76, 20, 28, 'w2', { frame: 'w0' });
    // fieldstone base
    k.fieldstone(1, 93, 39, 9, 'c2', 3); k.fieldstone(73, 93, w - 74, 9, 'c2', 4);
    hl(1, 92, 39, 'c3'); hl(73, 92, w - 74, 'c3');
    // skis and poles leaning on the right post
    R(74, 58, 2, 40, 'u2'); vl(74, 58, 40, 'u3'); R(77, 60, 2, 38, 'r2'); vl(77, 60, 38, 'r3'); px(74, 57, 'u3'); px(77, 59, 'r3');
    vl(80, 62, 36, 's3'); px(80, 61, 'ink2'); px(79, 96, 'ink2');
    // a chalkboard A-frame with the trail report
    R(29, 86, 10, 14, 'w1'); R(30, 87, 8, 10, 'g0'); for (const yy of [89, 91, 93]) hl(31, yy, 3 + (yy % 3), 'c4'); px(35, 95, 'y2');
    vl(29, 100, 2, 'w0'); vl(38, 100, 2, 'w0');
    k.mass(1, 16, w - 2, h - 18);
    return { sign };
  },

  // Bramblecart: a catalogue company's pickup studio. White panel cladding under a purple brand band, sawtooth
  // north lights over the photo studio, a glass front showing a softbox and the shoot table, a wall of parcel
  // lockers with its screen, a purple canopy over the sliding doors, parcels stacked waiting and a bramble planter.
  park_catalog(k, w, h) {
    const { R, hl, vl, px } = k;
    k.roof(1, 2, w - 2, 13, 's2');
    for (const y of [4, 8]) { R(4, y, 62, 3, 'u1'); hl(4, y, 62, 'u3'); hl(4, y + 2, 62, 'u0'); hl(4, y - 1, 62, k.snow ? 'white' : 's5'); for (let x = 12; x < 66; x += 10) vl(x, y, 3, 's4'); }
    hvac(k, 74, 3, 16, 9); vent(k, 96, 5); vent(k, 102, 8);
    // brand band
    R(1, 15, w - 2, 5, 'p1'); hl(1, 15, w - 2, 'k1'); hl(1, 19, w - 2, 'p0'); hl(1, 20, w - 2, 'ink2');
    k.panels(1, 21, w - 2, h - 27, 's5', 14, 10);
    k.eave(1, 21, w - 2, 2);
    // bramble: three berries and a leaf
    for (const [bx, by] of [[6, 24], [11, 24], [8, 28]]) { R(bx, by, 4, 4, 'p0'); R(bx, by, 3, 3, 'p1'); px(bx, by, 'k1'); }
    R(13, 21, 4, 2, 'g2'); px(16, 21, 'g3'); px(12, 23, 'g1');
    const sign = { x: 22, y: 25, w: 68, h: 8, face: '#8c5aa0', text: '#fbf3ff' };
    k.plate(sign, 'p0');
    // studio glass front with what is inside
    k.win(5, 40, 34, 46, 's1', { mull: 1, sill: 's3' });
    R(9, 50, 9, 9, 'white'); R(10, 51, 7, 7, 's5'); hl(9, 50, 9, 'y3'); vl(13, 59, 14, 'ink2'); hl(10, 73, 7, 'ink2'); // softbox on its stand
    R(22, 70, 15, 3, 'w3'); hl(22, 70, 15, 'w4'); vl(23, 73, 12, 'w1'); vl(35, 73, 12, 'w1');                          // the shoot table
    R(25, 64, 5, 6, 'y1'); hl(25, 64, 5, 'y2'); R(31, 66, 4, 4, 'p1'); px(31, 66, 'k1');                                // products on it
    for (const yy of [56, 60, 64]) for (const xx of [6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36]) if (yy === 60) px(xx, yy, 's4'); // frosted dots
    // the cart mark between the sign and the canopy: a basket, its handle and wheels, berries in it
    R(47, 46, 3, 1, 'p0'); vl(49, 46, 3, 'p0');
    for (let i = 0; i < 7; i++) hl(50 + Math.floor(i / 3), 49 + i, 15 - Math.floor(i / 3) * 2, i === 0 ? 'p1' : i === 6 ? 'p0' : 's4');
    vl(50, 49, 7, 'p0'); vl(64, 49, 4, 'p0'); hl(51, 56, 13, 'p0'); for (const x of [54, 58, 62]) vl(x, 50, 6, 'p1');
    R(52, 58, 2, 2, 'ink2'); R(60, 58, 2, 2, 'ink2');
    for (const [bx, by] of [[52, 46], [56, 45], [60, 46]]) { R(bx, by, 3, 3, 'p0'); px(bx, by, 'k1'); }
    // a purple canopy over the doors
    k.canopy(41, 66, 30, 4, 'p1');
    for (const x of [47, 55, 63]) { px(x, 69, 'y3'); k.lit.push([x, 69, 1, 1, 0, P.p0]); }
    k.door(45, 72, 22, 28, 's2', { full: true });
    // parcel lockers
    R(73, 35, 34, 59, 's1'); hl(73, 35, 34, 's3'); vl(106, 35, 59, 's0');
    R(74, 36, 32, 4, 'p1'); for (let x = 76; x < 104; x += 3) px(x, 37, 'k1');
    const tones = ['y1', 's4', 'p1', 's4', 'y1', 's3'];
    let n = 0;
    for (let y = 41; y < 90; y += 8) for (let x = 75; x < 104; x += 10) {
      if (y >= 57 && y < 73 && x >= 85 && x < 95) continue;
      const c = tones[(n++ * 5 + (y >> 3)) % tones.length];
      R(x, y, 9, 7, c); hl(x, y, 9, sh(c, 0.3)); vl(x + 8, y, 7, sh(c, -0.3)); hl(x, y + 6, 9, sh(c, -0.3)); px(x + 6, y + 3, 'ink2'); px(x + 1, y + 1, 'white');
    }
    R(85, 57, 10, 15, 's0'); R(86, 58, 8, 7, 'u2'); hl(86, 58, 8, 'u4'); px(88, 61, 'white'); hl(87, 63, 5, 'u3'); R(87, 67, 6, 3, 's2'); px(89, 68, 'y2');
    k.lit.push([86, 58, 8, 7, 0, P.s0]);
    // plinth, parcels, planter
    R(1, 94, w - 2, 4, 's3'); hl(1, 94, w - 2, 's4'); hl(1, 97, w - 2, 's2');
    for (const [bx, by, bw, bh] of [[6, 87, 9, 7], [15, 89, 8, 5], [8, 81, 7, 6]]) { R(bx, by, bw, bh, 'w4'); hl(bx, by, bw, 'y3'); vl(bx + bw - 1, by, bh, 'w3'); vl(bx + Math.floor(bw / 2), by, bh, 'y2'); }
    R(26, 90, 12, 7, 's1'); hl(26, 90, 12, 's3'); k.bush(26, 82, 12, 9, 5); px(29, 85, 'p0'); px(33, 84, 'p1'); px(31, 87, 'p0'); px(35, 87, 'k0');
    k.mass(1, 15, w - 2, h - 17);
    return { sign };
  },

  // Redtail Freight Lines: a cross-dock shed in ribbed steel with a red band and a red-tail mark, a trailer backed
  // into dock 1, dock 2 open on a pallet, dock lamps, a raised dock with hazard edging, and a lower brick dispatch
  // office with a ribbon window and a canopy over its door.
  park_freight(k, w, h) {
    const { R, hl, vl, px } = k;
    // the shed: roof with translucent strips and turbine vents
    k.metalRoof(1, 2, 73, 13, 's3');
    if (!k.snow) for (const x of [10, 34, 58]) { R(x, 4, 6, 9, 's5'); vl(x, 4, 9, 'u4'); vl(x + 5, 4, 9, 's4'); }
    for (const x of [24, 48]) { R(x, 4, 6, 6, 's2'); hl(x + 1, 4, 4, 's4'); hl(x, 6, 6, 's3'); hl(x, 8, 6, 's1'); hl(x + 1, 3, 4, k.snow ? 'white' : 's3'); }
    k.ribs(1, 15, 73, 69, 's4');
    R(1, 19, 73, 5, 'r2'); hl(1, 19, 73, 'r3'); hl(1, 23, 73, 'r1'); k.eave(1, 24, 73, 2);
    // the mark: a red disc with a white hawk in flight, its tail fanned
    for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const d = Math.hypot(x, y); if (d <= 5.3) px(8 + x, 32 + y, d > 4.4 ? 'r1' : (x + y < -3 ? 'r3' : 'r2')); }
    for (const [x, y] of [[4, 30], [5, 31], [6, 32], [7, 33], [8, 33], [9, 32], [10, 31], [11, 30], [8, 34], [8, 35], [7, 35], [9, 35]]) px(x, y, 'white');
    px(8, 32, 'c4');
    const sign = { x: 15, y: 29, w: 55, h: 8, face: '#b2463f', text: '#fff3e8' };
    k.plate(sign, 's1');
    // dock numbers and dock lamps
    for (const [x, d] of [[17, 1], [49, 2]]) { R(x, 40, 5, 6, 's0'); hl(x, 40, 5, 's2'); if (d === 1) vl(x + 2, 41, 4, 'white'); else { hl(x + 1, 41, 3, 'white'); px(x + 3, 42, 'white'); px(x + 2, 43, 'white'); hl(x + 1, 44, 3, 'white'); } }
    for (const x of [2, 34]) { px(x + 1, 42, 's0'); px(x + 2, 43, 's0'); px(x + 3, 44, 's0'); R(x + 3, 44, 3, 2, 'ink2'); px(x + 4, 46, 'y3'); k.lit.push([x + 4, 46, 1, 1, 0, P.ink2]); }
    // dock 1: the shelter and a trailer backed in
    R(4, 46, 29, 39, 'ink2'); hl(4, 46, 29, 's0'); vl(4, 46, 39, 's0');
    R(7, 47, 23, 41, 's5'); hl(7, 47, 23, 'white'); vl(29, 47, 41, 's3'); vl(7, 47, 41, 'white');
    R(7, 49, 23, 3, 'r2'); hl(7, 49, 23, 'r3'); for (const x of [14, 18, 22]) px(x, 48, 'y1');
    vl(18, 52, 33, 's3'); vl(19, 52, 33, 's4');
    for (const x of [10, 15, 22, 27]) { vl(x, 53, 32, 's2'); hl(x - 1, 70, 3, 's1'); px(x, 53, 's1'); px(x, 84, 's1'); }
    for (const y of [55, 66, 77]) { px(7, y, 's2'); px(29, y, 's2'); }
    for (let x = 7; x < 30; x++) { px(x, 86, Math.floor((x - 7) / 3) % 2 ? 'white' : 'r2'); px(x, 87, Math.floor((x - 7) / 3) % 2 ? 'white' : 'r2'); }
    R(7, 82, 3, 3, 'r2'); px(7, 82, 'r3'); R(27, 82, 3, 3, 'r2'); px(27, 82, 'r3');
    R(9, 89, 19, 2, 'ink2'); hl(9, 89, 19, 's1');
    // dock 2: the door rolled up on a dark bay, a pallet of boxes inside
    R(36, 46, 29, 39, 'ink2'); hl(36, 46, 29, 's0'); vl(36, 46, 39, 's0');
    R(39, 48, 23, 36, 's0'); R(39, 54, 23, 30, 'ink2');
    for (let y = 48; y < 53; y++) hl(39, y, 23, y % 2 ? 's3' : 's4'); hl(39, 53, 23, 's1');
    R(43, 79, 15, 2, 'w2'); hl(43, 79, 15, 'w3'); for (const x of [44, 50, 56]) R(x, 81, 2, 2, 'w1');
    for (const [bx, by, bw, bh] of [[44, 71, 7, 8], [51, 72, 6, 7], [46, 64, 7, 7]]) { R(bx, by, bw, bh, 'w3'); hl(bx, by, bw, 'w4'); vl(bx + bw - 1, by, bh, 'w2'); hl(bx, by + 3, bw, 'y2'); }
    R(39, 83, 23, 2, 's2'); hl(39, 83, 23, 's3');
    // the raised dock
    R(1, 85, 73, 9, 'c2'); hl(1, 85, 73, k.snow ? 'white' : 'c3'); hl(1, 93, 73, 'c0'); hazard(k, 1, 86, 73, 2);
    for (const x of [5, 30, 37, 62]) { R(x, 85, 3, 6, 'ink2'); hl(x, 85, 3, 's0'); }
    for (let y = 88; y < 93; y += 2) for (let x = 2; x < 72; x += 5) px(x + (y % 4 ? 2 : 0), y, 'c1');
    k.eave(1, 94, 73, 2);
    // the dispatch office
    k.roof(74, 30, 37, 11, 's1');
    hvac(k, 80, 31, 14, 8); vent(k, 101, 33);
    k.brick(74, 41, 37, 53, 'r2', 'w1', 3);
    R(74, 41, 37, 2, 'c3'); hl(74, 41, 37, 'c4'); k.eave(74, 43, 37, 2);
    k.win(78, 48, 29, 10, 's1', { mull: 3, sill: 'c3', curtain: null });
    for (const x of [79, 88]) R(x, 49, 6, 3, 's4');  // blinds half down
    k.lamp(76, 61); k.lamp(104, 61);
    k.canopy(74, 67, 22, 3, 'r1');
    k.door(76, 72, 16, 24, 'r2', { double: false, frame: 'ink2' });
    k.win(97, 74, 10, 12, 's1', { mull: 'v', sill: 'c3' });
    R(97, 90, 11, 4, 's1'); hl(97, 90, 11, 's3'); px(99, 92, 'y2'); px(104, 92, 'g3'); // a meter box
    k.downspout(108, 43, 50, 's2');
    k.mass(1, 15, 73, 70); k.mass(74, 41, 37, 53);
    return { sign };
  },

  // Ostrander Customs Brokerage: a sandstone office with a cornice and dentils, a pediment over the entrance bay
  // carrying the round customs seal, a fanlight over a blue door between globe lamps, a flag on the roof, and a low
  // bonded store beside it, its bay open on a blue shipping container behind hazard-striped jambs.
  park_customs(k, w, h) {
    const { R, hl, vl, px } = k;
    // the main block's roof, the flag on it
    k.roof(26, 10, 86, 11, 's1');
    hvac(k, 82, 11, 12, 8); vent(k, 32, 13);
    k.flag(93, 2, 10, 7, (x, y, fw, fh) => {
      for (let j = 0; j < fh; j++) for (let i = 0; i < fw; i++) { const wave = (i + 1) % 4 === 0 ? 1 : 0; px(x + i, y + j + wave, j === 3 ? 'white' : j < 3 ? 'u1' : 'u0'); }
      px(x + 2, y + 1, 'y2'); hl(x, y, fw, 'u2');
    });
    // sandstone walls, cornice with dentils
    k.stone(26, 21, 86, 81, 'c2', 5, 14, 2);
    R(26, 20, 86, 3, 'c3'); hl(26, 20, 86, 'c4'); hl(26, 22, 86, 'c1'); k.cap(26, 20, 86);
    for (let x = 27; x < 111; x += 3) R(x, 23, 2, 2, 'c3'); hl(26, 25, 86, 'c1'); k.eave(26, 26, 86, 2);
    // the entrance bay: paler, between pilasters, under a pediment with the seal
    R(40, 26, 32, 72, 'c3');
    for (let y = 30; y < 98; y += 5) hl(40, y, 32, 'c2');
    for (const x of [38, 71]) { R(x, 24, 4, 74, 'c4'); vl(x, 24, 74, 'white'); vl(x + 3, 24, 74, 'c1'); R(x - 1, 24, 6, 2, 'c3'); }
    for (let i = 0; i < 12; i++) { const half = Math.round(21 * (i + 1) / 12); R(56 - half, 3 + i, half * 2, 1, i === 11 ? 'c1' : 'c3'); px(56 - half, 3 + i, k.snow ? 'white' : 'c4'); px(56 - half + 1, 3 + i, k.snow ? 'white' : 'c4'); px(56 + half - 1, 3 + i, 'c1'); }
    if (k.snow) for (let i = 0; i < 12; i++) { const half = Math.round(21 * (i + 1) / 12); px(56 - half + 2, 3 + i, 's5'); px(56 + half - 2, 3 + i, 'white'); }
    R(34, 15, 44, 3, 'c4'); hl(34, 15, 44, 'white'); hl(34, 17, 44, 'c1');
    // the seal
    const sx = 56, sy = 10;
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.hypot(x, y); if (d <= 4.4) px(sx + x, sy + y, d > 3.4 ? (x + y < 0 ? 'y2' : 'y0') : d > 2.6 ? 'u0' : 'u1'); }
    px(sx, sy - 2, 'white'); hl(sx - 2, sy - 1, 5, 'white'); hl(sx - 1, sy, 3, 'white'); px(sx - 1, sy + 1, 'white'); px(sx + 1, sy + 1, 'white');
    // upper windows
    for (const [x, ww] of [[29, 8], [45, 8], [59, 8], [78, 12], [96, 12]]) k.win(x, 30, ww, 15, 'c4', { mull: 'cross', sill: 'c4', key: 'c4' });
    hl(26, 50, 86, 'c4'); hl(26, 51, 86, 'c1');
    const sign = { x: 28, y: 55, w: 56, h: 8, face: '#2c4d86', text: '#f4f1e8' };
    k.plate(sign, 'c0');
    // ground floor
    for (const [x, ww] of [[29, 8], [78, 12], [96, 12]]) k.win(x, 70, ww, 18, 'c4', { mull: 'cross', sill: 'c4', lintel: 'c3', curtain: x === 78 ? 'c3' : null });
    R(44, 67, 24, 12, 'c4'); hl(44, 67, 24, 'white');
    k.win(47, 70, 18, 7, 'c4', { arch: true });
    for (const x of [50, 56, 62]) k.vl(x, 72, 5, 'c4');
    k.door(46, 78, 20, 26, 'u1', { frame: 'ink2' });
    k.globe(43, 72, 9); k.globe(69, 72, 9);
    R(74, 74, 3, 4, 'y1'); hl(74, 74, 3, 'y2'); px(75, 76, 'w1');  // a brass plate
    // plinth and steps
    for (const [x0, x1] of [[26, 42], [70, 112]]) { R(x0, 93, x1 - x0, 9, 'c1'); for (let y = 93; y < 102; y += 3) { hl(x0, y, x1 - x0, 'c2'); } hl(x0, 92, x1 - x0, 'c3'); }
    k.steps(44, 98, 24, 3, 'c3', 1);
    // the bonded store
    k.roof(1, 40, 26, 10, 's1'); vent(k, 6, 43);
    k.ribs(1, 50, 25, 52, 's3');
    R(4, 52, 19, 5, 'r2'); hl(4, 52, 19, 'r3'); for (let x = 6; x < 21; x += 2) px(x, 54, 'white'); vl(4, 52, 5, 'r1');
    hazard(k, 2, 59, 2, 43); hazard(k, 23, 59, 2, 43);
    R(4, 59, 19, 43, 'ink2');
    for (let y = 59; y < 63; y++) hl(4, y, 19, y % 2 ? 's3' : 's4');
    R(6, 65, 15, 37, 'u1');
    for (let x = 6; x < 21; x += 3) { vl(x, 65, 37, 'u2'); vl(x + 2, 65, 37, 'u0'); }
    hl(6, 65, 15, 'u3'); vl(13, 66, 36, 'u0');
    for (const x of [8, 11, 16, 19]) { vl(x, 67, 33, 's4'); hl(x - 1, 84, 3, 's3'); }
    for (const [x, y] of [[6, 65], [19, 65], [6, 99], [19, 99]]) R(x, y, 2, 2, 'ink2');
    R(15, 70, 3, 2, 'white');
    k.mass(26, 20, 86, 82); k.mass(1, 50, 25, 52);
    return { sign };
  },

  // Tamarack Valley Electric Cooperative: a substation yard behind a chain-link fence with barbed wire and a danger
  // plate (a lattice gantry with insulator strings, two transformers with radiator fins, bushings and warning
  // plates), a line running in to the co-op's control house: green lap siding under a hipped slate roof, the
  // co-op's tamarack-and-bolt badge over the door, meters on the wall and a members' notice board.
  park_substation(k, w, h) {
    const { R, hl, vl, px } = k;
    // the yard's gravel
    R(1, 76, 61, 30, 'c1');
    for (let i = 0; i < 160; i++) px(1 + Math.floor(hash(i, 1, 31) * 61), 76 + Math.floor(hash(i, 2, 31) * 30), hash(i, 3, 31) < 0.5 ? 'c0' : 'c2');
    if (k.snow) for (let i = 0; i < 61; i += 1) { R(1 + i, 76, 1, 2 + Math.floor(hash(i, 4, 31) * 3), 'white'); }
    // the gantry: two lattice columns and a lattice beam, earth spikes on top
    const lattice = (x, y, ww, hh, vert) => {
      if (vert) { R(x, y, 2, hh, 's4'); vl(x, y, hh, 's5'); R(x + ww - 2, y, 2, hh, 's2'); vl(x + ww - 1, y, hh, 's1'); for (let yy = y; yy < y + hh - 1; yy += ww) for (let i = 0; i < ww; i++) { px(x + i, yy + i, 's2'); px(x + ww - 1 - i, yy + i, 's2'); } }
      else { R(x, y, ww, 2, 's4'); hl(x, y, ww, 's5'); R(x, y + hh - 2, ww, 2, 's2'); for (let xx = x; xx < x + ww - 1; xx += hh) for (let i = 0; i < hh; i++) { px(xx + i, y + i, 's2'); px(xx + hh - 1 - i, y + i, 's2'); } }
    };
    lattice(4, 8, 6, 74, true); lattice(52, 8, 6, 74, true); lattice(4, 8, 54, 6, false);
    for (const x of [6, 55]) { vl(x, 2, 6, 's2'); px(x, 1, 's3'); }
    // three insulator strings and their jumpers down to the bushings
    for (const [x, tx] of [[17, 13], [31, 31], [45, 49]]) {
      for (let i = 0; i < 5; i++) { hl(x - 1, 15 + i * 2, 3, 'c4'); px(x + 1, 15 + i * 2, 's3'); px(x, 16 + i * 2, 's1'); }
      for (let y = 24; y < 44; y++) px(Math.round(x + (tx - x) * (y - 24) / 20), y, 's2');
    }
    // the line in to the control house
    for (let x = 57; x < 66; x++) px(x, 12 + Math.round((x - 57) * 2.3) - Math.round(Math.sin((x - 57) / 9 * Math.PI) * 2), 's0');
    // two transformers
    for (const x of [9, 34]) {
      for (let y = 58; y < 78; y++) { px(x - 3, y, y % 2 ? 'g2' : 'g0'); px(x - 2, y, 'g1'); px(x + 20, y, 'g1'); px(x + 21, y, y % 2 ? 'g1' : 'g0'); }
      hl(x - 3, 58, 3, 'g3'); hl(x + 20, 58, 2, 'g2');
      R(x, 55, 18, 23, 'g1'); vl(x, 55, 23, 'g2'); vl(x + 17, 55, 23, 'g0'); R(x - 1, 54, 20, 2, 'g2'); hl(x - 1, 54, 20, k.snow ? 'white' : 'g3');
      for (let xx = x + 3; xx < x + 16; xx += 3) vl(xx, 60, 16, 'g0');
      for (const bx of [x + 3, x + 8, x + 13]) { for (let i = 0; i < 4; i++) { hl(bx - 1, 45 + i * 2, 3, 'c4'); px(bx + 1, 46 + i * 2, 's3'); } R(bx - 1, 53, 3, 1, 's1'); px(bx, 44, 's1'); }
      R(x + 4, 62, 10, 7, 'y2'); hl(x + 4, 62, 10, 'y3'); vl(x + 13, 62, 7, 'y1');
      px(x + 9, 63, 'ink'); px(x + 8, 64, 'ink'); px(x + 7, 65, 'ink'); hl(x + 7, 65, 4, 'ink'); px(x + 9, 66, 'ink'); px(x + 8, 67, 'ink');
      R(x + 6, 71, 6, 3, 's5'); hl(x + 7, 72, 4, 's2');
      R(x - 2, 78, 22, 3, 'c2'); hl(x - 2, 78, 22, 'c3');
    }
    // the fence: posts, mesh, barbed wire, a danger plate
    for (let y = 86; y < 106; y++) for (let x = 1; x < 62; x++) if ((x + y) % 4 === 0 || (x - y + 400) % 4 === 0) px(x, y, 's4');
    hl(1, 85, 61, 's3'); hl(1, 86, 61, 's1');
    for (const x of [1, 16, 31, 46, 60]) { R(x, 82, 2, 24, 's1'); vl(x, 82, 24, 's3'); px(x + 1, 81, 's1'); px(x + 2, 80, 's1'); }
    for (let x = 1; x < 62; x++) { px(x, 81 + (x % 3 === 0 ? -1 : 0), 's2'); if (x % 4 === 0) px(x, 80, 's3'); }
    R(21, 90, 16, 9, 'white'); R(21, 90, 16, 3, 'r2'); hl(23, 91, 12, 'white'); for (const x of [23, 26, 29, 32]) hl(x, 94, 2, 'ink'); hl(23, 96, 11, 's2');
    R(20, 89, 18, 1, 'ink2'); R(20, 99, 18, 1, 'ink2');
    // the control house
    k.slope(62, 30, 49, 14, 's1', 10, 4);
    k.boards(63, 45, 48, 61, 'g1', 'g0', 'g2');
    k.eave(63, 45, 48, 3);
    R(63, 45, 2, 61, 'c4'); R(109, 45, 2, 61, 'c3'); // white corner boards
    const sign = { x: 67, y: 49, w: 40, h: 8, face: '#f3ecdc', text: '#1f3d33' };
    k.plate(sign, 'w1');
    // the badge: a tamarack and a bolt in a ring
    for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const d = Math.hypot(x, y); if (d <= 6.4) px(80 + x, 68 + y, d > 5.4 ? 'w1' : d > 4.6 ? 'y2' : 'c4'); }
    for (let i = 0; i < 6; i++) hl(78 - Math.floor(i / 2), 64 + i, 1 + Math.floor(i / 2) * 2, 'g1'); vl(78, 70, 2, 'w1');
    px(83, 64, 'y1'); px(82, 65, 'y1'); hl(81, 66, 3, 'y1'); px(82, 67, 'y1'); px(81, 68, 'y1'); px(81, 69, 'y0');
    // a small shed canopy and lamp over the door
    k.canopy(69, 77, 22, 2, 's1');
    k.door(71, 82, 18, 26, 'g0', { glass: false, double: false, frame: 'ink2' });
    R(78, 88, 4, 4, 'y2'); px(80, 89, 'ink'); px(79, 90, 'ink');
    k.lamp(91, 74);
    // meters on the left wall
    for (const y of [62, 71]) { R(65, y, 5, 6, 's4'); hl(65, y, 5, 's5'); R(66, y + 1, 3, 3, 'white'); px(67, y + 2, 'ink'); hl(65, y + 5, 5, 's2'); }
    vl(67, 77, 29, 's2');
    // window, and the members' notice board under it
    k.win(96, 60, 10, 13, 'c4', { mull: 'cross', sill: 'c4' });
    R(93, 82, 16, 14, 'w1'); R(94, 83, 14, 12, 'w3'); hl(92, 81, 18, k.snow ? 'white' : 'g0');
    for (const [x, y, ww, hh, c] of [[95, 84, 5, 6, 'white'], [101, 84, 5, 4, 'y3'], [96, 91, 4, 3, 'c4'], [101, 89, 6, 5, 'white']]) { R(x, y, ww, hh, c); px(x + 1, y, 'r2'); hl(x + 1, y + 2, ww - 2, 's3'); }
    vl(95, 96, 10, 'w1'); vl(106, 96, 10, 'w1');
    k.mass(63, 45, 48, 61);
    return { sign };
  },

  // Kestrel Ridge Power: a field operations depot. Rows of solar modules on the roof and a weather mast, pale
  // insulated panels under a navy band, the kestrel over the door, a bucket truck in the open bay and the second bay
  // shut, a cable reel and an EV charger out front, cones by the truck.
  park_solar(k, w, h) {
    const { R, hl, vl, px } = k;
    k.roof(1, 2, w - 2, 19, 's1');
    for (const y of [4, 12]) for (let x = 4; x < 100; x += 12) {
      R(x, y, 11, 6, 'u1'); hl(x, y, 11, 's4');
      for (let xx = x + 3; xx < x + 11; xx += 3) vl(xx, y + 1, 5, 'u0'); hl(x, y + 3, 11, 'u0');
      px(x + 1, y + 1, 'u3'); px(x + 2, y + 1, 'u2'); hl(x, y + 6, 11, 's0');
    }
    vl(106, 0, 16, 's3'); hl(103, 2, 7, 's2'); px(103, 1, 's4'); px(109, 3, 's4'); R(105, 5, 3, 2, 's4'); px(108, 5, 'r2');
    // walls
    k.panels(1, 21, w - 2, 81, 's4', 12, 14);
    R(1, 21, w - 2, 6, 'u1'); hl(1, 21, w - 2, 'u2'); hl(1, 26, w - 2, 'y2'); hl(1, 27, w - 2, 'y0'); k.eave(1, 28, w - 2, 2);
    const sign = { x: 26, y: 30, w: 60, h: 8, face: '#1e2a4f', text: '#fbf3d0' };
    k.plate(sign, 's1');
    // the kestrel: wings out, a rufous back, a barred tail
    const kx = 56, ky = 44;
    for (let i = 0; i < 10; i++) { px(kx - 2 - i, ky - 1 + Math.floor(i / 3), i < 6 ? 'w2' : 'w1'); px(kx + 1 + i, ky - 1 + Math.floor(i / 3), i < 6 ? 'w2' : 'w1'); if (i < 7) { px(kx - 2 - i, ky + Math.floor(i / 3), 'w3'); px(kx + 1 + i, ky + Math.floor(i / 3), 'w3'); } }
    R(kx - 2, ky - 2, 4, 5, 'w3'); hl(kx - 2, ky - 2, 4, 'w4'); R(kx - 1, ky - 4, 2, 2, 's2'); px(kx - 1, ky - 3, 'ink');
    R(kx - 1, ky + 3, 2, 4, 'w3'); px(kx - 1, ky + 5, 'ink2'); px(kx, ky + 5, 'ink2');
    // bay 1: the door rolled up on a bucket truck
    R(3, 48, 33, 54, 'ink2'); R(5, 50, 29, 52, 's0'); R(5, 56, 29, 46, 'ink2');
    for (let y = 50; y < 55; y++) hl(5, y, 29, y % 2 ? 's3' : 's4'); hl(5, 55, 29, 's1');
    R(9, 72, 21, 25, 's5'); hl(9, 72, 21, 'white'); vl(29, 72, 25, 's3');
    R(11, 74, 17, 8, 'u2'); hl(11, 74, 17, 'u1'); for (let i = 0; i < 6; i++) px(19 + i, 81 - i, 'u3'); vl(19, 74, 8, 's4');
    hl(10, 71, 3, 'y1'); hl(26, 71, 3, 'y1');
    R(9, 84, 21, 2, 'y1'); R(13, 87, 13, 5, 's1'); for (let y = 88; y < 92; y += 2) hl(14, y, 11, 's0');
    R(10, 87, 3, 2, 'y3'); R(26, 87, 3, 2, 'y3'); R(8, 93, 23, 2, 's2'); hl(8, 93, 23, 's4');
    R(9, 96, 4, 5, 'ink'); R(26, 96, 4, 5, 'ink');
    R(6, 64, 28, 3, 'y1'); hl(6, 64, 28, 'y2'); hl(6, 66, 28, 'y0'); R(5, 59, 7, 6, 'white'); hl(5, 59, 7, 'white'); vl(11, 59, 6, 's3'); hl(5, 64, 7, 's4');
    vl(30, 67, 5, 's2');
    R(18, 44, 4, 5, 's0'); vl(20, 45, 3, 'white');
    // bay 2: shut
    R(77, 48, 33, 54, 'ink2');
    for (let y = 50; y < 102; y++) hl(79, y, 29, y % 3 === 0 ? 's3' : y % 3 === 1 ? 's5' : 's4');
    for (let x = 81; x < 106; x += 6) { R(x, 60, 5, 3, 'u1'); px(x, 60, 'u3'); }
    R(92, 96, 5, 2, 's1');
    R(91, 44, 5, 5, 's0'); hl(92, 45, 3, 'white'); px(94, 46, 'white'); px(93, 47, 'white'); hl(92, 47, 3, 'white');
    // the office window, canopy and door
    k.win(43, 53, 26, 10, 's1', { mull: 2, sill: 's3' });
    k.canopy(41, 72, 30, 3, 'u1');
    k.door(46, 78, 20, 26, 'u1');
    k.lamp(37, 52); k.lamp(72, 52);
    // the cable reel, the charger, cones
    for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const d = Math.hypot(x, y); if (d <= 5.2) px(73 + x, 97 + y, d > 4.2 ? 'w1' : d > 2 ? (x + y < 0 ? 'ink2' : 's0') : 'w3'); }
    for (let y = -4; y <= 3; y += 2) hl(70, 97 + y, 6, 's1');
    px(73, 97, 'w4');
    R(38, 84, 5, 18, 's5'); hl(38, 84, 5, 'white'); vl(42, 84, 18, 's3'); R(39, 86, 3, 3, 'u2'); px(40, 87, 'g4'); vl(43, 90, 8, 'ink2'); hl(43, 98, 2, 'ink2');
    k.lit.push([39, 86, 3, 3, 0, P.s5]);
    for (const x of [2, 33]) { for (let i = 0; i < 6; i++) hl(x + 2 - Math.floor(i / 2), 96 + i, 1 + Math.floor(i / 2) * 2, i === 2 || i === 3 ? 'white' : 'y1'); hl(x - 1, 102, 7, 'y0'); }
    k.mass(1, 21, w - 2, 81);
    return { sign };
  },

  // Copperleaf Broadband: an office clad in copper going green at the seams, ribbon windows under sunshade fins, a
  // big dish and a small one on the roof with an equipment shelter and cable tray, a copper leaf by the sign, and at
  // the street a fibre cabinet with its riser running up the wall and a power pedestal.
  park_dish(k, w, h) {
    const { R, hl, vl, px } = k;
    k.roof(1, 18, w - 2, 13, 's1');
    // equipment shelter and its whip antenna
    R(46, 10, 22, 17, 's5'); hl(46, 10, 22, 'white'); vl(46, 10, 17, 'white'); vl(67, 10, 17, 's3'); hl(46, 26, 22, 's3');
    R(50, 15, 6, 11, 's3'); vl(50, 15, 11, 's4'); px(54, 20, 'y2'); R(59, 14, 6, 6, 's3'); for (let y = 15; y < 19; y++) hl(60, y, 4, y % 2 ? 's2' : 's4');
    vl(64, 3, 7, 's2'); px(64, 2, 'r2');
    if (k.snow) { hl(46, 9, 22, 'white'); hl(47, 8, 20, 'white'); }
    // cable tray from the dishes to the shelter
    R(24, 24, 22, 2, 's2'); for (let x = 25; x < 46; x += 3) px(x, 24, 's4'); R(68, 24, 18, 2, 's2'); for (let x = 69; x < 86; x += 3) px(x, 24, 's4');
    const dish = (cx, cy, rx, ry) => {
      R(cx - 1, cy + ry - 1, 3, 30 - (cy + ry), 's2'); vl(cx - 1, cy + ry - 1, 30 - (cy + ry), 's3'); R(cx - 4, 27, 9, 2, 's1'); hl(cx - 4, 27, 9, 's3');
      for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
        const d = (x / rx) ** 2 + (y / ry) ** 2; if (d > 1) continue;
        px(cx + x, cy + y, d > 0.8 ? (x + y < 0 ? 's4' : 's2') : (x + y < -rx * 0.6 ? 'white' : x + y > rx * 0.5 ? 's4' : 's5'));
      }
      for (let y = -ry + 2; y <= ry - 2; y++) for (let x = -rx + 2; x <= rx - 2; x++) { const d = (x / (rx - 2)) ** 2 + (y / (ry - 2)) ** 2; if (d <= 1 && x + y > 1 && d > 0.35) px(cx + x, cy + y, 's4'); }
      for (let i = 1; i < ry - 1; i++) px(cx + Math.round(i * 0.35), cy + ry - 1 - i, 's1');
      R(cx - 1, cy - 1, 3, 3, 's1'); px(cx - 1, cy - 1, 's3'); px(cx + 1, cy + 1, 'ink2');
    };
    dish(20, 11, 11, 10); dish(88, 15, 7, 6);
    // copper walls with a patina
    const cu = C('y0');
    R(1, 31, w - 2, 79, cu);
    for (let x = 1; x < w - 1; x += 8) { vl(x, 31, 79, shade(cu, 0.25)); vl(x + 1, 31, 79, 'y1'); vl(x + 7, 31, 79, 'w2'); }
    for (let y = 47; y < 110; y += 16) { hl(1, y, w - 2, 'w2'); hl(1, y + 1, w - 2, 'y1'); }
    for (let i = 0; i < 22; i++) { const x = 2 + Math.floor(hash(i, 9, 41) * (w - 4)), len = 2 + Math.floor(hash(i, 8, 41) * 7); vl(x, 34, len, i % 3 ? 't2' : 't3'); if (len > 4) px(x, 34 + len, 't1'); }
    R(1, 31, w - 2, 3, 'w1'); hl(1, 31, w - 2, 'w2'); k.cap(1, 31, w - 2); k.eave(1, 34, w - 2, 2);
    // ribbon windows under sunshade fins
    for (const y of [40, 56]) {
      R(3, y - 3, w - 6, 2, 's2'); hl(3, y - 3, w - 6, 's4'); for (let x = 4; x < w - 4; x += 2) px(x, y - 2, 's1'); k.cap(3, y - 3, w - 6);
      k.win(5, y, w - 10, 9, 'ink2', { mull: 7, sill: 'w1' });
    }
    // the copper leaf on a dark disc
    for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) if (Math.hypot(x, y) <= 7.3) px(20 + x, 76 + y, Math.hypot(x, y) > 6.4 ? 'w0' : 'w1');
    for (let i = 0; i < 10; i++) { const hw = Math.round(Math.sin((i + 0.5) / 10 * Math.PI) * 3.2); R(20 - hw + Math.floor(i / 3) - 2, 71 + i, hw * 2 + 1, 1, i < 4 ? 'y2' : 'y1'); }
    for (let i = 0; i < 9; i++) px(19 + Math.floor(i / 3) - 1, 72 + i, 'w2'); px(21, 81, 'w2'); px(22, 82, 'w2');
    const sign = { x: 32, y: 72, w: 64, h: 8, face: '#5c3830', text: '#fde2c8' };
    k.plate(sign, 'w0');
    // entrance
    k.canopy(36, 81, 40, 3, 's1');
    k.door(46, 86, 20, 26, 'w1', { full: true, frame: 'ink2' });
    k.win(18, 89, 22, 16, 'ink2', { mull: 1, sill: 'w1' });
    k.win(72, 89, 22, 16, 'ink2', { mull: 1, sill: 'w1' });
    k.lamp(41, 89); k.lamp(67, 89);
    // the fibre cabinet, its riser, a power pedestal
    vl(8, 36, 56, 's2'); vl(9, 36, 56, 's1'); for (let y = 40; y < 90; y += 10) hl(7, y, 4, 's0');
    R(2, 92, 12, 18, 'g1'); hl(2, 92, 12, 'g3'); vl(2, 92, 18, 'g2'); vl(13, 92, 18, 'g0'); hl(2, 109, 12, 'g0');
    for (let y = 95; y < 101; y += 2) hl(4, y, 8, 'g0'); R(4, 103, 8, 3, 'white'); hl(5, 104, 6, 's2'); px(11, 99, 'y2'); k.cap(2, 92, 12);
    R(99, 96, 10, 14, 's3'); hl(99, 96, 10, 's5'); vl(108, 96, 14, 's1'); R(101, 99, 6, 4, 's1'); R(102, 100, 4, 2, 'u4'); px(103, 105, 'y2'); k.cap(99, 96, 10);
    k.mass(1, 31, w - 2, 79);
    return { sign };
  },

  // Altamira Mobile: a glass office under a lattice mast. On the mast: sector antennas on two platforms, microwave
  // dishes, a cable ladder and red obstruction lights; on the roof: equipment cabinets. The facade is banded glass
  // between blue fins, the peak-and-signal mark on the top band, a glass canopy over the door, planters.
  park_mast(k, w, h) {
    const { R, hl, vl, px } = k;
    const cx = 48;
    // the mast: three legs (the back one faint), bracing every 7 rows
    for (let y = 4; y < 78; y++) {
      const half = Math.round(2 + (y - 4) * 0.1);
      px(cx - half, y, 's4'); px(cx + half, y, 's1'); if (y % 2) px(cx, y, 's2');
      if ((y - 4) % 7 === 0) hl(cx - half, y, half * 2 + 1, 's3');
      const t = (y - 4) % 7, hb = half;
      if (t > 0) { px(cx - hb + Math.round(t * hb * 2 / 7), y, 's2'); px(cx + hb - Math.round(t * hb * 2 / 7), y, 's2'); }
    }
    vl(cx + 1, 20, 56, 's0');                                      // cable ladder
    vl(cx, 0, 4, 's2'); R(cx - 1, 2, 3, 2, 'r2'); px(cx - 1, 2, 'r3'); k.lit.push([cx - 1, 2, 3, 2, 0, P.r1]);
    const sector = (y, len) => {
      for (const [dx, c1, c2] of [[-9, 's5', 's3'], [-1, 'white', 's4'], [7, 's4', 's2']]) { R(cx + dx, y, 3, len, c1); vl(cx + dx + 2, y, len, c2); hl(cx + dx, y + len - 1, 3, 's2'); }
      hl(cx - 10, y + len + 1, 21, 's2'); hl(cx - 10, y + len + 2, 21, 's0'); for (let x = cx - 10; x <= cx + 10; x += 4) px(x, y + len, 's2');
      if (k.snow) { hl(cx - 9, y - 1, 3, 'white'); hl(cx - 1, y - 1, 3, 'white'); hl(cx + 7, y - 1, 3, 'white'); }
    };
    sector(7, 12); sector(26, 9);
    const mw = (x, y) => { for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const d = Math.hypot(i, j); if (d <= 3.3) px(x + i, y + j, d > 2.4 ? (i + j < 0 ? 's5' : 's2') : (i + j < 0 ? 'white' : 's4')); } px(x, y, 's3'); };
    mw(cx - 11, 46); hl(cx - 8, 46, 4, 's1'); mw(cx + 11, 56); hl(cx + 5, 56, 4, 's1');
    for (const [x, y] of [[cx - 6, 40], [cx + 6, 40]]) { px(x, y, 'r2'); k.lit.push([x, y, 1, 1, 0, P.r1]); }
    // the roof and its cabinets
    k.roof(1, 74, w - 2, 12, 's1');
    for (const x of [8, 66]) { R(x, 76, 20, 8, 's4'); hl(x, 76, 20, 's5'); vl(x + 19, 76, 8, 's2'); for (let xx = x + 3; xx < x + 18; xx += 5) vl(xx, 77, 6, 's3'); if (k.snow) hl(x, 75, 20, 'white'); }
    R(cx - 10, 82, 21, 2, 's2'); px(88, 77, 's5'); px(88, 78, 's3');
    // the glass facade
    R(1, 86, w - 2, 88, 's5');
    R(1, 86, w - 2, 7, 'u1'); hl(1, 86, w - 2, 'u2'); hl(1, 92, w - 2, 'u0');
    for (let i = 0; i < 5; i++) hl(cx - i, 87 + i, i * 2 + 1, 'white');
    for (const r of [3, 5]) for (let a = -0.9; a <= 0.9; a += 0.15) px(Math.round(cx + 7 + Math.cos(a) * r), Math.round(89 + Math.sin(a) * r), 'u3');
    for (const y of [97, 112, 127]) { hl(1, y - 2, w - 2, 's4'); k.win(4, y, w - 8, 10, 's2', { mull: 9 }); hl(1, y + 12, w - 2, 's3'); }
    for (const x of [15, 31, 63, 79]) { R(x, 93, 2, 45, 'u2'); vl(x, 93, 45, 'u3'); vl(x + 1, 93, 45, 'u1'); }
    const sign = { x: 14, y: 140, w: 68, h: 8, face: '#1e2a4f', text: '#e8f4ff' };
    k.plate(sign, 's1');
    // the lobby
    k.win(4, 154, 28, 17, 's2', { mull: 1 });
    k.win(64, 154, 28, 17, 's2', { mull: 1 });
    R(26, 148, 44, 2, 'u3'); hl(26, 148, 44, 'u4'); hl(26, 150, 44, 's2'); k.cap(26, 148, 44); k.eave(27, 151, 42, 2);
    k.door(38, 150, 20, 26, 's2', { full: true, frame: 's1' });
    for (const x of [6, 76]) k.planter(x, 170, 14, 5, 's2');
    R(1, 174, w - 2, 1, 's3');
    k.mass(1, 86, w - 2, 88);
    return { sign };
  },

  // Wynmoor Community College: a red-brick hall with stone quoins, a cornice and balustrade, arched upper windows
  // and an oculus, a clock tower with a copper-green spire, louvred belfry and weathervane, a portico of fluted
  // columns with an open book in its pediment, college banners, globe lamps on the steps and ivy on the corner.
  park_college(k, w, h) {
    const { R, hl, vl, px } = k;
    const cx = 64;
    k.roof(1, 28, w - 2, 12, 's1');
    skylight(k, 10, 30, 10, 4); skylight(k, 108, 30, 10, 4); vent(k, 30, 31); vent(k, 94, 31);
    for (const [x0, x1] of [[1, cx - 14], [cx + 15, w - 1]]) { R(x0, 36, x1 - x0, 4, 'c4'); hl(x0, 36, x1 - x0, k.snow ? 'white' : 'white'); for (let x = x0 + 1; x < x1 - 1; x += 3) vl(x, 37, 2, 'c2'); }
    // the tower: weathervane, spire, belfry, clock stage, shaft
    vl(cx, 0, 4, 'ink2'); hl(cx - 3, 1, 7, 'ink2'); px(cx + 3, 0, 'ink2'); px(cx + 3, 2, 'ink2'); px(cx - 3, 0, 'ink2');
    for (let i = 0; i < 9; i++) { const half = 1 + Math.round(i * 1.45); R(cx - half, 3 + i, half * 2 + 1, 1, k.snow ? 'white' : 't1'); R(cx - half, 3 + i, half, 1, k.snow ? 'white' : 't2'); px(cx + half, 3 + i, k.snow ? 's4' : 't0'); if (!k.snow && i % 3 === 2) hl(cx - half, 3 + i, half * 2 + 1, 't0'); }
    R(cx - 15, 12, 31, 2, 'c4'); hl(cx - 15, 12, 31, 'white'); hl(cx - 15, 13, 31, 'c2');
    R(cx - 13, 14, 27, 8, 'c4'); vl(cx - 13, 14, 8, 'white'); vl(cx + 13, 14, 8, 'c2');
    for (const ox of [-10, -2, 6]) { R(cx + ox, 15, 5, 7, 'ink2'); px(cx + ox, 15, 'c4'); px(cx + ox + 4, 15, 'c4'); for (let y = 17; y < 22; y += 2) hl(cx + ox, y, 5, 's1'); }
    R(cx - 14, 22, 29, 2, 'c2'); hl(cx - 14, 22, 29, 'c4');
    R(cx - 13, 24, 27, 16, 'c3'); vl(cx - 13, 24, 16, 'c4'); vl(cx + 13, 24, 16, 'c1');
    for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const d = Math.hypot(x, y); if (d <= 6.4) px(cx + x, 30 + y, d > 5.4 ? (x + y < 0 ? 'y2' : 'y0') : 'white'); }
    for (const [x, y] of [[0, -4], [4, 0], [0, 4], [-4, 0]]) px(cx + x, 30 + y, 's2');
    vl(cx, 26, 4, 'ink2'); px(cx + 1, 30, 'ink2'); px(cx + 2, 29, 'ink2'); px(cx - 1, 30, 'ink2');
    k.lit.push([cx - 3, 26, 7, 2, 0, P.white], [cx - 4, 28, 9, 4, 0, P.white]);
    hl(cx - 13, 37, 27, 'c2');
    // facade: brick, quoins, cornice with dentils, balustrade
    k.brick(1, 40, w - 2, 94, 'r1', 'c1', 5);
    for (let y = 44; y < 128; y += 6) for (const x of [1, w - 7]) { const wide = (y / 6) % 2 ? 6 : 4; const qx = x === 1 ? 1 : w - 1 - wide; R(qx, y, wide, 5, 'c4'); hl(qx, y, wide, 'white'); hl(qx, y + 4, wide, 'c2'); }
    R(1, 40, w - 2, 3, 'c4'); hl(1, 40, w - 2, 'white'); hl(1, 42, w - 2, 'c2');
    for (let x = 2; x < w - 2; x += 3) px(x, 43, 'c3'); k.eave(1, 44, w - 2, 2);
    // upper windows: arched, with keystones, and the oculus
    for (const x of [9, 25, 41, 75, 91, 107]) k.win(x, 47, 12, 14, 'c4', { arch: true, mull: 'v', sill: 'c4', key: 'c4' });
    for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const d = Math.hypot(x, y); if (d <= 6.3) px(cx + x, 54 + y, d > 5 ? 'c4' : d > 4.2 ? 'u0' : (x + y < -1 ? 'u2' : 'u1')); }
    vl(cx, 50, 9, 'c4'); hl(cx - 4, 54, 9, 'c4'); px(cx + 2, 51, 'u4');
    k.lit.push([cx - 3, 51, 3, 3, 0, P.c4], [cx + 1, 51, 3, 3, 0, P.c4], [cx - 3, 55, 3, 3, 0, P.c4], [cx + 1, 55, 3, 3, 0, P.c4]);
    const sign = { x: 24, y: 64, w: 80, h: 7, face: '#1e2a4f', text: '#f4f1e8' };
    k.plate(sign, 'c3');
    R(1, 74, w - 2, 2, 'c4'); hl(1, 74, w - 2, 'white'); hl(1, 76, w - 2, 'c1');
    // ground windows
    for (const x of [8, 22, 94, 108]) k.win(x, 87, 11, 19, 'c4', { mull: 'cross', sill: 'c4', lintel: 'c3', key: 'c4' });
    // the portico
    R(38, 88, 52, 40, sh('r1', -0.25));
    k.eave(38, 88, 52, 4);
    for (let i = 0; i < 10; i++) { const half = Math.round(26 * (i + 1) / 10); R(cx - half, 76 + i, half * 2, 1, 'c3'); px(cx - half, 76 + i, k.snow ? 'white' : 'c4'); px(cx - half + 1, 76 + i, k.snow ? 'white' : 'c4'); px(cx + half - 1, 76 + i, 'c1'); }
    R(36, 86, 56, 3, 'c4'); hl(36, 86, 56, 'white'); hl(36, 88, 56, 'c1');
    hl(cx - 4, 81, 4, 'white'); hl(cx + 1, 81, 4, 'white'); hl(cx - 4, 82, 9, 'c4'); px(cx, 81, 'c1'); hl(cx - 3, 83, 7, 'c1');
    k.win(54, 94, 20, 10, 'c4', { arch: true, mull: 'v' });
    vl(cx, 89, 3, 'ink2'); R(cx - 1, 92, 3, 3, 'ink2'); px(cx, 93, 'y3'); k.lit.push([cx, 93, 1, 1, 0, P.ink2]);
    k.door(52, 106, 24, 30, 'u0', { frame: 'ink2' });
    for (const x of [40, 46, 78, 84]) {
      R(x, 90, 4, 37, 'c4'); vl(x, 90, 37, 'white'); vl(x + 3, 90, 37, 'c2'); vl(x + 2, 92, 33, 'c3');
      R(x - 1, 89, 6, 2, 'c4'); hl(x - 1, 89, 6, 'white'); R(x - 1, 125, 6, 2, 'c3'); hl(x - 1, 126, 6, 'c2');
    }
    // banners
    for (const x of [33, 90]) {
      hl(x - 1, 77, 7, 'ink2'); px(x - 1, 78, 'ink2');
      R(x, 78, 5, 16, 'u1'); vl(x, 78, 16, 'u2'); vl(x + 4, 78, 16, 'u0'); R(x, 80, 5, 2, 'y2');
      px(x + 1, 85, 'white'); px(x + 3, 85, 'white'); px(x + 1, 86, 'white'); px(x + 2, 86, 'white'); px(x + 3, 86, 'white');
      px(x, 94, 'u1'); px(x + 4, 94, 'u1'); px(x + 2, 94, 'u0');
    }
    // plinth, steps, lamps
    R(1, 128, w - 2, 6, 'c2'); hl(1, 128, w - 2, 'c3'); hl(1, 133, w - 2, 'c1');
    k.steps(38, 128, 52, 4, 'c3', 1);
    k.globe(33, 112, 14); k.globe(95, 112, 14);
    // ivy up the left corner
    for (let i = 0; i < 70; i++) { const y = 98 + Math.floor(hash(i, 3, 51) * 30), x = 1 + Math.floor(hash(i, 4, 51) * (6 + (y - 98) / 5)); px(x, y, hash(i, 5, 51) < 0.4 ? 'g1' : hash(i, 5, 51) < 0.8 ? 'g2' : 'g3'); }
    k.mass(1, 40, w - 2, 94);
    return { sign };
  },

  // Brookhollow Unified School District: an orange-red brick schoolhouse under a hipped slate roof with two
  // chimneys and a white bell cupola, tall many-paned windows, an oculus, a date stone, an arched stone entrance
  // with a fanlight, a bike rack with two bikes and a bench by the door.
  park_school(k, w, h) {
    const { R, hl, vl, px } = k;
    const cx = 56;
    k.slope(1, 12, w - 2, 17, 's1', 30, 8);
    // chimneys
    for (const x of [22, 84]) { k.brick(x, 4, 7, 14, 'r2', 'c1', x); R(x - 1, 3, 9, 2, 'c3'); hl(x - 1, 3, 9, k.snow ? 'white' : 'c4'); R(x + 1, 2, 5, 1, 'ink2'); vl(x + 6, 5, 13, 'r1'); }
    // the cupola: finial, cap, open belfry with the bell, a louvred base
    vl(cx, 0, 3, 'y1'); px(cx, 0, 'y2');
    for (let i = 0; i < 7; i++) { const half = 1 + i; R(cx - half, 3 + i, half * 2 + 1, 1, k.snow ? 'white' : i % 3 === 2 ? 't0' : 't1'); px(cx - half, 3 + i, k.snow ? 'white' : 't2'); }
    R(cx - 9, 10, 19, 2, 'c4'); hl(cx - 9, 10, 19, 'white');
    R(cx - 8, 12, 17, 9, 'white'); R(cx - 5, 13, 11, 8, 'ink2'); vl(cx - 8, 12, 9, 'white'); vl(cx + 8, 12, 9, 'c3');
    hl(cx - 3, 13, 7, 's1'); R(cx - 2, 14, 5, 2, 'y1'); R(cx - 3, 16, 7, 2, 'y1'); hl(cx - 4, 18, 9, 'y0'); px(cx - 2, 14, 'y3'); px(cx - 3, 16, 'y2'); px(cx, 19, 'w1');
    R(cx - 9, 21, 19, 6, 'c4'); hl(cx - 9, 21, 19, 'white'); for (let x = cx - 7; x < cx + 8; x += 3) vl(x, 22, 4, 'c2'); vl(cx + 9, 21, 6, 'c2');
    // walls
    k.brick(1, 29, w - 2, 97, 'r2', 'c2', 9);
    R(1, 28, w - 2, 3, 'c4'); hl(1, 28, w - 2, 'white'); hl(1, 30, w - 2, 'c2'); k.eave(1, 31, w - 2, 3);
    k.downspout(2, 31, 94, 's2'); k.downspout(108, 31, 94, 's2');
    const tall = (x, y, hh) => k.win(x, y, 12, hh, 'white', { mull: 'grid', sill: 'c3', lintel: 'c3', key: 'c4' });
    for (const x of [9, 25, 75, 91]) { tall(x, 37, 17); tall(x, 73, 19); }
    // oculus
    for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const d = Math.hypot(x, y); if (d <= 6.4) px(cx + x, 43 + y, d > 5.2 ? 'c3' : d > 4.4 ? 'white' : (x + y < -1 ? 'u2' : 'u1')); }
    vl(cx, 39, 9, 'white'); hl(cx - 4, 43, 9, 'white'); px(cx + 2, 40, 'u4');
    k.lit.push([cx - 3, 40, 3, 3, 0, P.white], [cx + 1, 40, 3, 3, 0, P.white], [cx - 3, 44, 3, 3, 0, P.white], [cx + 1, 44, 3, 3, 0, P.white]);
    const sign = { x: 24, y: 56, w: 64, h: 7, face: '#f3ecdc', text: '#3a1f1a' };
    k.plate(sign, 'c2');
    // the date stone
    R(47, 66, 18, 7, 'c3'); hl(47, 66, 18, 'c4'); hl(47, 72, 18, 'c1');
    const G = { 1: ['010', '110', '010', '111'], 9: ['111', '101', '111', '001'], 2: ['111', '001', '110', '111'], 8: ['111', '111', '101', '111'] };
    [1, 9, 2, 8].forEach((d, i) => G[d].forEach((row, j) => [...row].forEach((b, x) => { if (b === '1') px(49 + i * 4 + x, 68 + j, 'w1'); })));
    R(1, 94, w - 2, 2, 'c3'); hl(1, 94, w - 2, 'c4');
    // the entrance: a stone arch, fanlight, door, lamps
    for (let j = 0; j <= 14; j++) for (let i = -14; i <= 14; i++) { const d = Math.hypot(i, 14 - j); if (d <= 14.5 && d > 10.5) px(cx + i, 86 + j, (Math.floor(Math.atan2(14 - j, i) * 4) % 2) ? 'c3' : 'c4'); }
    R(cx - 2, 85, 5, 5, 'c4'); hl(cx - 2, 85, 5, 'white'); vl(cx + 2, 85, 5, 'c2');
    k.win(46, 91, 20, 9, 'c4', { arch: true, mull: 'v' });
    R(42, 100, 4, 28, 'c3'); vl(42, 100, 28, 'c4'); R(66, 100, 4, 28, 'c3'); vl(69, 100, 28, 'c1');
    k.door(46, 100, 20, 28, 'g1', { frame: 'ink2' });
    k.steps(44, 122, 24, 3, 'c3', 1);
    k.lamp(36, 102); k.lamp(72, 102);
    // the bike rack and bench
    for (const x of [6, 16, 26]) { vl(x, 116, 9, 's2'); vl(x + 5, 116, 9, 's2'); hl(x, 115, 6, 's3'); }
    k.bike(5, 117, 'u2'); k.bike(19, 117, 'r3');
    k.bench(80, 118, 16);
    k.planter(99, 120, 9, 5, 'c1');
    k.mass(1, 29, w - 2, 97);
    return { sign };
  },
};

// ------------------------------------------------------------------ props
const PROPS = {
  // a box truck backed into the bay: we see its rear doors, the cab beyond
  truck_v(ctx, w, h) {
    const R = (x, y, ww, hh, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, ww, hh); };
    ctx.globalAlpha = 0.25; R(2, h - 3, w - 3, 3, '#141020'); ctx.globalAlpha = 1;
    R(4, 1, w - 8, 10, '#c0463a'); R(6, 2, w - 12, 4, GLASS); R(6, 2, 3, 1, GLASS_L);   // the cab, seen over the box
    R(1, 10, w - 2, h - 14, '#efedf4'); R(1, 10, w - 2, 2, '#ffffff');                  // the box roof
    R(1, 18, w - 2, 3, '#c0463a');
    R(2, h - 18, w - 4, 12, '#d9d6de'); for (let x = 4; x < w - 4; x += 3) R(x, h - 17, 1, 10, '#b9b6c6'); // rear roll door
    R(1, h - 6, w - 2, 3, '#3b3d4c'); R(2, h - 6, 3, 2, '#d8434a'); R(w - 5, h - 6, 3, 2, '#d8434a');
    R(3, h - 3, 5, 2, INK); R(w - 8, h - 3, 5, 2, INK);
    outline(ctx, w, h);
  },
  // the same truck from the side, cab to the right
  truck_h(ctx, w, h) {
    const R = (x, y, ww, hh, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, ww, hh); };
    ctx.globalAlpha = 0.25; R(3, h - 3, w - 4, 3, '#141020'); ctx.globalAlpha = 1;
    R(1, 2, 34, 22, '#efedf4'); R(1, 2, 34, 2, '#ffffff'); R(1, 14, 34, 3, '#c0463a');
    R(4, 7, 26, 5, '#d9d6de'); R(5, 8, 3, 3, '#c0463a'); R(9, 9, 18, 1, '#c0463a');      // the livery
    R(35, 8, 15, 16, '#c0463a'); R(35, 8, 15, 2, '#e06e5a'); R(42, 10, 7, 6, GLASS); R(43, 10, 2, 2, GLASS_L);
    R(48, 19, 2, 2, '#fff2c4');
    R(1, 23, 49, 2, '#3b3d4c');
    for (const x of [6, 22, 40]) { R(x, 22, 7, 7, INK); R(x + 2, 24, 3, 3, '#8d8ba0'); }
    outline(ctx, w, h);
  },
  // the tower of a wind turbine; the blades turn on their own sprite (turbineBlades)
  turbine(ctx, w, h) {
    const R = (x, y, ww, hh, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, ww, hh); };
    ctx.globalAlpha = 0.25; R(8, h - 4, 26, 4, '#141020'); ctx.globalAlpha = 1;
    const cx = w / 2;
    for (let y = 14; y < h - 4; y++) { const half = 2 + Math.round((y - 14) * 0.035); R(cx - half, y, half * 2, 1, '#f4f1e8'); R(cx + half - 1, y, 1, 1, '#c9c6d4'); }
    R(cx - 7, 8, 16, 8, '#efedf4'); R(cx - 7, 8, 16, 2, '#ffffff'); R(cx + 7, 10, 3, 4, '#c9c6d4'); // nacelle
    R(cx - 8, h - 6, 16, 4, '#9c99a8'); R(cx - 8, h - 6, 16, 1, '#c9c6d4');
    R(cx - 2, h - 20, 4, 8, '#8d8ba0');                                                  // the door
    outline(ctx, w, h);
  },
  pallets(ctx, w, h) {
    const R = (x, y, ww, hh, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, ww, hh); };
    R(1, 11, w - 2, 4, '#a5814a'); for (let x = 2; x < w - 2; x += 5) R(x, 12, 3, 3, '#6e542c');
    R(3, 2, 10, 9, '#c9a66b'); R(3, 2, 10, 1, '#e0c48a'); R(7, 2, 2, 9, '#a5814a');
    R(13, 5, 7, 6, '#b88f52'); R(13, 5, 7, 1, '#d8b070');
    outline(ctx, w, h);
  },
  bollard(ctx, w, h) {
    const R = (x, y, ww, hh, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, ww, hh); };
    R(1, 1, 6, 8, '#3b3d4c'); R(2, 2, 4, 2, '#5a5c6b'); R(0, 3, 8, 2, '#2a2a36');
    outline(ctx, w, h);
  },
  rail_post(ctx, w, h) {
    const R = (x, y, ww, hh, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, ww, hh); };
    R(0, 3, w, 1, '#8a5232'); R(1, 2, 2, 7, '#6e4a30'); R(w - 3, 2, 2, 7, '#6e4a30');
  },
};
// Turbine blades: three, round a hub, on a square sprite the scene spins.
function drawBlades(ctx, s) {
  const c = s / 2;
  for (let k = 0; k < 3; k++) {
    const a = -Math.PI / 2 + k * (Math.PI * 2 / 3);
    for (let r = 2; r < c - 1; r++) {
      const half = r < 6 ? 1.6 : Math.max(0.6, 1.8 - (r - 6) * 0.06);
      const x = c + Math.cos(a) * r, y = c + Math.sin(a) * r, nx = -Math.sin(a), ny = Math.cos(a);
      for (let t = -half; t <= half; t += 0.5) { ctx.fillStyle = t > 0.4 ? '#c9c6d4' : '#fbfaff'; ctx.fillRect(Math.round(x + nx * t), Math.round(y + ny * t), 1, 1); }
    }
  }
  ctx.fillStyle = '#e9e7f0'; ctx.fillRect(c - 2, c - 2, 4, 4); ctx.fillStyle = '#9c99a8'; ctx.fillRect(c - 1, c - 1, 2, 2);
}

// ------------------------------------------------------------------ the atlas
const PAD = 2;
let atlas = null; // { canvas, frames: name -> {x,y,w,h,...} }
function drawAtlas(snow) {
  const items = [];
  for (const [name, m] of Object.entries(PARK_BUILDING_META)) {
    const draw = BUILD[name]; if (!draw || BLD[name]) continue; // the 3D buildings (world/bld3d.js) have their own art
    const [c, ctx] = makeCanvas(m.w, m.h), k = kit(ctx, snow);
    k.shadow(m.w, m.h);
    const { sign } = draw(k, m.w, m.h);
    outline(ctx, m.w, m.h);
    const [lc, lctx] = makeCanvas(m.w, m.h);
    for (const [x, y, w, h, mull, frame] of k.lit) {
      lctx.fillStyle = LIT; lctx.fillRect(x, y, w, h); lctx.fillStyle = LIT_D; lctx.fillRect(x, y + h - 2, w, 2);
      if (mull) { lctx.fillStyle = frame; for (let xx = x + Math.round(w / (mull + 1)); xx < x + w - 1; xx += Math.round(w / (mull + 1))) lctx.fillRect(xx, y, 1, h); }
    }
    const [dx, dy, dw, dh] = m.door, [fx, fy, fw, fh] = m.fp;
    items.push({ name, canvas: c, meta: { w: m.w, h: m.h, door: { x: dx, y: dy, w: dw, h: dh }, footprint: { x: fx, y: fy, w: fw, h: fh }, sign, windows_lit: name + '_lit' } });
    items.push({ name: name + '_lit', canvas: lc, meta: { w: m.w, h: m.h, overlay_for: name } });
  }
  for (const [name, m] of Object.entries(PARK_PROP_META)) {
    const draw = PROPS[name]; if (!draw) continue;
    const [c, ctx] = makeCanvas(m.w, m.h); draw(ctx, m.w, m.h);
    items.push({ name, canvas: c, meta: { w: m.w, h: m.h, anchor: m.a, collide: { x: m.c[0], y: m.c[1], w: m.c[2], h: m.c[3] } } });
  }
  { const s = 64; const [c, ctx] = makeCanvas(s, s); drawBlades(ctx, s); items.push({ name: 'turbine_blades', canvas: c, meta: { w: s, h: s } }); }
  // shelf packing
  const width = 1024; let x = 0, y = 0, row = 0;
  for (const it of items) {
    if (x + it.meta.w > width) { x = 0; y += row + PAD; row = 0; }
    it.x = x; it.y = y; x += it.meta.w + PAD; row = Math.max(row, it.meta.h);
  }
  const [canvas, ctx] = makeCanvas(width, y + row);
  const frames = {};
  for (const it of items) { ctx.drawImage(it.canvas, it.x, it.y); frames[it.name] = { x: it.x, y: it.y, ...it.meta }; }
  return { canvas, frames };
}

// Make the park's texture and register its frames with the world's atlases (once per game).
export function ensureParkArt(scene, season = 'summer') {
  const T = scene.textures, snow = season === 'winter';
  if (atlas && T.exists('park_art')) { applyParkSeason(scene, season); return; }
  atlas = drawAtlas(snow); atlas.snow = snow;
  const tex = T.addCanvas('park_art', atlas.canvas);
  for (const [name, f] of Object.entries(atlas.frames)) {
    tex.add(name, 0, f.x, f.y, f.w, f.h);
    const kind = BUILD[name] || f.overlay_for ? 'buildings' : 'props';
    A.frames[kind] = A.frames[kind] || {};
    A.frames[kind][name] = { key: 'park_art', frame: name, meta: f, placeholder: false };
  }
}
// Snow on the roofs in winter: redraw the canvas in place (same layout), so every image updates.
export function applyParkSeason(scene, season) {
  const snow = season === 'winter';
  if (!atlas || atlas.snow === snow || !scene.textures.exists('park_art')) return;
  const next = drawAtlas(snow);
  const tex = scene.textures.get('park_art');
  const ctx = tex.getSourceImage().getContext('2d');
  ctx.clearRect(0, 0, next.canvas.width, next.canvas.height); ctx.drawImage(next.canvas, 0, 0);
  tex.refresh?.();
  atlas.snow = snow;
}

// ------------------------------------------------------------------ the harbour's life
// Boats moored at the marina and one sailing slowly across, gulls wheeling over the water, glints on it, and a
// railing along the boardwalk's edge. Returns an object the scene updates each frame.
export class Harbour {
  constructor(scene, park, { nightDepth = 9000 } = {}) {
    this.scene = scene; this.park = park;
    const T = 16, W = park.W, H = park.H;
    const tex = (key, w, h, draw) => { if (!scene.textures.exists(key)) { const [c, ctx] = makeCanvas(w, h); draw(ctx); scene.textures.addCanvas(key, c); } return key; };
    const R = (ctx) => (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
    const sail = tex('park_sailboat', 30, 34, (ctx) => {
      const r = R(ctx);
      for (let i = 0; i < 22; i++) r(15 - Math.round(i * 0.45), 2 + i, Math.round(i * 0.45), 1, '#fbfaff'); // mainsail
      for (let i = 0; i < 16; i++) r(16, 8 + i, Math.round(i * 0.55), 1, '#f2c14e');                       // jib
      r(15, 1, 1, 26, '#6e4a30');
      for (let y = 26; y < 33; y++) { const k = (y - 26) / 7; r(Math.round(2 + k * 4), y, Math.round(26 - k * 8), 1, y < 28 ? '#f4f1e8' : '#2b4a7a'); }
      outline(ctx, 30, 34);
    });
    const motor = tex('park_motorboat', 26, 14, (ctx) => {
      const r = R(ctx);
      for (let y = 6; y < 13; y++) { const k = (y - 6) / 6; r(Math.round(1 + k * 3), y, Math.round(24 - k * 7), 1, y < 8 ? '#f4f1e8' : '#c0463a'); }
      r(9, 2, 9, 5, '#efedf4'); r(10, 3, 4, 2, GLASS); r(15, 3, 2, 2, GLASS_L);
      outline(ctx, 26, 14);
    });
    tex('park_gull', 9, 5, (ctx) => { const r = R(ctx); r(0, 1, 3, 1, '#fbfaff'); r(3, 2, 3, 1, '#fbfaff'); r(6, 1, 3, 1, '#fbfaff'); r(1, 0, 1, 1, '#9c99a8'); r(7, 0, 1, 1, '#9c99a8'); r(4, 2, 1, 1, '#f2c14e'); });
    tex('park_gull2', 9, 5, (ctx) => { const r = R(ctx); r(0, 3, 3, 1, '#fbfaff'); r(3, 2, 3, 1, '#fbfaff'); r(6, 3, 3, 1, '#fbfaff'); r(4, 2, 1, 1, '#f2c14e'); });
    const m = park.marina, pierY0 = (H - 3) * T;
    // where each boat floats comes from parkmap.js harbourBoats, which the park test checks is all water
    this.boats = harbourBoats(park).map(b => scene.add.image(b.x, b.y, b.kind === 'motor' ? motor : sail).setOrigin(0.5, 1).setDepth(b.y).setFlipX(b.kind === 'motor'));
    this.cruiser = this.boats[2]; this.cruiseT = 0;
    if (!world.reducedMotion) this.boats.forEach((b, i) => scene.tweens.add({ targets: b, y: '+=2', duration: 1500 + i * 230, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }));
    // the railing along the water's edge and posts on the pier (flat art, just above the ground)
    const g = scene.add.graphics().setDepth(-9.4);
    for (let x = 0; x < W - 2; x++) {
      const y = park.ground.findIndex((row, yy) => yy > 30 && row[x].startsWith('water'));
      if (y < 0 || (x >= m.x0 && x <= m.x1)) continue;
      g.fillStyle(0x6e4a30, 1).fillRect(x * T, y * T - 3, T, 2);
      g.fillStyle(0x8a5232, 1).fillRect(x * T, y * T - 3, T, 1);
      g.fillStyle(0x5a3a26, 1).fillRect(x * T + 2, y * T - 6, 2, 5);
      if (park.ground[y - 1]?.[x + 1]?.startsWith('water')) g.fillStyle(0x5a3a26, 1).fillRect(x * T + 14, y * T - 6, 2, 5);
    }
    for (let y = Math.round(pierY0 / T) - 4; y <= H - 3; y += 2) { g.fillStyle(0x3b3d4c, 1).fillRect(m.x0 * T, y * T + 6, 3, 4).fillRect((m.x1 + 1) * T - 3, y * T + 6, 3, 4); }
    this.glints = scene.add.graphics().setDepth(-7);
    this.spots = [];
    for (let i = 0; i < 22; i++) { const x = 2 + (i * 7) % (W - 4), y = 43 + (i * 5) % 6; if (park.ground[y]?.[x]?.startsWith('water')) this.spots.push([x, y]); }
    this.gulls = [0, 1, 2].map(() => scene.add.image(-50, -50, 'park_gull').setDepth(nightDepth - 1).setVisible(false));
    this.gullT = 2000; this.t = 0; this.tick = 0;
    this.draw();
  }
  draw() {
    const g = this.glints, T = 16; g.clear(); g.fillStyle(0xd8f0ff, 0.55);
    this.spots.forEach(([x, y], i) => { const s = Math.sin(this.t / 700 + i * 1.7); if (s > 0.2) g.fillRect(x * T + 3 + Math.round(s * 3), y * T + 6, 5, 1); });
  }
  update(dt) {
    if (world.reducedMotion) return;
    this.t += dt * 1000;
    if ((this.tick += dt) > 0.15) { this.tick = 0; this.draw(); }
    // one boat sails slowly east and comes round again from the west
    const b = this.cruiser, W = this.park.W * 16;
    b.x += dt * 9; if (b.x > W + 30) b.x = -30;
    // gulls: a few wheel across over the water now and then
    this.gullT -= dt * 1000;
    const cam = this.scene.cameras.main, v = cam.worldView;
    if (this.gullT <= 0 && !this.gullsOut) {
      this.gullT = 9000 + Math.random() * 9000; this.gullsOut = true;
      const fromLeft = Math.random() < 0.5, y0 = v.y + 20 + Math.random() * v.height * 0.5;
      this.gulls.forEach((gl, i) => {
        gl.setVisible(true).setPosition(fromLeft ? v.x - 20 - i * 14 : v.right + 20 + i * 14, y0 + i * 9).setFlipX(!fromLeft);
        this.scene.tweens.add({ targets: gl, x: fromLeft ? v.right + 60 : v.x - 60, y: gl.y + Phaser.Math.Between(-40, 30), duration: 7000 + i * 400, ease: 'Sine.easeInOut',
          onComplete: () => { gl.setVisible(false); if (i === 2) this.gullsOut = false; } });
      });
    }
    if (this.gullsOut) { const fl = Math.floor(this.t / 220) % 2 ? 'park_gull' : 'park_gull2'; this.gulls.forEach(gl => gl.setTexture(fl)); }
  }
  parts() { return [...this.boats, this.glints, ...this.gulls]; }
}

// The turbine's blades: a sprite on the nacelle that turns slowly (still with reduced motion).
export function addTurbineBlades(scene, prop, nightDepth = 9000) {
  const m = PARK_PROP_META.turbine, top = prop.y - m.a[1] * m.h;
  const b = scene.add.image(prop.x, top + 12, 'park_art', 'turbine_blades').setDepth(prop.y + 1);
  if (!world.reducedMotion) scene.tweens.add({ targets: b, angle: 360, duration: 7000, repeat: -1 });
  const light = scene.add.image(prop.x, top + 9, 'fx_glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xff6a5a).setScale(0.2).setDepth(nightDepth + 1).setAlpha(0);
  return { blades: b, light };
}
