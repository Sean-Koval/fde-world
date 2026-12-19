// Local bridge: CLI command lines, output parsing, a fake CLI run end to end, and the bridge's locks
// (host, origin, per-launch key, tiers, size, rate), plus the page side (core/backend.js, core/ai.js).
//   node tests/server/bridge.test.mjs
import { mkdtempSync, writeFileSync, chmodSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import http from 'node:http';
import { buildArgs, parseOutput, runCli, makeRunner, CLIS, SYSTEM } from '../../server/lib/cli.mjs';
import { createBridge } from '../../server/play.mjs';
import { readConfig, httpSample, streamPost, parseJSON } from '../../game/src/core/backend.js';
import { AI, connectAI, aiServes, aiLabel } from '../../game/src/core/ai.js';

let failed = false;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed = true; };

/* ---------- command lines ---------- */
const cc = buildArgs('claude-code', { json: true, model: 'opus' });
check(cc.includes('--input-format') && cc[cc.indexOf('--input-format') + 1] === 'stream-json' && cc[cc.indexOf('--output-format') + 1] === 'stream-json', 'claude-code: one stream-json message in, stream-json out');
check(cc[0] === '-p' && cc.includes('--tools') && cc[cc.indexOf('--tools') + 1] === '', 'claude-code: print mode, every tool off (--tools "")');
check(cc[cc.indexOf('--permission-mode') + 1] === 'dontAsk' && cc.includes('--strict-mcp-config') && cc.includes('--no-session-persistence'), 'claude-code: dontAsk, no MCP servers, no saved session');
check(cc[cc.indexOf('--system-prompt') + 1] === SYSTEM && cc.includes('--json-schema') && cc[cc.indexOf('--model') + 1] === 'opus', 'claude-code: replaced system prompt, JSON schema for JSON jobs, model');
check(!cc.includes('--bare'), 'claude-code: no --bare (it ignores subscription sign-in)');
check(!buildArgs('claude-code', {}).includes('--json-schema') && buildArgs('claude-code', {}).includes('--include-partial-messages') && !cc.includes('--include-partial-messages'), 'claude-code: text jobs stream partial text, JSON jobs use a schema');
const sl = ['{"type":"system"}', '{"type":"stream_event","event":{"type":"content_block_delta","delta":{"type":"text_delta","text":"Hi"}}}', JSON.stringify({ type: 'result', is_error: false, result: 'Hi there', modelUsage: { m: {} } })].join('\n');
check(parseOutput('claude-code', sl).text === 'Hi there', 'claude-code: the result line of a stream is the answer');
const cx = buildArgs('codex', { model: 'gpt-x', outFile: '/tmp/o.txt' });
check(cx[0] === 'exec' && cx[cx.indexOf('--sandbox') + 1] === 'read-only' && cx.includes('--skip-git-repo-check') && cx.includes('--ephemeral') && cx.includes('--ignore-user-config'), 'codex: exec, read-only sandbox, no repo check, no session files, no user config (no MCP servers)');
check(cx[cx.indexOf('-o') + 1] === '/tmp/o.txt' && cx.at(-1) === '-' && cx[cx.indexOf('-m') + 1] === 'gpt-x', 'codex: final message to a file, prompt on stdin, model');
check(buildArgs('antigravity', {})[0] === '-p', 'antigravity: agy -p');
check(CLIS.antigravity.tiers.join() === 'complex', 'antigravity serves only the once-a-round grader');
check(CLIS['claude-code'].tiers.length === 3 && CLIS.codex.tiers.length === 3, 'Claude Code and Codex serve every job');

