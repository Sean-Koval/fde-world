// Renders art previews in real headless Chrome:  node tools/art/preview/run.mjs [which...]
// Writes art/previews/people_sheet.png, people_portraits.png, scene_street_3x.png, scene_street_night_3x.png
import puppeteer from 'puppeteer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { serve } from './server.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const OUT = path.join(ROOT, 'art', 'previews');
fs.mkdirSync(OUT, { recursive: true });

const JOBS = {
  people: ['peopleSheet()', 'people_sheet.png', 4],
  portraits: ['portraitSheet()', 'people_portraits.png', 4],
  walk: ['walkStrip()', 'people_walk_8x.png', 8],
  scene: ['scene(false)', 'scene_street_3x.png', 3],
  night: ['scene(true)', 'scene_street_night_3x.png', 3],
  wardrobe: ['wardrobeSheet()', 'wardrobe_4x.png', 4],
};

const which = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(JOBS);
const { srv, port } = await serve(ROOT);
const browser = await puppeteer.launch({ args: ['--no-sandbox'] });
try {
  const page = await browser.newPage();
  page.on('console', (m) => { if (m.type() === 'error') console.error('[page]', m.text()); });
  page.on('pageerror', (e) => console.error('[pageerror]', e.message));
  await page.goto(`http://127.0.0.1:${port}/tools/art/preview/preview.html`);
  await page.waitForFunction('window.ART');
  for (const w of which) {
    const [expr, file, k] = JOBS[w];
    const size = await page.evaluate(async (expr, k) => {
      const { canvas } = await window.ART[expr.split('(')[0]](...JSON.parse('[' + expr.slice(expr.indexOf('(') + 1, -1) + ']'));
      document.body.innerHTML = '';
      canvas.id = 'out';
      canvas.style.width = canvas.width * k + 'px';
      canvas.style.height = canvas.height * k + 'px';
      canvas.style.imageRendering = 'pixelated';
      canvas.style.display = 'block';
      document.body.appendChild(canvas);
      return [canvas.width * k, canvas.height * k];
    }, expr, k);
    await page.setViewport({ width: Math.min(size[0], 8000), height: Math.min(size[1], 8000), deviceScaleFactor: 1 });
    const el = await page.$('#out');
    await el.screenshot({ path: path.join(OUT, file) });
    console.log('wrote', file, size.join('x'));
  }
} finally {
  await browser.close();
  srv.close();
}
