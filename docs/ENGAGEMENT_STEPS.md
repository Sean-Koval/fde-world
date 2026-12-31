# The steps of an engagement, and what you do in each

Every step has one real skill, something to do with your hands, and words where words are the skill. This page is the plan
and the contract: `R.work` is what the steps save, `core/steps/*` is the logic with no DOM, `round/steps/*` is the screens.
The board has its own page: `DESIGN_BOARD.md`. Per-company content lives in `scenarios/steps/<id>.yaml` (format below).

## What each step was, and what it becomes

Played on cc00938 in Larchmont (tier 2), Harborview (tier 3) and Tessellate (tier 5).

| Step | The real skill | Dull or guessable before | Now |
|---|---|---|---|
| Brief | Hear a request without taking it as the answer | A page to read, then a button | Mark the lines you'd check, and leave a first hunch. Both come back later |
| Discovery | Ask one good question at a time | (the Interiors thread owns the room) | What people said becomes the evidence you sort |
| Problem | Tell what is known from what is believed, then frame it | Ten text boxes. "Two guardrails" was worth full marks whatever they said | Deal the evidence into solid, unchecked and beside the point. Pin up to three to the statement. Then play the person who games your number, and see who gets past your guardrails |
| Plan | Cut the work up, ship something small that reaches a person | Five text boxes and a board that was only a picture of them | Cards you size, order and move. Two people have two weeks: the first slice has room for ten days of work. Mark where the slice starts and ends on their real workflow |
| The surprise | Re-plan what is on the board, not from scratch | Retype the boxes | Stamp the cards it stops, move them, and watch the first result date move |
| An extra ask | Hold or trade scope, kindly | A letter with a text box | Their card lands on your slice. Leave it, trade something out or move it, and say why |
| Design | Draw a system, say who decides and what fails | A radio button of five shapes and five text boxes. "Read only" anywhere earned safety | A whiteboard with the customer beside it. The shape is what you drew, never a pick. Run real cases through it and watch where they break |
| The second requirement | See what a change breaks | Retype the boxes | It lands on the board as new cases to survive |
| Evals | Choose what to test and what number is enough | One text box, scored on vocabulary | Spend labeling hours on slices, say who labels and what checks the grader, set the bar, then get the results back and make the call |
| Sam's review | Defend a choice | Two text boxes under a table | Sam points at a piece of your board. Answer, or go and change it |
| Bad news | Say it plainly, with a way forward | A text box | They write back about what you left out, once |
| Executive | Short, plain, their question first | One text box of 120 words | 120 words for the whole meeting. They interrupt |
| Debrief | See what your own choices did | Pages of text | Launch week: every case hits your board, including the ones you never heard about. Then your round, decision by decision |

## How each step plays now

- **Problem.** The card opens a part at a time: statement, number, cheats, scope. The first full sort counts for 70% of the
  evidence score, so moving cards after Sam's count helps a little and not fully. Sam says how many are in the wrong pile,
  never which.
- **Plan.** After the player stamps cards, the customer says whether they stopped too much or too little, never which card.
- **Design.** Cases stay face down until the first run, except in a guided round. Three dry runs. A case that breaks says
  where and why in the customer's words.
