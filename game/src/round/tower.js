// The Spire's sheet: a floor master's questions (same look as a Career drill) and the result, the lift, and
// the plain floor list. Opened inside the tower (bus 'hud:tower' with { floor } from a master, { lift } from the lift)
// and with no arguments for the plain list. Logic lives in core/tower.js.
import './career.css';
import './tower.css';
import { towerLab, bindThreshold } from './side-learning.js';
import { bus } from '../bus.js';
import { esc } from '../core/text.js';
import { syncSoon } from '../core/team.js';
import { FLOORS, TOP, CLEAR_AT, TOWER, loadTower, canClimb, nextFloor, allClear, floorLabel, floorOf, masterOf, kindLabel, rulesOf, wingOf, startFloor, currentRun,
  answerRun, nextQuestion, finishRun, leaveRun, towerLine, lifeOf, notesFound, starText, starsOf, totalStars, pieceOf, sortDeck, markSorted } from '../core/tower.js';
import { $, $$, sfx, fx, icon, People, portraitURL } from './dom.js';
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
  if (run && run.done) { C.openSheet('tower', TITLE, resultHTML(finishRun(), run), pane => bindResult(C, pane)); return; }
  if (run) { C.openSheet('tower', TITLE, runHTML(run), pane => bindRun(C, pane)); return; }
  C.openSheet('tower', TITLE, listHTML(), pane => bindList(C, pane));
}

// A floor master's challenge: resume this floor's run, show its result, or start a fresh one.
function openFloor(C, n) {
  let run = currentRun();
  if (run && run.n !== n) { leaveRun(); run = null; }
  if (!run) { if (!startFloor(n)) { C.closeSheet(); return; } run = currentRun(); }
  const title = `Floor ${n} · ${floorOf(n).name}`;
  if (run.done) { C.openSheet('tower', title, resultHTML(finishRun(), run), pane => bindResult(C, pane)); return; }
  C.openSheet('tower', title, runHTML(run), pane => bindRun(C, pane));
}

// The master's face and a line: their intro, a reaction to the last answer, or their verdict.
function masterHTML(n, line, mood) {
  const m = masterOf(n); if (!m) return '';
  let spec = null; try { spec = People.mod ? People.mod.lookFor(m.id, m.title, { seed: m.seed }) : null; } catch (e) { spec = null; }
  return `<div class="tw-master"><img class="por" src="${portraitURL(spec, mood, m.name, m.id)}" alt="${esc(m.name)}">
    <div><div class="tw-mn">${esc(m.name)} <span class="mute sm">${esc(m.title)}</span></div><div class="tw-say">${esc(line)}</div></div></div>`;
}
function masterLine(run) {
  const m = masterOf(run.n); if (!m) return null;
  const i = run.i, done = run.res[i];
  if (!done) return i === 0 ? [m.intro, 'talk'] : [`Question ${i + 1} of ${run.questions.length}.`, 'neutral'];
  const list = done.ok ? m.right : m.wrong;
  return [list[(run.seed + i) % list.length], done.ok ? 'happy' : 'worried'];
}

// Notes the player has found on this floor, folded under the master; and on a landing, how far the boss's doubt has fallen.
function notesHTML(n) {
  const life = lifeOf(n); if (!life) return '';
  const got = notesFound(n);
  const body = got.length ? got.map(x => `<p class="sm"><b>${esc(x.thing)}:</b> ${esc(x.text)}</p>`).join('') : '';
  const left = life.notes.length - got.length;
  const more = left ? `<p class="mute sm">${left === 2 ? 'Two notes are' : 'One note is'} still somewhere on this floor.</p>` : '';
  return `<details class="tw-notes"${got.length ? ' open' : ''}><summary>Your notes (${got.length} of ${life.notes.length})</summary>${body}${more}</details>`;
}
function doubtHTML(run) {
  if (!run.floor.boss) return '';
  const m = masterOf(run.n); if (!m) return '';
  const right = run.res.filter(x => x && x.ok).length, left = Math.max(0, Math.round(100 * (1 - right / rulesOf(run.n).clear)));
  const word = left > 66 ? 'not convinced' : left > 33 ? 'wavering' : left > 0 ? 'nearly there' : 'convinced';
  return `<div class="tw-doubt"><span class="sm">${esc(m.name)}: ${word}</span><i><b style="width:${left}%"></b></i></div>`;
}

