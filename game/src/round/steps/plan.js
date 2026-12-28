// The plan step, top to bottom: where the first slice sits in the customer's own work, the slice and its test in words,
// then the work as cards on a two week board. A surprise opens one panel above all that: what the news stops, and which
// stopped cards still need changing. An extra ask is answered by moving cards. Logic: core/steps/planread.js.
import { uiK } from '../../ui/scale.js';
import { SET, calmMotion } from '../../core/settings.js';
import { person, shiftsFor, cardEdits, curveOn, planParts } from '../../core/round-state.js';
import { firstName, words } from '../../core/text.js';
import { workOf } from '../../core/steps/work.js';
import './plan.css';
import { cardOrder, placeCard, planNext, pastedCards } from '../../core/steps/boardedit.js';
import { SIZES, ROOM, todaySeen, planLoad, span } from '../../core/steps/planread.js';
import { line, stepCall, bindSeg, seg, scrollTo, grow, nextUp, lockAsIs, carry, $, $$, sfx, esc } from './ui.js';
import * as S from '../screens.js';
import { kitNote } from '../sidekit.js';

const COLS = [['Now', 'In the first two weeks'], ['Blocked', "Can't start until someone else acts"], ['Later', 'Once the first slice works']], WHO = { staff: 'Their team', system: 'A system', outside: 'Someone outside', rules: 'Rules', model: 'A model' };
const full = t => !!String(t || '').trim(), days = n => `${n} day${n === 1 ? '' : 's'}`;
const replanning = R => R.curve === 2 && R.replanSecs === null;
export function scrPlan(C) {
  const sc = C.sc, R = C.R, pl = R.plan, w = workOf(R), cb = sc.curveball, p = R.problem || {}, fnews = shiftsFor(sc, R, ['framing']), edits = cardEdits(R);
  const news = fnews.map(x => S.memo(C, x)).join('') + (fnews.length ? `<div class="row" style="margin:2px 0 10px;align-items:center;gap:8px"><button class="btn ghost sm" id="editCard">Update the problem card</button>${edits ? '<span class="mute" style="font-size:13px">Card updated after the news.</span>' : ''}</div>` : '');
  const re = R.curve === 2, open = replanning(R), num = [p.metric, full(p.base) && full(p.target) ? `from ${p.base} to ${p.target}` : ''].filter(full).join(', ');
  C.main.innerHTML = `<div class="wrap stp-wide">${S.calmReact(C, 'problem')}${news}<div class="card stp" id="card"><div class="stp-head"><div class="tag"${open ? ' style="color:var(--red)"' : ''}>${open ? `Re-plan: ${esc(cb.from.name)} changed the rules` : 'Plan · about 8 minutes'}</div><h1>What ships first?</h1></div>
    <p class="stp-why">Your first slice is the first piece of their work you'd change. Choose it, say how you'll know it worked, then lay out the work to ship it in two weeks.</p>${carry('Your problem card', [p.problem, num].filter(full).map(t => String(t).trim().replace(/[.\s]+$/, '')).join('. '))}
    ${re ? `<div class="pl-re" id="re"><div class="memo"><div class="from">${esc(cb.from.name)}, ${esc(cb.from.role)}${cb.from.source ? ` · passing on: ${esc(cb.from.source)}` : ''}</div>${esc(cb.text)}${cb.from.aside ? `<div class="mute" style="font-style:italic;margin-top:4px">“${esc(cb.from.aside)}”</div>` : ''}</div><div id="stamps"></div></div>` : ''}
    ${kitNote(open ? 'curve' : 'plan', C)}<section class="stp-part" id="today" tabindex="-1"></section>
    <section class="stp-part"><div class="stp-h"><h2>Put it in words</h2></div><div class="pl-two"><div class="pl-say">${S.fieldHTML(pl, 'slice', 'Your first slice, in one sentence', 'What changes, and for whom', 2)}</div>
    <div class="pl-say">${S.fieldHTML(pl, 'exit', 'After two weeks, you keep going if', "What you'd have to see", 2)}</div></div></section>
    <section class="stp-part"><div class="stp-h"><h2>Lay out the work</h2><span>One card for each piece of work. The first two weeks have room for ${ROOM} days of it.</span><span class="pl-tools"><button type="button" id="plUndo" title="Undo (Ctrl Z)">Undo</button><button type="button" id="plRedo" title="Redo (Ctrl Y)">Redo</button></span></div><p class="pl-next" id="kanNext"></p><div id="kan"></div><div class="sr" role="status" aria-live="polite" id="kanSay"></div></section>
    <div id="perr"></div>${S.testingRow(C)}
    ${SET.testing && !R.curve && curveOn(sc, SET) ? '<button class="btn ghost sm" id="fireC" style="margin-top:6px">Testing: fire the curveball now</button>' : ''}</div></div>`;
  w.done.plan = w.done.plan || pl.parts.some(full);
  S.bindFields(C, pl, () => { w.done.plan = true; next(C); S.maybeCurve(C); }); $$('.pl-say textarea', C.main).forEach(grow); S.bindFill(C, k => fillPlan(C, k));
  const fc = $('#fireC', C.main); if (fc) fc.onclick = () => S.fireCurve(C); const ec = $('#editCard', C.main); if (ec) ec.onclick = () => S.editCard(C);
  today(C); kanban(C); stamps(C);
  S.queueNews(C, shiftsFor(sc, R, ['framing'])); if (R.curve === 1) S.queueCurve(C); if (S.planDrafted(R)) setTimeout(() => S.maybeCurve(C), 0);
  C.dock([{ label: 'Lock the plan', fn: () => lock(C) }, { label: 'Notebook', ghost: true, fn: () => C.notebook() }]); next(C);
}

