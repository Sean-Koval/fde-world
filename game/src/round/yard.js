// The Integration Yard's sheet (opened inside the Switch House, bus 'hud:yard'): pick a game, play Map the Fields,
// Night Run or Log Detective, see the result. Also the service log, shown in Career > Systems and the notebook's
// Systems tab. Logic lives in core/yard*.js; the first two games' screens are in yard-map.js and yard-night.js.
import { rectOf } from '../ui/scale.js';
import './career.css';
import './tower.css';
import './yard.css';
import { yardLab, bindReplay } from './side-learning.js';
import { bus } from '../bus.js';
import { esc } from '../core/text.js';
import { syncSoon } from '../core/team.js';
import { YARD, SYSTEMS, LEVEL_NAMES, ROUND_STARS, LOG_N, LOG_CLEAR, loadYard, serviceLog, metCount,
  logCase, judgeLog, finishLogs, logStars, setDefended, RANKS, rankOf, MAX_POINTS, recallCard, levelOf, redOf, reds } from '../core/yard.js';
import { rightWires } from '../core/yard-map.js';
import { logDefence } from '../core/yard-night.js';
import { spotOf } from '../core/yard-spot.js';
import { newSeed, defendSet, defended } from '../core/side.js';
import { $, $$, sfx, fx } from './dom.js';
import { starRow, seal, defendHTML, bindDefend, refocus } from './side.js';
import { earning, kitHTML } from './sidekit.js';
import { newMap, mapHTML, bindMap, boardOf } from './yard-map.js';
import { newNight, nightHTML, bindNight, jobOf } from './yard-night.js';

const TITLE = 'Integration Yard';
// Test hook: the page tests read the current round's answer from here (the answers are in the page code anyway).
if (typeof window !== 'undefined') window.__yard = { logCase, mapFor: st => ({ board: boardOf(st), wires: rightWires(boardOf(st)) }), nightFor: st => jobOf(st) };

const newLogs = () => ({ game: 'logs', seed: newSeed(), lv: rankOf().i, i: 0, answers: [], t0: Date.now(), out: null });
const GAMES = { map: { fresh: newMap, html: mapHTML, bind: bindMap }, night: { fresh: newNight, html: nightHTML, bind: bindNight }, logs: { fresh: newLogs, html: logsHTML, bind: bindLogs } };
export function openYard(C, p = {}) {
  loadYard();
  if (p && p.recall) { openRecall(C, p.recall); return; }
  // inside the Switch House the patch panel and the printer start their game (unless one is already under way).
  // The patch panel still calls its game 'wire'.
  const want = p && (p.game === 'wire' ? 'map' : p.game);
  const over = y => !y || (y.game === 'logs' ? y.out && (!y.def || y.said) : y.phase === 'done');
  if (GAMES[want] && (over(C.yard) || C.yard.game !== want)) C.yard = GAMES[want].fresh();
  const st = C.yard, G = st && GAMES[st.game];
  if (G) { C.openSheet('yard', TITLE, G.html(st), pane => { pane.classList.add('sd-pane', 'yd-pane'); G.bind(C, pane, KIT); }); return; }
  C.openSheet('yard', TITLE, menuHTML(), pane => { pane.classList.add('sd-pane', 'yd-pane'); bindMenu(C, pane); });
}
// What the games' screens need from the sheet.
const KIT = { open: C => openYard(C), foot: bindFoot, rankLine: o => { if (o.promoted) fx('confetti'); return rankResult(o); }, progress: () => { syncSoon(); bus.emit('yard:progress', {}); } };
// The rank badge: one chevron per rank above Yard hand, gold at Yard master.
const badge = (i) => `<span class="yd-badge r${i}" aria-hidden="true">${'<i></i>'.repeat(Math.max(1, i))}</span>`;
function rankHTML() {
  const r = rankOf();
  const steps = RANKS.map((x, k) => `<span class="${k <= r.i ? 'on' : ''}${k === r.i ? ' now' : ''}"${k === r.i ? ` style="--p:${Math.round(r.pct * 100)}%"` : ''} title="${esc(x.name)}: ${x.at} points"><em>${esc(x.name)}</em></span>`).join('');
  return `<div class="cr-card yd-rank">${badge(r.i)}<div class="yd-rk">
      <div class="yd-rkt"><span class="cr-tag">Yard rank</span><b>${esc(r.name)}</b><span class="mute sm">${r.points} of ${MAX_POINTS} points</span></div>
      <div class="yd-rks" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(r.pct * 100)}" aria-label="Progress to the next rank">${steps}</div>
      <div class="sm"><b>Your rounds now:</b> ${esc(r.work)}</div>
      ${r.next ? `<div class="mute sm"><b>In ${r.need} point${r.need === 1 ? '' : 's'}, ${esc(r.next)}:</b> ${esc(r.nextWork)}</div>` : ''}
      <div class="mute sm">A system gives 2 points once you've got one right, 3 for three and 4 for six. Meeting it gives none.</div></div></div>${redsHTML()}`;
}
// Systems you got wrong last time: each is one press away.
const redsHTML = () => { const R = reds(); return R.length ? `<div class="yd-reds"><i class="yd-redc" aria-hidden="true"></i><span><b>${R.length === 1 ? 'One wagon carries a red card' : `${R.length} wagons carry a red card`}.</b> Get the system right to take it off.</span>${R.map(s => `<button class="btn ghost sm" data-red="${s.id}">${esc(s.name)}</button>`).join('')}</div>` : ''; };
// Under a result: points gained, and a promotion if there was one.
function rankResult(o) {
  if (o.promoted) return `<div class="yd-promo">${badge(o.rank.i)}<div><b>Promoted to ${esc(o.promoted)}</b><div class="sm">${esc(o.rank.says)}</div></div></div>`;
  return `<div class="mute sm yd-gain">${o.gained > 0 ? `+${o.gained} yard point${o.gained === 1 ? '' : 's'}. ` : ''}${o.rank.next ? `You are a ${esc(o.rank.name)}, ${o.rank.need} more to ${esc(o.rank.next)}` : `You are a ${esc(o.rank.name)}, the top rank`}.</div>`;
}

