// The meeting with the executive: 120 words for all of it, they answer what you say and interrupt, and a note about a slip
// that gets an answer. Logic: core/steps/meeting.js (what they ask) and core/steps/talk.js (what they say back).
import { SET } from '../../core/settings.js';
import { person } from '../../core/round-state.js';
import { firstName, words, jargonIn } from '../../core/text.js';
import { execWords } from '../../core/scoring.js';
import { badOn, isAccess } from '../../core/badnews.js';
import { MOOD, MOOD_STATE } from '../../core/reactions.js';
import { workOf } from '../../core/steps/work.js';
import { WORDS, TURNS, said } from '../../core/steps/meeting.js';
import { typeOut } from '../dom.js';
import { talkFace, talkMs } from '../faces.js';
import { stepCall, grow, $, $$, sfx, esc } from './ui.js';
import * as S from '../screens.js';
import './exec.css';

// The note about a slip is still open: not written yet, or sent and waiting on their question or on your answer to it. (An older save
// that stopped at the question has no `wait`.)
const badOpen = (C, w) => badOn(C.sc) && (!C.R.bad || !!w.bad.wait || (w.bad.wait === undefined && !!w.bad.ask && !w.bad.say && !w.exec.turns.length));
const left = w => WORDS - words(said(w.exec.turns));
const KEY = typeof navigator !== 'undefined' && /mac/i.test(navigator.platform || '') ? 'Cmd' : 'Ctrl';
// What they said after k answers: a few words about the last one (an older save has none), then the question or the goodbye.
const theirs = (w, k, t) => [(w.exec.nods || [])[k - 1], t].filter(Boolean).join('\n');
export function scrExec(C) {
  const sc = C.sc, R = C.R, ex = sc.executive, w = workOf(R), T = w.exec.turns, n0 = T.length, over = w.exec.over || n0 >= TURNS && !w.exec.ask; if (n0 === 0 && R.exec && w.exec.draft === undefined) w.exec.draft = R.exec; // a round saved mid-answer before there were turns
  const now = w.exec.ask && w.exec.ask.t, nm = firstName(ex.name), line = over ? theirs(w, n0, w.exec.bye || 'Thank you. That\'s what I needed to hear from you.') : now ? theirs(w, n0, now) : ex.opener;
  const row = (cls, who, t) => `<div class="${cls}"><b>${esc(who)}</b><span>${esc(t)}</span></div>`;
  const past = T.map((t, k) => row('them', nm, k ? theirs(w, k, t.ask) : ex.opener) + row('me', 'You', t.say)).join('');
  C.main.innerHTML = `<div class="wrap"><div class="ex-room ex-talk" id="dlgbox">
    <aside class="ex-who">${S.por(C, 'exec', w.exec.mood || 'worried', 'lg')}<div class="np">${esc(ex.name)}<small>${esc(ex.role)}</small></div>
      <div class="ex-clock" id="clock" role="img"><i></i><b></b><small>words left</small></div></aside>
    <div class="ex-side">${past ? `<div class="ex-past" role="group" aria-label="The meeting so far" tabindex="0">${past}</div>` : ''}
      <div class="ex-now"><p class="say" id="say">${esc(line)}</p></div>
      ${over ? '' : `<div class="ex-in"><label class="l" for="xa">${n0 ? `Answer ${esc(nm)}` : `You have ${WORDS} words for the whole meeting, and ${esc(nm)} will interrupt`}</label><textarea id="xa" rows="${n0 ? 3 : 5}" placeholder="${n0 ? '' : 'What are we doing, what does it get them, and what stays with people?'}">${esc(w.exec.draft || '')}</textarea>
        <div class="ex-under"><span id="jg"></span><span class="ex-key"><kbd>${KEY}</kbd> + <kbd>Enter</kbd> says it</span></div></div>`}
      ${SET.testing && !over ? '<div class="testing row"><button class="btn ghost sm" id="smS">Testing: fill strong</button><button class="btn ghost sm" id="smW">Testing: fill weak</button></div>' : ''}</div></div></div>`;
  const log = $('.ex-past', C.main); if (log) log.scrollTop = log.scrollHeight;
  const xa = $('#xa', C.main), up = () => {
    const n = words(w.exec.draft || ''), l = left(w) - n, j = jargonIn(w.exec.draft || '', execWords(sc)), c = $('#clock', C.main); c.classList.toggle('over', l < 0); c.classList.toggle('low', l >= 0 && l < 25); c.style.setProperty('--p', Math.max(0, l / WORDS)); $('b', c).textContent = l; c.setAttribute('aria-label', `${l} words left`);
    const g = $('#jg', C.main); if (g) g.innerHTML = j.length ? `${esc(nm)} may not know: ${j.map(x => `<mark class="jg">${esc(x)}</mark>`).join(' ')}` : ''; C.dockEnable(0, over || (n > 0 && l >= 0));
  };
  if (xa) { xa.oninput = () => { w.exec.draft = xa.value; C.save(); up(); }; grow(xa); xa.onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); say(C); } }; }
  const s = $('#smS', C.main), z = $('#smW', C.main), fill = t => { w.exec.draft = t; C.render(); }; if (s) s.onclick = () => fill(T.length ? 'Your team still makes the decision, and it starts in week one.' : sc.samples.exec); if (z) z.onclick = () => fill(T.length ? 'It will be fine.' : 'We deploy an agentic LLM pipeline with RAG and evals over your API endpoints to automate everything.');
  if (badOpen(C, w)) { C.dock([{ label: 'Say it', off: true, fn: () => say(C) }]); if (!C.overlayEl) showBad(C); up(); return; }
  if (C.typeExec) { // they say it, then their face stays on how your answer landed
    C.typeExec = false; C.speaker('exec', 'talk'); const el = $('#say', C.main), t = el.textContent, m = w.exec.mood; talkFace($('#dlgbox .por', C.main), Math.min(2600, talkMs(t)));
    typeOut(el, t, { tapTarget: $('#dlgbox', C.main) }).then(() => { if (C.R === R && R.scr === 'exec' && !C.execBeat && el.isConnected) C.speaker('exec', MOOD_STATE[m] || 'idle', MOOD_STATE[m] ? m : undefined); });
  }
  if (over) C.dock([{ label: 'Shake hands', fn: () => done(C) }]);
  else C.dock([{ label: 'Say it', off: true, fn: () => say(C) }, ...(T.length ? [{ label: 'Leave it there', ghost: true, fn: () => { w.exec.over = true; w.exec.draft = ''; w.exec.ask = null; C.save(); done(C); } }] : [])]);
  up(); if (xa && T.length) { try { if (matchMedia('(hover:hover)').matches) xa.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
}
let busy = false;
const str = v => (typeof v === 'string' ? v.slice(0, 200) : '');
async function say(C) {
  const R = C.R, w = workOf(R), t = String(w.exec.draft || '').trim(), n = words(t); if (busy || !n || left(w) - n < 0 || badOpen(C, w)) return; busy = true;
  try {
    if (C.overlayEl && $('.ex-read', C.overlayEl)) C.closeOverlay(); // the letter they have already answered
    const q = w.exec.ask, k = w.exec.turns.length; w.exec.turns.push({ ask: q ? q.t : '', about: q ? q.about : '', say: t }); w.exec.draft = ''; w.exec.ask = null; R.exec = said(w.exec.turns); sfx('blip', { pitch: 1.2 }); C.save();
    const v = (await stepCall(C, 'ask', { allow: execWords(C.sc) })) || {}; if (C.R !== R) return; const a = left(w) >= 4 ? v.ask : null;
    if (a) { w.exec.ask = { t: a.t, about: a.about }; w.exec.mood = a.about === 'jargon' ? 'worried' : 'think'; } else { w.exec.over = true; w.exec.mood = 'talk'; w.exec.bye = str(v.bye); }
    // Their few words about it are kept beside the turns. A server that sends none leaves the talk as it was.
    const was = w.exec.nods || []; w.exec.nods = w.exec.turns.map((_, i) => (i === k ? str(v.nod) : was[i] || '')); if (MOOD[v.land]) w.exec.mood = MOOD[v.land];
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
    <div id="badBox"><label class="l" for="badAns" id="badL">Write ${esc(nm)} a short note about it</label><textarea id="badAns" rows="5" placeholder="What ${esc(nm)} needs to know, and what you need from them"></textarea>
    <div id="baderr"></div>${SET.testing ? '<div class="testing row"><span class="mute" style="font-size:12px">Testing:</span><button class="btn ghost sm" data-bfill="strong">Fill strong</button><button class="btn ghost sm" data-bfill="weak">Fill weak</button></div>' : ''}</div>
    <div class="row" style="margin-top:10px"><button class="btn" id="badSend">Send the note</button></div></div>`, ov => {
    const ta = $('#badAns', ov), err = t => { $('#baderr', ov).innerHTML = t ? `<p class="err" role="alert">${esc(t)}</p>` : ''; };
    $$('[data-bfill]', ov).forEach(b => { b.onclick = () => { ta.value = b.dataset.bfill === 'strong' ? bn.good_note : bn.weak_answers[0].text; w.bad.draft = ta.value; C.save(); }; });
    ta.value = w.bad.draft || ''; ta.oninput = () => { w.bad.draft = ta.value; C.save(); };
    const over = () => { w.bad.wait = false; w.bad.draft = ''; C.save(); }, end = () => { over(); C.closeOverlay(); C.speaker(bn.from, 'idle'); sfx('paper'); C.render(); };
    const thread = (a, t, mood) => { $('#badLog', ov).innerHTML = `<div class="ex-log"><div class="me"><b>You</b>${esc(a)}</div><div class="them">${S.por(C, 'exec', mood, 'sm')}<b>${esc(nm)}</b>${esc(t)}</div></div>`; };
    $('#badSend', ov).onclick = async () => {
      const a = ta.value.trim(), b = $('#badSend', ov); if (words(a) < 3) { err(`Write ${nm} at least a sentence.`); try { ta.focus(); } catch (e) { /* ignore */ } return; } err('');
      if (first !== null) { R.bad = { ans: `${first} ${a}`, first, secs: Math.round((Date.now() - t0) / 1000) }; w.bad.say = a; end(); return; }
      R.bad = { ans: a, secs: Math.round((Date.now() - t0) / 1000) }; w.bad.wait = true; w.bad.draft = ''; ta.value = ''; C.save(true); await askBack(a);
    };
    // Nothing to ask back: one line that shows they read it, and a press goes in to the meeting, which is already open behind the letter.
    const heard = (a, nod) => {
      const b = $('#badSend', ov); over(); $('.ex-bad', ov).classList.add('ex-read'); $('#badBox', ov).remove(); thread(a, nod || 'I\'ve read it. Thank you for telling me before we sit down.', 'think'); C.speaker('exec', 'talk'); sfx('blip'); C.render();
      b.textContent = `Go in and see ${nm}`; b.onclick = () => { C.closeOverlay(); C.speaker(bn.from, 'idle'); sfx('paper'); const xa = $('#xa', C.main); try { if (xa) xa.focus({ preventScroll: true }); } catch (e) { /* ignore */ } };
      try { b.focus(); } catch (e) { /* ignore */ }
    };
    // Their one question back: asked once, then kept with the round, so a reload comes back to it.
    const askBack = async a => {
      const b = $('#badSend', ov); if (!w.bad.ask) { b.disabled = true; sfx('whoosh'); const v = await stepCall(C, 'badask'); if (C.R !== R || !b.isConnected) return; b.disabled = false; if (!v || !v.ask) { heard(a, str(v && v.nod)); return; } w.bad.ask = v.ask; C.save(true); }
      first = a; ta.rows = 3; ta.placeholder = ''; $('#badL', ov).textContent = `Answer ${nm}`; b.textContent = 'Send the answer'; sfx('alert'); C.speaker('exec', 'talk'); thread(a, w.bad.ask, 'worried'); try { ta.focus({ preventScroll: false }); } catch (e) { /* ignore */ }
    };
    if (R.bad) askBack(R.bad.first || R.bad.ans);
    try { ta.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  });
}
