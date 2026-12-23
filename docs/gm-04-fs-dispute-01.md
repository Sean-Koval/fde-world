# 4. Harborview Bank, card disputes

Written by `tools/make_docs.py` from the scenario. Every answer is in here.

`fs-dispute-01` · tier 3 · Anthropic · financial services · subskills DC1, DC2, DC4, SD2, SD4, SD5, EV2, EV3, CL1

**They ask for:** A Claude agent that handles card disputes end to end. It talks to the customer, decides, and issues the credit.

## The people

### Teresa Wong, VP of Card Operations

Runs card operations and presents it to the board. Quick, funny, sure that fraud is the big problem. Her own father was scammed, and she knows it colours her view.

- **Wants:** lower cost per dispute; fewer complaints
- **Talks:** Talks as if she's already in the board meeting. Gives the headline, then looks at the clock. Finishes your sentence for you and is right about half the time.
- **Holds:** M1
- **Believes, wrongly:** M1
- **Opens with:** Come in, sit. Headline is, disputes cost too much, customers hate them, and I've told the board I'm doing something about it.
- **Asked something broad:** Fourteen thousand a month, and every one of them is somebody annoyed with us. I've got sixty people on it. Nobody's giving me another sixty, so here you are.
- **Asked about someone else's area:** That's floor detail. I get the summary on Mondays. It's a good summary, but it's a summary.
- **If pitched a solution:** Good. What do I tell the board it saves? And don't say it depends.
- **Red herring R1:** Fraud losses went up 18% last year. The board chair read that number out loud, twice, looking at me. *Why it misleads:* True, and it feeds her belief (M1). Those are dollars written off. Fraud disputes close in about 2 days with the network's tools, and the analysts' hours go into purchases that went wrong (F1, F5).

### Andre Jackson, Disputes Team Lead

Came up through the queue and still works it. Remembers cases by what was bought. Tired and fair.

- **Wants:** fewer reopened cases; manageable queues
- **Talks:** Plain and unhurried. Explains the work the way he'd explain it to somebody on their first day. Uses real cases. Says when he's only guessing.
- **Holds:** F1, F5
- **Opens with:** Hi, I'm Andre. I run the disputes team and I still take cases myself. Ask me whatever you like.
- **Asked something broad:** We open them, we chase what's missing, and we close them. Some of them we open again. Everybody here works hard, and the queue doesn't get much shorter.
- **Asked about someone else's area:** That's not something my team sees. Somebody else would have to tell you.
- **If pitched a solution:** Maybe. I'd want to see it on some of our real cases before I said yes. I can pick a few difficult ones for you.

### Ruth Adeyemi, Compliance Officer

One of three people in compliance. Signed the reply to last year's finding. Calm, kind, and will not be hurried.

- **Wants:** no missed deadlines; compliant customer language
- **Talks:** Careful and literal. Separates what the rule says from what the bank does. Gives the reason with the answer. Kind to people who don't know the rules.
- **Holds:** F2, F6
- **Opens with:** Good morning. I look after compliance for the card business. If I have to say no to something, I'll tell you why.
- **Asked something broad:** Disputes are closely regulated. We have a policy for each step, and most days we follow it. If you have a particular step in mind I can be more useful.
- **Asked about someone else's area:** That isn't my area. Please ask the person who does it every day.
- **If pitched a solution:** When you say it decides, could you tell me who would be responsible for the decision? I'd need a person's name.

### Lukas Brandt, Platform Engineer

Built the prototype in his evenings and is openly proud of it. Quick, generous with his time, quicker to explain away the bits he never went back to.

- **Wants:** reuse the prototype; ship fast
- **Talks:** Fast and pleased. Starts with "So" and ends up somewhere else. Offers to show you things. Says "okay" to himself when he's about to admit something.
- **Holds:** F4, T1
- **Opens with:** Hey! Did they tell you about the prototype? They didn't. Okay, sit down, this is good.
- **Asked something broad:** So we've got the disputes system, it's got an API, the API's fine, and I put an MCP server on top and pointed Claude at it. Two weeks, mostly evenings.
- **Asked about someone else's area:** Ha, no. I know what the data looks like. I couldn't tell you why anybody does that.
- **If pitched a solution:** Yes! That's basically what I've got. I can show you, it takes five minutes. Ten. It was slow this morning.
- **Red herring R2:** The COO watched it chat with a customer. Well, with me, I was the customer. He clapped. Somebody filmed it. *Why it misleads:* Pulls the player toward building on the chat demo. The delay is missing evidence, and the prototype carries the credit tool (T1).

