// What carries a player from step to step: one line that says what you just made and what it feeds (core/joins.js), and
// Sam's bar with one tip at a time (core/coach.js). The tip belongs to the next empty part of the step, so filling the part
// is what moves it on. Sam's bar shows in the guided round, and in your very first round of your own; Hide puts it away.
import './coach.css';
import { esc } from '../core/text.js';
import { SET, calmMotion } from '../core/settings.js';
import { PRO } from '../core/progress.js';
import { lessonOf } from '../core/lessons.js';
import { coachFor, tipFor } from '../core/coach.js';
import { goLiveOn } from '../core/golive.js';
import { joinFor, stepAt } from '../core/joins.js';
import { glyph } from '../ui/ui.js';
import { $, $$, sfx } from './dom.js';
import { walking } from './floor.js';

const guided = R => !!R.guided;
// Your first round of your own gets the general tips too. No suggestions, no findings: those stay the guided round's.
export const firstRound = R => !guided(R) && !PRO.hist.length;
const coached = R => guided(R) || firstRound(R);

/* ---------- the bar ---------- */
const face = C => `<img class="por" src="${C.portrait('teammate', 'talk')}" alt="Sam">`;
const more = (C, c) => `<div class="gd-more" id="coachMore"${C.R.coachMore ? '' : ' hidden'}>${c.say.map(s => `<p>${esc(s)}</p>`).join('')}${c.list.length ? `<ul>${c.list.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
  ${c.lessons.length ? `<div class="gd-ls">${c.lessons.map(id => `<button type="button" class="btn ghost sm" data-lesson="${id}">Lesson: ${esc(lessonOf(id).title)}</button>`).join('')}</div>` : ''}</div>`;
const shut = 'Hide tips', open = 'Show tips';
function bar(C, { lead, tip, act, c, cls = '' }) {
  const off = !!C.R.coachOff;
  if (off) return `<div class="gd-tip off${cls}" id="coach"><button type="button" class="gd-t" id="coachT" aria-expanded="false">${face(C)}${open}</button></div>`;
  return `<div class="gd-tip${cls}" id="coach">${face(C)}<div class="gd-w"><b id="coachLead">${esc(lead)}</b><p id="coachTip" aria-live="polite">${esc(tip)}</p></div>
    <div class="gd-b">${act ? `<button type="button" class="btn sm" id="coachUse">${esc(act)}</button>` : ''}${c ? `<button type="button" class="gd-t" id="coachWhy" aria-expanded="${!!C.R.coachMore}" aria-controls="coachMore">${C.R.coachMore ? 'Less' : 'More'}</button>` : ''}<button type="button" class="gd-t" id="coachT" aria-expanded="true">${shut}</button></div>${c ? more(C, c) : ''}</div>`;
}
function bindBar(C, el, act) {
  const R = C.R, t = $('#coachT', el), w = $('#coachWhy', el), u = $('#coachUse', el);
  t.onclick = () => { R.coachOff = !R.coachOff; sfx('click'); C.save(); C.render(); $('#coachT', C.shell)?.focus({ preventScroll: true }); };
  if (w) w.onclick = () => { R.coachMore = !R.coachMore; sfx('click'); C.save(); $('#coachMore', el).hidden = !R.coachMore; w.textContent = R.coachMore ? 'Less' : 'More'; w.setAttribute('aria-expanded', !!R.coachMore); };
  if (u) u.onclick = act;
  $$('[data-lesson]', el).forEach(b => b.onclick = () => { sfx('paper'); C.learn(b.dataset.lesson); });
}

/* ---------- discovery ---------- */
// One thing at a time: what the last answer was worth, with the next question one press away; then why that question.
// The answer is right there on the screen, so Sam says only why it matters, in a sentence.
const brief = t => { const m = /^Good find: .*? Why it matters: ([^.!?]+[.!?])/s.exec(t); return m ? `Good find. ${m[1]}` : t; };
function talkTip(C) {
  const R = C.R, sc = C.sc, c = coachFor(sc, R), g = c.suggest, note = R.log.some(l => l.q) && c.say.length ? brief(c.say[0]) : '';
  const count = c.list[0].replace('Key facts found: ', '') + ' key facts';
  const use = () => {
    if (R.with !== g.who) C.pickPerson(g.who);
    R.draft = g.q; C.save(); sfx('click'); C.render();
    const q = $('#q', C.main); if (q) try { q.focus({ preventScroll: true }); q.setSelectionRange(q.value.length, q.value.length); } catch (e) { /* ignore */ }
  };
  if (!g) return { lead: c.title, tip: R.budget > 0 ? 'More questions earn nothing extra now. Write down what you learned.' : 'Write down what you learned. The debrief shows what you missed.', act: 'Write the problem card', fn: () => C.endDiscovery(), count };
  if (R.with === g.who && (R.draft || '').trim() === g.q) return { lead: 'Why this question', tip: `${g.why} Change the words if you like, then press Ask.`, count };
  const room = walking(C);
  if (note && !room) return { lead: 'Sam', tip: note, act: `Next question, for ${g.name}`, fn: use, count };
  const lead = `${g.first ? 'Start with' : 'Next, try'} ${g.name}${g.first ? `, ${g.role}` : ''}`;
  return room ? { lead, tip: g.first ? 'Ask about what happens today, not about AI.' : `“${g.q}”`, act: `Go to ${g.name}`, fn: use, count } : { lead, tip: `Ask: “${g.q}”`, act: 'Use this question', fn: use, count };
}

/* ---------- the line between steps ---------- */
function joinHTML(C, tail = '') {
  const R = C.R, live = goLiveOn(C.sc), back = C.backAt === R.scr, j = joinFor(C.sc, R, live), at = stepAt(R.scr, live);
  if (R.scr === 'debrief' && R.rev && !back) return ''; // the scores are the news by then
  if (!j && !back) return '';
  return `<p class="gd-join" id="join">${glyph('check')}<span>${back ? `<b>Welcome back.</b> ${at.last ? `Last done: ${esc(at.last)}. ` : ''}${j ? esc(j.feeds) : ''}` : `<b>${esc(j.made)}</b> ${esc(j.feeds)}`}</span><small>Step ${at.n} of ${at.of}</small>${tail}</p>`;
}

export function mountGuide(C) {
  C.onPart = null; const old = C.shell && $('.gd', C.shell); if (old) old.remove();
  const R = C.R; if (!R || !C.main || !C.shell || R.scr === 'judging') return;
  const disc = R.scr === 'discovery', walk = walking(C);
  if (R.scr === 'golive' && R.live && R.live.at) return; // the eight weeks are their own story once they start
  if (disc) {
    const goal = $('.fl-goal', C.main), j = joinFor(C.sc, R); if (goal && j) goal.innerHTML = `${j.made.startsWith('You flagged') ? `<b>${esc(j.made)}</b> ` : ''}${esc(j.feeds)}`;
    if (!coached(R) || (!guided(R) && (R.coachOff || R.log.some(l => l.q)))) return;
    const g = guided(R) ? talkTip(C) : { lead: 'First time out', tip: tipFor('discovery') };
    const wrap = $('.wrap', C.main); if (!wrap) return;
    wrap.insertAdjacentHTML('afterbegin', bar(C, { ...g, cls: walk ? ' walk' : ' talk' }));
    const el = $('#coach', wrap); if (g.count && !R.coachOff) $('#coachLead', el).insertAdjacentHTML('beforeend', `<small>${esc(g.count)}</small>`);
    if (goal && !R.coachOff) goal.remove(); // Sam's bar says it
    bindBar(C, el, g.fn); return;
  }
  if (walk) return;
  const box = document.createElement('div'); box.className = 'gd';
  const c = guided(R) ? coachFor(C.sc, R) : null, tip = coached(R) && !(R.scr === 'review' && !(C.part && C.part.scr === 'review'));
  const part = () => (C.part && C.part.scr === R.scr ? C.part : null);
  const said = R.scr === 'review' && R.reacts && R.reacts.sam;
  const say = () => { const p = part(); return said ? 'Where Sam pushed, the executive will push too. Have that answer ready before you walk in.' : R.scr === 'debrief' && c ? c.say[0] : p && !p.at ? 'Every part is filled. Read it once as the customer would, then lock it.' : tipFor(R.scr, p ? p.at : ''); };
  const lead = () => { const p = part(); return p && p.at ? `Tip ${p.n} of ${p.of}` : R.scr === 'brief' && c ? `Hi, I'm Sam` : 'Sam'; };
  box.dataset.s = R.scr;
  // Put away, the tips are one small button at the end of the line, so they take no room.
  const away = tip && R.coachOff ? `<button type="button" class="gd-t" id="coachT" aria-expanded="false">${open}</button>` : '', join = joinHTML(C, away);
  box.innerHTML = join + (tip && !(away && join) ? bar(C, { lead: lead(), tip: say(), c }) : '');
  if (!box.firstElementChild) return;
  C.main.before(box);
  const el = $('#coach', box) || (away && box); if (!el) return;
  bindBar(C, el);
  if (R.coachOff) return;
  C.onPart = () => { // the part you were on is filled: the next tip slides in
    const t = $('#coachTip', el); if (!t || !el.isConnected) return; const s = say(); $('#coachLead', el).textContent = lead();
    if (t.textContent === s) return; t.textContent = s; if (!calmMotion() && SET.look !== 'calm') { t.classList.remove('in'); void t.offsetWidth; t.classList.add('in'); }
  };
}
