// A side zone off the edge of the city. One scene serves every zone; a layout per zone says its ground, props,
// landmark, guide and way out. The Spire (north): a question tower, its keeper, a small park and a path back south.
// The Integration Yard (east, layout in zone-yard.js): a rail yard, the Switch House and Dex; the way out is west.
// Decomposition Docks (south, layout in zone-docks.js): a harbour, the Harbour Master's office, a ship and Marlo; the way out is north.
// Blueprint Works (west, layout in zone-works.js): the Drafting Hall, the Test Rig and Wren; the way out is east.
// Walking off the way-out edge returns you to the city road you left by.
// The Docks, the Works and the Yard each have a business you can walk into (zone-rooms.js): the same scene with
// data { id, room: 'inside' }, a baked room in place of the zone's map.
import Phaser from 'phaser';
import { converse } from '../world/conversation.js';
import { bus } from '../bus.js';
import { addArt, artCanvas, crispCamera, drawFrame } from '../world/density.js';
import { A, tileGid, tileGidsFor, frame, originOf, ensurePerson, ensurePlayer, fitFeet } from '../world/assets.js';
import { attachFlair } from '../world/flair.js';
import { SKIRT, skirtTrees, skirtNear, skirtZoom } from '../world/skirt.js';
import { treeFrameName } from '../world/trees.js';
import { greenery } from '../world/greenery.js';
import { startWind, blow, bendOf } from '../world/wind.js';
import { world, chooseZoom } from '../world/state.js';
import { held } from '../world/held.js';
import { sfx } from '../audio/audio.js';
import { makeCanvas, hash2 } from '../world/util.js';
import { drawText, textWidth } from '../world/pixelfont.js';
import { TOWER, TOP, loadTower, towerLine } from '../core/tower.js';
import * as FX from '../world/fx.js';
import { zoneGround } from '../world/ground/layer.js';
import { movingWater } from '../world/water.js';
import { nightLight } from '../world/light.js';
import { Occluders, groundBase } from '../world/occlude.js';
import { YARD_LAYOUT } from './zone-yard.js';
import { DOCKS_LAYOUT } from './zone-docks.js';
import { WALKS } from '../world/edges.js';
import { WORKS_LAYOUT } from './zone-works.js';
import { SPIRE_FLOOR_LAYOUT } from './zone-spire.js';
import { zoneMiniBase, zoneMiniExits, zoneMiniTitle, ZS } from '../world/zonemini.js';
import { currentSeason } from '../world/seasons.js';
import { ROOM_LAYOUTS, ROOM_GUIDE_KEYS } from './zone-rooms.js';
import { legTo } from '../world/follow.js';

export const ZW = 40, ZH = 28, T = 16;
const WALK = 74, RUN = 128;
const NIGHT_DEPTH = 9000;
const PATH_X0 = 19, PATH_X1 = 21;        // the path from the south edge up to the plaza
const PLAZA = { x0: 13, x1: 27, y0: 12, y1: 16 };
const POND = { x0: 4, x1: 8, y0: 14, y1: 18 };
const TOWER_BASE = { x: 20 * T + 8, y: 12 * T }; // centre x, bottom y
const isTyping = (t) => t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable || t.tagName === 'SELECT');
const KEEPER_LINES = [
  'I keep the Spire. Sixty floors now. Each floor has a master with questions; get enough right and the stairs open.',
  'Floors 1 to 12 are the old tower: four questions, three to pass. Basics, evals and stats, safety and judgment.',
  'Above that come the wings: scoping from 13, system design from 25, the cloud wing from 37 and the summit from 49.',
  'It gets harder as you climb: more questions a floor, a higher bar, and from 37 up every floor mixes kinds.',
  'Every fourth floor is a landing with a boss who asks about everything below.',
  'There is a lift just inside. It goes to any floor you have reached, so you never climb twice.',
  'Missed a floor? Talk to its master again. The questions change each time.',
];

// Ground for one tile of the zone.
export function zoneTile(x, y) {
  if (x >= PATH_X0 && x <= PATH_X1 && y > PLAZA.y1) return 'path';
  if (x >= PLAZA.x0 && x <= PLAZA.x1 && y >= PLAZA.y0 && y <= PLAZA.y1) return (x === PLAZA.x0 || x === PLAZA.x1 || y === PLAZA.y1) ? 'plaza_trim' : 'plaza';
  if (x >= POND.x0 && x <= POND.x1 && y >= POND.y0 && y <= POND.y1 && !((x === POND.x0 || x === POND.x1) && (y === POND.y0 || y === POND.y1))) return 'water';
  if (x < 2 || x > ZW - 3 || y < 2) return 'grass_dark';
  return hash2(x, y) % 9 === 0 ? 'grass_flowers' : 'grass';
}

