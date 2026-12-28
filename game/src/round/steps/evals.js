// The evals step: spend 20 hours of somebody's labeling time on cases, say who grades and what passing means, run
// version one on the set, then say which piles go live, which stay with a person, and make the call. Logic: core/steps/evalset.js.
import { calmMotion } from '../../core/settings.js';
import { words } from '../../core/text.js';
import { workOf, syncDesign } from '../../core/steps/work.js';
import { HOURS, PER, GRADERS, total, used, range, named, unnamed, overBy, keptBack, liveRows, MORE } from '../../core/steps/evalset.js';
import './evals.css';
import { stepCall, seg, bindSeg, scrollTo, grow, nextUp, lockAsIs, $, $$, sfx, esc } from './ui.js';
import * as S from '../screens.js';
import { kitNote } from '../sidekit.js';

const LEFT = e => Math.max(0, Math.floor((HOURS - used(e)) * 60 / PER));
const rowsOf = named, hrs = h => `${h.toFixed(h % 1 ? 1 : 0)} hour${h === 1 ? '' : 's'}`;
const ready = e => rowsOf(e).length > 0 && e.grader && e.bar.pct && !unnamed(e) && !overBy(e);
const goSay = e => { if (overBy(e)) return `That's ${hrs(overBy(e))} over the ${HOURS} they can lend. Take out some cases${e.grader === 'model' && +e.check ? ', or some of the double-checks' : ''}.`; if (unnamed(e)) return 'One pile has cases but no name. Say what kind they are, or set it to 0.'; const l = [rowsOf(e).length ? '' : 'which cases go in, and how many', e.grader ? '' : 'who marks them', e.bar.pct ? '' : 'the bar'].filter(Boolean); return l.length ? `Still to decide: ${l.join(', ')}.` : 'Your set and your bar are fixed once you do.'; };
export function scrEvals(C) {
  const R = C.R, w = workOf(R), e = w.evals, ran = !!e.result; if (!e.slices.length) e.slices = [{ t: '', n: 0 }, { t: '', n: 0 }];
  const ro = ran ? ' readonly' : '', dis = ran ? ' disabled' : '';
  C.main.innerHTML = `<div class="wrap stp-wide">${S.calmReact(C, 'design')}<div class="card stp" id="card"><div class="stp-head"><div class="tag">Evals · about 5 minutes</div><h1>How will you know it works?</h1></div>
    <p class="stp-why">Before anyone relies on it, test version one of your design on cases where you already know the right answer. Set up the test, run it, then decide what goes live and what stays with a person.</p>
    ${ran ? '' : kitNote('evals', C)}<div class="ev-two"><section class="ev-set"><div class="ev-h stp-h"><h2>Pick the cases</h2><div id="evTime"></div></div>
      <p class="ev-p">${esc(C.sc.company)} can lend ${HOURS} hours of someone's time. Writing down the right answer for one case takes ${PER} minutes. Decide which cases are worth it.</p>
      <div id="evTray"></div>      <div id="slices"></div>
      <label class="l" for="ev_from">Who writes down the right answers?</label><input id="ev_from" maxlength="200" value="${esc(e.from)}"${ro} autocomplete="off"></section>
    <section class="ev-rule"><div class="stp-h"><h2>Choose who marks it</h2></div><p class="ev-p">Every time you run the test, someone or something compares the system's answers with the right ones.</p><div class="ev-g" role="radiogroup" aria-label="Who marks the answers">${GRADERS.map(([k, t, s]) => `<button type="button" role="radio" data-g="${k}" aria-checked="${e.grader === k}" class="g-${k}${e.grader === k ? ' on' : ''}"${dis}><i aria-hidden="true"></i><b>${esc(t)}</b><small>${esc(s)}</small></button>`).join('')}</div><div id="evCheck"></div>
      <div class="stp-h"><h2>Set the bar</h2></div><div class="ev-bar"><label class="sr" for="ev_bar">What has to reach the bar</label><input id="ev_bar" maxlength="200" value="${esc(e.bar.t)}" placeholder="What has to be right"${ro} autocomplete="off"><span>at least</span><output id="evPct">${e.bar.pct ? e.bar.pct + '%' : '--'}</output></div>
      <input type="range" id="ev_pct" min="50" max="100" step="1" value="${e.bar.pct || 50}" aria-label="The bar, in percent"${dis}><div id="evLets"></div><div id="evRange"></div>
      <div class="ev-ro"><span>It passes when this reaches the bar</span>${seg('It passes when this reaches the bar', [['score', 'The score'], ['low', 'The low end of its range']], e.read, 'id="evRead"')}</div></section></div>
    <div id="evRun"></div>
    <div class="ev-after"><label class="l" for="ev_after">After launch, who looks at what, and how often?</label><textarea id="ev_after" rows="2" maxlength="300">${esc(e.after)}</textarea></div>
    <div id="perr"></div>${S.testingRow(C)}</div></div>`;
  const save = () => { w.done.evals = true; delete e.src; syncDesign(R); C.save(); refresh(C); };
  const txt = (id, fn) => { const x = $(id, C.main); x.oninput = () => { fn(x.value); save(); }; };
  txt('#ev_from', v => { e.from = v; }); txt('#ev_bar', v => { e.bar.t = v; }); txt('#ev_after', v => { e.after = v; }); grow($('#ev_after', C.main));
  $('#ev_pct', C.main).oninput = q => { e.bar.pct = +q.target.value; $('#evPct', C.main).textContent = e.bar.pct + '%'; save(); };
  $$('[data-g]', C.main).forEach((b, i, all) => { b.onclick = () => { e.grader = b.dataset.g; sfx('click'); all.forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); save(); check(C); }; });
  if (!ran) bindSeg($('#evRead', C.main), v => { e.read = v; save(); }); else $$('#evRead button', C.main).forEach(b => { b.disabled = true; });
  slices(C, save); check(C, save); refresh(C); run(C); tray(C, save); S.bindFill(C, k => fillEvals(C, k));
  C.dock([{ label: 'Lock the evals', fn: () => lock(C) }, { label: 'Notebook', ghost: true, fn: () => C.notebook() }]); next(C);
}
// What's left, in order. An eval plan from the testing buttons counts as complete up to its run.
function needs(C) {
  const e = workOf(C.R).evals, all = e.src === 'sample', set = rowsOf(e).length > 0 && !unnamed(e) && !overBy(e), has = t => !!String(t || '').trim();
  return [{ name: 'the cases', ok: all || set, say: overBy(e) ? 'take out some cases' : unnamed(e) ? 'name each kind of case' : 'pick the cases', at: '#es0' }, { name: 'who writes the right answers', ok: all || has(e.from), say: 'say who writes the right answers', at: '#ev_from' }, { name: 'who marks it', ok: all || !!e.grader, say: 'choose who marks it', at: '[data-g]' },
    { name: 'the bar', ok: all || (!!e.bar.pct && has(e.bar.t)), say: e.bar.pct ? 'say what has to be right' : 'set the bar', at: e.bar.pct ? '#ev_bar' : '#ev_pct' }, { name: 'the run', ok: !!e.result, say: 'run version one', at: '#evGo' }, { name: 'your call', ok: !!e.call && words(e.why) >= 3, say: e.call ? 'say why' : 'make your call', at: e.call ? '#ev_why' : '#evCall button' },
    { name: 'who looks after launch', ok: all || has(e.after), say: 'say who looks after launch', at: '#ev_after' }];
}
const next = C => { if (C.R.scr === 'evals') nextUp(C, needs(C)); };
export function fillEvals(C, k) {
  const sc = C.sc, w = workOf(C.R), e = w.evals, r = (sc.steps && sc.steps.results) || { weak: { t: 'Hard cases' } }, s = k === 'strong';
  Object.assign(e, { src: 'sample', slices: s ? [{ t: 'Everyday cases', n: 200 }, { t: r.weak.t, n: 100 }] : [{ t: 'Some examples', n: 20 }], from: s ? sc.cast[0].name + '\'s team' : '', grader: s ? 'people' : 'model', check: 0, read: s ? 'low' : 'score', reps: 1, bar: { t: s ? 'right answers' : 'it', pct: 90 }, after: s ? 'The team samples 50 a week and stops it if it drops under the bar' : '', result: null, call: null, why: '' });
  w.done.evals = true; const d = sc.samples[s ? 'design_strong' : 'design_weak']; if (d && d.evals) C.R.design.evals = d.evals;
}

