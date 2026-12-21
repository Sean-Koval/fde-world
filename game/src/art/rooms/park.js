// The Harbor Park companies' own rooms (docs/BUILDINGS_PLAN.md). See rooms/index.js for the shape of an entry.
// The five park verticals (education, energy, telecom, retail, logistics) have no vertical layout to fall back on, so
// every room here brings its own layout, walls, floor, wall decor and furniture (int_<tag>_* props, drawn at 1x).
// One light from the upper left, dark ink outlines, soft shadows, palette colours (and mixes of them) only.
// Each room's look is a name of its own ('park'), so interiors.js adds no vertical pattern to the walls: the room
// paints its own texture over the plain wall colours in decor (retex), around the windows, boards and signs.
// Its plaque logo is parked off the canvas: each room hangs its own sign in decor instead.
import { PALETTE as P } from '../palette.js';
import { drawText, textWidth } from '../../world/pixelfont.js';
import { hash2, mulberry32 } from '../../world/util.js';

// ---------------------------------------------------------------- helpers
const INK = P.ink, SH = 'rgba(27,23,38,0.28)', SH2 = 'rgba(27,23,38,0.15)';
const hx = (n) => n.toString(16).padStart(2, '0');
const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const MIXC = new Map();
function mix(a, b, t) {
  const k = a + b + t;
  let v = MIXC.get(k);
  if (!v) { const A = rgb(a), B = rgb(b); v = '#' + A.map((q, i) => hx(Math.round(q + (B[i] - q) * t))).join(''); MIXC.set(k, v); }
  return v;
}
const rgba = (h, a) => { const [r, g, b] = rgb(h); return `rgba(${r},${g},${b},${a})`; };
function R(c, col, x, y, w = 1, h = 1) { c.fillStyle = col; c.fillRect(x, y, w, h); }
function frame(c, x, y, w, h, col = INK) { R(c, col, x, y, w, 1); R(c, col, x, y + h - 1, w, 1); R(c, col, x, y, 1, h); R(c, col, x + w - 1, y, 1, h); }
function box(c, x, y, w, h, base, light, dark, o = INK) {
  R(c, o, x, y, w, h); R(c, base, x + 1, y + 1, w - 2, h - 2);
  if (light) { R(c, light, x + 1, y + 1, w - 2, 1); R(c, light, x + 1, y + 1, 1, h - 2); }
  if (dark) { R(c, dark, x + 1, y + h - 2, w - 2, 1); R(c, dark, x + w - 2, y + 2, 1, h - 3); }
}
function shadow(c, x, y, w) { R(c, SH, x + 1, y, w - 2, 1); R(c, SH2, x + 2, y + 1, w - 4, 1); }
// the pixel font has no %, so text here draws its own
const PCT = '101001010100101';
function txt(c, s, x, y, col) {
  const parts = String(s).split('%');
  let cx = x;
  parts.forEach((part, i) => {
    drawText(c, part, cx, y, col); cx += part.length * 4;
    if (i < parts.length - 1) { c.fillStyle = col; for (let k = 0; k < 15; k++) if (PCT[k] === '1') c.fillRect(cx + (k % 3), y + ((k / 3) | 0), 1, 1); cx += 4; }
  });
}
function ctxt(c, s, cx, y, col) { txt(c, s, Math.round(cx - textWidth(String(s)) / 2), y, col); }
function disc(c, cx, cy, r, fn) {
  for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y++) for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy);
    if (d <= r) { const col = fn(dx, dy, d); if (col) R(c, col, x, y); }
  }
}
// an outlined ellipse with light from the upper left (beanbags, tyres, cable reels)
function blob(c, cx, cy, rx, ry, base, light, dark) {
  for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, d = Math.hypot(dx, dy);
    if (d > 1) continue;
    const edge = d > 1 - 1.3 / Math.min(rx, ry);
    R(c, edge ? INK : (-dx - dy > 0.55 ? light : dx + dy > 0.45 ? dark : base), x, y);
  }
}
// Retexture the plain back wall: every pixel still showing one of the given colours gets fn(x, y) (room coords), so
// windows, boards and signs drawn before stay as they are.
function retex(ctx, map, y0 = 6, y1 = 40) {
  const W = ctx.canvas.width, ox = ctx.__ox || 0;
  const img = ctx.getImageData(0, y0, W, y1 - y0), d = img.data;
  const keys = Object.entries(map).map(([h, fn]) => [rgb(h), fn]);
  for (let y = 0; y < y1 - y0; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    for (const [[r, g, b], fn] of keys) {
      if (d[i] !== r || d[i + 1] !== g || d[i + 2] !== b) continue;
      const col = fn(x - ox, y + y0);
      if (col) { const v = rgb(col); d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; }
      break;
    }
  }
  ctx.putImageData(img, 0, y0);
}
// A screen with content. kinds: list, form, bars, line, map, grid, photos, alert, topo, kpi
function screen(c, x, y, w, h, kind = 'list', seed = 1, bg = P.u0) {
  R(c, INK, x, y, w, h);
  const ix = x + 1, iy = y + 1, iw = w - 2, ih = h - 2;
  R(c, bg, ix, iy, iw, ih);
  const rnd = mulberry32(seed * 7919 + 13);
  if (kind === 'list' || kind === 'alert') {
    R(c, kind === 'alert' ? P.r2 : P.u2, ix, iy, iw, 1);
    for (let yy = iy + 2; yy < iy + ih; yy += 2) {
      const lw = 2 + ((rnd() * (iw - 3)) | 0), hot = rnd();
      R(c, hot < 0.12 ? P.r3 : hot < 0.3 ? P.y2 : hot < 0.5 ? P.t3 : P.u4, ix + 1, yy, Math.min(lw, iw - 1), 1);
    }
  } else if (kind === 'form') {
    R(c, P.s5, ix, iy, iw, ih); R(c, P.u2, ix, iy, iw, 1);
    for (let yy = iy + 2; yy < iy + ih - 1; yy += 2) { R(c, P.s3, ix + 1, yy, 3, 1); R(c, P.white, ix + 5, yy, iw - 6, 1); if (rnd() < 0.5) R(c, P.g3, ix + 5, yy, 1, 1); }
  } else if (kind === 'bars') {
    for (let k = 0; k < iw - 1; k += 2) { const bh = 1 + ((rnd() * (ih - 2)) | 0); R(c, rnd() < 0.15 ? P.y2 : P.t2, ix + 1 + k, iy + ih - bh, 1, bh); }
  } else if (kind === 'line') {
    let v = (ih / 2) | 0;
    for (let k = 0; k < iw; k++) { v = Math.max(1, Math.min(ih - 1, v + ((rnd() * 3) | 0) - 1)); R(c, P.g4, ix + k, iy + v, 1, 1); R(c, rgba(P.g3, 0.35), ix + k, iy + v + 1, 1, ih - v - 1); }
  } else if (kind === 'map') {
    for (let yy = 0; yy < ih; yy++) for (let xx = 0; xx < iw; xx++) if (((hash2(((xx + seed) >> 2), (yy >> 2)) % 3) === 0)) R(c, P.t0, ix + xx, iy + yy, 1, 1);
    for (let k = 0; k < 3; k++) R(c, rnd() < 0.4 ? P.r3 : P.y2, ix + 1 + ((rnd() * (iw - 2)) | 0), iy + 1 + ((rnd() * (ih - 2)) | 0), 1, 1);
    R(c, P.u3, ix, iy + (ih >> 1), iw, 1);
  } else if (kind === 'grid') {
    R(c, P.s5, ix, iy, iw, ih);
    for (let yy = iy + 1; yy < iy + ih; yy += 2) R(c, P.s4, ix, yy, iw, 1);
    for (let xx = ix + 3; xx < ix + iw; xx += 4) R(c, P.s3, xx, iy, 1, ih);
    R(c, P.g3, ix, iy, iw, 1); if (iw > 6) R(c, P.r2, ix + 4, iy + 2, 2, 1);
  } else if (kind === 'photos') {
    R(c, P.s1, ix, iy, iw, ih);
    for (let yy = iy + 1; yy < iy + ih - 2; yy += 4) for (let xx = ix + 1; xx < ix + iw - 2; xx += 4) {
      const cc = [P.g3, P.k1, P.y2, P.u3, P.r3, P.t3][(rnd() * 6) | 0];
      R(c, cc, xx, yy, 3, 3); R(c, P.white, xx, yy, 1, 1);
    }
  } else if (kind === 'topo') {
    for (let yy = 0; yy < ih; yy++) for (let xx = 0; xx < iw; xx++) { const v = Math.sin((xx + seed) * 0.5) + Math.cos(yy * 0.7 + xx * 0.2); if (Math.abs(v - 0.5) < 0.18) R(c, P.g3, ix + xx, iy + yy, 1, 1); }
    R(c, P.r3, ix + (iw >> 1), iy + (ih >> 1), 1, 1);
  } else if (kind === 'kpi') {
    R(c, P.g3, ix + 1, iy + 1, 3, 2); R(c, P.y2, ix + 5, iy + 1, 3, 2); R(c, P.r3, ix + 9 < ix + iw ? ix + 9 : ix + 1, iy + 1, 2, 2);
    for (let yy = iy + 4; yy < iy + ih; yy += 2) R(c, P.u4, ix + 1, yy, (rnd() * (iw - 2) | 0) + 1, 1);
  }
  R(c, 'rgba(255,255,255,0.16)', ix, iy, 1, ih); R(c, 'rgba(255,255,255,0.10)', ix + 1, iy, 1, 2);
}
function monitor(c, x, y, w, h, kind, seed, bg) {
  R(c, INK, x + (w >> 1) - 1, y + h, 3, 2); R(c, P.s1, x + (w >> 1), y + h, 1, 1);
  R(c, INK, x + (w >> 1) - 3, y + h + 1, 7, 2); R(c, P.s2, x + (w >> 1) - 2, y + h + 1, 5, 1);
  R(c, INK, x - 1, y - 1, w + 2, h + 2); R(c, P.s0, x, y, w, h);
  screen(c, x + 1, y + 1, w - 2, h - 2, kind, seed, bg);
}
// an office chair seen from behind (12 x 15 at x, y)
function chairBack(c, x, y, col, colL, colD) {
  R(c, INK, x + 5, y + 10, 2, 3); R(c, INK, x + 1, y + 13, 10, 1); R(c, INK, x + 1, y + 12, 1, 2); R(c, INK, x + 10, y + 12, 1, 2);
  R(c, INK, x, y + 7, 12, 4); R(c, colD, x + 1, y + 8, 10, 2);
  R(c, INK, x + 1, y, 10, 9); R(c, col, x + 2, y + 1, 8, 7); R(c, colL, x + 2, y + 1, 8, 1); R(c, colL, x + 2, y + 1, 1, 6); R(c, colD, x + 9, y + 2, 1, 6);
}
function papers(c, x, y, w, n, col = P.white) {
  for (let k = 0; k < n; k++) { R(c, INK, x - 1 + (k & 1), y - k * 1 - 1, w + 2, 3); R(c, col, x + (k & 1), y - k, w, 1); R(c, P.s4, x + (k & 1), y - k + 1, w, 1); }
}
function mug(c, x, y, col) { R(c, INK, x, y, 4, 4); R(c, col, x + 1, y + 1, 2, 2); R(c, mix(col, P.white, 0.4), x + 1, y + 1, 2, 1); R(c, INK, x + 4, y + 1, 1, 2); }
function sprig(c, x, y) { // a little potted plant, 7 wide, sitting on y
  R(c, INK, x + 1, y - 4, 5, 4); R(c, P.y0, x + 2, y - 3, 3, 2); R(c, P.w3, x + 2, y - 3, 3, 1);
  R(c, INK, x, y - 8, 7, 4); R(c, P.g2, x + 1, y - 7, 5, 3); R(c, P.g4, x + 2, y - 8, 2, 1); R(c, P.g3, x + 1, y - 7, 2, 1); R(c, P.g1, x + 4, y - 5, 2, 1);
}
// a pinned paper note / flyer on a wall
function flyer(c, x, y, w, h, col, line = P.s2) {
  R(c, SH, x + 1, y + h, w, 1); R(c, INK, x, y, w, h); R(c, col, x + 1, y + 1, w - 2, h - 2);
  for (let yy = y + 3; yy < y + h - 2; yy += 2) R(c, line, x + 2, yy, Math.max(1, w - 4 - ((yy * 3) % 3)), 1);
  R(c, P.r2, x + (w >> 1), y, 1, 1);
}
function clock(c, cx, cy, rim = INK, face = P.white) {
  disc(c, cx, cy, 5.6, (dx, dy, d) => (d > 4.7 ? rim : d > 3.9 ? P.s2 : (dx + dy < -2 ? face : mix(face, P.s4, 0.5))));
  R(c, INK, cx - 1, cy - 3, 1, 3); R(c, INK, cx, cy - 1, 2, 1); R(c, P.r2, cx - 1, cy - 1, 1, 1);
}
// bunting: a sagging string of triangular flags from x0 to x1
function bunting(c, x0, x1, y, sag, cols) {
  let k = 0;
  for (let x = x0; x <= x1; x++) {
    const t = (x - x0) / Math.max(1, x1 - x0), yy = Math.round(y + sag * Math.sin(Math.PI * t));
    R(c, P.s1, x, yy, 1, 1);
    if ((x - x0) % 7 === 1 && x + 5 <= x1) {
      const col = cols[k++ % cols.length];
      for (let r = 0; r < 4; r++) { R(c, INK, x + r, yy + 1 + r, 6 - 2 * r, 1); if (6 - 2 * r - 2 > 0) R(c, col, x + r + 1, yy + 1 + r, 6 - 2 * r - 2, 1); }
      R(c, INK, x + 2, yy + 5, 2, 1);
    }
  }
}
// a soft pool of light on the floor (glows from screens and lamps)
function pool(c, cx, cy, rx, ry, col, a) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
    if (d < 1) R(c, rgba(col, a * (d < 0.5 ? 1 : d < 0.8 ? 0.6 : 0.3)), x, y);
  }
}
// a wall sign board with lines of text
function signBoard(c, x, y, w, h, bg, edge, lines, tc, glint = true) {
  R(c, SH, x + 1, y + h, w, 1); R(c, SH2, x + 2, y + h + 1, w - 1, 1);
  R(c, INK, x, y, w, h); R(c, edge, x + 1, y + 1, w - 2, h - 2); R(c, bg, x + 2, y + 2, w - 4, h - 4);
  if (glint) R(c, mix(bg, P.white, 0.18), x + 2, y + 2, w - 4, 1);
  const n = lines.length, top = y + Math.round((h - (n * 6 - 1)) / 2);
  lines.forEach((s, i) => ctxt(c, s, x + w / 2, top + i * 6, Array.isArray(tc) ? tc[i] : tc));
}
// a framed picture: fn(c, ix, iy, iw, ih) draws the inside
function framed(c, x, y, w, h, frameCol, fn) {
  R(c, SH, x + 1, y + h, w, 1);
  R(c, INK, x, y, w, h); R(c, frameCol, x + 1, y + 1, w - 2, h - 2); R(c, mix(frameCol, P.white, 0.3), x + 1, y + 1, w - 2, 1);
  R(c, INK, x + 2, y + 2, w - 4, h - 4); fn(c, x + 3, y + 3, w - 6, h - 6);
}
const L0 = { x: -1000, y: 0 }; // the plaque logo goes off the canvas: each room hangs its own sign
// props are written under their texture names (int_xx_thing); interiors.js adds the int_ itself, so strip it here
const own = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k.replace(/^int_/, ''), v]));

// ================================================================ Wynmoor Community College: advising centre
// Bright and friendly: cream walls over green beadboard, birch floor, school bunting; a course planner board, two
// advising desks with visitor chairs, a sign-in kiosk, a majors rack, a study table and a "quad lounge" of beanbags.
const WY = {
  wall: mix(P.c4, P.y3, 0.32), wall2: mix(P.c4, P.y3, 0.5), wallD: mix(P.c3, P.y3, 0.3),
  wain: mix(P.g2, P.g1, 0.35), wainL: P.g2, wainD: P.g1, bead: mix(P.g1, P.g0, 0.3),
  pl: [mix(P.c3, P.w4, 0.3), mix(P.c3, P.w4, 0.4), mix(P.c3, P.w4, 0.2)], seam: mix(P.c1, P.w3, 0.45), hi: mix(P.c4, P.w4, 0.3), grain: mix(P.c2, P.w3, 0.5),
  top: mix(P.c4, P.w4, 0.35), topD: mix(P.c3, P.w3, 0.45),
};
function wyFloor(x, y) {
  const row = (y / 5) | 0, off = (row * 13) % 30, px = (x + off) % 30, pl = (((x + off) / 30) | 0) + row * 17, ly = y % 5;
  let c = WY.pl[hash2(pl, 3) % 3];
  if (ly === 4) c = WY.seam; else if (ly === 0) c = WY.hi;
  if (px === 0) c = WY.seam; else if (ly === 2 && ((x * 3 + pl * 7) % 19) === 0) c = WY.grain;
  return c;
}
// a beanbag: a squat sack slumped forward, a tall back, a dished seat and a couple of creases
function bean(c, base, light, dark) {
  R(c, SH, 2, 16, 20, 2); R(c, SH2, 4, 18, 16, 1);
  blob(c, 12, 11.5, 11, 6, base, light, dark);          // the slumped body
  blob(c, 12, 6.5, 8, 6, base, light, dark);            // the raised back
  R(c, mix(base, dark, 0.5), 7, 10, 11, 2); R(c, dark, 8, 12, 9, 1); // the dished seat
  R(c, light, 9, 9, 6, 1);
  R(c, light, 6, 2, 4, 1); R(c, light, 5, 3, 2, 2);
  R(c, mix(dark, INK, 0.35), 3, 13, 2, 1); R(c, mix(dark, INK, 0.35), 19, 12, 2, 1); R(c, dark, 15, 4, 1, 3);
}
const WY_PROPS = {
  // an adviser's desk: birch top, green modesty panel with the college crest, a monitor with a degree audit
  int_wy_desk: [50, 32, (c) => {
    shadow(c, 0, 30, 50);
    R(c, INK, 0, 12, 50, 8); R(c, WY.top, 1, 13, 48, 5); R(c, P.white, 1, 13, 48, 1); R(c, WY.topD, 1, 18, 48, 1);
    box(c, 0, 19, 50, 11, P.g1, P.g2, P.g0);
    R(c, P.y1, 1, 26, 48, 1); R(c, P.y2, 1, 25, 48, 1);
    // the college crest: an owl's face in gold
    disc(c, 25, 22.5, 3.6, (dx, dy, d) => (d > 2.8 ? INK : P.y2)); R(c, INK, 23, 22, 1, 1); R(c, INK, 26, 22, 1, 1); R(c, P.y0, 24, 23, 2, 1); R(c, INK, 22, 19, 1, 1); R(c, INK, 27, 19, 1, 1);
    R(c, INK, 2, 29, 3, 2); R(c, INK, 45, 29, 3, 2);
    monitor(c, 30, 1, 15, 10, 'form', 3);
    R(c, INK, 28, 15, 13, 3); R(c, P.s4, 29, 15, 11, 1); R(c, P.s3, 29, 16, 11, 1);
    R(c, INK, 43, 15, 3, 3); R(c, P.s5, 44, 15, 1, 1);
    // a fanned stack of student folders with coloured tabs
    for (let k = 0; k < 3; k++) { const fx = 3 + k * 2, fy = 9 + k; R(c, INK, fx, fy, 12, 5); R(c, [P.y2, P.u3, P.k1][k], fx + 1, fy + 1, 10, 3); R(c, mix([P.y2, P.u3, P.k1][k], P.white, 0.4), fx + 1, fy + 1, 10, 1); R(c, INK, fx + 7, fy - 1, 4, 1); R(c, [P.y1, P.u2, P.k0][k], fx + 7, fy, 4, 1); }
    R(c, P.white, 8, 13, 5, 1);
    R(c, INK, 19, 9, 4, 6); R(c, P.u2, 20, 10, 2, 4); R(c, P.y2, 20, 8, 1, 2); R(c, P.r2, 21, 7, 1, 3);
    sprig(c, 22, 16);
    R(c, INK, 8, 15, 14, 4); R(c, P.g1, 9, 16, 12, 2); R(c, P.y2, 10, 16, 7, 1);
  }],
  // a visitor's chair, seen from behind (the student's side)
  int_wy_chair: [12, 16, (c) => { shadow(c, 0, 14, 12); chairBack(c, 0, 0, P.g2, P.g3, P.g1); R(c, P.s3, 1, 13, 2, 1); R(c, P.s3, 9, 13, 2, 1); }],
  // sign-in kiosk: a tablet on a pedestal with a queue number
  int_wy_kiosk: [16, 32, (c) => {
    shadow(c, 1, 30, 14);
    R(c, INK, 2, 27, 12, 3); R(c, P.s2, 3, 28, 10, 1);
    R(c, INK, 6, 12, 4, 16); R(c, P.s4, 7, 12, 1, 15); R(c, P.s2, 8, 12, 1, 15);
    R(c, INK, 1, 1, 14, 12); R(c, P.s1, 2, 2, 12, 10);
    R(c, P.g2, 3, 3, 10, 8); R(c, P.g3, 3, 3, 10, 2); ctxt(c, '24', 8, 5, P.white);
    R(c, P.white, 4, 10, 8, 1);
    R(c, INK, 0, 0, 16, 2); R(c, P.y2, 1, 0, 14, 1);
  }],
  // a wire rack of programme brochures
  int_wy_rack: [28, 36, (c) => {
    shadow(c, 0, 34, 28);
    R(c, INK, 1, 0, 26, 7); R(c, P.g1, 2, 1, 24, 5); ctxt(c, 'MAJORS', 14, 1, P.y2);
    for (const px of [1, 25]) { R(c, INK, px, 6, 2, 27); R(c, P.s3, px, 6, 1, 26); }
    const cols = [[P.u2, P.u3], [P.y1, P.y2], [P.r2, P.r3], [P.t1, P.t2], [P.p1, P.k1], [P.g2, P.g3], [P.y0, P.y1], [P.u1, P.u2], [P.k0, P.k1]];
    for (let row = 0; row < 3; row++) for (let k = 0; k < 3; k++) {
      const [a, b] = cols[row * 3 + k], x = 4 + k * 7, y = 9 + row * 8;
      R(c, INK, x - 1, y - 1, 7, 7); R(c, a, x, y, 5, 6); R(c, b, x, y, 5, 2); R(c, P.white, x + 1, y + 3, 3, 1); R(c, P.white, x + 1, y + 4, 2, 1);
      R(c, P.s2, 3, y + 6, 22, 1);
    }
    R(c, INK, 0, 32, 4, 2); R(c, INK, 24, 32, 4, 2);
  }],
  // a long study table with a laptop, textbooks, a backpack and coffee
  int_wy_study: [56, 26, (c) => {
    shadow(c, 0, 24, 56);
    for (const px of [3, 50]) { R(c, INK, px, 13, 3, 11); R(c, P.s3, px + 1, 13, 1, 10); }
    R(c, INK, 0, 9, 56, 6); R(c, WY.top, 1, 10, 54, 3); R(c, P.white, 1, 10, 54, 1); R(c, WY.topD, 1, 13, 54, 1);
    R(c, INK, 16, 1, 14, 9); R(c, P.s1, 17, 2, 12, 7); screen(c, 17, 2, 12, 7, 'list', 5, P.u1);
    R(c, INK, 14, 9, 18, 2); R(c, P.s4, 15, 9, 16, 1);
    for (let k = 0; k < 3; k++) { const col = [P.r1, P.u1, P.y1][k]; R(c, INK, 3, 8 - k * 2, 10, 3); R(c, col, 4, 8 - k * 2, 8, 1); R(c, P.c4, 11, 8 - k * 2, 1, 2); }
    R(c, INK, 40, 1, 12, 10); R(c, P.p1, 41, 2, 10, 8); R(c, mix(P.p1, P.white, 0.25), 41, 2, 10, 1); R(c, P.p0, 41, 7, 10, 3); R(c, INK, 43, 5, 6, 1); R(c, P.y2, 45, 6, 1, 1);
    R(c, INK, 34, 6, 4, 5); R(c, P.white, 35, 7, 2, 3); R(c, P.w2, 35, 7, 2, 1); R(c, P.g1, 35, 9, 2, 1);
    R(c, INK, 23, 11, 8, 2); R(c, P.y3, 24, 11, 6, 1); R(c, P.y2, 31, 11, 2, 1);
  }],
  int_wy_beanbag_g: [24, 19, (c) => bean(c, P.g2, P.g3, P.g1)],
  int_wy_beanbag_y: [24, 19, (c) => bean(c, P.y1, P.y2, P.y0)],
  int_wy_beanbag_p: [24, 19, (c) => bean(c, P.p1, P.k1, P.p0)],
  // two milk crates under a board: books, a plant
  int_wy_crate: [22, 16, (c) => {
    shadow(c, 0, 14, 22);
    for (const px of [1, 12]) { box(c, px, 5, 9, 9, P.u2, P.u3, P.u1); for (let k = 0; k < 3; k++) R(c, P.u0, px + 2 + k * 2, 7, 1, 5); }
    R(c, INK, 0, 3, 22, 3); R(c, P.w3, 1, 4, 20, 1);
    R(c, INK, 3, 0, 8, 4); R(c, P.r2, 4, 1, 6, 1); R(c, P.t2, 4, 2, 6, 1);
    sprig(c, 14, 4);
  }],
  // the college mascot standee: an owl in green and gold
  int_wy_owl: [18, 34, (c) => {
    shadow(c, 1, 32, 16);
    R(c, INK, 3, 29, 12, 3); R(c, P.w2, 4, 30, 10, 1);
    R(c, INK, 8, 24, 2, 6);
    blob(c, 9, 15, 8, 10, P.g2, P.g3, P.g1);
    blob(c, 9, 17, 5, 6, P.y2, P.y3, P.y1);
    for (const ex of [5, 13]) disc(c, ex, 8, 2.6, (dx, dy, d) => (d > 1.8 ? INK : P.white));
    R(c, INK, 5, 8, 1, 1); R(c, INK, 13, 8, 1, 1);
    R(c, P.y0, 8, 10, 2, 2);
    R(c, INK, 2, 2, 3, 3); R(c, INK, 13, 2, 3, 3); R(c, P.g1, 3, 3, 1, 1); R(c, P.g1, 14, 3, 1, 1);
    for (let k = 0; k < 3; k++) R(c, P.y1, 7 + k, 18 + k * 2, 1, 1);
  }],
  // an easel with the transfer fair poster
  int_wy_easel: [24, 36, (c) => {
    shadow(c, 1, 34, 22);
    R(c, INK, 3, 20, 2, 14); R(c, INK, 19, 20, 2, 14); R(c, INK, 11, 2, 2, 32);
    R(c, P.w2, 4, 21, 1, 12); R(c, P.w2, 19, 21, 1, 12);
    box(c, 1, 2, 22, 22, P.white, null, P.s4);
    R(c, P.u1, 2, 3, 20, 7); ctxt(c, 'FAIR', 12, 4, P.y2);
    ctxt(c, 'OCT 9', 12, 12, P.u1);
    for (let k = 0; k < 4; k++) R(c, [P.r2, P.g2, P.u2, P.y1][k], 4 + k * 4, 19, 3, 3);
    R(c, INK, 0, 24, 24, 2); R(c, P.w3, 1, 24, 22, 1);
  }],
  // a low shelf under the course board: binders, catalogues, a pennant trophy and a stack of free planners
  int_wy_lowshelf: [44, 24, (c) => {
    shadow(c, 0, 22, 44);
    box(c, 0, 6, 44, 16, WY.top, P.white, WY.topD);
    R(c, INK, 0, 13, 44, 1); R(c, WY.topD, 1, 14, 42, 1);
    const sp = [P.g2, P.g1, P.y1, P.u2, P.r2, P.t1, P.y2, P.g2, P.p1, P.u1];
    for (let k = 0; k < 10; k++) { const bx = 2 + k * 4, col = sp[k]; R(c, INK, bx, 7, 4, 6); R(c, col, bx + 1, 8, 2, 5); R(c, mix(col, P.white, 0.4), bx + 1, 8, 2, 1); R(c, P.white, bx + 1, 10, 2, 1); }
    for (let k = 0; k < 6; k++) { const bx = 2 + k * 7; R(c, INK, bx, 15, 6, 6); R(c, [P.c4, P.y3, P.c4, P.u4, P.c4, P.k1][k], bx + 1, 16, 4, 4); R(c, P.s3, bx + 1, 18, 4, 1); }
    // on top: a trophy cup, a stack of planners, a small plant
    R(c, INK, 6, 0, 6, 5); R(c, P.y2, 7, 1, 4, 2); R(c, P.y1, 8, 3, 2, 1); R(c, INK, 5, 5, 8, 2); R(c, P.w2, 6, 5, 6, 1);
    papers(c, 20, 5, 10, 3, P.y3);
    sprig(c, 34, 6);
  }],
  // tea and coffee for students waiting: a cart with an urn, cups and a sign
  int_wy_tea: [26, 30, (c) => {
    shadow(c, 0, 28, 26);
    R(c, INK, 2, 24, 3, 4); R(c, INK, 21, 24, 3, 4);
    box(c, 0, 12, 26, 13, P.g1, P.g2, P.g0); R(c, P.y1, 1, 19, 24, 1);
    R(c, INK, 0, 10, 26, 3); R(c, WY.top, 1, 11, 24, 1);
    // urn with a tap, cups, a jar of stirrers
    R(c, INK, 3, 0, 9, 11); R(c, P.s4, 4, 1, 7, 9); R(c, P.white, 4, 1, 2, 8); R(c, P.s2, 10, 2, 1, 8); R(c, INK, 6, 9, 3, 2); R(c, P.r2, 7, 8, 1, 1);
    for (let k = 0; k < 3; k++) { R(c, INK, 14 + k * 3, 6 - (k & 1), 3, 5); R(c, P.white, 15 + k * 3, 7 - (k & 1), 1, 3); }
    R(c, INK, 22, 5, 3, 6); R(c, P.u4, 23, 6, 1, 4); R(c, P.w3, 23, 3, 1, 3);
    ctxt(c, 'TEA', 13, 14, P.y2);
  }],
  // an arc floor lamp
  int_wy_lamp: [16, 40, (c) => {
    shadow(c, 0, 38, 10);
    R(c, INK, 1, 36, 8, 2); R(c, P.s2, 2, 36, 6, 1);
    R(c, INK, 4, 8, 2, 29); R(c, P.s3, 4, 8, 1, 28);
    for (let k = 0; k < 8; k++) R(c, INK, 5 + k, 7 - Math.round(Math.sin(k / 8 * Math.PI) * 4) + 2, 1, 2);
    R(c, INK, 9, 7, 7, 5); R(c, P.y3, 10, 8, 5, 3); R(c, P.y2, 10, 10, 5, 1);
  }],
};
function wyDecor(ctx, K, info) {
  retex(ctx, {
    [WY.wall]: (x, y) => ((hash2(x, y) % 41) === 0 ? WY.wall2 : (y === 13 || y === 14) ? WY.wall2 : null),
    [WY.wain]: (x) => ((x + 2016) % 4 === 0 ? WY.bead : (x + 2016) % 4 === 1 ? WY.wainL : null),
  });
  const c = ctx;
  bunting(c, 0, 190, 7, 3, [P.g2, P.y2, P.white]);
  bunting(c, -82, -2, 7, 2, [P.y2, P.g2]);
  signBoard(c, 104, 12, 48, 18, P.g1, P.y1, ['ADVISING', '& TRANSFER'], [P.y2, P.white]);
  // a campus photo: brick hall over the quad lawn
  framed(c, 30, 12, 16, 14, P.w3, (c2, x, y, w, h) => {
    R(c2, P.u3, x, y, w, h); R(c2, P.u4, x, y, w, 2); R(c2, P.g3, x, y + h - 3, w, 3); R(c2, P.g4, x, y + h - 3, w, 1);
    R(c2, P.r1, x + 2, y + 2, 6, h - 5); R(c2, P.r2, x + 2, y + 2, 6, 1); R(c2, P.u4, x + 3, y + 4, 1, 1); R(c2, P.u4, x + 5, y + 4, 1, 1); R(c2, P.u4, x + 3, y + 6, 1, 1); R(c2, P.u4, x + 5, y + 6, 1, 1);
    R(c2, P.g1, x + 8, y + 3, 2, h - 6); R(c2, P.g2, x + 7, y + 2, 4, 3);
  });
  clock(c, 184, 15);
  R(c, INK, 178, 23, 13, 7); R(c, P.white, 179, 24, 11, 5); txt(c, '8-6', 179, 24, P.g1);
  flyer(c, -52, 12, 10, 12, P.y3); flyer(c, -50, 25, 8, 6, P.k1);
  flyer(c, -15, 12, 11, 13, P.u4, P.u1);
  const pen = (x, y, col, tcol) => { R(c, INK, x, y, 1, 9); for (let k = 0; k < 8; k++) { R(c, INK, x + 1, y + Math.floor(k / 2), 14 - k * 2, 1); R(c, col, x + 1, y + Math.floor(k / 2) + 1, Math.max(0, 13 - k * 2), 1); } R(c, tcol, x + 3, y + 2, 4, 1); };
  pen(194, 11, P.r2, P.white); pen(196, 22, P.u2, P.y2); pen(235, 12, P.p1, P.white); pen(234, 24, P.t1, P.white);
  // the quad lounge: a lawn-striped rug in the left wing
  const qx = -80, qy = 70, qw = 74, qh = 58;
  R(c, SH, qx + 2, qy + qh, qw - 2, 2);
  for (let y = qy; y < qy + qh; y++) for (let x = qx; x < qx + qw; x++) {
    const ex = Math.min(x - qx, qx + qw - 1 - x), ey = Math.min(y - qy, qy + qh - 1 - y);
    if (ex + ey < 3) continue;
    let col = (((x - qx) / 6) | 0) & 1 ? P.g3 : mix(P.g3, P.g2, 0.45);
    if (ex === 0 || ey === 0 || ex + ey === 3) col = INK; else if (ex === 1 || ey === 1 || ex + ey === 4) col = P.g1; else if (ex === 2 || ey === 2) col = P.y2;
    if (col !== INK && ex > 3 && ey > 3 && hash2(x, y) % 61 === 0) col = P.white;
    R(c, col, x, y);
  }
  // a soft rug under each adviser's desk and its visitor chairs
  for (const rx of [14, 118]) {
    R(c, SH, rx + 1, 120, 60, 1);
    for (let y = 70; y < 120; y++) for (let x = rx; x < rx + 60; x++) {
      const e = Math.min(x - rx, rx + 59 - x, y - 70, 119 - y);
      let col = e === 0 ? INK : e === 1 ? P.y1 : e === 2 ? mix(P.g2, P.g1, 0.5) : (((x + y) & 3) === 0 ? mix(P.c3, P.g3, 0.5) : mix(P.c3, P.g3, 0.38));
      R(c, col, x, y);
    }
  }
  // a runner from the door
  for (let y = 116; y < 144; y++) for (let x = 86; x < 106; x++) { if (x === 86 || x === 105) R(c, P.g1, x, y); else if (((y - 116) >> 2) & 1) R(c, rgba(P.g2, 0.25), x, y); }
}