function liftHTML(here) {
  const rows = [...FLOORS].reverse().map(f => {
    const open = canClimb(f.n), isHere = f.n === here, cleared = f.n <= TOWER.top;
    const btn = isHere ? '<span class="tw-st sm">You are here</span>' : open ? `<button class="btn sm${cleared ? ' ghost' : ''}" data-ride="${f.n}">Go</button>` : '<span class="tw-st sm">Not reached</span>';
    return `<div class="tw-floor${cleared ? ' done' : ''}${open && !cleared ? ' next' : ''}${f.boss ? ' boss' : ''}${isHere ? ' here' : ''}">
      <span class="tw-n">${f.n}</span><span class="tw-name"><b>${esc(f.name)} <span class="tw-stars" aria-label="${starsOf(f.n)} of 3 stars">${starIcons(f.n)}</span></b><span class="mute sm">${esc((masterOf(f.n) || {}).name || '')}, ${esc(floorLabel(f))}</span></span>${btn}</div>`;
  }).join('');
  return `<p class="sm">${esc(towerLine())} The lift stops at every floor you have reached. Stars: ${totalStars()} of ${FLOORS.length * 3}.</p>
    <p class="mute sm">A star each for clearing a floor, finding both of its notes, and getting every question right in one try.</p>
    <div class="tw-list">${rows}<div class="tw-floor"><span class="tw-n">G</span><span class="tw-name"><b>Ground</b><span class="mute sm">Out to the park</span></span><button class="btn sm ghost" data-ride="0">Go</button></div></div>`;
}
function bindLift(C, pane) {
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
  return `<p class="sm">${esc(towerLine())} Floors 1 to 12: get ${CLEAR_AT} of 4 right. Floors 13 to 36: 4 of 5. Floors 37 and up: 5 of 6, and the summit asks 7 of 8. Every fourth floor is a landing with a mixed boss.</p>
    ${towerLab}${allClear() ? '<p class="tw-crown sm">You reached the top. Climb any floor again for practice: the questions change each time.</p>' : ''}
    <div class="tw-list">${rows}</div>`;
}
function bindList(C, pane) {
  bindThreshold(pane);
  $$('[data-floor]', pane).forEach(b => b.onclick = () => { const n = +b.dataset.floor; if (!startFloor(n)) return; sfx('door'); openTower(C); });
}

