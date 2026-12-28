// Map the Fields on screen: the customer's export on the left, the screen it feeds on the right, and a cable for every
// field you join. Drag from a field to where it goes, or tap one and then the other. The bench at the bottom shows what
// you've picked up: the values seen so far, and how it should be treated on the way across. Rules: core/yard-map.js.
import { rectOf, pointOf } from '../ui/scale.js';
import { esc } from '../core/text.js';
import { SYSTEMS, rankOf, finishRound, secondRun, setDefended, roundSystem } from '../core/yard.js';
import { mapBoard, runMap, applyOne, TREATS, START_ROWS, PULL, BIG, mapDefence, mapPattern, dryRun, seenBefore } from '../core/yard-map.js';
import { newSeed, defendSet, defended, plural } from '../core/side.js';
import { factsHTML, feedHTML, runFeed, scoreHTML, defendHTML, bindDefend, refocus, still } from './side.js';
import { $, $$, sfx } from './dom.js';
import { earning } from './sidekit.js';
import { spotOf } from '../core/yard-spot.js';
import { runWagons, heapSVG, heapOf } from './yard-wagons.js';

const HUES = ['#f2c14e', '#7fa8e8', '#6cc48a', '#e88fb0', '#b99af0', '#f0955a'];
const sys = id => SYSTEMS.find(s => s.id === id);
let lastSys = null;
export function newMap(sysId = null) {
  const seed = newSeed(), id = sysId || roundSystem(seed, lastSys); lastSys = id;
  return { game: 'map', sys: id, seed, lv: rankOf().i, wires: {}, rec: 0, rows: START_ROWS, looks: null, asked: [], pick: null, phase: 'wire', tries: 0, run: null, def: null, out: null };
}
const boards = new Map();
export const boardOf = st => { const k = `${st.sys}:${st.seed}:${st.lv}`; if (!boards.has(k)) { boards.clear(); boards.set(k, mapBoard(st.sys, st.seed, st.lv)); } return boards.get(k); };
const looksLeft = (st, B) => B.looks - st.asked.length - (st.rows - START_ROWS) / PULL;
const ready = (st, B) => B.fields.every(f => st.wires[f.target]?.src && st.wires[f.target]?.treat);
const low = t => (t || '').replace(/^[A-Z](?![A-Z])/, c => c.toLowerCase());
const cell = v => (v === '' || v == null ? '<em>empty</em>' : esc(v));

// One wrong record on the target itself: what arrived, and what should have.
const wrongHTML = l => { const x = l.bad.find(b => 'got' in b); return x ? `<span class="ym-got bad"><s>${cell(x.got)}</s> <i>should be</i> <b>${cell(x.want)}</b></span>` : l.bad[0] ? `<span class="ym-got bad">${esc(l.bad[0].text)}</span>` : ''; };

