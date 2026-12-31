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
// The same question in other words is the same question (KAN-792), and one about what lies behind the answer is not. Where it could be
// either they get the detail, free.
for (const x of ['What share of applications stall due to missing or unreadable documents?', 'How many applications stall because documents are missing or unreadable, as a percentage?', 'How often do applications stall because of unreadable or missing documents?']) {
  for (const before of [[q], [q, 'Can you walk me through how an application gets opened today?', 'What causes the delays?']]) { const R = newRound(bank); for (const y of before) ask(bank, R, 'renee', y); const r = ask(bank, R, 'renee', x); assert.ok(r.free, `"${x}" (${r.kind})`); }
}
// Both answers told, and a question that could mean either: they say both again, free.
{ const out = S.find(s => s.id === 'en-outage-01'), R = newRound(out), dig = 'What fraction of the storm calls actually got through to someone?', f = out.facts.find(f => f.id === 'F1');
  for (const x of ['What did members call about most during the last storm?', dig]) ask(out, R, 'marisol', x);
  const left = [...R.found], ref = scriptedRef(out, R, dig, 'marisol'), text = refText(out, R, ref, 'marisol'), r = ask(out, R, 'marisol', dig);
  assert.ok(r.free && R.found.length === left.length && text.includes(f.follow_up.say || f.follow_up.text), 'the detail is in the answer again'); }
// Asking for what lies behind it still digs.
{ const R = newRound(bank); ask(bank, R, 'renee', q); const r = ask(bank, R, 'renee', 'What happens to the ones that stall?'); assert.equal(r.kind, 'follow'); }
console.log(`${again} questions asked again word for word, and ${later} orders at Larchmont, cost nothing twice`);

// ---- the exam ----
// Written by people who saw only what a finding's answer and detail say, never how the game reads a question, and never learned from
// (tests/round/asked_intro.json, asked_again.json; the learning is in tools/train_intro.py and tools/train_heard.py). Introductions
// go to everybody at all 25 companies. An answer asked for again comes right after it and four questions later.
const exam = p => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8')), pct = ([a, b]) => `${a} of ${b} (${(100 * a / b).toFixed(1)}%)`;
{
  const X = exam('./asked_intro.json'), got = { intro: [0, 0], work: [0, 0] };
  for (const k of ['intro', 'work']) for (const line of X[k]) for (const sc of S) for (const c of sc.cast) {
    const x = line.replace(/\{first\}/g, c.name.split(' ').find(w => !/\./.test(w))).replace(/\{name\}/g, c.name).replace(/\{company\}/g, sc.company), R = newRound(sc), r = scriptedRef(sc, R, x, c.id);
    got[k][1]++; if (k === 'intro' ? isFree(sc, R, r) && !r.hits.length : r.id !== 'A_role') got[k][0]++;
  }
  console.log(`exam: introductions free ${pct(got.intro)}, questions about the work not taken for one ${pct(got.work)}`);
  assert.ok(got.intro[0] / got.intro[1] >= .96 && got.work[0] / got.work[1] >= .98, 'introductions told from the work');
}
{
  const got = { again: [0, 0], later: [0, 0], more: [0, 0], paid: [0, 0] };
  for (const e of exam('./asked_again.json')) {
    const sc = S.find(s => s.id === e.company), f = sc.facts.find(f => f.id === e.id), c = sc.cast.find(c => c.id === f.holder);
    const start = () => { const R = newRound(sc); R.found = [...(f.requires || [])]; assert.equal(ask(sc, R, c.id, f.sample_questions[0]).id, f.id); return R; };
    const rest = [...(c.knows || []).slice(0, 2).map(k => k.sample_questions[0]), ...sc.facts.filter(g => g.holder === c.id && g.id !== f.id && !(g.requires || []).length).slice(0, 1).map(g => g.sample_questions[0])];
    const put = (k, ok) => { got[k][1]++; if (ok) got[k][0]++; };
    for (const x of e.again) { put('again', ask(sc, start(), c.id, x).free); const R = start(); for (const y of rest) ask(sc, R, c.id, y); put('later', ask(sc, R, c.id, x).free); }
    for (const x of e.more) { const r = ask(sc, start(), c.id, x); put('more', r.kind === 'follow' && r.id === f.id); put('paid', !(r.kind === 'follow' && r.free)); }
  }
  console.log(`exam: asked again and free ${pct(got.again)}, four questions later ${pct(got.later)}; asked for more and told ${pct(got.more)}, of those that cost nothing ${got.paid[1] - got.paid[0]}`);
  assert.ok(got.again[0] / got.again[1] >= .93 && got.later[0] / got.later[1] >= .93 && got.more[0] / got.more[1] >= .9, 'asked again told from asked for more');
}

// ---- the third exam ----
// Written the same way by two more people, and read by nobody while the code was changed. It goes by what the reply says: an introduction
// says what they do here, an answer asked for again is that answer, and a new question gets what lies behind it, also with the whole
// first question in front of it (`plus`).
{
  const X = exam('./asked_exam3.json'), role = c => String(c.role).replace(/\s*\([^)]*\)\s*$/, ''), got = Object.fromEntries(['intro', 'work', 'again', 'free', 'more', 'plus'].map(k => [k, [0, 0]])), put = (k, ok) => { got[k][1]++; if (ok) got[k][0]++; };
  for (const k of ['intro', 'work']) for (const line of X[k]) for (const sc of S) for (const c of sc.cast) {
    const x = line.replace(/\{first\}/g, c.name.split(' ').find(w => !/\./.test(w))).replace(/\{name\}/g, c.name).replace(/\{company\}/g, sc.company).replace(/\{role\}/g, role(c)), r = ask(sc, newRound(sc), c.id, x);
    put(k, k === 'intro' ? r.free && !r.got.length && r.a.includes(role(c)) : r.id !== 'A_role');
  }
  for (const e of X.facts) {
    const sc = S.find(s => s.id === e.company), f = sc.facts.find(f => f.id === e.id), deep = f.follow_up.say || f.follow_up.text;
    const start = () => { const R = newRound(sc); R.found = [...(f.requires || [])]; ask(sc, R, f.holder, f.sample_questions[0]); return R; };
    for (const x of e.again) { const r = ask(sc, start(), f.holder, x); put('again', r.free && r.a.includes(f.say)); put('free', r.free); }
    for (const k of ['more', 'plus']) for (const x of e[k]) put(k, ask(sc, start(), f.holder, x).a.includes(deep));
  }
  console.log(`third exam: introductions ${pct(got.intro)}, work ${pct(got.work)}; asked again and told again ${pct(got.again)}, free ${pct(got.free)}; asked for more ${pct(got.more)}, with the first question in front ${pct(got.plus)}`);
  const least = { intro: .97, work: .99, again: .95, free: .97, more: .96, plus: .95 };
  for (const [k, v] of Object.entries(least)) assert.ok(got[k][0] / got[k][1] >= v, `third exam: ${k} ${pct(got[k])}`);
}
