// Takeaways that come back. The debrief makes you write one thing you'll do differently next round; the next brief
// opens with Sam quoting it, and that round's debrief says honestly whether the part of the work it was about moved.
// Fixed lines only: nothing here comments on how long you were away. DOM-free so tests can run it.
import { DIMS } from './scoring.js';

const LAB = Object.fromEntries(DIMS);
// What part of the work a takeaway is about, read from its words. The most matches wins; ties go in DIMS order.
const RE = {
  discovery: /\b(ask(ed|ing|s)?|questions?|discover(y|ed)?|stakeholders?|interview\w*|listen\w*|follow[- ]?ups?|who (knows|owns)|each person|everyone|hidden risks?|trap)\b/gi,
  problem: /\b(metrics?|baselines?|targets?|guardrails?|fram(e|ed|ing)|problem( card)?|diagnos\w*|root cause|success measures?|kpis?|outcomes?)\b/gi,
  plan: /\b(slices?|first version|v1|exit criteria|decompos\w*|plans?|curveballs?|re-?plan\w*|scope|milestones?|parts?)\b/gi,
  design: /\b(design\w*|tools?|agents?|workflows?|architecture|injection|untrusted|safety|permissions?|writes?|human in the loop|approvals?|cost|latency)\b/gi,
  evals: /\b(evals?|evaluation|judges?|kappa|labell?(ed|ing)?|labels?|test sets?|golden|holdouts?|false[- ]pass\w*|precision|recall|statistics?|sample size|confidence intervals?)\b/gi,
  exec: /\b(exec(utive)?s?|cto|ceo|cfo|jargon|plain (words|english|language)|explain\w*|120 words|sponsors?|leadership)\b/gi,
};
export function takeDim(text) {
  const t = String(text || ''); let best = null, n = 0;
  for (const [k] of DIMS) { const m = t.match(RE[k]); const c = m ? m.length : 0; if (c > n) { n = c; best = k; } }
  return best;
}
// The last closed round with a takeaway, from history (oldest first). Returns null when there is none.
export function lastTakeaway(hist) {
  for (let i = (hist || []).length - 1; i >= 0; i--) {
    const h = hist[i]; const take = h && typeof h.take === 'string' ? h.take.trim() : '';
    if (take) return { take: take.slice(0, 240), name: h.name || 'your last company', sid: h.sid, date: h.date, dim: takeDim(take), was: h.fin && h.fin[takeDim(take)] != null ? +h.fin[takeDim(take)] : null };
  }
  return null;
}
// What Sam says on the next brief.
export const samLine = p => p ? `Last time, at ${p.name}, you wrote: “${p.take}” Let's see it here.` : '';
// What the debrief says about it once this round is scored. fin: this round's phase scores.
export function keptLine(p, fin) {
  if (!p) return '';
  const now = p.dim && fin && fin[p.dim] != null ? +fin[p.dim] : null;
  if (!p.dim || now === null || p.was === null) return `Your takeaway from ${p.name} was “${p.take}”. Check it against your scores below.`;
  const lab = (LAB[p.dim] || p.dim).toLowerCase(), f = v => v.toFixed(2), d = now - p.was;
  if (d >= 0.25) return `Your takeaway from ${p.name} was about ${lab}. That went from ${f(p.was)} there to ${f(now)} here, so it showed.`;
  if (d > -0.25) return `Your takeaway from ${p.name} was about ${lab}. It scored ${f(p.was)} there and ${f(now)} here, about the same. The line under it says what would move it.`;
  return `Your takeaway from ${p.name} was about ${lab}. It scored ${f(p.was)} there and ${f(now)} here, lower this time. The line under it says what to fix.`;
}
// Have you closed a round at this company before? The brief says so in a plain line.
export function returnLine(hist, sid) {
  let last = null; for (const h of hist || []) if (h && h.sid === sid) last = h;
  return last ? `You were here on ${last.date} (${last.verdict}). The people remember you.` : '';
}
