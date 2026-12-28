// The Spire's rules, run by tower.test.mjs after bundling (core modules import JSON).
import './ls-mock.mjs';
import { FLOORS, TOP, CLEAR_AT, TOWER, loadTower, resetTower, canClimb, nextFloor, floorQuestions, startFloor, currentRun,
  answerRun, nextQuestion, openCard, callShift, nextShift, finishRun, leaveRun, towerLine, MASTERS, masterOf, themeOf, LIFE, lifeOf, findNote, notesFound, starsOf, totalStars, SORTS, PIECES, pieceOf, sortDeck, markSorted, rulesOf, kindLabel, floorOf, floorLabel } from '../../game/src/core/tower.js';
import { BANKS, HIGH_KINDS, highQuestions } from '../../game/src/core/tower-high.js';
import { makeCase, needs, shiftsFor } from '../../game/src/core/tower-cases.js';
import { gradeAnswer } from '../../game/src/core/drills.js';
import { DRILL_KINDS } from '../../game/src/core/drills.js';
import { DRILLS, loadDrills } from '../../game/src/core/career.js';
import { ZONES } from '../../game/src/world/zones.js';

// Answer the current question right or wrong, without looking at how it's graded.
function respond(q, right) {
  if (q.kind === 'mc') return right ? q.answer : (q.answer + 1) % q.options.length;
  if (right) return String(q.answer);
  return String(Number(q.answer) * 3 + 1000);
}

// One change on a landing: open what shows it, then call it right, or name a cause it isn't and still make the right move.
function solve(c, right) {
  needs(c).forEach(openCard);
  return callShift(right ? c.causes : [c.causeOpts.find(x => !c.causes.includes(x))], c.act);
}

