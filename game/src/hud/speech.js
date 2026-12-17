// Speech bubbles beside whoever is talking. DOM only, no Phaser: a caller passes an anchor function that returns the
// speaker's head and feet in page px (or null while they can't be seen) and a bounds function for the area the bubble
// must stay inside (the canvas, or the office band in a round). Bubbles follow their speaker every frame, wrap their
// text, stay inside the bounds, flip under the speaker when there is no room above, and step aside from each other.
// The bottom of the screen is left to informational toasts.

const CSS = `
#speech { position: fixed; inset: 0; pointer-events: none; z-index: 45; }
.sp-bubble { position: fixed; left: 0; top: 0; box-sizing: border-box; pointer-events: auto; cursor: pointer;
  max-width: var(--sp-max, 340px); min-width: 120px; padding: 9px 13px 11px;
  background: #fbf6e9; color: #231f2c; border: 3px solid #0b0c14; border-radius: 6px;
  box-shadow: 0 4px 0 rgba(0,0,0,.38), inset 0 -3px 0 #e6dcc4;
  font-family: var(--body, system-ui, sans-serif); font-size: 16px; line-height: 1.45; text-align: left;
  white-space: normal; overflow-wrap: anywhere; word-break: normal; opacity: 0; transition: opacity .16s; }
.sp-bubble.on { opacity: 1; }
.sp-bubble.pop { animation: sp-pop .22s steps(4) both; }
.sp-bubble .sp-name { display: block; font-family: var(--pixel, monospace); font-size: 11px; letter-spacing: .5px; margin-bottom: 3px;
  color: #a2552a; text-transform: none; }
.sp-bubble .sp-text { display: block; max-height: var(--sp-maxh, 40vh); overflow-y: auto; }
.sp-bubble.good { border-left: 7px solid #3f8f5a; } .sp-bubble.mixed { border-left: 7px solid #d8a72f; } .sp-bubble.weak { border-left: 7px solid #c2453c; }
.sp-bubble .sp-tail { position: absolute; width: 0; height: 0; border: 9px solid transparent; pointer-events: none; }
.sp-bubble .sp-tail::after { content: ''; position: absolute; width: 0; height: 0; border: 6px solid transparent; }
.sp-bubble.above .sp-tail { top: 100%; border-top: 11px solid #0b0c14; border-bottom: 0; margin-left: -9px; }
.sp-bubble.above .sp-tail::after { left: -6px; top: -14px; border-top: 8px solid #fbf6e9; border-bottom: 0; }
.sp-bubble.below .sp-tail { bottom: 100%; border-bottom: 11px solid #0b0c14; border-top: 0; margin-left: -9px; }
.sp-bubble.below .sp-tail::after { left: -6px; top: 4px; border-bottom: 8px solid #fbf6e9; border-top: 0; }
.sp-bubble.out { opacity: 0; transition: opacity .2s; }
@keyframes sp-pop { from { transform: scale(.86); } to { transform: none; } }
@media (max-width: 520px) { .sp-bubble { font-size: 15px; padding: 8px 11px 10px; } }
@media (prefers-reduced-motion: reduce) { .sp-bubble.pop { animation: none; } }
body.look-calm #speech { display: none; }
`;

const GAP = 10;   // between the speaker's head and the bubble's tail tip
const TAIL = 11;
const PAD = 6;    // from the bounds' edges

function sheetRect() {
  if (typeof document === 'undefined' || !document.body.classList.contains('rd-sheet-open')) return null;
  const el = document.querySelector('#round .rd-sheet .pane');
  return el ? el.getBoundingClientRect() : null;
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
  has(key) { return this.items.has(key); }
  close(key, now = false) {
    const it = this.items.get(key); if (!it) return;
    this.items.delete(key); clearTimeout(it.timer);
    const done = () => it.el.remove();
    if (now || it.o.reduced) done(); else { it.el.classList.add('out'); setTimeout(done, 200); }
    try { it.o.onClose && it.o.onClose(); } catch (e) { /* ignore */ }
  }
  clear() { for (const k of [...this.items.keys()]) this.close(k, true); }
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
    return { left: Math.max(0, r.left), top: Math.max(0, r.top) + topPad, right: Math.min(window.innerWidth, r.right), bottom: Math.min(window.innerHeight, r.bottom) };
  };
}

// One layer for the whole page: world lines and round reactions share it, so they step aside from each other.
let LAYER = null;
export function speech() { if (!LAYER || !LAYER.root.isConnected) LAYER = new SpeechLayer(document.body); return LAYER; }
