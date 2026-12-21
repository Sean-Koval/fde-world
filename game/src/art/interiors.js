// Office interiors: themed client rooms per vertical, drawn procedurally at 1x on canvases (original pixel art).
// ensureInteriorTextures(scene) registers the furniture once; roomTexture/exteriorTexture bake one company's room and
// the building around it (sign, sky, sidewalk) for the current darkness. LAYOUTS says where things and people go.
import { PALETTE as P } from './palette.js';
import { drawText, textWidth, signLines } from '../world/pixelfont.js';
import { makeCanvas, hashStr, hash2, mulberry32, hexToRgb } from '../world/util.js';
import { ROOMS, VIEWS } from './rooms/index.js';

// int_ props a company's room brings with it: { name: [w, h, draw(ctx, KIT)] }
const ROOM_PROPS = Object.assign({}, ...Object.values(ROOMS).map(d => d.props || {}));
export const T = 16, ROOM_W = 192, ROOM_H = 160;
export const WALL_TOP = 40;            // floor starts here (back wall face is y 6..40)
export const FRONT_Y = 144;            // front wall cap starts here
export const SIDE = 12;                // side wall thickness
export const FACADE_H = 40;            // building band above the room
export const STREET_H = 26;            // sidewalk below the room
// The room is wider than its 192px core: a wing on each side (x -96..0 and 192..288), so on wide screens the office
// fills the stage instead of sitting between neighbouring buildings. Layout coordinates stay in core space.
export const WING = 96, RX0 = -WING, RX1 = ROOM_W + WING, FULL_W = ROOM_W + 2 * WING;
// The front door sits in the middle of the front wall, like the city buildings' doors.
export const DOOR_X0 = 88, DOOR_X1 = 104;
// Pattern functions add this before taking remainders so negative x (the left wing) keeps the same pattern.
const PX = 2016;
export const VERT = { 'financial services': '#f2c14e', healthcare: '#6fd0c4', insurance: '#e8866b', legal: '#b49ae8', 'public sector': '#7fa8e8' };

const INK = P.ink, SH = 'rgba(27,23,38,0.28)', SH2 = 'rgba(27,23,38,0.15)';
const CAP = '#2a2b40', CAP_EDGE = '#4a4c6a';

// ---------------------------------------------------------------- drawing helpers
const hex2 = (n) => n.toString(16).padStart(2, '0');
const MIX = new Map();
export function mix(a, b, t) {
  const k = a + b + t;
  let v = MIX.get(k);
  if (!v) { const A = hexToRgb(a), B = hexToRgb(b); v = '#' + A.map((q, i) => hex2(Math.round(q + (B[i] - q) * t))).join(''); MIX.set(k, v); }
  return v;
}
// Fill a w x h block from a per-pixel colour function in one putImageData (fn gets canvas coords, returns '#rrggbb').
const RGB = new Map();
function pixelFill(ctx, x0, y0, w, h, fn) {
  if (w <= 0 || h <= 0) return;
  const img = ctx.createImageData(w, h), d = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = fn(x0 + x, y0 + y);
    let v = RGB.get(c); if (!v) { v = hexToRgb(c); RGB.set(c, v); }
    const i = (y * w + x) * 4; d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; d[i + 3] = 255;
  }
  ctx.putImageData(img, x0 + (ctx.__ox || 0), y0 + (ctx.__oy || 0));
}
function R(ctx, c, x, y, w = 1, h = 1) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
function frameRect(ctx, x, y, w, h, c = INK) { R(ctx, c, x, y, w, 1); R(ctx, c, x, y + h - 1, w, 1); R(ctx, c, x, y, 1, h); R(ctx, c, x + w - 1, y, 1, h); }
// outlined box with top-left light and bottom-right dark
function box(ctx, x, y, w, h, base, light, dark, outline = INK) {
  R(ctx, outline, x, y, w, h);
  R(ctx, base, x + 1, y + 1, w - 2, h - 2);
  if (light) { R(ctx, light, x + 1, y + 1, w - 2, 1); R(ctx, light, x + 1, y + 1, 1, h - 2); }
  if (dark) { R(ctx, dark, x + 1, y + h - 2, w - 2, 1); R(ctx, dark, x + w - 2, y + 2, 1, h - 3); }
}
function shadow(ctx, x, y, w) { R(ctx, SH, x + 1, y, w - 2, 1); R(ctx, SH2, x + 2, y + 1, w - 4, 1); }
function disc(ctx, cx, cy, r, fn) {
  for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y++) for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy);
    if (d <= r) { const c = fn(dx, dy, d); if (c) R(ctx, c, x, y); }
  }
}

