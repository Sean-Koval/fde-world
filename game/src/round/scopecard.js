// Looking through the telescope at the end of the long pier: a round view of the horizon that you turn with the arrow
// keys, the two buttons or by dragging. When something comes to the middle, the card says what it is. The day's sights are
// core/scopesights.js, the picture art/scopeview.js; the window is the harbor card's (round/harbourcard.js).
import './scopecard.css';
import { openCard, closeCard } from './harbourcard.js';
import { winBar } from '../ui/ui.js';
import { sfx } from '../audio/audio.js';
import { world } from '../world/state.js';
import { SIZE, paintScope } from '../art/scopeview.js';
import { SPAN, sightsFor } from '../core/scopesights.js';

let pan = SPAN / 2; // where you left it pointing
export function scopeCard(now) {
  const sights = sightsFor(now), seen = new Set();
  openCard('The telescope', `${winBar('The telescope')}
    <div class="ui-body hb-body"><div class="sc-lens"><canvas width="${SIZE}" height="${SIZE}" role="img" aria-label="The horizon through the telescope"></canvas></div><p class="sc-say" aria-live="polite"></p></div>
    <div class="ui-foot"><span class="sc-seen"></span><button type="button" class="ui-btn flat" data-sc="-1">Turn left</button><button type="button" class="ui-btn flat" data-sc="1">Turn right</button></div>`, (el) => {
    const win = el.querySelector('.hb-win'), cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), say = el.querySelector('.sc-say'), count = el.querySelector('.sc-seen'), lens = el.querySelector('.sc-lens');
    let dir = 0, v = 0, last = performance.now(), on = null, drawnAt = -1, drag = null, t0 = last;
    const tell = (s) => {
      if (on === s) return; on = s;
      if (s && !seen.has(s.id)) { seen.add(s.id); if (seen.size > 1) sfx('blip', { vol: 0.5 }); }
      say.innerHTML = s ? `<b>${s.name}</b>${s.text}` : 'Nothing but water here. Keep turning.'; count.textContent = `${seen.size} of ${sights.length} spotted today`;
    };
    const frame = (n) => {
      if (!cv.isConnected) return; requestAnimationFrame(frame);
      const dt = Math.min(0.1, (n - last) / 1000); last = n; v += ((dir * 105) - v) * Math.min(1, dt * (dir ? 6 : 9)); if (!drag) pan += v * dt; pan = Math.max(0, Math.min(SPAN, pan));
      if (n - drawnAt < 40) return; drawnAt = n;                          // 24 pictures a second is plenty
      paintScope(ctx, { pan, t: world.reducedMotion ? 2 : (n - t0) / 1000 + 2, now, sights });
      tell(sights.find((s) => Math.abs(s.x - pan) < 34) || null);
    };
    const KEY = { ArrowLeft: -1, a: -1, A: -1, ArrowRight: 1, d: 1, D: 1 };
    win.addEventListener('keydown', (e) => { if (KEY[e.key]) { e.preventDefault(); dir = KEY[e.key]; } });
    win.addEventListener('keyup', (e) => { if (KEY[e.key] === dir) dir = 0; });
    win.addEventListener('focusout', (e) => { if (!win.contains(e.relatedTarget)) dir = 0; });
    for (const b of el.querySelectorAll('[data-sc]')) {
      const go = +b.dataset.sc; b.onpointerdown = (e) => { dir = go; b.setPointerCapture(e.pointerId); }; b.onpointerup = b.onpointercancel = () => { dir = 0; };
      b.onclick = (e) => { if (e.detail === 0) v = go * 420; };           // Enter or Space on the button: one good turn
    }
    lens.onpointerdown = (e) => { drag = { x: e.clientX, pan }; lens.setPointerCapture(e.pointerId); };
    lens.onpointermove = (e) => { if (drag) pan = Math.max(0, Math.min(SPAN, drag.pan - (e.clientX - drag.x) * SIZE / lens.getBoundingClientRect().width)); };
    lens.onpointerup = lens.onpointercancel = () => { drag = null; };
    frame(last);
  }, '[data-sc="1"]');
}
export { closeCard };
