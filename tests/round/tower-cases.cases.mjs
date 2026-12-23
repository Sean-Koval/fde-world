// Run by tower-cases.test.mjs after bundling. The players here see only what is on the screen: the wall, the cards they
// opened, the customer's notes and the options. Prints how often each one clears.
import './ls-mock.mjs';
import { SYSTEMS, CAUSES, BRANCHES, CARD_IDS, SPLIT, OWN_CARD, DAYS, SINCE, makeCase, marksOf, needs, shown, wallOf, outcome, after, reading, theoryLine, actionLabel, defendCase, defendItems, looksFor, canPair, shiftsFor } from '../../game/src/core/tower-cases.js';
import { TURNS, TURN_KINDS, bankOf, askBank, bankQuestions } from '../../game/src/core/tower-turns.js';
import { rng, makeDrill } from '../../game/src/core/drills.js';
import { rulesOf, FLOORS, TOWER, resetTower, loadTower, startFloor, currentRun, openCard, callShift, nextShift, tellSponsor, shiftResult, defendLanding, landingDefended, answerRun, nextQuestion, leaveRun, floorQuestions, starsOf } from '../../game/src/core/tower.js';
import { DRILLS, loadDrills } from '../../game/src/core/career.js';
import { cleanSide } from '../../game/src/core/sidesave.js';
import { highQuestions } from '../../game/src/core/tower-high.js';

const LANDINGS = Array.from({ length: 15 }, (_, i) => (i + 1) * 4);

/* ---------- the careful player: rules a person could follow ---------- */
// 1. Which look is it? Compare each type before and since: has it moved by more than its margins?
export function lookOf(c) {
  const rows = wallOf(c).rows.slice(1), moved = rows.map(x => Math.abs(x.now - x.was) > Math.hypot(x.wasM, x.nowM));
  const n = moved.filter(Boolean).length;
  return { look: n >= 2 ? 'all' : n === 1 ? 'one' : 'flat', type: moved.indexOf(true) };
}
// 2. Open the two cards that tell that look's three causes apart (and the third, where there is one).
const cardsFor = (look, looks) => [...SPLIT[look], look === 'one' ? 'mix' : 'deploys'].slice(0, looks);
// 3. Read them.
function readCause(c, open, look, type, pairs, r) {
  const X = c.cards, has = id => open.includes(id), hard = has('mix') && X.mix.now[2] - X.mix.was[2] >= 8;
  const pp = X.people.people - X.people.peopleWas, jj = X.people.judge - X.people.judgeWas;
  const guess = l => l[Math.floor(r() * l.length)];
  let out;
  if (look === 'all') {
    if (has('tools') && X.tools.now > X.tools.was * 2) out = 'provider';
    else if (has('people') && Math.abs(pp) < 4) out = 'judge';
    else out = guess(BRANCHES.all.filter(x => !(x === 'provider' && has('tools')) && !(x === 'judge' && has('people'))));
    if (pairs && out !== 'judge' && has('people') && Math.abs(jj) - Math.abs(pp) >= 5) return [out, 'judge'];
  } else if (look === 'one') {
    const rel = X.deploys.rows.find(v => v.scope === c.sys.slices[type]), pg = X.index.changed.find(h => h.about === c.sys.slices[type]);
    if (has('index') && pg && X.index.age >= pg.ago) out = 'index';
    else if (has('deploys') && rel) out = 'prompt';
    else out = guess(BRANCHES.one.filter(x => !(x === 'index' && has('index')) && !(x === 'prompt' && has('deploys'))));
    if (pairs && hard) return [out, 'mix'];
  } else if (hard) out = 'mix';
  else if (has('traces') && X.traces.rows.some(t => /follow|obey/.test(t.note))) out = 'inject';
  else out = guess(BRANCHES.flat.filter(x => !(x === 'mix' && has('mix')) && !(x === 'inject' && has('traces'))));
  return [out];
}
// 4. The move follows from the cause and from what the customer said about it.
const SAID = [[/leak/, 'forward'], [/nothing we need/, 'rollback'], [/weekly chart/, 'recal'], [/goes out\. Nobody/, 'ungate'], [/nobody has ever tested/, 'retry'], [/passed our full test/, 'fallback'], [/forty minutes/, 'rebuild'], [/two days/, 'holddocs'],
  [/same day/, 'askback'], [/permanent/, 'parser'], [/We agreed/, 'report'], [/has to pass/, 'route'], [/without asking/, 'cutoff'], [/only writes a draft/, 'quarantine'], [/A person checks/, 'leave'], [/need to be sure/, 'more'], [/by hand/, 'stop']];
