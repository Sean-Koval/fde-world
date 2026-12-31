// A go-live round keeps the rules it started with, and the ending says what really happened to the team.
//   node tests/round/golive-saves.test.mjs
// saves/golive.json holds rounds saved under the first rules (ef216eb) and the second (bff9974): at an incident, at an offer to
// grow and on "After eight weeks". None of them carries a rules number, because those versions didn't write one.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { playLive, rulesOf, RULES, WEEKS } from '../../game/src/core/golive.js';
import { newRound, upgradeRound } from '../../game/src/core/round-state.js';
import { score } from '../../game/src/core/scoring.js';
import { cleanBoard } from '../../game/src/core/steps/board.js';
const json = p => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const companies = json('../../game/src/data/scenarios.json').scenarios, saves = json('./saves/golive.json');
const BOARDS = {
  weak: () => ({ nodes: [{ id: 'i', k: 'in', t: 'Inbox' }, { id: 'm', k: 'step', who: 'model', t: 'Automatically handle everything' }, { id: 'o', k: 'out', t: 'Done' }], edges: [{ a: 'i', b: 'm' }, { a: 'm', b: 'o' }] }),
  watched: () => ({ nodes: [{ id: 'i', k: 'in', t: 'Inbox' }, { id: 'm', k: 'step', who: 'model', t: 'Draft an answer' }, { id: 'p', k: 'step', who: 'person', t: 'Read the draft' }, { id: 'o', k: 'out', t: 'Done' }], edges: [{ a: 'i', b: 'm' }, { a: 'm', b: 'p' }, { a: 'p', b: 'o' }] }),
  own: sc => sc.steps.board,
};
const round = (sc, board, more = {}) => ({ ...newRound(sc), started: 1, work: { board: cleanBoard(BOARDS[board](sc)) }, curve: 1, curve2: 1, ...more });
const seen = {};
for (const s of saves) {
  const sc = companies.find(c => c.id === s.id), say = `rules ${s.rules} ${s.id} ${s.board} ${s.what}`;
  const R = upgradeRound(JSON.parse(JSON.stringify(round(sc, s.board, { started: s.started, live: { ...s.live, done: false, engine: 'cases' } }))), sc);
  const before = score(sc, structuredClone({ ...R, live: null }));
  assert.equal(rulesOf(sc, R), s.rules, say + ' is recognised');
  const run = playLive(sc, R, R.live.picks);
  assert.equal(run.waiting, s.see.waiting, say); assert.equal(run.ending?.title ?? null, s.see.title, say + ' ends the same way');
  assert.deepEqual(run.weeks.map(w => [w.apps, w.kept, w.returned]), s.see.weeks, say + ' keeps its numbers');
  assert.deepEqual(run.beats.filter(e => e.pick !== null).map(e => [e.key, e.week]), s.see.decided, say + ' keeps every decision in its week');
  if (s.live.end) { assert.ok(run.ending && !run.waiting, say + ' stays finished'); assert.equal(R.live.at, run.beats.length, say); }
  // Once the screen has written the number down, the answer no longer rests on the date or the buttons.
  R.live.rules = s.rules; R.started = 0; assert.deepEqual(playLive(sc, R, R.live.picks), run, say + ' after the number is saved');
  assert.deepEqual(score(sc, structuredClone(R)), before, say + ' scores the same');
  seen[s.rules + s.what] = (seen[s.rules + s.what] || 0) + 1;
}
for (const k of ['1incident', '1offer', '1end', '2incident', '2offer', '2end']) assert.ok(seen[k] >= 3, k + ' saves: ' + seen[k]);
console.log(`${saves.length} saves from the first and second rules keep their weeks, decisions and endings`);

