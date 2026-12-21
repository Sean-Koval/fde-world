// The city companies' own rooms (docs/BUILDINGS_PLAN.md). See rooms/index.js for the shape of an entry.
// Every one of the 15 city companies gets its own room: wall scheme, floor, rugs, wall decor and furniture that say
// what that business does. Props are drawn at 1x with one light from the upper left, dark INK outlines and soft
// shadows, in palette colours only, like the shared props in interiors.js.
import { PALETTE as P } from '../palette.js';
import { hash2, hexToRgb, mulberry32 } from '../../world/util.js';
import { drawText, textWidth } from '../../world/pixelfont.js';

// ---------------------------------------------------------------- small drawing kit (local, so floors need no KIT)
const INK = P.ink, SH = 'rgba(27,23,38,0.28)', SH2 = 'rgba(27,23,38,0.15)';
const PX = 2016;
const hex2 = (n) => n.toString(16).padStart(2, '0');
const MIXES = new Map();
function mix(a, b, t) {
  const k = a + b + t;
  let v = MIXES.get(k);
  if (!v) { const A = hexToRgb(a), B = hexToRgb(b); v = '#' + A.map((q, i) => hex2(Math.round(q + (B[i] - q) * t))).join(''); MIXES.set(k, v); }
  return v;
}
const rgba = (hex, a) => { const [r, g, b] = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; };
function R(c, col, x, y, w = 1, h = 1) { c.fillStyle = col; c.fillRect(x, y, w, h); }
function frame(c, x, y, w, h, col = INK) { R(c, col, x, y, w, 1); R(c, col, x, y + h - 1, w, 1); R(c, col, x, y, 1, h); R(c, col, x + w - 1, y, 1, h); }
function box(c, x, y, w, h, base, light, dark, outline = INK) {
  R(c, outline, x, y, w, h); R(c, base, x + 1, y + 1, w - 2, h - 2);
  if (light) { R(c, light, x + 1, y + 1, w - 2, 1); R(c, light, x + 1, y + 1, 1, h - 2); }
  if (dark) { R(c, dark, x + 1, y + h - 2, w - 2, 1); R(c, dark, x + w - 2, y + 2, 1, h - 3); }
}
function shadow(c, x, y, w) { R(c, SH, x + 1, y, w - 2, 1); R(c, SH2, x + 2, y + 1, w - 4, 1); }
function disc(c, cx, cy, r, fn) {
  for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y++) for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy);
    if (d <= r) { const col = fn(dx, dy, d); if (col) R(c, col, x, y); }
  }
}
const text = (c, s, x, y, col) => drawText(c, s, x, y, col);
const textC = (c, s, cx, y, col) => drawText(c, s, Math.round(cx - textWidth(s) / 2), y, col);

// ---- desk-top life
function mug(c, x, y, col = P.r2) { R(c, INK, x, y, 4, 4); R(c, col, x + 1, y + 1, 2, 2); R(c, mix(col, P.white, 0.4), x + 1, y + 1, 2, 1); R(c, INK, x + 4, y + 1, 1, 2); }
function cup(c, x, y) { R(c, INK, x, y, 3, 4); R(c, P.white, x + 1, y + 1, 1, 2); R(c, P.w2, x + 1, y + 1, 1, 1); }
function papers(c, x, y, w = 6, n = 3, tint = P.white) {
  for (let i = 0; i < n; i++) { R(c, INK, x + (i & 1), y - i, w, 3); R(c, i === n - 1 ? tint : P.s5, x + 1 + (i & 1), y - i + 1, w - 2, 1); }
}
function stackTall(c, x, y, w, h, tint = P.white) {
  // a tall stack of forms with coloured tabs sticking out
  R(c, INK, x, y - h, w, h + 1); R(c, tint, x + 1, y - h + 1, w - 2, h - 1);
  for (let k = y - h + 2; k < y; k += 2) R(c, mix(tint, P.s3, 0.5), x + 1, k, w - 2, 1);
  R(c, P.y2, x + w, y - h + 2, 1, 2); R(c, P.r3, x - 1, y - 3, 1, 2); R(c, P.u3, x + w, y - 4, 1, 1);
}
function plantS(c, x, y, pot = P.r2) {
  R(c, INK, x, y + 3, 6, 4); R(c, pot, x + 1, y + 4, 4, 2); R(c, mix(pot, P.white, 0.3), x + 1, y + 4, 4, 1);
  R(c, INK, x + 1, y, 4, 4); R(c, P.g2, x + 2, y + 1, 2, 2); R(c, P.g3, x + 2, y + 1, 1, 1); R(c, INK, x + 2, y - 1, 1, 1); R(c, P.g3, x + 3, y - 1, 1, 1);
}
function keyboard(c, x, y, w = 10) { R(c, INK, x, y, w, 3); R(c, P.s4, x + 1, y + 1, w - 2, 1); for (let k = x + 2; k < x + w - 1; k += 2) R(c, P.s3, k, y + 1, 1, 1); }
function lampDesk(c, x, y, shade = P.g1) {
  R(c, INK, x, y - 2, 7, 3); R(c, shade, x + 1, y - 1, 5, 1); R(c, mix(shade, P.white, 0.3), x + 1, y - 2, 4, 1); R(c, P.y3, x + 2, y + 1, 3, 1);
  R(c, INK, x + 3, y + 1, 1, 4); R(c, P.y1, x + 3, y + 1, 1, 3); R(c, INK, x + 1, y + 5, 5, 1);
}
function phone(c, x, y) { R(c, INK, x, y, 6, 3); R(c, P.s1, x + 1, y + 1, 4, 1); R(c, P.s0, x, y - 1, 6, 1); R(c, P.g4, x + 4, y + 1, 1, 1); }
function headset(c, x, y) { R(c, INK, x, y, 1, 3); R(c, INK, x + 4, y, 1, 3); R(c, INK, x + 1, y - 1, 3, 1); R(c, P.s2, x, y + 1, 1, 1); R(c, P.s2, x + 4, y + 1, 1, 1); R(c, P.r2, x + 1, y + 3, 2, 1); }
// Something on a screen. kind: bars, line, rows, queue, map, code, doc, pie, cam
function screenContent(c, x, y, w, h, kind, accent = P.u3, bg = P.u0) {
  R(c, bg, x, y, w, h);
  const lit = mix(bg, P.white, 0.3);
  if (kind === 'bars') {
    R(c, lit, x, y + h - 1, w, 1);
    for (let i = 0, n = Math.max(2, (w - 1) >> 1); i < n; i++) { const bh = 1 + (hash2(i, w + h) % Math.max(1, h - 2)); R(c, i % 4 === 3 ? P.r3 : accent, x + 1 + i * 2, y + h - 1 - bh, 1, bh); }
  } else if (kind === 'line') {
    let py = y + (h >> 1);
    for (let i = 0; i < w; i++) { py = Math.max(y + 1, Math.min(y + h - 2, py + ((hash2(i, h) % 3) - 1))); R(c, accent, x + i, py, 1, 1); }
    R(c, lit, x, y + h - 1, w, 1);
  } else if (kind === 'rows' || kind === 'queue') {
    for (let r = 0; y + 1 + r * 2 < y + h; r++) {
      const rw = 2 + (hash2(r, w) % Math.max(1, w - 4));
      R(c, kind === 'queue' && r % 3 === 0 ? P.y2 : lit, x + 1, y + 1 + r * 2, Math.min(rw, w - 3), 1);
      if (kind === 'queue') R(c, [P.g3, P.y2, P.r3][hash2(r, 3) % 3], x + w - 2, y + 1 + r * 2, 1, 1);
    }
  } else if (kind === 'map') {
    R(c, mix(bg, P.g2, 0.5), x, y, w, h);
    for (let i = 0; i < w; i += 3) R(c, mix(bg, P.g3, 0.5), x + i, y + (hash2(i, 5) % h), 2, 1);
    R(c, mix(bg, P.u3, 0.6), x, y + h - 2, w, 2);
    R(c, P.r3, x + (w >> 1), y + 1, 1, 1); R(c, P.y2, x + 2, y + (h >> 1), 1, 1);
  } else if (kind === 'code') {
    for (let r = 0; y + 1 + r * 2 < y + h; r++) { const ind = (hash2(r, 9) % 3); R(c, [P.t3, P.y2, P.k1][r % 3], x + 1 + ind, y + 1 + r * 2, Math.max(1, (hash2(r, 4) % Math.max(1, w - 3)) - ind), 1); }
  } else if (kind === 'doc') {
    R(c, P.white, x, y, w, h);
    for (let r = 0; y + 2 + r * 2 < y + h; r++) R(c, P.s3, x + 1, y + 1 + r * 2, Math.max(1, w - 2 - (hash2(r, w) % 3)), 1);
    R(c, accent, x + 1, y + 1, Math.min(4, w - 2), 1);
  } else if (kind === 'pie') {
    const r0 = Math.min(w, h) / 2 - 0.5;
    disc(c, x + r0 + 0.5, y + h / 2, r0, (dx, dy) => (Math.atan2(dy, dx) < -0.6 ? P.y2 : Math.atan2(dy, dx) < 1.4 ? accent : P.r3));
    for (let r = 0; r < 3; r++) R(c, lit, x + Math.ceil(r0 * 2) + 2, y + 1 + r * 2, Math.max(1, w - Math.ceil(r0 * 2) - 3), 1);
  } else if (kind === 'cam') {
    R(c, mix(bg, P.s2, 0.5), x, y, w, h); R(c, mix(bg, P.s3, 0.5), x, y + h - 2, w, 2);
    R(c, P.s4, x + 1, y + 1, 2, h - 3); R(c, P.y2, x + w - 3, y + 2, 1, 1); R(c, P.r3, x + w - 2, y, 1, 1);
  }
  R(c, 'rgba(255,255,255,0.18)', x, y, w, 1);
}
function monitor(c, x, y, w, h, kind, accent, bg) {
  R(c, INK, x, y, w, h); R(c, P.s0, x + 1, y + 1, w - 2, h - 2);
  screenContent(c, x + 2, y + 2, w - 4, h - 4, kind, accent, bg);
  const sx = x + (w >> 1) - 1;
  R(c, INK, sx, y + h, 3, 2); R(c, P.s1, sx + 1, y + h, 1, 1);
}
// a desk seen in 3/4: top surface (depth px), front apron, legs
function deskTop(c, x, y, w, depth, top, topL, front, frontD, legs = 6) {
  R(c, INK, x, y, w, depth + 2); R(c, top, x + 1, y + 1, w - 2, depth); R(c, topL, x + 1, y + 1, w - 2, 1);
  R(c, INK, x, y + depth + 1, w, 4); R(c, front, x + 1, y + depth + 2, w - 2, 2); R(c, frontD, x + 1, y + depth + 3, w - 2, 1);
  if (legs) { R(c, INK, x + 1, y + depth + 5, 2, legs); R(c, INK, x + w - 3, y + depth + 5, 2, legs); R(c, frontD, x + 1, y + depth + 5, 1, legs - 1); R(c, frontD, x + w - 3, y + depth + 5, 1, legs - 1); }
}
// an office chair seen from behind
function chairBack(c, x, y, col = P.s1, colL = P.s2) {
  R(c, INK, x, y, 9, 9); R(c, col, x + 1, y + 1, 7, 7); R(c, colL, x + 1, y + 1, 7, 1); R(c, colL, x + 1, y + 1, 1, 6);
  R(c, INK, x + 4, y + 9, 1, 3); R(c, INK, x + 1, y + 12, 7, 1); R(c, P.s2, x + 2, y + 12, 1, 1); R(c, P.s2, x + 6, y + 12, 1, 1);
}
// leafy pot plant ~12 x 22, (x, y) = pot bottom-left
function pottedPlant(c, x, y, pot = P.c3, potD = P.c2) {
  R(c, SH, x + 2, y, 9, 1);
  box(c, x + 2, y - 8, 8, 8, pot, mix(pot, P.white, 0.35), potD); R(c, INK, x + 1, y - 9, 10, 2); R(c, mix(pot, P.white, 0.4), x + 2, y - 9, 8, 1);
  const leaf = (lx, ly, k) => { R(c, INK, lx, ly, 4, 3); R(c, INK, lx + 1, ly - 1, 2, 5); R(c, k ? P.g3 : P.g2, lx + 1, ly, 2, 3); R(c, P.g4, lx + 1, ly, 1, 1); };
  R(c, P.w1, x + 5, y - 14, 1, 6);
  for (const [lx, ly, k] of [[4, -21, 1], [0, -17, 0], [8, -18, 1], [2, -13, 1], [8, -12, 0], [5, -16, 0]]) leaf(x + lx, y + ly, k);
}
function books(c, x, y, w, h, seed, cols) {
  const rnd = mulberry32(seed);
  const pal = cols || [P.r1, P.r2, P.u1, P.u2, P.g1, P.g2, P.y1, P.c3, P.p0, P.w3, P.t1];
  let bx = x;
  while (bx < x + w) {
    const bw = 1 + ((rnd() * 2) | 0), bh = h - ((rnd() * 3) | 0), col = pal[(rnd() * pal.length) | 0];
    if (bx + bw > x + w) break;
    if (rnd() < 0.08 && bx + 3 <= x + w) { R(c, col, bx, y - 2, 3, 2); R(c, mix(col, P.white, 0.3), bx, y - 2, 3, 1); bx += 3; continue; }
    R(c, col, bx, y - bh, bw, bh); R(c, mix(col, P.white, 0.3), bx, y - bh, bw, 1); if (bw > 1) R(c, mix(col, INK, 0.3), bx + 1, y - bh + 1, 1, bh - 1);
    bx += bw;
  }
}
function binders(c, x, y, n, cols, h = 7) { for (let i = 0; i < n; i++) { const col = cols[i % cols.length]; R(c, INK, x + i * 3, y - h, 3, h); R(c, col, x + i * 3 + 1, y - h + 1, 1, h - 1); R(c, P.white, x + i * 3 + 1, y - h + 3, 1, 1); } }

// ---- wall and floor decor (room coordinates: back wall face y 6..40, floor from y 40)
function art(c, x, y, w, h, fr, frL, paint) {
  R(c, SH, x + 1, y + h, w, 1); R(c, SH2, x + w, y + 1, 1, h);
  R(c, INK, x, y, w, h); R(c, fr, x + 1, y + 1, w - 2, h - 2); R(c, frL, x + 1, y + 1, w - 2, 1); R(c, frL, x + 1, y + 1, 1, h - 2);
  if (paint) paint(x + 2, y + 2, w - 4, h - 4);
}
function wallScreen(c, x, y, w, h, kind, accent, bg = P.u0) {
  R(c, SH, x + 1, y + h, w, 1);
  R(c, INK, x, y, w, h); R(c, P.s0, x + 1, y + 1, w - 2, h - 2); screenContent(c, x + 2, y + 2, w - 4, h - 4, kind, accent, bg);
  R(c, P.g4, x + w - 3, y + h - 2, 1, 1);
}
function sconce(c, x, y, metal = P.y1, glow = P.y3) {
  R(c, rgba(P.y3, 0.16), x - 4, y - 6, 11, 12); R(c, rgba(P.y3, 0.14), x - 2, y - 9, 7, 3);
  R(c, INK, x, y, 3, 5); R(c, metal, x + 1, y + 1, 1, 3); R(c, INK, x - 1, y - 3, 5, 4); R(c, glow, x, y - 2, 3, 2); R(c, P.white, x, y - 2, 1, 1);
}
// soft light on the floor (an ellipse of translucent colour)
function pool(c, cx, cy, rx, ry, col = P.y3, a = 0.12) {
  c.fillStyle = rgba(col, a);
  for (let y = -ry; y <= ry; y++) { const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry)))); c.fillRect(cx - half, cy + y, half * 2, 1); }
}
function sign(c, x, y, s, bg, fg, edge = INK) {
  const w = textWidth(s) + 5;
  R(c, SH, x + 1, y + 9, w, 1); R(c, edge, x, y, w, 9); R(c, bg, x + 1, y + 1, w - 2, 7); R(c, mix(bg, P.white, 0.25), x + 1, y + 1, w - 2, 1); text(c, s, x + 3, y + 2, fg); return w;
}
function bunting(c, x0, x1, y, cols, sag = 3) {
  for (let x = x0; x <= x1; x++) { const t = (x - x0) / (x1 - x0); R(c, P.s1, x, y + Math.round(sag * Math.sin(Math.PI * t)), 1, 1); }
  for (let x = x0 + 2, k = 0; x < x1 - 3; x += 6, k++) {
    const t = (x + 2 - x0) / (x1 - x0), yy = y + 1 + Math.round(sag * Math.sin(Math.PI * t)), col = cols[k % cols.length];
    R(c, col, x, yy, 5, 1); R(c, col, x + 1, yy + 1, 3, 1); R(c, mix(col, INK, 0.25), x + 2, yy + 2, 1, 1);
  }
}
function corkboard(c, x, y, w, h, seed, frameCol = P.w2, dens = 36) {
  R(c, SH, x + 1, y + h, w, 1);
  R(c, INK, x, y, w, h); R(c, frameCol, x + 1, y + 1, w - 2, h - 2);
  for (let yy = y + 2; yy < y + h - 2; yy++) for (let xx = x + 2; xx < x + w - 2; xx++) R(c, (hash2(xx + PX, yy) % 7 === 0) ? P.w3 : P.w4, xx, yy, 1, 1);
  const rnd = mulberry32(seed), cols = [P.white, P.y3, P.k1, P.u4, P.t3, P.c4, P.g4];
  for (let i = 0; i < Math.floor(w * h / dens); i++) {
    const nw = 4 + ((rnd() * 4) | 0), nh = 4 + ((rnd() * 3) | 0), nx = x + 2 + ((rnd() * (w - nw - 4)) | 0), ny = y + 2 + ((rnd() * (h - nh - 4)) | 0), col = cols[(rnd() * cols.length) | 0];
    R(c, SH2, nx + 1, ny + 1, nw, nh); R(c, col, nx, ny, nw, nh); R(c, mix(col, P.s2, 0.5), nx + 1, ny + 2, nw - 2, 1); if (nh > 4) R(c, mix(col, P.s2, 0.4), nx + 1, ny + 4, nw - 3, 1);
    R(c, [P.r2, P.u2, P.g2][i % 3], nx + (nw >> 1), ny, 1, 1);
  }
}
function wallClock(c, cx, cy, r = 4.6, face = P.white, rim = P.s2) {
  R(c, SH, cx - 2, cy + Math.ceil(r) + 1, 5, 1);
  disc(c, cx, cy, r, (dx, dy, d) => (d > r - 0.9 ? INK : d > r - 1.7 ? rim : face));
  R(c, INK, cx - 1, cy - 2, 1, 2); R(c, INK, cx, cy - 1, 2, 1); R(c, P.r2, cx - 1, cy - 1, 1, 1);
}
// Repaint the back-wall pixels that still show the given wall colours, so windows, boards and the logo stay on top.
function repaint(c, from, y0, y1, fn, x0 = -84, x1 = 276) {
  const ox = c.__ox || 0, w = x1 - x0, h = y1 - y0;
  const img = c.getImageData(x0 + ox, y0, w, h), d = img.data;
  const keys = new Set(from.map(f => hexToRgb(f).join(',')));
  for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
    const i = (yy * w + xx) * 4;
    if (!keys.has(d[i] + ',' + d[i + 1] + ',' + d[i + 2])) continue;
    const col = fn(x0 + xx + PX, y0 + yy);
    if (!col) continue;
    const [r, g, b] = hexToRgb(col); d[i] = r; d[i + 1] = g; d[i + 2] = b;
  }
  c.putImageData(img, x0 + ox, y0);
}
function tape(c, x, y, w, h, a = P.y2, b = INK) { for (let k = 0; k < w; k++) R(c, ((k >> 2) & 1) ? a : b, x + k, y, 1, h); }

