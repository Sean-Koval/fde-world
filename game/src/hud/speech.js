// Speech bubbles beside whoever is talking. DOM only, no Phaser: a caller passes an anchor function that returns the
// speaker's head and feet in page px (or null while they can't be seen) and a bounds function for the area the bubble
// must stay inside (the canvas, or the office band in a round). Bubbles follow their speaker every frame, wrap their
// text, stay inside the bounds, flip under the speaker when there is no room above, and step aside from each other.
// The bottom of the screen is left to informational toasts.
import { uiK, rectOf } from '../ui/scale.js';

const CSS = `
#speech { position: fixed; inset: 0; pointer-events: none; z-index: 45; }
.sp-bubble { position: fixed; left: 0; top: 0; box-sizing: border-box; pointer-events: auto; cursor: pointer;
  max-width: var(--sp-max, 340px); min-width: 120px; padding: 9px 13px 11px;
  background: var(--doc, #fbf6e9); color: var(--doc-ink, #231f2c); border: 3px solid var(--ui-line, #0b0c14); border-radius: 6px;
  box-shadow: 0 4px 0 rgba(0,0,0,.38);
  font-family: var(--body, system-ui, sans-serif); font-size: 17px; line-height: 1.4; text-align: left;
  white-space: normal; overflow-wrap: anywhere; word-break: normal; opacity: 0; transition: opacity .06s; }
.sp-bubble.on { opacity: 1; }
.sp-bubble.pop { animation: sp-pop .1s steps(3) both; }
.sp-bubble .sp-name { display: block; font: 19px/1.05 var(--pixel-face, var(--pixel, monospace)); letter-spacing: 0; margin-bottom: 3px;
  color: var(--doc-dim, #6a6274); text-transform: none; }
.sp-bubble .sp-text { display: block; max-height: var(--sp-maxh, calc(40 * var(--vh))); overflow-y: auto; }
.sp-bubble.good { border-left: 7px solid #3f8f5a; } .sp-bubble.mixed { border-left: 7px solid #d8a72f; } .sp-bubble.weak { border-left: 7px solid #c2453c; }
.sp-bubble .sp-tail { position: absolute; width: 0; height: 0; border: 9px solid transparent; pointer-events: none; }
.sp-bubble .sp-tail::after { content: ''; position: absolute; width: 0; height: 0; border: 6px solid transparent; }
.sp-bubble.above .sp-tail { top: 100%; border-top: 11px solid #0b0c14; border-bottom: 0; margin-left: -9px; }
.sp-bubble.above .sp-tail::after { left: -6px; top: -14px; border-top: 8px solid var(--doc, #fbf6e9); border-bottom: 0; }
.sp-bubble.below .sp-tail { bottom: 100%; border-bottom: 11px solid #0b0c14; border-top: 0; margin-left: -9px; }
.sp-bubble.below .sp-tail::after { left: -6px; top: 4px; border-bottom: 8px solid var(--doc, #fbf6e9); border-top: 0; }
.sp-bubble.out { opacity: 0; transition: opacity .1s; }
@keyframes sp-pop { from { transform: scale(.86); } to { transform: none; } }
@media (max-width: 520px) { .sp-bubble { font-size: 15px; padding: 8px 11px 10px; } }
@media (prefers-reduced-motion: reduce) { .sp-bubble.pop { animation: none; } }
body.look-calm #speech { display: none; }
/* A scripted talk: several lines from one person, numbered, with a way back, a way on and a way out. */
.sp-bubble.script { cursor: default; padding: 8px 10px 9px 13px; min-width: min(300px, calc(86 * var(--vw))); }
.sp-bubble .sp-head { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
.sp-bubble .sp-head .sp-name { flex: 1; margin: 0; } .sp-bubble .sp-role { color: #7a7282; font-family: var(--body, system-ui, sans-serif); letter-spacing: 0; font-size: 12px; }
.sp-bubble .sp-n { font-family: var(--pixel, monospace); font-size: 12px; color: #5c5566; white-space: nowrap; }
.sp-bubble .sp-x { appearance: none; background: none; border: 2px solid transparent; color: #231f2c; width: 30px; height: 30px; margin: -3px -3px -3px 0; padding: 0; font: 700 17px/1 var(--body, system-ui, sans-serif); cursor: pointer; border-radius: 4px; }
.sp-bubble .sp-x:hover { background: #ece2ca; } .sp-bubble button:focus-visible { outline: 3px solid #2f6fb0; outline-offset: 1px; }
.sp-bubble .sp-foot { display: flex; align-items: center; gap: 8px; margin-top: 9px; }
.sp-bubble .sp-dots { display: flex; gap: 5px; flex: 1; } .sp-bubble .sp-dots i { width: 8px; height: 8px; background: #d9cfb8; box-shadow: 0 0 0 2px #0b0c1422; } .sp-bubble .sp-dots i.on { background: #a2552a; } .sp-bubble .sp-dots i.was { background: #d3a27f; }
.sp-bubble .sp-b { appearance: none; min-height: 34px; padding: 5px 11px; background: #efe5cd; color: #231f2c; border: 2px solid #0b0c14; border-radius: 4px; box-shadow: 0 2px 0 #0b0c1466; font-family: var(--pixel, monospace); font-size: 12px; cursor: pointer; }
.sp-bubble .sp-b:active { transform: translateY(2px); box-shadow: none; } .sp-bubble .sp-b.go { background: #f2c14e; } .sp-bubble .sp-b[disabled] { opacity: .35; cursor: default; }
.sp-bubble .sp-b kbd { font: inherit; opacity: .6; margin-left: 5px; } @media (hover: none) { .sp-bubble .sp-b kbd { display: none; } .sp-bubble .sp-b { min-height: 42px; padding: 6px 14px; } .sp-bubble .sp-x { width: 40px; height: 40px; } }
.sp-bubble.script.last { background: #fdf9ee; }
.sp-bubble.faced { display: grid; grid-template-columns: 64px 1fr; column-gap: 11px; } .sp-bubble.faced > :not(.sp-face, .sp-tail) { grid-column: 2; min-width: 0; }
.sp-bubble .sp-face { grid-row: 1 / span 2; width: 64px; height: 64px; box-sizing: border-box; image-rendering: auto; background: #cfe0dc; border: 2px solid #0b0c14; border-radius: 4px; margin-top: 2px; } .sp-bubble.faced .sp-foot { grid-column: 1 / -1 !important; }
@media (max-width: 520px) { .sp-bubble.faced { grid-template-columns: 52px 1fr; column-gap: 9px; } .sp-bubble .sp-face { width: 52px; height: 52px; } }
`;