// Props, one per tile, never two on the same tile or touching (the test checks this too).
export function zoneProps() {
  const out = [];
  const add = (name, tx, ty) => out.push({ name, tx, ty, x: tx * T + 8, y: ty * T + 15 });
  // a tree line round the edge, leaving the path open at the bottom
  for (let x = 1; x < ZW - 1; x += 2) { add(x % 4 === 1 ? 'tree_pine' : 'tree_round', x, 1); }
  for (let y = 4; y < ZH - 1; y += 3) { add('tree_round', 1, y); add('tree_pine', ZW - 2, y); }
  for (let x = 4; x < ZW - 3; x += 3) if (x < PATH_X0 - 3 || x > PATH_X1 + 5) add(x % 2 ? 'tree_round' : 'tree_pine', x, ZH - 1);
  // a few trees in the park
  [[6, 7], [10, 4], [30, 5], [34, 9], [29, 21], [11, 23], [33, 24], [6, 22], [25, 3], [15, 6]].forEach(([x, y]) => add(x % 2 ? 'tree_round' : 'tree_pine', x, y));
  // lamps along the path, on the grass either side
  [[PATH_X0 - 1, 19], [PATH_X1 + 1, 19], [PATH_X0 - 1, 24], [PATH_X1 + 1, 24]].forEach(([x, y]) => add('lamp', x, y));
  // plaza: benches at the corners looking up at the Spire's door, flower beds either side of the door
  add('bench_n', 15, 15); add('bench_n', 25, 15); add('flower_bed', 16, 12); add('flower_bed', 24, 12); add('bin', 27, 17);
  add('bush', 9, 13); add('bush', 10, 19);
  add('signpost', PATH_X1 + 3, ZH - 2); // drawn by the scene, not from the props atlas
  return out;
}

// Guides whose speech bubble hides the prompt while they talk.
const GUIDE_KEYS = { keeper: 'spire-keeper', dex: 'yard-dex', hand: 'docks-hand', master: 'spire-master', resident: 'spire-resident', note: 'spire-note', piece: 'spire-note', wren: 'works-wren', ...ROOM_GUIDE_KEYS };

export class ZoneScene extends Phaser.Scene {
  constructor() { super('Zone'); }

  // data: { id, floor, room, from }. floor > 0 inside the Spire is a room per floor (zone-spire.js); room 'inside' is
  // the zone's business (zone-rooms.js); from says where you came from.
  init(data) {
    this.zoneId = (data && data.id) || 'spire';
    this.floor = this.zoneId === 'spire' ? Math.max(0, Math.min(TOP, (data && data.floor) | 0)) : 0;
    this.room = !this.floor && data && data.room && ROOM_LAYOUTS[this.zoneId] ? data.room : null;
    this.from = (data && data.from) || null;
    this.fromY = data && Number.isFinite(data.y) ? data.y : null; // where along the edge you came in (Docks from Harbor Park)
    this.L = this.floor ? SPIRE_FLOOR_LAYOUT : this.room ? ROOM_LAYOUTS[this.zoneId] : (LAYOUTS[this.zoneId] || LAYOUTS.spire);
    this.W = (this.L.size && this.L.size.w) || ZW; this.H = (this.L.size && this.L.size.h) || ZH;
    this.tower = null; this.gate = null; this.master = null; this.resident = null; this.notes = null; this.piece = null; this.cheer = false;
  }

  create() {
    world.hud?.setArrow?.(null); // the city's way-finding arrow points at a city business; it has no meaning in here
    this.L.setup?.(this);
    this.colliders = []; this.lamps = []; this.groundArt = null; this.sea = null;
    this.occ = new Occluders(this, { ghostDepth: NIGHT_DEPTH - 2 });
    if (this.L.ground) { this.layer = null; this.L.ground(this); this.physics.world.setBounds(0, 0, this.W * T, this.H * T); }
    else { this.buildGround(); this.buildSkirt(); }
    this.L.landmark(this);
    this.buildProps();
    if (this.props.some(p => p.name === 'signpost')) this.buildSigns();
    this.L.guide(this);
    this.buildPlayer();
    this.flair = attachFlair(this, { mode: 'zone' });
    this.buildCamera();
    this.buildInput();
    const shade = this.skirt || { x: 0, y: 0, w: this.W * T, h: this.H * T };   // the skirt is shaded at night too
    this.night = nightLight(this, NIGHT_DEPTH, shade);
    const lights = this.lamps.flatMap(l => l.sconce ? [{ x: l.glow.x, y: l.glow.y + 14, rx: 44, ry: 40, a: 0.6 }] : [{ x: l.obj.x, y: l.obj.y - 1, rx: 62, ry: 40, a: 0.86 }, { x: l.obj.x, y: l.obj.y - 30, rx: 30, ry: 26, a: 0.34 }]);
    this.night.paint([...lights, ...(this.L.lights?.(this) || [])], this.L.spills?.(this) || []);
    this.sea = this.groundArt ? movingWater(this, this.groundArt, { season: currentSeason(), night: this.night, flow: this.L.flow }) : null;
    this.updateDarkness();
    this.arriveT = 0.7; this.leaving = false; this.active = null;
    const off = [];
    off.push(bus.on('hud:interact', () => { if (this.sys.isActive()) this.interact(); }));
    off.push(bus.on('tower:progress', () => { if (!this.sys.isActive()) return; loadTower(); if (this.tower) this.drawWindows(); if (this.floor) this.L.refresh?.(this); }));
    off.push(bus.on('yard:progress', () => { if (this.sys.isActive()) this.L.refresh?.(this); }));
    off.push(bus.on('docks:progress', () => { if (this.sys.isActive()) this.L.refresh?.(this); }));
    off.push(bus.on('docks:sail', () => { if (this.sys.isActive()) this.L.sail?.(this); }));
    off.push(bus.on('fx', (p) => { if (!this.sys.isActive()) return; const cam = this.cameras.main; if (p?.type === 'confetti') FX.confetti(this, cam.worldView.centerX, cam.worldView.y + 20); if (p?.type === 'shake') FX.shake(this, 160, 0.004); }));
    this.events.once('shutdown', () => { off.forEach(f => f && f()); world.zone = null; world.hud?.initZoneMap?.(null); world.hud?.hidePrompt(); new Set(Object.values(GUIDE_KEYS)).forEach(k => world.hud?.hush(k)); });
    world.zone = this;
    this.buildZoneMap();
    if (this.from !== 'inside' && !(this.floor && (this.from === 'below' || this.from === 'above'))) world.hud?.hint(this.L.hint(world.touch, this), 5000);
  }

