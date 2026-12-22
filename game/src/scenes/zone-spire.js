// Inside the Spire: one room per floor, the same Zone scene with a baked room instead of a tile map.
// Each floor has a floor master behind a lectern (talk to them to take the floor's questions), a lift to any
// floor you have reached, stairs up (barred until you clear the floor) and stairs down (floor 1 has the front door).
// The look follows the band (basics, evals, safety, then the scoping, design, cloud and summit wings) and the windows
// show the view rising as you climb: city, clouds, sky above the clouds, dusk, then space.
// Each floor also has a resident to chat with and two notes on the floor; the notes teach the idea behind the
// master's questions and show beside them once found.
import Phaser from 'phaser';
import { bus } from '../bus.js';
import { A, ensurePerson } from '../world/assets.js';
import { world } from '../world/state.js';
import { sfx } from '../audio/audio.js';
import { makeCanvas, hash2, shade, mulberry32 } from '../world/util.js';
import { drawText, textWidth } from '../world/pixelfont.js';
import { TOWER, TOP, rulesOf, loadTower, floorOf, floorLabel, masterOf, themeOf, currentRun, lifeOf, findNote, notesFound, starText, pieceOf, totalStars } from '../core/tower.js';

const T = 16;
export const ROOM = { w: 24, h: 16 };              // tiles: 384 x 256 px
const RW = ROOM.w * T, RH = ROOM.h * T;
const NIGHT_DEPTH = 9000;
const WALL = 64;                                     // back wall height in px
const SIDE = 12;                                     // side wall width
const FRONT = RH - 12;                               // top of the front wall
const CX = RW / 2;
export const SPOTS = {
  lift: { x: 44, y: WALL + 2 },
  up: { x: 336, y: WALL + 2 },
  down: { x: 44, y: 170 },
  master: { x: CX, y: 118 },
  door: { x: CX, y: FRONT - 18 },
};
const LIFT = { x0: 22, x1: 66 };
const STAIRS_UP = { x0: 312, x1: 360, y0: 10 };
const WELL = { x0: 20, x1: 68, y0: 196 };
const DOOR_GAP = { x0: CX - 16, x1: CX + 16 };
const WINDOWS = [{ x: 88, y: 14, w: 40, h: 32 }, { x: 256, y: 14, w: 40, h: 32 }];
const SCONCES = [{ x: 142, y: 24 }, { x: 242, y: 24 }];
const MASTER_AT = { x: CX, y: 104 };
export const RESIDENT_AT = { x: 296, y: 198 };       // the floor's resident stands here (feet)
export const PIECE_AT = { x: 262, y: 94 };           // the floor's own object, under the right-hand window
export const NOTE_AT = { a: { x: 312, y: 104 }, b: { x: 86, y: 150 } }; // two notes on the floor, clear of furniture
const greeted = new Set();                           // floors whose master has said hello this session

const rectOn = (ctx) => (col, x, y, w, h) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };

function drawFloor(ctx, th) {
  const rect = rectOn(ctx);
  const y0 = WALL, y1 = FRONT;
  if (th.floorKind === 'planks') {
    for (let y = y0, row = 0; y < y1; y += 8, row++) {
      let x = SIDE - ((row * 13) % 40);
      while (x < RW - SIDE) {
        const len = 32 + (hash2(x + 3, row) % 3) * 8;
        const base = (hash2(x, row) % 2) ? th.floorA : th.floorB;
        rect(shade(base, ((hash2(row, x) % 5) - 2) * 0.03), x, y, len, 8);
        rect(shade(base, 0.12), x, y, len, 1);
        rect(shade(base, -0.35), x + len - 1, y, 1, 8);
        x += len;
      }
      rect(shade(th.floorB, -0.4), SIDE, y + 7, RW - SIDE * 2, 1);
    }
  } else if (th.floorKind === 'parquet') {
    for (let y = y0; y < y1; y += 16) for (let x = SIDE; x < RW - SIDE; x += 16) {
      const flip = ((x / 16) + (y / 16)) % 2;
      for (let k = 0; k < 4; k++) {
        const col = shade(k % 2 ? th.floorA : th.floorB, ((hash2(x + k, y) % 3) - 1) * 0.04);
        if (flip) { rect(col, x + k * 4, y, 4, 16); rect(shade(col, -0.3), x + k * 4 + 3, y, 1, 16); }
        else { rect(col, x, y + k * 4, 16, 4); rect(shade(col, -0.3), x, y + k * 4 + 3, 16, 1); }
      }
    }
  } else {
    for (let y = y0, row = 0; y < y1; y += 16, row++) for (let x = SIDE - (row % 2) * 8; x < RW - SIDE; x += 16) {
      const col = shade((hash2(x, y) % 2) ? th.floorA : th.floorB, ((hash2(y, x) % 5) - 2) * 0.04);
      rect(col, x, y, 16, 16); rect(shade(col, 0.14), x + 1, y + 1, 14, 1);
      rect(shade(th.floorB, -0.45), x, y + 15, 16, 1); rect(shade(th.floorB, -0.45), x + 15, y, 1, 16);
    }
  }
  // soft shadow under the back wall
  for (let k = 0; k < 6; k++) rect(`rgba(11,12,20,${0.28 - k * 0.045})`, SIDE, y0 + k, RW - SIDE * 2, 1);
}

function drawRug(ctx, th, boss) {
  const rect = rectOn(ctx);
  const x = CX - 48, y = 90, w = 96, h = 92;
  rect('#0b0c14', x - 1, y - 1, w + 2, h + 2); rect(th.rug, x, y, w, h);
  rect(th.trim, x + 3, y + 3, w - 6, 1); rect(th.trim, x + 3, y + h - 4, w - 6, 1); rect(th.trim, x + 3, y + 3, 1, h - 6); rect(th.trim, x + w - 4, y + 3, 1, h - 6);
  for (let yy = y + 8; yy < y + h - 8; yy += 8) for (let xx = x + 8 + ((yy - y) % 16 ? 4 : 0); xx < x + w - 8; xx += 8) rect(shade(th.rug, 0.22), xx, yy, 2, 2);
  for (let xx = x + 2; xx < x + w - 2; xx += 4) { rect(shade(th.trim, -0.2), xx, y - 3, 2, 2); rect(shade(th.trim, -0.2), xx, y + h + 1, 2, 2); } // fringe
  if (boss) { // the landing's emblem: a ring with a star
    const cx = CX, cy = y + h / 2 + 8;
    for (let a = 0; a < 64; a++) { const t = (a / 64) * Math.PI * 2; rect(th.trim, Math.round(cx + Math.cos(t) * 22), Math.round(cy + Math.sin(t) * 14), 2, 2); }
    rect(th.trim, cx - 1, cy - 8, 2, 16); rect(th.trim, cx - 8, cy - 1, 16, 2); rect(shade(th.trim, 0.3), cx - 3, cy - 3, 6, 6);
  }
}

