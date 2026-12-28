// The Spire's hands-on floors on screen: one board per job (core/tower-jobs.js), one commit, then what the setup did.
import './side.css';
import './tower-job.css';
import { esc } from '../core/text.js';
import { JOBS, LANES, DIALS, daysOf, dialRun, readyJob } from '../core/tower-jobs.js';
import { commitJob, askOne, tryJob, nextJob, masterOf, rulesOf } from '../core/tower.js';
import { $, $$, sfx, glyph } from './dom.js';
import { still, refocus } from './side.js';
import { lampsHTML, sayHTML } from './tower-case.js';

// What you have set but not committed. Not saved: a reload clears it.
let draft = null, fresh = false;
const draftOf = run => { const key = `${run.n}:${run.seed}`; if (!draft || draft.key !== key) draft = { key, p: run.board.t === 'dials' ? { set: [2, 0, 0, 0], est: '' } : run.board.t === 'slice' ? [] : (run.board.cards || run.board.need || run.board.spots).map(() => null) }; return draft; };
const usd = x => `$${Math.round(x).toLocaleString('en-US')}`;

// 12 x 12 glyphs, filled squares: [x, y, w, h]
const PIC = {
  act: [[1, 5, 8, 2], [6, 3, 2, 6], [8, 4, 2, 4]], ask: [[4, 1, 4, 4], [2, 7, 8, 4]], away: [[1, 5, 10, 2]],
  code: [[1, 5, 2, 2], [3, 3, 1, 2], [3, 7, 1, 2], [9, 5, 2, 2], [8, 3, 1, 2], [8, 7, 1, 2], [5, 2, 2, 8]], model: [[5, 0, 2, 12], [0, 5, 12, 2], [3, 3, 6, 6]], person: [[4, 1, 4, 4], [2, 7, 8, 4]],
};
const pic = id => (PIC[id] ? `<svg class="tj-gl" viewBox="0 0 12 12" aria-hidden="true">${PIC[id].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`).join('')}</svg>` : '');
const mark = m => `<i class="tj-mark ${m.ok ? 'ok' : 'no'}" role="img" aria-label="${m.ok ? 'Right' : 'Not right'}">${glyph(m.ok ? 'check' : 'close')}</i>`;

/* ---------- the board while you set it, and once it has run ---------- */
const lanesHTML = (b, k, v) => `<div class="tj-lanes" role="radiogroup" aria-label="${esc(b.cards[k].t)}">${LANES[b.t].map(([id, l]) => `<button role="radio" aria-checked="${v === id}" class="l-${id}" data-lane="${k}:${id}">${pic(id)}<span>${esc(l)}</span></button>`).join('')}</div>`;
function cardHTML(b, k, d, res) {
  const c = b.cards[k], m = res && res.marks[k], reply = b.t === 'bench';
  const what = reply ? `<p class="tj-ask">${esc(c.t)}</p><blockquote>${esc(c.d)}</blockquote>` : `<h4>${b.t === 'line' ? `<em>${k + 1}</em>` : ''}${esc(c.t)}</h4><p>${esc(c.d)}</p>`;
  const after = m ? `<div class="tj-out"><p class="tj-you">${mark(m)}<b>${esc(m.you)}</b>${m.ok ? '' : `<span>should be <b>${esc(m.right)}</b></span>`}</p><p>${esc(m.say)}</p><p class="tj-why">${esc(m.why)}</p></div>` : lanesHTML(b, k, d.p[k]);
  return `<li class="tj-card${m ? (m.ok ? ' ok' : ' no') : d.p[k] ? ' set' : ''}"${m && fresh && !still() ? ` style="animation-delay:${k * 160}ms"` : ''}>${what}${after}</li>`;
}
const paper = (cap, list) => `<div class="tj-facts"><b>${esc(cap)}</b><ul>${list.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;

function sliceHTML(b, d, res) {
  const ids = d.p, used = daysOf(b, ids), over = used > b.days;
  const bar = `<div class="tj-days${over ? ' over' : ''}"><span><b>${used}</b> of ${b.days} days${over ? `, ${used - b.days} too many` : ''}</span><i>${ids.map(id => { const p = b.pieces.find(x => x.id === id); return `<u style="flex:${p.days}" title="${esc(p.name)}">${p.days}</u>`; }).join('')}${used < b.days ? `<s style="flex:${b.days - used}"></s>` : ''}</i></div>`;
  return `${paper('What they told you', b.notes)}${bar}<ul class="tj-pieces">${b.pieces.map(p => { const on = ids.includes(p.id); return `<li><button role="checkbox" aria-checked="${on}" data-piece="${p.id}"${res ? ' disabled' : ''}><i aria-hidden="true">${on ? glyph('check') : ''}</i><span><b>${esc(p.name)}</b><small>${esc(p.d)}</small></span><em>${p.days} day${p.days === 1 ? '' : 's'}</em></button></li>`; }).join('')}</ul>`;
}

const meter = (label, now, goal, share, ok) => `<li class="${ok == null ? '' : ok ? 'ok' : 'no'}"><span>${label}</span><i><b style="width:${Math.max(2, Math.min(100, share * 100))}%"></b><u></u></i><em>${now}<small>${goal}</small></em></li>`;
function dialsHTML(b, d, run, res) {
  const show = res || (run.job.tried && d.ran) ? dialRun(b, res ? run.job.picks.set : d.ran) : null, g = b.goal, stale = show && !res && d.ran.join() !== d.p.set.join();
  const ok = show ? [show.cost <= g.cost, show.wait <= g.wait, show.pass >= g.pass, show.flight <= g.flight] : [];
  const M = b.models;
  const facts = `<div class="tj-facts"><b>What you know</b><ul><li>${b.day.toLocaleString('en-US')} ${esc(b.unit)} a day, ${b.peak} a second at the peak.</li><li>Each call: ${b.fixed.toLocaleString('en-US')} tokens of fixed instructions, ${b.input.toLocaleString('en-US')} of new text, ${b.out} written back. Cached instructions cost a tenth.</li><li>The three lookups take ${b.lookups.join(' s, ')} s. None needs another's answer.</li><li>A second read costs and takes as long as the first. On the unsure fifth it adds 3 points, on everything 4.</li></ul></div>`;
  const table = `<table class="cr-tbl"><thead><tr><th>Model</th><th>In, per million</th><th>Out, per million</th><th>Time</th><th>Passes</th></tr></thead><tbody>${M.map(m => `<tr><th>${m.name}</th><td>$${m.in}</td><td>$${m.out}</td><td>${m.secs} s</td><td>${m.pass}%</td></tr>`).join('')}</tbody></table>`;
  const dials = `<div class="tj-dials">${DIALS.map((x, i) => `<div class="tj-dial" role="radiogroup" aria-label="${x.name}"><b>${x.name}</b>${x.opts.map((o, v) => `<button role="radio" aria-checked="${(res ? run.job.picks.set : d.p.set)[i] === v}" data-dial="${i}:${v}"${res ? ' disabled' : ''}>${o}</button>`).join('')}</div>`).join('')}</div>`;
  const meters = `<ul class="tj-meters${stale ? ' stale' : ''}">${meter('Cost a month', show ? usd(show.cost) : '?', `${usd(g.cost)} or less`, show ? show.cost / g.cost / 1.6 : 0, show ? ok[0] : null)}${meter('Wait', show ? `${show.wait} s` : '?', `${g.wait} s or less`, show ? show.wait / g.wait / 1.6 : 0, show ? ok[1] : null)}${meter('Passes', show ? `${show.pass}%` : '?', `${g.pass}% or more`, show ? 0.625 + (show.pass - g.pass) / 24 : 0, show ? ok[2] : null)}${b.m >= 5 ? meter('Calls at once', show ? `${show.flight}` : '?', `${g.flight} or fewer`, show ? show.flight / g.flight / 1.6 : 0, show ? ok[3] : null) : ''}</ul>`;
  const est = res ? '' : `<div class="tj-est"><label for="tjEst">Your estimate of the monthly bill</label><span>$<input id="tjEst" inputmode="numeric" autocomplete="off" value="${esc(d.p.est)}"></span><small>Within 20% earns a mark.</small></div>`;
  const dry = res ? '' : `<div class="tj-dry"><button class="btn ghost sm" id="tjTry"${run.job.tried ? ' disabled' : ''}>${run.job.tried ? 'Dry run used' : 'Dry run (one only)'}</button><small>${stale ? 'These are the dry run\'s numbers. You have moved a dial since.' : run.job.tried && !d.ran ? 'You used your dry run before the page was reloaded.' : ''}</small></div>`;
  return `<div class="tj-desk"><div>${facts}${table}</div><div>${dials}${meters}${dry}${est}</div></div>`;
}

// the interview: what was said on the left, your problem statement on the right
const threeHTML = (k, opts, v, label) => `<div class="tj-three" role="radiogroup" aria-label="${esc(label)}">${opts.map((o, i) => `<button role="radio" aria-checked="${v === i}" data-pick="${k}:${i}">${esc(o)}</button>`).join('')}</div>`;
function askHTML(b, d, run) {
  const asked = run.job.asked || [], left = b.time - asked.length, name = b.who.split(',')[0];
  const talk = asked.map(id => b.qs.find(q => q.id === id)).map((q, i) => `<div class="tj-me">${esc(q.q)}</div><div class="tj-them${i === asked.length - 1 ? ' last' : ''}">${esc(q.a)}</div>`).join('');
  const more = left > 0 ? `<div class="tj-qs"><b>Ask ${esc(name)} <span>${left} question${left === 1 ? '' : 's'} left</span></b>${b.qs.filter(q => !asked.includes(q.id)).map(q => `<button data-ask="${q.id}">${esc(q.q)}</button>`).join('')}</div>` : `<p class="tj-time">${esc(name)} has to go. That was your time.</p>`;
  return `<div class="tj-booth"><div><div class="tj-talk">${talk || `<p class="tj-time">You have just sat down. ${b.time} questions, and ${b.need.length} lines to fill.</p>`}</div>${more}</div><div class="tj-page"><b>The problem, in your words</b>${b.need.map((n, k) => `<div class="tj-line"><h4>${esc(n.name)}</h4>${threeHTML(k, n.opts, d.p[k], n.name)}</div>`).join('')}</div></div>`;
}
// the design table: the places in order, each with the line that decides it
const wireHTML = (b, d) => `<ol class="tj-wire">${b.spots.map((x, k) => `<li class="${d.p[k] == null ? '' : 'set'}"><div><h4><em>${k + 1}</em>${esc(x.name)}</h4><p>${esc(x.note)}</p></div>${threeHTML(k, x.opts, d.p[k], x.name)}</li>`).join('')}</ol>`;

const NEED = { ask: 'Fill every line', wire: 'Choose a part for every place', gate: 'Set every pass', line: 'Staff every step', bench: 'Label every reply', slice: 'Pick at least one piece', dials: '' };
export function jobHTML(run, notes, res) {
  const b = run.board, J = JOBS[b.t], m = masterOf(run.n), d = draftOf(run), lanes = !!LANES[b.t], n = res ? res.marks.filter(x => x.ok).length : 0;
  const line = !res ? J.said : (n === res.marks.length ? m.right : n >= res.marks.length - 1 ? m.right.slice(1) : m.wrong)[run.seed % (n >= res.marks.length - 1 && n < res.marks.length ? 2 : 3)];
  const picks = !!(b.need || b.spots), left = (lanes || picks) && !res ? d.p.filter(x => x == null).length : 0, total = rulesOf(run.n).count;
  const board = picks ? (res ? '' : b.t === 'ask' ? askHTML(b, d, run) : wireHTML(b, d)) : b.t === 'slice' ? sliceHTML(b, res ? { p: run.job.picks } : d, res) : b.t === 'dials' ? dialsHTML(b, d, run, res)
    : `${b.facts ? paper('The facts it was given', b.facts) : ''}<ol class="tj-cards ${b.t}">${b.cards.map((_, k) => cardHTML(b, k, d, res)).join('')}</ol>`;
  const strike = res && b.attack ? `<div class="tj-attack"><b>The gate opens</b><p>${esc(b.attack)}</p></div>` : '';
  const verdicts = res && !lanes ? `<ul class="tj-verdicts">${res.marks.map((x, k) => `<li class="${x.ok ? 'ok' : 'no'}"${fresh && !still() ? ` style="animation-delay:${k * 160}ms"` : ''}>${mark(x)}<span><b>${esc(x.t)}</b> ${b.t === 'wire' ? `<em>${esc(x.you)}</em> ` : ''}${esc(x.say)}<small>${b.t === 'wire' && !x.ok ? `<b>${esc(x.right)}</b> fits better. ` : ''}${esc(x.why)}</small></span></li>`).join('')}</ul>` : '';
  const rest = run.questions.length;
  return `<div class="tc-top">${sayHTML(run, line, res ? (n >= res.marks.length - 1 ? 'happy' : 'worried') : 'talk')}${lampsHTML({ n: run.n, res: run.all, total }, 'opens the stairs')}</div>
    <div class="tj ${b.t}${res ? ' done' : ''}"><header><div><b>${esc(b.who)}</b><p>${esc(b.job)}</p></div><span>${res ? `${n} of ${res.marks.length}` : esc(J.what)}</span></header>
    ${strike}${res ? verdicts : ''}${board}${res && res.end ? `<p class="tj-end">${esc(res.end)}</p>` : ''}</div>
    ${res ? '' : notes}
    <div class="tj-foot">${res ? `<button class="btn" id="tjNext">${rest ? `Now ${rest} questions` : 'See how you did'}</button>` : `<button class="btn" id="tjGo"${lanes || picks ? (left ? ' disabled' : '') : readyJob(b, d.p) ? '' : ' disabled'}>${esc(J.go)}</button><span class="sm">${left ? `${NEED[b.t]}. ${left} to go.` : b.t === 'slice' && !d.p.length ? NEED.slice : ''}</span>`}<button class="btn ghost sm" id="twLeave">Stop for now</button></div>`;
}

export function bindJob(pane, run, redraw, finished, leave) {
  pane.classList.add('sd-pane', 'tw-pane', 'tj-pane');
  const b = run.board, d = draftOf(run), keep = (sel) => { const y = pane.scrollTop; redraw(); const p = $('#round .rd-sheet .pane'); if (p) p.scrollTop = y; refocus(sel); };
  $$('[data-lane]', pane).forEach(x => x.onclick = () => { const [k, id] = x.dataset.lane.split(':'); d.p[+k] = id; sfx('click'); keep(`[data-lane="${x.dataset.lane}"]`); });
  $$('[data-piece]', pane).forEach(x => x.onclick = () => { const id = x.dataset.piece; d.p = d.p.includes(id) ? d.p.filter(y => y !== id) : [...d.p, id]; sfx('click'); keep(`[data-piece="${id}"]`); });
  $$('[data-pick]', pane).forEach(x => x.onclick = () => { const [k, i] = x.dataset.pick.split(':').map(Number); d.p[k] = i; sfx('click'); keep(`[data-pick="${x.dataset.pick}"]`); });
  $$('[data-ask]', pane).forEach(x => x.onclick = () => { if (!askOne(x.dataset.ask)) return; sfx('blip'); keep('[data-ask]'); const p = $('#round .rd-sheet .pane'), at = p && $('.tj-them.last', p); if (at) at.scrollIntoView({ block: 'nearest' }); });
  const est = $('#tjEst', pane); if (est) est.oninput = () => { d.p.est = est.value.slice(0, 14); };
  $$('[data-dial]', pane).forEach(x => x.onclick = () => { const [i, v] = x.dataset.dial.split(':').map(Number); d.p.set[i] = v; sfx('click'); keep(`[data-dial="${x.dataset.dial}"]`); });
  const dry = $('#tjTry', pane); if (dry) dry.onclick = () => { if (!tryJob()) return; d.ran = [...d.p.set]; sfx('paper'); keep('#tjGo'); };
  // arrow keys move inside a group of choices, as in any radio group
  pane.onkeydown = e => { const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], g = e.target.closest?.('[role="radiogroup"]'); if (!dir || !g) return; const all = $$('[role="radio"]', g), at = all.indexOf(e.target); if (at < 0) return; e.preventDefault(); e.stopPropagation(); all[(at + dir + all.length) % all.length].click(); };
  const go = $('#tjGo', pane); if (go) go.onclick = () => {
    const r = commitJob(b.t === 'dials' ? { set: [...d.p.set], est: String(d.p.est) } : d.p); if (!r) return;
    sfx(r.marks.filter(x => x.ok).length >= r.marks.length - 1 ? 'success' : 'fail'); fresh = true; redraw(); fresh = false;
    const p = $('#round .rd-sheet .pane'); if (p) p.scrollTop = 0; refocus('#tjNext');
  };
  const nx = $('#tjNext', pane); if (nx) nx.onclick = () => { const r = nextJob(); if (!r) return; draft = null; sfx('paper'); if (r.more) { redraw(); refocus(['[data-opt="0"]', '#crAns']); } else finished(r); };
  const lv = $('#twLeave', pane); if (lv) lv.onclick = () => leave(lv);
}
// On the result page: each mark with its reason, folded, since the board has just shown them.
export const jobRecap = run => run.marks.map(m => `<div class="tc-recap ${m.ok ? 'ok' : 'no'}"><b>${glyph(m.ok ? 'check' : 'close')} ${esc(m.t)}${m.right && !m.ok ? `: ${esc(m.right.toLowerCase())}` : ''}</b><p>${esc(m.why)}</p></div>`).join('');