// ================================================================ Brookhollow Unified: district office
// A school district's office: painted cinder block over maroon glazed tile, a speckled VCT floor with the district's
// maroon-and-gold stripe, blue lockers, a lit trophy case, the grading table buried in essays, a rubric on the board.
const BH = {
  block: mix(P.c4, P.c3, 0.55), blockL: mix(P.c4, P.white, 0.45), blockD: mix(P.c3, P.c2, 0.35), mortar: mix(P.c2, P.s3, 0.4),
  tile: mix(P.r1, P.r2, 0.3), tileL: mix(P.r2, P.r3, 0.35), grout: mix(P.r0, P.c1, 0.4), gold: mix(P.y2, P.y1, 0.3),
  vct: mix(P.c4, P.s4, 0.35), vct2: mix(P.c4, P.s4, 0.12), vctJ: mix(P.c3, P.s3, 0.5), fleck: mix(P.c2, P.s3, 0.45),
  mar: mix(P.r1, P.r2, 0.35), marJ: mix(P.r0, P.r1, 0.3), gld: mix(P.y2, P.c4, 0.25), gldJ: mix(P.y1, P.c2, 0.4),
};
function bhFloor(x, y) {
  const tx = x >> 3, ty = y >> 3, lx = x & 7, ly = y & 7;
  const stripe = ty === 15 ? 1 : ty === 16 ? 2 : 0;
  let c = stripe === 1 ? BH.mar : stripe === 2 ? BH.gld : ((tx + ty) & 1 ? BH.vct : BH.vct2);
  if (lx === 7 || ly === 7) return stripe === 1 ? BH.marJ : stripe === 2 ? BH.gldJ : BH.vctJ;
  if (!stripe && hash2(x, y) % 11 === 0) c = BH.fleck;
  return c;
}
function cup(c, x, base, col, colL, tall = 0) {
  R(c, INK, x, base - 9 - tall, 7, 5); R(c, col, x + 1, base - 8 - tall, 5, 3); R(c, colL, x + 1, base - 8 - tall, 2, 1);
  R(c, INK, x - 1, base - 8 - tall, 1, 2); R(c, INK, x + 7, base - 8 - tall, 1, 2);
  R(c, INK, x + 2, base - 4 - tall, 3, 2 + tall); R(c, col, x + 3, base - 4 - tall, 1, 2 + tall);
  R(c, INK, x + 1, base - 2, 5, 2); R(c, P.w1, x + 2, base - 2, 3, 1);
}
const BH_PROPS = {
  // a bank of hallway lockers, one standing open
  int_bh_lockers: [42, 48, (c) => {
    shadow(c, 0, 46, 42);
    R(c, INK, 0, 0, 42, 46);
    R(c, P.u1, 1, 1, 40, 2); R(c, P.u3, 1, 1, 40, 1);
    for (let k = 0; k < 5; k++) {
      const x = 1 + k * 8;
      if (k === 3) {
        R(c, P.u0, x, 3, 7, 38); R(c, P.s1, x, 9, 7, 1);
        R(c, P.y2, x + 1, 5, 2, 3); R(c, P.k1, x + 4, 6, 2, 2);          // stickers on the back wall
        R(c, INK, x + 3, 10, 1, 1); R(c, P.r2, x + 1, 11, 5, 11); R(c, P.r3, x + 1, 11, 2, 1); R(c, P.r1, x + 4, 12, 2, 10); // a hoodie on the hook
        R(c, P.y1, x + 1, 33, 6, 2); R(c, P.g2, x + 1, 35, 6, 2); R(c, P.u2, x + 1, 37, 6, 3); R(c, P.white, x + 5, 33, 1, 7); // books
      } else {
        R(c, P.u2, x, 3, 7, 38); R(c, P.u3, x, 3, 1, 38); R(c, P.u1, x + 6, 3, 1, 38);
        for (let v = 0; v < 3; v++) { R(c, P.u0, x + 2, 5 + v * 2, 3, 1); R(c, P.u0, x + 2, 35 + v * 2, 3, 1); }
        R(c, P.s5, x + 2, 12, 3, 2); R(c, P.s2, x + 3, 12, 1, 1);
        R(c, INK, x + 4, 19, 2, 7); R(c, P.s4, x + 4, 20, 1, 5);
        if (k === 1) { R(c, INK, x + 4, 26, 2, 3); R(c, P.s3, x + 4, 27, 1, 1); }
        if (k === 4) { R(c, P.y3, x + 1, 15, 4, 4); R(c, P.y2, x + 1, 18, 4, 1); }
      }
      if (k < 4) R(c, INK, x + 7, 3, 1, 38);
    }
    R(c, P.s1, 1, 41, 40, 4); R(c, P.s2, 1, 41, 40, 1);
  }],
  // the trophy case: lit glass shelves of cups, plaques, a ball and a state banner
  int_bh_trophy: [38, 48, (c) => {
    shadow(c, 0, 46, 38);
    box(c, 0, 0, 38, 46, P.w2, P.w3, P.w1);
    R(c, INK, 2, 2, 34, 33); R(c, mix(P.u4, P.c4, 0.55), 3, 3, 32, 31); R(c, P.y3, 3, 3, 32, 1); R(c, mix(P.y3, P.c4, 0.5), 3, 4, 32, 1);
    // banner on the back of the top shelf
    R(c, P.r1, 5, 5, 28, 7); R(c, P.r2, 5, 5, 28, 1); ctxt(c, 'STATE', 19, 6, P.y2); for (let k = 0; k < 4; k++) R(c, P.r1, 7 + k * 7, 12, 3, 1);
    for (const sy of [13, 24, 34]) { R(c, P.s5, 3, sy, 32, 1); R(c, P.s3, 3, sy + 1, 32, 1); }
    cup(c, 5, 24, P.y2, P.y3, 2); cup(c, 15, 24, P.y1, P.y3); cup(c, 26, 24, P.s4, P.white, 1);
    // plaque and a football on the bottom shelf
    R(c, INK, 5, 26, 9, 8); R(c, P.w1, 6, 27, 7, 6); R(c, P.y2, 7, 28, 5, 3); R(c, P.y1, 7, 31, 5, 1);
    disc(c, 22, 30.5, 3.4, (dx, dy, d) => (d > 2.6 ? INK : dx + dy < -1 ? P.w3 : P.w2)); R(c, P.white, 21, 30, 3, 1);
    R(c, INK, 28, 28, 6, 6); R(c, P.y2, 29, 29, 4, 4); R(c, P.y3, 29, 29, 4, 1);
    // glass glare and the cabinet base
    for (let k = 0; k < 5; k++) R(c, 'rgba(255,255,255,0.35)', 8 + k, 30 - k * 5, 1, 4);
    R(c, P.w1, 18, 3, 1, 31);
    R(c, INK, 1, 35, 36, 1); R(c, P.w2, 2, 37, 16, 7); R(c, P.w2, 20, 37, 16, 7); R(c, P.w1, 18, 36, 2, 9); R(c, P.y1, 15, 40, 2, 1); R(c, P.y1, 21, 40, 2, 1);
  }],
  // the grading table: stacks of essays, a rubric, a red pen, the gradebook, an apple
  int_bh_grade: [68, 32, (c) => {
    shadow(c, 0, 30, 68);
    R(c, INK, 0, 14, 68, 7); R(c, P.c3, 1, 15, 66, 4); R(c, P.c4, 1, 15, 66, 1); R(c, P.c2, 1, 19, 66, 1);
    box(c, 2, 20, 64, 10, P.s3, P.s4, P.s2);
    for (const dx of [6, 50]) { R(c, P.s2, dx, 22, 12, 1); R(c, P.s1, dx + 4, 24, 4, 1); R(c, P.s2, dx, 26, 12, 1); }
    ctxt(c, 'BUSD', 34, 23, P.r1);
    // essay stacks, tallest at the back
    papers(c, 3, 15, 10, 9); papers(c, 15, 15, 9, 6, P.c4); papers(c, 51, 16, 9, 5);
    R(c, P.r2, 5, 6, 5, 1); R(c, P.r2, 7, 7, 1, 1); R(c, P.r2, 17, 9, 3, 1);
    // rubric sheet with a grid and tick marks
    R(c, INK, 26, 12, 11, 7); R(c, P.white, 27, 13, 9, 5); for (let k = 0; k < 3; k++) R(c, P.s3, 27 + k * 3, 13, 1, 5); R(c, P.s3, 27, 15, 9, 1); R(c, P.r2, 28, 14, 1, 1); R(c, P.r2, 31, 16, 1, 1); R(c, P.r2, 34, 14, 1, 1);
    R(c, INK, 25, 18, 9, 2); R(c, P.r2, 26, 18, 6, 1); R(c, P.white, 32, 18, 1, 1);
    // the gradebook laptop
    R(c, INK, 38, 3, 12, 10); screen(c, 39, 4, 10, 8, 'grid', 4); R(c, INK, 36, 12, 16, 3); R(c, P.s4, 37, 13, 14, 1);
    // an apple and a mug of pens
    disc(c, 63.5, 12.5, 2.6, (dx, dy, d) => (d > 1.9 ? INK : dx + dy < -1 ? P.r3 : P.r2)); R(c, P.w1, 63, 9, 1, 2); R(c, P.g3, 64, 9, 2, 1);
    R(c, INK, 59, 8, 3, 6); R(c, P.y2, 60, 9, 1, 4); R(c, P.r2, 60, 6, 1, 2); R(c, P.u2, 61, 5, 1, 3);
    R(c, P.y2, 13, 18, 3, 2); R(c, P.k1, 45, 16, 3, 2);
  }],
  // a bankers box of essays waiting to be graded
  int_bh_box: [20, 18, (c) => {
    shadow(c, 0, 16, 20);
    box(c, 1, 5, 18, 11, P.c2, P.c3, P.c1);
    R(c, INK, 0, 3, 20, 3); R(c, P.c3, 1, 4, 18, 1);
    R(c, P.white, 2, 1, 7, 3); R(c, P.s4, 3, 2, 5, 1); R(c, P.y3, 10, 0, 6, 4); R(c, P.y2, 11, 1, 4, 1);
    R(c, INK, 4, 7, 13, 7); R(c, P.white, 5, 8, 11, 5); txt(c, 'ELA', 5, 8, P.r1);
    R(c, P.c1, 2, 10, 2, 2); R(c, P.c1, 16, 10, 2, 2);
  }],
  // staff mail cubbies with notes sticking out
  int_bh_cubbies: [40, 38, (c) => {
    shadow(c, 0, 36, 40);
    box(c, 0, 0, 40, 36, P.w3, P.w4, P.w2);
    const rnd = mulberry32(31);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) {
      const x = 2 + k * 7, y = 2 + r * 8;
      R(c, P.w1, x, y, 6, 6); R(c, P.w0, x, y, 6, 1);
      if (rnd() < 0.7) { const col = [P.white, P.c4, P.y3, P.u4, P.k1][(rnd() * 5) | 0]; R(c, col, x + 1, y + 2, 4, 4); R(c, P.s4, x + 1, y + 5, 4, 1); }
      R(c, P.white, x + 1, y + 6, 4, 1);
    }
  }],
  // a drinking fountain on the wall
  int_bh_fountain: [16, 26, (c) => {
    shadow(c, 1, 24, 14);
    R(c, INK, 1, 6, 14, 8); R(c, P.s4, 2, 7, 12, 6); R(c, P.white, 2, 7, 12, 1); R(c, P.s2, 2, 12, 12, 1); R(c, P.s3, 4, 9, 8, 2);
    R(c, INK, 7, 4, 3, 3); R(c, P.s5, 8, 5, 1, 1); R(c, P.u3, 9, 4, 2, 1);
    R(c, INK, 13, 9, 3, 2); R(c, P.s5, 14, 9, 1, 1);
    R(c, INK, 5, 14, 6, 10); R(c, P.s3, 6, 14, 4, 9); R(c, P.s4, 6, 14, 1, 9);
  }],
  // a laptop charging cart
  int_bh_cart: [28, 32, (c) => {
    shadow(c, 0, 30, 28);
    box(c, 1, 2, 26, 24, P.s2, P.s3, P.s1);
    R(c, INK, 0, 1, 28, 3); R(c, P.s4, 1, 1, 26, 1);
    for (let k = 0; k < 8; k++) { const x = 3 + k * 3; R(c, P.s0, x, 6, 2, 13); R(c, [P.u3, P.s4, P.t3, P.s4, P.k1, P.s4, P.u3, P.s4][k], x, 6, 2, 1); R(c, k % 3 ? P.g4 : P.y2, x, 20, 1, 1); }
    R(c, P.s1, 3, 22, 22, 2); R(c, P.s4, 11, 23, 6, 1);
    for (const wx of [3, 22]) { R(c, INK, wx, 26, 3, 4); R(c, P.s1, wx + 1, 27, 1, 2); }
  }],
  // a slatted hallway bench
  int_bh_bench: [36, 16, (c) => {
    shadow(c, 0, 14, 36);
    for (const lx of [3, 30]) { R(c, INK, lx, 7, 3, 7); R(c, P.s3, lx + 1, 7, 1, 6); }
    R(c, INK, 0, 2, 36, 6); R(c, P.w3, 1, 3, 34, 1); R(c, P.w2, 1, 4, 34, 1); R(c, P.w3, 1, 5, 34, 1); R(c, P.w1, 1, 6, 34, 1);
    R(c, P.r2, 6, 0, 8, 3); R(c, INK, 6, 0, 8, 1); R(c, P.r1, 7, 2, 6, 1); // a backpack left behind
  }],
};
function bhDecor(ctx, K, info) {
  retex(ctx, {
    [BH.block]: (x, y) => {
      const row = ((y - 6) / 8) | 0, ly = (y - 6) % 8, lx = (x + 2016 + (row & 1) * 8) % 16;
      if (ly === 7 || lx === 15) return BH.mortar;
      if (ly === 0) return BH.blockL;
      if (lx === 0) return BH.blockL;
      if (ly === 6) return BH.blockD;
      return hash2(x, y) % 23 === 0 ? BH.blockD : null;
    },
    [BH.tile]: (x, y) => {
      const lx = (x + 2016) % 4, ly = (y - 31) % 4;
      if (lx === 3 || ly === 3) return BH.grout;
      if (lx === 0 && ly === 0) return BH.tileL;
      return null;
    },
  });
  const c = ctx;
  // school bell, district office sign, PA speaker
  disc(c, 31, 12, 3.6, (dx, dy, d) => (d > 2.8 ? INK : dx + dy < -1 ? P.r3 : P.r2)); R(c, INK, 30, 15, 3, 2); R(c, P.s3, 31, 15, 1, 1);
  signBoard(c, 25, 17, 40, 15, P.r1, P.y1, ['DISTRICT', 'OFFICE'], P.y2);
  clock(c, 158, 15);
  R(c, INK, 154, 23, 9, 7); R(c, P.s4, 155, 24, 7, 5); for (let k = 0; k < 3; k++) R(c, P.s2, 156, 25 + k * 2 - 1, 5, 1);
  // the right wing: student art taped up, a bears pennant
  const art = (x, y, sky, fn) => { R(c, SH, x + 1, y + 11, 10, 1); R(c, INK, x, y, 10, 11); R(c, P.white, x + 1, y + 1, 8, 9); fn(x + 1, y + 1); R(c, 'rgba(251,247,239,0.7)', x + 3, y - 1, 4, 2); };
  art(232, 11, 0, (x, y) => { disc(c, x + 6, y + 2, 1.8, () => P.y2); R(c, P.r2, x + 1, y + 4, 4, 4); R(c, P.r3, x + 1, y + 3, 4, 1); R(c, P.g3, x, y + 8, 8, 1); });
  art(266, 13, 0, (x, y) => { R(c, P.u3, x, y, 8, 3); R(c, P.g3, x, y + 6, 8, 3); R(c, P.k0, x + 3, y + 3, 2, 3); R(c, P.y2, x + 3, y + 2, 2, 1); });
  art(232, 25, 0, (x, y) => { for (let k = 0; k < 4; k++) R(c, [P.r2, P.y2, P.g3, P.u2][k], x + k * 2, y + 1 + (k & 1), 2, 6); });
  R(c, INK, 196, 8, 1, 2);
  // front stripe on the floor reads as the school hallway; scuffs by the lockers
  for (let k = 0; k < 9; k++) R(c, rgba(P.s1, 0.18), -78 + ((k * 37) % 76), 64 + ((k * 13) % 20), 3 + (k % 3), 1);
}
// ================================================================ Kestrel Ridge Power: utility field operations
// Industrial: corrugated steel walls over diamond plate with a hazard-striped rail, a sealed concrete floor with
// painted walkways, the grid map, the crew board, a dispatch console with radio, a plan table and the crews' gear.
const KR = {
  steel: mix(P.s3, P.u3, 0.14), ribL: mix(P.s4, P.u4, 0.2), ribD: mix(P.s2, P.u2, 0.15), seam: mix(P.s1, P.u1, 0.2),
  plate: mix(P.s2, P.s3, 0.45), plateL: P.s4, plateD: P.s1, rail: mix(P.y2, P.y1, 0.15),
  conc: [mix(P.s3, P.c3, 0.3), mix(P.s3, P.c3, 0.18), mix(P.s3, P.c2, 0.35)], joint: mix(P.s2, P.c1, 0.3), stain: mix(P.s2, P.c2, 0.4),
  paint: P.y2, paintD: P.y1,
};
function krFloor(x, y, x0) {
  let c = KR.conc[hash2(x >> 2, y >> 2) % 3];
  if (hash2(x, y) % 17 === 0) c = KR.stain;
  if ((x - 2016 + 96) % 48 === 0 || (y % 40) === 0) c = KR.joint;
  // painted walkway lines up from the door and along the console row
  if ((x0 === 80 || x0 === 81 || x0 === 112 || x0 === 113) && y > 108) c = (y % 6 < 4) ? KR.paint : KR.paintD;
  if ((y === 108 || y === 109) && x0 >= 80 && x0 <= 113) c = KR.paint;
  return c;
}
const KR_PROPS = {
  // the dispatch console: three screens, the radio base station with a gooseneck mic, a phone, a thermos
  int_kr_console: [64, 34, (c) => {
    shadow(c, 0, 32, 64);
    R(c, INK, 0, 14, 64, 7); R(c, P.s1, 1, 15, 62, 4); R(c, P.s2, 1, 15, 62, 1); R(c, P.s0, 1, 19, 62, 1);
    box(c, 1, 20, 62, 12, P.s2, P.s3, P.s1);
    for (let k = 0; k < 7; k++) R(c, P.s1, 6 + k * 3, 24, 2, 5);
    R(c, P.y2, 40, 24, 18, 2); R(c, INK, 40, 26, 18, 1); for (let k = 0; k < 9; k++) R(c, INK, 40 + k * 2, 24, 1, 2);
    monitor(c, 3, 2, 14, 10, 'map', 5, P.u0); monitor(c, 19, 1, 14, 11, 'alert', 6, P.u0);
    // radio base station
    R(c, INK, 36, 6, 16, 9); R(c, P.s0, 37, 7, 14, 7); R(c, P.g4, 38, 8, 6, 2); R(c, P.g3, 38, 8, 2, 1); R(c, P.r3, 46, 8, 1, 1); R(c, P.y2, 48, 8, 1, 1);
    for (let k = 0; k < 4; k++) R(c, P.s3, 38 + k * 3, 11, 2, 2);
    R(c, INK, 44, 1, 1, 6); R(c, INK, 43, 0, 3, 2); R(c, P.s3, 44, 0, 1, 1);
    // handset phone, thermos, a clipboard
    R(c, INK, 54, 11, 7, 4); R(c, P.r2, 55, 12, 5, 2); R(c, INK, 55, 10, 5, 2);
    R(c, INK, 56, 3, 4, 8); R(c, P.g2, 57, 4, 2, 6); R(c, P.g3, 57, 4, 1, 6);
    R(c, INK, 20, 14, 10, 4); R(c, P.c4, 21, 15, 8, 2); R(c, P.s2, 23, 14, 4, 1);
  }],
  // the plan table: an unrolled line map, rolled maps in a bin, a glass insulator, a hard hat
  int_kr_plan: [48, 30, (c) => {
    shadow(c, 0, 28, 48);
    for (const lx of [3, 42]) { R(c, INK, lx, 14, 3, 14); R(c, P.s3, lx + 1, 14, 1, 13); }
    R(c, INK, 0, 8, 48, 8); R(c, P.w3, 1, 9, 46, 5); R(c, P.w4, 1, 9, 46, 1); R(c, P.w2, 1, 14, 46, 1);
    R(c, INK, 4, 7, 26, 8); R(c, P.c4, 5, 8, 24, 6);
    for (let k = 0; k < 24; k++) R(c, P.y1, 5 + k, 10 + ((k >> 2) & 1), 1, 1);
    R(c, P.u3, 5, 13, 24, 1); R(c, INK, 12, 9, 2, 2); R(c, INK, 22, 10, 2, 2); R(c, P.r2, 17, 9, 1, 1);
    // rolled maps standing in a bin
    R(c, INK, 36, 6, 9, 9); R(c, P.s2, 37, 7, 7, 7);
    for (let k = 0; k < 4; k++) { R(c, INK, 36 + k * 2, 0 + (k & 1), 2, 7); R(c, [P.c4, P.u4, P.c3, P.white][k], 37 + k * 2, 1 + (k & 1), 1, 6); }
    // a glass insulator and a hard hat
    R(c, INK, 31, 3, 5, 6); R(c, P.t2, 32, 4, 3, 4); R(c, P.t3, 32, 4, 1, 3); R(c, INK, 30, 8, 7, 1);
    blob(c, 10, 5, 5, 3.5, P.y2, P.y3, P.y1); R(c, INK, 4, 7, 13, 1); R(c, P.y1, 5, 6, 11, 1);
  }],
  // an open gear cage: hi-vis vests, a harness, boots, a hard hat on top
  int_kr_locker: [30, 48, (c) => {
    shadow(c, 0, 46, 30);
    box(c, 0, 2, 30, 44, P.s2, P.s3, P.s1);
    R(c, P.s0, 2, 4, 26, 40);
    for (let k = 0; k < 13; k++) R(c, P.s1, 2 + k * 2, 4, 1, 40);
    R(c, P.s3, 2, 7, 26, 1);
    for (let k = 0; k < 3; k++) {
      const vx = 3 + k * 8;
      R(c, INK, vx, 8, 7, 15); R(c, mix(P.g4, P.y2, 0.45), vx + 1, 9, 5, 13); R(c, P.g4, vx + 1, 9, 2, 13); R(c, P.s5, vx + 1, 14, 5, 1); R(c, P.s5, vx + 1, 19, 5, 1); R(c, P.s0, vx + 3, 9, 1, 4);
    }
    R(c, P.y0, 4, 26, 22, 1); R(c, P.r1, 6, 27, 2, 7); R(c, P.r1, 18, 27, 2, 7); R(c, P.y0, 6, 33, 14, 1);
    for (const bx of [4, 16]) { R(c, INK, bx, 37, 9, 7); R(c, P.w1, bx + 1, 38, 7, 5); R(c, P.w2, bx + 1, 38, 3, 2); R(c, P.y1, bx + 2, 41, 2, 1); }
    blob(c, 15, 3, 6, 3, P.y2, P.y3, P.y1); R(c, INK, 8, 4, 15, 1);
  }],
  // a cable reel: plywood flange, black cable wound behind
  int_kr_reel: [28, 28, (c) => {
    shadow(c, 0, 26, 28);
    R(c, INK, 6, 3, 18, 22); R(c, P.s0, 7, 4, 16, 20); for (let y = 5; y < 24; y += 2) R(c, P.s1, 7, y, 16, 1);
    disc(c, 12, 14, 11.5, (dx, dy, d) => (d > 10.6 ? INK : d < 2.2 ? INK : d < 3.4 ? P.w1 : (dx + dy < -4 ? P.w4 : dx + dy > 5 ? P.w2 : P.w3)));
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.6; R(c, P.w1, Math.round(12 + Math.cos(a) * 6), Math.round(14 + Math.sin(a) * 6), 1, 1); }
    R(c, P.w2, 5, 9, 1, 1); R(c, P.w2, 16, 20, 2, 1);
    R(c, INK, 20, 22, 7, 3); R(c, P.s0, 21, 23, 6, 1); // the cable's loose end
  }],
  // a stack of traffic cones and one standing alone
  int_kr_cones: [20, 20, (c) => {
    shadow(c, 0, 18, 20);
    const cone = (x, y, h) => {
      for (let r = 0; r < h; r++) { const w = 1 + Math.round(r * 0.55); R(c, INK, x - w - 1, y + r, 2 * w + 3, 1); R(c, (r > h * 0.35 && r < h * 0.6) ? P.white : P.y0, x - w, y + r, 2 * w + 1, 1); R(c, mix(P.y1, P.white, 0.2), x - w, y + r, 1, 1); }
      R(c, INK, x - 6, y + h, 13, 2); R(c, P.y0, x - 5, y + h, 11, 1);
    };
    cone(6, 2, 13); cone(6, 0, 13); cone(14, 4, 12);
  }],
  // a first-aid and eyewash station on a stand
  int_kr_aid: [18, 36, (c) => {
    shadow(c, 1, 34, 16);
    R(c, INK, 7, 18, 4, 16); R(c, P.s3, 8, 18, 1, 15); R(c, INK, 3, 32, 12, 2);
    box(c, 1, 0, 16, 14, P.white, null, P.s4); R(c, P.g2, 2, 1, 14, 3); R(c, P.white, 8, 1, 2, 3); R(c, P.white, 7, 2, 4, 1);
    R(c, P.r2, 7, 6, 4, 6); R(c, P.r2, 5, 8, 8, 2);
    R(c, INK, 3, 15, 12, 4); R(c, P.g3, 4, 16, 10, 2); R(c, P.u3, 6, 15, 2, 1); R(c, P.u3, 10, 15, 2, 1);
  }],
  // a red rolling tool chest
  int_kr_chest: [24, 32, (c) => {
    shadow(c, 0, 30, 24);
    box(c, 1, 3, 22, 24, P.r2, P.r3, P.r1);
    R(c, INK, 0, 1, 24, 4); R(c, P.r3, 1, 2, 22, 1);
    for (let k = 0; k < 5; k++) { const y = 6 + k * 4; R(c, P.r1, 2, y + 3, 20, 1); R(c, P.s4, 8, y + 1, 8, 1); R(c, P.s2, 8, y + 2, 8, 1); }
    R(c, INK, 23, 6, 1, 8);
    for (const wx of [2, 18]) { R(c, INK, wx, 27, 4, 4); R(c, P.s2, wx + 1, 28, 2, 2); }
    R(c, P.y2, 3, 0, 6, 2); R(c, INK, 3, 0, 6, 1); // a tape measure on top
  }],
  // a pad-mount transformer on a pallet, waiting to go out
  int_kr_xfmr: [32, 34, (c) => {
    shadow(c, 0, 32, 32);
    R(c, INK, 0, 27, 32, 5); R(c, P.w3, 1, 28, 30, 1); R(c, P.w2, 1, 29, 30, 2); for (const px of [2, 14, 27]) R(c, P.w1, px, 29, 3, 2);
    box(c, 2, 4, 28, 24, P.g1, P.g2, P.g0);
    R(c, INK, 2, 2, 28, 3); R(c, P.g2, 3, 3, 26, 1);
    for (let k = 0; k < 5; k++) R(c, P.g0, 5, 7 + k * 2, 10, 1);
    R(c, INK, 18, 8, 10, 8); R(c, P.y2, 19, 9, 8, 6); R(c, INK, 22, 10, 2, 3); R(c, INK, 22, 14, 2, 1);
    R(c, P.s4, 19, 19, 8, 3); R(c, P.s2, 20, 20, 6, 1);
    R(c, P.white, 4, 20, 8, 4); R(c, P.s3, 5, 21, 6, 1); R(c, P.s3, 5, 23, 4, 1);
  }],
};
function krDecor(ctx, K, info) {
  retex(ctx, {
    [KR.steel]: (x, y) => {
      const lx = (x + 2016) % 4;
      if (y === 19) return KR.seam;
      if (y === 20) return KR.ribL;
      if ((y === 8 || y === 21) && (x + 2016) % 12 === 2) return P.s5;
      return lx === 0 ? KR.ribL : lx === 2 ? KR.ribD : null;
    },
    [KR.plate]: (x, y) => {
      const lx = (x + 2016 + ((y >> 1) & 1) * 3) % 6;
      if ((y & 1) === 0 && lx === 0) return KR.plateL;
      if ((y & 1) === 1 && lx === 1) return KR.plateD;
      return null;
    },
    [KR.rail]: (x, y) => (((x + 2016 + y) % 8) < 4 ? INK : null),
  });
  const c = ctx;
  // the company sign: a kestrel over two lines
  signBoard(c, 26, 12, 20, 20, P.u0, P.y1, ['', 'FIELD', 'OPS'], [P.white, P.y2, P.white]);
  R(c, P.y2, 31, 15, 10, 1); R(c, P.y2, 34, 14, 4, 1); R(c, P.y1, 35, 16, 2, 1);
  // the crew board: a magnetic T-card board of crews and their status
  const bx = 112, by = 9, bw = 44, bh = 24;
  R(c, SH, bx + 1, by + bh, bw, 1); box(c, bx, by, bw, bh, P.s5, P.white, P.s4);
  R(c, P.u1, bx + 1, by + 1, bw - 2, 6); ctxt(c, 'CREWS', bx + bw / 2, by + 2, P.white);
  const st = [P.g3, P.y2, P.r2, P.g3, P.u3];
  for (let k = 0; k < 5; k++) {
    const cx = bx + 3 + k * 8;
    R(c, P.s3, cx + 6, by + 8, 1, bh - 10);
    for (let r = 0; r < 3; r++) { const col = st[(k + r * 2) % 5]; if ((k * 3 + r) % 4 === 3) continue; R(c, INK, cx, by + 9 + r * 4, 6, 3); R(c, col, cx, by + 9 + r * 4, 5, 2); R(c, P.white, cx + 1, by + 9 + r * 4, 2, 1); }
  }
  R(c, P.r2, bx + 38, by + 20, 2, 2);
  // days without an incident
  const sx = 160, sy = 10;
  R(c, SH, sx + 1, sy + 22, 28, 1); box(c, sx, sy, 28, 22, P.g1, P.g2, P.g0);
  ctxt(c, 'SAFE', sx + 14, sy + 2, P.white);
  R(c, INK, sx + 4, sy + 9, 20, 9); R(c, P.s0, sx + 5, sy + 10, 18, 7); ctxt(c, '142', sx + 14, sy + 11, P.y2);
  // left wing: the hard-hat rack and hanging vests
  R(c, INK, -82, 15, 58, 2); R(c, P.w2, -81, 15, 56, 1);
  const hats = [P.y2, P.white, P.y0, P.u2, P.y2, P.r2, P.white];
  hats.forEach((col, k) => {
    const hx0 = -78 + k * 8;
    R(c, INK, hx0 + 3, 17, 1, 2);
    blob(c, hx0 + 3.5, 21, 3.6, 2.6, col, mix(col, P.white, 0.4), mix(col, INK, 0.25)); R(c, INK, hx0 - 1, 22, 9, 1); R(c, mix(col, INK, 0.2), hx0, 22, 7, 1);
  });
  for (let k = 0; k < 4; k++) { const vx = -76 + k * 13; R(c, INK, vx + 2, 24, 1, 2); R(c, INK, vx, 26, 8, 10); R(c, mix(P.g4, P.y2, 0.45), vx + 1, 27, 6, 8); R(c, P.s5, vx + 1, 30, 6, 1); R(c, P.s5, vx + 1, 33, 6, 1); R(c, P.s1, vx + 3, 27, 2, 3); }
  // floor: a hatched keep-clear box round the transformer, a floor drain, tyre scuffs
  for (let y = 86; y < 116; y++) for (let x = 222; x < 268; x++) {
    const edge = y === 86 || y === 115 || x === 222 || x === 267;
    if (edge || ((x - y) % 8 === 0 && (y < 89 || y > 112 || x < 225 || x > 264))) R(c, P.y2, x, y);
  }
  R(c, INK, 148, 122, 8, 5); for (let k = 0; k < 3; k++) R(c, P.s1, 149 + k * 2, 123, 1, 3);
  for (let k = 0; k < 6; k++) R(c, rgba(P.s0, 0.22), -70 + k * 9, 110 + (k % 2) * 5, 6, 1);
}

