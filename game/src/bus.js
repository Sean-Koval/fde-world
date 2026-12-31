// Tiny event bus shared by the world (Phaser) and the round UI (DOM). See docs/ARCHITECTURE.md.
const handlers = new Map();
let held = null;       // events kept for a part of the game that is still loading: { want: Set, list: [[evt, payload]] }
export const bus = {
  // Until release(), an event in `names` that nobody listens to yet waits, and is sent again then. Only the last few.
  hold(names) { held = { want: new Set(names), list: [] }; },
  release() { const l = held?.list || []; held = null; for (const [e, p] of l) bus.emit(e, p); },
  on(evt, fn) { if (!handlers.has(evt)) handlers.set(evt, new Set()); handlers.get(evt).add(fn); return () => bus.off(evt, fn); },
  off(evt, fn) { handlers.get(evt)?.delete(fn); },
  emit(evt, payload = {}) {
    if (held?.want.has(evt) && !handlers.get(evt)?.size) { held.list.push([evt, payload]); if (held.list.length > 4) held.list.shift(); return; }
    for (const fn of [...(handlers.get(evt) || [])]) {
      try { fn(payload); } catch (e) { console.error('[bus]', evt, e); }
    }
  },
};
if (typeof window !== 'undefined') window.__bus = bus;
