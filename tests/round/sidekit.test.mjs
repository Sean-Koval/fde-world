// Your kit: what a defended round at the Docks, the Yard or the Spire carries into client work, and what it must never give away.
// The core modules import JSON, so this file bundles itself with esbuild first. Usage: node tests/round/sidekit.test.mjs
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const HERE = path.dirname(fileURLToPath(import.meta.url));
if (!globalThis.__SIDEKIT_BUNDLED__) {
  const { build } = await import('esbuild');
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fde-sidekit-')), 'sidekit.bundle.mjs');
  await build({ entryPoints: [path.join(HERE, 'sidekit.cases.mjs')], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'warning',
    loader: { '.json': 'json' } });
  globalThis.__SIDEKIT_BUNDLED__ = true;
  const { run } = await import(pathToFileURL(out).href);
  const n = await run(assert);
  console.log(`sidekit: ok (${n} checks)`);
}
