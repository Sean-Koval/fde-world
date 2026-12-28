# Round (engagement) — owner notes

The round is a DOM UI in `#round` (no Phaser). The world calls `initRound({root})` once; the round listens for
`world:enter`, `hud:notes`, `hud:menu`, `hud:sound` and emits `round:open`, `round:phase`, `round:speaker`,
`round:closed`, `fx`, `sfx`, `settings` (see ARCHITECTURE.md).

## Files

| Path | What |
|---|---|
| `game/src/core/text.js` | text helpers, keyword match, pitch and jargon detection |
| `game/src/core/storage.js` | `fdeg2.*` localStorage (try/catch), v1 migration |
| `game/src/core/settings.js` | settings and defaults |
| `game/src/core/scenarios.js` | compiled scenarios (`data/scenarios.json`) |
| `game/src/core/ai.js` | `window.claude.use('sample')` connection and fallbacks |
| `game/src/core/round-state.js` | round state (plain JSON, saved and resumed), mid-round news |
| `game/src/core/referee.js` | scripted referee, Claude referee and actor prompts |
| `game/src/core/understand.js` | second-chance matching for the scripted referee (stems, synonyms, follow-ups, quoted numbers) |
| `game/src/core/review.js` | Sam's review questions |
| `game/src/core/reactions.js` | what people say when a card locks, to each review answer, and to the explain-back (feedback only) |
| `game/src/core/scoring.js` | scripted checks, grader prompt, Claude-first blend, verdict bands |
| `game/src/core/sense.js` | sense check: text that says nothing (random keys, filler, words in no order, pasted text, off-topic, keyword runs) counts as blank |
| `game/src/core/grounding.js` | grounding check: does a card use this engagement's people, numbers and facts |
| `game/src/core/rubric.js` | rubric (what a 4, 3, 2 and 1 look like per dimension) and per-scenario anchors for the grader |
| `game/src/core/progress.js` | tier ladder, history, company list for the city (contract API) |
| `game/src/round/index.js` | controller: routing, events, save/resume, clock, keyboard, sheets |
| `game/src/round/screens.js` | the round's screens, brief to debrief |
| `game/src/round/notebook.js`, `core/steps/notes.js` | the notebook: filing answers, the sheet, the slips beside the problem card |
| `game/src/round/pages.js` | calm company list, progress ladder, menu |
| `game/src/round/dom.js`, `round.css` | UI art (9-slice from ART's ui.png, CSS fallback), portraits, typewriter, toasts |
| `tools/compile_scenarios.py` | YAML to `data/scenarios.json`, keyword derivation, validation |
| `tools/overrides/*.json` | hand-tuned data for Larchmont and Meridian; hand regexes for the auto scenarios |

## Flow

1. **Brief**: company, ask, public numbers, cast with portraits, budget, and a clear line saying whether stakeholders
   are *played by Claude* or *scripted*. The clock does not run here. When you have closed a round before, Sam quotes
   your last takeaway (`core/takeaway.js`), and at a company you've visited a line says when and how it went. The
   debrief's phase scores open with whether that takeaway showed: the part of the work it names (read from its words)
   scored then and now. Fixed lines only, never a comment on time away.
2. **Discovery**: pick a stakeholder (chips, keys 1 to 9), ask one question (Enter). Each question costs one of the
   budget. A referee decides what the question earns: a fact, a follow-up (needs the fact first), a vague answer to a
   loosely related question, a red herring, a redirect to the right person, or a reaction to a pitch. Tier 1 and 2 flag
   new findings and the notebook collects them; tier 3 and up flag nothing. Discovery news
   (shifts) arrive after the Nth question to a person. A hint costs a little (tier 1 and 2).
   **The notebook** (`core/steps/notes.js`, `round/notebook.js`): under each answer the player files it under one of five
   headings, the same at every company, and can add a line of their own. The walking list and the sheet show which headings
   are still empty, counted from what was filed and never from the scenario. It is never scored. On the problem card each
   part shows what was filed for it: the player's own lines, first guess and figures go in with a click, and what somebody
   else said can be read there but not pasted. A dot on a name means unread news, never that a question landed.
3. **Problem card**: problem, metric, baseline, target, guardrails, assumptions, scope. A problem statement that names
   technology is refused with a shake. Locking stamps the card; framing news may arrive.
4. **Plan card**, in three numbered parts: where the first slice sits in their work, the slice and its test in words, then
   up to five cards on a Now / Blocked / Later board. The curveball envelope lands once there is a first draft (two cards,
   the slice and its test; tier 3+, or tier 2 with the setting on), on Lock, or after five minutes. It closes onto one
   panel at the top: the news, what it stops, and which stopped cards still read as they did. A two-minute
   re-plan clock runs. Locking fires decomposition news.
5. **Design card**: shape (five choices: fixed workflow, workflow with one agent step, single call, agent, human with a draft assist; scored by fit to the scenario, see core/shape.js), flow, tools, safety, evals, cost, with a price sheet. Design news arrives.
   At tier 3+ a second requirement (`curveball_2` in the scenario YAML) lands mid-build: once two design fields have
   text, or after four minutes, a stakeholder adds something that forces a real design change (an audit trail, a
   customer-facing chat, auto-sending, a tighter payment window). A three-minute re-design clock runs. Locking the
   design fires it if it hasn't landed yet.
6. **Sam's review**: two questions (Claude reads the design, or scripted probes aimed at the weakest parts; the
   second requirement's teammate probe comes first when it fired), then a **judge check** on every scenario: Sam shows
   the calibration numbers for the scenario's LLM judge (labeled items, people-vs-people agreement, judge-vs-people
   agreement and kappa, real failures the judge passed) and asks whether it can gate the release.