/* ---------- output parsing ---------- */
const p1 = parseOutput('claude-code', JSON.stringify({ type: 'result', is_error: false, result: '{"earn":"F1"}', structured_output: { earn: 'F1' }, modelUsage: { 'claude-opus-5-5': {} } }));
check(p1.json && p1.json.earn === 'F1' && p1.model === 'claude-opus-5-5', 'claude-code: structured_output and model read');
let threw = null; try { parseOutput('claude-code', JSON.stringify({ is_error: true, result: 'Not logged in. Please run /login' })); } catch (e) { threw = e.code; }
check(threw === 'not_signed_in', 'claude-code: a sign-in error becomes not_signed_in');
const jl = ['{"type":"thread.started"}', '{"type":"item.completed","item":{"type":"agent_message","text":"first"}}', '{"type":"item.completed","item":{"type":"agent_message","text":"Hello there."}}', '{"type":"turn.completed"}'].join('\n');
check(parseOutput('codex', jl, null).text === 'Hello there.', 'codex: last agent message from JSON lines');
check(parseOutput('codex', 'ignored', ' from file \n').text === 'from file', 'codex: the -o file wins');
check(parseOutput('antigravity', '{"response":"Graded."}').text === 'Graded.', 'antigravity: text from its JSON');

/* ---------- a fake CLI, run for real ---------- */
const binDir = mkdtempSync(join(tmpdir(), 'fde-fakecli-'));
const fake = join(binDir, 'fakeclaude');
// Like Claude Code in stream-json mode: start-up takes a moment (FAKE_START_MS), then it waits for one message on
// stdin, streams text deltas when asked for partial messages, and ends with a result line.
writeFileSync(fake, `#!/usr/bin/env node
const t0=Date.now(); const startMs=+(process.env.FAKE_START_MS||0);
const out=v=>process.stdout.write(JSON.stringify(v)+'\\n');
out({type:'system',subtype:'init'});
let s=''; process.stdin.on('data',d=>s+=d); process.stdin.on('end',()=>setTimeout(()=>{
  const fs=require('fs'); const files=fs.readdirSync(process.cwd());
  const a=process.argv.slice(2);
  let msg=''; try { msg=JSON.parse(s.trim().split('\\n')[0]).message.content[0].text; } catch(e) { msg='NOT STREAM-JSON:'+s; }
  if (a.includes('--json-schema')) out({type:'result',is_error:false,result:'',structured_output:{cwdFiles:files.length,cwd:process.cwd(),toolsOff:a[a.indexOf('--tools')+1]===''},modelUsage:{fake:{}}});
  else { const t='echo:'+msg.slice(0,20); if (a.includes('--include-partial-messages')) for (const part of [t.slice(0,6),t.slice(6)]) out({type:'stream_event',event:{type:'content_block_delta',index:0,delta:{type:'text_delta',text:part}}}); out({type:'result',is_error:false,result:t}); }
}, Math.max(0, startMs-(Date.now()-t0))));`);
chmodSync(fake, 0o755);
const fakeCodex = join(binDir, 'fakecodex');
writeFileSync(fakeCodex, `#!/usr/bin/env node
let s=''; process.stdin.on('data',d=>s+=d); process.stdin.on('end',()=>{ const a=process.argv.slice(2); const o=a[a.indexOf('-o')+1]; require('fs').writeFileSync(o, s.includes('You generate text') ? 'rules-first' : 'no-rules'); });`);
chmodSync(fakeCodex, 0o755);
const slow = join(binDir, 'slow'); writeFileSync(slow, '#!/usr/bin/env node\nsetTimeout(()=>{}, 10000);'); chmodSync(slow, 0o755);
const r1 = await runCli('claude-code', 'Hello, who are you?', { bin: fake });
check(r1.text === 'echo:Hello, who are you?', 'fake Claude Code: prompt on stdin, text back');
const r2 = await runCli('claude-code', 'json please', { bin: fake, json: true });
check(r2.json && r2.json.cwdFiles === 0 && /fde-play-/.test(r2.json.cwd) && r2.json.toolsOff, 'fake Claude Code: runs in an empty temporary folder, tools off');
// Warm start: a process started ahead waits for its prompt, so the call skips the start-up.
const runner = makeRunner({ env: Object.assign({}, process.env, { FAKE_START_MS: '600' }) });
let tc = Date.now(); const cold = await runner('claude-code', 'cold one', { bin: fake }); const coldMs = Date.now() - tc;
await new Promise(r => setTimeout(r, 900)); // the replacement has started meanwhile
tc = Date.now(); const warmR = await runner('claude-code', 'warm one', { bin: fake }); const warmMs = Date.now() - tc;
check(cold.text === 'echo:cold one' && !cold.warm && warmR.text === 'echo:warm one' && warmR.warm && runner.stats.warm === 1, 'a started process waits for the next prompt and answers it');
check(coldMs >= 550 && warmMs < 300, `warm call skips the start-up (cold ${coldMs} ms, warm ${warmMs} ms)`);
const parts = []; const st = await runner('claude-code', 'stream me', { bin: fake, onText: t => parts.push(t) });
check(parts.length === 2 && parts[1] === st.text && st.text === 'echo:stream me', `text jobs stream their words (${parts.join(' | ')})`);
runner.close();
const r3 = await runCli('codex', 'Say hi', { bin: fakeCodex });
check(r3.text === 'rules-first', 'fake Codex: game rules go in front of the prompt, answer read from -o');
let to = null; try { await runCli('claude-code', 'x', { bin: slow, timeoutMs: 300 }); } catch (e) { to = e.code; }
check(to === 'timeout', 'a CLI that hangs is stopped at the time limit');
let ni = null; try { await runCli('claude-code', 'x', { bin: join(binDir, 'nope') }); } catch (e) { ni = e.code; }
check(ni === 'not_installed', 'a missing CLI says not_installed');

