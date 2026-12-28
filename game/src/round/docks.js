// Decomposition Docks' sheet (opened inside the Harbour Master's office or from the ship, bus 'hud:docks'): pick a game, play
// Load the Ship or First Crate, see what came of it. Rules in core/docks-plan.js, words in core/docks-tell.js, the harbour
// picture in core/docks-scene.js, stars and the save in core/docks.js.
// Load the Ship: cut the big crate if there is one, sort every crate (now, blocked, later), put the "now" crates in order on the plan, set sail, watch the days
// go by, plan again if news arrives, answer two questions about your choices, see the stars.
import { uiK } from '../ui/scale.js';
import './career.css';
import './tower.css';
import './yard.css';
import './docks.css';
import { bus } from '../bus.js';
import { esc } from '../core/text.js';
import { syncSoon } from '../core/team.js';
import { PUZZLES, LEVELS, DRILL_N, DOCKS, loadDocks, puzzleById, levelPuzzles, finishSail, markDefended, defendedFor, starsFor, totalStars, maxStars,
  levelOpen, puzzleOpen, hasBigCrate, docksLine, nextPuzzle, drillSet, finishDrill, newSeed } from '../core/docks.js';
import { makeVoyage, bestPlan, bringNews, sail, judge, locked, crateIn, mustSail, toldFacts, answerTo, depsOf, defendQs, cutVoyage, wellCut, wayParts, REST } from '../core/docks-plan.js';
import { tell, lastWord, verdict, starLines, wrongLine, chainLine } from '../core/docks-tell.js';
import { stronger, lostDays, lostLine } from '../core/docks-better.js';
import { paintHarbour } from '../core/docks-scene.js';
import { plural, defended } from '../core/side.js';
import { starRow, seal, factsHTML, scoreHTML, feedHTML, runFeed, defendHTML, bindDefend, refocus, still } from './side.js';
import { $, $$, sfx, fx } from './dom.js';
import { earning } from './sidekit.js';

const TITLE = 'Decomposition Docks';
const WHO = { us: 'Your crew', them: 'Their people', wait: 'Waiting' };
const BIN = { now: 'Now', blocked: 'Blocked', later: 'Later' };
let run = null, loop = 0; // the voyage being played back, and the harbour's animation

export function openDocks(C, opts = {}) {
  loadDocks();
  const busy = C.docks && ((C.docks.view === 'load' && C.docks.stage !== 'out') || (C.docks.view === 'drill' && !C.docks.out));
  if (opts.view === 'jobs' && !busy) C.docks = { view: 'jobs' };
  if (opts.view === 'drill' && !(C.docks && C.docks.view === 'drill' && !C.docks.out)) C.docks = newDrill(); // the chart table inside
  const st = C.docks || (C.docks = { view: 'menu' });
  if (run) { run.stop(); run = null; }
  const wide = (cls, bind) => pane => { pane.classList.add('sd-pane', 'dk-pane', ...cls); bind(pane); };
  if (st.view === 'load') { C.openSheet('docks', TITLE, loadHTML(st), wide(['dk-wide'], pane => bindLoad(C, pane))); return; }
  if (st.view === 'drill') { C.openSheet('docks', TITLE, drillHTML(st), wide([], pane => bindDrill(C, pane))); return; }
  if (st.view === 'jobs') { C.openSheet('docks', TITLE, jobsHTML(), wide([], pane => bindJobs(C, pane))); return; }
  C.openSheet('docks', TITLE, menuHTML(), wide([], pane => bindMenu(C, pane)));
}
// Every redraw rebuilds the sheet, so put keyboard focus back where it was. top: start the new step at the top.
function redraw(C, sel, top) { openDocks(C); if (top) { const p = $('#round .rd-sheet .pane'); if (p) p.scrollTop = 0; } refocus(sel); }

/* ---------- menu ---------- */
function menuHTML() {
  const d = DOCKS.drill;
  return `<p class="sm">Every customer job is too big to ship in one go. Cut what is too big, decide what the first release needs, what has to wait for somebody's yes, and what can come later. Then plan the days. ${esc(docksLine())}</p>
    <div class="yd-games">
      <div class="cr-card"><div class="cr-tag">Load the Ship · about 4 min a job</div><p class="sm" style="margin:4px 0">Read what the customer told you, cut the big one, sort the rest, put them in order and set sail. What they tell you is different every time. ${PUZZLES.length} jobs in ${LEVELS.length} levels, up to three stars each.</p>
        <div class="row"><button class="btn sm" data-go="jobs">Choose a job</button><span class="mute sm">${starRow(Math.round(totalStars() / maxStars() * 5), 5)} ${totalStars()} of ${maxStars()} stars</span></div></div>
      <div class="cr-card"><div class="cr-tag">First Crate · about 2 min</div><p class="sm" style="margin:4px 0">Quick calls: two crates and one thing the customer said. Which goes first, or can both start at once? ${DRILL_N} in a row, each with the reason.</p>
        <div class="row"><button class="btn sm" data-go="drill">Start</button><span class="mute sm">${d.tries ? `Best ${d.best} of ${DRILL_N}` : 'Not tried yet'}</span></div></div>
    </div>
    <p class="mute sm">Both count toward "Decomposition and first slice" on your skill map.</p>`;
}
function bindMenu(C, pane) {
  $$('[data-go]', pane).forEach(b => b.onclick = () => { sfx('door'); C.docks = b.dataset.go === 'drill' ? newDrill() : { view: 'jobs' }; redraw(C, null, true); });
}

