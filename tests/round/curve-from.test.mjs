// Curveball senders (Dec 17): every first curveball is brought by someone in the scenario's cast, so the news has a
// face and a stake in the room. An outside body (Legal, a regulator) shows as `source`; the messenger's aside has no
// numbers, so it can't give away a hidden fact. Usage: node tests/round/curve-from.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { person } from '../../game/src/core/round-state.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'game/src/data/scenarios.json'), 'utf8'));
const list = Array.isArray(raw) ? raw : Array.isArray(raw.scenarios) ? raw.scenarios : Object.values(raw.scenarios || raw);
let bad = 0, n = 0;
const fail = m => { bad++; console.error('FAIL', m); };
for (const sc of list) {
  if (!sc || !sc.curveball) continue;
  n++;
  const f = sc.curveball.from, c = sc.cast.find(x => x.id === f.id);
  if (!c) { fail(`${sc.id}: curveball sender ${f.name} (${f.role}) is not in the cast`); continue; }
  if (c.name !== f.name || c.role !== f.role) fail(`${sc.id}: sender name/role differ from the cast entry`);
  const p = person(sc, 'curve');
  if (p.id !== c.id || p.name !== c.name) fail(`${sc.id}: person('curve') should be ${c.id}, got ${p.id}`);
  const m = /^([A-Z][A-Za-z .'-]{1,40}):\s*"/.exec(sc.curveball.text || '');
  if (m && !f.source && m[1].split(' ')[0] !== c.name.replace('Dr. ', '').split(' ')[0]) fail(`${sc.id}: text speaker ${m[1]} is not the sender ${c.name}`);
  if (f.role === m?.[1]) fail(`${sc.id}: role is just the speaker's name`);
  if (f.aside && /\d/.test(f.aside)) fail(`${sc.id}: aside has a number`);
  if (f.source && !f.aside) fail(`${sc.id}: a relayed curveball needs the messenger's aside`);
}
if (n < 15) fail(`only ${n} scenarios have a curveball`);
console.log(bad ? `${bad} problem(s)` : `curveball senders ok: ${n} scenarios, every sender in the cast`);
process.exit(bad ? 1 : 0);
