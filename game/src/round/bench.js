// The bench at the top of every lesson in the Learning Center (DOM only; the rules are in core/bench.js). It draws itself
// inside #lcBench and redraws only that, so the page never jumps. One exercise is kept while the game is open: closing
// the sheet and coming back carries on. Opening the lesson again after finishing deals a different one.
import './bench.css';
import { esc } from '../core/text.js';
import { glyph, icon } from '../ui/ui.js';
import { LEARN, markDid } from '../core/lessons.js';
import { makeBench, benchOf, sortCheck, runCut, partsOf, cutTalk, weakSay, nextMonth, barRun, barTalk, barGood, buildCheck, orderCheck, pileRun, pileTalk, worse, prizeTalk, trimCheck } from '../core/bench.js';
import { $, $$, sfx, fx } from './dom.js';

export const ICON = { sort: 'notes', cut: 'calendar', weak: 'target', bar: 'chart', build: 'cards', order: 'flag', pile: 'folder', prize: 'clock', trim: 'chat' };
const VIEW = {}, ACT = {};
const start = { sort: () => ({ at: {}, hand: 0, go: 0 }), cut: () => ({ cuts: [], runs: [] }), weak: () => ({ i: 0, miss: {}, hit: false, fix: null, tried: [], first: 0 }), bar: () => ({ bar: 60, read: [], turn: 0, res: null }),
  build: () => ({ pick: {}, go: 0 }), order: () => ({ seq: [] }), pile: () => ({ on: [], turn: 0 }), prize: () => ({ told: 0, tried: [] }), trim: () => ({ out: [] }) };
const newOne = id => { const b = makeBench(id, (Date.now() ^ (Math.random() * 1e9)) >>> 0, (LEARN.did[id] && LEARN.did[id].last) || []); return { id, b, st: start[b.kind](), done: false }; };