/* ---------- the list of jobs ---------- */
function jobsHTML() {
  return LEVELS.map(l => {
    const open = levelOpen(l.n);
    const rows = levelPuzzles(l.n).map(p => `<div class="dk-jobrow${open ? '' : ' locked'}"><div class="dk-jobt"><b>${esc(p.company)}</b><span class="sm">${esc(p.job)}</span></div>
        <div class="dk-jobr">${open && hasBigCrate(p) ? '<span class="dk-bigtag">Big crate to cut</span>' : ''}${seal(defendedFor(p.id) > 0)}${starRow(starsFor(p.id))}<button class="btn sm${starsFor(p.id) ? ' ghost' : ''}" data-job="${p.id}"${open ? '' : ' disabled'} aria-label="${starsFor(p.id) ? 'Again' : 'Load'}: ${esc(p.company)}">${starsFor(p.id) ? 'Again' : 'Load'}</button></div></div>`).join('');
    return `<div class="cr-card dk-level"><div class="cr-tag">Level ${l.n} · ${esc(l.name)}${open ? '' : ' · locked'}</div><p class="sm" style="margin:2px 0 6px">${esc(l.blurb)}${open ? '' : ` Two level ${l.n - 1} jobs with two stars or more open it.`}</p>${rows}</div>`;
  }).join('') + '<div class="row" style="margin-top:10px"><button class="btn ghost sm" data-back>Back</button></div>';
}
function bindJobs(C, pane) {
  $$('[data-job]', pane).forEach(b => b.onclick = () => { const p = puzzleById(b.dataset.job); if (!puzzleOpen(p)) return; sfx('paper'); C.docks = newLoad(p.id); redraw(C, '.dk-c [data-bin]', true); });
  const bk = $('[data-back]', pane); if (bk) bk.onclick = () => { C.docks = { view: 'menu' }; openDocks(C); };
}

/* ---------- Load the Ship: the state ---------- */
// stage: plan, run (days going by), news (plan again at sea), defend, out. Tests may fix the next voyage with __docks.seed.
function newLoad(pid) {
  const seed = (window.__docks && window.__docks.seed) || newSeed(), v = makeVoyage(pid, seed, { change: starsFor(pid) >= 3, cut: hasBigCrate(puzzleById(pid)) });
  return { view: 'load', pid, seed, v, stage: 'plan', bins: {}, order: [], asked: [], sel: null, at: null, early: {}, out: null };
}
const easy = st => st.v.level <= 2;
const placed = st => st.v.crates.filter(c => st.bins[c.id]).length;
const under = st => (st.at ? locked(st.at) : []);
// The big crate can be cut again until one of its parts is under way.
const canCut = st => !!st.v.big && (st.stage === 'plan' || st.stage === 'news') && !under(st).some(id => id === st.v.big.id || id === REST);
// What the chart shows while you plan: every wait at levels 1 and 2, only the work itself after that.
const sketch = st => sail(st.v, st.order, { from: st.at, quick: false, sight: easy(st) ? 'aboard' : 'none' });

/* ---------- the plan chart ---------- */
const pct = n => `${(n * 100).toFixed(3)}%`;
function pack(items) { const ends = []; return items.map(it => { let k = ends.findIndex(e => e <= it.start); if (k < 0) k = ends.length; ends[k] = it.end; return { ...it, row: k }; }); }
// S: a sail() result. gaps: show where a lane stands still. chain: ids to pick out in gold.
function chartHTML(st, S, { gaps = false, chain = null, edit = false } = {}) {
  const v = st.v, line = v.deadline, room = (window.innerWidth || 1280) <= 520 ? 3 : 5, range = Math.max(line + room, S.end + 2), x = d => pct(d / range), num = id => st.order.indexOf(id) + 1, lock = under(st);
  const box = it => {
    if (it.kind === 'snag' || it.kind === 'stuck') return `<i class="dk-lost ${it.kind}" data-s="${it.start}" data-e="${it.end}" style="left:${x(it.start)};width:${x(it.end - it.start)}" title="A lost day"></i>`;
    const c = crateIn(v, it.id), cls = [it.kind, c.who, it.id === st.sel ? 'sel' : '', it.redo ? 'twice' : '', lock.includes(it.id) && st.stage === 'news' ? 'lock' : '', chain ? (chain.includes(it.id) ? 'gold' : 'dim') : '', it.end > line ? 'over' : ''].filter(Boolean).join(' ');
    const what = it.kind === 'ask' ? `Ask for ${c.label}, 1 day` : `${c.label}, ${plural(it.end - it.start, 'day')}`;
    return `<button class="dk-box ${cls}" data-box="${it.id}" data-s="${it.start}" data-e="${it.end}" style="left:${x(it.start)};width:${x(it.end - it.start)}${it.row ? `;top:${it.row * 28}px` : ''}" title="${num(it.id)}. ${esc(what)}" aria-label="Number ${num(it.id)}: ${esc(what)}, from day ${it.start + 1} to day ${it.end}"${edit ? '' : ' tabindex="-1"'}><b>${num(it.id)}</b><span>${it.kind === 'ask' ? 'Ask' : esc(c.short)}</span></button>`;
  };
  const hole = lane => { if (!gaps) return ''; const its = S.items.filter(i => i.lane === lane).sort((a, b) => a.start - b.start); let e = 0, out = ''; for (const it of its) { if (it.start > e) out += `<i class="dk-gap" data-s="${e}" data-e="${it.start}" style="left:${x(e)};width:${x(it.start - e)}"><span>waits</span></i>`; e = Math.max(e, it.end); } return out; };
  const lane = (k, items, h) => `<div class="dk-lane ${k}"><div class="dk-lname">${WHO[k]}</div><div class="dk-track" data-lane="${k}" style="height:${h}px">${k === 'wait' ? '' : hole(k)}${items.map(box).join('')}</div></div>`;
  const waits = pack(S.items.filter(i => i.lane === 'wait')), rows = Math.max(1, ...waits.map(w => w.row + 1));
  const ticks = []; for (let d = 5; d < range; d += 5) if (Math.abs(d - line) / range > 0.12) ticks.push(`<span style="left:${x(d)}">${d}</span>`);
  return `<div class="dk-chart" style="--days:${range};--sail:${line / range}" data-range="${range}" data-line="${line}">
      <div class="dk-cap" aria-hidden="true">The plan</div><div class="dk-scene"><canvas data-harbour height="96" aria-hidden="true"></canvas></div>
      <div class="dk-axis" aria-hidden="true"><em>Day</em>${ticks.join('')}<strong style="left:${x(line)}">Sails day ${line}</strong></div>
      <div class="dk-lanes">${lane('us', S.items.filter(i => i.lane === 'us'), 40)}${lane('them', S.items.filter(i => i.lane === 'them'), 40)}${lane('wait', waits, rows * 28 + 2)}
        <div class="dk-over" aria-hidden="true"><i class="dk-sailline"></i><i class="dk-cursor" hidden></i>${st.at ? `<i class="dk-past" style="width:${x(st.at.day)}"></i>` : ''}</div></div>
    </div>`;
}
// The harbour picture above the lanes. what() says what to draw now.
function harbour(pane, what) {
  cancelAnimationFrame(loop); const cv = $('[data-harbour]', pane), box = $('.dk-chart', pane); if (!cv || !box) return;
  const g = cv.getContext('2d'), H = 48, calm = still(); let last = 0; const t0 = performance.now();
  const draw = now => {
    if (!cv.isConnected) return;
    if (now - last > 110 || calm) {
      last = now; const W = Math.max(120, Math.round(cv.clientWidth / 2)); if (cv.width !== W) cv.width = W; if (cv.height !== H) cv.height = H;
      const s = what(); g.imageSmoothingEnabled = false; paintHarbour(g, W, H, { line: Math.round(W * +box.dataset.line / +box.dataset.range), t: calm ? 1 : (now - t0) / 1000, calm, ...s });
    }
    if (!calm) loop = requestAnimationFrame(draw);
  };
  draw(performance.now()); cv.redraw = () => { last = 0; draw(performance.now()); };
}

