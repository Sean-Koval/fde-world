// The step questions that need the hidden sheet: which cheats get past the card, how the cases run, what the executive
// asks next, how version one does. The page answers them itself; in a server round the server does, with the same code.
import { workOf } from './work.js';
import { cheatsOf, catches } from './gaming.js';
import { knownCases, runCase } from './cases.js';
import { nextAsk, badAsk } from './meeting.js';
import { results } from './evalset.js';
import { readEvidence } from './evidence.js';
import { readHit } from './planread.js';
import { badScore } from '../badnews.js';

export const STEP_CALLS = ['cheats', 'cases', 'run', 'ask', 'badask', 'results', 'hit', 'sorted'];
const pub = c => ({ id: c.id, name: c.name, item: c.item, from: c.from, in: c.in });
export function stepAnswer(sc, R, what, arg = {}) {
  const w = workOf(R);
  if (what === 'cheats') { const c = catches(sc, R.problem || {}, arg.reads); return { cheats: cheatsOf(sc).map(x => ({ id: x.id, who: x.who, t: x.t })), caught: c }; }
  if (what === 'cases') return { cases: knownCases(sc, R).map(pub) };
  if (what === 'run') return { results: knownCases(sc, R).map(c => runCase(w.board, c, { claims: w.claims, reads: arg.reads })), cases: knownCases(sc, R).map(pub) };
  if (what === 'ask') return { ask: nextAsk(sc, R, w.exec.turns, arg.allow || '') };
  if (what === 'badask') return { ask: R.bad ? badAsk(sc, badScore(sc, R.bad.ans), R.started) : null };
  if (what === 'results') return { result: results(sc, R, w.evals) };
  if (what === 'sorted') { const e = readEvidence(sc, R, w); return e ? { wrong: e.wrong.length, of: e.n } : null; }
  if (what === 'hit') { const h = readHit(sc, R, w); return h ? { left: h.real.filter(k => !(w.plan.hit || []).includes(k)).length, extra: (w.plan.hit || []).filter(k => !h.real.includes(k)).length, real: h.real.length } : null; }
  return null;
}
// What a page may hold before the debrief: how the work runs today, with nothing they haven't found.
export const stepsPack = sc => sc.steps ? { today: (sc.steps.today || []).map(t => ({ id: t.id, who: t.who, t: t.hide ? '' : t.t })) } : null;
