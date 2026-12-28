// The Spire's sheet: a floor master's questions, a landing's live case (tower-case.js), the result, the lift, and
// the plain floor list. Opened inside the tower (bus 'hud:tower' with { floor } from a master, { lift } from the lift)
// and with no arguments for the plain list. Logic lives in core/tower.js.
import './career.css';
import './tower.css';
import { towerLab, bindThreshold } from './side-learning.js';
import { bus } from '../bus.js';
import { esc } from '../core/text.js';
import { syncSoon } from '../core/team.js';
import { FLOORS, TOP, CLEAR_AT, TOWER, loadTower, canClimb, nextFloor, allClear, floorLabel, floorOf, masterOf, kindLabel, rulesOf, wingOf, startFloor, currentRun,
  answerRun, nextQuestion, finishRun, leaveRun, towerLine, lifeOf, notesFound, starsOf, totalStars, pieceOf, sortDeck, markSorted, jobResult } from '../core/tower.js';
import { $, $$, sfx, fx, icon, glyph } from './dom.js';
import './side.css';
import { refocus } from './side.js';
import { jobHTML, bindJob, jobRecap } from './tower-job.js';
import { caseHTML, bindCase, recapHTML, lampsHTML, sayHTML, sealFor, defending, dropWhy } from './tower-case.js';

const starIcons = n => [1, 2, 3].map(k => icon(k <= starsOf(n) ? 'star' : 'star_off')).join('');
const TITLE = 'The Spire';
// How the sheet was opened: { floor: n } by floor n's master, { lift: n } at the lift on floor n, {} for the list.
let mode = {};

export function openTower(C, p) {
  if (p !== undefined) mode = p && (p.floor || p.lift || p.sort) ? { ...p } : {};
  loadTower();
  if (mode.sort) { if (p !== undefined) startSort(mode.sort); openSort(C); return; }
  if (mode.lift) { C.openSheet('tower', 'Lift', liftHTML(mode.lift), pane => bindLift(C, pane)); return; }
  if (mode.floor) { openFloor(C, mode.floor); return; }
  const run = currentRun();
  if (run) { showRun(C, run, TITLE); return; }
  C.openSheet('tower', TITLE, listHTML(), pane => bindList(C, pane));
}
// The floor being played: a landing's case, a question, or the result.
function showRun(C, run, title) {
  if (run.cs && (!run.done || defending())) { C.openSheet('tower', title, caseHTML(run, notesHTML(run.n)), pane => bindCase(pane, currentRun(), () => openTower(C), r => { celebrate(C, r); openTower(C); }, () => leaveFloor(C, $('#twLeave', pane)))); return; }
  if (run.done) { C.openSheet('tower', title, resultHTML(finishRun(), run), pane => bindResult(C, pane)); return; }
  if (run.job && !run.job.seen) { C.openSheet('tower', title, jobHTML(run, notesHTML(run.n), jobResult()), pane => bindJob(pane, run, () => openTower(C), r => { celebrate(C, r); openTower(C); $('#round .rd-sheet .pane').scrollTop = 0; }, btn => leaveFloor(C, btn))); return; }
  C.openSheet('tower', title, runHTML(run), pane => bindRun(C, pane));
}

// A floor master's challenge: resume this floor's run, show its result, or start a fresh one.
function openFloor(C, n) {
  let run = currentRun();
  if (run && run.n !== n) { leaveRun(); dropWhy(); run = null; }
  if (!run) { if (!startFloor(n)) { C.closeSheet(); return; } run = currentRun(); }
  showRun(C, run, `Floor ${n} · ${floorOf(n).name}`);
}

function masterLine(run) {
  const m = masterOf(run.n); if (!m) return null;
  const i = run.i, done = run.res[i];
  if (!done) return run.job && i === 0 ? ['That was the job. Two questions, and we are done.', 'talk'] : i === 0 ? [m.intro, 'talk'] : [`Question ${i + 1} of ${run.questions.length}.`, 'neutral'];
  const list = done.ok ? m.right : m.wrong;
  return [list[(run.seed + i) % list.length], done.ok ? 'happy' : 'worried'];
}

