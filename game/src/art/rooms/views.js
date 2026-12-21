// What each company's windows and cutaway show (docs/BUILDINGS_PLAN.md). See rooms/index.js for the shape.
// Every company gets: the facade of its own building on the band above the room and the side walls, a logo mark, a
// view through its windows of what lies outside (a strip of the district: rooftops, the harbour, hills, the quad),
// a backdrop of the district's real surroundings behind the building, its own grounds either side (neighbours, a car
// park, a quay, a school yard), and the street in front paved like its district (setts, limestone, mint-jointed
// stone, warm brick, dark setts, boardwalk), with a rooftop that matches the building outside.
// Everything here is drawn in palette colours with one light from the upper left; distant things fade into the sky
// by day and go to dark silhouettes with lit windows at night.
import { PALETTE as P } from '../palette.js';
import { signLines, textWidth } from '../../world/pixelfont.js';
import { hashStr, hash2, mulberry32, hexToRgb } from '../../world/util.js';

const INK = P.ink;
const NIGHT_INK = '#0f1226';
const ROOM_W = 192, ROOM_H = 160, RX0 = -96, RX1 = 288, HZ = 92, ROOF = -40, EX0 = -304, EXW = 800, EY0 = -160;
const DOOR_X0 = 88;

// ---------------------------------------------------------------- colour
const hex2 = (n) => n.toString(16).padStart(2, '0');
const MIXC = new Map();
function mix(a, b, t) {
  t = t <= 0 ? 0 : t >= 1 ? 1 : Math.round(t * 64) / 64;
  if (t === 0) return a; if (t === 1) return b;
  let ma = MIXC.get(a); if (!ma) MIXC.set(a, ma = new Map());
  let mb = ma.get(b); if (!mb) ma.set(b, mb = new Map());
  let v = mb.get(t);
  if (!v) { const A = hexToRgb(a), B = hexToRgb(b); v = '#' + A.map((q, i) => hex2(Math.round(q + (B[i] - q) * t))).join(''); mb.set(t, v); }
  return v;
}
const lighten = (c, t = 0.3) => mix(c, P.white, t), darken = (c, t = 0.3) => mix(c, INK, t);
// distance (d 0 near .. 1 far) fades a colour into the haze by day; at night everything goes to a dark silhouette
// that keeps a little of its colour, the far things lifted toward the night sky
function toneFn(s) {
  const cache = new Map();
  return (c, d = 0) => {
    let m = cache.get(c); if (!m) cache.set(c, m = new Map());
    let v = m.get(d); if (v) return v;
    const day = d ? mix(c, s.low, Math.min(1, d * 0.55)) : c;
    if (s.night <= 0) v = day;
    else { const nc = mix(mix(c, NIGHT_INK, 0.7), s.mid, Math.min(1, d * 0.42)); v = mix(day, nc, s.night); }
    m.set(d, v); TONED.add(v);
    return v;
  };
}
const LITS = [P.y2, P.y3, P.y2, mix(P.y1, P.y2, 0.5)];
// colours already adjusted for the night (so a dimming pen leaves them alone), and lights that stay bright
const TONED = new Set(), KEEP = new Set([...LITS, P.y3, P.y2, P.r3, P.g4, INK]);
const nm = (c, k) => { const v = mix(c, NIGHT_INK, k); TONED.add(v); return v; };

// ---------------------------------------------------------------- pens
// A pen draws in room coordinates (backdrop, grounds, front) or in a window pane's own coordinates (window), so the
// same little drawings work in both. r(c, x, y, w, h) fills; tone(c, d) fades with distance and night; lit(k) says
// whether a window with random draw k is lit (the same draws by day and night, so nothing jumps between buckets).
// dim: a pen for the grounds, which darkens at night every colour that was not already toned for it (lights stay lit)
function bpen(ctx, env, tag = '', dim = false) {
  const { X, Y } = env, s = env.sky, dk = dim && s.night > 0.45 ? 0.42 * s.night : 0;
  const D = dk ? (c) => (TONED.has(c) || KEEP.has(c) ? c : nm(c, dk)) : (c) => c;
  return {
    ctx, env, s, n: s.night, night: env.night, win: false,
    r(c, x, y, w = 1, h = 1) { if (w > 0 && h > 0) { ctx.fillStyle = D(c); ctx.fillRect(X(x), Y(y), w, h); } },
    a(c, alpha, x, y, w = 1, h = 1) { ctx.globalAlpha = alpha; ctx.fillStyle = D(c); ctx.fillRect(X(x), Y(y), w, h); ctx.globalAlpha = 1; },
    // an opaque block filled pixel by pixel in one putImageData (fn gets room coordinates, returns '#rrggbb')
    fill(x0, y0, w, h, fn) {
      const cx0 = Math.max(0, X(x0)), cy0 = Math.max(0, Y(y0)), cx1 = Math.min(EXW, X(x0) + w), cy1 = Math.min(env.EXH, Y(y0) + h);
      const W = cx1 - cx0, H = cy1 - cy0; if (W <= 0 || H <= 0) return;
      const img = ctx.createImageData(W, H), d = img.data;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const c = D(fn(cx0 + x + EX0, cy0 + y + EY0)); let v = RGBS.get(c); if (!v) { v = hexToRgb(c); RGBS.set(c, v); }
        const i = (y * W + x) * 4; d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; d[i + 3] = 255;
      }
      ctx.putImageData(img, cx0, cy0);
    },
    tone: toneFn(s),
    lit(k, p = 0.4) { return s.night > 0.45 && k < p; },
    rnd: mulberry32(hashStr(String(env.id) + tag)),
  };
}
const RGBS = new Map();
function wpen(ctx, K, g, id) {
  const s = K.skyColors(g.dark);
  const clip = (c, x, y, w, h) => {
    const x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.min(g.w, x + w), y1 = Math.min(g.h, y + h);
    if (x1 > x0 && y1 > y0) { ctx.fillStyle = c; ctx.fillRect(g.x + x0, g.y + y0, x1 - x0, y1 - y0); }
  };
  return {
    ctx, s, n: s.night, night: g.night, win: true, w: g.w, h: g.h, wx: g.wx, tall: g.h > 15,
    hy: g.h > 15 ? 14 : 7,                                // the horizon inside the pane
    r(c, x, y, w = 1, h = 1) { clip(c, x, y, w, h); },
    a(c, alpha, x, y, w = 1, h = 1) { ctx.globalAlpha = alpha; clip(c, x, y, w, h); ctx.globalAlpha = 1; },
    tone: toneFn(s),
    lit(k, p = 0.4) { return s.night > 0.45 && k < p; },
    rnd: mulberry32((hashStr(String(id)) ^ Math.imul((g.wx | 0) + 500, 2654435761) ^ g.seed) >>> 0),
  };
}

// ---------------------------------------------------------------- sky helpers
// The exterior's sky, pixel for pixel as interiors.js paints it, so a strip can be repainted (to clear the default
// rooftop clutter and redraw the company's own roof).
function skyStrip(p, x0, y0, w, h) {
  const s = p.s;
  for (let y = y0; y < y0 + h; y++) {
    const t = (y - EY0) / (HZ - EY0);
    const a = t < 0.55 ? s.top : s.mid, b = t < 0.55 ? s.mid : s.low, k = t < 0.55 ? t / 0.55 : (t - 0.55) / 0.45;
    if (k + 0.12 <= 0.5) p.r(a, x0, y, w, 1);
    else if (k - 0.12 > 0.5) p.r(b, x0, y, w, 1);
    else for (let x = x0; x < x0 + w; x++) p.r(((x + y) & 1) ? (k + 0.12 > 0.5 ? b : a) : (k - 0.12 > 0.5 ? b : a), x, y);
  }
}
function stars(p, x0, x1, y0, y1, count, seed) {
  if (p.n < 0.45) return;
  const rnd = mulberry32(seed);
  for (let i = 0; i < count; i++) {
    const x = x0 + ((rnd() * (x1 - x0)) | 0), y = y0 + ((rnd() * (y1 - y0)) | 0), k = rnd();
    p.r(k < 0.25 ? P.y3 : P.s5, x, y);
    if (k > 0.94) { p.a(P.s5, 0.5, x - 1, y); p.a(P.s5, 0.5, x + 1, y); p.a(P.s5, 0.5, x, y - 1); p.a(P.s5, 0.5, x, y + 1); }
  }
}
// heavy grey clouds with rain falling from them (Meridian's weather): rounded billows, lit tops, dark bellies
function rainClouds(p, x0, x1, y, seed) {
  const rnd = mulberry32(seed), night = p.n > 0.45;
  const top = night ? nm(P.s1, 0.45) : P.s4, mid = night ? nm(P.s0, 0.5) : P.s3, belly = night ? nm(P.s0, 0.65) : mix(P.s2, P.s1, 0.3);
  for (let x = x0; x < x1;) {
    const w = 46 + ((rnd() * 40) | 0), yy = y + ((rnd() * 16) | 0), n = 4 + ((rnd() * 3) | 0), blobs = [];
    for (let k = 0; k < n; k++) blobs.push([x + 6 + Math.round(k * (w - 12) / (n - 1)), yy - 3 - ((rnd() * 8) | 0), 6 + ((rnd() * 6) | 0)]);
    for (const [bx, by2, r] of blobs) disc(p, bx, by2, r, (dx, dy) => dy > r * 0.35 ? belly : dx + dy < -r * 0.6 ? top : mid);
    p.r(belly, x + 2, yy, w - 4, 3);
    for (let k = 4; k < w - 4; k += 3) {
      const ry = yy + 3 + ((rnd() * 3) | 0), rl = 14 + ((rnd() * 26) | 0);
      for (let j = 0; j < rl; j += 3) p.a(night ? P.s2 : P.s2, 0.5 - j / rl * 0.4, x + k - Math.round(j * 0.25), ry + j, 1, 2);
    }
    x += w + 16 + ((rnd() * 30) | 0);
  }
}
// pale pixel clouds high up
function puffs(p, x0, x1, y, n, seed) {
  if (p.n > 0.6) return;
  const rnd = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const cx = x0 + ((rnd() * (x1 - x0)) | 0), cy = y + ((rnd() * 30) | 0), w = 14 + ((rnd() * 22) | 0);
    const c = P.white, cs = mix(P.white, p.s.mid, 0.45);
    p.r(c, cx, cy, w, 3); p.r(c, cx + 3, cy - 2, w - 9, 2); p.r(c, cx + 6, cy - 3, (w >> 1) - 3, 1); p.r(cs, cx + 1, cy + 3, w - 2, 1);
  }
}

