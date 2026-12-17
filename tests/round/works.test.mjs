// Blueprint Works (no DOM): briefs, parts, the traffic run, stars, levels, Find the Break and saved state.
// The core modules import JSON, so this file bundles itself with esbuild first. Usage: node tests/round/works.test.mjs
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const HERE = path.dirname(fileURLToPath(import.meta.url));
if (!globalThis.__WORKS_BUNDLED__) {
  const { build } = await import('esbuild');
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fde-works-')), 'works.bundle.mjs');
  await build({ entryPoints: [path.join(HERE, 'works.cases.mjs')], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'warning',
    loader: { '.json': 'json' } });
  globalThis.__WORKS_BUNDLED__ = true;
  const { run } = await import(pathToFileURL(out).href);
  const n = await run(assert);
  console.log(`works: ok (${n} checks)`);
}