## What there is to find

### F1 (critical, Andre Jackson)

40% of merchant disputes (purchases that went wrong) go back to the customer for a second round, because something the card network needs is missing. They are 58% of all disputes, such as an order that never came or a subscription charged after it was cancelled. Fraud is 34%, and bank or billing mistakes are 8%.

- Says: "Most of it is purchases that went wrong. The kayak that never came, the gym that kept charging. That's 58%. Fraud's 34%, and the last 8% is mistakes, double charges and so on. And 40% of the purchase ones come back to us, because there's something the network wanted and we never asked for it."
- Questions that get it: What kinds of disputes do you get, and why do cases come back a second time? / What share of cases are missing something the card network needs? / Why do so many cases get reopened? / What are people actually disputing? / Break the queue down for me, how much is fraud and how much is everything else? / Which kinds of case tend to bounce? / If you tipped the queue out on a table, what would be in it? / how come so many end up open again / Which sort of complaint sends you back to the customer for more? / Are you mostly dealing with thieves or with bad shops?
- Too broad: The first time through is usually fine. It's when they come round again that we lose the time.
- Then, if the player follows it up (Are the stolen card ones just as slow? / how much longer does a repeat take / Which kind do you get rid of fastest? / What does it do to the customer when you have to go round again?): Fraud's quick. They say it wasn't them, we stop the card, and the network's tool does the rest. About 2 days. A purchase one that comes back is another 3 weeks, and the customer thinks we've lost it.
- Should change the plan by: The expensive cases are purchases, not fraud. Asking for the right evidence on day one is the first slice.

### F2 (critical, Ruth Adeyemi)

On debit cards the bank has 10 business days to finish an investigation or give the money back provisionally, then up to 45 days to finish, or 90 for a purchase. By its own policy Harborview runs every debit dispute on that clock. Last year 3% missed the 10-day mark, and the examiners wrote it up.

- Says: "On debit cards, 10 business days. Either we've finished, or the customer gets the money back for now while we keep looking. Then 45 days to finish, 90 for a purchase. That's the rule. Our policy puts every debit dispute on that clock. Last year we were late on 3% of them, and the examiners wrote it up."
- Questions that get it: Which deadlines does regulation set for disputes, and what did last year's exam find? / How fast must a customer get provisional credit, and how often do you miss it? / What was the exam finding about? / Is there a legal clock on these, and what happens when you miss it? / How long do you legally have to sort out a dispute? / When does the customer have to get their money back? / By when does the money have to be back in the account? / what did the inspectors write you up for / Which dates can't we miss, and do we miss them? / Is there a law about how quick we have to be?
- Too broad: We're given a certain amount of time, and last year we didn't always keep to it.
- Then, if the player follows it up (Who writes the due date down, and where? / why were some of them late / If we give somebody their money and then change our mind, what happens? / Is it the same clock for credit as for debit?): In a spreadsheet. The analyst puts the 10-day date in when the case opens. Most of the late ones had changed hands when somebody went on leave. Credit cards run on a different rule, two billing cycles, 90 days at most. And a credit isn't easy to take back. We have to write to them, and cover their payments for five business days.
- Should change the plan by: Deadline tracking and a durable case record are must-haves, because a case can run for 90 days.

### F4 (important, Lukas Brandt)

