import puppeteer from 'puppeteer';
import { pathToFileURL } from 'node:url';
const DIST = '/home/claude/fde-world/game/dist/index.html';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage(); await page.setViewport({ width: 640, height: 480 });
await page.setRequestInterception(true); page.on('request', r => { const u = r.url(); if (/^(file|data|blob):/.test(u)) return r.continue(); return r.respond({ status: 200, body: '' }); });
await page.evaluateOnNewDocument(() => { try { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ season: 'summer', weather: 'clear' })); } catch (e) {} });
await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 60000 });
await sleep(600);
await page.evaluate(() => { const z = window.__zones.find(q => q.id === 'works'); window.__world.city.enterZone(z, z.dir); });
await page.waitForFunction(() => window.__world.zone?.zoneId === 'works' && !window.__world.hud?.irisClosed, { timeout: 30000 });
await sleep(1500);
await page.addStyleTag({ content: '#hud, .hud, [class*=hud], .rd-guide-pill, #newhere, .nh, [class*=hint], [class*=toast] { display: none !important; }' });
await page.evaluate(() => { const z = window.__world.zone, cam = z.cameras.main; cam.stopFollow(); cam.setBounds(-2000, -2000, 6000, 6000); cam.setZoom(3); cam.centerOn(80, 320); z.player.setVisible(false); });
await sleep(500);
for (let i = 0; i < 16; i++) { await page.screenshot({ path: `/tmp/gif-${String(i).padStart(2, '0')}.png` }); await sleep(90); }
await browser.close();
