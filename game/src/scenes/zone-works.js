// Blueprint Works' layout for the zone scene: an engineering works on a hillside by a stream, west of the city (the
// map, its levels and props: world/worksmap.js). The Drafting Hall (Draft and Test) on the middle shelf; the Test Rig
// on its raised pad, a wind tunnel where packets of traffic stream through and now and then one drops (Find the
// Break), with a pennant on its string for each part of your best run; four blueprint tables in the sunken garden
// (one per level; the sheet is pinned and the lantern lit once the level is open) and Wren, the chief draftsperson,
// at the foot of the grand stair. A weir drops the stream into the garden pond. The way back is the path east.
import Phaser from 'phaser';
import { bus } from '../bus.js';
import { A, ensurePerson } from '../world/assets.js';
import { world } from '../world/state.js';
import { sfx } from '../audio/audio.js';
import { makeCanvas } from '../world/util.js';
import { groundBase } from '../world/occlude.js';
import { drawText, textWidth } from '../world/pixelfont.js';
import { LEVELS, BRIEFS, loadWorks, worksLine, levelOpen, starsOf, WORKS, BREAK_N } from '../core/works.js';
import { WORKS_TERRAIN, HALL, RIG, WREN, TABLE_X, TABLE_ROW, WEIR, FALLS, STREAM, POND, NAPKIN, worksTile, worksProps } from '../world/worksmap.js';
import { drawTerrain, terrainWalk, puddlesOf } from '../world/terrain-draw.js';
import { waterFx } from '../world/water-fx.js';
import { SKIRT } from '../world/skirt.js';
export { worksTile, worksProps };

const T = 16;
const NIGHT_DEPTH = 9000;
const WREN_LINES = [
  'I\'m Wren. I run the drafting hall. Every brief in here is a real kind of deployment with the names filed off.',
  'Before you draw a box, ask who waits for the answer, how many of them, what it may change, and what data it touches.',
  'Draw the request path left to right, in the order a request meets each part. Order matters: redacting after the model is too late.',
  'Some customers want to hear it from you. Briefs marked review go to their table first: say what each part buys them, or take it off.',
  'If the steps never change, build a workflow. Save agents for when the model has to choose what to do next.',
  'Put the person in front of writes, not reads. The chat stays fast, and nothing changes without an OK.',
  'Customer text is data, never instructions. And if a teller can\'t open a file, the answer can\'t quote it.',
  'Do the bill on a napkin: chats a day, times tokens, times the price. The model call is nearly always the big line.',
  'An eval set is fifty real questions, answers an expert signed off, and every incident since. Run it before launch and keep watching after.',
];

// A barrel of rolled-up blueprints.
function drawRolls(z) {
  const key = 'works_rolls';
  if (!z.textures.exists(key)) {
    const [c, ctx] = makeCanvas(14, 20);
    const rect = (col, x, y, w, h) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
    [[2, 0], [5, 2], [8, 1], [4, 4]].forEach(([x, y]) => { rect('#0b0c14', x, y, 4, 10); rect('#6db1dc', x + 1, y + 1, 2, 9); rect('#e6f4fb', x + 1, y + 1, 2, 1); });
    rect('#0b0c14', 0, 9, 14, 11); rect('#874f3a', 1, 10, 12, 9); rect('#b37548', 1, 10, 3, 9); rect('#5c3830', 1, 13, 12, 1); rect('#5c3830', 1, 17, 12, 1);
    z.textures.addCanvas(key, c);
  }
  for (const p of z.props.filter(q => q.name === 'rolls')) { z.add.image(p.x, p.y, key).setOrigin(0.5, 1).setDepth(p.y); z.addStatic(p.x - 6, p.y - 5, 12, 5); }
}

