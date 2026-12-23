// Decomposition Docks' layout for the zone scene: a harbour south of the city. A stone quay with the Harbour Master's
// office (where both games are played), a crane over the berth, a cargo ship moored at the long pier (its pennants
// fill in as you clear jobs, and it sails off when you finish one), crates, bollards, a rowboat, and Marlo the dock
// hand. The way back to the city is the path north. A path runs off the east edge onto Harbor Park's boardwalk
// (parkmap.js WEST_GATE): walk off it to go there, and come back the same way. The Harbor Park tram line crosses the
// grass above the quay, from the north edge to the east edge (world/docksline.js), and a tram runs through now and then.
import Phaser from 'phaser';
import { bus } from '../bus.js';
import { A, ensurePerson, frame, originOf } from '../world/assets.js';
import { addArt, artCanvas } from '../world/density.js';
import { currentSeason } from '../world/seasons.js';
import { floatBoat, Gulls } from '../world/harbour.js';
import { world } from '../world/state.js';
import { Pedestrians } from '../world/life.js';
import { Grid } from '../world/pathfind.js';
import { sfx } from '../audio/audio.js';
import { makeCanvas, hash2 } from '../world/util.js';
import { standInZone } from '../world/bld3d.js';
import { drawText, textWidth } from '../world/pixelfont.js';
import { PUZZLES, loadDocks, starsFor, docksLine, clearedCount } from '../core/docks.js';
import { gateToDocksY, docksToGateY } from '../world/parkmap.js';
import { DOCKS_LINE, docksRails, isDocksRail, docksLinePath, docksCut } from '../world/docksline.js';
import { PassingTram } from '../world/tram.js';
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

