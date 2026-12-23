// The city: tilemap ground, buildings, props, the player, life, day/night, doors into client companies.
// One scene walks two places: the city (citymap.js) and Harbor Park (parkmap.js). Which one it builds is
// this.place; the tram ride and the walk through the Docks restart the scene in the other one (places.js).
import { viewOf } from '../world/pixel-quad.js';
import Phaser from 'phaser';
import { bus } from '../bus.js';
import { listCompanies, onProgress } from '../core/progress.js';
import { townMood } from '../core/town.js';
import { buildCity, doorOpening, T, SOLID_TILES } from '../world/citymap.js';
import { buildPark } from '../world/parkmap.js';
import { PLACES, placeOf, otherPlace, verticalColor, wayTo, tramRoute } from '../world/places.js';
import { ensureParkArt, applyParkSeason, addTurbineBlades } from '../world/park-art.js';
import { Occluders, groundBase } from '../world/occlude.js';
import { cullOffscreen } from '../world/cull.js';
import { behindPeople, nightGlow } from '../world/nightglow.js';
import { frontDepth, isVolume, onBuilding, standBuilding, GroundShadows, addFlourishes, updateFlourishes, SolidIndex, cornerSlip, wallsAhead, atEntrance, feetBetween } from '../world/bld3d.js';
import { BLD } from '../world/bld3d-meta.js';
import { warmSpill } from '../world/bldlights.js';
import { addArt, artCanvas, crispCamera, framePixels } from '../world/density.js';
import { A, tileGid, frame, originOf, ensurePerson, ensurePlayer, fitFeet, allArt } from '../world/assets.js';
import { stepPerson, dir4 } from '../world/people.js';
import { attachFlair } from '../world/flair.js';
import { Grid, astar, simplify } from '../world/pathfind.js';
import { Pedestrians } from '../world/life.js';
import { Visits } from '../world/visits.js';
import { Tram } from '../world/tram.js';
import { cityGround, groundAhead, loadGround, groundWaits } from '../world/ground/layer.js';
import { Harbour } from '../world/harbour.js';
import { signpost } from '../world/signpost.js';
import { Critters } from '../world/critters.js';
import { movingWater } from '../world/water.js';
import { nightLight, spillFrom, LIGHT } from '../world/light.js';
import { converse } from '../world/conversation.js';
import { PLAQUE } from '../data/plaque.js';
import { treeFrameName } from '../world/trees.js';
import { greenery, forest } from '../world/greenery.js';
import { startWind, blow, bendOf } from '../world/wind.js';
import { world, chooseZoom, cssZoom, fitView, isLite } from '../world/state.js';
import { held, keysTaken, onControl } from '../world/held.js';
import { sfx } from '../audio/audio.js';
import { makeCanvas, hash2, hashStr, store } from '../world/util.js';
import { drawText, textWidth, signName } from '../world/pixelfont.js';
const isLight = (hex) => { const n = parseInt(String(hex).slice(1), 16); return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 > 150; };
import * as FX from '../world/fx.js';
import { ZONES, zoneByDir, zoneById } from '../world/zones.js';
import { currentSeason, currentWeather, applySeasonArt, isHoliday, SEASON_LABEL } from '../world/seasons.js';
import { minimapColour, minimapFleck, roofSnow, ROOF_SNOW } from '../world/minimap-colors.js';
import { legTo } from '../world/follow.js';

const NIGHT_DEPTH = 9000;
const TALL_PROPS = new Set(['tree_round', 'tree_pine', 'flagpole', 'tram_stop', 'tram_stop_v', 'coffee_cart', 'kiosk', 'statue', 'turbine', 'truck_v', 'truck_h']); // props you can stand behind
const WALK = 74, RUN = 128;
const LEARN_COLOR = '#8fd694';
const POS_KEY = 'fdeg2.world.pos';
// The size of the place being walked, in tiles (set in create: the city and Harbor Park differ).
let W = 64, H = 50;
const isTyping = (t) => t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable || t.tagName === 'SELECT');

// What glows besides the street lamps: a pool of light at each of these after dark.
const GLOWS = {
  fountain_lg: { rx: 70, ry: 46, a: 0.7, y: -8, color: LIGHT.cool }, fountain: { rx: 40, ry: 26, a: 0.6, color: LIGHT.cool }, statue: { rx: 52, ry: 56, a: 1, y: -18, color: LIGHT.shop },
  kiosk: { rx: 46, ry: 30, a: 0.75, y: 4, color: LIGHT.shop }, coffee_cart: { rx: 40, ry: 26, a: 0.7, y: 4, color: LIGHT.lamp }, bus_stop: { rx: 40, ry: 24, a: 0.6, color: LIGHT.cool }, tram_stop: { rx: 44, ry: 26, a: 0.65, color: LIGHT.shop },
};
export class CityScene extends Phaser.Scene {
  constructor() { super('City'); }

  create(data = {}) {
    this.state = 'city';
    world.mode = 'city';
    this.companies = listCompanies();
    // Which place: the one asked for (a ride or a walk), else the one the save was in, else the city.
    const saved = store.get(POS_KEY, null);
    this.place = data.place === 'park' || data.place === 'city' ? data.place : saved?.place === 'park' ? 'park' : 'city';
    this.arriveBy = data.arrive || null;
    this.city = this.place === 'park' ? buildPark(this.companies) : buildCity(this.companies);
    W = this.city.W; H = this.city.H;
    world.place = this.place;
    if (this.place === 'park') ensureParkArt(this, currentSeason());
    this.fronts = []; this.colliders = []; this.blockRects = []; this.lamps = []; this.trees = []; this.lots = []; this.tramSpots = [];
    this.active = null; this.weekly = null; this.weeklyCo = null; this.weeklyAway = null; this.path = null; this.riding = false;
    // the scene object outlives a restart: nothing from the other place may carry over
    this.groundArt = null; this.sea = null; this.critters = null; this.night = null; this.harbour = null; this.turbines = []; this.mapSign = null; this.statue = null; this.marker = null; this.markerTween = null; this.enteredLot = null;
    this.zoneExit = null; this.edgeCool = 0; this._dark = null; this.miniSeason = null; this.birdsFlying = false;
    this.occ = new Occluders(this, { ghostDepth: NIGHT_DEPTH - 2 });
    this.buildGround();
    this.buildStreetArt();
    this.buildBuildings();
    this.buildProps();
    this.buildDistrictSigns();
    this.buildEdges();
    for (const [x, y] of this.city.tram.cut || []) this.addStatic(x * T, y * T, T, T); // no way out along the rails
    this.solids = new SolidIndex(this.blockRects);
    this.walls = { hits: (x, y, w, h) => this.solids.hits(x, y, w, h) || !!this.tram?.hits(x, y, w, h) }; // what stops your feet: everything that stands, and the tram where it is now
    this.buildGrid();
    this.grid.feet = feetBetween(this.solids);
    this.buildPlayer();
    this.buildCamera();
    this.buildInput();
    this.buildAmbience();
    this.peds = new Pedestrians(this, this.city, this.grid, this.pedMask, world.touch ? 8 : 11);
    this.visits = new Visits(this, this.peds, () => this.lots);
    { const rails = new Set(this.city.tram.rails.map(([x, y]) => y * W + x)); this.peds.tiles = this.peds.tiles.filter(i => !rails.has(i)); } // people cross the rails but never stop on them
    this.tram = new Tram(this, this.city, { nightDepth: NIGHT_DEPTH });
    if (this.arriveBy?.tram) this.tram.standAt(PLACES[this.place].tramStop, 2.6); // arrived() runs it in along the line
    if (this.place === 'park') this.harbour = new Harbour(this, this.city, { nightDepth: NIGHT_DEPTH });
    this.critters = new Critters(this, { tiles: this.peds.tiles.filter(i => this.openSquare(i)).map(i => [i % W, (i / W) | 0]), flowers: this.wildflowers, depth: NIGHT_DEPTH });
    { const other = this.place === 'park' ? 'city' : 'park'; groundAhead(this, other, () => (other === 'park' ? buildPark(this.companies) : buildCity(this.companies))); }
    this.buildMinimap();
    this.refreshProgress();

    const off = [];
    off.push(bus.on('fx', (p) => { if (this.sys.isActive()) this.onFx(p); }));
    off.push(bus.on('hud:interact', () => { if (this.sys.isActive()) this.interact(); }));
    off.push(bus.on('hud:locate', () => { if (this.sys.isActive()) this.locateWeekly(); }));
    off.push(onProgress(() => this.refreshProgress()));
    off.push(bus.on('profile', () => this.restylePlayer()));
    off.push(bus.on('world:weather', () => this.refreshWeather()));
    this.events.once('shutdown', () => off.forEach(f => f && f()));
    this.events.off('wake', this.onWake, this); // the scene's own emitter outlives a restart: one listener only
    this.events.on('wake', this.onWake, this);
    this.applyMotion();
    this.flair = attachFlair(this, { mode: 'city' });
    world.city = this;
    if (this.arriveBy) { this.savePosition(); this.arrived(); return; }
    bus.emit('world:ready', {});
    world.hud?.hint(world.touch ? 'Drag the stick or tap to walk. Tap a door bubble to enter.' : 'WASD / arrows to walk, Shift to run, E to enter. Click to walk there.', 6000);
  }
  onWake() { this.input.keyboard.resetKeys(); this.lastT = 0; if (isLite(this.game)) this.onResize(); }
  // Just come into this place by tram, on foot from the Docks or straight to HQ: say where you are.
  arrived() {
    const a = this.arriveBy || {};
    sfx(a.tram ? 'bell' : 'whoosh');
    bus.emit('world:place', { place: this.place, by: a.tram ? 'tram' : a.zone ? 'walk' : 'jump' });
    if (a.tram || a.hq) world.hud?.iris('open', ...this.toScreen(this.player.x, this.player.y - 12), a.quick ? 90 : 130);
    if (a.tram && !a.quick && !world.reducedMotion) this.tramIn();
    const here = this.place === 'park' ? 'Harbor Park' : 'the city';
    const msg = a.tram ? `Welcome to ${here}. ${this.place === 'park' ? 'Five districts round the green; the tram back to the city waits at this stop.' : 'This is Harbor Junction, where the Harbor Park line meets the city loop. Any city stop rides back to Harbor Park.'}`
      : a.zone && this.place === 'park' ? 'Harbor Park. Five districts round the green; the tram on the green runs back to the city.' : '';
    if (msg) world.hud?.toast(msg, 3600);
  }

