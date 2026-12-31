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
import { artCanvas, addArt } from '../world/density.js';
import { groundBase } from '../world/occlude.js';
import { standInZone } from '../world/bld3d.js';
import { LEVELS, BRIEFS, loadWorks, worksLine, levelOpen, starsOf, WORKS, BREAK_N } from '../core/works.js';
import { jobOf, weekOf, todaysJob } from '../core/works-daily.js';
import { WORKS_TERRAIN, PATH, HALL, RIG, WREN, TABLE_X, TABLE_ROW, WEIR, FALLS, STREAM, POND, NAPKIN, TODAY, COMPASS, PLANTING, worksTile, worksProps } from '../world/worksmap.js';
import { drawTerrain, puddlesOf } from '../world/terrain-draw.js';
import { waterFx } from '../world/water-fx.js';
import { SKIRT } from '../world/skirt.js';
export { worksTile, worksProps };

import { paintRig, paintRigLetters, RIG_ART, paintFan, paintTable, paintLantern, paintNapkin, paintToday, paintRolls, paintInlay, INLAY, paintBed, paintReeds, paintBoulders, paintCompass, paintArc } from '../art/works-art.js';
import { LIT } from '../world/lit.js';
const T = 16;
const NIGHT_DEPTH = 9000;
const WREN_LINES = [
  'I\'m Wren. I run the drafting hall. Every brief in here is a real kind of deployment with the names filed off.',
  'Before you draw a box, ask who waits for the answer, how many of them, what it may change, and what data it touches.',
  'Draw the request path left to right, in the order a request meets each part. Order matters: redacting after the model is too late.',
  'Some customers want to hear it from you. Every brief goes to their table before it runs: say what each part buys them, or take it off.',
  'A customer\'s brief comes back changed most mornings. It\'s on the easel by the door. No review, just a run, and yesterday\'s drawing won\'t fit.',
  'If the steps never change, build a workflow. Save agents for when the model has to choose what to do next.',
  'Put the person in front of writes, not reads. The chat stays fast, and nothing changes without an OK.',
  'Customer text is data, never instructions. And if a teller can\'t open a file, the answer can\'t quote it.',
  'Do the bill on a napkin: chats a day, times tokens, times the price. The model call is nearly always the big line.',
  'An eval set is fifty real questions, answers an expert signed off, and every incident since. Run it before launch and keep watching after.',
];

// Art painted at 2x (art/works-art.js); its texture knows its density, so everything here stays in world units.
const art = (z, key, paint) => { if (!z.textures.exists(key)) addArt(z.textures, key, paint().toCanvas(artCanvas)); return key; };
const put = (z, x, y, key, ox = 0.5, oy = 1) => z.add.image(x, y, key).setOrigin(ox, oy);
// Light that only shows after dark. The scene fades winGlow with the night but keeps a third of it by day, which suits a
// window and not a pool on the paving, so this layer follows it from nothing.
const glowLayer = z => z.add.graphics().setDepth(NIGHT_DEPTH + 1).setBlendMode(LIT);
const nightGlow = z => { z.winGlow = z.winGlow || glowLayer(z); return (z.nightGlow = z.nightGlow || glowLayer(z)); };
function updateGlow(z) { const a = Math.max(0, ((z.winGlow?.alpha ?? 0.3) - 0.3) / 0.7); z.nightGlow?.setAlpha(a); z.rigSign?.setAlpha(a * 0.85); z.lanternGlow?.setAlpha(a); z.inlay?.glow.setAlpha(a); }
// Light from an opening onto the ground in front of it: wide and faint at the far end.
function pool(g, x, y, w, len, color, a) { for (let k = 0; k < 4; k++) { const f = (k + 1) / 4, out = 5 * f; g.fillStyle(color, a * (1.15 - f)); g.fillPoints([{ x: x, y }, { x: x + w, y }, { x: x + w + out * 1.6, y: y + len * f }, { x: x - out * 0.6, y: y + len * f }], true); } }