/* ---------- the board ---------- */
function boardHTML(st, B) {
  const live = st.phase === 'wire', rec = B.sample[st.rec], used = {}, bad = {};
  B.fields.forEach((f, k) => { const w = st.wires[f.target]; if (w?.src) (used[w.src] ||= []).push(k); });
  if (st.run) st.run.lines.forEach(l => { bad[l.target] = l; });
  const src = B.columns.map(c => { const on = st.pick?.src === c.name, u = used[c.name] || [];
    return `<button class="ym-src${on ? ' on' : ''}${u.length ? ' used' : ''}" data-src="${esc(c.name)}" aria-pressed="${on}"${live ? '' : ' disabled'}${u.length ? ` style="--c:${HUES[u[0]]}"` : ''}><b>${esc(c.name)}</b><span class="ym-val">${cell(rec.cells[c.name])}</span>${st.asked.includes(c.name) ? '<i class="ym-asked" title="You asked about this one"></i>' : ''}<i class="ym-port" aria-hidden="true"></i></button>`; }).join('');
  const tgt = B.fields.map((f, k) => { const w = st.wires[f.target], on = st.pick?.to === f.target, t = w?.treat && TREATS[w.treat], got = w?.treat ? applyOne(B, f.target, w, rec) : null, l = bad[f.target];
    const line = !w?.src ? '<span class="ym-need">not connected yet</span>' : !t ? '<span class="ym-need">how should it come across?</span>' : t.rows ? `<span class="ym-got">${esc(t.label)}</span>` : `<span class="ym-got">${cell(got)}</span>`;
    const eg = l && !l.ok && st.phase === 'broke' ? wrongHTML(l) : '';
    const res = st.phase === 'wire' && !l ? '' : l ? `<span class="ym-res" data-res="${esc(f.target)}">${st.phase === 'run' ? '' : l.ok ? 'holds' : `${l.wrong} wrong`}</span>` : '';
    return `<button class="ym-tgt${on ? ' on' : ''}${w?.src ? ' used' : ''}${l && st.phase !== 'run' ? (l.ok ? ' ok' : ' no') : ''}" data-to="${esc(f.target)}" aria-pressed="${on}"${live ? '' : ' disabled'} style="--c:${HUES[k]}"><i class="ym-port" aria-hidden="true"></i><b>${esc(f.target)}</b>${res}<span class="ym-want">${esc(f.want)}</span>${eg || line}</button>`; }).join('');
  const left = looksLeft(st, B);
  return `<div class="ym-board${live ? '' : ' ran'}"><svg class="ym-cables" aria-hidden="true"></svg>
    <div class="ym-side"><div class="ym-cap"><b>Their export</b><span class="ym-flip"><button data-flip="-1" aria-label="Record before">‹</button><span>record ${st.rec + 1} of ${st.rows}</span><button data-flip="1" aria-label="Next record">›</button></span></div>${src}
      ${live ? `<button class="ym-more" data-pull${left >= 1 && st.rows < B.sample.length ? '' : ' disabled'}>Pull ${PULL} more records</button>` : ''}</div>
    <div class="ym-side to"><div class="ym-cap"><b>${esc(B.to)}</b></div>${tgt}</div></div>`;
}
// The dry run: this connection on every record you've looked at, one line each.
function dryHTML(st, B, f, w) {
  if (!w.treat) return '';
  if (f.rows) return '<p class="ym-tip dim">None of the records so far repeats. What a repeat means is something only they can tell you.</p>';
  return `<div class="ym-dry"><div class="ym-dh"><span>Comes in</span><i></i><span>Goes out</span></div>${dryRun(B, f.target, w, st.rows).map(x => `<button data-rec="${x.k}" class="${x.k === st.rec ? 'on' : ''}" title="Record ${x.k + 1}"><span>${cell(x.in)}</span><i aria-hidden="true"></i><span>${cell(x.out)}</span></button>`).join('')}</div>`;
}
// The bench: whatever you've picked up.
function benchHTML(st, B) {
  const p = st.pick, left = looksLeft(st, B), looks = `<span class="ym-looks" title="A look: 3 more records, or a question about one field">${left ? `${plural(left, 'look')} left` : 'No looks left'}</span>`;
  const run = `<button class="btn${ready(st, B) ? '' : ' ghost'}" id="ymRun"${ready(st, B) ? '' : ' disabled'}>Run the export</button>`;
  if (p?.src) {
    const c = B.columns.find(x => x.name === p.src), seen = B.sample.slice(0, st.rows).map(r => r.cells[p.src]), asked = st.asked.includes(p.src);
    return `<div class="ym-bench"><div class="ym-bh"><b class="mono">${esc(p.src)}</b>${looks}</div>
      <div class="ym-seen">${seen.map((v, k) => `<button data-rec="${k}" class="${k === st.rec ? 'on' : ''}">${cell(v)}</button>`).join('')}</div>
      <div class="ym-bf">${asked ? `<p class="ym-says"><b>${esc(sys(st.sys).ask.who)}:</b> "${esc(c.about)}"</p>` : `<button class="btn ghost sm" data-ask${left >= 1 ? '' : ' disabled'}>Ask what this field is</button>`}<span class="ym-tip">Now pick where it goes.</span></div></div>`;
  }
  if (p?.to) {
    const f = B.fields.find(x => x.target === p.to), w = st.wires[p.to], rec = B.sample[st.rec];
    if (!w?.src) return `<div class="ym-bench"><div class="ym-bh"><b class="mono">${esc(p.to)}</b>${looks}</div><p class="ym-tip">${esc(f.want)}. Pick the field that feeds it.</p></div>`;
    return `<div class="ym-bench"><div class="ym-bh"><b class="mono">${esc(w.src)} <i>to</i> ${esc(p.to)}</b><button class="ym-cut" data-cut>Unplug</button></div>
      ${f.list ? `<p class="ym-tip">Their list: ${esc(f.list)}.</p>` : ''}
      <div class="ym-treats">${f.treats.map((t, k) => { const v = applyOne(B, p.to, { src: w.src, treat: t }, rec); return `<button data-treat="${t}" class="${w.treat === t ? 'on' : ''}" aria-pressed="${w.treat === t}"><kbd>${k + 1}</kbd><span>${esc(TREATS[t].label)}${v == null ? '' : `<small>${cell(v)}</small>`}</span></button>`; }).join('')}</div>
      ${dryHTML(st, B, f, w)}
      <div class="ym-bf"><button class="btn ghost sm" data-srcof="${esc(w.src)}">See ${esc(w.src)}</button>${ready(st, B) ? run : `<span class="ym-tip">${B.fields.filter(x => st.wires[x.target]?.treat).length} of ${B.fields.length} connected</span>`}</div></div>`;
  }
  const n = B.fields.filter(f => st.wires[f.target]?.treat).length;
  return `<div class="ym-bench"><div class="ym-bh"><span class="ym-tip">${ready(st, B) ? 'Every field is connected.' : n ? `${n} of ${B.fields.length} connected.` : 'Pick a field on the left, then the place it feeds on the right.'}</span>${looks}</div>${left && !n ? '<p class="ym-tip dim">Not sure what a field holds? A look pulls more records, or asks the customer about one field.</p>' : ''}<div class="ym-bf">${run}</div></div>`;
}