// ---------------------------------------------------------------- distant pieces (backdrop)
// One building seen from afar: walls, a lit left edge, a shaded right edge, a cap, a grid of windows and a roof
// piece or two. style: 'office' (punched windows), 'glass' (curtain wall with a sky reflection), 'brick' (dark
// windows in pairs), 'ribbon' (horizontal window bands).
function building(p, x, base, w, h, col, d, rnd, o = {}) {
  const top = base - h, t = p.tone;
  const c = t(col, d), cl = t(lighten(col, 0.22), d), cd = t(darken(col, 0.22), d), cap = t(darken(col, 0.38), d);
  const style = o.style || 'office';
  p.r(c, x, top, w, h); p.r(cl, x, top, 1, h); p.r(cd, x + w - 1, top, 1, h); p.r(cap, x, top, w, 1);
  const gl = o.glass || mix(col, P.u1, 0.55);
  const gday = t(gl, d), gref = t(mix(gl, P.u4, 0.45), d);
  if (style === 'glass') {
    p.r(gday, x + 1, top + 2, w - 2, h - 2);
    for (let yy = top + 2; yy < base; yy++) { const off = ((11 - ((yy - top) % 11)) % 11); for (let xx = x + 1 + ((off + 10) % 11) - 10; xx < x + w - 1; xx += 11) { const a = Math.max(x + 1, xx), b2 = Math.min(x + w - 1, xx + 3); if (b2 > a) p.r(gref, a, yy, b2 - a, 1); } }
    for (let yy = top + 2; yy < base - 1; yy += 2) for (let xx = x + 1; xx < x + w - 2; xx += 2) { const k = rnd(); if (p.lit(k, 0.3)) p.r(LITS[(k * 40 | 0) & 3], xx, yy, 2, 1); }
    for (let xx = x + 3; xx < x + w - 1; xx += 3) p.r(c, xx, top + 2, 1, h - 2);
    for (let yy = top + 4; yy < base; yy += 4) p.r(cd, x + 1, yy, w - 2, 1);
  } else if (style === 'ribbon') {
    for (let yy = top + 3; yy < base - 1; yy += 4) {
      p.r(gday, x + 1, yy, w - 2, 2);
      for (let xx = x + 1; xx < x + w - 1; xx += 2) { const k = rnd(); if (p.lit(k, 0.35)) p.r(LITS[(k * 40 | 0) & 3], xx, yy, 2, 2); }
    }
  } else {
    const fx = o.fx || (style === 'brick' ? 4 : 3), fy = o.fy || 4;
    for (let yy = top + 3; yy < base - 2; yy += fy) for (let xx = x + 2; xx + 1 < x + w - 1; xx += fx) {
      const k = rnd();
      p.r(p.lit(k, 0.38) ? LITS[(k * 40 | 0) & 3] : gday, xx, yy, style === 'brick' ? 1 : (fx > 2 ? 2 : 1), 2);
    }
  }
  const k1 = rnd(), k2 = rnd(), k3 = rnd();
  if (o.roof !== false) {
    if (k1 < 0.4 && w > 8) p.r(cap, x + 2 + ((k2 * (w - 7)) | 0), top - 3, 4, 3);
    if (k3 < 0.25 && w > 6) { p.r(cap, x + (w >> 1), top - 7, 1, 7); if (p.n > 0.45) p.r(P.r3, x + (w >> 1), top - 8); }
    if (o.tank && k1 > 0.6) { const tx = x + 2 + ((k3 * (w - 6)) | 0); p.r(t(P.w1, d), tx, top - 6, 4, 4); p.r(t(P.w0, d), tx, top - 7, 4, 1); p.r(cap, tx, top - 2, 1, 2); p.r(cap, tx + 3, top - 2, 1, 2); }
  }
}
function skyline(p, x0, x1, base, o) {
  const rnd = mulberry32(o.seed || 7);
  for (let x = x0; x < x1;) {
    const w = o.wmin + ((rnd() * (o.wmax - o.wmin + 1)) | 0), h = o.hmin + ((rnd() * (o.hmax - o.hmin + 1)) | 0);
    const col = o.cols[(rnd() * o.cols.length) | 0], style = o.styles ? o.styles[(rnd() * o.styles.length) | 0] : o.style;
    if (!o.skip || !(x + w > o.skip[0] && x < o.skip[1])) building(p, x, base, w, h, col, o.d, rnd, { ...o, style });
    x += w + (o.gap ? ((rnd() * (o.gap + 1)) | 0) : 0);
  }
}
// rolling hills or mountains: a ridge from layered sines, lit on the slopes that face the light, snow above snow
function ridge(p, x0, x1, base, o) {
  const f = o.f || 0.03, s = o.seed || 1;
  const top = (x) => Math.round(o.top - o.amp * (Math.sin(x * f + s) * 0.55 + Math.sin(x * f * 2.3 + s * 1.7) * 0.3 + Math.sin(x * f * 5.7 + s * 0.3) * 0.15));
  const c = p.tone(o.col, o.d), cl = p.tone(lighten(o.col, 0.18), o.d), cd = p.tone(darken(o.col, 0.15), o.d);
  const sn = p.tone(P.white, o.d * 0.6), snd = p.tone(P.s4, o.d * 0.6);
  let prev = top(x0 - 1);
  for (let x = x0; x < x1; x++) {
    const t = top(x), facing = t < prev ? 1 : t > prev ? -1 : 0;
    p.r(c, x, t, 1, base - t);
    p.r(facing > 0 ? cl : facing < 0 ? cd : c, x, t, 1, Math.min(4, base - t));
    if (o.snow != null && t < o.snow) { const sh = Math.min(base - t, Math.max(1, o.snow - t + Math.round(2 * Math.sin(x * 0.35) + 1.5 * Math.sin(x * 0.11 + s)))); p.r(facing < 0 ? snd : sn, x, t, 1, sh); if (facing < 0) p.r(sn, x, t, 1, 1); }
    if (o.trees && hash2(x, (s * 7) | 0) % 4 === 0) { const ty = t + 3 + (hash2(s | 0, x) % Math.max(1, base - t - 4)); p.r(cd, x, ty, 1, 2); }
    prev = t;
  }
  return top;
}
// water from y0 to y1: hazed far, deeper near, glints by day, long reflections of lit things at night
function water(p, x0, x1, y0, y1, o = {}) {
  const deep = o.deep || P.u1, mid = o.col || P.u2;
  for (let y = y0; y < y1; y++) {
    const f = (y - y0) / Math.max(1, y1 - y0), d = (o.d ?? 0.5) * (1 - f);
    p.r(p.tone(mix(mix(mid, P.u3, 0.35), deep, f), d), x0, y, x1 - x0, 1);
  }
  const rnd = mulberry32(o.seed || 3);
  const n = ((x1 - x0) * (y1 - y0)) / 26;
  for (let i = 0; i < n; i++) {
    const x = x0 + ((rnd() * (x1 - x0)) | 0), y = y0 + ((rnd() * (y1 - y0)) | 0), l = 1 + ((rnd() * 4) | 0), k = rnd();
    if (p.n > 0.45) { if (k < 0.18) p.r(k < 0.06 ? P.y2 : nm(P.y1, 0.4), x, y, Math.max(1, l - 1), 1); else if (k < 0.5) p.r(p.tone(P.u2, 0.2), x, y, l, 1); }
    else p.r(k < 0.4 ? lighten(p.tone(P.u3, 0.3), 0.45) : p.tone(darken(mid, 0.15), 0.2), x, y, l, 1);
  }
}
// a ship-to-shore container crane: a portal of two legs on rails, a lattice boom out over the water, an A-frame
// apex with its stays, a white machine house, a trolley with its spreader hanging below
function line(p, x0, y0, x1, y1, c, th = 1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let k = 0; k <= n; k++) p.r(c, Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), th, th);
}
function stsCrane(p, x, base, s = 1, d = 0.3, col = P.r2) {
  const t = p.tone, c = t(col, d), cl = t(lighten(col, 0.3), d), cd = t(darken(col, 0.35), d), w = t(P.white, d), wd = t(P.s4, d);
  const H = Math.round(40 * s), L = Math.round(16 * s), lw = Math.max(2, Math.round(1.1 * s)), bw = Math.max(3, Math.round(1.4 * s));
  const top = base - H, out = Math.round(34 * s), back = Math.round(12 * s);
  // legs and the portal
  for (const lx of [x, x + L]) { p.r(c, lx, top, lw, H); p.r(cl, lx, top, 1, H); p.r(cd, lx + lw - 1, top, 1, H); p.r(cd, lx - 1, base - 2, lw + 2, 2); }
  p.r(c, x, top + Math.round(H * 0.62), L + lw, lw); p.r(cl, x, top + Math.round(H * 0.62), L + lw, 1);
  line(p, x + lw, top + Math.round(H * 0.62), x + L, top + lw, cd, 1);
  // the boom with its lattice
  const by = top - bw;
  p.r(c, x - out, by, out + L + back + lw, bw); p.r(cl, x - out, by, out + L + back + lw, 1); p.r(cd, x - out, by + bw - 1, out + L + back + lw, 1);
  for (let k = x - out + 1; k < x + L + back; k += 3) p.r(cd, k, by + 1 + ((k >> 1) & 1), 1, Math.max(1, bw - 3));
  // apex and stays
  const ax = x + Math.round(L * 0.55), ay = by - Math.round(16 * s);
  line(p, x, by, ax, ay, c, lw > 2 ? 2 : 1); line(p, x + L, by, ax, ay, cd, lw > 2 ? 2 : 1);
  line(p, ax, ay, x - out + 2, by, cd, 1); line(p, ax, ay, x - Math.round(out * 0.45), by, cd, 1); line(p, ax, ay, x + L + back, by, cd, 1);
  // machine house and a trolley with its spreader
  const mh = Math.round(6 * s), mw = Math.round(12 * s);
  p.r(w, x + L - Math.round(4 * s), by - mh, mw, mh); p.r(wd, x + L - Math.round(4 * s), by - 2, mw, 2); p.r(t(P.u2, d), x + L - Math.round(2 * s), by - mh + 2, Math.round(3 * s), 2);
  const tx = x - Math.round(out * 0.6), drop = Math.round(14 * s);
  p.r(t(P.s1, d), tx, by + bw, Math.round(5 * s), 2); p.r(t(P.s2, d), tx + 1, by + bw + 2, 1, drop); p.r(t(P.s2, d), tx + Math.round(5 * s) - 2, by + bw + 2, 1, drop);
  p.r(t(P.y2, d), tx - 2, by + bw + 2 + drop, Math.round(5 * s) + 4, Math.max(2, Math.round(s)));
  // the operator's cab under the boom
  p.r(t(P.s5, d), tx + Math.round(6 * s), by + bw, Math.round(4 * s), Math.round(3 * s)); p.r(t(P.u2, d), tx + Math.round(6 * s), by + bw + 1, Math.round(4 * s), 1);
  if (p.n > 0.45) { p.r(P.r3, ax, ay - 1, 2, 2); p.r(P.r3, x - out, by - 1); p.a(P.y3, 0.35, x - 4, by + bw, L + 10, 3); p.a(P.y3, 0.25, tx - 6, by + bw + drop - 4, 18, 14); }
}
// a tower crane over a building site
function towerCrane(p, x, base, h, jibL, d = 0.4, col = P.y2) {
  const t = p.tone, c = t(col, d), cd = t(darken(col, 0.3), d), top = base - h;
  p.r(cd, x, top, 3, h); for (let y = top + 2; y < base; y += 3) p.r(c, x, y, 3, 1); p.r(c, x + 1, top, 1, h);
  p.r(cd, x - jibL, top - 1, jibL + 12, 2); for (let k = -jibL; k < 12; k += 3) p.r(c, x + k, top - 1);
  p.r(cd, x + 1, top - 7, 1, 6); for (let k = 0; k < 7; k++) p.r(c, x + 1 - Math.round(k * jibL / 8), top - 6 + Math.round(k * 5 / 7));
  p.r(t(P.s2, d), x + 8, top + 1, 4, 3);
  p.r(t(P.s1, d), x - Math.round(jibL * 0.6), top + 1, 1, 9); p.r(t(P.s2, d), x - Math.round(jibL * 0.6) - 1, top + 10, 3, 2);
  if (p.n > 0.45) p.r(P.r3, x + 1, top - 8);
}
// an industrial chimney with bands and a plume
function chimney(p, x, base, h, w = 4, d = 0.4, col = P.w2, plume = true, seed = 1) {
  const t = p.tone, top = base - h;
  for (let y = top; y < base; y++) { const ww = w + Math.floor((y - top) / 18); p.r(t(col, d), x - (ww >> 1), y, ww, 1); p.r(t(lighten(col, 0.2), d), x - (ww >> 1), y, 1, 1); }
  p.r(t(darken(col, 0.35), d), x - (w >> 1) - 1, top, w + 2, 2);
  for (let k = 1; k < 3; k++) p.r(t(k === 1 ? P.r2 : P.s5, d), x - (w >> 1), top + 3 + k * 2, w, 1);
  if (p.n > 0.45) p.r(P.r3, x, top - 1);
  if (!plume) return;
  const rnd = mulberry32(seed), sc = p.n > 0.45 ? mix(P.s1, p.s.mid, 0.5) : mix(P.white, P.s4, 0.3);
  let px = x, py = top - 3;
  for (let k = 0; k < 9; k++) {
    const r = 2 + (k >> 1);
    p.a(sc, 0.75 - k * 0.07, px - r, py - r, r * 2, r * 2 - 1);
    px += 2 + ((rnd() * 3) | 0); py -= 2 + ((rnd() * 2) | 0);
  }
}
// a church: nave with a pitched roof, a square tower with a clock, a slate spire with a cross
function church(p, x, base, s = 1, d = 0.35) {
  const t = p.tone, st = t(P.c2, d), stl = t(P.c3, d), std = t(P.c1, d), sl = t(P.s1, d), sll = t(P.s2, d);
  const tw = Math.round(10 * s), th = Math.round(34 * s), sh = Math.round(30 * s);
  const nw = Math.round(30 * s), nh = Math.round(14 * s);
  p.r(st, x + tw - 2, base - nh, nw, nh); p.r(stl, x + tw - 2, base - nh, nw, 1);
  for (let k = 0; k < 8; k++) p.r(sl, x + tw - 2 + k - 3, base - nh - 8 + k, nw - 2 * k + 6, 1);
  for (let wx = x + tw + 3; wx < x + tw + nw - 6; wx += 6) { p.r(t(P.u1, d), wx, base - nh + 3, 2, 6); if (p.n > 0.45) p.r(P.y1, wx, base - nh + 4, 2, 4); }
  p.r(st, x, base - th, tw, th); p.r(stl, x, base - th, 1, th); p.r(std, x + tw - 1, base - th, 1, th);
  for (let y = base - th + 4; y < base; y += 5) p.r(std, x, y, tw, 1);
  const cy = base - th + 6;
  p.r(p.n > 0.45 ? P.y3 : t(P.c4, d * 0.5), x + 2, cy, tw - 4, tw - 4); p.r(INK, x + (tw >> 1), cy + 1, 1, 3); p.r(INK, x + (tw >> 1), cy + 3, 2, 1);
  p.r(t(P.s0, d), x + 3, cy + tw - 2, tw - 6, 4);
  for (let k = 0; k < sh; k++) { const half = Math.max(0, Math.round((tw / 2) * (1 - k / sh))); p.r(k % 4 === 0 ? sll : sl, x + (tw >> 1) - half, base - th - k, half * 2, 1); p.r(sll, x + (tw >> 1) - half, base - th - k, 1, 1); }
  p.r(t(P.y1, d), x + (tw >> 1) - 1, base - th - sh - 3, 1, 4); p.r(t(P.y1, d), x + (tw >> 1) - 2, base - th - sh - 2, 3, 1);
}
// a domed courthouse: steps, a portico under a pediment, a drum with windows, a ribbed dome, a lantern, a flag
function courthouse(p, cx, base, s = 1, d = 0.25, rnd = mulberry32(5)) {
  const t = p.tone, st = t(P.c3, d), stl = t(P.c4, d), std = t(P.c2, d), sh = t(P.c1, d);
  const W = Math.round(110 * s), H = Math.round(34 * s), x0 = cx - (W >> 1);
  p.r(st, x0, base - H, W, H); p.r(stl, x0, base - H, W, 1); p.r(sh, x0, base - H + 2, W, 1);
  for (let wx = x0 + 4; wx < x0 + W - 4; wx += 8) {
    const k = rnd(), k2 = rnd();
    if (Math.abs(wx + 1 - cx) < 24 * s) continue;
    p.r(t(P.u0, d), wx, base - H + 6, 3, Math.round(7 * s)); p.r(t(P.u0, d), wx, base - H + Math.round(18 * s), 3, Math.round(7 * s));
    if (p.lit(k, 0.5)) p.r(P.y2, wx, base - H + 7, 3, Math.round(5 * s)); if (p.lit(k2, 0.4)) p.r(P.y3, wx, base - H + Math.round(18 * s) + 1, 3, Math.round(5 * s));
    p.r(stl, wx - 1, base - H + 5, 5, 1);
  }
  for (let k = 0; k < 4; k++) p.r(k & 1 ? std : stl, Math.round(cx - 24 * s - k * 2), base - 4 + k, Math.round(48 * s + k * 4), 1);
  const pw = Math.round(44 * s), px = cx - (pw >> 1), ph = H - 6;
  p.r(t(P.c1, d), px, base - ph - 4, pw, ph);
  if (p.n > 0.45) p.a(P.y2, 0.5, px + 2, base - ph, pw - 4, ph - 4);
  for (let k = 0; k < 6; k++) { const colx = px + 2 + Math.round(k * (pw - 6) / 5); p.r(stl, colx, base - ph - 4, 3, ph); p.r(std, colx + 2, base - ph - 4, 1, ph); }
  const ey = base - ph - 8;
  p.r(st, px - 2, ey, pw + 4, 4); p.r(stl, px - 2, ey, pw + 4, 1); p.r(sh, px - 2, ey + 3, pw + 4, 1);
  const pedH = Math.round(9 * s);
  for (let k = 0; k < pedH; k++) { const half = Math.round(((pw + 4) / 2) * (1 - k / pedH)); p.r(k === 0 ? sh : st, cx - half, ey - k - 1, half * 2, 1); p.r(stl, cx - half, ey - k - 1, 1, 1); }
  const dr = Math.round(18 * s), dy = ey - pedH - 2, drumH = Math.round(9 * s);
  p.r(st, cx - dr, dy - drumH, dr * 2, drumH + 2); p.r(stl, cx - dr, dy - drumH, dr * 2, 1);
  for (let k = 0; k < 7; k++) { const colx = cx - dr + 2 + Math.round(k * (dr * 2 - 5) / 6); p.r(stl, colx, dy - drumH + 2, 1, drumH - 2); if (k < 6) p.r(p.n > 0.45 ? P.y1 : t(P.u0, d), colx + 2, dy - drumH + 3, 2, drumH - 4); }
  const domeC = t(mix(P.t1, P.s2, 0.35), d), domeL = t(mix(P.t2, P.s3, 0.3), d), domeD = t(mix(P.t0, P.s1, 0.3), d);
  const R = dr - 2, dbase = dy - drumH;
  for (let yy = 0; yy < R; yy++) {
    const half = Math.round(Math.sqrt(Math.max(0, R * R - (yy * 1.25) ** 2)));
    if (half <= 0) continue;
    p.r(domeC, cx - half, dbase - yy - 1, half * 2, 1);
    p.r(domeL, cx - half, dbase - yy - 1, Math.max(1, Math.round(half * 0.6)), 1);
    p.r(domeD, cx + half - 2, dbase - yy - 1, 2, 1);
  }
  for (let k = -2; k <= 2; k++) { const rx = cx + Math.round(k * R / 3); for (let yy = 1; yy < R * 0.75 - Math.abs(k) * 2; yy += 2) p.r(domeD, rx, dbase - yy - 1); }
  const ly = dbase - Math.round(R * 0.8) - 1;
  p.r(stl, cx - 3, ly - 6, 6, 6); p.r(p.n > 0.45 ? P.y3 : sh, cx - 1, ly - 5, 2, 4);
  p.r(domeC, cx - 2, ly - 8, 4, 2); p.r(t(P.s1, d), cx, ly - 20, 1, 12);
  p.r(t(P.u1, d), cx + 1, ly - 20, 7, 4); p.r(t(P.white, d), cx + 1, ly - 18, 7, 1); p.r(t(P.r2, d), cx + 1, ly - 20, 2, 2);
}
// a lighthouse on a rock, red and white bands, a lamp room; at night its beam sweeps out to the left
function lighthouse(p, x, base, h = 34, d = 0.3) {
  const t = p.tone;
  p.r(t(P.s1, d), x - 8, base - 4, 18, 4); p.r(t(P.s2, d), x - 6, base - 5, 13, 2);
  for (let y = 0; y < h; y++) {
    const ww = 5 + Math.round((y / h) * 3), band = Math.floor(y / 6) % 2;
    p.r(t(band ? P.r2 : P.white, d), x - (ww >> 1), base - 4 - h + y, ww, 1);
    p.r(t(band ? P.r1 : P.s4, d), x - (ww >> 1) + ww - 1, base - 4 - h + y, 1, 1);
  }
  const ty = base - 4 - h;
  p.r(t(P.s0, d), x - 4, ty - 1, 9, 2);
  p.r(p.n > 0.45 ? P.y3 : t(P.y2, d), x - 2, ty - 5, 5, 4);
  p.r(t(P.s0, d), x - 2, ty - 5, 1, 4); p.r(t(P.s0, d), x + 2, ty - 5, 1, 4);
  p.r(t(P.r1, d), x - 3, ty - 7, 7, 2); p.r(t(P.r1, d), x - 1, ty - 8, 3, 1); p.r(t(P.s0, d), x, ty - 10, 1, 2);
  if (p.n > 0.45) for (let k = 0; k < 26; k++) p.a(P.y3, 0.42 - k * 0.014, x - 4 - k * 2, ty - 4 + Math.round(k * 0.25), 2, 2 + (k >> 3));
}
// a sailboat or a moored yacht: hull, mast, furled or set sail
function sailboat(p, x, wy, s = 1, d = 0.4, set = true, hull = P.white) {
  const t = p.tone, mh = Math.round(16 * s);
  p.r(t(darken(hull, 0.3), d), x - 4, wy - 1, 10, 1); p.r(t(hull, d), x - 5, wy - 3, 12, 2); p.r(t(P.u1, d), x - 5, wy - 2, 12, 1);
  p.r(t(P.s1, d), x, wy - 3 - mh, 1, mh);
  if (set) for (let k = 0; k < mh - 2; k++) { const ww = Math.round((k / mh) * 7); p.r(t(P.white, d), x + 1, wy - 2 - mh + k, ww, 1); }
  else p.r(t(P.s5, d), x + 1, wy - mh + 1, 1, mh - 4);
  if (p.n > 0.45) p.r(P.y2, x, wy - 4 - mh);
}
// a container ship alongside: hull, stacks of boxes, a bridge house aft
function ship(p, x, wy, len, d = 0.35, seed = 5) {
  const t = p.tone, rnd = mulberry32(seed);
  p.r(t(P.r1, d), x, wy - 6, len, 6); p.r(t(P.ink2, d), x + 2, wy - 2, len - 4, 2); p.r(t(P.white, d), x, wy - 6, len, 1);
  p.r(t(P.r1, d), x - 3, wy - 6, 3, 3); p.r(t(P.r1, d), x - 2, wy - 3, 2, 2);
  boxes(p, x + 4, x + len - 18, wy - 6, 3, d, rnd);
  const bx = x + len - 16;
  p.r(t(P.white, d), bx, wy - 22, 11, 16); p.r(t(P.s4, d), bx + 10, wy - 22, 1, 16);
  for (let yy = wy - 20; yy < wy - 8; yy += 4) { p.r(t(P.u1, d), bx + 1, yy, 9, 1); for (let k = 0; k < 9; k += 2) { const q = rnd(); if (p.lit(q, 0.5)) p.r(P.y2, bx + 1 + k, yy); } }
  p.r(t(P.s1, d), bx + 3, wy - 27, 4, 5); p.r(t(P.r2, d), bx + 3, wy - 27, 4, 1);
}
const BOXC = [P.r2, P.u2, P.g2, P.y1, P.s3, P.t1, P.w3, P.k0, P.u1];
function boxes(p, x0, x1, base, rows, d, rnd) {
  const t = p.tone;
  for (let x = x0; x < x1; x += 6) {
    const hrow = 1 + ((rnd() * rows) | 0);
    for (let r = 0; r < hrow; r++) {
      const c = BOXC[(rnd() * BOXC.length) | 0], y = base - (r + 1) * 3;
      p.r(t(c, d), x, y, 6, 3); p.r(t(darken(c, 0.25), d), x + 5, y, 1, 3); p.r(t(lighten(c, 0.2), d), x, y, 5, 1);
      p.r(t(darken(c, 0.2), d), x + 2, y + 1, 1, 2);
    }
  }
}
// an electricity pylon (lattice tower with three arms); returns where its conductors hang, for the wires
function pylon(p, x, base, h, d = 0.3) {
  const t = p.tone, c = t(P.s2, d), cl = t(P.s4, d), top = base - h;
  for (let y = top; y < base; y++) { const half = 1 + Math.round(((y - top) / h) * 5); p.r(c, x - half, y); p.r(c, x + half, y); if ((y - top) % 5 === 0) for (let k = -half; k <= half; k++) if ((k + y) % 2 === 0) p.r(c, x + k, y); }
  const arms = [top + 3, top + 9, top + 15], pts = [];
  for (const ay of arms) { const aw = ay === top + 9 ? 9 : 7; p.r(c, x - aw, ay, aw * 2 + 1, 1); p.r(cl, x - aw, ay - 1, 2, 1); pts.push([x - aw, ay + 3], [x + aw, ay + 3]); p.r(t(P.s4, d), x - aw, ay + 1, 1, 2); p.r(t(P.s4, d), x + aw, ay + 1, 1, 2); }
  p.r(c, x, top - 3, 1, 3);
  return pts;
}
function wire(p, ax, ay, bx, by, sag, c) {
  const n = Math.max(1, Math.abs(bx - ax));
  for (let k = 0; k <= n; k++) { const f = k / n; p.r(c, Math.round(ax + (bx - ax) * f), Math.round(ay + (by - ay) * f + Math.sin(f * Math.PI) * sag)); }
}
// a wind turbine: a tapering white tower, nacelle and hub, three blades (fixed in the picture)
function turbine(p, x, base, h, ang = 0.3, d = 0.35) {
  const t = p.tone, c = t(P.white, d), cs = t(P.s4, d), cd = t(P.s3, d), top = base - h;
  for (let y = top; y < base; y++) { const ww = 2 + Math.round(((y - top) / h) * 2); p.r(c, x - (ww >> 1), y, ww, 1); p.r(cs, x - (ww >> 1) + ww - 1, y); }
  p.r(c, x - 3, top - 3, 8, 4); p.r(cs, x - 3, top, 8, 1); p.r(cd, x + 4, top - 2, 1, 2);
  const L = Math.round(h * 0.4);
  for (let b = 0; b < 3; b++) {
    const a = ang + b * (Math.PI * 2 / 3), ca = Math.cos(a), sa = Math.sin(a);
    for (let k = 2; k <= L; k++) {
      const bx = Math.round(x + ca * k), by = Math.round(top - 1 + sa * k), wide = k < L * 0.35 ? 2 : 1;
      p.r(c, bx, by, 1, 1); if (wide > 1) p.r(cs, Math.round(bx - sa), Math.round(by + ca));
    }
  }
  disc(p, x + 0.5, top - 0.5, 2, () => cs); p.r(c, x, top - 1);
  if (p.n > 0.45) p.r(P.r3, x, top - 4, 2, 1);
}
// a satellite dish on a pedestal, tilted up and to the left
function dish(p, x, base, r, d = 0.3) {
  const t = p.tone, c = t(P.white, d), cs = t(P.s4, d), cd = t(P.s3, d);
  p.r(cd, x - 1, base - r, 3, r); p.r(t(P.s2, d), x - 3, base - 2, 7, 2); p.r(t(P.s3, d), x - 2, base - r - 1, 5, 2);
  const cy = base - r - Math.round(r * 0.8);
  // the bowl: an ellipse tipped back, rim lit, inside shaded
  for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) {
    const u = (xx * 0.8 + yy * 0.6), v = (-xx * 0.6 + yy * 0.8);
    const e = (u * u) / (r * r) + (v * v) / ((r * 0.45) ** 2);
    if (e <= 1) p.r(e > 0.7 ? (u + v < 0 ? c : cd) : (v < 0 ? cs : c), x + xx, cy + yy);
  }
  p.r(t(P.s2, d), x + 1, cy - 1, 1, 1); p.r(t(P.s1, d), x - Math.round(r * 0.5), cy - Math.round(r * 0.6), 1, 1);
  for (let k = 0; k < r; k++) p.r(t(P.s2, d), x - Math.round(k * 0.5), cy - Math.round(k * 0.6));
  if (p.n > 0.45) p.r(P.r3, x - Math.round(r * 0.5), cy - Math.round(r * 0.6) - 1);
}
// a lattice telecom mast with panel antennas, microwave dishes and red aircraft lights
function mast(p, x, base, h, d = 0.25) {
  const t = p.tone, c = t(P.r2, d), w = t(P.white, d), cd = t(P.s1, d), top = base - h;
  for (let y = top; y < base; y++) {
    const half = 1 + Math.round(((y - top) / h) * 4), band = Math.floor((y - top) / 10) % 2;
    const col = band ? w : c;
    p.r(col, x - half, y); p.r(col, x + half, y);
    if ((y - top) % 4 === 0) for (let k = -half; k <= half; k++) if ((k + y) & 1) p.r(cd, x + k, y);
  }
  for (const [py, n] of [[top + 6, 3], [top + 20, 2]]) { for (let k = 0; k < n; k++) { p.r(t(P.s5, d), x - 4 + k * 4, py, 2, 5); p.r(t(P.s3, d), x - 3 + k * 4, py, 1, 5); } p.r(cd, x - 5, py + 5, 11, 1); }
  for (const [mx, my] of [[x - 4, top + 34], [x + 3, top + 44]]) { p.r(t(P.s5, d), mx, my, 3, 3); p.r(t(P.s3, d), mx + 2, my, 1, 3); }
  p.r(cd, x, top - 6, 1, 6);
  if (p.n > 0.45) { p.r(P.r3, x, top - 7); p.a(P.r3, 0.35, x - 1, top - 8, 3, 3); p.r(P.r3, x - 3, top + 28); p.r(P.r3, x + 3, top + 28); }
  else p.r(P.r2, x, top - 7);
}
// round-canopied trees along a line (a promenade, a park edge)
function treeRow(p, x0, x1, base, o = {}) {
  const rnd = mulberry32(o.seed || 11), d = o.d ?? 0.2, sz = o.size || 6, tk = o.trunk ?? 5;
  const g = p.tone(o.col || P.g2, d), gl = p.tone(o.lcol || P.g3, d), gd = p.tone(o.dcol || P.g1, d), tr = p.tone(P.w1, d);
  for (let x = x0; x < x1;) {
    const r = sz + ((rnd() * 3) | 0), cy = base - tk - r;
    p.r(tr, x, base - tk - 1, 2, tk + 1);
    for (let yy = -r; yy <= r; yy++) {
      const half = Math.round(Math.sqrt(r * r - yy * yy) * 1.1);
      p.r(gd, x + 1 - half, cy + yy, half * 2, 1);
      if (yy < r - 2) p.r(g, x + 1 - half, cy + yy, half * 2 - 1, 1);
      if (yy < 0) p.r(gl, x + 2 - half, cy + yy, Math.max(1, half - 1), 1);
    }
    for (let k = 0; k < r; k++) p.r(gd, x - r + 2 + ((rnd() * r * 2) | 0), cy - r + 2 + ((rnd() * r * 1.6) | 0));
    x += r * 2 + (o.gap ?? 2) + ((rnd() * 3) | 0);
  }
}
function pines(p, x0, x1, base, o = {}) {
  const rnd = mulberry32(o.seed || 13), d = o.d ?? 0.3;
  const g = p.tone(o.col || P.g1, d), gl = p.tone(P.g2, d), gd = p.tone(P.g0, d);
  for (let x = x0; x < x1;) {
    const h = (o.h || 14) + ((rnd() * 6) | 0);
    for (let k = 0; k < h; k++) { const half = Math.round((k / h) * (h * 0.32)) + (k % 4 === 3 ? 1 : 0); p.r(g, x - half, base - h + k, half * 2 + 1, 1); p.r(gl, x - half, base - h + k, Math.max(1, half >> 1), 1); p.r(gd, x + half, base - h + k, 1, 1); }
    p.r(p.tone(P.w0, d), x, base - 1, 1, 2);
    x += (o.gap || 4) + ((rnd() * 5) | 0);
  }
}
// low houses with pitched roofs and chimneys (a residential street seen from afar)
function houses(p, x0, x1, base, o = {}) {
  const rnd = mulberry32(o.seed || 17), d = o.d ?? 0.3, walls = o.walls || [P.c3, P.w3, P.s4, P.c2, P.r2], roofs = o.roofs || [P.s1, P.r1, P.w1, P.s0];
  const t = p.tone;
  for (let x = x0; x < x1;) {
    const w = 14 + ((rnd() * 8) | 0), h = 9 + ((rnd() * 6) | 0), wc = walls[(rnd() * walls.length) | 0], rc = roofs[(rnd() * roofs.length) | 0];
    const top = base - h, rh = 4 + ((rnd() * 4) | 0);
    p.r(t(wc, d), x, top, w, h); p.r(t(lighten(wc, 0.2), d), x, top, 1, h); p.r(t(darken(wc, 0.2), d), x + w - 1, top, 1, h);
    for (let k = 0; k < rh; k++) { const hw = Math.round((rh - k) * (w / 2 + 1) / rh); p.r(t(k === 0 ? darken(rc, 0.25) : rc, d), x + (w >> 1) - hw, top - k - 1, hw * 2, 1); p.r(t(lighten(rc, 0.2), d), x + (w >> 1) - hw, top - k - 1, Math.max(1, hw - 1), 1); }
    const k1 = rnd(), cxr = rnd();
    if (k1 < 0.75) { const cx = x + 3 + ((cxr * (w - 7)) | 0); p.r(t(P.r1, d), cx, top - rh - 1, 2, rh); p.r(t(P.w0, d), cx, top - rh - 2, 2, 1); }
    for (let wx = x + 2; wx < x + w - 3; wx += 5) { const k = rnd(); p.r(p.lit(k, 0.5) ? LITS[(k * 40 | 0) & 3] : t(P.u1, d), wx, top + 3, 2, 3); }
    x += w + 1 + ((rnd() * 4) | 0);
  }
}
// pitched terraces of slate roofs with dormers and chimney pots (Pellham's view over the old town)
function roofscape(p, x0, x1, base, o = {}) {
  const rnd = mulberry32(o.seed || 19), d = o.d ?? 0.25, t = p.tone;
  for (let x = x0; x < x1;) {
    const w = 18 + ((rnd() * 16) | 0), y = base - ((rnd() * 10) | 0), rh = 8 + ((rnd() * 5) | 0);
    const slate = [P.s1, P.s0, mix(P.s1, P.u1, 0.3)][(rnd() * 3) | 0];
    p.r(t(o.wall || P.c2, d), x + rh - 2, y, w + 2, base + 8 - y);
    for (let wx = x + rh; wx < x + w + rh - 3; wx += 5) { const k2 = rnd(); p.r(p.lit(k2, 0.5) ? P.y2 : t(P.u0, d), wx, y + 2, 2, 3); }
    for (let k = 0; k < rh; k++) p.r(t(k % 3 === 0 ? darken(slate, 0.15) : slate, d), x + rh - k, y - k - 1, w + 2 * k - rh + 4, 1);
    p.r(t(lighten(slate, 0.35), d), x + 1, y - rh, w + rh - 2, 1);
    for (let dx = x + 4; dx < x + w - 2; dx += 9) { const k = rnd(), k2 = rnd(); if (k < 0.6) { p.r(t(P.c4, d), dx, y - rh + 3, 5, 4); p.r(t(slate, d), dx - 1, y - rh + 2, 7, 1); p.r(p.lit(k2, 0.55) ? P.y2 : t(P.u1, d), dx + 1, y - rh + 4, 3, 3); } }
    const k = rnd(), cxr = rnd(), chr = rnd(), sm = rnd();
    if (k < 0.8) {
      const cx = x + 2 + ((cxr * (w - 6)) | 0), ch = 6 + ((chr * 4) | 0);
      p.r(t(P.r1, d), cx, y - rh - ch, 7, ch); p.r(t(P.r2, d), cx, y - rh - ch, 1, ch); p.r(t(P.c2, d), cx - 1, y - rh - ch, 9, 1);
      for (let j = 0; j < 3; j++) p.r(t(P.y0, d), cx + j * 2 + 1, y - rh - ch - 3, 1, 3);
      if (p.n < 0.45 && sm < 0.4) for (let j = 0; j < 5; j++) p.a(P.s5, 0.5 - j * 0.08, cx + 3 + j * 2, y - rh - ch - 6 - j * 2, 2 + (j >> 1), 2);
    }
    x += w + 2 + ((rnd() * 6) | 0);
  }
}
// a hospital tower: white, a red band with a cross, ward windows, a helipad with lights on the roof
function hospital(p, x, base, w, h, d = 0.2, pad = true) {
  const t = p.tone, top = base - h, rnd = mulberry32(x * 7 + 3);
  p.r(t(P.white, d), x, top, w, h); p.r(t(P.s5, d), x + w - 2, top, 2, h); p.r(t(P.s4, d), x + w - 1, top, 1, h);
  for (let yy = top + 10; yy < base - 4; yy += 5) for (let xx = x + 2; xx < x + w - 3; xx += 4) { const k = rnd(); p.r(p.lit(k, 0.55) ? (k < 0.1 ? mix(P.u4, P.white, 0.4) : P.y3) : t(P.u2, d), xx, yy, 2, 3); }
  p.r(t(P.r2, d), x, top + 3, w, 5); p.r(t(P.r3, d), x, top + 3, w, 1);
  const cx = x + (w >> 1);
  p.r(t(P.white, d), cx - 1, top + 3, 3, 5); p.r(t(P.white, d), cx - 2, top + 4, 5, 3); p.r(t(P.r2, d), cx, top + 4, 1, 3); p.r(t(P.r2, d), cx - 1, top + 5, 3, 1);
  if (!pad) return;
  p.r(t(P.s2, d), x + 2, top - 2, w - 4, 2); p.r(t(P.s1, d), x + 1, top - 3, w - 2, 1);
  p.r(t(P.y2, d), cx - 3, top - 3, 7, 1);
  if (p.n > 0.45) for (let k = 0; k < w - 2; k += 3) p.r(k % 2 ? P.g4 : P.y2, x + 1 + k, top - 4);
}
// small road vehicles seen side on (in the backdrop and the windows)
function car(p, x, base, col, d = 0, dir = 1) {
  const t = p.tone;
  p.r(t(col, d), x, base - 4, 9, 3); p.r(t(col, d), x + (dir > 0 ? 2 : 1), base - 6, 5, 2); p.r(t(P.u3, d), x + (dir > 0 ? 3 : 2), base - 6, 3, 1);
  p.r(t(INK, d), x + 1, base - 1, 2, 1); p.r(t(INK, d), x + 6, base - 1, 2, 1);
  if (p.n > 0.45) { p.r(P.y3, dir > 0 ? x + 8 : x, base - 4); p.r(P.r3, dir > 0 ? x : x + 8, base - 4); }
}
function lorry(p, x, base, col, d = 0, dir = 1, livery = P.white) {
  const t = p.tone, bx = dir > 0 ? x : x + 6;
  p.r(t(livery, d), bx, base - 9, 16, 7); p.r(t(darken(livery, 0.15), d), bx, base - 3, 16, 1); p.r(t(col, d), bx + 2, base - 7, 12, 2);
  const cx = dir > 0 ? x + 16 : x;
  p.r(t(col, d), cx, base - 7, 6, 5); p.r(t(P.u3, d), cx + (dir > 0 ? 3 : 0), base - 6, 3, 2);
  for (const wx of [x + 2, x + 11, x + 18]) p.r(t(INK, d), wx, base - 2, 2, 2);
  if (p.n > 0.45) p.r(P.y3, dir > 0 ? x + 21 : x, base - 4);
}
function flagpole(p, x, base, h, col, d = 0.1, col2 = P.white) {
  const t = p.tone;
  p.r(t(P.s4, d), x, base - h, 1, h); p.r(t(P.y2, d), x, base - h - 1);
  p.r(t(col, d), x + 1, base - h, 8, 5); p.r(t(col2, d), x + 1, base - h + 2, 8, 1); p.r(t(darken(col, 0.25), d), x + 8, base - h + 1, 1, 4);
  p.r(t(col, d), x + 9, base - h + 1, 1, 3);
}
function helicopter(p, x, y) {
  const t = p.tone, c = t(P.r2, 0.2), w = t(P.white, 0.2);
  p.r(w, x, y, 8, 4); p.r(c, x, y + 2, 8, 1); p.r(t(P.u3, 0.2), x + 5, y, 3, 2);
  p.r(w, x - 7, y + 1, 7, 1); p.r(c, x - 8, y - 1, 2, 3);
  p.r(t(P.s1, 0.2), x - 6, y - 2, 20, 1); p.r(t(P.s1, 0.2), x + 3, y - 1, 1, 1);
  p.r(t(P.s1, 0.2), x + 1, y + 5, 7, 1);
  if (p.n > 0.45) { p.r(P.r3, x - 8, y); p.r(P.g4, x + 7, y + 1); p.a(P.y3, 0.25, x + 8, y + 3, 10, 6); }
}
function gull(p, x, y) { const c = p.n > 0.45 ? p.tone(P.s3, 0.3) : P.s1; p.r(c, x - 2, y); p.r(c, x - 1, y - 1); p.r(c, x, y); p.r(c, x + 1, y - 1); p.r(c, x + 2, y); }

// ---------------------------------------------------------------- near pieces (grounds)
// A neighbouring building's corner beside ours: its face from y=top to the ground, windows, a cornice and whatever
// its ground storey holds. side -1: it stands to our left; side 1: to our right.
function neighbour(p, x0, x1, top, o) {
  const t = p.tone, base = o.base ?? ROOM_H, d = o.d ?? 0.08;
  const b = o.base_c, bl = lighten(b, 0.2), bd = darken(b, 0.25);
  const rnd = mulberry32(o.seed || 23);
  const face = (x, y) => {
    let c = b;
    const X = x + 2000, Y2 = y + 600;
    if (o.kind === 'brick') { const row = Y2 >> 2, lx = (X + (row & 1) * 4) % 8; if ((Y2 & 3) === 3 || lx === 7) c = bd; else if ((Y2 & 3) === 0) c = bl; else if (hash2(row, (X + (row & 1) * 4) >> 3) % 5 === 0) c = mix(b, bd, 0.4); }
    else if (o.kind === 'stone') { const row = Math.floor(Y2 / 6), lx = (X + (row & 1) * 8) % 16; if (Y2 % 6 === 5 || lx === 15) c = bd; else if (Y2 % 6 === 0) c = bl; }
    else if (o.kind === 'boards') { if ((Y2 & 3) === 3) c = bd; else if ((Y2 & 3) === 0) c = bl; }
    else if (o.kind === 'glass') { const k = (X + Y2 * 2) % 23; c = X % 8 === 0 ? bd : k < 4 ? mix(b, P.u4, 0.45) : b; if (Y2 % 12 === 0) c = bd; }
    else if (o.kind === 'ribs') { c = X % 3 === 0 ? bl : X % 3 === 2 ? bd : b; }
    else if (o.kind === 'panel') { if (X % 16 === 15) c = bd; else if (X % 16 === 0) c = bl; else if (Y2 % 12 === 0) c = mix(b, bd, 0.5); }
    return t(c, d);
  };
  if (p.fill) p.fill(x0, top, x1 - x0, base - top, face);
  else for (let y = top; y < base; y++) for (let x = x0; x < x1; x++) p.r(face(x, y), x, y);
  const trim = o.trim || lighten(b, 0.4);
  p.r(t(INK, d), x0, top - 1, x1 - x0, 1); p.r(t(trim, d), x0, top, x1 - x0, 2); p.r(t(darken(trim, 0.3), d), x0, top + 2, x1 - x0, 1);
  const edge = o.side < 0 ? x1 - 1 : x0;
  p.r(t(o.side < 0 ? bd : bl, d), edge, top, 1, base - top);
  const ww = o.ww || 8, wh = o.wh || 12, fx = o.fx || 14, fy = o.fy || 22;
  if (o.windows !== false) for (let wy = top + (o.wy0 || 8); wy + wh < base - (o.gh ?? 26); wy += fy) for (let wx = (o.side < 0 ? x1 - 6 - ww : x0 + 6); o.side < 0 ? wx > x0 + 1 : wx + ww < x1 - 1; wx += o.side < 0 ? -fx : fx) {
    const k = rnd(), k2 = rnd();
    if (o.glassWall) { p.r(p.lit(k, 0.45) ? LITS[(k * 40 | 0) & 3] : t(mix(b, P.u4, 0.3), d), wx, wy, ww, wh); continue; }
    p.r(t(INK, d), wx - 1, wy - 1, ww + 2, wh + 2); p.r(t(o.wtrim || P.c4, d), wx, wy, ww, wh);
    const lit = p.lit(k, 0.5);
    p.r(lit ? P.y2 : t(mix(P.u1, P.u3, 0.25), d), wx + 1, wy + 1, ww - 2, wh - 2);
    if (lit) p.r(P.y3, wx + 1, wy + 1, ww - 2, 2); else p.a(P.white, 0.45, wx + 2, wy + 2, 1, 3);
    if (ww >= 6) p.r(t(o.wtrim || P.c4, d), wx + (ww >> 1), wy + 1, 1, wh - 2);
    if (o.sill !== false) p.r(t(lighten(o.wtrim || P.c4, 0.2), d), wx - 1, wy + wh + 1, ww + 2, 1);
    if (o.box && k2 > 0.3) { p.r(t(P.w1, d), wx, wy + wh, ww, 2); for (let j = 0; j < ww; j += 2) p.r(t([P.k0, P.r3, P.y2][j % 3], d), wx + j, wy + wh - 1); }
    if (o.shutters) { p.r(t(o.shutters, d), wx - 4, wy, 3, wh); p.r(t(o.shutters, d), wx + ww + 1, wy, 3, wh); for (let j = 1; j < wh; j += 2) { p.r(t(darken(o.shutters, 0.3), d), wx - 4, wy + j, 3, 1); p.r(t(darken(o.shutters, 0.3), d), wx + ww + 1, wy + j, 3, 1); } }
  }
  if (o.ground) o.ground(p, x0, x1, base);
  if (!o.noShadow) p.a(INK, 0.18, o.side < 0 ? x1 : x0 - 3, top + 4, 3, base - top - 4);
}
// mown lawn between y0 and y1 (stripes widening toward us), a few flowers
function lawn(p, x0, x1, y0 = HZ, y1 = ROOM_H, o = {}) {
  const a = p.n > 0.45 ? nm(mix(P.g1, P.u0, 0.45), 0.2) : (o.a || P.g2), b = p.n > 0.45 ? nm(mix(P.g1, P.u0, 0.6), 0.2) : (o.b || mix(P.g2, P.g1, 0.45));
  for (let y = y0; y < y1; y++) { const band = Math.floor((y - HZ) / (3 + (y - HZ) / 10)); p.r(band & 1 ? a : b, x0, y, x1 - x0, 1); }
  if (o.flowers !== false) for (let i = 0; i < (x1 - x0) * (y1 - y0) / 60; i++) { const x = x0 + (hash2(i, 41 + x0) % Math.max(1, x1 - x0)), y = y0 + (hash2(i, 43 + x0) % Math.max(1, y1 - y0)); p.r(p.n > 0.45 ? mix(P.y1, INK, 0.4) : (i & 1 ? P.y2 : P.white), x, y); }
}
// paving between y0 and y1: setts, slabs, brick, boards, asphalt, concrete or gravel
function paving(p, x0, x1, y0, y1, style, o = {}) {
  const S = PAVE[style] || PAVE.slab, nk = p.n > 0.45 ? 0.35 * p.n : 0;
  const f = (x, y) => { const c = S(x + 4000, y + 400, o); return nk ? nm(c, nk) : c; };
  if (p.fill) p.fill(x0, y0, x1 - x0, y1 - y0, f);
  else for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) p.r(f(x, y), x, y);
}
const PAVE = {
  // granite setts, 4x3, offset rows, a few warmer stones
  setts: (x, y, o) => { const row = Math.floor(y / 3), lx = (x + (row & 1) * 2) % 4, st = hash2((x + (row & 1) * 2) >> 2, row); if (y % 3 === 2 || lx === 3) return o.joint || P.s1; const b = o.cols ? o.cols[st % o.cols.length] : [P.s3, P.s2, mix(P.s3, P.c2, 0.4), P.s3][st & 3]; return lx === 0 && y % 3 === 0 ? lighten(b, 0.2) : b; },
  // big slabs (limestone; pale stone with mint joints)
  slab: (x, y, o) => { const lx = x % 16, ly = y % 12; if (lx === 15 || ly === 11) return o.joint || P.c2; if (lx === 0 || ly === 0) return o.light || P.c4; return ((x * 5 + y * 3) % 29 === 0) ? mix(o.base || P.c3, o.joint || P.c2, 0.4) : (o.base || P.c3); },
  // warm brick laid herringbone
  brick: (x, y, o) => { const a = Math.floor((x + y) / 8), b = Math.floor((x - y + 800) / 8), u = (x + y) % 8, v = (x - y + 800) % 8; const hb = (a + b) & 1 ? u : v; if (hb === 7) return o.joint || P.c1; if (hb === 0) return lighten(o.base || P.r2, 0.18); return hash2(a, b) % 4 === 0 ? (o.alt || P.w2) : (o.base || P.r2); },
  // timber boards along the quay
  boards: (x, y) => { const row = Math.floor(y / 3), off = (row * 7) % 20, px = (x + off) % 20; if (y % 3 === 2 || px === 0) return P.w1; const tone = hash2(Math.floor((x + off) / 20), row) % 3; return [P.w3, mix(P.w3, P.w2, 0.4), mix(P.w3, P.w4, 0.3)][tone]; },
  asphalt: (x, y, o) => { const k = hash2(x, y) % 19; return k === 0 ? (o.grit || P.s1) : k === 1 ? mix(o.base || P.s0, P.s1, 0.5) : (o.base || P.s0); },
  concrete: (x, y, o) => { const lx = x % 12, ly = y % 12; if (lx === 11 || ly === 11) return o.joint || P.s3; return hash2(x, y) % 23 === 0 ? P.s4 : (o.base || mix(P.s4, P.c3, 0.4)); },
  gravel: (x, y, o) => { const k = hash2(x, y) % 7; return k === 0 ? P.s2 : k === 1 ? P.s4 : k === 2 ? mix(P.c2, P.s3, 0.5) : (o.base || P.s3); },
};
// a car park: asphalt, white bay lines, parked cars (seen from above) in some bays
function carPark(p, x0, x1, y0, y1, seed) {
  paving(p, x0, x1, y0, y1, 'asphalt');
  const rnd = mulberry32(seed), rows = 2, rh = Math.floor((y1 - y0 - 4) / rows);
  for (let row = 0; row < rows; row++) {
    const ry = y0 + 2 + row * rh;
    for (let x = x0 + 2; x < x1 - 14; x += 16) {
      p.r(p.n > 0.45 ? P.s2 : P.s5, x, ry, 1, rh - 4);
      const k = rnd(), c = rnd();
      if (k < 0.7) parkedCarTop(p, x + 3, ry + 1, rh - 6, BOXC[(c * 5) | 0]);
    }
  }
}
function parkedCarTop(p, x, y, h, col) {
  const t = (c) => p.n > 0.45 ? nm(c, 0.45) : c;
  p.r(t(INK), x, y, 11, h); p.r(t(col), x + 1, y + 1, 9, h - 2); p.r(t(lighten(col, 0.3)), x + 1, y + 1, 9, 1);
  p.r(t(mix(P.u3, P.u1, 0.3)), x + 2, y + 3, 7, 3); p.r(t(darken(col, 0.2)), x + 2, y + 6, 7, Math.max(1, h - 11)); p.r(t(mix(P.u3, P.u1, 0.5)), x + 2, y + h - 5, 7, 2);
}
// a fence of posts and rails or chain link along y
function fence(p, x0, x1, y, h, kind = 'rail', c = P.s2) {
  const t = (q) => p.n > 0.45 ? nm(q, 0.45) : q;
  if (kind === 'chain') { for (let x = x0; x < x1; x++) for (let yy = 0; yy < h; yy++) if ((x + yy) % 3 === 0 || (x - yy + 300) % 3 === 0) p.a(t(c), 0.55, x, y - h + yy); for (let x = x0; x < x1; x += 12) p.r(t(darken(c, 0.3)), x, y - h - 1, 1, h + 1); p.r(t(darken(c, 0.2)), x0, y - h - 1, x1 - x0, 1); return; }
  if (kind === 'picket') { for (let x = x0; x < x1; x += 3) { p.r(t(P.white), x, y - h, 2, h); p.r(t(P.s4), x + 1, y - h + 1, 1, h - 1); } p.r(t(P.s5), x0, y - h + 2, x1 - x0, 1); p.r(t(P.s5), x0, y - 3, x1 - x0, 1); return; }
  if (kind === 'railings') { for (let x = x0; x < x1; x += 2) { p.r(t(INK), x, y - h, 1, h); } p.r(t(INK), x0, y - h + 1, x1 - x0, 1); p.r(t(INK), x0, y - 2, x1 - x0, 1); for (let x = x0; x < x1; x += 2) p.r(t(P.y1), x, y - h - 1); return; }
  for (let x = x0; x < x1; x += 8) p.r(t(darken(c, 0.3)), x, y - h, 2, h);
  p.r(t(c), x0, y - h + 1, x1 - x0, 1); p.r(t(c), x0, y - (h >> 1), x1 - x0, 1);
}

