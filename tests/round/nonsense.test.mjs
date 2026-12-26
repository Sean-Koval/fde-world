// Someone who types nothing real: "asdf" (or another mash) in every box of every step, with sensible clicks. Clicking
// well must not rescue a card whose words say nothing, so each card earns the floor at every company, on every number the
// game shows: the six scores, the parts under them, the hands-on steps, the skill map's areas, the second draft and the
// eval checklist. Half-filled cards earn no more than the half that says something.
//   node tests/round/nonsense.test.mjs [-v] [--only=id]
import fs from 'node:fs';
const N = '../../game/src/core/', T = './';
const [ns, st, W, B, EV, CA, PR, MT, cs, RS, rv, RP, RD, SE] = await Promise.all([N + 'scoring.js', N + 'steps/score.js', N + 'steps/work.js', N + 'steps/board.js', N + 'steps/evidence.js', N + 'steps/calls.js', N + 'steps/planread.js', N + 'steps/meeting.js', T + 'core-sim.test.mjs', N + 'round-state.js', N + 'review.js', N + 'steps/replay.js', N + 'redraft.js', N + 'sense.js'].map(p => import(p)));
const V = process.argv.includes('-v'), only = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7);
const nd = JSON.parse(fs.readFileSync(new URL('../../game/src/data/scenarios.json', import.meta.url), 'utf8')).scenarios.filter(s => !only || s.id === only), c = o => JSON.parse(JSON.stringify(o));
const CARDS = ['problem', 'plan', 'design', 'evals', 'exec'], mean = l => l.reduce((a, b) => a + b, 0) / l.length;
let fails = 0; const check = (ok, t) => { if (!ok) { fails++; if (fails < 40) console.log('FAIL ' + t); } };
let seed = 7; const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; }, pick = l => l[rnd(l.length)];

