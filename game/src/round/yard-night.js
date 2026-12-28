// Night Run on screen: the job's track with a lever at every point where something can go wrong. Set the levers, go
// home, and watch the night: how many records are through, hour by hour, and what the job did each time it met trouble.
// Rules: core/yard-night.js.
import { esc } from '../core/text.js';
import { SYSTEMS, rankOf, finishRound, secondRun, setDefended, roundSystem } from '../core/yard.js';
import { nightJob, runNight, nightDefence, nightWhy, nightPattern, jobDials, dialById, optOf, RISKS, RISKS_SHORT, START, END, clock, count } from '../core/yard-night.js';
import { newSeed, defendSet, defended } from '../core/side.js';
import { factsHTML, feedHTML, runFeed, scoreHTML, defendHTML, bindDefend, refocus, still } from './side.js';
import { $, $$, sfx } from './dom.js';
import { earning } from './sidekit.js';
import { spotOf } from '../core/yard-spot.js';

const sys = id => SYSTEMS.find(s => s.id === id), ORDER = ['load', 'speed', 'slow', 'twice', 'bad', 'save', 'tell'];
let lastSys = null;
export function newNight(sysId = null) {
  const seed = newSeed(), id = sysId || roundSystem(seed, lastSys); lastSys = id;
  return { game: 'night', sys: id, seed, lv: rankOf().i, plan: {}, at: null, phase: 'set', tries: 0, run: null, def: null, out: null };
}
const jobs = new Map();
export const jobOf = st => { const k = `${st.sys}:${st.seed}:${st.lv}`; if (!jobs.has(k)) { jobs.clear(); jobs.set(k, nightJob(st.sys, st.seed, st.lv)); } return jobs.get(k); };
const stations = job => { const d = jobDials(job); return ORDER.map(id => d.find(x => x.id === id)).filter(Boolean); };
const ready = (st, job) => stations(job).every(d => st.plan[d.id]);

function headHTML(st, job) {
  return `<div class="yn-head"><div><span class="cr-tag">${esc(sys(st.sys).name)}</span><b>${esc(job.what)}</b></div>
    <dl><div><dt>To move</dt><dd>${count(job.n)}</dd></div><div><dt>Starts</dt><dd>${clock(START)}</dd></div><div><dt>Needed by</dt><dd>${clock(job.due)}</dd></div><div><dt>They allow</dt><dd>${count(job.limit)} an hour</dd></div></dl></div>`;
}
const risksHTML = job => `<div class="yn-risks"><span>What has gone wrong here before. Expect some of it tonight:</span>${job.risks.map(k => `<i>${esc(RISKS[k])}</i>`).join('')}<p>${esc(job.risks.map(k => RISKS_SHORT[k]).join(', ').replace(/^./, c => c.toUpperCase()))}.</p></div>`;
function trackHTML(st, job) {
  const S = stations(job), live = st.phase === 'set', at = live ? st.at || S[0].id : null;
  return `<div class="yn-track${live ? '' : ' ran'}" role="group" aria-label="The job, step by step">${S.map(d => { const v = st.plan[d.id], k = v ? d.opts.findIndex(o => o.id === v) : -1;
    return `<button class="yn-stop${at === d.id ? ' on' : ''}${v ? ' set' : ''}" data-dial="${d.id}" aria-pressed="${at === d.id}"${live ? '' : ' disabled'}><span class="yn-lever p${k}" aria-hidden="true"><i></i><u></u></span><b data-tiny="${esc(d.tiny)}"><span>${esc(d.name)}</span></b><span class="yn-now">${v ? esc(d.opts[k].short) : 'not set'}</span></button>`; }).join('')}</div>`;
}
function dialHTML(st, job) {
  const d = dialById(st.at || stations(job)[0].id), v = st.plan[d.id], all = ready(st, job);
  return `<div class="yn-dial"><div class="yn-ask">${esc(d.ask)}</div><div class="yn-opts">${d.opts.map((o, k) => `<button data-set="${o.id}" class="${v === o.id ? 'on' : ''}" aria-pressed="${v === o.id}"><kbd>${k + 1}</kbd><span>${esc(o.say)}</span></button>`).join('')}</div>
    <div class="ym-bf"><button class="btn${all ? '' : ' ghost'}" id="ynRun"${all ? '' : ' disabled'}>Go home and let it run</button><span class="ym-tip">${all ? 'You can still change any of them.' : `${stations(job).filter(x => st.plan[x.id]).length} of ${stations(job).length} set`}</span></div></div>`;
}

