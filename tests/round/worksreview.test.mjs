// The design review at Blueprint Works (no DOM): questions, grading strong, weak and pasted answers, taking parts off, the
// three stars, skill-map evidence and saved state; and the live traffic on the board.
// The core modules import JSON, so this file bundles itself with esbuild first. Usage: node tests/round/worksreview.test.mjs
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const HERE = path.dirname(fileURLToPath(import.meta.url));
if (!globalThis.__WORKSREVIEW_BUNDLED__) {
  const { build } = await import('esbuild');
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fde-worksreview-')), 'worksreview.bundle.mjs');
  await build({ entryPoints: [path.join(HERE, 'worksreview.cases.mjs')], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'warning',
    loader: { '.json': 'json' } });
  globalThis.__WORKSREVIEW_BUNDLED__ = true;
  const { run } = await import(pathToFileURL(out).href);
  const n = await run(assert);
  console.log(`worksreview: ok (${n} checks)`);
}
