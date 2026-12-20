// Cloud saves: the merge rule, the server's save API (file store; Postgres with TEST_DATABASE_URL), and the page's
// sync module played as two computers against a real team server.
//   node tests/server/cloudsave.test.mjs
import http from 'node:http';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../../server/app.mjs';
import { MemoryStore, openStore } from '../../server/lib/store.mjs';
import { makeAuth } from '../../server/lib/auth.mjs';
import { loadScenarios } from '../../server/lib/rounds.mjs';
import { createBridge } from '../../server/play.mjs';
import { plan, mergeSaves, cleanSave, SAVE_KEYS } from '../../game/src/core/cloudsave.js';
import { bootSync, pushSave, readLocal, takeSyncNote, _resetSync, syncState } from '../../game/src/core/sync.js';
import { store } from '../../game/src/core/storage.js';

let failed = false;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed = true; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- the rule ---------- */
const h = (sid, at, avg = 3) => ({ sid, date: '2026-12-19', at, avg, verdict: 'Hire' });
const A = { pro: { tier: 3, hist: [h('a', 1), h('b', 2)] }, drills: [{ kind: 'k', date: '2026-12-19', at: 5, seed: 1 }], settings: { look: 'calm' } };
const B = { pro: { tier: 2, hist: [h('a', 1), h('c', 3)] }, drills: [{ kind: 'k', date: '2026-12-19', at: 6, seed: 2 }], settings: { look: 'pixel' } };
const m = mergeSaves(A, B);
check(m.pro.hist.map(x => x.sid).join() === 'a,b,c' && m.drills.length === 2 && m.pro.tier === 3 && m.settings.look === 'calm', 'merge: rounds and drills from both, once each; the newer copy\'s tier and settings');
check(Object.keys(cleanSave({ pro: 1, secret: 2, round: null })).join() === 'pro', 'only the save keys travel');
check(plan({ data: {}, dirty: false, base: 0 }, null).action === 'none', 'nothing here, nothing there: nothing to do');
check(plan({ data: A, dirty: true, base: 0 }, null).action === 'push', 'first save goes up');
check(plan({ data: A, dirty: false, base: 1 }, { data: B, rev: 2, updated_at: 10 }).action === 'pull', 'server newer, nothing changed here: load it');
check(plan({ data: A, dirty: true, base: 2 }, { data: B, rev: 2, updated_at: 10 }).action === 'push', 'changed here only: send it');
const pm = plan({ data: A, dirty: true, base: 1 }, { data: B, rev: 2, updated_at: 10 }, 20);
check(pm.action === 'merge' && pm.data.settings.look === 'calm' && /this computer's newer/.test(pm.note), 'both changed, this one later: merge, this computer wins the rest');
check(plan({ data: A, dirty: true, base: 1 }, { data: B, rev: 2, updated_at: 30 }, 20).data.settings.look === 'pixel', 'both changed, the server later: the server wins the rest');

/* ---------- the API ---------- */
async function apiChecks(st, label) {
  const L = s => `${label}: ${s}`;
  const app = createApp({ store: st, auth: makeAuth({ mode: 'dev', store: st }), scenarios: loadScenarios(), dist: '', boardTitle: 'T' });
  const web = http.createServer(app('web')), up = http.createServer(app('upload'));
  await new Promise(r => web.listen(0, '127.0.0.1', r)); await new Promise(r => up.listen(0, '127.0.0.1', r));
  const W = web.address().port, U = up.address().port;
  const call = (port, method, path, body, headers = {}) => new Promise(res => { const d = body ? JSON.stringify(body) : null; const q = http.request({ host: '127.0.0.1', port, method, path, headers: Object.assign(d ? { 'content-type': 'application/json' } : {}, headers) }, x => { let s = ''; x.on('data', c => s += c); x.on('end', () => { let j = s; try { j = JSON.parse(s); } catch (e) { /* text */ } res({ status: x.statusCode, body: j }); }); }); if (d) q.write(d); q.end(); });
  const ana = { 'x-fde-dev-user': 'ana@example.com' }, bo = { 'x-fde-dev-user': 'bo@example.com' };
  check((await call(W, 'GET', '/api/v1/save', null, ana)).body.save === null, L('no save yet'));
  const p1 = await call(W, 'PUT', '/api/v1/save', { data: Object.assign({ evil: 1 }, A), base_rev: 0 }, ana);
  check(p1.status === 200 && p1.body.rev === 1, L('first save stored at rev 1'));
  const g1 = await call(W, 'GET', '/api/v1/save', null, ana);
  check(g1.body.save.rev === 1 && g1.body.save.data.pro.hist.length === 2 && !('evil' in g1.body.save.data), L('save read back, unknown keys dropped'));
  const stale = await call(W, 'PUT', '/api/v1/save', { data: B, base_rev: 0 }, ana);
  check(stale.status === 409 && stale.body.current && stale.body.current.rev === 1, L('a save from an older rev is refused with the current save'));
  check((await call(W, 'PUT', '/api/v1/save', { data: B, base_rev: 1 }, ana)).body.rev === 2, L('a save from the current rev goes in'));
  check((await call(W, 'GET', '/api/v1/save', null, bo)).body.save === null, L('each player sees only their own save'));
  const tk = await st.createToken('bo@example.com', 'laptop');
  const tp = await call(U, 'PUT', '/api/v1/save', { data: A, base_rev: 0 }, { authorization: 'Bearer ' + tk.token });
  check(tp.status === 200 && (await call(U, 'GET', '/api/v1/save', null, { authorization: 'Bearer ' + tk.token })).body.save.rev === 1, L('an upload token reads and writes its player\'s save'));
  check((await call(W, 'PUT', '/api/v1/save', { data: { pro: { hist: ['x'.repeat(700 * 1024)] } }, base_rev: 2 }, ana)).status >= 400, L('an oversized save is refused'));
  await new Promise(r => web.close(r)); await new Promise(r => up.close(r));
  return { W, U };
}
await apiChecks(new MemoryStore(''), 'memory store');
const dir = mkdtempSync(join(tmpdir(), 'fde-cs-')), file = join(dir, 'b.json');
const fs1 = new MemoryStore(file); await apiChecks(fs1, 'file store');
check((await new MemoryStore(file).getSave('ana@example.com')).rev === 2, 'file store keeps saves across restarts');
if (process.env.TEST_DATABASE_URL) {
  const pg = await openStore({ databaseUrl: process.env.TEST_DATABASE_URL });
  await pg.q('delete from saves where player_id in ($1, $2)', ['ana@example.com', 'bo@example.com']);
  await pg.q('delete from tokens where player_id = $1', ['bo@example.com']);
  await apiChecks(pg, 'postgres');
  await pg.pool.end();
} else console.log('skip postgres saves (set TEST_DATABASE_URL to run it)');

/* ---------- two computers through the bridge ---------- */
class Mem { constructor() { this.m = new Map(); } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } }
const st2 = new MemoryStore('');
const app2 = createApp({ store: st2, auth: makeAuth({ mode: 'token', store: st2 }), scenarios: loadScenarios(), dist: '', boardTitle: 'T' });
const upSrv = http.createServer(app2('upload')); await new Promise(r => upSrv.listen(0, '127.0.0.1', r));
const tok = await st2.createToken('cy@example.com', 'laptop');
const dist = join(dir, 'i.html'); writeFileSync(dist, '<html><head></head></html>');
const br = createBridge({ backend: 'scripted', dist, quiet: true, board: { url: `http://127.0.0.1:${upSrv.address().port}`, token: tok.token } });
const base = await br.listen(0);
const win = ls => ({ FDE_CONFIG: Object.assign({}, br.config(), { api: base + 'bridge/v1' }), localStorage: ls, sessionStorage: new Mem(), fetch });
const lsA = new Mem(), lsB = new Mem();
async function as(ls, fn) { _resetSync(); globalThis.localStorage = ls; try { return await fn(); } finally { /* keep */ } }

