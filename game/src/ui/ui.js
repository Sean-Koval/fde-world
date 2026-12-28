// Shared interface helpers. No Phaser, no game state. See docs/UI_STYLE.md.
//   icon('map')            colour icon (things)         icon('map', { size: 48, label: 'Map' })
//   glyph('close')         one-colour shape (acts)      takes the text colour
//   winBar(title, opts)    a window's title bar with Back and Close
//   holdFocus(el)          keeps Tab inside el; returns a function that puts focus back where it was
//   twoTap(btn, ask, fn)   a button that asks once more before it does something you can't undo
//   installUI()            tips on [data-tip], arrow keys in tab lists and radio groups (main.js calls it once)
import { rectOf, uiW, uiH } from './scale.js';
import './ui.css';
import M from './icons.json';

const at = i => `--x:${i % M.cols};--y:${Math.floor(i / M.cols)}`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
if (typeof document !== 'undefined') document.documentElement.style.setProperty('--ui-cols', M.cols);

export const hasIcon = n => n in M.icons;
export function icon(name, { size, label, cls = '' } = {}) {
  const i = M.icons[name]; if (i == null) return '';
  return `<i class="ui-ic${cls ? ' ' + cls : ''}" style="${at(i)}${size ? `;--s:${size}px` : ''}"${label ? ` role="img" aria-label="${esc(label)}"` : ' aria-hidden="true"'}></i>`;
}
export function glyph(name, { size, cls = '' } = {}) {
  const i = M.glyphs[name]; if (i == null) return '';
  return `<i class="ui-gl${cls ? ' ' + cls : ''}" style="${at(i)}${size ? `;--s:${size}px` : ''}" aria-hidden="true"></i>`;
}

// The bar every window has: where you are, one step back when there is one, and a way out in the same corner every time.
export function winBar(title, { ic = '', back = '', closeId = '', closeLabel = 'Close', extra = '' } = {}) {
  return `<div class="ui-bar top">${back ? `<button type="button" class="ui-btn sm" data-ui-back data-tip="${esc(back)} (Backspace)">${glyph('back')}<span>${esc(back)}</span></button>` : ''}${ic ? icon(ic) : ''}<b class="ttl pix">${esc(title)}</b>${extra}
    <button type="button" class="ui-btn sm sq" data-ui-close${closeId ? ` id="${closeId}"` : ''} aria-label="${esc(closeLabel)}" data-tip="Close (Esc)">${glyph('close')}</button></div>`;
}

// How long a message stays up: a moment to notice it, then about 15 letters a second, 7 seconds at most.
export const readingTime = text => Math.min(7000, 1000 + 65 * String(text).length);

