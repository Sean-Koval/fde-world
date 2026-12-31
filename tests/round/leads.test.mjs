// Good open questions lead somewhere with scripted stakeholders. The Learning Center tells players to ask "Walk me
// through the last case that went wrong"; people used to answer most of those with "I don't really have an answer to
// that one". Now they give their own general line on the fact the question points at (its partial), and following up
// earns it. A lead never gives a fact away, never points at a trap, and off-topic questions get none.
// Usage: node tests/round/leads.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scriptedRef, refText } from '../../game/src/core/referee.js';
import { newRound } from '../../game/src/core/round-state.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { scenarios } = JSON.parse(fs.readFileSync(path.join(ROOT, 'game/src/data/scenarios.json'), 'utf8'));
let fails = 0;
const check = (ok, msg) => { if (!ok) { fails++; console.log('FAIL ' + msg); } else console.log('ok   ' + msg); };
const pct = (a, b) => `${a} of ${b} (${Math.round(100 * a / b)}%)`;

const OPEN = ['Walk me through what happens today, step by step.', 'Where does the work get stuck?', 'What takes the most time?',
  'Walk me through the last case that went wrong. What happened?', 'Walk me through the last file that took you longest. Where did the time go?'];
// A small answer of their own (YAML `knows`: one case told as it happened, what eats the morning) is an answer too.
const useful = (k, id) => ['fact', 'partial', 'follow', 'redirect', 'delivery'].includes(k) || (k === 'aside' && /^K_/.test(id));
let n = 0, good = 0, leads = 0, bad = [], paid = 0;
for (const sc of scenarios) for (const c of sc.cast) for (const q of OPEN) {
  const R = newRound(sc), r = scriptedRef(sc, R, q, c.id); n++; if (useful(r.kind, r.id)) good++;
  if (!r.lead) continue;
  leads++;
  const f = sc.facts.find(x => x.id === r.id);
  if (r.hits.length || !f || f.holder !== c.id || f.kind === 'trap' || refText(sc, R, r, c.id) !== f.partial.text) bad.push(`${sc.id} ${c.id}: ${q}`);
  R.log.push({ i: 0, to: c.id, q, a: f.partial.text, kind: r.kind, id: r.id, hits: [] });
  const next = scriptedRef(sc, R, 'Why is that?', c.id); if (next.kind === 'fact' && next.id === r.id) paid++;
}
// It was 92 of 445 (21%) before leads and 70% before people had small answers; those now do some of the leads' work. The rest are people with nothing to say on it, who say so.
check(good / n >= 0.85, `open questions about the work get somewhere: ${pct(good, n)}`);
// Fewer than there were: small answers, and naming the colleague who can say, now do much of this job.
check(leads > 45 && !bad.length, `${leads} leads, each this person's own general line, none a fact or a trap${bad.length ? ': ' + bad.slice(0, 3).join('; ') : ''}`);
check(paid / leads >= 0.9, `asking why after a lead earns the fact: ${pct(paid, leads)}`);

// Two people asked the same thing twice: a lead already given goes last.
{ let same = 0, multi = 0;
  for (const sc of scenarios) for (const c of sc.cast) {
    const R = newRound(sc), q = OPEN[0], a = scriptedRef(sc, R, q, c.id); if (!a.lead) continue;
    if (sc.facts.filter(f => f.holder === c.id && f.partial && f.kind !== 'trap').length < 2) continue;
    R.log.push({ i: 0, to: c.id, q, a: '', kind: 'partial', id: a.id, hits: [] });
    multi++; const b = scriptedRef(sc, R, 'And what happens after that, step by step, on a typical day?', c.id); if (b.id === a.id && b.kind === 'partial') same++; // going further and earning the fact is fine
  }
  check(multi > 12 && same === 0, `a second open question brings up something else (${multi} people with more to say, ${same} repeats)`); }

// The trap at Larchmont is where the data goes. A question about how requests arrive must not hand it over.
{ const sc = scenarios.find(s => s.id === 'fs-onboard-01');
  const r = scriptedRef(sc, newRound(sc), 'When a request comes in today, what happens to it, and what does a slow answer cost you?', 'tom');
  check(!r.hits.length, `"when a request comes in" doesn't reveal the data trap (${r.kind} ${r.id || ''})`);
  const t = scriptedRef(sc, newRound(sc), 'Where do uploaded documents go after upload, and who can see them?', 'tom');
  check(t.kind === 'fact' && t.id === 'T1', `asking where documents go still does (${t.kind} ${t.id || ''})`); }

// Off-topic questions get no lead.
for (const q of ['Which coffee machine brand does the break room on your floor use?', "What's your favorite pizza topping?", 'Did you watch the game with your family on Sunday?']) {
  const got = scenarios.flatMap(sc => sc.cast.map(c => scriptedRef(sc, newRound(sc), q, c.id))).filter(r => r.lead);
  check(!got.length, `off topic, no lead: "${q}"`);
}
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