7. **Executive explain-back**: 120 words or fewer, live word meter, jargon highlighted, pressure line from the exec.
Card stamps read the room: the reaction to the card is worked out first, then the stamp says SIGNED OFF, NOTED or
QUESTIONS (good, mixed or weak tone) with a matching pitch. The card locks either way. At tier 3 and up a finding plays
no chime and shows no +FINDING emote, so the room doesn't give away what the round leaves unflagged.
Reactions (feedback only, never scored): locking the problem card draws a line from the sponsor (first in the cast),
the plan from whoever owns delivery, the design from Sam, as a speech bubble with a mood portrait over the office band
for about 2.5 s (tap to dismiss; no animation in fast mode or reduced motion; plain text at the top of the next card in
the calm look). In review, the first press ("Hear Sam's reply") has Sam reply under each answer and the judge
check (answers then lock); the button then names the executive and a second press brings the executive in. After Send the
executive answers with a mood portrait for about 2 s (skipped in fast mode, reduced motion and the calm look, where the
line shows on the next screen). Each reaction is `{speakerId, mood, tone, line}`, saved in `R.reacts`, and emits
`round:speaker` with `mood` (`happy` as `lean_in`, `think`, `worried` as `vague`). Lines are fixed templates that never
quote the answer key or name a fact the player hasn't found (`tests/round/reactions.test.mjs`).
8. **Self-grade** (first round and every tenth), **judging**, **debrief**. The verdict is counted up: each phase bar
   fills in turn with a note pitched to its score, auto-fails stamp in, a short pause, then the lamps and the verdict
   (the fail sound only for Strong no; confetti in the page itself for Hire and up, more for Strong hire). Calm look,
   reduced motion and fast mode show it all at once. A promotion is a dialog you close, naming the new title and the
   companies it opens. Then verdict lamps, auto-fails, phase bars,
   then the **second draft** (`core/redraft.js`): when a rewritable card (problem, plan, design, evals, explanation)
   scored under 3.5, the player can rewrite the weakest one once, with a three-minute clock, before seeing a 4. The
   scripted checks score it before and after; the committee's score, tier and record don't change. Then
   facts found and missed, a strong question path, mid-round changes, the player's cards beside a 4, the ship
   question, and a takeaway. The verdict stands beside **the one thing to work on** (`core/onething.js`, `round/results.js`): the
   lowest part, the player's own words, what a stronger answer adds, and the rewrite or the lesson that acts on it. It shows
   nothing from a 4's card before "Compare with a 4". The round can be closed at any point: closing records it, moves the
   tier and emits `round:closed` at once, and the whole debrief is kept (`core/debriefs.js`, the latest twelve) to finish
   from the closing card or Career, History. A round opened again that way has `R.shut`: `C.save` writes it to its own
   place, and the takeaway, ship answer or second draft join its line in the history (`amendRound`), never a score, the
   tier or the date. The closing card's buttons come from `core/standing.js`: the next company or drill.
   The ship question's options are written per scenario at about the same length, and show in an order seeded by the
   company and the round's start (`R.shipOrder`, so a resume keeps it). `tests/round/mcq-bias.test.mjs` checks that
   no multiple choice in the game (ship questions, lesson checks, drills) can be answered by picking the longest.

