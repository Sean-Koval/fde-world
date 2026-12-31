// The rooms inside the Spire, painted at twice the map's density from a floor plan (world/spirerooms.js): the floor and
// rug, the walls in the wing's own stone, brick or panelling, the lift, the stairs, the name plate or a landing's wall
// board, and holes where the windows are. What the windows show is one long picture behind the wall (paintView), so the
// skyline runs on from one window to the next; it sinks as you climb, and on the low floors it keeps the hour and season.
import { makeCanvas, hash2 as hash, shade, hexToRgb } from '../world/util.js';
import { textWidth } from '../world/pixelfont.js';
import { brush, noise } from './art-spire.js';
import { kit, WINGC } from './art-spire-items.js';
import { RW, RH, WALL, SIDE, FRONT, CX } from '../world/spirerooms.js';
const hash2 = (x, y) => hash(x, y) >>> 1;

const W = RW * 2, H = RH * 2, WL = WALL * 2, SD = SIDE * 2, FR = FRONT * 2, INK = '#1b1726';
const WY = { basics: [13, 50], evals: [11, 51], safety: [12, 50], scoping: [12, 50], design: [9, 50], cloud: [9, 52], summit: [8, 53] };  // window top and bottom, world units
export const windowSpan = style => WY[style];

// ------------------------------------------------------------------ the floor
function floor(b, th, style, n) {
  const { r } = b, A = th.floorA, B = th.floorB, y0 = WL, y1 = FR;
  if (style === 'basics' || style === 'scoping') {           // wide old boards, nailed, a knot here and there
    const bh = style === 'basics' ? 14 : 18;
    for (let y = y0, row = 0; y < y1; y += bh, row++) {
      let x = SD - (row * 53) % 90;
      while (x < W - SD) {
        const len = 70 + (hash2(x + 3 + n, row) % 4) * 22, q = hash2(x + n, row * 3), base = shade(q % 2 ? A : B, ((q >> 4) % 5 - 2) * 0.035);
        r(base, x, y, len, bh); r(shade(base, 0.13), x, y, len, 1); r(shade(base, -0.3), x, y + bh - 1, len, 1); r(shade(base, -0.4), x + len - 1, y, 1, bh);
        for (let i = 0; i < 3; i++) { const g = hash2(q + i, x); r(shade(base, i % 2 ? 0.06 : -0.1), x + 4 + g % Math.max(6, len - 34), y + 3 + (g >> 6) % (bh - 6), 10 + (g >> 10) % 18, 1); }
        if (q % 7 === 0) { b.ell(shade(base, -0.28), x + 20 + (q >> 8) % 30, y + bh / 2, 3, 2); r(shade(base, -0.42), x + 19 + (q >> 8) % 30, y + bh / 2, 2, 1); }
        r(shade(base, -0.45), x + 2, y + 3, 1, 1); r(shade(base, -0.45), x + 2, y + bh - 5, 1, 1);
        x += len;
      }
    }
  } else if (style === 'evals' || style === 'design') {      // herringbone, or square parquet with a pale inlay
    if (style === 'evals') {
      const S = 11, N = 4;                                    // four to a length, each laid against the next
      b.ctx.save(); b.ctx.beginPath(); b.ctx.rect(SD, y0, W - SD * 2, y1 - y0); b.ctx.clip();
      for (let cy = -N; cy * S < y1 - y0; cy++) for (let cx = -N; cx * S < W; cx++) {
        const k = ((cx - cy) % (2 * N) + 2 * N) % (2 * N), q = hash2(cx + 50, cy + 50), X = SD + cx * S, Y = y0 + cy * S;
        if (k === 0) { const c = shade(q % 2 ? A : B, ((q >> 3) % 5 - 2) * 0.045); r(shade(B, -0.4), X, Y, S * N, S); r(c, X, Y, S * N - 1, S - 1); r(shade(c, 0.16), X, Y, S * N - 1, 1); r(shade(c, -0.12), X + 6 + (q >> 6) % 18, Y + 4 + (q >> 12) % 4, 12, 1); }
        else if (k === 2 * N - 1) { const c = shade(q % 3 ? B : A, ((q >> 4) % 5 - 2) * 0.045 - 0.06); r(shade(B, -0.4), X, Y, S, S * N); r(c, X, Y, S - 1, S * N - 1); r(shade(c, 0.13), X, Y, 1, S * N - 1); r(shade(c, -0.12), X + 4 + (q >> 12) % 4, Y + 6 + (q >> 6) % 18, 1, 12); }
      }
      b.ctx.restore();
    } else for (let y = y0; y < y1; y += 48) for (let x = SD; x < W - SD; x += 48) {
      const flip = ((x - SD) / 48 + (y - y0) / 48) % 2;
      for (let k = 0; k < 6; k++) { const q = hash2(x + k, y + n), c = shade(k % 2 ? A : B, ((q % 5) - 2) * 0.03); if (flip) { r(c, x + k * 8, y, 8, 48); r(shade(c, -0.25), x + k * 8 + 7, y, 1, 48); } else { r(c, x, y + k * 8, 48, 8); r(shade(c, -0.25), x, y + k * 8 + 7, 48, 1); } }
      r(shade(B, -0.45), x, y, 48, 1); r(shade(B, -0.45), x, y, 1, 48); r('#cfb48a', x - 2, y - 2, 5, 5); r(shade(B, -0.35), x - 1, y - 1, 3, 3);
    }
  } else if (style === 'safety') {                            // big worn flags
    for (let y = y0, row = 0; y < y1; y += 36, row++) for (let x = SD - (row % 2) * 24 - (row * 7) % 11; x < W - SD; x += 48 + (row % 3) * 6) {
      const w = 48 + (row % 3) * 6, q = hash2(x, row + n), c = shade(q % 2 ? A : B, ((q >> 3) % 5 - 2) * 0.045);
      r(shade(B, -0.45), x, y, w, 36); r(c, x + 1, y + 1, w - 2, 34); r(shade(c, 0.13), x + 1, y + 1, w - 2, 2); r(shade(c, 0.08), x + 1, y + 1, 2, 34); r(shade(c, -0.14), x + 1, y + 32, w - 2, 3);
      for (let i = 0; i < 5; i++) { const g = hash2(q + i, y); r(shade(c, i % 2 ? -0.12 : 0.1), x + 4 + g % Math.max(4, w - 12), y + 5 + (g >> 7) % 24, 3, 1); } if (q % 6 === 0) b.line(shade(c, -0.3), x + 8, y + 6, x + 22, y + 22);
    }
  } else if (style === 'cloud') {                             // pale marble, veined, with small blue keystones
    for (let y = y0, row = 0; y < y1; y += 40, row++) for (let x = SD, col = 0; x < W - SD; x += 40, col++) {
      const q = hash2(col + n, row), c = (row + col) % 2 ? '#dfe4ee' : '#c3ccdb', s = (row + col) % 2 ? '#c3ccdb' : '#a9b4c8';
      r(c, x, y, 40, 40); r(shade(c, 0.45), x, y, 40, 1); r(shade(c, 0.3), x, y, 1, 40); r(shade(c, -0.12), x, y + 39, 40, 1); r(shade(c, -0.12), x + 39, y, 1, 40);
      let vx = x + q % 34, vy = y + 2; for (let i = 0; i < 18; i++) { r(s, vx, vy, 2, 1); vy += 2; vx += ((q >> (i % 14)) & 1) ? 1 : -1; if (vx < x + 2 || vx > x + 36) break; }
      if (row && col) { b.poly('#5d86bf', [[x, y - 5], [x + 5, y], [x, y + 5], [x - 5, y]]); b.poly('#8db4e0', [[x, y - 5], [x, y], [x - 5, y]]); }
    }
  } else {                                                    // the summit: dark polished slabs with stars let into them
    for (let y = y0, row = 0; y < y1; y += 44, row++) for (let x = SD - (row % 2) * 32, col = 0; x < W - SD; x += 64, col++) {
      const q = hash2(col + n * 3, row), c = shade(q % 2 ? A : B, ((q >> 3) % 5 - 2) * 0.05);
      r(shade(B, -0.45), x, y, 64, 44); r(c, x + 1, y + 1, 62, 42); r(shade(c, 0.16), x + 1, y + 1, 62, 1); r(shade(c, 0.1), x + 1, y + 1, 1, 42); r(shade(c, 0.07), x + 6, y + 5, 30, 2); r(shade(c, 0.07), x + 6, y + 9, 14, 1);
      if (q % 3 === 0) { const X = x + 14 + (q >> 5) % 36, Y = y + 12 + (q >> 9) % 20; r(th.trim, X, Y - 3, 1, 7); r(th.trim, X - 3, Y, 7, 1); r('#fff6c4', X, Y, 1, 1); } else if (q % 3 === 1) r('#8a7fae', x + 20 + (q >> 5) % 30, y + 20, 1, 1);
    }
  }
  // the wall's shade on the floor, in three steps
  for (const [h, a] of [[14, 0.2], [8, 0.16], [3, 0.18]]) r(`rgba(27,18,48,${a})`, SD, y0, W - SD * 2, h);
}