// Barrels of rolled-up plans.
function drawRolls(z) {
  const key = art(z, 'works_rolls', paintRolls);
  for (const p of z.props.filter(q => q.name === 'rolls')) { put(z, p.x, p.y, key).setDepth(p.y); z.addStatic(p.x - 7, p.y - 6, 14, 6); }
}

// What to ask before you draw, set into the paving from the way in to the hall door, with a light running along it.
function drawInlay(z) {
  z.inlay = { x0: 13 * T + 4, y: PATH.y0 * T + 24 };
  put(z, z.inlay.x0, z.inlay.y - INLAY.y / 2, art(z, 'works_inlay', paintInlay), 0, 0).setDepth(-9.3);
  z.inlay.g = z.add.graphics().setDepth(-9.2); z.inlay.glow = z.add.graphics().setDepth(NIGHT_DEPTH + 1).setBlendMode(LIT);
}
function updateInlay(z, dt) {
  const n = z.inlay; if (!n) return;
  n.t = (n.t || 0) + (world.reducedMotion ? 0 : dt);
  n.g.clear(); n.glow.clear();
  const W = INLAY.w / 2 - 12;
  for (let k = 0; k < 3; k++) {
    const x = Math.round(n.x0 + W - ((n.t * 34 + k * W / 3) % W));
    for (let q = 0; q < 6; q++) n.g.fillStyle(0xfbe9a6, 0.9 - q * 0.15).fillRect(x + q * 2, n.y - 1, 2, 2);
    for (const r of [3, 6, 9]) n.glow.fillStyle(0xf5c85a, 0.09).fillCircle(x, n.y, r);
  }
}

// Beds, reeds and boulders, and the brass compass standing where it drew its arc in the lawn.
function drawGarden(z) {
  const winter = z.season === 'winter' || world.season === 'winter';
  for (const [x, y, w, k] of PLANTING.beds) { put(z, x, y, art(z, `works_bed_${k}${winter ? 'w' : ''}`, () => paintBed(w, k, winter))).setDepth(y); z.addStatic(x - w / 4 + 1, y - 7, w / 2 - 2, 7); }
  for (const [x, y, k] of PLANTING.reeds) put(z, x, y, art(z, `works_reeds_${k}`, () => paintReeds(k))).setDepth(y);
  for (const [x, y, k] of PLANTING.boulders) { put(z, x, y, art(z, `works_rocks_${k}`, () => paintBoulders(k))).setDepth(y); z.addStatic(x - 11, y - 7, 22, 6); }
  const { x, y } = COMPASS;
  put(z, x - 15, y - 1, art(z, 'works_arc', () => paintArc(62, 24)), 0.5, 0.5).setDepth(-9.3);
  put(z, x, y, art(z, 'works_compass', paintCompass)).setDepth(y); z.addStatic(x - 17, y - 5, 6, 5); z.addStatic(x + 12, y - 6, 6, 5);
}

// The Drafting Hall, one of the 3D buildings (tools/art/vol/m_side.py): a tower with the way in, then the studio under its
// saw-tooth roof. It keeps the middle of its old plot, so its door is near the west end.
function drawHall(z) { z.hall = standInZone(z, 'drafting', { left: HALL.left, bottom: HALL.bottom, id: 'drafting-hall' }); }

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
  const bottom = (NAPKIN.y + 1) * T, x = NAPKIN.x * T + 8;
  put(z, x, bottom - 1, art(z, 'works_napkin_board', paintNapkin)).setDepth(bottom);
  z.napkin = { door: { x, y: bottom + 4 }, top: bottom - 41 };
}

