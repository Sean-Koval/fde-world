// Model calls per round, and the case for each cut:
//  - the referee asks a model only when the scripted referee isn't sure (gatedRef), and the scripted referee is
//    right when it is sure: on held-out natural questions (keywords chosen without them), a named fact is the
//    labeled fact at least 95% of the time and no generic starter question earns a fact
//  - a whole round (every scenario, strong and weak play) needs at most 1.2 model calls per question
//   node tests/server/efficiency.test.mjs
import { execFileSync, execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { loadScenarios } from '../../server/lib/rounds.mjs';
import { newRound } from '../../game/src/core/round-state.js';
import { gatedRef, scriptedRef } from '../../game/src/core/referee.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
let failed = false;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed = true; };

const S = loadScenarios();
let modelCalls = 0;
const model = { json: async () => { modelCalls++; return { earn: null, broad: false, pitch: false, redirect: null }; } };
const sc = S.get('ins-claims-00'), R = newRound(sc, { mode: 'scripted' });
const f = sc.facts.find(x => x.hint_q);
const r1 = await gatedRef(model, sc, R, f.hint_q, f.holder);
check(r1.kind === 'fact' && r1.by === 'script' && modelCalls === 0, 'a question the keywords match costs no model call');
const r2 = await gatedRef(model, sc, R, 'What are your goals?', sc.cast[0].id);
check((r2.kind === 'broad' || r2.kind === 'aside') && !r2.hits.length && r2.by === 'script' && modelCalls === 0, 'a generic starter question costs no model call');
const rI = await gatedRef(model, sc, R, 'What do you do here?', sc.cast[0].id);
check(rI.kind === 'aside' && rI.by === 'script' && modelCalls === 0, 'nor does an introduction');
const r3 = await gatedRef(model, sc, R, 'Hmm, the thing with the stuff from earlier, how does that go for you?', sc.cast[0].id);
check(r3.by === 'model' && modelCalls === 1, `a question the keywords don't settle goes to the model (scripted said ${scriptedRef(sc, R, 'Hmm, the thing with the stuff from earlier, how does that go for you?', sc.cast[0].id).kind})`);
const r4 = await gatedRef(model, sc, R, 'Denials why?', sc.cast[0].id);
check(r4.by === 'model' && modelCalls === 2, 'a short question that is broad only for being short goes to the model');

// Held-out precision of the scripted referee when it is sure (Python mirror of the referee, as the compiler checks it).
let py = 'python3';
try { execSync('python3 -c "import yaml"', { stdio: 'ignore' }); } catch (e) { py = null; }
if (py) {
  const h = JSON.parse(execFileSync(py, [path.join(ROOT, 'tools/perf/gate_heldout.py')], { cwd: ROOT, encoding: 'utf8' }));
  const k = h.by_scripted_kind, fact = k.fact || { n: 0, right: 0 }, fol = k.follow || { n: 0, right: 0 }, br = k.broad || { n: 0, right: 0, wrong_were: {} };
  const prec = (fact.right + fol.right) / Math.max(1, fact.n + fol.n);
  check(prec >= 0.95, `held out: a fact the scripted referee names is the labeled one ${(100 * prec).toFixed(1)}% of the time (${fact.right + fol.right} of ${fact.n + fol.n})`);
  check(br.n > 400 && !Object.keys(br.wrong_were || {}).length, `held out: ${br.n} broad calls, none on a question that earns a fact`);
  console.log(`     held out: ${fact.n + fol.n + br.n} of ${h.questions} questions settled without a model (the rest go to it)`);
} else console.log('skip held-out precision (python3 with PyYAML not found)');

const cost = JSON.parse(execFileSync(process.execPath, [path.join(ROOT, 'tools/perf/round_cost.mjs'), '--json'], { cwd: ROOT, encoding: 'utf8' }));
check(cost.calls_per_question <= 1.2, `model calls per question ${cost.calls_per_question} (was 2.0)`);
check(cost.by_role.referee.calls < 1.5, `referee calls per round ${cost.by_role.referee.calls} (was one per question)`);
console.log('     ' + JSON.stringify(cost));

console.log(failed ? '\nefficiency tests FAILED' : '\nefficiency tests passed');
process.exit(failed ? 1 : 0);
