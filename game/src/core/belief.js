// The belief behind the ask that turns out wrong (the fact of kind 'misbelief'). A strong problem card names it as something
// to doubt; a weak one repeats it. Both use the same words, so word matching alone gave both the credit. No DOM.
import { lc, covers, gstems } from './text.js';

// Taking it as given: "we assume that letters are the bottleneck", "as Linda explained".
const TAKES = /\b(we|i)( also| are|'m|'re)? (assum\w+|believe|expect|trust)\b|\bassum(e|ing) (that )?\b|\bas [\w. ]{2,40}(explained|said|says|told|believes?|pointed out|has seen|mentioned|sees it)\b|\b(is|are) (the (main |real )?(bottleneck|problem|cause|right)|where (the|most)|what takes)\b/i;
const DOUBTS = /n['\u2019]t\b|\b(not|no|never|but|only|just|rather|instead|whether|if|though|although|however|actually|overstat\w*|symptom|might|could|check|test|wrong|doubt|unproven|yet|still|once|unless|exclud\w*|out of scope|deliberately)\b/i;
const beliefOf = sc => sc.facts.find(f => f.kind === 'misbelief');

// The assumptions box states the belief as settled: enough of its own words, taken as given, with nothing questioning it.
export function repeatsBelief(sc, p) {
  const m = beliefOf(sc); if (!m) return false;
  const own = gstems(m.short + ' ' + String(m.text).split(/(?<=[.])\s/)[0]), cant = /n['\u2019]t\b/.test(m.short);
  const all = String((p || {}).assume || '').split(/(?<=[.;!?])\s+/), turns = s => /^(but|however|yet|though|still|(it|that|this) (isn|is not|may|might|doesn|does not)|the (numbers|logs?|data|figures|notes?|records?)\b.*\b(otherwise|different|instead))/i.test(s || '');
  return all.some((s, i) => [...gstems(s)].filter(w => own.has(w)).length >= 3 && TAKES.test(s) && !DOUBTS.test(cant ? s.replace(/n['\u2019]t\b/g, '') : s) && !turns(all[i + 1]));
}
// The card touches the belief without repeating it (true when the scenario has none).
export function namesBelief(sc, p) {
  const m = beliefOf(sc); if (!m) return true; if (repeatsBelief(sc, p)) return false;
  const t = lc([p.assume, p.outs, p.problem].join(' '));
  return (m.kw || []).some(k => t.includes(lc(k).trim())) || covers(m.text, [p.assume, p.outs].join(' '));
}
