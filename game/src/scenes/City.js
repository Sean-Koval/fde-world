// The city: tilemap ground, buildings, props, the player, life, day/night, doors into client companies.
import Phaser from 'phaser';
import { bus } from '../bus.js';
import { listCompanies, onProgress } from '../core/progress.js';
import { townMood } from '../core/town.js';
import { buildCity, doorOpening, W, H, T, SOLID_TILES, DISTRICTS } from '../world/citymap.js';
import { Occluders, groundBase } from '../world/occlude.js';
import { A, tileGid, frame, originOf, ensurePerson, ensurePlayer } from '../world/assets.js';
import { attachFlair } from '../world/flair.js';
import { Grid, astar, simplify } from '../world/pathfind.js';
import { Pedestrians, Traffic } from '../world/life.js';
import { Visits } from '../world/visits.js';
import { world, chooseZoom } from '../world/state.js';
import { held } from '../world/held.js';
import { sfx } from '../audio/audio.js';
import { makeCanvas, hashStr, store } from '../world/util.js';
import { drawText, textWidth, signName } from '../world/pixelfont.js';
const isLight = (hex) => { const n = parseInt(String(hex).slice(1), 16); return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 > 150; };
import * as FX from '../world/fx.js';
import { ZONES, zoneByDir, zoneById } from '../world/zones.js';
import { currentSeason, currentWeather, applySeasonArt, isHoliday, SEASON_LABEL } from '../world/seasons.js';
import { minimapColour, minimapFleck, roofSnow, ROOF_SNOW } from '../world/minimap-colors.js';

const NIGHT_DEPTH = 9000;
const TALL_PROPS = new Set(['tree_round', 'tree_pine', 'bus_stop', 'coffee_cart', 'kiosk']); // props you can stand behind
const WALK = 74, RUN = 128;
const LEARN_COLOR = '#8fd694';
const VERT_COLOR = { 'financial services': '#f2c14e', healthcare: '#6fd0c4', insurance: '#e8866b', legal: '#b49ae8', 'public sector': '#7fa8e8' };
const isTyping = (t) => t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable || t.tagName === 'SELECT');

export class CityScene extends Phaser.Scene {
  constructor() { super('City'); }