Leave at any time (menu or Leave): the round is saved and resumes when the player walks back in (or from the
reload prompt). Walking into another company with a round in progress asks before dropping it.

## Scoring

Six dimensions, 1 to 4: discovery, problem framing, plan and curveball, system design, eval design, executive
explanation.

- **System design** averages shape, must-haves, safety (incl. injection), cost, any design news handled, and the
  second requirement (counted twice: 1 if the design still does what it rules out per `blocked_re`, 3.5 if
  `recovery_re` matches, +0.5 inside three minutes, 1.5 if ignored).
- **Eval design** (game/src/core/evals.js) scores seven weighted parts: a labeled set with a size (digits or words
  like "three hundred"), slices for hard cases and attacks, any LLM judge checked against people (agreement only earns
  part credit; kappa or the false-pass side, written any way: "5 of 24", "6/18", "one in five", "lets about a fifth
  through", plus a backstop action such as people reviewing, a spot-check or a deterministic check, earns full;
  calling the judge good enough when the answer key says it can't gate caps this part), noise (intervals, lower bounds,
  "N points either way", repeat runs), a ship bar with a number, checks after launch, and the player's call on Sam's
  judge check. The call is scored on judgment first: the right gate comes from the answer key's judge verdict (no,
  usable with a backstop, or yes), and the player's stance is about 0.4, reading the false-pass number 0.3, naming a
  backstop action 0.2 ("agreement with people" is not one), kappa or the human ceiling 0.1. Saying yes to a judge the
  key says can't gate caps the call at 0.2 however it's worded; a bare "yes" scores near zero. The judge auto-fail
  fires only when a judge is named and nothing compares it with people. The judge card also shows the failure base
  rate and a 95% Wilson range on the false-pass rate, and Sam only says "your judge" when the plan has one. The
  debrief lists each part as covered, partly or missing with a tip, beside the answer key's eval plan and judge
  verdict.

- **Explain-back** is mostly whether it answers the executive's own question: each scenario's `executive.answer_kw`
  (regexes, all needed; `<number>` means digits or a spelled-out number) is worth 1.25 of the 3 points above the
  floor (half of that, pro rata, for a partial answer), then a number, a dollar figure, what people still do, length
  and when it starts. Repeating the executive's own words (question, stance, push) is not jargon. An unanswered
  question reads "<Name> asked: '<question>'. Your answer didn't say <answer_what>."
- **What gets read**: must-haves, the second requirement's `recovery_re` and the news checks (`check_re`) read
  everything the player wrote (problem card, plan, design card, answers to Sam; news also the explanation);
  `blocked_re` reads the design card only. Plan red flags read only Now parts, the first slice and exit criteria (not
  Later or Blocked); design red flags skip a sentence that negates (no, never, not, cannot, without, out of scope,
  later, blocked, waits). Cost takes the amount next to total or a month (a yearly one divided by 12), else the
  largest, not the first dollar sign.
- **Feedback**: the plan gap names the missing reference parts by short label. A dimension under 3 never gets praise:
  it reads "You scored X. The weakest part was Y." from its own sub-parts.

Scripted checks come from v1 (facts weighted by kind, pitches, red herrings, broad questions; problem card checks for
technology, metric gaming, guardrails; plan re-plan time and recovery regex; design must-haves, red-flag regexes,
injection handling, judge calibration, cost; exec answer to the question, length, jargon, people words, pressure
answer).

