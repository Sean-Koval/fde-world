// Moment-to-moment reactions: what the people in the room say when you lock a card, answer Sam, or brief the
// executive. Feedback only. Nothing here feeds the score; the checks are light recomputations of the scripted ones in
// scoring.js and evals.js, so a reaction and the debrief usually agree but never depend on each other.
// Each reaction: { speakerId, mood: 'happy'|'think'|'worried', tone: 'good'|'mixed'|'weak', line }.
// Lines are fixed templates in plain words. They never quote the answer key or name a fact the player hasn't found;
// the only names they use are people already on screen (the curveball's sender, the second requirement's sender).
import { test, words, covers, money, jargonIn, firstName, cw } from './text.js';
import { designText, person } from './round-state.js';
import { judgeGate, lowCeiling } from './evals.js';
import { shapeScore } from './shape.js';
import { saysSpeed } from './speed.js';
import { pushScore } from './scope.js';
import { badOf, isAccess } from './badnews.js';
import { missingParts, partsScore } from './parts.js';
import { replanned, plannedParts, stillBlocked, saysMust, ownWork, safeWords, steerless, blockedDesign, guardWorth, statementCap } from './scoring.js';
import { cleanRound } from './sense.js';
import { shownOn } from './shown.js';
import { namesBelief } from './belief.js';
import { isGuard, saysGaming } from './scoring.js';
import { metricScore } from './metric.js';

export const MOOD = { good: 'happy', mixed: 'think', weak: 'worried' };
// round:speaker states the office scene already animates, by mood (happy leans in, think ponders, worried frowns).
export const MOOD_STATE = { happy: 'lean_in', think: 'think', worried: 'vague' };