// ================================================================ Larchmont Community Credit Union (fs-onboard-01)
// A friendly neighbourhood branch: honey-oak floor, butter walls with bunting, an open low teller line (no glass),
// a member kiosk, a coffee-and-cookies table, a community board, a kids' corner on foam mats and a loans desk.
const LC_UP = mix(P.c4, P.y3, 0.35), LC_UP2 = mix(LC_UP, P.c3, 0.4);
const LC = {
  walls: { upper: LC_UP, upper2: LC_UP2, wainTop: 27, wain: P.w3, wainL: P.w4, wainD: P.w2, rail: P.g2, railL: P.g3, base: P.g1 },
  floor(x, y, x0) {
    // foam play mats in the kids' corner
    if (x0 >= -80 && x0 < -16 && y >= 94 && y < 140) {
      const tx = Math.floor((x0 + 80) / 8), ty = Math.floor((y - 94) / 8), lx = (x0 + 80) & 7, ly = (y - 94) & 7;
      let col = [P.y2, P.t3, P.k1, P.u4][(tx + ty * 3) & 3];
      if (lx === 7 || ly === 7) col = mix(col, P.s2, 0.35); else if ((lx === 3 || lx === 4) && (ly === 0 || ly === 6)) col = mix(col, P.white, 0.5);
      return col;
    }
    const row = Math.floor(y / 5), off = (row * 13) % 32, px = (x + off) % 32, plank = Math.floor((x + off) / 32) + row * 41;
    let col = [P.w4, mix(P.w4, P.w3, 0.35), mix(P.w4, P.c3, 0.4), mix(P.w4, P.w3, 0.2)][hash2(plank, 11) & 3];
    if (y % 5 === 4) col = mix(P.w3, P.w2, 0.35);
    else if (y % 5 === 0) col = mix(col, P.white, 0.18);
    if (px === 0) col = mix(P.w3, P.w2, 0.5);
    if (((x * 7 + y * 3 + plank) % 29) === 0 && y % 5 === 2) col = mix(col, P.w3, 0.6);
    return col;
  },
  rugs: [[100, 86, 88, 24, [P.g1, P.g2, P.c4]], [20, 94, 48, 22, [P.w1, P.y1, P.c4]], [210, 98, 52, 26, [P.g1, P.g2, P.c4]]],
  logo: 'banner',
  whiteboard(c, K, wb) {
    // the rates chalkboard
    const { x, y, w, h } = wb;
    R(c, SH, x + 1, y + h, w, 1);
    box(c, x, y, w, h, P.w2, P.w3, P.w1);
    R(c, P.g0, x + 2, y + 2, w - 4, h - 4); R(c, mix(P.g0, P.g1, 0.5), x + 2, y + 2, w - 4, 1);
    textC(c, 'RATES', x + w / 2, y + 3, P.y3);
    R(c, mix(P.g0, P.white, 0.3), x + 4, y + 9, w - 8, 1);
    text(c, 'SAV', x + 4, y + 11, P.white); text(c, '4.1', x + w - 15, y + 11, P.y2);
    R(c, P.white, x + 4, y + 17, 3, 1); R(c, P.white, x + 9, y + 17, 2, 1); R(c, P.k1, x + w - 15, y + 17, 9, 1);
    R(c, INK, x + 6, y + h, w - 12, 2); R(c, P.w3, x + 7, y + h, w - 14, 1); R(c, P.white, x + 9, y + h - 1, 3, 1); R(c, P.y3, x + 14, y + h - 1, 2, 1);
  },
  decor(c) {
    // butter wallpaper with a soft sage pinstripe
    repaint(c, [LC_UP, LC_UP2], 6, 26, (x, y) => (x % 8 === 0 ? mix(LC_UP, P.g3, 0.22) : x % 8 === 4 && y % 2 ? mix(LC_UP, P.y2, 0.25) : LC_UP));
    // bunting all along the hall
    const flags = [P.r2, P.y2, P.g3, P.u3, P.k1, P.t2];
    bunting(c, -82, -2, 7, flags, 2); bunting(c, 2, 92, 7, flags, 3); bunting(c, 100, 188, 7, flags, 3); bunting(c, 194, 274, 7, flags, 2);
    // the community board: flyers, a bake-sale poster, a lost cat
    corkboard(c, 4, 12, 38, 24, 7, P.w2);
    R(c, INK, 10, 10, 26, 5); R(c, P.g2, 11, 11, 24, 3); R(c, P.g3, 11, 11, 24, 1);
    R(c, P.white, 7, 16, 9, 10); R(c, P.r3, 8, 17, 7, 3); R(c, P.s3, 8, 21, 7, 1); R(c, P.s3, 8, 23, 5, 1);
    for (let k = 0; k < 4; k++) R(c, P.s3, 8 + k * 2, 25, 1, 2);
    R(c, P.y3, 30, 24, 9, 9); R(c, P.w1, 32, 26, 3, 2); R(c, P.w1, 31, 25, 1, 1); R(c, P.w1, 34, 25, 1, 1); R(c, P.s2, 31, 30, 7, 1);
    // clock and a small 'members first' plate
    wallClock(c, 178, 16, 5.2, P.c4, P.g2);
    sign(c, 160, 28, 'MEMBERS', P.g1, P.y3);
    // kids' corner: drawings taped to the wall, a height chart
    const kids = [[-70, 12, P.y3], [-58, 15, P.k1], [-46, 11, P.u4], [-34, 14, P.t3], [-22, 12, P.white]];
    kids.forEach(([x, y, col], i) => {
      R(c, SH2, x + 1, y + 1, 9, 8); R(c, col, x, y, 9, 8); R(c, rgba(P.white, 0.6), x + 3, y - 1, 3, 1);
      if (i % 2) { disc(c, x + 4.5, y + 3.5, 2, () => P.y1); R(c, P.g2, x, y + 6, 9, 2); } else { R(c, P.r2, x + 2, y + 3, 4, 3); R(c, P.r1, x + 3, y + 2, 2, 1); R(c, P.u2, x + 6, y + 5, 2, 2); }
      R(c, [P.r2, P.u2, P.g2][i % 3], x + 1, y + 7, 3, 1);
    });
    R(c, INK, -12, 9, 5, 28); for (let k = 0; k < 26; k++) R(c, [P.r3, P.y2, P.g3, P.u3][(k >> 2) & 3], -11, 10 + k, 3, 1);
    for (let k = 0; k < 26; k += 4) R(c, INK, -10, 10 + k, 2, 1);
    // loans corner: sign and a framed photo of Larchmont's main street
    sign(c, 206, 12, 'LOANS', P.g1, P.c4);
    art(c, 242, 10, 26, 17, P.w2, P.w3, (x, y, w, h) => {
      R(c, P.u4, x, y, w, h); R(c, P.u3, x, y, w, 3);
      for (let k = 0; k < 4; k++) { const hx = x + 1 + k * 5, hh = 5 + (k & 1) * 2; R(c, [P.r2, P.c3, P.y1, P.t2][k], hx, y + h - hh, 4, hh); R(c, P.r1, hx, y + h - hh - 1, 4, 1); R(c, P.y3, hx + 1, y + h - hh + 2, 1, 1); }
      R(c, P.s3, x, y + h - 1, w, 1);
    });
    // 'please wait here' decal in front of the teller line
    R(c, INK, 122, 113, 40, 9); R(c, P.c4, 123, 114, 38, 7); R(c, P.g2, 123, 114, 38, 1);
    textC(c, 'WAIT HERE', 142, 115, P.g1);
    // warm light from the wall sconces
    for (const x of [60, 92, 222]) { sconce(c, x, 15, P.y1); pool(c, x + 1, 46, 14, 4, P.y3, 0.1); }
  },
  props: {
    lc_teller: [84, 36, (c) => {
      shadow(c, 0, 34, 84);
      box(c, 0, 18, 84, 16, P.w3, P.w4, P.w2);
      for (let i = 0; i < 4; i++) {
        const x = 3 + i * 20;
        R(c, P.w2, x, 21, 18, 1); R(c, P.w2, x, 21, 1, 9); R(c, P.w4, x + 1, 30, 17, 1); R(c, P.w4, x + 17, 22, 1, 8);
        R(c, P.g2, x + 1, 22, 16, 8); R(c, P.g3, x + 1, 22, 16, 1); R(c, P.g1, x + 1, 29, 16, 1);
      }
      R(c, INK, 36, 23, 12, 7); R(c, P.y1, 37, 24, 10, 5); R(c, P.y2, 37, 24, 10, 1); textC(c, 'LC', 42, 24, P.g0);
      R(c, P.w1, 1, 32, 82, 1);
      // laminate top with a wood edge band
      R(c, INK, 0, 12, 84, 7); R(c, P.c4, 1, 13, 82, 3); R(c, P.white, 1, 13, 82, 1); R(c, P.c3, 1, 16, 82, 1); R(c, P.w3, 1, 17, 82, 1);
      for (let k = 0; k < 3; k++) {
        const sx = 4 + k * 28;
        // the teller's monitor (its back to us), station number on a little post
        R(c, INK, sx + 8, 2, 13, 10); R(c, P.s1, sx + 9, 3, 11, 8); R(c, P.s2, sx + 9, 3, 11, 1); R(c, P.s0, sx + 13, 6, 3, 2);
        R(c, INK, sx + 13, 12, 3, 2);
        R(c, INK, sx, 3, 7, 7); R(c, P.g2, sx + 1, 4, 5, 5); R(c, P.g3, sx + 1, 4, 5, 1); text(c, String(k + 1), sx + 2, 4, P.y3);
        R(c, INK, sx + 3, 10, 1, 3);
        // the member's side: deposit slips and a pen on a chain
        R(c, INK, sx + 3, 13, 6, 3); R(c, P.white, sx + 4, 14, 4, 1); R(c, P.u2, sx + 10, 14, 4, 1); R(c, P.s2, sx + 14, 15, 2, 1);
      }
      // candy jar, a pothos and a bell
      R(c, INK, 25, 6, 6, 8); R(c, rgba(P.u4, 0.7), 26, 7, 4, 6); R(c, P.r3, 26, 10, 1, 1); R(c, P.y2, 27, 11, 1, 1); R(c, P.g3, 28, 9, 1, 1); R(c, P.k1, 29, 11, 1, 1); R(c, P.u3, 27, 12, 2, 1); R(c, P.w2, 25, 5, 6, 1);
      plantS(c, 52, 7, P.y1); R(c, P.g2, 51, 13, 1, 3); R(c, P.g3, 58, 12, 1, 2);
      R(c, INK, 78, 9, 4, 4); R(c, P.y2, 79, 10, 2, 2); R(c, P.y3, 79, 10, 1, 1);
    }],
    lc_desk: [46, 32, (c) => {
      shadow(c, 0, 30, 46);
      // pedestal and modesty panel
      box(c, 2, 17, 42, 13, P.w3, P.w4, P.w2);
      R(c, P.g2, 5, 20, 22, 7); R(c, P.g3, 5, 20, 22, 1); R(c, P.g1, 5, 26, 22, 1);
      R(c, P.w2, 30, 19, 12, 9); R(c, P.w4, 31, 20, 10, 1); R(c, P.w4, 31, 24, 10, 1); R(c, P.w1, 34, 22, 4, 1); R(c, P.w1, 34, 26, 4, 1);
      // top
      R(c, INK, 0, 11, 46, 7); R(c, P.w4, 1, 12, 44, 4); R(c, mix(P.w4, P.white, 0.3), 1, 12, 44, 1); R(c, P.w3, 1, 16, 44, 1);
      // nameplate on the front edge
      R(c, INK, 9, 14, 22, 5); R(c, P.y1, 10, 15, 20, 3); R(c, P.y2, 10, 15, 20, 1); R(c, P.w1, 12, 17, 10, 1); R(c, P.w1, 24, 17, 4, 1);
      // monitor back, lamp, mug, papers, a little succulent
      R(c, INK, 18, 1, 14, 11); R(c, P.s1, 19, 2, 12, 9); R(c, P.s2, 19, 2, 12, 1); R(c, P.s0, 24, 6, 2, 2); R(c, INK, 24, 12, 3, 1);
      lampDesk(c, 3, 5, P.g2);
      mug(c, 34, 8, P.g3); papers(c, 39, 11, 6, 2); plantS(c, 11, 6, P.c3);
    }],
    lc_guest: [12, 16, (c) => {
      shadow(c, 0, 14, 12);
      R(c, INK, 2, 11, 2, 4); R(c, INK, 8, 11, 2, 4); R(c, P.w2, 2, 11, 1, 3); R(c, P.w2, 8, 11, 1, 3);
      R(c, INK, 0, 0, 12, 12); R(c, P.w3, 1, 1, 10, 10); R(c, P.w4, 1, 1, 10, 1);
      R(c, P.g2, 2, 2, 8, 7); R(c, P.g3, 2, 2, 8, 1); R(c, P.g1, 2, 8, 8, 1); R(c, P.g1, 5, 4, 2, 1);
    }],
    lc_kiosk: [18, 34, (c) => {
      shadow(c, 1, 32, 16);
      R(c, INK, 3, 29, 12, 3); R(c, P.s3, 4, 30, 10, 1);
      box(c, 5, 15, 8, 15, P.g2, P.g3, P.g1); R(c, INK, 7, 19, 4, 1); R(c, P.y2, 7, 22, 4, 2);
      // angled touch screen with a friendly menu
      R(c, INK, 1, 2, 16, 14); R(c, P.white, 2, 3, 14, 12);
      R(c, P.g2, 3, 4, 12, 3); text(c, 'HI', 4, 4, P.white); R(c, P.y2, 12, 5, 2, 1);
      for (let k = 0; k < 3; k++) { R(c, [P.t2, P.y1, P.u2][k], 3 + k * 4, 8, 3, 3); R(c, mix([P.t2, P.y1, P.u2][k], P.white, 0.4), 3 + k * 4, 8, 3, 1); }
      R(c, P.s3, 3, 12, 12, 1); R(c, P.s4, 3, 13, 8, 1);
      R(c, P.g1, 1, 0, 16, 2); R(c, P.g3, 2, 0, 14, 1);
    }],
    lc_coffee: [30, 28, (c) => {
      shadow(c, 0, 26, 30);
      box(c, 1, 13, 28, 13, P.w2, P.w3, P.w1); R(c, P.w1, 14, 15, 1, 9); R(c, P.w4, 10, 19, 2, 1); R(c, P.w4, 17, 19, 2, 1);
      R(c, INK, 0, 10, 30, 4); R(c, P.c4, 1, 11, 28, 1); R(c, P.c3, 1, 12, 28, 1);
      // coffee urn, cups, a plate of cookies, sugar jar
      box(c, 3, 0, 9, 11, P.s3, P.s4, P.s2); R(c, P.s5, 4, 1, 2, 8); R(c, INK, 6, 9, 3, 2); R(c, P.r2, 9, 3, 2, 2);
      for (let k = 0; k < 3; k++) cup(c, 13 + (k & 1) * 2, 6 + k * -2 + 2);
      R(c, INK, 19, 8, 10, 3); R(c, P.white, 20, 9, 8, 1); for (const cx of [20, 23, 26]) { R(c, P.w3, cx, 7, 2, 2); R(c, P.w1, cx, 7, 1, 1); }
      R(c, INK, 25, 3, 4, 5); R(c, rgba(P.u4, 0.8), 26, 4, 2, 3); R(c, P.white, 26, 5, 2, 2);
    }],
    lc_bench: [42, 18, (c) => {
      shadow(c, 0, 16, 42);
      R(c, INK, 2, 12, 3, 5); R(c, INK, 37, 12, 3, 5); R(c, P.w2, 3, 12, 1, 4); R(c, P.w2, 38, 12, 1, 4);
      R(c, INK, 0, 0, 42, 9); R(c, P.w3, 1, 1, 40, 7); R(c, P.w4, 1, 1, 40, 1);
      for (let k = 0; k < 3; k++) { R(c, P.g2, 2 + k * 13, 2, 12, 5); R(c, P.g3, 2 + k * 13, 2, 12, 1); R(c, P.g1, 2 + k * 13, 6, 12, 1); }
      R(c, INK, 0, 8, 42, 5); R(c, P.g3, 1, 9, 40, 2); R(c, P.g2, 1, 11, 40, 1); R(c, P.w2, 1, 12, 40, 1);
      R(c, INK, 30, 3, 7, 6); R(c, P.y2, 31, 4, 5, 4); R(c, P.y3, 31, 4, 5, 1); R(c, P.y1, 33, 6, 1, 1);
    }],
    lc_kids: [40, 24, (c) => {
      shadow(c, 2, 22, 36);
      // two tiny chairs behind, the table, crayons and a drawing
      for (const [x, col] of [[4, P.r2], [28, P.u2]]) { R(c, INK, x, 2, 8, 9); R(c, col, x + 1, 3, 6, 7); R(c, mix(col, P.white, 0.35), x + 1, 3, 6, 1); }
      R(c, INK, 5, 17, 2, 5); R(c, INK, 33, 17, 2, 5); R(c, P.w2, 5, 17, 1, 4); R(c, P.w2, 33, 17, 1, 4);
      R(c, INK, 1, 8, 38, 10); R(c, P.y2, 2, 9, 36, 6); R(c, P.y3, 2, 9, 36, 1); R(c, P.y1, 2, 15, 36, 2);
      R(c, P.white, 8, 10, 12, 4); R(c, P.r3, 10, 11, 3, 2); R(c, P.g3, 14, 12, 4, 1); R(c, P.u3, 16, 11, 1, 1);
      for (let k = 0; k < 5; k++) R(c, [P.r2, P.u2, P.g2, P.p1, P.y0][k], 24 + k * 2, 11 + (k & 1), 1, 3);
    }],
    lc_toys: [20, 24, (c) => {
      shadow(c, 0, 22, 20);
      box(c, 1, 16, 18, 6, P.w3, P.w4, P.w2);
      // bead maze: wires with beads
      const wires = [[P.r2, 4, 2], [P.u2, 9, 0], [P.g2, 14, 3]];
      for (const [col, wx, top] of wires) {
        for (let y = top; y < 16; y++) R(c, INK, wx + Math.round(2 * Math.sin((y + wx) / 3)), y, 1, 1);
        for (let k = 0; k < 3; k++) { const by = top + 2 + k * 4, bx = wx + Math.round(2 * Math.sin((by + wx) / 3)); R(c, INK, bx - 1, by - 1, 3, 3); R(c, col, bx, by, 1, 1); }
      }
    }],
    lc_kidshelf: [36, 22, (c) => {
      shadow(c, 0, 20, 36);
      box(c, 0, 4, 36, 16, P.w3, P.w4, P.w2);
      R(c, P.w2, 2, 11, 32, 1);
      // picture books faced out
      for (let k = 0; k < 4; k++) { const x = 3 + k * 8; R(c, INK, x, 5, 7, 6); R(c, [P.r3, P.u3, P.y2, P.g3][k], x + 1, 6, 5, 4); R(c, P.white, x + 2, 7, 3, 1); }
      books(c, 3, 19, 30, 6, 41, [P.r2, P.u2, P.y1, P.g2, P.k0, P.t2]);
      // a teddy on top
      disc(c, 28.5, 1.5, 2.5, () => P.w3); R(c, INK, 26, 0, 1, 1); R(c, INK, 30, 0, 1, 1); R(c, INK, 28, 2, 1, 1);
    }],
  },
  layout: {
    whiteboard: { x: 98, y: 9, w: 34, h: 22 },
    windows: [[48, 22], [138, 22]],
    wingWindows: [[-80, 22], [226, 22]],
    logo: { x: 74, y: 11 },
    props: [
      ['int_lc_teller', 146, 80],
      ['int_lc_desk', 52, 88],
      ['int_lc_guest', 44, 106], ['int_lc_guest', 60, 106],
      ['int_lc_kiosk', 18, 106],
      ['int_lc_coffee', 176, 104],
      ['door_mat', 96, 148, 1],
    ],
    decor: [['int_tall_plant', 20, 66], ['plant_pot', 176, 142]],
    decorB: [['int_tall_plant', 20, 66], ['plant_pot', 176, 142]],
    spots: [[120, 63, 'down'], [148, 63, 'down'], [52, 73, 'down'], [170, 126, 'left']],
    extra: [[176, 63], [84, 66]],
    exec: { x: 128, y: 134, facing: 'left' }, teammate: { x: 70, y: 138, facing: 'right' },
    wing: [
      ['int_lc_kidshelf', -58, 60], ['int_lc_kids', -50, 128], ['int_lc_toys', -24, 110], ['int_lc_bench', -48, 86],
      ['int_lc_desk', 236, 90], ['int_lc_guest', 228, 108], ['int_lc_guest', 244, 108], ['int_filing_cabinet', 266, 66], ['plant_pot', 204, 64], ['water_cooler', 266, 134], ['int_lc_bench', 236, 140],
    ],
  },
};

// ================================================================ Harborview Bank (fs-dispute-01)
// The classic regional bank hall: marble walls and diamond marble floor, brass-caged teller windows, a red runner from
// the door, a card-services desk under its dispute screens, a writing island, and the round vault door in the wing.
const HV_UP = mix(P.c4, P.white, 0.3), HV_UP2 = mix(P.c4, P.c3, 0.5);
function vaultDoor(c, cx, cy, r) {
  R(c, INK, cx - r - 4, cy - r - 4, 2 * r + 9, 2 * r + 9);
  R(c, P.s1, cx - r - 3, cy - r - 3, 2 * r + 7, 2 * r + 7); R(c, P.s2, cx - r - 3, cy - r - 3, 2 * r + 7, 1); R(c, P.s0, cx - r - 3, cy + r + 3, 2 * r + 7, 1);
  disc(c, cx + 0.5, cy + 0.5, r + 0.6, (dx, dy, d) => {
    const lit = (-dx - dy) / (r * 1.4);
    if (d > r - 0.4) return INK;
    if (d > r - 3) return lit > 0.25 ? P.y3 : lit > -0.3 ? P.y2 : P.y1;
    if (d > r - 3.8) return P.y0;
    return lit > 0.35 ? P.s4 : lit > -0.35 ? P.s3 : P.s2;
  });
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; R(c, P.y0, Math.round(cx + Math.cos(a) * (r - 1.6)), Math.round(cy + Math.sin(a) * (r - 1.6)), 1, 1); }
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + 0.4;
    for (let s = 2; s <= r - 5; s++) R(c, s >= r - 6 ? INK : P.y1, Math.round(cx + Math.cos(a) * s), Math.round(cy + Math.sin(a) * s), 1, 1);
    R(c, P.y2, Math.round(cx + Math.cos(a) * (r - 5)), Math.round(cy + Math.sin(a) * (r - 5)), 2, 2);
  }
  disc(c, cx + 0.5, cy + 0.5, 3, (dx, dy, d) => (d > 2.2 ? INK : d < 1 ? P.y3 : P.y1));
  for (const yy of [cy - r + 3, cy + r - 6]) { R(c, INK, cx - r - 6, yy, 4, 5); R(c, P.s3, cx - r - 5, yy + 1, 2, 3); }
}
const HV = {
  walls: { upper: HV_UP, upper2: HV_UP2, wainTop: 26, wain: P.w1, wainL: P.w2, wainD: P.w0, rail: P.y1, railL: P.y2, base: P.w0 },
  floor(x, y) {
    // marble set on the diagonal: cream and warm grey diamonds, thin veins, a brass dot at each corner
    const u = x + y, v = x - y + 4096, tu = Math.floor(u / 14), tv = Math.floor(v / 14), lu = u % 14, lv = v % 14;
    const dark = (tu + tv) & 1;
    let col = dark ? mix(P.c2, P.c3, 0.35) : mix(P.c4, P.white, 0.35);
    if (lu === 0 || lv === 0) col = dark ? P.c1 : P.c3;
    if (lu === 0 && lv === 0) col = P.y1;
    const vein = hash2(tu, tv) % 5;
    if (lu > 2 && lv > 2 && ((lu + vein) % 9 === (lv + 2 * vein) % 9)) col = dark ? mix(P.c2, P.c1, 0.5) : mix(P.c4, P.s4, 0.6);
    return col;
  },
  rugs: [[82, 94, 28, 48, [P.r0, P.r1, P.y1]], [-74, 112, 56, 22, [P.r0, P.r1, P.y1]]],
  vault: false,
  logo: 'plaque',
  whiteboard(c, K, wb) {
    // the disputes screen: chargebacks this week
    const { x, y, w, h } = wb;
    R(c, SH, x + 1, y + h, w, 1); R(c, INK, x, y, w, h); R(c, P.s0, x + 1, y + 1, w - 2, h - 2);
    R(c, P.u0, x + 2, y + 2, w - 4, h - 4); R(c, P.r1, x + 2, y + 2, w - 4, 4); text(c, 'DISP', x + 3, y + 2, P.white);
    for (let r = 0; r < 4; r++) { R(c, mix(P.u0, P.white, 0.3), x + 3, y + 8 + r * 2, 10, 1); R(c, [P.y2, P.g3, P.r3, P.g3][r], x + w - 6, y + 8 + r * 2, 3, 1); }
  },
  decor(c) {
    // veined marble on the upper walls
    repaint(c, [HV_UP, HV_UP2], 6, 25, (x, y) => {
      const v = Math.abs(((x * 3 + y * 7 + (hash2(x >> 4, 1) % 11)) % 37) - 18);
      return v === 0 ? mix(HV_UP, P.s3, 0.6) : v === 1 && (x + y) % 3 === 0 ? mix(HV_UP, P.s4, 0.6) : (x % 24 === 0 ? mix(HV_UP, P.c3, 0.5) : HV_UP);
    });
    // gilded band with the founding date
    R(c, INK, -84, 6, 360, 1);
    for (const [x0, x1] of [[-84, -2], [4, 188], [194, 276]]) { R(c, P.y1, x0, 7, x1 - x0, 2); R(c, P.y2, x0, 7, x1 - x0, 1); for (let x = x0 + 2; x < x1; x += 6) R(c, P.y0, x, 8, 2, 1); }
    // TELLERS sign and a brass clock over the teller line
    R(c, INK, 40, 11, 40, 8); R(c, P.y1, 41, 12, 38, 6); R(c, P.y2, 41, 12, 38, 1); textC(c, 'TELLERS', 60, 13, P.w0);
    wallClock(c, 30, 17, 5.2, P.c4, P.y1);
    // card services screens
    R(c, INK, 126, 10, 58, 7); R(c, P.u0, 127, 11, 56, 5); textC(c, 'CARD SERVICE', 155, 11, P.y3);
    wallScreen(c, 154, 18, 30, 15, 'bars', P.u3);
    // harbour painting in a gilt frame
    art(c, 2, 10, 24, 16, P.y1, P.y2, (x, y, w, h) => {
      R(c, P.u4, x, y, w, h - 5); R(c, P.y3, x + w - 6, y + 2, 2, 2); R(c, P.u2, x, y + h - 5, w, 5); R(c, P.u3, x, y + h - 5, w, 1);
      R(c, P.w1, x + 5, y + h - 7, 9, 2); R(c, INK, x + 9, y + 2, 1, 8); R(c, P.white, x + 6, y + 3, 3, 5); R(c, P.white, x + 10, y + 4, 3, 4);
    });
    // the vault door in the right wing, a safe-deposit wall in the left
    vaultDoor(c, 232, 22, 13);
    R(c, INK, 220, 37, 25, 2); R(c, P.s2, 221, 37, 23, 1);
    R(c, INK, -82, 9, 46, 30); R(c, P.s0, -81, 10, 44, 28);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 7; k++) {
      const bx = -80 + k * 8 + (r & 1 ? 0 : 0), by = 11 + r * 7, wide = (k + r) % 3 === 0 ? 2 : 1;
      if (k * 8 + 8 * wide > 42) continue;
      R(c, P.y0, bx, by, 8 * wide - 1, 6); R(c, P.y1, bx, by, 8 * wide - 2, 5); R(c, P.y2, bx, by, 8 * wide - 2, 1);
      R(c, INK, bx + 3, by + 2, 2, 1); R(c, P.y3, bx + 1, by + 1, 1, 1);
    }
    for (const x of [-22, 112, 206, 268]) { sconce(c, x, 16, P.y1); pool(c, x + 1, 46, 12, 4, P.y3, 0.1); }
  },
  props: {
    hv_teller: [88, 46, (c) => {
      shadow(c, 0, 44, 88);
      // mahogany front with raised panels and a brass kick rail
      box(c, 0, 26, 88, 18, P.w1, P.w2, P.w0);
      for (let i = 0; i < 3; i++) {
        const x = 4 + i * 28;
        R(c, P.w0, x, 29, 24, 1); R(c, P.w0, x, 29, 1, 10); R(c, P.w2, x + 1, 39, 23, 1); R(c, P.w2, x + 23, 30, 1, 9);
        R(c, mix(P.w1, P.w2, 0.4), x + 1, 30, 22, 9); R(c, P.w2, x + 3, 32, 18, 1);
        R(c, INK, x + 10, 33, 4, 4); R(c, P.y1, x + 11, 34, 2, 2); R(c, P.y2, x + 11, 34, 1, 1);
      }
      R(c, P.y0, 1, 42, 86, 1); R(c, P.y2, 1, 41, 86, 1);
      // marble top
      R(c, INK, 0, 21, 88, 6); R(c, P.c4, 1, 22, 86, 2); R(c, P.white, 1, 22, 86, 1); R(c, P.c3, 1, 24, 86, 1); R(c, P.c2, 1, 25, 86, 1);
      for (const vx of [9, 30, 52, 71]) R(c, P.s4, vx, 22, 3, 1);
      // brass grille cages with arched tops
      for (let i = 0; i < 3; i++) {
        const gx = 4 + i * 28;
        for (let b = 0; b < 25; b += 3) R(c, P.y0, gx + b, 8, 1, 13);
        for (let b = 1; b < 25; b += 3) R(c, P.y2, gx + b, 8, 1, 1);
        R(c, INK, gx - 1, 6, 26, 2); R(c, P.y1, gx, 7, 24, 1);
        for (let k = 0; k < 13; k++) { const yy = 6 - Math.round(4 * Math.sin(Math.PI * k / 12)); R(c, INK, gx + k * 2 - 1, yy, 2, 1); R(c, P.y2, gx + k * 2, yy + 1, 1, 1); }
        R(c, rgba(P.u4, 0.3), gx + 6, 14, 12, 7); R(c, P.w0, gx + 8, 19, 8, 2); R(c, P.c2, gx + 9, 20, 6, 1);
        R(c, INK, gx + 10, 0, 5, 4); R(c, P.y1, gx + 11, 1, 3, 2); text(c, String(i + 1), gx + 11, -1, P.w0);
      }
      for (const px of [1, 29, 57, 85]) { R(c, INK, px, 2, 3, 20); R(c, P.y1, px + 1, 3, 1, 18); R(c, P.y3, px + 1, 3, 1, 4); }
      // a green banker's lamp on the end station
      lampDesk(c, 76, 16, P.g1);
    }],
    hv_card: [52, 32, (c) => {
      shadow(c, 0, 30, 52);
      box(c, 2, 17, 48, 13, P.w1, P.w2, P.w0);
      R(c, P.w0, 26, 19, 1, 9); for (const x of [8, 34]) { R(c, P.w2, x, 21, 10, 5); R(c, P.w0, x + 4, 23, 2, 1); }
      R(c, INK, 0, 12, 52, 6); R(c, P.g1, 1, 13, 50, 3); R(c, P.g2, 1, 13, 50, 1); R(c, P.y1, 1, 16, 50, 1);
      // two monitors (backs) with the dispute queue, a card terminal, a binder of chargeback codes
      for (const x of [9, 25]) { R(c, INK, x, 1, 14, 11); R(c, P.s1, x + 1, 2, 12, 9); R(c, P.s2, x + 1, 2, 12, 1); R(c, INK, x + 6, 12, 2, 1); }
      R(c, INK, 41, 8, 6, 6); R(c, P.s0, 42, 9, 4, 4); R(c, P.t3, 43, 10, 2, 1); R(c, P.s2, 42, 12, 4, 1);
      R(c, INK, 2, 9, 6, 5); R(c, P.r1, 3, 10, 4, 3); R(c, P.white, 4, 11, 2, 1);
      R(c, INK, 18, 14, 16, 3); R(c, P.y1, 19, 15, 14, 1); text(c, 'CARD', 20, 13, P.w0);
    }],
    hv_writing: [36, 32, (c) => {
      shadow(c, 0, 30, 36);
      for (const lx of [3, 31]) { R(c, INK, lx, 12, 3, 18); R(c, P.y1, lx + 1, 13, 1, 16); R(c, P.y3, lx + 1, 13, 1, 3); }
      R(c, INK, 4, 22, 28, 3); R(c, P.y1, 5, 23, 26, 1);
      // marble top with slip holders and chained pens
      R(c, INK, 0, 8, 36, 6); R(c, P.c4, 1, 9, 34, 2); R(c, P.white, 1, 9, 34, 1); R(c, P.c2, 1, 11, 34, 2);
      R(c, INK, 4, 2, 28, 7); R(c, P.w1, 5, 3, 26, 5);
      for (let k = 0; k < 4; k++) { R(c, [P.u3, P.white, P.k1, P.y3][k], 6 + k * 6, 2, 5, 3); R(c, P.w0, 6 + k * 6, 5, 5, 1); }
      for (const px of [8, 26]) { R(c, P.s2, px, 9, 1, 2); R(c, P.s2, px + 1, 11, 1, 1); R(c, INK, px + 2, 10, 3, 1); }
      lampDesk(c, 14, 2, P.g1);
    }],
    hv_bench: [44, 20, (c) => {
      shadow(c, 0, 18, 44);
      R(c, INK, 2, 13, 3, 5); R(c, INK, 39, 13, 3, 5); R(c, P.w1, 3, 13, 1, 4); R(c, P.w1, 40, 13, 1, 4);
      R(c, INK, 0, 0, 44, 10); R(c, P.w1, 1, 1, 42, 8); R(c, P.w2, 1, 1, 42, 1);
      R(c, P.r1, 3, 2, 38, 6); R(c, P.r2, 3, 2, 38, 1); for (let x = 5; x < 40; x += 4) R(c, P.y2, x, 4, 1, 1);
      R(c, INK, 0, 9, 44, 5); R(c, P.r2, 1, 10, 42, 2); R(c, P.r1, 1, 12, 42, 1); for (let x = 3; x < 42; x += 4) R(c, P.y2, x, 12, 1, 1);
    }],
    hv_urn: [18, 34, (c) => {
      shadow(c, 1, 32, 16);
      R(c, INK, 4, 28, 10, 4); R(c, P.y0, 5, 29, 8, 2); R(c, INK, 6, 25, 6, 4); R(c, P.y1, 7, 26, 4, 2);
      disc(c, 9, 20, 6, (dx, dy, d) => (d > 5.2 ? INK : -dx - dy > 3 ? P.y3 : -dx - dy > -2 ? P.y2 : P.y1));
      R(c, INK, 2, 14, 14, 2); R(c, P.y2, 3, 14, 12, 1);
      // palm fronds
      const frond = (x0, y0, dx, dy) => { for (let k = 0; k < 6; k++) { const x = x0 + Math.round(dx * k), y = y0 + Math.round(dy * k + 0.15 * k * k); R(c, INK, x, y - 1, 2, 3); R(c, k & 1 ? P.g2 : P.g3, x, y, 2, 1); } };
      frond(8, 13, -1.4, -2); frond(9, 13, 1.4, -2); frond(8, 13, -1.6, -0.6); frond(9, 13, 1.6, -0.6); frond(8, 12, 0.1, -2.2);
    }],
    hv_column: [16, 60, (c) => {
      shadow(c, 0, 58, 16); R(c, SH2, 1, 56, 15, 2);
      // plinth, fluted shaft, gilded capital
      box(c, 0, 50, 16, 8, P.c3, P.c4, P.c2); R(c, INK, 1, 48, 14, 3); R(c, P.c4, 2, 49, 12, 1);
      R(c, INK, 2, 10, 12, 39);
      for (let x = 3; x < 13; x++) R(c, [P.white, P.c4, P.c4, P.c3, P.c3, P.c4, P.c3, P.c2, P.c3, P.c2][x - 3], x, 11, 1, 37);
      for (const fx of [5, 8, 11]) R(c, mix(P.c3, P.c2, 0.6), fx, 12, 1, 35);
      R(c, INK, 0, 4, 16, 7); R(c, P.y1, 1, 5, 14, 4); R(c, P.y2, 1, 5, 14, 1); R(c, P.y0, 1, 8, 14, 1);
      R(c, INK, 0, 0, 16, 5); R(c, P.c4, 1, 1, 14, 3); R(c, P.white, 1, 1, 14, 1); R(c, P.y2, 3, 6, 2, 2); R(c, P.y2, 11, 6, 2, 2);
    }],
  },
  layout: {
    whiteboard: { x: 126, y: 18, w: 26, h: 15 },
    windows: [[86, 22]],
    wingWindows: [[-14, 22], [250, 22]],
    logo: { x: 106, y: 12 },
    props: [
      ['int_hv_teller', 64, 80],
      ['int_queue_rope', 56, 106],
      ['int_hv_card', 156, 86],
      ['int_hv_writing', 146, 122],
      ['int_hv_column', 4, 62], ['int_hv_column', 188, 62],
      ['door_mat', 96, 148, 1],
    ],
    decor: [['int_hv_urn', 22, 136], ['int_hv_urn', 174, 142]],
    decorB: [['int_hv_urn', 22, 136], ['int_hv_urn', 174, 142]],
    spots: [[36, 63, 'down'], [92, 63, 'down'], [156, 71, 'down'], [118, 120, 'right']],
    extra: [[64, 63], [176, 71]],
    exec: { x: 128, y: 136, facing: 'left' }, teammate: { x: 70, y: 138, facing: 'right' },
    wing: [
      ['int_hv_bench', -46, 92], ['int_hv_bench', -46, 132], ['int_hv_urn', -76, 70], ['int_hv_urn', -14, 70],
      ['int_queue_rope', 232, 72], ['int_hv_bench', 236, 120], ['int_hv_urn', 266, 140],
    ],
  },
};