// ---------------------------------------------------------------- furniture (one canvas each, anchor bottom-centre)
const PROPS = {
  // bank / credit union -------------------------------------------------------
  teller_counter: [80, 33, (c) => {
    c.translate(0, -3);
    shadow(c, 0, 34, 80);
    // front face: wood with recessed panels and a brass kick rail
    box(c, 0, 19, 80, 15, P.w2, P.w3, P.w1);
    for (let i = 0; i < 4; i++) {
      const x = 4 + i * 19;
      R(c, P.w1, x, 22, 15, 1); R(c, P.w1, x, 22, 1, 7); R(c, P.w3, x + 1, 28, 14, 1); R(c, P.w3, x + 14, 23, 1, 6);
      R(c, mix(P.w2, P.w1, 0.3), x + 1, 23, 13, 5);
    }
    R(c, P.y0, 1, 30, 78, 1); R(c, P.y2, 1, 29, 78, 1);
    // marble top
    R(c, INK, 0, 14, 80, 5);
    R(c, P.c4, 1, 15, 78, 2); R(c, P.c3, 1, 17, 78, 1);
    for (const vx of [7, 23, 38, 55, 66]) { R(c, P.s4, vx, 15, 2, 1); R(c, P.s4, vx + 2, 16, 1, 1); }
    // glass partition on brass posts
    for (let i = 0; i < 2; i++) {
      const gx = 4 + i * 38;
      c.fillStyle = 'rgba(182,225,240,0.26)'; c.fillRect(gx, 6, 34, 8);
      R(c, 'rgba(255,255,255,0.55)', gx + 4, 7, 1, 3); R(c, 'rgba(255,255,255,0.55)', gx + 5, 6, 1, 2); R(c, 'rgba(255,255,255,0.35)', gx + 22, 8, 1, 3); R(c, 'rgba(255,255,255,0.35)', gx + 23, 7, 1, 2);
      R(c, 'rgba(30,42,79,0.35)', gx + 13, 13, 8, 1); // pass-through slot
      R(c, P.c2, gx + 13, 15, 8, 1);
    }
    R(c, INK, 0, 4, 80, 3); R(c, P.y2, 1, 5, 78, 1);
    for (const px of [1, 39, 76]) { R(c, INK, px, 4, 3, 11); R(c, P.y1, px + 1, 5, 1, 9); R(c, P.y2, px + 1, 5, 1, 3); }
    // bell and pen cup on the top
    R(c, INK, 30, 15, 4, 2); R(c, P.y2, 31, 15, 2, 1);
    R(c, INK, 62, 14, 3, 3); R(c, P.u2, 63, 15, 1, 1); R(c, P.r2, 63, 13, 1, 1); R(c, P.s1, 64, 13, 1, 1);
    c.translate(0, 3);
  }],
  queue_rope: [46, 18, (c) => {
    for (const px of [2, 21, 40]) shadow(c, px - 2, 16, 8);
    const rope = (x0, x1) => {
      for (let x = x0; x <= x1; x++) {
        const t = (x - x0) / (x1 - x0), y = 4 + Math.round(4 * Math.sin(Math.PI * t));
        R(c, INK, x, y - 1, 1, 1); R(c, P.r2, x, y, 1, 1); R(c, P.r1, x, y + 1, 1, 1); R(c, INK, x, y + 2, 1, 1);
      }
    };
    rope(4, 22); rope(23, 41);
    for (const px of [2, 21, 40]) {
      R(c, INK, px - 1, 13, 6, 3); R(c, P.y1, px, 14, 4, 1);
      R(c, INK, px, 3, 3, 11); R(c, P.y1, px + 1, 3, 1, 10); R(c, P.y2, px + 1, 4, 1, 3);
      R(c, INK, px, 1, 3, 3); R(c, P.y2, px + 1, 2, 1, 1);
    }
  }],
  brochure_stand: [14, 26, (c) => {
    shadow(c, 0, 24, 14);
    R(c, INK, 1, 22, 2, 2); R(c, INK, 11, 22, 2, 2);
    box(c, 1, 1, 12, 22, P.w1, P.w2, P.w0);
    const cols = [[P.u3, P.u2], [P.y2, P.y1], [P.g3, P.g2], [P.r3, P.r2], [P.t3, P.t2], [P.k1, P.k0]];
    for (let row = 0; row < 3; row++) for (let k = 0; k < 2; k++) {
      const [a, b] = cols[(row * 2 + k) % cols.length], x = 3 + k * 5, y = 3 + row * 6;
      R(c, INK, x - 1, y, 5, 5); R(c, a, x, y, 3, 4); R(c, b, x + 2, y + 1, 1, 3); R(c, P.white, x, y, 3, 1);
      R(c, P.w3, 2, y + 5, 10, 1);
    }
  }],
  // clinic --------------------------------------------------------------------
  reception_desk: [56, 30, (c) => {
    shadow(c, 0, 28, 56);
    // monitor behind the ledge
    R(c, INK, 36, 0, 13, 10); R(c, P.s0, 37, 1, 11, 8); R(c, P.u2, 38, 2, 9, 6); R(c, P.u3, 38, 2, 9, 1); R(c, P.u4, 39, 4, 5, 1); R(c, P.u4, 39, 6, 3, 1);
    R(c, INK, 41, 10, 3, 2); R(c, P.s1, 42, 10, 1, 2);
    // ledge
    R(c, INK, 0, 9, 56, 5); R(c, P.s5, 1, 10, 54, 2); R(c, P.white, 1, 10, 54, 1); R(c, P.s4, 1, 12, 54, 1);
    // front panel
    box(c, 0, 13, 56, 15, P.t2, P.t3, P.t1);
    R(c, P.t1, 18, 15, 1, 11); R(c, P.t1, 37, 15, 1, 11); R(c, P.t3, 19, 15, 1, 11); R(c, P.t3, 38, 15, 1, 11);
    // check-in plate
    R(c, INK, 10, 16, 36, 9); R(c, P.white, 11, 17, 34, 7);
    drawText(c, 'CHECK IN', 13, 18, P.t0);
    // bell + clipboard on the ledge
    R(c, INK, 8, 7, 4, 3); R(c, P.y2, 9, 8, 2, 1);
    R(c, INK, 23, 6, 7, 4); R(c, P.c4, 24, 7, 5, 2); R(c, P.s2, 26, 6, 1, 1); R(c, P.c1, 25, 8, 3, 1);
  }],
  exam_bed: [38, 24, (c) => {
    shadow(c, 0, 22, 38);
    // chrome legs + base cabinet with drawers
    R(c, INK, 3, 13, 2, 9); R(c, P.s4, 3, 13, 1, 8); R(c, INK, 33, 13, 2, 9); R(c, P.s4, 33, 13, 1, 8);
    box(c, 7, 12, 24, 10, P.s5, P.white, P.s4);
    R(c, P.s3, 8, 16, 22, 1); R(c, P.s2, 17, 14, 4, 1); R(c, P.s2, 17, 18, 4, 1);
    // pull-out step
    R(c, INK, 9, 19, 12, 4); R(c, P.s3, 10, 20, 10, 1); R(c, P.s2, 10, 21, 10, 1);
    // cushion: top surface + front face
    R(c, INK, 0, 5, 38, 9);
    R(c, P.t2, 1, 6, 36, 4); R(c, P.t3, 1, 6, 36, 1);
    R(c, P.t1, 1, 10, 36, 2); R(c, P.t0, 1, 12, 36, 1);
    for (const sx of [10, 19]) R(c, P.t1, sx, 7, 1, 3);
    // paper roll down the middle, roll holder at the foot
    R(c, P.white, 4, 7, 22, 2); R(c, P.s4, 4, 9, 22, 1);
    R(c, INK, 0, 6, 3, 5); R(c, P.s5, 1, 7, 1, 3);
    // raised headrest at the head end
    R(c, INK, 27, 2, 11, 8); R(c, P.t2, 28, 3, 9, 4); R(c, P.t3, 28, 3, 9, 1); R(c, P.t1, 28, 7, 9, 2);
    R(c, P.white, 29, 4, 6, 2);
  }],
  privacy_screen: [28, 38, (c) => {
    shadow(c, 0, 36, 28);
    // curtain with folds
    const fold = [P.u4, mix(P.u4, P.t3, 0.5), mix(P.u4, P.t3, 0.5), P.t3, mix(P.t3, P.t2, 0.4)];
    for (let x = 3; x < 25; x++) R(c, fold[(x - 3) % 5], x, 3, 1, 26);
    for (let x = 3; x < 25; x++) if ((x - 3) % 5 === 4) R(c, P.t2, x, 6, 1, 21);
    R(c, P.t2, 3, 28, 22, 1); R(c, P.t1, 3, 29, 22, 1);
    for (let x = 4; x < 25; x += 5) R(c, P.s3, x, 3, 2, 1); // rings
    // chrome frame
    R(c, INK, 0, 0, 28, 3); R(c, P.s4, 1, 1, 26, 1);
    for (const px of [0, 25]) { R(c, INK, px, 0, 3, 33); R(c, P.s4, px + 1, 1, 1, 31); }
    R(c, P.s5, 1, 1, 1, 6); R(c, P.s5, 26, 1, 1, 6);
    for (const px of [0, 23]) { R(c, INK, px - 0, 32, 5, 2); R(c, P.s3, px + 1, 32, 3, 1); R(c, INK, px, 34, 2, 2); R(c, INK, px + 3, 34, 2, 2); }
  }],
  sanitizer_stand: [10, 26, (c) => {
    shadow(c, 0, 24, 10);
    R(c, INK, 1, 21, 8, 3); R(c, P.s2, 2, 22, 6, 1);
    R(c, INK, 3, 10, 3, 12); R(c, P.s4, 4, 10, 1, 11);
    box(c, 1, 2, 8, 9, P.s5, P.white, P.s4);
    R(c, P.t2, 2, 6, 6, 2);
    R(c, INK, 3, 0, 4, 2); R(c, P.s1, 4, 1, 2, 1); R(c, P.s2, 7, 1, 1, 1);
  }],
  // insurance -----------------------------------------------------------------
  cubicle_back: [48, 28, (c) => {
    R(c, SH, 3, 22, 42, 4); R(c, SH2, 3, 26, 42, 1);
    // fabric back panel
    box(c, 0, 0, 48, 15, P.s2, null, null);
    for (let y = 2; y < 14; y++) for (let x = 1; x < 47; x++) if (((x * 7 + y * 3) % 11) === 0) R(c, P.s1, x, y, 1, 1); else if (((x * 5 + y * 9) % 13) === 0) R(c, P.s3, x, y, 1, 1);
    R(c, P.s4, 1, 1, 46, 1); R(c, P.s3, 1, 2, 46, 1);
    // pinned notes
    R(c, P.y2, 5, 4, 4, 4); R(c, P.y1, 5, 7, 4, 1); R(c, P.k1, 10, 5, 4, 4); R(c, P.k0, 10, 8, 4, 1);
    R(c, P.c4, 38, 4, 6, 7); R(c, P.c1, 39, 6, 4, 1); R(c, P.c1, 39, 8, 3, 1);
    // desk surface
    R(c, INK, 0, 14, 48, 9); R(c, P.c3, 1, 15, 46, 5); R(c, P.c4, 1, 15, 46, 1); R(c, P.c2, 1, 20, 46, 1); R(c, P.c1, 1, 21, 46, 1);
    // monitor, keyboard, papers, mug
    R(c, INK, 17, 5, 15, 10); R(c, P.s0, 18, 6, 13, 8); R(c, P.u2, 19, 7, 11, 6); R(c, P.u3, 19, 7, 11, 1); R(c, P.u4, 20, 9, 6, 1); R(c, P.u4, 20, 11, 4, 1);
    R(c, INK, 23, 15, 3, 2); R(c, P.s1, 24, 15, 1, 1);
    R(c, INK, 18, 17, 13, 3); R(c, P.s4, 19, 18, 11, 1);
    R(c, INK, 5, 15, 8, 5); R(c, P.white, 6, 16, 6, 3); R(c, P.s4, 7, 17, 4, 1);
    R(c, INK, 37, 15, 4, 4); R(c, P.r2, 38, 16, 2, 2); R(c, P.r3, 38, 16, 2, 1);
    // drawer pedestal
    box(c, 34, 21, 11, 6, P.s3, P.s4, P.s2); R(c, P.s1, 38, 23, 3, 1);
  }],
  cubicle_sides: [48, 40, (c) => {
    for (const px of [0, 44]) {
      // top cap running toward the viewer, then the panel's end face
      R(c, INK, px, 0, 4, 40);
      R(c, P.s4, px + 1, 1, 2, 24); R(c, P.s5, px + 1, 1, 1, 24);
      R(c, P.s2, px + 1, 25, 2, 13); R(c, P.s3, px + 1, 25, 2, 1); R(c, P.s1, px + 1, 37, 2, 1);
    }
  }],
  filing_cabinet: [14, 30, (c) => {
    shadow(c, 0, 28, 14);
    box(c, 0, 0, 14, 28, P.s3, P.s4, P.s2);
    R(c, P.s5, 1, 1, 12, 1);
    for (let i = 0; i < 4; i++) {
      const y = 3 + i * 6;
      R(c, P.s1, 1, y + 5, 12, 1);
      R(c, P.c4, 5, y + 1, 4, 1); R(c, P.s1, 5, y + 3, 4, 1); R(c, P.s5, 5, y + 2, 4, 1);
    }
  }],
  copier: [28, 28, (c) => {
    shadow(c, 0, 26, 28);
    // output tray with paper (left)
    R(c, INK, 0, 10, 6, 5); R(c, P.s3, 1, 11, 5, 3); R(c, P.white, 1, 10, 5, 2); R(c, P.s4, 1, 12, 5, 1);
    // body
    box(c, 4, 7, 22, 19, P.s4, P.s5, P.s3);
    R(c, P.s3, 5, 15, 20, 1); R(c, P.s3, 5, 20, 20, 1);
    R(c, P.s1, 12, 17, 6, 1); R(c, P.s1, 12, 22, 6, 1);
    // lid + control panel
    R(c, INK, 4, 2, 22, 6); R(c, P.s2, 5, 3, 20, 4); R(c, P.s3, 5, 3, 20, 1); R(c, P.u1, 7, 5, 10, 1);
    R(c, INK, 19, 4, 8, 5); R(c, P.s1, 20, 5, 6, 3); R(c, P.u3, 20, 5, 3, 2); R(c, P.g4, 24, 5, 1, 1); R(c, P.y2, 24, 7, 1, 1);
    R(c, INK, 4, 25, 22, 1);
  }],
  // law firm ------------------------------------------------------------------
  conf_table: [84, 30, (c) => {
    R(c, SH, 3, 25, 78, 2); R(c, SH2, 5, 27, 74, 1);
    // pedestals
    for (const px of [14, 64]) { R(c, INK, px, 16, 8, 10); R(c, P.w0, px + 1, 17, 6, 8); R(c, P.w1, px + 1, 17, 2, 8); }
    // top (rounded ends)
    R(c, INK, 1, 2, 82, 15); R(c, INK, 0, 3, 84, 13);
    R(c, P.w1, 2, 3, 80, 12); R(c, P.w1, 1, 4, 82, 10);
    R(c, P.w2, 2, 3, 80, 1); R(c, mix(P.w1, P.w2, 0.5), 3, 4, 78, 1);
    for (const [x, w] of [[8, 14], [30, 6], [56, 18]]) R(c, mix(P.w1, P.w3, 0.35), x, 5, w, 1);
    R(c, P.w0, 1, 14, 82, 1); R(c, INK, 1, 16, 82, 1); R(c, P.w0, 2, 15, 80, 1);
    // legal pads, pen, banker's lamp, carafe
    for (const px of [12, 62]) { R(c, INK, px, 7, 8, 6); R(c, P.y2, px + 1, 8, 6, 4); R(c, P.y3, px + 1, 8, 6, 1); R(c, P.c1, px + 2, 10, 4, 1); R(c, P.u1, px + 7, 8, 1, 4); }
    R(c, INK, 38, 0, 9, 4); R(c, P.g1, 39, 1, 7, 2); R(c, P.g2, 39, 1, 7, 1); R(c, P.y2, 40, 3, 5, 1);
    R(c, INK, 41, 4, 3, 7); R(c, P.y1, 42, 4, 1, 5); R(c, INK, 39, 10, 7, 2); R(c, P.y1, 40, 10, 5, 1);
    R(c, INK, 28, 5, 4, 7); R(c, 'rgba(182,225,240,0.6)', 29, 6, 2, 5); R(c, P.white, 29, 6, 1, 2);
    R(c, INK, 51, 8, 3, 4); R(c, 'rgba(182,225,240,0.6)', 52, 9, 1, 2);
  }],
  chair_leather: [12, 20, (c) => {
    shadow(c, 0, 18, 12);
    R(c, INK, 1, 0, 10, 12); R(c, P.r1, 2, 1, 8, 10); R(c, P.r2, 2, 1, 8, 1); R(c, P.r2, 2, 1, 1, 9); R(c, P.r0, 9, 2, 1, 9);
    for (const [x, y] of [[4, 3], [7, 3], [4, 7], [7, 7], [5, 5]]) R(c, P.r0, x, y, 1, 1);
    R(c, INK, 0, 10, 12, 5); R(c, P.r2, 1, 11, 10, 2); R(c, P.r1, 1, 13, 10, 1);
    R(c, INK, 2, 15, 2, 3); R(c, INK, 8, 15, 2, 3); R(c, P.w1, 2, 15, 1, 2); R(c, P.w1, 8, 15, 1, 2);
  }],
  chair_leather_back: [12, 18, (c) => {
    shadow(c, 0, 16, 12);
    R(c, INK, 2, 13, 2, 3); R(c, INK, 8, 13, 2, 3);
    R(c, INK, 1, 0, 10, 14); R(c, P.r1, 2, 1, 8, 12); R(c, P.r2, 2, 1, 8, 1); R(c, P.r0, 2, 12, 8, 1); R(c, P.r0, 9, 2, 1, 10);
    R(c, P.w1, 2, 10, 8, 1);
  }],
  tall_bookshelf: [28, 48, (c) => {
    shadow(c, 0, 46, 28);
    box(c, 0, 2, 28, 44, P.w1, P.w2, P.w0);
    R(c, INK, 0, 0, 28, 4); R(c, P.w2, 1, 1, 26, 2); R(c, P.w3, 1, 1, 26, 1);
    const rnd = mulberry32(77);
    const books = [P.r1, P.r2, P.u1, P.u2, P.g1, P.g2, P.y1, P.c3, P.p0, P.w3, P.t1, P.r0];
    for (let s = 0; s < 4; s++) {
      const top = 5 + s * 10, base = top + 8;
      R(c, P.w0, 3, top, 22, 8);
      let x = 3;
      while (x < 24) {
        const w = 1 + ((rnd() * 3) | 0), h = 5 + ((rnd() * 3) | 0), col = books[(rnd() * books.length) | 0];
        if (x + w > 25) break;
        if (rnd() < 0.12) { x += 2; continue; }
        R(c, col, x, base - h, w, h); R(c, mix(col, P.white, 0.3), x, base - h, w, 1);
        if (w > 1) R(c, mix(col, INK, 0.35), x + w - 1, base - h + 1, 1, h - 1);
        x += w;
      }
      R(c, P.w3, 2, base, 24, 1); R(c, P.w0, 2, base + 1, 24, 1);
    }
    R(c, P.w0, 2, 43, 24, 2);
  }],
  globe: [16, 26, (c) => {
    shadow(c, 1, 24, 14);
    R(c, INK, 3, 21, 10, 3); R(c, P.w1, 4, 22, 8, 1);
    R(c, INK, 6, 15, 4, 7); R(c, P.w2, 7, 15, 2, 6); R(c, P.w3, 7, 15, 1, 6);
    // meridian ring
    disc(c, 8, 8.5, 7.5, (dx, dy, d) => (d > 6.4 && dx > -3 ? (dy < 0 ? P.y2 : P.y1) : null));
    disc(c, 8, 8.5, 6.2, (dx, dy, d) => {
      if (d > 5.4) return INK;
      const land = [[-2, -3], [-3, -2], [-2, -2], [-1, -2], [-3, -1], [-2, -1], [-2, 0], [-1, 1], [-1, 2], [2, -3], [3, -3], [2, -2], [3, -2], [4, -1], [2, 1], [3, 1], [3, 2], [2, 2]];
      const ix = Math.floor(dx), iy = Math.floor(dy);
      const isLand = land.some(([a, b]) => a === ix && b === iy);
      const lit = -dx - dy;
      if (isLand) return lit > 3 ? P.g4 : lit > -2 ? P.g3 : P.g2;
      return lit > 4 ? P.u3 : lit > -3 ? P.u2 : P.u1;
    });
    R(c, P.white, 5, 5, 1, 1);
  }],
  // shared ----------------------------------------------------------------------
  tall_plant: [16, 34, (c) => {
    shadow(c, 1, 32, 14);
    box(c, 3, 21, 10, 11, P.s5, P.white, P.s4); R(c, P.s3, 4, 30, 8, 1); R(c, INK, 2, 21, 12, 2);
    R(c, P.w1, 7, 12, 2, 10);
    const leaf = (x, y, flip) => {
      R(c, INK, x, y, 5, 4); R(c, INK, x + 1, y - 1, 3, 6);
      R(c, P.g2, x + 1, y, 3, 4); R(c, P.g3, x + 1, y, 2, 2); if (!flip) R(c, P.g4, x + 1, y, 1, 1); else R(c, P.g4, x + 2, y, 1, 1);
      R(c, P.g1, x + 3, y + 2, 1, 2);
    };
    for (const [x, y, f] of [[5, 2, 0], [1, 6, 0], [9, 5, 1], [3, 11, 0], [10, 11, 1], [6, 8, 0], [0, 14, 0], [11, 16, 1], [7, 14, 1]]) leaf(x, y, f);
  }],
  waiting_chairs: [42, 20, (c) => chairsRow(c, P.g1, P.g2, P.g3)],
  waiting_chairs_teal: [42, 20, (c) => chairsRow(c, P.t1, P.t2, P.t3)],
  waiting_chairs_blue: [42, 20, (c) => chairsRow(c, P.u1, P.u2, P.u3)],
};
function chairsRow(c, d, b, l) {
  shadow(c, 0, 18, 42);
  R(c, INK, 1, 13, 40, 3); R(c, P.s3, 2, 14, 38, 1);
  for (const px of [3, 37]) { R(c, INK, px, 15, 2, 3); }
  for (let i = 0; i < 3; i++) {
    const x = 1 + i * 13;
    R(c, INK, x, 0, 14, 10); R(c, b, x + 1, 1, 12, 8); R(c, l, x + 1, 1, 12, 1); R(c, d, x + 1, 8, 12, 1);
    R(c, INK, x, 8, 14, 6); R(c, l, x + 1, 9, 12, 2); R(c, b, x + 1, 11, 12, 2);
  }
}

