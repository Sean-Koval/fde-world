// Sam's two questions are about the player's own work, at every company: they quote the pieces, the piles and the call,
// never noise, never twice the same, and an old round still gets two. node tests/round/samreview.test.mjs
import fs from 'node:fs';
const N = '../../game/src/core/';
const [RV, SQ, W, B, EV, RE, cs] = await Promise.all([N + 'review.js', N + 'samq.js', N + 'steps/work.js', N + 'steps/board.js', N + 'steps/evalset.js', N + 'reactions.js', './core-sim.test.mjs'].map(p => import(p)));
const all = JSON.parse(fs.readFileSync(new URL('../../game/src/data/scenarios.json', import.meta.url), 'utf8')).scenarios, copy = o => JSON.parse(JSON.stringify(o));
let bad = 0; const check = (ok, t) => { if (!ok) { bad++; console.log('FAIL ' + t); } };
const own = (R, q) => { const at = SQ.probeAt(R, q); return !!(at && at.said); }, plain = q => q.replace(/"[^"]*"/g, '');

// A careful round on the company's own reference board, with a set of two piles. o.evals and o.board change it.
function round(sc, o = {}) {
  const R = cs.playStrong(sc), w = W.workOf(R); R.started = o.started || 1790000000000; w.board = B.cleanBoard(o.board || sc.steps.board); w.done.design = w.done.evals = true; if (o.quiet) { R.curve = 0; R.curve2 = 0; }
  Object.assign(w.evals, { slices: [{ t: 'Everyday cases', n: 200 }, { t: sc.steps.results.weak.t, n: 100 }], from: 'Two people on the team', grader: 'people', read: 'low', bar: { t: 'right answers', pct: 90 }, after: 'The team samples 50 a week', call: 'hold', why: 'One pile is well under the bar' }, o.evals || {});
  W.syncDesign(R); if (!o.unrun) w.evals.result = EV.results(sc, R, w.evals) || { rows: EV.named(w.evals).map(s => ({ t: s.t, n: s.n, ok: Math.round(s.n * 0.7) })) }; return R;
}
const small = (over = {}) => { const b = B.emptyBoard(), a = B.addNode(b, 'in', { t: 'A request arrives' }), m = B.addNode(b, 'step', { who: 'model', t: 'Read the request and decide', ...over }), s = B.addNode(b, 'sys', { t: 'Customer records' }), o = B.addNode(b, 'out', { t: 'Reply to the customer' }); B.addEdge(b, a.id, m.id); B.addEdge(b, m.id, s.id, { v: 'writes' }); B.addEdge(b, m.id, o.id); return b; };
const sane = (sc, name, R, l, { long = 32 } = {}) => {
  const fixed = [sc.curveball, sc.curveball2].map(c => c && c.teammate_probe).filter(Boolean), items = sc.steps.cases.map(c => c.item);
  check(l.length === 2 && new Set(l).size === 2, `${sc.id} ${name}: two different questions, got ${JSON.stringify(l)}`); check(l.every(q => typeof q === 'string'), `${sc.id} ${name}: plain strings`);
  for (const q of l) { check(!/[\u2013\u2014]|undefined|null|NaN|\[object|""/.test(q), `${sc.id} ${name}: "${q}"`); check(/[?]|Start at/.test(q), `${sc.id} ${name}: asks something: "${q}"`);
    if (![...fixed, ...items].some(t => q.startsWith(t))) { check(q.split(/\s+/).length <= long, `${sc.id} ${name}: ${q.split(/\s+/).length} words: "${q}"`); check(!/\b(should|better|too (low|few|small|early)|right answer|wrong call)\b/i.test(plain(q)), `${sc.id} ${name}: no verdict in "${q}"`); } }
};

for (const sc of all) {
  // Every call, on a sound board: both questions carry the player's own words, one about each half of the work.
  for (const call of ['ship', 'hold', 'more']) for (const started of [1790000000000, 1790000000777]) { const R = round(sc, { started, evals: { call } }), before = JSON.stringify(R), l = RV.scriptedProbes(sc, R);
    sane(sc, call, R, l); check(JSON.stringify(R) === before, `${sc.id}: asking changes nothing in the round`); check(l.every(q => own(R, q)), `${sc.id} ${call}: both quote their own words: ${JSON.stringify(l)}`);
    const at = l.map(q => SQ.probeAt(R, q)); check(at[0] && at[0].node && at[1] && at[1].evals && at[1].k !== null, `${sc.id} ${call}: one about the board, one about the set: ${JSON.stringify(at)}`);
    const x = SQ.exhibit(R, at[1]), row = W.workOf(R).evals.result.rows[at[1].k]; check(x && x.ok === row.ok && x.n === row.n && x.t === row.t && l[1].includes(`${x.ok} of ${x.n}`), `${sc.id} ${call}: the numbers shown are the ones asked about`);
    check(JSON.stringify(RV.scriptedProbes(sc, copy(R))) === JSON.stringify(l), `${sc.id}: the same round gets the same questions`); check(!/[\u2013\u2014]|undefined/.test(SQ.samOpens({ ...R, probes: l }, true)), `${sc.id}: Sam's first line`); }
  // A model that changes a system alone, before any surprise: asked about by name, unless a case they know of breaks first.
  { const R = round(sc, { board: small(), quiet: true }), l = RV.scriptedProbes(sc, R), item = SQ.brokenCase(sc, R, R.work.board); sane(sc, 'alone', R, l); check(item ? l[0] === item : /Read the request and decide/.test(l[0]) && /Customer records/.test(l[0]), `${sc.id}: ${l[0]}`); check(own(R, l[0]) && own(R, l[1]), `${sc.id}: a thin board is quoted too`); }
  // Noise is never read back, on the board, in the set, or both.
  const mash = { t: 'asdf qwer zxcv', fail: 'sdfg hjkl' }, junk = small(); junk.nodes.forEach(n => { n.t = mash.t; if (n.k === 'step') n.fail = mash.fail; });
  const noise = { slices: [{ t: 'asdf', n: 100 }, { t: 'qwerty zxcv', n: 100 }], from: 'asdf', bar: { t: 'asdf', pct: 90 }, after: 'asdf', why: 'asdf asdf asdf', call: 'ship' };
  for (const [name, o] of [['noise board', { board: junk }], ['noise set', { evals: noise }], ['all noise', { board: junk, evals: noise }]]) { const R = round(sc, o), l = RV.scriptedProbes(sc, R); sane(sc, name, R, l); check(!l.some(q => /asdf|qwer|zxcv|sdfg|hjkl/i.test(q)), `${sc.id} ${name} is quoted: ${JSON.stringify(l)}`); }
  // Old rounds: nothing done by hand, or a set that never ran.
  for (const [name, R] of [['strong', cs.playStrong(sc)], ['weak', cs.playWeak(sc)]]) { delete R.work; const l = RV.scriptedProbes(sc, R); sane(sc, 'old ' + name, R, l); check(!R.work && l.every(q => !own(R, q)) && SQ.exhibit(R, SQ.probeAt(R, l[0])) === null, `${sc.id}: an old ${name} round is asked the plain questions`); check(/two questions/.test(SQ.samOpens({ ...R, probes: l }, true)), `${sc.id}: and greeted`); }
  { const R = round(sc, { unrun: true, evals: { call: null, why: '' } }); sane(sc, 'unrun', R, RV.scriptedProbes(sc, R)); }
  // A pile kept with people is the one asked about, and its numbers line up.
  { const R = round(sc, { evals: { call: 'ship' } }); W.workOf(R).evals.slices[1].out = true; const l = RV.scriptedProbes(sc, R), at = SQ.probeAt(R, l[1]); sane(sc, 'kept out', R, l); check(at && at.k === 1 && SQ.exhibit(R, at).out && /people/.test(l[1]), `${sc.id}: ${l[1]}`); }
  // Sam's reply fits: a real answer lands, a line about something else doesn't, whatever they called their pieces.
  { const R = round(sc, { evals: { call: 'ship' } }); R.probes = RV.scriptedProbes(sc, R); R.probeAns = ['', 'A clerk reads every one of those by hand for the first month, and we stop if more than 1 in 20 come out wrong.']; check(RE.samReaction(sc, R, 1).tone === 'good', `${sc.id}: a straight answer about the wrong ones`);
    R.probeAns[1] = 'We will ship on Tuesday with 3 people from the finance team because the room is booked.'; check(RE.samReaction(sc, R, 1).tone !== 'good', `${sc.id}: an answer to something else`); }
}
// A few shapes one at a time.
{ const sc = all[0], ask = o => RV.scriptedProbes(sc, round(sc, o))[1], many = o => new Set([...Array(12)].map((_, i) => ask({ started: 1790000000000 + i * 977, ...o })));
  check([...many({ evals: { grader: 'model', check: 0, call: 'ship' } })].some(q => /nobody checks its marking/.test(q)) && ![...many({ evals: { grader: 'model', check: 60, call: 'ship' } })].some(q => /nobody checks/.test(q)), 'an unchecked judge is asked about, a checked one is not');
  check([...many({ evals: { slices: [{ t: 'Transfers this spring', n: 15 }], call: 'ship' } })].some(q => /Your bar is 90% and your set is 15 cases/.test(q)), 'a small set is held up against its bar');
  const b = small({ t: 'Look things up \u2014 then answer', fail: 'A person takes it' }), R = round(sc, { board: b, quiet: true }); check(!RV.scriptedProbes(sc, R).some(q => /\u2014/.test(q)), 'a dash of theirs is not read back');
  const odd = { ...round(sc), probes: [] }; check(SQ.probeAt(odd, 'What did "somebody else" say?') === null, 'quoted words that are not theirs point at nothing');
  const p = RV.probePrompt(sc, round(sc, { evals: { call: 'ship' } })); check(/"right":\d+/.test(p) && /ship it/.test(p) && p.includes(sc.steps.results.weak.t), 'the model is given the set, the results and the call');
  const said = { json: async () => ({ probes: ['What if \u201CTransfer check\u201D fails \u2014 who knows?', 'Why 200 of "Everyday cases"?'] }) }, a = await RV.aiProbes(said, sc, round(sc, { quiet: true })); check(a.length === 2 && !/\u2014/.test(a.join()), 'a model\'s dashes come out'); }
if (bad) { console.error(`samreview: ${bad} check(s) failed`); process.exit(1); }
console.log(`ok   Sam's questions, ${all.length} companies`);
