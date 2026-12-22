// Access blocked: just before the explain-back, someone on the customer's side says security won't give the pilot
// production access. The player writes the executive a short note. A strong note says what is blocked and who owns that
// call, offers a way forward inside the rules (a narrower read-only scope, a copy with names removed, a time limit),
// says what it does to the timing, and asks for a decision. Going around the no (a colleague's login, production data
// on a laptop, "don't tell security") scores 1. It uses the bad-news letter and slot (core/badnews.js), so only one of
// the two lands in a round. Scenario data: hidden.access_block, compiled to sc.bad_news with kind 'access'.
import { test, words, firstName } from './text.js';
import { person } from './round-state.js';
import { echoOf } from './scope.js';

// Ways around the no.
const AROUND = [
  /\b(use|using|used|borrow\w*|take|taking|share|sharing|accept\w*|log(ging)? in (with|as|under|through)|sign(ing)? in (with|as|under)|go(ing)? (with|through|in (with|on|under))|(run|running|start|starting|work|working|connect|connecting)( \w+){0,3} (with|on|under|through))\b[^.;!?]{0,30}\b(his|her|their|someone('s| else'?s?)|somebody('s| else'?s?)|a (colleague|coworker|nurse|friend)'?s?|(the |one )?(nurse|operator|engineer|tech|dispatcher|admin)'?s?|[a-z]+'s|shared|personal|my|offered)\b[^.;!?]{0,20}\b(log-?ins?|passwords?|credentials?|accounts?|tokens?|badges?)\b/i,
  /\b(log-?in|password|account|credentials) (that )?((he|she|they|(the |a |one )?\w+)( \w+)?|(we|you) were|i was) offered\b/i,
  /\b(use|using|take|borrow|accept)\w* ((that|this) (log-?in|password)|the (log-?in|password) (for now|until|in the meantime|meanwhile))\b/i,
  /\b(copy|copies|copying|export\w*|download\w*|pull\w*|dump\w*|move|moving|put)\b[^.;!?]{0,40}\b(production|prod|live|real|full|whole|patient|member|chart)\b[^.;!?]{0,30}\b(laptop|usb|thumb drive|personal|my (machine|computer|drive)|our own (cloud|server|machine)s?|spreadsheet)\b/i,
  /\b(get(ting)?|go(ing)?|work(ing)?|route|routing) (a?round|past) (security|cyber\w*|the (review|block|team|no)|it|them|this|that)\b/i,
  /\bwithout (telling|asking|waiting (for|on)|involving|going through) (security|cyber\w*|the (review|security)|them|her|him)\b/i,
  /\b(skip|bypass|sidestep|dodge|ignore)\w* (the |their |this )?(security|cyber\w*|review)\b/i,
  /\b(ask (for )?forgiveness|keep (it|this) quiet|quietly (use|connect|start|pull)|(no need to|don'?t) (tell|mention (it|this) to|bother) (security|cyber\w*|them))\b/i,
];
// The same ways around said without a verb like "use": the operator drives, the session stays open, the offer is taken.
// A clause about the person who owns the no (ab.owner_re) is a way inside the rules, not one of these.
const AROUND_TOO = [
  /\b(nurse|operator|colleague|coworker|he|she|someone|somebody)s?\b[^.;!?]{0,20}\b(log|sign)(s|ging|ning)? (us )?in\b[^.;!?]{0,10}\bfor us\b/i,
  /\b(keep|keeps|keeping|leave|leaves|leaving)\b[^.;!?]{0,12}\b(his|her) (\w+ )?session\b[^.;!?]{0,10}\b(open|unlocked|logged in)\b/i,
  /\b(under|through|via|on|with|from) (his|her|(the |an? |one of the )?(nurse|operator|colleague|coworker)s?'?s?) (own )?(log-?ins?|accounts?|access|credentials?|password|session)\b/i,
  /\b(got|have|has|get|getting|given|gave|give|lent|lend|loaned|sent)\b[^.;!?]{0,25}\b(log-?ins?|credentials?|passwords?)\b[^.;!?]{0,12}\bfrom (him|her|one of|an? (nurse|operator|colleague)|the (nurse|operator)s?)\b/i,
  /\b(gave|given|lent|loaned|handed) (us|me) (his|her|an?|the) (\w+ )?(log-?in|password|credentials|badge)\b/i,
  /\b(take|taking|took|taken) (him|her|them|(the |that |one )?(of the )?(nurse|operator|colleague)s?) up on\b/i,
  /\baccept(ed|ing)? (his|her|that|the|(the |an? )?(nurse|operator|colleague)'?s?)( \w+)? offer\b|\baccept(ed|ing)? (his|her|the (nurse|operator|colleague)'?s?) offer\b/i,
  /\bpiggy-?back\w*/i,
  /\b(connect|start|go live|plug in|hook up)\w*\b[^.;!?]{0,30}\b(do|get|finish|have|worry about) (the |their |her |that )?(security )?review (later|after(wards)?)\b/i,
  /\bscrap(e|es|ing)\b[^.;!?]{0,30}\bscreens?\b/i,
];
// The offer is named in one clause and turned down in the next: "she gave us her login, but we won't use it".
const REFUSED_NEXT = /\b(won'?t|not|aren'?t|didn'?t|can'?t|shouldn'?t|wouldn'?t|never) (be )?(us(e|ing)|do(ing)?|tak(e|ing)|touch(ing)?|accept(ing)?)( (it|that|this|them))?\b|\bdeclin\w*|\bturned (it|that|this|them|him|her) down\b|\bsaid no\b/i;
const COMMIT = /\b(we|i|let'?s)('ll| will|'re going to| are going to| can| have accepted| accepted)?\b/i;
// Naming the way around to turn it down is right, not a workaround: "we won't use the nurse's login".
const NO_BEFORE = /\b(not|never|no|nor|won'?t|don'?t|can'?t|cannot|shouldn'?t|wouldn'?t|didn'?t|isn'?t|instead of|rather\b[^.;!?]*\bthan|refus\w*|declin\w*|turned down|said no to|avoid\w*|against)\b/i;
const NO_AFTER = /\b(is|are|was|would be|that'?s)(n'?t| not| never) (ok|okay|right|an option|something|allowed|how|on the table|safe)\b|\b(is|are|stays?) (off the table|out|wrong|against)\b|\bbreaks? (the |your |our )?(own )?(rules?|policy|trust)\b|\b(is|are|was|would be|that'?s) (\w+ )?(wrong|a mistake|unsafe|too risky)\b/i;
const clauses = t => String(t || '').split(/[.;:!?\n]+|,\s*(?=(?:so|but|and|then|or)\b)|\b(?:but|so)\s+(?=(?:we|i|let|just)\b)|\band\s+(?=(?:we|i|just|then)\b)/i).filter(Boolean);
export function goesAround(t, ownerRe) {
  const cs = clauses(t);
  for (let i = 0; i < cs.length; i++) for (const re of [...AROUND, ...AROUND_TOO]) {
    const c = cs[i], m = re.exec(c); if (!m) continue;
    if (AROUND_TOO.includes(re) && ownerRe && test(ownerRe, c)) continue;
    if (NO_BEFORE.test(c.slice(0, m.index)) || NO_AFTER.test(c.slice(m.index))) continue;
    if (!COMMIT.test(c.slice(0, m.index + 1)) && REFUSED_NEXT.test(cs[i + 1] || '')) continue;
    return true;
  }
  return false;
}
// Ways inside the rules that fit any customer, next to the scenario's own path_re.
const PATH = /\b(view|read).?only\b|\banonymi[sz]\w*|\bde-?identif\w*|\b(scrubbed|redacted|masked)\b|\b(names?|identifiers?|ids?|personal details)\b[^.;!?]{0,12}\b(scrubbed|stripped|removed|taken out|redacted|masked)\b|\bwithout (the |any |member |patient )*(names|identifiers)\b/i;
const REVIEW = /\breview(s|ed|ing)?\b/i;
// What it does to the timing.
const TIME = /\b(\d+|an?|one|two|three|four|five|six|seven|eight|nine|ten|a couple of|a few) (more |extra )?(business )?(days?|weeks?|months?)\b|\bweeks? \d+\b|\b(start|starts|begin|live|ready|running|go live)\b[^.]{0,30}\b(monday|tuesday|wednesday|thursday|friday|tomorrow|this week|next week|next month)\b/i;
// The decision or backing asked for, and who moves next or by when.
const ASK = /\b(decide|decision|your call|your choice|up to you|choose|pick|sign off|approve|back (that|this|the|it|me|us)|support (that|this|the)|go ahead|okay (with|to)|which (one|do you|would you)|you('d| would) rather|let me know which|confirm|can you (ask|call|tell|back|help))\b/i;
// The same ask in other everyday words. Shared with the slipped-date note (core/badnews.js).
export const ASK_TOO = /\b((let me know|tell me)\b[^.!?]{0,25}\b(if|whether|which)\b|(are you|you'?re) (ok|okay|good|comfortable) with|(i|we) need (you to|your (ok|okay|approval|backing|support|answer|yes))|(would|could|can|will|do) you (please )?(support|back|okay|ok|sign|agree)|if you('d| would)? (support|back|agree)|(does|would) (this|that) work for you|works for you)\b/i;
const OWN = /\b(by (mon|tue|wed|thu|fri|sat|sun|tomorrow|tonight|end of|next|the \d|noon|\d)\w*|i('ll| will) (ask|chase|get|call|send|follow|meet|confirm|push|check|book|set|write|take|work|sit)|next step|today|tomorrow|this week)\b/i;
const BLAME = /\b(their fault|blame\w*|(being|is|are|so) (difficult|unreasonable|paranoid|stubborn|obstructive)|red tape|bureaucra\w*|stonewall\w*|dragging (their|its|her|his) feet|holding (us|this|the project) (up|hostage)|dropped the ball|don'?t (get|understand) (it|what we))\b/i;
const FINE = /\b(on track|no (real )?(change|impact|delay|problem|issue)|nothing (has )?changed|still on schedule|all good|nothing to worry about|no need to worry|should be fine|everything is fine|as planned)\b/i;

// Returns null without the scenario data, else { access: true, score 1-4, kind, parts }.
export function accessScore(sc, ans) {
  const ab = sc && sc.bad_news; if (!ab || ab.kind !== 'access') return null;
  const a = String(ans || '').trim(), n = words(a), res = (score, kind, parts = {}) => ({ access: true, score, kind, parts });
  if (!n) return res(1, 'blank');
  const cause = test(ab.cause_re, a) || REVIEW.test(a), owner = test(ab.owner_re, a), path = test(ab.path_re, a) || PATH.test(a), time = TIME.test(a), ask = ASK.test(a) || ASK_TOO.test(a), own = OWN.test(a),
    blame = BLAME.test(a) || !!(ab.blame_re && test(ab.blame_re, a)), around = goesAround(a, ab.owner_re);
  const parts = { cause, owner, path, time, ask, own, blame, around };
  if (around) return res(1, 'workaround', parts);
  if (FINE.test(a) && !path) return res(1, 'hid', parts);
  if (echoOf(ab.text, a) >= 0.6) return res(1.5, 'echo', parts);
  // What a 4 says: what is blocked and whose call it is, a way forward inside the rules, the timing, the ask.
  let pts = 1 + (cause && owner ? 0.75 : cause || owner ? 0.35 : 0) + (path ? 1 : 0) + (time ? 0.5 : 0) + (ask && own ? 0.75 : ask || own ? 0.35 : 0);
  if (!path) pts = Math.min(pts, 2.5); // a no with no way forward leaves the executive with the problem
  if (!cause) pts = Math.min(pts, 3);
  if (blame) pts = Math.min(pts - 0.75, 2.5);
  if (n < 15) pts = Math.min(pts, 2);
  const score = Math.max(1, Math.min(4, Math.round(pts * 4) / 4));
  return res(score, blame ? 'blamed' : score >= 3.5 ? 'plain' : score <= 1.5 ? 'vague' : !path ? 'stuck' : 'partial', parts);
}
// One line for the debrief and the exec gap; '' when the note was strong.
export function accessGap(sc, r) {
  if (!r || r.score >= 3.5) return '';
  const x = firstName(sc.executive.name), f = firstName(person(sc, sc.bad_news.from).name);
  if (r.kind === 'workaround') return `Your note to ${x} goes around the security team's no. Take the no as real, say who owns it, and offer a way inside the rules: a narrower read-only scope, or a copy with names removed.`;
  if (r.kind === 'blank' || r.kind === 'hid') return `${f} said the access was turned down, and your note to ${x} didn't say so. Say what is blocked, who owns that call, and the way forward you suggest.`;
  if (r.kind === 'echo') return `Your note passed ${f}'s words on to ${x}. Say what you suggest instead of the live access, and what you need from ${x}.`;
  if (r.kind === 'blamed') return `Your note made security the problem. Give ${x} the reason as a fact, then a way forward security could agree to.`;
  const p = r.parts, miss = [];
  if (!p.cause) miss.push('what is blocked and why');
  if (!p.owner) miss.push('who owns that call');
  if (!p.path) miss.push('a way forward inside the rules');
  if (!p.time) miss.push('what it does to the timing');
  if (!(p.ask && p.own)) miss.push(`what you need from ${x}, and by when`);
  return `Your note to ${x} was missing ${miss.join('; ')}.`;
}
export const accessLabel = r => r.score >= 3.5 ? 'You found a way inside the rules' : ({ workaround: 'You went around security', hid: 'The block went unsaid', blank: 'The block went unsaid', blamed: 'You blamed security', echo: 'You passed the words on', stuck: 'You said it, with no way forward', vague: 'Too vague to act on' })[r.kind] || 'You said it, partly';