// ================================================================ Tamarack Valley Electric Co-op: outage centre
// Homey and member-owned: sage walls over knotty pine, a rust carpet with a small diamond, a slate vestibule by the
// door; the outage map on a big screen, a member-services counter with a candy jar, co-op notices, a rocking chair.
const TV = {
  sage: mix(P.g3, P.c3, 0.55), sageL: mix(P.g3, P.c4, 0.68), sageD: mix(P.g2, P.c3, 0.55),
  pine: mix(P.w3, P.w4, 0.45), pineL: mix(P.w4, P.c4, 0.35), pineD: mix(P.w2, P.w3, 0.4), groove: P.w1, knot: mix(P.w1, P.w2, 0.4),
  cp: [mix(P.r1, P.w1, 0.5), mix(P.r1, P.w1, 0.38)], motif: mix(P.y1, P.w2, 0.55), motifD: mix(P.w0, P.r0, 0.5),
  slate: [mix(P.s1, P.g1, 0.25), mix(P.s2, P.g1, 0.3), mix(P.s1, P.u1, 0.2)], slateJ: mix(P.s0, P.g0, 0.4),
};
function tvFloor(x, y, x0) {
  if (y >= 114 && x0 >= 62 && x0 < 130) {
    const lx = (x0 - 62) % 11, ly = (y - 114) % 9;
    if (lx === 10 || ly === 8) return TV.slateJ;
    return TV.slate[hash2(((x0 - 62) / 11) | 0, ((y - 114) / 9) | 0) % 3];
  }
  const lx = x % 10, ly = y % 8, d = Math.abs(lx - 5) + Math.abs(ly - 4);
  if (d === 3) return TV.motif;
  if (d === 0) return TV.motifD;
  return TV.cp[hash2(x >> 1, y >> 1) % 7 === 0 ? 1 : 0];
}
const TV_PROPS = {
  // the member-services counter: pine front, green top, a card reader, a candy jar, brochures, a bell
  int_tv_counter: [74, 36, (c) => {
    shadow(c, 0, 34, 74);
    R(c, INK, 0, 14, 74, 6); R(c, P.g1, 1, 15, 72, 3); R(c, P.g2, 1, 15, 72, 1); R(c, P.g0, 1, 18, 72, 1);
    R(c, INK, 0, 19, 74, 15);
    for (let x = 1; x < 73; x++) { const lx = x % 6; R(c, lx === 0 ? TV.groove : lx === 1 ? TV.pineL : TV.pine, x, 20, 1, 13); }
    for (const [kx, ky] of [[9, 28], [40, 23], [61, 30]]) { R(c, TV.knot, kx, ky, 2, 1); R(c, P.w1, kx, ky, 1, 1); }
    R(c, P.g1, 1, 20, 72, 7); R(c, P.g2, 1, 20, 72, 1); ctxt(c, 'MEMBER SERVICES', 37, 21, P.c4);
    R(c, P.w1, 1, 32, 72, 1);
    // on the top: brochure holder, card reader, candy jar, bell, a pen on a chain, a jar of flowers
    R(c, INK, 3, 7, 12, 9); for (let k = 0; k < 3; k++) { R(c, [P.y2, P.g3, P.u3][k], 4 + k * 4, 8, 3, 5); R(c, P.white, 4 + k * 4, 9, 3, 1); } R(c, P.s4, 4, 13, 10, 2);
    R(c, INK, 20, 9, 7, 7); R(c, P.s1, 21, 10, 5, 5); R(c, P.g4, 22, 11, 3, 1); R(c, P.s4, 22, 13, 1, 1); R(c, P.s4, 24, 13, 1, 1);
    R(c, INK, 32, 5, 9, 11); R(c, P.u4, 33, 6, 7, 9); R(c, P.s3, 33, 4, 7, 2); R(c, INK, 32, 4, 9, 1);
    const cand = [P.r2, P.y2, P.g3, P.k1, P.u2, P.y1];
    for (let k = 0; k < 14; k++) R(c, cand[k % 6], 33 + (k * 3) % 7, 10 + ((k * 5) % 5), 1, 1);
    R(c, 'rgba(255,255,255,0.6)', 33, 7, 1, 4);
    R(c, INK, 46, 12, 5, 3); R(c, P.y2, 47, 12, 3, 1); R(c, P.s3, 48, 11, 1, 1);
    R(c, INK, 54, 13, 7, 2); R(c, P.u1, 55, 13, 5, 1); R(c, P.s3, 61, 14, 3, 1);
    R(c, INK, 65, 10, 5, 6); R(c, P.u4, 66, 11, 3, 4); R(c, P.g2, 66, 7, 1, 4); R(c, P.g2, 68, 8, 1, 3); R(c, P.k0, 65, 6, 2, 2); R(c, P.y2, 68, 7, 2, 2);
  }],
  // the outage desk: two screens (the map, the ticket list), a phone with a headset, the storm log
  int_tv_desk: [52, 32, (c) => {
    shadow(c, 0, 30, 52);
    R(c, INK, 0, 13, 52, 7); R(c, P.w3, 1, 14, 50, 4); R(c, P.w4, 1, 14, 50, 1); R(c, P.w2, 1, 18, 50, 1);
    R(c, INK, 0, 19, 52, 11);
    for (let x = 1; x < 51; x++) { const lx = x % 6; R(c, lx === 0 ? TV.groove : lx === 1 ? TV.pineL : TV.pine, x, 20, 1, 9); }
    R(c, INK, 2, 29, 3, 2); R(c, INK, 47, 29, 3, 2);
    monitor(c, 14, 1, 15, 11, 'map', 9, P.u0); monitor(c, 31, 1, 15, 11, 'alert', 10, P.u0);
    R(c, INK, 3, 9, 9, 6); R(c, P.s1, 4, 10, 7, 4); R(c, P.s0, 4, 10, 3, 4); for (let k = 0; k < 3; k++) R(c, P.s3, 8, 10 + k, 2, 1);
    R(c, INK, 4, 6, 6, 4); R(c, P.s1, 5, 7, 4, 1); R(c, INK, 4, 7, 1, 3); R(c, INK, 9, 7, 1, 3);
    R(c, INK, 20, 15, 12, 3); R(c, P.s4, 21, 15, 10, 1);
    R(c, INK, 40, 14, 10, 5); R(c, P.r2, 41, 15, 8, 3); R(c, P.r3, 41, 15, 8, 1); R(c, P.white, 48, 15, 1, 3);
  }],
  // a payment drop box on a post
  int_tv_drop: [14, 30, (c) => {
    shadow(c, 0, 28, 14);
    R(c, INK, 5, 16, 4, 12); R(c, P.s2, 6, 16, 1, 11); R(c, INK, 2, 26, 10, 2);
    box(c, 0, 1, 14, 16, P.g1, P.g2, P.g0); R(c, INK, 0, 0, 14, 2); R(c, P.g2, 1, 0, 12, 1);
    R(c, INK, 3, 4, 8, 2); R(c, P.s0, 4, 4, 6, 1);
    R(c, P.c4, 2, 8, 10, 6); txt(c, 'PAY', 2, 8, P.g1); R(c, P.g1, 3, 13, 8, 1);
  }],
  // a rocking chair with a patchwork cushion
  int_tv_rocker: [20, 28, (c) => {
    R(c, SH, 2, 25, 16, 2);
    for (let x = 0; x < 20; x++) { const y = 24 + Math.round(((x - 10) / 10) ** 2 * 2); R(c, INK, x, y - 1, 1, 3); R(c, P.w2, x, y, 1, 1); }
    for (const lx of [3, 15]) { R(c, INK, lx, 14, 2, 10); R(c, P.w3, lx, 14, 1, 9); }
    R(c, INK, 2, 0, 16, 2); R(c, P.w3, 3, 0, 14, 1);
    for (let k = 0; k < 4; k++) { R(c, INK, 3 + k * 4, 1, 2, 13); R(c, P.w3, 3 + k * 4, 2, 1, 11); }
    R(c, INK, 1, 13, 18, 4); R(c, P.w3, 2, 13, 16, 1); R(c, P.w2, 2, 14, 16, 2);
    for (let k = 0; k < 4; k++) R(c, [P.r2, P.y2, P.u2, P.g3][k], 3 + k * 4, 11, 4, 2);
    R(c, INK, 0, 9, 2, 6); R(c, INK, 18, 9, 2, 6); R(c, P.w2, 0, 9, 1, 1); R(c, P.w2, 18, 9, 1, 1);
  }],
  // free coffee for members: a percolator, cups and a box of doughnuts
  int_tv_coffee: [28, 30, (c) => {
    shadow(c, 0, 28, 28);
    for (const lx of [2, 23]) R(c, INK, lx, 17, 3, 11);
    R(c, INK, 0, 14, 28, 4); R(c, P.c4, 1, 15, 26, 1); R(c, P.r2, 1, 16, 26, 1);
    for (let k = 0; k < 6; k++) R(c, k & 1 ? P.white : P.r2, 1 + k * 4, 18, 4, 3);
    R(c, INK, 0, 21, 28, 1);
    R(c, INK, 3, 2, 8, 13); R(c, P.s4, 4, 3, 6, 11); R(c, P.white, 4, 3, 2, 10); R(c, P.s2, 9, 4, 1, 10); R(c, INK, 5, 0, 4, 3); R(c, P.s3, 6, 1, 2, 1); R(c, P.w1, 4, 8, 6, 2);
    for (let k = 0; k < 3; k++) { R(c, INK, 13 + k * 3, 10, 3, 5); R(c, P.white, 14 + k * 3, 11, 1, 3); }
    R(c, INK, 18, 6, 9, 8); R(c, P.k1, 19, 7, 7, 1); R(c, P.c3, 19, 8, 7, 5);
    for (const [dx, col] of [[20, P.k0], [23, P.w2]]) { R(c, INK, dx, 9, 3, 3); R(c, col, dx, 9, 2, 2); R(c, P.c3, dx + 1, 10, 1, 1); }
  }],
  // the storm room's phone bank: a folding table of phones, headsets, clipboards and flashlights
  int_tv_phones: [60, 28, (c) => {
    shadow(c, 0, 26, 60);
    for (const lx of [3, 54]) { R(c, INK, lx, 13, 3, 13); R(c, P.s3, lx + 1, 13, 1, 12); }
    R(c, INK, 0, 9, 60, 6); R(c, P.c4, 1, 10, 58, 3); R(c, P.white, 1, 10, 58, 1); R(c, P.c2, 1, 13, 58, 1);
    for (let k = 0; k < 3; k++) {
      const px = 4 + k * 19;
      R(c, INK, px, 4, 9, 6); R(c, P.s1, px + 1, 5, 7, 4); R(c, P.s0, px + 1, 5, 3, 4); for (let r = 0; r < 3; r++) R(c, P.s3, px + 5, 5 + r, 2, 1);
      R(c, INK, px + 10, 3, 7, 8); R(c, P.c4, px + 11, 4, 5, 6); R(c, P.s3, px + 12, 6, 3, 1); R(c, P.s3, px + 12, 8, 3, 1); R(c, P.s2, px + 12, 2, 3, 2);
      R(c, INK, px + 1, 1, 6, 2); R(c, P.s0, px + 1, 1, 1, 4); R(c, P.s0, px + 6, 1, 1, 4);
    }
    R(c, INK, 48, 5, 10, 6); R(c, P.y1, 49, 6, 8, 4); R(c, INK, 50, 4, 2, 2); R(c, INK, 54, 4, 2, 2); R(c, P.y2, 49, 6, 8, 1);
  }],
  // the kids' safety display: a model house, a pole and a tree too near the line
  int_tv_diorama: [34, 32, (c) => {
    shadow(c, 0, 30, 34);
    for (const lx of [2, 29]) R(c, INK, lx, 19, 3, 11);
    R(c, INK, 0, 15, 34, 6); R(c, P.g3, 1, 16, 32, 2); R(c, P.g4, 1, 16, 32, 1); R(c, P.w2, 1, 18, 32, 2);
    R(c, INK, 3, 8, 10, 9); R(c, P.c4, 4, 10, 8, 6); R(c, P.u3, 5, 11, 2, 2); R(c, P.w2, 9, 12, 2, 4);
    for (let k = 0; k < 5; k++) R(c, INK, 3 + k, 8 - k, 10 - 2 * k, 1); for (let k = 1; k < 4; k++) R(c, P.r2, 4 + k, 8 - k, 8 - 2 * k, 1);
    R(c, INK, 21, 1, 2, 16); R(c, P.w2, 21, 2, 1, 14); R(c, INK, 18, 2, 8, 1); R(c, P.s5, 18, 1, 1, 1); R(c, P.s5, 25, 1, 1, 1);
    for (let x = 0; x < 13; x++) R(c, INK, 8 + x, 4 + Math.round(Math.sin(x / 12 * Math.PI) * 2) - (x > 9 ? 2 : 0), 1, 1);
    R(c, INK, 27, 6, 2, 10); R(c, P.w1, 27, 7, 1, 9); blob(c, 28, 6, 5, 5, P.g2, P.g3, P.g1);
    R(c, P.r3, 24, 3, 2, 2);
    R(c, INK, 2, 22, 31, 7); R(c, P.y2, 3, 23, 29, 5); ctxt(c, 'LOOK UP', 17, 23, INK);
  }],
};
function tvDecor(ctx, K, info) {
  retex(ctx, {
    [TV.sage]: (x, y) => (y === 11 ? TV.sageL : y === 12 ? TV.sageD : hash2(x, y) % 37 === 0 ? TV.sageD : null),
    [TV.pine]: (x, y) => {
      const lx = (x + 2016) % 6, bd = ((x + 2016) / 6) | 0;
      if (lx === 0) return TV.groove;
      if (lx === 1) return TV.pineL;
      if (hash2(bd, y >> 2) % 9 === 0 && lx === 3) return TV.knot;
      if ((y + bd) % 5 === 0 && lx === 4) return TV.pineD;
      return null;
    },
  });
  const c = ctx;
  signBoard(c, 110, 12, 68, 18, P.g1, P.w3, ['TAMARACK VALLEY', 'ELECTRIC CO-OP'], [P.c4, P.y2]);
  for (const tx of [104, 180]) { R(c, INK, tx + 2, 25, 1, 4); for (let r = 0; r < 4; r++) { R(c, INK, tx + 2 - r, 15 + r * 2, 2 * r + 1, 2); R(c, P.g2, tx + 2 - r + (r > 0 ? 1 : 0), 15 + r * 2, Math.max(1, 2 * r - 1), 1); } }
  clock(c, 186, 33, P.w1);
  // co-op notices on cork
  R(c, SH, 29, 33, 22, 1); R(c, INK, 28, 10, 22, 23); R(c, P.w3, 29, 11, 20, 21);
  for (let yy = 12; yy < 31; yy++) for (let xx = 30; xx < 48; xx++) if (hash2(xx, yy) % 4 === 0) R(c, mix(P.w3, P.c2, 0.5), xx, yy);
  flyer(c, 30, 12, 9, 11, P.white, P.g2); flyer(c, 40, 13, 8, 8, P.y3); flyer(c, 31, 24, 7, 7, P.k1); flyer(c, 39, 22, 9, 9, P.u4, P.u1);
  // left wing: a patchwork quilt and an old photo of a line crew
  const qx = -80, qy = 10;
  R(c, SH, qx + 1, qy + 22, 26, 1); R(c, INK, qx, qy, 26, 22);
  const qc = [P.r2, P.y2, P.u3, P.g3, P.c4, P.k1, P.w3, P.t2];
  for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) { R(c, qc[(r * 3 + k) % 8], qx + 1 + k * 5, qy + 1 + r * 5, 5, 5); R(c, mix(qc[(r * 3 + k) % 8], P.white, 0.3), qx + 1 + k * 5, qy + 1 + r * 5, 5, 1); }
  R(c, P.w1, qx - 2, qy - 1, 30, 2);
  framed(c, -46, 12, 20, 16, P.w1, (c2, x, y, w, h) => {
    R(c2, mix(P.c3, P.w3, 0.4), x, y, w, h); R(c2, mix(P.c2, P.w3, 0.5), x, y + h - 3, w, 3);
    R(c2, P.w1, x + 6, y + 1, 1, h - 3); R(c2, P.w1, x + 3, y + 2, 7, 1);
    for (const px of [x + 1, x + 9, x + 11]) { R(c2, P.w1, px, y + h - 6, 2, 4); R(c2, P.w0, px, y + h - 7, 2, 1); }
  });
  // right wing: the storm room sign
  signBoard(c, 194, 12, 46, 14, P.r1, P.c4, ['STORM ROOM'], P.white);
  flyer(c, 238, 12, 9, 12, P.y3, P.r2);
  // a braided rug under the rocker
  for (let y = 84; y < 108; y++) for (let x = -80; x < -44; x++) {
    const dx = (x + 62) / 18, dy = (y - 96) / 12, d = Math.hypot(dx, dy);
    if (d >= 1) continue;
    const ring = (d * 7) | 0;
    R(c, d > 0.93 ? INK : [P.r1, P.y1, P.g2, P.c3, P.r2, P.u1, P.w3][ring], x, y);
  }
}
// ================================================================ Copperleaf Broadband: billing floor
// A modern call floor: teal felt acoustic panels over slate, a copper rail, quarter-turned carpet tiles with a teal
// aisle; the live queue board, two call pods with headsets and bill printouts, a bill printer, the modem shelf.
const CL = {
  felt: mix(P.t1, P.s2, 0.55), felt2: mix(P.t1, P.s2, 0.42), feltL: mix(P.t2, P.s3, 0.5), feltD: mix(P.t0, P.s1, 0.55),
  slate: mix(P.s1, P.u0, 0.3), slateL: P.s2, slateD: P.s0, copper: P.y0, copperL: P.w4,
  cp: [mix(P.s2, P.u1, 0.3), mix(P.s2, P.u1, 0.42)], cpl: mix(P.s1, P.u1, 0.35), aisle: mix(P.t1, P.s2, 0.45), aisleL: mix(P.t2, P.s2, 0.5),
};
function clFloor(x, y, x0) {
  const tx = (x / 12) | 0, ty = (y / 12) | 0, lx = x % 12, ly = y % 12, aisle = x0 >= 84 && x0 < 108 && y > 60;
  const turn = (tx + ty) & 1;
  let c = aisle ? CL.aisle : CL.cp[turn];
  if ((turn ? lx : ly) % 3 === 0) c = aisle ? CL.aisleL : CL.cpl;
  if (lx === 11 || ly === 11) c = mix(c, P.s0, 0.25);
  return c;
}
const CL_PROPS = {
  // a call pod: two positions behind a low felt divider, dual screens, headsets on stands, bills, mugs
  int_cl_pod: [56, 36, (c) => {
    shadow(c, 0, 34, 56);
    R(c, INK, 0, 0, 56, 9); R(c, CL.felt, 1, 1, 54, 7); R(c, CL.feltL, 1, 1, 54, 1);
    for (let x = 2; x < 55; x += 3) R(c, CL.feltD, x, 3, 1, 4);
    R(c, P.white, 5, 2, 8, 4); R(c, P.s2, 6, 3, 6, 1); R(c, P.white, 42, 2, 8, 4); R(c, P.s2, 43, 3, 6, 1);
    R(c, INK, 27, 0, 2, 20);
    R(c, INK, 0, 17, 56, 7); R(c, P.s5, 1, 18, 54, 4); R(c, P.white, 1, 18, 54, 1); R(c, P.s3, 1, 22, 54, 1);
    box(c, 0, 23, 56, 11, CL.slate, P.s2, P.s0); R(c, P.y0, 1, 25, 54, 1); R(c, P.w4, 1, 24, 54, 1);
    for (let k = 0; k < 2; k++) {
      const ox = k * 28;
      monitor(c, ox + 4, 6, 10, 8, 'list', 20 + k, P.u0); monitor(c, ox + 15, 6, 10, 8, 'form', 22 + k);
      R(c, INK, ox + 6, 19, 14, 2); R(c, P.s3, ox + 7, 19, 12, 1);
      // a headset on its stand
      R(c, INK, ox + 22, 13, 1, 6); R(c, INK, ox + 20, 11, 5, 2); R(c, P.s0, ox + 20, 13, 1, 3); R(c, P.s0, ox + 24, 13, 1, 3); R(c, P.t2, ox + 24, 15, 1, 1);
      // bill printouts and a mug
      R(c, INK, ox + 1, 16, 6, 5); R(c, P.white, ox + 2, 17, 4, 3); R(c, P.y0, ox + 2, 17, 4, 1); R(c, P.s3, ox + 2, 19, 3, 1);
    }
    mug(c, 50, 15, P.y0); mug(c, 23, 16, P.t2);
    R(c, INK, 47, 2, 7, 6); R(c, P.g2, 48, 3, 5, 3); R(c, P.g4, 49, 2, 2, 1);
  }],
  // the bill printer: a wide office printer with a stack of bills coming out
  int_cl_printer: [32, 30, (c) => {
    shadow(c, 0, 28, 32);
    box(c, 2, 10, 28, 18, P.s4, P.s5, P.s3); R(c, P.s3, 3, 18, 26, 1); R(c, P.s3, 3, 23, 26, 1); R(c, P.s1, 12, 20, 8, 1); R(c, P.s1, 12, 25, 8, 1);
    R(c, INK, 2, 6, 28, 5); R(c, P.s2, 3, 7, 26, 3); R(c, P.s3, 3, 7, 26, 1);
    R(c, INK, 20, 7, 8, 4); R(c, P.s0, 21, 8, 6, 2); R(c, P.g4, 22, 8, 2, 1); R(c, P.y0, 25, 8, 1, 1);
    papers(c, 5, 6, 12, 5); R(c, P.y0, 6, 2, 10, 1);
    R(c, INK, 0, 12, 3, 6); R(c, P.white, 0, 13, 2, 4);
  }],
  // the modem shelf: routers waiting for testing, their lights on, a bin of returns
  int_cl_shelf: [42, 50, (c) => {
    shadow(c, 0, 48, 42);
    for (const px of [0, 39]) { R(c, INK, px, 0, 3, 48); R(c, P.s3, px + 1, 1, 1, 46); }
    const rnd = mulberry32(55);
    for (let s = 0; s < 4; s++) {
      const by = 11 + s * 12;
      R(c, INK, 0, by, 42, 2); R(c, P.s4, 1, by, 40, 1);
      for (let k = 0; k < 4; k++) {
        const x = 4 + k * 9, y = by - 6;
        if (s === 3) { R(c, INK, x - 1, y - 1, 9, 7); R(c, P.c2, x, y, 7, 5); R(c, P.c3, x, y, 7, 1); continue; }
        R(c, INK, x - 1, y, 9, 6); R(c, s === 1 ? P.s1 : P.white, x, y + 1, 7, 4); R(c, s === 1 ? P.s2 : P.s4, x, y + 4, 7, 1);
        for (let l = 0; l < 3; l++) R(c, rnd() < 0.2 ? P.y2 : P.g4, x + 1 + l * 2, y + 2, 1, 1);
        if (s === 0) { R(c, INK, x, y - 3, 1, 3); R(c, INK, x + 6, y - 3, 1, 3); }
      }
    }
    R(c, INK, 6, 36, 30, 2); R(c, P.y0, 7, 36, 28, 1); ctxt(c, 'RMA', 21, 38, P.y0);
  }],
  // a snack machine for the break corner
  int_cl_vending: [24, 46, (c) => {
    shadow(c, 0, 44, 24);
    box(c, 0, 0, 24, 44, P.r1, P.r2, P.r0);
    R(c, INK, 2, 3, 14, 30); R(c, mix(P.u4, P.s5, 0.4), 3, 4, 12, 28);
    const sn = [P.y2, P.r3, P.u3, P.g3, P.k1, P.y1];
    for (let r = 0; r < 5; r++) { R(c, P.s3, 3, 9 + r * 5, 12, 1); for (let k = 0; k < 3; k++) { R(c, sn[(r + k * 2) % 6], 4 + k * 4, 6 + r * 5, 3, 3); R(c, P.white, 4 + k * 4, 6 + r * 5, 1, 1); } }
    R(c, 'rgba(255,255,255,0.45)', 4, 5, 1, 12);
    R(c, INK, 17, 4, 5, 9); R(c, P.s0, 18, 5, 3, 3); R(c, P.g4, 18, 5, 2, 1); for (let k = 0; k < 3; k++) R(c, P.s4, 18, 9 + k, 3, 1);
    R(c, INK, 3, 35, 12, 6); R(c, P.s0, 4, 36, 10, 4);
  }],
  // the test bench: a router wired to a laptop, a meter, cable spools
  int_cl_bench: [50, 30, (c) => {
    shadow(c, 0, 28, 50);
    for (const lx of [2, 45]) { R(c, INK, lx, 14, 3, 14); R(c, P.s3, lx + 1, 14, 1, 13); }
    R(c, INK, 0, 10, 50, 6); R(c, P.s4, 1, 11, 48, 3); R(c, P.s5, 1, 11, 48, 1); R(c, P.s2, 1, 14, 48, 1);
    R(c, INK, 4, 5, 12, 6); R(c, P.white, 5, 6, 10, 4); for (let l = 0; l < 4; l++) R(c, l === 2 ? P.r3 : P.g4, 6 + l * 2, 8, 1, 1); R(c, INK, 5, 2, 1, 3); R(c, INK, 14, 2, 1, 3);
    R(c, INK, 22, 1, 14, 9); screen(c, 23, 2, 12, 7, 'line', 3, P.u0); R(c, INK, 20, 9, 18, 3); R(c, P.s3, 21, 10, 16, 1);
    for (let x = 15; x < 22; x++) R(c, P.y2, x, 9 + ((x & 1)), 1, 1);
    R(c, INK, 40, 4, 7, 8); R(c, P.y2, 41, 5, 5, 6); R(c, P.s0, 42, 6, 3, 2); R(c, P.r2, 42, 10, 1, 1);
    blob(c, 9, 20, 4, 4, P.u2, P.u3, P.u1); blob(c, 38, 21, 4, 4, P.y0, P.y1, P.w2);
  }],
  // a shredding bin for old bills
  int_cl_shred: [24, 22, (c) => {
    shadow(c, 0, 20, 24);
    box(c, 1, 4, 22, 16, P.u1, P.u2, P.u0); R(c, INK, 0, 2, 24, 3); R(c, P.u2, 1, 3, 22, 1); R(c, INK, 6, 3, 12, 1);
    R(c, P.white, 7, 0, 2, 3); R(c, P.c4, 11, 1, 2, 2); R(c, P.y3, 14, 0, 2, 3);
    R(c, P.white, 2, 9, 20, 7); ctxt(c, 'SHRED', 12, 10, P.u1);
  }],
  // a carton of returned modems in their boxes
  int_cl_box: [22, 20, (c) => {
    shadow(c, 0, 18, 22);
    box(c, 1, 6, 20, 12, P.c2, P.c3, P.c1); R(c, INK, 0, 4, 22, 3); R(c, P.c3, 1, 5, 20, 1);
    for (let k = 0; k < 3; k++) { R(c, INK, 2 + k * 6, 0, 6, 5); R(c, P.white, 3 + k * 6, 1, 4, 3); R(c, P.y0, 3 + k * 6, 1, 4, 1); R(c, P.g4, 4 + k * 6, 3, 1, 1); }
    R(c, P.y0, 2, 9, 18, 2); ctxt(c, 'RMA', 11, 12, P.c1);
  }],
};
function clDecor(ctx, K, info) {
  retex(ctx, {
    [CL.felt]: (x, y) => {
      const px = ((x + 2016) / 24) | 0, lx = (x + 2016) % 24, top = y < 17, ly = top ? y - 6 : y - 17;
      if (lx === 23 || y === 16) return CL.feltD;
      if (lx === 0 || ly === 0) return CL.feltL;
      return ((px + (top ? 0 : 1)) & 1) ? CL.felt2 : null;
    },
    [CL.slate]: (x) => ((x + 2016) % 32 === 0 ? CL.slateD : (x + 2016) % 32 === 1 ? CL.slateL : null),
  });
  const c = ctx;
  // the brand: a copper leaf and the name
  R(c, SH, 137, 31, 46, 1); R(c, INK, 136, 10, 46, 21); R(c, P.s0, 137, 11, 44, 19); R(c, P.y0, 137, 11, 44, 1);
  for (let r = 0; r < 7; r++) { const w = [1, 3, 5, 5, 5, 3, 1][r]; R(c, P.y0, 159 - (w >> 1), 12 + r, w, 1); R(c, P.w4, 159 - (w >> 1), 12 + r, 1, 1); }
  R(c, P.t2, 159, 13, 1, 6);
  ctxt(c, 'COPPERLEAF', 159, 20, P.w4); ctxt(c, 'BILLING', 159, 25, P.t3);
  // how to read your bill: a sample bill with numbered callouts
  R(c, SH, 31, 34, 24, 1); R(c, INK, 30, 9, 24, 25); R(c, P.white, 31, 10, 22, 23); R(c, P.y0, 31, 10, 22, 3);
  for (let k = 0; k < 5; k++) R(c, P.s3, 33, 15 + k * 3, 10 + (k * 5) % 8, 1);
  R(c, P.t1, 45, 27, 6, 3); R(c, P.white, 46, 28, 4, 1);
  for (const [cx, cy, col] of [[47, 15, P.r2], [47, 21, P.u2], [35, 28, P.g2]]) { R(c, INK, cx - 1, cy - 1, 4, 4); R(c, col, cx, cy, 2, 2); }
  // left wing: the wall of fame
  R(c, SH, -51, 34, 26, 1); R(c, INK, -52, 10, 26, 24); R(c, P.u0, -51, 11, 24, 22); ctxt(c, 'STARS', -39, 12, P.y2);
  for (let k = 0; k < 6; k++) { const sx = -49 + (k % 3) * 7, sy = 19 + ((k / 3) | 0) * 7; R(c, P.white, sx, sy, 6, 6); R(c, [P.k1, P.u4, P.y3, P.t3, P.c3, P.k1][k], sx + 1, sy + 1, 4, 3); R(c, P.y2, sx + 4, sy, 2, 1); }
  // right wing: a returns sign by the modem shelf
  // a soft rug by the vending machine; cable covers on the floor between pods
  for (let y = 86; y < 124; y++) for (let x = -74; x < -6; x++) {
    const e = Math.min(x + 74, -7 - x, y - 86, 123 - y);
    R(c, e === 0 ? INK : e < 3 ? P.y0 : ((x + y) % 6 === 0 ? CL.feltL : CL.felt), x, y);
  }
  R(c, INK, 76, 92, 6, 3); R(c, P.s1, 77, 93, 4, 1); R(c, INK, 114, 92, 6, 3); R(c, P.s1, 115, 93, 4, 1);
}
// ================================================================ Altamira Mobile: network operations centre
// Dim and blue: dark acoustic walls, a lit LED rail, a raised-floor grid, a video wall of the tower map with screens
// either side, one long console of monitors, racks with blinking lights, a scale model of a cell mast.
const AM = {
  wall: mix(P.u0, P.ink, 0.38), wall2: mix(P.u0, P.ink, 0.2), wallL: mix(P.u0, P.u1, 0.3),
  wain: mix(P.s0, P.ink, 0.45), wainL: mix(P.s0, P.ink, 0.2), wainD: P.ink2,
  tile: mix(P.s0, P.ink, 0.3), tile2: mix(P.s0, P.ink, 0.42), seam: P.ink, edge: mix(P.s0, P.s1, 0.3), perf: mix(P.s0, P.ink, 0.62),
};
function amFloor(x, y) {
  const lx = x & 15, ly = y & 15, alt = ((x >> 4) + (y >> 4)) & 1, perf = hash2(x >> 4, y >> 4) % 4 === 0;
  if (lx === 15 || ly === 15) return AM.seam;
  if (lx === 0 || ly === 0) return AM.edge;
  if (perf && lx % 3 === 1 && ly % 3 === 1) return AM.perf;
  return alt ? AM.tile : AM.tile2;
}
const AM_PROPS = {
  // the operators' console: six monitors in a row, keyboards, a red phone, a blue edge light
  int_am_console: [92, 36, (c) => {
    shadow(c, 0, 34, 92);
    R(c, INK, 0, 15, 92, 7); R(c, P.s0, 1, 16, 90, 4); R(c, P.s1, 1, 16, 90, 1); R(c, P.u3, 1, 20, 90, 1);
    box(c, 1, 21, 90, 12, mix(P.s0, P.ink, 0.3), P.s0, P.ink2);
    for (let k = 0; k < 14; k++) R(c, P.ink2, 5 + k * 6, 24, 3, 6);
    for (let k = 0; k < 5; k++) R(c, k === 3 ? P.r3 : P.g4, 76 + k * 2, 26, 1, 1);
    const kinds = ['line', 'alert', 'map', 'bars', 'list', 'line'];
    for (let k = 0; k < 6; k++) monitor(c, 3 + k * 15, 1 + (k === 2 || k === 3 ? 0 : 1), 13, 10, kinds[k], 30 + k, P.u0);
    for (let k = 0; k < 3; k++) { R(c, INK, 10 + k * 30, 17, 14, 2); R(c, P.s2, 11 + k * 30, 17, 12, 1); R(c, P.u3, 12 + k * 30, 17, 2, 1); }
    R(c, INK, 40, 15, 6, 3); R(c, P.r2, 41, 15, 4, 2);
    mug(c, 70, 15, P.s3); mug(c, 28, 15, P.y1);
  }],
  // a server rack with blinking lights and a bundle of cables over the top
  int_am_rack: [22, 52, (c) => {
    shadow(c, 0, 50, 22);
    box(c, 0, 3, 22, 47, P.ink2, P.s0, P.ink);
    const rnd = mulberry32(91);
    for (let u = 0; u < 13; u++) {
      const y = 6 + u * 3;
      R(c, P.s0, 3, y, 16, 2); R(c, mix(P.s0, P.s1, 0.4), 3, y, 16, 1);
      for (let l = 0; l < 3; l++) if (rnd() < 0.7) R(c, rnd() < 0.15 ? P.y2 : rnd() < 0.1 ? P.r3 : P.g4, 4 + l * 2, y + 1, 1, 1);
      if (rnd() < 0.4) R(c, P.u3, 14, y + 1, 3, 1);
    }
    R(c, INK, 2, 0, 18, 4); for (let k = 0; k < 6; k++) R(c, [P.u2, P.y1, P.u2, P.g3, P.r2, P.u3][k], 3 + k * 3, 1, 2, 3);
    R(c, 'rgba(182,225,240,0.12)', 2, 5, 18, 43);
  }],
  // a scale model of a cell mast on a plinth: a lattice tower, panel antennas, a red beacon
  int_am_tower: [26, 52, (c) => {
    shadow(c, 0, 50, 26);
    box(c, 2, 40, 22, 10, P.s1, P.s2, P.s0); R(c, P.y1, 8, 44, 10, 2);
    for (let y = 6; y < 40; y++) {
      const half = 2 + Math.round((y - 6) * 0.2), cx = 13;
      R(c, INK, cx - half, y, 1, 1); R(c, INK, cx + half, y, 1, 1);
      if ((y - 6) % 6 === 0) R(c, P.s3, cx - half, y, 2 * half + 1, 1);
      if ((y - 6) % 6 < 3) { const t = ((y - 6) % 6) / 3; R(c, P.s3, Math.round(cx - half + 2 * half * t), y, 1, 1); }
    }
    for (const [ax, ay] of [[7, 8], [17, 8], [12, 7]]) { R(c, INK, ax, ay, 3, 7); R(c, P.s5, ax + 1, ay + 1, 1, 5); }
    R(c, INK, 12, 0, 3, 7); R(c, P.s3, 13, 1, 1, 5);
    R(c, P.r3, 12, 0, 3, 2); R(c, rgba(P.r3, 0.35), 10, 0, 7, 3);
  }],
  // the alarm beacon on a pole
  int_am_beacon: [12, 34, (c) => {
    shadow(c, 0, 32, 12);
    R(c, INK, 2, 30, 8, 3); R(c, P.s1, 3, 31, 6, 1);
    R(c, INK, 5, 8, 2, 23); R(c, P.s2, 5, 8, 1, 22);
    R(c, rgba(P.r3, 0.3), 0, 0, 12, 10);
    R(c, INK, 3, 1, 6, 8); R(c, P.r2, 4, 2, 4, 6); R(c, P.r3, 4, 2, 2, 3); R(c, P.k1, 4, 2, 1, 1); R(c, INK, 2, 8, 8, 2);
  }],
  // the shift lead's standing desk: a tablet, a laptop, the incident binder
  int_am_desk: [44, 34, (c) => {
    shadow(c, 0, 32, 44);
    for (const lx of [4, 37]) { R(c, INK, lx, 14, 3, 18); R(c, P.s1, lx + 1, 14, 1, 17); }
    R(c, INK, 2, 31, 10, 2); R(c, INK, 32, 31, 10, 2);
    R(c, INK, 0, 10, 44, 6); R(c, P.s1, 1, 11, 42, 3); R(c, P.s2, 1, 11, 42, 1); R(c, P.u3, 1, 15, 42, 1);
    R(c, INK, 6, 1, 15, 10); screen(c, 7, 2, 13, 8, 'kpi', 7, P.u0); R(c, INK, 4, 10, 19, 2); R(c, P.s3, 5, 10, 17, 1);
    R(c, INK, 25, 7, 8, 5); R(c, P.u1, 26, 8, 6, 3); R(c, P.u3, 27, 9, 2, 1);
    R(c, INK, 34, 6, 8, 6); R(c, P.r2, 35, 7, 6, 4); R(c, P.white, 40, 7, 1, 4); R(c, P.r3, 35, 7, 6, 1);
  }],
  // a battery backup cabinet with a status panel
  int_am_ups: [26, 34, (c) => {
    shadow(c, 0, 32, 26);
    box(c, 0, 0, 26, 32, P.s0, P.s1, P.ink2);
    R(c, INK, 4, 4, 18, 8); R(c, P.t0, 5, 5, 16, 6); R(c, P.g4, 6, 6, 8, 1); R(c, P.g4, 6, 8, 12, 1); R(c, P.t2, 6, 9, 5, 1);
    for (let k = 0; k < 6; k++) R(c, P.ink2, 4, 15 + k * 2, 18, 1);
    R(c, P.g4, 20, 28, 1, 1); R(c, P.y2, 22, 28, 1, 1);
  }],
};
function amDecor(ctx, K, info) {
  retex(ctx, {
    [AM.wall]: (x, y) => ((x + 2016) % 20 === 0 ? AM.wall2 : y === 22 ? AM.wall2 : null),
    [AM.wain]: (x) => ((x + 2016) % 16 === 0 ? AM.wainD : null),
  });
  const c = ctx;
  // screens either side of the video wall
  const scr = (x, y, w, h, kind, seed) => { R(c, INK, x - 1, y - 1, w + 2, h + 2); R(c, P.s0, x, y, w, h); screen(c, x + 1, y + 1, w - 2, h - 2, kind, seed, P.u0); };
  [['line', 1], ['bars', 2], ['alert', 3], ['list', 4]].forEach(([k, s], i) => scr(8 + (i & 1) * 21, 9 + (i >> 1) * 13, 19, 11, k, s));
  [['map', 5], ['line', 6], ['kpi', 7], ['alert', 8]].forEach(([k, s], i) => scr(146 + (i & 1) * 21, 9 + (i >> 1) * 13, 19, 11, k, s));
  // a glow from the wall onto the floor, and from the console
  pool(c, 96, 52, 92, 12, P.u3, 0.10);
  pool(c, 96, 112, 54, 12, P.u3, 0.08);
  pool(c, 164, 124, 26, 10, P.u3, 0.06);
  // the LED rail glows a little on the wall above it
  R(c, rgba(P.u3, 0.25), -84, 26, 360, 1);
  // left wing: a cable tray across the wall; right wing: half-closed blinds on the window and a NOC sign
  R(c, INK, -84, 9, 84, 3); R(c, P.s1, -84, 10, 84, 1); for (let x = -82; x < 0; x += 6) R(c, [P.u2, P.y1, P.g3][((x + 84) / 6 | 0) % 3], x, 11, 4, 1);
  for (const [wx, wy] of [[-74, 9], [248, 9]]) for (let k = 0; k < 6; k++) { R(c, mix(P.s3, P.u0, 0.3), wx + 2, wy + 2 + k * 1, 16, 1); R(c, P.s2, wx + 2, wy + 2 + k, 16, 1); }
  signBoard(c, 206, 12, 34, 14, P.ink2, P.u2, ['NOC'], P.u4);
  R(c, P.u3, 209, 22, 28, 1);
}

