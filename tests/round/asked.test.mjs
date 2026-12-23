// People who can say what they know (YAML `knows`, scenarios/asked/<id>.yaml, core/asked.js): a precise question reaches the
// thing it asks about, small answers are free, earn nothing and give nothing away, and starters still earn nothing.
// tests/round/asked/<id>.json: questions by writers who saw only what a player sees, labeled by a reader. Each is measured with
// itself left out of the wordings the matcher knows, so a question never vouches for itself.
import { readFileSync } from 'node:fs';
import { scriptedRef, refText, refereePrompt, aiRef } from '../../game/src/core/referee.js';
import { newRound } from '../../game/src/core/round-state.js';
import { roundPack } from '../../game/src/core/packs.js';

const read = p => JSON.parse(readFileSync(new URL(p, import.meta.url)));
const all = read('../../game/src/data/scenarios.json').scenarios, only = process.argv[2];
let n = 0, bad = 0; const check = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const nums = s => (String(s).toLowerCase().replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?/g) || []).map(Number);
const with_ = all.filter(s => s.asked && (!only || s.id === only));
check(with_.length >= 1, 'at least one company reads questions this way');
for (const sc of with_) {
  const secret = new Set(sc.facts.flatMap(f => [...nums(f.text), ...nums((f.follow_up || {}).text || '')]).filter(x => x > 12));
  for (const c of sc.cast) for (const k of c.knows || []) {
    const w = k.say.split(/\s+/).length; check(w >= 6 && w <= 50, `${sc.id} ${k.id}: ${w} words`);
    for (const x of nums(k.say)) check(!secret.has(x), `${sc.id} ${k.id} gives away ${x}`);
    check(!/\u2014|\u2013/.test(k.say), `${sc.id} ${k.id}: no dashes`);
    const R = newRound(sc), r = scriptedRef(sc, R, k.sample_questions[0], c.id);
    check(r.id === k.id, `${sc.id} ${c.id}: "${k.sample_questions[0]}" reaches ${k.id} (got ${r.kind} ${r.id || ''})`);
    if (r.id === k.id) { check(r.kind === 'aside' && !r.hits.length, `${k.id} earns nothing`); check(refText(sc, R, r, c.id) === k.say, `${k.id} is said as written`); }
  }
  for (const [id, qs] of Object.entries(sc.asked)) check(qs.length >= 15, `${sc.id} ${id} has only ${qs.length} wordings`);
  let hit = 0; const L = read(`./asked/${sc.id}.json`).filter(x => x.want.length);
  for (const x of L) { const r = scriptedRef(sc, newRound(sc), x.q, x.who, true); const id = /^A_/.test(r.id || '') ? r.id.replace('A_', `A_${x.who}_`) : r.id; if (x.want.includes(id)) hit++; }
  check(L.length >= 60 && hit / L.length >= 0.72, `${sc.id}: precise questions reach what they ask about (${hit} of ${L.length})`);
  console.log(`${sc.id}: ${hit} of ${L.length} questions reach what they ask about`);
  // A server round never sends the small answers or the wordings to the page.
  const pack = JSON.stringify(roundPack(sc)); check(!pack.includes('"knows"') && !pack.includes('"asked"'), `${sc.id}: a server round keeps them back`);
  // With a model as referee, the small answers are on its list and come back as free answers.
  const who = sc.cast.find(c => (c.knows || []).length), k = who.knows[0];
  check(refereePrompt(sc, newRound(sc), 'x', who.id).includes(k.id), 'the model referee is offered the small answers');
  const r = await aiRef({ json: async () => ({ earn: k.id }) }, sc, newRound(sc), k.sample_questions[0], who.id);
  check(r.kind === 'aside' && r.id === k.id && !r.hits.length, 'and its pick is a free answer');
}
console.log(bad ? `asked: ${bad} of ${n} failed` : `asked: ok (${n} checks)`); process.exit(bad ? 1 : 0);
