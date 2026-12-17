// The client team's room, shown in the top band during an engagement. Reacts to round:speaker, round:phase, fx.
import Phaser from 'phaser';
import { bus } from '../bus.js';
import { A, tileGid, frame, originOf, ensurePerson } from '../world/assets.js';
import { listCompanies } from '../core/progress.js';
import { world } from '../world/state.js';
import { hashStr } from '../world/util.js';
import * as FX from '../world/fx.js';

const T = 16, RW = 12, RH = 10;
const FLOOR = { 'financial services': 'floor_carpet_a', healthcare: 'floor_tile', insurance: 'floor_carpet_b', legal: 'floor_wood' };
const DOOR = { x: 2 * T + 8, y: 9 * T + 14 };
const PLAYER_SPOT = { x: 2 * T + 8, y: 8 * T + 12 };
const OUTSIDE = { x: 2 * T + 8, y: 11 * T + 8 };
const slug = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');

export class OfficeScene extends Phaser.Scene {
  constructor() { super('Office'); }
  init(data) { this.payload = data || {}; }

  create() {
    const d = this.payload;
    let co = null; try { co = listCompanies().find(c => c.id === d.scenarioId); } catch (e) { /* progress not ready */ }
    this.vertical = co?.vertical || 'financial services';
    this.people = new Map();
    this.buildRoom();
    this.buildFurniture();
    this.buildCast(d);
    this.buildLabel(co?.company);
    this.buildCamera();
    const off = [];
    off.push(bus.on('round:speaker', (p) => this.onSpeaker(p)));
    off.push(bus.on('round:phase', (p) => this.onPhase(p)));
    off.push(bus.on('fx', (p) => { if (this.sys.isActive()) this.onFx(p); }));
    this.events.once('shutdown', () => { off.forEach(f => f && f()); this.scale.off('resize', this.layout, this); });
    this.idleT = 2000;
    world.office = this;
  }

