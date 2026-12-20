// The Integration Yard's layout for the zone scene: a rail yard cut into a hillside east of the city (the map, its
// levels and props: world/yardmap.js). Two tracks with nine wagons (one per fictional system; a wagon's lamp lights
// once the system is in your service log), the Switch House where the two games are played, Dex, an integration
// engineer, and a signal gantry over the top track with a lamp per Yard rank. The way back is the path west.
import Phaser from 'phaser';
import { bus } from '../bus.js';
import { A, frame, ensurePerson } from '../world/assets.js';
import { world } from '../world/state.js';
import { sfx } from '../audio/audio.js';
import { makeCanvas } from '../world/util.js';
import { groundBase } from '../world/occlude.js';
import { drawText, textWidth } from '../world/pixelfont.js';
import { SYSTEMS, LEVEL_NAMES, levelOf, loadYard, yardLine, rankOf, RANKS } from '../core/yard.js';
import { YARD_TERRAIN, ZW, TRACKS, HOUSE, DEX, WAGON_X, GANTRY, BRIDGE, yardTile, yardProps } from '../world/yardmap.js';
import { drawTerrain, terrainWalk, EXTRA } from '../world/terrain-draw.js';
export { yardTile, yardProps, TRACKS };

const T = 16;
const NIGHT_DEPTH = 9000;
const SHORT = { paperline: 'PAPER', ticketdesk: 'TICKET', relaydesk: 'RELAY', quarry: 'QUARRY', gatekeeper: 'GATE', vaultline: 'VAULT', chartbridge: 'CHART', policycore: 'POLICY', clientmcp: 'MCP' };
const COLORS = ['#3c6db0', '#c0504d', '#3f8f50', '#8a6a3a', '#6a4f7a', '#4a6a8a', '#4f7a6a', '#7a6a4a', '#b0603c'];
const DEX_LINES = [
  'I\'m Dex. I wire customers\' systems together for a living, and every one of them has a quirk.',
  'In the Switch House: Wire It Up, where you connect four systems, and Log Detective, where you find the line that broke.',
  'Each wagon on the tracks is a system. Once you\'ve met one, its lamp comes on. The gantry over the top track lights a lamp per rank.',
  'First questions on any system: how do I get in, who signs off, and how fresh is the data? Security reviews take weeks, so ask on day one.',
  'Read the error before you guess. 429 means slow down, 403 means ask someone for access, and zero characters out of a PDF means it\'s a scan.',
  'Retries make duplicates. Send an idempotency key with every write, or the refund goes out twice.',
  'Test at the volume you\'ll run at. Twenty records never hit a rate limit.',
  'Banks freeze changes at quarter end. If go-live lands in a freeze, it doesn\'t go live.',
  'Your service log keeps every system you\'ve met, its quirk and the pattern behind it. It\'s under Systems in your notebook.',
];

// Dex's second line says where you stand: your rank and what the next one takes.
function dexLines() {
  loadYard();
  const r = rankOf();
  const where = r.points === 0 ? 'Everyone starts as a yard hand. Meet a few systems and you\'ll move up.'
    : r.next ? `You're a ${r.name.toLowerCase()} here now. ${r.need} more point${r.need === 1 ? '' : 's'} in your service log and you're a ${r.next.toLowerCase()}.`
    : 'Yard master. I\'ve got nothing left to teach you, but the systems keep changing.';
  return [DEX_LINES[0], where, ...DEX_LINES.slice(1)];
}

function wagonSpots() {
  const out = []; let i = 0;
  WAGON_X.forEach((row, r) => row.forEach(tx => { const s = SYSTEMS[i++]; if (!s) return; const bottom = (TRACKS[r] + 1) * T - 2; out.push({ id: s.id, x: tx * T + T, bottom }); }));
  return out;
}

