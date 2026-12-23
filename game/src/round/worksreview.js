// The design review at Blueprint Works, on screen: three people from the customer ask about the drawing, one question at
// a time, with a pin on the part they mean. You answer in your own words, or take the part off. Then traffic runs.
// The questions and the grading live in core/worksreview.js; works.js opens this from the drafting board.
import { bus } from '../bus.js';
import { esc } from '../core/text.js';
import { syncSoon } from '../core/team.js';
import { AI, useAI, aiOff, aiServes, withTimeout } from '../core/ai.js';
import { SET } from '../core/settings.js';
import { briefById, briefNow, reqChips, partById, newSeed, askedBefore, keptBefore, finishReview } from '../core/works.js';
import { newFlow } from '../core/flow.js';
import { runFlow } from './board.js';
import { REVIEW_N, tryWithout, reviewOf, reviewCast, startReview, reviewDone, takeOff, nextQuestion, scoreAnswer, blendAnswer, gradePrompt, wantsPush,
  backLine, verdictLine, settle, letGo, judgeReview, sayBack, heardBack, keepsOf } from '../core/worksreview.js';
import { $, sfx, specFor, portraitURL } from './dom.js';

const VERDICT = { defended: ['Defended', 'ok'], partly: ['Partly', 'mid'], not: ['Not yet', 'no'] };
const finePointer = () => { try { return matchMedia('(pointer: fine)').matches; } catch (e) { return true; } };
const live = () => useAI(SET) && aiServes('default');
const face = (id, who, mood) => { const c = reviewCast(id, who); return `<img class="por" src="${portraitURL(specFor({ id }, c.id, c.role), mood, c.name, id + c.id)}" alt="">`; };

// Their numbers. At the table a tap puts one into the answer.
export const numbersHTML = (id, tap) => `<div class="wk-nums"><span class="wk-ncap">Their numbers${tap ? '<i>click to quote</i>' : ''}</span>${reviewOf(id).numbers.map(n => tap ? `<button data-num="${esc(n)}">${esc(n)}</button>` : `<span>${esc(n)}</span>`).join('')}</div>`;

/* ---------- live traffic ---------- */
// The dial under the drawing: a normal day on the left, the customer's worst rush on the right.
const dialText = (f, m) => m <= 1 ? 'Normal day' : m >= f.peak ? `${f.rush}: ${f.peak}x` : `${m}x normal`;
export function dialHTML(st) {
  const f = reviewOf(st.id).flow, L = st.live = st.live || { mult: 1, bots: false, s: newFlow(newSeed()) };
  return `<div class="wk-dial"><label for="wkMult">Traffic</label><input type="range" id="wkMult" min="1" max="${f.peak}" step="1" value="${L.mult}" aria-describedby="wkRead"><output for="wkMult">${esc(dialText(f, L.mult))}</output>
    ${f.bots ? `<label class="wk-bot"><input type="checkbox" id="wkBot"${L.bots ? ' checked' : ''}>${esc(f.bot)}</label>` : ''}<p class="wk-read" id="wkRead">Requests are coming in.</p></div>`;
}
export function bindDial(st, pane, calm, path = () => st.design.path) {
  const f = reviewOf(st.id).flow, L = st.live, b = briefById(st.id), r = $('#wkMult', pane), bot = $('#wkBot', pane), out = $('#wkRead', pane);
  if (!r || !L) return;
  const k = () => ({ path: path(), perMin: f.perMin, limit: f.limit, rules: !!b.rules, mult: L.mult, reuse: b.cacheHit || 0, personal: b.reqs.includes('personal'), bots: L.bots ? f.bots : 0 });
  const go = () => runFlow(pane, L.s, k, { out, still: calm });
  r.oninput = () => { L.mult = +r.value; $('output', r.parentElement).textContent = dialText(f, L.mult); if (calm) go(); };
  if (bot) bot.onchange = () => { L.bots = bot.checked; if (calm) go(); };
  go();
}