const GAP = 10;   // between the speaker's head and the bubble's tail tip
const TAIL = 11;
const PAD = 6;    // from the bounds' edges

function sheetRect() {
  if (typeof document === 'undefined' || !document.body.classList.contains('rd-sheet-open')) return null;
  const el = document.querySelector('#round .rd-sheet .pane');
  return el ? rectOf(el) : null;
}

const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// How long a line stays up: long enough to read it, never forever.
export const readMs = (text) => Math.max(3200, Math.min(11000, 2200 + String(text || '').length * 55));

// Where a bubble of size (w, h) goes for an anchor { x, top, bottom } inside bounds { left, top, right, bottom }.
// Above the head when it fits, else under the feet, else whichever side has more room (the text then scrolls).
// `taken` holds rects already placed; the bubble steps up, then down, to clear them. Pure, for tests.
export function placeBubble(a, w, h, b, taken = []) {
  const left0 = Math.max(b.left + PAD, Math.min(b.right - PAD - w, a.x - w / 2));
  const roomAbove = a.top - GAP - TAIL - (b.top + PAD), roomBelow = (b.bottom - PAD) - (a.bottom + GAP + TAIL);
  let side = h <= roomAbove ? 'above' : h <= roomBelow ? 'below' : (roomAbove >= roomBelow ? 'above' : 'below');
  let top = side === 'above' ? a.top - GAP - TAIL - h : a.bottom + GAP + TAIL;
  top = Math.max(b.top + PAD, Math.min(b.bottom - PAD - h, top));
  let left = left0;
  const hits = (l, t) => taken.some(r => l < r.left + r.width + 4 && l + w + 4 > r.left && t < r.top + r.height + 4 && t + h + 4 > r.top);
  if (hits(left, top)) {
    // try sliding sideways first (keeps the bubble at its speaker's height), then stacking above/below the others
    const tries = [];
    for (const r of taken) {
      tries.push([r.left + r.width + 8, top], [r.left - w - 8, top], [left, r.top - h - 8], [left, r.top + r.height + 8]);
    }
    const ok = tries.map(([l, t]) => [Math.max(b.left + PAD, Math.min(b.right - PAD - w, l)), Math.max(b.top + PAD, Math.min(b.bottom - PAD - h, t))])
      .filter(([l, t]) => !hits(l, t))
      .sort((p, q) => (Math.abs(p[0] - left0) + Math.abs(p[1] - top)) - (Math.abs(q[0] - left0) + Math.abs(q[1] - top)))[0];
    if (ok) { [left, top] = ok; }
  }
  // the tail points at the speaker, kept inside the bubble's rounded corners
  const tailX = Math.max(14, Math.min(w - 14, a.x - left));
  if (top + h <= a.top) side = 'above'; else if (top >= a.bottom) side = 'below';
  return { left: Math.round(left), top: Math.round(top), side, tailX: Math.round(tailX), maxH: Math.max(60, Math.max(roomAbove, roomBelow)) };
}