function wagonTexture(z, s, i, lit) {
  const key = `yard_wagon_${s.id}_${lit ? 1 : 0}`;
  if (z.textures.exists(key)) return key;
  const label = SHORT[s.id] || s.id.toUpperCase(), tw = textWidth(label);
  const w = Math.max(30, tw + 10), h = 22;
  const [c, ctx] = makeCanvas(w, h);
  const rect = (col, x, y, ww, hh) => { ctx.fillStyle = col; ctx.fillRect(x, y, ww, hh); };
  const body = lit ? COLORS[i % COLORS.length] : '#5a5c6b';
  rect('#0b0c14', 0, 3, w, 15); rect(body, 1, 4, w - 2, 13); rect('rgba(255,255,255,0.18)', 1, 4, w - 2, 2); rect('rgba(0,0,0,0.22)', 1, 14, w - 2, 3);
  for (let x = 6; x < w - 2; x += 8) rect('rgba(0,0,0,0.18)', x, 6, 1, 8); // planks
  rect('#0b0c14', Math.floor((w - tw) / 2) - 2, 7, tw + 4, 7); drawText(ctx, label, Math.floor((w - tw) / 2), 8, lit ? '#f4f1e8' : '#b9b5c8');
  rect('#0b0c14', 3, 17, 6, 5); rect('#3b3d4c', 4, 18, 4, 3); rect('#0b0c14', w - 9, 17, 6, 5); rect('#3b3d4c', w - 8, 18, 4, 3); // wheels
  rect('#0b0c14', Math.floor(w / 2) - 2, 0, 4, 4); rect(lit ? '#f2c14e' : '#3a3f5e', Math.floor(w / 2) - 1, 1, 2, 2); // lamp
  z.textures.addCanvas(key, c);
  return key;
}

function drawTracks(z) {
  const g = z.add.graphics().setDepth(-8);
  // the rails start at a buffer stop and run off the east edge (under the overbridge, which hides them)
  TRACKS.forEach((row, r) => {
    const y0 = row * T, x0 = (r ? 12 : 9) * T, end = (ZW + EXTRA) * T;
    const spans = r ? [[x0, BRIDGE.x0 * T], [(BRIDGE.x1 + 1) * T, end]] : [[x0, end]];
    for (const [a, b] of spans) {
      g.fillStyle(0x5a3a26, 1); for (let x = a; x < b; x += 6) g.fillRect(x, y0 + 2, 3, 12);   // sleepers
      g.fillStyle(0x0b0c14, 1).fillRect(a, y0 + 4, b - a, 2).fillRect(a, y0 + 10, b - a, 2);
      g.fillStyle(0xa8a6b8, 1).fillRect(a, y0 + 4, b - a, 1).fillRect(a, y0 + 10, b - a, 1);  // rails
    }
  });
}

function drawCrates(z) {
  const key = 'yard_crates';
  if (!z.textures.exists(key)) {
    const [c, ctx] = makeCanvas(18, 18);
    const box = (x, y, s) => { ctx.fillStyle = '#0b0c14'; ctx.fillRect(x, y, s, s); ctx.fillStyle = '#9a6a3c'; ctx.fillRect(x + 1, y + 1, s - 2, s - 2); ctx.fillStyle = '#6e4a30'; ctx.fillRect(x + 1, y + Math.floor(s / 2), s - 2, 1); ctx.fillRect(x + Math.floor(s / 2), y + 1, 1, s - 2); };
    box(0, 7, 11); box(8, 9, 9); box(4, 0, 9);
    z.textures.addCanvas(key, c);
  }
  for (const p of z.props.filter(q => q.name === 'crates')) { z.add.image(p.x, p.y, key).setOrigin(0.5, 1).setDepth(p.y); z.addStatic(p.x - 8, p.y - 6, 16, 6); }
}

