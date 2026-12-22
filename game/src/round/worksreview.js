// The design review at Blueprint Works, on screen: three people from the customer ask about the drawing, one question at
// a time, with a pin on the part they mean. You answer in your own words, or take the part off. Then traffic runs.
// The questions and the grading live in core/worksreview.js; works.js opens this from the drafting board.
import { bus } from '../bus.js';
import { esc } from '../core/text.js';
import { syncSoon } from '../core/team.js';
import { AI, useAI, aiOff, aiServes, withTimeout } from '../core/ai.js';
import { SET } from '../core/settings.js';
import { briefById, briefNow, reqChips, partById, newSeed, askedBefore, finishReview } from '../core/works.js';
import { REVIEW_N, reviewOf, reviewCast, startReview, reviewDone, takeOff, nextQuestion, scoreAnswer, blendAnswer, gradePrompt, wantsPush,
  backLine, verdictLine, settle, letGo, judgeReview } from '../core/worksreview.js';
import { $, sfx, specFor, portraitURL } from './dom.js';

const VERDICT = { defended: ['Defended', 'ok'], partly: ['Partly', 'mid'], not: ['Not yet', 'no'] };
const finePointer = () => { try { return matchMedia('(pointer: fine)').matches; } catch (e) { return true; } };
const live = () => useAI(SET) && aiServes('default');
const face = (id, who, mood) => { const c = reviewCast(id, who); return `<img class="por" src="${portraitURL(specFor({ id }, c.id, c.role), mood, c.name, id + c.id)}" alt="">`; };

export const numbersHTML = id => `<div class="wk-nums"><span class="wk-ncap">Their numbers</span>${reviewOf(id).numbers.map(n => `<span>${esc(n)}</span>`).join('')}</div>`;

// The drawing goes to the table. Questions from the last review wait their turn.
export function openReview(st) {
  st.rv = startReview(st.id, st.design, newSeed(), [...askedBefore(st.id), ...(st.asked || [])]);
  st.rvw = { txt: '', push: null, note: '', busy: false, view: 'ask' };
}
export function leaveReview(st) { if (st.rv) st.asked = [...(st.asked || []), ...st.rv.used].slice(-8); st.rv = null; st.rvw = null; }

export function reviewHTML(st, ui) {
  const b = briefById(st.id), rv = st.rv, v = st.rvw, verdict = v.view === 'verdict', x = verdict ? rv.done.at(-1) : null;
  const q = x ? x.q : rv.cur, n = rv.done.length + (verdict ? 0 : 1), left = REVIEW_N - rv.done.length;
  const brief = `<div class="cr-card wk-bcard"><div class="cr-tag">Design review · ${esc(b.company)}</div><div class="wk-btitle">${esc(b.title)}</div>
    <p class="sm" style="margin:4px 0">${esc(b.volume)}</p>${numbersHTML(st.id)}
    <details class="wk-more"><summary>The whole brief</summary><p class="sm" style="margin:4px 0">${esc(b.what)}</p><div class="wk-reqs">${reqChips(briefNow(b, st.curved)).map(c => `<span class="wk-req">${esc(c)}</span>`).join('')}</div>
    ${st.curved && b.curve ? `<div class="wk-curve"><b>${esc(b.curve.from)}:</b> "${esc(b.curve.says)}"</div>` : ''}</details></div>`;
  const board = ui.boardHTML(st.design, { mode: 'view', pin: q && q.part });
  if (!q) return `${brief}${board}<div class="frame wk-ask"><p>No more questions. Let's see how it runs.</p></div><div class="row" style="margin-top:10px"><button class="btn" id="rvRun">Run traffic</button></div>`;
  const c = reviewCast(st.id, q.who), mood = x ? { defended: 'happy', partly: 'neutral', not: 'worried' }[x.verdict] : 'think';
  const says = x ? x.back : v.push ? v.push.ask : q.ask;
  const ask = `<div class="frame wk-ask" data-ask>${face(st.id, q.who, mood)}<div class="wk-says"><b>${esc(c.name)}</b><span class="wk-role">${esc(c.role)}</span><p${x ? '' : ' id="rvQ"'}>${esc(says)}</p></div></div>`;
  const head = `<div class="wk-qn"><span>Question ${n} of ${REVIEW_N}</span><span class="mute">${q.part ? `about the ${esc(partById(q.part).name.toLowerCase())}` : 'about the whole design'}</span></div>`;
  let body;
  if (x) {
    const [t, cls] = VERDICT[x.verdict], gone = x.r.kind === 'gone' && !x.went && st.design.path.concat(st.design.side).includes(q.part);
    body = `<div class="wk-verdict ${cls}" role="status"><div class="wk-vh"><b>${t}</b><span>${left ? `${left} question${left === 1 ? '' : 's'} left` : 'That was the last one'}</span></div><p>${esc(verdictLine(x.r))}</p></div>
      <div class="row" style="margin-top:10px">${gone ? `<button class="btn" data-go="off">Take it off</button><button class="btn ghost" data-go="keep">Leave it on</button>`
        : `<button class="btn" data-go="keep">${reviewDone(rv) ? 'Run traffic' : 'Next question'}</button>`}</div>`;
  } else {
    body = `<div class="frame wk-answer"><label class="wk-alab" for="rvA">${v.push ? 'Add to your answer' : 'Your answer, in a sentence or two'}</label>
      ${v.push ? `<p class="wk-said">You said: "${esc(v.push.text)}"</p>` : ''}
      <textarea id="rvA" rows="4" maxlength="1200" aria-describedby="rvQ" placeholder="Say it the way you would across the table."${v.busy ? ' readonly' : ''}>${esc(v.txt)}</textarea>
      <div class="row"><button class="btn" id="rvGo"${v.txt.trim() && !v.busy ? '' : ' disabled'}>${v.busy ? 'Listening' : 'Answer'}</button>${q.part && !v.push ? `<button class="btn ghost" id="rvOff"${v.busy ? ' disabled' : ''}>Take it off the drawing</button>` : ''}</div></div>
      <div class="row" style="margin-top:10px"><button class="btn ghost sm" id="rvBack">Back to the drawing board</button></div>`;
  }
  return `${brief}<div class="wk-table">${board}<svg class="wk-string" aria-hidden="true"><path/></svg>${v.note ? `<p class="sm wk-msg wk-note" role="status">${esc(v.note)}</p>` : ''}${head}${ask}</div>${body}`;
}

