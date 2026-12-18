// News after the problem card locks (a corrected baseline, a moved deadline) earns credit only when the player answers
// it: by reopening and fixing the card (adjust_on card, the default for framing news), or in what they write after the
// news (adjust_on plan). Text on the card as it locked never counts. Usage: node tests/round/card-edit.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { score } from '../../game/src/core/scoring.js';
import { cardEdits, shiftHandled, designText } from '../../game/src/core/round-state.js';
import { playStrong, playWeak } from './core-sim.test.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'game/src/data/scenarios.json'), 'utf8'));
let bad = 0, n = 0;
const ok = (c, msg) => { n++; if (!c) { bad++; console.log('FAIL', msg); } };
const clone = o => JSON.parse(JSON.stringify(o));

// cardEdits: null before a lock is recorded, '' when nothing changed, the new text of changed fields otherwise.
ok(cardEdits({ problem: { base: 'x' } }) === null, 'no lock recorded gives null');
ok(cardEdits({ problem: { base: 'x ' }, problemAtLock: { base: 'x' } }) === '', 'whitespace is not an edit');
ok(cardEdits({ problem: { base: 'y', metric: 'm' }, problemAtLock: { base: 'x', metric: 'm' } }) === 'y', 'only changed fields');

const framing = data.scenarios.filter(sc => (sc.shifts || []).some(x => x.phase === 'framing'));
ok(framing.length >= 4, `framing news in at least 4 scenarios (${framing.length})`);
for (const sc of framing) {
  for (const x of sc.shifts.filter(y => y.phase === 'framing')) {
    const tag = `${sc.id} ${x.id}`;
    ok(['card', 'plan'].includes(x.adjust_on), `${tag}: adjust_on is card or plan (${x.adjust_on})`);
    ok(!!x.card_re, `${tag}: has card_re`);
    // Strong: reopened the card (base and target changed) -> handled.
    const S = playStrong(sc);
    ok(score(sc, S).shifts.handled.includes(x.id), `${tag}: strong play answers the news`);
    // Weak: never reopened the card -> not handled, and the debrief says where to fix it.
    const W = playWeak(sc), ws = score(sc, W);
    ok(!ws.shifts.handled.includes(x.id), `${tag}: weak play does not answer the news`);
    if (x.adjust_on === 'card') {
      // A good card locked before the news, never touched: the plan and design talk about it, but the card is stale.
      const L = playStrong(sc); L.problemAtLock = clone(L.problem);
      ok(!shiftHandled(sc, L, x, '', '') && !score(sc, L).shifts.handled.includes(x.id), `${tag}: an unedited card earns no news credit`);
      const lg = score(sc, L).gap.design;
      ok(/locked the problem card/.test(lg) || /second requirement|new requirement|ruled out|trap|untrusted|steer|Missing/.test(lg), `${tag}: debrief points at the card (${lg.slice(0, 70)})`);
      // An edit that changes wording but not the figures earns nothing.
      const E = playStrong(sc); E.problemAtLock = clone(E.problem); E.problem.ins = (E.problem.ins || '') + ' Also a weekly review.';
      ok(!shiftHandled(sc, E, x, '', ''), `${tag}: an edit without the new figures earns nothing`);
      // The real fix: base and target from the strong sample, the rest as locked.
      const F = playStrong(sc); F.problemAtLock = Object.assign(clone(F.problem), { base: 'old figure' });
      ok(shiftHandled(sc, F, x, '', ''), `${tag}: fixing the baseline earns the credit`);
    } else {
      // adjust_on plan: the plan answers it; the card as locked never does.
      const P = playStrong(sc); P.problemAtLock = clone(P.problem);
      ok(shiftHandled(sc, P, x, '', [P.plan.slice, P.plan.exit, ...P.plan.parts, designText(P.design), P.exec].join('. ')), `${tag}: what they wrote after the news answers it`);
      ok(!shiftHandled(sc, P, x, '', ''), `${tag}: the locked card alone does not`);
    }
    // A round saved before the lock was recorded keeps the old rule (no crash, no lost credit).
    const O = playStrong(sc); O.problemAtLock = null;
    ok(score(sc, O).shifts.handled.includes(x.id), `${tag}: older saved rounds keep their credit`);
  }
}
// Other news is unchanged: design news still counts from anything written.
for (const sc of data.scenarios) for (const x of (sc.shifts || []).filter(y => y.phase !== 'framing'))
  ok(x.adjust_on === 'any', `${sc.id} ${x.id}: non-framing news keeps adjust_on any`);
console.log(bad ? `card-edit: ${bad} of ${n} checks failed` : `card-edit: all ${n} checks ok`);
process.exit(bad ? 1 : 0);