/* ---- what's left ---- */
// A stopped card is dealt with once its words change or it leaves the first two weeks. Whether that was right is graded, not said.
const undone = (R, w) => (w.plan.hit || []).filter(k => full(R.plan.parts[k]) && R.plan.st[k] === 'Now' && String(R.plan.parts[k]).trim() === String(((R.planBefore || {}).parts || [])[k] || '').trim());
function needs(C) {
  const R = C.R, pl = R.plan, w = workOf(R), out = [], L = planLoad(R, w), un = undone(R, w), blank = pl.parts.findIndex((t, k) => !full(t) && $(`#pp${k}`, C.main)), bare = L.now.find(x => !x.size);
  if (replanning(R)) { out.push({ name: 'what the news stops', ok: w.plan.stamped, say: 'mark what the news stops', at: '#stamps' }); if (w.plan.stamped && w.plan.hit.length) out.push({ name: 'the stopped cards', ok: !un.length, say: un.length > 1 ? `change the ${un.length} stopped cards` : 'change the stopped card', at: `#pp${un[0]}` }); }
  if (todaySeen(C.sc, R).length) out.push({ name: 'where the slice starts and stops', ok: span(C.sc, w).length > 0, say: w.plan.from ? 'click where the slice stops' : 'click where the slice starts', at: '#today' });
  out.push({ name: 'the slice in a sentence', ok: full(pl.slice), say: 'say the slice in one sentence', at: '#f_slice' }, { name: 'what you need to see to keep going', ok: full(pl.exit), say: 'say when you keep going', at: '#f_exit' });
  out.push({ name: 'two cards of work', ok: planParts(R) >= 2, say: 'write at least two cards', at: blank >= 0 ? `#pp${blank}` : '#kan' }, { name: 'sizes for the cards in Now', ok: L.now.length > 0 && !bare, say: L.now.length ? 'size the cards in Now' : 'put a card in Now', at: bare ? `[data-size="${bare.k}"] button` : '#kan' });
  return out;
}
const next = C => nextUp(C, needs(C));
export function fillPlan(C, k) {
  const sc = C.sc, pl = C.R.plan, w = workOf(C.R), s = sc.samples.plan, T = todaySeen(sc, C.R);
  if (k === 'strong') { pl.parts = [...s.parts, '', '', '', '', ''].slice(0, 5); pl.st = [...s.st, 'Now', 'Now', 'Now', 'Now', 'Now'].slice(0, 5); pl.slice = s.slice; pl.exit = s.exit; w.plan.size = pl.parts.map((p, i) => (p ? (pl.st[i] === 'Now' ? 3 : 5) : null)); const c = sc.steps && sc.steps.slice && sc.steps.slice.core; if (c) { w.plan.from = c[0]; w.plan.to = c[c.length - 1]; } }
  else { pl.parts = ['Build the full solution', 'Launch to everyone', '', '', '']; pl.st = ['Now', 'Now', 'Now', 'Now', 'Now']; pl.slice = 'Everything at once'; pl.exit = 'It works'; w.plan.size = [5, 5, null, null, null]; if (T.length) { w.plan.from = T[0].id; w.plan.to = T[T.length - 1].id; } }
  w.plan.wait = []; w.done.plan = true;
}

