// Model gateway: each provider's request shape, the fallback chain, JSON checks, tiers served, logging without
// prompt text, hosted rounds whose every prompt is built on the server (no /sample route), server-side grading, and the bridge with a models file.
//   node tests/server/gateway.test.mjs
import http from 'node:http';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { makeGateway, callProvider } from '../../server/lib/gateway.mjs';
import { createApp } from '../../server/app.mjs';
import { MemoryStore } from '../../server/lib/store.mjs';
import { makeAuth } from '../../server/lib/auth.mjs';
import { loadScenarios } from '../../server/lib/rounds.mjs';
import { createBridge } from '../../server/play.mjs';
import { playStrong } from '../round/core-sim.test.mjs';

let failed = false;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed = true; };
const reply = (status, body) => ({ ok: status < 300, status, text: async () => JSON.stringify(body), json: async () => body });

// ---- request shapes
const seen = [];
const fetchFn = async (url, o) => {
  seen.push({ url, o, body: o && o.body ? JSON.parse(o.body) : null });
  if (url.includes('metadata.google.internal')) return reply(200, { access_token: 'ya29.test' });
  if (url.includes('aiplatform')) return reply(200, { content: [{ type: 'text', text: 'vertex says hi' }], usage: { input_tokens: 10, output_tokens: 3 } });
  if (url.includes('api.anthropic.com')) return reply(200, { content: [{ type: 'text', text: '{"earn":"F1"}' }], usage: { input_tokens: 9, output_tokens: 4 } });
  if (url.includes('api.openai.com') || url.includes('localhost:11434')) return reply(200, { choices: [{ message: { content: 'openai says hi' } }], usage: { prompt_tokens: 5, completion_tokens: 2 } });
  if (url.includes('generativelanguage')) return reply(200, { candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }], usageMetadata: { promptTokenCount: 7, candidatesTokenCount: 2 } });
  return reply(404, {});
};
const env = { ANTHROPIC_API_KEY: 'sk-ant-test', OPENAI_API_KEY: 'sk-oa', GEMINI_API_KEY: 'gem-k', GCP_PROJECT: 'proj' };
const opt = { json: false, maxTokens: 100, ms: 2000, fetchFn, env };
const v = await callProvider({ kind: 'vertex-claude', project: 'p1', region: 'global' }, 'claude-haiku-5-5', 'Hi', opt);
const vs = seen.at(-1);
check(v.text === 'vertex says hi' && vs.url === 'https://aiplatform.googleapis.com/v1/projects/p1/locations/global/publishers/anthropic/models/claude-haiku-5-5:rawPredict' && vs.o.headers.authorization === 'Bearer ya29.test' && vs.body.anthropic_version === 'vertex-2023-10-16' && !('model' in vs.body), 'vertex-claude: global rawPredict URL, Workload Identity token, version in body, no model in body');
await callProvider({ kind: 'vertex-claude', project: 'p1', region: 'us' }, 'm', 'Hi', opt);
check(seen.at(-1).url.startsWith('https://aiplatform.us.rep.googleapis.com/v1/projects/p1/locations/us/'), 'vertex-claude: multi-region host');
const an = await callProvider({ kind: 'anthropic', apiKeyEnv: 'ANTHROPIC_API_KEY' }, 'claude-sonnet-5-5', 'Hi', opt);
check(an.text === '{"earn":"F1"}' && seen.at(-1).o.headers['x-api-key'] === 'sk-ant-test' && seen.at(-1).body.model === 'claude-sonnet-5-5', 'anthropic: key from the environment, model in body');
await callProvider({ kind: 'openai', apiKeyEnv: 'OPENAI_API_KEY' }, 'gpt-x', 'Hi', Object.assign({}, opt, { json: true }));
check(seen.at(-1).url === 'https://api.openai.com/v1/chat/completions' && seen.at(-1).body.response_format.type === 'json_object' && seen.at(-1).o.headers.authorization === 'Bearer sk-oa', 'openai: chat completions, JSON mode for JSON jobs');
await callProvider({ kind: 'openai-compatible', baseUrl: 'http://localhost:11434/v1' }, 'qwen', 'Hi', opt);
check(seen.at(-1).url === 'http://localhost:11434/v1/chat/completions' && !seen.at(-1).o.headers.authorization, 'openai-compatible: local server, no key');
await callProvider({ kind: 'gemini', apiKeyEnv: 'GEMINI_API_KEY' }, 'gemini-x', 'Hi', Object.assign({}, opt, { json: true }));
check(/models\/gemini-x:generateContent$/.test(seen.at(-1).url) && seen.at(-1).o.headers['x-goog-api-key'] === 'gem-k' && seen.at(-1).body.generationConfig.responseMimeType === 'application/json', 'gemini: generateContent with the key in a header, JSON mime type');
let mk = null; try { await callProvider({ kind: 'anthropic', apiKeyEnv: 'NOPE' }, 'm', 'Hi', opt); } catch (e) { mk = e.code; }
check(mk === 'provider_auth', 'a missing key is a clear error');