/* ---------- the bridge ---------- */
const distDir = mkdtempSync(join(tmpdir(), 'fde-dist-'));
mkdirSync(distDir, { recursive: true });
const dist = join(distDir, 'index.html');
writeFileSync(dist, '<!doctype html><html><head><title>t</title></head><body>game</body></html>');
const calls = [];
const runFn = async (kind, prompt, o) => { calls.push({ kind, prompt, o }); if (prompt === 'boom') throw Object.assign(new Error('x'), { code: 'not_signed_in' }); return { text: 'said: ' + prompt, json: o.json ? { earn: null } : undefined, ms: 5 }; };
const b = createBridge({ backend: 'claude-code', model: 'sonnet', dist, runFn, quiet: true, perMinute: 6 });
const base = await b.listen(0);
const port = new URL(base).port;
const raw = (method, path, { headers = {}, body } = {}) => new Promise((resolve, reject) => {
  const req = http.request({ host: '127.0.0.1', port, method, path, headers }, res => { let s = ''; res.on('data', d => s += d); res.on('end', () => resolve({ status: res.statusCode, body: s, headers: res.headers })); });
  req.on('error', reject); if (body) req.write(body); req.end();
});
const H = (extra = {}) => Object.assign({ host: `127.0.0.1:${port}`, 'content-type': 'application/json', 'x-fde-key': b.key }, extra);
const page = await raw('GET', '/', { headers: { host: `127.0.0.1:${port}` } });
const cfgM = page.body.match(/window\.FDE_CONFIG=(\{.*?\});<\/script>/);
const cfg = cfgM && JSON.parse(cfgM[1]);
check(page.status === 200 && cfg && cfg.backend === 'bridge' && cfg.key === b.key && cfg.tiers.length === 3 && /Claude Code \(sonnet\)/.test(cfg.label), 'page served with its bridge config injected in <head>');
check(page.headers['x-frame-options'] === 'DENY', 'page can not be framed by another site');
check((await raw('GET', '/', { headers: { host: `evil.example:${port}` } })).status === 403, 'wrong Host header refused (DNS rebinding)');
const body = JSON.stringify({ prompt: 'Hi', tier: 'default' });
check((await raw('POST', '/bridge/v1/sample', { headers: H({ 'x-fde-key': 'wrong' }), body })).status === 403, 'call without the per-launch key refused');
check((await raw('POST', '/bridge/v1/sample', { headers: H({ origin: 'https://evil.example' }), body })).status === 403, 'call from another website refused');
check((await raw('POST', '/bridge/v1/sample', { headers: H({ 'content-type': 'text/plain' }), body })).status === 415, 'non-JSON call refused (no simple cross-site form posts)');
const ok = await raw('POST', '/bridge/v1/sample', { headers: H({ origin: `http://127.0.0.1:${port}` }), body });
check(ok.status === 200 && JSON.parse(ok.body).text === 'said: Hi' && calls.at(-1).o.model === 'sonnet', 'sample call reaches the CLI with the chosen model');
const okJ = JSON.parse((await raw('POST', '/bridge/v1/sample', { headers: H(), body: JSON.stringify({ prompt: 'Ref', tier: 'quick', json: true }) })).body);
check(okJ.json && 'earn' in okJ.json && calls.at(-1).o.json === true, 'JSON jobs ask the CLI for JSON');
check((await raw('POST', '/bridge/v1/sample', { headers: H(), body: JSON.stringify({ prompt: 'x'.repeat(40001) }) })).status === 413, 'oversized prompt refused');
const bad = await raw('POST', '/bridge/v1/sample', { headers: H(), body: JSON.stringify({ prompt: 'boom' }) });
check(bad.status === 502 && JSON.parse(bad.body).error === 'not_signed_in', 'CLI sign-in error passed to the page as a code');
let limited = 0; for (let i = 0; i < 4; i++) if ((await raw('POST', '/bridge/v1/sample', { headers: H(), body })).status === 429) limited++;
check(limited >= 1, 'calls per minute are capped');
check((await raw('POST', '/bridge/v1/board/practice', { headers: H(), body: '{}' })).status === 409, 'no team board unless started with --server');
await b.close();

