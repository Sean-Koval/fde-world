// npm run setup: where config goes, the CLI and server checks, the three modes, and that play / serve / admin
// pick the saved choices up with no flags.
//   node tests/server/setup.test.mjs
import http from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, statSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { configDir, checkCli, checkServer, buildModels, runSetup, loadPlayConfig } from '../../server/setup.mjs';
import { withSaved, start } from '../../server/serve.mjs';
import { createApp } from '../../server/app.mjs';
import { MemoryStore } from '../../server/lib/store.mjs';
import { makeAuth } from '../../server/lib/auth.mjs';
import { loadScenarios } from '../../server/lib/rounds.mjs';
import { makeGateway } from '../../server/lib/gateway.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
let failed = false;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed = true; };
const quiet = () => {};

/* ---------- config folder ---------- */
check(configDir({ FDE_CONFIG_DIR: '/x' }) === '/x', 'FDE_CONFIG_DIR wins');
check(configDir({ XDG_CONFIG_HOME: '/cfg' }, 'linux') === join('/cfg', 'fde-world'), 'XDG_CONFIG_HOME on Linux and Mac');
check(configDir({ APPDATA: 'C:\\Users\\a\\AppData\\Roaming' }, 'win32').endsWith('fde-world'), '%APPDATA% on Windows');

/* ---------- CLI checks (status commands only, faked) ---------- */
const fakeSpawn = table => (bin, args) => { const k = bin + ' ' + args.join(' '); const r = table[k]; return r ? Object.assign({ stdout: '', stderr: '' }, r) : { error: Object.assign(new Error('ENOENT'), { code: 'ENOENT' }) }; };
const allReady = fakeSpawn({ 'claude --version': { status: 0, stdout: '3.1.0 (Claude Code)' }, 'claude auth status --json': { status: 0, stdout: '{"loggedIn":true}' }, 'codex --version': { status: 0, stdout: 'codex 1.2' }, 'codex login status': { status: 1, stdout: 'Not logged in' } });
const cc = checkCli('claude-code', { spawnFn: allReady }), cx = checkCli('codex', { spawnFn: allReady }), ag = checkCli('antigravity', { spawnFn: allReady });
check(cc.installed && cc.signedIn === true && /3\.1/.test(cc.version), 'Claude Code: installed and signed in');
check(cx.installed && cx.signedIn === false && cx.fix === 'codex login', 'Codex: installed, not signed in, says how to fix');
check(!ag.installed, 'Antigravity: not installed');
check(checkCli('claude-code', { spawnFn: fakeSpawn({ 'claude --version': { status: 0, stdout: 'x' }, 'claude auth status --json': { status: 0, stdout: '{"loggedIn":false}' } }) }).signedIn === false, 'Claude Code signed out is noticed');

/* ---------- models ---------- */
const mv = buildModels('vertex-claude', { project: 'p1' });
check(mv.providers.main.kind === 'vertex-claude' && mv.providers.main.project === 'p1' && mv.roles.grader[0].model === 'claude-sonnet-5-5' && mv.roles.referee[0].model === 'claude-haiku-5-5', 'Claude on Google Cloud: small model for lines, bigger to grade');
check(!JSON.stringify(buildModels('anthropic')).includes('sk-') && buildModels('anthropic').providers.main.apiKeyEnv === 'ANTHROPIC_API_KEY', 'API keys stay in the environment, named not stored');
check(buildModels('none') === null, 'no models: scripted');
let built = null; try { built = makeGateway(buildModels('openai-compatible', { baseUrl: 'http://127.0.0.1:1/v1', model: 'qwen' }), { log: quiet }); } catch (e) { built = e.message; }
check(built && typeof built === 'object', 'the models file setup writes loads in the gateway');

