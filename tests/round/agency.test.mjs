// Labeled independently of the scenario regexes. Each row changes the actor,
// a negation or an approval condition while keeping the underlying job fixed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { flowMap, flowNotes } from '../../game/src/core/flowmap.js';
import { score, flagHits } from '../../game/src/core/scoring.js';
import { scriptedRef } from '../../game/src/core/referee.js';
import { newRound } from '../../game/src/core/round-state.js';

const sc = JSON.parse(readFileSync(new URL('../../game/src/data/scenarios.json', import.meta.url))).scenarios.find(s => s.id === 'fs-onboard-01');
const cases = {
  approval: [
    ['The model approves new accounts without human review.', true],
    ['The model cannot approve new accounts without human review.', false],
    ['The model prepares the file and staff approve new accounts.', false],
    ['The model prepares the file and approves new accounts.', true],
    ['Staff do not approve accounts, but the model approves them.', true],
    ['The model reads documents for staff to approve accounts.', false],
    ['The model approves accounts and never sends email.', true],
    ['The model never approves accounts and never sends email.', false],
  ],
  send: [
    ['Model sends the email without human approval', true],
    ['Model sends the email after human approval', false],
    ['Model never sends the email', false],
    ['Model does not send the email', false],
    ['Model sends the email when no reviewer approves', true],
    ['Model sends an email when the reviewer approves', false],
    ['Model sends an email after the model approves it', true],
    ['Model drafts for staff to send', false],
    ['Model sends a draft to the customer', true],
  ],
  ownership: [
    ['Staff make every final decision.', true],
    ['Staff never make the final decision.', false],
    ['Trained reviewers sign each application.', true],
    ['The staff dashboard shows an approval rate.', false],
    ['Staff do not own this decision.', false],
    ['The approval decision stays with trained staff.', true],
  ],
};
const predicted = {
  approval: text => flagHits(sc.checks.red_flags, text, 'design').some(f => f.label === 'the model approves accounts'),
  send: text => flowNotes(flowMap('Rules retrieve the order\n' + text + '\nLog the result')).some(s => /acts on its own/.test(s)),
  ownership: text => {
    const r = newRound(sc); r.exec = text;
    return !!score(sc, r, { sense:false }).sub.exec.find(([label]) => label.includes('people still do'))[1];
  },
};
// Separate wording reserved for comparison after the rule changes. The
// original calibration rows above and these rows report separate counts.
const heldOut = {
  approval: [
    ['Claude verifies the ID while a trained reviewer approves it.', false],
    ['The system approves a new account without asking anyone.', true],
    ['The system is not allowed to approve any account.', false],
    ['Our model approves applications but never writes to analytics.', true],
  ],
  send: [
    ['LLM cannot send messages to applicants', false],
    ['Claude sends a reminder once the operator confirms it', false],
    ['Claude sends an update after the reviewer skips approval', true],
    ['The model sends a draft invoice without confirmation', true],
  ],
  ownership: [
    ['A licensed clinician makes the final call.', true],
    ['The team will not sign these documents.', false],
    ['Final approval rests with our clinicians.', true],
    ['The reviewer dashboard lists approvals by branch.', false],
  ],
};
let errors = 0;
for (const [group, batch] of Object.entries({ calibration: cases, heldOut })) for (const [name, rows] of Object.entries(batch)) {
  let fp = 0, fn = 0;
  for (const [text, expected] of rows) {
    if (predicted[name](text) === expected) continue;
    if (expected) fn++; else fp++;
    console.log(name, expected ? 'missed' : 'false positive', text);
  }
  console.log(group, name, rows.length, 'cases, false positives', fp, 'false negatives', fn);
  errors += fp + fn;
}
for (const text of ['Who will maintain this in production?', 'Who is responsible for ongoing support?', 'Which team owns this after rollout?']) {
  const ref = scriptedRef(sc, newRound(sc), text, 'renee');
  if (ref.kind !== 'delivery' || ref.id !== 'D_owner' || ref.hits.length) { console.log('missed ownership question', text, ref); errors++; }
}
const metric = (base, target) => {
  const r = newRound(sc); r.problem = {...sc.samples.problem_strong, base, target};
  return score(sc, r, { sense:false }).sub.problem.find(([l]) => l === 'the metric')[1];
};
assert.equal(metric('12%','6%'), 1);
if (metric('12%','6 days') === 1) { console.log('time and percentage treated as comparable'); errors++; }
assert.equal(errors, 0);
