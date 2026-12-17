// Seeded option order for multiple-choice questions (no UI). Options are rendered in this order but keep their
// original index as their id, so answers, saved state and tests still refer to the same option.
import { rng } from './drills.js';

export function hashStr(s) {
  let h = 2166136261;
  for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
// A permutation of 0..n-1 from a string key: the same key always gives the same order.
export function seededOrder(n, key) {
  const r = rng(hashStr(key)), a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const isOrder = (o, n) => Array.isArray(o) && o.length === n && o.slice().sort((x, y) => x - y).every((v, i) => v === i);
// A fresh order that differs from `prev` when it can (so a retry doesn't put the options back where they were).
export function freshOrder(n, prev, key = `${Date.now()}:${Math.random()}`) {
  let o = seededOrder(n, key);
  if (n > 1 && isOrder(prev, n) && o.every((v, i) => v === prev[i])) o = o.slice(1).concat(o[0]);
  return o;
}