// ---------------------------------------------------------------- the street (front)
// Repaints the sidewalk in the district's paving with its edge and kerb and, where the district has them, tram rails,
// a bike lane, bollards and gratings; then puts back the door step and the building's shadow.
function street(p, o) {
  const y0 = ROOM_H, y1 = ROOM_H + 26, x0 = EX0, x1 = EX0 + EXW;
  paving(p, x0, x1, y0, y1, o.pave, o.paveO || {});
  if (o.edge) { p.r(o.edge, x0, y1 - 3, x1 - x0, 1); p.r(darken(o.edge, 0.3), x0, y1 - 2, x1 - x0, 1); }
  const kc = o.kerb || [P.s4, P.s3, P.s2];
  p.r(kc[0], x0, y1, x1 - x0, 1); p.r(kc[1], x0, y1 + 1, x1 - x0, 1); p.r(kc[2], x0, y1 + 2, x1 - x0, 1); p.r(INK, x0, y1 + 3, x1 - x0, 1);
  for (let x = x0 + 5; x < x1; x += 24) p.r(darken(kc[1], 0.2), x, y1, 1, 3);
  p.a(INK, 0.25, x0, y0, x1 - x0, 2);
  const dx = DOOR_X0 - 3;
  p.r(INK, dx, y0, 22, 4); p.r(o.step || P.c3, dx + 1, y0, 20, 2); p.r(darken(o.step || P.c3, 0.15), dx + 1, y0 + 2, 20, 1);
  if (p.n > 0.45) p.a(P.y3, 0.18, dx - 1, y0 + 4, 24, 8);
  for (const gx of o.drains || [-150, 250]) { p.r(INK, gx, y1 + 4, 8, 3); for (let k = 0; k < 8; k += 2) p.r(P.s2, gx + k, y1 + 5); }
  if (o.rails) tramRails(p, x0, x1, y1 + 14);
  if (o.lane) { p.r(o.lane, x0, y1 + 4, x1 - x0, 8); for (let x = x0; x < x1; x += 48) bikeGlyph(p, x + 16, y1 + 6); p.r(P.s5, x0, y1 + 12, x1 - x0, 1); }
  if (o.bollards) for (const bx of o.bollards) bollard(p, bx, y1 - 1, o.bollardC);
}
function tramRails(p, x0, x1, y) {
  for (const ry of [y, y + 9]) { p.r(INK, x0, ry, x1 - x0, 1); p.r(p.n > 0.45 ? P.s2 : P.s4, x0, ry + 1, x1 - x0, 1); p.r(P.s1, x0, ry + 2, x1 - x0, 1); }
}
function bikeGlyph(p, x, y) { const c = P.white; p.r(c, x, y + 2, 2, 2); p.r(c, x + 5, y + 2, 2, 2); p.r(c, x + 2, y + 1, 3, 1); p.r(c, x + 3, y, 1, 1); }
function bollard(p, x, base, c = [P.y1, P.y2]) {
  p.r(INK, x - 1, base - 8, 4, 8); p.r(c[0], x, base - 7, 2, 7); p.r(c[1], x, base - 7, 1, 6); p.r(INK, x - 1, base - 9, 4, 1); p.a(INK, 0.25, x + 3, base - 2, 2, 2);
}
// a vehicle at the kerb, seen side on, big
function streetVan(p, x, base, col, o = {}) {
  const night = p.n > 0.45, t = (c) => night ? nm(c, 0.35) : c;
  const W = o.w || 46, H = o.h || 20;
  p.a(INK, 0.3, x + 2, base - 1, W, 2);
  p.r(INK, x, base - H, W, H - 2); p.r(t(col), x + 1, base - H + 1, W - 2, H - 5); p.r(t(lighten(col, 0.25)), x + 1, base - H + 1, W - 2, 1);
  if (o.stripe) p.r(t(o.stripe), x + 1, base - 10, W - 2, 2);
  if (o.cross) { const cx = x + 14; p.r(t(P.r2), cx, base - H + 4, 3, 9); p.r(t(P.r2), cx - 3, base - H + 7, 9, 3); }
  const cx = o.left ? x : x + W - 12;
  p.r(INK, cx + 1, base - H + 2, 10, 8); p.r(t(P.u1), cx + 2, base - H + 3, 8, 6); p.r(t(P.u3), cx + 3, base - H + 3, 3, 2);
  for (const wx of [x + 6, x + W - 13]) { p.r(INK, wx, base - 6, 7, 6); p.r(P.s2, wx + 2, base - 4, 3, 3); }
  if (o.beacons) { p.r(INK, x + 4, base - H - 2, 8, 2); p.r(night ? P.r3 : P.r2, x + 5, base - H - 2, 3, 1); p.r(night ? P.u3 : P.u2, x + 8, base - H - 2, 3, 1); if (night) { p.a(P.r3, 0.22, x - 6, base - H - 8, 14, 12); p.a(P.u3, 0.22, x + 8, base - H - 8, 14, 12); } }
  if (night) p.a(P.y3, 0.3, o.left ? x - 10 : x + W, base - 9, 10, 4);
}
function streetCar(p, x, base, col, dir = 1) {
  const night = p.n > 0.45, t = (c) => night ? nm(c, 0.35) : c;
  p.a(INK, 0.3, x + 2, base - 1, 30, 2);
  p.r(INK, x, base - 9, 30, 7); p.r(t(col), x + 1, base - 8, 28, 5); p.r(t(lighten(col, 0.3)), x + 1, base - 8, 28, 1);
  p.r(INK, x + 6, base - 14, 17, 6); p.r(t(col), x + 7, base - 13, 15, 5); p.r(t(P.u3), x + 8, base - 13, 6, 3); p.r(t(P.u2), x + 15, base - 13, 6, 3);
  for (const wx of [x + 4, x + 21]) { p.r(INK, wx, base - 5, 6, 5); p.r(P.s3, wx + 2, base - 4, 2, 2); }
  p.r(night ? P.y3 : P.y2, dir > 0 ? x + 28 : x + 1, base - 7, 1, 2); p.r(P.r2, dir > 0 ? x + 1 : x + 28, base - 7, 1, 2);
  if (night) p.a(P.y3, 0.25, dir > 0 ? x + 30 : x - 12, base - 9, 12, 5);
}

// ---------------------------------------------------------------- the building band (front, over the facade)
// The upper-storey windows interiors.js draws either side of the sign, so a company can dress them (shutters, boxes,
// awnings, blinds, lintels) to match its building outside.
function bandWindows(name) {
  const lines = signLines(String(name || '').toUpperCase(), 116);
  const tw = Math.max(...lines.map(l => textWidth(l)), 10), pw = tw + 11 + 14, px = Math.round(ROOM_W / 2 - pw / 2);
  const out = [];
  for (const side of [-1, 1]) for (let k = 0; k < 14; k++) {
    const wx = side < 0 ? RX0 + 10 + k * 16 : RX1 - 22 - k * 16;
    if (side < 0 ? wx + 12 > px - 4 : wx < px + pw + 4) continue;
    out.push([wx, ROOF + 10, side, k]);
  }
  return { wins: out, sign: [px, px + pw] };
}
function dressBand(p, env, o) {
  const { wins, sign } = bandWindows(env.name);
  for (const [wx, wy, side, k] of wins) {
    if (o.lintel) { p.r(INK, wx - 2, wy - 3, 16, 3); p.r(o.lintel, wx - 1, wy - 2, 14, 1); p.r(lighten(o.lintel, 0.3), wx + 5, wy - 3, 2, 2); }
    if (o.arch) { p.r(INK, wx, wy - 3, 12, 1); p.r(INK, wx - 1, wy - 2, 1, 2); p.r(INK, wx + 12, wy - 2, 1, 2); p.r(o.arch, wx, wy - 2, 12, 2); p.r(lighten(o.arch, 0.3), wx + 5, wy - 3, 2, 1); }
    if (o.shutters) for (const sx of [wx - 4, wx + 13]) { p.r(INK, sx, wy, 4, 18); p.r(o.shutters, sx + 1, wy + 1, 2, 16); for (let j = 2; j < 17; j += 2) p.r(darken(o.shutters, 0.3), sx + 1, wy + j, 2, 1); }
    if (o.awning) { const [a, b] = o.awning; p.r(INK, wx - 2, wy - 2, 16, 1); for (let j = 0; j < 14; j++) p.r(((j >> 1) & 1) ? a : b, wx - 1 + j, wy - 1, 1, 5); for (let j = 0; j < 14; j += 2) p.r(((j >> 1) & 1) ? a : b, wx - 1 + j, wy + 4, 1, 1); p.r(INK, wx - 1, wy + 5, 14, 0); }
    if (o.boxes) { p.r(INK, wx - 1, wy + 16, 14, 4); p.r(o.boxes, wx, wy + 17, 12, 2); p.r(P.g2, wx, wy + 15, 12, 1); for (let j = 0; j < 12; j += 2) p.r([P.k0, P.r3, P.y2, P.white][(j + k) % 4], wx + j + ((k + j) & 1), wy + 14, 1, 2); }
    if (o.balcony) { p.r(INK, wx - 2, wy + 10, 16, 1); for (let j = 0; j < 16; j += 2) p.r(INK, wx - 2 + j, wy + 11, 1, 7); p.r(INK, wx - 2, wy + 17, 16, 1); }
    if (o.blinds && p.n < 0.45) { const nb = (k * 7 + (side > 0 ? 3 : 0)) % 4; for (let j = 0; j < nb * 2; j++) p.r(j & 1 ? P.s4 : P.s5, wx + 2, wy + 2 + j, 8, 1); }
    if (o.win) o.win(p, wx, wy, side, k);
  }
  return { wins, sign };
}

// ---------------------------------------------------------------- the rooftop
// interiors.js puts a generic vent and antenna on every parapet; a company clears that strip (sky and its own
// backdrop, redrawn) and stands its own roof there instead.
function reroof(ctx, K, env, view, draw) {
  const p = bpen(ctx, env, 'roof');
  ctx.save(); ctx.beginPath(); ctx.rect(env.X(RX0 - 8), env.Y(ROOF - 30), RX1 - RX0 + 16, 29); ctx.clip();
  skyStrip(p, RX0 - 8, ROOF - 30, RX1 - RX0 + 16, 29);
  stars(p, RX0 - 8, RX1 + 8, ROOF - 30, ROOF - 1, 12, hashStr(String(env.id)) + 99);
  if (view.backdrop) view.backdrop(ctx, K, env);
  ctx.restore();
  if (draw) draw(p);
}
const roofKit = {
  plant(p, x, w = 16, h = 8) { p.r(INK, x, ROOF - h, w, h); p.r(P.s3, x + 1, ROOF - h + 1, w - 2, h - 1); p.r(P.s4, x + 1, ROOF - h + 1, w - 2, 1); for (let k = 2; k < w - 2; k += 3) p.r(P.s2, x + k, ROOF - h + 3, 2, h - 4); },
  chimneyStack(p, x, h = 14, pots = 3, brick = P.r1) { const w = pots * 3 + 2; p.r(INK, x - 1, ROOF - h - 1, w + 2, h + 1); p.r(brick, x, ROOF - h, w, h); p.r(lighten(brick, 0.25), x, ROOF - h, 1, h); for (let y = ROOF - h + 3; y < ROOF; y += 3) p.r(darken(brick, 0.25), x, y, w, 1); p.r(INK, x - 2, ROOF - h - 3, w + 4, 3); p.r(P.c3, x - 1, ROOF - h - 2, w + 2, 1); for (let k = 0; k < pots; k++) { p.r(INK, x + k * 3, ROOF - h - 6, 3, 3); p.r(P.y0, x + 1 + k * 3, ROOF - h - 6, 1, 3); } },
  flag(p, x, h, col, col2 = P.white) { p.r(INK, x, ROOF - h, 1, h); p.r(P.y2, x, ROOF - h - 1); p.r(INK, x + 1, ROOF - h, 10, 7); p.r(col, x + 1, ROOF - h + 1, 9, 5); p.r(col2, x + 1, ROOF - h + 3, 9, 1); },
  antenna(p, x, h) { p.r(INK, x, ROOF - h, 1, h); p.r(INK, x - 2, ROOF - h + 4, 5, 1); p.r(p.n > 0.45 ? P.r3 : P.r2, x, ROOF - h - 1); },
  solar(p, x, n) { for (let k = 0; k < n; k++) { const sx = x + k * 11; p.r(INK, sx, ROOF - 7, 10, 5); p.r(P.u1, sx + 1, ROOF - 6, 8, 3); p.r(P.u3, sx + 1, ROOF - 6, 8, 1); p.r(P.u2, sx + 3, ROOF - 5, 1, 2); p.r(P.u2, sx + 6, ROOF - 5, 1, 2); p.r(INK, sx + 2, ROOF - 2, 1, 2); p.r(INK, sx + 7, ROOF - 2, 1, 2); } },
  stacks(p, x, n, h = 16) { for (let k = 0; k < n; k++) { const sx = x + k * 9; p.r(INK, sx, ROOF - h, 5, h); p.r(P.s4, sx + 1, ROOF - h + 1, 3, h - 1); p.r(P.s5, sx + 1, ROOF - h + 1, 1, h - 1); p.r(INK, sx - 1, ROOF - h - 2, 7, 2); p.r(P.s2, sx, ROOF - h - 1, 5, 1); if (p.n < 0.45) for (let j = 0; j < 4; j++) p.a(P.white, 0.45 - j * 0.1, sx + 1 + j, ROOF - h - 5 - j * 3, 3, 2); } },
  railing(p, x0, x1, c = P.s2) { p.r(INK, x0, ROOF - 6, x1 - x0, 1); p.r(c, x0, ROOF - 5, x1 - x0, 1); for (let x = x0; x < x1; x += 5) p.r(INK, x, ROOF - 6, 1, 6); },
  tank(p, x) { p.r(INK, x - 1, ROOF - 17, 12, 11); p.r(P.w2, x, ROOF - 16, 10, 9); for (let k = 1; k < 10; k += 3) p.r(P.w1, x + k, ROOF - 16, 1, 9); p.r(P.w3, x, ROOF - 16, 10, 1); p.r(INK, x - 1, ROOF - 19, 12, 2); p.r(P.w0, x + 1, ROOF - 21, 8, 2); p.r(INK, x + 1, ROOF - 6, 1, 6); p.r(INK, x + 8, ROOF - 6, 1, 6); p.r(INK, x + 1, ROOF - 3, 8, 1); },
  skylights(p, x0, x1) { for (let x = x0; x < x1; x += 20) { for (let k = 0; k < 7; k++) { p.r(INK, x + k, ROOF - k - 1, 1, k + 1); p.r(P.s2, x + k + 1, ROOF - k, 1, k); } p.r(INK, x + 7, ROOF - 8, 9, 1); p.r(p.n > 0.45 ? P.y2 : P.u3, x + 8, ROOF - 7, 7, 7); p.r(INK, x + 15, ROOF - 8, 1, 8); } },
};
function gableClock(p, x, h, wall, stone, date) {
  const w = 34, base = ROOF;
  for (let k = 0; k < h; k++) { const half = Math.round((w / 2) * Math.min(1, (h - k) / (h * 0.62))); p.r(INK, x + 17 - half - 1, base - k - 1, half * 2 + 2, 1); p.r(k < 3 ? darken(wall, 0.2) : wall, x + 17 - half, base - k - 1, half * 2, 1); if (half > 2) p.r(lighten(wall, 0.2), x + 17 - half, base - k - 1, 1, 1); }
  p.r(INK, x + 15, base - h - 2, 5, 2); p.r(stone, x + 16, base - h - 1, 3, 1);
  disc(p, x + 17, base - h + 10, 5, (dx, dy, d) => d > 4.3 ? INK : d > 3.4 ? stone : (p.n > 0.45 ? P.y3 : P.c4));
  p.r(INK, x + 17, base - h + 7, 1, 3); p.r(INK, x + 17, base - h + 10, 2, 1);
  if (date) { p.r(INK, x + 9, base - 6, 17, 5); p.r(stone, x + 10, base - 5, 15, 3); for (let k = 0; k < 4; k++) p.r(P.c1, x + 11 + k * 4, base - 4, 2, 1); }
}
function disc(p, cx, cy, r, fn) {
  for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y++) for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy);
    if (d <= r) { const c = fn(dx, dy, d); if (c) p.r(c, x, y); }
  }
}
// a shopfront on a neighbour's ground floor: awning, glass, a door
function shopfront(p, x0, x1, base, awn, frame) {
  const n = p.n > 0.45, y = base - 24;
  p.r(INK, x0, y, x1 - x0, 24); p.r(frame, x0 + 1, y + 1, x1 - x0 - 2, 23);
  p.r(n ? P.y2 : mix(P.u2, P.u3, 0.3), x0 + 3, y + 9, x1 - x0 - 6, 13); if (!n) p.a(P.white, 0.4, x0 + 5, y + 10, 2, 8);
  for (let x = x0 + 3; x < x1 - 3; x += 12) p.r(frame, x, y + 9, 1, 13);
  p.r(INK, x0 - 2, y, x1 - x0 + 4, 1);
  for (let k = 0; k < x1 - x0 + 4; k++) p.r(((k >> 2) & 1) ? awn[0] : awn[1], x0 - 2 + k, y + 1, 1, 5);
  for (let k = 0; k < x1 - x0 + 4; k += 4) p.r(((k >> 2) & 1) ? awn[0] : awn[1], x0 - 2 + k, y + 6, 2, 1);
}

// ---------------------------------------------------------------- 7x7 marks
// A mark is 7 rows of 7 characters; '.' leaves the box's background, other characters index the colour map.
function markFrom(rows, map, bg) {
  return (ctx, K, x, y) => {
    if (bg) { ctx.fillStyle = bg; ctx.fillRect(x, y, 7, 7); ctx.fillStyle = lighten(bg, 0.3); ctx.fillRect(x, y, 7, 1); }
    rows.forEach((row, j) => { for (let i = 0; i < 7; i++) { const c = map[row[i]]; if (c) { ctx.fillStyle = c; ctx.fillRect(x + i, y + j, 1, 1); } } });
  };
}

// ---------------------------------------------------------------- window panes
// A pane shows a few readable pixels of what lies outside: ground and far things below its horizon line, tall
// things rising into the upper panes, then a glint (by day) or a star (at night).
function paneFinish(p) {
  const k = p.rnd(), x = 1 + ((p.rnd() * (p.w - 2)) | 0), y = (p.rnd() * 3) | 0;
  if (p.n > 0.45) { if (k < 0.7) p.r(P.s5, x, y); }
  else { p.a(P.white, 0.55, 2, 1, 1, 3); p.a(P.white, 0.55, 3, 0, 1, 2); p.a(P.white, 0.3, p.w - 4, 3, 1, 2); }
}
// a skyline sampled at the window's place in the room, so panes side by side agree
function wSkyline(p, base, hmin, hmax, cols, d = 0.3, bw = 4, seed = 1) {
  for (let lx = 0; lx < p.w; lx++) {
    const wx = p.wx + lx + 4000, i = Math.floor(wx / bw), h = hmin + (hash2(i, seed) % (hmax - hmin + 1));
    const col = cols[hash2(seed, i) % cols.length], edge = wx % bw === 0;
    p.r(p.tone(edge ? darken(col, 0.2) : col, d), lx, base - h, 1, h);
    if (!edge && (wx & 1)) for (let y = base - h + 1; y < base; y += 2) { const k = (hash2(wx, y * 3 + seed) % 1000) / 1000; p.r(p.lit(k, 0.4) ? P.y2 : p.tone(darken(col, 0.18), d), lx, y); }
  }
}
function wGround(p, y, c, d = 0) { p.r(p.tone(c, d), 0, y, p.w, p.h - y); }
function wWater(p, y, seed = 1) {
  for (let yy = y; yy < p.h; yy++) p.r(p.tone(mix(P.u3, P.u1, (yy - y) / Math.max(1, p.h - y)), 0.3 * Math.max(0, 1 - (yy - y) / 6)), 0, yy, p.w, 1);
  for (let k = 0; k < p.w; k += 3) { const g = hash2(p.wx + k + 4000, seed) % 5; if (g < 2) p.r(p.n > 0.45 ? (g ? P.y1 : p.tone(P.u2, 0)) : lighten(P.u3, 0.5), k + g, y + 1 + (g ? 2 : 0), 2, 1); }
}
function wRidge(p, base, amp, col, d, f = 0.12, seed = 1, snow = null) {
  for (let lx = 0; lx < p.w; lx++) {
    const x = p.wx + lx, t = Math.round(base - amp * (0.6 + 0.4 * Math.sin(x * f + seed) * Math.cos(x * f * 0.37 + seed)));
    p.r(p.tone(col, d), lx, t, 1, p.h - t);
    if (snow != null && t < snow) p.r(p.tone(P.white, d * 0.5), lx, t, 1, Math.max(1, snow - t));
  }
}
function wTrees(p, base, seed = 3, col = P.g2) {
  for (let lx = -2; lx < p.w + 2; lx += 4) {
    const k = hash2(p.wx + lx + 4000, seed) % 3, cy = base - 3 - k;
    p.r(p.tone(P.w1, 0.1), lx + 1, base - 2, 1, 2);
    p.r(p.tone(darken(col, 0.2), 0.1), lx - 1, cy - 1, 5, 4); p.r(p.tone(col, 0.1), lx, cy - 2, 3, 4); p.r(p.tone(lighten(col, 0.3), 0.1), lx, cy - 2, 2, 1);
  }
}
const pick = (g, n, salt = 0) => hash2((g.wx | 0) + 4000, 77 + salt) % n;

// ---------------------------------------------------------------- districts
// Each district has a way of paving its street, its kerb, bollards; the companies add their own pieces on top.
const STREETS = {
  financial: { pave: 'setts', kerb: [P.s4, P.s3, P.s1], step: P.c3, bollards: [-180, -124, 304, 364], bollardC: [P.y0, P.y2] },
  civic: { pave: 'slab', paveO: { base: P.c3, light: P.c4, joint: P.c2 }, edge: P.u2, kerb: [P.c4, P.c3, P.c2], step: P.c4 },
  health: { pave: 'slab', paveO: { base: mix(P.s5, P.c4, 0.5), light: P.white, joint: P.t3 }, edge: P.t2, kerb: [P.s5, P.s4, P.s3], step: P.s5 },
  insurance: { pave: 'brick', paveO: { base: P.r2, alt: P.w2, joint: P.c1 }, edge: P.c2, kerb: [P.c3, P.c2, P.c1], step: P.c3 },
  legal: { pave: 'setts', paveO: { cols: [P.s1, P.s0, mix(P.s1, P.w1, 0.3), P.s1], joint: P.ink2 }, edge: P.y0, kerb: [P.s2, P.s1, P.s0], step: P.s3, bollards: [-160, 344], bollardC: [P.w1, P.y0] },
  quay: { pave: 'boards', kerb: [P.s3, P.s2, P.s1], step: P.w3 },
  park: { pave: 'concrete', kerb: [P.s4, P.s3, P.s2], step: P.s4 },
};