const FOCUS = 'button:not([disabled]), a[href], input:not([disabled]):not([type=hidden]), textarea:not([disabled]), select:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';
const shown = e => !!e.getClientRects().length && (!e.checkVisibility || e.checkVisibility()); // what sits in a closed <details> has a size too
export const focusables = el => [...el.querySelectorAll(FOCUS)].filter(shown);
// The next thing to press that way on the screen, from where the keyboard is (an arrow key without the word Arrow).
export function nearest(root, at, dir) {
  const mid = x => { const r = rectOf(x); return [r.left + r.width / 2, r.top + r.height / 2, r.width / 2, r.height / 2]; };
  const [x, y, hw, hh] = mid(at); let best = null, bd = Infinity;
  for (const b of focusables(root)) {
    if (b === at || b.contains(at) || b.type === 'range') continue;
    const [bx, by, bw, bh] = mid(b), dx = bx - x, dy = by - y, flat = /Left|Right/.test(dir);
    const f = dir === 'Left' ? -dx : dir === 'Right' ? dx : dir === 'Up' ? -dy : dy; if (f < 6 || f < (flat ? hw + bw : hh + bh) * .5) continue; // beside it, not over or under it
    // how far aside it lies once the two overlap: a wide row straight below is straight below, wherever its middle is
    const side = flat ? (Math.abs(dy) < hh + bh ? 0 : Math.abs(dy) - hh - bh + 60) + Math.abs(dy) * .3 : Math.max(0, Math.abs(dx) - hw - bw) + Math.abs(dx) * .1;
    const gap = Math.max(0, f - (flat ? hw + bw : hh + bh)), d = gap + f * .2 + side * 2.2; if (flat && Math.abs(dy) > hh + bh + 220) continue;
    if (d < bd) { bd = d; best = b; }
  }
  return best;
}
// while(): skip the hold for a panel that sits beside the page (the docked notebook).
export function holdFocus(el, { while: active = () => true } = {}) {
  const was = document.activeElement;
  const key = e => {
    if (e.key !== 'Tab' || !el.isConnected || !active()) return;
    const f = focusables(el); if (!f.length) return;
    const a = document.activeElement, first = f[0], last = f[f.length - 1];
    if (!el.contains(a)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
  };
  document.addEventListener('keydown', key, true);
  return () => { document.removeEventListener('keydown', key, true); try { if (was && was.isConnected && was !== document.body) was.focus({ preventScroll: true }); } catch (e) { /* gone */ } };
}

// Two taps for anything that erases work. It calms down again after 4 seconds, so a tap an hour later is a first tap.
export function twoTap(btn, ask, fn) {
  let armed = false, t = 0; const html = btn.innerHTML;
  const calm = () => { armed = false; btn.classList.remove('no', 'armed'); btn.innerHTML = html; };
  btn.addEventListener('click', e => {
    e.stopPropagation();
    if (armed) { clearTimeout(t); fn(e); return; }
    armed = true; btn.classList.add('no', 'armed'); btn.textContent = ask;
    clearTimeout(t); t = setTimeout(() => { if (btn.isConnected) calm(); }, 4000);
  });
}

let on = false, tabbed = false, tipEl = null, tipFor = null, tipT = 0;
function hideTip() { clearTimeout(tipT); tipFor = null; if (tipEl) tipEl.classList.remove('on'); }
function showTip(t) {
  tipFor = t;
  if (!tipEl || !tipEl.isConnected) { tipEl = document.createElement('div'); tipEl.className = 'ui-tip'; tipEl.setAttribute('role', 'tooltip'); document.body.appendChild(tipEl); }
  tipEl.textContent = t.dataset.tip;
  const r = rectOf(t), w = tipEl.offsetWidth, h = tipEl.offsetHeight, m = 10;
  const x = Math.max(m, Math.min(uiW() - w - m, r.left + r.width / 2 - w / 2)), y = r.top - h - m >= m ? r.top - h - m : Math.min(uiH() - h - m, r.bottom + m);
  tipEl.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  tipEl.classList.add('on');
}
export function installUI() {
  if (on || typeof document === 'undefined') return; on = true;
  // Tips: a mouse that rests, or the keyboard. Never on touch, where a tip would sit under the finger.
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return;
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (t === tipFor) return;
    hideTip(); if (t) { tipFor = t; tipT = setTimeout(() => { if (tipFor === t && t.isConnected) showTip(t); }, 350); }
  });
  document.addEventListener('focusin', e => { const t = e.target; if (tabbed && t.dataset && t.dataset.tip) { hideTip(); showTip(t); } });
  for (const ev of ['focusout', 'pointerdown', 'wheel']) document.addEventListener(ev, hideTip, { capture: true, passive: true });
  document.addEventListener('keydown', e => {
    tabbed = e.key === 'Tab'; // a tip for the keyboard only when someone tabs to it, not when a window opens
    if (e.key === 'Escape') hideTip();
    // Backspace takes the Back button of the window you are in, unless you are typing
    if (e.key === 'Backspace' && !e.repeat && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '') && !e.target.isContentEditable) {
      const b = [...document.querySelectorAll('[data-ui-back]')].filter(shown).pop();
      if (b) { e.preventDefault(); e.stopPropagation(); b.click(); return; }
    }
    // Arrow keys move along tabs and radio choices, as they do everywhere else.
    if (!/^Arrow|^Home$|^End$/.test(e.key) || e.altKey || e.ctrlKey || e.metaKey) return;
    const b = e.target.closest && e.target.closest('[role=tab], [role=radio]'); if (!b) return;
    const list = b.closest('[role=tablist], [role=radiogroup]'); if (!list) return;
    // Tabs in a column take Up and Down, tabs in a row Left and Right; the other two leave for the page beside them.
    if (b.getAttribute('role') === 'tab' && /^Arrow/.test(e.key)) {
      const t = [...list.querySelectorAll('[role=tab]')].filter(shown).map(rectOf), column = t.length > 1 && t.every(r => Math.abs(r.left - t[0].left) < 2);
      if (column === /Left|Right/.test(e.key)) return;
    }
    // In a page of switches (data-rows) Up and Down go to the next switch; only Left and Right change one.
    const page = /^Arrow(Up|Down)$/.test(e.key) && list.closest('[data-rows]');
    if (page) {
      const rows = [...page.querySelectorAll('[role=radiogroup]')].filter(shown), to = rows[rows.indexOf(list) + (e.key === 'ArrowDown' ? 1 : -1)];
      e.preventDefault(); e.stopPropagation();
      to?.querySelector('[tabindex="0"]')?.focus();
      return;
    }
    const all = [...list.querySelectorAll(`[role=${b.getAttribute('role')}]`)].filter(shown), i = all.indexOf(b); if (i < 0) return;
    const n = e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : (i + (/Right|Down/.test(e.key) ? 1 : -1) + all.length) % all.length;
    e.preventDefault(); e.stopPropagation();
    const pick = all[n], id = ['data-crtab', 'data-tab', 'data-set', 'data-hud'].map(k => pick.hasAttribute(k) ? `[${k}="${pick.getAttribute(k)}"]${pick.dataset.v != null ? `[data-v="${pick.dataset.v}"]` : ''}` : '').join('');
    pick.focus(); pick.click();
    // Picking redraws most sheets: find the same choice again and keep the keyboard on it.
    if (!pick.isConnected && id) { const again = document.querySelector(id); if (again) again.focus(); }
  }, true);
  // A new step of a round starts with the keyboard nowhere. The first Tab goes to the first thing on the page, not through
  // the bar above it (Shift+Tab goes there). After a click in the page Tab goes on from where you clicked, as always.
  let clicked = null;
  document.addEventListener('pointerdown', e => { clicked = e.target; }, { capture: true, passive: true });
  window.addEventListener('keydown', e => {
    if (e.key !== 'Tab' || e.shiftKey || e.defaultPrevented || document.activeElement !== document.body || document.querySelector('.rd-sheet, .rd-over, .ui-back:not(.hidden)')) return;
    const main = document.querySelector('#round .rd-main'); if (!main || (clicked?.isConnected && main.contains(clicked))) return;
    const to = focusables(main)[0]; if (to) { e.preventDefault(); to.focus(); }
  });
  // Everywhere else in a window the arrows go to the nearest button that way. What a window does with them itself comes
  // first, and with nothing in sight that way the page scrolls as it always did.
  window.addEventListener('keydown', e => {
    if (e.defaultPrevented || !/^Arrow/.test(e.key) || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const at = document.activeElement, box = at?.closest?.('.rd-sheet .pane, .rd-over, .ui-back'); if (!box || !at.matches('button, a[href], summary, [role=button]')) return;
    const to = nearest(box, at, e.key.slice(5)); if (!to) return;
    const r = rectOf(to), b = rectOf(box.closest('.pane') || box); if (r.top > b.bottom + 40 || r.bottom < b.top - 40) return;
    e.preventDefault(); to.focus({ preventScroll: true }); to.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
}
