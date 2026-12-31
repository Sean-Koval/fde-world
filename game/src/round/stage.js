// A dressing room for one character (DOM only): a large live preview that turns through eight directions, walks, runs
// and acts, with the light, the aura and the trail they wear. The Profile and Wardrobe tabs share it.
//
//   const st = mountStage(host, { spec, worn, state, moves: true });
//   st.set(spec, worn)      show someone else, or the same person in other clothes (keeps turning and walking)
//   st.act('wave', 3)       do something once, then go back to standing or walking
//   st.turn(1)              an eighth of a turn
// state is any object the caller keeps, so a redraw of the page carries on where it was.
import { uiK } from '../ui/scale.js';
import './characters.css';
import { People, sfx } from './dom.js';
import { glyph } from '../ui/ui.js';
import { calmMotion } from '../core/settings.js';

const W = 120, H = 112, FLOOR = 94;            // the room in art pixels; FLOOR is where the feet stand
const RING = ['down', 'downright', 'right', 'upright', 'up', 'upleft', 'left', 'downleft'];
export const MOVES = [['idle', 'Stand'], ['walk', 'Walk'], ['run', 'Run'], ['talk', 'Talk'], ['think', 'Think'], ['wave', 'Wave'], ['dance', 'Dance']];
const LOOPING = new Set(['idle', 'walk', 'run', 'talk', 'think', 'dance']);
const PACE = { walk: 15, run: 19 };

// The frame of a movement at a time, and whether a one-off is over.
export function frameAt(mod, anim, ms) {
  const a = mod.ANIMS[anim] || mod.ANIMS.idle;
  if (!a.ms) return { f: Math.floor(ms / 1000 * (PACE[anim] || a.fps || 8)) % a.frames, done: ms > a.frames * 1000 / (a.fps || 8) };
  const total = a.ms.reduce((t, [, d]) => t + d, 0); let t = ms % total;
  for (const [f, d] of a.ms) { if (t < d) return { f, done: ms >= total }; t -= d; }
  return { f: 0, done: true };
}

// Pictures of one person, drawn as they are needed.
const cache = new Map();
export function frameOf(mod, spec, dir, anim, f) {
  const k = JSON.stringify(spec); let m = cache.get(k);
  if (!m) { m = new Map(); cache.set(k, m); if (cache.size > 40) cache.delete(cache.keys().next().value); }
  const id = `${anim}|${dir}|${f}`; let c = m.get(id);
  if (!c) m.set(id, c = mod.drawStrip(spec, dir, anim, [f]));
  return c;
}

let room = null;
function drawRoom() {
  if (room) return room;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), R = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  // wall: tall panels, lit from the upper left
  R('#2a3350', 0, 0, W, 78);
  for (let i = 0; i < 6; i++) { const a = i * 20; R('#333e61', a + 2, 6, 16, 64); R('#3f4c74', a + 2, 6, 16, 1); R('#3f4c74', a + 2, 6, 1, 64); R('#1f2740', a + 17, 7, 1, 63); R('#1f2740', a + 3, 69, 15, 1); R('#2f395a', a + 5, 9, 10, 58); }
  R('#1a2036', 0, 74, W, 4); R('#4a5882', 0, 74, W, 1);
  // a mirror with bulbs on the left and a rail of clothes on the right
  R('#6b3f2a', 5, 12, 23, 50); R('#a0683f', 6, 13, 21, 48); R('#87b2c8', 8, 15, 17, 44); R('#a9cfdd', 8, 15, 17, 14); x.fillStyle = '#d6ecf2'; for (let i = 0; i < 9; i++) x.fillRect(11 + i, 38 - i * 2, 2, 2);
  for (let i = 0; i < 6; i++) for (const a of [6, 25]) { R('#fff3c8', a, 16 + i * 8, 2, 2); }
  R('#8b90a6', 91, 17, 27, 1); R('#5a6078', 92, 18, 1, 50); R('#5a6078', 116, 18, 1, 50);
  for (const [a, col, sh, l] of [[94, '#7a3a48', '#5a2834', 27], [99, '#4f7a58', '#385a41', 31], [104, '#c79a4b', '#99723a', 25], [109, '#3f63a0', '#2d4878', 33]]) { R(sh, a, 21, 5, l); R(col, a, 21, 4, l); R('#ffffff30', a, 21, 1, l); R('#c9ccd8', a + 1, 18, 1, 3); }
  // floor boards and a round carpeted step
  for (let y = 78; y < H; y++) { R(y % 6 === 0 ? '#5b3a28' : (y % 12 < 6 ? '#7d5136' : '#754b32'), 0, y, W, 1); }
  for (let i = 0; i < 14; i++) R('#5b3a28', (i * 29) % W, 78 + ((i * 12) % 34), 1, 6);
  const oval = (cx, cy, rx, ry, col) => { x.fillStyle = col; for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2)); x.fillRect(cx - w, cy + y, w * 2, 1); } };
  oval(60, 101, 37, 9, '#3b2318'); oval(60, 98, 36, 9, '#8f5a3a'); oval(60, 96, 36, 9, '#b87a4c'); oval(60, 95, 34, 8, '#8c2f3c'); oval(60, 95, 31, 7, '#a83c49'); oval(58, 94, 24, 5, '#b94a55');
  // warm light falling on the step
  const g = x.createRadialGradient(56, 62, 6, 58, 66, 58); g.addColorStop(0, 'rgba(255,226,160,.34)'); g.addColorStop(0.55, 'rgba(255,214,140,.10)'); g.addColorStop(1, 'rgba(10,12,30,.42)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  return (room = c);
}

