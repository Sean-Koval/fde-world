// The Integration Yard's layout for the zone scene: a rail yard east of the city. A concrete yard with two tracks,
// nine wagons (one per fictional system; a wagon's lamp lights once the system is in your service log), the
// Switch House where the two games are played, and Dex, an integration engineer. The way back is the path west.
import Phaser from 'phaser';
import { bus } from '../bus.js';
import { A, frame, ensurePerson } from '../world/assets.js';
import { world } from '../world/state.js';
import { sfx } from '../audio/audio.js';
import { makeCanvas, hash2 } from '../world/util.js';
import { groundBase } from '../world/occlude.js';
import { drawText, textWidth } from '../world/pixelfont.js';
import { SYSTEMS, LEVEL_NAMES, levelOf, loadYard, yardLine, rankOf } from '../core/yard.js';

const ZW = 40, ZH = 28, T = 16;                    // same size as every zone (Zone.js)
const NIGHT_DEPTH = 9000;
const PATH = { x1: 9, y0: 13, y1: 15 };              // the path in from the west edge
const YARD = { x0: 8, x1: 37, y0: 3, y1: 24 };       // the concrete yard
export const TRACKS = [6, 21];                       // track rows
const HOUSE = { cx: 25 * T, bottom: 17 * T, w: 112, h: 96 };
const DEX = { x: 18 * T + 8, y: 17 * T + 6 };
// Wagons in SYSTEMS order: five on the top track, four on the bottom one. Tile x of each wagon's left edge.
const WAGON_X = [[10, 15, 20, 25, 30], [12, 18, 24, 30]];
const SHORT = { paperline: 'PAPER', ticketdesk: 'TICKET', relaydesk: 'RELAY', quarry: 'QUARRY', gatekeeper: 'GATE', vaultline: 'VAULT', chartbridge: 'CHART', policycore: 'POLICY', clientmcp: 'MCP' };
const COLORS = ['#3c6db0', '#c0504d', '#3f8f50', '#8a6a3a', '#6a4f7a', '#4a6a8a', '#4f7a6a', '#7a6a4a', '#b0603c'];
const DEX_LINES = [
  'I\'m Dex. I wire customers\' systems together for a living, and every one of them has a quirk.',
  'In the Switch House: Wire It Up, where you connect four systems, and Log Detective, where you find the line that broke.',
  'Each wagon on the tracks is a system. Once you\'ve met one, its lamp comes on.',
  'Before you trust a number, ask how fresh it is. Before you build, ask who approves the access.',
  'Your service log keeps every system you\'ve met, its quirk and the pattern behind it. It\'s under Systems in your notebook.',
  'Test at the volume you\'ll run at. Twenty records never hit a rate limit.',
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

export function yardTile(x, y) {
  if (x <= PATH.x1 && y >= PATH.y0 && y <= PATH.y1) return x < YARD.x0 ? 'path' : 'plaza';
  if (x >= YARD.x0 && x <= YARD.x1 && y >= YARD.y0 && y <= YARD.y1) {
    if (TRACKS.includes(y) && x > YARD.x0 && x < YARD.x1) return 'road';
    return (x === YARD.x0 || x === YARD.x1 || y === YARD.y0 || y === YARD.y1) ? 'plaza_trim' : 'plaza';
  }
  if (x < 2 || x > ZW - 3 || y < 2 || y > ZH - 3) return 'grass_dark';
  return hash2(x, y) % 9 === 0 ? 'grass_flowers' : 'grass';
}

// Props, one per tile, never two on the same tile or touching (the test checks this too).
export function yardProps() {
  const out = [];
  const add = (name, tx, ty) => out.push({ name, tx, ty, x: tx * T + 8, y: ty * T + 15 });
  for (let x = 1; x < ZW - 1; x += 2) add(x % 4 === 1 ? 'tree_pine' : 'tree_round', x, 1);
  for (let y = 4; y < ZH - 2; y += 3) add('tree_pine', ZW - 2, y);
  for (let x = 3; x < ZW - 3; x += 3) add(x % 2 ? 'tree_round' : 'tree_pine', x, ZH - 2);
  [4, 7, 10, 18, 21].forEach(y => add('tree_round', 1, y));
  add('signpost', 4, PATH.y0 - 1);
  add('lamp', 7, PATH.y0 - 1); add('lamp', 7, PATH.y1 + 1);
  add('lamp', 10, 10); add('lamp', 10, 17); add('lamp', 35, 10); add('lamp', 35, 17);
  add('hydrant', 12, 11); add('coffee_cart', 33, 14);
  add('bench', 14, 17); add('bin', 16, 17); add('bench', 32, 17);
  add('crates', 36, 23); add('crates', 9, 23);  // drawn by the layout, not from the props atlas
  return out;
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
  for (const row of TRACKS) {
    const y0 = row * T, x0 = (YARD.x0 + 1) * T, x1 = YARD.x1 * T;
    g.fillStyle(0x5a3a26, 1); for (let x = x0; x < x1; x += 6) g.fillRect(x, y0 + 2, 3, 12);   // sleepers
    g.fillStyle(0x0b0c14, 1).fillRect(x0, y0 + 4, x1 - x0, 2).fillRect(x0, y0 + 10, x1 - x0, 2);
    g.fillStyle(0xa8a6b8, 1).fillRect(x0, y0 + 4, x1 - x0, 1).fillRect(x0, y0 + 10, x1 - x0, 1);  // rails
  }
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
  setup: () => loadYard(),
  tile: yardTile,
  props: yardProps,
  landmark(z) { drawTracks(z); drawHouse(z); drawWagons(z); },
  guide(z) {
    drawCrates(z);
    let spec; try { spec = A.people.lookFor('yard-dex', 'Integration engineer', { seed: 31 }); } catch (e) { spec = null; }
    const key = ensurePerson(z, 'ppl_yard_dex', spec || A.people.lookFor('dex', ''));
    z.dex = { s: z.add.sprite(DEX.x, DEX.y, key, 0).setOrigin(0.5, 1).setDepth(DEX.y), key, line: 0, door: { x: DEX.x, y: DEX.y - 12 }, stand: { x: DEX.x, y: DEX.y + 12 } };
    z.dex.s.play(`${key}_idle_down`);
    z.addStatic(DEX.x - 5, DEX.y - 5, 10, 5);
  },
  refresh(z) { drawWagons(z); },
  hint: touch => touch ? 'The Integration Yard. Tap the Switch House door to go in. Walk off the left edge to go back.' : 'The Integration Yard. Walk to the Switch House door and press E to go in. Walk off the left edge to go back.',
  spots: z => [{ kind: 'house', door: z.house.door, top: z.house.top + 30 }, { kind: 'dex', door: z.dex.door }, ...z.wagons.map(w => ({ kind: 'wagon', id: w.id, door: w.door, top: w.top }))],
  info(z, spot) {
    const tap = world.touch;
    if (spot.kind === 'house') return { title: 'Switch House', status: yardLine(), cls: 'ok', key: tap ? 'TAP TO GO IN' : 'E TO GO IN' };
    if (spot.kind === 'dex') return { title: 'Dex, integration engineer', status: 'Knows every system in the yard.', cls: 'done', key: tap ? 'TAP TO TALK' : 'E TO TALK' };
    const s = SYSTEMS.find(x => x.id === spot.id), lv = levelOf(spot.id);
    return { title: s.name, status: lv ? `${LEVEL_NAMES[lv]} · ${s.kind}` : 'Not met yet', cls: lv ? 'ok' : 'done', key: tap ? 'TAP TO LOOK' : 'E TO LOOK' };
  },
  interact(z, spot) {
    if (spot.kind === 'house') { z.goRoom('inside', 'outside'); return; }
    if (spot.kind === 'dex') { z.talk(z.dex, dexLines(), 'yard-dex', 'Dex, yard hand'); return; }
    const s = SYSTEMS.find(x => x.id === spot.id), lv = levelOf(spot.id);
    sfx('blip');
    world.hud?.toast(lv ? `${s.name}. Quirk: ${s.quirk}` : `${s.name}, ${s.kind.charAt(0).toLowerCase() + s.kind.slice(1)}. You haven't met it yet: try the games in the Switch House.`, 5200);
  },
};
