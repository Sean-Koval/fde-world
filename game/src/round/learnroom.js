// The Learning Center's room, drawn on top of the lesson list with the same furniture the offices use. Thirteen stations
// stand in lesson order, odd ones on the wall and even ones on the floor. A lamp comes on over each lesson you've done,
// and you stand at the next one. Pressing a station opens its lesson; the list below does the same for the keyboard.
import { P, INK, R, A, fill, makeCanvas } from '../art/hd/kit.js';
import { wallFn, floorFn } from '../art/hd/grounds.js';
import { PIECES } from '../art/hd/furniture.js';
import { MOUNTS } from '../art/hd/mounts.js';
import '../art/hd/sets/index.js';
import { drawFrameTo, FRAME_H, FOOT } from '../art/people.js';
import { LESSONS, LEARN } from '../core/lessons.js';
import { esc, glyph, specFor } from './dom.js';

const W = 936, H = 186, STEP = 72, CAP = 8, WALL = 64, BASE = 134; // art pixels; BASE: where the floor pieces' footprints begin
const AT = { engagement: 'grid_planner', discovery: 'cover_photoboard', problem: 'chalk', scoping: 'side_cards', plan: 'money_andon', slice: 'side_model', design: 'side_prints',
  simpler: 'cover_mailtable', untrusted: 'vault', evals: 'goods_scale', prize: 'money_clocks', explain: 'whiteboard', replan: 'map' };
const mid = k => 36 + STEP * k;
const passed = id => !!(LEARN.did[id] || LEARN.check[id]?.ok);
const spots = LESSONS.map((l, k) => {
  const m = MOUNTS[AT[l.id]], p = PIECES[AT[l.id]]; if (!m && !p) return null;
  if (m) return { l, k, m, x: Math.round(Math.max(4, Math.min(W - m.w - 10, mid(k) - m.w / 2))), y: CAP + m.y, w: m.w, h: m.h };
  const w = p.fw * 32, d = p.fd * 32, y = BASE + 32 - d; return { l, k, p, x: Math.round(mid(k) - w / 2), y: y - p.rise, w, h: d + p.rise - 6, fy: y };
}).filter(Boolean);

let room = null; // the empty room never changes, so it is drawn once
function base() {
  if (room) return room;
  const [cv, c] = makeCanvas(W, H), wall = wallFn('school', WALL), floor = floorFn('oak');
  R(c, '#54506a', 0, 0, W, CAP); R(c, '#918caa', 0, 1, W, 1); R(c, INK, 0, CAP - 1, W, 1);
  fill(c, 0, CAP, W, WALL, (x, y) => wall(x, y - CAP)); fill(c, 0, CAP + WALL, W, H - CAP - WALL, (x, y) => floor(x, y));
  A(c, INK, 0.3, 0, CAP + WALL, W, 3); A(c, INK, 0.15, 0, CAP + WALL + 3, W, 5);
  for (const s of spots) if (s.m) { c.save(); c.translate(s.x, s.y); s.m.draw(c, {}, { night: 0 }); c.restore(); }
  for (const s of spots) if (s.p) { c.save(); c.translate(s.x, s.fy); s.p.draw(c, s.w, s.p.fd * 32, {}); c.restore(); }
  return (room = cv);
}
function draw(cv) {
  const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.drawImage(base(), 0, 0);
  const next = LESSONS.findIndex(l => !passed(l.id)), you = next < 0 ? 6 : next, stand = (spec, dir, x, y) => drawFrameTo(c, spec, dir, 'idle', 0, Math.round(x - 24), y - (FRAME_H - FOOT));
  if (next >= 0) lamps(c, next);
  // you in front of the next station; Sam one aisle along, looking your way
  const side = you < 11 ? 1 : -1;
  stand(specFor(null, 'me'), 'up', mid(you) + (you % 2 ? 44 : 0), 176);
  stand(specFor(null, 'sam_fde'), side > 0 ? 'left' : 'right', mid(you + side) + (you % 2 ? 44 * side : 0), 180);
}
// Evening light, with a lamp over what is done. People are drawn after it, so nobody stands behind a lamp's glow.
function lamps(c, next) {
  const [nv, n] = makeCanvas(W, H); n.fillStyle = 'rgba(13,15,44,.46)'; n.fillRect(0, 0, W, H); n.globalCompositeOperation = 'destination-out';
  const pool = (x, y, r, a) => { const g = n.createRadialGradient(x, y, 6, x, y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.55, `rgba(0,0,0,${a * 0.75})`); g.addColorStop(1, 'rgba(0,0,0,0)'); n.fillStyle = g; n.fillRect(x - r, y - r, r * 2, r * 2); };
  for (const s of spots) { const cx = s.x + s.w / 2, cy = s.y + s.h / 2; if (passed(s.l.id)) pool(cx, cy, Math.max(70, s.w * 0.75), 1); else if (s.k === next) pool(cx, cy + 20, 78, 0.8); }
  c.drawImage(nv, 0, 0);
  c.globalCompositeOperation = 'soft-light'; for (const s of spots) if (passed(s.l.id)) { const cx = s.x + s.w / 2, cy = s.y + s.h / 2, g = c.createRadialGradient(cx, cy, 4, cx, cy, 72); g.addColorStop(0, 'rgba(255,214,130,.55)'); g.addColorStop(1, 'rgba(255,214,130,0)'); c.fillStyle = g; c.fillRect(cx - 72, cy - 72, 144, 144); }
  c.globalCompositeOperation = 'source-over';
}
const pc = (v, of) => (v / of * 100).toFixed(2) + '%';
export function roomHTML() {
  const next = LESSONS.find(l => !passed(l.id));
  return `<div class="lr" aria-hidden="true"><canvas width="${W}" height="${H}"></canvas>${spots.map(s => { const ok = passed(s.l.id);
    return `<button type="button" tabindex="-1" class="lr-spot${ok ? ' ok' : s.l === next ? ' next' : ''}" data-l="${s.l.id}" data-tip="${esc(s.l.title)}" style="left:${pc(s.x, W)};top:${pc(s.y, H)};width:${pc(s.w, W)};height:${pc(s.h, H)}"><em>${ok ? glyph('check') : s.k + 1}</em></button>`; }).join('')}</div>`;
}
export function drawRoom(pane) {
  const cv = pane.querySelector('.lr canvas'); if (!cv) return;
  const go = () => { try { draw(cv); } catch (e) { cv.parentElement?.remove(); } }; // no canvas here: the list still has every lesson
  if (room) go(); else requestAnimationFrame(() => setTimeout(go, 0)); // the first drawing waits until the window is up
}
