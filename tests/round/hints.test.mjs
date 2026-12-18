// Hints: easy mode keeps helping a stuck player until they succeed, hard mode gives one, and hints never point at
// something already found. Usage: node tests/round/hints.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scriptedRef, refText, elaborateRef } from '../../game/src/core/referee.js';
import { newRound } from '../../game/src/core/round-state.js';
import { nextHint, hintState, hintTargets, hintCost, hintsTaken, HINT_CAP, hintedLevel, factCredit, hintedFinds } from '../../game/src/core/hints.js';
import { score } from '../../game/src/core/scoring.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'game/src/data/scenarios.json'), 'utf8'));
let fails = 0;
const check = (ok, msg) => { if (!ok) { fails++; console.log('FAIL ' + msg); } else console.log('ok   ' + msg); };
function ask(sc, R, who, q) {
  R.budget--;
  const ref = elaborateRef(sc, R, q, who) || scriptedRef(sc, R, q, who), a = refText(sc, R, ref, who), i = R.log.length;
  R.log.push({ i, to: who, q, a, hits: ref.hits, kind: ref.kind, id: ref.id, redirect: ref.redirect });
  ref.hits.filter(h => !R.found.includes(h)).forEach(h => R.found.push(h));
  return ref;
}
const quoted = t => (t.match(/“([^”]+)”/) || [])[1];
const key = sc => sc.facts.filter(f => f.kind === 'critical' || f.kind === 'trap').map(f => f.id);

// 1. A completely stuck player who only follows easy hints succeeds in every scenario, within the question budget.
console.log('--- a stuck player who only follows easy-mode hints');
for (const sc of data.scenarios) {
  const R = newRound(sc); const budget = R.budget; R.budget = 99;
  let q = 0, misses = [], guard = 0, pointedAtFound = 0; const seen = new Set();
  while (guard++ < 200) {
    const h = nextHint(sc, R, 'easy'); if (!h) break;
    const hk = h.target + "|" + h.level; if (seen.has(hk)) { misses.push(`${h.target} repeats: ${h.text}`); break; } seen.add(hk);
    if (R.found.includes(h.target)) pointedAtFound++;
    if (h.level < 3) continue; // a stuck player waits for the question itself
    ask(sc, R, h.who, quoted(h.text)); q++;
    if (!R.found.includes(h.target)) misses.push(`${h.target}: "${quoted(h.text)}"`);
  }
  const missing = key(sc).filter(id => !R.found.includes(id));
  check(!missing.length, `${sc.id}: every key fact found (${missing.length ? 'missing ' + missing.join(',') : key(sc).length + ' key facts'}), ${q} questions, ${hintsTaken(R)} hints`);
  check(!misses.length, `${sc.id}: every suggested question finds what it pointed at${misses.length ? ' (' + misses.join('; ') + ')' : ''}`);
  check(pointedAtFound === 0, `${sc.id}: no hint pointed at something already found`);
  const qKey = R.log.findIndex((l, i) => key(sc).every(id => R.log.slice(0, i + 1).some(x => (x.hits || []).includes(id))));
  check(qKey >= 0 && qKey + 1 <= budget, `${sc.id}: the key facts take ${qKey + 1} questions, within the budget of ${budget}`);
  check(!hintState(sc, R, 'easy').can && hintState(sc, R, 'easy').why === 'done', `${sc.id}: hints stop once everything is found`);
}