function tableHTML(q) {
  if (!q.table) return '';
  return `<table class="cr-tbl"><thead><tr><th></th>${q.table.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${q.table.rows.map(r => `<tr><th>${esc(r[0])}</th>${r.slice(1).map(v => `<td>${esc(String(v))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

function runHTML(run) {
  const i = run.i, q = run.questions[i], done = run.res[i];
  const kind = kindLabel(run.kinds[i]);
  let input;
  if (q.kind === 'mc') input = `<div class="opts2 cr-opts">${q.options.map((o, k) => `<button data-opt="${k}" class="${done ? (k === q.answer ? 'right' : k === done.given ? 'pick' : '') : ''}"${done ? ' disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
  else input = `<div class="row cr-num"><label class="sr" for="crAns">Your answer</label><input id="crAns" inputmode="decimal" autocomplete="off" placeholder="Your answer${q.unit ? ' (' + esc(q.unit) + ')' : ''}" value="${esc(done ? (done.given ?? '') : '')}"${done ? ' disabled' : ''}>${q.unit ? `<span class="mute">${esc(q.unit)}</span>` : ''}${done ? '' : '<button class="btn sm" id="crCheck">Check</button>'}</div>`;
  const ml = mode.floor ? masterLine(run) : null;
  return `${ml ? masterHTML(run.n, ml[0], ml[1]) + doubtHTML(run) + notesHTML(run.n) : ''}<div class="cr-prog">${run.questions.map((_, k) => `<i class="${k < i ? (run.res[k] && run.res[k].ok ? 'ok' : 'no') : k === i ? 'now' : ''}"></i>`).join('')}</div>
    ${towerLab}<div class="cr-card"><div class="cr-tag">${esc(run.title)} · question ${i + 1} of ${run.questions.length}${run.floor.boss || run.floor.mix ? ` · ${esc(kind)}` : ''}</div>
      ${i === 0 && !done && !ml ? `<p class="mute sm" style="margin:4px 0">${esc(run.intro)}</p>` : ''}
      <p class="cr-q">${esc(q.prompt)}</p>${tableHTML(q)}${input}
      ${done ? `<div class="reveal cr-rev ${done.ok ? 'ok' : 'no'}"><b>${done.ok ? 'Right.' : `Not quite${q.kind === 'num' ? `: the answer is ${q.answer}${q.unit === '%' ? '%' : q.unit ? ' ' + esc(q.unit) : ''}` : ''}.`}</b> ${esc(q.explain)}</div>` : ''}</div>
    <div class="row" style="margin-top:10px">${done ? `<button class="btn" id="crNext">${i + 1 < run.questions.length ? 'Next question' : 'See how you did'}</button>` : ''}<button class="btn ghost sm" id="twLeave">${mode.floor ? 'Stop for now' : 'Leave this floor'}</button></div>`;
}
function bindRun(C, pane) {
  bindThreshold(pane);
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
    if (mode.floor) { openTower(C); return; }
    C.openSheet('tower', TITLE, resultHTML(r, currentRun()), p => bindResult(C, p));
  };
  const lv = $('#twLeave', pane);
  if (lv) { let armed = false; lv.onclick = () => { const r = TOWER.run; if (!armed && r && r.res.length) { armed = true; lv.textContent = 'Tap again: this try won\'t count'; return; } leaveRun(); if (mode.floor) C.closeSheet(); else openTower(C); }; }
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
  if ((TOWER.best[n] | 0) < rulesOf(n).count) need.push('get every question right in one try');
  return need.length ? `For more stars: ${need.join(', ')}.` : 'All three stars on this floor.';
}

function resultHTML(r, run) {
  if (!r || !run) return listHTML();
  const head = r.cleared ? (r.firstClear ? `Floor ${r.n} cleared` : `Floor ${r.n} cleared again`) : `Floor ${r.n}: not this time`;
  const line = r.cleared
    ? (r.n >= TOP ? 'That was the top floor.' : r.firstClear ? `The stairs to floor ${r.n + 1} are open.` : 'Good practice. The questions change each climb.')
    : `You need ${rulesOf(r.n).clear} of ${rulesOf(r.n).count}. Read the explanations, then try again: the questions change.`;
  const counts = run.floor.boss ? 'Boss floors mix skills, so they don\'t move your skill map.' : run.drill ? `This counts toward ${esc(kindLabel(run.floor.kind))} on your skill map.` : 'Floors above 12 are harder practice, so they don\'t move your skill map.';
  const m = mode.floor ? masterOf(r.n) : null;
  const say = m ? masterHTML(r.n, r.cleared ? m.cleared : m.failed, r.cleared ? 'happy' : 'worried') : '';
  const buttons = m
    ? `${!r.cleared ? `<button class="btn sm" data-go="${r.n}">Try again</button>` : ''}<button class="btn sm${r.cleared ? '' : ' ghost'}" data-back="1">Back to the floor</button>${r.cleared ? `<button class="btn ghost sm" data-go="${r.n}">Practice again</button>` : ''}`
    : `${r.cleared && r.n < TOP && canClimb(r.n + 1) ? `<button class="btn sm" data-go="${r.n + 1}">Climb to floor ${r.n + 1}</button>` : ''}
      ${!r.cleared ? `<button class="btn sm" data-go="${r.n}">Try floor ${r.n} again</button>` : ''}<button class="btn ghost sm" data-list="1">All floors</button>`;
  const stars = m ? `<div class="tw-starline"><span class="tw-stars">${starIcons(r.n)}</span> <span class="mute sm">${starHint(r.n)}</span></div>` : '';
  return `${say}${m ? doubtHTML(run) : ''}<div class="cr-card"><div class="cr-tag">${esc(run.title)}</div><div class="cr-title">${esc(head)}</div>${stars}
      <div class="mute sm">${r.ok} of ${r.total} right. ${esc(line)} ${counts}</div></div>
    ${run.questions.map((q, k) => `<div class="note2"><div class="q2">${run.res[k] && run.res[k].ok ? icon('good', { label: 'Right' }) : icon('bad', { label: 'Wrong' })} Question ${k + 1}</div>${esc(q.explain)}</div>`).join('')}
    <div class="row" style="margin-top:10px">${buttons}</div>`;
}
function bindResult(C, pane) {
  $$('[data-go]', pane).forEach(b => b.onclick = () => { leaveRun(); if (startFloor(+b.dataset.go)) { sfx('door'); openTower(C); } });
  const ls = $('[data-list]', pane); if (ls) ls.onclick = () => { leaveRun(); openTower(C); };
  const bk = $('[data-back]', pane); if (bk) bk.onclick = () => { leaveRun(); C.closeSheet(); };
}

export { nextFloor };