// The drawing goes to the table. Questions from the last review wait their turn.
export function openReview(st) {
  st.rv = startReview(st.id, st.design, newSeed(), [...askedBefore(st.id), ...(st.asked || [])], [...(st.kept || []), ...keptBefore(st.id)]);
  const n = st.rv.kept, left = REVIEW_N - n;
  st.rvw = { txt: '', push: null, busy: false, view: 'ask', note: n ? `${n === 1 ? 'One of your answers' : 'Two of your answers'} from last time still stand${n === 1 ? 's' : ''}. ${left === 1 ? 'One question' : 'Two questions'} to go.` : '' };
}
export function leaveReview(st) { if (st.rv) { st.asked = [...(st.asked || []), ...st.rv.used].slice(-8); st.kept = keepsOf(st.rv); } st.rv = null; st.rvw = null; }

export function reviewHTML(st, ui) {
  const b = briefById(st.id), rv = st.rv, v = st.rvw, verdict = v.view === 'verdict', x = verdict ? rv.done.at(-1) : null;
  const q = x ? x.q : rv.cur, n = rv.done.length + (verdict ? 0 : 1), left = REVIEW_N - rv.done.length;
  const brief = `<div class="cr-card wk-bcard"><div class="cr-tag">Design review · ${esc(b.company)}</div><div class="wk-btitle">${esc(b.title)}</div>
    <p class="sm" style="margin:4px 0">${esc(b.volume)}</p>
    <details class="wk-more"><summary>The whole brief</summary><p class="sm" style="margin:4px 0">${esc(b.what)}</p><div class="wk-reqs">${reqChips(briefNow(b, st.curved)).map(c => `<span class="wk-req">${esc(c)}</span>`).join('')}</div>
    ${st.curved && b.curve ? `<div class="wk-curve"><b>${esc(b.curve.from)}:</b> "${esc(b.curve.says)}"</div>` : ''}</details></div>`;
  const board = ui.boardHTML(st.design, { mode: 'view', pin: q && q.part }) + (verdict || !q ? '' : dialHTML(st));
  if (!q) return `<div class="wk-table"><div>${brief}${board}</div><div><div class="frame wk-ask"><p>No more questions. Let's see how it runs.</p></div><div class="row" style="margin-top:10px"><button class="btn" id="rvRun">Run traffic</button></div></div></div>`;
  const c = reviewCast(st.id, q.who), mood = x ? { defended: 'happy', partly: 'neutral', not: 'worried' }[x.verdict] : 'think';
  const says = x ? x.back : v.back ? 'Let me say that back, so I tell my team the right thing. Which one do you mean?' : v.push ? v.push.ask : q.ask;
  const ask = `<div class="frame wk-ask" data-ask>${face(st.id, q.who, mood)}<div class="wk-says"><b>${esc(c.name)}</b><span class="wk-role">${esc(c.role)}</span><p${x ? '' : ' id="rvQ"'}>${esc(says)}</p></div></div>`;
  const head = `<div class="wk-qn"><span>Question ${n} of ${REVIEW_N}</span><span class="mute">${q.part ? `about: ${esc(partById(q.part).name)}` : 'about the whole design'}</span></div>`;
  const demo = !verdict && v.demo ? `<div class="wk-demo" role="status"><b>Without it</b><div class="wk-demos">${v.demo.events.map(e => `<span class="${e.held ? 'ok' : 'no'}">${esc(e.name)}</span>`).join('')}</div><p>${esc(v.demo.text)}</p></div>` : '';
  let body;
  if (x) {
    const [t, cls] = VERDICT[x.verdict], gone = x.r.kind === 'gone' && !x.went && st.design.path.concat(st.design.side).includes(q.part);
    body = `<div class="wk-verdict ${cls}" role="status"><div class="wk-vh"><b>${t}</b><span>${left ? `${left} question${left === 1 ? '' : 's'} left` : 'That was the last one'}</span></div><p>${esc(verdictLine(x.r))}</p></div>
      <div class="row" style="margin-top:10px">${gone ? `<button class="btn" data-go="off">Take it off</button><button class="btn ghost" data-go="keep">Leave it on</button>`
        : `<button class="btn" data-go="keep">${reviewDone(rv) ? 'Run traffic' : 'Next question'}</button>`}</div>`;
  } else if (v.back) {
    body = `<p class="wk-said back">You said: "${esc(v.said)}"</p><div class="wk-back" role="group" aria-labelledby="rvQ">${v.back.lines.map((l, i) => `<button data-say="${i}"><i>${i + 1}</i><span>${esc(l)}</span></button>`).join('')}${v.again ? '' : '<button class="none" data-say="none"><i>4</i><span>None of these. Let me put it better.</span></button>'}</div>`;
  } else {
    body = `<div class="frame wk-answer"><label class="wk-alab" for="rvA">${v.push ? 'Add to your answer' : 'Your answer, in a sentence or two'}</label>
      ${v.push ? `<p class="wk-said">You said: "${esc(v.push.text)}"</p>` : ''}
      <textarea id="rvA" rows="4" maxlength="1200" aria-describedby="rvQ" placeholder="Say it the way you would across the table."${v.busy ? ' readonly' : ''}>${esc(v.txt)}</textarea>
      ${numbersHTML(st.id, true)}
      <div class="row"><button class="btn" id="rvGo"${v.txt.trim() && !v.busy ? '' : ' disabled'}>${v.busy ? 'Listening' : 'Answer'}</button>${q.part && !v.push ? `<button class="btn ghost" id="rvOff"${v.busy ? ' disabled' : ''}>Take it off the drawing</button>` : ''}</div></div>
      ${q.part && !rv.demo ? `<div class="row" style="margin-top:10px"><button class="btn ghost sm" id="rvTry">Show them a day without it</button><span class="mute sm">You can do this once</span></div>` : ''}
      <div class="row" style="margin-top:10px"><button class="btn ghost sm" id="rvBack">Back to the drawing board</button></div>`;
  }
  return `<div class="wk-table"><svg class="wk-string" aria-hidden="true"><path/></svg><div>${brief}${board}</div><div data-side>${v.note ? `<p class="sm wk-msg wk-note" role="status">${esc(v.note)}</p>` : ''}${head}${ask}${demo}${body}</div></div>`;
}

