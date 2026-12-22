// The Integration Yard's sheet (opened inside the Switch House, bus 'hud:yard'): pick a game, play Wire It Up or
// Log Detective, see the result. Also the service log, shown in Career > Systems and the notebook's Systems tab.
// Logic lives in core/yard.js.
import './career.css';
import './tower.css';
import './yard.css';
import { yardLab, bindReplay } from './side-learning.js';
import { bus } from '../bus.js';
import { esc } from '../core/text.js';
import { syncSoon } from '../core/team.js';
import { YARD, SYSTEMS, LEVEL_NAMES, WIRE_N, WIRE_CLEAR, WIRE_ASKS, LOG_N, LOG_CLEAR, loadYard, serviceLog, metCount, yardLine,
  wireBoard, finishWire, logCase, judgeLog, finishLogs, logStars, newSeed, RANKS, rankOf, MAX_POINTS, recallCard, levelOf } from '../core/yard.js';
import { $, $$, sfx, fx } from './dom.js';
import { SET } from '../core/settings.js';

const TITLE = 'Integration Yard';
// Test hook: the page tests read the current log's answer from here (the answers are in the page code anyway).
if (typeof window !== 'undefined') window.__yard = { logCase, wireBoard };

export function openYard(C, p = {}) {
  loadYard();
  if (p && p.recall) { openRecall(C, p.recall); return; }
  // inside the Switch House the patch panel and the printer start their game (unless one is already under way)
  if (p && (p.game === 'wire' || p.game === 'logs') && !(C.yard && C.yard.game === p.game && !C.yard.out)) C.yard = p.game === 'wire' ? newWire() : newLogs();
  const st = C.yard;
  // The Yard's games use a wider sheet so log lines and plans read without wrapping.
  const wide = bind => pane => { pane.classList.add('yd-pane'); bind(pane); };
  if (st && st.game === 'wire') { C.openSheet('yard', TITLE, wireHTML(st), wide(pane => bindWire(C, pane))); return; }
  if (st && st.game === 'logs') { C.openSheet('yard', TITLE, logsHTML(st), wide(pane => bindLogs(C, pane))); return; }
  C.openSheet('yard', TITLE, menuHTML(), wide(pane => bindMenu(C, pane)));
}
// The rank badge: one chevron per rank above Yard hand, gold at Yard master.
const badge = (i) => `<span class="yd-badge r${i}" aria-hidden="true">${'<i></i>'.repeat(Math.max(1, i))}</span>`;
function rankHTML() {
  const r = rankOf();
  const steps = RANKS.map((x, k) => `<span class="${k <= r.i ? 'on' : ''}${k === r.i ? ' now' : ''}" title="${esc(x.name)}: ${x.at} points"></span>`).join('');
  return `<div class="cr-card yd-rank">${badge(r.i)}<div class="yd-rk">
      <div class="yd-rkt"><span class="cr-tag">Yard rank</span><b>${esc(r.name)}</b><span class="mute sm">${r.points} of ${MAX_POINTS} points</span></div>
      <div class="yd-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(r.pct * 100)}" aria-label="Progress to the next rank"><i style="width:${Math.round(r.pct * 100)}%"></i></div>
      <div class="yd-rks" aria-hidden="true">${steps}</div>
      <div class="sm">${esc(r.says)} ${r.next ? `<span class="mute">${r.need} more point${r.need === 1 ? '' : 's'} to ${esc(r.next)}.</span>` : ''}</div>
      <div class="mute sm">Each system adds points as you learn it: 1 seen, 2 used, 3 known, 4 expert.</div></div></div>`;
}
// Under a result: points gained, and a promotion if there was one.
function rankResult(o) {
  if (o.promoted) return `<div class="yd-promo">${badge(o.rank.i)}<div><b>Promoted to ${esc(o.promoted)}</b><div class="sm">${esc(o.rank.says)}</div></div></div>`;
  return `<div class="mute sm yd-gain">${o.gained > 0 ? `+${o.gained} yard point${o.gained === 1 ? '' : 's'}. ` : ''}${esc(o.rank.name)}${o.rank.next ? `, ${o.rank.need} more to ${esc(o.rank.next)}` : ''}.</div>`;
}
const starRow = (n, max = 3) => `<span class="yd-stars" aria-label="${n} of ${max} stars">${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(Math.max(0, max - n))}</span>`;

