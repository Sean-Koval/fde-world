// Decomposition Docks' layout for the zone scene: a harbour south of the city. A stone quay with the Harbour Master's
// office (where both games are played), a crane over the berth, a cargo ship moored at the long pier (its pennants
// fill in as you clear jobs, and it sails off when you finish one), crates, bollards, a rowboat, and Marlo the dock
// hand. The way back to the city is the path north. A path runs off the east edge onto Harbor Park's boardwalk
// (parkmap.js WEST_GATE): walk off it to go there, and come back the same way. The Harbor Park tram line crosses the
// grass above the quay, from the north edge to the east edge (world/docksline.js), and a tram runs through now and then.
import Phaser from 'phaser';
import { bus } from '../bus.js';
import { A, ensurePerson } from '../world/assets.js';
import { world } from '../world/state.js';
import { Pedestrians } from '../world/life.js';
import { Grid } from '../world/pathfind.js';
import { sfx } from '../audio/audio.js';
import { makeCanvas, hash2 } from '../world/util.js';
import { groundBase } from '../world/occlude.js';
import { drawText, textWidth } from '../world/pixelfont.js';
import { PUZZLES, loadDocks, starsFor, docksLine, clearedCount } from '../core/docks.js';
import { gateToDocksY, docksToGateY } from '../world/parkmap.js';
import { DOCKS_LINE, docksRails, isDocksRail, docksLinePath, docksCut } from '../world/docksline.js';
import { drawStreetArt, PassingTram } from '../world/tram.js';
import { docksLean } from '../world/docksview.js';
import { SKIRT } from '../world/skirt.js';

const ZW = 40, ZH = 28, T = 16;                    // same size as every zone (Zone.js)
const NIGHT_DEPTH = 9000;
export const PATH = { x0: 19, x1: 21, y1: 8 };      // the path down from the north edge to the quay
export const QUAY = { x0: 2, x1: 37, y0: 9, y1: 17 };
export const HARBOR_PARK = { x0: 38, y0: 12, y1: 14 }; // the opening in the east edge, onto Harbor Park's boardwalk
export const PIERS = [{ x0: 20, x1: 21, y0: 18, y1: 25 }, { x0: 7, x1: 8, y0: 18, y1: 21 }];
const OFFICE = { cx: 8 * T + 8, bottom: 14 * T, w: 96, h: 84 };
const SHIP = { left: 22 * T + 6, bottom: 25 * T - 2, w: 208, h: 118 };
const CRANE = { x: 31 * T, bottom: 16 * T + 14, w: 56, h: 116 };
const HAND = { x: 17 * T + 8, y: 16 * T + 8 };
const HAND_NAME = 'Marlo, dock hand';
const HAND_LINES = [
  'I\'m Marlo. I load ships for a living, and the trick is the same as yours: what goes in, and in what order.',
  'Every job in the Harbour Master\'s office is a pile of crates. Only some of them belong in the first sailing.',
  'Watch for crates nobody asked for, crates that need the customer to decide something, and speed-ups before you\'ve measured anything.',
  'Load what a crate needs before the crate. You can\'t label data you can\'t read, and you can\'t measure a thing you haven\'t built.',
  'Agree how you\'ll know it worked before you build it. That crate is small, and it goes in first more often than not.',
  'Plans change at the gangway. When the hold shrinks, cut the nice-to-haves, never the crate the job stands on.',
  'Ask me one good question on the big jobs. Some dependencies aren\'t written on any crate.',
];

export function docksTile(x, y) {
  if (y >= QUAY.y1 + 1) {
    for (const p of PIERS) if (x >= p.x0 && x <= p.x1 && y >= p.y0 && y <= p.y1) return 'floor_wood';
    return 'water';
  }
  if (isDocksRail(x, y, ZW)) return 'plaza'; // the Harbor Park line's bed of setts (world/docksline.js)
  if (x >= PATH.x0 && x <= PATH.x1 && y <= PATH.y1) return 'path';
  if (x >= HARBOR_PARK.x0 && y >= HARBOR_PARK.y0 && y <= HARBOR_PARK.y1) return 'path';
  if (x >= QUAY.x0 && x <= QUAY.x1 && y >= QUAY.y0 && y <= QUAY.y1) {
    const eastOpen = x === QUAY.x1 && y >= HARBOR_PARK.y0 && y <= HARBOR_PARK.y1;
    return (y === QUAY.y1 || y === QUAY.y0 || x === QUAY.x0 || (x === QUAY.x1 && !eastOpen)) ? 'plaza_trim' : 'plaza';
  }
  if (x < 2 || x > ZW - 3 || y < 2) return 'grass_dark';
  return hash2(x, y) % 9 === 0 ? 'grass_flowers' : 'grass';
}

