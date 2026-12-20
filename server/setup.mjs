#!/usr/bin/env node
// One-command setup: npm run setup
//
// Asks how you want to play and writes one config file, so `npm run play` (or `npm run serve`) needs no flags after.
//   1. Just me, on this computer            your Claude Code, Codex or Antigravity (or scripted answers)
//   2. Me, with my team's server            the same, plus the team board and cloud saves (needs an upload token)
//   3. Host the team server                 board, saves and (optionally) models for the whole team
//
// It checks what it can: which CLIs are installed and signed in, that the team server answers, that the token
// works, that the API key a model provider needs is set. It never writes a password, API key or database URL to a
// file: those stay in your environment. The upload token goes in its own file that only you can read.
//
// Config: ~/.config/fde-world/ (or $XDG_CONFIG_HOME/fde-world, %APPDATA%\fde-world on Windows; FDE_CONFIG_DIR wins).
//   play.json    read by npm run play          server.json  read by npm run serve and server/admin.mjs
//   token        your upload token (0600)      models.json  the hosted model gateway config
//
// Non-interactive (scripts, CI): npm run setup -- --mode local|team|host --backend claude-code ... --yes
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, chmodSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CLIS } from './lib/cli.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function configDir(env = process.env, platform = process.platform) {
  if (env.FDE_CONFIG_DIR) return env.FDE_CONFIG_DIR;
  if (platform === 'win32' && env.APPDATA) return join(env.APPDATA, 'fde-world');
  return join(env.XDG_CONFIG_HOME || join(homedir(), '.config'), 'fde-world');
}
const readJSONFile = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch (e) { return null; } };
export const loadPlayConfig = (env = process.env) => readJSONFile(join(configDir(env), 'play.json'));
export const loadServerConfig = (env = process.env) => readJSONFile(join(configDir(env), 'server.json'));

// Is a CLI installed, and signed in? Runs only status commands (no model call, nothing sent).
export function checkCli(kind, { spawnFn = spawnSync, env = process.env } = {}) {
  const bin = CLIS[kind].bin, run = args => { try { return spawnFn(bin, args, { encoding: 'utf8', timeout: 15000, env, windowsHide: true }); } catch (e) { return { error: e }; } };
  const v = run(['--version']);
  if (v.error || v.status !== 0) return { kind, installed: false };
  const version = String(v.stdout || '').trim().split('\n')[0].slice(0, 60);
  if (kind === 'claude-code') {
    const s = run(['auth', 'status', '--json']);
    let j = null; try { j = JSON.parse(String(s.stdout || '')); } catch (e) { j = null; }
    const signedIn = s.status === 0 && !(j && (j.loggedIn === false || j.authenticated === false));
    return { kind, installed: true, version, signedIn, fix: 'claude auth login' };
  }
  if (kind === 'codex') {
    const s = run(['login', 'status']);
    return { kind, installed: true, version, signedIn: s.status === 0 && !/not logged in/i.test(String(s.stdout || '') + String(s.stderr || '')), fix: 'codex login' };
  }
  return { kind, installed: true, version, signedIn: null, fix: 'agy (sign in when it asks)' }; // Antigravity has no status command we rely on
}

// Is the team server there, and does the token work? Returns { ok, name?, error? }.
export async function checkServer(url, token, fetchFn = fetch) {
  const base = String(url || '').replace(/\/+$/, '');
  if (!/^https?:\/\/[^\s/]+/.test(base)) return { ok: false, error: 'That doesn\'t look like a web address (it should start with https://).' };
  try { const h = await fetchFn(base + '/healthz'); if (!h.ok) return { ok: false, error: `The server answered ${h.status} at /healthz.` }; }
  catch (e) { return { ok: false, error: `Could not reach ${base}.` }; }
  if (!token) return { ok: true, reachable: true };
  try {
    const r = await fetchFn(base + '/api/v1/me', { headers: { authorization: 'Bearer ' + token } });
    if (r.status === 401 || r.status === 403) return { ok: false, reachable: true, error: 'The server doesn\'t accept that token. Make a new one on the board page (/board).' };
    if (!r.ok) return { ok: false, reachable: true, error: `The server answered ${r.status}.` };
    const v = await r.json(); return { ok: true, reachable: true, name: v.name || '' };
  } catch (e) { return { ok: false, reachable: true, error: 'The server did not answer the token check.' }; }
}

