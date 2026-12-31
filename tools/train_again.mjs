#!/usr/bin/env node
// Learn to tell a question asked again from one that asks for more, at every company alike, from scenarios/asked/_heard.yaml. Run it
// last, after changing those lines or a finding's answer or detail:
//   python3 tools/train_heard.py && python3 tools/compile_scenarios.py && node tools/train_again.mjs
// Every short run of words (core/again.js) gets a weight by logistic regression. How the word vectors lean is a weight too; to judge
// that fairly, tools/train_heard.py is run five times, each time blind to a fifth of the lines. Same lines, same result.
// Writes game/src/data/againwords.js. --check only says whether it is up to date. --cv says how often it is right on unseen lines.
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import yaml from 'js-yaml';
import { againFeats, roles } from '../game/src/core/again.js';
import { rankAsked } from '../game/src/core/asked.js';
import { firstQ } from '../game/src/core/text.js';
const at = p => new URL('../' + p, import.meta.url), read = p => readFileSync(at(p), 'utf8'), OUT = 'game/src/data/againwords.js', STEPS = 300, PULL = 2, MIN = 4, KEEP = 0.04, FOLDS = 5;
const S = JSON.parse(read('game/src/data/scenarios.json')).scenarios, H = yaml.load(read('scenarios/asked/_heard.yaml'));
const stamp = createHash('sha1').update(JSON.stringify([H, S.map(s => s.facts.filter(f => f.follow_up).map(f => [s.id, f.id, f.say, f.follow_up, f.sample_questions]))])).digest('hex').slice(0, 12);
if (process.argv.includes('--check')) { const ok = read(OUT).slice(0, 300).includes(stamp); console.log('repeats and follow-ups: ' + (ok ? 'up to date' : 'out of date: run tools/train_heard.py, tools/compile_scenarios.py and tools/train_again.mjs')); process.exit(ok ? 0 : 1); }
const fold = q => createHash('md5').update(q).digest()[0] % FOLDS, dir = mkdtempSync(tmpdir() + '/again-');
const blind = [...Array(FOLDS).keys()].map(k => { const to = `${dir}/${k}.json`, r = spawnSync('python3', [at('tools/train_heard.py').pathname, `--without=${k}`, `--to=${to}`], { stdio: ['ignore', 'ignore', 'inherit'] }); if (r.status) process.exit(1); const v = JSON.parse(readFileSync(to, 'utf8')); return S.map(s => ({ ...s, asked: { ...s.asked, heard: v[s.id] } })); });
rmSync(dir, { recursive: true });
const rows = [];
S.forEach((sc, i) => { for (const f of sc.facts) { const x = (H[sc.id] || {})[f.id]; if (!f.follow_up || !x) continue;
  const asked = [f.sample_questions[0], f.sample_questions[1], f.sample_questions.at(-1)].map(q => roles(f, q || f.sample_questions[0]));
  for (const [kind, y] of [['again', 1], ['more', 0]]) for (const line of x[kind] || []) {
    const q = firstQ(String(line)), k = fold(String(line)), { list } = rankAsked(blind[k][i], q, f.holder, true), p = id => Math.log((list.find(t => t.id === id) || { p: 0 }).p + 1e-9);
    asked.forEach((W, n) => rows.push({ y, k, main: !n, f: againFeats(q, W, p(f.id) - p(f.id + '+')) })); } } });
function fit(data) {
  const n = new Map(); for (const r of data) for (const k of r.f.keys()) n.set(k, (n.get(k) || 0) + 1 / 3);
  const names = [...n].filter(([k, v]) => v >= MIN || k[0] === '%').map(([k]) => k).sort(), ix = new Map(names.map((k, i) => [k, i])), D = names.length + 1, th = new Float64Array(D), m = new Float64Array(D), v = new Float64Array(D);
  const X = data.map(r => [...r.f].filter(([k]) => ix.has(k)).map(([k, z]) => [ix.get(k), z]));
  for (let s = 1; s <= STEPS; s++) {
    const g = new Float64Array(D); data.forEach((r, j) => { let z = th[D - 1]; for (const [i, b] of X[j]) z += th[i] * b; const e = (1 / (1 + Math.exp(-z)) - r.y) / 3; for (const [i, b] of X[j]) g[i] += e * b; g[D - 1] += e; });
    const lr = 0.05 * (1 - 0.9 * s / STEPS); for (let i = 0; i < D; i++) { if (i < D - 1) g[i] += (names[i][0] === '%' ? 0.1 : PULL) * th[i]; m[i] = 0.9 * m[i] + 0.1 * g[i]; v[i] = 0.99 * v[i] + 0.01 * g[i] * g[i]; th[i] -= lr * (m[i] / (1 - 0.9 ** s)) / (Math.sqrt(v[i] / (1 - 0.99 ** s)) + 1e-8); }
  }
  return { w: new Map(names.map((k, i) => [k, th[i]])), base: th[D - 1] };
}
if (process.argv.includes('--cv')) {
  let ok = 0, n = 0; for (let k = 0; k < FOLDS; k++) { const M = fit(rows.filter(r => r.k !== k)); for (const r of rows) if (r.k === k && r.main) { let z = M.base; for (const [w, v] of r.f) z += v * (M.w.get(w) || 0); n++; if ((z > 0) === !!r.y) ok++; } }
  console.log(`right on ${ok} of ${n} unseen lines (${(100 * ok / n).toFixed(1)}%)`);
} else {
  const M = fit(rows), by = {}; for (const [k, v] of M.w) if (Math.abs(v) >= KEEP) (by[Math.round(v * 100)] ||= []).push(k);
  writeFileSync(at(OUT), `// Written by tools/train_again.mjs (from ${stamp}). Weights, in hundredths, for core/again.js: words that share one stand together.\nexport default { base: ${Math.round(M.base * 100)}, w: ${JSON.stringify(Object.fromEntries(Object.entries(by).sort((a, b) => a[0] - b[0]).map(([k, l]) => [k, l.join('|')])))} };\n`);
  console.log(`${M.w.size} weights from ${rows.filter(r => r.main).length} lines`);
}
