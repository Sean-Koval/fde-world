// Inside the side zones' three businesses: the Harbour Master's office (Decomposition Docks), the Drafting Hall
// (Blueprint Works) and the Switch House (Integration Yard). Each is a room you walk into from the building's door,
// served by the same Zone scene as the outside (data { id, room: 'inside' }), the way the Spire's floors are.
// A room is one baked texture (floor, walls, the front wall with the building's own four windows) plus furniture
// drawn as separate images, so you walk behind a desk and not over it. Each room has someone to talk to and
// stations that open the zone's games:
//   Harbour Master's office: Captain Ines Vale at her desk, the manifest board (Load the Ship), the chart table
//     (First Crate) and the harbour log (how many jobs have sailed).
//   Drafting Hall: Teo Halden at the lead's desk, the big drafting board (Draft and Test), the incident wall
//     (Find the Break) and the plan chest (stars per level).
//   Switch House: Juno Okafor by the track diagram, the switch console (the Yard and your rank), the patch panel
//     (Map the Fields), the night clock (Night Run), the log printer (Log Detective) and the service log cabinet.
// The walls, floor and colours follow each building's outside: cream boards and teal trim, brick under a saw-tooth
// skylight, red brick and a signal board. Walk out through the door gap at the bottom to go back outside.
import Phaser from 'phaser';
import { bus } from '../bus.js';
import { A, ensurePerson } from '../world/assets.js';
import { world } from '../world/state.js';
import { sfx } from '../audio/audio.js';
import { makeCanvas, hash2, shade } from '../world/util.js';
import { drawText, textWidth } from '../world/pixelfont.js';
import { PUZZLES, DOCKS, DRILL_N, loadDocks, docksLine, totalStars as docksStars, maxStars as docksMax, clearedCount } from '../core/docks.js';
import { LEVELS as WORK_LEVELS, BRIEFS, loadWorks, worksLine, levelOpen as worksOpen, starsOf, WORKS, BREAK_N } from '../core/works.js';
import { SYSTEMS, YARD, loadYard, yardLine, rankOf, metCount, ROUND_STARS, LOG_N } from '../core/yard.js';

const T = 16;
export const BIZ_ROOM = { w: 26, h: 16 };            // tiles: 416 x 256 px, about a desktop screen at the city zoom
const RW = BIZ_ROOM.w * T, RH = BIZ_ROOM.h * T;
const WALL = 72;                                      // back wall height
const SIDE = 12;                                      // side wall width
const FRONT = RH - 14;                                // top of the front wall
const CX = RW / 2;
const DOOR_GAP = { x0: CX - 16, x1: CX + 16 };
const NIGHT_DEPTH = 9000;
const rectOn = (ctx) => (col, x, y, w, h) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };

/* ------------------------------------------------------------------ shared drawing */

function floorPlanks(ctx, a, b) {
  const rect = rectOn(ctx);
  for (let y = WALL, row = 0; y < FRONT; y += 8, row++) {
    let x = SIDE - ((row * 13) % 40);
    while (x < RW - SIDE) {
      const len = 32 + (hash2(x + 3, row) % 3) * 8;
      const base = (hash2(x, row) % 2) ? a : b;
      rect(shade(base, ((hash2(row, x) % 5) - 2) * 0.03), x, y, len, 8);
      rect(shade(base, 0.12), x, y, len, 1);
      rect(shade(base, -0.35), x + len - 1, y, 1, 8);
      x += len;
    }
    rect(shade(b, -0.4), SIDE, y + 7, RW - SIDE * 2, 1);
  }
}
function floorTiles(ctx, a, b, size = 16) {
  const rect = rectOn(ctx);
  for (let y = WALL; y < FRONT; y += size) for (let x = SIDE; x < RW - SIDE; x += size) {
    const col = shade(((x + y) / size) % 2 ? a : b, ((hash2(x, y) % 5) - 2) * 0.025);
    rect(col, x, y, size, size); rect(shade(col, 0.1), x, y, size, 1); rect(shade(col, -0.25), x + size - 1, y, 1, size);
  }
}
function brick(ctx, x0, y0, w, h, col) {
  const rect = rectOn(ctx);
  rect(col, x0, y0, w, h);
  for (let y = y0, row = 0; y < y0 + h; y += 6, row++) {
    rect(shade(col, -0.28), x0, y + 5, w, 1);
    for (let x = x0 + (row % 2 ? 0 : 6); x < x0 + w; x += 12) rect(shade(col, -0.28), x, y, 1, 5);
    for (let x = x0 + (row % 2 ? 1 : 7); x < x0 + w - 4; x += 12) if (hash2(x, y) % 4 === 0) rect(shade(col, 0.08), x, y + 1, 10, 1);
  }
}
// Side walls, the front wall with the building's four windows (seen from inside) and the door gap with a mat.
function drawShell(ctx, th) {
  const rect = rectOn(ctx);
  rect('#0b0c14', 0, 0, SIDE, RH); rect(th.side, 2, 4, SIDE - 4, RH - 6); rect(shade(th.side, 0.12), 2, 4, 1, RH - 6);
  rect('#0b0c14', RW - SIDE, 0, SIDE, RH); rect(shade(th.side, -0.12), RW - SIDE + 2, 4, SIDE - 4, RH - 6);
  rect('#0b0c14', 0, FRONT, RW, RH - FRONT); rect(th.front, 2, FRONT + 2, RW - 4, RH - FRONT - 4);
  rect(th.trim, SIDE, FRONT, RW - SIDE * 2, 1);
  for (const fx of th.windows) { // the same four windows as the outside, in the front wall, with daylight on the floor
    const x = Math.round(fx * RW) - 14;
    for (let k = 0; k < 14; k++) rect(`rgba(255,240,196,${0.13 - k * 0.009})`, x - 2 + Math.round(k * 0.5), FRONT - 1 - k * 2, 32 - k, 2);
    rect('#0b0c14', x - 1, FRONT + 2, 30, 9); rect('#7fb6d6', x, FRONT + 3, 28, 7); rect('#b9dcef', x, FRONT + 3, 28, 2); rect('#0b0c14', x + 14, FRONT + 3, 1, 7);
  }
  rect(shade(th.floorMat, 0.05), DOOR_GAP.x0, FRONT, DOOR_GAP.x1 - DOOR_GAP.x0, RH - FRONT);
  rect('rgba(255,236,170,0.2)', DOOR_GAP.x0, FRONT - 22, DOOR_GAP.x1 - DOOR_GAP.x0, 22);
  rect('#0b0c14', DOOR_GAP.x0 - 2, FRONT - 1, 2, RH - FRONT + 1); rect('#0b0c14', DOOR_GAP.x1, FRONT - 1, 2, RH - FRONT + 1);
  rect(th.door, DOOR_GAP.x0 - 6, FRONT + 1, 4, RH - FRONT - 1); rect(th.door, DOOR_GAP.x1 + 2, FRONT + 1, 4, RH - FRONT - 1); // door leaves, open
  rect('#5a3a26', CX - 12, FRONT - 10, 24, 9); rect('#6e4a30', CX - 11, FRONT - 9, 22, 7);
  for (let x = CX - 10; x < CX + 10; x += 3) rect('#4a2e1e', x, FRONT - 8, 1, 5);
  for (let k = 0; k < 6; k++) rect(`rgba(11,12,20,${0.3 - k * 0.05})`, SIDE, WALL + k, RW - SIDE * 2, 1); // shadow under the back wall
}
function plaque(ctx, label, cx, y, bg, stripe) {
  const rect = rectOn(ctx), tw = textWidth(label);
  rect('#0b0c14', cx - tw / 2 - 5, y, tw + 10, 13); rect(bg, cx - tw / 2 - 4, y + 1, tw + 8, 11); rect(stripe, cx - tw / 2 - 4, y + 1, tw + 8, 2);
  drawText(ctx, label, Math.round(cx - tw / 2), y + 4, '#f4f1e8');
}
function sconce(ctx, x, y, col = '#f2c14e') {
  const rect = rectOn(ctx);
  rect('#0b0c14', x - 3, y - 1, 6, 9); rect('#3b3d4c', x - 2, y, 4, 7); rect(col, x - 2, y, 4, 3); rect('#fff1b8', x - 1, y, 2, 1);
}

