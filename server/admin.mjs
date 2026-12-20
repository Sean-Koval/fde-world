#!/usr/bin/env node
// Admin tasks against the team server's store (same DATABASE_URL or DATA_FILE as the server).
//   node server/admin.mjs token create --user sean@example.com [--label laptop]   prints the token once
//   node server/admin.mjs token list --user sean@example.com
//   node server/admin.mjs token revoke --user sean@example.com --id <id>
//   node server/admin.mjs board [--board ranked|self_reported] [--all]
import { openStore } from './lib/store.mjs';
import { withSaved } from './serve.mjs';

const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : ''; };
const env = withSaved(process.env);
const store = await openStore({ databaseUrl: env.DATABASE_URL || '', dataFile: env.DATA_FILE || '' });
if (store.kind() === 'memory') { console.error('Set DATABASE_URL or DATA_FILE to the server\'s store.'); process.exit(2); }
const [what, verb] = args;
if (what === 'token') {
  const user = String(opt('user') || '').toLowerCase(); if (!user) { console.error('--user is required'); process.exit(2); }
  if (verb === 'create') { const t = await store.createToken(user, opt('label') || 'laptop'); console.log(t.token); }
  else if (verb === 'list') console.log(JSON.stringify(await store.listTokens(user), null, 2));
  else if (verb === 'revoke') { await store.revokeToken(user, opt('id')); console.log('revoked'); }
  else { console.error('token create|list|revoke'); process.exit(2); }
} else if (what === 'board') {
  console.log(JSON.stringify(await store.board({ board: opt('board') || 'ranked', since: args.includes('--all') ? 0 : Date.now() - 7 * 864e5 }), null, 2));
} else { console.error('usage: node server/admin.mjs token create|list|revoke --user EMAIL | board'); process.exit(2); }
process.exit(0);
