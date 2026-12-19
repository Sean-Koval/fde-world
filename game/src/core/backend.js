// Which model backend plays the stakeholders, referee, reviewer and grader.
//
//   artifact  claude.ai page runtime (window.claude), the default for the hosted artifact
//   bridge    `npm run play` on the player's own machine: a local helper runs their own signed-in
//             Claude Code, Codex or Antigravity CLI (see server/play.mjs and docs/BACKENDS.md)
//   server    the team server (`npm run serve`), which calls models through its own gateway
//   none      scripted answers only
//
// The bridge and the team server inject window.FDE_CONFIG into the page they serve:
//   { backend: 'bridge'|'server', label, tiers: ['quick','default','complex'], api: '/bridge/v1' | '/api/v1',
//     key?: per-launch bridge key, board?: { url, ranked } }
// Nothing here holds a model key or a player's sign-in: the page only talks to its own origin.

export const TIERS = ['quick', 'default', 'complex'];

export function readConfig(win = (typeof window !== 'undefined' ? window : {})) {
  const c = win && win.FDE_CONFIG;
  if (!c || typeof c !== 'object') return null;
  const backend = c.backend === 'bridge' || c.backend === 'server' ? c.backend : null;
  if (!backend) return null;
  const tiers = Array.isArray(c.tiers) ? c.tiers.filter(t => TIERS.includes(t)) : TIERS.slice();
  return {
    backend, tiers,
    label: String(c.label || (backend === 'bridge' ? 'your local AI' : 'the team server')).slice(0, 60),
    api: String(c.api || (backend === 'bridge' ? '/bridge/v1' : '/api/v1')),
    key: c.key ? String(c.key) : '',
    stream: !!c.stream,
    board: c.board && typeof c.board === 'object' ? { on: !!c.board.on, ranked: !!c.board.ranked, name: String(c.board.name || 'team board').slice(0, 60) } : { on: false, ranked: false, name: '' },
  };
}

// POST JSON to the backend's own origin. The bridge key travels in a custom header, so another website
// open in the same browser can't call the bridge (the browser sends a preflight the bridge never answers).
export async function post(cfg, path, body, fetchFn = (typeof fetch !== 'undefined' ? fetch : null), method = 'POST') {
  if (!fetchFn) throw { code: 'unavailable' };
  const headers = { 'content-type': 'application/json' };
  if (cfg.key) headers['x-fde-key'] = cfg.key;
  let r;
  try { r = await fetchFn(cfg.api + path, { method, headers, body: body == null ? undefined : JSON.stringify(body), credentials: 'same-origin' }); }
  catch (e) { throw { code: 'unavailable' }; }
  let v = null; try { v = await r.json(); } catch (e) { v = null; }
  if (!r.ok) throw { code: (v && v.error) || (r.status === 429 ? 'rate_limited' : r.status === 403 || r.status === 401 ? 'not_granted' : 'failed'), status: r.status, message: v && v.message };
  return v;
}

// POST and read an answer that may arrive as JSON lines ({text} partials, then a final object with done) or whole.
export async function streamPost(cfg, path, body, fetchFn, onPart) {
  const headers = { 'content-type': 'application/json' };
  if (cfg.key) headers['x-fde-key'] = cfg.key;
  let r;
  try { r = await fetchFn(cfg.api + path, { method: 'POST', headers, body: JSON.stringify(body), credentials: 'same-origin' }); }
  catch (e) { throw { code: 'unavailable' }; }
  const ct = String(r.headers && r.headers.get ? r.headers.get('content-type') || '' : '');
  if (!r.ok || !/ndjson/.test(ct) || !r.body || !r.body.getReader) {
    let v = null; try { v = await r.json(); } catch (e) { v = null; }
    if (!r.ok) throw { code: (v && v.error) || 'failed', status: r.status, message: v && v.message };
    if (v && v.text && onPart) onPart(String(v.text));
    return v || {};
  }
  const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '', last = {};
  for (;;) {
    const { value, done } = await rd.read();
    if (value) buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i); buf = buf.slice(i + 1);
      let v; try { v = JSON.parse(line); } catch (e) { continue; }
      if (v.error) throw { code: v.error };
      if (v.done) last = v; else if (typeof v.text === 'string' && onPart) onPart(v.text);
    }
    if (done) break;
  }
  if (!last.done) throw { code: 'failed' };
  return last;
}

// A function shaped like the claude.ai runtime's sample: sample(prompt, opts) -> {text}, sample.json(prompt, opts) -> value.
// A tier the backend doesn't serve rejects with {code:'scripted_only'}; callers check aiServes() first.
export function httpSample(cfg, fetchFn) {
  const call = async (prompt, opts = {}, json = false) => {
    const tier = TIERS.includes(opts.modelTier) ? opts.modelTier : 'default';
    if (!cfg.tiers.includes(tier)) throw { code: 'scripted_only' };
    const v = await post(cfg, '/sample', { prompt: String(prompt), tier, json }, fetchFn);
    return v || {};
  };
  const sample = async (prompt, opts = {}) => {
    // A bridge that streams sends the words as they come (one JSON object per line), so the line starts to appear
    // before the whole answer is written.
    if (cfg.stream && opts.onText && fetchFn) {
      const tier = TIERS.includes(opts.modelTier) ? opts.modelTier : 'default';
      if (!cfg.tiers.includes(tier)) throw { code: 'scripted_only' };
      const v = await streamPost(cfg, '/sample', { prompt: String(prompt), tier, json: false, stream: true }, fetchFn, t => { try { opts.onText({ text: t }); } catch (e) { /* ignore */ } });
      return { text: String(v.text || '') };
    }
    const v = await call(prompt, opts, false);
    const text = String(v.text || '');
    if (opts.onText && text) { try { opts.onText({ text }); } catch (e) { /* ignore */ } }
    return { text };
  };
  sample.json = async (prompt, opts = {}) => {
    const v = await call(prompt, opts, true);
    if (v.json !== undefined && v.json !== null) return v.json;
    return parseJSON(v.text);
  };
  return sample;
}

// First JSON object or array in a model's text (models sometimes wrap it in a fence or a sentence).
export function parseJSON(text) {
  const t = String(text || '').trim();
  try { return JSON.parse(t); } catch (e) { /* keep looking */ }
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) { try { return JSON.parse(fence[1]); } catch (e) { /* keep looking */ } }
  for (const [open, close] of [['{', '}'], ['[', ']']]) {
    const i = t.indexOf(open), j = t.lastIndexOf(close);
    if (i >= 0 && j > i) { try { return JSON.parse(t.slice(i, j + 1)); } catch (e) { /* next */ } }
  }
  return null;
}