// The Drafting Hall: a long brick studio with a saw-tooth glass roof and a blueprint banner.
function drawHall(z) {
  const { w, h } = HALL, key = 'works_hall';
  const winRects = [{ x: 14, y: 70 }, { x: 34, y: 70 }, { x: 100, y: 70 }, { x: 120, y: 70 }];
  if (!z.textures.exists(key)) {
    const [c, ctx] = makeCanvas(w, h);
    const rect = (col, x, y, ww, hh) => { ctx.fillStyle = col; ctx.fillRect(x, y, ww, hh); };
    rect('#0b0c14', 3, 34, w - 6, h - 34); rect('#9a8578', 4, 35, w - 8, h - 36);                    // walls
    for (let y = 37; y < h - 2; y += 5) { rect('rgba(11,12,20,0.14)', 4, y, w - 8, 1); for (let x = 4 + ((y / 5) % 2 ? 0 : 4); x < w - 4; x += 8) rect('rgba(11,12,20,0.12)', x, y, 1, 4); }
    rect('#c2ae98', 4, 35, 6, h - 36); rect('#6e5c55', w - 10, 35, 6, h - 36);
    // saw-tooth roof: four teeth, glass on the steep face
    rect('#0b0c14', 0, 28, w, 8); rect('#3b3d52', 1, 29, w - 2, 6); rect('#555a72', 1, 29, w - 2, 2);
    for (let k = 0; k < 4; k++) {
      const x0 = 2 + k * 35;
      for (let i = 0; i < 26; i++) { const ww = Math.round(i * 1.3); rect('#0b0c14', x0 + 34 - ww, 3 + i, ww + 1, 1); rect('#555a72', x0 + 34 - ww + 1, 3 + i, Math.max(0, ww - 1), 1); }
      rect('#0b0c14', x0 + 33, 2, 2, 27); rect('#6db1dc', x0 + 30, 6, 3, 22); rect('#b6e1f0', x0 + 30, 6, 1, 22);
    }
    // the banner: a blueprint with the name
    const label = 'DRAFTING HALL', tw = textWidth(label);
    rect('#0b0c14', w / 2 - tw / 2 - 5, 41, tw + 10, 13); rect('#2c4d86', w / 2 - tw / 2 - 4, 42, tw + 8, 11);
    for (let x = w / 2 - tw / 2 - 4; x < w / 2 + tw / 2 + 4; x += 4) rect('rgba(182,225,240,0.18)', x, 42, 1, 11);
    rect('#b6e1f0', w / 2 - tw / 2 - 4, 42, tw + 8, 1);
    drawText(ctx, label, Math.round(w / 2 - tw / 2), 45, '#f4f1e8');
    // a gear over the banner
    rect('#0b0c14', w / 2 - 5, 58, 10, 10); rect('#f5c85a', w / 2 - 4, 59, 8, 8); rect('#0b0c14', w / 2 - 1, 62, 2, 2);
    for (const r of winRects) { rect('#0b0c14', r.x - 1, r.y - 1, 12, 16); rect('#24273e', r.x, r.y, 10, 14); rect('#3a3f5e', r.x, r.y, 10, 2); rect('#0b0c14', r.x + 5, r.y, 1, 14); rect('#0b0c14', r.x, r.y + 7, 10, 1); }
    // big double doors
    rect('#0b0c14', w / 2 - 14, h - 30, 28, 30); rect('#2c4d86', w / 2 - 13, h - 28, 26, 28); rect('#3f7cba', w / 2 - 13, h - 28, 26, 2); rect('#0b0c14', w / 2, h - 28, 1, 28);
    rect('#f5c85a', w / 2 - 4, h - 14, 2, 2); rect('#f5c85a', w / 2 + 3, h - 14, 2, 2);
    rect('#0b0c14', w / 2 - 16, h - 32, 32, 2);
    z.textures.addCanvas(key, c);
  }
  const left = Math.round(HALL.cx - w / 2), top = HALL.bottom - h;
  z.hall = { left, top, w, h, door: { x: HALL.cx, y: HALL.bottom - 1 } };
  const sh = z.add.graphics().setDepth(-5);
  sh.fillStyle(0x0b0c14, 0.22).fillRect(left + 8, HALL.bottom - 4, w, 8);
  const img = z.add.image(left, top, key).setOrigin(0, 0).setDepth(HALL.bottom);
  z.hall.base = groundBase({ x: left + 4, y: top + 36, w: w - 8, h: h - 36 });
  z.addStatic(z.hall.base.x, z.hall.base.y, z.hall.base.w, z.hall.base.h);
  z.occ?.add({ id: 'drafting-hall', rect: { x: left, y: top, w, h }, front: HALL.bottom, parts: [img] });
  // window light at night: the scene fades winGlow with the dark (Zone.updateDarkness)
  z.winGlow = z.winGlow || z.add.graphics().setDepth(NIGHT_DEPTH + 1).setBlendMode(Phaser.BlendModes.ADD);
  z.winGlow.fillStyle(0xffc870, 0.35);
  for (const r of winRects) z.winGlow.fillRect(left + r.x - 2, top + r.y - 2, 14, 18);
}