/* ---------- Load the Ship: the screen ---------- */
function crateCard(st, c) {
  const b = st.bins[c.id] || '', lock = under(st).includes(c.id), n = b === 'now' ? st.order.indexOf(c.id) + 1 : 0, isNew = (st.v.added || []).includes(c.id);
  const days = c.who === 'wait' ? `1 day to ask, then ${plural(c.days, 'day')} to wait` : `${WHO[c.who]}, ${plural(c.days, 'day')}`;
  const state = lock ? (st.at.done[c.id] <= st.at.day ? 'Done' : 'Under way') : '';
  return `<div class="dk-c ${c.who}${b ? ` is-${b}` : ''}${st.sel === c.id ? ' sel' : ''}${lock ? ' lock' : ''}" data-crate="${c.id}" role="group" aria-label="${esc(c.label)}">
      <div class="dk-ch">${n ? `<b class="dk-n">${n}</b>` : ''}<span class="dk-cl">${esc(c.label)}</span>${isNew ? '<em class="dk-newtag">New</em>' : ''}</div><div class="dk-cd">${days}</div>
      ${state ? `<div class="dk-state">${state}</div>` : `<div class="dk-seg">${Object.entries(BIN).map(([k, t]) => `<button data-bin="${k}" data-id="${c.id}" aria-pressed="${b === k}">${t}</button>`).join('')}</div>`}</div>`;
}
function headHTML(st) {
  const p = st.v.p, lv = LEVELS.find(l => l.n === p.level);
  return `<div class="dk-head"><div class="cr-tag">Level ${p.level} · ${esc(lv.name)} · ${esc(p.company)}</div><h3>${esc(p.job)}</h3>${st.stage === 'plan' ? `<p>${esc(p.brief)}</p>` : ''}</div>`;
}
function notesHTML(st) {
  const v = st.v, got = toldFacts(v), left = v.rules.asks - st.asked.length, ans = st.asked.map(k => ({ k, ...answerTo(v, k) }));
  const facts = [...(v.big && !v.big.ask ? [v.big.note] : []), ...got.map(f => ({ who: f.who, says: f.says })), ...ans.map(a => ({ who: a.who, says: a.says, fresh: a.k === st.asked[st.asked.length - 1] }))];
  const asks = v.rules.asks && st.stage === 'plan' ? `<div class="dk-asks"><div class="sd-cap">${left ? `${plural(left, 'question')} left to ask` : 'No questions left'}</div>${left ? `<div>${v.asks.map((a, k) => (st.asked.includes(k) ? '' : `<button class="btn ghost sm" data-ask="${k}">${esc(a.q)}</button>`)).join('')}</div>` : ''}</div>` : '';
  return `<div class="dk-info${asks && left ? ' two' : ''}">${factsHTML(facts)}${asks}</div>`;
}
// The cutting yard: the one crate that is too big, and the ways to cut it. Each way shows its two parts, as long as the days they take.
function yardHTML(st) {
  if (!canCut(st)) return '';
  const v = st.v, whole = wayParts(v, 'whole')[0], opts = [...v.big.ways, 'whole'];   // once cut, the yard folds to one line
  const bar = how => wayParts(v, how).map((p, i) => `<span class="dk-part${i ? ' second' : ''}" style="flex:${p.days}"><b>${esc(p.short)}</b><i>${plural(p.days, 'day')}</i></span>`).join('<em class="dk-sawn" aria-hidden="true"></em>');
  if (st.sawn) return `<div class="dk-yard shut"><div class="sd-cap">The cutting yard</div><span class="dk-plank">${bar(v.big.how)}</span><button class="btn ghost sm" data-recut>Cut it another way</button></div>`;
  return `<div class="dk-yard" role="group" aria-label="The cutting yard"><div class="sd-cap">The cutting yard</div><p>"${esc(whole.label)}" is ${plural(whole.days, 'day')} of work. ${v.big.ask && !st.asked.some(k => v.asks[k].cut) ? 'Nobody has said which part they need first. Ask before you cut.' : 'Which part could somebody use first?'}</p>
    <div class="dk-ways">${opts.map(how => `<button class="dk-way" data-cut="${how}" aria-pressed="${v.big.how === how}" aria-label="${how === 'whole' ? 'Leave it whole' : `Cut: ${wayParts(v, how).map(p => `${esc(p.label)}, ${plural(p.days, 'day')}`).join('. Then: ')}`}"><span class="dk-plank">${bar(how)}</span><small>${how === 'whole' ? 'Leave it whole' : esc(wayParts(v, how)[0].label) + ' first'}</small></button>`).join('')}</div></div>`;
}
// Where the crates that don't sail go: drop one here, or on the plan.
function placesHTML(st) {
  const at = b => st.v.crates.filter(c => st.bins[c.id] === b);
  const place = (b, name, line) => `<div class="dk-place ${b}" data-place="${b}"><div class="dk-pn"><b>${name}</b><span>${line}</span></div><div class="dk-pc">${at(b).map(c => `<span class="${c.who}">${esc(c.short)}</span>`).join('') || '<em>Drop a crate here</em>'}</div></div>`;
  return `<div class="dk-places">${place('blocked', 'Customs shed', 'Blocked: waits for somebody\'s yes')}${place('later', 'Warehouse', 'Later: the first release works without it')}</div>`;
}
// The line under the chart: the picked crate and its buttons, or how the plan stands.
function toolHTML(st, S) {
  const id = st.sel && st.bins[st.sel] === 'now' ? st.sel : null, v = st.v, n = st.order.length, lock = under(st);
  if (id) {
    const c = crateIn(v, id), i = st.order.indexOf(id), fixed = lock.includes(id), aboard = st.order, first = lock.length;
    const waits = easy(st) ? depsOf(v, id, aboard).filter(d => aboard.includes(d.on) && d.kind === 'after') : [];
    return `<div class="dk-tool on"><b class="dk-n">${i + 1}</b><div class="dk-tt"><b>${esc(c.label)}</b><span>${fixed ? 'Already under way, so it stays where it is.' : waits.length ? `Needs ${waits.map(d => `"${esc(crateIn(v, d.on).label)}"`).join(' and ')} first.` : c.who === 'wait' ? 'Your crew asks, then carries on while the answer comes.' : `${WHO[c.who]}, ${plural(c.days, 'day')}.`}</span></div>
      ${fixed ? '' : `<div class="dk-tb"><button class="btn sm" data-move="-1"${i <= first ? ' disabled' : ''} aria-label="Move it one place earlier"><i class="dk-ar l"></i></button><span>Move</span><button class="btn sm" data-move="1"${i >= n - 1 ? ' disabled' : ''} aria-label="Move it one place back"><i class="dk-ar"></i></button></div>`}</div>`;
  }
  const d = S.end, late = d - v.deadline;
  const msg = !n ? `Load what the first release needs, in an order that finishes by day ${v.deadline}. Press "Now" on a crate and it appears on the chart.` : easy(st) ? `This plan finishes on day ${d}${late > 0 ? `, ${plural(late, 'day')} too late.` : late === 0 ? ', just in time to sail.' : `, ${plural(-late, 'day')} before she sails.`}`
    : `If nothing had to wait, this would finish on day ${d}. Some crates will have to wait for others.`;
  return `<div class="dk-tool"><div class="dk-tt"><span class="${late > 0 && easy(st) ? 'bad' : ''}">${msg}</span>${n ? '<span class="mute">Drag a crate to move it, or click it for buttons. Nobody will check your order for you: if one crate should wait for another, give it the higher number.</span>' : ''}</div></div>`;
}
const orderHTML = st => (st.order.length ? `<ol class="dk-order" aria-label="The order">${st.order.map((id, i) => { const c = crateIn(st.v, id); return `<li><button class="${c.who}${id === st.sel ? ' sel' : ''}${under(st).includes(id) ? ' lock' : ''}" data-pickid="${id}"><b>${i + 1}</b>${esc(c.short)}</button></li>`; }).join('')}</ol>` : '');
function loadHTML(st) {
  const v = st.v, editing = st.stage === 'plan' || st.stage === 'news';
  if (editing) {
    const S = sketch(st), left = v.crates.length - placed(st);
    const news = st.stage === 'news' ? `<div class="dk-news" role="status" tabindex="-1"><div class="sd-cap">News on day ${st.at.day}</div><p>"${esc(v.news.says)}" <span>${esc(v.news.who)}</span></p><p class="dk-newday">${v.deadline === v.oldDeadline ? `She still sails on day ${v.deadline}.` : `She now sails on day ${v.deadline}, not day ${v.oldDeadline}.`} What is done or under way stays as it is. Sort and order the rest again.</p></div>` : '';
    return `${headHTML(st)}<div class="dk-two"><div class="dk-main">${news}${news ? '' : notesHTML(st)}${yardHTML(st)}${chartHTML(st, S, { gaps: easy(st), edit: true })}${toolHTML(st, S)}${orderHTML(st)}${placesHTML(st)}${news ? notesHTML(st) : ''}</div>
      <div class="dk-side"><div class="sd-cap">The dock<span class="dk-left">${left ? `${left} left to sort` : 'All sorted'}</span></div>
        <p class="dk-key">Press a place, or drag the crate there. <b>Now:</b> the first release needs it. <b>Blocked:</b> somebody has to say yes first. <b>Later:</b> the first release works without it.</p>
        <div class="dk-cards">${v.crates.map(c => crateCard(st, c)).join('')}</div></div></div>
      <div class="dk-foot"><button class="btn" id="dkSail"${left || !st.order.length ? ' disabled' : ''}>${st.stage === 'news' ? 'Carry on' : 'Set sail'}</button><span class="sm" id="dkNote">${left ? `<button class="dk-next" data-nextcrate>${plural(left, 'crate')} left to sort</button>` : !st.order.length ? 'At least one crate has to sail.' : st.stage === 'news' ? 'The new plan starts today.' : 'Ready when you are.'}</span><button class="btn ghost sm" data-back>Leave</button></div>`;
  }
  const S = st.end || st.at, side = st.stage === 'run' ? feedHTML('What happens') : st.stage === 'defend' ? defendHTML(st.why, 'The captain asks about your choices') : resultHTML(st);
  return `${headHTML(st)}<div class="dk-two dk-after${st.stage === 'out' ? ' dk-out' : st.stage === 'defend' ? ' dk-why' : ''}"><div class="dk-main">${chartHTML(st, S, { gaps: true, chain: st.stage === 'out' ? st.out.chain : null })}${lostHTML(st, st.stage === 'run' ? st.from : 1e9)}${st.stage === 'out' ? legendHTML(st) + chainHTML(st) + missHTML(st) : legendHTML(st)}</div><div class="dk-side">${side}</div></div>`;
}
// Days of work that bought nothing, up to a day: counts up while she sails, stays for the result.
const lostHTML = (st, day) => { const l = lostDays(st.v, st.end || st.at, day, st.early), n = l.total; return `<div class="dk-lostbar${n ? ' on' : ''}" data-lost="${n}"><b>${n}</b><span>${n === 1 ? 'day' : 'days'} of work that bought nothing${n ? ':' : ' so far'}</span>${lostLine(l).map(x => `<i class="${x.k}">${x.n} ${x.text}</i>`).join('')}</div>`; };
// The same voyage with one thing put right after another, and the day she would have finished each time.
function betterHTML(st) {
  const o = st.out; if (o.stars === 3) return '';
  const b = st.better ??= stronger({ v: st.v, bins: st.bins, order: st.order, at: st.at, early: st.early }); if (!b.steps.length) return '';
  const line = st.v.deadline;
  return `<div class="dk-better"><div class="sd-cap">What a stronger split changes</div><p>You finished on day ${o.end}${o.working ? '' : ', without everything it needs'}. She sails on day ${line}.</p><ol>${b.steps.map(s => `<li><span class="dk-day${s.works && s.to <= line ? ' ok' : ''}">Day ${s.to}</span><div><span class="you">${esc(s.you)}</span><b>${esc(s.better)}</b>${s.mends ? '<em>Now the first release works.</em>' : s.to > s.from ? '<em>It takes longer, but nothing goes wrong on the way.</em>' : ''}</div></li>`).join('')}</ol>${b.stars === 3 && !b.more ? '<p>With all of these, three stars.</p>' : b.more ? `<p>${plural(b.more, 'more change')} would finish it on day ${b.end}.</p>` : ''}${st.at && b.stars < 3 ? '<p>What was already under way when the news came can\'t be taken back.</p>' : ''}</div>`;
}
const chainHTML = st => { const t = chainLine(st.v, st.out, st.order); return t ? `<div class="dk-chain"><div class="sd-cap">What decided the last day</div><ol>${t.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol><p>${esc(t.text)}</p></div>` : ''; };
const legendHTML = st => `<ol class="dk-order still" aria-label="Your order">${st.order.map((id, i) => { const c = crateIn(st.v, id); return `<li><span class="${c.who}"><b>${i + 1}</b>${esc(c.short)}</span></li>`; }).join('')}</ol>`;
// What went wrong, crate by crate, and a plan that would have worked.
function missHTML(st) {
  const v = st.v, o = st.out, wrong = o.wrong.map(w => wrongLine(v, w)), early = [...o.redo, ...o.harm].filter(x => x.on);
  const list = `${wrong.length ? `<div class="sd-cap dk-h">In the wrong place</div><div class="dk-misses">${wrong.map(w => `<div class="dk-miss"><b>${esc(w.label)}</b><span>${esc(w.you)} ${esc(w.best)}</span><p>${esc(w.why)}</p></div>`).join('')}</div>` : ''}
    ${early.length ? `<div class="sd-cap dk-h">Started too early</div><div class="dk-misses">${early.map(x => `<div class="dk-miss"><b>${esc(crateIn(v, x.id).label)}</b><span>It should come after "${esc(crateIn(v, x.on).label)}".</span><p>${esc(x.why)}</p></div>`).join('')}</div>` : ''}`;
  // the steps beside the chart tell the same story in order; the full list is there to open
  return `${wrong.length + early.length ? `<details class="dk-ref"${o.stars === 3 ? ' open' : ''}><summary>Every crate that was in the wrong place or too early</summary>${list}</details>` : ''}
    ${o.stars < 3 ? `<details class="dk-ref"><summary>A plan that would have worked</summary><ol>${bestPlan(wellCut(v)).order.map(id => `<li>${esc(crateIn(wellCut(v), id).label)}</li>`).join('')}</ol><p>Next time the customer tells you something else, so this order won't fit.</p></details>` : ''}`;
}
function resultHTML(st) {
  const o = st.out, nx = nextPuzzle(st.v.id), rec = st.rec;
  return `${scoreHTML({ title: verdict(o), lines: starLines(st.v, o), best: rec.best, defended: st.defended })}
    ${rec.opened.length ? `<p class="dk-opened">Level ${rec.opened[0]} is open.</p>` : ''}
    <div class="dk-foot"><button class="btn${nx && o.stars >= 2 ? '' : ' ghost sm'}" data-next="${nx ? nx.id : ''}"${nx ? '' : ' hidden'}>Next: ${nx ? esc(nx.company) : ''}</button><button class="btn${nx && o.stars >= 2 ? ' ghost sm' : ''}" data-again>Sail this job again</button><button class="btn ghost sm" data-back>All jobs</button></div>${betterHTML(st)}`;
}