export class SpeechLayer {
  constructor(parent = document.body) {
    if (!document.getElementById('speech-css')) { const st = document.createElement('style'); st.id = 'speech-css'; st.textContent = CSS; document.head.appendChild(st); }
    this.root = document.createElement('div'); this.root.id = 'speech'; this.root.setAttribute('aria-live', 'polite');
    parent.appendChild(this.root);
    this.items = new Map(); // key -> item
    this._tick = () => this.tick();
    this.raf = 0;
  }
  // say({ key, name, text, anchor, bounds, ms, tone, cls, reduced, onClose }) -> the element. A second line from the same
  // key replaces the first. anchor() -> { x, top, bottom } in page px, or null to hide while the speaker is off screen.
  say(o) {
    const key = o.key || o.name || 'speaker';
    this.close(key, true);
    const el = document.createElement('div');
    el.className = `sp-bubble ${o.cls || ''} ${o.tone || ''}`.replace(/\s+/g, ' ').trim();
    el.setAttribute('role', 'status');
    if (o.speaker) el.dataset.speaker = o.speaker;
    el.innerHTML = `${o.name ? `<b class="sp-name">${esc(o.name)}</b>` : ''}<span class="sp-text">${esc(o.text)}</span><i class="sp-tail" aria-hidden="true"></i>`;
    this.root.appendChild(el);
    const item = { key, el, o, born: performance.now(), shown: false };
    el.onclick = () => this.close(key);
    this.items.set(key, item);
    const ms = o.ms ?? readMs(o.text);
    item.timer = setTimeout(() => this.close(key), ms);
    this.layout();
    if (!this.raf) this.raf = requestAnimationFrame(this._tick);
    return el;
  }
  // script({ key, name, role, portrait, lines, anchor, bounds, near, action, onLine, onClose }) -> { next, back, close, at }. A talk
  // with a fixed set of lines. It says where you are ("2 of 5"), goes on and back, and says plainly when it is over.
  // It never closes by itself while you are still reading. It closes on Done, the cross, Escape, a tap anywhere else,
  // or when near() stops being true (you walked off). onClose(finished) gets true when every line was shown.
  // action: { label, fn } puts one more button on the last line. portrait: the speaker's face (a portraitURL).
  script(o) {
    const lines = (o.lines || []).map(l => String(l || '').trim()).filter(Boolean); if (!lines.length) return null;
    this.endScript(); const n = lines.length, key = o.key || o.name || 'speaker'; this.close(key, true); let i = 0, far = 0;
    const el = document.createElement('div'); el.className = 'sp-bubble script'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', `${o.name || 'Someone'} is talking`);
    if (o.speaker) el.dataset.speaker = o.speaker;
    if (o.portrait) el.classList.add('faced');
    el.innerHTML = `${o.portrait ? `<img class="sp-face" data-face alt="" src="${esc(o.portrait)}">` : ''}<div class="sp-head"><b class="sp-name">${esc(o.name || '')}${o.role ? ` <span class="sp-role">${esc(o.role)}</span>` : ''}</b><span class="sp-n" aria-live="polite"></span><button type="button" class="sp-x" aria-label="Close">\u00d7</button></div>
      <span class="sp-text" aria-live="polite"></span><div class="sp-foot"><span class="sp-dots" aria-hidden="true">${n > 1 ? lines.map(() => '<i></i>').join('') : ''}</span><button type="button" class="sp-b act" hidden></button><button type="button" class="sp-b prev">Back</button><button type="button" class="sp-b go"></button></div><i class="sp-tail" aria-hidden="true"></i>`;
    this.root.appendChild(el); const q = (k) => el.querySelector(k), it = { key, el, o: { ...o, maxW: o.maxW || 360 }, born: performance.now(), shown: false };
    const api = { el, get at() { return i; }, of: n, next: () => { if (i < n - 1) { i++; draw(); } else api.close(true); }, back: () => { if (i > 0) { i--; draw(); } }, close: (done = i === n - 1) => { if (this.live !== api) return; this.live = null; document.removeEventListener('keydown', keys, true); document.removeEventListener('pointerdown', away, true); clearInterval(watch); it.o.onClose = null; this.close(key); try { o.onClose && o.onClose(!!done); } catch (e) { /* ignore */ } } };
    const draw = () => {
      const last = i === n - 1; q('.sp-n').textContent = n > 1 ? `${i + 1} of ${n}` : ''; q('.sp-text').textContent = lines[i]; q('.sp-text').scrollTop = 0; it.capped = false; el.style.removeProperty('--sp-maxh');
      el.querySelectorAll('.sp-dots i').forEach((d, k) => { d.className = k === i ? 'on' : k < i ? 'was' : ''; });
      const b = q('.prev'), g = q('.go'), a = q('.act'); b.hidden = n < 2; b.disabled = i === 0; g.innerHTML = `${last ? 'Done' : 'Next'}<kbd>E</kbd>`; el.classList.toggle('last', last); a.hidden = !(last && o.action); if (o.action) a.textContent = o.action.label;
      try { o.onLine && o.onLine(i, last); } catch (e) { /* ignore */ } this.layout();
    };
    const keys = (e) => {
      const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable) || e.metaKey || e.ctrlKey || e.altKey || document.body.classList.contains('rd-sheet-open')) return; const k = e.key.toLowerCase();
      if (k === 'escape') api.close(); else if (k === 'e' || k === 'enter' || k === ' ') { if (e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); return; } const f = document.activeElement; if (f && el.contains(f) && k !== 'e') return; api.next(); } else if (k === 'backspace' || k === 'q') api.back(); else return;
      e.preventDefault(); e.stopImmediatePropagation();
    };
    const away = (e) => { if (el.contains(e.target) || (e.target.closest && e.target.closest('#hud .joy, #hud .act'))) return; if (e.target.tagName === 'CANVAS') this.spent = performance.now(); api.close(); };
    // A few steps to the side is fine; walking off ends the talk.
    const watch = setInterval(() => { let ok = true; try { ok = o.near ? !!o.near() : true; } catch (e) { ok = false; } far = ok ? 0 : far + 1; if (far > 2) api.close(); }, 120);
    q('.sp-x').onclick = () => api.close(); q('.go').onclick = () => api.next(); q('.prev').onclick = () => api.back(); q('.act').onclick = () => { const f = o.action.fn; api.close(true); f(); };
    document.addEventListener('keydown', keys, true); setTimeout(() => { if (this.live === api) document.addEventListener('pointerdown', away, true); }, 0);
    this.live = api; it.script = true; this.items.set(key, it); draw(); if (!this.raf) this.raf = requestAnimationFrame(this._tick); return api;
  }
  // The touch button and E do the same thing: true when a scripted talk took the press.
  advance() { if (!this.live) return false; this.live.next(); return true; }
  // The tap that puts a talk away does only that: a scene asks before it walks anyone to where the tap landed.
  tookTap() { const t = this.spent; this.spent = 0; return !!t && performance.now() - t < 900; }
  endScript() { if (this.live) this.live.close(); }
  has(key) { return this.items.has(key); }
  close(key, now = false) {
    const it = this.items.get(key); if (!it) return;
    this.items.delete(key); clearTimeout(it.timer);
    const done = () => it.el.remove();
    if (now || it.o.reduced) done(); else { it.el.classList.add('out'); setTimeout(done, 100); }
    try { it.o.onClose && it.o.onClose(); } catch (e) { /* ignore */ }
  }
  clear() { this.endScript(); for (const k of [...this.items.keys()]) this.close(k, true); }
  tick() {
    this.raf = 0;
    if (!this.items.size) return;
    this.layout();
    this.raf = requestAnimationFrame(this._tick);
  }
  layout() {
    const taken = [];
    // oldest first, so a new line steps aside rather than shoving an older one around every frame
    const list = [...this.items.values()].sort((p, q) => p.born - q.born);
    for (const it of list) {
      let a = null, b = null;
      try { a = it.o.anchor ? it.o.anchor() : null; b = it.o.bounds ? it.o.bounds() : null; } catch (e) { a = null; }
      if (!b) b = { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
      const K = uiK(); if (K !== 1) { b = { left: b.left / K, top: b.top / K, right: b.right / K, bottom: b.bottom / K }; if (a) a = { x: a.x / K, top: a.top / K, bottom: a.bottom / K }; } // places come in page pixels
      if (it.o.near && !it.script && performance.now() - it.born > 900) { let ok = true; try { ok = it.o.near(); } catch (e) { ok = false; } if (!ok) { this.close(it.key); continue; } }
      const visible = a && a.x >= b.left - 4 && a.x <= b.right + 4 && a.bottom >= b.top && a.top <= b.bottom;
      if (!visible) { it.el.style.visibility = 'hidden'; continue; }
      it.el.style.visibility = '';
      const maxW = Math.max(140, Math.min(it.o.maxW || 340, (b.right - b.left) - 2 * PAD));
      it.el.style.setProperty('--sp-max', maxW + 'px');
      const w = it.el.offsetWidth, h = it.el.offsetHeight;
      const p = placeBubble(a, w, h, b, taken);
      if (h > p.maxH && !it.capped) { it.capped = true; it.el.style.setProperty('--sp-maxh', Math.max(48, p.maxH - 36) + 'px'); }
      it.el.style.transform = '';
      it.el.style.left = p.left + 'px'; it.el.style.top = p.top + 'px';
      it.el.classList.toggle('above', p.side === 'above'); it.el.classList.toggle('below', p.side === 'below');
      const tail = it.el.lastElementChild; if (tail) tail.style.left = p.tailX + 'px';
      // An open sheet (the Yard, the tower, the notebook) wins: a bubble that would cover it hides, so it never
      // sits over buttons and swallows their clicks.
      const pane = sheetRect();
      if (pane && p.left < pane.right && p.left + w > pane.left && p.top < pane.bottom && p.top + h > pane.top) { it.el.style.visibility = 'hidden'; continue; }
      taken.push({ left: p.left, top: p.top, width: w, height: h });
      if (!it.shown) { it.shown = true; it.el.classList.add('on'); if (!it.o.reduced) it.el.classList.add('pop'); }
    }
  }
}

