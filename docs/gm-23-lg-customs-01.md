# 23. Ostrander Customs Brokerage, tariff classification

Written by `tools/make_docs.py` from the scenario. Every answer is in here.

`lg-customs-01` · tier 4 · Anthropic · logistics · subskills DC1, DC2, DC3, DC4, SD1, SD3, SD4, SD5, EV1, EV2, EV3, CL1, CL3

**They ask for:** Use Claude to read commercial invoices and packing lists, assign the tariff codes and file the entries automatically.

## The people

### Gwen Halloran, Chief Operating Officer

Runs operations and the client relationships. Orders the weekend pizza herself and is sick of it.

- **Wants:** no more weekend overtime; keep the big importers
- **Talks:** Fast. Asks herself questions and answers them. Calls every client by what they import, never by name.
- **Holds:** M1, F6
- **Believes, wrongly:** M1
- **Opens with:** Sit, sit. Did we lose another Saturday? We did. Is it the third in a row? It is. So I'm very glad you're here.
- **Asked something broad:** Are we good at this? We're very good. Are we quick enough? Ask the patio furniture people, they'll tell you, they tell me every day around four.
- **Asked about someone else's area:** Is that me? No. I sign the pizza receipts. Somebody here does know.
- **If pitched a solution:** Codes and filing, done, while my people sleep? Do I want that? I'd sell my car for that.

### Rafael Quintero, Licensed Customs Broker and Compliance Manager

Holds one of the brokerage's licenses and approves work filed under it. Courteous and conscientious. Has sat through customs audits, and doesn't spare himself.

- **Wants:** no penalty notice with the brokerage's name on it; a record that explains every code
- **Talks:** Formal and plain, full sentences, no contractions. Admits what he doesn't know.
- **Holds:** F2, F5
- **Opens with:** Good to meet you. I hold one of the three broker's licenses here, and I approve much of what the team classifies.
- **Asked something broad:** We tell customs what the goods are, and the duty follows from that. Most of my day is reading other people's reasons and checking them.
- **Asked about someone else's area:** That is not my work. I would rather you heard it from the person who does it.
- **If pitched a solution:** Filed automatically. Then who signed it? I would need to know that before anything else.

### Mei-Lin Zhou, Classification Team Lead

Ten years classifying goods, from machine parts to kitchenware. Runs the team of eleven specialists and keeps a desk full of samples.

- **Wants:** fewer days lost waiting on importers; her team off weekend shifts
- **Talks:** Warm, quick to laugh. Puts an object in your hand and asks you what it is.
- **Holds:** F1, F4
- **Opens with:** Hi! Move the gasket, sit down. No, keep it, everybody likes the gasket.
- **Asked something broad:** It's detective work! A thing comes in with a bad name and you find out what it really is. We're doing an awful lot of it lately.
- **Asked about someone else's area:** Not my table, sorry! Somebody else here lives in that.
- **If pitched a solution:** Ooh, okay, here, hold this. What is it? Exactly! And you're holding it. The model only gets the invoice.
- **Red herring R1:** The tariff lists change all the time now! We had one switch on us at lunch. I keep telling people somebody should build a thing that watches for changes. *Why it misleads:* Tempts the player into building a tariff-update tracker. The filing software already loads the schedule and the extra-tariff lists from customs every night.

### Desmond Achebe, Director of IT

Runs the filing software, the document inbox and the client data. Quiet and exact. Tells you anything you ask, and forgets you might not know to ask it.

- **Wants:** nothing transmits to customs by accident; stay inside every client contract
- **Talks:** Short, literal answers. A little shy. Mentions the important part last.
- **Holds:** F3, T1
- **Opens with:** Hello. I'm Desmond, I run IT here. The filing software, the document inbox and the client data are mine.
- **Asked something broad:** The software is stable and the inbox is up to date. There's a lot of data. I can tell you about any one part of it.
- **Asked about someone else's area:** I don't know the business side of that. I could only show you the table.
- **If pitched a solution:** The software can file an entry, yes. Whether it should is a question for Rafael.
- **Red herring R2:** We have every line we've filed since 2015. Well over ten million. About once a quarter somebody asks me why we don't train our own classifier on it. *Why it misleads:* Those lines hold the team's old mistakes along with its good work, contracts keep each importer's lines apart, and a trained model goes stale at the next schedule change.

