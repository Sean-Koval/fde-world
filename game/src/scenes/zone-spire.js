// Inside the Spire: one room per floor, the same Zone scene with a painted room instead of a tile map.
// Each floor has a floor master behind a desk (talk to them to take the floor's questions), a lift to any floor you
// have reached, stairs up (barred until you clear the floor) and stairs down (floor 1 has the front door).
// Where everything stands is world/spirerooms.js planOf(n): three ways to set out a room, mirrored on every other
// floor, in the wing's own shape, with furniture for the floor's name; every fourth floor is a control room with a
// live wall board. It is painted by art-spire-rooms.js and art-spire-items.js. The windows show the view rising as you
// climb (city at the real hour and season, clouds, high sky, dusk, then space).
// Each floor also has a resident to chat with and two notes on the floor; the notes teach the idea behind the
// master's questions and show beside them once found.
// Only the floor you are on keeps its pictures: the room, its view and its furniture are dropped when you leave it.
import Phaser from 'phaser';
import { bus } from '../bus.js';
import { A, ensurePerson } from '../world/assets.js';
import { world } from '../world/state.js';
import { sfx } from '../audio/audio.js';
import { hash2 as hash } from '../world/util.js';
import { currentSeason } from '../world/seasons.js';
import { addArt } from '../world/density.js';
import { TOWER, TOP, rulesOf, loadTower, floorOf, floorLabel, masterOf, themeOf, currentRun, lifeOf, findNote, notesFound, starText, pieceOf, totalStars, jobOf } from '../core/tower.js';
import { ROOM, RW, RH, WALL, SIDE, FRONT, CX, ITEMS, BOARD, planOf, walkGrid, G } from '../world/spirerooms.js';
import { tex, D } from './art-spire.js';
import { drawItem } from './art-spire-items.js';
import { paintRoom, paintView, boardRect, windowSpan, deskArt, noteArt, sparkArt, gateArt, pieceArt } from './art-spire-rooms.js';
import { LIT } from '../world/lit.js';

export { ROOM };
const hash2 = (x, y) => hash(x, y) >>> 1;
const NIGHT_DEPTH = 9000, ADD = Phaser.BlendModes.ADD;
const greeted = new Set();                           // floors whose master has said hello this session
const lampAt = (z, x, y, s, cool) => { const glow = z.add.image(x, y, cool ? 'fx_glow_cool' : 'fx_glow').setBlendMode(LIT).setDepth(NIGHT_DEPTH + 1).setScale(s).setAlpha(0); z.lamps.push({ glow, pool: null, sconce: true }); return glow; };

// ------------------------------------------------------------------ pictures, kept only while you are on the floor
const hour = () => { const d = world.darkness || 0; return d < 0.18 ? 'day' : d < 0.5 ? 'dusk' : 'night'; };
const viewKey = n => (n <= 36 ? `spire_view_${n}_${n <= 24 ? hour() : hour() === 'night' ? 'night' : 'day'}_${n <= 24 ? currentSeason() : ''}` : `spire_view_${n}`);
const itemKey = (i, style) => `spire_item_${i.name}_${style}_${i.k % 5}`;
function buildPictures(z, p) {
  const n = p.n, room = `spire_room_${n}`, view = viewKey(n), keep = new Set([room, view, ...allItems(p).map(i => itemKey(i, p.style))]);
  for (const k of z.textures.getTextureKeys()) if (/^spire_(room|view|item|desk|piece|gate)_/.test(k) && !keep.has(k)) z.textures.remove(k);
  if (!z.textures.exists(room)) addArt(z.textures, room, paintRoom(p, themeOf(n), floorOf(n), n >= TOP), D);
  if (!z.textures.exists(view)) addArt(z.textures, view, paintView(n, hour(), currentSeason()), D);
  z.view = z.add.image(0, 0, view).setOrigin(0, 0).setDepth(-10.2);
  z.add.image(0, 0, room).setOrigin(0, 0).setDepth(-10);
}
// what hangs on the wall has a size but stands nowhere
const allItems = p => [...p.items, ...p.wall.filter(w => w.kind === 'item').map((w, i) => ({ name: w.name, hung: true, x: w.x + w.w / 2, y: 56, k: i }))];
function itemTexture(z, i, style) { const [w, h] = ITEMS[i.name]; return tex(z, itemKey(i, style), w * D + 2, h * D + 2, b => drawItem(b, i.name, style, i.k % 5)); }

