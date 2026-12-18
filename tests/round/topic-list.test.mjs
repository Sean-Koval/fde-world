// Topic lists: one question that strings three or more topics together earns nothing, still costs the question, and
// the debrief and coach say why. No sample, test case or ideal-path question is caught, and a list built from each
// scenario's own keywords always is (the review found a 40-word topic list earning 6 of 6 facts).
import { readFileSync } from 'node:fs';
import { scriptedRef, refText, isTopicList, aiRef } from '../../game/src/core/referee.js';
import { newRound } from '../../game/src/core/round-state.js';
import { score } from '../../game/src/core/scoring.js';

const all = JSON.parse(readFileSync(new URL('../../game/src/data/scenarios.json', import.meta.url)));
const list = Array.isArray(all) ? all : all.scenarios || Object.values(all);
const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url))).cases;
let bad = 0, n = 0; const fail = m => { bad++; console.log('FAIL', m); };

for (const sc of list) {
  const qs = [...(cases[sc.id] || []).map(c => c.q), ...((sc.discovery || {}).ideal_path || []).map(p => p.q)];
  for (const q of qs) { n++; if (isTopicList(sc, q)) fail(`${sc.id}: real question caught as a list: ${q}`); }
  // A list of the scenario's own short keywords, one per fact.
  const kws = sc.facts.map(f => (f.kw || []).find(k => k.trim().split(/\s+/).length <= 3)).filter(Boolean).slice(0, 6).map(k => k.trim());
  const stuffed = `Tell me about ${kws.slice(0, -1).join(', ')} and ${kws.at(-1)}?`;
  if (!isTopicList(sc, stuffed)) { fail(`${sc.id}: keyword list not caught: ${stuffed}`); continue; }
  const who = sc.cast[0].id, R = newRound(sc), ref = scriptedRef(sc, R, stuffed, who);
  if (ref.kind !== 'list' || ref.hits.length) fail(`${sc.id}: list earned ${ref.kind} ${ref.hits}`);
  const a = refText(sc, R, ref, who);
  if (!/one/i.test(a) || /\d/.test(a)) fail(`${sc.id}: list answer "${a}"`);
  // Two topics in one question are still a question.
  const two = `Tell me about ${kws[0]} and ${kws[1]}?`;
  if (isTopicList(sc, two)) fail(`${sc.id}: two topics caught as a list`);
}

// Claude mode refuses the list without calling the model.
{
  const sc = list[0], kws = sc.facts.map(f => (f.kw || []).find(k => k.trim().split(/\s+/).length <= 3)).filter(Boolean).slice(0, 5).map(k => k.trim());
  let called = 0; const sample = { json: async () => { called++; return { earn: sc.facts[0].id }; } };
  const r = await aiRef(sample, sc, newRound(sc), `What about ${kws.join(', ')}?`, sc.cast[0].id);
  if (r.kind !== 'list' || called) fail(`Claude mode: ${r.kind}, model called ${called}`);
}

// Debrief (the coach line is checked in learn.cases.mjs, which bundles the JSON imports).
{
  const sc = list.find(s => s.samples), R = newRound(sc), who = sc.cast[0].id;
  sc.discovery.ideal_path.forEach((p, i) => { const ref = scriptedRef(sc, R, p.q, p.to); R.log.push({ i, to: p.to, q: p.q, a: '', hits: ref.hits, kind: ref.kind, id: ref.id }); ref.hits.forEach(h => { if (!R.found.includes(h)) R.found.push(h); }); });
  const kws = sc.facts.map(f => (f.kw || []).find(k => k.trim().split(/\s+/).length <= 3)).filter(Boolean).slice(0, 4).map(k => k.trim());
  const q = `And ${kws.join(', ')}?`, ref = scriptedRef(sc, R, q, who);
  R.log.push({ i: R.log.length, to: who, q, a: refText(sc, R, ref, who), hits: [], kind: ref.kind });
  try { const s = score(sc, R); const g = (s.gap || s.gaps || {}).discovery || ''; if (!/several topics|missed|pitched/i.test(g)) fail(`debrief gap: ${g}`); }
  catch (e) { fail('score threw ' + e.message); }
}
console.log(`topic lists: ${n} real questions checked, ${list.length} keyword lists caught`);
if (bad) { console.log(`topic-list: ${bad} failed`); process.exit(1); }