/* ---- their work today ---- */
function today(C) {
  const el = $('#today', C.main), R = C.R, w = workOf(R), T = todaySeen(C.sc, R); if (!el) return; if (!T.length) { el.remove(); return; } const on = span(C.sc, w), one = w.plan.from && !w.plan.to;
  el.innerHTML = `<div class="stp-h"><h2>Choose where it sits in their work today</h2><span>${one ? 'Now click the step where it stops. The same step again is fine.' : on.length ? `It covers ${on.length} of ${T.length} steps. Click any step to choose again.` : 'Click the step where your first slice starts, then the step where it stops.'}</span></div>
    <ol class="pl-today${one ? ' picking' : ''}">${T.map((t, k) => { const i = on.includes(t.id), a = i && on[0] === t.id, z = i && on[on.length - 1] === t.id, at = one && w.plan.from === t.id; return `<li><button type="button" class="pl-st w-${t.who}${i || at ? ' on' : ''}${a ? ' a' : ''}${z ? ' z' : ''}${t.t ? '' : ' gap'}" data-t="${t.id}" aria-pressed="${i}"><small>${esc(WHO[t.who] || t.who)}${a && z ? '<u>Starts and stops</u>' : a || at ? '<u>Starts</u>' : z ? '<u>Stops</u>' : ''}</small><b>${esc(t.t || 'Nobody has told you what happens here')}</b>${t.note ? `<em>${esc(t.note)}</em>` : ''}</button></li>`; }).join('')}</ol>`;
  // While the end is still open, the steps between the start and the pointer show what you'd be choosing. Or drag across them.
  const ids = T.map(t => t.id), upto = id => { const a = ids.indexOf(w.plan.from), z = ids.indexOf(id); $$('[data-t]', el).forEach((x, i) => x.classList.toggle('maybe', one && z >= 0 && i >= Math.min(a, z) && i <= Math.max(a, z))); };
  $$('[data-t]', el).forEach(b => { b.onpointerenter = b.onfocus = () => { if (one) upto(b.dataset.t); }; b.onpointerdown = q => { if (q.button || q.pointerType === 'touch') return; const up = z => { removeEventListener('pointerup', up); const t = z.target && z.target.closest && z.target.closest('[data-t]'); if (!t || t === b || !el.contains(t)) return; w.plan.from = b.dataset.t; w.plan.to = t.dataset.t; w.done.plan = true; sfx('stamp', { pitch: 1.2 }); C.save(); today(C); next(C); }; addEventListener('pointerup', up); }; });
  if (one) { const o = $('.pl-today', el); o.onpointerleave = () => upto(null); }
  $$('[data-t]', el).forEach(b => { b.onclick = () => { const id = b.dataset.t; if (!w.plan.from || w.plan.to) { w.plan.from = id; w.plan.to = null; sfx('click'); } else { w.plan.to = id; sfx('stamp', { pitch: 1.2 }); } w.done.plan = true; C.save(); today(C); next(C); const q = $(`[data-t="${id}"]`, el); if (q) q.focus({ preventScroll: true }); }; });
}

