// The inside of a company, walkable. One plan per company (floors/plans), drawn at 32 art pixels to a tile (art/hd).
// You walk between people and things; you never walk between two questions to the same person. The round UI (DOM) and
// this scene talk over the bus (docs/FLOORS.md):
//   floor:mode {mode, id}   round -> scene: 'walk' (you have the controls), 'talk' (id: who), 'look' (id: what), 'desk'
//                           (a step's document is up: everyone gathers in the project room)
//   floor:use {kind, id}    scene -> round: you pressed E at a person, a thing, the desk or the door
//   floor:near {...}|null   scene -> round: what E would do now
//   floor:go {kind, id}     round -> scene: walk there by yourself, then use it
import { uiK } from '../ui/scale.js';
import Phaser from 'phaser';
import { bus } from '../bus.js';
import { A, frame, ensurePerson, ensurePlayer } from '../world/assets.js';
import { playPerson, actPerson, personOf, setExpression, stepPerson, dir8, bystander, isDrawn } from '../world/people.js';
import { attachFlair } from '../world/flair.js';
import { floorOf, planFor, standFor } from '../floors/index.js';
import { Outside, VIEW, surroundings, plantRound, weathered } from '../floors/outside.js';
import { GARDEN } from '../floors/round.js';
import { slide, blocked, route, cellOf, U } from '../floors/walk.js';
import { bakeFloor, wallTops, doorHeads, doorHeadArt, pieceCanvas, offPlan, MARGIN } from '../art/hd/bake.js';
import { PIECES } from '../art/hd/furniture.js';
import { nightLight } from '../art/hd/light.js';
import '../art/hd/sets/index.js';
import { floorData } from '../core/floor.js';
import { getScenario } from '../core/scenarios.js';
import { listCompanies } from '../core/progress.js';
import { world, fitView } from '../world/state.js';
import { crispCamera } from '../world/density.js';
import { held } from '../world/held.js';
import { notes } from '../world/notes.js';
import { hashStr, makeCanvas } from '../world/util.js';
import { sfx } from '../audio/audio.js';
import * as FX from '../world/fx.js';
import { spriteAnchor, speech } from '../hud/speech.js';
import { litScene } from '../world/lit.js';

const WALK = 80, RUN = 136, STAFF = 34, GUIDED = 150;
// How each turn of a talk looks on the person: the movement, how many rounds of it, and their face meanwhile.
const SAYS = { talk: ['talk', 3], think: ['think', 1], lean_in: ['nod', 2, 'happy'], new_fact: ['talk', 4, 'content'], vague: ['shrug', 1, 'skeptical'], pitched: ['cross', 1, 'annoyed'], redirect: ['shake', 1] };
// Staff with nothing to type at pass the time in their own way.
const HABITS = ['idle', 'read', 'idle', 'phone', 'write', 'idle', 'cross'];
const SEATED = new Set(['sit', 'sittalk', 'type', 'eat']);
const slug = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const lookOf = (id, role, more) => { try { return A.people.lookFor(id, role || '', more); } catch (e) { return A.people.lookFor('x', ''); } };
const personKey = (id, look) => 'ppl_o_' + slug(id) + '_' + (hashStr(JSON.stringify(look)) % 99999);
const isTyping = (t) => t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable || t.tagName === 'SELECT');
const wide = () => { try { return matchMedia('(min-aspect-ratio: 5/4) and (min-width: 820px)').matches; } catch (e) { return true; } };
const has = (k) => document.body.classList.contains(k);

// How big a floor is drawn, in CSS pixels to a world unit, for a window of this size.
const closeUp = (w, h) => (w >= 2200 && h >= 1150 ? 6 : w / 64 >= 11 && h / 64 >= 7.5 ? 4 : 2);
export class OfficeScene extends Phaser.Scene {
  constructor() { super('Office'); }
  init(data) { this.payload = data || {}; }

  create() {
    litScene(this);
    const d = this.payload, id = d.scenarioId;
    let co = null; try { co = listCompanies().find(c => c.id === id); } catch (e) { /* progress not ready */ }
    this.vertical = co?.vertical || 'financial services'; this.company = co?.company || '';
    this.f = floorOf(id); this.plan = this.f.plan; this.data_ = floorData(getScenario(id)) || {};
    this.people = new Map(); this.staff = []; this.fades = []; this.glows = [];
    this.mode = 'desk'; this.modeId = null; this.near = null; this.path = null; this.used = 0; this.leaving = false;
    world.closeUp = closeUp; fitView(this.game); this.events.once('shutdown', () => { world.closeUp = null; });
    this.buildFloor(); this.buildPieces(); this.buildCast(d); this.buildStaff(); this.buildExtras(); this.buildLight(); this.buildMarks();
    this.flair = attachFlair(this, { mode: 'office', keys: false });
    this.buildCamera(); this.buildInput();
    const off = [];
    off.push(bus.on('round:speaker', (p) => this.onSpeaker(p)));
    off.push(bus.on('round:phase', (p) => this.onPhase(p)));
    off.push(bus.on('fx', (p) => { if (this.sys.isActive()) this.onFx(p); }));
    off.push(bus.on('floor:mode', (p) => this.setMode(p)));
    off.push(bus.on('floor:go', (p) => this.go(p)));
    off.push(bus.on('floor:said', ({ id } = {}) => { const p = this.staff.find(s => s.staffId === id); if (p && !world.reducedMotion && !p.sitting) this.tweens.add({ targets: p.s, y: p.s.y - 1.5, duration: 90, yoyo: true, repeat: 2 }); }));
    off.push(bus.on('floor:seen', () => this.drawMarks()));
    off.push(bus.on('hud:interact', () => { if (!speech().advance()) this.use(); }));
    this.events.once('shutdown', () => { off.forEach(f => f && f()); this.scale.off('resize', this.layout, this); if (world.office === this) world.office = null; });
    world.office = this;
    this.setMode(world.floorMode || { mode: 'desk' });
    if (d.phase) this.onPhase({ phase: d.phase });
    bus.emit('floor:ready', { scenarioId: id });
  }

