// A landing in the Spire, on screen: the control room. The wall (score by day, score by type), what the customer told
// you, six evidence cards of which you may open two or three, then your call: the cause and the move. After each call the
// chart runs on four days so you see what it did. Rules and numbers: core/tower-cases.js; the saved run: core/tower.js.
import { uiW } from '../ui/scale.js';
import './side.css';
import { esc } from '../core/text.js';
import { CARDS, CARD_IDS, CAUSES, wallOf, reading, actionLabel, theoryLine, defendCase, needs } from '../core/tower-cases.js';
import { currentRun, openCard, callShift, nextShift, tellSponsor, shiftResult, rulesOf, masterOf, defendLanding, landingDefended } from '../core/tower.js';
import { $, $$, sfx, glyph } from './dom.js';
import { factsHTML, faceOf, still, defendHTML, bindDefend, refocus } from './side.js';
import { earning } from './sidekit.js';
import { dayChart, rowChart, beforeNow, spark, shareBars, agoStrip, bindTips } from './tower-charts.js';

// What you have ticked but not called yet, and the "why" questions after the last change. Not saved: a reload clears it.
let draft = null, why = null, flip = null;
const draftOf = run => { const key = `${run.n}:${run.seed}:${run.i}`; if (!draft || draft.key !== key) draft = { key, causes: [], act: null }; return draft; };

const SIDE = 350, GAP = 14; // the column with what the customer said, beside the wall on a wide screen
const winW = () => (window.innerWidth ? uiW() : 1280), wide = () => winW() >= 1000;
const roomW = () => { const all = Math.min(1168, Math.max(300, winW() - 44)); return wide() ? all - SIDE - GAP : all; };

const LAMP = { ok: glyph('check'), no: glyph('close') };
export function lampsHTML(run, what = 'marks win the landing') {
  const need = rulesOf(run.n).clear, got = run.res.filter(x => x && x.ok).length;
  return `<div class="tc-lamps" role="img" aria-label="${got} of ${run.total} so far. ${need} of ${run.total} ${what}."><span>${Array.from({ length: run.total }, (_, i) => { const x = run.res[i]; return `<i class="${x ? (x.ok ? 'ok' : 'no') : ''}">${x ? LAMP[x.ok ? 'ok' : 'no'] : ''}</i>`; }).join('')}</span><small>${need} of ${run.total} ${what}</small>${run.cs ? doubtLine(run) : ''}</div>`;
}
// The changes along one line: done (right or wrong), now, still to come.
function trackHTML(run) {
  const cs = run.cs, steps = cs.shifts.map((c, k) => {
    const st = run.steps[k], m = st && st.act ? shiftResult(cs, k, st).marks : null, now = k === run.i && !run.done;
    const word = m ? (m.cause && m.act ? 'Held' : m.cause || m.act ? 'Half right' : 'Missed') : now ? 'Now' : 'To come';
    return `<li class="${m ? (m.cause && m.act ? 'ok' : m.cause || m.act ? 'half' : 'no') : now ? 'now' : ''}"${now ? ' aria-current="step"' : ''}><i>${m ? (m.cause && m.act ? glyph('check') : m.cause || m.act ? '½' : glyph('close')) : k + 1}</i><span><b>Days ${c.startDay + 1}–${c.startDay + 14}</b><small>${m ? `${word}: ${esc(CAUSES[c.cause].short)}` : word}</small></span></li>`;
  });
  if (cs.tell) { const now = run.i >= cs.shifts.length && !run.done, t = run.tell != null; steps.push(`<li class="${t ? (run.tell === cs.tell.answer ? 'ok' : 'no') : now ? 'now' : ''}"><i>${t ? (run.tell === cs.tell.answer ? glyph('check') : glyph('close')) : cs.shifts.length + 1}</i><span><b>The report</b><small>${t ? 'Said' : now ? 'Now' : 'To come'}</small></span></li>`); }
  return `<ol class="tc-track" aria-label="The changes on this landing">${steps.join('')}</ol>`;
}
export function sayHTML(run, line, mood) {
  const m = masterOf(run.n);
  return `<div class="tc-boss tw-master">${faceOf(m.id, m.title, m.seed, mood, m.name)}<div><b>${esc(m.name)}</b> <span class="mute sm">${esc(m.title)}</span><p class="tw-say">${esc(line)}</p></div></div>`;
}
const doubtLine = run => { const m = masterOf(run.n), got = run.res.filter(x => x && x.ok).length, left = Math.max(0, Math.round(100 * (1 - got / rulesOf(run.n).clear)));
  return `<div class="tw-doubt"><span class="sm">${esc(m.name)}: ${left > 66 ? 'not convinced' : left > 33 ? 'wavering' : left > 0 ? 'nearly there' : 'convinced'}</span><i><b style="width:${left}%"></b></i></div>`; };