export function ensureInteriorTextures(scene) {
  for (const [name, [w, h, draw]] of Object.entries({ ...PROPS, ...ROOM_PROPS })) {
    const key = 'int_' + name;
    if (scene.textures.exists(key)) continue;
    const [cv, ctx] = makeCanvas(w, h);
    draw(ctx, KIT);
    scene.textures.addCanvas(key, cv);
  }
}
export const PROP_NAMES = [...Object.keys(PROPS), ...Object.keys(ROOM_PROPS)];

// ---------------------------------------------------------------- layouts per vertical
// props: [name, x, y, depth?]  (x,y = bottom-centre; names without int_ come from the art atlas)
// spots: up to four [x, y, facing] for cast; extra: where cast 5+ stand; exec/teammate: homes for walk-ins.
export const LAYOUTS = {
  'financial services': {
    whiteboard: { x: 46, y: 11, w: 30, h: 19 },
    windows: [[16, 22], [104, 22]],
    logo: { x: 82, y: 12 },
    props: [
      ['int_teller_counter', 140, 79],
      ['int_queue_rope', 134, 106],
      ['desk_computer', 50, 90],
      ['chair', 40, 75, 66],
      ['int_brochure_stand', 22, 112],
      ['int_waiting_chairs', 78, 118, 108],
      ['door_mat', 96, 148, 1],
    ],
    decor: [['int_tall_plant', 20, 66], ['plant_pot', 172, 142]],
    decorB: [['plant_pot', 20, 64], ['int_tall_plant', 174, 140]],
    spots: [[122, 63, 'down'], [158, 63, 'down'], [64, 74, 'down'], [152, 124, 'left']],
    extra: [[96, 74], [84, 74]],
    exec: { x: 124, y: 134, facing: 'left' }, teammate: { x: 72, y: 138, facing: 'right' },
    // left wing: a lounge for members waiting; right wing: a loan officer's desk
    wing: [
      ['int_waiting_chairs', -44, 78], ['sofa', -44, 122], ['int_tall_plant', -76, 70], ['int_brochure_stand', -14, 70], ['plant_pot', -76, 142],
      ['desk_computer', 232, 92], ['chair', 242, 77, 68], ['chair', 222, 108], ['int_filing_cabinet', 268, 70], ['plant_pot', 206, 66], ['water_cooler', 268, 134],
    ],
    wingRugs: [[-70, 96, 52, 30]],
  },
  healthcare: {
    whiteboard: { x: 84, y: 11, w: 30, h: 19 },
    windows: [[16, 22], [148, 22]],
    cabinet: { x: 50, y: 9 },
    logo: { x: 120, y: 13 },
    sanitizer: { x: 172, y: 18 },
    props: [
      ['int_reception_desk', 62, 88],
      ['int_exam_bed', 156, 90],
      ['int_privacy_screen', 124, 94],
      ['int_sanitizer_stand', 22, 114],
      ['int_waiting_chairs_teal', 152, 136, 126],
      ['door_mat', 96, 148, 1],
    ],
    decor: [['plant_pot', 22, 64], ['plant_pot', 172, 60]],
    decorB: [['int_tall_plant', 22, 66], ['plant_pot', 172, 60]],
    spots: [[52, 74, 'down'], [150, 72, 'down'], [100, 68, 'down'], [118, 120, 'left']],
    extra: [[84, 66], [74, 66]],
    exec: { x: 122, y: 132, facing: 'left' }, teammate: { x: 72, y: 138, facing: 'right' },
    // left wing: more of the waiting room; right wing: a second exam bay
    wing: [
      ['int_waiting_chairs_teal', -44, 80], ['int_waiting_chairs_teal', -44, 118], ['plant_pot', -76, 66], ['water_cooler', -14, 74], ['int_tall_plant', -76, 140],
      ['int_exam_bed', 240, 92], ['int_privacy_screen', 208, 96], ['int_sanitizer_stand', 268, 72], ['plant_pot', 268, 142],
    ],
  },
  insurance: {
    whiteboard: { x: 18, y: 11, w: 30, h: 19 },
    windows: [[56, 22], [128, 22]],
    clock: { x: 90, y: 17 },
    logo: { x: 102, y: 12 },
    props: [
      ['int_cubicle_back', 46, 64],
      ['int_cubicle_sides', 46, 90],
      ['int_cubicle_back', 98, 64],
      ['int_cubicle_sides', 98, 90],
      ['int_filing_cabinet', 150, 70],
      ['int_filing_cabinet', 165, 70],
      ['int_copier', 162, 110],
      ['water_cooler', 22, 112],
      ['door_mat', 96, 148, 1],
    ],
    decor: [['plant_pot', 136, 66], ['plant_pot', 172, 142]],
    decorB: [['int_tall_plant', 136, 66], ['plant_pot', 20, 140]],
    spots: [[46, 82, 'down'], [98, 82, 'down'], [152, 88, 'down'], [142, 114, 'right']],
    extra: [[124, 82], [114, 100]],
    exec: { x: 124, y: 132, facing: 'left' }, teammate: { x: 72, y: 138, facing: 'right' },
    // left wing: another row of desks; right wing: a small meeting corner
    wing: [
      ['int_cubicle_back', -44, 64], ['int_cubicle_sides', -44, 90], ['plant_pot', -76, 66], ['int_copier', -40, 132], ['plant_pot', -76, 142],
      ['int_filing_cabinet', 208, 70], ['int_filing_cabinet', 223, 70], ['meeting_table', 244, 114], ['plant_pot', 268, 66], ['int_tall_plant', 268, 142],
    ],
    wingRugs: [[214, 94, 60, 30]],
  },
  legal: {
    whiteboard: { x: 76, y: 9, w: 30, h: 18 },
    windows: [[44, 26, 'tall']],
    certs: [[114, 10], [126, 10], [114, 24]],
    logo: { x: 126, y: 24 },
    props: [
      ['int_tall_bookshelf', 22, 52],
      ['int_tall_bookshelf', 166, 52],
      ['int_conf_table', 96, 100],
      ['int_chair_leather', 70, 80, 74],
      ['int_chair_leather', 122, 80, 74],
      ['int_chair_leather_back', 78, 110],
      ['int_chair_leather_back', 114, 110],
      ['int_globe', 168, 98],
      ['door_mat', 96, 148, 1],
    ],
    decor: [['int_tall_plant', 22, 98], ['plant_pot', 172, 142]],
    decorB: [['int_tall_plant', 148, 66], ['plant_pot', 22, 100]],
    spots: [[84, 80, 'down'], [108, 80, 'down'], [150, 70, 'down'], [40, 70, 'down']],
    extra: [[60, 70], [134, 70]],
    exec: { x: 124, y: 134, facing: 'left' }, teammate: { x: 72, y: 138, facing: 'right' },
    // left wing: the library; right wing: a partner's office
    wing: [
      ['int_tall_bookshelf', -68, 52], ['int_tall_bookshelf', -38, 52], ['sofa', -46, 120], ['int_tall_plant', -78, 142],
      ['desk', 236, 98], ['int_chair_leather', 236, 84, 78], ['int_globe', 206, 104], ['int_tall_bookshelf', 262, 52], ['plant_pot', 268, 142],
    ],
    wingWindows: [[222, 26, 'tall']],
    wingRugs: [[-72, 98, 52, 32]],
  },
  // a county records office: public counter, filing cabinets, copier, a row of waiting chairs
  'public sector': {
    whiteboard: { x: 82, y: 11, w: 30, h: 19 },
    windows: [[16, 22], [148, 22]],
    clock: { x: 66, y: 17 },
    logo: { x: 120, y: 12 },
    props: [
      ['int_teller_counter', 62, 79],
      ['int_filing_cabinet', 140, 70],
      ['int_filing_cabinet', 155, 70],
      ['int_filing_cabinet', 170, 70],
      ['int_copier', 162, 110],
      ['int_brochure_stand', 22, 112],
      ['int_waiting_chairs', 92, 124, 114],
      ['door_mat', 96, 148, 1],
    ],
    decor: [['plant_pot', 22, 64], ['plant_pot', 172, 142]],
    decorB: [['int_tall_plant', 22, 66], ['plant_pot', 120, 142]],
    spots: [[46, 64, 'down'], [80, 64, 'down'], [124, 86, 'down'], [146, 124, 'left']],
    extra: [[108, 74], [96, 74]],
    exec: { x: 128, y: 138, facing: 'left' }, teammate: { x: 72, y: 138, facing: 'right' },
    // left wing: more public seating; right wing: a clerk's desk and records shelves
    wing: [
      ['int_waiting_chairs_blue', -44, 84], ['int_waiting_chairs_blue', -44, 120], ['plant_pot', -76, 66], ['int_brochure_stand', -14, 72], ['plant_pot', -76, 142],
      ['desk_computer', 232, 92], ['chair', 242, 77, 68], ['int_filing_cabinet', 208, 70], ['bookshelf', 264, 64], ['plant_pot', 268, 142],
    ],
  },
};
// Each company can have its own room (rooms/*.js, docs/BUILDINGS_PLAN.md): its look (walls, floor, wall decor, props,
// layout) and its view (what the windows and the cutaway show). Anything a company doesn't set comes from its vertical.
export const roomDef = (id) => (id && ROOMS[id]) || {};
export const viewDef = (id) => (id && VIEWS[id]) || {};
// the look a room borrows its patterns from (floor, wall, whiteboard, rug): the company's, else its vertical's
const lookOf = (vertical, def) => def.look || (LAYOUTS[vertical] ? vertical : 'financial services');
export function layoutFor(vertical, id) { return roomDef(id).layout || LAYOUTS[vertical] || LAYOUTS['financial services']; }

