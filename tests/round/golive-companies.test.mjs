// node tests/round/golive-companies.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { goLiveOn, playLive, RULES } from '../../game/src/core/golive.js';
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
    // 'fit': the move the situation asks for. 'wrong': always another one. Which fits is checked in golive-choices.test.mjs.
    picks[run.waiting] = pick === 'fit' ? last.fit : pick === 'wrong' ? (last.fit === 2 ? 0 : 2) : pick;
    const restored = upgradeRound(JSON.parse(JSON.stringify({ ...R, live: { at: run.beats.length, picks, engine: 'cases', rules: RULES } })), sc);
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
  const { run: good, picks } = finish(sc, R, 'fit'), { run: bad } = finish(sc, W, 'wrong');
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
  const repaired = finish(sc, W, 'fit').run;
  assert.ok(repaired.weeks.at(-1).drop < bad.weeks.at(-1).drop, sc.id + ' must carry a fix forward');
  const old = { ...newRound(sc), design: sc.samples.design_strong, problem: sc.samples.problem_strong, plan: sc.samples.plan };
  if (!sc.go_live) {
    const text = finish(sc, old, 'fit').run, missing = finish(sc, { ...old, design: sc.samples.design_weak }, 'wrong').run;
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
  const signature = e => e.say + e.choices.map(c => c.text).join();
  const reversed = { ...example, steps: { ...example.steps, cases: [...example.steps.cases].reverse() } };
  const again = playLive(reversed, R, Object.fromEntries(checked.beats.map(e => [e.key, 1])));
  for (const e of incidents) {
    assert.equal(e.choices.length, 4, sc.id + ' ' + e.key);
    assert.equal(signature(again.beats.find(b => b.key === e.key)), signature(e), sc.id + ' reordered');
    assert.ok(!releaseEffects.has(e.choices[2].result), sc.id + ' ' + e.key + ' needs its own consequence');
    releaseEffects.add(e.choices[2].result);
    for (const c of e.choices) {
      assert.doesNotMatch(c.text + c.result, /undefined|\[object Object\]/);
      assert.ok(c.text.length <= 112, sc.id + ' long button ' + c.text);
    }
  }
  assert.equal(new Set(incidents.map(e => e.say)).size, incidents.length, sc.id + ' situations');
  assert.equal(new Set(incidents.map(e => e.choices[3].text)).size, incidents.length, sc.id + ' groups');
  reviewers.add(incidents[0].choices.map(c => c.text + c.result).join());
  for (const e of checked.beats.filter(e => e.key.startsWith('size.'))) {
    offers.add(e.text);
    assert.ok(e.choices.every(c => c.text.length <= 112));
  }
  const good = finish(sc, round(sc, cleanBoard(sc.steps.board)), 'fit').run;
  victories.add(good.ending.text.split(/ \d+ of your /)[0]);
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
  assert.equal(finish(sc, round(sc, rules), 'fit').run.ending.tone, 'good', id);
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

// Waiting on an offer saves time. Spent on the next stop, it costs half a week instead of a whole one.
const watched = cleanBoard({ nodes: [
  { id: 'i', k: 'in', t: 'Inbox' }, { id: 'm', k: 'step', who: 'model', t: 'Draft an answer' },
  { id: 'p', k: 'step', who: 'person', t: 'Read the draft' }, { id: 'o', k: 'out', t: 'Done' },
], edges: [{ a: 'i', b: 'm' }, { a: 'm', b: 'p' }, { a: 'p', b: 'o' }] });
let saved = 0;
for (const sc of companies) {
  const R = round(sc, watched), { run, picks } = finish(sc, R, 'fit');
  const offer = run.beats.find(e => e.key === 'size.2'), next = run.beats.find(e => e.week > offer.week && e.beat.lever && e.choices.length);
  if (!next || offer.fit === 1 || run.beats.some(e => e.week === next.week && e.key.startsWith('size.'))) continue;
  const after = size => { const p = { ...picks, 'size.2': size, [next.key]: 0 }; let r = playLive(sc, R, p); while (r.waiting) { p[r.waiting] = r.beats.at(-1).fit; r = playLive(sc, R, p); } return r.weeks[next.week - 1]; };
  const whole = after(offer.fit), part = after(1); saved++;
  assert.equal(whole.pause, true, sc.id); assert.equal(whole.kept, 0, sc.id); assert.equal(part.pause, false, sc.id + ' spends the time it saved');
}
assert.ok(saved >= 5); console.log('Holding an offer softens the next stop (' + saved + ' companies)');

// What has gone out can't be called back, and it counts once. Letting something run that needed a person brings it back each week
// until staff take it on; staying put when the sponsor offers more work hands it to them. The same after a reload.
let released = 0;
for (const sc of companies) for (const b of [weak, watched]) {
  const R = round(sc, b), { run, picks } = finish(sc, R, 'fit');
  for (const e of run.beats.filter(x => x.beat.lever && x.choices.length && x.fit !== 2 && !/everything had to stop/.test(x.choices[2].result))) {
    const offer = run.beats.find(x => x.key.startsWith('size.') && x.week === e.week); if (!offer || run.weeks[e.week - 1].pause) continue;
    const p = { ...picks, [e.key]: 2, [offer.key]: 1 }, r = playLive(sc, R, p), copies = run.weeks[e.week - 1].apps ? r.weeks[e.week - 1].returned : 0; released++;
    assert.ok(copies >= 1, sc.id + ' ' + e.key + ' came back that week'); assert.equal(r.weeks[e.week].returned, 0, sc.id + ' ' + e.key + ' staff cover repeats');
    assert.equal(r.handled[e.beat.lever], 'checked by staff');
    const back = r.weeks.reduce((n, w) => n + w.returned, 0), again = r.weeks.reduce((n, w) => n + w.apps - w.kept - w.returned - w.stood, 0), stood = r.weeks.reduce((n, w) => n + w.stood, 0);
    assert.equal(back, copies); assert.ok(r.ending.text.includes(`people checked ${again} by hand, repairs held up ${stood} and ${back} came back after release.`));
    const restored = upgradeRound(JSON.parse(JSON.stringify({ ...R, live: { at: 3, picks: p, engine: 'cases', rules: RULES } })), sc);
    assert.deepEqual(playLive(sc, restored, restored.live.picks), r);
  }
}
assert.ok(released >= 10); console.log('Returns count once and survive a reload (' + released + ' ways)');
// Any mix of answers gives eight weeks whose numbers add up.
for (const sc of companies) for (let k = 0; k < 40; k++) {
  const R = round(sc, k % 2 ? weak : watched), p = {}; let r = playLive(sc, R), n = 0; while (r.waiting) { p[r.waiting] = (k * 7 + n * n + k * n) % r.beats.at(-1).choices.length; n++; r = playLive(sc, R, p); }
  assert.equal(r.weeks.length, 8); assert.ok(r.weeks.every(w => w.kept >= 0 && w.returned >= 0 && w.stood >= 0 && w.kept + w.returned + w.stood <= w.apps && (w.pause || w.stood < w.apps) && (!w.pause || w.kept === 0)), sc.id + ' ' + k);
  assert.equal(r.kept, r.weeks.reduce((a, w) => a + w.kept, 0)); assert.equal(r.calls.length, Object.keys(p).length); assert.ok(r.ending);
}

// "Have an associate hand it to an associate": nobody is asked to do a thing and named again as the one who does it
const ROLE = /\b(licensed \w+|adjuster|associate|lawyer|licensed|underwrit|dispatcher)/g;
for (const sc of companies) for (const pick of ['fit', 'wrong'])
  for (const c of finish(sc, round(sc, weak), pick).run.beats.flatMap(b => b.choices || [])) assert.ok((c.text.match(ROLE) || []).length < 2, sc.id + ': ' + c.text);
console.log('Nobody is asked to hand work to themselves');
