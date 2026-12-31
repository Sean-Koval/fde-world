// Blueprint Works' sheet (opened inside the Drafting Hall or from the Test Rig, bus 'hud:works'): pick a brief, lay out
// a system on the drafting board, run traffic through it and see where it breaks; or play Find the Break.
// Logic lives in core/works.js.
import './career.css';
import './tower.css';
import './yard.css';
import './works.css';
import { worksLab, bindLoad } from './side-learning.js';
import { bus } from '../bus.js';
import { esc } from '../core/text.js';
import { syncSoon } from '../core/team.js';
import { PARTS, BRIEFS, LEVELS, PATH_N, SIDE_N, BREAK_N, BREAK_CLEAR, WORKS, loadWorks, partById, briefById, briefNow, reqChips, emptyDesign,
  cleanDesign, refDesign, latencyOf, costOf, simulate, finishDraft, starsOf, levelOpen, briefOpen, worksLine, breakCase, judgeBreak, breakFixes, dayWith,
  finishBreaks, newSeed, napkinCase, isDefended, traceOf, sinceLast, WEAK, keepDrawing, lastDrawing } from '../core/works.js';
import { todaysJob, finishJob, jobOf, jobsDone, weekOf, changedBrief, solve } from '../core/works-daily.js';
import { hasReview } from '../core/worksreview.js';
import { openReview, leaveReview, reviewHTML, bindReview, reviewStars, reviewTalk, numbersHTML, dialHTML, bindDial } from './worksreview.js';
import { $, $$, sfx, fx, specFor, portraitURL } from './dom.js';
import { boardHTML as drawBoard, placePart, bindDrag, flyPackets } from './board.js';
import { SET } from '../core/settings.js';
import { icon } from '../ui/ui.js';

const TITLE = 'Blueprint Works';
// Test hook: the page tests read designs and answers from here (they are in the page code anyway).
if (typeof window !== 'undefined') window.__works = { simulate, refDesign, briefById, breakCase, breakFixes, cleanDesign, todaysJob, changedBrief, solve };

const finePointer = () => { try { return matchMedia('(pointer: fine)').matches; } catch (e) { return true; } };
const calm = () => !!(SET.reducedMotion || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches));
const starRow = (n, max = 3) => `<span class="yd-stars" aria-label="${n} of ${max} stars">${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(Math.max(0, max - n))}</span>`;
const secs = ms => ms > 0 && ms < 50 ? 'under 0.1 s' : ms >= 60000 ? (ms >= 3600000 ? 'an hour' : 'minutes') : `${(ms / 1000).toFixed(1)} s`;

