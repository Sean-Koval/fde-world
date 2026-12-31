// The Go-live screen: the player's design runs for eight weeks (rules and numbers: core/golive.js). It stops only where the player
// has something to decide. A choice goes straight on to the next one, or to the ending, and that screen opens with what came of the
// choice and what went on since, so no press is there only to move time along.
// State is R.live = { at: beats shown, picks: { [beat key]: choice }, end: bool, done: bool, rules: which rules it plays by }, so a
// resumed round is where it was, and a later change to the rules never reopens a finished one. Nothing here changes a score.
import { rectOf } from '../ui/scale.js';
import { esc, firstName } from '../core/text.js';
import { selfGradeDue } from '../core/progress.js';
import { person } from '../core/round-state.js';
import { seededOrder } from '../core/shuffle.js';
import { calmMotion } from '../core/settings.js';
import { goLiveOn, playLive, rulesOf, moodOf, WEEKS, RULES } from '../core/golive.js';
import { $, $$, sfx, icon } from './dom.js';
import { execSaid } from './screens.js';
import './golive.css';

const FACE = { good: 'happy', bad: 'worried', ask: 'talk' }, STATE = { good: 'lean_in', bad: 'vague', ask: 'talk' };
const MARK = { good: [icon('good'), 'Went right'], bad: [icon('bad'), 'Went wrong'], ask: [icon('chat'), 'Your call'] };
const who = (C, id) => person(C.sc, id === 'exec' ? C.sc.executive.id || 'exec' : id);

