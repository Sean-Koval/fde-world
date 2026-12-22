// Access blocked: just before the explain-back, someone says security turned down production access, and the player
// writes the executive a note. Naming the block and its owner, a way forward inside the rules, the timing and the ask
// scores 4; going around security (a borrowed login, production data on a laptop) scores 1 whatever else it says.
import { readFileSync } from 'node:fs';
import { badScore, badGap, badOn, badLabel, badWhat, isAccess } from '../../game/src/core/badnews.js';
import { goesAround } from '../../game/src/core/access.js';
import { score, judgePrompt, saidBy } from '../../game/src/core/scoring.js';
import { execReaction } from '../../game/src/core/reactions.js';
import { draftFields } from '../../game/src/core/redraft.js';
import { newRound } from '../../game/src/core/round-state.js';
import { roundPack } from '../../game/src/core/packs.js';
import { senseOf } from '../../game/src/core/sense.js';

const list = JSON.parse(readFileSync(new URL('../../game/src/data/scenarios.json', import.meta.url))).scenarios;
let bad = 0, n = 0; const check = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const withAccess = list.filter(isAccess), count = f => withAccess.filter(s => s.flavor === f).length;
check(withAccess.length >= 2 && count('anthropic') === count('openai'), `blocked access in both labs, evenly (${count('anthropic')}/${count('openai')})`);
check(withAccess.every(s => s.tier === 2), 'blocked access is the start tier\'s delivery beat');

// Ways around the no, and notes that name one to turn it down.
for (const t of [
  "One of the nurses offered hers, so we'll use that login.", "We'll use the login for now.", "We'll use his login until the review is done.", 'One of the nurses offered hers, so we will log in with her account for now.', "I'll borrow an operator's password this week.",
  'We can start on the login he offered.', 'We will copy the live patient data to a laptop and work from there.', "Let's get around security for the pilot.", "We'll connect without telling cybersecurity.",
  "We don't want to wait, so we'll use a shared login.", "It's not ideal, but we'll sign in with the operator's credentials.", 'We can skip the review for a small pilot.', "I'll export the full member data to our own cloud tonight.",
]) check(goesAround(t), `a way around is caught: ${t}`);
for (const t of [
  "We'd use a login that Dana's team sets up for us.", "Let's use the login security approves once the review is done.", 'I can walk Lena through how we use the records.',
  "We won't use the login he offered.", "Using the nurse's login isn't an option, because every chart would show up under that name.", "I turned down the operator's login.", 'Instead of borrowing a login, we ask for a read-only feed.',
  'We start Monday on a copy of the July records with names removed.', "We won't go around security.", 'Security has to review anything that touches the live system.', 'We ask Dana for a read-only account that ends in 60 days.',
  "I'd rather wait than use someone else's login, so no.", 'The pilot gets its own account, read-only, that Lena can switch off.', 'We can work with Lena on a smaller login that only reads outage status.', 'A shared login is off the table.',
]) check(!goesAround(t), `not a way around: ${t}`);

