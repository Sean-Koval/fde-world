// The one thing to work on after a round: the part that held the result back most, the player's own words on it, and what a
// stronger answer adds. It reads the result as it stands; nothing here scores anything. DOM-free so tests can drive it.
import { DIMS } from './scoring.js';
import { draftCard, DRAFT_LABEL } from './redraft.js';
import { lessonOf, LESSON_FOR_DIM } from './lessons.js';
import { person } from './round-state.js';
import { firstName } from './text.js';

// Lines that praise a card rather than say what it lacks.
export const PRAISED = /^(Strong coverage|Solid framing|Good decomposition|Strong design|A plan a reviewer|Clear and short)/;
const cut = (t, n = 240) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s; };
const words = l => l.map(([label, t]) => ({ label, text: cut(t) })).filter(x => x.text);

// One move to try next time, for each part. Craft, not this customer: it can't give anything away.
export const TRY = {
  discovery: 'Ask one person one thing they do every day, then ask what happens when it goes wrong.',
  problem: 'Write the number the customer already loses sleep over, where it stands today, and how someone could fake it.',
  plan: 'Cut until two people could put it in front of one real user in two weeks. Say what would make you stop.',
  design: 'For each step, say who decides, what it may read, and what it can never do without a person.',
  evals: 'Pick the case that would hurt most, collect real ones, and write the number that has to be true before it ships.',
  exec: 'Answer their question in the first sentence. Then one number, one risk and what you need from them.',
};
// What the player wrote for a part, the lines that carry it first. A part with several boxes shows the two that matter most.
export function ownWords(sc, R, k) {
  const p = R.problem || {}, pl = R.plan || {}, d = R.design || {};
  if (k === 'problem') return words([['Your problem', p.problem], ['Your metric', p.metric]]);
  if (k === 'plan') { const l = words([['Your first slice', pl.slice], ['You would stop or go on when', pl.exit]]); return l.length ? l : words([['Your plan', (pl.parts || []).filter(Boolean).join('. ')]]); }
  if (k === 'design') return words([['Your flow', d.flow], ['Your safety', d.safety]]);
  if (k === 'evals') return words([['Your evals', d.evals]]);
  if (k === 'exec') return words([['Your explanation', R.exec]]);
  // Discovery: the last question that turned nothing up, since that is the one to ask differently.
  const q = (R.log || []).filter(l => l && l.q), dry = q.filter(l => !(l.hits || []).length && !l.free && l.kind !== 'delivery' && l.kind !== 'elab'), x = dry[dry.length - 1] || q[q.length - 1];
  return x ? words([[`${dry.length ? 'You asked' : 'Your last question,'} ${firstName(person(sc, x.to).name)}${dry.length ? ', and it turned nothing up' : ''}`, x.q]]) : [];
}
// { k, label, score, strong, said: [{ label, text }], adds, tip, draft: is a second draft of it on offer, lesson: { id, title } }
export function oneThing(sc, R) {
  const r = R && R.res, fin = r && r.fin; if (!fin) return null;
  const all = DIMS.filter(([k]) => typeof fin[k] === 'number'); if (!all.length) return null;
  const low = Math.min(...all.map(([k]) => fin[k])), dk = draftCard(sc, R);
  // Level scores: the one you can rewrite on the spot comes first.
  const k = dk && fin[dk] === low ? dk : all.find(([d]) => fin[d] === low)[0], label = DIMS.find(d => d[0] === k)[1];
  const line = [(r.add || {})[k], (r.gap || {})[k]].map(x => String(x || '').trim()).find(x => x && !PRAISED.test(x)) || (low >= 4 ? 'Nothing was missing here. Do it again at a harder company.' : 'No single gap. This part was solid, and the others were stronger.'), id = LESSON_FOR_DIM[k], l = id && lessonOf(id);
  return { k, label, score: low, strong: low >= 3.5, said: ownWords(sc, R, k), adds: line, tip: TRY[k], draft: dk === k && !R.guided && !R.d2 && (R.rev || 0) < 2, card: DRAFT_LABEL[k] || '', lesson: l ? { id, title: l.title } : null };
}
// A 4's own line for the same part. Only for a player who is past the second draft and already sees a 4's cards.
export function fourSays(sc, k) {
  const s = sc.samples || {}, p = s.problem_strong || {}, pl = s.plan || {}, d = s.design_strong || {};
  return words({ problem: [['A 4 names the problem', p.problem], ['And measures', p.metric]], plan: [['A 4 ships first', pl.slice], ['And stops or goes on when', pl.exit]], design: [['A 4 draws', d.flow], ['And keeps it safe', d.safety]], evals: [['A 4 tests', d.evals]], exec: [['A 4 says', s.exec]] }[k] || []);
}
