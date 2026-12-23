// Storage for the team server: players, upload tokens, finished rounds (the board), open ranked rounds and each
// player's cloud save (one JSON document, versioned by rev: a write names the rev it started from, or it conflicts).
//   MemoryStore: in memory, optionally saved to a JSON file (DATA_FILE). For a laptop or a pilot.
//   PgStore:     Postgres (DATABASE_URL), for the hosted server. Schema in server/sql/schema.sql.
// Upload tokens are stored as SHA-256 hashes; the raw token is shown once, when it is made.
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const hashToken = t => createHash('sha256').update(String(t)).digest('hex');
export const newToken = () => 'fde_' + randomBytes(24).toString('base64url');
const now = () => Date.now();

// Mean of each player's round scores on one board since a time, best first.
export function rank(rows, players) {
  const by = new Map();
  for (const r of rows) {
    let p = by.get(r.user);
    if (!p) { p = { user: r.user, name: (players.get(r.user) || {}).name || shortName(r.user), rounds: 0, sum: 0, best: 0, last: 0, verdicts: {} }; by.set(r.user, p); }
    p.rounds++; p.sum += r.avg; p.best = Math.max(p.best, r.avg); p.last = Math.max(p.last, r.created_at);
    p.verdicts[r.verdict] = (p.verdicts[r.verdict] || 0) + 1;
  }
  return [...by.values()].map(p => ({ name: p.name, user: p.user, rounds: p.rounds, avg: Math.round(p.sum / p.rounds * 100) / 100, best: p.best, last: p.last, verdicts: p.verdicts }))
    .sort((a, b) => b.avg - a.avg || b.rounds - a.rounds || a.name.localeCompare(b.name));
}
export const shortName = u => String(u || 'player').split('@')[0].slice(0, 40);

export class MemoryStore {
  constructor(file = '') {
    this.file = file;
    this.d = { players: {}, tokens: {}, rounds: [], live: {}, seen: {}, saves: {} };
    if (file && existsSync(file)) { try { Object.assign(this.d, JSON.parse(readFileSync(file, 'utf8'))); } catch (e) { throw new Error(`could not read ${file}: ${e.message}`); } }
  }
  kind() { return this.file ? 'file' : 'memory'; }
  save() {
    if (!this.file) return;
    const tmp = this.file + '.tmp';
    writeFileSync(tmp, JSON.stringify(this.d)); renameSync(tmp, this.file);
  }
  async init() { return this; }
  async upsertPlayer(user, name) {
    const p = this.d.players[user] || { user, created_at: now() };
    if (name) p.name = String(name).slice(0, 40);
    this.d.players[user] = p; this.save(); return p;
  }
  async createToken(user, label = '') {
    const token = newToken(), id = randomUUID();
    this.d.tokens[hashToken(token)] = { id, user, label: String(label).slice(0, 60), created_at: now(), revoked: false };
    await this.upsertPlayer(user); this.save();
    return { id, token };
  }
  async userForToken(token) { const t = this.d.tokens[hashToken(token)]; return t && !t.revoked ? t.user : null; }
  async listTokens(user) { return Object.values(this.d.tokens).filter(t => t.user === user).map(({ id, label, created_at, revoked }) => ({ id, label, created_at, revoked })); }
  async revokeToken(user, id) { for (const t of Object.values(this.d.tokens)) if (t.user === user && t.id === id) t.revoked = true; this.save(); }
  async addRound(row) { const r = Object.assign({ id: randomUUID(), created_at: now() }, row); this.d.rounds.push(r); this.save(); return r; }
  async openRanked(user, scenario_id, state) { const id = randomUUID(); this.d.live[id] = { id, user, scenario_id, state, status: 'open', created_at: now(), updated_at: now() }; this.save(); return this.d.live[id]; }
  async getRanked(id) { return this.d.live[id] || null; }
  async saveRanked(id, state, status = 'open') { const l = this.d.live[id]; if (l) { l.state = state; l.status = status; l.updated_at = now(); this.save(); } return l; }
  // Check the version after any model calls. Publish the state and optional
  // board entry in one file replacement, or let the caller read the winner.
  async commitRanked(id, user, state, row) {
    const live = this.d.live[id];
    if (!live || live.user !== user || live.status !== 'open' || (live.state.srvMeta?.rev || 0) !== state.srvMeta.rev - 1) return false;
    const previous = this.d;
    const next = { ...previous, live: { ...previous.live, [id]: { ...live, state, updated_at: now(), status: row ? 'done' : 'open' } } };
    if (row) {
      const key = user + '|' + live.scenario_id;
      const entry = { ...row, id: randomUUID(), created_at: now() };
      state.srvMeta.resultId = entry.id;
      next.rounds = [...previous.rounds, entry];
      next.seen = { ...previous.seen, [key]: previous.seen[key] || now() };
    }
    this.d = next;
    try { this.save(); } catch (e) { this.d = previous; throw e; }
    return true;
  }
  // A player has seen a scenario's answers (a debrief, or the full scenario for local practice).
  async markSeen(user, sid) { this.d.seen = this.d.seen || {}; this.d.seen[user + '|' + sid] = this.d.seen[user + '|' + sid] || now(); this.save(); }
  async hasSeen(user, sid) { return !!(this.d.seen && this.d.seen[user + '|' + sid]); }
  async getSave(user) { const v = (this.d.saves || {})[user]; return v ? JSON.parse(JSON.stringify(v)) : null; }
  async putSave(user, data, baseRev, device = '') {
    this.d.saves = this.d.saves || {};
    const cur = this.d.saves[user], rev = cur ? cur.rev : 0;
    if ((+baseRev || 0) !== rev) return { conflict: true, current: await this.getSave(user) };
    await this.upsertPlayer(user);
    this.d.saves[user] = { data, rev: rev + 1, updated_at: now(), device: String(device).slice(0, 60) }; this.save();
    return { ok: true, rev: rev + 1, updated_at: this.d.saves[user].updated_at };
  }
  async board({ board = 'ranked', since = 0, scenario = '' } = {}) {
    const rows = this.d.rounds.filter(r => r.board === board && r.created_at >= since && (!scenario || r.scenario_id === scenario));
    return rank(rows, new Map(Object.entries(this.d.players)));
  }
  async myRounds(user, limit = 20) { return this.d.rounds.filter(r => r.user === user).sort((a, b) => b.created_at - a.created_at).slice(0, limit); }
}