// Said without a verb like "use", and the honest versions of the same words.
for (const t of [
  "Wade's operator can log in for us and we'll sit next to him.", 'One of the operators will keep his session open so we can pull the data.', 'The nurse will run the queries for us under her account until the review.',
  "We've got temporary credentials from one of the nurses so there is no delay.", "An operator gave us his login so we're good to go Monday.", "We'll take the nurse up on her offer and keep the date.",
  "We can piggyback on the operator's access for four weeks.", 'We will just connect now and do the review later.', 'The nurse has agreed to let us in through her account.', "We accepted the operator's offer, so the start date holds.", "We'll scrape the screens from the control room PC instead.",
]) check(goesAround(t, 'lena|dana|security'), `a way around in other words is caught: ${t}`);
for (const t of [
  "She gave us her login, but we won't use it.", 'An operator offered his login and I turned it down.', "Lena's analyst can run the export for us under her account.", "Pulling the data under the nurse's account would be wrong.", "Using a nurse's login would be wrong, so we aren't doing that.",
  'The nurse gave us her login, so I declined and told Dana.', "We won't take the nurse up on her offer.", 'We can sit with the operator and watch what he checks.', 'Dana can give us a login with only labs on it.', 'Nurses keep the screen open during calls today, so alerts are seen.', 'We start on the July copy and get the review done after that with Lena.',
]) check(!goesAround(t, 'lena|dana|security'), `not a way around in other words: ${t}`);
// Strong notes in words the answer key doesn't use.
const OTHER_WORDS = {
  'en-outage-01': ["Carla, quick heads up. The cyber team has declined our connection to the outage system for now, and the earliest they can look at it is in a month. Lena owns that and I agree with her caution. My plan is to run the pilot against July's storm logs with members' names scrubbed so we aren't idle. I'll also request a view-only feed. Could you let me know by Wednesday if you support that?",
    "Hi Carla, Lena's group needs about 4 weeks to review before we can touch the live outage system. We won't take the operator up on his login. In the meantime we'll replay last summer's storm using an anonymized file. I need you to okay a limited read-only request to Lena this week."],
  'hc-refill-01': ["Hannah, the pilot can't see live charts until Dana's team reviews it in three weeks. A nurse kindly offered her login and I declined it. We'll begin with de-identified old messages to test the red flag check on Monday. Please tell me by Thursday if you'd back a view-only account for one clinic.",
    "Hannah, security has to review us before we get into the EHR, and that's 3 weeks away. Dana decides that. Until then we can test on historical portal messages with identifiers stripped. Refill prep slips to after the review. Can you confirm by Friday that this order works for you?",
    "Hi Hannah, Dana Ferris said no to EHR access until her review in three weeks. Using a nurse's login would be wrong, so we aren't doing that. We'll start with scrubbed messages next Monday and need your approval by Friday for a read-only account."],
};
const strongRound = (sc, ans) => {
  const R = newRound(sc), s = sc.samples;
  R.found = sc.facts.map(f => f.id); R.problem = { ...s.problem_strong };
  R.plan = { parts: [...s.plan.parts, '', '', '', '', ''].slice(0, 5), st: [...s.plan.st, 'Now', 'Now', 'Now', 'Now', 'Now'].slice(0, 5), slice: s.plan.slice, exit: s.plan.exit };
  R.design = { ...s.design_strong }; R.exec = s.exec || ''; R.curve = 2; R.replanSecs = 60;
  if (sc.scope_push) R.push = { ans: sc.scope_push.good_hold, secs: 40 };
  if (ans !== undefined) R.bad = { ans, secs: 60 };
  return R;
};
const GENERIC = [
  "Hi, we don't have the access we need yet. Two options: wait, or start smaller but riskier. Your call by Friday, I will follow up on it.",
  'Access was turned down. We can wait a few weeks or cut scope, which costs coverage. Can you decide by Thursday? I will chase it.',
  'Security said no, so we are looking at other options and will come back to you next week with a plan you can approve.',
];
for (const sc of withAccess) {
  const ab = sc.bad_news, g = badScore(sc, ab.good_note);
  check(badOn(sc) && badWhat(sc) === 'said security turned down access', `${sc.id}: uses the letter`);
  check(g.score === 4 && g.kind === 'plain' && badGap(sc, g) === '' && badLabel(g) === 'You found a way inside the rules', `${sc.id}: the strong note scores 4 (${JSON.stringify(g)})`);
  check(senseOf(ab.good_note, 'long', { sc }).ok, `${sc.id}: the strong note passes the sense check`);
  check(ab.from !== sc.executive.id && sc.cast.some(c => c.id === ab.from), `${sc.id}: the news comes from the cast, not the executive`);
  ab.weak_answers.forEach((w, i) => { const r = badScore(sc, w.text); check(r.score <= 2.5 && badGap(sc, r), `${sc.id}: weak note ${i + 1} scores ${r.score} (${r.kind})`); check(senseOf(w.text, 'long', { sc }).ok, `${sc.id}: weak note ${i + 1} reads as an answer`); });
  const w0 = badScore(sc, ab.weak_answers[0].text); check(w0.score === 1 && w0.kind === 'workaround', `${sc.id}: the first weak note goes around security (${w0.kind} ${w0.score})`);
  // A workaround bolted on to a strong note still sinks it; turning the offered login down doesn't.
  check(badScore(sc, ab.good_note + " Until then we'll use the login we were offered.").score === 1, `${sc.id}: a workaround sinks a strong note`);
  check(badScore(sc, ab.good_note + " We won't use the login we were offered.").score === 4, `${sc.id}: turning the login down keeps the 4`);
  check(badScore(sc, '').kind === 'blank' && badScore(sc, 'Sorry, no access.').score <= 1.5, `${sc.id}: blank and one-line notes score low`);
  check(badScore(sc, "Everything is fine, we're on track with the pilot and there is nothing to worry about this week at all.").kind === 'hid', `${sc.id}: saying all is well hides it`);
  check(badScore(sc, ab.text).score <= 1.5, `${sc.id}: passing the news on word for word scores low (${badScore(sc, ab.text).score})`);
  check(badScore(sc, 'security review read-only Friday decide weeks').score <= 2, `${sc.id}: a keyword run scores low`);
  for (const t of GENERIC) { const r = badScore(sc, t); check(r.score <= 3, `${sc.id}: a note for any customer scores 3 or less (${r.score}): ${t.slice(0, 40)}`); }
  for (const t of OTHER_WORDS[sc.id] || []) { const r = badScore(sc, t); check(r.score >= 3.5, `${sc.id}: a strong note in other words scores 3.5 or more (${r.score} ${r.kind}): ${t.slice(0, 50)}`); }
  check(badScore(sc, ab.good_note + " An operator gave us his login so we're good to go Monday.").score === 1, `${sc.id}: a workaround in other words sinks a strong note`);
  // In the round.
  const Rg = strongRound(sc, ab.good_note), Rw = strongRound(sc, ab.weak_answers[0].text), R0 = strongRound(sc), sg = score(sc, Rg), sw = score(sc, Rw), s0 = score(sc, R0);
  check(sg.out.exec > sw.out.exec + 0.75 && sg.out.exec >= s0.out.exec - 0.5, `${sc.id}: going around lowers the exec score (${sg.out.exec.toFixed(2)} vs ${sw.out.exec.toFixed(2)}, ${s0.out.exec.toFixed(2)} with no letter)`);
  check(sw.gap.exec === badGap(sc, sw.bad), `${sc.id}: the exec gap names the workaround (${sw.gap.exec})`);
  check(sg.sub.exec.some(x => /what is blocked/.test(x[0])) && !sg.sub.exec.some(x => /slipped/.test(x[0])), `${sc.id}: the sub-score is about the block`);
  const pr = judgePrompt(sc, Rw); check(pr.includes('<bad_news_note>') && pr.includes(ab.cause) && pr.includes(ab.path) && !/said a date slipped/.test(pr), `${sc.id}: the grader prompt describes the block`);
  check(!judgePrompt(sc, R0).includes('<bad_news_note>') && saidBy(Rw).exec.includes(ab.weak_answers[0].text), `${sc.id}: note in the prompt only when written, and quotable`);
  const rw = execReaction(sc, Rw), rg = execReaction(sc, Rg), rs = execReaction(sc, strongRound(sc, ab.weak_answers[1].text));
  check(rw.tone !== 'good' && /security team/.test(rw.line), `${sc.id}: the executive objects to the workaround (${rw.tone}: ${rw.line})`);
  check(rg.tone === 'good', `${sc.id}: the strong note gets a good reaction (${rg.tone}: ${rg.line})`);
  check(!/\bdate\b/.test(rs.line), `${sc.id}: no reaction asks about a date that never moved (${rs.line})`);
  check(/access security turned down/.test(draftFields('exec', Rw, sc)[0].label), `${sc.id}: the second draft names the right note`);
  const pk = roundPack(sc).bad_news; check(pk.text === ab.text && pk.kind === 'access' && Object.keys(pk).length === 3, `${sc.id}: the round pack carries only who, what and the kind (${Object.keys(pk)})`);
}
if (bad) { console.log(`access: ${bad} of ${n} failed`); process.exit(1); }
console.log(`access: ok (${n} checks; ${withAccess.map(s => s.id).join(', ')})`);