// Model gateway config for a hosted server, from one choice. Keys stay in the environment (apiKeyEnv).
export const PROVIDERS = {
  none: { label: 'No models (scripted answers and checks only)' },
  'vertex-claude': { label: 'Claude on Google Cloud (Vertex AI)', env: [], provider: o => ({ kind: 'vertex-claude', project: o.project || 'YOUR_GCP_PROJECT', region: o.region || 'global' }), small: 'claude-haiku-5-5', big: 'claude-sonnet-5-5' },
  anthropic: { label: 'Claude API (Anthropic key)', env: ['ANTHROPIC_API_KEY'], provider: () => ({ kind: 'anthropic', apiKeyEnv: 'ANTHROPIC_API_KEY' }), small: 'claude-haiku-5-5', big: 'claude-sonnet-5-5' },
  openai: { label: 'OpenAI API', env: ['OPENAI_API_KEY'], provider: () => ({ kind: 'openai', apiKeyEnv: 'OPENAI_API_KEY' }), small: '', big: '' }, // ask: the setup asks which models
  gemini: { label: 'Gemini API (Google key)', env: ['GEMINI_API_KEY'], provider: () => ({ kind: 'gemini', apiKeyEnv: 'GEMINI_API_KEY' }), small: '', big: '' },
  'openai-compatible': { label: 'An OpenAI-compatible server (vLLM, Ollama: open or small models)', env: [], provider: o => ({ kind: 'openai-compatible', baseUrl: o.baseUrl || 'http://localhost:11434/v1' }), small: '', big: '' },
};
export function buildModels(kind, o = {}) {
  const P = PROVIDERS[kind]; if (!P || kind === 'none') return null;
  const small = o.model || P.small, big = o.bigModel || o.model || P.big;
  return { label: P.label.replace(/ \(.*\)$/, ''), providers: { main: P.provider(o) },
    roles: { referee: [{ provider: 'main', model: small }], voice: [{ provider: 'main', model: small }], grader: [{ provider: 'main', model: big }] } };
}

function writeJSON(file, v, mode) { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, JSON.stringify(v, null, 2) + '\n', mode ? { mode } : undefined); if (mode) try { chmodSync(file, mode); } catch (e) { /* Windows */ } }