  // ------------------------------------------------------------------ build
  buildGround() {
    const map = this.make.tilemap({ tileWidth: T, tileHeight: T, width: W, height: H });
    const sets = A.tilesets.map(ts => map.addTilesetImage(ts.key, ts.key, T, T, 0, 0, ts.firstgid));
    const layer = map.createBlankLayer('ground', sets, 0, 0);
    const solid = new Set();
    const g = this.city.ground;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const gid = tileGid(g[y][x], x, y);
      layer.putTileAt(gid, x, y);
      if (SOLID_TILES.has(g[y][x])) solid.add(gid);
    }
    layer.setCollision([...solid]);
    layer.setDepth(-10).setVisible(false);      // for collisions; what you see is world/ground
    this.map = map; this.layer = layer;
    // Ground under the map and a few tiles past every edge (each edge tile repeated outward), never walked: the camera
    // stays inside the map, but on a scaled display the map's layer can round a pixel off its edge, and that gap
    // then shows this ground rather than a thin black line down the side of the map.
    const M = 3, um = this.make.tilemap({ tileWidth: T, tileHeight: T, width: W + 2 * M, height: H + 2 * M });
    const usets = A.tilesets.map(ts => um.addTilesetImage(ts.key, ts.key, T, T, 0, 0, ts.firstgid));
    const under = um.createBlankLayer('under', usets, -M * T, -M * T);
    for (let y = -M; y < H + M; y++) for (let x = -M; x < W + M; x++) {
      const cx = Math.max(0, Math.min(W - 1, x)), cy = Math.max(0, Math.min(H - 1, y));
      under.putTileAt(tileGid(g[cy][cx], x, y), x + M, y + M);
    }
    under.setDepth(-11);
    this.underLayer = under;
    this.physics.world.setBounds(0, 0, W * T, H * T);
  }
  // The ground you see: paving by district, kerbs, lawns, water, rails and the artwork in the squares, baked as one
  // picture at two art pixels per unit (world/ground).
  buildStreetArt() {
    this.groundArt?.img.destroy();
    this.groundArt = cityGround(this, this.city);
    this.groundSeason = currentSeason();
  }
  // The water moves (world/water.js); after dark the lamps and lit windows are painted onto the night (world/light.js).
  buildWater() {
    this.sea?.destroy();
    this.sea = movingWater(this, this.groundArt, { season: this.groundSeason, night: this.night });
  }
  paintNight() {
    const lights = [], spills = [];
    for (const l of this.lamps) { const { x, y } = l.obj; lights.push({ x, y: y - 1, rx: 62, ry: 40, a: 0.86 }, { x, y: y - 30, rx: 30, ry: 26, a: 0.34 }); }
    for (const p of this.city.props) { const g = GLOWS[p.name]; if (g) lights.push({ ...g, x: p.x + (g.x || 0), y: p.y + (g.y || 0) }); }
    for (const lot of this.lots) {
      if (lot.spill) { spills.push(lot.spill); lights.push({ x: lot.door.x, y: lot.door.y + 2, rx: 34, ry: 22, a: 0.42, color: LIGHT.shop }); } // and every way in is lit
      if (!lot.lit) continue;
      const f = lot.lit.frame, m = lot.art?.meta, w = f.width, h = f.height, base = m?.footprint ? m.footprint.y + m.footprint.h : h, px = framePixels(f), k = px.h / h;
      const row = spillFrom({ ...px, h: Math.min(px.h, base * k) }, w, Math.min(h, base)); if (row) spills.push({ x: lot.lit.x, y: lot.lit.y + base - 2, w, h: 52, row });
      if (lot.door) lights.push({ x: lot.door.x, y: Math.max(lot.door.y, lot.lit.y + base) + 6, rx: 30, ry: 20, a: 0.6, color: LIGHT.shop });
    }
    this.night.paint(lights, spills);
  }
  // paving with paving all round it: where a flock of birds may land
  openSquare(i) { const x = i % W, y = (i / W) | 0, g = this.city.ground; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const n = g[y + b]?.[x + a]; if (!n || n.startsWith('grass') || n.startsWith('water') || n.startsWith('rail')) return false; } return true; }
  addStatic(x, y, w, h) {
    const z = this.add.zone(x + w / 2, y + h / 2, w, h);
    this.physics.add.existing(z, true);
    this.colliders.push(z);
    this.blockRects.push({ x, y, w, h });
    return z;
  }
  buildBuildings() {
    // soft cast shadows: one graphics layer under everything that stands, light from the upper left
    const sh = this.add.graphics().setDepth(-5);
    this.sunShade = new GroundShadows(this, W * T, H * T, -5); // the 3D buildings' shadows follow the clock
    this.flourishes = [];
    for (const lot of this.city.lots) {
      const names = lot.style === 'hq' ? ['hq', 'hq_a'] : lot.kind === 'learn' ? ['learn', 'hq_b', 'hq', 'hq_a'] : [lot.style, `${lot.style}_${lot.variant}`, `${lot.style}_a`];
      const f = frame('buildings', ...names);
      if (!f) continue;
      if (isVolume(f)) { this.standVolume(lot, f); continue; }
      // a flat drawing: only a company added without a 3D model of its own gets here
      const m = f.meta, w = m.w, h = m.h;
      const left = Math.round(lot.cx - w / 2), top = lot.bottom - h;
      Object.assign(lot, { left, top, w, h });
      const fp = m.footprint || { x: 0, y: Math.round(h * 0.35), w, h: Math.round(h * 0.65) - 2 };
      lot.depth = top + fp.y + fp.h; // sort at the footprint's front edge so the player shows in front on the steps
      lot.img = this.add.image(left, top, f.key, f.frame).setOrigin(0, 0).setDepth(lot.depth);
      { const fx0 = left + fp.x, fy1 = top + fp.y + fp.h, fx1 = fx0 + fp.w, fy0 = top + Math.round(h * 0.18);
        const d = Math.min(14, Math.max(7, Math.round(h * 0.09)));
        sh.fillStyle(0x0b0c14, 0.22);
        sh.fillPoints([{ x: fx1, y: fy0 }, { x: fx1 + d, y: fy0 + d }, { x: fx1 + d, y: fy1 + d * 0.5 }, { x: fx0 + d, y: fy1 + d * 0.5 }, { x: fx0, y: fy1 }, { x: fx1, y: fy1 }], true);
        sh.fillStyle(0x0b0c14, 0.12);
        sh.fillRect(fx0 + 2, fy1, fp.w + d - 2, 2); }
      // only the ground base blocks: you can walk round the back of the building (world/occlude.js)
      lot.base = groundBase({ x: left + fp.x, y: top + fp.y, w: fp.w, h: fp.h });
      this.addStatic(lot.base.x, lot.base.y, lot.base.w, lot.base.h);
      lot.door = m.door ? { x: left + m.door.x, y: top + m.door.y } : { x: lot.cx, y: lot.bottom - 2 };
      lot.stand = { x: lot.door.x, y: Math.max(lot.door.y, top + fp.y + fp.h) + 10 };
      const lit = m.windows_lit && frame('buildings', m.windows_lit);
      if (lit) lot.lit = behindPeople(this, this.add.image(left, top, lit.key, lit.frame).setOrigin(0, 0).setAlpha(0), lot.depth + 0.15);
      // the door as drawn: the doorway opens there, which is up the steps on the bank and the law firm
      lot.opening = doorOpening(m, left, top, lot.door);
      const op = lot.opening;
      lot.doorFx = this.add.image(op.x + op.w / 2, op.y + op.h, 'fx_door').setOrigin(0.5, 1).setDepth(lot.depth + 0.3).setVisible(false);
      lot.ds = [Math.max(4, op.w - 2) / 14, Math.max(6, op.h - 1) / 20];
      lot.doorFx.setScale(lot.ds[0], lot.ds[1]);
      if (lot.kind === 'company') this.makeSign(lot, lot.company.company, verticalColor(lot.company.vertical));
      if (lot.kind === 'hq') this.makeSign(lot, 'Forward Deployed', '#f08a4b');
      if (lot.kind === 'learn') this.makeSign(lot, 'Learning Center', LEARN_COLOR);
      this.occ.add({ id: lot.id || lot.kind, rect: { x: left, y: top, w, h }, front: lot.depth, parts: () => [lot.img, lot.sign, lot.badge] });
      this.lots.push(lot);
    }
  }
  // A 3D building (world/bld3d.js): its pieces, its own footprint as the thing you bump into, its door up the steps.
  standVolume(lot, f) {
    const m = f.meta, left = Math.round(lot.cx - m.w / 2), top = lot.bottom - m.h;
    Object.assign(lot, { left, top, w: m.w, h: m.h, vol: true });
    const b = standBuilding(this, f.frame.split('|')[0], left, top, { nightDepth: NIGHT_DEPTH });
    lot.art = f.frame.split('|')[0]; lot.parts = b.parts; lot.img = b.parts[0]; lot.litParts = b.lit; lot.snowParts = b.snow; lot.spill = b.spill;
    lot.rise = f.meta.door.y - f.meta.sill.y; lot.sill = { x: left + m.sill.x, y: top + m.sill.y };
    lot.depth = lot.sill.y - 1;
    lot.solid = b.rects;
    for (const r of b.rects) this.addStatic(r.x, r.y, r.w, r.h);
    const fp = m.footprint; lot.base = { x: left + fp.x, y: top + fp.y, w: fp.w, h: fp.h };
    lot.door = { x: left + m.door.x, y: lot.bottom };
    lot.stand = { x: lot.door.x, y: lot.bottom + 10 };
    lot.opening = { x: left + m.opening.x, y: top + m.opening.y, w: m.opening.w, h: m.opening.h };
    const op = lot.opening;
    lot.doorFx = this.add.image(op.x + op.w / 2, op.y + op.h, 'fx_door').setOrigin(0.5, 1).setDepth(lot.depth + 0.3).setVisible(false);
    lot.ds = [Math.max(4, op.w - 1) / 14, Math.max(6, op.h - 1) / 20];
    lot.doorFx.setScale(lot.ds[0], lot.ds[1]);
    if (m.sign) { lot.signBox = { x: left + m.sign.x, y: top + m.sign.y, w: m.sign.w, h: m.sign.h }; lot.signTop = lot.signBox.y - 2; }
    else lot.signTop = op.y - 8;
    this.sunShade.add(m.cast, left, top + m.base);
    this.flourishes.push(...addFlourishes(this, f.frame.split('|')[0], left, top, Math.max(...b.parts.map(p => p.depth)), lot));
    this.occ.add({ id: lot.id || lot.kind, rect: { x: left, y: top, w: m.w, h: m.h }, front: top + fp.y + 4, parts: () => [...lot.parts, ...lot.snowParts, lot.badge], covers: (x, y) => onBuilding(this, lot.art, x - left, y - top) });
    this.lots.push(lot);
  }
  makeSign(lot, name, accent = '#f2c14e') {
    // The sign is painted onto the blank plate the building art leaves for it: same size, same face colour, one
    // line of the brand name, so it never spills over windows, columns or the roofline. Art without a plate gets a
    // small hanging board over the door. The full name shows in the door bubble and on the map.
    const m = lot.facade;
    const plate = m?.sign && m.sign.w ? m.sign : null;
    let bw = plate ? plate.w : Math.min(lot.w - 14, 64); const bh = plate ? plate.h : 9;
    const face = plate?.face || '#23243a', ink = plate?.text || '#f4f1e8';
    let label = signName(name, bw - 2).toUpperCase();
    // a one-word brand a little longer than the plate gets a board a few pixels wider, never a clipped word
    const first = String(name).split(/\s+/)[0].toUpperCase();
    let wide = false;
    if (label.length < first.length && first.startsWith(label)) { label = first; bw = textWidth(first) + 4; wide = true; }
    const key = 'sign_' + (lot.id || lot.style) + '_' + lot.img.frame.name + '_' + hashStr(label);
    if (!this.textures.exists(key)) {
      const [c, ctx] = makeCanvas(bw, bh);
      ctx.fillStyle = face; ctx.fillRect(0, 0, bw, bh);
      if (wide) { ctx.fillStyle = 'rgba(11,12,20,0.55)'; ctx.fillRect(0, 0, bw, 1); ctx.fillRect(0, bh - 1, bw, 1); ctx.fillRect(0, 0, 1, bh); ctx.fillRect(bw - 1, 0, 1, bh); }
      if (!plate) { ctx.fillStyle = '#0b0c14'; ctx.strokeRect(0.5, 0.5, bw - 1, bh - 1); ctx.fillStyle = accent; ctx.fillRect(1, bh - 2, bw - 2, 1); }
      const tx = Math.round((bw - textWidth(label)) / 2), ty = Math.max(1, Math.floor((bh - 5) / 2) - (plate ? 0 : 1));
      const shade = isLight(face) ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.5)';
      drawText(ctx, label, tx, ty + 1, shade);
      drawText(ctx, label, tx, ty, ink);
      this.textures.addCanvas(key, c);
    }
    const left = plate ? lot.left + plate.x + Math.floor((plate.w - bw) / 2) : Math.round(lot.door.x - bw / 2);
    const top = plate ? lot.top + plate.y : lot.door.y - 40;
    lot.sign = this.add.image(left, top, key).setOrigin(0, 0).setDepth(lot.depth + 0.4);
    lot.signBox = { x: left, y: top, w: bw, h: bh };
    lot.signTop = top - 2;
  }
  // ------------------------------------------------------------------ edges and side zones
  // Every promenade runs off the map through a clear gateway. Paint where each one leads on the paving there
  // (no props, so nothing to collide), and stand a map sign by HQ that opens the World Map.
  buildEdges() {
    const ends = this.city.ends;
    this.edgeEnds = ends;
    for (const e of ends) {
      const z = this.zoneOfEnd(e); if (!z) continue;
      const key = `edge_${z.id}`;
      const label = z.short;
      if (!this.textures.exists(key)) {
        const w = Math.max(textWidth(label), 9) + 6, h = 16;
        const [c, ctx] = artCanvas(w, h); ctx.scale(2, 2);
        const ink = z.open ? 'rgba(244,241,232,0.85)' : 'rgba(244,241,232,0.45)';
        // a chunky arrow, then the zone's name, painted on the paving
        const ax = Math.floor(w / 2);
        ctx.fillStyle = ink;
        const tri = (pts) => { ctx.beginPath(); ctx.moveTo(...pts[0]); for (const q of pts.slice(1)) ctx.lineTo(...q); ctx.closePath(); ctx.fill(); };
        if (e.dir === 'north') tri([[ax, 0], [ax + 5, 4.5], [ax + 5, 7], [ax, 2.5], [ax - 5, 7], [ax - 5, 4.5]]);
        if (e.dir === 'south') tri([[ax, 7], [ax + 5, 2.5], [ax + 5, 0], [ax, 4.5], [ax - 5, 0], [ax - 5, 2.5]]);
        if (e.dir === 'west') tri([[ax - 4, 3.5], [ax, 0], [ax + 3, 0], [ax - 1, 3.5], [ax + 3, 7], [ax, 7]]);
        if (e.dir === 'east') tri([[ax + 4, 3.5], [ax, 0], [ax - 3, 0], [ax + 1, 3.5], [ax - 3, 7], [ax, 7]]);
        drawText(ctx, label, Math.floor((w - textWidth(label)) / 2), 9, ink);
        ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = 'rgba(0,0,0,0.7)';     // feet have worn it
        for (let k = 0; k < w * 2.2; k++) { const r = hash2(k, w); ctx.fillRect((r % (w * 2)) / 2, ((r >> 9) % (h * 2)) / 2, k % 3 ? 0.5 : 1, 0.5); }
        ctx.globalCompositeOperation = 'source-over';
        addArt(this.textures, key, c, 2);
      }
      this.add.image(Math.round(e.x * T), Math.round(e.y * T), key).setOrigin(0.5).setDepth(-9);
    }
    this.buildMapSign();
    this.buildTramSpots();
  }
  // The zone an end of the roads leads to: named on the end (Harbor Park's west end leads to the Docks), else the
  // zone that lies that way from the city.
  zoneOfEnd(e) { return e?.zone ? zoneById(e.zone) : zoneByDir(e?.dir); }
  // The tram stops you can ride from. The two loops are one network: the stop where the Harbor Park line meets this
  // place's loop (ride: you arrive there from the other place) and, in the city, every other stop on the loop
  // (through: the tram runs round to Harbor Junction and on down the line). You stand anywhere on the platform
  // (or just off it) to get the bubble.
  buildTramSpots() {
    const ride = PLACES[this.place].tramStop;
    for (const st of this.city.tramStops || []) {
      const pf = st.platform;
      const x = st.shelter.x, y = st.shelter.y;
      this.tramSpots.push({ kind: 'tram', id: 'tram_' + st.id, stop: st, ride: st.id === ride, through: st.id !== ride && !!this.city.tram.branch, rect: { x0: pf.x0 - 1, x1: pf.x1 + 1, y0: pf.y0 - 1, y1: pf.y1 + 1 },
        door: { x, y: y + 2 }, stand: { x, y: y + 12 }, signTop: y - 34 });
    }
  }
  buildMapSign() {
    const hq = this.lots.find(l => l.kind === 'hq'); if (!hq) return;
    const key = 'map_sign';
    if (!this.textures.exists(key)) {
      const w = 22, h = 28, [c, ctx] = artCanvas(w, h); ctx.scale(2, 2);
      const B = (col, x, y, bw, bh) => { ctx.fillStyle = col; ctx.fillRect(x, y, bw, bh); };
      B('rgba(11,12,20,0.26)', 2, 26.5, 19, 1.5);
      for (const x of [4, 15.5]) { B('#653c30', x, 17, 2.5, 10.5); B('#c0834f', x, 17, 1, 10.5); B('#3d2326', x + 2, 17, 0.5, 10.5); }   // posts
      B('#0b0c14', 0, 0, w, 19); B('#935a3c', 0.5, 0.5, w - 1, 18); B('#e2ad74', 0.5, 0.5, w - 1, 0.5); B('#653c30', 0.5, 17.5, w - 1, 1);  // the frame
      B('#c1653a', 1.5, 1.5, w - 3, 6); B('#e88e5a', 1.5, 1.5, w - 3, 0.5); B('#f3e6c4', 1.5, 7.5, w - 3, 9.5);
      drawText(ctx, 'MAP', 5, 1, '#fff6e4');
      B('#8fc06a', 2, 8, 4.5, 3); B('#8fc06a', 15, 13, 5, 3.5); B('#79b6dc', 2, 14, 4, 2.5); B('#a8d6ee', 2, 14, 4, 0.5);                        // lawns, the water
      B('#fffaf0', 1.5, 11.5, 19, 1); B('#fffaf0', 7, 7.5, 1, 9.5); B('#fffaf0', 14, 7.5, 1, 9.5); B('#b9a37c', 1.5, 12.5, 19, 0.5);                // the streets
      for (const [x, y, col] of [[8.5, 8.5, '#e8a05a'], [11, 8.5, '#c86b52'], [9, 13.5, '#7f97c8'], [16, 8.5, '#c86b52'], [18, 9, '#7f97c8']]) { B(col, x, y, 2, 2); B('#ffffff', x, y, 2, 0.5); }
      B('#c43a34', 11, 13, 2, 2); B('#ff9a86', 11, 13, 1, 0.5); B('#7a1f22', 11.5, 15, 1, 1);                                                      // you are here
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; for (let k = 0; k < 6; k++) ctx.fillRect(17 - k, 8 + k, 1.5, 0.5);
      addArt(this.textures, key, c, 2);
    }
    const g = this.city.ground;
    const clear = (x, y) => {
      for (const [px, py] of [[x - 9, y - 2], [x + 9, y - 2], [x, y + 8]]) {
        const n = g[Math.floor(py / T)]?.[Math.floor(px / T)];
        if (!n || n.startsWith('road') || n.startsWith('crosswalk') || SOLID_TILES.has(n)) return false;
      }
      for (const p of this.city.props) if (Math.abs(p.x - x) < 22 && Math.abs(p.y - y) < 20) return false;
      for (const r of this.blockRects) if (x + 12 > r.x && x - 12 < r.x + r.w && y + 10 > r.y && y - 22 < r.y + r.h) return false;
      for (const l of this.lots) if (l.stand && Math.abs(l.stand.x - x) < 20 && Math.abs(l.stand.y - y) < 18) return false;
      return true;
    };
    const cands = [[40, 20], [-40, 20], [44, 34], [-44, 34], [56, 18], [-56, 18], [30, 46], [-30, 46], [64, 40], [-64, 40], [80, 24], [-80, 24]];
    let at = null;
    for (const [dx, dy] of cands) { const x = Math.round(hq.stand.x + dx), y = Math.round(hq.stand.y + dy); if (clear(x, y)) { at = { x, y }; break; } }
    if (!at) { console.warn('[world] no clear spot for the map sign'); return; }
    this.add.image(at.x, at.y, key).setOrigin(0.5, 1).setDepth(at.y);
    this.addStatic(at.x - 9, at.y - 4, 18, 4);
    this.mapSign = { kind: 'mapsign', id: 'mapsign', door: { x: at.x, y: at.y + 2 }, stand: { x: at.x, y: at.y + 12 }, signTop: at.y - 30 };
  }
  // Walking off a road end: the open zone takes you in; the others say they're still being built.
  checkEdges(dt) {
    this.edgeCool = Math.max(0, (this.edgeCool || 0) - dt);
    if (this.edgeCool > 0 || world.paused) return;
    const p = this.player, v = p.body.velocity;
    let dir = null;
    if (p.y < 22 && v.y < -4) dir = 'north';
    else if (p.y > H * T - 4 && v.y > 4) dir = 'south';
    else if (p.x < 10 && v.x < -4) dir = 'west';
    else if (p.x > W * T - 10 && v.x > 4) dir = 'east';
    if (!dir) return;
    // you leave only where a way out meets the edge (world/edges.js pairs each with one way in on the other map)
    const along = dir === 'north' || dir === 'south' ? p.x / T : (p.y - 3) / T;
    const end = (this.edgeEnds || []).find(e => e.dir === dir && Math.abs(along - (dir === 'north' || dir === 'south' ? e.x : e.y)) <= 2.5);
    if (!end) return;
    const z = end ? this.zoneOfEnd(end) : zoneByDir(dir); if (!z) return;
    if (z.open) { this.enterZone(z, dir); return; }
    this.edgeCool = 3;
    sfx('blip');
    world.hud?.toast(`${z.name} is still being built. The map sign by HQ shows what's coming.`, 3200);
    const push = { north: [0, 14], south: [0, -14], west: [14, 0], east: [-14, 0] }[dir];
    this.cancelPath();
    p.body.reset(p.x + push[0], p.y + push[1]);
  }
  enterZone(z, dir) {
    if (this.state !== 'city') return;
    const p = this.player;
    this.state = 'zone'; world.mode = 'transition';
    this.cancelPath(); world.hud?.hidePrompt(); world.hud?.setArrow(null);
    p.body.setVelocity(0, 0);
    this.zoneExit = { id: z.id, x: p.x, y: p.y };
    const back = this.zoneLanding(z, p.x, p.y);
    store.set(POS_KEY, { x: back.x, y: back.y, facing: back.facing, place: this.place });
    sfx('whoosh');
    // from: which place you left, and where along the edge (the Docks puts you on its east edge at the same row)
    bus.emit('zone:enter', { id: z.id, from: this.place, y: dir === 'west' || dir === 'east' ? p.y : undefined });
  }
  // Where you land coming back from a zone: on the road just inside the edge you left by, on a tile you can stand on.
  zoneLanding(z, x, y) {
    const end = (this.edgeEnds || []).find(e => this.zoneOfEnd(e)?.id === z.id);
    const dir = end?.dir || z.dir;
    const ok = (a, b) => this.grid ? this.grid.walkable(a, b) : true;
    const ns = dir === 'north' || dir === 'south';
    if (ns && x == null) x = end ? end.x * T : W * T / 2;
    if (!ns && y == null) y = end ? end.y * T : H * T / 2;
    if (!ns && end?.y0 != null) y = Math.max(end.y0 * T + 4, Math.min((end.y1 + 1) * T - 2, y)); // stay on the way in
    let tx = ns ? Math.floor(x / T) : (dir === 'east' ? W - 4 : 3), ty = ns ? (dir === 'north' ? 3 : H - 4) : Math.floor(y / T);
    for (let r = 0; r < 6 && !ok(tx, ty); r++) {
      if (ns) { if (ok(tx - r, ty)) { tx -= r; break; } if (ok(tx + r, ty)) { tx += r; break; } }
      else { if (ok(tx, ty - r)) { ty -= r; break; } if (ok(tx, ty + r)) { ty += r; break; } }
    }
    const facing = { north: 'down', south: 'up', east: 'left', west: 'right' }[dir];
    return { x: tx * T + 8, y: ty * T + 10, facing };
  }
  // Back from a zone. opts.to names the place the zone let you out into (the Docks has a way to each); when that
  // is not the place built now, the scene restarts in it and the promise settles once you stand there.
  arriveFromZone(id, opts = {}) {
    const p = this.player; if (!p) return;
    const to = opts.to === 'park' || opts.to === 'city' ? opts.to : 'city';
    if (to !== this.place) return this.switchPlace(to, { zone: id, y: opts.y });
    const z = zoneById(id) || zoneById('spire');
    const same = this.zoneExit?.id === z.id;
    const back = this.zoneLanding(z, opts.y == null && same ? this.zoneExit.x : null, opts.y != null ? opts.y : same ? this.zoneExit.y : null);
    this.tweens.killTweensOf(p); p.setAlpha(1);
    p.body.reset(back.x, back.y);
    this.facing = back.facing; p.play(`${this.pkey}_idle_${back.facing}`, true);
    this.cameras.main.centerOn(p.x, p.y);
    this.input.keyboard.resetKeys();
    this.state = 'city'; world.mode = 'city';
    this.edgeCool = 1;
    this.refreshProgress();
  }
  // Build the other place and stand in it. arrive: { tram } off the tram at its stop, { zone, y } in from a zone's
  // edge, { hq } at HQ's door, { door: id } at a company's door. Settles when the new place is built.
  switchPlace(place, arrive = {}) {
    if (place !== 'park' && place !== 'city') return Promise.resolve();
    this.cancelPath?.();
    clearTimeout(this._enterTimer);
    return Promise.all([allArt(this.textures), loadGround(this.textures, place)]).then(() => new Promise((res) => {
      this.events.once('create', () => res());
      this.scene.restart({ place, arrive });
    }));
  }
  // Where to stand when the scene starts: as arrived, else where the save says, else outside HQ (or the park's stop).
  startSpot() {
    const a = this.arriveBy;
    const lot = (pred) => this.lots.find(pred);
    if (a?.tram) { const s = this.tramSpots.find(t => t.ride); if (s) return this.platformSpot(s); }
    if (a?.zone) { const z = zoneById(a.zone); if (z) return this.zoneLanding(z, null, a.y ?? null); }
    if (a?.door) { const l = lot(l => l.id === a.door); if (l) return { x: l.stand.x, y: l.stand.y + 4, facing: 'down' }; }
    if (a?.hq) { const l = lot(l => l.kind === 'hq'); if (l) return { x: l.stand.x, y: l.stand.y + 6, facing: 'down' }; }
    const hq = lot(l => l.kind === 'hq'), s = this.tramSpots.find(t => t.ride);
    const home = hq ? { x: hq.stand.x, y: hq.stand.y + 6, facing: 'down' } : s ? this.platformSpot(s) : { x: W * T / 2, y: H * T / 2, facing: 'down' };
    // the map may have changed since the save: wherever it says, you can walk from there
    const saved = !a && this.savedPosition(), tile = (p) => [Math.floor(p.x / T), Math.floor((p.y - 3) / T)];
    return saved && (!this.grid || astar(this.grid, ...tile(saved), ...tile(home))) ? saved : home;
  }
  // A walkable point on a stop's platform, beside its shelter, facing the rails.
  platformSpot(spot) {
    const st = spot.stop, pf = st.platform;
    // the platform's tiles, then the row (or column) just behind it, away from the rails
    const cands = [], rails = new Set(this.city.tram.rails.map(([x, y]) => y * W + x));
    const bx = st.axis === 'v' ? -st.side : 0, by = st.axis === 'h' ? -st.side : 0;
    for (const [ox, oy] of [[0, 0], [bx, by]]) for (let y = pf.y0; y <= pf.y1; y++) for (let x = pf.x0; x <= pf.x1; x++) if (!rails.has((y + oy) * W + x + ox)) cands.push([x + ox, y + oy]);
    const sx = Math.floor(st.shelter.x / T), sy = Math.floor(st.shelter.y / T);
    cands.sort((a, b) => Math.abs(a[0] - sx) + Math.abs(a[1] - sy) - (Math.abs(b[0] - sx) + Math.abs(b[1] - sy))); // stable: the platform first
    const ok = cands.find(([x, y]) => this.grid.walkable(x, y) && (Math.abs(x - sx) + Math.abs(y - sy)) >= 2) || cands.find(([x, y]) => this.grid.walkable(x, y));
    const [x, y] = ok || this.grid.nearestWalkable(sx, sy, 4) || [sx, sy];
    const facing = st.axis === 'h' ? (st.side > 0 ? 'down' : 'up') : (st.side > 0 ? 'right' : 'left');
    return { x: x * T + 8, y: y * T + 11, facing };
  }

  buildProps() {
    const fountainFrames = [];
    this.stopLit = []; this.stopSnow = [];
    for (const p of this.city.props) {
      const f = frame('props', treeFrameName(p.name, p.x, p.y)) || frame('props', p.name); if (!f) continue;
      const m = f.meta; const [ox, oy] = originOf(m);
      let obj;
      if (m.anim && m.anim.length && m.anim.every(n => frame('props', n))) {
        const ak = 'anim_' + p.name;
        if (!this.anims.exists(ak)) this.anims.create({ key: ak, frames: m.anim.map(n => { const ff = frame('props', n); return { key: ff.key, frame: ff.frame }; }), frameRate: 6, repeat: -1 });
        obj = this.add.sprite(p.x, p.y, f.key, f.frame).play(ak);
        fountainFrames.push(obj);
      } else obj = this.add.image(p.x, p.y, f.key, f.frame);
      obj.setOrigin(ox, oy).setDepth(p.y); obj.bend = bendOf(p.name);
      const left = p.x - ox * m.w, top = p.y - oy * m.h;
      if (p.name === 'statue') this.addStatue(p, obj, f, top);
      if (m.collide) this.addStatic(left + m.collide.x, top + m.collide.y, m.collide.w, m.collide.h);
      if (p.lamp) {
        const glow = this.add.image(p.x, top + 4, 'fx_glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(NIGHT_DEPTH + 1).setScale(0.55).setAlpha(0);
        const pool = this.add.image(p.x, p.y - 2, 'fx_glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(NIGHT_DEPTH + 1).setScale(1.3, 0.7).setAlpha(0);
        this.lamps.push({ obj, glow, pool, lit: frame('props', p.name + '_lit', 'lamp_lit'), off: frame('props', p.name, 'lamp') });
      }
      if (p.name === 'tree_seat') { this.addSeatTree(p, obj, top); continue; }
      if (p.name.startsWith('tree')) this.trees.push({ x: p.x, y: top + 10, pine: p.name === 'tree_pine' });
      let parts = [obj];
      for (const o of m.over || []) { // a tram stop's lit panes and its snow lie over it
        const im = this.add.image(left + o.x, top + o.y, f.key, o.frame).setOrigin(0, 0);
        if (o.kind === 'lit') { behindPeople(this, im.setAlpha(0), p.y + 0.15); this.stopLit.push(im); }
        else { im.setDepth(p.y + 0.1).setVisible(false); this.stopSnow.push(im); parts.push(im); }
      }
      if (p.turbine) { const t = addTurbineBlades(this, p, NIGHT_DEPTH); this.turbines = (this.turbines || []).concat(t); parts = [obj, t.blades]; }
      if (TALL_PROPS.has(p.name)) this.occ.add({ id: `${p.name}@${Math.round(p.x)},${Math.round(p.y)}`, kind: 'prop', rect: { x: left, y: p.turbine ? top - 20 : top, w: m.w, h: m.h + (p.turbine ? 20 : 0) }, front: p.y, parts });
    }
    this.fountains = fountainFrames;
    // what grows by itself, and the depth of the woods behind the border trees: nothing here blocks anyone
    startWind(this.game);
    const wild = greenery(this.city); this.wildflowers = wild.filter(p => p.name.startsWith('wild_flowers'));
    for (const p of [...forest(this.city), ...wild]) {
      const f = frame('props', treeFrameName(p.name, p.x, p.y)); if (!f) continue;
      const [ox, oy] = originOf(f.meta); this.add.image(p.x, p.y, f.key, f.frame).setOrigin(ox, oy).setDepth(p.y).bend = bendOf(p.name);
    }
  }
  // The statue on Harbor Park's green: walk up to its plaque and read it, like talking to someone.
  addStatue(p, obj, f, top) {
    const key = 'statue_face', m = f.meta;
    if (!this.textures.exists(key)) { // the bronze head, for the bubble (converse() shows the top half of frame 0)
      const [c, ctx] = artCanvas(18, 36), fr = framePixels(this.textures.getFrame(f.key, f.frame)), k = fr.w / m.w;
      ctx.drawImage(fr.img, fr.x + 15 * k, fr.y + 7 * k, 18 * k, 18 * k, 0, 0, 36, 36);
      addArt(this.textures, key, c).add(0, 0, 0, 0, 18, 36);
    }
    this.statue = { kind: 'statue', id: 'statue', person: { s: obj, key }, door: { x: p.x, y: p.y + 2 }, stand: { x: p.x, y: p.y + 13 }, signTop: top - 2 };
  }
  // A tree-ring square's tree: the round seat's back half and its bed lie on the ground, the tree stands in the bed,
  // and the seat's front half is drawn over the trunk. Only the tree turns see-through when you walk behind it; the
  // seat stays put on the ground.
  addSeatTree(p, back, top) {
    const cy = p.y - 8; // the bed's middle (tools/art/furniture.py: the seat's centre is 8 px above its feet)
    back.setDepth(cy - 7);
    const tf = frame('props', treeFrameName('tree_round', p.x, p.y)) || frame('props', 'tree_round');
    let tree = null;
    if (tf) {
      const [tx, ty] = originOf(tf.meta);
      tree = this.add.image(p.x, cy + 1, tf.key, tf.frame).setOrigin(tx, ty).setDepth(cy + 1); tree.bend = bendOf('tree_round');
      const ttop = cy + 1 - ty * tf.meta.h;
      this.trees.push({ x: p.x, y: ttop + 10, pine: false });
      this.occ.add({ id: `tree_seat@${Math.round(p.x)},${Math.round(p.y)}`, kind: 'prop', rect: { x: p.x - tx * tf.meta.w, y: ttop, w: tf.meta.w, h: tf.meta.h - 10 }, front: cy + 1, parts: [tree] });
    }
    const ff = frame('props', 'tree_seat_front');
    if (ff) { const [fx, fy] = originOf(ff.meta); this.add.image(p.x, p.y, ff.key, ff.frame).setOrigin(fx, fy).setDepth(p.y); }
    this.seatTrees = (this.seatTrees || []).concat([{ back, tree }]);
  }
  buildDistrictSigns() {
    for (const d of this.city.districts || []) {
      const label = d.name.toUpperCase();
      const key = 'district_' + hashStr(label) + (currentSeason() === 'winter' ? '_w' : '');
      signpost(this.textures, key, label, d.color, { snow: currentSeason() === 'winter' });
      const x = d.x * T + 8, y = d.y * T + 14;
      this.add.image(x, y, key).setOrigin(0.5, 1).setDepth(y);
      this.addStatic(x - 2, y - 4, 4, 4);
    }
  }
  buildGrid() {
    const grid = new Grid(W, H);
    const g = this.city.ground;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const n = g[y][x];
      let c = 2;
      if (SOLID_TILES.has(n)) c = 0;
      else if (n.startsWith('road')) c = 5;
      else if (n.startsWith('sidewalk') || n.startsWith('crosswalk') || n.startsWith('plaza') || n === 'path' || n === 'floor_wood') c = 1;
      else if (n === 'grass_dark') c = 3;
      grid.set(x, y, c);
    }
    for (const r of this.blockRects) {
      const x0 = Math.floor((r.x - 3) / T), x1 = Math.floor((r.x + r.w + 3) / T), y0 = Math.floor((r.y - 2) / T), y1 = Math.floor((r.y + r.h + 4) / T);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const cx = x * T + 8, cy = y * T + 10;
        if (cx > r.x - 5 && cx < r.x + r.w + 5 && cy > r.y - 3 && cy < r.y + r.h + 5) grid.set(x, y, 0);
      }
    }
    for (const lot of this.lots) { const tx = Math.floor(lot.stand.x / T), ty = Math.floor(lot.stand.y / T); if (grid.inside(tx, ty) && !grid.walkable(tx, ty)) grid.set(tx, ty, 1); }
    // the rails are walkable, but routes prefer the walking lanes beside them
    for (const [x, y] of this.city.tram.rails) if (grid.walkable(x, y)) grid.set(x, y, 2);
    for (const [x, y] of this.city.tram.cut || []) grid.set(x, y, 0); // the tram's own cutting at the edge (world/edges.js)
    this.grid = grid;
    this.pedMask = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const n = g[y][x];
      if ((n.startsWith('sidewalk') || n.startsWith('crosswalk') || n.startsWith('plaza') || n === 'path' || n === 'floor_wood') && grid.walkable(x, y)) this.pedMask[y * W + x] = 1;
    }
  }
  buildPlayer() {
    const key = ensurePlayer(this);
    const { x: sx, y: sy, facing: face } = this.startSpot();
    const p = this.physics.add.sprite(sx, sy, key, 0).setOrigin(0.5, 1);
    fitFeet(p);
    p.setCollideWorldBounds(true);
    p.play(`${key}_idle_${face}`);
    this.player = p; this.pkey = key; this.facing = face;
    const onHide = () => { if (this.player?.active && this.state === 'city') this.savePosition(); };
    window.addEventListener('pagehide', onHide);
    this.events.once('shutdown', () => window.removeEventListener('pagehide', onHide));
    this.physics.add.collider(p, this.colliders);
    this.physics.add.collider(p, this.layer);
    this.stepDist = 0;
    this.dust = this.add.particles(0, 0, 'fx_dust', { lifespan: 380, speed: { min: 4, max: 14 }, angle: { min: 200, max: 340 }, scale: { start: 1, end: 0.2 }, alpha: { start: 0.65, end: 0 }, emitting: false });
    this.dust.setDepth(5);
    // path trail + target marker
    this.trail = []; for (let i = 0; i < 48; i++) this.trail.push(this.add.image(0, 0, 'fx_trail').setVisible(false).setDepth(2).setTint(0xf2c14e).setAlpha(0.75));
    this.target = this.add.graphics().setDepth(3).setVisible(false);
    this.target.lineStyle(1, 0x0b0c14, 1).strokeRect(-5, -3, 10, 6).lineStyle(1, 0xf2c14e, 1).strokeRect(-4, -2, 8, 4);
    this.path = null;
  }
  // The profile's look changed: swap the player's texture and keep whatever they were doing.
  restylePlayer() {
    const p = this.player; if (!p || !p.active) return;
    const key = ensurePlayer(this); if (key === this.pkey) return;
    const walking = p.anims && p.anims.currentAnim && /_walk_/.test(p.anims.currentAnim.key);
    this.pkey = key; p.setTexture(key, 0); fitFeet(p); p.play(`${key}_${walking ? 'walk' : 'idle'}_${this.facing || 'down'}`, true);
  }
  buildCamera() {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, W * T, H * T);
    crispCamera(cam); cullOffscreen(this, cam); nightGlow(this, NIGHT_DEPTH, cam);
    this.onResize();
    cam.startFollow(this.player, true, 0.12, 0.12, 0, 30);
    cam.centerOn(this.player.x, this.player.y);
    this.scale.on('resize', this.onResize, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.onResize, this));
  }
  onResize() {
    const cam = this.cameras.main, by = this.zoomSteps || 0;
    // Drawn at one canvas pixel per art pixel, the street comes nearer by making the canvas smaller, not the zoom bigger.
    if (isLite(this.game)) {
      if (this.sys.isSleeping()) return; // inside a building the room sets the size; onWake sees to the street
      const was = world.closeUp; world.closeUp = by ? (w, h) => cssZoom(w, h) + by : null;
      if (by || was) fitView(this.game);
      cam.setSize(this.scale.gameSize.width, this.scale.gameSize.height); cam.setZoom(chooseZoom(0, 0, 'city')); cam.setDeadzone(28, 18); return;
    }
    const { width, height } = this.scale.gameSize;
    cam.setSize(width, height);
    const base = chooseZoom(width, height, 'city'), step = base % 2 ? 1 : 2; // stay on even zooms where the view does (density.js)
    cam.setZoom(Math.max(step, base + step * by));
    cam.setDeadzone(Math.round(28), Math.round(18));
  }
  buildInput() {
    const KC = Phaser.Input.Keyboard.KeyCodes;
    const kb = this.input.keyboard;
    this.keys = kb.addKeys({ up: KC.UP, down: KC.DOWN, left: KC.LEFT, right: KC.RIGHT, w: KC.W, a: KC.A, s: KC.S, d: KC.D, shift: KC.SHIFT }, false);
    kb.clearCaptures();
    const onKey = (e) => {
      // Stuck on the way through a door: Esc still opens the game menu, whose Back to HQ always gets you out.
      if (world.mode === 'transition' && e.key === 'Escape' && !isTyping(e.target) && this.stuckInDoor()) { e.preventDefault(); world.hud?.gameMenu?.open(); return; }
      if (world.mode !== 'city' || isTyping(e.target)) return;
      if (world.paused && !world.hud?.gameMenu?.isOpen) world.paused = false; // a pause with no menu showing is left over
      if (world.paused || keysTaken()) return; // the game menu, the full map or a sheet is open and handles its own keys
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (e.repeat || !this.sys.isActive() || e.ctrlKey || e.metaKey || e.altKey) return;
      // one-shot keys are read from DOM events so a very quick tap is never missed
      const k = e.key.toLowerCase();
      if (['+', '=', '-', '0'].includes(k)) {
        this.zoomSteps = k === '0' ? 0 : Phaser.Math.Clamp((this.zoomSteps || 0) + (k === '-' ? -1 : 1), -1, 1);
        this.onResize();
        return;
      }
      if (k === 'e' || ((k === ' ' || k === 'enter') && !onControl(e))) this.interact();
      else if (k === 'm') world.hud?.gameMenu ? world.hud.gameMenu.openMap(false) : world.hud?.toggleMap();
      else if (k === 'escape' && !e.defaultPrevented && !document.body.classList.contains('rd-sheet-open')) world.hud?.gameMenu ? world.hud.gameMenu.toggle() : bus.emit('hud:menu', {});
      else if (k === 'n') bus.emit('hud:notes', {});
      else if (k === 'r') { world.rain = !this.rainOn; this.refreshWeather(); }
    };
    window.addEventListener('keydown', onKey);
    this.events.once('shutdown', () => window.removeEventListener('keydown', onKey));
    this.input.on('pointerdown', (p) => { this.down = { x: p.x, y: p.y, t: p.downTime }; });
    this.input.on('pointerup', (p) => {
      if (world.hud?.speech?.tookTap() || !this.down || this.state !== 'city' || world.paused || keysTaken()) { this.down = null; return; }
      const moved = Math.hypot(p.x - this.down.x, p.y - this.down.y);
      if (moved < 12 * world.px && p.upTime - this.down.t < 450) this.tapMove(p.worldX, p.worldY);
      this.down = null;
    });
  }
  buildAmbience() {
    this.night = nightLight(this, NIGHT_DEPTH, { x: 0, y: 0, w: W * T, h: H * T });
    this.paintNight();
    this.buildWater();
    this.rainZone = new Phaser.Geom.Rectangle(0, 0, 100, 10);
    this.rain = this.add.particles(0, 0, 'fx_rain', {
      emitZone: { type: 'random', source: this.rainZone }, speedY: { min: 250, max: 320 }, speedX: { min: -50, max: -35 },
      lifespan: 1400, quantity: 3, frequency: 22, alpha: { start: 0.95, end: 0.6 }, emitting: false,
    }).setDepth(NIGHT_DEPTH + 3);
    // where drops land: small crowns that open into rings, on the ground under everyone's feet
    this.splash = Array.from({ length: 26 }, (_, i) => { const im = this.add.image(0, 0, 'fx_splash0').setDepth(-3).setVisible(false); im.t = i * 0.037; return im; });
    // snow: slow flakes in two sizes that drift and fade in and out anywhere in view (they fall too slowly to come
    // only from the top: walking south would outrun them); the heavy kind falls faster and thicker
    this.snowZone = new Phaser.Geom.Rectangle(0, 0, 100, 100);
    this.snow = this.add.particles(0, 0, 'fx_snow', {
      frame: ['small', 'small', 'big'], emitZone: { type: 'random', source: this.snowZone }, speedY: { min: 14, max: 30 }, speedX: { min: -10, max: 6 },
      accelerationX: { min: -3, max: 3 }, lifespan: 5000, quantity: 2, frequency: 50,
      alpha: { values: [0, 0.95, 0.95, 0.9, 0], interpolation: 'linear' }, emitting: false,
    }).setDepth(NIGHT_DEPTH + 3);
    // light fog: a pale veil under the night tint
    this.fog = this.add.image(0, 0, 'fx_white').setOrigin(0, 0).setDepth(NIGHT_DEPTH - 0.5).setTint(0xdfe3ec).setAlpha(0.24).setVisible(false);
    this.leaves = this.add.particles(0, 0, 'fx_leaf', {
      speedX: { min: -14, max: 14 }, speedY: { min: 4, max: 14 }, gravityY: 6, lifespan: 3400, rotate: { min: 0, max: 360 },
      alpha: { start: 1, end: 0 }, emitting: false,
    }).setDepth(NIGHT_DEPTH - 1);
    this.birds = [0, 1, 2].map(() => this.add.image(-50, -50, 'fx_bird').setDepth(NIGHT_DEPTH - 1).setVisible(false));
    this.birdT = 6000; this.leafT = 0; this.darkT = 0; this.clockT = 0; this.miniT = 0;
    this.refreshWeather();
  }
  // The season's art and the day's weather (seasons.js). Runs at start, on a Settings change and on R; the art swap
  // only does work when the season actually changes.
  refreshWeather() {
    const season = currentSeason();
    // another season's street is a picture to fetch first; everything changes together once it is here
    if (this.groundSeason !== season && groundWaits(this.textures, this.place, season)) { loadGround(this.textures, this.place, season).then(() => { if (this.sys.isActive() || this.sys.isSleeping()) this.refreshWeather(); }); return; }
    applySeasonArt(season, isHoliday(season));
    if (this.place === 'park') applyParkSeason(this, season);
    if (this.groundSeason !== season) { this.buildStreetArt(); if (this.night) this.buildWater(); }
    const wx = currentWeather(season);
    for (const lot of this.lots) for (const p of lot.snowParts || []) p.setVisible(season === 'winter');
    for (const p of this.stopSnow) p.setVisible(season === 'winter');
    this.season = season; this.weather = wx;
    this.rainOn = wx.kind === 'rain'; this.snowOn = wx.kind === 'snow'; this.fogOn = wx.kind === 'fog';
    world.season = season; world.weatherNow = wx.kind + (wx.heavy ? ' heavy' : '');
    this.rain?.setFrequency(wx.heavy ? 16 : 22, wx.heavy ? 5 : 3);
    if (this.snow) { this.snow.setFrequency(wx.heavy ? 30 : 50, wx.heavy ? 3 : 2); this.snow.speedY = wx.heavy ? { min: 28, max: 52 } : { min: 14, max: 30 }; this.snow.lifespan = wx.heavy ? 3500 : 5000; }
    if (!this.rainOn) this.rain?.stop();
    if (!this.snowOn) this.snow?.stop();
    this.fog?.setVisible(this.fogOn).setAlpha(wx.heavy ? 0.36 : 0.28);
    for (const f of this.fountains || []) { if (season === 'winter') f.anims.pause(); else f.anims.resume(); }
    this.clockT = 0;
    if (this.night) { this.paintNight(); this.updateDarkness(true); }
    if (this.miniSeason && this.miniSeason !== season) this.buildMinimap();
  }
  // The small map and the full City Map share this base; it follows the season (minimap-colors.js) and is rebuilt
  // when the season changes, so the map matches the street.
  buildMinimap() {
    const S = 2;
    const season = this.season || currentSeason();
    const [c, ctx] = makeCanvas(W * S, H * S);
    const g = this.city.ground;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      ctx.fillStyle = minimapColour(g[y][x], season); ctx.fillRect(x * S, y * S, S, S);
      const f = minimapFleck(g[y][x], season, x, y);
      if (f) { ctx.fillStyle = f; ctx.fillRect(x * S + (x + y) % 2, y * S + (x * 3 + y) % 2, 1, 1); }
    }
    // the tram's loop and its stops
    ctx.fillStyle = '#6a6470'; for (const [x, y] of this.city.tram.rails) ctx.fillRect(x * S, y * S, S, S);
    ctx.fillStyle = '#2f6f5a'; for (const s of this.city.tramStops) ctx.fillRect(s.x * S - 1, s.y * S - 1, S + 2, S + 2);
    for (const lot of this.lots) {
      const bx = Math.round(lot.left / T * S), by = Math.round((lot.top + lot.h * 0.3) / T * S), bw = Math.round(lot.w / T * S), bh = Math.round(lot.h * 0.7 / T * S);
      ctx.fillStyle = '#0b0c14'; ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = lot.kind === 'company' ? verticalColor(lot.company.vertical) : lot.kind === 'hq' ? '#f08a4b' : lot.kind === 'learn' ? LEARN_COLOR : '#8a8798';
      ctx.fillRect(bx, by, bw, bh);
      if (roofSnow(season)) { ctx.fillStyle = ROOF_SNOW; ctx.fillRect(bx, by, bw, 1); }
    }
    this.miniSeason = season; world.miniSeason = season;
    this.miniScale = S / T;
    world.hud?.initMinimap(c, this.miniScale);
  }

  // ------------------------------------------------------------------ progress + signs
  refreshProgress() {
    let list; try { list = listCompanies(); } catch (e) { return; }
    this.companies = list;
    const byId = Object.fromEntries(list.map(c => [c.id, c]));
    for (const lot of this.lots) {
      if (lot.kind !== 'company') continue;
      lot.company = { ...lot.company, ...(byId[lot.id] || {}) };
      const co = lot.company;
      const icon = co.verdict ? 'icon_check' : !co.unlocked ? 'icon_lock' : null;
      if (lot.badge) { lot.badge.destroy(); lot.badge = null; }
      if (icon) { const f = frame('ui', icon); if (f) { const b = lot.signBox; lot.badge = this.add.image(b.x + b.w + 1, b.y + b.h / 2, f.key, f.frame).setOrigin(0, 0.5).setDepth(lot.depth + 0.5).setScale(0.75); } }
    }
    const mood = townMood(list);
    if (this.moodScore != null && mood.score > this.moodScore) this.moodRise = mood;
    this.moodScore = mood.score; this.mood = mood;
    world.hud?.setMood?.(mood);
    const weekly = this.lots.find(l => l.kind === 'company' && l.company.weekly);
    this.weekly = weekly || null;
    // This week's company may stand in the other place: then the marker and the arrow point at the tram that goes there.
    this.weeklyCo = weekly?.company || list.find(c => c.weekly) || null;
    this.weeklyAway = !weekly && this.weeklyCo ? this.tramSpots.find(t => t.ride) || null : null;
    world.hud?.setWeekly(this.weeklyCo, this.weeklyAway ? wayTo(this.weeklyCo, this.place) : '');
    world.hud?.setMinimapLabels?.(this.mapLabels());
    if (this.marker) { this.marker.destroy(); this.markerTween?.remove(); this.marker = null; }
    const target = this.weeklyTarget();
    if (target) {
      const y = target.top;
      this.marker = this.add.image(target.x, y, 'fx_arrow').setOrigin(0.5, 1).setDepth(NIGHT_DEPTH + 4);
      this.markerBase = y;
      if (!world.reducedMotion) this.markerTween = this.tweens.add({ targets: this.marker, y: y - 5, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }

  // ------------------------------------------------------------------ movement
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
    if (world.paused && world.hud?.gameMenu && !world.hud.gameMenu.isOpen) world.paused = false; // never frozen with no menu showing
    if (this.state === 'city') {
      const blocked = world.paused || keysTaken(); // a sheet over the street: nobody walks behind it
      const inp = blocked ? { x: 0, y: 0, run: false, analog: 1, active: false } : this.readInput();
      let tx = 0, ty = 0, run = inp.run, steer = 0, landed = false;
      if (inp.active) { this.cancelPath(); tx = inp.x * inp.analog; ty = inp.y * inp.analog; }
      else if (this.path && !blocked) {
        const top = ((run = run || this.pathRun) ? RUN : WALK) * (world.ride || 1);
        let leg = legTo(p, ...this.path[0], top, delta);
        while (this.path.length > 1 && leg.d < 3) { this.path.shift(); leg = legTo(p, ...this.path[0], top, delta); } // corners cost no pause
        if (leg.d < 3) { this.path.shift(); this.arrive(); landed = leg.long; }
        else {
          tx = leg.tx; ty = leg.ty;
          if (leg.long) steer = leg.speed;
          else if (leg.d < 10 && this.path.length === 1) { tx *= leg.d / 10; ty *= leg.d / 10; }
        }
        const byTram = this.path && this.tram.hits(body.x + tx * 4, body.y + ty * 4, body.width, body.height);
        if (!byTram) this.tramWait = 0;
        // the tram is in the way: round it when it stands, or let it go by
        if (byTram && (this.tramWait = (this.tramWait || 0) + dt) < 8) { this.pathStuck = 0; if (this.tram.v < 1 && time > (this.detourAt || 0)) { this.detourAt = time + 700; this.roundTram(); } }
        else this.pathStuck = (this.pathStuck || 0) + (body.speed < 6 ? dt : -dt);
        if (this.pathStuck > 0.8) this.cancelPath();
        for (const t of this.trail) if (t.visible && Math.hypot(t.x - p.x, t.y - p.y) < 9) t.setVisible(false);
      }
      const speed = (run ? RUN : WALK) * (world.ride || 1);
      const vx0 = body.velocity.x, vy0 = body.velocity.y;
      const moving = tx || ty;
      const k = 1 - Math.exp(-(moving ? 14 : 22) * dt);
      let vx = vx0 + (tx * speed - vx0) * k, vy = vy0 + (ty * speed - vy0) * k;
      if (steer) { vx = tx * steer; vy = ty * steer; }
      else if (landed) { vx = 0; vy = 0; }
      if (!moving && Math.hypot(vx, vy) < 4) { vx = 0; vy = 0; }
      if (moving && this.solids) { const slip = cornerSlip(this.walls, body, tx * speed, ty * speed); if (slip) { vx += slip.x; vy += slip.y; } } // round the small steps of a slanted wall
      if (this.solids && (vx || vy)) ({ x: vx, y: vy } = wallsAhead(this.walls, body, vx, vy, Math.max(Math.min(0.2, delta / 1000), 1 / 60) + 1 / 60));
      body.setVelocity(vx, vy);
      this.animatePlayer(vx, vy, tx, ty, dt, run);
      if (moving) this.warmAt = time + 1500; else if (time > (this.warmAt ??= time + 1500)) this.warmAt = warmSpill(this, BLD) ? time + 120 : Infinity; // standing still: get the other place's lights ready
      this.checkDoors();
      this.checkEdges(dt);
    } else {
      body.setVelocity(0, 0);
    }
    p.setDepth(frontDepth(this.fronts, p.x, p.y));
    this.occ.update(dt, p, world.reducedMotion);
    this.peds.update(dt, p);
    this.visits.update(dt, p);
    if (this.moodRise && world.mode === 'city') {
      const m = this.moodRise; this.moodRise = null;
      world.hud?.setMood?.(m, true);
      world.hud?.toast(`The town is happier: ${m.label} (${m.score} of 100). Listen to people coming out of the businesses you helped.`, 4200);
    }
    this.tram.update(dt, p, this.peds);
    this.harbour?.update(dt);
    this.critters?.update(dt, [this.player, ...this.peds.list.map(p => ({ x: p.s.x, y: p.s.y, gentle: true }))]);
    updateFlourishes(this.flourishes, time, this.cameras.main.worldView, world.reducedMotion);
    this.updateAmbience(time, delta);
    this.updateHud(time, delta);
  }
  animatePlayer(vx, vy, tx, ty, dt, run) {
    const p = this.player, spd = Math.hypot(vx, vy);
    // Eight directions, turning, walking and running come from world/people.js; facing stays one of the plain four.
    this.facing = dir4(stepPerson(p, vx, vy, { run, dt, still: world.reducedMotion }), this.facing);
    if (spd > 10) {
      this.stepDist += spd * dt;
      if (this.stepDist > (run ? 24 : 18)) {
        this.stepDist = 0;
        sfx('step', { vol: run ? 0.11 : 0.08 });
        if (!world.reducedMotion) this.dust.emitParticleAt(p.x + (Math.random() * 4 - 2), p.y - 1, run ? 3 : 1);
      }
    }
  }
  // ------------------------------------------------------------------ tap to move
  // The building a tap is on. Its picture's frame has open ground in its corners, and behind a roof there may be a path:
  // so the frontmost building whose own pixels are under the tap, or, where it touches no building, one whose frame it
  // is in only if you couldn't walk to that spot anyway.
  lotAt(wx, wy) {
    const near = this.lots.filter(l => l.kind !== 'decor' && wx >= l.left && wx <= l.left + l.w && wy >= l.top && wy <= l.bottom).sort((a, b) => b.bottom - a.bottom);
    return near.find(l => !l.vol || onBuilding(this, l.art, wx - l.left, wy - l.top))
      || (near.length && !this.grid.walkable(Math.floor(wx / T), Math.floor((wy - 3) / T)) ? near[0] : null);
  }
  // to: the building to go to, when that is known already (the maps' "walk there")
  tapMove(wx, wy, to = null) {
    const lot = to || this.lotAt(wx, wy);
    const gx = lot ? lot.stand.x : wx, gy = lot ? lot.stand.y : wy;
    const p = this.player;
    const s = this.grid.nearestWalkable(Math.floor(p.x / T), Math.floor((p.y - 3) / T));
    const g = this.grid.nearestWalkable(Math.floor(gx / T), Math.floor((gy - 3) / T), 4);
    if (!s || !g) { sfx('click'); return; }
    const raw = astar(this.grid, s[0], s[1], g[0], g[1], { maxNodes: 9000, near: lot ? 0 : 4 }); // (a patch behind a thin wall: as near as you can stand)
    if (!raw) { world.hud?.toast("Can't get there from here."); return; }
    sfx('click');
    const pts = simplify(raw).slice(1).map(([x, y]) => [x * T + 8, y * T + 11]);
    const [ex, ey] = raw[raw.length - 1], exact = ex === Math.floor(gx / T) && ey === Math.floor((gy - 3) / T); // (the very spot you clicked)
    const fx = lot ? lot.stand.x : exact ? gx : ex * T + 8, fy = lot ? lot.stand.y : exact ? gy : ey * T + 11;
    if (pts.length) pts[pts.length - 1] = [fx, fy]; else pts.push([fx, fy]);
    this.path = pts; this.pathLot = lot || null; this.pathStuck = 0; this.pathRun = raw.length > 22;
    this.trail.forEach(t => t.setVisible(false));
    let n = 0;
    for (let i = 1; i < raw.length - 1 && n < this.trail.length; i += 1) {
      const [x, y] = raw[i]; this.trail[n++].setPosition(x * T + 8, y * T + 11).setVisible(true).setAlpha(0.35 + 0.5 * (i / raw.length));
    }
    this.target.setPosition(Math.round(fx), Math.round(fy)).setVisible(true).setScale(1.6);
    if (!world.reducedMotion) { this.tweens.killTweensOf(this.target); this.tweens.add({ targets: this.target, scale: 1, duration: 260, ease: 'Back.easeOut' }); }
  }
  // The walk you're on, by another way than through the standing tram. No other way: stay, it moves on by itself.
  roundTram() {
    const g = this.grid, p = this.player, end = this.path[this.path.length - 1], was = [];
    for (const [x, y] of this.city.tram.rails) if (this.tram.hits(x * T, y * T, T, T) && g.walkable(x, y)) { was.push([x, y, g.cost[g.idx(x, y)]]); g.set(x, y, 0); }
    const s = g.nearestWalkable(Math.floor(p.x / T), Math.floor((p.y - 3) / T)), e = [Math.floor(end[0] / T), Math.floor((end[1] - 3) / T)];
    const raw = s && g.walkable(...e) ? astar(g, s[0], s[1], e[0], e[1], { maxNodes: 9000 }) : null;
    for (const [x, y, c] of was) g.set(x, y, c);
    if (!raw) return false;
    this.path = [...simplify(raw).map(([x, y]) => [x * T + 8, y * T + 11]).slice(0, -1), end];
    return true;
  }
  // Walk to a company or HQ by id (the full map's list and buildings use this). One in the other place: walk to
  // the tram stop that goes there and say so (returns 'tram').
  walkToLot(id) {
    if (this.state !== 'city') return false;
    const lot = this.lots?.find(l => l.id === id || (id === 'hq' && l.kind === 'hq'));
    if (!lot) {
      const co = id === 'hq' ? { company: 'HQ', vertical: 'financial services' } : this.companies.find(c => c.id === id);
      const p = this.player, near = (t) => Math.hypot(t.door.x - p.x, t.door.y - p.y);
      const spot = this.tramSpots.filter(t => t.ride || t.through).sort((u, v) => near(u) - near(v))[0]; // the nearest stop that rides there
      if (!co || !spot) return false;
      const there = PLACES[otherPlace(this.place)].name;
      this.tapMove(spot.door.x, spot.door.y + 6);
      world.hud?.toast(id === 'hq' ? `HQ is in the city. Walking to the tram: ride it back from here.` : `${co.company} is in ${there}. Walking to the tram that goes there.`, 3600);
      return 'tram';
    }
    this.tapMove(lot.stand.x, lot.stand.y, lot);
    return !!this.path || Math.hypot(this.player.x - lot.stand.x, this.player.y - lot.stand.y) < 24;
  }
  backToHQ() {
    const hq = this.lots?.find(l => l.kind === 'hq'); const p = this.player;
    if (!p) return;
    if (this.state !== 'city' || world.mode !== 'city') { this.rescue(); }
    this.cancelPath();
    if (!hq) { // in Harbor Park: HQ is in the city
      this.state = 'transition'; world.mode = 'transition';
      Promise.resolve(world.hud?.iris('close')).then(() => this.switchPlace('city', { hq: true }));
      return;
    }
    p.body.reset(hq.stand.x, hq.stand.y + 6);
    this.facing = 'down'; p.play(`${this.pkey}_idle_down`, true);
    this.cameras.main.centerOn(p.x, p.y);
  }
  // ------------------------------------------------------------------ the tram ride between the city and the park
  // At any stop that rides to the other place: the tram pulls in, you step aboard, it runs off the loop at the
  // junction and out along the Harbor Park line past the map's edge, and in the other place it comes in along that
  // place's end of the line and you step off at its stop. About half a second to the other place; any key, click or
  // tap skips the rest.
  async rideTram(from = null) {
    if (this.state !== 'city' || this.riding) return;
    const spot = from && (from.ride || from.through) ? from : this.tramSpots.find(t => t.ride); if (!spot) return;
    const to = otherPlace(this.place);
    world.hud?.gameMenu?.close?.();
    this.riding = true; this.state = 'transition'; world.mode = 'transition'; this.doorT = Date.now();
    this.cancelPath(); world.hud?.hidePrompt(); world.hud?.setArrow(null);
    const p = this.player; p.body.setVelocity(0, 0);
    const rm = world.reducedMotion;
    let skipped = false;
    const skip = () => { skipped = true; this.tram.skipGlide(); };
    const onKey = (e) => { if (!e.repeat) skip(); };
    window.addEventListener('keydown', onKey); this.input.on('pointerdown', skip);
    const tween = (cfg) => new Promise(res => { if (skipped || rm) { res(); return; } this.tweens.add({ ...cfg, onComplete: res }); });
    try {
      bus.emit('world:ride', { from: this.place, to });
      sfx('bell');
      await (rm ? Promise.resolve(this.tram.skipGlide()) : this.tram.glideTo(spot.stop.id, 150));
      // step to the doors (the middle of the tram, on the rails) and fade in through them
      const rail = spot.stop.rail;
      const door = this.tram.pointAt(this.tram.s - 33);
      const dx = (door?.x ?? rail.x), dy = (door?.y ?? rail.y) + 4;
      const dir = Math.abs(dx - p.x) > Math.abs(dy - p.y) ? (dx < p.x ? 'left' : 'right') : (dy < p.y ? 'up' : 'down');
      this.facing = dir; p.play(`${this.pkey}_walk_${dir}`, true);
      await tween({ targets: p, x: (p.x + dx) / 2, y: (p.y + dy) / 2, alpha: 0, duration: 90, ease: 'Sine.easeIn' });
      p.setAlpha(0);
      if (skipped || rm) { const [sx, sy] = this.toScreen(dx, dy - 10); await world.hud?.iris('close', sx, sy); }
      else {
        // off it goes: round to the junction and down the line, the camera riding along; the fade closes on it
        this.cameras.main.startFollow(this.tram.cars[0].s, true, 0.2, 0.2, 0, 8);
        // (the fade, not the run, says when to go: the run carries on behind it until the other place is built)
        this.tram.runLine(this.tram.lineOut(), { ms: 260, out: true });
        const slow = world.tramSlow || 1; // tests slow the ride down to take pictures of it
        await new Promise(res => setTimeout(res, skipped ? 0 : 120 * slow));
        const lead = this.tram.at(0), [sx, sy] = this.toScreen(lead.x, lead.y - 10);
        await world.hud?.iris('close', sx, sy, skipped ? 70 : 130 * slow);
      }
    } finally {
      window.removeEventListener('keydown', onKey); this.input.off('pointerdown', skip);
    }
    store.set(POS_KEY, null);
    await this.switchPlace(to, { tram: true, quick: skipped });
  }
  // Just off the tram from the other place: it comes in along this place's end of the Harbor Park line and stops;
  // you step off onto the platform. Any key, click or tap skips the rest.
  tramIn() {
    const id = PLACES[this.place].tramStop, line = this.tram.lineIn(id), p = this.player;
    if (!line) return;
    p.setAlpha(0); this.state = 'transition'; world.mode = 'transition';
    const skip = () => this.tram.skipGlide();
    const onKey = (e) => { if (!e.repeat) skip(); };
    window.addEventListener('keydown', onKey); this.input.on('pointerdown', skip);
    const tram = this.tram;
    tram.runLine(line, { ms: 420 * (world.tramSlow || 1), out: false, stop: id }).then(() => {
      window.removeEventListener('keydown', onKey); this.input.off('pointerdown', skip);
      if (this.tram !== tram) return; // this place was built again meanwhile
      this.tweens.add({ targets: p, alpha: 1, duration: 60 });
      this.time.delayedCall(60, () => { p.setAlpha(1); if (this.state === 'transition') { this.state = 'city'; world.mode = 'city'; } });
    });
  }
  // Out of any half-way state (door walk, office with nothing to press): back on the street by the door.
  rescue() {
    clearTimeout(this._enterTimer);
    bus.emit('round:rescue', {});
    bus.emit('world:rescue', { scenarioId: this.enteredLot?.id, placed: true });
    this.returnToDoor(this.enteredLot?.id);
    world.paused = false;
  }
  stuckInDoor() { return this.state === 'transition' && Date.now() - (this.doorT || 0) > 2500; }
  // Where you stand in the city, kept between visits (never mid-door, so a reload can't start you inside one).
  savePosition() {
    const p = this.player; if (!p) return false;
    if (this.state !== 'city' || p.alpha < 1) return true;
    store.set(POS_KEY, { x: Math.round(p.x), y: Math.round(p.y), facing: this.facing || 'down', place: this.place, t: Date.now() });
    return true;
  }
  forgetPosition() { store.set(POS_KEY, null); }
  savedPosition() {
    const s = store.get(POS_KEY, null);
    if (!s || !Number.isFinite(s.x) || !Number.isFinite(s.y)) return null;
    if ((s.place === 'park' ? 'park' : 'city') !== this.place) return null; // a save from the other place
    if (s.x < T || s.y < T || s.x > (W - 1) * T || s.y > (H - 1) * T) return null;
    const tx = Math.floor(s.x / T), ty = Math.floor((s.y - 3) / T);
    if (this.grid && !this.grid.walkable(tx, ty)) { const n = this.grid.nearestWalkable(tx, ty, 3); if (!n) return null; return { x: n[0] * T + 8, y: n[1] * T + 11, facing: 'down' }; }
    return { x: s.x, y: s.y, facing: ['up', 'down', 'left', 'right'].includes(s.facing) ? s.facing : 'down' };
  }
  // Names for the minimap and the full map, in world pixels.
  mapLabels() {
    const out = [];
    for (const lot of this.lots || []) {
      if (lot.kind === 'decor' || lot.kind === 'home') continue;
      // top and bottom match the building as the minimap draws it (its lower 70%), with the door marker below
      const x = lot.left + lot.w / 2, y = lot.top + lot.h * 0.62, top = lot.top + lot.h * 0.3, bottom = Math.max(lot.top + lot.h, lot.door.y + 2);
      if (lot.kind === 'hq') { out.push({ id: 'hq', name: 'Forward Deployed HQ', short: 'HQ', x, y, w: lot.w, top, bottom, state: 'hq', tier: 0 }); continue; }
      if (lot.kind === 'learn') { out.push({ id: 'learn', name: 'Learning Center', short: 'Learn', x, y, w: lot.w, top, bottom, state: 'learn', tier: 0 }); continue; }
      const c = lot.company || {}; const name = c.company || lot.id;
      const state = c.weekly ? 'weekly' : c.verdict ? 'played' : c.unlocked ? 'open' : 'locked';
      out.push({ id: lot.id, name, short: name.split(/\s+/)[0].replace(/[,&]+$/, ''), x, y, w: lot.w, top, bottom, state, tier: c.tier || 1, district: lot.district });
    }
    return out;
  }
  // The companies in the other place, for the full map's list (no position: they are not on this map).
  awayLabels() {
    return (this.companies || []).filter(c => placeOf(c) !== this.place).map(c => {
      const state = c.weekly ? 'weekly' : c.verdict ? 'played' : c.unlocked ? 'open' : 'locked';
      return { id: c.id, name: c.company, state, tier: c.tier || 1, away: true };
    });
  }
  cancelPath() {
    if (!this.path) return;
    this.path = null; this.trail.forEach(t => t.setVisible(false)); this.target.setVisible(false);
  }
  arrive() {
    const lot = this.pathLot;
    this.cancelPath();
    if (lot) { this.facing = 'up'; }
  }

  // ------------------------------------------------------------------ doors
  checkDoors() {
    const p = this.player; let best = null, bd = 1e9;
    for (const lot of this.lots) {
      if (lot.kind === 'decor') continue;
      const dx = p.x - lot.door.x, dy = p.y - lot.door.y;
      if (atEntrance(lot, p.x, p.y)) { const d = Math.abs(dx) + Math.abs(dy - 10); if (d < bd) { bd = d; best = lot; } }
    }
    const m = this.mapSign;
    if (m) { const dx = p.x - m.door.x, dy = p.y - m.door.y; if (Math.abs(dx) < 15 && dy > -4 && dy < 22) { const d = Math.abs(dx) + Math.abs(dy - 8); if (d < bd) { bd = d; best = m; } } }
    const st = this.statue;
    if (st && Math.abs(p.x - st.door.x) < 22 && p.y > st.door.y && p.y < st.door.y + 26) best = st;
    // a tram stop: anywhere on its platform (doors nearby win)
    if (!best) {
      const tx = Math.floor(p.x / T), ty = Math.floor((p.y - 3) / T);
      for (const s of this.tramSpots) { const r = s.rect; if (tx >= r.x0 && tx <= r.x1 && ty >= r.y0 && ty <= r.y1) { best = s; break; } }
    }
    if (!best) best = this.peds?.nearby?.(p) || null;
    if (best !== this.active) { this.active = best; if (best) sfx('pop'); }
  }
  lotInfo(lot) {
    if (lot.kind === 'resident') return this.peds.info(lot);
    if (lot.kind === 'statue') return { title: PLAQUE.name, status: PLAQUE.title, cls: 'ok', key: world.touch ? 'TAP TO READ' : 'E / ENTER TO READ' };
    if (lot.kind === 'mapsign') return { title: 'World map', status: 'The city, and the zones past the ends of its roads.', cls: 'ok' };
    if (lot.kind === 'tram') {
      if (lot.ride || lot.through) return { title: `Tram · ${lot.stop.name}`, status: `${PLACES[this.place].ride}: ${tramRoute(this.place, lot.stop.id).join(' > ')}` + (this.weeklyAway ? ` · this week's ${this.weeklyCo.company} is there` : ''), cls: 'ok', key: world.touch ? 'TAP TO RIDE' : 'E / ENTER TO RIDE' };
      return { title: `Tram · ${lot.stop.name}`, status: 'Rides round the loop.', cls: 'done', locked: true };
    }
    if (lot.kind === 'home') return { title: lot.name, status: lot.what, cls: 'done' };
    if (lot.kind === 'learn') return { title: 'Learning Center', status: 'Lessons, and a guided first engagement with Sam.', cls: 'ok' };
    if (lot.kind === 'hq') return { title: 'Forward Deployed HQ', status: this.weeklyCo ? `Home base. This week: ${this.weeklyCo.company}${this.weeklyAway ? ', in Harbor Park' : ''}.` : 'Home base.', cls: 'done', locked: true };
    const c = lot.company;
    if (!c.unlocked) return { title: c.company, status: `Locked. Opens at tier ${c.tier}, after two Hire rounds at tier ${c.tier - 1}.`, cls: 'lock', locked: true };
    if (c.verdict) return { title: c.company, status: `Done: ${String(c.verdict).replace(/_/g, ' ')}, tier ${c.tier}`, cls: 'done' };
    if (c.open) return { title: c.company, status: 'You have a round open here, just as you left it', cls: 'ok' };
    if (c.weekly) return { title: c.company, status: `This week's engagement, tier ${c.tier}`, cls: 'ok' };
    return { title: c.company, status: `Open, tier ${c.tier}`, cls: 'ok' };
  }
  interact() {
    if (this.state !== 'city' || !this.active) return;
    const lot = this.active;
    if (lot.kind === 'resident') return this.peds.talk(lot);
    if (lot.kind === 'home') { sfx('blip'); lot.said = ((lot.said ?? -1) + 1) % lot.lines.length; world.hud?.toast(lot.lines[lot.said], 4200); return; }
    if (lot.kind === 'learn') { sfx('door'); bus.emit('hud:learn', {}); return; }
    if (lot.kind === 'statue') { sfx('paper'); converse(this, lot.person, PLAQUE.lines, 'statue', PLAQUE.name); return; }
    if (lot.kind === 'mapsign') { sfx('paper'); bus.emit('hud:worldmap', {}); return; }
    if (lot.kind === 'tram') { if (lot.ride || lot.through) this.rideTram(lot); else { sfx('blip'); world.hud?.toast('This stop is on the loop.', 3000); } return; }
    if (lot.kind === 'hq') { sfx('blip'); world.hud?.toast(this.weeklyCo ? `Your team is out on client work. This week's engagement is ${this.weeklyCo.company}${this.weeklyAway ? ', in Harbor Park: take the tram from any stop on the loop' : ''}.` : 'Your team is out on client work.'); return; }
    if (!lot.company.unlocked) { sfx('fail'); world.hud?.toast(`${lot.company.company} opens at tier ${lot.company.tier}. Two Hire rounds on different days, at companies you haven't visited, move you up a tier.`, 3600); FX.shake(this, 100, 0.002); return; }
    this.enterDoor(lot);
  }
  async enterDoor(lot) {
    world.hud?.gameMenu?.close?.(); // the menu never rides along into an office
    this.state = 'transition'; world.mode = 'transition'; this.doorT = Date.now();
    this.cancelPath(); world.hud?.hidePrompt();
    const p = this.player; p.body.setVelocity(0, 0);
    this.facing = 'up';
    sfx('door');
    lot.doorFx.setVisible(true).setAlpha(0).setScale(lot.ds[0] * 0.3, lot.ds[1]);
    const rm = world.reducedMotion;
    this.tweens.add({ targets: lot.doorFx, alpha: 1, scaleX: lot.ds[0], duration: rm ? 1 : 60, ease: 'Quad.easeOut' });
    p.play(`${this.pkey}_walk_up`, true);
    // walk up to the doorway as drawn (up the steps where there are some), staying in front of the building
    const op = lot.opening, ix = op.x + op.w / 2, iy = Math.max(op.y + op.h + 1, lot.depth + 1);
    // the step through the door and the wipe closing on it are one move, so you are inside a moment after the key
    this.tweens.add({ targets: p, x: ix, y: iy, duration: rm ? 1 : 90, ease: 'Sine.easeInOut' });
    const [sx, sy] = this.toScreen(ix, op.y + op.h / 2);
    await world.hud?.iris('close', sx, sy);
    this.tweens.killTweensOf(p); p.setPosition(ix, iy).setAlpha(0);
    this.enteredLot = lot;
    bus.emit('world:enter', { scenarioId: lot.id });
    clearTimeout(this._enterTimer);
    this._enterTimer = setTimeout(() => {
      if (world.mode === 'transition') { console.warn('[world] no round:open after world:enter; returning to the city'); this.returnToDoor(lot.id); world.hud?.iris('open'); }
    }, 8000);
  }
  returnToDoor(scenarioId) {
    clearTimeout(this._enterTimer);
    if (!this.lots || !this.player) return;
    let lot = this.lots.find(l => l.id === scenarioId);
    // a company in the other place (a round opened from somewhere else): go there and stand at its door
    if (!lot && scenarioId && this.companies.some(c => c.id === scenarioId) && placeOf(this.companies.find(c => c.id === scenarioId)) !== this.place) {
      this.switchPlace(otherPlace(this.place), { door: scenarioId }); return;
    }
    lot = lot || this.enteredLot || this.lots.find(l => l.kind === 'hq') || null;
    const p = this.player;
    if (!lot) { // Harbor Park has no HQ: stand at the tram stop
      const s = this.tramSpots.find(t => t.ride); const at = s ? this.platformSpot(s) : { x: p.x, y: p.y, facing: 'down' };
      this.tweens.killTweensOf(p); p.setAlpha(1); p.body.reset(at.x, at.y);
      this.cameras.main.centerOn(p.x, p.y); this.state = 'city'; world.mode = 'city'; this.refreshProgress(); return;
    }
    this.tweens.killTweensOf(p);
    p.setAlpha(1);
    p.body.reset(lot.stand.x, lot.stand.y + 4);
    this.facing = 'down'; p.play(`${this.pkey}_idle_down`, true);
    this.cameras.main.centerOn(p.x, p.y);
    lot.doorFx.setVisible(true).setAlpha(1).setScale(lot.ds[0], lot.ds[1]);
    this.tweens.add({ targets: lot.doorFx, alpha: 0, scaleX: lot.ds[0] * 0.3, delay: 60, duration: 140, onComplete: () => lot.doorFx.setVisible(false) });
    this.time.delayedCall(80, () => sfx('door'));
    this.state = 'city'; world.mode = 'city';
    this.refreshProgress();
  }
  // Where this week's company is from here: its door, or the tram stop that rides to the place it stands in.
  // x, y: the point to walk to and point at; top: where the bobbing marker hangs.
  weeklyTarget() {
    const w = this.weekly;
    if (w) return { x: w.signBox.x + w.signBox.w / 2, top: w.signTop - 6, door: w.door };
    const s = this.weeklyAway;
    if (s) return { x: s.stop.shelter.x, top: s.stop.shelter.y - 40, door: s.door };
    return null;
  }
  locateWeekly() {
    const t = this.weeklyTarget();
    if (!t || this.state !== 'city') return;
    const cam = this.cameras.main;
    if (this.weeklyAway) world.hud?.toast(wayTo(this.weeklyCo, this.place), 4200);
    cam.stopFollow();
    cam.pan(t.door.x, t.door.y - 30, world.reducedMotion ? 1 : 320, 'Sine.easeInOut');
    this.time.delayedCall(world.reducedMotion ? 900 : 1100, () => {
      cam.pan(this.player.x, this.player.y, world.reducedMotion ? 1 : 260, 'Sine.easeInOut', false, (c, prog) => { if (prog === 1) cam.startFollow(this.player, true, this.lerp, this.lerp, 0, 30); });
    });
  }
  // Debug/test helper: waypoints (px) from the player to a point, using the walk grid.
  routeTo(x, y) {
    const p = this.player;
    const s = this.grid.nearestWalkable(Math.floor(p.x / T), Math.floor((p.y - 3) / T));
    const g = this.grid.nearestWalkable(Math.floor(x / T), Math.floor((y - 3) / T), 4);
    const raw = s && g && astar(this.grid, s[0], s[1], g[0], g[1], { maxNodes: 9000 });
    if (!raw) return null;
    const pts = simplify(raw).slice(1).map(([tx, ty]) => [tx * T + 8, ty * T + 11]);
    pts.push([x, y]);
    return pts;
  }
  toScreen(wx, wy) {
    const cam = this.cameras.main;
    const r = this.game.canvas.getBoundingClientRect();
    return [r.left + (wx - cam.worldView.x) * cam.zoom * (r.width / this.scale.width), r.top + (wy - cam.worldView.y) * cam.zoom * (r.height / this.scale.height)];
  }

  // ------------------------------------------------------------------ ambience
  darkness(d = new Date()) {
    if (typeof world.forceNight === 'number') return world.forceNight;
    const h = d.getHours() + d.getMinutes() / 60;
    if (h < 6 || h >= 20.5) return 0.78;
    if (h < 7.5) return 0.78 * (1 - (h - 6) / 1.5);
    if (h < 17.5) return 0;
    return 0.78 * ((h - 17.5) / 3);
  }
  // The hour the light is drawn for: the clock, or the middle of the day / evening a forced darkness stands for.
  hourNow() {
    if (Number.isFinite(world.forceHour)) return world.forceHour;
    if (world.forceNight != null) return world.forceNight > 0.2 ? 18.5 : 12.5;
    const d = new Date(); return d.getHours() + d.getMinutes() / 60;
  }
  updateDarkness(force) {
    const heavy = this.weather?.heavy;
    const dark = Math.min(0.85, this.darkness() + (this.rainOn ? (heavy ? 0.16 : 0.12) : this.snowOn ? (heavy ? 0.08 : 0.04) : this.fogOn ? 0.06 : 0));
    if (!force && Math.abs(dark - (this._dark ?? -1)) < 0.005) return;
    this._dark = dark; world.darkness = dark;
    const day = [255, 255, 255], dusk = [255, 196, 150], night = [70, 86, 150];
    let c;
    if (dark < 0.3) { const k = dark / 0.3; c = day.map((v, i) => v + (dusk[i] - v) * k); }
    else { const k = Math.min(1, (dark - 0.3) / 0.48); c = dusk.map((v, i) => v + (night[i] - v) * k); }
    if (this.rainOn && dark < 0.3) c = [c[0] * 0.74, c[1] * 0.82, c[2] * 0.9]; // rain light: low and blue
    if (this.snowOn && dark < 0.3) c = [c[0] * 0.94, c[1] * 0.96, c[2]]; // snow light is cool and flat
    if (this.fogOn && dark < 0.3) c = c.map(v => v * 0.95);
    const lit = Math.max(0, Math.min(1, (dark - 0.22) / 0.35));
    this.night.setAmbient(c, lit).setVisible(dark > 0.01 || this.rainOn || this.snowOn || this.fogOn);
    for (const lot of this.lots) { if (lot.lit) lot.lit.setAlpha(lit * 0.9); for (const p of lot.litParts || []) p.setAlpha(lit); }
    for (const p of this.stopLit) p.setAlpha(lit);
    this.sunShade?.update(this.hourNow(), dark);
    for (const t of this.turbines || []) t.light.setAlpha(lit * 0.9);
    for (const l of this.lamps) {
      l.glow.setAlpha(lit * 0.95); l.pool.setAlpha(lit * 0.1);
      if (l.lit) { const on = lit > 0.2; const ff = on ? l.lit : (l.off || frame('props', 'lamp')); if (ff && l.obj.frame.name !== ff.frame) l.obj.setTexture(ff.key, ff.frame); }
    }
  }
  updateAmbience(time, delta) {
    const cam = this.cameras.main, v = cam.worldView;
    const seen = viewOf(cam); this.night.follow(seen); this.sea?.update(seen, { rain: this.rainOn ? (this.weather?.heavy ? 1 : 0.5) : 0 });
    this.darkT -= delta; if (this.darkT <= 0) { this.darkT = 5000; this.updateDarkness(); }
    const rm = world.reducedMotion;
    // rain
    const wantRain = this.rainOn && !rm;
    if (wantRain !== this.rain.emitting) { if (wantRain) this.rain.start(); else this.rain.stop(); this.updateDarkness(true); }
    if (wantRain) { this.rainZone.setTo(v.x - 20, v.y - 40, v.width + 80, 20); this.rain.lifespan = (v.height + 60) / 280 * 1000; }
    const wantSnow = this.snowOn && !rm;
    if (wantSnow) this.snowZone.setTo(v.x - 30, v.y - 50, v.width + 50, v.height + 50);
    if (wantSnow !== this.snow.emitting) { if (wantSnow) this.snow.start(); else this.snow.stop(); }
    if (this.fogOn) this.fog.setPosition(v.x - 2, v.y - 2).setDisplaySize(v.width + 4, v.height + 4);
    if (rm) return;
    if (this.splash) {
      const on = this.rainOn && !world.reducedMotion;
      for (const im of this.splash) {
        if (!on) { im.setVisible(false); continue; }
        const f = Math.floor((im.t += delta / 1000) / 0.09); if (f > 2) { im.t = -Math.random() * 0.35; im.setVisible(false).setPosition(v.x + Math.random() * v.width, v.y + Math.random() * v.height); continue; }
        if (f >= 0) im.setVisible(true).setTexture('fx_splash' + f);
      }
    }
    // leaves from trees in view: green and a few turned in summer, red and gold and more of them in fall,
    // blossom petals in spring, none in winter
    this.leafT -= delta;
    if (this.leafT <= 0 && this.season !== 'winter') {
      const fall = this.season === 'fall', spring = this.season === 'spring';
      this.leafT = fall ? 260 + Math.random() * 420 : 700 + Math.random() * 900;
      const vis = this.trees.filter(t => t.x > v.x && t.x < v.right && t.y > v.y - 10 && t.y < v.bottom && !((fall || spring) && t.pine));
      const pick = (a) => a[(Math.random() * a.length) | 0];
      const tex = fall ? pick(['fx_leaf', 'fx_leaf_red', 'fx_leaf_gold']) : spring ? pick(['fx_petal', 'fx_petal', 'fx_leaf2']) : pick(['fx_leaf', 'fx_leaf2']);
      if (vis.length) { const t = pick(vis); this.leaves.setTexture(tex); this.leaves.emitParticleAt(t.x + (Math.random() * 16 - 8), t.y + Math.random() * 8, 1); }
    }
    // birds
    this.birdT -= delta;
    if (this.birdT <= 0 && !this.birdsFlying) {
      this.birdT = 14000 + Math.random() * 16000; this.birdsFlying = true;
      const fromLeft = Math.random() < 0.5, y0 = v.y + 10 + Math.random() * v.height * 0.4;
      this.birds.forEach((b, i) => {
        b.setVisible(true).setPosition(fromLeft ? v.x - 20 - i * 12 : v.right + 20 + i * 12, y0 + i * 7 - (i === 1 ? 8 : 0)).setFlipX(!fromLeft);
        this.tweens.add({ targets: b, x: fromLeft ? v.right + 60 : v.x - 60, y: b.y - 30 - Math.random() * 30, duration: 6000 + i * 300, ease: 'Linear',
          onComplete: () => { b.setVisible(false); if (i === 2) this.birdsFlying = false; } });
      });
    }
    if (this.birdsFlying) { const fl = Math.floor(time / 140) % 2 ? 'fx_bird' : 'fx_bird2'; this.birds.forEach(b => b.setTexture(fl)); }
  }
  updateHud(time, delta) {
    const hud = world.hud; if (!hud) return;
    if (this.state === 'city' && this.active && !document.body.classList.contains('rd-sheet-open')) {
      const lot = this.active;
      const [sx, sy] = this.toScreen(lot.door.x, (lot.signTop ?? lot.door.y - 30) - 4);
      const [, by] = this.toScreen(lot.door.x, lot.stand.y + 14);
      hud.showPrompt(sx, sy, this.lotInfo(lot), by);
    } else hud.hidePrompt();
    // off-screen arrow to this week's engagement
    const w = this.weeklyTarget(), cam = this.cameras.main;
    if (w && this.state === 'city') {
      const v = cam.worldView; const tx = w.door.x, ty = w.door.y - 20;
      if (tx < v.x || tx > v.right || ty < v.y || ty > v.bottom) {
        const [cx, cy] = this.toScreen(v.centerX, v.centerY); const [px, py] = this.toScreen(tx, ty);
        const ang = Math.atan2(py - cy, px - cx);
        const r = this.game.canvas.getBoundingClientRect();
        const mx = r.width / 2 - 34, my = r.height / 2 - 40;
        const k = Math.min(Math.abs(mx / Math.cos(ang)), Math.abs(my / Math.sin(ang)));
        const bob = world.reducedMotion ? 0 : Math.sin(time / 180) * 3;
        hud.setArrow(cx + Math.cos(ang) * (k - bob), cy + Math.sin(ang) * (k - bob), ang);
      } else hud.setArrow(null);
    } else hud.setArrow(null);
    this.miniT -= delta;
    if (this.miniT <= 0) {
      this.miniT = 120;
      const markers = this.lots.filter(l => l.kind === 'company').map(l => ({ x: l.door.x, y: l.door.y, weekly: l.company.weekly, color: l.company.verdict ? '#6fb7e8' : l.company.unlocked ? '#f4f1e8' : '#6a6878' }));
      if (this.weeklyAway) markers.push({ x: this.weeklyAway.door.x, y: this.weeklyAway.door.y, weekly: true, color: '#2f6f5a' });
      hud.drawMinimap(this.miniScale, this.player, markers, time);
    }
    this.clockT -= delta;
    if (this.clockT <= 0) {
      this.clockT = 1000;
      const wx = this.weather?.kind, wl = { rain: 'rain', snow: 'snow', fog: 'fog' }[wx];
      hud.setClock(new Date(), world.darkness || 0, SEASON_LABEL[this.season] ? SEASON_LABEL[this.season] + (wl ? ', ' + wl : '') : '');
    }
  }
  applyMotion() {
    const rm = world.reducedMotion;
    this.lerp = rm ? 1 : 0.12;
    const cam = this.cameras.main; cam.setLerp(this.lerp, this.lerp);
    if (rm) { this.markerTween?.pause(); this.rain?.stop(); this.snow?.stop(); this.snow?.killAll(); this.leaves?.killAll(); }
    else this.markerTween?.resume();
  }
  onFx(p) {
    const type = p?.type; const cam = this.cameras.main;
    if (type === 'shake' || type === 'stamp') FX.shake(this, 160, 0.004);
    if (type === 'confetti') FX.confetti(this, cam.worldView.centerX, cam.worldView.y + 20);
    if (type === 'levelup') FX.levelUp(this);
    if (type === 'reveal') FX.sparkle(this, this.player.x, this.player.y - 20);
  }
}