/* ---- the set: slices as stacks of cards ---- */
function slices(C, save) {
  const el = $('#slices', C.main), e = workOf(C.R).evals, ran = !!e.result; if (!el) return;
  el.innerHTML = e.slices.map((s, k) => `<div class="ev-s" data-k="${k}"><div class="ev-st" aria-hidden="true"></div><div class="ev-sf"><label class="sr" for="es${k}">Kind of case ${k + 1}</label><input id="es${k}" data-es="${k}" maxlength="120" value="${esc(s.t)}" placeholder="${exOf(C, s) ? 'What kind of case is this one?' : k ? 'Another kind of case' : 'A kind of case'}"${ran ? ' readonly' : ''} autocomplete="off">${likeHTML(C, s, k, ran)}
      <div class="ev-n"><input type="range" data-en="${k}" min="0" max="300" step="5" value="${s.n}" aria-label="How many of kind ${k + 1}"${ran ? ' disabled' : ''}><b data-ec="${k}">${s.n}</b></div></div></div>`).join('') + (!ran && e.slices.length < 5 ? '<button type="button" class="pl-add" id="evAdd">Another kind of case</button>' : '');
  const stack = k => { const x = $(`.ev-s[data-k="${k}"] .ev-st`, el), n = Math.ceil(e.slices[k].n / 15); if (x) x.innerHTML = Array.from({ length: n }, (_, i) => `<i style="bottom:${i * 4}px;transform:rotate(${((i * 37) % 7 - 3) * 0.7}deg)"></i>`).join(''); };
  e.slices.forEach((s, k) => stack(k)); if (ran) return;
  $$('[data-es]', el).forEach(i => { i.oninput = () => { e.slices[+i.dataset.es].t = i.value; save(); }; });
  $$('[data-unlike]', el).forEach(b => { b.onclick = () => { delete e.slices[+b.dataset.unlike].ex; sfx('paper'); save(); slices(C, save); drawTray(C, save); }; });
  $$('[data-en]', el).forEach(i => { i.oninput = () => { const k = +i.dataset.en, was = e.slices[k].n, room = LEFT(e) + was, v = Math.min(+i.value, Math.floor(room / 5) * 5); if (v < +i.value) { i.value = v; if (v === was) sfx('fail'); } e.slices[k].n = v; $(`[data-ec="${k}"]`, el).textContent = v; if (Math.ceil(v / 15) !== Math.ceil(was / 15)) sfx('blip', { pitch: 0.8 + v / 300 }); stack(k); save(); }; });
  const a = $('#evAdd', el); if (a) a.onclick = () => { e.slices.push({ t: '', n: 0 }); sfx('paper'); C.save(); slices(C, save); drawTray(C, save); const f = $(`#es${e.slices.length - 1}`, el); if (f) f.focus({ preventScroll: true }); };
}
function check(C) {
  const el = $('#evCheck', C.main), w = workOf(C.R), e = w.evals, ran = !!e.result; if (!el) return; if (e.grader !== 'model') { el.innerHTML = ''; return; }
  el.innerHTML = `<div class="ev-ck"><label for="ev_n">People double-check its marking on</label><input type="range" id="ev_n" min="0" max="200" step="5" value="${e.check}"${ran ? ' disabled' : ''}><b id="evN">${e.check} cases</b><label class="sr" for="ev_who">Who checks</label><input id="ev_who" maxlength="200" value="${esc(e.checkWho)}" placeholder="Who does, and what happens when they disagree?"${ran ? ' readonly' : ''} autocomplete="off"></div>`; if (ran) return;
  const save = () => { delete e.src; syncDesign(C.R); C.save(); refresh(C); };
  $('#ev_n', el).oninput = q => { const v = Math.min(+q.target.value, Math.floor((LEFT(e) + e.check) / 5) * 5); q.target.value = v; e.check = v; $('#evN', el).textContent = `${v} cases`; save(); }; $('#ev_who', el).oninput = q => { e.checkWho = q.target.value; save(); };
}
// The clock, what a perfect score on this many cases could prove, and whether it can run.
function refresh(C) {
  const e = workOf(C.R).evals, t = $('#evTime', C.main), h = used(e), n = total(e); if (t) { t.classList.toggle('over', overBy(e) > 0); t.innerHTML = `<span class="ev-clock"><i style="width:${Math.min(100, 100 * h / HOURS)}%"></i></span><b>${overBy(e) ? `${hrs(overBy(e))} over` : `${(HOURS - h).toFixed(h % 1 ? 1 : 0)} hours left`}</b>`; }
  const r = $('#evRange', C.main); if (r) { const top = n ? range(n, n)[0] : null; r.innerHTML = n ? `<div class="ev-ax"><i class="ok" style="left:${Math.max(0, (top - 50) * 2)}%"></i>${e.bar.pct ? `<u style="left:${(e.bar.pct - 50) * 2}%"></u>` : ''}</div><p>If every one of your ${n} came out right, you could still only say it's better than ${Math.floor(top)}%.</p>` : '<p>Put some cases in your set to see what it could prove.</p>'; }
  const l = $('#evLets', C.main), bad = 100 - e.bar.pct; if (l && l.dataset.p !== String(e.bar.pct)) { l.dataset.p = e.bar.pct; l.innerHTML = e.bar.pct ? `<div class="ev-sq" aria-hidden="true">${Array.from({ length: 100 }, (_, i) => `<i${i >= 100 - bad ? ' class="no"' : ''}></i>`).join('')}</div><p>${bad ? `At ${e.bar.pct}%, ${bad} in every 100 can come out wrong and it still passes.` : 'At 100%, one wrong answer anywhere and it fails.'}</p>` : ''; }
  const b = $('#evGo', C.main); if (b) { b.disabled = !ready(e); b.nextElementSibling.textContent = goSay(e); } next(C);
}