// ------------------------------------------------------------------ the rug
function rug(b, th, p, style, trim) {
  const g = p.rug, cx = g.x * 2, cy = g.y * 2, w = g.w * 2, h = g.h * 2, C = th.rug, T = trim || th.trim, { r, ell } = b, lo = shade(C, -0.3), hi = shade(C, 0.18);
  if (g.kind === 'round' || g.kind === 'oval' || g.kind === 'seal') {
    ell('rgba(27,18,48,0.35)', cx + 2, cy + 3, w / 2 + 2, h / 2 + 2); ell(lo, cx, cy, w / 2, h / 2); ell(T, cx, cy, w / 2 - 3, h / 2 - 3); ell(C, cx, cy, w / 2 - 6, h / 2 - 6); ell(hi, cx, cy, w / 2 - 16, h / 2 - 13); ell(C, cx, cy, w / 2 - 19, h / 2 - 15);
    const N = 18; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, X = cx + Math.cos(a) * (w / 2 - 11), Y = cy + Math.sin(a) * (h / 2 - 9.5); b.poly(i % 2 ? T : shade(C, 0.4), [[X, Y - 3], [X + 4, Y], [X, Y + 3], [X - 4, Y]]); }
    if (g.kind === 'seal') {                                   // a landing's seal: a ring, a compass star
      ell(T, cx, cy, 62, 38); ell(lo, cx, cy, 59, 36); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, R = i % 2 ? 26 : 50, a1 = a + 0.36, a0 = a - 0.36, f = 0.61; b.poly(i % 2 ? shade(T, -0.25) : T, [[cx, cy], [cx + Math.cos(a0) * 13, cy + Math.sin(a0) * 13 * f], [cx + Math.cos(a) * R, cy + Math.sin(a) * R * f]]); b.poly(i % 2 ? shade(T, -0.42) : shade(T, -0.28), [[cx, cy], [cx + Math.cos(a1) * 13, cy + Math.sin(a1) * 13 * f], [cx + Math.cos(a) * R, cy + Math.sin(a) * R * f]]); }
      ell(shade(T, 0.5), cx, cy, 5, 3);
    } else { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; b.poly(i % 2 ? T : hi, [[cx, cy], [cx + Math.cos(a - 0.4) * 16, cy + Math.sin(a - 0.4) * 11], [cx + Math.cos(a) * 30, cy + Math.sin(a) * 20], [cx + Math.cos(a + 0.4) * 16, cy + Math.sin(a + 0.4) * 11]]); } ell(shade(C, 0.5), cx, cy, 4, 3); }
    return;
  }
  const x = cx - w / 2, y = cy - h / 2;
  r('rgba(27,18,48,0.35)', x + 2, y + 3, w + 1, h); for (let i = 0; i < w; i += 4) { r(shade(T, -0.1), x + i, y - 5, 2, 5); r(shade(T, -0.1), x + i, y + h, 2, 5); }
  r(lo, x, y, w, h); r(C, x + 2, y + 2, w - 4, h - 4); r(T, x + 6, y + 6, w - 12, h - 12); r(lo, x + 8, y + 8, w - 16, h - 16); r(C, x + 9, y + 9, w - 18, h - 18);
  for (let yy = y + 22; yy < y + h - 12; yy += 26) for (let xx = x + 22 + (((yy - y - 22) / 26) % 2) * 13; xx < x + w - 14; xx += 26) { b.poly(hi, [[xx, yy - 7], [xx + 7, yy], [xx, yy + 7], [xx - 7, yy]]); b.poly(lo, [[xx, yy - 4], [xx + 4, yy], [xx, yy + 4], [xx - 4, yy]]); r(T, xx - 1, yy - 1, 2, 2); }
  for (let i = 0; i < w - 20; i += 8) { r(hi, x + 12 + i, y + 3, 4, 2); r(hi, x + 12 + i, y + h - 5, 4, 2); }
}

