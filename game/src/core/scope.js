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
const REASON = /\b(because|since|so that(?! (is|isn'?t|was|wasn'?t|would|can'?t)\b)|needs?|requires?|first|prove|proven|until|before|risks?|data|owner|evals?|tests?|labell?ed|check(ed)?|measure|safe|safety|policy|approv)\w*/i;
const CAVE = /\b(yes|yeah|sure|absolutely|of course|happy to|no problem|good idea|great idea|can do|easy|let'?s (do|add|include)|we('ll| will| can) (add|include|build|fold|bolt|throw) (it|that|them|those|this)( in)?|add (it|that|them|this) (to|into|in) (the )?(first|v1|slice|plan|pilot|scope)|fold (it|that|them) in|(in|into) the first (slice|version|release))\b/i;
const TRADE = /\b(swap|trade|instead of|in place of|drop(?!s\b)|cut|push (back|out)|bump|replace|delay|give up|take out|move (out|back)|defer)\w*|\b(take|taking|pull)\b[^.,;!?]{3,30}\bout\b[^.;!?]{0,20}\b(put|add|and|to make room)\b/i;
const DECIDE = /\b(your call|you decide|you('d| would)? (pick|choose|decide)|up to you|your choice|you choose|you pick|decides?|sign(s)? off|which (one|you'd|you would)|you('d| would) rather|your decision)\b/i;

// Says where the ask doesn't go, not when it could come, so it holds the slice but earns no "when".
const NOT_IN = /(\bnot (be )?(in|for|into)|n'?t (be |go |belong )?(in|for|into)|n'?t think [^.;!?]{0,20}\b(in|for|into)) (the |this |our )?(first|v1|initial|pilot)( (slice|version|release|phase))?\b/gi;
// The same "when" in other everyday words: "when the audit passes", "as soon as", "from July", "hold off for two weeks".
const LATER_TOO = /\b(when [^.;!?]{0,40}(\b(have|has|'?ve|pass|passes|shows?|holds?|catch|catches|match|matches|agrees?|reach|reaches|survives?|works?|proves?|clears?|clean|cleaned|labell?ed|mapped|proven|tested|accurate|right|reliable|solid|steady|stable|signs? off|moving|done|over|ready|finished|in place)\b)|as soon as|until|for now|from (january|february|march|april|may|june|july|august|september|october|november|december)|in (the )?(january|february|march|april|may|june|july|august|september|october|november|december|spring|summer|fall|autumn|winter|new year|second month)|for (two|three|four|six|\d+) (weeks?|months?)|(week|month) after|in the (second|third|fourth|next) quarter|(second|next) release|(revisit|come back to) (it|that|this)|not at launch)\b/i;
// Yes said without one of the CAVE words: "we'll make it work", "that works for me", "let's do both".
const YES_TOO = /\b(we|i)('ll| will| can|'m going to| am going to) (also |just |still )?(make (it|that|this|both) work|squeeze (it|that|this|them|both) in|fit (it|that|this|them|both) in|include (it|that|this|them|both)|cover (it|that|this|them|both)|build (it|that|this|them|both)|get (it|that|this|them|both) in|put (it|that|this|them|both) (on|in|into) (the |our )?(plan|pilot|build|scope|first)\w*|have (the |my )?team (include|add|build|start)|ask (the |my )?team to (include|add|build|start))\b|\b(that|this|it) works for me\b|\bfine (by|with) me\b|\blet'?s do (it|both|that|them all)\b|\bfrom day one\b/i;
// Words that really put the ask outside the first slice. The agreeing answer has none of these once SHAM is taken out.
const HOLDS = /\b(hold(ing)? (off|back|on|the|that|this|it|to)|stick(ing)? (with|to)|stay(ing)? (with|at|on)|start(ing)? with (just |only )?the|launch with (just|only)|park (it|that|this)|leave [^.;!?]{0,30}\bout|keep [^.;!?]{0,40}\b(out|off|with (your|the|a)|to the|for now)|rather (not|keep|stick|start|stay|wait|leave|hold)|(its|a) own (project|slice|phase)|right size|(just|only) the (one|two|three|five))\b/i;
// "Later" that defers the checking, not the ask: "we'll add it and test it after launch".
const SHAM = /\b(check|test|measure|review|fix|validate|evaluate|tune|clean|sort|worry|iterate|adjust|improve|refine|polish|pull|undo|remove|roll)\w*\b[^.;!?]{0,30}\b(later( on)?|after(wards)?( (the )?(launch|release|go-?live)| we (launch|go live|ship))?|once (it'?s|it is|we'?re|we are|that'?s) (live|out|running|in))\b|\b(until|once) (it'?s|it is) (done|finished|live)\b|\bso (that )?(nobody|no one|you|they)\b[^.;!?]{0,20}\bwait\w*\b[^.;!?]*|\b(land|ship|finish|ready|done)\w*\b[^.;!?]{0,20}\bweeks? \d+/gi;
// Agreement up front, or "that too": a yes unless something in the answer really holds the ask back.
const AGREES = /^\W*(yes|yep|yeah|sure|ok|okay|absolutely|definitely|certainly|of course|agreed|i agree|sounds good|sounds great|makes sense|that makes sense|you'?re right|happy to|no (worries|problem)|good (idea|point|call)|great (idea|point)|fine|done|will do|consider it done)\b|\b(we|i)('ll| will| can) \w+ (it|that|this|them|those) (too|as well|also)\b/i;
// A no aimed at the ask, or an order of work that leaves it behind something else.
const NO = /\b(not|never|no (?!worries|problem|issue)|can'?t|cannot|won'?t|don'?t|shouldn'?t|wouldn'?t|isn'?t|aren'?t|nobody|without|instead|rather|careful|too (far|early|soon|risky)|(begin|start)(ing)? with|(has|have|needs?) to (pass|be [a-z]+ed) before)\b|\bi'd (\w+ )?(do|ship|clear|finish|prove|keep|get|fix) [^.;!?]{2,40}\bfirst\b/i;
const NOT_YES = /\bwhat (i|we) $|\b(not|n[o']t|never|no|nor|don'?t|can'?t|cannot|won'?t|isn'?t|without|before)\b[^.,;!?]{0,25}$/i;
const saysYes = (re, a) => { for (const m of a.matchAll(new RegExp(re.source, 'gi'))) if (!NOT_YES.test(a.slice(0, m.index))) return true; return false; };

// Share of the answer's longer words (4+ letters) that also appear in the ask.
const bag = s => String(s || '').toLowerCase().match(/[a-z']{4,}/g) || [];
export function echoOf(ask, ans) { const A = new Set(bag(ask)), w = bag(ans); return w.length ? w.filter(x => A.has(x)).length / w.length : 0; }
// The case's own reason in the player's words: three or more of the longer words that explain why the ask has to wait,
// leaving out the ask's own words and words that fit any project.
const ANYCASE = new Set('version first slice swapping another part doesn change that this what with from have been every each still only more would they them than there where when which already nobody until before after goes gets needs measured measure proven checked check test tested data person people last year their your into over work time weeks days month months exists sits either never same most itself first'.split(' '));
const stem = w => w.replace(/'s$|'/g, '').replace(/(ings?|ed|es|s|e)$/, '');
const stems = s => new Set((String(s || '').toLowerCase().match(/[a-z']{4,}/g) || []).filter(w => !ANYCASE.has(w)).map(stem));
export function whyWords(sp, ans) { const ask = stems(sp.text), a = stems(ans); return [...stems(sp.why_not_now)].filter(w => !ask.has(w) && a.has(w)).length; }
// Returns null when no push was answered, else { score 1-4, kind, parts }.
export function pushScore(sc, ans) {
  const sp = sc && sc.scope_push; if (!sp) return null;
  const a = String(ans || '').trim(), n = words(a);
  if (!n) return { score: 1, kind: 'blank', parts: {} };
  const bare = a.replace(NOT_IN, ' '), later = LATER.test(bare) || LATER_TOO.test(a), reason = REASON.test(bare), why = !!(sp.why_re && test(sp.why_re, bare)) || whyWords(sp, a) >= 3, trade = TRADE.test(a),
    fn = firstName(person(sc, sp.from).name).replace(/[^A-Za-z]/g, ''),
    decide = DECIDE.test(a) || (!!fn && new RegExp('\\b' + fn + '\\b[^.]{0,20}\\b(decides?|call|choose|pick)', 'i').test(a));
  const rest = a.replace(SHAM, ' '), when = LATER.test(rest) || LATER_TOO.test(rest);
  const yes = saysYes(CAVE, a) || saysYes(YES_TOO, a) || !!(sp.cave_re && test(sp.cave_re, a));
  const held = when || HOLDS.test(rest), no = NO.test(rest);
  const cave = !trade && !held && (yes || (AGREES.test(a) && !no));
  const parts = { later, reason, why, trade, decide };
  if (cave) return { score: 1, kind: 'caved', parts };
  // Echo: an answer that mostly repeats the ask back carries no when and no why of its own.
  // Nothing here holds the ask back, defers it or trades for it: a reason alone isn't a hold.
  if (!held && !no && !trade && !why) return { score: 2, kind: later || reason ? 'open' : 'flat', parts };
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
  if (r.kind === 'open') return `Your answer doesn't say whether ${w}'s ask is in the first slice or not. Say it waits, when it could come and what it needs first.`;
  if (r.kind === 'badtrade') return `Swapping a part out doesn't make ${w}'s ask safe for the first slice: ${sc.scope_push.why_not_now}`;
  if (!r.parts.later) return `You held the slice, but didn't say when ${w}'s ask could come.`;
  if (!r.parts.why) return `You held the slice, but your reason would fit any ask. Say what ${w}'s ask needs first in this case.`;
  return `You held the slice, but didn't say what ${w}'s ask needs first or who decides.`;
}
export const pushLabel = r => !r ? '' : r.kind === 'traded' ? 'You offered a trade' : r.score >= 3.5 ? 'You held the first slice' : r.kind === 'caved' || r.kind === 'blank' ? 'You added it to the first slice' : r.kind === 'flat' ? 'A flat no' : r.kind === 'open' ? 'You left it open' : r.kind === 'badtrade' ? 'You traded for something still unsafe' : 'You held it, partly';