function buildFurniture(z, p) {
  const sh = z.add.graphics().setDepth(-8.5); sh.fillStyle(0x1b1230, 0.26);
  z.live = []; z.occItems = 0;
  for (const i of allItems(p)) {
    const [w, h, bw, bh, , more] = ITEMS[i.name], key = itemTexture(z, i, p.style);
    if (i.hung) { const top = Math.max(7, 31 - h / 2), im = z.add.image(i.x, top - 0.5, key).setOrigin(0.5, 0).setDepth(-9); if (more?.lit) lampAt(z, i.x, top + h - more.lit[1], more.lit[2], more.lit[3]); void im; continue; }
    const im = z.add.image(i.x, i.y + 0.5, key).setOrigin(0.5, 1).setDepth(i.y);
    sh.fillEllipse(i.x + 2, i.y - 1, Math.max(bw, w * 0.72) + 7, Math.min(14, bh + 3));
    z.addStatic(i.box.x, i.box.y, i.box.w, i.box.h);
    if (h > 34 && i.zone === 'M') z.occ.add({ id: `${i.name}@${i.x},${i.y}`, kind: 'prop', rect: { x: i.x - w / 2, y: i.y - h, w, h }, front: i.y, parts: [im] });
    if (more?.lit) { const [dx, dy, sc, cool] = more.lit, g = lampAt(z, i.x + dx, i.y - dy, sc, cool); if (/brazier|firebowl|campstove/.test(i.name) && !world.reducedMotion) z.tweens.add({ targets: g, scale: sc * 1.18, duration: 160 + (i.k % 4) * 40, yoyo: true, repeat: -1 }); }
    if (/^(rack|conveyor|coil|console|terminal)$/.test(i.name)) z.live.push({ i, g: z.add.graphics().setDepth(i.y + 0.1) });
  }
  for (const [x, y, w] of [[p.master.x, p.master.y, 13], [p.desk.x + 1, p.desk.y - 1, p.desk.w + 8], [p.piece.x + 1, p.piece.y - 1, 27], [p.resident.x + 1, p.resident.y - 1, 13]]) sh.fillEllipse(x, y, w, w > 40 ? 12 : 7);
  if (p.landing) z.live.push({ board: true, g: z.add.graphics().setDepth(-9) });
  drawLive(z, 0);
}