  // ------------------------------------------------------------------ the building
  buildFloor() {
    // what it is like outside decides the light in here and what the windows and the front step show
    const out = this.outside = new Outside(this.textures, this.payload.scenarioId), sky = out.sky, night = Math.round((world.darkness || 0) * 4) / 4, key = `floor_${this.plan.id}_${night}_${sky.key}_${Math.round(sky.hour / 2)}`;
    if (!this.textures.exists(key)) {
      const T2 = this.textures, env = { night, sky, view: true };
      try { env.wear = (cv) => weathered(cv, sky); env.plant = (c, g, taken) => plantRound(T2, c, g, taken, sky, hashStr(this.plan.id), this.plan); env.around = surroundings(T2, out.st, sky, this.f); env.garden = GARDEN; } catch (e) { console.warn('[world] street view', e); }
      const b = bakeFloor(this.plan, env); this.textures.addCanvas(key, b.canvas); FLOOR_INFO[key] = { lamps: b.lamps, screens: b.screens, glass: b.glass };
    }
    only(this.textures, 'floor_', key); this.floorKey = key; this.info = FLOOR_INFO[key] || { lamps: [], screens: [], glass: [] }; this.night = night;
    this.add.image(-MARGIN.x * U, -MARGIN.top * U, key).setOrigin(0).setScale(0.5).setDepth(-20);
    this.fgrid = this.f.nav; this.buildViews();
  }
  // The windows: the floor's picture is open where the glass is, and the live view hangs behind it. Far things look the
  // same from every window; only a little changes as you walk past.
  buildViews() {
    const key = 'floor_view'; if (this.textures.exists(key)) this.textures.remove(key);
    this.viewTex = this.textures.addCanvas(key, this.outside.canvas); this.viewT = 0;
    this.panes = (this.info.glass || []).map(q => { const x = q.x / 2 - MARGIN.x * U, y = q.y / 2 - MARGIN.top * U; return { ...q, wx: x + q.w / 4, x, y, img: this.add.image(x, y, key).setOrigin(0).setScale(0.5).setDepth(-21) }; });
    this.syncViews();
  }
  syncViews() {
    for (const p of this.panes) {
      const from = VIEW.w / 2 + (p.wx / this.f.W - 0.5) * 190 - ((this.px ?? this.f.W / 2) - p.wx) * 0.09 - p.w / 2, sx = Math.max(0, Math.min(VIEW.w - p.w, Math.round(from))), sy = Math.max(0, VIEW.h - p.h - 1);
      if (p.sx === sx) continue; p.sx = sx; p.img.setCrop(sx, sy, p.w, p.h).setPosition(p.x - sx / 2, p.y - sy / 2);
    }
  }
  updateViews(dt) {
    if (!this.panes.length) return; this.syncViews(); if (world.reducedMotion) return;
    this.viewT += dt; if (this.viewT < 0.1) return; const v = this.cameras.main.worldView, near = this.panes.some(p => p.x < v.right && p.x + p.w / 2 > v.x && p.y < v.bottom && p.y + p.h / 2 > v.y);
    const step = Math.min(0.2, this.viewT); this.viewT = 0; if (near) { this.outside.tick(step); this.viewTex.refresh(); }
  }
  // Every piece of furniture on this floor goes on one sheet, so the room draws in a handful of calls.
  buildPieces() {
    const list = (this.plan.items || []).filter(([n]) => PIECES[n] && !PIECES[n].flat), key = `pieces_${this.plan.id}_${this.outside.sky.key}`, g = this.f.g, wild = (n, x, y, o) => offPlan(g, n, x, y, o, this.plan.rooms), sigOf = (n, x, y, o) => n + JSON.stringify(o) + (wild(n, x, y, o) ? '~' : '');
    if (!this.textures.exists(key)) {
      const seen = new Map(), art = [];
      for (const [n, x, y, o = {}] of list) { const { id, look, ...draw } = o, sig = sigOf(n, x, y, draw); if (!seen.has(sig)) { const p = pieceCanvas(n, draw); if (sig.endsWith('~')) weathered(p.canvas, this.outside.sky); seen.set(sig, p); art.push([sig, p]); } }
      doorHeads(this.f.g).forEach(h => { const sig = 'head' + h.w; if (!seen.has(sig)) { seen.set(sig, 1); art.push([sig, { canvas: doorHeadArt(h.w, this.plan.doors), w: h.w * 32 + 12, h: 76 }]); } });
      wallTops(this.f.g).slice(0, 1).forEach(t => art.push(['walltop', { canvas: t.canvas, w: 14, h: t.canvas.height }]));
      art.sort((a, b) => b[1].h - a[1].h); const W = 1024; let x = 0, y = 0, rh = 0; const at = [];
      for (const [sig, p] of art) { if (x + p.w > W) { x = 0; y += rh + 2; rh = 0; } at.push([sig, p, x, y]); x += p.w + 2; rh = Math.max(rh, p.h); }
      const [cv, c] = makeCanvas(W, y + rh + 2); for (const [, p, px, py] of at) c.drawImage(p.canvas, px, py);
      const tex = this.textures.addCanvas(key, cv); for (const [sig, p, px, py] of at) { tex.add(sig, 0, px, py, p.w, p.h); }
      PIECE_INFO[key] = new Map(at.map(([sig, p]) => [sig, { dx: p.dx, dy: p.dy }]));
    }
    const info = PIECE_INFO[key]; this.sheet = key; this.blockers = []; only(this.textures, 'pieces_', key);
    for (const [n, x, y, o = {}] of list) {
      const { id, look, ...draw } = o, sig = sigOf(n, x, y, draw), q = info.get(sig), p = PIECES[n], s = p.solid && p.solid !== true ? p.solid : null;
      const img = this.add.image(x * U + q.dx / 2, y * U + q.dy / 2, key, sig).setOrigin(0).setScale(0.5).setDepth((y + (s ? s[1] + s[3] : p.fd - 0.05)) * U);
      img.piece = n; if (id) img.itemId = id; this.blockers.push(img);
      if (p.rise > 40 || p.front) this.fades.push(img);
      if (p.glow) this.glows.push([x * U + p.glow[0] / 2, p.glow[1] > 0 ? y * U + p.glow[1] : (y + p.fd) * U + p.glow[1] / 2 - 8, p.glow[2], img.depth]);
      if (p.blink) this.blinkers = [...(this.blinkers || []), [x * U + 4, y * U - 18]];
      if (p.sway && !world.reducedMotion) { img.sway = Math.random() * 6; }
    }
    for (const h of doorHeads(this.f.g)) { const img = this.add.image(h.x * U - 3, (h.y1 - 1) * U - 6, key, 'head' + h.w).setOrigin(0).setScale(0.5).setDepth((h.y1 + 1) * U - 2); img.head = true; this.fades.push(img); }
    for (const t of wallTops(this.f.g)) this.add.image(t.x, t.y, key, 'walltop').setOrigin(0).setScale(0.5).setDepth(t.depth);
  }
  // After dark: shade over the rooms, and light from every lamp, screen and ceiling that stays inside its own walls.
  buildLight() {
    const dark = this.night; for (const k of ['night_shade', 'night_glow']) if (this.textures.exists(k)) this.textures.remove(k); if (dark <= 0.1) return;
    const lamps = [...this.glows.map(([x, y, s]) => [x, y, s * 54, 0.42 * dark + 0.12, 'warm']), ...this.info.lamps.map(([x, y]) => [x, y + 10, 36, 0.4 * dark + 0.1, 'warm']),
      ...this.info.screens.map(([x, y, w, h]) => [x + w / 2, y + h / 2 + 8, w * 0.95, 0.42 * dark, 'cool', h * 1.4])];
    // the ceiling lights are on where people still are: a pool in each room, two or three in a long one
    for (const r of this.roomBoxes()) { if (this.plan.rooms[r.k]?.out) continue; const n = Math.max(1, Math.round(r.w / 190)), m = Math.max(1, Math.round(r.h / 170)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const x = r.cx + ((i + 0.5) / n - 0.5) * r.w, y = r.cy + ((j + 0.5) / m - 0.5) * r.h; if (this.f.g.at(Math.floor(x / U), Math.floor(y / U)) === r.k) lamps.push([x, y, Math.min(130, r.w / n * 0.72), 0.2 * dark + 0.05, 'room', Math.min(110, r.h / m * 0.72)]); } }
    // whoever is still at work where none of that reaches gets a little light of their own
    const lit = (x, y) => lamps.reduce((s, [a, b, r, k, , ry = r]) => { const d = Math.hypot((x - a) / r, (y - b) / ry); return d < 1 && this.f.roomAt(a, b) === this.f.roomAt(x, y) ? s + k * (1 - d) ** 2 : s; }, 0);
    for (const p of [...Object.values(this.plan.people || {}), ...(this.plan.staff || []).filter(p => p.work && !p.walk), ...(this.plan.extras || []).map(p => (Array.isArray(p) ? { x: p[0], y: p[1] } : p))]) { const x = p.x * U, y = p.y * U - 8; if (lit(x, y) < 0.07 * dark && !this.plan.rooms[this.f.g.at(Math.floor(x / U), Math.floor(y / U))]?.out) lamps.push([x, y, 58, 0.17 * dark, 'room', 44]); }
    const q = nightLight(this.f.g, { dark, lamps, out: k => !!this.plan.rooms[k]?.out });
    this.textures.addCanvas('night_shade', q.shade); this.textures.addCanvas('night_glow', q.glow);
    this.add.image(q.x, q.y, 'night_shade').setOrigin(0).setScale(q.shadeScale).setDepth(9000).setBlendMode(Phaser.BlendModes.MULTIPLY);
    // The light lies on the floor and the walls, under everyone: people stand in front of it. A fainter coat over the room
    // keeps the furniture and their clothes in the same light without washing out a face.
    const glow = (depth, a) => this.add.image(q.x, q.y, 'night_glow').setOrigin(0).setScale(q.glowScale).setDepth(depth).setBlendMode(Phaser.BlendModes.ADD).setAlpha(a);
    glow(-6, 0.8); glow(9001, 0.5);
    for (const [x, y, s, z] of this.glows) this.add.image(x, y + 5, 'fx_glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffc478).setScale(s * 0.36).setAlpha(0.5 + dark * 0.3).setDepth(z + 0.1); // the lamp itself, behind whoever passes
  }
  roomBoxes() {
    if (this._rooms) return this._rooms; const g = this.f.g, m = {};
    for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) if (g.open(x, y)) { const k = g.at(x, y), r = (m[k] = m[k] || { x0: x, x1: x, y0: y, y1: y }); r.x0 = Math.min(r.x0, x); r.x1 = Math.max(r.x1, x); r.y0 = Math.min(r.y0, y); r.y1 = Math.max(r.y1, y); }
    return (this._rooms = Object.entries(m).map(([k, r]) => ({ k, cx: (r.x0 + r.x1 + 1) * U / 2, cy: (r.y0 + r.y1 + 1) * U / 2, w: (r.x1 - r.x0 + 1) * U, h: (r.y1 - r.y0 + 1) * U })));
  }

