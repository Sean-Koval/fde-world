// Team server board from the page: ranked rounds (the server decides what each question earns and scores the round)
// and practice uploads (played here, re-scored by the server for reference, shown on the self-reported board).
// Only when the page was served by the local bridge started with --server, or by the team server itself
// (window.FDE_CONFIG.board.on). The bridge adds the player's upload token; the page never holds it.
import { readConfig, post } from './backend.js';
import { withTimeout } from './ai.js';

let CFG;
const cfg = () => { if (CFG === undefined) CFG = readConfig(); return CFG; };
export function _setBoardConfig(c) { CFG = c; }
export const boardOn = () => { const c = cfg(); return !!(c && c.board && c.board.on); };
export const boardName = () => (cfg() && cfg().board && cfg().board.name) || 'team board';
// Bridge: /bridge/v1/board/<route> (forwarded to <server>/api/v1/<route>). Team server: /api/v1/<route>.
const route = r => (cfg().backend === 'bridge' ? '/board' : '') + r;

export const BUILD = 'fde-world-2';

// Fields of a round that upload: questions and cards, never the stakeholders' spoken lines.
export function roundBody(sc, R) {
  const keep = ['problem', 'problemAtLock', 'cardEdits', 'refusals', 'plan', 'planBefore', 'curve', 'curveAt', 'replanStart', 'replanSecs', 'design', 'designBefore',
    'probes', 'probeAns', 'curve2', 'curve2At', 'redesignStart', 'redesignSecs', 'judgeCall', 'push', 'exec', 'self', 'ship', 'shipOrder', 'take', 'hints', 'hintUsed', 'act', 'locks'];
  const round = { log: (R.log || []).filter(l => l.q).map(l => ({ to: l.to, q: l.q, at: l.at })) };
  for (const k of keep) if (R[k] !== undefined) round[k] = R[k];
  return round;
}
const summary = res => res ? { avg: res.avg, verdict: res.verdict, fin: res.fin, how: res.how } : null;

export async function uploadPractice(sc, R, client = {}, fetchFn) {
  return post(cfg(), route('/practice'), {
    schema_version: 1, build: BUILD, scenario_id: sc.id, started_at: R.started || 0, ended_at: Date.now(),
    client, round: roundBody(sc, R), local_result: summary(R.res),
  }, fetchFn);
}
export async function rankedStart(sc, fetchFn) { return withTimeout(post(cfg(), route('/rounds'), { scenario_id: sc.id, build: BUILD }, fetchFn), 15000); }
export async function rankedAsk(id, to, question, fetchFn) { return withTimeout(post(cfg(), route(`/rounds/${encodeURIComponent(id)}/ask`), { to, question }, fetchFn), 20000); }
export async function rankedSubmit(sc, R, fetchFn) {
  return post(cfg(), route(`/rounds/${encodeURIComponent(R.ranked.id)}/submit`), { round: roundBody(sc, R), local_result: summary(R.res) }, fetchFn);
}