// ------------------------------------------------------------------ what moves in a room
const COL = { mint: 0x8fdcc3, gold: 0xf5c85a, red: 0xdc6b4e, sky: 0x6db1dc, dim: 0x33507a, white: 0xfbf7ef };
function drawLive(z, t) {
  const p = z.plan;
  for (const l of z.live || []) {
    const g = l.g; g.clear(); if (l.board) { drawBoard(g, boardRect(p), BOARD[p.n], t, p.n); continue; }
    const { i } = l, x0 = i.x - i.w / 2, y0 = i.y - i.h;
    if (i.name === 'rack') for (let r = 0; r < 10; r++) { const on = hash2(Math.floor(t * 3 + r * 0.7), r + i.k) % 3; g.fillStyle([COL.mint, COL.sky, COL.gold][(r + i.k) % 3], on ? 1 : 0.25).fillRect(x0 + 4, y0 + 6 + r * 4, 1, 1); g.fillStyle(COL.mint, hash2(Math.floor(t * 5), r * 3 + i.k) % 2 ? 1 : 0.2).fillRect(x0 + 6, y0 + 6 + r * 4, 1, 1); }
    else if (i.name === 'terminal' || i.name === 'console') { const on = Math.floor(t * 2) % 2; g.fillStyle(COL.mint, on ? 1 : 0).fillRect(x0 + 5, y0 + (i.name === 'console' ? 15 : 14), 1.5, 1); }
    else if (i.name === 'conveyor') { const L = i.w - 8; for (let k = 0; k < 3; k++) { const x = x0 + 4 + ((t * 11 + k * L / 3) % L), C = [0xd49a62, 0x5d93d2, 0x3fae9c][k], w = 11; if (x + w > x0 + i.w - 3) continue; g.fillStyle(0x1b1726, 1).fillRect(x - 0.5, y0 + 1.5, w + 1, 12.5); g.fillStyle(C, 1).fillRect(x, y0 + 2, w, 11.5); g.fillStyle(0xffffff, 0.35).fillRect(x, y0 + 2, w, 3); g.fillStyle(0x1b1726, 0.25).fillRect(x + w - 1.5, y0 + 5, 1.5, 8.5); g.fillStyle(0xfbf7ef, 1).fillRect(x + 3, y0 + 7, 4, 2.5); } }
    else if (i.name === 'coil' && Math.floor(t * 4) % 5 < 2) { const s = Math.floor(t * 12); let x = i.x + (s % 2 ? 14 : -14), y = y0 + 9; g.fillStyle(0xe6f6ff, 1); for (let k = 0; k < 9; k++) { const q = hash2(s, k); x += (s % 2 ? 1 : -1) * (q % 3) * 0.7; y += 1 + (q >> 3) % 2; g.fillRect(x, y, 0.5 + (k % 3 === 0 ? 0.5 : 0), 2); } }
  }
}
// A landing's wall board, live: what each control room keeps an eye on.
function drawBoard(g, q, kind, t, n) {
  const { x, y, w, h } = q, f = (c, a, X, Y, ww, hh) => { if (ww > 0 && hh > 0) g.fillStyle(c, a).fillRect(Math.round((x + X) * 2) / 2, Math.round((y + Y) * 2) / 2, ww, hh); }, s = Math.floor(t), R = (i, k) => (hash2(i, k + n) % 100) / 100;
  const line = (X, Y, ww, hh, C, k, amp = 1) => { const N = Math.floor(ww / 1.5); for (let i = 0; i < N; i++) { const u = i + t * 3, v = 0.5 + 0.28 * Math.sin(u / 7 + k) * amp + 0.16 * Math.sin(u / 2.7 + k * 2) * amp; f(C, 0.95, X + i * 1.5, Y + hh * (1 - v), 1.5, 0.5); f(C, 0.14, X + i * 1.5, Y + hh * (1 - v) + 0.5, 1.5, hh * v); } };
  const bars = (X, Y, ww, hh, k, cols) => { const N = 8, bw = ww / N; for (let i = 0; i < N; i++) { const v = 0.25 + 0.7 * (0.5 + 0.5 * Math.sin(i * 1.3 + k + t * 0.5)); f(cols[i % cols.length], 0.9, X + i * bw, Y + hh * (1 - v), bw - 1, hh * v); } };
  const nodes = (P, L, bad) => { for (const [a, b] of L) { const [ax, ay] = P[a], [bx, by] = P[b], m = Math.ceil(Math.hypot(bx - ax, by - ay)); for (let i = 0; i < m; i += 1.5) f(COL.dim, 1, ax + (bx - ax) * i / m, ay + (by - ay) * i / m, 0.5, 0.5); const u = (t * 0.5 + a * 0.23 + b * 0.31) % 1, C = bad === b ? COL.red : COL.mint; f(C, 1, ax + (bx - ax) * u - 0.75, ay + (by - ay) * u - 0.75, 1.5, 1.5); } P.forEach(([X, Y], i) => { const C = i === bad ? COL.red : COL.sky, on = i !== bad || Math.floor(t * 2) % 2; f(0x0d1524, 1, X - 4, Y - 3, 8, 6); f(C, on ? 1 : 0.35, X - 4, Y - 3, 8, 0.5); f(C, on ? 1 : 0.35, X - 4, Y + 2.5, 8, 0.5); f(C, on ? 1 : 0.35, X - 4, Y - 3, 0.5, 6); f(C, on ? 1 : 0.35, X + 3.5, Y - 3, 0.5, 6); f(C, 0.6, X - 2, Y - 0.5, 3 + i % 3, 1); }); };
  if (kind === 'intake') { line(2, 2, w * 0.56, h - 4, COL.mint, 1); for (let i = 0; i < 6; i++) { f(i === s % 6 ? COL.gold : COL.dim, 1, w * 0.62, 3 + i * 4.6, 2, 2); f(COL.white, 0.7, w * 0.62 + 4, 3.5 + i * 4.6, 10 + R(i + (s >> 2), 3) * 30, 1); } }
  else if (kind === 'evals') { for (let r = 0; r < 5; r++) for (let c = 0; c < 26; c++) { const i = r * 26 + c, done = i < (t * 5) % 150, ok = R(i, 5) > 0.17; f(done ? (ok ? COL.mint : COL.red) : COL.dim, done ? 0.95 : 0.6, 3 + c * 3.4, 3 + r * 4.2, 2.4, 3); } bars(w - 44, 3, 40, h - 6, 2, [COL.sky, COL.gold]); f(COL.white, 0.8, 3, h - 5, ((t * 5) % 150) / 150 * 86, 1.5); }
  else if (kind === 'gate') { f(COL.gold, 1, w / 2 - 1, 2, 2, h - 4); for (let k = 0; k < 9; k++) { const bad = k % 4 === 1, u = (t * 0.22 + k * 0.111) % 1, Y = 4 + (k * 7) % (h - 8), stop = bad && u > 0.5, X = stop ? w / 2 - 4 - (u - 0.5) * w * 0.8 : u * w; if (X < 1 || X > w - 3) continue; f(bad ? COL.red : COL.mint, stop ? Math.max(0, 1 - (u - 0.5) * 3) : 1, X, Y, 3, 2); } for (let i = 0; i < 5; i++) f(COL.dim, 0.8, 3, 5 + i * 5.5, 14 + R(i, 1) * 20, 0.5); }
  else if (kind === 'plan') { for (let i = 0; i < 6; i++) { const X = 4 + i * 11, ww = 26 + R(i, 2) * 30, pr = Math.max(0, Math.min(1, ((t * 0.12) % 1.4) * 1.6 - i * 0.16)); f(COL.dim, 1, X, 3 + i * 4.7, ww, 3); f([COL.sky, COL.gold, COL.mint][i % 3], 1, X, 3 + i * 4.7, ww * pr, 3); } const X = 4 + ((t * 0.12) % 1.4) / 1.4 * (w - 8); f(COL.red, 1, X, 1, 0.5, h - 2); }
  else if (kind === 'cost') { bars(4, 4, w * 0.5, h - 7, 1, [COL.gold, COL.sky, COL.mint]); line(w * 0.58, 3, w * 0.38, h * 0.5, COL.red, 3, 0.7); for (let i = 0; i < 3; i++) { f(COL.dim, 1, w * 0.58, h * 0.66 + i * 3.6, w * 0.38, 2); f([COL.gold, COL.sky, COL.mint][i], 1, w * 0.58, h * 0.66 + i * 3.6, w * 0.38 * (0.35 + 0.5 * (0.5 + 0.5 * Math.sin(t * 0.7 + i * 2))), 2); } }
  else if (kind === 'latency') { for (let i = 0; i < 80; i++) { const X = (i * 1.75 + 200 - (t * 4) % 200) % (w - 6), slow = R(i, 7) > 0.92; f(slow ? COL.red : COL.sky, 0.9, 3 + X, slow ? 4 + R(i, 8) * 7 : h - 7 - R(i, 9) * 12, 1, 1); } f(COL.gold, 0.9, 2, 13, w - 4, 0.5); line(2, h * 0.52, w - 4, h * 0.42, COL.mint, 2, 0.5); }
  else if (kind === 'incident') { nodes([[14, 8], [44, 6], [44, 24], [76, 15], [108, 7], [108, 25], [130, 16]], [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5], [4, 6], [5, 6]], [3, 5, 2, 4][Math.floor(t / 7) % 4]); }
  else { nodes([[12, 8], [34, 22], [56, 8], [78, 22]], [[0, 1], [1, 2], [2, 3]], -1); line(w * 0.66, 2, w * 0.32, h - 5, COL.gold, 1); }
}
// daylight falling from the windows across the floor
function buildShafts(z, p) {
  const g = z.add.graphics().setDepth(-8.8).setBlendMode(ADD), [, bt] = windowSpan(p.style); void bt;
  for (const w of p.wall) if (w.kind === 'window') for (const [k, a] of [[0, 0.5], [5, 0.5]]) g.fillStyle(0xffffff, a).fillPoints([{ x: w.x + 3 + k, y: WALL }, { x: w.x + w.w - 3 - k, y: WALL }, { x: w.x + w.w + 19 - k, y: WALL + 78 - k * 2 }, { x: w.x + 25 + k, y: WALL + 78 - k * 2 }], true);
  z.shafts = g;
}
function lightShafts(z) {
  const h = hour(), n = z.floor, day = n > 48 ? 0.045 : n > 36 ? 0.13 : h === 'day' ? 0.16 : h === 'dusk' ? 0.12 : 0.03;
  z.shafts.setAlpha(day);
  const key = viewKey(n); if (z.view.texture.key === key) return;   // the hour has moved on: a new view in the same windows
  const old = z.view.texture.key; if (!z.textures.exists(key)) addArt(z.textures, key, paintView(n, h, currentSeason()), D);
  z.view.setTexture(key); z.textures.remove(old);
}

