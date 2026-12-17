// The Integration Yard's sheet (opened from the Switch House door, bus 'hud:yard'): pick a game, play Wire It Up or
// Log Detective, see the result. Also the service log, shown in Career > Systems and the notebook's Systems tab.
// Logic lives in core/yard.js.
import './career.css';
import './tower.css';
import './yard.css';
import { bus } from '../bus.js';
import { esc } from '../core/text.js';
import { syncSoon } from '../core/team.js';
import { YARD, SYSTEMS, LEVEL_NAMES, WIRE_N, WIRE_CLEAR, LOG_N, LOG_CLEAR, loadYard, serviceLog, metCount, yardLine,
  wireBoard, finishWire, logCase, judgeLog, finishLogs, newSeed } from '../core/yard.js';
import { $, $$, sfx, fx } from './dom.js';

const TITLE = 'Integration Yard';

export function openYard(C) {
  loadYard();
  const st = C.yard;
  if (st && st.game === 'wire') { C.openSheet('yard', TITLE, wireHTML(st), pane => bindWire(C, pane)); return; }
  if (st && st.game === 'logs') { C.openSheet('yard', TITLE, logsHTML(st), pane => bindLogs(C, pane)); return; }
  C.openSheet('yard', TITLE, menuHTML(), pane => bindMenu(C, pane));
}

function menuHTML() {
  const w = YARD.wire, l = YARD.logs;
  const stat = (g, n) => g.tries ? `Best ${g.best} of ${n}${g.clears ? ` · cleared ${g.clears} time${g.clears === 1 ? '' : 's'}` : ''}` : 'Not tried yet';
  return `<p class="sm">Every customer runs on systems you didn't build. Each one here is fictional, and each has a quirk that bites when you connect it the obvious way. ${esc(yardLine())}</p>
    <div class="yd-games">
      <div class="cr-card"><div class="cr-tag">Wire It Up · about 4 min</div><p class="sm" style="margin:4px 0">Four systems, four jobs. Pick how to connect each one, then run it and see which lines hold. ${WIRE_CLEAR} of ${WIRE_N} right clears the board.</p>
        <div class="row"><button class="btn sm" data-game="wire">Start</button><span class="mute sm">${esc(stat(w, WIRE_N))}</span></div></div>
      <div class="cr-card"><div class="cr-tag">Log Detective · about 3 min</div><p class="sm" style="margin:4px 0">Three run logs from jobs that went wrong. Tap the line where it broke, then pick the fix. A log counts only if both are right. ${LOG_CLEAR} of ${LOG_N} clears it.</p>
        <div class="row"><button class="btn sm" data-game="logs">Start</button><span class="mute sm">${esc(stat(l, LOG_N))}</span></div></div>
    </div>
    <div class="row" style="margin-top:10px"><button class="btn ghost sm" data-log>Open your service log</button><span class="mute sm">${metCount()} of ${SYSTEMS.length} systems met</span></div>
    <p class="mute sm">Both games count toward "Integrating with customer systems" on your skill map.</p>`;
}
function bindMenu(C, pane) {
  $$('[data-game]', pane).forEach(b => b.onclick = () => {
    const g = b.dataset.game; sfx('door');
    C.yard = g === 'wire' ? { game: 'wire', seed: newSeed(), picks: Array(WIRE_N).fill(null), out: null } : { game: 'logs', seed: newSeed(), i: 0, answers: [], t0: Date.now(), out: null };
    openYard(C);
  });
  const lg = $('[data-log]', pane); if (lg) lg.onclick = () => { sfx('paper'); C.career('systems'); };
}

