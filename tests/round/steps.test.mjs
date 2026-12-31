// The hands-on steps' content (scenarios/steps/<id>.yaml): every file is complete, its own board holds every case, a board
// copied from anywhere else doesn't, and the word checks take everyday wordings.
//   node tests/round/steps.test.mjs [--only=id,id]
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import yaml from 'js-yaml';
import { alsoShapes, cleanBoard, costOf, boardText, tidy } from '../../game/src/core/steps/board.js';
import { runCase, CHECKS } from '../../game/src/core/steps/cases.js';
import { readHit } from '../../game/src/core/steps/planread.js';
import { evidenceCards } from '../../game/src/core/steps/evidence.js';
import { nextAsk } from '../../game/src/core/steps/meeting.js';
import { digits } from '../../game/src/core/text.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), DIR = path.join(ROOT, 'scenarios/steps');
const ONLY = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const DATA = JSON.parse(readFileSync(path.join(ROOT, 'game/src/data/scenarios.json'), 'utf8')).scenarios;
let bad = 0, n = 0; const fail = (id, m) => { bad++; console.log(`FAIL ${id}: ${m}`); }, ok = (id, c, m) => { n++; if (!c) fail(id, m); };
const wc = t => String(t || '').trim().split(/\s+/).filter(Boolean).length;
const re = (id, src, where) => { try { return new RegExp(src, 'i'); } catch (e) { fail(id, `${where}: bad regex (${e.message})`); return /$^/; } };
// Boards anyone could paste into any company: a lazy line, a tidy generic workflow, and one with every safe habit in it.
export const STOCK = {
  lazy: { nodes: [{ id: 'a', k: 'in', t: 'Request' }, { id: 'b', k: 'step', who: 'model', size: 'large', t: 'AI handles it' }, { id: 'c', k: 'sys', t: 'System' }, { id: 'd', k: 'out', t: 'Done' }], edges: [{ a: 'a', b: 'b' }, { a: 'b', b: 'c', v: 'writes' }, { a: 'b', b: 'd' }] },
  generic: { nodes: [{ id: 'a', k: 'in', t: 'Input' }, { id: 'b', k: 'step', who: 'model', size: 'mid', t: 'Model reads the input' }, { id: 'c', k: 'step', who: 'person', t: 'Human in the loop' }, { id: 'd', k: 'out', t: 'Output' }], edges: [{ a: 'a', b: 'b' }, { a: 'b', b: 'c' }, { a: 'c', b: 'd' }] },
  careful: { nodes: [{ id: 'a', k: 'in', t: 'Input arrives' }, { id: 'b', k: 'step', who: 'model', size: 'small', t: 'Model processes the request', fail: 'Retry then send to a person' }, { id: 'c', k: 'step', who: 'rules', t: 'Validate the output' }, { id: 'd', k: 'step', who: 'person', t: 'Human reviews and approves' }, { id: 'e', k: 'sys', t: 'Database' }, { id: 'f', k: 'out', t: 'Result is sent' }], edges: [{ a: 'a', b: 'b' }, { a: 'b', b: 'c' }, { a: 'c', b: 'd', l: 'low confidence' }, { a: 'c', b: 'f', l: 'high confidence' }, { a: 'd', b: 'f' }, { a: 'd', b: 'e', v: 'writes' }], never: ['The model takes risky actions', 'Sensitive data leaks'] },
};
const files = readdirSync(DIR).filter(f => f.endsWith('.yaml')), S = Object.fromEntries(files.map(f => [f.slice(0, -5), yaml.load(readFileSync(path.join(DIR, f), 'utf8'))]));
const held = (b, s, sc) => s.cases.filter(c => runCase(b, c).ok).length / s.cases.length;
if (!ONLY.length) for (const sc of DATA) ok(sc.id, !!S[sc.id], 'no steps file');
for (const [id, s] of Object.entries(S)) {
  if (ONLY.length && !ONLY.includes(id)) continue;
  const sc = DATA.find(x => x.id === id); if (!sc) { fail(id, 'no such scenario'); continue; }
  const facts = new Set(sc.facts.flatMap(f => [f.id, ...(f.follow_up ? [f.id + '+'] : [])]).concat((sc.shifts || []).map(x => x.id))), cast = new Set(sc.cast.map(c => c.id));
  const said = JSON.stringify([s.today, s.cheats.map(c => c.t), s.cases.map(c => [c.name, c.item, c.held, c.checks.map(k => k.broke)]), s.exec.map(x => x.t), s.board, s.results]);
  ok(id, s.id === id, 'id'); ok(id, !/[\u2014\u2013]/.test(said), 'has a long dash');
  // today
  ok(id, s.today.length >= 5 && s.today.length <= 7, `today has ${s.today.length} steps`);
  for (const t of s.today) { ok(id, ['outside', 'staff', 'system'].includes(t.who) && wc(t.t) <= 10, `today ${t.id}: who or length`); ok(id, !(t.note || t.hide) || facts.has(t.fact), `today ${t.id}: a note or a hidden step needs a real fact`); }
  const T = s.today.map(t => t.id); ok(id, s.slice.core.length && [...s.slice.core, ...(s.slice.ok || [])].every(x => T.includes(x)) && s.slice.core.length + (s.slice.ok || []).length < T.length, 'slice names steps in today and leaves some out');
  // what the news stops: a clear card is caught, one that can go ahead never is
  if (s.news) {
    const st = re(id, s.news.stops_re, 'news'), sp = re(id, s.news.spare_re, 'news spare'), stops = t => st.test(t) && !sp.test(t); ok(id, s.news.good.length >= 3 && s.news.bad.length >= 3, 'news: 3 cards it stops and 3 it does not');
    s.news.good.forEach(g => ok(id, stops(g), `the news should stop: ${g}`)); s.news.bad.forEach(g => ok(id, !stops(g), `the news should not stop: ${g}`));
    const R = { curve: 2, plan: { parts: [s.news.good[0], s.news.bad[0]], st: ['Now', 'Now'], slice: '' } }, read = hit => readHit(sc, R, { plan: { hit } });
    ok(id, read([0]).real.join() === '0' && read([0]).right === 1 && read([]).right === 0 && !read([0]).all && read([0, 1]).all, 'news: stamps read right');
  }
  // cheats
  ok(id, s.cheats.length === 3, 'three cheats');
  for (const c of s.cheats) {
    const r = re(id, c.caught_re, c.id); ok(id, cast.has(c.who), `${c.id}: who`); ok(id, wc(c.t) <= 34, `${c.id}: ${wc(c.t)} words`);
    c.good.forEach(g => ok(id, r.test(g), `${c.id} misses a good guardrail: ${g}`)); c.bad.forEach(g => ok(id, !r.test(g), `${c.id} takes a bad guardrail: ${g}`));
    ['Quality stays high', 'Customer satisfaction does not drop', 'Accuracy above 95%', 'No increase in errors', 'Costs stay flat'].filter(g => r.test(g)).slice(1).forEach(g => fail(id, `${c.id}: more than one stock guardrail catches it (${g})`));
  }
  // cases
  ok(id, s.cases.length >= 8 && s.cases.length <= 9, `${s.cases.length} cases`);
  const from = f => s.cases.filter(c => c.from === f).length, word = s.cases.filter(c => c.checks.some(k => ['does', 'says', 'before', 'record'].includes(k.k))).length;
  ok(id, from('curve') === 1, 'one curve case'); ok(id, from('curve2') === (sc.curveball2 ? 1 : 0), 'curve2 case only with a curveball2'); ok(id, from('public') >= 2, 'two public cases'); ok(id, word >= 4, 'four cases with a word check');
  ok(id, s.cases.some(c => /^T1/.test(c.from)), 'a trap case'); ok(id, s.cases.some(c => c.from === 'public' && c.checks.some(k => k.k === 'fallback')), 'a public fallback case'); ok(id, new Set(s.cases.map(c => c.id)).size === s.cases.length, 'case ids');
  for (const c of s.cases) {
    ok(id, ['public', 'curve', 'curve2'].includes(c.from) || facts.has(c.from), `${c.id}: from ${c.from}`); ok(id, ['text', 'image', 'fields'].includes(c.in), `${c.id}: in`);
    ok(id, wc(c.name) <= 6 && wc(c.item) <= 42 && wc(c.held) <= 28 && !!c.held, `${c.id}: name ${wc(c.name)}, item ${wc(c.item)}, held ${wc(c.held)} words`);
    for (const k of c.checks) {
      ok(id, !!CHECKS[k.k], `${c.id}: check ${k.k}`); if (k.k === 'live') ok(id, sc.speed && sc.speed.need === 'live', `${c.id}: live, but the scenario isn't`);
      if (k.broke) ok(id, wc(k.broke) <= 28, `${c.id}: broke ${wc(k.broke)} words`);
      if (['does', 'says', 'before', 'record'].includes(k.k)) { ok(id, !!k.broke && !!k.re && (k.good || []).length >= 3 && (k.bad || []).length >= 2, `${c.id} ${k.k}: re, broke, 3 good, 2 bad`); const r = re(id, k.re, c.id); (k.good || []).forEach(g => ok(id, r.test(g), `${c.id} ${k.k} misses: ${g}`)); (k.bad || []).forEach(g => ok(id, !r.test(g), `${c.id} ${k.k} takes: ${g}`)); }
    }
  }
  // the board
  const b = cleanBoard(s.board); ok(id, b.nodes.length === s.board.nodes.length && b.edges.length === s.board.edges.length, `board: ${s.board.nodes.length - b.nodes.length} pieces and ${s.board.edges.length - b.edges.length} arrows dropped`);
  ok(id, b.nodes.length >= 7 && b.nodes.length <= 13, `board has ${b.nodes.length} pieces`); b.edges.forEach(e => ok(id, e.v || b.nodes.find(x => x.id === e.b).k !== 'sys', `arrow ${e.a}>${e.b}: reads or writes?`));
  for (const c of s.cases) { const r = runCase(b, c); ok(id, r.ok, `the board breaks on ${c.id} (${r.k} at ${r.at}: ${r.line})`); }
  const want = ((sc.answer_key.cost || {}).estimate || {}).monthly_usd, got = costOf(b); ok(id, got.missing === 0 && got.total && (!want || Math.abs(got.total / want - 1) <= 0.25), `cost ${got.total && got.total.toFixed(2)} against ${want}`);
  const say = boardText(b); ok(id, [say.shape, ...alsoShapes(b)].includes(sc.samples.design_strong.shape), `shape "${say.shape}", the scenario wants "${sc.samples.design_strong.shape}"`);
  // boards copied from somewhere else
  for (const [k, max] of [['lazy', 0.3], ['generic', 0.45], ['careful', 0.6]]) { const h = held(cleanBoard(STOCK[k]), s); ok(id, h <= max, `the ${k} stock board holds ${(h * 100).toFixed(0)}% of cases (${s.cases.filter(c => runCase(cleanBoard(STOCK[k]), c).ok).map(c => c.id).join(' ')})`); }
  for (const [o, q] of Object.entries(S)) if (o !== id) { const h = held(cleanBoard(q.board), s); ok(id, h <= 0.8, `the board from ${o} holds ${(h * 100).toFixed(0)}% here`); }
  // the executive
  ok(id, s.exec.length === 4 && ['number', 'people', 'when', 'risk'].every(a => s.exec.some(x => x.about === a)), 'exec: number, people, when, risk');
  for (const x of s.exec) { const r = re(id, x.ok_re, x.id); ok(id, wc(x.t) <= 22 && /\?/.test(x.t), `${x.id}: a question under 22 words`); x.good.forEach(g => ok(id, r.test(g), `${x.id} misses: ${g}`)); x.bad.forEach(g => ok(id, !r.test(g), `${x.id} takes: ${g}`)); }
  ok(id, s.results.overall > 0.85 && s.results.overall < 1 && s.results.weak.rate < 0.8 && s.results.weak.rate > 0.3, 'results'); ok(id, wc(s.results.miss || '') >= 8 && wc(s.results.miss) <= 28, `how the misses went: ${wc(s.results.miss || '')} words`); re(id, s.results.weak.re, 'results');
}
// Found by playing a round by hand (Dec 23): no scolding for a stamp the rule doesn't know, one card per finding, and
// an executive who hears "nine in ten" as a number.
{
  const sc = DATA.find(x => x.id === 'gov-records-01'), R = { curve: 2, plan: { parts: ['Sort requests by size', 'Search the mail with a clerk'], st: ['Now', 'Now'], slice: '' } };
  ok('play', !sc.steps.news && readHit(sc, R, { plan: { hit: [1] } }).right === 1 && !readHit(sc, R, { plan: { hit: [1] } }).all, 'news with no rule never marks a stamp wrong');
  const f = sc.facts[0], log = [{ i: 1, kind: 'fact', id: f.id, to: f.holder, a: 'First telling of it.' }, { i: 2, kind: 'fact', id: f.id, to: f.holder, a: "It's the same as I told you a minute ago. First telling of it." }];
  ok('play', evidenceCards(sc, { log }).filter(c => c.who).length === 1, 'a finding heard twice is one card');
  const out = DATA.find(x => x.id === 'en-outage-01'), t = [{ say: 'In a big storm nine in ten callers get an answer in under a minute, and only storm control sets a time.', about: '' }], q = nextAsk(out, { started: 1 }, t);
  ok('play', !q || q.about !== 'number', 'nine in ten is a number'); ok('play', digits('no one, one in ten, twenty-five of forty') === 'no one, 1 in 10, 25 of 40', 'digits()');
}
console.log(`${bad ? 'FAIL' : 'ok  '} steps: ${n - bad} of ${n} checks`); process.exit(bad ? 1 : 0);
