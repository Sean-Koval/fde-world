// Real words that say nothing: a work word in each box, a few dropped in at random, bits of the case cut out and pasted in,
// all with sensible or random clicks. No card may reach 2 (long random runs may slip through now and then), and nobody who
// means what they write may be called scraps, however short or plain. answers/evalsteps.json holds the evals step filled in
// by 100 players (strong, casual, terse, plain at every company) written from the case facts alone.
//   node tests/round/scraps.test.mjs [-v]
import fs from 'node:fs';
import { clicker, rnd } from './nonsense.cases.mjs';
import { score, blend } from '../../game/src/core/scoring.js';
import { cleanRound, JOIN } from '../../game/src/core/sense.js';
import { scraps } from '../../game/src/core/scraps.js';
import { workOf, syncDesign } from '../../game/src/core/steps/work.js';
import { stepAnswer } from '../../game/src/core/steps/calls.js';
import { playStrong } from './core-sim.test.mjs';
import { roundOf } from './wide.test.mjs';
const read = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8')), nd = read('../../game/src/data/scenarios.json').scenarios, V = process.argv.includes('-v');
const CARDS = ['discovery', 'problem', 'plan', 'design', 'evals', 'exec'], pick = l => l[rnd(l.length)], mean = l => l.reduce((a, b) => a + b, 0) / l.length;
let fails = 0; const check = (ok, m) => { if (!ok) { fails++; console.log('FAIL ' + m); } };

const POOL = 'claims speed model people data queue review quality cases errors staff policy ticket report system customer rules approval risk cost timeline baseline workflow email document manager accuracy audit backlog launch pilot sample training budget team volume process invoice refund account'.split(' ');
const some = (n, l) => Array.from({ length: n }, () => pick(l())).join(' '), run = (w, n) => { const i = rnd(Math.max(1, w.length - n)); return w.slice(i, i + n).join(' '); };
const KIND = {
  'a work word in each box': () => () => pick(POOL),
  'one of their words in each box': (sc, own) => () => pick(own),
  'two or three work words': () => () => some(2 + rnd(2), () => POOL),
  'two or three of their words': (sc, own) => () => some(2 + rnd(2), () => own),
  'four to six of both': (sc, own) => () => some(4 + rnd(3), () => (rnd(2) ? POOL : own)),
  'half of it mash': () => () => (rnd(2) ? 'asdf' : some(2, () => POOL)),
  'bits of the brief': sc => { const w = `${sc.brief.situation} ${sc.brief.stated_ask}`.split(/\s+/); return () => run(w, 3 + rnd(7)); },
  'bits of what people said': sc => { const w = sc.facts.map(f => f.say).join(' ').split(/\s+/); return () => run(w, 3 + rnd(4)); },
};
for (const [name, make] of Object.entries(KIND)) {
  const H = {}; let n = 0, over = 0, skill = 0;
  for (const sc of nd) { const own = [...new Set(sc.facts.map(f => f.say).join(' ').toLowerCase().match(/[a-z]{4,}/g))]; for (const clicks of ['sensible', 'random']) {
    const R = clicker(sc, make(sc, own), { clicks }), s = score(sc, R), f = blend(s, null, sc).fin, j = blend(s, { dims: Object.fromEntries(CARDS.map(k => [k, { score: 4, evidence: s.said[k], missing: '' }])) }, sc).fin;
    for (const k of CARDS) { (H[k] ??= []).push(f[k]); n++; if (f[k] >= 2) over++; if (k !== 'discovery' && s.sense.scraps[k] && j[k] >= 2) check(false, `${sc.id}: a generous model grader lifts ${k} of "${name}" to ${j[k]}`); }
    for (const v of Object.values(s.weak)) if (v >= 2) skill++;
  } }
  if (V) console.log(name.padEnd(32), CARDS.map(k => `${k} ${mean(H[k]).toFixed(2)}/${Math.max(...H[k])}`).join('  '), `| at 2 or more: ${over} of ${n} cards, ${skill} skills`);
  check(over <= (name === 'two or three of their words' ? 0.02 : 0) * n, `${name}: ${over} of ${n} cards reach 2`);
  for (const k of CARDS) check(mean(H[k]) < 2, `${name}: ${k} averages ${mean(H[k]).toFixed(2)}`);
}
// The people who meant it. A weak player's few words that would fit any company may be called that ('bare', 'away'), and nothing worse.
const called = [];
for (const set of ['tuning', 'heldout']) { const A = read(`./answers/${set}.json`); for (const sc of nd) for (const [tier, a] of Object.entries(A[sc.id] || {})) if (tier !== 'lazy') for (const [k, why] of Object.entries(cleanRound(sc, roundOf(sc, a)).sense.scraps)) if (tier !== 'weak' || !/bare|away/.test(why)) called.push(`${sc.id} ${set} ${tier} ${k} (${why})`); }
{ const PB = read('./plainboards.json'); for (const [set, l] of Object.entries(PB)) for (const sc of nd) { const b = l[sc.id]; if (!b) continue; const x = scraps(sc, [...b.n.flatMap(q => [q[2], q[3]]), ...b.e.map(e => e[2]), ...(b.never || [])], JOIN).why; if (x) called.push(`${sc.id} ${set} board (${x})`); } }
const E = read('./answers/evalsteps.json'), T = {};
for (const sc of nd) for (const [tier, a] of Object.entries(E[sc.id])) {
  const R = playStrong(sc), w = workOf(R); R.started = 1790000000000; R.probeAns = []; R.judgeCall = a.judge; R.design.evals = '';
  Object.assign(w.evals, { slices: a.piles.map((t, i) => ({ t, n: i ? 100 : 200 })), from: a.from, grader: 'people', read: 'low', reps: 3, bar: { t: a.bar, pct: 90 }, after: a.after, call: 'hold', why: a.why }); w.done = { evals: true }; w.evals.result = stepAnswer(sc, R, 'results').result; syncDesign(R);
  const s = score(sc, R), v = blend(s, null, sc).fin.evals; (T[tier] ??= []).push(v); if (s.sense.scraps.evals) called.push(`${sc.id} ${tier} evals step (${s.sense.scraps.evals})`); for (const d of s.sense.dropped) called.push(`${sc.id} ${tier} ${d.where} thrown out (${d.why})`);
}
check(!called.length, `real answers called scraps: ${called.join('; ')}`);
for (const [tier, l] of Object.entries(T)) { if (V) console.log(`evals step, ${tier}: ${mean(l).toFixed(2)}, lowest ${Math.min(...l)}`); check(mean(l) >= 2.75 && Math.min(...l) >= 2.5, `evals step, ${tier}: ${mean(l).toFixed(2)}, lowest ${Math.min(...l)}`); }
console.log(fails ? `FAIL scraps: ${fails}` : 'ok   scraps'); process.exit(fails ? 1 : 0);