// Props, one per tile, never two on the same tile or touching (the test checks this too).
export function docksProps() {
  const out = [];
  const add = (name, tx, ty) => out.push({ name, tx, ty, x: tx * T + 8, y: ty * T + 15 });
  // a tree line along the top, open where the path comes in
  // a tree line along the top, open where the path comes in and where the tram line does
  for (let x = 1; x < ZW - 1; x += 2) if ((x < PATH.x0 - 2 || x > PATH.x1 + 2) && Math.abs(x - DOCKS_LINE.x) > 1) add(x % 4 === 1 ? 'tree_pine' : 'tree_round', x, 1);
  [5, 7].forEach(y => { add('tree_round', 1, y); add('tree_pine', ZW - 2, y); });
  [10, 13, 16].forEach(y => add('tree_pine', 0, y));
  add('tree_round', ZW - 1, 10); add('tree_round', ZW - 1, 16);
  // a few trees and a bench on the grass above the quay
  [[5, 4], [10, 6], [14, 3], [27, 5], [31, 5], [34, 7]].forEach(([x, y]) => add(x % 2 ? 'tree_round' : 'tree_pine', x, y));
  add('bench', 24, 6); add('bush', 16, 6);
  add('signpost', PATH.x1 + 2, 3);                  // drawn by the scene, not from the props atlas
  // lamps along the quay
  [[4, 10], [16, 10], [25, 10], [35, 10], [14, 16], [26, 16]].forEach(([x, y]) => add('lamp', x, y));
  add('bin', 18, 10); add('bench', 22, 10);
  // drawn by the layout: bollards on the waterfront, cargo stacks, the Harbor Park sign
  [4, 10, 18, 24, 29, 35].forEach(x => add('bollard', x, QUAY.y1));
  add('cargo', 13, 13); add('cargo', 3, 13); add('cargo', 26, 13); add('cargo', 35, 15);
  add('parksign', QUAY.x1, HARBOR_PARK.y0 - 2);
  return out;
}

/* ---------- drawing ---------- */
function rectOn(ctx) { return (col, x, y, w, h) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); }; }

