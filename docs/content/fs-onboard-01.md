# Larchmont Community Credit Union (fs-onboard-01)

Not for players: this page holds the answer. This is the first engagement and the guided one, so the story and the numbers stayed.

## Sources

| Source | What it supports |
|---|---|
| [31 CFR 1020.220, customer identification](https://www.law.cornell.edu/cfr/text/31/1020.220) | A bank or credit union needs risk-based steps to form a reasonable belief that it knows who the customer is, and a record of the documents and methods used. **It doesn't say a person has to decide.** The game used to say the regulation forbids automatic approval, and that was wrong. |
| [Harris Poll for the credit union press, abandoned applications](https://www.cuinsight.com/press-release/only-1-in-10-americans-who-abandon-an-online-financial-application-return-to-the-same-institution-harris-poll-finds/) | 42% of people who abandoned left when asked to upload identity documents, 22% while waiting for a decision, and only 10% came back. Supports a stall at the document, not at the decision. |

Larchmont's own figures (41%, 6 days, 30%, 55%) are invented.

## What the customer is right about

It is too slow, and speed is worth members. The aim is off: people are lost before anybody decides anything.

## The five questions

1. **Would they notice in 90 days?** Yes. Applications lost over a document is a weekly count Renee can already see.
2. **Is there a simpler version?** Partly. Nine in ten emails say one of four things, so templates and rules do most of the work, and the
   model only reads the document. The holdout and the ship question both test whether the model beats the rules at all.
3. **What does it cost?** About $95 a month, and nothing for staff to review once the check has earned its place.
4. **What breaks first?** Wrong flags on good documents. Staff see them in the shadow run, before a member does.
5. **A second good design?** A bounded agent step works and is more than the job needs. A drafting helper for staff isn't there at midnight.

## The strongest objections, and the answers

- **"Your rules check already catches 84%. Why is there a model at all?"** This one won against the old ship question, which called it "today's" check: if Larchmont had that today, nobody would be waiting six days. It is now the check the player's team builds with in-house OCR during the vendor review. The answer adds that messages can start on it. The model has to earn the other 16%, and the ship question shows it hasn't yet.
- **"People who give up over a pay stub were never going to join."** Some weren't, which is why the target is half and why there is a holdout. In the public poll above 42% of people who gave up did so at the document request.
- **"Tell them at the upload screen with required fields."** Yes for expiry and document type. It can't tell that a photo is unreadable or that a name doesn't match.

## What changed


- Automatic approval is now blocked by Larchmont's policy and a written promise to its examiners, not by law. It can be reopened after the next exam.
- Renee and Tom were rewritten, and what they say now lives in the YAML. The override keeps keywords, checks and samples.
- New to dig for: what the emails to members actually say.
- The judge's kappa was 0.66. From its own counts it is 0.52.

## Still weak

- The go-live text (another owner's) still says once that the rules don't allow automatic approval.