const LINES = {
  problem: {
    good: ["That's the number I'd defend to my boss.", "Yes. That's the problem I'd sign my name to.", 'Good. I can take that upstairs as it is.'],
    mixed: {
      numbers: ["Right problem. Tell me where we are today and where we'll land, and I'll back it."],
      guard: ['I like it. What stops this looking good on paper while something else gets worse?'],
      belief: ["Fair, but you've taken our ask at face value. Are we sure it's the right ask?"],
      scope: ["Close. Tell me what's in and what's out before my team assumes it's everything."],
      _: ['Close. I can almost take that upstairs.'],
    },
    weak: {
      nonsense: ["I'm not sure what I'm reading. Tell me in a sentence what we need and how we'd measure it.", "Sorry, that doesn't read as a problem I could take upstairs. What do we actually need?"],
      metricBad: ["That number tells me the tool is busy, not that we're better off."],
      _: ["I'm not sure what we'd measure on Monday.", "I can't take this to my boss yet. What changes for us, and by how much?", 'That sounds like a wish, not a problem we can measure.'],
    },
  },
  plan: {
    good: ['That first slice I can actually staff. Let\'s go.', 'Clear. My team knows what Monday looks like.', "I can run that. And we'll know if it worked."],
    mixed: {
      exit: ['Workable. How will we know the slice is done? Give me a number.'],
      parts: ['Good start, but I see gaps between here and live.'],
      curveSlow: ['That works now. It took a while to get there after the news, though.'],
      caved: ['We just said yes to more in the first slice. What comes out to make room?'],
      flat: ["A flat no won't land upstairs. Give them a date for it, or a reason they can repeat."],
      _: ["Doable, though I'd want to see the steps in between."],
    },
    weak: {
      nonsense: ["I can't make a plan out of that. What do we do first, and how do we know it worked?", "My team couldn't start from this. Write the first steps in plain words."],
      curve: ['Hold on. That first slice still does what {curve} just ruled out.'],
      risky: ["My team won't sign up to that. It's too risky for a first step."],
      _: ["I can't staff this. Where do we actually start?", 'Everything at once is how projects die here.', "I don't see a first step small enough to ship."],
    },
  },
  design: {
    good: ["That's a design I'd put my name on.", "Clean. I'd walk this into the room.", 'Good. You thought about how it breaks before I had to ask.'],
    mixed: {
      safety: ["Solid shape. I'm going to push on what the model can touch."],
      inject: ["Solid shape. I'm going to push on what the model can touch."],
      curve2miss: ["Did this change after {curve2} came by? I can't see where."],
      missing: ["The bones are good. A couple of pieces I'd expect aren't there yet."],
      cost: ["Nice. I'll want the monthly bill before the exec asks."],
      breaks: ["Looks right. What happens on the day it's wrong?"],
      _: ['Decent. A few things I want to poke at.'],
    },
    weak: {
      nonsense: ["I can't take that into the room. Tell me what runs, what it can touch and what a person checks.", "That doesn't describe a system yet. Walk me through what happens to one case."],
      write: ['This worries me. One bad call and the model writes where it shouldn\'t.'],
      curve2: ['{curve2} just ruled that out, and the design still does it.'],
      risky: ["I can't take this into the room as it is."],
      _: ["I'm not sure this survives the first hard question.", "We'd get taken apart in there with this.", 'Too much is left to the model and to luck.'],
    },
  },
  sam: {
    good: ["That's the answer. Say it just like that in the room.", 'Good. Specific, and it names the control.', "Right. That one won't trip us up."],
    mixed: { _: ["Okay, but I'd want to hear how, not just that.", 'Half there. Name the control, not the intent.', "Fine. Be ready for them to push on it."] },
    weak: {
      empty: ["You left that one blank. They'll ask it."],
      nonsense: ["I couldn't follow that. Answer the question in a sentence or two.", "That won't land in the room. What's the actual answer?"],
      sanitize: ["Telling the model to ignore it isn't a control. What actually stops it?"],
      _: ["\"We'll handle it\" won't survive the room. How, exactly?", "That's a promise, not an answer.", "They'll push straight past that. Give me the how."],
    },
  },
  judge: {
    good: ['Right. The agreement number flatters it; the misses are what count.', "Good call. That's how I'd use it too.", "Yes. It earns a role, just not the last word."],
    mixed: {
      fails: ['Look past the agreement number. What about the failures it passed?'],
      backstop: ['And when it gets one wrong, what catches it?'],
      overcautious: ['Read those numbers again. Would a person reviewing every one do much better?'],
      rubric: ['Before the judge: how often do the two reviewers agree with each other?'],
      _: ['Getting there. What backs it up?'],
    },
    weak: { nonsense: ["I couldn't follow that. Can the judge gate the release on its own, yes or no, and why?"], _: ["I wouldn't gate a release on that alone.", "I'd look harder at that table before I said yes.", "That's the number it wants you to read."] },
  },
  samAll: {
    good: ['Good answers. Let\'s bring them in.'],
    mixed: ["Fair. Tighten those up if they ask. Ready?"],
    weak: ["If they ask what I asked, we're in trouble. Ready anyway?"],
  },
  exec: {
    good: ['Plain enough that I can repeat it to the board.', 'Good. I know what this buys us and what stays with my people.', 'That I can explain upstairs. Go ahead.'],
    mixed: {
      number: ['I follow, but give me one number I can hold you to.'],
      pressure: ["You didn't quite answer what I asked."],
      people: ['And what stays with my people?'],
      jargon: ['Mostly clear, though you lost me on a word or two.'],
      slip: ["That's the plan, but I still don't know the new date or what I'm choosing between."],
      access: ["That's the plan, but who said no to the access, and what do you need from me?"],
      workaround: ["The plan's fine. Going around our security team isn't. Fix that first."],
      _: ["Okay. I'll want more before I sign anything."],
    },
    weak: {
      jargon: ['I lost you at the acronyms. What does it actually change for us?'],
      slip: ["So did the date move or not? I need to hear that from you straight."],
      access: ["So can you get to the data or not? Tell me who said no and what you need."],
      workaround: ["You want to go around our own security team? No."],
      empty: ['I came in for an answer.'],
      nonsense: ["I'm sorry, I didn't follow any of that. What does this change for us, and when?"],
      _: ["I didn't follow that. What does it change for us, and when?", 'That sounds expensive and vague.', "I still can't tell what this buys us."],
    },
  },
};