// Screen-space anchor for a Phaser sprite (origin 0.5, 1): its head top, its feet, and its centre x, in page px.
export function spriteAnchor(scene, sprite, headPad = 2) {
  return () => {
    if (!scene || !sprite || !sprite.active || !sprite.visible || !scene.sys?.isActive?.()) return null;
    const cam = scene.cameras.main, r = scene.game.canvas.getBoundingClientRect();
    const sx = r.width / scene.scale.width, sy = r.height / scene.scale.height;
    const v = cam.worldView;
    const px = (wx) => r.left + (cam.x + (wx - v.x) * cam.zoom) * sx;
    const py = (wy) => r.top + (cam.y + (wy - v.y) * cam.zoom) * sy;
    const top = sprite.y - sprite.displayHeight * sprite.originY - headPad;
    return { x: px(sprite.x), top: py(top), bottom: py(sprite.y) };
  };
}
// The area a world bubble may use: the canvas, clear of the HUD's top row.
export function canvasBounds(scene, topPad = 0) {
  return () => {
    const r = scene.game.canvas.getBoundingClientRect();
    return { left: Math.max(0, r.left), top: Math.max(0, r.top) + topPad * uiK(), right: Math.min(window.innerWidth, r.right), bottom: Math.min(window.innerHeight, r.bottom) };
  };
}

// One layer for the whole page: world lines and round reactions share it, so they step aside from each other.
let LAYER = null;
export function speech() { if (!LAYER || !LAYER.root.isConnected) LAYER = new SpeechLayer(document.body); return LAYER; }
