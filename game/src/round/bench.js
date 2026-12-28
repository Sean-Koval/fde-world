// The bench at the top of every lesson in the Learning Center (DOM only; the rules are in core/bench.js). It draws itself
// inside #lcBench and redraws only that, so the page never jumps. One exercise is kept while the game is open: closing
// the sheet and coming back carries on. Opening the lesson again after finishing deals a different one.
import './bench.css';
import { esc } from '../core/text.js';
import { glyph, icon } from '../ui/ui.js';
import { LEARN, markDid } from '../core/lessons.js';
import { makeBench, benchOf, sortCheck, runCut, partsOf, cutTalk, weakSay, nextMonth, barRun, barTalk, barGood } from '../core/bench.js';
import { $, $$, sfx, fx } from './dom.js';

export const ICON = { sort: 'notes', cut: 'calendar', weak: 'target', bar: 'chart' };
const VIEW = {}, ACT = {};
const start = { sort: () => ({ at: {}, hand: 0, go: 0 }), cut: () => ({ cuts: [], runs: [] }), weak: () => ({ i: 0, miss: {}, hit: false, fix: null, tried: [], first: 0 }), bar: () => ({ bar: 60, read: [], turn: 0, res: null }) };
const newOne = id => { const b = makeBench(id, (Date.now() ^ (Math.random() * 1e9)) >>> 0, (LEARN.did[id] && LEARN.did[id].last) || []); return { id, b, st: start[b.kind](), done: false }; };

// again: the player came in from outside (list, link, next lesson), so a finished exercise makes way for a new one.
export function bindBench(C, l, pane, again) {
  const box = $('#lcBench', pane); if (!box || !benchOf(l.id)) return;
  if (!C.bench || C.bench.id !== l.id || (again && C.bench.done)) C.bench = newOne(l.id);
  const draw = () => {
    const x = C.bench, k = x.b.kind;
    box.innerHTML = `<div class="bn-h">${icon(ICON[k])}<b class="bn-t">${esc(x.b.verb)}</b>${x.b.scene ? `<span class="bn-s">${esc(x.b.scene)}</span>` : ''}</div><p class="bn-ask">${esc(x.b.ask)}</p>
      <div class="bn-${k}">${VIEW[k](x.b, x.st, x)}</div>
      ${x.done ? `<div class="bn-end"><p><b>What people get wrong here.</b> ${esc(l.mistake)}</p><button type="button" class="btn sm" data-new="1">${glyph('dice')} Another one</button></div>` : ''}`;
  };
  const finish = (r, of) => { const x = C.bench; if (x.done) return; x.done = true; markDid(l.id, r, of, x.b.ids); sfx(r === of ? 'success' : 'blip'); if (r === of) fx('confetti'); };
  const act = (el, name, val) => {
    const x = C.bench;
    if (name === 'new') { sfx('paper'); C.bench = newOne(l.id); draw(); $('.bn-h', box).scrollIntoView({ block: 'nearest' }); return; }
    ACT[x.b.kind](x.b, x.st, name, val, finish);
    draw();
    // keep the keyboard where it was
    const same = $(`[data-${name}="${val}"]:not([disabled])`, box) || (C.bench.done && $('[data-new]', box)) || $('[data-main]:not([disabled])', box) || $('button:not([disabled])', box); if (same) same.focus({ preventScroll: true });
    const s = $('[role=status]', box); if (s && ['main', 'box', 'fix'].includes(name)) s.scrollIntoView({ block: 'nearest' });
  };
  const NAMES = ['new', 'bin', 'back', 'cut', 'main', 'show', 'box', 'fix', 'read'];
  box.onclick = e => { const el = e.target.closest('button'); if (!el || !box.contains(el)) return; const n = NAMES.find(k => el.dataset[k] !== undefined); if (n) act(el, n, el.dataset[n]); };
  // the bar slides without a redraw, so the mouse never loses it
  box.oninput = e => { if (e.target.id !== 'bnBar') return; C.bench.st.bar = +e.target.value; slide(box, C.bench.b, C.bench.st); };
  box.ondragstart = e => { const s = e.target.closest('[data-note]'); if (s) e.dataTransfer.setData('text/plain', s.dataset.note); };
  box.ondragover = e => { if (e.target.closest('.bn-bin')) e.preventDefault(); };
  box.ondrop = e => { const t = e.target.closest('.bn-bin'); if (!t) return; e.preventDefault(); const x = C.bench; if (x.b.kind !== 'sort') return; const id = e.dataTransfer.getData('text/plain'); if (x.b.items.some(i => i.id === id) && !x.st.res) { x.st.at[id] = t.dataset.b; sfx('paper'); draw(); } };
  box.onkeydown = e => { const x = C.bench; if (x.b.kind === 'sort' && /^[1-9]$/.test(e.key) && x.b.bins[e.key - 1] && !x.st.res) { e.stopPropagation(); act(null, 'bin', x.b.bins[e.key - 1].id); } };
  draw();
}

