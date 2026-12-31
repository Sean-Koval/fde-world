// Team server: server-side discovery and scoring, the store, upload tokens, IAP sign-in, ranked rounds,
// practice uploads, the leaderboard, both surfaces, and local play uploading through the bridge.
//   node tests/server/server.test.mjs            (memory store)
//   TEST_DATABASE_URL=postgres://... node tests/server/server.test.mjs   (also runs the Postgres store)
import { isDeepStrictEqual } from 'node:util';
import http from 'node:http';
import { generateKeyPairSync, sign as cryptoSign } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadScenarios, publicPack, replay, scoreRound } from '../../server/lib/rounds.mjs';
import { MemoryStore, openStore, hashToken } from '../../server/lib/store.mjs';
import { makeAuth, verifyIap, _setIapKeys } from '../../server/lib/auth.mjs';
import { createApp } from '../../server/app.mjs';
import { createBridge } from '../../server/play.mjs';
import { playStrong, playWeak } from '../round/core-sim.test.mjs';

let failed = false;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed = true; };
const SC = loadScenarios();
const sid = 'ins-claims-00', sc = SC.get(sid);

/* ---------- server-side rounds ---------- */
const pack = publicPack(sc), packTxt = JSON.stringify(pack);
check(pack.facts.length === 0 && !('answer_key' in pack) && !('samples' in pack) && !('checks' in pack) && sc.facts.every(f => !packTxt.includes(f.text.slice(0, 40))), 'round pack: brief, cast and news as told; no fact text, keys, samples or checks');
const strong = playStrong(sc), local = await scoreRound(sc, JSON.parse(JSON.stringify(strong)), null);
const rep = replay(sc, JSON.parse(JSON.stringify(strong)));
const server = await scoreRound(sc, rep.R, null);
check(Math.abs(server.avg - local.avg) < 0.01 && rep.R.found.length === strong.found.length, `replayed strong round scores the same on the server (${server.avg} vs ${local.avg}, ${rep.asked} questions)`);
const cheat = JSON.parse(JSON.stringify(playWeak(sc))); cheat.found = sc.facts.map(f => f.id);
const repC = replay(sc, cheat);
check(repC.R.found.filter(id => sc.facts.some(f => f.id === id)).length < sc.facts.length / 2, `a client claiming every fact gets only what its questions earned (${repC.R.found.length})`);
const spam = { log: Array.from({ length: 60 }, (_, i) => ({ to: sc.cast[0].id, q: 'What does your team do every day, part ' + i + '?' })) };
const repS = replay(sc, spam);
const paidS = repS.R.log.filter(l => l.q && !l.free && l.kind !== 'aside').length; // small talk about someone's day is free
check(paidS <= sc.brief.question_budget && repS.R.budget <= 0 && repS.ignored > 0, `questions past the budget are ignored (${repS.asked} asked, ${paidS} paid, ${repS.ignored} ignored)`);
let big = null; try { replay(sc, { exec: 'x'.repeat(200000), design: { flow: 'y'.repeat(50000) }, plan: { parts: Array(40).fill('z'.repeat(3900)) } }); } catch (e) { big = e.code; }
check(big === 'too_large', 'oversized card text refused');

