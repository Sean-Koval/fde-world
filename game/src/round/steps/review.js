// Sam's review, at the board: your own drawing is up, Sam asks about it and points, and the judge's record is drawn out.
import { uiH } from '../../ui/scale.js';
import { SET, calmMotion } from '../../core/settings.js';
import { judgeCard, judgeQuestion, judgeSamples } from '../../core/evals.js';
import { MOOD_STATE } from '../../core/reactions.js';
import { firstName } from '../../core/text.js';
import { workOf } from '../../core/steps/work.js';
import { boardFromText } from '../../core/steps/work.js';
import { drawn, KINDS, WHOS } from '../../core/steps/board.js';
import { mountBoard } from './boardview.js';
import { typeOut } from '../dom.js';
import { grow, nextUp, $, $$, sfx, esc } from './ui.js';
import * as S from '../screens.js';
import { range } from '../../core/steps/evalset.js';
import { probeAt, exhibit, pieceShown, samOpens, quotes } from '../../core/samq.js';
import './review.css';

// A server round's pack carries the judge card the server worked out (the page has no answer key to work it from).
const judgeOf = sc => sc.pack ? (sc.judge || null) : judgeCard(sc);
// The piece a question is about: the one that shares most of its words, else the kind it names.
const bag = t => new Set((String(t || '').toLowerCase().match(/[a-z]{4,}/g) || []).map(x => x.replace(/(ing|ed|es|s)$/, '')).filter(x => !['what', 'when', 'your', 'does', 'this', 'that', 'with', 'they', 'from', 'would'].includes(x)));
export function pieceFor(b, q) {
  const Q = bag(q); let best = null, top = 1; for (const n of b.nodes) { const s = [...bag(`${n.t} ${n.fail || ''}`)].filter(x => Q.has(x)).length; if (s > top) { top = s; best = n.id; } } if (best) return best;
  const f = fn => (b.nodes.find(fn) || {}).id || null; if (/person|people|human|loop|who /i.test(q)) return f(n => n.who === 'person'); if (/judge|label|eval|example|cost|bill|model|upload|written|instruct|break|fail/i.test(q)) return f(n => n.who === 'model'); if (/write|tool|system|access/i.test(q)) return f(n => n.k === 'sys'); return null;
}
// People against people, the judge against people, and every real failure as a dot: let through or stopped.
const num = v => parseFloat(String(v).replace(/[^\d.]/g, '')) || 0;
const judgePic = j => { const F = +j.fails || 0, P = +j.passed || 0, bar = (l, v) => `<div class="jb"><span>${l}</span><i><u style="width:${num(v)}%"></u></i><b>${esc(v)}</b></div>`;
  return `<div class="jp"><p>${esc(j.items)}${j.base ? `. ${esc(j.fails)} of ${esc(j.n)} are real failures (${esc(j.base)}).` : ''}</p>${bar('Two people agree', j.hh)}${bar('The judge agrees with people', j.jh)}<div class="jk">Kappa ${esc(j.kappa)}</div>
    <div class="jf"><small>Every real failure in the set</small><div aria-hidden="true">${F <= 200 ? Array.from({ length: F }, (_, i) => `<i class="${i < P ? 'p' : ''}"></i>`).join('') : ''}</div><p><b>${esc(P)} of ${esc(F)}</b> got past the judge${j.fprCI ? ` (${esc(j.fpr)}, could be ${j.fprCI[0]}% to ${j.fprCI[1]}%)` : ''}</p></div></div>`; };

// The bars above already say how often everyone agreed, so Sam's words keep to where it came from and the question.
const short = q => String(q).replace(/ The two of them agreed[\s\S]*?, the judge passed [^.]*\./, '');