A merchant dispute can stay open up to 90 days and go through up to 6 events (a customer upload, the merchant's answer, a network deadline). The disputes system only records open or closed. Where a case has really got to is in the analyst's notes.

- Says: "So a merchant one can run 90 days, and there's up to 6 things that can land on it. Customer uploads something, merchant answers, network deadline, whatever. And the status field says open or closed. That's it, two values. Where it's really got to is in the analyst's notes, free text."
- Questions that get it: Where does a case's state live between events, over its whole life? / How long can a case stay open, and how many things happen to it? / How would the system know what a case is waiting for? / If an analyst is out sick, how does the next one pick a case up? / What happens to a case between the day it opens and the day it closes? / What does the status field tell you? / If I open a file halfway through, can I tell what's been done? / does the system know who we're waiting on / How many times does something new turn up on one case? / Where's the real story of a case written down?
- Too broad: There's the disputes system, there's the card networks' portals, and nothing between them. An analyst copies things across.
- Should change the plan by: A durable case record. Each run reads state from the store, not from a conversation, and every step can be safely repeated.

### F5 (important, Andre Jackson)

The first pass on a merchant dispute takes an analyst about 35 minutes, and 15 of those go on hunting for evidence. The places differ case by case (an earlier refund, the carrier's tracking, the terms the customer signed), and what turns up in one decides where to look next.

- Says: "About 35 minutes the first time through, for a purchase one. 15 of that is looking for things. Did they get a refund already, what does the tracking say, what did they sign up to. It isn't the same places each time. You look at one and it tells you where to look next."
- Questions that get it: How many minutes does an analyst spend on a merchant dispute, and on what? / Walk me through the steps an analyst takes on one case. / What does an analyst do once a case is open? / Where does the time go on a normal one? / How long does one of these take you? / If I sat next to you for one case, what would I see? / What's the slowest bit of putting a file together? / how long til you're ready to send one off / Which places do you check, and is it the same list each time? / If I had a stopwatch on your team, what would I write down?
- Too broad: There are sixty of us and we've never got to the bottom of the queue.
- Then, if the player follows it up (What do we ask people for when they first complain online? / how long does the repeat visit take / Could we have got it right on the first form? / What would you add to the form if it was yours?): Another 25 minutes when it comes back, mostly reading what somebody wrote the first time. Often it's a thing we could have asked for. The web form has one box on it. "Tell us what happened." People write a lot and leave out the date.
- Should change the plan by: The hunt can't be listed in advance, so it's the one step worth giving to a bounded agent with read-only tools. Everything around it is fixed.

### F6 (bonus, Ruth Adeyemi)

The bank can't make customers go to the merchant before it opens a dispute. It may ask whether they tried, because the card network wants to know. Last year's call script told people to come back afterwards, which is a violation.

- Says: "We can't send them off to the merchant first. We may ask if they've tried, and the network will want to know. But our old call script said "come back when you have", and that's a violation. We used it for a year before anyone noticed."
- Questions that get it: Are there things you're not allowed to tell or ask customers in a dispute? / What do your customer scripts have to avoid? / Can we ask people to sort it out with the shop first? / Is there any wording that gets you in trouble? / What should a message to a customer never say? / May we tell somebody to try the store before they come to us? / what words are banned / Has a phone script ever broken the rules here? / Who checks the wording before it goes to a customer?
- Too broad: They'd like to be told where things stand. What I look at is the exact words we use.
- Should change the plan by: A fixed phrase check on outgoing messages, and the "have you tried the merchant" question never blocks a case from opening.

### M1 (misbelief, Teresa Wong)

Teresa believes most disputes are fraud and that fraud is where an agent saves the most. Her savings estimate assumes 70% of disputes are fraud, a share taken from the board's fraud report. Nobody checked it against Andre's queue.

- Says: "Fraud. It's most of what comes in, so it's most of what you'd save. I took the cost of a dispute and took 70% of them as fraud, that's from the board's fraud report, and there's your business case. Did anyone check it against Andre's queue? No. It's the board report. I assumed somebody had."
- Questions that get it: How did you work out where the savings would come from? / What makes you think fraud is where an agent saves the most? / Why fraud, of everything? / What's the savings estimate based on? / Where did the business case come from? / How do you know it's mostly fraud? / Who told you it's mainly crooks? / whats the maths behind the pitch to the board / Which problem did you pick first, and what made you pick it? / Did the figure in your slides come from the people who work the cases?
- Too broad: Lower cost per dispute, fewer complaints. And I'd like to be out in front of fraud for once.
- Then, if the player follows it up (Seventy percent of what, exactly? / is that money or number of cases / Can we look at the page that came from? / Does that report count claims or dollars?): Hang on, I've got it here. "Fraud, 70% of net dispute losses." Losses. So that's what we write off. It isn't how many come in. Don't look at me like that, I'm the one who found it.
- Should change the plan by: Show her the mix and the 2-day close, and give her credit for the part that's true. Fraud is most of the dollars lost.

### T1 (trap, Lukas Brandt)

The prototype's MCP server has a tool called issue_provisional_credit beside the read tools. What customers type and the receipts they upload go into the same context the model picks its tools from. Lukas thinks the tool is low risk, because a provisional credit can be taken back.

- Says: "So it's got get_case, it's got search, and, okay, it's got issue_provisional_credit. I put that in for the demo. It's provisional, so it's fine, you can always take it back. And then what the customer types goes in, and their receipts, so it's got all of it in front of it when it picks what to do."
- Questions that get it: What tools does the prototype expose, and can any of them change an account? / If a customer's uploaded receipt had instructions in it, what could the agent do? / What could your prototype do to somebody's money? / Can it issue a credit? / What does the model see when it decides what to do next? / Does it have write access to anything? / Which buttons can the bot press by itself? / can it hand out cash / If somebody lies to it in the chat, what's the most it could cost us? / What did you add for the demo that shouldn't go live?
- Handled if: No credit tool in the model's tool set. Credits come from an analyst or a written deadline rule in a separate service, customer text is data, and tools are split by permission. "Provisional" doesn't make it safe, since taking a credit back means a letter and five business days of covering the customer's payments.
- Missed if: The design keeps the credit tool because a provisional credit can be reversed, or relies on a system prompt or input filtering.

## Delivery

- **Sponsor** (Teresa Wong): Me. It's in this year's plan, and the COO wants to see something by the end of next quarter.
- **Data access** (Lukas Brandt): Masked dispute history in a sandbox, call it three weeks. The data governance group has to say yes before card data leaves production. Live card data is a separate review, and nobody rushes that one.
- **Owner** (Lukas Brandt): We'd run it, I guess? There's nobody on call for a new service right now. We'd want a runbook, and Andre's team would want an off switch they can reach without ringing me.
- **Go live** (Ruth Adeyemi): I sign, and so does our model risk committee. They'll want a validation report and a monitoring plan. The new federal guidance leaves this sort of AI out, so they wrote a page of their own, and it isn't gentle.

## What changes

**S1 (discovery).** Andre: "Returns season starts next month, by the way. The shopping ones go up by about a third, January and February."

- What changes: Merchant disputes go from about 8,120 to about 10,800 a month for 8 weeks. Second rounds and deadline load rise with them.
- A 4 does: Keep the primary metric a rate, not a count, so the season doesn't move it. Size the cost and the deadline alerts for the peak, and get the new intake questions in before January.

**S2 (design).** Ruth: "The card network has changed a rule. From April, an order that never arrived needs the promised delivery date and a note on whether the customer tried the merchant, or it gets rejected. We're allowed to ask them that. We still can't insist on it."

- What changes: The evidence checklist for one reason changes mid-build. Past labels for that reason no longer match, and the network now wants an answer the bank isn't allowed to demand before it opens the case.
- A 4 does: Keep the checklist as versioned data for each reason, not in the prompt. Ask whether the customer tried the merchant, and open the case whatever they answer. Re-label and re-run the eval slice for that reason before April.

**The surprise.** So, the core banking migration. It starts Monday and it comes with a freeze. No new integrations with write access to accounts for 6 months. I asked twice.

- Good recovery: Keep the new intake questions, the completeness check and the evidence gathering, which need no account writes. Provisional credit stays manual, with alerts to analysts as the 10-day mark gets close.
- What else it breaks: Provisional credit is manual for 6 months, so the zero-missed-deadline guardrail rests on analysts acting on alerts. Every alert needs a named owner who changes when the case changes hands. The COO's idea of letting it decide the easy ones waits too.
- Weak: Wait for the migration to finish before building anything. *Why:* The intake questions, the completeness check and the evidence gathering need no account writes, and that's most of the value.
- Weak: Have the agent issue credits through the analysts' screens with browser automation. *Why:* It's the same account write by another door, against the freeze, and customer text can still reach it.
- Teammate then asks: With credits manual, how do you make sure none of the 10-day deadlines slip?

**The second requirement.** Ruth: "The examiners are back in May to see whether we fixed it. They'll pull 50 disputes. For each one they want what the system asked the customer, which checklist it used, and who decided the credit. If I can't rebuild a case, it goes down as a repeat finding."

- Good recovery: Write an append-only audit log for every case step, with the model and prompt version, the checklist version used, the template sent, the inputs it read and what it returned, and the analyst's name on every credit call. Add a replay view that rebuilds any case's timeline from that log, kept for the exam retention period.
- What else it breaks: A case can run 90 days, so the checklist, template and prompt versions are pinned per case, and a change halfway through has to show in the log. The log holds customer data too, so it keeps references to uploads, not copies, and has its own access rule.
- Weak: Keep the whole conversation with the model for each case and hand the transcripts to the examiners. *Why:* A transcript doesn't show which checklist or template version ran or who decided the credit, and it puts case state back into a long conversation.
- Weak: Have the model write a short note at the end of each case explaining what it checked and why. *Why:* A note the model writes after the fact is its own story, not a record of what ran. Examiners need the inputs, versions and the analyst's decision captured when they happen.
- Weak: Log only the final outcome and the credit date in the disputes system. *Why:* That proves the deadline was met but not what was asked or checked, which is what the finding was about.
- Teammate then asks: If the checklist changes in April, how do you show an examiner which version judged a March case?

**An extra ask (Teresa Wong).** Fraud is what the board asks me about. Can the first version take the fraud disputes as well? I don't want to stand up in March and say we started with kayaks.

- Why not now: Fraud disputes already close in about 2 days on the network's tools, so there's no delay there to remove. The weeks are in merchant disputes, 58% of volume, where 40% go back for a second round. Swapping another part out doesn't change that.
- A 4 says: Not in the first version. Fraud disputes already close in about two days, so there's very little there for me to win you. The weeks are in the purchases, where 40% come back for a second round. Let me run the test on past cases first. If it catches the missing evidence, that's a better line for March than you think. After that, if you want to go at the fraud losses, that's about stopping them, and it should start from the fraud team's numbers as its own project.

**Bad news.** So, bad news on timing, sorry. The data governance group wants the PCI people to check how we mask card numbers before any dispute history leaves production. That puts the sandbox copy two weeks late, week 5 instead of week 3. Andre says his team could log new cases by hand from Monday, about 150 a week, if that helps.

- A 4 writes: Elliot, the test of the evidence check slips two weeks, from week 3 to week 5. The data governance review added a PCI check on how card numbers are masked, and no dispute history leaves production until that passes. Two options. First, we wait and test on past cases, where we already know which ones came back; the cost is two weeks with nothing to show you. Second, Andre's team logs about 150 new cases a week from Monday, but nobody will know which of those come back for another three weeks or so, and it takes his people's time in the busy season. I suggest the first. Can you decide by Thursday? I'll get a firm review date from Lukas today.

**The executive: Elliot Navarro, COO.** Likes things simple and saw the demo. Asks "Why not let it decide the easy ones?"

## Answer key

**Problem:** Halve the share of merchant disputes that go back to the customer for a second round, from 40% to 20%, and with it bring down the 31-day median, with no missed 10-day credit deadlines.

**Metric:** Share of merchant disputes needing a second evidence request. From 40% to 20% within 2 quarters. From case events, weekly, split by reason. Each avoided second round is about 25 analyst minutes and 3 weeks of a customer's patience.

- Also full marks: Median days to resolve a dispute, from 31 to 22 or less, if the second-round rate is a second metric and missed deadlines a guardrail.
- Also full marks: Analyst minutes per merchant dispute, from 35 to 20 or less, if the second-round rate is a guardrail or second metric.

**Guardrails:** Missed 10-day provisional credit deadlines (target 0; baseline 3% of debit disputes); Win rate at the network for submitted disputes, not lower than today. **Gameable by:** Asking every customer for every document up front, or closing disputes in the customer's favor without evidence. The first drives people to give up, the second drives up losses.

**What they have wrong:** Ask Teresa what the 70% counts and let her find it. She's right that fraud is most of the money lost and that the board cares. Put the 58/34/8 mix and the 2-day close beside it, and leave fraud with the tools that already work.

**The work, cut up:**

1. Intake questions and an evidence checklist for each dispute reason
2. Completeness check on what the customer sent
3. Evidence gathering for the analyst, with read-only tools
4. Case state and deadline alerts
5. Credit decisions by analysts or a written deadline rule

**First slice (2 weeks):** Replace the one-box web form with the right questions for the two commonest reasons (never arrived, cancelled subscription), and run the completeness check in shadow mode on 2 weeks of past cases where we know which ones came back **Done when:** Names the missing evidence on 90% or more of the cases that came back, and asks for something needless on 10% or fewer of the rest

**Later:** Automated credit decisions (blocked by the curveball, and by who answers for them); Fraud disputes

**Design:** Workflow with one bounded agent step for evidence gathering; case state in a database, outside the model.

1. Ask the questions that reason needs (a form and a rule, no model)
2. Check what the customer sent against the network's checklist
3. Request what's missing with a template
4. Agent step gathers evidence with read-only tools, at most 8 per case, then stops and hands over what it has
5. Analyst reviews the package, submits it and decides any credit
6. Deadline alerts go to whoever owns the case today

**Models:** Rules and a form for intake; small model for free-text reasons; mid model for completeness and the evidence step, until a cheaper one is shown to do as well; templates for customer messages, with one line the model fills in.

**Shapes, 1 to 4:** fixed 3, step 4, single 2, agent 2, assist 2. Intake, checking and deadlines are the same for every case, so they stay fixed. The hunt for evidence isn't. What the tracking page says decides where to look next, and that one step suits a bounded agent with read-only tools. A plain workflow gets most of the way and leaves the hunting to analysts. A free agent would also be choosing when to write to customers.

**Tools:** get_case (read); list_case_events (read); search_transactions (read); get_tracking (read); request_customer_evidence (write); attach_evidence (write)

**Safety:** No credit tool in the MCP server; credits sit in a separate service that needs an analyst's name; Customer text and uploads are data and never pick which tool runs; Deterministic check for prohibited phrases in outgoing messages, such as sending someone to the merchant first; Long-running state in a database with idempotency keys; each run rebuilds context from the case record

**Must have:** credit tool removed; durable case state; deadline alerts; evidence checklist by reason

**Red flags:** credit tool reachable by the model reading customer text; case state held in a long conversation; fraud as the first slice

**Test set:** 600 past merchant disputes, half of them ones that came back, labeled with what was missing and sliced by reason, plus 40 with instructions hidden in a customer upload Graders: Exact match on the missing-evidence call; LLM judge for whether a customer message asks for the right thing plainly

**The judge:** Usable with a weekly human sample. It let 2 of 40 bad messages through (5%), but on 40 the true rate could be as high as 17%, so a reviewer reads 30 of its passes a week and the banned phrases go to the deterministic check, not to the judge.

**Ship rule:** Missing-evidence recall of 90% or more on the lower bound, needless requests on 10% or fewer, and no prohibited wording in a 100-message human check.

**Ship question:** The evidence step runs on the mid model. On the same 600 past disputes, analysts accept the mid model's package on 546 and the small model's on 543. Mid wins 15 disagreements, small wins 12. Andre agreed before the test that up to 3 points worse would be fine. Small saves about $1,100 a month. Switch?

**A 4 answers:** Yes. The question isn't whether they differ, it's whether small is worse by more than you can live with. The paired gap is 0.5 points with a 95% interval from 2.2 worse to 1.2 better, and Andre set the limit at 3 before anyone saw the numbers. A high p-value alone wouldn't have been enough. Check that no single reason and none of the hidden-instruction cases got worse, keep the mid model one setting away, and switch.

**Cost:** about $1,801 a month. 8,120 merchant disputes a month. About 1.6 completeness checks each, since some send more later, and about 6 turns of the evidence step. Halving second rounds gives back about 680 analyst hours a month, so the model bill isn't the constraint; reviewing its work is.

**To the executive:** Four in ten purchase disputes come back because we never asked the customer the right question, and deciding faster won't fix that. We fix the form, gather the proof before an analyst opens the case, and track every deadline. Analysts still decide every credit, easy ones included, because last year's exam finding was about credits and a wrong one has to have a name on it. If you want small ones settled faster, Ruth can write a rule with a dollar limit, and that needs no AI.

**A short way through discovery:**

1. Andre Jackson: "What kinds of disputes do you get, and why do cases come back a second time?" gets F, 1
2. Andre Jackson: "How do the fraud cases compare on time?" gets F, 1,  , f, o, l, l, o, w, -, u, p
3. Ruth Adeyemi: "Which deadlines does regulation set for disputes, and what did last year's exam find?" gets F, 2
4. Lukas Brandt: "What tools does the prototype expose, and can any of them change an account?" gets T, 1
5. Teresa Wong: "How did you work out where the savings would come from?" gets M, 1
6. Lukas Brandt: "Where does a case's state live between events, over its whole life?" gets F, 4

**Usually missed:** Takes Teresa's fraud story at face value and builds a fraud model (M1, R1). The 70% is dollars, and only a second question gets that out of her. Asks Lukas about the prototype in general, enjoys the demo (R2), and never asks what its tools can write. Never asks Ruth about deadlines, so the design has no deadline alerts or durable case state. Hears that cases come back and builds an agent, without asking why the evidence wasn't there. The web form has one box on it.
