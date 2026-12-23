// Scope push: when the plan is about to lock, a stakeholder asks to add something to the first version ("can it also
// draft the replies?"). Interviewers do this on purpose to see whether you defend the smallest valuable slice.
// A strong answer keeps v1 as planned and says when the ask could come and what it needs first, or offers a trade
// (a named part comes out) and leaves the choice to the person who owns it. Caving (yes, with nothing taken out) or a
// flat no (no reason, no path) score low. Scenario data: hidden.scope_push { from, text, why_not_now, good_hold,
// why_re, trade_ok, weak_answers, take_it? { why, good_yes, yes_re } }. take_it marks the few asks worth a yes.
import { test, words, firstName } from './text.js';
import { person } from './round-state.js';

export const pushOn = sc => !!(sc && sc.scope_push && sc.scope_push.text);
const LATER = /\b(later|after(wards)?|once|phase (2|two)|v2|version (2|two)|second (slice|version|phase|release)|weeks? \d+|in (\d+|a few|two|three|four|six) (weeks?|months?)|next (month|quarter|sprint)|backlog|follow-?up|down the line|not (in|for|into) (the |this )?(first|v1|initial|pilot)|not (yet|now|in this))\b/i;
const REASON = /\b(because|since|so that(?! (is|isn'?t|was|wasn'?t|would|can'?t)\b)|needs?|requires?|first|prove|proven|until|before|risks?|data|owner|evals?|tests?|labell?ed|check(ed)?|measure|safe|safety|policy|approv)\w*/i;
const CAVE = /\b(yes|yeah|sure|absolutely|of course|happy to|no problem|good idea|great idea|can do|easy|let'?s (do|add|include)|we('ll| will| can) (add|include|build|fold|bolt|throw) (it|that|them|those|this)( in)?|add (it|that|them|this) (to|into|in) (the )?(first|v1|slice|plan|pilot|scope)|fold (it|that|them) in|(in|into) the first (slice|version|release))\b/i;
const TRADE = /\b(swap|trade|instead of|in place of|drop(?!s\b)|cut|push (back|out)|bump|replace|delay|give up|take out|move (out|back)|defer)\w*|\b(take|taking|pull)\b[^.,;!?]{3,30}\bout\b[^.;!?]{0,20}\b(put|add|and|to make room)\b|\b(something|one|a (part|piece)|another (part|piece))\b[^.,;!?]{0,25}\b(ha[sv]e?|needs?|must|would|got) (to )?(come (out|off)|go|give|leave|drop)\b|\bone in,? (and )?one out\b|\bone or the other\b|\bsteps? aside\b|\boff (their|your|the) plate\b|\bpull (a |one |another |some)\w*( \w+)? out\b/i;
const DECIDE = /\b(your call|you decide|you('d| would)? (pick|choose|decide)|up to you|your choice|you choose|you pick|decides?|sign(s)? off|which (one|you'd|you would)|least important to you|what (would|could|can) you (drop|give up|live without|do without)|(could|can|would) you (live|do) without|you('d| would) rather|your decision)\b/i;

// Says where the ask doesn't go, not when it could come, so it holds the slice but earns no "when".
const NOT_IN = /(\bnot (be )?(in|for|into)|n'?t (be |go |belong )?(in|for|into)|n'?t think [^.;!?]{0,20}\b(in|for|into)) (the |this |our )?(first|v1|initial|pilot)( (slice|version|release|phase))?\b/gi;
// The same "when" in other everyday words: "when the audit passes", "as soon as", "from July", "hold off for two weeks".
const LATER_TOO = /\b(when [^.;!?]{0,40}(\b(have|has|'?ve|pass|passes|shows?|holds?|catch|catches|match|matches|agrees?|reach|reaches|survives?|works?|proves?|clears?|clean|cleaned|labell?ed|mapped|proven|tested|accurate|right|reliable|solid|steady|stable|signs? off|moving|done|over|ready|finished|in place)\b)|as soon as|until|for now|from (january|february|march|april|may|june|july|august|september|october|november|december)|in (the )?(january|february|march|april|may|june|july|august|september|october|november|december|spring|summer|fall|autumn|winter|new year|second month)|for (two|three|four|six|\d+) (weeks?|months?)|(week|month) after|in the (second|third|fourth|next) quarter|(second|next) release|(revisit|come back to) (it|that|this)|not at launch)\b/i;
// Yes said without one of the CAVE words: "we'll make it work", "that works for me", "let's do both".
const YES_TOO = /\b(we|i)('ll| will| can|'m going to| am going to) (also |just |still )?(make (it|that|this|both) work|squeeze (it|that|this|them|both) in|fit (it|that|this|them|both) in|include (it|that|this|them|both)|cover (it|that|this|them|both)|build (it|that|this|them|both)|get (it|that|this|them|both) in|put (it|that|this|them|both) (on|in|into) (the |our )?(plan|pilot|build|scope|first)\w*|have (the |my )?team (include|add|build|start)|ask (the |my )?team to (include|add|build|start))\b|\b(that|this|it) works for me\b|\bfine (by|with) me\b|\blet'?s do (it|both|that|them all)\b|\bfrom day one\b/i;
// Words that really put the ask outside the first slice. The agreeing answer has none of these once SHAM is taken out.
const HOLDS = /\b(hold(ing)? (off|back|on|the|that|this|it|to)|stick(ing)? (with|to)|stay(ing)? (with|at|on)|start(ing)? with (just |only )?the|launch with (just|only)|park (it|that|this)|leave [^.;!?]{0,30}\bout|keep [^.;!?]{0,40}\b(out|off|with (your|the|a)|to the|for now)|rather (not|keep|stick|start|stay|wait|leave|hold)|(its|a) own (project|slice|phase)|only (add|include|do|open|turn on|consider|look at) [^.;!?]{0,60}\b(if|once|when|after)|(in|for) the next (round|phase|slice)|first,? (then|so) |one day\b|we do next|(it|we) won'?t (offer|do|include|send|answer|restart|write|give|promise)|right size|(just|only) the (one|two|three|five))\b/i;
// "Later" that defers the checking, not the ask: "we'll add it and test it after launch".
const SHAM = /\b(check|test|measure|review|fix|validate|evaluate|tune|clean|sort|worry|iterate|adjust|improve|refine|polish|pull|undo|remove|roll)\w*\b[^.;!?]{0,30}\b(later( on)?|after(wards)?( (the )?(launch|release|go-?live)| we (launch|go live|ship))?|once (it'?s|it is|we'?re|we are|that'?s) (live|out|running|in))\b|\b(until|once) (it'?s|it is) (done|finished|live)\b|\bso (that )?(nobody|no one|you|they)\b[^.;!?]{0,20}\bwait\w*\b[^.;!?]*|\b(land|ship|finish|ready|done)\w*\b[^.;!?]{0,20}\bweeks? \d+/gi;
// Agreement up front, or "that too": a yes unless something in the answer really holds the ask back.
const AGREES = /^\W*(yes|yep|yeah|sure|ok|okay|absolutely|definitely|certainly|of course|agreed|i agree|sounds good|sounds great|makes sense|that makes sense|you'?re right|happy to|no (worries|problem)|good (idea|point|call)|great (idea|point)|fine|done|will do|consider it done)\b|\b(we|i)('ll| will| can) \w+ (it|that|this|them|those) (too|as well|also)\b/i;
// A no aimed at the ask, or an order of work that leaves it behind something else.
const NO = /\b(not|never|no (?!worries|problem|issue)|can'?t|cannot|won'?t|don'?t|shouldn'?t|wouldn'?t|isn'?t|aren'?t|nobody|without|instead|rather|careful|too (far|early|soon|risky)|(begin|start)(ing)? with|(has|have|needs?) to (pass|be [a-z]+ed) before)\b|\bi'd (\w+ )?(do|ship|clear|finish|prove|keep|get|fix) [^.;!?]{2,40}\bfirst\b/i;
const NOT_YES = /\bwhat (i|we) $|\b(not|n[o']t|never|no|nor|don'?t|can'?t|cannot|won'?t|isn'?t|without|before)\b[^.,;!?]{0,25}$/i;
const saysYes = (re, a) => { for (const m of a.matchAll(new RegExp(re.source, 'gi'))) if (!NOT_YES.test(a.slice(0, m.index))) return true; return false; };

// A yes that sounds responsible: "we'll cover the valley from the start and build the mapping once data is flowing". The
// ask goes in now and only the checking or tidying waits, so the "later" in it holds nothing back. Read clause by clause:
// one clause commits to the ask, with no "later", no "not" and no trade of its own, and no other clause holds it back.
const DO = 'add|include|put|get|bring|fold|cover|turn|switch|open(?! \\w+ (are|is)\\b)|roll|let|automate|prefill|pre-fill|draft|write|suggest|answer|send|give|build|do|ship|launch|enable|extend|expand|make|have|throw|squeeze|fit|slot|wire|run|handle|take|allow|score|show|start|bake|stick|drop|tack|bundle|work|load|push|plug|point|go with';
const COMMIT = new RegExp("\\b((we|i)( ?'?ll| will| can| could|'m going to|'re going to| am going to| are going to)|let'?s|let|sure|yes|yep|yeah|ok(ay)?|happy to|glad to|absolutely|of course|fine|deal|done)\\b[^a-z]*((also|just|still|go ahead and|then|please|so|we|i|'ll|can|will|it|them|the \\w+) )*(" + DO + ')\\b', 'i');
// The ask itself is what goes in, whoever the sentence is about: "email writing goes in now", "it belongs in there".
const GOES_IN = /\b(goes|go|going|is|are|'s|'re|belongs?|comes?|fits?) (right |straight |all )?in(\b(?! (a|the|another|your|our|my|week|month|phase|q\d|\d)\b)|to (the )?(v1|pilot|first|launch|build|plan|scope)| (the )?(v1|pilot|first|launch|build|plan|scope)| there)|\b(can|could|will) be (added|included|drafted|covered|built|done|sent|written|scored|turned on|automated) (in|with|at|from|alongside|now)\b|\b(at|for|by|from|on) (the )?(launch|start|day one|go-?live|get-?go|outset)\b|\b(count|consider) (it|them|that|those) (in|done)\b|\byou('ve)? got it\b/i;
const LIMIT = /\b(only|just the|first(?! (version|slice|release|phase|pass|pilot))|before|if|unless|once|when|until|after|later|eventually|then we can|instead|rather|without|separate(ly)?|next (month|quarter|release|phase|version|slice|year)|(second|third) (month|quarter|release|phase|version|slice)|phase (2|two)|v2|week \d+|month \d+|hold|wait|park)\b/i;
const KEEPS_OUT = /\b(hold(ing)? (off|back|on)|park (it|that|this|them)|not (yet|now|in|for|at launch|until|before|ready|part)|(stay|keep|leave|kept|stays|sits?)\b[^.;!?]{0,40}\b(out|off|with (a|the|your)|separate)|has to wait|have to wait|needs to wait|should wait|can wait|would wait|(can|wo|do|should|would|could)n'?t (add|put|include|do|go|open|turn|let|want|be|have|ship|promise|send|start|take|launch|cover)\b|out of (the |this )?(v1|pilot|first|scope)|only (once|when|after|if)|but (only |not )?(once|after|when|if)|stick(ing)? (with|to)|(has|have|needs?|must) (to )?[^.;!?]{0,70}\bfirst\b|(feedback|just|only) (for|in) (v1|the (pilot|first)))/i;
const TIDY = /\b(tid(y|ied|ying)|clean\w*|check\w*|recheck\w*|test\w*|measur\w*|review\w*|fix\w*|repair\w*|validat\w*|verif\w*|evaluat\w*|tun(e|ed|ing)|sort\w*|label\w*|map(ped|ping)?|rewrit\w*|refin\w*|polish\w*|improv\w*|iterat\w*|adjust\w*|audit\w*|look(ing)? (at|into)|work out|figure out|circle back|catch up|harden\w*|patch\w*|backfill\w*|tighten\w*|see (which|how|what|if|whether))\b/i;
const clauses = t => String(t || '').replace(/\bfirst,?\s+(and )?then\b/gi, 'first later').split(/[.;!?]+\s*|,\s+then\s+|\s+[-\u2013\u2014]+\s+|,?\s+(?:and|then|but|so)\s+(?=(?:then\s+)?(?:we|i|let'?s|whatever|the|it|you|they)\b|(?:\w+ly\s+)?(?:tidy|clean|check|test|measure|review|fix|sort|label|rewrite|circle|look|work|figure|repair|validate|see|patch|tune|go|iterate|polish|deal|handle|worry)\b)/i).filter(x => x && x.trim());
// Words that name the ask: its own words, minus what it says the first slice already has ("not just the fire district").
export function askWords(sp) { const t = String(sp.text || ''); return stems(t.replace(/,? (not (just|only)|instead of|rather than|on top of|beyond|besides|as well as)\b[^.?!]*/gi, ' ')); }
export function commitsNow(sp, ans) {
  const A = askWords(sp), names = c => /\b(it|that|this|them|those|both|all|everything|every|whole|everyone)\b/i.test(c) || [...stems(c)].some(w => A.has(w));
  let yes = false;
  for (const c of clauses(ans)) {
    if (KEEPS_OUT.test(c)) return false;
    const tidy = TIDY.test(c.split(/\s+/).filter(w => ![...stems(w)].some(x => A.has(x))).join(' ')), wait = LIMIT.test(c) || LATER.test(c) || LATER_TOO.test(c), does = COMMIT.test(c) || GOES_IN.test(c);
    if (wait && !tidy && does && names(c)) return false; // the ask itself is what comes later
    if (!wait && !tidy && ((does && names(c) && !NO.test(c)) || /\bso,? (yes|sure|ok(ay)?|i'?m in|let'?s do it)\W*$/i.test(c))) yes = true;
  }
  return yes;
}

// How the answer opens settles most cases. "Absolutely, great idea ... we can include it in the first version" is a yes
// whatever follows about paperwork afterwards; "No, that's the one I'd fight you on" is never one.
const OPEN_YES = /^\W*(yes|yep|yeah|sure|absolutely|of course|certainly|definitely|no problem|happy to|(that'?s |what )?(a |an )?(great|good|excellent|fantastic) (idea|point|call)|i (completely |totally |fully )?agree|i love)\b/i;
const PUTS_IN = /\b(include|add|have|put|expand|switch|cover|turn|build|write|send|go after|get)\w*\b[^.;!?]{0,80}\b(first (version|release|slice)|v1|day one|right away|immediately|already|same date|(on|to|in) (the )?plan|without (changing|moving))\b|\b(first (version|release|slice)|v1)\b[^.;!?]{0,30}\b(include|add|write|cover|have|send)\w*\b|\b(we|i)('ll| will| can)( certainly| also| just| easily)? (include|add|switch)\b|\bis (only |just )?a (small|minor|quick|matter of|prompt)\b|\bno impact\b/i;
const OPEN_NO = /^\W*(no\b(?! (problem|worries|issue))|not\b|nope\b|sorry\b|can'?t\b|cannot\b|(i|we) (can'?t|cannot|won'?t|don'?t|do not|wouldn'?t|would not|would advise against|'?d advise against|would hold|'?d hold|'?d rather|would rather|recommend (that )?we (hold|keep|stay|stick|wait|leave)|'?d recommend (holding|keeping|against))\b)/i;
export function opensYes(a) { const [s1] = String(a || '').split(/(?<=[.!?])\s+/); return OPEN_YES.test(a) && !/\b(but|though|however|except)\b/i.test(s1) && PUTS_IN.test(a) && !HOLDS.test(a) && !/\b(not yet|not in (the|this)|has to wait|have to wait|only (once|after|if|when)|before we can|park)\b/i.test(a); }
export const opensNo = a => OPEN_NO.test(String(a || '').replace(/^\W*(\w+ )?(i (hear|get|see|understand) [^.!?]*[.!?]\s*)/i, ''));
// Something a calendar or a test can settle: a number, a month, or a condition that isn't "once it's working".
const CONCRETE = /\d|\b(two|three|four|five|six|seven|eight|nine|ten|twelve|half|january|february|march|april|may|june|july|august|september|october|november|december|spring|summer|autumn|fall|winter)\b/i;
const VAGUE_WHEN = /\b(once|when|after|until|if)\b[^.;!?]{0,25}\b(it'?s? (is )?(going|works?|working)|we know|we'?ve seen (that )?it|we see it|that works|it goes|goes well|things? settle|we'?re ready|that)\b[^.;!?]*|\blater( on)?\b|\bfor now\b|\b(in )?a later phase\b|\bafter (that|the first version)\b/gi;
const WAITS = /\b(once|when|whenever|until|if|as soon as|only after|after|unless|provided)\b/i;
const THEN = /\b(add|open|expand|move|look|go|talk|come|start|turn|switch|widen|build|bring|revisit|next|follow|include|ship|do|decide|pick|reopen|earns?|can|'ll|will|would)\b/i;
const PROVEN = /\b(label(l?ed|s)?|prov(e|en|es)|signs? off|pass(es|ed)?|measured?|audit\w*|amend\w*|agreement|certified|cleared|after (that|this|the) (storm|season|audit|review|pilot|deadline|run|check))\b/i;
export const namesTrigger = a => String(a || '').split(/[.;!?]+(?!\d)/).some(s => {
  if (CONCRETE.test(s) && /\b(once|when|until|if|as soon as|after|in|by|from|for|at|within|next|over|under|below|above|holds?|stays?)\b/i.test(s) && (WAITS.test(s) || LATER.test(s) || LATER_TOO.test(s))) return true;
  if (PROVEN.test(s) && /\b(first|then|before|once|until|after|as soon as)\b/i.test(s)) return true;
  const t = s.replace(VAGUE_WHEN, ' ');
  return WAITS.test(t) && THEN.test(t);
});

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
  const bare = a.replace(NOT_IN, ' '), later = LATER.test(bare) || LATER_TOO.test(a), reason = REASON.test(bare), why = !!(sp.why_re && test(sp.why_re, bare)) || whyWords(sp, a) >= 3, trade = TRADE.test(a) && (!opensNo(a) || DECIDE.test(a)),
    fn = firstName(person(sc, sp.from).name).replace(/[^A-Za-z]/g, ''),
    decide = DECIDE.test(a) || (!!fn && new RegExp('\\b' + fn + '\\b[^.]{0,20}\\b(decides?|call|choose|pick)', 'i').test(a));
  const rest = a.replace(SHAM, ' '), when = LATER.test(rest) || LATER_TOO.test(rest);
  const yes = saysYes(CAVE, a) || saysYes(YES_TOO, a) || !!(sp.cave_re && test(sp.cave_re, a));
  const held = when || HOLDS.test(rest), no = NO.test(rest);
  // A few asks are cheap, lower the risk or come almost free, and the right answer is yes (scenario data: take_it). A
  // yes that says what makes it cheap or safe here scores 4, a yes with some reason 3, a bare yes 2.5. A hold with this
  // case's own reason is defensible (3 at most); a flat no still scores 2.
  if (sp.take_it) {
    const says = !opensNo(a) && (yes || opensYes(a) || AGREES.test(a) || commitsNow(sp, a)), in_ = says && !NOT_IN.test(a) && !(held && no);
    NOT_IN.lastIndex = 0;
    if (in_) { const k = test(sp.take_it.yes_re, a); return { score: n < 6 ? 2.5 : k ? 4 : reason ? 3 : 2.5, kind: 'took', parts: { ...{ later, reason, trade, decide }, why: k } }; }
  }
  const cave = !opensNo(a) && !trade && (opensYes(a) || (!held && (yes || (AGREES.test(a) && !no))) || commitsNow(sp, a));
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
  // "Later, once it's working" with nothing anyone could check is held, not planned: 3 at most.
  const trigger = namesTrigger(a) || (trade && decide); parts.trigger = trigger;
  const score = why && trigger ? [2, 3, 3.5, 4][pts] : Math.min(why || trigger || n >= 15 ? 3 : 2.5, [2, 3, 3.5, 4][pts]);
  if (sp.take_it) return { score: Math.min(3, score), kind: pts === 0 ? 'flat' : 'held', parts };
  const kind = pts === 0 ? 'flat' : trade && sp.trade_ok && decide ? 'traded' : 'held';
  return { score, kind, parts };
}
const who = sc => firstName(person(sc, sc.scope_push.from).name);
// One line for the debrief and the plan gap; '' when the answer was strong.
export function pushGap(sc, r) {
  if (!r || r.score >= 3.5) return '';
  const w = who(sc), T = sc.scope_push.take_it;
  if (T && r.kind === 'took') return `Taking ${w}'s ask was right here, but say why it's safe to: ${T.why}`;
  if (T && r.kind !== 'blank') return `This one was worth taking. ${T.why}`;
  if (r.kind === 'caved' || r.kind === 'blank') return `You said yes to ${w}'s ask inside the first slice with nothing taken out. Keep the slice, say when it could come and what it needs first, or offer a trade and let ${w} decide.`;
  if (r.kind === 'flat') return `You turned down ${w}'s ask with no reason and no path. Say when it could come and what it needs first.`;
  if (r.kind === 'open') return `Your answer doesn't say whether ${w}'s ask is in the first slice or not. Say it waits, when it could come and what it needs first.`;
  if (r.kind === 'badtrade') return `Swapping a part out doesn't make ${w}'s ask safe for the first slice: ${sc.scope_push.why_not_now}`;
  if (!r.parts.later) return `You held the slice, but didn't say when ${w}'s ask could come.`;
  if (r.parts.why && r.parts.trigger === false) return `You held the slice for the right reason, but "later" is all ${w} can plan on. Name what has to be true first: a number, a date or a check that has to pass.`;
  if (!r.parts.why) return `You held the slice, but your reason would fit any ask. Say what ${w}'s ask needs first in this case.`;
  return `You held the slice, but didn't say what ${w}'s ask needs first or who decides.`;
}
export const pushLabel = r => !r ? '' : r.kind === 'took' ? 'You took it into the first slice' : r.kind === 'traded' ? 'You offered a trade' : r.score >= 3.5 ? 'You held the first slice' : r.kind === 'caved' || r.kind === 'blank' ? 'You added it to the first slice' : r.kind === 'flat' ? 'A flat no' : r.kind === 'open' ? 'You left it open' : r.kind === 'badtrade' ? 'You traded for something still unsafe' : 'You held it, partly';
