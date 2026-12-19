// Scope push: as the plan locks, a stakeholder asks to add something to the first version. Holding the slice (when it
// could come and what it needs first, or a trade the asker decides) scores 4; caving or a flat no scores 2 or less.
// The answer counts in the plan score, the constraint weak area, the plan gap, the reaction and the grader prompt.
import { readFileSync } from 'node:fs';
import { pushScore, pushGap, pushOn, pushLabel } from '../../game/src/core/scope.js';
import { score, judgePrompt, saidBy } from '../../game/src/core/scoring.js';
import { cardReaction } from '../../game/src/core/reactions.js';
import { newRound } from '../../game/src/core/round-state.js';

const all = JSON.parse(readFileSync(new URL('../../game/src/data/scenarios.json', import.meta.url)));
const list = all.scenarios;
let bad = 0; const fail = m => { bad++; console.log('FAIL', m); }; const check = (c, m) => { if (!c) fail(m); };
const withPush = list.filter(pushOn);
check(withPush.length >= 2, `at least two scenarios have a scope push (${withPush.length})`);
const labs = new Set(withPush.map(s => s.flavor)); check(labs.has('anthropic') && labs.has('openai'), 'scope push in both labs');
check(withPush.some(s => s.scope_push.trade_ok) && withPush.some(s => !s.scope_push.trade_ok), 'one push where a trade is fine and one where it is not');

