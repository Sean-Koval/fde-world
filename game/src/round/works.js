// Blueprint Works' sheet (opened inside the Drafting Hall or from the Test Rig, bus 'hud:works'): pick a brief, lay out
// a system on the drafting board, run traffic through it and see where it breaks; or play Find the Break.
// Logic lives in core/works.js.
import './career.css';
import './tower.css';
import './yard.css';
import './works.css';
import { bus } from '../bus.js';
import { esc } from '../core/text.js';
import { syncSoon } from '../core/team.js';
import { PARTS, BRIEFS, LEVELS, PATH_N, SIDE_N, BREAK_N, BREAK_CLEAR, WORKS, loadWorks, partById, briefById, briefNow, reqChips, emptyDesign,
  cleanDesign, refDesign, latencyOf, costOf, simulate, finishDraft, starsOf, levelOpen, briefOpen, worksLine, breakCase, judgeBreak,
  finishBreaks, newSeed, napkinCase, isDefended } from '../core/works.js';
import { hasReview } from '../core/worksreview.js';
import { openReview, leaveReview, reviewHTML, bindReview, reviewStars, reviewTalk, numbersHTML } from './worksreview.js';
import { $, $$, sfx, fx } from './dom.js';
import { SET } from '../core/settings.js';

const TITLE = 'Blueprint Works';
// Test hook: the page tests read designs and answers from here (they are in the page code anyway).
if (typeof window !== 'undefined') window.__works = { simulate, refDesign, briefById, breakCase, cleanDesign };

const finePointer = () => { try { return matchMedia('(pointer: fine)').matches; } catch (e) { return true; } };
const calm = () => !!(SET.reducedMotion || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches));
const starRow = (n, max = 3) => `<span class="yd-stars" aria-label="${n} of ${max} stars">${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(Math.max(0, max - n))}</span>`;
const secs = ms => ms > 0 && ms < 50 ? 'under 0.1 s' : ms >= 60000 ? (ms >= 3600000 ? 'an hour' : 'minutes') : `${(ms / 1000).toFixed(1)} s`;
const chip = (id, extra = '') => { const p = partById(id); return `<span class="wk-part wk-c-${p.color}${extra}"><b>${esc(p.short)}</b><span class="wk-pn">${esc(p.name)}</span></span>`; };