// ------------------------------------------------------------------ walls
function wallFace(b, th, style, n) {
  const { r } = b, A = th.wall, D = th.wallDark, T = th.trim, top = 12;
  r(INK, 0, 0, W, top); r(shade(D, -0.35), 0, 4, W, top - 4);
  if (style === 'basics') {                                   // limewash over stone, timber posts, a wainscot
    r(shade(A, 0.16), 0, top, W, WL - top);
    for (let i = 0; i < 90; i++) { const q = hash2(i, n), x = q % W, y = top + (q >> 10) % 60; r(shade(A, i % 2 ? 0.24 : 0.06), x, y, 6 + (q >> 5) % 12, 1); }
    for (let i = 0; i < 12; i++) { const q = hash2(i * 3, n + 9), x = q % W, y = top + 12 + (q >> 10) % 40; for (const [dx, dy, w] of [[0, 0, 16], [18, 0, 12], [-8, 9, 18], [12, 9, 14]]) { r(shade(D, 0.1), x + dx, y + dy, w, 8); r(shade(D, 0.28), x + dx, y + dy, w, 1); r(shade(D, -0.2), x + dx, y + dy + 7, w, 1); } }
    r(D, 0, 84, W, 40); for (let x = 0; x < W; x += 20) { r(shade(D, -0.3), x, 88, 1, 32); r(shade(D, 0.14), x + 1, 88, 1, 32); }
    r(shade(D, 0.3), 0, 82, W, 5); r(shade(D, 0.5), 0, 82, W, 1); r(shade(D, -0.35), 0, 87, W, 1);
    for (let x = 0; x < W; x += 116) { r(shade(D, -0.15), x, top, 12, 72); r(shade(D, 0.2), x, top, 2, 72); r(shade(D, -0.4), x + 11, top, 1, 72); }
    r(shade(D, -0.1), 0, top, W, 9); r(shade(D, 0.25), 0, top, W, 1); r(shade(D, -0.45), 0, top + 8, W, 1);
  } else if (style === 'evals') {                             // green panelling with a gilt line
    r(A, 0, top, W, WL - top); for (let x = 6; x < W; x += 58) { r(shade(A, -0.3), x, 22, 50, 54); r(shade(A, 0.18), x + 2, 24, 48, 52); r(shade(A, 0.03), x + 3, 25, 46, 50); r(shade(T, -0.2), x + 7, 29, 38, 1); r(shade(T, -0.2), x + 7, 70, 38, 1); r(shade(T, -0.2), x + 7, 29, 1, 42); r(shade(T, -0.2), x + 44, 29, 1, 42); r(D, x, 90, 50, 26); r(shade(D, 0.18), x + 2, 92, 48, 24); r(shade(D, 0.05), x + 3, 93, 46, 22); }
    r(shade(A, 0.3), 0, 80, W, 5); r(T, 0, 81, W, 2); r(shade(D, -0.4), 0, 85, W, 2); r(shade(A, 0.25), 0, top, W, 5); r(T, 0, top + 5, W, 1); for (let x = 2; x < W; x += 8) r(shade(A, -0.2), x, top + 7, 5, 4);
  } else if (style === 'safety') {                            // dressed stone with an iron band
    for (let y = top, row = 0; y < WL; y += 16, row++) for (let x = -(row % 2) * 18; x < W; x += 36) { const q = hash2(x, row + n), c = shade(q % 3 ? A : D, ((q >> 3) % 5 - 2) * 0.05); r(shade(D, -0.4), x, y, 36, 16); r(c, x + 1, y + 1, 34, 14); r(shade(c, 0.16), x + 1, y + 1, 34, 1); r(shade(c, 0.1), x + 1, y + 1, 1, 14); r(shade(c, -0.18), x + 1, y + 13, 34, 2); if (q % 4 === 0) r(shade(c, -0.15), x + 8 + (q >> 6) % 16, y + 5, 6, 1); }
    r('#26283a', 0, 82, W, 8); r('#767c94', 0, 82, W, 1); r('#3b3d52', 0, 84, W, 4); for (let x = 9; x < W; x += 24) { r('#9da2b6', x, 85, 3, 2); r('#26283a', x, 87, 3, 1); }
    for (let x = 116; x < W - 60; x += 180) { r(shade(D, -0.15), x, top, 18, WL - top); r(shade(A, 0.18), x, top, 3, WL - top); r(shade(D, -0.45), x + 16, top, 2, WL - top); }
  } else if (style === 'scoping') {                           // painted brick, a pin rail, a pale skirting
    for (let y = top, row = 0; y < WL - 8; y += 8, row++) for (let x = -(row % 2) * 9; x < W; x += 18) { const q = hash2(x, row * 3 + n), c = shade(A, ((q % 7) - 3) * 0.03); r(shade(D, -0.05), x, y, 18, 8); r(c, x, y, 17, 7); r(shade(c, 0.14), x, y, 17, 1); if (q % 23 === 0) { r('#a8705a', x, y, 17, 7); r('#c08a70', x, y, 17, 1); } }
    r('#874f3a', 0, 84, W, 6); r('#b37548', 0, 84, W, 2); for (let x = 14; x < W; x += 30) r('#f5c85a', x, 87, 2, 2); r(D, 0, 90, W, WL - 98); for (let x = 0; x < W; x += 26) r(shade(D, -0.18), x, 90, 1, WL - 98); r(shade(D, 0.2), 0, 90, W, 1);
    r('#874f3a', 0, top, W, 8); r('#b37548', 0, top, W, 1); for (let x = 40; x < W; x += 104) { r('#6d3f2e', x, top + 8, 10, 6); }
  } else if (style === 'design') {                            // blueprint paper: a fine grid, steel fins
    r(A, 0, top, W, WL - top); for (let x = 0; x < W; x += 12) r(shade(A, x % 60 ? 0.06 : 0.16), x, top, 1, 74); for (let y = top; y < 84; y += 12) r(shade(A, 0.08), 0, y, W, 1);
    r(D, 0, 86, W, WL - 86); r(shade(D, 0.22), 0, 86, W, 1); for (let x = 10; x < W; x += 74) { r(shade(D, -0.25), x, 92, 64, 24); r(shade(D, 0.12), x + 2, 94, 62, 22); r(D, x + 3, 95, 60, 20); }
    r(T, 0, 83, W, 2); r(shade(T, -0.35), 0, 85, W, 1); for (let x = 4; x < W; x += 148) { r('#767c94', x, top, 6, 71); r('#c4c7d3', x, top, 1, 71); r('#4a4e64', x + 5, top, 1, 71); } r('#767c94', 0, top, W, 5); r('#c4c7d3', 0, top, W, 1);
  } else if (style === 'cloud') {                             // white plaster, flat columns with gold capitals
    r('#e3e9f2', 0, top, W, WL - top); for (let i = 0; i < 60; i++) { const q = hash2(i, n + 4); r('#d6deea', q % W, top + 6 + (q >> 10) % 62, 14 + (q >> 5) % 20, 1); }
    r('#c3ccdb', 0, 88, W, WL - 88); for (let x = 12; x < W; x += 60) { r('#a9b4c8', x, 94, 48, 20); r('#eef2f8', x + 2, 96, 46, 18); r('#d3dbe8', x + 3, 97, 44, 16); }
    r('#fbf7ef', 0, 82, W, 5); r(T, 0, 84, W, 1); r('#a9b4c8', 0, 87, W, 1); r('#fbf7ef', 0, top, W, 6); r('#e8c46a', 0, top + 6, W, 2); r('#b9c4d6', 0, top + 8, W, 1); for (let x = 3; x < W; x += 10) r('#c9d4e3', x, top + 2, 5, 3);
    for (let x = 122; x < W - 100; x += 172) { r('#fbf7ef', x, top + 9, 16, 74); r('#ffffff', x, top + 9, 3, 74); r('#b9c4d6', x + 13, top + 9, 3, 74); r('#d3dbe8', x + 6, top + 18, 1, 62); r('#d3dbe8', x + 9, top + 18, 1, 62); r('#e8c46a', x - 2, top + 9, 20, 5); r('#fbe9a6', x - 2, top + 9, 20, 1); }
  } else {                                                    // the summit: dark stone, gold ribs meeting overhead
    for (let y = top, row = 0; y < WL; y += 24, row++) for (let x = -(row % 2) * 28; x < W; x += 56) { const q = hash2(x, row + n), c = shade(A, ((q % 5) - 2) * 0.05); r(shade(D, -0.4), x, y, 56, 24); r(c, x + 1, y + 1, 54, 22); r(shade(c, 0.14), x + 1, y + 1, 54, 1); r(shade(c, 0.05), x + 8, y + 6, 20, 1); if (q % 4 === 0) { r(T, x + 20 + (q >> 5) % 20, y + 10, 2, 2); } }
    r(D, 0, 90, W, WL - 90); r(T, 0, 88, W, 2); r(shade(T, -0.4), 0, 90, W, 1); for (let x = 8; x < W; x += 36) { b.poly(shade(T, -0.35), [[x, 118], [x + 14, 98], [x + 28, 118]]); b.poly(D, [[x + 4, 118], [x + 14, 103], [x + 24, 118]]); }
    for (let x = 58; x < W; x += 162) { r(shade(T, -0.45), x, top, 9, 76); r(shade(T, -0.1), x, top, 3, 76); r(shade(T, 0.4), x, top, 1, 76); r(T, x - 3, top + 74, 15, 4); } r(shade(T, -0.1), 0, top, W, 4); r(shade(T, 0.4), 0, top, W, 1);
  }
  r(shade(D, -0.55), 0, WL - 8, W, 8); r(shade(D, -0.2), 0, WL - 8, W, 1); r(INK, 0, WL - 1, W, 1);
}

// Window: the hole and its frame. Returns nothing; the view is another picture behind this one.
function windowAt(b, x, w, style, th) {
  const { r, ctx } = b, [t, bt] = WY[style], y = t * 2, h = (bt - t) * 2; x *= 2; w *= 2;
  const arched = { basics: 16, safety: 26, cloud: 1e3 }[style] || 0, rad = Math.min(arched, w / 2);
  // rows of glass: [y, inset]
  const rows = []; for (let i = 0; i < h; i++) { const inset = i < rad * 0.8 ? Math.round(w / 2 - Math.sqrt(Math.max(0, 1 - ((rad * 0.8 - i) / (rad * 0.8)) ** 2)) * rad - (w / 2 - rad)) : 0; rows.push(inset); }
  const F = { basics: ['#ddd0b8', '#9a8578', '#6e5c55'], evals: ['#fbf7ef', '#ddd0b8', '#9a8578'], safety: ['#9da2b6', '#5d6078', '#3b3d52'], scoping: ['#767c94', '#4a4e64', '#2e3044'], design: ['#e6e7ec', '#9da2b6', '#5a6076'], cloud: ['#ffffff', '#e8c46a', '#b08a3e'], summit: ['#fbe9a6', '#d9a63c', '#7a5426'] }[style], m = style === 'design' || style === 'scoping' ? 3 : 5;
  rows.forEach((q, i) => { r(INK, x + q - m - 1, y + i, w - q * 2 + m * 2 + 2, 1); }); r(INK, x + rows[0] - m, y - m - 1, w - rows[0] * 2 + m * 2, m + 1);
  rows.forEach((q, i) => { r(F[1], x + q - m, y + i, w - q * 2 + m * 2, 1); r(F[0], x + q - m, y + i, 1, 1); r(F[2], x + w - q + m - 1, y + i, 1, 1); }); r(F[0], x + rows[0] - m + 1, y - m, w - rows[0] * 2 + m * 2 - 2, 1); r(F[1], x + rows[0] - m + 1, y - m + 1, w - rows[0] * 2 + m * 2 - 2, m - 1);
  rows.forEach((q, i) => ctx.clearRect(x + q, y + i, w - q * 2, 1));
  // bars
  const bar = (X, Y, ww, hh) => { r(F[2], X, Y, ww, hh); r(F[1], X, Y, ww > hh ? ww : 1, ww > hh ? 1 : hh); };
  if (style === 'basics') { bar(x + w / 2 - 2, y, 4, h); bar(x, y + h * 0.42, w, 3); }
  else if (style === 'evals') { for (let i = 1; i < 3; i++) bar(x + i * w / 3 - 1, y, 3, h); bar(x, y + h * 0.33, w, 3); bar(x, y + h * 0.66, w, 3); }
  else if (style === 'safety') { bar(x + w / 2 - 3, y, 6, h); for (let i = 1; i < 5; i++) r('rgba(27,23,38,0.7)', x, y + i * h / 5, w, 1); }
  else if (style === 'scoping') { for (let X = 18; X < w - 6; X += 18) bar(x + X, y, 2, h); for (let Y = 19; Y < h - 4; Y += 19) bar(x, y + Y, w, 2); }
  else if (style === 'design') { bar(x + Math.round(w * 0.38), y, 3, h); bar(x + Math.round(w * 0.38), y + h * 0.7, w * 0.62, 3); }
  else if (style === 'cloud') { bar(x + w / 2 - 2, y, 4, h); bar(x, y + h * 0.45, w, 3); }
  else { bar(x + w / 2 - 1, y, 3, h); }
  // a glint, a sill
  r('rgba(255,255,255,0.28)', x + 6 + rows[8], y + 10, 3, 16); r('rgba(255,255,255,0.18)', x + 11 + rows[8], y + 8, 2, 11);
  r(INK, x - m - 5, y + h, w + m * 2 + 10, 8); r(F[0], x - m - 4, y + h, w + m * 2 + 8, 2); r(F[1], x - m - 4, y + h + 2, w + m * 2 + 8, 3); r(F[2], x - m - 4, y + h + 5, w + m * 2 + 8, 2);
  if (style === 'evals' || style === 'basics') { const C = WINGC[style].cloth; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const X = s < 0 ? x - 10 + i : x + w + 1 + i; r(C[i % 3], X, y - 2, 1, h - 2 - (i % 4)); } r('#874f3a', x - 14, y - 7, w + 28, 3); r('#dba36a', x - 14, y - 7, w + 28, 1); r('#f5c85a', x - 17, y - 8, 4, 5); r('#f5c85a', x + w + 13, y - 8, 4, 5); }
}

