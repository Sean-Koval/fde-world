// Badges you already have stay yours when a badge starts asking for more. The first time a save meets the new rules, the
// ones it had under the old rules are written down (fdeg2.wardrobe.kept), and rounds played before the change are always
// read by the old rules, so an old save file brings its badges with it.
import { store } from './storage.js';

export const RULES_CHANGED = '2026-12-28';
export const before = list => (list || []).filter(x => x && x.date && x.date < RULES_CHANGED);
/** The badges kept from the old rules. had(): their ids by those rules, asked for once. empty: nothing played at all. */
export function keptBadges(had, empty) {
  const v = store.get('wardrobe', {}) || {};
  if (empty) { if (Array.isArray(v.kept) && v.kept.length) store.set('wardrobe', { ...v, kept: [] }); return []; } // starting over starts over
  if (Array.isArray(v.kept)) return v.kept;
  const kept = had(); store.set('wardrobe', { ...v, kept }); return kept;
}
