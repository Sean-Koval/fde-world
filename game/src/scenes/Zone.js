// A side zone off the edge of the city. One scene serves every zone; a layout per zone says its ground, props,
// landmark, guide and way out. The Spire (north, layout in zone-spire-out.js): the hill you climb to the question tower.
// The Integration Yard (east, layout in zone-yard.js): a rail yard, the Switch House and Dex; the way out is west.
// Decomposition Docks (south, layout in zone-docks.js): a harbour, the Harbour Master's office, a ship and Marlo; the way out is north.
// Blueprint Works (west, layout in zone-works.js): the Drafting Hall, the Test Rig and Wren; the way out is east.
// Walking off the way-out edge returns you to the city road you left by.
// The Docks, the Works and the Yard each have a business you can walk into (zone-rooms.js): the same scene with
// data { id, room: 'inside' }, a baked room in place of the zone's map.
import { viewOf } from '../world/pixel-quad.js';
import Phaser from 'phaser';
import { converse } from '../world/conversation.js';
import { bus } from '../bus.js';
import { cullOffscreen } from '../world/cull.js';
import { addArt, artCanvas, crispCamera, drawFrame } from '../world/density.js';
import { A, tileGid, tileGidsFor, frame, originOf, ensurePerson, ensurePlayer, fitFeet } from '../world/assets.js';
import { stepPerson, dir4 } from '../world/people.js';
import { attachFlair } from '../world/flair.js';
import { SKIRT, skirtTrees, skirtNear, skirtZoom } from '../world/skirt.js';
import { treeFrameName } from '../world/trees.js';
import { greenery } from '../world/greenery.js';
import { startWind, blow, bendOf } from '../world/wind.js';
import { Beasts } from '../world/beasts.js';
import { Critters } from '../world/critters.js';
import { world, chooseZoom, cssZoom, fitView } from '../world/state.js';
import { held, onControl } from '../world/held.js';
import { sfx } from '../audio/audio.js';
import { makeCanvas, hash2 } from '../world/util.js';
import { drawText, textWidth } from '../world/pixelfont.js';
import { TOWER, TOP, loadTower, towerLine } from '../core/tower.js';
import * as FX from '../world/fx.js';
import { zoneGround } from '../world/ground/layer.js';
import { signpost, signLights } from '../world/signpost.js';
import { movingWater } from '../world/water.js';
import { nightLight } from '../world/light.js';
import { Occluders } from '../world/occlude.js';
import { YARD_LAYOUT } from './zone-yard.js';
import { DOCKS_LAYOUT } from './zone-docks.js';
import { WALKS } from '../world/edges.js';
import { WORKS_LAYOUT } from './zone-works.js';
import { SPIRE_FLOOR_LAYOUT } from './zone-spire.js';
import * as spireOut from './zone-spire-out.js';
import { zoneMiniBase, zoneMiniLater, zoneMiniExits, zoneMiniTitle, ZS } from '../world/zonemini.js';
import { currentSeason, isHoliday } from '../world/seasons.js';
import { zoneGrid, zoneRects, wayTo } from '../world/zoneway.js';
import { updateFlourishes, SolidIndex, cornerSlip, wallsAhead, frontDepth } from '../world/bld3d.js';
import { ROOM_LAYOUTS, houseRoomOf, ROOM_GUIDE_KEYS } from './zone-rooms.js';
import { legTo } from '../world/follow.js';
import { DEADZONE, easeCamera } from '../world/camera.js';
import { LIT, litScene, lightPeople } from '../world/lit.js';
import { skyAt, litAt, moodAt, glowTint } from '../world/mood.js';
import { cloudShadows } from '../world/clouds.js';

export const ZW = 40, ZH = 28, T = 16;
const WALK = 74, RUN = 128;
const NIGHT_DEPTH = 9000;
const isTyping = (t) => t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable || t.tagName === 'SELECT');
// the Spire's outdoor map, for the World Map (the layout is scenes/zone-spire-out.js)
export { spireTile as zoneTile, spireProps as zoneProps } from '../world/spiremap.js';

// Guides whose speech bubble hides the prompt while they talk.
const GUIDE_KEYS = { keeper: 'spire-keeper', dex: 'yard-dex', hand: 'docks-hand', master: 'spire-master', resident: 'spire-resident', note: 'spire-note', piece: 'spire-note', wren: 'works-wren', ...ROOM_GUIDE_KEYS };

export class ZoneScene extends Phaser.Scene {
  constructor() { super('Zone'); }

