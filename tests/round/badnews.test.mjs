// Bad news: just before the explain-back, someone on the customer's side says a date slipped, and the player writes
// the executive a note. A plain note (new date, cause without blame, two options with costs, the decision and who owns
// the next step) scores 4; hiding it, softening it with no date or blaming someone scores 2 or less. The note counts
// for half the exec score, and shows in the exec gap, the executive's reaction, the grader prompt and the debrief.
import { readFileSync } from 'node:fs';
import { badScore, badGap, badOn, badLabel, isAccess } from '../../game/src/core/badnews.js';
import { score, judgePrompt, saidBy } from '../../game/src/core/scoring.js';
import { execReaction } from '../../game/src/core/reactions.js';
import { newRound } from '../../game/src/core/round-state.js';
import { roundPack } from '../../game/src/core/packs.js';
import { senseOf } from '../../game/src/core/sense.js';

const all = JSON.parse(readFileSync(new URL('../../game/src/data/scenarios.json', import.meta.url)));
const list = all.scenarios;
let bad = 0; const fail = m => { bad++; console.log('FAIL', m); }; const check = (c, m) => { if (!c) fail(m); };
const withBad = list.filter(s => badOn(s) && !isAccess(s)); // blocked access has its own rules: access.test.mjs
check(withBad.length >= 2, `at least two scenarios have bad news (${withBad.length})`);
const labs = new Set(withBad.map(s => s.flavor)); check(labs.has('anthropic') && labs.has('openai'), 'bad news in both labs');

