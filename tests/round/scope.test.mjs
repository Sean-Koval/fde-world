// Scope push: as the plan locks, a stakeholder asks to add something to the first version. Holding the slice (when it
// could come and what it needs first, or a trade the asker decides) scores 4; caving or a flat no scores 2 or less.
// The answer counts in the plan score, the constraint weak area, the plan gap, the reaction and the grader prompt.
import { readFileSync } from 'node:fs';
import { pushScore, pushGap, pushOn, pushLabel } from '../../game/src/core/scope.js';
import { cleanRound } from '../../game/src/core/sense.js';
import { score, judgePrompt, saidBy } from '../../game/src/core/scoring.js';
import { cardReaction } from '../../game/src/core/reactions.js';
import { newRound } from '../../game/src/core/round-state.js';

const all = JSON.parse(readFileSync(new URL('../../game/src/data/scenarios.json', import.meta.url)));
const list = all.scenarios;
let bad = 0; const fail = m => { bad++; console.log('FAIL', m); }; const check = (c, m) => { if (!c) fail(m); };
const everyPush = list.filter(pushOn);
// Most asks have to wait. A few (scope_push.take_it) are cheap and safe, and the right answer is yes: checked at the end.
const withPush = everyPush.filter(s => !s.scope_push.take_it), taking = everyPush.filter(s => s.scope_push.take_it);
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
// Answers in words the scoring doesn't list: a real hold stays strong, and a yes stays a yes however it's put, with a
// "later" that only defers the checking ("add it and test it after launch") or no "add" at all ("that works for me").
const OTHER_WORDS = [
  ["ed-advising-01","I'd rather stick with the three programs for launch, Dr. Whitfield. Those are the only ones where advisors have labeled plans, so they're the only place we can show the error rate is under control. Each new program joins as soon as its plans are labeled."],
  ["fs-onboard-01","I'd leave the emails out of the pilot, Renee. They'd be written from flags we haven't checked, and your staff would be reading drafts when we need them reviewing flags. When the shadow run shows the flags are right, emails are the next thing we add."],
  ["hc-priorauth-01","I don't want to send a likely decision, Nina, since that's a nurse's or doctor's judgment. A plain 'we received it and nothing is missing' message is something we can add in the next release when the missing document check is accurate."],
  ["rt-catalog-01","The titles aren't where the sales are leaking, Celeste. Shoppers can't find items because the filters are blank, and the nightly feed would wipe out any rewrite. Let's fill the filters now and take up titles in the spring when our edits survive the feed."],
  ["tc-netops-01","I'd keep a person pressing the button, Renata. A restart is a change that needs approval, and the inventory is wrong for almost a quarter of the sites. The tool can line up the runbook for the engineer, and we can discuss automatic restarts when the site data is cleaned up."],
  ["en-outage-01","Phones are a step too far for this storm season, Marisol. A member with a medical need or a wire on the ground must reach someone on your team, every time. We've labeled texts only, so let's prove those and then record some calls to label."],
  ["ins-service-01","Rachel, I'd be careful there. An address change is how the account takeovers begin, and most of those attempts come in by email. Status questions are over half the mail, so we begin with those, and address changes stay with a person until we have identity checks."],
  ["rt-returns-01","Jess, nobody's looked at the catalog or size data, and suggesting the wrong harness could hurt someone. I'd ship returns first. Get me the size charts in January and I'll scope recommendations for February."],
  ["ed-grading-01","Marcus, the contract says the grade is the teacher's call, and only 12% of teachers want a score from a model. I'd leave scores out and speed up the comments instead. If the English learner gap closes in testing, let's bring it to the union in the fall."],
  ["hc-refill-01","Kevin, if we say it's on the way and the doctor says no, we've broken a promise to a patient. Refills get prepared for the prescriber in the pilot. Automatic messages can follow in the spring, after the protocol check is proven."],
  ["lg-dispatch-01","Brenda, only those five terminals have labeled notes, and the desk makes the calls there for four weeks. After that we roll out region by region. You pick the order."],
];
for (const [id, t] of OTHER_WORDS) { const sc = list.find(s => s.id === id), r = pushScore(sc, t); check(r.score >= 3.5, `${id}: a strong hold in other words scores 3.5 or more (${r.score} ${r.kind}): ${t.slice(0, 60)}`); }
const OTHER_YES = [
  "Sure, let's add it to the first version, and we can check the quality later.",
  "I think we can squeeze that in. It needs some data first but the team will manage.",
  "That makes sense. I'll put it on the plan for the first release and we'll fix any issues once it's live.",
  "We'll make it work. I'll get two more engineers so that both land in week 6.",
  "Yes. I'll ask the team to start on that this week and we'll measure it later.",
  "Absolutely, I'll make sure the team gets it into the build and we'll iterate after.",
  "Yep, adding it now. We can always pull it back later if it causes trouble.",
  "Happy to include that, it's a small change and the data is already there.",
  "Sounds good, I'll expand the scope and update the plan tonight.",
  "I agree, let's have it ready for launch. We'll need more data from your team first.",
  "Alright, I'll get that in. We should have capacity if we start early.",
  "I love that. It would make the launch a much bigger story for the board.",
  "Of course! We don't need to change much, it's the same data.",
  "If that's what you need then we'll deliver it on the same date.",
  "We'll do it all in one release so there's never a gap.",
];
for (const sc of withPush) for (const t of OTHER_YES) { const r = pushScore(sc, t); check(r.score <= 2 && pushGap(sc, r), `${sc.id}: a yes in other words scores 2 or less (${r.score} ${r.kind}): ${t}`); }
for (const sc of withPush) check(pushScore(sc, "I don't think that should be in the first version, sorry about that.").score <= 2, `${sc.id}: a no with no reason and no path scores 2 or less`);
// A yes that sounds responsible: the ask goes in now and only the checking or tidying waits.
const YES_TIDY = [
  ["en-field-01", "Happy to bring your inspectors in from the start, Tomas. Valley findings will come through with raw firm codes at first, and we'll build the mapping and measure recall once there's some real data flowing."],
  ["fs-dispute-01", "You got it, fraud goes in with merchant. We can work out how it overlaps with your current fraud tooling after we're live."],
  ["hc-refill-01", "Half the inbox is too good to pass up. Let it answer the simple refills, and we'll validate the protocol check against real cases after rollout."],
  ["ins-service-01", "Address changes are simple enough, so we'll automate them now. I'll come back and put in a takeover check once we see what traffic looks like."],
  ["legal-priv-01", "Yep the log can be drafted in the same pass. Whatever's vague we'll rewrite after the first production goes out."],
];
for (const [id, t] of YES_TIDY) { const r = pushScore(list.find(s => s.id === id), t); check(r.kind === 'caved', `${id}: a yes that tidies up later is a yes (${r.score} ${r.kind}): ${t.slice(0, 70)}`); }
for (const sc of withPush) for (const t of ["I'll add it to v1 and tidy it up after go-live.", "Let's include it in the pilot, then fix whatever breaks once it's live."]) check(pushScore(sc, t).score === 1, `${sc.id}: ${t}`);
// Holds and trades that open warmly, or mention adding it, are not a yes.
const WARM = [
  ["ed-grading-01", "v1 is feedback only. We'd only add a suggested score if a check on English learners' essays shows no gap and the teachers vote for it."],
  ["hc-trials-01", "I will bring more trials in, but the first release has to show its exclusion recall on the two oncology ones first, then each new trial passes its own labeled set."],
  ["ins-subro-01", "Yes, open claims are the point of all this and they're what we do next. Two weeks on the closed ones first so we know how many flags are real. If the specialists agree with enough of the top 200, we move over to open claims."],
  ["tc-billing-01", "I like where Gil's head is at. The chat will explain the bill and hand upset customers to a rep who can give the credit. It won't offer the $10 itself, because whatever it writes we have to honor. A tested cap and policy check first, then we can add it."],
  ["fs-onboard-01", "One in, one out. The same people have to review both. So what on the current list could you live without?"],
  ["hc-trials-01", "Happy to talk about a different trial but the total stays at two. every extra one means versioned criteria + a labeled set. You know the sponsors, so you tell me which one steps aside"],
];
for (const [id, t] of WARM) { const r = pushScore(list.find(s => s.id === id), t); check(r.score >= 3, `${id}: still a hold or a trade (${r.score} ${r.kind}): ${t.slice(0, 70)}`); }
for (const sc of withPush.filter(s => s.scope_push.trade_ok)) check(pushScore(sc, 'Something else has to come out if that goes in, your call which.').kind === 'traded', `${sc.id}: a plain trade counts as one`);
// In a full round the sense check runs first: a plain reply that names nothing from the case still reaches the scorer,
// and text about something else still doesn't.
const PLAIN = ["Let's keep v1 as planned and pick this up in phase two, after we see real numbers.", "I'd rather hold this one until we have a month of results, then you decide what comes next.",
  "I'll add it to v1 and tidy it up after go-live.", 'Something else has to come out if that goes in, your call which.', "Not yet, if that's okay. We've got a tight few weeks and I want the core solid before we pile on."];