// ================================================================ Cairnline Outfitters: returns counter
// An outdoor store's back counter: timber board walls over a river-stone wainscot, wide warm oak planks, a canoe on
// the wall over the returns sign, a trail map, the counter with boots on it, return bins, boots, jackets and a tent.
const CN = {
  board: mix(P.w3, P.c2, 0.35), boardL: mix(P.w4, P.c3, 0.35), boardD: mix(P.w2, P.w3, 0.55), gap: P.w1, grain: mix(P.w3, P.w2, 0.5),
  stone: mix(P.s2, P.c2, 0.4), mortar: mix(P.s0, P.c1, 0.45), stones: [mix(P.s3, P.c2, 0.3), mix(P.s2, P.c2, 0.5), mix(P.s3, P.c3, 0.5), mix(P.s2, P.w3, 0.3)],
  oak: [mix(P.w3, P.w4, 0.3), mix(P.w3, P.w4, 0.12), mix(P.w3, P.w2, 0.25)], oakL: mix(P.w4, P.c3, 0.3), seam: P.w1, knot: mix(P.w2, P.w1, 0.5),
};
function cnFloor(x, y) {
  const row = (y / 8) | 0, off = (row * 17) % 44, px = (x + off) % 44, pl = (((x + off) / 44) | 0) + row * 13, ly = y % 8;
  let c = CN.oak[hash2(pl, 5) % 3];
  if (ly === 7 || px === 0) return CN.seam;
  if (ly === 0) c = CN.oakL;
  else if ((ly === 3 || ly === 5) && ((x * 5 + pl * 3) % 13 < 3)) c = mix(c, P.w2, 0.35);
  if (hash2(pl, 99) % 7 === 0 && px === 20 && ly === 4) c = CN.knot;
  return c;
}
function boot(c, x, y, col, colL, lace) { // a hiking boot seen from the side, 9 x 7, toe to the right
  R(c, INK, x, y, 6, 6); R(c, INK, x, y + 3, 10, 4);
  R(c, col, x + 1, y + 1, 4, 4); R(c, col, x + 1, y + 4, 8, 2); R(c, colL, x + 1, y + 1, 1, 4); R(c, P.s0, x + 1, y + 6, 9, 1);
  R(c, lace, x + 4, y + 2, 1, 1); R(c, lace, x + 5, y + 3, 1, 1); R(c, lace, x + 6, y + 4, 1, 1);
}
const CN_PROPS = {
  // the returns counter: plank front on a stone foot, a register, a pair of returned boots, a tag gun
  int_cn_counter: [68, 36, (c) => {
    shadow(c, 0, 34, 68);
    R(c, INK, 0, 15, 68, 19);
    for (let x = 1; x < 67; x++) { const lx = x % 7; R(c, lx === 0 ? P.w1 : lx === 1 ? P.w3 : (x * 3) % 11 === 0 ? CN.grain : P.w2, x, 19, 1, 10); }
    for (let x = 1; x < 67; x++) R(c, CN.stones[hash2(x >> 2, 3) % 4], x, 29, 1, 4);
    for (let x = 1; x < 67; x += 4) R(c, CN.mortar, x, 29, 1, 4);
    R(c, CN.mortar, 1, 31, 66, 1);
    R(c, INK, 0, 13, 68, 7); R(c, P.w3, 1, 14, 66, 3); R(c, P.w4, 1, 14, 66, 1); R(c, P.w2, 1, 17, 66, 2);
    // a burned-in cairn on the front
    for (const [w, yy] of [[6, 26], [4, 24], [3, 22]]) { R(c, P.w1, 34 - (w >> 1), yy, w, 2); }
    // register with a little screen, receipt printer with a curl of paper
    R(c, INK, 4, 4, 14, 11); R(c, P.s1, 5, 5, 12, 9); R(c, P.s0, 5, 10, 12, 4); screen(c, 6, 5, 9, 5, 'list', 3, P.t0); for (let k = 0; k < 3; k++) R(c, P.s3, 6 + k * 3, 11, 2, 1);
    R(c, INK, 19, 9, 7, 6); R(c, P.s4, 20, 10, 5, 4); R(c, P.white, 21, 6, 3, 4); R(c, P.s4, 22, 9, 1, 1);
    // the returned boots, muddy
    boot(c, 30, 7, P.w1, P.w2, P.r2); boot(c, 38, 8, P.w1, P.w2, P.r2); R(c, P.c1, 31, 13, 4, 1); R(c, P.c1, 42, 14, 3, 1);
    // tag gun, a stack of return slips, a bowl of carabiners
    R(c, INK, 51, 9, 5, 4); R(c, P.y2, 52, 10, 3, 2); R(c, INK, 53, 13, 2, 2);
    papers(c, 57, 14, 7, 3, P.c4);
    R(c, INK, 48, 14, 6, 2); R(c, P.u2, 49, 13, 1, 1); R(c, P.r2, 51, 13, 1, 1); R(c, P.y1, 52, 13, 1, 1);
  }],
  // a slanted boot wall: three tiers of boots
  int_cn_boots: [38, 38, (c) => {
    shadow(c, 0, 36, 38);
    box(c, 0, 0, 38, 36, P.w2, P.w3, P.w1);
    R(c, P.w1, 2, 2, 34, 32);
    const pairs = [[P.w1, P.w2, P.r2], [P.s1, P.s2, P.y2], [P.g1, P.g2, P.y1], [P.w2, P.w3, P.u2], [P.r1, P.r2, P.white], [P.s0, P.s1, P.g4]];
    for (let t = 0; t < 3; t++) {
      const sy = 10 + t * 11;
      R(c, P.w3, 2, sy, 34, 2); R(c, P.w4, 2, sy, 34, 1);
      for (let k = 0; k < 3; k++) { const [a, b, l] = pairs[(t * 3 + k) % 6]; boot(c, 3 + k * 11, sy - 7, a, b, l); }
    }
    R(c, P.y2, 30, 3, 5, 3); R(c, INK, 30, 3, 5, 1);
  }],
  // a rail of shell jackets with hoods and hang tags
  int_cn_jackets: [44, 38, (c) => {
    shadow(c, 0, 36, 44);
    for (const px of [1, 40]) { R(c, INK, px, 2, 3, 33); R(c, P.s4, px + 1, 2, 1, 32); R(c, INK, px - 1, 34, 5, 2); }
    R(c, INK, 1, 2, 42, 2); R(c, P.s5, 2, 2, 40, 1);
    const cols = [[P.y0, P.y1], [P.u1, P.u2], [P.g1, P.g2], [P.r1, P.r2], [P.t1, P.t2], [P.p0, P.p1]];
    for (let k = 0; k < 6; k++) {
      const [d, b] = cols[k], x = 4 + k * 6;
      R(c, INK, x + 2, 3, 1, 2);
      R(c, INK, x - 1, 5, 8, 22); R(c, b, x, 6, 6, 20); R(c, mix(b, P.white, 0.3), x, 6, 1, 20); R(c, d, x + 5, 7, 1, 19);
      R(c, d, x + 3, 7, 1, 18); R(c, P.s4, x + 3, 9, 1, 1);
      R(c, d, x, 6, 6, 2);
      if (k % 2 === 0) { R(c, P.white, x + 4, 15, 2, 3); R(c, P.r2, x + 4, 15, 2, 1); }
    }
  }],
  // a dome tent pitched for display, door open, a sleeping bag inside, guy lines and stakes
  int_cn_tent: [48, 32, (c) => {
    R(c, SH, 4, 28, 40, 2); R(c, SH2, 6, 30, 36, 1);
    for (let y = 0; y < 28; y++) {
      const half = Math.round(Math.sqrt(Math.max(0, 1 - ((27 - y) / 27) ** 2)) * 20);
      if (half <= 0) continue;
      R(c, INK, 24 - half - 1, y + 1, 2 * half + 3, 1);
      for (let x = -half; x <= half; x++) {
        const panel = Math.floor((x + half) / Math.max(1, (2 * half + 1) / 4));
        R(c, panel === 1 ? P.y1 : panel === 2 ? P.y0 : panel === 0 ? P.y2 : mix(P.y0, P.r1, 0.3), 24 + x, y + 1, 1, 1);
      }
    }
    // poles
    for (let y = 2; y < 28; y++) { const half = Math.round(Math.sqrt(Math.max(0, 1 - ((27 - y) / 27) ** 2)) * 20); R(c, P.s1, 24 - Math.round(half * 0.5), y + 1, 1, 1); R(c, P.s1, 24 + Math.round(half * 0.5), y + 1, 1, 1); }
    // the open door with a sleeping bag
    R(c, INK, 17, 12, 14, 17); R(c, P.s0, 18, 13, 12, 15);
    R(c, P.u1, 19, 21, 10, 6); R(c, P.u2, 19, 21, 10, 1); R(c, P.u3, 19, 21, 3, 3);
    R(c, P.y2, 16, 13, 2, 15); R(c, P.y2, 30, 13, 2, 15);
    for (let k = 0; k < 6; k++) { R(c, P.s3, 4 + k, 24 + (k >> 1), 1, 1); R(c, P.s3, 43 - k, 24 + (k >> 1), 1, 1); }
    R(c, INK, 2, 27, 2, 2); R(c, INK, 44, 27, 2, 2);
    R(c, P.white, 36, 18, 6, 4); R(c, P.r2, 36, 18, 6, 1);
  }],
  // three return bins: check, stock, fix, with gear sticking out
  int_cn_bins: [66, 30, (c) => {
    shadow(c, 0, 28, 66);
    const labels = ['TEST', 'BACK', 'FIX'], tags = [P.y2, P.g3, P.r2];
    for (let k = 0; k < 3; k++) {
      const x = k * 22;
      // gear first, so the crate's front covers its bottom
      if (k === 0) { boot(c, x + 3, 4, P.s1, P.s2, P.y2); R(c, INK, x + 12, 1, 6, 10); R(c, P.g2, x + 13, 2, 4, 9); R(c, P.g3, x + 13, 2, 1, 9); }
      if (k === 1) { R(c, INK, x + 3, 5, 15, 7); R(c, P.u2, x + 4, 6, 13, 5); R(c, P.u3, x + 4, 6, 13, 1); for (let s = 0; s < 3; s++) R(c, P.u1, x + 7 + s * 4, 6, 1, 5); }
      if (k === 2) { for (let p = 0; p < 3; p++) { R(c, INK, x + 4 + p * 3, 0, 2, 12); R(c, P.s4, x + 4 + p * 3, 1, 1, 10); } R(c, INK, x + 13, 4, 6, 8); R(c, P.r2, x + 14, 5, 4, 6); R(c, P.r3, x + 14, 5, 1, 6); }
      box(c, x + 1, 10, 21, 18, P.w2, P.w3, P.w1);
      for (let r = 0; r < 3; r++) R(c, P.w1, x + 2, 15 + r * 4, 19, 1);
      R(c, INK, x + 2, 12, 19, 7); R(c, tags[k], x + 3, 13, 17, 5); ctxt(c, labels[k], x + 11.5, 13, INK);
    }
  }],
  // a folding camp chair
  int_cn_chair: [18, 20, (c) => {
    shadow(c, 0, 18, 18);
    R(c, INK, 2, 10, 2, 9); R(c, INK, 14, 10, 2, 9); R(c, INK, 4, 11, 10, 1); R(c, INK, 4, 15, 10, 1);
    R(c, INK, 1, 0, 16, 12); R(c, P.g2, 2, 1, 14, 10); R(c, P.g3, 2, 1, 14, 1); R(c, P.g1, 2, 7, 14, 4); R(c, P.g1, 9, 1, 1, 6);
    R(c, INK, 0, 6, 2, 5); R(c, INK, 16, 6, 2, 5); R(c, P.s2, 0, 6, 1, 1); R(c, P.s2, 17, 6, 1, 1);
    R(c, INK, 13, 3, 3, 4); R(c, P.u2, 14, 4, 1, 2);
  }],
  // the repair bench: a sewing machine, spools, a jacket with a patch, jars of zip pulls, a lamp
  int_cn_repair: [52, 32, (c) => {
    shadow(c, 0, 30, 52);
    for (const lx of [2, 47]) { R(c, INK, lx, 14, 3, 16); R(c, P.w1, lx + 1, 14, 1, 15); }
    R(c, INK, 0, 10, 52, 6); R(c, P.w3, 1, 11, 50, 3); R(c, P.w4, 1, 11, 50, 1); R(c, P.w2, 1, 14, 50, 1);
    R(c, INK, 3, 22, 46, 2); R(c, P.w2, 4, 22, 44, 1);
    // sewing machine
    R(c, INK, 4, 2, 18, 9); R(c, P.s5, 5, 3, 16, 3); R(c, P.s5, 5, 3, 4, 7); R(c, P.t2, 5, 6, 16, 1); R(c, P.s4, 17, 6, 3, 4); R(c, INK, 18, 9, 1, 2); R(c, P.s3, 9, 9, 8, 1);
    // jacket with a patch
    R(c, INK, 23, 8, 14, 6); R(c, P.u2, 24, 9, 12, 4); R(c, P.y2, 28, 10, 3, 2); R(c, P.u1, 24, 12, 12, 1);
    // spools and jars, a lamp on an arm
    for (let k = 0; k < 3; k++) { R(c, INK, 38 + k * 3, 6, 3, 5); R(c, [P.r2, P.y2, P.g3][k], 39 + k * 3, 7, 1, 3); }
    R(c, INK, 41, 1, 5, 2); R(c, P.y3, 42, 2, 3, 1); R(c, INK, 46, 2, 1, 9);
    R(c, INK, 6, 16, 5, 6); R(c, 'rgba(182,225,240,0.7)', 7, 17, 3, 4); R(c, P.y1, 7, 19, 3, 2);
  }],
  // a display of crates: a camp stove, a lantern and enamel mugs
  int_cn_display: [34, 30, (c) => {
    shadow(c, 0, 28, 34);
    box(c, 0, 14, 20, 14, P.w2, P.w3, P.w1); for (let r = 0; r < 2; r++) R(c, P.w1, 1, 18 + r * 5, 18, 1);
    box(c, 18, 18, 16, 10, P.w3, P.w4, P.w2); R(c, P.w2, 19, 22, 14, 1);
    R(c, INK, 2, 7, 15, 8); R(c, P.g1, 3, 8, 13, 6); R(c, P.g2, 3, 8, 13, 1); R(c, P.s1, 5, 7, 4, 1); R(c, P.s1, 11, 7, 4, 1); R(c, P.y2, 6, 11, 2, 1);
    R(c, INK, 22, 6, 8, 12); R(c, P.r2, 23, 7, 6, 2); R(c, P.y3, 23, 9, 6, 5); R(c, P.y2, 24, 10, 2, 3); R(c, P.r2, 23, 14, 6, 3); R(c, INK, 24, 4, 4, 2);
    R(c, rgba(P.y3, 0.35), 20, 6, 12, 10);
    for (const mx of [3, 9]) { R(c, INK, mx, 2, 5, 5); R(c, P.white, mx + 1, 3, 3, 3); R(c, P.u1, mx + 1, 3, 3, 1); }
  }],
};
function cnDecor(ctx, K, info) {
  retex(ctx, {
    [CN.board]: (x, y) => {
      const ly = (y - 6) % 5, bd = ((y - 6) / 5) | 0;
      if (ly === 4) return CN.gap;
      if (ly === 0) return CN.boardL;
      const sx = (x + 2016 + bd * 23) % 40;
      if (ly === 2 && (sx === 3 || sx === 22)) return P.s2;
      if (sx === 0) return CN.gap;
      return (hash2(x >> 2, bd) % 5 === 0 && ly === 3) ? CN.boardD : null;
    },
    [CN.stone]: (x, y) => {
      const row = ((y - 29) / 3) | 0, rx = x + 2016 + row * 5, cell = (rx / 6) | 0, lx = rx % 6, ly = (y - 29) % 3;
      if (lx === 5 || ly === 2) return CN.mortar;
      return (lx === 0 && ly === 0) ? P.s4 : CN.stones[hash2(cell, row) % 4];
    },
  });
  const c = ctx;
  // the canoe on wall brackets, over the returns sign
  for (const bx of [128, 172]) { R(c, INK, bx, 16, 2, 5); R(c, P.s1, bx, 16, 1, 4); }
  for (let x = 112; x < 190; x++) {
    const t = (x - 112) / 77, depth = Math.round(Math.sin(Math.PI * t) * 5.2), top = 9 + Math.round((1 - Math.sin(Math.PI * t)) * 2.6);
    if (depth < 1) continue;
    R(c, INK, x, top - 1, 1, depth + 3);
    R(c, P.w3, x, top, 1, 1); R(c, P.r2, x, top + 1, 1, depth); R(c, P.r3, x, top + 1, 1, 1); R(c, P.r1, x, top + depth, 1, 1);
  }
  for (const tx of [130, 150, 170]) R(c, P.w4, tx, 11, 1, 3);
  signBoard(c, 112, 20, 78, 13, P.g1, P.w3, ['RETURNS & REPAIRS'], P.c4);
  // the cairn emblem by the window, and a pair of crossed paddles
  for (const [w, yy, col] of [[10, 28, P.s2], [8, 24, P.s3], [6, 20, CN.stones[2]], [4, 17, P.s4]]) { R(c, INK, 37 - (w >> 1) - 1, yy - 1, w + 2, 5); R(c, col, 37 - (w >> 1), yy, w, 3); R(c, mix(col, P.white, 0.35), 37 - (w >> 1), yy, w - 2, 1); }
  for (let k = 0; k < 18; k++) { R(c, P.w2, 30 + k, 10 + Math.round(k * 0.4), 1, 1); R(c, P.w2, 47 - k, 10 + Math.round(k * 0.4), 1, 1); }
  R(c, INK, 28, 9, 4, 3); R(c, P.w3, 29, 9, 2, 2); R(c, INK, 46, 9, 4, 3); R(c, P.w3, 46, 9, 2, 2);
  // the brand in the left wing
  signBoard(c, -82, 11, 46, 18, P.w1, P.w3, ['CAIRNLINE', 'OUTFITTERS'], [P.c4, P.y2]);
  // right wing: a pegboard of packs
  R(c, SH, 197, 35, 44, 1); R(c, INK, 196, 9, 44, 26); R(c, P.c2, 197, 10, 42, 24);
  for (let yy = 12; yy < 34; yy += 3) for (let xx = 199; xx < 239; xx += 3) R(c, P.c1, xx, yy, 1, 1);
  [[200, P.y0, P.y1], [213, P.u1, P.u2], [226, P.g1, P.g2]].forEach(([px, d, b]) => {
    R(c, INK, px + 4, 11, 2, 2);
    R(c, INK, px, 13, 11, 19); R(c, b, px + 1, 14, 9, 17); R(c, mix(b, P.white, 0.3), px + 1, 14, 9, 1); R(c, d, px + 1, 22, 9, 1); R(c, d, px + 2, 24, 7, 6); R(c, P.s0, px + 3, 18, 5, 1); R(c, P.s4, px + 5, 26, 1, 2);
  });
  // two lantern sconces glowing
  for (const lx of [104, 186]) { R(c, INK, lx, 11, 5, 7); R(c, P.y3, lx + 1, 12, 3, 4); R(c, P.y2, lx + 1, 15, 3, 1); R(c, INK, lx + 1, 10, 3, 1); R(c, rgba(P.y3, 0.25), lx - 3, 8, 11, 13); }
  // a woven rug before the counter
  for (let y = 96; y < 120; y++) for (let x = 58; x < 138; x++) {
    const e = Math.min(x - 58, 137 - x, y - 96, 119 - y);
    let col = e === 0 ? INK : e === 1 ? P.w1 : (y - 96) % 8 < 2 ? P.c3 : ((x + Math.abs(((y - 96) % 8) - 4) * 2) % 8 < 4 ? P.r1 : P.y1);
    if (e > 1 && ((y - 96) % 8 === 4) && (x % 8 === 0)) col = P.t1;
    R(c, col, x, y);
  }
  for (let x = 60; x < 137; x += 2) { R(c, P.c3, x, 95, 1, 1); R(c, P.c3, x, 120, 1, 1); }
}