/* ---------- the night, hour by hour ---------- */
let W = 860, H = 210; const L = 58, B0 = 30, T = 14, fit = () => { const small = innerWidth <= 700; W = small ? 420 : 860; H = small ? 190 : 210; };
const X = m => L + (m - START) / (END - START) * (W - L - 14), Y = (job, n) => H - B0 - Math.min(1, n / job.n) * (H - B0 - T);
function chartHTML(st, job, upto = END) {
  fit(); const R = st.run, pts = R.curve.map((n, k) => [START + k * 10, n]).filter(p => p[0] <= upto);
  const line = pts.map((p, k) => `${k ? 'L' : 'M'}${X(p[0]).toFixed(1)} ${Y(job, p[1]).toFixed(1)}`).join('');
  const hours = [...Array(12).keys()].map(h => START + h * 60);
  return `<svg class="yn-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(job.unit)} through, hour by hour">
    ${hours.map(m => `<line class="g" x1="${X(m)}" x2="${X(m)}" y1="${T}" y2="${H - B0}"/>${(m - START) % (W < 500 ? 180 : 120) ? '' : `<text x="${X(m)}" y="${H - 10}" text-anchor="${m === START ? 'start' : 'middle'}">${clock(m).replace(':00', '')}</text>`}`).join('')}
    <line class="full" x1="${L}" x2="${W - 14}" y1="${T}" y2="${T}"/><text x="${L - 8}" y="${T + 5}" text-anchor="end">${count(job.n)}</text><text x="${L - 8}" y="${H - B0 + 4}" text-anchor="end">0</text>
    <g class="due"><line x1="${X(job.due)}" x2="${X(job.due)}" y1="${T}" y2="${H - B0}"/><text x="${X(job.due) + (X(job.due) > W - 70 ? -6 : 6)}" y="${H - B0 - 8}"${X(job.due) > W - 70 ? ' text-anchor="end"' : ''}>needed</text></g>
    <path class="area" d="${line ? `${line}L${X(pts.at(-1)[0])} ${H - B0}L${L} ${H - B0}Z` : ''}"/><path class="ln" d="${line}"/>
    <g class="marks">${R.feed.filter(f => f.tone && f.m <= upto).map(f => mark(st, job, f)).join('')}</g></svg>`;
}
const mark = (st, job, f) => { const k = Math.min(st.run.curve.length - 1, Math.max(0, Math.round((f.m - START) / 10))); return `<rect class="${f.tone}" x="${X(Math.min(f.m, END)) - 5}" y="${Y(job, st.run.curve[k]) - 5}" width="10" height="10"/>`; };

