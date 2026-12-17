// Runs tools/compile_scenarios.py's validation cases through the JS referee (game/src/core/referee.js) and checks
// the generated samples against the generated checks. Usage: node tests/round/validate.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scriptedRef } from '../../game/src/core/referee.js';
import { score, blend } from '../../game/src/core/scoring.js';
import { newRound, designText } from '../../game/src/core/round-state.js';
import { test as rtest } from '../../game/src/core/text.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'game/src/data/scenarios.json'), 'utf8'));
const { cases, summary } = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/round/cases.json'), 'utf8'));
let bad = 0;
const rows = [];
for (const sc of data.scenarios) {
  const cs = cases[sc.id] || [];
  let pass = 0;
  for (const c of cs) {
    const R = newRound(sc); R.found = [...c.found];
    const r = scriptedRef(sc, R, c.q, c.who);
    const got = [r.kind, r.kind === 'redirect' ? r.redirect : (r.id ?? null)];
    if (got[0] === c.want[0] && (got[1] === c.want[1] || c.want[0] === 'broad')) pass++;
  }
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
  const genOk = generic.every(c => { const R2 = newRound(sc); return scriptedRef(sc, R2, c.q, c.who).kind === 'broad'; });
  if (!genOk) bad++;
  rows.push(`${sc.id.padEnd(16)} ${sc.quality.padEnd(5)} js ${pass}/${cs.length} (${Math.round(100 * pass / Math.max(1, cs.length))}%)  py ${py ? py.pass : '?'}  ${same ? 'same' : 'DIFFERENT'}  strong-flags ${strongFlags.length}  generic ${genOk ? 'ok' : 'FAIL'}${py && py.heldout ? `  heldout ${py.heldout[0]}/${py.heldout[1]}` : ''}`);
}
console.log(rows.join('\n'));
if (bad) { console.error(`validate: ${bad} problem(s)`); process.exit(1); }
console.log('validate: ok');