function drawOffice(z) {
  const { w, h } = OFFICE, key = 'docks_office';
  const winRects = [{ x: 12, y: 46 }, { x: 28, y: 46 }, { x: 62, y: 46 }, { x: 78, y: 46 }];
  if (!z.textures.exists(key)) {
    const [c, ctx] = makeCanvas(w, h); const rect = rectOn(ctx);
    rect('#0b0c14', 3, 24, w - 6, h - 24); rect('#d9cfb4', 4, 25, w - 8, h - 26);              // painted boards
    for (let y = 28; y < h - 2; y += 4) rect('rgba(11,12,20,0.10)', 4, y, w - 8, 1);
    rect('#e9e0c8', 4, 25, 5, h - 26); rect('#b9ae94', w - 9, 25, 5, h - 26);
    // pitched roof, dark teal, with a lookout
    for (let i = 0; i < 22; i++) { const half = Math.round(w / 2 - 22 + i * 1.05); rect(i === 21 ? '#0b0c14' : '#2f5d62', w / 2 - half, 4 + i, half * 2, 1); rect('#3f7a7f', w / 2 - half, 4 + i, Math.max(1, Math.round(half * 0.5)), 1); }
    rect('#0b0c14', w / 2 - 9, 0, 18, 8); rect('#f2c14e', w / 2 - 8, 1, 16, 6); rect('#0b0c14', w / 2 - 1, 1, 2, 6);  // lookout lamp
    // sign plate
    const label = 'HARBOUR MASTER', tw = textWidth(label);
    rect('#0b0c14', w / 2 - tw / 2 - 4, 30, tw + 8, 11); rect('#23243a', w / 2 - tw / 2 - 3, 31, tw + 6, 9); rect('#4fb0c6', w / 2 - tw / 2 - 3, 31, tw + 6, 2);
    drawText(ctx, label, Math.round(w / 2 - tw / 2), 34, '#f4f1e8');
    for (const r of winRects) { rect('#0b0c14', r.x - 1, r.y - 1, 10, 12); rect('#24273e', r.x, r.y, 8, 10); rect('#3a3f5e', r.x, r.y, 8, 2); rect('#0b0c14', r.x, r.y + 5, 8, 1); }
    // a life ring by the door, and the door
    rect('#0b0c14', 14, h - 22, 10, 10); rect('#e06e5a', 15, h - 21, 8, 8); rect('#f4f1e8', 17, h - 21, 4, 8); rect('#f4f1e8', 15, h - 19, 8, 4); rect('#0b0c14', 17, h - 19, 4, 4);
    rect('#0b0c14', w / 2 - 10, h - 26, 20, 26); rect('#2f5d62', w / 2 - 9, h - 24, 18, 24); rect('#3f7a7f', w / 2 - 9, h - 24, 18, 2);
    rect('#f2c14e', w / 2 + 4, h - 12, 2, 2); rect('#0b0c14', w / 2 - 12, h - 28, 24, 2);
    z.textures.addCanvas(key, c);
  }
  const left = Math.round(OFFICE.cx - w / 2), top = OFFICE.bottom - h;
  z.office = { left, top, w, h, door: { x: OFFICE.cx, y: OFFICE.bottom - 1 } };
  z.add.graphics().setDepth(-5).fillStyle(0x0b0c14, 0.22).fillRect(left + 8, OFFICE.bottom - 4, w, 8);
  const img = z.add.image(left, top, key).setOrigin(0, 0).setDepth(OFFICE.bottom);
  // only the ground base blocks; you can walk round the back of the office
  z.office.base = groundBase({ x: left + 4, y: top + 26, w: w - 8, h: h - 26 });
  z.addStatic(z.office.base.x, z.office.base.y, z.office.base.w, z.office.base.h);
  z.occ?.add({ id: 'harbour-office', rect: { x: left, y: top, w, h }, front: OFFICE.bottom, parts: [img] });
  const glow = z.add.graphics().setDepth(NIGHT_DEPTH + 1).setBlendMode(Phaser.BlendModes.ADD);
  glow.fillStyle(0xffc870, 0.35);
  for (const r of winRects) glow.fillRect(left + r.x - 2, top + r.y - 2, 12, 14);
  glow.fillStyle(0xffd27a, 0.5).fillRect(left + w / 2 - 10, top - 1, 20, 10);
  z.winGlow = glow;
}

