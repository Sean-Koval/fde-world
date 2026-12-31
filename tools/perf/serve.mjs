// A small static server for measuring a build the way a page is really served: http, compressed, kept in the cache.
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
export async function serve(dir) {
  const kept = new Map();
  const srv = http.createServer((q, r) => {
    let f = path.join(dir, path.normalize(decodeURIComponent(q.url.split('?')[0]))); if (f.endsWith('/')) f += 'index.html';
    if (!f.startsWith(path.resolve(dir)) || !existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); r.end(); return; }
    const ext = path.extname(f), text = /\.(html|js|css|json)$/.test(ext);
    if (!kept.has(f)) { const b = readFileSync(f); kept.set(f, text ? gzipSync(b) : b); }
    r.writeHead(200, { 'content-type': TYPE[ext] || 'application/octet-stream', ...(text ? { 'content-encoding': 'gzip' } : {}), 'cache-control': ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable' });
    r.end(kept.get(f));
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${srv.address().port}/`, close: () => srv.close() };
}
