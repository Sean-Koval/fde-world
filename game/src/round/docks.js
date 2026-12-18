// Decomposition Docks' sheet (opened inside the Harbour Master's office or from the ship, bus 'hud:docks'): pick a game, play
// Load the Ship or First Crate, see the result. Logic lives in core/docks.js.
// Load the Ship: tap a crate on the dock to load it, tap a loaded crate to unload it, the arrows move it earlier or
// later. The hold gauge shows days used. Sail judges the load (a change may land first, on the jobs that have one).
import './career.css';
import './tower.css';
import './yard.css';
import './docks.css';
import { bus } from '../bus.js';
import { esc } from '../core/text.js';
import { syncSoon } from '../core/team.js';
import { PUZZLES, LEVELS, DRILL_N, DOCKS, loadDocks, puzzleById, levelPuzzles, crateOf, dockCrates, holdOf, depsOf,
  loadDays, canSail, finishLoad, refOrder, starsFor, totalStars, maxStars, levelOpen, puzzleOpen, docksLine, nextPuzzle,
  drillSet, finishDrill, newSeed } from '../core/docks.js';
import { $, $$, sfx, fx } from './dom.js';
import { SET } from '../core/settings.js';

const TITLE = 'Decomposition Docks';
// Test hook: the page tests read the reference loads from here (the answers are in the page code anyway).
if (typeof window !== 'undefined') window.__docks = { PUZZLES, puzzleById, refOrder, drillSet, depsOf };

