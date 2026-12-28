// DOM helpers for the round UI: elements, UI art (9-slice frames from ART's ui.png, CSS fallback), portraits,
// typewriter, toasts. No Phaser.
import { bus } from '../bus.js';
import { esc } from '../core/text.js';
import { SET, calmMotion } from '../core/settings.js';
import { icon as uiIcon, glyph, hasIcon, readingTime } from '../ui/ui.js';
export { glyph };
// A card that floats over the street and asks one thing: carry on with a round, meet Sam, try a drill. [data-a=go] / [data-a=x].
export function offerCard({ ic, img, title, text = '', yes, no = 'Later', cls = '', label = '' }) {
  return `<div class="rd-pill ui-win${cls ? ' ' + cls : ''}" role="${label ? 'dialog' : 'status'}"${label ? ` aria-label="${label}"` : ''}>${img ? `<img alt="" src="${img}">` : uiIcon(ic, { size: 48 })}
    <div class="tx"><b>${title}</b>${text ? `<p>${text}</p>` : ''}</div>
    <span class="row"><button type="button" class="btn sm" data-a="go">${yes}</button><button type="button" class="btn ghost sm" data-a="x">${no}</button></span></div>`;
}

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
// Something for this screen a moment from now. If the screen has closed by then, or another round has opened its own, nothing happens.
export function later(C, ms, fn) { const at = C.main; setTimeout(() => { if (at && C.main === at && at.isConnected) fn(at); }, ms); }
export const sfx = (name, opts) => bus.emit('sfx', Object.assign({ name }, opts || {})); // opts.pitch: 1 is normal
export const fx = type => { if (!SET.reducedMotion) bus.emit('fx', { type }); };
export { esc };

// ---------- UI art: optional, loaded if ART delivered ui.png + ui.json ----------
const UI_PNG = import.meta.glob('../assets/ui.png', { eager: true, query: '?url', import: 'default' });
const UI_JSON = import.meta.glob('../assets/ui.json', { eager: true, import: 'default' });
export const UI = { ready: false, frames: {}, urls: {} };
export async function loadUIArt(root) {
  const png = Object.values(UI_PNG)[0], json = Object.values(UI_JSON)[0];
  if (!png || !json || !json.frames) return false;
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = png; });
    for (const [name, f] of Object.entries(json.frames)) {
      const c = document.createElement('canvas'); c.width = f.w; c.height = f.h;
      const x = c.getContext('2d'); if (!x) continue;
      x.imageSmoothingEnabled = false; x.drawImage(img, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
      UI.urls[name] = c.toDataURL(); UI.frames[name] = f;
    }
    // 9-slice frames as CSS custom properties: border-image at 2x.
    const st = root.style;
    for (const name of ['panel', 'dialog', 'button', 'button_pressed', 'card']) {
      const f = UI.frames[name]; if (!f || !f.nine) continue;
      const n = f.nine;
      st.setProperty(`--ui-${name}`, `url(${UI.urls[name]}) ${n.t} ${n.r} ${n.b} ${n.l} fill / ${n.t * 2}px ${n.r * 2}px ${n.b * 2}px ${n.l * 2}px stretch`);
    }
    root.classList.add('has-ui-art');
    UI.ready = true;
  } catch (e) { console.warn('[round] ui.png could not be read; using CSS frames', e); }
  return UI.ready;
}
// Tags on a log line that turned up something new (see discoveries() in core/round-state.js).
const DISC = { finding: ['new', 'New finding'], 'follow-up': ['new', 'Follow-up'], news: ['news', 'News'] };
export const discTags = (tags) => (tags || []).map(t => { const [cls, lab] = DISC[t.kind] || DISC.finding; return `<span class="kind ${cls} disc">${lab}${t.topic ? ': ' + esc(t.topic) : ''}</span>`; }).join(' ');
// Menu icons come from the shared set (ui/icons.png); the older names still work. Anything else is a frame of ui.png.
const OLD = { icon_notes: 'notes', icon_menu: 'gear', icon_brief: 'brief', icon_clock: 'clock', icon_star: 'star', icon_lock: 'lock', icon_check: 'good', icon_sound: 'sound', icon_mute: 'mute' };
export const icon = (name, opt = '') => { const n = OLD[name] || name, o = typeof opt === 'string' ? { label: opt } : opt || {};
  return hasIcon(n) ? uiIcon(n, { cls: 'ic', ...o }) : UI.urls[name] ? `<img class="ic" src="${UI.urls[name]}" alt="${esc(o.label || '')}" aria-hidden="${o.label ? 'false' : 'true'}">` : ''; };

