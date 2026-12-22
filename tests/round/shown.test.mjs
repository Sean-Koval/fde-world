// What a player drew or set by hand counts in the grade, and the debrief never asks for something the board already shows.
// Usage: node tests/round/shown.test.mjs
import fs from 'node:fs';
import { score } from '../../game/src/core/scoring.js';
import { shownOn } from '../../game/src/core/shown.js';
import { cleanWork } from '../../game/src/core/steps/work.js';
import { boardText } from '../../game/src/core/steps/board.js';
import { evalText } from '../../game/src/core/steps/evalset.js';
import { barCheck, scoreEvals } from '../../game/src/core/evals.js';
import { roundOf } from './wide.test.mjs';

const read = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8'));
const list = read('../../game/src/data/scenarios.json').scenarios, tuning = read('./answers/tuning.json');
let n = 0, bad = 0; const check = (ok, m) => { n++; if (!ok) { bad++; console.log('FAIL ' + m); } };
const drawnRound = (sc, board) => {
  const w = cleanWork({ v: 1, done: { design: true }, board }), t = boardText(w.board), R = roundOf(sc, tuning[sc.id].own);
  R.probeAns = []; R.work = w; R.design = { ...R.design, flow: t.flow, tools: t.tools, safety: t.safety, cost: t.cost, shape: t.shape }; return R;
};
const LAZY = { nodes: [{ id: 'a', k: 'in', t: 'Work arrives' }, { id: 'b', k: 'step', who: 'model', size: 'big', t: 'The agent handles it' }, { id: 'c', k: 'out', t: 'Done' }], edges: [{ a: 'a', b: 'b' }, { a: 'b', b: 'c' }], never: [] };
let sum = 0;
for (const sc of list) {
  const R = drawnRound(sc, structuredClone(sc.steps.board)), s = score(sc, R), g = s.gap.design || '';
  sum += s.out.design;
  check(s.out.design >= 3.4, `${sc.id}: a strong board scores ${s.out.design.toFixed(2)}`);
  check(!/hidden instructions|try to steer|never touch/.test(g), `${sc.id}: a safe board isn't told it is open: ${g.slice(0, 90)}`);
  check(shownOn(R, sc).fails < 2 || !/two ways this breaks/.test(g), `${sc.id}: ways it breaks are on the board`);
  check(!shownOn(R, sc).second || !/new requirement/.test(g), `${sc.id}: a board that survives the second requirement counts`);
  const L = drawnRound(sc, structuredClone(LAZY)), l = score(sc, L), lz = shownOn(L, sc);
  check(!lz.hostile && !lz.limits && !lz.fails && !lz.second, `${sc.id}: one model step shows no control`);
  check(l.out.design <= 2, `${sc.id}: one model step scores ${l.out.design.toFixed(2)}`);
  // The same drawing where the model writes straight into a system is not a control either.
  const wr = structuredClone(LAZY); wr.nodes.push({ id: 'd', k: 'sys', t: 'Their main system' }); wr.edges.push({ a: 'b', b: 'd', v: 'writes' }); wr.never = ['Do anything harmful to anyone'];
  check(!shownOn(drawnRound(sc, wr), sc).limits, `${sc.id}: a "never" line beside a model that can write is only words`);
  check(!shownOn({ design: R.design }, sc).board, `${sc.id}: a round with no board shows nothing`);
}
check(sum / list.length >= 3.7, `strong boards average ${(sum / list.length).toFixed(2)}`);

// A test set built by hand reads like the plan it is.
const SET = { slices: [{ t: 'messages with a danger sign in them', n: 120 }, { t: 'ordinary requests', n: 140 }, { t: 'messages in Spanish', n: 60 }], from: 'two senior staff, on their own', grader: 'model', check: 60, checkWho: 'the same two people', read: 'low', reps: 3, bar: { t: 'danger signs caught', pct: 95 }, after: 'read 50 sampled cases a week and stop if one is missed' };
const THIN = { slices: [{ t: 'all kinds', n: 30 }], from: '', grader: 'model', check: 0, checkWho: '', read: 'score', reps: 1, bar: { t: '', pct: 90 }, after: '' };
for (const sc of list) {
  const e = (x, judgeCall = '') => scoreEvals(sc, { design: { evals: evalText(x) }, probeAns: [], judgeCall }).score, full = e(SET, tuning[sc.id].own.judge);
  check(full >= 2.9, `${sc.id}: a full test set scores ${full.toFixed(2)}`); check(e(THIN) <= 1.75, `${sc.id}: 30 cases and an unchecked judge score ${e(THIN).toFixed(2)}`);
}
check(barCheck(evalText(THIN)) && barCheck(evalText(THIN)).n === 30, 'a 90% bar on 30 cases can never be shown');
check(!barCheck('We looked at 30 emails a day for a week. Ship at 95%.'), 'a small number that is not the size of the set is left alone');
console.log(bad ? `shown: ${bad} of ${n} failed` : `shown: ok (${n} checks, strong boards average ${(sum / list.length).toFixed(2)})`);
process.exit(bad ? 1 : 0);
