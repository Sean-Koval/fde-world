// Server-side round logic for the team board. It imports the same pure modules the page runs (game/src/core),
// so a score on the server is the same function of the same inputs as in the page.
//
// The server owns discovery: it re-runs every question through its own scripted referee, in order, against the
// question budget, and keeps only what the referee says each question earned. A round the client claims found more
// gets the server's count. Card text, timings and the self-grade come from the client.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { newRound, discoveryShift, fireShifts } from '../../game/src/core/round-state.js';
import { scriptedRef, elaborateRef, refText, isRecap, aiRef, gatedRef, aiSay } from '../../game/src/core/referee.js';
import { score, judgeRound, verdictOf } from '../../game/src/core/scoring.js';
import { nextHint, hintTargets } from '../../game/src/core/hints.js';
import { cardReaction, samReactions, execReaction } from '../../game/src/core/reactions.js';
import { scriptedProbes, aiProbes } from '../../game/src/core/review.js';
import { judgeCard, judgeQuestion } from '../../game/src/core/evals.js';
import { cleanWork } from '../../game/src/core/steps/work.js';
import { drawn, alsoShapes } from '../../game/src/core/steps/board.js';
import { stepAnswer, STEP_CALLS } from '../../game/src/core/steps/calls.js';
import { takeLook, ledBy } from '../../game/src/core/floor.js';
import { roundPack, factView, deliveryView } from '../../game/src/core/packs.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const SCENARIO_FILE = join(ROOT, 'game', 'src', 'data', 'scenarios.json');

export function loadScenarios(file = SCENARIO_FILE) {
  const data = JSON.parse(readFileSync(file, 'utf8'));
  // what looking round each company shows (docs/FLOORS.md), kept in its own file beside the scenarios
  try { const floors = JSON.parse(readFileSync(join(dirname(file), 'floors.json'), 'utf8')); for (const s of data.scenarios) if (floors[s.id]) s.floor = floors[s.id]; } catch (e) { /* a scenario file on its own */ }
  const by = Object.fromEntries(data.scenarios.map(s => [s.id, s]));
  return { version: String(data.version || ''), list: data.scenarios, get: id => by[id] || null };
}

// What a player may see before the debrief: see game/src/core/packs.js. The judge check's numbers are shown to the
// player on the review screen, so they travel with the pack.
export function publicPack(sc) { return roundPack(sc, { judge: judgeCard(sc) }); }
export const hintLeft = (sc, R) => hintTargets(sc, R).length;

// Card fields the client writes; everything else in the round state is the server's.
export const CARD_KEYS = ['problem', 'problemAtLock', 'cardEdits', 'refusals', 'plan', 'planBefore', 'curve', 'curveAt', 'replanStart', 'replanSecs',
  'design', 'designBefore', 'probes', 'probeAns', 'curve2', 'curve2At', 'redesignStart', 'redesignSecs', 'judgeCall', 'push', 'bad', 'exec', 'self',
  'ship', 'shipOrder', 'take', 'hints', 'hintUsed', 'act', 'locks', 'work'];
const clip = (v, n = 4000) => typeof v === 'string' ? v.slice(0, n) : v;
function cleanCards(src) {
  const out = {};
  for (const k of CARD_KEYS) {
    if (src[k] === undefined) continue;
    if (k === 'work') { out.work = cleanWork(src.work); continue; }
    try { out[k] = JSON.parse(JSON.stringify(src[k], (kk, v) => clip(v))); } catch (e) { /* skip */ }
  }
  if (out.design) { delete out.design.also; const b = out.work && out.work.board; if (drawn(b)) out.design.also = alsoShapes(b); } // read off the drawing, never taken from the page
  if (JSON.stringify(out).length > 120000) throw Object.assign(new Error('cards too large'), { status: 413, code: 'too_large' });
  return out;
}

// One question through the server's referee. Mutates R like the page's ask() does (log, found, budget, shifts).
// Scripted, synchronous: used to replay uploads.
export function askOn(sc, R, to, q) {
  q = String(q || '').slice(0, 1200).trim();
  if (!q || !sc.cast.some(c => c.id === to)) return null;
  if (R.budget <= 0) return { kind: 'out_of_questions', hits: [], line: '' };
  R.with = to; R.budget--;
  const ref = elaborateRef(sc, R, q, to) || scriptedRef(sc, R, q, to);
  return applyAsk(sc, R, to, q, ref, refText(sc, R, ref, to), 'server');
}

// A live question in a server round: the server's referee (its model when it has one, checked against the closed
// list, else scripted) and, when it has a voice model, the stakeholder's spoken line. Returns what the page needs,
// including the facts this question earned (the page holds no others).
export async function askLive(sc, R, to, q, { referee = null, voice = null } = {}) {
  q = String(q || '').slice(0, 1200).trim();
  if (!q || !sc.cast.some(c => c.id === to)) return null;
  if (R.budget <= 0) return { kind: 'out_of_questions', hits: [], line: '' };
  const before = new Set(R.found);
  R.with = to; R.budget--;
  let ref = elaborateRef(sc, R, q, to), how = 'script';
  if (!ref && referee) { try { ref = await gatedRef(referee, sc, R, q, to); how = ref.by || 'model'; } catch (e) { ref = null; } }
  if (!ref) ref = scriptedRef(sc, R, q, to);
  let line = refText(sc, R, ref, to), voiced = false;
  if (voice && ref.kind !== 'redirect' && !ref.steer && !isRecap(sc, R, ref)) { try { line = await aiSay(voice, sc, R, q, to, ref); voiced = true; } catch (e) { /* scripted line */ } }
  const r = applyAsk(sc, R, to, q, ref, line, voiced ? 'claude' : 'server');
  const fresh = R.found.filter(id => !before.has(id));
  r.facts = fresh.filter(id => !String(id).startsWith('S')).map(id => { const f = sc.facts.find(f => f.id === String(id).replace('+', '')); return f ? factView(f, String(id).endsWith('+') || R.found.includes(f.id + '+')) : null; }).filter(Boolean);
  if (ref.kind === 'delivery') { const d = (sc.delivery || []).find(d => d.id === ref.id); if (d) r.delivery = deliveryView(d); }
  r.voiced = voiced; r.referee = how; r.hint_left = hintLeft(sc, R);
  return r;
}