// ================================================================ Pellham Wealth Partners (fs-wealth-01)
// A private townhouse library: green damask walls, herringbone parquet, a Persian rug, a fireplace with an oil
// painting over it, leather wingbacks round a tea table, a partner's desk with a small ticker, bar cart and long-case clock.
const PW_UP = P.g0, PW_UP2 = mix(P.g0, P.g1, 0.4);
const PW = {
  walls: { upper: PW_UP, upper2: PW_UP2, wainTop: 24, wain: P.w1, wainL: P.w2, wainD: P.w0, rail: P.y1, railL: P.y2, base: P.w0 },
  look: 'legal',
  floor(x, y) {
    // herringbone parquet
    const gx = Math.floor(x / 6), lx = x % 6, dir = gx & 1;
    const t = dir ? y + lx : y - lx + 6000, plank = Math.floor(t / 4);
    let col = [P.w2, mix(P.w2, P.w3, 0.3), mix(P.w2, P.w1, 0.25), mix(P.w2, P.w3, 0.15)][hash2(gx, plank) & 3];
    if (t % 4 === 0) col = mix(P.w1, P.w0, 0.3);
    else if (t % 4 === 1) col = mix(col, P.w3, 0.25);
    if (lx === 5) col = mix(col, P.w1, 0.5);
    return col;
  },
  rugs: [[30, 70, 132, 50, [P.r0, P.r1, P.y1]], [-76, 100, 56, 30, [P.u0, P.u1, P.c3]], [210, 108, 54, 28, [P.r0, P.r1, P.y1]]],
  logo: 'plaque',
  whiteboard(c, K, wb) {
    // a small brass-framed screen with the market ticker
    const { x, y, w, h } = wb;
    R(c, SH, x + 1, y + h, w, 1); R(c, INK, x, y, w, h); R(c, P.y1, x + 1, y + 1, w - 2, h - 2); R(c, P.y2, x + 1, y + 1, w - 2, 1);
    R(c, P.u0, x + 2, y + 2, w - 4, h - 4);
    let py = y + 7; for (let i = 0; i < w - 4; i++) { py = Math.max(y + 3, Math.min(y + h - 4, py + ((hash2(i, 77) % 3) - 1) - (i % 7 === 0 ? 1 : 0))); R(c, P.g3, x + 2 + i, py, 1, 1); }
    R(c, P.s0, x + 2, y + h - 4, w - 4, 2); for (let i = 0; i < w - 6; i += 4) R(c, i % 8 ? P.r3 : P.g4, x + 3 + i, y + h - 3, 2, 1);
  },
  decor(c) {
    // green damask: little gold-flecked lozenges
    repaint(c, [PW_UP, PW_UP2, mix(PW_UP, P.y1, 0.35)], 6, 23, (x, y) => {
      const dx = Math.abs((x % 10) - 5), dy = Math.abs(((y + ((x / 10) | 0) * 5) % 10) - 5);
      return dx + dy === 4 ? mix(P.g0, P.g1, 0.55) : dx + dy === 0 ? mix(P.g0, P.y1, 0.3) : (dx === 0 && dy < 3) ? mix(P.g0, P.g1, 0.3) : P.g0;
    });
    // picture rail
    R(c, INK, -84, 9, 360, 1); R(c, P.w2, -84, 10, 360, 1);
    // oil painting over the fireplace: a country house at dusk
    art(c, 76, 7, 40, 16, P.y1, P.y2, (x, y, w, h) => {
      for (let yy = 0; yy < h; yy++) R(c, yy < 4 ? P.y3 : yy < 7 ? mix(P.y2, P.k1, 0.5) : mix(P.g1, P.g2, (yy & 1) * 0.4), x, y + yy, w, 1);
      R(c, P.c3, x + 13, y + 5, 10, 5); R(c, P.r1, x + 12, y + 4, 12, 1); R(c, P.y2, x + 15, y + 7, 1, 1); R(c, P.y2, x + 19, y + 7, 1, 1);
      R(c, P.g0, x + 3, y + 3, 4, 7); R(c, P.g0, x + 28, y + 4, 5, 6); R(c, P.g1, x + 2, y + 5, 6, 3);
    });
    R(c, P.y3, 92, 6, 8, 1);
    // a portrait and a small landscape in the wings, a hunting print in the core
    art(c, -54, 10, 14, 20, P.y1, P.y2, (x, y, w, h) => { R(c, P.w0, x, y, w, h); disc(c, x + w / 2, y + 6, 3, () => P.c2); R(c, P.w2, x + w / 2 - 3, y + 2, 6, 2); R(c, P.u0, x + 2, y + 9, w - 4, h - 9); R(c, P.white, x + w / 2 - 1, y + 10, 2, 3); });
    art(c, 230, 10, 22, 14, P.y1, P.y2, (x, y, w, h) => { R(c, P.u4, x, y, w, h); R(c, P.u3, x, y, w, 3); R(c, P.g2, x, y + h - 4, w, 4); R(c, P.g1, x + 3, y + 3, 4, 7); R(c, P.u2, x + 10, y + h - 3, 8, 1); });
    // the firm's crest
    // sconces either side of the fireplace, and the fire's glow on the rug
    for (const x of [66, 124, -60]) sconce(c, x, 17, P.y1, P.y3);
    pool(c, 96, 66, 28, 8, P.y1, 0.14); pool(c, 96, 64, 16, 4, P.y2, 0.12);
    // medallion on the Persian rug
    for (let k = 0; k < 12; k++) { R(c, P.y1, 96 - k, 82 + k, 2 * k + 1, 1); R(c, P.y1, 96 - k, 106 - k, 2 * k + 1, 1); }
    for (let k = 0; k < 9; k++) { R(c, P.r2, 96 - k, 85 + k, 2 * k + 1, 1); R(c, P.r2, 96 - k, 103 - k, 2 * k + 1, 1); }
    for (let k = 0; k < 4; k++) { R(c, P.u1, 96 - k, 90 + k, 2 * k + 1, 1); R(c, P.u1, 96 - k, 98 - k, 2 * k + 1, 1); }
    R(c, P.c3, 96, 94, 1, 1);
  },
  props: {
    pw_fireplace: [52, 40, (c) => {
      shadow(c, 0, 38, 52);
      // hearth stone
      R(c, INK, 0, 34, 52, 5); R(c, P.c3, 1, 35, 50, 2); R(c, P.c2, 1, 37, 50, 1);
      // surround: carved stone pillars and mantel
      box(c, 3, 8, 46, 27, P.c4, P.white, P.c2);
      R(c, INK, 12, 14, 28, 21); R(c, P.s0, 13, 15, 26, 20);
      R(c, P.c3, 6, 12, 4, 21); R(c, P.c3, 42, 12, 4, 21); R(c, P.c2, 9, 12, 1, 21); R(c, P.c2, 45, 12, 1, 21);
      // the fire: logs and flames
      R(c, P.w1, 16, 31, 20, 2); R(c, P.w0, 18, 30, 16, 1); R(c, INK, 15, 33, 22, 1);
      for (const [fx, fh] of [[18, 7], [21, 10], [24, 12], [27, 9], [30, 11], [33, 6]]) { R(c, P.y0, fx, 31 - fh, 3, fh); R(c, P.y1, fx, 31 - fh + 2, 2, fh - 2); R(c, P.y2, fx + 1, 31 - fh + 4, 1, fh - 4); }
      R(c, P.y3, 24, 25, 1, 4); R(c, P.y3, 30, 26, 1, 3);
      R(c, INK, 13, 15, 26, 1);
      // mantel shelf with a carriage clock and candlesticks
      R(c, INK, 0, 6, 52, 4); R(c, P.c4, 1, 7, 50, 1); R(c, P.c2, 1, 8, 50, 1);
      R(c, INK, 22, 0, 8, 7); R(c, P.y1, 23, 1, 6, 5); R(c, P.white, 24, 2, 4, 3); R(c, INK, 26, 3, 1, 1);
      for (const x of [6, 43]) { R(c, INK, x, 1, 3, 6); R(c, P.y2, x + 1, 2, 1, 4); R(c, P.y3, x + 1, 0, 1, 1); }
      R(c, INK, 34, 3, 5, 4); R(c, P.u1, 35, 4, 3, 2); R(c, P.k1, 35, 2, 2, 2);
    }],
    pw_wing: [16, 24, (c) => {
      shadow(c, 0, 22, 16);
      // a front-facing oxblood wingback with nailheads
      R(c, INK, 1, 0, 14, 15); R(c, P.r1, 2, 1, 12, 13); R(c, P.r2, 2, 1, 12, 1); R(c, P.r2, 2, 1, 1, 12); R(c, P.r0, 13, 2, 1, 12);
      R(c, INK, 0, 6, 4, 12); R(c, INK, 12, 6, 4, 12); R(c, P.r2, 1, 7, 2, 10); R(c, P.r1, 13, 7, 2, 10); R(c, P.r2, 13, 7, 1, 2);
      R(c, INK, 3, 12, 10, 6); R(c, P.r2, 4, 13, 8, 2); R(c, P.r1, 4, 15, 8, 2);
      for (const [x, y] of [[5, 4], [8, 4], [11, 4], [6, 8], [10, 8]]) R(c, P.r0, x, y, 1, 1);
      for (let x = 1; x < 15; x += 2) R(c, P.y2, x, 17, 1, 1);
      R(c, INK, 2, 18, 2, 4); R(c, INK, 12, 18, 2, 4); R(c, P.w1, 2, 18, 1, 3); R(c, P.w1, 12, 18, 1, 3);
    }],
    pw_wing_back: [16, 20, (c) => {
      shadow(c, 0, 18, 16);
      R(c, INK, 3, 15, 2, 4); R(c, INK, 11, 15, 2, 4);
      R(c, INK, 1, 0, 14, 16); R(c, P.r1, 2, 1, 12, 14); R(c, P.r2, 2, 1, 12, 1); R(c, P.r0, 2, 13, 12, 2); R(c, P.r0, 13, 2, 1, 12);
      R(c, INK, 0, 3, 3, 10); R(c, INK, 13, 3, 3, 10); R(c, P.r2, 1, 4, 1, 8); R(c, P.r0, 14, 4, 1, 8);
      for (let x = 3; x < 14; x += 2) R(c, P.y2, x, 14, 1, 1);
    }],
    pw_table: [32, 16, (c) => {
      shadow(c, 0, 14, 32);
      for (const lx of [2, 28]) { R(c, INK, lx, 8, 2, 6); R(c, P.w0, lx, 8, 1, 5); }
      R(c, INK, 0, 4, 32, 6); R(c, P.w1, 1, 5, 30, 3); R(c, P.w2, 1, 5, 30, 1); R(c, P.w0, 1, 8, 30, 1);
      // tea service and a client portfolio
      R(c, INK, 4, 0, 7, 6); R(c, P.white, 5, 1, 5, 4); R(c, P.u2, 5, 3, 5, 1); R(c, INK, 11, 2, 2, 1); R(c, INK, 6, -1, 3, 1);
      cup(c, 14, 3); cup(c, 18, 3);
      R(c, INK, 22, 3, 8, 3); R(c, P.g0, 23, 4, 6, 1); R(c, P.y1, 25, 4, 2, 1);
    }],
    pw_desk: [52, 32, (c) => {
      shadow(c, 0, 30, 52);
      // pedestals with drawers
      for (const x of [2, 34]) { box(c, x, 14, 16, 16, P.w1, P.w2, P.w0); for (const y of [17, 22]) { R(c, P.w0, x + 2, y + 3, 12, 1); R(c, P.y1, x + 7, y + 1, 2, 1); } }
      R(c, P.w0, 18, 14, 16, 8); R(c, P.w1, 19, 15, 14, 1);
      // top with green leather inlay
      R(c, INK, 0, 9, 52, 7); R(c, P.w1, 1, 10, 50, 5); R(c, P.g1, 4, 10, 44, 3); R(c, P.g2, 4, 10, 44, 1); R(c, P.w2, 1, 14, 50, 1);
      // banker's lamp, the small ticker monitor, a fountain pen and a folder
      lampDesk(c, 4, 3, P.g1);
      R(c, INK, 28, 0, 14, 10); R(c, P.y1, 29, 1, 12, 8); R(c, P.u0, 30, 2, 10, 6);
      for (let i = 0; i < 10; i++) R(c, P.g3, 30 + i, 5 - ((i * 3) % 4 === 0 ? 1 : 0) - (i > 6 ? 1 : 0), 1, 1);
      R(c, INK, 34, 10, 2, 1);
      R(c, INK, 14, 9, 9, 4); R(c, P.c4, 15, 10, 7, 2); R(c, P.u0, 19, 10, 3, 1);
      R(c, INK, 45, 8, 4, 4); R(c, P.y3, 46, 9, 2, 2);
    }],
    pw_cart: [22, 26, (c) => {
      shadow(c, 0, 24, 22);
      for (const lx of [1, 19]) { R(c, INK, lx, 6, 2, 16); R(c, P.y1, lx, 7, 1, 14); }
      disc(c, 4, 22, 2, (dx, dy, d) => (d > 1.2 ? INK : P.s3)); disc(c, 18, 22, 2, (dx, dy, d) => (d > 1.2 ? INK : P.s3));
      R(c, INK, 0, 12, 22, 3); R(c, P.y1, 1, 13, 20, 1); R(c, INK, 0, 19, 22, 2); R(c, P.y1, 1, 19, 20, 1);
      // decanters and glasses
      for (const [x, col] of [[3, P.y0], [9, P.r1], [15, P.w2]]) { R(c, INK, x, 3, 5, 9); R(c, rgba(P.u4, 0.6), x + 1, 4, 3, 7); R(c, col, x + 1, 7, 3, 4); R(c, INK, x + 1, 1, 3, 2); R(c, P.white, x + 1, 4, 1, 2); }
      for (const x of [4, 10, 16]) { R(c, INK, x, 15, 3, 4); R(c, rgba(P.u4, 0.7), x + 1, 16, 1, 2); }
    }],
    pw_clock: [14, 48, (c) => {
      shadow(c, 0, 46, 14);
      box(c, 1, 14, 12, 32, P.w1, P.w2, P.w0);
      R(c, INK, 4, 18, 6, 18); R(c, rgba(P.u4, 0.25), 5, 19, 4, 16); R(c, P.y1, 6, 19, 1, 10); disc(c, 7, 31, 2, (dx, dy, d) => (d > 1.5 ? INK : P.y2));
      R(c, INK, 0, 0, 14, 15); R(c, P.w1, 1, 1, 12, 13); R(c, P.w2, 1, 1, 12, 1);
      disc(c, 7, 8, 5, (dx, dy, d) => (d > 4.3 ? INK : d > 3.6 ? P.y1 : P.c4)); R(c, INK, 7, 5, 1, 3); R(c, INK, 7, 8, 2, 1);
      R(c, INK, 2, -1, 10, 2); R(c, P.y1, 6, -1, 2, 1);
    }],
  },
  layout: {
    whiteboard: { x: 204, y: 11, w: 20, h: 13 },
    windows: [[10, 26, 'tall']],
    wingWindows: [[-74, 26, 'tall'], [256, 26, 'tall']],
    logo: { x: 233, y: 26 },
    props: [
      ['int_pw_fireplace', 96, 58],
      ['int_tall_bookshelf', 44, 54], ['int_tall_bookshelf', 148, 54],
      ['int_pw_wing', 70, 86], ['int_pw_wing', 122, 86],
      ['int_pw_table', 96, 102],
      ['int_pw_wing_back', 66, 114], ['int_pw_wing_back', 126, 114],
      ['int_pw_clock', 180, 58],
      ['door_mat', 96, 148, 1],
    ],
    decor: [['int_tall_plant', 20, 92], ['int_tall_plant', 176, 142]],
    decorB: [['int_tall_plant', 20, 92], ['int_tall_plant', 176, 142]],
    spots: [[70, 70, 'down'], [122, 70, 'down'], [156, 96, 'left'], [36, 112, 'right']],
    extra: [[96, 70], [20, 66]],
    exec: { x: 152, y: 132, facing: 'left' }, teammate: { x: 52, y: 138, facing: 'right' },
    wing: [
      ['int_tall_bookshelf', -24, 54], ['int_pw_wing', -48, 108], ['int_globe', -18, 120], ['plant_pot', -78, 142],
      ['int_pw_desk', 236, 94], ['int_pw_wing_back', 236, 122], ['int_pw_cart', 206, 70], ['int_globe', 266, 110], ['int_tall_plant', 268, 142],
    ],
  },
};

// ================================================================ Tessellate Industrial (fs-ap-01)
// A manufacturer's finance floor: board-formed concrete, an orange safety band and a silver duct, a tessellated
// triangle feature wall, a wall of plant-floor monitors, open bench desks buried in invoices, a scanner and a sorter.
const TS_UP = mix(P.s4, P.c3, 0.25), TS_UP2 = mix(TS_UP, P.s3, 0.35);
const TS = {
  look: 'insurance',
  walls: { upper: TS_UP, upper2: TS_UP2, wainTop: 30, wain: P.s2, wainL: P.s3, wainD: P.s1, rail: P.y0, railL: P.y1, base: P.s0 },
  floor(x, y) {
    // polished concrete with saw-cut joints and a painted walkway
    let col = mix(P.s3, P.s4, 0.35);
    const m = hash2(x >> 3, y >> 3) % 7, n = hash2(x, y) % 31;
    if (m === 0) col = mix(col, P.s2, 0.25); else if (m === 1) col = mix(col, P.s4, 0.4);
    if (n === 0) col = mix(col, P.s1, 0.4); else if (n === 1) col = mix(col, P.white, 0.4);
    if (x % 48 === 0 || y % 48 === 0) col = mix(P.s2, P.s3, 0.4);
    if (y === 112 || y === 113 || y === 118 || y === 119) col = (x >> 2) & 1 ? P.y2 : mix(P.y2, P.y1, 0.4);
    return col;
  },
  rugs: [],
  logo: 'plaque',
  whiteboard(c, K, wb) {
    // the AP aging board: buckets of invoices by days
    const { x, y, w, h } = wb;
    R(c, SH, x + 1, y + h, w, 1); box(c, x, y, w, h, P.white, null, null); frame(c, x + 1, y + 1, w - 2, h - 2, P.s3);
    text(c, 'AP', x + 3, y + 3, P.u1);
    const b = [[6, P.g2], [9, P.g3], [5, P.y1], [3, P.r2]];
    b.forEach(([bh, col], i) => { R(c, col, x + 13 + i * 5, y + h - 4 - bh, 3, bh); });
    R(c, P.s2, x + 12, y + h - 4, w - 15, 1);
    R(c, P.s3, x + 3, y + 10, 7, 1); R(c, P.s3, x + 3, y + 12, 5, 1); R(c, P.r2, x + 3, y + 14, 6, 1);
    R(c, INK, x + 4, y + h, w - 8, 2); R(c, P.s3, x + 5, y + h, w - 10, 1);
  },
  decor(c) {
    // board-formed concrete: horizontal board marks and tie holes
    repaint(c, [TS_UP, TS_UP2], 6, 29, (x, y) => {
      if (y % 6 === 0) return mix(TS_UP, P.s3, 0.5);
      if (x % 32 === 6 && y % 12 === 3) return P.s2;
      return hash2(x >> 1, y) % 9 === 0 ? mix(TS_UP, P.s3, 0.3) : TS_UP;
    });
    // tessellated triangle feature wall (orange, teal and greys) at the left of the core
    for (let ty = 0; ty < 3; ty++) for (let tx = 0; tx < 6; tx++) {
      const x0 = 2 + tx * 8, y0 = 10 + ty * 8, cols = [P.y0, P.t1, P.s2, P.y1, P.s1, P.t2, P.s3];
      const a = cols[hash2(tx, ty) % cols.length], b = cols[hash2(tx + 9, ty) % cols.length];
      for (let k = 0; k < 8; k++) { R(c, a, x0, y0 + k, 8 - k, 1); R(c, b, x0 + 8 - k, y0 + k, k, 1); }
    }
    frame(c, 1, 9, 50, 26, INK);
    // exposed round duct along the ceiling
    R(c, INK, -84, 7, 360, 6); R(c, P.s4, -84, 8, 360, 1); R(c, P.s3, -84, 9, 360, 2); R(c, P.s2, -84, 11, 360, 1);
    for (let x = -80; x < 276; x += 24) { R(c, INK, x, 7, 1, 6); R(c, P.s5, x + 1, 8, 1, 3); }
    for (const x of [-40, 60, 150, 236]) { R(c, INK, x, 13, 6, 2); R(c, P.s1, x + 1, 13, 4, 1); }
    // the wall of plant-floor monitors: line speed, OEE, a camera on the press line, shipments
    const kinds = [['line', P.g3], ['bars', P.y2], ['cam', P.s4], ['pie', P.t2], ['bars', P.t3], ['line', P.y2], ['queue', P.u3], ['cam', P.s4]];
    for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) { const [kind, acc] = kinds[r * 4 + k]; wallScreen(c, 108 + k * 20, 15 + r * 12, 19, 12, kind, acc, P.u0); }
    R(c, INK, 108, 39, 80, 1);
    // safety sign
    R(c, INK, 194, 16, 30, 16); R(c, P.g2, 195, 17, 28, 14); R(c, P.g3, 195, 17, 28, 1); text(c, 'SAFE', 196, 18, P.white); text(c, '214', 198, 25, P.y3);
    // gear mark on the right wing wall
    disc(c, 253, 22, 8, (dx, dy, d) => { const a = Math.atan2(dy, dx), tooth = ((a + Math.PI) / (Math.PI / 4)) % 1 < 0.5; return d > 7.2 || (d > 5.5 && !tooth) ? null : d > 6.4 ? INK : d < 2.5 ? INK : -dx - dy > 2 ? P.y1 : P.y0; });
    // hard hat and hi-vis on a hook by the door to the plant
    R(c, INK, 268, 18, 1, 3); disc(c, 269, 22, 3, (dx, dy) => (dy > 0.5 ? null : -dx > 0 ? P.y2 : P.y1)); R(c, INK, 265, 22, 9, 1);
    R(c, INK, 266, 24, 7, 10); R(c, P.y1, 267, 25, 5, 8); R(c, P.s5, 267, 28, 5, 1); R(c, P.s5, 267, 31, 5, 1);
    // painted floor marks: a 'keep clear' hatch by the scanner
    for (let k = 0; k < 18; k += 3) R(c, P.y2, 6 + k, 132, 2, 2);
  },
  props: {
    ts_bench: [72, 36, (c) => {
      shadow(c, 0, 34, 72);
      // steel frame legs
      for (const lx of [2, 35, 68]) { R(c, INK, lx, 17, 2, 13); R(c, P.s3, lx, 17, 1, 12); }
      R(c, INK, 2, 26, 68, 1);
      // white bench top
      R(c, INK, 0, 13, 72, 5); R(c, P.white, 1, 14, 70, 2); R(c, P.s4, 1, 16, 70, 1);
      // two workstations: dual monitors with invoices and a spreadsheet, the screens facing us (desks face the wall)
      for (const [x0, s1, s2] of [[4, 'doc', 'rows'], [38, 'bars', 'doc']]) {
        monitor(c, x0, 1, 15, 11, s1, P.y0, P.u0); monitor(c, x0 + 15, 1, 15, 11, s2, P.t2, P.u0);
        keyboard(c, x0 + 9, 14, 12);
      }
      // in-trays of invoices, a calculator with tape, mugs, a hard-hat on the desk
      stackTall(c, 33, 14, 5, 7, P.c4); stackTall(c, 66, 14, 5, 5, P.white);
      R(c, INK, 1, 9, 4, 5); R(c, P.s2, 2, 10, 2, 2); R(c, P.white, 2, 6, 2, 4); R(c, P.s3, 2, 8, 2, 1);
      mug(c, 24, 12, P.y0); mug(c, 57, 12, P.t2);
      // chairs pulled up (backs to us)
      for (const x of [10, 26, 44, 60]) chairBack(c, x - 4, 22, P.s1, P.s2);
    }],
    ts_scanner: [32, 30, (c) => {
      shadow(c, 0, 28, 32);
      // cart with envelopes underneath
      for (const lx of [2, 28]) { R(c, INK, lx, 12, 2, 14); R(c, P.s3, lx, 13, 1, 12); }
      R(c, INK, 1, 22, 30, 2); R(c, P.s3, 2, 22, 28, 1);
      for (let k = 0; k < 4; k++) { R(c, INK, 5 + k * 6, 18, 6, 4); R(c, P.c4, 6 + k * 6, 19, 4, 2); R(c, P.y1, 6 + k * 6, 19, 4, 1); }
      R(c, INK, 0, 11, 32, 3); R(c, P.s4, 1, 12, 30, 1);
      // scanner: feed tray with a stack, body, green status screen, output tray
      box(c, 6, 3, 20, 9, P.s2, P.s3, P.s1);
      R(c, INK, 8, 0, 16, 4); R(c, P.white, 9, 0, 14, 2); R(c, P.s4, 9, 2, 14, 1);
      R(c, INK, 20, 5, 5, 4); R(c, P.g1, 21, 6, 3, 2); R(c, P.g4, 21, 6, 2, 1);
      R(c, INK, 7, 9, 18, 2); R(c, P.s0, 8, 9, 16, 1);
      R(c, INK, 0, 7, 7, 4); R(c, P.white, 1, 8, 6, 1); R(c, P.s4, 1, 9, 6, 1);
    }],
    ts_sorter: [30, 42, (c) => {
      shadow(c, 0, 40, 30);
      box(c, 0, 0, 30, 40, P.s3, P.s4, P.s2);
      for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) {
        const x = 2 + k * 9, y = 2 + r * 7;
        R(c, P.s1, x, y, 8, 6); R(c, P.s0, x, y, 8, 1);
        const fill = hash2(r, k) % 4;
        if (fill) { R(c, P.white, x + 1, y + 6 - fill - 1, 6, fill); R(c, P.s4, x + 1, y + 6 - fill - 1, 6, 1); if (fill > 2) R(c, P.y2, x + 6, y + 2, 1, 2); }
        R(c, [P.u3, P.y2, P.g3, P.k1, P.t3][r], x + 2, y + 5, 3, 1);
      }
      R(c, INK, 0, 37, 30, 1);
    }],
    ts_gear: [22, 30, (c) => {
      shadow(c, 0, 28, 22);
      box(c, 3, 14, 16, 14, P.s1, P.s2, P.s0); R(c, P.y1, 4, 15, 14, 1); R(c, INK, 6, 22, 10, 3); R(c, P.y2, 7, 23, 8, 1);
      // a machined sample gear in a glass cube
      R(c, INK, 2, 1, 18, 14); R(c, rgba(P.u4, 0.35), 3, 2, 16, 12); R(c, rgba(P.white, 0.6), 4, 3, 1, 4);
      disc(c, 11, 8, 5.5, (dx, dy, d) => { const a = Math.atan2(dy, dx), tooth = ((a + Math.PI) / (Math.PI / 5)) % 1 < 0.5; return d > 5 || (d > 4 && !tooth) ? null : d < 1.5 ? P.s0 : -dx - dy > 1 ? P.s5 : P.s3; });
    }],
    ts_boxes: [28, 30, (c) => {
      shadow(c, 0, 28, 28);
      const bx = (x, y, label) => { box(c, x, y, 13, 10, P.c3, P.c4, P.c2); R(c, P.white, x + 3, y + 3, 7, 3); R(c, P.s2, x + 4, y + 4, 5, 1); if (label) R(c, P.r2, x + 3, y + 7, 3, 1); R(c, P.c1, x + 1, y + 1, 11, 1); };
      bx(1, 18, 1); bx(14, 18, 0); bx(1, 8, 0); bx(14, 8, 1); bx(7, -1, 1);
    }],
  },
  layout: {
    whiteboard: { x: -34, y: 12, w: 32, h: 20 },
    windows: [[56, 22]],
    wingWindows: [[-80, 22], [-58, 22], [216, 22]],
    logo: { x: 226, y: 15 },
    props: [
      ['int_ts_bench', 44, 82], ['int_ts_bench', 148, 82],
      ['int_ts_sorter', 96, 58],
      ['int_ts_scanner', 24, 128],
      ['int_ts_gear', 170, 132],
      ['door_mat', 96, 148, 1],
    ],
    decor: [['plant_pot', 136, 136]], decorB: [['plant_pot', 136, 136]],
    spots: [[30, 98, 'down'], [62, 98, 'down'], [132, 98, 'down'], [164, 98, 'down']],
    extra: [[80, 70], [116, 70]],
    exec: { x: 120, y: 134, facing: 'left' }, teammate: { x: 70, y: 138, facing: 'right' },
    wing: [
      ['int_ts_bench', -44, 82], ['int_copier', -66, 132], ['water_cooler', -20, 132],
      ['meeting_table', 236, 106], ['int_ts_boxes', 266, 64], ['int_ts_boxes', 208, 140], ['int_tall_plant', 268, 142],
    ],
  },
};

