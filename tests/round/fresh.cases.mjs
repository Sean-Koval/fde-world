// Whole rounds as a player leaves them, every hand-on step filled in, from answers written by people who saw only the case
// (answers/fresh.json, answers/fresh2.json, Dec 27): five players at every company, strong, middling, vague, copied, nonsense.
// What they press goes by who they are: a careful player sorts, sizes and stamps with sense, the others press what looks right.
const N = '../../game/src/core/', T = './';
const [W, B, EV, CA, PR, MT, cs, RS, rv] = await Promise.all([N + 'steps/work.js', N + 'steps/board.js', N + 'steps/evidence.js', N + 'steps/calls.js', N + 'steps/planread.js', N + 'steps/meeting.js', T + 'core-sim.test.mjs', N + 'round-state.js', N + 'review.js'].map(p => import(p)));
export const TIERS = ['strong', 'middling', 'vague', 'copied', 'nonsense'];
const five = x => ({ parts: [...x.parts, '', '', '', '', ''].slice(0, 5), st: [...x.st, 'Now', 'Now', 'Now', 'Now', 'Now'].slice(0, 5), slice: x.slice || '', exit: x.exit || '' });
// The questions alone, asked in order: what they find is up to the people asked.
export function askAll(sc, qs, edit = q => q) { const R = RS.newRound(sc); R.started = 1790000000000; for (const x of qs) cs.ask(sc, R, sc.cast.some(c => c.id === x.to) ? x.to : sc.cast[0].id, edit(x.q)); return R; }
// The whole round. own: they find only what their own questions found; otherwise a full discovery, so only the cards differ.
export function freshRound(sc, a, tier, { own = false } = {}) {
  const careful = tier === 'strong', some = tier === 'middling', R = own ? askAll(sc, a.questions) : cs.playStrong(sc); R.started = 1790000000000;
  R.problem = { ...a.problem }; R.problemAtLock = { ...a.problem, base: '', target: '' }; R.refusals = 0;
  R.planBefore = five(a.first); R.plan = five(a.plan); R.curve = 2; R.replanSecs = 120; R.push = sc.scope_push ? { ans: a.push || '' } : null; R.bad = sc.bad_news ? { ans: a.note || '' } : null;
  if (sc.curveball2 && sc.tier >= 3) { R.curve2 = 2; R.redesignSecs = 150; } R.design = { ...RS.newRound(sc).design };
  const w = W.workOf(R), ev = EV.evidenceCards(sc, R), today = PR.todayOf(sc), core = (sc.steps.slice || {}).core || [today[1].id], ids = today.map(t => t.id);
  ev.forEach(e => { w.evidence.bins[e.id] = careful || some ? (e.who ? 'solid' : 'unchecked') : 'solid'; }); w.evidence.pins = (careful ? ev.filter(e => e.who) : ev).slice(0, 3).map(e => e.id);
  w.plan.from = core[0]; w.plan.to = careful || some ? core[core.length - 1] : ids[ids.length - 1]; const now = R.plan.st.filter((s, k) => s === 'Now' && R.plan.parts[k]).length || 1;
  w.plan.size = R.plan.parts.map(p => (p ? (careful ? (now > 3 ? 1 : 3) : 3) : null)); w.plan.hit = a.stopped || []; w.plan.stamped = true; w.plan.move = { ask: 'later', out: null };
  w.board = B.cleanBoard({ ...a.board, edges: a.board.edges.map(e => ({ ...e })) }); w.board.nodes.forEach(n => { if (n.who === 'model') Object.assign(n, { size: 'mid', calls: 5000, tin: 2000, tout: 300 }); });
  const E = a.evals; Object.assign(w.evals, { slices: E.piles.slice(0, 5).map((t, i) => ({ t, n: E.n[i] || 50 })), from: E.from, grader: E.grader, check: 60, checkWho: E.grader === 'model' ? E.from : '', read: careful ? 'low' : 'score', reps: careful ? 3 : 1, bar: { t: E.bar, pct: E.pct }, after: E.after, why: E.why });
  R.exec = a.exec; W.syncDesign(R); R.probes = rv.scriptedProbes(sc, R); R.probeAns = R.probes.map(() => ''); R.judgeCall = a.judge || '';
  w.metric.cheat = a.cheat; w.metric.seen = []; const v = CA.stepAnswer(sc, R, 'cheats'); w.metric.caught = w.metric.caught0 = v.caught; w.metric.tries = 1; w.done = { problem: true, plan: true, design: true, evals: true, exec: true };
  w.runs = [{ cases: CA.stepAnswer(sc, R, 'run').results.map(r => ({ id: r.id, ok: r.ok })) }]; w.evals.result = CA.stepAnswer(sc, R, 'results').result; w.evals.call = E.call;
  w.exec.turns = [{ ask: '', about: '', say: a.exec }]; R.exec = MT.said(w.exec.turns); W.syncDesign(R); return R;
}