  // ------------------------------------------------------------------ people
  spec(id, role) { return lookOf(id, role); }
  // Everyone you will find inside: [key, look] each, so they can be drawn while you are still at the door (world/ahead/scout.js).
  static peopleIn(id) {
    const sc = getScenario(id), plan = floorOf(id).plan, staff = floorData(sc)?.staff || [], out = [];
    for (const c of sc?.cast || []) out.push([c.id, lookOf(c.id, c.role, { company: id, exec: false })]); // as specFor in round/dom.js
    const ex = sc?.executive; if (ex && !sc.cast.some(c => c.id === ex.id || slug(c.name) === slug(ex.name))) out.push([ex.id || 'exec', lookOf(ex.id || 'exec', ex.role, { company: id, exec: true })]);
    for (const q of plan.staff || []) out.push(['st_' + q.id, lookOf(plan.id + q.id, staff.find(s => s.id === q.id)?.role || q.role)]);
    return out.map(([who, look]) => [personKey(who, look), look]);
  }
  addPerson(id, name, role, spec, x, y, facing = 'down', aliases = [], extra = {}) {
    const sp = spec || this.spec(id, role), key = ensurePerson(this, personKey(id, sp), sp);
    const s = this.add.sprite(x, y, key, 0).setOrigin(0.5, 1).setDepth(y);
    const p = { id, name, role, key, s, home: { x, y, facing }, dir: facing, inRoom: true, ...extra };
    s.play(`${key}_idle_${facing}`); p.sitting = false; if (!p.sit && (p.cast || p.staffId) && !p.walk && this.seatAt(p.home)) p.sit = 1; if (p.sit) this.sitDown(p); else if (p.work) this.rest(p);
    p.sh = this.add.image(x, y - 1, 'fx_glow').setTint(0x1b1726).setAlpha(0.35).setScale(0.26, 0.09).setDepth(-5); if (p.sit) p.sh.setVisible(false);
    for (const a of [id, ...aliases]) if (a) this.people.set(slug(a), p);
    return p;
  }
  // The chair or bench under someone who faces us. Its back is behind them, so they are drawn in front of it.
  seatAt(h) {
    if (h.facing !== 'down') return null;
    for (const [n, x, y, o = {}] of this.plan.items || []) {
      if (n === 'chair' && o.dir === 'down' && Math.abs(h.x - (x + 0.5) * U) < U * 0.7 && h.y > (y + 0.2) * U && h.y < (y + 2) * U) return { x: (x + 0.5) * U, y: (y + 1) * U - 4, depth: (y + 0.95) * U + 0.5 };
      if (n === 'bench' && h.x > x * U && h.x < (x + PIECES.bench.fw) * U && y * U > h.y - U && y * U < h.y + U * 1.5) { const f = (y + PIECES.bench.fd) * U + 1; return { y: f, depth: f + 1 }; }
    }
    return null;
  }
  // Someone on a chair: they really sit (the seat is 5 units up), a little forward of where they would stand.
  sitDown(p, on = true) {
    const h = p.home, seat = on ? this.seatAt(h) : null; p.sitting = on;
    if (seat) p.s.setPosition(seat.x ?? h.x, seat.y).setDepth(seat.depth); else { p.s.y = on ? h.y + (h.facing === 'up' ? 1 : 3) : h.y; p.s.setDepth(on ? h.y - 6 : h.y); }
    p.baseY = p.s.y;
    this.rest(p, p.home.facing); p.sh?.setVisible(!on);
  }
  // What someone does when nobody needs them: type, write, read or make a call where their work is, else stand or sit.
  rest(p, dir = p.dir || 'down') {
    if (!p.s?.active || !p.s.anims) return; p.dir = dir; const at = dir === p.home.facing && !p.close && !p.busy;
    if (!p.habit) p.habit = p.staffId ? (p.work ? 'write' : HABITS[hashStr(p.key) % HABITS.length]) : 'idle';
    playPerson(p.s, p.sitting ? (at && p.work ? 'type' : 'sit') : at && !p.walk ? p.habit : 'idle', dir);
  }
  // One movement for a moment, then back to what they were doing. Seated people only have the seated ones.
  act(p, anim, { times = 1, face = null } = {}) {
    if (!p.s?.active || !p.s.anims) return; const a = p.sitting ? (anim === 'talk' ? 'sittalk' : 'sit') : anim, token = (p.actToken = (p.actToken || 0) + 1);
    if (face) setExpression(p.s, face); p.talk = { remove: () => { p.actToken++; setExpression(p.s, null); } };
    actPerson(p.s, a, { dir: p.dir, times }).then(() => { if (p.actToken === token) { p.talk = null; if (face) setExpression(p.s, null); if (p.inRoom && p.s.active) (this.mode === 'talk' && slug(this.modeId || '') === slug(p.id) && !p.sitting ? playPerson(p.s, 'listen', p.dir) : this.rest(p)); } });
  }
  buildCast(d) {
    const cast = Array.isArray(d.cast) ? d.cast : [], exec = d.executive || null, P = this.plan.people || {}, f = this.f;
    const execIn = exec && cast.find(c => c.id === exec.id || slug(c.name) === slug(exec.name));
    const free = this.freeSpots(cast.filter(c => !P[c.id]).length);
    cast.forEach((c) => {
      const q = P[c.id] || free.shift() || { x: f.door.inside.x / U, y: f.door.inside.y / U - 3, face: 'down' };
      const p = this.addPerson(c.id, c.name, c.role, c.spec, q.x * U, q.y * U, q.face || 'down', [c.name], { cast: true, sit: q.sit, work: q.work });
      p.stand = standFor(f, q); p.room = q.room || f.roomAt(q.x * U, q.y * U - 2);
    });
    const out = { x: f.door.x, y: f.door.y + 30 };
    if (exec) {
      if (execIn) { const p = this.people.get(slug(execIn.id)); for (const a of [exec.id, 'exec', 'executive', exec.name]) if (a) this.people.set(slug(a), p); this.execPerson = p; }
      else { const q = this.plan.exec || this.plan.desk; this.execPerson = this.addPerson(exec.id || 'exec', exec.name, exec.role || 'Executive', exec.spec, out.x, out.y, 'up', ['exec', 'executive', exec.name]); Object.assign(this.execPerson, { inRoom: false, home: { x: q.x * U, y: q.y * U, facing: q.face || 'left' } }); this.execPerson.s.setVisible(false); this.execPerson.sh.setVisible(false); }
    }
    // you, just inside the door, or where you left off
    const pk = ensurePlayer(this), at = d.at && f.nav.walkable(...cellOf(d.at.x, d.at.y)) ? d.at : null, s0 = at || f.door.inside;
    this.player = this.add.sprite(s0.x, s0.y, pk, 0).setOrigin(0.5, 1); this.pkey = pk; this.px = s0.x; this.py = s0.y; this.facing = at?.facing || 'up';
    this.player.play(`${pk}_idle_${this.facing}`); this.playerShadow = this.add.image(s0.x, s0.y, 'fx_glow').setTint(0x1b1726).setAlpha(0.35).setScale(0.26, 0.09).setDepth(-5);
    this.people.set('player', { id: 'player', key: pk, s: this.player, home: { ...s0, facing: 'up' }, dir: 'up', inRoom: true });
    if (!world.reducedMotion && !d.noEntrance && !at) { this.py = f.door.y + 14; this.walkIn = { x: s0.x, y: s0.y }; }
    this.syncPlayer();
  }
  // Somewhere sensible to stand for a cast member the plan doesn't name (tests, new scenarios).
  freeSpots(n) { const out = [], f = this.f; for (const r of this.roomBoxes()) for (const [a, b] of [[0, 0], [-40, 8], [40, 8]]) { const c = f.nav.nearestWalkable(...cellOf(r.cx + a, r.cy + b), 4); if (c && f.ok[f.nav.idx(...c)] && out.length < n) out.push({ x: (c[0] * 8 + 4) / U, y: (c[1] * 8 + 4) / U, face: 'down' }); } return out; }
  buildStaff() {
    for (const q of this.plan.staff || []) {
      const info = (this.data_.staff || []).find(s => s.id === q.id) || { name: '', role: q.role || '' };
      const p = this.addPerson('st_' + q.id, info.name, info.role, this.spec(this.plan.id + q.id, info.role || q.role), q.x * U, q.y * U, q.face || 'down', [], { staffId: q.id, sit: q.sit, work: q.work, info });
      if (q.walk && q.walk.length > 1) { p.walk = q.walk.map(([x, y, face, ms]) => ({ x: x * U, y: y * U, face, ms })); p.leg = 0; p.wait = 800 + Math.random() * 2500; p.x = p.s.x; p.y = p.s.y; }
      p.stand = standFor(this.f, q); this.staff.push(p);
    }
  }
  // Colleagues who are simply at work: typing, on the phone, reading, waiting. They have nothing to say and nothing about
  // them can be used. The room never waits for them: each one comes in once their movement has been drawn, a moment later.
  static extrasIn(plan) {
    return (plan.extras || []).map((q) => (Array.isArray(q) ? { x: q[0], y: q[1], face: q[2], do: q[3], role: q[4], look: q[5] } : q)).map((q, i) => {
      const id = `${plan.id}_x${i}`, anim = q.do || 'type', dir = q.face || 'up', key = 'ppl_x_' + slug(id);
      return { q, key, anim, dir, rest: anim === 'type' ? 'sit' : null, sit: SEATED.has(anim), spec: () => ({ ...lookOf(id, q.role), ...(q.look || {}) }), t: 3 + (hashStr(key) % 90) / 10 };
    });
  }
  // At the door (world/ahead/scout.js): draw the next of them. False once all are drawn.
  static meetExtras(scene, id) { return OfficeScene.extrasIn(floorOf(id).plan).some((e) => !bystander(scene, e.key, e.spec, e.anim, e.dir, e.rest)); }
  // After dark there is no lamp over a room without a roof: whoever is out there takes the evening's colour with the ground
  // (you and the people you came for stay easy to see).
  dusk(s) {
    const k = this.night > 0.1 && this.plan.rooms[this.f.g.at(Math.floor(s.x / U), Math.floor((s.y - 2) / U))]?.out ? Math.min(1, this.night / 0.78) : 0; if (s.duskAt === k) return; s.duskAt = k;
    if (!k) s.clearTint(); else { const c = (n) => Math.round(255 - (255 - n) * k); s.setTint((c(0x86) << 16) | (c(0x8c) << 8) | c(0xc4)); }
  }
  buildExtras() { this.extras = OfficeScene.extrasIn(this.plan); this.extraT = 0; }
  moveExtras(dt) {
    this.extraT += dt;
    for (const e of this.extras) {
      if (!e.s) {
        // whoever wasn't drawn at the door waits until the room has opened
        if (this.extraT < 0.2 && !isDrawn(e.key, e.anim, e.dir)) continue; const tex = bystander(this, e.key, e.spec, e.anim, e.dir, e.rest); if (!tex) continue; const { x, y, z } = e.q, h = { x: x * U, y: y * U, facing: e.dir }, seat = e.sit ? this.seatAt(h) : null;
        const sx = seat?.x ?? h.x, sy = seat ? seat.y : e.sit ? h.y + (e.dir === 'up' ? 1 : 3) : h.y; e.s = this.add.sprite(sx, sy, tex, 0).setOrigin(0.5, 1).setDepth(z != null ? z * U : seat ? seat.depth : e.sit ? h.y - 6 : h.y);
        if (!e.sit) this.add.image(sx, sy - 1, 'fx_glow').setTint(0x1b1726).setAlpha(0.35).setScale(0.26, 0.09).setDepth(-5);
        this.dusk(e.s); playPerson(e.s, e.anim, e.dir); if (e.s.anims.currentAnim) e.s.anims.setProgress((hashStr(e.key) % 97) / 97); if (world.reducedMotion) e.s.anims.pause(); else { e.s.setAlpha(0); this.tweens.add({ targets: e.s, alpha: 1, duration: 120 }); }
        continue;
      }
      // now and then someone at a keyboard stops to think
      if (e.anim !== 'type' || world.reducedMotion || (e.t -= dt) > 0) continue; e.idle = !e.idle; e.t = e.idle ? 1.5 + Math.random() * 3 : 5 + Math.random() * 9; if (isDrawn(e.key, 'sit', e.dir)) playPerson(e.s, e.idle ? 'sit' : 'type', e.dir);
    }
  }
  // Someone's face for the talk panel, as they look in the room.
  faceOf(id) { const p = this.staff.find(s => s.staffId === id) || this.people.get(slug(id)); try { return p ? A.people.portraitURL(personOf(p.key)?.spec, 'happy') : null; } catch (e) { return null; } }
  // A small picture of the thing you are looking at, cut out of the room itself (w x h art pixels, a data URL).
  pictureOf(lookId, w = 128, h = 84) {
    const l = (this.data_.looks || []).find(q => q.id === lookId), s = l && this.f.spots[l.at]; if (!s) return null;
    try {
      const [cv, c] = makeCanvas(w, h), top = s.top ?? s.y - 20, x0 = Math.round(s.x * 2 - w / 2), y0 = Math.round((top + s.y) - h / 2) + 2, sx = x0 + MARGIN.x * U * 2, sy = y0 + MARGIN.top * U * 2;
      for (const q of this.panes || []) c.drawImage(this.outside.canvas, q.sx || 0, VIEW.h - q.h - 1, q.w, q.h, Math.round(q.x * 2 - x0), Math.round(q.y * 2 - y0), q.w, q.h);
      c.drawImage(this.textures.get(this.floorKey).getSourceImage(), sx, sy, w, h, 0, 0, w, h);
      for (const b of [...this.blockers].sort((a, d) => a.depth - d.depth)) { const f = b.frame, X = b.x * 2 - x0, Y = b.y * 2 - y0; if (X > w || Y > h || X + f.cutWidth < 0 || Y + f.cutHeight < 0) continue; c.drawImage(f.source.image, f.cutX, f.cutY, f.cutWidth, f.cutHeight, Math.round(X), Math.round(Y), f.cutWidth, f.cutHeight); }
      return cv.toDataURL();
    } catch (e) { return null; }
  }
  castPeople() { return [...new Set(this.people.values())].filter(p => p.cast); }