/* ---------- the wall ---------- */
const P = x => `${Math.round(x * 100)}%`;
function wallHTML(c, after) {
  const w = wallOf(c), W = roomW(), two = wide(), a = two ? Math.round(W * 0.56) - 34 : W - 26, b = two ? W - Math.round(W * 0.56) - 40 : W - 26;
  const s = c.sys, now = w.rows[0], tile = (v, l) => `<div><b>${v}</b><small>${esc(l)}</small></div>`;
  return `<div class="tc-wall"><header class="tc-head"><div class="tc-id"><b><i aria-hidden="true"></i>${esc(s.company)}</b><small>The system ${esc(s.does)}. An LLM judge scores a sample.</small></div>
      ${tile(s.volume.toLocaleString('en-US'), `${s.items} a day`)}${tile(P(now.now), 'passed now')}${tile(P(now.was), 'passed before')}</header>
    <section class="tc-panel"><h3>The judge's score, day by day</h3><p class="tc-sub">Share it passed, of ${w.perDay} scored a day. 19 normal days in 20 fall in the grey band. Diamonds are outside it.</p>
      <div class="tc-plot">${dayChart(w, c, { width: a, after, height: two ? 196 : 0 })}</div></section>
    <section class="tc-panel"><h3>The same score, by type of work</h3><p class="tc-sub">The last 4 days against the 10 before. The number is the change in points.</p>
      <div class="tc-plot">${rowChart(w.rows, { width: b, rowH: two ? 36 : 44 })}</div>${beforeNow}</section>
    <details class="tc-nums"><summary>See the numbers</summary><div class="tc-tw"><table class="cr-tbl"><thead><tr><th></th><th>Before</th><th>Last 4 days</th></tr></thead><tbody>${w.rows.map(r => `<tr><th>${esc(r.name)}</th><td>${P(r.was)} ± ${Math.round(r.wasM * 100)} (${r.wasN})</td><td>${P(r.now)} ± ${Math.round(r.nowM * 100)} (${r.nowN})</td></tr>`).join('')}</tbody></table>
      <table class="cr-tbl"><thead><tr><th>Day</th><th>Score</th></tr></thead><tbody>${w.score.map((v, i) => `<tr><th>${c.startDay + i + 1}</th><td>${P(v)}</td></tr>`).join('')}</tbody></table></div></details></div>`;
}

