// What the published page is made of: for each file, the source files that take most of it, in KB of code before zipping.
//   node tools/perf/sizes.mjs [file name part] [--top=20]
import { build } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

process.env.FDE_WEB = '1';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), want = process.argv.slice(2).find((a) => !a.startsWith('--')) || 'index-', top = +(process.argv.find((a) => a.startsWith('--top=')) || '--top=20').slice(6);
const out = await build({ root: path.join(ROOT, 'game'), configFile: path.join(ROOT, 'game/vite.config.js'), logLevel: 'error', build: { write: false } });
const kb = (n) => (n / 1024).toFixed(0).padStart(6) + ' KB';
for (const c of out.output.filter((f) => f.type === 'chunk').sort((a, b) => b.code.length - a.code.length)) {
  console.log(`${kb(c.code.length)}  ${c.fileName}`);
  if (!c.fileName.includes(want)) continue;
  for (const [id, m] of Object.entries(c.modules).sort((a, b) => b[1].renderedLength - a[1].renderedLength).slice(0, top)) console.log(`       ${kb(m.renderedLength)}  ${path.relative(path.join(ROOT, 'game/src'), id.split('?')[0])}`);
}