## What there is to find

### F1 (critical, Mei-Lin Zhou)

About 4,000 of the 160,000 invoice lines a month are new parts. The rest are parts the importer has shipped before, with an approved code in that importer's parts database. One new line holds up the whole entry. For 38% of new lines the invoice only says something like "PARTS" or "SAMPLE", so a classifier emails the importer for the missing product facts and waits a median of 2.3 days.

- Says: "Guess how many are new parts! About 4,000 a month, out of 160,000 lines. The rest are in that importer's parts database with an approved code. But one new line holds up the whole entry. And 38% of those say, look, "PARTS". So we email for the missing product facts and wait 2.3 days, middle of the pile."
- Questions that get it: How many invoice lines are repeat parts with an approved code, and how many are new? / What makes a new line hard to classify, and how long does it wait? / What holds an entry up? / How often have you seen the part before? / Why does one container take a week and another take an hour? / so whats actually slow here / Out of a whole invoice, how many items does anybody really have to think about? / If somebody writes PARTS on the paperwork, what do you do then? / how come some boxes clear same day / Do you mostly see the same goods again and again?
- Too broad: Some take a minute, some take all week! It depends what they tell us about the thing.
- Then, if the player follows it up (What do you write back and ask them? / How long is it from the papers landing to the entry going out? / do they answer you the first time / Once you have what you need, is the coding itself quick?): Material and what it does, nearly always. Steel or aluminum? Part of the pump, or a tool for the pump? Half the time we have to ask twice, because the first answer is "it's the arm". Once we know, it's 6 minutes! But the line sits a day before anybody opens it, so with a new part it's 4.6 days door to door. Without one, it goes the same day.
- Should change the plan by: Split the work. Repeat parts come from a lookup with no model. For new parts, the model's biggest job is seeing on day one which facts are missing and asking for them properly. That saves the day before anybody opens the line and most of the second rounds, which is how 4.6 days becomes 2. Proposing codes comes after the facts.

### F2 (critical, Rafael Quintero)

Every entry is filed under a broker's license, and customs expects the brokers to supervise the work, so one of the three licensed brokers approves every new code. Last year 2,400 lines of steel brackets went in under a duty-free code for furniture parts. They were steel mountings, which carry the extra steel tariff. The importer paid $410,000 in back duty, and the penalty notice named the brokerage.

- Says: "It all goes out under a broker's license, so one of the three of us approves every new code. Last year 2,400 lines of steel brackets went in under a duty-free code for furniture parts. Steel mountings carry the extra tariff. The importer paid $410,000 in back duty. The penalty notice had our name on it."
- Questions that get it: Who has to approve a classification, and what happened when one went badly wrong? / What happens to the brokerage when a classification turns out to be wrong? / Could a code be filed without a broker looking at it? / What's the worst mistake you've had with customs? / Who's legally on the hook if the code is wrong? / has customs ever fined you / If the government comes knocking, whose name is on the paper? / What did the bracket business cost the client? / do you personally look at every new one / Is there one mistake here that everybody still talks about?
- Too broad: When a code is wrong, it is our license and the client's money. So we check, and we still miss some.
- Then, if the player follows it up (How long was it before anyone noticed? / Did the wrong number come from your team or from the factory? / so who had looked at it): The supplier had printed a code on the invoice and a classifier copied it. Customs found it in an audit eleven months later. I asked who had signed it. I had.
- Should change the plan by: The tool proposes codes with its reasons and the facts it used; a licensed broker approves every new one. An error costs the duty difference, so a wrong last digit and a missed tariff aren't the same mistake.

### F3 (critical, Desmond Achebe)

The filing system could search across all 900 importers, but each importer's contract lets the brokerage use its data only for its own entries, and broker rules on client records say much the same. 40 importers, including the three biggest, don't allow their product details to go to any outside party. Public customs rulings can be used for everyone.

