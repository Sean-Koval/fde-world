// Runs tools/compile_scenarios.py's validation cases through the JS referee (game/src/core/referee.js) and checks
// the generated samples against the generated checks. Usage: node tests/round/validate.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scriptedRef, keywordOnlyRef, refText, isRecap, isFree } from '../../game/src/core/referee.js';
import { score, blend } from '../../game/src/core/scoring.js';
import { newRound, designText } from '../../game/src/core/round-state.js';
import { test as rtest, isPitch, techProblem } from '../../game/src/core/text.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'game/src/data/scenarios.json'), 'utf8'));
const { cases, summary } = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/round/cases.json'), 'utf8'));
let bad = 0;
const rows = [];
for (const sc of data.scenarios) {
  const cs = cases[sc.id] || [];
  let pass = 0, full = 0, lost = 0;
  const ok = (r, c) => r.kind === c.want[0] && ((r.kind === 'redirect' ? r.redirect : (r.id ?? null)) === c.want[1] || c.want[0] === 'broad') || small(r, c);
  // "What does success look like?" may get a small answer of the person's own (YAML `knows`) instead of the general line.
  // Like the general line it earns nothing.
  const small = (r, c) => c.src === 'generic' && r.kind === 'aside' && /^K_/.test(r.id || '') && !r.hits.length
  // "Can you tell me about a normal day?" asks who they are: an introduction, free, is a fair answer to it.
    || c.want[0] === 'partial' && r.id === 'A_role' && /\bnormal day\?$/.test(c.q);
  for (const c of cs) {
    const R = newRound(sc); R.found = [...c.found];
    const k = ok(keywordOnlyRef(sc, R, c.q, c.who), c); if (k) pass++;
    const R2 = newRound(sc); R2.found = [...c.found];
    const f = ok(scriptedRef(sc, R2, c.q, c.who), c); if (f) full++; if (k && !f) lost++;
  }
  if (lost) { bad++; console.error(`${sc.id}: second chance lost ${lost} case(s) the keyword pass got right`); }
  const py = summary[sc.id];
  const same = py && py.pass === pass;
  if (!same) { bad++; }
  // strong samples must trip no red flag; generic starters must give broad answers
  const s = sc.samples, R = newRound(sc);
  R.design = Object.assign({}, s.design_strong);
  const pl = s.plan; const ptxt = [...pl.parts, pl.slice, pl.exit].join('. ');
  const strongFlags = (sc.checks.red_flags || []).filter(f => f.re && ((f.scope !== 'design' && rtest(f.re, ptxt)) || rtest(f.re, designText(R.design))));
  if (strongFlags.length) bad++;
  const generic = cs.filter(c => c.src === 'generic');
  const genOk = generic.every(c => { const R2 = newRound(sc); const r = scriptedRef(sc, R2, c.q, c.who); return r.kind === 'broad' || small(r, c); });
  if (!genOk) bad++;
  rows.push(`${sc.id.padEnd(16)} ${sc.quality.padEnd(5)} full ${full}/${cs.length}  js ${pass}/${cs.length} (${Math.round(100 * pass / Math.max(1, cs.length))}%)  py ${py ? py.pass : '?'}  ${same ? 'same' : 'DIFFERENT'}  strong-flags ${strongFlags.length}  generic ${genOk ? 'ok' : 'FAIL'}${py && py.heldout ? `  heldout ${py.heldout[0]}/${py.heldout[1]}` : ''}`);
}
console.log(rows.join('\n'));

// Pitch detection: a reason for asking inside a question is not a pitch.
const PITCH = [
  ['Do you keep past requests with the final decision, so we could build a test set?', false],
  ['Could you share a sample so that we can try it on a few real cases?', false],
  ['Do you have the logs, to see if we could use them for testing?', false],
  ['We could build an agent that reads every application.', true],
  ['So we could build a test set from your history, right?', true],
  ['What if we automate the intake step?', true],
  ['Can we just use an LLM for this?', false],
];
for (const [q, want] of PITCH) if (isPitch(q) !== want) { bad++; console.error(`isPitch(${JSON.stringify(q)}) should be ${want}`); }

