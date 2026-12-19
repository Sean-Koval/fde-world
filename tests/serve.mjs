// Serve the built page over http://127.0.0.1 for browser tests that reload it.
// Chrome keeps localStorage for file:// pages unreliably across pages and reloads: now and then a page's writes
// never reach the shared store, so a reload (or the next page) reads older data, and a "save, reload, same place"
// check fails though the game saved correctly. An http origin has normal, dependable storage.
//   const site = await serveFile(DIST); await page.goto(site.url); ... await site.close();
// site.allows(url) is true for the server's own requests (for tests that block everything else).
import http from 'node:http';
import { readFileSync } from 'node:fs';

export async function serveFile(file) {
  const server = http.createServer((req, res) => {
    // Chrome asks an http origin for /favicon.ico (a file:// page never did): answer with nothing, not a 404 error.
    if (req.url === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    if (req.url !== '/' && req.url !== '/index.html') { res.writeHead(404); res.end(); return; }
    let body;
    try { body = readFileSync(file); } catch (e) { res.writeHead(500); res.end(String(e)); return; }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    res.end(body);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const origin = `http://127.0.0.1:${server.address().port}`;
  return {
    url: `${origin}/`,
    origin,
    allows: (u) => u.startsWith(origin + '/'),
    close: () => new Promise((r) => { server.closeAllConnections?.(); server.close(() => r()); }),
  };
}
