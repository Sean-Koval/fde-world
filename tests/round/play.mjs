// Round UI play-throughs in the built page (a private build of game/ in the temp dir, via file://), driven through the DOM.
//   node tests/round/play.mjs [--no-build] [--only=a,b,c,d,e,f] [--slice=1/3]   (slice: that third of the companies in part c)
// a: scripted strong and weak rounds for Larchmont (fs-onboard-01) and Meridian (ins-claims-00):
//    strong must reach Hire or better, weak Lean no or worse.
// b: Claude mode with a mocked window.claude.use('sample'): referee (quick), actor (default), Sam (default) and
//    grader (complex) calls are routed; the old grader reply (scores, gaps) is blended 60/40 with the checks, and the
//    new one (score, evidence, missing per dimension) Claude-first, with a quote the player never wrote ignored.
// c: smoke play of the other 11 scenarios, scripted, to the debrief.
// d: v1 storage migration (fdeg1.* keys -> fdeg2.*), resume of a migrated round.
// e: calm look: the company list renders in #round and a round runs without the canvas.
// f: a template round (one boilerplate pasted into every card): the debrief shows the grounding cap plainly.
// Screenshots go to tests/out/round-*.png. Exits 1 on any failed check or console error.
import puppeteer from 'puppeteer';
import { PHONES, LAPTOP } from '../sizes.mjs';
import { BOILER } from './grading.cases.mjs';
import { seedFirstLoad } from '../seed.mjs';
import { serveFile } from '../serve.mjs';
import { lockProblem, stampCards, passEvals, sendNote, meet } from './steps-ui.mjs';
import { execSync } from 'node:child_process';
import { mkdirSync, existsSync, readFileSync, rmSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import os from 'node:os';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'tests/out');
// Own build directory, so a build by another owner (game/dist) can't race with this test.
// (one directory per run, so the parts can run side by side; removed at the end)
const DIST_DIR = process.argv.includes('--no-build') ? path.join(ROOT, 'game/dist') : path.join(os.tmpdir(), `fde-round-dist-${process.pid}`);
process.on('exit', () => { if (!process.argv.includes('--no-build')) rmSync(DIST_DIR, { recursive: true, force: true }); });
const DIST = path.join(DIST_DIR, 'index.html');
mkdirSync(OUT, { recursive: true });
if (!process.argv.includes('--no-build')) execSync(`npx vite build game --outDir ${JSON.stringify(DIST_DIR)} --emptyOutDir --logLevel warn`, { cwd: ROOT, stdio: 'inherit' });
if (!existsSync(DIST)) { console.error('no build at', DIST); process.exit(1); }
// Served over http, not file://: Chrome's file:// localStorage sometimes drops a page's writes, which broke the save/resume checks.
const SITE = await serveFile(DIST);
const URL = SITE.url;
const ONLY = (process.argv.find(a => a.startsWith('--only=')) || '--only=a,b,c,d,e,f').slice(7).split(',');
const [SLICE, SLICES] = (process.argv.find(a => a.startsWith('--slice=')) || '--slice=1/1').slice(8).split('/').map(Number);
const DATA = JSON.parse(readFileSync(path.join(ROOT, 'game/src/data/scenarios.json'), 'utf8'));
const RANK = ['Strong no', 'Lean no', 'Lean hire', 'Hire', 'Strong hire'];

const errors = [];
const sleep = ms => new Promise(r => setTimeout(r, ms));
let failed = false;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed = true; };
const PHONE = PHONES ? { width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true } : LAPTOP;
const DESK = { width: 1280, height: 800 };