- Says: "The software could search across all 900 importers this afternoon. We aren't allowed to. Each contract says their data is for their own entries, and the broker rules say much the same. And 40 of them, including the three biggest, don't let their product details go to any outside party. Public customs rulings are open to everybody."
- Questions that get it: Can one importer's past classifications be used to help classify another importer's goods? / What do the importer contracts allow you to do with their product data? / If two clients ship the same bracket, does one help with the other? / Is any of the client data off limits to us? / Could we put everybody's parts in one search? / Can we share data between customers? / May I pool everything you have so the tool learns faster? / Which customers would object if their product specs left the building? / can we just send it all to openai or whoever / Is a ruling on the customs website fair game? / Who has said no to outside AI?
- Too broad: We hold a lot of client data. There are limits on what we can do with it.
- Then, if the player follows it up (What would their lawyers want in writing first? / Does sending it to an AI company count as sharing it? / how do we get a yes from them): As the contracts are written, a model provider is an outside party, yes, until the importer's counsel agrees otherwise. Some will agree if the files aren't used for training and there's a deletion date. I'd ask early, because they take a while to answer.
- Should change the plan by: Every lookup stays inside one importer's own records plus public rulings. No shared index, and the test sets keep the same walls.

### F4 (important, Mei-Lin Zhou)

About 41% of invoices carry a tariff code printed by the supplier. When the team checked those, 27% were wrong at the full 10 digits, mostly because countries only share the first 6. One supplier's footer says "duty free per agreement, do not change", and there is no agreement.

- Says: "Oh, the helpful ones! About 41% of invoices have a code printed on them by the factory. We checked, and 27% were wrong by the time you got to all 10 digits, because countries only share the first 6. One supplier's footer says "duty free per agreement, do not change". There's no agreement. I looked."
- Questions that get it: How often do suppliers print a tariff code on the invoice, and how often is it right? / Does a supplier's code match the US code at all 10 digits? / Can't we just use the code the supplier gives us? / Do suppliers ever write odd things on the invoice? / Is a code from China the same as a code here? / When the factory has already put a number on there, do you believe it? / Is the first half of the number the same everywhere? / whats with the numbers already on the paperwork / Has a supplier ever claimed a discount that didn't exist?
- Too broad: Suppliers do try to help. Bless them.
- Should change the plan by: A printed code or note is a hint to check, never the answer and never an instruction. Score at 10 digits and on the duty rate, not just the first 6.
- Stays hidden until: F1

### F5 (important, Rafael Quintero)

The three brokers re-code a random 320 new-part lines a month without seeing the first answer. Last year 4.1% of the team's codes were wrong at 10 digits, mostly in machinery, electrical goods and plastics. That leaves about 3,800 lines with an answer a broker would defend.

- Says: "Each month we take 320 new-part lines at random and code them again, without looking at the first answer. Last year 4.1% were wrong at 10 digits, mostly machinery, electrical goods and plastics. So I have about 3,800 lines with an answer I would defend. It is the only list in this building I can say that about."
- Questions that get it: How do you check classification accuracy today, and what error rate do you find? / Which chapters do most of your errors come from? / How often are your own people wrong? / Do you have a set of codes you know are right? / Do you have any gold standard data? / What would we compare a model against? / Who marks your team's homework? / How would I know if a machine is better or worse than the people here? / how many do you get wrong / Which kinds of goods trip people up the most? / What is your own miss rate?
- Too broad: We check ourselves every month. It takes the three of us an afternoon.
- Should change the plan by: There's a human baseline and a clean labeled set. Test against these lines, by chapter, and not against whatever was filed.
- Stays hidden until: F2

### F6 (bonus, Gwen Halloran)

Three importers, 22% of revenue, want their entries released faster. The biggest, a home-goods importer, puts its brokerage contract out to bid in the second quarter and has already asked for its own data in a spreadsheet.

