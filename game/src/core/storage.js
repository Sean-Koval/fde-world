// localStorage under fdeg2.* keys. Every access is wrapped: storage may be missing or throw (private mode, sandbox).
const P = 'fdeg2.';
// Writers can be watched (cloud saves mark the save changed and sync it a few seconds later).
const watchers = [];
export const onWrite = fn => { watchers.push(fn); };
const told = k => { for (const fn of watchers) { try { fn(k); } catch (e) { /* a watcher never breaks a save */ } } };
export const store = {
  get(k, d) {
    let raw = null; try { raw = localStorage.getItem(P + k); } catch (e) { return d; }
    if (raw === null || raw === '') return d;
    try { return JSON.parse(raw); } catch (e) { return mend(k, raw, d); }
  },
  set(k, v) { try { const s = JSON.stringify(v); localStorage.setItem(P + k, s); if (KEEP.includes(k)) try { localStorage.setItem(P + 'copy.' + k, s); } catch (e) { /* the copy is a bonus */ } told(k); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(P + k); if (KEEP.includes(k)) localStorage.removeItem(P + 'copy.' + k); told(k); } catch (e) { /* ignore */ } },
};
// What would hurt to lose keeps a second copy. If the first no longer reads, the copy takes its place, and the damaged
// text is set aside under `broken.` so nothing is thrown away. The page says so once (takeMended).
const KEEP = ['pro', 'drills', 'parked', 'profile'], mended = new Map();
export const takeMended = () => { const l = [...mended]; mended.clear(); return l.map(([key, ok]) => ({ key, ok })); };
function mend(k, raw, d) {
  let v; try { const c = localStorage.getItem(P + 'copy.' + k); if (c) v = JSON.parse(c); } catch (e) { v = undefined; }
  try { localStorage.setItem(P + 'broken.' + k, String(raw).slice(0, 200000)); if (v !== undefined) localStorage.setItem(P + k, JSON.stringify(v)); else localStorage.removeItem(P + k); } catch (e) { /* read-only storage: use what we have */ }
  if (KEEP.includes(k) || k === 'round') mended.set(k, v !== undefined);
  return v === undefined ? d : v;
}

// Copy v1 keys (fdeg1.set, fdeg1.pro, fdeg1.round) to v2 once, so a v1 player keeps settings and history.
// The v1 keys are left in place. Returns a short report for tests.
export function migrateV1(ls) {
  const out = { migrated: [], skipped: false };
  try {
    ls = ls || localStorage;
    if (ls.getItem(P + 'migrated')) { out.skipped = true; return out; }
    const read = k => { try { const v = ls.getItem('fdeg1.' + k); return v ? JSON.parse(v) : null; } catch (e) { return null; } };
    const set1 = read('set'), pro1 = read('pro'), round1 = read('round');
    if (set1 && !ls.getItem(P + 'settings')) {
      const s = {};
      if (set1.look === 'calm' || set1.look === 'pixel') s.look = set1.look;
      if (set1.mode === 'claude' || set1.mode === 'scripted') s.mode = set1.mode;
      if (typeof set1.testing === 'boolean') s.testing = set1.testing;
      if (typeof set1.fast === 'boolean') s.fast = set1.fast;
      if (typeof set1.curveT2 === 'boolean') s.curveT2 = set1.curveT2;
      ls.setItem(P + 'settings', JSON.stringify(s)); out.migrated.push('settings');
    }
    if (pro1 && !ls.getItem(P + 'pro')) {
      const pro = { tier: +pro1.tier || 2, hist: Array.isArray(pro1.hist) ? pro1.hist : [], seen: !!pro1.seen,
        up: Array.isArray(pro1.up) ? pro1.up : [], down: +pro1.down || 0, from: 'v1' };
      ls.setItem(P + 'pro', JSON.stringify(pro)); out.migrated.push('pro');
    }
    if (round1 && round1.sid && !ls.getItem(P + 'round')) {
      ls.setItem(P + 'round', JSON.stringify(Object.assign({ v: 1 }, round1))); out.migrated.push('round');
    }
    ls.setItem(P + 'migrated', JSON.stringify({ at: Date.now(), keys: out.migrated }));
  } catch (e) { out.error = String(e && e.message || e); }
  return out;
}