// Play today's rules to the end. choose(event, n) returns a position.
function play(sc, board, choose) {
  const R = round(sc, board), picks = {}; let run = playLive(sc, R), n = 0;
  while (run.waiting) { picks[run.waiting] = choose(run.beats.at(-1), n++); run = playLive(sc, R, picks); }
  return { run, picks, R };
}
assert.equal(rulesOf(companies[0], round(companies[0], 'weak')), RULES);
// Weeks that have begun keep their rules before anything is decided (KAN-805): the first incident is on the screen, with its buttons.
// A go-live that hasn't begun, or a round that has none yet, plays by today's.
const DAY = Date.UTC(2026, 11, 23, 4, 16);
for (const sc of companies) for (const [started, rules, buttons] of [[DAY - 1, 1, 3], [DAY, 2, 4]]) {
  const R = round(sc, 'weak', { started, live: { at: 1, picks: {}, end: false, done: false, engine: 'cases' } });
  assert.equal(rulesOf(sc, R), rules, sc.id + ' keeps the rules it began with'); assert.equal(playLive(sc, R).beats.at(-1).choices.length, buttons, sc.id);
  R.live.at = 0; assert.equal(rulesOf(sc, R), RULES, sc.id + ' has not begun yet');
  R.live.rules = 3; assert.equal(rulesOf(sc, R), RULES, sc.id + ' has not begun yet, whatever the save says'); R.live.at = 1; assert.equal(rulesOf(sc, R), 3, sc.id + ' has begun');
}
const size = e => e.key.startsWith('size.'), fits = { stop: new Set(), offer: 0 };
for (const sc of companies) {
  // Two offers always get an answer, and week eight never reports work after itself.
  const paused = play(sc, 'weak', () => 0), small = play(sc, 'own', e => size(e) ? 1 : e.fit), staffed = play(sc, 'weak', e => size(e) ? 1 : 1);
  for (const [name, { run }] of Object.entries({ paused, small, staffed })) {
    assert.equal(run.beats.filter(size).length, 2, `${sc.id} ${name}: both offers are answered`);
    for (const e of run.beats.filter(e => size(e) && e.week === WEEKS)) {
      fits.offer++; assert.match(e.text, /eight weeks are up/, sc.id);
      for (const c of e.choices) { assert.match(c.result, /nothing here was tried/, sc.id); assert.doesNotMatch(c.result, /went in without|next week|glad of the time/i, sc.id); assert.ok(c.text.length <= 112, c.text); }
    }
    for (const e of run.beats.filter(e => size(e) && e.week === WEEKS - 1)) assert.doesNotMatch(e.choices[1].result, /two weeks later/, sc.id);
    const sum = k => run.weeks.reduce((a, w) => a + k(w), 0);
    assert.deepEqual([run.tally.stops, run.tally.misses, run.tally.stood, run.tally.reviews], [sum(w => +w.pause), sum(w => w.returned), sum(w => w.stood), sum(w => w.apps - w.kept - w.returned - w.stood)], sc.id + ' tally');
  }
  // Kept small on purpose, and never a second look: no second shift. Seven stopped weeks: never the same answer as that one.
  assert.equal(small.run.ending.title, 'A small pilot', sc.id); assert.equal(small.run.tally.reviews + small.run.tally.stood + small.run.tally.misses + small.run.tally.stops, 0, sc.id);
  assert.match(small.run.ending.text, /clean for all eight weeks/); assert.doesNotMatch(small.run.ending.text, /second check|already gone wrong/);
  assert.notEqual(paused.run.ending.title, small.run.ending.title, sc.id); assert.match(paused.run.ending.text, /stood still in \w+ of the eight weeks/, sc.id);
  // An incident that got out stays out: the ending says so, and staff only ever catch the next ones.
  assert.match(staffed.run.ending.text, /already gone wrong by the time you heard/, sc.id);
  // Every incident at a company gets its own answer, whichever move is made.
  for (let i = 0; i < 4; i++) { const said = play(sc, 'weak', e => size(e) ? 1 : i).run.beats.filter(e => e.beat.lever && e.pick !== null).map(e => e.choices[i].result); assert.equal(new Set(said).size, said.length, `${sc.id}: move ${i} repeats an answer`); for (const t of said) if (i === 1) assert.doesNotMatch(t, /before release/); }
}
// A board of keyboard mash has nothing to run, so there are no weeks and no "steady" for it. A round that was already in those weeks
// when this came in keeps them. Short, plain labels are enough to launch, and so is one step that says something.
const board = (...l) => cleanBoard({ nodes: l.map((t, i) => ({ id: 'n' + i, k: i ? i === l.length - 1 ? 'out' : 'step' : 'in', t, ...(i && i < l.length - 1 ? { who: i % 2 ? 'model' : 'person' } : {}) })), edges: l.slice(1).map((_, i) => ({ a: 'n' + i, b: 'n' + (i + 1) })) });
for (const sc of companies) {
  const R = b => ({ ...round(sc, 'weak'), work: { board: b } });
  for (const b of [board('asdf', 'asdf', 'asdf', 'asdf'), board('Inbox', 'asdf', 'qwerty', 'Done'), board('x', 'lkjh', 'zxcv asdf', 'x')]) {
    const run = playLive(sc, R(b)); assert.ok(run.none && !run.beats.length && !run.waiting, sc.id + ' runs a board that says nothing'); assert.equal(run.ending.title, 'Nothing to launch'); assert.match(run.ending.text, /steps on your board don’t say/);
    const kept = playLive(sc, { ...R(b), live: { at: 1, picks: {}, engine: 'cases', rules: 3 } }); assert.ok(!kept.none && kept.waiting, sc.id + ' keeps weeks that had started');
  }
  for (const b of [board('Inbox', 'Read it', 'Check', 'Reply'), board('In', 'Sort', 'Review', 'Out'), board('asdf', 'asdf', 'Nurse checks it', 'asdf'), sc.steps.board && cleanBoard(sc.steps.board)]) assert.ok(!playLive(sc, R(b)).none, sc.id + ' launches a board with something on it');
}
console.log('A board of nonsense has nothing to launch, and rounds already under way keep their weeks');
assert.ok(fits.offer >= 25, 'offers that waited until the handover: ' + fits.offer);
// Every ending but the best says what the sponsor would have to see next, and none says the pilot stayed small when it grew (KAN-801).
// A pilot from the second rules that was offered more work in week eight says nothing about the week after (KAN-804).
const endings = {}, lateOld = new Set(); let turn = 1; const roll = n => (turn = (turn * 48271) % 2147483647) % n;
for (const sc of companies) for (const rules of [2, 4]) for (let i = 0; i < 40; i++) {
  const R = round(sc, i % 4 ? 'weak' : 'own', { live: { at: 1, picks: {}, engine: 'cases', rules } }), picks = {}; let run = playLive(sc, R);
  while (run.waiting) { const e = run.beats.at(-1); picks[run.waiting] = roll(5) < i % 6 ? e.fit : roll(e.choices.length); run = playLive(sc, R, picks); }
  if (rules === 2) { for (const e of run.beats.filter(e => size(e) && e.week === WEEKS)) for (const c of e.choices) { lateOld.add(sc.id); assert.doesNotMatch(c.result, /next week|two weeks later|can follow|glad of the time|everybody asked/i, sc.id); } continue; }
  const t = run.ending.text, grew = run.tally.grown, names = run.beats.filter(size).length; endings[run.ending.title] = (endings[run.ending.title] || 0) + 1; assert.equal(names, 2);
  if (run.ending.tone !== 'good') assert.match(t, /[Bb]efore (another try|that check can go|adding|taking on)[^.]* (the sponsor )?wants to|[Bb]efore [^.]*, the sponsor wants|wants that before/, `${sc.id}: ${t}`);
  if (run.ending.title === 'A small pilot') assert.equal(/not seen it take on anything else/.test(t), !grew, `${sc.id}: ${t}`);
}
for (const k of ['Back to the old process', 'Still on a second shift', 'Only just steady', 'A small pilot', 'Cleared for expansion']) assert.ok(endings[k] >= 5, `${k}: ${endings[k]}`);
assert.ok(lateOld.size >= 10, 'old pilots with an offer in week eight: ' + lateOld.size);
console.log(`Endings tell a small pilot from a shaky one at all ${companies.length} companies, and ${fits.offer} late offers became advice`);
