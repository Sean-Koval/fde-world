// A room of the Zone scene made from a floor plan (floors/side/*.js): the same walls, furniture, windows, light and people
// as the companies' floors, inside a zone's own business. planRoom(plan, def) gives the layout Zone.js asks for.
//   def.scenery?(textures, floor, plan) -> { view, night, key, bake() }: the real street instead of a painted one (room-house.js).
//   A plan with no host has nobody at the desk.
//   def: { id, outside, view: 'quay'|'works'|'yard', host: { id, title, seed }, spots: [{ kind, at: plan id }], setup, info, interact, hint, update, refresh }
// def.info/interact get the spot; people at work (plan.staff) are handled here: they say their lines, numbered.
import Phaser from 'phaser';
import { A, ensurePerson } from '../world/assets.js';
import { playPerson } from '../world/people.js';
import { converse } from '../world/conversation.js';
import { world } from '../world/state.js';
import { sfx } from '../audio/audio.js';
import { hashStr, makeCanvas } from '../world/util.js';
import { floorOf } from '../floors/index.js';
import { route, blocked, navOf, reach } from '../floors/walk.js';
import { VIEW, weathered } from '../floors/outside.js';
import { SideView, sideGround, sideAbout } from '../floors/side/view.js';
import { bakeFloor, wallTops, doorHeads, doorHeadArt, pieceCanvas, MARGIN } from '../art/hd/bake.js';
import { PIECES } from '../art/hd/furniture.js';
import { nightLight } from '../art/hd/light.js';
import '../art/hd/sets/index.js';

const U = 16, PAD = { x: 2, top: 1, bottom: 2 }, OX = PAD.x * U, OY = PAD.top * U;
const tex = (z, key, canvas) => { if (z.textures.exists(key)) z.textures.remove(key); return z.textures.addCanvas(key, canvas); };

