// The notebook the player keeps: the same five headings at every company, filled only by the player, never scored, and
// silent about what they haven't been told. Usage: node tests/round/notes.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { newRound, upgradeRound } from '../../game/src/core/round-state.js';
import { scriptedRef, refText } from '../../game/src/core/referee.js';
import { judgeRound } from '../../game/src/core/scoring.js';
import { workOf, cleanWork } from '../../game/src/core/steps/work.js';
import { HEADS, fileNote, writeNote, entries, under, counts, addAsk, cleanNotes, notesOf, figures, emptyLine } from '../../game/src/core/steps/notes.js';

const scenarios = JSON.parse(fs.readFileSync(new URL('../../game/src/data/scenarios.json', import.meta.url), 'utf8')).scenarios;
function ask(sc, R, who, q) { const ref = scriptedRef(sc, R, q, who), i = R.log.length; R.log.push({ i, to: who, q, a: refText(sc, R, ref, who), hits: ref.hits, kind: ref.kind, id: ref.id }); ref.hits.forEach(h => { if (!R.found.includes(h)) R.found.push(h); }); return ref; }

for (const sc of scenarios) {
  const R = newRound(sc); for (const f of sc.facts) ask(sc, R, f.holder, (f.sample_questions || [f.hint_q])[0]);
  const landed = R.log.filter(l => l.hits.length); assert.ok(landed.length > 2, `${sc.id}: questions land`);
  // The counts come from what was filed and nothing else.
  assert.deepEqual(counts(R), { wrong: 0, number: 0, work: 0, limit: 0, way: 0 }, `${sc.id}: nothing filed, nothing counted, whatever was found`);
  // From tier 3 up the notebook never brings an answer forward by itself.
  if (sc.tier >= 3) assert.equal(entries(sc, R).length, 0, `${sc.id}: an answer that earned something is not singled out`);
  else assert.ok(entries(sc, R).length >= landed.length - 2, `${sc.id}: flagged findings wait to be put under a heading`);
  // Filing is the player's: any answer goes under any heading, moves, and comes out. It is a pinned answer too.
  const key = 'l' + landed[0].i; fileNote(R, key, 'number'); writeNote(R, key, '  Two in five   stop there'); assert.deepEqual(notesOf(R).items[key], { h: 'number', t: 'Two in five stop there' }); assert.deepEqual(R.pins, [landed[0].i]);
  fileNote(R, key, 'work'); assert.equal(under(sc, R, 'number').length, 0); assert.equal(under(sc, R, 'work')[0].own, 'Two in five stop there', 'your line moves with it');
  // Nothing in it is worth points.
  const plain = JSON.parse(JSON.stringify(R)); plain.pins = []; plain.work.notes = { items: {}, asks: [], ok: [] };
  for (const r of [R, plain]) Object.assign(r, { problem: { ...sc.samples.problem_strong } });
  assert.deepEqual(judgeRound(sc, R).fin, judgeRound(sc, plain).fin, `${sc.id}: a full notebook scores what an empty one does`);
  fileNote(R, key, 'work'); assert.deepEqual([notesOf(R).items, R.pins], [{}, []], 'pressing it again takes it out');
}
assert.equal(new Set(HEADS.map(h => h[0])).size, 5);
// A round saved before the notebook had headings: its pins are there, waiting for one.
{ const sc = scenarios.find(s => s.tier >= 3), R = newRound(sc); ask(sc, R, sc.cast[0].id, 'How does your day go?'); R.pins = [0]; delete R.work; const old = upgradeRound(JSON.parse(JSON.stringify(R)), sc); assert.equal(workOf(old).notes.asks.length, 0); const e = entries(sc, old); assert.equal(e.length, 1); assert.equal(e[0].h, ''); }
// The headings left empty are named when they stop asking, by a player who files things at all.
{ const R = newRound(scenarios[0]); assert.equal(emptyLine(R), ''); fileNote(R, 'l0', 'wrong'); fileNote(R, 'l1', 'work'); fileNote(R, 'l2', 'way'); assert.equal(emptyLine(R), 'Nothing in your notebook under "The number" or "What must not break".'); fileNote(R, 'l3', 'number'); fileNote(R, 'l4', 'limit'); assert.equal(emptyLine(R), ''); }
// Questions of their own, once each.
{ const R = newRound(scenarios[0]); assert.ok(addAsk(R, ' Who signs it off? ')); assert.ok(!addAsk(R, 'Who signs it off?')); assert.ok(!addAsk(R, '   ')); assert.equal(notesOf(R).asks.length, 1); }
// From outside the page: right types and sizes, nothing else.
{ const big = 'x'.repeat(5000), n = cleanNotes({ items: { l0: { h: 'wrong', t: big, z: 1 }, 'l1': { h: 'nope', t: 'a' }, '__proto__x': { h: 'wrong' }, l2: { h: 'work', t: 7 } }, asks: [{ t: big, done: 'yes' }, null, { t: 5 }], ok: ['s0', 4], extra: big });
  assert.deepEqual(Object.keys(n), ['items', 'asks', 'ok']); assert.deepEqual(Object.keys(n.items), ['l0', 'l2']); assert.equal(n.items.l0.t.length, 240); assert.equal(n.items.l2.t, ''); assert.equal(n.asks.length, 1); assert.deepEqual(n.ok, ['s0']);
  for (const bad of [null, 5, 'x', [], { items: [] }]) assert.deepEqual(cleanNotes(bad), { items: {}, asks: [], ok: [] }); assert.deepEqual(cleanWork({ notes: { ok: ['n1'] } }).notes.ok, ['n1']); }
assert.deepEqual(figures('About 60% by June, and that is $1.2 million, or 14 working days.'), ['60%', '$1.2 million', '14 working days']);
console.log(`ok   the notebook: five headings, the player's own notes, no points and no giveaways (${scenarios.length} companies)`);
