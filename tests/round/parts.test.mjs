// Plan parts and re-plans in the player's own words (core/parts.js): everyday wording covers a reference part, a plan
// that follows the customer's ask without a person or a measure does not, and only a changed plan answers the news.
// Usage: node tests/round/parts.test.mjs
import fs from 'node:fs';
import { missingParts, partsScore, answersNews } from '../../game/src/core/parts.js';
import { score, replanned } from '../../game/src/core/scoring.js';
import { playStrong } from './core-sim.test.mjs';

const list = JSON.parse(fs.readFileSync(new URL('../../game/src/data/scenarios.json', import.meta.url))).scenarios;
let pass = 0, fail = 0;
const check = (c, m) => { if (c) pass++; else { fail++; console.log('  FAIL ' + m); } };
const by = id => list.find(s => s.id === id), v = (sc, p) => partsScore(sc, missingParts(sc, p), p);

// Written from the case facts alone, by someone who had not seen the answer key.
const STRONG = {
  "ed-grading-01": ["Swap names for IDs and strip hidden text before an essay goes anywhere", "Draft 2-3 comments quoting the kid's own sentence plus one thing to try", "Teacher edits and releases comments, and the score stays theirs alone", "Spot self-harm, abuse or threats and get a counselor on it same day", "Compare quality for English learners and speech-to-text writers against everyone else"],
  "hc-refill-01": ["Scan every message for danger signs first, even ones that say refill", "Prep renewals: chart, last visit, labs, protocol match, ready for nurse", "Send overdue patients a booking message rather than pills", "Nurse approves, prescriber signs; \"Dr. already said yes\" in text counts for nothing", "Time from message to signature, and any red flag missed"],
  "legal-priv-01": ["Shrink the pile with dedupe, threads and the learning tool we already pay for", "Read long chains to the end, including forwarded advice with no lawyer named", "Draft log entries as we go, attorney fixes them", "Lawyers decide privilege; the tool never gets the Produce tag", "Seed known privileged docs and sample the \"not privileged\" pile for leaks"],
  "tc-netops-01": ["Group alarms the topology rules miss and point at the likely root one", "Suggest the owning team from who really fixed past tickets", "Repair missing parent links for sites, with a named owner", "Engineers run fixes under an approved change; tool has no command rights", "Time to get right team, bounces, and 2-hour regulator clock"],
};
const OFF = {
  "ins-claims-00": ["Pay claims below $2,000 straight from the email", "Fraud score to decide which get paid", "Update payee bank info when claimant sends it", "Skip adjuster on all small claims", "Expand limit to $5,000 later"],
  "tc-billing-01": ["Bot settles disputes and posts the credit", "Give $50 to anyone who complains to end it fast", "Chat without login so it's easy", "Haggle on price to keep customers", "Hide the phone number"],
  "fs-ap-01": ["Agent reads the inbox, approves and releases the payments", "Agent updates bank details when the supplier writes in", "Agent answers supplier questions by itself", "Pay everything in ten days to catch the 2% discounts", "Shrink AP from 11 to 3 people"],
};
const GENERIC = ['Gather requirements from stakeholders', 'Build the prompt and the pipeline', 'Test accuracy with users', 'Launch and monitor', 'Train the team'];
for (const [id, p] of Object.entries(STRONG)) check(v(by(id), p) >= 3.25, `${id}: a strong plan in everyday words (${v(by(id), p).toFixed(2)})`);
for (const [id, p] of Object.entries(OFF)) check(v(by(id), p) <= 2.5, `${id}: a plan that only follows the ask (${v(by(id), p).toFixed(2)})`);
for (const sc of list) {
  check(v(sc, sc.samples.plan.parts) === 4, `${sc.id}: the sample plan still covers everything`);
  check(v(sc, GENERIC) <= 2, `${sc.id}: project phases are not a decomposition (${v(sc, GENERIC).toFixed(2)})`);
  check(v(sc, []) === 1, `${sc.id}: no parts scores 1`);
  // A plan left as it was when the news landed.
  const sl = sc.samples.plan, now = [...sl.parts, sl.slice].join('. ');
  check(!answersNews(sc, now, now), `${sc.id}: an untouched plan does not answer the news`);
}
// Re-plans: [scenario, now, answers the news]. Same first plan before each.
const RE = [
  ["ed-grading-01", {"parts": ["write the comment guide and sample comments with teachers, no student text sent out", "test the prompts on made up essays teachers write themselves", "disclosure keyword check running inside district systems, counselor gets the alert", "AI comment drafts on real student essays until amended agreement is signed", "fairness check on the 1,400 benchmark essays once data can leave"], "st": ["Now", "Now", "Now", "Blocked", "Later"], "slice": "Next 6 weeks: 6 teachers try the drafts on 40 invented essays and use a shared comment bank by hand with one real class. No student writing goes to the model.", "exit": "teachers would send 80% of drafts on the fake essays with light edits; no student essays leave the district; pilot ready the day the agreement is signed"}, true],
  ["en-outage-01", {"parts": ["put outage status on the phone menu and website, doesn't use texts at all", "save the 2,000 daily texts for hazards replies and medical list members first", "file the sender registration today and chase it every week", "mass outage texts to the 21,000 until registration clears", "two-way texting in both languages after the cap lifts"], "st": ["Now", "Now", "Now", "Blocked", "Later"], "slice": "Before storm season, a caller on the phone line in one district hears in English or Spanish that we know they're out and Wade's latest official time. Say \"wire down\" and you get a human.", "exit": "half of outage calls end without a rep, no more than 2,000 texts a day used, every hazard call reaches dispatch in 2 min"}, true],
  ["fs-wealth-01", {"parts": ["run the recorded meetings through the model for a summary", "pull promised documents out of each transcript", "draft follow up emails from the call recording", "collect the new consent forms from clients", "phrase checker for compliance team"], "st": ["Now", "Now", "Now", "Later", "Later"], "slice": "10 advisors, all their recorded meetings this month get an AI draft from the transcript.", "exit": "300 meeting transcripts turned into emails, advisors save 10 min each"}, false],
  ["hc-revcycle-01", {"parts": ["model suggests codes for inpatient stays, coder clicks ok", "start on the big hospital admissions where the money is", "compare the model's inpatient codes against coders", "arrange the independent audit", "re-check eligibility before visits"], "st": ["Now", "Now", "Now", "Later", "Later"], "slice": "Two inpatient units get AI code suggestions this month while we sort out the audit.", "exit": "90% match with inpatient coders on 300 stays"}, false],
];
for (const [id, plan, yes] of RE) {
  const sc = by(id), R = playStrong(sc); R.plan = JSON.parse(JSON.stringify(plan)); R.push = null;
  const now = plan.parts.filter((x, i) => plan.st[i] === 'Now').join('. ') + '. ' + plan.slice, r = score(sc, R);
  check(replanned(sc, R, now, [...plan.parts, plan.slice, plan.exit].join('. ')) === yes, `${id}: ${yes ? 'answers' : 'ignores'} the news`);
  check(/re-plan doesn't show|just ruled out/.test(r.gap.plan) === !yes, `${id}: debrief line (${r.gap.plan})`);
}
console.log(`parts: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
