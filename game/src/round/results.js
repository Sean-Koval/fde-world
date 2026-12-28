// The results open on the one thing to work on: the weakest part, what the player wrote there beside what a stronger answer adds,
// and the press that acts on it. What it picks and why: core/onething.js.
import { esc } from '../core/text.js';
import { oneThing, fourSays, PRAISED, TRY } from '../core/onething.js';
import { draftFields, draftLine, DRAFT_LABEL } from '../core/redraft.js';
import { $, glyph } from './dom.js';
import './results.css';

const own = l => l.map(x => `<small>${esc(x.label)}</small><q>${esc(x.text)}</q>`).join('');
export function oneThingHTML(C, wait) {
  const R = C.R, o = oneThing(C.sc, R); if (!o) return '';
  // Past "Compare with a 4" the player has seen a 4's cards, so the card can put one beside theirs.
  const four = (R.rev || 0) >= 3 ? fourSays(C.sc, o.k) : [];
  const go = `${o.draft ? `<button type="button" class="btn ghost sm" data-onedraft>Rewrite it now · 3 min</button>` : ''}${o.lesson && !R.guided ? `<button type="button" class="btn ghost sm" data-lesson="${o.lesson.id}">Lesson: ${esc(o.lesson.title)}</button>` : ''}`;
  const d = R.d2 && R.d2.done && R.d2.k === o.k ? `<p class="rs-done">You rewrote it: ${R.d2.before.toFixed(2)} to ${R.d2.after.toFixed(2)} on the scripted checks.</p>` : '';
  return `<section class="frame rs-one${wait ? ' wait' : ''}" id="oneThing" aria-labelledby="oneH"><div class="tag">${o.strong ? 'Nothing held you back. The one thing to sharpen' : 'The one thing to work on'}</div>
    <h1 id="oneH">${esc(o.label)} <small>${o.score.toFixed(2)} of 4, your lowest part</small></h1>
    <div class="rs-two"><div class="rs-you"><h2>Your words</h2>${own(o.said) || `<p>${o.k === 'discovery' ? 'You asked no questions.' : 'You left this blank.'}</p>`}</div>
      <div class="rs-add"><h2>What a stronger answer adds</h2><p>${esc(o.adds)}</p>${own(four)}<small>Try this next time</small><p>${esc(o.tip)}</p></div></div>
    ${go || d ? `<div class="rs-go">${d}${go}</div>` : ''}</section>`;
}
// Above the takeaway box: what this round says it should be about.
export function takePrompt(C) {
  const o = oneThing(C.sc, C.R);
  return `<p class="mute">One thing you'll do differently next round.${o ? ` Your lowest part was ${esc(o.label.toLowerCase())}, so start there. Sam reads it back to you at the next company.` : ''}</p>`;
}
export function bindOneThing(C, openDraft) { const b = $('[data-onedraft]', C.main); if (b) b.onclick = () => openDraft(oneThing(C.sc, C.R).k); }

// Second draft (core/redraft.js): one rewrite of the weakest card, after the phase scores and before a 4 is shown. The advice stands
// beside the boxes while they are being filled; once it is scored, the first words stand beside the new ones.
const same = t => String(t || '').replace(/\s+/g, ' ').trim();
export function draftBlock(sc, R, r) {
  const d = R.d2; if (!d || d.skipped && !d.done) return '';
  const lab = DRAFT_LABEL[d.k] || 'card', all = draftFields(d.k, R, sc);
  if (d.done) {
    const up = d.after > d.before, cls = up ? 'good' : d.after === d.before ? 'mid' : 'bad', now = f => (d.vals || {})[f.path] ?? f.value, moved = all.filter(f => same(now(f)) !== same(f.value));
    return `<div class="frame sec d2 d2-done" id="d2"><div class="tag">Second draft · ${esc(lab)}</div>
      <div class="d2-score ${cls}"><span>${d.before.toFixed(2)}</span><b aria-hidden="true">${glyph('next')}</b><span class="d2-after">${d.after.toFixed(2)}</span></div>
      <p style="text-align:center">${esc(draftLine(d))}</p>${d.after < 4 && d.gap ? `<div class="g"><small class="lab">What would move it further</small> ${esc(d.gap)}</div>` : ''}
      ${moved.length ? `<div class="d2-ba"><b>First draft</b><b>Second draft</b>${moved.map(f => `<div><small>${esc(f.label)}</small>${esc(f.value) || '<i>Blank</i>'}</div><div class="new"><small>${esc(f.label)}</small>${esc(now(f)) || '<i>Blank</i>'}</div>`).join('')}</div>` : '<p class="mute">You left the words as they were.</p>'}
      <p class="mute sm">Practice only: the committee's verdict and your record stay as they were.</p></div>`;
  }
  const add = (r.add && r.add[d.k]) || (r.gap || {})[d.k] || '';
  const short = all.filter(f => f.rows < 3), last = short.length % 2 ? short[short.length - 1] : null; // an odd one out takes the whole row
  const fields = all.map((f, i) => `<div class="d2-f${f.rows > 2 || f === last ? ' wide' : ''}"><label class="l" for="d2-${i}">${esc(f.label)}</label>${f.asked ? `<p class="mute sm d2-ask">${esc(f.asked)}</p>` : ''}<textarea id="d2-${i}" data-d2="${esc(f.path)}" rows="${f.rows}">${esc((d.vals || {})[f.path] ?? f.value)}</textarea></div>`).join('');
  return `<div class="frame sec d2 d2-open" id="d2"><div class="d2-side"><div class="tag">Second draft</div><h1>Rewrite your ${esc(lab.toLowerCase())}</h1><p class="d2-clock"><span id="d2clock" aria-live="off"></span></p>
      ${add && !PRAISED.test(add) ? `<h2>What a 4 would add</h2><p>${esc(add)}</p>` : ''}<h2>Try this</h2><p>${esc(TRY[d.k] || '')}</p>
      <p class="mute sm">Your score stays as it is. This shows how far one rewrite goes, before you see what a 4 writes.</p></div>
    <div class="d2-fs">${fields}</div></div>`;
}