export function bindReview(C, pane, ui) {
  const st = C.works, rv = st.rv, v = st.rvw;
  const go = sel => ui.redraw(C, sel);
  const here = () => C.works === st && st.rv === rv && !!$('#round .rd-sheet[data-name="works"]');
  string(pane);
  bindDial(st, pane, ui.calm(), () => (v.demo ? st.design.path.map(x => (x === rv.cur?.part ? null : x)) : st.design.path));
  if (v.demo && rv.cur?.part) { const s = $(`[data-part-id="${rv.cur.part}"]`, pane); if (s) s.classList.add('lifted'); }
  const run = () => {
    const out = finishReview(st.id, judgeReview(rv, st.design, st.curved), rv.used, keepsOf(rv));
    st.kept = null; st.out = out; st.tries++; st.step = 0; st.rv = null; st.rvw = null; syncSoon(); bus.emit('works:progress', {});
    sfx('whoosh'); ui.open(C);
    const p = $('#round .rd-sheet .pane'); if (p) p.scrollTop = 0;
  };
  // The next question comes up with its own part pinned, and the pane back where the table starts.
  const ask = () => { v.view = 'ask'; v.txt = ''; v.push = null; v.demo = null; go(finePointer() ? '#rvA' : '#rvBack'); show(); };
  const show = () => { const t = $('#round [data-board]'); if (t) try { t.scrollIntoView({ block: 'start' }); } catch (e) { /* ignore */ } };
  const r0 = $('#rvRun', pane); if (r0) r0.onclick = run;
  pane.querySelectorAll('[data-go]').forEach(b => b.onclick = () => {
    if (b.dataset.go === 'off') { st.design = letGo(rv, st.design); sfx('paper'); } else sfx('click');
    v.note = '';
    if (reviewDone(rv)) { run(); return; }
    nextQuestion(rv, st.design); ask();
  });
  const bk = $('#rvBack', pane); if (bk) bk.onclick = () => { leaveReview(st); sfx('paper'); go('#wkRun'); };
  const off = $('#rvOff', pane);
  if (off) off.onclick = () => { const name = partById(rv.cur.part).name; st.design = takeOff(rv, st.design); v.note = `${name} is off the drawing. The run will show whether it was needed. Here's another question.`; sfx('paper'); ask(); };
  const tr = $('#rvTry', pane); if (tr) tr.onclick = () => { rv.demo = rv.cur.part; v.demo = tryWithout(rv, st.design, st.curved); sfx('whoosh'); go(finePointer() ? '#rvA' : '#rvGo'); };
  const close = (r, text) => {
    v.demo = null; v.back = null; v.again = false; settle(rv, r, text); const x = rv.done.at(-1); x.back = backLine(rv, r);
    v.view = 'verdict'; v.push = null; v.txt = '';
    if (here()) { sfx(x.verdict === 'defended' ? 'success' : x.verdict === 'partly' ? 'pop' : 'fail'); go('[data-go]'); }
  };
  // They said it back: tap the version you meant.
  pane.querySelectorAll('[data-say]').forEach(b => b.onclick = () => {
    if (!v.back) return;
    // None of them fits: they get their words back to change, once, and it counts like an answer that needed a push.
    if (b.dataset.say === 'none') { v.txt = v.said; v.back = null; v.again = true; sfx('paper'); go('#rvA'); return; }
    close(heardBack(v.r, v.back, +b.dataset.say), v.said);
  });
  if (v.back) ui.keys(pane, '[data-say]');
  const ta = $('#rvA', pane), btn = $('#rvGo', pane);
  if (!ta) return;
  pane.querySelectorAll('[data-num]').forEach(b => b.onclick = () => {
    if (v.busy) return;
    const n = b.dataset.num, at = ta.selectionStart ?? ta.value.length, a = ta.value.slice(0, at), z = ta.value.slice(at), low = /[.!?]\s*$|^\s*$/.test(a) ? n : n[0].toLowerCase() + n.slice(1);
    const pre = a && !/\s$/.test(a) ? ' ' : '', post = z && !/^[\s.,]/.test(z) ? ' ' : '';
    ta.value = a + pre + low + post + z; ta.oninput(); sfx('click');
    if (finePointer()) { ta.focus(); const c = (a + pre + low).length; ta.setSelectionRange(c, c); }
  });
  ta.oninput = () => { v.txt = ta.value; btn.disabled = !ta.value.trim() || v.busy; };
  ta.onkeydown = e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); btn.click(); } };
  btn.onclick = async () => {
    if (v.busy || !v.txt.trim()) return;
    const q = rv.cur, first = v.push, text = first ? `${first.text} ${v.txt.trim()}` : v.txt.trim();
    // Text they have seen: this question's strong answer, and what they already said in this review.
    const shown = [q.strong, ...rv.done.map(x => x.text)];
    let r = scoreAnswer(st.id, q, text, { shown, pushed: !!first || !!v.again });
    if (live() && ['said', 'gone'].includes(r.kind)) {
      v.busy = true; go('#rvA');
      try { r = blendAnswer(r, await withTimeout(AI.fn.json(gradePrompt(st.id, q, text), { modelTier: 'default', cache: false }), 25000), text, !!first || !!v.again); } catch (e) { aiOff(e); /* the scripted grade stands */ }
      v.busy = false;
      if (st.rv !== rv || rv.cur !== q) return;
    }
    // What they add never makes an answer worse.
    if (first && r.score < first.r.score) r = first.r;
    v.note = '';
    if (!first && !v.again && wantsPush(r)) { v.push = { text, r, ask: r.push }; v.txt = ''; if (here()) { sfx('pop'); go(finePointer() ? '#rvA' : '#rvGo'); } return; }
    // An answer that passed gets said back to them before it counts.
    const back = sayBack(st.id, q, r, rv.seed);
    if (back) { v.back = back; v.said = text; v.r = r; v.push = null; v.txt = ''; if (here()) { sfx('pop'); go('[data-say]'); try { $('#round [data-ask]').scrollIntoView({ block: 'start' }); } catch (e) { /* ignore */ } } return; }
    close(r, text);
  };
}

