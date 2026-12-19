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
import { scriptedRef, elaborateRef, refText, isRecap } from '../../game/src/core/referee.js';
import { score, judgeRound, verdictOf } from '../../game/src/core/scoring.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const SCENARIO_FILE = join(ROOT, 'game', 'src', 'data', 'scenarios.json');

export function loadScenarios(file = SCENARIO_FILE) {
  const data = JSON.parse(readFileSync(file, 'utf8'));
  const by = Object.fromEntries(data.scenarios.map(s => [s.id, s]));
  return { version: String(data.version || ''), list: data.scenarios, get: id => by[id] || null };
}

// What a player may see before playing: the brief and the cast, never facts, answer keys, samples or checks.
export function publicPack(sc) {
  return {
    id: sc.id, company: sc.company, title: sc.title, vertical: sc.vertical, tier: sc.tier, brief: sc.brief,
    cast: sc.cast.map(c => ({ id: c.id, name: c.name, role: c.role, greet: c.greet, persona: c.persona, speaking_style: c.speaking_style })),
  };
}

// Card fields the client writes; everything else in the round state is the server's.
const CARD_KEYS = ['problem', 'problemAtLock', 'cardEdits', 'refusals', 'plan', 'planBefore', 'curve', 'curveAt', 'replanStart', 'replanSecs',
  'design', 'designBefore', 'probes', 'probeAns', 'curve2', 'curve2At', 'redesignStart', 'redesignSecs', 'judgeCall', 'push', 'exec', 'self',
  'ship', 'shipOrder', 'take', 'hints', 'hintUsed', 'act', 'locks'];
const clip = (v, n = 4000) => typeof v === 'string' ? v.slice(0, n) : v;
function cleanCards(src) {
  const out = {};
  for (const k of CARD_KEYS) {
    if (src[k] === undefined) continue;
    try { out[k] = JSON.parse(JSON.stringify(src[k], (kk, v) => clip(v))); } catch (e) { /* skip */ }
  }
  if (JSON.stringify(out).length > 120000) throw Object.assign(new Error('cards too large'), { status: 413, code: 'too_large' });
  return out;
}

// One question through the server's referee. Mutates R like the page's ask() does (log, found, budget, shifts).
export function askOn(sc, R, to, q) {
  q = String(q || '').slice(0, 1200).trim();
  if (!q || !sc.cast.some(c => c.id === to)) return null;
  if (R.budget <= 0) return { kind: 'out_of_questions', hits: [], line: '' };
  R.with = to; R.budget--;
  const ref = elaborateRef(sc, R, q, to) || scriptedRef(sc, R, q, to);
  const line = refText(sc, R, ref, to);
  const free = isRecap(sc, R, ref) || ref.kind === 'delivery'; if (free) R.budget++;
  const newF = ref.hits.filter(h => !R.found.includes(h));
  const i = R.log.length;
  R.log.push({ i, to, q, a: line, hits: ref.hits, kind: ref.kind, id: ref.id, redirect: ref.redirect, pitch: ref.kind === 'pitch', src: 'server', at: R.max - R.budget, fresh: newF.length > 0, ...(free ? { free: true } : {}) });
  if (ref.kind === 'pitch') R.pitches.push(i);
  newF.forEach(h => R.found.push(h));
  const sh = discoveryShift(sc, R, to);
  if (sh) { R.found.push(sh.id); R.shiftAt[sh.id] = R.act; R.log.push({ i: R.log.length, to, q: '', a: sh.text, hits: [sh.id], kind: 'shift', src: 'server', fresh: true }); }
  return { kind: ref.kind, id: ref.id || null, hits: ref.hits, redirect: ref.redirect || null, line, free, news: sh ? sh.text : null, budget: R.budget };
}

// Rebuild a finished round from the client's question log and cards: the server's own discovery, the client's cards.
export function replay(sc, client) {
  const R = newRound(sc, { mode: 'scripted' });
  const log = Array.isArray(client.log) ? client.log.slice(0, 200) : [];
  let asked = 0, ignored = 0;
  for (const l of log) {
    if (!l || !l.q || l.kind === 'shift') continue;
    const r = askOn(sc, R, String(l.to || ''), String(l.q));
    if (!r || r.kind === 'out_of_questions') { ignored++; continue; }
    asked++;
  }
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