export function nightHTML(st) {
  const job = jobOf(st), S = sys(st.sys);
  if (st.phase === 'done') return resultHTML(st, job, S);
  if (st.phase === 'why') return `${headHTML(st, job)}${defendHTML(st.def, `${job.who} asks`)}`;
  if (st.phase === 'run') return `${headHTML(st, job)}<div class="yn-night">${chartHTML(st, job, START)}</div>${trackHTML(st, job)}${feedHTML('The night')}`;
  if (st.phase === 'broke') return `${headHTML(st, job)}<div class="cr-card ym-broke"><div class="cr-title">${st.run.faults.length === 1 ? 'One thing' : `${st.run.faults.length} things`} went wrong</div>${st.run.faults.map(f => `<div class="ym-fail"><p>${esc(f.text)}</p></div>`).join('')}
      <div class="row"><button class="btn" data-rewire>Change the levers and run it again</button><button class="btn ghost" data-take>Leave it there</button></div><p class="mute sm">The same night again. A second run earns one star less than it would have the first time.</p></div><div class="yn-night">${chartHTML(st, job)}</div>`;
  return `${headHTML(st, job)}<p class="yd-goal">Set the levers, then go home. The job has to be done by ${clock(job.due)} with nobody watching it.</p>${risksHTML(job)}${factsHTML(job.facts, 'What they told you')}<div class="yn-deck">${trackHTML(st, job)}${dialHTML(st, job)}</div>`;
}
const AREA = { speed: 0, slow: 0, load: 1, twice: 1, bad: 1, save: 1, tell: 2 };
function resultHTML(st, job, S) {
  const o = st.out, R = st.run, lines = [], hit = new Set(R.faults.map(f => AREA[f.dial]));
  const good = [['Ready in time.', R.finish ? `Done at ${clock(R.finish)}, and they needed it by ${clock(job.due)}.` : 'They had what they needed.'], ['Right, and only once.', `${count(R.done - R.parked)} ${job.unit}, none of them twice${R.parked ? `, and ${count(R.parked)} on a list for someone to look at` : ''}.`], ['The right people knew.', 'Whoever had to hear about it did, and everyone else slept.']];
  const order = [0, 1, 2].sort((a, b) => hit.has(a) - hit.has(b)); for (let k = 0; k < o.stars; k++) lines.push({ on: true, label: good[order[k]][0], why: good[order[k]][1] });
  R.faults.slice(0, 3 - lines.length).forEach(f => lines.push({ on: false, label: `${dialById(f.dial).name}.`, why: f.text }));
  if (lines.length < 3) lines.push({ on: false, label: 'It took two nights.', why: 'The first one left them with something to clean up.' });
  // open: whatever hurt, tonight or on the first night
  const hurtBy = (R, d) => R.faults.find(f => f.dial === d.id), rows = stations(job).map(d => ({ d, now: hurtBy(R, d), was: hurtBy(st.first || R, d) })).sort((a, b) => !!b.was - !!a.was).map(({ d, now, was }) => { const mine = st.plan[d.id], best = job.best[d.id], same = mine === best;
    return `<details class="ym-why${now ? ' no' : ''}"${now || was ? ' open' : ''}><summary><b>${esc(d.name)}</b> ${esc(optOf(d.id, mine).short)}${same ? '' : now ? '' : ' · got away with it'}</summary><div class="ym-wg">${now || was ? `<p><b>What broke:</b> ${esc((now || was).text)}</p>` : ''}<p><b>Why:</b> ${esc(nightWhy(job, d.id))}</p>${same ? '' : `<p><b>Fits this job:</b> ${esc(optOf(d.id, best).say)}</p>`}<p class="ym-spot"><b>At a customer:</b> ${esc(spotOf('night', d.id))}</p></div></details>`; }).join('');
  return `${scoreHTML({ title: o.stars === 3 ? 'A quiet night' : o.stars ? 'They got by' : 'A bad night', lines, best: o.best, defended: defended(st.def.qs, st.def.picks) })}${st.rankLine || ''}
    <div class="yn-night">${chartHTML(st, job)}</div><div class="ym-whys">${rows}</div><div class="yd-take"><b>Take this with you</b><p>${esc(nightPattern(job, (st.first || st.run).faults).text)}</p></div>
    <div class="row yd-foot"><button class="btn" data-again>Another night</button><button class="btn ghost sm" data-back>Back to the yard</button></div>`;
}

