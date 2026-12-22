// Cloud saves: a player's progress, unlocks, settings and round in progress, kept on the team server so another
// computer picks up where they left off. The browser copy stays the working copy (and the only one with no
// server); the server holds one document per player, versioned by rev.
//
// What syncs: the fdeg2.* keys in SAVE_KEYS (career, drills, settings, profile, wardrobe, learning center, the
// side games, the round in progress). Not world position, music or the minimap (each computer keeps its own).
//
// When two computers both changed the save since they last synced, the rule is:
//   - round history and drills: merged, nothing lost (each round and drill is kept once)
//   - everything else (tier, settings, profile, unlocks, the round in progress): the copy saved most recently wins
// The player sees one line saying which happened.

export const SAVE_KEYS = ['pro', 'drills', 'settings', 'profile', 'wardrobe', 'learn', 'yard', 'tower', 'works', 'docks', 'drill', 'round', 'roundsc'];
export const MAX_SAVE = 600 * 1024; // bytes of JSON

// Keep only the keys that sync, each a JSON value.
export function cleanSave(d) {
  const out = {};
  if (!d || typeof d !== 'object' || Array.isArray(d)) return out;
  for (const k of SAVE_KEYS) if (d[k] !== undefined && d[k] !== null) out[k] = d[k];
  return out;
}

const histKey = h => h && typeof h === 'object' ? h.awardId || [h.sid, h.date, h.at || '', h.avg].join('|') : '';
const drillKey = d => d && typeof d === 'object' ? [d.kind, d.date, d.at || '', d.seed].join('|') : '';
function union(a, b, key) {
  const seen = new Set(), out = [];
  for (const x of [...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])]) { const k = key(x); if (!k || seen.has(k)) continue; seen.add(k); out.push(x); }
  return out.sort((x, y) => (+x.at || Date.parse(x.date) || 0) - (+y.at || Date.parse(y.date) || 0));
}

// Merge two saves that both changed. newer is the one saved most recently.
export function mergeSaves(newer, older) {
  newer = cleanSave(newer); older = cleanSave(older);
  const out = Object.assign({}, older, newer);
  if (newer.pro || older.pro) {
    const pn = newer.pro || {}, po = older.pro || {};
    out.pro = Object.assign({}, po, pn, { hist: union(po.hist, pn.hist, histKey).slice(-500) });
  }
  if (newer.drills || older.drills) out.drills = union(older.drills, newer.drills, drillKey).slice(-400);
  return out;
}

const stable = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, kk) => (o[kk] = x[kk], o), {}) : x);
export const sameSave = (a, b) => stable(cleanSave(a)) === stable(cleanSave(b));

// What to do when the page opens or syncs, from the local copy, the server's copy and what the page last synced.
//   local:  { data, dirty, base }   base = the server rev this browser last saw; dirty = changed since then
//   remote: { data, rev, updated_at } or null
// Returns { action: 'none' | 'push' | 'pull' | 'merge', data, note }
export function plan(local, remote, localAt = 0) {
  const base = +local.base || 0;
  if (!remote) return Object.keys(cleanSave(local.data)).length ? { action: 'push', data: cleanSave(local.data) } : { action: 'none' };
  if (remote.rev === base) return local.dirty ? { action: 'push', data: cleanSave(local.data) } : { action: 'none' };
  // The server has a newer save than this browser has seen.
  if (!local.dirty || !Object.keys(cleanSave(local.data)).length) return { action: 'pull', data: cleanSave(remote.data), note: 'Loaded your save from the team server.' };
  if (sameSave(local.data, remote.data)) return { action: 'pull', data: cleanSave(remote.data) };
  const localNewer = (+localAt || 0) > (+remote.updated_at || 0);
  const data = localNewer ? mergeSaves(local.data, remote.data) : mergeSaves(remote.data, local.data);
  return { action: 'merge', data, note: localNewer
    ? 'This computer and the team server both had changes: rounds and drills from both are kept, and this computer\'s newer settings and progress won.'
    : 'This computer and the team server both had changes: rounds and drills from both are kept, and the team server\'s newer settings and progress won.' };
}