// ---------------------------------------------------------------- more pieces
// the upper storeys of a tall building rising above the cutaway's parapet (a tower's shaft, set back)
function upper(p0, x0, x1, top, o) {
  // the band below is the building's own face, which keeps its day colours: the upper floors only darken a little
  const p = { ...p0, tone: (c) => (p0.n > 0.45 ? nm(c, 0.4 * p0.n) : c) };
  neighbour(p, x0, x1, top, { ...o, side: 1, base: ROOF - 1, gh: 2, d: 0, noShadow: true });
  p.r(INK, x0 - 1, top - 1, 1, ROOF - top); p.r(INK, x1, top - 1, 1, ROOF - top);
  p.r(darken(o.base_c, 0.3), x1 - 2, top + 2, 2, ROOF - top - 3);
  p.a(INK, 0.3, x0, ROOF - 3, x1 - x0, 2);
}
// a lattice of tall masts with crosstrees and a lamp at the top (a marina's or a tall ship's)
function masts(p, x0, x1, wy, hmin, hmax, seed, d = 0.3) {
  const rnd = mulberry32(seed), c = p.tone(P.w1, d), cl = p.tone(P.w3, d), rig = p.tone(P.s2, d);
  for (let x = x0; x < x1;) {
    const h = hmin + ((rnd() * (hmax - hmin)) | 0), top = wy - h;
    p.r(c, x, top, 2, h); p.r(cl, x, top, 1, h);
    for (let k = 1; k < 4; k++) { const yy = top + Math.round(k * h / 4.5), half = 9 - k * 2; p.r(c, x - half, yy, half * 2 + 2, 1); }
    for (let k = 0; k < h; k += 3) { p.r(rig, x - Math.round((h - k) * 0.12), top + k); p.r(rig, x + 1 + Math.round((h - k) * 0.12), top + k); }
    p.r(p.tone(P.r2, d), x + 2, top + 1, 5, 2);
    if (p.n > 0.45) p.r(P.y3, x, top - 1, 2, 1);
    x += 18 + ((rnd() * 22) | 0);
  }
}
// a gas holder: a round steel frame with columns and girders, the bell inside
function gasHolder(p, cx, base, r, h, d = 0.5) {
  const t = p.tone, frame = t(P.r1, d), bell = t(P.s3, d), belld = t(P.s2, d), top = base - h;
  p.r(bell, cx - r + 2, top + 10, r * 2 - 4, h - 10); p.r(t(P.s4, d), cx - r + 2, top + 10, r - 2, h - 10); p.r(belld, cx + r - 6, top + 10, 4, h - 10);
  for (let k = 0; k <= 6; k++) { const x = Math.round(cx - r + k * (2 * r) / 6); p.r(frame, x, top, 2, h); }
  for (let y = top; y < base; y += Math.round(h / 4)) p.r(frame, cx - r, y, r * 2 + 2, 1);
  for (let k = 0; k < 6; k++) { const x = Math.round(cx - r + k * (2 * r) / 6); for (let j = 0; j < Math.round(h / 4); j++) p.r(frame, x + Math.round(j * (2 * r / 6) / (h / 4)), top + j); }
}
// factory sheds with sawtooth roofs (the glazed side facing the light)
function sawtooth(p, x0, x1, base, h, d = 0.4, wall = P.w2) {
  const t = p.tone;
  p.r(t(wall, d), x0, base - h, x1 - x0, h); p.r(t(lighten(wall, 0.2), d), x0, base - h, 1, h);
  for (let x = x0, k = 0; x < x1; x += 4, k++) { const k2 = hash2(x, 9) % 3; p.r(p.lit(k2 / 3, 0.34) ? P.y2 : t(darken(wall, 0.35), d), x + 1, base - h + 3, 2, 3); }
  for (let x = x0; x < x1 - 1; x += 12) for (let k = 0; k < 8; k++) { p.r(t(P.s1, d), x + k, base - h - k * 0.75 | 0, 12 - k, 1); p.r(p.n > 0.45 ? P.y1 : t(P.u3, d), x + 11 - (k >> 2), base - h - 6 + k, 1, 1); }
}
// an elevated highway on piers with traffic
function overpass(p, x0, x1, y, seed, d = 0.3) {
  const t = p.tone, rnd = mulberry32(seed);
  for (let x = x0 + 20; x < x1; x += 70) { p.r(t(P.s3, d), x, y + 6, 8, HZ - y); p.r(t(P.s4, d), x, y + 6, 2, HZ - y); p.r(t(P.s2, d), x - 3, y + 6, 14, 3); }
  p.r(t(P.s4, d), x0, y, x1 - x0, 6); p.r(t(P.s5, d), x0, y, x1 - x0, 1); p.r(t(P.s2, d), x0, y + 4, x1 - x0, 2);
  for (let x = x0; x < x1; x += 4) p.r(t(P.s2, d), x, y - 2, 1, 2); p.r(t(P.s3, d), x0, y - 2, x1 - x0, 1);
  for (let x = x0 + 6; x < x1;) { const k = rnd(), c = rnd(); if (k < 0.35) lorry(p, x, y, BOXC[(c * 4) | 0], d, c < 0.5 ? 1 : -1, [P.white, P.r2, P.u2, P.s4][(k * 11 | 0) % 4]); else car(p, x, y, BOXC[(c * 6) | 0], d, c < 0.5 ? 1 : -1); x += 18 + ((rnd() * 30) | 0); }
  if (p.n > 0.45) for (let x = x0 + 10; x < x1; x += 40) { p.r(t(P.s2, d), x, y - 12, 1, 10); p.r(t(P.s2, d), x, y - 12, 4, 1); p.r(P.y3, x + 3, y - 11, 2, 1); p.a(P.y3, 0.2, x, y - 10, 8, 8); }
}
function waterTower(p, x, base, h, d = 0.35) {
  const t = p.tone, top = base - h;
  for (const lx of [x - 6, x - 2, x + 2, x + 6]) p.r(t(P.w0, d), lx, top + 14, 1, h - 14);
  p.r(t(P.w0, d), x - 6, top + 22, 13, 1); p.r(t(P.w0, d), x - 6, top + 30, 13, 1);
  p.r(t(P.w2, d), x - 7, top + 4, 15, 11); for (let k = -6; k < 8; k += 3) p.r(t(P.w1, d), x + k, top + 4, 1, 11); p.r(t(P.w3, d), x - 7, top + 4, 2, 11);
  for (let k = 0; k < 5; k++) p.r(t(P.s1, d), x - 7 + k + 1, top + 4 - k, 15 - 2 * k - 2, 1);
  p.r(t(P.s1, d), x, top - 2, 1, 2);
}
function floodlight(p, x, base, h, d = 0.25) {
  const t = p.tone, top = base - h;
  p.r(t(P.s2, d), x, top, 2, h); p.r(t(P.s3, d), x, top, 1, h);
  p.r(t(P.s1, d), x - 6, top - 6, 14, 7); for (let k = 0; k < 4; k++) for (let j = 0; j < 2; j++) p.r(p.n > 0.45 ? P.y3 : t(P.s5, d), x - 5 + k * 3, top - 5 + j * 3, 2, 2);
  if (p.n > 0.45) { p.a(P.y3, 0.18, x - 14, top - 10, 30, 16); p.a(P.y3, 0.1, x - 30, top + 4, 62, 40); }
}
function bus(p, x, base, o = {}) {
  const night = p.n > 0.45, t = (c) => night ? nm(c, 0.35) : c, W = o.w || 64, col = o.col || P.y2;
  p.a(INK, 0.3, x + 2, base - 1, W, 2);
  p.r(INK, x, base - 22, W, 20); p.r(t(col), x + 1, base - 21, W - 2, 17); p.r(t(lighten(col, 0.3)), x + 1, base - 21, W - 2, 1);
  p.r(t(darken(col, 0.25)), x + 1, base - 8, W - 2, 1); p.r(INK, x + 1, base - 11, W - 2, 1);
  for (let wx = x + 4; wx < x + W - 12; wx += 8) { p.r(t(P.u1), wx, base - 19, 6, 6); p.r(t(P.u3), wx, base - 19, 3, 2); }
  p.r(t(P.u1), x + W - 10, base - 19, 8, 8); p.r(INK, x + W - 3, base - 20, 2, 2);
  if (o.label) p.r(INK, x + 8, base - 10, 22, 1);
  for (const wx of [x + 8, x + W - 16]) { p.r(INK, wx, base - 6, 8, 6); p.r(P.s2, wx + 2, base - 4, 4, 3); }
  p.r(night ? P.y3 : P.y1, x + W - 2, base - 8, 1, 2); if (o.stop) { p.r(INK, x + W, base - 18, 5, 5); p.r(P.r2, x + W + 1, base - 17, 3, 3); }
}
// a modern tram, side on, at a stop
function tram(p, x, base, W = 96) {
  const night = p.n > 0.45, t = (c) => night ? nm(c, 0.3) : c;
  p.a(INK, 0.3, x + 2, base - 1, W, 2);
  p.r(INK, x, base - 26, W, 24); p.r(t(P.s5), x + 1, base - 25, W - 2, 21); p.r(t(P.white), x + 1, base - 25, W - 2, 1);
  p.r(t(P.u2), x + 1, base - 9, W - 2, 3); p.r(t(P.y2), x + 1, base - 6, W - 2, 1);
  for (let wx = x + 4; wx < x + W - 6; wx += 10) { p.r(night ? P.y3 : t(P.u1), wx, base - 22, 8, 9); if (!night) p.r(t(P.u3), wx, base - 22, 4, 3); }
  for (const dx of [x + 24, x + W - 34]) { p.r(INK, dx, base - 23, 9, 19); p.r(t(P.s3), dx + 1, base - 22, 3, 17); p.r(t(P.s3), dx + 5, base - 22, 3, 17); }
  p.r(INK, x + W / 2 - 6, base - 30, 12, 4); p.r(t(P.s2), x + W / 2 - 5, base - 29, 10, 2);
  p.r(INK, x + W / 2, base - 44, 1, 14); p.r(INK, x + W / 2 - 6, base - 44, 13, 1);
  p.r(INK, x - 2, base - 4, W + 4, 2);
  if (night) p.a(P.y3, 0.2, x - 4, base - 28, W + 8, 26);
}
// a bucket truck (utility line truck), side on
function lineTruck(p, x, base) {
  const night = p.n > 0.45, t = (c) => night ? nm(c, 0.35) : c;
  p.a(INK, 0.3, x + 2, base - 1, 56, 2);
  p.r(INK, x, base - 12, 56, 10); p.r(t(P.white), x + 1, base - 11, 54, 7); p.r(t(P.y2), x + 1, base - 7, 54, 2);
  for (let k = 0; k < 4; k++) p.r(t(P.s3), x + 4 + k * 8, base - 10, 6, 3);
  p.r(INK, x + 40, base - 20, 16, 18); p.r(t(P.white), x + 41, base - 19, 14, 14); p.r(t(P.u1), x + 46, base - 18, 8, 6); p.r(t(P.u3), x + 47, base - 18, 3, 2);
  // boom folded back over the bed with the bucket
  for (let k = 0; k < 30; k++) p.r(t(P.y1), x + 8 + k, base - 15 - Math.round(k * 0.18), 1, 2);
  p.r(INK, x + 3, base - 22, 8, 8); p.r(t(P.y2), x + 4, base - 21, 6, 6); p.r(t(P.y1), x + 4, base - 17, 6, 2);
  p.r(INK, x + 36, base - 22, 3, 8);
  for (const wx of [x + 6, x + 22, x + 44]) { p.r(INK, wx, base - 6, 7, 6); p.r(P.s2, wx + 2, base - 4, 3, 3); }
  p.r(night ? P.y2 : P.y1, x + 44, base - 22, 4, 1);
}
function cableDrum(p, x, base, r, col = P.w2) {
  disc(p, x, base - r, r, (dx, dy, d) => d > r - 1 ? INK : d < 2 ? P.s1 : d > r - 2.5 ? (dx + dy < 0 ? lighten(col, 0.25) : col) : (Math.round(d) % 2 ? P.s2 : P.s1));
}
function transformer(p, x, base) {
  p.r(INK, x, base - 16, 18, 16); p.r(P.s3, x + 1, base - 15, 16, 14); for (let k = 2; k < 16; k += 3) p.r(P.s2, x + k, base - 15, 1, 14); p.r(P.s4, x + 1, base - 15, 16, 1);
  for (const ix of [x + 3, x + 8, x + 13]) { p.r(INK, ix, base - 24, 3, 9); for (let j = 0; j < 8; j += 2) p.r(P.c4, ix, base - 23 + j, 3, 1); }
  p.r(INK, x + 5, base - 10, 8, 5); p.r(P.y2, x + 6, base - 9, 6, 3); p.r(INK, x + 9, base - 9, 1, 3);
}
function pallets(p, x, base, n = 2) {
  for (let k = 0; k < n; k++) { const y = base - 4 - k * 6; p.r(INK, x, y, 18, 4); p.r(P.w3, x + 1, y + 1, 16, 1); p.r(P.w2, x + 1, y + 2, 16, 1); p.r(INK, x + 4, y + 2, 2, 2); p.r(INK, x + 12, y + 2, 2, 2); if (k > 0) { p.r(INK, x + 1, y - 0, 16, 1); } p.r(INK, x + 1, y - 2, 16, 2); p.r(k & 1 ? P.c3 : P.s4, x + 2, y - 2, 14, 1); }
}
// a shipping container on the ground, end on or side on
function container(p, x, base, w, col, ink = INK) {
  const night = p.n > 0.45, t = (c) => night ? nm(c, 0.4) : c;
  p.r(ink, x, base - 13, w, 13); p.r(t(col), x + 1, base - 12, w - 2, 11); p.r(t(lighten(col, 0.25)), x + 1, base - 12, w - 2, 1);
  for (let k = 3; k < w - 2; k += 3) p.r(t(darken(col, 0.25)), x + k, base - 11, 1, 10);
  p.r(t(darken(col, 0.35)), x + 1, base - 2, w - 2, 1);
}
function shrubs(p, x0, x1, base, seed = 1) {
  const rnd = mulberry32(seed), n = p.n > 0.45;
  for (let x = x0; x < x1; x += 7) { const h = 5 + ((rnd() * 4) | 0), w = 8 + ((rnd() * 3) | 0); p.r(INK, x - 1, base - h - 1, w + 2, h + 1); p.r(n ? nm(P.g1, 0.4) : P.g1, x, base - h, w, h); p.r(n ? nm(P.g2, 0.4) : P.g2, x, base - h, w - 2, h - 2); if (!n) p.r(P.g3, x + 1, base - h, 3, 1); if (rnd() < 0.4 && !n) p.r(P.k1, x + 3, base - h + 2, 1, 1); }
}
function flowerBed(p, x0, x1, y, h = 6) {
  const n = p.n > 0.45;
  p.r(INK, x0, y - h, x1 - x0, h); p.r(n ? P.w0 : P.w1, x0 + 1, y - h + 1, x1 - x0 - 2, h - 2);
  for (let x = x0 + 1; x < x1 - 1; x++) { const k = hash2(x, y) % 5; p.r(n ? nm(P.g1, 0.4) : P.g2, x, y - h - 2, 1, 3); if (k < 2 && !n) p.r([P.k0, P.y2, P.white, P.r3][hash2(y, x) % 4], x, y - h - 3 - (k & 1)); }
  p.r(n ? P.s1 : P.c3, x0, y - 1, x1 - x0, 1);
}
function lampPost(p, x, base, h = 34, head = 'iron') {
  const n = p.n > 0.45;
  p.r(INK, x - 1, base - 3, 4, 3); p.r(INK, x, base - h, 2, h);
  if (head === 'iron') { p.r(INK, x - 2, base - h - 6, 6, 6); p.r(n ? P.y3 : P.s4, x - 1, base - h - 5, 4, 4); p.r(INK, x - 1, base - h - 8, 4, 2); }
  else { p.r(INK, x, base - h - 1, 9, 2); p.r(INK, x + 6, base - h + 1, 5, 2); p.r(n ? P.y3 : P.s4, x + 7, base - h + 2, 3, 1); }
  if (n) p.a(P.y3, 0.2, x - 8, base - h - 10, 18, 16);
}
function tree(p, x, base, r = 9, col = P.g2) {
  const n = p.n > 0.45, g = n ? nm(col, 0.5) : col, gl = n ? nm(lighten(col, 0.3), 0.5) : lighten(col, 0.3), gd = n ? nm(darken(col, 0.3), 0.5) : darken(col, 0.3);
  p.r(INK, x - 1, base - 9, 4, 9); p.r(n ? P.w0 : P.w1, x, base - 9, 2, 9);
  const cy = base - 8 - r;
  disc(p, x + 1, cy, r + 1, (dx, dy, d) => d > r ? INK : (dx + dy < -r * 0.5 ? gl : dx + dy > r * 0.6 ? gd : g));
  for (let k = 0; k < r * 2; k++) p.r(gd, x + 1 - r + 2 + (hash2(k, x) % (r * 2 - 3)), cy - r + 2 + (hash2(x, k) % (r * 2 - 3)));
  p.a(INK, 0.2, x - r + 2, base - 1, r * 2 + 2, 2);
}
function farCity(p, seed, o = {}) {
  skyline(p, -304, 500, HZ - 12, { wmin: 14, wmax: 30, hmin: o.hmin ?? 118, hmax: o.hmax ?? 176, cols: o.cols || [P.s3, mix(P.s3, P.u3, 0.3), P.c2, P.s4], d: o.d ?? 0.86, seed, gap: 6, styles: ['office', 'glass', 'ribbon'], skip: o.skip });
}

// ================================================================ the companies
const V = {};
const VIEWS_ALL = {};
// a view's front: its own roof, a dressed band, the street, extras
function frontOf(id, o) {
  return (ctx, K, env) => {
    const p = bpen(ctx, env, 'fr');
    if (o.roof) reroof(ctx, K, env, VIEWS_ALL[id], o.roof);
    if (o.band) dressBand(p, env, o.band);
    if (o.street) street(p, o.street);
    if (o.extra) o.extra(p, env);
  };
}
const sidesPave = (p, style, o) => { paving(p, EX0, RX0 - 3, HZ, ROOM_H, style, o); paving(p, RX1 + 3, EX0 + EXW, HZ, ROOM_H, style, o); };

// ---------------------------------------------------------------- Financial District
// Larchmont Community Credit Union: warm brick and cream stone; its windows look out on the leafy promenade and the
// plaza fountain; over the roofs, Harborview's green dome and the towers beyond.
V['fs-onboard-01'] = {
  facade: { kind: 'brick', base: P.w2, light: P.w3, dark: P.w1, trim: P.c4, plate: P.g1, plateEdge: P.c3 },
  mark: markFrom(['...a...', '..aaa..', '.aaaaa.', 'aaabaaa', '.aabaa.', '...b...', '..ccc..'], { a: P.g3, b: P.w1, c: P.c4 }, P.g1),
  window(ctx, K, g) {
    const p = wpen(ctx, K, g, 'fs-onboard-01');
    wSkyline(p, p.hy + 1, 2, p.tall ? 9 : 5, [P.c2, P.s3, P.w3], 0.45, 5, 4);
    wGround(p, p.hy + 1, P.c3, 0.2); p.r(p.tone(P.s3, 0.1), 0, p.hy + 2, p.w, 1);
    if (pick(g, 2)) { const fx = 3 + pick(g, 8, 1); p.r(p.tone(P.c4, 0), fx - 2, p.hy, 6, 2); p.r(p.tone(P.u3, 0), fx, p.hy - 4, 2, 4); p.r(p.tone(P.u4, 0), fx - 1, p.hy - 5, 4, 1); p.r(p.tone(P.white, 0), fx, p.hy - 6, 2, 1); }
    wTrees(p, p.hy + 3, 7, P.g2);
    p.r(p.tone(P.s0, 0), 13, p.hy - 3, 1, 6); p.r(p.n > 0.45 ? P.y3 : p.tone(P.s1, 0), 12, p.hy - 4, 3, 1);
    paneFinish(p);
  },
  backdrop(ctx, K, env) {
    const p = bpen(ctx, env, 'bd');
    puffs(p, -300, 480, -150, 3, 5);
    farCity(p, 21);
    courthouse(p, -24, HZ - 4, 2.0, 0.42);
    skyline(p, -304, 500, HZ, { wmin: 12, wmax: 22, hmin: 30, hmax: 60, cols: [P.c3, P.w3, P.c2, P.s4], d: 0.4, seed: 4, gap: 2, style: 'brick', tank: true });
    treeRow(p, -304, 500, HZ + 2, { d: 0.2, size: 8, seed: 9, trunk: 7 });
  },
  grounds(ctx, K, env) {
    const p = bpen(ctx, env, 'gr', true);
    sidesPave(p, 'setts');
    // Pellham's green townhouse to the left (iron railings at its foot), a brick corner shop to the right
    neighbour(p, -250, -136, -26, { side: -1, kind: 'stone', base_c: P.g1, trim: P.c4, wtrim: P.c4, box: true, seed: 3, fx: 20, fy: 30, ww: 9, wh: 15, ground: (q, a, b, base) => fence(q, a, b, base, 10, 'railings') });
    neighbour(p, 328, 450, -18, { side: 1, kind: 'brick', base_c: mix(P.w2, P.r2, 0.35), trim: P.c3, wtrim: P.c4, seed: 5, fx: 20, fy: 30, ww: 9, wh: 15, ground: (q, a, b, base) => shopfront(q, a + 8, b - 4, base, [P.g2, P.white], P.g1) });
  },
  sideProps: [['tree_round', 10, 150], ['lamp_iron', 30, 157], ['bench', 56, 152]],
  street: [['planter', 36, 184], ['bench', RX0 + 40, 181], ['bin', 130, 182], ['bike_rack', 154, 183], ['planter', 176, 184], ['mailbox', RX1 - 36, 182]],
};
V['fs-onboard-01'].front = frontOf('fs-onboard-01', {
  roof: (q) => { gableClock(q, 79, 20, P.w2, P.c4, true); roofKit.chimneyStack(q, 214, 12, 2, P.r1); q.r(INK, 96, ROOF - 30, 1, 8); q.r(INK, 93, ROOF - 27, 7, 1); q.r(P.y1, 97, ROOF - 29, 3, 1); },
  band: { awning: [P.g2, P.c4] },
  street: { ...STREETS.financial, rails: true },
});

// Harborview Bank: the classic temple in cream stone; it is Harbor*view*: masts and container cranes stand on the
// horizon, Tessellate's glass tower next door.
V['fs-dispute-01'] = {
  facade: { kind: 'stone', base: P.c3, light: P.c4, dark: P.c2, trim: P.white, plate: P.u0, plateEdge: P.y2 },
  mark: markFrom(['...a...', '..a.a..', '...a...', '.aaaaa.', 'a..a..a', '.a.a.a.', '..aaa..'], { a: P.y2 }, P.u0),
  window(ctx, K, g) {
    const p = wpen(ctx, K, g, 'fs-dispute-01');
    const wy = p.hy + 1;
    wSkyline(p, wy, 1, 3, [P.s3, P.c2], 0.6, 6, 2);
    wWater(p, wy, 4);
    // a crane in one pane, masts in another
    const k = pick(g, 3);
    if (k === 0) { const x = 3 + pick(g, 6, 2), c = p.tone(P.r2, 0.25); p.r(c, x, wy - 8, 1, 8); p.r(c, x + 4, wy - 8, 1, 8); p.r(c, x - 5, wy - 9, 13, 1); p.r(c, x + 3, wy - 12, 1, 3); p.r(p.tone(P.white, 0.2), x + 3, wy - 10, 3, 1); }
    else { for (const mx of [2 + pick(g, 4, 3), 9 + pick(g, 4, 4)]) { p.r(p.tone(P.w1, 0.2), mx, wy - 9, 1, 9); p.r(p.tone(P.w1, 0.2), mx - 2, wy - 6, 5, 1); if (p.n > 0.45) p.r(P.y3, mx, wy - 10); } p.r(p.tone(P.white, 0.1), 1, wy - 1, 7, 1); }
    paneFinish(p);
  },
  backdrop(ctx, K, env) {
    const p = bpen(ctx, env, 'bd');
    puffs(p, -300, 480, -150, 3, 8);
    farCity(p, 31, { hmin: 100, hmax: 150, d: 0.9 });
    // the harbour beyond: far shore, water, cranes and masts
    ridge(p, -304, 500, HZ - 18, { top: HZ - 30, amp: 8, f: 0.02, col: P.g1, d: 0.85, seed: 2 });
    water(p, -304, 500, HZ - 18, HZ, { d: 0.6, seed: 8 });
    stsCrane(p, -14, HZ - 16, 3.6, 0.55, P.r2); stsCrane(p, 166, HZ - 16, 3.9, 0.5, P.r2); stsCrane(p, 430, HZ - 16, 3.3, 0.6, P.u2);
    masts(p, -290, -110, HZ - 14, 120, 160, 4, 0.45); masts(p, 300, 400, HZ - 14, 110, 150, 6, 0.45);
    ship(p, 330, HZ - 10, 70, 0.5, 3);
    for (const [x, y] of [[-150, -120], [-130, -128], [330, -110], [60, -140]]) gull(p, x, y);
  },
  grounds(ctx, K, env) {
    const p = bpen(ctx, env, 'gr', true);
    sidesPave(p, 'setts');
    // Tessellate's curtain wall rises on the left; a stone balustrade and a formal bed on the right
    neighbour(p, -260, -132, -150, { side: -1, kind: 'glass', base_c: P.u1, trim: P.s4, glassWall: true, ww: 6, wh: 7, fx: 8, fy: 12, wy0: 4, seed: 7 });
    for (let y = -150; y < ROOM_H - 20; y += 24) for (let x = -258; x < -134; x += 16) { const k = (x / 16 + y / 24) & 1; for (let j = 0; j < 8; j++) p.r(p.tone(k ? mix(P.t1, P.u1, 0.3) : mix(P.u2, P.t2, 0.3), 0.08), x + j, y + 8 - j, 16 - 2 * j, 1); }
    p.r(P.s4, -260, ROOM_H - 20, 128, 20); p.r(P.s2, -260, ROOM_H - 20, 128, 1); for (let x = -250; x < -140; x += 14) { p.r(INK, x, ROOM_H - 16, 10, 16); p.r(p.n > 0.45 ? P.y2 : P.u2, x + 1, ROOM_H - 15, 8, 15); }
    p.r(INK, 300, 118, 140, 1); p.r(P.c4, 300, 119, 140, 3); p.r(P.c2, 300, 122, 140, 1);
    for (let x = 302; x < 440; x += 5) { p.r(INK, x, 123, 3, 18); p.r(P.c3, x + 1, 123, 1, 17); p.r(P.c4, x, 123, 1, 2); }
    p.r(INK, 300, 141, 140, 1); p.r(P.c3, 300, 142, 140, 3); flowerBed(p, 304, 438, ROOM_H - 2, 8);
  },
  sideProps: [['lamp_iron', 12, 156], ['tree_round', 160, 132]],
  street: [['lamp_iron', 30, 186], ['planter', 52, 184], ['bench', 130, 181], ['planter', 160, 184], ['mailbox', RX1 - 36, 182]],
};
V['fs-dispute-01'].front = frontOf('fs-dispute-01', {
  roof: (q) => {
    // the dome lantern over the portico and the two flags of the building outside
    const cx = 96, t = q.tone;
    for (let yy = 0; yy < 14; yy++) { const half = Math.round(Math.sqrt(Math.max(0, 15 * 15 - (yy * 1.1) ** 2))); q.r(INK, cx - half - 1, ROOF - yy - 2, half * 2 + 2, 1); q.r(P.t1, cx - half, ROOF - yy - 2, half * 2, 1); q.r(P.t2, cx - half, ROOF - yy - 2, Math.max(1, (half * 0.6) | 0), 1); q.r(P.t0, cx + half - 2, ROOF - yy - 2, 2, 1); }
    for (let k = -2; k <= 2; k++) for (let yy = 2; yy < 12 - Math.abs(k) * 2; yy += 2) q.r(P.t0, cx + k * 5, ROOF - yy - 2);
    q.r(INK, cx - 4, ROOF - 24, 9, 8); q.r(P.c4, cx - 3, ROOF - 23, 7, 7); q.r(q.n > 0.45 ? P.y3 : P.c2, cx - 1, ROOF - 22, 3, 5); q.r(INK, cx - 2, ROOF - 26, 5, 2); q.r(P.y2, cx, ROOF - 28, 1, 2);
    q.r(INK, cx - 17, ROOF - 3, 34, 2); q.r(P.c3, cx - 16, ROOF - 3, 32, 1);
    roofKit.flag(q, -40, 26, P.u1, P.white); roofKit.flag(q, 232, 26, P.u1, P.white);
    for (const bx of [-80, 0, 192, 272]) { q.r(INK, bx, ROOF - 5, 5, 5); q.r(P.c4, bx + 1, ROOF - 4, 3, 4); q.r(INK, bx + 1, ROOF - 7, 3, 2); q.r(P.c3, bx + 2, ROOF - 6, 1, 1); }
    for (let x = RX0; x < RX1; x += 3) q.r(INK, x, ROOF - 3, 1, 3);
    q.r(INK, RX0, ROOF - 4, RX1 - RX0, 1);
  },
  band: { lintel: P.y1, win: (q, wx, wy, side, k) => { if (k % 3 === 1) { disc(q, wx + 6, wy - 5, 2.6, (dx, dy, d) => d > 2 ? INK : (dx + dy < 0 ? P.y3 : P.y1)); } } },
  street: { ...STREETS.financial },
});

// Pellham Wealth Partners: a private townhouse in dark green paint; it looks over the old town's slate roofs and
// chimney pots to the church spire.
V['fs-wealth-01'] = {
  facade: { kind: 'stone', base: P.g1, light: P.g2, dark: P.g0, trim: P.c4, plate: P.g0, plateEdge: P.y1 },
  mark: markFrom(['.aaaaa.', 'a.....a', 'a.bbb.a', 'a.b.b.a', 'a.bbb.a', '.ab...a', '..aaaa.'], { a: P.y2, b: P.c4 }, P.g0),
  window(ctx, K, g) {
    const p = wpen(ctx, K, g, 'fs-wealth-01');
    const k = pick(g, 3), wy = p.hy + 2;
    if (k === 0) { const sx = 4 + pick(g, 7, 5), c = p.tone(P.s1, 0.3); p.r(p.tone(P.c2, 0.35), sx, wy - 9, 3, 9); for (let j = 0; j < 6; j++) p.r(c, sx + 1 - (j >> 2), wy - 9 - 6 + j, 1 + ((j >> 2) << 1), 1); p.r(p.tone(P.y1, 0.3), sx + 1, wy - 16, 1, 1); }
    for (let lx = 0; lx < p.w; lx++) { const wx = p.wx + lx + 4000, ph = Math.abs(((wx % 11) - 5)), top = wy - 4 + Math.min(4, ph >> 1); p.r(p.tone(hash2(wx / 11 | 0, 3) & 1 ? P.s1 : mix(P.s1, P.u1, 0.3), 0.2), lx, top, 1, p.h - top); }
    for (let lx = 1; lx < p.w; lx += 6) { const ch = hash2(p.wx + lx, 4) % 3; p.r(p.tone(P.r1, 0.2), lx, wy - 7 - ch, 2, 4 + ch); p.r(p.tone(P.y0, 0.2), lx, wy - 8 - ch, 1, 1); }
    for (let lx = 2; lx < p.w; lx += 4) { const kk = (hash2(p.wx + lx, 9) % 100) / 100; p.r(p.lit(kk, 0.5) ? P.y2 : p.tone(P.c4, 0.2), lx, wy + 1, 1, 2); }
    paneFinish(p);
  },
  backdrop(ctx, K, env) {
    const p = bpen(ctx, env, 'bd');
    puffs(p, -300, 480, -150, 2, 11);
    farCity(p, 41, { hmin: 110, hmax: 150, d: 0.92 });
    ridge(p, -304, 500, HZ, { top: -40, amp: 16, f: 0.012, col: P.g1, d: 0.6, seed: 3, trees: true });
    roofscape(p, -304, 500, -48, { d: 0.42, seed: 5, wall: P.c2 });
    church(p, 152, -40, 2.2, 0.32);
    roofscape(p, -304, 500, -26, { d: 0.25, seed: 9, wall: P.c3 });
    for (const [x, y] of [[40, -108], [46, -112], [52, -107]]) gull(p, x, y);
  },
  grounds(ctx, K, env) {
    const p = bpen(ctx, env, 'gr', true);
    sidesPave(p, 'setts');
    // more of the terrace: cream stucco and red brick townhouses with railings and area steps
    neighbour(p, -230, -110, -30, { side: -1, kind: 'stone', base_c: P.c4, trim: P.white, wtrim: P.white, seed: 9, fx: 20, fy: 30, ww: 9, wh: 16, box: true, ground: (q, a, b, base) => { fence(q, a, b, base, 12, 'railings'); } });
    neighbour(p, 306, 430, -34, { side: 1, kind: 'brick', base_c: P.r1, trim: P.c4, wtrim: P.c4, seed: 11, fx: 20, fy: 30, ww: 9, wh: 16, ground: (q, a, b, base) => { fence(q, a, b, base, 12, 'railings'); q.r(INK, a + 30, base - 30, 14, 30); q.r(P.ink2, a + 31, base - 29, 12, 29); q.r(P.y2, a + 40, base - 16, 1, 1); } });
  },
  sideProps: [['lamp_iron', 12, 157]],
  street: [['lamp_iron', 30, 186], ['planter', 60, 184], ['bench', 140, 181], ['planter', 176, 184]],
};
V['fs-wealth-01'].front = frontOf('fs-wealth-01', {
  roof: (q) => {
    // a slate mansard between two party-wall chimney stacks, three dormers with copper hoods
    const x0 = -72, x1 = 264, top = ROOF - 16;
    for (let y = top; y < ROOF; y++) { const inset = Math.round((y - top) * -0.4) + 7; q.r(INK, x0 + inset - 1, y, x1 - x0 - 2 * inset + 2, 1); q.r((y - top) % 3 === 0 ? P.s0 : P.s1, x0 + inset, y, x1 - x0 - 2 * inset, 1); }
    q.r(INK, x0 + 13, top - 1, x1 - x0 - 26, 1); q.r(P.t2, x0 + 13, top, x1 - x0 - 26, 1);
    for (const dx of [10, 86, 162]) { q.r(INK, dx - 1, ROOF - 19, 16, 18); q.r(P.c4, dx, ROOF - 17, 14, 16); q.r(q.n > 0.45 ? P.y2 : P.u1, dx + 2, ROOF - 14, 10, 11); q.r(P.c4, dx + 6, ROOF - 14, 2, 11); for (let k = 0; k < 4; k++) q.r(k ? P.t2 : INK, dx - 1 + k, ROOF - 22 + k, 16 - 2 * k, 1); q.r(P.t1, dx + 1, ROOF - 19, 12, 1); }
    roofKit.chimneyStack(q, -90, 26, 4, P.r1); roofKit.chimneyStack(q, 272, 26, 4, P.r1);
  },
  band: { balcony: true, boxes: P.ink2 },
  street: { ...STREETS.financial, bollards: [] },
  extra: (p) => { fence(p, RX0 - 4, DOOR_X0 - 14, ROOM_H + 10, 9, 'railings'); fence(p, DOOR_X0 + 34, RX1 + 4, ROOM_H + 10, 9, 'railings'); },
});