// Today's commission on its easel, east of the hall door. Drawn again when a stamp is earned or the day turns.
function drawToday(z) {
  const { x, y } = TODAY, stars = jobOf()?.stars || 0, week = weekOf().map(d => d.stars);
  z.today?.img.destroy();
  const img = put(z, x, y, art(z, `works_today_${stars}_${week.join('')}`, () => paintToday(stars, week))).setDepth(y);
  // The sheet keeps a little light of its own after dark, more while the day is open.
  z.lanternGlow.fillStyle(0x6db1dc, stars ? 0.1 : 0.2).fillRect(x - 12.5, y - 40.5, 25, 22); if (!stars) for (const r of [6, 11, 16, 21]) z.lanternGlow.fillStyle(0xffb050, 0.05).fillEllipse(x, y, r * 2.2, r);
  if (!z.today) z.addStatic(x - 14, y - 7, 28, 7);
  z.today = { img, door: { x, y: y + 2 }, top: y - 45 };
}

function drawWeirs(z) {
  const g = z.add.graphics().setDepth(-9.5);
  for (const w of [FALLS, WEIR]) {
    const x0 = w.x0 * T, x1 = (w.x1 + 1) * T, y = w.y * T;
    g.fillStyle(0x0b0c14, 1).fillRect(x0, y - 0.5, x1 - x0, 0.5);
    g.fillStyle(0x9a8f7a, 1).fillRect(x0, y, x1 - x0, 3); g.fillStyle(0xd9ccaf, 1).fillRect(x0, y, x1 - x0, 1); g.fillStyle(0x5f5040, 1).fillRect(x0, y + 2.5, x1 - x0, 0.5);
    for (let x = x0 + 3; x < x1; x += 6) { g.fillStyle(0x5f5040, 1).fillRect(x, y, 0.5, 3); g.fillStyle(0xfbf1d6, 1).fillRect(x + 0.5, y, 2, 0.5); }  // the joints in the sill (the water: world/water-fx.js)
  }
}

// Pennants on a string over the Test Rig, one per part of a Find the Break run: coloured up to your best score.
function drawBunting(z) {
  if (!z.rig) return;
  z.bunting = z.bunting || z.add.graphics().setDepth(RIG.bottom + 0.3);
  const g = z.bunting, { left, top } = z.rig, best = WORKS.breaks.best | 0, cols = [0xdc6b4e, 0xf5c85a, 0x6aa84f, 0x6db1dc];
  g.clear();
  [38, 47, 112, 121].slice(0, BREAK_N).forEach((dx, k) => { // hung from the gantry, either side of the sign
    const x = left + dx, y = top + 12, on = k < best;
    g.fillStyle(0x1b1726, 1).fillTriangle(x - 4, y, x + 4, y, x, y + 9);
    g.fillStyle(on ? cols[k % cols.length] : 0x555a72, 1).fillTriangle(x - 3, y + 0.5, x + 3, y + 0.5, x, y + 7.5);
  });
}

