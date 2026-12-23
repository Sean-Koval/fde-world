// node tests/round/golive-companies.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { goLiveOn, playLive } from '../../game/src/core/golive.js';
import { newRound, upgradeRound } from '../../game/src/core/round-state.js';
import { score } from '../../game/src/core/scoring.js';
import { cleanBoard } from '../../game/src/core/steps/board.js';
import { launchWeek } from '../../game/src/core/steps/replay.js';

const companies = JSON.parse(readFileSync(new URL('../../game/src/data/scenarios.json', import.meta.url))).scenarios;
assert.equal(companies.length, 25);
const weak = cleanBoard({ nodes: [
  { id: 'i', k: 'in', t: 'Inbox' }, { id: 'm', k: 'step', who: 'model', t: 'Automatically handle everything' },
  { id: 'o', k: 'out', t: 'Done' },
], edges: [{ a: 'i', b: 'm' }, { a: 'm', b: 'o' }] });
const round = (sc, board) => ({ ...newRound(sc), work: { board }, curve: 1, curve2: 1 });
function finish(sc, R, pick) {
  const snapshot = JSON.stringify(R), picks = {};
  let run = playLive(sc, R);
  for (let guard = 0; run.waiting && guard < 20; guard++) {
    const last = run.beats.at(-1);
    assert.equal(last.key, run.waiting);
    assert.ok(last.choices.length >= 2);
    picks[run.waiting] = pick === 'last' ? last.choices.length - 1 : pick;
    const restored = upgradeRound(JSON.parse(JSON.stringify({ ...R, live: { at: run.beats.length, picks, engine: 'cases' } })), sc);
    run = playLive(sc, R, picks);
    assert.deepEqual(playLive(sc, restored, restored.live.picks), run, sc.id + ' after reload');
  }
  assert.equal(JSON.stringify(R), snapshot, sc.id + ' must not change a card or score');
  assert.ok(run.ending && !run.waiting);
  assert.deepEqual(run.weeks.map(w => w.week), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual([...new Set(run.beats.map(b => b.week))], [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.ok(run.weeks.every(w => w.apps > 0 && w.drop >= 0 && w.drop <= 100 && w.kept >= 0));
  assert.ok(Object.keys(picks).length >= 2);
  return { run, picks };
}
const openers = new Set();
for (const sc of companies) {
  assert.ok(goLiveOn(sc), sc.id + ' must offer go-live');
  assert.ok(!goLiveOn({ ...sc, checks: null }), 'hold back cases during server grading');
  const R = round(sc, cleanBoard(sc.steps.board)), W = round(sc, weak);
  const before = score(sc, structuredClone(R));
  const { run: good, picks } = finish(sc, R, 0), { run: bad } = finish(sc, W, 'last');
  openers.add(good.signoff);
  assert.deepEqual(score(sc, structuredClone({ ...R, live: { picks, end: true, done: true } })), before);
  assert.equal(good.ending.tone, 'good', sc.id);
  assert.equal(bad.ending.tone, 'bad', sc.id);
  assert.ok(good.kept > bad.kept, sc.id);
  for (const [d, run] of [[R, good], [W, bad]]) {
    for (const c of launchWeek(sc, structuredClone(d))) {
      const event = run.beats.find(b => b.beat.lever === c.id);
      assert.ok(event && event.text.includes(c.line), sc.id + ' must match its own launch replay ' + c.id);
      assert.equal(run.start[c.id], c.ok);
      assert.ok(event.cause?.quote || event.cause?.missing);
      assert.ok(event.beat.from === 'exec' || sc.cast.some(p => p.id === event.beat.from));
    }
  }
  const repaired = finish(sc, W, 0).run;
  assert.ok(repaired.weeks.at(-1).drop < bad.weeks.at(-1).drop, sc.id + ' must carry a fix forward');
  const old = { ...newRound(sc), design: sc.samples.design_strong, problem: sc.samples.problem_strong, plan: sc.samples.plan };
  if (!sc.go_live) {
    const text = finish(sc, old, 0).run, missing = finish(sc, { ...old, design: sc.samples.design_weak }, 'last').run;
    assert.ok(Object.values(text.start).filter(Boolean).length > Object.values(missing.start).filter(Boolean).length, sc.id + ' old text');
  }
  assert.equal(playLive(sc, newRound(sc)).none, true);
}
assert.equal(openers.size, 25);
// Exercise every incident, including ones that the usual weak board happens
// to pass. Discovery can change the order, so the response must follow the ID.
const releaseEffects = new Set(), offers = new Set(), reviewers = new Set(), victories = new Set();
for (const sc of companies) {
  const example = { ...sc, steps: { ...sc.steps, cases: sc.steps.cases.map(c => ({ ...c, checks: [{ k: 'reach', broke: 'Stopped here.' }] })) } };
  const R = round(example, cleanBoard({ nodes: [{ id: 'i', k: 'in', t: 'Inbox' }] }));
  const checked = finish(example, R, 1).run;
  const incidents = checked.beats.filter(e => e.beat.lever);
  assert.equal(incidents.length, sc.steps.cases.length);
  const signature = e => e.choices[1].text + e.choices[2].result;
  const reversed = { ...example, steps: { ...example.steps, cases: [...example.steps.cases].reverse() } };
  const again = playLive(reversed, R, Object.fromEntries(checked.beats.map(e => [e.key, 1])));
  for (const e of incidents) {
    assert.equal(e.choices.length, 3, sc.id + ' ' + e.key);
    assert.equal(signature(again.beats.find(b => b.key === e.key)), signature(e), sc.id + ' reordered');
    assert.ok(!releaseEffects.has(e.choices[2].result), sc.id + ' ' + e.key + ' needs its own consequence');
    releaseEffects.add(e.choices[2].result);
    for (const c of e.choices) {
      assert.doesNotMatch(c.text + c.result, /undefined|\[object Object\]/);
      assert.ok(c.text.length <= 105, sc.id + ' long button ' + c.text);
    }
  }
  assert.equal(new Set(incidents.map(e => e.choices[0].text)).size, incidents.length, sc.id + ' repairs');
  assert.equal(new Set(incidents.map(e => e.choices[1].text)).size, incidents.length, sc.id + ' checks');
  reviewers.add(incidents[0].choices[1].result);
  for (const e of checked.beats.filter(e => e.key.startsWith('size.'))) {
    offers.add(e.choices[0].text);
    assert.ok(e.choices.every(c => c.text.length <= 105));
  }
  const good = finish(sc, round(sc, cleanBoard(sc.steps.board)), 0).run;
  victories.add(good.ending.text.split(' In week eight')[0]);
}
assert.equal(offers.size, 50);
assert.equal(reviewers.size, 25);
assert.equal(victories.size, 25);
console.log('Distinct repair, review and fallout for ' + releaseEffects.size + ' cases, stable under reordering');
console.log('All 25 companies: eight weeks, strong and weak boards, legacy text, recovery, saved choices and unchanged scores');

// A viable mix of code and people gets the same launch as the original board.
for (const id of ['en-outage-01', 'rt-returns-01', 'tc-billing-01']) {
  const sc = companies.find(c => c.id === id), rules = cleanBoard(sc.steps.board);
  for (const n of rules.nodes) if (n.who === 'model') n.who = 'rules';
  assert.equal(finish(sc, round(sc, rules), 0).run.ending.tone, 'good', id);
}
// Older Larchmont saves already have numeric choice keys even if a drawing exists.
const bank = companies.find(c => c.id === 'fs-onboard-01');
const old = { ...newRound(bank), design: bank.samples.design_weak, problem: bank.samples.problem_weak,
  plan: { parts: ['Approve accounts automatically'], st: ['Now'] }, live: { at: 4, picks: {} } };
let classic = playLive(bank, old);
for (let i = 0; classic.waiting && i < 15; i++) {
  old.live.picks[classic.waiting] = classic.beats.at(-1).choices.length - 1;
  classic = playLive(bank, old, old.live.picks);
}
assert.equal(classic.ending.title, 'Shut down');
assert.match(classic.ending.text, /promised its examiners/);
assert.deepEqual(playLive(bank, { ...old, work: { board: bank.steps.board } }, old.live.picks), classic);
console.log('Rules with no model and in-progress Larchmont saves still work');

// Waiting on expansion buys staff time. Use it to repair the next failed
// case without pulling the whole week's work off the new route.
const college = companies.find(c => c.id === 'ed-advising-01');
const risky = round(college, weak);
const reserve = {}, expand = {};
for (const c of launchWeek(college, structuredClone(risky))) {
  reserve['case.' + c.id] = expand['case.' + c.id] = 1;
}
reserve['size.2'] = 1; expand['size.2'] = 0;
const loose = playLive(college, risky, expand), careful = playLive(college, risky, reserve);
const nextMiss = loose.beats.find(e => e.week > 2 && e.beat.tone === 'bad' && e.choices.length);
assert.ok(nextMiss);
reserve[nextMiss.key] = expand[nextMiss.key] = 0;
assert.equal(playLive(college, risky, expand).weeks[nextMiss.week - 1].pause, true);
assert.equal(playLive(college, risky, reserve).weeks[nextMiss.week - 1].pause, false);
assert.ok(careful.weeks[1].apps < loose.weeks[1].apps);
console.log('Holding expansion reserves time for the next repair');

// A release has already happened by the time the sponsor offers more capacity.
// The decision covers future repeats, even after restoring a mid-week save.
for (const sc of companies) {
  const R = round(sc, weak);
  const allStaff = finish(sc, R, 1);
  for (const week of [2, 5]) {
    const incident = allStaff.run.beats.find(e => e.week === week && e.beat.lever && e.choices.length);
    assert.ok(incident, sc.id + ' needs an incident to reproduce week ' + week);
    const picks = { ...allStaff.picks, [incident.key]: 2 };
    if (week === 5) picks['size.2'] = 0;
    const run = playLive(sc, R, picks);
    const expected = week === 2 ? 1 : 2;
    assert.equal(run.weeks[week - 1].returned, expected, sc.id + ' week ' + week);
    assert.equal(run.weeks[week].returned, 0, sc.id + ' staff cover repeats');
    assert.equal(run.weeks.reduce((n, w) => n + w.returned, 0), expected);
    assert.equal(run.handled[incident.beat.lever], 'checked by staff');
    const reviews = run.weeks.reduce((n, w) => n + w.apps - w.kept - w.returned, 0);
    assert.ok(run.ending.text.includes(reviews + ' needed extra review and ' + expected + ' came back after release.'));
    const restored = upgradeRound(JSON.parse(JSON.stringify({ ...R, live: { at: 3, picks, engine: 'cases' } })), sc);
    assert.deepEqual(playLive(sc, restored, restored.live.picks), run);
  }
}
const firstWeek = finish(college, risky, 1).run.beats.filter(e => e.week === 1 && e.choices.length);
assert.equal(firstWeek.length, 2);
for (const [a, b] of [[2, 0], [0, 2]]) {
  const stopped = playLive(college, risky, { ...reserve, [firstWeek[0].key]: a, [firstWeek[1].key]: b });
  assert.equal(stopped.weeks[0].pause, true);
  assert.equal(stopped.weeks[0].returned, 1, 'a repair can only stop the unreleased work');
  assert.equal(stopped.weeks[1].returned, 1, 'a repeat already released before the reserve counts once');
  assert.equal(stopped.weeks[2].returned, 0);
}
console.log('Returns survive a reserve, a pause and a reload without double counting');

// "Have an associate hand it to an associate": nobody is asked to do a thing and named again as the one who does it
const ROLE = /\b(adjuster|associate|lawyer|licensed|underwrit|dispatcher)/g; let by = 0;
for (const sc of companies) {
  const run = finish(sc, round(sc, weak), 'last').run;
  for (const c of run.beats.flatMap(b => b.choices || [])) {
    assert.ok(!/^Have /.test(c.text) || (c.text.match(ROLE) || []).length < 2, sc.id + ': ' + c.text);
    by += /^Do it by hand/.test(c.text);
  }
}
assert.ok(by >= 5, 'the plain wording is used');
console.log('Nobody is asked to hand work to themselves (' + by + ' answers say it is done by hand)');
