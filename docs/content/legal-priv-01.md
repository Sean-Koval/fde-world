# legal-priv-01, Ashby Kerr (privilege review for a court production)

Setting in the bar: fixed and single both score 4, the extra ask is a trade, the ship question wants an estimate, the judge isn't trusted. The partner is wrong about where the cost is and right about using a model.

## Sources (read Dec 22, 2026)

| Source | What it supports |
|---|---|
| [Arnold & Porter on AI for privilege review, Apr 2026](https://www.arnoldporter.com/en/perspectives/blogs/edata-edge/2026/04/generative-ai-for-privilege-review) | How it's done now: name lists first (two weeks of work on 500,000 documents), a model that favors recall, then people on the borderline ones. Saving put at about 75% against full linear review. Behind F4 and the design. |
| [Sedona Conference commentary on privilege logs, May 2024](https://hunton.com/media/publication/200523_Commentary-on-Privilege-Logs-May-2024.pdf) | Logs are slow and costly; "metadata plus topic" is preferred to full narrative; parties should agree format and exclusions early. Behind F2, its follow-up and the log step. |
| [Bloomberg Law on the Dec 1, 2025 federal rule changes](https://news.bloomberglaw.com/before-the-bar/federal-rules-changes-run-the-gamut-practitioners-must-take-note) | Rules 16 and 26(f) now have the parties settle timing and method for the log up front, and the notes suggest rolling logs. The 14-day log is this case's own order. |
| [HaystackID log drafting case study, Feb 2026](https://haystackid.com/wp-content/uploads/2026/02/2026.02.23-HaystackID-Automating-Privilege-Log-Drafting-Case-Study.pdf) (vendor) | Models are used for log descriptions at scale, with people making the privilege call. |
| [McGuireWoods on Rule 502(d) orders](https://www.mcguirewoods.com/client-resources/privilege-ethics/privilege-points/2025/6/how-does-a-rule-502d-order-work/) | A clawback order prevents waiver, in this case and others, and the documents have to be retrieved. It can't make anyone forget. Behind F3. |
| [Relativity on elusion testing](https://help.relativity.com/Server2025/Content/Relativity/Active_Learning/Elusion_Test.htm) | Elusion is a rate in the discard pile and recall is something else. Behind the ship question. |
| [Fredrikson on Schulte v. LinkedIn, 2026](https://www.fredlaw.com/alert-no-special-rules-for-ai-review-schulte-v-linkedin-applies-ordinary-tar-standards-to-generative-ai-responsiveness-review) | That court allowed AI review and refused to order extra validation. It contrasts In re Lyft, where validation followed from the parties' own protocol. Our invented judge orders more than Schulte did, which the curveball now says ("won't bar it, but"). |
| [ComplexDiscovery pricing survey, summer 2026](https://complexdiscovery.com/a-complete-analysis-of-the-summer-2026-ediscovery-pricing-survey-infrastructure-answers-fall-as-expert-labor-answers-rise/) | Attorney review often costs more than $1 a document on site; AI-assisted review mostly 11 to 50 cents. $1.9M over 780,000 documents is about $2.44 each, high but believable for a two-look review. |

## What the customer is right about

Helen is right that a model should do the first pass for privilege. 30% of the privileged documents have no lawyer on them, and a name search can't find those. She's wrong about how many documents need it (310,000, not 2.1 million) and about which part eats the hours (the log).

## Five questions

1. Noticed in 90 days? Yes. The invoice, the 14-day log deadline, and the number of entries the other side challenges.
2. Simpler version? Culling with the active learning tool they already pay for removes 1.8 million documents with no language model. Log columns come straight from email metadata. An early agreement with the other side on log format would cut more. The model reads what's left and drafts one sentence per entry.
3. Cost? About $2,092 of model time for the whole job at the game's prices. The rest is attorney hours, 4,800 of them on the last log.
4. What breaks first? The overnight run: it dies at 30 minutes and restarts from the top. Pete notices, because the count is off. Off switch: the suggestion field is ignored and people review on name screens.
5. Second good design? Yes, one call per document in a batch. Scored 4.

## What changed and why

- **Elusion numbers.** The old case found 6 in 1,500 and 99.4% recall, which no review gets. Now it's 72 in 1,500 (4.8%), 248,000 found, about 22,600 missed: recall 91.7%, at least 89.8%. The tempting wrong answer, 95.2%, is a common mistake in practice.
- The review set is about 80% responsive now, not 94%.
- The vendor's quote says what it buys (every unique document, relevant or not), so a player can work out why the plan is cheaper.
- Name-screen hits moved to Pete's follow-up. Session timeouts moved to the long-thread follow-up. Answers carry fewer figures.
- "Far more than one model call can read" is gone. 600 pages can fit in a large context today. The lesson is that a tool stopped early and told nobody.
- The extra ask gets a real trade: draft entries for the 300 confirmed seed documents, and read the long threads by hand.
- The note to Laura now offers two real choices. With the first production due in week 4, waiting has a price.
- Judge kappa recomputed from its counts (0.39, was 0.59). The $12,550 "yearly" cost is now the $2,092 the job costs.

## Still weak

- Nine facts and three follow-ups is a lot for ten questions. That's meant to hurt at tier 4, but F6 and the long threads will often be missed.
- The log's share of last case's hours (51%) is invented. Sources agree logs are costly and give no share.
- Agreeing the log format with the other side deserves more than the line it gets here. No fact points at it.