// The Test Rig: a wind tunnel on legs with a fan at one end. Traffic streams through it as packets.
function drawRig(z) {
  const left = Math.round(RIG.cx - RIG.w / 2), w = RIG_ART.w / 2, h = RIG_ART.h / 2 - 1, top = RIG.bottom - h, t = RIG_ART.tube;
  z.rig = { left, top, w, h, door: { x: left + 80, y: RIG.bottom - 1 }, tube: { x0: left + t.x0, x1: left + t.x1, y0: top + t.y0, y1: top + t.y1 } };
  const sh = z.add.graphics().setDepth(-5);
  sh.fillStyle(0x0b0c14, 0.2).fillRect(left + 8, RIG.bottom - 2, w - 6, 6);
  const img = put(z, left, top, art(z, 'works_rig', paintRig), 0, 0).setDepth(RIG.bottom);
  for (const f of [0, 1]) art(z, `works_fan_${f}`, () => paintFan(f));
  z.rigFan = put(z, left + RIG_ART.fan.x + 3, top + RIG_ART.fan.y, 'works_fan_0', 0.5, 0.5).setDepth(RIG.bottom + 0.2);
  z.packets = z.add.graphics().setDepth(RIG.bottom + 0.1);
  z.rigBase = groundBase({ x: left + 4, y: top + 8, w: w - 6, h: h - 8 }, 22);
  z.addStatic(z.rigBase.x, z.rigBase.y, z.rigBase.w, z.rigBase.h);
  z.occ?.add({ id: 'test-rig', rect: { x: left, y: top, w, h }, front: RIG.bottom, parts: () => [img, z.rigFan, z.packets] });
  const g = nightGlow(z), tb = z.rig.tube;
  g.fillStyle(0x6db1dc, 0.26).fillRect(tb.x0, tb.y0 - 2, tb.x1 - tb.x0, tb.y1 - tb.y0 + 4); g.fillStyle(0x3f7cba, 0.1).fillRect(tb.x0 - 6, tb.y0 - 8, tb.x1 - tb.x0 + 12, tb.y1 - tb.y0 + 16);
  const [sx, sy, sw, shh] = RIG_ART.screen; g.fillStyle(0x8fdcc3, 0.45).fillRect(left + sx, top + sy, sw, shh); pool(g, left + sx - 2, RIG.bottom + 2, sw + 4, 18, 0x6fd0c0, 0.07); pool(g, tb.x0 + left - left, RIG.bottom + 2, tb.x1 - tb.x0, 14, 0x6db1dc, 0.04);
  // The sign over the gantry, and the two work lights either side of it that shine down on the pad.
  g.fillStyle(0xfff1c8, 0.8).fillRect(left + 53, top + 0.5, 54, 1); for (const r of [4, 8, 12]) g.fillStyle(0xf5c85a, 0.035).fillRoundedRect(left + 53 - r, top + 1.5 - r, 54 + r * 2, 10.5 + r * 2, r);
  for (const x of [40, 120]) { g.fillStyle(0xffe6b0, 0.9).fillRect(left + x - 2, top + 11, 4, 2); for (let k = 0; k < 4; k++) g.fillStyle(0xffd890, 0.045).fillPoints([{ x: left + x - 2, y: top + 13 }, { x: left + x + 2, y: top + 13 }, { x: left + x + 10 + k * 5, y: RIG.bottom + 4 }, { x: left + x - 10 - k * 5, y: RIG.bottom + 4 }], true); }
  z.rigSign = put(z, left, top, art(z, 'works_rig_letters', paintRigLetters), 0, 0).setDepth(NIGHT_DEPTH + 1).setBlendMode(LIT);
  // packets: each runs left to right; now and then one turns red and drops out of the tube
  z.flow = Array.from({ length: 12 }, (_, i) => ({ x: i / 12, lane: i % 4, bad: false, drop: 0 }));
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
    const x = tb.x0 + p.x * W, y = tb.y0 + 2 + p.lane * 5 + (p.drop ? p.drop * 30 : 0);
    if (p.drop && y > tb.y1 - 2) continue;
    g.fillStyle(p.bad ? 0xdc6b4e : 0x8fdcc3, 1).fillRect(Math.round(x), Math.round(y), 4, 3);
    g.fillStyle(0xfbf7ef, p.bad ? 0.4 : 0.6).fillRect(Math.round(x) + 1, Math.round(y), 1, 1);
  }
}

