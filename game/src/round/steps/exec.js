// The meeting with the executive: 120 words for all of it, they interrupt, and a note about a slip that gets an answer.
// Logic: core/steps/meeting.js.
import { SET, calmMotion } from '../../core/settings.js';
import { person } from '../../core/round-state.js';
import { firstName, words, jargonIn } from '../../core/text.js';
import { execWords } from '../../core/scoring.js';
import { badOn, isAccess } from '../../core/badnews.js';
import { workOf } from '../../core/steps/work.js';
import { WORDS, TURNS, said } from '../../core/steps/meeting.js';
import { typeOut } from '../dom.js';
import { stepCall, grow, $, $$, sfx, esc } from './ui.js';
import * as S from '../screens.js';

// The note about a slip is still open: not written yet, or sent and waiting on their question or on your answer to it. (An older save
// that stopped at the question has no `wait`.)
const badOpen = (C, w) => badOn(C.sc) && (!C.R.bad || !!w.bad.wait || (w.bad.wait === undefined && !!w.bad.ask && !w.bad.say && !w.exec.turns.length));
const left = w => WORDS - words(said(w.exec.turns));
export function scrExec(C) {
  const sc = C.sc, R = C.R, ex = sc.executive, w = workOf(R), T = w.exec.turns, over = w.exec.over || T.length >= TURNS && !w.exec.ask; if (T.length === 0 && R.exec && w.exec.draft === undefined) w.exec.draft = R.exec; // a round saved mid-answer before there were turns
  const now = w.exec.ask && w.exec.ask.t, nm = firstName(ex.name);
  C.main.innerHTML = `<div class="wrap"><div class="ex-room"><div class="ex-top" id="dlgbox">${S.por(C, 'exec', w.exec.mood || 'worried', 'lg')}<div><div class="np">${esc(ex.name)}<small>${esc(ex.role)}</small></div><p class="say" id="say">${esc(over ? 'Thank you. That\'s what I needed to hear from you.' : now || ex.opener)}</p></div>
      <div class="ex-clock" id="clock" role="img"><i></i><b></b><small>words left</small></div></div>
    ${T.length ? `<div class="ex-log">${T.map((t, k) => `${k ? `<div class="them"><b>${esc(nm)}</b>${esc(t.ask)}</div>` : ''}<div class="me"><b>You</b>${esc(t.say)}</div>`).join('')}</div>` : ''}
    ${over ? '' : `<div class="ex-in"><label class="l" for="xa">${T.length ? `Answer ${esc(nm)}` : `You have ${WORDS} words for the whole meeting, and ${esc(nm)} will interrupt`}</label><textarea id="xa" rows="${T.length ? 3 : 5}" placeholder="${T.length ? '' : 'What are we doing, what does it get them, and what stays with people?'}">${esc(w.exec.draft || '')}</textarea><div id="jg" style="color:var(--doc-dim);font-size:13px;min-height:18px;margin-top:4px"></div></div>`}
    ${SET.testing && !over ? '<div class="testing row"><button class="btn ghost sm" id="smS">Testing: fill strong</button><button class="btn ghost sm" id="smW">Testing: fill weak</button></div>' : ''}</div></div>`;
  const xa = $('#xa', C.main), up = () => {
    const n = words(w.exec.draft || ''), l = left(w) - n, j = jargonIn(w.exec.draft || '', execWords(sc)), c = $('#clock', C.main); c.classList.toggle('over', l < 0); c.classList.toggle('low', l >= 0 && l < 25); c.style.setProperty('--p', Math.max(0, l / WORDS)); $('b', c).textContent = l; c.setAttribute('aria-label', `${l} words left`);
    const g = $('#jg', C.main); if (g) g.innerHTML = j.length ? `${esc(nm)} may not know: ${j.map(x => `<mark class="jg">${esc(x)}</mark>`).join(' ')}` : ''; C.dockEnable(0, over || (n > 0 && l >= 0));
  };
  if (xa) { xa.oninput = () => { w.exec.draft = xa.value; C.save(); up(); }; grow(xa); xa.onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); say(C); } }; }
  const s = $('#smS', C.main), z = $('#smW', C.main), fill = t => { w.exec.draft = t; C.render(); }; if (s) s.onclick = () => fill(T.length ? 'Your team still makes the decision, and it starts in week one.' : sc.samples.exec); if (z) z.onclick = () => fill(T.length ? 'It will be fine.' : 'We deploy an agentic LLM pipeline with RAG and evals over your API endpoints to automate everything.');
  if (badOpen(C, w)) { C.dock([{ label: 'Say it', off: true, fn: () => say(C) }]); if (!C.overlayEl) showBad(C); up(); return; }
  if (C.typeExec) { C.typeExec = false; C.speaker('exec', 'talk'); const el = $('#say', C.main); typeOut(el, el.textContent, { tapTarget: $('#dlgbox', C.main) }).then(() => C.speaker('exec', 'idle')); }
  if (over) C.dock([{ label: 'Shake hands', fn: () => done(C) }]);
  else C.dock([{ label: 'Say it', off: true, fn: () => say(C) }, ...(T.length ? [{ label: 'Leave it there', ghost: true, fn: () => { w.exec.over = true; w.exec.draft = ''; w.exec.ask = null; C.save(); done(C); } }] : [])]);
  up(); if (xa && T.length) { try { if (matchMedia('(hover:hover)').matches) xa.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
}
let busy = false;
async function say(C) {
  const R = C.R, w = workOf(R), t = String(w.exec.draft || '').trim(), n = words(t); if (busy || !n || left(w) - n < 0 || badOpen(C, w)) return; busy = true;
  try {
    const q = w.exec.ask; w.exec.turns.push({ ask: q ? q.t : '', about: q ? q.about : '', say: t }); w.exec.draft = ''; w.exec.ask = null; R.exec = said(w.exec.turns); sfx('blip', { pitch: 1.2 }); C.save();
    const v = await stepCall(C, 'ask', { allow: execWords(C.sc) }); if (C.R !== R) return; const a = left(w) >= 4 && v ? v.ask : null;
    if (a) { w.exec.ask = { t: a.t, about: a.about }; w.exec.mood = a.about === 'jargon' ? 'worried' : 'think'; } else { w.exec.over = true; w.exec.mood = 'talk'; }
    C.save(); C.typeExec = true; C.render(); if (a) sfx('alert', { pitch: 1.1 });
  } finally { busy = false; }
}
function done(C) { const w = workOf(C.R), el = $('#say', C.main); if (el) el.replaceWith(el.cloneNode(true)); // a line still being typed must not write over the reply
  w.done.exec = true; C.R.exec = said(w.exec.turns) || C.R.exec; C.save(); S.finishExec(C); }

/* ---- a slip, the note about it, and the answer that comes back ---- */
export function showBad(C) {
  const bn = C.sc.bad_news, p = person(C.sc, bn.from), ex = C.sc.executive, R = C.R, w = workOf(R), t0 = Date.now(), nm = firstName(ex.name); sfx('alert'); C.speaker(bn.from, 'new_fact'); let first = null;
  C.overlay(`<div class="frame letter ex-bad" role="dialog" aria-modal="true" aria-label="${esc(p.name)} has news about ${isAccess(C.sc) ? 'access' : 'the timeline'}" style="max-width:580px;max-height:calc(90 * var(--vh));overflow:auto">
    <div class="tag">Before you meet ${esc(nm)}</div><div class="from">${C.portraitImg(bn.from, 'worried')}<span><b>${esc(p.name)}</b><br>${esc(p.role)}</span></div>
    <p style="font-size:16px;margin:6px 0 10px">${esc(bn.text)}</p><div id="badLog"></div>
    <label class="l" for="badAns" id="badL">Write ${esc(nm)} a short note about it</label><textarea id="badAns" rows="5" placeholder="What ${esc(nm)} needs to know, and what you need from them"></textarea>
    <div id="baderr"></div>${SET.testing ? '<div class="testing row"><span class="mute" style="font-size:12px">Testing:</span><button class="btn ghost sm" data-bfill="strong">Fill strong</button><button class="btn ghost sm" data-bfill="weak">Fill weak</button></div>' : ''}
    <div class="row" style="margin-top:10px"><button class="btn" id="badSend">Send the note</button></div></div>`, ov => {
    const ta = $('#badAns', ov), err = t => { $('#baderr', ov).innerHTML = t ? `<p class="err" role="alert">${esc(t)}</p>` : ''; };
    $$('[data-bfill]', ov).forEach(b => { b.onclick = () => { ta.value = b.dataset.bfill === 'strong' ? bn.good_note : bn.weak_answers[0].text; w.bad.draft = ta.value; C.save(); }; });
    ta.value = w.bad.draft || ''; ta.oninput = () => { w.bad.draft = ta.value; C.save(); };
    const end = () => { w.bad.wait = false; w.bad.draft = ''; C.save(); C.closeOverlay(); C.speaker(bn.from, 'idle'); sfx('paper'); C.render(); };
    $('#badSend', ov).onclick = async () => {
      const a = ta.value.trim(), b = $('#badSend', ov); if (words(a) < 3) { err(`Write ${nm} at least a sentence.`); try { ta.focus(); } catch (e) { /* ignore */ } return; } err('');
      if (first !== null) { R.bad = { ans: `${first} ${a}`, first, secs: Math.round((Date.now() - t0) / 1000) }; w.bad.say = a; end(); return; }
      R.bad = { ans: a, secs: Math.round((Date.now() - t0) / 1000) }; w.bad.wait = true; w.bad.draft = ''; ta.value = ''; C.save(true); await askBack(a);
    };
    // Their one question back: asked once, then kept with the round, so a reload comes back to it.
    const askBack = async a => {
      const b = $('#badSend', ov); if (!w.bad.ask) { b.disabled = true; sfx('whoosh'); const v = await stepCall(C, 'badask'); if (C.R !== R || !b.isConnected) return; b.disabled = false; if (!v || !v.ask) { end(); return; } w.bad.ask = v.ask; C.save(true); }
      first = a; ta.rows = 3; ta.placeholder = ''; $('#badL', ov).textContent = `Answer ${nm}`; b.textContent = 'Send the answer'; sfx('alert'); C.speaker('exec', 'talk');
      $('#badLog', ov).innerHTML = `<div class="ex-log"><div class="me"><b>You</b>${esc(a)}</div><div class="them">${S.por(C, 'exec', 'worried', 'sm')}<b>${esc(nm)}</b>${esc(w.bad.ask)}</div></div>`; try { ta.focus({ preventScroll: false }); } catch (e) { /* ignore */ }
    };
    if (R.bad) askBack(R.bad.first || R.bad.ans);
    try { ta.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  });
}
void calmMotion;
