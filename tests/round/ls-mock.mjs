// In-memory localStorage for node tests of core modules that persist through store.
const m = new Map();
globalThis.localStorage = {
  getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); },
  clear: () => m.clear(), key: i => [...m.keys()][i] ?? null, get length() { return m.size; },
};
