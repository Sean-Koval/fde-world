# FDE game scenario format

Every scenario is one YAML file. `src/<id>.yaml` is the source. `tools/build.py` checks it and writes:

- `scenarios/<id>.yaml`: everything (public, hidden, answer_key). Game master only.
- `scenarios/briefs/<id>.yaml`: the public part only. Safe to show the player.
- `scenarios/index.yaml`: one row per scenario in the rotation, plus `sample_round`.

## Version 2 (Dec 16)

Version 2 only adds fields. Every version 1 field keeps its name, place and meaning, so a reader written for version 1
still works. `schema_version` is now 2.

### Header (unchanged, one addition)

`id, title, vertical, tier, flavor, subskills, weak_areas, ask_matches_problem`.
New, optional: `sample: true` marks the design doc's worked sample round (Meridian Mutual). It is not in the
12-scenario rotation and does not count toward the lab split. `index.yaml` lists it under `sample_round`, not under
`scenarios`.

### public (unchanged)

`company, situation, stated_ask, cast [{id, role}], public_numbers, question_budget, time_box_minutes`.

### hidden.stakeholders[] (new optional fields)

| Field | Meaning |
|---|---|
| `opening_line` | What they say when the player first addresses them. Never holds a hidden fact. |
| `broad_answer` | Reply to a vague or "tell me everything" question: a sales-deck answer with no hidden fact. |
| `redirect` | Reply when asked about something another stakeholder holds. Names the other person's role, never the fact. |
| `red_herrings` | List of `{id, text, triggers, why_misleading}`. True but misleading details. Chasing one spends questions and pulls the design the wrong way. Never counts as a found fact. |

Existing fields stay: `id, name, role, persona, goals, speaking_style, holds, if_pitched`, and where used
`misbelief, refuses_numbers`.

### hidden.facts[] and hidden.traps[] (new optional fields)

| Field | Meaning |
|---|---|
| `triggers` | Unchanged: topics a question must touch to get the full fact. |
| `partial` | `{triggers, text}`. A question on the right area that is too broad gets this answer: the shape of the problem, no number. It does not count as found. A sharper next question on the same topic gets the full fact. Partial triggers are never generic starter questions ("what does success look like", "what are your goals", "do you have data", "what worries you"); those get the person's `broad_answer`. |
| `sample_questions` | 4 to 8 questions that get the full fact, in different everyday words. The referee learns from them. |
| `follow_up` | `{triggers, text}`. Extra detail given only when the next question builds on this fact. Scored under Listening, not as a new fact. |
| `requires` | Optional list of fact ids. The fact stays hidden until those are found. Used from tier 4 up to make question chains. |

### How people talk (added Dec 22)

`docs/CONTENT_BAR.md` says what good looks like. These fields carry it:

| Field | Where | Meaning |
|---|---|---|
| `say` | facts, traps, `follow_up`, red herrings, asides | The spoken line. `text` stays the plain record that the notebook, the grader and the sheets use. Without `say`, `text` is spoken. |
| `lines` | stakeholders | Lists of small lines in that person's voice: `vague` (they need a narrower question), `lost` (they didn't understand), `unsure`, `again` (you asked that already), `list` (you asked five things at once), `expand` (you ask for more and there is none), `send` (go and see `{name}`), `done`, `bye`. |
| `asides` | stakeholders | Small talk that answers a question about them, the town or the office. Free, and never a fact. |
| `knows` | stakeholders | Optional list of `{id, about, say, sample_questions}` (id `K_<who>_…`): small true answers to good questions that hold no fact, so a precise question doesn't get a shrug. Free, no finding, no fact's number, no hint at the design. Asked of somebody else, the player is sent to this person, also free. Needs wordings in `scenarios/asked/<id>.yaml` to be found, then training (below). |
| `follow_up.sample_questions` | facts, traps | Questions that earn the follow-up, in different everyday words. |
| `scope_push.take_it` | hidden | True where taking the extra ask is the right call. The rest hold or trade. |
| `design.shape_fit` | answer key | `{fixed, step, single, agent, assist}`, each 1 to 4: how well each shape serves this customer. More than one can score 4. `shape_note` says why in one or two sentences, and shows only when the shape cost points. |

`sample_questions` also teach the referee: `game/src/core/nearest.js` compares a question with every fact's triggers, sample
questions and own words, so write them the way five different people would ask. A company can go further with
`scenarios/asked/<id>.yaml`: 20 or more real wordings for every fact, follow-up (`F1+`), red herring and `knows` entry, and
optionally for delivery facts (`D_<topic>`) and asides (`A_<who>_<kind>`). `scenarios/asked/_none.yaml` holds messages that
should get a shrug: off topic, empty, nonsense. `tools/train_asked.py` learns from all of them what a question is after, and
`core/asked.js` uses the result; the keyword lists stand in when it isn't sure. After changing any of these files, a fact's
sample questions or a `knows` entry, run

    python3 tools/compile_scenarios.py && python3 tools/train_asked.py && python3 tools/compile_scenarios.py

