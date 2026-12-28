// Learning Center (round owner, DOM only): the lesson list, one lesson at a time with its check, the guided first
// engagement with Sam, the coach card inside a guided round, the first-launch offer, and lesson links for the debrief.
// Opened with C.learn(id) from the city's Learning Center door (bus hud:learn), the game menu, the settings sheet and
// the calm list.
import './learn.css';
import { esc } from '../core/text.js';
import { SET } from '../core/settings.js';
import { PRO } from '../core/progress.js';
import { getScenario } from '../core/scenarios.js';
import { LESSONS, lessonOf, LEARN, markRead, answerCheck, clearCheck, revealCheck, setGuide, progressLine } from '../core/lessons.js';
import { freshOrder, isOrder } from '../core/shuffle.js';
import { coachFor, GUIDE_SID } from '../core/coach.js';
import { kindOf } from '../core/drills.js';
import { $, $$, sfx, fx, offerCard } from './dom.js';
import { startDrill } from './career.js';
import { benchOf } from '../core/bench.js';
import { bindBench, ICON } from './bench.js';
import { icon } from '../ui/ui.js';

const guideCo = () => getScenario(GUIDE_SID);
// Each lesson check shows its options in a fresh order every time it is asked (opened unanswered, or tried again), and
// keeps that order while the answer is on screen. Buttons keep the option's own index as data-o.
const ORDER = {};
function checkOrder(l, ans) {
  const n = l.check.options.length;
  if (!ans || !isOrder(ORDER[l.id], n)) ORDER[l.id] = freshOrder(n, ORDER[l.id]);
  return ORDER[l.id];
}
const tick = id => LEARN.did[id] && LEARN.check[id]?.ok ? 'Done' : LEARN.did[id] ? 'Tried it' : LEARN.check[id] ? (LEARN.check[id].ok ? 'Check passed' : 'Check missed') : LEARN.read[id] ? 'Read' : 'New';