// Where the stream steps down a level: a stone sill across it (off the hill at the north, and over the weir into the
// garden pond). The water pouring over, the foam and the spray are drawn by world/water-fx.js.
// The stream runs south down the west edge, over the falls off the hill and the weir into the garden pond, then on
// out of the pond past the hedge. Lilies and a fish in the pond.
function drawWater(z) {
  const t = WORKS_TERRAIN, pond = [];
  for (let y = POND.y0; y <= POND.y1; y++) for (let x = 0; x < t.W; x++) if (t.kind[y][x] === 'water') pond.push([x, y]);
  return waterFx(z, {
    flows: [{ x0: STREAM.x0, x1: STREAM.x1, y0: 0, y1: POND.y0 - 1, dir: 's', speed: 30 }, { x0: STREAM.x0, x1: STREAM.x1, y0: POND.y1 + 1, y1: t.H - 1, dir: 's', speed: 22 }],
    falls: [FALLS, WEIR], ponds: [{ tiles: pond, lilies: 5, fish: true }], puddles: puddlesOf(t), rows: t.H, skirt: SKIRT.rows,
  });
}

// The napkin-math board on the test pad, east of the rig: a chalkboard on an easel with a sum chalked on it. Its tile
// is a terrain block (NAPKIN in world/worksmap.js), and the board is drawn to stand on that tile.
function drawNapkin(z) {
  const key = 'works_napkin_board', w = 20, h = 34;
  if (!z.textures.exists(key)) {
    const [c, ctx] = makeCanvas(w, h);
    const r = (col, x, y, ww, hh) => { ctx.fillStyle = col; ctx.fillRect(x, y, ww, hh); };
    r('#0b0c14', 3, 18, 2, 16); r('#0b0c14', 15, 18, 2, 16); r('#6e4a30', 4, 18, 1, 15); r('#6e4a30', 15, 18, 1, 15);   // easel legs
    r('#0b0c14', 0, 0, w, 22); r('#7a5236', 1, 1, w - 2, 20); r('#2b3a33', 2, 2, w - 4, 17);                              // the board
    r('#e8eee8', 4, 5, 5, 1); r('#e8eee8', 10, 4, 1, 3); r('#e8eee8', 9, 5, 3, 1); r('#e8eee8', 13, 5, 3, 1);             // "x ="
    r('#e8eee8', 4, 9, 11, 1); r('#f2c14e', 4, 13, 7, 1); r('#f2c14e', 4, 15, 9, 1); r('#e8eee8', 15, 12, 1, 4);
    r('#0b0c14', 1, 21, w - 2, 2); r('#9a6a46', 2, 21, w - 4, 1);                                                           // chalk tray
    r('#f4f1e8', 5, 20, 3, 1);
    z.textures.addCanvas(key, c);
  }
  const bottom = (NAPKIN.y + 1) * T, x = NAPKIN.x * T + 8;
  z.add.image(x, bottom - 1, key).setOrigin(0.5, 1).setDepth(bottom);
  z.napkin = { door: { x, y: bottom + 4 }, top: bottom - h };
}

function drawWeirs(z) {
  const g = z.add.graphics().setDepth(-9.5);
  for (const w of [FALLS, WEIR]) {
    const x0 = w.x0 * T, x1 = (w.x1 + 1) * T, y = w.y * T;
    g.fillStyle(0x0b0c14, 1).fillRect(x0, y - 1, x1 - x0, 1);
    g.fillStyle(0x8c8676, 1).fillRect(x0, y, x1 - x0, 3); g.fillStyle(0xb9b2a2, 1).fillRect(x0, y, x1 - x0, 1);
    for (let x = x0; x < x1; x += 5) g.fillStyle(0x6e6a5e, 1).fillRect(x, y + 1, 1, 2);       // the joints in the sill (the water: world/water-fx.js)
  }
}