export function openDocks(C, opts = {}) {
  loadDocks();
  if (opts.view === 'jobs' && !(C.docks && (C.docks.view === 'load' || C.docks.view === 'drill') && !C.docks.out)) C.docks = { view: 'jobs' };
  if (opts.view === 'drill' && !(C.docks && C.docks.view === 'drill' && !C.docks.out)) C.docks = newDrill(); // the chart table inside
  const st = C.docks || (C.docks = { view: 'menu' });
  const wide = bind => pane => { pane.classList.add('dk-pane'); bind(pane); };
  if (st.view === 'load') { C.openSheet('docks', TITLE, loadHTML(st), wide(pane => bindLoad(C, pane))); return; }
  if (st.view === 'drill') { C.openSheet('docks', TITLE, drillHTML(st), wide(pane => bindDrill(C, pane))); return; }
  if (st.view === 'jobs') { C.openSheet('docks', TITLE, jobsHTML(), wide(pane => bindJobs(C, pane))); return; }
  C.openSheet('docks', TITLE, menuHTML(), wide(pane => bindMenu(C, pane)));
}
const starRow = (n, max = 3) => `<span class="yd-stars dk-stars" aria-label="${n} of ${max} stars">${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(Math.max(0, max - n))}</span>`;
// Every redraw rebuilds the sheet, so put keyboard focus back where it was.
function redraw(C, sel) {
  openDocks(C);
  const p = $('#round .rd-sheet .pane'); const el = p && sel ? [].concat(sel).map(q => $(q, p)).find(Boolean) : null;
  if (el) try { el.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
}

/* ---------- menu ---------- */
function menuHTML() {
  const d = DOCKS.drill;
  return `<p class="sm">Every customer job is too big to ship in one go. Split it into crates, load the ones that belong in the first sailing, and load them in an order that works. ${esc(docksLine())}</p>
    <div class="yd-games">
      <div class="cr-card"><div class="cr-tag">Load the Ship · about 3 min a job</div><p class="sm" style="margin:4px 0">A customer job and a pile of crates. Load the v1 crates, leave the decoys on the dock, load each crate after what it needs, and fit the hold. ${PUZZLES.length} jobs in ${LEVELS.length} levels; each sails for up to three stars.</p>
        <div class="row"><button class="btn sm" data-go="jobs">Choose a job</button><span class="mute sm">${starRow(Math.round(totalStars() / maxStars() * 5), 5)} ${totalStars()} of ${maxStars()} stars</span></div></div>
      <div class="cr-card"><div class="cr-tag">First Crate · about 1 min</div><p class="sm" style="margin:4px 0">Quick-fire: two crates from one job. Which loads first? ${DRILL_N} in a row, each with the reason.</p>
        <div class="row"><button class="btn sm" data-go="drill">Start</button><span class="mute sm">${d.tries ? `Best ${d.best} of ${DRILL_N}` : 'Not tried yet'}</span></div></div>
    </div>
    <p class="mute sm">Both count toward "Decomposition and first slice" on your skill map.</p>`;
}
function bindMenu(C, pane) {
  $$('[data-go]', pane).forEach(b => b.onclick = () => {
    sfx('door');
    C.docks = b.dataset.go === 'drill' ? newDrill() : { view: 'jobs' };
    openDocks(C);
  });
}

/* ---------- the list of jobs ---------- */
function jobsHTML() {
  return LEVELS.map(l => {
    const open = levelOpen(l.n), ps = levelPuzzles(l.n);
    const rows = ps.map(p => `<div class="dk-jobrow${open ? '' : ' locked'}"><div class="dk-jobt"><b>${esc(p.company)}</b><span class="sm">${esc(p.job)}</span></div>
        <div class="dk-jobr">${starRow(starsFor(p.id))}<button class="btn sm${starsFor(p.id) ? ' ghost' : ''}" data-job="${p.id}"${open ? '' : ' disabled'}>${starsFor(p.id) ? 'Again' : 'Load'}</button></div></div>`).join('');
    return `<div class="cr-card dk-level"><div class="cr-tag">Level ${l.n} · ${esc(l.name)}${open ? '' : ' · locked'}</div><p class="sm" style="margin:2px 0 6px">${esc(l.blurb)}${open ? '' : ` Clear two level ${l.n - 1} jobs with two stars or more to open it.`}</p>${rows}</div>`;
  }).join('') + '<div class="row" style="margin-top:10px"><button class="btn ghost sm" data-back>Back</button></div>';
}
function bindJobs(C, pane) {
  $$('[data-job]', pane).forEach(b => b.onclick = () => { const p = puzzleById(b.dataset.job); if (!puzzleOpen(p)) return; sfx('paper'); C.docks = newLoad(p.id); redraw(C, '.dk-dock .dk-crate'); });
  const bk = $('[data-back]', pane); if (bk) bk.onclick = () => { C.docks = { view: 'menu' }; openDocks(C); };
}

/* ---------- Load the Ship ---------- */
const newLoad = pid => ({ view: 'load', pid, load: [], changed: false, asked: null, out: null, t0: Date.now() });
const TAG_LABEL = { decoy: 'Decoy aboard', missing: 'Left on the dock', order: 'Loaded out of order', dropped: 'Blocked by the change' };
function crateNeeds(p, c, st) {
  const lv = LEVELS.find(l => l.n === p.level), out = [];
  for (const d of depsOf(p, c.id)) {
    if (d.hidden ? !(st.asked != null && p.asks[st.asked].reveals) : !lv.needs) continue;
    out.push(`${d.hidden ? 'Marlo: ' : ''}after ${crateOf(p, d.on).label}`);
  }
  return out;
}
function crateHTML(p, c, st, where, k) {
  const needs = crateNeeds(p, c, st), drop = st.changed && p.change?.drop?.[c.id], added = st.changed && (p.change?.add || []).some(a => a.id === c.id);
  const flag = drop ? '<span class="dk-flag no">Blocked</span>' : added ? '<span class="dk-flag new">New</span>' : '';
  const body = `<span class="dk-lab">${esc(c.label)}</span><span class="dk-days">${c.days}d</span>${flag}${needs.length ? `<span class="dk-needs">${needs.map(esc).join('<br>')}</span>` : ''}`;
  if (where === 'dock') return `<button class="dk-crate" data-load="${c.id}" aria-label="Load ${esc(c.label)}, ${c.days} days">${body}</button>`;
  const n = st.load.length;
  return `<div class="dk-slot${drop ? ' blocked' : ''}" style="--i:${k}"><span class="dk-num">${k + 1}</span>
      <button class="dk-crate in" data-unload="${c.id}" aria-label="Unload ${esc(c.label)} (number ${k + 1})">${body}</button>
      <span class="dk-mv"><button data-up="${c.id}" aria-label="Load ${esc(c.label)} earlier"${k === 0 ? ' disabled' : ''}>&#9650;</button><button data-down="${c.id}" aria-label="Load ${esc(c.label)} later"${k === n - 1 ? ' disabled' : ''}>&#9660;</button></span></div>`;
}
function loadHTML(st) {
  const p = puzzleById(st.pid);
  if (st.out) return resultHTML(st, p);
  const lv = LEVELS.find(l => l.n === p.level), hold = holdOf(p, st.changed), used = loadDays(p, st.load), over = used > hold;
  const dock = dockCrates(p, st.changed).filter(c => !st.load.includes(c.id));
  const pct = Math.min(100, Math.round(used / hold * 100));
  let ask = '';
  if (p.asks) ask = st.asked == null
    ? `<div class="dk-ask"><p class="sm" style="margin:0 0 4px"><b>Ask Marlo, the dock hand, one question</b> <span class="mute">(only one, so pick the one that could change the plan)</span></p><div class="dk-asks">${p.asks.map((a, k) => `<button class="btn ghost sm" data-ask="${k}">${esc(a.q)}</button>`).join('')}</div></div>`
    : `<div class="yd-quote dk-quote"><b>You:</b> ${esc(p.asks[st.asked].q)}<br><b>Marlo:</b> "${esc(p.asks[st.asked].says)}"</div>`;
  const change = st.changed ? `<div class="dk-change" role="status"><b>Change of plan.</b> ${esc(p.change.who.charAt(0).toUpperCase() + p.change.who.slice(1))}: "${esc(p.change.says)}" <b>The hold is now ${p.change.hold} days.</b></div>` : '';
  const sailNote = !st.load.length ? 'Load at least one crate.' : over ? `Over the hold by ${used - hold} day${used - hold === 1 ? '' : 's'}. Unload something.` : p.change && !st.changed ? 'Ready when you are. Plans can change at the gangway.' : 'Ready to sail.';
  return `<div class="cr-card dk-brief"><div class="cr-tag">Level ${p.level} · ${esc(lv.name)} · ${esc(p.company)}</div>
      <div class="dk-jobname"><b>${esc(p.job)}</b></div>
      <p class="sm" style="margin:4px 0 0">${esc(p.brief)}</p>${lv.needs ? '' : '<p class="mute sm" style="margin:4px 0 0">At this level the crates don\'t say what they need. Work it out.</p>'}</div>
    ${ask}${change}
    <div class="dk-ship${over ? ' over' : ''}">
      <div class="dk-gauge"><span class="sm"><b>The hold</b> · ${used} of ${hold} days</span><span class="dk-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${hold}" aria-valuenow="${used}" aria-label="Days loaded"><i style="width:${pct}%"></i></span></div>
      <div class="dk-hold" aria-label="Loaded crates, in loading order">${st.load.length ? st.load.map((id, k) => crateHTML(p, crateOf(p, id), st, 'hold', k)).join('') : '<p class="mute sm dk-empty">The hold is empty. Tap crates on the dock to load them, first one first.</p>'}</div>
      <div class="dk-hull" aria-hidden="true"><span>MV FIRST SLICE</span></div>
    </div>
    <div class="dk-docklab sm"><b>On the dock</b> <span class="mute">${dock.length} crate${dock.length === 1 ? '' : 's'} · tap to load</span></div>
    <div class="dk-dock">${dock.map(c => crateHTML(p, c, st, 'dock')).join('') || '<p class="mute sm">Everything is aboard.</p>'}</div>
    <div class="row dk-foot"><button class="btn" id="dkSail"${canSail(p, st.load, st.changed) ? '' : ' disabled'}>Sail</button><span class="mute sm" id="dkNote">${esc(sailNote)}</span></div>
    <div class="row" style="margin-top:6px">${st.load.length ? '<button class="btn ghost sm" data-clear>Unload everything</button>' : ''}<button class="btn ghost sm" data-back>Leave the job</button></div>`;
}
function bindLoad(C, pane) {
  const st = C.docks, p = puzzleById(st.pid);
  if (st.out) { bindResult(C, pane); return; }
  const load = (id) => { if (st.load.includes(id) || !dockCrates(p, st.changed).some(c => c.id === id)) return; st.load.push(id); sfx('stamp'); const left = dockCrates(p, st.changed).filter(c => !st.load.includes(c.id)); redraw(C, [left.length ? `[data-load="${left[0].id}"]` : '#dkSail:not([disabled])', '[data-unload]']); };
  const unload = (id) => { const i = st.load.indexOf(id); if (i < 0) return; st.load.splice(i, 1); sfx('click'); redraw(C, [`[data-load="${id}"]`, '.dk-dock .dk-crate']); };
  const move = (id, d) => { const i = st.load.indexOf(id), j = i + d; if (i < 0 || j < 0 || j >= st.load.length) return; [st.load[i], st.load[j]] = [st.load[j], st.load[i]]; sfx('click'); redraw(C, [`[data-${d < 0 ? 'up' : 'down'}="${id}"]:not([disabled])`, `[data-unload="${id}"]`]); };
  $$('[data-load]', pane).forEach(b => b.onclick = () => load(b.dataset.load));
  $$('[data-unload]', pane).forEach(b => b.onclick = () => unload(b.dataset.unload));
  $$('[data-up]', pane).forEach(b => b.onclick = () => move(b.dataset.up, -1));
  $$('[data-down]', pane).forEach(b => b.onclick = () => move(b.dataset.down, 1));
  $$('[data-ask]', pane).forEach(b => b.onclick = () => { if (st.asked != null) return; st.asked = +b.dataset.ask; sfx('paper'); redraw(C, '.dk-dock .dk-crate'); });
  const cl = $('[data-clear]', pane); if (cl) cl.onclick = () => { st.load = []; sfx('paper'); redraw(C, '.dk-dock .dk-crate'); };
  const bk = $('[data-back]', pane); if (bk) bk.onclick = () => { C.docks = { view: 'jobs' }; openDocks(C); };
  const sail = $('#dkSail', pane);
  if (sail) sail.onclick = () => {
    if (!canSail(p, st.load, st.changed) || st.out) return;
    // The first time you go to sail on a job with a change, the change lands instead.
    if (p.change && !st.changed) { st.changed = true; sfx('alert'); fx('shake'); redraw(C, '.dk-change'); return; }
    st.out = finishLoad(p.id, st.load, st.changed); st.secs = Math.round((Date.now() - st.t0) / 1000);
    syncSoon(); bus.emit('docks:progress', {}); bus.emit('docks:sail', {});
    sfx(st.out.cleared ? 'success' : 'fail'); if (st.out.stars === 3) setTimeout(() => fx('confetti'), 900);
    redraw(C, '[data-next], [data-again]');
  };
  // Keys: S sails, Backspace unloads the last crate.
  pane.onkeydown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if ((e.key === 's' || e.key === 'S') && sail && !sail.disabled) { e.preventDefault(); sail.click(); }
    else if (e.key === 'Backspace' && st.load.length) { e.preventDefault(); unload(st.load[st.load.length - 1]); }
  };
  const dc = $('.dk-change', pane); if (dc) dc.tabIndex = -1;
}
function mistakeHTML(m) {
  const head = m.kind === 'decoy' ? `${esc(m.label)} <span class="dk-tag">${esc(m.tagName)}</span>`
    : m.kind === 'order' ? `${esc(m.label)} went in before ${esc(m.onLabel)}${m.hidden ? ' <span class="dk-tag">Marlo knew</span>' : ''}`
      : esc(m.label);
  return `<div class="dk-miss ${m.kind}"><div class="q2"><span class="dk-kind">${TAG_LABEL[m.kind]}</span> ${head}</div><p class="sm">${esc(m.why)}</p></div>`;
}
function resultHTML(st, p) {
  const o = st.out, ref = refOrder(p, st.changed), nx = nextPuzzle(p.id);
  const verdict = o.stars === 3 ? 'A clean load' : o.stars === 2 ? 'She sails, with one thing to fix' : 'She sails, but it\'s a rough crossing';
  return `<div class="dk-sea${SET.reducedMotion ? ' dk-calm' : ''}" aria-hidden="true"><div class="dk-boat"><span class="dk-boxes">${o.load.slice(0, 8).map(() => '<i></i>').join('')}</span><span class="dk-boathull"></span></div><div class="dk-waves"></div></div>
    <div class="cr-card yd-res ${o.cleared ? 'ok' : ''}"><div class="cr-title">${verdict}</div>
      <div class="yd-sum">${starRow(o.stars)}<span class="sm">${o.stars} of 3 stars${o.best ? ' · <b>new best</b>' : ''} · ${o.days} of ${o.hold} days loaded</span></div>
      <div class="mute sm">${o.mistakes.length ? `${o.mistakes.length} thing${o.mistakes.length === 1 ? '' : 's'} to fix. No mistakes is three stars, one is two.` : 'Every crate v1 needs, nothing it doesn\'t, in an order that works.'}${o.opened && o.opened.length ? ` <b>Level ${o.opened[0]} is open.</b>` : ''}</div></div>
    ${o.mistakes.map(mistakeHTML).join('')}
    <details class="dk-ref"${o.stars < 3 ? ' open' : ''}><summary class="sm">A three-star loading order${st.changed ? ' after the change' : ''}</summary><ol class="sm">${ref.map(id => `<li>${esc(crateOf(p, id).label)} <span class="mute">${crateOf(p, id).days}d</span></li>`).join('')}</ol>
      ${p.change?.cut ? `<p class="sm"><b>Cut when the plan changed:</b> ${p.change.cut.map(id => `${esc(crateOf(p, id).label)} (${esc(crateOf(p, id).cutWhy)})`).join(' ')}</p>` : ''}
      ${p.hidden ? `<p class="sm"><b>What Marlo knew:</b> ${esc(p.hidden.why)}</p>` : ''}</details>
    <div class="row" style="margin-top:10px">${nx ? `<button class="btn" data-next="${nx.id}">Next job: ${esc(nx.company)}</button>` : ''}<button class="btn${nx ? ' ghost sm' : ''}" data-again>Load it again</button><button class="btn ghost sm" data-back>Back to the jobs</button></div>`;
}
function bindResult(C, pane) {
  const st = C.docks;
  const nx = $('[data-next]', pane); if (nx) nx.onclick = () => { sfx('paper'); C.docks = newLoad(nx.dataset.next); redraw(C, '.dk-dock .dk-crate'); };
  const ag = $('[data-again]', pane); if (ag) ag.onclick = () => { sfx('paper'); C.docks = newLoad(st.pid); redraw(C, '.dk-dock .dk-crate'); };
  const bk = $('[data-back]', pane); if (bk) bk.onclick = () => { C.docks = { view: 'jobs' }; openDocks(C); };
}

