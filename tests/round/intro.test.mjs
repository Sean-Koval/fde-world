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

// However it is put (KAN-807), and never when the question is about the work or about somebody else's role.
const INTROS = ['What role do you play on the team?', 'How would you describe your role on the team?', 'What role do you have here?', 'Can you describe your role for me?', 'What would you say your role is?', 'In a sentence, what is your job?', 'What are your responsibilities?', 'What is your role and what are your responsibilities?', 'Please introduce yourself.', 'Who are you?', 'What position do you hold at the company?', 'What does your role entail?', "I'd like to understand your role on the team.", 'whats ur role', 'What part do you play in the team?', 'Where do you fit in?', 'How do you see your role?', 'Would you mind telling me about your role?', 'What is it that you do in your role?', 'How would you sum up your job?', 'Give me an overview of your role.', "First, what's your role in all of this?"];
let ways = 0;
for (const sc of S) for (const c of sc.cast) for (const q of [...INTROS, `${c.name.split(' ')[0]}, what is your role at ${sc.company}?`]) { const r = ask(sc, newRound(sc), c.id, q); ways++; assert.ok(r.free && !r.got.length, `${sc.id} ${c.id}: "${q}" (${r.kind} ${r.id || ''})`); }
for (const q of ['What role do you play in approvals?', 'How does your role change after hours?', 'What is the hardest part of your job?', 'What would make your job easier?', 'What role does the pharmacy play?', "What is your team's role after hours?", 'Who else can do your job?', 'Do you like your job?', 'What role do you want the AI to play on the team?', 'What role do you play when a claim is denied?', 'How would you describe your role in signing off a payment?', 'Who are you waiting on?', 'What title do you put on a listing?', 'What position do you take on refunds?', 'How long have you been in your role?', 'What is your role in approving tools for the company?']) assert.equal(isIntro(q), false, q);
console.log(`${ways} more, put in ${INTROS.length + 1} ways, are free too`);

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
// The same question in other words is the same question (KAN-792), and one about what lies behind the answer is not. The wordings are
// the odd lines of tests/round/asked, which the matcher never learned from, and the ones a playtest was charged for.
for (const x of ['What share of applications stall due to missing or unreadable documents?', 'How many applications stall because documents are missing or unreadable, as a percentage?', 'Out of all applications, what fraction gets stuck on missing or illegible documents?', 'How often do applications stall because of unreadable or missing documents?']) {
  const R = newRound(bank); ask(bank, R, 'renee', q); const r = ask(bank, R, 'renee', x); assert.ok(r.free && r.id === 'F1' && !r.got.length, `"${x}" (${r.kind})`);
}
let same = 0, charged = 0, more = 0, dug = 0;
for (const sc of S) for (const x of JSON.parse(readFileSync(new URL(`./asked/${sc.id}.json`, import.meta.url), 'utf8')).filter((x, i) => i % 2)) {
  const id = x.want[0] || '', f = sc.facts.find(f => f.id === id.replace(/\+$/, '')); if (!f?.follow_up || (x.want.length > 1 && !id.endsWith('+'))) continue;
  const R = newRound(sc); R.found = [...(f.requires || [])]; if (ask(sc, R, f.holder, f.sample_questions[0]).id !== f.id) continue;
  const r = ask(sc, R, f.holder, x.q); if (id.endsWith('+')) { more++; if (r.kind === 'follow') dug++; } else { same++; if (r.kind === 'follow') charged++; }
}
assert.ok(same >= 100 && charged / same <= .08, `repeats in other words charged as follow-ups: ${charged} of ${same}`); assert.ok(dug / more >= .7, `follow-ups that dig: ${dug} of ${more}`);
console.log(`${same - charged} of ${same} repeats in other words are free, and ${dug} of ${more} follow-ups still dig`);
// Asking for what lies behind it still digs.
{ const R = newRound(bank); ask(bank, R, 'renee', q); const r = ask(bank, R, 'renee', 'What happens to the ones that stall?'); assert.equal(r.kind, 'follow'); }
console.log(`${again} questions asked again word for word, and ${later} orders at Larchmont, cost nothing twice`);
