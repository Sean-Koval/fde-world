// Small things every hands-on step shares: asking the hidden sheet (here or on the server), segments, a customer's line.
import { esc, firstName } from '../../core/text.js';
import { calmMotion } from '../../core/settings.js';
import { person } from '../../core/round-state.js';
import { stepAnswer } from '../../core/steps/calls.js';
import { srvStep } from '../../core/board.js';
import { useAI, aiServes, AI, withTimeout } from '../../core/ai.js';
import { SET } from '../../core/settings.js';
import { $, $$, sfx } from '../dom.js';

// The step's answer from the hidden sheet. In a server round the server holds the sheet and runs the same code.
export async function stepCall(C, what, arg = {}) {
  if (C.R.srv) { try { return await srvStep(C.sc, C.R, what, arg); } catch (e) { return null; } }
  return stepAnswer(C.sc, C.R, what, arg);
}
// A quick model reading, or null (no model, a slow one, a strange reply). Only ever used to accept the player's own words.
export async function quickRead(prompt, ms = 9000) {
  if (!useAI(SET) || !aiServes('quick')) return null;
  try { const v = await withTimeout(AI.fn.json(prompt, { modelTier: 'quick', cache: false }), ms); return v && typeof v === 'object' ? v : null; } catch (e) { return null; }
}
export const seg = (name, opts, v, attrs = '') => `<span class="stp-seg" role="radiogroup" aria-label="${esc(name)}" ${attrs}>${opts.map(([k, t, sub]) => `<button type="button" role="radio" aria-checked="${v === k}" class="${v === k ? 'on' : ''}" data-v="${k}"><b>${esc(t)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</button>`).join('')}</span>`;
// Presses and arrow keys in a segment; fn gets the value.
export function bindSeg(el, fn) {
  if (!el) return; const bs = $$('button', el), set = (b, f) => { bs.forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); }); sfx('click'); fn(isNaN(b.dataset.v) ? b.dataset.v : +b.dataset.v); if (f) b.focus(); };
  bs.forEach((b, k) => { b.onclick = () => set(b); b.onkeydown = e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); set(bs[(k + d + bs.length) % bs.length], true); } }; });
}
export const face = (C, id, mood = 'neutral', cls = '') => { const p = person(C.sc, id); return `<img class="por ${cls}" src="${C.portrait(id, mood)}" alt="${esc(p.name)}">`; };
export const nameOf = (C, id) => (id === 'teammate' ? 'Sam' : firstName(person(C.sc, id).name));
export const line = (C, id, t, mood = 'talk', cls = '') => `<div class="stp-line ${cls}">${face(C, id, mood, 'sm')}<p><b>${esc(nameOf(C, id))}</b>${esc(t)}</p></div>`;
export const scrollTo = (el, block = 'center') => { try { el && el.scrollIntoView({ block, behavior: calmMotion() ? 'auto' : 'smooth' }); } catch (e) { /* jsdom */ } };
export const grow = t => { if (!t) return; const f = () => { t.style.height = 'auto'; t.style.height = Math.min(260, t.scrollHeight + 4) + 'px'; }; t.addEventListener('input', f); requestAnimationFrame(f); };
export { $, $$, sfx, esc };