// The questions. ask(question, choices|null, default) -> answer. Pure enough to drive from tests.
export async function runSetup({ ask, say = console.log, env = process.env, flags = {}, spawnFn = spawnSync, fetchFn = fetch } = {}) {
  const dir = configDir(env), out = { dir, files: [] };
  const pick = async (q, choices, def, flag) => flags[flag] !== undefined ? String(flags[flag]) : ask(q, choices, def);
  const mode = await pick('How do you want to play?', [['local', 'Just me, on this computer'], ['team', 'Me, with my team\'s server (team board and cloud saves)'], ['host', 'Host the team server']], 'local', 'mode');
  out.mode = mode;

  if (mode === 'local' || mode === 'team') {
    const found = Object.keys(CLIS).map(k => checkCli(k, { spawnFn, env }));
    for (const c of found) say(c.installed ? `  ${CLIS[c.kind].label}: installed${c.signedIn === true ? ', signed in' : c.signedIn === false ? `, not signed in (run: ${c.fix})` : ''}` : `  ${CLIS[c.kind].label}: not installed`);
    const usable = found.filter(c => c.installed && c.signedIn !== false).map(c => c.kind);
    const def = usable[0] || 'scripted';
    const backend = await pick('Which AI plays the stakeholders and grades your rounds?', [...Object.keys(CLIS).map(k => [k, CLIS[k].label + (usable.includes(k) ? '' : ' (not ready here)')]), ['scripted', 'Scripted answers (no AI)'], ['models-file', 'My own API key (a models.json file)']], def, 'backend');
    const play = { version: 1, mode, backend };
    if (backend === 'antigravity') say('  Antigravity grades the round; stakeholders use scripted answers (Google\'s terms bar per-question calls).');
    if (CLIS[backend]) {
      const c = found.find(x => x.kind === backend);
      if (!c.installed) say(`  ${CLIS[backend].label} isn't installed yet. Install it, then run npm run play.`);
      else if (c.signedIn === false) say(`  ${CLIS[backend].label} isn't signed in. Run: ${c.fix}`);
      const model = await pick('Model (leave empty for the CLI\'s default)', null, '', 'model');
      if (model) play.model = model;
    }
    if (backend === 'models-file') {
      const f = await pick('Path to your models.json', null, join(dir, 'models.json'), 'models-file');
      play.modelsFile = resolve(f);
      if (!existsSync(play.modelsFile)) say(`  No file at ${play.modelsFile} yet: copy server/models.example.json there and pick your providers.`);
    }
    if (mode === 'team') {
      let server = await pick('Team server upload address (from your team\'s host, e.g. https://fde-upload.example.com)', null, '', 'server');
      let token = flags.token || env.FDE_TOKEN || await ask('Your upload token (make one on the team board page, /board)', null, '');
      token = String(token || '').trim();
      const chk = await checkServer(server, token, fetchFn);
      if (chk.ok) say(`  Team server answered${chk.name ? `; signed in as ${chk.name}` : ''}.`);
      else say(`  ${chk.error} Saved anyway: fix it and run npm run setup again.`);
      play.server = server.replace(/\/+$/, '');
      if (token) { const tf = join(dir, 'token'); mkdirSync(dir, { recursive: true }); writeFileSync(tf, token + '\n', { mode: 0o600 }); try { chmodSync(tf, 0o600); } catch (e) { /* Windows */ } play.tokenFile = tf; out.files.push(tf); }
      const ranked = await pick('Count your rounds on the ranked board by default? (yes/no)', [['yes', 'Yes'], ['no', 'No, practice']], 'yes', 'ranked');
      play.ranked = ranked !== 'no';
      out.server = chk;
    }
    writeJSON(join(dir, 'play.json'), play); out.files.push(join(dir, 'play.json')); out.play = play;
    say(`\nSaved ${join(dir, 'play.json')}. Start the game with:\n\n  npm run play\n`);
    return out;
  }

  // host
  const srv = { version: 1 };
  const storeKind = await pick('Where should the board and saves live?', [['file', 'A file on this machine (a pilot or a laptop)'], ['postgres', 'Postgres (Cloud SQL on GKE): DATABASE_URL in the environment']], 'file', 'store');
  if (storeKind === 'file') srv.DATA_FILE = resolve(await pick('Data file', null, join(dir, 'board.json'), 'data-file'));
  else say(env.DATABASE_URL ? '  DATABASE_URL is set.' : '  Set DATABASE_URL in the environment before npm run serve (it is not saved to a file).');
  const auth = await pick('Who can sign in?', [['token', 'Upload tokens only (no sign-in page)'], ['iap', 'Google sign-in through IAP (GKE)'], ['dev', 'Anyone on this computer (try-out, 127.0.0.1 only)']], 'token', 'auth');
  srv.AUTH = auth;
  if (auth === 'iap') srv.IAP_AUDIENCE = await pick('IAP audience (/projects/NUMBER/global/backendServices/ID)', null, '', 'iap-audience');
  const title = await pick('Board title', null, 'FDE team board', 'title'); if (title) srv.BOARD_TITLE = title;
  const models = await pick('Models for hosted play', Object.entries(PROVIDERS).map(([k, v]) => [k, v.label]), 'none', 'models');
  if (models !== 'none') {
    const o = {};
    if (models === 'vertex-claude') { o.project = await pick('Google Cloud project id', null, env.GCP_PROJECT || '', 'project'); o.region = await pick('Region', null, 'global', 'region'); }
    if (models === 'openai-compatible') o.baseUrl = await pick('Server address', null, 'http://localhost:11434/v1', 'base-url');
    if (!PROVIDERS[models].small) {
      // No default here: pick the provider's current models (a small fast one for stakeholders, a stronger one to grade).
      o.model = await pick('Model for the referee and stakeholder lines (a small, fast one)', null, '', 'model');
      o.bigModel = await pick('Model for grading (a stronger one; empty = the same)', null, o.model, 'big-model');
      if (!o.model) say('  No model named: edit models.json before npm run serve.');
    }
    const cfg = buildModels(models, o);
    const mf = join(dir, 'models.json'); writeJSON(mf, cfg); out.files.push(mf); srv.MODELS_FILE = mf;
    for (const e of PROVIDERS[models].env) say(env[e] ? `  ${e} is set.` : `  Set ${e} in the environment before npm run serve (it is not saved to a file).`);
    if (models === 'vertex-claude') say(env.GOOGLE_ACCESS_TOKEN ? '  GOOGLE_ACCESS_TOKEN is set.' : '  On GKE the server signs in with Workload Identity; on a laptop set GOOGLE_ACCESS_TOKEN=$(gcloud auth print-access-token).');
  }
  writeJSON(join(dir, 'server.json'), srv); out.files.push(join(dir, 'server.json')); out.server = srv;
  // Your own upload token, so you can play against your server from this computer.
  if (storeKind === 'file' && auth !== 'iap') {
    const me = await pick('Your email, to make your own upload token (empty to skip)', null, '', 'email');
    if (me) {
      const { openStore } = await import('./lib/store.mjs');
      const st = await openStore({ dataFile: srv.DATA_FILE });
      const t = await st.createToken(String(me).toLowerCase(), 'setup');
      const tf = join(dir, 'token'); mkdirSync(dir, { recursive: true }); writeFileSync(tf, t.token + '\n', { mode: 0o600 }); try { chmodSync(tf, 0o600); } catch (e) { /* Windows */ }
      out.files.push(tf);
      const play = { version: 1, mode: 'team', backend: 'scripted', server: 'http://127.0.0.1:8081', tokenFile: tf, ranked: true };
      const prev = loadPlayConfig(env); if (prev && prev.backend) play.backend = prev.backend;
      writeJSON(join(dir, 'play.json'), play); out.files.push(join(dir, 'play.json'));
      say(`  Made your upload token (saved to ${tf}) and set npm run play to use this server.`);
    }
  }
  say(`\nSaved ${join(dir, 'server.json')}. Start the server with:\n\n  npm run serve\n\nPlayers make their upload tokens on the board page (/board), or: node server/admin.mjs token create --user EMAIL\n`);
  return out;
}