- **Evals.** The pile that finds the weak spot also says how the misses went (`results.miss` in the scenario's steps file),
  because a miss one way can cost far more than a miss the other way.
  Each pile then has a switch: it goes live, or a person keeps it (`slice.out`). A call to ship or to label more is read on the piles
  that would go live, a call to hold on the whole set (`supports`), so ship, more and hold can each be right. Labeling more is done, not
  only said: ten more hours, once, on one pile (`moreResults`, `evals.extra`). `slice.ex` is the real case a pile has as its example.
- **Sam's review.** One question about a piece on the player's board and one about their test set or the call, in their own words
  (`core/samq.js`). Words that say nothing are never read back. What a question points at is worked out from its text (`probeAt`).
- **The meeting.** The executive answers what was said before asking on, asks again once when an answer goes round the question, and
  leaves with the player's own number or without it (`core/steps/talk.js`). None of it feeds a score.
- **Bad news.** One follow-up about what the note left out, worded three ways (`SLIP` in `core/steps/meeting.js`).
- **While a document covers the room** the world draws a few times a second (`world:hush`), so the board stays smooth.
- **On a phone** arrow words with no clear spot become a number, with a key under the board.


## Saying what to do next

Every step from the problem card to Sam's review follows the same few rules (`steps/ui.js`):

- One plain line under the title says what the step is for. Numbered headings give the order. A line from an earlier card
  (`carry`) stays in view where this step builds on it.
- `nextUp(C, parts)` draws one mark per part beside Lock, and the next empty part as a link to it. It says whether a part is
  filled, never how good it is, so it can't give anything away. Lock turns gold once nothing is empty.
- `lockAsIs(C, parts)` names empty parts once. A second press locks the card as it is, because leaving a part out is the
  player's choice. A press never spends a try or a run on an empty card.
- News, a surprise or a result shows where the player acts on it: the re-plan panel over the plan, the last run over the
  board. A letter closes onto it, and a reaction waits until the letter is gone.

## Rules for every step

- Nothing gives the answer away: no color, order, count or default. Choices start empty. Orders are shuffled per round.
- The player's own words stay the player's. A field is filled from the board only with what they drew or typed.
- A copied or lazy board scores low: cases ask for things only this customer needs.
- Saved at every change. A round saved before this page opens as before; missing parts start empty.
- Everything works by mouse, touch and keyboard, in the calm look and with reduced motion.

## R.work

Plain JSON, saved in the round, uploaded with it (`core/board.js` roundBody, `server/lib/rounds.mjs` CARD_KEYS). Every part
may be missing. `core/steps/work.js` has `workOf(R)` (fills blanks) and `cleanWork(w)` (for anything from outside).

```
R.work = {
  v: 1,
  brief:    { flags: ['ask', 'n0', ...], hunch: 'text' },
  evidence: { bins: { <card id>: 'solid' | 'unchecked' | 'beside' }, pins: [<card id>, up to 3], ms },
  metric:   { cheat: 'how the player would game it', caught0: [ids caught on the first try] , caught: [ids], tries: 0..2 },
  plan:     { size: [1|3|5|null per part], wait: ['' | person id | 'part:<k>' per part], from, to (ids in steps.today),
              hit: [part numbers the player stamped as stopped], move: { ask: 'later' | 'trade' | 'in', out: k | null } },
  board:    see DESIGN_BOARD.md,
  runs:     [{ at, board: 'short hash', cases: [{ id, ok, at }] }]   (dry runs, up to three),
  claims:   { <case id>: { at: <piece id> } },
  evals:    { slices: [{ t, n, out?: true, ex?: <case id> }], extra?: <pile index>, from: 'who labels, from where', grader: 'rules' | 'people' | 'model' | null, check: n, checkWho: 'text',
              read: 'score' | 'low' | null, reps: n, bar: { t, pct }, after: 'text', result: {...}, call: 'ship' | 'hold' | 'more' | null, why },
  exec:     { turns: [{ ask, say }], nods?: ['text'], bye?: 'text' },
  bad:      { ask, say },
  fix:      'the card the player would fix first'
}
```

The old text fields (`R.problem`, `R.plan`, `R.design`, `R.exec`) stay the record a reader sees. The steps write them:
`syncDesign(R)` puts the board and the eval plan into `R.design` as sentences.

## For the grader

`core/steps/score.js` turns the choices into evidence next to the text. It never reads prose for quality; `core/scoring.js` does that.

```
stepScores(sc, R) -> { problem, plan, design, evals, exec }
  each null (the player did not use that step's hands-on part, for example an old save) or
  { score: 1..4, w: share of the card it should carry, parts: [[label, 0..1]], gap: 'one plain sentence', facts: {...} }
stepNotes(sc, R) -> a short plain-text summary for the model grader's prompt
```

`scoring.js` blends each: `out[k] = (1 - w) * text + w * hands`. The debrief uses `parts` and `gap`.
Words that say nothing are taken off the pieces first (`core/steps/sensework.js`), and `hands` counts only for the share of
the card's words that say something, so good clicks can't carry a card of "asdf".

## scenarios/steps/<id>.yaml

See `scenarios/steps/README.md`.

## What the go-live step reads

Go-live (core/golive.js, owned by the Codex agent) runs the player's design for eight weeks after the executive says yes.
It can lean on these, all pure functions with no DOM:

- `R.design.*` and `R.problem.*`, `R.plan.*`, `R.exec` are still plain sentences. The board and the eval set are written into
  `R.design` by `syncDesign`, so levers that read text keep working.
- `launchWeek(sc, R)` in `core/steps/replay.js`: every real case at that company in the order it turns up, known or not, with
  `{ day, id, name, item, ok, at, path, line, heard, src }`. `ok` is whether the player's own board held, `at` the piece it
  broke on, `line` what happened, and `src` who would have told them. A lever can point at a case id instead of a word list.
- `planLoad(R, w)`: days of work in the first slice, how many weeks late it runs, and what it waits on.
- `results(sc, R, w.evals)` and `supports(e, res)`: what their eval set showed and whether their ship call followed from it.
- `mountBoard(el, { board, readOnly: true })`, then `.play(result)` or `.point(id)`, draws their board and walks a case over it.

## Moving through the go-live weeks

The weeks stop only where the player has something to decide (`round/golive.js`). There is one press to start, one for each decision and
one to leave. A choice goes straight on to the next decision, or to the ending. That screen opens with what came of the choice and what
went on since (`since`), read off the run itself, so a round opened again shows the same. `Show choices` is offered only while some
choices are out of sight. Don't add a press that only moves time along: put the news on the next stop instead.

A round keeps the rules it started with (`RULES` and `rulesOf` in `core/golive.js`). Under today's rules a board whose steps say nothing
("asdf") has nothing to launch. A round saved in between two stops under the older screen opens at the decision that was waiting.

## Choosing in the go-live weeks

Every incident offers the same four kinds of move (stop everything, a person looks at each, carry on and fix it later, set one group
aside), and every offer to grow has three (all, part, wait). Which one fits comes from two places:

- `core/golive-facts.js`: for each of the 224 incidents and 50 offers, what is true about it. `say` is what the person tells you before
  you choose and carries the facts. `why` is the fact that decided it, said afterwards.
- the player's own board: with a person between the failing step and anything that leaves, a full stop becomes an overreaction and a
  second reader adds nothing (`guard` and `situation` in `core/golive.js`).

Nothing about the button gives it away. Opening words are dealt out per incident and shared by all the moves, and the page never marks
the fitting one before the choice. The numbers follow: the fitting move is never behind another one. `tests/round/golive-choices.test.mjs`
plays all of it on five kinds of board and fails when one habit (a word, the length, a position, one kind of move) wins more than about
a third of the decisions, or when a new incident has no facts of its own.

## A board with no model

A person or plain rules can be the right answer. `shownOn(R, sc).plain` is true for such a board. The design card then leaves out
the two things that need a model (steering it with hidden text, and what it costs), Sam doesn't ask about either, and the grader is
told so. What is still asked: what the rules may never do alone, how it breaks, how fast it has to be, and every must-have that
isn't about a model.

## What is saved while you type

Everything half written lives on the round: `R.draft` (a question), `w.exec.draft` (the meeting), `w.bad.draft` and `w.bad.ask`
(the note about a slip, and the executive's question back). `tests/round/playtest-ui.mjs` reloads the page in the middle of each.

The debrief shows what the board held; living with it week by week belongs to go-live.