// Sam's words, with the player's own ones marked: only what really is on their board or in their set.
const marked = (q, at) => { const said = at && at.said && quotes(q).includes(at.said) ? at.said : ''; if (!said) return esc(q); const i = q.indexOf(said); return `${esc(q.slice(0, i - 1))}<mark class="rv-own">${esc(said)}</mark>${esc(q.slice(i + said.length + 1))}`; };
// The row a question about the test set or the call is about, the way the evals step drew it, with their bar on it.
const CALL = { ship: 'Ship it', more: 'Label more first', hold: 'Hold it back' }, scale = v => Math.max(0, Math.min(100, (v - 30) / 70 * 100));
function exhibitHTML(x) {
  if (!x) return ''; const ran = x.ok !== undefined, [lo, hi] = ran ? range(x.ok, x.n) : [0, 0], pt = ran ? 100 * x.ok / x.n : 0;
  return `<figure class="rv-ex"><figcaption><span>From your test set</span>${x.call ? `<b>Your call: ${CALL[x.call]}</b>` : ''}</figcaption><div class="rv-ext"><b>${esc(x.t)}</b><span>${ran ? `${x.ok} of ${x.n} right` : `${x.n} cases`}${x.out ? ', kept with people' : ''}</span></div>
    ${ran ? `<div class="ev-w" role="img" aria-label="${Math.round(pt)} percent, could be anywhere from ${Math.round(lo)} to ${Math.round(hi)}${x.bar ? `. Your bar is ${x.bar} percent` : ''}"><i style="left:${scale(lo)}%;width:${scale(hi) - scale(lo)}%"></i><s style="left:${scale(pt)}%"></s>${x.bar ? `<u style="left:${scale(x.bar)}%"></u>` : ''}</div><p class="rv-exk"><span>${Math.round(pt)}%, could be ${Math.round(lo)} to ${Math.round(hi)}</span>${x.bar ? `<span class="rv-bar">Your bar, ${x.bar}%</span>` : ''}</p>` : ''}</figure>`;
}

const pieceHTML = x => (x ? `<figure class="rv-ex k-${x.who || x.k}"><figcaption><span>On your board</span><b>${WHOS[x.who] || KINDS[x.k]}</b></figcaption><p>${esc(x.t)}</p>${x.fail ? `<p class="rv-fail"><b>If it breaks:</b> ${esc(x.fail)}</p>` : ''}</figure>` : '');

