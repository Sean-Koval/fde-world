// People who can say what they know (YAML `knows`, scenarios/asked/<id>.yaml, core/asked.js): a precise question reaches the
// thing it asks about, small answers are free, earn nothing and give nothing away, and starters still earn nothing.
// tests/round/asked/<id>.json: questions by writers who saw only what a player sees, labeled by a reader. The matcher
// learns from the even lines (tools/train_asked.py); this measures the odd ones.
import { readFileSync } from 'node:fs';
import { scriptedRef, refText, refereePrompt, aiRef, isFree } from '../../game/src/core/referee.js';
import { newRound } from '../../game/src/core/round-state.js';
import { roundPack } from '../../game/src/core/packs.js';

const read = p => JSON.parse(readFileSync(new URL(p, import.meta.url)));
const all = read('../../game/src/data/scenarios.json').scenarios, only = process.argv[2];
let n = 0, bad = 0; const check = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const nums = s => (String(s).toLowerCase().replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?/g) || []).map(Number);
const with_ = all.filter(s => s.asked && (!only || s.id === only));
check(only || with_.length === all.length, 'every company reads questions this way');
for (const sc of with_) {
  const secret = new Set(sc.facts.flatMap(f => [...nums(f.text), ...nums((f.follow_up || {}).text || '')]).filter(x => x > 12));
  for (const c of sc.cast) for (const k of c.knows || []) {
    const w = k.say.split(/\s+/).length; check(w >= 6 && w <= 50, `${sc.id} ${k.id}: ${w} words`);
    for (const x of nums(k.say)) check(!secret.has(x), `${sc.id} ${k.id} gives away ${x}`);
    check(!/\u2014|\u2013/.test(k.say), `${sc.id} ${k.id}: no dashes`);
    const R = newRound(sc), r = scriptedRef(sc, R, k.sample_questions[0], c.id);
    if (r.id === 'A_role' && r.also === k.id) { check(!r.hits.length && refText(sc, R, r, c.id).endsWith(k.say), `${k.id} is said as written, after the job`); continue; } // "What is your role here?"
    check(r.id === k.id, `${sc.id} ${c.id}: "${k.sample_questions[0]}" reaches ${k.id} (got ${r.kind} ${r.id || ''})`);
    if (r.id === k.id) { check(r.kind === 'aside' && !r.hits.length, `${k.id} earns nothing`); check(refText(sc, R, r, c.id) === k.say, `${k.id} is said as written`); }
  }
  for (const id of [...sc.facts.map(f => f.id), ...sc.cast.flatMap(c => (c.knows || []).map(k => k.id))]) check(sc.asked.topics.includes(id), `${sc.id}: ${id} has wordings`);
  let hit = 0; const L = read(`./asked/${sc.id}.json`).filter((x, i) => i % 2 && x.want.length);
  for (const x of L) { const r = scriptedRef(sc, newRound(sc), x.q, x.who); const id = /^A_/.test(r.id || '') ? r.id.replace('A_', `A_${x.who}_`) : r.id; if (x.want.includes(id)) hit++; }
  check(L.length >= 30 && hit / L.length >= 0.7, `${sc.id}: precise questions reach what they ask about (${hit} of ${L.length})`);
  console.log(`${sc.id}: ${hit} of ${L.length} questions reach what they ask about`);
  // A server round never sends the small answers or the wordings to the page.
  const pack = JSON.stringify(roundPack(sc)); check(!pack.includes('"knows"') && !pack.includes('"asked"'), `${sc.id}: a server round keeps them back`);
  // With a model as referee, the small answers are on its list and come back as free answers.
  const who = sc.cast.find(c => (c.knows || []).length), k = who.knows[0];
  check(refereePrompt(sc, newRound(sc), 'x', who.id).includes(k.id), 'the model referee is offered the small answers');
  const r = await aiRef({ json: async () => ({ earn: k.id }) }, sc, newRound(sc), k.sample_questions[0], who.id);
  check(r.kind === 'aside' && r.id === k.id && !r.hits.length, 'and its pick is a free answer');
}
// Off topic, empty, or nonsense with office words in it (written apart from scenarios/asked/_none.yaml, which the matcher
// learns from): nobody gives a small answer to a question nobody asked, and next to nothing is found that way.
{
  const none = read('./asked_none.json'); let asked = 0, talked = 0, found = 0; const seen = [];
  for (const sc of with_) for (const c of sc.cast) for (const q of none) {
    const r = scriptedRef(sc, newRound(sc), q, c.id); asked++;
    if (r.kind === 'aside' && /^K_/.test(r.id)) { talked++; if (seen.length < 12) seen.push(`${sc.id} ${c.id} "${q}" ${r.id}`); }
    if (r.hits.length) found++;
  }
  check(talked / asked <= 0.06, `empty questions get a small answer ${talked} times in ${asked}: ${seen.join('; ')}`);
  check(found / asked <= 0.02, `empty questions find something ${found} times in ${asked}`);
  console.log(`empty questions: ${talked} small answers and ${found} finds in ${asked}`);
}
// Questions from playtests that once got an unrelated answer (KAN-778, 785 to 788, 792), asked as they were then. None of
// these sentences may go into scenarios/asked: a matcher that has learned them proves nothing.
{
  const PLAYED = [
    ['fs-onboard-01', 'renee', 'Can you walk me through a recent online application from submission to account opening?', 'K_renee_recent'],
    ['fs-onboard-01', 'renee', 'Could you take me step by step through the last online application you handled, from filing to opening the account?', 'K_renee_recent'],
    ['fs-onboard-01', 'renee', 'How do staff contact members now when a document needs replacing?', 'K_renee_notice'],
    ['fs-onboard-01', 'tom', 'What identity checks must staff perform before opening an account?', 'K_tom_checks'],
    ['fs-onboard-01', 'tom', 'What restrictions apply to sending member IDs and pay stubs to an outside AI provider?', 'D_data_access'],
    ['fs-onboard-01', 'renee', 'What restrictions apply to sending member IDs and pay stubs to an outside AI provider?', 'K_renee_dataout'],
    ['fs-onboard-01', 'tom', 'Are there limits on sharing a member\u2019s ID and pay stubs with a third-party AI service?', 'D_data_access'],
    ['hc-refill-01', 'kevin', 'How many messages does each clinic get in a typical day?', 'K_kevin_per_clinic'],
    ['hc-refill-01', 'grace', 'How many messages does each clinic get in a typical day?', 'K_grace_volume'],
    ['hc-refill-01', 'grace', 'On an ordinary day, how many messages come in at one clinic?', 'K_grace_volume'],
    ['hc-refill-01', 'kevin', 'What is the daily inbox volume for each site?', 'K_kevin_per_clinic'],
    ['hc-refill-01', 'grace', 'What is the daily inbox volume for each site?', 'K_grace_volume'],
    ['hc-refill-01', 'kevin', 'How much would we save per clinic if we cut the time per refill in half?', 'K_kevin_savings'],
  ];
  const flat = s => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  for (const [id, who, q, want] of PLAYED) {
    const sc = with_.find(s => s.id === id); if (!sc) continue;
    const R = newRound(sc), r = scriptedRef(sc, R, q, who), got = r.kind === 'redirect' ? '>' + r.redirect : r.id;
    check(got === want, `${id} ${who}: "${q}" reaches ${want} (got ${r.kind} ${got || ''})`);
    check(!flat(readFileSync(new URL(`../../scenarios/asked/${id}.yaml`, import.meta.url), 'utf8')).includes(flat(q)), `"${q}" is not among the wordings the matcher learns`);
    if (r.small) check(isFree(sc, R, r) && !r.hits.length, 'being sent to a colleague for small talk is free and finds nothing');
  }
}
// The same question twice gets the same finding, also with something else asked in between; "why?" still goes deeper.
{
  const put = (sc, R, q, who) => { const r = scriptedRef(sc, R, q, who); R.log.push({ i: R.log.length, to: who, q, kind: r.kind, id: r.id, hits: r.hits }); for (const h of r.hits) if (!R.found.includes(h)) R.found.push(h); return r; };
  let same = 0, asked = 0;
  for (const sc of with_) for (const f of sc.facts) for (const q of f.sample_questions || []) {
    if (/\bthat number\b/.test(q)) continue; // points back at the last answer, so it goes deeper
    const R = newRound(sc), a = put(sc, R, q, f.holder); if (a.kind !== 'fact') continue;
    for (const between of [null, 'How long have you worked here?']) { if (between) put(sc, R, between, f.holder); const b = put(sc, R, q, f.holder); asked++; if (b.kind === 'fact' && b.id === a.id) same++; else check(false, `${sc.id} ${f.holder}: "${q}" twice gets ${a.id} twice (got ${b.kind} ${b.id || ''})`); }
  }
  console.log(`the same question again: the same finding ${same} of ${asked} times`);
}
// A question about the person themselves is never passed on as a colleague's small talk, whoever has the best answer to it.
for (const sc of with_) for (const c of sc.cast) for (const q of ['What does a normal week look like for you?', 'What is your job here?', 'How is your day going?', 'What do you like about your work?', 'What do you do here?', 'How long have you worked here?', 'How did you end up here?', 'What are you most proud of?', 'What worries you most?', 'What would make your week easier?', 'Tell me about yourself.']) {
  const r = scriptedRef(sc, newRound(sc), q, c.id); check(!r.small, `${sc.id} ${c.id}: "${q}" is theirs to answer, not ${r.redirect}'s`);
}
// Small talk that is one person's, put to somebody else: they name the colleague, and a finding nobody asked for stays put.
{
  let put = 0, named = 0, gave = 0;
  for (const sc of with_) for (const x of read(`./asked/${sc.id}.json`).filter((x, i) => i % 2 && x.want.length === 1 && /^K_/.test(x.want[0]))) for (const c of sc.cast) {
    if (c.id === x.who) continue; const r = scriptedRef(sc, newRound(sc), x.q, c.id); put++; if (r.kind === 'redirect' && r.redirect === x.who) named++; if (r.kind === 'fact') gave++;
  }
  if (!only) { check(named / put >= 0.6, `a colleague's question is sent on ${named} times in ${put}`); check(gave / put <= 0.06, `a colleague's question gets a finding ${gave} times in ${put}`); }
  console.log(`a colleague's small talk: sent to the right person ${named}, given a finding ${gave}, of ${put}`);
}
console.log(bad ? `asked: ${bad} of ${n} failed` : `asked: ok (${n} checks)`); process.exit(bad ? 1 : 0);
