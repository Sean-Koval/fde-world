// The problem card's metric, guardrails and gaming line, graded in other words. Strong metrics here were written from
// the case facts alone, without looking at the answer key or its patterns; the last blocks are the key's own.
import { readFileSync } from 'node:fs';
import { metricScore } from '../../game/src/core/metric.js';
import { score, isGuard, saysGaming } from '../../game/src/core/scoring.js';
import { cardReaction } from '../../game/src/core/reactions.js';
import { senseOf } from '../../game/src/core/sense.js';
import { newRound } from '../../game/src/core/round-state.js';
const list = JSON.parse(readFileSync(new URL('../../game/src/data/scenarios.json', import.meta.url))).scenarios;
const by = id => list.find(s => s.id === id);
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const at = (id, metric, base = '', target = '') => metricScore(by(id), { problem: 'What is going wrong here', metric, base, target });

// Every metric the key accepts scores full marks (SCHEMA.md: also_accept scores full marks).
for (const s of list) { const pm = s.answer_key.primary_metric;
  for (const x of [pm.name, ...(pm.also_accept || []).map(x => x.split(/, (?:from|if|to|measured|reported)\b/)[0])]) {
    ok(at(s.id, x, '10', '5').score === 4, `${s.id}: accepted metric "${x}"`); ok(at(s.id, x).score === 3, `${s.id}: no numbers is 3 "${x}"`); } }
const STRONG = [
  ['ed-advising-01', 'Average credits that do not carry over per transfer student', '7', '2'], ['ed-grading-01', "Days from hand-in to comments in the student's hands", '16', '4'],
  ['en-field-01', 'Time until an engineer sees a truly urgent finding', '16 days', '24 hours'], ['en-outage-01', 'Share of storm calls about an outage the system already knew of', '51%', '15%'],
  ['fs-ap-01', 'Share of invoices a person has to touch', '30%', '10%'], ['fs-dispute-01', 'Merchant disputes filed complete the first time', '60%', '90%'],
  ['fs-onboard-01', 'How long a stalled application waits before the member can fix it', '6 days', '1 hour'], ['fs-wealth-01', 'Promised items delivered within two weeks', '80%', '97%'],
  ['gov-records-01', 'Clerk hours per email request', '40', '15'], ['hc-priorauth-01', 'Median days to a decision', '6.2', '3'], ['hc-refill-01', 'Nurse time per refill', '6 minutes', '2 minutes'],
  ['hc-revcycle-01', 'Dollars in denied claims written off without an appeal each year', '$9M', '$4M'], ['hc-trials-01', 'Chart reading time per eligible patient found', '90 minutes', '25 minutes'],
  ['ins-claims-00', 'Share of inbound email that is a status check', '38%', '15%'], ['ins-service-01', 'Business days to answer an email', '5', '1'], ['ins-subro-01', 'Share of recoverable claims that never get referred', '27%', '10%'],
  ['ins-uw-01', 'Submissions that get no response', '30%', '5%'], ['legal-nda-01', 'Associate minutes per NDA', '45', '20'], ['legal-priv-01', 'Days from production to a finished privilege log', '21', '14'],
  ['lg-customs-01', 'Median wait for missing product facts', '2.3 days', '0.5 days'], ['lg-dispatch-01', "Hours from the driver's scan until someone acts on it", '26', '4'], ['rt-catalog-01', 'Share of listings with every filter field right', '69%', '92%'],
  ['rt-returns-01', "'where's my refund' contacts a month", '5,450', '2,000'], ['tc-billing-01', 'promo-expiry billing contacts per month', '22,000', '8,000'], ['tc-netops-01', 'Median minutes to get the owning team on an incident', '74', '20'],
];
for (const [id, m, b, t] of STRONG) ok(at(id, m, b, t).score === 4, `${id}: strong metric "${m}" scored ${at(id, m, b, t).score}`);
// Counting the tool's use, or how much of the ask got done, scores 1 even with a baseline from the facts beside it.
const TOOL = [
  ['ed-advising-01', 'Number of course plans the assistant builds', '7'], ['ed-grading-01', 'Percent of essays scored by the model', '16'], ['en-field-01', 'Percent of findings prioritized without an engineer', '16'],
  ['fs-ap-01', 'Percent of invoices paid with no human', '30%'], ['fs-wealth-01', '% of advisors who open the copilot weekly', '22%'], ['gov-records-01', 'Number of requests released automatically', '8%'],
  ['hc-refill-01', 'Percent of messages answered by the chatbot', '46%'], ['hc-revcycle-01', 'claims submitted by the coding agent', '40%'], ['ins-subro-01', 'Demand letters sent per week', '27%'], ['legal-nda-01', 'share of associates using the redline tool', '45'],
  ['lg-customs-01', 'entries filed without a broker touching them', '52%'], ['rt-catalog-01', 'Number of listings rewritten', '31%'], ['tc-billing-01', 'chat containment %', '38%'], ['ins-claims-00', 'claim emails processed per hour', '11'],
];
for (const [id, m, b] of TOOL) ok(at(id, m, b, '90').score === 1, `${id}: tool metric "${m}" scored ${at(id, m, b, '90').score}`);
for (const s of list) for (const m of ['Customer satisfaction score', 'Overall team productivity', 'Efficiency gains']) ok(at(s.id, m, '40', '80').score <= 2, `${s.id}: "${m}" fits any company`);
// A metric about the mistaken belief is not this case's metric.
ok(at('fs-dispute-01', 'Median time to resolve fraud disputes', '2', '1').score <= 2, 'fraud metric in the merchant dispute case');
ok(at('ins-subro-01', 'Minutes to write a demand letter', '25', '5').score <= 2, 'letter-writing metric in the referral case');
// A good metric in the problem sentence doesn't rescue a weak metric box, and does count when the box is blank.
ok(metricScore(by('legal-nda-01'), { problem: 'Associate minutes per NDA are too high', metric: 'Overall team productivity', base: '45', target: '20' }).score === 2, 'the metric box is graded on its own');
ok(metricScore(by('legal-nda-01'), { problem: 'Associate minutes per NDA are too high', metric: '', base: '45', target: '20' }).score === 4, 'a blank metric box reads the problem sentence');
ok(metricScore(by('legal-nda-01'), {}).score === 1, 'blank card');

