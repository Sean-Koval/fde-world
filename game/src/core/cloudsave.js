// Cloud saves: a player's progress, unlocks, settings and round in progress, kept on the team server so another
// computer picks up where they left off. The browser copy stays the working copy (and the only one with no
// server); the server holds one document per player, versioned by rev.
//
// What syncs: the fdeg2.* keys in SAVE_KEYS (career, drills, settings, profile, wardrobe, learning center, the
// side games, the round in progress). Not world position, music or the minimap (each computer keeps its own).
//
// When two computers both changed the save since they last synced, the rule is:
//   - round history and drills: merged, nothing lost (each round and drill is kept once)
//   - engagements under way: both kept (the newer copy of the same one), unless its result is already in the history
//   - everything else (tier, settings, profile, unlocks): the copy saved most recently wins
// The player sees one line saying which happened.

export const SAVE_KEYS = ['pro', 'drills', 'settings', 'profile', 'wardrobe', 'learn', 'yard', 'tower', 'works', 'docks', 'houses', 'harbour', 'drill', 'round', 'roundsc', 'parked'];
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
  // engagements: the newer save's round stays in hand; every other one under way is put aside, the latest copy of each
  const done = new Set(((out.pro && out.pro.hist) || []).map(h => h && h.awardId).filter(Boolean)), id = r => r.awardId || r.sid + '.' + r.started, at = r => +r.savedAt || +r.started || 0;
  const all = new Map(); for (const [d, side] of [[older, 0], [newer, 1]]) for (const x of [...(Array.isArray(d.parked) ? d.parked : []), ...(d.round && d.round.sid ? [{ round: d.round, sc: d.roundsc && d.roundsc.id === d.round.sid ? d.roundsc : undefined, hand: side }] : [])]) { if (!x || !x.round || !x.round.sid) continue; const k = id(x.round), was = all.get(k); if (done.has(k)) continue; if (!was || at(x.round) >= at(was.round)) all.set(k, { ...x, hand: !!(x.hand || (was && was.hand)) }); }
  const l = [...all].map(([k, x]) => ({ id: k, round: x.round, ...(x.sc ? { sc: x.sc } : {}), hand: x.hand })).sort((a, b) => at(b.round) - at(a.round)), h = l.find(x => x.hand) || l[0];
  delete out.round; delete out.roundsc; delete out.parked; if (h) { out.round = h.round; if (h.sc) out.roundsc = h.sc; }
  const rest = l.filter(x => x !== h).map(({ hand, ...x }) => x).slice(0, 12); if (rest.length) out.parked = rest;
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
