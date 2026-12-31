// Tiny 3x5 pixel font drawn straight onto canvases (crisp at any integer zoom). World-owned, original.
export const G = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
  P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111',
  9: '111101111001110', '&': '010101010101011', '.': '000000000000010', ',': '000000000010100', "'": '010010000000000',
  '-': '000000111000000', ':': '000010000010000', '/': '001001010100100', '(': '010100100100010', ')': '010001001001010',
  '!': '010010010000010', '?': '110001010000010', ' ': '000000000000000', '+': '000010111010000', '*': '000101010101000',
};
export function textWidth(s, scale = 1) { return s.length ? (s.length * 4 - 1) * scale : 0; }
export function drawText(ctx, s, x, y, color, scale = 1) {
  ctx.fillStyle = color;
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const g = G[ch] || G['?'];
    for (let i = 0; i < 15; i++) if (g[i] === '1') ctx.fillRect(cx + (i % 3) * scale, y + ((i / 3) | 0) * scale, scale, scale);
    cx += 4 * scale;
  }
}
// Fit a company name onto at most two lines of maxW pixels. Drops suffixes like LLP when needed.
export function signLines(name, maxW) {
  const words = name.replace(/&/g, ' & ').split(/\s+/).filter(Boolean);
  const tryLines = (ws) => {
    const lines = []; let cur = '';
    for (const w of ws) {
      const t = cur ? cur + ' ' + w : w;
      if (textWidth(t) <= maxW) cur = t; else { if (cur) lines.push(cur); cur = w; }
    }
    if (cur) lines.push(cur);
    return lines;
  };
  let ws = words;
  let lines = tryLines(ws);
  const drop = ['LLP', 'Community', 'Health', 'Family', 'Partners', 'Industrial', 'Commercial', 'System', 'Plan', 'Clinics', 'Mutual', 'Credit', 'Union', 'Wealth', 'Bank', 'Life', 'Annuity', '&'];
  for (const d of drop) {
    if (lines.length <= 2 && lines.every(l => textWidth(l) <= maxW)) break;
    if (ws.length > 1 && ws.includes(d)) { ws = ws.filter(w => w !== d); lines = tryLines(ws); }
  }
  if (lines.length > 2) lines = [lines[0], lines.slice(1).join(' ')];
  return lines.map(l => { while (textWidth(l) > maxW && l.length > 1) l = l.slice(0, -1); return l; });
}
// The name a business paints on its one-line fascia: the whole name if it fits, else the longest run of its
// leading words that does (filler like LLP or "Community" dropped first), never ending on "&" or "of".
// Real storefronts carry the brand, not the legal name; the full name shows in the door bubble.
const FILLER = new Set(['LLP', 'LLC', 'INC', 'COMMUNITY', 'THE']);
export function signName(name, maxW) {
  const full = String(name || '').replace(/\s+/g, ' ').trim();
  if (textWidth(full) <= maxW) return full;
  const words = full.split(' ').filter(w => !FILLER.has(w.toUpperCase().replace(/[.,]/g, '')));
  for (let n = words.length; n >= 1; n--) {
    const ws = words.slice(0, n);
    while (ws.length > 1 && /^(&|of|and)$/i.test(ws[ws.length - 1])) ws.pop();
    const t = ws.join(' ');
    if (textWidth(t) <= maxW) return t;
  }
  let t = words[0] || full;
  while (textWidth(t) > maxW && t.length > 1) t = t.slice(0, -1);
  return t;
}