// ---------------------------------------------------------------- sky / night
export function skyColors(dark = 0) {
  const t = Math.max(0, Math.min(1, dark / 0.8));
  return {
    top: mix(mix(P.u3, '#5a7fb0', 0.15), '#0e1230', t),
    mid: mix(P.u4, '#1a2350', t),
    low: mix('#dff1f6', '#2a2f5c', t),
    night: t,
  };
}
function windowGlass(ctx, x, y, w, h, dark, seed) {
  const s = skyColors(dark);
  for (let yy = 0; yy < h; yy++) {
    const f = yy / Math.max(1, h - 1);
    R(ctx, f < 0.5 ? mix(s.top, s.mid, f * 2) : mix(s.mid, s.low, (f - 0.5) * 2), x, y + yy, w, 1);
  }
  if (s.night > 0.45) {
    // far office lights
    const rnd = mulberry32(seed);
    R(ctx, mix(s.low, INK, 0.35), x, y + h - 4, w, 4);
    for (let i = 0; i < 3; i++) R(ctx, rnd() < 0.5 ? P.y2 : P.y3, x + 1 + ((rnd() * (w - 2)) | 0), y + h - 3 + ((rnd() * 2) | 0), 1, 1);
  } else {
    R(ctx, 'rgba(255,255,255,0.75)', x + 2, y + 2, 1, 3); R(ctx, 'rgba(255,255,255,0.75)', x + 3, y + 1, 1, 2);
    R(ctx, 'rgba(255,255,255,0.4)', x + w - 4, y + 4, 1, 2);
  }
}

// ---------------------------------------------------------------- room (floor + walls + wall decor), 192x160
const WALLS = {
  'financial services': { upper: P.c3, upper2: mix(P.c3, P.c2, 0.35), wainTop: 27, wain: P.g1, wainL: P.g2, wainD: P.g0, rail: P.y1, railL: P.y2, base: P.w0 },
  healthcare: { upper: mix(P.t3, P.white, 0.55), upper2: mix(P.t3, P.white, 0.4), wainTop: 29, wain: P.s5, wainL: P.white, wainD: P.s4, rail: P.t2, railL: P.t3, base: P.t1 },
  insurance: { upper: P.s4, upper2: mix(P.s4, P.s3, 0.4), wainTop: 28, wain: P.u1, wainL: P.u2, wainD: P.u0, rail: P.s5, railL: P.white, base: P.s0 },
  legal: { upper: P.g1, upper2: P.g0, wainTop: 22, wain: P.w2, wainL: P.w3, wainD: P.w1, rail: P.w3, railL: P.w4, base: P.w0 },
  'public sector': { upper: mix(P.u3, P.white, 0.45), upper2: mix(P.u3, P.white, 0.3), wainTop: 28, wain: P.u1, wainL: P.u2, wainD: P.u0, rail: P.s5, railL: P.white, base: P.s1 },
};
const RUGS = [[P.r1, P.r2, P.y1], [P.u1, P.u2, P.c3], [P.g1, P.g2, P.y2], [P.p0, P.p1, P.c3], [P.t0, P.t1, P.c3]];