// Second chance and recaps, on Larchmont (tier 2) and Halvorsen wealth (tier 4).
const scOf = id => data.scenarios.find(s => s.id === id);
const ask = (sc, found, who, q) => { const R = newRound(sc); R.found = [...found]; const r = scriptedRef(sc, R, q, who); return { r, R, text: refText(sc, R, r, who) }; };
const expect = (name, cond) => { if (!cond) { bad++; console.error(`second chance: ${name}`); } };
{
  const sc = scOf('fs-onboard-01'), f1 = sc.facts.find(f => f.id === 'F1'), f3 = sc.facts.find(f => f.id === 'F5');
  let x = ask(sc, ['F1'], 'renee', 'Why do online applications get stuck between upload and decision?');
  expect('a why question on a found fact gives its follow-up', x.r.kind === 'follow' && x.r.id === 'F1');
  x = ask(sc, ['F2'], 'tom', sc.facts.find(f => f.id === 'F2').hint_q);
  expect('the same question again repeats the fact while a follow-up is left', x.r.kind === 'fact' && !isRecap(sc, x.R, x.r) && x.text.endsWith(sc.facts.find(f => f.id === 'F2').say) && x.text !== sc.facts.find(f => f.id === 'F2').say);
  expect('and hearing it again costs no question', isFree(sc, x.R, x.r));
  x = ask(sc, ['F1', 'F1+'], 'renee', f1.hint_q);
  expect('a fact with nothing new left is a free recap', isRecap(sc, x.R, x.r) && x.text.endsWith(f1.say) && x.text !== f1.say);
  x = ask(sc, ['F5'], 'renee', f3.hint_q);
  expect('a fact with no follow-up is a free recap', isRecap(sc, x.R, x.r) && x.text.endsWith(f3.say) && x.text !== f3.say);
  x = ask(sc, [], 'renee', f3.hint_q);
  expect('a new fact is not a recap', x.r.kind === 'fact' && !isRecap(sc, x.R, x.r));
  x = ask(sc, [], 'renee', 'Which coffee machine brand does the break room on your floor use?');
  const open = sc.facts.filter(f => f.holder === 'renee' && f.kind !== 'trap').map(f => f.triggers.find(t => !/\d/.test(t)));
  expect('a specific question that earns nothing is not "broad" and nudges at tier 2', x.r.kind === 'vague' && x.r.specific && open.some(t => x.text.includes(t)));
  x = ask(sc, [], 'renee', 'And the weather?');
  expect('a very short question stays broad', x.r.kind === 'broad');
  x = ask(sc, [], 'renee', 'What is going on here?');
  expect('a generic starter stays broad', x.r.kind === 'broad');
}
{
  // A refunded recap does not count against discovery efficiency.
  const sc = scOf('fs-onboard-01'), f3 = sc.facts.find(f => f.id === 'F3');
  const R = newRound(sc); R.found = ['F3']; R.log = [{ i: 0, to: 'renee', q: f3.hint_q, a: f3.say, kind: 'fact', id: 'F3', hits: ['F3'] }];
  const before = score(sc, R).out.discovery;
  R.log.push({ i: 1, to: 'renee', q: f3.hint_q, a: `Like I said. ${f3.say}`, kind: 'fact', id: 'F3', hits: ['F3'], free: true });
  R.log.push({ i: 2, to: 'renee', q: f3.hint_q, a: `Like I said. ${f3.say}`, kind: 'fact', id: 'F3', hits: ['F3'], free: true });
  expect('free recaps leave the discovery score alone', score(sc, R).out.discovery === before);
}
{
  const sc = scOf('fs-wealth-01'), who = sc.cast[0].id;
  const x = ask(sc, [], who, 'Which coffee machine brand does the break room on your floor use?');
  expect('tier 3 and up answer a specific miss without naming a topic', x.r.kind === 'vague' && !sc.facts.some(f => f.triggers.some(t => x.text.toLowerCase().includes(t.toLowerCase()))));
}
// The strong sample problem statement must pass the game's own "leave the technology out" check, or a strong player
// filling it in is refused on the problem card.
for (const sc of data.scenarios) if (techProblem(sc.samples.problem_strong.problem)) { bad++; console.error(`${sc.id}: the strong sample problem statement names technology, so the problem card refuses it`); }
if (bad) { console.error(`validate: ${bad} problem(s)`); process.exit(1); }
console.log('validate: ok');