// ================================================================ Pell County records office (gov-records-01)
// A county records hall: limestone walls over a navy dado, terrazzo with brass strips, the county seal between two
// flags, a 'now serving' board over three numbered windows, a ticket machine, map drawers and the deed-book stacks.
const PC_UP = mix(P.c4, P.s5, 0.3);
function flag(c, x, y, kind) {
  R(c, INK, x, y, 1, 30); R(c, P.y1, x, y - 2, 1, 2); R(c, P.y2, x - 1, y - 3, 3, 1);
  const w = 12, h = 8;
  for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
    const wave = Math.round(Math.sin((xx + yy * 0.3) / 2.2));
    let col;
    if (kind === 'stars') col = xx < 5 && yy < 4 ? (((xx + yy) & 1) ? P.white : P.u1) : (yy & 1 ? P.white : P.r2);
    else col = yy === 0 || yy === h - 1 ? P.y1 : (Math.hypot(xx - 6, yy - 3.5) < 2.5 ? P.y2 : P.u1);
    R(c, col, x + 1 + xx, y + 1 + yy + wave, 1, 1);
  }
}
const PC = {
  walls: { upper: PC_UP, upper2: PC_UP, wainTop: 28, wain: P.u1, wainL: P.u2, wainD: P.u0, rail: P.y1, railL: P.y2, base: P.s0 },
  floor(x, y) {
    // terrazzo with brass divider strips
    const n = hash2(x, y) % 41, base = mix(P.c3, P.c4, 0.55);
    let col = base;
    if (n === 0) col = mix(base, P.s2, 0.5); else if (n === 1) col = mix(base, P.r2, 0.45); else if (n === 2) col = mix(base, P.u2, 0.45); else if (n === 3) col = P.white; else if (n < 7) col = mix(base, P.c2, 0.4);
    if (x % 40 === 0 || y % 40 === 0) col = mix(P.y1, P.c3, 0.35);
    return col;
  },
  rugs: [[-74, 100, 60, 34, [P.u0, P.u1, P.c3]]],
  logo: 'plaque',
  whiteboard(c, K, wb) {
    // public notices in a glass case
    const { x, y, w, h } = wb;
    R(c, SH, x + 1, y + h, w, 1); R(c, INK, x, y, w, h); R(c, P.w2, x + 1, y + 1, w - 2, h - 2); R(c, P.w3, x + 1, y + 1, w - 2, 1);
    R(c, P.c4, x + 2, y + 2, w - 4, h - 4);
    for (let k = 0; k < Math.floor((w - 4) / 8); k++) { const nx = x + 3 + k * 8; R(c, P.white, nx, y + 9, 7, h - 12); for (let r = 0; r < 4; r++) R(c, P.s3, nx + 1, y + 12 + r * 2, 5 - (r & 1), 1); R(c, [P.r2, P.u2, P.g2][k], nx + 1, y + 10, 3, 1); }
    R(c, P.u1, x + 2, y + 2, w - 4, 6); text(c, 'INFO', x + 2, y + 2, P.white);
    R(c, 'rgba(255,255,255,0.35)', x + 3, y + 3, 1, h - 6);
  },
  decor(c) {
    // limestone ashlar
    repaint(c, [PC_UP], 6, 27, (x, y) => {
      const row = Math.floor((y - 6) / 7), lx = (x + (row & 1) * 12) % 24;
      if ((y - 6) % 7 === 6 || lx === 23) return mix(PC_UP, P.c2, 0.45);
      if ((y - 6) % 7 === 0) return mix(PC_UP, P.white, 0.4);
      return hash2(x >> 2, y >> 1) % 13 === 0 ? mix(PC_UP, P.c3, 0.5) : PC_UP;
    });
    // NOW SERVING board over the windows
    R(c, SH, 33, 20, 60, 1); R(c, INK, 32, 8, 60, 12); R(c, P.s0, 33, 9, 58, 10);
    text(c, 'NOW SERVING', 35, 10, P.r3); R(c, P.r1, 35, 16, 54, 1);
    R(c, INK, 72, 20, 18, 7); R(c, P.s0, 73, 21, 16, 5); text(c, 'A42', 75, 21, P.y2);
    // county seal between flags
    flag(c, 122, 9, 'stars'); flag(c, 156, 9, 'county');
    disc(c, 141, 21, 11, (dx, dy, d) => {
      if (d > 10.3) return INK; if (d > 8.8) return -dx - dy > 0 ? P.y2 : P.y1; if (d > 8.1) return INK;
      if (d > 6.2) return ((Math.atan2(dy, dx) * 6 / Math.PI + 12) | 0) & 1 ? P.u2 : P.u1;
      return -dx - dy > 4 ? P.u3 : P.u2;
    });
    // the seal: a courthouse dome and a sheaf
    R(c, P.white, 137, 22, 9, 4); R(c, P.white, 138, 19, 7, 3); R(c, P.white, 140, 17, 3, 2); R(c, P.y2, 141, 16, 1, 1);
    for (const px of [138, 140, 142, 144]) R(c, P.u1, px, 23, 1, 3);
    R(c, P.y2, 135, 26, 13, 1);
    // the county map, framed, in the left wing
    art(c, -36, 9, 30, 24, P.w1, P.w2, (x, y, w, h) => {
      R(c, P.c4, x, y, w, h);
      R(c, P.u3, x, y + 11, w, 2); R(c, P.u4, x, y + 11, w, 1);
      for (let k = 0; k < 5; k++) { R(c, P.s3, x + k * 6, y, 1, h); R(c, P.s3, x, y + k * 5, w, 1); }
      R(c, P.g4, x + 2, y + 2, 9, 7); R(c, P.k1, x + 13, y + 15, 8, 4); R(c, P.y3, x + 20, y + 2, 5, 6); R(c, P.r3, x + 15, y + 6, 1, 1);
    });
    // brass wall plaques for the departments in the right wing
    for (const [x, t] of [[200, 'DEEDS'], [234, 'PLATS']]) sign(c, x, 12, t, P.u0, P.y2, INK);
    for (const x of [-56, 100, 186, 264]) { sconce(c, x, 16, P.y1); pool(c, x + 1, 46, 12, 4, P.y3, 0.09); }
    // the county seal inlaid in the terrazzo in front of the counter
    disc(c, 62, 108, 9, (dx, dy, d) => (d > 8.2 ? P.y1 : d > 6.5 ? P.u1 : d > 5.8 ? P.y1 : null));
    R(c, P.y1, 58, 108, 9, 1); R(c, P.y1, 62, 104, 1, 9);
  },
  props: {
    pc_counter: [100, 44, (c) => {
      shadow(c, 0, 42, 100);
      // oak base with a navy kick and three window bays
      box(c, 0, 26, 100, 16, P.w3, P.w4, P.w2);
      for (let i = 0; i < 3; i++) { const x = 3 + i * 33; R(c, P.w2, x, 28, 28, 1); R(c, P.w4, x, 38, 28, 1); R(c, P.w2, x, 28, 1, 10); R(c, P.w4, x + 27, 29, 1, 9); R(c, mix(P.w3, P.w2, 0.3), x + 1, 29, 26, 9); }
      R(c, P.u0, 1, 39, 98, 2);
      R(c, INK, 0, 21, 100, 6); R(c, P.s4, 1, 22, 98, 2); R(c, P.s5, 1, 22, 98, 1); R(c, P.s3, 1, 24, 98, 1); R(c, P.w2, 1, 25, 98, 1);
      // plexiglass windows with speaking holes and number plates, the clerk's monitor behind each
      for (let i = 0; i < 3; i++) {
        const gx = 3 + i * 33;
        R(c, INK, gx + 18, 14, 9, 7); R(c, P.s1, gx + 19, 15, 7, 5); R(c, P.s2, gx + 19, 15, 7, 1);
        R(c, rgba(P.u4, 0.28), gx, 4, 28, 17); R(c, INK, gx - 1, 3, 30, 1); R(c, P.s4, gx, 3, 28, 1);
        R(c, 'rgba(255,255,255,0.6)', gx + 2, 5, 1, 5); R(c, 'rgba(255,255,255,0.6)', gx + 3, 5, 1, 3); R(c, 'rgba(255,255,255,0.35)', gx + 23, 7, 1, 4);
        disc(c, gx + 14, 15, 2.5, (dx, dy, d) => (d > 1.6 ? 'rgba(27,23,38,0.35)' : null));
        R(c, INK, gx + 9, 20, 10, 2); R(c, P.s2, gx + 10, 20, 8, 1);
        R(c, INK, gx + 10, -1, 9, 7); R(c, P.u1, gx + 11, 0, 7, 5); R(c, P.u2, gx + 11, 0, 7, 1); text(c, String(i + 1), gx + 13, 0, P.white);
        papers(c, gx + 1, 24, 7, 2, P.c4);
      }
      for (const px of [0, 33, 66, 98]) { R(c, INK, px, 3, 2, 19); R(c, P.s3, px, 4, 1, 17); }
      R(c, INK, 88, 13, 9, 7); R(c, P.r2, 89, 14, 7, 5); text(c, 'X', 91, 14, P.white);
      R(c, INK, 40, 18, 4, 4); R(c, P.y2, 41, 19, 2, 2);
    }],
    pc_ticket: [14, 34, (c) => {
      shadow(c, 0, 32, 14);
      R(c, INK, 3, 29, 8, 3); R(c, P.s3, 4, 30, 6, 1); R(c, INK, 6, 14, 2, 16); R(c, P.s4, 6, 15, 1, 14);
      box(c, 1, 3, 12, 12, P.r2, P.r3, P.r1); R(c, INK, 3, 6, 8, 3); R(c, P.s0, 4, 7, 6, 1); R(c, P.y2, 4, 7, 3, 1);
      R(c, P.white, 5, 10, 4, 4); R(c, P.s4, 5, 12, 4, 1); R(c, P.s3, 6, 11, 2, 1);
      R(c, INK, 0, 0, 14, 4); R(c, P.y2, 1, 1, 12, 2); R(c, P.r1, 3, 1, 1, 1); R(c, P.r1, 6, 1, 2, 1); R(c, P.r1, 10, 1, 1, 1);
    }],
    pc_mapcab: [44, 28, (c) => {
      shadow(c, 0, 26, 44);
      box(c, 0, 8, 44, 18, P.g1, P.g2, P.g0);
      for (let r = 0; r < 5; r++) { R(c, P.g0, 1, 11 + r * 3, 42, 1); for (const hx of [8, 32]) R(c, P.s4, hx, 10 + r * 3, 4, 1); R(c, P.white, 19, 10 + r * 3, 6, 1); }
      R(c, INK, 2, 24, 4, 3); R(c, INK, 38, 24, 4, 3);
      // a plat map unrolled on top, held down with a weight and a ruler
      R(c, INK, 0, 4, 44, 5); R(c, P.c4, 1, 5, 42, 3);
      R(c, P.u3, 6, 5, 9, 3); for (let k = 0; k < 7; k++) R(c, P.s2, 3 + k * 6, 5, 1, 3); R(c, P.r2, 22, 6, 6, 1); R(c, P.g3, 30, 5, 5, 2);
      R(c, INK, 0, 2, 3, 6); R(c, P.c3, 1, 3, 1, 4); R(c, INK, 41, 2, 3, 6); R(c, P.c3, 42, 3, 1, 4);
      R(c, INK, 16, 3, 5, 3); R(c, P.s1, 17, 4, 3, 1); R(c, P.y1, 34, 7, 8, 1);
      lampDesk(c, 36, -1, P.u2);
    }],
    pc_bench: [44, 18, (c) => {
      shadow(c, 0, 16, 44);
      R(c, INK, 3, 11, 3, 6); R(c, INK, 38, 11, 3, 6); R(c, P.w2, 4, 11, 1, 5); R(c, P.w2, 39, 11, 1, 5);
      R(c, INK, 0, 0, 44, 8); for (let k = 0; k < 3; k++) { R(c, P.w3, 1, 1 + k * 2, 42, 1); R(c, P.w2, 1, 2 + k * 2, 42, 1); }
      R(c, INK, 0, 8, 44, 5); R(c, P.w4, 1, 9, 42, 1); R(c, P.w3, 1, 10, 42, 1); R(c, P.w2, 1, 11, 42, 1);
      R(c, INK, 20, 0, 4, 13); R(c, P.y1, 21, 1, 2, 11);
    }],
    pc_forms: [18, 32, (c) => {
      shadow(c, 0, 30, 18);
      R(c, INK, 2, 6, 1, 24); R(c, INK, 15, 6, 1, 24); R(c, INK, 1, 28, 16, 2);
      for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) {
        const x = 3 + k * 6, y = 6 + r * 6, col = [P.white, P.y3, P.k1, P.u4, P.t3, P.c4, P.g4, P.white][r * 2 + k];
        R(c, INK, x, y, 6, 6); R(c, col, x + 1, y + 1, 4, 4); R(c, P.s3, x + 1, y + 2, 3, 1); R(c, P.s3, x + 1, y + 4, 2, 1);
        R(c, P.s2, 2, y + 5, 14, 1);
      }
      R(c, INK, 1, 1, 16, 6); R(c, P.u1, 2, 2, 14, 4); text(c, 'FORM', 2, 1, P.white);
    }],
    pc_deeds: [30, 48, (c) => {
      shadow(c, 0, 46, 30);
      box(c, 0, 0, 30, 46, P.s2, P.s3, P.s1);
      for (let r = 0; r < 4; r++) {
        const y = 10 + r * 11;
        R(c, P.s0, 2, y - 8, 26, 8);
        for (let k = 0; k < 4; k++) { const col = [P.r1, P.g1, P.r1, P.u1][(k + r) & 3]; R(c, col, 3 + k * 6, y - 8, 5, 8); R(c, mix(col, P.white, 0.25), 3 + k * 6, y - 8, 5, 1); R(c, P.y1, 4 + k * 6, y - 6, 3, 1); R(c, P.y2, 4 + k * 6, y - 3, 3, 1); }
        R(c, P.s4, 1, y, 28, 1);
      }
    }],
  },
  layout: {
    whiteboard: { x: 170, y: 10, w: 18, h: 22 },
    windows: [[4, 22], [98, 22]],
    wingWindows: [[-80, 22], [256, 22]],
    logo: { x: 210, y: 23 },
    props: [
      ['int_pc_counter', 62, 80],
      ['int_pc_mapcab', 152, 90],
      ['int_pc_ticket', 124, 112],
      ['int_pc_forms', 20, 118],
      ['door_mat', 96, 148, 1],
    ],
    decor: [['plant_pot', 176, 142]], decorB: [['plant_pot', 176, 142]],
    spots: [[29, 63, 'down'], [62, 63, 'down'], [152, 74, 'down'], [138, 120, 'left']],
    extra: [[95, 63], [176, 74]],
    exec: { x: 124, y: 136, facing: 'left' }, teammate: { x: 64, y: 138, facing: 'right' },
    wing: [
      ['int_pc_bench', -44, 92], ['int_pc_bench', -44, 128], ['int_tall_plant', -76, 70], ['plant_pot', -12, 66],
      ['int_pc_deeds', 214, 54], ['int_pc_deeds', 246, 54], ['int_pc_mapcab', 236, 106], ['plant_pot', 268, 142],
    ],
  },
};

// ================================================================ Brightwater Family Clinics (hc-refill-01)
// A bright family clinic: white walls with a rolling-hills mural, pale vinyl with a stepping-stone path to check-in,
// a slatted timber desk, a refill window into the pharmacy, two exam doors with status lights, and a play corner.
const BW_UP = mix(P.white, P.u4, 0.25);
const BW = {
  look: 'healthcare',
  walls: { upper: BW_UP, upper2: mix(BW_UP, P.u4, 0.25), wainTop: 29, wain: mix(P.t3, P.white, 0.45), wainL: mix(P.t3, P.white, 0.7), wainD: P.t3, rail: P.y2, railL: P.y3, base: P.t1 },
  floor(x, y) {
    const lx = x % 20, ly = y % 20;
    let col = mix(P.c4, P.white, 0.5);
    if (lx === 0 || ly === 0) col = mix(P.c4, P.c3, 0.4);
    else if (hash2(x >> 1, y >> 1) % 17 === 0) col = mix(P.c4, P.c3, 0.2);
    return col;
  },
  rugs: [[-80, 96, 60, 42, [P.t1, P.t2, P.y3]]],
  logo: 'plaque',
  whiteboard(c, K, wb) {
    // health-tips TV
    const { x, y, w, h } = wb;
    R(c, SH, x + 1, y + h, w, 1); R(c, INK, x, y, w, h); R(c, P.s0, x + 1, y + 1, w - 2, h - 2);
    R(c, P.t3, x + 2, y + 2, w - 4, h - 4); R(c, P.t1, x + 2, y + 2, w - 4, 4); text(c, 'TIPS', x + 3, y + 2, P.white);
    // a big apple and a water glass
    disc(c, x + 7, y + 11, 3, (dx, dy) => (-dx - dy > 1 ? P.r3 : P.r2)); R(c, P.g2, x + 7, y + 7, 1, 1);
    R(c, INK, x + w - 9, y + 8, 5, 7); R(c, P.u4, x + w - 8, y + 9, 3, 5); R(c, P.u3, x + w - 8, y + 11, 3, 3);
  },
  decor(c) {
    // rolling-hills mural and a sun along the upper wall
    repaint(c, [BW_UP, mix(BW_UP, P.u4, 0.25)], 6, 28, (x, y) => {
      const xx = x - PX;
      const h1 = 22 + Math.round(3 * Math.sin(xx / 17)), h2 = 25 + Math.round(2 * Math.sin(xx / 11 + 2));
      if (y >= h2) return mix(P.g3, P.white, 0.35);
      if (y >= h1) return mix(P.g4, P.white, 0.35);
      return y < 12 ? mix(P.u4, P.white, 0.15) : BW_UP;
    });
    disc(c, 30, 13, 5, (dx, dy, d) => (d > 4.2 ? mix(P.y2, P.white, 0.3) : P.y3));
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; R(c, mix(P.y2, P.white, 0.4), Math.round(30 + Math.cos(a) * 7), Math.round(13 + Math.sin(a) * 7), 1, 1); }
    for (const [x, y] of [[-60, 11], [76, 10], [214, 12]]) { R(c, P.white, x, y, 10, 2); R(c, P.white, x + 2, y - 1, 6, 1); }
    // the pharmacy refill window
    R(c, INK, 124, 8, 52, 32); R(c, P.t1, 125, 9, 50, 30);
    R(c, P.s5, 128, 15, 44, 24);
    for (let r = 0; r < 3; r++) { R(c, P.s3, 128, 21 + r * 6, 44, 1); for (let k = 0; k < 7; k++) { const col = [P.r3, P.u3, P.y2, P.g3, P.k1, P.t2, P.white][(k + r * 3) % 7]; R(c, col, 129 + k * 6, 17 + r * 6, 5, 4); R(c, mix(col, P.white, 0.4), 129 + k * 6, 17 + r * 6, 5, 1); } }
    R(c, P.t0, 125, 9, 50, 6); textC(c, 'REFILLS', 150, 10, P.white);
    // height chart: a giraffe
    R(c, P.y2, 4, 12, 4, 26); for (let k = 0; k < 26; k += 3) R(c, P.y0, 4 + (k % 2), 12 + k, 2, 2);
    R(c, INK, 3, 9, 7, 4); R(c, P.y2, 4, 10, 5, 2); R(c, INK, 8, 10, 1, 1); R(c, P.y0, 4, 8, 1, 1); R(c, P.y0, 7, 8, 1, 1);
    for (let k = 0; k < 26; k += 4) R(c, P.s2, 9, 12 + k, 2, 1);
    // exam doors with status lights in the right wing
    for (const [x, n, on] of [[200, '1', P.g3], [236, '2', P.r3]]) {
      R(c, SH, x + 1, 40, 22, 1);
      R(c, INK, x, 8, 22, 32); R(c, P.t2, x + 1, 9, 20, 31); R(c, P.w3, x + 3, 11, 16, 29); R(c, P.w4, x + 3, 11, 16, 1); R(c, P.w2, x + 18, 12, 1, 28);
      R(c, INK, x + 2, 12, 17, 7); R(c, P.white, x + 3, 13, 15, 5); text(c, 'EXAM', x + 3, 13, P.t0);
      R(c, INK, x + 6, 20, 10, 7); R(c, rgba(P.u4, 0.7), x + 7, 21, 8, 5); R(c, P.white, x + 8, 22, 1, 2);
      R(c, INK, x + 15, 29, 3, 2); R(c, P.s4, x + 15, 29, 2, 1);
      R(c, INK, x + 7, 29, 7, 9); R(c, P.white, x + 8, 30, 5, 7); text(c, n, x + 9, 31, P.t0);
      R(c, rgba(on, 0.25), x + 20, 7, 6, 6); R(c, INK, x + 21, 8, 4, 4); R(c, on, x + 22, 9, 2, 2);
    }
    R(c, INK, 268, 16, 6, 9); R(c, P.s5, 269, 17, 4, 7); R(c, P.t2, 269, 20, 4, 2);
    // a path of coloured stepping stones from the door to check-in
    for (const [x, y, col] of [[100, 132, P.y2], [106, 122, P.t2], [98, 112, P.k1], [90, 104, P.u3], [80, 98, P.g3]]) {
      disc(c, x, y, 3.2, (dx, dy, d) => (d > 2.4 ? mix(col, P.s3, 0.4) : col)); R(c, mix(col, P.white, 0.5), x - 1, y - 1, 1, 1);
    }
    for (const x of [-30]) { sconce(c, x, 15, P.s4, P.y3); }
  },
  props: {
    bw_desk: [60, 32, (c) => {
      shadow(c, 0, 30, 60);
      // timber slat front on a white plinth
      R(c, INK, 0, 15, 60, 15); for (let x = 1; x < 59; x++) R(c, [P.w4, P.w3, P.w3, mix(P.w3, P.w2, 0.4)][x % 4], x, 16, 1, 12);
      R(c, P.white, 1, 28, 58, 1); R(c, P.s4, 1, 16, 58, 1);
      R(c, INK, 20, 18, 20, 8); R(c, P.white, 21, 19, 18, 6); text(c, 'HELLO', 21, 20, P.t1);
      // white top with a teal edge
      R(c, INK, 0, 10, 60, 6); R(c, P.white, 1, 11, 58, 2); R(c, P.s5, 1, 13, 58, 1); R(c, P.t2, 1, 14, 58, 1);
      // monitors (backs), sign-in tablet, flowers, lollipops, sanitizer
      for (const x of [14, 34]) { R(c, INK, x, 0, 13, 10); R(c, P.s4, x + 1, 1, 11, 8); R(c, P.s5, x + 1, 1, 11, 1); R(c, INK, x + 5, 10, 3, 1); }
      R(c, INK, 4, 4, 5, 7); R(c, rgba(P.u4, 0.7), 5, 6, 3, 4); for (const [fx, col] of [[4, P.k0], [6, P.y2], [8, P.r3]]) R(c, col, fx, 2 + (fx & 2), 2, 2); R(c, P.g2, 6, 4, 1, 2);
      R(c, INK, 48, 6, 7, 5); R(c, P.y1, 49, 7, 5, 3); for (const [lx, col] of [[49, P.r3], [51, P.g3], [53, P.u3]]) { R(c, P.white, lx, 3, 1, 4); R(c, col, lx - 1, 2, 3, 2); }
      R(c, INK, 28, 8, 6, 4); R(c, P.s0, 29, 9, 4, 2); R(c, P.t3, 29, 9, 2, 1);
    }],
    bw_kiosk: [14, 30, (c) => {
      shadow(c, 0, 28, 14);
      R(c, INK, 2, 25, 10, 3); R(c, P.s4, 3, 26, 8, 1); R(c, INK, 6, 12, 2, 14); R(c, P.t2, 6, 13, 1, 12);
      R(c, INK, 0, 1, 14, 12); R(c, P.white, 1, 2, 12, 10); R(c, P.t2, 2, 3, 10, 2); R(c, P.t3, 2, 6, 4, 2); R(c, P.y2, 7, 6, 4, 2); R(c, P.s4, 2, 9, 9, 1);
    }],
    bw_pharm: [52, 22, (c) => {
      shadow(c, 0, 20, 52);
      box(c, 0, 7, 52, 13, P.t2, P.t3, P.t1); R(c, P.white, 4, 10, 44, 7); R(c, P.t3, 4, 10, 44, 1);
      R(c, P.t1, 25, 10, 1, 7);
      R(c, INK, 0, 3, 52, 5); R(c, P.white, 1, 4, 50, 2); R(c, P.s4, 1, 6, 50, 1);
      // filled prescription bags waiting, a pen, the counseling bell
      for (let k = 0; k < 4; k++) { const x = 4 + k * 6; R(c, INK, x, -1 + (k & 1), 6, 6); R(c, P.white, x + 1, (k & 1), 4, 4); R(c, P.r2, x + 2, 1 + (k & 1), 2, 1); R(c, P.s4, x + 1, 3 + (k & 1), 4, 1); }
      R(c, INK, 40, 2, 4, 3); R(c, P.y2, 41, 3, 2, 1); R(c, P.u2, 32, 4, 5, 1);
    }],
    bw_toys: [38, 24, (c) => {
      shadow(c, 0, 22, 38);
      // activity table: an abacus, blocks and a toy truck
      R(c, INK, 3, 15, 2, 7); R(c, INK, 33, 15, 2, 7);
      R(c, INK, 0, 9, 38, 7); R(c, P.u3, 1, 10, 36, 4); R(c, P.u4, 1, 10, 36, 1); R(c, P.u2, 1, 14, 36, 1);
      R(c, INK, 3, 0, 1, 11); R(c, INK, 16, 0, 1, 11); for (let r = 0; r < 3; r++) { R(c, P.s2, 4, 2 + r * 3, 12, 1); for (let k = 0; k < 4; k++) R(c, [P.r2, P.y2, P.g3, P.k0][(k + r) & 3], 5 + k * 2 + r, 1 + r * 3, 2, 2); }
      for (const [x, y, col] of [[20, 6, P.r2], [25, 6, P.g3], [22, 2, P.y2], [30, 6, P.u2]]) { R(c, INK, x, y, 5, 5); R(c, col, x + 1, y + 1, 3, 3); R(c, mix(col, P.white, 0.4), x + 1, y + 1, 3, 1); }
      R(c, INK, 7, 16, 12, 5); R(c, P.r2, 8, 17, 6, 3); R(c, P.u4, 14, 17, 3, 2); R(c, INK, 9, 20, 2, 2); R(c, INK, 15, 20, 2, 2);
    }],
    bw_chairs: [44, 20, (c) => {
      shadow(c, 0, 18, 44);
      R(c, INK, 1, 13, 42, 3); R(c, P.w3, 2, 14, 40, 1);
      for (const px of [2, 40]) R(c, INK, px, 15, 2, 4);
      for (let i = 0; i < 3; i++) {
        const x = 1 + i * 14, col = [P.t2, P.y2, P.t2][i], d = mix(col, INK, 0.25), l = mix(col, P.white, 0.35);
        R(c, INK, x, 0, 14, 10); R(c, col, x + 1, 1, 12, 8); R(c, l, x + 1, 1, 12, 1); R(c, d, x + 1, 8, 12, 1);
        R(c, INK, x, 8, 14, 6); R(c, l, x + 1, 9, 12, 2); R(c, col, x + 1, 11, 12, 2);
        R(c, P.w3, x, 7, 1, 6);
      }
    }],
    bw_scale: [12, 34, (c) => {
      shadow(c, 0, 32, 12);
      R(c, INK, 0, 27, 12, 5); R(c, P.s4, 1, 28, 10, 2); R(c, P.s5, 1, 28, 10, 1);
      R(c, INK, 8, 4, 2, 24); R(c, P.s4, 8, 5, 1, 22);
      R(c, INK, 0, 6, 11, 4); R(c, P.s5, 1, 7, 9, 2); for (let k = 1; k < 10; k += 2) R(c, INK, k, 7, 1, 1); R(c, P.r2, 4, 6, 2, 1);
      R(c, INK, 6, 0, 6, 5); R(c, P.s4, 7, 1, 4, 3);
    }],
  },
  layout: {
    whiteboard: { x: 92, y: 12, w: 26, h: 18 },
    windows: [[46, 22]],
    wingWindows: [[-80, 22], [-46, 22]],
    logo: { x: 72, y: 12 },
    props: [
      ['int_bw_desk', 56, 86],
      ['int_bw_pharm', 150, 76],
      ['int_bw_kiosk', 18, 108],
      ['int_bw_chairs', 158, 128],
      ['door_mat', 96, 148, 1],
    ],
    decor: [['int_tall_plant', 22, 66], ['int_sanitizer_stand', 120, 70]], decorB: [['int_tall_plant', 22, 66], ['int_sanitizer_stand', 120, 70]],
    spots: [[44, 69, 'down'], [70, 69, 'down'], [150, 58, 'down'], [126, 116, 'left']],
    extra: [[96, 64], [176, 60]],
    exec: { x: 124, y: 136, facing: 'left' }, teammate: { x: 66, y: 138, facing: 'right' },
    wing: [
      ['int_bw_toys', -50, 124], ['int_bw_chairs', -44, 80], ['int_bw_kiosk', -14, 104], ['int_tall_plant', -76, 70],
      ['int_bw_scale', 268, 66], ['int_bw_chairs', 236, 112], ['int_sanitizer_stand', 210, 140], ['plant_pot', 268, 142],
    ],
  },
};

