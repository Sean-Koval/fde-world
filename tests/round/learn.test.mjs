// Learning Center tests (no DOM): lessons, the study list after a round, lesson progress, and Sam in a guided round.
// The core modules import JSON, so this file bundles itself with esbuild first. Usage: node tests/round/learn.test.mjs
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const HERE = path.dirname(fileURLToPath(import.meta.url));
if (!globalThis.__LEARN_BUNDLED__) {
  const { build } = await import('esbuild');
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fde-learn-')), 'learn.bundle.mjs');
  await build({ entryPoints: [path.join(HERE, 'learn.cases.mjs')], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'warning',
    loader: { '.json': 'json' } });
  globalThis.__LEARN_BUNDLED__ = true;
  const { run } = await import(pathToFileURL(out).href);
  const n = await run(assert);
  console.log(`learn: ok (${n} checks)`);
}
