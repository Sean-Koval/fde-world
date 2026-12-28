# Tests

| | runs | takes (4 cores, no graphics card) |
|---|---|---|
| `npm run test:changed` | what covers the files you changed since your base branch | 1 to 12 minutes |
| `npm run test:quick` | every check that needs no browser, the build, the street and one round by hand | under 2 minutes |
| `npm test` | everything | 25 to 35 minutes; `--part=k/n` splits it between computers |

`node tests/run_all.mjs --list` prints every step with what it checks; the options are at the top of the second half of
`tests/run_all.mjs`. The steps are the list at the top of that file: add yours there, one line, name first.

- **Several at once.** Node steps run one to a core, browser steps two at a time. Steps that time the computer
  (`tests/perf`, walkers, the tram, held keys) run by themselves at the end. `--jobs=1` is one by one.
- **One build.** The runner builds `game/dist` once and hands every browser step `--no-build`.
- **Unsteady.** A browser step that fails beside others runs again by itself. If it passes, the run passes and says so in the
  last lines, with the first failure. Treat that as a fault to find, not as a pass.
- **What covers what.** `COVERS` in `tests/run_all.mjs` pairs files with steps, for `--changed`. A new area adds a line.

## Writing one that stays steady

- Wait for the thing itself (`page.waitForFunction`), never for a time. These computers draw 10 to 30 pictures a second and
  the game's clock runs with them: "walks 60 px in 1.4 s" fails on a slow one though nothing is wrong. Wait until it has
  walked 60 px, with a generous limit, or step the scene by hand (`tests/world/tapwalk.mjs`).
- Open the page from `serveFile` (tests/serve.mjs), not `file://`: saves made there can be missing after a reload.
- Seed the save with `seedFirstLoad` (tests/seed.mjs), so that a reload keeps what the test did.
- End with `process.exit` when the page's code keeps a timer: `team.test.mjs` used to wait a minute for one.