// ================================================================ Summit Health Plan (hc-priorauth-01)
// A health plan's member-services floor: a mountain-range band on pale blue walls, patterned carpet tiles, call pods
// with headsets, the big prior-auth queue board, a service-level ticker, and a quiet room behind frosted glass.
const SH_UP = mix(P.u4, P.white, 0.45);
const SHP = {
  look: 'insurance',
  walls: { upper: SH_UP, upper2: SH_UP, wainTop: 29, wain: P.u1, wainL: P.u2, wainD: P.u0, rail: P.s5, railL: P.white, base: P.u0 },
  floor(x, y) {
    // carpet tiles laid quarter-turned, a teal accent tile now and then
    const tx = x >> 4, ty = y >> 4, lx = x & 15, ly = y & 15, alt = (tx + ty) & 1, accent = hash2(tx, ty) % 19 === 0;
    let col = accent ? mix(P.t1, P.s2, 0.7) : mix(P.s2, P.u1, alt ? 0.22 : 0.14);
    if (alt ? ly % 3 === 0 : lx % 3 === 0) col = mix(col, P.s1, 0.25);
    if (lx === 15 || ly === 15) col = mix(col, P.s1, 0.35);
    return col;
  },
  rugs: [[-80, 96, 64, 40, [P.t0, P.t1, P.c3]]],
  logo: 'plaque',
  whiteboard(c, K, wb) {
    // the prior-auth queue board: NEW / REVIEW / DONE columns of cards
    const { x, y, w, h } = wb;
    R(c, SH, x + 1, y + h, w, 1); R(c, INK, x, y, w, h); R(c, P.s0, x + 1, y + 1, w - 2, h - 2); R(c, P.u0, x + 2, y + 2, w - 4, h - 4);
    const cols = [['NEW', P.y2, 5], ['REV', P.u3, 4], ['OK', P.g3, 6]], cw = Math.floor((w - 4) / 3);
    cols.forEach(([t, col, n], i) => {
      const cx = x + 2 + i * cw;
      R(c, mix(P.u0, col, 0.35), cx, y + 2, cw - 1, 6); textC(c, t, cx + cw / 2, y + 2, P.white);
      for (let k = 0; k < n; k++) { R(c, col, cx + 2, y + 10 + k * 3, cw - 5, 2); R(c, mix(col, P.white, 0.5), cx + 2, y + 10 + k * 3, 2, 2); }
      if (i) R(c, mix(P.u0, P.white, 0.2), cx - 1, y + 2, 1, h - 4);
    });
  },
  decor(c) {
    // a mountain range band along the upper wall
    repaint(c, [SH_UP], 6, 28, (x, y) => {
      const xx = x - PX;
      const p1 = 15 + Math.abs(((xx + 600) % 48) - 24) / 2.2, p2 = 19 + Math.abs(((xx + 620) % 30) - 15) / 1.8;
      if (y >= p2) return mix(P.u2, P.white, 0.45);
      if (y >= p1) return y < p1 + 2 ? P.white : mix(P.u3, P.white, 0.4);
      return SH_UP;
    });
    // service-level ticker
    R(c, INK, 124, 9, 64, 9); R(c, P.s0, 125, 10, 62, 7); text(c, 'WAIT 2:14', 127, 11, P.g4); R(c, P.y2, 166, 11, 1, 5); text(c, 'SL 91', 169, 11, P.y2);
    // headset rack on the right wing wall, team photo, a quiet-room door with frosted glass in the left wing
    R(c, INK, 206, 16, 30, 3); R(c, P.s3, 207, 16, 28, 1);
    for (let k = 0; k < 5; k++) { R(c, INK, 209 + k * 6, 19, 1, 3); headset(c, 207 + k * 6, 23); }
    art(c, 244, 12, 24, 16, P.s0, P.s1, (x, y, w, h) => { R(c, P.u4, x, y, w, h); for (let k = 0; k < 5; k++) { disc(c, x + 3 + k * 4.5, y + 6, 1.6, () => [P.w3, P.c2, P.w2, P.c3, P.w1][k]); R(c, [P.u2, P.t2, P.r2, P.y1, P.g2][k], x + 2 + k * 4.5, y + 8, 3, 4); } R(c, P.g3, x, y + h - 2, w, 2); });
    R(c, INK, -60, 9, 40, 31); R(c, P.s4, -59, 10, 38, 30); R(c, mix(P.u4, P.white, 0.5), -57, 12, 34, 26);
    for (let y = 14; y < 38; y += 2) R(c, mix(P.u4, P.white, 0.75), -57, y, 34, 1);
    R(c, P.s2, -25, 24, 2, 4); R(c, INK, -51, 18, 22, 7); R(c, P.t1, -50, 19, 20, 5); text(c, 'QUIET', -49, 19, P.white);
    for (const x of [-72, 196]) { sconce(c, x, 15, P.s4, P.y3); pool(c, x + 1, 46, 12, 3, P.y3, 0.08); }
  },
  props: {
    sh_pod: [66, 42, (c) => {
      shadow(c, 0, 40, 66);
      // far desks: monitors' backs above the low divider
      R(c, INK, 0, 6, 66, 5); R(c, P.white, 1, 7, 64, 2); R(c, P.s4, 1, 9, 64, 1);
      for (const x of [8, 40]) { R(c, INK, x, 0, 16, 8); R(c, P.s1, x + 1, 1, 14, 6); R(c, P.s2, x + 1, 1, 14, 1); }
      // fabric divider with a teal top rail and pinned notes
      R(c, INK, 0, 10, 66, 12); R(c, P.t1, 1, 11, 64, 1); R(c, mix(P.s2, P.u1, 0.3), 1, 12, 64, 9);
      for (let x = 2; x < 64; x += 3) R(c, mix(P.s2, P.u1, 0.45), x, 13 + (x % 2) * 3, 1, 1);
      for (const [x, col] of [[5, P.y3], [24, P.k1], [45, P.y3], [58, P.u4]]) { R(c, col, x, 13, 4, 4); R(c, mix(col, P.s2, 0.5), x + 1, 15, 2, 1); }
      // near desks: screens facing us with the auth queue and a member's chart, headsets, a cold-water bottle
      R(c, INK, 0, 26, 66, 5); R(c, P.white, 1, 27, 64, 2); R(c, P.s4, 1, 29, 64, 1);
      for (const [x, k] of [[6, 'queue'], [38, 'rows']]) { monitor(c, x, 15, 18, 12, k, P.t2, P.u0); headset(c, x + 21, 23); keyboard(c, x + 3, 27, 12); }
      R(c, INK, 29, 22, 3, 6); R(c, P.u3, 30, 23, 1, 4); mug(c, 60, 24, P.t2);
      for (const lx of [2, 62]) { R(c, INK, lx, 31, 2, 6); R(c, P.s3, lx, 31, 1, 5); }
      for (const x of [10, 42]) chairBack(c, x, 28, P.u1, P.u2);
    }],
    sh_huddle: [30, 24, (c) => {
      shadow(c, 0, 22, 30);
      // a round huddle table for case reviews: a laptop, a member's file, a headset and a water bottle
      R(c, INK, 14, 12, 3, 9); R(c, P.s3, 15, 13, 1, 7); R(c, INK, 9, 20, 13, 2); R(c, P.s2, 10, 20, 11, 1);
      disc(c, 15.5, 8, 9, (dx, dy, d) => (Math.abs(dy) > 4.5 ? null : d > 8.2 ? INK : dy < -2.5 ? P.white : dy > 2.5 ? P.s4 : P.s5));
      R(c, INK, 6, 2, 10, 6); R(c, P.s1, 7, 3, 8, 4); R(c, P.t2, 8, 4, 6, 1); R(c, INK, 5, 7, 12, 2); R(c, P.s3, 6, 7, 10, 1);
      R(c, INK, 18, 5, 7, 4); R(c, P.y3, 19, 6, 5, 2); R(c, P.r2, 19, 6, 2, 1); headset(c, 22, 2);
      R(c, INK, 4, 9, 2, 1);
    }],
    sh_sofa: [42, 22, (c) => {
      shadow(c, 0, 20, 42);
      R(c, INK, 0, 2, 42, 12); R(c, P.t1, 1, 3, 40, 10); R(c, P.t2, 1, 3, 40, 1);
      R(c, INK, 0, 8, 5, 12); R(c, INK, 37, 8, 5, 12); R(c, P.t2, 1, 9, 3, 10); R(c, P.t1, 38, 9, 3, 10);
      R(c, INK, 4, 11, 34, 7); R(c, P.t2, 5, 12, 32, 2); R(c, P.t1, 5, 14, 32, 3); R(c, P.t0, 20, 12, 1, 5);
      R(c, INK, 7, 5, 8, 7); R(c, P.c4, 8, 6, 6, 5); R(c, INK, 28, 5, 8, 7); R(c, P.y2, 29, 6, 6, 5);
      R(c, INK, 3, 19, 2, 2); R(c, INK, 37, 19, 2, 2);
    }],
    sh_lamp: [10, 36, (c) => {
      shadow(c, 0, 34, 10);
      R(c, INK, 2, 31, 6, 3); R(c, P.s2, 3, 32, 4, 1); R(c, INK, 4, 8, 2, 24); R(c, P.s3, 4, 9, 1, 22);
      R(c, INK, 0, 0, 10, 9); R(c, P.c4, 1, 1, 8, 7); R(c, P.white, 1, 1, 8, 1); R(c, P.c3, 7, 2, 1, 6); R(c, rgba(P.y3, 0.5), 2, 9, 6, 2);
    }],
  },
  layout: {
    whiteboard: { x: 62, y: 8, w: 56, h: 30 },
    windows: [[6, 22], [30, 22]],
    wingWindows: [[-82, 22]],
    logo: { x: 136, y: 21 },
    props: [
      ['int_sh_pod', 48, 88], ['int_sh_pod', 148, 88],
      ['int_sh_huddle', 164, 126],
      ['door_mat', 96, 148, 1],
    ],
    decor: [['int_tall_plant', 20, 134], ['plant_pot', 176, 142]], decorB: [['int_tall_plant', 20, 134], ['plant_pot', 176, 142]],
    spots: [[30, 62, 'down'], [64, 62, 'down'], [132, 62, 'down'], [166, 62, 'down']],
    extra: [[96, 62], [96, 76]],
    exec: { x: 124, y: 134, facing: 'left' }, teammate: { x: 68, y: 138, facing: 'right' },
    wing: [
      ['int_sh_sofa', -48, 82], ['int_sh_lamp', -14, 80], ['int_tall_plant', -76, 70], ['plant_pot', -76, 142], ['int_sh_sofa', -48, 128],
      ['int_sh_pod', 236, 88], ['water_cooler', 210, 134], ['int_copier', 256, 134],
    ],
  },
};

// ================================================================ Halvorsen Health Research (hc-trials-01)
// A clinical research lab: white tile over stainless, speckled epoxy floor, black-topped lab benches crowded with
// glassware, a fume hood, a -80 freezer, a locked sample fridge, the trial-status board and a DNA helix mural.
const HH_UP = P.white;
const HH = {
  look: 'healthcare',
  walls: { upper: HH_UP, upper2: HH_UP, wainTop: 28, wain: P.s4, wainL: P.s5, wainD: P.s3, rail: P.t2, railL: P.t3, base: P.s1 },
  floor(x, y) {
    let col = mix(P.s5, P.s4, 0.35);
    const n = hash2(x, y) % 37;
    if (n === 0) col = mix(P.s4, P.s3, 0.6); else if (n === 1) col = mix(P.t3, P.s4, 0.6); else if (n === 2) col = P.white;
    if (x % 64 === 0 || y % 64 === 0) col = mix(P.s4, P.s3, 0.5);
    return col;
  },
  rugs: [],
  logo: 'plaque',
  whiteboard(c, K, wb) {
    // trial status: phase columns with enrolment cards
    const { x, y, w, h } = wb;
    R(c, SH, x + 1, y + h, w, 1); box(c, x, y, w, h, P.white, null, null); frame(c, x + 1, y + 1, w - 2, h - 2, P.s3);
    const ph = ['I', 'II', 'III'], cw = Math.floor((w - 4) / 3);
    ph.forEach((t, i) => {
      const cx = x + 2 + i * cw;
      textC(c, t, cx + cw / 2, y + 3, P.t0); R(c, P.s3, cx, y + 9, cw - 1, 1); if (i) R(c, P.s4, cx - 1, y + 3, 1, h - 6);
      for (let k = 0; k < 4 - i; k++) { const col = [P.y3, P.k1, P.t3, P.u4][(k + i) & 3]; R(c, col, cx + 2, y + 11 + k * 4, cw - 5, 3); R(c, mix(col, P.s2, 0.5), cx + 3, y + 12 + k * 4, cw - 8, 1); }
    });
    R(c, INK, x + 4, y + h, w - 8, 2); R(c, P.s3, x + 5, y + h, w - 10, 1); R(c, P.t1, x + 7, y + h - 1, 3, 1);
  },
  decor(c) {
    // white wall tile
    repaint(c, [HH_UP], 6, 27, (x, y) => ((x % 6 === 0 || (y - 6) % 6 === 0) ? P.s5 : P.white));
    // DNA helix mural in the left wing
    for (let k = 0; k < 60; k++) {
      const x = -80 + k, a = k / 4.5, y1 = 18 + Math.round(6 * Math.sin(a)), y2 = 18 - Math.round(6 * Math.sin(a));
      if (k % 4 === 0) { const t = Math.min(y1, y2), b = Math.max(y1, y2); R(c, [P.k1, P.y2, P.t3, P.u4][(k >> 2) & 3], x, t + 1, 1, b - t - 1); }
      R(c, Math.cos(a) > 0 ? P.t1 : P.t2, x, y1, 1, 2); R(c, Math.cos(a) > 0 ? P.u2 : P.u3, x, y2, 1, 2);
    }
    text(c, 'HALVORSEN', -76, 29, P.t1);
    // biohazard and eyewash signs by the hood, a safety-shower sign
    const tri = (x, y) => { for (let k = 0; k < 8; k++) { R(c, INK, x + 7 - k, y + k, 2 * k + 1, 1); if (k > 0 && k < 7) R(c, P.y2, x + 8 - k, y + k, 2 * k - 1, 1); } R(c, INK, x + 6, y + 3, 3, 3); R(c, P.y2, x + 7, y + 4, 1, 1); R(c, INK, x + 5, y + 5, 1, 1); R(c, INK, x + 9, y + 5, 1, 1); };
    tri(117, 12);
    R(c, INK, 202, 10, 16, 14); R(c, P.g2, 203, 11, 14, 12); R(c, P.white, 206, 13, 8, 3); R(c, P.white, 209, 16, 2, 5); R(c, P.white, 207, 18, 6, 1);
    // sample log clipboard and a lab coat on a hook
    R(c, INK, 234, 12, 10, 14); R(c, P.w3, 235, 13, 8, 12); R(c, P.white, 236, 15, 6, 9); for (let k = 0; k < 4; k++) R(c, P.s3, 237, 17 + k * 2, 4, 1); R(c, P.s2, 237, 12, 4, 2);
    R(c, INK, 250, 12, 1, 2); R(c, INK, 246, 14, 9, 22); R(c, P.white, 247, 15, 7, 20); R(c, P.s5, 250, 15, 1, 20); R(c, P.s4, 247, 25, 2, 3); R(c, P.u2, 252, 18, 1, 2);
    // the hazard line on the floor in front of the hood and freezer
    R(c, INK, 124, 64, 70, 1); tape(c, 124, 65, 70, 2, P.y2, INK);
  },
  props: {
    hh_bench: [72, 40, (c) => {
      shadow(c, 0, 38, 72);
      // white cabinets with drawers under a black epoxy top
      box(c, 0, 24, 72, 14, P.white, null, P.s4); R(c, P.s5, 1, 25, 70, 1);
      for (let k = 0; k < 6; k++) { const x = 2 + k * 12; R(c, P.s4, x + 10, 25, 1, 12); R(c, P.s3, x + 3, 27, 5, 1); R(c, P.s3, x + 3, 32, 5, 1); R(c, P.s5, x, 30, 10, 1); }
      R(c, INK, 0, 20, 72, 5); R(c, P.s0, 1, 21, 70, 2); R(c, P.s1, 1, 21, 70, 1); R(c, INK, 1, 23, 70, 1);
      // reagent shelf on uprights
      R(c, INK, 3, 0, 2, 21); R(c, INK, 67, 0, 2, 21); R(c, P.s4, 3, 1, 1, 19); R(c, P.s4, 67, 1, 1, 19);
      R(c, INK, 3, 8, 66, 2); R(c, P.s4, 4, 8, 64, 1);
      for (let k = 0; k < 10; k++) { const x = 7 + k * 6, col = [P.y0, P.white, P.u3, P.y0, P.t3, P.white, P.r3, P.y0, P.g3, P.u4][k], hh = 4 + (k % 3); R(c, INK, x, 8 - hh, 4, hh); R(c, rgba(col, 0.8), x + 1, 8 - hh + 1, 2, hh - 1); R(c, [P.r2, P.u1, P.g1][k % 3], x + 1, 8 - hh, 2, 1); }
      // microscope, test-tube rack, beakers, pipette stand, a small centrifuge
      R(c, INK, 8, 12, 8, 9); R(c, P.s5, 9, 18, 6, 2); R(c, INK, 11, 10, 3, 3); R(c, P.s4, 12, 11, 1, 1); R(c, P.s1, 9, 13, 2, 5); R(c, P.s4, 12, 14, 2, 3);
      R(c, INK, 22, 15, 14, 6); R(c, P.s4, 23, 16, 12, 1); for (let k = 0; k < 6; k++) { R(c, INK, 23 + k * 2, 12, 2, 6); R(c, [P.r3, P.y2, P.t3, P.k1, P.u3, P.g4][k], 23 + k * 2, 14, 1, 3); }
      for (const [x, hh, col] of [[40, 6, P.t3], [46, 4, P.k1]]) { R(c, INK, x, 21 - hh - 1, 5, hh + 1); R(c, rgba(P.u4, 0.6), x + 1, 21 - hh, 3, hh - 1); R(c, col, x + 1, 21 - (hh >> 1), 3, (hh >> 1) - 1); }
      R(c, INK, 54, 11, 2, 10); for (let k = 0; k < 3; k++) { R(c, INK, 52 + k * 2, 12 + k, 1, 7); R(c, [P.u2, P.y1, P.r2][k], 52 + k * 2, 12 + k, 1, 2); }
      R(c, INK, 59, 14, 9, 7); R(c, P.s4, 60, 15, 7, 2); R(c, P.s5, 60, 15, 7, 1); R(c, P.s3, 60, 17, 7, 3); R(c, P.g4, 65, 18, 1, 1);
    }],
    hh_hood: [42, 52, (c) => {
      shadow(c, 0, 50, 42);
      box(c, 0, 0, 42, 50, P.s4, P.s5, P.s3);
      R(c, INK, 2, 2, 38, 6); R(c, P.s3, 3, 3, 36, 4); R(c, P.s5, 3, 3, 36, 1); R(c, P.y3, 5, 4, 20, 1);
      R(c, INK, 30, 3, 8, 4); R(c, P.s0, 31, 4, 6, 2); R(c, P.g4, 32, 4, 3, 1);
      // the work chamber behind a half-open sash
      R(c, INK, 3, 8, 36, 24); R(c, P.s5, 4, 9, 34, 22); R(c, mix(P.y3, P.white, 0.5), 4, 9, 34, 2);
      for (const [x, hh, col] of [[8, 6, P.y0], [14, 8, P.u3], [22, 5, P.g3], [30, 7, P.white]]) { R(c, INK, x, 31 - hh, 5, hh); R(c, rgba(col, 0.75), x + 1, 31 - hh + 1, 3, hh - 1); }
      R(c, rgba(P.u4, 0.35), 4, 9, 34, 12); R(c, INK, 3, 20, 36, 2); R(c, P.s4, 4, 20, 34, 1); R(c, 'rgba(255,255,255,0.6)', 6, 11, 1, 6); R(c, 'rgba(255,255,255,0.6)', 7, 11, 1, 3);
      R(c, INK, 2, 32, 38, 3); R(c, P.s1, 3, 33, 36, 1);
      // base cabinet
      R(c, P.s3, 2, 35, 38, 13); R(c, P.s2, 20, 36, 1, 11); R(c, P.s4, 8, 40, 6, 1); R(c, P.s4, 28, 40, 6, 1);
      R(c, P.y2, 4, 46, 3, 2); R(c, P.y2, 35, 46, 3, 2);
    }],
    hh_freezer: [24, 48, (c) => {
      shadow(c, 0, 46, 24);
      box(c, 0, 0, 24, 46, P.white, null, P.s4); R(c, P.s5, 1, 1, 22, 1);
      R(c, INK, 4, 4, 16, 7); R(c, P.s0, 5, 5, 14, 5); text(c, '-80', 6, 5, P.r3);
      R(c, P.g4, 19, 3, 2, 2); R(c, P.s4, 2, 13, 20, 1); R(c, INK, 19, 18, 2, 12); R(c, P.s3, 19, 19, 1, 10);
      R(c, P.s4, 2, 34, 20, 1); R(c, P.s3, 3, 40, 18, 4); for (let k = 4; k < 20; k += 2) R(c, P.s2, k, 41, 1, 2);
      R(c, INK, 4, 16, 9, 11); R(c, P.c4, 5, 17, 7, 9); R(c, P.s3, 6, 19, 5, 1); R(c, P.s3, 6, 21, 4, 1); R(c, P.s3, 6, 23, 5, 1); R(c, P.s2, 7, 15, 3, 2);
    }],
    hh_fridge: [26, 44, (c) => {
      shadow(c, 0, 42, 26);
      box(c, 0, 0, 26, 42, P.s3, P.s4, P.s2);
      R(c, INK, 3, 5, 20, 34); R(c, rgba(P.u4, 0.55), 4, 6, 18, 32);
      for (let r = 0; r < 4; r++) { R(c, P.s3, 4, 13 + r * 8, 18, 1); for (let k = 0; k < 6; k++) R(c, [P.r3, P.y2, P.u3, P.k1][(k + r) & 3], 5 + k * 3, 9 + r * 8, 2, 4); }
      R(c, 'rgba(255,255,255,0.55)', 6, 7, 1, 10); R(c, INK, 21, 18, 2, 8); R(c, P.s5, 21, 19, 1, 6);
      R(c, INK, 20, 26, 5, 5); R(c, P.y1, 21, 28, 3, 2); R(c, INK, 21, 26, 3, 2);
      R(c, INK, 3, 1, 20, 4); R(c, P.t1, 4, 2, 18, 2); R(c, P.white, 6, 2, 4, 1); R(c, P.white, 12, 2, 7, 1);
    }],
    hh_cart: [26, 26, (c) => {
      shadow(c, 0, 24, 26);
      for (const lx of [1, 23]) { R(c, INK, lx, 8, 2, 14); R(c, P.s4, lx, 9, 1, 12); }
      R(c, INK, 0, 7, 26, 3); R(c, P.s4, 1, 8, 24, 1); R(c, INK, 0, 17, 26, 2); R(c, P.s4, 1, 17, 24, 1);
      disc(c, 4, 23, 2, (dx, dy, d) => (d > 1.2 ? INK : P.s2)); disc(c, 22, 23, 2, (dx, dy, d) => (d > 1.2 ? INK : P.s2));
      box(c, 4, 0, 18, 8, P.y1, P.y2, P.y0); R(c, P.white, 7, 2, 12, 3); R(c, P.r2, 8, 3, 2, 1); R(c, P.s2, 11, 3, 6, 1); R(c, INK, 10, -1, 6, 2);
      R(c, INK, 6, 12, 6, 5); R(c, P.white, 7, 13, 4, 3); R(c, INK, 14, 13, 8, 4); R(c, P.u3, 15, 14, 6, 2);
    }],
    hh_desk: [46, 30, (c) => {
      shadow(c, 0, 28, 46);
      deskTop(c, 0, 12, 46, 3, P.white, P.white, P.s4, P.s3, 8);
      monitor(c, 4, 0, 18, 12, 'line', P.t2, P.u0); monitor(c, 23, 0, 18, 12, 'bars', P.k1, P.u0);
      R(c, INK, 40, 6, 5, 7); R(c, P.c4, 41, 7, 3, 5); keyboard(c, 14, 13, 14); mug(c, 1, 9, P.t2);
    }],
  },
  layout: {
    whiteboard: { x: 76, y: 9, w: 40, h: 26 },
    windows: [[4, 22], [40, 22]],
    wingWindows: [[260, 22]],
    logo: { x: 56, y: 22 },
    props: [
      ['int_hh_bench', 44, 86],
      ['int_hh_hood', 146, 60], ['int_hh_freezer', 180, 58],
      ['int_hh_desk', 156, 120],
      ['int_hh_cart', 22, 124],
      ['door_mat', 96, 148, 1],
    ],
    decor: [['int_sanitizer_stand', 122, 72]], decorB: [['int_sanitizer_stand', 122, 72]],
    spots: [[28, 64, 'down'], [60, 64, 'down'], [146, 74, 'down'], [156, 104, 'down']],
    extra: [[96, 64], [100, 76]],
    exec: { x: 124, y: 136, facing: 'left' }, teammate: { x: 68, y: 138, facing: 'right' },
    wing: [
      ['int_hh_bench', -44, 86], ['int_hh_cart', -64, 132], ['int_tall_plant', -20, 140],
      ['int_hh_fridge', 214, 58], ['int_hh_bench', 238, 112], ['int_sanitizer_stand', 266, 70],
    ],
  },
};

