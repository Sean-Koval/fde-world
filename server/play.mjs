#!/usr/bin/env node
// Local play: serve the built game on 127.0.0.1 and back it with the player's own signed-in coding CLI.
//
//   npm run play -- --backend claude-code            # or codex, antigravity, scripted
//   npm run play -- --backend codex --model gpt-5.5   # any model name the CLI accepts
//   npm run play -- --backend claude-code --server https://fde.example.com --token-file ~/.fde-token
//
// Locked down: listens on 127.0.0.1 only, checks the Host header (no DNS rebinding), needs a random per-launch key
// on every call (sent as a custom header, so another website open in the browser can't drive the player's AI),
// starts at most two CLI processes at once, caps prompt size and time per call, and turns every CLI tool off.
// The player's CLI sign-in never leaves their machine: the bridge only runs the CLI they already signed in to.
// With --server, finished rounds upload to the team server (scores, rank, leaderboard) through this bridge, which
// adds the player's upload token; the page never sees the token. See docs/BACKENDS.md.
import http from 'node:http';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { execSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { send, fail, readJSON, pageWith, PAGE_HEADERS, limiter, gate } from './lib/http.mjs';
import { CLIS, makeRunner } from './lib/cli.mjs';
import { loadPlayConfig } from './setup.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const DIST = join(ROOT, 'game', 'dist', 'index.html');
export const DIST_PUBLIC = join(ROOT, 'game', 'dist-public', 'index.html');
const MAX_PROMPT = 40000;

const sameKey = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return x.length === y.length && x.length > 0 && timingSafeEqual(x, y); };

