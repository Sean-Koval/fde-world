// Town mood and townspeople's lines (no DOM): every business has lines in all three states, complaints use only
// numbers from the public brief, fallbacks work for new businesses, and the mood rises with each finished engagement.
// The core module imports JSON, so this file bundles itself with esbuild first. Usage: node tests/round/town.test.mjs
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import yaml from 'js-yaml';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const briefs = {};
for (const f of fs.readdirSync(path.join(ROOT, 'scenarios'))) {
  if (!f.endsWith('.yaml') || f === 'index.yaml') continue;
  const d = yaml.load(fs.readFileSync(path.join(ROOT, 'scenarios', f), 'utf8'));
  if (d && d.id && d.public) briefs[d.id] = JSON.stringify(d.public);
}
const { build } = await import('esbuild');
const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fde-town-')), 'town.bundle.mjs');
await build({ entryPoints: [path.join(HERE, 'town.cases.mjs')], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'warning', loader: { '.json': 'json' } });
const { run } = await import(pathToFileURL(out).href);
const n = run(assert, briefs);
console.log(`town: ok (${n} checks)`);