- **Sense check** (`core/sense.js`, runs before every other check, in scripted and Claude mode). A field that says
  nothing counts as blank: keyboard mash, lorem ipsum, real words in random order, one throwaway word ("idk", "ok"),
  the scenario's own text pasted back (restating the stated ask as the problem is a real, weak answer and stays), text
  about something else, a run of keywords with no sentence, the same line repeated, the same text in two boxes. A card
  with nothing left scores 1 and its debrief says why; Claude can't lift it (a quote from dropped text never counts,
  and discovery that found nothing stays at 1). Scripted floors that used to be free now need a real answer: "kept
  technology out of the problem" needs a problem statement, a guardrail has to name something to protect, discovery
  with no findings gets no credit for "asked before pitching". In discovery, a question that says nothing gets "Sorry,
  I didn't follow that" (four lines in turn), earns nothing and costs no question; the model is never asked. Real
  answers are untouched: no field of any sample, middling, weak or playtester answer and none of 2,941 real questions
  is thrown out (`tests/round/adversarial.test.mjs`).
  Made-up words are told by their letters (`core/letters.js`, built by `tools/letters.mjs`): words typed on the home row
  that aren't words, and three-letter runs English doesn't have. Names with a capital, short codes in capitals and the
  customer's own words are left alone. The words on the hands-on pieces (a pile's name, a drawn step, a turn in the
  meeting) go through the same check (`core/steps/sensework.js`), and what the game composes from them is written again
  without the noise. `sense.share` says how much of each card says something: the hands-on score counts for that share,
  a card that is half noise or more can't score above its share, and one box in five or fewer is an empty card. An empty
  card also puts 1 on the skill-map areas it feeds, and the debrief's replay doesn't call it good
  (`tests/round/nonsense.test.mjs`, and `nonsense-ui.mjs` in the real page).
- **Scraps** (`core/scraps.js`): real words that still say nothing (a work word in each box, a few at random, bits of the
  case pasted in). Every box passes on its own, so this looks at the whole card: does any box say a whole thing, do small
  words hold it together (about four in ten in real writing, terse or not), is it copied from the case. A very short eval
  set is read by what each box is for. Such a card, and the skills read off it, stay under 2 and Claude can't lift them.
  Discovery with nothing asked, only words dropped on people, stays under 2 too. `tests/round/scraps.test.mjs` holds the
  other side: no strong, middling, casual, terse or plain-worded answer may be called scraps
  (`tests/round/answers/evalsteps.json`: the evals step by 100 players who saw only the case facts).
  Three more kinds count as scraps, all read off the whole card: over half of it lifted from what they were told in runs of
  four words or more ("copied"), hardly a word that is this customer's or about work ("away"), and under 32 words naming
  nothing of theirs ("bare"). `tests/round/fresh.test.mjs` plays 250 whole rounds by blind writers (strong, middling, vague,
  copied, nonsense): every strong one is hired, and next to none of the others' cards reach 2. Labels aren't scraps: figures,
  commas and their words side by side show that somebody wrote them, so a terse expert keeps their score.
- **What the game writes isn't graded.** Text composed from the board and the eval set was checked piece by piece, so the
  joins the game adds ("If it breaks:") never make a careful drawing read as shuffled words.
- **Discovery** adds asking well (few questions, no early pitch, the hidden risks) to what was found, but only in full
  from about three key facts. One lucky question scores under 2.
- **A low ship bar** (75% or less, set by hand on the evals step) earns half for the bar and little for a "ship" call,
  and the debrief says how many in 100 it would get wrong. A company whose own rule lives with such a number is left out.
- **Grounding check** (`core/grounding.js`, works with or without Claude). Reviewers found that one template pasted
  into every card scored Hire on 13 of 15 scenarios: the checks reward vocabulary. So each card (problem, plan,
  design with the answers to Sam, evals with the judge call, explanation) must use enough of *this* engagement:
  `tools/compile_scenarios.py` builds `ground` for every scenario, the stems and numbers from its brief, cast, facts,
  news, curveballs and answer key that few other scenarios use (in 1 scenario weighs 1, 2 weighs 0.6, 3 weighs 0.3;
  numbers in 4 or 5 weigh 0.2 or 0.1), leaving out words every engagement uses (shadow, labeled, injection, kappa...).
  A card scores the weight of the distinct terms it uses, numbers double; "about $640" matches a worked-out $643.50.
  Under the bar for its dimension (problem 2.5, plan 1.2, design 2.5, evals 1.5, explanation 1.5) the card is capped
  at 3 and its feedback reads "This card could be pasted into any engagement. Name what you learned here: ..." with a
  hint per card that never names answer-key content. When 3 or more of the 5 cards are ungrounded the round is a
  template, and it gets an auto-fail (average capped at 2.5). Measured on all 15 scenarios
  (`tests/round/grading.test.mjs`): the boilerplate set went from 3.30 average and 13 Hire to 2.50 and 15 Lean no;
  keyword stuffing from 3.26 and 11 Hire to 2.59, 1 Hire and 13 Lean no; answer-key strong, middling and
  playtesters' own-words answers did not move.
