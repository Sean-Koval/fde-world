// Delivery facts (Dec 17): who pays, how long data access takes, who owns it after launch, who signs off on go-live.
// Every scenario has all four, held by someone in its cast; the scripted referee answers them from the holder, sends
// anyone else to the holder, and they never give away a hidden fact's numbers. Usage: node tests/round/delivery.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scriptedRef, refText } from '../../game/src/core/referee.js';
import { newRound } from '../../game/src/core/round-state.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'game/src/data/scenarios.json'), 'utf8'));
const TOPICS = ['sponsor', 'data_access', 'owner', 'go_live'];
let bad = 0;
const fail = m => { bad++; console.error('FAIL', m); };
// Plain questions a player might type, beyond the compiled triggers.
const PLAIN = {
  sponsor: ['Who is the executive sponsor?', 'Whose budget does this come out of?'],
  data_access: ['How long does data access take here?', 'When could we get access to the data?'],
  owner: ['Who owns it after launch?', 'Who is on call when it breaks?'],
  go_live: ['Who has to approve go-live?', 'What do you need to see before launch?'],
};
let asked = 0;
for (const sc of data.scenarios) {
  const ds = sc.delivery || [];
  const topics = ds.map(d => d.topic);
  if (TOPICS.some(t => !topics.includes(t))) fail(`${sc.id}: missing delivery topics ${TOPICS.filter(t => !topics.includes(t))}`);
  const nums = new Set(sc.facts.flatMap(f => (f.text.match(/\d[\d,.]*/g) || []).map(n => n.replace(/[.,]$/, ''))));
  for (const d of ds) {
    if (!sc.cast.some(c => c.id === d.holder)) fail(`${sc.id} ${d.id}: holder ${d.holder} not in cast`);
    const leak = (d.text.match(/\d[\d,.]*/g) || []).map(n => n.replace(/[.,]$/, '')).filter(n => nums.has(n));
    if (leak.length) fail(`${sc.id} ${d.id}: shares numbers with hidden facts: ${leak}`);
    for (const q of [...d.triggers.map(t => `Can you tell me ${t}?`), ...PLAIN[d.topic]]) {
      asked++;
      const R = newRound(sc);
      const r = scriptedRef(sc, R, q, d.holder);
      if (r.kind !== 'delivery' || r.id !== d.id) { fail(`${sc.id} ${d.holder}: "${q}" gave ${r.kind} ${r.id || r.redirect || ''}`); continue; }
      if (refText(sc, R, r, d.holder) !== d.text) fail(`${sc.id} ${d.id}: wrong text`);
      if (r.hits.length) fail(`${sc.id} ${d.id}: a delivery answer must not count as a found fact`);
      for (const c of sc.cast.filter(c => c.id !== d.holder)) {
        const o = scriptedRef(sc, newRound(sc), q, c.id);
        if (o.kind === 'delivery' && o.id === d.id) fail(`${sc.id}: ${c.id} answered ${d.id}, which ${d.holder} holds`);
      }
    }
  }
}
console.log(`delivery: ${data.scenarios.length} scenarios, ${asked} questions`);
if (bad) { console.error(`${bad} problem(s)`); process.exit(1); }
console.log('delivery facts ok');