const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const pickOf = (arr, seed) => arr[hash(seed) % arr.length];
const toneOf = (avg, good = 3, mixed = 2.25) => avg >= good ? 'good' : avg >= mixed ? 'mixed' : 'weak';
function lineFor(group, tone, gap, seed, sc) {
  const g = LINES[group][tone], arr = Array.isArray(g) ? g : (g[gap] || g._);
  return fill(pickOf(arr, seed), sc);
}
// "Dr. Hannah Brooks" -> "Dr. Brooks"; anyone else by first name.
const callName = n => { const w = String(n || '').trim().split(/\s+/); return /^(dr|mr|mrs|ms|prof)\.?$/i.test(w[0]) && w.length > 1 ? w[0] + ' ' + w[w.length - 1] : firstName(n); };
function fill(line, sc) {
  return line.replace('{curve}', callName((sc.curveball && sc.curveball.from && sc.curveball.from.name) || 'Legal'))
    .replace('{curve2}', callName(sc.curveball2 ? person(sc, 'curve2').name : 'They'));
}
const out = (speakerId, tone, line) => ({ speakerId, mood: MOOD[tone], tone, line });

// Who speaks. Problem: the sponsor (first in the cast). Plan: whoever owns delivery. Design and review: Sam.
export const sponsorOf = sc => sc.cast[0].id;
export function deliveryOf(sc) {
  const rest = sc.cast.slice(1);
  const by = re => rest.find(c => re.test(c.role || ''));
  const d = by(/manag|team lead|operations|ops\b|practice/i) || by(/\bIT\b|architect|engineer|integration|platform/i)
    || rest.find(c => !/compliance|counsel|legal|fraud|security/i.test(c.role || ''));
  return (d || sc.cast[0]).id;
}

const hasNum = s => /\d/.test(s || '');
const PEOPLE = /(staff|people|adjusters?|your team|person|humans?|nurses?|associates?|underwriters?|coders?|advisors?|clerks?|specialists?|reviewers?|attorneys?|lawyers?|analysts?|clinicians?|officers?|managers?|teachers?|counselors?|brokers?|dispatchers?|pharmacists?|technicians?|engineers?|team)/i;