  buildRoom() {
    const map = this.make.tilemap({ tileWidth: T, tileHeight: T, width: RW, height: RH });
    const sets = A.tilesets.map(ts => map.addTilesetImage(ts.key, ts.key, T, T, 0, 0, ts.firstgid));
    const layer = map.createBlankLayer('room', sets, 0, 0);
    const floor = FLOOR[this.vertical] || 'floor_wood';
    for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) {
      let n = floor;
      if (y === 0 || x === 0 || x === RW - 1) n = 'wall_top';
      else if (y === 1) n = [2, 3, 8, 9].includes(x) ? 'wall_window' : 'wall_face';
      else if (y === RH - 1) n = x === 2 ? floor : 'wall_top';
      else if (y >= 6 && y <= 7 && x >= 4 && x <= 7) n = 'rug';
      layer.putTileAt(tileGid(n, x, y), x, y);
    }
    layer.setDepth(-10);
    // side and front walls: solid wall tops (a stacked tile reads as stripes)
    const g = this.add.graphics().setDepth(-9);
    const wall = 0x2a2b40, edge = 0x4a4c6a, shadowC = 0x17182a;
    g.fillStyle(wall).fillRect(0, T, T, (RH - 1) * T).fillRect((RW - 1) * T, T, T, (RH - 1) * T);
    g.fillRect(0, (RH - 1) * T, 2 * T, T).fillRect(3 * T, (RH - 1) * T, (RW - 3) * T, T);
    g.fillStyle(edge).fillRect(T - 2, T, 2, (RH - 2) * T + 2).fillRect((RW - 1) * T, T, 2, (RH - 2) * T + 2);
    g.fillRect(T - 2, (RH - 1) * T, T + 2, 2).fillRect(3 * T, (RH - 1) * T, (RW - 4) * T + 2, 2);
    g.fillStyle(shadowC).fillRect(0, RH * T - 2, RW * T, 2);
    // the company's name above the room when the band has space for it
    // night: tint the windows a little when it is dark outside
    const dark = world.darkness || 0;
    if (dark > 0.3) for (const x of [2, 3, 8, 9]) this.add.rectangle(x * T, T, T, T, 0x1a2350, Math.min(0.55, dark * 0.6)).setOrigin(0).setDepth(-9);
    // hide anything walking outside the room (below the front wall)
    this.add.rectangle(-200, RH * T, RW * T + 400, 400, 0x0f1018).setOrigin(0).setDepth(5000);
    this.add.rectangle(-200, -200, 200, RH * T + 400, 0x0f1018).setOrigin(0).setDepth(5000);
    this.add.rectangle(RW * T, -200, 200, RH * T + 400, 0x0f1018).setOrigin(0).setDepth(5000);
    this.add.rectangle(-200, -200, RW * T + 400, 200, 0x0f1018).setOrigin(0).setDepth(5000);
  }
  put(name, x, y, depth) {
    const f = frame('props', name); if (!f) return null;
    const [ox, oy] = originOf(f.meta);
    return this.add.image(x, y, f.key, f.frame).setOrigin(ox, oy).setDepth(depth ?? y);
  }
  buildFurniture() {
    this.put('whiteboard', 6 * T, 2 * T + 2, 20);
    this.put('bookshelf', 10 * T - 2, 3 * T + 12);
    this.put('plant_pot', 1 * T + 8, 3 * T + 6);
    this.put('water_cooler', 1 * T + 8, 5 * T + 8);
    this.put('plant_pot', 10 * T + 8, 8 * T + 14);
    this.put('desk_computer', 3 * T + 12, 5 * T + 12);
    this.put('desk_computer', 8 * T + 4, 5 * T + 12);
    this.put('chair', 3 * T + 4, 4 * T + 10, 4 * T + 2);
    this.put('chair', 7 * T + 12, 4 * T + 10, 4 * T + 2);
    this.put('door_mat', DOOR.x, 9 * T + 4, 1);
    this.whiteboardAt = { x: 6 * T, y: 1 * T + 8 };
  }
  spots(n) {
    // [x, y, facing]
    const s = [[3 * T + 2, 4 * T + 12, 'down'], [7 * T + 10, 4 * T + 12, 'down'], [4 * T + 8, 2 * T + 14, 'down'], [9 * T + 12, 7 * T + 4, 'left']];
    return s.slice(0, Math.max(n, 0));
  }
  addPerson(id, name, role, spec, x, y, facing = 'down', aliases = []) {
    let sp = spec; if (!sp) { try { sp = A.people.lookFor(id, role || ''); } catch (e) { sp = null; } }
    const key = ensurePerson(this, 'ppl_o_' + slug(id) + '_' + (hashStr(JSON.stringify(sp || id)) % 9999), sp || A.people.lookFor(id, role || ''));
    const s = this.add.sprite(x, y, key, 0).setOrigin(0.5, 1).setDepth(y);
    s.play(`${key}_idle_${facing}`);
    const person = { id, name, role, key, s, home: { x, y, facing }, dir: facing, inRoom: true };
    for (const a of [id, ...aliases]) if (a) this.people.set(slug(a), person);
    return person;
  }
  buildCast(d) {
    const cast = Array.isArray(d.cast) ? d.cast : [];
    const exec = d.executive || null;
    const execInCast = exec && cast.find(c => c.id === exec.id || slug(c.name) === slug(exec.name));
    this.spots(cast.length).forEach(([x, y, f], i) => {
      const c = cast[i];
      this.addPerson(c.id, c.name, c.role, c.spec, x, y, f, [c.name]);
    });
    // extra cast beyond 4 stand near the bookshelf
    cast.slice(4).forEach((c, i) => this.addPerson(c.id, c.name, c.role, c.spec, 9 * T + 4 - i * 12, 4 * T + 2, 'down', [c.name]));
    if (exec) {
      if (execInCast) { const p = this.people.get(slug(execInCast.id)); for (const a of [exec.id, 'exec', 'executive', exec.name]) if (a) this.people.set(slug(a), p); this.execPerson = p; }
      else {
        this.execPerson = this.addPerson(exec.id || 'exec', exec.name, exec.role || 'Executive', exec.spec, OUTSIDE.x, OUTSIDE.y, 'up', ['exec', 'executive', exec.name]);
        this.execPerson.inRoom = false; this.execPerson.s.setVisible(false); this.execPerson.home = { x: 6 * T + 8, y: 7 * T + 12, facing: 'left' };
      }
    }
    // the player stands just inside the door
    const pk = ensurePerson(this, 'ppl_player', A.people.PLAYER_SPEC);
    this.player = this.add.sprite(PLAYER_SPOT.x, PLAYER_SPOT.y, pk, 0).setOrigin(0.5, 1).setDepth(PLAYER_SPOT.y);
    this.player.play(`${pk}_idle_up`);
    this.pkey = pk;
    this.people.set('player', { id: 'player', key: pk, s: this.player, home: { ...PLAYER_SPOT, facing: 'up' }, dir: 'up', inRoom: true });
    // entrance: the player steps in through the door
    if (!world.reducedMotion && !d.noEntrance) {
      this.player.y = DOOR.y + 10; this.player.play(`${pk}_walk_up`);
      this.tweens.add({ targets: this.player, y: PLAYER_SPOT.y, duration: 520, ease: 'Sine.easeOut', onComplete: () => { if (this.player?.active) this.player.play(`${pk}_idle_up`); } });
    }
  }
  buildLabel(name) {
    if (!name) return;
    const key = FX.textTexture(this, 'office_lbl_' + hashStr(name), name.toUpperCase(), { color: '#f4f1e8', scale: 1 });
    this.label = this.add.image(RW * T / 2, -8, key).setOrigin(0.5, 1).setDepth(5001);
    const bar = this.add.rectangle(RW * T / 2, -4, Math.min(RW * T, this.label.width + 16), 2, 0xf2c14e).setDepth(5001);
    this.labelBar = bar;
  }
  buildCamera() {
    this.cameras.main.setRoundPixels(true).setBackgroundColor('#0f1018');
    this.layout();
    this.scale.on('resize', this.layout, this);
  }
  layout() {
    const cam = this.cameras.main; const { width, height } = this.scale.gameSize;
    cam.setSize(width, height);
    const z = Math.max(1, Math.floor(Math.min(width / (RW * T), height / (RH * T))));
    cam.setZoom(z);
    const spare = height / z - RH * T;
    const withLabel = spare >= 26 && this.label;
    if (this.label) { this.label.setVisible(!!withLabel); this.labelBar.setVisible(!!withLabel); }
    cam.centerOn(RW * T / 2, RH * T / 2 - (withLabel ? 12 : 0));
  }

  // ------------------------------------------------------------------ people
  face(p, dir) { if (!p.s?.active || !p.s.anims) return; p.dir = dir; p.s.play(`${p.key}_idle_${dir}`, true); }
  faceToward(p, tx, ty) {
    const dx = tx - p.s.x, dy = ty - p.s.y;
    this.face(p, Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'));
  }
  walk(p, pts, speed = 48) {
    return new Promise((res) => {
      const rm = world.reducedMotion;
      const step = (i) => {
        if (i >= pts.length) { res(); return; }
        if (!this.sys.isActive() || !p.s.active || !p.s.anims) { res(); return; }
        const [x, y] = pts[i];
        const dx = x - p.s.x, dy = y - p.s.y, d = Math.hypot(dx, dy);
        const dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
        p.dir = dir; p.s.play(`${p.key}_walk_${dir}`, true);
        this.tweens.add({ targets: p.s, x, y, duration: rm ? 1 : Math.max(60, (d / speed) * 1000), onUpdate: () => p.s.setDepth(p.s.y), onComplete: () => step(i + 1) });
      };
      step(0);
    });
  }
  async arrive(p, home = p.home) {
    if (p.inRoom && p.s.visible) return;
    p.inRoom = true;
    p.s.setVisible(true).setPosition(OUTSIDE.x, OUTSIDE.y);
    FX.emote(this, p.s, 'new_fact', 900);
    await this.walk(p, [[DOOR.x, DOOR.y - 4], [DOOR.x + 14, DOOR.y - 14], [home.x, home.y]]);
    this.faceToward(p, this.player.x, this.player.y - 8);
  }
  async leave(p) {
    if (!p.inRoom) return;
    p.inRoom = false;
    await this.walk(p, [[DOOR.x + 14, DOOR.y - 14], [DOOR.x, DOOR.y - 2], [OUTSIDE.x, OUTSIDE.y]]);
    p.s.setVisible(false);
  }
  stopTalk(p) {
    if (p.talk) { p.talk.remove(); p.talk = null; p.s.y = p.baseY ?? p.s.y; }
  }
  onSpeaker({ personId, state } = {}) {
    const p = this.people.get(slug(personId));
    if (!p) return;
    p.lastSpoke = this.time.now;
    for (const q of new Set(this.people.values())) if (q !== p && q.talk) this.stopTalk(q);
    switch (state) {
      case 'arrive': this.arrive(p); return;
      case 'leave': this.stopTalk(p); this.leave(p); return;
      case 'idle': this.stopTalk(p); this.face(p, p.home.facing); return;
    }
    if (!p.inRoom) { this.arrive(p); }
    if (p !== this.people.get('player')) this.faceToward(p, this.player.x, this.player.y - 8);
    if (state === 'talk' || state === 'new_fact' || state === 'vague' || state === 'lean_in' || state === 'pitched' || state === 'redirect') {
      this.stopTalk(p);
      if (!world.reducedMotion && state === 'talk') {
        p.baseY = p.s.y;
        p.talk = this.tweens.add({ targets: p.s, y: p.baseY - 1, duration: 140, yoyo: true, repeat: 9, onComplete: () => { p.talk = null; p.s.y = p.baseY; } });
      }
    }
    if (state === 'lean_in' && !world.reducedMotion) {
      const dx = Math.sign(this.player.x - p.s.x) * 3, dy = Math.sign(this.player.y - p.s.y) * 2;
      this.tweens.add({ targets: p.s, x: p.s.x + dx, y: p.s.y + dy, duration: 160, yoyo: true, hold: 900 });
    }
    if (state === 'new_fact' && !world.reducedMotion) this.tweens.add({ targets: p.s, y: p.s.y - 3, duration: 90, yoyo: true });
    if (state === 'redirect') this.time.delayedCall(700, () => this.face(p, p.dir === 'left' ? 'down' : 'left'));
    if (state === 'pitched' && !world.reducedMotion) this.tweens.add({ targets: p.s, x: p.s.x + 1, duration: 60, yoyo: true, repeat: 3 });
    FX.emote(this, p.s, state);
  }
  onPhase({ phase } = {}) {
    if (phase === 'exec' && this.execPerson) {
      const e = this.execPerson;
      if (!e.inRoom || !e.s.visible) this.arrive(e);
      else this.walk(e, [[e.home.x, e.home.y]]).then(() => this.faceToward(e, this.player.x, this.player.y));
      for (const q of new Set(this.people.values())) if (q !== e && q.id !== 'player' && q.inRoom) this.faceToward(q, e.home.x, e.home.y - 6);
    }
    if (phase === 'review') {
      if (!this.teammate) {
        let spec = null; try { spec = A.people.lookFor('sam', 'senior FDE'); } catch (e) { /* fallback below */ }
        const tm = this.payload.teammate || {};
        this.teammate = this.addPerson(tm.id || 'sam_fde', tm.name || 'Sam', tm.role || 'Senior FDE', tm.spec || spec, OUTSIDE.x, OUTSIDE.y, 'up', ['teammate', 'sam_fde', tm.name, ...(this.people.has('sam') ? [] : ['sam'])]);
        this.teammate.inRoom = false; this.teammate.s.setVisible(false);
        this.teammate.home = { x: 4 * T + 8, y: 8 * T + 10, facing: 'left' };
      }
      this.arrive(this.teammate);
    }
    if (phase === 'debrief' || phase === 'judging') {
      for (const q of new Set(this.people.values())) if (q.id !== 'player' && q.inRoom) this.faceToward(q, this.player.x, this.player.y - 8);
    }
  }
  async courier() {
    const spec = (() => { try { return A.people.lookFor('courier', 'Courier'); } catch (e) { return null; } })();
    const c = this.addPerson('courier_' + Date.now(), 'Courier', 'Courier', spec, OUTSIDE.x, OUTSIDE.y, 'up');
    c.inRoom = false;
    c.s.setVisible(true);
    const env = frame('ui', 'envelope');
    const envImg = env ? this.add.image(c.s.x + 6, c.s.y - 14, env.key, env.frame).setDepth(5001) : null;
    const follow = () => envImg && envImg.setPosition(c.s.x + 6, c.s.y - 14).setDepth(c.s.depth + 1);
    const ev = this.events.on('update', follow);
    await this.walk(c, [[DOOR.x, DOOR.y - 2], [DOOR.x + 18, PLAYER_SPOT.y - 2]], 70);
    this.face(c, 'left'); this.face(this.people.get('player'), 'right');
    FX.emote(this, c.s, 'new_fact', 900);
    this.events.off('update', follow);
    if (envImg) {
      await new Promise(r => this.tweens.add({ targets: envImg, x: this.player.x + 4, y: this.player.y - 16, duration: world.reducedMotion ? 1 : 300, ease: 'Quad.easeOut', onComplete: r }));
      FX.sparkle(this, envImg.x, envImg.y, 8);
      this.tweens.add({ targets: envImg, alpha: 0, delay: 900, duration: 300, onComplete: () => envImg.destroy() });
    }
    await new Promise(r => this.time.delayedCall(500, r));
    await this.walk(c, [[DOOR.x, DOOR.y - 2], [OUTSIDE.x, OUTSIDE.y]], 70);
    c.s.destroy(); c._emote?.destroy();
    this.face(this.people.get('player'), 'up');
  }
  onFx(p) {
    const type = p?.type; const cam = this.cameras.main;
    if (type === 'shake') FX.shake(this, 160, 0.006);
    if (type === 'stamp') FX.stamp(this, p.ok !== false && p.verdict !== 'fail');
    if (type === 'confetti') FX.confetti(this, cam.worldView.centerX, cam.worldView.y + 6, 80);
    if (type === 'curveball') this.courier();
    if (type === 'levelup') FX.levelUp(this);
    if (type === 'reveal') {
      const sp = [...this.people.values()].filter(q => q.lastSpoke).sort((a, b) => b.lastSpoke - a.lastSpoke)[0];
      const at = sp ? { x: sp.s.x, y: sp.s.y - 24 } : this.whiteboardAt;
      FX.sparkle(this, at.x, at.y, 16);
    }
  }
  applyMotion() { if (world.reducedMotion) for (const q of new Set(this.people.values())) this.stopTalk(q); }
  update(time, delta) {
    for (const q of new Set(this.people.values())) if (q.s._emote) q.s._emote.setPosition(q.s.x, q.s.y - 34);
    // idle life: someone looks around now and then
    this.idleT -= delta;
    if (this.idleT <= 0) {
      this.idleT = 2200 + Math.random() * 3000;
      const idle = [...new Set(this.people.values())].filter(q => q.id !== 'player' && q.inRoom && !q.talk && (!q.lastSpoke || time - q.lastSpoke > 4000) && !this.tweens.isTweening(q.s));
      const q = idle[(Math.random() * idle.length) | 0];
      if (q) { this.face(q, ['down', 'left', 'right', q.home.facing][(Math.random() * 4) | 0]); this.time.delayedCall(1400, () => { if (!q.talk && !this.tweens.isTweening(q.s)) this.face(q, q.home.facing); }); }
    }
  }
}
