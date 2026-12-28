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
// What's left on this step, in the bar beside Lock: one mark per part, and the next one to fill as a link to it. It only
// says whether a part is filled, never how good it is. parts: [{ ok, say, at, name }], say finishes "Next:".
export function nextUp(C, parts) {
  const row = C.dockEl, lock = C.dockBtns && C.dockBtns[0]; if (!row || !lock) return; const left = parts.filter(p => !p.ok), n = left[0];
  let el = $('.rd-next', row); if (!el) { el = document.createElement('div'); el.className = 'rd-next'; row.prepend(el); }
  const html = `<span class="pips" role="img" aria-label="${parts.length - left.length} of ${parts.length} parts filled">${parts.map(p => `<i class="${p.ok ? 'on' : ''}"></i>`).join('')}</span>${n ? `<button type="button">Next: ${esc(n.say)}</button>` : '<span>Every part is filled.</span>'}`;
  if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; } const b = $('button', el); if (b) b.onclick = () => { sfx('click'); goTo(C, n.at); };
  lock.classList.toggle('ghost', !!n); if (!n) C.R.lockAsk = '';
  C.part = { scr: C.R.scr, at: n ? n.at : '', n: parts.length - left.length + (n ? 1 : 0), of: parts.length }; C.shell.dataset.part = C.part.at; if (C.onPart) C.onPart(); // the coach's tip follows (round/coach.js)
}
// Takes the player to a part: into view, and into its field when it has one.
export function goTo(C, at) {
  const f = $(at, C.main); if (!f) return; const shut = f.closest('.shut'); if (shut) $('button', shut).click(); const box = f.closest('.stp-part') || f; try { f.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  scrollTo(box, 'center'); if (!calmMotion()) { box.classList.remove('stp-look'); void box.offsetWidth; box.classList.add('stp-look'); }
}
// Lock with parts still empty: says which, once. The next press goes on without them, because leaving one out is a choice.
export function lockAsIs(C, parts) {
  const left = parts.filter(p => !p.ok), key = left.map(p => p.name).join(', '); if (!left.length || C.R.lockAsk === C.R.scr + key) return true;
  C.R.lockAsk = C.R.scr + key; C.save(); C.toast(`Still empty: ${key}. Press again to lock it as it is.`); sfx('fail'); goTo(C, left[0].at); return false;
}
// A line from an earlier card, kept in view on the step that builds on it.
export const carry = (label, t) => (String(t || '').trim() ? `<p class="stp-carry"><b>${esc(label)}</b>${esc(String(t).trim())}</p>` : '');
export { $, $$, sfx, esc };
