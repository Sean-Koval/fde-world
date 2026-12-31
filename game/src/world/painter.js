// Asks the worker (world/paintworker.js) for a painted map. Where there is no worker (the team server's page, an old browser) or
// it failed, paintLater() answers null and whoever asked paints the map here, as it always did.
import makeWorker from 'virtual:fde-paintworker';
import { SHEETS } from './bld3d.js';

let w = null, off = false, n = 0;
const waiting = new Map();
const quit = (why) => { off = true; console.warn('[world] maps are painted on the page:', why); w?.terminate(); w = null; for (const f of waiting.values()) f(null); waiting.clear(); };
function worker() {
  if (off || w) return w;
  if (!makeWorker || typeof OffscreenCanvas === 'undefined') { off = true; return null; }
  try {
    w = makeWorker();
    w.onmessage = ({ data }) => { const f = waiting.get(data.id); waiting.delete(data.id); if (data.error) { f?.(null); quit(data.error); } else f?.(data.map); };
    w.onerror = (e) => { e.preventDefault?.(); quit(e.message || 'the worker did not start'); };
    w.postMessage({ art: Object.fromEntries(SHEETS.map(([k, url]) => [k.slice(4), new URL(url, location.href).href])) });
  } catch (e) { quit(e); }
  return w;
}
export const paintsAway = () => !!worker();
// list: listCompanies(). o: see paintworker.js. -> a promise of an ImageBitmap (or null: paint it yourself), or null at once.
export function paintLater(list, o) {
  const k = worker(); if (!k) return null;
  return new Promise((res) => {
    const id = ++n, late = setTimeout(() => quit('no answer'), 12000);
    waiting.set(id, (m) => { clearTimeout(late); res(m); }); k.postMessage({ id, list: list.map((c) => ({ ...c })), o });
  });
}
