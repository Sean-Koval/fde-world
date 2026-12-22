// Cases for career.test.mjs (bundled by it with esbuild). A localStorage stand-in is installed before the core loads.
import './ls-mock.mjs';
import { kappaStats, judgeVerdict, seDiff, lehrN, pairedZ, sweepLower, barSetSize, makeDrill, freshSeed, gradeAnswer, parseNum, drillScore, DRILL_KINDS, INJECTION_BANK, FRAMING_BANK, GATE_OPTIONS } from '../../game/src/core/drills.js';
import { PRO, _reload, recordRound, weeklyId, weekMonday, listCompanies, bestPlay, seenBefore, loadPro, isUnlocked, openTier, FLOOR } from '../../game/src/core/progress.js';
import IDX from '../../game/src/data/index.json';
import { DRILLS, recordDrill, skillLevel, skillMap, suggestDrill, streak, thisWeek, badges, nextUnlock, titleOf, exportText, parseSave, importSave,
  loadDrills, SKILLS, practiceDays, evidence } from '../../game/src/core/career.js';

export async function run(assert) {
  let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; }; const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++; };
  const near = (a, b, t, m) => { assert.ok(Math.abs(a - b) <= t, `${m}: ${a} vs ${b}`); n++; };

  /* maths */
  const k = kappaStats({ a: 70, b: 9, c: 6, d: 15 });
  near(k.po, 0.85, 1e-9, 'agreement'); near(k.pe, 0.79 * 0.76 + 0.21 * 0.24, 1e-9, 'chance agreement'); near(k.kappa, 0.5704, 0.001, 'kappa'); near(k.fpr, 9 / 24, 1e-9, 'false-pass rate');
  eq(kappaStats({ a: 50, b: 0, c: 0, d: 50 }).kappa, 1, 'perfect kappa');
  eq(judgeVerdict(0.8, 0.05), 0, 'gate'); eq(judgeVerdict(0.55, 0.2), 1, 'triage'); eq(judgeVerdict(0.3, 0.05), 2, 'not yet: low kappa'); eq(judgeVerdict(0.8, 0.3), 2, 'not yet: false passes');
  near(seDiff(0.7, 0.75, 200), Math.sqrt(0.21 / 200 + 0.1875 / 200), 1e-12, 'SE diff');
  eq(lehrN(0.8, 0.05), 1024, 'Lehr n'); near(pairedZ(30, 12), 18 / Math.sqrt(42), 1e-12, 'paired z');
  eq(barSetSize(0.99), 381, 'clean sweep needs 381 items to show 99%'); eq(barSetSize(0.97), 125, 'and 125 for 97%');
  for (const b of [0.97, 0.98, 0.99, 0.995]) { const m = barSetSize(b); ok(sweepLower(m) >= b && sweepLower(m - 1) < b, `bar ${b}: ${m} is the smallest clean sweep that shows it`); }

  /* stats drill: the last slot is sample size or ship-bar set size, about half each; rule of three also counts */
  let barN = 0, fitN = 0, cantN = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const q = makeDrill('stats', seed).questions[3];
    ok(q.id === 'n' || q.id === 'bar', `stats seed ${seed}: last question is n or bar`);
    if (q.id !== 'bar') continue;
    barN++;
    const b = Number(q.prompt.match(/at least ([\d.]+)%/)[1]) / 100, have = Number(q.prompt.match(/has (\d+) items/)[1]);
    eq(q.answer, barSetSize(b), `stats seed ${seed}: bar answer`);
    ok(gradeAnswer(q, String(Math.round(3 / (1 - b)))).ok, `stats seed ${seed}: rule of three answer counts`);
    ok(!gradeAnswer(q, String(have)).ok || have >= q.answer * 0.75, `stats seed ${seed}: the set's own size is not the answer`);
    ok(!gradeAnswer(q, String(Math.round(1 / (1 - b)))).ok, `stats seed ${seed}: 1/(1-bar) is too small`);
    if (have >= q.answer) { fitN++; ok(/can show it/.test(q.explain), `stats seed ${seed}: says the set can show it`); }
    else { cantN++; ok(/can never show the bar/.test(q.explain), `stats seed ${seed}: says the set can never show it`); }
  }
  ok(barN > 120 && barN < 280, `ship-bar question in about half of stats drills (${barN}/400)`); ok(fitN > 10 && cantN > 10, `both outcomes appear (${fitN} fit, ${cantN} can't)`);

  /* drills: deterministic, well-formed, self-consistent */
  for (const kd of DRILL_KINDS) for (const seed of [1, 7, 42, 99991, 123456789, 4294967295]) {
    const a = makeDrill(kd.id, seed), b = makeDrill(kd.id, seed);
    eq(JSON.stringify(a), JSON.stringify(b), `${kd.id} seed ${seed} deterministic`);
    eq(a.questions.length, 4, `${kd.id} has 4 questions`);
    for (const q of a.questions) {
      ok(q.prompt && q.explain, `${kd.id}/${q.id} has prompt and explanation`);
      if (q.kind === 'mc') { ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length, `${kd.id}/${q.id} answer index`); ok(gradeAnswer(q, q.answer).ok, `${kd.id}/${q.id} right option grades right`); ok(!gradeAnswer(q, (q.answer + 1) % q.options.length).ok, `${kd.id}/${q.id} wrong option grades wrong`); }
      else { ok(Number.isFinite(q.answer), `${kd.id}/${q.id} numeric answer`); ok(gradeAnswer(q, String(q.answer)).ok, `${kd.id}/${q.id} exact grades right`); ok(!gradeAnswer(q, String(q.answer * 3 + 10)).ok, `${kd.id}/${q.id} far off grades wrong`); }
    }
    if (kd.id === 'judge') {
      const t = a.questions[0].table.rows; const s = kappaStats({ a: t[0][1], b: t[0][2], c: t[1][1], d: t[1][2] });
      near(a.questions[1].answer, s.kappa, 0.006, 'judge drill kappa matches its table'); eq(a.questions[3].options[a.questions[3].answer], GATE_OPTIONS[judgeVerdict(s.kappa, s.fpr)], 'judge drill verdict matches rule (options are shuffled)');
    }
  }
  ok(makeDrill('judge', 1).questions[1].answer !== makeDrill('judge', 2).questions[1].answer || makeDrill('judge', 1).questions[0].answer !== makeDrill('judge', 2).questions[0].answer, 'different seeds differ');
  eq(makeDrill('nope', 1), null, 'unknown kind');

  /* judge drill: the third slot is the false-pass rate or, about half the time, the live pass rate corrected for the
     judge's misses and false passes; two-decimal s and f still count, the raw judged share never does */
  let liveN = 0, overN = 0, underN = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const d = makeDrill('judge', seed), q = d.questions[2];
    ok(q.id === 'fpr' || q.id === 'live', `judge seed ${seed}: third question is fpr or live`);
    if (q.id !== 'live') continue;
    liveN++;
    const T = q.table.rows, sens = T[0][1] / (T[0][1] + T[1][1]), f = T[0][2] / (T[0][2] + T[1][2]);
    const judged = Number(q.prompt.match(/passes ([\d.]+)%/)[1]) / 100, two = x => Math.round(x * 100) / 100;
    near(q.answer, (judged - f) / (sens - f) * 100, 0.06, `judge seed ${seed}: live answer is (judged - f) / (s - f)`);
    ok(gradeAnswer(q, ((judged - two(f)) / (two(sens) - two(f)) * 100).toFixed(1)).ok, `judge seed ${seed}: two-decimal s and f count`);
    ok(!gradeAnswer(q, String(judged * 100)).ok, `judge seed ${seed}: the judge's raw pass share is not the answer`);
    ok(!gradeAnswer(q, String(Math.round((1 - f) * 1000) / 10)).ok || Math.abs((1 - f) * 100 - q.answer) < 2, `judge seed ${seed}: 1 - f is not the answer`);
    if (q.answer < judged * 100) { overN++; ok(/overstates/.test(q.explain), `judge seed ${seed}: says the judge overstates`); }
    else { underN++; ok(/understates/.test(q.explain), `judge seed ${seed}: says the judge understates`); }
    ok(/false passes/.test(d.questions[3].prompt), `judge seed ${seed}: gate question still names the false-pass rate`);
  }
  ok(liveN > 120 && liveN < 280, `live pass-rate question in about half of judge drills (${liveN}/400)`); ok(overN > 10 && underN > 10, `judge overstates and understates both appear (${overN}/${underN})`);
  ok(INJECTION_BANK.length >= 14 && FRAMING_BANK.length >= 14, 'banks hold at least three drills\' worth of questions');
  for (const b of [INJECTION_BANK, FRAMING_BANK]) ok(new Set(b.map(it => it.id)).size === b.length && new Set(b.map(it => it.prompt)).size === b.length, 'bank ids and prompts are unique');
  for (const it of [...INJECTION_BANK, ...FRAMING_BANK]) ok(it.bad.length === 3 && !it.bad.includes(it.good), `bank item ${it.id} has 3 distinct wrong options`);

  /* a new bank drill skips what the last two asked */
  for (const kind of ['injection', 'framing']) {
    let s = 0; const draw = () => (s = (s * 1664525 + 1013904223) >>> 0), hist = [], ids = seed => makeDrill(kind, seed).questions.map(q => q.id);
    let again = 0, older = 0;
    for (let i = 0; i < 60; i++) {
      const seed = freshSeed(kind, hist, draw), now = ids(seed);
      if (hist.length) again += now.filter(id => ids(hist[hist.length - 1].seed).includes(id)).length;
      if (hist.length > 1) older += now.filter(id => ids(hist[hist.length - 2].seed).includes(id)).length;
      hist.push({ kind: 'judge', seed: 5 }, { kind, seed }); hist.splice(0, hist.length, ...hist.filter(h => h.kind === kind));
    }
    eq(again, 0, `${kind}: no question comes back in the very next drill`); ok(older <= 6, `${kind}: hardly any from the drill before that (${older} in 60)`);
    eq(new Set(hist.flatMap(h => ids(h.seed))).size, kind === 'injection' ? INJECTION_BANK.length : FRAMING_BANK.length, `${kind}: every question still comes up`);
  }
  eq(freshSeed('judge', [{ kind: 'judge', seed: 7 }], () => 42), 42, 'number drills take the first seed'); eq(freshSeed('framing', [], () => 42), 42, 'no history takes the first seed');
  ok(Number.isInteger(freshSeed('framing', [null, { kind: 'framing' }, { kind: 'framing', seed: 3 }])), 'odd history rows are ignored');

  /* grading tolerances */
  const pq = { kind: 'num', unit: '%', tol: 1, answer: 82.5 };
  ok(gradeAnswer(pq, '82%').ok, '82% within 1'); ok(gradeAnswer(pq, '0.83').ok, 'share accepted for percent'); ok(!gradeAnswer(pq, '80').ok, '80 outside 1'); ok(!gradeAnswer(pq, 'abc').ok, 'text rejected');
  const rq = { kind: 'num', unit: 'items', tol: 0.25, rel: true, answer: 1000 };
  ok(gradeAnswer(rq, '1,200').ok, 'relative tolerance 20%'); ok(!gradeAnswer(rq, '1300').ok, 'relative tolerance 30% fails');
  eq(parseNum(' 3.5 pts'), 3.5, 'parse with unit'); eq(drillScore(4, 4), 4, 'perfect score'); eq(drillScore(0, 4), 1, 'zero score'); eq(drillScore(2, 4), 2.5, 'half score');

  /* skill levels */
  eq(skillLevel([]).level, 0, 'no evidence');
  eq(skillLevel([{ v: 4, w: 1, t: 1 }]).level, 4, 'one perfect score caps at 4');
  eq(skillLevel([1, 2, 4].map((v, t) => ({ v: 4, w: 1, t }))).level, 5, 'three strong scores reach 5');
  eq(skillLevel([{ v: 1.5, w: 1, t: 1 }]).level, 1, 'beginner'); eq(skillLevel([{ v: 2.2, w: 1, t: 1 }]).level, 2, 'developing'); eq(skillLevel([{ v: 2.8, w: 1, t: 1 }]).level, 3, 'competent');
  ok(skillLevel([{ v: 1, w: 1, t: 1 }, { v: 1, w: 1, t: 2 }, { v: 4, w: 1, t: 3 }, { v: 4, w: 1, t: 4 }]).trend > 0, 'rising trend');
  ok(skillLevel([{ v: 1, w: 1, t: 1 }, { v: 4, w: 1, t: 2 }]).mean > 2.5, 'recent counts more');

  /* history, drills, map, badges, streak */
  const day = i => `2026-12-${String(i).padStart(2, '0')}`;
  PRO.tier = 2; PRO.hist = [
    { sid: 'meridian', name: 'Meridian', tier: 2, date: day(10), verdict: 'Lean no', avg: 2.4, fin: { discovery: 2, problem: 2, plan: 3, design: 2.5, exec: 2.5 }, weak: { framing: 2, injection: 1.5, judge: 1, stats: 1, constraint: 3 }, af: 1, mode: 'scripted' },
    { sid: 'larchmont', name: 'Larchmont', tier: 2, date: day(12), verdict: 'Hire', avg: 3.4, fin: { discovery: 3.5, problem: 3.5, plan: 3, design: 3.5, exec: 3.5 }, weak: { framing: 3.5, injection: 3.5, judge: 2, stats: 4, constraint: 3.5 }, af: 0, mode: 'claude',
      dbf: { gap: { design: 'Name the false-pass rate.' }, afs: [], flags: [], found: 9, facts: 12, missed: ['Hidden text in pay stubs'], q: 14, curve: true, ship: true, problem: 'Verifiers spend 40 min per file', metric: 'minutes per file', pn: '', xn: '' } },
  ];
  DRILLS.hist.length = 0;
  let map = skillMap(); const judge = map.find(s => s.id === 'judge');
  ok(judge.level >= 1 && judge.level <= 2, 'judge low from rounds'); eq(suggestDrill(map).id, 'judge', 'suggests weakest drillable skill');
  eq(map.length, SKILLS.length, 'every skill on the map');
  for (let i = 0; i < 3; i++) recordDrill(makeDrill('judge', 10 + i), 4, 4, { date: day(13 + i), at: Date.UTC(2026, 11, 13 + i) });
  map = skillMap(); ok(map.find(s => s.id === 'judge').level > judge.level, 'drills raise the judge level');
  ok(suggestDrill(map).id !== 'judge', 'suggestion moves on');
  eq(streak(day(15)), 4, 'streak 12..15 counted from today'); eq(streak(day(16)), 4, 'streak stands until today ends'); eq(streak(day(18)), 0, 'gap breaks streak');
  const wk = thisWeek(day(15)); eq(wk, { rounds: 0, drills: 2 }, 'week of Mon Dec 14 (Dec 13 is Sunday)'); eq(thisWeek(day(12)).rounds, 2, 'week of Mon Dec 7');
  const got = badges().filter(b => b.got).map(b => b.id);
  for (const id of ['first', 'hire', 'perfect', 'inject']) ok(got.includes(id), `badge ${id}`);
  for (const id of ['strong', 'drill5', 'alldrills', 'streak7', 'clean3']) ok(!got.includes(id), `no badge ${id}`);
  eq(titleOf(2), 'FDE', 'title'); eq(nextUnlock().tier, 3, 'next unlock is tier 3'); ok(nextUnlock().companies.length >= 1, 'tier 3 opens companies');

  /* eval-stats evidence comes from the round's evals score; the ship question is only a fallback for older scoring */
  const sc0 = { id: 'x', company: 'X', tier: 1, ship: { correct: true }, facts: [] };
  const R0 = w => ({ res: { verdict: 'Lean hire', avg: 3, fin: {}, weak: w, af: [], gap: {} }, ship: true, found: [], log: [], problem: {} });
  const h0 = PRO.hist.length;
  recordRound(sc0, R0({ stats: 2.5 }), { date: day(16) }); eq(PRO.hist[PRO.hist.length - 1].weak.stats, 2.5, 'stats from the evals score');
  recordRound(sc0, R0({}), { date: day(16) }); ok(!('stats' in PRO.hist[PRO.hist.length - 1].weak), 'the ship pick alone no longer sets the stats skill');
  ok(PRO.hist[PRO.hist.length - 1].rep, 'second round at the same company is a replay'); ok(!PRO.hist[PRO.hist.length - 2].rep, 'first round is not');
  PRO.hist.splice(h0); PRO.up = ['2026-12-15'];

  /* fair progress: replays, stretch rounds, best counts */
  {
    const keep = { hist: PRO.hist, tier: PRO.tier, up: PRO.up, down: PRO.down };
    const S = (id, tier) => ({ id, company: id, tier, facts: [] });
    const RR = (avg, af = 0) => ({ res: { verdict: avg >= 3.25 ? 'Hire' : avg >= 2.75 ? 'Lean hire' : 'Lean no', avg, fin: {}, weak: {}, af: Array(af).fill('x'), gap: {} }, found: [], log: [], problem: {} });
    PRO.hist = []; PRO.tier = 3; PRO.up = []; PRO.down = 0;
    recordRound(S('a', 3), RR(3.5), { date: day(1) }); eq(PRO.up.length, 1, 'first Hire round counts toward promotion');
    recordRound(S('a', 3), RR(3.9), { date: day(2) }); eq(PRO.up.length, 1, 'a replay never counts toward promotion'); eq(PRO.tier, 3, 'still tier 3');
    recordRound(S('b', 4), RR(3.4), { date: day(3) }); eq(PRO.tier, 4, 'a stretch round can promote');
    PRO.tier = 3; PRO.up = []; PRO.down = 0;
    recordRound(S('c', 4), RR(2.0), { date: day(4) }); recordRound(S('d', 5), RR(2.0), { date: day(5) });
    eq(PRO.tier, 3, 'stretch rounds never demote'); eq(PRO.down, 0, 'stretch rounds add nothing to the demotion count');
    recordRound(S('e', 3), RR(2.0), { date: day(6) }); recordRound(S('e', 3), RR(1.5), { date: day(7) });
    eq(PRO.tier, 3, 'a replay never counts toward demotion'); eq(PRO.down, 1, 'one first round below 2.75');
    recordRound(S('f', 2), RR(2.0), { date: day(8) }); eq(PRO.tier, 2, 'two first rounds at or below the tier demote');
    /* never locked out: a demotion stops at the lowest tier with companies, and there is always a first visit open that can promote you */
    const T = t => IDX.scenarios.filter(s => s.tier === t && !s.sample).map(s => s.id), visit = ids => ids.map((id, i) => ({ sid: id, date: day(1 + i % 28), verdict: 'Lean no', avg: 2, af: 0 }));
    eq(FLOOR, 2, 'the lowest tier with companies is 2'); PRO.hist = []; PRO.tier = 2; PRO.up = []; PRO.down = 0;
    recordRound(S('q', 2), RR(1.5), { date: day(1) }); recordRound(S('r', 2), RR(1.5), { date: day(2) }); recordRound(S('u', 2), RR(1.5), { date: day(3) });
    eq(PRO.tier, 2, 'weak first rounds never drop you below the first tier with companies'); ok(IDX.scenarios.filter(s => !s.sample && isUnlocked(s)).length >= 6, 'its companies stay open');
    { const saved = JSON.stringify(PRO); localStorage.setItem('fdeg2.pro', JSON.stringify({ tier: 1, hist: [], up: [], down: 0 })); eq(loadPro().tier, 2, 'an old save at tier 1 loads at tier 2'); localStorage.setItem('fdeg2.pro', saved); }
    PRO.hist = visit(T(2).slice(1)); eq(openTier(), 2, 'one tier 2 company left: tier 2 only'); ok(!isUnlocked(IDX.scenarios.find(s => s.id === T(3)[0])), 'tier 3 stays locked');
    PRO.hist = visit(T(2)); eq(openTier(), 3, 'been to every tier 2 company: tier 3 opens as a stretch'); ok(isUnlocked(IDX.scenarios.find(s => s.id === T(3)[0])) && !isUnlocked(IDX.scenarios.find(s => s.id === T(4)[0])), 'tier 3 open, tier 4 locked');
    PRO.hist = visit([...T(2), ...T(3)]); eq(openTier(), 4, 'and so on up'); PRO.hist = visit(IDX.scenarios.map(s => s.id)); eq(openTier(), 5, 'been everywhere: nothing locked');
    PRO.hist = [{ sid: 'g', date: day(1), verdict: 'Hire', avg: 3.4, af: 0 }, { sid: 'g', date: day(2), verdict: 'Lean no', avg: 2.2, af: 0 }, { sid: 'g', date: day(3), verdict: 'Strong hire', avg: 3.9, af: 2 }];
    eq(bestPlay('g').verdict, 'Hire', 'best play: no auto-fail beats a higher average with one'); ok(seenBefore('g') && !seenBefore('zz'), 'seenBefore');
    PRO.hist = [{ sid: IDX.play_first, date: day(1), verdict: 'Hire', avg: 3.4, af: 0 }, { sid: IDX.play_first, date: day(2), verdict: 'Lean no', avg: 2.2, af: 0, rep: true }];
    const row = listCompanies().find(c => c.id === IDX.play_first);
    eq(row.verdict, 'Hire', 'the city keeps your best verdict'); eq(row.last, 'Lean no', 'and knows your last'); eq(row.plays, 2, 'and how often you played');
    /* replays weigh 0.3 on the skill map; Interview-ready needs fresh evidence over two days */
    const fr = SKILLS.find(x => x.id === 'framing');
    const ev = evidence(fr, [{ sid: 'h', date: day(1), fin: { problem: 4 } }, { sid: 'h', date: day(2), fin: { problem: 4 }, rep: true }], []);
    eq(ev.map(e => e.w), [1, 0.3], 'replay evidence weighs 0.3');
    eq(skillLevel([{ v: 4, w: 1, t: 1, date: day(1) }, { v: 4, w: 1, t: 2, date: day(1) }, { v: 4, w: 1, t: 3, date: day(1) }]).level, 4, 'three strong scores on one day stop at 4');
    eq(skillLevel([{ v: 4, w: 1, t: 1, date: day(1) }, { v: 4, w: 0.3, t: 2, date: day(2), rep: true }, { v: 4, w: 0.3, t: 3, date: day(3), rep: true }]).level, 4, 'mostly replays stop at 4');
    eq(skillLevel([{ v: 4, w: 1, t: 1, date: day(1) }, { v: 4, w: 1, t: 2, date: day(2) }, { v: 4, w: 0.3, t: 3, date: day(3), rep: true }]).level, 5, 'fresh work on two days reaches 5');
    PRO.hist = [{ sid: 'h', date: '2026-10-01', fin: { problem: 3 }, weak: {} }];
    ok(skillMap(PRO.hist, [], day(15)).find(x => x.id === 'framing').rusty, 'a skill untouched for 30+ days is rusty');
    ok(!skillMap(PRO.hist, [], '2026-10-20').find(x => x.id === 'framing').rusty, 'not rusty within 30 days');
    /* seven practice days within any fourteen, no chain to break */
    const H7 = [1, 3, 4, 6, 8, 11, 13].map(i => ({ sid: 'p', date: day(i) }));
    eq(practiceDays(day(14), 14, H7, []).best, 7, 'seven days in a fortnight with gaps'); eq(practiceDays(day(14), 14, H7, []).recent, 7, 'seven in the last 14');
    eq(practiceDays(day(30), 14, H7, []).recent, 0, 'none recently'); eq(practiceDays(day(30), 14, H7, []).best, 7, 'the best window stays');
    eq(practiceDays(day(14), 14, [1, 3, 5, 7, 9, 11, 16].map(i => ({ sid: 'p', date: day(i) })), []).best, 6, 'seven days spread over 16 is not enough');
    PRO.hist = keep.hist; PRO.tier = keep.tier; PRO.up = keep.up; PRO.down = keep.down;
  }

  /* save file round trip */
  const text = exportText(); const p = parseSave(text);
  ok(p.ok, 'export parses'); eq(p.summary.rounds, 2, 'summary rounds'); eq(p.summary.drills, 3, 'summary drills');
  const before = JSON.stringify({ hist: PRO.hist.map(h => h.name), dbf: PRO.hist[1].dbf, drills: DRILLS.hist.map(d => d.seed) });
  globalThis.localStorage.clear(); _reload(); loadDrills();
  eq(PRO.hist.length, 0, 'wiped'); eq(DRILLS.hist.length, 0, 'drills wiped');
  const r = importSave(text); ok(r.ok, 'import ok');
  eq(JSON.stringify({ hist: PRO.hist.map(h => h.name), dbf: PRO.hist[1].dbf, drills: DRILLS.hist.map(d => d.seed) }), before, 'round trip keeps rounds, debriefs and drills');
  eq(JSON.parse(globalThis.localStorage.getItem('fdeg2.pro')).hist.length, 2, 'import persisted to storage');
  ok(!parseSave('{oops').ok, 'bad JSON rejected'); ok(!parseSave('{"app":"other","pro":{}}').ok, 'foreign file rejected');
  const evil = JSON.parse(text); evil.pro.tier = 99; evil.pro.hist.push({ sid: 'x', date: 'yesterday' }, '<script>'); evil.drills.push({ kind: 'hack', date: day(1) }); evil.settings.look = 'javascript:';
  const pe = parseSave(JSON.stringify(evil)); ok(pe.ok, 'messy file still parses'); eq(pe.data.pro.tier, 5, 'tier clamped'); eq(pe.data.pro.hist.length, 2, 'bad rounds dropped'); eq(pe.data.drills.length, 3, 'bad drills dropped'); ok(!('look' in pe.data.settings), 'bad setting dropped');
  /* a second draft survives the save file; a malformed one is dropped without losing the round */
  {
    const o = JSON.parse(text), back = d2 => { o.pro.hist[1].dbf = Object.assign({}, o.pro.hist[1].dbf, { d2 }); return parseSave(JSON.stringify(o)).data.pro.hist; };
    eq(JSON.stringify(back({ k: 'evals', b: 2.25, a: 3.5 })[1].dbf.d2), JSON.stringify({ k: 'evals', b: 2.25, a: 3.5 }), 'the save file keeps a second draft');
    eq(back({ k: 'exec', b: -3, a: 99 })[1].dbf.d2.a, 4, 'second draft scores clamped');
    for (const bad of [{ k: '<b>', b: 2, a: 3 }, { k: 'plan', b: 'x', a: 3 }, { k: 'plan', b: null, a: 3 }, 'x', null]) { const h = back(bad); ok(h.length === 2 && h[1].dbf && !('d2' in h[1].dbf), 'a malformed second draft is dropped, the round stays'); }
  }
  /* company of the week: lab balance, least-played first, stable within a week */
  {
    const keep = { hist: PRO.hist, tier: PRO.tier };
    const lab = id => IDX.scenarios.find(s => s.id === id).flavor;
    const sc = id => IDX.scenarios.find(s => s.id === id);
    const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const wed = new Date(2026, 11, 16), mon = '2026-12-14', lastWk = '2026-12-09';
    const H = (sid, date) => ({ sid, name: sid, tier: sc(sid).tier, date, verdict: 'Hire', avg: 3.3 });
    PRO.tier = 2; PRO.hist = [];
    eq(weeklyId(wed), IDX.play_first, 'no rounds yet: the play-first company');
    eq(weekMonday(wed), Math.round(Date.UTC(2026, 11, 14) / 86400000), 'Monday of the week');
    const t2 = IDX.scenarios.filter(s => s.tier <= 2 && !s.sample);
    const A = t2.filter(s => s.flavor === 'anthropic').map(s => s.id), O = t2.filter(s => s.flavor === 'openai').map(s => s.id);
    ok(A.length >= 1 && O.length >= 1, 'tier 2 has both labs');
    PRO.hist = [H(A[0], lastWk), H(A[1] || A[0], lastWk)];
    eq(lab(weeklyId(wed)), 'openai', 'two Anthropic rounds before: this week is OpenAI');
    PRO.hist = [H(O[0], lastWk)];
    eq(lab(weeklyId(wed)), 'anthropic', 'one OpenAI round before: this week is Anthropic');
    ok(weeklyId(wed) !== O[0], 'never last week\'s company when another is open');
    PRO.hist = [H(O[0], lastWk), H(A[0], lastWk)];
    if (O.length > 1) { const w = weeklyId(new Date(2026, 11, 23)); ok(w !== O[0] && w !== A[0], 'balanced: a company not played yet'); }
    const w1 = weeklyId(wed); PRO.hist.push(H(w1, mon), H(w1, ymd(wed)));
    eq(weeklyId(wed), w1, 'playing this week\'s company keeps it until Monday');
    ok(listCompanies(wed).find(c => c.weekly).id === w1, 'listCompanies marks the same company');
    ok(IDX.scenarios.find(s => s.id === weeklyId(wed)).sample !== true, 'never the sample round');
    // twelve weeks of playing the weekly company once: labs stay within one round, every tier 2 company comes up
    PRO.hist = [H(IDX.play_first, '2026-11-30')]; const seen = new Set([IDX.play_first]);
    for (let k = 1; k <= 12; k++) {
      const d = new Date(2026, 11, 2 + 7 * k), all2 = t2.every(s => seen.has(s.id)), w = weeklyId(d); seen.add(w); PRO.hist.push(H(w, ymd(d)));
      ok((all2 ? sc(w).tier === 3 : sc(w).tier === 2) && !sc(w).sample, `week ${k}: a tier 2 company until each has had a visit, then a new one a tier up`);
      if (k > 1) ok(w !== PRO.hist[PRO.hist.length - 2].sid, `week ${k}: not last week's company again`);
      const nA = PRO.hist.filter(h => lab(h.sid) === 'anthropic').length, nO = PRO.hist.filter(h => lab(h.sid) === 'openai').length;
      ok(Math.abs(nA - nO) <= 1, `week ${k}: labs within one (${nA} Anthropic, ${nO} OpenAI)`);
    }
    ok(t2.every(s => seen.has(s.id)), 'every tier 2 company came up within twelve weeks'); ok(seen.size >= 12, `thirteen rounds, ${seen.size} different companies`);
    PRO.hist = keep.hist; PRO.tier = keep.tier;
  }
  return n;
}
