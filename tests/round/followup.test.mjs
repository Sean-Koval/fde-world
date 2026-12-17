// Follow-ups: "elaborate on that" is about the stakeholder's own last answer, never a question back about
// their own word; and the log marks which question turned up each finding. Usage: node tests/round/followup.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scriptedRef, refText, elaborateRef, isElaboration } from '../../game/src/core/referee.js';
import { newRound, discoveries } from '../../game/src/core/round-state.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'game/src/data/scenarios.json'), 'utf8'));
let fails = 0;
const check = (ok, msg) => { if (!ok) { fails++; console.log('FAIL ' + msg); } else console.log('ok   ' + msg); };
function ask(sc, R, who, q) {
  R.budget--;
  const ref = elaborateRef(sc, R, q, who) || scriptedRef(sc, R, q, who), a = refText(sc, R, ref, who), i = R.log.length;
  R.log.push({ i, to: who, q, a, hits: ref.hits, kind: ref.kind, id: ref.id, redirect: ref.redirect });
  ref.hits.filter(h => !R.found.includes(h)).forEach(h => R.found.push(h));
  return { ref, a };
}

// Sean's example: Tom hints at "decisions", the player asks him to elaborate.
const sc = data.scenarios.find(s => s.id === 'fs-onboard-01');
let R = newRound(sc);
const r1 = ask(sc, R, 'tom', 'what compliance requirements do we need to capture in our online form');
check(r1.ref.kind === 'partial' && r1.ref.id === 'F2', `Tom hints at decisions (${r1.ref.kind} ${r1.ref.id || ''})`);
const r2 = ask(sc, R, 'tom', 'elaborate on what you mean by that');
check(r2.ref.kind === 'fact' && r2.ref.id === 'F2', `asking him to elaborate gets the decision itself (${r2.ref.kind} ${r2.ref.id || ''}): "${r2.a}"`);
check(!/what you mean|which part do you mean/i.test(r2.a), 'Tom never asks what the player meant by his own word');
const r3 = ask(sc, R, 'tom', 'can you say more about that?');
check(r3.ref.kind === 'follow' && r3.ref.id === 'F2', `a second follow-up gets the detail behind it (${r3.ref.kind})`);
const r4 = ask(sc, R, 'tom', 'tell me more');
check(r4.ref.kind === 'elab' && !/what you mean/i.test(r4.a), `a third gets an honest "that's all I have": "${r4.a}"`);
const d = discoveries(sc, R);
check(!d[0] && d[1] && d[1][0].id === 'F2' && d[2] && d[2][0].id === 'F2+' && !d[3], `log tags the questions that found something (${JSON.stringify(Object.keys(d))})`);
check(d[1][0].kind === 'finding' && d[1][0].topic.length > 3 && d[2][0].kind === 'follow-up', `tags name what was found ("${d[1][0].topic}", "${d[2][0].topic}")`);

// Phrases
for (const q of ['elaborate on what you mean by that', 'what do you mean by decision?', 'how so?', 'can you give me an example?', 'go on', 'could you expand on that point?'])
  check(isElaboration(q), `follow-up phrase: "${q}"`);
for (const q of ['explain how decisions are made today', 'can you explain the review process?', 'tell me more about the exam finding', 'what do you do all day?'])
  check(!isElaboration(q), `ordinary question: "${q}"`);

// Every scenario: elaborating right after any hint never comes back as a generic non-answer.
let n = 0, bad = [];
for (const s of data.scenarios) for (const f of s.facts.filter(f => f.partial)) {
  const R2 = newRound(s);
  const first = ask(s, R2, f.holder, 'Can you tell me about ' + f.partial.triggers[0] + '?');
  if (first.ref.kind !== 'partial') continue;
  const e = ask(s, R2, f.holder, 'What do you mean by that?'); n++;
  if (!['fact', 'elab'].includes(e.ref.kind) || /which part do you mean|narrow it down/i.test(e.a)) bad.push(`${s.id} ${f.id}: ${e.ref.kind}`);
}
check(n > 10 && !bad.length, `${n} hints followed up across all scenarios, none answered with a generic non-answer${bad.length ? ': ' + bad.slice(0, 4).join('; ') : ''}`);
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