// Pennants on a string over the Test Rig, one per part of a Find the Break run: coloured up to your best score.
function drawBunting(z) {
  if (!z.rig) return;
  z.bunting = z.bunting || z.add.graphics().setDepth(RIG.bottom + 0.3);
  const g = z.bunting, { left, top, w } = z.rig, x0 = left + 24, x1 = left + w - 16, y = top + 2, best = WORKS.breaks.best | 0;
  g.clear();
  g.lineStyle(1, 0x0b0c14, 1).lineBetween(x0, y, x1, y);
  const cols = [0xdc6b4e, 0xf5c85a, 0x6aa84f, 0x6db1dc];
  for (let k = 0; k < BREAK_N; k++) {
    const x = Math.round(x0 + (k + 0.5) * (x1 - x0) / BREAK_N), on = k < best;
    g.fillStyle(0x0b0c14, 1).fillTriangle(x - 4, y, x + 4, y, x, y + 8);
    g.fillStyle(on ? cols[k % cols.length] : 0x555a72, 1).fillTriangle(x - 3, y + 1, x + 3, y + 1, x, y + 6);
  }
}

// The Test Rig: a wind tunnel on legs with a fan at one end. Traffic streams through it as packets.
function drawRig(z) {
  const { w, h } = RIG, key = 'works_rig';
  if (!z.textures.exists(key)) {
    const [c, ctx] = makeCanvas(w, h);
    const rect = (col, x, y, ww, hh) => { ctx.fillStyle = col; ctx.fillRect(x, y, ww, hh); };
    // legs
    for (const x of [18, 70, 122]) { rect('#0b0c14', x, 34, 6, 26); rect('#555a72', x + 1, 35, 4, 25); }
    // the tube: glass with a steel frame
    rect('#0b0c14', 14, 6, w - 20, 30); rect('#767c94', 15, 7, w - 22, 28);
    rect('#1e2a4f', 18, 10, w - 28, 22); rect('#2c4d86', 18, 10, w - 28, 3);
    for (let x = 30; x < w - 10; x += 24) rect('#767c94', x, 7, 2, 28);
    // fan housing on the left
    rect('#0b0c14', 0, 0, 22, 42); rect('#3b3d52', 1, 1, 20, 40); rect('#555a72', 1, 1, 20, 3); rect('#0b0c14', 4, 8, 14, 26); rect('#1b1726', 5, 9, 12, 24);
    // outflow vent on the right
    rect('#0b0c14', w - 10, 4, 10, 34); rect('#555a72', w - 9, 5, 8, 32); for (let y = 8; y < 36; y += 4) rect('#0b0c14', w - 8, y, 6, 1);
    // console at the front: the place you stand
    rect('#0b0c14', 60, 36, 40, 20); rect('#3b3d52', 61, 37, 38, 18); rect('#555a72', 61, 37, 38, 2);
    rect('#0b0c14', 64, 41, 32, 9); rect('#164a4f', 65, 42, 30, 7);
    const label = 'TEST RIG', tw = textWidth(label);
    drawText(ctx, label, Math.round(80 - tw / 2), 43, '#8fdcc3');
    rect('#dc6b4e', 64, 52, 3, 2); rect('#f5c85a', 69, 52, 3, 2); rect('#6aa84f', 74, 52, 3, 2);
    z.textures.addCanvas(key, c);
    for (const f of [0, 1]) {
      const [cf, cx] = makeCanvas(12, 24);
      cx.fillStyle = '#9da2b6';
      if (f) { cx.fillRect(5, 1, 2, 22); cx.fillRect(0, 11, 12, 2); } else { for (let i = 0; i < 10; i++) { cx.fillRect(1 + i, 2 + i * 2, 2, 2); cx.fillRect(9 - i, 2 + i * 2, 2, 2); } }
      cx.fillStyle = '#f5c85a'; cx.fillRect(4, 10, 4, 4);
      z.textures.addCanvas(`works_fan_${f}`, cf);
    }
  }
  const left = Math.round(RIG.cx - w / 2), top = RIG.bottom - h;
  z.rig = { left, top, w, h, door: { x: left + 80, y: RIG.bottom - 1 }, tube: { x0: left + 20, x1: left + w - 12, y0: top + 12, y1: top + 30 } };
  const sh = z.add.graphics().setDepth(-5);
  sh.fillStyle(0x0b0c14, 0.2).fillRect(left + 6, RIG.bottom - 3, w - 4, 6);
  const img = z.add.image(left, top, key).setOrigin(0, 0).setDepth(RIG.bottom);
  z.rigFan = z.add.image(left + 11, top + 21, 'works_fan_0').setDepth(RIG.bottom + 0.2);
  z.packets = z.add.graphics().setDepth(RIG.bottom + 0.1);
  z.rigBase = groundBase({ x: left + 2, y: top + 8, w: w - 4, h: h - 8 }, 22);
  z.addStatic(z.rigBase.x, z.rigBase.y, z.rigBase.w, z.rigBase.h);
  z.occ?.add({ id: 'test-rig', rect: { x: left, y: top, w, h }, front: RIG.bottom, parts: () => [img, z.rigFan, z.packets] });
  z.winGlow = z.winGlow || z.add.graphics().setDepth(NIGHT_DEPTH + 1).setBlendMode(Phaser.BlendModes.ADD);
  z.winGlow.fillStyle(0x6db1dc, 0.25).fillRect(z.rig.tube.x0, z.rig.tube.y0 - 2, z.rig.tube.x1 - z.rig.tube.x0, 22);
  // packets: each runs left to right; now and then one turns red and drops out of the tube
  z.flow = Array.from({ length: 9 }, (_, i) => ({ x: i / 9, lane: i % 3, bad: false, drop: 0 }));
}
function updateRig(z, dt) {
  if (!z.rig || !z.packets) return;
  z.fanT = (z.fanT || 0) + dt;
  if (z.fanT > 0.09) { z.fanT = 0; z.fanF = 1 - (z.fanF || 0); z.rigFan.setTexture(`works_fan_${z.fanF}`); }
  const g = z.packets, tb = z.rig.tube, W = tb.x1 - tb.x0, calm = world.reducedMotion;
  g.clear();
  for (const p of z.flow) {
    if (!calm) {
      if (p.drop) { p.drop += dt; if (p.drop > 0.6) { p.drop = 0; p.bad = false; p.x = 0; } }
      else { p.x += dt * 0.35; if (p.x > 1) { p.x = 0; p.bad = Math.random() < 0.12; } if (p.bad && p.x > 0.62) p.drop = 0.001; }
    }
    const x = tb.x0 + p.x * W, y = tb.y0 + 3 + p.lane * 5 + (p.drop ? p.drop * 30 : 0);
    if (p.drop && y > tb.y1 - 2) continue;
    g.fillStyle(p.bad ? 0xdc6b4e : 0x8fdcc3, 1).fillRect(Math.round(x), Math.round(y), 4, 3);
    g.fillStyle(0xfbf7ef, p.bad ? 0.4 : 0.6).fillRect(Math.round(x) + 1, Math.round(y), 1, 1);
  }
}

