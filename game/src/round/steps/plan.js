// The plan step: mark where the first slice sits in the customer's own work, size and place cards on a two week board,
// stamp what a surprise stops, and answer an extra ask by moving cards. Logic: core/steps/planread.js.
import { uiK } from '../../ui/scale.js';
import { SET, calmMotion } from '../../core/settings.js';
import { person, shiftsFor, cardEdits, curveOn, planParts } from '../../core/round-state.js';
import { firstName, words } from '../../core/text.js';
import { workOf } from '../../core/steps/work.js';
import { SIZES, ROOM, todaySeen, planLoad, span } from '../../core/steps/planread.js';
import { line, stepCall, bindSeg, seg, face, nameOf, scrollTo, grow, $, $$, sfx, esc } from './ui.js';
import * as S from '../screens.js';
import { kitNote } from '../sidekit.js';

const COLS = [['Now', 'First two weeks'], ['Blocked', 'Waiting on somebody'], ['Later', 'After it works']], WHO = { staff: 'Their team', system: 'A system', outside: 'Someone outside', rules: 'Rules', model: 'A model' };
export function scrPlan(C) {
  const sc = C.sc, R = C.R, pl = R.plan, w = workOf(R), cb = sc.curveball, fnews = shiftsFor(sc, R, ['framing']), edits = cardEdits(R);
  const news = fnews.map(x => S.memo(C, x)).join('') + (fnews.length ? `<div class="row" style="margin:2px 0 10px;align-items:center;gap:8px"><button class="btn ghost sm" id="editCard">Update the problem card</button>${edits ? '<span class="mute" style="font-size:13px">Card updated after the news.</span>' : ''}</div>` : '');
  const re = R.curve && R.replanSecs === null;
  C.main.innerHTML = `<div class="wrap stp-wide">${S.calmReact(C, 'problem')}${news}<div class="card stp" id="card"><div class="stp-head"><div class="tag"${re ? ' style="color:var(--red)"' : ''}>${re ? `Re-plan: ${esc(cb.from.name)} changed the rules` : 'Plan · about 8 minutes'}</div><h1>What ships first?</h1></div>
    ${R.curve ? `<div class="memo"><div class="from">${esc(cb.from.name)}, ${esc(cb.from.role)}${cb.from.source ? ` · passing on: ${esc(cb.from.source)}` : ''}</div>${esc(cb.text)}${cb.from.aside ? `<div class="mute" style="font-style:italic;margin-top:4px">“${esc(cb.from.aside)}”</div>` : ''}</div>` : ''}
    ${kitNote(re ? 'curve' : 'plan', C)}<div id="today"></div>
    <div class="pl-say">${S.fieldHTML(pl, 'slice', 'In one sentence, the first slice', '', 2)}</div>
    <div id="stamps"></div><div id="kan"></div>
    <div class="pl-say">${S.fieldHTML(pl, 'exit', 'You keep going if', '', 2)}</div>
    <div id="perr"></div>${S.testingRow(C)}
    ${SET.testing && !R.curve && curveOn(sc, SET) ? '<button class="btn ghost sm" id="fireC" style="margin-top:6px">Testing: fire the curveball now</button>' : ''}</div></div>`;
  w.done.plan = w.done.plan || pl.parts.some(p => String(p).trim());
  S.bindFields(C, pl, () => { w.done.plan = true; }); $$('.pl-say textarea', C.main).forEach(grow); S.bindFill(C, k => fillPlan(C, k));
  const fc = $('#fireC', C.main); if (fc) fc.onclick = () => S.fireCurve(C); const ec = $('#editCard', C.main); if (ec) ec.onclick = () => S.editCard(C);
  today(C); kanban(C); stamps(C);
  S.queueNews(C, shiftsFor(sc, R, ['framing'])); if (R.curve === 1) S.queueCurve(C); if (planParts(R) >= 2) setTimeout(() => S.maybeCurve(C), 0);
  C.dock([{ label: 'Lock the plan', fn: () => lock(C) }, { label: 'Notebook', ghost: true, fn: () => C.notebook() }]);
}
export function fillPlan(C, k) {
  const sc = C.sc, pl = C.R.plan, w = workOf(C.R), s = sc.samples.plan, T = todaySeen(sc, C.R);
  if (k === 'strong') { pl.parts = [...s.parts, '', '', '', '', ''].slice(0, 5); pl.st = [...s.st, 'Now', 'Now', 'Now', 'Now', 'Now'].slice(0, 5); pl.slice = s.slice; pl.exit = s.exit; w.plan.size = pl.parts.map((p, i) => (p ? (pl.st[i] === 'Now' ? 3 : 5) : null)); const c = sc.steps && sc.steps.slice && sc.steps.slice.core; if (c) { w.plan.from = c[0]; w.plan.to = c[c.length - 1]; } }
  else { pl.parts = ['Build the full solution', 'Launch to everyone', '', '', '']; pl.st = ['Now', 'Now', 'Now', 'Now', 'Now']; pl.slice = 'Everything at once'; pl.exit = 'It works'; w.plan.size = [5, 5, null, null, null]; if (T.length) { w.plan.from = T[0].id; w.plan.to = T[T.length - 1].id; } }
  w.plan.wait = []; w.done.plan = true;
}