// One piece of furniture: its own image (depth at its bottom edge, so you pass behind it) and a block on its base.
function piece(z, key, w, h, draw, x, y, base = 10) {
  if (!z.textures.exists(key)) { const [c, ctx] = makeCanvas(w, h); draw(ctx, rectOn(ctx), w, h); z.textures.addCanvas(key, c); }
  const img = z.add.image(x, y, key).setOrigin(0, 0).setDepth(y + h);
  if (base) z.addStatic(x + 1, y + h - base, w - 2, base);
  return { img, x, y, w, h, door: { x: Math.round(x + w / 2), y: y + h - 2 }, top: y };
}
function person(z, id, title, seed, x, y, facing = 'down') {
  let spec; try { spec = A.people.lookFor(id, title, { seed }); } catch (e) { spec = null; }
  const key = ensurePerson(z, `ppl_${id.replace(/-/g, '_')}`, spec || A.people.lookFor(id, ''));
  const s = z.add.sprite(x, y, key, 0).setOrigin(0.5, 1).setDepth(y);
  s.play(`${key}_idle_${facing}`);
  z.addStatic(x - 5, y - 5, 10, 5);
  return { s, key, line: 0 };
}
function walls(z) {
  z.addStatic(0, 0, RW, WALL - 2);
  z.addStatic(0, 0, SIDE, RH); z.addStatic(RW - SIDE, 0, SIDE, RH);
  z.addStatic(0, FRONT + 2, DOOR_GAP.x0, RH - FRONT); z.addStatic(DOOR_GAP.x1, FRONT + 2, RW - DOOR_GAP.x1, RH - FRONT);
}
function lights(z, at) {
  for (const s of at) {
    const glow = z.add.image(s.x, s.y + 2, 'fx_glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(NIGHT_DEPTH + 1).setScale(0.6).setAlpha(0);
    z.lamps.push({ glow, pool: null, sconce: true });
  }
}
const stop = (z) => z.stopMoving();
const doorInfo = (where) => ({ title: 'Door', status: `Back out to ${where}.`, cls: 'done', key: world.touch ? 'TAP TO LEAVE' : 'E TO LEAVE' });

// The parts every room shares: spawn at the door, walls, the way out, the door spot.
function roomLayout(def) {
  return {
    size: BIZ_ROOM,
    exit: 'none',
    indoor: true,
    fit: true,
    setup: def.setup,
    spawn: () => ({ x: CX, y: FRONT - 6, facing: 'up' }),
    ground(z) {
      z.add.image(0, 0, roomTexture(z, def)).setOrigin(0, 0).setDepth(-10);
      walls(z);
    },
    props: () => [],
    landmark(z) { def.furnish(z); lights(z, def.lights); },
    guide(z) { def.people(z); },
    refresh: def.refresh,
    update: def.update,
    exitCheck(z) {
      const p = z.player;
      if (p.y > RH - 5 && p.body.velocity.y > 5 && p.x > DOOR_GAP.x0 && p.x < DOOR_GAP.x1) z.goRoom(null, 'inside');
    },
    hint: (touch, z) => def.hint(touch, z),
    spots: z => [...def.spots(z), { kind: 'door', door: { x: CX, y: FRONT - 18 }, top: FRONT - 30 }],
    info(z, spot) { return spot.kind === 'door' ? doorInfo(def.outside) : def.info(z, spot); },
    interact(z, spot) { if (spot.kind === 'door') { z.goRoom(null, 'inside'); return; } def.interact(z, spot); },
  };
}
function roomTexture(z, def) {
  const key = `bizroom_${def.id}`;
  if (z.textures.exists(key)) return key;
  const [c, ctx] = makeCanvas(RW, RH);
  def.floor(ctx);
  drawShell(ctx, def.theme);
  def.backWall(ctx);
  z.textures.addCanvas(key, c);
  return key;
}

/* ------------------------------------------------------------------ the Harbour Master's office */

const HM_NAME = 'Captain Ines Vale, harbour master';
const HM = {
  board: { x: 34, y: 14, w: 84, h: 48 },
  desk: { x: CX - 44, y: 112, w: 88, h: 26 },
  vale: { x: CX, y: 118 },
  chart: { x: 292, y: 150, w: 72, h: 34 },
  log: { x: 56, y: 152, w: 26, h: 32 },
};
function harbourLines() {
  const n = clearedCount(), sailed = n ? `${n} of ${PUZZLES.length} jobs have sailed with two stars or more. ` : '';
  return [
    'Welcome aboard. Every ship out of this harbour carries the first slice of somebody\'s job, and nothing more.',
    'The manifest board has every job waiting. Load the crates that belong in the first sailing and leave the rest on the dock.',
    'Three piles: sails now, waits for somebody\'s yes, or not this time. Then the order. A crate loaded before the one it needs just sits there.',
    'Don\'t sail on what worked last time. The customer\'s news is different every voyage, and it moves crates.',
    'The ship leaves on a fixed day. Look for the longest chain of waits: that is your voyage, and everything else fits around it.',
    `${sailed}The chart table runs First Crate: two crates from one job, which goes first. Quick practice between sailings.`,
  ];
}
const HARBOUR = {
  id: 'docks',
  outside: 'the quay',
  theme: { side: '#b9ae94', front: '#c9bea2', trim: '#3f7a7f', door: '#2f5d62', floorMat: '#7a5c3e', windows: [0.15, 0.31, 0.69, 0.85] },
  setup: () => loadDocks(),
  floor: ctx => floorPlanks(ctx, '#8a6a48', '#7a5c3e'),
  backWall(ctx) {
    const rect = rectOn(ctx);
    rect('#0b0c14', 0, 0, RW, WALL);
    rect('#d9cfb4', SIDE, 2, RW - SIDE * 2, WALL - 4);                          // painted boards, as outside
    for (let y = 6; y < WALL - 2; y += 4) rect('rgba(11,12,20,0.09)', SIDE, y, RW - SIDE * 2, 1);
    rect('#2f5d62', SIDE, WALL - 20, RW - SIDE * 2, 18); rect('#3f7a7f', SIDE, WALL - 20, RW - SIDE * 2, 2);  // teal wainscot
    for (let x = SIDE + 6; x < RW - SIDE; x += 12) rect('rgba(11,12,20,0.18)', x, WALL - 18, 1, 16);
    // two windows onto the harbour, a ship on the horizon
    for (const wx of [140, 236]) {
      rect('#0b0c14', wx - 2, 8, 44, 36); rect('#8fc7e0', wx, 10, 40, 18); rect('#bfe3f2', wx, 10, 40, 4);
      rect('#2f6f94', wx, 28, 40, 14); for (let k = 0; k < 6; k++) rect('#5aa0c4', wx + 3 + k * 6, 31 + (k % 3) * 3, 4, 1);
      rect('#0b0c14', wx + 19, 10, 2, 32); rect('#0b0c14', wx, 26, 40, 2);
      rect('#e9e0c8', wx - 2, 44, 44, 3);
    }
    rect('#3a3f5e', 248, 22, 14, 4); rect('#e06e5a', 252, 18, 2, 4); rect('#f4f1e8', 250, 26, 10, 2);           // the ship
    rect('#3a3f5e', 156, 20, 2, 8); rect('#3a3f5e', 152, 20, 10, 1);                                              // a crane
    plaque(ctx, 'HARBOUR MASTER', CX, 14, '#23243a', '#4fb0c6');
    // the ship's wheel and the bell on the right
    rect('#0b0c14', 316, 14, 26, 26); rect('#8a5a36', 318, 16, 22, 22); rect('#d9cfb4', 324, 22, 10, 10); rect('#8a5a36', 327, 25, 4, 4);
    for (const [dx, dy] of [[-3, 0], [23, 0], [10, -13], [10, 13]]) rect('#6e4a30', 327 + dx - 8 + 8, 25 + dy, 4, 4);
    rect('#0b0c14', 364, 16, 18, 22); rect('#f2c14e', 366, 20, 14, 14); rect('#fff1b8', 368, 21, 4, 8); rect('#5a3a26', 371, 14, 4, 6); rect('#0b0c14', 372, 34, 2, 3);
    sconce(ctx, 124, 20); sconce(ctx, 292, 20);
  },
  lights: [{ x: 124, y: 22 }, { x: 292, y: 22 }],
  furnish(z) {
    const b = HM.board;
    z.bizBoard = piece(z, 'biz_hm_board', b.w, b.h, (ctx, rect, w, h) => {  // the manifest board: pinned jobs
      rect('#0b0c14', 0, 0, w, h); rect('#6e4a30', 1, 1, w - 2, h - 2); rect('#c99a62', 3, 3, w - 6, h - 6);
      for (let i = 0; i < 6; i++) { const px = 6 + (i % 3) * 25, py = 6 + Math.floor(i / 3) * 20; rect('#f4f1e8', px, py, 20, 16); rect('#b9ae94', px + 2, py + 4, 14, 1); rect('#b9ae94', px + 2, py + 7, 12, 1); rect('#b9ae94', px + 2, py + 10, 15, 1); rect(['#e06e5a', '#4fb0c6', '#f2c14e'][i % 3], px + 9, py - 1, 2, 2); }
      drawText(ctx, 'JOBS', w - 22, h - 9, '#2b1e14');
    }, b.x, b.y, 0);
    const d = HM.desk;
    z.bizDesk = piece(z, 'biz_hm_desk', d.w, d.h, (ctx, rect, w, h) => {
      rect('#0b0c14', 0, 0, w, h); rect('#8a5a36', 1, 1, w - 2, 8); rect('#a06a40', 1, 1, w - 2, 2);
      rect('#6e4a30', 1, 9, w - 2, h - 10); for (let x = 8; x < w - 4; x += 24) rect('#5a3a26', x, 12, 16, h - 16);
      rect('#f4f1e8', 10, 2, 18, 6); rect('#e8e0c8', 30, 3, 14, 5); rect('#2b1e14', 12, 4, 12, 1);             // ledger and papers
      rect('#0b0c14', w - 20, -0, 8, 8); rect('#4fb0c6', w - 19, 1, 6, 4);                                       // a lamp
    }, d.x, d.y, 12);
    const ch = HM.chart;
    z.bizChart = piece(z, 'biz_hm_chart', ch.w, ch.h, (ctx, rect, w, h) => {  // the chart table: a sea chart and dividers
      rect('#0b0c14', 0, 0, w, h); rect('#6e4a30', 1, 1, w - 2, h - 2); rect('#8fc7e0', 4, 3, w - 8, 18);
      rect('#e9e0c8', 10, 6, 18, 10); rect('#e9e0c8', 40, 10, 22, 8); rect('#2f6f94', 4, 3, w - 8, 1);
      for (let k = 0; k < 5; k++) rect('#e06e5a', 26 + k * 3, 12 - (k % 2), 2, 1);
      rect('#0b0c14', 54, 4, 1, 10); rect('#0b0c14', 58, 4, 1, 10); rect('#5a3a26', 4, 24, 6, h - 26); rect('#5a3a26', w - 10, 24, 6, h - 26);
    }, ch.x, ch.y, 12);
    const lg = HM.log;
    z.bizLog = piece(z, 'biz_hm_log', lg.w, lg.h, (ctx, rect, w, h) => {      // the harbour log on its stand
      rect('#0b0c14', 0, 0, w, 12); rect('#2f5d62', 1, 1, w - 2, 10); rect('#f4f1e8', 3, 2, 9, 8); rect('#f4f1e8', 14, 2, 9, 8); rect('#0b0c14', 12, 1, 2, 10);
      rect('#0b0c14', 10, 12, 6, h - 14); rect('#5a3a26', 11, 12, 4, h - 14); rect('#0b0c14', 4, h - 3, 18, 3);
    }, lg.x, lg.y, 8);
    // stacked crates and barrels by the walls, a coil of rope
    piece(z, 'biz_hm_crates', 34, 30, (ctx, rect, w, h) => {
      for (const [x, y] of [[0, 12], [16, 12], [8, 0]]) { rect('#0b0c14', x, y, 18, 18); rect('#b07a44', x + 1, y + 1, 16, 16); rect('#8a5a36', x + 1, y + 8, 16, 2); rect('#8a5a36', x + 8, y + 1, 2, 16); }
    }, 360, 196, 12);
    piece(z, 'biz_hm_barrel', 14, 18, (ctx, rect, w, h) => { rect('#0b0c14', 0, 0, w, h); rect('#8a5a36', 1, 1, w - 2, h - 2); rect('#3b3d4c', 1, 4, w - 2, 2); rect('#3b3d4c', 1, 12, w - 2, 2); rect('#a06a40', 3, 1, 3, h - 2); }, 22, 204, 8);
    piece(z, 'biz_hm_rope', 16, 8, (ctx, rect) => { rect('#0b0c14', 0, 0, 16, 8); rect('#d9b98a', 1, 1, 14, 6); rect('#b0905e', 4, 3, 8, 2); }, 250, 196, 0);
  },
  people(z) {
    z.bizHost = person(z, 'docks-master', 'Harbour master', 61, HM.vale.x, HM.vale.y, 'down');
  },
  hint: touch => `The Harbour Master's office. ${touch ? 'Tap' : 'Walk up to'} the manifest board for Load the Ship, or the chart table for First Crate. ${touch ? 'Walk out the door' : 'Walk out the door at the bottom'} to go back.`,
  spots: z => [
    { kind: 'harbourmaster', door: z.bizDesk.door, top: HM.vale.y - 34 },
    { kind: 'board', door: { x: HM.board.x + HM.board.w / 2, y: WALL + 2 }, top: HM.board.y },
    { kind: 'chart', door: z.bizChart.door, top: z.bizChart.top },
    { kind: 'log', door: z.bizLog.door, top: z.bizLog.top },
  ],
  info(z, spot) {
    const tap = world.touch;
    if (spot.kind === 'harbourmaster') return { title: HM_NAME, status: 'Runs the harbour and every sailing.', cls: 'done', key: tap ? 'TAP TO TALK' : 'E TO TALK' };
    if (spot.kind === 'board') return { title: 'Manifest board', status: `Load the Ship · ${docksStars()} of ${docksMax()} stars`, cls: 'ok', key: tap ? 'TAP TO PICK A JOB' : 'E TO PICK A JOB' };
    if (spot.kind === 'chart') { const d = DOCKS.drill; return { title: 'Chart table', status: d.tries ? `First Crate · best ${d.best} of ${DRILL_N}` : 'First Crate: which crate loads first?', cls: 'ok', key: tap ? 'TAP TO PLAY' : 'E TO PLAY' }; }
    return { title: 'Harbour log', status: docksLine(), cls: 'done', key: tap ? 'TAP TO READ' : 'E TO READ' };
  },
  interact(z, spot) {
    if (spot.kind === 'harbourmaster') { z.talk(z.bizHost, harbourLines(), 'docks-master', HM_NAME); return; }
    if (spot.kind === 'board') { sfx('paper'); stop(z); bus.emit('hud:docks', { view: 'jobs' }); return; }
    if (spot.kind === 'chart') { sfx('paper'); stop(z); bus.emit('hud:docks', { view: 'drill' }); return; }
    sfx('paper');
    const n = clearedCount();
    world.hud?.say(z, z.bizLog.img, { key: 'biz-note', name: 'Harbour log', text: n ? `${n} of ${PUZZLES.length} jobs sailed with two stars or more, ${docksStars()} of ${docksMax()} stars in all. ${DOCKS.drill.tries ? `Best First Crate run: ${DOCKS.drill.best} of ${DRILL_N}.` : 'No First Crate runs logged yet.'}` : 'No sailings logged yet. The first job on the manifest board is a gentle one.' });
  },
};

/* ------------------------------------------------------------------ the Drafting Hall */

const DH_NAME = 'Teo Halden, design lead';
const DH = {
  desk: { x: 40, y: 110, w: 64, h: 24 },
  teo: { x: 72, y: 116 },
  board: { x: CX - 52, y: 118, w: 104, h: 44 },
  wall: { x: 300, y: 22, w: 92, h: 42 },
  chest: { x: 318, y: 166, w: 64, h: 28 },
};
const DH_LINES = [
  'This is where the Works draws a system before anyone builds it. Draw it here, break it on the rig, then build it.',
  'The big board runs Draft and Test: lay the request path out in order and put the watching parts on the rail.',
  'Every design here meets a bad day: a spike, an injected instruction, a slow model, a write that needs a person\'s OK.',
  'The incident wall is Find the Break. A finished design and an incident: point at the part that fails first. It\'s rarely the one that\'s missing.',
  'Put the cheap, certain checks before the model. Deterministic first, the model where you need judgement.',
  'Evals go on the rail, not the path. They watch every request without standing in the way of one.',
];
const WORKS_ROOM = {
  id: 'works',
  outside: 'the works',
  theme: { side: '#6e5c55', front: '#7e6a60', trim: '#b6e1f0', door: '#2c4d86', floorMat: '#7f8794', windows: [0.135, 0.275, 0.73, 0.87] },
  setup: () => loadWorks(),
  floor(ctx) {
    floorTiles(ctx, '#9aa2ad', '#8e96a2');
    const rect = rectOn(ctx);
    for (let k = 0; k < 4; k++) { // daylight from the saw-tooth skylights, slanting across the floor
      const x0 = 40 + k * 96;
      for (let y = WALL; y < FRONT - 10; y += 2) rect('rgba(255,246,214,0.07)', x0 + Math.round((y - WALL) * 0.35), y, 40, 2);
    }
  },
  backWall(ctx) {
    const rect = rectOn(ctx);
    rect('#0b0c14', 0, 0, RW, WALL);
    brick(ctx, SIDE, 2, RW - SIDE * 2, WALL - 4, '#9a8578');
    // the saw-tooth roof from below: four glass teeth across the top of the wall
    rect('#3b3d52', SIDE, 2, RW - SIDE * 2, 18);
    for (let k = 0; k < 4; k++) {
      const x0 = SIDE + 4 + k * 98;
      for (let i = 0; i < 16; i++) { const ww = Math.round(i * 5.6); rect('#555a72', x0 + 90 - ww, 3 + i, ww, 1); }
      rect('#0b0c14', x0 + 88, 2, 3, 18); rect('#6db1dc', x0 + 82, 4, 6, 15); rect('#b6e1f0', x0 + 82, 4, 2, 15);
    }
    rect('#0b0c14', SIDE, 20, RW - SIDE * 2, 2);
    // the pin-up wall: blueprints of past systems
    for (let i = 0; i < 4; i++) {
      const x = 118 + i * 44, y = 26 + (i % 2) * 4;
      rect('#0b0c14', x - 1, y - 1, 38, 30); rect('#2c4d86', x, y, 36, 28);
      for (let gx = x + 3; gx < x + 34; gx += 6) rect('rgba(182,225,240,0.2)', gx, y + 1, 1, 26);
      rect('#b6e1f0', x + 4, y + 6, 10, 6); rect('#b6e1f0', x + 20, y + 6, 10, 6); rect('#b6e1f0', x + 14, y + 8, 6, 1); rect('#b6e1f0', x + 12, y + 18, 14, 5);
      rect('#e06e5a', x + 17, y - 2, 2, 2);
    }
    plaque(ctx, 'DRAFTING HALL', 70, 30, '#2c4d86', '#b6e1f0');
    rect('#0b0c14', 64, 46, 12, 12); rect('#f5c85a', 65, 47, 10, 10); rect('#0b0c14', 69, 51, 2, 2);           // the gear, as on the banner outside
    sconce(ctx, 104, 26); sconce(ctx, 292, 26);
  },
  lights: [{ x: 104, y: 28 }, { x: 292, y: 28 }],
  furnish(z) {
    const d = DH.desk;
    z.bizDesk = piece(z, 'biz_dh_desk', d.w, d.h, (ctx, rect, w, h) => {
      rect('#0b0c14', 0, 0, w, h); rect('#5d6b80', 1, 1, w - 2, 8); rect('#7a8aa2', 1, 1, w - 2, 2); rect('#46526a', 1, 9, w - 2, h - 10);
      rect('#f4f1e8', 6, 2, 16, 6); rect('#2c4d86', 26, 2, 14, 6); rect('#0b0c14', w - 14, 0, 8, 7); rect('#f5c85a', w - 13, 1, 6, 4);
    }, d.x, d.y, 12);
    const b = DH.board;
    z.bizBoard = piece(z, 'biz_dh_board', b.w, b.h, (ctx, rect, w, h) => { // the big drafting board, tilted, a blueprint on it
      rect('#0b0c14', 0, 0, w, h - 10); rect('#c2ae98', 1, 1, w - 2, h - 12); rect('#2c4d86', 5, 4, w - 10, h - 20);
      for (let gx = 8; gx < w - 6; gx += 6) rect('rgba(182,225,240,0.18)', gx, 5, 1, h - 22);
      for (let k = 0; k < 5; k++) { rect('#b6e1f0', 10 + k * 18, 12, 12, 8); if (k < 4) rect('#b6e1f0', 22 + k * 18, 15, 6, 1); }
      rect('#b6e1f0', 46, 24, 14, 6); rect('#f5c85a', 10, 26, 30, 1);
      rect('#0b0c14', 2, h - 12, w - 4, 3); rect('#f4f1e8', 4, h - 11, w - 8, 1);                                   // the parallel rule
      rect('#0b0c14', 8, h - 10, 4, 10); rect('#0b0c14', w - 12, h - 10, 4, 10); rect('#3b3d52', 9, h - 10, 2, 10); rect('#3b3d52', w - 11, h - 10, 2, 10);
    }, b.x, b.y, 12);
    const wl = DH.wall;
    z.bizWall = piece(z, 'biz_dh_wall', wl.w, wl.h, (ctx, rect, w, h) => { // the incident wall: designs, a red string to the part that broke
      rect('#0b0c14', 0, 0, w, h); rect('#c99a62', 2, 2, w - 4, h - 4);
      for (let i = 0; i < 4; i++) { const x = 6 + i * 21, y = 6 + (i % 2) * 14; rect('#f4f1e8', x, y, 16, 12); rect('#2c4d86', x + 2, y + 3, 4, 3); rect('#2c4d86', x + 9, y + 3, 4, 3); rect('#2c4d86', x + 5, y + 8, 6, 2); }
      for (let k = 0; k < 40; k++) rect('#e06e5a', 12 + k * 2, 12 + Math.round(Math.sin(k / 6) * 6 + k * 0.3), 2, 1);
      rect('#e06e5a', 70, 26, 8, 8); rect('#f4f1e8', 72, 28, 4, 4); drawText(ctx, '!', 73, 28, '#e06e5a');
    }, wl.x, wl.y, 0);
    const c = DH.chest;
    z.bizChest = piece(z, 'biz_dh_chest', c.w, c.h, (ctx, rect, w, h) => { // a plan chest: wide shallow drawers
      rect('#0b0c14', 0, 0, w, h); rect('#5d6b80', 1, 1, w - 2, 4); rect('#46526a', 1, 5, w - 2, h - 6);
      for (let y = 7; y < h - 3; y += 5) { rect('#0b0c14', 2, y + 4, w - 4, 1); rect('#f5c85a', w / 2 - 3, y + 1, 6, 1); }
      rect('#2c4d86', 6, -0, 20, 3); rect('#f4f1e8', 30, 0, 18, 3);
    }, c.x, c.y, 12);
    piece(z, 'biz_dh_rolls', 18, 26, (ctx, rect, w, h) => {               // rolled plans in a bin
      rect('#0b0c14', 1, 10, 16, 16); rect('#6e5c55', 2, 11, 14, 14);
      for (const [x, col] of [[3, '#f4f1e8'], [7, '#b6e1f0'], [11, '#e9e0c8']]) { rect('#0b0c14', x, 0, 4, 12); rect(col, x, 1, 3, 11); }
    }, 24, 196, 8);
    piece(z, 'biz_dh_model', 28, 30, (ctx, rect, w, h) => {               // a model of a system on a plinth
      rect('#0b0c14', 2, 14, 24, 16); rect('#c2ae98', 3, 15, 22, 14);
      rect('#0b0c14', 4, 2, 8, 8); rect('#6db1dc', 5, 3, 6, 6); rect('#0b0c14', 16, 4, 8, 8); rect('#f5c85a', 17, 5, 6, 6); rect('#0b0c14', 11, 6, 6, 1); rect('#0b0c14', 9, 10, 2, 5); rect('#0b0c14', 19, 12, 2, 3);
    }, 24, 80, 8);
    piece(z, 'biz_dh_stool', 12, 12, (ctx, rect) => { rect('#0b0c14', 0, 0, 12, 4); rect('#e06e5a', 1, 1, 10, 2); rect('#0b0c14', 2, 4, 2, 8); rect('#0b0c14', 8, 4, 2, 8); }, CX + 60, 150, 4);
  },
  people(z) { z.bizHost = person(z, 'works-lead', 'Design lead', 71, DH.teo.x, DH.teo.y, 'down'); },
  hint: touch => `The Drafting Hall. ${touch ? 'Tap' : 'Walk up to'} the big drafting board for Draft and Test, or the incident wall for Find the Break. Walk out the door at the bottom to go back.`,
  spots: z => [
    { kind: 'lead', door: z.bizDesk.door, top: DH.teo.y - 34 },
    { kind: 'drafting', door: z.bizBoard.door, top: z.bizBoard.top },
    { kind: 'incidents', door: { x: DH.wall.x + DH.wall.w / 2, y: WALL + 2 }, top: DH.wall.y },
    { kind: 'plans', door: z.bizChest.door, top: z.bizChest.top },
  ],
  info(z, spot) {
    const tap = world.touch;
    if (spot.kind === 'lead') return { title: DH_NAME, status: 'Signs off every design that leaves the hall.', cls: 'done', key: tap ? 'TAP TO TALK' : 'E TO TALK' };
    if (spot.kind === 'drafting') return { title: 'Drafting board', status: `Draft and Test · ${worksLine()}`, cls: 'ok', key: tap ? 'TAP TO DRAW' : 'E TO DRAW' };
    if (spot.kind === 'incidents') { const b = WORKS.breaks; return { title: 'Incident wall', status: b.tries ? `Find the Break · best ${b.best} of ${BREAK_N}` : 'Find the Break: which part fails first?', cls: 'ok', key: tap ? 'TAP TO PLAY' : 'E TO PLAY' }; }
    return { title: 'Plan chest', status: 'Your stars, level by level.', cls: 'done', key: tap ? 'TAP TO LOOK' : 'E TO LOOK' };
  },
  interact(z, spot) {
    if (spot.kind === 'lead') { z.talk(z.bizHost, DH_LINES, 'works-lead', DH_NAME); return; }
    if (spot.kind === 'drafting') { sfx('paper'); stop(z); bus.emit('hud:works', {}); return; }
    if (spot.kind === 'incidents') { sfx('click'); stop(z); bus.emit('hud:works', { game: 'breaks' }); return; }
    sfx('paper');
    const rows = WORK_LEVELS.map(L => {
      const bs = BRIEFS.filter(b => b.level === L.n), got = bs.reduce((n, b) => n + starsOf(b.id), 0);
      return worksOpen(L.n) ? `${L.name} ${got} of ${bs.length * 3}` : `${L.name} locked`;
    });
    world.hud?.say(z, z.bizChest.img, { key: 'biz-note', name: 'Plan chest', text: `${rows.join('. ')}.` });
  },
};

/* ------------------------------------------------------------------ the Switch House */

const SH_NAME = 'Juno Okafor, switch operator';
const SH = {
  board: { x: 120, y: 10, w: 176, h: 52 },
  console: { x: CX - 46, y: 90, w: 92, h: 28 },
  juno: { x: 66, y: 112 },
  patch: { x: 312, y: 14, w: 78, h: 48 },
  printer: { x: 314, y: 148, w: 40, h: 32 },
  cabinet: { x: 40, y: 158, w: 38, h: 36 },
};
function switchLines() {
  const r = rankOf();
  return [
    'Switch House. Every system in the Yard is wired through this room, and every one of them has a quirk.',
    'The patch panel is Map the Fields: two systems that both hold the same records, and names that lie. Look at the values before you join anything.',
    'The night clock is Night Run. Set how a job behaves when things go wrong, then go home. You find out in the morning.',
    'The printer is Log Detective. Find the line where the job first broke, not the loudest error after it.',
    'Rate limits, pagination, time zones, webhooks that arrive twice. Ask before you wire anything the obvious way.',
    'The cabinet keeps your service log: every system you have met, and how well you know it.',
    r.next ? `You're ${r.name} right now. ${r.need} more point${r.need === 1 ? '' : 's'} to ${r.next}.` : `You're ${r.name}. Nobody in the Yard knows these systems better.`,
  ];
}
const SWITCH = {
  id: 'yard',
  outside: 'the yard',
  theme: { side: '#6e392c', front: '#7a4234', trim: '#f08a4b', door: '#3c6db0', floorMat: '#3b3d4c', windows: [0.165, 0.34, 0.66, 0.84] },
  setup: () => loadYard(),
  floor: ctx => floorTiles(ctx, '#4b4f63', '#42465a'),
  backWall(ctx) {
    const rect = rectOn(ctx);
    rect('#0b0c14', 0, 0, RW, WALL);
    brick(ctx, SIDE, 2, RW - SIDE * 2, WALL - 4, '#8a4a3a');
    // the track diagram on the left: lines, points and a train
    rect('#0b0c14', 22, 12, 88, 46); rect('#23243a', 23, 13, 86, 44);
    rect('#6a6f86', 28, 24, 76, 2); rect('#6a6f86', 28, 42, 76, 2);
    for (let k = 0; k < 10; k++) rect('#6a6f86', 48 + k * 2, 26 + k * 1.6, 2, 2);
    rect('#6cc48a', 34, 22, 4, 6); rect('#e06e5a', 80, 40, 4, 6); rect('#f2c14e', 62, 22, 10, 6);
    drawText(ctx, 'TRACKS', 30, 48, '#a0a4b8');
    sconce(ctx, 116, 66, '#f08a4b'); sconce(ctx, 302, 66, '#f08a4b');
  },
  lights: [{ x: 116, y: 68 }, { x: 302, y: 68 }],
  furnish(z) {
    const b = SH.board;
    z.bizSwitch = piece(z, 'biz_sh_board', b.w, b.h, (ctx, rect, w, h) => { // the signal board: a lamp for every circuit
      rect('#0b0c14', 0, 0, w, h); rect('#3b3d4c', 1, 1, w - 2, h - 2); rect('#23243a', 4, 12, w - 8, h - 16);
      const label = 'SWITCH HOUSE', tw = textWidth(label); rect('#f08a4b', 4, 3, w - 8, 2); drawText(ctx, label, Math.round(w / 2 - tw / 2), 4, '#f4f1e8');
      for (let r = 0; r < 4; r++) for (let c = 0; c < 14; c++) { rect('#0b0c14', 10 + c * 11, 16 + r * 8, 6, 5); rect('#3a3f5e', 11 + c * 11, 17 + r * 8, 4, 3); }
    }, b.x, b.y, 0);
    z.bizLamps = z.add.graphics().setDepth(b.y + b.h + 1);
    const co = SH.console;
    z.bizConsole = piece(z, 'biz_sh_console', co.w, co.h, (ctx, rect, w, h) => { // the operator's console: levers and a screen
      rect('#0b0c14', 0, 0, w, h); rect('#4b4f63', 1, 1, w - 2, 10); rect('#6a6f86', 1, 1, w - 2, 2); rect('#3b3d4c', 1, 11, w - 2, h - 12);
      rect('#0b0c14', w / 2 - 14, 2, 28, 8); rect('#2b4a3c', w / 2 - 13, 3, 26, 6); rect('#6cc48a', w / 2 - 11, 5, 10, 1); rect('#6cc48a', w / 2 - 11, 7, 16, 1);
      for (let k = 0; k < 4; k++) { rect('#0b0c14', 8 + k * 6, 2, 2, 8); rect(k % 2 ? '#e06e5a' : '#f2c14e', 7 + k * 6, 2, 4, 2); }
      for (let k = 0; k < 4; k++) { rect('#0b0c14', w - 30 + k * 6, 2, 2, 8); rect(k % 2 ? '#6cc48a' : '#4fb0c6', w - 31 + k * 6, 2, 4, 2); }
      for (let x = 8; x < w - 4; x += 20) rect('#2a2c3a', x, 14, 14, h - 18);
    }, co.x, co.y, 12);
    const p = SH.patch;
    z.bizPatch = piece(z, 'biz_sh_patch', p.w, p.h, (ctx, rect, w, h) => { // the patch panel: jacks and cables
      rect('#0b0c14', 0, 0, w, h); rect('#3b3d4c', 1, 1, w - 2, h - 2);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) { rect('#0b0c14', 6 + c * 9, 6 + r * 10, 4, 4); rect('#a0a4b8', 7 + c * 9, 7 + r * 10, 2, 2); }
      const cables = [['#e06e5a', 8, 6, 44, 26], ['#4fb0c6', 26, 16, 62, 36], ['#f2c14e', 44, 6, 17, 36], ['#6cc48a', 62, 26, 35, 16]];
      for (const [col, x0, y0, x1, y1] of cables) for (let k = 0; k <= 20; k++) { const t = k / 20; rect(col, Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 6), 2, 2); }
      drawText(ctx, 'PATCH', 4, h - 8, '#a0a4b8');
    }, p.x, p.y, 0);
    const pr = SH.printer;
    z.bizPrinter = piece(z, 'biz_sh_printer', pr.w, pr.h, (ctx, rect, w, h) => { // the log printer: a teleprinter and its paper
      rect('#0b0c14', 0, 8, w, h - 8); rect('#6a6f86', 1, 9, w - 2, 10); rect('#4b4f63', 1, 19, w - 2, h - 20);
      rect('#0b0c14', 8, 0, 22, 10); rect('#f4f1e8', 9, 0, 20, 10); for (let y = 2; y < 9; y += 2) rect('#6a6f86', 11, y, 6 + (y % 3) * 4, 1); rect('#e06e5a', 11, 6, 10, 1);
      for (let k = 0; k < 5; k++) rect('#23243a', 5 + k * 6, 12, 4, 3);
      rect('#f4f1e8', 26, 19, 6, h - 20);
    }, pr.x, pr.y, 10);
    const cb = SH.cabinet;
    z.bizCabinet = piece(z, 'biz_sh_cabinet', cb.w, cb.h, (ctx, rect, w, h) => { // the service log cabinet: one drawer per kind of system
      rect('#0b0c14', 0, 0, w, h); rect('#5a8ad0', 1, 1, w - 2, 2); rect('#3c6db0', 1, 3, w - 2, h - 4);
      for (let y = 5; y < h - 4; y += 10) { rect('#0b0c14', 3, y + 8, w - 6, 1); rect('#f4f1e8', w / 2 - 5, y + 2, 10, 4); rect('#f2c14e', w / 2 - 2, y + 6, 4, 1); }
    }, cb.x, cb.y, 12);
    piece(z, 'biz_sh_cables', 26, 16, (ctx, rect, w, h) => {              // a crate of spare cable
      rect('#0b0c14', 0, 4, w, 12); rect('#b07a44', 1, 5, w - 2, 10); rect('#8a5a36', 1, 9, w - 2, 2);
      for (const [x, col] of [[3, '#e06e5a'], [9, '#4fb0c6'], [15, '#f2c14e']]) { rect(col, x, 0, 6, 6); rect('#0b0c14', x + 2, 2, 2, 2); }
    }, 366, 204, 10);
    piece(z, 'biz_sh_lockers', 30, 42, (ctx, rect, w, h) => {
      rect('#0b0c14', 0, 0, w, h); for (let k = 0; k < 2; k++) { rect('#6a6f86', 1 + k * 14, 1, 13, h - 2); for (let y = 4; y < 14; y += 3) rect('#3b3d4c', 4 + k * 14, y, 7, 1); rect('#f2c14e', 11 + k * 14, 22, 1, 3); }
    }, 18, 76, 10);
  },
  people(z) { z.bizHost = person(z, 'yard-operator', 'Switch operator', 83, SH.juno.x, SH.juno.y, 'down'); },
  update(z, dt) { // the signal board blinks
    if (!z.bizLamps) return;
    z.bizLampT = (z.bizLampT || 0) - dt;
    if (z.bizLampT > 0) return;
    z.bizLampT = world.reducedMotion ? 99 : 0.4;
    z.bizLampN = (z.bizLampN || 0) + 1;
    const g = z.bizLamps, b = SH.board, cols = [0x6cc48a, 0xf2c14e, 0xe06e5a, 0x4fb0c6];
    g.clear();
    for (let r = 0; r < 4; r++) for (let c = 0; c < 14; c++) {
      const h = hash2(c * 7 + z.bizLampN, r * 13);
      if (h % 3) continue;
      g.fillStyle(cols[(h >> 3) % cols.length], 1).fillRect(b.x + 11 + c * 11, b.y + 17 + r * 8, 4, 3);
    }
  },
  hint: touch => `The Switch House. ${touch ? 'Tap' : 'Walk up to'} the patch panel for Map the Fields, the clock for Night Run, the printer for Log Detective, or the console for your rank. Walk out the door at the bottom to go back.`,
  spots: z => [
    { kind: 'operator', door: { x: SH.juno.x, y: SH.juno.y + 4 }, top: SH.juno.y - 34 },   // talk from in front of her, not on top of her
    { kind: 'console', door: z.bizConsole.door, top: z.bizConsole.top },
    { kind: 'patch', door: { x: SH.patch.x + SH.patch.w / 2, y: WALL + 2 }, top: SH.patch.y },
    { kind: 'printer', door: z.bizPrinter.door, top: z.bizPrinter.top },
    { kind: 'cabinet', door: z.bizCabinet.door, top: z.bizCabinet.top },
  ],
  info(z, spot) {
    const tap = world.touch;
    if (spot.kind === 'operator') return { title: SH_NAME, status: 'Keeps every circuit in the Yard switched right.', cls: 'done', key: tap ? 'TAP TO TALK' : 'E TO TALK' };
    if (spot.kind === 'console') { const r = rankOf(); return { title: 'Switch console', status: `Yard rank: ${r.name}. ${yardLine()}`, cls: 'ok', key: tap ? 'TAP TO OPEN' : 'E TO OPEN' }; }
    if (spot.kind === 'patch') { const w = YARD.maps; return { title: 'Patch panel', status: w.tries ? `Map the Fields, best ${w.stars} of ${ROUND_STARS} stars` : 'Map the Fields: join two systems that disagree.', cls: 'ok', key: tap ? 'TAP TO WIRE' : 'E TO WIRE' }; }
    if (spot.kind === 'printer') { const l = YARD.logs; return { title: 'Log printer', status: l.tries ? `Log Detective, best ${l.best} of ${LOG_N}` : 'Log Detective: where did the job first break?', cls: 'ok', key: tap ? 'TAP TO READ' : 'E TO READ' }; }
    return { title: 'Service log', status: `${metCount()} of ${SYSTEMS.length} systems met.`, cls: 'done', key: tap ? 'TAP TO OPEN' : 'E TO OPEN' };
  },
  interact(z, spot) {
    if (spot.kind === 'operator') { z.talk(z.bizHost, switchLines(), 'yard-operator', SH_NAME); return; }
    if (spot.kind === 'console') { sfx('click'); stop(z); bus.emit('hud:yard', {}); return; }
    if (spot.kind === 'patch') { sfx('click'); stop(z); bus.emit('hud:yard', { game: 'map' }); return; }
    if (spot.kind === 'printer') { sfx('paper'); stop(z); bus.emit('hud:yard', { game: 'logs' }); return; }
    sfx('paper'); stop(z); bus.emit('hud:career', { tab: 'systems' });
  },
};

export const ROOM_LAYOUTS = { docks: roomLayout(HARBOUR), works: roomLayout(WORKS_ROOM), yard: roomLayout(SWITCH) };
// Speech keys of the people inside, so the prompt hides while they talk.
export const ROOM_GUIDE_KEYS = { harbourmaster: 'docks-master', lead: 'works-lead', operator: 'yard-operator', log: 'biz-note', plans: 'biz-note' };
