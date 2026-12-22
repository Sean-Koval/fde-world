// The client team's room, shown in the top band during an engagement. Reacts to round:speaker, round:phase, fx.
import Phaser from 'phaser';
import { held } from '../world/held.js';
import { bus } from '../bus.js';
import { A, frame, originOf, ensurePerson, ensurePlayer } from '../world/assets.js';
import { attachFlair } from '../world/flair.js';
import { ensureInteriorTextures, companyTextures, layoutFor, viewDef, EX0, EY0, FACADE_H, STREET_H, RX0, RX1, FULL_W, DOOR_X0, DOOR_X1, SIDE, WALL_TOP, FRONT_Y } from '../art/interiors.js';
import { listCompanies } from '../core/progress.js';
import { world } from '../world/state.js';
import { hashStr } from '../world/util.js';
import * as FX from '../world/fx.js';
import { spriteAnchor, canvasBounds } from '../hud/speech.js';
import { Grid, astar, simplify } from '../world/pathfind.js';

const T = 16, RW = 12, RH = 10;
// The room's core is RW x RH tiles; wings widen it to RX0..RX1. The door is in the middle of the front wall.
const DX = (DOOR_X0 + DOOR_X1) / 2;
const DOOR = { x: DX, y: 9 * T + 14 };
const PLAYER_SPOT = { x: DX, y: 8 * T + 12 };
const OUTSIDE = { x: DX, y: 11 * T + 8 };
// Just inside the door, where walk-ins turn toward their spot.
export const DOOR_IN = { x: DX + 14, y: DOOR.y - 14 };
const topInset = () => {
  try {
    const b = document.body;
    if (!b.classList.contains('in-round') || b.classList.contains('look-calm') || !matchMedia('(min-aspect-ratio: 5/4) and (min-width: 820px)').matches) return 0;
    return parseFloat(getComputedStyle(b).getPropertyValue('--top-h')) || 54;
  } catch (e) { return 0; }
};
const slug = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');

export class OfficeScene extends Phaser.Scene {
  constructor() { super('Office'); }
  init(data) { this.payload = data || {}; }

  create() {
    const d = this.payload;
    let co = null; try { co = listCompanies().find(c => c.id === d.scenarioId); } catch (e) { /* progress not ready */ }
    this.vertical = co?.vertical || 'financial services';
    this.company = co?.company || '';
    this.layoutDef = layoutFor(this.vertical, this.payload.scenarioId);
    this.visit = this.teammate = this.execPerson = null;
    this.people = new Map();
    this.nav = null; // the scene object is reused between offices, so the walk grid is rebuilt per room
    ensureInteriorTextures(this);
    this.buildRoom();
    this.buildFurniture();
    this.buildCast(d);
    if (this.player) this.flair = attachFlair(this, { mode: 'office', keys: false });
    this.buildExterior();
    this.buildCamera();
    const off = [];
    off.push(bus.on('round:speaker', (p) => this.onSpeaker(p)));
    off.push(bus.on('round:phase', (p) => this.onPhase(p)));
    off.push(bus.on('fx', (p) => { if (this.sys.isActive()) this.onFx(p); }));
    this.events.once('shutdown', () => { off.forEach(f => f && f()); this.scale.off('resize', this.layout, this); });
    this.idleT = 2000;
    this.doorIn = DOOR_IN;
    world.office = this;
    if (d.phase) this.onPhase({ phase: d.phase });
    bus.emit('office:ready', this);
  }