// Computer A plays: a round and a drill, saved through the game's own storage, then sent a few seconds later.
const bootA = await as(lsA, () => bootSync({ win: win(lsA), delay: 50 }));
check(bootA.action === 'none', `computer A, first open: nothing to sync (${bootA.action})`);
store.set('pro', A.pro); store.set('drills', A.drills); store.set('settings', A.settings); store.set('world.x', 1);
await sleep(300);
const s1 = await st2.getSave('cy@example.com');
check(s1 && s1.rev === 1 && s1.data.pro.hist.length === 2 && !s1.data['world.x'], `A's changes reached the team server through the bridge (rev ${s1 && s1.rev})`);

// Computer B opens: it loads A's save and restarts once from it.
const bootB = await as(lsB, () => bootSync({ win: win(lsB), delay: 50 }));
check(bootB.action === 'pull' && bootB.reload && readLocal(lsB).pro.hist.length === 2 && /Loaded your save/.test(takeSyncNote()), 'computer B loads the save, restarts once, and says so');
const again = await as(lsB, () => bootSync({ win: Object.assign(win(lsB), { sessionStorage: new Mem() }), delay: 50 }));
check(again.action === 'none' && !again.reload, 'B opened again: already in step');

// Both play offline-ish: B saves first, then A (whose copy is older) saves: A merges, keeping B's round.
await as(lsB, async () => { await bootSync({ win: win(lsB), delay: 50 }); store.set('pro', { tier: 3, hist: [...A.pro.hist, h('fromB', 10)] }); await sleep(300); });
check((await st2.getSave('cy@example.com')).rev === 2, 'B\'s round went up');
const r = await as(lsA, async () => { await bootSync({ win: Object.assign(win(lsA), { fetch: async () => { throw new Error('offline'); } }), delay: 100000 }); store.set('pro', { tier: 4, hist: [...A.pro.hist, h('fromA', 11)] }); return 1; });
void r;
// A is back online and sends: the server has rev 2 from B, A last saw rev 1.
const pushA = await as(lsA, async () => { await bootSync({ win: win(lsA), delay: 100000 }); return syncState(); });
const s3 = await st2.getSave('cy@example.com');
const sids = s3.data.pro.hist.map(x => x.sid).join();
check(/fromA/.test(sids) && /fromB/.test(sids) && s3.data.pro.tier === 4, `both computers' rounds kept, the later tier won (${sids}, tier ${s3.data.pro.tier})`);
check(readLocal(lsA).pro.hist.length === 4 && !pushA.meta.dirty, 'A now holds the merged save and is in step');

