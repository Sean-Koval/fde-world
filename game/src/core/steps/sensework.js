// The words on the hands-on pieces (a pile's name, a drawn step, what they said in the meeting) go through the same sense
// check as every other box (core/sense.js). Without this a pile called "asdf" became "100 past cases: 100 of asdf", which
// reads like a real eval plan. cleanHands(R, look, blank) returns { work, design, exec, fields }: copies with the words
// that say nothing taken out, and what is composed from them (syncDesign, said) written again without them. The round
// itself is never changed, and a round with nothing to take out comes back as it was.
import { workOf } from './work.js';
import { evalText, named } from './evalset.js';
import { boardText, drawn } from './board.js';
import { said } from './meeting.js';
import { HONEST } from '../sense.js';

const has = t => typeof t === 'string' && !!t.trim();
const COMPOSED = ['flow', 'tools', 'safety', 'cost'];
// "yes", "no", "good" on an arrow or a pile is a name there, not a throwaway word.
const LABEL = /^\W*(yes|no|ok|okay|good|bad|fine|pass|fail|none|other|else)\W*$/i;
// look(text, where, card) gives the text back, or '' (and notes why) when it says nothing.
export function cleanHands(R, look) {
  const w0 = R.work; if (!w0 || typeof w0 !== 'object') return null;
  const C = { work: JSON.parse(JSON.stringify(w0)) }, w = workOf(C), raw = workOf({ work: JSON.parse(JSON.stringify(w0)) }), n = { evals: 0, design: 0, exec: 0, problem: 0 }, noise = { ...n }; // n: what was taken out; noise: without the honest "n/a"
  const see = (t, where) => { const card = where.split('.')[0], v = has(t) ? look(t, where) : t; if (has(t) && !has(v)) { n[card]++; if (!HONEST.test(t)) noise[card]++; } return v; };
  const label = (t, where) => (LABEL.test(t || '') ? t : see(t, where));
  const design = Object.assign({}, R.design || {}); let exec = R.exec;

  /* the metric's own cheat */
  w.metric.cheat = see(w.metric.cheat, 'problem.cheat');

  /* the eval set */
  const e = w.evals, e0 = raw.evals, mine = !e0.src && design.evals === evalText(e0);
  const kept = [], names = new Set(), rows = e.result && Array.isArray(e.result.rows) ? named(e0).map((_, k) => e.result.rows[k]) : null; let k = 0;
  for (const s of e.slices) {
    const counted = has(s.t) && +s.n > 0, row = counted && rows ? rows[k] : null; if (counted) k++;
    const was = has(s.t), t = /^\W*(good|bad|other)\W*$/i.test(s.t || '') ? s.t : see(s.t, 'evals.pile'), id = String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (was && !has(t)) continue; // a pile with no name is no pile
    if (id && names.has(id)) { n.evals++; noise.evals++; look(null, 'evals.pile'); continue; } names.add(id); kept.push([{ ...s, t }, row]);
  }
  if (n.evals) { e.slices = kept.map(x => x[0]); if (rows) e.result = { ...e.result, rows: kept.map(x => x[1]).filter(Boolean) }; }
  for (const [o, f] of [[e, 'from'], [e, 'checkWho'], [e.bar, 't'], [e, 'after'], [e, 'why']]) o[f] = see(o[f], 'evals.' + (f === 't' ? 'bar' : f));
  if (has(e0.why) && !has(e.why)) e.call = null; // a call with no reason a reader can use is a coin toss
  const evalWords = [...e.slices.map(s => s.t), e.from, e.checkWho, e.bar.t, e.after, e.why];
  if (n.evals && !named(e).length) { e.grader = null; e.read = null; e.check = 0; e.reps = 0; e.call = null; if (!has(e.bar.t)) e.bar.pct = null; }
  if (mine && n.evals) design.evals = evalWords.some(has) ? evalText(e) : '';

  /* the board */
  const b = w.board, b0 = raw.board; let boardWords = [], drew = false;
  if (drawn(b)) {
    const t0 = boardText(b0), hand = b0.src !== 'sample'; drew = hand && COMPOSED.every(f => String(design[f] || '') === t0[f]);
    for (const q of b.nodes) for (const f of ['t', 'fail', 'by']) if (q[f] !== undefined) q[f] = f === 't' ? see(q[f], 'design.piece') : label(q[f], 'design.piece');
    for (const a of b.edges) a.l = label(a.l, 'design.arrow');
    b.never = b.never.map(t => see(t, 'design.never')); if (b.trade !== undefined) b.trade = see(b.trade, 'design.trade');
    boardWords = [...b.nodes.flatMap(q => [q.t, q.fail, q.by]), ...b.edges.map(a => a.l), ...b.never, b.trade].filter(t => !LABEL.test(t || ''));
    if (n.design && drew) { const t = boardWords.some(has) ? boardText(b) : { flow: '', tools: '', safety: '', cost: '' }; for (const f of COMPOSED) design[f] = t[f]; }
  }

  /* the meeting */
  const T = w.exec.turns, spoke = has(exec) && exec === said(raw.exec.turns);
  for (const t of T) if (has(t.say)) { t.say = see(t.say, 'exec.turn'); if (!has(t.say)) t.void = true; }
  if (n.exec && spoke) exec = said(T);

  // How many boxes each card has words in, and how many of those say something. src: the card's text comes from these.
  const count = (l, gone) => { const on = l.filter(has).length; return [on, on + gone]; };
  return { work: n.evals + n.design + n.exec + n.problem ? w : R.work, design, exec, fields: { problem: count([w.metric.cheat], noise.problem), design: count(boardWords, noise.design), evals: count(evalWords, noise.evals), exec: count(T.map(t => t.say), noise.exec) }, words: { evals: evalWords.filter(has).join('. ') }, from: { design: drew, evals: mine, exec: spoke } };
}
