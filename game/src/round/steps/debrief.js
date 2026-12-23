// Debrief pieces for the hands-on steps: the player's board beside a 4's with every real case on it, their eval set
// against what it could show, the round's turning points, and the card they'd have fixed first.
import { DIMS } from '../../core/scoring.js';
import { firstName } from '../../core/text.js';
import { workOf, boardFromText } from '../../core/steps/work.js';
import { drawn, cleanBoard, tidy } from '../../core/steps/board.js';
import { runCase } from '../../core/steps/cases.js';
import { launchWeek, moments } from '../../core/steps/replay.js';
import { evidenceCards, readEvidence } from '../../core/steps/evidence.js';
import { cheatsOf } from '../../core/steps/gaming.js';
import { person } from '../../core/round-state.js';
import { mountBoard } from './boardview.js';
import { $, $$, sfx, esc } from './ui.js';
import { fold, side } from '../screens.js';

const FIX = [['problem', 'The problem'], ['plan', 'The plan'], ['design', 'The design'], ['evals', 'The evals'], ['exec', 'The explanation']];
export const fixPick = R => `<div class="db-fix"><h2>While they talk</h2><p>If you had ten more minutes, which would you go back to?</p><div role="radiogroup" aria-label="What you would go back to">${FIX.map(([k, l]) => `<button type="button" role="radio" data-fix="${k}" aria-checked="${workOf(R).fix === k}" class="${workOf(R).fix === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>`;
export function bindFix(C) { const w = workOf(C.R), all = $$('[data-fix]', C.main); all.forEach(b => { b.onclick = () => { w.fix = b.dataset.fix; all.forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); sfx('click'); C.save(); }; }); }
export function fixLine(R, r) {
  const k = workOf(R).fix; if (!k || !r) return ''; const low = FIX.map(([d]) => [d, r.fin[d]]).filter(x => typeof x[1] === 'number').sort((a, b) => a[1] - b[1]), name = d => (FIX.find(f => f[0] === d) || ['', d])[1].toLowerCase();
  return low[0][0] === k || r.fin[k] - low[0][1] < 0.2 ? `You said you'd go back to ${name(k)}. So would the committee.` : `You said you'd go back to ${name(k)} (${r.fin[k].toFixed(2)}). The committee would start with ${name(low[0][0])} (${low[0][1].toFixed(2)}).`;
}
// The turning points, in order, in the player's own words.
export function momentsHTML(sc, R) {
  const m = moments(sc, R); if (m.length < 2) return ''; return side('Your round, decision by decision', `<ol class="db-m">${m.map(x => `<li class="${x.ok === true ? 'ok' : x.ok === false ? 'no' : ''}"><small>${esc(x.step)}${x.at ? ` · ${esc(x.at)}` : ''}</small><b>${esc(x.t)}</b>${x.say ? `<q>${esc(x.say)}</q>` : ''}${x.then ? `<p>${esc(x.then)}</p>` : ''}</li>`).join('')}</ol>`);
}
// What the evidence wall and the cheats showed, once the answers are open.
export function evidenceHTML(sc, R) {
  const w = workOf(R); if (!w.done.problem) return ''; const e = readEvidence(sc, R, w), cards = evidenceCards(sc, R), bad = e ? e.wrong.map(id => cards.find(c => c.id === id)).filter(Boolean) : [], BN = { solid: 'Solid', unchecked: 'Unchecked', beside: 'Beside the point' }, away = cheatsOf(sc).filter(c => !(w.metric.caught || []).includes(c.id));
  if (!bad.length && !away.length) return ''; return side('Evidence and guardrails, looked at again', `${bad.length ? `<h3>Cards worth another look</h3>${bad.slice(0, 5).map(c => `<div class="miss"><div class="k">You filed it as ${BN[w.evidence.bins[c.id]]}</div>${esc(c.t)}</div>`).join('')}` : ''}${away.length ? `<h3>Who still got past your number</h3>${away.map(c => `<div class="miss"><div class="k">${esc(firstName(person(sc, c.who).name))}</div>${esc(c.t)}${(c.good || []).length ? `<div class="mute">What would have caught it: ${esc(c.good[0])}</div>` : ''}</div>`).join('')}` : ''}`);
}
// Both boards, and every case there is at this company, heard of or not.
export function boardsHTML(sc, R) {
  const w = workOf(R); if (!drawn(w.board)) return ''; const L = launchWeek(sc, R), held = L.filter(x => x.ok).length, new_ = L.filter(x => !x.heard);
  return side('What your board held', `<p class="mute">${held} of ${L.length} real cases.${new_.length ? ` ${new_.length} of them you never heard about.` : ''} Click one to walk it through.</p>
    <div class="db-c">${L.map(x => `<button type="button" class="${x.ok ? 'ok' : 'no'}" data-lw="${esc(x.id)}"><small>${x.ok ? 'Held' : 'Broke'}${x.heard ? '' : ' · new to you'}</small><b>${esc(x.name)}</b></button>`).join('')}</div>
    <div class="db-say" id="lwSay" aria-live="polite"></div><div class="db-tabs" role="tablist"><button type="button" role="tab" data-bt="you" aria-selected="true" class="on">Your board</button><button type="button" role="tab" data-bt="four" aria-selected="false">A 4's board</button></div><div id="dbB"></div>`);
}
export function bindBoards(C) {
  const el = $('#dbB', C.main); if (!el) return; const sc = C.sc, R = C.R, w = workOf(R), L = launchWeek(sc, R), four = tidy(cleanBoard((sc.steps && sc.steps.board) || boardFromText({ flow: ((sc.answer_key.design || {}).steps || []).join('\n') }))); let V = null, now = null, up = 'you';
  const show = k => { up = k; if (V) V.destroy(); el.innerHTML = ''; el.className = ''; V = mountBoard(el, { board: k === 'you' ? w.board : four, readOnly: true, maxScale: 1 }); $$('[data-bt]', C.main).forEach(b => { const on = b.dataset.bt === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); };
  show('you'); $$('[data-bt]', C.main).forEach(b => { b.onclick = () => { sfx('click'); show(b.dataset.bt); walk(); }; });
  $$('[data-lw]', C.main).forEach(b => { b.onclick = async () => { const x = L.find(q => q.id === b.dataset.lw); if (!x) return; now = x; show(up); $$('[data-lw]', C.main).forEach(z => z.classList.toggle('at', z === b)); walk(); }; });
  // The case walks whichever board is up, and the line under it says which one.
  function walk() {
    if (!now) return; const c = up === 'four' && ((sc.steps || {}).cases || []).find(q => q.id === now.id), r = c ? runCase(four, c) : null, x = r ? { ...now, ok: r.ok, at: r.at, path: r.path, line: r.line } : now;
    $('#lwSay', C.main).innerHTML = `<p><b>${esc(x.day)}.</b> ${esc(x.item)}</p><p class="${x.ok ? 'ok' : 'no'}"><b>${up === 'four' ? "On a 4's board:" : 'On your board:'}</b> ${esc(x.line)}</p>${!x.heard && x.src && x.src.q ? `<p class="mute">${esc(x.src.who)} would have told you: "${esc(x.src.q)}"</p>` : ''}`; V.play({ path: x.path || [], ok: x.ok, at: x.at }, {});
  }
}
void fold; void DIMS;
