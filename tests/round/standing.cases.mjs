// Where you stand (core/standing.js): the strong skills carry their proof, the weak ones a reason and something to do.
import './ls-mock.mjs';
import { PRO, _reload, isUnlocked } from '../../game/src/core/progress.js';
import { DRILLS, SKILLS, SKILL_WHAT, loadDrills } from '../../game/src/core/career.js';
import { standing, companyFor } from '../../game/src/core/standing.js';
import { scoreline, verdictLine, notesOn, byMonth, FIVE } from '../../game/src/core/scoreline.js';
import { computeBoard, nextGains, roundPoints } from '../../game/src/core/points.js';
import { store } from '../../game/src/core/storage.js';
import IDX from '../../game/src/data/index.json';

const row = (sid, date, fin, weak = {}, o = {}) => { const s = IDX.scenarios.find(x => x.id === sid); return { sid, name: s.company, tier: s.tier, date, verdict: 'Lean no', avg: 2.5, fin, weak, af: 0, at: Date.parse(date), ...o }; };
const FIN = { discovery: 3.6, problem: 3.1, plan: 1.8, design: 2.9, evals: 2.6, exec: 3.4 };
export async function run(assert) {
  let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; }; const eq = (a, b, m) => { assert.deepEqual(a, b, m); n++; };
  const set = (hist, tier = 2, up = []) => { store.set('pro', { tier, hist, seen: true, up, down: 0 }); _reload(); store.set('drills', []); loadDrills(); store.del('round'); store.del('parked'); };

  set([]); let c = standing();
  eq([c.strong.length, c.now.kind], [0, 'company'], 'nothing played: go to a company'); ok(isUnlocked(IDX.scenarios.find(s => s.id === c.now.id)), 'one that is open to you');
  ok(/first round/.test(c.now.why), 'and why');

  set([row('fs-onboard-01', '2026-12-10', FIN, { framing: 3, stats: 2 }), row('tc-billing-01', '2026-12-12', { ...FIN, plan: 1.6, discovery: 3.8 }, { framing: 3.2 })]); c = standing();
  eq(c.strong[0].id, 'discovery', 'best skill first'); ok(/3\.8 of 4 at Copperleaf Broadband on Dec 12/.test(c.strong[0].why), 'with the round that proved it: ' + c.strong[0].why);
  eq(c.todo[0].id, 'decomp', 'the weakest skill is what to work on'); ok(/average 1\.7 of 4/.test(c.todo[0].why) && /latest was 1\.6/.test(c.todo[0].why), 'said with its numbers: ' + c.todo[0].why);
  eq(c.todo.length, 3, 'three things, no more'); ok(c.todo.every(t => t.go.length && t.why && t.tip), 'each with a reason, a tip and something to do');
  ok(!c.todo.some(t => c.strong.some(s => s.id === t.id)), 'nothing is both good and thin');
  const v = c.todo[0].go.find(g => g.kind === 'company'); ok(v && !['fs-onboard-01', 'tc-billing-01'].includes(v.id), 'the company to visit is a new one'); ok(/counts toward tier 3/.test(v.why), 'and says what it is worth');
  eq([c.gate.have, c.gate.need], [0, 2], 'the next title'); ok(/2 Hires on different days/.test(c.gate.line), c.gate.line);
  ok(c.now.skill === 'decomp' && c.now.kind === 'company', 'now: go and work on it');

  set([row('fs-onboard-01', '2026-12-10', FIN)], 2, ['2026-12-10']); c = standing(); ok(/^One more Hire on another day/.test(c.gate.line), c.gate.line); ok(/One score so far/.test(c.todo[0].why), 'one score is called one score');

  set([row('fs-onboard-01', '2026-12-10', FIN)]); store.set('round', { sid: 'hc-refill-01', scr: 'plan', log: [], cards: {} }); c = standing();
  eq([c.now.kind, c.now.id], ['round', 'hc-refill-01'], 'a visit left open comes first'); store.del('round');

  const f = companyFor('constraint'), all = IDX.scenarios.filter(s => !s.sample && isUnlocked(s)); ok(f && isUnlocked(f), 'only open companies');
  set(all.map((s, i) => row(s.id, `2026-12-${String(1 + i).padStart(2, '0')}`, FIN))); c = standing(); ok(c.now && c.todo[0].go.length, 'everything seen: still something to do');
  set([row('fs-onboard-01', '2026-12-10', FIN)], 5); eq(standing().gate, null, 'top tier: no next title');
  ok(!/undefined|NaN|null/.test(JSON.stringify([standing().strong, standing().todo, standing().now])), 'no holes in the words');

  /* scores over your rounds (core/scoreline.js) */
  const F = v => ({ discovery: v, problem: v, plan: v - 0.5, design: v, evals: v, exec: v }), run = vs => vs.map((v, i) => row('fs-onboard-01', `2026-12-${String(i + 1).padStart(2, '0')}`, F(v), {}, { avg: v }));
  let s = scoreline([]); eq([s.rounds.length, s.weakest, verdictLine(s).head], [0, null, 'No scores yet'], 'no rounds: nothing claimed');
  s = scoreline(run([2.4])); eq([s.all.now, s.all.change, verdictLine(s).head], [2.4, null, 'One round in'], 'one round is not a trend');
  s = scoreline(run([1.5, 1.7, 1.9, 2.8, 3, 3.2])); eq([s.all.now, s.all.before, s.all.way, verdictLine(s).head], [3, 1.7, 'up', 'Getting better'], 'rising scores');
  s = scoreline(run([3.2, 3, 2.8, 1.9, 1.7, 1.5])); eq([s.all.way, verdictLine(s).head], ['down', 'Slipping'], 'the same scores the other way round are falling'); ok(s.skills.every(k => k.way === 'down' && k.change < 0), 'and so is every skill');
  { const a = scoreline(run([2.5, 3, 3.2])), b = scoreline([...run([2.5, 3, 3.2]), ...run([1.2])]); ok(b.all.now < a.all.now && b.skills.every((k, i) => k.now < a.skills[i].now), 'one bad round lowers every number at once'); }
  eq(scoreline(run([3, 3.05, 3.1])).all.way, 'flat', 'a small move is called steady'); eq(s.weakest.k, 'plan', 'the lowest recent score is the weakest');
  { const h = run([2, 2.1]); h.push({ ...run([4])[0], rep: true }); const r = scoreline(h); eq([r.rounds.length, r.counted, r.replays, r.all.now], [3, 2, 1, 2.1], 'a replay is drawn but never lifts an average'); }
  { const old = run([2, 2.2]).map(h => { const { evals, ...fin } = h.fin; return { ...h, fin }; }); const r = scoreline(old); eq([r.skills.find(k => k.k === 'evals').now, r.skills.find(k => k.k === 'evals').way], [null, 'new'], 'rounds from before evals were scored leave a gap, not a zero'); eq(r.weakest.k, 'plan', 'and evals is not blamed'); }
  for (const odd of [[null], [{ sid: 'x' }], [{ sid: 'x', avg: 2 }], [{ sid: 'x', avg: 'NaN', fin: 7 }], [{ sid: 'x', avg: 2.2, fin: { plan: null, evals: '' } }]]) { const r = scoreline(odd); ok(!/NaN|undefined/.test(JSON.stringify(r.all) + verdictLine(r).text), 'an odd old save is read without holes'); }
  eq(FIVE.length, 5, 'five skills');
  { const h = run([2, 3]); h[0].dbf = { gap: { plan: ' First ' } }; h[1].dbf = { gap: { plan: 7 } }; h.push(null, { sid: 'x', avg: 2 }); eq(notesOn('plan', h).map(x => [x.i, x.v, x.note]), [[1, 2.5, ''], [0, 1.5, 'First']], 'notes on a skill, newest first, odd ones left out'); }
  { const a = row('fs-onboard-01', '2026-12-10', FIN), b = row('fs-onboard-01', '2026-12-14', { ...FIN, plan: 3.9, discovery: 4 }, {}, { rep: true }); set([a, b]); c = standing(); ok(/One score so far: 1\.8/.test(c.todo[0].why), 'a replay is not the proof of a skill: ' + c.todo[0].why); ok(!c.strong.some(q => q.why.includes('4.0 of 4')), 'nor of a strength'); }

  /* a long history, a month at a time */
  { const L = Array.from({ length: 64 }, (_, i) => row('fs-onboard-01', new Date(Date.UTC(2025, 9, 1 + i * 7)).toISOString().slice(0, 10), F(1.5 + (i % 5) / 4), {}, { avg: 1.5 + (i % 5) / 4 })), m = byMonth(scoreline(L).rounds);
    eq(m.reduce((a, x) => a + x.n, 0), 64, 'every round is in a month'); eq([m[0].label, m[m.length - 1].label, m.length], ['Oct 2025', 'Dec 2026', 15], 'in order, across a new year'); ok(m.every(x => x.avg >= 1.5 && x.avg <= 2.5 && x.fin.plan < x.avg), 'each with its own averages'); }
  { const h = [row('fs-onboard-01', '2026-11-02', F(2), {}, { avg: 2 }), row('fs-onboard-01', '2026-11-20', F(4), {}, { avg: 4, rep: true }), row('fs-onboard-01', '2026-12-01', F(3.5), {}, { avg: 3.5, rep: true }), { sid: 'x', avg: 2, date: 'long ago' }], m = byMonth(scoreline(h).rounds);
    eq(m.map(x => [x.label, x.n, x.avg, x.rep]), [['No date', 1, 2, false], ['Nov 2026', 2, 2, false], ['Dec 2026', 1, 3.5, true]], 'a replay never lifts a month, a month of replays is marked, an odd date is kept'); }

  ok(SKILLS.every(k => SKILL_WHAT[k.id]), 'every skill says what it is');

  /* the suggestion names the weakest on the chart, and says when a title is at risk */
  for (const k of FIVE) { const fin = { ...Object.fromEntries(FIVE.map(f => [f.k, 3.1])), exec: 3.1, [k.k]: 2 }; set([row('fs-onboard-01', '2026-12-10', fin), row('tc-billing-01', '2026-12-12', fin)]); c = standing(); eq([scoreline().weakest.k, c.now.skill, c.todo[0].id, c.now.lesson], [k.k, k.skill, k.skill, k.lesson], `${k.label}: chart, suggestion and list agree`); ok(c.now.why.startsWith(`${k.label} is your weakest skill, at 2.0 of 4`), c.now.why); ok(!c.strong.some(q => q.id === k.skill), 'and it is not listed as a strength'); }
  { const fin = { discovery: 3.6, problem: 3.6, plan: 3.6, design: 3.6, evals: 3.6, exec: 3.6 }; set([row('fs-onboard-01', '2026-12-10', fin)]); c = standing(); ok(!/is your weakest/.test(c.now.why), 'all five at Hire: no skill is called weak: ' + c.now.why); eq([scoreline().weak, scoreline().level], [false, true], 'on the chart either');
    eq([scoreline(run([2])).weak, scoreline([]).weak], [true, false], 'below it one is, and with no rounds nothing is'); }
  set([row('fs-onboard-01', '2026-12-10', FIN)]); eq(standing().risk, '', 'no title at risk at the lowest tier');
  store.set('pro', { tier: 3, hist: [row('fs-onboard-01', '2026-12-10', FIN)], up: [], down: 1 }); _reload(); ok(/takes you back to FDE/.test(standing().risk), 'a second weak first visit is warned about: ' + standing().risk);

  /* team page: what would add the most points */
  { const h = [row('fs-onboard-01', '2026-12-10', FIN, {}, { avg: 2.5 })], open = IDX.scenarios.filter(x => x.tier === 2 && !x.sample).map(x => ({ id: x.id, company: x.company, tier: x.tier })), g = nextGains(computeBoard(h, [], '2026-12-11'), open);
    eq(g.length, 3, 'three gains'); ok(g[0].add >= g[1].add && g.every(x => x.add > 0), 'biggest first, all worth something'); ok(!g.some(x => x.id === 'fs-onboard-01'), 'a new company adds more than one already scored'); eq(g[0].add, roundPoints({ sid: g[0].id, avg: 3.25 }), 'and the sum is the board\'s own'); eq(g[2].kind, 'drill', 'one of them is a drill'); }
  return n;
}
