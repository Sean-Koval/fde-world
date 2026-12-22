// Round screens. Each takes the controller C and fills C.main + the dock. State lives in C.R (saved JSON).
import { esc, words, jargonIn, jargonSpans, techProblem, firstName, test } from '../core/text.js';
import { SET, calmMotion } from '../core/settings.js';
import { AI, useAI, aiOff, aiLabel, aiServes } from '../core/ai.js';
import { srvAsk, srvHint, srvReact, srvProbes, srvSubmit, takeEarned, boardName } from '../core/board.js';
import { scriptedRef, refText, aiRef, gatedRef, aiSay, speakerState, elaborateRef, isRecap } from '../core/referee.js';
import { scriptedProbes, aiProbes } from '../core/review.js';
import { judgeRound, DIMS, BANDS, WEAK, execWords, GROUND_CAP } from '../core/scoring.js';
import { groundGap } from '../core/grounding.js';
import { steerQ } from '../core/sense.js';
import { lessonsForRound, lessonOf } from '../core/lessons.js';
import { judgeCard, judgeQuestion, judgeSamples, EVAL_PARTS } from '../core/evals.js';
import { PRO, selfGradeDue } from '../core/progress.js';
import { curveOn, curve2On, designParts, planParts, discoveryShift, fireShifts, shiftsFor, designText, noteOf, person, discoveries, cardEdits } from '../core/round-state.js';
import { $, $$, sfx, fx, typeOut, UI, icon, discTags } from './dom.js';
import { speech, readMs } from '../hud/speech.js';
import { world } from '../world/state.js';
import { hintState, nextHint, hintsShown, hintsTaken, hintCost, hintedFinds } from '../core/hints.js';
import { seededOrder, isOrder } from '../core/shuffle.js';
import { cardReaction, samReactions, execReaction, MOOD_STATE } from '../core/reactions.js';
import { SHAPES, shapeOf } from '../core/shape.js';
import { pushOn, pushLabel } from '../core/scope.js';
import { badOn, badLabel, badWhat, isAccess } from '../core/badnews.js';
import { draftCard, draftFields, scoreDraft, draftLine, DRAFT_LABEL, DRAFT_SECS } from '../core/redraft.js';
import { flowMap, flowNotes, flowCompare, WHO, WHO_ORDER } from '../core/flowmap.js';
import { bindBrief, bindLeads, bindFrame, bindPlan, bindDesign, bindReview, bindExec, designSwitch, updateDesign, previewDesign } from './engagement.js';
import { goLiveOn } from '../core/golive.js';
import { liveLine } from './golive.js';
import { lastTakeaway, samLine, keptLine, returnLine } from '../core/takeaway.js';

const PF = [['problem', 'Problem statement', 'What the customer needs, in their terms, with a number.', 3], ['metric', 'Primary metric', 'The one number that says it worked', 1],
  ['base', 'Baseline', 'Where it is today', 1], ['target', 'Target', 'Where it should get to', 1], ['how', 'How it is measured', '', 1],
  ['g1', 'Guardrail 1', 'What must not get worse', 1], ['g2', 'Guardrail 2', '', 1], ['assume', 'Assumptions, and how the metric could be gamed', '', 3],
  ['ins', 'In scope', '', 2], ['outs', 'Out of scope', '', 2]];
export { SHAPES } from '../core/shape.js';
const DF = [['flow', 'Flow, and which model each step uses', 'One line per step', 4], ['tools', 'Tools, and which can write', 'name (read or write): what it does', 3],
  ['safety', 'Safety controls', 'What stops the worst thing happening', 3], ['evals', 'Evals', 'Eval set, graders, and how you know the judge is right', 3],
  ['cost', 'Cost and speed', 'Monthly estimate, what dominates it, and how fast each case has to finish', 2]];

const fieldHTML = (o, key, label, ph, rows) => `<label class="l" for="f_${key}">${esc(label)}</label>` + (rows > 1
  ? `<textarea id="f_${key}" data-k="${key}" rows="${rows}" placeholder="${esc(ph)}">${esc(o[key] || '')}</textarea>`
  : `<input id="f_${key}" data-k="${key}" value="${esc(o[key] || '')}" placeholder="${esc(ph)}" autocomplete="off">`);