  // data: { id, floor, room, from }. floor > 0 inside the Spire is a room per floor (zone-spire.js); room 'inside' is
  // the zone's business (zone-rooms.js); from says where you came from.
  init(data) {
    this.homeId = data && houseRoomOf(data.id) ? data.id : null;   // a home or shop of Harbor Park: a room with the park's street outside
    this.zoneId = this.homeId ? 'park' : (data && data.id) || 'spire';
    this.floor = this.zoneId === 'spire' ? Math.max(0, Math.min(TOP, (data && data.floor) | 0)) : 0;
    this.room = this.homeId ? 'inside' : !this.floor && data && data.room && ROOM_LAYOUTS[this.zoneId] ? data.room : null;
    this.from = (data && data.from) || null;
    this.fromY = data && Number.isFinite(data.y) ? data.y : null; // where along the edge you came in (Docks from Harbor Park)
    this.L = this.homeId ? houseRoomOf(this.homeId) : this.floor ? SPIRE_FLOOR_LAYOUT : this.room ? ROOM_LAYOUTS[this.zoneId] : (LAYOUTS[this.zoneId] || LAYOUTS.spire);
    this.W = (this.L.size && this.L.size.w) || ZW; this.H = (this.L.size && this.L.size.h) || ZH;
    this.tower = null; this.gate = null; this.master = null; this.resident = null; this.notes = null; this.piece = null; this.cheer = false;
  }