// Notes the player has found on this floor, folded under the master.
function notesHTML(n) {
  const life = lifeOf(n); if (!life) return '';
  const got = notesFound(n);
  const body = got.length ? got.map(x => `<p class="sm"><b>${esc(x.thing)}:</b> ${esc(x.text)}</p>`).join('') : '';
  const left = life.notes.length - got.length;
  const more = left ? `<p class="mute sm">${left === 2 ? 'Two notes are' : 'One note is'} still somewhere on this floor.</p>` : '';
  return `<details class="tw-notes"${got.length ? ' open' : ''}><summary>Your notes (${got.length} of ${life.notes.length})</summary>${body}${more}</details>`;
}

function liftHTML(here) {
  const rows = [...FLOORS].reverse().map(f => {
    const open = canClimb(f.n), isHere = f.n === here, cleared = f.n <= TOWER.top;
    const btn = isHere ? '<span class="tw-st sm">You are here</span>' : open ? `<button class="btn sm${cleared ? ' ghost' : ''}" data-ride="${f.n}">Go</button>` : '<span class="tw-st sm">Not reached</span>';
    return `<div class="tw-floor${cleared ? ' done' : ''}${open && !cleared ? ' next' : ''}${f.boss ? ' boss' : ''}${isHere ? ' here' : ''}">
      <span class="tw-n">${f.n}</span><span class="tw-name"><b>${esc(f.name)} <span class="tw-stars" aria-label="${starsOf(f.n)} of 3 stars">${starIcons(f.n)}</span>${sealFor(f.n)}</b><span class="mute sm">${esc((masterOf(f.n) || {}).name || '')}, ${esc(floorLabel(f))}</span></span>${btn}</div>`;
  }).join('');
  return `<p class="sm">${esc(towerLine())} The lift stops at every floor you have reached. Stars: ${totalStars()} of ${FLOORS.length * 3}.</p>
    <p class="mute sm">A star each for clearing a floor, finding both of its notes, and getting everything right in one try. Landings also give a Defended seal, for saying why.</p>
    ${towerLab}<div class="tw-list">${rows}<div class="tw-floor"><span class="tw-n">G</span><span class="tw-name"><b>Ground</b><span class="mute sm">Out to the park</span></span><button class="btn sm ghost" data-ride="0">Go</button></div></div>`;
}
function bindLift(C, pane) {
  bindThreshold(pane);
  $$('[data-ride]', pane).forEach(b => b.onclick = () => {
    const n = +b.dataset.ride; sfx('door'); C.closeSheet();
    bus.emit('zone:goto', { id: 'spire', floor: n, from: n ? 'lift' : 'inside' });
  });
}

// The floor's own object: a quick sort of four cards into two piles. Practice only, no score kept beyond "sorted once".
let sort = null;
function startSort(n) {
  const deck = sortDeck(n, (Date.now() ^ (n * 2654435761)) >>> 0);
  sort = deck ? { n, ...deck, i: 0, picks: [] } : null;
}
function openSort(C) {
  if (!sort) { C.closeSheet(); return; }
  const pc = pieceOf(sort.n) || {};
  C.openSheet('tower', pc.thing || 'Sort', sortHTML(), pane => bindSort(C, pane));
}
function sortHTML() {
  const s = sort, done = s.picks.length >= s.cards.length, right = s.picks.filter(x => x.ok).length;
  const prog = `<div class="cr-prog">${s.cards.map((_, k) => `<i class="${k < s.picks.length ? (s.picks[k].ok ? 'ok' : 'no') : k === s.picks.length ? 'now' : ''}"></i>`).join('')}</div>`;
  if (done) {
    const line = right === s.cards.length ? 'All four in the right pile.' : right >= 3 ? 'Nearly all of them.' : 'Worth another go: the cards change each time.';
    return `${prog}<div class="cr-card tw-sort"><div class="cr-tag">Sorted</div><div class="cr-title">${right} of ${s.cards.length} in the right pile</div>
      <p class="mute sm">${line}</p></div>
      ${s.cards.map((c, k) => `<div class="note2"><div class="q2">${icon(s.picks[k].ok ? 'good' : 'bad', { label: s.picks[k].ok ? 'Right' : 'Wrong' })} ${esc(c.text)}</div><b>${esc(s.piles[c.pile])}.</b> ${esc(c.why)}</div>`).join('')}
      <div class="row" style="margin-top:10px"><button class="btn sm" id="tsBack">Back to the floor</button><button class="btn ghost sm" id="tsAgain">Sort again</button></div>`;
  }
  const i = s.picks.length, c = s.cards[i], last = s.picks[i - 1], lastCard = s.cards[i - 1];
  const was = last ? `<div class="reveal cr-rev ${last.ok ? 'ok' : 'no'}"><b>${last.ok ? 'Right.' : `That one goes in ${esc(s.piles[lastCard.pile].toLowerCase())}.`}</b> ${esc(lastCard.why)}</div>` : '';
  return `${prog}<p class="mute sm">Put each card in a pile. Four cards, practice only.</p>${was}
    <div class="cr-card tw-sort"><div class="cr-tag">Card ${i + 1} of ${s.cards.length}</div><p class="cr-q">${esc(c.text)}</p>
      <div class="tw-piles">${s.piles.map((pl, k) => `<button class="btn" data-pile="${k}">${esc(pl)}</button>`).join('')}</div></div>
    <div class="row" style="margin-top:10px"><button class="btn ghost sm" id="tsBack">Stop for now</button></div>`;
}
function bindSort(C, pane) {
  $$('[data-pile]', pane).forEach(b => b.onclick = () => {
    const s = sort; if (!s || s.picks.length >= s.cards.length) return;
    const c = s.cards[s.picks.length], ok = +b.dataset.pile === c.pile;
    s.picks.push({ ok }); sfx(ok ? 'success' : 'fail');
    if (s.picks.length >= s.cards.length && markSorted(s.n)) {
      syncSoon(); bus.emit('tower:progress', { sorted: s.n });
      C.toast?.(`${(pieceOf(s.n) || {}).thing || 'Object'} sorted. It glows now.`);
    }
    openSort(C);
  });
  const bk = $('#tsBack', pane); if (bk) bk.onclick = () => { sort = null; mode = {}; C.closeSheet(); };
  const ag = $('#tsAgain', pane); if (ag) ag.onclick = () => { startSort(sort.n); sfx('paper'); openSort(C); };
}

