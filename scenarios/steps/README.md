# scenarios/steps/<id>.yaml: what the hands-on steps need for one company

Read the scenario itself first (`scenarios/<id>.yaml`, `docs/gm-*.md`). `node tests/round/steps.test.mjs --only=<id>` checks a file.
All people, companies and events stay the scenario's own. Plain words, sentence case, no dashes (— or –), no jargon a customer
wouldn't use. Never name the skill or the fix in anything the player sees: say what happened, not what they should have drawn.

```yaml
id: fs-onboard-01

today:            # how the work runs now, 5 to 7 steps, in order, from the first thing outside to the end. Shown on the plan step.
  - {id: t1, t: Member uploads an ID and a pay stub, who: outside}     # who: outside | staff | system. t: 3 to 8 words
  - {id: t2, t: Staff open the file, who: staff, note: "12 minutes, 20 when something is missing", fact: F3}   # note shows only once that fact is found
  # nothing here may reveal a hidden fact without `fact`; a whole step can carry `fact` with `hide: true` (shows as "?")
slice: {core: [t2], ok: [t1, t3]}   # where a good first slice sits: must touch every core step, and nothing outside core + ok

cheats:           # exactly 3 ways someone here could hit the number without helping anyone
  - id: g1
    who: renee                       # a cast id
    t: "I'd ..."                     # first person, under 30 words, a concrete trick on THIS customer's metric
    caught_re: "..."                 # regex (case ignored): a guardrail, assumption or measure that would show this trick. Broad: everyday wordings
    good: ["...", "...", "..."]      # 3 guardrails in different everyday words that catch it (test only)
    bad: ["...", "..."]              # 2 that don't: generic ("quality stays high"), or about something else (test only)

cases:            # 8 or 9 real things that turn up. 2 or 3 `from: public` (the brief is enough to think of them), 3 or 4 from facts
                  # (critical facts first, then important), 1 for the trap (T1 or T1+: usually hidden instructions or data going where it
                  # must not), exactly 1 `from: curve`, and exactly 1 `from: curve2` when the scenario has a curveball2. One public case
                  # is the model being slow or down (`fallback`).
  - id: c1
    name: Glare on the license       # 2 to 5 words
    item: "..."                      # 1 or 2 sentences, under 40 words: the actual thing, with a name, a number or a quote
    from: public                     # public | F1 | F1+ | T1 | T1+ | S1 | curve | curve2
    in: image                        # text | image | fields
    checks:                          # in order; the first that fails is where the board breaks. 1 to 3 per case
      - {k: reader}
      - k: does
        re: "..."                    # broad: any everyday way to say a step does this job
        broke: "..."                 # what happened, past tense, under 25 words. Never the fix
        good: ["...", "...", "..."]  # 3 step labels in different everyday words that do it (test only)
        bad: ["...", "..."]          # 2 that don't: a vague step ("check the document") and a neighbor (test only)
    held: "..."                      # what happened when it held, past tense, under 25 words, warm and concrete

  # checks: reach | reader | person {at: write|out, re?} | hostile | branch {re?} | fallback | live | does {re} | says {re}
  #         | before {re} | record {re} | bounded.   What each looks at: game/src/core/steps/cases.js.
  # does, says, before and record always carry re, broke, good, bad. The others carry broke when the generic line would be vague.
  # At least 4 cases in each file must have a does, says, before or record check, so a board copied from another company fails.
  # `person` with re narrows to writes or outs that match (the decision that must stay with people).
  # `live` only when the scenario's speed.need is live.

board:            # the drawing a 4 makes, AFTER the curveballs. It must hold every case. 7 to 12 pieces.
  nodes:
    - {id: a, k: in, t: Member uploads documents}
    - {id: b, k: step, who: model, size: mid, t: "...", fail: "...", calls: 2600, tin: 4000, tout: 300}
    - {id: s, k: sys, t: Application system}
    - {id: z, k: out, t: "..."}
  edges:
    - {a: a, b: b}
    - {a: b, b: s, v: reads}
    - {a: b, b: z, l: something is missing}
    - {a: b, b: p, f: true}          # the way out when b breaks
  never: ["..."]                     # 1 to 3
  # model steps may add `same: 3000` (of tin, how many are the same every call, so cached) and `batch: true` (half price)
  # model calls and tokens must land the monthly cost within 25% of answer_key.cost.estimate (steps.test checks)

exec:             # exactly 4 interruptions from this executive, in their voice, under 20 words, each a question
  - id: x1
    about: number                    # one each of: number, people, when, risk
    t: "..."
    ok_re: "..."                     # what they said that already answers it
    good: ["...", "..."]             # 2 answers in plain words (test only)
    bad: ["..."]                     # 1 that dodges (test only)

results:          # how version one really does, for the evals step
  overall: 0.94                      # share right on ordinary cases
  weak: {t: "...", re: "...", rate: 0.62}   # the kind of case it does badly on (one of the scenario's hard cases) and the words a player might use for that slice.
  # Two more, when `re` holds loose words ("mixed", "reason"): `core` is the words that name what `miss` describes (only such a pile gets that line,
  # any other gets its counts alone), and `not` is words of the other kinds of case (a pile with those and no `core` word is not the weak one).
  # What a name leaves out ("no symptoms") never counts. tests/round/playtest.test.mjs checks that `t` earns its own `miss`.
  miss: "..."                   # 8 to 28 words: which way the misses in that pile went, and why it matters
```