// Keep the existing round key and shape for cloud sync and older saves. A
// previous local version is used only if a present key no longer parses.
// An absent key means the player finished or abandoned the engagement.
export function readDraft() {
  try {
    const raw = localStorage.getItem(P + 'round');
    if (raw === null) return null;
    const value = JSON.parse(raw);
    if (value?.sid) return value;
  } catch { /* try the last intact snapshot */ }
  const last = store.get('roundPrevious', null); mended.set('round', !!last); return last;
}

export const roundId = r => (r && (r.awardId || (r.srv?.id ? 'server.' + r.srv.id : r.sid + '.' + r.started))) || null;

export function saveDraft(round, sc, replace = false) {
  let previous = readDraft();
  // The slot holds a different engagement (this one was put aside, here or in another tab): put that one aside and take
  // the slot back. Nothing is lost either way, so there is nothing to ask.
  if (round.saveSeq && previous?.awardId !== round.awardId) {
    const id = roundId(round), mine = parked().find(x => x.id === id);
    // Two tabs that write at the same moment can each miss what the other wrote, and this round is then in neither
    // place. The copy in this tab is whole, so it goes back, unless the round was finished or dropped somewhere.
    const lost = mine ? mine.round.saveSeq <= round.saveSeq : !isEnded(id);
    if (replace || lost) { if (!parkDraft()) return 'failed'; previous = mine ? mine.round : null; unpark(id); replace = true; }
  }
  if (!replace && round.saveSeq && (!previous || previous.awardId !== round.awardId || previous.saveSeq !== round.saveSeq)) return 'conflict';
  const awardId = roundId(round);
  const saveSeq = Math.max(previous?.saveSeq || 0, round.saveSeq || 0) + 1, savedAt = Date.now();
  // A public round needs its earned facts as well as the draft. Do not claim
  // success if the browser refused either part.
  if ((round.srv || sc?.pack) && !store.set('roundsc', sc)) return 'failed';
  if (!store.set('round', { ...round, awardId, saveSeq, savedAt })) return 'failed';
  Object.assign(round, { awardId, saveSeq, savedAt });
  if (previous && previous.sid === round.sid) store.set('roundPrevious', previous);
  else store.del('roundPrevious');
  return 'ok';
}

// Rounds that are over (finished or dropped), the last 40, so a second tab still holding one can't bring it back.
export function endRound(...ids) { const l = store.get('ended', []); store.set('ended', [...new Set([...ids.filter(Boolean), ...(Array.isArray(l) ? l : [])])].slice(0, 40)); }
const isEnded = id => { const l = store.get('ended', []), h = store.get('pro', {})?.hist; return (Array.isArray(l) && l.includes(id)) || (Array.isArray(h) && h.some(x => x && x.awardId === id)); };

export function clearDraft() {
  store.del('round'); store.del('roundsc'); store.del('roundPrevious');
}

// ---- engagements put aside. One round is in hand (`round`); walk into another company and it waits here, whole, until
// you go back. A list of { id, round, sc? }, newest first; sc only for a round whose fact sheet came from a server.
export const PARK_MAX = 6;
export function parked() {
  const l = store.get('parked', []), cur = roundId(readDraft()), seen = new Set(cur ? [cur] : []);
  return (Array.isArray(l) ? l : []).filter(x => { if (!x || !x.round || !x.round.sid) return false; x.id = roundId(x.round); if (seen.has(x.id)) return false; seen.add(x.id); return true; });
}
export const unpark = id => { const l = store.get('parked', []), all = Array.isArray(l) ? l : [], rest = all.filter(x => x && x.round && roundId(x.round) !== id); if (!rest.length) store.del('parked'); else if (rest.length !== all.length) store.set('parked', rest); };
// Put the round in hand aside. True when there was nothing to put aside or it is safely written.
export function parkDraft() {
  const r = readDraft(); if (!r) return true;
  const kept = store.get('roundsc', null), id = roundId(r), rest = parked().filter(x => x.id !== id);
  if (!store.set('parked', [{ id, round: { ...r, awardId: id }, ...(kept && kept.id === r.sid ? { sc: kept } : {}) }, ...rest])) return false;
  clearDraft(); return true;
}
// Take one up again; whatever was in hand is put aside first.
export function takeUp(id) {
  const x = parked().find(q => q.id === id); if (!x) return false;
  if (!parkDraft()) return false;
  if (x.sc && !store.set('roundsc', x.sc)) return false;
  if (!store.set('round', x.round)) return false;
  unpark(id); return true;
}
// Every engagement under way, the one in hand first.
export const openRounds = () => { const r = readDraft(); return [...(r ? [{ id: roundId(r), round: r, now: true }] : []), ...parked()]; };