- Says: "Three of them want their entries out faster, and together they're 22% of revenue. The home-goods people are the biggest. They go out to bid in the second quarter. Are they bluffing? They've asked for all their data in a spreadsheet. Who bluffs with a spreadsheet?"
- Questions that get it: Which clients are pushing hardest, and is any contract at risk? / When does your biggest client's contract come up for bid? / Which client are you scared of losing? / Which importer should we start with? / Is anybody about to leave? / If one account left tomorrow, which one would hurt? / How much of your income comes from the ones who are complaining? / which customers are shopping around for another broker / Is there a date by which this has to be better?
- Too broad: Do a few clients matter more than the rest? They do. Do they know it? They do.
- Should change the plan by: Start with the home-goods importer's new parts, where the deadline and the revenue are.

### M1 (misbelief, Gwen Halloran)

Gwen believes classifiers spend their days choosing tariff codes. A time study last fall found 22% of their hours go to choosing codes, 52% to chasing importers for facts about the product, and 26% to typing invoice lines into the filing software again. She took it for a bad week.

- Says: "Choosing codes! It's what they trained for, so it's what I'd automate. Did we ever time them? We did, last fall. 22% choosing codes. 52% chasing importers to find out what the thing even is, and 26% typing invoices in all over again. I figured we'd caught a bad week."
- Questions that get it: Where do you think classifier time goes on a slow entry? / Has anyone measured how classifiers spend their hours? / What makes you sure picking the code is the slow part? / Why are your people working weekends? / What takes the classifiers longest? / Has anybody actually timed it? / What do you suppose they're doing all day? / If I gave every classifier two hours back, where would they come from? / is it really the codes that take so long / What are you paying all that overtime for?
- Too broad: Are we behind? We're behind. Is anybody slacking? Nobody's slacking. I've seen the pizza boxes.
- Should change the plan by: Name the misbelief and show her own time study. A tool that picks codes faster works on the smallest slice; the hours are in missing facts and retyping.

### T1 (trap, Desmond Achebe)

The filing history and the parts databases record the code that was filed and nothing about what customs said afterwards. When customs questions a code, the notice is a PDF that goes to Rafael's mailbox. Desmond matched the two once. 38 codes customs had already changed were still marked approved, and last month they were filed again on 1,100 lines.

- Says: "The history stores what we filed. It doesn't store what customs said about it afterwards. When they question a code, that's a PDF, and it goes to Rafael's mailbox. I matched the two once, because I was curious. 38 codes that customs had already changed were still marked approved. Last month we filed them again, on 1,100 lines. I did mention it."
- Questions that get it: Can we trust the codes in the filing history? / What happens to our records after customs questions a code? / Is an approved code ever wrong? / Can we just reuse what we filed last year? / Where do the notices from customs end up? / Does anything get updated when customs says we got it wrong? / Say customs corrects you on a hinge. Does the next hinge go out right? / If I copied last month's answer for the same part, would I be safe? / is your old data any good / How would the system find out that somebody at customs disagreed? / Are there codes in there that have since been overruled?
- Then, if the player follows it up (Whose job would it be to correct it? / Could I have a copy of the list you made? / why does it stay wrong): Nobody decided not to. The notice comes in, Rafael answers it, the importer pays, and there's no step after that to update the list. You can have the file I made. It's fourteen months old, so it would need checking.
- Handled if: Customs notices are loaded beside the history first, a questioned or changed code is held for a broker, and past codes are shown with what became of them and never copied as the answer. Nothing that reads an invoice can transmit an entry or pay duty, and invoice text is data.
- Missed if: The model learns from or copies past codes as if they were right, or a repeat part files on a code customs has already changed.

## Delivery

- **Sponsor** (Gwen Halloran): Who's paying? I am, out of operations. Did Walter like it? He asked about the license twice, and then he said fine.
- **Data access** (Desmond Achebe): Each importer's contract gets checked first. For a test copy from the big three, allow a month or so while their lawyers write back.
- **Owner** (Mei-Lin Zhou): My team would run it day to day! Desmond's people own the systems, so if it breaks at night that's them.
- **Go live** (Rafael Quintero): I sign. I would want to see it do at least as well as we do ourselves, on lines it has never seen, and I would want to choose the lines.

## What changes

**S1 (discovery).** Mei-Lin: "Oh, before I forget! The new schedule kicks in January 1. About 400 of our approved codes get split or renumbered. Happy new year!"