- **Keyword-list check** (`keywordList` in `core/grounding.js`). Stuffing every card with the right vocabulary and no
  sentences still reached Hire on legal-nda-01, because a keyword salad uses some of the scenario's own terms. A card
  now counts as ungrounded when it reads as a list: a run of 40+ words with no punctuation and under a quarter small
  joining words (the, to, we, who...), or 30+ words with under an eighth overall. Real answers stay far from both
  (longest unpunctuated run 28 words; terse playtester notes keep 16%+ joining words). Its feedback reads "This card
  reads as a list of keywords, not a plan. Write it in sentences..." and the round auto-fail says the cards read as
  lists. Stuffing now ends Lean no on all 15 scenarios, 0 Hire; nothing else moved.
- **Rubric and anchors** (`core/rubric.js`). Per dimension, plain descriptors of a 4, 3, 2 and 1 in FDE terms. Per
  scenario, anchors from data the scenario already has: the strong samples as a 4, the middling samples (the
  problem card without baseline or guardrails, the first three plan parts, the design before the second
  requirement, agreement-only evals) as about 3 (evals about 2), and the weak samples or the curveball's first weak
  recovery as about 1.5. Each anchor is cut to a few hundred characters; the largest grader prompt (hc-trials-01) is
  about 21,600 characters, roughly 6,500 tokens.
