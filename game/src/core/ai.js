// Claude through the page runtime: const sample = await window.claude.use('sample').
// Falls back to scripted answers when unavailable, refused or failing.
export const AI = { fn: null, state: 'connecting', listeners: new Set() };
const notify = () => { for (const f of AI.listeners) { try { f(AI.state); } catch (e) { /* ignore */ } } };
export function onAI(f) { AI.listeners.add(f); return () => AI.listeners.delete(f); }
export async function connectAI(win = (typeof window !== 'undefined' ? window : {}), timeoutMs = 65000) {
  try {
    const c = win.claude;
    if (!c || typeof c.use !== 'function') { AI.state = 'unavailable'; notify(); return AI; }
    const s = await Promise.race([c.use('sample'), new Promise(r => setTimeout(() => r(null), timeoutMs))]);
    AI.fn = s || null; AI.state = s ? 'on' : 'unavailable';
  } catch (e) { AI.state = (e && e.code === 'not_granted') ? 'refused' : 'unavailable'; }
  notify();
  return AI;
}
export const useAI = SET => SET.mode === 'claude' && !!AI.fn && AI.state === 'on';
export function aiOff(e) { if (e && e.code === 'not_granted') { AI.state = 'refused'; notify(); return true; } return false; }
export function withTimeout(p, ms) { let t; return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej({ code: 'timeout' }), ms); })]).finally(() => clearTimeout(t)); }
export function aiLabel(SET) {
  if (SET.mode === 'scripted') return 'Scripted answers';
  return { connecting: 'Connecting to Claude', on: 'Played by Claude', unavailable: 'Claude not available: scripted answers', refused: 'Claude not allowed: scripted answers' }[AI.state] || 'Scripted answers';
}
export function _setAI(fn, state) { AI.fn = fn; AI.state = state; notify(); }