const AURA = { glow: '166,207,98', sparkle: '143,220,195', golden: '245,200,90' };
function under(ctx, worn, moving, side, ms, calm) {
  const cx = W / 2, rgb = AURA[worn.aura];
  if (rgb) {
    const p = calm ? 0.55 : 0.55 + 0.18 * Math.sin(ms / 420), g = ctx.createRadialGradient(cx, FLOOR - 30, 4, cx, FLOOR - 30, 40);
    g.addColorStop(0, `rgba(${rgb},${p})`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (worn.trail && moving && side) {
    if (worn.trail === 'rainbow') ['#dc6b4e', '#f5c85a', '#a6cf62', '#3fae9c', '#6db1dc', '#8c5aa0'].forEach((c, i) => { ctx.fillStyle = c; ctx.globalAlpha = 0.85; for (let k = 0; k < 24; k++) ctx.fillRect(cx - side * (6 + k * 2) - 1, FLOOR - 24 + i * 2 + Math.round(Math.sin(k / 3 + ms / 160) * 1.5), 2, 2); ctx.globalAlpha = 1; });
    else { ctx.fillStyle = '#8fdcc3'; for (let i = 1; i <= 4; i++) { ctx.globalAlpha = 1 - i * 0.22; ctx.fillRect(cx - side * (i * 10 + (Math.floor(ms / 40) % 10)), FLOOR - (i % 2) * 2, 4, 2); } ctx.globalAlpha = 1; }
  }
}
function over(ctx, worn, ms, calm) {
  if (calm || (worn.aura !== 'sparkle' && worn.aura !== 'golden')) return;
  ctx.fillStyle = worn.aura === 'golden' ? '#fbe9a6' : '#fbf7ef'; const n = Math.floor(ms / 140);
  for (let i = 0; i < 5; i++) { const s = (n + i * 7) % 16, x = W / 2 + ((i * 37 + Math.floor((n + i * 7) / 16) * 13) % 44) - 22, y = FLOOR - 8 - s * 4; ctx.fillRect(x, y, 1, 1); if (s % 4 < 2) { ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); } }
}

export function mountStage(host, { spec = null, worn = {}, state = {}, moves = true, label = 'Your FDE' } = {}) {
  if (!host) return null;
  const st = state; st.dir = RING.includes(st.dir) ? st.dir : 'down'; st.move = st.move || 'idle';
  let cur = { spec, worn }, one = null, t0 = performance.now(), timer = null;
  host.innerHTML = `<div class="ch-stage"><canvas class="ch-cv" width="${W}" height="${H}" tabindex="0" role="img" aria-label="${label}. Drag or use the arrow keys to turn."></canvas>
    <button class="ch-turn l" data-t="-1" aria-label="Turn left">${glyph('back')}</button><button class="ch-turn r" data-t="1" aria-label="Turn right">${glyph('next')}</button></div>
    ${moves ? `<div class="ch-moves" role="group" aria-label="Movements">${MOVES.map(([id, l]) => `<button class="ch-move" data-m="${id}" aria-pressed="${st.move === id}">${l}</button>`).join('')}</div>` : ''}`;
  const cv = host.querySelector('.ch-cv'), ctx = cv.getContext && cv.getContext('2d');
  const paint = () => {
    const m = People.mod; if (!ctx || !m) return;
    const calm = calmMotion(), ms = calm ? 0 : performance.now() - t0;
    let anim = one ? one.anim : st.move;
    let { f, done } = frameAt(m, anim, one ? performance.now() - one.at : ms);
    if (one && done && performance.now() - one.at >= one.ms) { one = null; t0 = performance.now(); anim = st.move; f = 0; }
    ctx.imageSmoothingEnabled = false; ctx.drawImage(drawRoom(), 0, 0);
    if (!cur.spec) return;
    const side = st.dir.endsWith('right') ? 1 : st.dir.endsWith('left') ? -1 : 0;
    under(ctx, cur.worn || {}, anim === 'walk' || anim === 'run', side, ms, calm);
    try { ctx.drawImage(frameOf(m, cur.spec, st.dir, anim, f), (W - m.FRAME_W) / 2, FLOOR + m.FOOT - m.FRAME_H); } catch (e) { /* a preview is a nicety */ }
    over(ctx, cur.worn || {}, ms, calm);
  };
  const loop = () => { if (!cv.isConnected) { timer = null; return; } paint(); timer = requestAnimationFrame(loop); };
  const turn = (n) => { st.dir = RING[(RING.indexOf(st.dir) + n + 8) % 8]; paint(); };
  const act = (anim, times = 1) => {
    const m = People.mod; if (!m || !m.ANIMS[anim]) return;
    const a = m.ANIMS[anim], len = a.ms ? a.ms.reduce((t, [, d]) => t + d, 0) : a.frames * 1000 / (a.fps || 8);
    if (calmMotion()) return; one = { anim, at: performance.now(), ms: len * times };
  };
  host.querySelectorAll('[data-t]').forEach(b => { b.onclick = () => { sfx('click'); turn(+b.dataset.t); }; });
  host.querySelectorAll('[data-m]').forEach(b => { b.onclick = () => {
    sfx('click'); const id = b.dataset.m;
    if (LOOPING.has(id)) { st.move = id; one = null; t0 = performance.now(); host.querySelectorAll('[data-m]').forEach(q => q.setAttribute('aria-pressed', String(q === b))); } else act(id, 5);
    paint();
  }; });
  let drag = null;
  cv.addEventListener('pointerdown', (e) => { drag = e.clientX; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* old browsers */ } });
  cv.addEventListener('pointermove', (e) => { if (drag == null) return; const d = e.clientX - drag, step = 26; if (Math.abs(d) >= step) { turn(d > 0 ? 1 : -1); drag = e.clientX; } });
  for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, () => { drag = null; });
  cv.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); turn(e.key === 'ArrowLeft' ? -1 : 1); } });
  // whole-number scale: every art pixel is the same size on screen
  const fit = () => { const w = host.clientWidth || W * 2, K = uiK(), k = Math.max(1, Math.min(4 * K, Math.floor(w * K / W))) / K; cv.style.width = `${W * k}px`; cv.style.height = `${H * k}px`; };
  fit(); if (typeof ResizeObserver === 'function') { const ro = new ResizeObserver(() => { if (cv.isConnected) fit(); else ro.disconnect(); }); ro.observe(host); }
  paint(); if (typeof requestAnimationFrame === 'function') loop();
  return { set(s, w = null) { cur = { spec: s, worn: w || cur.worn }; paint(); }, act, turn, paint, state: st, get running() { return timer != null; } };
}
