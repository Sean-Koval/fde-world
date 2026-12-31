// The team server: ranked rounds scored on the server, practice uploads re-scored for reference, leaderboards,
// upload tokens, and (hosted mode) the game page itself with models through the server's gateway.
//
// Two surfaces, one process:
//   web     (PORT, 8080): the game page, the board page and the whole API, for people signed in through IAP
//   upload  (UPLOAD_PORT, 8081): the round and practice API only, for local play with an upload token
// On GKE, IAP sits in front of web; upload is a separate route with no IAP, so it accepts upload tokens only.
import { createHash } from 'node:crypto';
import { send, fail, readJSON, pageWith, PAGE_HEADERS, limiter } from './lib/http.mjs';
import { cleanSave, MAX_SAVE } from '../game/src/core/cloudsave.js';
import { publicPack, replay, askLive, scoreRound, summary, mergeCards, serverHint, serverReaction, serverProbes, serverStep, hintLeft } from './lib/rounds.mjs';
import { newRound } from '../game/src/core/round-state.js';
import { boardPage } from './lib/board-page.mjs';
import { shortName } from './lib/store.mjs';

export const VERSION = 1;
const weekStart = (t = Date.now()) => { const d = new Date(t); const day = (d.getUTCDay() + 6) % 7; return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day); };
const cleanName = n => String(n || '').replace(/[^\p{L}\p{N} ._'-]/gu, '').trim().slice(0, 40);

// opts: { store, auth, scenarios, dist, gateway (optional, hosted models), boardTitle, ranked: true }
export function createApp(opts) {
  const { store, auth, scenarios } = opts;
  const title = opts.boardTitle || 'FDE team board';
  const perUserRounds = limiter(opts.roundsPerHour || 30, 3600000);
  const perUserAsks = limiter(opts.asksPerHour || 900, 3600000);
  const perUserSaves = limiter(opts.savesPerHour || 240, 3600000);

  async function handle(req, res, surface) {
    const url = new URL(req.url, 'http://server');
    const p = url.pathname;
    if (p === '/healthz') return send(res, 200, { ok: true, version: VERSION, store: store.kind() });
    if (surface === 'web' && req.method === 'GET' && (p === '/' || p === '/index.html')) {
      const who = await auth.person(req);
      if (!who && auth.mode !== 'token') return fail(res, 401, 'sign_in');
      // Every round on the hosted page is a server round: the server holds the fact sheet and builds every model
      // prompt itself, so the page gets no model tiers of its own and no /sample endpoint exists.
      const html = pageWith(opts.dist, { backend: 'server', api: '/api/v1', label: opts.gateway ? opts.gateway.label : 'the team server',
        tiers: [], serverModels: opts.gateway ? opts.gateway.tiers() : [], board: { on: !!who, ranked: opts.ranked !== false, name: title, rounds: 'all' } });
      if (!html) return fail(res, 500, 'not_built', 'Build the game first: npm run build');
      return send(res, 200, html, PAGE_HEADERS);
    }
    if (surface === 'web' && req.method === 'GET' && p === '/board') {
      return send(res, 200, boardPage(title, auth.mode), { 'content-type': 'text/html; charset=utf-8', 'x-frame-options': 'DENY' });
    }
    if (req.method === 'GET' && p === '/favicon.ico') { res.writeHead(204); return res.end(); }
    if (!p.startsWith('/api/v1/')) return fail(res, 404, 'not_found');
    const route = p.slice('/api/v1'.length);
    if (surface === 'upload' && !/^\/(practice|rounds(\/[\w-]+(\/(ask|submit|hint|react|probes|step))?)?|scenarios\/[\w-]+\/open|save|me|leaderboard)$/.test(route)) return fail(res, 404, 'not_found');
    // Browsers: same origin only for writes (the page calls its own origin; local play goes through the bridge, server to server).
    const origin = req.headers.origin;
    if (req.method !== 'GET' && origin && origin !== `https://${req.headers.host}` && origin !== `http://${req.headers.host}`) return fail(res, 403, 'bad_origin');
    if (req.method !== 'GET' && !/^application\/json/.test(req.headers['content-type'] || '')) return fail(res, 415, 'json_only');

    const user = await auth.player(req, surface);
    if (!user) return fail(res, 401, 'sign_in', surface === 'upload' ? 'Upload token missing or revoked.' : 'Sign in first.');
    const body = req.method === 'GET' ? {} : await readJSON(req, 768 * 1024);

    // ---- who am I, tokens, profile
    // ---- cloud save: one document per player; a write names the rev it started from (409 with the current save if not)
    if (route === '/save') {
      if (req.method === 'GET') { const v = await store.getSave(user); return send(res, 200, { save: v }); }
      if (req.method === 'PUT') {
        if (!perUserSaves(user)) return fail(res, 429, 'rate_limited');
        const data = cleanSave(body.data);
        if (JSON.stringify(data).length > MAX_SAVE) return fail(res, 413, 'too_large', 'That save is too big to keep on the server.');
        const r = await store.putSave(user, data, body.base_rev, String(body.device || ''));
        if (r.conflict) return send(res, 409, { error: 'conflict', current: r.current });
        return send(res, 200, r);
      }
      return fail(res, 405, 'method');
    }
    if (req.method === 'GET' && route === '/me') return send(res, 200, { user, name: shortName(user), auth: auth.mode, rounds: await store.myRounds(user, 20) });
    if (route === '/profile' && req.method === 'POST') { await store.upsertPlayer(user, cleanName(body.name)); return send(res, 200, { ok: true }); }
    if (route === '/tokens') {
      if (surface !== 'web' || !(await auth.person(req))) return fail(res, 403, 'sign_in', 'Make upload tokens from the board page while signed in.');
      if (req.method === 'GET') return send(res, 200, { tokens: await store.listTokens(user) });
      if (req.method === 'POST') { const t = await store.createToken(user, String(body.label || 'laptop')); return send(res, 200, t); }
    }
    const tokenDel = route.match(/^\/tokens\/([\w-]+)$/);
    if (tokenDel && req.method === 'DELETE' && surface === 'web' && (await auth.person(req))) { await store.revokeToken(user, tokenDel[1]); return send(res, 200, { ok: true }); }

    // ---- leaderboard
    if (req.method === 'GET' && route === '/leaderboard') {
      const board = url.searchParams.get('board') === 'self_reported' ? 'self_reported' : 'ranked';
      const window = url.searchParams.get('window') === 'all' ? 'all' : 'week';
      const scenario = String(url.searchParams.get('scenario') || '').replace(/[^\w-]/g, '');
      const rows = await store.board({ board, since: window === 'week' ? weekStart() : 0, scenario });
      return send(res, 200, { board, window, scenario, since: window === 'week' ? weekStart() : 0, rows: rows.map(({ user: u, ...r }) => Object.assign(r, { me: u === user })) });
    }

    // ---- practice upload: re-scored on the server from the questions and cards, shown as self-reported
    if (req.method === 'POST' && route === '/practice') {
      const sc = scenarios.get(String(body.scenario_id || '')); if (!sc) return fail(res, 400, 'unknown_scenario');
      if (!body.round || typeof body.round !== 'object') return fail(res, 400, 'no_round');
      if (!perUserRounds(user)) return fail(res, 429, 'rate_limited');
      const { R, asked, ignored } = replay(sc, body.round);
      const r = await scoreRound(sc, R, null);
      const local = body.local_result && typeof body.local_result.avg === 'number' ? { avg: +body.local_result.avg, verdict: String(body.local_result.verdict || '').slice(0, 20) } : null;
      const client = body.client || {};
      const row = await store.addRound({ user, board: 'self_reported', scenario_id: sc.id, tier: sc.tier, company: sc.company, avg: r.avg, verdict: r.verdict, fin: r.fin,
        local, backend: String(client.backend || '').slice(0, 30), model: String(client.model || '').slice(0, 60), build: String(body.build || '').slice(0, 30), detail: { asked, ignored, found: R.found.length } });
      return send(res, 200, { id: row.id, board: 'self_reported', server: summary(r), local, asked, ignored });
    }

    // ---- the full scenario, for local practice on a page built without answers (marks it seen)
    const open = route.match(/^\/scenarios\/([\w-]+)\/open$/);
    if (open && req.method === 'POST') {
      const sc = scenarios.get(open[1]); if (!sc) return fail(res, 404, 'unknown_scenario');
      await store.markSeen(user, sc.id);
      return send(res, 200, { scenario: sc, pack_version: scenarios.version });
    }

    // ---- server rounds: the server keeps the fact sheet, the log, the budget and the hints, and builds every prompt.
    // Ranked counts on the main board only if the player hadn't seen this scenario's answers before it started.
    if (req.method === 'POST' && route === '/rounds') {
      const sc = scenarios.get(String(body.scenario_id || '')); if (!sc) return fail(res, 400, 'unknown_scenario');
      const practice = !!body.practice;
      if (!practice && opts.ranked === false) return fail(res, 409, 'ranked_off');
      if (!perUserRounds(user)) return fail(res, 429, 'rate_limited');
      await store.upsertPlayer(user);
      const R = newRound(sc, { mode: 'scripted' });
      R.srvMeta = { practice, fresh: !practice && !(await store.hasSeen(user, sc.id)) };
      const live = await store.openRanked(user, sc.id, R);
      return send(res, 200, { round_id: live.id, pack: publicPack(sc), pack_version: scenarios.version, budget: R.budget, hint_left: hintLeft(sc, R),
        practice, counts: R.srvMeta.fresh, models: opts.gateway ? opts.gateway.tiers() : [] });
    }
    const m = route.match(/^\/rounds\/([\w-]+)\/(ask|submit|hint|react|probes|step)$/);
    if (m && req.method === 'POST') {
      const live = await store.getRanked(m[1]);
      if (!live || live.user !== user) return fail(res, 404, 'no_round');
      const sc = scenarios.get(live.scenario_id); if (!sc) return fail(res, 410, 'scenario_gone');
      const op = m[2], key = body.request_id;
      if (key !== undefined && (typeof key !== 'string' || !/^[a-zA-Z0-9_.-]{1,96}$/.test(key))) return fail(res, 400, 'bad_request_id');
      const input = key && createHash('sha256').update(JSON.stringify(body)).digest('hex');
      const stateOf = l => typeof l.state === 'string' ? JSON.parse(l.state) : l.state;
      const model = tier => opts.gateway && opts.gateway.tiers().includes(tier) ? opts.gateway.sampleFor(user) : null;
      const finish = r => {
        const { resultId: id, practice, fresh } = r.srvMeta, board = !practice && fresh ? 'ranked' : 'self_reported';
        return send(res, 200, { id, board, result: r.res, scenario: sc, why: board === 'ranked' ? '' : practice ? 'practice' : 'seen_before' });
      };
      // The answer to a request this round already took, sent again to the page that lost it. Receipts belong to the signed-in
      // player's round: the same key with another operation or another body never gets one.
      const again = l => {
        if (!key || !l || l.user !== user) return false;
        const r = stateOf(l), receipt = op === 'submit' && l.status === 'done' ? r.srvMeta.submission : op === 'ask' ? r.srvMeta.questions?.find(q => q.key === key) : null;
        if (!receipt || receipt.key !== key) return false;
        if (receipt.input !== input) fail(res, 409, 'request_conflict');
        else if (op === 'submit') finish(r);
        else send(res, 200, receipt.reply);
        return true;
      };
      // What each request does to the round. Returns { reply } to send, { bad: [status, code] } to refuse without saving, or { row }
      // for the board.
      const work = {
        async ask(R) {
          // The voice is the server's only on the hosted page; local play voices the server's line with the player's CLI.
          const reply = await askLive(sc, R, String(body.to || ''), String(body.question || ''), { referee: model('quick'), voice: body.voice === false ? null : model('default') });
          if (!reply) return { bad: [400, 'bad_question'] };
          if (reply.kind === 'out_of_questions') return { bad: [409, 'out_of_questions'] };
          if (key) (R.srvMeta.questions ||= []).push({ key, input, reply });
          return { reply };
        },
        async hint(R) { return { reply: serverHint(sc, R, body.mode) }; },
        async react(R) {
          mergeCards(R, body.round);
          const r = serverReaction(sc, R, String(body.card || ''));
          if (r && body.card && ['problem', 'plan', 'design', 'exec', 'sam'].includes(body.card)) { R.reacts = R.reacts || {}; R.reacts[body.card] = r; }
          return { reply: { reaction: r } };
        },
        async probes(R) { mergeCards(R, body.round); const reply = await serverProbes(sc, R, model('default')); R.probes = reply.probes; return { reply }; },
        async step(R) { mergeCards(R, body.round); const reply = serverStep(sc, R, String(body.what || ''), body.arg); return reply ? { reply } : { bad: [400, 'bad_step'] }; },
        // the server's discovery and hints, the client's cards, scored by the server (with its grader when it has one)
        async submit(R) {
          mergeCards(R, body.round);
          for (const ph of ['framing', 'decomposition', 'design']) for (const x of sc.shifts || []) if (x.phase === ph && !R.found.includes(x.id)) { R.found.push(x.id); R.shiftAt[x.id] = R.act; }
          const result = R.res = await scoreRound(sc, R, model('complex')), meta = R.srvMeta, client = body.client || {};
          if (key) meta.submission = { key, input };
          return { row: { user, board: !meta.practice && meta.fresh ? 'ranked' : 'self_reported', scenario_id: sc.id, tier: sc.tier, company: sc.company, avg: result.avg, verdict: result.verdict, fin: result.fin,
            local: null, backend: String(client.backend || 'server').slice(0, 30), model: String(client.model || '').slice(0, 60), build: String(body.build || '').slice(0, 30),
            detail: { asked: R.log.filter(l => l.q).length, found: R.found.length, practice: !!meta.practice, repeat: !meta.practice && !meta.fresh } } };
        },
      }[op];
      // Two requests can work on one round at the same time (a reaction while Sam's questions load). Each works on a copy and saves
      // only if nobody saved in between; the later one does its work again on the newer round, so neither undoes the other and
      // nothing reopens a round that is finished.
      for (let n = 0; n < 5; n++) {
        const now = n ? await store.getRanked(live.id) : live;
        if (again(now)) return;
        if (now.status !== 'open') return fail(res, 409, 'round_closed');
        if (!n && op === 'ask' && !perUserAsks(user)) return fail(res, 429, 'rate_limited');
        const R = structuredClone(stateOf(now)); R.srvMeta = R.srvMeta || {}; R.srvMeta.rev = (R.srvMeta.rev || 0) + 1;
        const r = await work(R);
        if (r.bad) return fail(res, ...r.bad);
        if (await store.commitRanked(live.id, user, R, r.row)) return r.row ? finish(R) : send(res, 200, r.reply);
      }
      return fail(res, 409, 'round_changed');
    }

    return fail(res, 404, 'not_found');
  }

  return (surface = 'web') => async (req, res) => {
    try { await handle(req, res, surface); }
    catch (e) { if (!res.headersSent) fail(res, e && e.status || 500, e && e.code || 'error', e && e.status ? e.message : 'server error'); if (!(e && e.status)) console.error(e); }
  };
}