// ================================================================ Bramblecart: catalogue studio
// A bright photo studio: white-painted brick over birch ply, pale painted concrete with gaffer-tape marks, a sage
// paper sweep with a set dressed for spring, softboxes, a camera on a tripod, product shelves of garden and kids' goods.
const BC = {
  brick: mix(P.white, P.s5, 0.4), brickL: P.white, mortar: mix(P.s4, P.c3, 0.5), brickD: mix(P.s5, P.c4, 0.55),
  ply: mix(P.c3, P.w4, 0.35), plyL: mix(P.c4, P.w4, 0.3), plyD: mix(P.c2, P.w3, 0.45),
  conc: [mix(P.s4, P.s5, 0.45), mix(P.s4, P.s5, 0.3), mix(P.s4, P.c3, 0.3)], joint: mix(P.s3, P.s4, 0.4),
  sage: mix(P.g3, P.c3, 0.5), sageL: mix(P.g4, P.c4, 0.55), sageD: mix(P.g2, P.c2, 0.5),
};
function bcFloor(x, y) {
  let c = BC.conc[hash2(x >> 3, y >> 3) % 7 === 0 ? 2 : hash2(x >> 2, y >> 2) % 2];
  if ((x % 64) === 0 || (y % 52) === 0) c = BC.joint;
  if (hash2(x, y) % 31 === 0) c = mix(c, P.s3, 0.4);
  return c;
}
function shelfUnit(c, items) { // a 36 x 46 white shelf; items(c, shelfTopY, k) fills each of three shelves
  shadow(c, 0, 44, 36);
  box(c, 0, 0, 36, 44, P.s5, P.white, P.s4);
  R(c, P.s4, 2, 2, 32, 40);
  for (let k = 0; k < 3; k++) { const sy = 13 + k * 14; R(c, INK, 1, sy, 34, 2); R(c, P.white, 2, sy, 32, 1); items(c, sy, k); }
}
const BC_PROPS = {
  // the paper sweep: a sage roll on stands, paper curving onto the floor, a spring set dressed on it
  int_bc_sweep: [70, 56, (c) => {
    R(c, SH, 4, 53, 62, 2);
    for (const px of [2, 65]) { R(c, INK, px, 0, 3, 52); R(c, P.s1, px + 1, 1, 1, 50); R(c, INK, px - 2, 51, 7, 2); }
    R(c, INK, 4, 1, 62, 6); R(c, BC.sageD, 5, 2, 60, 4); R(c, BC.sage, 5, 2, 60, 2); R(c, BC.sageL, 5, 2, 60, 1);
    for (let y = 7; y < 54; y++) {
      const curve = y > 38 ? (y - 38) : 0;
      R(c, INK, 6 - Math.min(3, curve >> 2), y, 1, 1); R(c, INK, 63 + Math.min(3, curve >> 2), y, 1, 1);
      R(c, y > 38 ? mix(BC.sage, BC.sageL, Math.min(1, curve / 14)) : (y % 9 === 0 ? BC.sageD : BC.sage), 7 - Math.min(3, curve >> 2), y, 56 + 2 * Math.min(3, curve >> 2), 1);
    }
    R(c, INK, 3, 54, 64, 1);
    // the set: a crate, a galvanised watering can, lavender in a pot, a toy rabbit
    box(c, 16, 38, 18, 11, P.w3, P.w4, P.w2); R(c, P.w2, 17, 43, 16, 1);
    R(c, INK, 19, 28, 11, 10); R(c, P.s4, 20, 29, 9, 8); R(c, P.white, 20, 29, 2, 7); R(c, P.s3, 27, 30, 1, 7);
    for (let k = 0; k < 6; k++) R(c, INK, 30 + k, 30 - k, 1, 2); R(c, P.s3, 31, 29, 4, 1);
    R(c, INK, 22, 25, 6, 2); R(c, INK, 21, 27, 1, 2);
    R(c, INK, 39, 41, 9, 8); R(c, P.y0, 40, 42, 7, 6); R(c, P.w3, 40, 42, 7, 1);
    for (let k = 0; k < 5; k++) { R(c, P.g2, 40 + k * 2, 33 + (k & 1), 1, 8); R(c, P.p1, 40 + k * 2, 31 + (k & 1), 1, 3); R(c, P.k1, 40 + k * 2, 31 + (k & 1), 1, 1); }
    blob(c, 54, 45, 4, 4, P.c4, P.white, P.c3); blob(c, 54, 39, 3, 3, P.c4, P.white, P.c3);
    R(c, INK, 52, 33, 2, 4); R(c, INK, 55, 33, 2, 4); R(c, P.k1, 52, 34, 1, 2); R(c, P.k1, 55, 34, 1, 2); R(c, INK, 53, 39, 1, 1); R(c, INK, 55, 39, 1, 1); R(c, P.k0, 54, 40, 1, 1);
  }],
  // a softbox on a stand: the lit face, its black back, three legs
  int_bc_softbox: [26, 48, (c) => {
    R(c, SH, 3, 46, 20, 2);
    R(c, INK, 12, 20, 2, 24); R(c, P.s2, 12, 20, 1, 23);
    for (let k = 0; k < 6; k++) { R(c, INK, 12 - k * 2, 40 + k, 2, 1); R(c, INK, 13 + k * 2, 40 + k, 2, 1); R(c, INK, 12, 42 + k, 2, 1); }
    R(c, INK, 1, 0, 24, 20); R(c, P.s0, 2, 1, 22, 18);
    R(c, INK, 3, 2, 20, 16); R(c, P.white, 4, 3, 18, 14); R(c, P.y3, 4, 3, 18, 1); R(c, mix(P.white, P.y3, 0.4), 6, 5, 14, 10);
    R(c, INK, 10, 19, 6, 3); R(c, P.s1, 11, 20, 4, 1);
    R(c, rgba(P.y3, 0.18), 0, 0, 26, 22);
  }],
  // the camera on its tripod, tethered, its screen showing the frame
  int_bc_camera: [20, 38, (c) => {
    R(c, SH, 2, 36, 16, 2);
    for (let k = 0; k < 9; k++) { R(c, INK, 9 - k, 18 + k * 2, 1, 2); R(c, INK, 10 + k, 18 + k * 2, 1, 2); }
    R(c, INK, 9, 12, 2, 24); R(c, P.s2, 9, 12, 1, 22);
    R(c, INK, 3, 3, 14, 10); R(c, P.s0, 4, 4, 12, 8); R(c, P.s1, 4, 4, 12, 1); R(c, INK, 5, 1, 5, 3); R(c, P.s1, 6, 2, 3, 1);
    R(c, INK, 5, 5, 10, 6); screen(c, 5, 5, 10, 6, 'photos', 8, P.s1);
    R(c, P.r2, 14, 4, 1, 1);
    for (let k = 0; k < 6; k++) R(c, P.s0, 16 + (k & 1), 12 + k * 4, 1, 4);
  }],
  // the product table: a white top on trestles, a riser, a mug, a plush bear, seed packets, a reflector
  int_bc_table: [52, 30, (c) => {
    shadow(c, 0, 28, 52);
    for (const lx of [4, 44]) { R(c, INK, lx, 14, 2, 14); R(c, INK, lx + 3, 14, 2, 14); R(c, P.w3, lx, 15, 1, 12); }
    R(c, INK, 0, 10, 52, 6); R(c, P.white, 1, 11, 50, 3); R(c, P.s4, 1, 14, 50, 1);
    R(c, INK, 6, 4, 14, 7); R(c, 'rgba(182,225,240,0.5)', 7, 5, 12, 5); R(c, P.white, 7, 5, 12, 1);
    R(c, INK, 10, 0, 6, 5); R(c, P.k1, 11, 1, 4, 3); R(c, P.white, 11, 1, 1, 3); R(c, INK, 16, 1, 1, 2);
    blob(c, 28, 7, 4, 4, P.w3, P.w4, P.w2); blob(c, 28, 2, 3, 3, P.w3, P.w4, P.w2); R(c, INK, 27, 2, 1, 1); R(c, INK, 29, 2, 1, 1); R(c, P.w4, 25, 0, 2, 1); R(c, P.w4, 30, 0, 2, 1);
    for (let k = 0; k < 3; k++) { R(c, INK, 34 + k * 4, 6 + (k & 1), 5, 6); R(c, [P.g3, P.k1, P.y2][k], 35 + k * 4, 7 + (k & 1), 3, 4); R(c, P.white, 35 + k * 4, 8 + (k & 1), 3, 1); }
    disc(c, 46.5, 5.5, 3.6, (dx, dy, d) => (d > 2.8 ? INK : dx + dy < 0 ? P.y3 : P.y2));
  }],
  // the garden goods shelf
  int_bc_garden: [36, 46, (c) => shelfUnit(c, (c2, sy, k) => {
    if (k === 0) for (let i = 0; i < 3; i++) { const px = 3 + i * 11; R(c2, INK, px, sy - 7, 9, 7); R(c2, P.y0, px + 1, sy - 6, 7, 6); R(c2, P.w3, px + 1, sy - 6, 7, 1); R(c2, P.g3, px + 2, sy - 10, 5, 4); R(c2, P.g4, px + 3, sy - 10, 2, 1); }
    if (k === 1) for (let i = 0; i < 2; i++) { const px = 3 + i * 16; R(c2, INK, px, sy - 9, 11, 9); R(c2, [P.g2, P.u2][i], px + 1, sy - 8, 9, 7); R(c2, P.white, px + 1, sy - 8, 2, 6); R(c2, INK, px + 11, sy - 8, 4, 1); R(c2, INK, px + 3, sy - 11, 5, 2); }
    if (k === 2) for (let i = 0; i < 6; i++) { const px = 3 + i * 5; R(c2, INK, px, sy - 8, 5, 8); R(c2, [P.y2, P.g3, P.k1, P.r3, P.u3, P.g4][i], px + 1, sy - 7, 3, 6); R(c2, P.white, px + 1, sy - 5, 3, 2); }
  })],
  // the kids' goods shelf
  int_bc_kids: [36, 46, (c) => shelfUnit(c, (c2, sy, k) => {
    if (k === 0) for (let i = 0; i < 4; i++) { const px = 3 + i * 7; R(c2, INK, px, sy - 6, 6, 6); R(c2, [P.r2, P.u2, P.y2, P.g3][i], px + 1, sy - 5, 4, 5); R(c2, P.white, px + 2, sy - 4, 2, 2); }
    if (k === 1) { blob(c2, 9, sy - 5, 5, 5, P.k1, P.white, P.k0); R(c2, INK, 7, sy - 6, 1, 1); R(c2, INK, 10, sy - 6, 1, 1); blob(c2, 25, sy - 5, 6, 4, P.c3, P.c4, P.c2); R(c2, INK, 22, sy - 6, 1, 1); }
    if (k === 2) { R(c2, INK, 3, sy - 7, 16, 5); R(c2, P.r2, 4, sy - 6, 9, 3); R(c2, P.u4, 13, sy - 6, 5, 3); for (const wx of [5, 14]) { R(c2, INK, wx, sy - 3, 3, 3); R(c2, P.s3, wx + 1, sy - 2, 1, 1); } for (let i = 0; i < 3; i++) { R(c2, INK, 22 + i * 4, sy - 9, 4, 9); R(c2, [P.y2, P.t2, P.p1][i], 23 + i * 4, sy - 8, 2, 8); } }
  })],
  // the tether cart: a laptop showing the contact sheet, a drive, cables
  int_bc_cart: [28, 34, (c) => {
    shadow(c, 0, 32, 28);
    for (const lx of [2, 23]) R(c, INK, lx, 10, 3, 18);
    R(c, INK, 0, 10, 28, 4); R(c, P.s1, 1, 11, 26, 2); R(c, INK, 1, 22, 26, 3); R(c, P.s2, 2, 22, 24, 1);
    for (const wx of [2, 22]) { R(c, INK, wx, 28, 4, 4); R(c, P.s2, wx + 1, 29, 2, 2); }
    R(c, INK, 5, 0, 18, 11); screen(c, 6, 1, 16, 9, 'photos', 12, P.s1); R(c, INK, 3, 10, 22, 2); R(c, P.s4, 4, 10, 20, 1);
    R(c, INK, 4, 18, 7, 4); R(c, P.s0, 5, 19, 5, 2); R(c, P.u3, 9, 19, 1, 1);
    for (let k = 0; k < 7; k++) R(c, P.s0, 24 + (k & 1), 3 + k * 3, 1, 3);
  }],
  // a little rail of kids' clothes
  int_bc_rail: [38, 34, (c) => {
    shadow(c, 0, 32, 38);
    for (const px of [1, 34]) { R(c, INK, px, 2, 3, 29); R(c, P.w3, px + 1, 2, 1, 28); R(c, INK, px - 1, 30, 5, 2); }
    R(c, INK, 1, 2, 36, 2); R(c, P.w4, 2, 2, 34, 1);
    const cl = [[P.k1, P.k0], [P.y2, P.y1], [P.u3, P.u2], [P.g3, P.g2], [P.c4, P.c3]];
    for (let k = 0; k < 5; k++) {
      const [b, d] = cl[k], x = 5 + k * 6;
      R(c, INK, x + 2, 4, 1, 2);
      if (k === 2) { R(c, INK, x - 1, 6, 7, 16); R(c, b, x, 7, 5, 6); R(c, d, x, 13, 2, 8); R(c, d, x + 3, 13, 2, 8); R(c, P.white, x + 1, 8, 1, 1); R(c, P.white, x + 3, 8, 1, 1); }
      else { for (let r = 0; r < 14; r++) { const w = 3 + Math.min(2, r >> 2); R(c, INK, x + 2 - w, 6 + r, 2 * w + 1, 1); R(c, r < 5 ? b : mix(b, d, (r & 1) * 0.5), x + 3 - w, 6 + r, 2 * w - 1, 1); } R(c, P.white, x + 1, 8, 3, 1); }
    }
  }],
  // shipping boxes with berry tape and a tape gun
  int_bc_boxes: [30, 26, (c) => {
    shadow(c, 0, 24, 30);
    box(c, 0, 10, 16, 14, P.c2, P.c3, P.c1); R(c, P.k0, 7, 11, 2, 12); R(c, P.white, 2, 17, 5, 3);
    box(c, 14, 13, 16, 11, P.c2, P.c3, P.c1); R(c, P.k0, 21, 14, 2, 9);
    box(c, 3, 1, 14, 10, P.c3, P.c4, P.c2); R(c, P.k0, 9, 2, 2, 8); R(c, P.g2, 4, 4, 4, 3);
    R(c, INK, 19, 7, 9, 6); R(c, P.k0, 20, 8, 4, 4); R(c, P.s3, 24, 9, 3, 2); R(c, P.s1, 21, 9, 2, 2);
  }],
};
function bcDecor(ctx, K, info) {
  retex(ctx, {
    [BC.brick]: (x, y) => {
      const row = ((y - 6) / 4) | 0, ly = (y - 6) % 4, lx = (x + 2016 + (row & 1) * 5) % 10;
      if (ly === 3 || lx === 9) return BC.mortar;
      if (ly === 0) return BC.brickL;
      return hash2((x + 2016 + (row & 1) * 5) / 10 | 0, row) % 6 === 0 ? BC.brickD : null;
    },
    [BC.ply]: (x, y) => ((x + 2016) % 24 === 0 ? BC.plyD : (x + 2016) % 24 === 1 ? BC.plyL : ((y === 31 || y === 35) && (x + 2016) % 24 === 3) ? P.s3 : null),
  });
  const c = ctx;
  // the name in berry neon with a bramble berry
  const nx = 74, ny = 13;
  R(c, SH, nx - 3, ny + 12, 52, 1); R(c, INK, nx - 4, ny - 4, 52, 16); R(c, mix(P.p0, P.ink, 0.45), nx - 3, ny - 3, 50, 14); R(c, rgba(P.k1, 0.2), nx - 2, ny - 2, 48, 12);
  ctxt(c, 'BRAMBLECART', nx + 22, ny, P.k0); ctxt(c, 'BRAMBLECART', nx + 22, ny - 1, P.k1);
  ctxt(c, 'STUDIO', nx + 22, ny + 7, P.g4);
  for (const [bx, by] of [[nx + 2, ny + 7], [nx + 5, ny + 7], [nx + 3, ny + 9], [nx + 40, ny + 7], [nx + 43, ny + 7], [nx + 41, ny + 9]]) { R(c, INK, bx, by, 3, 3); R(c, P.p1, bx + 1, by + 1, 1, 1); }
  R(c, P.g3, nx + 3, ny + 5, 2, 2); R(c, P.g3, nx + 41, ny + 5, 2, 2);
  // a mood board of swatches and prints, and a string of polaroids in the left wing
  const mb = 216;
  R(c, SH, mb + 1, 35, 30, 1); R(c, INK, mb, 10, 30, 25); R(c, P.w3, mb + 1, 11, 28, 23);
  for (let yy = 12; yy < 33; yy++) for (let xx = mb + 2; xx < mb + 28; xx++) if (hash2(xx, yy) % 4 === 0) R(c, mix(P.w3, P.c2, 0.5), xx, yy);
  [[3, 12, P.k1], [11, 13, BC.sage], [19, 12, P.y3], [4, 23, P.u4], [13, 22, P.c4], [21, 23, P.k0]].forEach(([sx, sy, col], i) => { R(c, INK, mb + sx, sy, 7, 8); R(c, col, mb + sx + 1, sy + 1, 5, 6); if (i % 2) R(c, P.white, mb + sx + 1, sy + 5, 5, 2); });
  for (let x = 196; x < 214; x++) R(c, P.s1, x, 10 + Math.round(Math.sin((x - 196) / 18 * Math.PI) * 2), 1, 1);
  [197, 205].forEach((px, i) => { const py = 12 + i; R(c, P.w2, px + 3, py - 1, 1, 2); R(c, INK, px, py, 7, 9); R(c, P.white, px + 1, py + 1, 5, 7); R(c, [P.g3, P.k1][i], px + 2, py + 2, 3, 3); });
  // floor: gaffer-tape marks for the tripod and the stand legs, a pool of light from the softbox
  const tapeX = (x, y, col) => { for (let k = -2; k <= 2; k++) { R(c, col, x + k, y + k, 1, 1); R(c, col, x + k, y - k, 1, 1); } };
  tapeX(150, 122, P.y2); tapeX(124, 118, P.k0); tapeX(170, 118, P.k0); tapeX(46, 112, P.u2);
  R(c, P.y2, 140, 126, 6, 1); R(c, P.y2, 156, 126, 6, 1);
  pool(c, 150, 72, 30, 9, P.y3, 0.16);
  pool(c, 118, 92, 16, 6, P.y3, 0.12);
}