function applyAsk(sc, R, to, q, ref, line, src) {
  const free = isRecap(sc, R, ref) || ref.kind === 'delivery' || ref.kind === 'aside' || (ref.kind === 'nonsense' && !ref.steer); if (free) R.budget++;
  const newF = ref.hits.filter(h => !R.found.includes(h));
  const led = !R.srv && !free ? ledBy(sc, R, newF) : null; if (led && sc.tier <= 2) R.budget++;
  const i = R.log.length;
  R.log.push({ i, to, q, a: line, hits: ref.hits, kind: ref.kind, id: ref.id, redirect: ref.redirect, pitch: ref.kind === 'pitch', ...(ref.steer ? { steer: true } : {}), src, at: R.max - R.budget, fresh: newF.length > 0, ...(free || (led && sc.tier <= 2) ? { free: true } : {}), ...(led ? { led } : {}) });
  if (ref.kind === 'pitch') R.pitches.push(i);
  newF.forEach(h => R.found.push(h));
  const sh = discoveryShift(sc, R, to);
  if (sh) { R.found.push(sh.id); R.shiftAt[sh.id] = R.act; R.log.push({ i: R.log.length, to, q: '', a: sh.text, hits: [sh.id], kind: 'shift', src: 'server', fresh: true }); }
  return { kind: ref.kind, id: ref.id || null, hits: ref.hits, redirect: ref.redirect || null, line, free, ...(ref.steer ? { steer: true } : {}), news: sh ? sh.text : null, news_id: sh ? sh.id : null, budget: R.budget };
}

// Merge the client's cards into the server's round state (discovery stays the server's).
export function mergeCards(R, client) {
  const c = cleanCards(client || {});
  for (const k of Object.keys(c)) if (!['act', 'locks', 'hints', 'hintUsed'].includes(k)) R[k] = c[k]; // hints are the server's
  return R;
}
// Mid-round help that needs the hidden fact sheet, computed on the server.
export function serverHint(sc, R, mode) { const h = nextHint(sc, R, mode === 'hard' ? 'hard' : 'easy'); return { hint: h, hints: R.hints || [], hint_left: hintLeft(sc, R) }; }
export function serverReaction(sc, R, card) {
  if (card === 'sam') return samReactions(sc, R);
  if (card === 'exec') return execReaction(sc, R);
  if (['problem', 'plan', 'design'].includes(card)) return cardReaction(sc, R, card);
  return null;
}
// A hands-on step that needs the hidden sheet: which cheats get through, how the cases run, what the executive asks next.
export function serverStep(sc, R, what, arg) { const a = arg && typeof arg === 'object' ? arg : {}; return STEP_CALLS.includes(what) ? stepAnswer(sc, R, what, { allow: typeof a.allow === 'string' ? a.allow.slice(0, 2000) : '' }) : null; }
export async function serverProbes(sc, R, sample = null) {
  let p = null;
  if (sample) { try { p = await aiProbes(sample, sc, R); } catch (e) { p = null; } }
  return { probes: p || scriptedProbes(sc, R), src: p ? 'claude' : 'script', judge_q: judgeQuestion(sc, R) };
}

// Rebuild a finished round from the client's question log and cards: the server's own discovery, the client's cards.
export function replay(sc, client) {
  const R = newRound(sc, { mode: 'scripted' });
  const log = Array.isArray(client.log) ? client.log.slice(0, 200) : [];
  let asked = 0, ignored = 0;
  // what the player looked at, in order with the questions: the server decides what each thing shows
  R.scr = 'discovery'; const seen = Array.isArray(client.seen) ? client.seen.slice(0, 20) : [], look = n => { while (seen.length && !(Number(seen[0] && seen[0].q) > n)) { const s = seen.shift(); if (s && s.id) takeLook(sc, R, String(s.id)); } };
  for (const l of log) {
    if (!l || !l.q || l.kind === 'shift') continue;
    look(R.log.length);
    const r = askOn(sc, R, String(l.to || ''), String(l.q));
    if (!r || r.kind === 'out_of_questions') { ignored++; continue; }
    asked++;
  }
  look(1e9);
  Object.assign(R, cleanCards(client));
  R.with = null;
  for (const phase of ['framing', 'decomposition', 'design']) fireShifts(sc, R, phase);
  return { R, asked, ignored };
}

// Score a round the way the page does (checks, then the optional grader blend). sample is a model or null.
export async function scoreRound(sc, R, sample = null) {
  const { res } = await judgeRound(sc, R, sample);
  return res;
}
export const summary = res => res ? { avg: res.avg, verdict: res.verdict || verdictOf(res.avg), fin: res.fin, af: (res.af || []).length, how: res.how } : null;
export { score };