  // the room itself is one baked image per company: floor, walls, windows and everything hung on the back wall
  buildRoom() {
    const tex = companyTextures(this, { id: this.payload.scenarioId || this.company || 'office', name: this.company, vertical: this.vertical, dark: world.darkness || 0 });
    this.texKeys = tex;
    this.add.image(RX0, 0, tex.room).setOrigin(0).setDepth(-10);
  }
  put(name, x, y, depth) {
    if (name.startsWith('int_')) {
      if (!this.textures.exists(name)) return null;
      return this.add.image(x, y, name).setOrigin(0.5, 1).setDepth(depth ?? y);
    }
    const f = frame('props', name); if (!f) return null;
    const [ox, oy] = originOf(f.meta);
    return this.add.image(x, y, f.key, f.frame).setOrigin(ox, oy).setDepth(depth ?? y);
  }
  buildFurniture() {
    const L = this.layoutDef;
    this.blockers = [];
    const keep = (img) => { if (img && img.displayWidth && img.name !== 'door_mat') this.blockers.push(img); };
    for (const [n, x, y, dp] of [...L.props, ...(L.wing || [])]) { const img = this.put(n, x, y, dp); if (img && n !== 'door_mat') keep(img); }
    // small per-company variation: where the plants go
    const alt = hashStr(String(this.payload.scenarioId || this.company)) & 1;
    for (const [n, x, y, dp] of (alt && L.decorB ? L.decorB : L.decor) || []) keep(this.put(n, x, y, dp));
    const wb = L.whiteboard;
    this.whiteboardAt = { x: wb.x + (wb.w >> 1), y: wb.y + (wb.h >> 1) };
  }
  spots(n) {
    // [x, y, facing]: stakeholders stand at their workstations
    const s = this.layoutDef.spots;
    return s.slice(0, Math.max(n, 0));
  }
  addPerson(id, name, role, spec, x, y, facing = 'down', aliases = []) {
    let sp = spec; if (!sp) { try { sp = A.people.lookFor(id, role || ''); } catch (e) { sp = null; } }
    const key = ensurePerson(this, 'ppl_o_' + slug(id) + '_' + (hashStr(JSON.stringify(sp || id)) % 9999), sp || A.people.lookFor(id, role || ''));
    const s = this.add.sprite(x, y, key, 0).setOrigin(0.5, 1).setScale(.5).setDepth(y);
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
    const extra = this.layoutDef.extra || [];
    cast.slice(4).forEach((c, i) => { const [ex, ey] = extra[i % Math.max(1, extra.length)] || [9 * T + 4 - i * 12, 4 * T + 2]; this.addPerson(c.id, c.name, c.role, c.spec, ex - (i >= extra.length ? 10 : 0), ey, 'down', [c.name]); });
    if (exec) {
      if (execInCast) { const p = this.people.get(slug(execInCast.id)); for (const a of [exec.id, 'exec', 'executive', exec.name]) if (a) this.people.set(slug(a), p); this.execPerson = p; }
      else {
        this.execPerson = this.addPerson(exec.id || 'exec', exec.name, exec.role || 'Executive', exec.spec, OUTSIDE.x, OUTSIDE.y, 'up', ['exec', 'executive', exec.name]);
        this.execPerson.inRoom = false; this.execPerson.s.setVisible(false); this.execPerson.home = { ...(this.layoutDef.exec || { x: 6 * T + 8, y: 7 * T + 12, facing: 'left' }) };
      }
    }
    // the player stands just inside the door
    const pk = ensurePlayer(this);
    this.player = this.add.sprite(PLAYER_SPOT.x, PLAYER_SPOT.y, pk, 0).setOrigin(0.5, 1).setScale(.5).setDepth(PLAYER_SPOT.y);
    this.player.play(`${pk}_idle_up`);
    this.pkey = pk;
    this.people.set('player', { id: 'player', key: pk, s: this.player, home: { ...PLAYER_SPOT, facing: 'up' }, dir: 'up', inRoom: true });
    // entrance: the player steps in through the door
    if (!world.reducedMotion && !d.noEntrance) {
      this.player.y = DOOR.y + 10; this.player.play(`${pk}_walk_up`);
      this.tweens.add({ targets: this.player, y: PLAYER_SPOT.y, duration: 520, ease: 'Sine.easeOut', onComplete: () => { if (this.player?.active) this.player.play(`${pk}_idle_up`); } });
    }
  }
  // the building around the room: facade + lit sign above, sky and neighbours behind, sidewalk and street below.
  // It sits above everything in the world (but under fx) so anyone walking outside the room stays hidden.
  buildExterior() {
    this.add.image(EX0, EY0, this.texKeys.ext).setOrigin(0).setDepth(5000);
    const dark = world.darkness || 0;
    const h = hashStr(String(this.payload.scenarioId || this.company));
    const lamp = dark > 0.35 ? 'lamp_lit' : 'lamp', lamps = [RX0 - 22, RX1 + 22];
    const street = [['bin', 130 + (h % 8), 182], ['flower_bed', 30 + (h % 12), 183], ['flower_bed', 170 - (h % 12), 183], ['bench', RX0 + 40, 181], ['mailbox', RX1 - 36, 182],
      ...lamps.map(x => [lamp, x, 184])];
    // the building's grounds either side: trees and bushes on the lawn, in front of the horizon
    const side = (k) => (k & 1 ? 1 : -1);
    const view = viewDef(this.payload.scenarioId);
    if (view.street) street.splice(0, street.length - lamps.length, ...view.street);
    (view.sideProps || [['tree_round', 34, 128], ['tree_pine', 96, 118], ['bush', 16, 156], ['tree_round', 150, 136], ['bush', 70, 150], ['tree_pine', 186, 124]]).forEach(([n, d, y], k) => {
      for (const sgn of [-1, 1]) { const off = d + ((h >> (k + (sgn > 0 ? 4 : 0))) & 7); this.put(n, sgn < 0 ? RX0 - off : RX1 + off, y + side(k), 5001 + y); }
    });
    for (const [n, x, y] of street) this.put(n, x, y, 5001 + y);
    if (dark > 0.35) for (const x of lamps) this.add.image(x, 150, 'fx_glow').setDepth(5300).setBlendMode('ADD').setScale(0.9).setAlpha(0.35);
  }
  buildCamera() {
    this.cameras.main.setRoundPixels(true).setBackgroundColor('#0f1018');
    this.layout();
    this.scale.on('resize', this.layout, this);
  }
  layout() {
    const cam = this.cameras.main; const { width, height } = this.scale.gameSize;
    cam.setSize(width, height);
    if (this.visit) {
      const z = Math.min(height / 168, width / RW / T, Math.max(2, width / FULL_W));
      cam.setZoom(z).centerOn(DX, 80);
      return;
    }
    // On wide screens the round's top bar lies over the top of the canvas: keep the room below it where it can.
    const inset = topInset();
    // Zoom so the whole room fits where it can still be drawn at 2x or more; on narrow screens fit the core room and
    // let the wings run off the sides. Whatever width is left shows the building's grounds.
    const zFull = Math.floor(Math.min(width / FULL_W, height / (RH * T))), zCore = Math.floor(Math.min(width / (RW * T), height / (RH * T)));
    const z = Math.max(1, zFull >= 2 ? zFull : zCore);
    cam.setZoom(z);
    const viewH = height / z, ti = inset / z, spare = viewH - ti - RH * T;
    let top;
    if (spare >= FACADE_H + STREET_H) top = -ti - FACADE_H - (spare - FACADE_H - STREET_H) * 0.6;
    else if (spare >= 0) top = -ti - Math.min(spare, FACADE_H);
    else top = -ti + Math.min(6, -spare);   // too short: hide the ceiling cap first, then the front wall's foot
    cam.centerOn(DX, Math.round(top + viewH / 2));
  }