// The cargo ship, moored along the east side of the long pier, bow to the east.
function shipTexture(z) {
  const key = 'docks_ship';
  if (z.textures.exists(key)) return key;
  const { w, h } = SHIP; const [c, ctx] = makeCanvas(w, h); const rect = rectOn(ctx);
  const deck = 80, keel = h - 2;
  // hull, row by row: a raked bow on the right, a rounded stern on the left
  for (let y = deck; y <= keel; y++) {
    const k = (y - deck) / (keel - deck);
    const x0 = Math.round(4 + k * 10), x1 = Math.round(w - 4 - k * 34);
    rect('#0b0c14', x0 - 1, y, x1 - x0 + 2, 1);
    const col = y < deck + 4 ? '#f4f1e8' : y < keel - 10 ? '#2b4a7a' : '#b8463a';
    rect(col, x0, y, x1 - x0, 1);
  }
  rect('#3a5c94', 10, deck + 5, w - 30, 2);                       // a highlight along the hull
  const name = 'MV FIRST SLICE', nw = textWidth(name);
  drawText(ctx, name, Math.round(w / 2 - nw / 2 - 6), deck + 12, '#f4f1e8');
  // the hold: four hatch covers along the deck (the crates go in here)
  for (let i = 0; i < 4; i++) { const hx = 58 + i * 30; rect('#0b0c14', hx - 1, deck - 9, 26, 10); rect('#8a6a3a', hx, deck - 8, 24, 8); rect('#a5814a', hx, deck - 8, 24, 2); rect('#6e542c', hx + 11, deck - 8, 2, 8); }
  // the bridge at the stern, with a funnel
  rect('#0b0c14', 9, 40, 38, deck - 40); rect('#e9e6dc', 10, 41, 36, deck - 41); rect('#c9c5b8', 10, 41, 36, 3);
  for (let i = 0; i < 4; i++) { rect('#24273e', 13 + i * 8, 48, 6, 6); rect('#3a3f5e', 13 + i * 8, 48, 6, 2); }
  for (let i = 0; i < 4; i++) rect('#24273e', 13 + i * 8, 62, 6, 5);
  rect('#0b0c14', 22, 22, 14, 19); rect('#d9a03a', 23, 23, 12, 17); rect('#2b4a7a', 23, 28, 12, 4);
  // the foremast, with a stay down to the bow
  rect('#0b0c14', w - 54, 6, 3, deck - 6); rect('#5a5c6b', w - 53, 6, 1, deck - 6); rect('#0b0c14', w - 66, 22, 28, 2);
  ctx.fillStyle = '#0b0c14'; for (let i = 0; i < 40; i++) ctx.fillRect(w - 52 + Math.round(i * 0.9), 8 + Math.round(i * 1.8), 1, 1);
  // the pennant line from the mast top back to the bridge (the pennants are drawn on top by the layout)
  for (let i = 0; i <= 120; i++) ctx.fillRect(Math.round(w - 53 - i * 1.05), Math.round(7 + i * 0.27), 1, 1);
  z.textures.addCanvas(key, c);
  return key;
}
// Pennants along the line, one per job: lit (in its level's colour) once you've cleared it.
const PENNANT_COLS = [0xf2c14e, 0x6cc48a, 0x7fa8e8, 0xe06e5a];
export function pennantSpots() {
  return PUZZLES.map((p, i) => { const t = (i + 0.7) / (PUZZLES.length + 0.2); return { id: p.id, level: p.level, x: Math.round(SHIP.w - 53 - t * 126), y: Math.round(7 + t * 126 * 0.27) }; });
}
function drawPennants(z) {
  loadDocks();
  const g = z.pennants || (z.pennants = z.add.graphics());
  g.clear();
  for (const s of pennantSpots()) {
    const lit = starsFor(s.id) >= 2, col = lit ? PENNANT_COLS[(s.level - 1) % PENNANT_COLS.length] : 0x5a5c6b;
    g.fillStyle(0x0b0c14, 1).fillTriangle(s.x - 1, s.y, s.x + 5, s.y, s.x + 2, s.y + 8);
    g.fillStyle(col, 1).fillTriangle(s.x, s.y + 1, s.x + 4, s.y + 1, s.x + 2, s.y + 6);
  }
  z.litPennants = clearedCount();
}
function drawShip(z) {
  const key = shipTexture(z), { left, bottom, w, h } = SHIP, top = bottom - h;
  z.add.graphics().setDepth(-6).fillStyle(0x0b0c14, 0.18).fillRect(left + 10, bottom - 4, w - 30, 6);
  const img = z.add.image(left, top, key).setOrigin(0, 0).setDepth(bottom);
  drawPennants(z);
  z.pennants.setPosition(left, top).setDepth(bottom + 0.5);
  // a wake line at the waterline, and the gangway from the pier up to the deck
  const gang = z.add.graphics().setDepth(PIERS[0].y0 * T + 4 * T);
  gang.fillStyle(0x0b0c14, 1).fillRect(PIERS[0].x1 * T + 12, 21 * T + 2, 14, 6);
  gang.fillStyle(0x9a6a3c, 1).fillRect(PIERS[0].x1 * T + 13, 21 * T + 3, 12, 4);
  gang.fillStyle(0x6e4a30, 1); for (let x = 0; x < 12; x += 3) gang.fillRect(PIERS[0].x1 * T + 13 + x, 21 * T + 3, 1, 4);
  z.ship = { img, left, top, w, h, home: left, door: { x: PIERS[0].x1 * T + 6, y: 21 * T + 4 }, sailing: false };
  z.occ?.add({ id: 'ship', rect: { x: left, y: top, w, h }, front: bottom, parts: () => [img, z.pennants] });
  if (!world.reducedMotion) z.tweens.add({ targets: [img, z.pennants], y: '+=1', duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
}
// Off she goes: the ship sails east out of the harbour, then a fresh one comes in to the berth.
export function sailShip(z) {
  const s = z.ship; if (!s || s.sailing) return;
  s.sailing = true;
  const parts = [s.img, z.pennants];
  if (world.reducedMotion) { s.sailing = false; return; }
  sfx('whoosh');
  z.tweens.add({ targets: parts, x: `+=${ZW * T - s.left + 40}`, duration: 2600, ease: 'Sine.easeIn',
    onComplete: () => {
      parts.forEach(o => { o.x = s.home; o.setAlpha(0); });
      z.tweens.add({ targets: parts, alpha: 1, duration: 700, delay: 500, onComplete: () => { s.sailing = false; } });
    } });
}

function drawCrane(z) {
  const key = 'docks_crane', { w, h } = CRANE;
  if (!z.textures.exists(key)) {
    const [c, ctx] = makeCanvas(w, h); const rect = rectOn(ctx);
    const leg = (x) => { rect('#0b0c14', x - 1, 30, 6, h - 30); rect('#e0a33a', x, 31, 4, h - 32); for (let y = 36; y < h - 4; y += 10) rect('#0b0c14', x, y, 4, 1); };
    leg(6); leg(w - 12);
    rect('#0b0c14', 4, 40, w - 8, 5); rect('#e0a33a', 5, 41, w - 10, 3);             // cross beam
    rect('#0b0c14', 2, 22, w - 4, 10); rect('#e0a33a', 3, 23, w - 6, 8); rect('#f2c14e', 3, 23, w - 6, 2); // the jib
    rect('#0b0c14', 10, 8, 18, 16); rect('#3c6db0', 11, 9, 16, 14); rect('#8fd0ff', 13, 11, 12, 5);       // the cab
    rect('#0b0c14', 0, h - 4, 14, 4); rect('#0b0c14', w - 16, h - 4, 14, 4);                                // feet
    z.textures.addCanvas(key, c);
  }
  const left = Math.round(CRANE.x - w / 2), top = CRANE.bottom - h;
  const img = z.add.image(left, top, key).setOrigin(0, 0).setDepth(CRANE.bottom);
  // the cable and hook with a crate on it, swinging gently over the berth
  const hook = z.add.container(left + w - 8, top + 31).setDepth(CRANE.bottom + 0.2);
  const g = z.add.graphics();
  g.fillStyle(0x0b0c14, 1).fillRect(-1, 0, 1, 34).fillRect(-4, 34, 7, 2);
  g.fillStyle(0x0b0c14, 1).fillRect(-7, 36, 13, 11); g.fillStyle(0x9a6a3c, 1).fillRect(-6, 37, 11, 9); g.fillStyle(0x6e4a30, 1).fillRect(-6, 41, 11, 1).fillRect(-1, 37, 1, 9);
  hook.add(g);
  if (!world.reducedMotion) z.tweens.add({ targets: hook, angle: { from: -4, to: 4 }, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  z.crane = { img, hook, left, top, w, h };
  // only the two feet block; walk between the legs
  z.addStatic(left, CRANE.bottom - 6, 14, 6); z.addStatic(left + w - 16, CRANE.bottom - 6, 14, 6);
  z.occ?.add({ id: 'crane', rect: { x: left, y: top, w, h }, front: CRANE.bottom, parts: () => [img, hook] });
}

function drawSmallProps(z) {
  const tex = (key, w, h, draw) => { if (!z.textures.exists(key)) { const [c, ctx] = makeCanvas(w, h); draw(rectOn(ctx), ctx); z.textures.addCanvas(key, c); } return key; };
  const bollard = tex('docks_bollard', 8, 9, (r) => { r('#0b0c14', 1, 0, 6, 9); r('#3b3d4c', 2, 1, 4, 7); r('#5a5c6b', 2, 1, 4, 2); r('#0b0c14', 0, 2, 8, 2); });
  const cargo = tex('docks_cargo', 26, 22, (r) => {
    const box = (x, y, w2, h2, a, b) => { r('#0b0c14', x, y, w2, h2); r(a, x + 1, y + 1, w2 - 2, h2 - 2); r(b, x + 1, y + Math.floor(h2 / 2), w2 - 2, 1); for (let k = x + 4; k < x + w2 - 2; k += 4) r(b, k, y + 1, 1, h2 - 2); };
    box(0, 9, 14, 13, '#3f8f50', '#2f6b3c'); box(12, 11, 14, 11, '#3c6db0', '#2b4a7a'); box(5, 0, 13, 11, '#c0504d', '#8a3a37');
  });
  for (const p of z.props) {
    if (p.name === 'bollard') { z.add.image(p.x, p.y - 2, bollard).setOrigin(0.5, 1).setDepth(p.y - 2); z.addStatic(p.x - 3, p.y - 6, 6, 4); }
    if (p.name === 'cargo') { z.add.image(p.x, p.y, cargo).setOrigin(0.5, 1).setDepth(p.y); z.addStatic(p.x - 12, p.y - 8, 24, 8); }
  }
  // the Harbor Park sign: an arrow east, along the path off the quay
  const label = 'HARBOR PARK', tw = textWidth(label), bw = tw + 16, bh = 12, H2 = bh + 12;
  const sk = tex('docks_parksign', bw, H2, (r, ctx) => {
    r('#3b3d4c', Math.floor(bw / 2) - 1, bh, 3, H2 - bh); r('#0b0c14', 0, 0, bw, bh); r('#2b4a3c', 1, 1, bw - 2, bh - 2); r('#4fb0c6', 1, bh - 3, bw - 2, 2);
    drawText(ctx, label, 4, 3, '#f4f1e8');
    ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.moveTo(bw - 3, 5); ctx.lineTo(bw - 8, 2); ctx.lineTo(bw - 8, 8); ctx.closePath(); ctx.fill();
  });
  const ps = z.props.find(p => p.name === 'parksign');
  z.parkSign = { x: ps.x, y: ps.y, door: { x: ps.x, y: ps.y + 1 }, top: ps.y - H2 };
  z.add.image(ps.x, ps.y, sk).setOrigin(0.5, 1).setDepth(ps.y);
  z.addStatic(ps.x - 2, ps.y - 4, 4, 4);
}

// The Harbor Park line across the grass above the quay: rails from the north edge (the city) round one corner to
// the east edge (Harbor Park), drawn like the city's, and a tram that runs through now and then.
function drawLine(z) {
  const key = 'docks_line';
  const cut = docksCut(ZW, ZH);
  if (!z.textures.exists(key)) z.textures.addCanvas(key, drawStreetArt({ W: ZW, H: ZH, squares: [], tramStops: [], tram: { rails: docksRails(ZW), cut } }));
  z.add.image(0, 0, key).setOrigin(0, 0).setDepth(-9.5);
  for (const [x, y] of cut) z.addStatic(x * T, y * T, T, T); // the fenced cuttings at the edges: tram only
  // the tram runs from the far edge of the skirt to the far edge of the skirt (Zone.js buildSkirt draws the rails on
  // out there), so on any window it rolls in along rails out of the scenery, never out of the dark past the map
  const pts = docksLinePath(ZW, T).map(p => p.slice());
  pts[0][1] = -SKIRT.rows * T; pts[pts.length - 1][0] = (ZW + SKIRT.cols) * T;
  z.passingTram = new PassingTram(z, pts, { nightDepth: NIGHT_DEPTH });
}

// A rowboat bobbing in the west of the harbour, and a few glints on the water.
function drawWater(z) {
  const key = 'docks_rowboat';
  if (!z.textures.exists(key)) {
    const [c, ctx] = makeCanvas(30, 12); const r = rectOn(ctx);
    for (let y = 2; y < 12; y++) { const k = (y - 2) / 10, x0 = Math.round(1 + k * 4), x1 = Math.round(29 - k * 6); r('#0b0c14', x0 - 1, y, x1 - x0 + 2, 1); r(y < 4 ? '#e9dcb8' : '#c86b3c', x0, y, x1 - x0, 1); }
    r('#6e4a30', 9, 3, 2, 2); r('#6e4a30', 18, 3, 2, 2); r('#0b0c14', 4, 0, 1, 3); r('#0b0c14', 24, 0, 1, 3);
    z.textures.addCanvas(key, c);
  }
  const boat = z.add.image(3 * T + 8, 23 * T, key).setOrigin(0.5, 1).setDepth(23 * T);
  const glints = z.add.graphics().setDepth(-7);
  // glints on the harbour, and on the water past the map's edges (the skirt) so the open water moves too
  const spots = [[4, 19], [13, 20], [16, 23], [3, 26], [11, 25], [27, 26], [37, 21], [24, 19], [33, 26],
    [-3, 21], [-8, 25], [-14, 19], [-6, 30], [44, 20], [49, 24], [55, 27], [46, 31], [8, 30], [19, 33], [30, 29], [38, 34], [-11, 33], [60, 22]];
  const draw = (t) => { glints.clear(); glints.fillStyle(0xd8f0ff, 0.55); spots.forEach(([x, y], i) => { const s = Math.sin(t / 700 + i * 1.7); if (s > 0.2) glints.fillRect(x * T + 3 + Math.round(s * 3), y * T + 6, 5, 1); }); };
  draw(0);
  z.water = { boat, glints, draw, t: 0 };
  if (!world.reducedMotion) z.tweens.add({ targets: boat, y: '+=2', angle: { from: -2, to: 2 }, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
}

// Walk on the quay and piers, using the same colliders as the player. The
// west edge of each pier faces open water and leaves a lane beside the angler.
function addAnglers(z) {
  const grid = new Grid(ZW, ZH), mask = new Uint8Array(ZW * ZH);
  for (let y = QUAY.y0; y < ZH; y++) for (let x = QUAY.x0; x <= QUAY.x1; x++) {
    const px = x * T + 8, py = y * T + 12;
    if (docksTile(x, y) === 'water' || isDocksRail(x, y, ZW)) continue;
    if (z.colliders.some(c => Math.abs(c.x - px) < c.width / 2 + 5 && Math.abs(c.y - py + 4) < c.height / 2 + 3)) continue;
    mask[grid.idx(x, y)] = 1;
  }
  const map = { place: 'docks', props: [], lots: [{ stand: z.office.door }, z.hand, { stand: z.ship.door }],
    starts: [grid.idx(8, 18), grid.idx(20, 17), grid.idx(23, 15)] };
  const peds = z.peds = new Pedestrians(z, map, grid, mask, map.starts.length);
  peds.spots = PIERS.map(({ x0: tx, y1: ty }) => ({ kind: 'fish',
    places: [{ tx, ty, x: tx * T + 8, y: ty * T + 12, dir: 'left' }] }));
  z.events.once('shutdown', () => { z.peds = null; });
}

export const DOCKS_LAYOUT = {
  exit: 'north',
  signLabel: 'TO THE CITY',
  // in from the city at the top of the path; in from Harbor Park on the east path, on the row you left the park by
  // and out of the Harbour Master's office at its door
  spawn: (z, from) => from === 'park'
    ? { x: (ZW - 2) * T + 4, y: Math.max(HARBOR_PARK.y0 * T + 6, Math.min((HARBOR_PARK.y1 + 1) * T - 2, z.fromY != null ? gateToDocksY(z.fromY) : (HARBOR_PARK.y0 + 1) * T + 10)), facing: 'left' }
    : from === 'inside' ? { x: OFFICE.cx, y: OFFICE.bottom + 14, facing: 'down' }
    : { x: 20 * T + 8, y: 2 * T + 12, facing: 'down' },
  // the second way out: off the east edge along the path, into Harbor Park on the same row
  sideExit(z) {
    const p = z.player, v = p.body.velocity, row = Math.floor((p.y - 3) / T);
    if (p.x > ZW * T - 6 && v.x > 5 && row >= HARBOR_PARK.y0 - 1 && row <= HARBOR_PARK.y1 + 1) return { to: 'park', y: docksToGateY(p.y) };
    return null;
  },
  setup: () => loadDocks(),
  // the city's zoom, like every side map (the skirt fills a big window); on the quay the camera leans south
  lean: (z, py, vh) => docksLean(py, vh),
  tile: docksTile,
  rails: (zw) => docksRails(zw),   // the Harbor Park line runs on through the skirt (Zone.js buildSkirt)
  props: docksProps,
  landmark(z) { drawWater(z); drawLine(z); drawOffice(z); drawShip(z); drawCrane(z); },
  guide(z) {
    drawSmallProps(z);
    let spec; try { spec = A.people.lookFor('docks-marlo', 'Dock hand', { seed: 47 }); } catch (e) { spec = null; }
    const key = ensurePerson(z, 'ppl_docks_marlo', spec || A.people.lookFor('marlo', ''));
    z.hand = { s: z.add.sprite(HAND.x, HAND.y, key, 0).setOrigin(0.5, 1).setScale(.5).setDepth(HAND.y), key, line: 0, door: { x: HAND.x, y: HAND.y - 12 }, stand: { x: HAND.x, y: HAND.y + 12 } };
    z.hand.s.play(`${key}_idle_right`);
    z.addStatic(HAND.x - 5, HAND.y - 5, 10, 5);
    addAnglers(z);
  },
  refresh(z) { drawPennants(z); },
  sail(z) { sailShip(z); },
  update(z, dt) {
    z.peds.update(dt, z.player);
    z.passingTram?.update(dt, z.player);
    if (z.water && !world.reducedMotion) {
      z.water.t += dt * 1000;
      if ((z.water.tick = (z.water.tick || 0) + dt) > 0.15) { z.water.tick = 0; z.water.draw(z.water.t); }
    }
  },
  hint: touch => touch ? 'Decomposition Docks. Tap the Harbour Master\'s door to go in. Walk off the top for the city, or east along the quay for Harbor Park.' : 'Decomposition Docks. Walk to the Harbour Master\'s door and press E to go in. Walk off the top edge for the city, or east along the quay for Harbor Park.',
  spots: z => [
    { kind: 'office', door: z.office.door, top: z.office.top + 26 },
    { kind: 'ship', door: z.ship.door, top: z.ship.door.y - 30 },
    { kind: 'hand', door: z.hand.door },
    { kind: 'parksign', door: z.parkSign.door, top: z.parkSign.top },
  ],
  info(z, spot) {
    if (spot.kind === 'resident') return z.peds.info(spot);
    const tap = world.touch;
    if (spot.kind === 'office') return { title: 'Harbour Master', status: docksLine(), cls: 'ok', key: tap ? 'TAP TO GO IN' : 'E TO GO IN' };
    if (spot.kind === 'ship') return { title: 'MV First Slice', status: 'Load the Ship: pick a job and fill the hold.', cls: 'ok', key: tap ? 'TAP TO LOAD' : 'E TO LOAD' };
    if (spot.kind === 'hand') return { title: HAND_NAME, status: 'Has loaded more ships than anyone.', cls: 'done', key: tap ? 'TAP TO TALK' : 'E TO TALK' };
    return { title: 'Harbor Park', status: 'Ten more companies in five districts. Walk east along the path, or ride the tram from any city stop.', cls: 'done', key: tap ? 'TAP TO READ' : 'E TO READ' };
  },
  interact(z, spot) {
    if (spot.kind === 'resident') return z.peds.talk(spot);
    if (spot.kind === 'office') { z.goRoom('inside', 'outside'); return; }
    if (spot.kind === 'ship') { sfx('click'); z.player.body.setVelocity(0, 0); z.target = null; bus.emit('hud:docks', { view: 'jobs' }); return; }
    if (spot.kind === 'hand') { z.talk(z.hand, HAND_LINES, 'docks-hand', HAND_NAME); return; }
    sfx('blip');
    world.hud?.toast('Harbor Park: ten more companies in five districts round a green, east along this path. A tram runs from its green back to the city.', 4600);
  },
};
