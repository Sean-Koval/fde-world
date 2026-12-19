// Scope push: when the plan is about to lock, a stakeholder asks to add something to the first version ("can it also
// draft the replies?"). Interviewers do this on purpose to see whether you defend the smallest valuable slice.
// A strong answer keeps v1 as planned and says when the ask could come and what it needs first, or offers a trade
// (a named part comes out) and leaves the choice to the person who owns it. Caving (yes, with nothing taken out) or a
// flat no (no reason, no path) score low. Scenario data: hidden.scope_push { from, text, why_not_now, good_hold,
// why_re, trade_ok, weak_answers }.
import { test, words, firstName } from './text.js';
import { person } from './round-state.js';

export const pushOn = sc => !!(sc && sc.scope_push && sc.scope_push.text);
const LATER = /\b(later|after(wards)?|once|phase (2|two)|v2|version (2|two)|second (slice|version|phase|release)|weeks? \d+|in (\d+|a few|two|three|four|six) (weeks?|months?)|next (month|quarter|sprint)|backlog|follow-?up|down the line|not (in|for|into) (the |this )?(first|v1|initial|pilot)|not (yet|now|in this))\b/i;
const REASON = /\b(because|since|so that|needs?|requires?|first|prove|proven|until|before|risks?|data|owner|evals?|tests?|labell?ed|check(ed)?|measure|safe|safety|policy|approv)\w*/i;
const CAVE = /\b(yes|yeah|sure|absolutely|of course|happy to|no problem|good idea|great idea|can do|easy|let'?s (do|add|include)|we('ll| will| can) (add|include|build|fold|bolt|throw) (it|that|them|those|this)( in)?|add (it|that|them|this) (to|into|in) (the )?(first|v1|slice|plan|pilot|scope)|fold (it|that|them) in|(in|into) the first (slice|version|release))\b/i;
const TRADE = /\b(swap|trade|instead of|in place of|drop|cut|push (back|out)|bump|replace|delay|give up|take out|move (out|back)|defer)\w*/i;
const DECIDE = /\b(your call|you decide|you('d| would)? (pick|choose|decide)|up to you|your choice|you choose|you pick|decides?|sign(s)? off|which (one|you'd|you would)|you('d| would) rather)\b/i;

// Share of the answer's longer words (4+ letters) that also appear in the ask.
const bag = s => String(s || '').toLowerCase().match(/[a-z']{4,}/g) || [];
export function echoOf(ask, ans) { const A = new Set(bag(ask)), w = bag(ans); return w.length ? w.filter(x => A.has(x)).length / w.length : 0; }
// Returns null when no push was answered, else { score 1-4, kind, parts }.
export function pushScore(sc, ans) {
  const sp = sc && sc.scope_push; if (!sp) return null;
  const a = String(ans || '').trim(), n = words(a);
  if (!n) return { score: 1, kind: 'blank', parts: {} };
  const later = LATER.test(a), reason = REASON.test(a), why = !!(sp.why_re && test(sp.why_re, a)), trade = TRADE.test(a),
    fn = firstName(person(sc, sp.from).name).replace(/[^A-Za-z]/g, ''),
    decide = DECIDE.test(a) || (!!fn && new RegExp('\\b' + fn + '\\b[^.]{0,20}\\b(decides?|call|choose|pick)', 'i').test(a));
  const cave = (CAVE.test(a) || (sp.cave_re && test(sp.cave_re, a))) && !later && !trade;
  const parts = { later, reason, why, trade, decide };
  if (cave) return { score: 1, kind: 'caved', parts };
  // Echo: an answer that mostly repeats the ask back carries no when and no why of its own.
  if (echoOf(sp.text, a) >= 0.6) return { score: 2, kind: 'flat', parts };
  if (trade && sp.trade_ok === false) return { score: Math.min(3, later && reason ? 3 : 2.5), kind: 'badtrade', parts };
  let pts = (later ? 1 : 0) + (reason || why ? 1 : 0) + (why || (trade && decide) || (later && decide) ? 1 : 0);
  if (trade && decide && sp.trade_ok) pts = Math.max(pts, reason || why ? 3 : 2);
  if (n < 8) pts = 0; // a few words can't carry a when and a why
  // A reason that fits any ask ("we need to test it first") isn't this ask's reason: without the scenario's own why,
  // a hold or a trade tops out at 3, so "not now, test first, your call" can't score like a hold that knows the case.
  const score = why ? [2, 3, 3.5, 4][pts] : Math.min(3, [2, 3, 3.5, 4][pts]);
  const kind = pts === 0 ? 'flat' : trade && sp.trade_ok && decide ? 'traded' : 'held';
  return { score, kind, parts };
}
const who = sc => firstName(person(sc, sc.scope_push.from).name);
// One line for the debrief and the plan gap; '' when the answer was strong.
export function pushGap(sc, r) {
  if (!r || r.score >= 3.5) return '';
  const w = who(sc);
  if (r.kind === 'caved' || r.kind === 'blank') return `You said yes to ${w}'s ask inside the first slice with nothing taken out. Keep the slice, say when it could come and what it needs first, or offer a trade and let ${w} decide.`;
  if (r.kind === 'flat') return `You turned down ${w}'s ask with no reason and no path. Say when it could come and what it needs first.`;
  if (r.kind === 'badtrade') return `Swapping a part out doesn't make ${w}'s ask safe for the first slice: ${sc.scope_push.why_not_now}`;
  if (!r.parts.later) return `You held the slice, but didn't say when ${w}'s ask could come.`;
  if (!r.parts.why) return `You held the slice, but your reason would fit any ask. Say what ${w}'s ask needs first in this case.`;
  return `You held the slice, but didn't say what ${w}'s ask needs first or who decides.`;
}
export const pushLabel = r => !r ? '' : r.kind === 'traded' ? 'You offered a trade' : r.score >= 3.5 ? 'You held the first slice' : r.kind === 'caved' || r.kind === 'blank' ? 'You added it to the first slice' : r.kind === 'flat' ? 'A flat no' : r.kind === 'badtrade' ? 'You traded for something still unsafe' : 'You held it, partly';