/* ---------- IAP ---------- */
const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const jwk = Object.assign(publicKey.export({ format: 'jwk' }), { kid: 'k1', alg: 'ES256' });
_setIapKeys({ k1: jwk });
const AUD = '/projects/123/global/backendServices/456';
const jwt = (claims, kid = 'k1') => {
  const enc = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const head = enc({ alg: 'ES256', kid }), body = enc(claims);
  const sig = cryptoSign('sha256', Buffer.from(head + '.' + body), { key: privateKey, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  return `${head}.${body}.${sig}`;
};
const t = Math.floor(Date.now() / 1000);
const good = jwt({ iss: 'https://cloud.google.com/iap', aud: AUD, email: 'Sean@Example.com', iat: t - 5, exp: t + 600 });
check(await verifyIap(good, AUD) === 'sean@example.com', 'IAP header verified (signature, issuer, audience, expiry)');
check(await verifyIap(jwt({ iss: 'https://cloud.google.com/iap', aud: '/other', email: 'a@b.c', iat: t, exp: t + 600 }), AUD) === null, 'IAP header for another backend refused');
check(await verifyIap(jwt({ iss: 'https://cloud.google.com/iap', aud: AUD, email: 'a@b.c', iat: t - 7200, exp: t - 3600 }), AUD) === null, 'expired IAP header refused');
const parts = good.split('.'); const forged = parts[0] + '.' + Buffer.from(JSON.stringify({ iss: 'https://cloud.google.com/iap', aud: AUD, email: 'boss@example.com', iat: t, exp: t + 600 })).toString('base64url') + '.' + parts[2];
check(await verifyIap(forged, AUD) === null, 'IAP header with a changed email refused');
check(await verifyIap(jwt({ iss: 'https://cloud.google.com/iap', aud: AUD, email: 'a@b.c', iat: t, exp: t + 600 }, 'nokey'), AUD) === null, 'IAP header signed with an unknown key refused');

/* ---------- the app, end to end ---------- */
async function runApp(store, label) {
  const auth = makeAuth({ mode: 'dev', store });
  const app = createApp({ store, auth, scenarios: SC, dist: '/nonexistent', boardTitle: 'Test board' });
  const web = http.createServer(app('web')), up = http.createServer(app('upload'));
  await new Promise(r => web.listen(0, '127.0.0.1', r)); await new Promise(r => up.listen(0, '127.0.0.1', r));
  const W = web.address().port, U = up.address().port;
  const call = (port, method, path, body, headers = {}) => new Promise((resolve, reject) => {
    const data = body === undefined ? null : JSON.stringify(body);
    const req = http.request({ host: '127.0.0.1', port, method, path, headers: Object.assign(data ? { 'content-type': 'application/json' } : {}, headers) }, res => {
      let s = ''; res.on('data', d => s += d); res.on('end', () => { let j = null; try { j = JSON.parse(s); } catch (e) { j = s; } resolve({ status: res.statusCode, body: j }); });
    });
    req.on('error', reject); if (data) req.write(data); req.end();
  });
  const L = s => `${label}: ${s}`;
  // tokens: only a signed-in person on the web surface makes them
  const sean = { 'x-fde-dev-user': 'sean@example.com' }, ana = { 'x-fde-dev-user': 'ana@example.com' };
  const tk = await call(W, 'POST', '/api/v1/tokens', { label: 'laptop' }, sean);
  check(tk.status === 200 && /^fde_/.test(tk.body.token), L('signed-in person makes an upload token'));
  const bearer = { authorization: 'Bearer ' + tk.body.token };
  check((await call(U, 'POST', '/api/v1/tokens', {}, bearer)).status === 404, L('upload surface can not make tokens'));
  check((await call(U, 'POST', '/api/v1/practice', { scenario_id: sid, round: {} })).status === 401, L('upload surface needs a token'));
  check((await call(U, 'POST', '/api/v1/practice', { scenario_id: sid, round: {} }, { authorization: 'Bearer fde_' + 'x'.repeat(30) })).status === 401, L('unknown token refused'));
  check((await call(U, 'GET', '/board')).status === 404, L('upload surface serves no pages'));
  // practice upload: re-scored from the questions, self-reported board
  const pr = await call(U, 'POST', '/api/v1/practice', { scenario_id: sid, client: { backend: 'codex', model: 'gpt-x' }, round: JSON.parse(JSON.stringify(strong)), local_result: { avg: 3.9, verdict: 'Strong hire' } }, bearer);
  check(pr.status === 200 && pr.body.board === 'self_reported' && Math.abs(pr.body.server.avg - local.avg) < 0.01 && pr.body.local.avg === 3.9, L(`practice upload re-scored on the server (${pr.body.server && pr.body.server.avg})`));
  const cheatUp = await call(U, 'POST', '/api/v1/practice', { scenario_id: sid, round: cheat, local_result: { avg: 4, verdict: 'Strong hire' } }, bearer);
  check(cheatUp.status === 200 && cheatUp.body.server.avg < 2.75, L(`an edited round keeps its real score on the server (${cheatUp.body.server.avg})`));
  // ranked: start, ask the strong questions, submit cards
  const st = await call(W, 'POST', '/api/v1/rounds', { scenario_id: sid }, ana);
  check(st.status === 200 && st.body.round_id && !JSON.stringify(st.body.pack).includes(sc.facts[0].text.slice(0, 40)), L('ranked round starts with the public pack only'));
  const rid = st.body.round_id;
  let earned = 0;
  const ask = (body, who = ana) => call(W, 'POST', `/api/v1/rounds/${rid}/ask`, body, who);
  let i = 0;
  for (const l of strong.log.filter(l => l.q)) {
    const body = { to: l.to, question: l.q, request_id: 'question.' + ++i };
    const a = await ask(body);
    if (a.status === 200) earned += a.body.hits.length;
    if (i === 1) {
      check(isDeepStrictEqual(a, await ask(body)), L('lost reply returns the same facts and budget'));
      check((await ask({ ...body, question: 'Changed question?' })).status === 409, L('a retry key cannot be used to change a question'));
      check((await ask(body, sean)).status === 404, L('replaying another player’s ask is refused'));
    }
  }
  check((await store.getRanked(rid)).state.log.filter(l => l.q).length === i, L('retries do not spend another question'));
  check(earned >= strong.found.filter(id => !String(id).startsWith('S')).length - 1, L(`server referee earned the facts (${earned})`));
  check((await call(W, 'POST', `/api/v1/rounds/${rid}/ask`, { to: sc.cast[0].id, question: 'Hi?' }, sean)).status === 404, L('another player can not use my ranked round'));
  check((await call(W, 'POST', `/api/v1/rounds/${rid}/ask`, { to: 'nobody', question: 'Hi?' }, ana)).status === 400, L('question to someone not in the cast refused'));
  const cards = JSON.parse(JSON.stringify(strong)); cards.found = []; cards.log = [];
  const submit = (body, who = ana) => call(W, 'POST', `/api/v1/rounds/${rid}/submit`, body, who);
  const request = { round: cards, request_id: 'finish.1' };
  const [sub, retry] = await Promise.all([submit(request), submit(request)]);
  check(isDeepStrictEqual(sub, retry) && isDeepStrictEqual(sub, await submit(request)), L('simultaneous and late retries recover the original submission'));
  check((await submit({ ...request, round: {} })).status === 409, L('replay rejects a different submission'));
  check((await submit({ ...request, request_id: 'finish.2' })).status === 409, L('a different submission key cannot recover answers'));
  check((await submit(request, sean)).status === 404, L('another player cannot recover a submission'));
  check((await store.myRounds('ana@example.com')).length === 1, L('only one board row for a retried submission'));
  // Requests that overlap: neither undoes the other, and a slow one never reopens a round that was handed in meanwhile.
  {
    const o = (await call(W, 'POST', '/api/v1/rounds', { scenario_id: sc.id, practice: true }, ana)).body.round_id, go = (op, body) => call(W, 'POST', `/api/v1/rounds/${o}/${op}`, body, ana);
    const [q, h, r, p] = await Promise.all([go('ask', { to: strong.log.find(l => l.q).to, question: strong.log.find(l => l.q).q, request_id: 'race.1' }), go('hint', { mode: 'easy' }), go('react', { card: 'problem', round: cards }), go('probes', { round: cards })]);
    const st2 = (await store.getRanked(o)).state, S2 = typeof st2 === 'string' ? JSON.parse(st2) : st2;
    check([q, h, r, p].every(x => x.status === 200) && S2.log.filter(l => l.q).length === 1 && S2.hints.length === h.body.hints.length && !!S2.reacts?.problem && S2.probes.length > 0 && S2.srvMeta.rev === 4, L(`four overlapping requests all count (${[q, h, r, p].map(x => x.status).join(' ')}, saved ${S2.srvMeta.rev} times)`));
    const orig = store.commitRanked.bind(store); let slow; const gate = new Promise(r => { slow = r; }); let first = true;
    store.commitRanked = async (...a) => { if (first) { first = false; await gate; } return orig(...a); };
    const late = go('step', { what: 'cases', arg: {}, round: cards }), done = new Promise(r => setTimeout(r, 60)).then(() => go('submit', { round: cards, request_id: 'race.done' }));
    const d = await done; slow(); const l = await late; store.commitRanked = orig;
    const end = await store.getRanked(o); check(d.status === 200 && l.status === 409 && l.body.error === 'round_closed' && end.status === 'done' && !!(typeof end.state === 'string' ? JSON.parse(end.state) : end.state).srvMeta.submission, L(`a slow step can't reopen a round that was handed in (${l.status} ${l.body.error})`));
    check(isDeepStrictEqual((await go('submit', { round: cards, request_id: 'race.done' })).body, d.body), L('and its result can still be fetched again'));
  }
  check(sub.status === 200 && sub.body.board === 'ranked' && Math.abs(sub.body.result.avg - local.avg) < 0.3 && sub.body.result.fin && sub.body.result.gap, L(`ranked round scored by the server with the full debrief (${sub.body.result && sub.body.result.avg} vs local ${local.avg})`));
  check((await call(W, 'POST', `/api/v1/rounds/${rid}/submit`, { round: cards }, ana)).status === 409, L('a ranked round is scored once'));
  check(sub.body.scenario && sub.body.scenario.facts.length === sc.facts.length && sub.body.scenario.answer_key, L('the full scenario comes with the debrief'));
  // mid-round help that needs the fact sheet: hints, reactions, Sam's questions
  const sid2 = 'fs-onboard-01', sc2 = SC.get(sid2);
  const r2 = await call(W, 'POST', '/api/v1/rounds', { scenario_id: sid2 }, ana);
  check(r2.status === 200 && r2.body.counts === true && r2.body.hint_left > 0, L(`a fresh scenario counts for the ranked board (${r2.body.hint_left} hint targets)`));
  const h = await call(W, 'POST', `/api/v1/rounds/${r2.body.round_id}/hint`, { mode: 'easy' }, ana);
  check(h.status === 200 && h.body.hints.length === 1 && h.body.hint && typeof h.body.hint_left === 'number', L('hint from the server'));
  const strong2 = playStrong(sc2), cards2 = JSON.parse(JSON.stringify(strong2));
  const rp = await call(W, 'POST', `/api/v1/rounds/${r2.body.round_id}/react`, { card: 'problem', round: cards2 }, ana);
  check(rp.status === 200 && rp.body.reaction && rp.body.reaction.line, L(`problem card reaction from the server (${rp.body.reaction && rp.body.reaction.tone})`));
  const pb = await call(W, 'POST', `/api/v1/rounds/${r2.body.round_id}/probes`, { round: cards2 }, ana);
  check(pb.status === 200 && pb.body.probes.length >= 1 && pb.body.src === 'script' && typeof pb.body.judge_q === 'string', L(`Sam's questions from the server (${pb.body.probes && pb.body.probes.length})`));
  const sm = await call(W, 'POST', `/api/v1/rounds/${r2.body.round_id}/react`, { card: 'sam', round: cards2 }, ana);
  check(sm.status === 200 && sm.body.reaction && sm.body.reaction.overall, L('Sam reacts to the answers on the server'));
  // seen rule: after the full scenario is opened (practice play, or a debrief), a later round on it is not ranked
  const op = await call(W, 'POST', `/api/v1/scenarios/${sid2}/open`, {}, ana);
  check(op.status === 200 && op.body.scenario && op.body.scenario.facts.length === sc2.facts.length, L('opening the full scenario for practice play'));
  const r3 = await call(W, 'POST', '/api/v1/rounds', { scenario_id: sid2 }, ana);
  check(r3.status === 200 && r3.body.counts === false, L('a scenario already seen starts a round that will not count'));
  const s3 = await call(W, 'POST', `/api/v1/rounds/${r3.body.round_id}/submit`, { round: cards2 }, ana);
  check(s3.status === 200 && s3.body.board === 'self_reported' && s3.body.why === 'seen_before', L('it lands on the self-reported board, marked seen before'));
  const r4 = await call(W, 'POST', '/api/v1/rounds', { scenario_id: sid, practice: true }, ana);
  const s4 = await call(W, 'POST', `/api/v1/rounds/${r4.body.round_id}/submit`, { round: cards }, ana);
  check(s4.status === 200 && s4.body.board === 'self_reported' && s4.body.why === 'practice', L('a practice server round lands on the self-reported board'));
  // the token works on the web surface too (round API), and ranked via upload surface
  const st2 = await call(U, 'POST', '/api/v1/rounds', { scenario_id: sid }, bearer);
  check(st2.status === 200, L('local play can start a ranked round with its token'));
  // leaderboard
  const lb = await call(W, 'GET', '/api/v1/leaderboard?board=ranked&window=week', undefined, ana);
  check(lb.status === 200 && lb.body.rows.length === 1 && lb.body.rows[0].name === 'ana' && lb.body.rows[0].me && !JSON.stringify(lb.body).includes('@'), L('ranked board: one row, my row marked, no email addresses'));
  const lbs = await call(U, 'GET', '/api/v1/leaderboard?board=self_reported&window=all', undefined, bearer);
  const seanRow = (lbs.body.rows || []).find(r => r.name === 'sean');
  check(lbs.status === 200 && seanRow && seanRow.rounds === 2, L('self-reported board has the practice uploads'));
  await call(W, 'POST', '/api/v1/profile', { name: 'Sean K <script>' }, sean);
  const lb2 = await call(W, 'GET', '/api/v1/leaderboard?board=self_reported&window=all', undefined, sean);
  check(lb2.body.rows.some(r => r.name === 'Sean K script'), L('display name cleaned'));
  // writes: JSON only, same origin
  check((await call(W, 'POST', '/api/v1/rounds', { scenario_id: sid }, Object.assign({ origin: 'https://evil.example' }, ana))).status === 403, L('write from another website refused'));
  const form = await new Promise(r => { const q = http.request({ host: '127.0.0.1', port: W, method: 'POST', path: '/api/v1/rounds', headers: Object.assign({ 'content-type': 'text/plain' }, ana) }, x => { x.resume(); x.on('end', () => r(x.statusCode)); }); q.end('{}'); });
  check(form === 415, L('non-JSON write refused'));
  check((await call(W, 'POST', '/api/v1/sample', { prompt: 'x' }, ana)).status === 404, L('no model endpoint without a gateway'));
  // local play: bridge -> upload surface
  const dir = mkdtempSync(join(tmpdir(), 'fde-sv-')); const dist = join(dir, 'i.html'); writeFileSync(dist, '<html><head></head></html>');
  const b = createBridge({ backend: 'claude-code', model: 'sonnet', dist, runFn: async () => ({ text: '' }), quiet: true, board: { url: `http://127.0.0.1:${U}`, token: tk.body.token } });
  const bu = await b.listen(0); const bp = new URL(bu).port;
  const via = await call(bp, 'POST', '/bridge/v1/board/practice', { scenario_id: sid, round: JSON.parse(JSON.stringify(strong)) }, { host: `127.0.0.1:${bp}`, 'x-fde-key': b.key });
  check(via.status === 200 && via.body.board === 'self_reported', L('local play uploads through the bridge'));
  const mine = await call(W, 'GET', '/api/v1/me', undefined, sean);
  check(mine.body.rounds.some(r => r.backend === 'claude-code' && r.model === 'sonnet'), L('the upload records which CLI and model played'));
  await b.close();
  await new Promise(r => web.close(r)); await new Promise(r => up.close(r));
}

const dataFile = join(mkdtempSync(join(tmpdir(), 'fde-store-')), 'store.json');
const mem = new MemoryStore(dataFile);
await runApp(mem, 'file store');
const saved = readFileSync(dataFile, 'utf8');
check(!/fde_[A-Za-z0-9_-]{20}/.test(saved) && Object.keys(JSON.parse(saved).tokens).every(h => /^[0-9a-f]{64}$/.test(h)), 'tokens are stored only as hashes');
const reopened = new MemoryStore(dataFile);
check((await reopened.board({ board: 'self_reported' })).length === 2 && await reopened.hasSeen('ana@example.com', 'fs-onboard-01'), 'file store keeps the board and what each player has seen across restarts');

if (process.env.TEST_DATABASE_URL) {
  const pg = await openStore({ databaseUrl: process.env.TEST_DATABASE_URL });
  await pg.q('truncate rounds, live_rounds, tokens, players cascade');
  await runApp(pg, 'postgres');
  const tok = await pg.q('select hash from tokens'); check(tok.rows.every(r => /^[0-9a-f]{64}$/.test(r.hash)), 'postgres: tokens stored only as hashes');
  await pg.pool.end();
} else console.log('skip postgres store (set TEST_DATABASE_URL to run it)');

console.log(failed ? '\nserver tests FAILED' : '\nserver tests passed');
process.exit(failed ? 1 : 0);