// Tessellate Industrial: the manufacturer's finance office in blue and teal glass; its view is the works: factory
// chimneys, a gas holder, sawtooth sheds and the rail spur.
V['fs-ap-01'] = {
  facade: { kind: 'panel', base: P.u1, light: P.u2, dark: P.u0, trim: P.s4, plate: P.white, plateEdge: P.t1 },
  mark: markFrom(['a.aaa.a', '.aaaaa.', 'aa...aa', 'aa...aa', 'aa...aa', '.aaaaa.', 'a.aaa.a'], { a: P.y1 }, P.u0),
  window(ctx, K, g) {
    const p = wpen(ctx, K, g, 'fs-ap-01');
    const wy = p.hy + 2;
    const k = pick(g, 3), x = 3 + pick(g, 9, 2);
    if (k < 2) { const c = p.tone(P.w2, 0.3); p.r(c, x, wy - 12, 2, 12); p.r(p.tone(P.r2, 0.3), x, wy - 10, 2, 1); const sc = p.n > 0.45 ? mix(P.s1, p.s.mid, 0.5) : P.s5; p.a(sc, 0.8, x + 1, wy - 15, 3, 2); p.a(sc, 0.6, x + 3, wy - 17, 4, 2); if (p.n > 0.45) p.r(P.r3, x, wy - 13); }
    for (let lx = 0; lx < p.w; lx++) { const wx = p.wx + lx + 4000, ph = wx % 6; p.r(p.tone(ph === 5 ? P.u3 : P.s1, 0.3), lx, wy - 3 + (ph >> 1), 1, 3); if (ph === 5 && p.n > 0.45) p.r(P.y1, lx, wy - 1); }
    wGround(p, wy, P.w1, 0.3);
    p.r(p.tone(P.s2, 0.1), 0, wy + 2, p.w, 1);
    if (pick(g, 2, 5)) { for (let j = 0; j < 3; j++) p.r(p.tone([P.r2, P.u2, P.g2][j], 0.1), 1 + j * 5, wy - 1, 4, 3); p.r(p.tone(INK, 0.1), 1, wy + 1, 14, 1); }
    paneFinish(p);
  },
  backdrop(ctx, K, env) {
    const p = bpen(ctx, env, 'bd');
    farCity(p, 51, { hmin: 90, hmax: 130, d: 0.92 });
    gasHolder(p, -150, HZ - 4, 34, 140, 0.55);
    chimney(p, 26, HZ - 4, 190, 7, 0.45, P.w2, true, 3); chimney(p, 60, HZ - 4, 160, 6, 0.5, P.r1, true, 5); chimney(p, 330, HZ - 4, 175, 7, 0.5, P.w2, true, 9);
    towerCrane(p, 400, HZ - 4, 180, 60, 0.5, P.y2);
    sawtooth(p, -304, 500, HZ - 2, 44, 0.42, P.w2);
    // the rail spur: an embankment with a freight train
    p.r(p.tone(P.s2, 0.3), -304, HZ - 6, 804, 6); p.r(p.tone(P.s3, 0.3), -304, HZ - 6, 804, 1);
    for (let x = -280; x < 480; x += 26) { const c = BOXC[(hash2(x, 1) % 5)]; p.r(p.tone(c, 0.3), x, HZ - 16, 24, 9); p.r(p.tone(darken(c, 0.3), 0.3), x, HZ - 8, 24, 1); for (let j = 3; j < 22; j += 4) p.r(p.tone(darken(c, 0.2), 0.3), x + j, HZ - 15, 1, 7); p.r(p.tone(INK, 0.3), x + 3, HZ - 7, 3, 2); p.r(p.tone(INK, 0.3), x + 18, HZ - 7, 3, 2); }
  },
  grounds(ctx, K, env) {
    const p = bpen(ctx, env, 'gr', true);
    paving(p, EX0, RX0 - 3, HZ, ROOM_H, 'asphalt'); paving(p, RX1 + 3, EX0 + EXW, HZ, ROOM_H, 'asphalt');
    // the yard: a siding with a boxcar behind chain link on the left; the annex with its loading door on the right
    for (const y of [HZ + 12, HZ + 19]) { p.r(P.s1, EX0, y, RX0 - EX0 - 3, 1); p.r(p.n > 0.45 ? P.s2 : P.s4, EX0, y + 1, RX0 - EX0 - 3, 1); }
    for (let x = EX0; x < RX0 - 3; x += 4) p.r(P.w1, x, HZ + 11, 2, 11);
    container(p, -260, HZ + 22, 44, P.r2); container(p, -214, HZ + 22, 44, P.u2);
    fence(p, EX0, RX0 - 12, 140, 22, 'chain', P.s3);
    pallets(p, -150, 156, 3); pallets(p, -128, 156, 2);
    neighbour(p, 312, 420, 34, { side: 1, kind: 'ribs', base_c: P.s3, trim: P.s1, windows: false, seed: 4, ground: (q, a, b, base) => { q.r(INK, a + 10, base - 50, 50, 50); for (let y = base - 49; y < base; y += 2) { q.r(P.s4, a + 11, y, 48, 1); q.r(P.s2, a + 11, y + 1, 48, 1); } for (let k = 0; k < 50; k += 8) q.r(k & 8 ? P.y2 : INK, a + 10 + k, base - 54, 8, 3); q.r(INK, a + 64, base - 46, 30, 18); q.r(q.n > 0.45 ? P.y2 : P.u2, a + 65, base - 45, 28, 16); } });
  },
  sideProps: [['bush', 14, 156]],
  street: [['bin', 40, 182], ['bike_rack', 150, 183], ['hydrant', 176, 184]],
};
V['fs-ap-01'].front = frontOf('fs-ap-01', {
  roof: (q) => { roofKit.plant(q, -40, 40, 12); roofKit.plant(q, 150, 30, 9); towerCraneRoof(q, 230); roofKit.antenna(q, 20, 18); roofKit.railing(q, RX0 + 4, RX1 - 4, P.s3); },
  band: { win: (q, wx, wy) => { if (q.n > 0.45) return; for (let j = 0; j < 14; j++) for (let i = 0; i < 8; i++) { const row = j >> 2, u = i + (row & 1) * 2, lx = (u + 8) % 4, ly = j & 3; const up = ly >= Math.abs(lx - 1.5) * 1.3; q.r(((u >> 2) + row) & 1 ? (up ? P.t2 : P.u2) : (up ? P.u3 : mix(P.u2, P.t1, 0.5)), wx + 2 + i, wy + 2 + j); } q.r(P.s4, wx + 5, wy + 2, 2, 14); } },
  street: { ...STREETS.financial, bollards: [] },
  extra: (p) => { const y = ROOM_H + 30; for (let x = 140; x < 260; x += 6) { p.r(P.y2, x, y, 3, 1); p.r(P.y2, x + 1, y + 1, 3, 1); p.r(P.y2, x + 2, y + 2, 3, 1); } p.r(P.y2, 140, y - 1, 120, 1); p.r(P.y2, 140, y + 12, 120, 1); for (let k = 0; k < 120; k += 8) p.r(k & 8 ? P.y2 : INK, 140 + k, ROOM_H + 26, 8, 1); },
});
function towerCraneRoof(q, x) {
  // the small crane that services the roof plant
  q.r(INK, x, ROOF - 26, 3, 26); for (let y = ROOF - 24; y < ROOF; y += 3) q.r(P.y2, x + 1, y, 1, 2);
  q.r(INK, x - 34, ROOF - 28, 46, 3); for (let k = -33; k < 11; k += 3) q.r(P.y2, x + k, ROOF - 27, 2, 1);
  q.r(INK, x + 6, ROOF - 26, 5, 4); q.r(P.s2, x + 7, ROOF - 25, 3, 2); q.r(INK, x - 24, ROOF - 25, 1, 10); q.r(P.y1, x - 26, ROOF - 15, 5, 2);
  if (q.n > 0.45) q.r(P.r3, x + 1, ROOF - 29);
}

// ---------------------------------------------------------------- Civic Center
// Pell County: the county records hall in limestone under its clock tower; the plaza's flagpoles, banners and the
// tram stop are outside.
V['gov-records-01'] = {
  facade: { kind: 'stone', base: P.c3, light: P.c4, dark: P.c2, trim: P.white, plate: P.u0, plateEdge: P.u2 },
  mark: markFrom(['...a...', '..aaa..', '.aaaaa.', '..aaa..', '.aaaaa.', '...b...', 'ccccccc'], { a: P.g3, b: P.w1, c: P.u3 }, P.u0),
  window(ctx, K, g) {
    const p = wpen(ctx, K, g, 'gov-records-01');
    const wy = p.hy + 2;
    wSkyline(p, wy, 2, p.tall ? 10 : 5, [P.c3, P.s3, P.u0], 0.4, 6, 3);
    wGround(p, wy, P.c3, 0.1); p.r(p.tone(P.c2, 0.1), 0, wy + 2, p.w, 1);
    const k = pick(g, 2);
    if (k === 0) { for (const [fx, col] of [[3, P.u1], [8, P.u2], [13, P.r2]]) { p.r(p.tone(P.s4, 0), fx, wy - 9, 1, 9); p.r(p.tone(col, 0), fx + 1, wy - 9, 3, 2); } }
    else { const c = p.tone(P.s5, 0); p.r(c, 0, wy - 4, p.w, 4); p.r(p.tone(P.u2, 0), 0, wy - 1, p.w, 1); for (let x = 1; x < p.w; x += 3) p.r(p.n > 0.45 ? P.y3 : p.tone(P.u1, 0), x, wy - 3, 2, 2); p.r(p.tone(INK, 0), 0, wy - 7, p.w, 1); }
    paneFinish(p);
  },
  backdrop(ctx, K, env) {
    const p = bpen(ctx, env, 'bd');
    puffs(p, -300, 480, -150, 3, 14);
    farCity(p, 61, { hmin: 110, hmax: 160 });
    // the Learning Center and the Forward Deployed hall across the plaza, navy with their gold trims
    building(p, -250, HZ - 6, 110, 66, P.u0, 0.45, mulberry32(4), { style: 'ribbon', glass: P.u1, roof: false });
    building(p, 300, HZ - 6, 130, 70, P.u0, 0.45, mulberry32(6), { style: 'ribbon', glass: P.u1, roof: false });
    p.r(p.tone(P.y1, 0.45), 340, HZ - 70, 40, 3);
    treeRow(p, -304, 500, HZ + 2, { d: 0.25, size: 8, seed: 21, trunk: 7 });
  },
  grounds(ctx, K, env) {
    const p = bpen(ctx, env, 'gr', true);
    sidesPave(p, 'slab', { base: P.c3, light: P.c4, joint: P.c2 });
    for (const x0 of [EX0, RX1 + 3]) { const x1 = x0 === EX0 ? RX0 - 3 : EX0 + EXW; for (let x = x0; x < x1; x += 48) p.r(P.u2, x, HZ, 1, ROOM_H - HZ); }
    // the plaza's flagpoles: county, state, nation
    for (const [x, c] of [[-150, P.u1], [-180, P.u2], [-210, P.r2], [330, P.u1], [360, P.u2], [390, P.r2]]) { p.r(INK, x - 1, 130, 4, 4); p.r(P.c4, x, 131, 2, 2); flagpole(p, x, 130, 120, c, 0, P.white); }
    // a bulletin case and the tram stop shelter
    p.r(INK, -128, 116, 22, 30); p.r(P.u1, -127, 117, 20, 28); p.r(P.w2, -125, 119, 16, 18); for (const [x, y, c] of [[-123, 121, P.white], [-117, 122, P.y3], [-121, 128, P.c4], [-114, 129, P.k1]]) p.r(c, x, y, 4, 5); p.r(INK, -122, 146, 2, 12); p.r(INK, -112, 146, 2, 12);
    p.r(INK, 420, 104, 60, 3); p.r(P.u2, 421, 105, 58, 1); for (const x of [422, 476]) p.r(INK, x, 107, 2, 46); p.a(P.u4, 0.35, 424, 108, 52, 36); p.r(INK, 430, 140, 40, 3); p.r(P.w3, 431, 141, 38, 1);
  },
  sideProps: [['lamp_banner', 14, 156], ['tree_round', 100, 140]],
  street: [['lamp_banner', 30, 186], ['bench', RX0 + 40, 181], ['bin', 130, 182], ['wayfinder', 156, 184], ['mailbox', RX1 - 36, 182]],
};
V['gov-records-01'].front = frontOf('gov-records-01', {
  roof: (q) => {
    // the clock tower, belfry and county flag over the entrance bay
    const x = 80, w = 32, top = ROOF - 44;
    q.r(INK, x - 1, top, w + 2, 44); q.r(P.c3, x, top + 1, w, 43); q.r(P.c4, x, top + 1, 2, 43); q.r(P.c2, x + w - 3, top + 1, 3, 43);
    for (let y = top + 6; y < ROOF; y += 6) q.r(P.c2, x, y, w, 1);
    disc(q, x + 16, top + 14, 9, (dx, dy, d) => d > 8.2 ? INK : d > 7 ? P.y1 : (q.n > 0.45 ? P.y3 : P.white));
    q.r(INK, x + 16, top + 8, 1, 7); q.r(INK, x + 16, top + 14, 5, 1); for (const [dx, dy] of [[0, -6], [6, 0], [0, 6], [-6, 0]]) q.r(P.s1, x + 16 + dx, top + 14 + dy);
    q.r(INK, x - 3, top - 3, w + 6, 4); q.r(P.c4, x - 2, top - 2, w + 4, 2);
    const by = top - 16; q.r(INK, x + 3, by, w - 6, 14); q.r(P.c3, x + 4, by + 1, w - 8, 13); for (const bx of [x + 7, x + 14, x + 21]) { q.r(INK, bx, by + 3, 4, 10); for (let j = 0; j < 9; j += 2) q.r(P.s1, bx + 1, by + 4 + j, 2, 1); }
    for (let k = 0; k < 10; k++) q.r(k ? P.s1 : INK, x + 3 + k, by - k - 1, w - 6 - 2 * k, 1);
    q.r(INK, x + 16, by - 26, 1, 16); q.r(INK, x + 17, by - 26, 10, 7); q.r(P.u1, x + 17, by - 25, 9, 5); q.r(P.white, x + 17, by - 23, 9, 1); q.r(P.y2, x + 16, by - 27);
    roofKit.plant(q, -60, 22, 8); roofKit.plant(q, 200, 22, 8);
  },
  band: { lintel: P.c4, blinds: true },
  street: { ...STREETS.civic, rails: true },
  extra: (p) => { tram(p, 176, ROOM_H + 51, 112); },
});

// ---------------------------------------------------------------- Health Row
// Brightwater Family Clinics: timber and white render with a teal cross; a garden of raised beds outside, the
// houses of the street, and Ridgeview's hospital tower over the trees.
V['hc-refill-01'] = {
  facade: { kind: 'panel', base: P.s5, light: P.white, dark: P.s4, trim: P.w3, plate: P.white, plateEdge: P.t1 },
  mark: markFrom(['...a...', '..aaa..', '..aaa..', '.aaaaa.', '.aabaa.', '.abbba.', '..aaa..'], { a: P.white, b: P.t3 }, P.t1),
  window(ctx, K, g) {
    const p = wpen(ctx, K, g, 'hc-refill-01');
    const wy = p.hy + 1;
    if (pick(g, 3) === 0) { const hx = 8 + pick(g, 5, 2); p.r(p.tone(P.white, 0.35), hx, wy - 12, 6, 12); p.r(p.tone(P.r2, 0.35), hx, wy - 11, 6, 1); for (let y = wy - 9; y < wy; y += 2) p.r(p.n > 0.45 ? P.y3 : p.tone(P.u2, 0.35), hx + 1, y, 4, 1); }
    for (let lx = 0; lx < p.w; lx += 7) { const hx = lx - (p.wx & 3); p.r(p.tone([P.c3, P.w3, P.s4][hash2(p.wx + lx, 1) % 3], 0.3), hx, wy - 4, 6, 4); for (let k = 0; k < 3; k++) p.r(p.tone(P.r1, 0.3), hx + k, wy - 5 - k, 6 - 2 * k, 1); p.r(p.lit((hash2(p.wx, lx) % 100) / 100, 0.5) ? P.y2 : p.tone(P.u1, 0.3), hx + 2, wy - 3, 2, 2); }
    wGround(p, wy, P.g2, 0);
    for (let lx = 1; lx < p.w; lx += 5) { p.r(p.tone(P.w2, 0), lx, wy + 1, 4, 2); p.r(p.tone([P.k0, P.y2, P.r3][(lx + p.wx + 4000) % 3], 0), lx + 1, wy, 2, 1); }
    wTrees(p, wy + 1, 12, P.g3);
    paneFinish(p);
  },
  backdrop(ctx, K, env) {
    const p = bpen(ctx, env, 'bd');
    puffs(p, -300, 480, -150, 4, 17);
    farCity(p, 71, { hmin: 100, hmax: 140, d: 0.92 });
    hospital(p, 210, HZ - 8, 58, 190, 0.38);
    hospital(p, 270, HZ - 8, 26, 120, 0.45, false);
    houses(p, -304, 500, HZ - 4, { d: 0.35, seed: 3 });
    treeRow(p, -304, 200, HZ + 2, { d: 0.22, size: 18, seed: 31, trunk: 14, gap: 6 });
    treeRow(p, 300, 500, HZ + 2, { d: 0.22, size: 16, seed: 33, trunk: 12, gap: 6 });
  },
  grounds(ctx, K, env) {
    const p = bpen(ctx, env, 'gr', true);
    lawn(p, EX0, RX0 - 3, HZ, ROOM_H); lawn(p, RX1 + 3, EX0 + EXW, HZ, ROOM_H);
    // the pharmacy wing on the left: timber boards, a green roof, an Rx sign and a pickup window
    neighbour(p, -230, -104, 40, { side: -1, kind: 'boards', base_c: P.w3, trim: P.c4, windows: false, seed: 2, ground: (q, a, b, base) => {
      q.r(INK, a + 14, base - 64, 50, 34); q.r(q.n > 0.45 ? P.y2 : mix(P.u2, P.u3, 0.3), a + 15, base - 63, 48, 32); q.r(P.c4, a + 38, base - 63, 2, 32);
      q.r(INK, a + 74, base - 72, 30, 14); q.r(P.white, a + 75, base - 71, 28, 12); q.r(P.g2, a + 78, base - 68, 4, 6); q.r(P.g2, a + 80, base - 66, 4, 2); q.r(P.t1, a + 86, base - 68, 2, 6); q.r(P.t1, a + 84, base - 66, 6, 2);
      q.r(INK, a + 72, base - 46, 34, 26); q.r(P.c4, a + 73, base - 45, 32, 24); q.r(q.n > 0.45 ? P.y2 : P.u3, a + 76, base - 42, 26, 12); q.r(P.t2, a + 72, base - 48, 34, 3);
      q.r(P.g2, a, 36, b - a, 4); q.r(P.g3, a, 36, b - a, 1); for (let x = a + 2; x < b; x += 5) q.r(P.k1, x, 37);
    } });
    // the garden on the right: raised beds, a path, a bench, bike stands by the wall
    for (const [x, y] of [[300, 112], [340, 112], [300, 136], [340, 136]]) flowerBed(p, x, x + 32, y, 6);
    paving(p, 378, 396, HZ + 6, ROOM_H, 'gravel');
    fence(p, 400, 496, 124, 9, 'picket');
  },
  sideProps: [['tree_round', 110, 128], ['bike_rack', 12, 156]],
  street: [['bike_rack', 36, 183], ['bench', RX0 + 40, 181], ['planter', 136, 184], ['bin', 160, 182], ['mailbox', RX1 - 36, 182]],
};
V['hc-refill-01'].front = frontOf('hc-refill-01', {
  roof: (q) => {
    // charcoal standing-seam roof with rooflights and a stainless flue
    const top = ROOF - 14;
    for (let y = top; y < ROOF; y++) { const inset = Math.round((y - top) * -1) + 16; q.r(INK, RX0 + inset - 1, y, RX1 - RX0 - 2 * inset + 2, 1); q.r(P.s1, RX0 + inset, y, RX1 - RX0 - 2 * inset, 1); }
    for (let x = RX0 + 4; x < RX1 - 4; x += 4) q.r(P.s2, x, top + 1, 1, 13);
    q.r(P.s4, RX0 + 30, top - 1, RX1 - RX0 - 60, 1);
    for (const x of [0, 40, 140]) { q.r(INK, x, ROOF - 10, 14, 7); q.r(q.n > 0.45 ? P.y2 : P.u3, x + 1, ROOF - 9, 12, 5); q.r(P.white, x + 2, ROOF - 9, 4, 1); }
    q.r(INK, 210, ROOF - 26, 5, 18); q.r(P.s4, 211, ROOF - 25, 3, 17); q.r(P.s5, 211, ROOF - 25, 1, 17); q.r(INK, 209, ROOF - 28, 7, 2);
    q.r(P.t2, RX0, ROOF - 2, RX1 - RX0, 1);
  },
  band: { win: (q, wx, wy) => { q.r(P.t2, wx - 1, wy + 18, 14, 1); }, boxes: P.w2 },
  street: { ...STREETS.health, lane: mix(P.g2, P.t1, 0.5) },
  extra: (p) => { for (let k = 0; k < 8; k++) p.r(k & 1 ? P.s0 : P.white, -40, ROOM_H + 32 + k * 6, 46, 4); },
});

// Summit Health Plan: an office block of blue glass bands under a mountain-peak crown; real mountains stand behind
// the skyline.
V['hc-priorauth-01'] = {
  facade: { kind: 'panel', base: P.s5, light: P.white, dark: P.s4, trim: P.u2, plate: P.u0, plateEdge: P.t3 },
  mark: markFrom(['.......', '...a...', '..aaa..', '..bab..', '.bbbbb.', 'bbbbbbb', '.......'], { a: P.white, b: P.t2 }, P.u1),
  window(ctx, K, g) {
    const p = wpen(ctx, K, g, 'hc-priorauth-01');
    const wy = p.hy + 2;
    wRidge(p, wy - 2, p.tall ? 12 : 7, P.u1, 0.65, 0.09, 2, p.tall ? 6 : 3);
    wRidge(p, wy, p.tall ? 6 : 4, P.g1, 0.45, 0.17, 5);
    wSkyline(p, wy + 2, 1, p.tall ? 6 : 3, [P.s4, P.c3, P.u2], 0.3, 4, 6);
    wGround(p, wy + 2, P.s3, 0.1);
    paneFinish(p);
  },
  backdrop(ctx, K, env) {
    const p = bpen(ctx, env, 'bd');
    puffs(p, -300, 480, -155, 3, 23);
    ridge(p, -304, 500, HZ, { top: -88, amp: 52, f: 0.011, col: mix(P.u1, P.s1, 0.3), d: 0.72, seed: 4, snow: -100 });
    ridge(p, -304, 500, HZ, { top: -48, amp: 26, f: 0.02, col: P.u1, d: 0.6, seed: 7, snow: -66 });
    ridge(p, -304, 500, HZ, { top: -14, amp: 18, f: 0.03, col: P.g1, d: 0.48, seed: 2, trees: true });
    farCity(p, 81, { hmin: 70, hmax: 120, d: 0.55, cols: [P.s4, P.c3, mix(P.u2, P.s4, 0.5)] });
  },
  grounds(ctx, K, env) {
    const p = bpen(ctx, env, 'gr', true);
    sidesPave(p, 'slab', { base: mix(P.s5, P.c4, 0.5), light: P.white, joint: P.t3 });
    // a members' car park on the left; Halvorsen's glass atrium beginning on the right
    carPark(p, EX0, -120, HZ + 6, ROOM_H - 8, 5);
    for (const x of [-116, -270]) { p.r(INK, x, 118, 12, 30); p.r(P.s5, x + 1, 119, 10, 28); shrubs(p, x - 2, x + 14, 118, 4); }
    neighbour(p, 318, 440, -60, { side: 1, kind: 'glass', base_c: mix(P.u2, P.t2, 0.3), trim: P.s5, glassWall: true, ww: 7, wh: 9, fx: 9, fy: 13, wy0: 4, seed: 9 });
    for (let k = 0; k < 40; k++) { const t = k / 40 * Math.PI * 6; p.r(P.white, 380 + Math.round(Math.sin(t) * 10), -40 + k * 4, 2, 2); p.r(P.t3, 380 - Math.round(Math.sin(t) * 10), -40 + k * 4, 2, 2); }
  },
  sideProps: [['planter', 10, 156], ['tree_round', 150, 132]],
  street: [['planter', 40, 184], ['bench', RX0 + 40, 181], ['bin', 130, 182], ['planter', 160, 184], ['bike_rack', RX1 - 40, 183]],
};
V['hc-priorauth-01'].front = frontOf('hc-priorauth-01', {
  roof: (q) => {
    roofKit.solar(q, -86, 6);
    // the mountain-peak crown in teal, as on the building outside
    const x = 150;
    for (const [px, h] of [[x, 26], [x + 14, 34], [x + 28, 24]]) for (let k = 0; k < h; k++) { const half = Math.round(k * 0.45); q.r(INK, px - half - 1, ROOF - h + k, half * 2 + 3, 1); q.r(k < 5 ? P.white : P.t2, px - half, ROOF - h + k, half * 2 + 1, 1); q.r(k < 5 ? P.s5 : P.t1, px + 1, ROOF - h + k, half, 1); }
    q.r(INK, x - 16, ROOF - 3, 60, 3); q.r(P.t1, x - 15, ROOF - 2, 58, 1);
    roofKit.plant(q, 40, 26, 9);
  },
  band: { win: (q, wx, wy) => { q.r(P.u2, wx - 2, wy + 7, 16, 3); q.r(P.u3, wx - 2, wy + 7, 16, 1); } },
  street: { ...STREETS.health, lane: mix(P.g2, P.t1, 0.5) },
});

// Halvorsen Health Research: a white lab block with teal trim and fume-hood stacks; next door the hospital campus,
// its tower, helipad and skybridge.
V['hc-trials-01'] = {
  facade: { kind: 'panel', base: P.c4, light: P.white, dark: P.c3, trim: P.t1, plate: P.t0, plateEdge: P.t3 },
  mark: markFrom(['a.....b', '.a...b.', '..a.b..', '...c...', '..b.a..', '.b...a.', 'b.....a'], { a: P.t3, b: P.white, c: P.y2 }, P.t0),
  window(ctx, K, g) {
    const p = wpen(ctx, K, g, 'hc-trials-01');
    const wy = p.hy + 2;
    wSkyline(p, wy, 2, p.tall ? 8 : 4, [P.s4, P.c3], 0.5, 5, 9);
    const hx = 2 + pick(g, 6, 3);
    p.r(p.tone(P.white, 0.2), hx, wy - (p.tall ? 16 : 10), 8, 20); p.r(p.tone(P.r2, 0.2), hx, wy - (p.tall ? 15 : 9), 8, 1);
    for (let y = wy - (p.tall ? 12 : 7); y < wy; y += 2) for (let x = hx + 1; x < hx + 7; x += 2) p.r(p.lit((hash2(x + p.wx, y) % 100) / 100, 0.6) ? P.y3 : p.tone(P.u2, 0.2), x, y);
    if (p.n > 0.45) { p.r(P.g4, hx, wy - (p.tall ? 17 : 11)); p.r(P.y2, hx + 7, wy - (p.tall ? 17 : 11)); }
    p.r(p.tone(P.s4, 0.2), 0, wy - 4, hx, 1);
    wGround(p, wy, P.s3, 0.1);
    paneFinish(p);
  },
  backdrop(ctx, K, env) {
    const p = bpen(ctx, env, 'bd');
    puffs(p, -300, 480, -150, 3, 29);
    farCity(p, 91, { hmin: 100, hmax: 150, d: 0.9 });
    hospital(p, 10, HZ - 8, 86, 210, 0.3);
    hospital(p, 104, HZ - 8, 40, 150, 0.36, false);
    // the skybridge to the lab and the multi-storey car park
    p.r(p.tone(P.s4, 0.36), 140, -20, 140, 8); for (let x = 142; x < 278; x += 4) p.r(p.lit(hash2(x, 2) % 3 / 3, 0.5) ? P.y2 : p.tone(P.u2, 0.36), x, -18, 3, 4);
    for (let y = HZ - 72; y < HZ - 6; y += 12) { p.r(p.tone(P.s3, 0.4), -240, y, 120, 3); p.r(p.tone(P.s1, 0.4), -240, y + 3, 120, 9); for (let x = -236; x < -124; x += 14) car(p, x, y + 12, BOXC[hash2(x, y) % 5], 0.4); }
    p.r(p.tone(P.s4, 0.4), -244, HZ - 76, 4, 70); p.r(p.tone(P.s4, 0.4), -122, HZ - 76, 4, 70);
    helicopter(p, 280, -118);
  },
  grounds(ctx, K, env) {
    const p = bpen(ctx, env, 'gr', true);
    sidesPave(p, 'slab', { base: mix(P.s5, P.c4, 0.5), light: P.white, joint: P.t3 });
    // Summit's blue-glass block on the left; the sample-delivery bay with a courier van on the right
    neighbour(p, -250, -118, -40, { side: -1, kind: 'panel', base_c: P.s5, trim: P.white, wtrim: P.u2, seed: 3, fx: 12, fy: 18, ww: 10, wh: 8, wy0: 6 });
    for (let y = -34; y < 130; y += 18) { p.r(P.u2, -250, y, 132, 8); p.r(P.u3, -250, y, 132, 1); for (let x = -248; x < -120; x += 6) if (p.lit(hash2(x, y) % 4 / 4, 0.4)) p.r(P.y2, x, y + 2, 4, 5); }
    neighbour(p, 306, 430, 40, { side: 1, kind: 'panel', base_c: P.c4, trim: P.t1, windows: false, seed: 6, ground: (q, a, b, base) => { q.r(INK, a + 8, base - 52, 60, 52); for (let y = base - 51; y < base; y += 2) { q.r(P.s4, a + 9, y, 58, 1); q.r(P.s3, a + 9, y + 1, 58, 1); } q.r(INK, a + 24, base - 66, 28, 12); q.r(P.white, a + 25, base - 65, 26, 10); q.r(P.r2, a + 36, base - 63, 3, 7); q.r(P.r2, a + 34, base - 61, 7, 3); q.r(P.t1, a + 8, base - 56, 60, 3); } });
    streetVan(p, 330, ROOM_H - 2, P.white, { stripe: P.t2, w: 50, h: 22 });
  },
  sideProps: [['planter', 12, 156]],
  street: [['planter', 40, 184], ['bench', RX0 + 40, 181], ['bin', 130, 182], ['bike_rack', 156, 183], ['mailbox', RX1 - 36, 182]],
};
V['hc-trials-01'].front = frontOf('hc-trials-01', {
  roof: (q) => { roofKit.stacks(q, -60, 6, 20); roofKit.stacks(q, 150, 5, 16); roofKit.plant(q, 40, 30, 10); roofKit.railing(q, RX0 + 4, RX1 - 4, P.t1); },
  band: { blinds: true, win: (q, wx, wy) => { q.r(P.t1, wx - 1, wy - 2, 14, 1); } },
  street: { ...STREETS.health },
});