/* ---------- the evidence ---------- */
// 12 x 12 glyphs, filled squares: [x, y, w, h]
const GLYPH = {
  people: [[2, 1, 3, 3], [7, 1, 3, 3], [1, 5, 5, 5], [6, 5, 5, 5]], tools: [[5, 0, 2, 2], [2, 2, 8, 1], [1, 3, 1, 6], [10, 3, 1, 6], [2, 9, 8, 1], [5, 4, 1, 3], [5, 6, 3, 1]],
  index: [[1, 1, 4, 9], [7, 1, 4, 9], [5, 2, 2, 9]], deploys: [[5, 1, 2, 7], [3, 3, 2, 2], [7, 3, 2, 2], [1, 9, 10, 2]], mix: [[1, 6, 2, 5], [5, 2, 2, 9], [9, 4, 2, 7]], traces: [[1, 1, 10, 2], [1, 5, 7, 2], [1, 9, 9, 2]],
};
const cardPic = id => `<svg class="tc-gl" viewBox="0 0 12 12" aria-hidden="true">${GLYPH[id].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`).join('')}</svg>`;

function cardBody(id, c, W) {
  const x = c.cards[id];
  if (id === 'people') return `<div class="tc-plot">${rowChart([{ name: 'People', was: x.peopleWas / 100, now: x.people / 100 }, { name: 'The judge', was: x.judgeWas / 100, now: x.judge / 100 }], { width: W, first: false, names: 66 })}</div><p class="tc-key"><span><i class="was"></i>last check</span><span><i class="now"></i>this week</span></p>
    <table class="cr-tbl"><thead><tr><th>This week's ${x.N}</th><th>People pass</th><th>People fail</th></tr></thead><tbody><tr><th>Judge passes</th><td>${x.a}</td><td>${x.b}</td></tr><tr><th>Judge fails</th><td>${x.c}</td><td>${x.d}</td></tr></tbody></table><p class="sm">They agree on ${x.agree}%. It was ${x.agreeWas}% at the last check.</p>`;
  if (id === 'tools') return `<p class="tc-sub">Slowest calls, in seconds</p><div class="tc-plot">${spark(x.p95, { width: W, start: c.startDay })}</div>
    <table class="cr-tbl"><thead><tr><th></th><th>Before</th><th>Now</th></tr></thead><tbody><tr><th>Tries per request</th><td>${x.tries[0]}</td><td>${x.tries[1]}</td></tr><tr><th>Ran out of time</th><td>${x.timeouts[0]}%</td><td>${x.timeouts[1]}%</td></tr><tr><th>${esc(x.tool)} a day</th><td>${x.sends[0]}</td><td>${x.sends[1]}</td></tr></tbody></table>`;
  if (id === 'index') return `<div class="tc-plot">${agoStrip(x, { width: W })}</div><p class="tc-key"><span><i class="load"></i>loaded for it to read</span><span><i class="chg"></i>a page changed</span></p>
    <ul class="tc-list"><li><b>Last loaded</b> ${x.age === 0 ? 'today' : x.age === 1 ? 'yesterday' : `${x.age} days ago`}. It is meant to happen every day.</li>${x.changed.map(h => `<li><b>${esc(h.page)}</b> changed ${h.ago} days ago${h.about ? `. It is used for ${esc(h.about)}` : ''}.</li>`).join('')}</ul>`;
  if (id === 'deploys') return `<ul class="tc-list rel">${x.rows.map(v => `<li><b>${esc(v.name)}</b> <span class="mute">day ${c.startDay + v.day + 1}</span><br>${esc(v.what)}.<br><span class="tc-tag">Touches: ${esc(v.scope.toLowerCase() === 'every type' ? 'every type of work' : v.scope)}</span></li>`).join('')}</ul>`;
  if (id === 'mix') return `<div class="tc-plot">${shareBars(x, { width: W })}</div><p class="tc-key"><span><i class="was"></i>before</span><span><i class="now"></i>last 4 days</span></p>`;
  return `<ol class="tc-traces">${x.rows.map(t => `<li><span class="tc-tag">${esc(t.type)}</span><dl><dt>In</dt><dd>${esc(t.came)}</dd><dt>Out</dt><dd>${esc(t.went)}</dd></dl><p>${esc(t.note)}</p></li>`).join('')}</ol>`;
}
function evidenceHTML(run, c, st, locked) {
  const left = run.cs.looks - st.open.length, W = roomW(), per = wide() ? 2 : 1, cw = Math.floor((W - 20 - (per - 1) * 10) / per) - 28;
  const open = st.open.map(id => `<article class="tc-card open${flip === id && !still() ? ' flip' : ''}" data-open="${id}" tabindex="-1"><h4>${cardPic(id)}${esc(CARDS[id].label)}</h4>${cardBody(id, c, Math.max(240, Math.min(460, cw)))}</article>`).join('');
  const shut = CARD_IDS.filter(id => !st.open.includes(id)).map(id => `<button class="tc-card shut" data-card="${id}">${cardPic(id)}<span><b>${esc(CARDS[id].label)}</b><small>${esc(CARDS[id].what)}</small></span></button>`).join('');
  return `<section class="tc-ev" data-at="cards"><h3>Evidence <span class="tc-looks">${locked ? `You opened ${st.open.length}` : left > 0 ? `You may open ${left}${st.open.length ? ' more' : ` of these ${CARD_IDS.length}`}` : 'That was your last one'}</span></h3>
    ${open ? `<div class="tc-open" data-n="${st.open.length}">${open}</div>` : ''}${locked ? '' : left > 0 ? `<div class="tc-shut">${shut}</div>` : `<p class="mute sm">Left closed: ${CARD_IDS.filter(id => !st.open.includes(id)).map(id => esc(CARDS[id].label.toLowerCase())).join(', ')}.</p>`}</section>`;
}