// A blueprint table per level: the sheet is pinned (blue) once the level is open, covered while it's locked.
function tableTexture(z, n, open, stars) {
  const key = `works_table_${n}_${open ? 1 : 0}_${stars}`;
  if (z.textures.exists(key)) return key;
  const w = 34, h = 26;
  const [c, ctx] = makeCanvas(w, h);
  const rect = (col, x, y, ww, hh) => { ctx.fillStyle = col; ctx.fillRect(x, y, ww, hh); };
  rect('#0b0c14', 3, 14, 3, 12); rect('#0b0c14', w - 6, 14, 3, 12); rect('#5c3830', 4, 15, 1, 11); rect('#5c3830', w - 5, 15, 1, 11);  // legs
  rect('#0b0c14', 0, 4, w, 12); rect('#874f3a', 1, 5, w - 2, 10); rect('#b37548', 1, 5, w - 2, 1);                               // top
  if (open) {
    rect('#0b0c14', 3, 2, w - 6, 11); rect('#2c4d86', 4, 3, w - 8, 9);
    for (let x = 6; x < w - 5; x += 4) rect('rgba(182,225,240,0.22)', x, 3, 1, 9);
    rect('#b6e1f0', 7, 6, 8, 1); rect('#b6e1f0', 15, 6, 1, 4); rect('#b6e1f0', 15, 9, 10, 1); rect('#b6e1f0', 22, 4, 4, 4);  // a little diagram
    for (let k = 0; k < 3; k++) rect(k < stars ? '#f5c85a' : '#3b3d52', 9 + k * 6, 0, 4, 2);                                       // star pips
  } else {
    rect('#0b0c14', 2, 2, w - 4, 12); rect('#767c94', 3, 3, w - 6, 10); rect('#9da2b6', 3, 3, w - 6, 2); rect('#555a72', 10, 3, 1, 10); rect('#555a72', 22, 3, 1, 10);
  }
  const label = `L${n}`; drawText(ctx, label, Math.round(w / 2 - textWidth(label) / 2), 17, open ? '#f4f1e8' : '#9da2b6');
  z.textures.addCanvas(key, c);
  return key;
}
const levelStars = n => BRIEFS.filter(b => b.level === n).reduce((s, b) => s + starsOf(b.id), 0);
const levelMax = n => BRIEFS.filter(b => b.level === n).length * 3;
function drawTables(z) {
  loadWorks();
  for (const t of z.tables || []) t.img.destroy();
  z.tables = [];
  z.lanterns = z.lanterns || z.add.graphics().setDepth((TABLE_ROW + 1) * T);
  z.lanternGlow = z.lanternGlow || z.add.graphics().setDepth(NIGHT_DEPTH + 1).setBlendMode(Phaser.BlendModes.ADD);
  z.lanterns.clear(); z.lanternGlow.clear();
  LEVELS.forEach((L, i) => {
    const x = TABLE_X[i] * T + 8, bottom = (TABLE_ROW + 1) * T - 1, open = levelOpen(L.n);
    const got = levelStars(L.n), max = levelMax(L.n), pips = !open ? 0 : got >= max ? 3 : got >= max * 0.6 ? 2 : got > 0 ? 1 : 0;
    const img = z.add.image(x, bottom, tableTexture(z, L.n, open, pips)).setOrigin(0.5, 1).setDepth(bottom);
    z.tables.push({ n: L.n, img, open, door: { x, y: bottom + 2 }, top: bottom - 28 });
    // a lantern on a post beside each table, lit once its level is open
    const lx = x + 21, ly = bottom - 18;
    z.lanterns.fillStyle(0x0b0c14, 1).fillRect(lx - 1, ly, 3, 18); z.lanterns.fillStyle(0x3b3d52, 1).fillRect(lx, ly + 1, 1, 17);
    z.lanterns.fillStyle(0x0b0c14, 1).fillRect(lx - 3, ly - 6, 7, 7); z.lanterns.fillStyle(open ? 0xf5c85a : 0x3a3f5e, 1).fillRect(lx - 2, ly - 5, 5, 5);
    if (open) { z.lanterns.fillStyle(0xfff1b8, 1).fillRect(lx - 1, ly - 4, 2, 2); z.lanternGlow.fillStyle(0xffc870, 0.4).fillRect(lx - 6, ly - 9, 13, 13); }
  });
  if (!z.tableBodies) { z.tableBodies = true; for (const t of z.tables) z.addStatic(t.door.x - 15, t.door.y - 14, 30, 10); }
}