function drawHouse(z) {
  const { w, h } = HOUSE, key = 'yard_switch_house';
  const winRects = [{ x: 14, y: 50 }, { x: 34, y: 50 }, { x: 70, y: 50 }, { x: 90, y: 50 }];
  if (!z.textures.exists(key)) {
    const [c, ctx] = makeCanvas(w, h);
    const rect = (col, x, y, ww, hh) => { ctx.fillStyle = col; ctx.fillRect(x, y, ww, hh); };
    rect('#0b0c14', 3, 28, w - 6, h - 28); rect('#8a4a3a', 4, 29, w - 8, h - 30);              // walls
    for (let y = 31; y < h - 2; y += 5) { rect('rgba(11,12,20,0.16)', 4, y, w - 8, 1); for (let x = 4 + ((y / 5) % 2 ? 0 : 4); x < w - 4; x += 8) rect('rgba(11,12,20,0.14)', x, y, 1, 4); }
    rect('#a35a46', 4, 29, 6, h - 30); rect('#6e392c', w - 10, 29, 6, h - 30);
    rect('#0b0c14', 0, 22, w, 8); rect('#4b4f63', 1, 23, w - 2, 6); rect('#6a6f86', 1, 23, w - 2, 2);   // flat roof with a lip
    // signal mast on the roof
    rect('#0b0c14', w - 22, 0, 4, 23); rect('#3b3d4c', w - 21, 1, 2, 22); rect('#0b0c14', w - 27, 2, 14, 10); rect('#23243a', w - 26, 3, 12, 8);
    rect('#e06e5a', w - 24, 5, 3, 3); rect('#6cc48a', w - 18, 5, 3, 3);
    // sign plate
    const label = 'SWITCH HOUSE', tw = textWidth(label);
    rect('#0b0c14', w / 2 - tw / 2 - 4, 34, tw + 8, 11); rect('#23243a', w / 2 - tw / 2 - 3, 35, tw + 6, 9); rect('#f08a4b', w / 2 - tw / 2 - 3, 35, tw + 6, 2);
    drawText(ctx, label, Math.round(w / 2 - tw / 2), 38, '#f4f1e8');
    for (const r of winRects) { rect('#0b0c14', r.x - 1, r.y - 1, 10, 12); rect('#24273e', r.x, r.y, 8, 10); rect('#3a3f5e', r.x, r.y, 8, 2); rect('#0b0c14', r.x + 4, r.y, 1, 10); }
    // double door
    rect('#0b0c14', w / 2 - 12, h - 26, 24, 26); rect('#3c6db0', w / 2 - 11, h - 24, 22, 24); rect('#5a8ad0', w / 2 - 11, h - 24, 22, 2); rect('#0b0c14', w / 2, h - 24, 1, 24);
    rect('#f2c14e', w / 2 - 4, h - 12, 2, 2); rect('#f2c14e', w / 2 + 3, h - 12, 2, 2);
    rect('#0b0c14', w / 2 - 14, h - 28, 28, 2);
    z.textures.addCanvas(key, c);
  }
  const left = Math.round(HOUSE.cx - w / 2), top = HOUSE.bottom - h;
  z.house = { left, top, w, h, door: { x: HOUSE.cx, y: HOUSE.bottom - 1 } };
  const sh = z.add.graphics().setDepth(-5);
  sh.fillStyle(0x0b0c14, 0.22).fillRect(left + 8, HOUSE.bottom - 4, w, 8);
  const img = z.add.image(left, top, key).setOrigin(0, 0).setDepth(HOUSE.bottom);
  // only the ground base blocks; you can walk round the back of the Switch House
  z.house.base = groundBase({ x: left + 4, y: top + 30, w: w - 8, h: h - 30 });
  z.addStatic(z.house.base.x, z.house.base.y, z.house.base.w, z.house.base.h);
  z.occ?.add({ id: 'switch-house', rect: { x: left, y: top, w, h }, front: HOUSE.bottom, parts: [img] });
  z.winGlow = z.add.graphics().setDepth(NIGHT_DEPTH + 1).setBlendMode(Phaser.BlendModes.ADD);
  z.winGlow.fillStyle(0xffc870, 0.35);
  for (const r of winRects) z.winGlow.fillRect(left + r.x - 2, top + r.y - 2, 12, 14);
}