export function scrReview(C) {
  const R = C.R, w = workOf(R), jc = judgeOf(C.sc), said = R.reacts && R.reacts.sam, fresh = !!(said && C.samFresh); C.samFresh = false;
  if (!R.probes.length) { C.main.innerHTML = `<div class="wrap">${S.calmReact(C, 'design')}<div class="frame"><div class="dlg">${S.por(C, 'teammate', 'think', 'lg')}<div><div class="np">Sam Reyes<small>Your teammate, senior FDE</small></div><p class="say thinking"><span class="spin"></span>Sam is walking round your board.</p></div></div></div></div>`; C.speaker('teammate', 'think'); C.dock([]); return; }
  // Once Sam has replied, the answers are what they are: the replies react to them, and the button brings them in.
  const ro = said ? ' readonly aria-readonly="true"' : '', an = fresh && !calmMotion() ? ' anim' : '', reply = (r, k) => r ? S.reactHTML(C, r, 'reply' + an).replace('class="react', `style="animation-delay:${k * 0.35}s" class="react`) : '';
  const b = drawn(w.board) ? w.board : boardFromText(R.design), has = b.nodes.length > 0, at = R.probes.map(q => probeAt(R, q));
  C.main.innerHTML = `<div class="wrap stp-wide">${S.calmReact(C, 'design')}<div class="frame" id="dlgbox"><div class="dlg">${S.por(C, 'teammate', said ? said.overall.mood : 'talk', has ? '' : 'lg')}<div><div class="np">Sam Reyes<small>Your teammate · before the executive walks in</small></div><p class="say" id="say0"></p></div></div></div>
    <div class="rv-two${has ? '' : ' one'}">${has ? '<div class="rv-b" id="rvb"></div>' : ''}<div class="rv-q">
    ${R.probes.map((p, k) => `<div class="frame rv-c" data-q="${k}"><div class="tag">Sam asks</div><p class="say" id="pq${k}" style="min-height:0">${marked(p, at[k])}</p>${pieceHTML(pieceShown(R, at[k]))}${exhibitHTML(exhibit(R, at[k]))}<label class="sr" for="pa${k}">Your answer</label><textarea id="pa${k}" data-a="${k}" rows="3" placeholder="Your answer"${ro}>${esc(R.probeAns[k] || '')}</textarea>${said ? reply(said.lines[k], k) : ''}</div>`).join('')}
    ${jc ? `<div class="frame rv-c rv-j"><div class="tag">Sam's judge check</div>${w.evals.grader && w.evals.grader !== 'model' ? '<p class="jw">You kept the marking away from a model. Somebody will ask to swap one in, so I tried it.</p>' : ''}${judgePic(jc)}<p class="say" style="min-height:0">${esc(short(C.sc.answer_key ? judgeQuestion(C.sc, R) : (R.judgeQ || 'Can this judge gate the release?')))}</p><label class="sr" for="jca">Your call on the judge</label><textarea id="jca" rows="3" placeholder="Can it gate the release? What backs it up?"${ro}>${esc(R.judgeCall || '')}</textarea>${said ? reply(said.judge, R.probes.length) : ''}${SET.testing && !said && C.sc.answer_key ? '<div class="testing row"><button class="btn ghost sm" data-jfill="weak">Fill weak</button><button class="btn ghost sm" data-jfill="strong">Fill strong</button></div>' : ''}</div>` : ''}</div></div></div>`;
  // Hovering or focusing a question points at what it is about: the piece on the board, or the numbers in its own card.
  const cards = $$('.rv-c[data-q]', C.main), pieceOf = k => (at[k] ? at[k].node || null : pieceFor(b, R.probes[k])); let V = null;
  const show = k => { cards.forEach(q => q.classList.toggle('on', +q.dataset.q === k)); if (!V) return; const id = pieceOf(k); if (id) V.point(id); else V.clear(); };
  if (has) V = mountBoard($('#rvb', C.main), { board: b, readOnly: true, maxScale: 1, maxH: () => { try { return Math.max(260, uiH() - 330); } catch (e) { return 400; } } });
  cards.forEach(q => { q.addEventListener('focusin', () => show(+q.dataset.q)); q.addEventListener('pointerenter', () => { if (!C.typingField()) show(+q.dataset.q); }); });
  if (!said) setTimeout(() => { if (R.scr === 'review' && cards[0] && cards[0].isConnected && !S.narrow() && !cards.some(q => q.classList.contains('on'))) show(0); }, 700);
  const intro = samOpens(R, !!jc), s0 = $('#say0', C.main);
  if (said) s0.textContent = said.overall.line; else if (C.typeProbes) { C.typeProbes = false; C.speaker('teammate', 'talk'); typeOut(s0, intro, { tapTarget: $('#dlgbox', C.main) }).then(() => C.speaker('teammate', 'idle')); } else s0.textContent = intro;
  $$('.rv-q textarea', C.main).forEach(grow); const next = () => { if (!said && R.scr === 'review') { const l = S.reviewLeft(C, jc, false).map(x => x[0]); nextUp(C, [...R.probes.map((p, k) => `#pa${k}`), ...(jc ? ['#jca'] : [])].map((x, k) => ({ at: x, name: x, ok: !l.includes(x), say: x === '#jca' ? 'answer the judge check' : `answer question ${k + 1}` }))); } };
  if (!said) { $$('[data-a]', C.main).forEach(el => { el.addEventListener('input', () => { R.probeAns[+el.dataset.a] = el.value; C.save(); next(); }); }); const ja = $('#jca', C.main); if (ja) ja.addEventListener('input', () => { R.judgeCall = ja.value; C.save(); next(); }); $$('[data-jfill]', C.main).forEach(x => { x.onclick = () => { R.judgeCall = judgeSamples(C.sc)[x.dataset.jfill]; C.save(); C.render(); }; }); }
  if (fresh) { const first = $('.react.reply', C.main); try { first && first.scrollIntoView({ block: 'center', behavior: calmMotion() ? 'auto' : 'smooth' }); } catch (e) { /* jsdom */ } }
  // First press: Sam replies to each answer. Second press: the executive walks in.
  C.dock([{ label: said ? `Meet ${firstName(C.sc.executive.name)}` : "Hear Sam's reply", fn: () => {
    if (!R.reacts || !R.reacts.sam) { if (S.reviewLeft(C, jc, true)) return; if (C.samBusy) return; C.samBusy = true;
      S.reactionFor(C, 'sam').then(sr => { C.samBusy = false; if (C.R !== R) return; S.storeReact(C, 'sam', sr); C.samFresh = true; sfx('blip'); S.clearBubble(C); C.render(); C.speaker('teammate', MOOD_STATE[sr.overall.mood], sr.overall.mood); }); return; }
    sfx('door'); S.clearBubble(C); C.go('exec'); C.speaker('exec', 'arrive');
  } }]); next();
}