function bandOf(n) { const f = floorOf(n), w = wingOf(n); return `${n % 12 === 0 && w ? w.name + ': ' : ''}${(f && f.band) || ''}`; }

function listHTML() {
  const rows = [...FLOORS].reverse().map(f => {
    const cleared = f.n <= TOWER.top, open = canClimb(f.n), best = TOWER.best[f.n];
    const st = cleared ? `Cleared${best != null ? ` · best ${best} of ${rulesOf(f.n).count}` : ''}` : open ? 'Open' : 'Locked';
    const head = f.n % 4 === 0 ? `<div class="tw-band">${esc(bandOf(f.n))}</div>` : '';
    return `${head}<div class="tw-floor${cleared ? ' done' : ''}${open && !cleared ? ' next' : ''}${f.boss ? ' boss' : ''}">
      <span class="tw-n">${f.n}</span><span class="tw-name"><b>${esc(f.name)}</b><span class="mute sm">${esc(floorLabel(f))}</span></span>
      <span class="tw-st sm">${esc(st)}</span>${open ? `<button class="btn sm${cleared ? ' ghost' : ''}" data-floor="${f.n}">${cleared ? 'Again' : 'Climb'}</button>` : ''}</div>`;
  }).join('');
  return `<p class="sm">${esc(towerLine())} Floors 1 to 12: get ${CLEAR_AT} of 4 right. Floors 13 to 36: 4 of 5. Floors 37 and up: 5 of 6, and the summit asks 7 of 8. Some floors are hands-on: set something up, then watch it run. Every fourth floor is a landing: a live system that changes, with the same number of marks to win.</p>
    ${towerLab}${allClear() ? '<p class="tw-crown sm">You reached the top. Climb any floor again for practice: the questions change each time.</p>' : ''}
    <div class="tw-list">${rows}</div>`;
}
function bindList(C, pane) {
  bindThreshold(pane);
  const nx = $('.tw-floor.next', pane) || $('.tw-floor', pane); if (nx && pane.scrollTop < 1) pane.scrollTop = Math.max(0, nx.offsetTop - pane.clientHeight * 0.5); // floor 1 is at the foot of a long list
  $$('[data-floor]', pane).forEach(b => b.onclick = () => { const n = +b.dataset.floor; if (!startFloor(n)) return; sfx('door'); openTower(C); });
}

