// The two practice cards in the side zones: the Yard's "which plan works?" at a wagon you've met, and the Works'
// napkin-math board by the Test Rig. Run by sidegames.test.mjs after bundling (core modules import JSON).
import './ls-mock.mjs';
import { SYSTEMS, recallCard } from '../../game/src/core/yard.js';
import { BRIEFS, napkinCase } from '../../game/src/core/works.js';

export async function run(assert) {
  let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
  // recall: every system, many seeds: three plans, the right one is the data's first, the order changes with the seed
  for (const s of SYSTEMS) {
    const firsts = new Set();
    for (let seed = 1; seed <= 40; seed++) {
      const c = recallCard(s.id, seed);
      ok(c && c.plans.length === 3 && new Set(c.plans).size === 3, `${s.id}: three different plans`);
      ok(c.plans[c.answer] === s.plans[0], `${s.id} seed ${seed}: the answer is the right plan`);
      ok(c.why && c.card && c.job, `${s.id}: the card says why and what pattern it teaches`);
      firsts.add(c.answer);
      ok(JSON.stringify(recallCard(s.id, seed)) === JSON.stringify(c), `${s.id}: the same seed gives the same card`);
    }
    ok(firsts.size >= 2, `${s.id}: the right plan doesn't always sit in the same place`);
  }
  ok(recallCard('nope', 1) === null, 'an unknown wagon has no card');
  // napkin: every brief has an everyday volume; the right bill is volume x 30 (a day's volume) x cents / 100
  for (const b of BRIEFS) ok(b.napkin && b.napkin.n > 0 && ['day', 'month'].includes(b.napkin.per), `${b.id}: has a napkin volume`);
  const seen = new Set(), modes = new Set();
  for (let seed = 1; seed <= 400; seed++) {
    const c = napkinCase(seed), b = BRIEFS.find(x => x.id === c.id); seen.add(c.id);
    modes.add(c.mode);
    if (c.mode === 'tokens') {
      ok(Math.abs(c.cents - b.llm.cost) / b.llm.cost < 0.1, `${c.id}: tokens price a request near the brief's model call (${c.cents} vs ${b.llm.cost} cents)`);
      ok(Math.abs(c.cents - (c.tin * c.price.in + c.tout * c.price.out) / 1e4) < 0.001, `${c.id}: cents a request follow from the tokens`);
    }
    const exact = (b.napkin.per === 'day' ? b.napkin.n * 30 : b.napkin.n) * c.cents / 100;
    ok(Math.abs(c.bill - exact) / exact < 0.06, `${c.id}: the bill (${c.bill}) is the volume times the price (${exact})`);
    ok(c.options.length >= 3 && new Set(c.options).size === c.options.length, `${c.id}: three or four different bills to pick from`);
    ok(c.options[c.answer] === '$' + c.bill.toLocaleString('en-US'), `${c.id}: the answer is the right bill`);
    ok(c.whys.every((w, i) => i === c.answer || (c.mode === 'tokens' ? /output tokens|thousand|one day|a year/i : /ten times|one day|a year/i).test(w)), `${c.id}: every wrong bill says which slip it is`);
    ok(c.steps.length === 3 && c.steps.every(s => s.length < 100), `${c.id}: the working is three short lines`);
  }
  ok(modes.has('cents') && modes.has('tokens'), 'the board gives both cents-a-request and token cards');
  ok(seen.size === BRIEFS.length, `the board draws on every brief over time (${seen.size} of ${BRIEFS.length})`);
  return n;
}