// ================================================================ Ridgeview Health System, revenue office (hc-revcycle-01)
// The billing floor over the hospital: warm grey walls on a deep red dado (the hospital's red band), patterned carpet,
// red-partitioned billing cubes, a wall of claim-queue screens, EOB lateral files, and a glass wall onto the ward corridor.
const RV_UP = mix(P.c4, P.s5, 0.5);
const RV = {
  look: 'insurance',
  walls: { upper: RV_UP, upper2: RV_UP, wainTop: 29, wain: P.r1, wainL: P.r2, wainD: P.r0, rail: P.s5, railL: P.white, base: P.s0 },
  floor(x, y) {
    // broadloom with a small diamond motif
    const lx = x % 12, ly = y % 12, d = Math.abs(lx - 6) + Math.abs(ly - 6);
    let col = mix(P.s2, P.u1, 0.12);
    if (d === 5) col = mix(P.s2, P.u1, 0.3); else if (d === 0) col = mix(P.s2, P.r1, 0.5);
    if (hash2(x, y) % 13 === 0) col = mix(col, P.s3, 0.3);
    return col;
  },
  rugs: [],
  logo: 'plaque',
  whiteboard(c, K, wb) {
    // days in A/R, the big number
    const { x, y, w, h } = wb;
    R(c, SH, x + 1, y + h, w, 1); R(c, INK, x, y, w, h); R(c, P.s0, x + 1, y + 1, w - 2, h - 2); R(c, P.u0, x + 2, y + 2, w - 4, h - 4);
    textC(c, 'A/R', x + w / 2, y + 3, P.s4); drawText(c, '41', x + 5, y + 10, P.y2, 2); R(c, P.g3, x + w - 8, y + 12, 3, 1); R(c, P.g3, x + w - 7, y + 11, 1, 3);
  },
  decor(c) {
    // the red hospital band at the top of the walls
    R(c, P.r2, -84, 7, 360, 2); R(c, P.r3, -84, 7, 360, 1); R(c, P.white, -84, 9, 360, 1);
    // a wall of claim queues: denials by payer, aging buckets, payer mix, the work queue
    const kinds = [['bars', P.r3], ['queue', P.y2], ['pie', P.u3], ['line', P.g3], ['rows', P.t3], ['bars', P.y2]];
    kinds.forEach(([k, acc], i) => wallScreen(c, 118 + (i % 3) * 24, 11 + Math.floor(i / 3) * 14, 23, 13, k, acc, P.u0));
    // glass wall onto the ward corridor in the left wing: pale green wall, handrail, a gurney and an IV pole
    R(c, INK, -82, 9, 64, 31); R(c, mix(P.g4, P.white, 0.6), -81, 10, 62, 30);
    R(c, mix(P.g4, P.white, 0.3), -81, 30, 62, 10); R(c, P.s3, -81, 26, 62, 1); R(c, P.s5, -81, 25, 62, 1);
    for (const dx of [-74, -44]) { R(c, P.white, dx, 12, 14, 3); R(c, P.y3, dx + 2, 13, 10, 1); }
    R(c, P.s4, -70, 30, 24, 3); R(c, P.white, -70, 29, 24, 2); R(c, P.u4, -50, 28, 4, 2); R(c, INK, -68, 33, 1, 5); R(c, INK, -48, 33, 1, 5); R(c, P.s2, -70, 37, 24, 1);
    R(c, INK, -34, 14, 1, 24); R(c, P.s3, -36, 14, 5, 1); R(c, P.u4, -37, 15, 3, 5); R(c, P.s1, -37, 37, 7, 1);
    R(c, P.r2, -26, 16, 4, 4); R(c, P.white, -25, 17, 2, 2); R(c, P.r2, -25, 18, 2, 1);
    R(c, rgba(P.u4, 0.25), -81, 10, 62, 30); R(c, 'rgba(255,255,255,0.5)', -78, 12, 1, 8); R(c, 'rgba(255,255,255,0.5)', -77, 12, 1, 4); R(c, P.s3, -50, 10, 1, 30);
    // hospital wayfinding sign
    R(c, INK, 20, 10, 56, 9); R(c, P.u1, 21, 11, 54, 7); text(c, 'BILLING', 24, 12, P.white); R(c, P.white, 56, 14, 6, 1); R(c, P.white, 60, 13, 1, 3); R(c, P.white, 61, 14, 1, 1);
    R(c, INK, 20, 20, 56, 9); R(c, P.r2, 21, 21, 54, 7); text(c, 'ER', 24, 22, P.white); R(c, P.white, 36, 24, 6, 1); R(c, P.white, 36, 23, 1, 3); R(c, P.white, 35, 24, 1, 1);
    // a red cross plate and the shift rota in the right wing
    R(c, INK, 202, 12, 12, 12); R(c, P.white, 203, 13, 10, 10); R(c, P.r2, 207, 14, 2, 8); R(c, P.r2, 204, 17, 8, 2);
    corkboard(c, 220, 11, 30, 22, 31, P.s1);
  },
  props: {
    rv_cube: [56, 42, (c) => {
      shadow(c, 0, 40, 56);
      // red fabric partition with a shelf of coding manuals and EOB binders
      R(c, INK, 0, 0, 56, 16); R(c, P.r1, 1, 1, 54, 14); R(c, P.r2, 1, 1, 54, 1); R(c, P.s4, 1, 1, 54, 1);
      for (let x = 2; x < 54; x += 3) R(c, mix(P.r1, P.r0, 0.5), x, 4 + (x % 2) * 5, 1, 1);
      R(c, INK, 4, 4, 30, 2); R(c, P.s4, 5, 4, 28, 1);
      binders(c, 5, 4, 5, [P.u2, P.u1, P.y1, P.g2, P.c3], 4); R(c, INK, 21, -1, 11, 5); R(c, P.y2, 22, 0, 9, 3); text(c, 'ICD', 22, -1, P.w0);
      R(c, P.white, 40, 4, 8, 9); R(c, P.s3, 41, 6, 6, 1); R(c, P.s3, 41, 8, 5, 1); R(c, P.r2, 41, 10, 3, 1);
      // desk with two screens facing us: a claim and the remittance
      R(c, INK, 0, 15, 56, 10); R(c, P.c3, 1, 16, 54, 7); R(c, P.c4, 1, 16, 54, 1); R(c, P.c2, 1, 23, 54, 1);
      monitor(c, 10, 6, 17, 12, 'doc', P.r2, P.u0); monitor(c, 28, 6, 17, 12, 'rows', P.t3, P.u0);
      keyboard(c, 20, 19, 14);
      stackTall(c, 3, 22, 6, 5, P.c4); R(c, INK, 48, 18, 7, 4); R(c, P.r2, 49, 19, 5, 2); R(c, P.white, 50, 19, 2, 1);
      mug(c, 38, 18, P.u2);
      box(c, 44, 24, 10, 12, P.s3, P.s4, P.s2); R(c, P.s1, 47, 28, 4, 1); R(c, P.s1, 47, 32, 4, 1);
      R(c, INK, 2, 24, 2, 14); R(c, P.s3, 2, 25, 1, 12);
      chairBack(c, 22, 26, P.s1, P.s2);
    }],
    rv_files: [44, 28, (c) => {
      shadow(c, 0, 26, 44);
      box(c, 0, 6, 44, 20, P.s3, P.s4, P.s2);
      for (let k = 0; k < 2; k++) { R(c, P.s2, 1, 15 + k * 0, 42, 1); }
      for (const x of [2, 23]) for (const y of [8, 17]) { R(c, P.s2, x, y, 19, 7); R(c, P.s4, x + 6, y + 2, 7, 1); R(c, P.white, x + 8, y + 4, 3, 2); }
      R(c, INK, 0, 3, 44, 4); R(c, P.s4, 1, 4, 42, 1);
      // trays of incoming EOBs and denial letters
      for (let k = 0; k < 3; k++) { const x = 2 + k * 14; R(c, INK, x, -1, 12, 5); R(c, P.white, x + 1, 0, 10, 2); R(c, [P.k1, P.y3, P.white][k], x + 1, 1, 10, 1); R(c, P.s1, x + 1, 3, 10, 1); }
    }],
    rv_printer: [28, 32, (c) => {
      shadow(c, 0, 30, 28);
      box(c, 2, 8, 24, 22, P.s4, P.s5, P.s3); R(c, P.s3, 3, 18, 22, 1); R(c, P.s3, 3, 24, 22, 1); R(c, P.s2, 10, 21, 8, 1); R(c, P.s2, 10, 27, 8, 1);
      R(c, INK, 2, 2, 24, 7); R(c, P.s2, 3, 3, 22, 5); R(c, P.white, 6, 2, 14, 2); R(c, P.s4, 6, 4, 14, 1);
      R(c, INK, 18, 9, 7, 5); R(c, P.s0, 19, 10, 5, 3); R(c, P.g4, 20, 11, 2, 1);
      // reams of paper beside it
      R(c, INK, 0, 22, 4, 8); R(c, P.white, 1, 23, 2, 6); R(c, P.u3, 1, 25, 2, 1);
    }],
  },
  layout: {
    whiteboard: { x: 86, y: 10, w: 28, h: 22 },
    windows: [],
    wingWindows: [[256, 22]],
    logo: { x: 2, y: 22 },
    props: [
      ['int_rv_cube', 44, 86], ['int_rv_cube', 148, 86],
      ['int_rv_files', 22, 132],
      ['door_mat', 96, 148, 1],
    ],
    decor: [['int_tall_plant', 176, 142]], decorB: [['int_tall_plant', 176, 142]],
    spots: [[30, 100, 'down'], [62, 100, 'down'], [134, 100, 'down'], [166, 100, 'down']],
    extra: [[96, 66], [80, 66]],
    exec: { x: 124, y: 134, facing: 'left' }, teammate: { x: 68, y: 138, facing: 'right' },
    wing: [
      ['int_rv_cube', -44, 86], ['plant_pot', -78, 142], ['water_cooler', -16, 136],
      ['int_rv_files', 236, 66], ['int_rv_printer', 210, 132], ['int_rv_files', 248, 132], ['plant_pot', 268, 96],
    ],
  },
};

// ================================================================ Meridian Mutual, property claims (ins-claims-00)
// The catastrophe claims room: slate-blue walls over white beadboard, grey-washed plank floor, a big storm-track map
// with claim pins, a radar screen, a central claims table under adjusters' photos, and the adjusters' kit in the corner.
const MM_UP = mix(P.u1, P.s3, 0.35);
const MM = {
  look: 'insurance',
  walls: { upper: MM_UP, upper2: MM_UP, wainTop: 28, wain: P.c4, wainL: P.white, wainD: P.c3, rail: P.r2, railL: P.r3, base: P.u0 },
  floor(x, y) {
    // grey-washed wide planks
    const row = Math.floor(y / 6), off = (row * 17) % 40, px = (x + off) % 40, plank = Math.floor((x + off) / 40) + row * 53;
    let col = [mix(P.s4, P.c3, 0.4), mix(P.s4, P.c3, 0.2), mix(P.s3, P.c3, 0.5), mix(P.s4, P.c4, 0.3)][hash2(plank, 3) & 3];
    if (y % 6 === 5) col = mix(P.s2, P.s3, 0.5); else if (y % 6 === 0) col = mix(col, P.white, 0.2);
    if (px === 0) col = P.s2;
    if ((x * 5 + plank) % 31 === 0 && y % 6 === 2) col = mix(col, P.s2, 0.5);
    return col;
  },
  rugs: [[34, 70, 124, 40, [P.u0, P.u1, P.c3]]],
  logo: 'banner',
  whiteboard(c, K, wb) {
    // the storm-track map: coastline, the storm's spiral, its track and the clusters of claims
    const { x, y, w, h } = wb;
    R(c, SH, x + 1, y + h, w, 1); R(c, INK, x, y, w, h); R(c, P.s5, x + 1, y + 1, w - 2, h - 2);
    for (let yy = 0; yy < h - 4; yy++) {
      const coast = x + 2 + Math.round((w - 4) * 0.55 + 4 * Math.sin(yy / 3) + yy * 0.3);
      R(c, P.u3, x + 2, y + 2 + yy, Math.max(0, coast - x - 2), 1);
      R(c, mix(P.g4, P.c4, 0.5), coast, y + 2 + yy, x + w - 2 - coast, 1);
      R(c, P.u4, coast - 1, y + 2 + yy, 1, 1);
    }
    for (let k = 0; k < 7; k++) R(c, P.s3, x + 2 + k * Math.floor((w - 4) / 6), y + 2, 1, h - 4);
    const sx = x + Math.round(w * 0.38), sy = y + Math.round(h * 0.42);
    for (let t = 0; t < 26; t++) { const a = t * 0.55, r = t * 0.32; R(c, t < 8 ? P.r3 : P.y2, Math.round(sx + Math.cos(a) * r), Math.round(sy + Math.sin(a) * r), 1, 1); }
    R(c, P.r2, sx, sy, 1, 1);
    for (let t = 0; t < 7; t++) R(c, INK, sx + 4 + t * 3, sy + 2 + t, 1, 1);
    for (const [px, py, col] of [[0.7, 0.3, P.r2], [0.75, 0.5, P.r2], [0.68, 0.62, P.y1], [0.8, 0.7, P.r2], [0.72, 0.8, P.y1], [0.86, 0.45, P.g2]]) {
      const qx = x + Math.round(w * px), qy = y + Math.round(h * py); R(c, INK, qx, qy, 2, 2); R(c, col, qx, qy, 1, 1);
    }
    R(c, INK, x + 4, y + h, w - 8, 2); R(c, P.s3, x + 5, y + h, w - 10, 1);
  },
  decor(c) {
    // slate wall with a faint roofline motif (the company's mark: a house gable)
    repaint(c, [MM_UP], 6, 27, (x, y) => {
      const lx = x % 24, ly = (y - 6) % 11, roof = Math.abs(lx - 12);
      return (ly === 8 - Math.min(8, roof) && roof < 9 && ly < 8) ? mix(MM_UP, P.u2, 0.45) : MM_UP;
    });
    // beadboard grooves
    repaint(c, [P.c4], 29, 37, (x) => (x % 4 === 0 ? P.c3 : P.c4));
    // radar screen and a CAT TEAM sign
    R(c, SH, 147, 33, 24, 1); R(c, INK, 146, 10, 24, 23); R(c, P.s0, 147, 11, 22, 21);
    disc(c, 158, 21.5, 9, (dx, dy, d) => {
      if (d > 8.3) return mix(P.g0, P.u0, 0.5);
      const a = Math.atan2(dy, dx), blob = Math.hypot(dx + 3, dy - 1) < 4 + Math.sin(a * 3);
      if (blob) return Math.hypot(dx + 3, dy - 1) < 2 ? P.r3 : Math.hypot(dx + 3, dy - 1) < 3 ? P.y2 : P.g3;
      return (Math.round(d) % 3 === 0) ? mix(P.g1, P.g0, 0.5) : P.g0;
    });
    for (let k = 0; k < 8; k++) R(c, P.g4, 158 + k, 21 - (k >> 1), 1, 1);
    sign(c, 172, 10, 'CAT', P.r2, P.white); sign(c, 170, 21, 'TEAM', P.c4, P.u0);
    wallClock(c, 14, 15, 5, P.white, P.r2);
    // a framed photo of a storm-battered roof, before and after
    art(c, 2, 22, 24, 14, P.w2, P.w3, (x, y, w, h) => { R(c, P.u4, x, y, w, h); R(c, P.s2, x, y, w, 3); R(c, P.r1, x + 2, y + 4, 8, 4); for (let k = 0; k < 5; k++) R(c, P.r0, x + 2 + k * 2, y + 3 + (k & 1), 1, 1); R(c, P.c3, x + 3, y + 8, 6, 4); R(c, P.r2, x + 13, y + 4, 8, 4); R(c, P.c3, x + 14, y + 8, 6, 4); R(c, P.g3, x, y + h - 2, w, 2); });
    // adjusters' wing: hooks with rain jackets, a whiteboard of today's inspections
    for (const [x, col] of [[204, P.y2], [214, P.y2], [224, P.u2]]) { R(c, INK, x + 3, 12, 1, 2); R(c, INK, x, 14, 8, 16); R(c, col, x + 1, 15, 6, 14); R(c, mix(col, INK, 0.2), x + 4, 15, 1, 14); R(c, mix(col, P.white, 0.4), x + 1, 15, 1, 6); }
    corkboard(c, 238, 10, 32, 24, 19, P.w1);
  },
  props: {
    mm_table: [100, 34, (c) => {
      shadow(c, 0, 32, 100);
      for (const lx of [4, 48, 94]) { R(c, INK, lx, 18, 3, 13); R(c, P.w1, lx, 19, 1, 11); }
      R(c, INK, 0, 6, 100, 13); R(c, P.w2, 1, 7, 98, 9); R(c, P.w3, 1, 7, 98, 1); R(c, P.w1, 1, 16, 98, 2);
      // a parcel map and stacks of adjusters' photos, a camera, a laptop, a model house, coffee
      R(c, INK, 30, 4, 34, 11); R(c, P.c4, 31, 5, 32, 9); for (let k = 0; k < 5; k++) R(c, P.s3, 31 + k * 7, 5, 1, 9); R(c, P.u3, 31, 11, 32, 2); R(c, P.r2, 44, 7, 2, 2); R(c, P.r2, 52, 8, 2, 2);
      const photo = (x, y, k) => { R(c, INK, x, y, 7, 6); R(c, P.white, x + 1, y + 1, 5, 4); R(c, [P.r1, P.s2, P.g2, P.u2][k & 3], x + 2, y + 2, 3, 2); R(c, P.s3, x + 2, y + 4, 3, 1); };
      photo(4, 7, 0); photo(7, 5, 1); photo(12, 8, 2); photo(70, 6, 3); photo(76, 8, 0); photo(73, 3, 2);
      R(c, INK, 20, 6, 8, 6); R(c, P.s0, 21, 7, 6, 4); disc(c, 24, 9, 1.6, (dx, dy, d) => (d > 1 ? INK : P.u3)); R(c, P.s2, 21, 6, 2, 1);
      R(c, INK, 84, 0, 13, 9); R(c, P.s1, 85, 1, 11, 7); R(c, P.s2, 85, 1, 11, 1); R(c, INK, 83, 9, 15, 2); R(c, P.s3, 84, 9, 13, 1);
      R(c, INK, 64, 5, 7, 7); R(c, P.c4, 65, 8, 5, 4); for (let k = 0; k < 4; k++) R(c, P.r2, 67 - k + (k > 1 ? 2 * k - 2 : 0), 4 + k, 1, 1); R(c, P.r2, 64, 6, 7, 2); R(c, P.u3, 66, 9, 1, 1);
      mug(c, 14, 1, P.u2); mug(c, 58, 0, P.r2); cup(c, 92, 9);
    }],
    mm_chair: [12, 18, (c) => {
      shadow(c, 0, 16, 12);
      R(c, INK, 1, 0, 10, 11); R(c, P.u1, 2, 1, 8, 9); R(c, P.u2, 2, 1, 8, 1); R(c, P.u0, 9, 2, 1, 8);
      R(c, INK, 0, 9, 12, 5); R(c, P.u2, 1, 10, 10, 2); R(c, P.u1, 1, 12, 10, 1);
      R(c, INK, 5, 14, 2, 2); R(c, INK, 2, 16, 8, 1);
    }],
    mm_easel: [34, 44, (c) => {
      shadow(c, 0, 42, 34);
      for (const lx of [3, 29]) { R(c, INK, lx, 26, 2, 16); R(c, P.s3, lx, 27, 1, 14); }
      disc(c, 4, 41, 1.6, () => INK); disc(c, 30, 41, 1.6, () => INK);
      R(c, INK, 0, 0, 34, 28); R(c, P.s2, 1, 1, 32, 26); R(c, P.w4, 2, 2, 30, 24);
      for (let yy = 2; yy < 26; yy++) for (let xx = 2; xx < 32; xx++) if (hash2(xx, yy) % 6 === 0) R(c, P.w3, xx, yy, 1, 1);
      // adjusters' photos: a tree on a roof, a flooded basement, hail dents
      const ph = [[4, 4, P.g2, P.r1], [15, 3, P.u2, P.c3], [23, 6, P.s2, P.u3], [5, 14, P.r1, P.g3], [16, 14, P.u3, P.s3]];
      ph.forEach(([x, y, a, b], i) => { R(c, SH2, x + 1, y + 1, 9, 8); R(c, P.white, x, y, 9, 8); R(c, a, x + 1, y + 1, 7, 4); R(c, b, x + 1, y + 5, 7, 2); R(c, P.r2, x + 4, y, 1, 1); if (i === 0) R(c, P.w1, x + 2, y + 2, 5, 1); });
      R(c, P.y3, 25, 16, 6, 6); R(c, P.s2, 26, 18, 4, 1); R(c, P.s2, 26, 20, 3, 1);
      R(c, P.r2, 9, 9, 10, 1); R(c, P.r2, 18, 9, 1, 6);
    }],
    mm_kit: [26, 40, (c) => {
      shadow(c, 0, 38, 26);
      // a ladder leaning on the wall, a tarp roll, a measuring wheel and a hard hat
      for (const lx of [4, 13]) { for (let y = 0; y < 38; y++) R(c, INK, lx + Math.round(y / 9), y, 2, 1); for (let y = 1; y < 37; y++) R(c, P.s4, lx + Math.round(y / 9), y, 1, 1); }
      for (let y = 4; y < 36; y += 6) { R(c, INK, 5 + Math.round(y / 9), y, 9, 2); R(c, P.s3, 6 + Math.round(y / 9), y, 7, 1); }
      R(c, INK, 14, 26, 11, 12); R(c, P.u2, 15, 27, 9, 10); R(c, P.u3, 15, 27, 9, 1); R(c, P.u1, 22, 28, 1, 9); R(c, P.s4, 15, 31, 9, 1);
      disc(c, 8, 34, 3.5, (dx, dy, d) => (d > 2.7 ? INK : d < 1 ? P.s1 : P.y1)); R(c, INK, 9, 22, 1, 10);
      disc(c, 20, 23, 3.5, (dx, dy) => (dy > 0.6 ? null : -dx > 0 ? P.white : P.s4)); R(c, INK, 15, 23, 11, 1);
    }],
  },
  layout: {
    whiteboard: { x: 56, y: 8, w: 80, h: 28 },
    windows: [[30, 22]],
    wingWindows: [[-80, 22], [-52, 22]],
    logo: { x: -24, y: 10 },
    props: [
      ['int_mm_table', 96, 98],
      ['int_mm_chair', 54, 78], ['int_mm_chair', 138, 78],
      ['int_mm_easel', 22, 116],
      ['door_mat', 96, 148, 1],
    ],
    decor: [['int_tall_plant', 176, 142]], decorB: [['int_tall_plant', 176, 142]],
    spots: [[72, 78, 'down'], [96, 78, 'down'], [120, 78, 'down'], [160, 104, 'left']],
    extra: [[38, 74], [158, 74]],
    exec: { x: 128, y: 134, facing: 'left' }, teammate: { x: 64, y: 138, facing: 'right' },
    wing: [
      ['desk_computer', -44, 90], ['chair', -34, 75, 66], ['int_filing_cabinet', -76, 66], ['int_copier', -60, 134], ['plant_pot', -16, 140],
      ['int_mm_kit', 266, 72], ['int_mm_easel', 228, 104], ['int_mm_chair', 210, 136], ['int_mm_chair', 226, 136], ['plant_pot', 268, 142],
    ],
  },
};