const ag = createBridge({ backend: 'antigravity', dist, runFn, quiet: true });
const agBase = await ag.listen(0); const agPort = new URL(agBase).port;
const agReq = (tier) => new Promise(res => { const r = http.request({ host: '127.0.0.1', port: agPort, method: 'POST', path: '/bridge/v1/sample', headers: { host: `127.0.0.1:${agPort}`, 'content-type': 'application/json', 'x-fde-key': ag.key } }, x => { let s = ''; x.on('data', d => s += d); x.on('end', () => res({ status: x.statusCode, body: s })); }); r.end(JSON.stringify({ prompt: 'p', tier })); });
check((await agReq('quick')).status === 409 && (await agReq('default')).status === 409, 'Antigravity bridge refuses per-question referee and voice calls');
check((await agReq('complex')).status === 200, 'Antigravity bridge serves the round grader');
check(ag.config().tiers.join() === 'complex', 'Antigravity page config lists only the grader');
await ag.close();

// Streaming through the bridge: the page reads the words as they come.
const sb = createBridge({ backend: 'claude-code', dist, quiet: true, runFn: async (k, p, o) => { if (o.onText) { o.onText('Hel'); await new Promise(r => setTimeout(r, 30)); o.onText('Hello there'); } return { text: 'Hello there' }; } });
const sbBase = await sb.listen(0);
check(sb.config().stream === true, 'a Claude Code bridge tells the page it streams');
const got = [];
const sv = await streamPost({ api: sbBase + 'bridge/v1', key: sb.key }, '/sample', { prompt: 'p', tier: 'default', stream: true }, fetch, t => got.push(t));
check(got.join('|') === 'Hel|Hello there' && sv.text === 'Hello there' && sv.done, `the page gets each part, then the whole answer (${got.join(' | ')})`);
const whole = await streamPost({ api: sbBase + 'bridge/v1', key: sb.key }, '/sample', { prompt: 'p', tier: 'quick', json: true, stream: true }, fetch, () => {});
check(whole.text === 'Hello there' && whole.done, 'JSON jobs answer whole');
const ps = httpSample(readConfig({ FDE_CONFIG: { backend: 'bridge', key: sb.key, api: sbBase + 'bridge/v1', stream: true } }), fetch);
const seenT = []; const pt = await ps('p', { modelTier: 'default', onText: o => seenT.push(o.text) });
check(pt.text === 'Hello there' && seenT.length === 2, 'page sample streams through the bridge');
await sb.close();

