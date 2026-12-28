// The results open on the one thing to work on: the weakest part, what the player wrote there beside what a stronger answer adds,
// and the press that acts on it. What it picks and why: core/onething.js.
import { esc } from '../core/text.js';
import { oneThing, fourSays } from '../core/onething.js';
import { $ } from './dom.js';
import './results.css';

const own = l => l.map(x => `<small>${esc(x.label)}</small><q>${esc(x.text)}</q>`).join('');
export function oneThingHTML(C, wait) {
  const R = C.R, o = oneThing(C.sc, R); if (!o) return '';
  // Past "Compare with a 4" the player has seen a 4's cards, so the card can put one beside theirs.
  const four = (R.rev || 0) >= 3 ? fourSays(C.sc, o.k) : [];
  const go = `${o.draft ? `<button type="button" class="btn ghost sm" data-onedraft>Rewrite it now · 3 min</button>` : ''}${o.lesson && !R.guided ? `<button type="button" class="btn ghost sm" data-lesson="${o.lesson.id}">Lesson: ${esc(o.lesson.title)}</button>` : ''}`;
  return `<section class="frame rs-one${wait ? ' wait' : ''}" id="oneThing" aria-labelledby="oneH"><div class="tag">${o.strong ? 'Nothing held you back. The one thing to sharpen' : 'The one thing to work on'}</div>
    <h1 id="oneH">${esc(o.label)} <small>${o.score.toFixed(2)} of 4, your lowest part</small></h1>
    <div class="rs-two"><div class="rs-you"><h2>Your words</h2>${own(o.said) || `<p>${o.k === 'discovery' ? 'You asked no questions.' : 'You left this blank.'}</p>`}</div>
      <div class="rs-add"><h2>What a stronger answer adds</h2><p>${esc(o.adds)}</p>${own(four)}<small>Try this next time</small><p>${esc(o.tip)}</p></div></div>
    ${go ? `<div class="rs-go">${go}</div>` : ''}</section>`;
}
// Above the takeaway box: what this round says it should be about.
export function takePrompt(C) {
  const o = oneThing(C.sc, C.R);
  return `<p class="mute">One thing you'll do differently next round.${o ? ` Your lowest part was ${esc(o.label.toLowerCase())}, so start there. Sam reads it back to you at the next company.` : ''}</p>`;
}
export function bindOneThing(C, openDraft) { const b = $('[data-onedraft]', C.main); if (b) b.onclick = () => openDraft(oneThing(C.sc, C.R).k); }