export function planRoom(plan, def) {
  const f0 = floorOf(plan.id, plan), folk = [plan.host, ...(plan.staff || [])].filter(p => p && !p.sit).map(p => ({ x: p.x * U - 5, y: p.y * U - 5, w: 10, h: 5 }));
  // people stand still in here, so the way round them is worked out once, with the furniture
  const nav = navOf([...f0.solids, ...folk].map(q => ({ x: q.x - 1.5, y: q.y - 1, w: q.w + 3, h: q.h + 2 })), f0.g.W, f0.g.H), f = { ...f0, nav, all: [...f0.solids, ...folk], ok: reach(nav, f0.door.inside.x, f0.door.inside.y) }, at = p => ({ x: p.x + OX, y: p.y + OY }), out = { x: f.door.x + OX, y: f.door.y + OY };
  // the spot lights up when you stand a step below its `door`; so the door goes a step above where there is room to stand
  const spot = (kind, s, extra = {}) => { const [x, y] = s.stand || [s.x, s.y + 8]; return { kind, door: { x: x + OX, y: y + OY - 10 }, top: s.top + OY, ...extra }; };
  return {
    size: { w: f.g.W + 2 * PAD.x, h: f.g.H + PAD.top + PAD.bottom }, exit: 'none', indoor: true, fit: true, ownLight: true, plan, floor: f,
    setup: def.setup, props: () => [], refresh: def.refresh,
    spawn: () => ({ x: out.x, y: out.y - 20, facing: 'up' }),
    ground(z) { build(z, plan, f, def); for (const s of f.solids) z.addStatic(s.x + OX, s.y + OY, s.w, s.h); },
    landmark(z) { def.furnish?.(z, at); },
    guide(z) {
      z.bizHost = plan.host ? person(z, { ...plan.host, id: def.host.id, role: def.host.title, seed: def.host.seed }) : null; z.bizStaff = (plan.staff || []).map(p => person(z, p));
      const near = (p) => f.spots[p] , host = plan.host && standNear(f, plan.host);
      z.bizSpots = [...(host ? [{ kind: def.host.kind, door: { x: host[0] + OX, y: host[1] + OY - 10 }, top: z.bizHost.s.y - 34 }] : []), ...def.spots.map(s => spot(s.kind, near(s.at))),
        ...z.bizStaff.map((g, n) => { const [x, y] = standNear(f, plan.staff[n]); return { kind: 'worker', n, door: { x: x + OX, y: y + OY - 10 }, top: g.s.y - 34 }; }),
        { kind: 'door', door: { x: out.x, y: out.y - 30 }, top: out.y - 44 }];
    },
    update(z, dt) { live(z, f, dt); def.update?.(z, dt, at); },
    exitCheck(z) { const p = z.player; if (p.y > out.y - 1 && p.body.velocity.y > 5 && p.x > f.door.x0 + OX && p.x < f.door.x1 + OX) z.goRoom(null, 'inside'); },
    // taps find their way on the floor's own grid, twice as fine as the zone's: rooms are full of furniture. The feet are 4 up.
    way(z, x, y, t) {
      const FY = 4, tx = t.x - OX, ty = t.y - OY - FY, pts = route(f.nav, x - OX, y - OY - FY, tx, ty); if (!pts) return null;
      const way = pts.map(([a, b]) => ({ x: a + OX, y: b + OY + FY })), last = way.at(-1); if (!blocked(f.all, tx, ty) && (!last || Math.hypot(last.x - t.x, last.y - t.y) < 12)) way.splice(Math.max(0, way.length - 1), 1, { x: t.x, y: t.y }); return way.length ? way : [{ x: t.x, y: t.y }];
    },
    hint: (touch, z) => def.hint(touch, z), spots: z => z.bizSpots || [],
    info(z, s) {
      if (s.kind === 'door') return { title: 'Door', status: `Back out to ${def.outside}.`, cls: 'done', key: world.touch ? 'TAP TO LEAVE' : 'E TO LEAVE' };
      if (s.kind === 'worker') { const p = plan.staff[s.n]; return { title: p.name, status: p.role, cls: 'done', key: world.touch ? 'TAP TO TALK' : 'E TO TALK' }; }
      return def.info(z, s);
    },
    interact(z, s) {
      if (s.kind === 'door') { z.goRoom(null, 'inside'); return; }
      if (s.kind === 'worker') { const p = plan.staff[s.n]; talkTo(z, z.bizStaff[s.n], p.lines, 'side-worker', `${p.name}, ${p.role.toLowerCase()}`); return; }
      def.interact(z, s);
    },
  };
}
// Whoever you talk to turns to you (or looks up from their chair), and goes back to work when you are done.
export function talkTo(z, g, lines, key, name) { sfx('blip', { speaker: key }); playPerson(g.s, g.sit ? 'sittalk' : 'idle', g.sit ? g.face : z.player.x < g.s.x - 6 ? 'left' : z.player.x > g.s.x + 6 ? 'right' : z.player.y < g.s.y ? 'up' : 'down'); g.busy = true; converse(z, g, lines, key, name); }
// Where you stand to talk to someone: in front of them, or behind their chair when their work is in front.
const standNear = (f, p) => { const face = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[p.look || (p.work && p.face === 'up' ? 'down' : p.face) || 'down'], x = p.x * U, y = p.y * U; let best = [x, y + 12], bd = 1e9; const g = f.nav; for (let b = 0; b < g.h; b++) for (let a = 0; a < g.w; a++) { if (!f.ok[g.idx(a, b)]) continue; const X = a * 8 + 4, Y = b * 8 + 4, dx = X - x, dy = Y - y, d = Math.hypot(dx, dy); if (d < 13 || d > 70) continue; const s = d + (1 - (dx * face[0] + dy * face[1]) / d) * 40; if (s < bd) { bd = s; best = [X, Y]; } } return best; };