// What a window shows: the city close by on the lower floors, rooftops and clouds in the middle, sky at the top.
function drawView(ctx, wx, wy, w, h, n, salt) {
  const rect = rectOn(ctx);
  if (n > 12) { drawHighView(rect, wx, wy, w, h, n, salt); return; }
  const high = n >= 10;
  const sky = high ? ['#1d2a5e', '#2c3f86', '#4a62b0'] : n >= 7 ? ['#6fa8e8', '#92c0f0', '#bcdcf8'] : ['#8fc4f4', '#acd4f6', '#d2e8fa'];
  for (let i = 0; i < h; i++) rect(sky[Math.min(2, Math.floor(i / h * 3))], wx, wy + i, w, 1);
  const r = mulberry32(n * 97 + salt);
  if (high) {
    for (let i = 0; i < 9; i++) rect(r() < 0.3 ? '#ffe9a8' : '#e8eeff', wx + Math.floor(r() * w), wy + Math.floor(r() * h * 0.6), 1, 1);
    if (n === 12 && salt) { rect('#f6e7b0', wx + w - 12, wy + 5, 6, 6); rect('#fff7d6', wx + w - 11, wy + 6, 3, 3); }
    // a sea of cloud below
    for (let x = 0; x < w; x += 6) { const cy = wy + h - 9 + Math.floor(r() * 3); rect('#e6ecf8', wx + x, cy, 8, wy + h - cy); rect('#ffffff', wx + x + 1, cy, 5, 1); }
    return;
  }
  // skyline: the horizon sinks as you climb
  const base = wy + h, top = wy + Math.round(h * (0.25 + Math.min(0.7, (n - 1) * 0.11)));
  const cols = ['#5b5f78', '#6a6e8a', '#4e5268', '#7a6e8a', '#5e6e7e'];
  for (let x = 0; x < w;) {
    const bw = 4 + Math.floor(r() * 6), bh = Math.max(2, Math.floor((base - top) * (0.4 + r() * 0.6)));
    const col = cols[Math.floor(r() * cols.length)];
    rect(col, wx + x, base - bh, Math.min(bw, w - x), bh); rect(shade(col, 0.15), wx + x, base - bh, Math.min(bw, w - x), 1);
    for (let yy = base - bh + 2; yy < base - 1; yy += 3) for (let xx = x + 1; xx < Math.min(x + bw, w) - 1; xx += 2) if (r() < 0.35) rect('#f2d68a', wx + xx, yy, 1, 1);
    x += bw;
  }
  if (n >= 4) { // clouds drifting past
    const cy = wy + 4 + Math.floor(r() * 8), cx = wx + Math.floor(r() * (w - 14));
    rect('#ffffff', cx, cy, 12, 3); rect('#ffffff', cx + 3, cy - 2, 6, 2); rect('#dfe9f6', cx, cy + 3, 12, 1);
    if (n >= 7) { const c2 = wx + Math.floor(r() * (w - 16)); rect('#f4f8ff', c2, wy + h - 10, 16, 3); rect('#f4f8ff', c2 + 4, wy + h - 12, 7, 2); }
  }
}