// What broke, on which record, and whether the records you had looked at could have told you.
function failHTML(st, B, l) {
  const f = B.fields.find(x => x.target === l.target), w = st.wires[l.target], eg = l.bad.filter(x => 'got' in x).slice(0, 2), k = f.rows ? -1 : seenBefore(B, l.target, w, B.sample.length);
  return `<div class="ym-fail"><b class="mono">${esc(l.target)}</b><span>${l.wrong} of ${l.of} wrong</span>
    ${eg.length ? `<table class="ym-eg"><tr><th>Came in</th><th>Went out</th><th>Should be</th></tr>${eg.map(x => `<tr><td>${cell(x.cell)}</td><td class="no">${cell(x.got)}</td><td class="ok">${cell(x.want)}</td></tr>`).join('')}</table>` : l.bad.slice(0, 1).map(x => `<p>${esc(x.text)}</p>`).join('')}
    <p class="ym-could">${f.rows ? 'No small sample shows this. A repeat turns up once in a while, so it has to be asked.' : k < 0 ? 'None of the records you could look at shows it. The note tells you, or the customer does if you ask.' : k < st.rows ? `Record ${k + 1}, which you had looked at, already showed it.` : `The ${st.rows} records you looked at don't show it. ${st.rows < 7 && k >= 7 ? 'Pulling more, twice,' : 'Pulling more'} would have.`}</p></div>`;
}