// opts: { backend, model, bin, dist, runFn, timeoutMs, board: { url, token, fetchFn } }
export function createBridge(opts = {}) {
  const backend = opts.gateway ? 'api' : (opts.backend || 'scripted');
  // --models-file: the same model gateway as the team server, with your own API keys (e.g. a Gemini key).
  const spec = opts.gateway ? { label: opts.gateway.label, tiers: opts.gateway.tiers() } : (CLIS[backend] || null);
  if (backend !== 'scripted' && !spec) throw new Error(`--backend must be one of: ${Object.keys(CLIS).join(', ')}, scripted (or use --models-file)`);
  const key = opts.key || randomBytes(24).toString('base64url');
  // A CLI runner keeps a started Claude Code process waiting for the next call of each kind (--no-warm turns it off).
  const runner = !opts.runFn && !opts.gateway && backend !== 'scripted' ? makeRunner({ warm: opts.warm !== false }) : null;
  const runFn = opts.runFn || (opts.gateway ? (k, prompt, o) => opts.gateway.call('local', { prompt, tier: o.tier, json: o.json }) : runner);
  const board = opts.board && opts.board.url ? opts.board : null;
  // With a team server the page is the public build: no facts or answer keys in it; the server hands them out.
  const dist = opts.dist || (board ? DIST_PUBLIC : DIST);
  const okRate = limiter(opts.perMinute || 120, 60000);
  const one = gate(opts.concurrency || 2);
  let port = 0;
  const label = opts.gateway ? `${spec.label} with your API key` : spec ? `${spec.label}${opts.model ? ' (' + opts.model + ')' : ''} on your computer` : 'scripted answers';
  // Text jobs stream their words to the page as they come (Claude Code; other backends answer whole).
  const streams = !opts.gateway && (backend === 'claude-code' || !!opts.stream);
  const config = () => ({ backend: 'bridge', api: '/bridge/v1', key, label, tiers: spec ? spec.tiers : [], model: opts.model || '', cli: backend, stream: streams,
    board: board ? { on: true, ranked: !!opts.ranked, name: 'team board' } : { on: false } });
  const hostOK = h => h === `127.0.0.1:${port}` || h === `localhost:${port}`;
  const stats = { calls: 0, errors: 0 };

  const server = http.createServer(async (req, res) => {
    try {
      if (!hostOK(req.headers.host)) return fail(res, 403, 'bad_host', 'Open the game at the address the bridge printed.');
      const url = new URL(req.url, `http://127.0.0.1:${port}`);
      if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
        const html = pageWith(dist, config());
        if (!html) return fail(res, 500, 'not_built', 'Build the game first: npm run build');
        return send(res, 200, html, PAGE_HEADERS);
      }
      if (req.method === 'GET' && url.pathname === '/favicon.ico') { res.writeHead(204); return res.end(); }
      if (!url.pathname.startsWith('/bridge/v1/')) return fail(res, 404, 'not_found');
      // Every API call: same origin, the per-launch key, JSON.
      const origin = req.headers.origin;
      if (origin && origin !== `http://127.0.0.1:${port}` && origin !== `http://localhost:${port}`) return fail(res, 403, 'bad_origin');
      if (!sameKey(req.headers['x-fde-key'], key)) return fail(res, 403, 'bad_key', 'Missing or wrong bridge key.');
      if (req.method === 'GET' && url.pathname === '/bridge/v1/status') return send(res, 200, { backend, model: opts.model || '', tiers: spec ? spec.tiers : [], board: !!board, stats });
      const getSave = req.method === 'GET' && url.pathname === '/bridge/v1/board/save';
      if (!getSave && req.method !== 'POST' && req.method !== 'PUT') return fail(res, 405, 'method');
      if (!getSave && !/^application\/json/.test(req.headers['content-type'] || '')) return fail(res, 415, 'json_only');
      const body = getSave ? {} : await readJSON(req, 768 * 1024);

      if (url.pathname === '/bridge/v1/sample') {
        if (!spec) return fail(res, 409, 'scripted_only', 'This bridge runs scripted answers only.');
        const tier = ['quick', 'default', 'complex'].includes(body.tier) ? body.tier : 'default';
        if (!spec.tiers.includes(tier)) return fail(res, 409, 'scripted_only', `${spec.label} serves only: ${spec.tiers.join(', ')}`);
        const prompt = String(body.prompt || '');
        if (!prompt.trim()) return fail(res, 400, 'empty');
        if (prompt.length > MAX_PROMPT) return fail(res, 413, 'too_large');
        if (!okRate('sample')) return fail(res, 429, 'rate_limited');
        stats.calls++;
        const stream = streams && !!body.stream && !body.json;
        let started = false;
        const onText = stream ? t => { if (!started) { started = true; res.writeHead(200, { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }); } res.write(JSON.stringify({ text: t }) + '\n'); } : null;
        try {
          const r = await one(() => runFn(backend, prompt, { tier, json: !!body.json, model: opts.model || '', bin: opts.bin || '', onText, timeoutMs: opts.timeoutMs || (tier === 'complex' ? 120000 : 60000) }));
          const fin = { text: r.text || '', json: r.json, model: r.model || opts.model || '', ms: r.ms || 0, backend, warm: !!r.warm, done: true };
          if (started) { res.end(JSON.stringify(fin) + '\n'); return; }
          return send(res, 200, fin);
        } catch (e) {
          stats.errors++;
          const code = e && e.code || 'failed';
          if (started) { res.end(JSON.stringify({ error: code, done: true }) + '\n'); return; }
          if (!opts.quiet) console.error(`[bridge] ${backend}: ${code}: ${e && e.message}`);
          return fail(res, code === 'timeout' ? 504 : 502, code, e && e.message);
        }
      }

      // Team server: everything under /bridge/v1/board/* goes to <server>/api/v1/*, with the player's upload token.
      if (url.pathname.startsWith('/bridge/v1/board/')) {
        if (!board) return fail(res, 409, 'no_board', 'Start the bridge with --server and a token to use the team board.');
        const rest = url.pathname.slice('/bridge/v1/board'.length);
        if (!/^\/(practice|rounds(\/[A-Za-z0-9_-]+(\/(ask|submit|hint|react|probes|step))?)?|scenarios\/[A-Za-z0-9_-]+\/open|save|me)$/.test(rest)) return fail(res, 404, 'not_found');
        const fetchFn = board.fetchFn || fetch;
        const body2 = rest === '/save' ? body : Object.assign({}, body, { client: { backend, model: opts.model || '' } }, /\/ask$/.test(rest) ? { voice: false } : {});
        let r;
        try {
          r = await fetchFn(board.url.replace(/\/+$/, '') + '/api/v1' + rest, { method: req.method,
            headers: { 'content-type': 'application/json', authorization: `Bearer ${board.token}` }, body: req.method === 'GET' ? undefined : JSON.stringify(body2) });
        } catch (e) { return fail(res, 502, 'board_unreachable', 'Could not reach the team server.'); }
        let v = null; try { v = await r.json(); } catch (e) { v = { error: 'bad_reply' }; }
        return send(res, r.status, v);
      }
      return fail(res, 404, 'not_found');
    } catch (e) {
      return fail(res, e && e.status || 500, e && e.code || 'error', e && e.message);
    }
  });
  return {
    server, key, config,
    listen: (p = 0) => new Promise(r => server.listen(p, '127.0.0.1', () => {
      port = server.address().port;
      // Start the first process of each job this CLI serves, so even the first question starts warm.
      if (runner && runner.prewarm) for (const t of spec.tiers) runner.prewarm(backend, { json: t !== 'default', model: opts.model || '', bin: opts.bin || '' });
      if (runner && runner.prewarm && spec.tiers.includes('default')) runner.prewarm(backend, { json: true, model: opts.model || '', bin: opts.bin || '' });
      r(`http://127.0.0.1:${port}/`);
    })),
    close: () => new Promise(r => { if (runner && runner.close) runner.close(); server.closeAllConnections?.(); server.close(() => r()); }),
    runner,
  };
}

