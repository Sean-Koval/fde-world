// The debrief's two replays: launch week, when every case hits the board, known or not; and the round itself, decision
// by decision, in the player's own words. No DOM.
import { workOf } from './work.js';
import { boardResults } from './score.js';
import { knownCases } from './cases.js';
import { cheatsOf, triers } from './gaming.js';
import { planLoad } from './planread.js';
import { supports, keptBack } from './evalset.js';
import { person, factOf } from '../round-state.js';
import { firstName } from '../text.js';
import { cleanRound } from '../sense.js';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
// Every case in the order it turns up in week one: [{ day, id, name, item, ok, at, path, line, heard, src }].
export function launchWeek(sc, R) {
  const known = new Set(knownCases(sc, R).map(c => c.id)), res = boardResults(sc, R), order = [...res.filter(r => known.has(r.id)), ...res.filter(r => !known.has(r.id))];
  return order.map((r, k) => { const f = /^[FTMS]/.test(r.case.from) && r.case.from !== 'public' ? r.case.from.startsWith('S') ? (sc.shifts || []).find(x => x.id === r.case.from) : factOf(sc, r.case.from.replace('+', '')) : null;
    return { day: DAYS[Math.min(6, Math.floor(k * 7 / order.length))], id: r.id, name: r.case.name, item: r.case.item, ok: r.ok, at: r.at, path: r.path, line: r.line, heard: known.has(r.id), src: f ? { who: firstName(person(sc, f.holder).name), q: f.hint_q || '' } : null }; });
}
const mins = ms => { const m = Math.max(0, Math.round((ms || 0) / 60000)); return m < 1 ? 'first minute' : `minute ${m}`; };
const cut = (t, n = 160) => { const s = String(t || '').trim(); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s; };
// The round's turning points: [{ at, step, t: what you did, say: your words, then: what it led to, ok: true | false | null }].
// What came of it is read off the words that say something (core/sense.js); what they typed is shown as they typed it.
export function moments(sc, R) {
  const w = workOf(R), C = cleanRound(sc, R), cw = workOf(C), gone = k => !!C.sense && C.sense.wrote[k] && !C.sense.cards[k], r = R.res || {}, out = [], L = R.locks || {}, add = (at, step, t, say, then, ok = null) => out.push({ at, step, t, say: cut(say), then, ok });
  if (w.brief.hunch) add(mins(0), 'Brief', 'Your first hunch', w.brief.hunch, R.problem && R.problem.problem ? `You ended up with: "${cut(R.problem.problem, 120)}"` : '');
  const q = (R.log || []).filter(l => l.q), first = q.find(l => (l.hits || []).some(h => { const f = factOf(sc, String(h)); return f && f.kind === 'critical'; }));
  if (first) add(`question ${q.indexOf(first) + 1}`, 'Discovery', `You asked ${firstName(person(sc, first.to).name)}`, first.q, `"${cut(first.a, 170)}"`, true);
  const pit = q.find(l => l.pitch); if (pit) add(`question ${q.indexOf(pit) + 1}`, 'Discovery', 'You pitched', pit.q, 'It cost a question, and they started picturing your answer instead of their problem.', false);
  if (w.metric.tries) { const c = cheatsOf(sc), left = c.filter(x => !(w.metric.caught || []).includes(x.id)); add(mins(L.problem), 'Problem', `${triers(sc, true)} tried to game your number`, R.problem.metric, left.length ? `${firstName(person(sc, left[0].who).name)} got away with it: "${cut(left[0].t, 170)}"` : 'Your guardrails caught every try.', !left.length); }
  if (w.done.plan) { const l = planLoad(R, w); add(mins(L.plan), 'Plan', `Your first slice: ${l.now.length} card${l.now.length === 1 ? '' : 's'}, ${l.days} days`, R.plan.slice, gone('plan') ? 'None of the cards said what you would build.' : l.over ? `Room for 10 days, so it slips to week ${l.week}.` : `First result in week ${l.week || '?'}.`, !gone('plan') && !l.over && !l.stuck.length); }
  if (R.curve && sc.curveball) add(R.replanSecs != null ? `${R.replanSecs} seconds` : '', 'The surprise', `${firstName(person(sc, 'curve').name)} changed the rules`, sc.curveball.text, gone('plan') ? 'Nothing in your plan said what you would do about it.' : r.curveOk === false ? 'Your plan still did what was ruled out.' : 'You re-planned.', null);
  if (R.push && sc.scope_push) add('', 'An extra ask', { later: 'You moved it out of the first slice', trade: 'You traded something out for it', in: 'You let it in' }[w.plan.move.ask] || 'You answered', R.push.ans, r.push ? r.push.label || '' : '', String(R.push.ans || '').trim() && !String((C.push || {}).ans || '').trim() ? false : w.plan.move.ask ? w.plan.move.ask !== 'in' : null);
  if (w.runs.length) { const a = w.runs[0].cases, z = w.runs[w.runs.length - 1].cases, n = l => l.filter(c => c.ok).length; add(mins(L.design), 'Design', `You ran the cases ${w.runs.length === 1 ? 'once' : w.runs.length + ' times'}`, '', `${n(a)} of ${a.length} held the first time${w.runs.length > 1 ? `, ${n(z)} of ${z.length} the last` : ''}.`, n(z) === z.length); }
  if (w.evals.call) { const s = cw.evals.call ? supports(cw.evals, cw.evals.result) : null; add('', 'Evals', { ship: keptBack(w.evals).length ? 'You called it: ship, and people keep part of it' : 'You called it: ship', hold: 'You called it: hold', more: 'You called it: label more first' }[w.evals.call], w.evals.why, s ? { ship: 'The numbers cleared your bar.', more: 'The score cleared your bar, but on this few cases it could be luck.', hold: s.low.length ? `"${s.low[0]}" was well under your bar.${s.part ? ' The rest cleared it, so that part could have gone live.' : ''}` : 'The score was under your own bar.' }[s.call] : cw.evals.call ? '' : 'Your reason and your set said nothing a reader could check.', s ? s.call === w.evals.call : cw.evals.call ? null : false); }
  for (const t of w.exec.turns.slice(1)) if (t.ask) add('', 'Executive', `${firstName(sc.executive.name)}: "${cut(t.ask, 100)}"`, t.say, '', null);
  return out;
}