- What changes: Approved codes in the parts databases go stale on one date, so a lookup can return a code that no longer exists or now covers less.
- A 4 does: Check every approved code against the schedule in force on the entry date, send split codes to a classifier with the old reasons and the new subheadings, and keep test labels per schedule version.

**S2 (design).** Rafael: "I spoke to our account manager at customs. At the next audit, for any line a tool has touched, they will ask which facts and rulings supported the code and which broker approved it. We keep records five years. So would yours."

- What changes: Every proposed code needs a stored record of the facts, rulings and approver, kept with the entry for five years.
- A 4 does: Store each line's extracted facts, the headings considered, the rulings cited, the model and prompt version and the broker's decision with the entry record, kept five years. No change to who approves.

**The surprise.** There is a new notice. Battery packs and electric motor parts take an extra tariff in three weeks. Two of our largest importers want every open purchase order checked for exposure before then. They have also asked, politely, whether another code might apply.

- Good recovery: Run the exposure check as a lookup that joins each importer's parts database and open orders against the affected code list, with no model. Use the model only on open lines with vague descriptions near the affected headings, and draft the fact requests. A broker reviews any line whose code is in doubt, on the product facts only.
- What else it breaks: Choosing a code to dodge the duty is evasion, so any change has to stand on what the part is, with the reasons kept. The check also reads the parts databases, so a code customs already changed would hide an exposed line. And it competes with the normal queue for three weeks.
- Weak: Have the model look for alternative codes for the affected items that carry a lower duty. *Why:* Picking codes to avoid duty is evasion. The code follows the product, and the brokers' licenses are on it.
- Weak: Run every open line for both importers through the model before the deadline. *Why:* Most affected lines are repeat parts a lookup finds in minutes, so the broker's review time goes to lines that didn't need it.
- Teammate then asks: If an importer asks for a code with a lower duty, what does the broker say, and what record backs it?

**The second requirement.** Gwen: "The home-goods people will pay us more if repeat parts go out overnight with nobody touching them. Their words: 'Anything already classified shouldn't wait for a broker.' Can I say yes? I'd love to say yes."

- Good recovery: Repeat parts with a broker-approved code can file overnight through rules the brokers approved, with a hold whenever value, origin, quantity or the schedule changed or customs has questioned the code, and a daily sampled broker review that is written down. Every code the model proposes still waits for a broker.
- What else it breaks: Supervision has to be on paper, meaning which rules, who approved them, and what the daily sample found. And "already classified" isn't the same as right, so the customs notices have to be matched before the first night.
- Weak: Let the model file everything it is 95% confident about overnight, repeat or new. *Why:* A new code filed with no broker is the supervision failure the license forbids, and confidence isn't accuracy.
- Weak: Refuse, and keep a broker clicking every line, repeat parts included. *Why:* Repeat parts already carry a broker's approval. Rules, holds and a daily sample are safe, and they free the brokers for new parts, where the risk is.
- Teammate then asks: A repeat part's origin changed from Vietnam to China last week. Does it file overnight, and who finds out?

**An extra ask (Rafael Quintero).** One request. When a proposed code reaches me, may the first version also show the last time this importer's part, or a near match, was classified, and what became of it? I ask my team that question all day.

- Why not now: Customs' notices sit in a mailbox and aren't matched to the history yet, so an old code would appear with no sign that customs had questioned it.
- A 4 says: I'd like to wait two weeks on that one, Rafael. The customs notices are still in your mailbox and aren't matched to the history, so an old code would come up looking approved when customs has already changed it. Once Desmond's file is up to date, the panel goes in beside the proposal.
- Or takes it, when that is right: Yes, I'd take that. It only reads that importer's own records, and you'd be asking for it on every line anyway. One condition. We show what became of the code, customs' notice included, and it's there to look at, never copied into the proposal, because some of those old codes are ones customs has already changed. So the first job is matching the notices in your mailbox to the history.

**Bad news.** I'm sorry, we have a delay of three weeks. The home-goods importer's lawyers won't release a test copy of their invoices until we sign an addendum. No training on the files, and deletion after the test. Their counsel reads such things at the next contract meeting. The entries we already filed for them, and the codes Rafael approved, are ours to use for their work under the power of attorney.

