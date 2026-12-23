// Team server from the page (only when window.FDE_CONFIG.board.on: the page was served by the team server, or by the
// local bridge started with --server; the bridge adds the player's upload token, the page never holds it).
//
//   Server rounds: the server keeps the fact sheet, the log, the budget and the hints. The page sends questions and
//   cards; the server answers with what each question earned, hints, reactions and probes, and scores the round.
//   Ranked rounds count on the main board if the player hadn't seen that scenario's answers before. On the hosted
//   page every round is a server round (Practice = self-reported), and the server builds every model prompt.
//   Practice uploads: a round played here (local play) is re-scored on the server and shown as self-reported.
// The page built for the team server (npm run build:public) holds no facts or answer keys: a round gets them from
// the server as it goes, and the whole scenario only with the debrief.
import { readConfig, post } from './backend.js';
import { withTimeout } from './ai.js';

let CFG;
const cfg = () => { if (CFG === undefined) CFG = readConfig(); return CFG; };
export function _setBoardConfig(c) { CFG = c; }
export const boardOn = () => { const c = cfg(); return !!(c && c.board && c.board.on); };
export const boardName = () => (cfg() && cfg().board && cfg().board.name) || 'team board';
// The hosted page: every round goes through the server.
export const hosted = () => { const c = cfg(); return !!(c && c.backend === 'server' && boardOn()); };
// Bridge: /bridge/v1/board/<route> (forwarded to <server>/api/v1/<route>). Team server: /api/v1/<route>.
const route = r => (cfg().backend === 'bridge' ? '/board' : '') + r;
const rid = R => encodeURIComponent(R.srv.id);

export const BUILD = 'fde-world-2';

// Fields of a round that upload: questions and cards, never the stakeholders' spoken lines.
export function roundBody(sc, R) {
  const keep = ['problem', 'problemAtLock', 'cardEdits', 'refusals', 'plan', 'planBefore', 'curve', 'curveAt', 'replanStart', 'replanSecs', 'design', 'designBefore',
    'probes', 'probeAns', 'curve2', 'curve2At', 'redesignStart', 'redesignSecs', 'judgeCall', 'push', 'bad', 'exec', 'self', 'ship', 'shipOrder', 'take', 'hints', 'hintUsed', 'act', 'locks', 'work'];
  const round = { log: (R.log || []).filter(l => l.q).map(l => ({ to: l.to, q: l.q, at: l.at })), seen: (R.seen || []).map(s => ({ id: s.id, q: s.q || 0 })) };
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
// The whole scenario, for playing it here (the server notes that this player has now seen its answers).
export async function openScenario(id, fetchFn) { return withTimeout(post(cfg(), route(`/scenarios/${encodeURIComponent(id)}/open`), {}, fetchFn), 15000); }

export async function srvStart(sc, practice, fetchFn) { return withTimeout(post(cfg(), route('/rounds'), { scenario_id: sc.id, build: BUILD, practice: !!practice }, fetchFn), 15000); }
// A question or a finished round is sent under a name of its own, written into the round (R.pendingAsk, R.pendingSubmit) before it
// leaves. If the reply is lost, the same request goes out again under the same name, after a reload too, and the server hands back
// the answer it already gave. A new question gets a new name. Rounds saved before this existed simply have nothing pending.
const newKey = () => { try { return crypto.randomUUID(); } catch (e) { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12); } };
export function pendingAsk(R, to, q) { const p = R.pendingAsk; if (!p || p.to !== to || p.q !== q || typeof p.id !== 'string') R.pendingAsk = { id: 'ask.' + newKey(), to, q }; return R.pendingAsk; }
export function pendingSubmit(sc, R) { const p = R.pendingSubmit; if (!p || typeof p.id !== 'string' || !p.round) R.pendingSubmit = { id: 'submit.' + newKey(), round: JSON.parse(JSON.stringify(roundBody(sc, R))) }; return R.pendingSubmit; }
// Did the server itself turn the request down? Then the same request won't do better. Silence and trouble on the way are worth another try.
export const srvRefused = e => !!e && ['no_round', 'scenario_gone', 'round_closed', 'request_conflict', 'bad_request_id'].includes(e.code);
export async function srvAsk(R, to, question, fetchFn) { return withTimeout(post(cfg(), route(`/rounds/${rid(R)}/ask`), { to, question, request_id: pendingAsk(R, to, question).id }, fetchFn), 60000); }
export async function srvHint(R, mode, fetchFn) { return withTimeout(post(cfg(), route(`/rounds/${rid(R)}/hint`), { mode }, fetchFn), 15000); }
export async function srvReact(sc, R, card, fetchFn) { return withTimeout(post(cfg(), route(`/rounds/${rid(R)}/react`), { card, round: roundBody(sc, R) }, fetchFn), 15000); }
export async function srvProbes(sc, R, fetchFn) { return withTimeout(post(cfg(), route(`/rounds/${rid(R)}/probes`), { round: roundBody(sc, R) }, fetchFn), 60000); }
// A hands-on step that needs the hidden sheet (core/steps/calls.js): the server runs the same code on this round.
export async function srvStep(sc, R, what, arg, fetchFn) { return withTimeout(post(cfg(), route(`/rounds/${rid(R)}/step`), { what, arg: arg || {}, round: roundBody(sc, R) }, fetchFn), 20000); }
export async function srvSubmit(sc, R, fetchFn) { const p = pendingSubmit(sc, R); return withTimeout(post(cfg(), route(`/rounds/${rid(R)}/submit`), { round: p.round, build: BUILD, request_id: p.id }, fetchFn), 120000); }

// Facts and delivery details a question earned join the page's copy of the round pack.
export function takeEarned(sc, v) {
  sc.facts = sc.facts || []; sc.delivery = sc.delivery || [];
  for (const f of (v && v.facts) || []) { const i = sc.facts.findIndex(x => x.id === f.id); if (i < 0) sc.facts.push(f); else sc.facts[i] = Object.assign({}, sc.facts[i], f); }
  if (v && v.delivery && !sc.delivery.some(d => d.id === v.delivery.id)) sc.delivery.push(v.delivery);
}
