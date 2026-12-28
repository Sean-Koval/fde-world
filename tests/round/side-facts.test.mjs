// What the street knows about the side areas (core/side-facts.js) is what the areas say themselves, and nothing the street
// opens with imports an area.   node tests/round/side-facts.test.mjs
import './ls-mock.mjs';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../game/src'), at = (f) => JSON.stringify(path.join(SRC, f));
const out = path.join(mkdtempSync(path.join(os.tmpdir(), 'fde-facts-')), 'facts.mjs');
await build({ stdin: { contents: `export * as F from ${at('core/side-facts.js')}; export { TOP } from ${at('core/tower.js')}; export { SYSTEMS } from ${at('core/yard.js')}; export { BRIEFS, WORKS, starsOf, saveWorks } from ${at('core/works.js')};`, resolveDir: SRC }, bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'warning', loader: { '.json': 'json' } });
const { F, TOP, SYSTEMS, BRIEFS, WORKS, starsOf, saveWorks } = await import(pathToFileURL(out).href);
assert.equal(F.SPIRE_FLOORS, TOP); assert.equal(F.YARD_SYSTEMS, SYSTEMS.length);
assert.deepEqual(F.WORKS_LATER, BRIEFS.filter((b) => b.level > 1).map((b) => b.id));
assert.deepEqual(F.WORKS_FIRST, BRIEFS.filter((b) => b.level === 1).map((b) => b.id));
BRIEFS.forEach((b, i) => { WORKS.briefs[b.id] = { stars: i % 4 }; }); saveWorks();
for (const b of BRIEFS) assert.equal(F.worksStars(b.id), starsOf(b.id), b.id);

// every file main.js reaches without an import()
const seen = new Map([[path.join(SRC, 'main.js'), '']]), queue = [...seen.keys()];
while (queue.length) {
  const f = queue.shift(); if (!/\.js$/.test(f) || !existsSync(f)) continue;
  for (const m of readFileSync(f, 'utf8').matchAll(/^\s*(?:import|export)\s[^;]*?from\s*'(\.[^']+)'|^\s*import\s*'(\.[^']+)'/gm)) { const to = path.resolve(path.dirname(f), m[1] || m[2]); if (!seen.has(to)) { seen.set(to, f); queue.push(to); } }
}
const rel = (f) => path.relative(SRC, f).replaceAll('\\', '/'), way = (f) => { const l = []; for (; f; f = seen.get(f)) l.push(rel(f)); return l.join(' < '); };
const early = [...seen.keys()].filter((f) => /^core\/(tower|yard|docks|works)|^round\/(index|learn|yard|docks|works|tower|career|golive|board|stage|steps)|^scenes\/(Office|Zone|zone|room|art)|^data\/(scenarios|wordvecs|floors)/.test(rel(f))).map(way);
assert.deepEqual(early, [], 'loaded before the street: ' + early.join('\n'));
console.log(`side facts: ok (${seen.size} files open the street, no side area among them)`);