(two to three minutes, needs numpy). `tests/round/asked/<id>.json` has labeled questions per company: the even lines are learned
from, the odd ones are the exam in `tests/round/asked.test.mjs`, which also holds that empty and off-topic messages
(`tests/round/asked_none.json`) find next to nothing. Write exam questions before you look at the wordings.

Two more things are learned the same way. `scenarios/asked/_intro.yaml` holds introductions ("what do you look after here?") and
questions about the work that sound like one; `tools/train_intro.py` learns to tell them apart for `core/intro.js`.
`scenarios/asked/_heard.yaml` holds, for every finding with a follow-up, ways to ask for the answer `again` and ways to ask for
`more`; `tools/train_heard.py` learns from it, after `train_asked.py`, and the compiler puts the result into `scenarios.json`.
`tools/train_again.mjs`, run last, learns from the same lines what "the same again" and "what lies behind it" look like at any company,
for `core/again.js`. A new finding with a follow-up needs lines there. The exams are `tests/round/asked_intro.json`,
`tests/round/asked_again.json` and `tests/round/asked_exam3.json`, in `tests/round/intro.test.mjs`: have somebody write them who hasn't seen the wordings, and never move a line from an exam to the lessons.

Patterns a scenario needs beyond the generated ones go in `tools/overrides/checks/<id>.json`. After changing a scenario run
`python3 tools/compile_scenarios.py` and `python3 tools/make_docs.py` (the game master sheets and the player briefs are
written from the scenarios, never by hand).

### hidden.curveball (new optional fields)

Existing: `phase, fires, text, tests, good_recovery`. New:

| Field | Meaning |
|---|---|
| `ripple` | What else the constraint breaks that a strong player notices without being told. |
| `weak_recoveries` | Tempting re-plans that score 2 or less, each with why. |
| `teammate_probe` | The question the teammate asks right after the re-plan. |

### hidden.shifts[] (new)

Changing variables. Each: `{id, phase, fires_when, text, changes, good_adjustment, tests}`.

- `phase`: discovery, framing, decomposition or design.
- `fires_when`: a plain condition, such as "after question 8" or "after the player names a first slice".
- `text`: what the stakeholder or teammate says.
- `changes`: which numbers or constraints are now different.
- `good_adjustment`: what a 4 does with it.
- `tests`: subskill ids, all from the scenario's own `subskills` list.
- `adjust_on` (added Dec 18): where a player answers the news. Default `card` for phase framing: the news lands after
  the problem card locks, the plan screen lets the player reopen the card, and credit needs the card edited after the
  lock so the changed fields match `card_re`. `plan` lets the plan, design or explain-back answer it instead (written
  after the news; the card as locked doesn't count). Other phases default to `any`.
- `card_re` (framing shifts): the new figures or words a good answer to the news should show, such as the new
  baseline on the card, or for `adjust_on: plan` the new deadline in the plan. Falls back to the compiled `check_re`.

Tier 2 has one mild shift and no live curveball (the curveball stays drill-only). Tier 3 and 4 have one or two shifts
plus the curveball. Tier 5 has two, and at least one changes a number the player already wrote down.

### hidden.delivery (added Dec 17)

Four delivery facts every engagement needs before a plan can start. Each topic is `{holder, text}`: the stakeholder
who answers and what they say, in their voice. Topics: `sponsor` (who pays, whose budget), `data_access` (how long
access takes and what approves it), `owner` (who runs it after launch, who is on call), `go_live` (who signs off and
what they need to see). The questions that reach them are fixed in `tools/compile_scenarios.py` (`DELIVERY`), so they
work the same in every scenario. A delivery answer costs no question and earns no discovery score; the debrief lists
which ones the player asked. The text never repeats a hidden fact or its numbers (tests/round/delivery.test.mjs checks
the numbers).

### hidden.scope_push (added Dec 19)

Just before the plan locks, a cast member asks to add something to the first version (fires at every tier, apart
from curveballs). `{from, text, why_not_now, good_hold, why_re, cave_re?, trade_ok, weak_answers: [{text, why}]}`.
`from` is a cast id. `good_hold` keeps the first slice and says when the ask could come and what it needs first (or,
when `trade_ok`, offers to swap a named part out and leaves the choice to the asker). `why_re` matches the
scenario-specific reason; `cave_re` catches a yes in this scenario's words. Scored by game/src/core/scope.js into the
plan score and the constraint weak area; tests/round/scope.test.mjs checks `good_hold` scores 4, every weak answer
2.5 or less and the first weak answer caves. Keep labs even, and mix `trade_ok` true and false so the answer isn't
always no.

### hidden.bad_news (added Dec 20)

Just before the explain-back, a cast member (never the executive) says a delivery date slipped, and the player writes
the executive a short note. `{from, text, cause, good_note, cause_re, slip_re?, blame_re?, weak_answers: [{text, why}]}`.
`text` is the news as told, with the slip and any facts the options rest on. `cause` is one plain line the grader reads.
`good_note` gives the new date or how long it slips, the cause without blame, two options each with what it costs, and
the decision needed with who owns the next step and by when. `slip_re` matches this case's slip (a note with the wrong
length gets no date credit), `cause_re` this case's cause, `blame_re` blame in this scenario's names. The first weak
answer hides the slip ("we're on track"). Scored by game/src/core/badnews.js into half the exec score;
tests/round/badnews.test.mjs checks `good_note` scores 4, every weak answer 2.5 or less, the first hides it, and a note
with no cause from this case tops out at 3. Start at tier 3 and keep labs even.

