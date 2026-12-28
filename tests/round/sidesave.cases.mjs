// The save file carries the side games, lessons and outfit (no DOM). Run by sidesave.test.mjs.
import './ls-mock.mjs';
import { exportText, parseSave, importSave } from '../../game/src/core/career.js';
import { store } from '../../game/src/core/storage.js';
import { SIDE_KEYS, SIDE_LABELS, parseSide } from '../../game/src/core/sidesave.js';
import { SAVE_KEYS } from '../../game/src/core/cloudsave.js';
import { TOWER, loadTower, startFloor, answerRun, nextQuestion, starsOf, canClimb } from '../../game/src/core/tower.js';
import { YARD, loadYard, SYSTEMS } from '../../game/src/core/yard.js';
import { WORKS, loadWorks, BRIEFS } from '../../game/src/core/works.js';
import { DOCKS, loadDocks, PUZZLES } from '../../game/src/core/docks.js';
import { LEARN, LESSONS, reloadLearn, markRead, answerCheck, setGuide } from '../../game/src/core/lessons.js';
import { VISITS, solved, loadVisits } from '../../game/src/core/visits.js';
import { WARDROBE, ITEMS, reloadWardrobe, setWorn, freshUnlocks } from '../../game/src/core/cosmetics.js';

export async function run(assert) {
  let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; }; const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++; };
  const reload = () => { loadTower(); loadYard(); loadWorks(); loadDocks(); reloadLearn(); reloadWardrobe(); };
  const snap = () => JSON.parse(JSON.stringify({ TOWER: { ...TOWER, run: null }, YARD, WORKS, DOCKS, LEARN, shops: loadVisits(), worn: WARDROBE.worn }));
  const blank = snap();
  for (const k of SIDE_KEYS) { ok(SIDE_LABELS[k], `${k} has a name for the page`); ok(SAVE_KEYS.includes(k), `${k} is a cloud save key too`); }
  // every cloud save key is in the file one way or another, bar the drill and score card in progress
  const own = ['pro', 'drills', 'settings', 'profile', 'round', 'parked'], left = ['drill', 'roundsc'];
  eq(SAVE_KEYS.filter(k => ![...own, ...left, ...SIDE_KEYS].includes(k)), [], 'a new cloud save key also needs a place in the save file');

  const empty = JSON.parse(exportText()); ok(empty.side && typeof empty.side === 'object', 'a new player still gets a side part');
  ok(parseSave(JSON.stringify(empty)).ok, 'and it loads');

  // progress in every side game
  store.set('tower', { top: 14, tries: { 1: 1, 14: 3 }, best: { 1: 4, 14: 5 }, found: { 2: ['a', 'b'] }, sorted: { 3: true }, run: null });
  store.set('yard', { sys: { [SYSTEMS[0].id]: { seen: 4, right: 3 } }, wire: { tries: 2, best: 3, clears: 1, stars: 3 }, logs: { tries: 1, best: 2, clears: 0, stars: 4 } });
  store.set('works', { briefs: Object.fromEntries(BRIEFS.map(b => [b.id, { stars: 2, tries: 1 }])), breaks: { tries: 3, best: 2, clears: 1 } });
  store.set('docks', { best: Object.fromEntries(PUZZLES.map(p => [p.id, 3])), tries: 5, drill: { tries: 1, best: 2 } });
  solved('shop_cafe', VISITS.shop_cafe.cases[1].id); solved('shop_flowers', VISITS.shop_flowers.cases[0].id);
  store.set('harbour', { got: { dab: 2, n3: 1 } });
  reload();
  for (const l of LESSONS) markRead(l.id);
  answerCheck(LESSONS[0].id, LESSONS[0].check.correct); setGuide('done');
  const hat = ITEMS.find(i => i.slot === 'hat'); setWorn({ hat: hat.id }); freshUnlocks();
  startFloor(15); answerRun('0'); nextQuestion();
  ok(TOWER.run, 'a floor is half climbed');
  const before = snap(), text = exportText(), seen = store.get('wardrobe', {}).seen;
  ok(JSON.parse(text).side.tower.run === null, 'the half-climbed floor stays out of the file');

  globalThis.localStorage.clear(); reload(); eq(snap(), blank, 'wiped');
  const p = parseSave(text); ok(p.ok, 'parses'); eq([...p.summary.side].sort(), [...SIDE_KEYS].sort(), 'the summary names every game in the file');
  eq(store.get('tower', null), null, 'parsing writes nothing');
  ok(importSave(text).ok, 'loads'); reload();
  eq(snap(), before, 'the round trip keeps every side game, lesson and outfit');
  eq(store.get('wardrobe', {}).seen, seen, 'unlocks already announced stay announced');
  ok(canClimb(15) && starsOf(14) >= 1, 'the Spire opens where it was');

  // an older file, or a game the file has nothing for, leaves this device's progress alone
  const old = JSON.parse(text); delete old.side; const po = parseSave(old); ok(po.ok, 'an older file loads'); eq(po.summary.side, [], 'with no side games named');
  importSave(old); reload(); eq(snap(), before, 'and changes none of them');
  const part = JSON.parse(text); part.side = { yard: { sys: {} } }; importSave(part); reload();
  eq(YARD.sys, {}, 'the game in the file is replaced'); eq(TOWER.top, 14, 'the others stay');

  // a file from anywhere: no markup, no odd keys, no crash
  const X = '<b>x</b>';
  const evil = JSON.parse(text);
  evil.side = JSON.parse(`{"__proto__":{"x":1},"tower":{"top":999,"tries":{"1":"${X}","2":5},"best":{"1":"${X}","__proto__":{"y":1}},"found":{"2":["a","${X}"],"3":"a"},"sorted":[1],"run":{"n":4,"seed":1,"res":["${X}"]}},
    "yard":{"sys":{"nope":{"seen":1},"${SYSTEMS[0].id}":"x"},"wire":7},"works":{"briefs":{"${BRIEFS[0].id}":{"stars":99}}},"docks":[1,2],"learn":{"read":"x","check":{"${LESSONS[0].id}":{"k":"${X}"},"b":4},"guide":"${X}"},
    "wardrobe":{"worn":{"hat":"${X}"},"seen":["${X}",4,"cape"]},"pro":{"tier":5},"extra":1}`);
  const pe = parseSave(JSON.stringify(evil)); ok(pe.ok, 'a hostile side part still parses');
  ok(!JSON.stringify(pe.data.side).includes('<'), 'no markup survives'); ok(!('extra' in pe.data.side) && !('pro' in pe.data.side) && !('docks' in pe.data.side), 'only known games, only objects');
  ok(({}).x === undefined && ({}).y === undefined, 'no prototype tricks');
  importSave(JSON.stringify(evil)); reload();
  ok(TOWER.top <= 60 && TOWER.run === null && !TOWER.best[1], 'the Spire clamps it'); eq(TOWER.found[2], ['a'], 'known notes only');
  eq(WORKS.briefs[BRIEFS[0].id].stars, 3, 'stars clamped'); eq(YARD.sys, {}, 'unknown systems dropped');
  eq(LEARN.check, {}, 'a broken lesson answer is dropped'); eq(LEARN.guide, null, 'and a broken guide state'); eq(WARDROBE.worn, {}, 'an unknown hat is not worn');
  for (const junk of [null, 5, 'x', [], { tower: null }, { learn: [] }]) eq(parseSide(junk), {}, 'junk gives nothing');
  let deep = {}; const root = { sys: deep }; for (let i = 0; i < 5000; i++) deep = deep.a = {}; ok(parseSide({ yard: root }).yard, 'a very deep object is cut, not followed');
  globalThis.localStorage.clear(); reload();
  return n;
}