  // ------------------------------------------------------------------ people
  face(p, dir) { if (!p.s?.active || !p.s.anims) return; p.dir = dir; p.s.play(`${p.key}_idle_${dir}`, true); }
  faceToward(p, tx, ty) {
    const dx = tx - p.s.x, dy = ty - p.s.y;
    this.face(p, Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'));
  }
  // Walkable floor on an 8px grid: furniture footprints (the bottom strip of each prop) are blocked.
  navGrid() {
    if (this.nav) return this.nav;
    const C = 8, ox = RX0, g = new Grid(Math.ceil(FULL_W / C), Math.ceil(RH * T / C));
    for (let x = 0; x < g.w; x++) { g.set(x, 0, 0); g.set(x, 1, 0); g.set(x, 2, 0); } // back wall
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const cx = ox + x * C + C / 2; if (cx < RX0 + SIDE || cx > RX1 - SIDE) g.set(x, y, 0); } // side walls
    for (const img of this.blockers || []) {
      // block each cell whose centre sits on the footprint, padded 3px so walkers keep clear of edges
      const b = img.getBounds(), foot = Math.min(b.height, 12), pad = 3;
      const L = b.left - pad, R = b.right + pad, Tp = b.bottom - foot - pad, B = b.bottom + pad;
      for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
        const cx = ox + x * C + C / 2, cy = y * C + C / 2;
        if (cx >= L && cx <= R && cy >= Tp && cy <= B) g.set(x, y, 0);
      }
    }
    this.nav = { g, C, ox };
    return this.nav;
  }
  // Visitors share the staff furniture map. Staff can leave the room or step onto
  // a workstation. Visitors instead stop on an accessible tile beside it.
  beginVisit(ui) {
    const { g: staff, C, ox } = this.navGrid();
    const g = new Grid(staff.w, staff.h);
    const actors = [...new Set(this.people.values())].filter(p => p.id !== 'player' && p.inRoom);
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
      const cx = ox + (x + .5) * C, cy = (y + .5) * C;
      if (!staff.walkable(x, y) || cy < WALL_TOP || cy >= FRONT_Y ||
        actors.some(p => Math.hypot(p.s.x - cx, p.s.y - cy) < 9)) g.set(x, y, 0);
    }
    const tile = (x, y) => [Math.floor((x - ox) / C), Math.floor(y / C)];
    const point = ([x, y]) => [ox + (x + .5) * C, (y + .5) * C];
    const door = g.nearestWalkable(...tile(PLAYER_SPOT.x, PLAYER_SPOT.y));
    // Discard isolated pockets once, so a tap on the far side of a desk
    // always has a reachable neighbour, including in imported older saves.
    const reachable = [door], seen = new Set([g.idx(...door)]);
    for (const [x, y] of reachable) {
      for (const [i, j] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
        if (!g.walkable(i, j) || seen.has(g.idx(i, j))) continue;
        seen.add(g.idx(i, j)); reachable.push([i, j]);
      }
    }
    const nearest = (x, y) => {
      const dist = t => { const [cx, cy] = point(t); return (cx - x) ** 2 + (cy - y) ** 2; };
      return reachable.reduce((a, b) => dist(b) < dist(a) ? b : a);
    };
    const targets = this.payload.cast.map(({ id }) => {
      const { s } = this.people.get(slug(id));
      return { id, x: s.x, y: s.y, marker: s.y - 34, actor: true };
    });
    const props = this.layoutDef.props;
    const [, x, y] = props.find(([n]) => /desk|table|pod|bench|counter|cube|console|writing|grade/.test(n)) || props[0];
    targets.push({ id: 'desk', x, y, marker: y - 11 },
      { id: 'board', ...this.whiteboardAt, marker: this.whiteboardAt.y - 10 },
      { id: 'exit', x: DX, y: FRONT_Y, marker: FRONT_Y + 9 });
    for (const t of targets) {
      t.tile = nearest(t.x, t.actor ? t.y + 14 : t.id === 'desk' ? t.y + 9 : t.y);
      // In a tight pod the aisle directly in front may be two desks away.
      // Prefer the side of the actor over speaking across that whole pod.
      const [ax, ay] = point(t.tile);
      if (Math.hypot(ax - t.x, ay - t.y) > 28) t.tile = nearest(t.x, t.y);
      t.stand = point(t.tile);
    }
    this.visit = { ui, g, tile, nearest, point, targets, path: [] };
    this.tweens.killTweensOf(this.player);
    const { position } = ui;
    const restore = Number.isFinite(position.x) && Number.isFinite(position.y) && astar(g, ...door, ...tile(position.x, position.y));
    const [px, py] = restore ? [position.x, position.y] : point(door);
    this.player.setPosition(px, py).setDepth(py);
    this.face(this.people.get('player'), ['left', 'right', 'down', 'up'].includes(position.dir) ? position.dir : 'up');
    this.layout();
    this.input.on('pointerdown', this.visitTap, this);
  }
  endVisit() {
    this.input.off('pointerdown', this.visitTap, this);
    this.visit = null;
    this.face(this.people.get('player'), 'up');
    this.layout();
  }
  visitTap(pointer) {
    const v = this.visit;
    if (!v || v.ui.paused()) return;
    const { x, y } = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const target = v.targets.find(t => Math.abs(t.x - x) <= (t.actor ? 10 : 15) &&
      y >= (t.actor ? t.y - 36 : t.marker - 10) && y <= t.y + 12);
    if (target) this.walkToVisit(target.id);
    else if (x >= RX0 && x < RX1 && y >= WALL_TOP && y < FRONT_Y) this.walkToVisit(null, x, y);
  }
  walkToVisit(id, x, y) {
    const v = this.visit;
    if (!v || v.ui.paused()) return;
    const target = v.targets.find(t => t.id === id);
    if (id && !target) return;
    const start = v.tile(this.player.x, this.player.y);
    const path = astar(v.g, ...start, ...(target ? target.tile : v.nearest(x, y)));
    if (!path) return;
    // Start at the centre of our current cell so even a mid-stride
    // retarget can't clip a corner along the first diagonal.
    v.path = simplify(path).map(v.point);
    v.destination = target;
    v.ui.hint(null, id);
  }
  updateVisit(delta) {
    const v = this.visit, player = this.player, p = this.people.get('player');
    const cam = this.cameras.main;
    // Keep the core in frame on phones and pan when exploring the side wings.
    const edge = Math.max(0, cam.width / (2 * cam.zoom) - 28);
    cam.centerOn(Phaser.Math.Clamp(DX, player.x - edge, player.x + edge), 80);
    v.ui.markers(v.targets, cam);
    if (v.ui.paused()) {
      v.path = []; v.destination = null;
      this.face(p, p.dir);
      return;
    }
    const { x, y, run } = held.read();
    const step = Math.min(delta, 50) * (run ? .135 : .085);
    const ox = player.x, oy = player.y;
    if (x || y) {
      v.path = []; v.destination = null;
      const d = step / Math.hypot(x, y);
      const ok = (a, b) => v.g.walkable(...v.tile(a, b));
      const nx = ox + x * d, ny = oy + y * d;
      if (ok(nx, oy)) player.x = nx;
      if (ok(ox, ny) && ok(player.x, ny)) player.y = ny;
    } else if (v.path.length) {
      const [tx, ty] = v.path[0], dx = tx - ox, dy = ty - oy;
      const dist = Math.hypot(dx, dy);
      if (dist <= step) { player.setPosition(tx, ty); v.path.shift(); }
      else player.setPosition(ox + step * dx / dist, oy + step * dy / dist);
    }
    const dx = player.x - ox, dy = player.y - oy;
    if (dx || dy) {
      p.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
      player.setDepth(player.y).play(`${p.key}_walk_${p.dir}`, true);
      Object.assign(v.ui.position, { x: player.x, y: player.y, dir: p.dir });
      v.ui.save();
    } else this.face(p, p.dir);
    if (v.path.length) return;
    const target = v.destination;
    const dist = t => Math.hypot(t.stand[0] - player.x, t.stand[1] - player.y);
    const nearby = target || v.targets.filter(t => dist(t) < 18).sort((a, b) => dist(a) - dist(b))[0];
    v.ui.hint(nearby?.id);
    if (target) {
      v.destination = null;
      this.faceToward(p, target.x, target.y);
      v.ui.position.dir = p.dir;
      v.ui.activate(target.id);
    }
  }

  // Points from (fx,fy) to (tx,ty) that go round furniture; falls back to the straight line.
  route(fx, fy, tx, ty) {
    try {
      const { g, C, ox } = this.navGrid();
      const s = g.nearestWalkable(Math.floor((fx - ox) / C), Math.floor(fy / C));
      // a spot at a workstation sits on its desk's footprint: approach it from the aisle behind (above), then in front
      const gx = Math.floor((tx - ox) / C), gy = Math.floor(ty / C);
      let e = g.walkable(gx, gy) ? [gx, gy] : null;
      for (let k = 1; !e && k <= 4; k++) if (g.walkable(gx, gy - k)) e = [gx, gy - k];
      for (let k = 1; !e && k <= 4; k++) if (g.walkable(gx, gy + k)) e = [gx, gy + k];
      if (!e) e = g.nearestWalkable(gx, gy);
      if (!s || !e) return [[tx, ty]];
      const path = simplify(astar(g, s[0], s[1], e[0], e[1]));
      if (!path) return [[tx, ty]];
      const pts = path.slice(1).map(([x, y]) => [ox + x * C + C / 2, y * C + C / 2]);
      pts.push([tx, ty]);
      return pts;
    } catch (err) { return [[tx, ty]]; }
  }
  walk(p, pts, speed = 48) {
    // One walk at a time per person: a newer walk cancels the older one so two chains never fight over x/y.
    const token = (p.walkToken = (p.walkToken || 0) + 1);
    this.stopTalk(p);
    this.tweens.killTweensOf(p.s);
    return new Promise((res) => {
      const rm = world.reducedMotion;
      const step = (i) => {
        if (p.walkToken !== token) { res(false); return; }
        if (i >= pts.length) { res(true); return; }
        if (!this.sys.isActive() || !p.s.active || !p.s.anims) { res(false); return; }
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
    const inside = [DOOR_IN.x, DOOR_IN.y];
    const done = await this.walk(p, [[DOOR.x, DOOR.y - 4], inside, ...this.route(inside[0], inside[1], home.x, home.y)]);
    if (done && p.inRoom) { p.baseY = p.s.y; this.faceToward(p, this.player.x, this.player.y - 8); }
  }
  async leave(p) {
    if (!p.inRoom) return;
    p.inRoom = false;
    const inside = [DOOR_IN.x, DOOR_IN.y];
    const done = await this.walk(p, [...this.route(p.s.x, p.s.y, inside[0], inside[1]), [DOOR.x, DOOR.y - 2], [OUTSIDE.x, OUTSIDE.y]]);
    if (done && !p.inRoom) p.s.setVisible(false);
  }
  stopTalk(p) {
    if (p.talk) { p.talk.remove(); p.talk = null; p.s.y = p.baseY ?? p.s.y; }
  }
  // For a speech bubble beside someone in the room: their head and feet in page px (null while they are out of the
  // room), and the band the bubble must stay inside.
  anchorFor(personId) {
    const p = this.people.get(slug(personId)); if (!p) return null;
    const a = spriteAnchor(this, p.s);
    return () => (p.inRoom || p.s.visible ? a() : null);
  }
  bubbleBounds(topPad = 0) { return canvasBounds(this, topPad); }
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
      else this.walk(e, this.route(e.s.x, e.s.y, e.home.x, e.home.y)).then((ok) => { if (ok) this.faceToward(e, this.player.x, this.player.y); });
      for (const q of new Set(this.people.values())) if (q !== e && q.id !== 'player' && q.inRoom) this.faceToward(q, e.home.x, e.home.y - 6);
    }
    if (phase === 'review') {
      if (!this.teammate) {
        let spec = null; try { spec = A.people.lookFor('sam', 'senior FDE'); } catch (e) { /* fallback below */ }
        const tm = this.payload.teammate || {};
        this.teammate = this.addPerson(tm.id || 'sam_fde', tm.name || 'Sam', tm.role || 'Senior FDE', tm.spec || spec, OUTSIDE.x, OUTSIDE.y, 'up', ['teammate', 'sam_fde', tm.name, ...(this.people.has('sam') ? [] : ['sam'])]);
        this.teammate.inRoom = false; this.teammate.s.setVisible(false);
        this.teammate.home = { ...(this.layoutDef.teammate || { x: 4 * T + 8, y: 8 * T + 10, facing: 'left' }) };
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
  applyMotion() { if (world.reducedMotion && this.people) for (const q of new Set(this.people.values())) this.stopTalk(q); }
  update(time, delta) {
    if (this.visit) this.updateVisit(delta);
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