// ================================================================ Redtail Freight: dispatch
// A working trucking office: blue-grey block walls with Redtail's red stripe, a charcoal wainscot, rubber coin-tile
// floor; the route board, three time-zone clocks, a load board, a two-sided dispatch island, radios, truck models.
const RT = {
  block: mix(P.s4, P.u4, 0.3), blockL: mix(P.s5, P.u4, 0.3), blockD: mix(P.s3, P.u3, 0.25), mortar: mix(P.s3, P.u2, 0.25),
  wain: mix(P.s1, P.s0, 0.35), wainL: P.s1, wainD: P.s0, scuff: mix(P.s0, P.ink, 0.3),
  rub: mix(P.s1, P.s0, 0.4), rub2: mix(P.s1, P.s0, 0.55), coin: mix(P.s2, P.s1, 0.45), coinD: mix(P.s0, P.ink, 0.2), seam: P.ink2,
};
function rtFloor(x, y) {
  const lx = x % 24, ly = y % 24;
  if (lx === 23 || ly === 23) return RT.seam;
  const cx = (x % 4), cy = (y % 4);
  if (cx === 1 && cy === 1) return RT.coin;
  if (cx === 2 && cy === 2) return RT.coinD;
  return ((((x / 24) | 0) + ((y / 24) | 0)) & 1) ? RT.rub : RT.rub2;
}
function semi(c, x, y, cab = P.r2) { // a tiny model truck, 16 x 7, cab to the right
  R(c, INK, x, y, 11, 6); R(c, P.white, x + 1, y + 1, 9, 4); R(c, P.s4, x + 1, y + 4, 9, 1); R(c, P.r2, x + 2, y + 2, 4, 1);
  R(c, INK, x + 11, y + 1, 5, 5); R(c, cab, x + 12, y + 2, 3, 3); R(c, P.u4, x + 13, y + 2, 2, 1);
  for (const wx of [x + 1, x + 7, x + 13]) { R(c, INK, wx, y + 6, 2, 1); }
}
const RT_PROPS = {
  // a dispatcher's desk facing us: three screens (trucks on the map, the load list, hours), the CB, a phone
  int_rt_desk: [60, 34, (c) => {
    shadow(c, 0, 32, 60);
    R(c, INK, 0, 14, 60, 7); R(c, mix(P.s4, P.c3, 0.4), 1, 15, 58, 4); R(c, P.s5, 1, 15, 58, 1); R(c, P.s3, 1, 19, 58, 1);
    box(c, 1, 20, 58, 12, P.s3, P.s4, P.s2); R(c, P.r2, 2, 22, 56, 2); R(c, P.r1, 2, 24, 56, 1);
    monitor(c, 4, 2, 14, 10, 'map', 14, P.u0); monitor(c, 20, 1, 14, 11, 'list', 15, P.u0); monitor(c, 36, 2, 12, 10, 'grid', 16);
    // CB radio with a coiled cord and a mic, a phone, coffee, a clipboard of bills of lading
    R(c, INK, 49, 8, 10, 6); R(c, P.s0, 50, 9, 8, 4); R(c, P.r3, 51, 10, 3, 1); R(c, P.s3, 55, 10, 2, 2);
    R(c, INK, 52, 4, 4, 4); R(c, P.s1, 53, 5, 2, 2); for (let k = 0; k < 4; k++) R(c, P.s0, 54 + (k & 1), 8 + k, 1, 1);
    R(c, INK, 10, 15, 14, 3); R(c, P.s4, 11, 15, 12, 1);
    R(c, INK, 26, 14, 8, 5); R(c, P.s1, 27, 15, 6, 3); R(c, P.s0, 27, 15, 2, 3);
    mug(c, 36, 14, P.r2);
    R(c, INK, 43, 13, 7, 7); R(c, P.c4, 44, 14, 5, 5); R(c, P.s2, 45, 13, 3, 2); R(c, P.s3, 45, 16, 3, 1); R(c, P.s3, 45, 18, 2, 1);
  }],
  // the other side of the island: monitor backs, a cable bundle, two chairs pushed in
  int_rt_desk_back: [60, 32, (c) => {
    shadow(c, 0, 30, 60);
    for (const mx of [6, 24, 42]) { R(c, INK, mx, 0, 13, 10); R(c, P.s1, mx + 1, 1, 11, 8); R(c, P.s0, mx + 4, 3, 5, 4); R(c, INK, mx + 5, 10, 3, 3); }
    R(c, INK, 0, 11, 60, 8); R(c, mix(P.s4, P.c3, 0.4), 1, 12, 58, 5); R(c, P.s5, 1, 12, 58, 1); R(c, P.s3, 1, 17, 58, 1);
    R(c, P.s0, 16, 12, 30, 1);
    for (const px of [12, 36]) chairBack(c, px, 15, P.s1, P.s2, P.s0);
    papers(c, 52, 15, 5, 2);
  }],
  // the radio cabinet: a low steel cabinet, a scanner, a rack of handhelds charging
  int_rt_radios: [26, 30, (c) => {
    shadow(c, 0, 28, 26);
    box(c, 0, 12, 26, 16, P.s2, P.s3, P.s1); R(c, P.s1, 2, 19, 22, 1); R(c, P.s4, 10, 15, 6, 1); R(c, P.s4, 10, 22, 6, 1);
    R(c, INK, 0, 11, 26, 2); R(c, P.s4, 1, 11, 24, 1);
    R(c, INK, 1, 6, 12, 6); R(c, P.s0, 2, 7, 10, 4); R(c, P.g4, 3, 8, 5, 1); R(c, P.y2, 9, 8, 1, 1); R(c, P.s3, 3, 10, 7, 1);
    for (let k = 0; k < 4; k++) { const hx = 14 + k * 3; R(c, INK, hx, 4, 3, 8); R(c, P.s0, hx + 1, 5, 1, 6); R(c, INK, hx + 1, 0, 1, 4); R(c, k === 2 ? P.y2 : P.g4, hx + 1, 10, 1, 1); }
    R(c, INK, 12, 1, 1, 5);
  }],
  // a low glass case of model trucks and a safe-driving plaque on top
  int_rt_trucks: [42, 32, (c) => {
    shadow(c, 0, 30, 42);
    box(c, 0, 6, 42, 24, P.w1, P.w2, P.w0);
    R(c, INK, 2, 8, 38, 16); R(c, mix(P.u4, P.s5, 0.5), 3, 9, 36, 14);
    R(c, P.s5, 3, 16, 36, 1); R(c, P.s3, 3, 17, 36, 1);
    semi(c, 4, 9); semi(c, 22, 9, P.r1); semi(c, 8, 17, P.u2); semi(c, 24, 17, P.r3);
    for (let k = 0; k < 3; k++) R(c, 'rgba(255,255,255,0.35)', 34 + k, 20 - k * 4, 1, 3);
    R(c, P.w0, 3, 25, 36, 3); R(c, P.y1, 18, 26, 6, 1);
    R(c, INK, 13, 0, 16, 7); R(c, P.y1, 14, 1, 14, 5); R(c, P.y2, 14, 1, 14, 1); ctxt(c, 'SAFE', 21, 1, P.w0);
  }],
  // a pallet of shrink-wrapped boxes
  int_rt_pallet: [34, 28, (c) => {
    shadow(c, 0, 26, 34);
    R(c, INK, 0, 21, 34, 5); R(c, P.w3, 1, 22, 32, 1); R(c, P.w2, 1, 23, 32, 2); for (const px of [2, 15, 29]) R(c, P.w1, px, 23, 3, 2);
    for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) { const bx = 2 + k * 10, by = 12 - r * 10; box(c, bx, by, 11, 10, P.c2, P.c3, P.c1); R(c, P.c1, bx + 1, by + 4, 9, 1); }
    R(c, P.white, 4, 14, 4, 3); R(c, P.r2, 4, 14, 4, 1);
    for (let y = 2; y < 22; y++) R(c, 'rgba(255,255,255,0.18)', 2 + ((y * 3) % 5), y, 1, 1);
    R(c, 'rgba(182,225,240,0.22)', 2, 2, 30, 20);
  }],
  // a hand truck
  int_rt_dolly: [14, 30, (c) => {
    shadow(c, 0, 28, 14);
    R(c, INK, 2, 0, 2, 26); R(c, INK, 10, 0, 2, 26); R(c, P.r2, 2, 1, 1, 24); R(c, P.r2, 10, 1, 1, 24);
    R(c, INK, 2, 0, 10, 2); for (let k = 0; k < 3; k++) R(c, INK, 4, 7 + k * 6, 6, 1);
    R(c, INK, 1, 24, 12, 2); R(c, P.s3, 2, 24, 10, 1);
    for (const wx of [0, 9]) { R(c, INK, wx, 25, 5, 5); R(c, P.s1, wx + 1, 26, 3, 3); R(c, P.s3, wx + 2, 27, 1, 1); }
  }],
  // two truck tyres stacked
  int_rt_tires: [24, 22, (c) => {
    shadow(c, 0, 20, 24);
    for (const ty of [13, 6]) { blob(c, 12, ty, 11.5, 5, P.s0, P.s1, P.ink2); R(c, INK, 6, ty - 1, 12, 3); R(c, P.s2, 7, ty - 1, 10, 1); for (let k = 0; k < 8; k++) R(c, P.ink2, 2 + k * 3, ty + 3, 1, 1); }
  }],
  // the drivers' check-in window: a counter, a sliding glass pane, a bell, a pen on a chain
  int_rt_checkin: [50, 40, (c) => {
    shadow(c, 0, 38, 50);
    R(c, INK, 0, 0, 50, 22); R(c, RT.block, 1, 1, 48, 20);
    R(c, INK, 8, 3, 34, 16); R(c, 'rgba(182,225,240,0.5)', 9, 4, 32, 14); R(c, P.s0, 9, 4, 32, 6); R(c, P.s1, 25, 4, 1, 14);
    R(c, 'rgba(255,255,255,0.45)', 12, 5, 1, 6); R(c, 'rgba(255,255,255,0.45)', 28, 5, 1, 6);
    R(c, P.r2, 9, 4, 32, 7); ctxt(c, 'DRIVERS', 25, 5, P.white);
    R(c, INK, 0, 21, 50, 5); R(c, P.s4, 1, 22, 48, 2); R(c, P.s5, 1, 22, 48, 1);
    box(c, 1, 25, 48, 12, P.s1, P.s2, P.s0); R(c, P.r2, 2, 28, 46, 1);
    R(c, INK, 12, 19, 4, 3); R(c, P.y2, 13, 19, 2, 1); R(c, INK, 30, 19, 9, 3); R(c, P.c4, 31, 20, 7, 1); for (let k = 0; k < 4; k++) R(c, P.s3, 39 + k, 21 - (k & 1), 1, 1);
  }],
};
function rtDecor(ctx, K, info) {
  retex(ctx, {
    [RT.block]: (x, y) => {
      const row = ((y - 6) / 6) | 0, ly = (y - 6) % 6, lx = (x + 2016 + (row & 1) * 6) % 12;
      if (ly === 5 || lx === 11) return RT.mortar;
      if (ly === 0 || lx === 0) return RT.blockL;
      return hash2(x, y) % 29 === 0 ? RT.blockD : null;
    },
    [RT.wain]: (x, y) => (hash2(x >> 2, y) % 13 === 0 && y > 33 ? RT.scuff : (x + 2016) % 32 === 0 ? RT.wainD : null),
  });
  const c = ctx;
  // three clocks for the time zones the trucks run through
  [['PT', 120], ['CT', 134], ['ET', 148]].forEach(([lab, cx]) => { clock(c, cx, 14, INK); ctxt(c, lab, cx, 21, P.s0); });
  // the load board: cards in columns
  const bx = 156, by = 9, bw = 34, bh = 25;
  R(c, SH, bx + 1, by + bh, bw, 1); box(c, bx, by, bw, bh, P.c4, P.white, P.c3);
  R(c, P.r2, bx + 1, by + 1, bw - 2, 6); ctxt(c, 'LOADS', bx + bw / 2, by + 2, P.white);
  for (let k = 0; k < 4; k++) for (let r = 0; r < 4; r++) { if ((k + r * 3) % 5 === 4) continue; const col = [P.y3, P.white, P.k1, P.u4, P.g4][(k * 2 + r) % 5]; R(c, INK, bx + 3 + k * 8, by + 9 + r * 4, 7, 3); R(c, col, bx + 3 + k * 8, by + 9 + r * 4, 6, 2); }
  // left wing: the brand, a red tail feather fan; "miles safe" sign
  signBoard(c, -82, 10, 38, 20, P.r1, P.c4, ['REDTAIL', 'FREIGHT'], P.white);
  for (let k = 0; k < 5; k++) { const a = -0.9 + k * 0.45; for (let s = 3; s < 9; s++) R(c, k & 1 ? P.y1 : P.r2, Math.round(-30 + Math.cos(a - Math.PI / 2) * s), Math.round(24 + Math.sin(a - Math.PI / 2) * s), 1, 1); }
  R(c, INK, -32, 23, 4, 3); R(c, P.w1, -31, 24, 2, 1);
  // right wing: the terminal yard map with its dock doors
  framed(c, 196, 10, 46, 24, P.s1, (c2, x, y, w, h) => {
    R(c2, mix(P.s4, P.c4, 0.4), x, y, w, h);
    R(c2, P.s2, x + 2, y + 2, w - 4, 6); for (let k = 0; k < 9; k++) { R(c2, P.s0, x + 3 + k * 4, y + 3, 3, 4); R(c2, P.white, x + 4 + k * 4, y + 3, 1, 1); }
    for (let k = 0; k < 6; k++) R(c2, k === 2 ? P.r2 : P.white, x + 4 + k * 6, y + 10, 4, 6);
    R(c2, P.y1, x, y + h - 3, w, 1);
  });
  // floor: a red line to the check-in window, tyre marks
  for (let x = -84; x < 0; x++) if ((x & 3) < 3) R(c, rgba(P.r2, 0.55), x, 114, 1, 2);
  for (let k = 0; k < 5; k++) R(c, rgba(P.ink, 0.25), 206 + k * 13, 120 + (k % 2) * 4, 8, 1);
}