// ================================================================ Granite Ridge Mutual, auto subrogation (ins-subro-01)
// The auto claims office: speckled granite walls with a hazard-striped rail, charcoal carpet, a crash-diagram board,
// a wall of licence plates, subrogation desks, a parts counter with catalogues, and the drive-up bay on a chequer floor.
const GR_UP = mix(P.s3, P.s4, 0.4);
const GR = {
  look: 'insurance',
  walls: { upper: GR_UP, upper2: GR_UP, wainTop: 29, wain: P.s1, wainL: P.s2, wainD: P.s0, rail: P.y2, railL: P.y3, base: P.s0 },
  floor(x, y, x0) {
    // chequer tiles in the drive-up bay (right wing), charcoal carpet tiles elsewhere
    if (x0 >= 196) { const ch = ((x >> 3) + (y >> 3)) & 1; let col = ch ? P.s5 : P.s0; if ((x & 7) === 0 || (y & 7) === 0) col = ch ? P.s4 : INK; return col; }
    const tx = x >> 4, ty = y >> 4, alt = (tx + ty) & 1, lx = x & 15, ly = y & 15;
    let col = alt ? mix(P.s1, P.s0, 0.3) : mix(P.s1, P.s0, 0.15);
    if (alt ? ly % 2 === 0 : lx % 2 === 0) col = mix(col, P.s2, 0.15);
    if (hash2(x, y) % 67 === 0) col = mix(col, P.y0, 0.3);
    if (lx === 15 || ly === 15) col = mix(col, INK, 0.3);
    return col;
  },
  rugs: [],
  logo: 'plaque',
  whiteboard(c, K, wb) {
    // a crash diagram: an intersection, two cars, arrows and the point of impact
    const { x, y, w, h } = wb;
    R(c, SH, x + 1, y + h, w, 1); box(c, x, y, w, h, P.white, null, null); frame(c, x + 1, y + 1, w - 2, h - 2, P.s3);
    const cx = x + (w >> 1) - 4, cy = y + (h >> 1);
    R(c, P.s3, x + 3, cy - 4, w - 6, 1); R(c, P.s3, x + 3, cy + 4, w - 6, 1); R(c, P.s3, cx - 4, y + 3, 1, h - 6); R(c, P.s3, cx + 4, y + 3, 1, h - 6);
    for (let k = x + 4; k < x + w - 4; k += 4) R(c, P.y1, k, cy, 2, 1);
    R(c, P.u2, cx - 14, cy + 1, 7, 3); R(c, INK, cx - 14, cy + 1, 7, 1); for (let k = 0; k < 6; k++) R(c, P.u2, cx - 20 + k, cy + 2, 1, 1);
    R(c, P.r2, cx + 1, cy - 12, 3, 7); R(c, INK, cx + 1, cy - 12, 1, 7); for (let k = 0; k < 4; k++) R(c, P.r2, cx + 2, cy - 4 + k, 1, 1);
    R(c, P.r2, cx - 1, cy - 2, 5, 5); R(c, P.white, cx, cy - 1, 3, 3); R(c, P.r2, cx + 1, cy, 1, 1);
    text(c, 'A', cx - 22, cy - 5, P.u1); text(c, 'B', cx + 6, cy - 14, P.r1);
    text(c, '1', x + w - 8, y + 3, P.s2); R(c, P.r2, x + w - 10, y + h - 6, 6, 1); R(c, P.s2, x + w - 10, y + h - 8, 4, 1);
    R(c, INK, x + 4, y + h, w - 8, 2); R(c, P.s3, x + 5, y + h, w - 10, 1); R(c, P.r2, x + 8, y + h - 1, 3, 1); R(c, P.u2, x + 12, y + h - 1, 3, 1);
  },
  decor(c) {
    // speckled granite
    repaint(c, [GR_UP], 6, 28, (x, y) => { const n = hash2(x, y) % 9; return n === 0 ? P.s2 : n === 1 ? P.s5 : n === 2 ? mix(GR_UP, P.c3, 0.5) : (y - 6) % 11 === 10 ? mix(GR_UP, P.s2, 0.5) : GR_UP; });
    // the hazard stripe on the rail
    tape(c, -84, 27, 360, 2, P.y2, INK);
    // the car-shield mark
    const sx = 10, sy = 10;
    R(c, INK, sx, sy, 15, 12); for (let k = 0; k < 5; k++) R(c, INK, sx + k, sy + 12 + k, 15 - 2 * k, 1);
    R(c, P.u1, sx + 1, sy + 1, 13, 11); for (let k = 0; k < 4; k++) R(c, P.u1, sx + 1 + k, sy + 12 + k, 13 - 2 * k, 1);
    R(c, P.white, sx + 3, sy + 6, 9, 3); R(c, P.white, sx + 5, sy + 4, 5, 2); R(c, INK, sx + 4, sy + 9, 2, 2); R(c, INK, sx + 9, sy + 9, 2, 2); R(c, P.y2, sx + 1, sy + 1, 13, 1);
    // licence plates on the wall
    const plates = [[P.white, P.u1], [P.y3, P.g1], [P.white, P.r1], [P.u4, P.u0], [P.c4, P.r1], [P.white, P.g1], [P.y2, INK], [P.white, P.u1]];
    plates.forEach(([bg, fg], i) => { const x = 128 + (i % 4) * 15, y = 10 + Math.floor(i / 4) * 9; R(c, SH2, x + 1, y + 1, 14, 8); R(c, INK, x, y, 14, 8); R(c, bg, x + 1, y + 1, 12, 6); R(c, fg, x + 1, y + 1, 12, 1); for (let k = 0; k < 4; k++) R(c, fg, x + 2 + k * 3, y + 3, 2, 3); });
    // the TOW sign and a hook
    R(c, INK, 190 - 6, 10, 1, 1);
    // the drive-up bay in the right wing: a roll-up door with windows and a bay number
    R(c, INK, 204, 8, 60, 32); for (let y = 9; y < 40; y++) R(c, y % 3 === 0 ? P.s2 : y % 3 === 1 ? P.s4 : P.s3, 205, y, 58, 1);
    for (let k = 0; k < 5; k++) { R(c, INK, 208 + k * 11, 17, 9, 5); R(c, rgba(P.u4, 0.8), 209 + k * 11, 18, 7, 3); }
    R(c, INK, 230, 35, 8, 2); R(c, P.y2, 204, 8, 60, 2); tape(c, 204, 8, 60, 2, P.y2, INK);
    sign(c, 266, 12, 'B1', P.y2, INK);
    R(c, INK, -40, 10, 22, 16); R(c, P.y2, -39, 11, 20, 14); text(c, 'TOW', -36, 12, INK);
    for (let k = 0; k < 5; k++) R(c, INK, -30 + (k > 2 ? k - 2 : 0), 18 + k, 1, 1); R(c, INK, -29, 22, 2, 1);
    // parts catalogue counter wall: a parts poster
    art(c, -76, 10, 30, 22, P.s1, P.s2, (x, y, w, h) => {
      R(c, P.white, x, y, w, h); R(c, P.u1, x, y, w, 3);
      disc(c, x + 6, y + 10, 4, (dx, dy, d) => (d > 3 ? INK : d > 1.5 ? P.s3 : P.s1)); R(c, P.s1, x + 13, y + 6, 10, 4); R(c, P.y2, x + 21, y + 7, 2, 2);
      R(c, P.s2, x + 13, y + 12, 12, 5); R(c, P.s4, x + 14, y + 13, 10, 3); R(c, P.s3, x + 2, y + h - 3, w - 4, 1);
    });
  },
  props: {
    gr_desk: [50, 32, (c) => {
      shadow(c, 0, 30, 50);
      box(c, 1, 16, 48, 14, P.s2, P.s3, P.s1); R(c, P.s1, 26, 18, 1, 10); for (const y of [19, 24]) { R(c, P.s1, 30, y + 3, 16, 1); R(c, P.s4, 36, y + 1, 4, 1); }
      R(c, INK, 0, 11, 50, 6); R(c, P.s4, 1, 12, 48, 3); R(c, P.s5, 1, 12, 48, 1); R(c, P.y1, 1, 15, 48, 1);
      for (const x of [8, 22]) { R(c, INK, x, 0, 14, 11); R(c, P.s1, x + 1, 1, 12, 9); R(c, P.s2, x + 1, 1, 12, 1); R(c, INK, x + 6, 11, 2, 1); }
      // demand letters, a toy car (for showing how it happened), the PAID stamp, coffee
      stackTall(c, 2, 14, 6, 6, P.white); R(c, INK, 38, 9, 9, 5); R(c, P.r2, 39, 10, 7, 2); R(c, P.u4, 42, 10, 2, 1); R(c, INK, 39, 13, 2, 1); R(c, INK, 44, 13, 2, 1);
      R(c, INK, 37, 2, 4, 6); R(c, P.w2, 38, 3, 2, 3); R(c, INK, 36, 7, 6, 2); R(c, P.r2, 37, 7, 4, 1);
      mug(c, 44, 3, P.y1);
    }],
    gr_parts: [56, 40, (c) => {
      shadow(c, 0, 38, 56);
      // the parts counter: catalogues on a rack, a headlight, a side mirror and a hubcap
      box(c, 0, 20, 56, 18, P.s1, P.s2, P.s0); tape(c, 1, 34, 54, 2, P.y2, INK);
      R(c, INK, 0, 16, 56, 5); R(c, P.s4, 1, 17, 54, 2); R(c, P.s5, 1, 17, 54, 1);
      for (let k = 0; k < 6; k++) { const col = [P.r1, P.u1, P.y1, P.g1, P.r2, P.u2][k]; R(c, INK, 2 + k * 5, 4, 5, 13); R(c, col, 3 + k * 5, 5, 3, 11); R(c, P.white, 3 + k * 5, 8, 3, 2); }
      R(c, INK, 34, 8, 10, 9); R(c, P.s4, 35, 9, 8, 7); disc(c, 39, 12.5, 2.6, (dx, dy, d) => (d > 1.8 ? P.s3 : P.white)); R(c, P.y3, 38, 11, 1, 1);
      R(c, INK, 46, 6, 8, 7); R(c, P.s0, 47, 7, 6, 5); R(c, rgba(P.u4, 0.7), 48, 8, 4, 3); R(c, INK, 49, 13, 2, 4);
      disc(c, 47, 27, 5, (dx, dy, d) => (d > 4.2 ? INK : d < 1.4 ? P.s1 : (Math.round(Math.atan2(dy, dx) * 3) & 1) ? P.s4 : P.s5));
      R(c, P.white, 6, 24, 26, 6); R(c, P.s3, 7, 25, 20, 1); R(c, P.s3, 7, 27, 16, 1);
    }],
    gr_tires: [20, 26, (c) => {
      shadow(c, 0, 24, 20);
      // a stack of tyres: treads on the sides, the top one showing its rim hole
      for (let k = 0; k < 3; k++) { const y = 18 - k * 5; R(c, INK, 0, y, 20, 6); R(c, P.s0, 1, y + 1, 18, 4); R(c, P.s1, 1, y + 1, 18, 1); for (let x = 2; x < 19; x += 2) R(c, INK, x, y + 2 + (x & 2 ? 1 : 0), 1, 1); }
      R(c, INK, 0, 2, 20, 7); R(c, P.s1, 1, 3, 18, 5); R(c, P.s2, 2, 3, 16, 1); R(c, P.s0, 6, 4, 8, 3); R(c, INK, 7, 5, 6, 1); R(c, P.s3, 4, 4, 2, 1);
    }],
    gr_door: [26, 34, (c) => {
      shadow(c, 0, 32, 26);
      // a dented car door on a stand, tagged as evidence
      R(c, INK, 3, 28, 20, 3); R(c, P.s2, 4, 29, 18, 1); R(c, INK, 6, 22, 2, 7); R(c, INK, 18, 22, 2, 7);
      R(c, INK, 1, 0, 24, 24); R(c, P.r2, 2, 9, 22, 14); R(c, P.r3, 2, 9, 22, 1); R(c, rgba(P.u4, 0.7), 4, 2, 18, 7); R(c, P.s0, 2, 1, 22, 1);
      R(c, P.r1, 9, 13, 8, 5); R(c, P.r0, 11, 14, 4, 3); R(c, P.s3, 12, 15, 2, 1);
      R(c, INK, 18, 11, 4, 2); R(c, P.s4, 19, 11, 2, 1);
      R(c, INK, 3, 17, 6, 8); R(c, P.y3, 4, 18, 4, 6); R(c, P.r2, 4, 19, 4, 1); R(c, INK, 5, 15, 1, 3);
    }],
    gr_cone: [10, 14, (c) => {
      shadow(c, 0, 12, 10);
      R(c, INK, 0, 10, 10, 3); R(c, P.y0, 1, 11, 8, 1);
      for (let k = 0; k < 10; k++) { const w = 2 + Math.floor(k / 2); R(c, INK, 5 - Math.ceil(w / 2) - 1, k, w + 2, 1); R(c, k > 3 && k < 7 ? P.white : P.y1, 5 - Math.ceil(w / 2), k, w, 1); }
    }],
  },
  layout: {
    whiteboard: { x: 64, y: 9, w: 56, h: 28 },
    windows: [[34, 22]],
    wingWindows: [],
    logo: { x: -14, y: 22 },
    props: [
      ['int_gr_desk', 44, 90], ['int_gr_desk', 150, 90],
      ['int_gr_tires', 20, 132],
      ['int_gr_cone', 116, 118],
      ['door_mat', 96, 148, 1],
    ],
    decor: [['plant_pot', 176, 142]], decorB: [['plant_pot', 176, 142]],
    spots: [[44, 74, 'down'], [150, 74, 'down'], [92, 66, 'down'], [146, 120, 'left']],
    extra: [[68, 70], [124, 70]],
    exec: { x: 128, y: 136, facing: 'left' }, teammate: { x: 66, y: 138, facing: 'right' },
    wing: [
      ['int_gr_parts', -46, 72], ['int_gr_tires', -76, 134], ['int_gr_desk', -40, 128],
      ['int_gr_door', 222, 100], ['int_gr_cone', 210, 132], ['int_gr_cone', 250, 132], ['int_gr_tires', 262, 70],
    ],
  },
};

// ================================================================ Northfield Commercial, underwriting (ins-uw-01)
// A converted warehouse: exposed brick, black steel window frames, reclaimed wide planks with old rail plates, a big
// map of the small businesses they insure, vintage shop signs, a plan table of applications and industrial shelving.
const NF_UP = P.r1, NF_UP2 = mix(P.r1, P.r2, 0.5);
const NF = {
  look: 'insurance',
  walls: { upper: NF_UP, upper2: NF_UP2, wainTop: 32, wain: P.s0, wainL: P.s1, wainD: INK, rail: P.s2, railL: P.s3, base: INK },
  floor(x, y) {
    // reclaimed wide planks with nail heads, and a steel plate where the old rail line ran
    if (y >= 120 && y < 124) return y === 120 ? P.s3 : y === 123 ? P.s0 : ((x % 16) === 0 ? P.s0 : mix(P.s2, P.s1, 0.3));
    const row = Math.floor(y / 7), off = (row * 23) % 56, px = (x + off) % 56, plank = Math.floor((x + off) / 56) + row * 61;
    let col = [P.w2, mix(P.w2, P.w1, 0.4), mix(P.w2, P.c1, 0.4), mix(P.w2, P.w3, 0.2)][hash2(plank, 5) & 3];
    if (y % 7 === 6) col = P.w0; else if (y % 7 === 0) col = mix(col, P.w3, 0.25);
    if (px === 0) col = P.w0;
    if ((px === 2 || px === 53) && y % 7 === 3) col = P.s1;
    if (hash2(x, y) % 41 === 0) col = mix(col, P.w0, 0.4);
    return col;
  },
  rugs: [[-78, 92, 58, 40, [P.w0, P.r1, P.c3]]],
  logo: 'plaque',
  whiteboard(c, K, wb) {
    // the map of insured shops: blocks, a river, pins by line of business
    const { x, y, w, h } = wb;
    R(c, SH, x + 1, y + h, w, 1); R(c, INK, x, y, w, h); R(c, P.w1, x + 1, y + 1, w - 2, h - 2); R(c, P.c4, x + 2, y + 2, w - 4, h - 4);
    for (let k = 0; k < w - 4; k++) R(c, P.u3, x + 2 + k, y + 2 + Math.round(h * 0.65 + 3 * Math.sin(k / 6)), 1, 2);
    for (let by = 0; by < 3; by++) for (let bx = 0; bx < 6; bx++) { const px = x + 4 + bx * Math.floor((w - 6) / 6), py = y + 4 + by * 6; if (by === 2 && bx % 2) continue; R(c, mix(P.c3, P.s3, 0.3), px, py, Math.floor((w - 6) / 6) - 2, 4); }
    const pins = [[0.15, 0.2, P.r2], [0.3, 0.35, P.u2], [0.42, 0.18, P.g2], [0.55, 0.3, P.r2], [0.68, 0.2, P.y1], [0.8, 0.38, P.u2], [0.25, 0.5, P.g2], [0.6, 0.48, P.r2], [0.88, 0.15, P.g2]];
    for (const [px, py, col] of pins) { const qx = x + Math.round(w * px), qy = y + Math.round(h * py); R(c, INK, qx, qy, 3, 3); R(c, col, qx + 1, qy, 1, 2); R(c, mix(col, P.white, 0.5), qx + 1, qy, 1, 1); }
    R(c, INK, x + w - 25, y + h - 9, 23, 7); R(c, P.white, x + w - 24, y + h - 8, 21, 5); text(c, 'SHOPS', x + w - 23, y + h - 8, P.r1);
  },
  decor(c) {
    // exposed brick
    repaint(c, [NF_UP, NF_UP2], 6, 31, (x, y) => {
      const row = Math.floor(y / 4), lx = (x + (row & 1) * 5) % 10;
      if (y % 4 === 3 || lx === 9) return mix(P.c2, P.s3, 0.3);
      if (y % 4 === 0) return mix(P.r1, P.r2, 0.6);
      const v = hash2(row, Math.floor((x + (row & 1) * 5) / 10)) % 6;
      return v === 0 ? P.r0 : v === 1 ? mix(P.r1, P.w1, 0.5) : v === 2 ? P.r2 : P.r1;
    });
    // black steel frames round the windows: big multi-pane warehouse glazing
    for (const wx of [8, 160, -78, 250]) {
      R(c, INK, wx - 4, 7, 28, 2); R(c, INK, wx - 4, 7, 4, 22); R(c, INK, wx + 20, 7, 4, 22); R(c, INK, wx - 4, 27, 28, 2);
      R(c, rgba(P.u4, 0.55), wx - 3, 9, 2, 17); R(c, rgba(P.u4, 0.55), wx + 21, 9, 2, 17); R(c, INK, wx - 4, 17, 4, 1); R(c, INK, wx + 20, 17, 4, 1);
      R(c, P.s1, wx - 4, 7, 28, 1);
    }
    // vintage shop signs collected from clients
    const signs = [[-50, 10, 'BAKERY', P.c4, P.r1], [-48, 21, 'CAFE', P.g1, P.y3], [-24, 21, 'DELI', P.u1, P.white]];
    for (const [x, y, t, bg, fg] of signs) sign(c, x, y, t, bg, fg);
    R(c, INK, 128, 25, 21, 8); R(c, P.s0, 129, 26, 19, 6); R(c, rgba(P.k0, 0.3), 127, 24, 23, 10); text(c, 'OPEN', 131, 26, P.k1);
    // a vertical pipe and a bulkhead light
    R(c, INK, 120, 6, 4, 34); R(c, P.s2, 121, 6, 1, 34); R(c, P.s3, 121, 6, 1, 6); for (const yy of [12, 30]) { R(c, INK, 119, yy, 6, 2); R(c, P.s1, 120, yy, 4, 1); }
    for (const x of [34, 148, 238]) { R(c, INK, x, 8, 7, 6); R(c, P.s1, x + 1, 9, 5, 2); R(c, P.y3, x + 1, 11, 5, 2); pool(c, x + 3, 46, 12, 4, P.y3, 0.1); }
  },
  props: {
    nf_desk: [52, 34, (c) => {
      shadow(c, 0, 32, 52);
      // hairpin steel legs under a reclaimed slab
      for (const lx of [3, 47]) { for (let y = 16; y < 31; y++) R(c, INK, lx + ((y - 16) >> 3), y, 1, 1); for (let y = 16; y < 31; y++) R(c, INK, lx + 2 - ((y - 16) >> 3), y, 1, 1); }
      R(c, INK, 0, 10, 52, 7); for (let x = 1; x < 51; x++) R(c, (x % 13 === 0) ? P.w0 : P.w2, x, 11, 1, 3); R(c, P.w3, 1, 11, 50, 1); R(c, P.w1, 1, 14, 50, 2);
      // tall stacks of applications with tabs, the rate manual, a laptop, an industrial lamp, a cactus
      stackTall(c, 3, 12, 7, 9, P.c4); stackTall(c, 11, 12, 7, 6, P.y3); stackTall(c, 42, 12, 7, 8, P.c4);
      R(c, INK, 20, 6, 10, 7); R(c, P.s1, 21, 7, 8, 5); R(c, P.s2, 21, 7, 8, 1); R(c, INK, 19, 12, 12, 2); R(c, P.s3, 20, 12, 10, 1);
      R(c, INK, 32, 9, 8, 4); R(c, P.r1, 33, 10, 6, 2); R(c, P.y2, 35, 10, 2, 1);
      R(c, INK, 31, 0, 6, 4); R(c, P.s0, 32, 1, 4, 2); R(c, P.y3, 33, 3, 2, 1); R(c, INK, 34, 4, 1, 6); R(c, INK, 32, 9, 5, 1);
      R(c, INK, 47, 3, 4, 8); R(c, P.g2, 48, 4, 2, 6); R(c, P.g3, 48, 4, 1, 3); R(c, P.r2, 47, 9, 4, 2);
    }],
    nf_plan: [64, 30, (c) => {
      shadow(c, 0, 28, 64);
      // a big plan table: steel base, applications spread out with sticky flags, a loupe and a stamp
      R(c, INK, 4, 14, 56, 14); R(c, P.s1, 5, 15, 54, 12); for (let k = 0; k < 6; k++) { R(c, P.s0, 6 + k * 9, 16, 8, 3); R(c, P.s2, 8 + k * 9, 17, 4, 1); }
      for (let k = 0; k < 6; k++) { R(c, P.s0, 6 + k * 9, 21, 8, 3); R(c, P.s2, 8 + k * 9, 22, 4, 1); }
      R(c, INK, 0, 6, 64, 9); R(c, P.w2, 1, 7, 62, 6); R(c, P.w3, 1, 7, 62, 1); R(c, P.w1, 1, 12, 62, 1);
      const sheet = (x, y, flag) => { R(c, INK, x, y, 10, 7); R(c, P.white, x + 1, y + 1, 8, 5); R(c, P.s3, x + 2, y + 2, 6, 1); R(c, P.s3, x + 2, y + 4, 5, 1); if (flag) R(c, flag, x + 8, y, 2, 2); };
      sheet(4, 4, P.y2); sheet(14, 2, null); sheet(25, 5, P.r3); sheet(38, 3, P.g3); sheet(50, 5, null);
      R(c, INK, 18, 9, 5, 4); R(c, P.r2, 19, 10, 3, 2); R(c, INK, 44, 10, 6, 3); R(c, P.y1, 45, 11, 4, 1); disc(c, 34, 2, 2.2, (dx, dy, d) => (d > 1.4 ? INK : P.u4));
      mug(c, 58, 0, P.s2);
    }],
    nf_shelf: [42, 48, (c) => {
      shadow(c, 0, 46, 42);
      for (const lx of [0, 40]) { R(c, INK, lx, 0, 2, 46); R(c, P.s2, lx, 1, 1, 44); }
      for (let r = 0; r < 4; r++) {
        const y = 11 + r * 11; R(c, INK, 0, y, 42, 2); R(c, P.s3, 1, y, 40, 1);
        if (r % 2) { for (let k = 0; k < 3; k++) { box(c, 3 + k * 12, y - 9, 11, 9, P.c3, P.c4, P.c2); R(c, P.white, 6 + k * 12, y - 6, 5, 3); R(c, P.s2, 7 + k * 12, y - 5, 3, 1); } }
        else binders(c, 3, y, 12, [P.u1, P.s1, P.r1, P.g1, P.u2, P.c3], 9);
      }
      R(c, INK, 28, 23, 12, 6); R(c, P.white, 29, 24, 10, 4); text(c, '26', 31, 24, P.r1);
    }],
    nf_cart: [26, 26, (c) => {
      shadow(c, 0, 24, 26);
      disc(c, 5, 22, 2.5, (dx, dy, d) => (d > 1.6 ? INK : P.s2)); disc(c, 21, 22, 2.5, (dx, dy, d) => (d > 1.6 ? INK : P.s2));
      R(c, INK, 0, 15, 26, 5); R(c, P.s1, 1, 16, 24, 2); R(c, P.y0, 1, 16, 24, 1); R(c, INK, 24, 4, 2, 12);
      box(c, 2, 6, 10, 10, P.c3, P.c4, P.c2); box(c, 12, 8, 11, 8, P.c3, P.c4, P.c2); box(c, 5, -1, 11, 8, P.c3, P.c4, P.c2);
      R(c, P.white, 4, 9, 5, 3); R(c, P.white, 14, 10, 5, 3); R(c, P.white, 7, 1, 6, 3);
    }],
  },
  layout: {
    whiteboard: { x: 42, y: 8, w: 72, h: 30 },
    windows: [[8, 22], [160, 22]],
    wingWindows: [[-78, 22], [250, 22]],
    logo: { x: 130, y: 9 },
    props: [
      ['int_nf_desk', 40, 88],
      ['int_nf_plan', 146, 96],
      ['int_nf_cart', 22, 128],
      ['door_mat', 96, 148, 1],
    ],
    decor: [['int_tall_plant', 176, 142]], decorB: [['int_tall_plant', 176, 142]],
    spots: [[40, 72, 'down'], [132, 78, 'down'], [160, 78, 'down'], [140, 116, 'left']],
    extra: [[80, 68], [100, 68]],
    exec: { x: 124, y: 136, facing: 'left' }, teammate: { x: 66, y: 138, facing: 'right' },
    wing: [
      ['int_nf_desk', -44, 88], ['int_nf_cart', -72, 134], ['int_tall_plant', -16, 140],
      ['int_nf_shelf', 216, 56], ['int_nf_desk', 240, 104], ['int_nf_cart', 212, 136], ['plant_pot', 268, 142],
    ],
  },
};

// ================================================================ Bayline Life & Annuity, service hall (ins-service-01)
// A calm 1920s service hall for older policyholders: sea-green walls with cream deco fans, warm stone floor with a
// navy runner, seated service desks, wide armchairs, large-print signs, a sunburst clock, a lighthouse painting
// and an aquarium.
const BL_UP = mix(P.t3, P.c4, 0.55);
const BL = {
  look: 'healthcare',
  walls: { upper: BL_UP, upper2: BL_UP, wainTop: 29, wain: P.c3, wainL: P.c4, wainD: P.c2, rail: P.y1, railL: P.y2, base: P.t0 },
  floor(x, y) {
    // big warm stone tiles with a thin dark key at the corners
    const lx = x % 24, ly = y % 24;
    let col = (((x / 24) | 0) + ((y / 24) | 0)) & 1 ? mix(P.c3, P.c4, 0.55) : mix(P.c3, P.c4, 0.35);
    if (lx === 0 || ly === 0) col = P.c2;
    if (lx < 3 && ly < 3) col = P.t1;
    if (hash2(x >> 2, y >> 2) % 23 === 0) col = mix(col, P.c2, 0.3);
    return col;
  },
  rugs: [[82, 64, 28, 82, [P.u0, P.u1, P.y1]], [-80, 98, 64, 40, [P.t0, P.t1, P.y2]]],
  logo: 'plaque',
  whiteboard(c, K, wb) {
    // a big, plain large-print sign
    const { x, y, w, h } = wb;
    R(c, SH, x + 1, y + h, w, 1); R(c, INK, x, y, w, h); R(c, P.y1, x + 1, y + 1, w - 2, h - 2); R(c, P.u0, x + 2, y + 2, w - 4, h - 4);
    drawText(c, 'SERVICE', x + 4, y + 4, P.c4, 1); drawText(c, 'DESK', x + 4, y + 11, P.y2, 1);
    R(c, P.c4, x + w - 12, y + 12, 7, 1); R(c, P.c4, x + w - 7, y + 11, 1, 3); R(c, P.c4, x + w - 6, y + 12, 1, 1);
  },
  decor(c) {
    // cream art-deco fans on the sea-green wall
    repaint(c, [BL_UP], 6, 28, (x, y) => {
      const lx = x % 28, cy = 27, dx = lx - 14, dy = cy - y, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      if (r < 11 && dy >= 0) { if (Math.round(r) === 10 || Math.round(r) === 6) return mix(BL_UP, P.c4, 0.7); if ((Math.round(a * 10 / Math.PI) & 1) && r > 6) return mix(BL_UP, P.c4, 0.35); }
      return BL_UP;
    });
    // a sunburst clock
    for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; for (let r = 7; r < (k & 1 ? 10 : 12); r++) R(c, P.y1, Math.round(150 + Math.cos(a) * r), Math.round(18 + Math.sin(a) * r), 1, 1); }
    wallClock(c, 150, 18, 6, P.c4, P.y1);
    // the lighthouse painting
    art(c, 168, 9, 20, 26, P.y1, P.y2, (x, y, w, h) => {
      for (let yy = 0; yy < h; yy++) R(c, yy < h - 8 ? mix(P.u4, P.y3, yy / h * 0.6) : yy < h - 4 ? P.u2 : P.u1, x, y + yy, w, 1);
      R(c, P.white, x + 6, y + 6, 4, 10); R(c, P.r2, x + 6, y + 9, 4, 2); R(c, INK, x + 6, y + 4, 4, 2); R(c, P.y2, x + 7, y + 4, 2, 1);
      R(c, rgba(P.y3, 0.6), x + 10, y + 4, 6, 1); R(c, P.g2, x + 3, y + 15, 10, 3); R(c, P.white, x + 13, y + h - 7, 3, 1);
    });
    // the bay emblem: a wave under a sun
    disc(c, 22, 15, 6, (dx, dy, d) => (d > 5.2 ? INK : dy > 1 ? (Math.round(dx + dy * 2) % 3 === 0 ? P.white : P.u2) : P.y2));
    // large-print notices and a 'take your time' plate in the wings, deco sconces
    sign(c, -80, 11, 'PLEASE SIT', P.c4, P.u0); sign(c, -80, 22, 'WE WILL CALL', P.c4, P.u0);
    sign(c, 200, 12, 'NO RUSH', P.u0, P.c4);
    for (const x of [195, 266]) {
      // deco shell uplighters throwing light up the wall
      R(c, rgba(P.y3, 0.2), x - 5, 6, 13, 7); R(c, rgba(P.y3, 0.12), x - 3, 4, 9, 2);
      disc(c, x + 1.5, 12, 4, (dx, dy, d) => (dy < 0 ? null : d > 3.2 ? INK : dx < -0.5 ? P.y2 : P.y1));
      R(c, P.y3, x - 2, 12, 7, 1); R(c, INK, x - 3, 11, 9, 1); R(c, P.y0, x + 1, 15, 1, 1);
      pool(c, x + 1, 46, 12, 4, P.y3, 0.1);
    }
  },
  props: {
    bl_desk: [56, 30, (c) => {
      shadow(c, 0, 28, 56);
      // a low walnut desk with a deco inlay, so people can sit to talk
      box(c, 1, 14, 54, 14, P.w1, P.w2, P.w0);
      for (let k = 0; k < 5; k++) { R(c, P.y1, 28 - k * 3, 17 + k, 1, 1); R(c, P.y1, 28 + k * 3, 17 + k, 1, 1); } R(c, P.y1, 28, 17, 1, 8);
      R(c, P.w0, 4, 25, 48, 1);
      R(c, INK, 0, 9, 56, 6); R(c, P.w2, 1, 10, 54, 3); R(c, P.w3, 1, 10, 54, 1); R(c, P.y1, 1, 13, 54, 1);
      // lamp, large-print forms, a magnifier, tissues and a candy dish
      lampDesk(c, 3, 3, P.t1);
      R(c, INK, 14, 7, 12, 5); R(c, P.white, 15, 8, 10, 3); drawText(c, 'AA', 16, 8, P.s1); 
      disc(c, 31, 9, 2.4, (dx, dy, d) => (d > 1.6 ? INK : P.u4)); R(c, INK, 33, 11, 3, 1);
      R(c, INK, 38, 6, 7, 5); R(c, P.white, 39, 7, 5, 3); R(c, P.k1, 40, 5, 2, 2);
      R(c, INK, 47, 8, 7, 3); R(c, rgba(P.u4, 0.7), 48, 8, 5, 2); R(c, P.r3, 49, 8, 1, 1); R(c, P.y2, 51, 8, 1, 1);
    }],
    bl_arm: [20, 22, (c) => {
      shadow(c, 0, 20, 20);
      R(c, INK, 2, 0, 16, 13); R(c, P.t1, 3, 1, 14, 11); R(c, P.t2, 3, 1, 14, 1); R(c, P.t0, 16, 2, 1, 10);
      for (let x = 5; x < 16; x += 3) R(c, P.t0, x, 3, 1, 8);
      R(c, INK, 0, 7, 5, 11); R(c, INK, 15, 7, 5, 11); R(c, P.t2, 1, 8, 3, 9); R(c, P.t1, 16, 8, 3, 9); R(c, P.w2, 1, 8, 3, 1); R(c, P.w2, 16, 8, 3, 1);
      R(c, INK, 4, 11, 12, 6); R(c, P.t2, 5, 12, 10, 2); R(c, P.t1, 5, 14, 10, 2);
      R(c, INK, 2, 18, 2, 3); R(c, INK, 16, 18, 2, 3); R(c, P.w1, 2, 18, 1, 2); R(c, P.w1, 16, 18, 1, 2);
    }],
    bl_arm_back: [20, 18, (c) => {
      shadow(c, 0, 16, 20);
      R(c, INK, 3, 14, 2, 3); R(c, INK, 15, 14, 2, 3);
      R(c, INK, 2, 0, 16, 15); R(c, P.t1, 3, 1, 14, 13); R(c, P.t2, 3, 1, 14, 1); R(c, P.t0, 3, 12, 14, 2);
      R(c, INK, 0, 5, 4, 10); R(c, INK, 16, 5, 4, 10); R(c, P.t2, 1, 6, 2, 8); R(c, P.t0, 17, 6, 2, 8);
    }],
    bl_side: [14, 26, (c) => {
      shadow(c, 0, 24, 14);
      R(c, INK, 2, 14, 10, 10); R(c, P.w2, 3, 15, 8, 8); R(c, P.w3, 3, 15, 8, 1); R(c, P.y1, 6, 18, 2, 1);
      R(c, INK, 0, 11, 14, 4); R(c, P.w3, 1, 12, 12, 1);
      // a carafe of water, a glass and a little lamp
      R(c, INK, 1, 4, 5, 8); R(c, rgba(P.u4, 0.7), 2, 5, 3, 6); R(c, P.u3, 2, 8, 3, 3); R(c, INK, 2, 3, 3, 1);
      R(c, INK, 7, 7, 3, 4); R(c, rgba(P.u4, 0.7), 8, 8, 1, 2);
      R(c, INK, 9, 0, 5, 4); R(c, P.c4, 10, 1, 3, 2); R(c, INK, 11, 4, 1, 7);
    }],
    bl_aquarium: [34, 34, (c) => {
      shadow(c, 0, 32, 34);
      box(c, 1, 20, 32, 12, P.w1, P.w2, P.w0); R(c, P.y1, 2, 22, 30, 1);
      R(c, INK, 0, 2, 34, 19); R(c, P.u3, 1, 3, 32, 17); R(c, P.u4, 1, 3, 32, 2);
      for (let k = 0; k < 32; k++) R(c, (k % 5 === 0) ? P.c2 : P.c3, 1 + k, 18 + (k % 3 === 0 ? 0 : 1), 1, 2);
      for (const [x, h] of [[4, 8], [7, 11], [26, 9], [29, 6]]) for (let y = 0; y < h; y++) R(c, (y & 1) ? P.g2 : P.g3, x + Math.round(Math.sin(y / 2)), 18 - y, 1, 1);
      for (const [x, y, col] of [[12, 8, P.y1], [19, 12, P.r3], [22, 6, P.y2]]) { R(c, col, x, y, 3, 2); R(c, col, x - 1, y, 1, 1); R(c, col, x - 1, y + 1, 1, 1); R(c, INK, x + 2, y, 1, 1); }
      for (const [x, y] of [[16, 5], [17, 9], [16, 13]]) R(c, P.white, x, y, 1, 1);
      R(c, INK, 0, 0, 34, 3); R(c, P.s1, 1, 1, 32, 1);
    }],
    bl_canes: [10, 22, (c) => {
      shadow(c, 0, 20, 10);
      R(c, INK, 1, 10, 8, 10); R(c, P.y1, 2, 11, 6, 8); R(c, P.y2, 2, 11, 6, 1); R(c, P.y0, 2, 15, 6, 1);
      R(c, INK, 2, 1, 1, 10); R(c, P.w1, 1, 0, 3, 2); R(c, INK, 6, 3, 1, 8); R(c, INK, 5, 2, 3, 2); R(c, P.u1, 4, 4, 4, 6); R(c, P.u2, 4, 4, 1, 6);
    }],
  },
  layout: {
    whiteboard: { x: 60, y: 9, w: 46, h: 20 },
    windows: [[120, 22]],
    wingWindows: [[-24, 22], [238, 22]],
    logo: { x: 38, y: 11 },
    props: [
      ['int_bl_desk', 44, 88], ['int_bl_desk', 150, 88],
      ['int_bl_arm_back', 44, 108], ['int_bl_arm_back', 150, 108],
      ['int_bl_side', 18, 126],
      ['int_bl_canes', 128, 116],
      ['door_mat', 96, 148, 1],
    ],
    decor: [['int_tall_plant', 176, 142]], decorB: [['int_tall_plant', 176, 142]],
    spots: [[44, 72, 'down'], [150, 72, 'down'], [96, 58, 'down'], [32, 106, 'right']],
    extra: [[70, 66], [122, 66]],
    exec: { x: 126, y: 136, facing: 'left' }, teammate: { x: 66, y: 138, facing: 'right' },
    wing: [
      ['int_bl_arm', -66, 92], ['int_bl_side', -48, 90], ['int_bl_arm', -30, 92], ['int_bl_arm', -66, 128], ['int_bl_arm', -30, 128], ['int_bl_side', -48, 126],
      ['int_bl_aquarium', 236, 72], ['int_bl_arm', 212, 122], ['int_bl_side', 230, 120], ['int_bl_arm', 248, 122], ['int_tall_plant', 268, 142],
    ],
  },
};