/* ---------- screens ---------- */
export function mapHTML(st) {
  const B = boardOf(st), S = sys(st.sys);
  const head = `<div class="ym-head"><b>${esc(S.name)}</b> <i aria-hidden="true"></i> <b>${esc(B.to)}</b><span>${esc(B.what)}</span></div>`;
  const goal = `<p class="yd-goal">Join each field on the right to one from their export, and say how it should come across. Then ${BIG} records run through it.</p>`;
  if (st.phase === 'done') return resultHTML(st, B, S);
  if (st.phase === 'why') return `${head}${defendHTML(st.def, `${S.ask.who} asks`)}`;
  if (st.phase === 'run') return `${head}<div class="ym-work ran">${boardHTML(st, B)}<div class="ym-log"><div class="ym-meter"><i></i><span>0 of ${BIG}</span></div>${feedHTML('The whole export')}</div></div>`;
  if (st.phase === 'broke') {
    const b = st.run.lines.filter(l => !l.ok);
    return `${head}<div class="ym-work ran"><div class="cr-card ym-broke"><div class="cr-title">${plural(b.length, 'cable')} didn't hold</div>${b.map(l => failHTML(st, B, l)).join('')}
      <div class="row"><button class="btn" data-rewire>Rewire and run it again</button><button class="btn ghost" data-take>Leave it there</button></div><p class="mute sm">A second run earns one star less than it would have the first time.</p></div>${boardHTML(st, B)}</div>`;
  }
  return `${head}${goal}<div class="ym-work">${factsHTML(B.facts.map(x => ({ who: '', says: x })), B.stale ? `${S.ask.who}'s note, a year old. One line of it is no longer true` : `The note that came with it. ${S.ask.who}`)}${boardHTML(st, B)}${benchHTML(st, B)}</div>`;
}
function resultHTML(st, B, S) {
  const o = st.out, off = st.run.lines.filter(l => !l.ok), ok = st.run.lines.filter(l => l.ok), lines = [];
  const good = [['It connects.', `${ok.length} of ${st.run.lines.length} fields came out right on all ${BIG} records.`], ['It holds at volume.', `The rare records went through too.`], ['Right the first time.', 'Nobody had to clean up after a bad run.']];
  for (let k = 0; k < o.stars; k++) lines.push({ on: true, label: good[k][0], why: good[k][1] });
  off.slice(0, 3 - lines.length).forEach(l => lines.push({ on: false, label: `${l.target} broke.`, why: `${l.wrong} of ${l.of} came out wrong.` }));
  if (lines.length < 3) lines.push({ on: false, label: 'It took two runs.', why: 'The first one put wrong values on their screen.' });
  const yours = f => { const w = st.wires[f.target]; return w?.src ? `${w.src}, ${low(TREATS[w.treat]?.label)}` : 'nothing'; };
  // open: whatever broke, in this run or in the first one
  const first = st.first || st.run, rows = B.fields.map((f, k) => ({ f, l: st.run.lines[k], was: first.lines[k] })).sort((a, b) => a.was.ok - b.was.ok).map(({ f, l, was }) => { const eg = was.bad.find(x => 'got' in x), hurt = !l.ok || !was.ok;
    return `<details class="ym-why${l.ok ? '' : ' no'}"${hurt ? ' open' : ''}><summary><b class="mono">${esc(f.target)}</b> ${l.ok ? (was.ok ? 'held' : 'held the second time') : 'broke'}</summary><div class="ym-wg">
      ${was.ok ? '' : `<p><b>What broke:</b> ${eg ? `${cell(eg.cell)} arrived as ${cell(eg.got)}, ${was.wrong} of ${was.of} wrong` : was.empty ? 'nothing was connected' : `${was.wrong} of ${was.of} rows wrong`}${l.ok ? '' : `. You had ${esc(yours(f))}`}.</p>`}
      <p><b>Why:</b> ${f.stale ? `The note was out of date here. ` : ''}${esc(f.why)}</p>${l.ok && was.ok ? '' : `<p><b>It needed:</b> ${esc(f.src)}, ${esc(low(TREATS[f.treat].label))}</p>`}
      <p class="ym-spot"><b>At a customer:</b> ${esc(spotOf('map', f.kind))}</p></div></details>`; }).join('');
  return `${scoreHTML({ title: o.stars === 3 ? 'All of it holds' : o.stars ? 'Most of it holds' : 'Not yet', lines, best: o.best, defended: defended(st.def.qs, st.def.picks) })}${st.rankLine || ''}
    <div class="ym-whys">${rows}</div><div class="yd-take"><b>Take this with you</b><p>${esc(mapPattern(B, (st.first || st.run).lines).text)}</p></div>
    <div class="row yd-foot"><button class="btn" data-again>New export</button><button class="btn ghost sm" data-back>Back to the yard</button></div>`;
}