/* ---- their work today ---- */
function today(C) {
  const el = $('#today', C.main), R = C.R, w = workOf(R), T = todaySeen(C.sc, R); if (!el || !T.length) return; const on = span(C.sc, w), one = w.plan.from && !w.plan.to;
  el.innerHTML = `<div class="pl-th"><h2>How the work goes today</h2><span>${one ? 'Now click where it stops.' : on.length ? `Your first slice touches ${on.length} of ${T.length} steps. Click to start again.` : 'Click the step where your first slice starts, then where it stops.'}</span></div>
    <ol class="pl-today">${T.map((t, k) => { const i = on.includes(t.id), a = i && on[0] === t.id, z = i && on[on.length - 1] === t.id; return `<li><button type="button" class="pl-st w-${t.who}${i || w.plan.from === t.id ? ' on' : ''}${a ? ' a' : ''}${z ? ' z' : ''}${t.t ? '' : ' gap'}" data-t="${t.id}" aria-pressed="${i}"><small>${esc(WHO[t.who] || t.who)}</small><b>${esc(t.t || 'Nobody has told you what happens here')}</b>${t.note ? `<em>${esc(t.note)}</em>` : ''}</button></li>`; }).join('')}</ol>`;
  $$('[data-t]', el).forEach(b => { b.onclick = () => { const id = b.dataset.t; if (!w.plan.from || w.plan.to) { w.plan.from = id; w.plan.to = null; sfx('click'); } else { w.plan.to = id; sfx('stamp', { pitch: 1.2 }); } w.done.plan = true; C.save(); today(C); const q = $(`[data-t="${id}"]`, el); if (q) q.focus({ preventScroll: true }); }; });
}

