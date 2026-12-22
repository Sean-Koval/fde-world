// Bundle the progress module as in career.test.mjs (JSON imports).
import { build } from 'esbuild';
import assert from 'node:assert/strict';
import './ls-mock.mjs';
import { newRound } from '../../game/src/core/round-state.js';

const result = await build({
  stdin: { contents: `export * from './game/src/core/storage.js'; export * from './game/src/core/progress.js';`, resolveDir: process.cwd() },
  bundle: true, write: false, format: 'esm', platform: 'node',
});
const { PRO, recordRound, saveDraft, readDraft, clearDraft } = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].text).toString('base64'));
const sc = { id: 'fs-onboard-01', company: 'Larchmont', tier: 2, brief: {question_budget:15} };
const r = newRound(sc);
r.awardId = 'offline.123';
r.res = { avg:3.5, verdict:'Hire', af:[], fin:{} };
recordRound(sc, r);
recordRound(sc, structuredClone(r));
assert.equal(PRO.hist.length, 1, 'closing a restored copy cannot duplicate a reward');
assert.equal(PRO.up.length, 1);
recordRound(sc, {...r, awardId:'offline.124'});
assert.equal(PRO.hist.length, 2, 'new play of the same company is still recorded');
assert.equal(PRO.hist[1].rep, true);
const write = localStorage.setItem;
localStorage.setItem = () => { throw Error('quota'); };
assert.equal(recordRound(sc, {...r, awardId:'offline.125'}), 'failed');
assert.equal(PRO.hist.length, 2, 'failed writes leave the grade retryable');
localStorage.setItem = write;
recordRound(sc, {...r, awardId:'offline.125'});
assert.equal(PRO.hist.length, 3);
const draft = newRound(sc);
Object.assign(draft, { scr:'discovery', draft:'Ask about', visit:{x:75,y:100}, budget:12, blueprint:{nodes:[{id:1}]}, live:{week:3} });
assert.equal(saveDraft(draft, sc), 'ok');
assert.deepEqual(readDraft(), draft);
const other = structuredClone(draft);
draft.draft += ' approval';
assert.equal(saveDraft(draft, sc), 'ok');
other.draft += ' time';
assert.equal(saveDraft(other, sc), 'conflict');
assert.equal(readDraft().draft, 'Ask about approval');
assert.equal(saveDraft(other, sc, true), 'ok');
assert.equal(readDraft().draft, 'Ask about time');
localStorage.setItem = () => { throw Error('quota'); };
other.draft += ' limits';
assert.equal(saveDraft(other, sc), 'failed');
assert.equal(readDraft().draft, 'Ask about time');
localStorage.setItem = write;
assert.equal(saveDraft(other, sc), 'ok');
assert.deepEqual(readDraft(), other);
localStorage.setItem('fdeg2.round', '{bad-json');
assert.equal(readDraft().draft, 'Ask about time', 'recovers the last intact version');
clearDraft();
assert.equal(readDraft(), null, 'abandoning clears both the current and fallback drafts');
const legacy = newRound(sc);
localStorage.setItem('fdeg2.round', JSON.stringify(legacy));
assert.equal(saveDraft(legacy, sc), 'ok', 'unversioned saves are upgraded');
assert.deepEqual(readDraft(), legacy);
console.log('PASS round recovery, conflict resolution, quota retry, and repeat-safe career awards');
