import puppeteer from 'puppeteer'; import { pathToFileURL } from 'node:url'; import path from 'node:path';
const b = await puppeteer.launch({ headless: true, args: ['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader'] }); const p = await b.newPage(); await p.setViewport({ width: 700, height: 500 });
p.on('pageerror', e => console.log('ERR', e.message));
await p.goto(pathToFileURL(path.resolve('game/dist/index.html')).href); await p.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 60000 });
for (const id of ['docks', 'yard']) console.log(id, await p.evaluate((id) => new Promise(r => { const w = window.__world, Z = w.game.scene.getScene('Zone'), c = Z.create; Z.create = function () { const t = performance.now(); c.call(this); Z.create = c; r(Math.round(performance.now() - t)); }; const s = w.city; if (w.mode === 'zone') window.__bus.emit('zone:leave', {}); setTimeout(() => { s.state = 'city'; s.enterZone(window.__zones.find(z => z.id === id), 'north'); }, 2500); }), id));
 const js = await p.evaluate(async () => { const t = performance.now(); let x = 0; for (let i = 0; i < 1e8; i++) x += i % 7; return performance.now() - t; }); console.log('1e8 loop ms', js);
await b.close();
