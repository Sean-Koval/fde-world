// The whole debrief of a finished round, kept so closing early costs nothing: the result goes in the record at once, and what the
// player hasn't read yet (or wants to read again) opens from the closing card or from Career, History. The latest twelve are kept,
// fewer when storage is short; older rounds keep the summary in the history itself. No DOM.
import { store, roundId } from './storage.js';
import { amendRound } from './progress.js';

export const KEEP = 12;
const all = () => { const l = store.get('debriefs', []); return Array.isArray(l) ? l.filter(x => x && x.id && x.R && x.R.res) : []; };
// Newest first. A round from a server keeps its scenario too, since the page has only the listing. True when it is written.
export function keepDebrief(sc, R) {
  const id = roundId(R); if (!id || !R.res || R.guided) return false;
  const l = [{ id, sid: sc.id, R: { ...R, shut: true, scr: 'debrief' }, ...(R.srv || sc.pack ? { sc } : {}) }, ...all().filter(x => x.id !== id)].slice(0, KEEP);
  for (let n = l.length; n > 0; n = n > 1 ? Math.ceil(n / 2) : 0) if (store.set('debriefs', l.slice(0, n))) return true;
  return false;
}
export const debriefOf = id => (id && all().find(x => x.id === id)) || null;
// A closed round was read further: the takeaway, the ship answer or a second draft goes on its line in the history.
export const saveDebrief = (sc, R) => { const ok = keepDebrief(sc, R); return amendRound(sc, R) && ok; };
// Parts of the debrief the player has not opened, for the closing card.
export const unread = R => Math.max(0, 5 - (R.rev || 0));