/* ---------- cards ---------- */
function problemCheck(sc, R) {
  const p = R.problem || {}, ms = metricScore(sc, p);
  const metricBad = ms.kind === 'tool' || !(p.metric || '').trim();
  const nums = hasNum(p.base) && hasNum(p.target);
  const met = metricBad ? 1 : ms.kind === 'good' ? ms.score : (nums ? 2.5 : 2);
  const gcount = [p.g1, p.g2].filter(isGuard).length;
  const gaming = saysGaming(p);
  const guard = Math.min(4, 1 + guardWorth(p.g1) + guardWorth(p.g2) + (gaming ? 1 : 0)), stated = statementCap(sc, p.problem);
  const misOk = namesBelief(sc, p);
  let scope = 1 + ['ins', 'outs', 'assume'].filter(k => (p[k] || '').trim()).length; if (!misOk) scope = Math.min(scope, 2.5);
  const avg = (met + guard + scope + stated) / 4;
  const tone = metricBad ? 'weak' : toneOf(avg);
  const gap = metricBad ? 'metricBad' : !nums ? 'numbers' : gcount < 2 ? 'guard' : !misOk ? 'belief' : scope < 3 ? 'scope' : '_';
  return { tone, gap };
}
function planCheck(sc, R) {
  const pl = R.plan, parts = pl.parts.filter(x => (x || '').trim()), ptxt = [...pl.parts, pl.slice, pl.exit].join('. ');
  const ref = sc.answer_key.reference_decomposition || [];
  const shown = plannedParts(R), miss = missingParts(sc, shown), covd = ref.length - miss.length, struct = partsScore(sc, miss, shown);
  let slice = (pl.slice || '').trim() ? (hasNum(pl.exit) ? 4 : 2.5) : 1;
  const nowTxt = pl.parts.filter((x, k) => (x || '').trim() && pl.st[k] === 'Now').join('. ') + '. ' + pl.slice;
  const violates = stillBlocked(sc, R, nowTxt); if (violates) slice = Math.min(slice, 1.5);
  let rec = 2.5, slow = false;
  if (R.curve) { rec = violates ? 1 : replanned(sc, R, nowTxt, ptxt) ? 3.5 : 2; slow = R.replanSecs != null && R.replanSecs > 120; }
  const flags = (sc.checks.red_flags || []).filter(f => f.re && f.scope !== 'design' && test(f.re, ptxt));
  const avg = (struct + slice + rec) / 3 - 0.5 * flags.length;
  const push = R.push ? pushScore(sc, R.push.ans) : null, pushWeak = !!push && push.score <= 2;
  let tone = violates || flags.length ? 'weak' : toneOf(avg, 2.9); if (pushWeak && tone === 'good') tone = 'mixed';
  const gap = violates ? 'curve' : flags.length ? 'risky' : pushWeak && tone === 'mixed' ? (push.score <= 1 ? 'caved' : 'flat') : !hasNum(pl.exit) ? 'exit' : covd < ref.length - 1 ? 'parts' : slow ? 'curveSlow' : '_';
  return { tone, gap };
}
const FAILS = [/hallucinat|wrong answer|made[- ]up|misclassif|false (positive|negative)|wrong/i, /stale|out of date|outdated|drift/i, /inject|hidden instruction|untrusted/i,
  /runaway|cost (cap|ceiling|limit)|budget (cap|alert)|rate limit/i, /time ?out|latency|retr(y|ies)|backoff|resum/i, /fallback|outage|degrade|fail (open|closed)/i];
const SANITIZE = /saniti[sz]|strip (out )?instructions|filter (out )?(malicious|injection)|(tell|ask|instruct)[^.]{0,20}(the )?(model|it|claude)[^.]{0,10}(to )?ignore/i;
function designCheck(sc, R) {
  const d = R.design || {}, ck = sc.checks, dt = designText(d);
  const shape = shapeScore(sc, d.shape, d.also);
  const mh = ck.must_haves || [], work = ownWork(dt), mhHit = mh.filter(m => saysMust(m, dt, work)).length, mustFrac = mhHit / Math.max(1, mh.length);
  const must = 1 + 3 * mustFrac;
  const drew = shownOn(R, sc), plain = drew.plain, safeOK = test(ck.safety_re, dt) || safeWords(work) || drew.limits || (plain && !drew.alone && !test(ck.write_tool_re, dt)), writeBad = test(ck.write_tool_re, dt) && !safeOK, saniOnly = SANITIZE.test(dt) && !safeOK;
  const injOK = plain || !ck.injection_re || test(ck.injection_re, dt) || steerless(dt) || drew.hostile;
  let safety = safeOK ? 4 : (writeBad || saniOnly) ? 1 : 2; if (!injOK) safety = Math.min(safety, 2.5);
  const fm = 1 + Math.min(3, Math.max(FAILS.filter(re => re.test(dt)).length, drew.fails));
  const cost = plain || money(d.cost) !== null ? 3.5 : 1.5; // no model, no bill to work out
  const flags = (ck.red_flags || []).filter(f => f.re && test(f.re, dt));
  const c2 = sc.curveball2;
  const c2blocked = !!(R.curve2 && c2 && blockedDesign(c2, dt));
  const c2miss = !!(R.curve2 && c2 && !c2blocked && !test(c2.recovery_re, dt) && !(c2.own_re && test(c2.own_re, work)) && !drew.second);
  const comps = [shape, must, safety, fm, cost]; if (R.curve2 && c2) comps.push(c2blocked ? 1 : c2miss ? 1.5 : 3.5);
  const avg = comps.reduce((a, b) => a + b, 0) / comps.length - 0.5 * flags.length;
  const tone = writeBad || c2blocked || flags.length || saniOnly ? 'weak' : toneOf(avg, 3.1);
  const gap = writeBad ? (plain ? 'risky' : 'write') : c2blocked ? 'curve2' : flags.length ? 'risky' : c2miss ? 'curve2miss' : !safeOK && plain ? 'breaks' : !safeOK ? 'safety' : !injOK ? 'inject' : mustFrac < 0.75 ? 'missing' : cost < 3 ? 'cost' : fm < 3 ? 'breaks' : '_';
  return { tone, gap };
}