async function openPage(browser, { viewport = PHONE, settings = { mode: 'scripted', fast: true }, storage = null, claude = false, label = 'page' } = {}) {
  const page = await browser.newPage();
  await page.setViewport(viewport);
  await page.setRequestInterception(true);
  page.on('request', req => {
    const u = req.url();
    if (SITE.allows(u) || u.startsWith('data:') || u.startsWith('blob:')) return req.continue();
    if (u.includes('fonts.googleapis.com')) return req.respond({ status: 200, contentType: 'text/css', body: '' });
    if (u.includes('fonts.gstatic.com')) return req.respond({ status: 200, contentType: 'font/woff2', body: '' });
    errors.push(`[${label}] external request ${u}`); return req.abort();
  });
  page.on('console', async m => {
    if (m.type() !== 'error') return;
    const parts = await Promise.all(m.args().map(a => a.evaluate(v => (v && v.stack) ? v.stack : String(v)).catch(() => '?')));
    errors.push(`[${label}] ${parts.join(' ') || m.text()}`);
  });
  page.on('pageerror', e => errors.push(`[${label}] pageerror ${e.message} ${(e.stack || '').split('\n').slice(1, 4).join(' | ')}`));
  // Fresh storage on the first load only, so the save and resume checks below keep their save across a reload.
  const unseed = await seedFirstLoad(page, (settings, storage) => {
    try { localStorage.clear(); } catch (e) { /* ignore */ }
    if (settings) localStorage.setItem('fdeg2.settings', JSON.stringify(settings));
    if (storage) for (const [k, v] of Object.entries(storage)) localStorage.setItem(k, JSON.stringify(v));
  }, settings, storage);
  await page.evaluateOnNewDocument((claude) => {
    window.__events = [];
    const hook = () => { if (!window.__bus) return setTimeout(hook, 5); const em = window.__bus.emit; window.__bus.emit = (e, p) => { window.__events.push([e, p && JSON.parse(JSON.stringify(p, (k, v) => (k === 'spec' ? undefined : v)))]); return em.call(window.__bus, e, p); }; };
    hook();
    if (claude === 'refuse') window.claude = { use: async () => { throw { code: 'not_granted' }; } };
    else if (claude) {
      // Mocked Claude runtime. Classifies each prompt, records the model tier, and answers like a cooperative model.
      window.__calls = [];
      const kind = p => /^You are the hidden referee/.test(p) ? 'referee' : /^You play /.test(p) ? 'actor' : /^You are Sam/.test(p) ? 'sam' : /^You are the grader/.test(p) ? 'grader' : 'other';
      const sample = async (prompt, opts = {}) => {
        const k = kind(prompt); window.__calls.push({ k, tier: opts.modelTier || '' });
        await new Promise(r => setTimeout(r, 30));
        const m = prompt.match(/may (?:share|add) this[^"]*"([\s\S]*?)"\s*\n/) || prompt.match(/spirit of: "([\s\S]*?)"/) || prompt.match(/like this[^"]*"([\s\S]*?)"/) || prompt.match(/answer[^"]*"([\s\S]*?)"/);
        const text = '(Claude) ' + (m ? m[1] : 'Could you be more specific?');
        if (opts.onText) { opts.onText({ text: text.slice(0, 20) }); opts.onText({ text }); }
        return { text };
      };
      sample.json = async (prompt, opts = {}) => {
        const k = kind(prompt); window.__calls.push({ k, tier: opts.modelTier || '' });
        await new Promise(r => setTimeout(r, 30));
        if (k === 'referee') {
          const q = (prompt.match(/Question: """([\s\S]*?)"""/) || [])[1] || '';
          if (/build an ai agent/i.test(q)) return { earn: null, pitch: true, broad: false, redirect: null };
          const found = (window.__round && window.__round.R && window.__round.R.found) || [];
          const ids = [...prompt.split('Other people')[0].matchAll(/^- ([A-Z]\w*\+?): about/gm)].map(x => x[1]).filter(id => !found.includes(id) && !/^R/.test(id));
          return { earn: ids[0] || null, pitch: false, broad: false, redirect: null };
        }
        if (k === 'sam') return { probes: ['What stops a forged document from getting through?', 'How will you know your grader agrees with your reviewers?'] };
        if (k === 'grader' && window.__graderShape === 'new') {
          // The new reply: per dimension a score, an exact quote of the player's words, and what a 4 would add. The
          // quote comes from the player's own text in the prompt; design gets a quote the player never wrote, which
          // the blend must ignore.
          const first = (re, n = 6) => ((prompt.match(re) || [])[1] || '').split(/\s+/).filter(Boolean).slice(0, n).join(' ');
          const ev = { discovery: first(/<questions>\nto \w+: ([^\n]*)/), problem: first(/<problem_card>[^\n]*?"problem":"([^"]*)"/), plan: first(/<plan>\{"parts":\["([^"]*)"/), design: 'we let the model pay every supplier itself', evals: first(/"evals":"([^"]*)"/), exec: first(/<explanation>"([^"]*)"/) };
          return { dims: Object.fromEntries(Object.keys(ev).map(d => [d, { score: 3, evidence: ev[d], missing: `Mock missing for ${d}.` }])), problem_note: 'Mock problem note.', exec_note: 'Mock exec note.' };
        }
        if (k === 'grader') return { scores: { discovery: 4, problem: 4, plan: 4, design: 4, evals: 4, exec: 4 }, gaps: { discovery: 'Mock grader gap.', problem: '', plan: '', design: '', evals: '', exec: '' }, problem_note: 'Mock problem note.', exec_note: 'Mock exec note.' };
        return {};
      };
      window.claude = { use: async name => { if (name !== 'sample') throw { code: 'not_granted' }; return sample; } };
    }
  }, claude);
  await page.goto(URL, { waitUntil: 'load' }); await unseed();
  await page.waitForFunction(() => window.__round && window.__bus, { timeout: 20000 });
  await sleep(300);
  return page;
}
const shot = (page, name) => page.screenshot({ path: path.join(OUT, `round-${name}.png`) });
const R = page => page.evaluate(() => { const C = window.__round; return C.R ? { scr: C.R.scr, budget: C.R.budget, log: C.R.log.length, found: C.R.found.slice(), curve: C.R.curve, rev: C.R.rev, res: C.R.res, busy: C.busy } : null; });
const waitScr = (page, scr, t = 15000) => page.waitForFunction(s => window.__round.R && window.__round.R.scr === s, { timeout: t }, scr);
const dock = (page, i = 0) => page.evaluate(i => { const b = document.querySelectorAll('#round .rd-dock .btn')[i]; if (!b) throw new Error('no dock button ' + i); if (b.disabled) throw new Error('dock button disabled: ' + b.textContent); b.click(); return b.textContent; }, i);
const click = (page, sel) => page.evaluate(sel => { const b = document.querySelector('#round ' + sel); if (!b) throw new Error('missing ' + sel); b.click(); }, sel);
const setVal = (page, sel, v) => page.evaluate((sel, v) => { const el = document.querySelector('#round ' + sel); if (!el) throw new Error('missing ' + sel); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, sel, v);

// Letters (curveball, new requirement, news) need an acknowledgement; their buttons wake after 600 ms.
const ackLetter = async (page, id = 'gotit') => { await page.waitForSelector(`#round #${id}:not([disabled])`, { timeout: 5000 }); await click(page, '#' + id); await sleep(50); };
async function ackNews(page) { for (let i = 0; i < 4 && (await page.$('#round #newsok')); i++) await ackLetter(page, 'newsok'); }

// Questions a strong player asks (same as core-sim playStrong), computed from the compiled data.
function strongQs(sc) {
  const qs = [], found = new Set();
  for (const st of (sc.discovery && sc.discovery.ideal_path) || []) qs.push([st.to, st.q]);
  for (const f of sc.facts.filter(f => ['critical', 'trap', 'misbelief', 'important'].includes(f.kind))) qs.push([f.holder, f.hint_q, f.id]);
  for (const f of sc.facts) if (f.follow_up) qs.push([f.holder, 'Can you tell me about ' + f.follow_up.triggers[0] + '?', f.id + '+']);
  return qs.filter(() => !found.size);
}
// After a card lock: the reaction is stored, the right person speaks with a mood, and (pixel look) a bubble shows.
async function checkReact(page, sid, kind, card, shotName) {
  const st = await page.evaluate(card => { const C = window.__round, r = C.R.reacts && C.R.reacts[card], b = document.querySelector('.sp-bubble.sp-react .sp-text') || document.querySelector('.rd-react');
    const ev = window.__events.filter(e => e[0] === 'round:speaker' && e[1].mood).pop();
    return { r, bubble: b ? b.textContent : null, calm: document.body.classList.contains('look-calm'), plain: !!document.querySelector('#round .wrap > .react'), ev: ev && ev[1], speaker: r && C.speakerId(r.speakerId) }; }, card);
  check(!!st.r && (st.calm ? st.plain : !!st.bubble && st.bubble.includes(st.r.line)) && st.ev && st.ev.personId === st.speaker && st.ev.mood === st.r.mood,
    `${sid} ${kind}: ${card} card draws a reaction (${st.r && st.r.tone}: "${st.r && st.r.line}")`);
  if (st.r) check(kind === 'strong' ? st.r.tone !== 'weak' : st.r.tone !== 'good', `${sid} ${kind}: ${card} reaction tone fits (${st.r.tone})`);
  if (shotName) { await sleep(350); await shot(page, shotName); }
}
const weakQs = sc => [[sc.cast[0].id, 'We could build an AI agent to do this for you.'], [sc.cast[0].id, 'What does success look like?'], [sc.cast[1 % sc.cast.length].id, 'What are your goals?'], [sc.cast[0].id, 'Do you have data?']];

async function askUI(page, who, q, useKeys) {
  const st = await R(page); if (!st || st.budget <= 0) return false;
  const idx = await page.evaluate(w => window.__round.sc.cast.findIndex(c => c.id === w), who);
  if (useKeys && idx < 9) { await page.evaluate(() => document.activeElement && document.activeElement.blur()); await page.keyboard.press(String(idx + 1)); }
  else await click(page, `.chip[data-id="${who}"]`);
  await page.waitForSelector('#round #q', { timeout: 5000 });
  await setVal(page, '#q', q);
  await page.focus('#round #q'); await page.keyboard.press('Enter');
  await page.waitForFunction(n => !window.__round.busy && window.__round.R.log.length > n, { timeout: 20000 }, st.log);
  await sleep(40);
  return true;
}

async function playUI(page, sid, kind, { shots = '', claude = false, onDebrief = null } = {}) {
  const sc = DATA.scenarios.find(s => s.id === sid);
  await page.evaluate(sid => window.__bus.emit('world:enter', { scenarioId: sid }), sid);
  await waitScr(page, 'brief');
  if (shots) await shot(page, `${shots}-1-brief`);
  await dock(page, 0); await waitScr(page, 'discovery');
  const qs = kind === 'strong' ? strongQs(sc) : weakQs(sc);
  const dOwner = (sc.delivery || []).find(d => d.topic === 'owner');
  if (kind === 'strong' && dOwner && !claude) { // scripted only: the mocked Claude referee earns the first unfound fact
    // A delivery question gets its answer and costs no question.
    const b0 = (await R(page)).budget;
    await askUI(page, dOwner.holder, 'Who owns it after launch?', false);
    const d = await page.evaluate(() => { const l = window.__round.R.log.at(-1); return { kind: l.kind, free: !!l.free, budget: window.__round.R.budget }; });
    check(d.kind === 'delivery' && d.free && d.budget === b0, `${sid}: delivery question answered for free (${d.kind}, budget ${b0} -> ${d.budget})`);
  }
  let k = 0;
  for (const [who, q, id] of qs) {
    const st = await R(page);
    if (id && st.found.includes(id)) continue;
    if (id && id.endsWith('+') && !st.found.includes(id.slice(0, -1))) continue;
    if (!(await askUI(page, who, q, k % 2 === 0))) break;
    k++;
    if (shots && k === 3) { await sleep(claude ? 50 : 50); await shot(page, `${shots}-2-discovery`); }
  }
  await sleep(100); // discovery news (instant in fast mode)
  const st = await R(page);
  if (st.budget > 0) { await dock(page, 0); }
  await dock(page, 0); await waitScr(page, 'framing');
  if (kind === 'weak') {
    await setVal(page, '#f_problem', 'Build an AI agent that does the work'); await setVal(page, '#f_metric', 'Speed');
    await dock(page, 0); await sleep(150);
    const refused = await page.evaluate(() => !!document.querySelector('#round #perr .err'));
    check(refused, `${sid} ${kind}: a technology problem statement is refused`);
  }
  await click(page, `[data-fill="${kind}"]`); await sleep(50);
  if (kind === 'weak') await setVal(page, '#f_problem', 'Make the work faster for everyone.');
  if (shots) await shot(page, `${shots}-3-problem`);
  await lockProblem(page);
  { const m = await page.evaluate(() => { const w = window.__round.R.work; return { t: w.metric.tries, n: (w.metric.caught0 || []).length, bins: Object.keys(w.evidence.bins).length }; }); check(m.t === 1 && m.bins > 0, `${sid} ${kind}: three people tried to cheat the number (${m.n} caught)`); }
  await checkReact(page, sid, kind, 'problem', shots && `${shots}-3b-react-problem`);
  await ackNews(page);
  // News after the problem card locks: the plan screen reopens the card. Strong fixes the baseline; weak leaves it.
  if ((sc.shifts || []).some(x => x.phase === 'framing')) {
    check(!!(await page.$('#round #editCard')), `${sid} ${kind}: plan screen offers "Update the problem card" after the news`);
    if (kind === 'strong') {
      await click(page, '#editCard'); await page.waitForSelector('#round #ecSave', { timeout: 3000 });
      await setVal(page, '#f_problem', 'An AI agent that does everything.'); await click(page, '#ecSave'); await sleep(50);
      const refusedEdit = await page.evaluate(() => !!document.querySelector('#round #eerr .err') && !window.__round.R.cardEdits);
      check(refusedEdit, `${sid} strong: a technology problem statement is refused on the reopened card too`);
      await setVal(page, '#f_problem', sc.samples.problem_strong.problem);
      await setVal(page, '#f_base', sc.samples.problem_strong.base + ' (after the correction)'); await click(page, '#ecSave'); await sleep(80);
      const ed = await page.evaluate(() => ({ n: window.__round.R.cardEdits, base: window.__round.R.problem.base, open: !!document.querySelector('#round #ecSave'), note: (document.querySelector('#round #card') || document.body).parentElement.innerText.includes('Card updated after the news') }));
      check(ed.n === 1 && /after the correction/.test(ed.base) && !ed.open && ed.note, `${sid} strong: the reopened card saves (${ed.n} edit, note ${ed.note})`);
    }
  }
  await click(page, `[data-fill="${kind}"]`);
  await page.waitForSelector('#round #gotit', { timeout: 5000 });
  { const f = sc.curveball.from, lt = await page.evaluate(() => { const e = document.querySelector('#round .letter'); return e ? e.innerText : ''; });
    check(lt.includes(f.name) && (!f.source || (lt.includes('Passing on: ' + f.source) && lt.includes(f.aside))), `${sid} ${kind}: curveball letter comes from ${f.name}${f.source ? ', passing on ' + f.source : ''}`); }
  if (shots) { await sleep(900); await shot(page, `${shots}-4-curveball`); }
  await ackLetter(page); await stampCards(page);
  if (shots) await shot(page, `${shots}-5-plan`);
  await dock(page, 0);
  if (sc.scope_push) {
    // Scope push: a stakeholder asks to add to v1 as the plan locks. Strong holds the slice; weak caves.
    await page.waitForSelector('#round #pushAns', { timeout: 5000 });
    const lt = await page.evaluate(() => document.querySelector('#round .letter').innerText);
    check(lt.includes(sc.scope_push.text.slice(0, 40)), `${sid} ${kind}: the scope push letter shows the ask`);
    await click(page, '#pushSend'); await sleep(50);
    check(!!(await page.$('#round #pusherr .err')) && (await R(page)).scr === 'plan', `${sid} ${kind}: an empty scope answer is refused`);
    await click(page, `[data-pfill="${kind}"]`); await click(page, '#pushSend');
  }
  await waitScr(page, 'design');
  await checkReact(page, sid, kind, 'plan', shots && `${shots}-5b-react-plan`);
  await ackNews(page);
  await click(page, `[data-fill="${kind}"]`); await sleep(50);
  if (sc.curveball2 && sc.tier >= 3) {
    // the second requirement lands once two design fields have text
    await page.waitForSelector('#round #gotit', { timeout: 5000 });
    if (shots) { await sleep(900); await shot(page, `${shots}-6a-requirement`); }
    await ackLetter(page);
    const st2 = await page.evaluate(() => ({ curve2: window.__round.R.curve2, designBefore: window.__round.R.designBefore })); check(st2.curve2 === 2 && !!st2.designBefore, `${sid} ${kind}: second requirement fired on the design card`);
  }
  if (shots) await shot(page, `${shots}-6-design`);
  await dock(page, 0); await waitScr(page, 'evals');
  await checkReact(page, sid, kind, 'design', shots && `${shots}-6b-react-design`);
  await passEvals(page, kind === 'strong' ? { fill: 'strong' } : { fill: 'weak', call: 'ship', why: 'It looks good to me' });
  await page.waitForSelector('#round [data-a="0"]', { timeout: 20000 });
  const ansP = kind === 'strong' ? [sc.answer_key.design && sc.answer_key.design.safety_controls ? String(sc.answer_key.design.safety_controls) : 'Rules check every field.', 'We compare the grader with two reviewers on 100 labelled cases first.'] : ['We will handle it.', 'It will be fine.'];
  await setVal(page, '[data-a="0"]', ansP[0]); await setVal(page, '[data-a="1"]', ansP[1]);
  const leak = await page.evaluate(() => { const t = document.querySelector('#round').innerText, sc = window.__round.sc; return [sc.curveball2 && sc.curveball2.good_recovery, sc.curveball.good_recovery, (sc.answer_key.eval || {}).judge_verdict].filter(x => x && t.includes(x.slice(0, 60))).length; });
  check(leak === 0, `${sid} ${kind}: no answer key on screen during review`);
  if (await page.$('#round #jca')) { await click(page, `[data-jfill="${kind}"]`); await sleep(50); check(!!(await page.evaluate(() => window.__round.R.judgeCall)), `${sid} ${kind}: judge check answered`); }
  if (shots) await shot(page, `${shots}-7-review`);
  // First press: Sam replies to each answer; the button then names the executive and a second press brings them in.
  const lbl = await dock(page, 0); await page.waitForSelector('#round .react.reply', { timeout: 5000 });
  const sam = await page.evaluate(() => ({ n: document.querySelectorAll('#round .react.reply').length, want: window.__round.R.probes.length + (document.querySelector('#round #jca') ? 1 : 0),
    tones: [...document.querySelectorAll('#round .react.reply')].map(e => ['good', 'mixed', 'weak'].find(t => e.classList.contains(t))), label: document.querySelector('#round .rd-dock .btn').textContent,
    ro: [...document.querySelectorAll('#round [data-a], #round #jca')].every(t => t.readOnly), scr: window.__round.R.scr, mood: window.__events.filter(e => e[0] === 'round:speaker' && e[1].personId === 'teammate' && e[1].mood).length }));
  check(lbl === "Hear Sam's reply" && sam.scr === 'review' && /^Meet \S+$/.test(sam.label) && sc.executive.name.includes(sam.label.slice(5)) && sam.n === sam.want && sam.ro && sam.mood > 0, `${sid} ${kind}: Sam replies to each answer (${sam.n}/${sam.want}), then "${sam.label}"`);
  check(kind === 'strong' ? !sam.tones.includes('weak') : sam.tones[0] === 'weak' && !sam.tones.includes('good'), `${sid} ${kind}: Sam's replies fit the answers (${sam.tones.join(',')})`);
  if (shots) { await sleep(900); await shot(page, `${shots}-7b-sam-replies`); }
  await dock(page, 0); await waitScr(page, 'exec');
  if (sc.bad_news) {
    // Bad news: a date slipped; the player writes the executive a note before the explain-back. Strong says it plainly; weak hides it.
    await page.waitForSelector('#round #badAns', { timeout: 5000 });
    const lt = await page.evaluate(() => document.querySelector('#round .letter').innerText);
    check(lt.includes(sc.bad_news.text.slice(0, 40)), `${sid} ${kind}: the bad news letter shows the slip`);
    await click(page, '#badSend'); await sleep(50);
    check(!!(await page.$('#round #baderr .err')) && !(await R(page)).bad, `${sid} ${kind}: an empty note is refused`);
    await click(page, `[data-bfill="${kind}"]`); await sendNote(page, kind === 'strong' ? undefined : 'It will be fine, trust us.');
    await page.waitForFunction(() => !!window.__round.R.bad && !document.querySelector('#round #badAns') && !!document.querySelector('#round #smS, #round #smW'), { timeout: 5000 });
  }
  await click(page, kind === 'strong' ? '#smS' : '#smW'); await sleep(50);
  if (shots) await shot(page, `${shots}-8-exec`);
  if (kind === 'weak') { const n = await page.evaluate(() => document.querySelectorAll('#round mark.jg').length); check(n >= 3, `${sid} weak: jargon highlighted in the explanation (${n})`); }
  await meet(page, kind === 'strong' ? [] : ['It will be fine.', 'Soon.']);
  const ex = await page.evaluate(() => ({ r: window.__round.R.reacts && window.__round.R.reacts.exec, said: document.querySelector('#round .say.said') ? document.querySelector('#round .say.said').textContent : null, fast: !!JSON.parse(localStorage.getItem('fdeg2.settings') || '{}').fast }));
  check(!!ex.r && (ex.fast || ex.said === ex.r.line) && (kind === 'weak' ? ex.r.tone === 'weak' : ex.r.tone !== 'weak'), `${sid} ${kind}: the executive answers the explain-back (${ex.r && ex.r.tone}${ex.fast ? ', fast mode' : ', on screen'})`);
  if (shots && !ex.fast) { await sleep(300); await shot(page, `${shots}-8b-exec-reply`); }
  // Companies with a go-live run play their eight weeks here (tests/round/golive-ui.mjs plays them all); this one skips on.
  await page.waitForFunction(() => ['golive', 'selfgrade', 'judging', 'debrief'].includes(window.__round.R.scr), { timeout: 8000 });
  if ((await R(page)).scr === 'golive') {
    if (shots) await shot(page, `${shots}-8c-golive`);
    await page.evaluate(() => { const b = [...document.querySelectorAll('#round .rd-dock .btn')].find(b => /Skip to the verdict/.test(b.textContent)); if (!b) throw new Error('no way to skip go-live'); b.click(); });
    await page.waitForFunction(() => ['selfgrade', 'judging', 'debrief'].includes(window.__round.R.scr), { timeout: 5000 });
  }
  if ((await R(page)).scr === 'selfgrade') {
    for (const d of ['discovery', 'problem', 'plan', 'design', 'evals', 'exec']) await click(page, `[data-d="${d}"][data-n="${kind === 'strong' ? 4 : 2}"]`);
    if (shots) await shot(page, `${shots}-9-selfgrade`);
    await dock(page, 0);
  }
  await waitScr(page, 'debrief', 30000);
  await sleep(2600);
  if (shots) await shot(page, `${shots}-10-verdict`);
  // The count-up shows every phase score with the verdict.
  const tally = await page.evaluate(() => document.querySelectorAll('#round #tally .tl').length);
  check(tally === 6, `${sid} ${kind}: the verdict shows all six phase scores (${tally})`);
  await dock(page, 0); await sleep(120); // phase scores
  // Second draft: offered after the phase scores when a rewritable card is under 3.5 (core/redraft.js).
  const offer = await page.evaluate(() => [...document.querySelectorAll('#round .rd-dock .btn')].map(b => b.textContent));
  if (/second draft/i.test(offer[0] || '')) {
    if (kind === 'weak') {
      const fin0 = await page.evaluate(() => JSON.stringify(window.__round.R.res.fin));
      await dock(page, 0); await sleep(120);
      const k = await page.evaluate(() => window.__round.R.d2 && window.__round.R.d2.k);
      const st = sc.samples, strong = { problem: st.problem_strong, plan: st.plan, design: st.design_strong };
      // Rewrite with the strong sample where the card has one, so the scripted checks should move up.
      const vals = await page.evaluate(() => [...document.querySelectorAll('#round [data-d2]')].map(t => t.dataset.d2));
      for (const path of vals) {
        const [card, f, i] = path.split('.'); let v = '';
        if (path === 'bad.ans') v = sc.bad_news.good_note; else if (path === 'push.ans') v = sc.scope_push.good_hold; else if (path === 'judgeCall') v = await page.evaluate(() => window.__round.R.judgeCall);
        else if (card === 'exec') v = st.exec || ''; else if (card === 'plan' && f === 'parts') v = (st.plan.parts || [])[+i] || ''; else if (card === 'design' && f === 'evals') v = (st.design_strong || {}).evals || ''; else v = String((strong[card] || {})[f] ?? '');
        await setVal(page, `[data-d2="${path}"]`, v);
      }
      await dock(page, 0); await sleep(150);
      const d2 = await page.evaluate(() => { const d = window.__round.R.d2; return { done: d.done, b: d.before, a: d.after, shown: !!document.querySelector('#round .d2-done .d2-score') }; });
      check(d2.done && d2.shown && d2.a >= d2.b, `${sid} weak: second draft on the ${k} card scored and shown (${d2.b} -> ${d2.a})`);
      const fin1 = await page.evaluate(() => JSON.stringify(window.__round.R.res.fin));
      check(fin0 === fin1, `${sid} weak: the second draft leaves the committee's scores alone`);
    } else await dock(page, 1); // skip it
    await sleep(120);
  }
  while ((await page.evaluate(() => window.__round.R.rev || 0)) < 4) { await dock(page, 0); await sleep(120); }
  if (onDebrief) await onDebrief();
  if (sc.delivery && sc.delivery.length) {
    const dl = await page.evaluate(() => { const h = [...document.querySelectorAll('#round h2')].find(x => x.textContent === 'Delivery'); return h ? h.nextElementSibling.textContent : ''; });
    check(/You asked about [0-4] of 4/.test(dl) && (kind !== 'strong' || claude || /about 1 of 4/.test(dl)), `${sid} ${kind}: debrief lists delivery questions (${dl.slice(-22)})`);
    if (sc.bad_news) {
      const bk = await page.evaluate(() => { const e = document.querySelector('#round [data-bad]'); return e ? { t: e.innerText, ok: !!e.querySelector('.k.ok') } : null; });
      check(!!bk && bk.ok === (kind === 'strong') && bk.t.includes('What a 4 says'), `${sid} ${kind}: debrief shows the bad news note (${bk ? bk.t.split('\n')[0] : 'missing'})`);
    }
    if (sc.scope_push) {
      const pk = await page.evaluate(() => { const e = document.querySelector('#round [data-push]'); return e ? { t: e.innerText, ok: !!e.querySelector('.k.ok') } : null; });
      check(!!pk && pk.ok === (kind === 'strong') && pk.t.includes('What a 4 says back'), `${sid} ${kind}: debrief shows the scope push (${pk ? pk.t.split('\n')[0] : 'missing'})`);
    }
  }
  const correct = await page.evaluate(() => window.__round.sc.ship.correct);
  const shipOrder = await page.evaluate(() => window.__round.R.shipOrder);
  await click(page, `[data-o="${correct}"]`); await sleep(80);
  const shipSt = await page.evaluate(() => ({ ship: window.__round.R.ship, order: window.__round.R.shipOrder, right: document.querySelector('#round .opts2 button.right')?.dataset.o, shown: [...document.querySelectorAll('#round .opts2 button')].map(b => +b.dataset.o) }));
  check(shipSt.ship === correct && +shipSt.right === correct && JSON.stringify(shipSt.order) === JSON.stringify(shipOrder) && JSON.stringify(shipSt.shown) === JSON.stringify(shipOrder), `${sid} ${kind}: ship options shown in the round's order (${(shipOrder || []).join('')}) and the right one is picked by its id`);
  if (shots) await shot(page, `${shots}-11-ship`);
  await dock(page, 0); await sleep(80);
  await setVal(page, '#tk', 'Ask the person who does the work before the person who signs off.');
  const res = (await R(page)).res;
  await dock(page, 0); await sleep(150);
  const closed = await page.evaluate(sid => window.__events.filter(e => e[0] === 'round:closed' && e[1].scenarioId === sid).pop(), sid);
  return { res, closed, sc };
}

const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
try {
  /* ---------------- a ---------------- */
  if (ONLY.includes('a')) {
    for (const sid of ['fs-onboard-01', 'ins-claims-00']) {
      for (const kind of ['strong', 'weak']) {
        const page = await openPage(browser, { label: `a-${sid}-${kind}`, settings: { mode: 'scripted', fast: kind !== 'strong' || sid !== 'fs-onboard-01', testing: true } });
        const shots = sid === 'fs-onboard-01' && kind === 'strong' ? 'larchmont' : sid === 'ins-claims-00' && kind === 'weak' ? 'meridian-weak' : '';
        const { res, closed } = await playUI(page, sid, kind, { shots });
        const vi = RANK.indexOf(res.verdict);
        check(kind === 'strong' ? vi >= 3 : vi <= 1, `${sid} ${kind}: ${res.verdict} ${res.avg.toFixed(2)} [${Object.values(res.fin).join(' ')}] af=${res.af.length}`);
        check(!!closed && closed[1].verdict === res.verdict, `${sid} ${kind}: round:closed carries the verdict`);
        const card = await page.waitForSelector('#round .ec', { timeout: 9000 }).then(() => page.evaluate(() => { const q = x => document.querySelector('#round .ec ' + x); return { v: q('.ec-v').textContent, next: q('.ec-next p').textContent, y: q('[data-ok]').getBoundingClientRect().bottom <= innerHeight }; }), () => null);
        check(!!card && card.v === res.verdict && card.next.length > 5 && card.y, `${sid} ${kind}: one closing card on the street with the verdict, what's next and the way on in view (${card && card.next})`);
        await page.keyboard.press('Escape'); await sleep(80); check(!(await page.$('#round .ec')), `${sid} ${kind}: and it closes`);
        const ev = await page.evaluate(() => window.__events.map(e => e[0]));
        check(ev.includes('round:open') && ev.includes('round:phase') && ev.includes('round:speaker') && ev.includes('sfx'), `${sid} ${kind}: emits round:open, round:phase, round:speaker, sfx`);
        const phases = await page.evaluate(() => window.__events.filter(e => e[0] === 'round:phase').map(e => e[1].phase));
        check(['brief', 'discovery', 'framing', 'plan', 'design', 'review', 'exec', 'judging', 'debrief'].every(p => phases.includes(p)), `${sid} ${kind}: every phase announced (${phases.join(',')})`);
        const hist = await page.evaluate(() => JSON.parse(localStorage.getItem('fdeg2.pro')).hist.length);
        check(hist === 1, `${sid} ${kind}: round recorded in fdeg2.pro`);
        if (shots === 'larchmont') { await sleep(500); await shot(page, 'larchmont-12-city'); }
        await page.close();
      }
    }
    // Desktop layout and the notebook / menu sheets.
    const page = await openPage(browser, { viewport: DESK, label: 'a-desktop', settings: { mode: 'scripted', fast: true, testing: true } });
    await page.evaluate(() => window.__bus.emit('world:enter', { scenarioId: 'fs-onboard-01' }));
    await waitScr(page, 'brief'); await dock(page, 0); await waitScr(page, 'discovery');
    const sc = DATA.scenarios.find(s => s.id === 'fs-onboard-01');
    for (const [who, q] of strongQs(sc).slice(0, 4)) await askUI(page, who, q, true);
    await sleep(300); await shot(page, 'desktop-discovery');
    await page.keyboard.press('n'); await sleep(200); await shot(page, 'desktop-notebook');
    check(await page.evaluate(() => window.__round.sheet === 'notebook'), 'N opens the notebook');
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await sleep(200);
    check(await page.evaluate(() => !window.__round.sheet && !window.__round.R.with), 'Esc closes the notebook, then steps away from the talk');
    await page.keyboard.press('Escape'); await sleep(200);
    check(await page.evaluate(() => window.__round.sheet === 'menu'), 'and once more opens the menu');
    await shot(page, 'desktop-menu');
    await page.keyboard.press('Escape');
    // Save and resume: reload mid-discovery.
    const before = await R(page);
    await page.evaluate(() => window.__round.save(true));
    await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.__round, { timeout: 20000 }); await sleep(400);
    // The pill shows once the people and UI art have loaded, which can take longer than the sleep above.
    // Other offers (a drill, the guided round) use the same pill look, so find the resume offer by its words.
    const resumePill = () => [...document.querySelectorAll('#round .rd-pill')].find(p => /Round in progress/.test(p.textContent));
    const offered = !!(await page.waitForFunction(resumePill, { timeout: 25000 }).catch(() => null));
    check(offered, `reload offers to resume the saved round${offered ? '' : ` (pills: ${await page.evaluate(() => [...document.querySelectorAll('.rd-pill')].map(p => p.textContent.slice(0, 40)).join(' | ') || 'none')}; sheet: ${await page.evaluate(() => window.__round.sheet)})`}`);
    await shot(page, 'desktop-resume-offer');
    await page.evaluate(() => { const p = [...document.querySelectorAll('#round .rd-pill')].find(p => /Round in progress/.test(p.textContent)); if (p) p.querySelector('[data-a="go"]').click(); });
    // Wait for the restored round itself (its question log), not just any round on the discovery screen.
    await page.waitForFunction(n => { const R = window.__round && window.__round.R; return R && R.scr === 'discovery' && R.log.length === n; }, { timeout: 8000 }, before.log).catch(() => null);
    const after = await R(page);
    check(after && after.scr === 'discovery' && after.log === before.log, `resume restores the round (${after && after.log} questions)`);
    await page.close();
  }

  /* ---------------- b ---------------- */
  if (ONLY.includes('b')) {
    const page = await openPage(browser, { label: 'b-claude', claude: true, settings: { mode: 'claude', fast: true, testing: true } });
    await page.waitForFunction(() => document.querySelector('#round') && window.__round, { timeout: 5000 });
    await sleep(200);
    const { res, closed } = await playUI(page, 'ins-claims-00', 'strong', { shots: 'claude', claude: true });
    const calls = await page.evaluate(() => window.__calls);
    const by = k => calls.filter(c => c.k === k);
    // The model referee is asked only when the scripted referee isn't sure (these questions mostly match keywords).
    check(by('referee').every(c => c.tier === 'quick') && by('referee').length < by('actor').length, `referee calls on the quick tier, only for unclear questions (${by('referee').length} for ${by('actor').length} spoken answers)`);
    check(by('actor').length >= 5 && by('actor').every(c => c.tier === 'default'), `actor calls on the default tier (${by('actor').length})`);
    check(by('sam').length === 1 && by('sam')[0].tier === 'default', 'Sam\'s review asked once, default tier');
    check(by('grader').length === 1 && by('grader')[0].tier === 'complex', 'grader asked once, complex tier');
    const logSrc = await page.evaluate(() => JSON.parse(localStorage.getItem('fdeg2.pro')).hist[0].mode);
    check(logSrc === 'claude', 'round recorded as played with Claude');
    check(res.judged === true && res.how === 'legacy', 'debrief blends the judge (old reply shape)');
    const okBlend = Object.keys(res.fin).every(k => Math.abs(res.fin[k] - Math.round((0.6 * res.checks[k] + 0.4 * 4) * 4) / 4) < 0.26);
    check(okBlend, `old reply shape still blended 60/40 (${JSON.stringify(res.fin)} from checks ${JSON.stringify(res.checks)})`);
    check(res.gap.discovery === 'Mock grader gap.' && res.problem_note === 'Mock problem note.', 'judge gaps and notes shown');
    check(!!closed, 'round closed');
    await page.close();
    // The new reply shape: Claude-first blend, evidence checked against the player's words, "what a 4 would add"
    // under each dimension, and the design and eval plans beside a 4.
    const pn = await openPage(browser, { label: 'b-claude-new', claude: true, settings: { mode: 'claude', fast: true, testing: true } });
    await pn.evaluate(() => { window.__graderShape = 'new'; });
    let dbn = null;
    const seeDebrief = async () => {
      dbn = await pn.evaluate(() => { const t = document.querySelector('#round').innerText; return { add: (t.match(/What a 4 would add/g) || []).length, ev: (t.match(/Scored on your words/g) || []).length, design: /Your design beside a 4/i.test(t), evals: /Your eval plan beside a 4/i.test(t), how: /Claude graded against the rubric/.test(t), mock: /Mock missing for problem\./.test(t), closed: [...document.querySelectorAll('#round details.side')].filter(d => !d.open).length, folds: [...document.querySelectorAll('#round details.fold')].filter(d => !d.open).length, missedOpen: [...document.querySelectorAll('#round .frame.sec .miss .k')].some(k => /^Missed/.test(k.textContent) && !k.closest('details')), foundLine: /You found \d+ of \d+\./.test(t), h: document.querySelector('#round .wrap').scrollHeight }; });
      await pn.evaluate(() => { const h = [...document.querySelectorAll('#round h2')].find(x => /Phase scores/.test(x.textContent)); if (h) h.scrollIntoView(); }); await sleep(100);
      await shot(pn, 'claude-new-debrief-phone');
      await pn.evaluate(() => { const h = [...document.querySelectorAll('#round h2')].find(x => /Your card beside a 4/.test(x.textContent)); if (h) h.scrollIntoView(); }); await sleep(100);
      await shot(pn, 'claude-new-beside-phone');
    };
    const rn = (await playUI(pn, 'fs-onboard-01', 'strong', { claude: true, onDebrief: seeDebrief })).res;
    const q4 = v => Math.round(v * 4) / 4;
    check(rn.judged === true && rn.how === 'claude-first', `new reply shape graded Claude-first (${rn.how})`);
    check(['problem', 'plan', 'evals', 'exec'].every(k => rn.used[k] === 'claude' && rn.evidence[k] && Math.abs(rn.fin[k] - q4(Math.max(rn.checks[k] - 1, Math.min(rn.checks[k] + 1, 0.7 * 3 + 0.3 * rn.checks[k])))) < 0.01), `0.7 Claude + 0.3 checks where the quote is the player's (${JSON.stringify(rn.fin)} from ${JSON.stringify(rn.checks)})`);
    check(!rn.used.design && rn.fin.design === q4(rn.checks.design), `a quote the player never wrote is ignored: design stays scripted (${rn.fin.design})`);
    check(rn.add.problem === 'Mock missing for problem.' && rn.add.design !== 'Mock missing for design.', 'what a 4 would add comes from Claude only where its quote held');
    check(!!dbn && dbn.add >= 1 && dbn.ev >= 4 && dbn.design && dbn.evals && dbn.how && dbn.mock, `debrief shows what a 4 would add (${dbn && dbn.add}), the quoted words (${dbn && dbn.ev}), design and evals beside a 4, and how it was graded (${JSON.stringify(dbn)})`);
    check(!!dbn && dbn.closed >= 3, `on a phone the side-by-side blocks after the problem card start closed (${dbn && dbn.closed}, page ${dbn && dbn.h}px)`);
    check(!!dbn && dbn.folds >= 1 && dbn.foundLine && dbn.h < 5400, `on a phone found facts and asked delivery questions fold away and the debrief is shorter (${dbn && dbn.folds} folds, page ${dbn && dbn.h}px)`);
    await pn.close();
    // A refused grant falls back to scripted answers and says so.
    const p2 = await openPage(browser, { label: 'b-refused', claude: 'refuse', settings: { mode: 'claude', fast: true } });
    await p2.evaluate(() => window.__bus.emit('world:enter', { scenarioId: 'ins-claims-00' })); await waitScr(p2, 'brief'); await sleep(100);
    const lab = await p2.evaluate(() => ({ chip: document.querySelector('#round .rd-top .mode').textContent, line: document.querySelector('#round .br-mode').textContent }));
    check(lab.chip === 'Scripted' && /scripted/i.test(lab.line), `refused grant shows scripted stakeholders (${lab.chip})`);
    await p2.close();
  }

  /* ---------------- c ---------------- */
  if (ONLY.includes('c')) {
    const others = DATA.scenarios.filter(s => !['fs-onboard-01', 'ins-claims-00'].includes(s.id)).filter((s, i) => i % SLICES === SLICE - 1);
    const page = await openPage(browser, { label: 'c-smoke', settings: { mode: 'scripted', fast: true, testing: true, practiceAll: true } });
    for (const sc of others) {
      for (const kind of ['strong', 'weak']) {
        const { res, closed } = await playUI(page, sc.id, kind);
        const vi = RANK.indexOf(res.verdict);
        check(!!closed && (kind === 'strong' ? vi >= 3 : vi <= 1), `${sc.id} ${kind}: reached the debrief, ${res.verdict} ${res.avg.toFixed(2)} [${Object.values(res.fin).join(' ')}]`);
        await sleep(1500); // let the world finish its door transition before the next round
      }
    }
    await shot(page, 'smoke-last-city');
    await page.close();
  }

  /* ---------------- d ---------------- */
  if (ONLY.includes('d')) {
    const v1round = { sid: 'ins-claims-00', scr: 'discovery', act: 95000, phase0: 30000, budget: 10, max: 14, log: [{ i: 0, to: 'dana', q: 'How do claims arrive?', a: 'By email, mostly.', hits: [], kind: 'vague', src: 'script', at: 1 }], found: [], pins: [], pitches: [], with: null, greeted: [], hintUsed: false, errs: 0, draft: '', problem: {}, refusals: 0, plan: { parts: ['', '', '', '', ''], st: ['Now', 'Now', 'Now', 'Now', 'Now'], slice: '', exit: '' }, planBefore: null, curve: 0, curveAt: 0, replanStart: 0, replanSecs: null, design: {}, probes: [], probeAns: [], exec: '', self: null, res: null, ship: null, take: '', started: 1, locks: {} };
    const storage = {
      'fdeg1.set': { look: 'pixel', mode: 'scripted', testing: false, fast: true },
      'fdeg1.pro': { tier: 3, hist: [{ sid: 'fs-onboard-01', name: 'Larchmont Bank', tier: 2, date: '2026-11-02', verdict: 'Hire', avg: 3.5, fin: { discovery: 3.5, problem: 3.5, plan: 3.5, design: 3.5, exec: 3.5 } }], seen: true, up: [], down: 0 },
      'fdeg1.round': v1round,
    };
    const page = await openPage(browser, { label: 'd-migrate', settings: null, storage });
    const st = await page.evaluate(() => ({ pro: JSON.parse(localStorage.getItem('fdeg2.pro')), set: JSON.parse(localStorage.getItem('fdeg2.settings')), round: JSON.parse(localStorage.getItem('fdeg2.round')), mig: localStorage.getItem('fdeg2.migrated'), v1: localStorage.getItem('fdeg1.pro') }));
    check(st.pro && st.pro.tier === 3 && st.pro.hist.length === 1, 'v1 progress migrated (tier 3, 1 round)');
    check(st.set && st.set.mode === 'scripted' && st.set.fast === true, 'v1 settings migrated');
    check(st.round && st.round.sid === 'ins-claims-00', 'v1 round in progress migrated');
    check(!!st.mig && !!st.v1, 'migration marked once, v1 keys left in place');
    check(await page.evaluate(() => !!document.querySelector('#round .rd-pill')), 'migrated round offered for resume');
    await click(page, '.rd-pill [data-a="go"]'); await sleep(300);
    const r = await R(page);
    check(r && r.scr === 'discovery' && r.log === 1 && r.budget === 10, 'migrated round resumes in discovery with its question log');
    await shot(page, 'migrated-resume');
    await page.close();
  }

  /* ---------------- e ---------------- */
  if (ONLY.includes('e')) {
    const page = await openPage(browser, { label: 'e-calm', settings: { look: 'calm', mode: 'scripted', fast: true, testing: true } });
    await sleep(300);
    const n = await page.evaluate(() => document.querySelectorAll('#round .co-item').length);
    check(n === 25, `calm look lists all 25 companies (${n})`);
    check(await page.evaluate(() => document.body.classList.contains('look-calm')), 'calm look sets body.look-calm');
    await shot(page, 'calm-list');
    await click(page, '.co-item[data-id="fs-onboard-01"]'); await waitScr(page, 'brief');
    await shot(page, 'calm-brief');
    await dock(page, 0); await waitScr(page, 'discovery');
    await askUI(page, DATA.scenarios.find(s => s.id === 'fs-onboard-01').cast[0].id, 'How do members upload their documents?', false);
    await shot(page, 'calm-discovery');
    // Calm look: no bubble; the problem card's reaction is a plain line at the top of the plan card.
    { const b = await R(page); if (b.budget > 0) await dock(page, 0); await dock(page, 0); await waitScr(page, 'framing');
      await click(page, '[data-fill="strong"]'); await sleep(50); await lockProblem(page);
      const c = await page.evaluate(() => ({ plain: (document.querySelector('#round .wrap > .react') || {}).textContent || '', bubble: !!document.querySelector('.rd-react, .sp-bubble.sp-react'), line: window.__round.R.reacts.problem.line }));
      check(!c.bubble && c.plain.includes(c.line), `calm look shows the reaction as plain text ("${c.line}")`);
      await shot(page, 'calm-react'); }
    // Locked company in calm look shows the reception page.
    await page.evaluate(() => window.__round.leaveAsk()); await click(page, '#lvSave'); await sleep(200);
    const locked = await page.evaluate(() => { const b = [...document.querySelectorAll('#round .co-item.locked')][0]; if (!b) return null; b.click(); return b.dataset.id; });
    if (locked) { await sleep(200); check(await page.evaluate(() => /practice mode/i.test(document.querySelector('#round .rd-dock').textContent)), `locked company ${locked} offers practice mode`); await shot(page, 'calm-locked'); }
    await page.close();
  }
  /* ---------------- f ---------------- */
  if (ONLY.includes('f')) {
    const page = await openPage(browser, { label: 'f-template', settings: { mode: 'scripted', fast: true, testing: true } });
    await page.evaluate(() => window.__bus.emit('world:enter', { scenarioId: 'ins-claims-00' })); await waitScr(page, 'brief');
    // The player found every fact, then pasted the same template into every card.
    await page.evaluate(B => { const C = window.__round, R = C.R; R.found = C.sc.facts.map(f => f.id); R.problem = { ...B.problem }; R.plan = { parts: [...B.plan.parts], st: [...B.plan.st], slice: B.plan.slice, exit: B.plan.exit }; R.design = { ...B.design }; R.probes = ['q1', 'q2']; R.probeAns = [B.probe, B.probe]; R.judgeCall = B.judgeCall; R.exec = B.exec; C.go('judging'); }, BOILER);
    // A round scored without having played go-live gets its eight weeks before the verdict: skip on.
    await waitScr(page, 'golive', 30000); await page.evaluate(() => [...document.querySelectorAll('#round .rd-dock .btn')].find(b => /Skip to the verdict/.test(b.textContent)).click());
    await waitScr(page, 'debrief', 30000); await sleep(400);
    await dock(page, 0); await sleep(150);
    const t = await page.evaluate(() => ({ text: document.querySelector('#round').innerText, res: window.__round.R.res }));
    check(t.res.verdict === 'Lean no' && t.res.avg <= 2.5, `template round: ${t.res.verdict} ${t.res.avg}`);
    check(/could be pasted into any engagement/.test(t.text) && (t.text.match(/Name what you learned here/g) || []).length >= 5 && /Auto-fail: 5 of your 5 cards could be pasted/.test(t.text), 'debrief says plainly that the cards could be pasted into any engagement, card by card');
    check(t.res.capped.length >= 1 ? new RegExp(`Capped at 3`).test(t.text) : true, `a card the cap lowered says "Capped at 3" (${t.res.capped.join(', ') || 'none lowered'})`);
    await page.evaluate(() => { const h = [...document.querySelectorAll('#round h2')].find(x => /Phase scores/.test(x.textContent)); if (h) h.scrollIntoView(); }); await sleep(100);
    await shot(page, 'template-debrief-phone');
    await page.close();
  }
} catch (e) {
  console.error(e); failed = true;
} finally {
  await browser.close();
  await SITE.close();
}
// Known world-side errors (reported in docs/requests-round.md); everything else fails the run.
const WORLD_KNOWN = /at (walk|returnToDoor) |reading 'play'\).*at p \(|returnToDoor/;
const known = errors.filter(e => WORLD_KNOWN.test(e));
for (const e of known) console.log('WARN world: ' + e.slice(0, 200));
const errs = errors.filter(e => !/favicon/.test(e) && !WORLD_KNOWN.test(e));
check(!errs.length, `no console errors${errs.length ? ':\n  ' + errs.slice(0, 12).join('\n  ') : ''}`);
if (failed) { console.error('round play: FAILED'); process.exit(1); }
console.log('round play: ok');