// The red string from the pin to the person asking. Drawn over the board, and drawn again when the sheet changes width.
function string(pane) {
  const wrap = $('.wk-table', pane), svg = $('.wk-string', pane), pin = $('.wk-pin', pane), card = $('[data-ask]', pane);
  if (!wrap || !svg || !pin || !card) return;
  const draw = () => {
    if (!pin.isConnected) { removeEventListener('resize', draw); return; }
    const W = wrap.getBoundingClientRect(), p = pin.getBoundingClientRect(), a = card.getBoundingClientRect(), por = $('.por', card).getBoundingClientRect();
    const x0 = p.left + p.width / 2 - W.left, y0 = p.top + p.height / 2 - W.top, beside = a.left > p.right;
    const x1 = beside ? por.left - W.left : por.left + por.width / 2 - W.left, y1 = beside ? por.top + por.height / 2 - W.top : a.top - W.top + 2;
    svg.setAttribute('viewBox', `0 0 ${W.width} ${W.height}`);
    // It hangs a little, side by side or one above the other.
    svg.firstElementChild.setAttribute('d', beside ? `M${x0} ${y0} C${x0 + (x1 - x0) * 0.3} ${Math.max(y0, y1) + 34} ${x0 + (x1 - x0) * 0.75} ${Math.max(y0, y1) + 24} ${x1} ${y1}`
      : `M${x0} ${y0} C${x0} ${y0 + (y1 - y0) * 0.75} ${x1} ${y1 - (y1 - y0) * 0.35} ${x1} ${y1}`);
  };
  draw(); addEventListener('resize', draw);
}