export function openWorks(C, p = {}) {
  loadWorks();
  if (p && p.game === 'napkin') { openNapkin(C); return; }
  // From the easel by the hall door: today's commission, unless a drawing is still on the board.
  if (p && p.game === 'today' && !busyDraft(C.works)) C.works = newToday();
  // From a table outside: that level's briefs, unless a drawing is still on the board.
  if (p && p.level) { C.worksLevel = p.level; if (!busyDraft(C.works)) C.works = null; }
  if (p && p.game === 'breaks' && !(C.works && C.works.game === 'breaks' && !C.works.out)) C.works = newBreaks();
  const st = C.works;
  stopTimers(st);
  const wide = (bind, cls) => pane => { pane.classList.add('yd-pane', 'wk-pane'); if (cls) pane.classList.add(cls); bind(pane); };
  if (st && st.game === 'draft') {
    const [html, bind] = st.out ? [resultHTML(st), bindResult] : st.rv ? [reviewHTML(st, REVIEW_UI), (c, pane) => bindReview(c, pane, REVIEW_UI)] : [draftHTML(st), bindDraft];
    C.openSheet('works', TITLE, html, wide(pane => bind(C, pane), 'wk-atable')); return;
  }
  if (st && st.game === 'breaks') { C.openSheet('works', TITLE, breaksHTML(st), wide(pane => bindBreaks(C, pane), 'wk-atable')); return; }
  C.openSheet('works', TITLE, menuHTML(), wide(pane => bindMenu(C, pane), 'wk-atable'));
}
function stopTimers(st) { if (st && st.timers) { st.timers.forEach(t => clearTimeout(t)); st.timers = []; } }
const later = (st, ms, f) => { st.timers = st.timers || []; st.timers.push(setTimeout(f, ms)); };
const boardHTML = (d, o = {}) => drawBoard(d, { byId: partById, ...o });
function place(st, id, key) { const r = placePart(st.design, partById(id), key); st.msg = r.msg; if (r.ok) st.sel = null; return r.ok; }
// Every change redraws the sheet; put keyboard focus back on what was just used. A new brief starts at its top (fresh).
function redraw(C, sel, fresh) {
  const old = $('#round .rd-sheet .pane'), top = old && !fresh ? old.scrollTop : 0;
  openWorks(C);
  const p = $('#round .rd-sheet .pane'); if (p) p.scrollTop = top;
  const el = p && sel ? $(sel, p) : null;
  if (el) try { el.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
}

// Scroll the pane just far enough to show what came up.
const bring = sel => { const el = $('#round .rd-sheet ' + sel); if (el) try { el.scrollIntoView({ block: 'nearest' }); } catch (e) { /* ignore */ } };
// 1 to 4 pick from a numbered list.
const keys = (pane, sel) => { pane.onkeydown = e => { if (e.ctrlKey || e.metaKey || e.altKey || !/^[1-4]$/.test(e.key)) return; const el = $$(sel, pane)[+e.key - 1]; if (el) { e.preventDefault(); e.stopPropagation(); el.click(); } }; };
const REVIEW_UI = { calm, keys, boardHTML, redraw: (...a) => redraw(...a), open: c => openWorks(c) };

/* ---------- menu ---------- */
// What to do next: the first open brief that isn't good for the next level yet, then any short of three stars.
const nextUp = () => { const open = BRIEFS.filter(b => briefOpen(b.id)); return open.find(b => starsOf(b.id) < 2) || open.find(b => starsOf(b.id) < 3) || null; };
const DAY = d => ['S', 'M', 'T', 'W', 'T', 'F', 'S'][new Date(d + 'T12:00:00').getDay()];
const STAMP = ['no stamp', 'bronze stamp', 'silver stamp', 'gold stamp'];
function weekHTML() {
  return `<div class="wk-week" role="img" aria-label="Your last seven days: ${weekOf().map(d => STAMP[d.stars]).join(', ')}">${weekOf().map(d => `<span class="wk-day s${d.stars}${d.now ? ' now' : ''}"><i></i>${DAY(d.day)}</span>`).join('')}</div>`;
}
function todayHTML() {
  const j = todaysJob(), v = jobOf(), n = jobsDone(), got = v ? v.stars : 0, who = j.notes.map(x => x.who);
  return `<div class="cr-card wk-today"><div class="cr-tag">Today's commission · one run, no review</div>
      <div class="wk-btitle">${esc(j.company)}</div>
      <p class="sm" style="margin:4px 0">${esc(j.title)}. ${esc(who[0])} and ${esc(who[1][0].toLowerCase() + who[1].slice(1))} have each changed something since the brief was written. Draw it and run it. There's a new one every day.</p>
      ${weekHTML()}
      <div class="row"><button class="btn${nextUp() ? ' ghost' : ''} sm" data-today>${got === 3 ? 'Draw it again' : got ? 'Go for a better stamp' : v ? 'Try it again' : 'Draw it'}</button><span class="mute sm">${got ? `Today: ${STAMP[got]}. ` : ''}${n ? `${n} day${n === 1 ? '' : 's'} stamped so far` : 'Gold for the first run, with nothing spare'}</span></div></div>`;
}
function menuHTML() {
  const nx = nextUp(), b = WORKS.breaks, begun = BRIEFS.some(x => WORKS.briefs[x.id]?.tries) || jobsDone() > 0;
  const levels = LEVELS.map(L => {
    const open = levelOpen(L.n), bs = BRIEFS.filter(b => b.level === L.n), got = bs.reduce((t, b) => t + starsOf(b.id), 0);
    const rows = bs.map(b => `<button class="wk-brief" data-brief="${b.id}"${open ? '' : ' disabled'}><span class="wk-bt"><b>${esc(b.company)}</b><span class="sm">${esc(b.title)}</span></span>${isDefended(b.id) ? '<span class="wk-flag def">defended</span>' : ''}${b.curve ? '<span class="wk-flag">curveball</span>' : ''}${starRow(starsOf(b.id))}</button>`).join('');
    return `<div class="cr-card wk-level${open ? '' : ' locked'}" data-level="${L.n}"><div class="wk-lh"><span class="cr-tag">Level ${L.n} · ${esc(L.name)}</span><span class="mute sm">${open ? `${got} of ${bs.length * 3} stars` : `${icon('lock')}Locked`}</span></div>
      <p class="sm mute" style="margin:2px 0 6px">${open ? esc(L.blurb) : `Earn two stars on two level ${L.n - 1} briefs to open it.`}</p>${open ? `<div class="wk-briefs">${rows}</div>` : `<div class="wk-briefs shut">${rows}</div>`}</div>`;
  }).join('');
  const st = nx && starsOf(nx.id), next = nx ? `<div class="cr-card sug wk-next"><div class="cr-tag">${begun ? 'Next up' : 'Start here'} · three questions, then a run</div><div class="wk-btitle">${esc(nx.company)}: ${esc(nx.title)}</div>
      <p class="sm" style="margin:4px 0">${esc(nx.what)}</p>
      <div class="row"><button class="btn" data-start="${nx.id}">${st ? 'Go for three stars' : 'Start drawing'}</button>${st ? starRow(st) : ''}</div></div>`
    : `<div class="cr-card sug wk-next"><div class="cr-tag">Every brief defended</div><p class="sm" style="margin:4px 0">All ${BRIEFS.length * 3} stars are yours. A new commission still comes in every day.</p></div>`;
  return `<div class="wk-table wk-menu"><div>${next}${todayHTML()}
      <div class="cr-card"><div class="cr-tag">Quick practice</div>
        <div class="wk-quick"><div><b>Find the Break</b><span class="sm mute">Four designs, one flaw each${b.tries ? `. Best ${b.best} of ${BREAK_N}` : ''}</span></div><button class="btn ghost sm" data-game="breaks">Start</button></div>
        <div class="wk-quick"><div><b>Napkin math</b><span class="sm mute">Price a month, or a wait, in your head</span></div><button class="btn ghost sm" data-game="napkin">Start</button></div></div></div>
    <div><details class="wk-howto"${begun ? '' : ' open'}><summary>How a brief works</summary>
      <ol class="wk-how sm"><li><b>Draw it.</b> Lay parts on the request path, in order, and on the watch rail. Requests run through it while you work.</li><li><b>Defend it.</b> Three people ask about your drawing, and you answer in your own words. Keep a part only if you can say why.</li><li><b>Run it.</b> A spike, a trick, a slow model, the bill. Each break shows where it failed and why.</li></ol>
      <p class="sm mute" style="margin:4px 0">One star if it holds, one if nothing on it is spare, one if you defended it. On a second go, answers they accepted still stand. Every company is fictional. Defended designs count toward System design on your skill map; the rest is practice.</p></details>
    ${levels}</div></div>`;
}
function bindMenu(C, pane) {
  $$('[data-brief], [data-start]', pane).forEach(b => b.onclick = () => { const id = b.dataset.brief || b.dataset.start; if (!briefOpen(id)) return; sfx('paper'); C.works = newDraft(id); redraw(C, '[data-part]', true); });
  const t = $('[data-today]', pane); if (t) t.onclick = () => { sfx('paper'); C.works = newToday(); redraw(C, '[data-part]', true); };
  const g = $('[data-game="breaks"]', pane); if (g) g.onclick = () => { sfx('door'); C.works = newBreaks(); redraw(C, '[data-pick]', true); };
  const n = $('[data-game="napkin"]', pane); if (n) n.onclick = () => { sfx('paper'); openNapkin(C, newSeed(), true); };
  if (C.worksLevel) { const L = $(`[data-level="${C.worksLevel}"]`, pane); C.worksLevel = null;
    // After the sheet has put focus on its Close button.
    if (L) { L.classList.add('from'); setTimeout(() => { if (!L.isConnected) return; L.scrollIntoView({ block: 'center' }); $('.wk-brief:not(:disabled)', L)?.focus({ preventScroll: true }); }, 0); }
  }
}

/* ---------- Draft and Test ---------- */
// The brief on the table: one of the fourteen, or today's commission built on one of them (st.id is then that one).
const briefOf = st => st.job || briefById(st.id);
const newDraft = id => ({ game: 'draft', id, design: emptyDesign(), sel: null, curved: false, curveNow: false, msg: '', out: null, tries: 0 });
const newToday = () => { const job = todaysJob(); return { ...newDraft(job.was), job }; };
const busyDraft = w => !!w && w.game === 'draft' && !w.out && placedCount(w.design) > 0;
const placedCount = d => d.path.filter(Boolean).length + d.side.filter(Boolean).length;
const isPlaced = (d, id) => d.path.includes(id) || d.side.includes(id);

function meterHTML(B, d) {
  const out = [];
  if (B.latency) {
    const L = latencyOf(B, d), k = Math.min(1, L.ms / B.latency), over = L.ms > B.latency;
    out.push(`<div class="wk-meter${over ? ' over' : ''}"><span class="wk-ml">Live p95</span><span class="wk-bar"><i style="width:${Math.round(Math.min(1, k) * 100)}%"></i></span><span class="wk-mv">${secs(L.ms)} / ${secs(B.latency)}</span></div>`);
  }
  if (B.maxCost != null) {
    const Cc = costOf(B, d), over = Cc.cents > B.maxCost;
    out.push(`<div class="wk-meter${over ? ' over' : ''}"><span class="wk-ml">Cost</span><span class="wk-bar"><i style="width:${Math.round(Math.min(1, Cc.cents / B.maxCost) * 100)}%"></i></span><span class="wk-mv">${Cc.cents.toFixed(2)} / ${B.maxCost.toFixed(2)} cents</span></div>`);
  }
  return out.length ? `<div class="wk-meters">${out.join('')}</div>` : '';
}
// Where the time and the money go, part by part: the longest first, with the live target or the cap marked on the bar.
const twoFigures = v => { const e = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, v))) - 1); return (Math.round(v / e) * e).toLocaleString('en-US'); };
function spendBar(rows, total, cap, say) {
  const max = Math.max(total, cap || 0) || 1, top = rows.filter(r => r.v > 0), hue = r => `wk-c-${partById(r.id).color}`;
  return `<div class="wk-sbar">${top.map(r => `<i class="${hue(r)}" style="width:${(r.v / max * 100).toFixed(2)}%"></i>`).join('')}${cap ? `<b style="left:${(cap / max * 100).toFixed(2)}%"></b>` : ''}</div>
    <p class="wk-slist">${top.slice(0, 4).map(r => `<span><i class="${hue(r)}"></i>${esc(partById(r.id).name)} ${say(r.v)}</span>`).join('')}${top.length > 4 ? `<span>${top.length - 4} more</span>` : ''}</p>`;
}
function spendHTML(B, d) {
  const L = latencyOf(B, d), K = costOf(B, d), n = B.napkin, month = n ? (n.per === 'day' ? n.n * 30 : n.n) * K.cents / 100 : 0;
  // Minutes or an hour of waiting has its own event: a bar of it says nothing.
  const time = B.latency && L.ms && L.ms < 60000 ? `<div class="wk-spend"><div class="wk-sh"><span>Where the time goes</span><span class="${L.ms > B.latency ? 'over' : ''}">${secs(L.ms)} of ${secs(B.latency)} at p95</span></div>${spendBar(L.steps.map(x => ({ id: x.id, v: x.ms })), L.ms, B.latency, v => (v < 100 ? `${v} ms` : secs(v)))}</div>` : '';
  const money = K.cents ? `<div class="wk-spend"><div class="wk-sh"><span>Where the money goes</span><span class="${B.maxCost != null && K.cents > B.maxCost ? 'over' : ''}">${K.cents.toFixed(2)}${B.maxCost != null ? ` of ${B.maxCost.toFixed(2)}` : ''} cents a request</span></div>${spendBar(K.lines.map(x => ({ id: x.id, v: x.cents })), K.cents, B.maxCost, v => v.toFixed(2))}${month ? `<p class="mute sm">About $${twoFigures(month)} a month at their usual volume.</p>` : ''}</div>` : '';
  return time + money;
}
function briefHTML(b, st) {
  const B = briefNow(b, st.curved), base = new Set(reqChips(st.job ? briefById(st.id) : b)), chips = reqChips(B);
  const curve = st.job ? st.job.notes.map(x => `<div class="wk-curve"><b>${esc(x.who)}:</b> "${esc(x.says)}"</div>`).join('')
    : st.curved && b.curve ? `<div class="wk-curve${st.curveNow ? ' now' : ''}" role="status"><b>${esc(b.curve.from)}:</b> "${esc(b.curve.says)}"</div>` : '';
  return `<div class="cr-card wk-bcard"><div class="cr-tag">${st.job ? 'Today\'s commission' : `Level ${b.level}`} · ${esc(b.company)}</div>
    <div class="wk-btitle">${esc(b.title)}</div>
    <p class="sm" style="margin:4px 0">${esc(b.what)} <span class="mute">${esc(b.volume)}</span></p>
    <div class="wk-reqs">${chips.map(c => `<span class="wk-req${base.has(c) ? '' : ' new'}">${esc(c)}</span>`).join('')}</div>${st.job || !hasReview(st.id) ? '' : numbersHTML(st.id)}${curve}${st.job && hasReview(st.id) ? `<details class="wk-more"><summary>Their numbers</summary>${numbersHTML(st.id)}</details>` : ''}</div>`;
}
function draftHTML(st) {
  const b = briefOf(st), d = st.design, B = briefNow(b, st.curved);
  const pal = lane => PARTS.filter(p => p.lane === lane).map(p => `<button class="wk-chip wk-c-${p.color}${st.sel === p.id ? ' sel' : ''}${isPlaced(d, p.id) ? ' used' : ''}" data-part="${p.id}" aria-pressed="${st.sel === p.id}"${isPlaced(d, p.id) ? ' disabled' : ''}><b>${esc(p.short)}</b><span>${esc(p.name)}</span></button>`).join('');
  const sp = st.sel && partById(st.sel);
  const does = st.curveNow && b.curve ? `<p class="sm wk-does wk-msg"><b>New requirement from ${esc(b.curve.from)}.</b> ${esc(b.curve.says)} Check your design against it.</p>` : st.msg ? `<p class="sm wk-does wk-msg">${esc(st.msg)}</p>` : sp ? `<p class="sm wk-does"><b>${esc(sp.name)}:</b> ${esc(sp.does)} <span class="mute">Click a ${sp.lane === 'path' ? 'path' : 'rail'} slot, or the part again for the next free one.</span></p>`
    : `<p class="sm wk-does mute">${placedCount(d) ? `Click a placed part to move it${finePointer() ? ', or drag it. Delete takes it off' : ''}.` : `Pick a part, then click a slot${finePointer() ? '. Or drag it onto the board' : ''}.`}</p>`;
  const last = st.prev && st.prev.length ? `<div class="wk-last"><b>The last run broke on</b>${st.prev.map(w => `<span>${esc(WEAK[w].name)}</span>`).join('')}</div>` : '';
  // The first brief a player ever opens: how to go about it, from the person who runs the hall.
  const first = !st.job && !st.prev && !BRIEFS.some(x => WORKS.briefs[x.id]?.tries) ? `<div class="wk-wren"><img class="por" src="${portraitURL(specFor({ id: 'works' }, 'works-wren', 'Chief draftsperson'), 'happy', 'Wren', 'works-wren')}" alt=""><p class="sm"><b>Wren:</b> The blue tags on the brief are promises. For each one, ask what goes wrong if nobody keeps it, then find the part that does. Rest your mouse on a part to see what it's for.</p></div>` : '';
  const n = placedCount(d), promises = reqChips(B).length;
  const back = !n && !st.job && lastDrawing(st.id) ? '<div class="wk-putback"><span class="sm">Your last drawing for them is in the drawer.</span><button class="btn ghost sm" data-putback>Put it back</button></div>' : '';
  // On a wide screen the drawing stays put on the left and the parts are beside it.
  return `<div class="wk-table wk-draft"><div>${briefHTML(b, st)}
    ${boardHTML(d, { sel: st.sel })}
    ${dialHTML(st)}
    ${meterHTML(B, d)}</div>
    <div>${first}${last}${back}<div id="wkDoes">${does}</div>
    <div class="wk-pal"><div class="wk-pcap">Path parts</div><div class="wk-chips">${pal('path')}</div><div class="wk-pcap">Rail parts</div><div class="wk-chips">${pal('side')}</div></div>
    <div class="row" style="margin-top:10px"><button class="btn" id="wkRun"${placedCount(d) ? '' : ' disabled'}>${st.job ? 'Run the day' : 'Take it to review'}</button><button class="btn ghost sm" data-clear${placedCount(d) ? '' : ' disabled'}>Clear the board</button><button class="btn ghost sm" data-back>Back to briefs</button></div>
    <p class="mute sm">${n ? `${n} part${n === 1 ? '' : 's'} down, ${promises} promise${promises === 1 ? '' : 's'} to keep. ` : ''}${st.job ? 'Nobody to convince today. It has to hold, with nothing on it that could come off. Gold if that\'s your first run.' : 'Three people from the customer ask about it before traffic runs. Leave out what you can\'t explain.'}</p>
    ${worksLab}</div></div>`;
}
function afterChange(C, st, sel) {
  const b = briefOf(st);
  st.curveNow = false;
  if (!st.job) keepDrawing(st.id, st.design);
  if (b.curve && !st.curved && placedCount(st.design) >= b.curve.at) { st.curved = true; st.curveNow = true; sfx('alert'); }
  redraw(C, sel);
}
function bindDraft(C, pane) {
  const st = C.works, b = briefOf(st);
  bindLoad(pane, briefNow(b, st.curved), st.design);
  // A second press on the picked part puts it in the next free slot after the parts already down.
  const nextFree = (id) => { const lane = partById(id).lane, arr = st.design[lane]; let last = -1; arr.forEach((x, i) => { if (x) last = i; }); let i = arr.indexOf(null, last + 1); if (i < 0) i = arr.lastIndexOf(null); return i < 0 ? null : `${lane === 'path' ? 'p' : 's'}${i}`; };
  const selPart = (id) => { if (isPlaced(st.design, id)) return; if (st.sel === id) { const k = nextFree(id); if (k) { tapSlot(k); return; } } st.sel = st.sel === id ? null : id; st.msg = ''; sfx('click'); redraw(C, `[data-part="${id}"]`); };
  const tapSlot = (key) => {
    const lane = key[0] === 'p' ? 'path' : 'side', i = +key.slice(1), arr = lane === 'path' ? st.design.path : st.design.side;
    if (st.sel) { if (place(st, st.sel, key)) { sfx('stamp'); afterChange(C, st, `[data-slot="${key}"]`); } else { sfx('fail'); redraw(C, `[data-slot="${key}"]`); } return; }
    if (arr[i]) { st.sel = arr[i]; arr[i] = null; st.msg = ''; sfx('paper'); redraw(C, `[data-slot="${key}"]`); }
  };
  // Resting the mouse on a part, in the list or on the drawing, says what it does, in the line above the parts.
  const line = $('#wkDoes', pane), was = line.innerHTML;
  $$('[data-part], [data-part-id]', pane).forEach(el => {
    const p = partById(el.dataset.part || el.dataset.partId); if (!p) return;
    el.onpointerenter = e => { if (e.pointerType === 'mouse' && !st.sel) line.innerHTML = `<p class="sm wk-does"><b>${esc(p.name)}:</b> ${esc(p.does)}</p>`; };
    el.onpointerleave = () => { if (line.isConnected) line.innerHTML = was; };
  });
  $$('[data-part]', pane).forEach(el => el.onclick = () => { if (el.dataset.dragged) { delete el.dataset.dragged; return; } selPart(el.dataset.part); });
  $$('[data-slot]', pane).forEach(el => el.onclick = () => { if (el.dataset.dragged) { delete el.dataset.dragged; return; } tapSlot(el.dataset.slot); });
  // Delete or Backspace on a placed part sends it back to the parts.
  $$('[data-slot]', pane).forEach(el => el.onkeydown = (e) => {
    if ((e.key === 'Delete' || e.key === 'Backspace') && el.dataset.partId) { e.preventDefault(); const k = el.dataset.slot, arr = k[0] === 'p' ? st.design.path : st.design.side; arr[+k.slice(1)] = null; sfx('paper'); redraw(C, `[data-slot="${k}"]`); }
  });
  bindDrag(pane, {
    byId: partById,
    from: (el) => el.dataset.part ? (isPlaced(st.design, el.dataset.part) ? null : el.dataset.part) : el.dataset.partId || null,
    drop: (id, el, src) => {
      if (el && el.dataset.slot) { if (place(st, id, el.dataset.slot)) { sfx('stamp'); afterChange(C, st, `[data-slot="${el.dataset.slot}"]`); } else { sfx('fail'); redraw(C); } return; }
      if (src.dataset.slot) { const k = src.dataset.slot, arr = k[0] === 'p' ? st.design.path : st.design.side; arr[+k.slice(1)] = null; sfx('paper'); redraw(C); }
    },
  });
  if (hasReview(st.id)) bindDial(st, pane, calm());
  const pb = $('[data-putback]', pane); if (pb) pb.onclick = () => { st.design = lastDrawing(st.id); st.sel = null; st.msg = ''; sfx('paper'); afterChange(C, st, '#wkRun'); };
  const cl = $('[data-clear]', pane); if (cl) cl.onclick = () => { st.design = emptyDesign(); st.sel = null; st.msg = ''; sfx('paper'); redraw(C, '[data-part]'); };
  const bk = $('[data-back]', pane); if (bk) bk.onclick = () => { C.works = null; redraw(C, null, true); };
  const run = $('#wkRun', pane);
  if (run) run.onclick = () => {
    if (!placedCount(st.design) || st.out) return;
    // The curveball always lands before the first run, if it hasn't already.
    if (b.curve && !st.curved) { st.curved = true; st.curveNow = true; sfx('alert'); redraw(C, '#wkRun'); return; }
    if (st.job) { st.out = finishJob(st.job, st.design); st.tries++; st.step = 0; syncSoon(); bus.emit('works:progress', {}); sfx('whoosh'); redraw(C, null, true); return; }
    if (hasReview(st.id)) { openReview(st); sfx('door'); redraw(C, finePointer() ? '#rvA' : '#rvBack', true); return; }
    st.out = finishDraft(st.id, st.design, st.curved); st.tries++; st.step = 0; syncSoon(); bus.emit('works:progress', {});
    sfx('whoosh'); openWorks(C);
  };
}
/* ---------- the traffic run ---------- */
// How far requests got: the parts they passed, and the one that gave way. When nothing on the path did, the line ran to
// the end and the gap showed there.
function traceHTML(d, x) {
  const t = traceOf(d, x), m = (id, cls = '') => { const p = partById(id); return `<span class="wk-mini wk-c-${p.color}${cls}">${esc(p.short)}</span>`; };
  return `<div class="wk-trace" role="img" aria-label="${t.stop ? `Failed at ${esc(partById(t.stop).name)}` : 'Failed at the end of the line'}"><span class="wk-mini in">USERS</span>${t.passed.map(id => m(id)).join('')}${t.stop ? m(t.stop, ' stop') : '<span class="wk-mini out stop">DONE</span>'}</div>`;
}
const listOf = ws => ws.map(w => WEAK[w].name).join(', ');
function resultHTML(st) {
  const b = briefOf(st), o = st.out, B = o.brief, shown = calm() ? o.events.length : st.step, done = shown >= o.events.length;
  const held = o.events.filter(e => e.held).length, taught = new Set(), job = o.job;
  const evs = o.events.map((e, i) => `<div class="wk-ev${i < shown ? ' on' : ''}${done ? ' set' : ''} ${e.held ? 'ok' : 'no'}" data-ev="${i}">
      <div class="wk-evh"><span class="wk-evn">${i + 1}</span><b>${esc(e.name)}</b>${done && !e.held ? `<button class="wk-again" data-replay="${i}">Watch it again</button>` : ''}<span class="wk-stamp">${e.held ? 'Holds' : 'Breaks'}</span></div>
      <p class="sm mute wk-what">${esc(e.what)}</p>
      ${e.breaks.map(x => { const first = !taught.has(x.w); taught.add(x.w); return `<div class="wk-hit">${traceHTML(st.design, x)}<p class="sm"><b>${esc(x.name)}.</b> ${esc(x.text)}</p>${done && first && x.w !== o.weak[0] ? `<p class="sm wk-lesson">${esc(x.lesson)}</p>` : ''}</div>`; }).join('')}</div>`).join('');
  const nextB = st.job ? null : BRIEFS[BRIEFS.indexOf(b) + 1];
  const spare = job && job.spare.length ? `<p class="sm"><b>Could come off:</b> ${job.spare.map(id => esc(partById(id).name)).join(', ')}. The day goes the same without ${job.spare.length === 1 ? 'it' : 'any one of them'}, and every part costs time or money.</p>`
    : o.extra.length && !o.review && !job ? `<p class="mute sm">Not needed for this brief: ${o.extra.map(id => esc(partById(id).name)).join(', ')}. Every part costs time or money.</p>` : '';
  const ref = st.showRef ? (st.job ? st.job.answer : refDesign(b)) : null;
  const reveal = ref ? `<div class="cr-card"><div class="cr-tag">A design that holds</div>${boardHTML(ref, { mode: 'view' })}<p class="mute sm">Not the only one. Compare the order of your path with this one.</p></div>` : '';
  const s = st.prev && sinceLast(st.prev, o.weak), since = s ? `<div class="wk-since">${s.fixed.length ? `<span class="ok"><b>Fixed since last time</b> ${esc(listOf(s.fixed))}</span>` : ''}${s.still.length ? `<span class="no"><b>Still there</b> ${esc(listOf(s.still))}</span>` : ''}${s.fresh.length ? `<span class="no"><b>New this time</b> ${esc(listOf(s.fresh))}</span>` : ''}</div>` : '';
  const firstW = o.weak[0], fix = firstW ? `<div class="wk-first"><b>Fix this first: ${esc(WEAK[firstW].name)}</b><p class="sm">${esc(WEAK[firstW].lesson)}</p></div>` : '';
  const title = job ? (o.stars === 3 ? 'Gold stamp' : o.stars === 2 ? 'Silver stamp' : o.stars === 1 ? 'Bronze stamp' : 'No stamp yet')
    : o.stars === 3 ? (o.review ? 'Defended' : 'It holds') : o.stars === 2 ? 'Nearly' : o.review && o.review.holds ? 'It holds, so far' : 'Back to the board';
  const jobLine = job ? `<p class="sm">${!job.held ? 'It has to hold through the whole day first.' : o.stars === 3 ? 'Right on the first run, with nothing spare.' : o.stars === 2 ? `Nothing spare on it, on run ${job.runs}. Gold is for the first run.` : 'It holds. A leaner drawing earns silver.'}${job.fresh ? ` That's ${job.total} day${job.total === 1 ? '' : 's'} stamped.` : ''}</p>${job.held ? weekHTML() : ''}` : '';
  const canSee = o.stars < 3 && !(o.review && o.review.holds) && !(job && job.held) && st.tries >= 2 && !st.showRef;
  const good = job ? o.stars >= 2 : o.stars === 3, go = nextB && briefOpen(nextB.id) && o.stars >= 2;
  const summary = done ? `<div class="cr-card yd-res ${good ? 'ok' : ''} wk-sum"><div class="cr-title">${title}: ${held} of ${o.events.length} events held</div>
      ${job ? '' : `<div class="yd-sum">${starRow(o.stars)}<span class="sm">${o.stars} of 3 stars${o.best && !o.first ? ' · <b>new best</b>' : ''}</span></div>`}
      ${since}${fix}${o.review ? reviewStars(o) : ''}${jobLine}
      ${!o.weak.length && !o.review && !job ? '<p class="sm">Every event held. That is a design you could defend in a review.</p>' : ''}${spare}
      <div class="row" style="margin-top:12px"><button class="btn${go || (job && good) ? ' ghost' : ''}" data-edit>${good ? 'Edit the design' : 'Fix the design'}</button>${nextB && briefOpen(nextB.id) ? `<button class="btn${go ? '' : ' ghost sm'}" data-next="${nextB.id}">Next brief</button>` : ''}${canSee ? '<button class="btn ghost sm" data-ref>Show a design that holds</button>' : ''}<button class="btn ${job && good ? '' : 'ghost sm'}" data-back>Back to briefs</button></div></div>` : '';
  const skip = done ? '' : '<div class="row" style="margin-top:10px"><button class="btn ghost sm" data-skip>Skip to the result</button></div>';
  const chips = `<div class="wk-reqs">${reqChips(briefNow(b, st.curved)).map(c => `<span class="wk-req">${esc(c)}</span>`).join('')}</div>`;
  return `<div class="wk-table wk-out2"><div><div class="cr-card wk-bcard"><div class="cr-tag">${st.job ? 'Today\'s commission' : 'Traffic run'} · ${esc(b.company)}</div><div class="wk-btitle">${esc(b.title)}</div>${chips}</div>
    <div class="wk-runwrap">${boardHTML(st.design, { mode: 'view' })}<div class="wk-fly" aria-hidden="true"></div></div>
    <p class="mute sm wk-key">${done ? (o.weak.length ? 'A red number marks where that event broke the line.' : 'Every event went through.') : 'The day is running.'}</p>${done ? spendHTML(B, st.design) : meterHTML(B, st.design)}</div>
    <div>${summary}<div class="wk-evs" aria-live="polite">${evs}</div>${skip}${reveal}${done && o.review ? reviewTalk(st, o) : ''}</div></div>`;
}
// Number the parts that gave way, with the event that broke them.
function markBoard(pane, o, upto) {
  $$('.wk-bads', pane).forEach(x => x.remove());
  const at = new Map();
  o.events.slice(0, upto).forEach((e, i) => e.breaks.forEach(x => { const el = spotFor(pane, x.at); if (el) at.set(el, [...new Set([...(at.get(el) || []), i + 1])]); }));
  $$('.wk-runwrap .wk-bad', pane).forEach(x => x.classList.remove('wk-bad'));
  for (const [el, ns] of at) { el.classList.add('wk-bad'); const t = document.createElement('span'); t.className = 'wk-bads'; t.setAttribute('aria-hidden', 'true'); t.innerHTML = ns.slice(0, ns.length > 3 ? 2 : 3).map(k => `<i>${k}</i>`).join('') + (ns.length > 3 ? `<i>+${ns.length - 2}</i>` : ''); el.appendChild(t); }
  if (upto >= o.events.length && !o.weak.length) { const B = $('.wk-runwrap [data-board]', pane); if (B) B.classList.add('wk-allok'); }
}
const spotFor = (pane, at) => (at !== 'end' && $(`.wk-runwrap [data-part-id="${at}"]`, pane)) || $('.wk-runwrap [data-end="out"]', pane);
function bindResult(C, pane) {
  const st = C.works, o = st.out;
  const ed = $('[data-edit]', pane); if (ed) ed.onclick = () => { leaveReview(st); st.prev = o.weak.slice(); st.out = null; st.curveNow = false; st.showRef = false; sfx('paper'); redraw(C, '#wkRun', true); };
  const nx = $('[data-next]', pane); if (nx) nx.onclick = () => { sfx('paper'); C.works = newDraft(nx.dataset.next); redraw(C, '[data-part]', true); };
  const rf = $('[data-ref]', pane); if (rf) rf.onclick = () => { st.showRef = true; sfx('paper'); redraw(C); bring('[data-back]'); };
  const bk = $('[data-back]', pane); if (bk) bk.onclick = () => { C.works = null; redraw(C, null, true); };
  const sk = $('[data-skip]', pane); if (sk) sk.onclick = () => { st.step = o.events.length; finishRun(C, st); };
  markBoard(pane, o, calm() ? o.events.length : st.step);
  $$('.wk-ev.no.set', pane).forEach(row => {
    const e = o.events[+row.dataset.ev], look = on => e.breaks.forEach(x => spotFor(pane, x.at)?.classList.toggle('wk-look', on));
    row.onpointerenter = () => look(true); row.onpointerleave = () => look(false);
    const again = $('[data-replay]', row);
    if (again) again.onclick = () => { const el = spotFor(pane, e.breaks[0].at); if (!calm()) flyPackets(pane, e); el.classList.remove('hit'); setTimeout(() => { if (!el.isConnected) return; sfx('fail'); el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 900); }, calm() ? 0 : 380); };
  });
  const n = o.events.length;
  if (calm()) st.step = n;
  if (st.step >= n) return;
  // Step through the events in place: packets run along the path and either reach DONE or stop, red, at the part
  // that failed. The summary is drawn once the last event has run.
  const runStep = (i) => {
    if (!pane.isConnected) return;
    if (i >= n) { st.step = n; finishRun(C, st); return; }
    const e = o.events[i], row = $(`[data-ev="${i}"]`, pane);
    $$('.hit', pane).forEach(s => s.classList.remove('hit'));
    if (row) { row.classList.add('on'); try { row.scrollIntoView({ block: 'nearest' }); } catch (err) { /* ignore */ } }
    flyPackets(pane, e);
    later(st, 400, () => { if (!pane.isConnected) return; sfx(e.held ? 'pop' : 'fail'); if (!e.held) { spotFor(pane, e.breaks[0].at)?.classList.add('hit'); } markBoard(pane, o, i + 1); });
    later(st, 620, () => { st.step = i + 1; runStep(i + 1); });
  };
  later(st, 40, () => runStep(st.step));
}
function finishRun(C, st) {
  const o = st.out;
  stopTimers(st);
  sfx(o.stars === 3 ? 'success' : o.stars === 2 ? 'stamp' : 'fail');
  if (o.stars === 3) fx('confetti');
  openWorks(C);
  const p = $('#round .rd-sheet .pane'), sum = p && $('.wk-sum', p);
  if (p && p.clientWidth > 900) { p.scrollTop = 0; return; }
  if (sum) try { sum.scrollIntoView({ block: 'nearest' }); } catch (e) { /* ignore */ }
}
/* ---------- Find the Break ---------- */
const BREAK_EVENTS = 99;   // mark every event of the day at once
const newBreaks = () => ({ game: 'breaks', seed: newSeed(), i: 0, fixes: [], picks: Array(BREAK_N).fill(null), done: Array(BREAK_N).fill(false), out: null });
function breaksHTML(st) {
  const cs = breakCase(st.seed);
  if (st.out) {
    const o = st.out;
    return `<div class="wk-table wk-break"><div><div class="cr-card yd-res ${o.cleared ? 'ok' : ''}"><div class="cr-title">${o.cleared ? 'Sharp eyes' : 'Not yet'}: ${o.right} of ${o.total} found and fixed</div>
      <div class="mute sm">${o.cleared ? 'You can read a design the way traffic will.' : `${BREAK_CLEAR} of ${BREAK_N} clears it. New designs come up every time.`}</div>
      <div class="row" style="margin-top:12px"><button class="btn" data-again>New designs</button><button class="btn ghost sm" data-back>Back to the works</button></div></div></div>
      <div>${o.res.map(r => `<div class="wk-ev on set ${r.ok ? 'ok' : 'no'}"><div class="wk-evh"><b>${esc(briefById(r.brief).company)}: ${esc(r.name)}</b><span class="wk-stamp">${r.ok ? 'Found and fixed' : r.found ? 'Found, not fixed' : r.fixed ? 'Fixed, not found' : 'Missed'}</span></div><p class="sm">${esc(r.flaw)}</p><p class="sm wk-lesson">${esc(r.lesson)}</p></div>`).join('')}</div></div>`;
  }
  // Two taps a case: the part that fails first, then the one change that makes the day hold.
  const i = st.i, c = cs[i], b = briefById(c.brief), done = st.done[i], pick = st.picks[i], fix = st.fixes[i], F = done ? breakFixes(c, st.seed + i) : null, all = fix != null;
  const j = done ? judgeBreak(c, pick) : null, fixed = all && fix === F.answer, day = all ? dayWith(c, F.options[fix].d) : null;
  const trace = j ? traceHTML(c.design, { at: c.at }) : '';
  const reveal = j ? `<div class="reveal cr-rev ${j.ok ? 'ok' : 'no'}"><div class="yd-vd"><b>${j.ok ? 'Found it.' : `Not that one. ${esc(partById(c.at).name)} failed first.`}</b></div>
      ${trace}<p class="sm"><b>What happened:</b> ${esc(j.text)}</p>${all ? '' : '</div>'}` : '';
  const fixer = !j ? '' : !all ? `<p class="wk-fixq" id="wkFixQ"><b>What one change fixes it?</b></p><div class="wk-back" role="group" aria-labelledby="wkFixQ">${F.options.map((o, k) => `<button data-fix="${k}"><i>${k + 1}</i><span>${esc(o.text)}</span></button>`).join('')}</div>`
    : `<p class="sm"><b>The flaw:</b> ${esc(j.flaw)}</p><p class="sm yd-card"><b>Principle:</b> ${esc(j.lesson)}</p></div>
      <div class="wk-demo ${fixed ? 'ok' : 'no'}" role="status"><b>${fixed ? 'Fixed. The day after:' : 'Still broken. The day after your change:'}</b><div class="wk-demos">${day.map(e => `<span class="${e.held ? 'ok' : 'no'}">${esc(e.name)}</span>`).join('')}</div>
      <p>${fixed ? esc(F.options[fix].text) + ', and every event holds.' : `You chose: ${esc(F.options[fix].text.toLowerCase())}. What works: ${esc(F.options[F.answer].text.toLowerCase())}.`}</p></div>`;
  const ok = k => judgeBreak(cs[k], st.picks[k]).ok && st.fixes[k] === breakFixes(cs[k], st.seed + k).answer;
  const prompt = done ? '' : `<p class="sm" style="margin:10px 0 0">${pick == null ? 'Click the part on the request path that fails first.' : `You picked <b>${esc(partById(c.design.path[pick]).name)}</b>. Click another part to change it.`}</p>`;
  // Once a change is made the drawing is theirs, with what still breaks marked on it.
  return `<div class="cr-prog">${cs.map((x, k) => `<i class="${k < i ? (ok(k) ? 'ok' : 'no') : k === i ? 'now' : ''}"></i>`).join('')}</div>
    <div class="wk-table wk-break wk-out2"><div><div class="cr-card wk-bcard"><div class="cr-tag">Case ${i + 1} of ${cs.length} · ${esc(b.company)}</div>
      <div class="wk-btitle">${esc(b.title)}</div>
      <div class="wk-reqs">${reqChips(briefNow(b, true)).map(t => `<span class="wk-req">${esc(t)}</span>`).join('')}</div></div>
      <div class="wk-runwrap">${boardHTML(all ? F.options[fix].d : c.design, { mode: 'pick', pick: all ? null : pick, judged: all ? null : j, active: !done })}<div class="wk-fly" aria-hidden="true"></div></div>
      ${all ? `<p class="mute sm wk-key">The drawing after your change.${fixed ? '' : ' A red number marks what still breaks.'}</p>` : ''}</div>
    <div><div class="wk-incident"><b>${c.ev === 'normal' ? 'Incident on a normal day.' : `Incident: ${esc(c.event)}.`}</b> ${esc(c.what)} Something on this line gave way.</div>${prompt}${reveal}${fixer}
    <div class="row" style="margin-top:12px">${all ? `<button class="btn" id="wkNext">${i + 1 < cs.length ? 'Next case' : 'See how you did'}</button>` : done ? '' : `<button class="btn" id="wkCheck"${pick == null ? ' disabled' : ''}>Check</button>`}<button class="btn ghost sm" data-back>Leave</button></div></div></div>`;
}
function bindBreaks(C, pane) {
  const st = C.works;
  const bk = $('[data-back]', pane); if (bk) bk.onclick = () => { C.works = null; openWorks(C); };
  if (st.out) { const ag = $('[data-again]', pane); if (ag) ag.onclick = () => { sfx('paper'); C.works = newBreaks(); redraw(C, '[data-pick], [data-slot]', true); }; return; }
  const i = st.i;
  if (st.fixes[i] != null) { const c = breakCase(st.seed)[i]; markBoard(pane, simulate(briefById(c.brief), breakFixes(c, st.seed + i).options[st.fixes[i]].d, true), BREAK_EVENTS); }
  $$('[data-slot]', pane).forEach(el => el.onclick = () => { if (st.done[i] || el.disabled) return; st.picks[i] = +el.dataset.slot.slice(1); sfx('click'); redraw(C, `[data-slot="${el.dataset.slot}"]`); });
  const fly = (held, at) => { const p = $('#round .rd-sheet .pane'); if (p && !calm()) flyPackets(p, { held, breaks: [{ at }] }); };
  const ck = $('#wkCheck', pane);
  if (ck) ck.onclick = () => { if (st.picks[i] == null || st.done[i]) return; st.done[i] = true; const c = breakCase(st.seed)[i]; sfx(judgeBreak(c, st.picks[i]).ok ? 'success' : 'fail'); redraw(C, '[data-fix]'); bring('.wk-back'); fly(false, c.at); };
  if (st.done[i] && st.fixes[i] == null) keys(pane, '[data-fix]');
  $$('[data-fix]', pane).forEach(el => el.onclick = () => { if (st.fixes[i] != null) return; st.fixes[i] = +el.dataset.fix; sfx(st.fixes[i] === breakFixes(breakCase(st.seed)[i], st.seed + i).answer ? 'success' : 'fail'); redraw(C, '#wkNext'); bring('#wkNext');
    const c = breakCase(st.seed)[i], bad = simulate(briefById(c.brief), breakFixes(c, st.seed + i).options[st.fixes[i]].d, true).events.find(e => !e.held); fly(!bad, bad && bad.breaks[0].at); });
  const nx = $('#wkNext', pane);
  if (nx) nx.onclick = () => {
    sfx('paper');
    if (st.i + 1 < BREAK_N) { st.i++; redraw(C, '[data-slot]:not(:disabled)', true); return; }
    st.out = finishBreaks(st.seed, st.picks, st.fixes); syncSoon(); bus.emit('works:progress', {});
    if (st.out.cleared) fx('confetti');
    redraw(C, '[data-again]', true);
  };
}