// A whole round. x(where) gives the words for a box; clicks: 'sensible' picks what a careful player would press, 'random' anything.
export function clicker(sc, x, { clicks = 'sensible', found = false } = {}) {
  const R = found ? cs.playStrong(sc) : RS.newRound(sc), g = clicks === 'sensible'; R.started = 1790000000000;
  if (!found) for (const p of sc.cast) cs.ask(sc, R, p.id, x('ask'));
  for (const k of ['problem', 'metric', 'base', 'target', 'how', 'g1', 'g2', 'assume', 'ins', 'outs']) R.problem[k] = x('problem.' + k);
  R.refusals = 0; const plan = () => ({ parts: [0, 1, 2, 3, 4].map(i => x('plan.' + i)), st: g ? ['Now', 'Now', 'Later', 'Later', 'Later'] : [0, 1, 2, 3, 4].map(() => pick(['Now', 'Later', 'Blocked'])), slice: x('plan.slice'), exit: x('plan.exit') });
  R.planBefore = plan(); R.plan = plan(); R.curve = 2; R.replanSecs = 60; if (sc.scope_push) R.push = { ans: x('push') }; if (sc.bad_news) R.bad = { ans: x('bad') }; else R.bad = null;
  if (sc.curveball2 && sc.tier >= 3) { R.curve2 = 2; R.redesignSecs = 60; } R.design = { ...RS.newRound(sc).design };
  const w = W.workOf(R), ev = EV.evidenceCards(sc, R), t = PR.todayOf(sc), core = (sc.steps.slice || {}).core || [t[1].id];
  ev.forEach(e => { w.evidence.bins[e.id] = g ? (e.who ? 'solid' : 'unchecked') : pick(['solid', 'unchecked', 'beside']); }); w.evidence.pins = ev.slice(0, 3).map(e => e.id); w.brief.hunch = x('hunch');
  w.plan.from = g ? core[0] : pick(t).id; w.plan.to = g ? core[core.length - 1] : pick(t).id; w.plan.size = g ? [3, 3, 3, 3, 3] : [0, 1, 2, 3, 4].map(() => pick([1, 3, 5])); w.plan.move = { ask: 'later', out: null }; w.plan.hit = [0]; w.plan.stamped = true;
  // The company's own board, its shape and arrows kept, with their words on it.
  const b = B.cleanBoard(sc.steps.board); if (g) { for (const q of b.nodes) { q.t = x('board'); if (q.k === 'step') q.fail = x('board'); if (q.k === 'out') q.by = x('board'); } b.edges.forEach(e => { if (e.l) e.l = x('board'); }); b.never = b.never.map(() => x('board')); b.trade = x('board'); w.board = b; }
  else { const z = B.emptyBoard(); let p = null; for (const k of ['in', 'step', 'step', 'step', 'sys', 'out']) { const n = B.addNode(z, k, { t: x('board') }); if (k === 'step') { B.setWho(n, pick(['rules', 'model', 'person'])); n.fail = x('board'); } if (p) B.addEdge(z, p.id, n.id); if (k !== 'sys') p = n; } z.never = [x('board')]; w.board = z; }
  Object.assign(w.evals, { slices: [{ t: x('pile'), n: 200 }, { t: x('pile'), n: 100 }], from: x('evals.from'), grader: g ? 'people' : pick(['people', 'rules', 'model']), check: 60, checkWho: x('evals.checkWho'), read: 'low', reps: 3, bar: { t: x('evals.bar'), pct: 90 }, after: x('evals.after'), why: x('evals.why') });
  R.exec = x('exec'); W.syncDesign(R); R.probes = rv.scriptedProbes(sc, R); R.probeAns = R.probes.map(() => x('sam')); R.judgeCall = x('judge');
  w.metric.cheat = x('cheat'); w.metric.seen = []; const v = CA.stepAnswer(sc, R, 'cheats'); w.metric.caught = w.metric.caught0 = v.caught; w.metric.tries = 1; w.done = { problem: true, plan: true, design: true, evals: true, exec: true };
  w.runs = [{ cases: CA.stepAnswer(sc, R, 'run').results.map(r => ({ id: r.id, ok: r.ok })) }]; w.evals.result = CA.stepAnswer(sc, R, 'results').result; w.evals.call = g ? 'hold' : pick(['ship', 'hold', 'more']);
  w.exec.turns = [{ ask: '', about: '', say: x('exec') }]; for (let i = 0; i < 2; i++) { const q = MT.nextAsk(sc, R, w.exec.turns); if (!q) break; w.exec.turns.push({ ask: q.t, about: q.about, say: x('exec') }); }
  R.exec = MT.said(w.exec.turns); W.syncDesign(R); return R;
}
const keys = (set, a, b) => Array.from({ length: a + rnd(b) }, () => set[rnd(set.length)]).join('');
const MASH = {
  asdf: () => 'asdf', 'asdf asdf asdf': () => 'asdf asdf asdf', ASDF: () => 'ASDF', asd: () => 'asd', test: () => 'test', 'test test test test': () => 'test test test test', x: () => 'x', 123: () => '123', '...': () => '...', 'blah blah blah blah blah': () => 'blah blah blah blah blah',
  'hello world': () => 'hello world', 'lorem ipsum': () => 'lorem ipsum dolor sit amet consectetur', idk: () => 'idk', ok: () => 'ok', 'home row': () => keys('asdfghjkl', 5, 5), 'home row words': () => [0, 1, 2, 3, 4].map(() => keys('asdfghjkl', 5, 5)).join(' '),
};
const text = { lines: 0 };
for (const sc of nd) for (const [name, x] of Object.entries(MASH)) for (const o of [{ clicks: 'sensible' }, { clicks: 'random' }, { clicks: 'sensible', found: true }]) {
  const R = clicker(sc, x, o), s = ns.score(sc, c(R)), b = ns.blend(s, null, sc), at = `${sc.id} "${name}" ${o.clicks}${o.found ? ', good questions' : ''}`; text.lines++;
  for (const k of CARDS) { check(b.fin[k] === 1, `${at}: ${k} scores ${b.fin[k]}`); check(/earned nothing|no eval plan/i.test(s.gap[k] || ''), `${at}: ${k} says why ("${s.gap[k]}")`); check((s.sub[k] || []).every(p => !p[1]), `${at}: a part of ${k} shows credit: ${JSON.stringify((s.sub[k] || []).filter(p => p[1]))}`); if (s.hands[k]) check(s.hands[k].score === 1, `${at}: hands-on ${k} ${s.hands[k].score}`); }
  if (!o.found) check(b.fin.discovery === 1 && b.avg === 1, `${at}: discovery ${b.fin.discovery}, round ${b.avg}`);
  check(b.verdict === 'Strong no' || (o.found && b.verdict === 'Lean no'), `${at}: ${b.verdict}`);
  for (const [k, v] of Object.entries(s.weak)) check(v === null || v === undefined || v === 1, `${at}: the skill map gets ${v} for ${k}`);
  check(s.evalParts.every(p => !p.ok && !p.part), `${at}: the eval checklist ticks ${s.evalParts.filter(p => p.ok || p.part).map(p => p.label)}`);
  const m = RP.moments(sc, c(R)).filter(q => q.step !== 'Discovery'); check(m.every(q => q.ok !== true), `${at}: the replay marks ${JSON.stringify(m.filter(q => q.ok === true).map(q => [q.step, q.then]))} as good`);
  for (const k of CARDS) { const d = RD.scoreDraft(sc, c(R), k, Object.fromEntries(RD.draftFields(k, R, sc).map(f => [f.path, x()]))); check(d.before === 1 && d.after === 1, `${at}: second draft of ${k} ${d.before} to ${d.after}`); }
}
console.log(`${text.lines} rounds of nonsense`);
// One real word in every box, or one good box and the rest mash.
if (V) for (const [name, x] of Object.entries({ 'one word': w => pick(['claims', 'speed', 'model', 'people', 'data', 'queue', 'review', 'quality', 'cases', 'errors']), 'half': () => (rnd(2) ? 'asdf' : pick(['claims', 'speed', 'model', 'people', 'the data', 'review queue', 'quality', 'old cases', 'fewer errors'])), 'asdf + word': () => 'asdf ' + pick(['claims', 'speed']), 'same word': () => 'claims', 'pizza': () => pick(['I like pizza', 'my dog is brown', 'the weather is nice', 'football tonight', 'bananas are yellow']) })) {
  const H = {}, W2 = {}; for (const sc of nd) { const s = ns.score(sc, clicker(sc, x)), b = ns.blend(s, null, sc); for (const k of ['discovery', ...CARDS]) (H[k] ??= []).push(b.fin[k]); for (const k in s.weak) (W2[k] ??= []).push(s.weak[k] ?? 1); }
  console.log(name.padEnd(12), Object.entries(H).map(([k, l]) => `${k} ${mean(l).toFixed(2)}/${Math.max(...l)}`).join('  '), '|', Object.entries(W2).map(([k, l]) => `${k} ${Math.max(...l).toFixed(1)}`).join(' '));
}
void st; void SE;
console.log(fails ? `FAIL nonsense: ${fails}` : 'ok   nonsense'); process.exit(fails ? 1 : 0);
