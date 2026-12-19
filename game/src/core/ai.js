// Models for the round. On claude.ai: the page runtime, const sample = await window.claude.use('sample').
// Served by the local bridge or the team server (window.FDE_CONFIG): their own sample endpoint (core/backend.js).
// Falls back to scripted answers when unavailable, refused or failing.
import { readConfig, httpSample, TIERS } from './backend.js';
export const AI = { fn: null, state: 'connecting', listeners: new Set(), backend: 'artifact', label: 'Claude', tiers: TIERS.slice() };
const notify = () => { for (const f of AI.listeners) { try { f(AI.state); } catch (e) { /* ignore */ } } };
export function onAI(f) { AI.listeners.add(f); return () => AI.listeners.delete(f); }
export async function connectAI(win = (typeof window !== 'undefined' ? window : {}), timeoutMs = 65000) {
  const cfg = readConfig(win);
  if (cfg) {
    // Local bridge or team server: ask it once whether a model is there (it answers fast either way).
    AI.backend = cfg.backend; AI.label = cfg.label; AI.tiers = cfg.tiers.slice(); AI.cfg = cfg;
    if (!cfg.tiers.length) { AI.state = 'unavailable'; notify(); return AI; }
    AI.fn = httpSample(cfg, win.fetch ? win.fetch.bind(win) : undefined); AI.state = 'on';
    notify(); return AI;
  }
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
// The backend may serve only some jobs: Antigravity runs only the once-a-round grader (quick = referee,
// default = stakeholder voice and teammate review, complex = grader). The rest stays scripted.
export const aiServes = tier => AI.tiers.includes(tier);
export function aiOff(e) { if (e && e.code === 'not_granted') { AI.state = 'refused'; notify(); return true; } return false; }
export function withTimeout(p, ms) { let t; return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej({ code: 'timeout' }), ms); })]).finally(() => clearTimeout(t)); }
export function aiLabel(SET) {
  if (SET.mode === 'scripted') return 'Scripted answers';
  const who = AI.backend === 'artifact' ? 'Claude' : AI.label;
  if (AI.state === 'on' && !aiServes('quick')) return `Grading by ${who}, scripted stakeholders`;
  return { connecting: `Connecting to ${who}`, on: `Played by ${who}`, unavailable: `${who} not available: scripted answers`, refused: `${who} not allowed: scripted answers` }[AI.state] || 'Scripted answers';
}
export function _setAI(fn, state, tiers) { AI.fn = fn; AI.state = state; AI.tiers = tiers || TIERS.slice(); notify(); }