function menuHTML() {
  const card = (g, name, mins, text, t, max) => `<button class="yd-game g-${g}" data-game="${g}"><span class="yd-pic" aria-hidden="true">${PICS[g]}</span><span class="yd-gt"><b>${name}</b><i>${mins} min</i></span><span class="yd-gp">${text}</span><span class="yd-gb">${t.tries ? `${max > 3 ? `<em>${t.stars} of ${max} stars</em>` : starRow(t.stars, max)}<i>${t.tries} ${t.tries === 1 ? 'round' : 'rounds'}</i>` : '<i>Not played yet</i>'}</span></button>`;
  const n = Object.keys(YARD.dv).length;
  return `${rankHTML()}
    <div class="yd-games">
      ${card('map', 'Map the Fields', 5, 'Two systems, the same records, and field names that mislead. Join the fields, then run the whole export through.', YARD.maps, ROUND_STARS)}
      ${card('night', 'Night Run', 4, 'Set how a job behaves when things go wrong. Then go home and see what the night does to it.', YARD.nights, ROUND_STARS)}
      ${card('logs', 'Log Detective', 4, `${LOG_N} jobs that went wrong. Find the line where each one first broke, not the loudest one.`, YARD.logs, LOG_N * 3)}
    </div>
    ${yardLab}
    <div class="row" style="margin-top:12px"><button class="btn ghost sm" data-log>Open your service log</button><span class="mute sm">${metCount()} of ${SYSTEMS.length} systems met${n ? `, ${n} defended` : ''}. It all counts toward "Integrating with customer systems" on your skill map.</span></div>`;
}
const PICS = {
  map: '<svg viewBox="0 0 96 48"><g class="bx"><rect x="6" y="6" width="22" height="8"/><rect x="6" y="20" width="22" height="8"/><rect x="6" y="34" width="22" height="8"/></g><g class="cr"><rect x="68" y="6" width="22" height="8"/><rect x="68" y="20" width="22" height="8"/><rect x="68" y="34" width="22" height="8"/></g><path d="M28 10C48 10 48 38 68 38" stroke="#f2c14e"/><path d="M28 24C48 24 48 10 68 10" stroke="#7fa8e8"/><path d="M28 38C48 38 48 24 68 24" stroke="#6cc48a"/></svg>',
  night: '<svg viewBox="0 0 96 48"><rect x="74" y="6" width="8" height="8" fill="#fdf0c4"/><rect x="78" y="4" width="8" height="8" fill="#1c1e30"/><path d="M4 42H92" stroke="#6b6f88"/><path d="M6 42L28 30H40L62 14" stroke="#7fa8e8"/><path d="M80 18V42" stroke="#f2c14e" stroke-dasharray="4 3"/><rect x="36" y="26" width="8" height="8" fill="#e06e5a"/></svg>',
  logs: '<svg viewBox="0 0 96 48"><g fill="#4a6b58"><rect x="8" y="8" width="60" height="4"/><rect x="8" y="16" width="44" height="4"/><rect x="8" y="32" width="70" height="4"/><rect x="8" y="40" width="36" height="4"/></g><rect x="4" y="22" width="78" height="8" fill="#f2c14e"/><rect x="8" y="24" width="50" height="4" fill="#1c1e30"/></svg>',
};
function bindMenu(C, pane) {
  bindReplay(pane);
  $$('[data-game]', pane).forEach(b => b.onclick = () => { sfx('door'); C.yard = GAMES[b.dataset.game].fresh(); openYard(C); pane.scrollTop = 0; });
  $$('[data-red]', pane).forEach(b => b.onclick = () => { sfx('paper'); openRecall(C, b.dataset.red); });
  const lg = $('[data-log]', pane); if (lg) lg.onclick = () => { sfx('paper'); C.career('systems'); };
}
function bindFoot(C, pane, fresh) {
  const ag = $('[data-again]', pane); if (ag) ag.onclick = () => { sfx('paper'); C.yard = fresh(); openYard(C); pane.scrollTop = 0; };
  const bk = $('[data-back]', pane); if (bk) bk.onclick = () => { C.yard = null; openYard(C); };
}

