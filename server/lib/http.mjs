// Small HTTP helpers shared by the local bridge and the team server (Node's http module, no framework).
import { readFileSync, existsSync } from 'node:fs';

export function send(res, status, body, headers = {}) {
  const isStr = typeof body === 'string' || Buffer.isBuffer(body);
  res.writeHead(status, Object.assign({
    'content-type': isStr ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8',
    'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer',
  }, headers));
  res.end(isStr ? body : JSON.stringify(body));
}
export const fail = (res, status, error, message) => send(res, status, { error, message: message || error });

export function readJSON(req, limit = 256 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(Object.assign(new Error('body too large'), { status: 413, code: 'too_large' })); req.destroy(); return; } chunks.push(c); });
    req.on('end', () => {
      const t = Buffer.concat(chunks).toString('utf8');
      if (!t.trim()) { resolve({}); return; }
      try { resolve(JSON.parse(t)); } catch (e) { reject(Object.assign(new Error('not JSON'), { status: 400, code: 'bad_json' })); }
    });
    req.on('error', reject);
  });
}

// The built game page with a config block injected before any other script, so core/backend.js sees it at load.
export function pageWith(distFile, config) {
  if (!existsSync(distFile)) return null;
  const html = readFileSync(distFile, 'utf8');
  const safe = JSON.stringify(config).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const tag = `<script>window.FDE_CONFIG=${safe};</script>`;
  return /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, m => m + tag) : tag + html;
}

export const PAGE_HEADERS = { 'content-type': 'text/html; charset=utf-8', 'x-frame-options': 'DENY', 'cross-origin-opener-policy': 'same-origin' };

// Simple fixed-window limiter per key.
export function limiter(max, windowMs) {
  const hits = new Map();
  return key => {
    const now = Date.now(); let h = hits.get(key);
    if (!h || now - h.t > windowMs) { h = { t: now, n: 0 }; hits.set(key, h); }
    h.n++; if (hits.size > 10000) hits.clear();
    return h.n <= max;
  };
}

// Small semaphore so a burst of calls can't start dozens of CLI processes.
export function gate(n) {
  let active = 0; const q = [];
  const next = () => { if (active >= n || !q.length) return; active++; const { fn, res, rej } = q.shift(); Promise.resolve().then(fn).then(res, rej).finally(() => { active--; next(); }); };
  return fn => new Promise((res, rej) => { q.push({ fn, res, rej }); next(); });
}