// The one number, week by week. A company's weeks are bars split by what happened to the work that didn't clear: checked by people
// before it went, or back after release. Larchmont's own story keeps its line from where it started. The goal is marked on both.
function chart(M, weeks) {
  const W = 420, H = 168, L = 44, Rt = 50, T = 26, B = 30, top = Math.ceil(M.base / 5) * 5;
  const x = w => L + (W - L - Rt) * (M.unit ? w - .5 : w) / WEEKS, y = v => T + (H - T - B) * (1 - v / top);
  const pts = M.unit ? weeks : [{ week: 0, drop: M.base }, ...weeks], last = pts.at(-1);
  if (!last) return '';
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.week).toFixed(1)} ${y(p.drop).toFixed(1)}`).join('');
  const step = (W - L - Rt) / WEEKS, bw = Math.round(step * .6), bar = (w, from, to, c) => to > from ? `<rect class="${c}" x="${(x(w) - bw / 2).toFixed(1)}" y="${y(to).toFixed(1)}" width="${bw}" height="${(y(from) - y(to)).toFixed(1)}"/>` : '';
  const bars = weeks.map(p => { const back = 100 * p.returned / p.apps; return bar(p.week, 0, back, 'back') + bar(p.week, back, back + 100 * (p.apps - p.kept - p.returned - p.stood) / p.apps, 'seen') + bar(p.week, p.drop - 100 * p.stood / p.apps, p.drop, 'held'); }).join('');
  // The newest figure never sits on the word "goal": level with it or close, it moves up a line.
  const goalY = y(M.goal) + (M.unit ? -5 : 16), over = y(last.drop) - 9, nowY = Math.abs(over - goalY) < 17 ? goalY - 17 : over;
  return `<svg class="gl-chart" viewBox="0 0 ${W} ${H}" role="${M.unit ? 'group' : 'img'}" aria-label="${esc(M.label)}, by week. Now ${last.drop.toFixed(1)}%${M.unit ? '' : `, from ${M.base}%`}. The goal is ${M.goal}%.">
    <line class="ax" x1="${L}" x2="${W - Rt}" y1="${y(0)}" y2="${y(0)}"/>
    ${[M.base, M.goal].map((v, i) => `<line class="ref${i ? ' goal' : ''}" x1="${L}" x2="${W - Rt}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 5}" y="${y(v) + 4}" text-anchor="end">${v}%</text>`).join('')}
    <text class="lab goal" x="${W - Rt + 6}" y="${goalY}">goal</text><text class="lab" x="${W - Rt + 6}" y="${y(M.base) - 4}">${M.unit ? '' : 'before'}</text>
    ${Array.from({ length: WEEKS }, (_, i) => `<text x="${x(i + 1)}" y="${H - 8}" text-anchor="middle">${i + 1}</text>`).join('')}
    ${M.unit ? bars : `<path class="ln" d="${path}"/>${weeks.map(p => `<rect class="pt" x="${x(p.week) - 4}" y="${y(p.drop) - 4}" width="8" height="8"/>`).join('')}`}
    ${weeks.length ? `<text class="now" x="${M.unit ? W - Rt + 6 : Math.min(x(last.week) + 8, W - 52)}" y="${nowY}">${last.drop.toFixed(M.unit ? 0 : 1)}%</text>` : ''}
    ${weeks.map((p, i) => `<rect class="hit" data-w="${p.week}" x="${x(p.week) - step / 2}" y="0" width="${step}" height="${H}" role="button" tabindex="${i === weeks.length - 1 ? 0 : -1}" aria-label="${esc(weekLine(M, p, M.kept))}"/>`).join('')}</svg>`;
}
function weekLine(M, w, kept) {
  if (M.unit) {
    if (!w) return 'Each week we repeat the cases seen so far. Watch how many need a second pass.';
    if (w.pause && w.returned) return `Week ${w.week} · ${w.returned} came back after release. The other ${w.stood} stood still while the team made repairs.`;
    if (w.pause) return `Week ${w.week} · All ${w.apps} stood still while the team made repairs.`;
    return `Week ${w.week} · ${w.kept} of ${w.apps} cleared first time, ${w.apps - w.kept - w.returned - w.stood} needed review${w.stood ? `, ${w.stood} stood still during repairs` : ''} and ${w.returned} came back.`;
  }
  return w ? `Week ${w.week}: ${w.apps.toLocaleString('en-US')} applications, ${w.drop.toFixed(1)}% lost, ${w.kept} ${esc(kept)}` : 'Members see nothing until the first week is over.';
}

// What the work that didn't clear cost over all the weeks, named as that, since the figure above it is one week's. Work that stood
// still during repairs is not work that a person checked.
function totals(weeks) {
  const sum = f => weeks.reduce((a, w) => a + f(w), 0), back = sum(w => w.returned), stood = sum(w => w.stood), seen = sum(w => w.apps - w.kept - w.returned - w.stood), stops = sum(w => +w.pause);
  return `<div class="gl-sum"><small id="glSum">All weeks so far</small><ul class="gl-cost" aria-labelledby="glSum"><li class="seen"><b>${seen}</b> checked by people</li><li class="held"><b>${stood}</b> held during repairs${stops ? ` <span class="mute">(${stops} ${stops === 1 ? 'week' : 'weeks'} stopped)</span>` : ''}</li><li class="back"><b>${back}</b> back after release</li></ul></div>`;
}

function board(C, run, weeks, now, mood) {
  const M = run.measure || C.sc.go_live.measure, last = weeks[weeks.length - 1], kept = weeks.reduce((a, w) => a + w.kept, 0);
  const people = [...C.sc.cast.map(c => c.id), 'exec'].filter((id, i, l) => id === 'exec' || (id !== C.sc.executive.id && l.indexOf(id) === i));
  return `<section class="frame gl-board" aria-label="The eight weeks so far">
    <div class="gl-weeks" aria-hidden="true">${Array.from({ length: WEEKS }, (_, i) => `<i class="${i + 1 < now ? 'done' : i + 1 === now ? 'now' : ''}">${i + 1}</i>`).join('')}</div>
    <div class="gl-nums"><div><small>${esc(M.label)}${M.unit && last ? `, week ${last.week}` : ''}</small><b>${M.unit && !last ? 'Pending' : (last ? last.drop : M.base).toFixed(1) + '%'}</b></div>
      <div><small>${esc(run.ending && now > WEEKS ? run.keptLabel : M.kept)}${M.unit && last ? ', all weeks' : ''}</small><b>${kept}</b></div></div>
    ${chart(M, weeks)}${M.unit && last ? totals(weeks) : ''}<p class="mute sm gl-read" id="glRead" aria-live="polite">${weekLine(M, last, M.kept)}</p>
    <table class="sr"><caption>${esc(M.label)}, simulated</caption><tr><th>Week</th><th>${M.unit ? 'Cases' : 'Applications'}</th><th>${esc(M.label)}</th>${M.unit ? '<th>Cleared first time</th><th>Checked by people</th><th>Held during repairs</th><th>Came back after release</th><th>Stopped</th>' : ''}</tr>${weeks.map(w => `<tr><td>${w.week}</td><td>${w.apps}</td><td>${w.drop}%</td>${M.unit ? `<td>${w.kept}</td><td>${w.apps - w.kept - w.returned - w.stood}</td><td>${w.stood}</td><td>${w.returned}</td><td>${w.pause ? 'yes' : 'no'}</td>` : ''}</tr>`).join('')}</table>
    <div class="gl-faces">${people.map(id => { const m = moodOf(mood[id] || 0); return `<div><img class="por" src="${C.portrait(id, m.face)}" alt=""><span><b>${esc(firstName(who(C, id).name))}</b>${m.label}</span></div>`; }).join('')}</div>
    <p class="mute sm">These simulated results don’t affect your score.</p></section>`;
}

// Why it happened, in the player's own words, or what was missing, and whether someone had told them.
const guardLine = g => !g ? '' : `<p class="gl-guard ${g.ok ? 'ok' : 'no'}">${g.ok ? `After this step, your board still has a person: “${esc(g.t)}”.` : g.t ? `On your board nobody looks between this step and “${esc(g.t)}”.` : 'On your board nobody looks at these before they go on.'}</p>`;
function because(C, e) {
  const c = e.cause, h = e.heard, n = h && firstName(who(C, h.who).name); if (!c) return guardLine(e.guard);
  const label = c.card === 'design board' ? (c.at ? 'On your board' : 'Last step on this route') : 'From your ' + c.card;
  const line = c.quote ? `<small>${esc(label)}:</small> <q>${esc(c.quote)}</q>` : `<small>What was missing:</small> ${esc(c.missing)}`;
  return `<div class="gl-why ${e.beat.tone}">${line}${h ? `<div class="mute sm">${h.told ? `${esc(n)} told you about this in discovery.` : `${esc(n)} knew about this. It never came up in discovery.`}</div>` : ''}${guardLine(e.guard)}</div>`;
}
function beatCard(C, e) {
  const p = who(C, e.beat.from), [sym] = MARK[e.beat.tone], lab = e.beat.tone === 'bad' ? 'Went wrong, your call' : 'Your call';
  const order = seededOrder(e.choices.length, `${C.sc.id}:${C.R.started}:${e.key}`);
  return `<article class="frame gl-beat ${e.beat.tone} in" id="glBeat" tabindex="-1" aria-label="Week ${e.week}, ${esc(p.name)}">
    <div class="from">${C.portraitImg(e.beat.from, FACE[e.beat.tone])}<span><b>${esc(p.name)}</b><br>${esc(p.role)}</span><span class="tag"><span class="gl-mark" aria-hidden="true">${sym}</span>Week ${e.week} · ${lab}</span></div>
    ${e.name ? `<div class="gl-case"><b>${esc(e.name)}</b>${e.item ? `<p>${esc(e.item)}</p>` : ''}</div>` : ''}
    <p class="gl-say">${esc(e.text)}</p>${because(C, e)}${e.say ? `<p class="gl-say gl-now">“${esc(e.say)}”</p>` : ''}
    <div class="gl-ask"><h2>What do you do?</h2><div class="opts2 gl-opts">${order.map(k => `<button data-c="${k}">${esc(e.choices[k].text)}</button>`).join('')}</div></div></article>`;
}
// What came of the last choice, and the weeks that needed nothing from the player since. Read off the run itself, so a round that
// is opened again shows the same.
function since(C, beats) {
  let from = beats.length - 1; while (from >= 0 && beats[from].pick === null) from--;
  const last = beats[from], news = beats.slice(from + 1); if (!last && !news.length) return '';
  const item = e => `<li class="${e.beat.tone}"><span class="gl-mark" aria-hidden="true">${MARK[e.beat.tone][0]}</span><div><b class="gl-pn">Week ${e.week}${e.name ? ` · ${esc(e.name)}` : ''}</b><p>${esc(e.text)}</p>${e.cause?.quote ? `<p class="mute sm gl-from">${e.cause.card === 'design board' ? 'On your board' : esc('From your ' + e.cause.card)}: <q>${esc(e.cause.quote)}</q></p>` : ''}</div></li>`;
  return `<section class="frame gl-since in" id="glSince" tabindex="-1" aria-label="${last ? 'What came of your choice' : 'The weeks so far'}">
    ${last ? `<div class="gl-came"><div class="tag">Week ${last.week} · What came of it</div><p class="gl-pick">${last.name ? `<b>${esc(last.name)}.</b> ` : ''}${esc(last.choices[last.pick].text)}</p><p class="gl-result">${esc(last.choices[last.pick].result)}</p></div>` : ''}
    ${news.length ? `${last ? '<h2>Since then</h2>' : '<div class="tag">So far</div>'}<ul class="gl-news${news.length > 1 ? ' two' : ''}">${news.map(item).join('')}</ul>` : ''}</section>`;
}
function endCard(C, run) {
  const G = run.measure ? run : C.sc.go_live, E = run.ending, seen = [];
  for (const e of run.beats) if (e.beat.lever && !seen.includes(e.beat.lever)) seen.push(e.beat.lever);
  const lab = id => run.labels ? run.labels[id] : G.levers.find(l => l.id === id).label;
  const held = seen.filter(id => run.start[id]), gone = seen.filter(id => !run.start[id]);
  const lost = held.filter(id => !run.held[id]), kept = held.filter(id => run.held[id]);
  const off = (run.calls || []).filter(c => !c.good);
  const list = (title, ids, note) => ids.length ? `<h2>${title}</h2><ul class="gl-list">${ids.map(id => `<li>${esc(lab(id))}${note ? ` <small>${note(id)}</small>` : ''}</li>`).join('')}</ul>` : '';
  return `<article class="frame gl-end ${E.tone} in" id="glBeat" tabindex="-1"><div class="tag">After eight weeks</div>
    ${E.headline ? `<div class="gl-paper"><small>${esc(G.measure.paper || 'The local paper')}</small><b>${esc(E.headline)}</b></div>` : ''}
    <h1>${esc(E.title)}</h1><p>${esc(E.text)}</p>
    ${list('Your design held', kept)}${list(run.labels ? 'Needed another pass' : 'Missing from your design', gone, id => run.held[id] ? 'fixed after launch' : run.handled?.[id] || 'never fixed')}${list('Given away after launch', lost)}${off.length ? `<h2>Calls worth another look</h2><ul class="gl-list">${off.slice(0, 4).map(c => `<li><b>${esc(c.name)}.</b> ${esc(c.why)}</li>`).join('')}</ul>` : ''}</article>`;
}
// What happened, what the player chose and what came of it, kept together under its week, so a later consequence can be traced back.
const pastLine = (C, e) => `<li class="${e.beat.tone}"><span class="gl-mark" aria-hidden="true">${MARK[e.beat.tone][0]}</span><div>${e.name ? `<b class="gl-pn">${esc(e.name)}</b>` : ''}<p><b>${esc(firstName(who(C, e.beat.from).name))}:</b> ${esc(e.text)}</p>${e.pick !== null ? `<p class="gl-pick"><b>You:</b> ${esc(e.choices[e.pick].text)}</p><p class="gl-then">${esc(e.choices[e.pick].result)}</p>` : ''}</div></li>`;
function history(C, past, end) {
  const weeks = [...new Set(past.map(e => e.week))], n = past.filter(e => e.pick !== null).length;
  return `<details class="frame gl-past"><summary>${end ? 'The eight weeks' : 'Earlier weeks'}${n ? ` and your ${n === 1 ? 'decision' : n + ' decisions'}` : ''}</summary><div class="gl-log">${weeks.map(w => `<section><h3>Week ${w}</h3><ul>${past.filter(e => e.week === w).map(e => pastLine(C, e)).join('')}</ul></section>`).join('')}</div></details>`;
}

const leave = C => { const L = C.R.live; L.done = true; C.go(C.R.res ? 'debrief' : selfGradeDue() ? 'selfgrade' : 'judging'); };

// The stage, header and dock leave very different amounts of space on
// different phones. Centre the list when it fits, otherwise show its start.
function showChoices(C) {
  const list = $('.gl-opts', C.main), first = $('button:enabled', list);
  first.focus({ preventScroll: true });
  const top = rectOf($('.rd-top', C.shell)).bottom + 8;
  const bottom = rectOf($('.rd-dock', C.shell)).top - 8;
  const box = rectOf(list);
  if (box.top >= top && box.bottom <= bottom) return;
  const space = Math.max(0, bottom - top - box.height);
  C.root.scrollBy({ top: box.top - top - space / 2, behavior: calmMotion() ? 'instant' : 'smooth' });
}
// The way to the choices is offered only while some of them are out of sight.
function offerChoices(C) {
  if (C.R?.scr !== 'golive' || !C.main) return; // the scroll listener outlives this screen
  const b = C.dockBtns?.[0], list = b?.dataset.gl && $('.gl-opts', C.main); if (!list) return;
  const box = rectOf(list); b.style.display = box.top >= rectOf($('.rd-top', C.shell)).bottom && box.bottom <= rectOf($('.rd-dock', C.shell)).top && document.activeElement !== b ? 'none' : '';
}

export function scrGoLive(C) {
  const R = C.R, sc = C.sc;
  if (!goLiveOn(sc)) { C.go(R.res ? 'debrief' : 'judging'); return; }
  const L = R.live = R.live || { at: 0, picks: {}, end: false, done: false, engine: 'cases', rules: RULES };
  if (!L.picks || typeof L.picks !== 'object' || Array.isArray(L.picks)) L.picks = {};
  if (L.engine === 'cases') L.rules = rulesOf(sc, R);
  const run = playLive(sc, R, L.picks), G = run.measure ? run : sc.go_live;
  // Once it has started, a round stands at the choice that is waiting, or at the ending. Older saves can stand in between.
  L.at = Number.isInteger(L.at) && L.at > 0 || L.end ? run.beats.length : 0; L.end = L.at > 0 && !!run.ending;
  const next = { label: 'See what the committee says', fn: () => { sfx('paper'); leave(C); } };
  if (run.none) {
    C.main.innerHTML = `<div class="wrap">${execSaid(C)}<div class="frame gl-end bad"><div class="tag">Go-live · ${esc(sc.company)}</div><h1>${esc(run.ending.title)}</h1><div class="from">${C.portraitImg('exec', 'worried')}<span><b>${esc(sc.executive.name)}</b><br>${esc(sc.executive.role)}</span></div><p class="gl-say">${esc(run.ending.text)}</p></div></div>`;
    C.dock([next]); return;
  }
  const cur = L.at ? run.beats.at(-1) : null, now = L.end ? WEEKS + 1 : cur ? cur.week : 0;
  const weeks = run.weeks.filter(w => w.week < now), mood = cur ? cur.mood : {};
  const story = L.end ? endCard(C, run) : cur ? beatCard(C, cur)
    : `<article class="frame gl-beat ask" id="glBeat" tabindex="-1"><div class="tag">Go-live · ${esc(sc.company)}</div><h1>${esc(firstName(sc.executive.name))} signs off</h1>
      <div class="from">${C.portraitImg('exec', 'talk')}<span><b>${esc(sc.executive.name)}</b><br>${esc(sc.executive.role)}</span></div><p class="gl-say">${esc(G.signoff)}</p>
      <p class="mute">Your design runs for eight weeks. How you handle each incident changes what comes next. This simulation won’t change your score.</p></article>`;
  const past = run.beats.slice(0, L.end ? L.at : Math.max(0, L.at - 1)), came = L.at ? since(C, past) : ''; if (!L.end) past.reverse();
  C.main.innerHTML = `<div class="wrap">${L.at ? '' : execSaid(C)}<div class="gl">${board(C, run, weeks, now, mood)}<div class="gl-story">${came}${story}
    ${past.length ? history(C, past, L.end) : ''}</div></div></div>`;
  const M = G.measure, read = $('#glRead', C.main);
  // Pointing at a week, or moving to it with the arrow keys, previews it. A press keeps it, and a second press lets it go.
  const hits = $$('.gl-chart .hit', C.main), newest = hits.at(-1); let kept = null;
  const show = h => { read.innerHTML = weekLine(M, h ? weeks.find(x => x.week === +h.dataset.w) : weeks.at(-1), M.kept); hits.forEach(x => { x.classList.toggle('on', x === h); x.classList.toggle('kept', x === kept); x.setAttribute('aria-pressed', String(x === kept)); x.setAttribute('tabindex', x === (h || newest) ? '0' : '-1'); }); };
  hits.forEach((h, i) => {
    h.onpointerenter = () => show(h); h.onpointerleave = () => show(kept); h.onfocus = () => show(h); h.onblur = () => show(kept);
    h.onclick = () => { kept = kept === h ? null : h; show(kept || h); };
    h.onkeydown = e => {
      const to = { ArrowLeft: hits[i - 1], ArrowRight: hits[i + 1], Home: hits[0], End: newest }[e.key];
      if (e.key === 'Enter' || e.key === ' ') h.onclick(); else if (to) { to.setAttribute('tabindex', '0'); to.focus({ preventScroll: true }); } else if (!/^(Arrow|Home|End)/.test(e.key)) return;
      e.preventDefault(); e.stopPropagation();
    };
  });
  // On to the next stop: what came of it is at the top, and focus goes there so it is read first.
  const on = say => { L.at = 1; const r = playLive(sc, R, L.picks); sfx(!r.ending ? say : r.ending.tone === 'good' ? 'success' : r.ending.tone === 'bad' ? 'fail' : 'stamp'); C.go('golive'); $('#glSince, #glBeat', C.main)?.focus({ preventScroll: true }); };
  // The second press of a double click would land on the next week's buttons, so it counts for nothing.
  $$('[data-c]', C.main).forEach(b => b.onclick = ev => { if (ev.detail > 1) return; L.picks[cur.key] = +b.dataset.c; on('stamp'); });
  const skip = { label: 'Skip to the verdict', ghost: true, fn: () => leave(C) };
  if (L.end) C.dock([next]);
  else if (!cur) C.dock([{ label: 'Start the eight weeks', fn: () => on('paper') }, skip]);
  else {
    C.dock([{ label: 'Show choices', fn: () => showChoices(C) }, skip]); C.dockBtns[0].dataset.gl = '1'; offerChoices(C);
    if (!C.root.dataset.gl) { C.root.dataset.gl = '1'; C.root.addEventListener('scroll', () => offerChoices(C), { passive: true }); window.addEventListener('resize', () => offerChoices(C)); }
  }
  $('.gl', C.main).style.setProperty('--dock-h', $('.rd-dock', C.shell).offsetHeight + 'px'); // where the choices come to rest
  if (cur && !L.end) C.speaker(cur.beat.from, STATE[cur.beat.tone]);
}

// One line for the debrief's first card.
export function liveLine(C) {
  const L = C.R.live; if (!L || !L.end || !goLiveOn(C.sc)) return '';
  const run = playLive(C.sc, C.R, L.picks); if (!run.ending) return '';
  return `<p class="mute" id="liveLine" style="text-align:center">Go-live: <b>${esc(run.ending.title)}</b>. It's a story about your design, not part of the score.</p>`;
}