/* ---------- Wire It Up ---------- */
function wireHTML(st) {
  const board = wireBoard(st.seed), out = st.out;
  const sockets = board.map((b, i) => {
    const r = out && out.res[i];
    const opts = b.plans.map((p, k) => {
      let cls = st.picks[i] === k ? 'sel' : '';
      if (r) cls = k === b.answer ? 'right' : k === st.picks[i] ? 'pick wrong' : '';
      return `<button data-s="${i}" data-p="${k}" class="${cls}"${r ? ' disabled' : ''} aria-pressed="${st.picks[i] === k}">${esc(p)}</button>`;
    }).join('');
    return `<div class="yd-sock${r ? (r.ok ? ' ok' : ' no') : ''}"><div class="yd-wire" aria-hidden="true"><i></i></div><div class="yd-body">
      <div class="yd-sys"><b>${esc(b.name)}</b><span class="mute sm">${esc(b.kind)}</span></div>
      <p class="sm yd-job"><b>Job:</b> ${esc(b.job)}</p>
      <div class="opts2 cr-opts">${opts}</div>
      ${r ? `<div class="reveal cr-rev ${r.ok ? 'ok' : 'no'}"><b>${r.ok ? 'Holds.' : 'Breaks.'}</b> The quirk: ${esc(r.quirk)} ${esc(r.why)}</div>` : ''}</div></div>`;
  }).join('');
  const ready = st.picks.every(p => p != null);
  const head = out ? `<div class="cr-card yd-res ${out.cleared ? 'ok' : ''}"><div class="cr-title">${out.cleared ? 'Board cleared' : 'Not yet'}: ${out.right} of ${out.total} lines hold</div>
      <div class="mute sm">${out.cleared ? 'The systems you wired right go in your service log as used.' : `${WIRE_CLEAR} of ${WIRE_N} clears it. Each red line says what bit you.`}</div></div>`
    : `<p class="sm">Pick one plan for each system, then run it. ${WIRE_CLEAR} of ${WIRE_N} right clears the board.</p>`;
  const foot = out ? '<button class="btn" data-again>New board</button><button class="btn ghost sm" data-back>Back to the yard</button>'
    : `<button class="btn" id="ydRun"${ready ? '' : ' disabled'}>Run it</button><button class="btn ghost sm" data-back>Leave the board</button>`;
  return `${head}<div class="yd-board">${sockets}</div><div class="row" style="margin-top:10px">${foot}</div>`;
}
function bindWire(C, pane) {
  const st = C.yard;
  $$('[data-p]', pane).forEach(b => b.onclick = () => { if (st.out) return; st.picks[+b.dataset.s] = +b.dataset.p; sfx('click'); openYard(C); });
  const run = $('#ydRun', pane);
  if (run) run.onclick = () => {
    if (!st.picks.every(p => p != null) || st.out) return;
    st.out = finishWire(st.seed, st.picks); syncSoon(); bus.emit('yard:progress', {});
    sfx(st.out.cleared ? 'success' : 'fail'); if (st.out.cleared) fx('confetti');
    openYard(C);
  };
  bindFoot(C, pane, 'wire');
}
function bindFoot(C, pane, game) {
  const ag = $('[data-again]', pane); if (ag) ag.onclick = () => { sfx('paper'); C.yard = game === 'wire' ? { game, seed: newSeed(), picks: Array(WIRE_N).fill(null), out: null } : { game, seed: newSeed(), i: 0, answers: [], t0: Date.now(), out: null }; openYard(C); };
  const bk = $('[data-back]', pane); if (bk) bk.onclick = () => { C.yard = null; openYard(C); };
}

