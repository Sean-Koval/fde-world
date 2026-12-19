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

### Not tested here

This repo's tests run every flag, lock and page path against a fake CLI. No real signed-in `claude`, `codex` or `agy`
has been run against the bridge yet, and call latency hasn't been timed. Before relying on it, time a few rounds on
your laptop. The Antigravity flags come from Google's headless-mode docs and are the least checked.