/* ---------- cables ---------- */
// One curve per join, from port to port. `flow` hangs moving wagons on them.
function drawCables(pane, st, B, extra = null) {
  const box = $('.ym-board', pane), svg = $('.ym-cables', pane); if (!box || !svg) return;
  const R = rectOf(box); svg.setAttribute('viewBox', `0 0 ${R.width} ${R.height}`); svg.setAttribute('width', R.width); svg.setAttribute('height', R.height);
  const port = el => { const r = rectOf($('.ym-port', el)); return [r.left + r.width / 2 - R.left, r.top + r.height / 2 - R.top]; };
  const curve = (a, b) => { const d = Math.max(18, (b[0] - a[0]) * 0.55); return `M${a[0]} ${a[1]}C${a[0] + d} ${a[1]} ${b[0] - d} ${b[1]} ${b[0]} ${b[1]}`; };
  const out = [], top = []; // the boxes, the wagons and the piles lie over every cable
  B.fields.forEach((f, k) => {
    const w = st.wires[f.target]; if (!w?.src) return;
    const a = $(`[data-src="${CSS.escape(w.src)}"]`, pane), b = $(`[data-to="${CSS.escape(f.target)}"]`, pane); if (!a || !b) return;
    const d = curve(port(a), port(b)), l = st.run?.lines[k], dim = st.pick && st.pick.to !== f.target && st.pick.src !== w.src;
    const e = port(b), t = w.treat && TREATS[w.treat], tag = !t ? '?' : w.treat === 'prefix' ? `+ ${f.prefix || B.prefix}` : t.tag, tw = Math.round(tag.length * 6.7 + 9), tx = e[0] - 13 - tw;
    const cut = l && st.phase === 'broke' && !l.ok, cls = `${w.treat ? '' : 'loose'}${dim ? ' dim' : ''}${cut ? ' cut' : ''}`;
    out.push(`<g data-cable="${esc(f.target)}" class="${cls}" style="--c:${HUES[k]}"><path class="sh" d="${d}"/><path class="cb" d="${d}"/></g>`);
    top.push(`<g data-top="${esc(f.target)}" class="${cls}" style="--c:${HUES[k]}"><g class="cars">${cut ? heapSVG(e, heapOf(l.wrong / l.of)) : ''}</g><g class="ym-tag"><title>${esc(t ? t.label : 'Not set yet')}</title><rect x="${tx}" y="${e[1] - 9}" width="${tw}" height="18"/><text x="${tx + tw / 2}" y="${e[1] + 4}">${esc(tag)}</text></g></g>`);
  });
  if (extra) out.push(`<g class="loose" style="--c:#fff"><path class="cb" d="${curve(extra.a, extra.b)}"/></g>`);
  svg.innerHTML = out.join('') + top.join('');
  return { R, port };
}