// The signal gantry over the top track: two lattice legs and a beam with five signal lamps, one per Yard rank, lit up
// to your rank. Seen from the knoll as you arrive; stand by its foot to read where you are.
function drawGantry(z) {
  const x = GANTRY.x * T + 8, footN = GANTRY.y0 * T + 14, footS = GANTRY.y1 * T + 14, rise = 44;
  if (!z.gantry) {
    const g = z.add.graphics().setDepth(footN);
    const leg = (fy) => { g.fillStyle(0x0b0c14, 1).fillRect(x - 3, fy - rise, 6, rise); g.fillStyle(0x5d6070, 1).fillRect(x - 2, fy - rise, 4, rise); for (let y = fy - rise + 3; y < fy; y += 6) g.fillStyle(0x3b3d4c, 1).fillRect(x - 2, y, 4, 1); };
    leg(footN);
    const front = z.add.graphics().setDepth(footS);                   // the south leg and the beam draw over you
    front.fillStyle(0x0b0c14, 1).fillRect(x - 3, footS - rise, 6, rise); front.fillStyle(0x5d6070, 1).fillRect(x - 2, footS - rise, 4, rise);
    for (let y = footS - rise + 3; y < footS; y += 6) front.fillStyle(0x3b3d4c, 1).fillRect(x - 2, y, 4, 1);
    front.fillStyle(0x0b0c14, 1).fillRect(x - 5, footN - rise - 2, 10, footS - footN + 4);
    front.fillStyle(0x6f7280, 1).fillRect(x - 4, footN - rise - 1, 8, footS - footN + 2);
    front.fillStyle(0xf2c14e, 1).fillRect(x - 4, footN - rise - 1, 8, 1);
    z.gantry = { lamps: z.add.graphics().setDepth(footS + 0.1), glow: z.add.graphics().setDepth(NIGHT_DEPTH + 1).setBlendMode(Phaser.BlendModes.ADD), x, top: footN - rise, step: (footS - footN) / 5,
      door: { x: x - 16, y: footS - 4 } };
    z.addStatic(x - 3, footN - 4, 6, 4); z.addStatic(x - 3, footS - 4, 6, 4);
  }
  const r = rankOf(), G = z.gantry;
  G.lamps.clear(); G.glow.clear();
  for (let k = 0; k < RANKS.length; k++) {
    const ly = Math.round(G.top + 2 + k * G.step), on = k <= r.i;
    G.lamps.fillStyle(0x0b0c14, 1).fillRect(G.x - 3, ly, 6, 6);
    G.lamps.fillStyle(on ? (k === RANKS.length - 1 ? 0x6cc48a : 0xf2c14e) : 0x3a3f5e, 1).fillRect(G.x - 2, ly + 1, 4, 4);
    if (on) G.glow.fillStyle(0xffc870, 0.35).fillRect(G.x - 5, ly - 2, 10, 10);
  }
  G.lit = r.i + 1;
}

function drawWagons(z) {
  loadYard();
  z.wagons = z.wagons || [];
  for (const w of z.wagons) w.img.destroy();
  z.wagons = [];
  wagonSpots().forEach((sp) => {
    const i = SYSTEMS.findIndex(s => s.id === sp.id), s = SYSTEMS[i], lit = levelOf(s.id) > 0;
    const key = wagonTexture(z, s, i, lit);
    const img = z.add.image(sp.x, sp.bottom, key).setOrigin(0.5, 1).setDepth(sp.bottom);
    const fw = img.width;
    z.wagons.push({ id: s.id, img, lit, door: { x: sp.x, y: sp.bottom + 2 }, top: sp.bottom - 26, w: fw });
  });
  if (!z.wagonBodies) { z.wagonBodies = true; for (const w of z.wagons) z.addStatic(w.door.x - w.w / 2 + 2, w.door.y - 10, w.w - 4, 8); }
  z.occ?.remove('wagon');
  for (const w of z.wagons) z.occ?.add({ id: `wagon-${w.id}`, kind: 'wagon', rect: { x: w.door.x - w.w / 2, y: w.img.y - w.img.height, w: w.w, h: w.img.height }, front: w.img.y, parts: [w.img] });
}