// Above floor 12: above the clouds by day (13-24), high blue sky (25-36), dusk (37-48), then space (49-60).
function drawHighView(rect, wx, wy, w, h, n, salt) {
  const tier = n <= 24 ? 0 : n <= 36 ? 1 : n <= 48 ? 2 : 3;
  const sky = [['#4f9be8', '#79b6f0', '#a8d2f8'], ['#245fc0', '#3f7ad6', '#6c9de6'], ['#3b2f6e', '#b8577a', '#f2a05a'], ['#07060f', '#0f0c22', '#1b1638']][tier];
  for (let i = 0; i < h; i++) rect(sky[Math.min(2, Math.floor(i / h * 3))], wx, wy + i, w, 1);
  const r = mulberry32(n * 97 + salt);
  if (tier === 3) {
    for (let i = 0; i < 22; i++) rect(r() < 0.25 ? '#ffe9a8' : '#e8eeff', wx + Math.floor(r() * w), wy + Math.floor(r() * h * 0.75), 1, 1);
    if (n === TOP && salt) { rect('#c98a4b', wx + 5, wy + 5, 7, 7); rect('#e8b26a', wx + 6, wy + 6, 4, 3); rect('#f6e7b0', wx + 2, wy + 8, 13, 1); }
    // the curve of the earth far below, with a thin line of air
    for (let x = 0; x < w; x++) {
      const dx = (x - w / 2) / (w * 0.8), y0 = wy + h - 7 + Math.round(h * 0.35 * dx * dx), d = wy + h - y0;
      if (d > 0) { rect('#2f6fb3', wx + x, y0, 1, d); rect('#8fd0ff', wx + x, y0, 1, 1); if (d > 3 && r() < 0.2) rect('#e8eef5', wx + x, y0 + 2, 1, 1); }
    }
    return;
  }
  if (tier < 2) { const sx = wx + w - 12; rect('#fff3b0', sx, wy + 4, 7, 7); rect('#ffffff', sx + 2, wy + 6, 3, 3); }
  else { const sx = wx + 4 + Math.floor(r() * (w - 14)); rect('#ffd27a', sx, wy + h - 13, 8, 5); rect('#fff0c0', sx + 2, wy + h - 12, 4, 2); }
  if (tier === 0) for (let i = 0; i < 2; i++) { const bx = wx + 3 + Math.floor(r() * (w - 8)), by = wy + 6 + Math.floor(r() * 8); rect('#3b3d4c', bx, by, 2, 1); rect('#3b3d4c', bx + 3, by, 2, 1); rect('#3b3d4c', bx + 2, by + 1, 1, 1); }
  if (tier === 1) for (let i = 0; i < 4; i++) rect('#e8eeff', wx + Math.floor(r() * w), wy + Math.floor(r() * h * 0.4), 1, 1);
  // the cloud sea, lower and further away as you climb
  const sea = tier === 2 ? ['#e8b0b8', '#ffd8c8'] : ['#e6ecf8', '#ffffff'], lift = tier === 0 ? 11 : 7;
  for (let x = 0; x < w; x += 6) { const cy = wy + h - lift + Math.floor(r() * 3); rect(sea[0], wx + x, cy, 8, wy + h - cy); rect(sea[1], wx + x + 1, cy, 5, 1); }
}
function drawBackWall(ctx, n, th, f) {
  const rect = rectOn(ctx);
  rect('#0b0c14', 0, 0, RW, 6);
  rect(th.wall, 0, 6, RW, WALL - 6);
  for (let x = SIDE; x < RW; x += 24) rect(shade(th.wall, -0.08), x, 6, 1, WALL - 26); // panel seams
  rect(shade(th.wall, 0.12), 0, 6, RW, 2);
  rect(th.wallDark, 0, WALL - 20, RW, 16);                                          // wainscot
  rect(shade(th.wallDark, 0.15), 0, WALL - 20, RW, 1);
  for (let x = SIDE + 6; x < RW; x += 24) rect(shade(th.wallDark, -0.15), x, WALL - 17, 14, 10);
  rect(th.trim, 0, WALL - 21, RW, 1);
  rect('#2a1e16', 0, WALL - 4, RW, 4);                                              // skirting
  // windows
  WINDOWS.forEach((wd, i) => {
    rect('#0b0c14', wd.x - 2, wd.y - 2, wd.w + 4, wd.h + 4);
    drawView(ctx, wd.x, wd.y, wd.w, wd.h, n, i);
    rect('#0b0c14', wd.x + wd.w / 2 - 1, wd.y, 2, wd.h); rect('#0b0c14', wd.x, wd.y + wd.h / 2 - 1, wd.w, 2);
    rect('rgba(255,255,255,0.18)', wd.x + 2, wd.y + 2, 3, 8);
    rect(th.trim, wd.x - 3, wd.y + wd.h + 2, wd.w + 6, 2); rect(shade(th.trim, -0.35), wd.x - 3, wd.y + wd.h + 4, wd.w + 6, 1);
  });
  // name plate
  const l1 = `FLOOR ${n}`, l2 = f.name.toUpperCase();
  const pw = Math.max(textWidth(l1), textWidth(l2)) + 14, px = Math.round(CX - pw / 2), py = 10;
  rect('#0b0c14', px - 1, py - 1, pw + 2, 22); rect('#23243a', px, py, pw, 20); rect(th.trim, px, py, pw, 2);
  drawText(ctx, l1, Math.round(CX - textWidth(l1) / 2), py + 5, th.trim);
  drawText(ctx, l2, Math.round(CX - textWidth(l2) / 2), py + 12, '#f4f1e8');
  if (f.boss) { // banners either side of the plate on a landing
    for (const bx of [px - 16, px + pw + 6]) { rect('#0b0c14', bx - 1, 8, 12, 30); rect('#a8323c', bx, 9, 10, 26); rect(th.trim, bx, 9, 10, 2); rect('#0b0c14', bx + 4, 31, 2, 4); rect(th.trim, bx + 3, 17, 4, 4); }
  }
  // sconces (their glow is added by the scene)
  for (const s of SCONCES) { rect('#0b0c14', s.x - 3, s.y, 6, 8); rect('#3b3d4c', s.x - 2, s.y + 1, 4, 6); rect('#f2c14e', s.x - 1, s.y - 3, 2, 3); rect('#fff1b8', s.x, s.y - 2, 1, 1); }
  // the lift
  rect('#0b0c14', LIFT.x0, 12, LIFT.x1 - LIFT.x0, WALL - 12);
  rect('#5f6378', LIFT.x0 + 1, 13, LIFT.x1 - LIFT.x0 - 2, WALL - 14);
  rect('#0b0c14', LIFT.x0 + 4, 22, LIFT.x1 - LIFT.x0 - 8, WALL - 22);
  const dw = (LIFT.x1 - LIFT.x0 - 10) / 2;
  for (const dx of [LIFT.x0 + 5, LIFT.x0 + 5 + dw]) { rect('#9aa0b8', dx, 23, dw, WALL - 24); rect('#b9bfd4', dx + 1, 24, 2, WALL - 27); rect('#7a7f95', dx + dw - 2, 23, 1, WALL - 24); }
  rect('#0b0c14', CXof(LIFT) - 7, 14, 14, 7); drawText(ctx, String(n), CXof(LIFT) - Math.floor(textWidth(String(n)) / 2), 15, '#f08a4b');
  rect('#0b0c14', LIFT.x1 + 1, 34, 5, 9); rect('#c9c3b0', LIFT.x1 + 2, 35, 3, 7); rect('#f08a4b', LIFT.x1 + 3, 36, 1, 2); rect('#8fd0ff', LIFT.x1 + 3, 39, 1, 2);
  // stairs up, or the top floor's alcove
  const s = STAIRS_UP;
  rect('#0b0c14', s.x0 - 2, s.y0 - 2, s.x1 - s.x0 + 4, WALL - s.y0 + 2);
  if (n < TOP) {
    const steps = 6, sh = (WALL - s.y0) / steps;
    for (let i = 0; i < steps; i++) {
      const y = WALL - (i + 1) * sh, k = i / steps;
      rect(shade(th.floorA, -0.1 - k * 0.55), s.x0, y, s.x1 - s.x0, sh);
      rect(shade(th.floorA, 0.1 - k * 0.55), s.x0, y, s.x1 - s.x0, 2);
    }
    rect('#2a1e16', s.x0, s.y0, 3, WALL - s.y0); rect('#2a1e16', s.x1 - 3, s.y0, 3, WALL - s.y0);       // rails
    rect(th.trim, s.x0 + 1, s.y0, 1, WALL - s.y0); rect(th.trim, s.x1 - 2, s.y0, 1, WALL - s.y0);
  } else {
    drawView(ctx, s.x0, s.y0, s.x1 - s.x0, WALL - s.y0 - 4, TOP, 7);
    rect(th.trim, s.x0, WALL - 6, s.x1 - s.x0, 2);
    const lab = 'TOP'; drawText(ctx, lab, Math.round((s.x0 + s.x1) / 2 - textWidth(lab) / 2), WALL - 14, '#0b0c14');
  }
}
function CXof(r) { return Math.round((r.x0 + r.x1) / 2); }