/* ---- the board ---- */
const shortOf = t => { const s = String(t || '').trim(); return s.length > 34 ? s.slice(0, 32).replace(/\s+\S*$/, '') + '…' : s; };
// Undo for the cards: words, columns, order, sizes and waits. A run of typing in one card is one step. It starts again when
// the news lands, because the plan as it stood then is what the re-plan is read against.
const past = C => { const key = `${C.R.started}:${C.R.curve}`; if (!C.plPast || C.plPast.key !== key) C.plPast = { key, un: [], re: [], last: '' }; return C.plPast; };
const cardsNow = R => { const w = workOf(R); return JSON.stringify({ parts: R.plan.parts, st: R.plan.st, size: w.plan.size, wait: w.plan.wait, order: w.plan.order || [], shown: w.shown || [] }); };
function mark(C, key = '') { const P = past(C); if (key && key === P.last) return; P.last = key; P.un.push(cardsNow(C.R)); if (P.un.length > 60) P.un.shift(); P.re = []; undoBtns(C); }
function undoBtns(C) { const P = past(C), a = $('#plUndo', C.main), b = $('#plRedo', C.main); if (a) { a.disabled = !P.un.length; a.onclick = () => back(C, 'un', 're'); } if (b) { b.disabled = !P.re.length; b.onclick = () => back(C, 're', 'un'); } }
function back(C, from, to) { const P = past(C), s = P[from].pop(), R = C.R, w = workOf(R); if (!s) return; P[to].push(cardsNow(R)); P.last = ''; const v = JSON.parse(s); R.plan.parts = v.parts; R.plan.st = v.st; Object.assign(w.plan, { size: v.size, wait: v.wait, order: v.order }); w.shown = v.shown; w.done.plan = true; const g = document.activeElement && document.activeElement.dataset.g; sfx('paper'); C.save(); kanban(C, g ? `[data-g="${g}"]` : undefined); }
// Ctrl Z on the cards. A card drawn again drops the keyboard focus on the page, so this listens there.
let onUndo = null;
if (typeof document !== 'undefined') document.addEventListener('keydown', e => { if (onUndo && (e.ctrlKey || e.metaKey) && !e.altKey && ['z', 'y'].includes(e.key.toLowerCase())) onUndo(e); });
const tell = (C, t) => { const s = $('#kanSay', C.main); if (s) s.textContent = t; };
function kanban(C, focus) {
  const el = $('#kan', C.main), R = C.R, pl = R.plan, w = workOf(R); if (!el) return; if (!w.shown || !w.shown.length) w.shown = [0, 1]; const show = pl.parts.map((p, k) => !!String(p).trim() || w.shown.includes(k)), free = show.indexOf(false), order = cardOrder(w.plan.order, pl.parts.length), inCol = c => order.filter(k => show[k] && pl.st[k] === c), L = planLoad(R, w), un = undone(R, w);
  // What a card waits on is the point of Blocked, so it's asked there. In Now it's a small extra; in Later it can wait.
  const waits = (k, st) => { const v = w.plan.wait[k] || ''; if (st === 'Later') return ''; if (st === 'Now' && !v && C.waitOpen !== k) return `<button type="button" class="pl-nd" data-needs="${k}">Needs something first?</button>`;
    const o = [['', st === 'Blocked' ? 'Choose who or what' : 'Nothing'], ...C.sc.cast.map(c => [`who:${c.id}`, firstName(c.name)]), ...pl.parts.map((p, j) => (j !== k && String(p).trim() ? [`part:${j}`, `"${shortOf(p)}"`] : null)).filter(Boolean)]; return `<label class="pl-w">${st === 'Blocked' ? 'Waiting on' : 'Needs first'} <select data-w="${k}" aria-label="Card ${k + 1} waits on">${o.map(([a, t]) => `<option value="${esc(a)}"${a === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`; };
  const card = k => { const st = pl.st[k], hit = un.includes(k), stuck = L.stuck.some(x => x.k === k); return `<div class="part pl-c${hit ? ' hit' : ''}${stuck ? ' stuck' : ''}${full(pl.parts[k]) ? '' : ' bare'}" data-card="${k}"><button type="button" class="pl-g" data-g="${k}" title="Drag to move it. Arrow keys work too" aria-label="Move card ${k + 1}, in ${st}. Arrow keys move it"></button><button type="button" class="pl-x" data-x="${k}" aria-label="Remove card ${k + 1}" title="Remove this card">x</button><label class="sr" for="pp${k}">Plan part ${k + 1}</label><textarea id="pp${k}" data-p="${k}" rows="1" maxlength="220" placeholder="One piece of work somebody could finish">${esc(pl.parts[k])}</textarea>
      <div class="pl-m">${st === 'Now' ? `<span class="pl-sz">Takes ${seg(`How long card ${k + 1} takes`, SIZES.map(([v]) => [v, days(v)]), w.plan.size[k], `data-size="${k}"`)}</span>` : ''}<span class="pl-mv">Move to ${COLS.filter(c => c[0] !== st).map(([c]) => `<button type="button" data-to="${c}" data-s="${k}" aria-label="Move to ${c}">${c}</button>`).join('')}</span></div>${waits(k, st)}${stuck ? '<p class="pl-warn">Needs a card that isn\'t in the first two weeks.</p>' : ''}</div>`; };
  el.innerHTML = `<div class="pl-k">${COLS.map(([c, sub]) => `<section class="pl-col k-${c}" data-col="${c}" aria-label="${c}"><header><b>${c}</b><small>${sub}</small></header>${c === 'Now' ? '<div id="load"></div>' : ''}${inCol(c).map(card).join('')}${free >= 0 ? `<button type="button" class="pl-add" data-add="${c}">Add a card</button>` : ''}</section>`).join('')}</div>`;
  const hint = () => { const t = $('#kanNext', C.main), x = planNext(R, w, planLoad(R, w), order.filter(k => show[k]), replanning(R) ? (w.plan.stamped ? undone(R, w) : 'mark') : null); $$('.pl-c.ask', el).forEach(z => z.classList.remove('ask')); if (!t) return; t.innerHTML = x ? `<b>Next</b> ${esc(x.t)}` : replanning(R) ? 'No stopped card is left as it was. Check that the slice and its test still hold.' : 'Every card is laid out. Drag cards into the order you\'d do them.'; t.classList.toggle('whole', !x); if (x && x.card !== null) { const c = $(`[data-card="${x.card}"]`, el); if (c) c.classList.add('ask'); } };
  undoBtns(C); hint(); load(C); todo(C); next(C); const done = () => { w.done.plan = true; C.save(); next(C); hint(); };
  $$('[data-p]', el).forEach(t => { grow(t); const k = +t.dataset.p; t.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (full(t.value)) after(k); } };
    t.onpaste = e => { const l = pastedCards((e.clipboardData && e.clipboardData.getData('text')) || ''); if (l.length < 2 || full(t.value)) return; e.preventDefault(); mark(C); let at = k; for (const x of l) { if (at < 0) break; pl.parts[at] = x; if (at !== k) { pl.st[at] = pl.st[k]; w.shown = [...new Set([...w.shown, at])]; } at = pl.parts.findIndex(p => !full(p)); } sfx('paper'); done(); kanban(C); S.maybeCurve(C); };
    t.oninput = () => { mark(C, 'p' + k); pl.parts[k] = t.value; t.closest('.pl-c').classList.toggle('bare', !full(t.value)); done(); load(C); todo(C); t.closest('.pl-c').classList.toggle('hit', undone(R, w).includes(+t.dataset.p)); S.maybeCurve(C); }; });
  $$('[data-size]', el).forEach(s => bindSeg(s, v => { mark(C); w.plan.size[+s.dataset.size] = v; done(); load(C); }));
  $$('[data-w]', el).forEach(s => { s.onchange = () => { mark(C); w.plan.wait[+s.dataset.w] = s.value; sfx('click'); done(); kanban(C); }; });
  $$('[data-needs]', el).forEach(b => { b.onclick = () => { C.waitOpen = +b.dataset.needs; sfx('click'); kanban(C, `[data-w="${b.dataset.needs}"]`); C.waitOpen = null; }; });
  $$('[data-to]', el).forEach(b => { b.onclick = () => move(C, +b.dataset.s, b.dataset.to); });
  const addIn = (c, before) => { mark(C); w.shown = [...new Set([...w.shown, free])]; pl.st[free] = c; w.plan.order = placeCard(order, pl.parts.length, free, before); sfx('paper'); done(); kanban(C, `#pp${free}`); };
  // Enter: on to the empty card below, or a new one under this.
  const after = k => { const l = inCol(pl.st[k]), nx = l[l.indexOf(k) + 1], bl = nx !== undefined && !full(pl.parts[nx]) ? nx : l.find(x => !full(pl.parts[x])); if (bl !== undefined) { const f = $(`#pp${bl}`, el); if (f) f.focus(); } else if (free >= 0) addIn(pl.st[k], nx === undefined ? null : nx); else C.toast(`${pl.parts.length} cards is the whole board.`); };
  $$('[data-add]', el).forEach(b => { b.onclick = () => addIn(b.dataset.add, null); });
  $$('[data-x]', el).forEach(b => { b.onclick = () => { const k = +b.dataset.x; mark(C); pl.parts[k] = ''; w.plan.size[k] = null; w.plan.wait = (w.plan.wait || []).map((v, i) => (i === k || v === `part:${k}` ? '' : v)); w.shown = w.shown.filter(x => x !== k); if (!w.shown.length && !pl.parts.some(full)) w.shown = [pl.parts.findIndex((p, i) => i !== k)]; sfx('paper'); done(); kanban(C); tell(C, 'Card removed. Undo brings it back.'); }; });
  // Keys on a card's handle: up and down for its place, left and right for its column.
  $$('[data-g]', el).forEach(g => { g.onkeydown = e => { const k = +g.dataset.g, c = COLS.findIndex(x => x[0] === pl.st[k]), l = inCol(pl.st[k]), i = l.indexOf(k), dx = { ArrowLeft: -1, ArrowRight: 1 }[e.key], dy = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!dx && !dy) return; e.preventDefault(); e.stopPropagation();
    if (dx) { if (COLS[c + dx]) { move(C, k, COLS[c + dx][0], undefined, `[data-g="${k}"]`); tell(C, `In ${COLS[c + dx][0]}`); } return; } if (l[i + dy] === undefined) return; move(C, k, pl.st[k], dy < 0 ? l[i - 1] : l[i + 2] === undefined ? null : l[i + 2], `[data-g="${k}"]`); tell(C, `Place ${i + dy + 1} of ${l.length}`); }; });
  // Drag a card by its handle or any bare part of it. A bar shows the place it would take.
  $$('.pl-c', el).forEach(c => { c.onpointerdown = q => { if (q.button || q.target.closest('textarea, select, input, label, button:not(.pl-g)')) return; const g = $('.pl-g', c), k = +c.dataset.card, x0 = q.clientX, y0 = q.clientY, bar = document.createElement('i'); let over = null, before = null, moved = false; bar.className = 'pl-bar'; q.preventDefault(); try { g.focus({ preventScroll: true }); g.setPointerCapture(q.pointerId); } catch (z) { /* ignore */ }
    const mv = m => { if (!moved) { if (Math.hypot(m.clientX - x0, m.clientY - y0) < 4) return; moved = true; c.classList.add('drag'); } c.style.transform = `translate(${(m.clientX - x0) / uiK()}px, ${(m.clientY - y0) / uiK()}px) rotate(1.2deg)`; c.style.pointerEvents = 'none'; const u = document.elementFromPoint(m.clientX, m.clientY); over = u && u.closest('.pl-col'); $$('.pl-col', el).forEach(z => z.classList.toggle('aim', z === over)); if (!over) { bar.remove(); return; }
      const l = $$('.pl-c', over).filter(z => z !== c), nx = l.find(z => { const r = z.getBoundingClientRect(); return m.clientY < r.top + r.height / 2; }); before = nx ? +nx.dataset.card : null; if (nx) over.insertBefore(bar, nx); else over.insertBefore(bar, $('.pl-add', over)); };
    const up = z => { g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); bar.remove(); c.classList.remove('drag'); c.style.transform = ''; c.style.pointerEvents = ''; $$('.pl-col', el).forEach(y => y.classList.remove('aim')); if (!moved || !over || z.type === 'pointercancel') return; const l = inCol(over.dataset.col), i = l.indexOf(k); if (over.dataset.col === pl.st[k] && (before === null ? i === l.length - 1 : l[i + 1] === before)) return; move(C, k, over.dataset.col, before, `[data-g="${k}"]`); };
    g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up); }; });
  onUndo = e => { if (!el.isConnected || C.overlayEl || C.R !== R || R.scr !== 'plan') return; const a = document.activeElement; if (a && a !== document.body && (!el.contains(a) || a.matches('textarea, input'))) return; e.preventDefault(); if (e.shiftKey || e.key.toLowerCase() === 'y') back(C, 're', 'un'); else back(C, 'un', 're'); };
  if (focus) { const f = $(focus, el); if (f) { try { f.focus({ preventScroll: false }); } catch (e) { /* ignore */ } } }
}
function move(C, k, to, before = null, focus = `[data-s="${k}"]`) { const R = C.R, w = workOf(R); mark(C); R.plan.st[k] = to; w.plan.order = placeCard(w.plan.order, R.plan.parts.length, k, before); w.done.plan = true; if (!String(R.plan.parts[k]).trim()) { w.shown = [...new Set([...(w.shown || []), k])]; } sfx('paper'); C.save(); kanban(C, focus); const c = $(`[data-card="${k}"]`, C.main); if (c && !calmMotion()) c.classList.add('land'); }
// How full the first two weeks are: a bar that runs over its own edge.
function load(C) {
  const el = $('#load', C.main); if (!el) return; const L = planLoad(C.R, workOf(C.R)), pc = v => Math.min(100, 100 * v / (ROOM * 1.5));
  el.innerHTML = `<div class="pl-l${L.over ? ' over' : ''}" role="img" aria-label="${L.days} days of work, room for ${ROOM}"><i style="width:${pc(Math.min(L.days, ROOM))}%"></i>${L.over ? `<i class="x" style="left:${pc(ROOM)}%;width:${pc(L.over)}%"></i>` : ''}<u style="left:${pc(ROOM)}%"></u></div><p>${!L.now.length ? 'Nothing starts yet.' : `${L.days} of ${ROOM} days used${L.unsized ? `, ${L.unsized} not sized` : ''}${L.over ? `. The first result slips to week ${L.week}.` : ''}`}</p>`;
}

