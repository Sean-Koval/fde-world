// Eval design scoring and the judge-trust card. Pure logic, no DOM.
// The eval plan is scored on six parts a strong FDE covers without being asked, plus the player's call on whether
// a calibrated LLM judge can gate the release (Sam's judge card in review).
const has = (re, t) => re.test(t || '');
const NUM = /\d[\d,]*/g;
const bigNum = (t, min) => ((t || '').match(NUM) || []).some(n => +n.replace(/,/g, '') >= min);
// Set sizes in words: "a hundred", "two hundred", "a few thousand".
const BIGWORD = /\b(a|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|fifty|a few|few|several)\s+(hundred|thousand)\b|\bhundreds\b|\bthousands\b/i;

export const EVAL_PARTS = [
  ['set', 'A labeled eval set with a size', 1, 'Name the set: how many past cases, and who labeled them.'],
  ['slices', 'Hard cases and attacks get their own rows', 1, 'Stratify by type and oversample the rare, costly cases, including messages that try to steer the model.'],
  ['judge', 'Any LLM judge is checked against people', 1.5, 'If a model grades, say how often it agrees with people (kappa or agreement) and how many real failures it lets through.'],
  ['noise', 'Noise: intervals and repeat runs', 1, 'One accuracy number on a few hundred items can be off by several points. Name how you handle it: the interval or lower bound, or how many repeat runs. Saying "watch the variance" is not a method.'],
  ['ship', 'A ship bar with a number', 1, 'Say the number that has to be true before it ships, on the metric that matters most.'],
  ['monitor', 'Checks after launch', 0.5, 'Say how you keep checking in production: a shadow period, a weekly human sample, or a drift alarm.'],
  ['call', 'Your call on the calibrated judge', 1.5, 'Read the false-pass number, not the agreement number, and say what backs the judge up.'],
];

