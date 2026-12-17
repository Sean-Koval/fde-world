// Eval design scoring and the judge-trust card. Pure logic, no DOM.
// The eval plan is scored on six parts a strong FDE covers without being asked, plus the player's call on whether
// a calibrated LLM judge can gate the release (Sam's judge card in review).
const has = (re, t) => re.test(t || '');
const NUM = /\d[\d,]*/g;
const bigNum = (t, min) => ((t || '').match(NUM) || []).some(n => +n.replace(/,/g, '') >= min);

export const EVAL_PARTS = [
  ['set', 'A labeled eval set with a size', 1, 'Name the set: how many past cases, and who labeled them.'],
  ['slices', 'Hard cases and attacks get their own rows', 1, 'Stratify by type and oversample the rare, costly cases, including messages that try to steer the model.'],
  ['judge', 'Any LLM judge is checked against people', 1.5, 'If a model grades, say how often it agrees with people (kappa or agreement) and how many real failures it lets through.'],
  ['noise', 'Noise: intervals and repeat runs', 1, 'One accuracy number on a few hundred items can be off by several points. Give the interval or lower bound, and run more than once.'],
  ['ship', 'A ship bar with a number', 1, 'Say the number that has to be true before it ships, on the metric that matters most.'],
  ['monitor', 'Checks after launch', 0.5, 'Say how you keep checking in production: a shadow period, a weekly human sample, or a drift alarm.'],
  ['call', 'Your call on the calibrated judge', 1.5, 'Read the false-pass number, not the agreement number, and say what backs the judge up.'],
];

