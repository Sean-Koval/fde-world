// Profile and team board in the built page, with a stand-in for claude.ai's db and user capabilities (window.claude):
// phone + plain look makes a profile, joins the board, sees teammates ranked, opens a row; desktop + pixel city saves a
// new look and the walking sprite changes. A third page has no window.claude and says the board needs claude.ai.
//   node tests/round/team-ui.mjs   (uses game/dist from the build step)
import puppeteer from 'puppeteer';
import { PHONES, LAPTOP } from '../sizes.mjs';
import { seedFirstLoad } from '../seed.mjs';
import { mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'tests/out'); mkdirSync(OUT, { recursive: true });
const DIST = path.join(ROOT, 'game/dist/index.html');
if (!existsSync(DIST)) { console.error('build first: npm run build'); process.exit(1); }
const URL = pathToFileURL(DIST).href;
const errors = []; let failed = false;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed = true; };
const PHONE = PHONES ? { width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true } : LAPTOP; // the plain list's page
const DESK = { width: 1280, height: 800 };
const HIST = [{ sid: 'fs-onboard-01', name: 'Larchmont Credit Union', tier: 2, date: '2026-12-15', at: Date.UTC(2026, 11, 15), verdict: 'Hire', avg: 3.4,
  fin: {}, weak: {}, af: 0, mode: 'scripted', take: '' }];
const TEAMMATES = {
  u_ana: { v: 1, name: 'Ana', look: { skin: 4, hair: 'afro', hairColor: 'black', outfit: 'hoodie', top: 'plum', bottom: 'black', shoes: 'white', acc: ['glasses'] }, title: 'Senior FDE', tier: 3,
    best: [{ sid: 'fs-dispute-01', name: 'Dispute desk', tier: 3, pts: 87, avg: 3.8, verdict: 'Strong hire', af: false, at: 5 }], dr: { judge: 25, stats: 0, injection: 0, framing: 0 }, qual: 3.8, reachedAt: 5, week: 0, wqual: 0, weekKey: '', n: { rounds: 3, drills: 3 } },
  u_bo: { v: 1, name: '<b>Bo</b>', look: {}, title: 'FDE', tier: 2, best: [], dr: {}, qual: 0, reachedAt: 0, week: 0, weekKey: '', n: { rounds: 0, drills: 0 } },
};