function drawShell(ctx, n, th) {
  const rect = rectOn(ctx);
  rect('#0b0c14', 0, 0, SIDE, RH); rect(shade(th.wallDark, -0.35), 2, 6, SIDE - 4, RH - 8);
  rect('#0b0c14', RW - SIDE, 0, SIDE, RH); rect(shade(th.wallDark, -0.35), RW - SIDE + 2, 6, SIDE - 4, RH - 8);
  rect('#0b0c14', 0, FRONT, RW, RH - FRONT); rect(shade(th.wallDark, -0.25), 2, FRONT + 2, RW - 4, RH - FRONT - 4);
  rect(th.trim, SIDE, FRONT, RW - SIDE * 2, 1);
  if (n === 1) { // the front door: a gap with a mat and daylight on the floor
    rect(shade(th.floorA, 0.05), DOOR_GAP.x0, FRONT, DOOR_GAP.x1 - DOOR_GAP.x0, RH - FRONT);
    rect('rgba(255,236,170,0.18)', DOOR_GAP.x0, FRONT - 22, DOOR_GAP.x1 - DOOR_GAP.x0, 22);
    rect('#0b0c14', DOOR_GAP.x0 - 2, FRONT - 1, 2, RH - FRONT + 1); rect('#0b0c14', DOOR_GAP.x1, FRONT - 1, 2, RH - FRONT + 1);
    rect('#5a3a26', CX - 12, FRONT - 10, 24, 9); rect('#6e4a30', CX - 11, FRONT - 9, 22, 7);
    for (let x = CX - 10; x < CX + 10; x += 3) rect('#4a2e1e', x, FRONT - 8, 1, 5);
  }
  if (n > 1) { // the stairwell down
    const w = WELL;
    rect('#0b0c14', w.x0 - 2, w.y0 - 2, w.x1 - w.x0 + 4, FRONT - w.y0 + 2);
    const steps = 6, sh = (FRONT - w.y0) / steps;
    for (let i = 0; i < steps; i++) { const y = w.y0 + i * sh, k = i / steps; rect(shade(th.floorA, -0.05 - k * 0.6), w.x0, y, w.x1 - w.x0, sh); rect(shade(th.floorA, 0.12 - k * 0.6), w.x0, y, w.x1 - w.x0, 1); }
    rect('#2a1e16', w.x0 - 4, w.y0 - 6, w.x1 - w.x0 + 8, 4); rect(th.trim, w.x0 - 4, w.y0 - 6, w.x1 - w.x0 + 8, 1);   // railing
    rect('#2a1e16', w.x1 + 1, w.y0 - 6, 3, FRONT - w.y0 + 6); rect(th.trim, w.x1 + 1, w.y0 - 6, 1, FRONT - w.y0 + 6);
    for (let x = w.x0; x < w.x1; x += 8) rect('#2a1e16', x, w.y0 - 2, 2, 3);
  }
}

function roomTexture(z, n) {
  const key = `spire_room_${n}`;
  if (z.textures.exists(key)) return key;
  const th = themeOf(n), f = floorOf(n);
  const [c, ctx] = makeCanvas(RW, RH);
  drawFloor(ctx, th);
  drawRug(ctx, th, !!f.boss);
  drawShell(ctx, n, th);
  drawBackWall(ctx, n, th, f);
  z.textures.addCanvas(key, c);
  return key;
}

function lecternTexture(z, n) {
  const th = themeOf(n), key = `spire_lectern_${th.floorKind}`;
  if (z.textures.exists(key)) return key;
  const [c, ctx] = makeCanvas(30, 18); const rect = rectOn(ctx);
  rect('#0b0c14', 0, 0, 30, 18); rect('#6e4a30', 1, 1, 28, 16); rect('#8a5a36', 1, 1, 28, 3); rect(th.trim, 1, 4, 28, 1);
  rect('#5a3a26', 4, 7, 22, 8); rect('#0b0c14', 14, 8, 2, 6); rect('#f4f1e8', 6, 1, 8, 2); rect('#e8e0c8', 16, 1, 8, 2);
  z.textures.addCanvas(key, c);
  return key;
}

function gateTexture(z) {
  const key = 'spire_gate';
  if (z.textures.exists(key)) return key;
  const w = STAIRS_UP.x1 - STAIRS_UP.x0, h = WALL - STAIRS_UP.y0;
  const [c, ctx] = makeCanvas(w, h); const rect = rectOn(ctx);
  rect('#0b0c14', 0, 0, w, 3); rect('#0b0c14', 0, h - 3, w, 3);
  rect('#3b3d4c', 1, 1, w - 2, 1); rect('#3b3d4c', 1, h - 2, w - 2, 1);
  for (let x = 2; x < w - 1; x += 6) { rect('#0b0c14', x, 0, 3, h); rect('#7a7f95', x + 1, 1, 1, h - 2); }
  rect('#0b0c14', w / 2 - 5, h / 2 - 5, 10, 10); rect('#b8902e', w / 2 - 4, h / 2 - 4, 8, 8); rect('#0b0c14', w / 2 - 1, h / 2 - 2, 2, 4);
  z.textures.addCanvas(key, c);
  return key;
}