/* ---------- sort ---------- */
const nextNote = (b, st) => b.items.find(i => !st.at[i.id]);
VIEW.sort = (b, st, x) => {
  const cur = !st.res && nextNote(b, st), left = b.items.filter(i => !st.at[i.id]).length, row = id => st.res && st.res.rows.find(r => r.id === id);
  const slip = i => { const r = row(i.id), ok = r && (r.ok || st.shown);
    return `<li class="bn-slip${r ? r.ok ? ' ok' : ' no' : ''}"${r ? '' : ` draggable="true" data-note="${i.id}"`}><span>${esc(i.t)}</span>${r ? `<p>${glyph(r.ok ? 'check' : 'close')} ${esc(st.shown && !r.ok ? 'It belongs here. ' + r.why : r.say)}</p>` : `<button type="button" class="bn-undo" data-back="${i.id}" aria-label="Take it back">${glyph('back')}</button>`}</li>`; };
  const where = i => (st.shown ? i.bin : st.at[i.id]);
  const wrong = st.res ? st.res.of - st.res.right : 0;
  return `${st.res ? `<div class="bn-say ${wrong ? 'no' : 'ok'}" role="status"><b>${st.shown ? 'All in place now' : wrong ? `${st.res.right} of ${st.res.of} in the right place` : 'Every note is in the right place'}</b>
      ${wrong && !st.shown ? `<span class="row"><button type="button" class="btn sm" data-main="again">Move the ${wrong === 1 ? 'other one' : 'other ' + wrong}</button><button type="button" class="btn ghost sm" data-show="1">Show me</button></span>` : ''}</div>`
    : cur ? `<div class="bn-hand"><div class="bn-note" draggable="true" data-note="${cur.id}">${esc(cur.t)}</div><span class="bn-left">${left} to go</span></div>`
      : `<div class="bn-hand all"><span>All sorted. Move any you are unsure about, then hand them in.</span><button type="button" class="btn" data-main="check">Hand them in</button></div>`}
    <div class="bn-bins" style="--n:${b.bins.length}">${b.bins.map((n, k) => `<div class="bn-bin" data-b="${n.id}"><button type="button" class="bn-put" data-bin="${n.id}"${cur ? '' : ' disabled'}><b><kbd>${k + 1}</kbd>${esc(n.label)}</b><small>${esc(n.hint || '')}</small></button><ul>${b.items.filter(i => where(i) === n.id).map(slip).join('')}</ul></div>`).join('')}</div>`;
};
ACT.sort = (b, st, name, val, finish) => {
  if (name === 'bin') { const n = nextNote(b, st); if (n && !st.res) { st.at[n.id] = val; sfx('paper'); } }
  if (name === 'back') { delete st.at[val]; sfx('click'); }
  if (name === 'show') { st.shown = true; sfx('paper'); finish(st.first, st.res.of); }
  if (name === 'main' && val === 'again') { for (const r of st.res.rows) if (!r.ok) delete st.at[r.id]; st.res = null; sfx('click'); }
  if (name === 'main' && val === 'check') { st.res = sortCheck(b, st.at); if (st.first == null) st.first = st.res.right; sfx(st.res.right === st.res.of ? 'success' : 'fail'); if (st.res.right === st.res.of) finish(st.first, st.res.of); }
};