/* ---------- the call ---------- */
function callHTML(run, c, st) {
  const d = draftOf(run), two = run.cs.pairs, none = !st.open.length;
  const cause = id => `<button role="${two ? 'checkbox' : 'radio'}" aria-checked="${d.causes.includes(id)}" data-cause="${id}"><i aria-hidden="true"></i><span>${esc(CAUSES[id].label)}</span></button>`;
  const act = id => `<button role="radio" aria-checked="${d.act === id}" data-act="${id}"><i aria-hidden="true"></i><span>${esc(actionLabel(id, c))}</span></button>`;
  return `<section class="tc-call"><div data-at="cause"><h3>What caused it?${two ? ' <small>One, or two at once</small>' : ''}</h3><div class="tc-opts" role="${two ? 'group' : 'radiogroup'}" aria-label="The cause">${c.causeOpts.map(cause).join('')}</div></div>
    <div data-at="move"><h3>What do you do?</h3><div class="tc-opts" role="radiogroup" aria-label="Your move">${c.actOpts.map(act).join('')}</div></div></section>
    <div class="tc-foot"><ol class="tc-steps" aria-label="What to do on this change">${stepsHTML(run, st, d)}</ol><span class="sm">${d.causes.length && d.act ? (none ? 'You have opened nothing, and a guess earns no marks.' : 'You can\'t change it after this.') : ''}</span><button class="btn" id="tcCall"${d.causes.length && d.act ? '' : ' disabled'}>Make the call</button></div>`;
}
// The bar at the bottom: the four things to do, each a way there, with a tick when it is done.
function stepsHTML(run, st, d) {
  const step = (at, name, done, note, small) => `<li><button data-jump="${at}" class="${done ? 'done' : ''}">${done ? glyph('check') : ''}<b>${name}</b><b class="few" aria-hidden="true">${small}</b><small>${note}</small></button></li>`;
  return step('wall', 'Read the wall', false, 'look first', 'Wall') + step('cards', 'Open cards', st.open.length >= run.cs.looks, `${st.open.length} of ${run.cs.looks}`, 'Cards') + step('cause', 'Name the cause', !!d.causes.length, d.causes.length ? 'picked' : 'not yet', 'Cause') + step('move', 'Choose a move', !!d.act, d.act ? 'picked' : 'not yet', 'Move');
}
function resultHTML(run, c, st) {
  const o = shiftResult(run.cs, run.i, st), m = o.marks, names = c.causes.map(x => CAUSES[x].label.toLowerCase()).join(', and ');
  const missed = needs(c).filter(id => !st.open.includes(id)).map(id => CARDS[id].label);
  const causeWhy = o.causeOk && !m.shown ? `Right, but nothing you opened rules out the others, so it earns no mark. You needed: ${missed.join(' and ')}.` : o.causeOk ? `You had it. ${o.truth}` : `It was this: ${names}.${missed.length ? ` The place to look was: ${missed.join(' and ')}.` : ''}`;
  const li = (on, label, why) => `<li class="${on ? 'on' : 'off'}"><i>${on ? glyph('check') : glyph('close')}</i><span><b>${label}</b> ${esc(why)}</span></li>`;
  const act = o.actOk && !m.act ? `${o.did} It was the right move, made on a guess, so no mark.` : o.did;
  return `<section class="tc-res" role="status"><h3>Four days later</h3><ul>${li(m.cause, 'The cause.', causeWhy)}${li(m.act, 'Your move.', act)}</ul>
    ${o.causeOk && m.shown ? '' : `<p>${esc(o.truth)}</p>`}${o.actOk ? '' : `<p class="tc-better"><b>What fitted:</b> ${esc(actionLabel(c.act, c))}. The customer had said: “${esc(c.facts.find(f => f.about === c.cause).says)}”</p>`}
    <p class="tc-cost">${o.after.bad ? `About ${o.after.bad.toLocaleString('en-US')} ${esc(run.cs.sys.items)} went wrong or were held up after your move.` : `Nothing more went wrong after your move.`}</p>
    <button class="btn" id="tcNext">${run.i + 1 < run.cs.shifts.length ? 'Two weeks later' : run.cs.tell ? 'Report to the sponsor' : 'Defend your calls'}</button></section>`;
}
function tellHTML(run) {
  const t = run.cs.tell, done = run.tell != null;
  return `<section class="tc-tell"><h3>${esc(run.cs.sys.sponsor.charAt(0).toUpperCase() + run.cs.sys.sponsor.slice(1))} asks about those last two weeks. What do you say?</h3><div class="sd-opts">${t.options.map((o, k) => `<button data-tell="${k}" class="${done ? (k === t.answer ? 'right' : k === run.tell ? 'wrong' : 'dim') : ''}"${done ? ' disabled' : ''}><kbd>${done && k === t.answer ? glyph('check') : done && k === run.tell ? glyph('close') : k + 1}</kbd><span>${esc(o)}</span></button>`).join('')}</div>
    ${done ? `<div class="sd-because ${run.tell === t.answer ? 'ok' : 'no'}" role="status"><b>${run.tell === t.answer ? 'That is the one.' : 'Not that one.'}</b> ${esc(t.why)}</div><button class="btn" id="tcNext">Defend your calls</button>` : ''}</section>`;
}
const opener = (run, c) => (run.i === 0 ? masterOf(run.n).intro : `It has moved again. ${run.steps[run.i - 1] && shiftResult(run.cs, run.i - 1, run.steps[run.i - 1]).actOk ? 'Your last call held, so this is something new.' : 'They cleaned up after the last one without you. This is something new.'}`);