// Furniture from the props atlas, by band. Kept clear of the lift, stairs, lectern and door (the test checks this).
export function roomProps(n) {
  const out = [];
  const add = (name, x, y) => out.push({ name, x, y });
  add('plant_pot', 80, WALL + 14); add('plant_pot', 304, WALL + 14);
  if (n <= 4) { add('bookshelf', 30, 126); add('water_cooler', 356, 128); add('bench', 346, 180); }
  else if (n <= 8) { add('bookshelf', 30, 126); add('desk_computer', 348, 126); add('chair', 348, 146); add('whiteboard', 348, 196); }
  else if (n <= 12) { add('whiteboard', 32, 128); add('sofa', 346, 140); add('plant_pot', 360, 196); }
  else if (n <= 24) { add('whiteboard', 32, 128); add('desk_computer', 348, 126); add('chair', 348, 146); add('plant_pot', 360, 196); }
  else if (n <= 36) { add('bookshelf', 30, 126); add('desk_computer', 348, 126); add('chair', 348, 146); add('whiteboard', 348, 196); }
  else if (n <= 48) { add('bookshelf', 30, 126); add('sofa', 346, 140); add('plant_pot', 360, 196); }
  else { add('whiteboard', 32, 128); add('water_cooler', 356, 128); add('bench', 346, 180); }
  if (n === 1) { add('sofa', 46, 232); add('plant_pot', CX - 28, 238); add('plant_pot', CX + 28, 238); add('bench', 290, 236); }
  else { add('bench', 112, 236); add('bench', 272, 236); }
  return out;
}

function buildMaster(z, n) {
  const m = masterOf(n);
  let spec; try { spec = A.people.lookFor(m.id, m.title, { seed: m.seed }); } catch (e) { spec = null; }
  const key = ensurePerson(z, `ppl_${m.id}`, spec || A.people.lookFor(m.id, ''));
  const s = z.add.sprite(MASTER_AT.x, MASTER_AT.y, key, 0).setOrigin(0.5, 1).setDepth(MASTER_AT.y);
  s.play(`${key}_idle_down`);
  z.master = { s, key, m, line: 0, door: SPOTS.master };
  z.add.image(CX, MASTER_AT.y + 14, lecternTexture(z, n)).setOrigin(0.5, 1).setDepth(MASTER_AT.y + 14);
  z.addStatic(CX - 15, MASTER_AT.y - 4, 30, 18);
}