function drawFloor(ctx, vertical, own) {
  pixelFill(ctx, RX0, 0, FULL_W, ROOM_H, (x0, y) => {
    const x = x0 + PX;
    let c;
    if (own) c = own(x, y, x0);
    else if (vertical === 'financial services') {
      const lx = x & 15, ly = y & 15, odd = ((x >> 4) + (y >> 4)) & 1;
      c = odd ? P.c3 : P.c4;
      if (lx === 15 || ly === 15) c = P.c2;
      else if (lx === 0 && ly === 0) c = P.white;
      else if (!odd && (lx - ly === ((x >> 4) * 5 + (y >> 4) * 3) % 9 - 2) && lx > 2 && lx < 12) c = mix(P.c4, P.s4, 0.45);
      else if (odd && lx === 14 - ly && ((x >> 4) + (y >> 4)) % 3 === 0 && lx > 4 && lx < 11) c = mix(P.c3, P.c2, 0.6);
    } else if (vertical === 'healthcare') {
      const lx = x & 7, ly = y & 7, tile = hash2(x >> 3, y >> 3) % 23;
      c = tile === 0 ? mix(P.t3, P.white, 0.45) : P.s5;
      if (lx === 7 || ly === 7) c = P.s4;
      else if (lx === 0 || ly === 0) c = tile === 0 ? mix(P.t3, P.white, 0.7) : P.white;
    } else if (vertical === 'insurance' || vertical === 'public sector') {
      const tx = x >> 4, ty = y >> 4, alt = (tx + ty) & 1, lx = x & 15, ly = y & 15;
      c = alt ? mix(P.s2, P.u1, 0.16) : mix(P.s2, P.u1, 0.1);
      if (alt ? (ly % 4 === 0) : (lx % 4 === 0)) c = mix(c, P.s1, 0.18);
      if (lx === 15 || ly === 15) c = mix(c, P.s1, 0.3);
      if (((x * 13 + y * 7) % 37) === 0) c = mix(c, P.s3, 0.5);
    } else {
      // wood planks 24x4, staggered
      const row = y >> 2, off = (row * 9) % 24, px = (x + off) % 24, plank = Math.floor((x + off) / 24) + row * 31;
      const tone = hash2(plank, 7) % 3;
      c = [P.w2, mix(P.w2, P.w3, 0.25), mix(P.w2, P.w1, 0.25)][tone];
      if ((y & 3) === 3) c = P.w1;
      else if ((y & 3) === 0) c = mix(c, P.w3, 0.3);
      if (px === 0) c = P.w1;
      if (((x * 7 + y * 11 + plank) % 23) === 0 && (y & 3) === 2) c = mix(c, P.w1, 0.5);
    }
    return c;
  });
}
function drawRug(ctx, x, y, w, h, [d, b, t]) {
  R(ctx, SH, x + 1, y + h, w - 1, 1);
  R(ctx, INK, x, y, w, h); R(ctx, t, x + 1, y + 1, w - 2, h - 2); R(ctx, b, x + 3, y + 3, w - 6, h - 6); R(ctx, d, x + 4, y + 4, w - 8, h - 8);
  for (let yy = y + 6; yy < y + h - 6; yy += 4) for (let xx = x + 6 + ((yy >> 2) & 1) * 2; xx < x + w - 6; xx += 4) R(ctx, b, xx, yy, 1, 1);
  for (let xx = x + 2; xx < x + w - 2; xx += 2) { R(ctx, t, xx, y - 1, 1, 1); R(ctx, t, xx, y + h, 1, 1); }
}
function drawWhiteboard(ctx, wb, vertical) {
  const { x, y, w, h } = wb;
  R(ctx, SH, x + 1, y + h, w, 1);
  box(ctx, x, y, w, h, P.white, null, null);
  frameRect(ctx, x + 1, y + 1, w - 2, h - 2, P.s3); R(ctx, P.s4, x + 1, y + 1, w - 2, 1);
  const ix = x + 3, iy = y + 3;
  if (vertical === 'healthcare') {
    // schedule grid
    for (let r = 0; r < 4; r++) { R(ctx, P.s4, ix, iy + 2 + r * 3, w - 6, 1); }
    R(ctx, P.s4, ix + 7, iy, 1, h - 7);
    R(ctx, P.t1, ix, iy, 5, 1); R(ctx, P.t2, ix + 9, iy + 3, 8, 1); R(ctx, P.r2, ix + 12, iy + 6, 10, 1); R(ctx, P.t2, ix + 9, iy + 9, 6, 1); R(ctx, P.u2, ix + 15, iy + 9, 7, 1);
    for (let r = 0; r < 4; r++) R(ctx, P.s2, ix + 1, iy + 3 + r * 3, 4, 1);
  } else if (vertical === 'insurance') {
    // bar chart
    R(ctx, P.s1, ix, iy + h - 8, w - 6, 1); R(ctx, P.s1, ix, iy, 1, h - 7);
    [[4, P.u2], [7, P.u2], [5, P.r2], [9, P.g2], [11, P.g2]].forEach(([bh, col], i) => R(ctx, col, ix + 3 + i * 4, iy + h - 8 - bh, 2, bh));
    R(ctx, P.r2, ix + 20, iy + 1, 3, 1);
  } else if (vertical === 'legal') {
    // timeline with milestones
    R(ctx, P.s1, ix, iy + 6, w - 6, 1);
    for (const [k, col] of [[2, P.u2], [9, P.u2], [16, P.r2], [22, P.g2]]) { R(ctx, col, ix + k, iy + 5, 2, 3); R(ctx, P.s3, ix + k - 1, iy + 10, 4, 1); }
    R(ctx, P.s3, ix, iy + 1, 12, 1); R(ctx, P.r2, ix + 15, iy + 1, 6, 1);
  } else {
    // flow: three boxes
    frameRect(ctx, ix, iy, 7, 5, P.u2); frameRect(ctx, ix + 17, iy, 7, 5, P.t1); frameRect(ctx, ix + 8, iy + 7, 8, 5, P.r2);
    R(ctx, P.s1, ix + 7, iy + 2, 10, 1); R(ctx, P.s1, ix + 12, iy + 3, 1, 4);
    R(ctx, P.s3, ix + 18, iy + 8, 6, 1); R(ctx, P.s3, ix + 18, iy + 10, 4, 1);
  }
  // marker tray
  R(ctx, INK, x + 4, y + h, w - 8, 2); R(ctx, P.s3, x + 5, y + h, w - 10, 1);
  R(ctx, P.r2, x + 7, y + h - 1, 3, 1); R(ctx, P.u2, x + 11, y + h - 1, 3, 1);
}
function drawWindow(ctx, x, y, kind, dark, seed, vertical, view = {}, def = {}) {
  const tall = kind === 'tall';
  const w = tall ? 18 : 20, h = tall ? 26 : 15;
  const frame = def.windowFrame?.[0] || (vertical === 'legal' ? P.w3 : P.s5), frameD = def.windowFrame?.[1] || (vertical === 'legal' ? P.w1 : P.s3);
  R(ctx, INK, x, y, w, h); R(ctx, frame, x + 1, y + 1, w - 2, h - 2);
  // the glass shows the company's own view (views.js) where it has one, else the sky
  if (view.window) { windowGlass(ctx, x + 2, y + 2, w - 4, h - 4, dark, seed); view.window(ctx, KIT, { x: x + 2, y: y + 2, w: w - 4, h: h - 4, dark, night: skyColors(dark).night > 0.45, seed, wx: x }); }
  else windowGlass(ctx, x + 2, y + 2, w - 4, h - 4, dark, seed);
  R(ctx, frame, x + (w >> 1) - 1, y + 2, 1, h - 4); R(ctx, frameD, x + (w >> 1), y + 2, 1, h - 4);
  R(ctx, frame, x + 2, y + (h >> 1), w - 4, 1);
  R(ctx, frameD, x + 1, y + h - 2, w - 2, 1);
  // sill
  R(ctx, INK, x - 1, y + h, w + 2, 2); R(ctx, vertical === 'legal' ? P.w3 : P.c4, x, y + h, w, 1); R(ctx, SH, x, y + h + 2, w, 1);
  if (vertical === 'insurance') { for (let k = 0; k < 3; k++) R(ctx, k === 2 ? P.s3 : P.s4, x + 2, y + 2 + k * 2, w - 4, 1); R(ctx, P.s3, x + 2, y + 7, w - 4, 1); }
  if (tall) {
    // drapes
    for (const dx of [-4, w - 2]) {
      R(ctx, INK, x + dx, y - 2, 6, h + 3);
      for (let k = 0; k < 4; k++) R(ctx, [P.r2, P.r1, P.r2, P.r0][k], x + dx + 1 + k, y - 1, 1, h + 1);
      R(ctx, P.y1, x + dx + 1, y + 10, 4, 1);
    }
    R(ctx, INK, x - 6, y - 4, w + 12, 3); R(ctx, P.y1, x - 5, y - 3, w + 10, 1);
  }
  return { w, h };
}
function drawLogo(ctx, lg, vertical, initials, variant) {
  const col = VERT[vertical] || VERT['financial services'];
  const { x, y } = lg;
  if (variant === 'banner') {
    // hanging pennant banner
    R(ctx, INK, x - 1, y - 2, 18, 2); R(ctx, P.y1, x, y - 2, 16, 1);
    R(ctx, INK, x, y, 16, 15); R(ctx, col, x + 1, y, 14, 13); R(ctx, mix(col, P.white, 0.35), x + 1, y, 14, 1); R(ctx, mix(col, INK, 0.25), x + 14, y + 1, 1, 12);
    for (let k = 0; k < 4; k++) { R(ctx, INK, x + 1 + k, y + 13 + k, 1, 1); R(ctx, INK, x + 14 - k, y + 13 + k, 1, 1); R(ctx, col, x + 2 + k, y + 13 + k, 12 - 2 * k, 1); }
    R(ctx, INK, x + 5, y + 17, 6, 1);
    drawText(ctx, initials, x + 8 - (textWidth(initials) >> 1), y + 4, INK);
  } else {
    // framed plaque
    const w = 17, h = 13;
    R(ctx, SH, x + 1, y + h, w, 1);
    R(ctx, INK, x, y, w, h); R(ctx, vertical === 'legal' ? P.y1 : P.s1, x + 1, y + 1, w - 2, h - 2);
    R(ctx, col, x + 2, y + 2, w - 4, h - 4); R(ctx, mix(col, P.white, 0.35), x + 2, y + 2, w - 4, 1);
    drawText(ctx, initials, x + (w >> 1) - (textWidth(initials) >> 1), y + 4, INK);
  }
}
function drawCabinet(ctx, x, y) {
  const w = 28, h = 20;
  R(ctx, SH, x + 2, y + h, w - 2, 2);
  box(ctx, x, y, w, h, P.s5, P.white, P.s4);
  for (const gx of [x + 2, x + 15]) {
    R(ctx, P.s3, gx, y + 2, 11, 16); R(ctx, mix(P.u4, P.s5, 0.4), gx + 1, y + 3, 9, 14);
    R(ctx, P.s4, gx + 1, y + 9, 9, 1);
    const items = [[P.r2, 2], [P.u2, 3], [P.y2, 2], [P.g3, 3]];
    items.forEach(([c, hh], i) => { R(ctx, c, gx + 1 + i * 2 + (gx > x + 5 ? 1 : 0), y + 9 - hh, 1, hh); });
    [[P.s5, 3], [P.t2, 2], [P.k0, 3]].forEach(([c, hh], i) => R(ctx, c, gx + 2 + i * 3, y + 17 - hh, 2, hh));
    R(ctx, 'rgba(255,255,255,0.6)', gx + 2, y + 4, 1, 3);
  }
  R(ctx, P.s2, x + 12, y + 9, 1, 3); R(ctx, P.s2, x + 15, y + 9, 1, 3);
}
function drawClock(ctx, cx, cy) {
  disc(ctx, cx, cy, 5.6, (dx, dy, d) => (d > 4.7 ? INK : d > 3.9 ? P.s2 : (dx + dy < -2 ? P.white : P.s5)));
  R(ctx, INK, cx - 1, cy - 3, 1, 3); R(ctx, INK, cx, cy - 1, 2, 1); R(ctx, P.r2, cx - 1, cy - 1, 1, 1);
}
function drawCert(ctx, x, y, k) {
  R(ctx, SH, x + 1, y + 12, 10, 1);
  R(ctx, INK, x, y, 10, 12); R(ctx, k % 2 ? P.w0 : P.y1, x + 1, y + 1, 8, 10); R(ctx, P.c4, x + 2, y + 2, 6, 8);
  R(ctx, P.c1, x + 3, y + 3, 4, 1); R(ctx, P.c2, x + 3, y + 5, 4, 1); R(ctx, P.c2, x + 3, y + 6, 3, 1); R(ctx, P.r2, x + 5, y + 8, 2, 1);
}
function drawVault(ctx, cx, cy) {
  const r = 12;
  R(ctx, INK, cx - r - 3, cy - r - 3, 2 * r + 7, 2 * r + 7);
  R(ctx, P.s1, cx - r - 2, cy - r - 2, 2 * r + 5, 2 * r + 5); R(ctx, P.s2, cx - r - 2, cy - r - 2, 2 * r + 5, 1); R(ctx, P.s0, cx - r - 2, cy + r + 2, 2 * r + 5, 1);
  disc(ctx, cx + 0.5, cy + 0.5, r + 0.6, (dx, dy, d) => {
    const lit = (-dx - dy) / (r * 1.4);
    if (d > r - 0.4) return INK;
    if (d > r - 3) return lit > 0.25 ? P.s5 : lit > -0.3 ? P.s4 : P.s3;
    if (d > r - 3.8) return P.s2;
    return lit > 0.35 ? P.s4 : lit > -0.35 ? P.s3 : P.s2;
  });
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; R(ctx, P.s1, Math.round(cx + Math.cos(a) * (r - 1.6)), Math.round(cy + Math.sin(a) * (r - 1.6)), 1, 1); }
  // spoked wheel
  for (let k = 0; k < 6; k++) {
    const a = k * Math.PI / 3 + 0.3;
    for (let s = 2; s <= 6; s++) R(ctx, s === 6 ? INK : P.s1, Math.round(cx + Math.cos(a) * s), Math.round(cy + Math.sin(a) * s), 1, 1);
  }
  disc(ctx, cx + 0.5, cy + 0.5, 2.6, (dx, dy, d) => (d > 1.7 ? INK : P.y2));
  // hinges
  R(ctx, INK, cx - r - 4, cy - 7, 3, 4); R(ctx, P.s3, cx - r - 3, cy - 6, 1, 2); R(ctx, INK, cx - r - 4, cy + 4, 3, 4); R(ctx, P.s3, cx - r - 3, cy + 5, 1, 2);
}