function plate(b, p, th, f, n) {
  const l1 = `FLOOR ${n}`, l2 = f.name.toUpperCase(), { r } = b, pw = Math.max(textWidth(l1), textWidth(l2)) * 2 + 24, x = Math.round(p.plate.x * 2 - pw / 2), y = 22, T = th.trim;
  r('#767c94', x + 16, 14, 2, 8); r('#767c94', x + pw - 18, 14, 2, 8);
  r(INK, x - 2, y - 2, pw + 4, 44); r(shade(T, -0.35), x - 1, y - 1, pw + 2, 42); r(T, x - 1, y - 1, pw + 2, 2); r('#23243a', x + 2, y + 2, pw - 4, 36); r('#2f3150', x + 2, y + 2, pw - 4, 2);
  for (const [X, Y] of [[x + 5, y + 5], [x + pw - 8, y + 5], [x + 5, y + 33], [x + pw - 8, y + 33]]) r(T, X, Y, 3, 2);
  b.text(l1, Math.round(p.plate.x * 2 - textWidth(l1)), y + 8, T, 2); b.text(l2, Math.round(p.plate.x * 2 - textWidth(l2)), y + 23, '#fbf7ef', 2);
}
// A landing's wall board: a dark glass wall in a steel frame, the floor's name along its top. What moves on it is drawn
// by zone-spire.js inside boardRect().
export function boardRect(p) { const w = p.wall.find(q => q.kind === 'board'); return { x: w.x + 4, y: 21, w: w.w - 8, h: 32 }; }
function board(b, p, th, f, n) {
  const w = p.wall.find(q => q.kind === 'board'), { r } = b, x = w.x * 2, ww = w.w * 2, y = 14, h = 98, T = th.trim;
  r(INK, x - 2, y - 2, ww + 4, h + 4); r('#767c94', x - 1, y - 1, ww + 2, h + 2); r('#c4c7d3', x - 1, y - 1, ww + 2, 1); r('#4a4e64', x, y, ww, h); r('#3b3d52', x + 3, y + 3, ww - 6, h - 6);
  const l = `FLOOR ${n}  ${f.name.toUpperCase()}`; r('#23243a', x + 6, y + 5, ww - 12, 18); r(T, x + 6, y + 22, ww - 12, 1); b.text(l, Math.round(x + ww / 2 - textWidth(l)), y + 9, '#fbf7ef', 2);
  for (const [i, c] of [[0, '#8fdcc3'], [1, '#f5c85a'], [2, '#dc6b4e']]) r(c, x + ww - 36 + i * 9, y + 11, 5, 5);
  const q = boardRect(p); r('#0d1524', q.x * 2 - 1, q.y * 2 - 1, q.w * 2 + 2, q.h * 2 + 2); for (let X = 0; X < q.w * 2; X += 16) r('#16243a', q.x * 2 + X, q.y * 2, 1, q.h * 2); for (let Y = 0; Y < q.h * 2; Y += 16) r('#16243a', q.x * 2, q.y * 2 + Y, q.w * 2, 1);
  for (const X of [x + 30, x + ww - 34]) { r('#4a4e64', X, 0, 4, 12); }
}

function lift(b, p, th, style, n) {
  const { r } = b, x = p.lift.x0 * 2, w = (p.lift.x1 - p.lift.x0) * 2, y = 20, M = style === 'cloud' || style === 'summit' ? ['#fbe9a6', '#d9a63c', '#8a5a2c'] : ['#c4c7d3', '#767c94', '#3b3d52'];
  r(INK, x - 2, y - 2, w + 4, WL - y + 2); r(M[1], x, y, w, WL - y); r(M[0], x, y, w, 2); r(M[0], x, y, 2, WL - y); r(M[2], x + w - 3, y, 3, WL - y);
  r(INK, x + 8, y + 20, w - 16, WL - y - 20); const dw = w / 2 - 9;
  for (const X of [x + 9, x + w / 2]) { r('#a7adc4', X, y + 21, dw - 1, WL - y - 22); r('#d4d8e6', X, y + 21, 2, WL - y - 22); r('#7a7f98', X + dw - 4, y + 21, 3, WL - y - 22); r('#8f95ae', X + 7, y + 28, dw - 15, 34); r('#c0c5d8', X + 7, y + 28, dw - 15, 1); r('#8f95ae', X + 7, y + 68, dw - 15, 28); r('#c0c5d8', X + 7, y + 68, dw - 15, 1); }
  const s = String(n), tw = textWidth(s) * 2; r(INK, x + w / 2 - tw / 2 - 7, y + 3, tw + 14, 15); r('#2a1420', x + w / 2 - tw / 2 - 6, y + 4, tw + 12, 13); b.text(s, Math.round(x + w / 2 - tw / 2), y + 6, '#ff9a5e', 2);
  const px = p.mirror ? x - 14 : x + w + 5; r(INK, px, 66, 10, 20); r('#ddd0b8', px + 1, 67, 8, 18); r('#dc6b4e', px + 3, 70, 4, 4); r('#6db1dc', px + 3, 78, 4, 4);
  r(M[2], x + 10, WL - 2, w - 20, 2);
}
function stairsUp(b, p, th, style, top) {
  const { r, ctx } = b, u = p.up, x = u.x0 * 2, w = (u.x1 - u.x0) * 2, y = u.y0 * 2;
  r(INK, x - 5, y - 5, w + 10, WL - y + 5);
  if (top) { ctx.clearRect(x, y, w, WL - y - 12); r(th.trim, x - 3, y - 3, w + 6, 3); r(th.trim, x - 3, y, 3, WL - y); r(shade(th.trim, -0.3), x + w, y, 3, WL - y); r(th.trim, x, WL - 14, w, 4); r(shade(th.trim, -0.4), x, WL - 10, w, 8); for (let X = x + 6; X < x + w; X += 10) r(th.trim, X, WL - 40, 2, 28); r('#fbe9a6', x, WL - 42, w, 3); b.text('TOP', Math.round(x + w / 2 - textWidth('TOP')), y + 6, '#fbe9a6', 2); return; }
  const A = style === 'cloud' ? '#dfe4ee' : style === 'summit' ? '#6a5f8e' : th.floorA, steps = 9, sh = (WL - y) / steps;
  for (let i = 0; i < steps; i++) { const Y = WL - (i + 1) * sh, k = 1 - i / steps * 0.62, c = shade(A, k - 1 + 0.12), in_ = i * 1.6; r(shade(A, -0.72), x, Y, w, sh); r(shade(c, -0.22), x + in_, Y + 5, w - in_ * 2, sh - 5); r(c, x + in_, Y, w - in_ * 2, 5); r(shade(c, 0.25), x + in_, Y, w - in_ * 2, 1); r(shade(th.rug, -(i / steps) * 0.55), x + w / 2 - 20 + in_ * 0.6, Y, 40 - in_ * 1.2, sh); r(shade(th.rug, 0.16 - (i / steps) * 0.5), x + w / 2 - 20 + in_ * 0.6, Y, 40 - in_ * 1.2, 2); }
  const T = th.trim; for (const X of [x - 3, x + w - 3]) { r(shade(th.wallDark, -0.4), X, y - 3, 6, WL - y + 3); r(T, X, y - 3, 2, WL - y + 3); r(INK, X - 1, WL - 18, 8, 18); r(T, X, WL - 17, 6, 16); r(shade(T, 0.4), X, WL - 17, 2, 16); b.ell(T, X + 3, WL - 20, 4, 4); }
  r(T, x - 5, y - 6, w + 10, 3); r(shade(T, 0.4), x - 5, y - 6, w + 10, 1);
}
function well(b, p, th, style) {
  const { r } = b, w = p.well, x = w.x0 * 2, ww = (w.x1 - w.x0) * 2, y = w.y0 * 2, T = th.trim, A = style === 'cloud' ? '#dfe4ee' : style === 'summit' ? '#6a5f8e' : th.floorA, steps = 7, sh = (FR - y) / steps;
  r(INK, x - 4, y - 4, ww + 8, FR - y + 4);
  for (let i = 0; i < steps; i++) { const c = shade(A, 0.06 - i * 0.105), Y = y + i * sh; r(c, x, Y, ww, sh); r(shade(c, 0.22), x, Y, ww, 2); r(shade(c, -0.35), x, Y + sh - 3, ww, 3); r(shade(th.rug, -i * 0.1), x + ww / 2 - 18, Y, 36, sh - 3); }
  // the railing: the back rail stands in front of the well, the open side faces the room
  const rx = p.mirror ? x - 8 : x + ww + 2;
  r(INK, x - 9, y - 26, ww + 18, 7); r(T, x - 8, y - 25, ww + 16, 4); r(shade(T, 0.4), x - 8, y - 25, ww + 16, 1); r(shade(T, -0.4), x - 8, y - 22, ww + 16, 1);
  for (let X = x - 5; X < x + ww + 5; X += 9) { r(INK, X - 1, y - 19, 4, 20); r(shade(T, -0.15), X, y - 19, 2, 19); }
  r(INK, rx - 1, y - 22, 8, FR - y + 22); r(T, rx, y - 22, 5, FR - y + 20); r(shade(T, 0.4), rx, y - 22, 1, FR - y + 20); for (let Y = y - 6; Y < FR - 6; Y += 12) r(shade(T, -0.45), rx + 1, Y, 4, 2);
}