function parseArgs(argv) {
  const a = {};
  for (let i = 0; i < argv.length; i++) {
    const m = argv[i].match(/^--([^=]+)(?:=(.*))?$/); if (!m) continue;
    if (m[2] !== undefined) a[m[1]] = m[2];
    else if (argv[i + 1] && !argv[i + 1].startsWith('--')) a[m[1]] = argv[++i];
    else a[m[1]] = true;
  }
  return a;
}
const expandHome = p => String(p).replace(/^~(?=$|[\\/])/, homedir());

async function main() {
  const flags = parseArgs(process.argv.slice(2));
  // npm run setup wrote your choices; flags on the command line win.
  const saved = flags.backend || flags['models-file'] ? null : loadPlayConfig();
  const a = Object.assign({}, saved ? {
    backend: saved.backend === 'models-file' ? undefined : saved.backend, 'models-file': saved.modelsFile, model: saved.model,
    server: saved.server, 'token-file': saved.tokenFile, ranked: saved.ranked,
  } : {}, flags);
  for (const k of Object.keys(a)) if (a[k] === undefined || a[k] === false) delete a[k];
  if (saved) console.log(`Using your setup (${saved.mode === 'team' ? 'with the team server' : 'this computer only'}, ${saved.backend}). Change it with npm run setup.`);
  else if (!flags.backend && !flags['models-file'] && !flags.help) console.log('Tip: npm run setup saves your choices, so npm run play needs no flags.');
  if (a.help) {
    console.log(`npm run play -- --backend <claude-code|codex|antigravity|scripted> | --models-file FILE  [--model NAME] [--port N]
       [--bin PATH] [--server URL --token-file FILE | --token TOKEN] [--ranked] [--open] [--no-warm]`);
    return;
  }
  const backend = String(a.backend || (a['models-file'] ? 'api' : 'claude-code'));
  let gateway = null;
  if (a['models-file']) { const { loadGateway } = await import('./lib/gateway.mjs'); gateway = await loadGateway(expandHome(a['models-file'])); }
  if (!existsSync(DIST) || a.build) { console.log('Building the game (one time)...'); execSync('npx vite build game --logLevel warn', { cwd: ROOT, stdio: 'inherit' }); }
  if (a.server && (!existsSync(DIST_PUBLIC) || a.build)) { console.log('Building the team-server page (one time)...'); execSync('npm run build:public', { cwd: ROOT, stdio: 'inherit' }); }
  const token = a['token-file'] ? readFileSync(expandHome(a['token-file']), 'utf8').trim() : (a.token || process.env.FDE_TOKEN || '');
  if (a.server && !token) { console.error('--server needs your upload token: --token-file FILE (get one from the team server page), or FDE_TOKEN.'); process.exit(2); }
  if (backend === 'antigravity') console.log('Antigravity grades each finished round only; stakeholders and the referee stay scripted (see docs/BACKENDS.md).');
  const b = createBridge({ backend, gateway, model: a.model || '', bin: a.bin || '', ranked: !!a.ranked, warm: !a['no-warm'], board: a.server ? { url: String(a.server), token } : null });
  const url = await b.listen(a.port ? +a.port : 0);
  console.log(`FDE game on ${url}  (backend: ${backend}${a.model ? ', model ' + a.model : ''}${a.server ? ', team board ' + a.server : ''})`);
  console.log('Keep this window open while you play. Ctrl+C to stop.');
  if (a.open) {
    const cmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'explorer' : 'xdg-open';
    try { spawn(cmd, [url], { stdio: 'ignore', detached: true }).unref(); } catch (e) { /* print only */ }
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch(e => { console.error(e && e.message || e); process.exit(1); });