export function caseHTML(run, notes = '') {
  const cs = run.cs, s = cs.sys;
  const top = `<div class="tc-top">`, sys = `<p class="tc-sys"><b>${esc(s.company)}</b> The system ${esc(s.does)}: about ${s.volume.toLocaleString('en-US')} a day. An LLM judge scores a sample.</p>`;
  if (why) return `${top}${sayHTML(run, 'You\'ve made your calls. Now tell me why.', 'talk')}${lampsHTML(run)}</div>${trackHTML(run)}${defendHTML(why, `${masterOf(run.n).name} asks`)}`;
  if (run.i >= cs.shifts.length) return `${top}${sayHTML(run, 'One more thing, and it is only words. Choose them well.', 'talk')}${lampsHTML(run)}</div>${trackHTML(run)}${sys}${tellHTML(run)}`;
  const c = cs.shifts[run.i], st = run.steps[run.i] || { open: [], causes: [], act: null }, locked = !!st.act, m = masterOf(run.n), r = locked ? shiftResult(cs, run.i, st) : null;
  const both = r && r.marks.cause && r.marks.act, line = locked ? (both ? m.right : m.wrong)[(run.seed + run.i) % 3] : opener(run, c);
  return `${top}${sayHTML(run, line, locked ? (both ? 'happy' : 'worried') : 'talk')}${lampsHTML(run)}</div>${trackHTML(run)}
    <div class="tc-room${locked ? ' told' : ''}"><div class="tc-w" data-at="wall">${wallHTML(c, r && r.after.score)}</div>
      <div class="tc-aside">${locked ? resultHTML(run, c, st) : factsHTML([...c.facts.map(f => ({ who: f.who, says: f.says })), { who: 'A guess from their team', says: theoryLine(c) }]) + notes}</div>
      ${evidenceHTML(run, c, st, locked)}</div>
    ${locked ? '' : callHTML(run, c, st)}<div class="row tc-leave"><button class="btn ghost sm" id="twLeave">Stop for now</button></div>`;
}

