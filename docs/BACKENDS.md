# Model backends: claude.ai, your own CLI, or a team server

The round has four model jobs, each with a scripted fallback, and the model never decides a fact:

| Job | Tier the page asks for | Runs |
|---|---|---|
| Referee: what a question earns (an id from a closed list) | `quick` | every question |
| Stakeholder voice: 1 to 3 spoken sentences | `default` | every question |
| Teammate review (Sam's two probes) | `default` | once a round |
| Grader (clamped to within 1 point of the checks) | `complex` | once a round |

`game/src/core/backend.js` picks who serves them:

| Backend | How you get it | Serves |
|---|---|---|
| `artifact` | the claude.ai page (`window.claude`) | all four |
| `bridge` | `npm run play` on your own machine, with your own signed-in CLI | Claude Code and Codex: all four. Antigravity: the grader only |
| `server` | the team server (`npm run serve`), models through its gateway | all four, per its config |
| `none` | anything else, or Settings > Stakeholders > Scripted | scripted only |

The bridge and the team server tell the page which one it is by injecting `window.FDE_CONFIG` into the page they serve.
The claude.ai copy and a plain `game/dist/index.html` have no config, so they behave exactly as before.

## Setup in one command

```
npm install
npm run setup      # asks how you play, checks what it can, saves your choices
npm run play       # (or npm run serve, if you host) with no flags after that
```

`npm run setup` asks three things at most and takes a default on Enter:

1. **Just me, on this computer:** shows which of Claude Code, Codex and Antigravity are installed and signed in
   (it runs only `claude auth status` and `codex login status`, no model call), picks the ready one, and saves it.
2. **Me, with my team's server:** the same, plus the server's upload address and your upload token (from the
   board page, `/board`). It checks the server answers and the token works, and saves the token in its own file that
   only you can read. Your rounds go on the team board and your save syncs to the server.
3. **Host the team server:** file or Postgres store, who can sign in (upload tokens, Google IAP, or try-out), board
   title, and models for hosted play (Claude on Google Cloud, Claude API, OpenAI, Gemini, or an OpenAI-compatible
   server for open or small models). It writes `models.json`, names any API key the provider needs, and can make your
   own upload token so you can play against your server from the same computer.

Files go in `~/.config/fde-world/` (`$XDG_CONFIG_HOME/fde-world`, `%APPDATA%\fde-world` on Windows, or
`FDE_CONFIG_DIR`): `play.json`, `server.json`, `models.json` and `token`. API keys, passwords and `DATABASE_URL` are
never written there: they stay in your environment, and setup only says which ones to set. Flags on `npm run play`
and environment variables on `npm run serve` still win over the saved choices. For scripts:
`npm run setup -- --mode team --backend codex --server https://... --token ... --yes`.

## Local play with your own CLI

```
npm install
npm run play -- --backend claude-code            # Claude Code (claude), signed in with your own plan
npm run play -- --backend codex                  # Codex CLI (codex), signed in with ChatGPT or CODEX_API_KEY
npm run play -- --backend antigravity            # Antigravity CLI (agy): grades the round, stakeholders stay scripted
npm run play -- --backend scripted               # no model at all
```

Options: `--model NAME` (any name the CLI takes, for example `--model sonnet`), `--bin PATH` (if the CLI isn't on your
PATH), `--port N`, `--open` (open the browser), `--build` (rebuild the page first; it builds once on first run anyway).

It prints `FDE game on http://127.0.0.1:PORT/`. Open that, keep the terminal open while you play.

What the bridge does on each call:

- **Claude Code:** `claude -p --output-format json --tools "" --permission-mode dontAsk --strict-mcp-config
  --no-session-persistence --disable-slash-commands --system-prompt <game rules>`, plus `--json-schema` for the referee
  and grader. `--bare` is not used because it ignores subscription sign-in.
- **Codex:** `codex exec --skip-git-repo-check --ephemeral --sandbox read-only --ignore-user-config --color never -o <file> -`
  (Codex has no switch that removes its shell tool, so it runs in the read-only sandbox, in an empty folder, with the game
  rules in front of the prompt; `--ignore-user-config` keeps your MCP servers out).
- **Antigravity:** `agy -p --output-format json`, for the grader only.
- Every call runs in a new empty temporary folder (no project hooks, MCP servers, CLAUDE.md or AGENTS.md load), with the
  prompt on stdin, no shell, a time limit (60 s, 120 s for the grader), and at most two CLI processes at once.

Locks: the bridge listens on 127.0.0.1 only, checks the Host header (no DNS rebinding), and needs a random per-launch
key on every call, sent in a custom header, so another website open in your browser can't drive your AI. It caps prompt
size (40,000 characters) and calls per minute (120). It never reads, copies or sends your CLI's sign-in: the CLI uses
its own cached login on your machine.

### Terms, per CLI

- **Claude Code:** Anthropic's legal and compliance page says its rules don't prevent an end user from signing in to the
  unmodified Claude Code binary with their own subscription, and that plan limits assume ordinary, individual use. The
  bridge runs your own unmodified `claude`, on your machine, for you. Whether dozens of short calls per round count as
  ordinary use is Anthropic's call: ask them before sharing this beyond your own team.
- **Codex:** OpenAI documents `codex exec` for scripting; with a ChatGPT sign-in the ChatGPT terms apply and calls count
  against your plan's limits. OpenAI recommends an API key (`CODEX_API_KEY`) for automation.
- **Antigravity:** Google's Antigravity terms allow headless use and calling the CLI as a tool, but bar using it "to act
  as a raw model proxy for an external agent loop", which per-question referee and voice calls would be. So the bridge
  uses Antigravity only for the once-a-round grader, and refuses per-question calls. For per-question play on Gemini,
  Google's supported route is a Gemini API key (the team server's gateway takes one).