export function initialsOf(name) {
  const words = String(name || '').replace(/&/g, ' ').split(/\s+/).filter(w => w && !/^(llp|inc|the|of)$/i.test(w));
  return (words.slice(0, 2).map(w => w[0]).join('') || '?').toUpperCase();
}

export function drawRoom(vertical0, opts = {}) {
  const { id = 'x', name = '', dark = 0 } = opts;
  const def = roomDef(id), view = viewDef(id), vertical = lookOf(vertical0, def);
  const L = layoutFor(vertical0, id), W = { ...(WALLS[vertical] || WALLS['financial services']), ...(def.walls || {}) };
  const h = hashStr(String(id));
  const [cv, ctx] = makeCanvas(FULL_W, ROOM_H);
  // draw in room coordinates: x runs RX0..RX1, the core is 0..ROOM_W
  ctx.translate(WING, 0); ctx.__ox = WING;
  const IN0 = RX0 + SIDE, IN1 = RX1 - SIDE, INW = IN1 - IN0;
  drawFloor(ctx, vertical, def.floor);
  // rugs
  const rug = RUGS[h % RUGS.length];
  if (def.rugs) for (const [x, y, w, hh, cols] of def.rugs) drawRug(ctx, x, y, w, hh, cols || rug);
  else if (vertical === 'legal') drawRug(ctx, 46, 66, 100, 50, [P.r1, P.r2, P.y1]);
  else if (vertical === 'financial services') drawRug(ctx, 104, 90, 62, 22, rug);
  else if (vertical === 'insurance') drawRug(ctx, 84, 104, 40, 26, rug);
  else drawRug(ctx, 130, 108, 44, 18, [P.t1, P.t2, P.s5]);
  for (const [x, y, w, hh] of L.wingRugs || []) drawRug(ctx, x, y, w, hh, RUGS[(h >> 2) % RUGS.length]);
  // floor ambient shadows
  R(ctx, 'rgba(27,23,38,0.32)', RX0, WALL_TOP, FULL_W, 2); R(ctx, 'rgba(27,23,38,0.16)', RX0, WALL_TOP + 2, FULL_W, 2);
  R(ctx, 'rgba(27,23,38,0.22)', IN0, WALL_TOP, 2, FRONT_Y - WALL_TOP); R(ctx, 'rgba(27,23,38,0.12)', IN1 - 2, WALL_TOP, 2, FRONT_Y - WALL_TOP);

  // back wall face y 6..40
  pixelFill(ctx, IN0, 6, INW, WALL_TOP - 6, (xr, y) => {
    const x = xr + PX;
    let c;
    if (y < W.wainTop) {
      c = W.upper;
      if (vertical === 'financial services' && (x % 6 === 0)) c = W.upper2;
      if (vertical === 'healthcare' && ((y - 6) % 6 === 0)) c = W.upper2;
      if (vertical === 'insurance' && ((x + y) % 7 === 0) && (y % 2 === 0)) c = W.upper2;
      if (vertical === 'legal') { const dx = Math.abs(((x - SIDE) % 8) - 4), dy = Math.abs(((y - 6) % 8) - 4); if (dx + dy === 3) c = W.upper2; if (dx + dy === 0) c = mix(W.upper, P.y1, 0.35); }
    } else if (y < WALL_TOP - 3) {
      c = W.wain;
      const top = y === W.wainTop, bot = y === WALL_TOP - 4;
      if (vertical === 'legal' || vertical === 'financial services') {
        const pw = vertical === 'legal' ? 14 : 18, lx = (x - SIDE) % pw, ly = y - W.wainTop;
        const ph = WALL_TOP - 3 - W.wainTop;
        if (ly >= 2 && ly <= ph - 2 && lx >= 2 && lx <= pw - 3) {
          if (ly === 2 || lx === 2) c = W.wainD; else if (ly === ph - 2 || lx === pw - 3) c = W.wainL; else c = mix(W.wain, W.wainL, 0.25);
        }
      } else if (vertical === 'insurance' && (x - SIDE) % 12 === 0) c = W.wainD;
      if (top) c = W.wainL; if (bot) c = W.wainD;
    } else c = y === WALL_TOP - 3 ? mix(W.base, P.white, 0.25) : W.base;
    return c;
  });
  // chair rail
  R(ctx, INK, IN0, W.wainTop - 2, INW, 1); R(ctx, W.railL, IN0, W.wainTop - 1, INW, 1); R(ctx, W.rail, IN0, W.wainTop, INW, 1);
  // ceiling shadow
  R(ctx, 'rgba(27,23,38,0.35)', IN0, 6, INW, 1); R(ctx, 'rgba(27,23,38,0.15)', IN0, 7, INW, 1);
  // soft pillars where the core meets the wings, so the wide room reads as one hall with bays
  for (const px of [-2, ROOM_W - 2]) {
    R(ctx, INK, px - 1, 6, 6, WALL_TOP - 6); R(ctx, mix(W.upper, P.white, 0.3), px, 6, 4, WALL_TOP - 6);
    R(ctx, mix(W.upper, INK, 0.15), px + 3, 6, 1, WALL_TOP - 6); R(ctx, W.base, px, WALL_TOP - 4, 4, 4);
    R(ctx, SH, px - 1, WALL_TOP, 6, 2);
  }

  // wall decor
  const wingWin = L.wingWindows || [[-74, 22], [-38, 22], [212, 22], [248, 22]];
  [...(L.windows || []), ...wingWin].forEach(([x, , kind], i) => drawWindow(ctx, x, kind === 'tall' ? 8 : 9, kind, dark, h + i * 17, vertical, view, def));
  if (def.vault ?? (vertical0 === 'financial services' && !def.layout)) drawVault(ctx, 150, 22);
  if (L.cabinet) drawCabinet(ctx, L.cabinet.x, L.cabinet.y);
  if (L.clock) drawClock(ctx, L.clock.x, L.clock.y);
  if (L.certs) L.certs.forEach(([x, y], k) => drawCert(ctx, x, y, k));
  for (const [x, y] of L.wingCerts || []) drawCert(ctx, x, y, 1);
  if (L.sanitizer) { const { x, y } = L.sanitizer; R(ctx, SH, x + 1, y + 8, 5, 1); box(ctx, x, y, 6, 8, P.s5, P.white, P.s4); R(ctx, P.t2, x + 1, y + 3, 4, 2); R(ctx, P.s1, x + 2, y + 8, 2, 1); }
  if (def.whiteboard) def.whiteboard(ctx, KIT, L.whiteboard); else drawWhiteboard(ctx, L.whiteboard, vertical);
  const init = initialsOf(name);
  drawLogo(ctx, L.logo, vertical0, init, def.logo || ((vertical === 'financial services' || vertical === 'insurance') ? 'banner' : 'plaque'));
  // the company's own things on the walls and floor (baked into the room, under the furniture)
  if (def.decor) def.decor(ctx, KIT, { id, name, dark, night: skyColors(dark).night > 0.45, initials: init });

  // back wall cap
  R(ctx, CAP, RX0, 0, FULL_W, 6); R(ctx, INK, RX0, 0, FULL_W, 1); R(ctx, CAP_EDGE, IN0 - 1, 5, INW + 2, 1);
  // side wall caps
  R(ctx, CAP, RX0, 0, SIDE, ROOM_H); R(ctx, CAP, IN1, 0, SIDE, ROOM_H);
  R(ctx, CAP_EDGE, IN0 - 1, 5, 1, FRONT_Y - 4); R(ctx, CAP_EDGE, IN1, 5, 1, FRONT_Y - 4);
  R(ctx, INK, RX0, 0, 1, ROOM_H); R(ctx, INK, RX1 - 1, 0, 1, ROOM_H);
  // front wall: cap, then the building's front face, with the door in the middle
  const fx0 = DOOR_X0, fx1 = DOOR_X1;
  const face = { ...(FACADE[vertical] || FACADE['financial services']), ...(view.facade || {}) };
  for (const [x0, x1] of [[RX0, fx0], [fx1, RX1]]) {
    R(ctx, CAP_EDGE, x0, FRONT_Y, x1 - x0, 1); R(ctx, CAP, x0, FRONT_Y + 1, x1 - x0, 6); R(ctx, INK, x0, FRONT_Y + 7, x1 - x0, 1);
    facadeFill(ctx, face, x0, FRONT_Y + 8, x1 - x0, ROOM_H - FRONT_Y - 8);
  }
  R(ctx, INK, RX0, ROOM_H - 1, fx0 - RX0, 1); R(ctx, INK, fx1, ROOM_H - 1, RX1 - fx1, 1);
  // door frame + threshold
  R(ctx, INK, fx0 - 1, FRONT_Y, 1, ROOM_H - FRONT_Y); R(ctx, INK, fx1, FRONT_Y, 1, ROOM_H - FRONT_Y);
  R(ctx, face.trim, fx0 - 2, FRONT_Y + 8, 1, ROOM_H - FRONT_Y - 8); R(ctx, face.trim, fx1 + 1, FRONT_Y + 8, 1, ROOM_H - FRONT_Y - 8);
  R(ctx, 'rgba(27,23,38,0.25)', fx0, FRONT_Y, fx1 - fx0, 2);
  R(ctx, P.s3, fx0, ROOM_H - 3, fx1 - fx0, 2); R(ctx, P.s4, fx0, ROOM_H - 3, fx1 - fx0, 1); R(ctx, INK, fx0, ROOM_H - 1, fx1 - fx0, 1);
  return cv;
}

