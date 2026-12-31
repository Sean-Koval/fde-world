// The words of the street and who says them: short, never twice running, nothing about a business's own case, and a town
// that lives by the clock and the sky. Pure: core rules in world/residents.js, words in data/street.json.
//   node tests/round/street.test.mjs
import { build } from 'esbuild';
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.join(mkdtempSync(path.join(tmpdir(), 'street-')), 'r.mjs');
await build({ entryPoints: [path.join(ROOT, 'game/src/world/residents.js')], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error' });
const S = await import(out);
const W = S.STREET_WORDS;
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// every line fits a small bubble and says nothing in dashes
const lines = [];
(function walk(x, at) {
  if (typeof x === 'string') lines.push([at, x]);
  else if (Array.isArray(x)) x.forEach((v, i) => walk(v, `${at}[${i}]`));
  else for (const [k, v] of Object.entries(x)) if (!['_about', 'when', 'day', 'topic', 'name', 'job', 'habit', 'dog'].includes(k)) walk(v, at + '.' + k);
})(W, '');
for (const [at, l] of lines) { assert.ok(l.length <= 100, `${at} is ${l.length} long`); assert.ok(!/[\u2013\u2014]| - /.test(l), `${at} has a dash`); }
assert.equal(new Set(lines.map(l => l[1])).size, lines.length, 'no line is written twice');
console.log(`ok   ${lines.length} lines, all short and all different`);

// sixteen neighbours, each with work and three stories, and the craft is covered
assert.equal(W.residents.length, 16);
const topics = {};
for (const r of W.residents) {
  assert.ok(r.name && r.job && r.job.length <= 24 && r.stories.length === 3, r.name);
  for (const s of r.stories) { assert.ok(s.lines.length <= 2); topics[s.topic] = (topics[s.topic] || 0) + 1; }
}
for (const t of ['ask', 'scope', 'split', 'design', 'test', 'launch', 'exec']) assert.ok(topics[t] >= 4, `${t}: ${topics[t]}`);
assert.ok(W.passing.length >= 12);
console.log('ok   stories carry', JSON.stringify(topics));

// nothing about a case: no company of the game is named, nobody on its staff, and no figure a player has to discover
const idx = JSON.parse(readFileSync(path.join(ROOT, 'game/src/data/index.json'), 'utf8')).scenarios;
const words = new Set(idx.map(s => s.company.split(/[\s,&]+/)[0].toLowerCase()).filter(w => !['pell', 'the'].includes(w)));
for (const [at, l] of lines) {
  for (const w of l.toLowerCase().split(/[^a-z']+/)) assert.ok(!words.has(w), `${at} names ${w}`);
  assert.ok(!/\d/.test(l), `${at} has a figure in it`);
}
console.log('ok   no company, no figures');

// a deck: everything once before anything twice, and never the same line twice running, across shuffles
const said = [];
for (let i = 0; i < 400; i++) said.push(S.draw('t', ['a', 'b', 'c', 'd'], rnd));
for (let i = 1; i < said.length; i++) assert.notEqual(said[i], said[i - 1]);
for (let i = 0; i < 400; i += 4) assert.equal(new Set(said.slice(i, i + 4)).size, 4);
for (let k = 0; k < 16; k++) {
  let last = '';
  for (let m = 0; m < 30; m++) {
    const got = S.residentLines({ index: k }, { period: 'lunch', sky: m % 5 ? 'clear' : 'rain', met: m, rnd }).join(' ');
    assert.ok(got && got !== last, `${k} repeats "${got}"`); last = got;
  }
}
// the skill you need comes up first, once, from whoever has a story about it, and still nothing repeats
S.reshuffle();
for (const [need, topic] of [['discovery', 'ask'], ['problem', 'scope'], ['plan', 'split'], ['design', 'design'], ['evals', 'test']]) {
  let hit = 0;
  for (let k = 0; k < 16; k++) {
    const r = S.residentAt(k), has = r.stories.find(s => s.topic === topic), got = S.residentLines({ index: k }, { met: 0, need, rnd });
    if (has) { hit++; assert.deepEqual(got, has.lines, r.name + ' ' + need); }
    assert.notDeepEqual(S.residentLines({ index: k }, { met: 1, need, rnd }), got);
  }
  assert.ok(hit >= 4, need + ' ' + hit);
}
console.log('ok   neighbours lean toward the skill your scores say you need');
let prev = null; for (let i = 0; i < 60; i++) { const c = S.exchange({ period: 'afternoon', sky: 'clear' }, rnd); assert.notEqual(c, prev); prev = c; assert.ok(c.lines.length >= 2 && c.reply.length === 2); }
let n = 0, was = ''; for (let i = 0; i < 80; i++) { const t = S.unsaid(() => ({ text: 'uvwxyz'[Math.floor(rnd() * 6)] })).text; if (t === was) n++; was = t; }
assert.ok(n <= 2, `${n} repeats in 80 from a pool of six`);
console.log('ok   nothing repeats back to back');

// the hours and the weather
const jobs = p => W.residents.flatMap((_, i) => S.wishes(S.residentAt(i), p));
assert.ok(jobs('lunch').filter(k => k === 'meal').length > jobs('night').filter(k => k === 'meal').length);
assert.ok(jobs('night').includes('home') && !jobs('lunch').includes('home'));
for (const k of ['bench', 'meal', 'group']) { assert.ok(!S.suits(k, 'rain')); assert.ok(S.suits(k, 'clear')); }
assert.ok(S.suits('chat', 'rain') && S.suits('errand', 'rain'));
assert.ok(S.indoors('night', 'clear') > S.indoors('afternoon', 'clear') && S.indoors('lunch', 'rain') > 0 && S.indoors('night', 'rain') <= 0.45);
const dry = Array.from({ length: 15 }, (_, i) => S.hasUmbrella(i)).filter(Boolean).length; assert.ok(dry >= 8 && dry <= 12);
console.log('ok   lunch at noon, home at night, nobody picnics in the rain');

// what you have just done
assert.equal(S.newsKind({ verdict: 'Strong hire' }), 'good'); assert.equal(S.newsKind({ verdict: 'Lean no' }), 'mixed'); assert.equal(S.newsKind({ verdict: 'Strong no' }), 'low');
assert.equal(S.newsKind({ zone: 'docks' }), 'docks'); assert.equal(S.newsKind({ scenarioId: 'learn', verdict: null }), 'learn'); assert.equal(S.newsKind({ verdict: null }), null);
assert.equal(S.newsKind({ zone: 'nowhere' }), null); assert.equal(S.newsKind(), null);
for (const k of Object.keys(W.after)) for (let i = 0; i < 8; i++) { const l = S.newsLine(k, '', rnd); assert.ok(l && !l.includes('{'), k); assert.ok(!S.newsLine(k, 'Acme', rnd).includes('{')); }
console.log('ok   the street has something to say about every kind of day');
