// The drawing board: parts in order on a path, with a rail beside it. Blueprint Works drafts, reviews and tests designs on
// it, and any other screen can lay out its own parts on it (docs/BOARD.md says how). A part is { id, short, name, lane:
// 'path' or 'side', color: a wk-c-* letter }; a design is { path: [part id or null, ...], side: [...] }. No game rules here.
import './board.css';
import { esc } from '../core/text.js';
import { $, $$ } from './dom.js';
import { stepFlow, readFlow, settleFlow } from '../core/flow.js';

export function boardHTML(d, { byId, mode = 'edit', sel = null, pick = null, judged = null, active = true, pin = null, words = {} } = {}) {
  const W = { path: 'Request path', pathNote: 'users on the left, done on the right', side: 'Watch rail', sideNote: 'watches the whole line', from: 'USERS', to: 'DONE', ...words };
  const slot = (lane, i, id) => {
    const p = id && byId(id), key = `${lane}${i}`;
    let cls = 'wk-slot' + (p ? ` full wk-c-${p.color}` : '') + (pick === i && lane === 'p' ? ' sel' : '') + (p && pin === id ? ' pinned' : '');
    if (judged) { if (lane === 'p' && i === judged.answer) cls += ' right'; else if (lane === 'p' && i === pick) cls += ' wrong'; }
    const can = mode === 'edit' || (mode === 'pick' && lane === 'p' && p && active);
    const label = p ? `${p.name}${mode === 'edit' ? ', click to move it' : ''}` : `${lane === 'p' ? 'Path' : 'Rail'} slot ${i + 1}, empty`;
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


// Live traffic (core/flow.js) drawn over the board in pane: small squares ride along the bottom of the parts, wait in
// line at a queue, or fall off at the model. st is the flow's own state, kept by the caller so a redraw carries on.
// k() returns the current settings; out is where the readout goes. still: work it out at once and draw nothing.
const HUE = { go: '#d8f3ff', bot: '#f2aebe', wait: '#f5c85a', done: '#a6cf62', reuse: '#a6cf62', swap: '#e06e5a', drop: '#e06e5a', block: '#f2aebe' };
export function runFlow(pane, st, k, { out, still = false } = {}) {
  const board = $('[data-board]', pane); if (!board) return;
  const read = r => { if (out && out.isConnected && out.textContent !== r.text) { out.textContent = r.text; out.classList.toggle('warn', r.warn); } };
  if (still) { read(settleFlow(k())); return; }
  const cv = document.createElement('canvas'); cv.className = 'wk-traffic'; cv.setAttribute('aria-hidden', 'true'); board.appendChild(cv);
  const g = cv.getContext('2d'); let pts = [], W = 0, H = 0, last = 0, said = 0;
  const measure = () => {
    const B = board.getBoundingClientRect(), at = el => { const q = el.getBoundingClientRect(); return { x: q.left + q.width / 2 - B.left, y: q.bottom - B.top - 5, w: q.width, top: q.top - B.top }; };
    const slots = $$('[data-slot^="p"]', board).map(at), a = at($('[data-end="in"]', board)), z = at($('[data-end="out"]', board));
    W = B.width; H = B.height; const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    pts = [{ ...a, y: slots[0].y }, ...slots, { ...z, y: slots[slots.length - 1].y }];
  };
  const spot = x => { // x runs from -1 (USERS) through the slots to n (DONE)
    const i = Math.max(0, Math.min(pts.length - 2, Math.floor(x + 1))), f = Math.max(0, Math.min(1, x + 1 - i)), a = pts[i], b = pts[i + 1];
    if (Math.abs(a.y - b.y) < 4) return { x: a.x + (b.x - a.x) * f, y: a.y, a: 1 };
    return f < 0.5 ? { x: a.x + a.w * f, y: a.y, a: 1 - f * 2 } : { x: b.x - b.w * (1 - f), y: b.y, a: f * 2 - 1 }; // off one row, onto the next
  };
  const dot = (x, y, c, a) => { g.globalAlpha = a; g.fillStyle = '#0b0c14'; g.fillRect(Math.round(x) - 3, Math.round(y) - 3, 7, 7); g.fillStyle = c; g.fillRect(Math.round(x) - 2, Math.round(y) - 2, 5, 5); };
  const frame = now => {
    if (!cv.isConnected) return;
    requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    if (Math.abs(board.clientWidth + 4 - W) > 6 || !pts.length) measure();
    const K = k(); let dt = last ? Math.min(0.25, (now - last) / 1000) : 0; last = now;
    while (dt > 0.0001) { const h = Math.min(1 / 30, dt); stepFlow(st, h, K); dt -= h; }
    g.clearRect(0, 0, W, H);
    const line = {};
    for (const d of st.dots) {
      if (d.st === 'wait') { (line[d.at] = line[d.at] || []).push(d); continue; }
      const p = spot(d.x), gone = d.age ? Math.max(0, 1 - d.age / 0.9) : 1, c = d.st === 'go' && d.bot ? HUE.bot : HUE[d.st];
      if (d.st === 'drop' || d.st === 'swap') dot(p.x + Math.sin(d.x * 9 + d.age * 6) * 6, p.y + d.age * d.age * 46, c, gone);
      else if (d.st === 'block') dot(p.x - d.age * 26, p.y - d.age * 14, c, gone);
      else if (d.st === 'reuse') dot(p.x, p.y - d.age * 30, c, gone);
      else dot(p.x, p.y, c, p.a * gone);
    }
    for (const at in line) { // the line in front of the model, stacked in the part that holds it
      const p = pts[+at + 1], per = Math.max(3, Math.floor((p.w - 8) / 8)), q = line[at];
      q.slice(0, per * 2).forEach((d, i) => dot(p.x + p.w / 2 - 8 - (i % per) * 8, p.top + 6 + Math.floor(i / per) * 8, d.bot ? HUE.bot : HUE.wait, 1));
    }
    g.globalAlpha = 1;
    if (now - said > 500) { said = now; read(readFlow(st, K)); }
  };
  requestAnimationFrame(frame);
}