// ---- chain, validation, tiers, logging
const logs = [];
let calls = 0;
const flaky = async (url, o) => { calls++; if (url.includes('api.anthropic.com')) return reply(529, { error: 'overloaded' }); return fetchFn(url, o); };
const gw = makeGateway({
  label: 'Test models',
  providers: { a: { kind: 'anthropic', apiKeyEnv: 'ANTHROPIC_API_KEY' }, g: { kind: 'gemini', apiKeyEnv: 'GEMINI_API_KEY' }, o: { kind: 'openai', apiKeyEnv: 'OPENAI_API_KEY' } },
  roles: { referee: [{ provider: 'a', model: 'claude-haiku-5-5' }, { provider: 'g', model: 'gemini-x' }], grader: [{ provider: 'o', model: 'gpt-x' }] },
}, { fetchFn: flaky, env, log: l => logs.push(JSON.parse(l)) });
check(gw.tiers().join() === 'quick,complex', 'tiers served = roles configured (voice left scripted)');
const r1 = await gw.call('u', { prompt: 'SECRET PROMPT TEXT', tier: 'quick', json: true });
check(r1.json && r1.json.ok === true && logs.length === 2 && logs[0].ok === false && logs[1].fallback === 1 && logs[1].role === 'referee', 'first provider fails, the next one answers, both logged');
check(!JSON.stringify(logs).includes('SECRET'), 'logs carry no prompt text');
let notJson = null; try { await gw.call('u', { prompt: 'x', tier: 'complex', json: true }); } catch (e) { notJson = e.code; }
check(notJson === 'bad_output', 'a JSON job that gets prose fails (the page falls back to scripted)');
let so = null; try { await gw.call('u', { prompt: 'x', tier: 'default' }); } catch (e) { so = e.code; }
check(so === 'scripted_only', 'a job with no model is scripted_only');
let tl = null; try { await gw.call('u', { prompt: 'x'.repeat(40001), tier: 'quick' }); } catch (e) { tl = e.code; }
check(tl === 'too_large', 'oversized prompt refused');
let bad = null; try { makeGateway({ providers: {}, roles: { referee: [{ provider: 'zz', model: 'm' }] } }); } catch (e) { bad = e.message; }
check(/no provider named zz/.test(bad || ''), 'config with an unknown provider refused at start');