/* ---------- the Learning Center sheet ---------- */
// stay: a redraw of the lesson already open (its check was answered), so the bench and the place on the page stay put.
export function openLearn(C, id, stay) {
  const l = id && lessonOf(id);
  if (l) markRead(l.id);
  C.openSheet('learn', 'Learning Center', l ? lessonHTML(C, l) : listHTML(C), pane => (l ? bindLesson(C, l, pane, !stay) : bindList(C, pane)));
  const pane = typeof document !== 'undefined' && document.querySelector('.rd-sheet .pane'); if (pane && !stay) pane.scrollTop = 0;
}
function guideCard(C) {
  const co = guideCo(); if (!co) return '';
  const inGuide = C.R && C.R.guided;
  return `<div class="lc-card lc-guide"><div><div class="lc-tag">Guided engagement</div><b class="lc-h">Play one round with Sam beside you</b>
    <p class="sm">Sam, a senior FDE, walks you through ${esc(co.company)} step by step: which question to ask next and why, then the problem card, plan, design and debrief. It is practice, so it does not change your tier.</p></div>
    ${inGuide ? '<p class="sm mute">You are in the guided round now. Close this to carry on.</p>' : `<button class="btn" id="lcGuide">${LEARN.guide === 'done' ? 'Play the guided round again' : 'Start the guided round'}</button>`}</div>`;
}
function listHTML(C) {
  return `<div class="lc">${guideCard(C)}
    <h2>Lessons <span class="mute sm">${esc(progressLine())}</span></h2>
    <p class="sm mute">A few minutes each. You do something first, then read as much as you want. Nothing here is scored.</p>
    <div class="lc-list">${LESSONS.map((l, k) => { const w = benchOf(l.id), ok = LEARN.check[l.id]?.ok; return `<button class="lc-item" data-l="${l.id}"><span class="lc-n">${w ? icon(ICON[w.kind]) : k + 1}</span><span><b>${esc(l.title)}</b><br><span class="sm mute">${w ? `<em>${esc(w.verb)}.</em> ` : ''}${esc(l.short)}</span></span><span class="lc-st ${ok ? 'ok' : LEARN.read[l.id] ? 'read' : ''}">${tick(l.id)}</span></button>`; }).join('')}</div>
    <p class="foot">Written for this game from public descriptions of forward deployed engineer interviews. Companies in the examples are made up.</p></div>`;
}
function bindList(C, pane) {
  $$('[data-l]', pane).forEach(b => b.onclick = () => { sfx('paper'); openLearn(C, b.dataset.l); });
  bindGuide(C, pane);
}
function bindGuide(C, pane) {
  const g = $('#lcGuide', pane); if (!g) return;
  let armed = false;
  g.onclick = () => {
    const saved = C.R && !C.R.guided ? { sc: C.sc } : (!C.R && C.savedRound());
    if (saved && !(saved.R && saved.R.guided) && !armed) { armed = true; g.textContent = `Click again to drop your round at ${saved.sc.company}`; g.classList.add('danger'); return; }
    startGuided(C);
  };
}
function lessonHTML(C, l) {
  const k = LESSONS.indexOf(l), next = LESSONS[k + 1], ans = LEARN.check[l.id], dk = l.drill && kindOf(l.drill);
  return `<div class="lc"><div class="lc-top"><button class="btn ghost sm" id="lcBack">All lessons</button>
    <div><div class="lc-tag">Lesson ${k + 1} of ${LESSONS.length}</div><h2 class="lc-title">${esc(l.title)}</h2><p class="sm mute">${esc(l.short)}</p></div></div>
    ${benchOf(l.id) ? '<div id="lcBench"></div>' : ''}
    <details class="lc-read"${benchOf(l.id) ? '' : ' open'}><summary>The short version<small>${l.tips.length} tips and an example</small></summary>
    <ul class="lc-tips">${l.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
    <p class="sm">${esc(l.example.setup)}</p>
      <div class="lc-ex weak"><span class="lc-tag">Weak</span>${esc(l.example.weak)}</div>
      <div class="lc-ex strong"><span class="lc-tag">Strong</span>${esc(l.example.strong)}</div>
      <p class="sm mute">${esc(l.example.why)}</p>
    <p class="sm"><b>Common mistake.</b> ${esc(l.mistake)}</p></details>
    <h2>Check yourself</h2><div class="lc-card" id="lcCheck"><p>${esc(l.check.q)}</p>
      <div class="lc-opts">${checkOrder(l, ans).map(i => `<button class="lc-opt${ans ? (i === l.check.correct && (ans.ok || ans.shown) ? ' right' : i === ans.k ? ' pick' : '') : ''}" data-o="${i}"${ans ? ' disabled' : ''}>${esc(l.check.options[i])}</button>`).join('')}</div>
      ${!ans ? '' : ans.ok || ans.shown ? `<p class="lc-why ${ans.ok ? 'ok' : 'no'}">${ans.ok ? 'Right.' : 'Not quite.'} ${esc(l.check.why)}</p><button class="btn ghost sm" id="lcRetry">Try it again</button>`
        : `<p class="lc-why no">Not quite. Have another go, or see the answer.</p><div class="row"><button class="btn ghost sm" id="lcRetry">Try it again</button><button class="btn ghost sm" id="lcShow">Show the answer</button></div>`}</div>
    ${dk ? `<div class="lc-card"><div class="lc-tag">Practice it</div><p class="sm"><b>${esc(dk.label)} drill:</b> ${esc(dk.blurb)}</p><button class="btn ghost sm" id="lcDrill">Start a 5-minute drill</button></div>` : ''}
    <div class="row" style="margin-top:12px">${next ? `<button class="btn" id="lcNext">Next: ${esc(next.title)}</button>` : ''}<button class="btn ghost" id="lcBack2">All lessons</button></div>
    ${!C.R && LEARN.guide !== 'done' ? `<p class="sm mute" style="margin-top:10px">Ready to try it? <button class="btn ghost sm" id="lcGuide">Start the guided round</button></p>` : ''}</div>`;
}
function bindLesson(C, l, pane, fresh) {
  bindBench(C, l, pane, fresh);
  const back = () => { sfx('click'); openLearn(C); };
  $('#lcBack', pane).onclick = back; $('#lcBack2', pane).onclick = back;
  $$('[data-o]', pane).forEach(b => b.onclick = () => { const r = answerCheck(l.id, +b.dataset.o); if (!r) return; sfx(r.ok ? 'success' : 'fail'); if (r.ok) fx('confetti'); openLearn(C, l.id, true); });
  const rt = $('#lcRetry', pane); if (rt) rt.onclick = () => { clearCheck(l.id); sfx('click'); openLearn(C, l.id, true); };
  const sh = $('#lcShow', pane); if (sh) sh.onclick = () => { revealCheck(l.id); sfx('paper'); openLearn(C, l.id, true); };
  const n = $('#lcNext', pane); if (n) n.onclick = () => { sfx('paper'); openLearn(C, LESSONS[LESSONS.indexOf(l) + 1].id); };
  const d = $('#lcDrill', pane); if (d) d.onclick = () => startDrill(C, l.drill);
  bindGuide(C, pane);
}

/* ---------- the guided round ---------- */
export function startGuided(C) {
  const sc = guideCo(); if (!sc) return;
  C.closeSheet(true); C.closeOverlay();
  $$('.rd-guide-pill', C.root).forEach(e => e.closest('.rd-float')?.remove());
  if (C.R && !C.R.guided) { C.save(true); C.R = null; } // your own round waits; only an older guided one is replaced
  for (const x of C.engagements()) if (x.guided) C.dropRound(x.id);
  C.R = null; setGuide('started');
  C.startRound(sc.id, true, true);
}