// Did the player write something on this card that the sense check threw out entirely? Then the person says so.
const nonsenseOn = (C, k) => C.sense.wrote[k] && !C.sense.cards[k];
export function cardReaction(sc, R0, card) {
  const seed = sc.id + card, R = cleanRound(sc, R0);
  if (['problem', 'plan', 'design'].includes(card) && nonsenseOn(R, card)) return out(card === 'problem' ? sponsorOf(sc) : card === 'plan' ? deliveryOf(sc) : 'teammate', 'weak', lineFor(card, 'weak', 'nonsense', seed, sc));
  if (card === 'problem') { const c = problemCheck(sc, R); return out(sponsorOf(sc), c.tone, c.tone === 'good' ? fill(pickOf(LINES.problem.good, seed), sc) : lineFor('problem', c.tone, c.gap, seed, sc)); }
  if (card === 'plan') { const c = planCheck(sc, R); return out(deliveryOf(sc), c.tone, c.tone === 'good' ? fill(pickOf(LINES.plan.good, seed), sc) : lineFor('plan', c.tone, c.gap, seed, sc)); }
  if (card === 'design') { const c = designCheck(sc, R); return out('teammate', c.tone, c.tone === 'good' ? fill(pickOf(LINES.design.good, seed), sc) : lineFor('design', c.tone, c.gap, seed, sc)); }
  throw new Error('unknown card ' + card);
}

