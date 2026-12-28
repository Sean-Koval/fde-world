// Is the score fair to people nobody tuned it on? 250 whole rounds, hands and all, by writers who saw only the case: strong,
// middling, vague, copied and nonsense at every company. The rules were set on answers/fresh.json; answers/fresh2.json was
// measured once before anything was changed for it. answers/fresh3.json is 125 more in other voices: a terse expert, one who
// quotes the customer a lot, one full of typos (all three right), a fluent bluffer, and one who fills half the boxes. Read its totals, not its answers: write a new set to measure again.
//   node tests/round/fresh.test.mjs [-v]
import fs from 'node:fs';
import { score, blend } from '../../game/src/core/scoring.js';
import { stepScores } from '../../game/src/core/steps/score.js';
import { stopsCard } from '../../game/src/core/steps/planread.js';
import { TIERS, freshRound, askAll } from './fresh.cases.mjs';
const read = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8')), nd = read('../../game/src/data/scenarios.json').scenarios, V = process.argv.includes('-v');
const CARDS = ['problem', 'plan', 'design', 'evals', 'exec'], RANK = ['Strong no', 'Lean no', 'Lean hire', 'Hire', 'Strong hire'], mean = l => l.reduce((a, b) => a + b, 0) / l.length;
let fails = 0; const gain = []; const check = (ok, m) => { if (!ok) { fails++; console.log('FAIL ' + m); } };
// At most this many of a tier's 125 cards may reach 2.
const LEAK = { vague: 20, copied: 0, nonsense: 4 };
for (const [name, set] of [['fresh', read('./answers/fresh.json')], ['fresh2', read('./answers/fresh2.json')]]) for (const tier of TIERS) {
  const H = {}, verdicts = {}; let over = 0, called = 0;
  for (const sc of nd) {
    const a = set[sc.id][tier], poor = tier in LEAK, R = freshRound(sc, a, tier, { own: poor }), was = JSON.stringify(R), s = score(sc, R), b = blend(s, null, sc), at = `${name} ${sc.id} ${tier}`, v = RANK.indexOf(b.verdict); verdicts[b.verdict] = (verdicts[b.verdict] || 0) + 1;
    check(JSON.stringify(R) === was, `${at}: scoring changed the round`);
    for (const k of CARDS) { (H[k] ??= []).push(b.fin[k]); if (b.fin[k] >= 2) over++; if (s.sense.scraps[k]) called++; }
    if (tier === 'strong') { check(v >= 3, `${at}: a careful round gets ${b.verdict} (${s.af.concat(b.failed).join('; ')})`); check(!Object.keys(s.sense.scraps).length, `${at}: called ${JSON.stringify(s.sense.scraps)}`); }
    if (poor) check(v <= 1, `${at}: gets ${b.verdict}`);
    // A model grader taken in by it can't lift a card that says nothing.
    if (poor) { const j = { dims: Object.fromEntries(CARDS.map(k => [k, { score: 4, evidence: s.said[k].split('\n')[0], missing: '' }])) }, l = blend(s, j, sc).fin; for (const k of CARDS) if (s.sense.scraps[k]) check(l[k] < 2, `${at}: a generous model grader lifts ${k} to ${l[k]}`); }
    if (tier === 'strong') {
      // A request asks as well as a question mark does.
      const d = e => score(sc, askAll(sc, a.questions, e)).out.discovery, bare = d(q => q.replace(/\?/g, '')), as = d(q => q); check(Math.abs(bare - as) <= 0.75, `${at}: the same questions with no question marks score ${bare}, not ${as}`);
      // Stamping every card says nothing about which one the news stops.
      const p0 = R.planBefore.parts, on = p0.map((t, k) => (t.trim() ? k : -1)).filter(k => k >= 0), real = on.filter(k => stopsCard(sc, p0[k])), hit = l => { R.work.plan.hit = l; return stepScores(sc, R).plan.score; };
      const right = hit(real), every = hit(on); check(every <= right, `${at}: stamping every card scores ${every}, the right ones ${right}`); gain.push(right - every);
    }
  }
  if (V) console.log(`${name.padEnd(7)}${tier.padEnd(9)}`, CARDS.map(k => `${k} ${mean(H[k]).toFixed(2)}`).join('  '), `| ${over} of 125 cards at 2 or more, ${called} called empty |`, JSON.stringify(verdicts));
  if (tier in LEAK) check(over <= LEAK[tier], `${name} ${tier}: ${over} of 125 cards reach 2`);
  if (tier === 'middling') check(called <= 2, `${name}: ${called} middling cards called empty`);
  const least = { strong: 2.9, middling: 1.85 }[tier]; if (least) for (const k of CARDS) check(mean(H[k]) >= least, `${name} ${tier}: ${k} averages ${mean(H[k]).toFixed(2)}`);
}
{ const set = read('./answers/fresh3.json'), least = { terse: [2, 14], quoter: [2, 22], typist: [2, 18], half: [0, 0], bluffer: [0, 0] }; // [no round under this verdict, this many hired]
  for (const [who, [low, hired]] of Object.entries(least)) {
    const H = {}, verdicts = {}, right = low > 0; let hires = 0;
    for (const sc of nd) { const s = score(sc, freshRound(sc, set[sc.id][who], right ? 'strong' : 'middling')), b = blend(s, null, sc), v = RANK.indexOf(b.verdict); verdicts[b.verdict] = (verdicts[b.verdict] || 0) + 1; if (v >= 3) hires++; for (const k of CARDS) (H[k] ??= []).push(b.fin[k]);
      check(v >= low, `fresh3 ${sc.id} ${who}: ${b.verdict} (${s.af.concat(b.failed).join('; ')})`); check(!Object.keys(s.sense.scraps).length || who === 'bluffer', `fresh3 ${sc.id} ${who}: called ${JSON.stringify(s.sense.scraps)}`); if (who === 'bluffer') check(v <= 1, `fresh3 ${sc.id}: a bluffer gets ${b.verdict}`); if (who === 'half') check(v <= 2, `fresh3 ${sc.id}: half a round gets ${b.verdict}`); }
    check(hires >= hired, `fresh3 ${who}: ${hires} of 25 hired`); if (V) console.log(`fresh3 ${who.padEnd(9)}`, CARDS.map(k => `${k} ${mean(H[k]).toFixed(2)}`).join('  '), JSON.stringify(verdicts));
  } }
check(mean(gain) >= 0.08, `stamping the right cards is worth ${mean(gain).toFixed(2)} more than stamping them all`);
console.log(fails ? `FAIL fresh: ${fails}` : 'ok   fresh'); process.exit(fails ? 1 : 0);
