// A player who types whatever they are given and clicks sensibly (or at random): shared by nonsense.test.mjs and scraps.test.mjs.
const N = '../../game/src/core/', T = './';
const [ns, W, B, EV, CA, PR, MT, cs, RS, rv] = await Promise.all([N + 'scoring.js', N + 'steps/work.js', N + 'steps/board.js', N + 'steps/evidence.js', N + 'steps/calls.js', N + 'steps/planread.js', N + 'steps/meeting.js', T + 'core-sim.test.mjs', N + 'round-state.js', N + 'review.js'].map(p => import(p)));
void ns;
let seed = 7; export const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; }, pick = l => l[rnd(l.length)];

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
