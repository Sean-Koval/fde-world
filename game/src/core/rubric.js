// The grading rubric: what a 4, 3, 2 and 1 look like on each dimension, in plain words about FDE work, plus anchors
// for one scenario taken from data it already has (the answer key's strong samples as a 4, the middling samples as
// about 3, the weak samples as about 1.5). The Claude grader scores against these (scoring.js judgePrompt). Anchors
// are private: the grader is told never to quote them back to the player. Pure logic, no DOM.

export const RUBRIC = {
  discovery: {
    4: 'Found the critical facts and the hidden risk by asking the people who hold them, one sharp question at a time; no solution pitched before the problem was clear.',
    3: 'Found most critical facts, but missed one risk or one person, or spent several questions on broad or side topics.',
    2: 'Found a few facts; missed the main risk or never asked the person who knows it; broad, leading or pitching questions.',
    1: 'Pitched a solution or asked only generic questions; learned almost nothing specific.',
  },
  problem: {
    4: 'Names the real problem behind the ask with a baseline and target metric from what was heard, two guardrails, how the metric could be gamed, and the belief behind the ask.',
    3: 'The real problem and a sensible outcome metric, but the baseline or target is missing, the guardrails are thin, or the belief behind the ask goes unnamed.',
    2: 'Restates the ask or the solution; the metric counts activity (emails sent, automation rate) rather than the outcome the customer needs.',
    1: 'No problem statement, or technology as the problem; no metric.',
  },
  plan: {
    4: 'Parts that match this customer\'s real work, put Now, Blocked or Later around the constraints heard; a first slice small enough to ship with numeric exit criteria; after the curveball, a re-plan that keeps to the new constraint and notices what it ripples into.',
    3: 'Sensible parts and a first slice, but the exit criteria are vague, a key part is missing, or the re-plan misses a ripple.',
    2: 'Generic project phases (requirements, build, roll out), or a first slice that still does what the curveball ruled out.',
    1: 'Build everything and launch to everyone.',
  },
  design: {
    4: 'The simplest shape that works; tools with the least access, where text from customers or documents never chooses an action; people keep the decisions the rules give them; names how it breaks and one tradeoff; cost worked from the price sheet; changed for the second requirement and the news.',
    3: 'A sound shape and safe tools, but one must-have is missing, the cost is loose, or the new requirement is only partly handled.',
    2: 'An agent with broad tools, or a write path the facts rule out with a weak control; "sanitize" or "tell the model to ignore it" as the only injection defense; the new requirement ignored.',
    1: 'The model makes decisions or moves money that the rules give to people, with no control.',
  },
  evals: {
    4: 'A labeled set of this customer\'s own cases with a size; hard cases and attacks as their own slices; any LLM judge checked against people with its false-pass rate read, not just agreement; noise handled with intervals or repeat runs; a numeric ship bar; checks after launch; the right call on the judge card.',
    3: 'A labeled set, a ship bar and a judge check, but slices, noise or after-launch checks are missing.',
    2: 'Leans on agreement alone, or "validate against history" with no size and no bar.',
    1: 'No eval plan, or an LLM judge nobody checked against people.',
  },
  exec: {
    4: 'Answers the executive\'s own question first, in plain words, with a number they care about, what their people still do, and when it starts; honest about what the first slice will not do.',
    3: 'Answers the question but misses the number or what people still do, or slips in a jargon word.',
    2: 'Talks about the system instead of their question; jargon.',
    1: 'A pitch full of jargon that never answers what they asked.',
  },
};

const MAX = 520; // characters per anchor: the prompt stays small on every scenario
const cut = (s, n = MAX) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };
const join = (...xs) => xs.filter(x => x && String(x).trim()).join(' | ');
const planText = (pl, n) => join((pl.parts || []).slice(0, n).filter(x => x).join('; '), pl.slice && 'First slice: ' + pl.slice, pl.exit && 'Exit: ' + pl.exit);
const designOf = d => join(d.shape, d.flow, d.tools && 'Tools: ' + d.tools, d.safety && 'Safety: ' + d.safety, d.cost && 'Cost and speed: ' + d.cost);

// Per dimension, a list of {level, text}. Discovery has none: it is scored from the facts found.
export function anchors(sc) {
  const S = sc.samples || {}, ak = sc.answer_key || {}, ev = ak.eval || {}, ps = S.problem_strong || {}, pw = S.problem_weak || {};
  const cb = sc.curveball || {}, wr = (cb.weak_recoveries || [])[0], pl = S.plan || {};
  const ds = S.design_strong || {}, dpre = S.design_strong_pre_c2, dw = S.design_weak || {};
  const jc = ev.judge_calibration || {};
  const out = {
    problem: [
      { level: 4, text: cut(join(ps.problem, ps.metric && 'Metric: ' + ps.metric, ps.base && 'from ' + ps.base, ps.target && 'to ' + ps.target, ps.g1 && 'Guardrails: ' + ps.g1, ps.g2, ps.assume)) },
      { level: 3, text: cut(join(ps.problem, ps.metric && 'Metric: ' + ps.metric)) + ' (no baseline, target or guardrails)' },
      { level: 1.5, text: cut(join(pw.problem, pw.metric && 'Metric: ' + pw.metric), 300) },
    ],
    plan: [
      { level: 4, text: cut(planText(pl, 5) + (cb.good_recovery ? ' | After the curveball: ' + cb.good_recovery : ''), 700) },
      { level: 3, text: cut(join((pl.parts || []).slice(0, 3).join('; '), pl.slice && 'First slice: ' + String(pl.slice).split(/\s*After the (new constraint|curveball)/i)[0]), 360) + ' (exit criteria without numbers; no re-plan for the curveball)' },
      { level: 1.5, text: cut(wr ? 'After the curveball: ' + wr.plan : 'Build the full solution; launch to everyone; exit when it works', 300) },
    ],
    design: [
      { level: 4, text: cut(designOf(ds), 700) },
      { level: 3, text: dpre ? cut(designOf(dpre), 420) + ' (before the second requirement: not changed for it)' : cut(join(ds.shape, ds.flow, ds.tools && 'Tools: ' + ds.tools), 420) + ' (no safety controls named, no cost)' },
      { level: 1.5, text: cut(designOf(dw), 300) },
    ],
    evals: [
      { level: 4, text: cut(join(ds.evals, ev.judge_verdict && 'Judge call: ' + ev.judge_verdict), 700) },
      { level: 2, text: cut(`${ev.eval_set || '300 past cases'}. An LLM judge grades the outputs; it agreed with reviewers ${Math.round(100 * (jc.judge_human_agreement || 0.9))}% of the time. Ship at 90% accuracy. Judge call: yes, agreement is high enough to gate.`, 360) },
      { level: 1, text: 'We will validate against historical decisions and monitor accuracy after launch.' },
    ],
    exec: [
      { level: 4, text: cut(S.exec || ak.executive_explanation, 600) },
      { level: 1.5, text: 'We deploy an agentic LLM pipeline with RAG and evals over your API endpoints to automate everything.' },
    ],
  };
  return out;
}
// Every anchor and descriptor as one string, for checking that nothing shown to the player quotes them.
export const anchorText = sc => Object.values(anchors(sc)).flat().map(a => a.text).join(' \n');
