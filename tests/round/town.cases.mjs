// Cases for core/town.js, bundled by town.test.mjs (town.js imports JSON).
import { townMood, visitLine, businessState, moodLabel, gossipLine, TOWNSFOLK } from '../../game/src/core/town.js';
import index from '../../game/src/data/index.json';

export function run(assert, briefs) {
  let n = 0;
  const ok = (c, m) => { assert.ok(c, m); n++; };
  // every business in the city has its own lines, in all three states
  for (const s of index.scenarios) {
    const e = TOWNSFOLK.companies[s.id];
    ok(e && e.who && e.before?.length >= 2 && e.mixed?.length >= 1 && e.after?.length >= 2, `${s.id} has who, 2+ before, 1+ mixed, 2+ after lines`);
    for (const k of ['before', 'mixed', 'after']) for (const t of e[k]) {
      ok(t.length <= 120, `${s.id} ${k} line fits a bubble: ${t}`);
      ok(!/[{}]/.test(t.replace(/\{company\}/g, '')), `${s.id} ${k} line has no stray braces`);
    }
    // a complaint may only use numbers the player can already see in the public brief (never a hidden figure)
    const pub = briefs[s.id] || '';
    for (const t of e.before) for (const num of t.match(/\d[\d,.]*/g) || []) ok(pub.includes(num.replace(/[.,]$/, '')), `${s.id} complaint number ${num} is in the public brief`);
    // lines name their own company, so the town knows who it's talking about
    const st = s.company.split(/[\s,&]+/)[0];
    ok(e.before.some(t => t.includes(st) || t.includes('{company}')) || s.id === 'gov-records-01', `${s.id} names ${st} in a complaint`);
  }
  // states and tones
  const c = (verdict, extra = {}) => ({ id: 'fs-dispute-01', company: 'Harborview Bank', vertical: 'financial services', verdict, ...extra });
  ok(businessState(c(null)) === 'troubled' && businessState(c('Lean no')) === 'mixed' && businessState(c('Strong no')) === 'mixed', 'no finish = troubled, weak finish = mixed');
  ok(['Lean hire', 'Hire', 'Strong hire'].every(v => businessState(c(v)) === 'fixed'), 'lean hire or better = fixed');
  ok(visitLine(c(null), () => 0).tone === 'weak' && visitLine(c('Hire'), () => 0).tone === 'good' && visitLine(c('Lean no'), () => 0).tone === 'mixed', 'tone follows state');
  ok(TOWNSFOLK.companies['fs-dispute-01'].before.includes(visitLine(c(null), () => 0.99).text), 'troubled line comes from before lines');
  ok(TOWNSFOLK.companies['fs-dispute-01'].after.includes(visitLine(c('Strong hire'), () => 0.5).text), 'fixed line comes from after lines');
  // a business added later with no lines of its own falls back to its vertical, then the default, with its name filled in
  const fresh = visitLine({ id: 'new-biz-99', company: 'Quayside Freight', vertical: 'logistics' }, () => 0);
  ok(fresh.who === TOWNSFOLK.default.who && fresh.text.includes('Quayside Freight') && !fresh.text.includes('{'), 'unknown vertical uses the default lines with the name');
  const vert = visitLine({ id: 'new-biz-98', company: 'Kestrel Mutual', vertical: 'insurance' }, () => 0);
  ok(vert.who === 'Policyholder' && vert.text.includes('Kestrel Mutual'), 'known vertical uses its lines');
  // mood
  const rows = index.scenarios.map(s => ({ ...s, verdict: null }));
  const m0 = townMood(rows);
  ok(m0.score === 10 && m0.label === 'Grumpy' && m0.helped === 0 && m0.total === rows.length, `fresh town is grumpy at 10 (got ${m0.score})`);
  rows[0].verdict = 'Lean no'; const m1 = townMood(rows);
  rows[1].verdict = 'Hire'; const m2 = townMood(rows);
  ok(m1.score > m0.score && m2.score > m1.score, 'each finish raises the mood, a good one more');
  for (const r of rows) r.verdict = 'Strong hire';
  const m3 = townMood(rows);
  ok(m3.score === 100 && m3.label === 'Thriving' && m3.fixed === rows.length, 'all fixed = thriving at 100');
  ok(moodLabel(39) === 'Restless' && moodLabel(40) === 'Hopeful', 'labels step at their thresholds');
  ok(townMood([]).score === 10, 'empty town does not crash');
  // passers-by: every mood has lines; a fixed business gets talked up, a troubled one talked down
  for (const [, label] of [[0, 'Grumpy'], [20, 'Restless'], [40, 'Hopeful'], [60, 'Cheerful'], [80, 'Thriving']]) ok(TOWNSFOLK.gossip.mood[label]?.length >= 2, `gossip for ${label}`);
  const mixedTown = index.scenarios.map((s, i) => ({ ...s, verdict: i === 0 ? 'Hire' : null }));
  const g1 = gossipLine(mixedTown, () => 0.1);
  ok(g1.tone === 'good' && g1.text.includes(index.scenarios[0].company), `fixed business gets talked up: ${g1.text}`);
  const g2 = gossipLine(mixedTown, () => 0.6);
  ok(g2.tone === 'weak' && !g2.text.includes('{'), `troubled business gets talked down: ${g2.text}`);
  const g3 = gossipLine(index.scenarios.map(s => ({ ...s, verdict: 'Strong hire' })), () => 0.9);
  ok(TOWNSFOLK.gossip.mood.Thriving.includes(g3.text), 'a thriving town says thriving things');
  ok(typeof gossipLine([], () => 0.3).text === 'string', 'empty town gossip does not crash');
  return n;
}
