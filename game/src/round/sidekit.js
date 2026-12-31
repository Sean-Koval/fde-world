// Your kit on screen: the card a side area gave you, on the matching step of an engagement; the word when you earn one;
// and, after a debrief, the area that practises your lowest part. What the cards are and why: core/sidekit.js.
import { esc } from '../core/text.js';
import { kitFor, kitCards, kitLine, practiceFor, PLACE } from '../core/sidekit.js';
import { faceOf } from './side.js';
import { $, toast } from './dom.js';

// step: plan | curve | design | evals. Nothing shows until you have earned a card for that step.
export function kitNote(step, C) {
  let k = null; try { k = kitFor(step, `${C.sc.id}:${C.R.started}`); } catch (e) { k = null; }
  if (!k) return '';
  return `<aside class="sk-note" data-kit="${k.id}" aria-label="From your kit">${faceOf(k.who.id, k.who.role, k.who.seed, 'talk', k.who.name)}<p><small>${esc(k.who.name)}, ${esc(PLACE[k.area])}</small>${esc(k.line)}</p></aside>`;
}
// Runs fn (which records a defended round) and says so if that put a new card in your kit.
const STEP = { plan: 'plan', curve: 'plan again after news', design: 'design', evals: 'plan the evals' };
export function earning(fn) {
  const had = new Set(kitCards().map(k => k.id)); fn();
  const got = kitCards().find(k => !had.has(k.id));
  if (got) toast($('#round'), `${got.who.name} gave you a card for your kit. It comes out at clients when you ${STEP[got.step]}.`);
}
// The cards you hold, under the service log (Career > Systems and the notebook).
export function kitHTML() {
  const own = kitCards();
  return `<div class="sk-kit"><h3>Your kit</h3><p class="mute sm">${esc(kitLine())}</p>${own.map(k => `<aside class="sk-note">${faceOf(k.who.id, k.who.role, k.who.seed, 'talk', k.who.name)}<p><small>${esc(k.who.name)}, for ${k.step === 'curve' ? 'planning again after news' : k.step === 'plan' ? 'the plan' : k.step === 'design' ? 'the design' : 'the evals'}</small>${esc(k.line)}</p></aside>`).join('')}</div>`;
}
// After a debrief: { html } for the area that practises the lowest part, or ''.
export function areaNext(r, C) {
  const p = practiceFor(r && r.fin, `${C.sc.id}:${C.R.started}`); if (!p) return '';
  return `<div class="miss sk-next"><div class="k">${esc(p.place)}</div>${esc(p.line)}</div>`;
}