/* ---------- cut ---------- */
VIEW.cut = (b, st) => {
  const J = b.job, parts = partsOf(J, st.cuts), last = st.runs[st.runs.length - 1], live = last && last.key === st.cuts.join(), home = {};
  parts.forEach((p, i) => p.forEach(s => { home[s.id] = i; }));
  const steps = J.steps.map((s, k) => { const first = parts[home[s.id]][0] === s;
    return `<li class="bn-step p${home[s.id] % 6}">${first ? `<em>Part ${home[s.id] + 1}</em>` : ''}<b>${esc(s.t)}</b><small>${esc(s.who)}, ${s.d} day${s.d === 1 ? '' : 's'}${s.wait ? `. <u>Waits: ${esc(s.why)} on day ${s.wait}</u>` : ''}${s.after ? `. After ${s.after.map(a => `"${esc(J.steps.find(x => x.id === a).t)}"`).join(' and ')}` : ''}</small></li>
      ${k < J.steps.length - 1 ? `<li class="bn-gap"><button type="button" class="${st.cuts.includes(k) ? 'on' : ''}" data-cut="${k}" aria-pressed="${st.cuts.includes(k)}" aria-label="Cut after ${esc(s.t)}"><span>${st.cuts.includes(k) ? 'Cut. Press to join' : 'Cut here'}</span></button></li>` : ''}`; }).join('');
  const span = last ? Math.max(last.talk.run.end, ...st.runs.map(r => r.end)) + 1 : 0;
  const cal = last ? `<div class="bn-cal${live ? '' : ' old'}" style="--d:${span}">${last.talk.run.rows.map(x => `<div class="bn-row"><span>Part ${x.i + 1}</span><i class="bn-track">${x.idle ? `<i class="held" style="--a:${x.start - x.idle};--w:${x.idle}"></i>` : ''}<i class="p${x.i % 6}" style="--a:${x.start};--w:${x.end - x.start}"><b>${x.steps.length} step${x.steps.length === 1 ? '' : 's'}</b></i></i></div>`).join('')}
      <div class="bn-row ends"><span></span><i class="bn-track"><i class="flag" style="--a:${last.end};--w:0"><b>Day ${last.end}</b></i></i></div></div>
      ${last.talk.run.rows.some(x => x.idle) ? '<p class="bn-key"><i class="held"></i> Work that was ready and had to wait</p>' : ''}
      <div class="bn-say ${last.talk.lost <= 1 ? 'ok' : 'no'}" role="status"><div><b>It ends on day ${last.end}${last.talk.lost > 0 ? `. It can be done ${last.talk.lost} day${last.talk.lost === 1 ? '' : 's'} sooner` : ', the best it can do'}</b>${last.talk.say.map(s => `<p>${esc(s)}</p>`).join('')}</div></div>
      ${st.runs.length > 1 ? `<p class="bn-tries">Your runs: ${st.runs.map(r => `day ${r.end}`).join(', ')}</p>` : ''}`
    : `<div class="bn-wait"><p>Press <b>Cut here</b> between two steps to end a part.</p><p>Each part goes to one of you. It can't start until everything any of its steps waits for has arrived, and it ends with two days to hand it over.</p></div>`;
  return `<ol class="bn-steps">${steps}</ol><div class="bn-side"><button type="button" class="btn" data-main="run"${live ? ' disabled' : ''}>${last ? 'Run it again' : 'Run the calendar'}</button>${cal}</div>`;
};
ACT.cut = (b, st, name, val, finish) => {
  if (name === 'cut') { const k = +val; st.cuts = st.cuts.includes(k) ? st.cuts.filter(x => x !== k) : st.cuts.concat(k).sort((x, y) => x - y); sfx('click'); }
  if (name === 'main') { const talk = cutTalk(b.job, st.cuts); st.runs.push({ key: st.cuts.join(), end: talk.run.end, talk }); if (st.runs.length > 6) st.runs.shift(); if (talk.lost <= 1) finish(st.runs.length === 1 ? 3 : st.runs.length === 2 ? 2 : 1, 3); else sfx('fail'); }
};

/* ---------- weak ---------- */
VIEW.weak = (b, st, x) => {
  const s = b.sets[st.i], fx1 = st.fix != null ? s.fixes[st.fix] : null, last = st.i === b.sets.length - 1;
  const say = st.hit ? (fx1 ? '' : 'That is where it goes wrong. What would you change?') : st.told ? weakSay(s, st.told) : '';
  return `<div class="bn-top"><b>${esc(s.scene)}</b><span class="bn-left">Design ${st.i + 1} of ${b.sets.length}</span></div>
    <div class="bn-note case"><small>The awkward case</small>${esc(s.nasty)}</div>
    <div class="bn-flow${fx1 ? fx1.ok ? ' runs ok' : ' runs no' : ''}" style="--n:${s.boxes.length}">${s.boxes.map((q, k) => `<button type="button" class="bn-box ${q.kind}${st.hit && q.id === s.at ? fx1 && fx1.ok ? ' mended' : ' hit' : st.miss[q.id] ? ' miss' : ''}" data-box="${q.id}" style="--k:${k}"${st.hit ? ' disabled' : ''}><small>${{ in: 'Comes in', out: 'Goes out', model: 'Model', tool: 'Tool', rule: 'Rule', person: 'Person', store: 'Store' }[q.kind]}</small>${esc(q.t)}</button>`).join('')}</div>
    ${say ? `<div class="bn-say ${st.hit ? 'ok' : 'no'}" role="status"><p>${esc(say)}</p></div>` : st.hit ? '' : '<p class="bn-hint">Press the box where you would have stopped it.</p>'}
    ${st.hit ? `<div class="bn-fixes">${s.fixes.map((f, k) => `<button type="button" class="bn-fix${st.fix === k ? f.ok ? ' ok' : ' no' : ''}" data-fix="${k}"${(fx1 && fx1.ok) || st.tried.includes(k) ? ' disabled' : ''}>${esc(f.t)}</button>`).join('')}</div>` : ''}
    ${fx1 ? `<div class="bn-say ${fx1.ok ? 'ok' : 'no'}" role="status"><div><b>${fx1.ok ? 'The case again, with your change' : 'The case again. It still gets through'}</b><p>${esc(fx1.run)}</p></div>${fx1.ok ? (last ? '' : '<button type="button" class="btn sm" data-main="next">Next design</button>') : ''}</div>` : ''}`;
};
ACT.weak = (b, st, name, val, finish) => {
  const s = b.sets[st.i];
  if (name === 'box' && !st.hit) { st.told = val; if (val === s.at) { st.hit = true; if (!Object.keys(st.miss).length) st.first++; sfx('success'); } else { st.miss[val] = 1; sfx('fail'); } }
  if (name === 'fix') { st.fix = +val; const f = s.fixes[st.fix]; if (f.ok) { if (!st.tried.length) st.first++; sfx('success'); if (st.i === b.sets.length - 1) finish(st.first, b.sets.length * 2); } else { st.tried.push(st.fix); sfx('fail'); } }
  if (name === 'main') { Object.assign(st, { i: st.i + 1, miss: {}, hit: false, fix: null, tried: [], told: null }); sfx('paper'); }
};