// ---------------------------------------------------------------- the building around the room
const FACADE = {
  'financial services': { kind: 'stone', base: P.c2, light: P.c3, dark: P.c1, trim: P.c4, plate: P.g0, plateEdge: P.y1 },
  healthcare: { kind: 'panel', base: P.s5, light: P.white, dark: P.s4, trim: P.t2, plate: P.white, plateEdge: P.t2 },
  insurance: { kind: 'brick', base: P.r1, light: P.r2, dark: P.r0, trim: P.c3, plate: P.u0, plateEdge: P.s4 },
  legal: { kind: 'stone', base: P.s1, light: P.s2, dark: P.s0, trim: P.s3, plate: P.w0, plateEdge: P.y1 },
  'public sector': { kind: 'stone', base: P.s3, light: P.s4, dark: P.s2, trim: P.s5, plate: P.u0, plateEdge: P.y1 },
};
function facadeFill(ctx, f, x0, y0, w, h) {
  pixelFill(ctx, x0, y0, w, h, (xr, y) => {
    const x = xr + PX;
    let c = f.base;
    if (f.kind === 'brick') {
      const row = Math.floor(y / 4), lx = (x + (row & 1) * 4) % 8;
      if (y % 4 === 3 || lx === 7) c = f.dark; else if (y % 4 === 0) c = f.light; else if (hash2(row, Math.floor((x + (row & 1) * 4) / 8)) % 5 === 0) c = mix(f.base, f.dark, 0.4);
    } else if (f.kind === 'stone') {
      const row = Math.floor(y / 6), lx = (x + (row & 1) * 8) % 16;
      if (y % 6 === 5 || lx === 15) c = f.dark; else if (y % 6 === 0) c = f.light;
    } else {
      if (x % 16 === 15) c = f.dark; else if (x % 16 === 0) c = f.light;
    }
    return c;
  });
}