  create() {
    this.state = 'city';
    world.mode = 'city';
    this.companies = listCompanies();
    this.city = buildCity(this.companies);
    this.colliders = []; this.blockRects = []; this.lamps = []; this.trees = []; this.lots = [];
    this.occ = new Occluders(this, { ghostDepth: NIGHT_DEPTH - 2 });
    this.buildGround();
    this.buildBuildings();
    this.buildProps();
    this.buildDistrictSigns();
    this.buildEdges();
    this.buildGrid();
    this.buildPlayer();
    this.buildCamera();
    this.buildInput();
    this.buildAmbience();
    this.peds = new Pedestrians(this, this.city, this.grid, this.pedMask, world.touch ? 8 : 11);
    this.traffic = new Traffic(this, this.city, world.touch ? 6 : 8);
    this.visits = new Visits(this, this.peds, () => this.lots);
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
    this.events.on('wake', () => { this.input.keyboard.resetKeys(); this.lastT = 0; });
    this.applyMotion();
    this.flair = attachFlair(this, { mode: 'city' });
    world.city = this;
    bus.emit('world:ready', {});
    world.hud?.hint(world.touch ? 'Drag the stick or tap to walk. Tap a door bubble to enter.' : 'WASD / arrows to walk, Shift to run, E to enter. Click to walk there.', 6000);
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
    layer.setDepth(-10);
    this.map = map; this.layer = layer;
    this.physics.world.setBounds(0, 0, W * T, H * T);
  }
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
    for (const lot of this.city.lots) {
      const names = lot.style === 'hq' ? ['hq', 'hq_a'] : lot.kind === 'learn' ? ['hq_b', 'hq', 'hq_a'] : [`${lot.style}_${lot.variant}`, lot.style, `${lot.style}_a`];
      const f = frame('buildings', ...names);
      if (!f) continue;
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
      if (lit) lot.lit = this.add.image(left, top, lit.key, lit.frame).setOrigin(0, 0).setBlendMode(Phaser.BlendModes.ADD).setDepth(NIGHT_DEPTH + 1).setAlpha(0);
      // the door as drawn: the doorway opens there, which is up the steps on the bank and the law firm
      lot.opening = doorOpening(m, left, top, lot.door);
      const op = lot.opening;
      lot.doorFx = this.add.image(op.x + op.w / 2, op.y + op.h, 'fx_door').setOrigin(0.5, 1).setDepth(lot.depth + 0.3).setVisible(false);
      lot.ds = [Math.max(4, op.w - 2) / 14, Math.max(6, op.h - 1) / 20];
      lot.doorFx.setScale(lot.ds[0], lot.ds[1]);
      if (lot.kind === 'company') this.makeSign(lot, lot.company.company, VERT_COLOR[lot.company.vertical]);
      if (lot.kind === 'hq') this.makeSign(lot, 'Forward Deployed', '#f08a4b');
      if (lot.kind === 'learn') this.makeSign(lot, 'Learning Center', LEARN_COLOR);
      this.occ.add({ id: lot.id || lot.kind, rect: { x: left, y: top, w, h }, front: lot.depth, parts: () => [lot.img, lot.sign, lot.badge] });
      this.lots.push(lot);
    }
  }
  makeSign(lot, name, accent = '#f2c14e') {
    // The sign is painted onto the blank plate the building art leaves for it: same size, same face colour, one
    // line of the brand name, so it never spills over windows, columns or the roofline. Art without a plate gets a
    // small hanging board over the door. The full name shows in the door bubble and on the map.
    const m = frame('buildings', lot.img.frame.name)?.meta;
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
  // Every road runs off the map. Paint where each one leads on the road itself (no props, so nothing to collide),
  // and stand a map sign by HQ that opens the World Map.
  buildEdges() {
    const g = this.city.ground;
    const roadAt = (x, y) => !!g[y]?.[x]?.startsWith('road');
    const ends = [];
    for (let x = 0; x < W; x++) if (roadAt(x, 0) && !roadAt(x - 1, 0)) ends.push({ dir: 'north', x: x + 1.5, y: 1.6 });
    for (let x = 0; x < W; x++) if (roadAt(x, H - 1) && !roadAt(x - 1, H - 1)) ends.push({ dir: 'south', x: x + 1.5, y: H - 1.6 });
    for (let y = 0; y < H; y++) if (roadAt(0, y) && !roadAt(0, y - 1)) ends.push({ dir: 'west', x: 1.6, y: y + 1.5 });
    for (let y = 0; y < H; y++) if (roadAt(W - 1, y) && !roadAt(W - 1, y - 1)) ends.push({ dir: 'east', x: W - 1.6, y: y + 1.5 });
    this.edgeEnds = ends;
    for (const e of ends) {
      const z = zoneByDir(e.dir); if (!z) continue;
      const key = `edge_${z.id}`;
      const label = z.short;
      if (!this.textures.exists(key)) {
        const w = Math.max(textWidth(label), 9) + 6, h = 16;
        const [c, ctx] = makeCanvas(w, h);
        const ink = z.open ? 'rgba(244,241,232,0.85)' : 'rgba(244,241,232,0.45)';
        // a chunky arrow, then the zone's name, like road paint
        const ax = Math.floor(w / 2);
        ctx.fillStyle = ink;
        const tri = (pts) => { ctx.beginPath(); ctx.moveTo(...pts[0]); for (const q of pts.slice(1)) ctx.lineTo(...q); ctx.closePath(); ctx.fill(); };
        if (e.dir === 'north') tri([[ax, 0], [ax + 4, 5], [ax - 4, 5]]);
        if (e.dir === 'south') tri([[ax, 6], [ax + 4, 1], [ax - 4, 1]]);
        if (e.dir === 'west') tri([[ax - 5, 3], [ax, 0], [ax, 6]]);
        if (e.dir === 'east') tri([[ax + 5, 3], [ax, 0], [ax, 6]]);
        drawText(ctx, label, Math.floor((w - textWidth(label)) / 2), 9, ink);
        this.textures.addCanvas(key, c);
      }
      this.add.image(Math.round(e.x * T), Math.round(e.y * T), key).setOrigin(0.5).setDepth(-9);
    }
    this.buildMapSign();
  }
  buildMapSign() {
    const hq = this.lots.find(l => l.kind === 'hq'); if (!hq) return;
    const key = 'map_sign';
    if (!this.textures.exists(key)) {
      const w = 22, h = 28;
      const [c, ctx] = makeCanvas(w, h);
      ctx.fillStyle = '#3b3d4c'; ctx.fillRect(4, 17, 2, 11); ctx.fillRect(16, 17, 2, 11); // legs
      ctx.fillStyle = '#0b0c14'; ctx.fillRect(0, 0, w, 19);
      ctx.fillStyle = '#e9dcb8'; ctx.fillRect(1, 1, w - 2, 17);
      ctx.fillStyle = '#c86b3c'; ctx.fillRect(1, 1, w - 2, 6);
      drawText(ctx, 'MAP', 5, 1, '#f4f1e8');
      // a tiny city: two roads, a road across, a gold dot for you, a blue mark north for the Spire, orange east for the Yard
      ctx.fillStyle = '#8a8798'; ctx.fillRect(3, 12, 16, 1); ctx.fillRect(7, 8, 1, 9); ctx.fillRect(14, 8, 1, 9);
      ctx.fillStyle = '#f2c14e'; ctx.fillRect(10, 13, 2, 2);
      ctx.fillStyle = '#7fa8e8'; ctx.fillRect(6, 8, 3, 1);
      ctx.fillStyle = '#f08a4b'; ctx.fillRect(19, 11, 1, 3);
      this.textures.addCanvas(key, c);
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
    const z = zoneByDir(dir); if (!z) return;
    if (z.open) { this.enterZone(z); return; }
    this.edgeCool = 3;
    sfx('blip');
    world.hud?.toast(`${z.name} is still being built. The map sign by HQ shows what's coming.`, 3200);
    const push = { north: [0, 14], south: [0, -14], west: [14, 0], east: [-14, 0] }[dir];
    this.cancelPath();
    p.body.reset(p.x + push[0], p.y + push[1]);
  }
  enterZone(z) {
    if (this.state !== 'city') return;
    const p = this.player;
    this.state = 'zone'; world.mode = 'transition';
    this.cancelPath(); world.hud?.hidePrompt(); world.hud?.setArrow(null);
    p.body.setVelocity(0, 0);
    this.zoneExit = { id: z.id, x: p.x, y: p.y };
    const back = this.zoneLanding(z, p.x, p.y);
    store.set('fdeg2.world.pos', { x: back.x, y: back.y, facing: back.facing });
    sfx('whoosh');
    bus.emit('zone:enter', { id: z.id });
  }
  // Where you land coming back from a zone: on the road just inside the edge you left by, on a tile you can stand on.
  zoneLanding(z, x, y) {
    const end = (this.edgeEnds || []).find(e => e.dir === z.dir);
    const ok = (a, b) => this.grid ? this.grid.walkable(a, b) : true;
    const ns = z.dir === 'north' || z.dir === 'south';
    if (ns && x == null) x = end ? end.x * T : W * T / 2;
    if (!ns && y == null) y = end ? end.y * T : H * T / 2;
    let tx = ns ? Math.floor(x / T) : (z.dir === 'east' ? W - 4 : 3), ty = ns ? (z.dir === 'north' ? 3 : H - 4) : Math.floor(y / T);
    for (let r = 0; r < 6 && !ok(tx, ty); r++) {
      if (ns) { if (ok(tx - r, ty)) { tx -= r; break; } if (ok(tx + r, ty)) { tx += r; break; } }
      else { if (ok(tx, ty - r)) { ty -= r; break; } if (ok(tx, ty + r)) { ty += r; break; } }
    }
    const facing = { north: 'down', south: 'up', east: 'left', west: 'right' }[z.dir];
    return { x: tx * T + 8, y: ty * T + 10, facing };
  }
  arriveFromZone(id) {
    const p = this.player; if (!p) return;
    const z = zoneById(id) || zoneById('spire');
    const back = this.zoneLanding(z, this.zoneExit?.id === z.id ? this.zoneExit.x : null, this.zoneExit?.id === z.id ? this.zoneExit.y : null);
    this.tweens.killTweensOf(p); p.setAlpha(1);
    p.body.reset(back.x, back.y);
    this.facing = back.facing; p.play(`${this.pkey}_idle_${back.facing}`, true);
    this.cameras.main.centerOn(p.x, p.y);
    this.input.keyboard.resetKeys();
    this.state = 'city'; world.mode = 'city';
    this.edgeCool = 1;
    this.refreshProgress();
  }

  buildProps() {
    const fountainFrames = [];
    for (const p of this.city.props) {
      const f = frame('props', p.name); if (!f) continue;
      const m = f.meta; const [ox, oy] = originOf(m);
      let obj;
      if (m.anim && m.anim.length && m.anim.every(n => frame('props', n))) {
        const ak = 'anim_' + p.name;
        if (!this.anims.exists(ak)) this.anims.create({ key: ak, frames: m.anim.map(n => { const ff = frame('props', n); return { key: ff.key, frame: ff.frame }; }), frameRate: 6, repeat: -1 });
        obj = this.add.sprite(p.x, p.y, f.key, f.frame).play(ak);
        fountainFrames.push(obj);
      } else obj = this.add.image(p.x, p.y, f.key, f.frame);
      obj.setOrigin(ox, oy).setDepth(p.y);
      const left = p.x - ox * m.w, top = p.y - oy * m.h;
      if (m.collide) this.addStatic(left + m.collide.x, top + m.collide.y, m.collide.w, m.collide.h);
      if (p.lamp) {
        const glow = this.add.image(p.x, top + 4, 'fx_glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(NIGHT_DEPTH + 1).setScale(0.55).setAlpha(0);
        const pool = this.add.image(p.x, p.y - 2, 'fx_glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(NIGHT_DEPTH + 1).setScale(1.3, 0.7).setAlpha(0);
        this.lamps.push({ obj, glow, pool, lit: frame('props', 'lamp_lit') });
      }
      if (p.name.startsWith('tree')) this.trees.push({ x: p.x, y: top + 10, pine: p.name === 'tree_pine' });
      if (TALL_PROPS.has(p.name)) this.occ.add({ id: `${p.name}@${Math.round(p.x)},${Math.round(p.y)}`, kind: 'prop', rect: { x: left, y: top, w: m.w, h: m.h }, front: p.y, parts: [obj] });
    }
    this.fountains = fountainFrames;
  }
  buildDistrictSigns() {
    for (const d of DISTRICTS) {
      const label = d.name.toUpperCase();
      const key = 'district_' + hashStr(label);
      const tw = textWidth(label), bw = tw + 10, bh = 12, H2 = bh + 14;
      if (!this.textures.exists(key)) {
        const [c, ctx] = makeCanvas(bw, H2);
        ctx.fillStyle = '#3b3d4c'; ctx.fillRect(Math.floor(bw / 2) - 1, bh, 3, H2 - bh);
        ctx.fillStyle = '#0b0c14'; ctx.fillRect(0, 0, bw, bh);
        ctx.fillStyle = '#2b4a3c'; ctx.fillRect(1, 1, bw - 2, bh - 2);
        ctx.fillStyle = d.color; ctx.fillRect(1, bh - 3, bw - 2, 2);
        drawText(ctx, label, 5, 3, '#f4f1e8');
        this.textures.addCanvas(key, c);
      }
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
      else if (n.startsWith('sidewalk') || n.startsWith('crosswalk') || n.startsWith('plaza') || n === 'path') c = 1;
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
    this.grid = grid;
    this.pedMask = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const n = g[y][x];
      if ((n.startsWith('sidewalk') || n.startsWith('crosswalk') || n.startsWith('plaza') || n === 'path') && grid.walkable(x, y)) this.pedMask[y * W + x] = 1;
    }
  }
  buildPlayer() {
    const key = ensurePlayer(this);
    const hq = this.lots.find(l => l.kind === 'hq');
    let sx = hq ? hq.stand.x : 35 * T, sy = hq ? hq.stand.y + 6 : 26 * T, face = 'down';
    const saved = this.savedPosition();
    if (saved) { sx = saved.x; sy = saved.y; face = saved.facing; }
    const p = this.physics.add.sprite(sx, sy, key, 0).setOrigin(0.5, 1);
    p.body.setSize(10, 6).setOffset(3, 25);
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
    this.pkey = key; p.setTexture(key, 0); p.play(`${key}_${walking ? 'walk' : 'idle'}_${this.facing || 'down'}`, true);
  }
  buildCamera() {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, W * T, H * T);
    cam.setRoundPixels(true);
    this.onResize();
    cam.startFollow(this.player, true, 0.12, 0.12, 0, 8);
    cam.centerOn(this.player.x, this.player.y);
    this.scale.on('resize', this.onResize, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.onResize, this));
  }
  onResize() {
    const cam = this.cameras.main; const { width, height } = this.scale.gameSize;
    cam.setSize(width, height);
    cam.setZoom(chooseZoom(width, height, 'city'));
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
      if (world.paused) return; // the game menu or full map is open and handles its own keys
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (e.repeat || !this.sys.isActive() || e.ctrlKey || e.metaKey || e.altKey) return;
      // one-shot keys are read from DOM events so a very quick tap is never missed
      const k = e.key.toLowerCase();
      if (k === 'e' || k === ' ' || k === 'enter') this.interact();
      else if (k === 'm') world.hud?.gameMenu ? world.hud.gameMenu.openMap(false) : world.hud?.toggleMap();
      else if (k === 'escape' && !e.defaultPrevented && !document.body.classList.contains('rd-sheet-open')) world.hud?.gameMenu ? world.hud.gameMenu.toggle() : bus.emit('hud:menu', {});
      else if (k === 'n') bus.emit('hud:notes', {});
      else if (k === 'r') { world.rain = !this.rainOn; this.refreshWeather(); }
    };
    window.addEventListener('keydown', onKey);
    this.events.once('shutdown', () => window.removeEventListener('keydown', onKey));
    this.input.on('pointerdown', (p) => { this.down = { x: p.x, y: p.y, t: p.downTime }; });
    this.input.on('pointerup', (p) => {
      if (!this.down || this.state !== 'city' || world.paused) { this.down = null; return; }
      const moved = Math.hypot(p.x - this.down.x, p.y - this.down.y);
      if (moved < 12 && p.upTime - this.down.t < 450) this.tapMove(p.worldX, p.worldY);
      this.down = null;
    });
  }
  buildAmbience() {
    this.night = this.add.rectangle(0, 0, 10, 10, 0xffffff).setOrigin(0, 0).setDepth(NIGHT_DEPTH).setBlendMode(Phaser.BlendModes.MULTIPLY).setVisible(false);
    this.rainZone = new Phaser.Geom.Rectangle(0, 0, 100, 10);
    this.rain = this.add.particles(0, 0, 'fx_rain', {
      emitZone: { type: 'random', source: this.rainZone }, speedY: { min: 250, max: 320 }, speedX: { min: -50, max: -35 },
      lifespan: 1400, quantity: 3, frequency: 30, alpha: { start: 0.65, end: 0.25 }, emitting: false,
    }).setDepth(NIGHT_DEPTH + 3);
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
    applySeasonArt(season, isHoliday(season));
    const wx = currentWeather(season);
    this.season = season; this.weather = wx;
    this.rainOn = wx.kind === 'rain'; this.snowOn = wx.kind === 'snow'; this.fogOn = wx.kind === 'fog';
    world.season = season; world.weatherNow = wx.kind + (wx.heavy ? ' heavy' : '');
    this.rain?.setFrequency(wx.heavy ? 20 : 30, wx.heavy ? 4 : 3);
    if (this.snow) { this.snow.setFrequency(wx.heavy ? 30 : 50, wx.heavy ? 3 : 2); this.snow.speedY = wx.heavy ? { min: 28, max: 52 } : { min: 14, max: 30 }; this.snow.lifespan = wx.heavy ? 3500 : 5000; }
    if (!this.rainOn) this.rain?.stop();
    if (!this.snowOn) this.snow?.stop();
    this.fog?.setVisible(this.fogOn).setAlpha(wx.heavy ? 0.36 : 0.28);
    for (const f of this.fountains || []) { if (season === 'winter') f.anims.pause(); else f.anims.resume(); }
    this.clockT = 0;
    if (this.night) this.updateDarkness(true);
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
    for (const lot of this.lots) {
      const bx = Math.round(lot.left / T * S), by = Math.round((lot.top + lot.h * 0.3) / T * S), bw = Math.round(lot.w / T * S), bh = Math.round(lot.h * 0.7 / T * S);
      ctx.fillStyle = '#0b0c14'; ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = lot.kind === 'company' ? (VERT_COLOR[lot.company.vertical] || '#ccc') : lot.kind === 'hq' ? '#f08a4b' : lot.kind === 'learn' ? LEARN_COLOR : '#8a8798';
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
    world.hud?.setWeekly(weekly?.company);
    world.hud?.setMinimapLabels?.(this.mapLabels());
    if (this.marker) { this.marker.destroy(); this.markerTween?.remove(); this.marker = null; }
    if (weekly) {
      const y = weekly.signTop - 6;
      this.marker = this.add.image(weekly.signBox.x + weekly.signBox.w / 2, y, 'fx_arrow').setOrigin(0.5, 1).setDepth(NIGHT_DEPTH + 4);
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
    const p = this.player, body = p.body;
    if (world.paused && world.hud?.gameMenu && !world.hud.gameMenu.isOpen) world.paused = false; // never frozen with no menu showing
    if (this.state === 'city') {
      const inp = world.paused ? { x: 0, y: 0, run: false, analog: 1, active: false } : this.readInput();
      let tx = 0, ty = 0, run = inp.run;
      if (inp.active) { this.cancelPath(); tx = inp.x * inp.analog; ty = inp.y * inp.analog; }
      else if (this.path) {
        const [wx, wy] = this.path[0];
        const dx = wx - p.x, dy = wy - p.y, d = Math.hypot(dx, dy);
        if (d < 3) { this.path.shift(); if (!this.path.length) this.arrive(); }
        else { tx = dx / d; ty = dy / d; run = run || this.pathRun; if (d < 10 && this.path.length === 1) { tx *= d / 10; ty *= d / 10; } }
        this.pathStuck = (this.pathStuck || 0) + (body.speed < 6 ? dt : -dt);
        if (this.pathStuck > 0.8) this.cancelPath();
        for (const t of this.trail) if (t.visible && Math.hypot(t.x - p.x, t.y - p.y) < 9) t.setVisible(false);
      }
      const speed = (run ? RUN : WALK) * (world.ride || 1);
      const vx0 = body.velocity.x, vy0 = body.velocity.y;
      const moving = tx || ty;
      const k = 1 - Math.exp(-(moving ? 14 : 22) * dt);
      let vx = vx0 + (tx * speed - vx0) * k, vy = vy0 + (ty * speed - vy0) * k;
      if (!moving && Math.hypot(vx, vy) < 4) { vx = 0; vy = 0; }
      body.setVelocity(vx, vy);
      this.animatePlayer(vx, vy, tx, ty, dt, run);
      this.pushOutOfCars();
      this.checkDoors();
      this.checkEdges(dt);
    } else {
      body.setVelocity(0, 0);
    }
    p.setDepth(p.y);
    this.occ.update(dt, p, world.reducedMotion);
    this.peds.update(dt, p);
    this.visits.update(dt, p);
    if (this.moodRise && world.mode === 'city') {
      const m = this.moodRise; this.moodRise = null;
      world.hud?.setMood?.(m, true);
      world.hud?.toast(`The town is happier: ${m.label} (${m.score} of 100). Listen to people coming out of the businesses you helped.`, 4200);
    }
    this.traffic.update(dt, p, this.peds);
    this.updateAmbience(time, delta);
    this.updateHud(time, delta);
  }
  animatePlayer(vx, vy, tx, ty, dt, run) {
    const p = this.player, spd = Math.hypot(vx, vy);
    if (spd > 10) {
      let dir = this.facing;
      const ax = Math.abs(vx), ay = Math.abs(vy);
      const hor = vx < 0 ? 'left' : 'right', ver = vy < 0 ? 'up' : 'down';
      if (ax > ay * 1.25) dir = hor; else if (ay > ax * 1.25) dir = ver;
      else if (dir !== hor && dir !== ver) dir = hor;
      this.facing = dir;
      const key = `${this.pkey}_walk_${dir}`;
      if (p.anims.currentAnim?.key !== key) p.play(key, true);
      p.anims.timeScale = Math.max(0.6, spd / WALK);
      this.stepDist += spd * dt;
      if (this.stepDist > (run ? 20 : 15)) {
        this.stepDist = 0;
        sfx('step', { vol: run ? 0.11 : 0.08 });
        if (!world.reducedMotion) this.dust.emitParticleAt(p.x + (Math.random() * 4 - 2), p.y - 1, run ? 3 : 1);
      }
    } else {
      const key = `${this.pkey}_idle_${this.facing}`;
      if (p.anims.currentAnim?.key !== key) { p.play(key, true); p.anims.timeScale = 1; }
    }
  }
  pushOutOfCars() {
    const p = this.player;
    for (const car of this.traffic.cars) {
      if (!car.s.visible) continue;
      const s = car.s;
      const box = car.lane.axis === 'h' ? { x: s.x - 14, y: s.y - 11, w: 28, h: 11 } : { x: s.x - 8, y: s.y - 24, w: 16, h: 24 };
      const fx = p.x, fy = p.y - 3;
      if (fx > box.x && fx < box.x + box.w && fy > box.y && fy < box.y + box.h) {
        const dl = fx - box.x, dr = box.x + box.w - fx, du = fy - box.y, dd = box.y + box.h - fy;
        const m = Math.min(dl, dr, du, dd);
        if (m === dl) p.x -= dl; else if (m === dr) p.x += dr; else if (m === du) p.y -= du; else p.y += dd;
        p.body.reset(p.x, p.y);
      }
    }
  }

  // ------------------------------------------------------------------ tap to move
  tapMove(wx, wy) {
    const lot = this.lots.find(l => l.kind !== 'decor' && wx >= l.left && wx <= l.left + l.w && wy >= l.top && wy <= l.bottom);
    const gx = lot ? lot.stand.x : wx, gy = lot ? lot.stand.y : wy;
    const p = this.player;
    const s = this.grid.nearestWalkable(Math.floor(p.x / T), Math.floor((p.y - 3) / T));
    const g = this.grid.nearestWalkable(Math.floor(gx / T), Math.floor((gy - 3) / T), 4);
    if (!s || !g) { sfx('click'); return; }
    const raw = astar(this.grid, s[0], s[1], g[0], g[1], { maxNodes: 9000 });
    if (!raw) { world.hud?.toast("Can't get there from here."); return; }
    sfx('click');
    const pts = simplify(raw).slice(1).map(([x, y]) => [x * T + 8, y * T + 11]);
    const fx = lot ? lot.stand.x : (this.grid.walkable(Math.floor(gx / T), Math.floor((gy - 3) / T)) ? gx : g[0] * T + 8);
    const fy = lot ? lot.stand.y : (this.grid.walkable(Math.floor(gx / T), Math.floor((gy - 3) / T)) ? gy : g[1] * T + 11);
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
  // Walk to a company or HQ by id (the full map's list and buildings use this).
  walkToLot(id) {
    const lot = this.lots?.find(l => l.id === id || (id === 'hq' && l.kind === 'hq'));
    if (!lot || this.state !== 'city') return false;
    this.tapMove(lot.left + lot.w / 2, lot.bottom - 1); // a point inside the lot, so the path ends at its door
    return !!this.path || Math.hypot(this.player.x - lot.stand.x, this.player.y - lot.stand.y) < 24;
  }
  backToHQ() {
    const hq = this.lots?.find(l => l.kind === 'hq'); const p = this.player;
    if (!hq || !p) return;
    if (this.state !== 'city' || world.mode !== 'city') { this.rescue(); }
    this.cancelPath();
    p.body.reset(hq.stand.x, hq.stand.y + 6);
    this.facing = 'down'; p.play(`${this.pkey}_idle_down`, true);
    this.cameras.main.centerOn(p.x, p.y);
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
    store.set('fdeg2.world.pos', { x: Math.round(p.x), y: Math.round(p.y), facing: this.facing || 'down', t: Date.now() });
    return true;
  }
  forgetPosition() { store.set('fdeg2.world.pos', null); }
  savedPosition() {
    const s = store.get('fdeg2.world.pos', null);
    if (!s || !Number.isFinite(s.x) || !Number.isFinite(s.y)) return null;
    if (s.x < T || s.y < T || s.x > (W - 1) * T || s.y > (H - 1) * T) return null;
    const tx = Math.floor(s.x / T), ty = Math.floor((s.y - 3) / T);
    if (this.grid && !this.grid.walkable(tx, ty)) { const n = this.grid.nearestWalkable(tx, ty, 3); if (!n) return null; return { x: n[0] * T + 8, y: n[1] * T + 11, facing: 'down' }; }
    return { x: s.x, y: s.y, facing: ['up', 'down', 'left', 'right'].includes(s.facing) ? s.facing : 'down' };
  }
  // Names for the minimap and the full map, in world pixels.
  mapLabels() {
    const out = [];
    for (const lot of this.lots || []) {
      if (lot.kind === 'decor') continue;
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
      if (Math.abs(dx) < 17 && dy > -2 && dy < 26) { const d = Math.abs(dx) + Math.abs(dy - 10); if (d < bd) { bd = d; best = lot; } }
    }
    const m = this.mapSign;
    if (m) { const dx = p.x - m.door.x, dy = p.y - m.door.y; if (Math.abs(dx) < 15 && dy > -4 && dy < 22) { const d = Math.abs(dx) + Math.abs(dy - 8); if (d < bd) { bd = d; best = m; } } }
    if (best !== this.active) { this.active = best; if (best) sfx('pop'); }
  }
  lotInfo(lot) {
    if (lot.kind === 'mapsign') return { title: 'World map', status: 'The city, and the zones past the ends of its roads.', cls: 'ok' };
    if (lot.kind === 'learn') return { title: 'Learning Center', status: 'Lessons, and a guided first engagement with Sam.', cls: 'ok' };
    if (lot.kind === 'hq') return { title: 'Forward Deployed HQ', status: this.weekly ? `Home base. This week: ${this.weekly.company.company}.` : 'Home base.', cls: 'done', locked: true };
    const c = lot.company;
    const stars = '*'.repeat(Math.max(1, Math.min(5, c.tier || 1)));
    if (!c.unlocked) return { title: c.company, status: `Locked. Tier ${c.tier} opens after you clear tier ${Math.max(1, c.tier - 1)}.`, cls: 'lock', locked: true };
    if (c.verdict) return { title: c.company, status: `Done: ${String(c.verdict).replace(/_/g, ' ')} · tier ${c.tier} ${stars}`, cls: 'done' };
    if (c.weekly) return { title: c.company, status: `This week's engagement · tier ${c.tier} ${stars}`, cls: 'ok' };
    return { title: c.company, status: `Open · tier ${c.tier} ${stars}`, cls: 'ok' };
  }
  interact() {
    if (this.state !== 'city' || !this.active) return;
    const lot = this.active;
    if (lot.kind === 'learn') { sfx('door'); bus.emit('hud:learn', {}); return; }
    if (lot.kind === 'mapsign') { sfx('paper'); bus.emit('hud:worldmap', {}); return; }
    if (lot.kind === 'hq') { sfx('blip'); world.hud?.toast(this.weekly ? `Your team is out on client work. This week's engagement is ${this.weekly.company.company}.` : 'Your team is out on client work.'); return; }
    if (!lot.company.unlocked) { sfx('fail'); world.hud?.toast(`${lot.company.company} is a tier ${lot.company.tier} engagement. Clear a tier ${Math.max(1, lot.company.tier - 1)} engagement to unlock it.`, 3600); FX.shake(this, 100, 0.002); return; }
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
    this.tweens.add({ targets: lot.doorFx, alpha: 1, scaleX: lot.ds[0], duration: rm ? 1 : 260, ease: 'Quad.easeOut' });
    p.play(`${this.pkey}_walk_up`, true);
    // walk up to the doorway as drawn (up the steps where there are some), staying in front of the building
    const op = lot.opening, ix = op.x + op.w / 2, iy = Math.max(op.y + op.h + 1, lot.depth + 1);
    await new Promise(res => this.tweens.add({ targets: p, x: ix, y: iy, duration: rm ? 1 : 420, ease: 'Sine.easeInOut', onComplete: res }));
    await new Promise(res => this.tweens.add({ targets: p, alpha: 0, duration: rm ? 1 : 160, onComplete: res }));
    const [sx, sy] = this.toScreen(ix, op.y + op.h / 2);
    await world.hud?.iris('close', sx, sy);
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
    const lot = this.lots.find(l => l.id === scenarioId) || this.enteredLot || this.lots.find(l => l.kind === 'hq');
    const p = this.player;
    this.tweens.killTweensOf(p);
    p.setAlpha(1);
    p.body.reset(lot.stand.x, lot.stand.y + 4);
    this.facing = 'down'; p.play(`${this.pkey}_idle_down`, true);
    this.cameras.main.centerOn(p.x, p.y);
    lot.doorFx.setVisible(true).setAlpha(1).setScale(lot.ds[0], lot.ds[1]);
    this.tweens.add({ targets: lot.doorFx, alpha: 0, scaleX: lot.ds[0] * 0.3, delay: 250, duration: 280, onComplete: () => lot.doorFx.setVisible(false) });
    this.time.delayedCall(420, () => sfx('door'));
    this.state = 'city'; world.mode = 'city';
    this.refreshProgress();
  }
  locateWeekly() {
    if (!this.weekly || this.state !== 'city') return;
    const cam = this.cameras.main; const w = this.weekly;
    cam.stopFollow();
    cam.pan(w.door.x, w.door.y - 30, world.reducedMotion ? 1 : 700, 'Sine.easeInOut');
    this.time.delayedCall(world.reducedMotion ? 1200 : 1700, () => {
      cam.pan(this.player.x, this.player.y, world.reducedMotion ? 1 : 600, 'Sine.easeInOut', false, (c, prog) => { if (prog === 1) cam.startFollow(this.player, true, this.lerp, this.lerp, 0, 8); });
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
  updateDarkness(force) {
    const heavy = this.weather?.heavy;
    const dark = Math.min(0.85, this.darkness() + (this.rainOn ? (heavy ? 0.16 : 0.12) : this.snowOn ? (heavy ? 0.08 : 0.04) : this.fogOn ? 0.06 : 0));
    if (!force && Math.abs(dark - (this._dark ?? -1)) < 0.005) return;
    this._dark = dark; world.darkness = dark;
    const day = [255, 255, 255], dusk = [255, 196, 150], night = [70, 86, 150];
    let c;
    if (dark < 0.3) { const k = dark / 0.3; c = day.map((v, i) => v + (dusk[i] - v) * k); }
    else { const k = Math.min(1, (dark - 0.3) / 0.48); c = dusk.map((v, i) => v + (night[i] - v) * k); }
    if (this.rainOn && dark < 0.3) c = c.map(v => v * 0.86);
    if (this.snowOn && dark < 0.3) c = [c[0] * 0.94, c[1] * 0.96, c[2]]; // snow light is cool and flat
    if (this.fogOn && dark < 0.3) c = c.map(v => v * 0.95);
    this.night.setFillStyle(Phaser.Display.Color.GetColor(c[0] | 0, c[1] | 0, c[2] | 0)).setVisible(dark > 0.01 || this.rainOn || this.snowOn || this.fogOn);
    const lit = Math.max(0, Math.min(1, (dark - 0.22) / 0.35));
    for (const lot of this.lots) if (lot.lit) lot.lit.setAlpha(lit * 0.9);
    for (const l of this.lamps) {
      l.glow.setAlpha(lit * 0.95); l.pool.setAlpha(lit * 0.42);
      if (l.lit) { const on = lit > 0.2; const ff = on ? l.lit : frame('props', 'lamp'); if (ff && l.obj.frame.name !== ff.frame) l.obj.setTexture(ff.key, ff.frame); }
    }
  }
  updateAmbience(time, delta) {
    const cam = this.cameras.main, v = cam.worldView;
    this.night.setPosition(v.x - 2, v.y - 2).setSize(v.width + 4, v.height + 4);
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
    if (this.state === 'city' && this.active) {
      const lot = this.active;
      const [sx, sy] = this.toScreen(lot.door.x, (lot.signTop ?? lot.door.y - 30) - 4);
      const [, by] = this.toScreen(lot.door.x, lot.stand.y + 14);
      hud.showPrompt(sx, sy, this.lotInfo(lot), by);
    } else hud.hidePrompt();
    // off-screen arrow to this week's engagement
    const w = this.weekly, cam = this.cameras.main;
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