/* ---------- bar ---------- */
const X = s => (s - 40) / 60 * 100;
const rowsOf = (b, st) => (st.res ? st.res.rows : b.past);
VIEW.bar = (b, st, x) => {
  const rows = rowsOf(b, st), r = st.res;
  const say = r ? `<div class="bn-say ${r.good ? 'ok' : 'no'}" role="status"><div><b>${r.out} went out, ${r.slipped.length ? `${r.slipped.length} of them ${b.job.bad}` : `none of them ${b.job.bad}`}. People read ${r.held}.</b>${r.talk.map(t => `<p>${esc(t)}</p>`).join('')}</div></div>` : '';
  return `<div class="bn-lanes${r ? ' after' : ''}"><div class="bn-line" style="left:calc(150px + (100% - 158px) * ${X(st.bar) / 100})"></div>
      ${b.job.kinds.map(([k, t]) => { const all = st.read.includes(k); let n = 0;
        return `<div class="bn-lane${all ? ' all' : ''}"><div class="bn-lab"><b>${esc(t)}</b><button type="button" class="bn-read" data-read="${k}" aria-pressed="${all}"${r ? ' disabled' : ''}>${all ? 'People read all' : 'Use the bar'}</button></div><div class="bn-dots">${rows.filter(q => q.k === k).map(q => { n++; const slip = r && r.slipped.includes(q); return `<i class="${q.bad ? 'bad' : 'good'}${slip ? ' slip' : ''}" data-s="${q.s}" style="--x:${X(q.s)};--y:${(n * 5) % 7}" title="Scored ${q.s}, ${q.bad ? b.job.bad : 'fine'}"></i>`; }).join('')}</div></div>`; }).join('')}
      <div class="bn-axis"><span>Grader's score</span><input type="range" id="bnBar" min="50" max="99" value="${st.bar}" aria-label="The bar"${r ? ' disabled' : ''}></div></div>
    <div class="bn-count">${count(b, st)}</div>
    ${say}
    ${r ? r.good ? '' : '<button type="button" class="btn" data-main="again">Change the rule</button>' : `<button type="button" class="btn" data-main="run">${st.turn ? 'Try it on another month' : 'Run it on next month'}</button>`}`;
};
function count(b, st) {
  const n = barRun(rowsOf(b, st), st, b.cap);
  return `<span><b>${st.bar}</b> the bar</span><span><b>${n.out}</b> go out by themselves</span><span class="${n.over ? 'over' : ''}"><b>${n.held}</b> go to people, who have time for ${b.cap}</span><span class="key"><i class="good"></i> fine <i class="bad"></i> ${b.job.bad}</span>`;
}
function slide(box, b, st) { $('.bn-line', box).style.left = `calc(150px + (100% - 158px) * ${X(st.bar) / 100})`; $('.bn-count', box).innerHTML = count(b, st); }
ACT.bar = (b, st, name, val, finish) => {
  if (name === 'read') { st.read = st.read.includes(val) ? st.read.filter(k => k !== val) : st.read.concat(val); sfx('click'); }
  if (name === 'main' && val === 'run') { const rows = nextMonth(b, st.turn++), res = barRun(rows, st, b.cap); st.res = { ...res, rows, talk: barTalk(b, st, res), good: barGood(b, res) }; if (st.res.good) finish(st.turn === 1 ? 3 : st.turn === 2 ? 2 : 1, 3); else sfx('fail'); }
  if (name === 'main' && val === 'again') { st.res = null; sfx('click'); }
};