### Speed and cost

Measured with `node tools/perf/round_cost.mjs` (every scenario, strong and weak play, fake models that answer like the
scripted referee) and `python3 tools/perf/gate_heldout.py`:

| Per round | Before | Now |
|---|---|---|
| Model calls per question | 2 (referee, then voice, both waited on) | 1.09 |
| Questions that wait on two calls in a row | all | 9% |
| Model calls per round (6.2 questions, Sam, grader) | 14.4 | 8.8 |
| Prompt tokens per round (about) | 12,000 | 7,900 |

- **The referee asks a model only when the scripted referee isn't sure** (`gatedRef` in `core/referee.js`, page and
  server). On 953 held-out questions whose wording the keywords never saw: when the scripted referee names a fact it
  is the labeled fact 96.2% of the time (331 of 344), and it called none of 445 generic starter questions a fact. A
  question it can't place (vague, partial, a side issue, someone else's topic, a pitch, a short unmatched question)
  still goes to the model. Players who phrase things their own way hit the model more than the strong-play rounds
  above do: on the held-out natural questions, about two in three are settled without it.
- **Claude Code starts warm.** The bridge keeps one started `claude` waiting for each kind of job; the prompt goes in
  as one stream-json message (plain `claude -p` gives up after 3 s without input, stream-json input waits), the
  process answers once and exits, and the next one is already starting. `--no-warm` turns it off.