/* ---- the surprise: what does it stop, and what has changed since? ---- */
function stamps(C) {
  const el = $('#stamps', C.main), R = C.R, w = workOf(R); if (!el) return; if (!replanning(R)) { el.innerHTML = ''; return; } const was = (R.planBefore || R.plan).parts.map((t, k) => [String(t).trim(), k]).filter(x => x[0]);
  if (w.plan.stamped) { const id = person(C.sc, 'curve').id; el.innerHTML = `${w.plan.told ? line(C, id, w.plan.told, w.plan.toldOk ? 'happy' : 'worried') : ''}<p class="pl-todo" id="todo" role="status"></p>`; todo(C); return; } w.plan.hit = w.plan.hit || []; const n = w.plan.hit.length;
  el.innerHTML = `<div class="pl-stop"><h2 id="stopH" tabindex="-1">What does this stop?</h2><p>Click every card that can't go ahead the way you wrote it.</p><div>${was.map(([t, k]) => `<button type="button" class="pl-sc${w.plan.hit.includes(k) ? ' on' : ''}" data-hit="${k}" aria-pressed="${w.plan.hit.includes(k)}">${esc(t)}<i>STOPPED</i></button>`).join('')}</div><div class="row"><button type="button" class="btn" id="hitOk"${n ? '' : ' disabled'}>${n > 1 ? `Stop these ${n} cards` : 'Stop this card'}</button><button type="button" class="btn ghost" id="hitNone"${n ? ' disabled' : ''}>It stops none of them</button></div></div>`;
  $$('[data-hit]', el).forEach(b => { b.onclick = () => { const k = +b.dataset.hit; w.plan.hit = w.plan.hit.includes(k) ? w.plan.hit.filter(x => x !== k) : [...w.plan.hit, k]; sfx('stamp', { pitch: 0.8 }); C.save(); stamps(C); const q = $(`[data-hit="${k}"]`, el); if (q) q.focus({ preventScroll: true }); }; });
  $('#hitOk', el).onclick = $('#hitNone', el).onclick = async () => { w.plan.stamped = true; sfx('paper'); const v = await stepCall(C, 'hit'); if (C.R !== R) return;
    if (v) { w.plan.toldOk = !v.left && !v.all; w.plan.told = v.left ? (w.plan.hit.length ? 'That\'s not all of it. Something else on this plan can\'t go ahead either.' : 'Read your cards again. Something on this plan can\'t go ahead as written.') : v.all ? 'That\'s the whole plan stopped. Is there really nothing on it we could start on Monday?' : v.real ? 'Those are the ones. So what do we do instead?' : w.plan.hit.length ? 'All right, that waits. So what do we do instead?' : 'All right, nothing stops. So what has to change?'; sfx(w.plan.toldOk ? 'success' : 'alert'); }
    C.save(); stamps(C); kanban(C); scrollTo($('#re', C.main), 'start'); };
}
// The re-plan's own list: how many stopped cards still read as they did, and what is left to do after that.
function todo(C) {
  const el = $('#todo', C.main); if (!el) return; const R = C.R, w = workOf(R), n = (w.plan.hit || []).length, u = undone(R, w).length;
  const t = `${n ? (u ? `${n - u} of ${n} stopped card${n > 1 ? 's' : ''} changed. Rewrite ${n > 1 ? 'each one' : 'it'}, or move it out of Now.` : `${n > 1 ? `All ${n} stopped cards are` : 'The stopped card is'} changed.`) : 'Change whatever the news changes.'} ${u ? 'Then check' : 'Check'} that the slice and its test still hold, and lock the plan.`; if (el.textContent !== t) el.textContent = t;
}
// The letter closes onto the news and its question, not onto the card you were typing in further down.
export function showStop(C) { const h = $('#stopH', C.main); if (!h) return ''; try { h.focus({ preventScroll: true }); } catch (e) { /* ignore */ } scrollTo($('#re', C.main), 'start'); return 'moved'; }

