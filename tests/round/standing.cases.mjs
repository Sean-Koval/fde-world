// Where you stand (core/standing.js): the strong skills carry their proof, the weak ones a reason and something to do.
import './ls-mock.mjs';
import { PRO, _reload, isUnlocked } from '../../game/src/core/progress.js';
import { DRILLS, loadDrills } from '../../game/src/core/career.js';
import { standing, companyFor } from '../../game/src/core/standing.js';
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
  return n;
}