/* ---------- the napkin-math board (practice only) ---------- */
// By the Test Rig: a brief's volume and the model's price (cents a request, or tokens and a price per million tokens);
// pick the monthly bill, then see the working. Some cards ask the wait at p95 for a look-up and model calls in a row.
// Nothing is saved and nothing is scored.
function openNapkin(C, seed = newSeed(), menu = false) {
  C.napkin = { c: napkinCase(seed), pick: null, menu };
  showNapkin(C);
}
function showNapkin(C) {
  C.openSheet('works', 'Napkin math', napkinHTML(C.napkin), pane => { pane.classList.add('yd-pane', 'wk-pane'); bindNapkin(C, pane); });
}
function napkinHTML(st) {
  const c = st.c, done = st.pick != null, right = done && st.pick === c.answer;
  const opts = c.options.map((o, k) => {
    const cls = !done ? '' : k === c.answer ? ' ok' : k === st.pick ? ' no' : '';
    return `<button data-np="${k}" class="wk-nopt${cls}"${done ? ' disabled' : ''} aria-pressed="${st.pick === k}"><span class="yd-key">${k + 1}</span><b>${esc(o)}</b>${esc(c.per)}</button>`;
  }).join('');
  const lat = c.mode === 'latency';
  return `<div class="cr-card wk-napkin${done ? (right ? ' ok' : ' no') : ''}">
      <div class="cr-tag">Practice · nothing is scored · ${lat ? 'p95: 95 in 100 requests are faster' : 'a month is 30 days'}</div>
      <div class="yd-sys"><b>${esc(c.company)}</b><span class="mute sm">${esc(c.title)}</span></div>
      <div class="wk-nfacts">${lat
        ? `<div><span class="mute sm">Look-up</span><b>${c.look} ms at p95</b></div><div><span class="mute sm">Target</span><b>${(c.target / 1000).toFixed(1)} s at p95</b></div><div style="grid-column:1/-1"><span class="mute sm">Then</span><b>${c.calls} model calls, one after another, each ${c.ms.toLocaleString('en-US')} ms at p95</b></div>`
        : `<div><span class="mute sm">Volume</span><b>${esc(c.vol)}</b></div>${c.mode === 'tokens'
        ? `<div><span class="mute sm">Each request</span><b>${c.tin.toLocaleString('en-US')} tokens in, ${c.tout.toLocaleString('en-US')} out</b></div><div style="grid-column:1/-1"><span class="mute sm">Price</span><b>$${c.price.in} in, $${c.price.out} out, per million tokens</b></div>`
        : `<div><span class="mute sm">Model call</span><b>${c.cents} cents a request</b></div>`}`}</div>
      <p class="sm" style="margin:8px 0 4px"><b>${esc(c.q)}</b></p>
      <div class="opts2 wk-nopts">${opts}</div>
      ${done ? `<div class="wk-nwork" role="status"><p class="sm"><b>${right ? 'Right.' : 'Not quite.'}</b> ${right ? '' : esc(c.whys[st.pick])}</p>
        <ol class="sm">${c.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>${c.cache ? `<p class="sm mute">${esc(c.cache)}</p>` : ''}</div>` : ''}
    </div>
    <div class="row" style="margin-top:10px">${done ? '<button class="btn" data-nnext>Another brief</button>' : ''}<button class="btn ghost sm" data-nclose>Back to the Works</button></div>`;
}
function bindNapkin(C, pane) {
  const st = C.napkin;
  const pick = (k) => {
    if (st.pick != null || !(k >= 0 && k < st.c.options.length)) return;
    st.pick = k; sfx(k === st.c.answer ? 'success' : 'fail'); showNapkin(C);
    const nb = $('#round .rd-sheet .pane [data-nnext]'); if (nb) try { nb.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  };
  $$('[data-np]', pane).forEach(b => b.onclick = () => pick(+b.dataset.np));
  pane.onkeydown = (e) => { if (!(e.ctrlKey || e.metaKey || e.altKey) && /^[1-4]$/.test(e.key)) { e.preventDefault(); pick(+e.key - 1); } };
  const nx = $('[data-nnext]', pane); if (nx) nx.onclick = () => { sfx('paper'); openNapkin(C, newSeed(), st.menu); };
  const cl = $('[data-nclose]', pane); if (cl) cl.onclick = () => { C.napkin = null; if (st.menu) { C.works = null; openWorks(C); } else C.closeSheet(); };
}