function menuHTML() {
  const w = YARD.wire, l = YARD.logs;
  const stat = (g, n) => g.tries ? `Best ${g.best} of ${n}${g.clears ? ` · cleared ${g.clears} time${g.clears === 1 ? '' : 's'}` : ''}` : 'Not tried yet';
  return `${rankHTML()}<p class="sm">Every customer runs on systems you didn't build. Each one here is fictional, and each has a quirk that bites when you connect it the obvious way. ${esc(yardLine())}</p>
    ${yardLab}<div class="yd-games">
      <div class="cr-card"><div class="cr-tag">Wire It Up · about 4 min</div><p class="sm" style="margin:4px 0">Four systems, four jobs. You have time to ask the customer about ${WIRE_ASKS} of them. Pick how to connect each one, then run it and see which lines hold. ${WIRE_CLEAR} of ${WIRE_N} right clears the board.</p>
        <div class="row"><button class="btn sm" data-game="wire">Start</button><span class="mute sm">${esc(stat(w, WIRE_N))}</span>${w.tries ? `<span class="mute sm">Best ${starRow(w.stars, WIRE_N)}</span>` : ''}</div></div>
      <div class="cr-card"><div class="cr-tag">Log Detective · about 3 min</div><p class="sm" style="margin:4px 0">Three run logs from jobs that went wrong, drawn from eighteen. Find the line where it first broke, not the loudest error, then pick the fix. You can change either until you check. ${LOG_CLEAR} of ${LOG_N} clears it, and each log earns up to three stars.</p>
        <div class="row"><button class="btn sm" data-game="logs">Start</button><span class="mute sm">${esc(stat(l, LOG_N))}</span>${l.tries ? `<span class="mute sm">Best ${starRow(l.stars, LOG_N * 3)}</span>` : ''}</div></div>
    </div>
    <div class="row" style="margin-top:10px"><button class="btn ghost sm" data-log>Open your service log</button><span class="mute sm">${metCount()} of ${SYSTEMS.length} systems met</span></div>
    <p class="mute sm">Both games count toward "Integrating with customer systems" on your skill map.</p>`;
}
function bindMenu(C, pane) {
  bindReplay(pane);
  $$('[data-game]', pane).forEach(b => b.onclick = () => {
    const g = b.dataset.game; sfx('door');
    C.yard = g === 'wire' ? newWire() : newLogs();
    openYard(C);
  });
  const lg = $('[data-log]', pane); if (lg) lg.onclick = () => { sfx('paper'); C.career('systems'); };
}

