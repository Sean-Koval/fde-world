// The flow map: the design card's flow split into steps, each read as rules, a model or a person's.
//   1. Splitting: lines, numbers, arrows, semicolons and sentences; model-choice lines ("Small model for triage") aside.
//   2. Who does what, on plain wording and on every scenario's answer-key steps.
//   3. Notes: a model step that acts alone, no person anywhere, nothing left to rules; every 4's design stays quiet
//      about acting alone. Your own label always wins.
//   4. It never touches the score.
// Usage: node tests/round/flowmap.test.mjs [-v]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { flowMap, flowSteps, flowNotes, flowCompare, whoDoes, isPick, WHO, WHO_ORDER, MAX_STEPS } from '../../game/src/core/flowmap.js';
import { playStrong } from './core-sim.test.mjs';
import { score } from '../../game/src/core/scoring.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(fs.readFileSync(path.join(here, '../../game/src/data/scenarios.json'), 'utf8'));
const V = process.argv.includes('-v');
let pass = 0, fail = 0;
const check = (c, m) => { if (c) { pass++; if (V) console.log('  ok  ' + m); } else { fail++; console.log('  FAIL ' + m); } };
const eq = (a, b, m) => check(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)}`);

// 1. splitting
eq(flowSteps(''), [], 'empty'); eq(flowSteps(null), [], 'null'); eq(flowSteps(' \n . \n 12'), [], 'nothing readable');
for (const t of ['classify the email\nlook up the claim\nadjuster sends', '1. classify the email 2. look up the claim 3. adjuster sends',
  'classify the email -> look up the claim → adjuster sends', 'classify the email; look up the claim; adjuster sends',
  'Classify the email. Look up the claim. Adjuster sends.', '- classify the email\n- then look up the claim\n- adjuster sends'])
  eq(flowSteps(t), ['Classify the email', 'Look up the claim', 'Adjuster sends'], 'splits ' + JSON.stringify(t.slice(0, 30)));
eq(flowSteps('Hold for 2.5 hours, e.g. overnight').length, 1, 'a decimal or an abbreviation is not a break');
for (const t of ['Small model for triage', 'No model for the look-up', 'Mid model to draft', 'Large model only for messy cases']) check(isPick(t), 'a model choice: ' + t);
for (const t of ['Small model classifies each email', 'Model drafts a reply for the agent', 'A mid model reads the note']) check(!isPick(t), 'a step: ' + t);
const long = flowMap(Array.from({ length: 14 }, (_, k) => 'Step number ' + 'abcdefghijklmn'[k]).join('\n'));
check(long.steps.length === MAX_STEPS && long.more === 14 - MAX_STEPS, 'a long flow is cut, and says by how much');

// 2. who does what
const T = { rules: ['Look up the order in the database', 'Status answers come from an order look-up and a template', 'Validation rules check every field', 'Recall rules check brand, model and keywords first', 'Nightly job loads new claims',
  'Templated notice by email', 'Save the result to the audit log', 'Rules compare the fields with the list'],
model: ['Classify each email', 'LLM extracts the invoice fields', 'Claude drafts a reply', 'Small model plus keyword rules', 'Summarize the thread', 'Vision model reads the photo'],
person: ['Nurse confirms', 'A licensed broker approves every code', 'Low confidence goes to a specialist', 'Agent edits and sends the reply', 'Human review of the top 50', 'Bank changes go straight to a person'] };
for (const w of WHO_ORDER) for (const t of T[w]) check(whoDoes(t) === w, `${w}: ${t} (${whoDoes(t)})`);
let quiet = 0;
for (const sc of data.scenarios) {
  const m = flowMap(sc.answer_key.design.steps.join('\n')), n = flowNotes(m);
  check(m.steps.length >= sc.answer_key.design.steps.length && !m.more, `${sc.id}: every key step is drawn (${m.steps.length}/${sc.answer_key.design.steps.length})`);
  check(m.steps.every(s => WHO[s.who]) && m.count.rules + m.count.model + m.count.person === m.steps.length, `${sc.id}: every step has someone`);
  check(m.count.model > 0 && m.count.rules + m.count.person > 0, `${sc.id}: a 4 splits the work`);
  check(!n.some(x => /acts on its own|plain rules/.test(x)), `${sc.id}: a 4's design draws no warning: ${n.join(' | ')}`);
  if (!n.length) quiet++;
}
check(quiet >= data.scenarios.length - 1, `a 4's design is quiet on ${quiet}/${data.scenarios.length}`);

// 3. notes and labels
const risky = 'Model reads the claim\nModel approves the payment\nLog it to the audit trail';
check(/acts on its own/.test(flowNotes(flowMap(risky))[0]), 'a model step that approves alone is called out');
// Drafting a message and sending it can be two verbs in the same step.
for (const [step, acts, warns] of [
  ['Model drafts and sends the email', true, true],
  ['Model drafts the email and sends it', true, true],
  ['Model drafts a reply, then sends it', true, true],
  ['LLM will draft and automatically send a reply', true, true],
  ['Model drafts the email', false, false],
  ['Model drafts a reply for an agent to send', false, false],
  ['Model drafts a reply for an agent to edit and send', false, false],
  ['Model drafts and the agent sends the email', false, false],
  ['Model drafts a reply and an agent reviews and sends it', false, false],
  ['Model drafts an email for a support agent to review and send', false, false],
  ['Model drafts and sends after reviewer approval', true, false],
  ['Model drafts but does not send', false, false],
  ['Model does not draft and send the email', false, false],
  ['Model drafts without sending the email', false, false],
]) {
  const m = flowMap(`Rules look up the order\n${step}\nAgent handles exceptions`);
  eq([m.steps[1].who, m.steps[1].acts, flowNotes(m).some(x => /acts on its own/.test(x))], ['model', acts, warns], step);
}
check(!flowNotes(flowMap('Model drafts the decision\nAdjuster reviews it\nModel sends the email')).some(x => /acts on its own/.test(x)), 'a person before it settles it');
check(flowNotes(flowMap('Inspector scans the label\nModel refunds the customer when the policy allows it\nAgent replies')).some(x => /acts on its own/.test(x)), 'a person earlier who checks nothing does not settle it');
check(flowNotes(flowMap('Classify the ticket\nDraft a reply\nSummarize the case')).some(x => /plain rules/.test(x)), 'all model: asks for a rule or look-up');
check(flowNotes(flowMap('Look up the order\nFill the template')).some(x => /person/.test(x)), 'no person: asks who decides');
eq(flowNotes(flowMap('Classify the ticket')), [], 'one step says nothing');
const own = flowMap(risky, { 'Model approves the payment': 'person' });
check(own.steps[1].who === 'person' && own.steps[1].own && own.steps[1].guess === 'model' && !flowNotes(own).some(x => /acts on its own/.test(x)), 'your own label wins, and clears the note');
check(flowMap(risky, { 'Model approves the payment': 'nobody' }).steps[1].who === 'model', 'an unknown label is ignored');
check(/^You gave 1 to rules or code, 2 to a model\. A 4 gives /.test(flowCompare(flowMap(risky), flowMap('Rules sort\nNurse confirms'))), 'the debrief line compares the split');
eq(flowCompare(flowMap(''), flowMap(risky)), '', 'no flow, no line');

// 4. never scored
for (const sc of data.scenarios.slice(0, 6)) {
  const a = playStrong(sc), b = playStrong(sc); b.flowTags = Object.fromEntries(flowSteps(b.design.flow).map(t => [t, 'model']));
  eq(score(sc, b).out, score(sc, a).out, `${sc.id}: labels leave the score alone`);
}
console.log(`flowmap: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