function moveFor(c, cause) {
  const says = c.facts.find(f => f.about === cause); if (!says) return c.actOpts[0];
  const up = wallOf(c).rows[0].now > wallOf(c).rows[0].was;
  return cause === 'prompt' && up ? 'keep' : (SAID.find(([re]) => re.test(says.says)) || [0, 'stop'])[1];
}
const careful = (c, cs, r) => { const { look, type } = lookOf(c), open = cardsFor(look, cs.looks), causes = readCause(c, open, look, type, cs.pairs, r); return { open, causes, act: moveFor(c, causes[0]) }; };
const withCards = pair => (c, cs, r) => { const { look, type } = lookOf(c), open = pair.slice(0, cs.looks), causes = readCause(c, open, look, type, cs.pairs, r); return { open, causes, act: moveFor(c, causes[0]) }; };
const one = (r, a) => a[Math.floor(r() * a.length)];
const same = (cause, act) => (c, cs, r) => ({ open: careful(c, cs, r).open, causes: [c.causeOpts.includes(cause) ? cause : c.causeOpts[0]], act: act && c.actOpts.includes(act) ? act : moveFor(c, cause) });
const longest = (a, f) => a.reduce((m, x) => (f(x).length > f(m).length ? x : m));
const PLAYERS = {
  careful,
  'always "a release", go back': same('prompt', 'rollback'), 'always "the scoring"': same('judge'), 'always "normal", leave it': same('noise', 'leave'),
  'always "planted text", switch off': same('inject', 'stop'),
  'same answer as last time': (c, cs, r, k) => { const p = cs.shifts[k - 1]; return p ? { open: careful(c, cs, r).open, causes: p.causes, act: p.act } : careful(c, cs, r); },
  'the customer\'s theory': (c, cs, r) => ({ open: careful(c, cs, r).open, causes: [c.theory], act: moveFor(c, c.theory) }),
  'reads the wall, opens nothing': (c, cs, r) => { const { look, type } = lookOf(c), causes = readCause(c, [], look, type, cs.pairs, r); return { open: [], causes, act: moveFor(c, causes[0]) }; },
  'the longest answer every time': (c, cs, r) => ({ open: careful(c, cs, r).open, causes: [longest(c.causeOpts, x => CAUSES[x].label)], act: longest(c.actOpts, a => actionLabel(a, c)) }),
  'the first answer every time': (c, cs, r) => ({ open: CARD_IDS.slice(0, cs.looks), causes: [c.causeOpts[0]], act: c.actOpts[0] }),
  'switches off when it can be done by hand': (c, cs, r) => { const f = c.facts.find(x => /by hand/.test(x.says)); return { open: careful(c, cs, r).open, causes: [f ? f.about : one(r, c.causeOpts)], act: f ? 'stop' : one(r, c.actOpts) }; },
  random: (c, cs, r) => ({ open: CARD_IDS.slice().sort(() => r() - 0.5).slice(0, cs.looks), causes: [one(r, c.causeOpts)], act: one(r, c.actOpts) }),
};
// Share of cases cleared. The words for the sponsor (a fifth mark) are guessed one in four, by everybody.
export function clears(player, n, cases = 300) {
  const { count, clear } = rulesOf(n); let won = 0, perfect = 0;
  for (let s = 1; s <= cases; s++) {
    const cs = makeCase(n, s * 7919 + n, count), r = rng(s * 31 + n); let m = 0;
    cs.shifts.forEach((c, k) => { const got = marksOf(c, player(c, cs, r, k)); m += got.cause + got.act; });
    if (cs.tell && r() < 0.25) m++;
    if (m >= clear) won++; if (m >= shiftsFor(count) * 2) perfect++;
  }
  return won / cases;
}