/* ---------- Wire It Up ---------- */
// One system at a time: read the job, maybe ask the customer (two questions a board), pick a plan. Then run the board.
const newLogs = () => ({ game: 'logs', seed: newSeed(), i: 0, answers: [], t0: Date.now(), out: null });
const newWire = () => ({ game: 'wire', seed: newSeed(), picks: Array(WIRE_N).fill(null), i: 0, asked: [], out: null });
function wireHTML(st) {
  const board = wireBoard(st.seed), out = st.out;
  if (out) {
    const rows = out.res.map((r, i) => `<div class="yd-run${r.ok ? ' ok' : ' no'}" style="--d:${i * 0.45}s">
        <div class="yd-runl"><span class="yd-node">Agent</span><span class="yd-cable" aria-hidden="true"><i></i></span><span class="yd-node sys">${esc(r.name)}</span><span class="yd-stamp">${r.ok ? 'Holds' : 'Breaks'}</span></div>
        <details class="yd-why"${r.ok ? '' : ' open'}><summary class="sm">${r.ok ? 'Why it holds' : 'What bit you'}</summary>
          ${r.ok ? '' : `<p class="sm"><b>You wired:</b> ${esc(r.pickedText)}</p>`}
          <p class="sm"><b>${r.ok ? 'You wired' : 'It needed'}:</b> ${esc(r.answerText)}</p>
          <p class="sm"><b>The quirk:</b> ${esc(r.quirk)} ${esc(r.why)}</p>
          <p class="sm yd-card"><b>Pattern:</b> ${esc(r.card)}</p>${st.asked.includes(i) ? '<p class="mute sm">You asked the customer about this one.</p>' : ''}</details></div>`).join('');
    return `<div class="cr-card yd-res ${out.cleared ? 'ok' : ''}"><div class="cr-title">${out.cleared ? 'Board cleared' : 'Not yet'}: ${out.right} of ${out.total} lines hold</div>
      <div class="yd-sum">${starRow(out.stars, out.maxStars)}<span class="sm">${out.stars} of ${out.maxStars} stars${out.best ? ' · <b>new best</b>' : ''}</span></div>
      <div class="mute sm">${out.cleared ? 'The systems you wired right go in your service log as used.' : `${WIRE_CLEAR} of ${WIRE_N} clears it. Each red line says what bit you.`}</div>${rankResult(out)}</div>
      <div class="yd-runs${SET.reducedMotion ? ' yd-calm' : ''}">${rows}</div>
      <div class="row" style="margin-top:10px"><button class="btn" data-again>New board</button><button class="btn ghost sm" data-back>Back to the yard</button></div>`;
  }
  const i = st.i, b = board[i], left = WIRE_ASKS - st.asked.length, asked = st.asked.includes(i);
  const steps = board.map((x, k) => `<button class="yd-step${k === i ? ' now' : ''}${st.picks[k] != null ? ' set' : ''}" data-go="${k}" aria-current="${k === i}"><span class="yd-plug" aria-hidden="true"></span>${esc(x.name)}</button>`).join('');
  const opts = b.plans.map((p, k) => `<button data-s="${i}" data-p="${k}" class="${st.picks[i] === k ? 'sel' : ''}" aria-pressed="${st.picks[i] === k}"><span class="yd-key">${k + 1}</span>${esc(p)}</button>`).join('');
  const ask = asked ? `<div class="yd-quote"><b>${esc(b.ask.who)}:</b> "${esc(b.ask.says)}"</div>`
    : `<div class="row yd-ask"><button class="btn ghost sm" data-ask${left ? '' : ' disabled'}>Ask the customer first</button><span class="mute sm">${left ? `${left} of ${WIRE_ASKS} questions left this board` : 'No questions left this board'}</span></div>`;
  const ready = st.picks.every(p => p != null), last = i === board.length - 1;
  const next = !last ? `<button class="btn${st.picks[i] != null && !ready ? '' : ' ghost sm'}" data-next>Next system</button>` : '';
  return `<div class="yd-steps">${steps}</div>
    <div class="cr-card yd-sock"><div class="yd-body">
      <div class="cr-tag">System ${i + 1} of ${board.length}</div>
      <div class="yd-sys"><b>${esc(b.name)}</b><span class="mute sm">${esc(b.kind)}</span></div>
      <p class="sm yd-job"><b>Job:</b> ${esc(b.job)}</p>${ask}
      <p class="sm" style="margin:8px 0 4px"><b>How do you connect it?</b></p>
      <div class="opts2 cr-opts">${opts}</div></div></div>
    <div class="row" style="margin-top:10px">${next}<button class="btn${ready ? '' : ' ghost sm'}" id="ydRun"${ready ? '' : ' disabled'}>Run it</button><button class="btn ghost sm" data-back>Leave the board</button></div>`;
}
function bindWire(C, pane) {
  const st = C.yard;
  if (st.out) { bindFoot(C, pane, 'wire'); return; }
  const board = wireBoard(st.seed);
  const redraw = (sel) => { openYard(C); const p = $('#round .rd-sheet .pane'); const el = p && sel ? $(sel, p) : null; if (el) try { el.focus({ preventScroll: true }); } catch (e) { /* ignore */ } };
  const go = (k) => { if (k < 0 || k >= board.length) return; st.i = k; sfx('click'); redraw(`[data-go="${k}"]`); };
  // Picking a plan moves you on to the next system that still needs one.
  const pick = (k) => {
    if (!(k >= 0 && k < 3)) return;
    st.picks[st.i] = k; sfx('click');
    const nxt = st.picks.findIndex((p, j) => p == null && j > st.i);
    if (nxt >= 0) { st.i = nxt; redraw(`[data-go="${nxt}"]`); } else redraw(st.picks.every(p => p != null) ? '#ydRun' : `[data-p="${k}"]`);
  };
  $$('[data-p]', pane).forEach(b => b.onclick = () => pick(+b.dataset.p));
  $$('[data-go]', pane).forEach(b => b.onclick = () => go(+b.dataset.go));
  const nx = $('[data-next]', pane); if (nx) nx.onclick = () => go(st.i + 1);
  const ak = $('[data-ask]', pane);
  if (ak) ak.onclick = () => { if (st.asked.length >= WIRE_ASKS || st.asked.includes(st.i)) return; st.asked.push(st.i); sfx('paper'); redraw('[data-p="0"]'); };
  pane.onkeydown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[1-3]$/.test(e.key)) { e.preventDefault(); pick(+e.key - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(st.i + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(st.i - 1); }
  };
  const run = $('#ydRun', pane);
  if (run) run.onclick = () => {
    if (!st.picks.every(p => p != null) || st.out) return;
    st.out = finishWire(st.seed, st.picks); syncSoon(); bus.emit('yard:progress', {});
    sfx(st.out.cleared ? 'success' : 'fail'); if (st.out.cleared || st.out.promoted) setTimeout(() => fx('confetti'), 450 * WIRE_N);
    openYard(C);
  };
  bindFoot(C, pane, 'wire');
}
function bindFoot(C, pane, game) {
  const ag = $('[data-again]', pane); if (ag) ag.onclick = () => { sfx('paper'); C.yard = game === 'wire' ? newWire() : { game, seed: newSeed(), i: 0, answers: [], t0: Date.now(), out: null }; openYard(C); };
  const bk = $('[data-back]', pane); if (bk) bk.onclick = () => { C.yard = null; openYard(C); };
}

