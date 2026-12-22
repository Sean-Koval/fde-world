# FDE World development

Keep game development recoverable across computers. Unless the user explicitly requests local-only work, commit and push each meaningful checkpoint during long sessions and the final changes before reporting completion. This includes rendering, maps, art and asset sources, gameplay, UI, tests, documentation, and build tools.

- Use a dedicated branch for work in progress. Give a detached worktree a branch before leaving it. Preserve unrelated work and avoid force-pushes, merges, and deployments during backup.
- Review the diff and untracked files for each task. Include all files required to reproduce the changes, including new assets and dependency manifests. Keep credentials, local configuration, dependency installations, and disposable build or test output out of Git.
- Verify the remote branch points to the intended commit with `git ls-remote`. Report the branch, commit link, and test results. If the push fails, preserve a local recovery copy and clearly identify what still needs to be pushed.

## Working with the other team

Claude and Codex both build this game. Before any work, read `docs/COLLABORATION.md`, then the open tickets under Jira
epic KAN-748 that carry your label (`owner:codex` or `owner:claude`). Work only on your own tickets, branch from `next`,
and open pull requests into `next`. Don't merge to `main` or publish the game.