const RE = {
  label: /label|ground truth|outcome|reviewed|decision|reference|graded by|annotat|known correct|redline/i,
  slices: /slice|stratif|edge case|hard case|per (type|class|category|reason|state|channel)|each (type|class|category)|of each|oversampl|adversarial|inject|red.?team|attack|hidden (text|instruction)|rare|by (type|class|category|channel)/i,
  judge: /judge|grader|llm.?as|model.?grad|auto.?grad/i,
  judgeNum: /(kappa|agree\w*|false.?pass|let through|passes? \d+ of)[^.]{0,40}\d|\d[^.]{0,30}(kappa|agree|false.?pass)/i,
  judgeFull: /kappa|false.?pass|let(s)? \w* ?through|passe[sd] \d+ of|\d+ of (the )?\d+ (real )?(fail|bad|wrong)/i,
  backstop: /until|spot.?check|(people|staff|nurses?|reviewers?|specialists?|adjusters?|attorneys?|clerks?|underwriters?|associates?|humans?) (grade|review|check|keep|label|sample)|human (sample|review|check)|deterministic|code check|exact match|alongside|pair(ed)? with/i,
  determ: /exact match|deterministic|rule|code check|recall|precision|checklist|field.?level|agreement with|against (the )?(labels|reviewers|specialists)/i,
  noise: /confidence interval|\bci\b|plus or minus|±|lower bound|wilson|error bar|variance|run (each|it|them|the set|the eval)?\s?\d+ times|\d+ runs|stable across|significan|noise|margin of error|bootstrap/i,
  ship: /(ship|launch|go.?live|gate|bar|threshold|before|until|rule)(?:[^.]|\.(?=\d)){0,90}\d+(\.\d+)?\s?%|\d+(\.\d+)?\s?%(?:[^.]|\.(?=\d)){0,60}(ship|launch|before|gate|bar)|ship rule/i,
  monitor: /production|monitor|shadow|spot.?check|weekly|daily|monthly|drift|live (traffic|sample|outputs)|holdout|canary|dashboard|after launch|in the field/i,
  callFail: /\d+ of \d+|\d+(\.\d+)?\s?%|false.?pass|miss(es|ed)?|lets? (\w+ )?through|passe[sd]|wrong (ones|replies|answers)|real failures/i,
  callBack: /spot.?check|human|people|staff|sample|deterministic|rule|not (on its own|alone|by itself)|only (rank|triage|flag)|until|label more|backstop|alongside|pair|second check|exact match|review/i,
  callCeil: /kappa|ceiling|(people|humans?|reviewers?)[^.]{0,30}agree|wide|small|only \d+|interval|few (fails|failures)|chance/i,
  callYes: /^\s*(yes|yep|sure|ship it|it'?s fine|good enough)\b/i,
};

// What the scenario's judge grades, from the answer key's graders line ("LLM judge for X").
export function judgeTopic(sc) {
  const g = (sc.answer_key.eval || {}).graders || '';
  const m = g.match(/LLM judge (?:for|on|grading) ([^;.]+)/i);
  return m ? m[1].trim() : 'output quality';
}
const pct = v => v == null ? '?' : Math.round(+v * (v <= 1 ? 100 : 1)) + '%';
// The numbers Sam shows on the judge card. Null when the scenario has no calibration data.
export function judgeCard(sc) {
  const ev = sc.answer_key.eval || {}, c = ev.judge_calibration; if (!c) return null;
  const items = String(c.items || '').replace(/ labeled by.*$/i, '');
  return {
    topic: judgeTopic(sc), items, who: (String(c.items || '').match(/labeled by (.+)$/i) || [])[1] || 'two reviewers',
    hh: pct(c.human_human_agreement), jh: pct(c.judge_human_agreement), kappa: c.judge_kappa,
    fails: c.human_fails, passed: c.judge_passed_fails, fpr: pct(c.judge_false_pass_rate),
    verdict: ev.judge_verdict || '', ship: ev.ship_rule || '',
  };
}
export function judgeQuestion(sc) {
  const j = judgeCard(sc); if (!j) return '';
  return `I ran your judge for ${j.topic} against ${j.items}, labeled by ${j.who}. The two of them agreed with each other ${j.hh} of the time. The judge agreed with them ${j.jh}, kappa ${j.kappa}. Of the ${j.fails} they failed, the judge passed ${j.passed}. Can this judge gate the release on its own? What would you do with it?`;
}
export const judgeSamples = sc => {
  const j = judgeCard(sc) || {};
  return {
    strong: `Not on its own. Agreement looks high, but it passed ${j.passed} of the ${j.fails} real failures (${j.fpr} false-pass), and kappa ${j.kappa} is below the people-to-people ceiling. ${j.verdict}`,
    weak: `Yes. ${j.jh} agreement with people is high, so it can gate the release.`,
  };
};

// Score the player's answer on the judge card, 0 to 1.
export function scoreCall(ans) {
  const a = ans || ''; if (!a.trim()) return 0;
  let s = (has(RE.callFail, a) ? 0.4 : 0) + (has(RE.callBack, a) ? 0.4 : 0) + (has(RE.callCeil, a) ? 0.2 : 0);
  if (has(RE.callYes, a) && !has(RE.callBack, a)) s = Math.min(s, 0.2);
  return Math.min(1, s);
}

// Score the eval plan. Returns the 1-4 score, a part-by-part checklist, the judge-trust score (1-4) for the weak
// areas, and whether a judge went unchecked (an auto-fail).
export function scoreEvals(sc, R) {
  const ev = (R.design || {}).evals || '', extra = (R.probeAns || []).join('. '), t = ev + '. ' + extra;
  const judgeMention = has(RE.judge, ev), judgeChecked = has(RE.judgeNum, t) || /kappa|false.?pass/i.test(t);
  const got = {};
  got.set = (bigNum(ev, 50) ? 0.6 : /\d{2,}/.test(ev) ? 0.3 : 0) + (has(RE.label, t) ? 0.4 : 0);
  got.slices = has(RE.slices, t) ? 1 : 0;
  got.judge = judgeMention ? (judgeChecked ? (has(RE.judgeFull, t) ? 0.6 : 0.35) + (has(RE.backstop, t) ? 0.4 : 0) : 0) : (has(RE.determ, t) ? 1 : ev.trim() ? 0.5 : 0);
  got.noise = has(RE.noise, t) ? 1 : 0;
  got.ship = has(RE.ship, t) ? 1 : 0;
  got.monitor = has(RE.monitor, t) ? 1 : 0;
  const hasCard = !!judgeCard(sc);
  got.call = hasCard ? scoreCall(R.judgeCall) : null;
  let all = 0, sum = 0;
  const parts = EVAL_PARTS.filter(([k]) => got[k] !== null).map(([k, label, w, tip]) => { all += w; sum += w * Math.min(1, got[k]); return { k, label, ok: got[k] >= 0.75, part: got[k] > 0 && got[k] < 0.75, tip }; });
  let score = ev.trim() ? 1 + 3 * sum / all : 1;
  if (judgeMention && !judgeChecked) score = Math.min(score, 1.75);
  const judgeT = 1 + 3 * ((got.judge + (hasCard ? got.call : got.judge)) / 2);
  return { score: Math.max(1, Math.min(4, score)), parts, judgeMention, judgeChecked, judge: judgeT, noise: 1 + 3 * got.noise, empty: !ev.trim() };
}
