// A worker whose code travels inside the one-file page, zipped (game/vite.config.js): unzipped and started the first time it is
// asked for. Answers something to use as a Worker straight away; what is posted before the real one is up waits for it. If the
// browser or the host won't have it, onerror is told, and the page does the work itself.
export function packedWorker(zipped) {
  const early = []; let real = null, over = false;
  const w = { onmessage: null, onerror: null, postMessage(m, moved) { if (real) real.postMessage(m, moved || []); else early.push([m, moved || []]); }, terminate() { over = true; real?.terminate(); } };
  (async () => {
    const code = await new Response(new Blob([Uint8Array.from(atob(zipped), (c) => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
    if (over) return;
    const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
    real = new Worker(url, { type: 'module' });
    real.onmessage = (e) => w.onmessage?.(e); real.onerror = (e) => { if (!over) w.onerror?.(e); };
    for (const [m, moved] of early.splice(0)) real.postMessage(m, moved);
  })().catch((e) => { if (!over) w.onerror?.({ message: String(e?.message || e) }); });
  return w;
}