/* ---- an extra ask, just before the plan locks ---- */
export function showPush(C) {
  const sp = C.sc.scope_push, p = person(C.sc, sp.from), R = C.R, w = workOf(R), m = w.plan.move, pl = R.plan, t0 = Date.now(); const L = planLoad(R, w); sfx('alert'); C.speaker(sp.from, 'new_fact');
  C.overlay(`<div class="frame letter pl-push" role="dialog" aria-modal="true" aria-label="${esc(p.name)} has one more ask" style="max-width:600px;max-height:calc(90 * var(--vh));overflow:auto">
    <div class="tag">One more ask before the plan locks</div><div class="from">${C.portraitImg(sp.from, 'think')}<span><b>${esc(p.name)}</b><br>${esc(p.role)}</span></div>
    <p style="font-size:16px;margin:6px 0 10px">${esc(sp.text)}</p>
    <div class="pl-ask"><p>Does it go in the first two weeks? Your cards there use ${L.days} of ${ROOM} days.</p>${seg('Does it go in the first two weeks?', [['later', 'Not yet', 'It waits until this works'], ['trade', 'Yes, as a swap', 'Another card moves to Later'], ['in', 'Yes, as an extra', 'Nothing else moves']], m.ask)}</div><div id="outs"></div>
    <label class="l" for="pushAns">What do you say back?</label><textarea id="pushAns" rows="4"></textarea><div id="pusherr"></div>
    ${SET.testing ? '<div class="testing row"><span class="mute" style="font-size:12px">Testing:</span><button class="btn ghost sm" data-pfill="strong">Fill strong</button><button class="btn ghost sm" data-pfill="weak">Fill weak</button></div>' : ''}
    <div class="row" style="margin-top:10px"><button class="btn" id="pushSend">Answer and lock the plan</button></div></div>`, ov => {
    const ta = $('#pushAns', ov); ta.value = m.draft || ''; ta.oninput = () => { m.draft = ta.value; C.save(); }; const err = t => { $('#pusherr', ov).innerHTML = `<p class="err" role="alert">${esc(t)}</p>`; };
    const outs = () => { const l = pl.parts.map((t, k) => [t, k]).filter(([t, k]) => String(t).trim() && pl.st[k] === 'Now'); $('#outs', ov).innerHTML = m.ask === 'trade' ? `<div class="pl-out"><small>Which card moves to Later?</small>${l.map(([t, k]) => `<button type="button" data-out="${k}" aria-pressed="${m.out === k}" class="${m.out === k ? 'on' : ''}">${esc(shortOf(t))}</button>`).join('')}</div>` : ''; $$('[data-out]', ov).forEach(b => { b.onclick = () => { m.out = +b.dataset.out; sfx('paper'); outs(); }; }); };
    bindSeg($('.stp-seg', ov), v => { m.ask = v; if (v !== 'trade') m.out = null; C.save(); outs(); }); outs();
    $$('[data-pfill]', ov).forEach(b => { b.onclick = () => { const s = b.dataset.pfill === 'strong'; ta.value = !s ? sp.weak_answers[0].text : sp.take_it ? sp.take_it.good_yes : sp.good_hold; m.draft = ta.value; m.ask = s && !sp.take_it ? 'later' : 'in'; m.out = null; $$('.stp-seg button', ov).forEach(x => x.classList.toggle('on', x.dataset.v === m.ask)); outs(); }; });
    $('#pushSend', ov).onclick = () => {
      const a = ta.value.trim(); if (!m.ask) { err('First say whether it goes in the first two weeks.'); return; } if (m.ask === 'trade' && m.out === null) { err('Pick the card that moves to Later.'); return; }
      if (words(a) < 3) { err(`Answer ${firstName(p.name)} in at least a sentence.`); try { ta.focus(); } catch (e) { /* ignore */ } return; }
      if (m.ask === 'trade') pl.st[m.out] = 'Later'; R.push = { ans: a, secs: Math.round((Date.now() - t0) / 1000) }; m.draft = ''; C.save(); C.closeOverlay(); C.speaker(sp.from, 'idle'); sfx('paper'); S.lockPlan(C);
    };
  });
}
function lock(C) {
  const R = C.R, w = workOf(R); w.done.plan = true;
  if (R.curve === 2 && !w.plan.stamped && R.replanSecs === null) { C.toast('First, mark what the news stops.'); showStop(C); sfx('fail'); return; }
  if (planParts(R) >= 2 && full(R.plan.slice) && !lockAsIs(C, needs(C))) return;
  S.lockPlan(C);
}
