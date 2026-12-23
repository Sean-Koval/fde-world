// Inside the side zones' three businesses: the Harbour Master's office (Decomposition Docks), the Drafting Hall
// (Blueprint Works) and the Switch House (Integration Yard). Each is a room you walk into from the building's door,
// served by the same Zone scene as the outside (data { id, room: 'inside' }), the way the Spire's floors are.
// The office and the Switch House are drawn in room-harbour.js and room-switch.js (what they share: room-kit.js); the
// Drafting Hall is here. A room is one baked texture (floor, walls, the front wall with its windows) plus furniture
// drawn as separate images, so you walk behind a desk and not over it. Each room has someone to talk to and
// stations that open the zone's games:
//   Harbour Master's office: Captain Ines Vale at her desk, the manifest board (Load the Ship), the chart table
//     (First Crate) and the harbour log (how many jobs have sailed).
//   Drafting Hall: Teo Halden at the lead's desk, the big drafting board (Draft and Test), the incident wall
//     (Find the Break) and the plan chest (stars per level).
//   Switch House: Juno Okafor by the levers, the switch console (the Yard and your rank), the patch panel
//     (Map the Fields), the night clock (Night Run), the log printer (Log Detective) and the service log cabinet.
// The walls, floor and colours follow each building's outside: cream boards and teal trim, brick under a saw-tooth
// skylight, red brick and cream boards. Walk out through the door gap at the bottom to go back outside.
import Phaser from 'phaser';
import { bus } from '../bus.js';
import { A, ensurePerson } from '../world/assets.js';
import { world } from '../world/state.js';
import { sfx } from '../audio/audio.js';
import { makeCanvas, hash2, shade } from '../world/util.js';
import { drawText, textWidth } from '../world/pixelfont.js';
import { LEVELS as WORK_LEVELS, BRIEFS, loadWorks, worksLine, levelOpen as worksOpen, starsOf, WORKS, BREAK_N } from '../core/works.js';
import { HARBOUR_ROOM } from './room-harbour.js';
import { SWITCH_ROOM } from './room-switch.js';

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

export const ROOM_LAYOUTS = { docks: HARBOUR_ROOM, works: roomLayout(WORKS_ROOM), yard: SWITCH_ROOM };
// Speech keys of the people inside, so the prompt hides while they talk.
export const ROOM_GUIDE_KEYS = { harbourmaster: 'docks-master', lead: 'works-lead', operator: 'yard-operator', log: 'biz-note', plans: 'biz-note' };