// A blueprint table per level: the sheet is pinned (blue) once the level is open, covered while it's locked.
const levelStars = n => BRIEFS.filter(b => b.level === n).reduce((s, b) => s + starsOf(b.id), 0);
const levelMax = n => BRIEFS.filter(b => b.level === n).length * 3;
function drawTables(z) {
  loadWorks();
  for (const t of z.tables || []) { t.img.destroy(); t.lamp?.destroy(); }
  z.tables = [];
  z.lanternGlow = z.lanternGlow || z.add.graphics().setDepth(NIGHT_DEPTH + 1).setBlendMode(LIT);
  z.lanternGlow.clear();
  LEVELS.forEach((L, i) => {
    const x = TABLE_X[i] * T + 8, bottom = (TABLE_ROW + 1) * T - 1, open = levelOpen(L.n);
    const got = levelStars(L.n), max = levelMax(L.n), pips = !open ? 0 : got >= max ? 3 : got >= max * 0.6 ? 2 : got > 0 ? 1 : 0;
    const img = put(z, x, bottom, art(z, `works_table_${L.n}_${open ? 1 : 0}_${pips}`, () => paintTable(L.n, open, pips))).setDepth(bottom);
    // a lantern beside each table, lit once its level is open
    const lamp = put(z, x + 26, bottom, art(z, `works_lantern_${open ? 1 : 0}`, () => paintLantern(open))).setDepth(bottom);
    if (open) { z.lanternGlow.fillStyle(0xffd890, 0.6).fillRect(x + 23, bottom - 26, 6, 6); for (const r of [4, 7, 10, 13]) z.lanternGlow.fillStyle(0xffb050, 0.08).fillCircle(x + 26, bottom - 23, r); for (const r of [6, 11, 16, 21]) z.lanternGlow.fillStyle(0xffb050, 0.045).fillEllipse(x + 24, bottom - 1, r * 2.2, r); z.lanternGlow.fillStyle(0x6db1dc, 0.12).fillRect(x - 14, bottom - 33, 29, 12); }
    z.tables.push({ n: L.n, img, lamp, open, door: { x, y: bottom + 2 }, top: bottom - 38 });
  });
  drawToday(z);
  if (!z.tableBodies) { z.tableBodies = true; for (const t of z.tables) z.addStatic(t.door.x - 15, t.door.y - 14, 30, 10); }
}

