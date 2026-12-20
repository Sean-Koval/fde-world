#!/usr/bin/env node
// The team server. Environment:
//   AUTH=iap|token|dev     who is calling (see server/lib/auth.mjs). Default token.
//   IAP_AUDIENCE           for AUTH=iap: /projects/PROJECT_NUMBER/global/backendServices/BACKEND_SERVICE_ID
//   PORT=8080              web surface: game page, board page, the whole API (behind IAP when hosted)
//   UPLOAD_PORT=8081       upload surface: round and practice API with upload tokens only (0 = off)
//   HOST=0.0.0.0           listen address (127.0.0.1 when AUTH=dev)
//   DATABASE_URL           Postgres; without it, DATA_FILE (a JSON file) or memory only
//   DATA_FILE              JSON file for a laptop or a pilot
//   BOARD_TITLE            shown on the board page
//   RANKED=off             turn ranked rounds off
//   MODELS_FILE            hosted model gateway config (see server/models.example.json); none = scripted
//   npm run serve
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { createApp } from './app.mjs';
import { openStore } from './lib/store.mjs';
import { makeAuth } from './lib/auth.mjs';
import { loadScenarios } from './lib/rounds.mjs';
import { loadServerConfig } from './setup.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// npm run setup (host) writes server.json; the environment wins over it. Secrets are never in it.
export function withSaved(env = process.env) { const saved = loadServerConfig(env) || {}; const out = Object.assign({}, env); for (const [k, v] of Object.entries(saved)) if (k !== 'version' && (out[k] === undefined || out[k] === '') && v !== '' && v != null) out[k] = String(v); return out; }

export async function start(env = withSaved()) {
  const mode = env.AUTH || 'token';
  const store = await openStore({ databaseUrl: env.DATABASE_URL || '', dataFile: env.DATA_FILE || '' });
  const auth = makeAuth({ mode, audience: env.IAP_AUDIENCE || '', store });
  let gateway = null;
  if (env.MODELS_FILE) { const { loadGateway } = await import('./lib/gateway.mjs'); gateway = await loadGateway(env.MODELS_FILE, env); }
  // The team server serves the public build (no facts or answer keys in the page): npm run build:public.
  const dist = env.DIST || join(ROOT, 'game', 'dist-public', 'index.html');
  if (!existsSync(dist)) console.warn(`No built page at ${dist}: run npm run build:public (the API still works).`);
  const app = createApp({ store, auth, scenarios: loadScenarios(), dist, gateway, boardTitle: env.BOARD_TITLE, ranked: env.RANKED !== 'off' });
  const host = env.HOST || (mode === 'dev' ? '127.0.0.1' : '0.0.0.0');
  if (mode === 'dev' && host !== '127.0.0.1' && host !== 'localhost') throw new Error('AUTH=dev trusts a header for who is calling: it only listens on 127.0.0.1.');
  const servers = [];
  const listen = (port, surface) => new Promise(r => { const s = http.createServer(app(surface)); s.listen(+port, host, () => { servers.push(s); r(s.address().port); }); });
  const web = await listen(env.PORT || 8080, 'web');
  const upload = env.UPLOAD_PORT === '0' ? 0 : await listen(env.UPLOAD_PORT || 8081, 'upload');
  console.log(`FDE team server: web http://${host}:${web}/ (board at /board)${upload ? `, uploads http://${host}:${upload}/` : ''}; auth ${mode}, store ${store.kind()}${gateway ? ', models ' + gateway.label : ', scripted models'}`);
  return { web, upload, store, close: () => Promise.all(servers.map(s => new Promise(r => { s.closeAllConnections?.(); s.close(() => r()); }))) };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) start().catch(e => { console.error(e && e.message || e); process.exit(1); });