export function bindReview(C, pane, ui) {
  const st = C.works, rv = st.rv, v = st.rvw;
  const go = sel => ui.redraw(C, sel);
  const here = () => C.works === st && st.rv === rv && !!$('#round .rd-sheet[data-name="works"]');
  string(pane);
  const run = () => {
    const out = finishReview(st.id, judgeReview(rv, st.design, st.curved), rv.used);
    st.out = out; st.tries++; st.step = 0; st.rv = null; st.rvw = null; syncSoon(); bus.emit('works:progress', {});
    sfx('whoosh'); ui.open(C);
    const p = $('#round .rd-sheet .pane'); if (p) p.scrollTop = 0;
  };
  // The next question comes up with its own part pinned, and the pane back where the table starts.
  const ask = () => { v.view = 'ask'; v.txt = ''; v.push = null; go(finePointer() ? '#rvA' : '#rvBack'); show(); };
  const show = () => { const t = $('#round .wk-table'); if (t) try { t.scrollIntoView({ block: 'start' }); } catch (e) { /* ignore */ } };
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
  const ta = $('#rvA', pane), btn = $('#rvGo', pane);
  if (!ta) return;
  ta.oninput = () => { v.txt = ta.value; btn.disabled = !ta.value.trim() || v.busy; };
  ta.onkeydown = e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); btn.click(); } };
  btn.onclick = async () => {
    if (v.busy || !v.txt.trim()) return;
    const q = rv.cur, first = v.push, text = first ? `${first.text} ${v.txt.trim()}` : v.txt.trim();
    // Text they have seen: this question's strong answer, and what they already said in this review.
    const shown = [q.strong, ...rv.done.map(x => x.text)];
    let r = scoreAnswer(st.id, q, text, { shown, pushed: !!first });
    if (live() && ['said', 'gone'].includes(r.kind)) {
      v.busy = true; go('#rvA');
      try { r = blendAnswer(r, await withTimeout(AI.fn.json(gradePrompt(st.id, q, text), { modelTier: 'default', cache: false }), 25000), text, !!first); } catch (e) { aiOff(e); /* the scripted grade stands */ }
      v.busy = false;
      if (st.rv !== rv || rv.cur !== q) return;
    }
    // What they add never makes an answer worse.
    if (first && r.score < first.r.score) r = first.r;
    v.note = '';
    if (!first && wantsPush(r)) { v.push = { text, r, ask: r.push }; v.txt = ''; if (here()) { sfx('pop'); go(finePointer() ? '#rvA' : '#rvGo'); } return; }
    settle(rv, r, text); const x = rv.done.at(-1); x.back = backLine(rv, r);
    v.view = 'verdict'; v.push = null; v.txt = '';
    if (here()) { sfx(x.verdict === 'defended' ? 'success' : x.verdict === 'partly' ? 'pop' : 'fail'); go('[data-go]'); }
  };
}

// The red string from the pin to the person asking. Drawn over the board, and drawn again when the sheet changes width.
function string(pane) {
  const wrap = $('.wk-table', pane), svg = $('.wk-string', pane), pin = $('.wk-pin', pane), card = $('[data-ask]', pane);
  if (!wrap || !svg || !pin || !card) return;
  const draw = () => {
    if (!pin.isConnected) { removeEventListener('resize', draw); return; }
    const W = wrap.getBoundingClientRect(), p = pin.getBoundingClientRect(), a = card.getBoundingClientRect(), por = $('.por', card).getBoundingClientRect();
    const x0 = p.left + p.width / 2 - W.left, y0 = p.top + p.height / 2 - W.top, x1 = por.left + por.width / 2 - W.left, y1 = a.top - W.top + 2;
    svg.setAttribute('viewBox', `0 0 ${W.width} ${W.height}`);
    svg.firstElementChild.setAttribute('d', `M${x0} ${y0} C${x0} ${y0 + (y1 - y0) * 0.75} ${x1} ${y1 - (y1 - y0) * 0.35} ${x1} ${y1}`);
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
