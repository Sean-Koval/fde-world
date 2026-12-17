// Team board over the artifact's own database (no UI). Each player who opts in writes one document, players/<their id>,
// and everyone signed in reads the collection. Rules (declared on the artifact): players read "view", write "owner";
// players/{self} write "interact", so a teammate can write only their own row and only the owner can tidy others.
// Works only on claude.ai with the db and user capabilities; anywhere else the board is "unavailable" and profiles
// still work locally.
import { PRO } from './progress.js';
import { DRILLS, titleOf } from './career.js';
import { PROFILE } from './profile.js';
import { computeBoard, rowFor, cleanRow } from './points.js';
import { today } from './text.js';

export const TEAM = {
  state: 'off', // off | connecting | on | readonly | slow | unavailable | error
  me: null, db: null, user: null, rows: [], loaded: false, names: {}, err: '', lastJSON: '', canWrite: null,
};
const fns = new Set();
export function onTeam(f) { fns.add(f); return () => fns.delete(f); }
function notify() { for (const f of fns) { try { f(TEAM); } catch (e) { console.error(e); } } }

let unsub = null, loadTimer = 0, connecting = null;
export function connectTeam(win = (typeof window !== 'undefined' ? window : {}), timeoutMs = 65000) {
  if (connecting) return connecting;
  connecting = (async () => {
    const c = win.claude;
    if (!c || typeof c.use !== 'function') { TEAM.state = 'unavailable'; notify(); return TEAM; }
    TEAM.state = 'connecting'; notify();
    let db = null, user = null;
    try {
      [db, user] = await Promise.race([Promise.all([c.use('db'), c.use('user')]), new Promise(r => setTimeout(() => r([null, null]), timeoutMs))]);
    } catch (e) { db = null; }
    if (!db || !user) { TEAM.state = 'unavailable'; notify(); return TEAM; }
    TEAM.db = db; TEAM.user = user;
    try { TEAM.me = await user.id(); } catch (e) { TEAM.me = null; }
    try { TEAM.canWrite = typeof user.can === 'function' ? await user.can('data.write') : null; } catch (e) { TEAM.canWrite = null; }
    TEAM.state = TEAM.me && TEAM.canWrite !== false ? 'on' : 'readonly';
    subscribe();
    notify();
    return TEAM;
  })();
  return connecting;
}

function subscribe() {
  if (unsub || !TEAM.db) return;
  clearTimeout(loadTimer);
  loadTimer = setTimeout(() => { if (!TEAM.loaded) { TEAM.slow = true; notify(); } }, 10000);
  try {
    unsub = TEAM.db.collection('players').onSnapshot(snap => {
      TEAM.rows = snap.docs.filter(d => d.exists).map(d => Object.assign(cleanRow(d.data()), { id: d.id }));
      if (!snap.metadata || !snap.metadata.fromCache) { TEAM.loaded = true; TEAM.slow = false; clearTimeout(loadTimer); }
      notify(); resolveNames(); maybeSync();
    }, e => { TEAM.state = 'error'; TEAM.err = (e && e.code) || 'unavailable'; TEAM.loaded = true; clearTimeout(loadTimer); unsub = null; notify(); });
  } catch (e) { TEAM.state = 'error'; TEAM.err = 'unavailable'; notify(); }
}

// Account names (from the platform) shown small under each chosen name, so nobody can pass as someone else.
async function resolveNames() {
  const u = TEAM.user; if (!u || typeof u.profiles !== 'function') return;
  const ids = TEAM.rows.map(r => r.id).filter(id => !(id in TEAM.names));
  if (!ids.length) return;
  try {
    const ps = await u.profiles(ids.slice(0, 64));
    ids.forEach(id => { TEAM.names[id] = (ps && ps[id] && ps[id].name) || ''; });
    notify();
  } catch (e) { /* names are a nicety */ }
}

export const myRow = () => TEAM.rows.find(r => r.id === TEAM.me) || null;
export function myBoard(now = today()) { return computeBoard(PRO.hist, DRILLS.hist, now, myRow()); }

// Write this player's row when it changed. Joining is opt-in: no profile, or "show me" off, writes nothing (and an
// existing row is removed when they switch it off). Writes wait for the first confirmed read, so a row saved from
// another device is merged rather than overwritten.
let writing = false, again = false;
export function syncSoon() { setTimeout(maybeSync, 50); }
export async function maybeSync() {
  if (TEAM.state !== 'on' || !TEAM.loaded || !TEAM.me) return;
  if (writing) { again = true; return; }
  const p = PROFILE.p, ref = TEAM.db.doc('players/' + TEAM.me), mine = myRow();
  writing = true;
  try {
    if (!p || !p.board) {
      if (mine) { await ref.delete(); TEAM.lastJSON = ''; }
    } else {
      const row = rowFor(p, myBoard(), { title: titleOf(PRO.tier), tier: PRO.tier });
      const json = JSON.stringify(row);
      const same = mine && JSON.stringify(rowFor(mine, Object.assign({}, mine, { n: mine.n }), { title: mine.title, tier: mine.tier })) === json;
      if (json !== TEAM.lastJSON && !same) { await ref.set(Object.assign({}, row, { at: Date.now() })); TEAM.lastJSON = json; }
    }
  } catch (e) {
    if (e && e.code === 'invalid_argument') { TEAM.state = 'readonly'; notify(); }
    else if (e && e.code === 'quota_exceeded') { TEAM.err = 'quota_exceeded'; notify(); }
  } finally {
    writing = false;
    if (again) { again = false; setTimeout(maybeSync, 300); }
  }
}

// Test hook.
export function _resetTeam() { if (unsub) try { unsub(); } catch (e) { /* ignore */ } unsub = null; connecting = null; Object.assign(TEAM, { state: 'off', me: null, db: null, user: null, rows: [], loaded: false, names: {}, err: '', lastJSON: '', canWrite: null, slow: false }); }