// the side and front walls seen from above, and the masses that give the room its shape
function shell(b, p, th, style) {
  const { r } = b, n = p.n, top = style === 'cloud' ? '#9fabc0' : style === 'summit' ? '#1f1836' : shade(th.wallDark, -0.38), hi = shade(top, 0.22), T = th.trim;
  const grain = (x, y, w, h) => { for (let i = 0; i < w * h / 260; i++) { const q = hash2(i, x + y); r(shade(top, i % 2 ? 0.08 : -0.12), x + q % Math.max(1, w - 6), y + (q >> 9) % Math.max(1, h - 2), 6, 1); } };
  r(INK, 0, 0, SD, H); r(top, 3, 8, SD - 6, H - 10); grain(3, 8, SD - 6, H - 10); r(hi, SD - 4, WL, 1, FR - WL); r(INK, W - SD, 0, SD, H); r(top, W - SD + 3, 8, SD - 6, H - 10); grain(W - SD + 3, 8, SD - 6, H - 10); r(shade(top, -0.3), W - SD + 3, WL, 1, FR - WL);
  r(INK, 0, FR, W, H - FR); r(top, 3, FR + 3, W - 6, H - FR - 6); grain(3, FR + 3, W - 6, H - FR - 6); r(T, SD, FR, W - SD * 2, 2); r(shade(T, -0.4), SD, FR + 2, W - SD * 2, 1);
  // soft shade along the side walls
  r('rgba(27,18,48,0.2)', SD, WL, 6, FR - WL); r('rgba(27,18,48,0.1)', SD + 6, WL, 6, FR - WL);
  for (const m of p.mass) {
    const q = m.pts.map(([x, y]) => [x * 2, y * 2]); b.poly('rgba(27,18,48,0.22)', q.map(([x, y]) => [x + (p.mirror ? 9 : -7), y - 3])); b.poly(INK, q.map(([x, y]) => [x, y - 1])); b.poly(top, q.map(([x, y]) => [x + (x > W / 2 ? 4 : -4) * (x > SD + 4 && x < W - SD - 4 ? 1 : 0), y + 4]));
    const N = q.length - 1; for (let i = 0; i < N - (m.box ? 0 : 1) + (m.box ? 1 : 0); i++) { const a = q[i], d = q[(i + 1) % q.length]; if ((a[1] >= FR && d[1] >= FR) || (a[0] === d[0] && (a[0] <= SD || a[0] >= W - SD))) continue; b.line(T, a[0], a[1] - 2, d[0], d[1] - 2, 3); b.line(shade(T, -0.42), a[0], a[1] + 1, d[0], d[1] + 1, 2); }
  }
  if (n === 1) {                                              // the front door: a gap, a mat, daylight coming in
    const x = p.gap.x0 * 2, w = (p.gap.x1 - p.gap.x0) * 2; r(shade(th.floorA, 0.05), x, FR, w, H - FR); for (let i = 0; i < 3; i++) r(`rgba(255,236,170,${0.16 - i * 0.04})`, x - i * 6, FR - 26 - i * 12, w + i * 12, 26 + i * 12);
    for (const X of [x - 5, x + w]) { r(INK, X - 1, FR - 4, 7, H - FR + 4); r('#874f3a', X, FR - 3, 5, H - FR + 3); r('#dba36a', X, FR - 3, 1, H - FR + 3); }
    r(INK, x + 6, FR - 22, w - 12, 20); r('#874f3a', x + 7, FR - 21, w - 14, 18); r('#b37548', x + 9, FR - 19, w - 18, 14); b.text('SPIRE', Math.round(x + w / 2 - textWidth('SPIRE') / 2), FR - 15, '#5c3830');
  }
}
function sconce(b, x, y, T) { const { r } = b; x *= 2; y *= 2; r(INK, x - 5, y + 2, 11, 5); r(T, x - 4, y + 3, 9, 3); r(INK, x - 2, y + 6, 5, 10); r(shade(T, -0.3), x - 1, y + 6, 3, 9); r(INK, x - 5, y - 11, 11, 14); r('#ffd77a', x - 4, y - 10, 9, 12); r('#fff6c4', x - 2, y - 8, 4, 8); r(T, x - 5, y - 12, 11, 2); }

// The whole room but its furniture. f: the floor's record (name), th: its colours (core/tower.js).
export function paintRoom(p, th, f, topFloor) {
  const [c, ctx] = makeCanvas(W, H), b = brush(ctx, W, H), style = p.style, n = p.n;
  floor(b, th, style, n); rug(b, th, p, style);
  wallFace(b, th, style, n);
  for (const w of p.wall) if (w.kind === 'window') windowAt(b, w.x, w.w, style, th);
  if (p.landing) board(b, p, th, f, n); else plate(b, p, th, f, n);
  for (const s of p.sconces) sconce(b, s.x, s.y, th.trim);
  lift(b, p, th, style, n); stairsUp(b, p, th, style, topFloor);
  shell(b, p, th, style);
  if (n > 1) well(b, p, th, style);
  return c;
}