function buildMaster(z, n) {
  const m = masterOf(n), p = z.plan, at = p.master;
  let spec; try { spec = A.people.lookFor(m.id, m.title, { seed: m.seed }); } catch (e) { spec = null; }
  const key = ensurePerson(z, `ppl_${m.id}`, spec || A.people.lookFor(m.id, ''));
  const s = z.add.sprite(at.x, at.y, key, 0).setOrigin(0.5, 1).setDepth(at.y);
  s.play(`${key}_idle_down`);
  z.master = { s, key, m, line: 0, door: p.spots.master };
  z.add.image(p.desk.x, p.desk.y, tex(z, `spire_desk_${n}`, p.desk.w * D, (p.landing ? 21 : 19) * D, b => deskArt(b, p, themeOf(n)))).setOrigin(0.5, 1).setDepth(p.desk.y);
  z.addStatic(p.desk.x - p.desk.w / 2, at.y - 4, p.desk.w, p.desk.y - at.y + 4);
}

function buildPiece(z, n) {
  const pc = pieceOf(n), p = z.plan; if (!pc) return;
  const { x, y } = p.piece, img = z.add.image(x, y + 0.5, tex(z, `spire_piece_${pc.id}_${p.style}`, 54, 58, b => pieceArt(b, pc.id, p.style))).setOrigin(0.5, 1).setDepth(y);
  z.addStatic(x - 11, y - 8, 22, 8);
  // staged: a brass ring let into the floor in front of it, so you see it is something to use
  const ring = z.add.graphics().setDepth(-8.6); ring.lineStyle(1, 0xf5c85a, 0.75).strokeEllipse(x, y + 1, 40, 15); ring.lineStyle(0.5, 0xfbe9a6, 0.5).strokeEllipse(x, y + 1, 45, 18);
  const glow = z.add.image(x, y - 14, 'fx_glow').setBlendMode(ADD).setDepth(y + 1).setScale(0.7).setAlpha(0);
  z.piece = { img, glow, pc };
  lightPiece(z);
}
function lightPiece(z) {
  const p = z.piece; if (!p) return;
  const on = p.pc.kind ? !!TOWER.sorted[z.floor] : totalStars() > 0;
  p.glow.setAlpha(on ? 0.45 : 0);
}

