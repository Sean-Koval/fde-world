// The Spire's landings (live cases) and the two versions of its written questions: the numbers agree, a careful player clears, and shortcuts do not.
// The core modules import JSON, so this file bundles itself with esbuild first. Usage: node tests/round/tower-cases.test.mjs
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const HERE = path.dirname(fileURLToPath(import.meta.url));
if (!globalThis.__TOWER_CASES_BUNDLED__) {
  const { build } = await import('esbuild');
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fde-tower-cases-')), 'tower-cases.bundle.mjs');
  await build({ entryPoints: [path.join(HERE, 'tower-cases.cases.mjs')], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'warning',
    loader: { '.json': 'json' } });
  globalThis.__TOWER_CASES_BUNDLED__ = true;
  const { run } = await import(pathToFileURL(out).href);
  const n = await run(assert);
  console.log(`tower cases: ok (${n} checks)`);
}