/* ---------- Load the Ship: playing it ---------- */
function bindLoad(C, pane) {
  const st = C.docks, v = st.v, lanes = ids => ids.map(id => { const c = crateIn(v, id); return c.big && v.big.how === 'whole' ? 'big' : c.who; }), storm = st.out ? Math.min(1, st.out.late / 4) : 0;
  if (st.stage === 'run') { play(C, pane); return; }
  if (st.stage === 'defend') {
    harbour(pane, () => ({ aboard: lanes(Object.keys(st.end.done)), sail: 0, late: st.out.late > 0, storm }));
    pane.onkeydown = bindDefend(pane, st.why, sel => redraw(C, sel), () => { st.defended = st.out.stars === 3 && defended(st.why.qs, st.why.picks); if (st.defended) { earning(() => markDefended(v.id)); syncSoon(); } showResult(C); });
    return;
  }
  if (st.stage === 'out') {
    const t0 = performance.now(); harbour(pane, () => ({ aboard: lanes(Object.keys(st.end.done)), late: st.out.late > 0, storm, sail: still() ? 0 : Math.min(1, Math.max(0, (performance.now() - t0 - 500) / 5200)) }));
    const nx = $('[data-next]', pane); if (nx) nx.onclick = () => { sfx('paper'); C.docks = newLoad(nx.dataset.next); redraw(C, '.dk-c [data-bin]', true); };
    $('[data-again]', pane).onclick = () => { sfx('paper'); C.docks = newLoad(st.pid); redraw(C, '.dk-c [data-bin]', true); };
    $('[data-back]', pane).onclick = () => { C.docks = { view: 'jobs' }; redraw(C, null, true); };
    return;
  }
  const fixed = under(st);
  harbour(pane, () => ({ aboard: lanes(st.at ? Object.keys(st.at.done).filter(id => st.at.done[id] <= st.at.day) : []), quay: lanes(st.order.filter(id => !fixed.includes(id))) }));
  const put = (id, bin) => {
    if (fixed.includes(id)) return;
    const was = st.bins[id]; st.bins[id] = bin; st.order = st.order.filter(x => x !== id); if (bin === 'now') st.order.push(id);
    st.sel = null; sfx(bin === 'now' ? 'stamp' : 'click'); void was; redraw(C, `[data-id="${id}"][data-bin="${bin}"]`);
  };
  const cut = how => { if (!canCut(st)) return; if (v.big.how !== how) { st.v = cutVoyage(v, how); delete st.bins[REST]; st.order = st.order.filter(x => x !== REST); } st.sel = null; st.sawn = true; sfx(how === 'whole' ? 'click' : 'stamp'); redraw(C, '[data-recut]'); };
  const rc = $('[data-recut]', pane); if (rc) rc.onclick = () => { st.sawn = false; sfx('click'); redraw(C, `[data-cut="${v.big.how}"]`); };
  $$('[data-cut]', pane).forEach(b => b.onclick = () => cut(b.dataset.cut.length > 1 ? b.dataset.cut : +b.dataset.cut));
  $$('.dk-c', pane).forEach(c => dragCard(c, pane, st, fixed, (id, bin, at) => { if (bin === 'now' && at != null) { st.bins[id] = 'now'; st.order = st.order.filter(x => x !== id); st.order.splice(Math.max(fixed.length, at), 0, id); st.sel = null; sfx('stamp'); redraw(C, `[data-id="${id}"][data-bin="now"]`); } else put(id, bin); }));
  const pickId = id => { st.sel = st.sel === id ? null : id; sfx('click'); redraw(C, [`[data-box="${id}"]`]); };
  const move = d => { const i = st.order.indexOf(st.sel), j = i + d; if (i < fixed.length || j < fixed.length || j >= st.order.length) return; [st.order[i], st.order[j]] = [st.order[j], st.order[i]]; sfx('click'); redraw(C, [`[data-move="${d}"]:not([disabled])`, `[data-move="${-d}"]:not([disabled])`]); };
  $$('[data-bin]', pane).forEach(b => b.onclick = () => put(b.dataset.id, b.dataset.bin));
  $$('[data-pickid]', pane).forEach(b => b.onclick = () => { st.sel = st.sel === b.dataset.pickid ? null : b.dataset.pickid; sfx('click'); redraw(C, `[data-pickid="${b.dataset.pickid}"]`); });
  $$('[data-move]', pane).forEach(b => b.onclick = () => move(+b.dataset.move));
  $$('[data-ask]', pane).forEach(b => b.onclick = () => { if (st.asked.length >= v.rules.asks) return; st.asked.push(+b.dataset.ask); sfx('paper'); redraw(C, ['[data-ask]', '.dk-c [data-bin]']); });
  $$('.dk-box', pane).forEach(b => dragBox(b, st, fixed, () => pickId(b.dataset.box), () => { sfx('stamp'); redraw(C, `[data-box="${b.dataset.box}"]`); }, bin => put(b.dataset.box, bin)));
  $('[data-back]', pane).onclick = () => { C.docks = { view: 'jobs' }; redraw(C, null, true); };
  $('#dkSail', pane).onclick = () => setSail(C);
  const nc = $('[data-nextcrate]', pane); if (nc) nc.onclick = () => { const c = v.crates.find(x => !st.bins[x.id]), el = c && $(`[data-crate="${c.id}"]`, pane); if (!el) return; el.scrollIntoView({ block: 'center' }); refocus(`[data-crate="${c.id}"] [data-bin]`); };
  // Keys: N, B and L sort the crate you are on. Left and right move the picked crate. S sets sail.
  pane.onkeydown = e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase(), card = document.activeElement?.closest?.('[data-crate]'), bin = { n: 'now', b: 'blocked', l: 'later' }[k];
    if (card && bin) { e.preventDefault(); const next = card.nextElementSibling; put(card.dataset.crate, bin); if (next) refocus(`[data-crate="${next.dataset.crate}"] [data-bin]`); }
    else if (st.sel && (k === 'arrowleft' || k === 'arrowright')) { e.preventDefault(); move(k === 'arrowleft' ? -1 : 1); refocus(`[data-box="${st.sel}"]`); }
    else if (k === 's' && !$('#dkSail', pane).disabled) { e.preventDefault(); setSail(C); }
  };
}
// Drag a crate along the days. It lands before whatever starts after the place you drop it, in its own lane.
const placeAt = (e, own) => { const el = document.elementsFromPoint(e.clientX, e.clientY).find(x => x !== own && !own?.contains(x) && x.closest?.('[data-place], .dk-chart')); return el ? el.closest('[data-place]') || el.closest('.dk-chart') : null; };
const lightUp = (pane, el) => $$('[data-place], .dk-chart', pane).forEach(x => x.classList.toggle('over', x === el));
// Drag a crate off the dock: onto the plan (it lands on the day you let go), into the customs shed or the warehouse.
function dragCard(el, pane, st, fixed, onDrop) {
  const id = el.dataset.crate; if (fixed.includes(id)) return; let from = null, ghost = null;
  const stop = () => { from = null; ghost?.remove(); ghost = null; el.classList.remove('lifted'); lightUp(pane, null); };
  el.onpointerdown = e => { if (e.button || e.pointerType === 'touch' || e.target.closest('button')) return; e.preventDefault(); from = { x: e.clientX, y: e.clientY }; el.setPointerCapture(e.pointerId); };
  el.onpointermove = e => {
    if (!from) return; if (!ghost && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 6) return;
    if (!ghost) { ghost = document.createElement('div'); ghost.className = `dk-ghost ${crateIn(st.v, id).who}`; ghost.textContent = crateIn(st.v, id).short; pane.append(ghost); el.classList.add('lifted'); sfx('click'); }
    const k = uiK(); ghost.style.left = `${e.clientX / k}px`; ghost.style.top = `${e.clientY / k}px`; lightUp(pane, placeAt(e));
  };
  el.onpointercancel = stop;
  el.onpointerup = e => {
    const live = !!ghost, to = live && placeAt(e); stop(); if (!to) return;
    if (to.dataset.place) { onDrop(id, to.dataset.place); return; }
    const box = $('.dk-track', to).getBoundingClientRect(), d = (e.clientX - box.left) / box.width * +to.dataset.range, start = {}; for (const it of sketch(st).items) if (it.id) start[it.id] = Math.min(start[it.id] ?? 1e9, it.start);
    const rest = st.order.filter(x => x !== id), k = rest.findIndex(x => start[x] >= d); onDrop(id, 'now', k < 0 ? rest.length : k);
  };
}
function dragBox(el, st, fixed, onPick, onDrop, onPlace) {
  const id = el.dataset.box; let from = null, moved = false;
  el.onclick = () => { if (!moved) onPick(); };
  if (fixed.includes(id)) return;
  el.onpointerdown = e => { if (e.button) return; moved = false; from = { x: e.clientX, y: e.clientY, w: el.parentElement.getBoundingClientRect(), range: +el.closest('.dk-chart').dataset.range }; el.setPointerCapture(e.pointerId); };
  el.onpointermove = e => { if (!from) return; const dx = e.clientX - from.x; if (!moved && Math.abs(dx) < 6) return; moved = true; el.classList.add('drag'); el.style.transform = `translate(${dx / uiK()}px,${(e.clientY - from.y) / uiK() - 3}px)`; const to = placeAt(e, el); lightUp(el.closest('.dk-main'), to?.dataset.place ? to : null); };
  el.onpointercancel = () => { from = null; el.classList.remove('drag'); el.style.transform = ''; };
  el.onpointerup = e => {
    if (!from) return; const f = from; from = null; if (!moved) return;
    const put = placeAt(e, el)?.dataset.place; if (put) { onPlace(put); return; }
    const to = +el.dataset.s + (e.clientX - f.x) / f.w.width * f.range, S = sketch(st), start = {}; for (const it of S.items) if (it.id) start[it.id] = Math.min(start[it.id] ?? 1e9, it.start);
    const lane = crateIn(st.v, id).who === 'them', rest = st.order.filter(x => x !== id), same = rest.filter(x => (crateIn(st.v, x).who === 'them') === lane && !fixed.includes(x));
    const mid = x => start[x] + (crateIn(st.v, x).who === 'wait' ? 0.5 : crateIn(st.v, x).days / 2), before = same.find(x => mid(x) > to + 0.25);
    const hi = before ? rest.indexOf(before) : rest.length, prev = same.filter(x => rest.indexOf(x) < hi).pop(), lo = prev ? rest.indexOf(prev) + 1 : fixed.length;
    let at = lo; while (at < hi && start[rest[at]] < to) at++;
    rest.splice(at, 0, id); st.order = rest; st.sel = id; onDrop();
  };
}
function setSail(C) {
  const st = C.docks, v = st.v; if (placed(st) < v.crates.length || !st.order.length) return;
  sfx('whoosh'); st.sel = null; const news = v.change && !v.changed, S = sail(v, st.order, { from: st.at, until: news ? v.newsDay : 400 });
  st.said = st.at ? st.at.log.length : 0; st.from = st.at ? st.at.day : 0; st.end = S; st.stage = 'run'; if (!news) finish(st, S);
  if (!news) { syncSoon(); bus.emit('docks:progress', {}); }
  redraw(C, '[data-skip]', true);
}
// The stars are settled the moment the voyage is, so leaving early loses nothing.
function finish(st, S) { const v = st.v; st.out = judge(v, st.bins, S, st.early); st.rec = finishSail(v.id, st.out); st.why = { qs: defendQs(v, st.order), picks: [], i: 0 }; }
function play(C, pane) {
  const st = C.docks, v = st.v, S = st.end, news = !st.out, lost = () => $('.dk-lostbar', pane), chart = $('.dk-chart', pane), cur = $('.dk-cursor', pane), range = +chart.dataset.range; let now = st.from;
  const paint = d => { now = d; cur.hidden = false; cur.style.left = pct(Math.min(d, range) / range); $$('[data-s]', chart).forEach(b => { const s = +b.dataset.s, e = +b.dataset.e; b.classList.toggle('ghost', s >= d); b.classList.toggle('busy', s < d && e > d); b.classList.toggle('past', e <= d); }); const h = lostHTML(st, d), was = lost(); if (was && was.dataset.lost !== String(lostDays(v, S, d, st.early).total)) was.outerHTML = h; };
  harbour(pane, () => { const done = Object.keys(S.done).filter(id => S.done[id] <= now); return { aboard: done.map(id => crateIn(v, id).who), quay: st.order.filter(id => !done.includes(id)).map(id => crateIn(v, id).who), late: now > v.deadline, storm: Math.max(0, Math.min(1, (now - v.deadline) / 4)) }; });
  const ev = S.log.slice(st.said).map(e => { const t = tell(v, e); return t && { ...t, at: e.day }; }).filter(Boolean);
  if (news) ev.push({ t: `Day ${S.day}`, text: `${v.change.who} has news for you.`, tone: 'warn', at: S.day, hold: 900 }); else ev.push({ ...lastWord(v, st.out), at: S.end });
  paint(st.from);
  run = runFeed(pane, ev, { ms: 240, onStep: k => { paint(ev[k].at); $('[data-harbour]', pane).redraw?.(); }, onDone: () => {
    paint(news ? S.day : S.end + 1); run = null;
    const next = news ? 'Hear the news' : st.why.qs.length ? 'Go to the captain' : 'See the result';
    $('.dk-side', pane).insertAdjacentHTML('beforeend', `<div class="dk-foot"><button class="btn" data-on>${next}</button></div>`);
    const b = $('[data-on]', pane); b.onclick = () => (news ? hearNews(C) : (sfx('paper'), st.why.qs.length ? (st.stage = 'defend', redraw(C, '[data-why="0"]')) : showResult(C))); refocus('[data-on]');
  } });
}
function hearNews(C) {
  const st = C.docks, S = st.end; for (const id of locked(S)) st.early[id] = crateIn(st.v, id).bin;
  st.v = bringNews(st.v, S); st.at = S; st.end = null; st.stage = 'news';
  st.order = [...locked(S).filter(id => st.order.includes(id)), ...st.order.filter(id => !locked(S).includes(id))];
  sfx('alert'); fx('shake'); redraw(C, '.dk-news', true);
}
function showResult(C) {
  const st = C.docks; st.stage = 'out'; bus.emit('docks:progress', {}); bus.emit('docks:sail', {});
  sfx(st.rec.cleared ? 'success' : 'fail'); if (st.out.stars === 3) setTimeout(() => fx('confetti'), 150);
  redraw(C, '.dk-foot .btn:not(.ghost)', true);
}

