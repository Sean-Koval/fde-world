# The content bar

What every company in the game has to clear. `ins-subro-01` (Granite Ridge) was written first and is the worked example:
read `scenarios/ins-subro-01.yaml` and `scenarios/floors/ins-subro-01.yaml` before you write anything.

The player is a strong engineer practising to be a forward deployed engineer at a frontier AI lab. The round should feel
like a week at a real customer: people with their own jobs and blind spots, a request that is partly right, facts that
have to be asked for, and a solution a senior FDE could defend in front of a customer who pushes back.

## 1. People

**Everyone sounds like someone.** Cover the name and you should still know who is talking. Give each contact two or three
habits (what they notice first, how they dodge, what they find funny, what they won't say) and keep to them. Vary length:
some people answer in six words. Not everybody is witty, and no two people at one company are witty in the same way.

**They answer what was asked, and stop.** A fact is said in 70 words at most, usually 25 to 45. Three figures in one
answer is a lot. If there is more, it goes in the `follow_up`, where a good second question finds it. People leave out
what they'd be embarrassed by, what they assume you know, and what isn't theirs. They round. They are sometimes a little
wrong, and somebody else or a screen in the room shows it.

**No narrator.** Nobody at a company talks in neat reversals ("The problem isn't X. It's Y."), closing aphorisms, or lists
of three. No "honestly", "pain point", "game-changer", "at the end of the day". No dashes as punctuation. Read it aloud.
If it could be a slide or a caption, rewrite it as something a tired person says across a desk.

**`text` and `say`.** `text` is the notebook's plain record, third person, no colour. `say` is what comes out of their
mouth. Same facts, same figures in both. Set both on every fact and trap, and on follow-ups.

**Lines that earn nothing** (`lines`, `asides`) are where character shows. They never hold a fact's number, name the
trap, or hint at the design. `asides` answer the five questions a good interviewer asks anyone: what have you tried, what
would make you say no, how does your team feel, who else should I meet, what worries you. Each should make the player
like, distrust or understand the person a bit more, and may point towards something worth asking about.

## 2. Discovery

- Everybody has about 25 small true answers (`knows`): a typical day, one case told as it happened, what they'd hate to
  lose, what success looks like. An open question from a player who has only read the brief should get something real.
- Each fact has 5 or 6 `sample_questions` in the words a real person would use, including one blunt and one clumsy one.
  They are how the scripted referee learns to recognise the question. Triggers are short noun phrases, distinct from every
  other trigger the same person has. Run the compiler with `-v` and fix every FAIL you caused.
- Partial answers show the person is holding something back, in a way that suits them. No figures.
- Facts plus follow-ups must fit the question budget (or 12, if the budget is smaller). Four follow-ups is about right.
- At least one fact should cut against the first story the player hears. Where two people disagree, both have a reason.

## 3. The case itself

**Check it against the world.** Every industry claim (a rule, a deadline, a rate, how a system is wired) is checked
against a current public source, listed for the company in `docs/content/<id>.md` with what it supports. Company names
and events stay invented. Where the game simplifies a rule, say so there. Fix anything a person from that industry would
wince at.

**The request is partly right.** Write down what the customer is right about. If the honest answer is mostly "yes, and
here is the order", the round should let the player say so.

**The solution has to survive a senior FDE.** For each reference solution, ask:
1. Would the customer notice the difference in 90 days, in a number they already track?
2. Is there a simpler version: a rule, a query, a form, a changed process? If that does most of the work, the key says so
   and the model does only what's left.
3. What does it cost to run, to review, and to own after we leave? Is the prize worth it?
4. What breaks first, who notices, and how fast can it be turned off?
5. Is there a second good design? If yes, the key accepts it.

**Shapes.** `answer_key.design.shape_fit` scores all five shapes from 1 to 4 (fixed, step, single, agent, assist) and
`shape_note` says why in two or three plain sentences. Give 4 to every shape a senior FDE could defend, 3 to one that is
more than the job needs, 2 or less to one that would hurt. An agent earns a 4 where the path can't be listed in advance,
its tools only read (or write to a draft), and its work can be checked. It isn't a wrong answer by nature.

**The answer is not always no.** Across the 25 companies: some extra asks are worth taking (`scope_push.take_it`), some
ship questions are a yes, some judges can gate, some sponsors are right and it's the floor that has it wrong. Your
company's settings are in the table below. The case has to earn its answer: change the numbers until it does.

## 4. Later steps

- **Extra ask:** a real person's reason for asking. `good_hold` (or `good_yes`) sounds like something you'd say to their
  face, with this case's reason in it. Weak answers are things a decent engineer might actually say.
- **Curveballs:** news that changes the plan, from someone with a stake in it. The tempting fixes are really tempting.
- **Bad news / access note:** two options with a cost each, and a decision with a date. No blame.
- **Executive:** one question they'd really ask, in their words. `executive_explanation` answers it in 45 to 90 plain
  words, with one number, no product talk, and says what people still do.
- **Ship question:** one number trap that suits this case. Recompute every statistic. Wrong options are what a smart,
  hurried person would say. Options stay about the same length.
- **Judge:** `judge_calibration` figures and `judge_verdict` agree with each other and with the setting in the table.
  Verdicts start with the words the game reads: "Trusted to gate", "Usable with", "Fine for", "Not trusted".

## 5. The office

`scenarios/floors/<id>.yaml`, in the format of `/mnt/project-files/fde-game/rebuild/FLOORS.md`. Things that would really be
on that desk or wall, with the small oddities of a real workplace. At least two `fact` (important or bonus facts only),
two `clue` (critical facts or traps, none of their numbers), one or two `counter` (against something a person says), one
`color`. One `shadow`: a few minutes beside somebody working, where the player sees the work itself.

## 6. Done means

1. `python3 tools/compile_scenarios.py --check -v` has no FAIL, CURVE or EXEC line for your company that you could fix.
2. `node tests/round/content.test.mjs <id>` passes.
3. The round tests in `node tests/run_all.mjs --node-only --only=<name>` pass (scope, shape, evals, badnews, access,
   scoring, grading, parts, adversarial, delivery, curve-from, metric).
4. You played it: wrote 15 questions a stranger would ask, read the answers aloud, fixed what sounded wrong.
5. `docs/content/<id>.md` lists sources, what changed and why, and what's still weak.

## Settings by company

"Right" is what the customer is right about. Trap and judge settings are what the finished case should support.

| Company | Shapes that score 4 | Extra ask | Ship answer | Judge | Who is wrong, and other notes |
|---|---|---|---|---|---|
| ins-claims-00 | fixed | hold | not yet | not trusted | Sponsor (sample round, keep its story) |
| fs-onboard-01 | fixed | trade | not yet | not trusted | Nobody; the ask is a banned fix |
| hc-refill-01 | fixed | hold | no | usable with a spot-check | Nobody; a protocol already exists, so rules do most of the refill work |
| legal-nda-01 | fixed, assist | hold | **yes** | labels first | Nobody; **the ask is right** |
| fs-dispute-01 | step | hold | **yes** (a cheaper model that does as well) | usable with | Sponsor, about fraud |
| hc-priorauth-01 | fixed, step | hold | **yes** (rules plus model) | not trusted | Sponsor. **Trap: old decisions are stale labels** (criteria changed mid-year, some denials were overturned on appeal) |
| ins-subro-01 | fixed, single | **take** | **yes** | not trusted | Sponsor, about letters |
| fs-wealth-01 | fixed, assist | hold | **yes** | usable with | **Someone on the floor is wrong, the sponsor is right** |
| ins-uw-01 | fixed | **take** (tell the broker "we have it, answer by X": a template, no model) | yes, for part of it | **can gate** | **Ask is right. A senior underwriter is wrong, not the CUO** |
| legal-priv-01 | fixed, single | trade | an estimate, not yes or no | not trusted | Partner, about where cost is; **the request to use a model is right** |
| fs-ap-01 | fixed | trade | no | can gate | Nobody; a tolerance rule does most of the work |
| hc-revcycle-01 | step | trade | can't tell | not trusted; **a code check does the job better** | Nobody. **Trap: copied-forward notes** (old text in today's note reads as today's evidence) |
| ins-service-01 | fixed | hold | no | usable with | Nobody |
| gov-records-01 | step, fixed | trade | no | not trusted | Administrator |
| hc-trials-01 | fixed, single | **take** ("say why each patient was left out") | no | usable with | Sponsor. **Trap: patients who opted out of research contact are in a separate registry the chart feed doesn't carry** |
| rt-returns-01 | fixed | trade | **yes** | usable with | Nobody; **rules pay most refunds at the scan, no model** |
| rt-catalog-01 | fixed, single | hold | yes, for most of it | **can gate** (title suggestions) | Sponsor, but **the ask is mostly right** |
| lg-customs-01 | step, fixed | **take** ("show me the last time we classified this part") | no | not trusted | Sponsor. **Trap: the filing history carries codes customs has since questioned**, so copying it copies the error |
| lg-dispatch-01 | fixed | trade | yes, with a smaller claim | **can gate** | **The dock or terminal side is wrong, Brenda is right** |
| en-outage-01 | fixed | hold | no | **can gate** (tone only) | Nobody; **mostly templates and outage data, very little model** |
| en-field-01 | fixed, single | trade | no | labels first | Sponsor |
| tc-netops-01 | step, **agent** (reads everything, touches nothing) | hold | not yet | usable with | Sponsor |
| tc-billing-01 | fixed | hold | yes, with a smaller claim | usable with | Nobody; **a notice before the price changes beats a better chat** |
| ed-advising-01 | step, **agent** (reads and drafts only) | trade | yes, for part of it | not trusted | Sponsor |
| ed-grading-01 | assist (fixed is second) | hold | no | labels first | Sponsor |
