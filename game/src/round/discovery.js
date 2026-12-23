// Discovery: walking the floor, talking to someone, asking one question at a time, looking at things. The numbered scripted
// talks are hud/speech.js (script); what an object shows is looks.js; the walking HUD is floor.js.
import { esc, firstName } from '../core/text.js';
import { SET, calmMotion } from '../core/settings.js';
import { demeanor } from '../core/demeanor.js';
import { AI, useAI, aiOff, aiServes } from '../core/ai.js';
import { srvAsk, srvHint, pendingAsk, takeEarned, boardName } from '../core/board.js';
import { scriptedRef, refText, gatedRef, aiSay, speakerState, elaborateRef, isRecap, isFree } from '../core/referee.js';
import { steerQ } from '../core/sense.js';
import { lessonOf } from '../core/lessons.js';
import { discoveryShift, person, discoveries } from '../core/round-state.js';
import { $, $$, sfx, fx, typeOut, discTags, later } from './dom.js';
import { hintState, nextHint, hintsShown, hintsTaken } from '../core/hints.js';
import { ledBy, backLine, seenNotes } from '../core/floor.js';
import { walkHUD, bindWalk, walking, floorOn, stepAway, roam, docName, plainFloor, bindPlain, placeOf } from './floor.js';
import { bindLeads } from './steps/leads.js';
import { por, bindLessons } from './screens.js';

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
    <div class="hint-row">${st.can ? `<button class="btn ghost sm" id="hint">${label}</button>` : ''}${note ? `<span class="mute hint-note">${note}</span>` : ''}<button class="btn ghost sm hint-mode" id="hintMode" aria-label="Hint mode: ${mode}. Click to switch.">Hints: ${mode === 'hard' ? 'Hard' : 'Easy'}</button></div>
    ${shown.length ? `<div class="hint-row hint-lc"><span class="mute">Stuck on what to ask?</span><button class="btn ghost sm" data-lesson="discovery">Lesson: ${esc(lessonOf('discovery').title)}</button></div>` : ''}</div>`;
}
/* ======================= discovery ======================= */
export function scrDiscovery(C) {
  const sc = C.sc, R = C.R, w = R.with, c = w && sc.cast.find(x => x.id === w);
  const used = R.max - R.budget;
  const pips = Array.from({ length: R.max }, (_, i) => `<i class="${i < used ? 'used' : ''}"></i>`).join('');
  const hint = hintPanel(sc, R), left = R.budget, asked = R.log.filter(l => l.q).length; // some questions are free, so asked and left need not add up
  const budget = `<div class="budget${left <= 3 ? ' low' : ''}" aria-label="${left} of ${R.max} questions left"><span>${asked} asked · ${left} left</span><span class="pips">${pips}</span></div>`;
  if (walking(C)) {
    const disc = R.scr === 'discovery';
    C.main.innerHTML = walkHUD(C, { por, hint: disc ? hint : '', budget: disc ? budget : '' }); bindWalk(C); if (disc) bindHints(C);
    C.dock(disc ? finishDock(C) : [{ label: `Back to ${docName(R.scr)}`, fn: () => roam(C, false) }]); return;
  }
  const newBy = id => R.log.some(l => l.to === id && l.fresh);
  const chips = sc.cast.map((x, k) => `<button class="chip${x.id === w ? ' on' : ''}" data-id="${x.id}" aria-pressed="${x.id === w}">${por(C, x.id, x.id === w ? 'talk' : 'neutral')}<span><span class="nm">${esc(firstName(x.name))}</span><span class="rl">${esc(x.role)}</span></span>${k < 9 ? `<span class="key" aria-hidden="true">${k + 1}</span>` : ''}${newBy(x.id) ? '<span class="dot" title="New"></span>' : ''}</button>`).join('');
  let body = '';
  if (!c) body = `<div class="frame"><p class="say">Pick someone to talk to.${SET.look === 'pixel' ? ' Click a name, or press 1 to ' + Math.min(9, sc.cast.length) + '.' : ''}</p><p class="mute" style="font-size:13px">Ask one question at a time. Each costs one of your ${R.max}. Ask about their work, not about what you'd build.</p></div>`;
  else {
    const lines = R.log.filter(l => l.to === w);
    // News that landed right after your question shows under the answer, so your question and its answer stay up.
    const tail = lines[lines.length - 1], prev = lines[lines.length - 2];
    const news = tail && tail.kind === 'shift' && prev && prev.q ? tail : null, last = news ? prev : tail;
    const disc = discoveries(sc, R);
    const earlier = lines.slice(0, Math.max(0, lines.length - (news ? 2 : 1)));
    const mood = demeanor(news ? lines.slice(0, -1) : lines); // their face follows how the talk is going
    const welcome = C.back && C.back.has(w), saw = R.budget > 0 && seenNotes(sc, R).slice(-4).reverse();
    const kindTag = !last ? '' : disc[last.i] ? discTags(disc[last.i]) : last.kind === 'pitch' ? '<span class="kind pitch">You pitched</span>' : last.kind === 'list' ? '<span class="kind pitch">Too many topics at once</span>' : last.kind === 'nonsense' ? `<span class="kind pitch">${last.steer ? 'Instructions, not a question' : 'Not a question'}</span>` : '';
    body = `<div class="frame" id="dlgbox"><div class="dlg">${por(C, w, mood, 'lg')}<div>
      <button type="button" class="dlg-x" id="dlgX" aria-label="Step away from ${esc(firstName(c.name))}">\u00d7</button><div class="np">${esc(c.name)}<small>${esc(c.role)} · ${esc(placeOf(sc, c))}</small></div>
      ${welcome ? `<p class="say">${esc(backLine(sc, w))}</p>${last ? '<div class="mute" style="font-size:13px;margin-top:6px">Where you left off</div>' : ''}` : ''}
      ${last && last.q ? `<div class="mute" style="font-size:13px;margin-top:6px">You: ${esc(last.q)}</div>` : ''}
      <p class="say" id="say">${esc(last ? last.a : c.greet)}</p>${kindTag}
      ${last && last.q ? `<button class="btn ghost sm pin" data-i="${last.i}" style="margin-top:6px">${R.pins.includes(last.i) ? 'Pinned' : 'Pin this answer'}</button>` : ''}
      ${news ? `<div class="news-bubble"><div class="tag">Then, news from ${esc(firstName(c.name))}</div><p class="say" id="sayNews">${esc(news.a)}</p>${disc[news.i] ? discTags(disc[news.i]) : ''}</div>` : ''}
    </div></div>
    ${R.budget > 0 ? `<div class="compose"><label class="sr" for="q">Your question to ${esc(firstName(c.name))}</label><textarea id="q" rows="2" placeholder="Ask ${esc(firstName(c.name))} one question" enterkeyhint="send">${esc(R.draft || '')}</textarea><button class="btn" id="ask">Ask</button></div>${saw && saw.length ? `<div class="raise"><span>Bring up</span>${saw.map(x => `<button type="button" data-raise="${esc(`I was looking at "${x.look.title}".`)}">${esc(x.look.title)}</button>`).join('')}</div>` : ''}<div id="qerr"></div>`
      : `<p class="err">That's all the time they have today.</p>`}
    ${earlier.length ? `<details class="history"><summary>Earlier with ${esc(firstName(c.name))} (${earlier.length})</summary><div class="tr">${earlier.map(l => `${l.q ? `<div class="me">${esc(l.q)}</div>` : ''}<div class="them${disc[l.i] ? ' found' : ''}">${esc(l.a)}${l.q ? ` <button class="btn ghost sm pin" data-i="${l.i}">${R.pins.includes(l.i) ? 'Pinned' : 'Pin'}</button>` : ''}${disc[l.i] ? `<div>${discTags(disc[l.i])}</div>` : ''}</div>`).join('')}</div></details>` : ''}
    </div>`;
  }
  const tq = SET.testing && c && sc.answer_key ? `<div class="testing"><div class="mute" style="font-size:12px">Testing: quick questions for ${esc(firstName(c.name))}</div><div class="row">${sc.facts.filter(f => f.holder === w).map(f => `<button class="btn ghost sm tq" data-q="${esc(f.hint_q)}">${esc(f.id)}</button>`).join('')}<button class="btn ghost sm tq" data-q="We could build an AI agent to do this for you.">Pitch</button></div></div>` : '';
  C.main.innerHTML = `<div class="wrap">${budget}
    <div class="chips" role="group" aria-label="Stakeholders">${chips}</div>${body}${hint}${tq}${floorOn() ? '' : plainFloor(C)}</div>`;
  $$('.chip', C.main).forEach(el => el.onclick = () => pick(C, el.dataset.id));
  $$('.pin', C.main).forEach(el => el.onclick = () => { const i = +el.dataset.i; R.pins = R.pins.includes(i) ? R.pins.filter(x => x !== i) : [...R.pins, i]; sfx('click'); C.save(); C.render(); });
  $$('.tq', C.main).forEach(el => el.onclick = () => { const q = $('#q', C.main); if (q) { q.value = el.dataset.q; R.draft = q.value; } });
  const q = $('#q', C.main);
  if (q) { q.oninput = () => { R.draft = q.value; C.save(); }; q.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask(C); } }; }
  const a = $('#ask', C.main); if (a) a.onclick = () => ask(C);
  bindLeads(C); bindHints(C); bindPlain(C);
  const x = $('#dlgX', C.main); if (x) x.onclick = () => stepAway(C);
  $$('[data-raise]', C.main).forEach(b => b.onclick = () => {
    // What you looked at goes in front of the question you were writing. Another thing you looked at takes its place; your own words never go.
    const q2 = $('#q', C.main); if (!q2) return; sfx('click'); let mine = q2.value; $$('[data-raise]', C.main).forEach(x => { if (mine.startsWith(x.dataset.raise)) mine = mine.slice(x.dataset.raise.length); });
    R.draft = q2.value = `${b.dataset.raise} ${mine.trimStart()}`; q2.focus(); try { q2.setSelectionRange(q2.value.length, q2.value.length); } catch (e) { /* ignore */ } C.save(); });
  C.dock(finishDock(C));
  // Type the latest answer once.
  const say = $('#say', C.main);
  const tgt = C.typeNext && C.typeNext.news ? $('#sayNews', C.main) : say;
  if (tgt && c && C.typeNext) { const t = C.typeNext; C.typeNext = null; if (t.news) try { tgt.parentElement.scrollIntoView({ block: 'nearest', behavior: calmMotion() ? 'auto' : 'smooth' }); } catch (e) { /* jsdom */ } typeOut(tgt, t.text, { instant: t.instant, tapTarget: $('#dlgbox', C.main) }).then(() => C.speaker(w, 'idle')); }
}
function bindHints(C) {
  const sc = C.sc, R = C.R;
  const h = $('#hint', C.main); if (h) h.onclick = () => {
    if (!R.srv) { if (nextHint(sc, R, SET.hints)) { sfx('paper'); C.save(); C.render(); } return; }
    h.disabled = true;
    srvHint(R, SET.hints).then(v => { if (C.R !== R) return; if (v && Array.isArray(v.hints)) { R.hints = v.hints; R.hintUsed = R.hints.length > 0; } if (v && typeof v.hint_left === 'number') R.srv.hintLeft = v.hint_left; if (v && v.hint) sfx('paper'); C.save(); C.render(); })
      .catch(() => { h.disabled = false; C.toast(`The ${boardName()} didn't answer. Try the hint again.`); });
  };
  bindLessons(C);
  const hm = $('#hintMode', C.main); if (hm) hm.onclick = () => { sfx('click'); C.setSetting('hints', SET.hints === 'hard' ? 'easy' : 'hard'); };
}
function finishDock(C) {
  const R = C.R; let armed = false;
  return [{ label: R.budget > 0 ? 'Finish discovery' : 'Write the problem card', ghost: R.budget > 0, fn: (btn) => { if (R.budget > 0 && !armed) { armed = true; btn.textContent = `Finish with ${R.budget} question${R.budget === 1 ? '' : 's'} left?`; return; } endDiscovery(C); } }, { label: 'Notebook', ghost: true, fn: () => C.notebook() }];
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
  later(C, 40, () => { const q = $('#q', C.main); try { if (q && matchMedia('(hover:hover)').matches) q.focus(); } catch (e) { /* ignore */ } });
}
export async function ask(C, qText) {
  const R = C.R, sc = C.sc;
  if (C.busy || !R || R.budget <= 0 || !R.with) return;
  const q = $('#q', C.main); const raw = String(qText != null ? qText : (q && q.value) || '').trim(); const err = $('#qerr', C.main);
  if (!raw) { if (err) err.innerHTML = '<p class="err">Type a question first.</p>'; return; }
  // A pending answer is not a spent question. Save the draft before the request and commit the reply and its cost together.
  const who = R.with; C.busy = true; if (R.srv) { R.draft = raw; pendingAsk(R, who, raw); } C.save(true); sfx('click');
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
      const e2 = $('#qerr', C.main); if (e2) e2.innerHTML = `<p class="err">The ${esc(boardName())} didn't answer. Ask it again: if it did get through, it won't count twice.</p>`;
      return;
    }
    const refused = aiOff(e); R.errs = (R.errs || 0) + 1; C.busy = false; C.speaker(who, 'idle');
    if (refused) { C.toast('Claude was not allowed, so stakeholders use scripted answers.'); C.render(); return; }
    if (R.errs >= 2) { SET.mode = 'scripted'; C.saveSettings(); C.toast('Claude is not answering, so stakeholders switched to scripted answers.'); }
    C.save(); C.render();
    const e2 = $('#qerr', C.main); if (e2) e2.innerHTML = `<p class="err">${esc(firstName(person(sc, who).name))} stepped out for a minute. Try again.</p>`;
    return;
  }
  if (C.back) C.back.delete(who);
  const i = R.log.length; const newF = ref.hits.filter(h => !R.found.includes(h));
  // Asking again about something you already have, with nothing new behind it, costs no question.
  // Delivery questions (who pays, data access, owner after launch, go-live sign-off) cost no question either.
  const free = sv ? !!sv.free : isFree(sc, R, ref); if (!free) R.budget--;
  // You looked before you asked: the question that lands it is on the house at tier 1 and 2, and never counts against you.
  const led = free ? null : ledBy(sc, R, newF), house = !!led && sc.tier <= 2 && !sv; if (house) R.budget++;
  R.log.push({ i, to: who, q: raw, a: ans, hits: ref.hits, kind: ref.kind, id: ref.id, redirect: ref.redirect, pitch: ref.kind === 'pitch', ...(ref.steer ? { steer: true } : {}), src, at: R.max - R.budget, fresh: newF.length > 0, ...(free || house ? { free: true } : {}), ...(led ? { led } : {}) });
  if (ref.kind === 'pitch') R.pitches.push(i);
  newF.forEach(h => R.found.push(h)); R.draft = ''; delete R.pendingAsk;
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
      if (!C.R || C.R !== R || R.found.includes(sh.id)) return; // a second quick question must not bring it twice
      R.found.push(sh.id); R.shiftAt[sh.id] = R.act;
      R.log.push({ i: R.log.length, to: who, q: '', a: sh.text, hits: [sh.id], kind: 'shift', src: 'script', fresh: true });
      C.newNotes++; sfx('alert'); C.speaker(who, 'new_fact'); C.toast(`Something changed: ${firstName(person(sc, who).name)} has news`);
      if (R.scr === 'discovery' && R.with === who) { C.typeNext = { text: sh.text, news: true }; C.render(); } else C.updateTop();
      C.save();
    }, calmMotion() ? 0 : 450);
  } else if (newF.length && sc.tier <= 2) C.toast(house ? `You had looked first, so ${firstName(person(sc, who).name)} didn't count that one` : `New finding from ${firstName(person(sc, who).name)}`);
}
export function endDiscovery(C) { if (C.R.with) C.speaker(C.R.with, 'idle'); C.R.with = null; C.go('framing'); }

