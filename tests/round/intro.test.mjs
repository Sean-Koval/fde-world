// "What is your role on the nursing team?" is an introduction: free, no finding, and never a sign that the question went wrong.
// And a question somebody has already answered gets the same answer again, not a paid detail nobody asked about.
//   node tests/round/intro.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scriptedRef, refText, isFree, isIntro, gatedRef } from '../../game/src/core/referee.js';
import { newRound } from '../../game/src/core/round-state.js';
const S = JSON.parse(readFileSync(new URL('../../game/src/data/scenarios.json', import.meta.url), 'utf8')).scenarios;
const ask = (sc, R, who, q) => { const r = scriptedRef(sc, R, q, who), free = isFree(sc, R, r), a = refText(sc, R, r, who); R.log.push({ i: R.log.length, to: who, q, a, hits: r.hits, kind: r.kind, id: r.id, ...(free ? { free: true } : {}) }); const got = r.hits.filter(h => !R.found.includes(h)); R.found.push(...got); return { ...r, free, a, got }; };
const OWN = c => ['What is your role on the nursing team?', "What's your role here?", 'What is your role on the team?', 'Can you tell me a bit about your role?', "Hi! What's your job title?", 'What does your job involve?', `What is your role as ${c.role.replace(/\(.*\)/, '').trim()}?`];
let n = 0;
for (const sc of S) for (const c of sc.cast) for (const q of OWN(c)) {
  const R = newRound(sc), r = ask(sc, R, c.id, q); n++;
  assert.ok(r.free && !r.hits.length && !r.got.length, `${sc.id} ${c.id}: "${q}" is an introduction (${r.kind} ${r.id || ''})`);
  assert.ok(r.a && !/undefined|\u2014|\u2013/.test(r.a), `${sc.id} ${c.id}: ${r.a}`);
  if (r.id === 'A_role') { assert.ok(r.a.includes(c.role.replace(/\s*\(.*\)$/, '')), r.a); assert.ok(!/\d/.test(r.a), r.a); }
}
// A question about the work stays one, however much it sounds like the other.
for (const q of ['What is your role in reviewing refills?', 'What do you do when a file is missing?', 'What is your job when a call comes in?', 'What is your role in the approval process?', 'What are your team\'s roles after hours?']) assert.equal(isIntro(q), false, q);
// With a model as referee it is settled without asking the model.
{ const sc = S.find(s => s.id === 'hc-refill-01'), r = await gatedRef({ json: async () => { throw new Error('asked the model'); } }, sc, newRound(sc), 'What is your role on the nursing team?', sc.cast[0].id); assert.equal(r.id, 'A_role'); assert.equal(r.by, 'script'); }
console.log(`${n} introductions at ${S.length} companies are free and find nothing`);

let again = 0, later = 0;
for (const sc of S) for (const f of sc.facts) for (const q of f.sample_questions || []) {
  const R = newRound(sc); R.found = [...(f.requires || [])];
  const one = ask(sc, R, f.holder, q); if (one.kind !== 'fact') continue;
  if (/\bthat\b/.test(q)) continue; // "Where does that number come from?" points at the answer, so it goes on from it
  const two = ask(sc, R, f.holder, q), three = ask(sc, R, f.holder, q.toUpperCase().replace(/[?.!]*$/, ' ?')); again++;
  for (const r of [two, three]) assert.ok(r.free && r.id === one.id && !r.got.length, `${sc.id} ${f.holder}: "${q}" asked again (${r.kind} ${r.id})`);
}
// Larchmont: the same percentage question as the first, as a repeat, and after three others.
const bank = S.find(s => s.id === 'fs-onboard-01'), q = 'What percentage of applications stall because documents are missing or unreadable?';
for (const before of [[], [q], ['Can you walk me through how an application gets opened today?', 'How long does it take on average?', 'What causes the delays?']]) {
  const R = newRound(bank); for (const x of before) ask(bank, R, 'renee', x); const had = R.found.length, r = ask(bank, R, 'renee', q); later++;
  assert.equal(r.kind + r.id, 'factF1'); if (had) assert.ok(r.free && !r.got.length, `after ${before.length}: free`);
}
// Asking for what lies behind it still digs.
{ const R = newRound(bank); ask(bank, R, 'renee', q); const r = ask(bank, R, 'renee', 'What happens to the ones that stall?'); assert.equal(r.kind, 'follow'); }
console.log(`${again} questions asked again word for word, and ${later} orders at Larchmont, cost nothing twice`);