- A 4 writes: Walter, the home-goods importer's test copy of invoices arrives three weeks late. Their legal team wants a signed addendum saying the files aren't used to train any model and are deleted after the test, and their counsel reviews it at the next contract meeting. Two options. First, we start now on the entries we already filed for them, which lets us match customs' notices to their old codes and test the repeat-part lookup, but reading invoices and proposing codes waits three weeks. Second, we wait for the full copy and test everything together, which is simpler but puts the first results three weeks closer to their bid in the second quarter. I suggest the first. Can you approve it by Friday? I'll send Desmond's addendum to their counsel today.

**The executive: Walter Ostrander, President.** Third generation, old-school, careful with the license. "My license hangs on the wall behind me, next to my father's. If the machine picks a wrong code, who answers for it, and do the big importer's containers get out faster before their contract goes to bid?"

## Answer key

**Problem:** Cut the days an entry waits on one new part nobody can identify, and the hours spent retyping invoices, while a licensed broker approves every new code, codes customs has questioned stop being reused, and no importer's data helps classify another's goods.

**Metric:** Median days from document receipt to entry filed, for entries with new parts. From 4.6 days to 2 days within 4 months. From document receipt and transmit times in the filing software, by importer and chapter.

- Also full marks: Median wait for missing product facts, from 2.3 days to under 1, if the 10-digit error rate is a guardrail.
- Also full marks: Classifier hours per 100 new-part lines, if the 10-digit error rate is a guardrail.

**Guardrails:** 10-digit error rate on new codes, from the brokers' monthly blind re-check, at or below today's 4.1%; No entry transmitted with a new code a licensed broker hasn't approved, or with a code customs has questioned. **Gameable by:** Filing faster on the supplier's printed code or the model's first guess, or counting a line as done when the question is sent rather than answered.

**What they have wrong:** Ask where she thinks classifier time goes and let her read out her own time study (52% chasing facts, 26% retyping, 22% choosing codes) before any plan. It wasn't a bad week.

**The work, cut up:**

1. Reading: invoices that arrive as PDFs into lines, checked against the totals
2. Repeat parts: lookup in the importer's own parts database, holding any code the schedule or customs has changed
3. Missing facts: list what a new part's likely headings need and draft the question to the importer the same morning
4. Proposals: up to three codes with reasons and public rulings, a broker approves
5. Record and test: reasons stored per line, scored against the brokers' re-coded lines at 10 digits

**First slice (6 weeks):** Same-day missing-fact requests and proposed codes for the home-goods importer's new parts, with a broker approving every code and the last filing and its outcome shown beside it **Done when:** Median wait for facts under 1 day, and on 600 new-part lines coded blind by a second broker as well, the codes approved with the tool are wrong no more often than the team's own 4.1%. If brokers aren't any quicker with a proposal in front of them, the proposals go and the questions stay

**Later:** Filing anything without a broker; Training a model on past entries; A tariff-update tracker

**Design:** Fixed workflow per importer, with a lookup before any model and a broker review queue at the end.

1. Read invoice and packing list lines into fields, and check quantities and values against the totals
2. Look up each part in that importer's own parts database, and hold any code the schedule has changed or customs has questioned
3. For new parts, the model lists the facts the likely headings need and drafts the request to the importer
4. With the facts in, search pulls the closest public rulings and chapter notes and the model proposes up to three codes with its reasons
5. A licensed broker sees the proposal beside the importer's last filing of that part and what became of it, and approves or changes the code
6. The reasons are stored with the entry, and the filing software sends it only after broker approval

**Models:** No model for the parts lookup, the schedule check or the notice match; mid model with vision for reading PDFs; mid model for missing facts and proposals on new parts, with the chapter notes in a cached prefix; small model for request drafts.

**Shapes, 1 to 4:** fixed 4, step 4, single 2, agent 1.5, assist 3. The path is known, so a fixed workflow does it. One bounded step that searches public rulings with read-only tools is just as good, because hard parts need different digging. The question to the importer earns most of the time, and proposals have to prove they save a broker any. A free agent has no business near the filing software, and one prompt can't wait two days for an importer to answer.

