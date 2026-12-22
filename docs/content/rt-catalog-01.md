# rt-catalog-01, Bramblecart: supplier listing cleanup

## Sources

| What it supports | Source |
|---|---|
| Category first, then that category's attributes, in two steps; a taxonomy of 10,000 categories; 30 million predictions a day; merchants accept 85% of predicted categories | https://shopify.engineering/blogs/engineering/evolution-product-classification |
| A marketplace filled attributes with a model from titles, descriptions and photos: coverage in target categories went from 31% to 91%, with rules checking each answer and a run that stops if a labeled sample drifts | https://www.zenml.io/llmops-database/llm-powered-product-attribute-extraction-from-unstructured-marketplace-data.md |
| Filters depend on cleaned-up supplier data, missing filters make shoppers leave, and 52% of sites don't clean what vendors send | https://baymard.com/blog/have-filters-for-list-item-info |
| A large marketplace rewrites seller titles with AI and gives brand owners 14 days to review. Behind S2 and the title suggestions | https://ppc.land/amazon-forces-14-day-review-window-on-ai-rewritten-product-titles/ |
| Padded crib bumpers and inclined infant sleepers are banned whatever their age | https://www.cpsc.gov/Business--Manufacturing/Business-Education/Business-Guidance/Safe-Sleep-for-Babies-Act-Business-Guidance |
| Retailers may only sell cribs that meet the 2011 standard, which ended drop-side cribs | https://www.cpsc.gov/Newsroom/News-Releases/2011/Safer-Cribs-for-Babies-Available-Starting-TodayRetailers-required-to-sell-only-cribs-that-meet-CPSCs-new-crib-standards |
| Selling a recalled product is illegal, and cribs are often found for resale | https://www.cpsc.gov/Business--Manufacturing/Business-Education/ResaleThrift-Stores-Information-Center/Stop-Online-Sale-of-Recalled-Products |
| Products for children 12 or younger need a certificate based on third-party tests, issued by the maker or importer | https://www.cpsc.gov/Business--Manufacturing/Testing-Certification/Childrens-Product-Certificate/ |
| "Non-toxic" needs evidence | FTC, 16 CFR 260.10: https://www.law.cornell.edu/cfr/text/16/260.10 |

Corrected: the old text called infant sleep positioners and small magnets "banned outright". Positioners aren't on the
ban above and magnets have a safety standard, so F2 now names bumpers and inclined sleepers.

Simplified: how far a marketplace is responsible for what others sell on it is still argued in law. Here the regulator
simply writes to the marketplace. Tracking labels are taken from general knowledge, not from a page above.

## What the customer is right about

Most of it. Fix every listing, fill the attributes, find the right category, publish without a person on each one. Twelve
people can't read 54,000 changes a day. Celeste is wrong only about which part brings shoppers back.

## The five questions

1. **Noticed in 90 days?** Filter coverage moves in the first month. Sales from filtered searches are compared with a tenth
   of listings held back, because the 2.4 times figure may only show that careful sellers sell more.
2. **Simpler version?** Two rules come first: a diff that keeps price and stock away from the model, and Hugo's parser
   sending suppliers their own errors. Neither can read a category out of a description, so the model still has a job.
3. **Cost?** About $1,820 a month, plus about $2,900 once for the live catalog. People are the limit: about 600 listings a
   day, near 1% of content changes.
4. **What breaks first?** Look-alike categories, where a child's item in an adult category changes the law. They are scored
   apart and go to a person. Staging means the last good listing stays up if anything stops.
5. **Second good design?** One structured call per listing in a batch, with the same rules around it. Scored 4. Code has to
   narrow 5,600 categories to a few first and put their fields in the prompt, or the answer can't be held to allowed values.

## What changed and why

- The ship question is an average that hides two groups. Yes for ordinary categories, a person for look-alikes.
- The judge can gate title suggestions (2 of 60 bad ones passed; kappa from the counts is 0.90), because the seller still
  has to accept each one.
- Celeste now has the search report and waves it away, which is a more likely way to be wrong than not having it.
- 2.4 times moved to a follow-up with the reason to doubt it.
- New: Hugo's bounce-back is written and switched off; the review queue has a ceiling; suppliers' errors are concentrated.
- The corrections log is 120,000 since March (40 weeks at 3,000).
- The extra ask still waits. The interns' lost summer gives the reason in Celeste's own story.

## Second read: the hostile engineer

- **"Your review queue doesn't fit."** Look-alikes are 600 of the 2,000 labeled listings. If that were the real mix, sending
  them to a specialist would be about 16,000 listings a day for people who can read 600. That objection won. The set is now
  described as picked for hard ones, and the ship question says about 350 new look-alikes arrive a day. Once a category is
  settled and locked, later edits to that listing don't come back.
- **One call or two?** A single call is as good as the fixed workflow, and both stay at 4. The fixed workflow isn't marked down
  to 3, for three reasons. The fields and allowed values depend on the category, so category first is the natural order, and it's
  what the first source above does at 30 million predictions a day. The category is what gets scored, held and sent to a
  specialist. And one call with a diff, rules, staging and a queue around it is a set of named steps, so a 3 would mark down
  the name a player picked and not the design.
- The cost line covers both prompts for a listing, so the bill is about the same either way.
- The trap was one a regular player would guess. It now also has a certificate number the supplier types, the same one on 400
  products, so "copy it from the supplier" isn't enough.
- Both split answers in the ship question say yes to ordinary categories. The wrong one thinks more labels will lift 90%.
- Ravi and Joanna are plain now, he's patient and she's brisk. Celeste and Hugo lost some jokes.

## Still weak

- The first slice leaves out children's items, so the riskiest group isn't proved until later.
- 61% as the baseline can't be derived from the 18% and 31% alone, since they overlap and it is weighted by sales.
- The price sheet is the game's, so the bill is for practice and not a forecast.