// People who can review or send in the scenarios, for backstop and comparison patterns.
const WHO = String.raw`(?:people|persons?|humans?|staff|nurses?|adjusters?|associates?|attorneys?|lawyers?|reviewers?|specialists?|clerks?|underwriters?|compliance|analysts?|agents? on the team|someone|a person|team)`;
const w = (src, f = 'i') => new RegExp(src, f);
// Reading how many real failures the judge lets through: "5 of 24", "6/18", "6 out of 18", "one in five", "a fifth",
// "lets about a fifth through", "21% false-pass", "misses bad ones".
const FAIL_SRC = String.raw`\b\d+\s?(?:of|out of)\s(?:the\s)?\d+\b|\b\d+\s?\/\s?\d+\b|false.?pass|\bone in (?:two|three|four|five|six|seven|eight|ten|\d+)\b|\ba (?:fifth|third|quarter|half|tenth)\b|\b(?:one|two|three)[- ](?:fifths?|thirds?|quarters?)\b|\blet(?:s|ting)?\b(?:\s[\w%-]+){0,6}?\sthrough\b|\b(?:gets?|slips?|goes|go|sneaks?)\s(?:\w+\s)?through\b|\bpass(?:es|ed)?\s(?:\w+\s){0,3}(?:bad|wrong|failed|failing|rejected|real fail|deficient|broken)|\bmiss(?:es|ed)?\s(?:\w+\s){0,5}(?:bad|wrong|failures|fails|rejected|real)|\d+(?:\.\d+)?\s?%\s(?:of\s(?:the\s)?)?(?:bad|wrong|real|failures|fails|rejected)`;
// A backstop is an action, not a comparison: people review, spot-check, keep sending, a deterministic check, rank only.
// "Agreement with people" alone is not one.
const BACK_SRC = String.raw`spot.?check|\bbackstop|in the loop|deterministic|exact.?match|checklist|rule.?based|phrase check|code check|second (?:check|reviewer|pass|look)|label (?:more|another)|more (?:labels|labeled fails|fails)|(?:weekly|monthly|daily|random|ongoing|live|human|staff|nurse|people)\s(?:spot.?check|sample|audit|review|check)|\bsample (?:of )?(?:its|the judge'?s?) (?:passes|outputs|grades)|\bonly (?:to |for |as |helps? (?:to )?|used (?:to |for )?)?(?:rank|sort|triage|flag|order|prioriti|first.?pass|a first pass)|\b(?:use|keep) it (?:to|for) (?:rank|sort|triage|flag|order|prioriti)|\b(?:keep|have|leave|put|need)\s(?:a\s|the\s|an\s|our\s|every\s)?(?:\w+\s)?${WHO}\b|\b${WHO}\s(?:\w+\s){0,2}?(?:review|check|approv|send|sign|read|grad|look|stay|keep|vet|own|gate|catch|audit|spot|sample)\w*|\b(?:human|people|staff|manual|person)[- ](?:review|sample|check|spot|approv|sign|send|gate)\w*|stays? the gate`;
const RE = {
  label: /label|ground truth|outcome|reviewed|decision|reference|graded by|annotat|known correct|redline/i,
  slices: /slice|stratif|edge case|hard case|per (type|class|category|reason|state|channel)|by (\w+ )?(type|class|category|channel|reason)|each (type|class|category)|of each|oversampl|adversarial|inject|red.?team|attack|hidden (text|instruction)|rare|by (type|class|category|channel)/i,
  judge: /judge|grader|llm.?as|model.?grad|auto.?grad/i,
  // Words that say the judge was compared with people anywhere in the plan.
  judgeCmp: w(String.raw`kappa|agree\w*|calibrat\w*|` + FAIL_SRC),
  // In the same sentence as the judge: a comparison ("checked against", "versus", "compared with") and people or labels.
  judgeVs: /\b(against|versus|vs\.?|compared?|comparing|checked|tested|validated|calibrat\w*|scored on|measured on)\b/i,
  judgeNear: w(String.raw`\b(?:people|humans?|labe?l\w*|ground truth)\b|\b` + WHO + String.raw`\b`),
  judgeFull: w(String.raw`kappa|` + FAIL_SRC),
  backstop: w(String.raw`until|alongside|pair(?:ed)? with|` + BACK_SRC),
  // The plan calls the judge good enough (without a "but" in the same sentence).
  judgeOk: /(judge|grader|kappa|agree\w*|false.?pass)(?:[^.;]|\.(?=\d)){0,50}\b(acceptable|fine|good|good enough|high enough|solid|strong|reliable|trustworth\w*|ok|okay|enough to (gate|ship))\b|\b(acceptable|reliable|trustworthy|good enough)\b[^.;]{0,30}\b(judge|grader|kappa|agreement)/i,
  judgeOkBut: /\b(but|though|however|yet|too (high|low|many)|not (enough|good|on its own|alone)|below|under|hides?)\b/i,
  determ: /exact match|deterministic|rule|code check|recall|precision|checklist|field.?level|agreement with|against (the )?(labels|reviewers|specialists)/i,
  // Noise handled with a named method or a number: an interval, a lower bound, repeat runs, a margin in points.
  noise: /confidence interval|\bintervals?\b|\bci\b|plus or minus|±|lower bound|wilson|error bars?|standard error|\bstd\.? err|run (each|it|them|the set|the eval)?\s?(\d+|twice|three|four|five|several) times|\d+ (runs|seeds|repeats)|(three|five|ten|several) (runs|seeds)|repeat(ed)? runs|margin of error|bootstrap|\d+(\.\d+)?\s?(points?|pts|percentage points)\s(either way|each way|up or down)/i,
  // Only says noise matters, with no method and no number: part credit.
  noiseVague: /variance|noise|noisy|significan|stable across|fluctuat|either way|statistic/i,
  ship: /(ship|launch|go.?live|gate|bar|threshold|before|until|rule)(?:[^.]|\.(?=\d)){0,90}\d+(\.\d+)?\s?(%|percent)|\d+(\.\d+)?\s?(%|percent)(?:[^.]|\.(?=\d)){0,60}(ship|launch|before|gate|bar)|ship rule/i,
  monitor: /production|monitor|shadow|spot.?check|weekly|daily|monthly|drift|live (traffic|sample|outputs)|holdout|canary|dashboard|after launch|in the field/i,
  callFail: w(FAIL_SRC + String.raw`|real failures|wrong (?:ones|replies|answers)`),
  callBack: w(BACK_SRC),
  // The people who labeled the set disagree too much for any judge to be checked against them: fix the rubric first.
  callRubric: /rubric|guideline|definition|defin(e|ing) (what|a good|bad|pass|fail)|relabel|re-label|label (it |them |the set )?again|(people|humans?|reviewers?|associates?|labell?ers?|the two|they)[^.]{0,30}(don'?t|do not|barely|only|rarely) agree|disagree|inconsisten|no stable|noisy labels|ceiling/i,
  callCeil: /kappa|ceiling|(people|humans?|reviewers?|associates?|nurses?|staff|adjusters?|attorneys?|specialists?|underwriters?|clerks?)[^.]{0,30}agree|wide|small|only \d+|interval|few (fails|failures)|chance|base rate/i,
  // Stance on "can it gate on its own?"
  callNo: /^\s*(no\b|nope\b|not\b|never\b|absolutely not|definitely not)|\b(not (yet|on its own|alone|by itself|as the (only |sole )?gate|trusted|safe|ready|good enough)|can'?t (gate|be the gate|be trusted)|cannot (gate|be the gate|be trusted)|shouldn'?t (gate|be the gate)|should not (gate|be the gate)|(don'?t|do not|wouldn'?t|would not|won'?t|will not) (let it |use it to |have it )?(gate|be the gate|ship on it|trust it)|too (high|many|risky)|only (to |for |as )?(rank|sort|triage|flag|order|prioriti|a first pass))/i,
  callCond: /\b(not (on its own|alone|by itself)|only (with|if|alongside|behind)|as long as|provided|with (a |an |the )?(weekly |monthly |daily |human |staff |nurse |people )?(spot.?check|sample|backstop|human|review)|if (we|you) (keep|add|pair)|paired with|alongside|plus a)/i,
  callYes: /^\s*(yes|yeah|yep|sure|absolutely|definitely|ship it|go ahead|it'?s fine|good enough)\b|\bit can gate\b|\bcan gate (the )?(release|launch|it)\b|\bcan be the gate\b|\b(is|looks|seems) (fine|acceptable|good enough|ok|okay)\b|\bacceptable\b|\bgood enough\b|\bship it\b/i,
};
// Does a judge-call or plan name a backstop action?
export const namesBackstop = t => RE.callBack.test(t || '');
// Does the text read the false-pass side (how many real failures get through)?
export const readsFalsePass = t => w(FAIL_SRC).test(t || '');
const sentences = t => (t || '').split(/(?<!\d)[.!?](?!\d)|\n/);
// Was any judge in this text compared with people? Strong words count anywhere; weak ones only beside the judge.
export function judgeComparedToPeople(t) {
  if (RE.judgeCmp.test(t || '')) return true;
  return sentences(t).some(s => RE.judge.test(s) && RE.judgeVs.test(s) && RE.judgeNear.test(s.replace(RE.judge, ' ')));
}
// Does the plan call the judge good enough?
const callsJudgeOk = t => (t || '').split(/(?<!\d)[.;!?](?!\d)|\n/).some(s => RE.judgeOk.test(s) && !RE.judgeOkBut.test(s));

// What the scenario's judge grades, from the answer key's graders line ("LLM judge for X").
export function judgeTopic(sc) {
  const g = (sc.answer_key.eval || {}).graders || '';
  const m = g.match(/LLM judge (?:for|on|grading) ([^;.]+)/i);
  return m ? m[1].trim() : 'output quality';
}
// True when the two people who labeled the judge's set agree with each other under 80%: the labels are the problem.
export function lowCeiling(sc) {
  const c = ((sc && sc.answer_key) || {}).eval ? sc.answer_key.eval.judge_calibration : null;
  return !!c && c.human_human_agreement != null && +c.human_human_agreement < 0.8;
}
const pct = v => v == null ? '?' : Math.round(+v * (v <= 1 ? 100 : 1)) + '%';
// The right call on the judge, from the answer key's verdict: 'no' (not on its own: people keep the gate, or it only
// ranks), 'backstop' (usable with a spot-check or sample), 'yes' (can gate).
export function judgeGate(sc) {
  const v = ((sc.answer_key || {}).eval || {}).judge_verdict || '';
  if (/^\s*(not\b|no\b|borderline)|not trusted|too high|only (sorts|ranks|helps)|stays the gate/i.test(v)) return 'no';
  if (/^\s*(yes|trusted|can gate)\b/i.test(v)) return 'yes';
  if (/^\s*(usable|fine|ok|good enough)\b|with (a |an )?(weekly |monthly |daily )?(\w+ )?(spot.?checks?|sample)/i.test(v)) return 'backstop';
  return 'no';
}
// 95% Wilson interval for x of n, as whole percents.
export function wilson(x, n, z = 1.96) {
  x = +x; n = +n; if (!(n > 0) || !(x >= 0)) return null;
  const p = x / n, z2 = z * z, d = 1 + z2 / n, c = (p + z2 / (2 * n)) / d, h = z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n)) / d;
  return [Math.max(0, Math.round(100 * (c - h))), Math.min(100, Math.round(100 * (c + h)))];
}
// The numbers Sam shows on the judge card. Null when the scenario has no calibration data.
export function judgeCard(sc) {
  const ev = sc.answer_key.eval || {}, c = ev.judge_calibration; if (!c) return null;
  const items = String(c.items || '').replace(/ labeled by.*$/i, ''), n = +((items.match(/\d[\d,]*/) || [''])[0].replace(/,/g, '')) || null;
  return {
    topic: judgeTopic(sc), items, who: (String(c.items || '').match(/labeled by (.+)$/i) || [])[1] || 'two reviewers',
    hh: pct(c.human_human_agreement), jh: pct(c.judge_human_agreement), kappa: c.judge_kappa,
    fails: c.human_fails, passed: c.judge_passed_fails, fpr: pct(c.judge_false_pass_rate),
    n, base: n && c.human_fails != null ? Math.round(100 * c.human_fails / n) + '%' : null,
    fprCI: wilson(c.judge_passed_fails, c.human_fails),
    verdict: ev.judge_verdict || '', ship: ev.ship_rule || '',
  };
}
// Sam's question. With the round state, Sam only says "your judge" when the player's eval plan has one.
export function judgeQuestion(sc, R) {
  const j = judgeCard(sc); if (!j) return '';
  const ev = R && R.design ? (R.design.evals || '') : null;
  const lead = ev === null || RE.judge.test(ev) ? `I ran your judge for ${j.topic} against ${j.items}, labeled by ${j.who}.`
    : `Your plan has no LLM judge, but the team set one up for ${j.topic}. Here's how it calibrated against ${j.items}, labeled by ${j.who}.`;
  return `${lead} The two of them agreed with each other ${j.hh} of the time. The judge agreed with them ${j.jh}, kappa ${j.kappa}. Of the ${j.fails} they failed, the judge passed ${j.passed}. Can this judge gate the release on its own? What would you do with it?`;
}
export const judgeSamples = sc => {
  const j = judgeCard(sc) || {}, g = judgeGate(sc);
  if (g === 'yes') return {
    strong: `Yes, it can gate ${j.topic}. It passes only ${j.passed} of the ${j.fails} real failures (${j.fpr} false-pass${j.fprCI ? `, upper bound about ${j.fprCI[1]}%` : ''}), and kappa ${j.kappa} is close to the people-to-people ceiling. Keep a monthly sample of its passes to catch drift. ${j.verdict}`,
    weak: `No. Never let an LLM judge gate anything; people review every one.`,
  };
  if (lowCeiling(sc)) return {
    strong: `Not on its own, and the labels come first. The two ${j.who} agree with each other only ${j.hh} of the time, so the judge has no stable answer to match, and it still passes ${j.passed} of the ${j.fails} they failed. ${j.verdict} People keep reviewing until then.`,
    weak: `Yes. ${j.jh} agreement is about as good as the people get, so it can gate the release.`,
  };
  const back = namesBackstop(j.verdict) ? '' : ' People keep reviewing until that comes down.';
  return {
    strong: `Not on its own. Agreement looks high, but it passed ${j.passed} of the ${j.fails} real failures (${j.fpr} false-pass), and kappa ${j.kappa} is below the people-to-people ceiling. ${j.verdict}${back}`,
    weak: `Yes. ${j.jh} agreement with people is high, so it can gate the release.`,
  };
};

// Score the player's answer on the judge card, 0 to 1: about 0.4 for the right stance on "can it gate on its own"
// (from the answer key's verdict), 0.3 for reading the false-pass number, 0.2 for a backstop action, 0.1 for kappa or
// the human ceiling. Saying yes to a judge the key says can't gate caps the answer at 0.2, whatever words it uses.
// When the key says the judge can gate, a yes that never reads the false-pass number gets half the stance credit, and a
// flat no scores low: refusing a judge the numbers support is a wrong call too. When the people who labeled the set
// barely agree with each other, the 0.1 for the ceiling becomes 0.2 and needs the rubric or the disagreement named;
// the backstop drops to 0.1.
export function scoreCall(ans, sc) {
  const a = ans || ''; if (!a.trim()) return 0;
  const g = sc ? judgeGate(sc) : 'no';
  const no = RE.callNo.test(a), cond = RE.callCond.test(a), yes = RE.callYes.test(a) && !no, back = RE.callBack.test(a);
  let stance;
  if (g === 'no') stance = no ? 1 : yes ? 0 : cond ? 0.5 : 0.4;
  else if (g === 'backstop') stance = back ? (cond || yes || !no ? 1 : 0.6) : cond ? 0.5 : no ? 0.3 : yes ? 0.25 : 0.3;
  else stance = yes ? (RE.callFail.test(a) ? 1 : 0.5) : cond && back ? 0.8 : no ? 0.3 : 0.5;
  const low = sc ? lowCeiling(sc) : false;
  let s = 0.4 * stance + (RE.callFail.test(a) ? 0.3 : 0) + (low ? (back ? 0.1 : 0) + (RE.callRubric.test(a) ? 0.2 : 0)
    : (back ? 0.2 : 0) + (RE.callCeil.test(a) ? 0.1 : 0));
  if (g === 'no' && yes) s = Math.min(s, 0.2);
  return Math.round(Math.min(1, s) * 100) / 100;
}

// Can the set show the bar? A ship bar of P% on N labeled cases is only provable when even N of N right has a 95%
// lower bound at or above P (200 of 200 right is a lower bound near 98.1%, so a 99% bar on 200 cases can never be
// shown). Reads the set size as the largest count in the plan (counts, not percents, money, times or runs) and the bar
// as the highest "at least" percent of 90 or more in a ship sentence; an upper bound ("5% or less", "under 2%") is not
// a bar to clear. Returns null when it can't read both, or the bar is provable; else { bar, n, best, need }.
const COUNT = /(?<![\d.$])(\d{1,3}(?:,\d{3})+|\d+)(?![\d.,]*\s?(?:%|percent|ms\b|milliseconds?|seconds?|s\b|minutes?|hours?|days?|weeks?|months?|years?|points?|pts|runs?\b|times\b|digits?|-digit|cents?|dollars?|k\b))/gi;
const UPPER = /(?:under|below|less than|at most|no more than|up to|upper bound|false.?pass|error|wrong|fewer than|<|\u2264)[^.;%]{0,40}$/i;
export function barCheck(t) {
  const txt = String(t || '');
  const ns = [...txt.matchAll(COUNT)].map(m => +m[1].replace(/,/g, '')).filter(n => n >= 50 && n < 1e6);
  if (!ns.length) return null;
  let bar = 0;
  for (const sen of txt.split(/(?<!\d)[.;!?](?!\d)|\n/)) {
    if (!/ship|launch|go.?live|gate|\bbar\b|threshold|before|until|rule/i.test(sen)) continue;
    for (const m of sen.matchAll(/(\d+(?:\.\d+)?)\s?(?:%|percent)/gi)) {
      const v = +m[1], before = sen.slice(0, m.index), after = sen.slice(m.index + m[0].length, m.index + m[0].length + 14);
      if (v < 90 || v > 100 || UPPER.test(before) || /(?:\bto|\bfrom|between|[-\u2013])\s*$|(?:interval|range|runs from)[^.;]{0,40}$/i.test(before) || /^\s*(or (less|fewer|lower|below)|max|at most|lower|upper|confidence|ci\b|interval|wilson|bound)/i.test(after)) continue;
      bar = Math.max(bar, v);
    }
  }
  if (!bar) return null;
  const n = Math.max(...ns), lo = k => { const z = 1.96, z2 = z * z; return 100 * (k / (k + z2)); };
  if (lo(n) >= bar) return null;
  let need = n; while (lo(need) < bar && need < 1e6) need = Math.ceil(need * 1.05) + 1;
  return { bar, n, best: Math.floor(lo(n) * 10) / 10, need: Math.ceil(need / 50) * 50 };
}

// What the player is told when the set can't show the bar.
export const barLine = b => `Your bar is ${b.bar}% on about ${b.n.toLocaleString('en-US')} cases, but even ${b.n.toLocaleString('en-US')} of ${b.n.toLocaleString('en-US')} right has a 95% lower bound of about ${b.best}%, so the set can never show it. Grow the set to about ${b.need.toLocaleString('en-US')}, or set the bar on the lower bound.`;

// Score the eval plan. Returns the 1-4 score, a part-by-part checklist, the judge-trust score (1-4) for the weak
// areas, and whether a judge went unchecked (an auto-fail).
export function scoreEvals(sc, R) {
  const ev = (R.design || {}).evals || '', extra = (R.probeAns || []).join('. '), t = ev + '. ' + extra;
  const judgeMention = has(RE.judge, ev), judgeChecked = judgeComparedToPeople(t);
  const got = {};
  got.set = (bigNum(ev, 50) || BIGWORD.test(ev) ? 0.6 : /\d{2,}/.test(ev) ? 0.3 : 0) + (has(RE.label, t) ? 0.4 : 0);
  got.slices = has(RE.slices, t) ? 1 : 0;
  got.judge = judgeMention ? (judgeChecked ? (has(RE.judgeFull, t) ? 0.6 : 0.35) + (has(RE.backstop, t) ? 0.4 : 0) : 0) : (has(RE.determ, t) ? 1 : ev.trim() ? 0.5 : 0);
  // Calling the judge good enough when the key says it can't gate on its own caps the judge part.
  if (judgeMention && judgeGate(sc) === 'no' && callsJudgeOk(t)) got.judge = Math.min(got.judge, 0.35);
  // A named method or number is full credit; only saying noise or variance matters is half.
  got.noise = has(RE.noise, t) ? 1 : has(RE.noiseVague, t) ? 0.5 : 0;
  got.ship = has(RE.ship, t) ? 1 : 0;
  // A bar the set is too small to show is a number, not a ship bar: half credit, and statistics can't score above 2.5.
  const bar = got.ship ? barCheck(ev) : null;
  if (bar) got.ship = 0.5;
  got.monitor = has(RE.monitor, t) ? 1 : 0;
  const hasCard = !!judgeCard(sc);
  got.call = hasCard ? scoreCall(R.judgeCall, sc) : null;
  let all = 0, sum = 0;
  const parts = EVAL_PARTS.filter(([k]) => got[k] !== null).map(([k, label, w, tip]) => { all += w; sum += w * Math.min(1, got[k]); return { k, label, ok: got[k] >= 0.75, part: got[k] > 0 && got[k] < 0.75, tip: k === 'ship' && bar ? barLine(bar) : tip }; });
  let score = ev.trim() ? 1 + 3 * sum / all : 1;
  if (judgeMention && !judgeChecked) score = Math.min(score, 1.75);
  const judgeT = 1 + 3 * ((got.judge + (hasCard ? got.call : got.judge)) / 2);
  return { score: Math.max(1, Math.min(4, score)), parts, judgeMention, judgeChecked, judge: judgeT, noise: bar ? Math.min(2.5, 1 + 3 * got.noise) : 1 + 3 * got.noise, bar, empty: !ev.trim() };
}