/* ---------- a team server to check against ---------- */
const st = new MemoryStore('');
const app = createApp({ store: st, auth: makeAuth({ mode: 'token', store: st }), scenarios: loadScenarios(), dist: '', boardTitle: 'T' });
const up = http.createServer(app('upload')); await new Promise(r => up.listen(0, '127.0.0.1', r));
const U = `http://127.0.0.1:${up.address().port}`;
await st.upsertPlayer('dee@example.com', 'Dee');
const tk = await st.createToken('dee@example.com', 'laptop');
check((await checkServer(U, tk.token)).ok && (await checkServer(U, tk.token)).name === 'dee', 'server check: reachable, token works, says who');
check(/doesn't accept/.test((await checkServer(U, 'fde_wrong')).error), 'server check: a bad token is named as the problem');
check(/start with https/.test((await checkServer('fde.example.com', '')).error), 'server check: a bare host name is caught');
check(/Could not reach/.test((await checkServer('http://127.0.0.1:9', 'x')).error), 'server check: an unreachable server is caught');

/* ---------- the three modes ---------- */
const answers = list => { const q = list.slice(); return async (question, choices, def) => q.length ? q.shift() : def; };
const said = []; const say = t => said.push(t);
// 1. local: Enter on every question takes the ready CLI.
const d1 = mkdtempSync(join(tmpdir(), 'fde-setup-'));
const r1 = await runSetup({ ask: answers([]), say, env: { FDE_CONFIG_DIR: d1 }, spawnFn: allReady });
check(r1.play.mode === 'local' && r1.play.backend === 'claude-code' && JSON.parse(readFileSync(join(d1, 'play.json'), 'utf8')).backend === 'claude-code', 'just me: defaults pick the CLI that is installed and signed in');
check(said.some(t => /Codex: installed, not signed in \(run: codex login\)/.test(t)), 'setup says which CLIs are ready and how to fix the rest');
// 2. team: server and token checked, token saved where only you can read it.
const d2 = mkdtempSync(join(tmpdir(), 'fde-setup-'));
const r2 = await runSetup({ ask: answers([]), say, env: { FDE_CONFIG_DIR: d2 }, spawnFn: allReady, flags: { mode: 'team', backend: 'codex', server: U + '/', token: tk.token } });
const tokFile = join(d2, 'token');
check(r2.server.ok && r2.play.server === U && r2.play.tokenFile === tokFile && readFileSync(tokFile, 'utf8').trim() === tk.token, 'with the team server: server and token checked, token in its own file');
check(process.platform === 'win32' || (statSync(tokFile).mode & 0o077) === 0, 'the token file is readable only by you');
check(!readFileSync(join(d2, 'play.json'), 'utf8').includes(tk.token), 'the token is not in play.json');
// 3. host: file store, tokens, Claude API; your own token for playing against it.
const d3 = mkdtempSync(join(tmpdir(), 'fde-setup-'));
said.length = 0;
const r3 = await runSetup({ ask: answers([]), say, env: { FDE_CONFIG_DIR: d3 }, flags: { mode: 'host', store: 'file', auth: 'token', models: 'anthropic', email: 'Host@Example.com', title: 'Our board' } });
const sv = JSON.parse(readFileSync(join(d3, 'server.json'), 'utf8'));
check(sv.AUTH === 'token' && sv.DATA_FILE === join(d3, 'board.json') && sv.MODELS_FILE === join(d3, 'models.json') && sv.BOARD_TITLE === 'Our board', 'host: server.json has the store, sign-in, models and title');
check(said.some(t => /Set ANTHROPIC_API_KEY in the environment/.test(t)) && !readFileSync(join(d3, 'server.json'), 'utf8').match(/KEY=|sk-|postgres:\/\//), 'host: the missing API key is named, and no secret is written');
const p3 = loadPlayConfig({ FDE_CONFIG_DIR: d3 });
check(p3 && p3.mode === 'team' && p3.server === 'http://127.0.0.1:8081' && existsSync(p3.tokenFile), 'host: your own upload token made, and play set to use this server');
// Postgres host: the URL stays in the environment.
const d4 = mkdtempSync(join(tmpdir(), 'fde-setup-'));
said.length = 0;
await runSetup({ ask: answers([]), say, env: { FDE_CONFIG_DIR: d4 }, flags: { mode: 'host', store: 'postgres', auth: 'iap', 'iap-audience': '/projects/1/global/backendServices/2', models: 'vertex-claude', project: 'proj' } });
const sv4 = JSON.parse(readFileSync(join(d4, 'server.json'), 'utf8'));
check(!('DATA_FILE' in sv4) && !('DATABASE_URL' in sv4) && sv4.IAP_AUDIENCE === '/projects/1/global/backendServices/2' && said.some(t => /Set DATABASE_URL/.test(t)), 'host on Postgres: DATABASE_URL stays in the environment');

/* ---------- serve and admin use server.json ---------- */
const env3 = withSaved({ FDE_CONFIG_DIR: d3, PORT: '0', UPLOAD_PORT: '0', HOST: '127.0.0.1', ANTHROPIC_API_KEY: 'test-key' });
check(env3.AUTH === 'token' && env3.DATA_FILE === sv.DATA_FILE && withSaved({ FDE_CONFIG_DIR: d3, AUTH: 'dev' }).AUTH === 'dev', 'serve reads server.json; the environment wins');
const origLog = console.log; console.log = quiet;
const srv = await start(env3).finally(() => { console.log = origLog; });
const hostTok = readFileSync(p3.tokenFile, 'utf8').trim();
const me = await fetch(`http://127.0.0.1:${srv.web}/api/v1/me`, { headers: { authorization: 'Bearer ' + hostTok } }).then(r => r.json());
check(me.user === 'host@example.com', `npm run serve with no flags: the saved store and your token work (${me.user})`);
await srv.close();
const adm = await new Promise(res => { const c = spawn(process.execPath, [join(ROOT, 'server/admin.mjs'), 'token', 'list', '--user', 'host@example.com'], { env: Object.assign({}, process.env, { FDE_CONFIG_DIR: d3, DATA_FILE: '', DATABASE_URL: '' }) }); let o = ''; c.stdout.on('data', d => o += d); c.on('close', code => res({ code, o })); });
check(adm.code === 0 && /setup/.test(adm.o), 'admin uses the saved store too');

/* ---------- play uses play.json ---------- */
const playOut = await new Promise(res => {
  const c = spawn(process.execPath, [join(ROOT, 'server/play.mjs'), '--port', '0'], { env: Object.assign({}, process.env, { FDE_CONFIG_DIR: d1 }) });
  let o = ''; const done = () => { try { c.kill(); } catch (e) { /* gone */ } res(o); };
  c.stdout.on('data', d => { o += d; if (/FDE game on/.test(o)) done(); }); c.stderr.on('data', d => { o += d; });
  setTimeout(done, 60000);
});
check(/Using your setup \(this computer only, claude-code\)/.test(playOut) && /backend: claude-code/.test(playOut), 'npm run play with no flags uses the saved setup');

await new Promise(r => up.close(r));
console.log(failed ? '\nsetup tests FAILED' : '\nsetup tests passed');
process.exit(failed ? 1 : 0);