export const YARD_LAYOUT = {
  exit: 'west',
  signLabel: 'TO THE CITY',
  spawn: (z, from) => from === 'inside' ? { x: HOUSE.cx, y: HOUSE.bottom + 14, facing: 'down' } : { x: 3 * T, y: 14 * T + 10, facing: 'right' },
  setup(z) { loadYard(); z.gantry = null; z.wagons = []; z.wagonBodies = false; z.terrain = null; z.walkRoute = null; z.walkLeg = null; z.walkBlock = null; },
  tile: yardTile,
  props: yardProps,
  landmark(z) { drawTerrain(z, YARD_TERRAIN, { id: 'yard' }); drawTracks(z); drawHouse(z); drawWagons(z); drawGantry(z); },
  guide(z) {
    drawCrates(z);
    let spec; try { spec = A.people.lookFor('yard-dex', 'Integration engineer', { seed: 31 }); } catch (e) { spec = null; }
    const key = ensurePerson(z, 'ppl_yard_dex', spec || A.people.lookFor('dex', ''));
    z.dex = { s: z.add.sprite(DEX.x, DEX.y, key, 0).setOrigin(0.5, 1).setDepth(DEX.y), key, line: 0, door: { x: DEX.x, y: DEX.y - 12 }, stand: { x: DEX.x, y: DEX.y + 12 } };
    z.dex.s.play(`${key}_idle_down`);
    z.addStatic(DEX.x - 5, DEX.y - 5, 10, 5);
  },
  refresh(z) { drawWagons(z); drawGantry(z); },
  update(z) { terrainWalk(z); },
  hint: touch => touch ? 'The Integration Yard. Take the ramp down to the Switch House and tap its door to go in. Walk off the left edge to go back.' : 'The Integration Yard. Take the ramp down to the Switch House door and press E to go in. Walk off the left edge to go back.',
  spots: z => [{ kind: 'house', door: z.house.door, top: z.house.top + 30 }, { kind: 'dex', door: z.dex.door }, ...(z.gantry ? [{ kind: 'gantry', door: z.gantry.door, top: z.gantry.top }] : []), ...z.wagons.map(w => ({ kind: 'wagon', id: w.id, door: w.door, top: w.top }))],
  info(z, spot) {
    const tap = world.touch;
    if (spot.kind === 'house') return { title: 'Switch House', status: yardLine(), cls: 'ok', key: tap ? 'TAP TO GO IN' : 'E TO GO IN' };
    if (spot.kind === 'dex') return { title: 'Dex, integration engineer', status: 'Knows every system in the yard.', cls: 'done', key: tap ? 'TAP TO TALK' : 'E TO TALK' };
    if (spot.kind === 'gantry') { const r = rankOf(); return { title: 'Signal gantry', status: `${r.i + 1} of ${RANKS.length} lamps lit · ${r.name}`, cls: 'ok', key: tap ? 'TAP TO READ' : 'E TO READ' }; }
    const s = SYSTEMS.find(x => x.id === spot.id), lv = levelOf(spot.id);
    return { title: s.name, status: lv ? `${LEVEL_NAMES[lv]} · ${s.kind}` : 'Not met yet', cls: lv ? 'ok' : 'done', key: tap ? 'TAP TO LOOK' : 'E TO LOOK' };
  },
  interact(z, spot) {
    if (spot.kind === 'house') { z.goRoom('inside', 'outside'); return; }
    if (spot.kind === 'dex') { z.talk(z.dex, dexLines(), 'yard-dex', 'Dex, yard hand'); return; }
    if (spot.kind === 'gantry') { const r = rankOf(); sfx('blip'); world.hud?.toast(`One lamp per Yard rank. You're a ${r.name.toLowerCase()}: ${r.says}${r.next ? ` ${r.need} more point${r.need === 1 ? '' : 's'} lights the next lamp (${r.next.toLowerCase()}).` : ' Every lamp is lit.'}`, 5200); return; }
    const s = SYSTEMS.find(x => x.id === spot.id), lv = levelOf(spot.id);
    sfx('blip');
    world.hud?.toast(lv ? `${s.name}. Quirk: ${s.quirk}` : `${s.name}, ${s.kind.charAt(0).toLowerCase() + s.kind.slice(1)}. You haven't met it yet: try the games in the Switch House.`, 5200);
  },
};