// Both open at once: B saves, then A's page (opened before that) saves from its older copy. The server answers 409;
// A sends the merge, and a later save from A's older in-memory state still keeps B's round until A reloads.
await as(lsB, async () => { await bootSync({ win: win(lsB), delay: 100000 }); store.set('pro', Object.assign({}, readLocal(lsB).pro, { hist: [...readLocal(lsB).pro.hist, h('liveB', 20)] })); await pushSave(); });
const liveA = await as(lsA, async () => {
  const getOffline = async (u, o) => { if (!o || o.method === 'GET') throw new Error('offline'); return fetch(u, o); };
  await bootSync({ win: Object.assign(win(lsA), { fetch: getOffline }), delay: 100000 });
  const stale = readLocal(lsA).pro;
  store.set('pro', Object.assign({}, stale, { hist: [...stale.hist, h('liveA', 21)] }));
  const first = await pushSave();
  store.set('pro', Object.assign({}, stale, { hist: [...stale.hist, h('liveA', 21), h('liveA2', 22)] })); // still the page's old memory
  const second = await pushSave();
  return { first, second, note: syncState().notes.join(' ') };
});
const s4 = (await st2.getSave('cy@example.com')).data.pro.hist.map(x => x.sid).join();
check(liveA.first.action === 'pushed' && /another computer/.test(liveA.note), `a mid-session conflict merges and says so (${liveA.first.action})`);
check(/liveB/.test(s4) && /liveA2/.test(s4), `a later save from the page's older state keeps the other computer's round (${s4})`);

// No server: the module stays off and the game plays from the browser alone.
_resetSync();
const off = await bootSync({ win: { FDE_CONFIG: undefined, localStorage: new Mem(), sessionStorage: new Mem(), fetch } });
check(off.action === 'off', 'no team server: cloud saves stay off');
void SAVE_KEYS; void pushSave;
await br.close(); await new Promise(r2 => upSrv.close(r2));

console.log(failed ? '\ncloud save tests FAILED' : '\ncloud save tests passed');
process.exit(failed ? 1 : 0);