// Ridgeview Health System: the hospital itself, white with its red band; its upper wards rise above the cutaway to
// the helipad, and the ambulance bay is beside the door.
V['hc-revcycle-01'] = {
  facade: { kind: 'panel', base: P.white, light: P.white, dark: P.s4, trim: P.r2, plate: P.white, plateEdge: P.r2 },
  mark: markFrom(['..aaa..', '..aaa..', 'aaaaaaa', 'aaaaaaa', 'aaaaaaa', '..aaa..', '..aaa..'], { a: P.r2 }, P.white),
  window(ctx, K, g) {
    const p = wpen(ctx, K, g, 'hc-revcycle-01');
    const wy = p.hy + 2;
    wSkyline(p, wy - 1, 2, p.tall ? 9 : 5, [P.s4, P.white, P.c3], 0.4, 5, 12);
    wGround(p, wy - 1, P.s2, 0.1); p.r(p.tone(P.white, 0.1), 0, wy + 1, p.w, 1);
    if (pick(g, 2) === 0) {
      // an ambulance under the bay canopy, beacons going at night
      const ax = 2 + pick(g, 4, 2), c = p.tone(P.white, 0);
      p.r(p.tone(P.r2, 0), 0, wy - 6, p.w, 2);
      p.r(c, ax, wy - 4, 9, 4); p.r(p.tone(P.r2, 0), ax, wy - 2, 9, 1); p.r(p.tone(P.u2, 0), ax + 7, wy - 4, 2, 2);
      p.r(p.n > 0.45 ? P.r3 : p.tone(P.r2, 0), ax + 1, wy - 5); p.r(p.n > 0.45 ? P.u3 : p.tone(P.u2, 0), ax + 3, wy - 5);
    } else { p.r(p.tone(P.s1, 0.3), 3, wy - 8, 10, 1); for (let k = 0; k < 10; k += 2) p.r(p.n > 0.45 ? (k & 2 ? P.g4 : P.y2) : p.tone(P.y2, 0.3), 3 + k, wy - 9); }
    paneFinish(p);
  },
  backdrop(ctx, K, env) {
    const p = bpen(ctx, env, 'bd');
    puffs(p, -300, 480, -150, 3, 37);
    farCity(p, 101, { hmin: 100, hmax: 150, d: 0.9 });
    // the campus: medical office blocks, the car park, a helicopter coming in
    building(p, -290, HZ - 4, 70, 120, P.s5, 0.45, mulberry32(7), { style: 'ribbon', glass: P.u2 });
    building(p, 330, HZ - 4, 80, 130, P.c4, 0.45, mulberry32(8), { style: 'office' });
    hospital(p, -210, HZ - 4, 50, 160, 0.5, false);
    helicopter(p, 230, -128);
  },
  grounds(ctx, K, env) {
    const p = bpen(ctx, env, 'gr', true);
    sidesPave(p, 'asphalt');
    // the ambulance bay on the left: a red and white canopy, a glowing EMERGENCY sign, two ambulances
    p.r(INK, -270, 66, 164, 8); p.r(P.r2, -269, 67, 162, 6); p.r(P.white, -269, 70, 162, 1);
    for (const x of [-266, -190, -112]) { p.r(INK, x, 74, 4, 86); p.r(P.s5, x + 1, 74, 2, 86); }
    p.r(INK, -230, 50, 84, 16); p.r(p.n > 0.45 ? P.r3 : P.r2, -229, 51, 82, 14); for (let k = 0; k < 9; k++) p.r(P.white, -224 + k * 9, 55, 6, 6);
    if (p.n > 0.45) p.a(P.r3, 0.25, -240, 40, 104, 40);
    for (let y = HZ + 8; y < ROOM_H; y += 10) p.r(P.y2, -270, y, 2, 6);
    streetVan(p, -256, 150, P.white, { stripe: P.r2, cross: true, beacons: true, w: 54, h: 26 });
    streetVan(p, -186, 148, P.white, { stripe: P.y2, cross: true, beacons: true, w: 54, h: 26, left: true });
    // the car park structure on the right
    neighbour(p, 312, 440, 10, { side: 1, kind: 'panel', base_c: P.s4, trim: P.s5, windows: false, seed: 1 });
    for (let y = 18; y < ROOM_H - 4; y += 24) { p.r(P.s1, 312, y, 128, 14); for (let x = 316; x < 436; x += 18) car(p, x, y + 13, BOXC[hash2(x, y) % 6], 0.1); p.r(P.s5, 312, y + 14, 128, 2); }
    p.r(INK, 330, 4, 40, 10); p.r(P.u1, 331, 5, 38, 8); p.r(P.white, 334, 7, 6, 4); p.r(P.u1, 335, 8, 2, 2);
  },
  sideProps: [],
  street: [['bench', RX0 + 40, 181], ['bin', 130, 182], ['planter', 150, 184], ['mailbox', RX1 - 36, 182]],
};
V['hc-revcycle-01'].front = frontOf('hc-revcycle-01', {
  roof: (q) => {
    // the tower's upper wards, then the helipad
    upper(q, -40, 232, -150, { base_c: P.white, kind: 'panel', trim: P.s4, wtrim: P.s4, ww: 8, wh: 9, fx: 12, fy: 14, wy0: 16, seed: 21 });
    q.r(P.r2, -40, -142, 272, 7); q.r(P.r3, -40, -142, 272, 1);
    for (const cx of [20, 172]) { q.r(P.white, cx - 2, -142, 5, 7); q.r(P.white, cx - 3, -141, 7, 5); q.r(P.r2, cx, -141, 1, 5); q.r(P.r2, cx - 2, -139, 5, 1); }
    q.r(INK, -30, -160, 252, 10); q.r(P.s2, -29, -159, 250, 8); q.r(P.y2, 60, -156, 72, 1); q.r(P.y2, 60, -152, 72, 1);
    if (q.n > 0.45) for (let x = -28; x < 222; x += 8) q.r(x % 16 ? P.g4 : P.y2, x, -161);
  },
  band: { win: (q, wx, wy) => { q.r(P.r2, wx - 2, wy - 3, 16, 2); } },
  street: { ...STREETS.health, drains: [-150, 250] },
  extra: (p) => { p.r(P.r2, -160, ROOM_H + 26, 240, 2); for (let k = 0; k < 240; k += 10) p.r(P.white, -160 + k, ROOM_H + 26, 5, 1); },
});

// ---------------------------------------------------------------- Insurance Quarter
// Meridian Mutual: red brick and a white house-shaped gable, navy storm shutters, a lighthouse turret; rain clouds
// gather over the rooftops it insures.
V['ins-claims-00'] = {
  facade: { kind: 'brick', base: P.r2, light: P.r3, dark: P.r1, trim: P.white, plate: P.u0, plateEdge: P.white },
  mark: markFrom(['...a...', '..aaa..', '.aaaaa.', 'aaaaaaa', '.b.b.b.', '.bbbbb.', '.bbcbb.'], { a: P.white, b: P.r3, c: P.u0 }, P.u0),
  window(ctx, K, g) {
    const p = wpen(ctx, K, g, 'ins-claims-00');
    const wy = p.hy + 2;
    // low grey cloud over the roofs, rain streaks
    p.r(p.tone(P.s3, 0.2), 0, 0, p.w, 2); p.r(p.tone(P.s4, 0.2), 0, 2, p.w, 1);
    for (let lx = 0; lx < p.w; lx += 2) for (let y = 3 + ((lx + p.wx) % 3); y < wy; y += 3) p.a(P.s4, 0.6, lx, y, 1, 1);
    for (let lx = 0; lx < p.w; lx++) { const wx = p.wx + lx + 4000, ph = Math.abs((wx % 10) - 5); p.r(p.tone(hash2(wx / 10 | 0, 7) & 1 ? P.r1 : P.s1, 0.25), lx, wy - 4 + (ph >> 1), 1, 7); }
    for (let lx = 3; lx < p.w; lx += 7) { p.r(p.tone(P.r1, 0.2), lx, wy - 7, 2, 3); }
    p.r(p.tone(P.r2, 0.1), 0, wy + 1, p.w, p.h);
    for (let lx = 1; lx < p.w; lx += 4) p.r(p.lit((hash2(lx, p.wx) % 100) / 100, 0.5) ? P.y2 : p.tone(P.white, 0.1), lx, wy + 2, 2, 2);
    paneFinish(p);
  },
  backdrop(ctx, K, env) {
    const p = bpen(ctx, env, 'bd');
    farCity(p, 111, { hmin: 100, hmax: 150, d: 0.92 });
    rainClouds(p, -320, 520, -132, 7);
    roofscape(p, -304, 500, -44, { d: 0.4, seed: 13, wall: P.r1 });
    roofscape(p, -304, 500, -20, { d: 0.25, seed: 17, wall: P.r2 });
  },
  grounds(ctx, K, env) {
    const p = bpen(ctx, env, 'gr', true);
    sidesPave(p, 'brick', { base: P.r2, alt: P.w2, joint: P.c1 });
    // a white clapboard house with a picket fence on the left; a brick neighbour with shutters and baskets on the right
    neighbour(p, -236, -112, -6, { side: -1, kind: 'boards', base_c: P.s5, trim: P.white, wtrim: P.white, shutters: P.u1, seed: 4, fx: 24, fy: 32, ww: 9, wh: 14, ground: (q, a, b, base) => { flowerBed(q, a + 4, b - 4, base - 12, 6); fence(q, a, b, base, 10, 'picket'); } });
    neighbour(p, 312, 436, -18, { side: 1, kind: 'brick', base_c: P.r1, trim: P.white, wtrim: P.white, shutters: P.g1, seed: 6, fx: 24, fy: 32, ww: 9, wh: 14, box: true });
    // puddles on the brick
    for (const [x, y, w] of [[-90 - 70, 140, 26], [330, 150, 30], [-260, 120, 20]]) { p.a(P.u3, 0.45, x, y, w, 3); p.a(P.white, 0.5, x + 4, y + 1, w - 14, 1); }
  },
  sideProps: [['lamp_basket', 12, 157], ['tree_round', 150, 134]],
  street: [['lamp_basket', 30, 186], ['bench', RX0 + 40, 181], ['bin', 130, 182], ['planter', 156, 184], ['mailbox', RX1 - 36, 182]],
};
V['ins-claims-00'].front = frontOf('ins-claims-00', {
  roof: (q) => {
    // the white house-shaped gable over the entrance, a weathervane, the lighthouse turret at the corner
    const cx = 96, h = 26;
    for (let k = 0; k < h; k++) { const half = Math.round((h - k) * 1.35); q.r(INK, cx - half - 1, ROOF - k - 1, half * 2 + 2, 1); q.r(k % 2 ? P.white : P.s5, cx - half, ROOF - k - 1, half * 2, 1); }
    disc(q, cx, ROOF - 12, 4, (dx, dy, d) => d > 3.2 ? INK : (q.n > 0.45 ? P.y2 : P.u1));
    q.r(INK, cx, ROOF - 40, 1, 14); q.r(INK, cx - 4, ROOF - 37, 9, 1); q.r(INK, cx + 2, ROOF - 39, 4, 2); q.r(P.y1, cx - 3, ROOF - 38, 3, 1);
    const tx = 250;
    for (let y = ROOF - 34; y < ROOF; y++) { const band = Math.floor((y - ROOF + 34) / 6) % 2; q.r(INK, tx - 1, y, 16, 1); q.r(band ? P.r2 : P.white, tx, y, 14, 1); q.r(band ? P.r1 : P.s4, tx + 11, y, 3, 1); }
    q.r(INK, tx - 3, ROOF - 37, 20, 3); q.r(P.s2, tx - 2, ROOF - 36, 18, 1); q.r(INK, tx + 1, ROOF - 45, 12, 8); q.r(q.n > 0.45 ? P.y3 : P.y2, tx + 2, ROOF - 44, 10, 6); q.r(INK, tx + 6, ROOF - 44, 1, 6);
    for (let k = 0; k < 6; k++) q.r(k ? P.r1 : INK, tx + 1 + k, ROOF - 46 - k, 12 - 2 * k, 1);
    if (q.n > 0.45) for (let k = 0; k < 24; k++) q.a(P.y3, 0.4 - k * 0.015, tx + 14 + k * 2, ROOF - 43 + (k >> 2), 2, 2 + (k >> 3));
    roofKit.chimneyStack(q, -60, 14, 2, P.r1); roofKit.chimneyStack(q, 190, 14, 2, P.r1);
  },
  band: { shutters: P.u1, boxes: P.w1 },
  street: { ...STREETS.insurance },
});

// Granite Ridge Mutual: an auto insurer in granite with a drive-up claims bay; it looks out on the street, its parked
// cars and the elevated road.
V['ins-subro-01'] = {
  facade: { kind: 'stone', base: P.s2, light: P.s3, dark: P.s1, trim: P.s4, plate: P.s0, plateEdge: P.r2 },
  mark: markFrom(['aaaaaaa', 'a.....a', 'a.bbb.a', 'abbbbba', 'a.c.c.a', '.a...a.', '..aaa..'], { a: P.r2, b: P.s5, c: INK }, P.s1),
  window(ctx, K, g) {
    const p = wpen(ctx, K, g, 'ins-subro-01');
    const wy = p.hy + 3;
    wSkyline(p, wy - 3, 2, p.tall ? 9 : 4, [P.s3, P.c2, P.s4], 0.45, 5, 14);
    p.r(p.tone(P.s4, 0.3), 0, wy - 6, p.w, 2); for (let k = 0; k < p.w; k += 8) p.r(p.tone(P.s3, 0.3), k + 2, wy - 4, 2, 3);
    wGround(p, wy - 3, P.s1, 0); p.r(p.tone(P.s3, 0), 0, wy - 3, p.w, 1); p.r(p.tone(P.y2, 0), 2, wy, 3, 1); p.r(p.tone(P.y2, 0), 10, wy, 3, 1);
    const c1 = BOXC[pick(g, 5)], c2 = BOXC[pick(g, 5, 3)];
    car(p, 0 - pick(g, 3, 1), wy + 1, c1, 0, 1); car(p, 9, wy + 1, c2, 0, -1);
    if (pick(g, 2, 7)) { p.r(p.tone(INK, 0), 14, wy - 7, 1, 6); p.r(p.tone(INK, 0), 13, wy - 9, 3, 3); p.r(P.g4, 14, wy - 8); }
    paneFinish(p);
  },
  backdrop(ctx, K, env) {
    const p = bpen(ctx, env, 'bd');
    puffs(p, -300, 480, -150, 3, 41);
    farCity(p, 121, { hmin: 110, hmax: 160 });
    // a billboard and the elevated road with its traffic
    p.r(p.tone(P.s1, 0.4), 182, -92, 2, 40); p.r(p.tone(P.s1, 0.4), 214, -92, 2, 40); p.r(p.tone(INK, 0.4), 176, -116, 46, 26); p.r(p.tone(P.r2, 0.4), 177, -115, 44, 24); p.r(p.tone(P.white, 0.4), 182, -110, 18, 6); p.r(p.tone(P.white, 0.4), 182, -102, 30, 3);
    if (p.n > 0.45) p.a(P.y3, 0.2, 172, -122, 54, 34);
    overpass(p, -304, 500, -58, 9, 0.38);
    skyline(p, -304, 500, HZ, { wmin: 16, wmax: 28, hmin: 40, hmax: 80, cols: [P.s3, P.c2, P.r1], d: 0.35, seed: 13, gap: 3 });
  },
  grounds(ctx, K, env) {
    const p = bpen(ctx, env, 'gr', true);
    sidesPave(p, 'asphalt');
    carPark(p, EX0, -110, HZ + 4, ROOM_H - 6, 11);
    // the drive-up claims bay: an open door over a chequered apron, a car waiting to be looked at
    neighbour(p, 308, 430, 10, { side: 1, kind: 'stone', base_c: P.s2, trim: P.s4, windows: false, seed: 5, ground: (q, a, b, base) => {
      q.r(INK, a + 10, base - 58, 72, 58); q.r(P.s0, a + 11, base - 57, 70, 57);
      for (let y = base - 30; y < base; y += 5) for (let x = a + 11; x < a + 81; x += 5) q.r(((x - a + y) / 5 | 0) & 1 ? P.white : INK, x, y, 5, 5);
      for (let y = base - 57; y < base - 44; y += 2) q.r(P.s3, a + 11, y, 70, 1);
      streetCar(q, a + 30, base - 6, P.r2, -1);
      q.r(INK, a + 86, base - 70, 24, 22); q.r(P.y2, a + 87, base - 69, 22, 20); q.r(INK, a + 92, base - 64, 10, 3); q.r(INK, a + 96, base - 61, 2, 8);
    } });
  },
  sideProps: [['hydrant', 14, 158]],
  street: [['bin', 40, 182], ['bench', 140, 181], ['planter', 168, 184], ['mailbox', RX1 - 36, 182]],
};
V['ins-subro-01'].front = frontOf('ins-subro-01', {
  roof: (q) => {
    // the sign tower with the red car-shield, as on the building outside
    const x = -70; q.r(INK, x - 1, ROOF - 40, 30, 40); q.r(P.s2, x, ROOF - 39, 28, 39); q.r(P.s3, x, ROOF - 39, 2, 39);
    q.r(INK, x + 4, ROOF - 34, 20, 22); q.r(P.r2, x + 5, ROOF - 33, 18, 16); for (let k = 0; k < 5; k++) q.r(P.r2, x + 7 + k, ROOF - 17 + k, 14 - 2 * k, 1); q.r(P.white, x + 8, ROOF - 29, 12, 6); q.r(INK, x + 10, ROOF - 25, 2, 2); q.r(INK, x + 16, ROOF - 25, 2, 2);
    if (q.n > 0.45) q.a(P.r3, 0.25, x - 4, ROOF - 38, 36, 30);
    roofKit.plant(q, 110, 30, 10); roofKit.antenna(q, 200, 20);
  },
  band: { blinds: true },
  street: { ...STREETS.insurance },
  extra: (p) => { streetCar(p, -190, ROOM_H + 44, P.u2, 1); streetCar(p, 330, ROOM_H + 44, P.white, -1); for (const x of [-150, -120, 320, 366]) { p.r(INK, x, ROOM_H + 12, 2, 12); p.r(INK, x - 2, ROOM_H + 7, 6, 6); p.r(P.s4, x - 1, ROOM_H + 8, 4, 3); p.r(P.g3, x, ROOM_H + 9, 2, 1); } },
});

// Northfield Commercial: a converted brick warehouse with big steel-framed windows; across the way, the small shops it
// insures, and the old warehouse district's water towers and sawtooth roofs.
V['ins-uw-01'] = {
  facade: { kind: 'brick', base: P.w1, light: P.w2, dark: P.w0, trim: P.s1, plate: P.g0, plateEdge: P.y2 },
  mark: markFrom(['aaaaaaa', 'bababab', '.......', '.c.c.c.', '.c...c.', '.c.d.c.', '.ccccc.'], { a: P.y2, b: P.white, c: P.c3, d: P.y2 }, P.g0),
  window(ctx, K, g) {
    const p = wpen(ctx, K, g, 'ins-uw-01');
    const wy = p.hy + 4;
    // the shopfronts across the street: coloured awnings over lit windows
    p.r(p.tone(P.w2, 0.15), 0, 0, p.w, wy);
    for (let y = 1; y < wy - 6; y += 4) for (let lx = 1; lx < p.w; lx += 4) p.r(p.lit((hash2(lx + p.wx, y) % 100) / 100, 0.4) ? P.y2 : p.tone(P.u0, 0.15), lx, y, 2, 2);
    for (let lx = 0; lx < p.w; lx += 8) { const sx = lx - (p.wx & 3), col = [P.g2, P.r2, P.u2, P.y1, P.p1][hash2(sx + p.wx, 2) % 5]; for (let k = 0; k < 7; k++) p.r(p.tone(k & 1 ? P.white : col, 0.1), sx + k, wy - 6, 1, 2); p.r(p.n > 0.45 ? P.y3 : p.tone(P.u3, 0.1), sx + 1, wy - 4, 5, 3); }
    wGround(p, wy - 1, P.s3, 0); p.r(p.tone(P.s1, 0), 0, wy + 1, p.w, p.h);
    paneFinish(p);
  },
  backdrop(ctx, K, env) {
    const p = bpen(ctx, env, 'bd');
    puffs(p, -300, 480, -150, 3, 43);
    farCity(p, 131, { hmin: 110, hmax: 150, d: 0.92 });
    waterTower(p, -40, -30, 70, 0.38); waterTower(p, 230, -24, 64, 0.42); chimney(p, 120, HZ, 180, 6, 0.45, P.w2, false);
    sawtooth(p, -304, 500, -10, 26, 0.35, P.w1);
    skyline(p, -304, 500, HZ, { wmin: 18, wmax: 30, hmin: 60, hmax: 100, cols: [P.w1, P.r1, P.w2], d: 0.3, seed: 19, gap: 2, style: 'brick', tank: true });
  },
  grounds(ctx, K, env) {
    const p = bpen(ctx, env, 'gr', true);
    sidesPave(p, 'brick', { base: P.r2, alt: P.w2, joint: P.c1 });
    // more of the old warehouse row, each ground floor now a small business
    neighbour(p, -246, -110, -30, { side: -1, kind: 'brick', base_c: mix(P.w2, P.r1, 0.4), trim: P.c3, wtrim: P.s1, seed: 8, fx: 22, fy: 30, ww: 14, wh: 18, ground: (q, a, b, base) => shopfront(q, a + 6, b - 8, base, [P.r2, P.white], P.r1) });
    neighbour(p, 310, 446, -40, { side: 1, kind: 'brick', base_c: P.w1, trim: P.c3, wtrim: P.s1, seed: 10, fx: 22, fy: 30, ww: 14, wh: 18, ground: (q, a, b, base) => shopfront(q, a + 8, b - 6, base, [P.u2, P.white], P.u1) });
    // an A-board and a delivery dock door
    p.r(INK, -100 - 26, 146, 10, 12); p.r(P.s0, -99 - 26, 147, 8, 10); p.r(P.white, -98 - 26, 149, 6, 1); p.r(P.y2, -98 - 26, 152, 4, 1);
  },
  sideProps: [['bike_rack', 14, 156]],
  street: [['bike_rack', 40, 183], ['bench', RX0 + 40, 181], ['bin', 130, 182], ['planter', 156, 184], ['mailbox', RX1 - 36, 182]],
};
V['ins-uw-01'].front = frontOf('ins-uw-01', {
  roof: (q) => { roofKit.skylights(q, -86, 274); roofKit.tank(q, 210); },
  band: { win: (q, wx, wy) => { q.r(P.s0, wx + 1, wy + 6, 10, 1); q.r(P.s0, wx + 1, wy + 11, 10, 1); q.r(P.s0, wx + 3, wy + 1, 1, 16); q.r(P.s0, wx + 8, wy + 1, 1, 16); q.r(INK, wx - 1, wy - 2, 14, 2); q.r(P.c3, wx, wy - 2, 12, 1); } },
  street: { ...STREETS.insurance },
});

// Bayline Life & Annuity: a 1920s limestone tower with setbacks and a lit clock; its upper floors rise over the
// cutaway, and the bay with its lighthouse lies beyond.
V['ins-service-01'] = {
  facade: { kind: 'stone', base: P.c2, light: P.c3, dark: P.c1, trim: P.c4, plate: P.t0, plateEdge: P.y1 },
  mark: markFrom(['...a...', '..ddd..', '..bbb..', '..ddd..', '..bbb..', '.ddddd.', 'ccccccc'], { a: P.y2, b: P.white, c: P.u3, d: P.r2 }, P.t0),
  window(ctx, K, g) {
    const p = wpen(ctx, K, g, 'ins-service-01');
    const wy = p.hy;
    wRidge(p, wy, 2, P.g1, 0.6, 0.15, 3);
    wWater(p, wy, 6);
    const k = pick(g, 3);
    if (k === 0) { const lx = 4 + pick(g, 8, 2); p.r(p.tone(P.s1, 0.3), lx - 2, wy - 1, 6, 2); for (let y = 0; y < 7; y++) p.r(p.tone(y % 3 === 1 ? P.r2 : P.white, 0.2), lx, wy - 8 + y, 2, 1); p.r(p.n > 0.45 ? P.y3 : p.tone(P.y2, 0.2), lx, wy - 9, 2, 1); if (p.n > 0.45) p.a(P.y3, 0.4, 0, wy - 9, lx, 2); }
    else { const sx = 3 + pick(g, 9, 4); p.r(p.tone(P.white, 0.2), sx, wy + 1, 6, 1); p.r(p.tone(P.s1, 0.2), sx + 2, wy - 5, 1, 6); p.r(p.tone(P.white, 0.2), sx + 3, wy - 4, 2, 4); }
    paneFinish(p);
  },
  backdrop(ctx, K, env) {
    const p = bpen(ctx, env, 'bd');
    puffs(p, -300, 480, -150, 4, 47);
    ridge(p, -304, 500, HZ - 30, { top: HZ - 46, amp: 12, f: 0.016, col: P.g1, d: 0.8, seed: 5 });
    water(p, -304, 500, HZ - 30, HZ, { d: 0.55, seed: 12 });
    p.r(p.tone(P.s1, 0.4), -190, HZ - 26, 70, 6);
    lighthouse(p, -150, HZ - 22, 80, 0.35);
    for (const [x, s] of [[-140, 1.4], [330, 1.8], [400, 1.2], [-280, 1.1]]) sailboat(p, x, HZ - 12, s, 0.45, true);
    for (const [x, y] of [[-120, -60], [-100, -66], [360, -80]]) gull(p, x, y);
  },
  grounds(ctx, K, env) {
    const p = bpen(ctx, env, 'gr', true);
    // a terrace on the bay: lawn, a stone balustrade with urns, the quay beyond
    lawn(p, EX0, RX0 - 3, HZ, ROOM_H); lawn(p, RX1 + 3, EX0 + EXW, HZ, ROOM_H);
    for (const [x0, x1] of [[EX0, RX0 - 3], [RX1 + 3, EX0 + EXW]]) {
      p.r(INK, x0, 122, x1 - x0, 1); p.r(P.c4, x0, 123, x1 - x0, 3); p.r(P.c2, x0, 126, x1 - x0, 1);
      for (let x = x0 + 1; x < x1; x += 5) { p.r(INK, x, 127, 3, 14); p.r(P.c3, x + 1, 127, 1, 13); }
      p.r(INK, x0, 141, x1 - x0, 1); p.r(P.c3, x0, 142, x1 - x0, 3);
      for (let x = x0 + 30; x < x1 - 10; x += 60) { p.r(INK, x - 4, 110, 11, 13); p.r(P.c3, x - 3, 111, 9, 11); p.r(P.c4, x - 3, 111, 3, 11); p.r(INK, x - 5, 108, 13, 3); p.r(P.c4, x - 4, 109, 11, 1); shrubs(p, x - 5, x + 6, 108, x); }
    }
  },
  sideProps: [['tree_pine', 150, 120]],
  street: [['lamp_iron', 30, 186], ['planter', 52, 184], ['bench', 140, 181], ['planter', 166, 184]],
};
V['ins-service-01'].front = frontOf('ins-service-01', {
  roof: (q) => {
    // the tower's setbacks in limestone and its lit clock face
    upper(q, -64, 256, -100, { base_c: P.c2, kind: 'stone', trim: P.c4, wtrim: P.c4, ww: 6, wh: 14, fx: 12, fy: 24, wy0: 6, seed: 31 });
    upper(q, 0, 192, -150, { base_c: P.c3, kind: 'stone', trim: P.c4, wtrim: P.c4, ww: 6, wh: 14, fx: 12, fy: 24, wy0: 30, seed: 33 });
    const nt = (c) => (q.n > 0.45 ? nm(c, 0.4 * q.n) : c);
    for (const x of [6, 46, 86, 126, 166]) { q.r(nt(P.c4), x, -146, 3, 46); q.r(nt(P.c1), x + 3, -146, 1, 46); }
    disc(q, 96, -130, 13, (dx, dy, d) => d > 12 ? INK : d > 10.5 ? P.y1 : (q.n > 0.45 ? P.y3 : P.c4));
    q.r(INK, 96, -139, 1, 9); q.r(INK, 96, -130, 7, 1); for (let k = 0; k < 12; k++) q.r(P.c1, 96 + Math.round(Math.cos(k * Math.PI / 6) * 9), -130 + Math.round(Math.sin(k * Math.PI / 6) * 9));
    if (q.n > 0.45) q.a(P.y3, 0.25, 80, -146, 32, 32);
    for (const x of [-60, 252]) { q.r(INK, x - 1, ROOF - 12, 11, 12); q.r(P.c4, x, ROOF - 11, 9, 11); q.r(INK, x - 2, ROOF - 14, 13, 3); q.r(P.c3, x - 1, ROOF - 13, 11, 1); }
  },
  band: { lintel: P.c4, win: (q, wx, wy) => { q.r(P.t1, wx + 1, wy + 16, 10, 1); } },
  street: { ...STREETS.insurance },
});