// ------------------------------------------------------------------ the view
// One picture as wide as the room and as high as its back wall. when: 'day' | 'dusk' | 'night'. Low floors look out over
// the city at the real hour and season; it falls away as you climb. From 13 clouds, from 25 high blue air, from 37 the
// sun going down over a sea of cloud, from 49 the edge of space.
export function paintView(n, when, season) {
  const h = WL, [c, ctx] = makeCanvas(W, h), b = brush(ctx, W, h), { r, ell } = b, rnd = i => hash2(i * 31 + n * 97, i + 7);
  const bands = (cols, y0 = 0, y1 = h) => cols.forEach((col, i) => { const a = y0 + (y1 - y0) * i / cols.length, z = y0 + (y1 - y0) * (i + 1) / cols.length; r(col, 0, a, W, z - a + 1); });
  const cloud = (x, y, s, cols) => { for (const [dx, dy, rx, ry] of [[0, 0, 22, 6], [-10, -4, 9, 6], [2, -8, 11, 8], [13, -4, 8, 5]]) ell(cols[1], x + dx * s, y + dy * s + 1, rx * s, ry * s); for (const [dx, dy, rx, ry] of [[-10, -5, 7, 4], [1, -10, 9, 6], [12, -5, 6, 3], [-2, -2, 18, 3]]) ell(cols[0], x + dx * s, y + dy * s, rx * s, ry * s); r(cols[2], x - 20 * s, y + 4 * s, 40 * s, 1); };
  const stars = (k, yMax) => { for (let i = 0; i < k; i++) { const q = rnd(i + 300), x = q % W, y = (q >> 11) % yMax; r(q % 5 === 0 ? '#ffe9a8' : q % 3 ? '#c9d2f0' : '#ffffff', x, y, 1, 1); if (q % 13 === 0) { r('#ffffff', x - 1, y, 3, 1); r('#ffffff', x, y - 1, 1, 3); } } };
  const sea = (y, cols, amp = 7) => { for (let k = 0; k < 3; k++) for (let x = -20; x < W + 20; x += 22) { const q = rnd(x + k * 900 + 40), Y = y + k * 9 + (q % amp); ell(cols[2 - k], x + q % 9, Y + 14, 22, 14); if (k > 0) ell(cols[Math.max(0, 1 - k)], x + q % 9 - 4, Y + 6, 11, 4); } r(cols[0], 0, Math.min(h, y + 34), W, h); };
  if (n <= 24) {
    const near = n <= 12, k = near ? (n - 1) / 11 : 1 + (n - 13) / 11, SKY = { day: ['#5fa0e0', '#7ab4ea', '#97c8f0', '#b8dcf6', '#d6ebfa'], dusk: ['#4a4a8e', '#8a5a9a', '#c8708a', '#f09a6a', '#fbc87e'], night: ['#0f1534', '#151d44', '#1d2856', '#283468', '#35437a'] }[when];
    bands(SKY); if (when === 'night') { stars(70, 70); ell('#f6e7b0', 560, 24, 9, 9); ell('#fff7d6', 557, 22, 6, 6); ell('#e0cf98', 562, 27, 2, 2); } else if (when === 'dusk') { ell('#ffe2a0', 520, 74, 14, 14); ell('#fff4cf', 520, 74, 10, 10); } else { ell('#fff3b0', 600, 22, 10, 10); ell('#ffffff', 598, 20, 6, 6); }
    const CL = { day: ['#ffffff', '#dbe9f6', '#b8d0e8'], dusk: ['#ffd8b8', '#e09a9a', '#a86a90'], night: ['#4a5890', '#36427a', '#283468'] }[when];
    const hor = near ? 40 + k * 44 : 88 + (k - 1) * 16, tint = when === 'night' ? -0.55 : when === 'dusk' ? -0.2 : 0, lit = when === 'day' ? 0.12 : 0.62, wall = ['#8a8fb0', '#a08a9a', '#767ea0', '#b09a8a', '#8aa0a8'];
    if (near) {                                              // hills and the harbour far off, then three rows of city
      b.poly(shade('#7f9fc0', tint), [[0, hor + 4], [90, hor - 10], [200, hor], [320, hor - 14], [430, hor - 2], [560, hor - 12], [700, hor], [W, hor - 8], [W, h], [0, h]]);
      r(shade('#7ab4dc', tint), 0, hor + 6, W, 7); for (let i = 0; i < 24; i++) r(shade('#b6e1f0', tint / 2), rnd(i) % W, hor + 7 + i % 5, 8, 1);
      for (let row = 0; row < 3; row++) {
        const base = hor + 12 + row * (13 - k * 5), sc = (1 - k * 0.55) * (0.62 + row * 0.42), dim = tint - (2 - row) * 0.02; let x = -6 - row * 9;
        while (x < W) {
          const q = rnd(x + row * 1000 + 60), bw = Math.round((13 + q % 17) * sc) + 3, bh = Math.round((14 + (q >> 5) % 34) * sc) + 3, y = base - bh, col = shade(wall[(q >> 9) % 5], dim + (2 - row) * 0.1);
          r(col, x, y, bw, h - y); r(shade(col, 0.2), x, y, bw, 1); r(shade(col, 0.1), x, y, 1, bh); r(shade(col, -0.22), x + bw - 2, y, 2, h - y);
          if ((q >> 12) % 4 === 0) b.poly(shade(['#b2463f', '#5b3a6e', '#217a78'][q % 3], dim), [[x - 1, y + 1], [x + bw + 1, y + 1], [x + bw / 2, y - 5 * sc - 2]]); else if ((q >> 12) % 4 === 1) { r(shade(col, -0.3), x + bw / 2, y - 7 * sc, 1, 7 * sc); } else if (season === 'winter') r('#f4f6fa', x, y - 1, bw, 2);
          for (let yy = y + 3; yy < Math.min(h, base + 6); yy += 4) for (let xx = x + 2; xx < x + bw - 3; xx += 4) { const g = hash2(xx, yy) % 100 / 100; r(g < lit ? (when === 'day' ? '#f2e0a8' : '#ffd77a') : shade(col, -0.28), xx, yy, 2, 2); }
          x += bw + (q >> 15) % 4;
        }
      }
      const TR = { spring: ['#6aa84f', '#f2aebe'], summer: ['#3f8443', '#6aa84f'], fall: ['#c06a2b', '#e89a3c'], winter: ['#5d7370', '#eef2f8'] }[season], ty = hor + 44 - k * 6;
      if (n <= 9) for (let x = -4; x < W; x += 13 - Math.round(k * 5)) { const q = rnd(x + 5000), s = (1 - k * 0.6); ell(shade(TR[0], tint - 0.15), x, ty + q % 6, 9 * s + 2, 7 * s + 2); ell(shade(TR[1], tint), x - 2, ty - 2 + q % 6, 5 * s + 1, 4 * s + 1); r(shade(TR[0], tint - 0.3), x - 9, ty + 6, 22, h); }
      for (let i = 0; i < 2 + k * 6; i++) { const q = rnd(i + 900); cloud(q % W, 14 + (q >> 9) % Math.max(8, hor - 20), 0.7 + (q % 5) * 0.12, CL); }
    } else {                                                 // the city a glittering patch among fields, cloud drifting between
      b.poly(shade('#86a9c8', tint), [[0, hor + 6], [130, hor - 4], [300, hor + 3], [470, hor - 6], [620, hor + 2], [W, hor - 3], [W, h], [0, h]]);
      for (let i = 0; i < 60; i++) { const q = rnd(i + 80), x = q % W, y = hor + 8 + (q >> 10) % Math.max(4, h - hor - 8), G = { spring: ['#8fc46a', '#a6cf62', '#d8c86a'], summer: ['#6aa84f', '#8fb85a', '#d8c86a'], fall: ['#b8883c', '#c4a35a', '#8a9a4a'], winter: ['#e6ecf4', '#d0dae8', '#c0cede'] }[season][q % 3]; b.poly(shade(G, tint), [[x, y], [x + 26, y - 1], [x + 34, y + 6], [x + 6, y + 7]]); }
      b.line(shade('#7ab4dc', tint), 0, hor + 26, W, hor + 12, 3); for (let i = 0; i < 46; i++) { const q = rnd(i + 200), x = 300 + (q % 170) - 20, y = hor + 9 + (q >> 9) % 12; r(shade(wall[q % 5], tint), x, y - 3, 4, 5); r(shade('#e6e7ec', tint), x, y - 3, 4, 1); if (when !== 'day') r('#ffd77a', x + 1, y, 1, 1); }
      for (let i = 0; i < 11; i++) { const q = rnd(i + 700); cloud(q % W, 20 + (q >> 9) % 74, 0.8 + (q % 6) * 0.16, CL); } sea(h - 24 + (24 - n), CL);
      if (when === 'day') for (let i = 0; i < 5; i++) { const q = rnd(i + 33), x = 200 + i * 13 + q % 5, y = 34 + Math.abs(i - 2) * 5; r('#3b3d52', x - 3, y, 3, 1); r('#3b3d52', x + 1, y, 3, 1); r('#3b3d52', x, y + 1, 1, 1); }
    }
  } else if (n <= 36) {
    bands(['#173f8e', '#1f51a8', '#2b66c0', '#3f7ed2', '#5f9ae0', '#8bbaec']); if (when === 'night') { r('rgba(10,14,46,0.55)', 0, 0, W, h); stars(110, 90); } else stars(16, 40);
    ell('#fff3b0', 610, 30, 11, 11); ell('#ffffff', 608, 28, 7, 7); for (let i = 0; i < 9; i++) { const q = rnd(i + 50); r('rgba(232,240,255,0.55)', q % W, 20 + (q >> 9) % 50, 50 + q % 60, 1); r('rgba(232,240,255,0.35)', q % W + 14, 22 + (q >> 9) % 50, 40, 1); }
    const y = 78 + (n - 25) * 1.1; for (const [x, w, t] of [[120, 60, 20], [520, 90, 30], [330, 44, 12]]) { b.poly('#5a76a8', [[x - w, y + 26], [x + w, y + 26], [x, y - t]]); b.poly('#e6ecf8', [[x - w * 0.36, y - t + (t + 26) * 0.36], [x + w * 0.3, y - t + (t + 26) * 0.3], [x, y - t]]); b.poly('#b8c8e4', [[x, y - t + (t + 26) * 0.34], [x + w * 0.3, y - t + (t + 26) * 0.3], [x, y - t]]); } sea(y + 6, ['#ffffff', '#dfe8f6', '#b4c8e6']);
    { const x = 420, yy = 40; r('#e6e7ec', x, yy, 26, 4); r('#c4c7d3', x, yy + 3, 26, 2); b.poly('#9da2b6', [[x + 10, yy + 4], [x + 16, yy + 4], [x + 8, yy + 13]]); b.poly('#dc6b4e', [[x, yy], [x + 6, yy], [x, yy - 7]]); r('rgba(255,255,255,0.6)', x - 90, yy + 1, 88, 1); }
  } else if (n <= 48) {
    bands(['#1f1b4e', '#3b2868', '#6a3a80', '#a84f7e', '#e07a62', '#f8b060', '#fddc8c']); stars(34, 34); const sx = 380 + (n % 5 - 2) * 60; ell('#ffd27a', sx, 92, 26, 26); ell('#ffe9a8', sx, 92, 21, 21); ell('#fffbe0', sx, 92, 14, 14);
    for (let i = 0; i < 12; i++) { const q = rnd(i + 90), x = q % W, y = 44 + (q >> 9) % 42; r('#e88a78', x, y, 60 + q % 70, 2); r('#ffc890', x + 8, y - 1, 40 + q % 40, 1); } sea(84 + (n - 37) * 0.7, ['#ffd8b8', '#e09aa0', '#9a5a90'], 9);
    if (n >= 45) { b.poly('#fff6c4', [[150, 84], [156, 84], [150, 96], [157, 96], [144, 114], [148, 100], [143, 100]]); }
  } else {
    bands(['#05040d', '#080716', '#0c0a20', '#120f2c', '#1a1638']); for (let i = 0; i < 700; i++) { const q = rnd(i + 40), x = q % W, y = 30 + x * 0.05 + Math.sin(x / 90) * 10 + ((q >> 10) % 40 - 20) * ((q >> 16) % 10) / 9; r(['#2a2050', '#3a2a66', '#5a3f86', '#243a66'][q % 4], x, y, 2, 1); } stars(240, 112);
    ell('#e8d9b0', 120, 30, 12, 12); ell('#fff6dc', 117, 27, 9, 9); ell('#d0be90', 124, 34, 3, 3); ell('#d0be90', 116, 33, 2, 2);
    if (n >= 53) { ell('#8a4f3a', 560, 26, 15, 15); ell('#c98a4b', 558, 24, 13, 13); for (const y of [16, 22, 28]) r('#e8b26a', 548, y, 21, 2); for (let i = 0; i < 120; i++) { const a = i / 120 * Math.PI * 2, y = Math.sin(a) * 5, X = Math.cos(a) * 28; if (y < 0 && Math.abs(X) < 14) continue; r('#f6e7b0', 560 + X, 26 + y + X * 0.14, 2, 1); } }
    if (n >= 57) { ell('#3fae9c', 330, 18, 5, 5); ell('#8fdcc3', 329, 17, 3, 3); }
    const cy = 104 + (n - 49) * 0.8; for (let x = 0; x < W; x++) { const d = (x - W / 2) / (W * 0.75), y = cy + d * d * 60; r('#bfe8ff', x, y - 2, 1, 1); r('#6db1dc', x, y - 1, 1, 2); r('#2f6fb3', x, y + 1, 1, h); if (noise(x / 26, 3) > 0.55) r('#3f8a5a', x, y + 4 + noise(x / 9, 8) * 6, 1, 6); if (noise(x / 14, 12) > 0.6) r('#eef5fb', x, y + 2 + noise(x / 11, 22) * 10, 1, 3); }
  }
  void hexToRgb;
  return c;
}