  // ------------------------------------------------------------------ what you can use
  targets() {
    if (this._t && this._tn === this.time.now) return this._t; const out = [], f = this.f;
    for (const p of this.castPeople()) out.push({ kind: 'person', id: p.id, label: p.name, sub: p.role, x: p.s.x, y: p.s.y, stand: p.stand, p });
    for (const p of this.staff) if (p.info.lines && p.info.lines.length) out.push({ kind: 'staff', id: p.staffId, label: p.name, sub: p.role, x: p.s.x, y: p.s.y, stand: p.walk ? null : p.stand, p, look: p.info.look });
    for (const l of this.data_.looks || []) { const s = f.spots[l.at]; if (s && s.stand) out.push({ kind: 'look', id: l.id, label: l.title, x: s.x, y: s.y, top: s.top, stand: { x: s.stand[0], y: s.stand[1] } }); }
    const dk = f.spots.desk; if (dk && dk.stand && world.floorDesk) out.push({ kind: 'desk', id: 'desk', label: world.floorDesk, x: dk.x, y: dk.y, top: dk.top, stand: { x: dk.stand[0], y: dk.stand[1] } });
    this._tn = this.time.now; return (this._t = out);
  }
  findNear() {
    let best = null, bd = 1e9; const [fx, fy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[this.facing];
    for (const t of this.targets()) {
      const ds = t.stand ? Math.hypot(this.px - t.stand.x, this.py - t.stand.y) : 99, dx = t.x - this.px, dy = t.y - this.py, dp = Math.hypot(dx, dy);
      if (ds > 17 && dp > (t.kind === 'look' ? 24 : 27)) continue;
      const ahead = dp > 1 ? (dx * fx + dy * fy) / dp : 0, s = Math.min(ds * 1.1, dp) - ahead * 9 - (t.kind === 'person' ? 4 : 0); if (s < bd) { bd = s; best = t; }
    }
    return best;
  }
  use(t = this.near) {
    if (this.mode !== 'walk' || !t || this.time.now - this.used < 60) return; this.used = this.time.now; this.path = null;
    const dx = t.x - this.px, dy = t.y - this.py; this.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); this.vx = this.vy = 0; this.syncPlayer();
    sfx(t.kind === 'look' ? 'paper' : 'blip'); bus.emit('floor:use', { kind: t.kind, id: t.id, look: t.look });
  }
  go({ kind, id } = {}) {
    const t = kind === 'door' ? { kind, id, stand: { x: this.f.door.x, y: this.f.door.y - 10 } } : this.targets().find(q => q.kind === kind && q.id === id); if (!t) return;
    const s = t.stand || { x: t.x, y: t.y + 18 }, pts = route(this.f.nav, this.px, this.py, s.x, s.y); if (!pts) return;
    this.path = { pts: [...pts, [s.x, s.y]], i: 0, then: kind === 'door' ? null : t, fast: true }; if (kind === 'door') this.path.pts.push([this.f.door.x, this.f.door.y + 10]);
  }
  buildMarks() {
    this.marks = this.add.container(0, 0).setDepth(8800); this.spark = [];
    this.focus = this.add.graphics().setDepth(8790); this.drawMarks();
  }
  // A small bouncing marker over people you haven't spoken to and a glint on things you haven't looked at.
  drawMarks() {
    this.marks.removeAll(true); this.spark = []; const R = world.floorRound || {}; this._tn = -1;
    for (const t of this.targets()) {
      const fresh = t.kind === 'person' ? !(R.greeted || []).includes(t.id) : t.kind === 'look' ? !(R.seen || []).some(q => q.id === t.id) : t.kind === 'desk'; if (!fresh || t.kind === 'staff') continue;
      const y = t.kind === 'person' ? t.y - 36 : (t.top ?? t.y - 30) - 3, m = this.add.image(t.x, y, t.kind === 'look' ? 'fx_sparkle' : 'fx_arrow').setOrigin(0.5, 1); m.base = y; m.t = t; m.k = Math.random() * 6; this.marks.add(m); this.spark.push(m);
    }
  }

