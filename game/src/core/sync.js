// Cloud saves in the page (only when the page was served by the team server, or by the local bridge started with
// --server). The browser's own storage stays the working copy, so play never waits on the network and keeps
// working offline; this module keeps the team server's copy in step. Rules: core/cloudsave.js.
//
//   On open:  read the server's save. If it is newer than what this browser last synced, load it (one quick
//             reload, so every part of the game starts from it). If both changed, merge (rounds and drills from
//             both; the most recent copy's settings and progress) and keep both copies in step.
//   On change: a few seconds after any saved change, send the save (and when the tab is hidden or closed).
//   Offline:  changes wait in the browser and go up with the next successful send.
import { SAVE_KEYS, cleanSave, plan, mergeSaves, MAX_SAVE } from './cloudsave.js';
import { readConfig } from './backend.js';
import { onWrite } from './storage.js';

const P = 'fdeg2.', META = 'fdeg2.sync', RELOADED = 'fdeg2.sync.reloaded';
const S = { ls: null, ss: null, cfg: null, fetchFn: null, timer: 0, busy: false, again: false, started: false, delay: 3000, notes: [] };

const getJ = (st, k, d) => { try { const v = st.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
const setJ = (st, k, v) => { try { st.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full or blocked */ } };
export function readLocal(ls = S.ls) { const d = {}; for (const k of SAVE_KEYS) { const v = getJ(ls, P + k, undefined); if (v !== undefined && v !== null) d[k] = v; } return d; }
export function writeLocal(data, ls = S.ls) { for (const k of SAVE_KEYS) { try { if (data[k] === undefined) ls.removeItem(P + k); else ls.setItem(P + k, JSON.stringify(data[k])); } catch (e) { /* ignore */ } } }
const meta = () => Object.assign({ base: 0, dirty: false, at: 0 }, getJ(S.ls, META, {}));
const setMeta = m => setJ(S.ls, META, m);
export const syncOn = c => !!(c && c.board && c.board.on);
const path = () => S.cfg.api + (S.cfg.backend === 'bridge' ? '/board/save' : '/save');

async function call(method, body, keepalive = false) {
  const headers = { 'content-type': 'application/json' };
  if (S.cfg.key) headers['x-fde-key'] = S.cfg.key;
  const r = await S.fetchFn(path(), { method, headers, body: body == null ? undefined : JSON.stringify(body), credentials: 'same-origin', keepalive });
  let v = null; try { v = await r.json(); } catch (e) { v = null; }
  return { status: r.status, v };
}
const timeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej({ code: 'timeout' }), ms))]);

// Send the save. A 409 means another computer saved since: merge, remember the server's copy until this page reloads
// (so its rounds aren't dropped by a later send from this page's older state), and send the merge.
export async function pushSave({ keepalive = false } = {}) {
  if (!S.cfg) return { action: 'off' };
  if (S.busy) { S.again = true; return { action: 'queued' }; }
  S.busy = true;
  try {
    for (let tries = 0; tries < 3; tries++) {
      const m = meta();
      let data = readLocal(); if (m.keep) data = mergeSaves(data, m.keep);
      if (JSON.stringify(data).length > MAX_SAVE) { note('Your save is too big to keep on the team server, so it stays on this computer.'); return { action: 'too_large' }; }
      const stamp = m.at;
      const { status, v } = await call('PUT', { data, base_rev: m.base || 0, device: '' }, keepalive);
      if (status === 200 && v && v.rev) {
        const n = meta(); n.base = v.rev; if (n.at === stamp) n.dirty = false; setMeta(n);
        return { action: 'pushed', rev: v.rev };
      }
      if (status === 409 && v && v.current) {
        const p = plan({ data, dirty: true, base: m.base }, v.current, m.at);
        const n = meta(); n.base = v.current.rev;
        if (p.action === 'merge') { n.keep = cleanSave(v.current.data); note('Your save also changed on another computer: rounds and drills from both are kept and will show after you reload.'); }
        setMeta(n);
        if (p.action === 'pull' || p.action === 'none') { n.dirty = false; setMeta(n); return { action: 'conflict_same' }; }
        continue;
      }
      return { action: 'failed', status };
    }
    return { action: 'failed' };
  } catch (e) { return { action: 'offline' }; }
  finally { S.busy = false; if (S.again) { S.again = false; schedule(); } }
}
function schedule() { clearTimeout(S.timer); S.timer = setTimeout(() => { pushSave(); }, S.delay); }
function note(t) { S.notes.push(t); const m = meta(); m.note = t; setMeta(m); }
// The line to show the player once (after a reload that loaded or merged a save).
export function takeSyncNote() { const m = meta(); const t = m.note || ''; if (t) { delete m.note; setMeta(m); } return t; }