// ================================================================ Ostrander Customs Brokerage: entry desks
// Orderly and maritime: pale blue shiplap over navy panelling with a brass rail, an oak parquet floor with a compass
// rug; the port map, signal-flag bunting, the broker's licence, entry desks with stamps, a wall of tariff schedules.
const OS = {
  lap: mix(P.u4, P.s4, 0.5), lapL: mix(P.u4, P.white, 0.4), lapD: mix(P.u3, P.s3, 0.45), gap: mix(P.u2, P.s2, 0.5),
  navy: mix(P.u0, P.u1, 0.35), navyL: mix(P.u1, P.u2, 0.3), navyD: P.u0,
  oak: [mix(P.w3, P.w2, 0.2), mix(P.w3, P.w4, 0.15), mix(P.w3, P.w2, 0.4)], oakL: mix(P.w4, P.w3, 0.5), seam: P.w1, seamD: P.w0,
};
function osFloor(x, y) {
  const bx = x >> 4, by = y >> 4, lx = x & 15, ly = y & 15, alt = (bx + by) & 1;
  if (lx === 15 || ly === 15) return OS.seamD;
  const t = alt ? ly : lx, plank = t >> 2, inP = t & 3;
  if (inP === 3) return OS.seam;
  if (inP === 0) return OS.oakL;
  const c = OS.oak[hash2(bx * 4 + plank, by) % 3];
  return (hash2(x, y) % 19 === 0) ? mix(c, P.w1, 0.3) : c;
}
const OS_PROPS = {
  // an entry desk: navy with brass trim, the entry form on screen, in/out trays, a stamp and pad, a banker's lamp
  int_os_desk: [56, 34, (c) => {
    shadow(c, 0, 32, 56);
    R(c, INK, 0, 14, 56, 7); R(c, P.w2, 1, 15, 54, 4); R(c, P.w3, 1, 15, 54, 1); R(c, P.w1, 1, 19, 54, 1);
    box(c, 1, 20, 54, 12, OS.navy, OS.navyL, OS.navyD); R(c, P.y1, 2, 21, 52, 1);
    for (const dx of [5, 37]) { R(c, OS.navyD, dx, 23, 14, 7); R(c, OS.navyL, dx, 23, 14, 1); R(c, P.y2, dx + 6, 26, 2, 1); }
    monitor(c, 20, 2, 15, 11, 'form', 18);
    // stacked in/out trays of entry forms
    for (let k = 0; k < 2; k++) { R(c, INK, 3, 9 - k * 4, 12, 4); R(c, P.s3, 4, 10 - k * 4, 10, 2); R(c, P.white, 5, 8 - k * 4, 8, 2); R(c, P.s4, 5, 9 - k * 4, 8, 1); }
    // a stamped form, the stamp and its pad
    R(c, INK, 36, 15, 10, 5); R(c, P.white, 37, 16, 8, 3); R(c, P.r2, 41, 16, 3, 2); R(c, P.s3, 38, 17, 2, 1);
    R(c, INK, 47, 11, 4, 6); R(c, P.w1, 48, 11, 2, 3); R(c, P.r2, 48, 15, 2, 1); R(c, INK, 46, 17, 7, 3); R(c, P.r1, 47, 18, 5, 1);
    // banker's lamp, magnifier
    R(c, INK, 38, 3, 10, 4); R(c, P.g1, 39, 4, 8, 2); R(c, P.g2, 39, 4, 8, 1); R(c, P.y3, 40, 6, 6, 1); R(c, INK, 42, 7, 2, 6); R(c, P.y1, 42, 7, 1, 5); R(c, INK, 40, 12, 6, 2); R(c, P.y1, 41, 12, 4, 1);
    disc(c, 16.5, 16.5, 2.4, (dx, dy, d) => (d > 1.6 ? P.y1 : 'rgba(182,225,240,0.8)')); R(c, P.w1, 18, 18, 3, 1);
  }],
  // the tariff schedules: a tall case of identical binders, colour-coded by section
  int_os_tariffs: [38, 50, (c) => {
    shadow(c, 0, 48, 38);
    box(c, 0, 2, 38, 46, OS.navy, OS.navyL, OS.navyD); R(c, INK, 0, 0, 38, 4); R(c, P.y1, 1, 1, 36, 1);
    const sec = [P.u2, P.r1, P.g1, P.y0, P.p0];
    for (let s = 0; s < 4; s++) {
      const sy = 6 + s * 10;
      R(c, P.u0, 2, sy, 34, 9);
      for (let k = 0; k < 7; k++) {
        const bx = 3 + k * 5, col = sec[(s * 2 + (k >> 2)) % 5];
        if (s === 2 && k === 5) { R(c, col, bx + 1, sy + 3, 6, 2); continue; } // one lying flat, in use
        R(c, INK, bx, sy + 1, 5, 8); R(c, col, bx + 1, sy + 2, 3, 7); R(c, mix(col, P.white, 0.3), bx + 1, sy + 2, 1, 7); R(c, P.white, bx + 1, sy + 4, 3, 2); R(c, P.s3, bx + 2, sy + 5, 1, 1);
      }
      R(c, P.y1, 2, sy + 9, 34, 1);
    }
  }],
  // a display plinth of model containers under a little gantry crane
  int_os_containers: [36, 34, (c) => {
    shadow(c, 0, 32, 36);
    box(c, 2, 22, 32, 10, P.w2, P.w3, P.w1); R(c, P.y1, 12, 26, 12, 2);
    const ctr = (x, y, col) => { R(c, INK, x, y, 11, 6); R(c, col, x + 1, y + 1, 9, 4); for (let k = 0; k < 4; k++) R(c, mix(col, INK, 0.25), x + 2 + k * 2, y + 1, 1, 4); R(c, mix(col, P.white, 0.35), x + 1, y + 1, 9, 1); };
    ctr(4, 16, P.r2); ctr(14, 16, P.u2); ctr(24, 16, P.g2); ctr(9, 11, P.y0); ctr(19, 11, P.t1); ctr(14, 6, P.s3);
    R(c, INK, 2, 0, 2, 22); R(c, INK, 32, 0, 2, 22); R(c, INK, 2, 0, 32, 2); R(c, P.y2, 3, 0, 30, 1); R(c, P.y2, 3, 1, 1, 20); R(c, P.y2, 33, 1, 1, 20);
    R(c, INK, 20, 2, 1, 4); R(c, INK, 18, 5, 5, 1);
  }],
  // a model container ship in a glass case
  int_os_ship: [42, 32, (c) => {
    shadow(c, 0, 30, 42);
    for (const lx of [4, 35]) R(c, INK, lx, 20, 3, 10);
    box(c, 0, 17, 42, 5, P.w2, P.w3, P.w1);
    R(c, INK, 1, 0, 40, 18); R(c, 'rgba(182,225,240,0.25)', 2, 1, 38, 16);
    R(c, INK, 4, 10, 34, 6); R(c, P.u1, 5, 11, 32, 3); R(c, P.r1, 5, 14, 32, 1); R(c, INK, 3, 10, 2, 4); R(c, INK, 37, 10, 2, 4);
    for (let k = 0; k < 6; k++) { R(c, [P.r2, P.u2, P.g2, P.y0, P.t1, P.s3][k], 8 + k * 4, 6 + ((k * 7) % 3), 3, 4 - ((k * 7) % 3)); }
    R(c, INK, 30, 3, 5, 7); R(c, P.white, 31, 4, 3, 5); R(c, P.u2, 31, 5, 3, 1);
    R(c, 'rgba(255,255,255,0.4)', 6, 2, 1, 6); R(c, 'rgba(255,255,255,0.4)', 7, 2, 1, 2);
  }],
  // a lateral file of entries with a stack of folders on top
  int_os_files: [32, 36, (c) => {
    shadow(c, 0, 34, 32);
    box(c, 0, 6, 32, 28, OS.navy, OS.navyL, OS.navyD);
    for (let k = 0; k < 3; k++) { const y = 9 + k * 8; R(c, OS.navyD, 2, y + 6, 28, 1); R(c, P.white, 4, y + 1, 7, 3); R(c, P.y1, 13, y + 2, 6, 1); }
    for (let k = 0; k < 3; k++) { const fy = 4 - k * 2, fx = 4 + (k & 1) * 2; R(c, INK, fx, fy, 18, 3); R(c, [P.y3, P.c4, P.u4][k], fx + 1, fy + 1, 16, 1); R(c, [P.y1, P.r2, P.u2][k], fx + 12, fy, 4, 1); }
    R(c, P.white, 22, 0, 6, 6); R(c, INK, 21, 0, 1, 6); R(c, P.s3, 23, 2, 4, 1); R(c, P.r2, 25, 4, 2, 1);
  }],
};
// a string of maritime signal flags
function signalFlags(c, x0, x1, y) {
  const pats = [
    (x, yy) => P.y2, (x, yy) => (((x >> 1) + (yy >> 1)) & 1 ? P.u2 : P.white), (x, yy) => (x < 3 ? P.white : P.r2),
    (x, yy) => (yy < 2 ? P.u2 : yy < 3 ? P.y2 : P.u2), (x, yy) => (Math.abs(x - 2) + Math.abs(yy - 2) < 2 ? P.r2 : P.y2), (x, yy) => (yy < 2 ? P.r2 : P.white),
  ];
  let k = 0;
  for (let x = x0; x <= x1; x++) {
    const t = (x - x0) / Math.max(1, x1 - x0), yy = Math.round(y + 1.4 * Math.sin(Math.PI * t));
    R(c, P.s1, x, yy, 1, 1);
    if ((x - x0) % 8 === 2 && x + 5 <= x1) {
      const f = pats[k++ % pats.length];
      R(c, INK, x, yy + 1, 6, 6);
      for (let py = 0; py < 4; py++) for (let px = 0; px < 4; px++) R(c, f(px + (px > 1 ? 1 : 0), py + (py > 1 ? 1 : 0)), x + 1 + px, yy + 2 + py, 1, 1);
    }
  }
}
function osDecor(ctx, K, info) {
  retex(ctx, {
    [OS.lap]: (x, y) => { const ly = (y - 6) % 4; return ly === 3 ? OS.gap : ly === 0 ? OS.lapL : (hash2(x >> 3, y) % 17 === 0 ? OS.lapD : null); },
    [OS.navy]: (x, y) => {
      const lx = (x + 2016) % 16, ly = y - 30;
      if (ly < 1 || ly > 5) return null;
      if (lx === 2 || ly === 1) return (lx >= 2 && lx <= 13) ? OS.navyD : null;
      if (lx === 13 || ly === 5) return (lx >= 2 && lx <= 13) ? OS.navyL : null;
      return null;
    },
  });
  const c = ctx;
  signalFlags(c, -82, 190, 5);
  signBoard(c, 6, 15, 42, 16, OS.navyD, P.y1, ['OSTRANDER', 'CUSTOMS'], [P.y2, P.c4]);
  // a brass ship's clock, the broker's licence, a little HTS poster
  disc(c, 122, 22, 6.6, (dx, dy, d) => (d > 5.8 ? INK : d > 4.7 ? (dx + dy < 0 ? P.y2 : P.y1) : (dx + dy < -2 ? P.white : P.c4)));
  R(c, INK, 121, 19, 1, 3); R(c, INK, 122, 21, 2, 1);
  framed(c, 130, 14, 18, 20, P.y1, (c2, x, y, w, h) => {
    R(c2, P.c4, x, y, w, h); R(c2, P.u1, x + 2, y + 1, w - 4, 1); for (let k = 0; k < 4; k++) R(c2, P.s3, x + 2, y + 4 + k * 2, w - 4 - (k & 1) * 3, 1);
    disc(c2, x + w - 4, y + h - 3, 2.2, () => P.r2); R(c2, P.y2, x + w - 5, y + h - 4, 1, 1);
  });
  R(c, SH, 175, 34, 14, 1); R(c, INK, 174, 14, 14, 20); R(c, P.white, 175, 15, 12, 18); R(c, P.u1, 175, 15, 12, 6); ctxt(c, 'HTS', 181, 15, P.white);
  for (let k = 0; k < 5; k++) R(c, P.s3, 176, 23 + k * 2, 10 - (k % 3), 1);
  // left wing: a framed painting of a ship in a gale
  framed(c, -56, 14, 24, 16, P.y1, (c2, x, y, w, h) => {
    R(c2, P.s3, x, y, w, h); R(c2, P.s4, x, y, w, 3); for (let xx = 0; xx < w; xx++) R(c2, P.u1, x + xx, y + 6 + Math.round(Math.sin(xx * 0.8) * 1.2), 1, h - 6);
    R(c2, P.u2, x, y + h - 2, w, 2); R(c2, P.w1, x + 6, y + 5, 8, 3); R(c2, P.white, x + 8, y + 1, 1, 4); R(c2, P.white, x + 11, y + 2, 1, 3);
  });
  // a compass rose rug in the middle of the floor
  const cx = 100, cy = 100, rx = 26, ry = 15;
  R(c, SH, cx - rx + 2, cy + ry + 1, 2 * rx - 3, 1);
  for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) {
    const dx = (x - cx) / rx, dy = (y - cy) / ry, d = Math.hypot(dx, dy);
    if (d > 1) continue;
    let col = d > 0.94 ? INK : d > 0.86 ? P.y1 : d > 0.8 ? OS.navyD : OS.navy;
    const ax = Math.abs(x - cx) / rx, ay = Math.abs(y - cy) / ry;
    if (d <= 0.8 && (ax * 7 + ay < 0.6 || ay * 7 + ax < 0.6 || (ax < 0.05) || (ay < 0.06))) col = P.c4;
    if (d <= 0.8 && Math.abs(ax - ay) < 0.06 && d < 0.5) col = P.y2;
    R(c, col, x, y);
  }
  // a navy runner up from the door
  for (let y = 116; y < 144; y++) for (let x = 86; x < 106; x++) R(c, x === 86 || x === 105 ? INK : x === 87 || x === 104 ? P.y1 : OS.navy, x, y);
}

