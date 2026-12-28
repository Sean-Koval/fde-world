// Team board tests (no DOM): profiles, the points formula, ranking, and syncing a row to a fake db.
// Bundled with esbuild first, like career.test.mjs. Usage: node tests/round/team.test.mjs
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const HERE = path.dirname(fileURLToPath(import.meta.url));
if (!globalThis.__TEAM_BUNDLED__) {
  const { build } = await import('esbuild');
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fde-team-')), 'team.bundle.mjs');
  await build({ entryPoints: [path.join(HERE, 'team.cases.mjs')], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'warning',
    loader: { '.json': 'json' } });
  globalThis.__TEAM_BUNDLED__ = true;
  const { run } = await import(pathToFileURL(out).href);
  const n = await run(assert);
  console.log(`team board: ok (${n} checks)`);
  process.exit(0); // the board keeps a timer going for as long as the page is open
}