  // ------------------------------------------------------------------ the small map in the corner
  // Outside only (not inside a business or up the Spire's floors): the zone's ground, its ways out and you.
  buildZoneMap() {
    const hud = world.hud; if (!hud?.initZoneMap) return;
    this.zmapOn = false;
    if (this.room || this.floor || !this.ground) { hud.initZoneMap(null); return; }
    try {
      hud.initZoneMap(zoneMiniBase(this.zoneId, this.ground, this.props, currentSeason()), { scale: ZS, exits: zoneMiniExits(this.zoneId), title: zoneMiniTitle(this.zoneId) });
      this.zmapOn = true;
    } catch (e) { console.warn('[zone] small map', e); hud.initZoneMap(null); }
  }
  drawZoneMap(time) {
    let spots = []; try { spots = this.L.spots(this) || []; } catch (e) { /* not ready */ }
    const people = new Set(['dex', 'keeper', 'hand', 'wren', 'master', 'resident']);
    const markers = spots.filter(s => s.door).map(s => ({ x: s.door.x, y: s.door.y, color: people.has(s.kind) ? '#9fd0ea' : '#f2c14e' }));
    world.hud?.drawZoneMap(this.player, markers, time);
  }

  // ------------------------------------------------------------------ build
  buildGround() {
    const map = this.make.tilemap({ tileWidth: T, tileHeight: T, width: ZW, height: ZH });
    const sets = A.tilesets.map(ts => map.addTilesetImage(ts.key, ts.key, T, T, 0, 0, ts.firstgid));
    const layer = map.createBlankLayer('ground', sets, 0, 0);
    this.ground = [];
    for (let y = 0; y < ZH; y++) { this.ground.push([]); for (let x = 0; x < ZW; x++) { const n = this.L.tile(x, y); this.ground[y].push(n); layer.putTileAt(tileGid(n, x, y), x, y); } }
    layer.setCollision(tileGidsFor('water'));
    for (let y = 0; y < ZH; y++) for (let x = 0; x < ZW; x++) if (this.ground[y][x] === 'water') { const t = layer.getTileAt(x, y); if (t) t.setCollision(true); }
    layer.setDepth(-10).setVisible(false);      // for collisions; what you see is world/ground (buildSkirt)
    this.layer = layer;
    this.physics.world.setBounds(0, 0, ZW * T, ZH * T);
  }
  // The skirt (world/skirt.js): the map carried on past its edges under it, so a window taller or wider than the
  // map shows more grass, water and trees, never black bands; rails that leave the map run on through it.
  buildSkirt() {
    const g = this.ground, cw = ZW + 2 * SKIRT.cols, ch = ZH + 2 * SKIRT.rows;
    // the map and the scenery past its edges, baked as one picture at two art pixels per unit (world/ground)
    this.groundArt = zoneGround(this, this.zoneId, g, { rails: this.L.rails?.(ZW, ZH) || [], spec: this.L.groundSpec?.(this) || {} });
    const layer = this.groundArt.img;
    // The forest: about 1,700 trees. Only the ones whose crowns can reach over the map's sides are objects of their own;
    // the rest are drawn once onto one picture under them, because that many live objects slow a phone down (and
    // sorted by their feet, those above the map sat under the ground, unseen).
    const w = cw * T, h = ch * T, [c, ctx] = artCanvas(w, h), forest = `skirt_forest_${this.zoneId}`;
    for (const t of skirtTrees(g, hash2)) {
      const f = frame('props', treeFrameName(t.name, t.x, t.y)) || frame('props', t.name); if (!f) continue;
      const [ox, oy] = originOf(f.meta);
      if (skirtNear(t)) { this.add.image(t.x, t.y, f.key, f.frame).setOrigin(ox, oy).setDepth(t.y).bend = bendOf(t.name); continue; }
      const fr = this.textures.getFrame(f.key, f.frame);
      drawFrame(ctx, fr, t.x - ox * fr.width + SKIRT.cols * T, t.y - oy * fr.height + SKIRT.rows * T, c.density);
    }
    addArt(this.textures, forest, c); // drawn again each visit: the season may have changed since the last one
    this.add.image(-SKIRT.cols * T, -SKIRT.rows * T, forest).setOrigin(0, 0).setDepth(-4);
    this.skirt = { layer, x: -SKIRT.cols * T, y: -SKIRT.rows * T, w: cw * T, h: ch * T };
  }
  addStatic(x, y, w, h) {
    const z = this.add.zone(x + w / 2, y + h / 2, w, h);
    this.physics.add.existing(z, true);
    this.colliders.push(z);
    return z;
  }
  // The tower is drawn here, in the game's own pixel style: stone, a slate roof with a beacon, 12 windows (one per floor).
  buildTower() {
    const w = 72, h = 184, key = 'zone_spire';
    if (!this.textures.exists(key)) {
      const [c, ctx] = makeCanvas(w, h);
      const rect = (col, x, y, ww, hh) => { ctx.fillStyle = col; ctx.fillRect(x, y, ww, hh); };
      rect('#0b0c14', 7, 26, 58, 158);                 // outline
      rect('#8e8aa3', 8, 27, 56, 156);                 // stone
      rect('#a4a0b8', 8, 27, 6, 156);                  // lit edge
      rect('#6e6a84', 58, 27, 6, 156);                 // shade
      for (let y = 30; y < 182; y += 6) for (let x = 8 + ((y / 6) % 2 ? 0 : 5); x < 64; x += 10) rect('rgba(11,12,20,0.18)', x, y, 1, 5);
      for (let y = 32; y < 182; y += 6) rect('rgba(11,12,20,0.14)', 8, y, 56, 1);
      rect('#5f5b75', 4, 176, 64, 8); rect('#0b0c14', 3, 175, 66, 1);  // plinth
      // roof: a stepped point
      for (let i = 0; i < 26; i++) { const half = Math.round(4 + i * 1.25); rect(i === 25 ? '#0b0c14' : '#4b3f7a', 36 - half, 2 + i, half * 2, 1); rect('#6b5aa8', 36 - half, 2 + i, Math.max(1, Math.round(half * 0.55)), 1); }
      rect('#0b0c14', 35, 0, 2, 3);
      // the sign plate over the door
      const label = 'THE SPIRE', tw = textWidth(label);
      rect('#0b0c14', 36 - tw / 2 - 4, 147, tw + 8, 11); rect('#23243a', 36 - tw / 2 - 3, 148, tw + 6, 9); rect('#f2c14e', 36 - tw / 2 - 3, 148, tw + 6, 2);
      drawText(ctx, label, Math.round(36 - tw / 2), 151, '#f4f1e8');
      // door: an arch
      rect('#0b0c14', 26, 160, 20, 24); rect('#5a3a26', 27, 163, 18, 21); rect('#6e4a30', 27, 161, 18, 2); rect('#0b0c14', 35, 163, 1, 21);
      rect('#f2c14e', 32, 173, 2, 2); rect('#f2c14e', 38, 173, 2, 2);
      // window frames (dark until lit)
      for (const wnd of this.windowRects()) { rect('#0b0c14', wnd.x - 1, wnd.y - 1, wnd.w + 2, wnd.h + 2); rect('#24273e', wnd.x, wnd.y, wnd.w, wnd.h); rect('#3a3f5e', wnd.x, wnd.y, wnd.w, 2); }
      this.textures.addCanvas(key, c);
    }
    const left = Math.round(TOWER_BASE.x - w / 2), top = TOWER_BASE.y - h;
    this.tower = { left, top, w, h, door: { x: TOWER_BASE.x, y: TOWER_BASE.y - 1 } };
    const sh = this.add.graphics().setDepth(-5);
    sh.fillStyle(0x0b0c14, 0.22).fillPoints([{ x: left + 64, y: top + 40 }, { x: left + 78, y: top + 54 }, { x: left + 78, y: TOWER_BASE.y + 6 }, { x: left + 18, y: TOWER_BASE.y + 6 }, { x: left + 8, y: TOWER_BASE.y }, { x: left + 64, y: TOWER_BASE.y }], true);
    this.towerImg = this.add.image(left, top, key).setOrigin(0, 0).setDepth(TOWER_BASE.y);
    // only the ground base blocks (the plinth and the door wall); you can walk round the back of the tower
    this.tower.base = groundBase({ x: left + 6, y: top + 30, w: 60, h: h - 30 });
    this.addStatic(this.tower.base.x, this.tower.base.y, this.tower.base.w, this.tower.base.h);
    this.winLayer = this.add.graphics().setDepth(TOWER_BASE.y + 0.5);
    this.occ.add({ id: 'spire', rect: { x: left, y: top, w, h }, front: TOWER_BASE.y, parts: () => [this.towerImg, this.winLayer] });
    this.winGlow = this.add.graphics().setDepth(NIGHT_DEPTH + 1).setBlendMode(Phaser.BlendModes.ADD);
    this.beacon = this.add.image(TOWER_BASE.x, top + 2, 'fx_glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(NIGHT_DEPTH + 2).setScale(0.45).setAlpha(0.5);
    if (!world.reducedMotion) this.tweens.add({ targets: this.beacon, alpha: 0.95, scale: 0.6, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.drawWindows();
  }
  // Twelve windows, two per row, bottom left to top right. Each stands for an equal share of the floors (5 of 60):
  // lit once you have cleared all of its floors, blue while you are climbing them.
  windowRects() {
    const out = [], per = Math.max(1, Math.ceil(TOP / 12));
    for (let k = 1; k <= 12; k++) { const row = Math.floor((k - 1) / 2), col = (k - 1) % 2; out.push({ n: Math.min(TOP, k * per), lo: (k - 1) * per + 1, x: col ? 42 : 24, y: 128 - row * 19, w: 6, h: 9 }); }
    return out;
  }
  drawWindows() {
    loadTower();
    const g = this.winLayer, glow = this.winGlow, { left, top } = this.tower;
    g.clear(); glow.clear();
    const next = Math.min(TOP, TOWER.top + 1);
    for (const r of this.windowRects()) {
      const lit = r.n <= TOWER.top, isNext = next >= r.lo && next <= r.n && TOWER.top < TOP;
      if (!lit && !isNext) continue;
      g.fillStyle(lit ? 0xf2c14e : 0x8fd0ff, lit ? 1 : 0.85).fillRect(left + r.x, top + r.y, r.w, r.h);
      g.fillStyle(lit ? 0xfff1b8 : 0xd8f0ff, 1).fillRect(left + r.x + 1, top + r.y + 1, 2, 3);
      glow.fillStyle(lit ? 0xffc870 : 0x88c8ff, 0.35).fillRect(left + r.x - 2, top + r.y - 2, r.w + 4, r.h + 4);
    }
    this.litCount = TOWER.top;
  }
  buildProps() {
    this.props = this.L.props(this);
    for (const p of this.props) {
      const f = frame('props', treeFrameName(p.name, p.x, p.y)) || frame('props', p.name); if (!f) continue;
      const m = f.meta; const [ox, oy] = originOf(m);
      const obj = this.add.image(p.x, p.y, f.key, f.frame).setOrigin(ox, oy).setDepth(p.y); obj.bend = bendOf(p.name);
      const left = p.x - ox * m.w, top = p.y - oy * m.h;
      if (m.collide) this.addStatic(left + m.collide.x, top + m.collide.y, m.collide.w, m.collide.h);
      else if (p.name.startsWith('tree')) this.addStatic(p.x - 4, p.y - 6, 8, 6);
      if (p.name.startsWith('tree')) this.occ.add({ id: `${p.name}@${p.x},${p.y}`, kind: 'prop', rect: { x: left, y: top, w: m.w, h: m.h }, front: p.y, parts: [obj] });
      if (p.name === 'lamp') {
        const glow = this.add.image(p.x, top + 4, 'fx_glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(NIGHT_DEPTH + 1).setScale(0.55).setAlpha(0);
        const pool = this.add.image(p.x, p.y - 2, 'fx_glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(NIGHT_DEPTH + 1).setScale(1.3, 0.7).setAlpha(0);
        this.lamps.push({ obj, glow, pool });
      }
    }
    // tall grass, ferns, reeds and wildflowers on the zone's own lawns (outdoors only); they block nobody
    startWind(this.game);
    if (!this.ground || this.room || this.floor) return;
    const t = this.terrain, t2 = this.tower, off = [...(this.colliders || [])].map((c) => ({ x: c.x - c.width / 2, y: c.y - c.height / 2, w: c.width, h: c.height }));
    const ok = (x, y) => !(t && t.kind[y][x] !== 'walk') && !(t2 && x * T + 16 > t2.left && x * T < t2.left + t2.w && y * T + 16 > t2.top && y * T < t2.top + t2.h) && !off.some((r) => x * T + 14 > r.x && x * T + 2 < r.x + r.w && y * T + 16 > r.y - 4 && y * T < r.y + r.h);
    for (const p of greenery({ W: ZW, H: ZH, ground: this.ground, props: this.props, ok })) {
      const f = frame('props', p.name); if (!f) continue;
      const [ox, oy] = originOf(f.meta); this.add.image(p.x, p.y, f.key, f.frame).setOrigin(ox, oy).setDepth(p.y).bend = bendOf(p.name);
    }
  }
  // A post by the path that says the way back.
  buildSigns() {
    const label = this.L.signLabel || 'TO THE CITY', key = `zone_sign_${this.zoneId}`;
    const tw = textWidth(label), bw = tw + 10, bh = 12, H2 = bh + 12;
    if (!this.textures.exists(key)) {
      const [c, ctx] = makeCanvas(bw, H2);
      ctx.fillStyle = '#3b3d4c'; ctx.fillRect(Math.floor(bw / 2) - 1, bh, 3, H2 - bh);
      ctx.fillStyle = '#0b0c14'; ctx.fillRect(0, 0, bw, bh);
      ctx.fillStyle = '#2b4a3c'; ctx.fillRect(1, 1, bw - 2, bh - 2);
      ctx.fillStyle = '#f08a4b'; ctx.fillRect(1, bh - 3, bw - 2, 2);
      drawText(ctx, label, 5, 3, '#f4f1e8');
      this.textures.addCanvas(key, c);
    }
    const sp = this.props.find(p => p.name === 'signpost'); const x = sp.x, y = sp.y;
    this.add.image(x, y, key).setOrigin(0.5, 1).setDepth(y);
    this.addStatic(x - 2, y - 4, 4, 4);
  }
  buildKeeper() {
    let spec; try { spec = A.people.lookFor('spire-keeper', 'Tower keeper', { seed: 12 }); } catch (e) { spec = null; }
    const key = ensurePerson(this, 'ppl_spire_keeper', spec || A.people.lookFor('keeper', ''));
    const x = TOWER_BASE.x + 40, y = TOWER_BASE.y + 10;
    this.keeper = { s: this.add.sprite(x, y, key, 0).setOrigin(0.5, 1).setDepth(y), key, line: 0, door: { x, y: y - 12 }, stand: { x, y: y + 12 } };
    this.keeper.s.play(`${key}_idle_left`);
    this.addStatic(x - 5, y - 5, 10, 5);
  }
  buildPlayer() {
    const key = ensurePlayer(this);
    const { x, y, facing } = typeof this.L.spawn === 'function' ? this.L.spawn(this, this.from) : this.L.spawn;
    const p = this.physics.add.sprite(x, y, key, 0).setOrigin(0.5, 1);
    fitFeet(p);
    p.setCollideWorldBounds(true);
    p.play(`${key}_idle_${facing}`);
    this.player = p; this.pkey = key; this.facing = facing;
    this.physics.add.collider(p, this.colliders);
    if (this.layer) this.physics.add.collider(p, this.layer);
    this.target = null;
  }
  buildCamera() {
    const cam = this.cameras.main;
    crispCamera(cam);
    if (this.L.indoor) cam.setBackgroundColor('#0b0c14');
    this.onResize();
    cam.startFollow(this.player, true, world.reducedMotion ? 1 : 0.12, world.reducedMotion ? 1 : 0.12, 0, 8);
    if (this.L.lean) cam.followOffset.y = 8 - this.L.lean(this, this.player.y, cam.height / cam.zoom);
    cam.centerOn(this.player.x, this.player.y - (this.L.lean ? cam.followOffset.y : 0));
    this.scale.on('resize', this.onResize, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.onResize, this));
  }
  onResize() {
    const cam = this.cameras.main; const { width, height } = this.scale.gameSize;
    cam.setSize(width, height);
    const ww = this.W * T, wh = this.H * T;
    // A business room (fit) zooms in, in whole steps, until it fills as much of a big screen as fits.
    // A layout with its own zoom (the Docks: a tall map that has to fit a short window) picks it from the city's.
    const city = chooseZoom(width, height, 'city');
    let zoom = this.L.zoom ? this.L.zoom(width, height, city) : this.L.fit ? Math.max(city, Math.min(6 * Math.ceil(world.px), Math.floor(Math.min(width / ww, height / wh) / 2) * 2)) : city;
    if (this.skirt) zoom = skirtZoom(width, height, zoom, this.W, this.H);   // never a view bigger than map + skirt
    cam.setZoom(zoom);
    // A room smaller than the view sits in the middle of it (Phaser pins small bounds to the top left).
    const vw = width / zoom, vh = height / zoom;
    const bx = ww < vw ? (ww - vw) / 2 : 0, by = wh < vh ? (wh - vh) / 2 : 0;
    cam.setBounds(bx, by, Math.max(ww, vw), Math.max(wh, vh));
  }
  buildInput() {
    const KC = Phaser.Input.Keyboard.KeyCodes;
    const kb = this.input.keyboard;
    this.keys = kb.addKeys({ up: KC.UP, down: KC.DOWN, left: KC.LEFT, right: KC.RIGHT, w: KC.W, a: KC.A, s: KC.S, d: KC.D, shift: KC.SHIFT }, false);
    kb.clearCaptures();
    const onKey = (e) => {
      if (world.mode !== 'zone' || isTyping(e.target) || !this.sys.isActive()) return;
      if (document.body.classList.contains('rd-sheet-open')) return; // the tower or map sheet has the keys
      if (world.paused && !world.hud?.gameMenu?.isOpen) world.paused = false;
      if (world.paused) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 'e' || k === ' ' || k === 'enter') this.interact();
      else if (k === 'm') bus.emit('hud:worldmap', {});
      else if (k === 'escape' && !e.defaultPrevented) world.hud?.gameMenu ? world.hud.gameMenu.toggle() : bus.emit('hud:menu', {});
      else if (k === 'n') bus.emit('hud:notes', {});
    };
    window.addEventListener('keydown', onKey);
    this.events.once('shutdown', () => window.removeEventListener('keydown', onKey));
    this.input.on('pointerdown', (p) => { this.down = { x: p.x, y: p.y, t: p.downTime }; });
    this.input.on('pointerup', (p) => {
      if (!this.down || world.paused || world.mode !== 'zone') { this.down = null; return; }
      const moved = Math.hypot(p.x - this.down.x, p.y - this.down.y);
      if (moved < 12 * world.px && p.upTime - this.down.t < 450) { this.target = { x: p.worldX, y: p.worldY }; this.stuck = 0; sfx('click'); }
      this.down = null;
    });
  }

  // ------------------------------------------------------------------ play
  readInput() {
    // keys come from world/held.js, not Phaser's key state, which can stay down forever if a release is missed
    let { x, y, run } = held.read(), analog = 1;
    const j = world.hud?.joyState;
    if ((!x && !y) && j && j.active && j.mag > 0.18) { x = j.x; y = j.y; run = j.run; analog = Math.min(1, j.mag / 0.7); }
    const len = Math.hypot(x, y);
    if (len > 0) { x /= len; y /= len; }
    return { x, y, run, analog, active: len > 0 };
  }
  update(time, delta) {
    const dt = Math.min(0.05, delta / 1000);
    blow(time);
    const p = this.player, body = p.body;
    if (world.paused && world.hud?.gameMenu && !world.hud.gameMenu.isOpen) world.paused = false;
    const blocked = world.paused || world.mode !== 'zone' || this.leaving || document.body.classList.contains('rd-sheet-open');
    const inp = blocked ? { x: 0, y: 0, run: false, analog: 1, active: false } : this.readInput();
    let tx = 0, ty = 0, run = inp.run, steer = -1;
    if (inp.active) { this.target = null; tx = inp.x * inp.analog; ty = inp.y * inp.analog; }
    else if (this.target && !blocked) {
      const leg = legTo(p, this.target.x, this.target.y, (run ? RUN : WALK) * (world.ride || 1), delta);
      if (leg.d < 3) { this.target = null; steer = leg.long ? 0 : -1; } else { tx = leg.tx; ty = leg.ty; if (leg.long) steer = leg.speed; }
      this.stuck = (this.stuck || 0) + (body.speed < 6 ? dt : -dt);
      if (this.stuck > 0.8) this.target = null;
    }
    const speed = (run ? RUN : WALK) * (world.ride || 1);
    const k = 1 - Math.exp(-((tx || ty) ? 14 : 22) * dt);
    let vx = body.velocity.x + (tx * speed - body.velocity.x) * k, vy = body.velocity.y + (ty * speed - body.velocity.y) * k;
    if (!(tx || ty) && Math.hypot(vx, vy) < 4) { vx = 0; vy = 0; }
    if (steer >= 0) { vx = tx * steer; vy = ty * steer; } // a long frame: straight at the point, and dead on it
    body.setVelocity(vx, vy);
    this.animate(vx, vy);
    p.setDepth(p.y);
    this.occ.update(dt, p, world.reducedMotion);
    this.arriveT = Math.max(0, this.arriveT - dt);
    if (!blocked) { this.checkTargets(); this.checkExit(); }
    this.L.update?.(this, dt);
    this.zmapT = (this.zmapT || 0) - dt;
    if (this.zmapOn && this.zmapT <= 0) { this.zmapT = 0.1; this.drawZoneMap(time); }
    if (this.L.lean) { const cam = this.cameras.main; cam.followOffset.y = 8 - this.L.lean(this, p.y, cam.height / cam.zoom); }
    { const v = this.cameras.main.worldView; this.night.follow(v); this.sea?.update(v, { rain: this.rainOn ? 0.5 : 0 }); }
    this.darkT = (this.darkT || 0) - delta; if (this.darkT <= 0) { this.darkT = 4000; this.updateDarkness(); }
    this.updateHud();
  }
  animate(vx, vy) {
    const p = this.player, spd = Math.hypot(vx, vy);
    if (spd > 10) {
      let dir = this.facing; const ax = Math.abs(vx), ay = Math.abs(vy);
      const hor = vx < 0 ? 'left' : 'right', ver = vy < 0 ? 'up' : 'down';
      if (ax > ay * 1.25) dir = hor; else if (ay > ax * 1.25) dir = ver; else if (dir !== hor && dir !== ver) dir = hor;
      this.facing = dir;
      const key = `${this.pkey}_walk_${dir}`;
      if (p.anims.currentAnim?.key !== key) p.play(key, true);
      p.anims.timeScale = Math.max(0.6, spd / WALK);
      this.stepDist = (this.stepDist || 0) + spd / 60;
      if (this.stepDist > 15) { this.stepDist = 0; sfx('step', { vol: 0.08 }); }
    } else {
      const key = `${this.pkey}_idle_${this.facing}`;
      if (p.anims.currentAnim?.key !== key) { p.play(key, true); p.anims.timeScale = 1; }
    }
  }
  checkTargets() {
    const p = this.player; let best = null, bd = 1e9;
    const spots = this.L.spots(this);
    for (const s of spots) {
      const dx = p.x - s.door.x, dy = p.y - s.door.y;
      if (Math.abs(dx) < 18 && dy > -2 && dy < 30) { const d = Math.abs(dx) + Math.abs(dy - 10); if (d < bd) { bd = d; best = s; } }
    }
    // Doors and authored interactions win over a passing resident.
    if (!best) best = this.peds?.nearby(p) || null;
    // a spot is its kind and which one: walking from one wagon (or table) to the next picks the next one
    const key = (s) => (s ? `${s.kind}:${s.id ?? s.n ?? ''}` : '');
    if (key(best) !== key(this.active)) { this.active = best; if (best) sfx('pop'); }
  }
  checkExit() {
    const p = this.player;
    if (this.arriveT > 0 || this.leaving) return;
    if (this.L.exit === 'none') { this.L.exitCheck?.(this); return; }
    const side = this.L.sideExit?.(this); // a second way out, into another place (the Docks' east path to Harbor Park)
    if (side) { this.leave(side); return; }
    const v = p.body.velocity, out = this.L.exit === 'east' ? (p.x > this.W * T - 6 && v.x > 5) : this.L.exit === 'west' ? (p.x < 6 && v.x < -5) : this.L.exit === 'north' ? (p.body.top < 3 && v.y < -5) : (p.y > ZH * T - 6 && v.y > 5);
    // only where this zone's path meets the edge: its one way back, paired with one road end in the city (world/edges.js)
    const walk = !this.floor && !this.room && WALKS.find(w => w.b.map === this.zoneId && w.b.side === this.L.exit);
    const along = this.L.exit === 'north' || this.L.exit === 'south' ? p.x / T : (p.y - 3) / T;
    if (out && walk && (along < walk.b.span[0] - 1 || along > walk.b.span[1] + 2)) return;
    if (out) this.leave();
  }
  info(spot) { return this.L.info(this, spot); }
  interact() {
    if (world.mode !== 'zone' || !this.active || this.leaving) return;
    this.L.interact(this, this.active);
  }
  // Turn a guide toward the player and open their script.
  talk(g, lines, speaker, name) {
    sfx('blip', { speaker });
    g.s.play(`${g.key}_idle_${this.player.x < g.s.x ? 'left' : 'right'}`, true);
    converse(this, g, lines, speaker, name);
  }
  spireInfo(spot) {
    if (spot.kind === 'tower') return { title: 'The Spire', status: towerLine(), cls: 'ok', key: world.touch ? 'TAP TO GO IN' : 'E TO GO IN' };
    return { title: 'Keeper of the Spire', status: 'Has a word about the tower.', cls: 'done', key: world.touch ? 'TAP TO TALK' : 'E TO TALK' };
  }
  spireInteract(spot) {
    if (spot.kind === 'tower') { this.goFloor(1, 'outside'); return; }
    this.talk(this.keeper, KEEPER_LINES, 'spire-keeper', 'Keeper of the Spire');
  }
  stopMoving() { this.player.body.setVelocity(0, 0); this.target = null; }
  // Into the tower, between its floors, and back out (floor 0 is the park outside). The director does the iris.
  goFloor(n, from) {
    if (this.leaving) return;
    this.leaving = true; this.stopMoving();
    world.hud?.hidePrompt(); ['spire-master', 'spire-keeper', 'spire-resident', 'spire-note'].forEach(k => world.hud?.hush(k));
    sfx(from === 'outside' || from === 'inside' ? 'door' : 'step', { vol: 0.5 });
    bus.emit('zone:goto', { id: 'spire', floor: n, from });
  }
  // Into a zone's business and back out (room null). The director does the iris.
  goRoom(room, from) {
    if (this.leaving) return;
    this.leaving = true; this.stopMoving();
    world.hud?.hidePrompt(); new Set(Object.values(GUIDE_KEYS)).forEach(k => world.hud?.hush(k));
    sfx('door', { vol: 0.5 });
    bus.emit('zone:goto', { id: this.zoneId, room, from });
  }
  leave(opts = {}) {
    if (this.leaving) return;
    this.leaving = true; this.target = null;
    this.player.body.setVelocity(0, 0);
    world.hud?.hidePrompt();
    sfx('whoosh');
    bus.emit('zone:leave', { ...opts, id: this.zoneId });
  }
  updateHud() {
    const hud = world.hud; if (!hud) return;
    if (!this.conversation && this.active && world.mode === 'zone' && !this.leaving && !document.body.classList.contains('rd-sheet-open') && !(GUIDE_KEYS[this.active.kind] && hud.speech?.has(GUIDE_KEYS[this.active.kind]))) {
      const a = this.active;
      const topY = a.top != null ? a.top : a.door.y - 12;
      const [sx, sy] = this.toScreen(a.door.x, topY);
      const [, by] = this.toScreen(a.door.x, a.door.y + 26);
      hud.showPrompt(sx, sy, this.info(a), by);
    } else hud.hidePrompt();
  }
  toScreen(wx, wy) {
    const cam = this.cameras.main;
    const r = this.game.canvas.getBoundingClientRect();
    return [r.left + (wx - cam.worldView.x) * cam.zoom * (r.width / this.scale.width), r.top + (wy - cam.worldView.y) * cam.zoom * (r.height / this.scale.height)];
  }
  // Same light as the city: the city keeps world.darkness up to date from the clock.
  updateDarkness() {
    const dark = Math.min(0.85, world.darkness || 0) * (this.L.indoor ? 0.5 : 1);
    const day = [255, 255, 255], dusk = [255, 196, 150], night = [70, 86, 150];
    let c;
    if (dark < 0.3) { const k = dark / 0.3; c = day.map((v, i) => v + (dusk[i] - v) * k); }
    else { const k = Math.min(1, (dark - 0.3) / 0.48); c = dusk.map((v, i) => v + (night[i] - v) * k); }
    const lit = Math.max(0, Math.min(1, (dark - 0.22) / 0.35));
    this.night.setAmbient(c, lit).setVisible(dark > 0.01);
    const glowLit = this.L.indoor ? Math.max(0, Math.min(1, ((world.darkness || 0) - 0.22) / 0.35)) : lit;
    for (const l of this.lamps) { if (l.sconce) { l.glow.setAlpha(0.25 + glowLit * 0.6); continue; } l.glow.setAlpha(lit * 0.95); l.pool.setAlpha(lit * 0.1); const ff = frame('props', lit > 0.2 ? 'lamp_lit' : 'lamp'); if (ff && l.obj.frame.name !== ff.frame) l.obj.setTexture(ff.key, ff.frame); }
    this.winGlow?.setAlpha(0.3 + lit * 0.7);
  }
  applyMotion() {
    const cam = this.cameras.main; const l = world.reducedMotion ? 1 : 0.12; cam.setLerp(l, l);
  }
}

// The Spire's layout. The methods that draw it live on the scene (buildTower, buildKeeper) so tests can reach them.
const SPIRE_LAYOUT = {
  exit: 'south',
  spawn: (z, from) => from === 'inside' ? { x: TOWER_BASE.x, y: TOWER_BASE.y + 14, facing: 'down' } : { x: 20 * T + 8, y: ZH * T - 18, facing: 'up' },
  setup: () => loadTower(),
  tile: zoneTile,
  props: zoneProps,
  landmark: z => z.buildTower(),
  guide: z => z.buildKeeper(),
  hint: touch => touch ? 'The Spire. Walk up to the door and tap to go in. Walk off the bottom to go back.' : 'The Spire. Walk to the door and press E to go in. Walk off the bottom edge to go back.',
  spots: z => [{ kind: 'tower', door: z.tower.door, top: z.tower.top + 140 }, { kind: 'keeper', door: z.keeper.door }],
  info: (z, spot) => z.spireInfo(spot),
  interact: (z, spot) => z.spireInteract(spot),
};
const LAYOUTS = { spire: SPIRE_LAYOUT, yard: YARD_LAYOUT, docks: DOCKS_LAYOUT, works: WORKS_LAYOUT };