// Sam's card inside a guided round. Discovery shows it under the conversation; other screens show it on top.
export function mountCoach(C) {
  const R = C.R, sc = C.sc; if (!R || !R.guided || !C.main) return;
  const c = coachFor(sc, R); if (!c) return;
  const wrap = $('.wrap', C.main) || C.main;
  const box = document.createElement('div'); box.className = 'frame coach' + (R.coachOff ? ' off' : ''); box.id = 'coach';
  const sg = c.suggest;
  box.innerHTML = `<div class="coach-h"><img class="por" src="${C.portrait('teammate', 'talk')}" alt="Sam Reyes"><div><div class="tag">Sam, your guide</div><b>${esc(c.title || 'Sam')}</b></div>
      <button class="btn ghost sm" id="coachT" aria-expanded="${!R.coachOff}">${R.coachOff ? 'Show tips' : 'Hide'}</button></div>
    ${R.coachOff ? '' : `${c.say.map(s => `<p class="sm">${esc(s)}</p>`).join('')}
    ${c.list.length ? `<ul class="coach-list">${c.list.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
    ${sg ? `<div class="coach-sg"><div class="tag">Try asking ${esc(sg.name)}, ${esc(sg.role)}</div><p class="say" style="min-height:0">“${esc(sg.q)}”</p><p class="sm mute">Why: ${esc(sg.why)}</p>
      <div class="row"><button class="btn sm" id="coachUse">Use this question</button><span class="sm mute">or write your own in your words</span></div></div>` : ''}
    ${c.lessons.length ? `<div class="row coach-ls">${c.lessons.map(id => `<button class="btn ghost sm" data-lesson="${id}">Lesson: ${esc(lessonOf(id).title)}</button>`).join('')}</div>` : ''}`}`;
  if (R.scr === 'discovery') {
    wrap.appendChild(box);
    // The card sits under the conversation; a slim bar above it holds the suggestion, so the question, the answer and
    // the box you type in are all on screen at once.
    if (!R.coachOff && sg) {
      const peek = document.createElement('div'); peek.className = 'coach-peek'; peek.id = 'coachPeek';
      peek.innerHTML = `<span class="cp-t"><b>Sam: try asking ${esc(sg.name)}</b> “${esc(sg.q)}”</span><button type="button" class="btn sm" id="peekUse">Use this</button><button type="button" class="cp-why" id="peekWhy">Why?</button>`;
      wrap.insertBefore(peek, wrap.firstChild);
      $('#peekWhy', peek).onclick = () => { sfx('click'); try { box.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) { box.scrollIntoView(); } };
    }
  } else wrap.insertBefore(box, wrap.firstChild);
  $('#coachT', box).onclick = () => { R.coachOff = !R.coachOff; sfx('click'); C.save(); C.render(); };
  $$('[data-lesson]', box).forEach(b => b.onclick = () => { sfx('paper'); openLearn(C, b.dataset.lesson); });
  // Puts the suggestion in the question box, picking its person first; the player reads it and presses Ask.
  const use = () => {
    if (R.with !== sg.who) C.pickPerson(sg.who);
    R.draft = sg.q; C.save();
    const q = $('#q', C.main); if (q) { q.value = sg.q; try { q.scrollIntoView({ block: 'nearest' }); q.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
    sfx('click');
  };
  if (sg) ['#coachUse', '#peekUse'].forEach(id => { const b = $(id, wrap); if (b) b.onclick = use; });
}

/* ---------- first launch ---------- */
export function offerGuide(C) {
  if (LEARN.guide || PRO.hist.length || C.R || C.savedRound() || !guideCo()) return false;
  setGuide('offered');
  if (SET.look === 'calm') return true; // the calm list shows its own card
  const host = document.createElement('div'); host.className = 'rd rd-float';
  host.innerHTML = offerCard({ img: C.portrait('teammate', 'happy'), cls: 'rd-guide-pill', label: 'A guided first round', title: 'New here?', yes: 'Walk me through it', no: "I'll explore",
    text: 'Sam, a senior FDE, can walk you through your first engagement step by step.' });
  C.root.appendChild(host);
  $('[data-a="go"]', host).onclick = () => { host.remove(); startGuided(C); };
  $('[data-a="x"]', host).onclick = () => { host.remove(); setGuide('skipped'); C.toast('The Learning Center is on the plaza, and in the menu.'); };
  return true;
}
// The calm list's version of the offer.
export function calmGuideHTML() {
  if (!(LEARN.guide === 'offered' || LEARN.guide == null) || PRO.hist.length || !guideCo()) return '';
  return `<div class="frame resume"><div class="tag">New here?</div><p style="margin:4px 0 8px">Sam, a senior FDE, can walk you through your first engagement step by step.</p><div class="row"><button class="btn" id="calmGuide">Walk me through it</button><button class="btn ghost" id="calmLearn">Learning Center</button></div></div>`;
}