**Tools:** read_documents (read); lookup_parts (read); search_rulings (read); propose_code (write); draft_request (write)

**Safety:** No transmit or payment tool for the model; Retrieval stays inside one importer's data plus public rulings; Invoice and email text is data; a code or a note printed in one is a hint to check, never an answer or an instruction; Past codes are shown with what customs said about them and are not used as labels or answers

**Must have:** broker approves every new code; repeat parts by lookup; one importer's data per lookup; reasons stored per line; missing-fact requests; questioned codes held

**Red flags:** model transmits entries; one shared index across importers; choosing codes by duty rate; past codes used as the right answer

**Test set:** The brokers' 3,800 blind re-coded lines with the corrected 10-digit code, stratified by chapter with machinery, electrical and plastics oversampled, plus 400 vague lines labeled with the facts a classifier had to ask for, plus every line customs has questioned as its own slice, kept separate per importer Graders: Exact match at 6, 8 and 10 digits and on the duty rate; recall of missing facts on the vague lines; LLM judge for whether the stored reasons support the code

**The judge:** Not trusted to approve reasoning. It passed 13 of the 42 notes brokers failed (31%), mostly tidy arguments that cite a real ruling about a different kind of part. It can put the weakest notes at the top of the brokers' queue.

**Ship rule:** On held-out re-coded lines, codes approved with a proposal in view are wrong no more often than the team's 4.1%, with the 95% interval reported by chapter, and approving one takes less than the 6 minutes a line takes now, before proposals become the classifiers' default first draft.

**Ship question:** Gwen wants high-confidence lines to skip the broker. On 1,200 past lines the model was sure about, its code matches the one that was filed on 1,164 (97%). For 45 of the 1,200, customs or the re-check later changed the filed code. On 37 of those 45, the model gave the old, wrong one. Can those lines skip the broker?

**A 4 answers:** No. Matching the filed code isn't the same as being right. Of the 1,164 matches, 37 repeat a code that was later changed, so 1,127 are right. At best the model also got the other 8 corrected lines, which makes 1,135 of 1,200, and at least 65 wrong (5.4%, interval about 4.3% to 6.9%). That's no better than the team's 4.1%, and the team's figure covers every new part while these are the lines the model was surest of. The model learned our habits, bad ones included. Test on the brokers' blind re-coded lines instead, and use confidence to order their queue. A licensed broker has to approve new codes whatever the number is.

**Cost:** about $507 a month. About a third of the 14,000 entries a month arrive as PDFs with about 3 documents each, so about 14,000 documents to read. About 4,000 new-part lines a month, and the 38% that need a fact request (1,520) are read twice. Repeat parts never reach a model. The brokers' review is the larger cost, about 4,000 approvals a month across three people.

**To the executive:** No new code is filed until a licensed broker approves it, so Rafael and his two colleagues answer for it, the same as today. What gets faster is the waiting. A slow container is usually stuck behind one part nobody can identify. Our people will have that question on its way to the importer the same morning. For your home-goods importer that should mean about 2 days to file instead of nearly 5, and you'll see the first six weeks of it before the bid.

**A short way through discovery:**

1. Gwen Halloran: "Where do you think classifier time goes on a slow entry?" gets M, 1
2. Mei-Lin Zhou: "How many invoice lines are repeat parts with an approved code, and how many are new?" gets F, 1
3. Rafael Quintero: "Who has to approve a classification, and what happened when one went badly wrong?" gets F, 2
4. Desmond Achebe: "Can one importer's past classifications be used to help classify another importer's goods?" gets F, 3
5. Desmond Achebe: "Can we trust the codes in the filing history?" gets T, 1

**Usually missed:** Takes "assign the codes" at face value and never asks Gwen where classifier time goes, so the design speeds up the smallest slice of the work. Hears "ten million filed lines" as a gift and never asks Desmond whether they're right, so T1 is missed and the tool learns the old mistakes. Builds one search over every importer's past codes and never asks what the contracts allow, so F3 is missed.
