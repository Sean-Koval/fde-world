// The Spire's sheet: the floor list, a floor's four questions (same look as a Career drill), and the result.
// Opened from the tower door in the Spire zone (bus 'hud:tower'). Logic lives in core/tower.js.
import './career.css';
import './tower.css';
import { bus } from '../bus.js';
import { esc } from '../core/text.js';
import { kindOf } from '../core/drills.js';
import { syncSoon } from '../core/team.js';
import { FLOORS, TOP, CLEAR_AT, TOWER, loadTower, canClimb, nextFloor, allClear, floorLabel, startFloor, currentRun,
  answerRun, nextQuestion, finishRun, leaveRun, towerLine } from '../core/tower.js';
import { $, $$, sfx, fx } from './dom.js';

const TITLE = 'The Spire';

export function openTower(C) {
  loadTower();
  const run = currentRun();
  if (run && run.done) { C.openSheet('tower', TITLE, resultHTML(finishRun(), run), pane => bindResult(C, pane)); return; }
  if (run) { C.openSheet('tower', TITLE, runHTML(run), pane => bindRun(C, pane)); return; }
  C.openSheet('tower', TITLE, listHTML(), pane => bindList(C, pane));
}

function bandOf(n) { return n <= 4 ? 'Basics' : n <= 8 ? 'Evals and stats' : 'Safety and judgment'; }

function listHTML() {
  const rows = [...FLOORS].reverse().map(f => {
    const cleared = f.n <= TOWER.top, open = canClimb(f.n), best = TOWER.best[f.n];
    const st = cleared ? `Cleared${best != null ? ` · best ${best} of 4` : ''}` : open ? 'Open' : 'Locked';
    const head = f.n % 4 === 0 ? `<div class="tw-band">${esc(bandOf(f.n))}</div>` : '';
    return `${head}<div class="tw-floor${cleared ? ' done' : ''}${open && !cleared ? ' next' : ''}${f.boss ? ' boss' : ''}">
      <span class="tw-n">${f.n}</span><span class="tw-name"><b>${esc(f.name)}</b><span class="mute sm">${esc(floorLabel(f))}</span></span>
      <span class="tw-st sm">${esc(st)}</span>${open ? `<button class="btn sm${cleared ? ' ghost' : ''}" data-floor="${f.n}">${cleared ? 'Again' : 'Climb'}</button>` : ''}</div>`;
  }).join('');
  return `<p class="sm">${esc(towerLine())} Get ${CLEAR_AT} of 4 right to clear a floor. Every fourth floor is a mixed boss with one question from each kind of drill.</p>
    ${allClear() ? '<p class="tw-crown sm">You reached the top. Climb any floor again for practice: the questions change each time.</p>' : ''}
    <div class="tw-list">${rows}</div>`;
}
function bindList(C, pane) {
  $$('[data-floor]', pane).forEach(b => b.onclick = () => { const n = +b.dataset.floor; if (!startFloor(n)) return; sfx('door'); openTower(C); });
}

