// Where you stand: strengths with proof, what to work on and why (core/standing.js).
// The core modules import JSON, so this file bundles itself with esbuild first. Usage: node tests/round/standing.test.mjs
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const HERE = path.dirname(fileURLToPath(import.meta.url));
if (!globalThis.__STANDING_BUNDLED__) {
  const { build } = await import('esbuild');
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fde-standing-')), 'standing.bundle.mjs');
  await build({ entryPoints: [path.join(HERE, 'standing.cases.mjs')], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'warning',
    loader: { '.json': 'json' } });
  globalThis.__STANDING_BUNDLED__ = true;
  const { run } = await import(pathToFileURL(out).href);
  const n = await run(assert);
  console.log(`standing: ok (${n} checks)`);
}