/* ---------- Log Detective ---------- */
function logsHTML(st) {
  const items = logCase(st.seed);
  if (st.out) {
    const o = st.out;
    return `<div class="cr-card yd-res ${o.cleared ? 'ok' : ''}"><div class="cr-title">${o.cleared ? 'Case closed' : 'Not yet'}: ${o.right} of ${o.total} logs solved</div>
      <div class="mute sm">${o.fast ? 'Quick work, too. ' : ''}${o.cleared ? 'The systems you solved go in your service log.' : `${LOG_CLEAR} of ${LOG_N} clears it.`}</div></div>
      ${o.res.map(r => `<div class="note2"><div class="q2">${esc(r.name)} · ${r.ok ? 'solved' : r.lineOk ? 'right line, wrong fix' : r.fixOk ? 'right fix, wrong line' : 'missed'}</div>${esc(r.card)}</div>`).join('')}
      <div class="row" style="margin-top:10px"><button class="btn" data-again>New logs</button><button class="btn ghost sm" data-back>Back to the yard</button></div>`;
  }
  const i = st.i, it = items[i], a = st.answers[i] || {}, done = a.line != null && a.fix != null;
  const j = done ? judgeLog(it, a.line, a.fix) : null;
  const lines = it.lines.map((l, k) => {
    let cls = a.line === k ? 'sel' : '';
    if (j) cls = k === j.culprit ? 'right' : k === a.line ? 'pick wrong' : '';
    return `<button class="yd-line ${cls}" data-line="${k}"${a.line != null ? ' disabled' : ''}><span class="yd-ln">${k + 1}</span>${esc(l)}</button>`;
  }).join('');
  const fixes = a.line != null ? `<p class="sm" style="margin:8px 0 4px"><b>What fixes it?</b></p><div class="opts2 cr-opts">${it.fixes.map((f, k) => {
    let cls = a.fix === k ? 'sel' : ''; if (j) cls = k === j.fix ? 'right' : k === a.fix ? 'pick wrong' : '';
    return `<button data-fix="${k}" class="${cls}"${done ? ' disabled' : ''}>${esc(f)}</button>`; }).join('')}</div>` : '<p class="mute sm" style="margin-top:6px">Tap the line where it went wrong.</p>';
  return `<div class="cr-prog">${items.map((_, k) => { const b = st.answers[k]; const ok = b && b.line != null && b.fix != null && judgeLog(items[k], b.line, b.fix).ok; return `<i class="${k < i ? (ok ? 'ok' : 'no') : k === i ? 'now' : ''}"></i>`; }).join('')}</div>
    <div class="cr-card"><div class="cr-tag">Log ${i + 1} of ${items.length} · ${esc(it.name)} <span class="yd-time" data-t0="${st.t0}"></span></div>
      <p class="sm" style="margin:4px 0"><b>Job:</b> ${esc(it.job)}</p>
      <div class="yd-log" role="list">${lines}</div>${fixes}
      ${j ? `<div class="reveal cr-rev ${j.ok ? 'ok' : 'no'}"><b>${j.ok ? 'Solved.' : j.lineOk ? 'Right line, wrong fix.' : j.fixOk ? 'Right fix, but the break was on another line.' : 'Not this time.'}</b> ${esc(j.why)} ${esc(j.card)}</div>` : ''}</div>
    <div class="row" style="margin-top:10px">${done ? `<button class="btn" id="ydNext">${i + 1 < items.length ? 'Next log' : 'See how you did'}</button>` : ''}<button class="btn ghost sm" data-back>Leave the logs</button></div>`;
}
function bindLogs(C, pane) {
  const st = C.yard;
  if (st.out) { bindFoot(C, pane, 'logs'); return; }
  const a = (st.answers[st.i] = st.answers[st.i] || { line: null, fix: null });
  $$('[data-line]', pane).forEach(b => b.onclick = () => { if (a.line != null) return; a.line = +b.dataset.line; sfx('click'); openYard(C); });
  $$('[data-fix]', pane).forEach(b => b.onclick = () => {
    if (a.fix != null) return; a.fix = +b.dataset.fix;
    const it = logCase(st.seed)[st.i]; sfx(judgeLog(it, a.line, a.fix).ok ? 'success' : 'fail'); openYard(C);
  });
  const nx = $('#ydNext', pane);
  if (nx) nx.onclick = () => {
    sfx('paper');
    if (st.i + 1 < LOG_N) { st.i++; openYard(C); return; }
    st.out = finishLogs(st.seed, st.answers, Math.round((Date.now() - st.t0) / 1000)); syncSoon(); bus.emit('yard:progress', {});
    if (st.out.cleared) fx('confetti');
    openYard(C);
  };
  const t = $('.yd-time', pane);
  if (t) { const tick = () => { if (!t.isConnected) return; const s = Math.round((Date.now() - st.t0) / 1000); t.textContent = `· ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; setTimeout(tick, 1000); }; tick(); }
  bindFoot(C, pane, 'logs');
}

/* ---------- service log (Career > Systems, notebook > Systems) ---------- */
export function serviceLogHTML() {
  loadYard();
  const log = serviceLog(), met = log.filter(s => s.level);
  const rows = log.map(s => {
    const lv = s.level;
    return `<div class="yd-svc${lv ? '' : ' unmet'}"><div class="yd-svt"><b>${esc(s.name)}</b><span class="yd-lvl l${lv}">${esc(LEVEL_NAMES[lv])}</span></div>
      <div class="mute sm">${esc(s.kind)}</div>
      ${lv ? `<div class="sm"><b>Quirk:</b> ${esc(s.quirk)}</div><div class="sm yd-card"><b>Pattern:</b> ${esc(s.card)}</div><div class="mute sm">${s.right} right in ${s.seen} time${s.seen === 1 ? '' : 's'} met</div>` : '<div class="mute sm">Not met yet. Meet it in the Integration Yard, east of the city.</div>'}</div>`;
  }).join('');
  return `<p class="mute sm">Every system you work with goes here, with its quirk and the pattern it teaches. Levels: seen, used (1 right), known (3), expert (6). ${met.length} of ${log.length} met.</p>${rows}`;
}