// ---------------------------------------------------------------- Legal Lane
// Corran & Vale LLP: a glass and steel tower with a bronze fin; from its floors, the city's high skyline.
V['legal-nda-01'] = {
  facade: { kind: 'panel', base: mix(P.u0, P.s0, 0.5), light: P.u1, dark: P.ink2, trim: P.s3, plate: P.w0, plateEdge: P.y0 },
  mark: markFrom(['.aaab..', '.aaab..', '.aaab..', '.aaab..', '.aaab..', '.aaab..', 'ccccccc'], { a: P.u3, b: P.y1, c: P.s3 }, P.ink2),
  window(ctx, K, g) {
    const p = wpen(ctx, K, g, 'legal-nda-01');
    // from high up: the tops of the towers below the horizon, their roofs and masts, a plane's light at night
    const wy = p.hy - 1;
    wSkyline(p, p.h, 4, p.tall ? 16 : 9, [P.s3, P.u2, P.c2, P.s2], 0.35, 4, 17);
    wSkyline(p, p.h, 1, p.tall ? 8 : 4, [P.s2, P.u1, P.s1], 0.15, 3, 23);
    const k = pick(g, 3), x = 2 + pick(g, 10, 2);
    if (k === 0) { p.r(p.tone(P.s1, 0.3), x, wy - 6, 1, 6); if (p.n > 0.45) p.r(P.r3, x, wy - 7); }
    if (p.n > 0.45 && k === 1) { p.r(P.s5, x, 2); p.r(P.r3, x + 1, 2); }
    paneFinish(p);
  },
  backdrop(ctx, K, env) {
    const p = bpen(ctx, env, 'bd');
    puffs(p, -300, 480, -158, 2, 53);
    farCity(p, 141, { hmin: 150, hmax: 230, d: 0.8 });
    skyline(p, -304, 500, HZ, { wmin: 22, wmax: 40, hmin: 130, hmax: 200, cols: [P.u1, P.s1, mix(P.u1, P.t1, 0.4), P.s2], d: 0.5, seed: 29, gap: 4, styles: ['glass', 'glass', 'office'] });
    towerCrane(p, -150, -60, 90, 50, 0.5, P.y2);
  },
  grounds(ctx, K, env) {
    const p = bpen(ctx, env, 'gr', true);
    sidesPave(p, 'slab', { base: P.s2, light: P.s3, joint: P.s1 });
    // neighbouring towers' glass lobbies; a granite planter wall with trees
    for (const [x0, x1, side] of [[-250, -116, -1], [306, 450, 1]]) {
      neighbour(p, x0, x1, -160, { side, kind: 'glass', base_c: mix(P.u1, P.s1, 0.3), trim: P.s3, glassWall: true, ww: 7, wh: 8, fx: 9, fy: 12, wy0: 4, seed: x0 & 31, gh: 30 });
      p.r(P.s1, x0, ROOM_H - 30, x1 - x0, 30); p.r(P.s3, x0, ROOM_H - 30, x1 - x0, 1);
      for (let x = x0 + 4; x < x1 - 10; x += 18) { p.r(INK, x, ROOM_H - 26, 16, 26); p.r(p.n > 0.45 ? P.y2 : mix(P.u2, P.u3, 0.3), x + 1, ROOM_H - 25, 14, 25); }
    }
    p.r(P.y0, 0 - 120, ROOM_H - 30, 4, 30);
  },
  sideProps: [['planter', 10, 156]],
  street: [['dbollard', 40, 184], ['bench', RX0 + 40, 181], ['planter', 136, 184], ['dbollard', 160, 184], ['bin', RX1 - 36, 182]],
};
V['legal-nda-01'].front = frontOf('legal-nda-01', {
  roof: (q) => {
    // the tower's shaft, curtain wall reflecting the sky, the bronze fin running up its face
    const x0 = -20, x1 = 212, top = -160;
    q.fill(x0, top, x1 - x0, ROOF - 1 - top, (x, y) => {
      const band = (x - x0 + (y - top) * 0.6) % 60 < 14, mull = (x - x0) % 8 === 0, slab = (y - top) % 10 === 0;
      const k = hash2(x >> 3, (y - top) / 10 | 0) % 100 / 100;
      let c = mull || slab ? P.s1 : (q.lit(k, 0.35) ? (k < 0.08 ? P.y3 : P.y2) : band ? mix(P.u3, P.u4, 0.4) : mix(P.u1, P.u2, 0.35 + ((y - top) / 300)));
      if (q.n > 0.45 && !mull && !slab && !q.lit(k, 0.35)) c = nm(P.u0, 0.3);
      return c;
    });
    q.r(INK, x0 - 1, top, 1, ROOF - top); q.r(INK, x1, top, 1, ROOF - top);
    q.r(INK, 150, top, 8, ROOF - top); q.r(P.y0, 151, top, 6, ROOF - top); q.r(P.y1, 151, top, 2, ROOF - top);
  },
  band: { win: (q, wx, wy) => { q.r(P.y0, wx - 3, wy - 2, 2, 22); } },
  street: { ...STREETS.legal },
  extra: (p) => { streetVan(p, -210, ROOM_H + 46, P.ink2, { w: 52, h: 16 }); },
});

// Ashby Kerr LLP: a brownstone litigation firm; across the street the courthouse dome, beside it more brownstones,
// a courier unloading banker's boxes at the side door.
V['legal-priv-01'] = {
  facade: { kind: 'stone', base: P.w2, light: P.w3, dark: P.w1, trim: P.c2, plate: P.w0, plateEdge: P.y1 },
  mark: markFrom(['...a...', 'aaaaaaa', 'a..a..a', 'a..a..a', 'bb.a.bb', '...a...', '.aaaaa.'], { a: P.y2, b: P.y1 }, P.w0),
  window(ctx, K, g) {
    const p = wpen(ctx, K, g, 'legal-priv-01');
    const wy = p.hy + 2, cx = 8 + pick(g, 3) - 1;
    // the courthouse across the street: columns, a pediment, the dome above
    p.r(p.tone(P.c3, 0.3), 0, wy - 5, p.w, 5);
    for (let x = 1; x < p.w; x += 3) p.r(p.tone(P.c4, 0.3), x, wy - 5, 1, 5);
    for (let k = 0; k < 3; k++) p.r(p.tone(P.c3, 0.3), cx - 6 + k * 2, wy - 6 - k, 12 - 4 * k, 1);
    for (let yy = 0; yy < 5; yy++) { const half = Math.round(Math.sqrt(25 - yy * yy) * 0.9); p.r(p.tone(mix(P.t1, P.s2, 0.35), 0.3), cx - half, wy - 10 - yy, half * 2, 1); p.r(p.tone(mix(P.t2, P.s3, 0.3), 0.3), cx - half, wy - 10 - yy, Math.max(1, half - 1), 1); }
    p.r(p.tone(P.c4, 0.3), cx - 1, wy - 17, 2, 2); p.r(p.tone(P.s1, 0.3), cx, wy - 20, 1, 3);
    if (p.n > 0.45) p.r(P.y2, cx - 4, wy - 4, 8, 3);
    wGround(p, wy, P.s1, 0); p.r(p.tone(P.s2, 0), 0, wy, p.w, 1);
    paneFinish(p);
  },
  backdrop(ctx, K, env) {
    const p = bpen(ctx, env, 'bd');
    puffs(p, -300, 480, -150, 3, 59);
    farCity(p, 151, { hmin: 120, hmax: 170, d: 0.9 });
    courthouse(p, 96, HZ - 2, 3.4, 0.22);
    skyline(p, -304, 500, HZ, { wmin: 16, wmax: 26, hmin: 70, hmax: 110, cols: [P.w2, P.w1, P.r1], d: 0.35, seed: 37, gap: 2, style: 'brick', skip: [-30, 250] });
  },
  grounds(ctx, K, env) {
    const p = bpen(ctx, env, 'gr', true);
    sidesPave(p, 'setts', { cols: [P.s1, P.s0, mix(P.s1, P.w1, 0.3), P.s1], joint: P.ink2 });
    // brownstones either side: stoops with iron railings, lit lanterns; a courier with boxes at the side door
    for (const [x0, x1, side, s] of [[-246, -112, -1, 3], [306, 450, 1, 5]]) neighbour(p, x0, x1, -34, { side, kind: 'stone', base_c: side < 0 ? P.w2 : mix(P.w2, P.r1, 0.3), trim: P.c2, wtrim: P.c3, seed: s, fx: 22, fy: 32, ww: 10, wh: 18, ground: (q, a, b, base) => {
      const sx = side < 0 ? a + 30 : b - 66;
      for (let k = 0; k < 6; k++) { q.r(INK, sx - k * 2, base - 24 + k * 4, 36 + k * 4, 1); q.r(P.c2, sx - k * 2, base - 23 + k * 4, 36 + k * 4, 3); }
      q.r(INK, sx + 8, base - 54, 20, 30); q.r(P.r1, sx + 9, base - 53, 18, 29); q.r(P.y2, sx + 24, base - 40, 1, 2); q.r(INK, sx + 6, base - 58, 24, 4); q.r(P.c3, sx + 7, base - 57, 22, 2);
      fence(q, sx - 14, sx - 2, base, 26, 'railings'); fence(q, sx + 38, sx + 50, base, 26, 'railings');
      lampPost(q, sx + 2, base - 24, 6, 'iron'); lampPost(q, sx + 34, base - 24, 6, 'iron');
    } });
    streetVan(p, 330, ROOM_H - 2, P.u1, { w: 52, h: 24, stripe: P.y2, left: true });
    for (const [x, y] of [[392, 152], [404, 152], [398, 144], [412, 152]]) { p.r(INK, x, y, 11, 9); p.r(P.c4, x + 1, y + 1, 9, 7); p.r(P.c2, x + 1, y + 1, 9, 2); p.r(P.w1, x + 4, y + 4, 3, 2); }
  },
  sideProps: [],
  street: [['lamp_iron', 30, 186], ['bench', RX0 + 40, 181], ['bin', 130, 182], ['planter', 156, 184], ['mailbox', RX1 - 36, 182]],
};
V['legal-priv-01'].front = frontOf('legal-priv-01', {
  roof: (q) => {
    // a heavy bracketed cornice, red chimneys and the slate turret at the corner
    for (let x = RX0 - 4; x < RX1 + 4; x += 6) { q.r(INK, x, ROOF - 5, 4, 5); q.r(P.w3, x + 1, ROOF - 4, 2, 4); }
    q.r(INK, RX0 - 6, ROOF - 8, RX1 - RX0 + 12, 3); q.r(P.w3, RX0 - 5, ROOF - 7, RX1 - RX0 + 10, 1);
    roofKit.chimneyStack(q, 30, 18, 3, P.r1); roofKit.chimneyStack(q, 150, 18, 3, P.r1);
    const tx = -86; q.r(INK, tx - 1, ROOF - 24, 26, 24); q.r(P.w2, tx, ROOF - 23, 24, 23); q.r(P.w3, tx, ROOF - 23, 2, 23); for (const wx of [tx + 4, tx + 14]) { q.r(INK, wx, ROOF - 19, 6, 12); q.r(q.n > 0.45 ? P.y2 : P.u1, wx + 1, ROOF - 18, 4, 10); }
    for (let k = 0; k < 26; k++) { const half = Math.round((26 - k) * 0.5); q.r(INK, tx + 12 - half - 1, ROOF - 25 - k, half * 2 + 2, 1); q.r(k % 3 ? P.s1 : P.s0, tx + 12 - half, ROOF - 25 - k, half * 2, 1); }
    q.r(P.y1, tx + 12, ROOF - 55, 1, 5);
  },
  band: { lintel: P.c2, win: (q, wx, wy) => { q.r(INK, wx + 4, wy - 4, 4, 2); q.r(P.c3, wx + 5, wy - 4, 2, 1); } },
  street: { ...STREETS.legal },
});

// ================================================================ Harbor Park
const PV = {};
// Wynmoor Community College District: a brick hall with white trim under its clock tower; outside, the quad, its
// paths and old trees, the chapel spire and the harbour cranes far off.
PV['ed-advising-01'] = {
  accent: P.k1,
  facade: { kind: 'brick', base: mix(P.r1, P.w2, 0.5), light: P.r2, dark: P.r0, trim: P.white, plate: P.r0, plateEdge: P.c4 },
  mark: markFrom(['.......', '...a...', '.aaaaa.', 'aaaaaaa', '..bbb.a', '..bbb.a', '.......'], { a: P.c4, b: P.c2 }, P.r0),
  window(ctx, K, g) {
    const p = wpen(ctx, K, g, 'ed-advising-01');
    const wy = p.hy;
    wSkyline(p, wy, 3, p.tall ? 10 : 5, [mix(P.r1, P.w2, 0.5), P.r1], 0.35, 7, 3);
    for (let x = 1; x < p.w; x += 3) p.r(p.tone(P.white, 0.3), x, wy - 2, 1, 1);
    wGround(p, wy, P.g2, 0);
    for (let lx = 0; lx < p.w; lx++) { const wx = p.wx + lx + 4000; if ((wx + p.h) % 9 === 0 || (wx * 2) % 13 === 0) p.r(p.tone(P.c3, 0), lx, wy + 1 + (wx % 3), 1, 2); }
    p.r(p.tone(P.c3, 0), 0, wy + 2, p.w, 1);
    wTrees(p, wy + 2, 21, P.g2);
    paneFinish(p);
  },
  backdrop(ctx, K, env) {
    const p = bpen(ctx, env, 'bd');
    puffs(p, -300, 480, -150, 4, 61);
    ridge(p, -304, 500, HZ, { top: HZ - 40, amp: 6, f: 0.02, col: P.g1, d: 0.85, seed: 1 });
    stsCrane(p, -230, HZ - 30, 2.4, 0.75, P.r2); stsCrane(p, 390, HZ - 30, 2.2, 0.75, P.r2);
    church(p, 196, HZ - 10, 3.2, 0.42);
    for (const x of [-180, 330]) { building(p, x, HZ, 90, 70, mix(P.r1, P.w2, 0.5), 0.35, mulberry32(x & 255), { style: 'brick' }); for (let k = 0; k < 10; k++) p.r(p.tone(P.s1, 0.35), x + 4 + k, HZ - 70 - 10 + k, 82 - 2 * k, 1); }
    treeRow(p, -304, 500, HZ + 4, { d: 0.2, size: 20, seed: 63, trunk: 16, gap: 10 });
  },
  grounds(ctx, K, env) {
    const p = bpen(ctx, env, 'gr', true);
    lawn(p, EX0, RX0 - 3, HZ, ROOM_H); lawn(p, RX1 + 3, EX0 + EXW, HZ, ROOM_H);
    // the quad's crossing paths, a sundial, bike racks by the hall
    for (const [x0, dir] of [[-110, -1], [300, 1]]) for (let y = HZ; y < ROOM_H; y++) { const w = 3 + ((y - HZ) >> 4); p.r(P.c3, x0 + dir * (y - HZ) * 2 - (w >> 1), y, w, 1); p.r(P.c3, x0 + dir * 60 - dir * (y - HZ) - (w >> 1), y, w, 1); }
    p.r(P.c3, EX0, 130, RX0 - 3 - EX0, 4); p.r(P.c3, RX1 + 3, 130, EX0 + EXW - RX1 - 3, 4);
    for (const x of [-200, 370]) { p.r(INK, x - 4, 118, 10, 14); p.r(P.c3, x - 3, 119, 8, 12); p.r(INK, x - 6, 116, 14, 3); p.r(P.y1, x - 5, 117, 12, 1); p.r(INK, x, 112, 1, 4); }
  },
  sideProps: [['tree_round', 40, 132], ['bike_rack', 12, 156], ['bench', 70, 150]],
  street: [['lamp_banner', 30, 186], ['bench', RX0 + 40, 181], ['bike_rack', 132, 183], ['bin', 160, 182], ['mailbox', RX1 - 36, 182]],
};
PV['ed-advising-01'].front = frontOf('ed-advising-01', {
  roof: (q) => {
    // the clock tower with its white cupola
    const x = 112, w = 26;
    q.r(INK, x - 1, ROOF - 40, w + 2, 40); q.r(mix(P.r1, P.w2, 0.5), x, ROOF - 39, w, 39); q.r(P.r2, x, ROOF - 39, 2, 39);
    for (let y = ROOF - 36; y < ROOF; y += 4) q.r(P.r0, x, y, w, 1);
    q.r(INK, x + 4, ROOF - 34, 18, 18); q.r(P.white, x + 5, ROOF - 33, 16, 16); disc(q, x + 13, ROOF - 25, 6, (dx, dy, d) => d > 5 ? P.s1 : (q.n > 0.45 ? P.y3 : P.c4)); q.r(INK, x + 13, ROOF - 30, 1, 5); q.r(INK, x + 13, ROOF - 25, 4, 1);
    q.r(INK, x - 3, ROOF - 43, w + 6, 4); q.r(P.white, x - 2, ROOF - 42, w + 4, 2);
    q.r(INK, x + 3, ROOF - 56, 20, 13); q.r(P.white, x + 4, ROOF - 55, 18, 12); for (const bx of [x + 7, x + 15]) q.r(INK, bx, ROOF - 53, 4, 8);
    for (let k = 0; k < 10; k++) q.r(k ? P.t1 : INK, x + 3 + k, ROOF - 57 - k, 20 - 2 * k, 1); q.r(P.y1, x + 13, ROOF - 72, 1, 6);
    roofKit.plant(q, -50, 24, 8);
  },
  band: { lintel: P.white, win: (q, wx, wy) => { q.r(P.white, wx - 1, wy + 18, 14, 1); } },
  street: { ...STREETS.park },
});

// Brookhollow Unified School District: a red schoolhouse with a bell cupola; outside, the school yard, its hoop and
// bus, the playing field's floodlights.
PV['ed-grading-01'] = {
  accent: P.y2,
  facade: { kind: 'brick', base: P.r2, light: P.r3, dark: P.r1, trim: P.white, plate: P.u0, plateEdge: P.y2 },
  mark: markFrom(['...b...', '..b....', '.aaaaa.', 'aaaaaaa', 'aaaaaaa', '.aaaaa.', '..a.a..'], { a: P.r2, b: P.g3 }, P.u0),
  window(ctx, K, g) {
    const p = wpen(ctx, K, g, 'ed-grading-01');
    const wy = p.hy + 1;
    houses({ ...p, r: (c, x, y, w, h) => p.r(c, x - p.wx - 300, y, w, h) }, p.wx + 300 - 8, p.wx + 300 + p.w + 8, wy - 1, { d: 0.4, seed: 5 });
    wGround(p, wy, P.s2, 0);
    const k = pick(g, 3);
    if (k === 0) { const bx = 1 + pick(g, 4, 2); p.r(p.tone(P.y2, 0), bx, wy - 3, 12, 4); p.r(p.tone(P.u1, 0), bx + 1, wy - 3, 9, 1); p.r(p.tone(INK, 0), bx + 2, wy + 1, 2, 1); p.r(p.tone(INK, 0), bx + 9, wy + 1, 2, 1); }
    else if (k === 1) { const hx = 4 + pick(g, 8, 3); p.r(p.tone(P.s0, 0), hx, wy - 7, 1, 8); p.r(p.tone(P.white, 0), hx + 1, wy - 8, 4, 3); p.r(p.tone(P.r3, 0), hx + 2, wy - 6, 2, 1); }
    else { for (let x = 1; x < p.w; x += 5) p.r(p.tone(P.white, 0), x, wy + 2, 3, 1); p.r(p.tone(P.y2, 0), 3, wy + 1, 2, 2); }
    paneFinish(p);
  },
  backdrop(ctx, K, env) {
    const p = bpen(ctx, env, 'bd');
    puffs(p, -300, 480, -150, 4, 67);
    ridge(p, -304, 500, HZ, { top: HZ - 50, amp: 10, f: 0.018, col: P.g2, d: 0.7, seed: 3, trees: true });
    floodlight(p, -30, HZ, 150, 0.35); floodlight(p, 230, HZ, 160, 0.35); floodlight(p, -220, HZ, 140, 0.4); floodlight(p, 400, HZ, 140, 0.4);
    // bleachers along the field
    for (let k = 0; k < 6; k++) p.r(p.tone(k & 1 ? P.s4 : P.u2, 0.35), -120 + k * 3, HZ - 6 - k * 3, 300 - k * 6, 3);
    houses(p, -304, 500, HZ - 2, { d: 0.3, seed: 9 });
    treeRow(p, -304, 500, HZ + 4, { d: 0.25, size: 12, seed: 69, trunk: 8, gap: 16 });
  },
  grounds(ctx, K, env) {
    const p = bpen(ctx, env, 'gr', true);
    sidesPave(p, 'asphalt', { base: mix(P.s0, P.s1, 0.4) });
    // the yard: a hopscotch, a basketball hoop, a climbing frame; the bus waiting on the left
    for (let k = 0; k < 6; k++) { const x = 330 + (k % 2) * 7, y = 150 - k * 7; p.r(P.white, x, y, 8, 1); p.r(P.white, x, y, 1, 7); p.r(P.white, x + 7, y, 1, 7); }
    p.r(P.y2, 360, 110, 120, 1); p.r(P.y2, 420, 110, 1, 50);
    p.r(INK, 400, 64, 3, 84); p.r(P.s2, 401, 64, 1, 84); p.r(INK, 390, 60, 22, 14); p.r(P.white, 391, 61, 20, 12); p.r(P.r3, 397, 66, 8, 5); p.r(P.y1, 396, 74, 10, 2); for (let k = 0; k < 4; k++) p.r(P.white, 397 + k * 2, 76, 1, 4);
    for (const x of [-240, -190]) { p.r(INK, x, 100, 3, 50); p.r(P.r2, x + 1, 100, 1, 50); } p.r(INK, -240, 100, 53, 3); p.r(P.y2, -239, 101, 51, 1); for (let y = 108; y < 150; y += 8) p.r(P.u2, -238, y, 48, 2);
    bus(p, -150, ROOM_H - 2, { w: 76, col: P.y2, label: true });
  },
  sideProps: [['tree_round', 160, 128]],
  street: [['bench', RX0 + 40, 181], ['bin', 130, 182], ['bike_rack', 154, 183], ['mailbox', RX1 - 36, 182]],
};
PV['ed-grading-01'].front = frontOf('ed-grading-01', {
  roof: (q) => {
    // the bell cupola: white posts, the gold bell, a pointed roof
    const cx = 96;
    q.r(INK, cx - 13, ROOF - 6, 26, 6); q.r(P.white, cx - 12, ROOF - 5, 24, 5);
    q.r(INK, cx - 11, ROOF - 24, 22, 18); q.r(P.white, cx - 10, ROOF - 23, 20, 17); q.r(INK, cx - 7, ROOF - 21, 14, 14); q.r(P.u0, cx - 6, ROOF - 20, 12, 13);
    q.r(P.y2, cx - 3, ROOF - 18, 6, 6); q.r(P.y1, cx - 4, ROOF - 13, 8, 2); q.r(P.y3, cx - 2, ROOF - 18, 2, 3);
    for (let k = 0; k < 14; k++) q.r(k ? P.r1 : INK, cx - 13 + k, ROOF - 25 - k, 26 - 2 * k, 1);
    q.r(INK, cx, ROOF - 46, 1, 8); q.r(INK, cx - 3, ROOF - 44, 7, 1);
    roofKit.chimneyStack(q, -60, 12, 2, P.r1); roofKit.chimneyStack(q, 230, 12, 2, P.r1);
  },
  band: { lintel: P.white },
  street: { ...STREETS.park },
  extra: (p) => { for (let k = 0; k < 10; k++) p.r(k & 1 ? P.s0 : P.white, 200, ROOM_H + 32 + k * 5, 48, 3); p.r(P.white, 260, ROOM_H + 40, 30, 1); const t = 'SCHOOL'; let x = 262; for (let i = 0; i < t.length; i++) { p.r(P.white, x, ROOM_H + 44, 3, 5); x += 5; } },
});

// Kestrel Ridge Power: a field operations depot with solar on the roof; pylons march over the ridge behind, line
// trucks and cable drums in the yard.
PV['en-field-01'] = {
  accent: P.y2,
  facade: { kind: 'panel', base: mix(P.g3, P.s3, 0.6), light: mix(P.g4, P.s4, 0.5), dark: mix(P.g2, P.s2, 0.5), trim: P.y2, plate: P.g0, plateEdge: P.y2 },
  mark: markFrom(['....aa.', '...aa..', '..aaaa.', '....aa.', '...aa..', '..aa...', '.a.....'], { a: P.y2 }, P.g0),
  window(ctx, K, g) {
    const p = wpen(ctx, K, g, 'en-field-01');
    const wy = p.hy + 1;
    wRidge(p, wy, p.tall ? 7 : 4, P.g1, 0.4, 0.1, 6);
    const px = 3 + pick(g, 9), c = p.tone(P.s2, 0.25);
    for (let y = 0; y < 9; y++) { const half = (y >> 2) + 1; p.r(c, px - half, wy - 9 + y); p.r(c, px + half, wy - 9 + y); }
    p.r(c, px - 4, wy - 8, 9, 1); p.r(c, px - 3, wy - 5, 7, 1);
    for (const [yy, sag] of [[wy - 7, 1], [wy - 4, 2]]) for (let x = 0; x < p.w; x++) p.r(p.tone(INK, 0.3), x, yy + Math.round(Math.sin((x - px) / p.w * Math.PI) * sag * (x < px ? -1 : 1) * 0.5));
    wGround(p, wy, P.g2, 0);
    paneFinish(p);
  },
  backdrop(ctx, K, env) {
    const p = bpen(ctx, env, 'bd');
    puffs(p, -300, 480, -150, 4, 71);
    ridge(p, -304, 500, HZ, { top: -30, amp: 34, f: 0.012, col: P.g1, d: 0.6, seed: 2, trees: true });
    const ptop = ridge(p, -304, 500, HZ, { top: 20, amp: 16, f: 0.02, col: P.g2, d: 0.45, seed: 8, trees: true });
    const towers = [-280, -150, -20, 110, 240, 370, 500].map(x => [x, ptop(x) + 6]);
    const tops = towers.map(([x, b]) => pylon(p, x, b, 150 - Math.abs(x - 110) * 0.08, 0.35));
    const wc = p.tone(INK, 0.45);
    for (let i = 0; i < tops.length - 1; i++) for (let j = 0; j < tops[i].length; j += 2) { const a = tops[i][j + 1], b = tops[i + 1][j]; if (a && b) wire(p, a[0], a[1], b[0], b[1], 8, wc); }
    for (const [x, y] of [[60, -120]]) { p.r(P.w2, x, y, 6, 2); p.r(P.w2, x - 3, y - 1, 3, 1); p.r(P.w2, x + 6, y - 1, 3, 1); p.r(P.w1, x + 2, y + 2, 2, 1); }
  },
  grounds(ctx, K, env) {
    const p = bpen(ctx, env, 'gr', true);
    sidesPave(p, 'gravel');
    // the depot yard: a line truck, cable drums, a stack of poles; the garage door beside it
    lineTruck(p, -200, ROOM_H - 4);
    cableDrum(p, -230, 140, 10, P.w2); cableDrum(p, -128, 146, 8, P.w3); cableDrum(p, -112, 146, 8, P.w2);
    for (let k = 0; k < 4; k++) { p.r(INK, -270, 118 - k * 4, 60, 4); p.r(P.w2, -269, 119 - k * 4, 58, 2); p.r(P.w3, -269, 119 - k * 4, 58, 1); disc(p, -270, 120 - k * 4, 2, (dx, dy, d) => d > 1.4 ? INK : P.w3); }
    neighbour(p, 306, 440, 30, { side: 1, kind: 'panel', base_c: mix(P.g3, P.s3, 0.6), trim: P.y2, windows: false, seed: 4, ground: (q, a, b, base) => { q.r(INK, a + 10, base - 56, 60, 56); for (let y = base - 55; y < base; y += 3) { q.r(P.s4, a + 11, y, 58, 2); q.r(P.s3, a + 11, y + 2, 58, 1); } q.r(INK, a + 10, base - 60, 60, 3); for (let k = 0; k < 60; k += 8) q.r(P.y2, a + 10 + k, base - 60, 4, 3); } });
    fence(p, 446, 496, 150, 20, 'chain', P.s3);
  },
  sideProps: [],
  street: [['bin', 40, 182], ['bench', 140, 181], ['hydrant', 168, 184]],
};
PV['en-field-01'].front = frontOf('en-field-01', {
  roof: (q) => { roofKit.solar(q, -88, 10); roofKit.solar(q, 140, 12); q.r(INK, 104, ROOF - 18, 26, 14); q.r(P.y2, 105, ROOF - 17, 24, 12); for (let k = 0; k < 6; k++) q.r(P.w1, 108 + k * 3, ROOF - 14 + (k & 1), 2, 2); q.r(P.w1, 112, ROOF - 10, 10, 2); },
  band: { win: (q, wx, wy) => { q.r(P.y2, wx - 1, wy - 2, 14, 1); } },
  street: { ...STREETS.park },
});

// Tamarack Valley Electric Cooperative: a brick control house beside its substation; wind turbines turn on the
// valley's ridge.
PV['en-outage-01'] = {
  accent: P.g3,
  facade: { kind: 'brick', base: mix(P.r2, P.w2, 0.5), light: P.r3, dark: P.w1, trim: P.c3, plate: P.g1, plateEdge: P.y2 },
  mark: markFrom(['a.....a', '.a...a.', '..aaa..', '...a...', '...a...', '...a...', '.bbbbb.'], { a: P.white, b: P.g3 }, P.g1),
  window(ctx, K, g) {
    const p = wpen(ctx, K, g, 'en-outage-01');
    const wy = p.hy + 1;
    wRidge(p, wy - 1, p.tall ? 8 : 4, P.g2, 0.45, 0.07, 3);
    const tx = 3 + pick(g, 10), top = wy - (p.tall ? 13 : 8) - pick(g, 2, 2);
    p.r(p.tone(P.white, 0.2), tx, top, 1, wy - top); p.r(p.tone(P.white, 0.2), tx - 1, top - 1, 3, 1);
    const a = (g.wx % 7) * 0.4;
    for (let b = 0; b < 3; b++) { const an = a + b * 2.094; for (let k = 1; k < 5; k++) p.r(p.tone(P.white, 0.2), tx + Math.round(Math.cos(an) * k), top - 1 + Math.round(Math.sin(an) * k)); }
    if (p.n > 0.45) p.r(P.r3, tx, top - 2);
    wGround(p, wy, P.g3, 0); for (let x = 0; x < p.w; x += 4) p.r(p.tone(P.y2, 0), x, wy + 2, 2, 1);
    paneFinish(p);
  },
  backdrop(ctx, K, env) {
    const p = bpen(ctx, env, 'bd');
    puffs(p, -300, 480, -150, 5, 73);
    const top = ridge(p, -304, 500, HZ, { top: 6, amp: 26, f: 0.01, col: P.g2, d: 0.5, seed: 6 });
    for (const [x, h, a] of [[-250, 100, 0.2], [-170, 116, 1.1], [-60, 128, 0.6], [60, 136, 1.6], [170, 130, 0.1], [300, 118, 0.9], [420, 104, 1.4]]) turbine(p, x, top(x) + 4, h, a, 0.3);
    // the valley's farms: a barn and field strips
    for (let y = 60; y < HZ; y += 6) p.r(p.tone(y % 12 ? P.g3 : P.y1, 0.4), -304, y, 804, 3);
    p.r(p.tone(P.r2, 0.35), -230, HZ - 24, 22, 16); for (let k = 0; k < 8; k++) p.r(p.tone(P.r1, 0.35), -232 + k, HZ - 25 - k, 26 - 2 * k, 1); p.r(p.tone(P.white, 0.35), -222, HZ - 16, 6, 8);
  },
  grounds(ctx, K, env) {
    const p = bpen(ctx, env, 'gr', true);
    sidesPave(p, 'gravel');
    // the substation: a steel gantry over transformers, insulators, a chain-link fence with its warning plates
    const gx0 = -280, gx1 = -110;
    for (const x of [gx0, gx0 + 56, gx0 + 112, gx1]) { p.r(INK, x, 50, 3, 92); p.r(P.s3, x + 1, 50, 1, 92); }
    for (const y of [50, 60]) { p.r(INK, gx0, y, gx1 - gx0 + 3, 2); p.r(P.s3, gx0, y, gx1 - gx0 + 3, 1); }
    for (let x = gx0; x < gx1; x += 4) p.r(P.s2, x, 52 + ((x >> 2) & 1) * 3, 1, 4);
    for (const x of [gx0 + 14, gx0 + 70, gx0 + 126]) transformer(p, x, 132);
    for (let x = gx0; x < gx1; x += 6) { const sag = Math.round(Math.sin((x - gx0) / (gx1 - gx0) * Math.PI) * 6); p.r(INK, x, 64 + sag, 3, 1); }
    fence(p, EX0, RX0 - 8, 152, 26, 'chain', P.s3);
    for (const x of [-250, -180]) { p.r(INK, x, 134, 10, 8); p.r(P.y2, x + 1, 135, 8, 6); p.r(INK, x + 5, 136, 1, 4); }
    neighbour(p, 306, 430, 40, { side: 1, kind: 'brick', base_c: mix(P.r2, P.w2, 0.5), trim: P.c3, wtrim: P.c3, seed: 5, fx: 24, fy: 40, ww: 10, wh: 14 });
  },
  sideProps: [['bush', 14, 156]],
  street: [['bin', 40, 182], ['bench', 140, 181], ['hydrant', 170, 184]],
};
PV['en-outage-01'].front = frontOf('en-outage-01', {
  roof: (q) => { roofKit.plant(q, -40, 30, 10); roofKit.antenna(q, 40, 22); roofKit.plant(q, 160, 22, 8); q.r(INK, 210, ROOF - 18, 2, 18); q.r(INK, 200, ROOF - 18, 22, 1); for (const x of [202, 210, 218]) { q.r(P.c4, x, ROOF - 17, 2, 4); } },
  band: { lintel: P.c3 },
  street: { ...STREETS.park },
});

