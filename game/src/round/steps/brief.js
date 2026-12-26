// The brief: put a flag on what you'd check, and write down your first guess at the real problem. Both come back later.
import { useAI } from '../../core/ai.js';
import { SET } from '../../core/settings.js';
import { PRO } from '../../core/progress.js';
import { lastTakeaway, samLine, returnLine } from '../../core/takeaway.js';
import { firstName } from '../../core/text.js';
import { workOf } from '../../core/steps/work.js';
import { icon } from '../dom.js';
import { grow, $, $$, sfx, esc } from './ui.js';
import { placeOf } from '../floor.js';
import * as S from '../screens.js';

const sents = t => String(t || '').match(/[^.!?]+[.!?]+["”']?|[^.!?]+$/g) || [];
// Every line of the brief that can carry a flag: { id, t, at }. The same ids each time, so flags survive a reload.
export function briefLines(sc) { const b = sc.brief; return [...sents(b.situation).map((t, i) => ({ id: 's' + i, t: t.trim(), at: 'situation' })), ...sents(b.stated_ask).map((t, i) => ({ id: 'a' + i, t: t.trim(), at: 'ask' })), ...b.public_numbers.map((t, i) => ({ id: 'n' + i, t, at: 'number' }))]; }
export const flagged = (sc, R) => { const f = workOf(R).brief.flags; return briefLines(sc).filter(l => f.includes(l.id)); };
export function scrBrief(C) {
  const sc = C.sc, b = sc.brief, R = C.R, w = workOf(R).brief, claude = useAI(SET), L = briefLines(sc);
  // Your last takeaway comes back here, and the debrief checks it (core/takeaway.js). Fixed when the round starts.
  if (R.prevTake === undefined && !R.guided) { R.prevTake = lastTakeaway(PRO.hist); R.been = returnLine(PRO.hist, sc.id); C.save(); }
  const pt = R.prevTake, been = R.been, li = at => L.filter(l => l.at === at).map(l => `<button type="button" class="br-l${w.flags.includes(l.id) ? ' on' : ''}" data-fl="${l.id}" aria-pressed="${w.flags.includes(l.id)}">${esc(l.t)}</button>`).join(at === 'number' ? '' : ' ');
  C.main.innerHTML = `<div class="wrap"><div class="frame br">
    <div class="tag">Customer brief · tier ${sc.tier} · ${esc(sc.vertical)}${R.practice ? ' · practice' : ''}</div>
    <h1>${esc(sc.company)}</h1>${been ? `<p class="mute">${esc(been)}</p>` : ''}<p>${esc(b.company)}</p>
    <p class="br-how">Click a line to flag anything you'd want to check yourself. <span id="brN"></span></p>
    <p class="br-t">${li('situation')}</p>
    <h2>What they asked for</h2><blockquote class="br-t">${li('ask')}</blockquote>
    <h2>What you know</h2><div class="nums br-nums">${li('number')}</div>
    <div class="br-h"><label class="l" for="hunch">Your first guess at the real problem</label><textarea id="hunch" rows="2" maxlength="300" placeholder="You'll see how it held up at the end">${esc(w.hunch)}</textarea></div>
    <h2>What you'll do</h2><p>Ask around first. Then write down the real problem, plan what ships first, draw how it works, and say how you'd test it.</p>
    <p class="br-ex">${S.por(C, 'exec')}<span>At the end you explain it to <b>${esc(sc.executive.name)}</b>, ${esc(sc.executive.role)}. ${esc(firstName(sc.executive.name))} decides.</span></p>
    <h2>Who you can talk to</h2><div class="who-list">${sc.cast.map(c => `<div class="p">${S.por(C, c.id)}<span><b>${esc(c.name)}</b>, ${esc(c.role)}<br><span class="mute" style="font-size:13px">${esc(placeOf(sc, c))}</span></span></div>`).join('')}</div>
    <p class="mute" style="margin-top:12px">${b.question_budget} questions. About ${b.time_box_minutes} minutes in all. The clock runs only while you play.</p>
    <div class="modeline">${icon('icon_star')}<span><b>Stakeholders: ${claude ? 'played by Claude' : 'scripted'}</b><br>${claude
      ? 'People answer in their own words; a hidden referee decides what each question earns.'
      : 'People answer from what they know. Ask about one thing at a time, in your own words.'}</span></div>
    ${pt ? `<div class="dlg take-back">${S.por(C, 'teammate', 'talk')}<div><div class="np">Sam Reyes<small>Your teammate</small></div><p class="say">${esc(samLine(pt))}</p></div></div>` : ''}
  </div></div>`;
  const count = () => { const n = w.flags.length; $('#brN', C.main).textContent = n ? `${n} in your notebook.` : ''; }; count();
  $$('[data-fl]', C.main).forEach(x => { x.onclick = () => { const id = x.dataset.fl, on = !w.flags.includes(id); w.flags = on ? [...w.flags, id].slice(-8) : w.flags.filter(f => f !== id); $$('[data-fl]', C.main).forEach(y => { const o = w.flags.includes(y.dataset.fl); y.classList.toggle('on', o); y.setAttribute('aria-pressed', o); }); sfx(on ? 'pop' : 'click'); C.save(); count(); }; });
  const h = $('#hunch', C.main); h.oninput = () => { w.hunch = h.value; C.save(); }; grow(h);
  C.dock([{ label: 'Start discovery', fn: () => { C.go('discovery'); sfx('paper'); } }, { label: 'Leave', ghost: true, fn: () => C.leaveAsk() }]);
}
