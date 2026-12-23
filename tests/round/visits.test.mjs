// Engagements under way: several at once, none lost, whatever happens to the storage under them.
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
class LS { constructor() { this.m = new Map(); this.full = 0; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { if (this.full && String(v).length > this.full) throw new Error('QuotaExceededError'); this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } clear() { this.m.clear(); } key(i) { return [...this.m.keys()][i]; } get length() { return this.m.size; } }
globalThis.localStorage = new LS();
const built = await build({ stdin: { contents: `export * as S from './game/src/core/storage.js'; export { newRound } from './game/src/core/round-state.js'; export { default as index } from './game/src/data/index.json'; export { mergeSaves } from './game/src/core/cloudsave.js'; export * as career from './game/src/core/career.js'; export * as progress from './game/src/core/progress.js';`, resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm', platform: 'node' });
const file0 = path.join(mkdtempSync(path.join(tmpdir(), 'visits-')), 'b.mjs'); writeFileSync(file0, built.outputFiles[0].text);
const { S, newRound, index, mergeSaves, career, progress } = await import(pathToFileURL(file0).href);
const sc = i => ({ id: index.scenarios[i].id, tier: 2, brief: { question_budget: 12 }, cast: [], facts: [], evals: [] });
let clock = 1000; const mk = (i, draft) => { const r = newRound(sc(i), {}); r.started = clock += 10; r.draft = draft; return r; };
const wipe = () => { localStorage.clear(); localStorage.full = 0; S.takeMended(); };
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; }, eq = (a, b, m) => { assert.deepEqual(a, b, m); n++; };
const open = () => S.openRounds().map(x => x.round.draft);

// three companies, one after the other
const a = mk(0, 'A'), b = mk(1, 'B'), c = mk(2, 'C');
ok(S.saveDraft(a, sc(0)) === 'ok', 'the first saves'); ok(S.parkDraft(), 'and is put aside'); S.saveDraft(b, sc(1)); S.parkDraft(); S.saveDraft(c, sc(2));
eq(open(), ['C', 'B', 'A'], 'all three are open, the one in hand first'); eq(progress.listCompanies().filter(x => x.open).length, 3, 'and the city knows');
ok(S.takeUp(S.roundId(a)), 'back to the first'); eq(open(), ['A', 'C', 'B'], 'nothing lost, nothing twice'); ok(!S.takeUp('nope'), 'an unknown one is refused'); eq(open().length, 3, 'and changes nothing');
a.draft = 'A2'; ok(S.saveDraft(a, sc(0)) === 'ok', 'it saves on from where it was'); eq(S.readDraft().draft, 'A2');
// another tab went to another company meanwhile
S.takeUp(S.roundId(b)); a.draft = 'A3'; ok(S.saveDraft(a, sc(0)) === 'ok', 'a tab still playing the first takes its place back'); eq(open(), ['A3', 'B', 'C'], 'and the other is put aside, whole');
// two tabs wrote at the same moment and one round fell out of both places: the tab that holds it puts it back
S.unpark(S.roundId(b)); S.unpark(S.roundId(c)); S.store.set('round', { ...S.store.get('round'), draft: 'A3' }); eq(open(), ['A3']); S.takeUp('nope'); b.awardId = S.roundId(b); b.saveSeq = 3;
ok(S.saveDraft(b, sc(1)) === 'ok', 'a round lost between two tabs is put back'); eq(open(), ['B', 'A3'], 'next to the other one');
S.endRound(S.roundId(c)); ok(S.saveDraft(c, sc(2)) === 'conflict', 'a round finished or dropped in another tab stays gone until the player says so'); eq(open(), ['B', 'A3']);
S.store.del('ended'); S.unpark(S.roundId(a)); S.takeUp(S.roundId(b)); ok(S.saveDraft(a, sc(0)) === 'ok'); S.saveDraft(c, sc(2)); S.takeUp(S.roundId(b)); S.takeUp(S.roundId(a)); eq(open(), ['A3', 'B', 'C']);
// another tab really did change the same round
const other = { ...S.readDraft(), draft: 'other tab', saveSeq: a.saveSeq + 1 }; S.store.set('round', other); a.draft = 'A4'; ok(S.saveDraft(a, sc(0)) === 'conflict', 'the same round changed twice is still a question for the player'); eq(S.readDraft().draft, 'other tab'); ok(S.saveDraft(a, sc(0), true) === 'ok', 'and their choice stands'); eq(S.readDraft().draft, 'A4');
// storage full: the one in hand stays where it is
localStorage.full = 50; ok(!S.parkDraft(), 'when it can\'t be written it isn\'t put aside'); eq(S.readDraft().draft, 'A4'); eq(open().length, 3); localStorage.full = 0;
eq(S.store.get('parked', []).length, 2, 'the one in hand is not also in the waiting list'); S.clearDraft(); eq(open(), ['B', 'C'], 'finishing one leaves the others');

// damage: the copy takes over, the damaged text is kept, and it is said once
const pro = { tier: 4, hist: [{ sid: 'x', date: '2026-12-01', avg: 3.4 }], up: [], down: 0, seen: true };
for (const [k, v] of [['pro', pro], ['drills', [{ kind: 'k' }]], ['profile', { name: 'N' }], ['parked', S.store.get('parked', [])]]) {
  S.store.set(k, v); localStorage.setItem('fdeg2.' + k, '{"tier":4,"hi'); eq(S.store.get(k, 'none'), v, `${k}: the last good copy is used`); eq(S.takeMended(), [{ key: k, ok: true }], `${k}: and reported`); eq(S.takeMended(), [], 'once'); ok(localStorage.getItem('fdeg2.broken.' + k), `${k}: the damaged text is set aside`); eq(S.store.get(k, 'none'), v, `${k}: and it is healed`);
}
localStorage.setItem('fdeg2.pro', '"oops"'); progress._reload(); eq(progress.PRO.hist, [], 'a value of the wrong shape starts clean instead of crashing'); localStorage.setItem('fdeg2.pro', JSON.stringify({ tier: 3, hist: [null, 4, { sid: 'x', avg: 2 }], up: 'x' })); progress._reload(); eq([progress.PRO.hist.length, progress.PRO.up], [1, []], 'and bad rows are dropped');
wipe(); const z = mk(0, 'A4'); S.saveDraft(z, sc(0)); z.draft = 'A5'; S.saveDraft(z, sc(0)); localStorage.setItem('fdeg2.round', '{"sid":'); eq(S.readDraft().draft, 'A4', 'a damaged round falls back to the save before it');
localStorage.setItem('fdeg2.parked', '{"a":1}'); eq(S.parked(), [], 'a list that is not a list is empty'); localStorage.setItem('fdeg2.parked', JSON.stringify([null, {}, { round: {} }])); eq(S.parked(), []);

// two computers: engagements from both, the newest copy of each, finished ones gone
const R = (id, at, draft) => ({ sid: id, awardId: id + '.1', started: 1, savedAt: at, draft });
const m = mergeSaves({ round: R('p', 50, 'p-new'), parked: [{ id: 'q.1', round: R('q', 10, 'q-old') }], pro: { hist: [{ sid: 'z', awardId: 'z.1', date: '2026-12-02' }] } }, { round: R('q', 30, 'q-new'), parked: [{ id: 'p.1', round: R('p', 20, 'p-old') }, { id: 'z.1', round: R('z', 5, 'done') }] });
eq([m.round.draft, m.parked.map(x => x.round.draft)], ['p-new', ['q-new']], 'merging keeps the latest of each and drops the finished one'); ok(!mergeSaves({}, {}).round && !('parked' in mergeSaves({}, {})), 'nothing from nothing');

// a copy taken here and loaded somewhere else
wipe(); const x = mk(0, 'He said "yes" to p95 < 2 s <img src=x onerror=alert(1)>'), y = mk(1, 'second'); S.saveDraft(x, sc(0)); S.parkDraft(); S.saveDraft(y, sc(1)); const srv = mk(2, 'server'); srv.srv = { id: 'r1' };
const file = career.exportText(); wipe(); const p = career.parseSave(file); ok(p.ok, 'it reads'); eq(p.summary.open.length, 2, 'it names the open rounds'); eq(S.openRounds().length, 0, 'and writes nothing yet'); const own = mk(3, 'mine'); S.saveDraft(own, sc(3)); career.importSave(file); eq(S.openRounds().length, 3, 'loading adds them to what is open here'); eq(S.readDraft().draft, 'mine', 'and leaves yours in hand'); const got = S.parked().find(q => q.round.sid === x.sid).round; ok(/He said .yes. to p95 < 2 s/.test(got.draft) && !/<img/.test(got.draft), 'your words come through, markup does not'); career.importSave(file); eq(S.openRounds().length, 3, 'loading it twice changes nothing');
const evil = JSON.parse(file); evil.open = [{ sid: 'nope' }, 7, null, { ...evil.round, awardId: '"><b>', started: 5 }, { ...evil.round, awardId: 'k.9', log: 'x' }, { ...evil.round, awardId: 'k.8', srv: { id: 1 } }]; evil.round = null; eq(career.parseSave(evil).data.open, [], 'rounds that make no sense are left out');
const done = JSON.parse(file); done.pro.hist = [{ sid: done.round.sid, date: '2026-12-02', avg: 3, awardId: done.round.awardId }]; eq(career.parseSave(done).data.open.length, 1, 'a round already in the file\'s history is not open');
const oldFile = JSON.parse(file); delete oldFile.open; eq(career.parseSave(oldFile).data.open.length, 1, 'an older file still brings its one round');
console.log(`visits: ${n} checks passed`);