async function openPage(browser, { viewport, settings, storage = {}, label, claude = true }) {
  const page = await browser.newPage();
  await page.setViewport(viewport);
  await page.setRequestInterception(true);
  page.on('request', req => {
    const u = req.url();
    if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')) return req.continue();
    if (u.includes('fonts.g')) return req.respond({ status: 200, contentType: 'text/css', body: '' });
    errors.push(`[${label}] external request ${u}`); return req.abort();
  });
  page.on('console', m => { if (m.type() === 'error') errors.push(`[${label}] ${m.text()}`); });
  page.on('pageerror', e => errors.push(`[${label}] pageerror ${e.message}`));
  const unseed = await seedFirstLoad(page, (settings, storage) => {
    try { localStorage.clear(); } catch (e) { /* ignore */ }
    localStorage.setItem('fdeg2.settings', JSON.stringify(settings));
    for (const [k, v] of Object.entries(storage)) localStorage.setItem(k, JSON.stringify(v));
  }, settings, storage);
  await page.evaluateOnNewDocument((mates, withClaude) => {
    if (!withClaude) return;
    const docs = new Map(Object.entries(mates)); const subs = new Set(); window.__docs = docs;
    const snap = () => ({ docs: [...docs].map(([id, d]) => ({ id, exists: true, data: () => JSON.parse(JSON.stringify(d)) })), metadata: { fromCache: false } });
    const emit = () => subs.forEach(f => f(snap()));
    const db = { collection: () => ({ onSnapshot(f) { subs.add(f); setTimeout(() => f(snap()), 30); return () => subs.delete(f); } }),
      doc: p => { const id = p.split('/')[1]; return { set: async v => { if (id !== 'u_me') throw Object.assign(new Error('no'), { code: 'invalid_argument' }); docs.set(id, v); emit(); }, delete: async () => { docs.delete(id); emit(); } }; } };
    const user = { id: async () => 'u_me', can: async () => true, profiles: async ids => Object.fromEntries(ids.map(i => [i, { name: i === 'u_me' ? 'Sean K' : i === 'u_ana' ? 'Ana R' : 'Bo T' }])) };
    window.claude = { use: async n => (n === 'db' ? db : n === 'user' ? user : null) };
  }, TEAMMATES, claude);
  await page.goto(URL, { waitUntil: 'load' }); await unseed();
  await sleep(700);
  return page;
}
const click = async (page, sel) => { await page.waitForSelector(sel, { timeout: 4000 }); await page.$eval(sel, el => el.click()); await sleep(150); };
const count = (page, sel) => page.$$eval(sel, els => els.length);
const text = (page, sel) => page.$eval(sel, el => el.textContent).catch(() => '');

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--allow-file-access-from-files'] });
try {
  /* phone, plain look */
  const page = await openPage(browser, { viewport: PHONE, label: 'team-calm', settings: { look: 'calm', mode: 'scripted', fast: true, sound: false },
    storage: { 'fdeg2.pro': { tier: 2, hist: HIST, seen: true, up: [], down: 0 } } });
  await click(page, '#goTeam');
  check((await text(page, '[data-crtab].on')) === 'Team', 'plain list opens the team board');
  check((await text(page, '.cr-card.sug')).includes('Make your FDE'), 'no profile yet: invites you to make one');
  check(await count(page, '.tm-row') === 2, 'teammates listed before you join');
  check(!(await page.$('.tm-row b b')), 'names are shown as text, not markup');
  await click(page, '[data-crgo="profile"]');
  check(!!(await page.$('#tmStage canvas')) && !!(await page.$('#tmPor')), 'profile maker shows sprite and portrait');
  const por0 = await page.$eval('#tmPor', el => el.src);
  await click(page, '[data-pick="hair"][data-v="bob"]'); await click(page, '[data-pick="top"][data-v="navy"]'); await click(page, '[data-acc="glasses"]');
  check((await page.$eval('#tmPor', el => el.src)) !== por0, 'changing parts redraws the portrait');
  await click(page, '#tmSave');
  check((await text(page, '#tmMsg')).includes('name'), 'saving without a name asks for one');
  await page.type('#tmName', 'Sean');
  await page.screenshot({ path: path.join(OUT, 'round-team-profile.png') });
  await click(page, '#tmSave'); await sleep(300);
  check((await text(page, '[data-crtab].on')) === 'Team', 'first save goes to the board');
  const mine = await page.evaluate(() => window.__docs.get('u_me'));
  check(!!mine && mine.name === 'Sean' && mine.best.length === 1 && mine.best[0].pts > 0, 'your row was written with your best round');
  check(await count(page, '.tm-row') === 3 && (await text(page, '.tm-row.me')).includes('Sean'), 'you appear on the board');
  check((await text(page, '.tm-row:first-of-type')).includes('Ana'), 'higher points rank first');
  check((await text(page, '.tm-row.me')).includes('Sean K'), 'account name shown under a chosen name that differs');
  check(/points behind Ana/.test(await text(page, '#crBody')) && await count(page, '.tm-gain') === 3, 'and the page says how far the next one is and what would close it');
  await page.screenshot({ path: path.join(OUT, 'round-team-climb.png') });
  await click(page, '.tm-row.me'); check(await count(page, '.tm-det .tm-dl') >= 2, 'a row opens to show best rounds and drills');
  await click(page, '[data-tmmode="week"]'); check((await text(page, '[data-tmmode].on')) === 'This week', 'this-week view');
  await click(page, '[data-tmmode="all"]');
  await page.$eval('.tm-how', d => { d.open = true; });
  await page.screenshot({ path: path.join(OUT, 'round-team-board.png'), fullPage: true });
  const sw = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  check(sw, 'phone: board does not scroll sideways');
  // opting out takes the row down
  await click(page, '[data-crtab="profile"]');
  await page.$eval('#tmBoard', el => { el.checked = false; el.dispatchEvent(new Event('change')); });
  await click(page, '#tmSave'); await sleep(300);
  check(!(await page.evaluate(() => window.__docs.has('u_me'))), 'switching the board off removes your row');
  await page.close();

  /* desktop, pixel city: new look changes the walking sprite */
  const p2 = await openPage(browser, { viewport: DESK, label: 'team-pixel', settings: { look: 'pixel', mode: 'scripted', fast: true, sound: false },
    storage: { 'fdeg2.profile': { v: 1, name: 'Sean', look: { skin: 1, hair: 'bun', hairColor: 'auburn', outfit: 'sweater', top: 'mustard', bottom: 'khaki', shoes: 'white', acc: [] }, board: true } } });
  await sleep(800);
  const k0 = await p2.evaluate(() => window.__world.city && window.__world.city.pkey);
  check(/^ppl_player_/.test(k0 || ''), 'city player uses the profile look');
  await p2.evaluate(() => window.__world.hud.gameMenu.open()); await sleep(200);
  await click(p2, '#hud .gm-item[data-a="character"]');
  await click(p2, '[data-pick="outfit"][data-v="hoodie"]'); await click(p2, '#tmSave'); await sleep(300);
  const k1 = await p2.evaluate(() => window.__world.city && window.__world.city.pkey);
  check(k1 && k1 !== k0, 'saving a new look swaps the walking sprite');
  await click(p2, '[data-crtab="team"]'); await sleep(200);
  check((await text(p2, '.tm-row.me')).includes('Sean'), 'pixel look: board shows you');
  await p2.screenshot({ path: path.join(OUT, 'round-team-desktop.png') });
  await p2.close();

  /* no claude.ai: board explains itself, profile still works */
  const p3 = await openPage(browser, { viewport: PHONE, label: 'team-offline', claude: false, settings: { look: 'calm', mode: 'scripted', fast: true, sound: false } });
  await click(p3, '#goTeam'); await sleep(300);
  check((await text(p3, '.tm-note')).includes('claude.ai'), 'outside claude.ai the board says where it works');
  await p3.close();
} catch (e) { failed = true; console.error(e); }
await browser.close();
const real = errors.filter(e => !/favicon/.test(e));
real.forEach(e => console.error('console:', e));
if (real.length) failed = true;
console.log(failed ? 'team ui: FAILED' : 'team ui: ok');
process.exit(failed ? 1 : 0);