// Exterior canvas covers [EX0, EX0+EXW) x [EY0, EY0+EXH) in room coordinates, with a hole where the room is.
export const EX0 = RX0 - 208, EY0 = -160, EXW = FULL_W + 416, EXH = 440;
export function drawExterior(vertical0, opts = {}) {
  const { id = 'x', name = '', dark = 0 } = opts;
  const view = viewDef(id), vertical = lookOf(vertical0, roomDef(id));
  const h = hashStr(String(id) + 'ext'), rnd = mulberry32(h);
  const f = { ...(FACADE[vertical] || FACADE['financial services']), ...(view.facade || {}) };
  const acc = VERT[vertical0] || view.accent || VERT['financial services'];
  const s = skyColors(dark), night = s.night > 0.45;
  const [cv, ctx] = makeCanvas(EXW, EXH);
  const X = (x) => x - EX0, Y = (y) => y - EY0;
  const roofY = -FACADE_H;               // top of our building's parapet
  // sky: dithered bands
  const hz = 92, skyBot = hz;          // horizon beside the building
  pixelFill(ctx, 0, 0, EXW, skyBot - EY0, (cx, cy) => {
    const x = cx + EX0, y = cy + EY0;
    const t = (y - EY0) / (skyBot - EY0);
    const a = t < 0.55 ? s.top : s.mid, b = t < 0.55 ? s.mid : s.low, k = t < 0.55 ? t / 0.55 : (t - 0.55) / 0.45;
    const dither = ((x + y) & 1) ? 0.12 : -0.12;
    return (k + dither) > 0.5 ? b : a;
  });
  if (night) for (let i = 0; i < 70; i++) R(ctx, rnd() < 0.3 ? P.y3 : P.s5, (rnd() * EXW) | 0, (rnd() * (Y(roofY) - 30)) | 0, 1, 1);
  else {
    // a couple of soft pixel clouds
    for (let i = 0; i < 4; i++) {
      const cx = EX0 + 20 + ((rnd() * (EXW - 40)) | 0), cy = EY0 + 20 + ((rnd() * 60) | 0), w = 18 + ((rnd() * 16) | 0);
      R(ctx, P.white, X(cx), Y(cy), w, 3); R(ctx, P.white, X(cx + 4), Y(cy - 2), w - 10, 2); R(ctx, mix(P.white, P.u4, 0.5), X(cx + 1), Y(cy + 3), w - 2, 1);
    }
  }
  // what lies beyond: the company's own backdrop (views.js), else a distant skyline
  const env = { X, Y, EX0, EY0, EXW, EXH, RX0, RX1, ROOM_W, ROOM_H, FULL_W, hz: 92, roofY, dark, night, sky: s, rnd, id, name };
  const far = mix(s.mid, P.s1, 0.45), farD = mix(far, INK, 0.2);
  if (view.backdrop) view.backdrop(ctx, KIT, env);
  else for (let x = EX0; x < EX0 + EXW;) {
    const w = 14 + ((rnd() * 22) | 0), top = roofY - 8 - ((rnd() * 46) | 0);
    R(ctx, farD, X(x), Y(top), w, skyBot - top); R(ctx, far, X(x + 1), Y(top + 1), w - 2, skyBot - top);
    for (let wy = top + 4; wy < roofY; wy += 5) for (let wx = x + 3; wx < x + w - 3; wx += 4) {
      if (night ? rnd() < 0.35 : rnd() < 0.5) R(ctx, night ? (rnd() < 0.5 ? P.y2 : P.y1) : mix(far, s.low, 0.35), X(wx), Y(wy), 2, 2);
    }
    if (rnd() < 0.3) R(ctx, farD, X(x + (w >> 1)), Y(top - 6), 1, 6);
    x += w + ((rnd() * 4) | 0);
  }
  // Beside the building: its own grounds, as in the city (a lawn, a hedge, trees and a path), not other buildings.
  // The lawn runs back to a low tree line on the horizon; trees and bushes are sprites placed by the Office scene.
  const lawnA = night ? mix(P.g1, P.u0, 0.45) : P.g2, lawnB = night ? mix(P.g1, P.u0, 0.6) : mix(P.g2, P.g1, 0.45);
  const treeLine = night ? mix(P.g0, P.u0, 0.5) : mix(P.g1, s.mid, 0.25), treeLineD = mix(treeLine, INK, 0.25);
  if (view.grounds) view.grounds(ctx, KIT, env);
  else for (const [x0, x1] of [[EX0, RX0], [RX1, EX0 + EXW]]) {
    // a soft tree line along the horizon
    for (let x = x0; x < x1; x += 3) {
      const th = 5 + ((hash2(x, 3) % 7) | 0);
      R(ctx, treeLineD, X(x), Y(hz - th), 4, th); R(ctx, treeLine, X(x), Y(hz - th + 1), 3, th - 1);
    }
    pixelFill(ctx, X(x0), Y(hz), x1 - x0, ROOM_H - hz, (cx, cy) => {
      const x = cx + EX0 + PX, y = cy + EY0;
      // mown stripes that widen toward the viewer, with a few flowers
      const band = Math.floor((y - hz) / (3 + (y - hz) / 10));
      let c = band & 1 ? lawnA : lawnB;
      if (hash2(x, y) % 53 === 0) c = night ? mix(P.y1, INK, 0.4) : (hash2(y, x) & 1 ? P.y2 : P.white);
      return c;
    });
    // a hedge along the building's side wall, and a path out to the sidewalk
    const hx = x0 === EX0 ? x1 - 10 : x0 + 2, hedge = night ? mix(P.g1, P.u0, 0.4) : P.g1;
    R(ctx, INK, X(hx), Y(hz + 4), 8, ROOM_H - hz - 4); R(ctx, hedge, X(hx + 1), Y(hz + 5), 6, ROOM_H - hz - 6);
    for (let y = hz + 6; y < ROOM_H - 2; y += 3) R(ctx, night ? P.g1 : P.g2, X(hx + 2 + (y % 2)), Y(y), 2, 1);
    const pxp = x0 === EX0 ? x1 - 60 : x0 + 44;
    pixelFill(ctx, X(pxp), Y(hz + 20), 18, ROOM_H - hz - 20, (cx, cy) => {
      const y = cy + EY0;
      const lx = cx + EX0 - pxp, half = 3 + Math.round((y - hz - 20) / 12);
      if (Math.abs(lx - 9) > half) return (Math.floor((y - hz) / (3 + (y - hz) / 10)) & 1) ? lawnA : lawnB;
      return ((lx + y) % 7 === 0) ? P.c2 : P.c3;
    });
  }
  // the building's own side walls, from the cornice down to the ground
  for (const x of [RX0 - 3, RX1]) { facadeFill(ctx, f, X(x), Y(roofY), 3, ROOM_H - roofY); R(ctx, INK, X(x + (x < 0 ? 0 : 2)), Y(roofY), 1, ROOM_H - roofY); }

  // our building: parapet + facade band above the room
  facadeFill(ctx, f, X(RX0), Y(roofY), FULL_W, -roofY);
  // cornice
  R(ctx, INK, X(RX0 - 5), Y(roofY - 1), FULL_W + 10, 1);
  R(ctx, f.trim, X(RX0 - 5), Y(roofY), FULL_W + 10, 3); R(ctx, mix(f.trim, P.white, 0.4), X(RX0 - 5), Y(roofY), FULL_W + 10, 1); R(ctx, INK, X(RX0 - 5), Y(roofY + 3), FULL_W + 10, 1);
  for (let x = RX0; x < RX1; x += 4) R(ctx, f.dark, X(x), Y(roofY + 4), 2, 2); // dentils
  R(ctx, 'rgba(27,23,38,0.3)', X(RX0), Y(roofY + 4), FULL_W, 1);
  // bottom ledge where the cutaway starts
  R(ctx, INK, X(RX0 - 1), Y(-3), FULL_W + 2, 1); R(ctx, f.trim, X(RX0 - 1), Y(-2), FULL_W + 2, 2);
  // rooftop: vent, a/c unit, antenna (silhouettes on the parapet)
  const rx = RX0 + 24 + (h % 30);
  R(ctx, INK, X(rx), Y(roofY - 9), 16, 9); R(ctx, P.s3, X(rx + 1), Y(roofY - 8), 14, 7); R(ctx, P.s4, X(rx + 1), Y(roofY - 8), 14, 1);
  for (let k = 0; k < 4; k++) R(ctx, P.s2, X(rx + 3 + k * 3), Y(roofY - 6), 2, 4);
  const ax = RX1 - 40 - (h % 20);
  R(ctx, INK, X(ax), Y(roofY - 16), 1, 16); R(ctx, INK, X(ax - 3), Y(roofY - 13), 7, 1); R(ctx, INK, X(ax - 2), Y(roofY - 9), 5, 1);
  R(ctx, night ? P.r3 : P.r2, X(ax), Y(roofY - 17), 1, 1);
  R(ctx, INK, X(ax + 10), Y(roofY - 6), 6, 6); R(ctx, P.s2, X(ax + 11), Y(roofY - 5), 4, 5);

  // sign plate with the company name
  const maxW = 116;
  const lines = signLines(String(name || '').toUpperCase(), maxW);
  const tw = Math.max(...lines.map(l => textWidth(l)), 10);
  const logoW = 11;
  const pw = tw + logoW + 14, ph = lines.length > 1 ? 21 : 14;
  const px = Math.round(ROOM_W / 2 - pw / 2), py = Math.round(roofY + 6 + ((-roofY - 8 - ph) >> 1));
  // upper-storey windows either side of the sign
  for (const side of [-1, 1]) {
    for (let k = 0; k < 14; k++) {
      const wx = side < 0 ? RX0 + 10 + k * 16 : RX1 - 22 - k * 16;
      if (side < 0 ? wx + 12 > px - 4 : wx < px + pw + 4) continue;
      const wy = roofY + 10;
      R(ctx, INK, X(wx), Y(wy), 12, 18); R(ctx, f.trim, X(wx + 1), Y(wy + 1), 10, 16);
      const lit = night && ((h >> (k + (side > 0 ? 3 : 0))) & 1);
      R(ctx, lit ? P.y2 : mix(s.mid, P.u1, 0.35), X(wx + 2), Y(wy + 2), 8, 14);
      if (lit) R(ctx, P.y3, X(wx + 2), Y(wy + 2), 8, 3); else { R(ctx, 'rgba(255,255,255,0.5)', X(wx + 3), Y(wy + 3), 1, 4); }
      R(ctx, f.trim, X(wx + 5), Y(wy + 2), 2, 14);
      R(ctx, INK, X(wx - 1), Y(wy + 18), 14, 2); R(ctx, mix(f.trim, P.white, 0.3), X(wx), Y(wy + 18), 12, 1);
    }
  }
  if (night) { ctx.fillStyle = hexA(acc, 0.22); ctx.fillRect(X(px - 3), Y(py - 3), pw + 6, ph + 6); ctx.fillStyle = hexA(acc, 0.12); ctx.fillRect(X(px - 5), Y(py - 4), pw + 10, ph + 8); }
  R(ctx, 'rgba(27,23,38,0.35)', X(px + 1), Y(py + ph), pw, 1);
  R(ctx, INK, X(px), Y(py), pw, ph);
  R(ctx, f.plateEdge, X(px + 1), Y(py + 1), pw - 2, ph - 2);
  R(ctx, f.plate, X(px + 2), Y(py + 2), pw - 4, ph - 4);
  R(ctx, mix(f.plate, P.white, 0.18), X(px + 2), Y(py + 2), pw - 4, 1);
  // bolts
  for (const [bx, by] of [[px + 2, py + 2], [px + pw - 3, py + 2], [px + 2, py + ph - 3], [px + pw - 3, py + ph - 3]]) R(ctx, f.plateEdge, X(bx), Y(by), 1, 1);
  // little logo square in the vertical colour
  const lx = px + 5, ly = py + ((ph - 9) >> 1);
  R(ctx, INK, X(lx), Y(ly), 9, 9); R(ctx, acc, X(lx + 1), Y(ly + 1), 7, 7); R(ctx, mix(acc, P.white, 0.4), X(lx + 1), Y(ly + 1), 7, 1);
  if (view.mark) view.mark(ctx, KIT, X(lx + 1), Y(ly + 1)); else markIn(ctx, vertical, X(lx + 1), Y(ly + 1));
  const light = f.plate === P.white || f.plate === P.s5;
  const txt = light ? P.t0 : (night ? P.y3 : P.c4);
  lines.forEach((l, i) => drawText(ctx, l, X(px + 5 + logoW + ((tw - textWidth(l)) >> 1)), Y(py + (lines.length > 1 ? 4 + i * 7 : 5)), txt));
  // gooseneck lamps over the sign
  for (const gx of [px + 8, px + pw - 9]) {
    R(ctx, INK, X(gx), Y(py - 5), 1, 4); R(ctx, INK, X(gx - 1), Y(py - 6), 3, 2); R(ctx, night ? P.y3 : P.s3, X(gx), Y(py - 5), 1, 1);
    if (night) { ctx.fillStyle = 'rgba(251,233,166,0.25)'; ctx.fillRect(X(gx - 3), Y(py - 3), 7, 3); }
  }

  // sidewalk, curb, road
  const sw0 = ROOM_H, swH = STREET_H;
  pixelFill(ctx, 0, Y(sw0), EXW, EY0 + EXH - sw0, (cx, cy) => {
    const x = cx + EX0, y = cy + EY0;
    let c;
    if (y < sw0 + swH) {
      const ly = y - sw0, lx = (x + 400) % 16;
      c = (lx === 15 || ly % 12 === 11) ? P.s3 : (lx === 0 || ly % 12 === 0) ? P.s5 : P.s4;
      if (((x * 5 + y * 3) % 31) === 0) c = mix(P.s4, P.s3, 0.5);
    } else if (y < sw0 + swH + 4) {
      const ly = y - sw0 - swH; c = ly === 0 ? P.s5 : ly === 1 ? P.s3 : ly === 2 ? P.s2 : INK;
    } else {
      c = ((x * 7 + y * 13) % 17 === 0) ? P.s1 : (((x * 3 + y * 5) % 23 === 0) ? mix(P.s0, P.s2, 0.5) : P.s0);
      const ry = y - sw0 - swH - 4;
      if (ry >= 26 && ry <= 27 && ((x + 400) % 24) < 12) c = P.y2;
    }
    return c;
  });
  // shadow of the building onto the sidewalk + door step
  R(ctx, 'rgba(27,23,38,0.25)', X(EX0), Y(sw0), EXW, 2);
  const dx = DOOR_X0 - 3;
  R(ctx, INK, X(dx), Y(sw0), 22, 4); R(ctx, P.c3, X(dx + 1), Y(sw0), 20, 2); R(ctx, P.c2, X(dx + 1), Y(sw0 + 2), 20, 1);
  // night: warm light spilling out of the doorway
  if (night) { ctx.fillStyle = 'rgba(251,233,166,0.18)'; ctx.fillRect(X(dx - 1), Y(sw0 + 4), 24, 8); }

  if (view.front) view.front(ctx, KIT, env);
  // punch the hole for the room
  ctx.clearRect(X(RX0), Y(0), FULL_W, ROOM_H);
  return cv;
}
// What the rooms and views modules draw with (rooms/*.js).
export const KIT = { P, INK, SH, SH2, R, box, frameRect, shadow, disc, mix, pixelFill, drawText, textWidth, hash2, mulberry32, hashStr, skyColors, windowGlass, facadeFill: (ctx, f, x, y, w, h) => facadeFill(ctx, f, x, y, w, h), drawRug, makeCanvas };
function hexA(hex, a) { const [r, g, b] = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; }
// a tiny symbol per vertical in a 7x7 square
function markIn(ctx, vertical, x, y) {
  const c = INK;
  if (vertical === 'healthcare') { R(ctx, P.white, x + 2, y + 1, 3, 5); R(ctx, P.white, x + 1, y + 2, 5, 3); R(ctx, P.r2, x + 3, y + 2, 1, 3); R(ctx, P.r2, x + 2, y + 3, 3, 1); }
  else if (vertical === 'legal') { R(ctx, c, x + 3, y + 1, 1, 5); R(ctx, c, x + 1, y + 2, 5, 1); R(ctx, c, x + 1, y + 3, 1, 2); R(ctx, c, x + 5, y + 3, 1, 2); R(ctx, c, x + 2, y + 5, 3, 1); }
  else if (vertical === 'insurance') { R(ctx, c, x + 1, y + 1, 5, 1); R(ctx, c, x + 1, y + 1, 1, 3); R(ctx, c, x + 5, y + 1, 1, 3); R(ctx, c, x + 2, y + 4, 1, 1); R(ctx, c, x + 4, y + 4, 1, 1); R(ctx, c, x + 3, y + 5, 1, 1); }
  else { R(ctx, c, x + 1, y + 2, 5, 1); R(ctx, c, x + 2, y + 1, 3, 1); R(ctx, c, x + 1, y + 5, 5, 1); R(ctx, c, x + 2, y + 3, 1, 2); R(ctx, c, x + 4, y + 3, 1, 2); }
}

// Registers (once per company + darkness bucket) and returns the texture keys for the room and the exterior.
export function companyTextures(scene, { id, name, vertical, dark = 0 }) {
  const bucket = Math.round((dark || 0) * 5);
  const d = bucket / 5;
  const base = 'int_' + (hashStr(String(id) + '|' + name) % 1e8) + '_' + bucket;
  const room = base + '_room', ext = base + '_ext';
  if (!scene.textures.exists(room)) scene.textures.addCanvas(room, drawRoom(vertical, { id, name, dark: d }));
  if (!scene.textures.exists(ext)) scene.textures.addCanvas(ext, drawExterior(vertical, { id, name, dark: d }));
  return { room, ext };
}