export const WORKS_LAYOUT = {
  exit: 'east',
  signLabel: 'TO THE CITY',
  spawn: (z, from) => from === 'inside' ? { x: HALL.cx, y: HALL.bottom + 14, facing: 'down' } : { x: 37 * T, y: 14 * T + 10, facing: 'left' },
  setup(z) {
    loadWorks();
    // One scene serves every zone, so clear what a visit before this one left on it.
    z.winGlow = null; z.tables = []; z.tableBodies = false; z.fanT = 0; z.fanF = 0; z.bunting = null; z.lanterns = null; z.lanternGlow = null; z.water = null; z.napkin = null;
    z.terrain = null; z.walkRoute = null; z.walkLeg = null; z.walkBlock = null;
    const off = bus.on('works:progress', () => { if (z.sys.isActive()) { drawTables(z); drawBunting(z); } });
    z.events.once('shutdown', () => { off && off(); world.hud?.hush('works-wren'); });
  },
  tile: worksTile,
  props: worksProps,
  landmark(z) { drawTerrain(z, WORKS_TERRAIN, { id: 'works' }); drawWeirs(z); z.water = drawWater(z); drawHall(z); drawRig(z); drawNapkin(z); drawBunting(z); },
  guide(z) {
    drawRolls(z); drawTables(z);
    let spec; try { spec = A.people.lookFor('works-wren', 'Chief draftsperson', { seed: 53 }); } catch (e) { spec = null; }
    const key = ensurePerson(z, 'ppl_works_wren', spec || A.people.lookFor('wren', ''));
    z.wren = { s: z.add.sprite(WREN.x, WREN.y, key, 0).setOrigin(0.5, 1).setDepth(WREN.y), key, line: 0, door: { x: WREN.x, y: WREN.y - 12 }, stand: { x: WREN.x, y: WREN.y + 12 } };
    z.wren.s.play(`${key}_idle_down`);
    z.addStatic(WREN.x - 5, WREN.y - 5, 10, 5);
  },
  update: (z, dt) => { z.water?.update(dt); updateRig(z, dt); terrainWalk(z); },
  refresh(z) { drawTables(z); drawBunting(z); },
  hint: touch => touch ? 'Blueprint Works. Follow the paving to the Drafting Hall door and tap it to go in. The Test Rig is up the stairs. Walk off the right edge to go back.' : 'Blueprint Works. Follow the paving to the Drafting Hall door and press E to go in. The Test Rig is up the stairs. Walk off the right edge to go back.',
  spots: z => [{ kind: 'hall', door: z.hall.door, top: z.hall.top + 40 }, { kind: 'rig', door: z.rig.door, top: z.rig.top + 4 }, ...(z.napkin ? [{ kind: 'napkin', door: z.napkin.door, top: z.napkin.top }] : []), { kind: 'wren', door: z.wren.door },
    ...z.tables.map(t => ({ kind: 'table', n: t.n, door: t.door, top: t.top }))],
  info(z, spot) {
    const tap = world.touch;
    if (spot.kind === 'hall') return { title: 'Drafting Hall', status: worksLine(), cls: 'ok', key: tap ? 'TAP TO GO IN' : 'E TO GO IN' };
    if (spot.kind === 'rig') return { title: 'Test Rig', status: WORKS.breaks.tries ? `Find the Break · best ${WORKS.breaks.best} of ${BREAK_N}` : 'Find the Break: which part fails first?', cls: 'ok', key: tap ? 'TAP TO PLAY' : 'E TO PLAY' };
    if (spot.kind === 'napkin') return { title: 'Napkin math', status: 'Practice: price a month of model calls', cls: 'ok', key: tap ? 'TAP TO TRY' : 'E TO TRY' };
    if (spot.kind === 'wren') return { title: 'Wren, chief draftsperson', status: 'Has notes on system design.', cls: 'done', key: tap ? 'TAP TO TALK' : 'E TO TALK' };
    const L = LEVELS.find(l => l.n === spot.n), open = levelOpen(spot.n);
    return { title: `Level ${L.n}: ${L.name}`, status: open ? `${levelStars(L.n)} of ${levelMax(L.n)} stars` : 'Locked', cls: open ? 'ok' : 'done', key: tap ? 'TAP TO LOOK' : 'E TO LOOK' };
  },
  interact(z, spot) {
    const stop = () => { z.player.body.setVelocity(0, 0); z.target = null; };
    if (spot.kind === 'hall') { z.goRoom('inside', 'outside'); return; }
    if (spot.kind === 'rig') { sfx('click'); stop(); bus.emit('hud:works', { game: 'breaks' }); return; }
    if (spot.kind === 'napkin') { sfx('paper'); stop(); bus.emit('hud:works', { game: 'napkin' }); return; }
    if (spot.kind === 'wren') { z.talk(z.wren, WREN_LINES, 'works-wren', 'Wren, chief draftsperson'); return; }
    const L = LEVELS.find(l => l.n === spot.n), open = levelOpen(spot.n);
    sfx('blip');
    world.hud?.toast(open ? `Level ${L.n}, ${L.name}: ${L.blurb} ${levelStars(L.n)} of ${levelMax(L.n)} stars so far.` : `Level ${L.n}, ${L.name}, is still covered. Earn two stars on two briefs of level ${L.n - 1} to open it.`, 5200);
  },
};