// ---------- portraits: ART's people.js if present, else initials ----------
import { playerSpec } from '../core/profile.js';
import { worn } from '../core/cosmetics.js';
import { pinnedLook } from '../core/medals.js';
import { wornSpec } from '../art/cosmetics.js';
const PEOPLE = import.meta.glob('../art/people.js');
export const People = { mod: null };
export async function loadPeople() {
  const l = PEOPLE['../art/people.js'];
  if (!l) return null;
  try { const m = await l(); if (typeof m.portraitURL === 'function' && typeof m.lookFor === 'function') People.mod = m; } catch (e) { console.warn('[round] people.js failed; initials portraits', e); }
  return People.mod;
}
// You, with what you are wearing: the same figure that walks the city.
export function meSpec(m = People.mod) { try { return wornSpec(playerSpec(m.PLAYER_SPEC), { ...worn(), medals: pinnedLook() }); } catch (e) { return playerSpec(m.PLAYER_SPEC); } }
export function specFor(sc, id, role, exec) {
  const m = People.mod; if (!m) return null;
  // Sam is one person: the same face at every company, on the portrait and in the room (Office.js uses this look too)
  if (id === 'sam_fde') { try { return m.lookFor('sam', 'senior FDE'); } catch (e) { return null; } }
  try { if (id === 'me') return meSpec(m); return m.lookFor(id, role || '', { company: sc ? sc.id : '', exec: !!exec }); } catch (e) { return null; }
}
const PAL = ['#c0504d', '#4f81bd', '#9bbb59', '#8064a2', '#4bacc6', '#f79646', '#2c8c7c', '#b5651d'];
const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const cacheI = {};
export function initialsURL(name, key) {
  const k = name + '|' + key; if (cacheI[k]) return cacheI[k];
  const ini = String(name || '?').split(/\s+/).map(w => w[0] || '').join('').slice(0, 2).toUpperCase();
  const col = PAL[hash(key || name) % PAL.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" shape-rendering="crispEdges"><rect width="48" height="48" fill="${col}"/><rect x="0" y="40" width="48" height="8" fill="#0002"/><text x="24" y="31" font-family="monospace" font-size="18" font-weight="700" text-anchor="middle" fill="#fff">${esc(ini)}</text></svg>`;
  return (cacheI[k] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
}
export function portraitURL(spec, mood, name, key) {
  const m = People.mod;
  if (m && spec) { try { return m.portraitURL(spec, mood || 'neutral'); } catch (e) { /* fall through */ } }
  return initialsURL(name, key);
}

// ---------- toast ----------
// One toast at a time: a toast that arrives while another shows waits its turn (each stays up at least 2.2 s, or
// 3.2 s when nothing waits). whenToastsDone(fn) runs fn once the queue is empty, for a card that must not overlap one.
let toastEl = null, toastT = 0, toastQ = [], toastBusy = false, toastIdle = [];
export function toast(root, msg, kind = '') {
  if (toastQ.some(t => t.msg === msg)) return;
  toastQ.push({ root, msg, kind }); if (toastQ.length > 4) toastQ.splice(0, toastQ.length - 4);
  if (!toastBusy) nextToast();
}
function nextToast() {
  clearTimeout(toastT);
  const t = toastQ.shift();
  if (!t) { toastBusy = false; if (toastEl) toastEl.classList.remove('on'); const f = toastIdle; toastIdle = []; f.forEach(fn => { try { fn(); } catch (e) { /* ignore */ } }); return; }
  toastBusy = true;
  if (!toastEl || !toastEl.isConnected || (t.root && !t.root.contains(toastEl))) { if (toastEl) toastEl.remove(); toastEl = document.createElement('div'); toastEl.className = 'rd-toast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite'); (t.root || document.body).appendChild(toastEl); }
  toastEl.textContent = t.msg; toastEl.className = 'rd-toast on ' + t.kind;
  const show = () => { toastT = setTimeout(() => { if (toastQ.length) nextToast(); else { toastEl && toastEl.classList.remove('on'); toastT = setTimeout(nextToast, 260); } }, toastQ.length ? 2200 : Math.min(5000, Math.max(3200, readingTime(t.msg)))); };
  show();
}
// A new step starts with a clean slate: notes about the last one don't pop up over it.
export function dropToasts() { toastQ.length = 0; if (toastEl) toastEl.classList.remove('on'); clearTimeout(toastT); toastT = setTimeout(nextToast, 0); }
export function whenToastsDone(fn) { if (!toastBusy && !toastQ.length) fn(); else toastIdle.push(fn); }

// ---------- typewriter with per-character blips, tap to finish ----------
// A pause for a small moment (a stamp landing, a reply being read). Any click or key ends it at once: nobody waits for it.
export const beat = (ms) => new Promise(res => {
  if (!(ms > 0) || calmMotion()) { res(); return; }
  let t = 0; const done = () => { clearTimeout(t); for (const k of ['pointerdown', 'keydown']) removeEventListener(k, done, true); res(); };
  t = setTimeout(done, ms); for (const k of ['pointerdown', 'keydown']) addEventListener(k, done, true);
});
// Words arrive in a quick sweep, a quarter of a second at most however long they are, so nobody reads at the game's pace.
export const SWEEP = 240;
export function typeOut(el, text, opts = {}) {
  return new Promise(res => {
    if (calmMotion() || opts.instant || SET.look === 'calm') { el.textContent = text; res(); return; }
    let n = 0, lastBlip = 0, done = false; const t0 = performance.now(), cps = Math.max(opts.cps || 160, text.length / SWEEP * 1000);
    el.textContent = ''; el.classList.add('typing'); bus.emit('face:talk', { el, ms: Math.min(2600, text.length * 22) }); // the face goes on talking while you read
    const finish = () => { if (done) return; done = true; clearInterval(iv); if (!el.isConnected) bus.emit('face:talk', { el, ms: 0 }); el.textContent = text; el.classList.remove('typing'); (opts.tapTarget || el).removeEventListener('click', finish); res(); };
    const iv = setInterval(() => {
      if (!el.isConnected) { finish(); return; }
      const k = Math.floor((performance.now() - t0) / 1000 * cps);
      if (k >= text.length) { finish(); return; }
      if (k > n) { n = k; el.textContent = text.slice(0, n); const now = performance.now(); if (now - lastBlip > 110 && /\w/.test(text[n - 1] || '')) { lastBlip = now; sfx('type'); } }
    }, 16);
    (opts.tapTarget || el).addEventListener('click', finish);
    el._finish = finish;
  });
}
export const fmtClock = s => { s = Math.max(0, Math.round(s)); return String(s / 60 | 0).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