export async function run(assert) {
  let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
  resetTower(); loadDrills();
  ok(TOP === 60 && FLOORS.length === 60 && FLOORS.every((f, i) => f.n === i + 1), '60 floors, numbered in order');
  ok(FLOORS.filter(f => f.boss).map(f => f.n).join() === Array.from({ length: 15 }, (_, i) => (i + 1) * 4).join(), 'every fourth floor is a boss');
  const kinds = new Set(DRILL_KINDS.map(k => k.id)), high = new Set(Object.keys(HIGH_KINDS));
  for (const f of FLOORS.filter(f => f.n <= 12)) {
    if (f.boss) ok(f.kinds.length === 4 && f.kinds.every(k => kinds.has(k)) && new Set(f.kinds).size >= 3, `boss ${f.n} mixes known drill kinds`);
    else ok(kinds.has(f.kind), `floor ${f.n} uses a known drill kind`);
  }
  // above 12: harder kinds only, and mixing grows as you climb
  for (const f of FLOORS.filter(f => f.n > 12)) {
    const ks = f.kinds || [f.kind];
    ok(ks.every(k => high.has(k)) && kindLabel(ks[0]) !== ks[0], `floor ${f.n} uses known harder kinds`);
    if (f.boss) ok(f.kinds.length === rulesOf(f.n).count && new Set(f.kinds).size >= 3, `landing ${f.n} has one kind per question and mixes at least three`);
    else if (f.n <= 36) ok(!!f.kind && !f.mix, `floor ${f.n} is one kind`);
    else if (f.n <= 48) ok(f.mix && new Set(f.kinds).size === 2, `floor ${f.n} mixes two kinds`);
    else ok(f.mix && new Set(f.kinds).size === 3, `floor ${f.n} mixes three kinds`);
    ok(floorLabel(f).length > 3, `floor ${f.n} has a label`);
  }
  ok(new Set(FLOORS.map(f => f.name)).size === 60, 'every floor has its own name');
  // the bar rises as you climb
  const ladder = [[1, 4, 3], [12, 4, 3], [13, 5, 4], [36, 5, 4], [37, 6, 5], [59, 6, 5], [60, 8, 7]];
  for (const [fl, c, k] of ladder) ok(rulesOf(fl).count === c && rulesOf(fl).clear === k, `floor ${fl}: ${k} of ${c}`);
  for (let fl = 2; fl <= 60; fl++) ok(rulesOf(fl).count >= rulesOf(fl - 1).count && rulesOf(fl).clear / rulesOf(fl).count >= rulesOf(fl - 1).clear / rulesOf(fl - 1).count - 1e-9, `floor ${fl} is no easier than ${fl - 1}`);
  ok(new Set(Object.keys(HIGH_KINDS)).size === 9 && Object.values(HIGH_KINDS).every(l => l && !DRILL_KINDS.some(k => k.label === l)), 'nine harder kinds, each with its own label');
  // multiple choice in the harder banks: length gives nothing away
  let longest = 0, items = 0;
  for (const [k, list] of Object.entries(BANKS)) {
    ok(list.length >= 8 && new Set(list.map(x => x.id)).size === list.length, `bank ${k} has at least 8 items with their own ids`);
    for (const it of list) {
      items++;
      const lens = it.bad.map(b => b.length).sort((x, y) => x - y);
      ok(it.bad.length === 3 && new Set([it.good, ...it.bad]).size === 4 && it.explain.length > 40, `${k}/${it.id} has a right answer, three different wrong ones and a reason`);
      ok(it.good.length <= 1.25 * lens[1], `${k}/${it.id}: the right answer is not much longer than the wrong ones`);
      if (it.good.length > lens[2]) longest++;
    }
  }
  ok(longest / items <= 0.4, `the right answer is the longest in at most 40% of harder items (${longest} of ${items})`);
  // every floor has a master with all their lines, and boss floors have boss masters
  const ids = new Set();
  for (const f of FLOORS) {
    const m = masterOf(f.n);
    ok(m && m.id && m.name && m.title && m.greet && m.intro && m.cleared && m.failed, `floor ${f.n} has a master with every line`);
    ok(m.right.length === 3 && m.wrong.length === 3, `floor ${f.n}'s master reacts three ways to right and wrong answers`);
    ok(!!m.boss === !!f.boss, `floor ${f.n}'s master is a boss only on a boss floor`);
    ok(themeOf(f.n) && themeOf(f.n).wall, `floor ${f.n} has a theme`);
    ids.add(m.id);
  }
  ok(ids.size === 60 && Object.keys(MASTERS).length === 60, 'sixty different masters');
  const names = [...FLOORS.map(f => masterOf(f.n).name), ...FLOORS.map(f => lifeOf(f.n).resident.name)];
  ok(new Set(names).size === names.length, 'no two masters or residents share a name');
  // every floor has a resident and two notes; notes are kept once found and count toward stars
  for (const f of FLOORS) {
    const l = lifeOf(f.n);
    ok(l && l.resident.name && l.resident.line && l.notes.length === 2 && l.notes.every(x => x.thing && x.text.length > 20), `floor ${f.n} has a resident and two notes`);
    ok(l.notes.map(x => x.id).join() === 'a,b', `floor ${f.n}'s notes are a and b`);
  }
  ok(Object.keys(LIFE).length === 60, 'life on all sixty floors');
  resetTower();
  ok(starsOf(1) === 0 && totalStars() === 0, 'no stars before you start');
  ok(findNote(1, 'a') === true && findNote(1, 'a') === false && findNote(1, 'z') === false, 'a note is found once, and only real notes count');
  ok(notesFound(1).length === 1 && starsOf(1) === 0, 'one note is not a star yet');
  findNote(1, 'b');
  ok(starsOf(1) === 1, 'both notes are a star');
  ok(JSON.parse(localStorage.getItem('fdeg2.tower')).found[1].length === 2, 'found notes are saved');
  loadTower();
  ok(notesFound(1).length === 2, 'found notes survive a reload');
  resetTower(); loadDrills();
  // each floor's own object, and the quick sort behind it
  ok(Object.keys(PIECES).length === 60 && FLOORS.every(f => pieceOf(f.n) && pieceOf(f.n).thing), 'every floor has its own object');
  ok(FLOORS.every(f => f.boss ? !pieceOf(f.n).kind : !!SORTS[pieceOf(f.n).kind]), 'landings hold a star plinth, other floors a sort');
  for (const [k, so] of Object.entries(SORTS)) ok(so.piles.length === 2 && so.cards.length >= 6 && so.cards.every(c => (c.pile === 0 || c.pile === 1) && c.text && c.why.length > 15) && [0, 1].every(pl => so.cards.filter(c => c.pile === pl).length >= 2), `sort ${k} has two piles with cards and reasons`);
  for (const f of FLOORS) { if (!pieceOf(f.n).kind) { ok(sortDeck(f.n, 1) === null, `floor ${f.n} has no sort`); continue; }
    for (let seed = 1; seed < 40; seed++) { const d = sortDeck(f.n, seed * 7919); ok(d.cards.length === 4 && new Set(d.cards.map(c => c.text)).size === 4 && [0, 1].every(pl => d.cards.some(c => c.pile === pl)), `floor ${f.n} deck ${seed} has four cards and both piles`); } }
  ok(sortDeck(1, 5).cards.map(c => c.text).join() !== sortDeck(1, 99991).cards.map(c => c.text).join(), 'the deck changes with the seed');
  ok(markSorted(1) === true && markSorted(1) === false && markSorted(4) === true, 'an object is sorted once');
  ok(JSON.parse(localStorage.getItem('fdeg2.tower')).sorted[1] === true, 'sorted objects are saved');
  loadTower(); ok(TOWER.sorted[1] === true, 'sorted objects survive a reload');
  resetTower(); loadDrills();
  ok(['spire', 'yard', 'docks', 'works'].every(id => ZONES.find(z => z.id === id)?.open), 'the Spire, the Integration Yard, the Decomposition Docks and Blueprint Works are open');
  ok(new Set(ZONES.map(z => z.dir)).size === 4, 'one zone per edge');

  // landings are cases worth as many marks as their wing asks questions (their own checks: tower-cases.test.mjs)
  for (const f of FLOORS.filter(f => f.boss)) { const c = makeCase(f.n, 99, rulesOf(f.n).count); ok(floorQuestions(f.n, 99) === null && c.shifts.length === shiftsFor(rulesOf(f.n).count) && c.shifts.length * 2 + (c.tell ? 1 : 0) === rulesOf(f.n).count, `landing ${f.n} is a case worth ${rulesOf(f.n).count} marks`); }
  // every other floor builds its answerable questions for many seeds, and a question about a table shows one
  for (const f of FLOORS.filter(f => !f.boss)) for (let s = 1; s < 40; s++) {
    const fq = floorQuestions(f.n, s * 7717);
    assert.equal(fq.questions.length, rulesOf(f.n).count, `floor ${f.n} seed ${s}: ${rulesOf(f.n).count} questions`);
    assert.equal(fq.kinds.length, fq.questions.length, `floor ${f.n}: a kind per question`);
    if (f.n > 12) assert.equal(new Set(fq.questions.map(q => q.id)).size, fq.questions.length, `floor ${f.n} seed ${s}: no question twice`);
    for (const q of fq.questions) {
      assert.ok(q.prompt && q.explain, 'prompt and explanation');
      assert.ok(!/NaN|undefined|Infinity/.test(q.prompt + q.explain + (q.options || []).join()), `floor ${f.n}: no broken numbers in ${q.id}`);
      if (q.kind === 'mc') assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length && new Set(q.options).size === q.options.length, `floor ${f.n}: ${q.id} has a real right option`);
      else { assert.ok(Number.isFinite(q.answer), `floor ${f.n}: ${q.id} has a number`); assert.ok(gradeAnswer(q, String(q.answer)).ok, `floor ${f.n}: ${q.id} accepts its own answer`); }
      if (/^Same table|the table/i.test(q.prompt)) assert.ok(q.table, `floor ${f.n} question mentions a table and shows one: ${q.prompt.slice(0, 60)}`);
    }
    n++;
  }

  // only floor 1 at the start
  ok(canClimb(1) && !canClimb(2) && nextFloor() === 1, 'floor 1 open, 2 locked');
  ok(/Start on floor 1/.test(towerLine()), 'tower line at the start');
  ok(startFloor(2) === null, 'cannot start a locked floor');

  // 2 of 4 fails the floor
  startFloor(1);
  for (let i = 0; i < 4; i++) { const r = currentRun(); answerRun(respond(r.questions[r.i], i < 2)); var last = nextQuestion(); }
  ok(last && last.ok === 2 && !last.cleared && TOWER.top === 0, '2 of 4 does not clear');
  ok(!canClimb(2), 'floor 2 still locked');
  leaveRun();
  const hist0 = DRILLS.hist.length;

  // 3 of 4 clears, opens floor 2, records a drill on the skill map
  startFloor(1);
  for (let i = 0; i < 4; i++) { const r = currentRun(); answerRun(respond(r.questions[r.i], i !== 1)); last = nextQuestion(); }
  ok(last.cleared && last.firstClear && last.ok === 3 && TOWER.top === 1, `${CLEAR_AT} of 4 clears floor 1`);
  ok(canClimb(2) && !canClimb(3), 'floor 2 opens, 3 stays locked');
  ok(DRILLS.hist.length === hist0 + 1, 'a normal floor counts as a drill');
  ok(finishRun().firstClear === false, 'finishing again changes nothing');
  ok(currentRun().first === true, 'the result page still knows it was the first clear'); loadTower(); ok(currentRun().first === true, 'and so it does after a reload');
  leaveRun();

  // clearing again is not a first clear, and keeps the best
  startFloor(1);
  for (let i = 0; i < 4; i++) { const r = currentRun(); answerRun(respond(r.questions[r.i], true)); last = nextQuestion(); }
  ok(!currentRun().first, 'a second clear says so');
  ok(last.cleared && !last.firstClear && TOWER.best[1] === 4, 'second clear is practice; best is 4');
  leaveRun();

  // a run survives a reload, mid-question (floor 3: floor 2 is a hands-on floor, checked in tower-jobs.cases.mjs)
  TOWER.top = 2;
  startFloor(3);
  const r0 = currentRun(); answerRun(respond(r0.questions[0], true));
  loadTower();
  const r1 = currentRun();
  ok(r1 && r1.n === 3 && r1.res.length === 1 && r1.questions[0].prompt === r0.questions[0].prompt, 'a floor in progress survives a reload');
  ok(answerRun(respond(r1.questions[0], true)) === null, 'cannot answer the same question twice');
  leaveRun();

  // the questions change between tries
  const a = (startFloor(3), currentRun().questions.map(q => q.prompt).join('|')); leaveRun();
  const b = (startFloor(3), currentRun().questions.map(q => q.prompt).join('|')); leaveRun();
  ok(a !== b, 'a new try gets new questions');

  // floors above 12: 3 of 5 fails, 4 of 5 clears; they don't touch the skill map; stars need all five
  TOWER.top = 14; const h13 = DRILLS.hist.length;
  startFloor(15);
  for (let i = 0; i < 5; i++) { const r = currentRun(); answerRun(respond(r.questions[r.i], i < 3)); last = nextQuestion(); }
  ok(last && last.total === 5 && last.ok === 3 && !last.cleared && TOWER.top === 14, '3 of 5 does not clear floor 15');
  leaveRun();
  startFloor(15);
  for (let i = 0; i < 5; i++) { const r = currentRun(); answerRun(respond(r.questions[r.i], i !== 2)); last = nextQuestion(); }
  ok(last.cleared && last.ok === 4 && TOWER.top === 15 && DRILLS.hist.length === h13, '4 of 5 clears floor 15 without touching the skill map');
  ok(starsOf(15) === 1, 'four of five is a clear but not the perfect-run star');
  leaveRun();
  startFloor(15);
  for (let i = 0; i < 5; i++) { const r = currentRun(); answerRun(respond(r.questions[r.i], true)); last = nextQuestion(); }
  ok(TOWER.best[15] === 5 && starsOf(15) === 2, 'five of five earns the star');
  leaveRun();
  TOWER.top = 59;
  startFloor(60);
  for (const [k, c] of currentRun().cs.shifts.entries()) { solve(c, k !== 0); last = nextShift(); }
  ok(last.total === 8 && last.ok === 7 && last.cleared && TOWER.top === 60 && /All 60 floors/.test(towerLine()), '7 of 8 wins the summit');
  leaveRun();
  // harder kinds alone: every kind fills a long floor from one seed without repeats
  for (const k of Object.keys(HIGH_KINDS)) { const qs = highQuestions(k, 4242, 8); ok(qs.length === 8 && new Set(qs.map(q => q.id)).size === 8, `kind ${k} fills eight questions`); }

  // a landing records one drill, as reading eval statistics
  resetTower(); loadDrills();
  TOWER.top = 3; const h = DRILLS.hist.length;
  startFloor(4);
  for (const c of currentRun().cs.shifts) { solve(c, true); last = nextShift(); }
  ok(last.cleared && TOWER.top === 4 && DRILLS.hist.length === h + 1 && DRILLS.hist.at(-1).kind === 'stats', 'a landing clears and moves the skill map once');
  leaveRun();
  return n;
}