// On open. Returns { action, reload } where reload says the page should restart from the new save.
export async function bootSync({ win = (typeof window !== 'undefined' ? window : {}), fetchFn, ls, ss, timeoutMs = 5000, delay = 3000 } = {}) {
  S.cfg = readConfig(win); if (!syncOn(S.cfg)) { S.cfg = null; return { action: 'off' }; }
  S.ls = ls || win.localStorage; S.ss = ss || win.sessionStorage; S.fetchFn = fetchFn || (win.fetch ? win.fetch.bind(win) : null); S.delay = delay;
  if (!S.ls || !S.fetchFn) { S.cfg = null; return { action: 'off' }; }
  if (!S.started) {
    S.started = true;
    onWrite(k => { if (!SAVE_KEYS.includes(k)) return; const m = meta(); m.dirty = true; m.at = Date.now(); setMeta(m); schedule(); });
    try { win.addEventListener && win.addEventListener('pagehide', () => { if (meta().dirty) pushSave({ keepalive: true }); }); } catch (e) { /* no window */ }
    try { win.document && win.document.addEventListener('visibilitychange', () => { if (win.document.visibilityState === 'hidden' && meta().dirty) pushSave({ keepalive: true }); }); } catch (e) { /* no document */ }
  }
  const reloaded = !!getJ(S.ss, RELOADED, false); try { S.ss.removeItem(RELOADED); } catch (e) { /* ignore */ }
  let m = meta();
  // A merge this page couldn't load yet (another computer's rounds): fold it in now.
  if (m.keep) { writeLocal(mergeSaves(readLocal(), m.keep)); delete m.keep; m.dirty = true; m.at = Date.now(); setMeta(m); }
  let got;
  try { got = await timeout(call('GET'), timeoutMs); } catch (e) { return { action: 'offline' }; }
  if (got.status !== 200 || !got.v) return { action: 'offline', status: got.status };
  m = meta();
  const p = plan({ data: readLocal(), dirty: m.dirty, base: m.base }, got.v.save, m.at);
  if (p.action === 'push') { await pushSave(); return { action: 'push' }; }
  if (p.action === 'none') return { action: 'none' };
  // pull or merge: this browser takes the save, then (merge) sends it back.
  const before = JSON.stringify(readLocal());
  writeLocal(p.data);
  m = meta(); m.base = got.v.save.rev; m.dirty = p.action === 'merge'; m.at = Date.now(); if (p.note) m.note = p.note; setMeta(m);
  if (p.action === 'merge') await pushSave();
  const changed = JSON.stringify(readLocal()) !== before;
  if (changed && !reloaded) { setJ(S.ss, RELOADED, true); return { action: p.action, reload: true }; }
  return { action: p.action, reload: false };
}

export function _resetSync() { clearTimeout(S.timer); Object.assign(S, { ls: null, ss: null, cfg: null, fetchFn: null, busy: false, again: false, started: false, notes: [] }); }
export const syncState = () => ({ meta: S.ls ? meta() : null, notes: S.notes.slice() });