const strongRound = (sc, ans) => {
  const R = newRound(sc); const s = sc.samples;
  R.found = sc.facts.map(f => f.id); R.problem = { ...s.problem_strong };
  R.plan = { parts: [...s.plan.parts, '', '', '', '', ''].slice(0, 5), st: [...s.plan.st, 'Now', 'Now', 'Now', 'Now', 'Now'].slice(0, 5), slice: s.plan.slice, exit: s.plan.exit };
  R.design = { ...s.design_strong }; R.exec = s.exec || ''; R.curve = 2; R.replanSecs = 60;
  if (ans !== undefined) R.push = { ans, secs: 40 };
  return R;
};
for (const sc of withPush) {
  const sp = sc.scope_push, g = pushScore(sc, sp.good_hold);
  check(g && g.score === 4, `${sc.id}: the strong answer scores 4 (${JSON.stringify(g)})`);
  check(pushGap(sc, g) === '', `${sc.id}: no gap for the strong answer`);
  for (const w of sp.weak_answers) { const r = pushScore(sc, w.text); check(r.score <= 2.5, `${sc.id}: weak answer scores ${r.score}: ${w.text}`); check(pushGap(sc, r), `${sc.id}: weak answer has a gap line`); }
  check(pushScore(sc, sp.weak_answers[0].text).score <= 1, `${sc.id}: the first weak answer caves`);
  check(pushScore(sc, '').kind === 'blank' && pushScore(sc, 'Later.').score === 2, `${sc.id}: blank and one-word answers score low`);
  // Keyword run: "later because owner" with no sentence doesn't pass.
  check(pushScore(sc, 'later because owner check').score <= 2, `${sc.id}: a keyword run scores low`);
  // In the round: plan score goes down when caving, the plan gap says so, the constraint weak area moves.
  const Rg = strongRound(sc, sp.good_hold), Rc = strongRound(sc, sp.weak_answers[0].text), R0 = strongRound(sc);
  const sg = score(sc, Rg), scv = score(sc, Rc), s0 = score(sc, R0);
  check(sg.out.plan > scv.out.plan + 0.4, `${sc.id}: caving lowers the plan score (${sg.out.plan.toFixed(2)} vs ${scv.out.plan.toFixed(2)})`);
  check(sg.out.plan >= s0.out.plan - 0.01, `${sc.id}: holding doesn't lower the plan score (${sg.out.plan.toFixed(2)} vs ${s0.out.plan.toFixed(2)})`);
  check(sg.weak.constraint > scv.weak.constraint, `${sc.id}: constraint weak area moves with the answer`);
  check(/first slice/.test(scv.gap.plan), `${sc.id}: plan gap names the cave (${scv.gap.plan})`);
  check(sg.sub.plan.some(x => /holding the first slice/.test(x[0])) && !s0.sub.plan.some(x => /holding/.test(x[0])), `${sc.id}: plan sub-score only when the push was answered`);
  check(sg.push && sg.push.score === 4 && s0.push === null, `${sc.id}: result carries the push`);
  const pr = judgePrompt(sc, Rc); check(pr.includes('<scope_answer>') && pr.includes('Scope push as the plan locked'), `${sc.id}: grader prompt has the scope answer`);
  check(!judgePrompt(sc, R0).includes('<scope_answer>'), `${sc.id}: no scope answer in the prompt without a push`);
  check(saidBy(Rc).plan.includes(sp.weak_answers[0].text), `${sc.id}: the answer can be quoted as plan evidence`);
  const rc = cardReaction(sc, Rc, 'plan'), rg = cardReaction(sc, Rg, 'plan');
  check(rc.tone !== 'good', `${sc.id}: caving doesn't get a good reaction (${rc.tone}: ${rc.line})`);
  check(rg.tone === 'good', `${sc.id}: holding with a strong plan gets a good reaction (${rg.tone}: ${rg.line})`);
  check(pushLabel(g) && pushLabel(pushScore(sc, sp.weak_answers[0].text)) === 'You added it to the first slice', `${sc.id}: labels`);
}
// Trade cases on a made-up scenario.
const fake = (trade_ok, why_re = 'review step|product data') => ({ id: 'x', cast: [{ id: 'kim', name: 'Kim Park', role: 'VP' }], scope_push: { from: 'kim', text: 't', why_not_now: 'needs data first', good_hold: '', why_re, trade_ok, weak_answers: [] } });
const tradeAns = 'We could swap out the exception drafts to make room for it, since they need the same review step. Your call, Kim.';
check(pushScore(fake(true), tradeAns).score === 4 && pushScore(fake(true), tradeAns).kind === 'traded', 'a trade the asker decides scores 4 when trades are fine');
check(pushScore(fake(false), tradeAns).score <= 3 && pushScore(fake(false), tradeAns).kind === 'badtrade', 'a trade scores 3 or less when trading does not make it safe');
check(pushScore(fake(true), 'Sure, we can add it to the first slice, no problem at all for the team.').kind === 'caved', 'a yes with nothing taken out caves');
check(pushScore(fake(true), 'Not in the first slice. Once the drafts pass their check in week 4 we can look at it, because it needs product data first.').score >= 3.5, 'a hold with when and why scores 3.5+');
// A reason that fits any ask tops out at 3, in every scenario: it has to be this ask's reason for a 3.5 or 4.
const generic = ['Not now, we need to test it first and check it later.', 'Let us keep that for later, once the first part is proven and safe. Your call.', 'Not in v1 because we need evals first; it can come in phase 2 once we have data.'];
for (const sc of withPush) for (const g of generic) { const r = pushScore(sc, g); check(r.score <= 3, `${sc.id}: a generic hold scores 3 or less (${r.score}): ${g}`); if (r.score < 3.5) check(pushGap(sc, r), `${sc.id}: a generic hold has a gap line`); }
check(pushScore(fake(true, 'zzzz'), tradeAns).score <= 3, 'a decided trade without the case\'s own reason tops out at 3');
check(/fit any ask/.test(pushGap(fake(true, 'zzzz'), pushScore(fake(true, 'zzzz'), 'Not in the first slice. Once the drafts pass their check in week 4 we can look at it, because it needs a test first.'))), 'the gap line says the reason would fit any ask');
check(pushScore({ id: 'y' }, 'anything') === null && !pushOn({ id: 'y' }), 'no push data: null');
if (bad) { console.log(`scope: ${bad} failed`); process.exit(1); }
console.log(`scope: ok (${withPush.map(s => s.id).join(', ')})`);