// ---- hosted: page config, server-built prompts (referee, voice, Sam's questions, grader), no /sample
let graderCalls = 0;
const allGw = makeGateway({ label: 'Claude on Google Cloud', providers: { v: { kind: 'vertex-claude', project: 'p' } },
  roles: { referee: [{ provider: 'v', model: 'claude-haiku-5-5' }], voice: [{ provider: 'v', model: 'claude-haiku-5-5' }], grader: [{ provider: 'v', model: 'claude-sonnet-5-5' }] } },
{ fetchFn: async (url, o) => { if (url.includes('metadata')) return reply(200, { access_token: 't' }); const b = JSON.parse(o.body); const p = b.messages[0].content; if (/hiring|rubric|grade/i.test(p)) graderCalls++; return reply(200, { content: [{ type: 'text', text: /hiring|rubric|grade/i.test(p) ? '{}' : 'hosted voice' }], usage: {} }); }, env: {}, log: () => {} });
const dir = mkdtempSync(join(tmpdir(), 'fde-gw-')); const dist = join(dir, 'index.html'); writeFileSync(dist, '<html><head></head><body></body></html>');
const store = new MemoryStore('');
const app = createApp({ store, auth: makeAuth({ mode: 'dev', store }), scenarios: loadScenarios(), dist, gateway: allGw, boardTitle: 'B' });
const srv = http.createServer(app('web')), up = http.createServer(app('upload'));
await new Promise(r => srv.listen(0, '127.0.0.1', r)); await new Promise(r => up.listen(0, '127.0.0.1', r));
const P = srv.address().port, U = up.address().port;
const call = (port, method, path, body, headers = {}) => new Promise(res => { const d = body ? JSON.stringify(body) : null; const q = http.request({ host: '127.0.0.1', port, method, path, headers: Object.assign(d ? { 'content-type': 'application/json' } : {}, headers) }, x => { let s = ''; x.on('data', c => s += c); x.on('end', () => { let j = s; try { j = JSON.parse(s); } catch (e) { /* page */ } res({ status: x.statusCode, body: j }); }); }); if (d) q.write(d); q.end(); });
const page = await call(P, 'GET', '/');
const cfg = JSON.parse(String(page.body).match(/window\.FDE_CONFIG=(\{.*?\});<\/script>/)[1]);
check(cfg.backend === 'server' && cfg.tiers.length === 0 && cfg.serverModels.join() === 'quick,default,complex' && cfg.label === 'Claude on Google Cloud' && cfg.board.on && !cfg.key, 'hosted page: no model jobs of its own, the server runs them, board on, no key in the page');
check((await call(P, 'POST', '/api/v1/sample', { prompt: 'Say hi', tier: 'default' })).status === 404, 'no raw model endpoint: the page can not send its own prompts');
check((await call(U, 'POST', '/api/v1/sample', { prompt: 'Say hi', tier: 'default' }, { authorization: 'Bearer fde_' + 'x'.repeat(30) })).status !== 200, 'the upload surface never serves model calls');
const sc = loadScenarios().get('fs-onboard-01'), strong = playStrong(sc);
const st = await call(P, 'POST', '/api/v1/rounds', { scenario_id: sc.id });
for (const l of strong.log.filter(l => l.q)) await call(P, 'POST', `/api/v1/rounds/${st.body.round_id}/ask`, { to: l.to, question: l.q });
const one = await call(P, 'POST', '/api/v1/rounds', { scenario_id: 'ins-claims-00' });
const v1 = await call(P, 'POST', `/api/v1/rounds/${one.body.round_id}/ask`, { to: loadScenarios().get('ins-claims-00').cast[0].id, question: 'What does a normal week look like for you?' });
check(v1.status === 200 && v1.body.voiced === true && v1.body.line === 'hosted voice', `hosted ask: the server builds the voice prompt and answers (${v1.body.kind})`);
const nv = await call(P, 'POST', `/api/v1/rounds/${one.body.round_id}/ask`, { to: loadScenarios().get('ins-claims-00').cast[0].id, question: 'And on a busy week?', voice: false });
check(nv.status === 200 && nv.body.voiced === false, 'local play can ask for the line unvoiced (its own CLI voices it)');
const pq = await call(P, 'POST', `/api/v1/rounds/${st.body.round_id}/probes`, { round: JSON.parse(JSON.stringify(strong)) });
check(pq.status === 200 && pq.body.probes.length >= 1, `Sam's questions built on the server (${pq.body.src})`);
const sub = await call(P, 'POST', `/api/v1/rounds/${st.body.round_id}/submit`, { round: JSON.parse(JSON.stringify(strong)) });
check(sub.status === 200 && typeof sub.body.result.avg === 'number' && graderCalls === 1, `ranked round scored on the server, its grader called once (${graderCalls})`);
await new Promise(r => srv.close(r)); await new Promise(r => up.close(r));

// ---- local play with a models file (your own API key, e.g. Gemini per question)
const b = createBridge({ gateway: gw, dist, quiet: true });
const bu = await b.listen(0), bp = new URL(bu).port;
check(b.config().tiers.join() === 'quick,complex' && /with your API key/.test(b.config().label), 'bridge with a models file serves the configured jobs');
const viaB = await call(bp, 'POST', '/bridge/v1/sample', { prompt: 'q', tier: 'quick', json: true }, { host: `127.0.0.1:${bp}`, 'x-fde-key': b.key });
check(viaB.status === 200 && viaB.body.json && viaB.body.json.ok === true, 'bridge answers through the gateway');
await b.close();

console.log(failed ? '\ngateway tests FAILED' : '\ngateway tests passed');
process.exit(failed ? 1 : 0);
