// The Spire (no DOM): floors, clearing at 3 of 4, unlocks, boss floors, reload mid-floor, skill map records.
// The core modules import JSON, so this file bundles itself with esbuild first. Usage: node tests/round/tower.test.mjs
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const HERE = path.dirname(fileURLToPath(import.meta.url));
if (!globalThis.__TOWER_BUNDLED__) {
  const { build } = await import('esbuild');
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fde-tower-jobs-')), 'tower-jobs.bundle.mjs');
  await build({ entryPoints: [path.join(HERE, 'tower-jobs.cases.mjs')], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'warning',
    loader: { '.json': 'json' } });
  globalThis.__TOWER_BUNDLED__ = true;
  const { run } = await import(pathToFileURL(out).href);
  const n = await run(assert);
  console.log(`tower: ok (${n} checks)`);
}