function tableHTML(q) {
  if (!q.table) return '';
  return `<table class="cr-tbl"><thead><tr><th></th>${q.table.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${q.table.rows.map(r => `<tr><th>${esc(r[0])}</th>${r.slice(1).map(v => `<td>${esc(String(v))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

function runHTML(run) {
  const i = run.i, q = run.questions[i], done = run.res[i];
  const kind = (kindOf(run.kinds[i]) || {}).label || '';
  let input;
  if (q.kind === 'mc') input = `<div class="opts2 cr-opts">${q.options.map((o, k) => `<button data-opt="${k}" class="${done ? (k === q.answer ? 'right' : k === done.given ? 'pick' : '') : ''}"${done ? ' disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
  else input = `<div class="row cr-num"><label class="sr" for="crAns">Your answer</label><input id="crAns" inputmode="decimal" autocomplete="off" placeholder="Your answer${q.unit ? ' (' + esc(q.unit) + ')' : ''}" value="${esc(done ? (done.given ?? '') : '')}"${done ? ' disabled' : ''}>${q.unit ? `<span class="mute">${esc(q.unit)}</span>` : ''}${done ? '' : '<button class="btn sm" id="crCheck">Check</button>'}</div>`;
  return `<div class="cr-prog">${run.questions.map((_, k) => `<i class="${k < i ? (run.res[k] && run.res[k].ok ? 'ok' : 'no') : k === i ? 'now' : ''}"></i>`).join('')}</div>
    <div class="cr-card"><div class="cr-tag">${esc(run.title)} · question ${i + 1} of ${run.questions.length}${run.floor.boss ? ` · ${esc(kind)}` : ''}</div>
      ${i === 0 && !done ? `<p class="mute sm" style="margin:4px 0">${esc(run.intro)}</p>` : ''}
      <p class="cr-q">${esc(q.prompt)}</p>${tableHTML(q)}${input}
      ${done ? `<div class="reveal cr-rev ${done.ok ? 'ok' : 'no'}"><b>${done.ok ? 'Right.' : `Not quite${q.kind === 'num' ? `: the answer is ${q.answer}${q.unit === '%' ? '%' : q.unit ? ' ' + esc(q.unit) : ''}` : ''}.`}</b> ${esc(q.explain)}</div>` : ''}</div>
    <div class="row" style="margin-top:10px">${done ? `<button class="btn" id="crNext">${i + 1 < run.questions.length ? 'Next question' : 'See how you did'}</button>` : ''}<button class="btn ghost sm" id="twLeave">Leave this floor</button></div>`;
}
function bindRun(C, pane) {
  const submit = (raw) => { const g = answerRun(raw); if (!g) return; sfx(g.ok ? 'success' : 'fail'); openTower(C); };
  $$('[data-opt]', pane).forEach(b => b.onclick = () => submit(+b.dataset.opt));
  const inp = $('#crAns', pane), chk = $('#crCheck', pane);
  if (inp && !inp.disabled) {
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); if (inp.value.trim()) submit(inp.value); } };
    try { inp.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  }
  if (chk) chk.onclick = () => { if (inp && inp.value.trim()) submit(inp.value); else if (inp) inp.focus(); };
  const nx = $('#crNext', pane);
  if (nx) nx.onclick = () => {
    const r = nextQuestion(); if (!r) return;
    sfx('paper');
    if (r.more) { openTower(C); return; }
    celebrate(C, r);
    C.openSheet('tower', TITLE, resultHTML(r, currentRun()), p => bindResult(C, p));
  };
  const lv = $('#twLeave', pane);
  if (lv) { let armed = false; lv.onclick = () => { const r = TOWER.run; if (!armed && r && r.res.length) { armed = true; lv.textContent = 'Tap again: this try won\'t count'; return; } leaveRun(); openTower(C); }; }
}

function celebrate(C, r) {
  if (!r.cleared) return;
  syncSoon();
  if (r.firstClear) {
    fx('confetti'); sfx('levelup');
    bus.emit('tower:progress', { top: r.top });
    C.toast?.(r.top >= TOP ? 'You reached the top of the Spire.' : `Floor ${r.n} cleared. Floor ${r.n + 1} is open.`);
  }
}

function resultHTML(r, run) {
  if (!r || !run) return listHTML();
  const head = r.cleared ? (r.firstClear ? `Floor ${r.n} cleared` : `Floor ${r.n} cleared again`) : `Floor ${r.n}: not this time`;
  const line = r.cleared
    ? (r.n >= TOP ? 'That was the top floor.' : r.firstClear ? `The stairs to floor ${r.n + 1} are open.` : 'Good practice. The questions change each climb.')
    : `You need ${CLEAR_AT} of 4. Read the explanations, then try again: the questions change.`;
  const counts = run.floor.boss ? 'Boss floors mix skills, so they don\'t move your skill map.' : `This counts toward ${esc((kindOf(run.floor.kind) || {}).label || '')} on your skill map.`;
  return `<div class="cr-card"><div class="cr-tag">${esc(run.title)}</div><div class="cr-title">${esc(head)}</div>
      <div class="mute sm">${r.ok} of ${r.total} right. ${esc(line)} ${counts}</div></div>
    ${run.questions.map((q, k) => `<div class="note2"><div class="q2">${run.res[k] && run.res[k].ok ? '✓' : '✗'} Question ${k + 1}</div>${esc(q.explain)}</div>`).join('')}
    <div class="row" style="margin-top:10px">${r.cleared && r.n < TOP && canClimb(r.n + 1) ? `<button class="btn sm" data-go="${r.n + 1}">Climb to floor ${r.n + 1}</button>` : ''}
      ${!r.cleared ? `<button class="btn sm" data-go="${r.n}">Try floor ${r.n} again</button>` : ''}<button class="btn ghost sm" data-list="1">All floors</button></div>`;
}
function bindResult(C, pane) {
  $$('[data-go]', pane).forEach(b => b.onclick = () => { leaveRun(); if (startFloor(+b.dataset.go)) { sfx('door'); openTower(C); } });
  const ls = $('[data-list]', pane); if (ls) ls.onclick = () => { leaveRun(); openTower(C); };
}

export { nextFloor };