// redraw() draws the sheet again; done(result) runs when the landing is scored and defended.
export function bindCase(pane, run, redraw, done, leave) {
  pane.classList.add('sd-pane', 'tc-pane'); bindTips(pane); flip = null;
  const d = draftOf(run), again = sel => { redraw(); refocus(sel); };
  $$('[data-card]', pane).forEach(b => { b.onclick = () => { const id = b.dataset.card; if (!openCard(id)) return; flip = id; sfx('paper'); redraw(); const el = $(`#round [data-open="${id}"]`); if (el) { try { el.focus({ preventScroll: true }); } catch (e) { /* ignore */ } el.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' }); } }; });
  $$('[data-cause]', pane).forEach(b => { b.onclick = () => { const id = b.dataset.cause; d.causes = d.causes.includes(id) ? d.causes.filter(x => x !== id) : run.cs.pairs ? [...d.causes, id].slice(-2) : [id]; sfx('blip'); again(`[data-cause="${id}"]`); }; });
  $$('[data-act]', pane).forEach(b => { b.onclick = () => { d.act = b.dataset.act; sfx('blip'); again(`[data-act="${d.act}"]`); }; });
  $$('[data-jump]', pane).forEach(b => { b.onclick = () => { const el = $(`[data-at="${b.dataset.jump}"]`, pane); if (el) { sfx('click'); el.scrollIntoView({ block: 'start', behavior: still() ? 'auto' : 'smooth' }); } }; });
  const arrows = (sel, e) => { const all = $$(sel, pane), i = all.indexOf(document.activeElement), k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (i < 0 || !k) return false; e.preventDefault(); all[(i + k + all.length) % all.length].focus(); return true; };
  const call = $('#tcCall', pane); if (call) call.onclick = () => { const m = callShift(d.causes, d.act); if (!m) return; sfx(m.cause && m.act ? 'success' : 'fail'); redraw(); pane.scrollTop = 0; refocus('#tcNext'); };
  $$('[data-tell]', pane).forEach(b => { b.onclick = () => { const r = tellSponsor(+b.dataset.tell); if (!r) return; sfx(r.ok ? 'success' : 'fail'); again('#tcNext'); }; });
  const nx = $('#tcNext', pane); if (nx) nx.onclick = () => { const r = nextShift(); if (!r) return; sfx('paper'); if (!r.more) why = { key: run.seed, n: run.n, r, qs: defendCase(run.cs), picks: [], i: 0 }; redraw(); pane.scrollTop = 0; refocus(['[data-why="0"]', '[data-tell="0"]', '[data-card]']); };
  let onWhy = null;
  if (why) onWhy = bindDefend(pane, why, again, () => { const w = why; why = null; if (w.r.cleared) earning(() => defendLanding(w.n, w.picks.filter((p, i) => p === w.qs[i].answer).length)); done(w.r); });
  pane.onkeydown = e => { if (onWhy && onWhy(e)) return; if (arrows('[data-cause]', e) || arrows('[data-act]', e)) return; if (/^[1-4]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) { const b = $(`[data-tell="${+e.key - 1}"]`, pane); if (b && !b.disabled) { e.preventDefault(); b.click(); } } };
  const lv = $('#twLeave', pane); if (lv) lv.onclick = () => leave();
}
export const defending = () => !!why;
export const dropWhy = () => { why = null; };

// Each change again, on the result.
export function recapHTML(run) {
  return run.cs.shifts.map((c, k) => { const st = run.steps[k]; if (!st || !st.act) return ''; const o = shiftResult(run.cs, k, st), full = o.marks.cause && o.marks.act;
    return `<div class="tc-recap ${full ? 'ok' : 'no'}"><b>${full ? glyph('check') : glyph('close')} Days ${c.startDay + 1}–${c.startDay + 14}: ${esc(c.causes.map(x => CAUSES[x].label).join(' · '))}</b><p>${esc(o.truth)}</p><p class="mute sm">${esc(o.key)}</p></div>`; }).join('');
}
export const sealFor = n => (landingDefended(n) ? '<span class="sd-seal" title="You cleared this landing and could say what decided it">Defended</span>' : '');

// Test hook: the page tests play the change on the wall well from here (the answers are in the page code anyway).
if (typeof window !== 'undefined') window.__spire = () => { const run = currentRun(), c = run && run.cs && run.cs.shifts[run.i]; return c ? { needs: needs(c), causes: c.causes, act: c.act, tell: null } : { tell: run && run.cs && run.cs.tell ? run.cs.tell.answer : null, why: why && !why.picks[why.i] ? why.qs[why.i].answer : null }; };