/* ---------- Log Detective ---------- */
// A log line as the terminal shows it: a dim timestamp, then the text.
// What a person said stands out from what the machine wrote.
const lineTime = l => /^(\d\d):(\d\d)(?::(\d\d))?\s+(.*)$/.exec(l);
const voice = t => esc(t).replace(/&quot;.*?&quot;/g, q => `<q>${q}</q>`);
function lineText(l) { const m = lineTime(l); return m ? `<span class="yd-ts">${esc(l.slice(0, l.length - m[4].length).trim())}</span><span>${voice(m[4])}</span>` : `<span>${voice(l)}</span>`; }
// Minutes from one line to another in the same log, over midnight if need be. null when the lines carry no clock.
export function minutesApart(a, b) { const x = lineTime(a), y = lineTime(b); if (!x || !y) return null; const m = q => +q[1] * 60 + +q[2] + (+q[3] || 0) / 60, d = m(y) - m(x); return d < 0 ? d + 1440 : d; }
export function spell(m) { const h = Math.floor(m / 60), n = Math.round(m % 60); return h ? `${h} h${n ? ` ${n} min` : ''}` : `${n} min`; }
const GAP = 45; // a longer silence than this is worth seeing
function logVerdict(j, a) {
  if (j.ok) return 'Solved.';
  if (j.lineOk) return 'Right line, wrong fix.';
  if (j.fixOk) return `Right fix, but it broke on line ${j.culprit + 1}, not line ${a.line + 1}.`;
  return `Not this time. It broke on line ${j.culprit + 1}.`;
}
// The empty half beside a log you haven't answered: how to read one. Shorter once you've got the hang of it.
function readHTML(lv) {
  if (lv > 1) return '<p class="mute sm yd-wait">Your three ways to fix it appear here once you have a line.</p>';
  const row = (c, b, t) => `<li class="${c}"><b>${b}</b><span>${t}</span></li>`;
  return `<div class="yd-read"><div class="cr-tag">Three kinds of line</div><ul>${row('met', 'What it met', 'A slow answer, an odd record, an expired login. Trouble comes to every job.')}${row('did', 'What the job did next', 'The first line where that was the wrong thing to do is yours.')}${row('saw', 'What people saw', 'Late, loud, and far away from where it began.')}</ul><p class="mute sm">Three ways to fix it appear here once you have a line.</p></div>`;
}
function logsHTML(st) {
  const items = logCase(st.seed, st.lv);
  if (st.def && !st.said) return defendHTML(st.def, 'Juno asks, before you go');
  if (st.out) {
    const o = st.out;
    return `<div class="cr-card yd-res ${o.cleared ? 'ok' : ''}"><div class="cr-title">${o.cleared ? 'Case closed' : 'Not yet'}: ${o.right} of ${o.total} logs solved</div>
      <div class="yd-sum">${starRow(o.stars, o.maxStars)}<span class="sm">${o.stars} of ${o.maxStars} stars${o.best ? ', <b>a new best</b>' : ''}</span>${seal(st.def && defended(st.def.qs, st.def.picks))}</div>
      <div class="mute sm">${o.fast ? 'Quick work, too. ' : ''}${o.cleared ? 'The systems you solved go in your service log.' : `${LOG_CLEAR} of ${LOG_N} clears it.`} Stars: the right line, the right fix, and no hint.</div>${rankResult(o)}</div>
      ${o.res.map(r => `<div class="note2"><div class="q2">${esc(r.name)}: ${r.ok ? 'solved' : r.lineOk ? 'right line, wrong fix' : r.fixOk ? 'right fix, wrong line' : 'missed'} ${starRow(r.stars)}</div><span class="yd-card">${esc(r.card)}</span>${r.ok ? '' : `<p class="sm" style="margin:4px 0 0"><b>At a customer:</b> ${esc(spotOf('log', items.find(x => x.id === r.id)?.made || r.id))}</p>`}</div>`).join('')}
      <div class="row yd-foot"><button class="btn" data-again>New logs</button><button class="btn ghost sm" data-back>Back to the yard</button></div>`;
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
    // once it's checked, a rail runs from where it broke to where somebody noticed
    const rail = j && k >= j.culprit && k <= j.trap ? ` rail${k === j.culprit ? ' from' : ''}${k === j.trap ? ' to' : ''}` : '', gap = k ? minutesApart(it.lines[k - 1], l) : null;
    return `${gap > GAP ? `<div class="yd-gap${j && k > j.culprit && k <= j.trap ? ' rail' : ''}" style="--n:${k}"><span>${spell(gap)} later</span></div>` : ''}<button class="yd-line ${cls}${rail}" style="--n:${k}" data-line="${k}" aria-pressed="${a.line === k}"${done || out ? ' disabled' : ''}><span class="yd-ln">${k + 1}</span><span class="yd-lt">${lineText(l)}</span>${tag}</button>`;
  }).join('');
  const hint = done ? '' : a.hint ? '<p class="sm yd-dex"><b>Dex:</b> "I crossed out the lines that are fine. It broke on one of the three still lit."</p>'
    : '<div class="row yd-ask"><button class="btn ghost sm" data-hint>Ask Dex for a hint</button><span class="mute sm">costs one star</span></div>';
  const fixes = a.line != null ? `<p class="sm" style="margin:8px 0 4px"><b>What fixes it?</b>${done ? '' : ` <span class="mute">You picked line ${a.line + 1}. Click another line to change it.</span>`}</p><div class="opts2 cr-opts">${it.fixes.map((f, k) => {
    if (j && k !== j.fix && k !== a.fix) return ''; // once it is checked, only yours and the right one
    let cls = a.fix === k ? 'sel' : ''; if (j) cls = k === j.fix ? 'right' : k === a.fix ? 'pick wrong' : '';
    return `<button data-fix="${k}" class="${cls}" aria-pressed="${a.fix === k}"${done ? ' disabled' : ''}><span class="yd-key">${k + 1}</span>${esc(f)}</button>`; }).join('')}</div>`
    : readHTML(st.lv);
  const ready = a.line != null && a.fix != null;
  const away = j && j.trap > j.culprit ? minutesApart(it.lines[j.culprit], it.lines[j.trap]) : null;
  const reveal = j ? `<div class="reveal cr-rev ${j.ok ? 'ok' : 'no'}"><div class="yd-vd"><b>${logVerdict(j, a)}</b>${starRow(logStars(j, a.hint))}</div>
      ${away >= 5 ? `<p class="yd-away"><b>${spell(away)}</b> went by before anyone could see it.</p>` : ''}
      <p class="sm"><b>Line ${j.culprit + 1}, where it broke:</b> ${esc(j.why)}</p>
      ${j.trap !== j.culprit ? `<p class="sm"><b>Line ${j.trap + 1} is a symptom:</b> ${esc(j.trapWhy)}</p>` : ''}
      ${j.fixOk ? '' : `<p class="sm"><b>Your fix:</b> try it out on line ${j.culprit + 1}. With it in place, the job could still do the same thing there.</p>`}
      <p class="sm yd-card"><b>Pattern:</b> ${esc(j.card)}</p>
      <p class="sm"><b>At a customer:</b> ${esc(spotOf('log', it.made || it.id))}</p></div>` : '';
  const foot = done ? `<button class="btn" id="ydNext">${i + 1 < items.length ? 'Next log' : 'See how you did'}</button>`
    : `<button class="btn" id="ydCheck"${ready ? '' : ' disabled'}>Check</button>`;
  const said = it.note ? `<p class="yd-said"><b>${esc(it.note.who)}:</b> "${esc(it.note.says)}"</p>` : '';
  return `<div class="cr-prog">${items.map((_, k) => { const b = st.answers[k]; const ok = b && b.done && judgeLog(items[k], b.line, b.fix).ok; return `<i class="${k < i ? (ok ? 'ok' : 'no') : k === i ? 'now' : ''}"></i>`; }).join('')}</div>
    <div class="cr-card"><div class="cr-tag">Log ${i + 1} of ${items.length}: ${esc(it.name)} <span class="yd-time" data-t0="${st.t0}"></span></div>
      <p class="sm" style="margin:4px 0"><b>Job:</b> ${esc(it.job)}${/[.?!]$/.test(it.job) ? '' : '.'}</p>${done ? '' : '<p class="yd-goal">Click the first line where something is already wrong, then pick what fixes it. Later lines only carry the mistake forward.</p>'}${said}
      <div class="yd-case"><div><div class="yd-term"><div class="yd-tbar" aria-hidden="true"><i></i><i></i><i></i><span>run.log, ${esc(it.name)}</span></div>
        <div class="yd-log" role="group" aria-label="Log lines">${lines}</div></div>${hint}</div><div class="yd-fixes">${fixes}${reveal}</div></div></div>
    <div class="row yd-foot">${foot}<button class="btn ghost sm" data-back>Leave the logs</button></div>`;
}
function bindLogs(C, pane) {
  const st = C.yard;
  pane.classList.toggle('yl-pane', !st.out && !st.def);
  if (st.def && !st.said) {
    const keys = bindDefend(pane, st.def, sel => { openYard(C); refocus(sel); }, () => { st.said = true; if (defended(st.def.qs, st.def.picks)) earning(() => st.made.forEach(setDefended)); KIT.progress(); openYard(C); pane.scrollTop = 0; refocus('[data-again]'); });
    pane.onkeydown = e => { keys(e); }; return;
  }
  if (st.out) { bindFoot(C, pane, newLogs); return; }
  const a = (st.answers[st.i] = st.answers[st.i] || { line: null, fix: null, done: false, hint: false });
  const it = logCase(st.seed, st.lv)[st.i];
  // Every pick redraws the sheet, so put keyboard focus back on what was just picked.
  const redraw = sel => { openYard(C); refocus(sel); if (sel === '#ydNext') { const rv = $('.yd-fixes', pane), q = rv && rectOf(rv), box = rectOf(pane); if (q && q.top > box.top + box.height * 0.4) pane.scrollTop += q.top - box.top - 60; } };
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
    if (st.i + 1 < LOG_N) { st.i++; openYard(C); pane.scrollTop = 0; refocus('[data-line="0"]'); return; }
    st.out = finishLogs(st.seed, st.answers, Math.round((Date.now() - st.t0) / 1000), st.lv); KIT.progress();
    // then: on what other job would the same thing have been right?
    const made = logCase(st.seed, st.lv).filter(x => x.made); st.made = made.map(x => x.id); if (made.length) st.def = { qs: defendSet(st.seed, made.map(x => logDefence(x.made))), picks: [], i: 0 };
    if (st.out.cleared || st.out.promoted) fx('confetti');
    openYard(C); pane.scrollTop = 0; refocus('[data-why="0"]');
  };
  const t = $('.yd-time', pane);
  if (t) { const tick = () => { if (!t.isConnected) return; const s = Math.round((Date.now() - st.t0) / 1000); t.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; setTimeout(tick, 1000); }; tick(); }
  bindFoot(C, pane, newLogs);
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
  return `<p class="mute sm">Every system you work with goes here, with its quirk and the pattern it teaches. Levels: seen, used (1 right), known (3), expert (6). ${met.length} of ${log.length} met.</p>${rows}${kitHTML()}`;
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
  const red = redOf(c.id), again = red && `<div class="yd-reds one"><i class="yd-redc" aria-hidden="true"></i><span><b>Red card.</b> The last round on this system went wrong. <b>How to spot it:</b> ${esc(spotOf(red.g, red.k))}</span><button class="btn" data-rretry>${red.g === 'night' ? 'Run another night on it' : 'Map a new export of it'}</button></div>`;
  return `${again || ''}<div class="cr-card yd-sock${done ? (right ? ' ok' : ' no') : ''}"><div class="yd-body">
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
  const rt = $('[data-rretry]', pane);
  if (rt) rt.onclick = () => { const id = st.id, night = redOf(id)?.g === 'night'; C.recall = null; C.yard = night ? newNight(id) : newMap(id); sfx('door'); openYard(C); pane.scrollTop = 0; };
  const nx = $('[data-rnext]', pane);
  if (nx) nx.onclick = () => {
    const met = SYSTEMS.filter(s => s.id !== st.id && levelOf(s.id) > 0); if (!met.length) return;
    sfx('paper'); openRecall(C, met[Math.floor(Math.random() * met.length)].id);
  };
  const cl = $('[data-rclose]', pane); if (cl) cl.onclick = () => { C.recall = null; C.closeSheet(); };
}
