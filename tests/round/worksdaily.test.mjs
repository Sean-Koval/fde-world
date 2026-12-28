// Today's commission at Blueprint Works, failing-run traces, copied drawings and napkin ranks (no DOM).
// The core modules import JSON, so this file bundles itself with esbuild first. Usage: node tests/round/worksdaily.test.mjs
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const HERE = path.dirname(fileURLToPath(import.meta.url));
if (!globalThis.__WORKSDAILY_BUNDLED__) {
  const { build } = await import('esbuild');
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fde-worksdaily-')), 'worksdaily.bundle.mjs');
  await build({ entryPoints: [path.join(HERE, 'worksdaily.cases.mjs')], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'warning',
    loader: { '.json': 'json' } });
  globalThis.__WORKSDAILY_BUNDLED__ = true;
  const { run } = await import(pathToFileURL(out).href);
  const n = await run(assert);
  console.log(`worksdaily: ok (${n} checks)`);
}
