// The Learning Center's bench in the page: open each lesson, get it wrong once, then finish it by pressing what a player
// presses. Checks the feedback, that nothing runs off the window, that a second visit differs and the record stays empty.
// Needs a built page. Usage: node tests/round/bench-ui.mjs [--shots dir]
import puppeteer from 'puppeteer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { sizes } from '../sizes.mjs';
import * as B from '../../game/src/core/bench.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), URL = 'file://' + path.join(ROOT, 'game/dist/index.html');
const SHOTS = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : ''; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let fails = 0; const check = (ok, m) => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${m}`); };
const b = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [label, vp] of sizes([['laptop', { width: 1280, height: 800 }], ['desktop', { width: 1920, height: 1080 }]])) {
  console.log('--- ' + label);
  const p = await b.newPage(); await p.setViewport(vp); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.setRequestInterception(true); p.on('request', r => (/^(file|data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' })));
  await p.evaluateOnNewDocument(() => { try { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', fast: true })); } catch (e) { /* ignore */ } });
  await p.goto(URL); await p.waitForFunction(() => window.__round && window.__world?.city?.player, { timeout: 30000 });
  const press = s => p.evaluate(s => { const e = document.querySelector('#lcBench ' + s); if (!e) throw new Error('missing ' + s); if (e.disabled) throw new Error('disabled ' + s); e.click(); }, s);
  const T = s => p.evaluate(s => document.querySelector('#lcBench ' + s)?.textContent || '', s);
  const bench = () => p.evaluate(() => JSON.parse(JSON.stringify(window.__round.bench)));
  const shot = async nm => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${label}-${nm}.png`) }); };
  const SOLVE = {
    async sort(x) {
      const bins = x.b.bins.map(q => q.id), it = x.b.items;
      for (let k = 0; k < it.length; k++) await press(`[data-bin="${k ? it[k].bin : bins.find(q => q !== it[0].bin)}"]`);
      await press('[data-main="check"]'); check(/of \d+ in the right place/.test(await T('.bn-say')) && (await T('.bn-slip.no p')).length > 20, `${x.id}: a wrong one is sent back with a reason`); await shot(x.id + '-wrong');
      await press('[data-main="again"]'); await press(`[data-bin="${it[0].bin}"]`); await press('[data-main="check"]');
    },
    async cut(x) { await press('[data-main]'); check(/One part means/.test(await T('.bn-say')), 'plan: one big part is talked through'); for (const k of B.bestCut(x.b.job).cuts) await press(`[data-cut="${k}"]`); await press('[data-main]'); check(/best it can do/.test(await T('.bn-say')), 'plan: the best cut is told so'); },
    async weak(x) { for (const s of x.b.sets) { await press(`[data-box="${s.boxes.find(q => q.id !== s.at).id}"]`); check((await T('.bn-say')).length > 15, `design/${s.id}: a wrong box answers back`); await press(`[data-box="${s.at}"]`); await press(`[data-fix="${s.fixes.findIndex(f => !f.ok)}"]`); check(/still gets through/.test(await T('[role=status]')), `design/${s.id}: a weak change is played out`); await press(`[data-fix="${s.fixes.findIndex(f => f.ok)}"]`); if (s !== x.b.sets[x.b.sets.length - 1]) await press('[data-main]'); } },
    async bar(x) {
      const set = v => p.evaluate(v => { const i = document.querySelector('#bnBar'); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }, v);
      await set(66); await press('[data-main]'); check(/scored \d+/.test(await T('.bn-say')), 'evals: says which kind slipped and what it scored');
      for (let turn = 1; turn < 9 && !(await bench()).done; turn++) { await press('[data-main]'); if (turn === 1) await press(`[data-read="${x.b.job.sly}"]`); const m = B.nextMonth(x.b, turn); let v = 72; for (let k = 50; k < 100; k++) if (B.barGood(x.b, B.barRun(m, { bar: k, read: [x.b.job.sly] }, x.b.cap))) { v = k; break; } await set(v); await press('[data-main]'); }
    },
    async build(x) { const put = async good => { for (const s of x.b.slots) if (await p.$(`#lcBench [data-opt^="${s.id}:"]`)) await press(`[data-opt="${s.id}:${s.opts.findIndex(o => (o.v === 2) === good)}"]`); }; await put(false); await press('[data-main="check"]'); check((await T('.bn-quote')).length > 10 && /0 of 4/.test(await T('.bn-say')), `${x.id}: each weak choice gets a reply`); await shot(x.id + '-wrong'); await press('[data-main="again"]'); await put(true); await press('[data-main="check"]'); },
    async order(x) { const S = B.BENCH.engagement.sets.find(s => s.id === x.b.ids[0]), good = S.steps.map(q => q[0]); for (const k of good.slice().reverse()) await press(`[data-step="${k}"]`); await press('[data-main="check"]'); check((await T('.bn-seq li.no small')).length > 20, 'engagement: says what a wrong order costs'); await shot(x.id + '-wrong'); await press('[data-main="again"]'); for (const k of good) if (await p.$(`#lcBench [data-step="${k}"]`)) await press(`[data-step="${k}"]`); await press('[data-main="check"]');
      if (!(await bench()).done) { await press('[data-main="again"]'); for (const k of (await bench()).st.seq) await press(`[data-back="${k}"]`); for (const k of good) await press(`[data-step="${k}"]`); await press('[data-main="check"]'); } },
    async pile(x) { await press('[data-main="run"]'); check(/built nothing/.test(await T('.bn-say')), 'simpler: building nothing is answered'); await press('[data-main="again"]'); for (const k of B.bestPile(x.b).ids) await press(`[data-tool="${k}"]`); await press('[data-main="run"]'); },
    async prize(x) { const all = Math.round(x.b.q.n * x.b.q.old / 60); await p.evaluate(v => { const i = document.querySelector('#bnTell'); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }, all); await press('[data-main]'); check(/every hour they spend/.test(await T('.bn-say')), 'prize: claiming every hour is answered'); const w = B.worse(x.b.q); await press(`[data-guess="${w[1].id}"]`); check(/another guess moves it more/.test(await p.evaluate(() => document.querySelector('#lcBench').textContent)), 'prize: a smaller guess is told so'); await press(`[data-guess="${w[0].id}"]`); },
    async trim(x) { for (const l of x.b.lines.filter(q => q.keep)) await press(`[data-line="${l.id}"]`); await press('[data-main="say"]'); check(/You cut:/.test(await T('.bn-say')) && /You kept:/.test(await T('.bn-say')), 'explain: names what was cut and kept'); await shot(x.id + '-wrong'); await press('[data-main="again"]'); for (const l of x.b.lines) await press(`[data-line="${l.id}"]`); await press('[data-main="say"]'); },
  };
  for (const id of Object.keys(B.BENCH)) {
    await p.evaluate(id => window.__round.learn(id), id); const x = await bench(); await shot(id);
    check(x.id === id && !x.done, `${id}: opens on the bench (${x.b.kind})`);
    if (!SOLVE[x.b.kind]) { check(false, `${id}: no player for ${x.b.kind}`); continue; }
    await SOLVE[x.b.kind](x); check((await bench()).done && /What people get wrong/.test(await T('.bn-end')), `${id}: can be finished`); await shot(id + '-done');
    const wide = await p.evaluate(() => { const q = document.querySelector('.rd-sheet .pane'); const over = [...q.querySelectorAll('#lcBench *')].filter(e => e.getBoundingClientRect().right > q.getBoundingClientRect().right + 1); return { scroll: q.scrollWidth - q.clientWidth, over: over.slice(0, 3).map(e => e.className) }; });
    check(wide.scroll <= 1 && !wide.over.length, `${id}: nothing runs off the side ${JSON.stringify(wide)}`);
    await p.evaluate(() => window.__round.learn()); await p.evaluate(id => window.__round.learn(id), id); const y = await bench();
    check(!y.done && !y.b.ids.some(k => x.b.ids.includes(k)), `${id}: the second visit is a different one`);
  }
  // the check asks another question on the next visit, and a miss there doesn't take the pass away
  const ask = () => p.evaluate(() => document.querySelector('#lcCheck p').textContent), pass = () => p.evaluate(() => JSON.parse(localStorage.getItem('fdeg2.learn')).check.plan?.ok);
  await p.evaluate(() => window.__round.learn('plan')); const q1 = await ask(); await p.evaluate(() => { document.querySelector('.lc-opt[data-o="1"]').click(); }); check(await pass(), 'the check is passed');
  await p.evaluate(() => window.__round.learn('plan')); check((await ask()) !== q1, 'the next visit asks another question');
  await p.evaluate(() => document.querySelector('.lc-opt[data-o="0"]').click()); check((await pass()) && /Not quite/.test(await p.evaluate(() => document.querySelector('.lc-why').textContent)), 'a miss there leaves the lesson passed');
  await p.evaluate(() => window.__round.learn()); await shot('list');
  // the room: a station for every lesson, drawn, ticked when done, and pressing one opens its lesson
  const room = await p.evaluate(() => { const c = document.querySelector('.lr canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, seen = new Set(); for (let i = 0; i < d.length; i += 404) seen.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]);
    const s = [...document.querySelectorAll('.lr-spot')], box = s.map(e => e.getBoundingClientRect()), t = s.filter((e, k) => { const r = box[k], h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return h && h.closest('.lr-spot') === e; }).length;
    return { colours: seen.size, n: s.length, ok: s.filter(e => e.classList.contains('ok')).length, reach: t }; });
  check(room.colours > 40 && room.n === 13 && room.ok === 13 && room.reach === 13, `the room has 13 stations, all lit and all within reach ${JSON.stringify(room)}`);
  await p.evaluate(() => document.querySelector('.lr-spot[data-l="design"]').click()); check(/System design/.test(await p.evaluate(() => document.querySelector('.lc-title').textContent)), 'pressing a station opens its lesson'); await p.evaluate(() => window.__round.learn());
  const keep = await p.evaluate(() => ({ pro: JSON.parse(localStorage.getItem('fdeg2.pro') || '{}').hist, drills: JSON.parse(localStorage.getItem('fdeg2.drills') || '{}').hist, did: Object.keys(JSON.parse(localStorage.getItem('fdeg2.learn')).did).length }));
  check(!(keep.pro || []).length && !(keep.drills || []).length && keep.did === Object.keys(B.BENCH).length, 'nothing reaches the record');
  check(!errs.length, `no page errors ${errs.join(' | ')}`); await p.close();
}
await b.close(); console.log(fails ? `\n${fails} failed` : '\nbench in the page: all ok'); process.exit(fails ? 1 : 0);