function buildLife(z, n) {
  const life = lifeOf(n); if (!life) return;
  const r = life.resident, at = z.plan.resident;
  let spec; try { spec = A.people.lookFor(r.id, r.title, { seed: r.seed }); } catch (e) { spec = null; }
  const key = ensurePerson(z, `ppl_${r.id}`, spec || A.people.lookFor(r.id, ''));
  const s = z.add.sprite(at.x, at.y, key, 0).setOrigin(0.5, 1).setDepth(at.y);
  s.play(`${key}_idle_${at.x > z.plan.master.x ? 'left' : 'right'}`);
  z.addStatic(at.x - 6, at.y - 6, 12, 6);
  z.resident = { s, key, r, line: 0 };
  z.notes = {};
  const have = notesFound(n).map(x => x.id);
  for (const note of life.notes) {
    const at = z.plan.notes[note.id];
    const img = z.add.image(at.x, at.y, tex(z, 'spire_note', 26, 21, noteArt)).setOrigin(0.5, 1).setDepth(at.y - 4);
    const spark = z.add.image(at.x + 5, at.y - 11, tex(z, 'spire_sparkle', 14, 14, sparkArt)).setDepth(at.y - 3);
    const found = have.includes(note.id);
    if (found) { img.setAlpha(0.55); spark.setVisible(false); }
    else if (!world.reducedMotion) z.tweens.add({ targets: spark, alpha: 0.2, scale: 0.6, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    z.notes[note.id] = { img, spark, note, found };
  }
}
function residentLines(z) {
  const n = z.floor, m = masterOf(n), got = notesFound(n).length;
  const tip = got >= 2 ? `You found both notes. ${m.name} is ready when you are.`
    : got === 1 ? 'You found one note. The other one is somewhere in this room.'
      : `There are two notes lying around this floor. ${m.name}'s questions go easier once you have read them.`;
  return [z.resident.r.line, tip];
}
function readNote(z, id) {
  const n = z.floor, o = z.notes && z.notes[id]; if (!o) return;
  const fresh = findNote(n, id);
  sfx(fresh ? 'success' : 'paper');
  world.hud?.say(z, o.img, { key: 'spire-note', name: o.note.thing, text: o.note.text });
  if (!fresh) return;
  o.found = true; z.tweens.killTweensOf(o.spark); o.spark.setVisible(false); o.img.setAlpha(0.55);
  const got = notesFound(n).length;
  world.hud?.toast?.(got >= 2 ? `Both notes found on floor ${n}. That's ${starText(n)}.` : `Note found (1 of 2). ${masterOf(n).name} will see it next to the questions.`, 3200);
}

function masterSay(z, text) {
  const g = z.master; if (!g) return;
  sfx('blip', { speaker: 'spire-master' });
  g.s.play(`${g.key}_idle_${Math.abs(z.player.x - g.s.x) < 24 ? 'down' : z.player.x < g.s.x ? 'left' : 'right'}`, true);
  world.hud?.say(z, g.s, { key: 'spire-master', name: `${g.m.name}, ${g.m.title}`, text });
}

// This floor's lantern, on a post at the foot of the stairs: the one you see from the park. Dark until the floor is cleared.
const lanternArt = on => b => {
  const [glass, hi, lo] = on ? ['#f2c14e', '#fff1b8', '#d99a40'] : ['#3a3f5c', '#565c80', '#2a2e46'];
  b.r('#c9a05a', 7, 2, 2, 2); b.r('#1b1726', 6, 23, 4, 19); b.r('#7a5a22', 7, 23, 2, 17); b.r('#c9a05a', 7, 23, 1, 17); b.r('#1b1726', 3, 39, 10, 4); b.r('#7a5a22', 4, 40, 8, 2); b.r('#7a5a22', 4, 5, 8, 2); b.r('#c9a05a', 5, 4, 6, 1); b.r('#1b1726', 3, 7, 10, 13); b.r(glass, 4, 8, 8, 11); b.r(hi, 5, 9, 2, 6); b.r(lo, 10, 8, 2, 11); b.r('#1b1726', 7, 8, 1, 11); b.r('#7a5a22', 4, 20, 8, 2); b.r('#c9a05a', 6, 22, 4, 1);
};
// on the room's side of the stairs, or on the far side where a column or a mast would stand in front of it
const lanternX = p => { const [a, b] = p.up.x < CX ? [p.up.x1 + 7, p.up.x0 - 7] : [p.up.x0 - 7, p.up.x1 + 7], y = WALL + 5; return p.items.some(i => Math.abs(i.x - a) < i.w / 2 + 6 && i.y > y && i.y - i.h < y) ? b : a; };
function drawLantern(z, open) {
  const x = lanternX(z.plan), y = WALL + 5, key = tex(z, `spire_stairlamp_${open ? 1 : 0}`, 16, 44, lanternArt(open));
  if (!z.lantern) z.lantern = { img: z.add.image(x, y, key).setOrigin(0.5, 1).setDepth(y), glow: z.add.image(x, y - 15, 'fx_glow').setBlendMode(ADD).setDepth(y + 0.1).setScale(0.55).setAlpha(0), on: open };
  const l = z.lantern, now = open && !l.on; l.on = open; l.img.setTexture(key);
  if (!open || world.reducedMotion || !now) { l.glow.setAlpha(open ? 0.4 : 0); return; }
  l.glow.setAlpha(1).setScale(1.3); z.tweens.add({ targets: l.glow, alpha: 0.4, scale: 0.55, duration: 1400, ease: 'Sine.easeOut' });
}

function drawGate(z) {
  loadTower();
  const n = z.floor, up = z.plan.up, open = n <= TOWER.top || n >= TOP;
  if (n >= TOP) return;
  drawLantern(z, n <= TOWER.top);
  if (!z.gate) {
    z.gate = z.add.image(up.x0, up.y0, tex(z, `spire_gate_${z.plan.style}`, (up.x1 - up.x0) * D, (WALL - up.y0) * D, b => gateArt(b, z.plan.style))).setOrigin(0, 0).setDepth(-9);
    z.gateBody = z.addStatic(up.x0, WALL - 2, up.x1 - up.x0, 4);
  }
  if (open && z.gate.visible && z.gateShut) {
    z.gateShut = false;
    if (world.reducedMotion || !z.sys.isActive()) z.gate.setVisible(false);
    else z.tweens.add({ targets: z.gate, y: up.y0 - 40, alpha: 0, duration: 700, ease: 'Sine.easeIn', onComplete: () => z.gate.setVisible(false) });
  } else if (!open) { z.gateShut = true; z.gate.setVisible(true).setAlpha(1).setY(up.y0); }
  else z.gate.setVisible(false);
}

// A tap on the far side of the furniture: walk round it. Zone.js walks straight at z.target, so a tap that has something
// in its way becomes a few legs over the room's walk grid (world/spirerooms.js).
function roomWalk(z) {
  const p = z.player; if (!p) return;
  if (z.target && z.target !== z.leg) {
    z.legs = null; z.leg = z.target;
    const gr = z.walkGrid || (z.walkGrid = walkGrid(z.plan)), cell = (x, y) => { let best = -1, bd = 1e9; const cx = Math.floor(x / G), cy = Math.floor(y / G); for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const X = cx + dx, Y = cy + dy; if (X < 0 || Y < 0 || X >= gr.W || Y >= gr.H || !gr.seen[Y * gr.W + X]) continue; const d = dx * dx + dy * dy; if (d < bd) { bd = d; best = Y * gr.W + X; } } return best; };
    const clear = (ax, ay, bx, by) => { const m = Math.ceil(Math.hypot(bx - ax, by - ay) / 3); for (let i = 0; i <= m; i++) { const x = ax + (bx - ax) * i / m, y = ay + (by - ay) * i / m; if (!gr.open[Math.floor(y / G) * gr.W + Math.floor(x / G)]) return false; } return true; };
    const goal = z.target, a = cell(p.x, p.y), b = cell(goal.x, goal.y);
    if (a < 0 || b < 0 || a === b || clear(p.x, p.y, goal.x, goal.y)) return;
    const from = new Int32Array(gr.W * gr.H).fill(-2), q = [a]; from[a] = -1;
    for (let k = 0; k < q.length && from[b] === -2; k++) { const i = q[k]; for (const d of [1, -1, gr.W, -gr.W]) { const j = i + d; if (j < 0 || j >= from.length || from[j] !== -2 || !gr.seen[j]) continue; from[j] = i; q.push(j); } }
    if (from[b] === -2) return;
    const path = []; for (let i = b; i !== -1; i = from[i]) path.push({ x: (i % gr.W) * G + G / 2, y: Math.floor(i / gr.W) * G + G / 2 }); path.reverse();
    const legs = []; let at = path[0]; for (let i = 1; i < path.length; i++) if (!clear(at.x, at.y, path[i].x, path[i].y)) { at = path[i - 1]; legs.push(at); } legs.push(clear(path[path.length - 1].x, path[path.length - 1].y, goal.x, goal.y) ? goal : path[path.length - 1]);
    z.legs = legs; z.leg = z.legs.shift(); z.target = z.leg; z.stuck = 0; return;
  }
  if (z.legs && !z.target) {                                     // arrived at one corner: on to the next (or give up if you took over)
    if (!z.legs.length || Math.hypot(p.x - z.leg.x, p.y - z.leg.y) > 6) { z.legs = null; return; }
    z.leg = z.legs.shift(); z.target = z.leg; z.stuck = 0;
  }
}

export const SPIRE_FLOOR_LAYOUT = {
  size: ROOM,
  exit: 'none',
  indoor: true,
  setup(z) { loadTower(); z.plan = planOf(z.floor); z.live = null; z.walkGrid = null; },
  spawn(z, from) {
    const SPOTS = z.plan.spots;
    if (from === 'outside') return { x: CX, y: FRONT - 6, facing: 'up' };
    if (from === 'below') return { x: SPOTS.down.x, y: SPOTS.down.y + 14, facing: z.plan.mirror ? 'left' : 'right' };
    if (from === 'above') return { x: SPOTS.up.x, y: WALL + 20, facing: 'down' };
    return { x: SPOTS.lift.x, y: WALL + 20, facing: 'down' };
  },
  ground(z) {
    const p = z.plan, n = z.floor;
    buildPictures(z, p);
    for (const r of [[0, 0, RW, WALL - 2], [0, 0, SIDE, RH], [RW - SIDE, 0, SIDE, RH]]) z.addStatic(...r);
    if (n === 1) { z.addStatic(0, FRONT + 2, p.gap.x0, RH - FRONT); z.addStatic(p.gap.x1, FRONT + 2, RW - p.gap.x1, RH - FRONT); }
    else { z.addStatic(0, FRONT + 2, RW, RH - FRONT); z.addStatic(p.well.x0 - 4, p.well.y0 - 4, p.well.x1 - p.well.x0 + 8, FRONT - p.well.y0 + 6); }
    for (const m of p.mass) for (const r of m.rects) z.addStatic(r.x, r.y, r.w, r.h);
  },
  // furniture, for the tests and anyone else who asks what is in the room (drawn by buildFurniture, not the props atlas)
  props: z => z.plan.items.map(i => ({ name: `room_${i.name}`, x: i.x, y: i.y, bw: i.box.w, bh: i.box.h })),
  landmark(z) {
    z.lantern = null;
    drawGate(z);
    for (const s of z.plan.sconces) lampAt(z, s.x, s.y - 2, 0.6);
    buildFurniture(z, z.plan); buildShafts(z, z.plan); lightShafts(z);
  },
  guide(z) {
    buildMaster(z, z.floor);
    buildLife(z, z.floor);
    buildPiece(z, z.floor);
    const n = z.floor;
    if (!greeted.has(n)) {
      greeted.add(n);
      z.time.delayedCall(world.reducedMotion ? 200 : 650, () => { if (z.sys.isActive() && !document.body.classList.contains('rd-sheet-open')) masterSay(z, z.master.m.greet); });
    }
  },
  refresh(z) {
    const wasShut = z.gateShut;
    drawGate(z); lightPiece(z);
    if (wasShut && !z.gateShut) { sfx('levelup'); z.cheer = true; }
  },
  update(z, dt = 0) {
    z.roomT = (z.roomT || 0) + dt; roomWalk(z);
    if (z.live?.length && !world.reducedMotion && z.roomT - (z.liveAt || 0) > 0.09) { z.liveAt = z.roomT; drawLive(z, z.roomT); }
    if (z.roomT - (z.hourAt || 0) > 3) { z.hourAt = z.roomT; lightShafts(z); }
    if (z.cheer && !document.body.classList.contains('rd-sheet-open')) {
      z.cheer = false;
      masterSay(z, z.floor >= TOP ? 'That is the top. The whole Spire is yours.' : `The stairs are open. Floor ${z.floor + 1} is waiting.`);
    }
  },
  exitCheck(z) { // floor 1: walking out of the front door
    const p = z.player;
    if (z.floor === 1 && p.y > RH - 5 && p.body.velocity.y > 5 && p.x > z.plan.gap.x0 && p.x < z.plan.gap.x1) z.goFloor(0, 'inside');
  },
  hint(touch, z) {
    const m = masterOf(z.floor), f = floorOf(z.floor);
    const left = 2 - notesFound(z.floor).length;
    return `Floor ${z.floor}, ${f.name}. ${touch ? 'Tap' : 'Talk to'} ${m.name} ${touch ? 'to take' : 'for'} ${jobOf(z.floor) ? `the ${jobOf(z.floor).name.toLowerCase()}` : `the floor's ${rulesOf(z.floor).count} questions`}.${left ? ` ${left === 2 ? 'Two notes are' : 'One note is'} still on the floor.` : ''}`;
  },
  spots(z) {
    const n = z.floor, p = z.plan, S = p.spots;
    const out = [{ kind: 'master', door: S.master, top: p.master.y - 30 }, { kind: 'lift', door: S.lift, top: 20 }];
    if (z.piece) out.push({ kind: 'piece', door: p.piece, top: p.piece.y - 32 });
    if (z.resident) out.push({ kind: 'resident', door: p.resident, top: p.resident.y - 34 });
    for (const id of Object.keys(z.notes || {})) out.push({ kind: 'note', id, door: p.notes[id], top: p.notes[id].y - 22 });
    if (n < TOP) out.push({ kind: 'up', door: S.up, top: 20 });
    if (n > 1) out.push({ kind: 'down', door: S.down, top: p.well.y0 - 26 });
    else out.push({ kind: 'door', door: S.door, top: FRONT - 30 });
    return out;
  },
  info(z, spot) {
    const n = z.floor, tap = world.touch, m = masterOf(n), f = floorOf(n);
    if (spot.kind === 'master') {
      const run = currentRun(), best = TOWER.best[n];
      const status = run && run.n === n && !run.done ? (f.boss || (jobOf(n) && run.job) ? 'The job is waiting where you left it.' : 'Your questions are waiting.')
        : n <= TOWER.top ? `Cleared${best != null ? `, best ${best} of ${rulesOf(n).count}` : ''}. Ask again for practice.`
          : `${floorLabel(f)}. Get ${rulesOf(n).clear} of ${rulesOf(n).count} ${f.boss || jobOf(n) ? 'marks' : 'right'} to open the stairs.`;
      return { title: `${m.name}, ${m.title}`, status: `${starText(n)}. ${status}`, cls: 'ok', key: tap ? 'TAP TO TALK' : 'E TO TALK' };
    }
    if (spot.kind === 'piece') {
      const pc = z.piece.pc;
      if (!pc.kind) return { title: pc.thing, status: `Stars so far: ${totalStars()} of ${TOP * 3}.`, cls: 'done', key: tap ? 'TAP TO LOOK' : 'E TO LOOK' };
      return { title: pc.thing, status: TOWER.sorted[n] ? 'Sorted. Sort it again any time.' : 'A quick sort: four cards, two piles.', cls: TOWER.sorted[n] ? 'done' : 'ok', key: tap ? 'TAP TO SORT' : 'E TO SORT' };
    }
    if (spot.kind === 'resident') { const r = z.resident.r; return { title: `${r.name}, ${r.title}`, status: 'Works on this floor.', cls: 'done', key: tap ? 'TAP TO TALK' : 'E TO TALK' }; }
    if (spot.kind === 'note') {
      const o = z.notes[spot.id];
      return o.found ? { title: o.note.thing, status: 'Read. It shows next to the questions.', cls: 'done', key: tap ? 'TAP TO READ' : 'E TO READ' }
        : { title: o.note.thing, status: 'A note someone left here.', cls: 'ok', key: tap ? 'TAP TO READ' : 'E TO READ' };
    }
    if (spot.kind === 'lift') return { title: 'Lift', status: 'Rides to any floor you have reached.', cls: 'done', key: tap ? 'TAP TO RIDE' : 'E TO RIDE' };
    if (spot.kind === 'up') {
      if (n <= TOWER.top) return { title: `Stairs up to floor ${n + 1}`, status: floorOf(n + 1).name, cls: 'ok', key: tap ? 'TAP TO CLIMB' : 'E TO CLIMB' };
      return { title: 'Stairs up', status: `Barred. Get ${rulesOf(n).clear} of ${rulesOf(n).count} right with ${m.name} to open them.`, cls: 'done', key: tap ? 'TAP' : 'E' };
    }
    if (spot.kind === 'down') return { title: `Stairs down to floor ${n - 1}`, status: floorOf(n - 1).name, cls: 'done', key: tap ? 'TAP TO GO DOWN' : 'E TO GO DOWN' };
    return { title: 'Front door', status: 'Back out to the park.', cls: 'done', key: tap ? 'TAP TO LEAVE' : 'E TO LEAVE' };
  },
  interact(z, spot) {
    const n = z.floor;
    if (spot.kind === 'master' || spot.kind === 'lift' || (spot.kind === 'piece' && z.piece.pc.kind)) ['spire-master', 'spire-resident', 'spire-note'].forEach(k => world.hud?.hush(k));
    if (spot.kind === 'piece') {
      const pc = z.piece.pc;
      if (pc.kind) { sfx('paper'); z.stopMoving(); bus.emit('hud:tower', { sort: n }); return; }
      sfx('blip');
      const t = totalStars();
      world.hud?.say(z, z.piece.img, { key: 'spire-note', name: pc.thing, text: t ? `You have ${t} of ${TOP * 3} stars. Each floor gives three: clear it, find both notes, and get every question right in one try.` : 'Empty for now. Each floor gives three stars: clear it, find both notes, and get every question right in one try.' });
      return;
    }
    if (spot.kind === 'master') { sfx('blip'); z.stopMoving(); bus.emit('hud:tower', { floor: n }); return; }
    if (spot.kind === 'lift') { sfx('door'); z.stopMoving(); bus.emit('hud:tower', { lift: n }); return; }
    if (spot.kind === 'resident') { const r = z.resident.r; z.talk(z.resident, residentLines(z), 'spire-resident', `${r.name}, ${r.title}`); return; }
    if (spot.kind === 'note') { readNote(z, spot.id); return; }
    if (spot.kind === 'up') {
      if (n <= TOWER.top) { z.goFloor(n + 1, 'below'); return; }
      masterSay(z, `Not yet. The stairs open when you get ${rulesOf(n).clear} of my ${rulesOf(n).count} right. Come and talk to me.`);
      return;
    }
    if (spot.kind === 'down') { z.goFloor(n - 1, 'above'); return; }
    z.goFloor(0, 'inside');
  },
};
