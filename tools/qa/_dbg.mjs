import puppeteer from 'puppeteer'; import { pathToFileURL } from 'node:url'; import path from 'node:path';
const b = await puppeteer.launch({ headless: true, args: ['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader'] }); const p = await b.newPage(); await p.setViewport({ width: 700, height: 500 });
p.on('pageerror', e => console.log('ERR', e.message));
await p.goto(pathToFileURL(path.resolve('game/dist/index.html')).href); await p.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 60000 });
await p.evaluate((id) => { const w = window.__world; w.forceNight = 0; const c = w.city; c.enterZone(window.__zones.find(z => z.id === id), 'north'); }, process.argv[2] || 'docks'); await p.waitForFunction(() => window.__world.mode === 'zone' && window.__world.zone?.player);
await new Promise(r => setTimeout(r, 2500));
console.log(JSON.stringify(await p.evaluate(new Function('const w=window.__world,z=w.zone;' + process.argv[3]))));
await b.close();
