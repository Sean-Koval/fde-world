// Plays the hands-on parts of a round the way a player would, for any script with a puppeteer page on a round.
// Every function starts on its own step with the card already filled (the testing buttons) and ends on the next one.
const sleep = ms => new Promise(r => setTimeout(r, ms));
const scr = p => p.evaluate(() => window.__round.R && window.__round.R.scr);
const has = (p, s) => p.evaluate(s => !!document.querySelector('#round ' + s), s);
export const press = (p, s) => p.evaluate(s => { const b = document.querySelector('#round ' + s); if (!b) throw new Error('missing ' + s); b.click(); }, s);
export const put = (p, s, v) => p.evaluate((s, v) => { const e = document.querySelector('#round ' + s); if (!e) throw new Error('missing ' + s); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, s, v);
export const dockOn = (p, i = 0) => p.evaluate(i => { const b = document.querySelectorAll('#round .rd-dock .btn')[i]; if (!b) throw new Error('no dock button ' + i); if (b.disabled) throw new Error('dock button disabled: ' + b.textContent); b.click(); return b.textContent; }, i);
export const until = (p, s, t = 20000) => p.waitForFunction(s => window.__round.R && window.__round.R.scr === s, { timeout: t }, s);
// Lock, and once more when the step names parts that are still empty (the second press goes on without them).
export async function lockStep(p) { const from = await scr(p); await dockOn(p); await sleep(60); if (await scr(p) === from && await p.evaluate(() => !!window.__round.R.lockAsk && !window.__round.overlayEl && !document.querySelector('#round .rd-dock .btn').disabled)) await dockOn(p); }
// Problem: a press with parts empty names them, the next lets three people try to cheat the number, and one more locks it.
export async function lockProblem(p) {
  await lockStep(p); if (await scr(p) !== 'framing') return; await p.waitForFunction(() => window.__round.R.scr !== 'framing' || (window.__round.R.work.metric.tries > 0 && (document.querySelector('#round #tryNote') || window.__round.R.work.metric.tries > 1) || document.querySelector('#round .fr-all')), { timeout: 20000 });
  for (let i = 0; i < 2 && await scr(p) === 'framing' && !(await p.evaluate(() => document.querySelector('#round .rd-dock .btn').disabled)); i++) { await dockOn(p); await sleep(80); } await until(p, 'plan'); // once more when cards are left unsorted
}
// The surprise: stamp the cards it stops (or none of them).
export async function stampCards(p, hits = []) { if (!(await has(p, '#hitOk'))) return; for (const k of hits) await press(p, `[data-hit="${k}"]`); await press(p, hits.length ? '#hitOk' : '#hitNone'); await sleep(40); }
// Evals: run version one on the set, call it, say why.
export async function passEvals(p, { call = 'hold', why = 'One kind of case is well under the bar we agreed.', fill = 'strong' } = {}) {
  await until(p, 'evals'); if (fill) { await press(p, `[data-fill="${fill}"]`); await sleep(40); } if (await has(p, '#evGo')) await press(p, '#evGo');
  await p.waitForSelector('#round #evCall', { timeout: 20000 }); await sleep(60); await press(p, `#evCall [data-v="${call}"]`); await put(p, '#ev_why', why); await lockStep(p); await until(p, 'review');
}
// The note about a slip, already written, and the answer to what comes back.
export async function sendNote(p, more = 'You have the date and the cause. I need your call by Friday, and I own the plan either way.') {
  await press(p, '#badSend'); await p.waitForFunction(() => !document.querySelector('#round #badAns') || /answer/i.test(document.querySelector('#round #badSend').textContent), { timeout: 20000 });
  if (await has(p, '#badAns')) { await put(p, '#badAns', more); await press(p, '#badSend'); } await p.waitForFunction(() => !document.querySelector('#round #badAns'), { timeout: 5000 });
}
// The meeting: say what is in the box, answer each interruption, shake hands.
export async function meet(p, replies = []) {
  for (let i = 0; i < 5; i++) {
    const st = await p.evaluate(() => { const w = window.__round.R.work.exec; return { over: !document.querySelector('#round #xa'), n: w.turns.length }; }); if (st.over) break;
    if (st.n) await put(p, '#xa', replies[st.n - 1] || 'Your team still decides, and you see the first numbers in week two.');
    if (await p.evaluate(() => document.querySelector('#round .rd-dock .btn').disabled)) { await dockOn(p, 1); return; } // out of words
    await dockOn(p); await p.waitForFunction(n => window.__round.R.work.exec.turns.length > n, { timeout: 20000 }, st.n); await sleep(80);
  }
  if (await scr(p) === 'exec') await dockOn(p);
}
// Eight weeks of go-live, where the company has them: take the first choice each time, or skip once two weeks have played.
export async function goLive(p, skipAfter = 99) {
  await p.waitForFunction(() => window.__round.R.scr !== 'exec', { timeout: 15000 });
  for (let i = 0; i < 60 && await scr(p) === 'golive'; i++) {
    const skip = i >= skipAfter && await p.evaluate(() => [...document.querySelectorAll('#round .rd-dock .btn')].findIndex(b => /Skip/.test(b.textContent)));
    if (typeof skip === 'number' && skip >= 0) await dockOn(p, skip); else if (await has(p, '[data-c]:enabled')) await press(p, '[data-c]:enabled'); else await dockOn(p); await sleep(30);
  }
}