/* ---- the board ---- */
const shortOf = t => { const s = String(t || '').trim(); return s.length > 34 ? s.slice(0, 32).replace(/\s+\S*$/, '') + '…' : s; };
function kanban(C, focus) {
  const el = $('#kan', C.main), R = C.R, pl = R.plan, w = workOf(R); if (!el) return; if (!w.shown || !w.shown.length) w.shown = [0, 1]; const show = pl.parts.map((p, k) => String(p).trim() || w.shown.includes(k)), free = show.indexOf(false), L = planLoad(R, w);
  const waits = k => { const v = w.plan.wait[k] || '', o = [['', 'Nothing'], ...C.sc.cast.map(c => [`who:${c.id}`, firstName(c.name)]), ...pl.parts.map((p, j) => (j !== k && String(p).trim() ? [`part:${j}`, `"${shortOf(p)}"`] : null)).filter(Boolean)]; return `<label class="pl-w">Waits on <select data-w="${k}" aria-label="Card ${k + 1} waits on">${o.map(([a, t]) => `<option value="${esc(a)}"${a === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`; };
  const card = k => { const st = pl.st[k], hit = (w.plan.hit || []).includes(k), stuck = L.stuck.some(x => x.k === k), i = COLS.findIndex(c => c[0] === st); return `<div class="part pl-c${hit ? ' hit' : ''}${stuck ? ' stuck' : ''}" data-card="${k}"><i class="pl-g" data-g="${k}" title="Drag to another column" aria-hidden="true"></i><label class="sr" for="pp${k}">Plan part ${k + 1}</label><textarea id="pp${k}" data-p="${k}" rows="2" maxlength="220" placeholder="A piece of work that leaves something behind">${esc(pl.parts[k])}</textarea>
      <div class="pl-m">${seg(`Size of card ${k + 1}`, SIZES.map(([v, t]) => [v, t]), w.plan.size[k], `data-size="${k}"`)}<span class="pl-mv">${i > 0 ? `<button type="button" data-to="${COLS[i - 1][0]}" data-s="${k}" aria-label="Move to ${COLS[i - 1][0]}">&lsaquo; ${COLS[i - 1][0]}</button>` : ''}${i < 2 ? `<button type="button" data-to="${COLS[i + 1][0]}" data-s="${k}" aria-label="Move to ${COLS[i + 1][0]}">${COLS[i + 1][0]} &rsaquo;</button>` : ''}</span></div>${waits(k)}${stuck ? '<p class="pl-warn">Waits on a card that isn\'t in the first two weeks.</p>' : ''}</div>`; };
  el.innerHTML = `<div class="pl-k">${COLS.map(([c, sub]) => `<section class="pl-col k-${c}" data-col="${c}" aria-label="${c}"><header><b>${c}</b><small>${sub}</small></header>${c === 'Now' ? '<div id="load"></div>' : ''}${pl.parts.map((p, k) => (show[k] && pl.st[k] === c ? card(k) : '')).join('')}${free >= 0 ? `<button type="button" class="pl-add" data-add="${c}">Add a card</button>` : ''}</section>`).join('')}</div>`;
  load(C); const done = () => { w.done.plan = true; C.save(); };
  $$('[data-p]', el).forEach(t => { grow(t); t.oninput = () => { pl.parts[+t.dataset.p] = t.value; done(); load(C); S.maybeCurve(C); }; });
  $$('[data-size]', el).forEach(s => bindSeg(s, v => { w.plan.size[+s.dataset.size] = v; done(); load(C); }));
  $$('[data-w]', el).forEach(s => { s.onchange = () => { w.plan.wait[+s.dataset.w] = s.value; sfx('click'); done(); kanban(C); }; });
  $$('[data-to]', el).forEach(b => { b.onclick = () => move(C, +b.dataset.s, b.dataset.to); });
  $$('[data-add]', el).forEach(b => { b.onclick = () => { w.shown = [...new Set([...w.shown, free])]; pl.st[free] = b.dataset.add; sfx('paper'); done(); kanban(C, `#pp${free}`); }; });
  $$('[data-g]', el).forEach(g => { g.onpointerdown = q => { if (q.button) return; q.preventDefault(); const c = g.closest('.pl-c'), k = +g.dataset.g, x0 = q.clientX, y0 = q.clientY; let over = null; try { g.setPointerCapture(q.pointerId); } catch (z) { /* ignore */ } c.classList.add('drag');
    g.onpointermove = m => { c.style.transform = `translate(${(m.clientX - x0) / uiK()}px, ${(m.clientY - y0) / uiK()}px) rotate(1.2deg)`; c.style.pointerEvents = 'none'; const u = document.elementFromPoint(m.clientX, m.clientY); over = u && u.closest('.pl-col'); $$('.pl-col', el).forEach(z => z.classList.toggle('aim', z === over)); };
    g.onpointerup = g.onpointercancel = () => { g.onpointermove = null; c.classList.remove('drag'); c.style.transform = ''; c.style.pointerEvents = ''; if (over && over.dataset.col !== pl.st[k]) move(C, k, over.dataset.col); else $$('.pl-col', el).forEach(z => z.classList.remove('aim')); }; }; });
  if (focus) { const f = $(focus, el); if (f) { try { f.focus({ preventScroll: false }); } catch (e) { /* ignore */ } } }
}
function move(C, k, to) { const R = C.R, w = workOf(R); R.plan.st[k] = to; w.done.plan = true; if (!String(R.plan.parts[k]).trim()) { w.shown = [...new Set([...(w.shown || []), k])]; } sfx('paper'); C.save(); kanban(C, `[data-s="${k}"]`); const c = $(`[data-card="${k}"]`, C.main); if (c && !calmMotion()) c.classList.add('land'); }
// How full the first two weeks are: a bar that runs over its own edge.
function load(C) {
  const el = $('#load', C.main); if (!el) return; const L = planLoad(C.R, workOf(C.R)), pc = v => Math.min(100, 100 * v / (ROOM * 1.5));
  el.innerHTML = `<div class="pl-l${L.over ? ' over' : ''}" role="img" aria-label="${L.days} days of work, room for ${ROOM}"><i style="width:${pc(Math.min(L.days, ROOM))}%"></i>${L.over ? `<i class="x" style="left:${pc(ROOM)}%;width:${pc(L.over)}%"></i>` : ''}<u style="left:${pc(ROOM)}%"></u></div><p>${!L.now.length ? 'Nothing starts yet.' : `${L.days} of ${ROOM} days${L.unsized ? `, ${L.unsized} not sized` : ''}${L.over ? `. The first result slips to week ${L.week}.` : ''}`}</p>`;
}

/* ---- the surprise: what does it stop? ---- */
function stamps(C) {
  const el = $('#stamps', C.main), R = C.R, w = workOf(R); if (!el) return; if (!R.curve || R.curve === 1 || R.replanSecs !== null) { el.innerHTML = ''; return; } const was = (R.planBefore || R.plan).parts.map((t, k) => [String(t).trim(), k]).filter(x => x[0]);
  if (w.plan.stamped) { const id = person(C.sc, 'curve').id; el.innerHTML = w.plan.told ? line(C, id, w.plan.told, w.plan.toldOk ? 'happy' : 'worried') : ''; return; } w.plan.hit = w.plan.hit || [];
  el.innerHTML = `<div class="pl-stop"><h2>What does this stop?</h2><p>Stamp every card that can't go ahead as written.</p><div>${was.map(([t, k]) => `<button type="button" class="pl-sc${w.plan.hit.includes(k) ? ' on' : ''}" data-hit="${k}" aria-pressed="${w.plan.hit.includes(k)}">${esc(t)}<i>STOPPED</i></button>`).join('')}</div><button type="button" class="btn" id="hitOk">${w.plan.hit.length ? 'Stop these' : 'It stops none of them'}</button></div>`;
  $$('[data-hit]', el).forEach(b => { b.onclick = () => { const k = +b.dataset.hit; w.plan.hit = w.plan.hit.includes(k) ? w.plan.hit.filter(x => x !== k) : [...w.plan.hit, k]; sfx('stamp', { pitch: 0.8 }); C.save(); stamps(C); const q = $(`[data-hit="${k}"]`, el); if (q) q.focus({ preventScroll: true }); }; });
  $('#hitOk', el).onclick = async () => { w.plan.stamped = true; sfx('paper'); const v = await stepCall(C, 'hit'); if (C.R !== R) return;
    if (v) { w.plan.toldOk = !v.left && !v.all; w.plan.told = v.left ? (w.plan.hit.length ? 'That\'s not all of it. Something else on this plan can\'t go ahead either.' : 'Read your cards again. Something on this plan can\'t go ahead as written.') : v.all ? 'That\'s the whole plan stopped. Is there really nothing on it we could start on Monday?' : v.real ? 'Those are the ones. So what do we do instead?' : w.plan.hit.length ? 'All right, that waits. So what do we do instead?' : 'All right, nothing stops. So what has to change?'; sfx(w.plan.toldOk ? 'success' : 'alert'); }
    C.save(); stamps(C); kanban(C); scrollTo($('#stamps', C.main), 'start'); };
}

/* ---- an extra ask, just before the plan locks ---- */
export function showPush(C) {
  const sp = C.sc.scope_push, p = person(C.sc, sp.from), R = C.R, w = workOf(R), m = w.plan.move, pl = R.plan, t0 = Date.now(); sfx('alert'); C.speaker(sp.from, 'new_fact');
  C.overlay(`<div class="frame letter pl-push" role="dialog" aria-modal="true" aria-label="${esc(p.name)} has one more ask" style="max-width:600px;max-height:calc(90 * var(--vh));overflow:auto">
    <div class="tag">Before you lock the plan</div><div class="from">${C.portraitImg(sp.from, 'think')}<span><b>${esc(p.name)}</b><br>${esc(p.role)}</span></div>
    <p style="font-size:16px;margin:6px 0 10px">${esc(sp.text)}</p>
    <div class="pl-ask">${seg('Where does the ask go?', [['later', 'After it works'], ['trade', 'In, and something comes out'], ['in', 'In, on top']], m.ask)}</div><div id="outs"></div>
    <label class="l" for="pushAns">What do you say back?</label><textarea id="pushAns" rows="4"></textarea><div id="pusherr"></div>
    ${SET.testing ? '<div class="testing row"><span class="mute" style="font-size:12px">Testing:</span><button class="btn ghost sm" data-pfill="strong">Fill strong</button><button class="btn ghost sm" data-pfill="weak">Fill weak</button></div>' : ''}
    <div class="row" style="margin-top:10px"><button class="btn" id="pushSend">Answer and lock the plan</button></div></div>`, ov => {
    const ta = $('#pushAns', ov); ta.value = m.draft || ''; ta.oninput = () => { m.draft = ta.value; C.save(); }; const err = t => { $('#pusherr', ov).innerHTML = `<p class="err" role="alert">${esc(t)}</p>`; };
    const outs = () => { const l = pl.parts.map((t, k) => [t, k]).filter(([t, k]) => String(t).trim() && pl.st[k] === 'Now'); $('#outs', ov).innerHTML = m.ask === 'trade' ? `<div class="pl-out"><small>What comes out?</small>${l.map(([t, k]) => `<button type="button" data-out="${k}" aria-pressed="${m.out === k}" class="${m.out === k ? 'on' : ''}">${esc(shortOf(t))}</button>`).join('')}</div>` : ''; $$('[data-out]', ov).forEach(b => { b.onclick = () => { m.out = +b.dataset.out; sfx('paper'); outs(); }; }); };
    bindSeg($('.stp-seg', ov), v => { m.ask = v; if (v !== 'trade') m.out = null; C.save(); outs(); }); outs();
    $$('[data-pfill]', ov).forEach(b => { b.onclick = () => { const s = b.dataset.pfill === 'strong'; ta.value = !s ? sp.weak_answers[0].text : sp.take_it ? sp.take_it.good_yes : sp.good_hold; m.draft = ta.value; m.ask = s && !sp.take_it ? 'later' : 'in'; m.out = null; $$('.stp-seg button', ov).forEach(x => x.classList.toggle('on', x.dataset.v === m.ask)); outs(); }; });
    $('#pushSend', ov).onclick = () => {
      const a = ta.value.trim(); if (!m.ask) { err('Say where the ask goes first.'); return; } if (m.ask === 'trade' && m.out === null) { err('Pick what comes out.'); return; }
      if (words(a) < 3) { err(`Answer ${firstName(p.name)} in at least a sentence.`); try { ta.focus(); } catch (e) { /* ignore */ } return; }
      if (m.ask === 'trade') pl.st[m.out] = 'Later'; R.push = { ans: a, secs: Math.round((Date.now() - t0) / 1000) }; m.draft = ''; C.save(); C.closeOverlay(); C.speaker(sp.from, 'idle'); sfx('paper'); S.lockPlan(C);
    };
  });
}
function lock(C) {
  const R = C.R, w = workOf(R); w.done.plan = true;
  if (R.curve === 2 && !w.plan.stamped && R.replanSecs === null) { C.toast('First, stamp what the news stops.'); scrollTo($('#stamps', C.main)); sfx('fail'); return; }
  S.lockPlan(C);
}
void face; void nameOf;