export function bindMap(C, pane, { open, foot, rankLine, progress }) {
  const st = C.yard, B = boardOf(st), redraw = sel => { open(C); refocus(sel); };
  pane.classList.add('ym-pane');
  if (st.phase === 'done') { foot(C, pane, newMap); return; }
  if (st.phase === 'why') {
    const keys = bindDefend(pane, st.def, redraw, () => { st.phase = 'done'; if (defended(st.def.qs, st.def.picks)) earning(() => setDefended(st.sys)); progress(); open(C); pane.scrollTop = 0; refocus('[data-again]'); });
    pane.onkeydown = e => { keys(e); }; return;
  }
  const paint = extra => drawCables(pane, st, B, extra); paint();
  if (window.ResizeObserver) { pane.__ro?.disconnect(); let was = ''; pane.__ro = new ResizeObserver(() => { const b = $('.ym-board', pane); if (!b) { pane.__ro.disconnect(); return; } const now = `${b.offsetWidth}x${b.offsetHeight}`; if (was && now !== was) { paint(); pane.__wagons?.(); } was = now; }); pane.__ro.observe($('.ym-board', pane)); }
  $$('[data-flip]', pane).forEach(b => { b.onclick = () => { st.rec = (st.rec + +b.dataset.flip + st.rows) % st.rows; sfx('paper'); redraw(`[data-flip="${b.dataset.flip}"]`); }; });
  const end = () => { st.out = finishRound('maps', st.sys, st.seed, st.tries > 1 ? secondRun(st.first.stars, st.run.stars) : st.run.stars, B.fields.find(f => !st.first.lines.find(l => l.target === f.target).ok)?.kind); st.rankLine = rankLine(st.out); progress(); st.def = { qs: defendSet(st.seed, mapDefence(B)), picks: [], i: 0 }; st.phase = 'why'; open(C); pane.scrollTop = 0; refocus('[data-why="0"]'); };
  if (st.phase === 'broke') {
    $('[data-rewire]', pane).onclick = () => { sfx('paper'); st.phase = 'wire'; st.pick = null; redraw('.ym-tgt.no'); };
    $('[data-take]', pane).onclick = end; return;
  }
  if (st.phase === 'run') { playRun(C, pane, st, B, () => { if (st.run.broken && st.tries < 2) { st.phase = 'broke'; sfx('fail'); open(C); pane.scrollTop = 0; refocus('[data-rewire]'); } else end(); }); return; }

  const join = (src, to) => {
    const had = st.wires[to]; st.run = null;
    st.wires[to] = { src, treat: had?.treat || null }; st.pick = { to }; sfx('click'); redraw(['.ym-treats .on', '[data-treat]']);
  };
  const tapSrc = name => { if (st.pick?.to && !st.wires[st.pick.to]?.src) { join(name, st.pick.to); return; } st.pick = st.pick?.src === name ? null : { src: name }; sfx('click'); redraw(`[data-src="${CSS.escape(name)}"]`); };
  const tapTo = t => { if (st.pick?.src) { join(st.pick.src, t); return; } st.pick = st.pick?.to === t ? null : { to: t }; sfx('click'); redraw(`[data-to="${CSS.escape(t)}"]`); };
  $$('[data-to]', pane).forEach(b => { b.onclick = () => tapTo(b.dataset.to); });
  // a field can be dragged across with a mouse; with a finger you tap one and then the other, so the page still scrolls
  $$('[data-src]', pane).forEach(b => {
    let from = null, moved = false;
    b.onclick = () => { if (moved) { moved = false; return; } tapSrc(b.dataset.src); };
    b.onpointerdown = e => { if (e.pointerType === 'touch' || e.button) return; from = [e.clientX, e.clientY]; moved = false; b.setPointerCapture(e.pointerId); };
    b.onpointermove = e => {
      if (!from || (!moved && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 6)) return;
      moved = true; pane.classList.add('ym-drag'); const R = rectOf($('.ym-board', pane)), r = rectOf($('.ym-port', b)), [px, py] = pointOf(e);
      paint({ a: [r.left + r.width / 2 - R.left, r.top + r.height / 2 - R.top], b: [px - R.left, py - R.top] });
      const over = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-to]'); $$('.ym-tgt.over', pane).forEach(x => x.classList.remove('over')); if (over) over.classList.add('over');
    };
    b.onpointerup = b.onpointercancel = e => { if (!from) return; from = null; pane.classList.remove('ym-drag'); if (!moved) return; const over = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-to]'); if (over && e.type === 'pointerup') join(b.dataset.src, over.dataset.to); else { $$('.ym-tgt.over', pane).forEach(x => x.classList.remove('over')); paint(); } };
  });
  const treat = t => { const to = st.pick.to; st.wires[to].treat = t; st.run = null; sfx('click'); const nx = B.fields.find(f => !st.wires[f.target]?.treat); if (!nx) redraw('#ymRun'); else redraw(`[data-treat="${t}"]`); };
  $$('[data-treat]', pane).forEach(b => { b.onclick = () => treat(b.dataset.treat); });
  $$('[data-rec]', pane).forEach(b => { b.onclick = () => { st.rec = +b.dataset.rec; sfx('paper'); redraw(`[data-rec="${b.dataset.rec}"]`); }; });
  const on = (sel, fn) => { const b = $(sel, pane); if (b) b.onclick = () => fn(b); };
  on('[data-cut]', () => { delete st.wires[st.pick.to]; const t = st.pick.to; sfx('paper'); redraw(`[data-to="${CSS.escape(t)}"]`); });
  on('[data-srcof]', b => { st.pick = { src: b.dataset.srcof }; sfx('click'); redraw('[data-ask]'); });
  on('[data-ask]', () => { if (looksLeft(st, B) < 1) return; st.asked.push(st.pick.src); sfx('paper'); redraw(`[data-src="${CSS.escape(st.pick.src)}"]`); });
  on('[data-pull]', () => { if (looksLeft(st, B) < 1) return; st.rec = st.rows; st.rows = Math.min(B.sample.length, st.rows + PULL); sfx('paper'); redraw('[data-flip="1"]'); });
  on('#ymRun', () => { if (!ready(st, B)) return; st.run = runMap(B, st.wires); st.first ||= st.run; st.tries++; st.phase = 'run'; st.pick = null; sfx('door'); open(C); pane.scrollTop = 0; });
  pane.onkeydown = e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[1-4]$/.test(e.key) && st.pick?.to) { const b = $$('[data-treat]', pane)[+e.key - 1]; if (b) { e.preventDefault(); treat(b.dataset.treat); } return; }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { const el = document.activeElement, list = el?.closest?.('.ym-side') && $$('.ym-src, .ym-tgt', el.closest('.ym-side')), k = list ? list.indexOf(el) : -1; if (k >= 0) { e.preventDefault(); list[(k + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length].focus(); } return; }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const el = document.activeElement; if (el?.closest?.('.ym-side')) { e.preventDefault(); $(e.key === 'ArrowRight' ? '.ym-tgt' : '.ym-src', pane)?.focus(); } }
  };
}

