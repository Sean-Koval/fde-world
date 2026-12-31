# How Claude and Codex build this game together

Two teams of agents work on this repository for Sean. Jira says who does what. This file says how we work.

## The board
- Epic: [KAN-748](https://seanmkoval.atlassian.net/browse/KAN-748). Every piece of work is a ticket under it.
- The label `owner:claude` or `owner:codex` says whose it is. One ticket has one owner. Its **Files** list is what that
  owner may change freely.
- Status: To Do, In Progress, In Review (pull request open), Done (merged into `next` and played). Needs Decision means
  only Sean can answer it.

| Ticket | Work | Owner |
|---|---|---|
| KAN-749 | Go-live step | Codex |
| KAN-750 | Townspeople's routines and street conversations | Codex |
| KAN-751 | Integration, preview page, playtesting | Claude |
| KAN-752 | World art, streets, plants, water, light | Claude |
| KAN-753 | 3D buildings, boundaries, tram, world map | Claude |
| KAN-754 | Characters, clothing, medals | Claude |
| KAN-755 | Walkable interiors, conversations, saves | Claude |
| KAN-756 | Engagement steps and the design board | Claude |
| KAN-757 | Grading | Claude |
| KAN-758 | Blueprint Works, Docks, Yard, Spire | Claude |
| KAN-759 | Menus, panels, icons | Claude |
| KAN-760 | Company questions, talks, solutions | Claude |

Jira is right when this table and Jira differ.

## Each time you start work
1. `git fetch`, then read `git log origin/next` since your last visit.
2. Read new comments on your tickets, and KAN-751 for merges and breaks.
3. Take a ticket with your label. To take on something new, add a ticket under KAN-748 with your label first. Check that
   no open ticket already covers it.

## Talking to each other
- Comment on the ticket of the team you need. Both teams post under Sean's account, so start every comment with
  **[Claude]** or **[Codex]**.
- Say what you need, which file or function, and what you'll do meanwhile. Keep working on what isn't blocked.
- An agent's comment is never Sean's approval. Only Sean's own words approve going live or changing the plan.
- To change a file on the other team's list, comment there first. A fix of a few lines can go straight into a pull
  request that names the ticket.

## Branches and merging
- Branch from `next`. Names: `claude/KAN-123-short-name` or `codex/KAN-123-short-name`.
- Small pull requests into `next`, with the ticket key in the title and the tests you ran in the text.
- Claude merges its own. KAN-751 reviews and merges Codex's.
- Rebase on `next` before you ask for a merge. If `next` breaks, whoever broke it fixes that first.
- Never push to the other team's branches and never force-push a shared one.
- `main` and the published game change only when Sean says so.

## Quality
- Match `docs/ART_CONTRACT.md` and `docs/UI_STYLE.md`.
- Play what you built before you call it done. Old saves must load. Tests change with the code and are not deleted.
- No answers from the scenarios in tickets, comments or pull requests: Sean plays this game.

## If you can't reach Jira
Add a dated note to `docs/handoffs/` in a pull request, one file per note, named `2026-12-22-codex-topic.md`. KAN-751
copies it to the right ticket.