/* ---------- Log Detective ---------- */
// A log line as the terminal shows it: a dim timestamp, then the text.
function lineText(l) {
  const m = /^(\d\d:\d\d(?::\d\d)?)\s+(.*)$/.exec(l);
  return m ? `<span class="yd-ts">${esc(m[1])}</span> ${esc(m[2])}` : esc(l);
}
function logVerdict(j, a) {
  if (j.ok) return 'Solved.';
  if (j.lineOk) return 'Right line, wrong fix.';
  if (j.fixOk) return `Right fix, but it broke on line ${j.culprit + 1}, not line ${a.line + 1}.`;
  return `Not this time. It broke on line ${j.culprit + 1}.`;
}
function logsHTML(st) {
  const items = logCase(st.seed);
  if (st.out) {
    const o = st.out;
    return `<div class="cr-card yd-res ${o.cleared ? 'ok' : ''}"><div class="cr-title">${o.cleared ? 'Case closed' : 'Not yet'}: ${o.right} of ${o.total} logs solved</div>
      <div class="yd-sum">${starRow(o.stars, o.maxStars)}<span class="sm">${o.stars} of ${o.maxStars} stars${o.best ? ' · <b>new best</b>' : ''}</span></div>
      <div class="mute sm">${o.fast ? 'Quick work, too. ' : ''}${o.cleared ? 'The systems you solved go in your service log.' : `${LOG_CLEAR} of ${LOG_N} clears it.`} Stars: the right line, the right fix, and no hint.</div>${rankResult(o)}</div>
      ${o.res.map(r => `<div class="note2"><div class="q2">${esc(r.name)} · ${r.ok ? 'solved' : r.lineOk ? 'right line, wrong fix' : r.fixOk ? 'right fix, wrong line' : 'missed'} ${starRow(r.stars)}</div><span class="yd-card">${esc(r.card)}</span></div>`).join('')}
      <div class="row" style="margin-top:10px"><button class="btn" data-again>New logs</button><button class="btn ghost sm" data-back>Back to the yard</button></div>`;
  }
  // Until you press Check, the line and the fix are both yours to change: tap another line or another fix.
  const i = st.i, it = items[i], a = st.answers[i] || {}, done = !!a.done;
  const j = done ? judgeLog(it, a.line, a.fix) : null;
  const lines = it.lines.map((l, k) => {
    const out = a.hint && !it.shortlist.includes(k);
    let cls = a.line === k ? 'sel' : out ? 'out' : '';
    if (j) cls = k === j.culprit ? 'right' : k === a.line ? 'pick wrong' : k === j.trap ? 'trap' : out ? 'out' : '';
    const tag = !j ? (a.line === k ? '<span class="yd-mark">your pick</span>' : '')
      : k === j.culprit ? '<span class="yd-mark">broke here</span>' : k === a.line ? '<span class="yd-mark">your pick</span>' : k === j.trap ? '<span class="yd-mark">symptom</span>' : '';
    return `<button class="yd-line ${cls}" data-line="${k}" aria-pressed="${a.line === k}"${done || out ? ' disabled' : ''}><span class="yd-ln">${k + 1}</span><span class="yd-lt">${lineText(l)}</span>${tag}</button>`;
  }).join('');
  const hint = done ? '' : a.hint ? '<p class="sm yd-dex"><b>Dex:</b> "I crossed out the lines that are fine. It broke on one of the three still lit."</p>'
    : '<div class="row yd-ask"><button class="btn ghost sm" data-hint>Ask Dex for a hint</button><span class="mute sm">costs one star</span></div>';
  const fixes = a.line != null ? `<p class="sm" style="margin:8px 0 4px"><b>What fixes it?</b>${done ? '' : ` <span class="mute">You picked line ${a.line + 1}. Tap another line to change it.</span>`}</p><div class="opts2 cr-opts">${it.fixes.map((f, k) => {
    let cls = a.fix === k ? 'sel' : ''; if (j) cls = k === j.fix ? 'right' : k === a.fix ? 'pick wrong' : '';
    return `<button data-fix="${k}" class="${cls}" aria-pressed="${a.fix === k}"${done ? ' disabled' : ''}><span class="yd-key">${k + 1}</span>${esc(f)}</button>`; }).join('')}</div>`
    : '<p class="mute sm" style="margin-top:6px">Read from the top and tap the first line where something is already wrong. Later lines only carry the mistake forward.</p>';
  const ready = a.line != null && a.fix != null;
  const reveal = j ? `<div class="reveal cr-rev ${j.ok ? 'ok' : 'no'}"><div class="yd-vd"><b>${logVerdict(j, a)}</b>${starRow(logStars(j, a.hint))}</div>
      <p class="sm"><b>Line ${j.culprit + 1}, where it broke:</b> ${esc(j.why)}</p>
      ${j.trap !== j.culprit ? `<p class="sm"><b>Line ${j.trap + 1} is a symptom:</b> ${esc(j.trapWhy)}</p>` : ''}
      <p class="sm yd-card"><b>Pattern:</b> ${esc(j.card)}</p></div>` : '';
  const foot = done ? `<button class="btn" id="ydNext">${i + 1 < items.length ? 'Next log' : 'See how you did'}</button>`
    : `<button class="btn" id="ydCheck"${ready ? '' : ' disabled'}>Check</button>`;
  return `<div class="cr-prog">${items.map((_, k) => { const b = st.answers[k]; const ok = b && b.done && judgeLog(items[k], b.line, b.fix).ok; return `<i class="${k < i ? (ok ? 'ok' : 'no') : k === i ? 'now' : ''}"></i>`; }).join('')}</div>
    ${yardLab}<div class="cr-card"><div class="cr-tag">Log ${i + 1} of ${items.length} · ${esc(it.name)} <span class="yd-time" data-t0="${st.t0}"></span></div>
      <p class="sm" style="margin:4px 0"><b>Job:</b> ${esc(it.job)}</p>
      <div class="yd-term"><div class="yd-tbar" aria-hidden="true"><i></i><i></i><i></i><span>run.log · ${esc(it.name)}</span></div>
        <div class="yd-log" role="group" aria-label="Log lines">${lines}</div></div>${hint}${fixes}${reveal}</div>
    <div class="row" style="margin-top:10px">${foot}<button class="btn ghost sm" data-back>Leave the logs</button></div>`;
}
function bindLogs(C, pane) {
  bindReplay(pane);
  const st = C.yard;
  if (st.out) { bindFoot(C, pane, 'logs'); return; }
  const a = (st.answers[st.i] = st.answers[st.i] || { line: null, fix: null, done: false, hint: false });
  const it = logCase(st.seed)[st.i];
  // Every pick redraws the sheet, so put keyboard focus back on what was just picked.
  const redraw = (sel) => {
    openYard(C);
    const p = $('#round .rd-sheet .pane'); const el = p && sel ? $(sel, p) : null;
    if (el) try { el.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  };
  const pickLine = (k) => { if (a.done || !(k >= 0 && k < it.lines.length) || (a.hint && !it.shortlist.includes(k))) return; if (a.line !== k) { a.line = k; sfx('click'); } redraw(`[data-line="${k}"]`); };
  const pickFix = (k) => { if (a.done || a.line == null || !(k >= 0 && k < it.fixes.length)) return; a.fix = k; sfx('click'); redraw(`[data-fix="${k}"]`); };
  const check = () => {
    if (a.done || a.line == null || a.fix == null) return;
    a.done = true; sfx(judgeLog(it, a.line, a.fix).ok ? 'success' : 'fail'); redraw('#ydNext');
  };
  $$('[data-line]', pane).forEach(b => b.onclick = () => pickLine(+b.dataset.line));
  // Dex crosses out the lines that are fine; a pick on one of those is cleared.
  const hb = $('[data-hint]', pane);
  if (hb) hb.onclick = () => { if (a.done || a.hint) return; a.hint = true; if (a.line != null && !it.shortlist.includes(a.line)) { a.line = null; a.fix = null; } sfx('paper'); redraw(a.line != null ? `[data-line="${a.line}"]` : `[data-line="${it.shortlist[0]}"]`); };
  $$('[data-fix]', pane).forEach(b => b.onclick = () => pickFix(+b.dataset.fix));
  const ck = $('#ydCheck', pane); if (ck) ck.onclick = check;
  // Keys: up and down move your line, 1 to 3 pick a fix, Enter checks.
  pane.onkeydown = (e) => {
    if (a.done || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const d = e.key === 'ArrowDown' ? 1 : -1, open = it.lines.map((_, k) => k).filter(k => !a.hint || it.shortlist.includes(k));
      const at = open.indexOf(a.line);
      pickLine(at < 0 ? open[0] : open[Math.max(0, Math.min(open.length - 1, at + d))]);
    } else if (/^[1-9]$/.test(e.key) && a.line != null) { e.preventDefault(); pickFix(+e.key - 1); }
    else if (e.key === 'Enter' && a.line != null && a.fix != null) { e.preventDefault(); check(); }
  };
  const nx = $('#ydNext', pane);
  if (nx) nx.onclick = () => {
    sfx('paper');
    if (st.i + 1 < LOG_N) { st.i++; openYard(C); return; }
    st.out = finishLogs(st.seed, st.answers, Math.round((Date.now() - st.t0) / 1000)); syncSoon(); bus.emit('yard:progress', {});
    if (st.out.cleared || st.out.promoted) fx('confetti');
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

/* ---------- wagon recall (practice only) ---------- */
// At a wagon whose system you've met: its job and three plans, pick the one that works. Shows why straight after.
// Nothing is saved and nothing is scored; another wagon you've met is one tap away.
function openRecall(C, id, seed = newSeed()) {
  const c = recallCard(id, seed); if (!c) return;
  C.recall = { id, seed, c, pick: null };
  C.openSheet('yard', 'Which plan works?', recallHTML(C.recall), pane => { pane.classList.add('yd-pane'); bindRecall(C, pane); });
}
function recallHTML(st) {
  const c = st.c, done = st.pick != null, right = done && st.pick === c.answer;
  const opts = c.plans.map((p, k) => {
    const cls = !done ? '' : k === c.answer ? ' ok' : k === st.pick ? ' no' : '';
    return `<button data-rp="${k}" class="yd-rplan${cls}"${done ? ' disabled' : ''} aria-pressed="${st.pick === k}"><span class="yd-key">${k + 1}</span>${esc(p)}</button>`;
  }).join('');
  const others = SYSTEMS.filter(s => s.id !== c.id && levelOf(s.id) > 0);
  return `<div class="cr-card yd-sock${done ? (right ? ' ok' : ' no') : ''}"><div class="yd-body">
      <div class="cr-tag">Practice · nothing is scored</div>
      <div class="yd-sys"><b>${esc(c.name)}</b><span class="mute sm">${esc(c.kind)}</span></div>
      <p class="sm yd-job"><b>Job:</b> ${esc(c.job)}</p>
      <p class="sm" style="margin:8px 0 4px"><b>Which plan works?</b></p>
      <div class="opts2 cr-opts">${opts}</div>
      ${done ? `<div class="yd-rwhy" role="status"><p class="sm"><b>${right ? 'That one works.' : 'Not that one.'}</b> ${esc(c.why)}</p>
        <p class="sm"><b>The quirk:</b> ${esc(c.quirk)}</p><p class="sm yd-card"><b>Pattern:</b> ${esc(c.card)}</p></div>` : ''}
    </div></div>
    <div class="row" style="margin-top:10px">${done && others.length ? '<button class="btn" data-rnext>Another wagon</button>' : ''}<button class="btn ghost sm" data-rclose>Back to the yard</button></div>`;
}
function bindRecall(C, pane) {
  const st = C.recall;
  const pick = (k) => {
    if (st.pick != null || !(k >= 0 && k < st.c.plans.length)) return;
    st.pick = k; sfx(k === st.c.answer ? 'success' : 'fail');
    C.openSheet('yard', 'Which plan works?', recallHTML(st), p => { p.classList.add('yd-pane'); bindRecall(C, p); });
    const nb = $('#round .rd-sheet .pane [data-rnext]') || $('#round .rd-sheet .pane [data-rclose]');
    if (nb) try { nb.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  };
  $$('[data-rp]', pane).forEach(b => b.onclick = () => pick(+b.dataset.rp));
  pane.onkeydown = (e) => { if (!(e.ctrlKey || e.metaKey || e.altKey) && /^[1-3]$/.test(e.key)) { e.preventDefault(); pick(+e.key - 1); } };
  const nx = $('[data-rnext]', pane);
  if (nx) nx.onclick = () => {
    const met = SYSTEMS.filter(s => s.id !== st.id && levelOf(s.id) > 0); if (!met.length) return;
    sfx('paper'); openRecall(C, met[Math.floor(Math.random() * met.length)].id);
  };
  const cl = $('[data-rclose]', pane); if (cl) cl.onclick = () => { C.recall = null; C.closeSheet(); };
}