// What a working quay has on its floor (world/ground/marks.js): the crane's rails, bays for the cargo, a compass rose where
// the path arrives, a yellow line to stay behind and years of oil.
const QUAY_MARKS = [
  { type: 'rail', x0: 23, x1: 37, y: 16.72 }, { type: 'rail', x0: 23, x1: 37, y: 12.1 },
  { type: 'hatch', x: 29.4, y: 12.6, w: 3.2, h: 3.7 },
  { type: 'line', x0: 3, y0: 16.86, x1: 37, y1: 16.86, color: 'yellow', dash: 22 },
  { type: 'bay', x: 12.1, y: 12.3, w: 2.9, h: 2.1, text: 'A1' }, { type: 'bay', x: 25.1, y: 12.4, w: 2.9, h: 2.1, text: 'B1' }, { type: 'bay', x: 33.6, y: 14.2, w: 2.9, h: 2.1, text: 'B2' },
  { type: 'bay', x: 3.1, y: 14.4, w: 3.6, h: 1.8, text: 'KEEP CLEAR', size: 2, color: 'yellow' },
  { type: 'star', x: 20.5, y: 14.2, r: 2.1 },
  { type: 'tracks', x0: 3, x1: 19, y: 15.1 }, { type: 'tracks', x0: 22, x1: 37, y: 13.2 },
  { type: 'stain', x: 28.2, y: 15.6, r: 0.5 }, { type: 'stain', x: 16.4, y: 13.4, r: 0.6 }, { type: 'stain', x: 34.6, y: 12.9, r: 0.45 }, { type: 'stain', x: 10.2, y: 15.8, r: 0.4 },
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

// The Harbour Master's office, one of the 3D buildings (tools/art/vol/m_side.py), its door where the path comes up.
function drawOffice(z) { z.office = standInZone(z, 'harbour', { doorX: OFFICE.cx, bottom: OFFICE.bottom, id: 'harbour-office' }); z.winGlow = null; }

// The cargo ship, moored along the east side of the long pier, bow to the east. The ship, crane, cargo and bollards are
// drawn in tools/art/docks.py; what shines on them after dark is a picture of its own on top.
const art = (name) => frame('props', currentSeason() === 'winter' ? name + '@winter' : name) || frame('props', name);
function shine(z, name, x, y) {
  const f = frame('props', name); if (!f) return null;
  const im = z.add.image(x, y, f.key, f.frame).setOrigin(0, 0).setDepth(NIGHT_DEPTH + 1).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0); (z.litParts = z.litParts || []).push(im); return im;
}
function shipName(z) { // lettered on the bow, a shadow under each stroke
  const key = 'docks_shipname', name = 'MV FIRST SLICE', nw = textWidth(name);
  if (!z.textures.exists(key)) { const [c, ctx] = artCanvas(nw + 2, 8); ctx.scale(2, 2); drawText(ctx, name, 0.5, 1, '#101a38'); drawText(ctx, name, 0, 0, '#f5f4ee'); addArt(z.textures, key, c); }
  return z.add.image(0, 0, key).setOrigin(0, 0);
}
// Pennants along the line, one per job: lit (in its level's colour) once you've cleared it.
const PENNANT_COLS = [0xf2c14e, 0x6cc48a, 0x7fa8e8, 0xe06e5a];
export function pennantSpots() {
  return PUZZLES.map((p, i) => { const t = (i + 0.7) / (PUZZLES.length + 0.2); return { id: p.id, level: p.level, x: Math.round(153 - t * 108), y: Math.round(9 + 12 * Math.sin(t * Math.PI) + t * 9) }; });
}
function drawPennants(z) {
  loadDocks();
  const g = z.pennants || (z.pennants = z.add.graphics());
  g.clear();
  g.lineStyle(0.5, 0x3b435a, 1).beginPath(); for (let k = 0; k <= 24; k++) { const t = k / 24, x = 154 - t * 116, y = 8 + 12 * Math.sin(t * Math.PI) + t * 9; if (k) g.lineTo(x, y); else g.moveTo(x, y); } g.strokePath(); // the line they hang on, mast top to funnel
  for (const s of pennantSpots()) {
    const lit = starsFor(s.id) >= 2, col = lit ? PENNANT_COLS[(s.level - 1) % PENNANT_COLS.length] : 0x5a5c6b;
    g.fillStyle(0x151722, 1).fillTriangle(s.x - 0.5, s.y, s.x + 5.5, s.y, s.x + 2.5, s.y + 8);
    g.fillStyle(col, 1).fillTriangle(s.x + 0.25, s.y + 0.5, s.x + 4.75, s.y + 0.5, s.x + 2.5, s.y + 7);
    g.fillStyle(0xffffff, lit ? 0.35 : 0.12).fillTriangle(s.x + 0.25, s.y + 0.5, s.x + 2.5, s.y + 0.5, s.x + 2.2, s.y + 6);
  }
  z.litPennants = clearedCount();
}
function drawShip(z) {
  const f = art('dock_ship'), { left, bottom, w, h } = SHIP, top = bottom - h;
  const img = z.add.image(left, top, f.key, f.frame).setOrigin(0, 0).setDepth(bottom), lit = shine(z, 'dock_ship_lit', left, top);
  const name = shipName(z).setPosition(left + 112, top + 91).setDepth(bottom + 0.4);
  drawPennants(z);
  z.pennants.setPosition(left, top).setDepth(bottom + 0.5);
  // the water along her side: foam that comes and goes, and her shadow on it
  const foam = z.add.graphics().setDepth(bottom + 0.3);
  z.shipFoam = { g: foam, t: 0 };
  // the gangway from the pier up to the deck
  const gang = z.add.graphics().setDepth(PIERS[0].y0 * T + 4 * T), gx = PIERS[0].x1 * T + 12, gy = 21 * T + 2;
  gang.fillStyle(0x151722, 1).fillRect(gx, gy, 16, 7); gang.fillStyle(0x935a3c, 1).fillRect(gx + 0.5, gy + 1, 15, 5); gang.fillStyle(0xc0834f, 1).fillRect(gx + 0.5, gy + 1, 15, 1.5);
  gang.fillStyle(0x653c30, 1); for (let x = 1.5; x < 15; x += 2) gang.fillRect(gx + x, gy + 1, 0.5, 5);
  gang.fillStyle(0xdfe2ec, 1).fillRect(gx, gy - 4, 16, 0.5).fillRect(gx, gy - 4, 0.5, 5).fillRect(gx + 8, gy - 4, 0.5, 5).fillRect(gx + 15.5, gy - 4, 0.5, 5);
  z.ship = { img, lit, name, left, top, w, h, home: left, parts: [img, name, z.pennants, lit].filter(Boolean), door: { x: PIERS[0].x1 * T + 6, y: 21 * T + 4 }, sailing: false };
  z.occ?.add({ id: 'ship', rect: { x: left, y: top, w, h }, front: bottom, parts: () => [img, name, z.pennants] });
  if (!world.reducedMotion) z.tweens.add({ targets: z.ship.parts, y: '+=1', duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
}
function shipFoam(z, dt) {
  const F = z.shipFoam, s = z.ship; if (!F || !s) return;
  F.t += world.reducedMotion ? 0 : dt; const step = Math.floor(F.t * 6); if (F.step === step && !s.sailing) return; F.step = step;
  const g = F.g.clear(), x0 = s.img.x + 8, y = s.top + s.h - 3, a = s.img.alpha;
  for (let i = 0; i < 168; i += 2) { const k = Math.sin(i * 0.21 + step * 0.35) + Math.sin(i * 0.083 - step * 0.22); if (k > 0.1) g.fillStyle(k > 1 ? 0xffffff : 0xc5ebee, a * (k > 1 ? 0.95 : 0.7)).fillRect(x0 + i, y + Math.round(k), 2, 1); }
  if (s.sailing) for (let i = 0; i < 26; i++) g.fillStyle(0xffffff, a * (1 - i / 26) * 0.8).fillRect(x0 - i * 3, y - 2 + Math.round(Math.sin(i + step) * 2), 3, 1.5);
}
// Off she goes: the ship sails east out of the harbour, then a fresh one comes in to the berth.
export function sailShip(z) {
  const s = z.ship; if (!s || s.sailing) return;
  s.sailing = true;
  const parts = s.parts;
  if (world.reducedMotion) { s.sailing = false; return; }
  sfx('whoosh');
  z.tweens.add({ targets: parts, x: `+=${ZW * T - s.left + 40}`, duration: 2600, ease: 'Sine.easeIn',
    onComplete: () => {
      parts.forEach(o => { o.x -= ZW * T - s.left + 40; if (o !== s.lit) o.setAlpha(0); });
      z.tweens.add({ targets: parts.filter(o => o !== s.lit), alpha: 1, duration: 700, delay: 500, onComplete: () => { s.sailing = false; } });
    } });
}

function drawCrane(z) {
  const { w, h } = CRANE, f = art('dock_crane'), left = Math.round(CRANE.x - w / 2), top = CRANE.bottom - h;
  const img = z.add.image(left, top, f.key, f.frame).setOrigin(0, 0).setDepth(CRANE.bottom); shine(z, 'dock_crane_lit', left, top);
  // the falls and the block with a crate on it, swinging gently over the berth
  const hf = frame('props', 'dock_hook'), hook = z.add.image(left + 47.5, top + 35, hf.key, hf.frame).setOrigin(0.5, 0).setDepth(CRANE.bottom + 0.2);
  if (!world.reducedMotion) z.tweens.add({ targets: hook, angle: { from: -3, to: 3 }, duration: 2100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  z.crane = { img, hook, left, top, w, h };
  // only the two feet block; walk between the legs
  z.addStatic(left, CRANE.bottom - 6, 14, 6); z.addStatic(left + w - 16, CRANE.bottom - 6, 14, 6);
  z.occ?.add({ id: 'crane', rect: { x: left, y: top, w, h }, front: CRANE.bottom, parts: () => [img, hook] });
}

function drawSmallProps(z) {
  const tex = (key, w, h, draw) => { if (!z.textures.exists(key)) { const [c, ctx] = makeCanvas(w, h); draw(rectOn(ctx), ctx); z.textures.addCanvas(key, c); } return key; };
  const put = (name, x, y, depth) => { const f = art(name), [ox, oy] = originOf(f.meta); return z.add.image(x, y, f.key, f.frame).setOrigin(ox, oy).setDepth(depth); };
  let stack = 0;
  for (const p of z.props) {
    if (p.name === 'bollard') { put('dock_bollard', p.x, p.y - 2, p.y - 2); z.addStatic(p.x - 3, p.y - 6, 6, 4); }
    if (p.name === 'cargo') { put('dock_cargo_' + (stack++ % 3), p.x, p.y, p.y); z.addStatic(p.x - 12, p.y - 8, 24, 8); }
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
  const cut = docksCut(ZW, ZH);                                 // the rails themselves are part of the ground (groundSpec)
  for (const [x, y] of cut) z.addStatic(x * T, y * T, T, T); // the fenced cuttings at the edges: tram only
  // the tram runs from the far edge of the skirt to the far edge of the skirt (Zone.js buildSkirt draws the rails on
  // out there), so on any window it rolls in along rails out of the scenery, never out of the dark past the map
  const pts = docksLinePath(ZW, T).map(p => p.slice());
  pts[0][1] = -SKIRT.rows * T; pts[pts.length - 1][0] = (ZW + SKIRT.cols) * T;
  z.passingTram = new PassingTram(z, pts, { nightDepth: NIGHT_DEPTH });
}

// A rowboat bobbing in the west of the harbour, a buoy in the channel and gulls (the water itself: world/water.js).
function drawWater(z) {
  const boat = floatBoat(z, 'boat_row', 3 * T + 8, 23 * T, { i: 1 }), buoy = floatBoat(z, 'buoy', 14 * T, 25 * T, { rock: 5, i: 2 });
  z.water = { floats: [boat, buoy].filter(Boolean), gulls: new Gulls(z, { depth: NIGHT_DEPTH - 1 }), t: 0 };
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
  groundSpec: () => ({ cut: docksCut(ZW, ZH), marks: QUAY_MARKS,
    paving2: (x, y) => (x > QUAY.x0 && x < QUAY.x1 && y > QUAY.y0 && y < QUAY.y1 ? (y <= QUAY.y0 + 2 ? 'quaysetts' : 'concrete') : null) }),
  // the ship's bridge and mast lamps, and the crane's cab, on the water and the quay
  lights: () => [{ x: SHIP.left + 28, y: SHIP.bottom - 30, rx: 54, ry: 60, a: 0.55, color: [255, 214, 130] }, { x: SHIP.left + 156, y: SHIP.bottom - 36, rx: 60, ry: 34, a: 0.6, color: [255, 236, 190] }, { x: SHIP.left + 60, y: SHIP.bottom + 14, rx: 70, ry: 26, a: 0.45, color: [255, 214, 130] }, { x: CRANE.x, y: CRANE.bottom - 4, rx: 44, ry: 26, a: 0.55, color: [255, 230, 170] }],
  rails: (zw) => docksRails(zw),   // the Harbor Park line runs on through the skirt (Zone.js buildSkirt)
  props: docksProps,
  landmark(z) { drawWater(z); drawLine(z); drawOffice(z); drawShip(z); drawCrane(z); },
  guide(z) {
    drawSmallProps(z);
    let spec; try { spec = A.people.lookFor('docks-marlo', 'Dock hand', { seed: 47 }); } catch (e) { spec = null; }
    const key = ensurePerson(z, 'ppl_docks_marlo', spec || A.people.lookFor('marlo', ''));
    z.hand = { s: z.add.sprite(HAND.x, HAND.y, key, 0).setOrigin(0.5, 1).setDepth(HAND.y), key, line: 0, door: { x: HAND.x, y: HAND.y - 12 }, stand: { x: HAND.x, y: HAND.y + 12 } };
    z.hand.s.play(`${key}_idle_right`);
    z.addStatic(HAND.x - 5, HAND.y - 5, 10, 5);
    addAnglers(z);
  },
  refresh(z) { drawPennants(z); },
  sail(z) { sailShip(z); },
  update(z, dt) {
    z.peds.update(dt, z.player);
    z.passingTram?.update(dt, z.player); shipFoam(z, dt);
    if (z.water && !world.reducedMotion) {
      z.water.t += dt; for (const b of z.water.floats) b.update(z.water.t); z.water.gulls.update(dt);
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