  create() {
    litScene(this);
    world.hud?.setArrow?.(null); // the city's way-finding arrow points at a city business; it has no meaning in here
    this.L.setup?.(this);
    const ww = this.W * T, wh = this.H * T;
    world.closeUp = this.L.fit ? (w, h) => Math.max(cssZoom(w, h), Math.min(6, Math.floor(Math.min(w / ww, h / wh) / 2) * 2)) : null;
    fitView(this.game); this.events.once('shutdown', () => { world.closeUp = null; });
    this.colliders = []; this.lamps = []; this.groundArt = null; this.sea = null; this.spills = []; this.passingTram = null; this.fronts = [];
    this.solids3d = []; this.solids = null; this.wayGrid = null; this.wayFor = null; this.wildflowers = []; this.litParts = []; this.flourishes = []; // what the 3D buildings bring (world/bld3d.js)
    this.occ = new Occluders(this, { ghostDepth: NIGHT_DEPTH - 2 });
    if (this.L.ground) { this.layer = null; this.L.ground(this); this.physics.world.setBounds(0, 0, this.W * T, this.H * T); }
    else { this.buildGround(); this.buildSkirt(); }
    this.L.landmark(this);
    this.buildProps();
    if (this.props.some(p => p.name === 'signpost')) this.buildSigns();
    this.L.guide(this);
    this.buildPlayer();
    this.flair = attachFlair(this, { mode: 'zone' });
    this.buildBeasts();
    this.buildCamera();
    this.buildInput();
    const shade = this.skirt || { x: 0, y: 0, w: this.W * T, h: this.H * T };   // the skirt is shaded at night too
    const place = !this.floor && !this.room ? this.zoneId : null, lamp = place ? moodAt(place).lamp : undefined;
    this.night = nightLight(this, NIGHT_DEPTH, { ...shade, place }); lightPeople(this, this.night);
    if (place) this.clouds = cloudShadows(this, this.W * T, this.H * T, NIGHT_DEPTH - 1);
    const lights = this.lamps.flatMap(l => l.sconce ? [{ x: l.glow.x, y: l.glow.y + 14, rx: 44, ry: 40, a: 0.6 }] : [{ x: l.obj.x, y: l.obj.y - 1, rx: 74, ry: 48, a: 0.92, color: lamp }, { x: l.obj.x, y: l.obj.y - 30, rx: 30, ry: 26, a: 0.34, color: lamp }]);
    this.night.paint([...lights, ...(place ? signLights(this, lamp) : []), ...(this.L.lights?.(this) || [])], [...this.spills, ...(this.L.spills?.(this) || [])]);
    this.sea = this.groundArt && !this.L.ownWater ? movingWater(this, this.groundArt, { season: currentSeason(), night: this.night, flow: this.L.flow }) : null;
    if (place) for (const o of this.litParts) o.setTint(moodAt(place).glass);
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
      const id = this.zoneId, show = (cv) => hud.initZoneMap(cv, { scale: ZS, exits: zoneMiniExits(id), title: zoneMiniTitle(id) }), m = zoneMiniLater(id);
      if (m?.cv || !m) show(m ? m.cv : zoneMiniBase(id));
      else { hud.initZoneMap(null); m.then((k) => { if (world.zone === this && this.sys.isActive() && this.zoneId === id && this.zmapOn) show(k ? k.cv : zoneMiniBase(id)); }); }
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
    const w = cw * T, h = ch * T, season = currentSeason(), forest = `skirt_forest_${this.zoneId}_${season}${isHoliday(season) ? '_lights' : ''}`, done = this.textures.exists(forest);
    const [c, ctx] = done ? [] : artCanvas(w, h);
    for (const t of skirtTrees(g, hash2)) {
      const f = frame('props', treeFrameName(t.name, t.x, t.y)) || frame('props', t.name); if (!f) continue;
      const [ox, oy] = originOf(f.meta);
      if (skirtNear(t)) { this.add.image(t.x, t.y, f.key, f.frame).setOrigin(ox, oy).setDepth(t.y).bend = bendOf(t.name); continue; }
      if (done) continue;
      const fr = this.textures.getFrame(f.key, f.frame);
      drawFrame(ctx, fr, t.x - ox * fr.width + SKIRT.cols * T, t.y - oy * fr.height + SKIRT.rows * T, c.density);
    }
    if (!done) addArt(this.textures, forest, c);
    this.add.image(-SKIRT.cols * T, -SKIRT.rows * T, forest).setOrigin(0, 0).setDepth(-4);
    this.skirt = { layer, x: -SKIRT.cols * T, y: -SKIRT.rows * T, w: cw * T, h: ch * T };
  }
  // A cat, squirrels, rabbits, butterflies by day and fireflies by night on the lawns outside, as in the city (world/beasts.js, critters.js).
  buildBeasts() {
    this.beasts = null; this.critters = null; if (!this.ground || this.room || this.floor) return;
    this.wayGrid ||= zoneGrid(zoneRects(this), this.W, this.H);
    this.beasts = new Beasts(this, { map: { ground: this.ground, W: this.W, H: this.H }, grid: this.wayGrid, trees: this.props.filter(p => p.name.startsWith('tree_') && p.name !== 'tree_seat'), flowers: this.wildflowers, top: NIGHT_DEPTH, few: true,
      walls: this.occ.list.map(o => ({ ...o.rect, h: o.front - o.rect.y })) });
    this.critters = new Critters(this, { flowers: this.wildflowers, depth: NIGHT_DEPTH });
  }
  addStatic(x, y, w, h) {
    const z = this.add.zone(x + w / 2, y + h / 2, w, h);
    this.physics.add.existing(z, true);
    this.colliders.push(z);
    return z;
  }
  // The Spire outside: drawn and placed by scenes/zone-spire-out.js (kept as methods so tests can reach them).
  buildTower() { spireOut.buildTower(this); }
  windowRects() { return spireOut.windowRects(); }
  drawWindows() { spireOut.drawWindows(this); }
  buildKeeper() { spireOut.buildKeeper(this); }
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
        const glow = this.add.image(p.x, top + 4, 'fx_glow').setBlendMode(LIT).setDepth(NIGHT_DEPTH + 1).setScale(0.55).setAlpha(0);
        glow.setTint(glowTint(moodAt(this.zoneId).lamp)); this.lamps.push({ obj, glow });
      }
    }
    // tall grass, ferns, reeds and wildflowers on the zone's own lawns (outdoors only); they block nobody
    startWind(this.game);
    if (!this.ground || this.room || this.floor) return;
    const t = this.terrain, t2 = this.tower, off = [...(this.colliders || [])].map((c) => ({ x: c.x - c.width / 2, y: c.y - c.height / 2, w: c.width, h: c.height }));
    const ok = (x, y) => !(t && t.kind[y][x] !== 'walk') && !(t2 && x * T + 16 > t2.left && x * T < t2.left + t2.w && y * T + 16 > t2.top && y * T < t2.top + t2.h) && !off.some((r) => x * T + 14 > r.x && x * T + 2 < r.x + r.w && y * T + 16 > r.y - 4 && y * T < r.y + r.h);
    const wild = greenery({ W: ZW, H: ZH, ground: this.ground, props: this.props, ok }); this.wildflowers = wild.filter(p => p.name.startsWith('wild_flowers'));
    for (const p of wild) {
      const f = frame('props', p.name); if (!f) continue;
      const [ox, oy] = originOf(f.meta); this.add.image(p.x, p.y, f.key, f.frame).setOrigin(ox, oy).setDepth(p.y).bend = bendOf(p.name);
    }
  }
  // A post by the path that says the way back.
  buildSigns() {
    const label = this.L.signLabel || 'TO THE CITY', key = `zone_sign_${this.zoneId}`;
    signpost(this.textures, key, label, '#f08a4b', { post: 12 });
    const sp = this.props.find(p => p.name === 'signpost'); const x = sp.x, y = sp.y;
    this.add.image(x, y, key).setOrigin(0.5, 1).setDepth(y);
    this.addStatic(x - 2, y - 4, 4, 4);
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
    crispCamera(cam); cullOffscreen(this, cam);
    if (this.L.indoor) cam.setBackgroundColor('#0b0c14');
    this.onResize();
    cam.startFollow(this.player, true, world.reducedMotion ? 1 : 0.12, world.reducedMotion ? 1 : 0.12, 0, 8);
    if (this.L.lean) cam.followOffset.y = 8 - this.L.lean(this, this.player.y, cam.height / cam.zoom);
    if (this.skirt) cam.setDeadzone(DEADZONE.w, DEADZONE.h);   // outdoors: a small step doesn't move the view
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
    const up = this.L.headroom || 0, down = this.L.footroom || 0, hh = wh + up + down;   // a layout may let the view look above its map (the Spire's tower) or past its foot (the Docks' sea)
    const bx = ww < vw ? (ww - vw) / 2 : 0, by = (hh < vh ? (hh - vh) / 2 : 0) - up;
    cam.setBounds(bx, by, Math.max(ww, vw), Math.max(hh, vh));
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
      if (k === 'e' || ((k === ' ' || k === 'enter') && !onControl(e))) this.interact();
      else if (k === 'm') bus.emit('hud:worldmap', {});
      else if (k === 'escape' && !e.defaultPrevented) world.hud?.gameMenu ? world.hud.gameMenu.toggle() : bus.emit('hud:menu', {});
      else if (k === 'n') bus.emit('hud:notes', {});
    };
    window.addEventListener('keydown', onKey);
    this.events.once('shutdown', () => window.removeEventListener('keydown', onKey));
    this.input.on('pointerdown', (p) => { this.down = { x: p.x, y: p.y, t: p.downTime }; });
    this.input.on('pointerup', (p) => {
      if (world.hud?.speech?.tookTap() || !this.down || world.paused || world.mode !== 'zone') { this.down = null; return; }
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
      if (this.wayFor !== this.target) { this.wayFor = this.target; this.way = this.L.way?.(this, p.x, p.y, this.target) || wayTo(this.wayGrid ||= zoneGrid(zoneRects(this), this.W, this.H), p.x, p.y, this.target); } // round whatever is in between (terrain-draw.js picks the legs up and down the stairs)
      const last = this.way.length === 1, leg = legTo(p, this.way[0].x, this.way[0].y, (run ? RUN : WALK) * (world.ride || 1), delta);
      if (leg.d < (last ? 3 : this.L.way ? 2 : 6)) { this.way.shift(); if (last) this.target = null; steer = leg.long ? 0 : -1; } else { tx = leg.tx; ty = leg.ty; if (leg.long) steer = leg.speed; }
      this.stuck = (this.stuck || 0) + (body.speed < 6 ? dt : -dt);
      if (this.passingTram?.hits(body.x + tx * 4, body.y + ty * 4, body.width, body.height)) this.stuck = 0; // let the tram go by
      if (this.stuck > 0.8) this.target = null;
    }
    const speed = (run ? RUN : WALK) * (world.ride || 1);
    const k = 1 - Math.exp(-((tx || ty) ? 14 : 22) * dt);
    let vx = body.velocity.x + (tx * speed - body.velocity.x) * k, vy = body.velocity.y + (ty * speed - body.velocity.y) * k;
    if (!(tx || ty) && Math.hypot(vx, vy) < 4) { vx = 0; vy = 0; }
    if (steer >= 0) { vx = tx * steer; vy = ty * steer; } // a long frame: straight at the point, and dead on it
    if (this.solids3d.length) { // the 3D buildings' walls: round their small steps, never into them (as in the city)
      this.solids ||= new SolidIndex(this.solids3d);
      this.walls ||= { hits: (x, y, w, h) => this.solids.hits(x, y, w, h) || !!this.passingTram?.hits(x, y, w, h) }; // and the tram through the Docks, where it is now
      const slip = tx || ty ? cornerSlip(this.walls, body, tx * speed, ty * speed) : null; if (slip) { vx += slip.x; vy += slip.y; }
      if (vx || vy) ({ x: vx, y: vy } = wallsAhead(this.walls, body, vx, vy, Math.max(Math.min(0.2, delta / 1000), 1 / 60) + 1 / 60));
    }
    body.setVelocity(vx, vy);
    this.animate(vx, vy, run, dt);
    p.setDepth(frontDepth(this.fronts, p.x, p.y));
    this.occ.update(dt, p, world.reducedMotion);
    this.arriveT = Math.max(0, this.arriveT - dt);
    if (!blocked) { this.checkTargets(); this.checkExit(); }
    this.L.update?.(this, dt);
    this.beasts?.update(dt, [p]); this.critters?.update(dt, [p]);
    if (this.flourishes.length) updateFlourishes(this.flourishes, time, this.cameras.main.worldView, world.reducedMotion);
    this.zmapT = (this.zmapT || 0) - dt;
    if (this.zmapOn && this.zmapT <= 0) { this.zmapT = 0.1; this.drawZoneMap(time); }
    easeCamera(this.cameras.main, delta / 1000, world.reducedMotion);
    if (this.L.lean) { const cam = this.cameras.main; cam.followOffset.y = 8 - this.L.lean(this, p.y, cam.height / cam.zoom); }
    { const v = viewOf(this.cameras.main); this.night.follow(v); this.sea?.update(v, { rain: this.rainOn ? 0.5 : 0 }); }
    this.darkT = (this.darkT || 0) - delta; if (this.darkT <= 0) { this.darkT = 4000; this.updateDarkness(); }
    this.updateHud();
  }
  animate(vx, vy, run, dt) {
    this.facing = dir4(stepPerson(this.player, vx, vy, { run, dt, still: world.reducedMotion }), this.facing);
    const spd = Math.hypot(vx, vy);
    if (spd > 10 && (this.stepDist = (this.stepDist || 0) + spd * dt) > (run ? 24 : 18)) { this.stepDist = 0; sfx('step', { vol: 0.08 }); }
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
    this.talk(this.keeper, spireOut.KEEPER_LINES, 'spire-keeper', 'Keeper of the Spire');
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
    if (this.homeId) { this.leave({ to: 'park', door: this.homeId }); return; }
    this.leaving = true; this.stopMoving();
    world.hud?.hidePrompt(); new Set(Object.values(GUIDE_KEYS)).forEach(k => world.hud?.hush(k));
    sfx('door', { vol: 0.5 });
    bus.emit('zone:goto', { id: this.zoneId, room, from });
  }
  leave(opts = {}) {
    if (this.leaving) return;
    this.leaving = true; this.target = null;
    this.player.body.setVelocity(0, 0);
    world.hud?.hidePrompt(); if (opts.door) new Set(Object.values(GUIDE_KEYS)).forEach(k => world.hud?.hush(k));
    sfx(opts.door ? 'door' : 'whoosh', opts.door ? { vol: 0.5 } : undefined);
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
    const c = skyAt(dark, this.L.indoor ? undefined : world.sky), lit = litAt(dark);
    this.night.setAmbient(c, lit, dark).setVisible(dark > 0.01 && !this.L.ownLight); // a room with its own lamps lights itself (plan-room.js)
    const glowLit = this.L.indoor ? Math.max(0, Math.min(1, ((world.darkness || 0) - 0.22) / 0.35)) : lit;
    for (const l of this.lamps) { if (l.sconce) { l.glow.setAlpha(0.25 + glowLit * 0.6); continue; } l.glow.setAlpha(lit * 0.95); const ff = frame('props', lit > 0.2 ? 'lamp_lit' : 'lamp'); if (ff && l.obj.frame.name !== ff.frame) l.obj.setTexture(ff.key, ff.frame); }
    this.winGlow?.setAlpha(0.3 + lit * 0.7);
    for (const o of this.litParts) o.setAlpha(lit);
  }
  applyMotion() {
    const cam = this.cameras.main; const l = world.reducedMotion ? 1 : 0.12; cam.setLerp(l, l);
  }
}

const LAYOUTS = { spire: spireOut.SPIRE_LAYOUT, yard: YARD_LAYOUT, docks: DOCKS_LAYOUT, works: WORKS_LAYOUT };