// ================================================================ rooms
export const PARK_ROOMS = {
  'ed-advising-01': {
    look: 'park', vault: false, logo: 'plaque', rugs: [],
    walls: { upper: WY.wall, upper2: WY.wall2, wainTop: 28, wain: WY.wain, wainL: WY.wainL, wainD: WY.wainD, rail: P.y1, railL: P.y2, base: P.g0 },
    windowFrame: [P.white, P.s4],
    floor: wyFloor,
    whiteboard: (ctx, K, wb) => {
      // the course planner: a cork board with a week grid of course blocks
      const { x, y, w, h } = wb, c = ctx;
      R(c, SH, x + 1, y + h, w, 1); R(c, SH2, x + 2, y + h + 1, w, 1);
      R(c, INK, x, y, w, h); R(c, P.w3, x + 1, y + 1, w - 2, h - 2); R(c, P.w4, x + 1, y + 1, w - 2, 1);
      for (let yy = y + 2; yy < y + h - 2; yy++) for (let xx = x + 2; xx < x + w - 2; xx++) R(c, hash2(xx, yy) % 5 === 0 ? mix(P.w4, P.c2, 0.5) : mix(P.w4, P.c3, 0.35), xx, yy);
      R(c, P.g1, x + 2, y + 2, w - 4, 6); ctxt(c, 'FALL TERM', x + w / 2, y + 3, P.y2);
      const days = 5, cw = Math.floor((w - 8) / days);
      for (let d = 0; d < days; d++) {
        const dx = x + 4 + d * cw;
        R(c, P.white, dx, y + 9, cw - 1, 1);
        const blocks = [[P.u3, 2, 3], [P.y2, 6, 4], [P.k1, 11, 3], [P.t3, 9, 3], [P.r3, 3, 2], [P.g4, 13, 2]];
        for (let b = 0; b < 3; b++) { const [col, top, hh] = blocks[(d * 2 + b) % blocks.length]; if (y + 10 + top + hh >= y + h - 2) continue; R(c, INK, dx, y + 10 + top, cw - 1, hh); R(c, col, dx, y + 10 + top, cw - 2, hh - 1); R(c, mix(col, P.white, 0.45), dx, y + 10 + top, cw - 2, 1); }
      }
      for (const [px, py, col] of [[x + 3, y + 2, P.r2], [x + w - 4, y + 2, P.u2], [x + 3, y + h - 3, P.y1], [x + w - 4, y + h - 3, P.g3]]) R(c, col, px, py, 1, 1);
    },
    decor: wyDecor,
    props: own(WY_PROPS),
    layout: {
      whiteboard: { x: 50, y: 10, w: 48, h: 23 },
      windows: [[6, 22], [156, 22]],
      logo: L0,
      props: [
        ['int_wy_desk', 44, 96], ['int_wy_chair', 36, 112], ['int_wy_chair', 54, 112],
        ['int_wy_desk', 148, 96], ['int_wy_chair', 140, 112], ['int_wy_chair', 158, 112],
        ['int_wy_rack', 22, 130], ['int_wy_kiosk', 62, 126],
        ['int_wy_study', 164, 134],
        ['int_wy_lowshelf', 74, 58], ['int_wy_tea', 128, 62],
        ['door_mat', 96, 148, 1],
      ],
      decor: [['int_tall_plant', 102, 60], ['plant_pot', 182, 64]],
      decorB: [['plant_pot', 102, 58], ['int_tall_plant', 182, 66]],
      spots: [[44, 80, 'down'], [148, 80, 'down'], [76, 70, 'down'], [152, 116, 'down']],
      extra: [[112, 74], [96, 72]],
      exec: { x: 124, y: 136, facing: 'left' }, teammate: { x: 74, y: 140, facing: 'right' },
      // left wing: the quad lounge; right wing: the transfer and careers corner
      wing: [
        ['sofa', -44, 64], ['int_wy_owl', -12, 66], ['int_wy_lamp', -76, 84],
        ['int_wy_beanbag_g', -62, 96], ['int_wy_beanbag_y', -30, 100], ['int_wy_beanbag_p', -56, 120], ['int_wy_crate', -28, 122],
        ['int_tall_plant', -76, 142],
        ['int_wy_easel', 206, 72], ['bookshelf', 262, 64], ['meeting_table', 238, 112], ['chair', 214, 106], ['chair', 262, 106],
        ['plant_pot', 206, 142], ['water_cooler', 268, 140],
      ],
    },
  },
  'ed-grading-01': {
    look: 'park', vault: false, logo: 'plaque', rugs: [],
    walls: { upper: BH.block, upper2: BH.blockD, wainTop: 30, wain: BH.tile, wainL: BH.tileL, wainD: P.r0, rail: BH.gold, railL: P.y3, base: P.r0 },
    windowFrame: [P.s5, P.s3],
    floor: bhFloor,
    whiteboard: (ctx, K, wb) => {
      // a classroom whiteboard with the essay rubric drawn in marker, magnets and a sticky note
      const { x, y, w, h } = wb, c = ctx;
      R(c, SH, x + 1, y + h, w, 1); box(c, x, y, w, h, P.white, null, null); frame(c, x + 1, y + 1, w - 2, h - 2, P.s3); R(c, P.s4, x + 1, y + 1, w - 2, 1);
      txt(c, 'RUBRIC', x + 3, y + 3, P.r2);
      const gx = x + 3, gy = y + 9, cw = 8;
      for (let k = 0; k <= 4; k++) R(c, P.s1, gx + 10 + k * cw, gy, 1, h - 12);
      for (let r = 0; r <= 3; r++) R(c, P.s1, gx, gy + r * 4, w - 8, 1);
      for (let k = 0; k < 4; k++) R(c, [P.r2, P.y1, P.u2, P.g2][k], gx + 13 + k * cw, gy - 2, 3, 1);
      for (let r = 0; r < 3; r++) { R(c, P.u2, gx + 1, gy + 2 + r * 4, 7, 1); R(c, P.g2, gx + 13 + ((r * 2 + 1) % 4) * cw, gy + 1 + r * 4, 3, 2); }
      R(c, P.y2, x + w - 9, y + 2, 6, 5); R(c, P.y1, x + w - 9, y + 6, 6, 1);
      R(c, P.r2, x + 24, y + 2, 2, 2); R(c, P.u2, x + 30, y + 2, 2, 2);
      R(c, INK, x + 4, y + h, w - 8, 2); R(c, P.s3, x + 5, y + h, w - 10, 1); R(c, P.r2, x + 7, y + h - 1, 3, 1); R(c, P.g2, x + 11, y + h - 1, 3, 1); R(c, P.u2, x + 15, y + h - 1, 3, 1);
    },
    decor: bhDecor,
    props: own(BH_PROPS),
    layout: {
      whiteboard: { x: 66, y: 9, w: 48, h: 24 },
      windows: [[6, 22], [168, 22]],
      wingWindows: [[248, 22]],
      logo: L0,
      props: [
        ['int_bh_grade', 52, 104], ['int_bh_box', 12, 104], ['int_bh_box', 12, 122], ['int_bh_box', 30, 124],
        ['int_bh_trophy', 132, 60], ['int_bh_fountain', 46, 54],
        ['int_copier', 166, 134], ['int_bh_bench', 40, 140],
        ['door_mat', 96, 148, 1],
      ],
      decor: [['plant_pot', 182, 64]],
      decorB: [['int_tall_plant', 182, 66]],
      spots: [[38, 86, 'down'], [66, 86, 'down'], [132, 74, 'down'], [150, 110, 'left']],
      extra: [[110, 68], [98, 70]],
      exec: { x: 124, y: 136, facing: 'left' }, teammate: { x: 72, y: 140, facing: 'right' },
      // left wing: the locker hall with a bench; right wing: staff mail, the laptop cart, more essays
      wing: [
        ['int_bh_lockers', -62, 58], ['int_bh_lockers', -20, 58], ['int_bh_bench', -44, 96], ['int_tall_plant', -76, 142], ['int_bh_box', -16, 128],
        ['int_bh_cubbies', 214, 56], ['int_bh_cart', 264, 100], ['int_bh_box', 214, 122], ['int_bh_box', 232, 126], ['int_filing_cabinet', 268, 64], ['plant_pot', 206, 142],
      ],
    },
  },
  'en-field-01': {
    look: 'park', vault: false, logo: 'plaque', rugs: [],
    walls: { upper: KR.steel, upper2: KR.ribD, wainTop: 29, wain: KR.plate, wainL: KR.plateL, wainD: KR.plateD, rail: KR.rail, railL: P.y3, base: P.s0 },
    windowFrame: [P.s3, P.s1],
    floor: krFloor,
    whiteboard: (ctx, K, wb) => {
      // the grid map: lines and substations over the ridge, a fault flagged in red, crews pinned
      const { x, y, w, h } = wb, c = ctx;
      R(c, SH, x + 1, y + h, w, 1); R(c, SH2, x + 2, y + h + 1, w, 1);
      R(c, INK, x, y, w, h); R(c, P.s1, x + 1, y + 1, w - 2, h - 2);
      const ix = x + 2, iy = y + 2, iw = w - 4, ih = h - 4;
      for (let yy = 0; yy < ih; yy++) for (let xx = 0; xx < iw; xx++) {
        const v = Math.sin(xx * 0.18 + 1.2) * 3 + Math.cos(yy * 0.4 + xx * 0.07) * 2;
        R(c, (xx % 8 === 0 || yy % 6 === 0) ? mix(P.u0, P.u1, 0.45) : v > 2.4 ? mix(P.u0, P.g1, 0.5) : v > 0.6 ? mix(P.u0, P.g1, 0.3) : P.u0, ix + xx, iy + yy);
      }
      for (let xx = 0; xx < iw; xx++) R(c, P.u2, ix + xx, iy + ih - 5 + Math.round(Math.sin(xx * 0.3) * 1.2), 1, 1);
      const subs = [[6, 4], [22, 9], [40, 5], [52, 14], [30, 16], [12, 15]];
      const line = (a, b, col) => { const [x1, y1] = subs[a], [x2, y2] = subs[b], n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)); for (let k = 0; k <= n; k++) R(c, col, ix + Math.round(x1 + (x2 - x1) * k / n), iy + Math.round(y1 + (y2 - y1) * k / n), 1, 1); };
      line(0, 1, P.y1); line(1, 2, P.y1); line(2, 3, P.y1); line(1, 4, P.y2); line(4, 5, P.y2); line(0, 5, P.y2); line(4, 3, P.y1);
      for (const [sx, sy] of subs) { R(c, INK, ix + sx - 1, iy + sy - 1, 3, 3); R(c, P.white, ix + sx, iy + sy, 1, 1); }
      // the fault, and crew pins
      const fx = ix + 46, fy = iy + 9;
      R(c, P.r3, fx - 1, fy - 1, 3, 3); R(c, P.r2, fx - 2, fy, 5, 1); R(c, P.r2, fx, fy - 2, 1, 5); R(c, rgba(P.r3, 0.3), fx - 3, fy - 3, 7, 7);
      for (const [px, py, col] of [[18, 3, P.g4], [35, 13, P.g4], [44, 12, P.y2]]) { R(c, INK, ix + px, iy + py, 1, 4); R(c, col, ix + px + 1, iy + py, 2, 2); }
      R(c, INK, x + 2, y + h - 7, 18, 5); R(c, P.s5, x + 3, y + h - 6, 16, 3); R(c, P.y1, x + 4, y + h - 5, 3, 1); R(c, P.y2, x + 4, y + h - 4, 3, 1); R(c, P.s2, x + 8, y + h - 5, 9, 1); R(c, P.s2, x + 8, y + h - 4, 7, 1);
      R(c, INK, x + w - 22, y + 2, 20, 7); R(c, P.u1, x + w - 21, y + 3, 18, 5); txt(c, 'GRID', x + w - 20, y + 3, P.white);
    },
    decor: krDecor,
    props: own(KR_PROPS),
    layout: {
      whiteboard: { x: 48, y: 8, w: 62, h: 26 },
      windows: [[4, 22]],
      wingWindows: [[-38, 22], [248, 22]],
      logo: L0,
      props: [
        ['int_kr_console', 48, 100], ['int_kr_plan', 148, 102],
        ['int_kr_cones', 16, 134], ['int_kr_chest', 172, 136], ['int_filing_cabinet', 178, 62], ['int_kr_aid', 14, 62],
        ['door_mat', 96, 148, 1],
      ],
      decor: [['plant_pot', 116, 60]],
      decorB: [['int_tall_plant', 116, 62]],
      spots: [[34, 84, 'down'], [62, 84, 'down'], [148, 86, 'down'], [96, 66, 'down']],
      extra: [[128, 70], [80, 68]],
      exec: { x: 124, y: 136, facing: 'left' }, teammate: { x: 70, y: 140, facing: 'right' },
      // left wing: the crew room under the hat rack; right wing: the yard bay with gear, a transformer and a reel
      wing: [
        ['int_bh_bench', -50, 72], ['int_kr_reel', -26, 124], ['int_kr_cones', -72, 130], ['water_cooler', -10, 70],
        ['int_kr_locker', 214, 60], ['int_kr_xfmr', 244, 108], ['int_kr_reel', 210, 136], ['int_kr_chest', 268, 136], ['int_kr_cones', 270, 76],
      ],
    },
  },
  'en-outage-01': {
    look: 'park', vault: false, logo: 'plaque', rugs: [],
    walls: { upper: TV.sage, upper2: TV.sageD, wainTop: 27, wain: TV.pine, wainL: TV.pineL, wainD: P.w2, rail: P.w2, railL: P.w3, base: P.w0 },
    windowFrame: [P.c4, P.c2],
    floor: tvFloor,
    whiteboard: (ctx, K, wb) => {
      // the outage map on a big screen: the co-op's counties, outages as coloured patches, trucks, the count
      const { x, y, w, h } = wb, c = ctx;
      R(c, SH, x + 1, y + h, w, 1); R(c, SH2, x + 2, y + h + 1, w, 1);
      R(c, INK, x, y, w, h); R(c, P.s0, x + 1, y + 1, w - 2, h - 2);
      const ix = x + 2, iy = y + 2, iw = w - 4, ih = h - 4;
      R(c, mix(P.g0, P.u0, 0.4), ix, iy, iw, ih);
      for (let yy = 0; yy < ih; yy++) for (let xx = 0; xx < iw; xx++) {
        const cx = xx + Math.round(Math.sin(yy * 0.5) * 1.5), cy = yy + Math.round(Math.cos(xx * 0.3));
        if (cx % 14 === 0 || cy % 9 === 0) R(c, mix(P.g1, P.s3, 0.35), ix + xx, iy + yy);
      }
      for (let xx = 0; xx < iw; xx++) R(c, P.u2, ix + xx, iy + 12 + Math.round(Math.sin(xx * 0.25) * 2), 1, 1);
      const blot = (bx, by, r, col) => { for (let yy = -r; yy <= r; yy++) for (let xx = -r - 1; xx <= r + 1; xx++) if ((xx * xx) / ((r + 1) * (r + 1)) + (yy * yy) / (r * r) <= 1 && hash2(bx + xx, by + yy) % 5) R(c, col, ix + bx + xx, iy + by + yy); };
      blot(9, 6, 3, P.r2); blot(25, 15, 2, P.y1); blot(36, 5, 2, P.r3); blot(45, 16, 2, P.y2); blot(18, 17, 1, P.y2);
      for (const [tx, ty] of [[14, 8], [30, 12], [41, 7]]) { R(c, INK, ix + tx, iy + ty, 4, 3); R(c, P.white, ix + tx + 1, iy + ty, 2, 2); }
      R(c, P.ink2, x + w - 18, y + 2, 16, 11); txt(c, 'OUT', x + w - 16, y + 3, P.s4); txt(c, '1204', x + w - 18, y + 8, P.r3);
      R(c, 'rgba(255,255,255,0.12)', x + 2, y + 2, 1, h - 4);
      R(c, INK, x + (w >> 1) - 4, y + h, 8, 2); R(c, P.s1, x + (w >> 1) - 3, y + h, 6, 1);
    },
    decor: tvDecor,
    props: own(TV_PROPS),
    layout: {
      whiteboard: { x: 52, y: 8, w: 52, h: 25 },
      windows: [[6, 22]],
      wingWindows: [[-74 + 46, 22], [248, 22]],
      logo: L0,
      props: [
        ['int_tv_counter', 140, 88], ['int_tv_desk', 38, 98],
        ['int_tv_drop', 174, 130], ['int_waiting_chairs', 36, 136],
        ['door_mat', 96, 148, 1],
      ],
      decor: [['plant_pot', 184, 62], ['plant_pot', 14, 64]],
      decorB: [['int_tall_plant', 184, 64], ['plant_pot', 14, 64]],
      spots: [[124, 70, 'down'], [156, 70, 'down'], [38, 82, 'down'], [80, 66, 'down']],
      extra: [[96, 70], [104, 76]],
      exec: { x: 126, y: 136, facing: 'left' }, teammate: { x: 72, y: 140, facing: 'right' },
      // left wing: the members' corner with a rocker, coffee and the kids' safety display; right wing: the storm room
      wing: [
        ['int_tv_rocker', -62, 104], ['int_tv_coffee', -16, 66], ['int_tv_diorama', -44, 132], ['int_tall_plant', -78, 140], ['sofa', -60, 66],
        ['int_tv_phones', 230, 98], ['chair', 214, 84], ['chair', 246, 84], ['int_filing_cabinet', 268, 64], ['water_cooler', 268, 138], ['plant_pot', 206, 140],
      ],
    },
  },
  'tc-billing-01': {
    look: 'park', vault: false, logo: 'plaque', rugs: [],
    walls: { upper: CL.felt, upper2: CL.felt2, wainTop: 29, wain: CL.slate, wainL: CL.slateL, wainD: CL.slateD, rail: CL.copper, railL: CL.copperL, base: P.s0 },
    windowFrame: [P.s4, P.s2],
    floor: clFloor,
    whiteboard: (ctx, K, wb) => {
      // the live queue board: three LED tiles (queue, wait, SLA) and a ticker
      const { x, y, w, h } = wb, c = ctx;
      R(c, SH, x + 1, y + h, w, 1); R(c, SH2, x + 2, y + h + 1, w, 1);
      R(c, INK, x, y, w, h); R(c, P.ink2, x + 1, y + 1, w - 2, h - 2);
      const tiles = [['QUEUE', '37', P.y2], ['WAIT', '4:12', P.r3], ['SLA', '82%', P.g4]], tw = Math.floor((w - 4) / 3);
      tiles.forEach(([lab, val, col], i) => {
        const tx = x + 2 + i * tw;
        R(c, P.ink, tx, y + 2, tw - 1, h - 8); ctxt(c, lab, tx + tw / 2, y + 3, P.s3);
        ctxt(c, val, tx + tw / 2, y + 10, col); R(c, rgba(col, 0.25), tx + 2, y + 16, tw - 5, 1);
      });
      for (let xx = x + 2; xx < x + w - 2; xx++) if ((xx * 7) % 5 < 3) R(c, (xx % 13) < 6 ? P.t3 : P.y2, xx, y + h - 4, 1, 1);
      R(c, 'rgba(255,255,255,0.1)', x + 1, y + 1, w - 2, 1);
    },
    decor: clDecor,
    props: own(CL_PROPS),
    layout: {
      whiteboard: { x: 60, y: 9, w: 72, h: 23 },
      windows: [[6, 22]],
      wingWindows: [[-74, 22], [248, 22]],
      logo: L0,
      props: [
        ['int_cl_pod', 48, 102], ['int_cl_pod', 144, 102],
        ['int_cl_printer', 96, 58], ['int_cl_shred', 18, 134], ['int_cl_shred', 176, 134],
        ['door_mat', 96, 148, 1],
      ],
      decor: [['int_tall_plant', 14, 66], ['plant_pot', 182, 62]],
      decorB: [['plant_pot', 14, 62], ['int_tall_plant', 182, 66]],
      spots: [[34, 86, 'down'], [62, 86, 'down'], [130, 86, 'down'], [158, 86, 'down']],
      extra: [[96, 72], [118, 70]],
      exec: { x: 124, y: 136, facing: 'left' }, teammate: { x: 72, y: 140, facing: 'right' },
      // left wing: the break corner; right wing: modem returns and the test bench
      wing: [
        ['int_cl_vending', -72, 62], ['water_cooler', -48, 64], ['meeting_table', -40, 112], ['chair', -64, 106], ['chair', -16, 106], ['int_tall_plant', -78, 142],
        ['int_cl_shelf', 214, 60], ['int_cl_bench', 248, 104], ['int_cl_shred', 268, 136], ['int_cl_box', 212, 128], ['int_cl_box', 230, 134], ['plant_pot', 268, 62],
      ],
    },
  },
  'tc-netops-01': {
    look: 'park', vault: false, logo: 'plaque', rugs: [],
    walls: { upper: AM.wall, upper2: AM.wall2, wainTop: 27, wain: AM.wain, wainL: AM.wainL, wainD: AM.wainD, rail: P.u3, railL: P.u4, base: P.ink2 },
    windowFrame: [P.s1, P.s0],
    floor: amFloor,
    whiteboard: (ctx, K, wb) => {
      // the video wall: the coverage map with every mast, one in alarm
      const { x, y, w, h } = wb, c = ctx;
      R(c, rgba(P.u3, 0.12), x - 2, y - 1, w + 4, h + 3);
      R(c, INK, x, y, w, h); R(c, P.s0, x + 1, y + 1, w - 2, h - 2);
      const ix = x + 2, iy = y + 2, iw = w - 4, ih = h - 4;
      for (let yy = 0; yy < ih; yy++) for (let xx = 0; xx < iw; xx++) {
        const coast = 14 + Math.round(Math.sin(xx * 0.12) * 4 + Math.cos(xx * 0.31) * 2);
        let col = yy > coast ? mix(P.u0, P.ink, 0.3) : mix(P.u0, P.t0, 0.45);
        if (yy === coast) col = P.t1;
        if ((xx % 21 === 0 || yy % 7 === 0) && yy <= coast) col = mix(P.u0, P.t0, 0.25);
        R(c, col, ix + xx, iy + yy);
      }
      R(c, INK, ix + (iw >> 1), iy, 1, ih); R(c, INK, ix, iy + (ih >> 1), iw, 1);
      const masts = [[8, 6], [22, 11], [36, 4], [50, 9], [64, 5], [76, 12], [30, 16], [58, 15]];
      masts.forEach(([mx, my], i) => {
        const bad = i === 3;
        for (let a = 0; a < 24; a++) { const ang = a / 24 * Math.PI * 2, rr = bad ? 5 : 4; R(c, bad ? P.r3 : rgba(P.t3, 0.7), ix + mx + Math.round(Math.cos(ang) * rr), iy + my + Math.round(Math.sin(ang) * rr * 0.7), 1, 1); }
        R(c, INK, ix + mx - 1, iy + my - 1, 3, 3); R(c, bad ? P.r3 : P.t3, ix + mx, iy + my - 1, 1, 2); R(c, P.white, ix + mx, iy + my - 2, 1, 1);
      });
      R(c, P.ink2, ix, iy, 30, 7); txt(c, 'RAN UP', ix + 1, iy + 1, P.g4);
      R(c, P.r1, ix + iw - 24, iy, 24, 7); txt(c, 'SEV 2', ix + iw - 22, iy + 1, P.white);
      R(c, 'rgba(255,255,255,0.1)', x + 1, y + 1, 1, h - 2);
    },
    decor: amDecor,
    props: own(AM_PROPS),
    layout: {
      whiteboard: { x: 52, y: 8, w: 88, h: 28 },
      windows: [],
      wingWindows: [[-74, 22], [248, 22]],
      logo: L0,
      props: [
        ['int_am_console', 96, 106],
        ['int_am_desk', 164, 132], ['int_am_beacon', 182, 64], ['int_am_ups', 16, 64],
        ['door_mat', 96, 148, 1],
      ],
      decor: [['plant_pot', 30, 132]],
      decorB: [['int_tall_plant', 30, 134]],
      spots: [[68, 88, 'down'], [96, 88, 'down'], [124, 88, 'down'], [164, 114, 'down']],
      extra: [[44, 76], [146, 76]],
      exec: { x: 124, y: 136, facing: 'left' }, teammate: { x: 70, y: 140, facing: 'right' },
      // left wing: the rack row; right wing: the mast model, a battery cabinet and a couch for the night shift
      wing: [
        ['int_am_rack', -72, 64], ['int_am_rack', -50, 64], ['int_am_rack', -28, 64], ['int_am_ups', -60, 132], ['int_am_rack', -20, 132],
        ['int_am_tower', 214, 76], ['int_am_ups', 266, 64], ['sofa', 246, 124], ['int_am_beacon', 196, 128],
      ],
    },
  },
  'rt-returns-01': {
    look: 'park', vault: false, logo: 'plaque', rugs: [],
    walls: { upper: CN.board, upper2: CN.boardD, wainTop: 28, wain: CN.stone, wainL: CN.stones[2], wainD: CN.mortar, rail: P.w2, railL: P.w3, base: P.w0 },
    windowFrame: [P.w3, P.w1],
    floor: cnFloor,
    whiteboard: (ctx, K, wb) => {
      // a trail map pinned in a timber frame: contours, a lake, the loop trail in red dashes, the guarantee
      const { x, y, w, h } = wb, c = ctx;
      R(c, SH, x + 1, y + h, w, 1); R(c, SH2, x + 2, y + h + 1, w, 1);
      R(c, INK, x, y, w, h); R(c, P.w2, x + 1, y + 1, w - 2, h - 2); R(c, P.w3, x + 1, y + 1, w - 2, 1);
      const ix = x + 3, iy = y + 3, iw = w - 6, ih = h - 6;
      R(c, P.c4, ix, iy, iw, ih);
      for (let yy = 0; yy < ih; yy++) for (let xx = 0; xx < iw; xx++) {
        const v = Math.hypot((xx - iw * 0.3) / 1.4, yy - ih * 0.4), u = Math.hypot((xx - iw * 0.75) / 1.2, yy - ih * 0.7);
        if (Math.abs((v % 4) - 2) < 0.45 && v < 14) R(c, mix(P.c2, P.w3, 0.4), ix + xx, iy + yy);
        if (u < 4) R(c, u < 3.2 ? P.u3 : P.u2, ix + xx, iy + yy);
      }
      for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2; if (k & 1) R(c, P.r2, Math.round(ix + iw * 0.45 + Math.cos(a) * 13), Math.round(iy + ih * 0.5 + Math.sin(a) * 6), 1, 1); }
      R(c, INK, ix + 9, iy + 4, 3, 3); R(c, P.s3, ix + 10, iy + 5, 1, 1);
      R(c, P.g1, ix, iy, iw, 6); ctxt(c, 'TRAILS', ix + iw / 2, iy, P.c4);
      R(c, P.r1, ix + iw - 17, iy + ih - 7, 17, 7); ctxt(c, '100%', ix + iw - 8.5, iy + ih - 6, P.y2);
      for (const [px, py] of [[x + 2, y + 2], [x + w - 3, y + 2]]) R(c, P.s2, px, py, 1, 1);
    },
    decor: cnDecor,
    props: own(CN_PROPS),
    layout: {
      whiteboard: { x: 54, y: 9, w: 46, h: 24 },
      windows: [[6, 22]],
      wingWindows: [[-28, 22], [248, 22]],
      logo: L0,
      props: [
        ['int_cn_counter', 100, 90], ['int_cn_bins', 162, 96], ['int_cn_boots', 24, 66],
        ['int_cn_jackets', 30, 124], ['int_cn_display', 168, 134],
        ['door_mat', 96, 148, 1],
      ],
      decor: [['int_tall_plant', 112, 60]],
      decorB: [['plant_pot', 112, 58]],
      spots: [[86, 74, 'down'], [114, 74, 'down'], [160, 74, 'down'], [56, 100, 'right']],
      extra: [[132, 70], [70, 70]],
      exec: { x: 128, y: 136, facing: 'left' }, teammate: { x: 72, y: 140, facing: 'right' },
      // left wing: a pitched tent with camp chairs; right wing: the repair bench under a wall of packs
      wing: [
        ['int_cn_tent', -46, 104], ['int_cn_chair', -76, 116], ['int_cn_chair', -16, 120], ['int_cn_display', -66, 72], ['int_tall_plant', -78, 142],
        ['int_cn_repair', 236, 98], ['int_cn_boots', 264, 66], ['int_cn_jackets', 220, 136], ['int_cn_bins', 252, 138],
      ],
    },
  },
  'rt-catalog-01': {
    look: 'park', vault: false, logo: 'plaque', rugs: [],
    walls: { upper: BC.brick, upper2: BC.brickD, wainTop: 29, wain: BC.ply, wainL: BC.plyL, wainD: BC.plyD, rail: P.k0, railL: P.k1, base: P.s3 },
    windowFrame: [P.white, P.s4],
    floor: bcFloor,
    whiteboard: (ctx, K, wb) => {
      // the shot list: thumbnails of each product shot, ticked off in green, one still to shoot
      const { x, y, w, h } = wb, c = ctx;
      R(c, SH, x + 1, y + h, w, 1); box(c, x, y, w, h, P.white, null, null); frame(c, x + 1, y + 1, w - 2, h - 2, P.s4);
      ctxt(c, 'SHOT LIST', x + w / 2, y + 2, P.k0);
      const th = [[P.g3, P.y0], [P.k1, P.c4], [P.u3, P.s4], [P.y2, P.g2], [P.c3, P.w3], [P.t3, P.k1]];
      th.forEach(([a, b], i) => {
        const tx = x + 3 + (i % 3) * 14, ty = y + 9 + ((i / 3) | 0) * 7;
        R(c, INK, tx, ty, 9, 6); R(c, a, tx + 1, ty + 1, 7, 4); R(c, b, tx + 3, ty + 2, 3, 3);
        if (i !== 4) { R(c, P.g2, tx + 10, ty + 3, 1, 1); R(c, P.g2, tx + 11, ty + 4, 1, 1); R(c, P.g2, tx + 12, ty + 1, 1, 3); }
        else { R(c, P.r2, tx + 10, ty + 1, 1, 1); R(c, P.r2, tx + 12, ty + 1, 1, 1); R(c, P.r2, tx + 11, ty + 2, 1, 1); R(c, P.r2, tx + 10, ty + 3, 1, 1); R(c, P.r2, tx + 12, ty + 3, 1, 1); }
      });
      R(c, INK, x + 4, y + h, w - 8, 2); R(c, P.s3, x + 5, y + h, w - 10, 1); R(c, P.k0, x + 7, y + h - 1, 3, 1);
    },
    decor: bcDecor,
    props: own(BC_PROPS),
    layout: {
      whiteboard: { x: 28, y: 9, w: 44, h: 24 },
      windows: [[4, 22]],
      wingWindows: [[250, 22]],
      logo: L0,
      props: [
        ['int_bc_sweep', 154, 64], ['int_bc_softbox', 112, 90], ['int_bc_camera', 150, 118],
        ['int_bc_table', 48, 102], ['int_bc_cart', 86, 72], ['int_bc_boxes', 18, 136],
        ['door_mat', 96, 148, 1],
      ],
      decor: [['plant_pot', 12, 64]],
      decorB: [['int_tall_plant', 12, 66]],
      spots: [[36, 86, 'down'], [60, 86, 'down'], [62, 64, 'down'], [158, 130, 'up']],
      extra: [[30, 70], [46, 68]],
      exec: { x: 124, y: 136, facing: 'left' }, teammate: { x: 72, y: 140, facing: 'right' },
      // left wing: the stock shelves and a rail of kids' clothes; right wing: a second light, a styling table, boxes
      wing: [
        ['int_bc_garden', -70, 60], ['int_bc_kids', -34, 60], ['int_bc_rail', -50, 112], ['int_bc_boxes', -16, 132], ['int_tall_plant', -78, 142],
        ['int_bc_softbox', 202, 90], ['int_bc_table', 248, 98], ['int_bc_boxes', 264, 134], ['int_bc_rail', 222, 136], ['plant_pot', 268, 62],
      ],
    },
  },
  'lg-dispatch-01': {
    look: 'park', vault: false, logo: 'plaque', rugs: [],
    walls: { upper: RT.block, upper2: RT.blockD, wainTop: 30, wain: RT.wain, wainL: RT.wainL, wainD: RT.wainD, rail: P.r2, railL: P.r3, base: P.ink2 },
    windowFrame: [P.s4, P.s2],
    floor: rtFloor,
    whiteboard: (ctx, K, wb) => {
      // the route board: highways in blue marker, city stops, red truck magnets, delivered stops in green
      const { x, y, w, h } = wb, c = ctx;
      R(c, SH, x + 1, y + h, w, 1); box(c, x, y, w, h, P.white, null, null); frame(c, x + 1, y + 1, w - 2, h - 2, P.s3); R(c, P.s4, x + 1, y + 1, w - 2, 1);
      const ix = x + 3, iy = y + 3, iw = w - 6, ih = h - 6;
      const road = (pts, col) => { for (let i = 0; i < pts.length - 1; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)); for (let k = 0; k <= n; k++) R(c, col, ix + Math.round(x1 + (x2 - x1) * k / n), iy + Math.round(y1 + (y2 - y1) * k / n), 2, 1); } };
      road([[0, 14], [14, 12], [28, 13], [44, 9], [iw - 2, 8]], P.u2); road([[20, 0], [22, 8], [28, 13], [30, ih - 1]], P.u2); road([[44, 9], [48, ih - 1]], P.u1);
      const cities = [[14, 12], [28, 13], [44, 9], [22, 6], [48, 16]];
      cities.forEach(([cx, cy], i) => { R(c, INK, ix + cx - 1, iy + cy - 1, 3, 3); R(c, i < 2 ? P.g2 : P.white, ix + cx, iy + cy, 1, 1); });
      for (const [tx, ty] of [[6, 11], [35, 9], [24, 17], [52, 6]]) { R(c, INK, ix + tx, iy + ty, 5, 3); R(c, P.r2, ix + tx, iy + ty, 4, 2); R(c, P.r3, ix + tx + 3, iy + ty, 1, 1); }
      for (let k = 0; k < 3; k++) R(c, P.s2, ix + 2, iy + 1 + k * 2, 8 + (k * 3) % 5, 1);
      R(c, P.r2, ix + iw - 12, iy + ih - 3, 10, 1); R(c, P.s2, ix + iw - 12, iy + ih - 1, 7, 1);
      R(c, INK, x + 4, y + h, w - 8, 2); R(c, P.s3, x + 5, y + h, w - 10, 1); R(c, P.u2, x + 7, y + h - 1, 3, 1); R(c, P.r2, x + 11, y + h - 1, 3, 1);
    },
    decor: rtDecor,
    props: own(RT_PROPS),
    layout: {
      whiteboard: { x: 46, y: 8, w: 66, h: 26 },
      windows: [[6, 22]],
      wingWindows: [[-24, 22], [248, 22]],
      logo: L0,
      props: [
        ['int_rt_desk', 52, 90], ['int_rt_desk_back', 52, 118],
        ['int_rt_radios', 128, 60], ['int_rt_trucks', 164, 62],
        ['int_rt_tires', 16, 136], ['int_rt_pallet', 168, 134],
        ['door_mat', 96, 148, 1],
      ],
      decor: [['plant_pot', 22, 60]],
      decorB: [['int_tall_plant', 22, 62]],
      spots: [[38, 72, 'down'], [66, 72, 'down'], [52, 130, 'up'], [146, 78, 'down']],
      extra: [[100, 70], [112, 74]],
      exec: { x: 128, y: 136, facing: 'left' }, teammate: { x: 76, y: 140, facing: 'right' },
      // left wing: the drivers' check-in window and its chairs; right wing: the dock with pallets and a hand truck
      wing: [
        ['int_rt_checkin', -48, 82], ['int_waiting_chairs', -48, 130], ['int_rt_tires', -76, 70], ['water_cooler', -12, 66],
        ['int_rt_pallet', 214, 96], ['int_rt_pallet', 252, 100], ['int_rt_dolly', 270, 134], ['int_rt_tires', 226, 136], ['int_filing_cabinet', 268, 64],
      ],
    },
  },
  'lg-customs-01': {
    look: 'park', vault: false, logo: 'plaque', rugs: [],
    walls: { upper: OS.lap, upper2: OS.lapD, wainTop: 29, wain: OS.navy, wainL: OS.navyL, wainD: OS.navyD, rail: P.y1, railL: P.y2, base: P.u0 },
    windowFrame: [P.white, P.s3],
    floor: osFloor,
    whiteboard: (ctx, K, wb) => {
      // the port map: berths and ships, the container yard, the channel, a compass
      const { x, y, w, h } = wb, c = ctx;
      R(c, SH, x + 1, y + h, w, 1); R(c, SH2, x + 2, y + h + 1, w, 1);
      R(c, INK, x, y, w, h); R(c, P.y1, x + 1, y + 1, w - 2, h - 2); R(c, P.y2, x + 1, y + 1, w - 2, 1);
      const ix = x + 3, iy = y + 3, iw = w - 6, ih = h - 6;
      for (let yy = 0; yy < ih; yy++) for (let xx = 0; xx < iw; xx++) {
        const shore = 9 + Math.round(Math.sin(xx * 0.15) * 2);
        let col = yy < shore ? mix(P.c3, P.c4, 0.4) : (yy - shore) > 5 ? mix(P.u3, P.u2, 0.35) : P.u3;
        if (yy >= shore && (xx + yy * 3) % 11 === 0) col = P.u4;
        R(c, col, ix + xx, iy + yy);
      }
      for (let k = 0; k < 5; k++) { R(c, P.s2, ix + 4 + k * 10, iy + 9, 2, 4); }
      for (let k = 0; k < 3; k++) { const sx = ix + 6 + k * 16, sy = iy + 13; R(c, INK, sx, sy, 10, 3); R(c, P.r1, sx + 1, sy + 1, 8, 1); for (let b = 0; b < 4; b++) R(c, [P.r2, P.u2, P.g2, P.y0][(b + k) % 4], sx + 1 + b * 2, sy - 1, 2, 1); }
      for (let r = 0; r < 2; r++) for (let k = 0; k < 8; k++) R(c, [P.r2, P.u2, P.g2, P.y0, P.t1][(r * 3 + k) % 5], ix + 2 + k * 4, iy + 2 + r * 3, 3, 2);
      for (let k = 0; k < iw; k += 3) R(c, P.white, ix + k, iy + ih - 2, 2, 1);
      disc(c, x + w - 8, y + 8, 3.6, (dx, dy, d) => (d > 2.8 ? INK : P.c4)); R(c, P.r2, x + w - 9, y + 5, 1, 3); R(c, INK, x + w - 9, y + 8, 1, 3);
      R(c, INK, x + 3, y + 3, 26, 7); R(c, OS.navyD, x + 4, y + 4, 24, 5); ctxt(c, 'BERTHS', x + 16, y + 4, P.y2);
    },
    decor: osDecor,
    props: own(OS_PROPS),
    layout: {
      whiteboard: { x: 54, y: 13, w: 60, h: 22 },
      windows: [[152, 22]],
      wingWindows: [[-80, 22], [-30, 22]],
      logo: L0,
      props: [
        ['int_os_desk', 40, 88], ['int_os_desk', 40, 126],
        ['int_os_containers', 156, 106], ['int_os_files', 176, 62],
        ['door_mat', 96, 148, 1],
      ],
      decor: [['int_tall_plant', 132, 62]],
      decorB: [['plant_pot', 132, 60]],
      spots: [[40, 72, 'down'], [40, 108, 'down'], [156, 84, 'down'], [94, 70, 'down']],
      extra: [[112, 70], [76, 66]],
      exec: { x: 128, y: 136, facing: 'left' }, teammate: { x: 76, y: 140, facing: 'right' },
      // left wing: clients wait by the ship model and the globe; right wing: the tariff library and a reading table
      wing: [
        ['int_waiting_chairs_blue', -48, 70], ['int_os_ship', -48, 112], ['int_globe', -12, 104], ['int_tall_plant', -78, 140], ['plant_pot', -12, 140],
        ['int_os_tariffs', 214, 62], ['int_os_tariffs', 252, 62], ['meeting_table', 236, 112], ['int_os_files', 268, 136],
      ],
    },
  },
};