function bindFields(C, o, after) { $$('[data-k]', C.main).forEach(el => el.addEventListener('input', () => { o[el.dataset.k] = el.value; C.save(); after && after(); })); }
// A server round's hints come from the server, which holds the fact sheet; it says how many targets are left.
function srvHintState(R, mode) {
  const n = hintsTaken(R);
  if (R.srv.hintLeft === 0) return { can: false, why: 'done', n };
  if (R.budget <= 0) return { can: false, why: 'budget', n };
  if (mode === 'hard' && n >= 1) return { can: false, why: 'hard', n };
  return { can: true, n };
}
// Hints that know what you've found. Easy: as many as you need, each sharper than the last. Hard: one a round.
function hintPanel(sc, R) {
  if (R.guided) return ''; // Sam's card does this job in the guided round, for free
  const mode = SET.hints === 'hard' ? 'hard' : 'easy', st = R.srv ? srvHintState(R, mode) : hintState(sc, R, mode), shown = hintsShown(sc, R).map((h, i) => ({ ...h, n: i + 1 }));
  if (!shown.length && !st.can) return '';
  // Older targets keep only their most specific hint, so the list stays short; the current target keeps its steps.
  const last = shown[shown.length - 1], earlier = shown.slice(0, -1).filter((h, i, a) => (last && h.target === last.target) || !a.slice(i + 1).some(x => x.target === h.target));
  const line = h => `<div class="hint-old${h.found ? ' got' : ''}"><b>Hint ${h.n}</b> ${esc(h.text)}${h.found ? ' <span class="hint-got">Found</span>' : ''}</div>`;
  const label = !shown.length ? (mode === 'hard' ? 'Hint (one a round, costs a little)' : 'Hint (costs a little)') : (last && !last.found && last.level < 3 ? 'More specific hint' : 'Another hint');
  const note = st.can ? '' : st.why === 'hard' ? 'Hard mode gives one hint a round.' : st.why === 'done' ? "You've found everything worth finding here. Finish discovery when you're ready." : '';
  return `<div class="hints" id="hints">${earlier.map(line).join('')}
    ${last ? `<div class="hint${last.found ? ' got' : ''}"><b>Hint ${shown.length}</b> ${esc(last.text)}${last.found ? ' <span class="hint-got">Found</span>' : ''}</div>` : ''}
    <div class="hint-row">${st.can ? `<button class="btn ghost sm" id="hint">${label}</button>` : ''}${note ? `<span class="mute hint-note">${note}</span>` : ''}<button class="btn ghost sm hint-mode" id="hintMode" aria-label="Hint mode: ${mode}. Tap to switch.">Hints: ${mode === 'hard' ? 'Hard' : 'Easy'}</button></div>
    ${shown.length ? `<div class="hint-row hint-lc"><span class="mute">Stuck on what to ask?</span><button class="btn ghost sm" data-lesson="discovery">Lesson: ${esc(lessonOf('discovery').title)}</button></div>` : ''}</div>`;
}
const testingRow = (C, kinds = ['weak', 'strong']) => SET.testing && C.sc.samples ? `<div class="testing row"><span class="mute" style="font-size:12px">Testing:</span>${kinds.map(k => `<button class="btn ghost sm" data-fill="${k}">Fill ${k}</button>`).join('')}</div>` : '';
function bindFill(C, fn) { $$('[data-fill]', C.main).forEach(b => b.onclick = () => { fn(b.dataset.fill); C.save(); C.render(); }); }
const por = (C, id, mood = 'neutral', cls = '') => { const p = person(C.sc, id); return `<img class="por ${cls}" src="${C.portrait(id, mood)}" alt="${esc(p.name)}">`; };
// The stamp reads the room: the reaction to the card decides the word and the sound (SIGNED OFF, NOTED, QUESTIONS).
// The card locks either way; only the stamp says how it landed. tone: 'good' | 'mixed' | 'weak' (or true/false).
const STAMP = { good: ['SIGNED OFF', 1.25], mixed: ['NOTED', 1], weak: ['QUESTIONS', 0.8] };
function stampOn(C, card, tone = true) {
  return new Promise(res => {
    const t = tone === true ? null : tone === false ? 'weak' : STAMP[tone] ? tone : null, st = t && STAMP[t];
    sfx('stamp', st ? { pitch: st[1] } : undefined); if (t === 'good') setTimeout(() => sfx('blip', { pitch: 2 }), 120);
    fx('stamp');
    if (!card || calmMotion()) { res(); return; }
    const s = document.createElement('div');
    if (st) { s.className = `stamp anim txt t-${t}`; s.textContent = st[0]; s.setAttribute('role', 'img'); s.setAttribute('aria-label', `Stamped ${st[0].toLowerCase()}`); }
    else { const ok = tone !== false; s.className = 'stamp anim' + (ok ? '' : ' no'); s.innerHTML = UI.urls[ok ? 'stamp_ok' : 'stamp_no'] ? `<img src="${UI.urls[ok ? 'stamp_ok' : 'stamp_no']}" alt="" style="width:96px;height:96px;image-rendering:pixelated">` : (ok ? 'LOCKED' : 'NO'); }
    card.appendChild(s); setTimeout(res, 700);
  });
}
const shake = el => { if (!el || calmMotion()) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
// A card error sits under the field it is about, scrolled to the middle of the screen, with that field focused.
function fieldErr(C, sel, msg) {
  const perr = $('#perr', C.main), f = sel && $(sel, C.main); if (!perr) return;
  perr.innerHTML = `<p class="err" role="alert">${msg}</p>`;
  if (f) { (f.closest('.part') || f).after(perr); try { f.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  try { perr.scrollIntoView({ block: 'center', behavior: calmMotion() ? 'auto' : 'smooth' }); } catch (e) { /* jsdom */ }
}
// A letter the player has to read (curveball, new requirement, news). Shown through C.interrupt, so never mid-typing.
// Focus goes to the letter, not its button; the button wakes 600 ms after the letter is up; Space never presses it, so only a click,
// a tap or Enter on the button closes it. Then the field you were in gets focus back (keyboard and mouse only).
export function letter(C, html, onAck) {
  const back = C.typingField && C.typingField(), backId = back && back.id;
  C.overlay(html, ov => {
    const dlg = $('[role="dialog"]', ov), b = $('[data-ack]', ov), t0 = Date.now();
    if (dlg) { dlg.tabIndex = -1; try { dlg.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
    ov.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Spacebar') e.preventDefault(); });
    ov.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Spacebar') e.preventDefault(); });
    // 600 ms after the letter has finished unfolding (the envelope takes about 1.4 s, a plain letter about 1 s).
    const wake = (calmMotion() || SET.look === 'calm' ? 0 : $('.rd-mail', ov) ? 1430 : 1000) + 600;
    b.disabled = true; setTimeout(() => { if (b.isConnected) b.disabled = false; }, wake);
    b.onclick = () => {
      if (b.disabled || Date.now() - t0 < wake) return;
      C.closeOverlay(); onAck();
      let touch = false; try { touch = matchMedia('(pointer: coarse)').matches; } catch (e) { /* ignore */ }
      const f = backId && !touch && document.getElementById(backId); if (f) try { f.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    };
  });
}
// News memos on the plan and design cards each get a letter the first time they show.
function queueNews(C, items) {
  const R = C.R; R.newsAck = R.newsAck || [];
  items.forEach(x => { if (!R.newsAck.includes(x.id)) C.interrupt('news:' + x.id, () => { if (C.R === R && !R.newsAck.includes(x.id) && ['plan', 'design'].includes(R.scr)) showNews(C, x); }); });
}
function showNews(C, x) {
  const p = person(C.sc, x.holder), R = C.R; sfx('alert'); C.speaker(x.holder, 'new_fact');
  letter(C, `<div class="rd-env" role="dialog" aria-modal="true" aria-label="News from ${esc(p.name)}"><div class="frame letter">
    <div class="tag">News, mid-build</div><div class="from">${C.portraitImg(x.holder, 'worried')}<span><b>${esc(p.name)}</b><br>${esc(p.role)}</span></div>
    <p style="font-size:16px;margin:6px 0 12px">${esc(x.text)}</p><p class="mute" style="font-size:13px">It stays pinned to the top of the card. Check your work against it.</p>
    <button class="btn" id="newsok" data-ack>Got it</button></div></div>`, () => { R.newsAck.push(x.id); C.save(); C.speaker(x.holder, 'idle'); });
}

/* ---- reactions: what people say when you lock a card, answer Sam, or brief the executive (feedback only) ---- */
const sayer = (C, id) => id === 'teammate' ? 'Sam' : firstName(person(C.sc, id).name);
const reactInner = (C, r) => `${por(C, r.speakerId, r.mood, 'sm')}<p><b>${esc(sayer(C, r.speakerId))}</b> ${esc(r.line)}</p>`;
// Plain text, for the calm look and for Sam's replies under each answer.
const reactHTML = (C, r, cls = '') => r ? `<div class="react ${r.tone}${cls ? ' ' + cls : ''}">${reactInner(C, r)}</div>` : '';
// The calm look has no bubble: the card's reaction sits as a plain line at the top of the next card.
const calmReact = (C, key) => SET.look === 'calm' && C.R.reacts && C.R.reacts[key] ? reactHTML(C, C.R.reacts[key]) : '';
function storeReact(C, key, r) { C.R.reacts = Object.assign({}, C.R.reacts, { [key]: r }); C.save(); return r; }
// A person's reaction to a card. Server rounds ask the server (it holds the answer key); a reaction that doesn't
// come back is a plain nod, so the round goes on.
const NOD = { tone: 'ok', mood: 'neutral', line: 'Thanks. Noted.', speakerId: 'teammate' };
async function reactionFor(C, card) {
  const R = C.R, sc = C.sc;
  if (!R.srv) return card === 'sam' ? samReactions(sc, R) : card === 'exec' ? execReaction(sc, R) : cardReaction(sc, R, card);
  try { const v = await srvReact(sc, R, card); if (v && v.reaction) return v.reaction; } catch (e) { /* nod below */ }
  return card === 'sam' ? { overall: Object.assign({}, NOD), each: (R.probes || []).map(() => Object.assign({}, NOD)) } : card === 'exec' ? Object.assign({}, NOD, { speakerId: 'exec' }) : Object.assign({}, NOD);
}
let bubbleT = 0;
const ROOM_KEY = 'round-react';
const clearBubble = C => { clearTimeout(bubbleT); const b = C.shell && $('.rd-react', C.shell); if (b) b.remove(); try { speech().close(ROOM_KEY, true); } catch (e) { /* no DOM */ } };
// The office band, when it is big enough to hold a bubble beside someone (not the 76 px strip phones get on cards).
function roomAnchor(C, id) {
  const o = world.office; if (!o || !o.sys || !o.sys.isActive() || !o.anchorFor) return null;
  // Only while the room is the stage (talking). Over a document the room is dimmed, so the reaction comes as a card.
  if (typeof document !== 'undefined' && !document.body.classList.contains('rd-talk')) return null;
  const anchor = o.anchorFor(C.speakerId(id)); if (!anchor) return null;
  const bounds = o.bubbleBounds(roomTopPad()), b = bounds();
  if (!b || b.bottom - b.top < 150 || b.right - b.left < 240) return null;
  return { anchor, bounds };
}
// On wide screens the round's top bar lies over the top of the stage, with the sound and music buttons under it.
const roomTopPad = () => { try { return matchMedia('(min-aspect-ratio: 5/4) and (min-width: 820px)').matches ? 100 : 0; } catch (e) { return 0; } };
// A speech bubble beside the person who reacts, in the office band, until they've had time to read it. Non-blocking:
// tap it to dismiss. Where the band is only a strip (phones on the card screens), the bubble hangs just under the
// band instead. The calm look shows plain text instead (calmReact). The bottom of the screen stays for toasts.
export function bubble(C, r) {
  if (!r || !C.R) return;
  if (C.shell) clearBubble(C);
  C.speaker(r.speakerId, MOOD_STATE[r.mood], r.mood);
  if (SET.look === 'calm' || !C.shell) return;
  const R = C.R, idle = () => { if (C.R === R) C.speaker(r.speakerId, 'idle'); };
  const room = roomAnchor(C, r.speakerId);
  if (room) {
    speech().say({ key: ROOM_KEY, name: sayer(C, r.speakerId), text: r.line, tone: r.tone, cls: 'sp-react', speaker: r.speakerId,
      reduced: calmMotion(), anchor: room.anchor, bounds: room.bounds, maxW: 320, onClose: idle });
    return;
  }
  const el = document.createElement('div'); el.className = `rd-react ${r.tone}${calmMotion() ? '' : ' anim'}`;
  el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); el.dataset.speaker = r.speakerId;
  el.innerHTML = reactInner(C, r);
  C.shell.appendChild(el);
  const close = () => {
    clearTimeout(bubbleT); if (!el.isConnected) return;
    idle();
    if (calmMotion()) el.remove(); else { el.classList.add('out'); setTimeout(() => el.remove(), 200); }
  };
  el.onclick = close;
  bubbleT = setTimeout(close, readMs(r.line));
}

/* ======================= brief ======================= */
export function scrBrief(C) {
  const sc = C.sc, b = sc.brief;
  const claude = useAI(SET);
  // Your last takeaway comes back here, and the debrief checks it (core/takeaway.js). Fixed when the round starts.
  if (C.R.prevTake === undefined && !C.R.guided) { C.R.prevTake = lastTakeaway(PRO.hist); C.R.been = returnLine(PRO.hist, sc.id); C.save(); }
  const pt = C.R.prevTake, been = C.R.been;
  C.main.innerHTML = `<div class="wrap"><div class="frame">
    <div class="tag">Customer brief · tier ${sc.tier} · ${esc(sc.vertical)}${C.R.practice ? ' · practice' : ''}</div>
    <h1>${esc(sc.company)}</h1>${been ? `<p class="mute">${esc(been)}</p>` : ''}<p>${esc(b.company)}</p><p>${esc(b.situation)}</p>
    <h2>What they asked for</h2><blockquote>${esc(b.stated_ask)}</blockquote>
    <h2>What you know</h2><div class="nums">${b.public_numbers.map(n => `<div>${esc(n)}</div>`).join('')}</div>
    <h2>Who you can talk to</h2><div class="who-list">${sc.cast.map(c => `<div class="p">${por(C, c.id)}<span><b>${esc(c.name)}</b>, ${esc(c.role)}<br><span class="mute" style="font-size:13px">${esc(c.place)}</span></span></div>`).join('')}</div>
    <p class="mute" style="margin-top:12px">${b.question_budget} questions. About ${b.time_box_minutes} minutes in all. The clock runs only while you play.</p>
    <div class="modeline">${icon('icon_star')}<span><b>Stakeholders: ${claude ? 'played by Claude' : 'scripted'}</b><br>${claude
      ? 'People answer in their own words; a hidden referee decides what each question earns.'
      : sc.quality === 'auto' ? 'Scripted answers match keywords. This company\'s keyword lists are generated, so Claude mode plays it better.' : 'Scripted answers match keywords from a tuned list.'}</span></div>
    ${pt ? `<div class="dlg take-back">${por(C, 'teammate', 'talk')}<div><div class="np">Sam Reyes<small>Your teammate</small></div><p class="say">${esc(samLine(pt))}</p></div></div>` : ''}
  </div></div>`;
  bindBrief(C);
  C.dock([{ label: 'Start discovery', fn: () => { C.go('discovery'); sfx('paper'); } }, { label: 'Leave', ghost: true, fn: () => C.leaveAsk() }]);
}

/* ======================= discovery ======================= */
export function scrDiscovery(C) {
  const sc = C.sc, R = C.R, w = R.with, c = w && sc.cast.find(x => x.id === w);
  const used = R.max - R.budget;
  const pips = Array.from({ length: R.max }, (_, i) => `<i class="${i < used ? 'used' : ''}"></i>`).join('');
  const newBy = id => R.log.some(l => l.to === id && l.fresh);
  const chips = sc.cast.map((x, k) => `<button class="chip${x.id === w ? ' on' : ''}" data-id="${x.id}" aria-pressed="${x.id === w}">${por(C, x.id, x.id === w ? 'talk' : 'neutral')}<span><span class="nm">${esc(firstName(x.name))}</span><span class="rl">${esc(x.role)}</span></span>${k < 9 ? `<span class="key" aria-hidden="true">${k + 1}</span>` : ''}${newBy(x.id) ? '<span class="dot" title="New"></span>' : ''}</button>`).join('');
  let body = '';
  if (!c) body = `<div class="frame"><p class="say">Pick someone to talk to.${SET.look === 'pixel' ? ' Tap a name, or press 1 to ' + Math.min(9, sc.cast.length) + '.' : ''}</p><p class="mute" style="font-size:13px">Ask one question at a time. Each costs one of your ${R.max}. Ask about their work, not about what you'd build.</p></div>`;
  else {
    const lines = R.log.filter(l => l.to === w);
    // News that landed right after your question shows under the answer, so your question and its answer stay up.
    const tail = lines[lines.length - 1], prev = lines[lines.length - 2];
    const news = tail && tail.kind === 'shift' && prev && prev.q ? tail : null, last = news ? prev : tail;
    const disc = discoveries(sc, R);
    const earlier = lines.slice(0, Math.max(0, lines.length - (news ? 2 : 1)));
    const mood = !last ? 'happy' : last.kind === 'pitch' ? 'worried' : last.kind === 'fact' || last.kind === 'follow' ? 'talk' : last.kind === 'vague' || last.kind === 'partial' ? 'think' : 'talk';
    const kindTag = !last ? '' : disc[last.i] ? discTags(disc[last.i]) : last.kind === 'pitch' ? '<span class="kind pitch">You pitched</span>' : last.kind === 'list' ? '<span class="kind pitch">Too many topics at once</span>' : last.kind === 'nonsense' ? `<span class="kind pitch">${last.steer ? 'Instructions, not a question' : 'Not a question'}</span>` : '';
    body = `<div class="frame" id="dlgbox"><div class="dlg">${por(C, w, mood, 'lg')}<div>
      <div class="np">${esc(c.name)}<small>${esc(c.role)} · ${esc(c.place)}</small></div>
      ${last && last.q ? `<div class="mute" style="font-size:13px;margin-top:6px">You: ${esc(last.q)}</div>` : ''}
      <p class="say" id="say">${esc(last ? last.a : c.greet)}</p>${kindTag}
      ${last && last.q ? `<button class="btn ghost sm pin" data-i="${last.i}" style="margin-top:6px">${R.pins.includes(last.i) ? 'Pinned' : 'Pin this answer'}</button>` : ''}
      ${news ? `<div class="news-bubble"><div class="tag">Then, news from ${esc(firstName(c.name))}</div><p class="say" id="sayNews">${esc(news.a)}</p>${disc[news.i] ? discTags(disc[news.i]) : ''}</div>` : ''}
    </div></div>
    ${R.budget > 0 ? `<div class="compose"><label class="sr" for="q">Your question to ${esc(firstName(c.name))}</label><textarea id="q" rows="2" placeholder="Ask ${esc(firstName(c.name))} one question" enterkeyhint="send">${esc(R.draft || '')}</textarea><button class="btn" id="ask">Ask</button></div><div id="qerr"></div>`
      : `<p class="err">That's all the time they have today.</p>`}
    ${earlier.length ? `<details class="history"><summary>Earlier with ${esc(firstName(c.name))} (${earlier.length})</summary><div class="tr">${earlier.map(l => `${l.q ? `<div class="me">${esc(l.q)}</div>` : ''}<div class="them${disc[l.i] ? ' found' : ''}">${esc(l.a)}${l.q ? ` <button class="btn ghost sm pin" data-i="${l.i}">${R.pins.includes(l.i) ? 'Pinned' : 'Pin'}</button>` : ''}${disc[l.i] ? `<div>${discTags(disc[l.i])}</div>` : ''}</div>`).join('')}</div></details>` : ''}
    </div>`;
  }
  const hint = hintPanel(sc, R);
  const tq = SET.testing && c && sc.answer_key ? `<div class="testing"><div class="mute" style="font-size:12px">Testing: quick questions for ${esc(firstName(c.name))}</div><div class="row">${sc.facts.filter(f => f.holder === w).map(f => `<button class="btn ghost sm tq" data-q="${esc(f.hint_q)}">${esc(f.id)}</button>`).join('')}<button class="btn ghost sm tq" data-q="We could build an AI agent to do this for you.">Pitch</button></div></div>` : '';
  C.main.innerHTML = `<div class="wrap"><div class="budget${R.budget <= 3 ? ' low' : ''}" aria-label="${R.budget} of ${R.max} questions left"><span>Questions ${R.budget}/${R.max}</span><span class="pips">${pips}</span></div>
    <div class="chips" role="group" aria-label="Stakeholders">${chips}</div>${body}${hint}${tq}</div>`;
  $$('.chip', C.main).forEach(el => el.onclick = () => pick(C, el.dataset.id));
  $$('.pin', C.main).forEach(el => el.onclick = () => { const i = +el.dataset.i; R.pins = R.pins.includes(i) ? R.pins.filter(x => x !== i) : [...R.pins, i]; sfx('click'); C.save(); C.render(); });
  $$('.tq', C.main).forEach(el => el.onclick = () => { const q = $('#q', C.main); if (q) { q.value = el.dataset.q; R.draft = q.value; } });
  const q = $('#q', C.main);
  if (q) { q.oninput = () => { R.draft = q.value; C.save(); }; q.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask(C); } }; }
  bindLeads(C);
  const a = $('#ask', C.main); if (a) a.onclick = () => ask(C);
  const h = $('#hint', C.main); if (h) h.onclick = () => {
    if (!R.srv) { if (nextHint(sc, R, SET.hints)) { sfx('paper'); C.save(); C.render(); } return; }
    h.disabled = true;
    srvHint(R, SET.hints).then(v => { if (C.R !== R) return; if (v && Array.isArray(v.hints)) { R.hints = v.hints; R.hintUsed = R.hints.length > 0; } if (v && typeof v.hint_left === 'number') R.srv.hintLeft = v.hint_left; if (v && v.hint) sfx('paper'); C.save(); C.render(); })
      .catch(() => { h.disabled = false; C.toast(`The ${boardName()} didn't answer. Try the hint again.`); });
  };
  bindLessons(C);
  const hm = $('#hintMode', C.main); if (hm) hm.onclick = () => { sfx('click'); C.setSetting('hints', SET.hints === 'hard' ? 'easy' : 'hard'); };
  let armed = false;
  C.dock([{ label: R.budget > 0 ? 'Finish discovery' : 'Write the problem card', ghost: R.budget > 0, fn: (btn) => { if (R.budget > 0 && !armed) { armed = true; btn.textContent = `Finish with ${R.budget} question${R.budget === 1 ? '' : 's'} left?`; return; } endDiscovery(C); } }, { label: 'Notebook', ghost: true, fn: () => C.notebook() }]);
  // Type the latest answer once.
  const say = $('#say', C.main);
  const tgt = C.typeNext && C.typeNext.news ? $('#sayNews', C.main) : say;
  if (tgt && c && C.typeNext) { const t = C.typeNext; C.typeNext = null; if (t.news) try { tgt.parentElement.scrollIntoView({ block: 'nearest', behavior: calmMotion() ? 'auto' : 'smooth' }); } catch (e) { /* jsdom */ } typeOut(tgt, t.text, { instant: t.instant, tapTarget: $('#dlgbox', C.main) }).then(() => C.speaker(w, 'idle')); }
}
export function pick(C, id) {
  if (C.busy || !C.R || C.R.scr !== 'discovery') return;
  const prev = C.R.with; if (prev === id) { const q = $('#q', C.main); q && q.focus(); return; }
  if (prev) C.speaker(prev, 'idle');
  C.R.with = id; C.R.log.forEach(l => { if (l.to === id) l.fresh = false; });
  const first = !C.R.greeted.includes(id); if (first) C.R.greeted.push(id);
  sfx(first ? 'step' : 'blip'); C.speaker(id, first ? 'arrive' : 'talk');
  if (first) C.typeNext = { text: C.sc.cast.find(c => c.id === id).greet };
  C.save(); C.render();
  setTimeout(() => { const q = $('#q', C.main); try { if (q && matchMedia('(hover:hover)').matches) q.focus(); } catch (e) { /* ignore */ } }, 40);
}
export async function ask(C, qText) {
  const R = C.R, sc = C.sc;
  if (C.busy || !R || R.budget <= 0 || !R.with) return;
  const q = $('#q', C.main); const raw = String(qText != null ? qText : (q && q.value) || '').trim(); const err = $('#qerr', C.main);
  if (!raw) { if (err) err.innerHTML = '<p class="err">Type a question first.</p>'; return; }
  // A pending answer is not a spent question. Save the draft before the
  // request and commit the reply and its cost together.
  const who = R.with; C.busy = true; C.save(true); sfx('click');
  const say = $('#say', C.main), btn = $('#ask', C.main);
  if (btn) btn.disabled = true; if (q) q.disabled = true;
  if (say) { say.textContent = `${firstName(person(sc, who).name)} is thinking...`; say.classList.add('thinking'); }
  C.speaker(who, 'think'); C.updateTop();
  let ref, ans, src = 'script', streamed = false, rb = null, sv = null;
  try {
    const el = R.srv ? null : elaborateRef(sc, R, raw, who); // "elaborate on that" is about this person's own last answer
    if (R.srv) {
      // Server round: the team server's referee decides what the question earns and hands over the fact; on the hosted
      // page it also voices the line. With local play, the player's own CLI may voice the line the server allowed.
      const v = sv = await srvAsk(R, who, raw);
      if (C.R !== R) return;
      takeEarned(sc, v); if (typeof v.hint_left === 'number') R.srv.hintLeft = v.hint_left;
      ref = { kind: v.kind, id: v.id || undefined, hits: Array.isArray(v.hits) ? v.hits : [], redirect: v.redirect || undefined, line: String(v.line || ''), ...(v.steer || steerQ(raw) ? { steer: true } : {}) }; rb = v.budget;
      const voice = !v.voiced && useAI(SET) && aiServes('default') && ref.kind !== 'redirect' && !ref.steer && !isRecap(sc, R, ref);
      let said = null; // a voice that fails falls back to the server's line: the question is already counted there
      if (voice) { try { said = await aiSay(AI.fn, sc, R, raw, who, ref, t => { if (say && t) { streamed = true; say.classList.remove('thinking'); say.textContent = t; } }); } catch (e2) { aiOff(e2); said = null; streamed = false; } }
      ans = said || ref.line; src = said || v.voiced ? 'claude' : 'server';
    } else if (useAI(SET) && aiServes('quick')) {
      ref = el || await gatedRef(AI.fn, sc, R, raw, who);
      if (C.R !== R) return;
      ans = isRecap(sc, R, ref) || !aiServes('default') ? refText(sc, R, ref, who) : await aiSay(AI.fn, sc, R, raw, who, ref, t => { if (say && t) { streamed = true; say.classList.remove('thinking'); say.textContent = t; } });
      src = 'claude';
    } else { ref = el || scriptedRef(sc, R, raw, who); ans = refText(sc, R, ref, who); }
    if (C.R !== R) return;
    R.errs = 0;
  } catch (e) {
    if (C.R !== R) return;
    if (R.srv) {
      // The team server didn't answer: the question isn't spent; ask again.
      C.busy = false; C.speaker(who, 'idle'); C.save(); C.render();
      const e2 = $('#qerr', C.main); if (e2) e2.innerHTML = `<p class="err">The ${esc(boardName())} didn't answer. Try the question again.</p>`;
      return;
    }
    const refused = aiOff(e); R.errs = (R.errs || 0) + 1; C.busy = false; C.speaker(who, 'idle');
    if (refused) { C.toast('Claude was not allowed, so stakeholders use scripted answers.'); C.render(); return; }
    if (R.errs >= 2) { SET.mode = 'scripted'; C.saveSettings(); C.toast('Claude is not answering, so stakeholders switched to scripted answers.'); }
    C.save(); C.render();
    const e2 = $('#qerr', C.main); if (e2) e2.innerHTML = `<p class="err">${esc(firstName(person(sc, who).name))} stepped out for a minute. Try again.</p>`;
    return;
  }
  const i = R.log.length; const newF = ref.hits.filter(h => !R.found.includes(h));
  // Asking again about something you already have, with nothing new behind it, costs no question.
  // Delivery questions (who pays, data access, owner after launch, go-live sign-off) cost no question either.
  const free = sv ? !!sv.free : isRecap(sc, R, ref) || ref.kind === 'delivery' || ref.kind === 'aside' || (ref.kind === 'nonsense' && !ref.steer); if (!free) R.budget--;
  R.log.push({ i, to: who, q: raw, a: ans, hits: ref.hits, kind: ref.kind, id: ref.id, redirect: ref.redirect, pitch: ref.kind === 'pitch', ...(ref.steer ? { steer: true } : {}), src, at: R.max - R.budget, fresh: newF.length > 0, ...(free ? { free: true } : {}) });
  if (ref.kind === 'pitch') R.pitches.push(i);
  newF.forEach(h => R.found.push(h)); R.draft = '';
  if (typeof rb === 'number') R.budget = rb; // the server's count wins
  // Tier 3 and up flag nothing: a finding gets no chime and no +FINDING emote, so the room doesn't give it away.
  const quiet = sc.tier >= 3 && (ref.kind === 'fact' || ref.kind === 'follow');
  C.speaker(who, quiet ? 'talk' : speakerState(ref.kind));
  if (newF.length) { if (sc.tier <= 2) { sfx('success'); C.newNotes += newF.length; } } // no "new" count on the notebook either
  else if (ref.kind === 'pitch') sfx('fail');
  const sh = sv ? (sv.news ? { id: sv.news_id, text: sv.news } : null) : discoveryShift(sc, R, who); // a server round's news comes from the server
  C.busy = false;
  C.typeNext = { text: ans, instant: streamed };
  C.save(true); C.render();
  if (sh) {
    setTimeout(() => {
      if (!C.R || C.R !== R) return;
      R.found.push(sh.id); R.shiftAt[sh.id] = R.act;
      R.log.push({ i: R.log.length, to: who, q: '', a: sh.text, hits: [sh.id], kind: 'shift', src: 'script', fresh: true });
      C.newNotes++; sfx('alert'); C.speaker(who, 'new_fact'); C.toast(`Something changed: ${firstName(person(sc, who).name)} has news`);
      if (R.scr === 'discovery' && R.with === who) { C.typeNext = { text: sh.text, news: true }; C.render(); } else C.updateTop();
      C.save();
    }, calmMotion() ? 0 : 1400);
  } else if (newF.length && sc.tier <= 2) C.toast(`New finding from ${firstName(person(sc, who).name)}`);
}
function endDiscovery(C) { if (C.R.with) C.speaker(C.R.with, 'idle'); C.R.with = null; C.go('framing'); }

/* ======================= framing: problem card ======================= */
export function scrFraming(C) {
  const sc = C.sc, p = C.R.problem;
  C.main.innerHTML = `<div class="wrap"><div class="card" id="card"><div class="tag">Problem card · about 5 minutes</div><h1>What's the real problem?</h1>
    <p class="mute">Write what ${esc(sc.company)} needs, not what you'd build.</p>
    ${PF.map(f => fieldHTML(p, ...f)).join('')}<div id="perr"></div>${testingRow(C)}</div></div>`;
  const ok = () => !!((p.problem || '').trim() && (p.metric || '').trim());
  bindFields(C, p, () => C.dockEnable(0, ok()));
  bindFrame(C);
  bindFill(C, k => Object.assign(p, JSON.parse(JSON.stringify(sc.samples[k === 'weak' ? 'problem_weak' : 'problem_strong']))));
  C.dock([{ label: 'Lock the problem card', off: !ok(), fn: () => lockProblem(C) }, { label: 'Notebook', ghost: true, fn: () => C.notebook() }]);
}
async function lockProblem(C) {
  const R = C.R, p = R.problem, card = $('#card', C.main);
  if (techProblem(p.problem)) {
    C.R.refusals++; C.save(); sfx('fail'); fx('shake'); shake(card);
    fieldErr(C, '#f_problem', "Say what the customer needs, not what you'd build. Leave the technology out of the problem statement.");
    return;
  }
  C.R.locks.problem = C.R.act; C.R.problemAtLock = JSON.parse(JSON.stringify(p)); C.dockEnable(0, false);
  const r0 = await reactionFor(C, 'problem');
  if (C.R !== R || R.scr !== 'framing') return;
  await stampOn(C, card, r0 && r0.tone);
  if (C.R !== R || R.scr !== 'framing') return;
  const r = storeReact(C, 'problem', r0);
  const news = fireShifts(C.sc, C.R, 'framing');
  if (news.length) { C.newNotes += news.length; sfx('alert'); C.toast(`${firstName(person(C.sc, news[0].holder).name)} has a correction`); }
  C.go('plan'); bubble(C, r);
}

/* ======================= plan + curveball ======================= */
const ST = ['Now', 'Blocked', 'Later'];
function boardHTML(pl) {
  return `<div class="board" aria-label="Release plan">${ST.map(s => `<div class="col ${s.toLowerCase()}" data-column="${s}"><h3>${s}</h3>${pl.parts.map((p, k) => p.trim() && pl.st[k] === s ? `<div class="note" draggable="true" data-note="${k}">${esc(p.length > 70 ? p.slice(0, 68) + '...' : p)}</div>` : '').join('')}</div>`).join('')}</div>`;
}
export function scrPlan(C) {
  const sc = C.sc, R = C.R, pl = R.plan;
  const fnews = shiftsFor(sc, R, ['framing']), edits = cardEdits(R);
  const news = fnews.map(x => memo(C, x)).join('') + (fnews.length ? `<div class="row" style="margin:2px 0 10px;align-items:center;gap:8px"><button class="btn ghost sm" id="editCard">Update the problem card</button>${edits ? '<span class="mute" style="font-size:13px">Card updated after the news.</span>' : ''}</div>` : '');
  const cb = sc.curveball;
  const parts = pl.parts.map((v, k) => `<div class="part"><label class="sr" for="pp${k}">Plan part ${k + 1}</label><input id="pp${k}" data-p="${k}" value="${esc(v)}" placeholder="Part ${k + 1}" autocomplete="off">
    <span class="seg" role="radiogroup" aria-label="Part ${k + 1} status">${ST.map(s => `<button type="button" role="radio" aria-checked="${pl.st[k] === s}" data-s="${k}" data-v="${s}" class="${pl.st[k] === s ? 'on' : ''}">${s}</button>`).join('')}</span></div>`).join('');
  C.main.innerHTML = `<div class="wrap">${calmReact(C, 'problem')}${news}<div class="card" id="card">${R.curve && R.replanSecs === null ? `<div class="tag" style="color:var(--red)">Re-plan: ${esc(cb.from.name)} changed the rules</div>` : '<div class="tag">Plan card · about 10 minutes</div>'}
    <h1>Break it down</h1><p class="mute">Up to five parts. Mark each Now, Blocked or Later. Then pick the first slice you'd ship and how you'd know it worked.</p>
    ${R.curve ? `<div class="memo"><div class="from">${esc(cb.from.name)}, ${esc(cb.from.role)}${cb.from.source ? ` · passing on: ${esc(cb.from.source)}` : ''}</div>${esc(cb.text)}${cb.from.aside ? `<div class="mute" style="font-style:italic;margin-top:4px">“${esc(cb.from.aside)}”</div>` : ''}</div>` : ''}
    <div id="board">${boardHTML(pl)}</div>
    <label class="l">Parts</label>${parts}
    ${fieldHTML(pl, 'slice', 'First slice you would ship', 'Smallest piece that proves value', 2)}${fieldHTML(pl, 'exit', 'Exit criteria', 'The numbers that say it worked', 2)}
    <div id="perr"></div>${testingRow(C)}
    ${SET.testing && !R.curve && curveOn(sc, SET) ? '<button class="btn ghost sm" id="fireC" style="margin-top:6px">Testing: fire the curveball now</button>' : ''}</div></div>`;
  const upBoard = () => { const b = $('#board', C.main); if (b) b.innerHTML = boardHTML(pl); };
  $$('[data-p]', C.main).forEach(el => el.oninput = () => { pl.parts[+el.dataset.p] = el.value; C.save(); upBoard(); maybeCurve(C); });
  $$('[data-s]', C.main).forEach(el => el.onclick = () => { const k = +el.dataset.s; pl.st[k] = el.dataset.v; sfx('click'); C.save(); $$(`[data-s="${k}"]`, C.main).forEach(b => { b.classList.toggle('on', b.dataset.v === pl.st[k]); b.setAttribute('aria-checked', b.dataset.v === pl.st[k]); }); upBoard(); });
  bindFields(C, pl);
  bindPlan(C, upBoard);
  bindFill(C, k => { const s = sc.samples.plan; if (k === 'strong') { pl.parts = [...s.parts, '', '', '', '', ''].slice(0, 5); pl.st = [...s.st, 'Now', 'Now', 'Now', 'Now', 'Now'].slice(0, 5); pl.slice = s.slice; pl.exit = s.exit; } else { pl.parts = ['Build the full solution', 'Launch to everyone', '', '', '']; pl.st = ['Now', 'Now', 'Now', 'Now', 'Now']; pl.slice = 'Everything at once'; pl.exit = 'It works'; } });
  const fc = $('#fireC', C.main); if (fc) fc.onclick = () => fireCurve(C);
  const ec = $('#editCard', C.main); if (ec) ec.onclick = () => editCard(C);
  queueNews(C, shiftsFor(sc, R, ['framing']));
  if (R.curve === 1) queueCurve(C);
  if (planParts(R) >= 2) setTimeout(() => maybeCurve(C), 0);
  C.dock([{ label: 'Lock the plan', fn: () => lockPlan(C) }, { label: 'Notebook', ghost: true, fn: () => C.notebook() }]);
}
// News that lands after the problem card locks (a corrected figure) can be answered on the card: the plan screen reopens it.
// The card is a copy until Save, the technology-in-the-problem rule still holds, and no refusal is counted here.
export function editCard(C) {
  const R = C.R, sc = C.sc, draft = JSON.parse(JSON.stringify(R.problem || {}));
  const news = shiftsFor(sc, R, ['framing']).map(x => `<p class="mute" style="font-size:13px;margin:0 0 6px"><b>${esc(firstName(person(sc, x.holder).name))}:</b> ${esc(x.text)}</p>`).join('');
  C.overlay(`<div class="frame" role="dialog" aria-modal="true" aria-label="Update the problem card" style="max-width:560px;max-height:88vh;overflow:auto">
    <div class="tag">Problem card · after the news</div><h1>Update the problem card</h1>${news}
    ${PF.map(f => fieldHTML(draft, ...f)).join('')}<div id="eerr"></div>
    <div class="row" style="margin-top:12px"><button class="btn" id="ecSave">Save the card</button><button class="btn ghost" id="ecCancel">Cancel</button></div></div>`, ov => {
    $$('[data-k]', ov).forEach(el => el.addEventListener('input', () => { draft[el.dataset.k] = el.value; }));
    $('#ecCancel', ov).onclick = () => C.closeOverlay();
    $('#ecSave', ov).onclick = () => {
      const err = $('#eerr', ov);
      if (!String(draft.problem || '').trim() || !String(draft.metric || '').trim()) { err.innerHTML = '<p class="err" role="alert">The card needs a problem statement and a metric.</p>'; return; }
      if (techProblem(draft.problem)) { sfx('fail'); err.innerHTML = "<p class=\"err\" role=\"alert\">Say what the customer needs, not what you'd build. Leave the technology out of the problem statement.</p>"; return; }
      R.problem = draft; R.cardEdits = (R.cardEdits || 0) + 1; C.save(); C.closeOverlay(); sfx('click'); C.toast('Problem card updated'); C.render();
    };
    const f = $('#f_base', ov); if (f) try { f.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  }, true);
}
const memo = (C, x) => { const p = person(C.sc, x.holder); return `<div class="memo">${por(C, x.holder, 'worried')}<div class="from">News from ${esc(p.name)}, ${esc(p.role)}</div>${esc(x.text)}</div>`.replace('<img class="por ', '<img style="float:left;margin:0 8px 4px 0;width:40px;height:40px" class="por '); };
export function maybeCurve(C) { if (C.R && !C.R.curve && curveOn(C.sc, SET) && planParts(C.R) >= 2) fireCurve(C); }
export function fireCurve(C) {
  const R = C.R; if (!R || R.curve || R.scr !== 'plan') return;
  R.curve = 1; R.curveAt = R.act; R.planBefore = JSON.parse(JSON.stringify(R.plan)); C.save();
  queueCurve(C);
}
const queueCurve = C => { const R = C.R; C.interrupt('curve', () => { if (C.R === R && R.scr === 'plan' && R.curve === 1) showCurve(C); }); };
// The envelope for a curveball: it flies in, the wax seal breaks, the flap opens and the letter slides out (CSS only).
function mailHTML() {
  return '<div class="rd-mail" aria-hidden="true"><div class="back"></div><div class="paper"><i></i><i></i><i></i></div><div class="front"></div><div class="flap"></div><div class="seal"></div></div>';
}
export function showCurve(C) {
  const cb = C.sc.curveball; sfx('alert'); fx('curveball');
  const env = mailHTML();
  letter(C, `<div class="rd-env" role="dialog" aria-modal="true" aria-label="New constraint">${env}<div class="frame letter">
    <div class="tag">A new constraint just landed</div><div class="from">${C.portraitImg(cb.from.id || 'curve', 'worried')}<span><b>${esc(cb.from.name)}</b><br>${esc(cb.from.role)}${cb.from.source ? `<br><span class="mute">Passing on: ${esc(cb.from.source)}</span>` : ''}</span></div>
    <p style="font-size:16px;margin:6px 0 ${cb.from.aside ? 6 : 12}px">${esc(cb.text)}</p>${cb.from.aside ? `<p class="mute" style="font-size:14px;font-style:italic;margin:0 0 12px">“${esc(cb.from.aside)}”</p>` : ''}<p class="mute" style="font-size:13px">Re-plan around it. The re-plan clock is running: two minutes is good.</p>
    <button class="btn" id="gotit" data-ack>Got it, re-plan</button></div></div>`, () => { C.R.replanStart = C.R.act; C.R.curve = 2; sfx('paper'); C.save(); C.render(); });
}
// Scope push: just before the plan locks, a stakeholder asks to add something to the first version. The player answers
// in a few sentences; the answer is scored with the plan (core/scope.js). Not dismissable: it has to be answered.
export function showPush(C) {
  const sp = C.sc.scope_push, p = person(C.sc, sp.from), R = C.R, t0 = Date.now(); sfx('alert'); C.speaker(sp.from, 'new_fact');
  C.overlay(`<div class="frame letter" role="dialog" aria-modal="true" aria-label="${esc(p.name)} has one more ask" style="max-width:560px">
    <div class="tag">Before you lock the plan</div><div class="from">${C.portraitImg(sp.from, 'think')}<span><b>${esc(p.name)}</b><br>${esc(p.role)}</span></div>
    <p style="font-size:16px;margin:6px 0 10px">${esc(sp.text)}</p>
    <label class="l" for="pushAns">What do you say back?</label><textarea id="pushAns" rows="4" placeholder="Answer ${esc(firstName(p.name))} in a few sentences"></textarea>
    <div id="pusherr"></div>${SET.testing ? '<div class="testing row"><span class="mute" style="font-size:12px">Testing:</span><button class="btn ghost sm" data-pfill="strong">Fill strong</button><button class="btn ghost sm" data-pfill="weak">Fill weak</button></div>' : ''}
    <div class="row" style="margin-top:10px"><button class="btn" id="pushSend">Answer and lock the plan</button></div></div>`, ov => {
    const ta = $('#pushAns', ov);
    $$('[data-pfill]', ov).forEach(b => b.onclick = () => { ta.value = b.dataset.pfill === 'strong' ? sp.good_hold : sp.weak_answers[0].text; });
    $('#pushSend', ov).onclick = () => {
      const a = ta.value.trim();
      if (words(a) < 3) { $('#pusherr', ov).innerHTML = `<p class="err" role="alert">Answer ${esc(firstName(p.name))} in at least a sentence.</p>`; try { ta.focus(); } catch (e) { /* ignore */ } return; }
      R.push = { ans: a, secs: Math.round((Date.now() - t0) / 1000) }; C.save(); C.closeOverlay(); C.speaker(sp.from, 'idle'); sfx('paper'); lockPlan(C);
    };
    try { ta.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  });
}
async function lockPlan(C) {
  const R = C.R, pl = R.plan, n = planParts(R);
  if (n < 2 || !pl.slice.trim()) {
    const k = pl.parts.findIndex(p => !p.trim());
    fieldErr(C, n < 2 ? `#pp${k < 0 ? 0 : k}` : '#f_slice', n < 2 ? 'Write at least two parts and a first slice.' : 'Write the first slice you would ship.');
    shake($('#card', C.main)); return;
  }
  if (curveOn(C.sc, SET) && !R.curve) { fireCurve(C); if (R.curve === 1 && !C.overlayEl) showCurve(C); return; }
  if (R.curve === 1) { showCurve(C); return; }
  if (pushOn(C.sc) && !R.push) { showPush(C); return; }
  if (R.replanStart && R.replanSecs === null) R.replanSecs = Math.round((R.act - R.replanStart) / 1000);
  R.locks.plan = R.act; C.dockEnable(0, false);
  const r0 = await reactionFor(C, 'plan');
  if (C.R !== R || R.scr !== 'plan') return;
  await stampOn(C, $('#card', C.main), r0 && r0.tone);
  if (C.R !== R || R.scr !== 'plan') return;
  const r = storeReact(C, 'plan', r0);
  const news = fireShifts(C.sc, R, 'decomposition');
  if (news.length) { C.newNotes += news.length; sfx('alert'); }
  C.go('design'); bubble(C, r);
}

/* ======================= design ======================= */
// The flow, drawn as steps with who does each (rules, a model, a person). On the card a tap changes who; the debrief
// shows yours beside a 4's. It is never scored.
const flowList = (m, tap) => `<ol class="fmap">${m.steps.map((s, k) => {
  const who = WHO[s.who], text = `<span class="ft">${esc(s.t)}</span>`;
  return `<li class="w-${s.who}">${tap ? `<button type="button" class="fw" data-fw="${k}" aria-label="Step ${k + 1}, ${esc(who)}. Tap to change who does it.">${esc(who)}</button>` : `<span class="fw">${esc(who)}</span>`}${text}</li>`;
}).join('')}</ol>${m.more ? `<div class="help">And ${m.more} more line${m.more > 1 ? 's' : ''}.</div>` : ''}`;
function drawFlow(C) {
  const el = $('#fmap', C.main), R = C.R; if (!el || !R) return;
  const m = flowMap(R.design.flow, R.flowTags);
  if (m.steps.length < 2) { el.innerHTML = ''; return; }
  const notes = flowNotes(m);
  el.innerHTML = `<div class="fmt">Your flow, step by step</div>${flowList(m, true)}<div class="help">Tap a label to change who does that step. This drawing isn't scored.</div>${notes.map(n => `<div class="fnote">${esc(n)}</div>`).join('')}`;
  $$('[data-fw]', el).forEach(b => b.onclick = () => {
    const k = +b.dataset.fw, s = m.steps[k], next = WHO_ORDER[(WHO_ORDER.indexOf(s.who) + 1) % WHO_ORDER.length];
    R.flowTags = { ...(R.flowTags || {}), [s.t]: next }; sfx('click'); C.save(); drawFlow(C);
    const again = $(`[data-fw="${k}"]`, el); if (again) again.focus({ preventScroll: true });
  });
}
export function scrDesign(C) {
  const sc = C.sc, R = C.R, board = R.designRoute === 'board' && R.blueprint;
  const d = board ? board.notes : R.design;
  const fresh = fireShifts(sc, R, 'design');
  if (fresh.length) { C.newNotes += fresh.length; sfx('alert'); C.toast(`${firstName(person(sc, fresh[0].holder).name)} stopped by with news`); C.speaker(fresh[0].holder, 'new_fact'); C.save(); }
  const news = shiftsFor(sc, R, ['decomposition', 'design']).map(x => memo(C, x)).join('');
  const c2 = sc.curveball2, c2p = R.curve2 ? person(sc, 'curve2') : null;
  C.main.innerHTML = `<div class="wrap">${calmReact(C, 'plan')}${news}<div class="card" id="card">${R.curve2 && R.redesignSecs === null ? `<div class="tag" style="color:var(--red)">Re-design: ${esc(c2p.name)} added a requirement</div>` : '<div class="tag">Design card · about 15 minutes</div>'}<h1>Design the first slice</h1>
    ${R.curve2 ? `<div class="memo"><div class="from">${esc(c2p.name)}, ${esc(c2p.role)}</div>${esc(c2.text)}</div>` : ''}
    ${designSwitch(R)}
    <label class="l" id="shapeL">Shape</label><div class="shapes" role="radiogroup" aria-labelledby="shapeL">${SHAPES.map(([s, sub]) => `<button type="button" role="radio" aria-checked="${d.shape === s}" class="${d.shape === s ? 'on' : ''}" data-shape="${esc(s)}"><b>${esc(s)}</b><span>${esc(sub)}</span></button>`).join('')}</div>
    ${board ? '<section id="bp" aria-label="Blueprint"></section>' : ''}
    ${DF.map(f => board && f[0] === 'flow' ? fieldHTML(d, 'flow', 'Explain your route', 'What does each step do for this client?', 3)
      : fieldHTML(d, ...f) + (f[0] === 'flow' ? '<div id="fmap"></div>' : '')).join('')}
    <div class="price">Price sheet for practice math: small $0.80 in / $4 out, mid $3 / $15, large $15 / $75 per million tokens. Cached input reads 10% of the input price; batch is 50% off.</div>
    <div id="perr"></div>${board ? '' : testingRow(C)}
    ${SET.testing && !R.curve2 && curve2On(sc, SET) ? '<button class="btn ghost sm" id="fireC2" style="margin-top:6px">Testing: fire the new requirement now</button>' : ''}</div></div>`;
  const ok = () => !!(R.design.shape && (R.design.flow || '').trim());
  const update = () => {
    if (board) updateDesign(C); else drawFlow(C);
    C.dockEnable(0, ok()); C.save(); maybeCurve2(C);
  };
  bindFields(C, d, update);
  bindDesign(C, update);
  if (board) updateDesign(C); else drawFlow(C);
  const f2 = $('#fireC2', C.main); if (f2) f2.onclick = () => fireCurve2(C);
  queueNews(C, shiftsFor(sc, R, ['decomposition', 'design']));
  if (R.curve2 === 1) queueCurve2(C);
  if (designParts(R) >= 2) setTimeout(() => maybeCurve2(C), 0);
  $$('[data-shape]', C.main).forEach(b => b.onclick = () => { d.shape = b.dataset.shape; sfx('click'); C.save(); $$('[data-shape]', C.main).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); update(); });
  bindFill(C, k => { const s = sc.samples[k === 'weak' ? 'design_weak' : 'design_strong']; Object.assign(d, s); d.shape = shapeOf(s.shape); });
  C.dock([{ label: board ? 'Preview blueprint' : 'Lock and show Sam', off: !ok(), fn: () => board ? previewDesign(C, () => lockDesign(C)) : lockDesign(C) }, { label: 'Notebook', ghost: true, fn: () => C.notebook() }]);
}
export function maybeCurve2(C) { if (C.R && !C.R.curve2 && curve2On(C.sc, SET) && designParts(C.R) >= 2) fireCurve2(C); }
export function fireCurve2(C) {
  const R = C.R; if (!R || R.curve2 || R.scr !== 'design' || !curve2On(C.sc, SET)) return;
  R.curve2 = 1; R.curve2At = R.act; R.designBefore = JSON.parse(JSON.stringify(R.design)); C.save();
  queueCurve2(C);
}
const queueCurve2 = C => { const R = C.R; C.interrupt('curve2', () => { if (C.R === R && R.scr === 'design' && R.curve2 === 1) showCurve2(C); }); };
export function showCurve2(C) {
  const c2 = C.sc.curveball2, p = person(C.sc, 'curve2'); sfx('alert'); fx('curveball');
  const env = mailHTML();
  letter(C, `<div class="rd-env" role="dialog" aria-modal="true" aria-label="New requirement">${env}<div class="frame letter">
    <div class="tag">A new requirement, mid-build</div><div class="from">${C.portraitImg(p.id, 'worried')}<span><b>${esc(p.name)}</b><br>${esc(p.role)}</span></div>
    <p style="font-size:16px;margin:6px 0 12px">${esc(c2.text)}</p><p class="mute" style="font-size:13px">Change the design to meet it, and check what else it breaks. The re-design clock is running: three minutes is good.</p>
    <button class="btn" id="gotit" data-ack>Got it, re-design</button></div></div>`, () => { C.R.redesignStart = C.R.act; C.R.curve2 = 2; sfx('paper'); C.save(); C.render(); });
}
async function lockDesign(C) {
  const R = C.R;
  if (curve2On(C.sc, SET) && !R.curve2) { fireCurve2(C); if (R.curve2 === 1 && !C.overlayEl) showCurve2(C); return; }
  if (R.curve2 === 1) { showCurve2(C); return; }
  if (R.redesignStart && R.redesignSecs === null) R.redesignSecs = Math.round((R.act - R.redesignStart) / 1000);
  R.locks.design = R.act; C.dockEnable(0, false);
  const r0 = await reactionFor(C, 'design');
  if (C.R !== R || R.scr !== 'design') return;
  await stampOn(C, $('#card', C.main), r0 && r0.tone);
  if (C.R !== R || R.scr !== 'design') return;
  const r = storeReact(C, 'design', r0);
  R.probes = []; R.probeAns = []; if (R.reacts) delete R.reacts.sam; C.go('review'); bubble(C, r);
  loadProbes(C);
}
export async function loadProbes(C) {
  const R = C.R, sc = C.sc; let p = null;
  if (R.srv) {
    // The server holds the answer key Sam's questions come from (and voices them on the hosted page).
    let v = null; for (let k = 0; k < 3 && !v && C.R === R; k++) { try { v = await srvProbes(sc, R); } catch (e) { v = null; } }
    if (!C.R || C.R !== R) return;
    R.probes = v && Array.isArray(v.probes) && v.probes.length ? v.probes : ['Walk me through how you would know this works before launch.', 'What breaks first, and who notices?'];
    R.probeAns = R.probes.map(() => ''); R.probeSrc = v && v.src === 'claude' ? 'claude' : 'script'; R.judgeQ = v && v.judge_q || '';
    C.typeProbes = true; C.save(); if (R.scr === 'review') C.render(); return;
  }
  if (useAI(SET) && aiServes('default')) { try { p = await aiProbes(AI.fn, sc, R); } catch (e) { aiOff(e); p = null; } }
  if (!C.R || C.R !== R) return;
  R.probes = p || scriptedProbes(sc, R); R.probeAns = R.probes.map(() => ''); R.probeSrc = p ? 'claude' : 'script';
  C.typeProbes = true; C.save(); if (R.scr === 'review') C.render();
}

/* ======================= Sam's review ======================= */
const jRow = (k, v) => `<tr><td style="padding:2px 6px 2px 0">${k}</td><td style="padding:2px 0;text-align:right"><b>${v}</b></td></tr>`;
const judgeTable = j => `<table class="jtab" style="width:100%;border-collapse:collapse;font-size:13px;margin:4px 0 8px">${jRow('Labeled items', esc(j.items))}${j.base ? jRow('Real failures in the set', `${esc(j.fails)} of ${esc(j.n)} (${esc(j.base)})`) : ''}${jRow('People vs people', esc(j.hh))}${jRow('Judge vs people', `${esc(j.jh)} · kappa ${esc(j.kappa)}`)}${jRow('Real failures the judge passed', `${esc(j.passed)} of ${esc(j.fails)}${j.fprCI ? ` (${esc(j.fpr)}, 95% range ${j.fprCI[0]}% to ${j.fprCI[1]}%)` : ''}`)}</table>`;
// A server round's pack carries the judge card the server worked out (the page has no answer key to work it from).
const judgeOf = sc => sc.pack ? (sc.judge || null) : judgeCard(sc);
export function scrReview(C) {
  const R = C.R, jc = judgeOf(C.sc), said = R.reacts && R.reacts.sam, fresh = !!(said && C.samFresh); C.samFresh = false;
  if (!R.probes.length) {
    C.main.innerHTML = `<div class="wrap">${calmReact(C, 'design')}<div class="frame"><div class="dlg">${por(C, 'teammate', 'think', 'lg')}<div><div class="np">Sam Reyes<small>Your teammate, senior FDE</small></div><p class="say thinking"><span class="spin"></span>Sam is reading your design.</p></div></div></div></div>`;
    C.speaker('teammate', 'think'); C.dock([]); return;
  }
  // Once Sam has replied, the answers are what they are: the replies react to them, and the button brings them in.
  const ro = said ? ' readonly aria-readonly="true"' : '', an = fresh && !calmMotion() ? ' anim' : '';
  const reply = (r, k) => r ? reactHTML(C, r, 'reply' + an).replace('class="react', `style="animation-delay:${k * 0.35}s" class="react`) : '';
  C.main.innerHTML = `<div class="wrap">${calmReact(C, 'design')}<div class="frame" id="dlgbox"><div class="dlg">${por(C, 'teammate', said ? said.overall.mood : 'talk', 'lg')}<div><div class="np">Sam Reyes<small>Your teammate · before the executive walks in</small></div>
    <p class="say" id="say0"></p></div></div></div>
    ${R.probes.map((p, k) => `<div class="frame" style="margin-top:10px"><div class="tag">Sam asks</div><p class="say" id="pq${k}" style="min-height:0">${esc(p)}</p><label class="sr" for="pa${k}">Your answer</label><textarea id="pa${k}" data-a="${k}" rows="3" placeholder="Your answer"${ro}>${esc(R.probeAns[k] || '')}</textarea>${said ? reply(said.lines[k], k) : ''}</div>`).join('')}
    ${jc ? `<div class="frame" style="margin-top:10px"><div class="tag">Sam's judge check</div>${judgeTable(jc)}<p class="say" style="min-height:0">${esc(C.sc.answer_key ? judgeQuestion(C.sc, R) : (R.judgeQ || 'Can this judge gate the release?'))}</p><label class="sr" for="jca">Your call on the judge</label><textarea id="jca" rows="3" placeholder="Can it gate the release? What backs it up?"${ro}>${esc(R.judgeCall || '')}</textarea>${said ? reply(said.judge, R.probes.length) : ''}${SET.testing && !said && C.sc.answer_key ? '<div class="testing row"><button class="btn ghost sm" data-jfill="weak">Fill weak</button><button class="btn ghost sm" data-jfill="strong">Fill strong</button></div>' : ''}</div>` : ''}</div>`;
  if (!said) bindReview(C);
  const intro = jc ? 'Before you walk this into the room, two questions and one judge check. Answer like you would to the customer.' : 'Before you walk this into the room, two questions. Answer like you would to the customer.';
  const s0 = $('#say0', C.main);
  if (said) s0.textContent = said.overall.line;
  else if (C.typeProbes) { C.typeProbes = false; C.speaker('teammate', 'talk'); typeOut(s0, intro, { tapTarget: $('#dlgbox', C.main) }).then(() => C.speaker('teammate', 'idle')); } else s0.textContent = intro;
  if (!said) {
    $$('[data-a]', C.main).forEach(el => el.oninput = () => { R.probeAns[+el.dataset.a] = el.value; C.save(); });
    const ja = $('#jca', C.main); if (ja) ja.oninput = () => { R.judgeCall = ja.value; C.save(); };
    $$('[data-jfill]', C.main).forEach(b => b.onclick = () => { R.judgeCall = judgeSamples(C.sc)[b.dataset.jfill]; C.save(); C.render(); });
  }
  if (fresh) { const first = $('.react.reply', C.main); try { first && first.scrollIntoView({ block: 'center', behavior: calmMotion() ? 'auto' : 'smooth' }); } catch (e) { /* jsdom */ } }
  // First press: Sam replies to each answer. Second press: the executive walks in.
  C.dock([{ label: said ? 'Bring them in' : 'Bring in the executive', fn: () => {
    if (!R.reacts || !R.reacts.sam) {
      if (reviewLeft(C, jc, true)) return;
      if (C.samBusy) return; C.samBusy = true;
      reactionFor(C, 'sam').then(sr => { if (C.R !== R) return; C.samBusy = false; storeReact(C, 'sam', sr); C.samFresh = true; sfx('blip'); clearBubble(C); C.render();
        C.speaker('teammate', MOOD_STATE[sr.overall.mood], sr.overall.mood); });
      return;
    }
    sfx('door'); clearBubble(C); C.go('exec'); C.speaker('exec', 'arrive');
  } }]);
}

// Sam's questions and the judge check all need an answer before the executive comes in. On a press with one empty,
// say which in one line and take the player to the first one (the judge check sits below the fold on phones).
function reviewLeft(C, jc, press) {
  const R = C.R, left = R.probes.map((p, k) => (R.probeAns[k] || '').trim() ? null : [`#pa${k}`, `Sam's question ${k + 1}`]).filter(Boolean);
  if (jc && !(R.judgeCall || '').trim()) left.push(['#jca', 'the judge check']);
  if (!press) return left;
  if (!left.length) return 0;
  const say = l => { const n = l.map(x => x[1]); return `Answer ${n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1] : n[0]} first.`; };
  const f = $(left[0][0], C.main);
  let h = $('#rvLeft', C.main); if (!h) { h = document.createElement('p'); h.id = 'rvLeft'; h.className = 'err'; h.setAttribute('role', 'alert'); }
  if (f) f.after(h); else $('.wrap', C.main).appendChild(h);
  h.textContent = say(left); sfx('fail');
  if (!h.dataset.w) { h.dataset.w = 1; const upd = () => { if (!h.isConnected) { C.main.removeEventListener('input', upd); return; } const l = reviewLeft(C, jc, false); if (!l.length) h.remove(); else h.textContent = say(l); }; C.main.addEventListener('input', upd); }
  if (f) { try { f.focus({ preventScroll: true }); } catch (e) { /* ignore */ } try { (f.closest('.frame') || f).scrollIntoView({ block: 'center', behavior: calmMotion() ? 'auto' : 'smooth' }); } catch (e) { /* jsdom */ } }
  return left.length;
}

/* ======================= executive explain-back ======================= */
function hl(t, allow) { const sp = jargonSpans(t, allow); let out = '', i = 0; for (const s of sp) { out += esc(t.slice(i, s.start)) + `<mark class="jg">${esc(t.slice(s.start, s.end))}</mark>`; i = s.end; } return out + esc(t.slice(i)); }
export function scrExec(C) {
  const sc = C.sc, R = C.R, ex = sc.executive;
  const push = sc.pressure && sc.pressure.push ? `<div class="push"><b>${esc(firstName(ex.name))} pushes:</b> ${esc(sc.pressure.push)}</div>` : '';
  C.main.innerHTML = `<div class="wrap"><div class="frame" id="dlgbox"><div class="dlg">${por(C, 'exec', 'worried', 'lg')}<div><div class="np">${esc(ex.name)}<small>${esc(ex.role)}</small></div>
    <p class="say" id="say">${esc(ex.opener)}</p>${push}</div></div></div>
    <div class="frame" style="margin-top:10px"><label class="l" for="xa" style="margin-top:0">Your answer: 120 words or fewer, in plain words</label>
    <textarea id="xa" rows="6" placeholder="What are we doing, what does it get them, and what stays with people?">${esc(R.exec)}</textarea>
    <div class="wc"><div class="meter" id="meter"><i></i></div><span id="wc"></span></div><div id="jg" class="mute" style="font-size:13px;margin-top:4px"></div>
    <div class="preview" id="pv" aria-hidden="true"></div>${SET.testing ? '<div class="testing row"><button class="btn ghost sm" id="smS">Testing: fill strong</button><button class="btn ghost sm" id="smW">Testing: fill weak</button></div>' : ''}</div></div>`;
  const up = () => {
    const n = words(R.exec), j = jargonIn(R.exec, execWords(sc));
    $('#wc', C.main).innerHTML = `<b style="${n > 120 ? 'color:var(--red)' : ''}">${n}</b> / 120 words`;
    const m = $('#meter', C.main); m.classList.toggle('over', n > 120); m.firstChild.style.width = Math.min(100, n / 120 * 100) + '%';
    $('#jg', C.main).innerHTML = j.length ? `${esc(firstName(ex.name))} may not know: <b>${esc(j.join(', '))}</b>` : (n ? 'No jargon spotted.' : '');
    $('#pv', C.main).innerHTML = j.length ? hl(R.exec, execWords(sc)) : '';
    $('#pv', C.main).style.display = j.length ? '' : 'none';
    C.dockEnable(0, n > 0 && n <= 120);
  };
  bindExec(C);
  $('#xa', C.main).oninput = e => { R.exec = e.target.value; C.save(); up(); };
  const s = C.sc.samples && $('#smS', C.main); if (s) s.onclick = () => { R.exec = sc.samples.exec; C.render(); };
  const w = $('#smW', C.main); if (w) w.onclick = () => { R.exec = 'We deploy an agentic LLM pipeline with RAG and evals over your API endpoints to automate everything.'; C.render(); };
  // Bad news lands first: the explain-back waits until the player has written the executive a note about the slip.
  if (badOn(sc) && !R.bad) { C.dock([{ label: 'Send', off: true, fn: () => finishExec(C) }]); if (!C.overlayEl) showBad(C); return; }
  if (C.typeExec) { C.typeExec = false; C.speaker('exec', 'talk'); typeOut($('#say', C.main), ex.opener, { tapTarget: $('#dlgbox', C.main) }).then(() => C.speaker('exec', 'idle')); }
  C.dock([{ label: 'Send', off: true, fn: () => finishExec(C) }]); up();
}
// Bad news: a date slipped (a review ran long, people were pulled away). Someone on the customer's side says so, and
// the player writes the executive a short note before the explain-back (core/badnews.js). The same letter carries a
// security team's no to production access (core/access.js). Not dismissable.
export function showBad(C) {
  const bn = C.sc.bad_news, p = person(C.sc, bn.from), ex = C.sc.executive, R = C.R, t0 = Date.now(); sfx('alert'); C.speaker(bn.from, 'new_fact');
  C.overlay(`<div class="frame letter" role="dialog" aria-modal="true" aria-label="${esc(p.name)} has news about ${isAccess(C.sc) ? 'access' : 'the timeline'}" style="max-width:560px">
    <div class="tag">Before you meet ${esc(firstName(ex.name))}</div><div class="from">${C.portraitImg(bn.from, 'worried')}<span><b>${esc(p.name)}</b><br>${esc(p.role)}</span></div>
    <p style="font-size:16px;margin:6px 0 10px">${esc(bn.text)}</p>
    <label class="l" for="badAns">Write ${esc(firstName(ex.name))} a short note about it</label><textarea id="badAns" rows="5" placeholder="What ${esc(firstName(ex.name))} needs to know, and what you need from them"></textarea>
    <div id="baderr"></div>${SET.testing ? '<div class="testing row"><span class="mute" style="font-size:12px">Testing:</span><button class="btn ghost sm" data-bfill="strong">Fill strong</button><button class="btn ghost sm" data-bfill="weak">Fill weak</button></div>' : ''}
    <div class="row" style="margin-top:10px"><button class="btn" id="badSend">Send the note</button></div></div>`, ov => {
    const ta = $('#badAns', ov);
    $$('[data-bfill]', ov).forEach(b => b.onclick = () => { ta.value = b.dataset.bfill === 'strong' ? bn.good_note : bn.weak_answers[0].text; });
    $('#badSend', ov).onclick = () => {
      const a = ta.value.trim();
      if (words(a) < 3) { $('#baderr', ov).innerHTML = `<p class="err" role="alert">Write ${esc(firstName(ex.name))} at least a sentence.</p>`; try { ta.focus(); } catch (e) { /* ignore */ } return; }
      R.bad = { ans: a, secs: Math.round((Date.now() - t0) / 1000) }; C.save(); C.closeOverlay(); C.speaker(bn.from, 'idle'); sfx('paper'); C.render();
    };
    try { ta.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  });
}
async function finishExec(C) {
  const R = C.R, n = words(R.exec); if ((badOn(C.sc) && !R.bad) || !n || n > 120 || C.execBeat || C.execBusy) return;
  C.execBusy = true; let said; try { said = await reactionFor(C, 'exec'); } finally { if (C.R === R) C.execBusy = false; }
  if (C.R !== R) return;
  R.locks.exec = R.act; sfx('paper');
  const r = storeReact(C, 'exec', said), next = goLiveOn(C.sc) ? 'golive' : selfGradeDue() ? 'selfgrade' : 'judging';
  C.speaker('exec', MOOD_STATE[r.mood], r.mood);
  // The executive answers for about two seconds before the scoring (fast mode, reduced motion and the calm look skip
  // the wait; their line then shows on the next screen).
  if (SET.look === 'calm' || calmMotion()) { C.go(next); return; }
  const say = $('#say', C.main), img = $('#dlgbox .por', C.main), xa = $('#xa', C.main), push = $('.push', C.main);
  if (img) img.src = C.portrait('exec', r.mood);
  if (say) { say.textContent = r.line; say.className = 'say said ' + r.tone; }
  if (push) push.hidden = true;
  if (xa) xa.readOnly = true;
  C.dockEnable(0, false); C.execBeat = true;
  const box = $('#dlgbox', C.main); try { box && box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* jsdom */ }
  setTimeout(() => { C.execBeat = false; if (C.R === R && R.scr === 'exec') C.go(next); }, 2000);
}
// The executive's reply, as plain text, where the two-second beat was skipped.
export const execSaid = C => (SET.look === 'calm' || calmMotion()) && C.R.reacts && C.R.reacts.exec ? reactHTML(C, C.R.reacts.exec) : '';

/* ======================= self-grade ======================= */
export function scrSelf(C) {
  const R = C.R; R.self = R.self || {};
  const draw = () => {
    C.main.innerHTML = `<div class="wrap">${execSaid(C)}<div class="frame"><div class="tag">Before you see the scores</div><h1>Grade yourself</h1>
      <p class="mute">Once in every ten rounds you grade first. The debrief shows how close you were. 1 is weak, 4 is what a strong hire would do.</p>
      ${DIMS.map(([k, l]) => `<div class="grade"><span>${l}</span><span class="opts" role="radiogroup" aria-label="${l}">${[1, 2, 3, 4].map(n => `<button role="radio" aria-checked="${R.self[k] === n}" data-d="${k}" data-n="${n}" class="${R.self[k] === n ? 'on' : ''}">${n}</button>`).join('')}</span></div>`).join('')}</div></div>`;
    $$('[data-d]', C.main).forEach(b => b.onclick = () => { R.self[b.dataset.d] = +b.dataset.n; sfx('click'); C.save(); draw(); });
    const done = DIMS.every(([k]) => R.self[k]);
    C.dock([{ label: 'See the debrief', off: !done, fn: () => C.go('judging') }, { label: 'Skip', ghost: true, fn: () => { R.self = null; C.go('judging'); } }]);
  };
  draw();
}

/* ======================= judging ======================= */
export function scrJudging(C) {
  const R = C.R, sc = C.sc, ai = useAI(SET) && aiServes('complex');
  C.main.innerHTML = `<div class="wrap">${execSaid(C)}<div class="frame"><div class="tag">Hiring committee</div><h1>Scoring your round</h1>
    <div class="steps2"><div><span class="spin"></span>Running the checks</div>${ai ? '<div class="mute">Then ' + esc(AI.backend === 'artifact' ? 'Claude' : AI.label) + ' reads your cards. This can take up to a minute.</div>' : ''}</div></div></div>`;
  C.dock([]);
  if (C.judging) return;
  C.judging = true;
  setTimeout(async () => {
    try {
      if (!C.R || C.R !== R || R.res) return;
      let res = null, err = null;
      if (R.srv && R.srv.id && !R.srv.done) {
        // The server scores the round and sends the whole scenario back for the debrief.
        let v = null, e1 = null; for (let k = 0; k < 3 && !v && C.R === R; k++) { try { v = await srvSubmit(sc, R); } catch (e) { e1 = e; v = null; } }
        if (!C.R || C.R !== R) return;
        if (v && v.result && typeof v.result.avg === 'number') {
          res = v.result; R.srv.done = true; R.srv.board = v.board; R.srv.why = v.why || '';
          if (v.scenario && v.scenario.facts) { C.sc = v.scenario; C.save(); }
        } else if (sc.pack) {
          // No fact sheet here to score with: offer the retry.
          C.main.innerHTML = `<div class="wrap"><div class="frame"><div class="tag">Hiring committee</div><h1>The ${esc(boardName())} didn't answer</h1><p>Your cards are saved. Try scoring again.</p></div></div>`;
          C.dock([{ label: 'Try again', fn: () => { C.judging = false; scrJudging(C); } }]); return;
        } else { R.srv = null; C.toast(`The ${boardName()} didn't score this round, so it's scored here and uploads as self-reported.`); }
        void e1;
      }
      if (!res) ({ res, err } = await judgeRound(C.sc, R, ai ? AI.fn : null));
      if (!C.R || C.R !== R) return;
      if (err) aiOff(err);
      R.res = res; R.rev = 0; C.revealPending = true; C.save();
      // A server round holds no answer key until it's scored, so there the eight weeks play now, before the verdict.
      C.go(goLiveOn(C.sc) && !(R.live && R.live.done) ? 'golive' : 'debrief');
    } finally { if (C.R === R) C.judging = false; }
  }, ai ? 60 : (calmMotion() ? 0 : 700));
}

/* ======================= debrief ======================= */
// Delivery facts: who pays, how long data access takes, who owns it after launch, who signs off on go-live. They
// earn no score; the debrief says which ones the player learned and which a delivery lead would still ask.
function deliveryBlock(sc, R) {
  const ds = sc.delivery || []; if (!ds.length) return '';
  const got = new Set(R.log.filter(l => l.kind === 'delivery').map(l => l.id));
  const row = d => { const ok = got.has(d.id), c = person(sc, d.holder); return `<div class="miss"><div class="k${ok ? ' ok' : ''}">${ok ? 'You asked' : 'Not asked'} · ${esc(d.label)} · ${esc(c.name)}, ${esc(c.role)}</div>${ok ? esc(d.text) : `<div class="mute">A question that finds it: "${esc(d.triggers[0].replace(/^./, x => x.toUpperCase()))}?"</div>`}</div>`; };
  // What was missed stays open; what was asked folds away on a phone (it's what the player already heard).
  const asked = ds.filter(d => got.has(d.id)), missed = ds.filter(d => !got.has(d.id));
  return `<h2>Delivery</h2><p class="mute">These cost no question and earn no score, but a real engagement stalls without them. You asked about ${got.size} of ${ds.length}.</p>${missed.map(row).join('')}${asked.length ? fold(`Delivery facts you asked about (${asked.length})`, asked.map(row).join('')) : ''}`;
}

const vcls = v => /hire/i.test(v) && !/lean/i.test(v) ? 'good' : /no/i.test(v) ? 'bad' : 'mid';
const bar = v => `<span class="bar4" aria-hidden="true"><i class="${v >= 3 ? '' : v >= 2.25 ? 'mid' : 'low'}" data-w="${(v / 4 * 100).toFixed(1)}"></i></span>`;
export function scrDebrief(C) {
  const sc = C.sc, R = C.R, r = R.res; if (!r) { C.go('judging'); return; }
  const vi = BANDS.indexOf(r.verdict), rev = R.rev || 0;
  const animate = C.revealPending && !calmMotion(); C.revealPending = false;
  let h = `<div class="frame"><div class="tag">Debrief · ${esc(sc.company)}</div><h1>The committee's verdict</h1>
    <div class="lamps" id="lamps">${BANDS.map((b, k) => `<div data-k="${k}" class="${!animate && k <= vi ? 'lit' + (k === vi ? ' at' : '') : ''}"><i></i>${esc(b)}</div>`).join('')}</div>
    <div class="tally${animate ? ' counting' : ''}" id="tally" aria-label="Phase scores">${DIMS.map(([k, l]) => `<div class="tl" data-k="${k}"><span>${esc(l)}</span>${bar(r.fin[k])}<b>${r.fin[k].toFixed(2)}</b></div>`).join('')}</div>
    ${r.af.map(a => `<div class="af${animate ? ' counting' : ''}">Auto-fail: ${esc(a)} The verdict is capped at Lean no.</div>`).join('')}
    <div class="verdict ${vcls(r.verdict)}" id="vd" style="${animate ? 'visibility:hidden' : ''}">${esc(r.verdict)}</div>
    <p class="mute" style="text-align:center">Average ${r.avg.toFixed(2)} of 4 · ${howGraded(r)}</p>${liveLine(C)}</div>`;
  if (rev >= 1) h += `<div class="frame sec"><h2>Phase scores</h2>${R.prevTake ? `<div class="g take-kept">${esc(keptLine(R.prevTake, r.fin))}</div>` : ''}${DIMS.map(([k, l]) => `<div class="ph" data-dim="${k}"><div class="t"><b>${l}</b><span class="row" style="gap:8px">${bar(r.fin[k])}<span>${r.fin[k].toFixed(2)}</span></span></div>${selfNote(R, k)}${dimNotes(r, k)}</div>`).join('')}${r.flags.length ? `<div class="flags">Red flags: ${esc(r.flags.join('; '))}</div>` : ''}</div>` + studyNext(r) + draftBlock(sc, R, r);
  if (rev >= 2) {
    // Missed facts first and always open; found ones fold away on a phone so the debrief stays short there.
    const factRow = f => { const ok = R.found.includes(f.id), c = person(sc, f.holder), fo = f.follow_up && R.found.includes(f.id + '+'); return `<div class="miss"><div class="k${ok ? ' ok' : ''}">${ok ? 'Found' : 'Missed'} · ${esc(f.kind)} · ${esc(c.name)}, ${esc(c.role)}</div>${esc(f.short)}${ok ? '' : `<div class="mute">A question that finds it: "${esc(f.hint_q)}"</div>`}${f.follow_up ? `<div class="mute">${fo ? 'You also got the follow-up' : 'Follow-up you could have asked for'}: ${esc(f.follow_up.short || f.follow_up.text)}</div>` : ''}</div>`; };
    const fFound = sc.facts.filter(f => R.found.includes(f.id)), fMissed = sc.facts.filter(f => !R.found.includes(f.id));
    h += `<div class="frame sec"><h2>Facts</h2><p class="mute">You found ${fFound.length} of ${sc.facts.length}.</p>${hintsTaken(R) ? `<p class="mute">You took ${hintsTaken(R)} hint${hintsTaken(R) === 1 ? '' : 's'}, which cost ${hintCost(R).toFixed(2)} off your discovery score.${hintedFinds(R).length ? ` ${hintedFinds(R).length === 1 ? 'One fact' : hintedFinds(R).length + ' facts'} came right after a hint that named who to ask and what about, so ${hintedFinds(R).length === 1 ? 'it' : 'they'} counted for less (half when the hint gave you the question).` : ''}</p>` : ''}` + fMissed.map(factRow).join('') + (fFound.length ? fold(`Facts you found (${fFound.length})`, fFound.map(factRow).join('')) : '');
    const rh = R.log.filter(l => l.kind === 'herring').length; if (rh) h += `<p class="mute">You spent ${rh} question${rh > 1 ? 's' : ''} on a side issue that sounded important but wasn't the problem.</p>`;
    h += deliveryBlock(sc, R);
    const disc = sc.discovery; if (disc && disc.ideal_path) h += side('A strong path', disc.ideal_path.map((x, k) => `<div class="miss">${k + 1}. To ${esc(firstName(person(sc, x.to).name))}: "${esc(x.q)}"</div>`).join('') + (disc.common_misses ? `<p class="mute" style="margin-top:6px">Common misses: ${esc(disc.common_misses.join(' '))}</p>` : ''));
    const fired = (sc.shifts || []).filter(x => R.found.includes(x.id)); const c2r = r.curve2 && sc.curveball2, pr = r.push && sc.scope_push, br = r.bad && sc.bad_news && R.bad;
    if (fired.length || c2r || pr || br) h += `<h2>Mid-round changes</h2>` + (br ? `<div class="miss" data-bad><div class="k${r.bad.score >= 3.5 ? ' ok' : ''}">${esc(badLabel(r.bad))} · ${esc(firstName(person(sc, sc.bad_news.from).name))} ${badWhat(sc)}</div>${esc(sc.bad_news.text)}<div class="mute">Your note to ${esc(firstName(sc.executive.name))}: “${esc(R.bad.ans)}”</div><div class="mute">What a 4 says: ${esc(sc.bad_news.good_note)}</div></div>` : '') + (pr ? `<div class="miss" data-push><div class="k${r.push.score >= 3.5 ? ' ok' : ''}">${esc(pushLabel(r.push))} · ${esc(firstName(person(sc, sc.scope_push.from).name))} asked to add to v1</div>${esc(sc.scope_push.text)}<div class="mute">You said: “${esc(R.push.ans)}”</div><div class="mute">What a 4 says back: ${esc(sc.scope_push.good_hold)}</div></div>` : '') + (c2r ? `<div class="miss"><div class="k${r.curve2.rec >= 3.5 ? ' ok' : ''}">${r.curve2.blocked ? 'Your design still breaks it' : r.curve2.rec >= 3.5 ? 'You re-designed for it' : 'Not reflected in your design'} · ${esc(firstName(person(sc, 'curve2').name))}${R.redesignSecs != null ? ` · ${R.redesignSecs}s` : ''}</div>${esc(sc.curveball2.text)}</div>` : '') + fired.map(x => { const ok = r.shifts && r.shifts.handled.includes(x.id); return `<div class="miss"><div class="k${ok ? ' ok' : ''}">${ok ? 'You adjusted' : 'Not reflected in your cards'} · ${esc(firstName(person(sc, x.holder).name))}</div>${esc(x.short)}<div class="mute">A strong adjustment: ${esc(x.good_adjustment)}</div></div>`; }).join('');
    h += '</div>';
  }
  if (rev >= 3) {
    const st = sc.samples.problem_strong, cb = sc.curveball;
    h += `<div class="frame sec"><h2>Your card beside a 4</h2>${side('Problem and metric', `<div class="vs"><div><small>Your problem</small>${esc(R.problem.problem || '-')}<br><br><small>Your metric</small>${esc(R.problem.metric || '-')}</div><div class="four"><small>A 4</small>${esc(st.problem)}<br><br><small>Metric</small>${esc(st.metric)}</div></div>${r.problem_note ? `<p class="mute">${esc(r.problem_note)}</p>` : ''}`, true)}
      <h2>The plan a 4 writes</h2><div class="vs"><div class="four" style="grid-column:1/-1">${(sc.answer_key.reference_decomposition || []).map(esc).join('<br>')}<br><br><small>After the curveball</small>${esc(cb.good_recovery)}${cb.ripple ? `<br><br><small>What it ripples into</small>${esc(cb.ripple)}` : ''}${(cb.weak_recoveries || []).length ? `<br><br><small>Weak recoveries</small>${cb.weak_recoveries.map(w => esc(w.plan) + ' ' + esc(w.why)).join('<br>')}` : ''}</div></div>
      ${designBlock(sc, R)}${c2Block(sc, R)}${evalBlock(sc, R, r)}
      ${side('Your explanation beside a 4', `<div class="vs"><div><small>You</small>${esc(R.exec)}</div><div class="four"><small>A 4</small>${esc(sc.samples.exec)}</div></div>${r.exec_note ? `<p class="mute">${esc(r.exec_note)}</p>` : ''}`)}</div>`;
  }
  if (rev >= 4) {
    // Options show in a per-round order (seeded by the company and the round's start, kept in the round so a resume
    // shows the same order); each button keeps the option's own index as data-o, which is what R.ship stores.
    const sh = sc.ship; if (!isOrder(R.shipOrder, sh.options.length)) R.shipOrder = seededOrder(sh.options.length, `${sc.id}:${R.started}`);
    h += `<div class="frame sec"><h2>Ship question</h2><p>${esc(sh.prompt)}</p><div class="opts2">${R.shipOrder.map(k => `<button data-o="${k}" class="${R.ship === null ? '' : k === sh.correct ? 'right' : k === R.ship ? 'pick' : ''}"${R.ship !== null ? ' disabled' : ''}>${esc(sh.options[k])}</button>`).join('')}</div>${R.ship !== null ? `<div class="reveal">${R.ship === sh.correct ? 'Right. ' : 'Not quite. '}${esc(sh.answer_4)}</div>` : ''}</div>`; }
  if (rev >= 5) h += `<div class="frame sec"><h2>Your takeaway</h2><p class="mute">One thing you'll do differently next round. You need it to close the round.</p><label class="sr" for="tk">Takeaway</label><textarea id="tk" rows="3">${esc(R.take)}</textarea></div>`;
  C.main.innerHTML = `<div class="wrap" style="display:grid;gap:12px">${h}</div>`;
  // bars grow in
  requestAnimationFrame(() => requestAnimationFrame(() => $$('.bar4 i', C.main).forEach(i => { if (!i.closest('.tally.counting')) i.style.width = i.dataset.w + '%'; })));
  const lamps = $$('#lamps > div', C.main), vd = $('#vd', C.main);
  const lit = () => { lamps.forEach((l, k) => { if (k <= vi) { l.classList.add('lit'); if (k === vi) l.classList.add('at'); } }); vd.style.visibility = 'visible'; };
  if (animate) {
    // The committee counts it up: each phase bar fills in turn with a note pitched to its score, auto-fails stamp in,
    // a short pause, then the lamps and the verdict. Every tick is a real score; the bigger moment goes to better work.
    fx('reveal');
    const rows = $$('#tally .tl', C.main), afs = $$('.af.counting', C.main), STEP = 260;
    rows.forEach((row, k) => setTimeout(() => { if (!row.isConnected) return; row.classList.add('in'); const v = r.fin[row.dataset.k] || 1; sfx('blip', { pitch: 0.6 + (v - 1) / 3 * 0.9 }); const i = $('.bar4 i', row); if (i) i.style.width = i.dataset.w + '%'; }, STEP * (k + 1)));
    const t0 = STEP * (rows.length + 1);
    afs.forEach((a, k) => setTimeout(() => { if (!a.isConnected) return; a.classList.add('in'); sfx('stamp', { pitch: 0.7 }); }, t0 + 300 * k));
    const t1 = t0 + 300 * afs.length + 350; // the pause before the verdict
    lamps.forEach((l, k) => { if (k <= vi) setTimeout(() => { if (!l.isConnected) return; l.classList.add('lit'); sfx('blip'); if (k === vi) { l.classList.add('at'); vd.style.visibility = 'visible'; vd.classList.add('pop'); sfx(vi >= 3 ? 'success' : vi === 0 ? 'fail' : 'stamp'); if (vi >= 3) { fx('confetti'); confetti(C, vi === 4 ? 70 : 36); } } }, t1 + 380 * k); });
  } else { lit(); $$('#tally .tl, .af.counting', C.main).forEach(x => x.classList.add('in')); }
  bindLessons(C);
  $$('[data-o]', C.main).forEach(b => b.onclick = () => { R.ship = +b.dataset.o; sfx(R.ship === sc.ship.correct ? 'success' : 'fail'); C.save(); C.render(); });
  const tk = $('#tk', C.main); if (tk) tk.oninput = () => { R.take = tk.value; C.save(); C.dockEnable(0, !!R.take.trim()); };
  const labels = ['Show phase scores', 'Show the facts', 'Compare with a 4', 'Answer the ship question', 'Write your takeaway'];
  const next = () => { R.rev = rev + 1; sfx('paper'); C.save(); C.render(); setTimeout(() => { const secs = $$('.sec', C.main); const last = secs[secs.length - 1]; if (last) last.scrollIntoView({ behavior: calmMotion() ? 'auto' : 'smooth', block: 'start' }); }, 40); };
  bindDraft(C);
  const dk = rev === 1 && !R.d2 && !R.guided ? draftCard(sc, R) : null; // the guided round keeps to Sam's walk-through
  if (R.d2 && R.d2.open && !R.d2.done) C.dock([{ label: 'Score my second draft', fn: () => submitDraft(C) }, { label: 'Skip it', ghost: true, fn: () => { R.d2.open = false; R.d2.skipped = true; C.save(); C.render(); } }]);
  else if (dk) C.dock([{ label: 'Try a second draft · 3 min', fn: () => openDraft(C, dk) }, { label: labels[1], ghost: true, fn: () => { R.d2 = { k: dk, skipped: true }; next(); } }]);
  else if (rev < 5) { if (rev === 4 && R.ship === null) C.dock([]); else C.dock([{ label: labels[rev], fn: next }]); }
  else C.dock([{ label: 'Close the round', off: !R.take.trim(), fn: () => C.closeRound() }]);
}
// Second draft (core/redraft.js): one rewrite of the weakest card, after the phase scores and before a 4 is shown.
function draftBlock(sc, R, r) {
  const d = R.d2; if (!d || d.skipped && !d.done) return '';
  const lab = DRAFT_LABEL[d.k] || 'card';
  if (d.done) {
    const up = d.after > d.before, cls = up ? 'good' : d.after === d.before ? 'mid' : 'bad';
    return `<div class="frame sec d2 d2-done" id="d2"><div class="tag">Second draft · ${esc(lab)}</div>
      <div class="d2-score ${cls}"><span>${d.before.toFixed(2)}</span><b aria-hidden="true">→</b><span class="d2-after">${d.after.toFixed(2)}</span></div>
      <p style="text-align:center">${esc(draftLine(d))}</p>${d.after < 4 && d.gap ? `<div class="g"><small class="lab">What would move it further</small> ${esc(d.gap)}</div>` : ''}
      <p class="mute sm">Practice only: the committee's verdict and your record stay as they were.</p></div>`;
  }
  const add = (r.add && r.add[d.k]) || (r.gap || {})[d.k] || '';
  const fields = draftFields(d.k, R, sc).map((f, i) => `<label class="l" for="d2-${i}">${esc(f.label)}</label>${f.asked ? `<p class="mute sm" style="margin:0 0 4px">${esc(f.asked)}</p>` : ''}<textarea id="d2-${i}" data-d2="${esc(f.path)}" rows="${f.rows}">${esc((d.vals || {})[f.path] ?? f.value)}</textarea>`).join('');
  return `<div class="frame sec d2" id="d2"><div class="tag">Second draft · about three minutes · <span id="d2clock" aria-live="off"></span></div><h2>Rewrite your ${esc(lab.toLowerCase())}</h2>
    <p class="mute">Your committee score stays as it is. See how far one rewrite moves the scripted checks before you see what a 4 writes.</p>
    ${add && !PRAISED.test(add) ? `<div class="g"><small class="lab">What a 4 would add</small> ${esc(add)}</div>` : ''}${fields}</div>`;
}
function openDraft(C, k) {
  const R = C.R; R.d2 = { k, open: true, at: Date.now(), vals: Object.fromEntries(draftFields(k, R).map(f => [f.path, f.value])) };
  sfx('paper'); C.save(); C.render();
  setTimeout(() => { const el = $('#d2', C.main); if (el) { el.scrollIntoView({ behavior: calmMotion() ? 'auto' : 'smooth', block: 'start' }); const t = $('textarea', el); if (t) t.focus({ preventScroll: true }); } }, 40);
}
function submitDraft(C) {
  const R = C.R, sc = C.sc, d = R.d2; if (!d || d.done) return;
  const res = scoreDraft(sc, R, d.k, d.vals || {});
  Object.assign(d, res, { done: true, open: false, secs: Math.round((Date.now() - (d.at || Date.now())) / 1000) });
  sfx(res.after > res.before ? 'success' : 'paper'); if (res.after > res.before && !calmMotion()) fx('reveal');
  C.save(); C.render();
  setTimeout(() => { const el = $('#d2', C.main); if (el) el.scrollIntoView({ behavior: calmMotion() ? 'auto' : 'smooth', block: 'center' }); }, 40);
}
function bindDraft(C) {
  const R = C.R, d = R.d2; if (!d || !d.open || d.done) return;
  $$('[data-d2]', C.main).forEach(t => { t.oninput = () => { d.vals = d.vals || {}; d.vals[t.dataset.d2] = t.value; C.save(); }; });
  const clock = $('#d2clock', C.main); if (!clock) return;
  const tick = () => {
    if (!clock.isConnected) { clearInterval(iv); return; }
    const left = Math.max(0, DRAFT_SECS - Math.floor((Date.now() - d.at) / 1000));
    clock.textContent = left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left` : "time's up, score it when you're ready";
  };
  const iv = setInterval(tick, 1000); tick();
}
// Confetti in the page itself, so it shows over the debrief on wide screens (the office canvas sits behind it there).
function confetti(C, n) {
  if (calmMotion() || SET.reducedMotion || !C.main) return;
  const box = document.createElement('div'); box.className = 'rd-confetti'; box.setAttribute('aria-hidden', 'true');
  const cols = ['#f2c14e', '#3f8f50', '#3c6db0', '#c0504d', '#e9e4d4'];
  for (let i = 0; i < n; i++) { const p = document.createElement('i'); p.style.left = (Math.random() * 100).toFixed(1) + '%'; p.style.background = cols[i % cols.length]; p.style.animationDelay = (Math.random() * 0.5).toFixed(2) + 's'; p.style.setProperty('--dx', ((Math.random() - 0.5) * 120).toFixed(0) + 'px'); p.style.setProperty('--r', (Math.random() * 720 - 360).toFixed(0) + 'deg'); box.appendChild(p); }
  (C.shell || C.main).appendChild(box); setTimeout(() => box.remove(), 2600);
}
function c2Block(sc, R) {
  const c2 = sc.curveball2; if (!R.curve2 || !c2) return '';
  return `<h2>The design a 4 writes after ${esc(firstName(person(sc, 'curve2').name))}'s requirement</h2><div class="vs"><div class="four" style="grid-column:1/-1">${esc(c2.good_recovery)}${c2.ripple ? `<br><br><small>What it ripples into</small>${esc(c2.ripple)}` : ''}${(c2.weak_recoveries || []).length ? `<br><br><small>Weak recoveries</small>${c2.weak_recoveries.map(w => esc(w.plan) + ' ' + esc(w.why)).join('<br>')}` : ''}</div></div>`;
}
function evalBlock(sc, R, r) {
  const parts = r.evalParts || [], ev = sc.answer_key.eval || {}, j = judgeCard(sc);
  if (!parts.length && !ev.eval_set) return '';
  const row = x => `<div class="miss"><div class="k${x.ok ? ' ok' : ''}">${x.ok ? 'Covered' : x.part ? 'Partly' : 'Missing'} · ${esc(x.label)}</div>${x.ok ? '' : `<div class="mute">${esc(x.tip)}</div>`}</div>`;
  const c = ev.judge_calibration;
  return `<h2>Your eval plan, part by part</h2>${parts.map(row).join('')}
    ${side('Your eval plan beside a 4', `<div class="vs"><div><small>Your evals</small>${esc((R.design || {}).evals || '-')}${R.judgeCall ? `<br><br><small>Your call on the judge</small>${esc(R.judgeCall)}` : ''}</div><div class="four"><small>Eval set</small>${esc(ev.eval_set || '')}<br><br><small>Graders</small>${esc(ev.graders || '')}${c ? `<br><br><small>Judge check</small>${esc(c.items || '')}: people agree ${esc(j.hh)}, judge ${esc(j.jh)}, kappa ${esc(c.judge_kappa)}, passed ${esc(c.judge_passed_fails)} of ${esc(c.human_fails)} real failures` : ''}${ev.judge_verdict ? `<br><br><small>The call</small>${esc(ev.judge_verdict)}` : ''}${ev.ship_rule ? `<br><br><small>Ship rule</small>${esc(ev.ship_rule)}` : ''}</div></div>`)}`;
}
// A side-by-side block: open on wide screens; on a phone a closed <details> so the debrief stays short. The first
// one (the problem card) stays open everywhere.
const narrow = () => { try { return matchMedia('(max-width: 600px)').matches; } catch (e) { return false; } };
function side(title, body, open) {
  return `<details class="side"${open || !narrow() ? ' open' : ''}><summary><h2>${esc(title)}</h2></summary>${body}</details>`;
}
// A list the player already knows (facts found, delivery questions asked): open on wide screens, a closed one-line
// <details> on a phone.
function fold(title, body) {
  return `<details class="fold"${narrow() ? '' : ' open'}><summary>${esc(title)}</summary>${body}</details>`;
}
// The design card beside the answer key's design: shape, steps, tools and safety.
function designBlock(sc, R) {
  const d = R.design || {}, k = sc.answer_key.design || {}; if (!k.shape && !(k.steps || []).length) return '';
  const tools = (k.tools || []).map(t => `${t.name} (${t.access}${t.note ? ', ' + t.note : ''})`).join('; ');
  const mm = flowMap(d.flow, R.flowTags), fm = flowMap((k.steps || []).join('\n')), drawn = mm.steps.length > 1 && !mm.more;
  const mine = [['Shape', d.shape], ['Flow', d.flow], ['Tools', d.tools], ['Safety', d.safety]].filter(x => String(x[1] || '').trim());
  const flowOf = v => drawn ? flowList(mm) + (mm.picks.length ? `<div class="help">${mm.picks.map(esc).join('<br>')}</div>` : '') : esc(v) + '<br><br>';
  const line = mm.steps.length ? flowCompare(mm, fm) : '';
  return side('Your design beside a 4', `<div class="vs"><div>${mine.length ? mine.map(([l, v]) => `<small>${l}</small>${l === 'Flow' ? flowOf(v) : esc(v) + '<br><br>'}`).join('') : '-'}</div><div class="four"><small>Shape</small>${esc(k.shape || '')}${fm.steps.length ? `<br><br><small>Steps</small>${flowList(fm)}` : '<br><br>'}${tools ? `<small>Tools</small>${esc(tools)}` : ''}${(k.safety_controls || []).length ? `<br><br><small>Safety</small>${k.safety_controls.map(esc).join('<br>')}` : ''}</div></div>${line ? `<div class="fline">${esc(line)}</div>` : ''}`);
}
// How the round was graded, in the debrief's own words.
function howGraded(r) {
  if (r.how === 'claude-first') return 'Claude graded against the rubric (70%), kept within a point of the scripted checks (30%)';
  if (r.judged) return 'scripted checks (60%) plus Claude\'s read (40%)';
  return 'from the scripted checks';
}
// Under each dimension: the grounding cap when it fired, what a 4 would add (Claude's line, or the scripted gap),
// and the words of the player's that Claude's score rests on.
const PRAISED = /^(Strong coverage|Solid framing|Good decomposition|Strong design|A plan a reviewer|Clear and short)/;
function dimNotes(r, k) {
  const add = (r.add && r.add[k]) || r.gap[k] || '', fin = r.fin[k];
  let h = '';
  const ug = (r.ungrounded || []).includes(k), gl = groundGap(k, (r.lists || []).includes(k));
  if (ug) h += `<div class="g gcap">${(r.capped || []).includes(k) ? `Capped at ${GROUND_CAP}. ` : ''}${esc(gl)}</div>`;
  if (ug && add === gl) { /* said above */ } else h += fin < 4 && add && !PRAISED.test(add) ? `<div class="g"><small class="lab">What a 4 would add</small> ${esc(add)}</div>` : `<div class="g">${esc(add)}</div>`;
  if (r.evidence && r.evidence[k]) h += `<div class="g mute ev">Scored on your words: "${esc(r.evidence[k])}"</div>`;
  return h;
}
// Lessons for the round's lowest scores, opened in the Learning Center.
function studyNext(r) {
  const rows = lessonsForRound(r); if (!rows.length) return '';
  const lab = Object.fromEntries([...DIMS, ...WEAK]);
  return `<div class="frame sec lc-next"><h2>Study next</h2><p class="mute">Lessons for your lowest scores this round. Each takes about five minutes.</p>${rows.map(x => `<div class="miss"><div class="k">${esc(lab[x.key] || x.key)} · ${x.v.toFixed(2)}</div><button class="btn ghost sm" data-lesson="${x.id}">Lesson: ${esc(lessonOf(x.id).title)}</button></div>`).join('')}</div>`;
}
function bindLessons(C) { $$('[data-lesson]', C.main).forEach(b => { b.onclick = () => { sfx('paper'); C.learn(b.dataset.lesson); }; }); }
function selfNote(R, k) { if (!R.self || !R.self[k]) return ''; const d = R.self[k] - R.res.fin[k]; return `<div class="g mute">You gave yourself ${R.self[k]}. ${Math.abs(d) <= 0.5 ? 'Close to the committee.' : d > 0 ? 'Higher than the committee.' : 'Lower than the committee.'}</div>`; }

/* ======================= locked company ======================= */
export function scrLocked(C, s) {
  C.main.innerHTML = `<div class="wrap"><div class="frame"><div class="tag">Reception</div><h1>${esc(s.company)}</h1>
    <p>${esc(s.title)}. This is a tier ${s.tier} engagement, and you're at tier ${PRO.tier}.</p>
    <p class="mute">Move up by playing Hire rounds on different days. Or turn on practice mode to play any company now; practice rounds still count toward your history.</p></div></div>`;
  C.dock([{ label: 'Turn on practice mode', fn: () => { C.setSetting('practiceAll', true); C.startRound(s.id, true); } }, { label: 'Leave', ghost: true, fn: () => C.exitOffice(s.id) }]);
}

export { aiLabel };
