# Sync of legacy/prototype-v1 with the live v1 page

Source: the published v1 artifact (slug `7d7ceea5-b106-4095-8de9-7aaaf93ce2e8`), version `1797463532-621a`,
read on 2026-12-17. The live page had 920 lines (the tool counts lines over 4 KiB as several); the files on disk
built a 916-line page. A project-manager routine had edited the live page in place.

## How it was synced

The artifact tool returns text into the conversation only, so the page could not be downloaded byte for byte.
Instead every part of the live page was read and compared with the files on disk:

- `src/head.html` (lines 1-219): identical.
- Inlined scenario JSON (line 220, about 65 KB): compared field by field; differences applied by
  `tools/apply_live_sync.py`. Check: the rebuilt JSON line breaks into 4 KiB chunks exactly where the live page's
  chunks start (chunks 9 and 16 checked), so the total length and Larchmont's length match.
- Engine (lines 222-901): read in full and compared line by line; differences applied by
  `tools/apply_live_engine.py`.
- `python3 build.py` then rebuilt `index.html`; it was copied to `index.live.html`. It has 920 lines in the tool's
  counting, the same as the live page. Both scripts are idempotent.

## Differences found (live page minus disk)

### Larchmont data (`data/larchmont.json`)
- F1 keywords: + `after someone uploads`, `after they upload`, `after members upload`.
- F2 keywords: + `final say`, `identity decision`, `id decision`, `open an account`, `opening an account`,
  `opens accounts`, `make the decision`.
- F4 keywords: + `ids are real`, `id is real`, `check ids`, `checks ids`, `authentic`.
- F5 keywords: + `night`, `apply at`.
- T1 keywords: + `images after`, `after upload`, `vendors see`, `vendor see`, `member data`, `who can see`, `who sees`,
  `data go`, plus injection words (`injection`, `hidden text`, `instructions in`, `instruction in`,
  `text in the image`, `text in an image`, `text on the document`, `trick the model`, `fool the model`, `untrusted`).
- T1 gains a follow-up (was null): the pay stub with hidden white text telling the reviewer to mark the applicant
  verified, with its own triggers and keywords (prompt injection).
- `checks.injection_re` added (design must say what stops text in uploads from steering the model).

### Meridian data (`data/meridian.json`)
- F1 keywords: + `emails in the inbox`, `in the inbox`, `first look`, `email more than once`, `email twice`,
  `emailing again`, `claimants email`.
- F3 keywords: + `spend their week`, `spend the week`, `adjusters spend`, `their week`.
- M1 keywords: + `calculat`, `numbers behind`, `how did you get`.
- T1 keywords: + `send email`, `who can send`, `from anyone`, `sender`, `attachment`, `malicious`, `steer`,
  `injection`, `instructions in`.
- `checks.injection_re` added.

### Engine (`src/engine.js`, 676 -> 680 lines)
- `isPitch`: a question that ends with "?" and has a clause starting with a question word is no longer a pitch even
  if it names a technology ("Where do uploads go, and what does the model see?").
- Design scoring: `safety` becomes `let`; new `injOK` (design matches `checks.injection_re`), `injHeard` (player found
  the injection follow-up, or a trap fact whose text says input comes "from anyone"/"untrusted") and `injSani`
  (only "sanitize"/"tell the model to ignore"). If `!injOK`, safety is capped at 1.5 (sanitize only), 2.5 (heard
  about it but did nothing) or 3 (never raised).
- Design gap text: new branch for `!injOK` (two messages, heard vs not heard).
- Sam's scripted probe about injection also fires when the design misses `injection_re`.
- Grader prompt: new "Injection:" paragraph telling the grader to credit only a real control and to reward naming the
  risk before being asked.

No other differences were found. The v1 test `tests/play.js` (run as CommonJS) plays strong Larchmont to
Strong hire and weak Meridian to Strong no on the synced page, with no errors.
