// The Go-live screen: the player's design runs for eight weeks, one beat at a time (rules and numbers: core/golive.js).
// State is R.live = { at: beats shown, picks: { [beat key]: choice }, end: bool, done: bool }, so a resumed round is
// where it was. Nothing here changes a score.
import { esc, firstName } from '../core/text.js';
import { selfGradeDue } from '../core/progress.js';
import { person } from '../core/round-state.js';
import { seededOrder } from '../core/shuffle.js';
import { calmMotion } from '../core/settings.js';
import { goLiveOn, playLive, moodOf, WEEKS } from '../core/golive.js';
import { $, $$, sfx, icon } from './dom.js';
import { execSaid } from './screens.js';
import './golive.css';

const FACE = { good: 'happy', bad: 'worried', ask: 'talk' }, STATE = { good: 'lean_in', bad: 'vague', ask: 'talk' };
const MARK = { good: [icon('good'), 'Went right'], bad: [icon('bad'), 'Went wrong'], ask: [icon('chat'), 'Your call'] };
const who = (C, id) => person(C.sc, id === 'exec' ? C.sc.executive.id || 'exec' : id);

// The one number, week by week: a line from where it started, with the goal and the old level marked.
function chart(M, weeks) {
  const W = 420, H = 168, L = 44, Rt = 50, T = 26, B = 30, top = Math.ceil(M.base / 5) * 5;
  const x = w => L + (W - L - Rt) * w / WEEKS, y = v => T + (H - T - B) * (1 - v / top);
  const pts = M.unit ? weeks : [{ week: 0, drop: M.base }, ...weeks], last = pts.at(-1);
  if (!last) return '';
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.week).toFixed(1)} ${y(p.drop).toFixed(1)}`).join('');
  const step = (W - L - Rt) / WEEKS;
  return `<svg class="gl-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(M.label)}, by week. Now ${last.drop.toFixed(1)}%${M.unit ? '' : `, from ${M.base}%`}. The goal is ${M.goal}%.">
    <line class="ax" x1="${L}" x2="${W - Rt}" y1="${y(0)}" y2="${y(0)}"/>
    ${[M.base, M.goal].map((v, i) => `<line class="ref${i ? ' goal' : ''}" x1="${L}" x2="${W - Rt}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 5}" y="${y(v) + 4}" text-anchor="end">${v}%</text>`).join('')}
    <text class="lab" x="${W - Rt + 6}" y="${y(M.goal) + (M.unit ? -5 : 16)}">goal</text><text class="lab" x="${W - Rt + 6}" y="${y(M.base) - 4}">${M.unit ? '' : 'before'}</text>
    ${Array.from({ length: WEEKS }, (_, i) => `<text x="${x(i + 1)}" y="${H - 8}" text-anchor="middle">${i + 1}</text>`).join('')}
    <path class="ln" d="${path}"/>
    ${weeks.map(p => `<rect class="pt" x="${x(p.week) - 4}" y="${y(p.drop) - 4}" width="8" height="8"/>`).join('')}
    ${weeks.length ? `<text class="now" x="${Math.min(x(last.week) + 8, W - 52)}" y="${y(last.drop) - 9}">${last.drop.toFixed(1)}%</text>` : ''}
    ${weeks.map(p => `<rect class="hit" data-w="${p.week}" x="${x(p.week) - step / 2}" y="0" width="${step}" height="${H}"/>`).join('')}</svg>`;
}
function weekLine(M, w, kept) {
  if (M.unit) {
    if (!w) return 'Each week we repeat the cases seen so far. Watch how many need a second pass.';
    if (w.pause && w.returned) return `Week ${w.week} · ${w.returned} came back after release. The team held the other ${w.apps - w.returned} for review during repairs.`;
    if (w.pause) return `Week ${w.week} · All ${w.apps} went back for review while the team made repairs.`;
    return `Week ${w.week} · ${w.kept} of ${w.apps} cleared first time, ${w.apps - w.kept - w.returned} needed review and ${w.returned} came back.`;
  }
  return w ? `Week ${w.week}: ${w.apps.toLocaleString('en-US')} applications, ${w.drop.toFixed(1)}% lost, ${w.kept} ${esc(kept)}` : 'Members see nothing until the first week is over.';
}

function board(C, run, weeks, now, mood) {
  const M = run.measure || C.sc.go_live.measure, last = weeks[weeks.length - 1], kept = weeks.reduce((a, w) => a + w.kept, 0);
  const people = [...C.sc.cast.map(c => c.id), 'exec'].filter((id, i, l) => id === 'exec' || (id !== C.sc.executive.id && l.indexOf(id) === i));
  return `<section class="frame gl-board" aria-label="The eight weeks so far">
    <div class="gl-weeks" aria-hidden="true">${Array.from({ length: WEEKS }, (_, i) => `<i class="${i + 1 < now ? 'done' : i + 1 === now ? 'now' : ''}">${i + 1}</i>`).join('')}</div>
    <div class="gl-nums"><div><small>${esc(M.label)}</small><b>${M.unit && !last ? 'Pending' : (last ? last.drop : M.base).toFixed(1) + '%'}</b></div>
      <div><small>${esc(run.ending && now > WEEKS ? run.keptLabel : M.kept)}</small><b>${kept}</b></div></div>
    ${chart(M, weeks)}<p class="mute sm gl-read" id="glRead">${weekLine(M, last, M.kept)}</p>
    <table class="sr"><caption>${esc(M.label)}, simulated</caption><tr><th>Week</th><th>${M.unit ? 'Cases' : 'Applications'}</th><th>${esc(M.label)}</th></tr>${weeks.map(w => `<tr><td>${w.week}</td><td>${w.apps}</td><td>${w.drop}%</td></tr>`).join('')}</table>
    <div class="gl-faces">${people.map(id => { const m = moodOf(mood[id] || 0); return `<div><img class="por" src="${C.portrait(id, m.face)}" alt=""><span><b>${esc(firstName(who(C, id).name))}</b>${m.label}</span></div>`; }).join('')}</div>
    <p class="mute sm">These simulated results don’t affect your score.</p></section>`;
}

// Why it happened, in the player's own words, or what was missing, and whether someone had told them.
function because(C, e) {
  const c = e.cause, h = e.heard, n = h && firstName(who(C, h.who).name); if (!c) return '';
  const label = c.card === 'design board' ? (c.at ? 'On your board' : 'Last step on this route') : 'From your ' + c.card;
  const line = c.quote ? `<small>${esc(label)}</small><q>${esc(c.quote)}</q>` : `<small>What was missing</small>${esc(c.missing)}`;
  return `<div class="gl-why ${e.beat.tone}">${line}${h ? `<div class="mute sm">${h.told ? `${esc(n)} told you about this in discovery.` : `${esc(n)} knew about this. It never came up in discovery.`}</div>` : ''}</div>`;
}
function beatCard(C, e, fresh) {
  const p = who(C, e.beat.from), [sym, lab] = MARK[e.beat.tone], picked = e.pick !== null;
  const order = seededOrder(e.choices.length, `${C.sc.id}:${C.R.started}:${e.key}`);
  return `<article class="frame gl-beat ${e.beat.tone}${fresh ? ' in' : ''}" id="glBeat" tabindex="-1" aria-label="Week ${e.week}, ${esc(p.name)}">
    <div class="tag"><span class="gl-mark" aria-hidden="true">${sym}</span>Week ${e.week} · ${lab}</div>
    <div class="from">${C.portraitImg(e.beat.from, FACE[e.beat.tone])}<span><b>${esc(p.name)}</b><br>${esc(p.role)}</span></div>
    ${e.name ? `<div class="gl-case"><b>${esc(e.name)}</b>${e.item ? `<p>${esc(e.item)}</p>` : ''}</div>` : ''}
    <p class="gl-say">${esc(e.text)}</p>${because(C, e)}${e.say ? `<p class="gl-say gl-now">“${esc(e.say)}”</p>` : ''}${e.guard ? `<p class="gl-guard ${e.guard.ok ? 'ok' : 'no'}">${e.guard.ok ? `After this step, your board still has a person: “${esc(e.guard.t)}”.` : e.guard.t ? `On your board nobody looks between this step and “${esc(e.guard.t)}”.` : 'On your board nobody looks at these before they go on.'}</p>` : ''}
    ${e.choices.length ? `<h2>${picked ? 'What you did' : 'What do you do?'}</h2><div class="opts2 gl-opts">${order.map(k => !picked || k === e.pick ? `<button data-c="${k}"${picked ? ' disabled class="chosen"' : ''}>${esc(e.choices[k].text)}</button>` : '').join('')}</div>` : ''}
    <div aria-live="polite">${picked ? `<p class="gl-result">${esc(e.choices[e.pick].result)}</p>` : ''}</div></article>`;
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
const pastLine = (C, e) => `<li class="${e.beat.tone}"><span class="gl-mark" aria-hidden="true">${MARK[e.beat.tone][0]}</span><span><b>Week ${e.week}, ${esc(firstName(who(C, e.beat.from).name))}.</b> ${esc(e.text)}${e.pick !== null ? ` <i>You: ${esc(e.choices[e.pick].text)}</i>` : ''}</span></li>`;

const leave = C => { const L = C.R.live; L.done = true; C.go(C.R.res ? 'debrief' : selfGradeDue() ? 'selfgrade' : 'judging'); };

// The stage, header and dock leave very different amounts of space on
// different phones. Centre the list when it fits, otherwise show its start.
function showChoices(C) {
  const list = $('.gl-opts', C.main), first = $('button:enabled', list);
  first.focus({ preventScroll: true });
  const top = $('.rd-top', C.shell).getBoundingClientRect().bottom + 8;
  const bottom = $('.rd-dock', C.shell).getBoundingClientRect().top - 8;
  const box = list.getBoundingClientRect();
  if (box.top >= top && box.bottom <= bottom) return;
  const space = Math.max(0, bottom - top - box.height);
  C.root.scrollBy({ top: box.top - top - space / 2, behavior: calmMotion() ? 'instant' : 'smooth' });
}

export function scrGoLive(C, fresh = true) {
  const R = C.R, sc = C.sc;
  if (!goLiveOn(sc)) { C.go(R.res ? 'debrief' : 'judging'); return; }
  const L = R.live = R.live || { at: 0, picks: {}, end: false, done: false, engine: 'cases' };
  if (!L.picks || typeof L.picks !== 'object' || Array.isArray(L.picks)) L.picks = {};
  const run = playLive(sc, R, L.picks), G = run.measure ? run : sc.go_live;
  L.at = Math.max(0, Math.min(Number.isInteger(L.at) ? L.at : 0, run.beats.length)); if (L.end && !run.ending) L.end = false;
  const next = { label: 'See what the committee says', fn: () => { sfx('paper'); leave(C); } };
  if (run.none) {
    C.main.innerHTML = `<div class="wrap">${execSaid(C)}<div class="frame gl-end bad"><div class="tag">Go-live · ${esc(sc.company)}</div><h1>${esc(run.ending.title)}</h1><div class="from">${C.portraitImg('exec', 'worried')}<span><b>${esc(sc.executive.name)}</b><br>${esc(sc.executive.role)}</span></div><p class="gl-say">${esc(run.ending.text)}</p></div></div>`;
    C.dock([next]); return;
  }
  const cur = L.at ? run.beats[L.at - 1] : null, now = L.end ? WEEKS + 1 : cur ? cur.week : 0;
  const weeks = run.weeks.filter(w => w.week < now), mood = cur ? cur.mood : {};
  const story = L.end ? endCard(C, run) : cur ? beatCard(C, cur, fresh)
    : `<article class="frame gl-beat ask" id="glBeat" tabindex="-1"><div class="tag">Go-live · ${esc(sc.company)}</div><h1>${esc(firstName(sc.executive.name))} signs off</h1>
      <div class="from">${C.portraitImg('exec', 'talk')}<span><b>${esc(sc.executive.name)}</b><br>${esc(sc.executive.role)}</span></div><p class="gl-say">${esc(G.signoff)}</p>
      <p class="mute">Your design runs for eight weeks. How you handle each incident changes what comes next. This simulation won’t change your score.</p></article>`;
  const past = run.beats.slice(0, L.end ? L.at : Math.max(0, L.at - 1)).reverse();
  C.main.innerHTML = `<div class="wrap">${L.at || L.end ? '' : execSaid(C)}<div class="gl">${board(C, run, weeks, now, mood)}<div class="gl-story">${story}
    ${past.length ? `<details class="gl-past"><summary>${L.end ? 'The eight weeks' : 'Earlier'} (${past.length})</summary><ul>${past.map(e => pastLine(C, e)).join('')}</ul></details>` : ''}</div></div></div>`;
  const M = G.measure, read = $('#glRead', C.main);
  $$('.gl-chart .hit', C.main).forEach(h => { const w = weeks.find(x => x.week === +h.dataset.w), on = () => { read.innerHTML = weekLine(M, w, M.kept); $$('.hit', C.main).forEach(x => x.classList.toggle('on', x === h)); }; h.onpointerenter = on; h.onclick = on; });
  const waiting = cur && !L.end && run.waiting === cur.key;
  $$('[data-c]', C.main).forEach(b => b.onclick = () => {
    L.picks[cur.key] = +b.dataset.c; sfx('stamp'); C.save(true); scrGoLive(C, false);
    const d = C.dockBtns && C.dockBtns[0]; if (d) d.focus({ preventScroll: true });
    const r = $('.gl-result', C.main); if (r) r.scrollIntoView({ block: 'nearest', behavior: calmMotion() ? 'auto' : 'smooth' });
  });
  const go = fn => () => { fn(); C.go('golive'); const b = $('#glBeat', C.main); if (b) b.focus({ preventScroll: true }); };
  const after = run.beats[L.at], skip = { label: 'Skip to the verdict', ghost: true, fn: () => leave(C) };
  if (L.end) C.dock([next]);
  else if (waiting) C.dock([{ label: 'Show choices', fn: () => showChoices(C) }, skip]);
  else if (after) C.dock([{ label: after.week !== (cur ? cur.week : 0) ? `Start week ${after.week}` : 'Later that week', fn: go(() => { L.at++; sfx(after.beat.tone === 'bad' ? 'alert' : after.beat.tone === 'good' ? 'success' : 'paper'); }) }, skip]);
  else C.dock([{ label: 'See how it ended', fn: go(() => { L.end = true; sfx(run.ending.tone === 'good' ? 'success' : run.ending.tone === 'bad' ? 'fail' : 'stamp'); }) }]);
  if (cur && !L.end && fresh) C.speaker(cur.beat.from, STATE[cur.beat.tone]);
}

// One line for the debrief's first card.
export function liveLine(C) {
  const L = C.R.live; if (!L || !L.end || !goLiveOn(C.sc)) return '';
  const run = playLive(C.sc, C.R, L.picks); if (!run.ending) return '';
  return `<p class="mute" id="liveLine" style="text-align:center">Go-live: <b>${esc(run.ending.title)}</b>. It's a story about your design, not part of the score.</p>`;
}