// ================================================================ Corran & Vale LLP (legal-nda-01)
// A big corporate firm's deal room: slate walls over walnut slats, polished dark stone, bronze initials, a long
// glass-topped table laid out for a signing, black leather chairs, a credenza of deal tombstones and the countdown screen.
const CV_UP = mix(P.s0, P.u0, 0.3);
const CV = {
  look: 'insurance',
  walls: { upper: CV_UP, upper2: CV_UP, wainTop: 26, wain: P.w2, wainL: P.w3, wainD: P.w1, rail: P.y1, railL: P.y2, base: INK },
  floor(x, y) {
    // big polished dark stone slabs with a soft reflection band
    const lx = x % 32, ly = y % 32;
    let col = (((x >> 5) + (y >> 5)) & 1) ? mix(P.s1, P.s0, 0.5) : mix(P.s1, P.s0, 0.3);
    if (lx === 0 || ly === 0) col = mix(P.s0, INK, 0.4);
    if ((x + y * 2) % 61 < 3) col = mix(col, P.s2, 0.4);
    if (hash2(x, y) % 37 === 0) col = mix(col, P.s2, 0.5);
    return col;
  },
  rugs: [[36, 66, 120, 52, [mix(P.s1, P.u0, 0.3), P.s1, P.y1]]],
  logo: 'plaque',
  whiteboard(c, K, wb) {
    // the signing countdown: a timeline of the deal with today highlighted
    const { x, y, w, h } = wb;
    R(c, SH, x + 1, y + h, w, 1); R(c, INK, x, y, w, h); R(c, P.s0, x + 1, y + 1, w - 2, h - 2); R(c, P.u0, x + 2, y + 2, w - 4, h - 4);
    text(c, 'SIGNING 5PM', x + 4, y + 3, P.y2);
    R(c, P.s3, x + 4, y + 13, w - 8, 1);
    for (let k = 0; k < 5; k++) { const px = x + 4 + Math.round(k * (w - 9) / 4); R(c, k < 3 ? P.g3 : k === 3 ? P.y2 : P.s2, px, y + 11, 2, 5); }
    text(c, 'NDA', x + 4, y + h - 7, P.s4); text(c, 'SPA', x + w - 15, y + h - 7, P.s4);
  },
  decor(c) {
    // vertical walnut slats
    repaint(c, [P.w2], 27, 37, (x) => (x % 3 === 0 ? P.w1 : x % 3 === 1 ? P.w2 : mix(P.w2, P.w3, 0.5)));
    // bronze initials on the slate
    drawText(c, 'C&V', 12, 11, P.y0, 2); drawText(c, 'C&V', 11, 10, P.y2, 2);
    R(c, P.y1, 11, 22, 23, 1);
    // a framed skyline photograph and a second deal screen in the wing
    art(c, 128, 9, 40, 16, INK, P.s1, (x, y, w, h) => {
      for (let yy = 0; yy < h; yy++) R(c, mix(P.u3, P.k1, yy / h * 0.6), x, y + yy, w, 1);
      for (let k = 0; k < 9; k++) { const bh = 4 + (hash2(k, 3) % 9), bx = x + k * 4 + 1; R(c, P.u0, bx, y + h - bh, 4, bh); if (k % 2) R(c, P.y3, bx + 1, y + h - bh + 2, 1, 1); }
    });
    // glass offices in the wings: frosted bands across the glass, door handles
    for (const [x0, x1] of [[-82, -4], [196, 274]]) {
      R(c, rgba(P.u4, 0.2), x0, 8, x1 - x0, 32); R(c, rgba(P.white, 0.45), x0, 20, x1 - x0, 4); R(c, P.s3, x0, 8, x1 - x0, 1);
      for (let x = x0; x < x1; x += 26) R(c, P.s3, x, 8, 1, 32);
    }
    text(c, 'PARTNER', 206, 21, P.s1); text(c, 'LIBRARY', -72, 21, P.s1);
    for (const x of [-60, 112, 224]) { R(c, INK, x, 6, 7, 2); R(c, P.s4, x + 1, 6, 5, 1); pool(c, x + 3, 50, 16, 5, P.y3, 0.08); }
  },
  props: {
    cv_table: [100, 30, (c) => {
      R(c, SH, 4, 26, 92, 2); R(c, SH2, 6, 28, 88, 1);
      // chrome legs under a smoked glass top
      for (const lx of [6, 92]) { R(c, INK, lx, 14, 3, 13); R(c, P.s4, lx + 1, 15, 1, 11); }
      R(c, INK, 0, 4, 100, 12); R(c, mix(P.s1, P.u1, 0.3), 1, 5, 98, 9); R(c, P.s3, 1, 5, 98, 1); R(c, rgba(P.white, 0.25), 4, 7, 30, 1); R(c, rgba(P.white, 0.15), 50, 9, 20, 1);
      R(c, INK, 1, 14, 98, 1); R(c, P.s2, 1, 15, 98, 1);
      // signature binders with yellow sign-here flags, signing pages, water, a speakerphone
      for (const x of [6, 28, 58, 80]) { R(c, INK, x, 5, 12, 7); R(c, P.s0, x + 1, 6, 10, 5); R(c, P.white, x + 2, 6, 8, 4); R(c, P.s3, x + 3, 7, 5, 1); R(c, P.s3, x + 3, 9, 4, 1); R(c, P.y2, x + 10, 6, 2, 1); R(c, P.y2, x + 10, 8, 2, 1); R(c, P.u1, x + 7, 9, 2, 1); }
      for (const x of [21, 52, 74]) { R(c, INK, x, 2, 3, 7); R(c, rgba(P.u4, 0.75), x + 1, 3, 1, 5); }
      R(c, INK, 44, 6, 9, 5); R(c, P.s0, 45, 7, 7, 3); R(c, P.g4, 48, 7, 1, 1); R(c, INK, 47, 5, 3, 1);
      R(c, INK, 94, 6, 5, 6); R(c, P.s0, 95, 7, 3, 4); R(c, P.y1, 95, 7, 3, 1);
    }],
    cv_chair: [12, 18, (c) => {
      shadow(c, 0, 16, 12);
      R(c, INK, 1, 0, 10, 12); R(c, P.s0, 2, 1, 8, 10); R(c, P.s1, 2, 1, 8, 1); R(c, P.s1, 2, 1, 1, 9); for (let y = 3; y < 10; y += 2) R(c, INK, 3, y, 6, 1);
      R(c, INK, 0, 10, 12, 4); R(c, P.s1, 1, 11, 10, 1); R(c, P.s0, 1, 12, 10, 1);
      R(c, INK, 5, 14, 2, 2); R(c, INK, 1, 16, 10, 1); R(c, P.s4, 2, 16, 1, 1); R(c, P.s4, 9, 16, 1, 1);
    }],
    cv_chair_back: [12, 18, (c) => {
      shadow(c, 0, 16, 12);
      R(c, INK, 1, 0, 10, 13); R(c, P.s0, 2, 1, 8, 11); R(c, P.s1, 2, 1, 8, 1); R(c, P.s2, 2, 2, 1, 9);
      R(c, INK, 5, 13, 2, 3); R(c, INK, 1, 16, 10, 1); R(c, P.s4, 2, 16, 1, 1); R(c, P.s4, 9, 16, 1, 1);
    }],
    cv_credenza: [48, 30, (c) => {
      shadow(c, 0, 28, 48);
      box(c, 0, 14, 48, 14, P.w1, P.w2, P.w0); for (let x = 2; x < 46; x += 2) R(c, P.w0, x, 16, 1, 10); R(c, P.y1, 23, 17, 2, 8);
      R(c, INK, 0, 11, 48, 4); R(c, P.s0, 1, 12, 46, 2);
      // deal tombstones: lucite blocks with an engraved deal and a coloured insert
      for (let k = 0; k < 5; k++) { const x = 3 + k * 9, hh = 6 + (k % 3) * 2; R(c, INK, x, 12 - hh, 8, hh); R(c, rgba(P.u4, 0.55), x + 1, 13 - hh, 6, hh - 1); R(c, [P.y2, P.r3, P.u3, P.g3, P.k1][k], x + 2, 15 - hh, 4, 1); R(c, P.white, x + 2, 17 - hh, 3, 1); R(c, 'rgba(255,255,255,0.7)', x + 1, 13 - hh, 1, 2); }
    }],
    cv_plant: [12, 30, (c) => {
      shadow(c, 0, 28, 12);
      box(c, 1, 18, 10, 10, P.s0, P.s1, INK);
      for (const [x, h, col] of [[3, 16, P.g2], [5, 19, P.g1], [7, 15, P.g2], [9, 13, P.g1], [4, 11, P.g3]]) { R(c, INK, x - 1, 18 - h, 3, h); R(c, col, x, 19 - h, 1, h - 1); R(c, P.y2, x, 19 - h + 2, 1, 1); }
    }],
  },
  layout: {
    whiteboard: { x: 50, y: 8, w: 52, h: 24 },
    windows: [[106, 22], [170, 22]],
    wingWindows: [[-34, 22], [244, 22]],
    logo: { x: 13, y: 25 },
    props: [
      ['int_cv_table', 96, 96],
      ['int_cv_chair', 62, 80], ['int_cv_chair', 86, 80], ['int_cv_chair', 110, 80], ['int_cv_chair', 134, 80],
      ['int_cv_chair_back', 66, 114], ['int_cv_chair_back', 126, 114],
      ['int_cv_plant', 18, 70], ['int_cv_plant', 176, 70],
      ['door_mat', 96, 148, 1],
    ],
    decor: [['int_cv_plant', 20, 140], ['int_cv_plant', 174, 140]], decorB: [['int_cv_plant', 20, 140], ['int_cv_plant', 174, 140]],
    spots: [[74, 66, 'down'], [122, 66, 'down'], [98, 66, 'down'], [160, 108, 'left']],
    extra: [[46, 66], [146, 66]],
    exec: { x: 128, y: 136, facing: 'left' }, teammate: { x: 64, y: 138, facing: 'right' },
    wing: [
      ['int_tall_bookshelf', -64, 54], ['int_tall_bookshelf', -34, 54], ['int_cv_chair', -50, 110], ['int_cv_plant', -78, 140],
      ['int_cv_credenza', 236, 64], ['desk', 236, 110], ['int_cv_chair', 236, 94, 90], ['int_cv_plant', 268, 140],
    ],
  },
};

// ================================================================ Ashby Kerr LLP, litigation war room (legal-priv-01)
// A brownstone war room in trial mode: warm plaster over tall wood panelling, worn oak, an evidence wall with red
// string, a trial countdown, the war table under banker's boxes and takeout, and a privilege-review station.
const AK_UP = mix(P.c2, P.c3, 0.4);
const AK = {
  look: 'legal',
  walls: { upper: AK_UP, upper2: mix(AK_UP, P.c2, 0.5), wainTop: 24, wain: P.w1, wainL: P.w2, wainD: P.w0, rail: P.w3, railL: P.w4, base: P.w0 },
  floor(x, y) {
    const row = y >> 2, off = (row * 7) % 20, px = (x + off) % 20, plank = Math.floor((x + off) / 20) + row * 29;
    let col = [P.w1, mix(P.w1, P.w2, 0.4), mix(P.w1, P.w0, 0.25)][hash2(plank, 9) % 3];
    if ((y & 3) === 3) col = P.w0; else if ((y & 3) === 0) col = mix(col, P.w2, 0.3);
    if (px === 0) col = P.w0;
    if (hash2(x >> 2, y) % 47 === 0) col = mix(col, P.c1, 0.4);
    return col;
  },
  rugs: [[36, 70, 120, 44, [P.r0, mix(P.r1, P.c1, 0.4), P.c2]]],
  logo: 'plaque',
  whiteboard(c, K, wb) {
    // the evidence wall: photos, documents and exhibits joined with red string
    const { x, y, w, h } = wb;
    corkboard(c, x, y, w, h, 3, P.w1, 160);
    const pts = [];
    const items = [[0.08, 0.15, 'doc'], [0.3, 0.1, 'photo'], [0.55, 0.18, 'doc'], [0.78, 0.12, 'photo'], [0.15, 0.55, 'photo'], [0.42, 0.52, 'doc'], [0.66, 0.55, 'doc'], [0.86, 0.52, 'photo']];
    for (const [px, py, k] of items) {
      const qx = x + Math.round(w * px), qy = y + Math.round(h * py);
      R(c, SH2, qx + 1, qy + 1, 8, 9); R(c, P.white, qx, qy, 8, 9);
      if (k === 'photo') { R(c, P.s2, qx + 1, qy + 1, 6, 5); R(c, P.c2, qx + 3, qy + 2, 2, 2); } else for (let r = 0; r < 4; r++) R(c, P.s3, qx + 1, qy + 2 + r * 2, 6 - (r & 1), 1);
      R(c, P.r2, qx + 3, qy, 2, 1); pts.push([qx + 4, qy]);
    }
    const line = ([ax, ay], [bx, by]) => { const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)); for (let k = 0; k <= n; k++) R(c, P.r2, Math.round(ax + (bx - ax) * k / n), Math.round(ay + (by - ay) * k / n), 1, 1); };
    line(pts[0], pts[5]); line(pts[1], pts[5]); line(pts[5], pts[6]); line(pts[2], pts[6]); line(pts[3], pts[7]); line(pts[4], pts[5]);
    R(c, P.y3, x + w - 14, y + h - 9, 11, 6); text(c, '?', x + w - 10, y + h - 9, P.r1);
  },
  decor(c) {
    // a trial countdown and the court calendar
    R(c, INK, 132, 8, 30, 18); R(c, P.white, 133, 9, 28, 16); R(c, P.r2, 133, 9, 28, 5); text(c, 'TRIAL', 135, 9, P.white);
    drawText(c, '12', 137, 15, P.r1, 2); text(c, 'D', 154, 19, P.s1);
    art(c, 166, 8, 20, 18, P.w2, P.w3, (x, y, w, h) => { R(c, P.white, x, y, w, h); R(c, P.u1, x, y, w, 3); for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) R(c, (r * 5 + k) === 13 ? P.r2 : P.s4, x + 1 + k * 3, y + 5 + r * 3, 2, 2); });
    // a privilege log poster and a 'PRIVILEGED' stamp sheet in the right wing
    R(c, INK, 202, 10, 36, 13); R(c, P.c4, 203, 11, 34, 11); R(c, P.r2, 204, 12, 32, 9); R(c, P.c4, 205, 13, 30, 7); text(c, 'PRIV', 210, 14, P.r2);
    // iron lantern sconces and green banker's glow
    for (const x of [-72, 30, 116, 254]) { R(c, INK, x, 8, 5, 8); R(c, P.y2, x + 1, 9, 3, 5); R(c, P.y3, x + 1, 9, 1, 3); R(c, INK, x + 2, 16, 1, 3); pool(c, x + 2, 46, 12, 4, P.y3, 0.1); }
    // boxes have left scuffs on the floor; a dropped exhibit sticker
    R(c, P.y2, 140, 128, 3, 2); R(c, P.white, 52, 124, 4, 3); R(c, P.s3, 53, 125, 2, 1);
  },
  props: {
    ak_boxes: [30, 32, (c) => {
      shadow(c, 0, 30, 30);
      const bx = (x, y, tag) => { R(c, INK, x, y, 14, 10); R(c, P.c4, x + 1, y + 1, 12, 8); R(c, P.white, x + 1, y + 1, 12, 1); R(c, P.c2, x + 1, y + 3, 12, 1); R(c, INK, x + 5, y + 5, 4, 2); R(c, P.s0, x + 6, y + 5, 2, 1); R(c, tag, x + 2, y + 6, 2, 2); R(c, P.s3, x + 9, y + 6, 3, 1); };
      bx(1, 21, P.r2); bx(15, 21, P.g2); bx(1, 11, P.r2); bx(15, 11, P.y2); bx(8, 1, P.r2);
      R(c, P.r2, 3, 15, 10, 1);
    }],
    ak_table: [96, 34, (c) => {
      shadow(c, 0, 32, 96);
      for (const lx of [4, 88]) { R(c, INK, lx, 16, 4, 16); R(c, P.w0, lx + 1, 17, 2, 14); }
      R(c, INK, 0, 6, 96, 12); R(c, P.w1, 1, 7, 94, 8); R(c, P.w2, 1, 7, 94, 1); R(c, P.w0, 1, 15, 94, 2);
      // open laptops (backs), box lids full of exhibits, highlighters, takeout and too much coffee
      for (const x of [10, 60]) { R(c, INK, x, 0, 13, 8); R(c, P.s1, x + 1, 1, 11, 6); R(c, P.s2, x + 1, 1, 11, 1); R(c, P.white, x + 5, 3, 3, 2); }
      R(c, INK, 28, 6, 18, 8); R(c, P.c3, 29, 7, 16, 6); for (let k = 0; k < 4; k++) { R(c, P.white, 30 + k * 4, 5, 3, 7); R(c, [P.r2, P.y2, P.g3, P.u3][k], 30 + k * 4, 5, 3, 1); }
      papers(c, 76, 12, 8, 3); papers(c, 2, 13, 7, 2);
      for (const [x, col] of [[49, P.y2], [51, P.k0], [53, P.g3]]) R(c, col, x, 11, 1, 3);
      R(c, INK, 80, 4, 8, 6); R(c, P.white, 81, 5, 6, 4); R(c, P.r2, 82, 6, 4, 1); R(c, INK, 83, 3, 2, 1);
      cup(c, 25, 3); cup(c, 48, 3); cup(c, 89, 7); mug(c, 70, 7, P.r1);
    }],
    ak_review: [52, 34, (c) => {
      shadow(c, 0, 32, 52);
      deskTop(c, 0, 18, 52, 3, P.w2, P.w3, P.w1, P.w0, 8);
      // two screens facing us: the review queue with PRIV / NOT PRIV tags, and the document itself
      monitor(c, 4, 4, 22, 14, 'doc', P.r2, P.u0); monitor(c, 26, 4, 22, 14, 'queue', P.g3, P.u0);
      // red and green tags, a PRIV stamp and its ink pad, a stack of printouts
      for (let k = 0; k < 3; k++) { R(c, P.r2, 1, 2 + k * 3, 3, 2); R(c, P.g3, 48, 2 + k * 3, 3, 2); }
      R(c, INK, 18, 18, 6, 3); R(c, P.s0, 19, 19, 4, 1); R(c, INK, 26, 16, 4, 4); R(c, P.w1, 27, 16, 2, 2); R(c, P.r2, 26, 19, 4, 1);
      keyboard(c, 31, 19, 12); stackTall(c, 3, 20, 7, 4, P.white);
      chairBack(c, 21, 26, P.r1, P.r2);
    }],
    ak_cart: [24, 32, (c) => {
      shadow(c, 0, 30, 24);
      for (const lx of [1, 21]) { R(c, INK, lx, 4, 2, 24); R(c, P.s3, lx, 5, 1, 22); }
      disc(c, 4, 29, 2, (dx, dy, d) => (d > 1.2 ? INK : P.s2)); disc(c, 20, 29, 2, (dx, dy, d) => (d > 1.2 ? INK : P.s2));
      for (const y of [14, 26]) { R(c, INK, 0, y, 24, 2); R(c, P.s3, 1, y, 22, 1); }
      // redwelds standing in a row
      for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) { const x = 3 + k * 3, y = r ? 18 : 6; R(c, INK, x, y, 3, 8); R(c, mix(P.r1, P.w2, 0.4), x + 1, y + 1, 1, 7); R(c, P.white, x + 1, y + 2, 1, 1); }
    }],
    ak_coffee: [22, 28, (c) => {
      shadow(c, 0, 26, 22);
      box(c, 1, 14, 20, 12, P.w1, P.w2, P.w0); R(c, P.w0, 11, 16, 1, 8);
      R(c, INK, 0, 11, 22, 4); R(c, P.w2, 1, 12, 20, 1);
      // a big percolator, paper cups and a pizza box
      R(c, INK, 2, 0, 8, 12); R(c, P.s4, 3, 1, 6, 10); R(c, P.s5, 3, 1, 2, 9); R(c, P.r2, 4, 4, 2, 1); R(c, INK, 9, 5, 2, 2);
      for (let k = 0; k < 3; k++) cup(c, 12 + k * 3, 8 - (k & 1));
      R(c, INK, 11, 10, 11, 2); R(c, P.c3, 12, 10, 9, 1);
    }],
  },
  layout: {
    whiteboard: { x: 42, y: 8, w: 84, h: 30 },
    windows: [[4, 26, 'tall']],
    wingWindows: [[-46, 26, 'tall'], [246, 26, 'tall']],
    logo: { x: 168, y: 27 },
    props: [
      ['int_ak_table', 96, 98],
      ['int_ak_boxes', 22, 96], ['int_ak_boxes', 174, 74],
      ['int_ak_review', 156, 124],
      ['int_ak_cart', 20, 134],
      ['door_mat', 96, 148, 1],
    ],
    decor: [], decorB: [],
    spots: [[66, 80, 'down'], [96, 80, 'down'], [126, 80, 'down'], [156, 138, 'left']],
    extra: [[44, 72], [150, 70]],
    exec: { x: 128, y: 136, facing: 'left' }, teammate: { x: 64, y: 138, facing: 'right' },
    wing: [
      ['int_ak_boxes', -70, 66], ['int_ak_boxes', -40, 66], ['int_ak_boxes', -70, 140], ['int_ak_coffee', -18, 70], ['int_ak_cart', -40, 120],
      ['int_ak_review', 232, 90], ['int_ak_boxes', 264, 66], ['int_ak_boxes', 214, 140], ['int_ak_boxes', 262, 140],
    ],
  },
};

export const CITY_ROOMS = {
  'fs-onboard-01': LC,
  'fs-dispute-01': HV,
  'fs-wealth-01': PW,
  'fs-ap-01': TS,
  'gov-records-01': PC,
  'hc-refill-01': BW,
  'hc-priorauth-01': SHP,
  'hc-trials-01': HH,
  'hc-revcycle-01': RV,
  'ins-claims-00': MM,
  'ins-subro-01': GR,
  'ins-uw-01': NF,
  'ins-service-01': BL,
  'legal-nda-01': CV,
  'legal-priv-01': AK,
};