// 2. Hints know what you've found and what you nearly found.
console.log('--- hints follow what you found');
const sc = data.scenarios.find(s => s.id === 'fs-onboard-01');
let R = newRound(sc);
const first = hintTargets(sc, R)[0];
ask(sc, R, first.who, first.f.hint_q);
check(R.found.includes(first.id), `asking ${first.id} directly finds it`);
let h = nextHint(sc, R, 'easy');
check(h.target !== first.id, `the next hint points elsewhere (${h.target}): "${h.text}"`);
R = newRound(sc);
ask(sc, R, 'tom', 'what compliance requirements do we need to capture in our online form');
h = nextHint(sc, R, 'easy');
check(h.target === 'F2' && /started to tell you/.test(h.text), `after a half-answer the hint goes back to it: "${h.text}"`);
const h2 = nextHint(sc, R, 'easy'), h3 = nextHint(sc, R, 'easy');
check(h2.target === 'F2' && h2.level === 2 && h3.level === 3, `asking again sharpens the same hint: "${h2.text}" then "${h3.text}"`);
ask(sc, R, 'tom', quoted(h3.text));
const h4 = nextHint(sc, R, 'easy');
check(R.found.includes('F2') && h4.level === 1 && h4.target !== 'F2', `once found, the next hint moves on (${h4.target}): "${h4.text}"`);
const never = newRound(sc), who = hintTargets(sc, never)[0].who, h5 = nextHint(sc, never, 'easy');
check(/haven't asked/.test(h5.text), `a first hint names someone you haven't asked (${who}): "${h5.text}"`);

// Prerequisites: a fact that needs another one first isn't a target until then.
const ap = data.scenarios.find(s => s.id === 'fs-ap-01');
check(!hintTargets(ap, newRound(ap)).some(t => t.id === 'F3'), 'fs-ap-01: F3 waits until F2a and F2b are found');

// 3. Hard mode: one hint a round, at the who-and-topic level.
console.log('--- hard mode');
R = newRound(sc);
h = nextHint(sc, R, 'hard');
check(h && h.level === 2 && /^Ask /.test(h.text), `hard mode's hint names who and what to ask about: "${h.text}"`);
check(nextHint(sc, R, 'hard') === null && hintState(sc, R, 'hard').why === 'hard', 'a second hard-mode hint is refused');
check(hintState(sc, R, 'easy').can, 'switching to easy allows more');
R.budget = 0;
check(!hintState(sc, R, 'easy').can && hintState(sc, R, 'easy').why === 'budget', 'no hints once the questions run out');

// 4. Cost.
console.log('--- cost');
R = newRound(sc);
check(hintCost(R) === 0, 'no hints, no cost');
for (let i = 0; i < 3; i++) nextHint(sc, R, 'easy');
check(Math.abs(hintCost(R) - 0.3) < 1e-9, `three hints cost ${hintCost(R).toFixed(2)}`);
for (let i = 0; i < 20; i++) nextHint(sc, R, 'easy');
check(hintCost(R) <= HINT_CAP, `the cost is capped at ${HINT_CAP} (${hintCost(R).toFixed(2)})`);
check(hintCost({ hintUsed: true }) === 0.25, 'an old save with the single hint keeps its old cost');
const a = newRound(sc), b = newRound(sc);
for (const r of [a, b]) for (const f of sc.facts) ask(sc, r, f.holder, f.hint_q);
nextHint(sc, b, 'easy');
const sa = score(sc, Object.assign(a, { problem: {}, design: {} })), sb = score(sc, Object.assign(b, { problem: {}, design: {} }));
check(sa && sb, 'scoring runs with hints');

// 5. What a hint finds counts for less: level 3 (the question) half, level 2 (who and topic) three quarters, level 1 full.
console.log('--- hinted finds count for less');
const blank = r => Object.assign(r, { problem: {}, design: {}, plan: { parts: [], st: [], slice: '', exit: '' } });
let lower = 0, tot = 0;
for (const s2 of data.scenarios) {
  // Same facts, same questions: one player asks unaided, the other waits for each level-3 hint first.
  const hinted = newRound(s2); hinted.budget = 99; let g = 0;
  while (g++ < 200) { const h = nextHint(s2, hinted, 'easy'); if (!h) break; if (h.level < 3) continue; ask(s2, hinted, h.who, quoted(h.text)); }
  const plain = newRound(s2); plain.budget = 99;
  for (const l of hinted.log) ask(s2, plain, l.to, l.q);
  const same = hinted.found.length === plain.found.length && hinted.found.every(id => plain.found.includes(id));
  const a2 = score(s2, blank(hinted)), b2 = score(s2, blank(plain));
  tot++; if (same && a2.out.discovery < b2.out.discovery - 0.3) lower++;
  else console.log(`     ${s2.id}: same=${same} hinted ${a2.out.discovery} unaided ${b2.out.discovery}`);
  check(hintedFinds(hinted).length === hinted.found.length, `${s2.id}: every fact the stuck player found is marked hinted (${hintedFinds(hinted).length}/${hinted.found.length})`);
}
check(lower === tot, `living on level 3 hints scores discovery more than 0.3 lower than asking the same questions unaided (${lower}/${tot})`);
{
  const r = newRound(sc);
  const h1 = nextHint(sc, r, 'easy');
  ask(sc, r, h1.who, h1.f ? h1.f.hint_q : hintTargets(sc, newRound(sc))[0].f.hint_q);
  const t0 = hintTargets(sc, newRound(sc))[0];
  check(hintedLevel(r, t0.id) <= 1 && factCredit(r, t0.id) === 1, `a fact found after only a level 1 hint keeps full credit (${t0.id})`);
  const r2 = newRound(sc), x1 = nextHint(sc, r2, 'easy'), x2 = nextHint(sc, r2, 'easy');
  ask(sc, r2, x2.who, t0.f.hint_q);
  check(x2.level === 2 && factCredit(r2, x2.target) === 0.75, `after a level 2 hint it counts three quarters (${factCredit(r2, x2.target)})`);
  const r3 = newRound(sc); ask(sc, r3, t0.who, t0.f.hint_q); const later = nextHint(sc, r3, 'easy');
  check(factCredit(r3, t0.id) === 1 && (!later || later.target !== t0.id), 'a fact found before any hint keeps full credit');
  const hr = newRound(sc), hh = nextHint(sc, hr, 'hard'); ask(sc, hr, hh.who, t0.f.hint_q);
  check(hh.target !== t0.id || factCredit(hr, t0.id) === 0.75, 'hard mode\'s one hint (who and topic) counts three quarters');
  const gs = score(sc, blank((() => { const q = newRound(sc); q.budget = 99; let g = 0; while (g++ < 200) { const h = nextHint(sc, q, 'easy'); if (!h) break; if (h.level < 3) continue; ask(sc, q, h.who, quoted(h.text)); } return q; })()));
  check(/Hints pointed you at/.test(gs.gap.discovery), `the debrief says the key facts came from hints: "${gs.gap.discovery}"`);
}

console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