/* ---- version one on the set, and the call ---- */
let busy = false;
function run(C) {
  const el = $('#evRun', C.main), R = C.R, w = workOf(R), e = w.evals; if (!el) return;
  if (!e.result) { el.innerHTML = `<div class="ev-go"><button type="button" class="btn" id="evGo"${ready(e) ? '' : ' disabled'}>Run version one on your set</button><span role="status">${goSay(e)}</span></div>`; $('#evGo', el).onclick = () => go(C); return; }
  const rows = e.result.rows, sl = rowsOf(e), many = rows.length > 1 && sl.length === rows.length;
  el.innerHTML = `<section class="ev-res${many ? ' many' : ''}"><h2>Version one, on your set</h2>${many ? '<p class="ev-p">Each kind of case can go live, or stay with a person while the rest does.</p>' : ''}<div id="evRows">${rows.map((r, k) => rowHTML(r, e, { k: many ? k : -1, out: many && !!sl[k].out, like: (e.extra === k ? `<small class="ev-ex">${MORE} more were marked since.</small>` : '') + lastOf(C, sl[k]) })).join('')}</div>${rows.length > 1 ? '<div id="evSum"></div>' : ''}
    <h2>Your call</h2>${seg('Your call', [['ship', 'Ship it'], ['more', 'Label more first'], ['hold', 'Hold it back']], e.call, 'id="evCall"')}<p class="ev-mean" id="evMean" role="status"></p><div id="evMore"></div><label class="l" for="ev_why">Why?</label><textarea id="ev_why" rows="2" maxlength="400">${esc(e.why)}</textarea></section>`;
  const live = () => { const l = liveRows(e, rows), s = $('#evSum', el); if (s) s.innerHTML = l.length ? rowHTML({ t: l.length < rows.length ? 'What would go live' : 'All of it', n: l.reduce((a, r) => a + r.n, 0), ok: l.reduce((a, r) => a + r.ok, 0) }, e, { sum: true }) : '<p class="ev-none">Nothing would go live. A person does all of it.</p>'; $('#evMean', el).textContent = meaning(C); moreHTML(C, $('#evMore', el), sl); };
  $$('[data-out]', el).forEach(b => { b.onclick = () => { const k = +b.dataset.out, s = sl[k]; if (s.out) delete s.out; else s.out = true; sfx(s.out ? 'paper' : 'click'); b.setAttribute('aria-pressed', !!s.out); b.closest('.ev-r').classList.toggle('kept', !!s.out); $('span', b).textContent = s.out ? KEPT : LIVE; syncDesign(R); C.save(); live(); }; });
  bindSeg($('#evCall', el), v => { e.call = v; syncDesign(R); C.save(); live(); next(C); }); const y = $('#ev_why', el); y.oninput = () => { e.why = y.value; C.save(); next(C); }; grow(y); live();
}
// Labeling more is something you do: ten more hours, once, on the kind the player picks. Then the call is open again.
function moreHTML(C, box, sl) {
  const R = C.R, e = workOf(R).evals; if (e.call !== 'more' || e.extra !== undefined) { box.innerHTML = ''; return; }
  box.innerHTML = `<div class="ev-more"><p>${esc(C.sc.company)} can find ${MORE * PER / 60} more hours, once. Which kind gets ${MORE} more cases?</p>${sl.map((s, k) => `<button type="button" data-more="${k}">${esc(s.t)}</button>`).join('')}</div>`;
  $$('[data-more]', box).forEach(b => { b.onclick = async () => {
    if (busy) return; busy = true;
    try {
      const k = +b.dataset.more, v = await stepCall(C, 'results', { more: k }); if (C.R !== R) return; if (!v || !v.result) { C.toast("The run didn't come back. Try it again."); return; }
      e.result = v.result; e.extra = k; e.call = null; syncDesign(R); C.save(true); sfx('stamp'); run(C); next(C); const r = $$('#evRows .ev-r', C.main)[k]; if (r) { r.classList.add('new'); scrollTo(r, 'center'); }
    } finally { busy = false; } }; });
}
const LIVE = 'Goes live', KEPT = 'Stays with a person', list = l => l.map(t => `"${t}"`).join(l.length > 2 ? ', ' : ' and ');
// What the call would do on the first morning, in the player's own numbers. It never says whether that is right.
function meaning(C) {
  const e = workOf(C.R).evals, rows = e.result.rows, on = liveRows(e, rows), n = on.reduce((a, r) => a + r.n, 0), bad = n - on.reduce((a, r) => a + r.ok, 0), kept = keptBack(e), N = rows.reduce((a, r) => a + r.n, 0); if (!e.call) return '';
  if (e.call === 'hold') return `Nothing goes live. ${C.sc.company} keeps doing every one of these the way they do today.`; if (e.call === 'more') return 'Nothing goes live until there are more cases marked and you have run it again.'; if (!n) return 'Every kind stays with a person, so there is nothing to ship.';
  return `${on.length < rows.length ? `${list(on.map(r => r.t))} ${on.length > 1 ? 'go' : 'goes'} live` : 'All of it goes live'}. If it does as well as it did here, about ${Math.round(100 * bad / n)} in every 100 come out wrong.${kept.length ? ` People keep doing ${list(kept.map(s => s.t))}: ${Math.round(100 * (N - n) / N)}% of your set.` : ''}`;
}
const rowHTML = (r, e, { k = -1, out = false, sum = false, like = '' } = {}) => { const [lo, hi] = range(r.ok, r.n), pt = 100 * r.ok / r.n, x = v => Math.max(0, Math.min(100, (v - 30) / 70 * 100)); return `<div class="ev-r${sum ? ' sum' : ''}${out ? ' kept' : ''}"><div class="ev-rt"><b>${esc(r.t)}</b><span>${r.ok} of ${r.n} right</span>${r.miss ? `<em>${esc(r.miss)}</em>` : ''}${like}</div>${sum ? '<div class="ev-d"></div>' : `<div class="ev-d" aria-hidden="true">${Array.from({ length: Math.min(r.n, 300) }, (_, i) => `<i class="${i < Math.round(r.ok * Math.min(r.n, 300) / r.n) ? '' : 'no'}"></i>`).join('')}</div>`}
  <div class="ev-w" role="img" aria-label="${Math.round(pt)} percent, could be anywhere from ${Math.round(lo)} to ${Math.round(hi)}"><i style="left:${x(lo)}%;width:${x(hi) - x(lo)}%"></i><s style="left:${x(pt)}%"></s>${e.bar.pct ? `<u style="left:${x(e.bar.pct)}%"></u>` : ''}<span>${Math.round(pt)}% (${Math.round(lo)} to ${Math.round(hi)})</span></div>${k >= 0 ? `<button type="button" class="ev-out" data-out="${k}" aria-pressed="${out}" aria-label="${esc(r.t)}: stays with a person"><i aria-hidden="true"></i><span>${out ? KEPT : LIVE}</span></button>` : ''}</div>`; };

