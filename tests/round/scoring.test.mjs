// Unit checks for scoring fixes: the executive's own question, no praise under 3, red-flag scope, cost parsing.
// Usage: node tests/round/scoring.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { score, blend, execAnswer, execQuestion, flagHits, partLabel } from '../../game/src/core/scoring.js';
import { money, jargonIn, hasNumber } from '../../game/src/core/text.js';
import { playStrong } from './core-sim.test.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'game/src/data/scenarios.json'), 'utf8'));
const byId = id => data.scenarios.find(s => s.id === id);
let fails = 0, n = 0;
const ok = (cond, msg) => { n++; if (!cond) { fails++; console.log('FAIL', msg); } };

/* 1. The executive's explain-back has to answer the executive's question */
for (const sc of data.scenarios) {
  ok((sc.executive.answer_kw || []).length > 0 && sc.executive.answer_what, `${sc.id}: executive has answer_kw and answer_what`);
  const a = execAnswer(sc, sc.samples.exec);
  ok(a && a.all, `${sc.id}: the answer key's explanation answers the question (${a && a.got}/${a && a.of})`);
  ok(!execAnswer(sc, 'We deploy an agentic LLM pipeline with RAG and evals over your API endpoints to automate everything.').all, `${sc.id}: the weak explanation does not`);
}
{
  const sc = byId('hc-priorauth-01');
  ok(execAnswer(sc, 'It frees about twenty nurses of review time, and nurses still make every call.').all, 'spelled-out number counts');
  ok(execAnswer(sc, 'It frees about 20 nurses of review time.').all, 'digits count');
  ok(!execAnswer(sc, 'Your people still approve every decision, and we start with one small slice in the first month.').all, 'generic answer does not say how many nurses');
  ok(hasNumber('four in ten') && hasNumber('half of them') && hasNumber('a third') && !hasNumber('no figures at all'), 'number words');
  // Scored: a generic answer loses a real share against one that answers, and the gap quotes the question.
  const R = playStrong(sc), base = 'Your people still approve every decision. We start with one small slice in the first month, measure the wait weekly and aim to cut it from 10 days to 5, and it costs about $600 a month.';
  R.exec = base; const r1 = score(sc, R);
  R.exec = base.replace('Your people still approve every decision.', 'It frees about 20 nurses of review time, and your nurses still approve every decision.'); const r2 = score(sc, R);
  ok(r2.out.exec - r1.out.exec >= 1, `answering is worth a real share (${r1.out.exec} -> ${r2.out.exec})`);
  ok(/^Ellen asked: 'How many nurses does this save\?' Your answer didn't say how many nurses/.test(r1.gap.exec), 'gap quotes the question: ' + r1.gap.exec);
  ok(!/asked:/.test(r2.gap.exec), 'no question gap once answered');
}
{
  const sc = byId('legal-priv-01');
  ok(!jargonIn('You asked why you should trust a model with privileged documents. A lawyer checks every one.', [sc.executive.opener].join(' ')).includes('model'), "repeating the executive's word 'model' is not jargon");
  ok(jargonIn('We use RAG over embeddings in a vector store, with PHI under a BAA and a fine-tune of the LLM.').length >= 6, 'RAG, PHI, BAA, embeddings, vector, fine-tune, LLM are jargon');
  const R = playStrong(sc); R.exec = sc.samples.exec + ' The model is never the last word.';
  ok(!score(sc, R).gap.exec.startsWith('Too much jargon'), 'the executive\'s own word does not trip the jargon gap');
}
ok(execQuestion(byId('ins-service-01')) === 'I told the board 70%. What do I tell them now?', 'a short question keeps the sentence before it: ' + execQuestion(byId('ins-service-01')));
ok(execQuestion(byId('ins-uw-01')) === 'Why not just hire three more underwriters?', 'question only, not the remark after it');

/* 2. Never praise a dimension that scored under 3 */
{
  const sc = byId('fs-wealth-01'), R = playStrong(sc);
  R.exec = 'Last time the slow part was compliance; this time its rules run before a draft reaches review, so 2 days instead of 4.'; // answers, but short, no people
  const s = score(sc, R), r = blend(s, null);
  ok(r.fin.exec < 3, `short answer scores under 3 (${r.fin.exec})`);
  ok(!/^Clear and short/.test(r.gap.exec) && /^You scored [\d.]+\. The weakest part was .+\.$/.test(r.gap.exec), 'no praise under 3: ' + r.gap.exec);
  const praised = blend({ ...s, out: { ...s.out, design: 2.5 }, gap: { ...s.gap, design: 'Strong design.' } }, null);
  ok(/^You scored 2\.5\. The weakest part was /.test(praised.gap.design), 'design praise replaced: ' + praised.gap.design);
  const judged = blend({ ...s, out: { ...s.out, design: 2.5 }, gap: { ...s.gap, design: 'Strong design.' } }, { scores: { design: 2 }, gaps: { design: 'Claude says the cost is off.' } });
  ok(judged.gap.design === 'Claude says the cost is off.', "Claude's own gap is kept");
  const high = blend(score(sc, playStrong(sc)), null);
  ok(Object.keys(high.fin).every(k => high.fin[k] < 3 ? !/^(Strong|Solid|Good|Clear|A plan)/.test(high.gap[k]) : true), 'strong round: no praise on a sub-3 dimension');
}

/* 3. Plan feedback names the missing parts by short labels */
{
  ok(partLabel('Bank-change requests to a human call-back workflow') === 'bank-change requests', partLabel('Bank-change requests to a human call-back workflow'));
  ok(partLabel('Triage by request type and sender authority') === 'triage by request type', partLabel('Triage by request type and sender authority'));
  const sc = byId('fs-ap-01'), R = playStrong(sc);
  R.plan.parts = ['Inbox triage of every incoming document', 'Read invoices', '', '', '']; R.plan.st = ['Now', 'Now', 'Now', 'Now', 'Now']; R.plan.slice = 'One plant: a clerk enters each one and a different person approves it';
  const g = score(sc, R).gap.plan;
  ok(/^Your plan has no part for: .*three-way match/.test(g) && !/compare/i.test(g), 'plan gap lists missing parts: ' + g);
}

/* 4. Red-flag scope */
{
  const flags = [{ label: 'model pays', re: '\\b(model|system)\\b[^.]{0,40}\\b(pays?|approves?)\\b', scope: 'all' }, { label: 'no consent check', re: '^(?![\\s\\S]*(?:consent))', scope: 'design', absent: true }];
  ok(flagHits(flags, 'The model pays small claims.', 'design').length === 2, 'a plain sentence raises the flag (and the absent check)');
  ok(flagHits(flags, 'The model never pays anything. Payments wait for legal; the system approves nothing.', 'design').every(f => f.label !== 'model pays'), 'negated sentences do not raise it');
  ok(flagHits(flags, 'Consent is checked first. The model never pays.', 'design').length === 0, 'absent check still sees the whole text');
  const sc = byId('fs-ap-01'), R = playStrong(sc);
  const base = score(sc, R).flags.length;
  R.plan.parts[4] = 'The system pays approved invoices automatically'; R.plan.st[4] = 'Later';
  ok(score(sc, R).flags.length === base, 'a Later part does not raise a plan red flag');
  R.plan.st[4] = 'Blocked';
  ok(score(sc, R).flags.length === base, 'a Blocked part does not raise a plan red flag');
  R.plan.st[4] = 'Now';
  ok(score(sc, R).flags.length > base, 'the same part marked Now does');
  const R2 = playStrong(sc); R2.design.safety += ' The system pays invoices under $500 on its own.';
  ok(score(sc, R2).flags.length > base, 'a design that does it is still flagged');
}

/* 6. Cost: prefer the total, not the first dollar amount */
ok(money('roughly $350 input plus $290 output, about $640 a month') === 640, 'breakdown before the total');
ok(money('$0.01 per call x 60,000 calls = $600/mo') === 600, 'per-call price before the monthly total');
ok(money('$12 prompts, $300 output, $1,200 total') === 1200, 'total');
ok(money('about $7,680 a year') === 640, 'a yearly figure becomes monthly');
ok(money('saves $48,000 a year; costs $95 a month') === 95, 'monthly beats yearly');
ok(money('$5 for small ones and $40 for big ones') === 40, 'otherwise the largest');
ok(money('no price given') === null, 'none');
{
  const sc = byId('ins-claims-00'), R = playStrong(sc);
  R.design.cost = 'Input about $0.003 per 1k tokens, $0.015 per 1k out; roughly $350 input plus $290 output, about $640 a month, mostly input.';
  const s = score(sc, R);
  ok(!/cost math/.test(s.gap.design) && s.sub.design.find(p => p[0] === 'the cost math')[1] >= 0.8, 'cost with a breakdown first scores as right');
}

console.log(`scoring: ${n - fails}/${n} ok`);
if (fails) process.exit(1);