// ------------------------------------------------------------------ the master's desk, a note, the gate, the floor's object
export function deskArt(b, p, th) {
  const Wd = b.w, Hd = b.h, k = kit(b, Wd, Hd), c = WINGC[p.style], { r } = b, T = th.trim;
  if (p.landing) {                                            // a curved command desk with screens let into it
    b.poly('#26283a', [[0, 22], [14, 10], [Wd - 14, 10], [Wd, 22], [Wd - 6, Hd - 2], [6, Hd - 2]]); b.poly('#555a72', [[2, 22], [15, 12], [Wd - 15, 12], [Wd - 2, 22], [Wd - 10, 26], [10, 26]]); r('#9da2b6', 15, 12, Wd - 30, 1); r('#3b3d52', 8, 27, Wd - 16, Hd - 30); r(T, 8, 30, Wd - 16, 2);
    for (let i = 0; i < 3; i++) { const x = 18 + i * 29; r('#1b1726', x, 14, 22, 9); r('#1d3f58', x + 1, 15, 20, 7); r(['#8fdcc3', '#f5c85a', '#6db1dc'][i], x + 3, 17, 9 + i * 3, 1); r('#8fdcc3', x + 3, 20, 6, 1); } for (let x = 14; x < Wd - 14; x += 8) r(['#dc6b4e', '#f5c85a', '#8fdcc3', '#6db1dc'][(x >> 3) % 4], x, 36, 3, 2); r('#fbf7ef', 52, 24, 12, 3);
  } else if (p.style === 'design' || p.style === 'scoping') { // a drawing table with its plan
    k.legs(4, 24, Wd - 8, Hd - 26, c.wood, 5); r(c.wood[2], 0, 10, Wd, 18); r(c.wood[1], 0, 6, Wd, 16); r(c.wood[0], 0, 6, Wd, 1); r(p.style === 'design' ? '#2c4d86' : '#fbf7ef', 8, 8, 34, 12); const t = p.style === 'design' ? '#b6e1f0' : '#3f7cba'; b.line(t, 12, 17, 20, 11); b.line(t, 20, 11, 28, 17); r(t, 30, 11, 8, 1); r(t, 30, 14, 6, 1); k.cyl(50, 2, 7, 11, ['#fff', '#fbf7ef', '#ddd0b8', '#9a8578']); r(T, 2, 24, Wd - 4, 2);
  } else {                                                    // a panelled lectern desk, an open book on it
    const R = p.style === 'cloud' ? c.st : c.wood; k.box(0, 4, Wd, Hd - 6, 10, R); r(T, 0, 15, Wd, 1); r(R[3], 8, 19, Wd - 17, Hd - 25); r(R[1], 10, 21, Wd - 21, Hd - 29); b.poly(T, [[Wd / 2, 21], [Wd / 2 + 6, 26], [Wd / 2, 31], [Wd / 2 - 6, 26]]);
    b.poly('#fbf7ef', [[14, 10], [32, 6], [50, 10], [32, 13]]); r('#ddd0b8', 14, 11, 36, 2); b.line('#9a8578', 32, 6, 32, 12); r('#9da2b6', 19, 9, 9, 1); r('#9da2b6', 36, 9, 9, 1); r('#b2463f', 54, 3, 3, 8); r(INK, 53, 9, 6, 3);
  }
  b.outline();
}
export function noteArt(b) { const { r } = b; b.poly('#fbf7ef', [[3, 5], [19, 2], [22, 15], [6, 18]]); b.poly('#ddd0b8', [[14, 3], [19, 2], [20, 8]]); for (let i = 0; i < 3; i++) b.line('#767c94', 7, 8 + i * 3, 16 - i, 6.5 + i * 3); r('#dc6b4e', 9, 2, 3, 3); b.outline(); }
export function sparkArt(b) { const { r } = b; r('#f5c85a', 6, 0, 2, 14); r('#f5c85a', 0, 6, 14, 2); b.poly('#f5c85a', [[7, 2], [12, 7], [7, 12], [2, 7]]); r('#fff6c4', 5, 5, 4, 4); }
export function gateArt(b, style) {
  const { r, w, h } = b, M = style === 'cloud' || style === 'summit' ? ['#fbe9a6', '#d9a63c', '#7a5426'] : ['#9da2b6', '#555a72', '#26283a'];
  for (let x = 4; x < w - 3; x += 11) { r(INK, x - 1, 0, 6, h); r(M[1], x, 0, 4, h); r(M[0], x, 0, 1, h); r(M[2], x + 3, 0, 1, h); } for (const y of [4, h / 2 - 3, h - 12]) { r(INK, 0, y - 1, w, 9); r(M[1], 0, y, w, 6); r(M[0], 0, y, w, 1); for (let x = 6; x < w; x += 11) r(M[2], x, y + 2, 2, 2); }
  r(INK, w / 2 - 12, h / 2 - 12, 24, 26); r('#8a5a2c', w / 2 - 11, h / 2 - 11, 22, 24); r('#f5c85a', w / 2 - 11, h / 2 - 11, 20, 22); r('#fbe9a6', w / 2 - 11, h / 2 - 11, 20, 2); b.ell(INK, w / 2 - 1, h / 2 - 2, 3, 3); r(INK, w / 2 - 2, h / 2 - 1, 3, 8);
}
// The floor's own object, 26 x 28 units, feet at the bottom: the same thirteen as ever, drawn finer, with a brass foot.
export function pieceArt(b, id, style) {
  const Wd = b.w - 2, Hd = b.h - 2, k = kit(b, Wd, Hd), { r } = b, c = WINGC[style], w = c.wood; b.ctx.save(); b.ctx.translate(1, 1);
  const post = () => k.legs(6, 40, Wd - 12, Hd - 40, w, 5);
  if (id === 'board') { post(); k.box(0, 2, Wd, 42, 3, w); r('#c49a5c', 4, 7, Wd - 9, 33); for (let i = 0; i < 24; i++) { const q = hash2(i, 3); r(i % 2 ? '#a87c44' : '#d8b274', 5 + q % 38, 8 + (q >> 7) % 30, 2, 1); } [[7, 10, 14, 11, '#fbf7ef'], [25, 9, 15, 13, '#f5c85a'], [9, 25, 15, 12, '#f2aebe'], [28, 26, 13, 11, '#b6e1f0']].forEach(([x, y, ww, hh, C], i) => { r('rgba(60,36,20,0.4)', x + 1, y + 1, ww, hh); r(C, x, y, ww, hh); for (let j = 4; j < hh - 1; j += 3) r('#55597a', x + 2, y + j, ww - 6 - (i + j) % 4, 1); r('#dc6b4e', x + ww / 2 - 1, y - 1, 3, 3); }); }
  else if (id === 'cabinet') { k.box(0, 2, Wd, Hd - 2, 5, w); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = 3 + x * 11, Y = 9 + y * 11; r('#2a1c22', X, Y, 10, 9); if ((x + y * 3) % 4) { r('#fbf7ef', X + 1, Y + 5, 8, 2); r('#ddd0b8', X + 1, Y + 7, 8, 1); if ((x * y) % 3 === 1) r('#b6e1f0', X + 1, Y + 3, 7, 2); } r('#f5c85a', X + 3, Y + 9, 4, 1); } }
  else if (id === 'files') { k.box(6, 0, Wd - 12, Hd, 5, ['#e6e7ec', '#9da2b6', '#767c94', '#4a4e64']); for (let i = 0; i < 3; i++) { const o = i === 1 ? 2 : 0; r('#4a4e64', 9, 8 + i * 15, Wd - 19, 14); r('#9da2b6', 10, 9 + i * 15, Wd - 21, 11 + o); r('#c4c7d3', 10, 9 + i * 15, Wd - 21, 1); r('#fbf7ef', 18, 12 + i * 15, 12, 4); r('#4a4e64', 20, 18 + i * 15, 8, 2); if (i === 1) for (let x = 12; x < 36; x += 4) r(x % 8 ? '#fbf7ef' : '#f5c85a', x, 20, 3, 4); } }
  else if (id === 'papers') { k.table(0, 34, Wd, 9, 8, w); [[5, 18, '#fbf7ef'], [19, 27, '#fbf7ef'], [34, 14, '#fbf7ef']].forEach(([x, hh, C], i) => { for (let y = 0; y < hh; y += 3) { r(y % 2 ? '#ddd0b8' : C, x + (y + i) % 3 - 1, 34 - y, 12, 3); r('#c2ae98', x + (y + i) % 3 - 1, 36 - y, 12, 1); } r('#dc6b4e', x + 3, 34 - hh, 5, 2); }); }
  else if (id === 'scope') { b.line(w[1], 26, 30, 12, Hd - 2, 3); b.line(w[2], 28, 30, 42, Hd - 2, 3); b.line(w[0], 26, 30, 27, Hd - 5, 2); b.ell('#d48f36', 27, 29, 5, 4); for (let i = 0; i <= 44; i++) { const x = 4 + i, y = 34 - i * 0.66, hw = i < 10 ? 3 : i < 28 ? 4 : 6; for (let q = -hw; q <= hw; q++) r(q < -hw * 0.4 ? '#fbe9a6' : q < hw * 0.3 ? '#f5c85a' : '#8a5a2c', x + q * 0.4, y + q * 0.85, 2, 1); } b.line('#b6e1f0', 46, 1, 51, 11, 3); }
  else if (id === 'lever') { k.box(2, 28, Wd - 4, Hd - 28, 7, c.st); r(c.st[3], 10, 42, Wd - 22, 6); r('#dc6b4e', 13, 43, 5, 4); r('#8fdcc3', Wd - 20, 43, 5, 4); r('#26283a', 20, 28, 12, 4); b.line('#767c94', 25, 30, 34, 8, 4); b.line('#c4c7d3', 25, 30, 34, 8, 1); b.ell('#b2463f', 36, 7, 6, 6); b.ell('#dc6b4e', 35, 6, 4, 4); }
  else if (id === 'evidence') { k.table(0, 34, Wd, 9, 8, w); k.box(3, 14, 24, 22, 6, ['#f0c48c', '#d49a62', '#a8704a', '#6d4636']); r('#fbf7ef', 8, 24, 12, 7); r('#dc6b4e', 10, 26, 8, 1); r('#55597a', 10, 28, 6, 1); k.box(29, 22, 18, 14, 5, ['#f0c48c', '#d49a62', '#a8704a', '#6d4636']); r('#f5c85a', 36, 16, 9, 6); r('#1b1726', 38, 18, 4, 1); k.ring(32, 14, 5, 5, '#767c94', 2); b.line('#767c94', 36, 18, 41, 24, 2); }
  else if (id === 'lamp') { r('#555a72', 23, 22, 5, 28); r('#9da2b6', 23, 22, 1, 28); k.box(12, 46, 27, 9, 3, ['#c4c7d3', '#9da2b6', '#767c94', '#4a4e64']); k.box(11, 0, 29, 24, 4, ['#9da2b6', '#767c94', '#555a72', '#3b3d52']); b.ell('#26283a', 25, 13, 10, 9); b.ell('#f5c85a', 25, 13, 8, 7); b.ell('#fff6c4', 23, 11, 4, 4); for (let y = 7; y < 20; y += 4) r('#26283a', 16, y, 18, 1); }
  else if (id === 'kanban') { post(); r('#767c94', 0, 2, Wd, 42); r('#e6e7ec', 0, 2, Wd, 2); r('#fbf7ef', 3, 6, Wd - 6, 35); for (let x = 0; x < 3; x++) { r('#55597a', 6 + x * 15, 8, 8, 1); if (x) r('#9da2b6', 2 + x * 15, 6, 1, 35); for (let y = 0; y < 3 - x; y++) { const C = ['#f5c85a', '#8fdcc3', '#f2aebe'][(x + y) % 3]; r(C, 5 + x * 15, 12 + y * 10, 11, 8); r('#55597a', 7 + x * 15, 15 + y * 10, 6, 1); } } }
  else if (id === 'blueprint') { k.legs(5, 36, Wd - 10, Hd - 36, w, 5); b.poly(w[2], [[0, 20], [Wd - 6, 14], [Wd, 38], [2, 44]]); b.poly('#2c4d86', [[4, 21], [Wd - 9, 16], [Wd - 5, 35], [6, 40]]); const t = '#b6e1f0'; b.line(t, 10, 35, 10, 25); b.line(t, 10, 25, 23, 24); b.line(t, 23, 24, 24, 33); b.line(t, 10, 35, 24, 33); b.line(t, 24, 28, 32, 27); k.ring(36, 25, 4, 4, t, 1); r('#f5c85a', 40, 8, 3, 9); r('#dc6b4e', 40, 6, 3, 3); }
  else if (id === 'meter') { k.box(5, 0, Wd - 10, Hd, 5, ['#e6e7ec', '#9da2b6', '#767c94', '#4a4e64']); r('#26283a', 10, 8, 30, 21); r('#fbf7ef', 12, 10, 26, 17); for (let i = 0; i < 9; i++) { const a = Math.PI + i * Math.PI / 8; r(i > 5 ? '#dc6b4e' : '#55597a', 24 + Math.cos(a) * 11, 25 + Math.sin(a) * 11, 2, 2); } b.line('#b2463f', 25, 25, 32, 15, 2); r('#26283a', 10, 34, 30, 10); for (let i = 0; i < 4; i++) { r('#0d1524', 12 + i * 7, 36, 6, 6); r('#8fdcc3', 13 + i * 7, 37, 4, 4); } }
  else if (id === 'scales') { const x = Wd / 2; k.box(x - 13, 46, 26, 8, 3, w); r('#d48f36', x - 2, 8, 4, 40); r('#fbe9a6', x - 2, 8, 1, 40); b.ell('#f5c85a', x, 6, 4, 4); b.line('#f5c85a', 4, 16, Wd - 6, 11, 2); for (const [X, Y] of [[5, 17], [Wd - 6, 12]]) { b.line('#8a5a2c', X, Y, X - 5, Y + 15); b.line('#8a5a2c', X, Y, X + 5, Y + 15); b.ell('#8a5a2c', X, Y + 16, 7, 3); b.ell('#f5c85a', X, Y + 15, 7, 2.5); } }
  else { const x = Wd / 2; k.box(8, 24, Wd - 16, Hd - 24, 6, c.st); r(c.st[1], 5, 22, Wd - 10, 5); r(c.st[0], 5, 22, Wd - 10, 1); r('#f5c85a', 14, 38, Wd - 29, 7); const S = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? 5 : 11; S.push([x + Math.cos(a) * R, 11 + Math.sin(a) * R]); } b.poly('#d48f36', S.map(([X, Y]) => [X + 1, Y + 1])); b.poly('#f5c85a', S); b.poly('#fff0a0', [S[0], S[1], [x, 11], S[9], S[8], [x, 11]]); }
  b.ctx.restore(); b.outline();
}