/* ---------- on the result ---------- */
export function reviewStars(o) {
  const r = o.review, n = o.events.filter(e => !e.held).length;
  const row = (on, name, text) => `<div class="wk-star${on ? ' on' : ''}"><span class="yd-stars"><i${on ? ' class="on"' : ''}></i></span><div><b>${name}</b><span>${text}</span></div></div>`;
  const wait = 'Counts once the design holds';
  return `<div class="wk-three" role="group" aria-label="${o.stars} of 3 stars">
    ${row(r.holds, 'Holds', r.holds ? 'Every event held' : `${n} of ${o.events.length} events broke it`)}
    ${row(r.lean, 'Lean', r.lean ? 'Nothing spare on it' : !r.holds ? wait : `${r.spare} part${r.spare === 1 ? '' : 's'} on it that this customer ${r.spare === 1 ? 'doesn\'t need, or never heard a reason for' : 'doesn\'t need, or never heard reasons for'}`)}
    ${row(r.defended, 'Defended', r.talked && !r.holds ? wait : `${r.good} of ${REVIEW_N} answers held up${r.talked ? '' : '. It takes two, and none that miss'}`)}</div>`;
}
export function reviewTalk(st, o) {
  if (!o.review.done.length) return '';
  return `<div class="cr-card"><div class="cr-tag">At the table</div>${o.review.done.map(x => {
    const c = reviewCast(st.id, x.q.who), [t, cls] = VERDICT[x.verdict];
    return `<div class="wk-turn"><div class="wk-vh"><span class="wk-tq"><b>${esc(c.name)}:</b> ${esc(x.q.ask)}</span><b class="wk-tag ${cls}">${t}</b></div>
      <p class="sm mute">You: "${esc(x.text)}"</p><p class="sm">${esc(verdictLine(x.r))}</p>
      <details class="wk-more"><summary>What a strong answer says</summary><p class="sm yd-card">${esc(x.q.strong)}</p></details></div>`; }).join('')}
    <p class="mute sm" style="margin:8px 0 0">Fix the design and you get different questions.</p></div>`;
}