function noteTexture(z) {
  if (z.textures.exists('spire_note')) return 'spire_note';
  const [c, ctx] = makeCanvas(12, 10); const rect = rectOn(ctx);
  rect('#0b0c14', 0, 1, 12, 9); rect('#f4f1e8', 1, 2, 10, 7); rect('#d9d2bd', 8, 2, 3, 3); rect('#0b0c14', 8, 2, 1, 1);
  rect('#7a7f95', 3, 4, 5, 1); rect('#7a7f95', 3, 6, 6, 1);
  z.textures.addCanvas('spire_note', c);
  return 'spire_note';
}
function sparkleTexture(z) {
  if (z.textures.exists('spire_sparkle')) return 'spire_sparkle';
  const [c, ctx] = makeCanvas(7, 7); const rect = rectOn(ctx);
  rect('#f2c14e', 3, 0, 1, 7); rect('#f2c14e', 0, 3, 7, 1); rect('#fff6d0', 3, 3, 1, 1);
  z.textures.addCanvas('spire_sparkle', c);
  return 'spire_sparkle';
}
// The floor's own object, drawn small in the room's pixel style. 26 x 28, feet at the bottom.
const PW = 26, PH = 28;
function pieceTexture(z, id) {
  const key = `spire_piece_${id}`;
  if (z.textures.exists(key)) return key;
  const [c, ctx] = makeCanvas(PW, PH); const r = rectOn(ctx), K = '#0b0c14';
  const legs = (col) => { r(K, 3, 22, 3, 6); r(K, 20, 22, 3, 6); r(col, 4, 22, 1, 5); r(col, 21, 22, 1, 5); };
  if (id === 'board') {           // cork board on legs, pinned requests
    legs('#6e4a30'); r(K, 1, 2, 24, 21); r('#6e4a30', 2, 3, 22, 19); r('#c49a5c', 3, 4, 20, 17);
    r('#f4f1e8', 5, 6, 6, 5); r('#f2c14e', 13, 5, 7, 6); r('#e8e0c8', 6, 13, 7, 6); r('#9fd0ff', 15, 13, 6, 5);
    r('#c84a3c', 7, 6, 1, 1); r('#c84a3c', 16, 5, 1, 1); r('#c84a3c', 9, 13, 1, 1); r('#c84a3c', 17, 13, 1, 1);
  } else if (id === 'cabinet') {  // pigeonholes with letters
    r(K, 0, 1, 26, 27); r('#6e4a30', 1, 2, 24, 25); r('#8a5a36', 1, 2, 24, 2);
    for (let y = 5; y < 25; y += 7) for (let x = 2; x < 24; x += 8) { r('#3a2618', x, y, 7, 6); if ((x + y) % 3) r('#f4f1e8', x + 1, y + 2, 5, 3); }
  } else if (id === 'files') {    // grey filing cabinet
    r(K, 3, 1, 20, 27); r('#7a7f95', 4, 2, 18, 25); r('#9aa0b5', 4, 2, 18, 2);
    for (const y of [5, 13, 21]) { r('#5a5f73', 5, y, 16, 6); r('#d9d2bd', 11, y + 2, 4, 1); r('#f4f1e8', 7, y - 1, 4, 1); }
  } else if (id === 'scales') {   // brass balance on a stand
    r(K, 7, 24, 12, 4); r('#b8902e', 8, 25, 10, 2); r(K, 12, 6, 2, 19); r('#d4ad4a', 12, 7, 1, 17);
    r(K, 2, 6, 22, 2); r('#d4ad4a', 3, 6, 20, 1); r(K, 2, 8, 1, 6); r(K, 23, 8, 1, 4);
    r(K, 0, 14, 7, 3); r('#d4ad4a', 1, 14, 5, 2); r(K, 19, 12, 7, 3); r('#d4ad4a', 20, 12, 5, 2); r('#f2c14e', 12, 4, 2, 2);
  } else if (id === 'papers') {   // a table with graded stacks
    legs('#5a3a26'); r(K, 0, 17, 26, 6); r('#8a5a36', 1, 18, 24, 4);
    for (const [x, h] of [[3, 9], [10, 13], [17, 7]]) { r(K, x - 1, 17 - h - 1, 8, h + 1); r('#f4f1e8', x, 17 - h, 6, h); for (let y = 17 - h + 2; y < 17; y += 3) r('#d9d2bd', x, y, 6, 1); }
    r('#c84a3c', 12, 6, 2, 2);
  } else if (id === 'scope') {    // brass telescope on a tripod, aimed at the window
    r(K, 12, 14, 2, 10); r(K, 6, 22, 2, 6); r(K, 18, 22, 2, 6); r(K, 7, 21, 12, 2);
    r('#5a5f73', 6, 23, 1, 4); r('#5a5f73', 19, 23, 1, 4);
    for (let k = 0; k < 6; k++) { r(K, 5 + k * 3, 14 - k * 2, 5, 5); r('#b8902e', 6 + k * 3, 15 - k * 2, 3, 3); }
    r('#9fd0ff', 22, 3, 3, 2);
  } else if (id === 'lever') {    // stone block with an iron lever
    r(K, 2, 14, 22, 14); r('#7a7f95', 3, 15, 20, 12); r('#9aa0b5', 3, 15, 20, 2); r('#5a5f73', 8, 20, 10, 2);
    r(K, 14, 2, 3, 14); r('#3b3d4c', 15, 3, 1, 12); r(K, 12, 0, 7, 4); r('#c84a3c', 13, 1, 5, 2);
  } else if (id === 'evidence') { // table with boxes and a tag
    legs('#5a3a26'); r(K, 0, 17, 26, 6); r('#6e4a30', 1, 18, 24, 4);
    r(K, 2, 8, 11, 10); r('#c49a5c', 3, 9, 9, 8); r('#8a5a36', 3, 12, 9, 1); r(K, 14, 11, 10, 7); r('#c49a5c', 15, 12, 8, 5);
    r('#f4f1e8', 17, 9, 5, 3); r(K, 19, 12, 1, 1);
  } else if (id === 'lamp') {     // signal lamp on a post
    r(K, 11, 10, 4, 18); r('#5a5f73', 12, 11, 2, 16); r(K, 6, 24, 14, 4); r('#5a5f73', 7, 25, 12, 2);
    r(K, 6, 0, 14, 11); r('#3b3d4c', 7, 1, 12, 9); r('#f2c14e', 9, 3, 8, 5); r('#fff6d0', 11, 4, 3, 2);
  } else if (id === 'kanban') {   // planning board on legs, three columns of sticky notes
    legs('#5a5f73'); r(K, 1, 2, 24, 21); r('#5a5f73', 2, 3, 22, 19); r('#e8eef5', 3, 4, 20, 17);
    r('#9aa0b5', 9, 4, 1, 17); r('#9aa0b5', 16, 4, 1, 17);
    for (const [x, ys, col] of [[4, [5, 10, 15], '#f2c14e'], [10, [5, 10], '#9fd0ff'], [17, [5], '#8fd08a']]) for (const y of ys) r(col, x, y, 5, 4);
  } else if (id === 'blueprint') { // drafting table with a blueprint
    legs('#5a3a26'); r(K, 0, 9, 26, 14); r('#2f5fa8', 1, 10, 24, 11); r('#8a5a36', 1, 21, 24, 2);
    for (let x = 3; x < 24; x += 4) r('#4a78c0', x, 10, 1, 11);
    r('#e8eef5', 4, 12, 7, 1); r('#e8eef5', 4, 12, 1, 6); r('#e8eef5', 10, 12, 1, 6); r('#e8eef5', 4, 17, 7, 1);
    r('#e8eef5', 11, 14, 4, 1); r('#e8eef5', 15, 13, 6, 4); r('#2f5fa8', 16, 14, 4, 2); r('#f2c14e', 21, 7, 2, 3);
  } else if (id === 'meter') {    // a cost meter: dial and a running total
    r(K, 3, 1, 20, 27); r('#5a5f73', 4, 2, 18, 25); r('#7a7f95', 4, 2, 18, 2);
    r(K, 6, 5, 14, 10); r('#f4f1e8', 7, 6, 12, 8); r('#c84a3c', 12, 8, 1, 5); r('#c84a3c', 13, 7, 1, 2); r('#9aa0b5', 8, 13, 10, 1);
    r(K, 6, 17, 14, 6); for (let x = 7; x < 19; x += 3) r('#8fd08a', x, 18, 2, 4);
  } else {                        // plinth with a star
    r(K, 4, 12, 18, 16); r('#9aa0b5', 5, 13, 16, 14); r('#c9cddb', 5, 13, 16, 2); r(K, 2, 10, 22, 3); r('#c9cddb', 3, 10, 20, 2);
    r('#f2c14e', 12, 1, 2, 9); r('#f2c14e', 8, 4, 10, 2); r('#f2c14e', 10, 2, 6, 6); r('#fff6d0', 12, 4, 2, 2);
  }
  z.textures.addCanvas(key, c);
  return key;
}
function buildPiece(z, n) {
  const pc = pieceOf(n); if (!pc) return;
  const img = z.add.image(PIECE_AT.x, PIECE_AT.y, pieceTexture(z, pc.id)).setOrigin(0.5, 1).setDepth(PIECE_AT.y);
  z.addStatic(PIECE_AT.x - 11, PIECE_AT.y - 8, 22, 8);
  const glow = z.add.image(PIECE_AT.x, PIECE_AT.y - 14, 'fx_glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(PIECE_AT.y + 1).setScale(0.7).setAlpha(0);
  z.piece = { img, glow, pc };
  lightPiece(z);
}
function lightPiece(z) {
  const p = z.piece; if (!p) return;
  const on = p.pc.kind ? !!TOWER.sorted[z.floor] : totalStars() > 0;
  p.glow.setAlpha(on ? 0.45 : 0);
}

function buildLife(z, n) {
  const life = lifeOf(n); if (!life) return;
  const r = life.resident;
  let spec; try { spec = A.people.lookFor(r.id, r.title, { seed: r.seed }); } catch (e) { spec = null; }
  const key = ensurePerson(z, `ppl_${r.id}`, spec || A.people.lookFor(r.id, ''));
  const s = z.add.sprite(RESIDENT_AT.x, RESIDENT_AT.y, key, 0).setOrigin(0.5, 1).setDepth(RESIDENT_AT.y);
  s.play(`${key}_idle_left`);
  z.addStatic(RESIDENT_AT.x - 6, RESIDENT_AT.y - 6, 12, 6);
  z.resident = { s, key, r, line: 0 };
  z.notes = {};
  const have = notesFound(n).map(x => x.id);
  for (const note of life.notes) {
    const at = NOTE_AT[note.id];
    const img = z.add.image(at.x, at.y, noteTexture(z)).setOrigin(0.5, 1).setDepth(at.y - 4);
    const spark = z.add.image(at.x + 5, at.y - 11, sparkleTexture(z)).setDepth(at.y - 3);
    const found = have.includes(note.id);
    if (found) { img.setAlpha(0.55); spark.setVisible(false); }
    else if (!world.reducedMotion) z.tweens.add({ targets: spark, alpha: 0.2, scale: 0.6, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    z.notes[note.id] = { img, spark, note, found };
  }
}
function residentLines(z) {
  const n = z.floor, m = masterOf(n), got = notesFound(n).length;
  const tip = got >= 2 ? `You found both notes. ${m.name} is ready when you are.`
    : got === 1 ? 'You found one note. The other one is somewhere in this room.'
      : `There are two notes lying around this floor. ${m.name}'s questions go easier once you have read them.`;
  return [z.resident.r.line, tip];
}
function readNote(z, id) {
  const n = z.floor, o = z.notes && z.notes[id]; if (!o) return;
  const fresh = findNote(n, id);
  sfx(fresh ? 'success' : 'paper');
  world.hud?.say(z, o.img, { key: 'spire-note', name: o.note.thing, text: o.note.text });
  if (!fresh) return;
  o.found = true; z.tweens.killTweensOf(o.spark); o.spark.setVisible(false); o.img.setAlpha(0.55);
  const got = notesFound(n).length;
  world.hud?.toast?.(got >= 2 ? `Both notes found on floor ${n}. ${starText(n)}` : `Note found (1 of 2). ${masterOf(n).name} will see it next to the questions.`, 3200);
}

function masterSay(z, text) {
  const g = z.master; if (!g) return;
  sfx('blip', { speaker: 'spire-master' });
  g.s.play(`${g.key}_idle_${Math.abs(z.player.x - g.s.x) < 24 ? 'down' : z.player.x < g.s.x ? 'left' : 'right'}`, true);
  world.hud?.say(z, g.s, { key: 'spire-master', name: `${g.m.name}, ${g.m.title}`, text });
}

function drawGate(z) {
  loadTower();
  const n = z.floor, open = n <= TOWER.top || n >= TOP;
  if (n >= TOP) return;
  if (!z.gate) {
    z.gate = z.add.image(STAIRS_UP.x0, STAIRS_UP.y0, gateTexture(z)).setOrigin(0, 0).setDepth(-9);
    z.gateBody = z.addStatic(STAIRS_UP.x0, WALL - 2, STAIRS_UP.x1 - STAIRS_UP.x0, 4);
  }
  if (open && z.gate.visible && z.gateShut) {
    z.gateShut = false;
    if (world.reducedMotion || !z.sys.isActive()) z.gate.setVisible(false);
    else z.tweens.add({ targets: z.gate, y: STAIRS_UP.y0 - 40, alpha: 0, duration: 700, ease: 'Sine.easeIn', onComplete: () => z.gate.setVisible(false) });
  } else if (!open) { z.gateShut = true; z.gate.setVisible(true).setAlpha(1).setY(STAIRS_UP.y0); }
  else z.gate.setVisible(false);
}

export const SPIRE_FLOOR_LAYOUT = {
  size: ROOM,
  exit: 'none',
  indoor: true,
  setup: z => loadTower(),
  spawn(z, from) {
    if (from === 'outside') return { x: CX, y: FRONT - 6, facing: 'up' };
    if (from === 'below') return { x: SPOTS.down.x, y: SPOTS.down.y + 14, facing: 'right' };
    if (from === 'above') return { x: SPOTS.up.x, y: WALL + 20, facing: 'down' };
    return { x: SPOTS.lift.x, y: WALL + 20, facing: 'down' };
  },
  ground(z) {
    const n = z.floor;
    z.add.image(0, 0, roomTexture(z, n)).setOrigin(0, 0).setDepth(-10);
    z.addStatic(0, 0, RW, WALL - 2);                       // back wall
    z.addStatic(0, 0, SIDE, RH); z.addStatic(RW - SIDE, 0, SIDE, RH);
    if (n === 1) { z.addStatic(0, FRONT + 2, DOOR_GAP.x0, RH - FRONT); z.addStatic(DOOR_GAP.x1, FRONT + 2, RW - DOOR_GAP.x1, RH - FRONT); }
    else { z.addStatic(0, FRONT + 2, RW, RH - FRONT); z.addStatic(WELL.x0 - 4, WELL.y0 - 4, WELL.x1 - WELL.x0 + 8, FRONT - WELL.y0 + 6); }
  },
  props: z => roomProps(z.floor),
  landmark(z) {
    drawGate(z);
    for (const s of SCONCES) {
      const glow = z.add.image(s.x, s.y - 2, 'fx_glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(NIGHT_DEPTH + 1).setScale(0.6).setAlpha(0);
      z.lamps.push({ glow, pool: null, sconce: true });
    }
  },
  guide(z) {
    buildMaster(z, z.floor);
    buildLife(z, z.floor);
    buildPiece(z, z.floor);
    const n = z.floor;
    if (!greeted.has(n)) {
      greeted.add(n);
      z.time.delayedCall(world.reducedMotion ? 200 : 650, () => { if (z.sys.isActive() && !document.body.classList.contains('rd-sheet-open')) masterSay(z, z.master.m.greet); });
    }
  },
  refresh(z) {
    const wasShut = z.gateShut;
    drawGate(z); lightPiece(z);
    if (wasShut && !z.gateShut) { sfx('levelup'); z.cheer = true; }
  },
  update(z) {
    if (z.cheer && !document.body.classList.contains('rd-sheet-open')) {
      z.cheer = false;
      masterSay(z, z.floor >= TOP ? 'That is the top. The whole Spire is yours.' : `The stairs are open. Floor ${z.floor + 1} is waiting.`);
    }
  },
  exitCheck(z) { // floor 1: walking out of the front door
    const p = z.player;
    if (z.floor === 1 && p.y > RH - 5 && p.body.velocity.y > 5 && p.x > DOOR_GAP.x0 && p.x < DOOR_GAP.x1) z.goFloor(0, 'inside');
  },
  hint(touch, z) {
    const m = masterOf(z.floor), f = floorOf(z.floor);
    const left = 2 - notesFound(z.floor).length;
    return `Floor ${z.floor}, ${f.name}. ${touch ? 'Tap' : 'Talk to'} ${m.name} ${touch ? 'to take' : 'for'} the floor's ${rulesOf(z.floor).count} questions.${left ? ` ${left === 2 ? 'Two notes are' : 'One note is'} still on the floor.` : ''}`;
  },
  spots(z) {
    const n = z.floor;
    const out = [{ kind: 'master', door: SPOTS.master, top: MASTER_AT.y - 30 }, { kind: 'lift', door: SPOTS.lift, top: 20 }];
    if (z.piece) out.push({ kind: 'piece', door: { x: PIECE_AT.x, y: PIECE_AT.y }, top: PIECE_AT.y - 32 });
    if (z.resident) out.push({ kind: 'resident', door: { x: RESIDENT_AT.x, y: RESIDENT_AT.y }, top: RESIDENT_AT.y - 34 });
    for (const id of Object.keys(z.notes || {})) out.push({ kind: 'note', id, door: NOTE_AT[id], top: NOTE_AT[id].y - 22 });
    if (n < TOP) out.push({ kind: 'up', door: SPOTS.up, top: 20 });
    if (n > 1) out.push({ kind: 'down', door: SPOTS.down, top: WELL.y0 - 26 });
    else out.push({ kind: 'door', door: SPOTS.door, top: FRONT - 30 });
    return out;
  },
  info(z, spot) {
    const n = z.floor, tap = world.touch, m = masterOf(n), f = floorOf(n);
    if (spot.kind === 'master') {
      const run = currentRun(), best = TOWER.best[n];
      const status = run && run.n === n && !run.done ? (f.boss ? 'The case is waiting where you left it.' : 'Your questions are waiting.')
        : n <= TOWER.top ? `Cleared${best != null ? `, best ${best} of ${rulesOf(n).count}` : ''}. Ask again for practice.`
          : `${floorLabel(f)}. Get ${rulesOf(n).clear} of ${rulesOf(n).count} ${f.boss ? 'marks' : 'right'} to open the stairs.`;
      return { title: `${m.name}, ${m.title}`, status: `${starText(n)} ${status}`, cls: 'ok', key: tap ? 'TAP TO TALK' : 'E TO TALK' };
    }
    if (spot.kind === 'piece') {
      const pc = z.piece.pc;
      if (!pc.kind) return { title: pc.thing, status: `Stars so far: ${totalStars()} of ${TOP * 3}.`, cls: 'done', key: tap ? 'TAP TO LOOK' : 'E TO LOOK' };
      return { title: pc.thing, status: TOWER.sorted[n] ? 'Sorted. Sort it again any time.' : 'A quick sort: four cards, two piles.', cls: TOWER.sorted[n] ? 'done' : 'ok', key: tap ? 'TAP TO SORT' : 'E TO SORT' };
    }
    if (spot.kind === 'resident') { const r = z.resident.r; return { title: `${r.name}, ${r.title}`, status: 'Works on this floor.', cls: 'done', key: tap ? 'TAP TO TALK' : 'E TO TALK' }; }
    if (spot.kind === 'note') {
      const o = z.notes[spot.id];
      return o.found ? { title: o.note.thing, status: 'Read. It shows next to the questions.', cls: 'done', key: tap ? 'TAP TO READ' : 'E TO READ' }
        : { title: o.note.thing, status: 'A note someone left here.', cls: 'ok', key: tap ? 'TAP TO READ' : 'E TO READ' };
    }
    if (spot.kind === 'lift') return { title: 'Lift', status: 'Rides to any floor you have reached.', cls: 'done', key: tap ? 'TAP TO RIDE' : 'E TO RIDE' };
    if (spot.kind === 'up') {
      if (n <= TOWER.top) return { title: `Stairs up to floor ${n + 1}`, status: floorOf(n + 1).name, cls: 'ok', key: tap ? 'TAP TO CLIMB' : 'E TO CLIMB' };
      return { title: 'Stairs up', status: `Barred. Get ${rulesOf(n).clear} of ${rulesOf(n).count} right with ${m.name} to open them.`, cls: 'done', key: tap ? 'TAP' : 'E' };
    }
    if (spot.kind === 'down') return { title: `Stairs down to floor ${n - 1}`, status: floorOf(n - 1).name, cls: 'done', key: tap ? 'TAP TO GO DOWN' : 'E TO GO DOWN' };
    return { title: 'Front door', status: 'Back out to the park.', cls: 'done', key: tap ? 'TAP TO LEAVE' : 'E TO LEAVE' };
  },
  interact(z, spot) {
    const n = z.floor;
    if (spot.kind === 'master' || spot.kind === 'lift' || (spot.kind === 'piece' && z.piece.pc.kind)) ['spire-master', 'spire-resident', 'spire-note'].forEach(k => world.hud?.hush(k));
    if (spot.kind === 'piece') {
      const pc = z.piece.pc;
      if (pc.kind) { sfx('paper'); z.stopMoving(); bus.emit('hud:tower', { sort: n }); return; }
      sfx('blip');
      const t = totalStars();
      world.hud?.say(z, z.piece.img, { key: 'spire-note', name: pc.thing, text: t ? `You have ${t} of ${TOP * 3} stars. Each floor gives three: clear it, find both notes, and get every question right in one try.` : 'Empty for now. Each floor gives three stars: clear it, find both notes, and get every question right in one try.' });
      return;
    }
    if (spot.kind === 'master') { sfx('blip'); z.stopMoving(); bus.emit('hud:tower', { floor: n }); return; }
    if (spot.kind === 'lift') { sfx('door'); z.stopMoving(); bus.emit('hud:tower', { lift: n }); return; }
    if (spot.kind === 'resident') { const r = z.resident.r; z.talk(z.resident, residentLines(z), 'spire-resident', `${r.name}, ${r.title}`); return; }
    if (spot.kind === 'note') { readNote(z, spot.id); return; }
    if (spot.kind === 'up') {
      if (n <= TOWER.top) { z.goFloor(n + 1, 'below'); return; }
      masterSay(z, `Not yet. The stairs open when you get ${rulesOf(n).clear} of my ${rulesOf(n).count} questions right. Come and talk to me.`);
      return;
    }
    if (spot.kind === 'down') { z.goFloor(n - 1, 'above'); return; }
    z.goFloor(0, 'inside');
  },
};
