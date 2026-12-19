// What a model-backed round costs: model calls, prompt size and how many calls a player waits on in a row, for
// every scenario, played the way the server and the page play it (askLive, Sam's questions, the grader).
// The models are fakes that answer like the scripted referee, so the same questions take the same path; what is
// counted is what the game sends.
//   node tools/perf/round_cost.mjs [--json]
import { loadScenarios, askLive, serverProbes, scoreRound } from '../../server/lib/rounds.mjs';
import { newRound } from '../../game/src/core/round-state.js';
import { scriptedRef } from '../../game/src/core/referee.js';
import { playStrong, playWeak } from '../../tests/round/core-sim.test.mjs';

const TOK = 3.8; // characters per token, rough, for English prompts
function recorder() {
  const calls = [];
  const mk = role => {
    const s = async (prompt, o = {}) => { calls.push({ role, tier: o.modelTier, chars: prompt.length, sys: (o.system || '').length, cached: (o.cacheable || 0) }); return { text: 'Sure, here is what I know.' }; };
    s.json = async (prompt, o = {}) => {
      calls.push({ role, tier: o.modelTier, chars: prompt.length, sys: (o.system || '').length, cached: (o.cacheable || 0) });
      if (role === 'referee') { const m = /asked (.+?) \(/.exec(prompt); return s.ref ? s.ref() : { earn: null, broad: false, pitch: false, redirect: null, _who: m && m[1] }; }
      if (role === 'grader') return {};
      return { probes: ['How will you know it works?', 'What breaks first?'] };
    };
    return s;
  };
  return { calls, mk };
}

async function playRound(sc, R0) {
  const rec = recorder();
  const referee = rec.mk('referee'), voice = rec.mk('voice');
  const R = newRound(sc, { mode: 'scripted' });
  const waits = [];
  for (const l of R0.log.filter(l => l.q)) {
    // The fake referee answers what the scripted referee would, for this exact state.
    referee.ref = () => { const r = scriptedRef(sc, R, l.q, l.to); return { earn: r.kind === 'follow' ? r.id + '+' : r.kind === 'partial' ? r.id + '~partial' : r.id || null, broad: r.kind === 'broad', pitch: r.kind === 'pitch', redirect: r.redirect || null }; };
    const before = rec.calls.length;
    await askLive(sc, R, l.to, l.q, { referee, voice });
    waits.push(rec.calls.length - before);
  }
  Object.assign(R, JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(R0).filter(([k]) => !['log', 'found', 'budget', 'with', 'pitches', 'shiftAt', 'hints', 'hintUsed'].includes(k))))));
  const pr = rec.mk('probes'); await serverProbes(sc, R, pr);
  const gr = rec.mk('grader'); await scoreRound(sc, R, gr);
  return { calls: rec.calls, waits, questions: waits.length };
}

const S = loadScenarios(), rows = [];
for (const sc of S.list) for (const [kind, play] of [['strong', playStrong], ['weak', playWeak]]) {
  const r = await playRound(sc, play(sc));
  rows.push({ id: sc.id, kind, ...r });
}
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0), avg = (a, f) => sum(a, f) / Math.max(1, a.length);
const roles = ['referee', 'voice', 'probes', 'grader'];
const out = {
  rounds: rows.length,
  questions_per_round: +avg(rows, r => r.questions).toFixed(1),
  calls_per_round: +avg(rows, r => r.calls.length).toFixed(1),
  calls_per_question: +(sum(rows, r => r.waits.reduce((a, b) => a + b, 0)) / sum(rows, r => r.questions)).toFixed(2),
  questions_waiting_on_2_calls: +(sum(rows, r => r.waits.filter(w => w >= 2).length) / sum(rows, r => r.questions)).toFixed(2),
  questions_with_no_call: +(sum(rows, r => r.waits.filter(w => w === 0).length) / sum(rows, r => r.questions)).toFixed(2),
  tokens_per_round: Math.round(avg(rows, r => sum(r.calls, c => c.chars + c.sys) / TOK)),
  uncached_tokens_per_round: Math.round(avg(rows, r => sum(r.calls, c => c.chars + c.sys - c.cached) / TOK)),
  by_role: Object.fromEntries(roles.map(k => [k, { calls: +avg(rows, r => r.calls.filter(c => c.role === k).length).toFixed(1), tokens: Math.round(avg(rows, r => sum(r.calls.filter(c => c.role === k), c => c.chars + c.sys) / TOK)) }])),
};
if (process.argv.includes('--json')) console.log(JSON.stringify(out));
else console.log(JSON.stringify(out, null, 1));