export function openWorks(C, p = {}) {
  loadWorks();
  if (p && p.game === 'napkin') { openNapkin(C); return; }
  if (p && p.game === 'breaks' && !(C.works && C.works.game === 'breaks' && !C.works.out)) C.works = newBreaks();
  const st = C.works;
  stopTimers(st);
  const wide = bind => pane => { pane.classList.add('yd-pane', 'wk-pane'); bind(pane); };
  if (st && st.game === 'draft') {
    const [html, bind] = st.out ? [resultHTML(st), bindResult] : st.rv ? [reviewHTML(st, REVIEW_UI), (c, pane) => bindReview(c, pane, REVIEW_UI)] : [draftHTML(st), bindDraft];
    C.openSheet('works', TITLE, html, wide(pane => bind(C, pane))); return;
  }
  if (st && st.game === 'breaks') { C.openSheet('works', TITLE, breaksHTML(st), wide(pane => bindBreaks(C, pane))); return; }
  C.openSheet('works', TITLE, menuHTML(), wide(pane => bindMenu(C, pane)));
}
function stopTimers(st) { if (st && st.timers) { st.timers.forEach(t => clearTimeout(t)); st.timers = []; } }
const later = (st, ms, f) => { st.timers = st.timers || []; st.timers.push(setTimeout(f, ms)); };
// Every change redraws the sheet; put keyboard focus back on what was just used. A new brief starts at its top (fresh).
function redraw(C, sel, fresh) {
  const old = $('#round .rd-sheet .pane'), top = old && !fresh ? old.scrollTop : 0;
  openWorks(C);
  const p = $('#round .rd-sheet .pane'); if (p) p.scrollTop = top;
  const el = p && sel ? $(sel, p) : null;
  if (el) try { el.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
}

const REVIEW_UI = { boardHTML: (...a) => boardHTML(...a), redraw: (...a) => redraw(...a), open: c => openWorks(c) };

/* ---------- menu ---------- */
function menuHTML() {
  const levels = LEVELS.map(L => {
    const open = levelOpen(L.n), bs = BRIEFS.filter(b => b.level === L.n);
    const rows = bs.map(b => `<button class="wk-brief" data-brief="${b.id}"${open ? '' : ' disabled'}><span class="wk-bt"><b>${esc(b.company)}</b><span class="sm">${esc(b.title)}</span></span>${hasReview(b.id) ? (isDefended(b.id) ? '<span class="wk-flag def">defended</span>' : '<span class="wk-flag rev">review</span>') : ''}${b.curve ? '<span class="wk-flag">curveball</span>' : ''}${starRow(starsOf(b.id))}</button>`).join('');
    return `<div class="cr-card wk-level${open ? '' : ' locked'}"><div class="cr-tag">Level ${L.n} · ${esc(L.name)}${open ? '' : ' · locked'}</div>
      <p class="sm mute" style="margin:2px 0 6px">${esc(L.blurb)}${open ? '' : ` Earn two stars on two level ${L.n - 1} briefs to open it.`}</p><div class="wk-briefs">${rows}</div></div>`;
  }).join('');
  const b = WORKS.breaks;
  return `<p class="sm">A customer tells you what they need. You draw the system on the drafting board, then run a day of traffic through it: a spike, an injected instruction, a slow model, a write that needs a person's OK, a cost audit. Each break shows where it failed and why. Every company is fictional. ${esc(worksLine())}</p>
    <div class="cr-card"><div class="cr-tag">Draft and Test · about 4 min a brief</div><p class="sm" style="margin:4px 0">Lay parts out on the request path, in order, and on the watch rail. No breaks: three stars. One weakness: two. More: one.</p></div>
    <div class="cr-card"><div class="cr-tag">Design review · about 8 min a brief</div><p class="sm" style="margin:4px 0">Briefs marked <span class="wk-flag rev">review</span> go to the customer before any traffic runs. Three people ask about your drawing, and you answer in your own words. One star if it holds, one if nothing on it is spare, one if you can defend it.</p></div>
    ${levels}
    <div class="cr-card"><div class="cr-tag">Find the Break · about 3 min</div><p class="sm" style="margin:4px 0">Four finished designs, each with one flaw, and an incident. Pick the part that fails first. It is often not the part that is missing. ${BREAK_CLEAR} of ${BREAK_N} clears it.</p>
      <div class="row"><button class="btn sm" data-game="breaks">Start</button><span class="mute sm">${b.tries ? `Best ${b.best} of ${BREAK_N}${b.clears ? ` · cleared ${b.clears} time${b.clears === 1 ? '' : 's'}` : ''}` : 'Not tried yet'}</span></div></div>
    <p class="mute sm">The design reviews count toward System design on your skill map. The rest is practice.</p>`;
}
function bindMenu(C, pane) {
  $$('[data-brief]', pane).forEach(b => b.onclick = () => { if (!briefOpen(b.dataset.brief)) return; sfx('paper'); C.works = newDraft(b.dataset.brief); redraw(C, '[data-part]', true); });
  const g = $('[data-game="breaks"]', pane); if (g) g.onclick = () => { sfx('door'); C.works = newBreaks(); redraw(C, '[data-pick]'); };
}

/* ---------- Draft and Test ---------- */
const newDraft = id => ({ game: 'draft', id, design: emptyDesign(), sel: null, curved: false, curveNow: false, msg: '', out: null, tries: 0 });
const placedCount = d => d.path.filter(Boolean).length + d.side.filter(Boolean).length;
const isPlaced = (d, id) => d.path.includes(id) || d.side.includes(id);

function boardHTML(d, { mode = 'edit', sel = null, pick = null, judged = null, active = true, pin = null } = {}) {
  const slot = (lane, i, id) => {
    const p = id && partById(id), key = `${lane}${i}`;
    let cls = 'wk-slot' + (p ? ` full wk-c-${p.color}` : '') + (pick === i && lane === 'p' ? ' sel' : '') + (p && pin === id ? ' pinned' : '');
    if (judged) { if (lane === 'p' && i === judged.answer) cls += ' right'; else if (lane === 'p' && i === pick) cls += ' wrong'; }
    const can = mode === 'edit' || (mode === 'pick' && lane === 'p' && p && active);
    const label = p ? `${p.name}${mode === 'edit' ? ', tap to move it' : ''}` : `${lane === 'p' ? 'Path' : 'Rail'} slot ${i + 1}, empty`;
    return `<button class="${cls}" data-slot="${key}" data-part-id="${id || ''}" aria-label="${esc(label)}"${can ? '' : ' disabled'}>${p ? `<b>${esc(p.short)}</b><span class="wk-sn">${esc(p.name)}</span>${pin === id ? '<i class="wk-pin"></i>' : ''}` : `<span class="wk-empty">${sel && partById(sel)?.lane === (lane === 'p' ? 'path' : 'side') ? '+' : i + 1}</span>`}</button>`;
  };
  return `<div class="wk-board${mode === 'edit' ? ' edit' : ''}" data-board>
      <div class="wk-cap"><span>Request path</span><span class="mute">users on the left, done on the right</span></div>
      <div class="wk-lane"><span class="wk-end wk-in" data-end="in">USERS</span><div class="wk-slots">${d.path.map((id, i) => slot('p', i, id)).join('')}</div><span class="wk-end wk-out" data-end="out">DONE</span></div>
      <div class="wk-cap"><span>Watch rail</span><span class="mute">watches the whole line</span></div>
      <div class="wk-slots wk-side">${d.side.map((id, i) => slot('s', i, id)).join('')}</div>
    </div>`;
}
function meterHTML(B, d) {
  const out = [];
  if (B.latency) {
    const L = latencyOf(B, d), k = Math.min(1, L.ms / B.latency), over = L.ms > B.latency;
    out.push(`<div class="wk-meter${over ? ' over' : ''}"><span class="wk-ml">Live p95</span><span class="wk-bar"><i style="width:${Math.round(Math.min(1, k) * 100)}%"></i></span><span class="wk-mv">${secs(L.ms)} / ${secs(B.latency)}</span></div>`);
  }
  if (B.maxCost != null) {
    const Cc = costOf(B, d), over = Cc.cents > B.maxCost;
    out.push(`<div class="wk-meter${over ? ' over' : ''}"><span class="wk-ml">Cost</span><span class="wk-bar"><i style="width:${Math.round(Math.min(1, Cc.cents / B.maxCost) * 100)}%"></i></span><span class="wk-mv">${Cc.cents.toFixed(2)} / ${B.maxCost.toFixed(2)} cents</span></div>`);
  }
  return out.length ? `<div class="wk-meters">${out.join('')}</div>` : '';
}
function briefHTML(b, st) {
  const B = briefNow(b, st.curved), base = new Set(reqChips(b)), chips = reqChips(B);
  const curve = st.curved && b.curve ? `<div class="wk-curve${st.curveNow ? ' now' : ''}" role="status"><b>${esc(b.curve.from)}:</b> "${esc(b.curve.says)}"</div>` : '';
  return `<div class="cr-card wk-bcard"><div class="cr-tag">Level ${b.level} · ${esc(b.company)}</div>
    <div class="wk-btitle">${esc(b.title)}</div>
    <p class="sm" style="margin:4px 0">${esc(b.what)} <span class="mute">${esc(b.volume)}</span></p>
    <div class="wk-reqs">${chips.map(c => `<span class="wk-req${base.has(c) ? '' : ' new'}">${esc(c)}</span>`).join('')}</div>${hasReview(b.id) ? numbersHTML(b.id) : ''}${curve}</div>`;
}
function draftHTML(st) {
  const b = briefById(st.id), d = st.design, B = briefNow(b, st.curved);
  const pal = lane => PARTS.filter(p => p.lane === lane).map(p => `<button class="wk-chip wk-c-${p.color}${st.sel === p.id ? ' sel' : ''}${isPlaced(d, p.id) ? ' used' : ''}" data-part="${p.id}" aria-pressed="${st.sel === p.id}"${isPlaced(d, p.id) ? ' disabled' : ''}><b>${esc(p.short)}</b><span>${esc(p.name)}</span></button>`).join('');
  const sp = st.sel && partById(st.sel);
  const does = st.curveNow && b.curve ? `<p class="sm wk-does wk-msg"><b>New requirement from ${esc(b.curve.from)}.</b> ${esc(b.curve.says)} Check your design against it.</p>` : st.msg ? `<p class="sm wk-does wk-msg">${esc(st.msg)}</p>` : sp ? `<p class="sm wk-does"><b>${esc(sp.name)}:</b> ${esc(sp.does)} <span class="mute">Now tap a ${sp.lane === 'path' ? 'path' : 'rail'} slot.</span></p>`
    : `<p class="sm wk-does mute">${placedCount(d) ? `Tap a placed part to move it${finePointer() ? ', or drag it. Delete takes it off' : ''}.` : `Pick a part, then tap a slot${finePointer() ? '. Or drag it onto the board' : ''}.`}</p>`;
  return `${briefHTML(b, st)}
    ${boardHTML(d, { sel: st.sel })}
    ${meterHTML(B, d)}
    ${does}
    <div class="wk-pal"><div class="wk-pcap">Path parts</div><div class="wk-chips">${pal('path')}</div><div class="wk-pcap">Rail parts</div><div class="wk-chips">${pal('side')}</div></div>
    <div class="row" style="margin-top:10px"><button class="btn" id="wkRun"${placedCount(d) ? '' : ' disabled'}>${hasReview(b.id) ? 'Take it to review' : 'Run traffic'}</button><button class="btn ghost sm" data-clear${placedCount(d) ? '' : ' disabled'}>Clear the board</button><button class="btn ghost sm" data-back>Back to briefs</button></div>
    ${hasReview(b.id) ? '<p class="mute sm">Three people from the customer ask about it before traffic runs. Leave out what you can\'t explain.</p>' : ''}`;
}
// Put a part in a slot. On the path, a part dropped on a full slot slides the rest along to make room.
function place(st, id, key) {
  const p = partById(id); if (!p) return false;
  const lane = key[0] === 'p' ? 'path' : 'side', i = +key.slice(1), d = st.design;
  if (p.lane !== lane) { st.msg = p.lane === 'side' ? `${p.name} watches the whole line: it goes on the watch rail.` : `${p.name} sits on the request path, not the rail.`; return false; }
  const arr = lane === 'path' ? d.path : d.side;
  for (const a of [d.path, d.side]) { const k = a.indexOf(id); if (k >= 0) a[k] = null; }
  if (arr[i] && lane === 'path') {
    const after = arr.indexOf(null, i), beforeIdx = arr.lastIndexOf(null, i);
    if (after >= 0) { arr.splice(after, 1); arr.splice(i, 0, id); }
    else if (beforeIdx >= 0) { arr.splice(beforeIdx, 1); arr.splice(i, 0, id); }
    else arr[i] = id;
  } else arr[i] = id;
  st.msg = ''; st.sel = null;
  return true;
}
function afterChange(C, st, sel) {
  const b = briefById(st.id);
  st.curveNow = false;
  if (b.curve && !st.curved && placedCount(st.design) >= b.curve.at) { st.curved = true; st.curveNow = true; sfx('alert'); }
  redraw(C, sel);
}
function bindDraft(C, pane) {
  const st = C.works, b = briefById(st.id);
  const selPart = (id) => { if (isPlaced(st.design, id)) return; st.sel = st.sel === id ? null : id; st.msg = ''; sfx('click'); redraw(C, `[data-part="${id}"]`); };
  const tapSlot = (key) => {
    const lane = key[0] === 'p' ? 'path' : 'side', i = +key.slice(1), arr = lane === 'path' ? st.design.path : st.design.side;
    if (st.sel) { if (place(st, st.sel, key)) { sfx('stamp'); afterChange(C, st, `[data-slot="${key}"]`); } else { sfx('fail'); redraw(C, `[data-slot="${key}"]`); } return; }
    if (arr[i]) { st.sel = arr[i]; arr[i] = null; st.msg = ''; sfx('paper'); redraw(C, `[data-slot="${key}"]`); }
  };
  $$('[data-part]', pane).forEach(el => el.onclick = () => { if (el.dataset.dragged) { delete el.dataset.dragged; return; } selPart(el.dataset.part); });
  $$('[data-slot]', pane).forEach(el => el.onclick = () => { if (el.dataset.dragged) { delete el.dataset.dragged; return; } tapSlot(el.dataset.slot); });
  // Delete or Backspace on a placed part sends it back to the parts.
  $$('[data-slot]', pane).forEach(el => el.onkeydown = (e) => {
    if ((e.key === 'Delete' || e.key === 'Backspace') && el.dataset.partId) { e.preventDefault(); const k = el.dataset.slot, arr = k[0] === 'p' ? st.design.path : st.design.side; arr[+k.slice(1)] = null; sfx('paper'); redraw(C, `[data-slot="${k}"]`); }
  });
  bindDrag(pane, {
    from: (el) => el.dataset.part ? (isPlaced(st.design, el.dataset.part) ? null : el.dataset.part) : el.dataset.partId || null,
    drop: (id, el, src) => {
      if (el && el.dataset.slot) { if (place(st, id, el.dataset.slot)) { sfx('stamp'); afterChange(C, st, `[data-slot="${el.dataset.slot}"]`); } else { sfx('fail'); redraw(C); } return; }
      if (src.dataset.slot) { const k = src.dataset.slot, arr = k[0] === 'p' ? st.design.path : st.design.side; arr[+k.slice(1)] = null; sfx('paper'); redraw(C); }
    },
  });
  const cl = $('[data-clear]', pane); if (cl) cl.onclick = () => { st.design = emptyDesign(); st.sel = null; st.msg = ''; sfx('paper'); redraw(C, '[data-part]'); };
  const bk = $('[data-back]', pane); if (bk) bk.onclick = () => { C.works = null; openWorks(C); };
  const run = $('#wkRun', pane);
  if (run) run.onclick = () => {
    if (!placedCount(st.design) || st.out) return;
    // The curveball always lands before the first run, if it hasn't already.
    if (b.curve && !st.curved) { st.curved = true; st.curveNow = true; sfx('alert'); redraw(C, '#wkRun'); return; }
    if (hasReview(st.id)) { openReview(st); sfx('door'); redraw(C, finePointer() ? '#rvA' : '#rvBack', true); return; }
    st.out = finishDraft(st.id, st.design, st.curved); st.tries++; st.step = 0; syncSoon(); bus.emit('works:progress', {});
    sfx('whoosh'); openWorks(C);
  };
}
// Drag a part from the palette or the board onto a slot (mouse, pen or touch). A short press is still a tap.
function bindDrag(pane, { from, drop }) {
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
      const p = partById(drag.id);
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

/* ---------- the traffic run ---------- */
function resultHTML(st) {
  const b = briefById(st.id), o = st.out, B = o.brief, shown = calm() ? o.events.length : st.step;
  const evs = o.events.map((e, i) => `<div class="wk-ev${i < shown ? ' on' : ''} ${e.held ? 'ok' : 'no'}" data-ev="${i}">
      <div class="wk-evh"><span class="wk-evn">${i + 1}</span><b>${esc(e.name)}</b><span class="yd-stamp wk-stamp">${e.held ? 'Holds' : 'Breaks'}</span></div>
      <p class="sm mute">${esc(e.what)}</p>
      ${e.breaks.map(x => `<p class="sm wk-hit"><b>${esc(x.name)}.</b> ${esc(x.text)}</p>`).join('')}</div>`).join('');
  const done = shown >= o.events.length;
  const held = o.events.filter(e => e.held).length;
  const weak = o.weak.map(w => { const x = o.events.flatMap(e => e.breaks).find(y => y.w === w); return `<div class="note2"><div class="q2">${esc(x.name)}</div><span class="yd-card">${esc(x.lesson)}</span></div>`; }).join('');
  const nextB = BRIEFS[BRIEFS.indexOf(b) + 1];
  const extra = o.extra.length && !o.review ? `<p class="mute sm">Not needed for this brief: ${o.extra.map(id => esc(partById(id).name)).join(', ')}. Every part costs time or money.</p>` : '';
  const reveal = st.showRef ? `<div class="cr-card"><div class="cr-tag">A design that holds</div>${boardHTML(refDesign(b), { mode: 'view' })}<p class="mute sm">Not the only one. Compare the order of your path with this one.</p></div>` : '';
  const summary = done ? `<div class="cr-card yd-res ${o.stars === 3 ? 'ok' : ''} wk-sum"><div class="cr-title">${o.stars === 3 ? (o.review ? 'Defended' : 'It holds') : o.stars === 2 ? 'Nearly' : o.review && o.review.holds ? 'It holds, so far' : 'Back to the board'}: ${held} of ${o.events.length} events held</div>
      <div class="yd-sum">${starRow(o.stars)}<span class="sm">${o.stars} of 3 stars${o.best && !o.first ? ' · <b>new best</b>' : ''}</span></div>
      ${o.review ? reviewStars(o) : ''}
      ${meterHTML(B, st.design)}
      ${weak ? `<div class="wk-lessons">${weak}</div>` : o.review ? '' : '<p class="sm">Every event held. That is a design you could defend in a review.</p>'}${extra}</div>${o.review ? reviewTalk(st, o) : ''}${reveal}
    <div class="row" style="margin-top:10px"><button class="btn" data-edit>${o.stars === 3 ? 'Edit the design' : 'Fix the design'}</button>${nextB && briefOpen(nextB.id) ? `<button class="btn${o.stars >= 2 ? '' : ' ghost sm'}" data-next="${nextB.id}">Next brief</button>` : ''}${o.stars < 3 && !(o.review && o.review.holds) && st.tries >= 2 && !st.showRef ? '<button class="btn ghost sm" data-ref>Show a design that holds</button>' : ''}<button class="btn ghost sm" data-back>Back to briefs</button></div>`
    : `<div class="row" style="margin-top:10px"><button class="btn ghost sm" data-skip>Skip to the result</button></div>`;
  return `${briefHTML(b, st)}
    <div class="wk-runwrap">${boardHTML(st.design, { mode: 'view' })}<div class="wk-fly" aria-hidden="true"></div></div>
    <div class="wk-evs" aria-live="polite">${evs}</div>${summary}`;
}
function bindResult(C, pane) {
  const st = C.works, o = st.out;
  const ed = $('[data-edit]', pane); if (ed) ed.onclick = () => { leaveReview(st); st.out = null; st.curveNow = false; st.showRef = false; sfx('paper'); redraw(C, '#wkRun'); };
  const nx = $('[data-next]', pane); if (nx) nx.onclick = () => { sfx('paper'); C.works = newDraft(nx.dataset.next); redraw(C, '[data-part]', true); };
  const rf = $('[data-ref]', pane); if (rf) rf.onclick = () => { st.showRef = true; sfx('paper'); redraw(C); };
  const bk = $('[data-back]', pane); if (bk) bk.onclick = () => { C.works = null; openWorks(C); };
  const sk = $('[data-skip]', pane); if (sk) sk.onclick = () => { st.step = o.events.length; finishRun(C, st); };
  const n = o.events.length;
  if (calm()) st.step = n;
  if (st.step >= n) return;
  // Step through the events in place: packets run along the path and either reach DONE or stop, red, at the part
  // that failed. The summary is drawn once the last event has run.
  const runStep = (i) => {
    if (!pane.isConnected) return;
    if (i >= n) { st.step = n; finishRun(C, st); return; }
    const e = o.events[i], row = $(`[data-ev="${i}"]`, pane);
    $$('.wk-slot.hit', pane).forEach(s => s.classList.remove('hit'));
    if (row) { row.classList.add('on'); try { row.scrollIntoView({ block: 'nearest' }); } catch (err) { /* ignore */ } }
    flyPackets(pane, e);
    later(st, 900, () => { if (!pane.isConnected) return; sfx(e.held ? 'pop' : 'fail'); if (!e.held) { const sl = $(`[data-part-id="${e.breaks[0].at}"]`, pane); if (sl) sl.classList.add('hit'); } });
    later(st, 1450, () => { st.step = i + 1; runStep(i + 1); });
  };
  later(st, 150, () => runStep(st.step));
}
function finishRun(C, st) {
  const o = st.out;
  stopTimers(st);
  sfx(o.stars === 3 ? 'success' : o.stars === 2 ? 'stamp' : 'fail');
  if (o.stars === 3) fx('confetti');
  openWorks(C);
  const p = $('#round .rd-sheet .pane'), sum = p && $('.wk-sum', p);
  if (sum) try { sum.scrollIntoView({ block: 'nearest' }); } catch (e) { /* ignore */ }
}
function flyPackets(pane, e) {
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

/* ---------- Find the Break ---------- */
const newBreaks = () => ({ game: 'breaks', seed: newSeed(), i: 0, picks: Array(BREAK_N).fill(null), done: Array(BREAK_N).fill(false), out: null });
function breaksHTML(st) {
  const cs = breakCase(st.seed);
  if (st.out) {
    const o = st.out;
    return `<div class="cr-card yd-res ${o.cleared ? 'ok' : ''}"><div class="cr-title">${o.cleared ? 'Sharp eyes' : 'Not yet'}: ${o.right} of ${o.total} breaks found</div>
      <div class="mute sm">${o.cleared ? 'You can read a design the way traffic will.' : `${BREAK_CLEAR} of ${BREAK_N} clears it.`}</div></div>
      ${o.res.map(r => `<div class="note2"><div class="q2">${esc(briefById(r.brief).company)} · ${r.ok ? 'found' : 'missed'}: ${esc(r.name)}</div><span class="sm">${esc(r.flaw)}</span> <span class="yd-card">${esc(r.lesson)}</span></div>`).join('')}
      <div class="row" style="margin-top:10px"><button class="btn" data-again>New designs</button><button class="btn ghost sm" data-back>Back to the works</button></div>`;
  }
  const i = st.i, c = cs[i], b = briefById(c.brief), done = st.done[i], pick = st.picks[i];
  const j = done ? judgeBreak(c, pick) : null;
  const reveal = j ? `<div class="reveal cr-rev ${j.ok ? 'ok' : 'no'}"><div class="yd-vd"><b>${j.ok ? 'Found it.' : `Not that one. ${esc(partById(c.at).name)} failed first.`}</b></div>
      <p class="sm"><b>What happened:</b> ${esc(j.text)}</p><p class="sm"><b>The flaw:</b> ${esc(j.flaw)}</p><p class="sm yd-card"><b>Principle:</b> ${esc(j.lesson)}</p></div>` : '';
  return `<div class="cr-prog">${cs.map((x, k) => `<i class="${k < i ? (judgeBreak(x, st.picks[k]).ok ? 'ok' : 'no') : k === i ? 'now' : ''}"></i>`).join('')}</div>
    <div class="cr-card"><div class="cr-tag">Case ${i + 1} of ${cs.length} · ${esc(b.company)}</div>
      <div class="wk-btitle">${esc(b.title)}</div>
      <div class="wk-reqs">${reqChips(briefNow(b, true)).map(t => `<span class="wk-req">${esc(t)}</span>`).join('')}</div>
      <div class="wk-incident"><b>Incident: ${esc(c.event)}.</b> ${esc(c.what)} Something on this line gave way.</div>
      ${boardHTML(c.design, { mode: 'pick', pick, judged: j, active: !done })}
      <p class="sm mute" style="margin:6px 0 0">${done ? '' : pick == null ? 'Tap the part on the request path that fails first.' : `You picked ${esc(partById(c.design.path[pick]).name)}. Tap another part to change it.`}</p>${reveal}</div>
    <div class="row" style="margin-top:10px">${done ? `<button class="btn" id="wkNext">${i + 1 < cs.length ? 'Next case' : 'See how you did'}</button>` : `<button class="btn" id="wkCheck"${pick == null ? ' disabled' : ''}>Check</button>`}<button class="btn ghost sm" data-back>Leave</button></div>`;
}
function bindBreaks(C, pane) {
  const st = C.works;
  const bk = $('[data-back]', pane); if (bk) bk.onclick = () => { C.works = null; openWorks(C); };
  if (st.out) { const ag = $('[data-again]', pane); if (ag) ag.onclick = () => { sfx('paper'); C.works = newBreaks(); redraw(C, '[data-pick], [data-slot]'); }; return; }
  const i = st.i;
  $$('[data-slot]', pane).forEach(el => el.onclick = () => { if (st.done[i] || el.disabled) return; st.picks[i] = +el.dataset.slot.slice(1); sfx('click'); redraw(C, `[data-slot="${el.dataset.slot}"]`); });
  const ck = $('#wkCheck', pane);
  if (ck) ck.onclick = () => { if (st.picks[i] == null || st.done[i]) return; st.done[i] = true; const c = breakCase(st.seed)[i]; sfx(judgeBreak(c, st.picks[i]).ok ? 'success' : 'fail'); redraw(C, '#wkNext'); };
  const nx = $('#wkNext', pane);
  if (nx) nx.onclick = () => {
    sfx('paper');
    if (st.i + 1 < BREAK_N) { st.i++; redraw(C, '[data-slot]:not(:disabled)'); return; }
    st.out = finishBreaks(st.seed, st.picks); syncSoon(); bus.emit('works:progress', {});
    if (st.out.cleared) fx('confetti');
    openWorks(C);
  };
}

/* ---------- the napkin-math board (practice only) ---------- */
// By the Test Rig: a brief's volume and the model's price (cents a request, or tokens and a price per million tokens);
// pick the monthly bill, then see the working. Some cards ask the wait at p95 for a look-up and model calls in a row.
// Nothing is saved and nothing is scored.
function openNapkin(C, seed = newSeed()) {
  C.napkin = { c: napkinCase(seed), pick: null };
  showNapkin(C);
}
function showNapkin(C) {
  C.openSheet('works', 'Napkin math', napkinHTML(C.napkin), pane => { pane.classList.add('yd-pane', 'wk-pane'); bindNapkin(C, pane); });
}
function napkinHTML(st) {
  const c = st.c, done = st.pick != null, right = done && st.pick === c.answer;
  const opts = c.options.map((o, k) => {
    const cls = !done ? '' : k === c.answer ? ' ok' : k === st.pick ? ' no' : '';
    return `<button data-np="${k}" class="wk-nopt${cls}"${done ? ' disabled' : ''} aria-pressed="${st.pick === k}"><span class="yd-key">${k + 1}</span><b>${esc(o)}</b>${esc(c.per)}</button>`;
  }).join('');
  const lat = c.mode === 'latency';
  return `<div class="cr-card wk-napkin${done ? (right ? ' ok' : ' no') : ''}">
      <div class="cr-tag">Practice · nothing is scored · ${lat ? 'p95: 95 in 100 requests are faster' : 'a month is 30 days'}</div>
      <div class="yd-sys"><b>${esc(c.company)}</b><span class="mute sm">${esc(c.title)}</span></div>
      <div class="wk-nfacts">${lat
        ? `<div><span class="mute sm">Look-up</span><b>${c.look} ms at p95</b></div><div><span class="mute sm">Target</span><b>${(c.target / 1000).toFixed(1)} s at p95</b></div><div style="grid-column:1/-1"><span class="mute sm">Then</span><b>${c.calls} model calls, one after another, each ${c.ms.toLocaleString('en-US')} ms at p95</b></div>`
        : `<div><span class="mute sm">Volume</span><b>${esc(c.vol)}</b></div>${c.mode === 'tokens'
        ? `<div><span class="mute sm">Each request</span><b>${c.tin.toLocaleString('en-US')} tokens in, ${c.tout.toLocaleString('en-US')} out</b></div><div style="grid-column:1/-1"><span class="mute sm">Price</span><b>$${c.price.in} in, $${c.price.out} out, per million tokens</b></div>`
        : `<div><span class="mute sm">Model call</span><b>${c.cents} cents a request</b></div>`}`}</div>
      <p class="sm" style="margin:8px 0 4px"><b>${esc(c.q)}</b></p>
      <div class="opts2 wk-nopts">${opts}</div>
      ${done ? `<div class="wk-nwork" role="status"><p class="sm"><b>${right ? 'Right.' : 'Not quite.'}</b> ${right ? '' : esc(c.whys[st.pick])}</p>
        <ol class="sm">${c.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>${c.cache ? `<p class="sm mute">${esc(c.cache)}</p>` : ''}</div>` : ''}
    </div>
    <div class="row" style="margin-top:10px">${done ? '<button class="btn" data-nnext>Another brief</button>' : ''}<button class="btn ghost sm" data-nclose>Back to the Works</button></div>`;
}
function bindNapkin(C, pane) {
  const st = C.napkin;
  const pick = (k) => {
    if (st.pick != null || !(k >= 0 && k < st.c.options.length)) return;
    st.pick = k; sfx(k === st.c.answer ? 'success' : 'fail'); showNapkin(C);
    const nb = $('#round .rd-sheet .pane [data-nnext]'); if (nb) try { nb.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  };
  $$('[data-np]', pane).forEach(b => b.onclick = () => pick(+b.dataset.np));
  pane.onkeydown = (e) => { if (!(e.ctrlKey || e.metaKey || e.altKey) && /^[1-4]$/.test(e.key)) { e.preventDefault(); pick(+e.key - 1); } };
  const nx = $('[data-nnext]', pane); if (nx) nx.onclick = () => { sfx('paper'); openNapkin(C); };
  const cl = $('[data-nclose]', pane); if (cl) cl.onclick = () => { C.napkin = null; C.closeSheet(); };
}