  // ------------------------------------------------------------------ camera
  buildCamera() { crispCamera(this.cameras.main).setBackgroundColor('#14151f'); this.layout(true); this.scale.on('resize', this.layout, this); }
  // The part of the canvas nothing covers, in canvas pixels (world.px of them to a page pixel).
  view() {
    const { width: w, height: h } = this.scale.gameSize, k = world.px || 1; let top = 0, bottom = h, left = 0;
    if (wide()) { top = 54 * uiK() * k; if (has('rd-walk')) { const q = document.querySelector('#round .fl-hud')?.getBoundingClientRect(); if (q && q.width && q.right < innerWidth * 0.4) left = (q.right + 6 * uiK()) * k; } if (has('rd-talk')) { const r = document.querySelector('#round .rd-main')?.getBoundingClientRect(); if (r && r.height && r.top > 120) bottom = Math.min(bottom, r.top * k); } }
    else if (has('rd-walk') || has('rd-look')) top = Math.min(170 * k, h * 0.2);
    else { const r = document.getElementById('round')?.getBoundingClientRect(); if (r && r.top > 40) bottom = Math.min(bottom, r.top * k); }
    return { w, h, top, bottom, left, cy: (top + bottom) / 2, vh: bottom - top };
  }
  layout(now) {
    const cam = this.cameras.main, { width: w, height: h } = this.scale.gameSize; cam.setSize(w, h);
    const k = world.px || 1, cw = w / k, ch = h / k, z = 2 * Math.max(1, Math.round(closeUp(cw, ch) * k / 2)); cam.setZoom(z); this.zoom = z; if (now === true || !this.sys.isActive()) this.aim(1);
  }
  aim(k) {
    const cam = this.cameras.main, v = this.view(), z = cam.zoom; let tx = this.px, ty = this.py - 12;
    if (this.mode === 'talk') { const p = this.people.get(slug(this.modeId)); if (p) { tx = (tx + p.s.x) / 2; ty = (ty + p.s.y) / 2 - 8; } }
    // you are the middle of the view, by a wall or in a corner as well: what is past the walls is drawn (bake.js MARGIN).
    // Only a window too big for that picture is stopped at its edge.
    const vw = v.w / z, vh = v.vh / z, x0 = -MARGIN.x * U, x1 = this.f.W + MARGIN.x * U, y0 = -MARGIN.top * U, y1 = this.f.H + MARGIN.bottom * U;
    tx = x1 - x0 <= vw ? (x0 + x1) / 2 : Math.max(x0 + vw / 2, Math.min(x1 - vw / 2, tx)); ty = y1 - y0 <= vh ? (y0 + y1) / 2 : Math.max(y0 + vh / 2, Math.min(y1 - vh / 2, ty));
    const oy = (v.h / 2 - v.cy) / z, gx = tx, gy = ty + oy; if (this.cx == null || k >= 1) { this.cx = gx; this.cy = gy; } else { this.cx += (gx - this.cx) * k; this.cy += (gy - this.cy) * k; }
    // whole art pixels, so nothing shimmers
    const q = z; cam.centerOn(Math.round(this.cx * q) / q, Math.round(this.cy * q) / q);
  }