/* ---- the tray: real cases they have heard of, to put on a pile as its example ---- */
// The player names the kind; the case only shows what they mean. The list is the one the design step ran (stepCall 'cases').
const exOf = (C, s) => s && s.ex && (C.evCases || []).find(c => c.id === s.ex);
const likeHTML = (C, s, k, ran) => { const c = exOf(C, s); return c ? `<p class="ev-like"><b>${esc(c.name)}</b> ${esc(c.item)}${ran ? '' : `<button type="button" data-unlike="${k}" aria-label="Take ${esc(c.name)} off this pile">Take off</button>`}</p>` : ''; };
const lastOf = (C, s) => { const c = exOf(C, s), r = c && (workOf(C.R).last || {})[c.id]; return r ? `<small class="ev-ex">Your example, "${esc(c.name)}": your drawing ${r.ok ? 'held' : 'broke on it'} when you ran it.</small>` : ''; };
async function tray(C, save) {
  const R = C.R, box = $('#evTray', C.main); if (!box) return; if (C.evFor !== R) { C.evFor = R; C.evCases = null; } if (C.evCases) { drawTray(C, save); return; }
  const v = await stepCall(C, 'cases'); if (C.R !== R || !box.isConnected) return; C.evCases = ((v && v.cases) || []).slice(0, 9); drawTray(C, save);
  const e = workOf(R).evals; if (e.slices.some(s => s.ex)) { const at = document.activeElement; if (at && at.closest && at.closest('#slices')) return; slices(C, save); if (e.result) run(C); }
}
function drawTray(C, save) {
  const box = $('#evTray', C.main), e = workOf(C.R).evals, on = new Set(e.slices.map(s => s.ex).filter(Boolean)); if (!box) return; if (e.result || !(C.evCases || []).length) { box.innerHTML = ''; return; }
  box.innerHTML = `<p class="ev-tl">Cases you've heard about. Put one on a pile, then name its kind.</p><div class="ev-tr">${C.evCases.map(c => `<button type="button" data-ex="${esc(c.id)}"${on.has(c.id) ? ' disabled' : ''} data-tip="${esc(c.item)}">${esc(c.name)}</button>`).join('')}</div>`;
  $$('[data-ex]', box).forEach(b => { b.onclick = () => {
    let k = e.slices.findIndex(s => !s.ex && !String(s.t).trim()); if (k < 0 && e.slices.length < 5) k = e.slices.push({ t: '', n: 0 }) - 1; if (k < 0) k = e.slices.findIndex(s => !s.ex); if (k < 0) { sfx('fail'); C.toast('Every pile has its example. Take one off first.'); return; }
    e.slices[k].ex = b.dataset.ex; sfx('paper'); save(); slices(C, save); drawTray(C, save); const f = $(`#es${k}`, C.main); if (f) { f.focus({ preventScroll: true }); scrollTo(f.closest('.ev-s'), 'nearest'); } }; });
}
async function go(C) {
  const R = C.R, w = workOf(R), e = w.evals; if (busy || !ready(e)) return; busy = true;
  try { const v = await stepCall(C, 'results'); if (!v || !v.result || C.R !== R) { C.toast("The run didn't come back. Try it again."); return; } e.result = v.result; w.done.evals = true; C.save(true); sfx('whoosh'); C.render(); const el = $('#evRun', C.main); scrollTo(el, 'start');
    if (!calmMotion()) { const d = $$('.ev-d i', el); d.forEach(x => { x.style.visibility = 'hidden'; }); const per = Math.max(1, Math.ceil(d.length / 12)); for (let i = 0; i < d.length; i += per) { d.slice(i, i + per).forEach(x => { x.style.visibility = ''; }); if ((i / per) % 3 === 0) sfx('blip', { pitch: d[i].className === 'no' ? 0.6 : 1.1 }); await new Promise(q => setTimeout(q, 26)); if (!el.isConnected) return; } }
    sfx('stamp'); } finally { busy = false; }
}
function lock(C) {
  const e = workOf(C.R).evals; if (!e.result) { S.fieldErr(C, '#evGo', 'Run version one on your set first.'); return; } if (!e.call) { S.fieldErr(C, '#evCall', 'Make the call: ship it, label more, or hold it back.'); return; }
  if (e.call === 'ship' && !liveRows(e, e.result.rows).length) { S.fieldErr(C, '#evCall', 'Every kind stays with a person, so nothing would ship. Let one go live, or hold it back.'); return; }
  if (words(e.why) < 3) { S.fieldErr(C, '#ev_why', 'Say why, in a line. Sam will ask.'); return; } if (!lockAsIs(C, needs(C))) return; syncDesign(C.R); S.lockEvals(C);
}
