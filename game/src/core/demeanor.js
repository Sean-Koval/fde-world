// How a contact looks while you talk to them (pure): their face follows the conversation, not just the last line.
// Good questions in a row warm them up; pitching, piling on topics or typing nonsense wears them down.
const GOOD = { fact: 1, follow: 1.2, delivery: 0.5, elab: 0.3 }, BAD = { pitch: -1.2, nonsense: -1, list: -0.7, vague: -0.4, partial: -0.2, redirect: -0.2 };

/** Rapport so far, about -4 to 4. lines: what this person has answered, oldest first ({kind, q}). */
export function rapport(lines) {
  let r = 0;
  for (const l of lines || []) { const d = GOOD[l.kind] ?? BAD[l.kind] ?? 0; r = Math.max(-4, Math.min(4, r * 0.85 + d)); }
  return r;
}
const runOf = (lines, kinds) => { let n = 0; for (let i = lines.length - 1; i >= 0 && kinds.includes(lines[i].kind); i--) n++; return n; };
/** The expression (a name from EXPRESSIONS in art/people.js) for someone who has just said the last of these lines. */
export function demeanor(lines) {
  const ls = (lines || []).filter(l => l && l.kind), last = ls[ls.length - 1];
  if (!last) return 'happy';
  const r = rapport(ls), again = runOf(ls, ['pitch', 'nonsense', 'list']);
  switch (last.kind) {
    case 'pitch': return again > 1 ? 'annoyed' : 'skeptical';
    case 'nonsense': return last.steer ? 'annoyed' : again > 1 ? 'annoyed' : 'confused';
    case 'list': return again > 1 ? 'tired' : 'confused';
    case 'vague': case 'partial': return r < -1 ? 'skeptical' : 'think';
    case 'shift': return 'surprised';
    case 'follow': return r > 1.8 ? 'impressed' : 'happy';
    case 'fact': return r > 2.6 ? 'impressed' : r > 0.9 ? 'happy' : r < -1 ? 'neutral' : 'relieved';
    case 'redirect': return 'neutral';
    default: return r > 1.5 ? 'happy' : r < -1.5 ? 'skeptical' : 'neutral';
  }
}