  // ------------------------------------------------------------------ input
  buildInput() {
    this.input.keyboard.clearCaptures();
    const onKey = (e) => {
      if (world.mode !== 'office' || this.mode !== 'walk' || !this.sys.isActive() || isTyping(e.target) || has('rd-sheet-open') || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.querySelector('#round .rd-over')) return; const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (k === 'e' || k === ' ' || k === 'enter') { if (this.near && !(e.target && e.target.closest && e.target.closest('button'))) { e.preventDefault(); this.use(); } }
    };
    window.addEventListener('keydown', onKey); this.events.once('shutdown', () => window.removeEventListener('keydown', onKey));
    this.input.on('pointerdown', (p) => { this.down = { x: p.x, y: p.y, t: p.downTime }; });
    this.input.on('pointerup', (p) => {
      const d = this.down; this.down = null; if (world.hud?.speech?.tookTap() || !d || !(this.mode === 'walk' || this.mode === 'talk') || has('rd-sheet-open')) return;
      if (Math.hypot(p.x - d.x, p.y - d.y) > 12 * (world.px || 1) || p.upTime - d.t > 450) return; this.tap(p.worldX, p.worldY);
    });
  }
  tap(x, y) {
    // on someone or something: go there and use it
    let hit = null, hd = 1e9; for (const t of this.targets()) { const top = t.kind === 'look' || t.kind === 'desk' ? (t.top ?? t.y - 24) - 4 : t.y - 30, w = t.kind === 'look' || t.kind === 'desk' ? 20 : 11; if (Math.abs(x - t.x) < w && y > top && y < t.y + 6) { const d = Math.hypot(x - t.x, y - (t.y + top) / 2); if (d < hd) { hd = d; hit = t; } } }
    // in the middle of a talk: a tap on someone else goes to them, on the person you're with does nothing, anywhere else steps away
    if (this.mode === 'talk') { if (hit && hit.kind === 'person') { if (hit.id !== this.modeId) bus.emit('floor:use', { kind: 'person', id: hit.id }); } else bus.emit('floor:use', { kind: 'away' }); return; }
    if (hit) { if (hit === this.near || (this.near && hit.kind === this.near.kind && hit.id === this.near.id)) this.use(hit); else this.go(hit); return; }
    const front = y > this.f.door.y - 8 && Math.abs(x - this.f.door.x) < 30; if (front) { this.go({ kind: 'door' }); return; }
    const pts = route(this.f.nav, this.px, this.py, x, y); if (!pts) return; sfx('click'); this.path = { pts, i: 0 };
    const last = pts[pts.length - 1] || [x, y]; this.target?.destroy(); this.target = this.add.image(last[0], last[1], 'fx_marker').setDepth(-4).setAlpha(0.9); this.tweens.add({ targets: this.target, alpha: 0, scale: 0.6, delay: 250, duration: 400, onComplete: (tw, [o]) => o.destroy() });
  }
  readInput() {
    let { x, y, run } = held.read(), a = 1; const j = world.hud?.joyState; if (!x && !y && j && j.active && j.mag > 0.18) { x = j.x; y = j.y; run = j.run; a = Math.min(1, j.mag / 0.7); }
    const l = Math.hypot(x, y); if (l > 0) { x /= l; y /= l; } return { x: x * a, y: y * a, run, on: l > 0 };
  }

