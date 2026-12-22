// Every window outside a round, on a desktop, a phone, a small phone and a phone on its side: it fits, it is centered,
// its words can be read, its buttons have names and are big enough to tap, focus stays inside, and Close, Escape and a
// tap outside all work.
//   node tests/round/windows.mjs [--no-build] [--sizes=desk,phone,small,side] [--only=yard,...] [--out=dir] [--list]
// --list prints every finding instead of the first few; --out saves a picture of each window.
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { serveFile } from '../serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=')[1];
const has = k => process.argv.includes(`--${k}`);
if (!has('no-build')) execSync('npx vite build game --logLevel warn', { cwd: ROOT, stdio: 'inherit' });
const OUT = arg('out', '') && path.resolve(ROOT, arg('out', '')), ONLY = arg('only', '').split(',').filter(Boolean);
if (OUT) mkdirSync(OUT, { recursive: true });
const srv = await serveFile(path.join(ROOT, 'game/dist/index.html'));
const SIZES = { desk: { width: 1280, height: 800 }, phone: { width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, small: { width: 360, height: 640, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, side: { width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const day = n => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
const HIST = [['fs-onboard-01', 3.4, 'Hire'], ['rt-returns-01', 2.6, 'Lean no'], ['hc-refill-01', 3.8, 'Strong hire']].map(([sid, avg, verdict], i) => ({ sid, avg, verdict, date: day(6 - i * 2), scores: {}, weak: { discovery: 3, constraint: 3.6, judge: 2, injection: 3.6 }, af: 0 }));
const bus = (ev, p) => [([e, q]) => window.__bus.emit(e, q), [ev, p]];
const click = (ev, p, sel) => [([e, q, s]) => { window.__bus.emit(e, q); document.querySelector(s)?.click(); }, [ev, p, sel]];
const VIEWS = {
  menu: [() => window.__world.hud.gameMenu.open()], citymap: [() => window.__world.hud.gameMenu.openMap(true)],
  settings: bus('hud:menu', { back: true }),
  ...Object.fromEntries(['overview', 'profile', 'wardrobe', 'team', 'skills', 'systems', 'history', 'drills', 'save'].map(t => [`career-${t}`, bus('hud:career', { tab: t, back: true })])),
  'career-debrief': click('hud:career', { tab: 'history' }, '[data-h="2"]'), 'career-question': click('hud:career', { tab: 'drills' }, '[data-drill="judge"]'),
  learn: bus('hud:learn', { back: true }), lesson: click('hud:learn', {}, '[data-l]'), worldmap: bus('hud:worldmap', { back: true }),
  yard: bus('hud:yard', {}), 'yard-wire': bus('hud:yard', { game: 'wire' }), 'yard-logs': bus('hud:yard', { game: 'logs' }),
  docks: bus('hud:docks', {}), 'docks-jobs': bus('hud:docks', { view: 'jobs' }), 'docks-load': [() => { window.__bus.emit('hud:docks', { view: 'jobs' }); [...document.querySelectorAll('#round .pane button')].find(b => /^Load/.test(b.textContent) && !b.disabled)?.click(); }], 'docks-drill': bus('hud:docks', { view: 'drill' }),
  works: bus('hud:works', {}), 'works-draft': click('hud:works', {}, '[data-brief], [data-b]'), 'works-breaks': bus('hud:works', { game: 'breaks' }), 'works-napkin': bus('hud:works', { game: 'napkin' }),
  tower: bus('hud:tower', {}), 'tower-lift': bus('hud:tower', { lift: 1 }), 'tower-floor': bus('hud:tower', { floor: 1 }), 'tower-sort': bus('hud:tower', { sort: 3 }), notebook: bus('hud:notes', {}),
};
const results = []; let failed = 0;
const check = (ok, what, more) => { if (!ok) failed++; results.push(`${ok ? 'ok  ' : 'FAIL'} ${what}${!ok && more ? ` (${more})` : ''}`); };

// runs in the page: everything wrong with the window that is open
function look() {
  const win = document.querySelector('#round .rd-sheet .pane, #hud .gm-win, .gm-pane') || [...document.querySelectorAll('#hud [role="dialog"]')].find(e => e.getBoundingClientRect().width);
  if (!win) return null;
  const W = innerWidth, H = innerHeight, box = win.getBoundingClientRect(), touch = matchMedia('(pointer: coarse)').matches || W < 600;
  const say = e => (e.getAttribute('aria-label') || e.textContent || e.className || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 36);
  const shown = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && +s.opacity > .05 && e.checkVisibility?.({ checkOpacity: true }) !== false; };
  const rgb = c => { const m = c.match(/[\d.]+/g); if (!m) return [0, 0, 0, 0]; const v = m.map(Number); return /^color\(srgb/.test(c) ? [v[0] * 255, v[1] * 255, v[2] * 255, v[3] ?? 1] : [v[0], v[1], v[2], v[3] ?? 1]; };
  const over = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const lum = c => { const [r, g, b] = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  // the colour behind an element; null when a picture is in the way and the colour can't be known
  const behind = e => { const stack = []; for (let n = e; n; n = n.parentElement) { const s = getComputedStyle(n); let c = rgb(s.backgroundColor); if (c[3] < .98 && /gradient/.test(s.backgroundImage)) { const g = (s.backgroundImage.match(/rgba?\([^)]*\)/g) || []).map(rgb).filter(x => x[3] > .9); if (g.length) c = [0, 1, 2].map(i => g.reduce((t, x) => t + x[i], 0) / g.length).concat(1); } // wood, sky: the middle of its colours
     if (c[3] > 0) stack.push(c); if (c[3] >= .98) break; if (/url\(/.test(s.backgroundImage)) return null; } return stack.reverse().reduce((a, c) => over(c, a), [20, 21, 40, 1]); };
  const out = { dim: [], tiny: [], small: [], wide: [], cut: [], noname: [], typed: [] };
  for (const e of win.querySelectorAll('*')) {
    if (e.closest('svg') || !shown(e)) continue;
    const r = e.getBoundingClientRect(), s = getComputedStyle(e), own = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    const pans = (() => { for (let n = e.parentElement; n && n !== win; n = n.parentElement) if (/auto|scroll/.test(getComputedStyle(n).overflowX) && n.scrollWidth > n.clientWidth + 1) return true; return false; })();
    if (!pans && (r.right > Math.min(W, box.right) + 2 || r.left < Math.max(0, box.left) - 2)) out.wide.push(say(e));
    if (own) {
      const size = parseFloat(s.fontSize), bold = +s.fontWeight >= 600;
      if (size < 11.5) out.tiny.push(`${say(e)} ${size}px`);
      if (e.scrollWidth > e.clientWidth + 2 && s.overflowX === 'hidden' && s.display !== 'inline') out.cut.push(say(e));
      const back = behind(e), off = e.closest('[disabled], [aria-disabled="true"], .locked, [aria-hidden="true"]');
      if (back && !off) {
        let al = 1; for (let n = e; n && n !== win; n = n.parentElement) al *= +getComputedStyle(n).opacity;
        const c = rgb(s.color); c[3] *= al; const k = ratio(over(c, back), back);
        if (k < (size >= 24 || (bold && size >= 18.6) ? 3 : 4.5)) out.dim.push(`${say(e)} ${k.toFixed(1)}`);
      }
      const t = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('');
      if (/[\u{1F300}-\u{1FAFF}\u2190-\u21FF\u2600-\u27BF\u25A0-\u25FF]/u.test(t)) out.typed.push(say(e));
    }
    if (e.matches('button, a[href], input:not([type=hidden]), select, textarea, [role="button"], [role="tab"]')) {
      if (touch && (r.height < 36 || r.width < 32) && !e.matches('input[type=checkbox], input[type=radio], input[type=range]')) out.small.push(`${say(e)} ${Math.round(r.width)}x${Math.round(r.height)}`);
      const name = e.getAttribute('aria-label') || e.getAttribute('title') || e.textContent.trim() || (e.id && document.querySelector(`label[for="${e.id}"]`)?.textContent) || e.closest('label')?.textContent || e.getAttribute('placeholder') || e.getAttribute('aria-labelledby');
      if (!name) out.noname.push(e.id || e.className || e.tagName);
    }
  }
  const x = win.querySelector('#shX, [data-close], .gm-x, [aria-label="Close"]'), xr = x && x.getBoundingClientRect();
  return { ...out, fits: box.left >= -1 && box.right <= W + 1 && box.top >= -1 && box.bottom <= H + 1, mid: Math.abs((box.left + box.right) / 2 - W / 2) < 3, side: win.scrollWidth > win.clientWidth + 1,
    close: !!xr && xr.width > 0 && xr.top >= 0 && xr.bottom <= H && xr.right <= W + 1 && xr.left > W / 2, focus: win.contains(document.activeElement) || win === document.activeElement, box: [box.left, box.top, box.width, box.height].map(Math.round) };
}
const isOpen = () => { const s = document.querySelector('#round .rd-sheet .pane'); if (s) return true; return !!window.__world.hud.gameMenu.isOpen || [...document.querySelectorAll('#hud [role="dialog"]')].some(e => e.getBoundingClientRect().width && getComputedStyle(e).visibility !== 'hidden'); };

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
await Promise.all(arg('sizes', 'desk,phone,small,side').split(',').map(async size => {
  const page = await (await browser.createBrowserContext()).newPage(); await page.setViewport(SIZES[size]);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluateOnNewDocument(h => {
    if (sessionStorage.getItem('__init')) return; sessionStorage.setItem('__init', '1'); localStorage.clear();
    localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted' })); localStorage.setItem('fdeg2.pro', JSON.stringify({ tier: 3, up: [1], hist: h, seen: true })); localStorage.setItem('fdeg2.guide', JSON.stringify('no'));
  }, HIST);
  await page.goto(srv.url, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__world?.hud && window.__world.city?.player && window.__world.mode === 'city', { timeout: 90000 }); await sleep(1200);
  await page.evaluate(() => { window.__world.city.scene?.pause?.(); }); // the city stands still: it is not what is looked at here
  const shut = () => page.evaluate(() => { window.__round.closeSheet?.(); window.__world.hud.gameMenu.close(); });
  let n = 0;
  for (const [name, [fn, a]] of Object.entries(VIEWS)) {
    n++; if (ONLY.length && !ONLY.some(o => name.startsWith(o))) continue;
    await shut(); await page.evaluate(fn, a); await sleep(120);
    await page.evaluate(async () => { const e = document.querySelector('#round .rd-sheet') || document.querySelector('#hud'); await Promise.race([Promise.all(e.getAnimations({ subtree: true }).filter(x => x.effect.getTiming().iterations !== Infinity).map(x => x.finished.catch(() => {}))), new Promise(r => setTimeout(r, 1500))]); });
    const v = await page.evaluate(look), at = `${size} ${name}`;
    if (OUT) await page.screenshot({ path: path.join(OUT, `${size}-${String(n).padStart(2, '0')}-${name}.png`) });
    if (!v) { check(false, `${at}: opens`); continue; }
    const list = (l, k = 4) => { const u = [...new Set(l)]; return (has('list') ? u : u.slice(0, k)).join(' | ') + (!has('list') && u.length > k ? ` and ${u.length - k} more` : ''); };
    check(v.fits && v.mid && !v.side && !v.wide.length, `${at}: fits and is centered`, `box ${v.box}; ${v.side ? 'scrolls sideways; ' : ''}${list(v.wide)}`);
    check(v.close, `${at}: Close is top right`); check(v.focus, `${at}: focus is inside`);
    check(!v.dim.length, `${at}: words stand out`, list(v.dim)); check(!v.tiny.length, `${at}: no tiny words`, list(v.tiny));
    check(!v.small.length, `${at}: buttons are big enough to tap`, list(v.small)); check(!v.noname.length, `${at}: every control has a name`, list(v.noname)); check(!v.typed.length, `${at}: no typed symbols`, list(v.typed));
    if (v.cut.length && has('list')) results.push(`note ${at}: cut short: ${list(v.cut)}`);
    // Tab never leaves the window
    if (size === 'desk') { let kept = true; for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); } for (let i = 0; i < 9; i++) { await page.keyboard.down('Shift'); await page.keyboard.press('Tab'); await page.keyboard.up('Shift'); } kept = await page.evaluate(() => !!document.activeElement.closest('#round .rd-sheet, #hud [role="dialog"], .gm')); check(kept, `${at}: Tab stays inside`); }
    await page.evaluate(() => document.activeElement?.blur?.()); await page.keyboard.press('Escape'); await sleep(60);
    let open = await page.evaluate(isOpen); if (open && name === 'citymap') { await page.keyboard.press('Escape'); await sleep(60); open = await page.evaluate(isOpen); } // the map steps back to the menu it came from
    check(!open, `${at}: Escape closes it`);
    if (size === 'desk') { await shut(); await page.evaluate(fn, a); await sleep(120); await page.mouse.click(6, 420); await sleep(60); check(!(await page.evaluate(isOpen)), `${at}: a click outside closes it`); }
  }
  check(!errs.length, `${size}: no page errors`, errs.slice(0, 3).join(' | ')); await page.close();
}));
await browser.close(); srv.close?.();
const order = { FAIL: 0, note: 1, 'ok  ': 2 }; results.sort((x, y) => order[x.slice(0, 4)] - order[y.slice(0, 4)]).forEach(l => console.log(l));
process.exit(failed ? 1 : 0);