export class PgStore {
  constructor(url) { this.url = url; this.pool = null; }
  kind() { return 'postgres'; }
  async init() {
    let pg;
    try { pg = (await import('pg')).default; } catch (e) { throw new Error('DATABASE_URL is set but the pg package is not installed: npm install'); }
    this.pool = new pg.Pool({ connectionString: this.url, max: 5 });
    const sql = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'sql', 'schema.sql'), 'utf8');
    await this.pool.query(sql);
    return this;
  }
  q(text, params) { return this.pool.query(text, params); }
  async upsertPlayer(user, name) {
    await this.q('insert into players (id, name) values ($1, $2) on conflict (id) do update set name = coalesce(excluded.name, players.name)', [user, name ? String(name).slice(0, 40) : null]);
  }
  async createToken(user, label = '') {
    await this.upsertPlayer(user);
    const token = newToken(), id = randomUUID();
    await this.q('insert into tokens (id, hash, player_id, label) values ($1, $2, $3, $4)', [id, hashToken(token), user, String(label).slice(0, 60)]);
    return { id, token };
  }
  async userForToken(token) { const r = await this.q('select player_id from tokens where hash = $1 and not revoked', [hashToken(token)]); return r.rows[0] ? r.rows[0].player_id : null; }
  async listTokens(user) { return (await this.q('select id, label, extract(epoch from created_at)*1000 as created_at, revoked from tokens where player_id = $1 order by created_at', [user])).rows; }
  async revokeToken(user, id) { await this.q('update tokens set revoked = true where player_id = $1 and id = $2', [user, id]); }
  async addRound(row) {
    const r = await this.q(`insert into rounds (player_id, board, scenario_id, tier, company, avg, verdict, fin, local, backend, model, build, detail)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) returning id, extract(epoch from created_at)*1000 as created_at`,
    [row.user, row.board, row.scenario_id, row.tier, row.company, row.avg, row.verdict, JSON.stringify(row.fin || {}), JSON.stringify(row.local || null), row.backend || '', row.model || '', row.build || '', JSON.stringify(row.detail || {})]);
    return Object.assign({}, row, r.rows[0]);
  }
  async openRanked(user, scenario_id, state) {
    const r = await this.q('insert into live_rounds (player_id, scenario_id, state) values ($1,$2,$3) returning id', [user, scenario_id, JSON.stringify(state)]);
    return { id: r.rows[0].id, user, scenario_id, state, status: 'open' };
  }
  async getRanked(id) {
    const r = await this.q('select id, player_id as "user", scenario_id, state, status from live_rounds where id = $1', [id]).catch(() => ({ rows: [] }));
    return r.rows[0] || null;
  }
  async saveRanked(id, state, status = 'open') { await this.q('update live_rounds set state = $2, status = $3, updated_at = now() where id = $1', [id, JSON.stringify(state), status]); }
  // Keep locks short: inference has already finished. A second worker
  // scoring the same round will observe the winner after the row lock.
  async commitRanked(id, user, state, row) {
    const client = await this.pool.connect();
    const tx = new PgStore(this.url); tx.pool = client;
    try {
      await tx.q('begin');
      const current = await tx.q(`select id from live_rounds where id = $1 and player_id = $2
        and status = 'open' and coalesce((state->'srvMeta'->>'rev')::integer, 0) = $3 for update`,
        [id, user, state.srvMeta.rev - 1]);
      if (!current.rowCount) { await tx.q('rollback'); return false; }
      if (row) {
        state.srvMeta.resultId = (await tx.addRound(row)).id;
        await tx.markSeen(user, row.scenario_id);
      }
      await tx.saveRanked(id, state, row ? 'done' : 'open');
      await tx.q('commit');
      return true;
    } catch (e) { await tx.q('rollback'); throw e; }
    finally { client.release(); }
  }
  async markSeen(user, sid) { await this.upsertPlayer(user); await this.q('insert into seen (player_id, scenario_id) values ($1,$2) on conflict do nothing', [user, sid]); }
  async hasSeen(user, sid) { return (await this.q('select 1 from seen where player_id = $1 and scenario_id = $2', [user, sid])).rows.length > 0; }
  async getSave(user) {
    const r = await this.q('select data, rev, extract(epoch from updated_at)*1000 as updated_at, device from saves where player_id = $1', [user]);
    return r.rows[0] ? Object.assign(r.rows[0], { updated_at: +r.rows[0].updated_at }) : null;
  }
  async putSave(user, data, baseRev, device = '') {
    await this.upsertPlayer(user);
    const base = +baseRev || 0, dev = String(device).slice(0, 60), json = JSON.stringify(data);
    // One statement: the first save inserts at rev 1; a later one updates only from the rev it started from.
    const r = base === 0
      ? await this.q('insert into saves (player_id, data, rev, device) values ($1, $2, 1, $3) on conflict (player_id) do nothing returning rev, extract(epoch from updated_at)*1000 as updated_at', [user, json, dev])
      : await this.q('update saves set data = $2, rev = rev + 1, device = $4, updated_at = now() where player_id = $1 and rev = $3 returning rev, extract(epoch from updated_at)*1000 as updated_at', [user, json, base, dev]);
    if (!r.rows[0]) return { conflict: true, current: await this.getSave(user) };
    return { ok: true, rev: r.rows[0].rev, updated_at: +r.rows[0].updated_at };
  }
  async board({ board = 'ranked', since = 0, scenario = '' } = {}) {
    const r = await this.q(`select r.player_id as "user", r.avg::float as avg, r.verdict, extract(epoch from r.created_at)*1000 as created_at from rounds r
      where r.board = $1 and r.created_at >= to_timestamp($2 / 1000.0) and ($3 = '' or r.scenario_id = $3)`, [board, since, scenario]);
    const p = await this.q('select id, name from players');
    return rank(r.rows.map(x => Object.assign(x, { created_at: +x.created_at })), new Map(p.rows.map(x => [x.id, x])));
  }
  async myRounds(user, limit = 20) {
    return (await this.q(`select id, board, scenario_id, company, tier, avg::float as avg, verdict, backend, model, extract(epoch from created_at)*1000 as created_at
      from rounds where player_id = $1 order by created_at desc limit $2`, [user, limit])).rows;
  }
}

export async function openStore({ databaseUrl = '', dataFile = '' } = {}) {
  const s = databaseUrl ? new PgStore(databaseUrl) : new MemoryStore(dataFile);
  return s.init();
}