  // ------------------------------------------------------------------ modes
  setMode({ mode = 'walk', id = null } = {}) {
    if (!this.player) return; const was = this.mode, wasId = this.modeId; this.mode = mode; this.modeId = id; this.near = null; this.shown = undefined; bus.emit('floor:near', null);
    if (mode !== 'walk') { this.path = null; }
    if (was === 'talk' && (mode !== 'talk' || wasId !== id)) { const p = this.people.get(slug(wasId)); if (p) { this.stopTalk(p); this.face(p, p.home.facing); } }
    if (mode === 'talk') { const p = this.people.get(slug(id)); if (p) this.goTalk(p); }
    if (mode === 'desk' && was !== 'desk') this.gather(true);
    if (mode !== 'desk' && this.gathered) this.gather(false);
    this.drawMarks();
  }
  // Walk over to whoever the talk is with: the panel is already open, so nobody waits for this.
  goTalk(p) {
    const s = p.stand || { x: p.s.x, y: p.s.y + 20 }, d = Math.hypot(this.px - s.x, this.py - s.y), near = Math.hypot(this.px - p.s.x, this.py - p.s.y) < 30;
    const done = () => { const dx = p.s.x - this.px, dy = p.s.y - this.py; this.facing = Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); this.syncPlayer(); if (!p.sit) this.faceToward(p, this.px, this.py); };
    if (near || d < 6) { done(); return; }
    const pts = route(this.f.nav, this.px, this.py, s.x, s.y);
    if (!pts || world.reducedMotion || world.fast) { this.px = s.x; this.py = s.y; done(); this.aim(1); return; }
    this.path = { pts: [...pts, [s.x, s.y]], i: 0, fast: true, done };
  }
  // Documents are written in the project room. Everyone you're working with is round the table; afterwards they go back.
  gather(on) {
    this.gathered = on; const seats = this.plan.meet || []; let i = 0;
    for (const p of this.castPeople()) {
      const s = on ? seats[i++] : null; if (on && !s) continue; this.stopTalk(p); p.walkToken = (p.walkToken || 0) + 1; this.tweens.killTweensOf(p.s);
      if (on) { p.away = p.away || p.home; p.home = { x: s[0] * U, y: s[1] * U, facing: s[2] || 'down' }; if (p.sit) { p.sitting = false; p.sh.setVisible(true); } }
      else if (p.away) { p.home = p.away; p.away = null; }
      p.s.setPosition(p.home.x, p.home.y).setDepth(p.home.y); p.sh.setPosition(p.home.x, p.home.y - 1); p.baseY = p.home.y; this.face(p, p.home.facing); if (!on && p.sit) this.sitDown(p);
    }
    const dk = this.plan.desk; if (on && dk) { this.px = dk.x * U; this.py = dk.y * U; this.facing = dk.face || 'up'; this.walkIn = null; this.path = null; this.vx = this.vy = 0; this.syncPlayer(); this.aim(1); }
    if (this.payload.at) this.payload.at = null;
  }
  face(p, dir) { this.rest(p, dir); }
  faceToward(p, tx, ty) { this.face(p, dir8(tx - p.s.x, ty - p.s.y)); }

  route(x0, y0, x1, y1) { const p = route(this.f.nav, x0, y0, x1, y1); return p ? [...p, [x1, y1]] : [[x1, y1]]; }
  walk(p, pts, speed = 62) {
    const token = (p.walkToken = (p.walkToken || 0) + 1); this.stopTalk(p); this.tweens.killTweensOf(p.s);
    return new Promise((res) => {
      const step = (i) => {
        if (p.walkToken !== token) { res(false); return; } if (i >= pts.length) { res(true); return; } if (!this.sys.isActive() || !p.s.active || !p.s.anims) { res(false); return; }
        const [x, y] = pts[i], dx = x - p.s.x, dy = y - p.s.y, d = Math.hypot(dx, dy), dir = dir8(dx, dy);
        p.dir = dir; playPerson(p.s, 'walk', dir, { speed: speed / 74 });
        this.tweens.add({ targets: p.s, x, y, duration: world.reducedMotion ? 1 : Math.max(50, d / speed * 1000), onUpdate: () => { p.s.setDepth(p.s.y); p.sh?.setPosition(p.s.x, p.s.y - 1); }, onComplete: () => step(i + 1) });
      };
      step(0);
    }).then((done) => { if (done && p.s.active) this.rest(p); return done; });
  }
  async arrive(p) {
    if (p.inRoom && p.s.visible) return; p.inRoom = true; const d = this.f.door, near = this.plan.exec && this.mode === 'desk';
    // while a document is up you are in the project room: people come in through its door, not from the street
    const from = near ? (this.route(d.inside.x, d.inside.y, p.home.x, p.home.y).slice(-3)[0] || [d.x, d.y + 30]) : [d.x, d.y + 30];
    p.s.setVisible(true).setPosition(from[0], from[1]); p.sh?.setVisible(true).setPosition(from[0], from[1] - 1); FX.emote(this, p.s, 'new_fact', 900);
    const done = await this.walk(p, near ? this.route(from[0], from[1], p.home.x, p.home.y) : [[d.x, d.y - 10], ...this.route(d.inside.x, d.inside.y, p.home.x, p.home.y)], 74);
    if (done && p.inRoom) { p.baseY = p.s.y; this.faceToward(p, this.px, this.py - 8); }
  }
  async leave(p) {
    if (!p.inRoom) return; p.inRoom = false; const d = this.f.door;
    const done = await this.walk(p, [...this.route(p.s.x, p.s.y, d.inside.x, d.inside.y), [d.x, d.y + 30]], 90); if (done && !p.inRoom) { p.s.setVisible(false); p.sh?.setVisible(false); }
  }
  stopTalk(p) { if (p.talk) { p.talk.remove(); p.talk = null; this.rest(p); } }
  anchorFor(personId) { const p = this.people.get(slug(personId)) || this.staff.find(s => s.staffId === personId); if (!p) return null; const a = spriteAnchor(this, p.s); return () => (p.inRoom || p.s.visible ? a() : null); }
  anchorAt(x, y) { return () => { const cam = this.cameras.main, r = this.game.canvas.getBoundingClientRect(), v = cam.worldView, sx = r.width / this.scale.width, sy = r.height / this.scale.height; return { x: r.left + (x - v.x) * cam.zoom * sx, top: r.top + (y - v.y) * cam.zoom * sy, bottom: r.top + (y + 4 - v.y) * cam.zoom * sy }; }; }
  bubbleBounds(topPad = 0) { return () => { const r = this.game.canvas.getBoundingClientRect(), v = this.view(); const k = world.px || 1; return { left: Math.max(0, r.left + v.left / k), right: Math.min(window.innerWidth, r.right), top: r.top + Math.max(topPad * uiK(), v.top / k), bottom: r.top + v.bottom / k }; }; }

  onSpeaker({ personId, state } = {}) {
    const p = this.people.get(slug(personId)); if (!p) return; p.lastSpoke = this.time.now;
    for (const q of new Set(this.people.values())) if (q !== p && q.talk) this.stopTalk(q);
    switch (state) { case 'arrive': this.arrive(p); return; case 'leave': this.stopTalk(p); this.leave(p); return; case 'idle': this.stopTalk(p); return; }
    if (!p.inRoom) this.arrive(p);
    if (p.id !== 'player' && !p.sitting && !this.tweens.isTweening(p.s)) this.faceToward(p, this.px, this.py - 8);
    this.stopTalk(p); if (world.reducedMotion || this.tweens.isTweening(p.s)) { FX.emote(this, p.s, state); return; }
    const m = SAYS[state] || SAYS.talk; this.act(p, m[0], { times: m[1], face: m[2] || null });
    FX.emote(this, p.s, state);
  }
  onPhase({ phase } = {}) {
    if (phase === 'exec' && this.execPerson) {
      const e = this.execPerson; if (!e.inRoom || !e.s.visible) this.arrive(e);
      for (const q of new Set(this.people.values())) if (q !== e && q.id !== 'player' && q.inRoom) this.faceToward(q, e.home.x, e.home.y - 6);
    }
    if (phase === 'review' || phase === 'exec') {
      if (!this.teammate) {
        const tm = this.payload.teammate || {}, q = this.plan.teammate || this.plan.desk, d = this.f.door;
        this.teammate = this.addPerson(tm.id || 'sam_fde', tm.name || 'Sam', tm.role || 'Senior FDE', tm.spec || this.spec('sam', 'senior FDE'), d.x, d.y + 30, 'up', ['teammate', 'sam_fde', tm.name, ...(this.people.has('sam') ? [] : ['sam'])]);
        this.teammate.inRoom = false; this.teammate.s.setVisible(false); this.teammate.sh.setVisible(false); this.teammate.home = { x: q.x * U, y: q.y * U, facing: q.face || 'right' };
      }
      this.arrive(this.teammate);
    }
    if (phase === 'debrief' || phase === 'judging') for (const q of new Set(this.people.values())) if (q.id !== 'player' && q.inRoom) this.faceToward(q, this.px, this.py - 8);
  }
  async courier() {
    const c = this.addPerson('courier_' + Date.now(), 'Courier', 'Courier', this.spec('courier', 'Courier'), 0, 0, 'up'), pts = this.route(this.f.door.inside.x, this.f.door.inside.y, this.px + 18, this.py - 2), from = pts.slice(-3)[0]; c.s.setPosition(from[0], from[1]);
    const env = frame('ui', 'envelope'), img = env ? this.add.image(c.s.x + 6, c.s.y - 14, env.key, env.frame).setDisplaySize(10, 10).setDepth(8900) : null, follow = () => img && img.active && img.setPosition(c.s.x - 7, c.s.y - 13); this.events.on('update', follow);
    await this.walk(c, pts.slice(-2), 80); this.face(c, 'left'); follow(); actPerson(c.s, 'hand', { dir: 'left' }); FX.emote(this, c.s, 'new_fact', 900); this.events.off('update', follow);
    if (img && img.active) { FX.sparkle(this, img.x, img.y, 8); this.tweens.add({ targets: img, x: this.px + 4, y: this.py - 16, alpha: 0, delay: 200, duration: 700, onComplete: () => img.destroy() }); }
    await new Promise(r => this.time.delayedCall(600, r)); await this.walk(c, [from], 80); c.s.destroy(); c.sh?.destroy(); c._emote?.destroy(); this.people.delete(slug(c.id));
  }
  onFx(p) {
    const type = p?.type, cam = this.cameras.main;
    if (type === 'shake') FX.shake(this, 160, 0.004); if (type === 'stamp') FX.stamp(this, p.ok !== false && p.verdict !== 'fail'); if (type === 'confetti') FX.confetti(this, cam.worldView.centerX, cam.worldView.y + 6, 80);
    if (type === 'curveball') this.courier(); if (type === 'levelup') FX.levelUp(this);
    if (type === 'reveal') { const sp = [...this.people.values()].filter(q => q.lastSpoke).sort((a, b) => b.lastSpoke - a.lastSpoke)[0]; FX.sparkle(this, sp ? sp.s.x : this.px, (sp ? sp.s.y : this.py) - 24, 16); }
  }
  applyMotion() { if (world.reducedMotion && this.people) for (const q of new Set(this.people.values())) this.stopTalk(q); }

  // ------------------------------------------------------------------ every frame
  syncPlayer(moving = 0, dt = 0) {
    const s = this.player; s.setPosition(this.px, this.py).setDepth(this.py); this.playerShadow.setPosition(this.px, this.py - 1);
    if (!dt) { playPerson(s, 'idle', this.facing); return; }
    if (moving <= 8 && this.path) return; // turning a corner on the way
    if (moving <= 8 && this.mode === 'talk') { playPerson(s, 'listen', this.facing); return; }
    if (moving <= 8 && s.anims.currentAnim?.key.includes('_listen_')) playPerson(s, 'idle', this.facing);
    stepPerson(s, moving > 8 ? this.vx : 0, moving > 8 ? this.vy : 0, { run: moving > (WALK + RUN) / 2, dt, face: moving > 8 ? null : this.facing, still: world.reducedMotion });
  }
  update(time, delta) {
    if (!this.player?.active) return; const dt = Math.min(0.05, delta / 1000), walkMode = this.mode === 'walk' && !has('rd-sheet-open') && !document.querySelector('#round .rd-over');
    let vx = 0, vy = 0; const inp = walkMode ? this.readInput() : { on: false }, ride = world.ride || 1;
    if (this.walkIn) { const dy = this.walkIn.y - this.py; if (inp.on || Math.abs(dy) < 1.5) this.walkIn = null; else vy = Math.sign(dy) * 70; }
    if (inp.on) { this.path = null; const sp = (inp.run ? RUN : WALK) * ride; vx = inp.x * sp; vy = inp.y * sp; }
    else if (this.path && (walkMode || this.mode === 'talk')) {
      const P = this.path, q = P.pts[P.i];
      if (!q) { this.path = null; if (P.done) P.done(); if (P.then) { this._tn = -1; const t = this.targets().find(x => x.kind === P.then.kind && x.id === P.then.id); this.use(t || P.then); } }
      else { const dx = q[0] - this.px, dy = q[1] - this.py, d = Math.hypot(dx, dy), sp = P.fast ? GUIDED : (P.pts.length - P.i > 3 ? RUN : WALK * 1.15) * ride; if (d < 2.5) P.i++; else { vx = dx / d * Math.min(sp, d / dt); vy = dy / d * Math.min(sp, d / dt); } }
    }
    const k = 1 - Math.exp(-(inp.on ? 16 : 26) * dt); if (this.path || this.walkIn) { this.vx = vx; this.vy = vy; } else { this.vx = (this.vx || 0) + (vx - (this.vx || 0)) * k; this.vy = (this.vy || 0) + (vy - (this.vy || 0)) * k; } if (!vx && !vy && Math.hypot(this.vx, this.vy) < 5) this.vx = this.vy = 0;
    if (this.vx || this.vy) {
      if (this.path || this.walkIn) { this.px += this.vx * dt; this.py += this.vy * dt; } else { const r = slide(this.f.solids, this.px, this.py, this.vx * dt, this.vy * dt); if (r.bx) this.vx = 0; if (r.by) this.vy = 0; this.px = r.x; this.py = r.y; }
      const ax = Math.abs(this.vx), ay = Math.abs(this.vy); if (ax > ay * 1.2) this.facing = this.vx < 0 ? 'left' : 'right'; else if (ay > ax * 1.2) this.facing = this.vy < 0 ? 'up' : 'down';
      this.stepD = (this.stepD || 0) + Math.hypot(this.vx, this.vy) * dt; if (this.stepD > 15) { this.stepD = 0; sfx('step', { vol: 0.07 }); }
    }
    this.syncPlayer(Math.hypot(this.vx || 0, this.vy || 0), dt);
    // out of the front door
    if (this.py > this.f.door.y + 5 && !this.walkIn && !this.leaving && this.mode === 'walk') { this.leaving = true; bus.emit('floor:use', { kind: 'door', id: 'door' }); }
    if (walkMode && !this.leaving) this.checkNear(); else if (this.shown) { this.shown = null; this.near = null; bus.emit('floor:near', null); }
    this.moveStaff(dt, delta); this.moveExtras(dt); this.fadeFront(dt); this.updateViews(dt);
    const calm = world.reducedMotion; for (const m of this.spark) { m.y = m.base - (m.t.kind === 'look' ? 0 : calm ? 0 : Math.abs(Math.sin(time / 260 + m.k)) * 3); if (m.t.kind === 'look') m.setAlpha(calm ? 0.9 : 0.35 + 0.65 * Math.abs(Math.sin(time / 420 + m.k))).setScale(calm ? 1 : 0.8 + 0.5 * Math.abs(Math.sin(time / 420 + m.k))); if (m.t.p) { m.x = m.t.p.s.x; } }
    this.marks.setVisible(this.mode === 'walk');
    for (const q of [...new Set(this.people.values())]) if (q.s._emote) q.s._emote.setPosition(q.s.x, q.s.y - 34);
    this.aim(calm ? 1 : 1 - Math.exp(-7 * dt));
  }
  checkNear() {
    this._tn = -1; const t = this.path && this.path.fast ? null : this.findNear(), key = t ? t.kind + ':' + t.id : null; this.near = t;
    if (key === this.shown) return; this.shown = key; if (t) sfx('pop', { vol: 0.4 });
    bus.emit('floor:near', t ? { kind: t.kind, id: t.id, label: t.label, sub: t.sub, look: t.look } : null);
  }
  moveStaff(dt, delta) {
    for (const p of this.staff) {
      this.dusk(p.s); if (p.busy) continue;
      if (!p.walk) {
        // hands at work, and a look up when you come close
        const close = Math.hypot(this.px - p.s.x, this.py - p.s.y) < 30; if (!p.sit && close !== p.close) { p.close = close; if (close) this.faceToward(p, this.px, this.py); else this.face(p, p.home.facing); }
        continue;
      }
      if (world.reducedMotion) continue; const close = Math.hypot(this.px - p.s.x, this.py - p.s.y) < 20;
      if (close) { if (!p.close) { p.close = true; this.faceToward(p, this.px, this.py); } continue; } if (p.close) { p.close = false; if (p.pts) playPerson(p.s, 'walk', p.dir); }
      if (p.wait > 0) { p.wait -= delta; if (p.wait <= 0) { p.leg = (p.leg + 1) % p.walk.length; const q = p.walk[p.leg]; p.pts = this.route(p.s.x, p.s.y, q.x, q.y); p.i = 0; } continue; }
      const q = p.pts && p.pts[p.i]; if (!q) { const w = p.walk[p.leg]; p.pts = null; p.wait = w.ms || 2500; this.face(p, w.face || 'down'); continue; }
      const dx = q[0] - p.s.x, dy = q[1] - p.s.y, d = Math.hypot(dx, dy); if (d < 1) { p.i++; continue; }
      const m = Math.min(d, STAFF * dt); p.s.x += dx / d * m; p.s.y += dy / d * m; p.s.setDepth(p.s.y); p.sh.setPosition(p.s.x, p.s.y - 1);
      p.dir = dir8(dx, dy); playPerson(p.s, 'walk', p.dir, { speed: 0.7 });
    }
  }
  // Tall things in front of you go see-through while you are behind them.
  fadeFront(dt) {
    const x = this.px, y = this.py; for (const o of this.fades) { const over = o.depth > y && x > o.x + 3 && x < o.x + o.displayWidth - 3 && y - 24 < o.y + o.displayHeight - 8 && y > o.y + 8 && !(o.head && y < o.y + 20), a = over ? 0.45 : 1; if (o.alpha !== a) o.alpha += (a - o.alpha) * Math.min(1, dt * 10); if (Math.abs(o.alpha - a) < 0.02) o.alpha = a; }
  }
  // Someone you are chatting with stops what they're doing and looks at you.
  hold(id, on) {
    const p = this.staff.find(s => s.staffId === id) || this.people.get(slug(id)); if (!p) return; p.busy = on;
    if (on) { if (!p.sitting) this.faceToward(p, this.px, this.py); this.vx = this.vy = 0; } else if (!p.walk && !p.sitting) this.face(p, p.home.facing); else if (p.walk && !p.pts) p.wait = Math.max(p.wait || 0, 900);
  }
  // kept for tests: the walking grid as the officewalk test reads it
  navGrid() { return { g: this.f.nav, C: 8, ox: 0 }; }
  probe() { const q = this.f.solids; return { blocked: (x, y) => blocked(q, x, y), slide: (x, y, dx, dy) => slide(q, x, y, dx, dy) }; }
  where() { return { x: Math.round(this.px), y: Math.round(this.py), facing: this.facing }; }
}
const FLOOR_INFO = notes('floors'), PIECE_INFO = notes('pieces'); // by picture
// one floor's picture and one sheet of furniture are kept at a time: they are large
const only = (T, start, key) => { for (const k of T.getTextureKeys()) if (k.startsWith(start) && k !== key) T.remove(k); };
