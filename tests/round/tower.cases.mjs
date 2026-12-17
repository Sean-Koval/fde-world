// The Spire's rules, run by tower.test.mjs after bundling (core modules import JSON).
import './ls-mock.mjs';
import { FLOORS, TOP, CLEAR_AT, TOWER, loadTower, resetTower, canClimb, nextFloor, floorQuestions, startFloor, currentRun,
  answerRun, nextQuestion, finishRun, leaveRun, towerLine, MASTERS, masterOf, themeOf, LIFE, lifeOf, findNote, notesFound, starsOf, totalStars, SORTS, PIECES, pieceOf, sortDeck, markSorted } from '../../game/src/core/tower.js';
import { DRILL_KINDS } from '../../game/src/core/drills.js';
import { DRILLS, loadDrills } from '../../game/src/core/career.js';
import { ZONES } from '../../game/src/world/zones.js';

// Answer the current question right or wrong, without looking at how it's graded.
function respond(q, right) {
  if (q.kind === 'mc') return right ? q.answer : (q.answer + 1) % q.options.length;
  if (right) return String(q.answer);
  return String(Number(q.answer) * 3 + 1000);
}

export async function run(assert) {
  let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
  resetTower(); loadDrills();
  ok(TOP === 12 && FLOORS.length === 12, '12 floors');
  ok(FLOORS.filter(f => f.boss).map(f => f.n).join() === '4,8,12', 'every fourth floor is a boss');
  const kinds = new Set(DRILL_KINDS.map(k => k.id));
  for (const f of FLOORS) {
    if (f.boss) ok(f.kinds.length === 4 && f.kinds.every(k => kinds.has(k)) && new Set(f.kinds).size >= 3, `boss ${f.n} mixes known drill kinds`);
    else ok(kinds.has(f.kind), `floor ${f.n} uses a known drill kind`);
  }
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
  ok(ids.size === 12 && Object.keys(MASTERS).length === 12, 'twelve different masters');
  // every floor has a resident and two notes; notes are kept once found and count toward stars
  for (const f of FLOORS) {
    const l = lifeOf(f.n);
    ok(l && l.resident.name && l.resident.line && l.notes.length === 2 && l.notes.every(x => x.thing && x.text.length > 20), `floor ${f.n} has a resident and two notes`);
    ok(l.notes.map(x => x.id).join() === 'a,b', `floor ${f.n}'s notes are a and b`);
  }
  ok(Object.keys(LIFE).length === 12, 'life on all twelve floors');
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
  ok(Object.keys(PIECES).length === 12 && FLOORS.every(f => pieceOf(f.n) && pieceOf(f.n).thing), 'every floor has its own object');
  ok(FLOORS.every(f => f.boss ? !pieceOf(f.n).kind : !!SORTS[pieceOf(f.n).kind]), 'landings hold a star plinth, other floors a sort');
  for (const [k, so] of Object.entries(SORTS)) ok(so.piles.length === 2 && so.cards.length >= 6 && so.cards.every(c => (c.pile === 0 || c.pile === 1) && c.text && c.why.length > 15) && [0, 1].every(pl => so.cards.filter(c => c.pile === pl).length >= 2), `sort ${k} has two piles with cards and reasons`);
  for (const f of FLOORS) { if (!pieceOf(f.n).kind) { ok(sortDeck(f.n, 1) === null, `floor ${f.n} has no sort`); continue; }
    for (let seed = 1; seed < 40; seed++) { const d = sortDeck(f.n, seed * 7919); ok(d.cards.length === 4 && new Set(d.cards.map(c => c.text)).size === 4 && [0, 1].every(pl => d.cards.some(c => c.pile === pl)), `floor ${f.n} deck ${seed} has four cards and both piles`); } }
  ok(sortDeck(1, 5).cards.map(c => c.text).join() !== sortDeck(1, 99991).cards.map(c => c.text).join(), 'the deck changes with the seed');
  ok(markSorted(1) === true && markSorted(1) === false && markSorted(4) === true, 'an object is sorted once');
  ok(JSON.parse(localStorage.getItem('fdeg2.tower')).sorted[1] === true, 'sorted objects are saved');
  loadTower(); ok(TOWER.sorted[1] === true, 'sorted objects survive a reload');
  resetTower(); loadDrills();
  ok(ZONES.filter(z => z.open).map(z => z.id).sort().join() === 'spire,yard', 'the Spire and the Integration Yard are open');
  ok(new Set(ZONES.map(z => z.dir)).size === 4, 'one zone per edge');

  // every floor builds 4 answerable questions for many seeds; boss questions never point at a table they don't show
  for (const f of FLOORS) for (let s = 1; s < 40; s++) {
    const fq = floorQuestions(f.n, s * 7717);
    assert.equal(fq.questions.length, 4, `floor ${f.n} seed ${s}: 4 questions`);
    for (const q of fq.questions) {
      assert.ok(q.prompt && q.explain, 'prompt and explanation');
      if (/table/i.test(q.prompt) && f.boss) assert.ok(q.table, `boss floor ${f.n} question mentions a table and shows one: ${q.prompt.slice(0, 60)}`);
      if (f.boss) assert.ok(!/^Same table/.test(q.prompt), 'boss floors never say "Same table"');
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
  leaveRun();

  // clearing again is not a first clear, and keeps the best
  startFloor(1);
  for (let i = 0; i < 4; i++) { const r = currentRun(); answerRun(respond(r.questions[r.i], true)); last = nextQuestion(); }
  ok(last.cleared && !last.firstClear && TOWER.best[1] === 4, 'second clear is practice; best is 4');
  leaveRun();

  // a run survives a reload, mid-question
  startFloor(2);
  const r0 = currentRun(); answerRun(respond(r0.questions[0], true));
  loadTower();
  const r1 = currentRun();
  ok(r1 && r1.n === 2 && r1.res.length === 1 && r1.questions[0].prompt === r0.questions[0].prompt, 'a floor in progress survives a reload');
  ok(answerRun(respond(r1.questions[0], true)) === null, 'cannot answer the same question twice');
  leaveRun();

  // the questions change between tries
  const a = (startFloor(2), currentRun().questions.map(q => q.prompt).join('|')); leaveRun();
  const b = (startFloor(2), currentRun().questions.map(q => q.prompt).join('|')); leaveRun();
  ok(a !== b, 'a new try gets new questions');

  // boss floors don't record a drill
  TOWER.top = 3; const h = DRILLS.hist.length;
  startFloor(4);
  for (let i = 0; i < 4; i++) { const r = currentRun(); answerRun(respond(r.questions[r.i], true)); last = nextQuestion(); }
  ok(last.cleared && TOWER.top === 4 && DRILLS.hist.length === h, 'boss clears without touching the skill map');
  leaveRun();
  return n;
}