- **Claude-first grading**. With Claude on, the grader scores each dimension against the rubric and anchors and
  returns, per dimension, `{score, evidence, missing}`: an exact quote of 20 words or fewer from the player's own
  text that the score rests on, and one sentence on what a 4 would add, in its own words. The blend per dimension:
  0.7 Claude + 0.3 scripted, never more than 1.0 from the scripted score (the checks are floor and ceiling);
  discovery stays scripted-led and Claude moves it at most 0.5. Claude is ignored for a dimension when its quote
  isn't in the player's text (case, punctuation and spacing don't matter; an ellipsis may join two pieces), when the
  player wrote nothing there, or when the score is outside 1 to 4. A "missing" line that repeats 8 words of the
  answer key or anchors isn't shown. Then the grounding cap, then the auto-fail cap. The old reply shape
  (`scores`, `gaps`) still works at 60% scripted / 40% Claude. Scripted-only rounds keep the checks plus the
  grounding cap.
- **Debrief**. Under each dimension: the grounding cap when it fired, "What a 4 would add" (Claude's line, or the
  scripted gap), and "Scored on your words" with Claude's quote. "Your card beside a 4" now has the problem, the
  design (shape, steps, tools, safety from the answer key), the eval plan and the explanation; on a phone every block
  after the problem starts folded (`<details>`).

Rounded to quarter points. Auto-fails (a write path the facts rule out with no control; an LLM judge nobody checked
against people; a template round) cap the average at 2.5. So does a problem, plan, design or eval card under 2: five good cards don't buy back a failed one, and the debrief names it (`failedLine`). A drawing with almost nothing of the customer's on it keeps the design card under 2. Verdicts:
< 1.75 Strong no, < 2.75 Lean no, < 3.25 Lean hire, < 3.75 Hire, else Strong hire.

Tiers: start at 2. Up after two rounds of 3.25+ with no auto-fail on different days at or above the current tier.
Down after two rounds below 2.75 in a row at or below the current tier. Only your first round at a company moves the
tier: the debrief shows its answers, so a replay is marked `rep` in history, counts 0.3 on the skill map and moves the
tier neither way. A stretch round above your tier can promote you but never counts toward a demotion. Practice mode
opens every company. The city, town mood and company lists read your best round at each company, not your last.
The eval-statistics skill takes the round's evals score; the ship question no longer sets it on its own.
Skill levels: Interview-ready needs 3+ pieces of evidence, 2+ of them from first rounds or drills, on 2+ days; a skill
last practised 30+ days ago shows as rusty. The seven-day badge asks for 7 practice days within any 14.

## Defaults chosen

- Stakeholders default to Claude; if `window.claude` is missing, refused or fails twice, the round says so and uses
  scripted answers. The top bar always shows `Claude` or `Scripted`.
- The teammate's speaker id is `teammate` (one scenario has a cast member with id `sam`). The executive's speaker id is
  `executive.id` (a cast member in fs-ap-01). `round:open` also carries `teammate`.
- Calm look renders the company list and the round as pages, no animation, no typewriter.
- Fast mode and reduced motion skip typing, stamps, envelopes and shake (`fx` is not emitted with reduced motion).
- Saved keys: `fdeg2.settings`, `fdeg2.pro`, `fdeg2.round`, `fdeg2.migrated`. v1 keys are copied once and left alone.

## Adding a scenario

1. Write `scenarios/<id>.yaml` to `scenarios/SCHEMA.md` and add it to `game/src/data/index.json` (lead).
2. Run `python3 tools/compile_scenarios.py -v`. It derives keyword lists from triggers, sample questions and the
   ideal path, builds check regexes from the answer key, generates strong and weak samples, and prints the scripted
   pass rate with every failing case.
3. If must-haves or red flags misfire on the strong sample, add hand regexes in `tools/overrides/checks_auto.json`.
   For a fully tuned scenario, add `tools/overrides/<id>.json` (see the two existing ones).
4. Run `node tests/round/validate.test.mjs`, `node tests/round/core-sim.test.mjs` and `node tests/round/play.mjs`.

## Keyword pass rates (scripted referee)

In-sample = trigger phrases, sample questions, ideal-path questions, partials, follow-ups, red herrings and generic
starters. Held-out = keywords built from triggers only, tested on the sample and ideal-path questions (how well the
lists generalise to a player's own wording).

| Scenario | Quality | In-sample | Held-out |
|---|---|---|---|
| fs-onboard-01 Larchmont | tuned | 86/87 (99%) | n/a |
| ins-claims-00 Meridian | tuned | 92/92 (100%) | n/a |
| fs-ap-01 | auto | 113/119 (95%) | 18/26 |
| fs-dispute-01 | auto | 92/92 (100%) | 12/20 |
| fs-wealth-01 | auto | 100/101 (99%) | 17/22 |
| hc-priorauth-01 | auto | 94/94 (100%) | 16/21 |
| hc-refill-01 | auto | 79/80 (99%) | 9/18 |
| hc-revcycle-01 | auto | 99/106 (93%) | 14/23 |
| hc-trials-01 | auto | 95/95 (100%) | 13/21 |
| ins-service-01 | auto | 94/100 (94%) | 15/20 |
| ins-subro-01 | auto | 101/104 (97%) | 16/22 |
| ins-uw-01 | auto | 94/97 (97%) | 10/21 |
| legal-nda-01 | auto | 75/76 (99%) | 13/17 |
| legal-priv-01 | auto | 103/106 (97%) | 18/23 |

Overall 1222/1254 (97%) in-sample; held-out about 68%. These figures are the keyword pass alone (`keywordOnlyRef`),
which must match the Python compiler case for case.

A second-chance layer (`game/src/core/understand.js`) runs only when the keyword pass would answer vague or broad, or
caught a red herring only through a word the whole brief is about. It leans on the last answer ("why?", "is that
normal?"), on a number the player quotes from the brief or an earlier answer, and on stem and synonym overlap with
each fact's own triggers, weighted by how rare a stem is in the scenario. It passes 1232/1254 compiled cases and loses
none the keyword pass gets right. On 65 blind, naturally worded questions that a playtester labeled by hand, facts
found went from 22 (34%) to 35 (54%); on 1,150 off-topic questions (25 per cast member), facts given away went from
16 (1.4%) to 18 (1.6%). Other referee rules: asking why or how about a fact already heard gives its follow-up if
there is one; a question of six words or more is never answered as "too broad" (tier 1 and 2 name a topic the person
can speak to, tier 3 and up just say it isn't theirs); asking again about a fact the player already has, with no
follow-up left, gets a short recap tagged "(you have this)" and costs no question, and discovery efficiency ignores
those recaps. With a follow-up left, the repeat costs no question either. The same question word for word to the same person gets the same finding, never the detail behind it. A question
only a colleague can answer (their `knows`, read by `core/asked.js` against everything anybody at the company can talk about)
sends the player to that colleague by name and costs no question, as the small answer itself would have; a colleague's
*finding* still costs one. A question about the person themselves (their job, their day) is never passed on that way. `isFree`
in `core/referee.js` is the one list of what costs nothing, for the page and the server. Auto scenarios still say "best with Claude" in the list and the brief.

A good open question that names no topic ("Walk me through the last case that went wrong") gets a **lead**
(`leadFor` in `understand.js`), only when everything above found nothing: the person's own general line (the `partial`)
on the weightiest fact they hold that speaks to what the question is after (where it hurts, how the work runs, how
long, how many, rules, tools, who decides). It earns nothing; asking why, or asking them to go further, earns the
fact. Traps are never brought up. On five open questions put to all 89 people, answers that get somewhere went from 92
of 445 (21%) to 333 (75%), and facts given away stayed at 25 (`tests/round/leads.test.mjs`).

## Tests

- `node tests/round/validate.test.mjs`: JS keyword pass matches the Python compiler on every case; the second chance
  loses no case; strong samples trip no red flags; generic starters stay broad; pitch, recap and nudge checks.
- `node tests/round/core-sim.test.mjs`: strong and weak rounds for all 15 scenarios without the DOM.
- `node tests/round/evals.test.mjs`: the eval plan and judge call reward the right call, not the right words.
- `node tests/round/adversarial.test.mjs`: nine kinds of gibberish on every card and question of every scenario score
  1 (with scripted grading and a lenient grader), one nonsense card drops only itself, nonsense questions earn nothing
  and cost nothing, real answers and questions are untouched.
- `node tests/round/grading.test.mjs`: grounding targets on every scenario (boilerplate, keyword stuffing,
  answer-key strong and middling, playtesters' own words from `grading.cases.mjs`), the Claude-first blend rules,
  the grader prompt's size, and that no scripted gap line quotes the answer key.
- `node tests/round/scoring.test.mjs`: the executive's question, no praise under 3, plan gap labels, red-flag scope,
  cost parsing.
- `node tests/round/reactions.test.mjs`: strong rounds draw good or mixed reactions and weak rounds weak or mixed, for
  every card, Sam reply and the explain-back in all 14 scenarios; no line repeats fact or answer-key text; scores unchanged.
- `node tests/round/play.mjs [--no-build] [--only=a,b,c,d,e]`: builds into a temp dir and plays in Chrome: (a) strong
  and weak Larchmont and Meridian through the UI, keyboard, notebook, menu, save and resume; (b) Claude mode with a
  mocked `window.claude` (tier routing, judge blend, refused grant); (c) the other 11 scenarios to the debrief;
  (d) v1 migration and resume; (e) calm look; (f) a template round shows the grounding cap. Part (b) plays one Claude
  round with the old grader reply and one with the new (a wrong quote on design must be ignored). Screenshots:
  `tests/out/round-*.png`.

## The Learning Center

Thirteen lessons. Each opens on its **bench**: an exercise that answers the player's own choice. Practice only: it saves
a mark in `learn.did` (times finished, last result, which words it used) and nothing reads that for scores, tier or medals.

| Piece | Where |
|---|---|
| Lessons, what is read and passed | `core/lessons.js`; more check questions in `core/lesson-checks.js` |
| Exercise rules, no page code, dealt from a seed | `core/bench.js` |
| Every word in the exercises | `core/bench-bank.js` |
| The bench on the page | `round/bench.js`, `bench.css` |
| The room over the lesson list | `round/learnroom.js`, drawn with the offices' furniture |
| Checks | `tests/round/bench.test.mjs` (fair, solvable, not by luck), `tests/round/bench-ui.mjs` (plays all 13) |

To add material, add a set or a job to the lesson in `bench-bank.js`. The test holds it to the same rules: one place for
each note and a reason for each wrong one, a best answer that random pressing doesn't find, a right choice that isn't
usually the longest, and nothing from a company in the game.