- **Lines stream.** Stakeholder lines come back word by word from Claude Code to the page.
- **Not done:** prompt caching (the per-question prompts are about 700 tokens, under the providers' cache minimum);
  streaming on the hosted page (the server voices the line, then answers); a cheaper model for the voice (needs an
  eval with real models first).

Not measured: real seconds per question. No signed-in `claude`, `codex` or `agy` ran here, so start-up and model time
on a laptop are unknown; the warm start skips the process start (600 ms in the test's fake CLI) but not the model's
own time. The referee eval kit (`fde-game/model-eval`) still needs a real model to score the cases the gate sends on.

### Not tested here

This repo's tests run every flag, lock and page path against a fake CLI. No real signed-in `claude`, `codex` or `agy`
has been run against the bridge yet, and call latency hasn't been timed. Before relying on it, time a few rounds on
your laptop. The Antigravity flags come from Google's headless-mode docs and are the least checked.

## Team server: shared scores, rank and leaderboard

The team server (`server/serve.mjs`) keeps the board honest by being the judge:

| Board | Who decides what each question earns | Who scores | How it gets there |
|---|---|---|---|
| Ranked | the server's referee | the server (the same `game/src/core` scoring the page runs) | Settings > Team server > Ranked (the default when a server is set) |
| Self-reported | the local game (your CLI or scripted) | locally; the server re-scores the questions and cards it receives, and that score is what the board shows | Settings > Team server > Practice, or any round when the server is unreachable |

Ranked: the round starts on the server, each question goes to `POST /api/v1/rounds/{id}/ask`, the server keeps the log
and the budget, and `submit` scores the server's discovery with your cards. A local CLI may only voice the line the
server's referee allowed. Practice: the finished round uploads to `POST /api/v1/practice`; the server re-runs every
question through its own referee in order, against the question budget, so an edited round can't claim facts its
questions didn't earn.

What leaves your machine: your questions and card text, timestamps, scenario, game build, which backend and model
played, hints used, and in practice your local score. Never your CLI's sign-in, its transcripts, or the stakeholders'
spoken lines.

Still trusted from the client: card text (it's yours), card timings and the self-grade.

### What the page holds

The claude.ai copy and `npm run build` ship every scenario whole, so they play offline and scripted. Server-backed play
uses the public build instead (`npm run build:public`, `game/dist-public/index.html`; the team server and
`npm run play -- --server` serve it). It holds each company's listing (name, brief, who works there) and no facts,
answer keys, samples, expected answers or keyword lists (`tests/server/public.test.mjs` checks the built file against
every scenario). A server round starts with a round pack (`game/src/core/packs.js`): cast voices, the news and
curveballs as people say them, the ship question's options and the judge check numbers. Each fact arrives when a
question earns it. Hints, card reactions and Sam's questions come from the server, which holds the fact sheet. The
whole scenario arrives with the debrief, after the round is scored.

Practice play from the public page asks the server for the whole scenario (`POST /scenarios/{id}/open`) and plays it
locally. The server notes that you've seen it: a later ranked round on that scenario, or one after a debrief, counts
on the self-reported board, not the ranked one.

### Cloud saves

With a team server (the hosted page, or `npm run play -- --server`), each player's save also lives on the server:
career and tier, round history, drills, settings, the FDE's look, wardrobe, learning center, the side games, and the
round in progress (`game/src/core/cloudsave.js` lists the keys). World position, music and the minimap stay per
computer. The browser keeps the working copy, so play never waits on the network and works offline; a change goes to
the server a few seconds later and when the tab closes.

Opening the game on another computer loads the server's save (one quick restart, then a line saying so). If two
computers both changed the save before syncing, rounds and drills from both are kept, and the copy saved most
recently wins everything else; the player sees one line saying which. With no team server nothing changes: the save
stays in the browser, with export and import as a file.

API: `GET /api/v1/save` and `PUT /api/v1/save { data, base_rev }` (409 with the current save when `base_rev` is not
the latest). Postgres table `saves`; the JSON file store keeps them too.

### Run it

```
npm run build
DATA_FILE=./fde-board.json npm run serve              # AUTH=token: no sign-in page; tokens from the admin command
node server/admin.mjs token create --user you@company.com   # same DATA_FILE; prints the token once
```

Players save the token to a file and play locally:

```
npm run play -- --backend claude-code --server http://SERVER:8081 --token-file ~/.fde-token
```

`--server` points at the upload surface (port 8081 by default). The bridge adds the token to each upload; the page
never sees it. Ranked is the in-game default; Settings > Team server switches to Practice.

Environment: `AUTH=iap|token|dev`, `IAP_AUDIENCE`, `PORT` (8080, web), `UPLOAD_PORT` (8081, uploads only),
`DATABASE_URL` (Postgres; schema in `server/sql/schema.sql`, applied on start) or `DATA_FILE`, `BOARD_TITLE`,
`RANKED=off`, `MODELS_FILE` (hosted models, below). The board page is `/board`; signed-in people make their own
upload tokens there.

API (all JSON, `/api/v1`):

```
POST /rounds                 { scenario_id, practice }     -> { round_id, pack, budget, hint_left, counts }
POST /rounds/{id}/ask        { to, question, voice }       -> { kind, hits, line, facts, delivery, budget, news, voiced }
POST /rounds/{id}/hint       { mode }                      -> { hint, hints, hint_left }
POST /rounds/{id}/react      { card, round }               -> { reaction }   (problem, plan, design, sam, exec)
POST /rounds/{id}/probes     { round }                     -> { probes, judge_q }
POST /rounds/{id}/submit     { round: cards }              -> { board, why, result, scenario }   (once)
POST /scenarios/{id}/open                                  -> { scenario }   (practice play; marks it seen)
GET  /save, PUT /save         { data, base_rev }            -> { save } / { rev }   (409: { current })
POST /practice               { scenario_id, round, local_result, client } -> { board: "self_reported", server, local }
GET  /leaderboard?board=ranked|self_reported&window=week|all[&scenario=ID]
GET  /me                     your last rounds
POST /tokens, GET /tokens, DELETE /tokens/{id}             web surface, signed in only
```

Tested here: every route on the file store and on a real Postgres 16, IAP header verification with a generated
key, and the page's ranked and practice flows in headless Chrome. Not tested: IAP in front of a real Google Cloud load
balancer.

## Hosted: everything on the team server

`npm run serve` with `MODELS_FILE` also serves the game page with models through the server's gateway
(`server/lib/gateway.mjs`). The page sends no prompts: it sends your question or your cards, and the server builds
every prompt (referee, stakeholder voice, Sam's questions, grader) from the fact sheet it keeps. There is no raw
model endpoint. The gateway maps each job to a role, tries that role's providers in order, and the server falls back
to its scripted line or score if all fail.

```
cp server/models.example.json models.json      # pick providers and models per role; keys come from env vars
AUTH=dev MODELS_FILE=models.json ANTHROPIC_API_KEY=... npm run serve     # try it on your laptop: http://127.0.0.1:8080/
```

Providers: `vertex-claude` (Claude on Google Cloud, Workload Identity on GKE, or `GOOGLE_ACCESS_TOKEN` locally),
`anthropic`, `openai`, `openai-compatible` (vLLM, Ollama), `gemini` (a Gemini API key, Google's supported route for
per-question Gemini play). The same file works for local play: `npm run play -- --models-file models.json`.

Every call logs one JSON line (role, provider, model, tokens, time, which fallback) with no prompt text.

Container and GKE: `Dockerfile` (multi-stage, runs as `node`) and `deploy/gke/` (Deployment, two Services, Gateway,
HTTPRoutes, IAP policy, health checks, models config). Setup steps are in `deploy/gke/README.md`. Nothing has been
deployed; no cloud resources, accounts or keys were created.
