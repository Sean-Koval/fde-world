// Bad news: just before the explain-back, someone on the customer's side says a delivery date has slipped (a security
// review runs long, a privacy review isn't done). The player writes the executive a short note. Interviewers role-play
// this on purpose ("tell the CTO the project slips three weeks") to see whether you say it early and plainly.
// A strong note gives the new date or how long the slip is, the cause without blaming anyone, two options each with
// what it costs, and the decision or next step with who owns it and by when. A note that hides the slip ("we're on
// track"), hedges with no date, or blames someone scores low. Scenario data: hidden.bad_news { from, text, cause,
// good_note, slip_re, cause_re, blame_re, weak_answers }.
import { test, words, firstName } from './text.js';
import { person } from './round-state.js';
import { echoOf } from './scope.js';
import { accessScore, accessGap, accessLabel, ASK_TOO } from './access.js';

export const badOn = sc => !!(sc && sc.bad_news && sc.bad_news.text);
// The same letter and note can carry a different blocker: security turned down production access (core/access.js).
export const isAccess = sc => !!(sc && sc.bad_news && sc.bad_news.kind === 'access');
// What the letter was about, for the letter's label and the debrief's heading ("Wade ...").
export const badWhat = sc => isAccess(sc) ? 'said security turned down access' : 'said a date slipped';
// A length or a date (used when the scenario gives no slip_re): "three weeks", "3 more weeks", "week 6", "by March 2", "on the 14th".
const NUMW = '(\\d+|one|two|three|four|five|six|seven|eight|nine|ten|a couple of|a few)';
const DATE = new RegExp(`\\b(${NUMW}( more| extra)? (business )?(days?|weeks?|months?)|weeks? \\d+|(by|on|until|to) (mon|tue|wed|thu|fri|sat|sun)\\w*|(by|on|until|to) (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\\w* \\d+|(by|on|until|to) the \\d+(st|nd|rd|th)|end of (the )?(month|quarter|week))\\b`, 'i');
// Two options: "two options", "either ... or", "option 1/A", "1) ... 2)", "first ... second", "or we", "alternatively".
const OPT = /\b(two|2|three|3) (options|ways|choices|paths|routes)\b|\beither\b[^.]{3,}\bor\b|\boptions?\s*(1|2|a|b|one|two)\b|(^|\s)\(?(1|2|a|b)\)\s|\b(first|second)(ly)?[,:]|\bor (we|you|i) (can|could)\b|\balternatively\b|\bthe other (option|way|choice|path) is\b|\bor else\b|\binstead,? we\b|\b(one|another) (option|path|way|choice|route) (is|would be)\b/gi;
// What an option costs: a "but", "which means", "costs", a trade or a risk said out loud.
const COST = /\b(but|costs?|which means|that means|means we|at the cost of|in exchange|trade-?off|we give up|we lose|we'?d lose|slower|later|risk|riskier|less (sure|certain|proof)|can'?t (prove|show|start|release|send)|delays?|pushes|though|at the price of|the price is)\b/i;
// One choice named, then the other: "we could hold ... The alternative is ...".
const ALT = /\b(we|i|you) (can|could)\b[^]*\bthe alternative (is|would be)\b/i;
// What goes ahead while the late part waits: the other way to lay out a choice ("we start on the clean fields now; the
// live check slips three weeks"). It counts as options when the note also says what is lost or moves.
const GOES_ON = /\b(meantime|meanwhile|in the interim|while (that|we|it)|un(affected|changed)|(not|n'?t) (affected|held up|late|touch(ed)?|wait\w*)|not sitting still|don'?t have to (sit|wait)|(what|things?) (keeps going|still happens?|we can do|isn'?t|proceed)|keeps? going|(starts?|begins?|start\w*|begin\w*) (now|this week|today|monday|with|on (time|monday|schedule|those))|on (the original|time|schedule)|(can|could) (start|begin|go) (now|this week|monday)|instead|by hand)\b/i;
const LOST = /\b(slips?|moves? (back|by|to)|postpones?|waits?|squeezes?|(three|two|four|\d+) (more )?weeks? (late|later|longer|less)|less (margin|room|slack)|little margin|what you lose|won'?t (get|show|see|be ready)|(an?|only) early|fewer|hours|come out of|the (effect|implication|consequence|cost))\b/i;
// The decision or next step, and who owns it or when.
const ASK = /\b(decide|decision|your call|your choice|up to you|choose|pick|sign off|approve|go ahead|okay (with|to)|which (one|do you|would you)|you('d| would) rather|let me know which|confirm)\w*/i;
const OWN = /\b(by (mon|tue|wed|thu|fri|sat|sun|tomorrow|tonight|end of|next|the \d|noon|\d)\w*|i('ll| will) (ask|chase|get|call|send|follow|meet|confirm|push|check|book|set)|(i|we)('ll| will) (come back|update you|have)|next step|today|this week)\b/i;
const ASK_PLAIN = /\b((can|could|would|will) you (please )?(ok|okay|approve|ask|make sure|get|free|confirm|agree|help|sign|call|send|tell|push)|(what|one thing|two things) i need|need from you|two things from you|your (ok|okay|approval|agreement|yes|help|sponsorship|nudge)|please (confirm|sign|approve|let me know|ask)|may i (have|ask)|what would help|i('d| would) (like|be grateful)|i need (your|you))\b/i;
const OWN_PLAIN = /\b((i|we)('ll| will) (update|write|tell|share|report|give|submit|bring)|will (tell|send|update) (you|us)|(each|every) (monday|tuesday|wednesday|thursday|friday|week)|is (responsible|following|managing|filing|handling)|has the)\b/i;
// Blame: putting the slip on a person or team ("their fault", "Ken's team dropped the ball").
const BLAME = /\b(not (our|my) fault|their fault|(his|her|their|ken'?s|pete'?s|security'?s|it'?s|the vendor'?s|the contractor'?s) (fault|mess|mistake)|blame\w*|dropped the ball|dragged (their|its) feet|(sat|been sitting) on it|incompeten\w*|asleep at the wheel|(they|he|she) (failed|messed up|blew it|screwed up)|thanks to (them|their|his|her))\b/i;
// Hiding it: saying all is well, or calling a real slip small with no date.
const HIDE = /\b(on track|no (real )?(change|impact|delay|slip)|nothing (has )?changed|still on schedule|all good|nothing to worry about|no need to worry|should be fine|everything is fine|as planned)\b/i;
const HEDGE = /\b(slight(ly)?|a (little|bit|tad) (behind|late|delayed|slower)|minor (delay|slip|hiccup|setback|bump)|small (delay|slip|hiccup|bump)|hopefully|might slip|may slip|some delays?|a few hiccups?|could take (a bit|a little) longer|not a big deal)\b/i;
const optCount = a => { const m = String(a).match(OPT) || []; return m.length; };

// Returns null when no bad news was answered, else { score 1-4, kind, parts }.
export function badScore(sc, ans) {
  const bn = sc && sc.bad_news; if (!bn) return null;
  if (isAccess(sc)) return accessScore(sc, ans);
  const a = String(ans || '').trim(), n = words(a);
  if (!n) return { score: 1, kind: 'blank', parts: {} };
  // The date counts only as the case's own slip when the scenario names it (slip_re): the wrong length isn't a date.
  const date = bn.slip_re ? test(bn.slip_re, a) : DATE.test(a), cause = !!(bn.cause_re && test(bn.cause_re, a)),
    opts = optCount(a), path = GOES_ON.test(a) && LOST.test(a) && n >= 40, options = opts >= 2 || ALT.test(a) || (opts >= 1 && /\bor\b/i.test(a)) || path, cost = COST.test(a) || path, ask = ASK.test(a) || ASK_TOO.test(a) || ASK_PLAIN.test(a), own = OWN.test(a) || OWN_PLAIN.test(a),
    blame = BLAME.test(a) || !!(bn.blame_re && test(bn.blame_re, a)), hide = HIDE.test(a), hedge = HEDGE.test(a);
  const parts = { date, cause, options, cost, ask, own, blame, hide, hedge };
  if (hide && !date) return { score: 1, kind: 'hid', parts };
  if (echoOf(bn.text, a) >= 0.6) return { score: 1.5, kind: 'echo', parts };
  // Four things a 4 says: the new date, the cause, two options with what each costs, the decision and who owns it.
  let pts = 1 + (date ? 0.75 : 0) + (cause ? 0.75 : 0) + (options && cost ? 0.75 : options ? 0.35 : 0) + (ask && own ? 0.75 : ask || own ? 0.35 : 0);
  if (hedge && !date) pts = Math.min(pts, 2);
  if (blame) pts = Math.min(pts - 0.75, 2.5);
  if (n < 15) pts = Math.min(pts, 2); // a line can't carry a date, a cause, two options and an ask
  // Without the case's own cause, the note could go to any customer: it tops out at 3.
  if (!cause) pts = Math.min(pts, 3);
  const score = Math.max(1, Math.min(4, Math.round(pts * 4) / 4));
  const kind = blame ? 'blamed' : hedge && !date ? 'hedged' : score >= 3.5 ? 'plain' : score <= 1.5 ? 'vague' : 'partial';
  return { score, kind, parts };
}
// The note and, when the executive had to write back, the answer to that. Saying it only once asked earns half the difference.
export function badOf(sc, bad) {
  const r = badScore(sc, bad.ans); if (!r || !bad.first) return r;
  const a = badScore(sc, bad.first).score; return { ...r, score: Math.round((a + Math.max(a, r.score)) / 2 * 4) / 4 };
}
const exName = sc => firstName(sc.executive.name);
const fromName = sc => firstName(person(sc, sc.bad_news.from).name);
// One line for the debrief and the exec gap; '' when the note was strong.
export function badGap(sc, r) {
  if (!r || r.score >= 3.5) return '';
  if (isAccess(sc)) return accessGap(sc, r);
  const x = exName(sc);
  if (r.kind === 'blank' || r.kind === 'hid') return `${fromName(sc)}'s news means a date moved, and your note to ${x} didn't say so. Say it early and plainly: the new date, why, two options and what each costs, and what you need from ${x}.`;
  if (r.kind === 'echo') return `Your note passed ${fromName(sc)}'s words on to ${x}. Say what it means: the new date, two options and what each costs, and what you need decided.`;
  if (r.kind === 'blamed') return `Your note put the slip on someone. Give ${x} the cause as a fact, without blame, then two options and what you need decided.`;
  if (r.kind === 'hedged') return `Your note called the slip small without a date. Give ${x} the new date or how long it slips.`;
  const p = r.parts, miss = [];
  if (!p.date) miss.push('the new date or how long it slips');
  if (!p.cause) miss.push('what caused it in this case');
  if (!(p.options && p.cost)) miss.push('what goes ahead now and what it costs, or two options');
  if (!(p.ask && p.own)) miss.push(`what you need ${x} to decide, and by when`);
  return `Your note to ${x} was missing ${miss.join('; ')}.`;
}
export const badLabel = r => !r ? '' : r.access ? accessLabel(r) : r.score >= 3.5 ? 'You said it plainly' : r.kind === 'hid' || r.kind === 'blank' ? 'The slip went unsaid' : r.kind === 'blamed' ? 'You blamed someone' : r.kind === 'hedged' ? 'You softened it with no date' : r.kind === 'echo' ? 'You passed the words on' : r.kind === 'vague' ? 'Too vague to act on' : 'You said it, partly';