/* ---------- Sam's review ---------- */
const DEFLECT = /^\s*(we('| wi)?ll (handle|figure|sort|deal|work|look)|it('?s| will be| should be) (fine|ok|okay)|tbd|n\/?a|not sure|i don'?t know|dunno|later|we'll see|trust (me|us)|no idea|same as above|good question)\b/i;
// What a probe is about, and what a real answer to it has in it.
function probeKind(sc, q) {
  const tp = [sc.curveball2 && sc.curveball2.teammate_probe, sc.curveball && sc.curveball.teammate_probe].filter(Boolean);
  if (tp.some(t => q.startsWith(t))) return 'curve';
  if (/"/.test(q)) return /worst thing/.test(q) ? 'write' : 'own'; // about their own piece, pile or call (samq.js): their words don't say what kind it is
  if (/written in a customer|upload|inject|untrusted|hidden instruction/i.test(q)) return 'inject';
  if (/tools? can write|worst thing/i.test(q)) return 'write';
  if (/how many examples|eval set|where do the labels/i.test(q)) return 'set';
  if (/judge|grader/i.test(q)) return 'judge';
  if (/how fast|slowest/i.test(q)) return 'speed';
  if (/cost|bill|a month/i.test(q)) return 'cost';
  if (/why an agent/i.test(q)) return 'agent';
  if (/in the loop/i.test(q)) return 'loop';
  if (/cut first|slipped/i.test(q)) return 'cut';
  return 'other';
}
// Does the answer talk about what was asked at all (a shared content word)?
const onTopic = (q, a) => { const qs = new Set(cw(q)); return cw(a).some(w => qs.has(w)); };
// What an answer about their own piece, pile or call talks about: the cases that go wrong, who has them, what happens then.
const OWN = /\b(wrong|miss(es|ed)?|right|cases?|piles?|label\w*|check\w*|review\w*|sampl\w*|by hand|queue\w*|wait(s|ing)?|retr(y|ies)|on call|covers?|stops?|stays?|until|the bar|\d+ ?%|\d+ (of|in) \d+|back (to|up)|fix\w*|notic\w*|alerts?|flag\w*|corrects?)\b/i;
const specific = a => words(a) >= 12 && (/\d/.test(a) || /because|so that|which means|rules?|person|people|staff/i.test(a));
function answerHits(sc, kind, a, q) {
  const ck = sc.checks;
  switch (kind) {
    case 'curve': return [sc.curveball2, sc.curveball].some(c => c && test(c.recovery_re, a)) || (onTopic(q, a) && specific(a));
    case 'inject': return test(ck.safety_re, a) || test(ck.injection_re, a) || /data,? not instructions|untrusted|never (choose|chooses|pick|picks|call|calls)|rules? check|fields|can'?t (approve|write|send|change)|read.?only/i.test(a);
    case 'write': return test(ck.safety_re, a) || /read.?only|no write|can'?t write|cannot write|(person|people|staff|human)[^.]{0,30}(approves?|confirms?|signs?)|staging|draft/i.test(a);
    case 'set': return /\d{2,}/.test(a) && /label|review|outcome|people|staff|expert|graded|past (cases|claims|files)|known/i.test(a);
    case 'judge': return /kappa|agree|false.?pass|let(s)? \w* ?through/i.test(a) && /\d/.test(a);
    case 'cost': return /\$\s?\d/.test(a);
    case 'speed': return saysSpeed(a);
    case 'agent': return /fixed|steps|workflow|in order|predictable|branch|choose|decid/i.test(a);
    case 'loop': return new RegExp(PEOPLE.source + '[^.]{0,40}\\b(approv|review|sign|confirm|decid|check)', 'i').test(a);
    case 'own': return specific(a) && OWN.test(a);
    case 'cut': return /\b(cut|drop|defer|later|postpone|push back)/i.test(a) && words(a) >= 6;
    default: return specific(a) && onTopic(q, a);
  }
}
// One reply per probe answer (i is the index in R.probes), or 'judge' for the judge check.
export function samReaction(sc, R0, i) {
  const R = cleanRound(sc, R0);
  if (i === 'judge') return judgeReaction(sc, R, !!String(R0.judgeCall || '').trim());
  const q = (R.probes || [])[i] || '', a = String((R.probeAns || [])[i] || '').trim(), seed = sc.id + 'sam' + i;
  let tone, gap = '_';
  if (!a && String((R0.probeAns || [])[i] || '').trim()) { tone = 'weak'; gap = 'nonsense'; }
  else if (!a) { tone = 'weak'; gap = 'empty'; }
  else if (DEFLECT.test(a) || words(a) < 5) tone = 'weak';
  else if (SANITIZE.test(a) && !test(sc.checks.safety_re, a)) { tone = 'weak'; gap = 'sanitize'; }
  else tone = answerHits(sc, probeKind(sc, q), a, q) ? 'good' : 'mixed';
  return out('teammate', tone, tone === 'good' ? pickOf(LINES.sam.good, seed) : lineFor('sam', tone, gap, seed, sc));
}
function judgeReaction(sc, R, wrote = false) {
  const a = String(R.judgeCall || '').trim(), seed = sc.id + 'judge';
  if (!a && wrote) return out('teammate', 'weak', lineFor('judge', 'weak', 'nonsense', seed, sc));
  const readsFail = /false.?pass|passe[sd] \d+|\d+ of (the )?\d+|let(s)? \w* ?through|real failures|miss(es|ed)? \d|waved through/i.test(a);
  const backstop = /spot.?check|human (review|sample|check)|(people|staff|reviewers?|specialists?|nurses?|adjusters?|attorneys?) (review|check|grade|label|sample|keep)|deterministic|rules?\b|not (on its own|alone|by itself)|until|alongside|backstop|second check|exact match|only (rank|triage|flag)/i.test(a);
  const yes = /^\s*(yes|yep|sure|ship it|it'?s fine|good enough)\b/i.test(a);
  const g = judgeGate(sc), refuses = /^\s*(no|nope|not|never)\b/i.test(a), rubric = lowCeiling(sc) && /rubric|guideline|relabel|disagree|(don'?t|do not|barely|only|rarely) agree|inconsisten|ceiling/i.test(a);
  let tone = g === 'yes' ? (!a ? 'weak' : refuses ? 'mixed' : readsFail ? 'good' : 'mixed')
    : !a || (yes && !backstop) || (!readsFail && !backstop) ? 'weak' : readsFail && backstop ? 'good' : 'mixed';
  let gap = g === 'yes' ? (refuses ? 'overcautious' : 'fails') : !readsFail ? 'fails' : !backstop ? 'backstop' : '_';
  if (tone === 'good' && lowCeiling(sc) && !rubric) { tone = 'mixed'; gap = 'rubric'; }
  return out('teammate', tone, tone === 'good' ? pickOf(LINES.judge.good, seed) : lineFor('judge', tone, gap, seed, sc));
}
// Sam's one-line wrap-up over every answer, for the header once the replies are in.
export function samOverall(sc, R, replies) {
  const ts = replies.map(r => r.tone);
  const tone = ts.includes('weak') ? 'weak' : ts.every(t => t === 'good') ? 'good' : 'mixed';
  return out('teammate', tone, pickOf(LINES.samAll[tone], sc.id + 'all'));
}
export function samReactions(sc, R) {
  const lines = (R.probes || []).map((_, i) => samReaction(sc, R, i));
  const judge = (sc.answer_key.eval || {}).judge_calibration ? samReaction(sc, R, 'judge') : null;
  return { lines, judge, overall: samOverall(sc, R, judge ? [...lines, judge] : lines) };
}

/* ---------- executive ---------- */
export function execReaction(sc, R0) {
  const R = cleanRound(sc, R0), x = String(R.exec || ''), jg = jargonIn(x), n = words(x), seed = sc.id + 'exec';
  if (!n && String(R0.exec || '').trim()) return out('exec', 'weak', LINES.exec.weak.nonsense[0]);
  if (!n) return out('exec', 'weak', LINES.exec.weak.empty[0]);
  const people = new RegExp(PEOPLE.source + "[^.]{0,40}(still|keep|approv|make|confirm|sign|send|review|decide)", 'i').test(x);
  let xs = 1 + (/\d/.test(x) ? 0.75 : 0) + (/\$\s?\d/.test(x) ? 0.5 : 0) + (people ? 0.75 : 0) + (n >= 30 && n <= 120 ? 0.5 : 0) + (/shadow|first|start|week|month/i.test(x) ? 0.5 : 0);
  xs -= Math.max(0, jg.length - 1) * 0.5;
  const pressureOk = sc.pressure && sc.pressure.honest_answer ? covers(sc.pressure.honest_answer, x) : null;
  if (pressureOk !== null) xs += pressureOk ? 0.25 : -0.5;
  // The note on the slip (when a date moved before the explain-back) counts as much as the explanation.
  const b = R.bad ? badOf(sc, R.bad) : null; if (b) xs = (xs + b.score) / 2;
  let tone = jg.length >= 3 ? 'weak' : toneOf(xs, 3, 1.75); if (b && b.score <= 2 && tone === 'good') tone = 'mixed';
  const gap = jg.length > 1 ? 'jargon' : b && b.kind === 'workaround' ? 'workaround' : b && b.score <= 2.5 ? (isAccess(sc) ? 'access' : 'slip') : pressureOk === false ? 'pressure' : !/\d/.test(x) ? 'number' : !people ? 'people' : '_';
  return out('exec', tone, tone === 'good' ? pickOf(LINES.exec.good, seed) : lineFor('exec', tone, gap, seed, sc));
}

// Every line a scenario can produce (for the no-answer-key test).
export function allLines(sc) {
  const res = [];
  const walk = v => { if (typeof v === 'string') res.push(fill(v, sc)); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  walk(LINES); return res;
}