/* ---------- First Crate ---------- */
const newDrill = () => ({ view: 'drill', seed: newSeed(), i: 0, picks: [], t0: Date.now(), out: null });
function drillHTML(st) {
  const qs = drillSet(st.seed);
  if (st.out) {
    const o = st.out, miss = o.res.filter(r => !r.ok);
    return `<div class="cr-card yd-res ${o.right >= 6 ? 'ok' : ''}"><div class="cr-title">${o.right} of ${o.total} calls right</div>
      <div class="mute sm">${o.best ? '<b>New best.</b> ' : ''}${o.fast ? 'Quick, too. ' : ''}Best so far: ${DOCKS.drill.best} of ${DRILL_N}.</div></div>
      ${miss.map(r => `<div class="dk-miss"><b>${esc(r.company)}</b><span>${r.answer === 2 ? `${esc(r.labels[0])} and ${esc(r.labels[1])}: both at the same time.` : `${esc(r.labels[r.answer])} goes before "${esc(r.labels[1 - r.answer])}".`}</span><p>${esc(r.why)}</p></div>`).join('')}
      <div class="dk-foot"><button class="btn" data-again>Eight more</button><button class="btn ghost sm" data-back>Back to the docks</button></div>`;
  }
  const q = qs[st.i], pick = st.picks[st.i], done = pick != null;
  const cls = k => (done ? (k === q.answer ? 'right' : k === pick ? 'wrong' : 'dim') : '');
  const crate = k => `<button class="dk-pick ${q.lanes[k]} ${cls(k)}" data-pick="${k}"${done ? ' disabled' : ''}><kbd>${k + 1}</kbd><b>${esc(q.options[k])}</b><span>${WHO[q.lanes[k]]}</span></button>`;
  const say = q.answer === 2 ? 'Both can start at the same time.' : `"${q.labels[q.answer]}" goes first.`;
  return `<div class="cr-prog">${qs.map((_, k) => `<i class="${k < st.i ? (st.picks[k] === qs[k].answer ? 'ok' : 'no') : k === st.i ? 'now' : ''}"></i>`).join('')}</div>
    <div class="cr-tag">First Crate ${st.i + 1} of ${qs.length} · ${esc(q.company)}</div><h3 class="dk-dh">${esc(q.job)}</h3>
    <div class="dk-one">${factsHTML([{ who: q.who, says: q.says }], 'What they told you')}</div>
    <p class="dk-dq">Both crates sail on this voyage. Which one goes first?</p>
    <div class="dk-pair">${crate(0)}${crate(1)}</div><button class="dk-both ${cls(2)}" data-pick="2"${done ? ' disabled' : ''}><kbd>3</kbd><b>${esc(q.options[2])}</b></button>
    ${done ? `<div class="sd-because dk-because ${pick === q.answer ? 'ok' : 'no'}" role="status"><b>${pick === q.answer ? 'Right.' : 'Not this time.'}</b> ${esc(say)} ${q.kind === 'harm' || q.kind === 'redo' ? 'The other way round: ' : ''}${esc(q.why)}</div>` : ''}
    <div class="dk-foot">${done ? `<button class="btn" id="dkNext">${st.i + 1 < qs.length ? 'Next' : 'See how you did'}</button>` : ''}<button class="btn ghost sm" data-back>Leave</button></div>`;
}
function bindDrill(C, pane) {
  const st = C.docks, qs = drillSet(st.seed);
  const ag = $('[data-again]', pane); if (ag) ag.onclick = () => { sfx('paper'); C.docks = newDrill(); redraw(C, '[data-pick="0"]', true); };
  const bk = $('[data-back]', pane); if (bk) bk.onclick = () => { C.docks = { view: 'menu' }; redraw(C, null, true); };
  if (st.out) return;
  const choose = k => { if (st.picks[st.i] != null || !(k >= 0 && k <= 2)) return; st.picks[st.i] = k; sfx(k === qs[st.i].answer ? 'success' : 'fail'); redraw(C, '#dkNext'); };
  const next = () => {
    if (st.picks[st.i] == null) return;
    sfx('paper');
    if (st.i + 1 < qs.length) { st.i++; redraw(C, '[data-pick="0"]', true); return; }
    st.out = finishDrill(st.seed, st.picks, Math.round((Date.now() - st.t0) / 1000)); syncSoon(); bus.emit('docks:progress', {});
    if (st.out.right === qs.length) fx('confetti');
    redraw(C, '[data-again]', true);
  };
  $$('[data-pick]', pane).forEach(b => b.onclick = () => choose(+b.dataset.pick));
  const nx = $('#dkNext', pane); if (nx) nx.onclick = next;
  // Keys: 1, 2 or 3, then Enter for the next one.
  pane.onkeydown = e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[1-3]$/.test(e.key)) { e.preventDefault(); choose(+e.key - 1); }
    else if (e.key === 'Enter' && st.picks[st.i] != null && document.activeElement?.id !== 'dkNext') { e.preventDefault(); next(); }
  };
}

// Test hook: the page tests fix a seed and read a plan that works from here (the answers are in the page code anyway).
if (typeof window !== 'undefined') window.__docks = { PUZZLES, puzzleById, drillSet, makeVoyage, bestPlan, mustSail, seed: 0,
  // what a careful player would do now with the voyage on screen (cut: which way to cut the big crate, or null)
  good() { const st = window.__round?.docks; if (!st || !st.v) return null; const cut = canCut(st) ? st.v.big.need : null, v = cut == null ? st.v : wellCut(st.v), fixed = under(st); return { cut, bins: Object.fromEntries(v.crates.map(c => [c.id, fixed.includes(c.id) ? 'now' : c.bin === 'opt' ? 'later' : c.bin])), order: [...fixed, ...bestPlan(v, { from: st.at }).order] }; } };