export async function run(assert) {
  let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

  /* the numbers agree with each other, for every landing and many seeds */
  const seen = {}, acts = {}, off = { right: 0, said: 0, all: 0 };
  for (const fl of LANDINGS) for (let s = 1; s <= 60; s++) {
    const { count } = rulesOf(fl), cs = makeCase(fl, s * 104729, count), at = `floor ${fl} seed ${s}`;
    assert.equal(cs.shifts.length * 2 + (cs.tell ? 1 : 0), count, `${at}: two marks a change, and one for the sponsor when the floor has an odd one`);
    assert.equal(cs.looks, fl >= 48 ? 3 : 2);
    for (const c of cs.shifts) {
      c.causes.forEach(x => { seen[x] = (seen[x] | 0) + 1; }); acts[c.act] = (acts[c.act] | 0) + 1;
      assert.ok(c.causes.every(x => c.causeOpts.includes(x)) && BRANCHES[c.branch].every(x => c.causeOpts.includes(x)), `${at}: the cause and its look-alikes are on offer`);
      off.all++; const hand = c.facts.find(f => /by hand/.test(f.says)); if (c.act === 'stop') { off.right++; assert.ok(hand && hand.about === c.cause && ['inject', 'prompt'].includes(c.cause) && c.dir < 0, `${at}: switching it off is right only where the customer says people can take over, and nothing smaller works`); } if (hand) off.said++;
      assert.ok(c.actOpts.includes(c.act) && new Set(c.actOpts).size === c.actOpts.length && c.actOpts.length === 6, `${at}: six different moves with the right one`);
      assert.ok(new Set(c.actOpts.map(a => actionLabel(a, c))).size === 6);
      assert.ok(c.facts.length === 3 && c.facts.some(f => f.about === c.cause), `${at}: the customer says one thing about each look-alike`);
      assert.ok(c.days.length === DAYS && c.days.every(d => d.length === 3 && d.every(x => x.k >= 0 && x.k <= x.n)), `${at}: days`);
      assert.ok(needs(c).length <= cs.looks && shown(c, needs(c)) && !shown(c, []), `${at}: the looks are enough`);
      assert.ok(c.causes.length === 1 || canPair(fl), `${at}: two at once only high up`);
      const X = c.cards, p = X.people;
      assert.ok(p.a + p.b + p.c + p.d === p.N && Math.min(p.a, p.b, p.c, p.d) >= 0, `${at}: the people table adds up`);
      assert.ok(X.mix.was.reduce((a, b) => a + b) === 100 && X.mix.now.reduce((a, b) => a + b) === 100, `${at}: shares add up to 100`);
      const w = wallOf(c), d = (w.rows[0].now - w.rows[0].was) * 100;
      assert.ok(Math.abs(p.judge - p.judgeWas - d) < 7.5, `${at}: the judge on the card moved like the wall did (${p.judge - p.judgeWas} against ${d.toFixed(1)})`);
      assert.equal(X.traces.rows.length, 5); assert.equal(X.traces.rows.some(t => t.plant), c.cause === 'inject');
      const words = JSON.stringify([c.facts, c.actOpts.map(a => actionLabel(a, c)), c.actOpts.map(a => { const o = outcome(c, c.causes, a); const f = after(cs, c, a); assert.ok(o.did && o.truth && o.key && f.score.length === 4 && f.score.every((v, i) => (a === 'stop' && i < 2 ? v === null : v > 0 && v <= 1)) && f.bad >= 0); return o; }), CARD_IDS.map(id => reading(id, c)), theoryLine(c)]);
      assert.ok(!/NaN|undefined|null|Infinity|\[object/.test(words), `${at}: no broken words: ${(words.match(/.{40}(NaN|undefined|null|Infinity|\[object).{20}/) || [])[0]}`);
    }
    assert.ok(cs.shifts.every((c, k) => !k || (c.cause !== cs.shifts[k - 1].cause && c.branch !== cs.shifts[k - 1].branch)), `${at}: the next change never looks or is the same`);
    const qs = defendCase(cs); assert.ok(qs.length === 2 && qs.every(q => q.options.length === 4 && new Set(q.options).size === 4 && q.answer >= 0), `${at}: two why questions`);
    for (const it of defendItems(cs)) assert.ok(!it.bad.includes(it.good), `${at}: a why question has one right reading`);
    n++;
  }
  ok(Object.keys(CAUSES).every(c => seen[c] > 60), `every cause turns up: ${JSON.stringify(seen)}`);
  ok(Object.values(acts).length >= 17 && Object.values(acts).every(v => v > 15), `every move is right somewhere: ${JSON.stringify(acts)}`);
  ok(off.right / off.all > 0.03 && off.right / off.all < 0.16, `switching it all off is right now and then, never often (${(off.right / off.all * 100).toFixed(1)}% of changes)`);
  ok(off.said > off.right * 1.6, `and the words that make it right are heard as often where it is wrong (${off.said} times, right ${off.right})`);
  ok(JSON.stringify(makeCase(20, 99, 5)) === JSON.stringify(makeCase(20, 99, 5)), 'the same seed is the same case');
  ok(SYSTEMS.length === 10 && new Set(SYSTEMS.map(s => s.company)).size === 10 && SYSTEMS.every(s => s.slices.length === 3 && s.slices.every(x => x.length <= 12) && s.pages.length === 3 && s.fails.length === 4 && s.tools.length === 2 && s.fine.length === 4 && s.plant.length === 4), 'ten customers with everything they need');
  ok(SYSTEMS.every(s => s.fails.every(f => s.slices.includes(f[0]) && !/follow|obey/.test(f[3])) && s.slices.includes(s.fine[0]) && s.slices.includes(s.plant[0]) && /followed/.test(s.plant[3])), 'every result is of a type the customer has, and only planted text obeys words it read');
  ok(!/[\u2013\u2014]|microsoft|google|amazon|openai|anthropic|claude|salesforce|slack/i.test(JSON.stringify(SYSTEMS)), 'no dashes and no real company in their words');
  { const met = new Set(); for (const fl of LANDINGS) for (let s = 1; s <= 40; s++) { const a = makeCase(fl, s * 31337, 4), b = makeCase(fl + 4, s * 7, 4); met.add(a.sys.id); assert.notEqual(a.sys.id, b.sys.id); } ok(met.size === 10, 'all ten turn up, and never the same one on two landings in a row'); }
  /* two new players don't meet the same first case, and one player's case is there after a reload */
  { const first = new Set(), who = new Set(); for (let p = 1; p <= 40; p++) { resetTower(); TOWER.top = 3; if (p > 1) TOWER.who = p * 99991; startFloor(4); const cs = currentRun().cs; first.add(`${cs.sys.id}:${cs.shifts.map(c => c.causes).join()}`); who.add(TOWER.who); const seed = TOWER.run.seed, mine = TOWER.who; loadTower(); assert.ok(mine > 0 && TOWER.who === mine && TOWER.run.seed === seed && currentRun().cs.sys.id === cs.sys.id); }
    ok(first.size > 20, `the first case on the first landing differs from player to player (${first.size} of 40)`);
    resetTower(); TOWER.top = 3; TOWER.who = 5; startFloor(4); const a = TOWER.run.seed; leaveRun(); startFloor(4); ok(TOWER.run.seed !== a, 'and from try to try');
    localStorage.setItem('fdeg2.tower', JSON.stringify({ top: 3, tries: { 4: 1 }, run: { n: 4, seed: 77, i: 1, res: [{ ok: true }, { ok: true }], steps: [{ open: ['people'], causes: ['judge'], act: 'recal' }], done: false } })); loadTower(); ok(TOWER.top === 3 && TOWER.run === null && startFloor(4), 'a case left half done before the new customers came starts again, and the floors stay'); resetTower(); }

  /* who clears */
  const table = [];
  for (const [name, p] of Object.entries(PLAYERS)) table.push([name, LANDINGS.map(fl => clears(p, fl))]);
  const cardPairs = []; for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) cardPairs.push([CARD_IDS[i], CARD_IDS[j], CARD_IDS.find((_, x) => x !== i && x !== j)]);
  const fixed = LANDINGS.map(fl => Math.max(...cardPairs.map(cp => clears(withCards(cp), fl, 120)))); table.push(['the same cards every time (best set)', fixed]);
  console.log(`  ${'clears a landing'.padEnd(38)}${LANDINGS.map(f => String(f).padStart(5)).join('')}`);
  for (const [name, v] of table) console.log(`  ${name.padEnd(38)}${v.map(x => `${Math.round(x * 100)}%`.padStart(5)).join('')}`);
  for (const [name, v] of table) LANDINGS.forEach((fl, i) => (name === 'careful' ? ok(v[i] >= 0.93, `a careful player clears floor ${fl} (${v[i]})`) : ok(v[i] <= 0.1, `"${name}" rarely clears floor ${fl} (${v[i]})`)));

  /* two versions of every written question */
  let longest = 0, all = 0;
  for (const k of TURN_KINDS) {
    ok(bankOf(k).every(x => TURNS[k][x.id]) && Object.keys(TURNS[k]).length === bankOf(k).length, `${k}: every question has its counterpart`);
    for (const it of bankOf(k)) {
      const a = askBank(k, it, 0, rng(5)), b = askBank(k, it, 1, rng(6)), good = q => q.options[q.answer];
      ok(a.prompt !== b.prompt && good(a) !== good(b) && b.options.includes(good(a)), `${k}/${it.id}: the old answer is on offer when the fact has changed, and wrong`);
      ok(TURNS[k][it.id].apart || a.options.includes(good(b)), `${k}/${it.id}: and the other way round`);
      for (const q of [a, b]) {
        const len = q.options.filter((_, i) => i !== q.answer).map(o => o.length).sort((x, y) => x - y);
        ok(q.options.length === 4 && new Set(q.options).size === 4 && q.explain.length > 40, `${k}/${q.id}: four options and a reason`);
        ok(good(q).length <= 1.25 * len[1], `${k}/${q.id}: the right answer isn't much longer (${good(q).length} against ${len})`);
        all++; if (good(q).length > len[2]) longest++;
      }
    }
  }
  ok(longest / all <= 0.4, `the right answer is the longest in ${longest} of ${all}`);
  // someone who learned every original answer, on the floors that use written questions
  const known = {}; for (const k of TURN_KINDS) for (const it of bankOf(k)) known[it.good] = true;
  const written = FLOORS.filter(f => !f.boss && (f.kinds || [f.kind]).every(k => TURN_KINDS.includes(k)));
  const memo = written.map(f => { let won = 0; for (let s = 1; s <= 400; s++) { const fq = floorQuestions(f.n, s * 7717), r = rng(s); if (fq.questions.filter(q => { const i = q.options.findIndex(o => known[o]); return (i >= 0 ? i : Math.floor(r() * 4)) === q.answer; }).length >= rulesOf(f.n).clear) won++; } return won / 400; });
  console.log(`  knows every original answer by heart: clears ${Math.round(100 * Math.min(...memo))}% to ${Math.round(100 * Math.max(...memo))}% of tries on the ${written.length} floors of written questions (it was 100%)`);
  ok(Math.max(...memo) <= 0.1, 'knowing the original answers is not enough');
  ok(['garden', 'slice'].every(id => { const s = new Set(); for (let i = 1; i < 200; i++) for (const q of highQuestions(id === 'garden' ? 'stats3' : 'judge2', i * 77, 5)) if (q.id === id) s.add(q.options[q.answer].slice(0, 20)); return s.size >= 2; }), 'the two fixed answers among the number questions now depend on the numbers');
  ok(makeDrill('framing', 3).questions.every(q => bankOf('framing').some(x => x.prompt === q.prompt)), 'Career drills still ask the plain banks');

  /* a miss comes back changed */
  resetTower(); loadDrills();
  startFloor(1); let run = currentRun(); const q0 = run.questions[0];
  answerRun((q0.answer + 1) % 4); ok(TOWER.miss[`framing-${q0.base}`] === (q0.version ? 0 : 1), 'a miss is kept, with the version to ask next');
  for (let i = 0; i < 3; i++) { nextQuestion(); const q = currentRun().questions[currentRun().i]; answerRun(q.answer); } nextQuestion(); leaveRun();
  ok(DRILLS.hist.at(-1).misses.join() === q0.base, 'the skill map hears which question it was');
  startFloor(1); run = currentRun(); const again = run.questions.find(q => q.base === q0.base);
  ok(again && again.version !== q0.version && again.prompt !== q0.prompt, 'the next climb asks it again with the fact changed');
  loadTower(); ok(currentRun().questions.map(q => q.id).join() === run.questions.map(q => q.id).join(), 'and the same questions after a reload');
  while (!currentRun().done) { answerRun(currentRun().questions[currentRun().i].answer); nextQuestion(); }
  ok(!Object.keys(TOWER.miss).length, 'answered right, it is let go'); leaveRun();
  ok(JSON.stringify(bankQuestions('scope', 7, 5)) === JSON.stringify(bankQuestions('scope', 7, 5)), 'the same seed asks the same questions');

  /* a landing, played through the saved run */
  TOWER.top = 3; const h = DRILLS.hist.length;
  startFloor(4); run = currentRun(); ok(run.cs && run.total === 4 && !run.questions, 'a landing is a case');
  const c0 = run.cs.shifts[0], first = needs(c0);
  ok(callShift(c0.causes, 'nonsense') === null && callShift([], c0.act) === null && callShift(['prompt', 'judge'], c0.act) === null, 'a call needs one real cause and a real move');
  first.forEach(id => ok(openCard(id), `opens ${id}`)); ok(!openCard(first[0]), 'a card opens once');
  CARD_IDS.filter(id => !first.includes(id)).forEach(id => openCard(id)); ok(TOWER.run.steps[0].open.length === 2, 'two looks and no more');
  loadTower(); ok(currentRun().steps[0].open.length === 2, 'the open cards survive a reload');
  const m = callShift(c0.causes, c0.act); ok(m.cause === 1 && m.act === 1 && callShift(c0.causes, c0.act) === null, 'the right call earns both marks, once');
  ok(shiftResult(run.cs, 0, TOWER.run.steps[0]).actOk, 'and the days after say so'); ok(nextShift().more, 'on to the second change');
  const c1 = run.cs.shifts[1]; const g = callShift(c1.causes, c1.act); ok(!g.shown && g.cause === 0 && g.act === 0, 'right with nothing open is a guess, and earns nothing');
  let end = nextShift(); ok(end.total === 4 && end.ok === 2 && !end.cleared && TOWER.top === 3, 'two of four is not enough'); leaveRun();
  startFloor(4); run = currentRun(); for (const c of run.cs.shifts) { needs(c).forEach(openCard); callShift(c.causes, c.act); end = nextShift(); }
  ok(end.cleared && end.firstClear && TOWER.top === 4 && TOWER.best[4] === 4 && starsOf(4) === 2, 'all four marks clear it and earn the perfect star');
  ok(DRILLS.hist.length === h + 2 && DRILLS.hist.at(-1).kind === 'stats' && DRILLS.hist.at(-1).correct === 4, 'a landing counts toward reading eval statistics');
  defendLanding(4, 1); ok(!landingDefended(4), 'one why is not a defence'); defendLanding(4, 2); defendLanding(4, 0); loadTower(); ok(landingDefended(4), 'two are, and it stays'); leaveRun();
  TOWER.top = 15; startFloor(16); run = currentRun(); run.cs.shifts.forEach((c, k) => { needs(c).forEach(openCard); callShift(c.causes, c.act); end = nextShift(); });
  ok(end.more && run.cs.tell && currentRun().i === 2, 'a five mark landing ends with words for the sponsor');
  ok(tellSponsor(run.cs.tell.answer).ok && tellSponsor(0) === null, 'said once'); end = nextShift(); ok(end.ok === 5 && end.cleared, 'five of five'); leaveRun();

  /* saves */
  const old = { top: 23, tries: { 4: 2, 13: 1 }, best: { 4: 4, 8: 3, 13: 5 }, found: { 4: ['a', 'b'], 13: ['a'] }, sorted: { 1: true }, run: { n: 24, seed: 5, i: 2, res: [{ ok: true }, { ok: false }], done: false } };
  localStorage.setItem('fdeg2.tower', JSON.stringify(old)); loadTower();
  ok(TOWER.top === 23 && starsOf(4) === 3 && starsOf(8) === 1 && starsOf(13) === 2 && TOWER.sorted[1], 'an old save keeps its floors, bests, notes, sorts and stars');
  ok(TOWER.run === null && startFloor(24), 'a landing left half answered in the old game starts again as a case'); leaveRun();
  TOWER.miss = { 'framing2-users': 1, 'scope-cut': 0 }; TOWER.dv = { 4: 2 }; startFloor(23); const moved = cleanSide('tower', JSON.parse(localStorage.getItem('fdeg2.tower')));
  ok(moved.top === 23 && moved.miss['framing2-users'] === 1 && moved.dv[4] === 2 && moved.run === null, 'the save file carries the new parts'); resetTower();
  return n;
}