export const WORKS_LAYOUT = {
  exit: 'east',
  signLabel: 'TO THE CITY',
  flow: [0, 26],            // the stream runs south (world/water.js)
  spawn: (z, from) => from === 'inside' ? { x: HALL.cx, y: HALL.bottom + 14, facing: 'down' } : { x: 37 * T, y: 14 * T + 10, facing: 'left' },
  setup(z) {
    loadWorks();
    // One scene serves every zone, so clear what a visit before this one left on it.
    z.winGlow = null; z.tables = []; z.tableBodies = false; z.fanT = 0; z.fanF = 0; z.bunting = null; z.inlay = null; z.nightGlow = null; z.lanternGlow = null; z.water = null; z.napkin = null; z.today = null; z.rigSign = null;
    z.terrain = null;
    const off = bus.on('works:progress', () => { if (z.sys.isActive()) { drawTables(z); drawBunting(z); } });
    z.events.once('shutdown', () => { off && off(); world.hud?.hush('works-wren'); });
  },
  tile: worksTile,
  props: worksProps,
  landmark(z) { drawTerrain(z, WORKS_TERRAIN, { id: 'works' }); drawWeirs(z); z.water = drawWater(z); drawInlay(z); drawGarden(z); drawHall(z); drawRig(z); drawNapkin(z); drawBunting(z); },
  guide(z) {
    drawRolls(z); drawTables(z);
    let spec; try { spec = A.people.lookFor('works-wren', 'Chief draftsperson', { seed: 53 }); } catch (e) { spec = null; }
    const key = ensurePerson(z, 'ppl_works_wren', spec || A.people.lookFor('wren', ''));
    z.wren = { s: z.add.sprite(WREN.x, WREN.y, key, 0).setOrigin(0.5, 1).setDepth(WREN.y), key, line: 0, door: { x: WREN.x, y: WREN.y - 12 }, stand: { x: WREN.x, y: WREN.y + 12 } };
    z.wren.s.play(`${key}_idle_down`);
    z.addStatic(WREN.x - 5, WREN.y - 5, 10, 5);
  },
  update: (z, dt) => { z.water?.update(dt); updateRig(z, dt); updateInlay(z, dt); updateGlow(z); },
  refresh(z) { drawTables(z); drawBunting(z); },
  hint: touch => touch ? 'Blueprint Works. Follow the paving to the Drafting Hall door and tap it to go in. The Test Rig is up the stairs. Walk off the right edge to go back.' : 'Blueprint Works. Follow the paving to the Drafting Hall door and press E to go in. The Test Rig is up the stairs. Walk off the right edge to go back.',
  spots: z => [{ kind: 'hall', door: z.hall.door, top: z.hall.top + 40 }, { kind: 'rig', door: z.rig.door, top: z.rig.top + 4 }, ...(z.napkin ? [{ kind: 'napkin', door: z.napkin.door, top: z.napkin.top }] : []), { kind: 'wren', door: z.wren.door }, ...(z.today ? [{ kind: 'today', door: z.today.door, top: z.today.top }] : []),
    ...z.tables.map(t => ({ kind: 'table', n: t.n, door: t.door, top: t.top }))],
  info(z, spot) {
    const tap = world.touch;
    if (spot.kind === 'hall') return { title: 'Drafting Hall', status: worksLine(), cls: 'ok', key: tap ? 'TAP TO GO IN' : 'E TO GO IN' };
    if (spot.kind === 'rig') return { title: 'Test Rig', status: WORKS.breaks.tries ? `Find the Break · best ${WORKS.breaks.best} of ${BREAK_N}` : 'Find the Break: which part fails first?', cls: 'ok', key: tap ? 'TAP TO PLAY' : 'E TO PLAY' };
    if (spot.kind === 'napkin') return { title: 'Napkin math', status: 'Practice: price a month of model calls', cls: 'ok', key: tap ? 'TAP TO TRY' : 'E TO TRY' };
    if (spot.kind === 'today') { const n = jobOf()?.stars || 0; return { title: 'Today\'s commission', status: n ? `${['', 'Bronze', 'Silver', 'Gold'][n]} stamp. A new one tomorrow.` : `${todaysJob().company}. No review, just a run.`, cls: 'ok', key: tap ? 'TAP TO DRAW' : 'E TO DRAW' }; }
    if (spot.kind === 'wren') return { title: 'Wren, chief draftsperson', status: 'Has notes on system design.', cls: 'done', key: tap ? 'TAP TO TALK' : 'E TO TALK' };
    const L = LEVELS.find(l => l.n === spot.n), open = levelOpen(spot.n);
    return { title: `Level ${L.n}: ${L.name}`, status: open ? `${levelStars(L.n)} of ${levelMax(L.n)} stars` : 'Locked', cls: open ? 'ok' : 'done', key: open ? (tap ? 'TAP TO DRAW' : 'E TO DRAW') : tap ? 'TAP TO LOOK' : 'E TO LOOK' };
  },
  interact(z, spot) {
    const stop = () => { z.player.body.setVelocity(0, 0); z.target = null; };
    if (spot.kind === 'hall') { z.goRoom('inside', 'outside'); return; }
    if (spot.kind === 'rig') { sfx('click'); stop(); bus.emit('hud:works', { game: 'breaks' }); return; }
    if (spot.kind === 'napkin') { sfx('paper'); stop(); bus.emit('hud:works', { game: 'napkin' }); return; }
    if (spot.kind === 'today') { sfx('paper'); stop(); bus.emit('hud:works', { game: 'today' }); return; }
    if (spot.kind === 'wren') { z.talk(z.wren, WREN_LINES, 'works-wren', 'Wren, chief draftsperson'); return; }
    const L = LEVELS.find(l => l.n === spot.n);
    if (levelOpen(spot.n)) { sfx('paper'); stop(); bus.emit('hud:works', { level: spot.n }); return; }
    sfx('blip');
    world.hud?.toast(`Level ${L.n}, ${L.name}, is still covered. Earn two stars on two briefs of level ${L.n - 1} to open it.`, 5200);
  },
};
