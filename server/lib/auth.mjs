// Who is calling the team server.
//   iap    behind Google Cloud Identity-Aware Proxy: verify IAP's signed header (ES256, audience, issuer, expiry)
//          and use the email in it. No login code of our own.
//   token  no sign-in page; players use upload tokens an admin made (node server/admin.mjs token create ...)
//   dev    local testing only: the x-fde-dev-user header, or dev@localhost. Never expose a dev server.
// Upload tokens ("Authorization: Bearer fde_...") work in every mode, for local play uploading to the server.
import { createPublicKey, verify as cryptoVerify } from 'node:crypto';

const IAP_KEYS_URL = 'https://www.gstatic.com/iap/verify/public_key-jwk';
const IAP_ISSUER = 'https://cloud.google.com/iap';
const b64 = s => Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64');

let keyCache = { at: 0, keys: null };
async function iapKeys(fetchFn) {
  if (keyCache.keys && Date.now() - keyCache.at < 3600000) return keyCache.keys;
  const r = await fetchFn(IAP_KEYS_URL); if (!r.ok) throw new Error('could not fetch IAP keys');
  const j = await r.json();
  keyCache = { at: Date.now(), keys: Object.fromEntries((j.keys || []).map(k => [k.kid, k])) };
  return keyCache.keys;
}
export function _setIapKeys(keys) { keyCache = { at: Date.now(), keys }; }

// Returns the verified email, or null.
export async function verifyIap(jwt, audience, { fetchFn = fetch, now = Date.now() } = {}) {
  if (!jwt || !audience) return null;
  const parts = String(jwt).split('.'); if (parts.length !== 3) return null;
  let head, body; try { head = JSON.parse(b64(parts[0])); body = JSON.parse(b64(parts[1])); } catch (e) { return null; }
  if (head.alg !== 'ES256' || !head.kid) return null;
  const keys = await iapKeys(fetchFn); const jwk = keys[head.kid]; if (!jwk) return null;
  const ok = cryptoVerify('sha256', Buffer.from(parts[0] + '.' + parts[1]), { key: createPublicKey({ key: jwk, format: 'jwk' }), dsaEncoding: 'ieee-p1363' }, b64(parts[2]));
  if (!ok) return null;
  const t = Math.floor(now / 1000);
  if (body.iss !== IAP_ISSUER || body.aud !== audience || !(body.exp > t - 30) || !(body.iat < t + 30) || !body.email) return null;
  return String(body.email).toLowerCase();
}

export function makeAuth({ mode = 'token', audience = '', store, fetchFn = fetch } = {}) {
  if (!['iap', 'token', 'dev'].includes(mode)) throw new Error('AUTH must be iap, token or dev');
  if (mode === 'iap' && !audience) throw new Error('AUTH=iap needs IAP_AUDIENCE (/projects/NUMBER/global/backendServices/ID)');
  return {
    mode,
    // A signed-in person on the web surface (IAP or dev). Tokens don't count here: they can't make more tokens.
    async person(req) {
      if (mode === 'iap') return verifyIap(req.headers['x-goog-iap-jwt-assertion'], audience, { fetchFn });
      if (mode === 'dev') return String(req.headers['x-fde-dev-user'] || 'dev@localhost').toLowerCase().slice(0, 120);
      return null;
    },
    // Anyone allowed to play and upload: an upload token, or a signed-in person on the web surface.
    async player(req, surface) {
      const h = String(req.headers.authorization || '');
      const m = h.match(/^Bearer\s+(fde_[A-Za-z0-9_-]{20,80})$/);
      if (m) return store.userForToken(m[1]);
      if (surface === 'upload') return null;
      return this.person(req);
    },
  };
}