// again: the player came in from outside (list, link, next lesson), so a finished exercise makes way for a new one.
export function bindBench(C, l, pane, again) {
  const box = $('#lcBench', pane); if (!box || !benchOf(l.id)) return;
  if (!C.bench || C.bench.id !== l.id || (again && C.bench.done)) C.bench = newOne(l.id);
  const draw = () => {
    const x = C.bench, k = x.b.kind;
    box.innerHTML = `<div class="bn-h">${icon(x.b.ic || ICON[k])}<b class="bn-t">${esc(x.b.verb)}</b>${x.b.scene ? `<span class="bn-s">${esc(x.b.scene)}</span>` : ''}</div><p class="bn-ask">${esc(x.b.ask)}</p>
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
  const NAMES = ['new', 'bin', 'back', 'cut', 'main', 'show', 'box', 'fix', 'read', 'opt', 'step', 'tool', 'guess', 'line'];
  box.onclick = e => { const el = e.target.closest('button'); if (!el || !box.contains(el)) return; const n = NAMES.find(k => el.dataset[k] !== undefined); if (n) act(el, n, el.dataset[n]); };
  // the bar slides without a redraw, so the mouse never loses it
  box.oninput = e => { if (e.target.id === 'bnTell') { C.bench.st.told = +e.target.value; $('#bnTold', box).textContent = e.target.value; $('[data-main]', box).disabled = !C.bench.st.told; return; }
    if (e.target.id !== 'bnBar') return; C.bench.st.bar = +e.target.value; slide(box, C.bench.b, C.bench.st); };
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

/* ---------- build ---------- */
VIEW.build = (b, st) => {
  const r = st.res, all = b.slots.every(s => st.pick[s.id] != null);
  return `<div class="bn-card">${b.slots.map(s => { const p = st.pick[s.id], o = p != null && s.opts[p], row = r && r.rows.find(x => x.id === s.id), good = row && row.v === 2;
    return `<section class="${row ? good ? 'ok' : 'no' : ''}"><h4>${esc(s.label)}</h4><div class="bn-pick">${o ? esc(o.t) : '<span>Choose one</span>'}</div>${row ? `<p class="bn-quote">${glyph(good ? 'check' : 'close')} ${esc(row.say)}</p>` : ''}
      <div class="bn-opts">${r || (st.held && st.held.includes(s.id)) ? '' : s.opts.map((q, k) => `<button type="button" data-opt="${s.id}:${k}" aria-pressed="${p === k}"${(st.no || []).includes(s.id + ':' + k) ? ' disabled' : ''}>${esc(q.t)}</button>`).join('')}</div></section>`; }).join('')}</div>
    ${r ? `<div class="bn-say ${r.right === r.of ? 'ok' : 'no'}" role="status"><b>${r.right === r.of ? 'All four hold up' : `${r.right} of ${r.of} hold up`}</b>${r.right === r.of ? '' : '<button type="button" class="btn sm" data-main="again">Change the rest</button>'}</div>`
      : `<div class="bn-act"><button type="button" class="btn" data-main="check"${all ? '' : ' disabled'}>${b.reader === 'Four weeks later' ? 'Run the month' : 'Hand it over'}</button></div>`}`;
};
ACT.build = (b, st, name, val, finish) => {
  if (name === 'opt') { const [s, k] = val.split(':'); st.pick[s] = +k; sfx('paper'); }
  if (name === 'main' && val === 'check') { st.res = buildCheck(b, st.pick); if (st.first == null) st.first = st.res.right; if (st.res.right === st.res.of) finish(st.first, st.res.of); else sfx('fail'); }
  if (name === 'main' && val === 'again') { st.held = st.res.rows.filter(r => r.v === 2).map(r => r.id); st.res.rows.forEach(r => { if (r.v < 2) { st.no = (st.no || []).concat(r.id + ':' + st.pick[r.id]); delete st.pick[r.id]; } }); st.res = null; sfx('click'); }
};

/* ---------- order ---------- */
VIEW.order = (b, st) => {
  const r = st.res, T = k => b.steps.find(s => s.id === k).t, left = b.steps.filter(s => !st.seq.includes(s.id));
  return `<div class="bn-two"><div><h4>Still to place</h4><div class="bn-pool">${left.map(s => `<button type="button" data-step="${s.id}">${esc(s.t)}</button>`).join('') || '<p class="bn-hint">All placed.</p>'}</div></div>
    <div><h4>Your order</h4><ol class="bn-seq">${b.steps.map((_, k) => { const id = st.seq[k], bad = r && id && r.bad.find(x => x.after === id); return `<li class="${id ? bad ? 'no' : r ? 'ok' : '' : 'gap'}"><em>${k + 1}</em>${id ? `<span>${esc(T(id))}${bad ? `<small>${esc(bad.why)}</small>` : ''}</span>${r ? '' : `<button type="button" class="bn-undo" data-back="${id}" aria-label="Take it back">${glyph('close')}</button>`}` : ''}</li>`; }).join('')}</ol></div></div>
    ${r ? `<div class="bn-say ${r.ok ? 'ok' : 'no'}" role="status"><b>${r.ok ? 'That order works. Nothing has to be done twice.' : `${(n => (n === 1 ? 'One step comes' : n + ' steps come'))(new Set(r.bad.map(x => x.after)).size)} too early`}</b>${r.ok ? '' : '<button type="button" class="btn sm" data-main="again">Rearrange from there</button>'}</div>` : `<div class="bn-act"><button type="button" class="btn" data-main="check"${left.length ? ' disabled' : ''}>Run the weeks</button></div>`}`;
};
ACT.order = (b, st, name, val, finish) => {
  if (name === 'step' && !st.seq.includes(val)) { st.seq.push(val); sfx('paper'); }
  if (name === 'back') { st.seq = st.seq.filter(k => k !== val); sfx('click'); }
  if (name === 'main' && val === 'check') { st.res = orderCheck(b, st.seq); st.go = (st.go || 0) + 1; if (st.res.ok) finish(Math.max(1, 4 - st.go), 3); else sfx('fail'); }
  if (name === 'main' && val === 'again') { st.seq = st.seq.slice(0, st.res.bad[0].at); st.res = null; sfx('click'); }
};

/* ---------- pile ---------- */
VIEW.pile = (b, st) => {
  const J = b.job, t = st.res, r = t ? t.r : pileRun(J, []), used = J.tools.filter(x => st.on.includes(x[0])).reduce((n, x) => n + x[3], 0), top = Math.max(...J.groups.map(g => g[2]));
  const bars = `<div class="bn-piles">${r.groups.map(g => `<div class="bn-pg"><b>${esc(g.label)}</b><i class="bn-pbar" style="--w:${g.n / top * 100}%">${g.by.map(x => `<i class="${x.kind}" style="flex:${x.n}" title="${x.n}">${x.n / top > 0.07 ? x.n : ''}</i>`).join('')}${g.left ? `<i class="hand" style="flex:${g.left}">${g.left / top > 0.05 ? g.left : ''}</i>` : ''}</i></div>`).join('')}
    <p class="bn-key"><i class="hand"></i> by hand <i class="rule"></i> a rule or a form, nobody checks <i class="model"></i> a model, somebody checks</p></div>`;
  return `<div class="bn-two wide"><div><h4>What to build<span>${used} of ${b.weeks} weeks</span></h4><div class="bn-tools">${J.tools.map(([k, tx, kind, w]) => { const on = st.on.includes(k); return `<button type="button" class="${kind}" data-tool="${k}" aria-pressed="${on}"${t || (!on && used + w > b.weeks) ? ' disabled' : ''}><b>${esc(tx)}</b><small>${{ rule: 'Rule', form: 'Form', model: 'Model' }[kind]}, ${w} week${w === 1 ? '' : 's'}</small></button>`; }).join('')}</div></div>
    <div><h4>One week of work<span>${t ? `${r.was} hours became ${r.hours}` : `${r.was} hours`}</span></h4>${bars}</div></div>
    ${t ? `<div class="bn-say ${t.good ? 'ok' : 'no'}" role="status"><div><b>${r.hands} hours by hand, ${r.read} hours checking</b>${t.say.map(x => `<p>${esc(x)}</p>`).join('')}</div>${t.good ? '' : '<button type="button" class="btn sm" data-main="again">Build something else</button>'}</div>` : `<div class="bn-act"><button type="button" class="btn" data-main="run">Build it and look at the week</button></div>`}`;
};
ACT.pile = (b, st, name, val, finish) => {
  if (name === 'tool') { st.on = st.on.includes(val) ? st.on.filter(k => k !== val) : st.on.concat(val); sfx('click'); }
  if (name === 'main' && val === 'run') { st.res = pileTalk(b, st.on); st.turn++; if (st.res.good) finish(Math.max(1, 4 - st.turn), 3); else sfx('fail'); }
  if (name === 'main' && val === 'again') { st.res = null; sfx('click'); }
};

/* ---------- prize ---------- */
VIEW.prize = (b, st) => {
  const q = b.q, all = Math.round(q.n * q.old / 60), t = st.res, W = t && worse(q), one = (h, c, l, from = 0) => `<div class="bn-wf"><span>${l}</span><i><i class="${c}" style="left:${Math.max(0, from) / all * 100}%;width:${Math.max(0, h) / all * 100}%"></i></i><b>${h.toLocaleString('en-US')}</b></div>`;
  return `<div class="bn-facts"><span><b>${q.n.toLocaleString('en-US')}</b> ${esc(b.thing)} a month</span><span><b>${q.old} min</b> to write one today</span><span><b>${q.read} min</b> to read a draft</span><span><b>${Math.round(q.ok * 100)} in 100</b> are right first time</span><span><b>${q.fix} min</b> to fix one that isn't</span></div>
    ${t ? `<div class="bn-fall">${one(all, 'was', 'Hours spent today')}${one(t.read, 'less', 'Reading drafts', all - t.read)}${one(t.fix, 'less', 'Fixing the wrong ones', all - t.read - t.fix)}${one(t.s, 'won', 'Hours really saved')}${one(st.told, 'told', 'What you told them')}</div>
      <div class="bn-say ${t.ok ? 'ok' : 'no'}" role="status"><p><b>You said ${st.told.toLocaleString('en-US')} hours, and it comes to ${t.s.toLocaleString('en-US')}.</b> ${esc(t.say)}</p></div>
      <h4>None of this has been timed yet. Which guess would you check first?</h4>
      <div class="bn-fixes">${W.slice().sort((x, y) => (x.id < y.id ? -1 : 1)).map(g => { const on = st.tried.includes(g.id), best = g.id === W[0].id; return `<button type="button" class="bn-fix${on ? best ? ' ok' : ' no' : ''}" data-guess="${g.id}"${on || st.tried.includes(W[0].id) ? ' disabled' : ''}>What if: ${esc(g.t.charAt(0).toLowerCase() + g.t.slice(1))}${on ? `<small>Then it saves ${g.h.toLocaleString('en-US')} hours, ${(t.s - g.h).toLocaleString('en-US')} fewer.</small>` : ''}</button>`; }).join('')}</div>
      ${st.tried.length ? `<div class="bn-say ${st.tried.includes(W[0].id) ? 'ok' : 'no'}" role="status"><p>${st.tried.includes(W[0].id) ? 'This is the one that moves the answer most. Time it with ten real ones in week one, before anyone puts the saving in a budget.' : 'It moves the answer, and another guess moves it more. Look at what each one is multiplied by.'}</p></div>` : ''}`
    : `<div class="bn-tell"><label for="bnTell">What do you tell them it saves?</label><input type="range" id="bnTell" min="0" max="${all}" step="5" value="${st.told}"><p><b id="bnTold">${st.told}</b> hours a month</p></div><div class="bn-act"><button type="button" class="btn" data-main="tell"${st.told ? '' : ' disabled'}>Tell them</button></div>`}`;
};
ACT.prize = (b, st, name, val, finish) => {
  if (name === 'main') { st.res = prizeTalk(b, st.told); sfx(st.res.ok ? 'success' : 'fail'); }
  if (name === 'guess') { st.tried.push(val); if (val === worse(b.q)[0].id) finish((st.res.ok ? 2 : 1) + (st.tried.length === 1 ? 1 : 0), 3); else sfx('fail'); }
};

/* ---------- trim ---------- */
VIEW.trim = (b, st) => {
  const t = trimCheck(b, st.out), r = st.res;
  return `<div class="bn-note bn-speech">${b.lines.map(l => { const cut = st.out.includes(l.id), row = r && r.rows.find(x => x.id === l.id); return `<button type="button" class="bn-lineb${cut ? ' cut' : ''}${row ? ' no' : ''}" data-line="${l.id}" aria-pressed="${cut}"${r ? ' disabled' : ''}>${esc(l.t)}</button>`; }).join(' ')}</div>
    <div class="bn-count"><span class="${t.fits ? '' : 'over'}"><b>${t.words}</b> words, and you have time for ${b.limit}</span></div>
    ${r ? `<div class="bn-say ${r.ok ? 'ok' : 'no'}" role="status"><div><b>${r.ok ? `That lands. ${esc(b.reader.charAt(0).toUpperCase() + b.reader.slice(1))} could repeat it to somebody else.` : `It fits. ${r.rows.length === 1 ? 'One line' : r.rows.length + ' lines'} to think about`}</b>${r.rows.map(x => `<p><b>${x.cut ? 'You cut' : 'You kept'}:</b> "${esc(x.t)}" ${esc(x.why)}</p>`).join('')}</div>${r.ok ? '' : '<button type="button" class="btn sm" data-main="again">Edit it</button>'}</div>`
      : `<div class="bn-act"><button type="button" class="btn" data-main="say"${t.fits && t.words ? '' : ' disabled'}>Say it</button></div>`}`;
};
ACT.trim = (b, st, name, val, finish) => {
  if (name === 'line') { st.out = st.out.includes(val) ? st.out.filter(k => k !== val) : st.out.concat(val); sfx('click'); }
  if (name === 'main' && val === 'say') { st.res = trimCheck(b, st.out); if (st.first == null) st.first = st.res.right; if (st.res.ok) finish(st.first, st.res.of); else sfx('fail'); }
  if (name === 'main' && val === 'again') { st.res = null; sfx('click'); }
};
