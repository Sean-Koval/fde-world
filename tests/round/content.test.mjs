// The content bar (docs/CONTENT_BAR.md) as checks: people who sound like themselves, facts said the way a person says
// them, and answers that differ from company to company, so a round can't be won by habit.
// Usage: node tests/round/content.test.mjs [scenario id]   (with an id: only that company's own checks)
import { readFileSync, existsSync } from 'node:fs';
import { shapeScore, bestShapes, SHAPES } from '../../game/src/core/shape.js';
import { judgeGate, lowCeiling } from '../../game/src/core/evals.js';
import { scriptedRef, refText } from '../../game/src/core/referee.js';
import { newRound } from '../../game/src/core/round-state.js';

const data = JSON.parse(readFileSync(new URL('../../game/src/data/scenarios.json', import.meta.url)));
const only = process.argv[2], all = data.scenarios, list = only ? all.filter(s => s.id === only) : all;
let n = 0, bad = 0; const check = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };
const wc = s => String(s || '').trim().split(/\s+/).filter(Boolean).length;
const nums = s => new Set((String(s || '').toLowerCase().replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?/g) || []).map(Number));
const done = sc => sc.cast.every(c => c.lines && c.asides);

// Phrases that make every contact sound like the same narrator. "It isn't X. It's Y." and tidy aphorisms are the worst.
const TICS = [
  /\bisn'?t the (problem|issue|hard part|story)\b[^.]{0,40}\.\s*(it'?s|the)\b/i, /\bthat'?s where (it|things) (gets?|goes?) (interesting|wrong)\b/i,
  /\bhonestly\b[,.]/i, /\bto be (honest|fair|frank),/i, /\bat the end of the day\b/i, /\bgame.?chang/i, /\bpain points?\b/i, /\bdeep dive\b/i, /\bleverag/i,
  /\bseamless/i, /\brobust\b/i, /\bholistic/i, /\u2014|\u2013/, /\bnot just [^.,]{2,40}, (but|it'?s)\b/i,
];
for (const sc of list.filter(done)) {
  const said = [];
  for (const c of sc.cast) {
    const mine = [c.greet, c.broad, c.if_pitched, ...Object.values(c.lines).flat(), ...Object.values(c.asides), ...(c.red_herrings || []).map(r => r.text)];
    said.push(...mine.map(t => [c.id, t]));
    // Lines that earn nothing never carry a fact's number or point at one.
    const own = sc.facts.filter(f => f.kind !== 'bonus'), secret = new Set(own.flatMap(f => [...nums(f.text)]).filter(x => x > 12));
    for (const t of [...Object.values(c.lines).flat(), ...Object.values(c.asides)]) for (const x of nums(t)) check(!secret.has(x), `${sc.id} ${c.id}: "${t}" gives away ${x}`);
    for (const [k, v] of Object.entries(c.asides)) check(wc(v) >= 6 && wc(v) <= 45, `${sc.id} ${c.id}: aside ${k} is ${wc(v)} words`);
    for (const [k, v] of Object.entries(c.lines)) for (const t of v) check(wc(t) <= 32, `${sc.id} ${c.id}: ${k} line is ${wc(t)} words`);
  }
  for (const f of sc.facts) {
    said.push([f.holder, f.say]); if (f.partial) said.push([f.holder, f.partial.text]); if (f.follow_up) said.push([f.holder, f.follow_up.say || f.follow_up.text]);
    check(wc(f.say) <= 70, `${sc.id} ${f.id}: said in ${wc(f.say)} words, a person would stop sooner (70 at most)`);
    check((f.sample_questions || []).length >= 4, `${sc.id} ${f.id}: ${f.sample_questions.length} sample questions, 4 or more ways to ask`);
    // The notebook record and the spoken line carry the same figures (small counts may be words out loud).
    const a = nums(f.text), b = nums(f.say);
    for (const x of b) check(a.has(x), `${sc.id} ${f.id}: says ${x}, the record doesn't`);
    if (f.partial) for (const x of nums(f.partial.text)) check(!a.has(x), `${sc.id} ${f.id}: the vague answer gives away ${x}`);
  }
  // Every finding and follow-up has to fit in the question budget at the tiers where the budget is roomy.
  const ups = sc.facts.filter(f => f.follow_up).length;
  check(sc.facts.length + ups <= Math.max(sc.brief.question_budget, 12), `${sc.id}: ${sc.facts.length} facts and ${ups} follow-ups don't fit ${sc.brief.question_budget} questions`);
  for (const [who, t] of said) for (const re of TICS) check(!re.test(t || ''), `${sc.id} ${who}: a writer's habit (${re.source.slice(0, 40)}): "${String(t).slice(0, 90)}"`);
  check(new Set(said.map(x => x[1])).size === said.length, `${sc.id}: someone repeats a line`);
  check(sc.answer_key.design.shape_fit && bestShapes(sc).length >= 1, `${sc.id}: shape_fit is missing`);
  const f = `scenarios/floors/${sc.id}.yaml`; void existsSync(f);
}
if (!only) {
  // Nobody shares a line with a contact at another company.
  const seen = new Map();
  for (const sc of all.filter(done)) for (const c of sc.cast) for (const t of [c.greet, c.broad, c.if_pitched, ...Object.values(c.lines).flat(), ...Object.values(c.asides)]) {
    const k = t.toLowerCase().replace(/[^a-z ]/g, ''); check(!seen.has(k) || seen.get(k) === sc.id + c.id, `${sc.id} ${c.id} and ${seen.get(k)} say the same: "${t}"`); seen.set(k, sc.id + c.id);
  }
  const ready = all.filter(done);
  console.log(`companies with their own voices: ${ready.length} of ${all.length}`);
  if (ready.length === all.length) {
    const count = f => all.filter(f).length, first = s => String(s.ship.options[s.ship.correct]).toLowerCase();
    const yes = count(s => /^(yes|ship|roll|switch|use)/.test(first(s))), no = count(s => /^(no\b|not\b)/.test(first(s)));
    check(yes >= 6 && no <= 14, `ship answers: ${yes} yes, ${no} no or not yet`);
    const g = all.map(judgeGate), gate = x => g.filter(y => y === x).length;
    check(gate('yes') >= 4 && gate('backstop') >= 6 && gate('no') <= 14, `judges: ${gate('yes')} can gate, ${gate('backstop')} with a backstop, ${gate('no')} can't`);
    check(count(lowCeiling) >= 2, 'at least two sets whose labels come first');
    for (const [name] of SHAPES) check(count(s => shapeScore(s, name) === 4) >= 2, `"${name}" is a right answer at two companies or more (${count(s => shapeScore(s, name) === 4)})`);
    check(count(s => shapeScore(s, SHAPES[0][0]) < 4) >= 4, 'a fixed workflow is not always a 4');
    check(count(s => s.scope_push && s.scope_push.take_it) >= 4, 'some asks are worth taking');
  }
}
// Questions people really ask, written by someone who never saw the keyword lists (tests/round/natural.json).
const nat = new URL('./natural.json', import.meta.url);
if (existsSync(nat)) { // a floor, so later wording edits can't quietly make people deaf again
  const N = JSON.parse(readFileSync(nat)); let hit = 0, tot = 0; const miss = [];
  for (const sc of list) for (const q of N[sc.id] || []) {
    const R = newRound(sc); R.found = (sc.facts.find(f => f.id === q.want.replace('+', '')) || { requires: [] }).requires.slice(); if (q.want.endsWith('+')) { const f = sc.facts.find(x => x.id === q.want.slice(0, -1)); R.found.push(f.id); R.log.push({ i: 0, to: q.who, q: f.hint_q, a: f.say, kind: 'fact', id: f.id, hits: [f.id] }); }
    const r = scriptedRef(sc, R, q.q, q.who); void refText; tot++; if ((r.hits || []).includes(q.want)) hit++; else miss.push(`${sc.id} ${q.who} wants ${q.want}, got ${r.kind} ${r.id || r.redirect || ''}: ${q.q}`);
  }
  if (tot && !only) check(hit / tot >= 0.78, `plain questions reach the right fact at least 78% of the time (${Math.round(100 * hit / tot)}%)`);
  if (tot) { console.log(`natural questions answered: ${hit} of ${tot} (${Math.round(100 * hit / tot)}%)`); if (only) miss.forEach(m => console.log('  miss', m)); }
}
console.log(bad ? `content: ${bad} of ${n} failed` : `content: ok (${n} checks)`);
process.exit(bad ? 1 : 0);
