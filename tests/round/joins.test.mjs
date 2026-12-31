// The joins between steps and the tips (core/joins.js, core/coach.js): every step opens with one short line on what you
// just made and what it feeds, every part a step asks for has its own tip, and neither gives a company's facts away.
//   node tests/round/joins.test.mjs
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { STEPS, stepsFor, stepAt, joinFor, joinLine, workSoFar } from '../../game/src/core/joins.js';
import { newRound } from '../../game/src/core/round-state.js';
import { workOf } from '../../game/src/core/steps/work.js';

// core/coach.js reads a JSON file, so it is bundled first.
const out = path.join(mkdtempSync(path.join(tmpdir(), 'fde-joins-')), 'coach.mjs');
await build({ entryPoints: [fileURLToPath(new URL('../../game/src/core/coach.js', import.meta.url))], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'warning', loader: { '.json': 'json' } });
const { TIPS, tipFor } = await import(pathToFileURL(out).href);
const read = f => readFileSync(new URL('../../game/src/' + f, import.meta.url), 'utf8');
const all = JSON.parse(read('data/scenarios.json')).scenarios;
let bad = 0; const check = (ok, m) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + m); };
const words = t => t.split(/\s+/).filter(Boolean).length;

const scrs = STEPS.flatMap(s => s[1]).filter(s => !['brief', 'judging'].includes(s));
for (const scr of scrs) {
  const lines = all.map(sc => { const R = newRound(sc); R.scr = scr; const empty = joinFor(sc, R); R.plan.parts = ['a', 'b', '', '', '']; workOf(R).evals.call = 'hold'; workOf(R).brief.flags = ['s0']; R.log = [{ q: 'x' }]; return [empty, joinFor(sc, R)]; }).flat();
  check(lines.every(j => j && j.made && j.feeds) && lines.every(j => joinLine(j).length <= 118), `${scr}: one short line at every company, empty round or full (longest ${Math.max(...lines.map(j => joinLine(j).length))})`);
}
const live = new Set(scrs.map(scr => { const R = newRound(all[0]); R.scr = scr; return joinLine(joinFor(all[0], R)); }));
check(live.size === scrs.length, 'no two steps open with the same line');
check(stepAt('plan', true).n === 4 && stepAt('plan', true).of === 10 && stepAt('debrief', false).of === 9 && stepAt('exec', true).last === "Sam's review", 'step numbers count go-live only where a company has it');
check(stepsFor(true).every(s => s[2] && words(s[2]) <= 16), 'every step says what it is in a line');

// Your work so far: your own words from the steps behind you, nothing else.
{
  const sc = all.find(s => s.id === 'fs-onboard-01'), R = newRound(sc); R.scr = 'design'; check(!workSoFar(R).length, 'an empty round has nothing to read back');
  Object.assign(R.problem, { problem: 'P1', metric: 'M1', base: '5', target: '2', g1: 'G1' });
  Object.assign(R.plan, { slice: 'S1', exit: 'X1', parts: ['A', 'B', '', '', ''], st: ['Now', 'Later', 'Now', 'Now', 'Now'] });
  workOf(R).board = { v: 1, nodes: [{ id: 'a', k: 'in', t: 'N1' }], edges: [], never: ['V1'], n: 2 };
  const seen = JSON.stringify(workSoFar(R)); check(['P1', 'M1, from 5 to 2', 'G1', 'S1', 'X1', '"A"', '"B"'].every(x => seen.includes(x)) && !/N1|V1/.test(seen), 'it reads back the problem and the plan, and not the step still open');
  R.scr = 'evals'; check(/N1.*V1/.test(JSON.stringify(workSoFar(R))), 'the design joins them once it is locked');
  const facts = sc.facts.map(f => f.short).filter(Boolean); check(!facts.some(f => JSON.stringify(workSoFar(R)).includes(f)), 'no finding is in it that you did not write');
  check(!workSoFar(null).length && !workSoFar({ scr: 'plan' }).length, 'an old or empty save is fine');
}

// A tip for each part the steps point at, read off the steps themselves: a new part without a tip fails here.
for (const [scr, f] of [['framing', 'framing'], ['plan', 'plan'], ['design', 'design'], ['evals', 'evals']]) {
  const src = read(`round/steps/${f}.js`), i = src.search(/function needs\(/), body = src.slice(i, src.indexOf('\n}\n', i));
  const at = [...body.matchAll(/['`]((?:#\w|\.\w|\[data-)[^'`]*)['`]/g)].map(m => m[1]).flatMap(a => (a.startsWith('#f_${') ? ['#f_metric', '#f_base', '#f_target'] : [a]));
  const none = at.filter(a => !TIPS[scr].some(([re]) => re.test(a)));
  check(at.length >= 5 && !none.length, `${scr}: ${at.length} parts, each with a tip${none.length ? ' (none for ' + none.join(', ') + ')' : ''}`);
}
const tips = Object.values(TIPS).flat().map(t => t[1]);
check(tips.every(t => words(t) <= 30), `every tip reads in one breath (longest ${Math.max(...tips.map(words))} words)`);
check(tips.every(t => !/[—–]/.test(t)) && new Set(tips).size === tips.length, 'plain punctuation, no tip twice');
const names = all.flatMap(sc => [sc.company.split(' ')[0], ...sc.cast.map(c => c.name.split(' ')[0])]);
const named = tips.filter(t => names.some(n => new RegExp(`(?<=[a-z,;] )${n}\\b`).test(t)) || /\d/.test(t.replace('the 4', '')));
check(!named.length, `tips name no company, no person and no number ${named.join(' | ')}`);
check(tipFor('plan', '#f_slice') !== tipFor('plan', '#f_exit') && tipFor('nowhere') === '', 'the tip follows the part');
console.log(bad ? `${bad} failed` : 'joins: all ok'); process.exit(bad ? 1 : 0);
