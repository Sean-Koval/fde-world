// The results lead with one thing: the weakest part, the player's own words on it and what a stronger answer adds. Checked at every
// company with a blank, a weak and a strong round: it names the lowest part, quotes only the player, never hands over a 4's card
// before the second draft, and stands up to a round with pieces missing.
import { readFileSync } from 'node:fs';
import { oneThing, ownWords, fourSays, PRAISED, TRY } from '../../game/src/core/onething.js';
import { judgeRound, DIMS } from '../../game/src/core/scoring.js';
import { newRound } from '../../game/src/core/round-state.js';

const list = JSON.parse(readFileSync(new URL('../../game/src/data/scenarios.json', import.meta.url))).scenarios;
let bad = 0, n = 0; const check = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const round = (sc, kind) => {
  const R = newRound(sc), s = sc.samples; if (kind === 'blank') return R;
  const strong = kind === 'strong';
  R.problem = { ...(strong ? s.problem_strong : s.problem_weak) }; R.design = { ...(strong ? s.design_strong : s.design_weak) }; R.exec = strong ? s.exec : 'We automate it with AI and it saves money.';
  R.plan = strong ? { parts: [...s.plan.parts, '', '', '', ''].slice(0, 5), st: [...s.plan.st, 'Now', 'Now', 'Now', 'Now'].slice(0, 5), slice: s.plan.slice, exit: s.plan.exit } : { parts: ['Read what comes in', 'Do the rest', '', '', ''], st: ['Now', 'Now', 'Now', 'Now', 'Now'], slice: 'Everyone, all at once', exit: '' };
  if (strong) { R.found = sc.facts.flatMap(f => f.follow_up ? [f.id, f.id + '+'] : [f.id]); R.curve = 2; R.replanSecs = 60; }
  R.log = [{ i: 0, to: sc.cast[0].id, q: 'Who does this today?', a: 'I do.', hits: [sc.facts[0].id], kind: 'fact', at: 1 }, { i: 1, to: sc.cast[0].id, q: 'Would a chatbot help?', a: 'No idea.', hits: [], kind: 'miss', at: 2 }];
  return R;
};
const flat = o => JSON.stringify(o).toLowerCase();
for (const sc of list) for (const kind of ['blank', 'weak', 'strong']) {
  const R = round(sc, kind), L = `${sc.id} ${kind}`; R.res = (await judgeRound(sc, R, null)).res;
  const o = oneThing(sc, R), fin = R.res.fin, low = Math.min(...DIMS.map(([k]) => fin[k]));
  check(o && fin[o.k] === low && o.score === low, `${L}: names the lowest part (${o && o.k} ${o && o.score}, lowest ${low})`);
  check(!PRAISED.test(o.adds) && o.adds.length > 20 && (low >= 3 || !/^No single gap|^Nothing was/.test(o.adds)), `${L}: says what is missing ("${o.adds}")`);
  check(!!o.tip && o.tip === TRY[o.k] && !!o.lesson, `${L}: one move to try and a lesson`);
  check(o.strong === low >= 3.5, `${L}: a strong round is told so`);
  const mine = flat([R.problem, R.plan, R.design, R.exec, R.log]);
  check(o.said.every(x => mine.includes(JSON.stringify(x.text.replace(/…$/, '')).slice(1, -1).toLowerCase()) || /\s{2}|\n/.test(mine)), `${L}: the words shown are the player's`);
  if (kind === 'blank') check(!o.said.length, `${L}: nothing written, nothing quoted (${flat(o.said)})`);
  if (kind === 'weak') {
    const four = DIMS.flatMap(([k]) => fourSays(sc, k)).map(x => x.text.replace(/…$/, '')).filter(t => t.length > 40);
    check(!four.some(t => flat(o).includes(t.toLowerCase())), `${L}: a 4's card isn't shown before the second draft`);
    check(/chatbot/.test(ownWords(sc, R, 'discovery')[0].text), `${L}: for discovery, the question that turned nothing up`);
    check(o.k === 'discovery' || o.draft === true, `${L}: the weakest card can be rewritten on the spot`);
    check(!oneThing(sc, { ...R, rev: 2 }).draft && !oneThing(sc, { ...R, d2: { k: 'plan', skipped: true } }).draft && !oneThing(sc, { ...R, guided: true }).draft, `${L}: not after the facts, not twice, not in Sam's round`);
  }
}
// Rounds with pieces missing (older saves), and no result at all.
const sc = list[0]; check(oneThing(sc, newRound(sc)) === null && oneThing(sc, null) === null, 'no result, nothing to show');
for (const cut of ['problem', 'plan', 'design', 'log', 'exec']) for (const [k] of DIMS) { const R = round(sc, 'weak'); R.res = { fin: { discovery: 3, problem: 3, plan: 3, design: 3, evals: 3, exec: 3, [k]: 1 } }; delete R[cut]; let o = null; try { o = oneThing(sc, R); } catch (e) { /* checked below */ } check(!!o && o.k === k, `a round without ${cut} still names ${k}`); }
console.log(bad ? `${bad} of ${n} failed` : `ok   the one thing to work on: ${n} checks`); process.exit(bad ? 1 : 0);