const strongRound = (sc, ans) => {
  const R = newRound(sc); const s = sc.samples;
  R.found = sc.facts.map(f => f.id); R.problem = { ...s.problem_strong };
  R.plan = { parts: [...s.plan.parts, '', '', '', '', ''].slice(0, 5), st: [...s.plan.st, 'Now', 'Now', 'Now', 'Now', 'Now'].slice(0, 5), slice: s.plan.slice, exit: s.plan.exit };
  R.design = { ...s.design_strong }; R.exec = s.exec || ''; R.curve = 2; R.replanSecs = 60;
  if (sc.scope_push) R.push = { ans: sc.scope_push.good_hold, secs: 40 };
  if (ans !== undefined) R.bad = { ans, secs: 60 };
  return R;
};
// Strong notes that name the options and the ask in words the answer key doesn't use.
const OTHER_WORDS = {
  'gov-records-01': "Greg, I have a delay to report. The redaction test moves to week 6 because the security review of the attorney archive isn't finished. We could hold and keep going on the narrowing letters, though you'd see no redaction results until then. The alternative is Aisha's team labeling 60 requests by hand, which gets us moving but isn't enough to prove recall. I lean toward the first. Are you comfortable with that? I need an answer by Friday.",
  'rt-catalog-01': "Priscilla, we're three weeks behind on search logs. Shoppers' emails turned up in them and privacy wants them scrubbed. Option A is starting with catalog data and sales now, at the price of not linking to search conversion yet. Option B is waiting, at the price of results landing close to the spring board meeting. I prefer A. Let me know by Wednesday if you agree.",
  'tc-netops-01': "Renata, live alarms are four weeks late since the security board only meets monthly. One path is replaying the 60 old storms meanwhile; nothing would run live. Another path is the radio-only feed, but it misses transport faults. I'd do both. Does that work for you? I'll call Nikhil today.",
};
const GENERIC = [
  'Hi, there is a delay. Two options: wait, or start smaller but riskier. Your call by Friday, I will follow up on it.',
  'Things slipped because of reasons outside our control. We can either wait or cut scope, which costs coverage. Can you decide by Thursday? I will chase it.',
  'We are a few weeks behind. Either we wait or we push something out, but that has a cost. Let me know which you prefer by Monday and I will follow up.',
];
for (const sc of withBad) {
  const bn = sc.bad_news, g = badScore(sc, bn.good_note);
  check(g && g.score === 4 && g.kind === 'plain', `${sc.id}: the strong note scores 4 (${JSON.stringify(g)})`);
  check(badGap(sc, g) === '' && badLabel(g) === 'You said it plainly', `${sc.id}: no gap for the strong note`);
  check(senseOf(bn.good_note, 'long', { sc }).ok, `${sc.id}: the strong note passes the sense check`);
  check(bn.from !== sc.executive.id && sc.cast.some(c => c.id === bn.from), `${sc.id}: the news comes from someone in the cast who isn't the executive`);
  for (const w of bn.weak_answers) { const r = badScore(sc, w.text); check(r.score <= 2.5, `${sc.id}: weak note scores ${r.score}: ${w.text}`); check(badGap(sc, r), `${sc.id}: weak note has a gap line`); }
  const w0 = badScore(sc, bn.weak_answers[0].text); check(w0.score <= 1 && w0.kind === 'hid', `${sc.id}: the first weak note hides the slip (${w0.kind} ${w0.score})`);
  check(badScore(sc, '').kind === 'blank' && badScore(sc, 'Sorry, we are late.').score <= 1.5, `${sc.id}: blank and one-line notes score low`);
  check(badScore(sc, bn.text).score <= 1.5, `${sc.id}: passing the news on word for word scores low`);
  check(badScore(sc, 'delay weeks options decide Friday cost').score <= 2, `${sc.id}: a keyword run scores low`);
  if (OTHER_WORDS[sc.id]) { const r = badScore(sc, OTHER_WORDS[sc.id]); check(r.score >= 3.5, `${sc.id}: a strong note in other words scores 3.5 or more (${r.score})`); }
  for (const t of GENERIC) { const r = badScore(sc, t); check(r.score <= 3, `${sc.id}: a note with no cause from this case scores 3 or less (${r.score}): ${t.slice(0, 50)}`); }
  // Wrong length: a note that names the scenario's cause but a slip of the wrong size gets no date credit.
  { const wrong = bn.good_note.replace(new RegExp(bn.slip_re, 'gi'), 'ten days').replace(/\b(three|two) weeks\b/gi, 'ten days').replace(/\bweek 6\b/gi, 'soon').replace(/the 15th/gi, 'later'); const r = badScore(sc, wrong); check(!r.parts.date && r.score <= 3.25, `${sc.id}: the wrong slip length earns no date credit (${r.score})`); }
  // In the round.
  const Rg = strongRound(sc, bn.good_note), Rh = strongRound(sc, bn.weak_answers[0].text), R0 = strongRound(sc);
  const sg = score(sc, Rg), sh = score(sc, Rh), s0 = score(sc, R0);
  check(sg.out.exec > sh.out.exec + 0.75, `${sc.id}: hiding the slip lowers the exec score (${sg.out.exec.toFixed(2)} vs ${sh.out.exec.toFixed(2)})`);
  check(sg.out.exec >= s0.out.exec - 0.5, `${sc.id}: a plain note keeps exec near a round with no news (${sg.out.exec.toFixed(2)} vs ${s0.out.exec.toFixed(2)})`);
  check(sh.gap.exec === badGap(sc, sh.bad), `${sc.id}: the exec gap names the hidden slip (${sh.gap.exec})`);
  check(sg.sub.exec.some(x => /what slipped/.test(x[0])) && !s0.sub.exec.some(x => /what slipped/.test(x[0])), `${sc.id}: exec sub-score only when the note was written`);
  check(sg.bad && sg.bad.score === 4 && s0.bad === null, `${sc.id}: result carries the note's score`);
  const pr = judgePrompt(sc, Rh); check(pr.includes('<bad_news_note>') && pr.includes(sc.bad_news.cause), `${sc.id}: grader prompt has the note and the cause`);
  check(!judgePrompt(sc, R0).includes('<bad_news_note>'), `${sc.id}: no note in the prompt without the news`);
  check(saidBy(Rh).exec.includes(bn.weak_answers[0].text), `${sc.id}: the note can be quoted as exec evidence`);
  const rh = execReaction(sc, Rh), rg = execReaction(sc, Rg);
  check(rh.tone !== 'good', `${sc.id}: a hidden slip doesn't get a good reaction (${rh.tone}: ${rh.line})`);
  check(rg.tone === 'good', `${sc.id}: a plain note with a strong explanation gets a good reaction (${rg.tone}: ${rg.line})`);
  const pk = roundPack(sc); check(pk.bad_news && pk.bad_news.text === bn.text && !pk.bad_news.good_note && !pk.bad_news.cause_re, `${sc.id}: the round pack carries only who and what was said`);
}
check(badScore({ id: 'y' }, 'anything') === null && !badOn({ id: 'y' }), 'no bad-news data: null');
if (bad) { console.log(`badnews: ${bad} failed`); process.exit(1); }
console.log(`badnews: ok (${withBad.map(s => s.id).join(', ')})`);