function build(z, plan, f, def) {
  const T2 = z.textures, real = def.scenery?.(T2, f, plan), view = z.bizView = real ? real.view : new SideView(T2, def.view), sky = view.sky, night = Math.round((world.darkness || 0) * 4) / 4;
  const b = real ? real.bake() : bakeFloor(plan, { night, sky, view: true, lawn: sideGround(def.view, sky), plant: sideAbout(def.view, sky), wear: cv => weathered(cv, sky) }), key = real ? real.key : 'side_floor';
  if (!real) tex(z, key, b.canvas); const x0 = OX - MARGIN.x * U, y0 = OY - MARGIN.top * U; z.add.image(x0, y0, key).setOrigin(0).setScale(0.5).setDepth(-20);
  z.bizViewTex = tex(z, 'side_view', view.canvas); z.bizPanes = b.glass.map(q => { const img = z.add.image(0, 0, 'side_view').setOrigin(0).setScale(0.5).setDepth(-21), x = q.x / 2 + x0, y = q.y / 2 + y0; return { ...q, x, y, img, sx: -1 }; });
  const list = (plan.items || []).filter(([n]) => PIECES[n] && !PIECES[n].flat); z.bizPieces = {}; const lamps = b.lamps.map(([x, y]) => [x, y + 10, 36, 0.4 * night + 0.1, 'warm']);
  // one sheet for all of it, so the room draws in a handful of calls
  const art = list.map(([n, x, y, o = {}]) => { const { id, look, ...draw } = o; return { p: pieceCanvas(n, draw), n, x, y, o, id }; }); for (const h of doorHeads(f.g)) art.push({ head: h, p: { canvas: doorHeadArt(h.w, plan.doors), w: h.w * 32 + 12, h: 76 } }); for (const t of wallTops(f.g)) art.push({ wall: t, p: { canvas: t.canvas, w: 14, h: t.canvas.height } });
  const W = 1024; let px = 0, py = 0, rh = 0; for (const a of [...art].sort((a, c) => c.p.h - a.p.h)) { if (px + a.p.w > W) { px = 0; py += rh + 2; rh = 0; } a.at = [px, py]; px += a.p.w + 2; rh = Math.max(rh, a.p.h); }
  const [cv, c] = makeCanvas(W, py + rh + 2); for (const a of art) c.drawImage(a.p.canvas, ...a.at); const sheet = tex(z, 'side_pieces', cv);
  art.forEach((a, i) => {
    const fr = 'p' + i; sheet.add(fr, 0, a.at[0], a.at[1], a.p.w, a.p.h); const img = z.add.image(0, 0, 'side_pieces', fr).setOrigin(0).setScale(0.5);
    if (a.head) { img.setPosition(a.head.x * U - 3 + OX, (a.head.y1 - 1) * U - 6 + OY).setDepth((a.head.y1 + 1) * U - 2 + OY); return; }
    if (a.wall) { img.setPosition(a.wall.x + OX, a.wall.y + OY).setDepth(a.wall.depth + OY); return; }
    const p = PIECES[a.n], s = p.solid && p.solid !== true ? p.solid : null, q = { x: a.x * U + a.p.dx / 2 + OX, y: a.y * U + a.p.dy / 2 + OY };
    img.setPosition(q.x, q.y).setDepth((a.y + (s ? s[1] + s[3] : p.fd - 0.05)) * U + OY); if (a.id) z.bizPieces[a.id] = img;
    if (p.glow) lamps.push([a.x * U + p.glow[0] / 2, (a.y + p.fd) * U + p.glow[1] / 2 - 8, p.glow[2] * 54, 0.42 * night + 0.12, 'warm']);
    if (p.rise > 40 || p.front) z.occ.add({ id: 'p' + i, kind: 'piece', rect: { x: q.x + 4, y: q.y + 4, w: a.p.w / 2 - 8, h: a.p.h / 2 - 8 }, front: img.depth, parts: [img] });
  });
  if (night > 0.1) {
    for (const [x, y, w, h] of b.screens) lamps.push([x + w / 2, y + h / 2 + 8, w * 0.95, 0.42 * night, 'cool', h * 1.4]);
    for (const k of Object.keys(plan.rooms)) { let x0 = 99, x1 = 0, y0 = 99, y1 = 0; for (let y = 0; y < f.g.H; y++) for (let x = 0; x < f.g.W; x++) if (f.g.at(x, y) === k) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); } const w = (x1 - x0) * U, h = (y1 - y0) * U, n = Math.max(1, Math.round(w / 190)), m = Math.max(1, Math.round(h / 170)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) lamps.push([x0 * U + (i + 0.5) / n * w, y0 * U + (j + 0.5) / m * h, Math.min(120, w / n * 0.8), 0.3 * night, 'room', Math.min(110, h / m * 0.8)]); }
    const q = nightLight(f.g, { dark: night, lamps }); tex(z, 'side_shade', q.shade); tex(z, 'side_glow', q.glow);
    z.add.image(q.x + OX, q.y + OY, 'side_shade').setOrigin(0).setScale(q.shadeScale).setDepth(8900).setBlendMode(Phaser.BlendModes.MULTIPLY); z.add.image(q.x + OX, q.y + OY, 'side_glow').setOrigin(0).setScale(q.glowScale).setDepth(8901).setBlendMode(Phaser.BlendModes.ADD);
  }
}
// The view moves a little against the windows as you walk, and goes on living outside.
function live(z, f, dt) {
  if (!z.conversation) for (const g of [z.bizHost, ...(z.bizStaff || [])]) if (g?.busy) { g.busy = false; g.rest(); }
  const k = ((z.player?.x ?? OX + f.W / 2) - OX);
  for (const p of z.bizPanes || []) { const mid = p.x - OX + p.w / 4, sx = Math.max(0, Math.min(VIEW.w - p.w, Math.round(VIEW.w / 2 + (mid / f.W - 0.5) * 230 - (k - mid) * 0.09 - p.w / 2))), sy = Math.max(0, VIEW.h - p.h - 1); if (sx !== p.sx) { p.sx = sx; p.img.setCrop(sx, sy, p.w, p.h).setPosition(p.x - sx / 2, p.y - sy / 2); } }
  if (world.reducedMotion) return; z.bizViewT = (z.bizViewT || 0) + dt; if (z.bizViewT < 0.1) return; const s = Math.min(0.2, z.bizViewT); z.bizViewT = 0; const v = z.cameras.main.worldView; if (z.bizPanes.some(p => p.x < v.right && p.x + p.w / 2 > v.x && p.y < v.bottom && p.y + p.h / 2 > v.y)) { z.bizView.tick(s); z.bizViewTex.refresh(); }
}
function person(z, p) {
  let spec; try { spec = A.people.lookFor(p.id, p.role || '', p.seed ? { seed: p.seed } : undefined); } catch (e) { spec = A.people.lookFor('x', ''); }
  const key = ensurePerson(z, `ppl_side_${p.id.replace(/-/g, '_')}_${hashStr(JSON.stringify(spec)) % 9999}`, spec), x = p.x * U + OX, y = p.y * U + OY, face = p.face || 'down';
  const s = z.add.sprite(x, p.sit ? y + (face === 'up' ? 1 : 1) : y, key, 0).setOrigin(0.5, 1).setDepth(p.sit && face === 'up' ? y - 6 : y), rest = p.sit ? (p.work ? 'type' : 'sit') : p.work ? 'write' : 'idle';
  if (p.sit && face === 'down') s.setDepth(y + 1); playPerson(s, rest, face); if (!p.sit) z.addStatic(x - 5, y - 5, 10, 5); return { s, key, line: 0, sit: !!p.sit, face, rest: () => playPerson(s, rest, face) };
}
export { OX, OY };