export function bindNight(C, pane, { open, foot, rankLine, progress }) {
  const st = C.yard, job = jobOf(st), redraw = sel => { open(C); refocus(sel); }, S = stations(job);
  pane.classList.add('yn-pane');
  if (st.phase === 'done') { foot(C, pane, newNight); return; }
  if (st.phase === 'why') {
    const keys = bindDefend(pane, st.def, redraw, () => { st.phase = 'done'; if (defended(st.def.qs, st.def.picks)) earning(() => setDefended(st.sys)); progress(); open(C); pane.scrollTop = 0; refocus('[data-again]'); });
    pane.onkeydown = e => { keys(e); }; return;
  }
  const end = () => { st.out = finishRound('nights', st.sys, st.seed, st.tries > 1 ? secondRun(st.first.stars, st.run.stars) : st.run.stars, st.first.faults[0]?.dial); st.rankLine = rankLine(st.out); progress(); st.def = { qs: defendSet(st.seed, nightDefence(job)), picks: [], i: 0 }; st.phase = 'why'; open(C); pane.scrollTop = 0; refocus('[data-why="0"]'); };
  if (st.phase === 'broke') {
    $('[data-rewire]', pane).onclick = () => { sfx('paper'); st.phase = 'set'; redraw(`[data-dial="${st.at || S[0].id}"]`); };
    $('[data-take]', pane).onclick = end; return;
  }
  if (st.phase === 'run') { playNight(pane, st, job, () => { if (st.run.faults.length && st.tries < 2) { st.phase = 'broke'; sfx('fail'); open(C); pane.scrollTop = 0; refocus('[data-rewire]'); } else end(); }); return; }

  const at = () => st.at || S[0].id;
  const set = v => { const d = dialById(at()); if (!d.opts.some(o => o.id === v)) return; const was = st.plan[d.id]; st.plan[d.id] = v; sfx('door');
    const nx = S.find(x => !st.plan[x.id]); if (!was && nx) { st.at = nx.id; redraw(`[data-set="${nx.opts[0].id}"]`); } else redraw(nx || was ? `[data-set="${v}"]` : '#ynRun'); };
  const go = k => { st.at = S[(k + S.length) % S.length].id; sfx('click'); redraw(`[data-dial="${st.at}"]`); };
  $$('[data-dial]', pane).forEach(b => { b.onclick = () => go(S.findIndex(d => d.id === b.dataset.dial)); });
  $$('[data-set]', pane).forEach(b => { b.onclick = () => set(b.dataset.set); });
  $('#ynRun', pane).onclick = () => { if (!ready(st, job)) return; st.run = runNight(job, st.plan); st.first ||= st.run; st.tries++; st.phase = 'run'; sfx('door'); open(C); pane.scrollTop = 0; };
  pane.onkeydown = e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = S.findIndex(d => d.id === at());
    if (/^[1-3]$/.test(e.key)) { e.preventDefault(); set(dialById(at()).opts[+e.key - 1].id); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(k + (e.key === 'ArrowRight' ? 1 : -1)); }
  };
}
// The clock moves on to each thing that happens; the line on the chart follows it. On the track, the point that had to
// deal with it lights up: green if it coped, red with its lever down if it made things worse.
function lamps(pane, R) {
  const L = R.log.filter(l => l.dial && (l.role === 'event' || l.role === 'flaw')); let k = 0;
  return m => { for (; k < L.length && L[k].m <= m; k++) { const l = L[k], b = $(`[data-dial="${l.dial}"]`, pane); if (!b) continue; const bad = l.role === 'flaw' || l.good === false; b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); b.classList.toggle('bad', bad || b.classList.contains('bad')); } };
}
function playNight(pane, st, job, done) {
  const box = $('.yn-night', pane); let head = START, raf = 0;
  const to = m => { cancelAnimationFrame(raf); const from = head, t0 = performance.now(), D = 260 + Math.min(900, (m - from) * 4);
    const tick = t => { if (!box.isConnected) return; const k = Math.min(1, (t - t0) / D); head = from + (m - from) * k; box.innerHTML = chartHTML(st, job, head); if (k < 1) raf = requestAnimationFrame(tick); }; if (still()) { head = m; box.innerHTML = chartHTML(st, job, m); } else raf = requestAnimationFrame(tick); };
  const F = st.run.feed, light = lamps(pane, st.run); runFeed(pane, F.map((f, k) => ({ ...f, hold: Math.max(320, 200 + Math.min(320, ((F[k + 1]?.m ?? f.m) - f.m) * 1.5)) + (f.tone === 'bad' ? 260 : 0) })), { onStep: (k, e) => { to(e.m); light(e.m); }, onDone: () => { if (still()) done(); else setTimeout(() => { if (box.isConnected) done(); }, 900); } });
}