// Team board proxy: the bridge adds the token; the page never has it.
const seen = [];
const fakeFetch = async (url, o) => { seen.push({ url, o }); return { status: 200, json: async () => ({ id: 'r1', board: 'self_reported' }) }; };
const bb = createBridge({ backend: 'codex', dist, runFn, quiet: true, board: { url: 'https://team.example/', token: 'tok-123', fetchFn: fakeFetch } });
const bbBase = await bb.listen(0); const bbPort = new URL(bbBase).port;
const up = await new Promise(res => { const r = http.request({ host: '127.0.0.1', port: bbPort, method: 'POST', path: '/bridge/v1/board/practice', headers: { host: `127.0.0.1:${bbPort}`, 'content-type': 'application/json', 'x-fde-key': bb.key } }, x => { let s = ''; x.on('data', d => s += d); x.on('end', () => res({ status: x.statusCode, body: s })); }); r.end(JSON.stringify({ scenario_id: 'a' })); });
check(up.status === 200 && seen[0].url === 'https://team.example/api/v1/practice' && seen[0].o.headers.authorization === 'Bearer tok-123', 'uploads go to the team server with the player\'s token');
check(JSON.parse(seen[0].o.body).client.backend === 'codex', 'uploads say which backend played the round');
check(!JSON.stringify(bb.config()).includes('tok-123'), 'the token is not in the page config');
const notAllowed = await new Promise(res => { const r = http.request({ host: '127.0.0.1', port: bbPort, method: 'POST', path: '/bridge/v1/board/tokens', headers: { host: `127.0.0.1:${bbPort}`, 'content-type': 'application/json', 'x-fde-key': bb.key } }, x => { x.resume(); x.on('end', () => res(x.statusCode)); }); r.end('{}'); });
check(notAllowed === 404, 'only round and practice routes pass through the bridge');
await bb.close();

/* ---------- page side ---------- */
check(readConfig({}) === null && readConfig({ FDE_CONFIG: { backend: 'x' } }) === null, 'no config: the page keeps its claude.ai runtime');
const pc = readConfig({ FDE_CONFIG: { backend: 'bridge', key: 'k', tiers: ['complex', 'bogus'], label: 'Antigravity on your computer' } });
check(pc.tiers.join() === 'complex' && pc.api === '/bridge/v1', 'config read with tiers checked');
const fetched = [];
const pf = async (u, o) => { fetched.push({ u, o }); const b = JSON.parse(o.body); return { ok: true, status: 200, json: async () => b.json ? { text: 'Sure: {"earn":"F2"} done' } : { text: 'Hello from the CLI' } }; };
const s = httpSample(readConfig({ FDE_CONFIG: { backend: 'bridge', key: 'k1' } }), pf);
let streamed = '';
const t = await s('prompt', { modelTier: 'default', onText: o => { streamed = o.text; } });
check(t.text === 'Hello from the CLI' && streamed === t.text && fetched[0].o.headers['x-fde-key'] === 'k1' && fetched[0].u === '/bridge/v1/sample', 'page sample: POSTs to its own origin with the key, onText fires');
check((await s.json('p', { modelTier: 'quick' })).earn === 'F2', 'page sample.json: JSON pulled out of a wrapped reply');
let so = null; try { await httpSample(pc, pf)('p', { modelTier: 'quick' }); } catch (e) { so = e.code; }
check(so === 'scripted_only', 'a tier the backend does not serve rejects as scripted_only');
check(parseJSON('```json\n{"a":1}\n```').a === 1 && parseJSON('nope') === null, 'parseJSON: fenced and junk');
await connectAI({ FDE_CONFIG: { backend: 'bridge', key: 'k', tiers: ['complex'], label: 'Antigravity on your computer' }, fetch: pf });
check(AI.state === 'on' && AI.backend === 'bridge' && !aiServes('quick') && aiServes('complex'), 'connectAI uses the bridge and knows which jobs it serves');
check(aiLabel({ mode: 'claude' }) === 'Grading by Antigravity on your computer, scripted stakeholders', 'settings label says the stakeholders stay scripted');
await connectAI({ FDE_CONFIG: { backend: 'bridge', key: 'k', label: 'Codex on your computer' }, fetch: pf });
check(aiLabel({ mode: 'claude' }) === 'Played by Codex on your computer', 'label names the local CLI');

console.log(failed ? '\nbridge tests FAILED' : '\nbridge tests passed');
process.exit(failed ? 1 : 0);
