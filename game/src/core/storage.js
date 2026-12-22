// localStorage under fdeg2.* keys. Every access is wrapped: storage may be missing or throw (private mode, sandbox).
const P = 'fdeg2.';
// Writers can be watched (cloud saves mark the save changed and sync it a few seconds later).
const watchers = [];
export const onWrite = fn => { watchers.push(fn); };
const told = k => { for (const fn of watchers) { try { fn(k); } catch (e) { /* a watcher never breaks a save */ } } };
export const store = {
  get(k, d) { try { const v = localStorage.getItem(P + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); told(k); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(P + k); told(k); } catch (e) { /* ignore */ } },
};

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
  return store.get('roundPrevious', null);
}

export function saveDraft(round, sc, replace = false) {
  const previous = readDraft();
  if (!replace && round.saveSeq && (!previous || previous.awardId !== round.awardId || previous.saveSeq !== round.saveSeq)) return 'conflict';
  const awardId = round.awardId || (round.srv?.id ? 'server.' + round.srv.id : round.sid + '.' + round.started);
  const saveSeq = Math.max(previous?.saveSeq || 0, round.saveSeq || 0) + 1;
  // A public round needs its earned facts as well as the draft. Do not claim
  // success if the browser refused either part.
  if ((round.srv || sc?.pack) && !store.set('roundsc', sc)) return 'failed';
  if (!store.set('round', { ...round, awardId, saveSeq })) return 'failed';
  Object.assign(round, { awardId, saveSeq });
  if (previous && previous.sid === round.sid) store.set('roundPrevious', previous);
  else store.del('roundPrevious');
  return 'ok';
}

export function clearDraft() {
  store.del('round'); store.del('roundsc'); store.del('roundPrevious');
}