for (const g of ['Staff still sign every decision', "Nobody's private data leaves our systems", 'People can always reach a person', 'Customers are as happy as they were', "We shouldn't miss more deadlines than now", 'money only moves after a named person approves it']) ok(isGuard(g), 'guardrail: ' + g);
for (const g of ['We will monitor everything closely over time and be careful about it', 'we will keep an eye on things as we go', 'the team will meet weekly to talk it over']) ok(!isGuard(g), 'names nothing to protect: ' + g);
for (const g of ['Staff could close cases early to hit the number', 'People might skip the hard ones', 'You could hit it by rejecting more people up front', 'The number could look better because people stop reporting', 'they could stop recording the misses']) ok(saysGaming({ assume: g }), 'gaming: ' + g);
for (const g of ['We assume the data is available', 'The API stays up and the team has time', 'We assume users will like it']) ok(!saysGaming({ assume: g }), 'not gaming: ' + g);
// A figure with its unit is an answer; a throwaway letter still isn't.
for (const b of ['$9M', '$1.2M', '3d', '2x', '45k', 'roughly 3 wks']) ok(senseOf(b, 'short').ok, 'figure: ' + b);
for (const b of ['x', 'k', 'idk', 'm']) ok(!senseOf(b, 'short').ok, 'junk: ' + b);
// The card and the client's reaction agree.
{ const sc = by('hc-revcycle-01'), R = newRound(sc);
  R.refusals = 0; R.problem = { problem: 'Two in five denials are never appealed because staff run out of time', metric: 'Dollars in denied claims written off without an appeal each year', base: '$9M', target: '$4M', how: 'billing report', g1: 'Coding levels stay where they are', g2: 'No drop in the appeal win rate', assume: 'Staff could appeal everything to hit the number', ins: 'unworked denials', outs: 'coding changes' };
  const r = score(sc, R); ok(r.out.problem >= 3.75, 'a strong card in other words scores ' + r.out.problem); ok(cardReaction(sc, R, 'problem').tone === 'good', 'and the client says so');
  R.problem.metric = 'Percent of claims coded by the agent'; ok(score(sc, R).out.problem < 3.5 && cardReaction(sc, R, 'problem').tone === 'weak', 'a tool metric does not'); }
console.log(bad ? `${bad} of ${n} failed` : `metric: ${n} checks ok`); process.exit(bad ? 1 : 0);
