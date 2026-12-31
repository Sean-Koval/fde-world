// What you learn by looking round a company (no UI). The things themselves are in data/floors.json (from
// scenarios/floors/*.yaml, docs/FLOORS.md). How looking feeds the round, so it counts fairly and gives nothing away:
//   fact     the object shows an important or bonus fact in full. It counts as found, exactly like hearing it.
//   clue     a sign of a critical fact or a trap, with none of its numbers. It earns nothing by itself. The first time
//            you then ask the right person about it, the question is on the house (tier 1 and 2) or doesn't count
//            against your questions-per-finding score (every tier): you came prepared.
//   counter  something that doesn't fit what a person told you. It earns nothing; it saves you from a red herring.
//   color    the place itself.
// Critical facts and traps can only be earned by asking a person.
import { factOf } from './round-state.js';

export const LED_MAX = 3; // prepared questions that come back per round
export const floorData = sc => (sc && sc.floor) || null;
export const looksOf = sc => (floorData(sc)?.looks || []);
export const lookOf = (sc, id) => looksOf(sc).find(l => l.id === id) || null;
export const lookAt = (sc, at) => looksOf(sc).find(l => l.at === at) || null;
export const staffOf = (sc, id) => (floorData(sc)?.staff || []).find(s => s.id === id) || null;
export const hasSeen = (R, id) => (R.seen || []).some(s => s.id === id);
export const seenCount = (sc, R) => ({ n: looksOf(sc).filter(l => hasSeen(R, l.id)).length, of: looksOf(sc).length });

// Look at something. Returns { first, look, found } where found is the fact id it showed you for the first time.
export function takeLook(sc, R, id) {
  const look = lookOf(sc, id); if (!look) return null;
  R.seen = Array.isArray(R.seen) ? R.seen : [];
  const first = !hasSeen(R, id); let found = null;
  if (first) R.seen.push({ id, at: R.act || 0, q: (R.log || []).length });
  if (first && look.says === 'fact' && look.about && !R.srv && R.scr === 'discovery') {
    const f = factOf(sc, look.about);
    if (f && (f.kind === 'important' || f.kind === 'bonus') && !R.found.includes(f.id)) { R.found.push(f.id); R.foundBy = { ...(R.foundBy || {}), [f.id]: id }; found = f.id; }
  }
  return { first, look, found };
}
// The clue you had seen before this question earned one of these findings, or null.
export function ledBy(sc, R, hits) {
  if (!hits || !hits.length || (R.log || []).filter(l => l.led).length >= LED_MAX) return null;
  const l = looksOf(sc).find(x => x.says === 'clue' && x.about && hits.includes(x.about) && hasSeen(R, x.id));
  return l ? l.id : null;
}
// Has the person said the thing this object argues with? Only then does the panel say so (tier 1 and 2).
export function argues(sc, R, look) {
  const a = look && look.says === 'counter' && look.against; if (!a) return null;
  return (R.log || []).find(l => l.to === a.who && (l.id === a.id || (a.id === 'broad' && l.kind === 'broad'))) || null;
}
// What to say to someone you've already been talking to when you come back in.
export function backLine(sc, id) { return floorData(sc)?.back?.[id] || "You're back. Good. Where were we?"; }
export const seenNotes = (sc, R) => (R.seen || []).map(s => ({ ...s, look: lookOf(sc, s.id) })).filter(x => x.look);