/* ---------- First Crate ---------- */
const newDrill = () => ({ view: 'drill', seed: newSeed(), i: 0, picks: [], shown: false, t0: Date.now(), out: null });
function drillHTML(st) {
  const qs = drillSet(st.seed);
  if (st.out) {
    const o = st.out, miss = o.res.filter(r => !r.ok);
    return `<div class="cr-card yd-res ${o.right >= 6 ? 'ok' : ''}"><div class="cr-title">${o.right} of ${o.total} first crates right</div>
      <div class="mute sm">${o.best ? '<b>New best.</b> ' : ''}${o.fast ? 'Quick, too. ' : ''}Best so far: ${DOCKS.drill.best} of ${DRILL_N}.</div></div>
      ${miss.map(r => `<div class="note2"><div class="q2">${esc(r.company)}: ${esc(r.firstLabel)} goes before ${esc(r.thenLabel)}</div><span class="sm">${esc(r.why)}</span></div>`).join('')}
      <div class="row" style="margin-top:10px"><button class="btn" data-again>Eight more</button><button class="btn ghost sm" data-back>Back to the docks</button></div>`;
  }
  const q = qs[st.i], pick = st.picks[st.i], done = pick != null;
  const opts = q.options.map((o, k) => {
    let cls = ''; if (done) cls = k === q.answer ? 'right' : k === pick ? 'wrong' : 'dim';
    return `<button class="dk-crate dk-pick ${cls}" data-pick="${k}"${done ? ' disabled' : ''} aria-label="${esc(o)}"><span class="yd-key">${k + 1}</span><span class="dk-lab">${esc(o)}</span></button>`;
  }).join('<span class="dk-or" aria-hidden="true">or</span>');
  return `<div class="cr-prog">${qs.map((_, k) => `<i class="${k < st.i ? (st.picks[k] === qs[k].answer ? 'ok' : 'no') : k === st.i ? 'now' : ''}"></i>`).join('')}</div>
    <div class="cr-card"><div class="cr-tag">First Crate ${st.i + 1} of ${qs.length} · ${esc(q.company)}</div>
      <p class="sm" style="margin:4px 0"><b>Job:</b> ${esc(q.job)}</p>
      <p class="sm" style="margin:8px 0 6px"><b>Which crate loads first?</b></p>
      <div class="dk-pair">${opts}</div>
      ${done ? `<div class="reveal cr-rev ${pick === q.answer ? 'ok' : 'no'}"><b>${pick === q.answer ? 'Right.' : 'Not this one.'}</b> <span class="sm">${esc(q.firstLabel)} goes first. ${esc(q.why)}</span></div>` : ''}</div>
    <div class="row" style="margin-top:10px">${done ? `<button class="btn" id="dkNext">${st.i + 1 < qs.length ? 'Next' : 'See how you did'}</button>` : ''}<button class="btn ghost sm" data-back>Leave</button></div>`;
}
function bindDrill(C, pane) {
  const st = C.docks, qs = drillSet(st.seed);
  const ag = $('[data-again]', pane); if (ag) ag.onclick = () => { sfx('paper'); C.docks = newDrill(); redraw(C, '[data-pick="0"]'); };
  const bk = $('[data-back]', pane); if (bk) bk.onclick = () => { C.docks = { view: 'menu' }; openDocks(C); };
  if (st.out) return;
  const pick = (k) => { if (st.picks[st.i] != null || !(k === 0 || k === 1)) return; st.picks[st.i] = k; sfx(k === qs[st.i].answer ? 'success' : 'fail'); redraw(C, '#dkNext'); };
  const next = () => {
    if (st.picks[st.i] == null) return;
    sfx('paper');
    if (st.i + 1 < qs.length) { st.i++; redraw(C, '[data-pick="0"]'); return; }
    st.out = finishDrill(st.seed, st.picks, Math.round((Date.now() - st.t0) / 1000)); syncSoon(); bus.emit('docks:progress', {});
    if (st.out.right === qs.length) fx('confetti');
    redraw(C, '[data-again]');
  };
  $$('[data-pick]', pane).forEach(b => b.onclick = () => pick(+b.dataset.pick));
  const nx = $('#dkNext', pane); if (nx) nx.onclick = next;
  // Keys: 1 or left arrow, 2 or right arrow, Enter for the next one.
  pane.onkeydown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '1' || e.key === 'ArrowLeft') { e.preventDefault(); pick(0); }
    else if (e.key === '2' || e.key === 'ArrowRight') { e.preventDefault(); pick(1); }
    else if (e.key === 'Enter' && st.picks[st.i] != null && document.activeElement?.id !== 'dkNext') { e.preventDefault(); next(); }
  };
}