function tableHTML(q) {
  if (!q.table) return '';
  return `<table class="cr-tbl"><thead><tr><th></th>${q.table.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${q.table.rows.map(r => `<tr><th>${esc(r[0])}</th>${r.slice(1).map(v => `<td>${esc(String(v))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

function runHTML(run) {
  const i = run.i, q = run.questions[i], done = run.res[i], total = run.questions.length;
  let input;
  if (q.kind === 'mc') input = `<div class="sd-opts tw-opts">${q.options.map((o, k) => { const cls = done ? (k === q.answer ? 'right' : k === done.given ? 'wrong' : 'dim') : ''; return `<button data-opt="${k}" class="${cls}"${done ? ' disabled' : ''}><kbd>${cls === 'right' ? glyph('check') : cls === 'wrong' ? glyph('close') : k + 1}</kbd><span>${esc(o)}</span></button>`; }).join('')}</div>`;
  else input = `<div class="row cr-num"><label class="sr" for="crAns">Your answer</label><input id="crAns" inputmode="decimal" autocomplete="off" placeholder="Your answer${q.unit ? ' (' + esc(q.unit) + ')' : ''}" value="${esc(done ? (done.given ?? '') : '')}"${done ? ' disabled' : ''}>${q.unit ? `<span>${esc(q.unit)}</span>` : ''}${done ? '' : '<button class="btn sm" id="crCheck">Check</button>'}</div>`;
  const [line, mood] = masterLine(run) || ['', 'talk'];
  // The answer they gave is right in the other version of this question: say which case it belongs to.
  const elsewhere = done && !done.ok && q.twin && q.twin.option === done.given ? `<p class="tw-twin"><b>Your answer fits a different case.</b> ${esc(q.twin.prompt)}</p>` : '';
  return `<div class="tc-top">${sayHTML(run, line, mood)}${lampsHTML({ n: run.n, res: run.all || run.res, total: run.total || total }, 'right opens the stairs')}</div>${notesHTML(run.n)}
    <div class="tw-paper"><div class="tw-kicker"><span>Question ${i + 1} of ${total}</span><span>${esc(kindLabel(run.kinds[i]))}</span></div>
      ${run.back && run.back[i] && !done ? '<p class="tw-back">You missed one like this before. A fact in it has changed.</p>' : ''}
      <p class="cr-q">${esc(q.prompt)}</p>${tableHTML(q)}${input}
      ${done ? `<div class="cr-rev sd-because ${done.ok ? 'ok' : 'no'}" role="status"><b>${done.ok ? 'Right.' : `Not quite${q.kind === 'num' ? `: the answer is ${q.answer}${q.unit === '%' ? '%' : q.unit ? ' ' + esc(q.unit) : ''}` : ''}.`}</b> ${esc(q.explain)}${elsewhere}</div>` : ''}</div>
    <div class="row" style="margin-top:10px">${done ? `<button class="btn" id="crNext">${i + 1 < total ? 'Next question' : 'See how you did'}</button>` : ''}<button class="btn ghost sm" id="twLeave">${mode.floor ? 'Stop for now' : 'Leave this floor'}</button></div>`;
}
function bindRun(C, pane) {
  pane.classList.add('sd-pane', 'tw-pane');
  const submit = (raw) => { const g = answerRun(raw); if (!g) return; sfx(g.ok ? 'success' : 'fail'); openTower(C); refocus('#crNext'); };
  pane.onkeydown = e => { if (e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey || !/^[1-4]$/.test(e.key)) return; const b = $(`[data-opt="${+e.key - 1}"]`, pane); if (b && !b.disabled) { e.preventDefault(); b.click(); } };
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
    if (!r.more) celebrate(C, r);
    openTower(C); pane.scrollTop = 0; refocus(['[data-opt="0"]', '#crAns']);
  };
  const lv = $('#twLeave', pane); if (lv) lv.onclick = () => leaveFloor(C, lv);
}
// Leaving a floor with something answered loses the try, so it asks once.
function leaveFloor(C, btn) {
  const r = TOWER.run, begun = r && (r.res.length || (r.job && r.job.picks) || (r.steps || []).some(s => s && s.open.length));
  if (begun && btn && !btn.dataset.armed) { btn.dataset.armed = 1; btn.textContent = 'Click again: this try won\'t count'; return; }
  leaveRun(); dropWhy(); if (mode.floor) C.closeSheet(); else openTower(C);
}

function celebrate(C, r) {
  if (!r.cleared) return;
  syncSoon();
  if (r.firstClear) {
    fx('confetti'); sfx('levelup');
    bus.emit('tower:progress', { top: r.top });
    C.toast?.(r.top >= TOP ? 'You reached the top of the Spire.' : `Floor ${r.n} cleared. The stairs to floor ${r.n + 1} are open.`);
  }
}

function starHint(n) {
  const need = [];
  if (n > TOWER.top) need.push(`clear the floor`);
  if (notesFound(n).length < 2) need.push('find both notes on this floor');
  if ((TOWER.best[n] | 0) < rulesOf(n).count) need.push(floorOf(n).boss ? 'earn every mark in one try' : 'get every question right in one try');
  return need.length ? `For more stars: ${need.join(', ')}.` : 'All three stars on this floor.';
}

function resultHTML(r, run) {
  if (!r || !run) return listHTML();
  const boss = !!run.cs, m = masterOf(r.n), what = boss || run.job ? 'marks' : 'right';
  const head = r.cleared ? (r.firstClear ? `Floor ${r.n} cleared` : `Floor ${r.n} cleared again`) : `Floor ${r.n}: not this time`;
  const line = r.cleared
    ? (r.n >= TOP ? 'That was the top floor.' : r.firstClear ? `The stairs to floor ${r.n + 1} are open.` : 'Good practice. It changes each climb.')
    : boss || run.job ? `You need ${rulesOf(r.n).clear} of ${r.total}. Next time it is a ${boss ? 'new system with new trouble' : 'different customer or a different set'}.` : `You need ${rulesOf(r.n).clear} of ${r.total}. The ones you missed come back changed.`;
  const counts = boss ? 'A landing counts toward reading eval statistics on your skill map.' : run.drill || (run.job && r.n <= 12) ? `This counts toward ${esc(kindLabel(run.floor.kind))} on your skill map.` : 'Question floors above 12 are harder practice, so they don\'t move your skill map.';
  const buttons = mode.floor
    ? `${!r.cleared ? `<button class="btn sm" data-go="${r.n}">Try again</button>` : ''}<button class="btn sm${r.cleared ? '' : ' ghost'}" data-back="1">Back to the floor</button>${r.cleared ? `<button class="btn ghost sm" data-go="${r.n}">Practice again</button>` : ''}`
    : `${r.cleared && r.n < TOP && canClimb(r.n + 1) ? `<button class="btn sm" data-go="${r.n + 1}">Climb to floor ${r.n + 1}</button>` : ''}
      ${!r.cleared ? `<button class="btn sm" data-go="${r.n}">Try floor ${r.n} again</button>` : ''}<button class="btn ghost sm" data-list="1">All floors</button>`;
  return `<div class="tc-top">${sayHTML(run, r.cleared ? m.cleared : m.failed, r.cleared ? 'happy' : 'worried')}${lampsHTML({ ...run, res: run.all || run.res, total: r.total }, boss ? 'marks win the landing' : 'right opens the stairs')}</div>
    <div class="sd-score${r.cleared ? ' ok' : ''}"><div class="sd-sh"><b class="cr-title">${esc(head)}</b><span class="tw-stars" aria-label="${starsOf(r.n)} of 3 stars">${starIcons(r.n)}</span>${sealFor(r.n)}</div>
      <p class="sm">${r.ok} of ${r.total} ${what}. ${esc(line)} ${counts}</p><p class="mute sm">${starHint(r.n)}</p></div>
    ${boss ? recapHTML(run) : (run.job ? jobRecap(run) : '') + run.questions.map((q, k) => { const ok = run.res[k] && run.res[k].ok; return `<div class="tc-recap ${ok ? 'ok' : 'no'}"><b>${ok ? glyph('check') : glyph('close')} ${esc(q.kind === 'mc' ? q.options[q.answer] : `${q.answer}${q.unit === '%' ? '%' : q.unit ? ` ${q.unit}` : ''}`)}</b><p>${esc(q.explain)}</p></div>`; }).join('')}
    <div class="row" style="margin-top:12px">${buttons}</div>`;
}
function bindResult(C, pane) {
  pane.classList.add('sd-pane', 'tw-pane');
  $$('[data-go]', pane).forEach(b => b.onclick = () => { leaveRun(); dropWhy(); if (startFloor(+b.dataset.go)) { sfx('door'); openTower(C); } });
  const ls = $('[data-list]', pane); if (ls) ls.onclick = () => { leaveRun(); openTower(C); };
  const bk = $('[data-back]', pane); if (bk) bk.onclick = () => { leaveRun(); C.closeSheet(); };
}

export { nextFloor };