### hidden.access_block (added Dec 21)

The other letter that can land just before the explain-back: security won't grant the pilot production access. A
scenario has `bad_news` or `access_block`, never both; it is the start tier's delivery beat, where dates don't slip.
`{from, text, cause, path, good_note, cause_re, owner_re, path_re, blame_re?, weak_answers: [{text, why}]}`. `text` says
who turned access down and why, and holds one tempting way around it (a colleague's login). `cause` and `path` are plain
lines the grader reads. `good_note` says what is blocked and who owns that call, offers a way forward inside the rules (a
narrower read-only scope, a copy with names removed, a time limit), says what it does to the timing, and asks for a
decision by a date. The first weak answer takes the way around. Compiled into the `bad_news` slot with `kind: access`;
scored by game/src/core/access.js into half the exec score. tests/round/access.test.mjs checks `good_note` scores 4,
the way around 1.5 or less, every weak answer 2.5 or less, and a note that fits any customer 3 or less.

### answer_key (new optional fields)

| Field | Meaning |
|---|---|
| `primary_metric.also_accept` | Other metrics that score full marks, with the condition for each. Put the metric first, then ", from", ", to" or ", if": `core/metric.js` reads the part before it. |
| `discovery.ideal_path` | List of `{to, q, hits}`: a short question path that finds every critical fact. |
| `discovery.par_questions` | Equals the number of steps in `ideal_path` (checked by the build). The path finds every critical fact. |
| `discovery.common_misses` | Where players usually go wrong in discovery for this scenario. |
| `playtest_notes` | What a playtest found and what was changed, dated. |
| `ship_question.options` | `{correct, wrong: [...]}`. The debrief's multiple-choice ship question (added Dec 17). `correct` is the short form of `answer_4`; each `wrong` line is written for this scenario and is wrong for a real reason (a confident misreading of its numbers, or a sensible-sounding but unsafe shortcut). No shared templates. Keep every option about the same length: the build fails if the right one is more than 25% longer than the longest wrong one. The game shuffles the order each round. |
| `design.speed` | `{need, target}` (added Dec 18). How fast each case has to finish. `need` is `live` (someone waits on the screen: seconds), `minutes`, `hours` or `batch` (overnight is fine). `target` is one plain line with a number or a batch word in it; the debrief quotes it after the round and the strong sample's cost line ends with it. Keep it about timing only, so it never matches a curveball recovery. Scored by `game/src/core/speed.js` as part of the design score. |

Everything else in `answer_key` is unchanged.

### Compiled only: `ground` (added Dec 17)

`game/src/data/scenarios.json` carries `ground: {terms: {stem: weight}, nums: {number: weight}}` per scenario, built
by `tools/compile_scenarios.py` from the brief, cast, facts, news, curveballs and answer key (no YAML field to write).
It lists the words and numbers this scenario uses that few others do; the game's grounding check
(`game/src/core/grounding.js`) caps a card that uses too few of them. A new scenario gets it on compile. Writing
specific facts, names and numbers in the YAML is what makes good answers count as grounded.

## Rules the build checks (added Dec 16, from prototype testing)

- For one person, no trigger of one item (fact, partial, follow-up, red herring) may contain a trigger of another item, so one question cannot match two things. Two different people may share a question on purpose when their answers conflict (hc-revcycle-01, F1a and F1b).
- Tool entries in `answer_key.design.tools` have only `name`, `access` and `note`. A note with a comma is quoted, so YAML does not turn the words after the comma into an empty key.
- `hidden.executive` has `role` (the title, such as CFO) and `name` (such as Helen Ward) as separate fields. Before Dec 16 `role` held both.
- `hidden.executive.answer_kw` (optional, added Dec 17): what an explain-back must say to answer the executive's own
  question. A list of regexes, all needed; `<number>` stands for a number in digits or words. `answer_what` says it in
  plain words for the debrief ("how many nurses it saves, as a number"). The build warns when the answer key's
  explanation misses a group or the weak one matches.
- `must_haves` are things the design card can show. The metric is graded on the problem card, so it is not a must-have.
- In scenarios with 3 or more people, a `redirect` line should not name one colleague, since the right person depends on the question. Every scenario with 3 or more people now follows this (changed Dec 16), and the build checks it: a redirect that names another stakeholder fails.