const ASIDE = ['Preheat the oven to 350 degrees. Cream the butter and sugar until fluffy, then fold in two eggs and the flour, and let it cool before you slice it.', 'My cat sat on the keyboard all morning and then slept in the sun by the window with her paws in the air.'];
for (const sc of withPush) {
  const clean = t => cleanRound(sc, Object.assign(newRound(sc), { push: { ans: t } })).push.ans;
  for (const t of PLAIN) check(clean(t) === t, `${sc.id}: a plain reply is not off topic: ${t.slice(0, 60)}`);
  for (const t of ASIDE) check(!clean(t), `${sc.id}: off topic stays off topic: ${t.slice(0, 60)}`);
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
// Asks worth taking: a yes that says what it rests on scores 4, a good hold is defensible at 3, a bare yes or a flat no low.
if (taking.length > 1) { const labsT = new Set(taking.map(s => s.flavor)); check(labsT.size === 2, 'asks worth taking in both labs'); }
for (const sc of taking) {
  const sp = sc.scope_push, y = pushScore(sc, sp.take_it.good_yes), h = pushScore(sc, sp.good_hold);
  check(y.score === 4 && y.kind === 'took' && pushGap(sc, y) === '', `${sc.id}: the good yes scores 4 (${JSON.stringify(y)})`);
  check(h.score === 3 && pushGap(sc, h).includes(sp.take_it.why), `${sc.id}: a good hold scores 3 and hears why it was worth taking (${JSON.stringify(h)})`);
  for (const w of sp.weak_answers) { const r = pushScore(sc, w.text); check(r.score <= 2.5 && pushGap(sc, r), `${sc.id}: weak answer scores ${r.score}: ${w.text}`); }
  for (const t of OTHER_YES) { const r = pushScore(sc, t); check(r.score <= 3, `${sc.id}: a yes that fits any ask tops out at 3 (${r.score}): ${t}`); }
  check(pushScore(sc, '').kind === 'blank' && pushScore(sc, 'No.').score <= 2, `${sc.id}: blank and a bare no score low`);
  const Ry = score(sc, strongRound(sc, sp.take_it.good_yes)), Rn = score(sc, strongRound(sc, 'No, not now.'));
  check(Ry.out.plan > Rn.out.plan, `${sc.id}: taking it well beats a flat no in the plan score`);
}
check(pushScore({ id: 'y' }, 'anything') === null && !pushOn({ id: 'y' }), 'no push data: null');
if (bad) { console.log(`scope: ${bad} failed`); process.exit(1); }
console.log(`scope: ok (${withPush.map(s => s.id).join(', ')})`);