function parseFlags(argv) {
  const a = {};
  for (let i = 0; i < argv.length; i++) {
    const m = argv[i].match(/^--([^=]+)(?:=(.*))?$/); if (!m) continue;
    if (m[2] !== undefined) a[m[1]] = m[2]; else if (argv[i + 1] && !argv[i + 1].startsWith('--')) a[m[1]] = argv[++i]; else a[m[1]] = true;
  }
  return a;
}

async function main() {
  const flags = parseFlags(process.argv.slice(2));
  const yes = !!flags.yes; delete flags.yes;
  const { createInterface } = await import('node:readline');
  // Lines are queued as they arrive, so answers piped in all at once (or typed ahead) are not lost.
  const rl = yes ? null : createInterface({ input: process.stdin });
  const lines = [], waiting = []; let ended = false;
  if (rl) { rl.on('line', l => { const w = waiting.shift(); if (w) w(l); else lines.push(l); }); rl.on('close', () => { ended = true; while (waiting.length) waiting.shift()(''); }); }
  rl && (rl.question = q => { process.stdout.write(q); return lines.length ? Promise.resolve(lines.shift()) : ended ? Promise.resolve('') : new Promise(r => waiting.push(r)); });
  const ask = async (q, choices, def) => {
    if (yes) return def;
    if (choices) {
      console.log('\n' + q); choices.forEach(([k, l], i) => console.log(`  ${i + 1}. ${l}${k === def ? '  (default)' : ''}`));
      const a = (await rl.question('> ')).trim();
      const n = parseInt(a, 10); if (n >= 1 && n <= choices.length) return choices[n - 1][0];
      const byKey = choices.find(([k]) => k === a); return byKey ? byKey[0] : def;
    }
    const a = (await rl.question(`\n${q}${def ? ` [${def}]` : ''}\n> `)).trim();
    return a || def;
  };
  console.log('FDE game setup. Press Enter to take the default.');
  try { await runSetup({ ask, flags }); } finally { if (rl) rl.close(); }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch(e => { console.error(e && e.message || e); process.exit(1); });
export { ROOT };
