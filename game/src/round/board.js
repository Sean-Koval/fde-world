// The drawing board: parts in order on a path, with a rail beside it. Blueprint Works drafts, reviews and tests designs on
// it, and any other screen can lay out its own parts on it (docs/BOARD.md says how). A part is { id, short, name, lane:
// 'path' or 'side', color: a wk-c-* letter }; a design is { path: [part id or null, ...], side: [...] }. No game rules here.
import './board.css';
import { esc } from '../core/text.js';
import { $, $$ } from './dom.js';

export function boardHTML(d, { byId, mode = 'edit', sel = null, pick = null, judged = null, active = true, pin = null, words = {} } = {}) {
  const W = { path: 'Request path', pathNote: 'users on the left, done on the right', side: 'Watch rail', sideNote: 'watches the whole line', from: 'USERS', to: 'DONE', ...words };
  const slot = (lane, i, id) => {
    const p = id && byId(id), key = `${lane}${i}`;
    let cls = 'wk-slot' + (p ? ` full wk-c-${p.color}` : '') + (pick === i && lane === 'p' ? ' sel' : '') + (p && pin === id ? ' pinned' : '');
    if (judged) { if (lane === 'p' && i === judged.answer) cls += ' right'; else if (lane === 'p' && i === pick) cls += ' wrong'; }
    const can = mode === 'edit' || (mode === 'pick' && lane === 'p' && p && active);
    const label = p ? `${p.name}${mode === 'edit' ? ', tap to move it' : ''}` : `${lane === 'p' ? 'Path' : 'Rail'} slot ${i + 1}, empty`;
    return `<button class="${cls}" data-slot="${key}" data-part-id="${id || ''}" aria-label="${esc(label)}"${can ? '' : ' disabled'}>${p ? `<b>${esc(p.short)}</b><span class="wk-sn">${esc(p.name)}</span>${pin === id ? '<i class="wk-pin"></i>' : ''}` : `<span class="wk-empty">${sel && byId(sel)?.lane === (lane === 'p' ? 'path' : 'side') ? '+' : i + 1}</span>`}</button>`;
  };
  return `<div class="wk-board${mode === 'edit' ? ' edit' : ''}" data-board>
      <div class="wk-cap"><span>${esc(W.path)}</span><span class="mute">${esc(W.pathNote)}</span></div>
      <div class="wk-lane"><span class="wk-end wk-in" data-end="in">${esc(W.from)}</span><div class="wk-slots" style="--n:${d.path.length}">${d.path.map((id, i) => slot('p', i, id)).join('')}</div><span class="wk-end wk-out" data-end="out">${esc(W.to)}</span></div>
      <div class="wk-cap"><span>${esc(W.side)}</span><span class="mute">${esc(W.sideNote)}</span></div>
      <div class="wk-slots wk-side" style="--n:${d.side.length}">${d.side.map((id, i) => slot('s', i, id)).join('')}</div>
    </div>`;
}

// Put a part in a slot. On the path, a part dropped on a full slot slides the rest along to make room.
export function placePart(d, p, key) {
  if (!p) return { ok: false, msg: '' };
  const id = p.id;
  const lane = key[0] === 'p' ? 'path' : 'side', i = +key.slice(1);
  if (p.lane !== lane) return { ok: false, msg: p.lane === 'side' ? `${p.name} watches the whole line: it goes on the watch rail.` : `${p.name} sits on the request path, not the rail.` };
  const arr = lane === 'path' ? d.path : d.side;
  for (const a of [d.path, d.side]) { const k = a.indexOf(id); if (k >= 0) a[k] = null; }
  if (arr[i] && lane === 'path') {
    const after = arr.indexOf(null, i), beforeIdx = arr.lastIndexOf(null, i);
    if (after >= 0) { arr.splice(after, 1); arr.splice(i, 0, id); }
    else if (beforeIdx >= 0) { arr.splice(beforeIdx, 1); arr.splice(i, 0, id); }
    else arr[i] = id;
  } else arr[i] = id;
  return { ok: true, msg: '' };
}

// Drag a part from the palette or the board onto a slot (mouse, pen or touch). A short press is still a tap.
export function bindDrag(pane, { byId, from, drop }) {
  let drag = null;
  const off = () => { document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', cancel); };
  // The browser took the gesture (a scroll on a touch screen): drop nothing, move nothing.
  const cancel = () => { off(); if (drag && drag.ghost) drag.ghost.remove(); drag = null; $$('.wk-slot.over', pane).forEach(s => s.classList.remove('over')); };
  const up = (e) => {
    off();
    if (!drag) return;
    const d = drag; drag = null;
    if (!d.ghost) return;
    d.ghost.remove(); d.src.dataset.dragged = '1'; setTimeout(() => { delete d.src.dataset.dragged; }, 0);
    $$('.wk-slot.over', pane).forEach(s => s.classList.remove('over'));
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-slot]');
    drop(d.id, el && pane.contains(el) ? el : null, d.src);
  };
  const move = (e) => {
    if (!drag) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
      const p = byId(drag.id);
      drag.ghost = document.createElement('div'); drag.ghost.className = `wk-ghost wk-c-${p.color}`; drag.ghost.innerHTML = `<b>${esc(p.short)}</b>`;
      document.body.appendChild(drag.ghost);
    }
    e.preventDefault();
    drag.ghost.style.left = `${e.clientX}px`; drag.ghost.style.top = `${e.clientY}px`;
    const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-slot]');
    $$('.wk-slot.over', pane).forEach(s => { if (s !== over) s.classList.remove('over'); });
    if (over && pane.contains(over)) over.classList.add('over');
  };
  $$('[data-part], [data-slot]', pane).forEach(el => el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const id = from(el); if (!id) return;
    drag = { id, src: el, x: e.clientX, y: e.clientY, ghost: null };
    document.addEventListener('pointermove', move, { passive: false }); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', cancel);
  }));
}


export function flyPackets(pane, e) {
  const wrap = $('.wk-runwrap', pane), fly = $('.wk-fly', pane), start = $('[data-end="in"]', pane);
  if (!wrap || !fly || !start || typeof Element.prototype.animate !== 'function') return;
  const at = e.held ? null : e.breaks[0].at;
  const target = at && at !== 'end' ? $(`[data-part-id="${at}"]`, pane) : $('[data-end="out"]', pane);
  if (!target) return;
  const W = wrap.getBoundingClientRect(), a = start.getBoundingClientRect(), t = target.getBoundingClientRect();
  const x0 = a.left + a.width / 2 - W.left, y0 = a.top + a.height / 2 - W.top, x1 = t.left + t.width / 2 - W.left, y1 = t.top + t.height / 2 - W.top;
  for (let k = 0; k < 4; k++) {
    const dot = document.createElement('i'); dot.className = 'wk-pk'; fly.appendChild(dot);
    const an = dot.animate([{ transform: `translate(${x0}px, ${y0 + (k - 1.5) * 3}px)`, opacity: 0 }, { opacity: 1, offset: 0.1 }, { transform: `translate(${x1}px, ${y1 + (k - 1.5) * 3}px)`, opacity: 1 }],
      { duration: 800, delay: k * 90, easing: 'ease-in-out', fill: 'forwards' });
    an.onfinish = () => { dot.classList.add(e.held ? 'ok' : 'no'); };
  }
}