// Copperleaf Broadband: copper-clad offices with dishes on the roof; outside, the earth station's big dishes and
// its fibre cabinets, the harbour beyond.
PV['tc-billing-01'] = {
  accent: P.t2,
  facade: { kind: 'panel', base: mix(P.w3, P.y0, 0.45), light: P.w4, dark: P.w2, trim: P.t2, plate: P.t0, plateEdge: P.w4 },
  mark: markFrom(['....aa.', '...aaa.', '..aaaa.', '.aaaa..', '.aab...', '.ab....', 'a......'], { a: P.w4, b: P.t3 }, P.t0),
  window(ctx, K, g) {
    const p = wpen(ctx, K, g, 'tc-billing-01');
    const wy = p.hy + 1;
    wWater(p, wy - 2, 8);
    wGround(p, wy, P.s3, 0);
    const dx = 4 + pick(g, 8), r = p.tall ? 5 : 4;
    p.r(p.tone(P.s3, 0.1), dx, wy - 3, 1, 3);
    for (let k = -r; k <= r; k++) for (let j = 0; j < 3 - Math.abs(k) / r * 2; j++) p.r(p.tone(j ? P.s4 : P.white, 0.1), dx + k - j, wy - 4 - r + k + j);
    if (p.n > 0.45) p.r(P.r3, dx, wy - 4 - r);
    paneFinish(p);
  },
  backdrop(ctx, K, env) {
    const p = bpen(ctx, env, 'bd');
    puffs(p, -300, 480, -150, 4, 79);
    farCity(p, 161, { hmin: 90, hmax: 140, d: 0.92 });
    water(p, -304, 500, HZ - 24, HZ, { d: 0.6, seed: 5 });
    dish(p, -30, HZ - 20, 60, 0.38); dish(p, 230, HZ - 20, 52, 0.42); dish(p, -230, HZ - 16, 30, 0.45); dish(p, 380, HZ - 16, 34, 0.45);
  },
  grounds(ctx, K, env) {
    const p = bpen(ctx, env, 'gr', true);
    sidesPave(p, 'gravel');
    // the dish compound: a dish on its pad, fibre cabinets, chain link
    p.r(P.s4, -250, 120, 110, 30); p.r(P.s5, -250, 120, 110, 1);
    dish(p, -200, 132, 22, 0); dish(p, 380, 132, 20, 0);
    for (const x of [-130, -118, 316, 328]) { p.r(INK, x, 124, 10, 30); p.r(P.s4, x + 1, 125, 8, 28); p.r(P.t2, x + 1, 125, 8, 2); p.r(P.g4, x + 6, 130); p.r(P.s3, x + 2, 134, 6, 1); }
    fence(p, EX0, RX0 - 8, 156, 24, 'chain', P.s3); fence(p, RX1 + 8, EX0 + EXW, 156, 24, 'chain', P.s3);
  },
  sideProps: [['bush', 14, 157]],
  street: [['bin', 40, 182], ['bench', RX0 + 40, 181], ['bike_rack', 150, 183]],
};
PV['tc-billing-01'].front = frontOf('tc-billing-01', {
  roof: (q) => { roofDish(q, 30, 10); roofDish(q, 200, 13); roofKit.plant(q, 100, 26, 8); },
  band: { win: (q, wx, wy) => { q.r(P.t2, wx - 1, wy + 18, 14, 1); } },
  street: { ...STREETS.park },
});
function roofDish(q, x, r) {
  q.r(INK, x - 2, ROOF - 8, 5, 8); q.r(P.s3, x - 1, ROOF - 7, 3, 7);
  const cy = ROOF - 8 - r;
  for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) { const u = xx * 0.8 + yy * 0.6, v = -xx * 0.6 + yy * 0.8, e = u * u / (r * r) + v * v / ((r * 0.45) ** 2); if (e <= 1.15) q.r(e > 0.85 ? INK : e > 0.6 ? P.white : (v < 0 ? P.s4 : P.s5), x + xx, cy + yy); }
  for (let k = 0; k < r; k++) q.r(INK, x - Math.round(k * 0.5), cy - Math.round(k * 0.6));
  if (q.n > 0.45) q.r(P.r3, x - Math.round(r * 0.5), cy - Math.round(r * 0.6) - 1);
}

// Altamira Mobile: glass offices under its own lattice mast, red lights blinking at the top; more masts on the hills.
PV['tc-netops-01'] = {
  accent: P.u2,
  facade: { kind: 'panel', base: P.s5, light: P.white, dark: P.s4, trim: P.u2, plate: P.u1, plateEdge: P.u3 },
  mark: markFrom(['b.....b', '.b.a.b.', '...a...', '..aaa..', '..a.a..', '.aa.aa.', '.a...a.'], { a: P.white, b: P.u3 }, P.u1),
  window(ctx, K, g) {
    const p = wpen(ctx, K, g, 'tc-netops-01');
    const wy = p.hy + 1;
    wRidge(p, wy, p.tall ? 6 : 3, P.g1, 0.45, 0.1, 9);
    wSkyline(p, wy + 2, 1, p.tall ? 6 : 3, [P.s4, P.u2], 0.3, 4, 11);
    const mx = 3 + pick(g, 10);
    for (let y = 0; y < wy; y++) { const half = (y / wy) * 2 | 0; p.r(p.tone(y % 6 < 3 ? P.r2 : P.white, 0.1), mx - half, y, 1, 1); p.r(p.tone(y % 6 < 3 ? P.r2 : P.white, 0.1), mx + half, y, 1, 1); }
    p.r(p.n > 0.45 ? P.r3 : P.r2, mx, 0, 1, 1);
    if (p.n > 0.45) p.a(P.r3, 0.4, mx - 1, 0, 3, 2);
    paneFinish(p);
  },
  backdrop(ctx, K, env) {
    const p = bpen(ctx, env, 'bd');
    puffs(p, -300, 480, -150, 4, 83);
    const top = ridge(p, -304, 500, HZ, { top: -10, amp: 30, f: 0.014, col: P.g1, d: 0.55, seed: 4, trees: true });
    mast(p, -200, top(-200) + 4, 110, 0.4); mast(p, 360, top(360) + 4, 120, 0.4);
    farCity(p, 171, { hmin: 60, hmax: 110, d: 0.6 });
  },
  grounds(ctx, K, env) {
    const p = bpen(ctx, env, 'gr', true);
    sidesPave(p, 'gravel');
    // equipment cabins on plinths, a cable tray to the mast, a generator
    for (const x of [-250, -190, 320]) { p.r(INK, x, 108, 50, 40); p.r(P.s5, x + 1, 109, 48, 38); p.r(P.s4, x + 1, 142, 48, 5); p.r(INK, x + 30, 116, 14, 30); p.r(P.s3, x + 31, 117, 12, 28); p.r(P.u2, x + 4, 112, 20, 3); p.r(P.s2, x - 2, 146, 54, 4); }
    p.r(INK, -140, 100, 46, 3); for (let x = -140; x < -94; x += 4) p.r(P.s3, x, 101, 2, 1);
    p.r(INK, 390, 120, 40, 30); p.r(P.y2, 391, 121, 38, 26); for (let k = 0; k < 6; k++) p.r(P.y1, 394 + k * 6, 124, 3, 16); p.r(INK, 398, 112, 4, 8);
    fence(p, EX0, RX0 - 8, 156, 24, 'chain', P.s3);
  },
  sideProps: [['bush', 14, 157]],
  street: [['bin', 40, 182], ['bench', RX0 + 40, 181], ['bike_rack', 150, 183]],
};
PV['tc-netops-01'].front = frontOf('tc-netops-01', {
  roof: (q) => {
    // the lattice mast rising off the roof, banded red and white, panel antennas, an equipment cabin at its foot
    const x = 96, top = -158, h = ROOF - 6 - top;
    for (let y = top; y < ROOF - 6; y++) { const half = 1 + Math.round(((y - top) / h) * 9), col = Math.floor((y - top) / 12) % 2 ? P.white : P.r2; q.r(INK, x - half - 1, y, 1, 1); q.r(INK, x + half + 1, y, 1, 1); q.r(col, x - half, y, 1, 1); q.r(col, x + half, y, 1, 1); if ((y - top) % 6 === 0) for (let k = -half; k <= half; k++) q.r(INK, x + k, y); else if ((y - top) % 6 === 3) { q.r(INK, x - half + ((y >> 1) % (2 * half + 1)), y); } }
    for (const [py, n] of [[top + 10, 3], [top + 30, 4]]) { const half = 1 + Math.round(((py - top) / h) * 9); for (let k = 0; k < n; k++) { const ax = x - half - 4 + k * ((2 * half + 8) / (n - 1)) | 0; q.r(INK, ax - 1, py - 1, 4, 9); q.r(P.s5, ax, py, 2, 7); } }
    for (const [mx, my] of [[x - 12, top + 54], [x + 9, top + 70]]) { disc(q, mx, my, 3, (dx, dy, d) => d > 2.4 ? INK : P.white); }
    q.r(INK, x - 16, ROOF - 14, 32, 14); q.r(P.s4, x - 15, ROOF - 13, 30, 13); q.r(P.u2, x - 15, ROOF - 13, 30, 2);
    if (q.n > 0.45) { q.r(P.r3, x, top - 2, 1, 2); q.a(P.r3, 0.35, x - 2, top - 3, 5, 4); q.r(P.r3, x - 6, top + 60); q.r(P.r3, x + 6, top + 60); } else q.r(P.r2, x, top - 2, 1, 2);
    q.r(INK, x, top - 6, 1, 4);
  },
  band: { win: (q, wx, wy) => { q.r(P.u2, wx - 1, wy + 18, 14, 1); }, blinds: true },
  street: { ...STREETS.park },
});

// Cairnline Outfitters: a timber gear store with a striped canopy and a kayak on the roof rack; the shop row runs
// beside it and pine hills climb behind.
PV['rt-returns-01'] = {
  accent: P.y0,
  facade: { kind: 'stone', base: P.w3, light: P.w4, dark: P.w2, trim: P.g1, plate: P.g1, plateEdge: P.c4 },
  mark: markFrom(['..aa...', '.......', '.aaaa..', '.......', 'aaaaaa.', '.......', 'bbbbbbb'], { a: P.c3, b: P.y0 }, P.g1),
  window(ctx, K, g) {
    const p = wpen(ctx, K, g, 'rt-returns-01');
    const wy = p.hy + 1;
    wRidge(p, wy - 2, p.tall ? 10 : 5, P.g0, 0.5, 0.12, 2, p.tall ? 4 : 1);
    for (let lx = 0; lx < p.w; lx += 3) { const k = hash2(p.wx + lx, 5) % 3; p.r(p.tone(P.g1, 0.3), lx, wy - 4 - k, 2, 4 + k); p.r(p.tone(P.g1, 0.3), lx + 1, wy - 5 - k, 1, 1); }
    // the shop row: striped awnings
    for (let lx = 0; lx < p.w; lx++) { const k = (lx + p.wx) & 7, col = [P.g1, P.y0, P.r2, P.u2][((lx + p.wx) >> 3) & 3]; p.r(p.tone(k < 4 ? col : P.c4, 0.1), lx, wy - 1, 1, 2); }
    p.r(p.tone(P.w3, 0.1), 0, wy + 1, p.w, 2); for (let x = 1; x < p.w; x += 4) p.r(p.lit((hash2(x, p.wx) % 100) / 100, 0.6) ? P.y2 : p.tone(P.u2, 0.1), x, wy + 1, 2, 2);
    wGround(p, wy + 3, P.w2, 0);
    paneFinish(p);
  },
  backdrop(ctx, K, env) {
    const p = bpen(ctx, env, 'bd');
    puffs(p, -300, 480, -150, 3, 89);
    ridge(p, -304, 500, HZ, { top: -86, amp: 40, f: 0.014, col: mix(P.g0, P.u1, 0.4), d: 0.6, seed: 3, snow: -104 });
    const top = ridge(p, -304, 500, HZ, { top: -40, amp: 24, f: 0.022, col: P.g1, d: 0.45, seed: 7 });
    for (let x = -304; x < 500; x += 5) pines(p, x, x + 1, top(x) + 6 + (hash2(x, 3) % 6), { d: 0.42, h: 12, seed: x & 255 });
  },
  grounds(ctx, K, env) {
    const p = bpen(ctx, env, 'gr', true);
    sidesPave(p, 'boards');
    // the shop row: a café with its awning on the left, a bike shop on the right with kayaks in a rack
    neighbour(p, -240, -108, 10, { side: -1, kind: 'boards', base_c: P.g2, trim: P.c4, wtrim: P.c4, seed: 2, fx: 22, fy: 40, ww: 10, wh: 14, ground: (q, a, b, base) => { shopfront(q, a + 6, b - 6, base, [P.r2, P.c4], P.g1); for (const x of [a + 20, a + 60]) { q.r(INK, x, base - 12, 12, 2); q.r(P.c4, x + 1, base - 12, 10, 1); q.r(INK, x + 5, base - 10, 2, 10); } } });
    neighbour(p, 306, 440, 0, { side: 1, kind: 'boards', base_c: P.u2, trim: P.c4, wtrim: P.c4, seed: 4, fx: 22, fy: 40, ww: 10, wh: 14, ground: (q, a, b, base) => shopfront(q, a + 6, b - 6, base, [P.y0, P.c4], P.u1) });
    for (const [y, c] of [[118, P.y0], [126, P.r2], [134, P.g2]]) { p.r(INK, 300 - 30, y, 34, 5); p.r(c, 301 - 30, y + 1, 32, 3); p.r(lighten(c, 0.3), 301 - 30, y + 1, 32, 1); p.r(INK, 286 - 2, y + 1, 2, 3); }
    p.r(INK, 272, 116, 2, 30); p.r(INK, 302, 116, 2, 30);
  },
  sideProps: [],
  street: [['bench', RX0 + 40, 181], ['planter', 36, 184], ['bin', 130, 182], ['bike_rack', 156, 183]],
};
PV['rt-returns-01'].front = frontOf('rt-returns-01', {
  roof: (q) => { q.r(INK, -20, ROOF - 10, 140, 3); q.r(P.s1, -19, ROOF - 9, 138, 1); for (const x of [-10, 110]) q.r(INK, x, ROOF - 8, 2, 8); q.r(INK, -6, ROOF - 16, 112, 6); q.r(P.y0, -5, ROOF - 15, 110, 4); q.r(P.y1, -5, ROOF - 15, 110, 1); q.r(INK, 30, ROOF - 14, 14, 2); roofKit.chimneyStack(q, 220, 10, 1, P.s1); },
  band: { awning: [P.g1, P.c4] },
  street: { ...STREETS.quay },
});

// Bramblecart: a bright catalogue shop in white and berry purple; the harbour beyond its parcel lockers, a ferry
// crossing, the city's towers across the water.
PV['rt-catalog-01'] = {
  accent: P.p1,
  facade: { kind: 'panel', base: P.s5, light: P.white, dark: P.s4, trim: P.p1, plate: P.p0, plateEdge: P.k1 },
  mark: markFrom(['...c...', '..c....', '.a.a...', 'aaa.a..', '.a.aaa.', '....a..', '.......'], { a: P.k1, c: P.g3 }, P.p0),
  window(ctx, K, g) {
    const p = wpen(ctx, K, g, 'rt-catalog-01');
    const wy = p.hy;
    wSkyline(p, wy, 2, p.tall ? 12 : 6, [P.s3, P.u2, P.c2], 0.6, 4, 31);
    wWater(p, wy, 9);
    if (pick(g, 2)) { const fx = 2 + pick(g, 5, 4); p.r(p.tone(P.white, 0.1), fx, wy + 1, 10, 2); p.r(p.tone(P.u1, 0.1), fx, wy + 3, 10, 1); p.r(p.tone(P.white, 0.1), fx + 3, wy - 1, 5, 2); p.r(p.tone(P.y2, 0.1), fx + 5, wy - 2, 1, 1); }
    paneFinish(p);
  },
  backdrop(ctx, K, env) {
    const p = bpen(ctx, env, 'bd');
    puffs(p, -300, 480, -150, 4, 97);
    farCity(p, 181, { hmin: 130, hmax: 190, d: 0.7, cols: [P.s3, P.u2, P.c2, P.s4] });
    water(p, -304, 500, HZ - 34, HZ, { d: 0.45, seed: 15 });
    // the ferry and the piers
    const fx = -240; p.r(p.tone(P.white, 0.3), fx, HZ - 20, 60, 6); p.r(p.tone(P.u1, 0.3), fx, HZ - 15, 60, 2); p.r(p.tone(P.white, 0.3), fx + 10, HZ - 28, 36, 8); for (let x = fx + 12; x < fx + 44; x += 4) p.r(p.tone(P.u1, 0.3), x, HZ - 26, 2, 3); p.r(p.tone(P.y1, 0.3), fx + 24, HZ - 34, 4, 6);
    for (const x of [300, 380, 440]) { p.r(p.tone(P.w1, 0.35), x, HZ - 22, 50, 3); for (let k = 0; k < 50; k += 8) p.r(p.tone(P.w0, 0.35), x + k, HZ - 19, 2, 10); }
    sailboat(p, 320, HZ - 22, 1.2, 0.4, false); sailboat(p, 360, HZ - 22, 1.4, 0.4, false); sailboat(p, 410, HZ - 22, 1.1, 0.4, false);
    for (const [x, y] of [[-140, -60], [-120, -64], [360, -50]]) gull(p, x, y);
  },
  grounds(ctx, K, env) {
    const p = bpen(ctx, env, 'gr', true);
    sidesPave(p, 'boards');
    // a bank of parcel lockers on the left; a delivery van and the quay's edge with bollards on the right
    p.r(INK, -230, 92, 120, 64); p.r(P.p0, -229, 93, 118, 62); for (let y = 96; y < 152; y += 9) for (let x = -226; x < -114; x += 12) { p.r(P.s5, x, y, 11, 8); p.r(P.s4, x + 10, y, 1, 8); p.r(P.p1, x + 8, y + 3, 1, 2); }
    p.r(INK, -186, 104, 22, 14); p.r(p.n > 0.45 ? P.u4 : P.u3, -185, 105, 20, 12);
    water(p, 380, 496, HZ, ROOM_H, { d: 0, seed: 23 }); p.r(INK, 378, HZ, 2, ROOM_H - HZ); p.r(P.s3, 374, HZ, 4, ROOM_H - HZ);
    for (const y of [104, 130, 154]) { p.r(INK, 368, y - 6, 7, 7); p.r(P.s1, 369, y - 5, 5, 5); p.r(P.s3, 369, y - 5, 5, 1); }
    streetVan(p, 304, ROOM_H - 4, P.white, { stripe: P.p1, w: 56, h: 24, left: true });
  },
  sideProps: [],
  street: [['bench', RX0 + 40, 181], ['planter', 36, 184], ['bin', 130, 182], ['bike_rack', 156, 183]],
};
PV['rt-catalog-01'].front = frontOf('rt-catalog-01', {
  roof: (q) => { roofKit.plant(q, -50, 24, 8); roofKit.plant(q, 160, 24, 8); for (const x of [40, 120]) { q.r(INK, x, ROOF - 9, 9, 9); q.r(P.p1, x + 1, ROOF - 8, 7, 8); q.r(P.g3, x + 3, ROOF - 11, 3, 3); } },
  band: { win: (q, wx, wy) => { q.r(P.p1, wx - 1, wy + 18, 14, 1); } },
  street: { ...STREETS.quay },
});

// Redtail Freight Lines: a corrugated warehouse with loading doors; trucks on the elevated road behind, trailers
// backed into the bays beside it.
PV['lg-dispatch-01'] = {
  accent: P.r2,
  facade: { kind: 'panel', base: P.s3, light: P.s4, dark: P.s2, trim: P.r2, plate: P.r1, plateEdge: P.s5 },
  mark: markFrom(['.......', 'aaaa...', 'aaaab..', 'aaaabb.', 'aaaaaaa', '.c...c.', '.......'], { a: P.white, b: P.u3, c: INK }, P.r1),
  window(ctx, K, g) {
    const p = wpen(ctx, K, g, 'lg-dispatch-01');
    const wy = p.hy + 2;
    p.r(p.tone(P.s4, 0.3), 0, wy - 8, p.w, 2); for (let x = 3; x < p.w; x += 10) p.r(p.tone(P.s3, 0.3), x, wy - 6, 2, 6);
    if (pick(g, 2)) lorry({ ...p }, -4 + pick(g, 4), wy - 8, P.r2, 0.25, 1, P.white);
    wGround(p, wy, P.s2, 0); p.r(p.tone(P.y2, 0), 0, wy + 2, p.w, 1);
    lorry(p, 1 - pick(g, 4, 3), wy + 1, BOXC[pick(g, 4, 1)], 0, -1, P.s5);
    paneFinish(p);
  },
  backdrop(ctx, K, env) {
    const p = bpen(ctx, env, 'bd');
    puffs(p, -300, 480, -150, 3, 101);
    farCity(p, 191, { hmin: 100, hmax: 150, d: 0.9 });
    stsCrane(p, -60, HZ - 20, 3.4, 0.75, P.r2); stsCrane(p, 300, HZ - 20, 3.2, 0.75, P.u2);
    overpass(p, -304, 500, -54, 21, 0.35);
    for (const x of [-290, -180, 300, 400]) { p.r(p.tone(P.s4, 0.4), x, HZ - 50, 90, 50); for (let k = 0; k < 90; k += 3) p.r(p.tone(P.s3, 0.4), x + k, HZ - 50, 1, 50); p.r(p.tone(P.r2, 0.4), x, HZ - 46, 90, 3); }
  },
  grounds(ctx, K, env) {
    const p = bpen(ctx, env, 'gr', true);
    sidesPave(p, 'concrete', { base: P.s3, joint: P.s2 });
    // trailers backed into the dock doors, pallets, a yard tractor
    p.r(P.s1, EX0, 98, RX0 - 3 - EX0, 10); p.r(P.s3, EX0, 98, RX0 - 3 - EX0, 1);
    for (const x of [-290, -230, -170]) { p.r(INK, x, 108, 50, 46); p.r(P.s5, x + 1, 109, 48, 44); for (let k = 3; k < 48; k += 4) p.r(P.s4, x + k, 109, 1, 44); p.r(P.r2, x + 1, 114, 48, 3); p.r(INK, x + 24, 109, 1, 44); p.r(INK, x + 4, 154, 10, 4); p.r(INK, x + 36, 154, 10, 4); }
    pallets(p, -110, 158, 3);
    for (let y = HZ + 20; y < ROOM_H; y += 12) p.r(P.y2, RX1 + 20, y, 2, 6);
    p.r(INK, 320, 120, 40, 28); p.r(P.r2, 321, 121, 38, 22); p.r(P.u1, 344, 124, 12, 10); p.r(P.u3, 345, 124, 5, 3); for (const x of [326, 348]) { p.r(INK, x, 144, 8, 8); p.r(P.s2, x + 2, 146, 4, 4); } p.r(INK, 330, 112, 3, 8);
    p.r(INK, 380, 108, 3, 52); p.r(INK, 376, 106, 12, 3); p.r(P.y2, 377, 107, 10, 1); if (p.n > 0.45) p.a(P.y3, 0.2, 360, 100, 50, 60);
  },
  sideProps: [],
  street: [['bin', 40, 182], ['hydrant', 150, 184], ['bench', 170, 181]],
};
PV['lg-dispatch-01'].front = frontOf('lg-dispatch-01', {
  roof: (q) => { roofKit.skylights(q, -86, 100); roofKit.skylights(q, 130, 274); q.r(INK, 104, ROOF - 12, 20, 12); q.r(P.s3, 105, ROOF - 11, 18, 11); for (let k = 2; k < 18; k += 3) q.r(P.s2, 105 + k, ROOF - 9, 2, 7); },
  band: { win: (q, wx, wy, side, k) => { if (k % 2) { q.r(P.y2, wx, wy - 3, 12, 2); } } },
  street: { ...STREETS.park, pave: 'concrete', paveO: { base: P.s3, joint: P.s2 } },
  extra: (p) => { for (let x = -300; x < 500; x += 30) p.r(P.y2, x, ROOM_H + 25, 16, 1); },
});

// Ostrander Customs Brokerage: a two-storey sandstone office with a round seal; the port's container cranes, a ship
// alongside and stacks of boxes fill the view.
PV['lg-customs-01'] = {
  accent: P.u2,
  facade: { kind: 'brick', base: P.c2, light: P.c3, dark: P.c1, trim: P.c4, plate: P.u1, plateEdge: P.y2 },
  mark: markFrom(['aaaaaaa', 'abababa', 'abababa', 'abababa', 'aaaaaaa', '.......', 'ccccccc'], { a: P.y2, b: P.y0, c: P.u3 }, P.u1),
  window(ctx, K, g) {
    const p = wpen(ctx, K, g, 'lg-customs-01');
    const wy = p.hy + 2;
    const cx = 5 + pick(g, 6), c = p.tone(pick(g, 2, 3) ? P.r2 : P.u2, 0.25);
    p.r(c, cx, wy - 9, 1, 9); p.r(c, cx + 5, wy - 9, 1, 9); p.r(c, cx - 6, wy - 10, 15, 1); p.r(c, cx + 4, wy - 14, 1, 4); p.r(p.tone(P.white, 0.2), cx + 3, wy - 12, 4, 2);
    if (p.n > 0.45) p.r(P.r3, cx + 4, wy - 15);
    wGround(p, wy, P.s2, 0);
    for (let x = 0; x < p.w; x += 4) for (let r = 0; r < 1 + (hash2(x + p.wx, 3) % 3); r++) p.r(p.tone(BOXC[hash2(x + p.wx, r) % BOXC.length], 0.1), x, wy - 2 - r * 2, 4, 2);
    paneFinish(p);
  },
  backdrop(ctx, K, env) {
    const p = bpen(ctx, env, 'bd');
    puffs(p, -300, 480, -150, 3, 103);
    water(p, -304, 500, HZ - 22, HZ, { d: 0.5, seed: 33 });
    ship(p, -280, HZ - 14, 210, 0.42, 7); ship(p, 250, HZ - 14, 240, 0.45, 9);
    for (const [x, s, c] of [[-150, 3.8, P.r2], [-20, 4.2, P.r2], [130, 4.4, P.u2], [280, 4, P.r2], [430, 3.6, P.u2]]) stsCrane(p, x, HZ - 14, s, 0.36, c);
    boxes(p, -304, 500, HZ, 5, 0.3, mulberry32(9));
  },
  grounds(ctx, K, env) {
    const p = bpen(ctx, env, 'gr', true);
    sidesPave(p, 'concrete', { base: P.s3, joint: P.s2 });
    // stacks of containers behind the bonded fence, a straddle carrier at work
    const rnd = mulberry32(17);
    for (const [x0, x1] of [[-300, -110], [300, 496]]) for (let x = x0; x < x1; x += 46) for (let r = 0; r < 1 + ((rnd() * 3) | 0); r++) container(p, x, 140 - r * 14, 44, BOXC[(rnd() * BOXC.length) | 0]);
    for (const x of [-210, -150]) { p.r(INK, x, 70, 4, 86); p.r(P.y2, x + 1, 70, 2, 86); }
    p.r(INK, -212, 66, 66, 6); p.r(P.y2, -211, 67, 64, 4); p.r(INK, -190, 72, 20, 8); p.r(P.u3, -188, 73, 8, 5); container(p, -202, 100, 46, P.t1);
    fence(p, EX0, RX0 - 8, 158, 30, 'chain', P.s3); fence(p, RX1 + 8, EX0 + EXW, 158, 30, 'chain', P.s3);
    p.r(INK, 330, 140, 40, 14); p.r(P.y2, 331, 141, 38, 12); p.r(INK, 336, 145, 28, 1); p.r(INK, 336, 148, 28, 1);
  },
  sideProps: [],
  street: [['bin', 40, 182], ['bench', RX0 + 40, 181], ['hydrant', 160, 184]],
};
PV['lg-customs-01'].front = frontOf('lg-customs-01', {
  roof: (q) => { q.r(INK, 192, ROOF - 30, 1, 30); q.r(INK, 193, ROOF - 30, 14, 9); q.r(P.u1, 194, ROOF - 29, 12, 7); q.r(P.white, 194, ROOF - 26, 12, 1); q.r(P.y2, 192, ROOF - 31); roofKit.plant(q, -60, 26, 9); roofKit.antenna(q, 40, 16); },
  band: { lintel: P.c4 },
  street: { ...STREETS.park, pave: 'concrete', paveO: { base: P.s3, joint: P.s2 } },
});

export const CITY_VIEWS = V;
export const PARK_VIEWS = PV;
Object.assign(VIEWS_ALL, V, PV);
