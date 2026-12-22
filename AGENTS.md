# FDE World development

Keep game development recoverable across computers. Unless the user explicitly requests local-only work, commit and push each meaningful checkpoint during long sessions and the final changes before reporting completion. This includes rendering, maps, art and asset sources, gameplay, UI, tests, documentation, and build tools.

- Use a dedicated branch for work in progress. Give a detached worktree a branch before leaving it. Preserve unrelated work and avoid force-pushes, merges, and deployments during backup.
- Review the diff and untracked files for each task. Include all files required to reproduce the changes, including new assets and dependency manifests. Keep credentials, local configuration, dependency installations, and disposable build or test output out of Git.
- Verify the remote branch points to the intended commit with `git ls-remote`. Report the branch, commit link, and test results. If the push fails, preserve a local recovery copy and clearly identify what still needs to be pushed.