/* ---------- the run ---------- */
// The export goes through: wagons on every cable, a counter, and a line in the feed when a cable first gives way.
function playRun(C, pane, st, B, done) {
  const bad = st.run.lines.filter(l => !l.ok).sort((a, b) => a.first - b.first), meter = $('.ym-meter', pane);
  const ev = [{ at: 0, t: '1', text: `${BIG} records start across.` }, ...bad.map(l => ({ at: l.first + 1, t: String(l.first + 1), text: `${l.target}: ${l.bad[0]?.text || 'nothing arrives.'}`, tone: 'bad', to: l.target, hold: 1500 }))];
  if (!bad.length) ev.push({ at: 180, t: '180', text: 'The rare ones are coming through now.', tone: '' });
  ev.push({ at: BIG, t: String(BIG), text: bad.length ? `Done. ${plural(bad.length, 'field')} on their screen can't be trusted.` : 'Done. Every field came out right.', tone: bad.length ? 'warn' : 'ok', hold: 1100 });
  // the wagons start again on the new cables when the window changes size
  const down = new Set(), q = (a, t) => $(`[data-${a}="${CSS.escape(t)}"]`, pane); let cars = null;
  const lay = () => { cars?.stop(); const box = rectOf($('.ym-board', pane)); cars = runWagons(B.fields.map((f, k) => { const p = rectOf($('.ym-port', q('to', f.target))), port = [p.left + p.width / 2 - box.left, p.top + p.height / 2 - box.top]; return { el: q('cable', f.target), top: $('.cars', q('top', f.target)), port, share: st.run.lines[k].wrong / BIG }; })); down.forEach(cut); };
  const cut = t => { cars.brake(B.fields.findIndex(f => f.target === t)); q('cable', t)?.classList.add('cut'); q('top', t)?.classList.add('cut'); };
  lay(); pane.__wagons = () => { if (st.phase === 'run') lay(); };
  const set = n => { $('i', meter).style.width = `${n / BIG * 100}%`; $('span', meter).textContent = `${n} of ${BIG}`; st.run.lines.forEach(l => { const el = $(`[data-res="${CSS.escape(l.target)}"]`, pane); if (!el) return; const w = l.ok || n <= l.first ? 0 : Math.max(1, Math.round(l.wrong * (n - l.first) / Math.max(1, BIG - l.first))); el.textContent = w ? `${w} wrong` : n ? 'fine' : ''; el.closest('.ym-tgt').classList.toggle('no', !!w); }); };
  set(0);
  // records without a reason to stop at still count up: the first bad one often comes early
  let shown = 0, raf = 0; const to = n => { cancelAnimationFrame(raf); if (still()) { shown = n; set(n); return; } const from = shown, t0 = performance.now(); const tick = t => { if (!meter.isConnected) return; const k = Math.min(1, (t - t0) / 700); shown = Math.round(from + (n - from) * k); set(shown); if (k < 1) raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); };
  // the moment a cable gives way: it goes red and jolts, its wagons start to tip, and the target shows what arrived
  const brake = t => { down.add(t); cut(t); q('cable', t)?.classList.add('jolt'); const l = st.run.lines.find(x => x.target === t), got = $('.ym-got, .ym-need', q('to', t)), eg = wrongHTML(l); if (got && eg) got.outerHTML = eg; };
  runFeed(pane, ev, { ms: 420, onStep: (k, e) => { to(e.at); if (e.to) brake(e.to); }, onDone: () => { if (still()) done(); else setTimeout(() => { if (meter.isConnected) done(); }, 700); } });
}
