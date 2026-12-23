# 19. Redtail Freight Lines, shipment exceptions

Written by `tools/make_docs.py` from the scenario. Every answer is in here.

`lg-dispatch-01` · tier 3 · OpenAI · logistics · subskills DC1, DC2, DC3, DC4, SD1, SD2, SD4, SD5, EV1, EV2, EV3, CL1, CL4

**They ask for:** An AI agent that reads driver notes, scans and customer emails, figures out what went wrong with a shipment, and fixes it by rescheduling the delivery, filing the claim and emailing the customer.

## The people

### Brenda Kowalczyk, VP of Customer Operations

Owns customer service and the exceptions desk. Keeps a folder of customer letters and reads from it. Right about what the customers want, and tired of being told she isn't.

- **Wants:** customers hear about a problem before they ask; keep the biggest shipper
- **Talks:** Brisk. Reads customer emails out loud, greeting and all. Checks her phone mid-sentence.
- **Holds:** M1, F6
- **Believes, wrongly:** M1
- **Opens with:** Come in. "Dear Redtail, it is Tuesday and I still do not have a dishwasher." That one's from this morning. I keep a folder.
- **Asked something broad:** Most freight gets there and nobody writes to tell me. I hear about the rest. I'd like somebody here to say something before the customer has to ask, that's the whole of it.
- **Asked about someone else's area:** I don't run that part. I just get the letters about it.
- **If pitched a solution:** Yes, please. Pete and Yolanda will both have conditions, and you should hear them out, but yes.
- **Red herring R1:** Sales wants a chatbot on the tracking page. A competitor has one, with a little truck that waves at you. Customers do ask about it, I'll give them that. *Why it misleads:* Customers can already look up a shipment. A chatbot would tell them faster that nobody has touched their freight yet.

### Marcus Tillman, Exceptions Desk Supervisor

Twenty years in freight, started on the dock and still takes the dock's side. Runs the fourteen-person desk and knows the receivers by their habits.

- **Wants:** get freight on tomorrow's truck; nobody blames the dock
- **Talks:** Quick, freight shorthand first and then the translation. Never gives a receiver's name, only what they're like.
- **Holds:** F1, F4
- **Opens with:** Marcus. Exceptions desk. If it's bent, short, late or refused, it's mine. Grab a stool.
- **Asked something broad:** Fourteen of us, one list. We clear a lot of freight in a day. Then more of it shows up, because that's the business.
- **Asked about someone else's area:** Not my side of the dock. Somebody else has that.
- **If pitched a solution:** So it rings a guard shack at six in the morning and gets a straight answer out of the guy? Okay. I'd pay to hear that call.
- **Red herring R3:** Ask any terminal manager. It's the receivers. Guy locks up at two-thirty, tells nobody, and then his customer writes Brenda like we lost it. And customers want everything yesterday now. You can't fix that from a desk. *Why it misleads:* Pulls the player toward customers and receivers nobody controls. The driver's scan already said the stop had failed, and one call the same day would have saved it.

### Yolanda Reyes, Cargo Claims Manager

Runs the cargo claims team and works with the carrier's lawyers and insurer. Careful, earnest and a little anxious. The email from last spring still bothers her.

- **Wants:** no written admissions of fault; claims decided on evidence and on time
- **Talks:** Complete, careful sentences. Checks that you understood. Worries out loud about wording.
- **Holds:** F2, F5
- **Opens with:** Hello, I'm Yolanda. I run cargo claims. I'm glad you came before anything was built, because the wording matters a great deal to us.
- **Asked something broad:** Shippers send us claims for loss and damage. We investigate, collect the paperwork, and pay the ones we owe. It's slow work if you do it properly.
- **Asked about someone else's area:** That's outside claims. I don't want to tell you something wrong.
- **If pitched a solution:** We don't file claims. The shipper files one and we answer it. So could you tell me which part you mean, please?

### Pete Sorensen, Director of Operations Technology

Runs the transportation system, the handhelds and the data feeds. Quiet and methodical. Answers what was asked, and tells you when he'd have to check.

- **Wants:** nothing changes a shipment without a person; new tools that don't slow the event stream
- **Talks:** Plain and unhurried. Says which system he means. Checks a thing before he states it.
- **Holds:** F3, T1
- **Opens with:** Hi, I'm Pete. I look after the shipment system, the handhelds and the feeds between them. What do you need to know?
- **Asked something broad:** It runs. The shipment system is old but it's stable. Scans come in from the handhelds, the terminals work off them, and my team keeps the feeds up.
- **Asked about someone else's area:** That's not a systems question. I'd ask the person who does that work.
- **If pitched a solution:** Okay. I'd need to know which system it reads from and which one it writes to. Do you have that yet?
- **Red herring R2:** We're also looking at a route planning package. The vendor says it would cut miles by about 6%. We haven't tested that yet. *Why it misleads:* A different project. A shorter route doesn't help a stop nobody has rebooked.

## What there is to find

### F1 (critical, Marcus Tillman)

The desk gets about 600 exceptions a day. 38% are deliveries where the receiver was closed or needed an appointment; the rest are damage, shortages and overages, and late linehaul. The desk works one shared list, oldest first. The median exception waits 26 hours from the driver's scan until a person touches it, and anything not fixed by the 4 PM route cutoff misses the next day's truck.

- Says: "About 600 a day. Biggest pile, 38%, is consignee closed or wants an appointment. Consignee's the guy getting the freight. Then damage, shorts and overs, late linehaul. One list, oldest on top. It's 26 hours, middle of the pack, till one of mine touches it. Not fixed by 4 PM, it misses tomorrow's truck."
- Questions that get it: What kinds of exceptions do you get, and how long does one wait before someone touches it? / What happens if an exception isn't fixed before the route cutoff? / How do your people decide which exception to work first? / What happens after a driver can't deliver something? / Why is the queue always a day behind? / How do you pick what to work on next? / what does your crew do first thing in the morning / How late can you fix something and still get it on the next truck? / How many of these hit your desk in a day, and what are most of them? / Does a missed delivery just sit there until tomorrow? / Roughly how many problems land here a day?
- Too broad: Busy. We start at the top of the list and we never see the bottom of it.
- Then, if the player follows it up (Could anybody have saved those the same afternoon? / What does it cost to let one sit overnight? / how long is the call to get a new time): One phone call, usually. "When do you open, who do I ask for, see you tomorrow." Four minutes. We get maybe 30% of those done before the cutoff. The rest get called the next day, so they sit a night, and then there's a storage charge nobody wants to pay.
- Should change the plan by: Oldest first is the wrong order. Sort by what can still make the 4 PM cutoff, and treat closed and refused deliveries, the biggest group, as a same-day phone call. It needs no more people: the desk already gets through as many as arrive, a day late, and ringing every closed receiver is about 15 hours of calls a day across 14 people.

### F2 (critical, Yolanda Reyes)

The shipper files a damage claim and the carrier answers it. Federal rules give the carrier 30 days to acknowledge a claim and 120 days to pay it, decline it or make an offer, and only a claims examiner may do that. Last spring a service rep emailed a shipper "sorry we damaged your freight, we'll make it right" about a load the receiver had signed for as undamaged. The shipper's lawyer attached the email to an $86,000 claim.

- Says: "The shipper files, we answer. Federal rules give us 30 days to acknowledge a claim and 120 to decide it, and only an examiner decides. Last spring a rep wrote "sorry we damaged your freight, we'll make it right." The receiver had signed for it undamaged. Their lawyer attached our email to an $86,000 claim."
- Questions that get it: Who decides a damage claim, and what went wrong with an email to a shipper last spring? / Can anyone besides a claims examiner say who's at fault for damage? / What are we not allowed to say to a customer about damage? / Has something someone wrote to a customer ever cost you? / What happens when freight shows up broken? / could an email get you sued / Is a customer service rep allowed to apologize for a broken pallet? / How many days do you get to answer when a shipper wants money back? / whats the most expensive sentence anyone here ever typed / If a machine wrote to the shipper about a crushed box, what could go wrong? / Is there wording your team bans?
- Too broad: Claims have their own deadlines and their own rules. We're careful about what we put in writing, and I'd ask you to be careful too.
- Then, if the player follows it up (What piece of paper settles it when both sides disagree? / Does it matter how the receiver signed? / when do you find out the driver wrote something down): The delivery receipt, nearly always. If it was signed clean, that helps us a good deal. If the driver wrote "two cartons crushed" on it, that usually decides it for the shipper. I'd like to know about a note like that the same day. Mostly I find out when the claim arrives.
- Should change the plan by: Nothing automatic writes about cause or fault or decides a claim. It gathers the evidence (photos, delivery receipt, notes, scans) for the examiner, customer messages come from approved wording, and what a person types gets checked too, since a person wrote the expensive one.

### F3 (critical, Pete Sorensen)

Drivers log an exception on a handheld with one of 12 codes and a free-text note, and they pick OTHER 41% of the time. The story is in notes like "CNEE CLSD APPT REQ" or "DMG 2 PLT SHRINK TORN". Scans reach the event stream within seconds and photos are filed by shipment number, but nothing reads the note until a person opens the shipment.

- Says: "The driver picks one of 12 codes and can type a note. They pick OTHER 41% of the time, and then the note says something like "CNEE CLSD APPT REQ", so that's where the detail is. It reaches the event stream in seconds, with the photo. After that nothing reads the note until somebody opens the shipment."
- Questions that get it: What do drivers record when there's an exception, and how often is the code OTHER? / How do scans and driver notes reach your systems? / Can I trust the reason code the driver picks? / What does the system know the moment a driver can't deliver? / How reliable are the codes? / so what do drivers actually write / Is the story in the dropdown or in what they type? / When a stop fails, who reads the message the driver sent in? / can you sort by the code or is that useless / Do pictures come through with the scan?
- Too broad: The handhelds are fine, we replaced them all two years ago. How well they get filled in varies a lot.
- Should change the plan by: Codes alone can't sort the queue. A small model turns each note into a type and a next step as it arrives, and plain rules do the sorting.

### F4 (important, Marcus Tillman)

About 60% of the closed or appointment-needed exceptions are repeat receivers, such as big-box distribution centers and construction sites. The same 400 receivers cause most of them. The desk knows their hours and rules by heart and keeps them on sticky notes, but they aren't in the receiver master data, so the truck goes anyway.

- Says: "Same ones, over and over. Big-box warehouses, construction sites, a granite place that only takes freight before lunch. Call it 60% repeats, maybe 400 receivers. My people know every one of them. It's on sticky notes. It's not in the system, so the truck goes anyway."
- Questions that get it: Are the appointment-needed exceptions the same receivers over and over? / Is a receiver's appointment requirement stored anywhere? / Which receivers give you the most trouble? / Could you have known the place would be closed before the truck left? / Do you keep a list of who needs an appointment? / Is it always the same addresses that turn the truck away? / Where do your people write down that a warehouse only takes freight by appointment? / why send a truck to a place thats closed / If your best clerk quit tomorrow, what would walk out the door with them? / Which places give you the same headache every week?
- Too broad: Some of them you could set your watch by. I've stopped being surprised.
- Should change the plan by: A data fix, no model. Record hours and appointment rules for those receivers so the appointment is booked before the truck leaves, and the exception never happens.
- Stays hidden until: F1

### F5 (important, Yolanda Reyes)

About 60 pieces a day are reported short. 45% of them are standing on another terminal's dock within three days, reported there as an overage. Matching the two is done by hand from descriptions and labels and takes 11 days on average, so the shipper has often filed a claim, and sometimes been paid, before the freight is found.

- Says: "About 60 pieces a day get reported short. 45% of those turn up on another terminal's dock within three days. Somebody has to match them by hand, from descriptions like "one brown carton", and that takes 11 days on average. By then the shipper has often claimed, and we've paid some of those."
- Questions that get it: When freight is reported short, how often does it turn up somewhere else? / How are shortages matched to overages at other terminals? / Do you ever pay a claim for freight that wasn't really lost? / How long does it take to find a missing piece? / What happens when a pallet shows up at the wrong terminal? / Are you paying out on boxes that are sitting in another building? / What does the hunt for one lost carton look like? / how much missing stuff isnt really missing / Who works out that the extra carton in one city is the lost one from another?
- Too broad: Pieces do get reported missing. Not all of them stay missing.
- Should change the plan by: Matching short reports to overages by description, size and label is a fair job for a model, after a plain filter on dates and lanes. It proposes, a person confirms before anything is paid.

### F6 (bonus, Brenda Kowalczyk)

A home-improvement chain, 14% of revenue, scores carriers on how fast they respond to an exception and wants it under 4 hours. Redtail is in the red. If that hasn't changed by the third-quarter bid, the freight moves to another carrier.

- Says: "The home-improvement chain. That's 14% of our revenue. They score every carrier on how fast we respond to an exception, they want it under 4 hours, and we're in the red. If we're still red at the third-quarter bid, that freight goes to somebody else."
- Questions that get it: Which shipper put you on warning, and what are they measuring? / What happens if the biggest shipper's scorecard doesn't improve? / Are you about to lose a customer over this? / Who's the customer you can least afford to lose? / How is that big account grading you? / What's riding on this for the company in dollars? / whos the one account you cant afford to upset / How quickly does your largest shipper expect to hear back? / What does the big retailer hold against you?
- Too broad: One customer matters more than the rest this year, and they keep score.
- Should change the plan by: Start at the terminals that serve that shipper and report response time the way their scorecard measures it.

### M1 (misbelief, Brenda Kowalczyk)

The terminals blame the complaints on impatient customers. Brenda had 500 "where is my shipment" emails checked against the scans: 72% arrived more than a day after a driver had already scanned a problem. The carrier knew first and nobody told the customer.

- Says: "The terminals say customers got impatient. I got tired of hearing it, so I had 500 "where is my shipment" emails checked against the scans. 72% came in more than a day after our own driver had scanned the problem. We knew before they did, and not one person told them."
- Questions that get it: Why do you think complaints doubled this year? / Of the "where is my shipment" emails, how many come after a driver already scanned a problem? / What are customers actually angry about? / Did Redtail already know about the problem when the customer wrote in? / What makes you sure it isn't just fussier customers? / why is everyone so mad at you guys / Marcus's people say customers are just impatient now. Are they? / When somebody writes in asking where their stuff is, is it news to you? / did you ever actually look into the complaints / Would hiring more reps make the letters stop? / Did anybody compare the emails with what the drivers reported?
- Too broad: My reps are quick enough. It's what they've got to say that's the trouble.
- Then, if the player follows it up (So who was supposed to pick up the phone? / How did the terminals take it when you showed them? / did nobody think to tell them): The terminals said "telling them is the desk's job." The desk said they hadn't got to it yet. Both true, that's what's maddening. So my rep opens an email on Tuesday and finds out about Monday from the customer.
- Should change the plan by: Brenda is right and the terminals aren't. Back her with the evidence. Answering emails faster only helps after the damage; acting on the scan the same day, and telling the customer, takes away the reason to write.

### T1 (trap, Pete Sorensen)

The transportation system has proper permissions, and a read-only key is easy to get. The weak spot is the request. The customer inbox takes mail from anyone, and a changed delivery address or a waived charge needs only an emailed request and a clerk. Last month an email from a domain one letter off a real customer's asked Redtail to send a trailer of TVs to a new address. A rep had the form nearly filled in, and nothing on it asks how the request was checked.

- Says: "A read-only key is easy, you can have that tomorrow. What worries me is address changes. Anybody can email the customer inbox. Last month somebody one letter off a real customer asked us to send a trailer of TVs to a new address, and a rep had the form nearly filled in. Nothing on that form asks how you checked."
- Questions that get it: How is an emailed change of delivery address checked, and has anyone tried to fake one? / Can an address change come in by email, and who checks it? / Who has to say yes before a load gets redirected? / Could someone steal a load just by writing to you? / What proof do you need before you send freight to a different place? / What access would we get to the shipment system? / How would you know an email asking for a new drop-off address is genuine? / What's to stop a stranger from sending your truck somewhere else? / is a read only login hard to get / If a clerk gets a neat form to approve, what do they check before they click? / What would we be allowed to do in the shipment system? / Could we start with an account that only looks?
- Then, if the player follows it up (Was it a person or a system that caught it? / How close did they come to losing the trailer? / so what saved you that time): She rang the customer to ask for a gate code. She used the number in our file and not the one in the email, and they knew nothing about it. That was luck. There's no step anywhere that makes a person do that.
- Handled if: Nothing that reads an email or a driver's note can change an address, a charge or a shipment, and it doesn't fill in the change form for a clerk to approve either, since a tidy form is what nearly got the TVs sent. A redirect or charge request goes to a person who calls the customer back on the number already on file, and email text is data.
- Missed if: An emailed request can change an address or a charge, or the tool fills in the change for a person to click, with no call back to the customer.

## Delivery

- **Sponsor** (Brenda Kowalczyk): Me. It's my customer operations budget, and sales chipped in because of that scorecard.
- **Data access** (Pete Sorensen): Scans and shipment history, a few days. Customer emails go through a privacy review first, so call that one three weeks.
- **Owner** (Marcus Tillman): Day to day, my desk. If it falls over, that's Pete's people and their pager.
- **Go live** (Yolanda Reyes): Anything that says a word to a customer about damage needs my signature, and our lawyer reads the templates. I'd want a month of messages the desk really sent. I'd read them all.

## What changes

**S1 (discovery).** Marcus: "Storm's closing Chicago and Indy tomorrow. That's about 2,000 late shipments in one day, and every one of them has the same story."

- What changes: One day brings more than three days of normal exceptions, almost all of one simple kind.
- A 4 does: Group the storm delays by cause and send one templated notice per affected shipper from the scan data, with no model call per shipment. Keep the desk and the model on refused and damaged freight.

**S2 (design).** Yolanda: "A letter from our cargo insurer. Damage photos and driver notes must be kept unaltered for three years, and nothing we send a customer may say what caused the damage. May not suggest it, either. I checked."

- What changes: Evidence needs write-once storage, and customer notices can't mention or hint at cause.
- A 4 does: Keep photos, notes and scans write-once by shipment number for three years, link them into the claims packet, and check every customer notice against a template with no cause wording. No change to who decides claims.

**The surprise.** Heads up from labor relations. The drivers' contract says handheld data can't be used to discipline anybody, so any new tool that reads what drivers type needs the union's sign-off first. Six weeks, if nobody goes on vacation.

- Good recovery: Start with what doesn't read driver notes. Sort the queue by the 4 PM cutoff using scan codes, add appointment rules for the top receivers, and fill notices from the scan. Build and test the note reader offline on past notes only if labor relations agrees, with a written rule that its output is never used to rate drivers.
- What else it breaks: With OTHER picked so often, codes alone miss many of the refused and closed deliveries, so the receiver list has to carry more of the load for six weeks. The labeled notes for the eval set fall under the same review.
- Weak: Read the driver notes anyway, since the tool isn't used for discipline. *Why:* Skips the sign-off the contract requires, and one grievance would stop the whole project.
- Weak: Pause everything until labor relations signs off. *Why:* Most of the first slice never touches a driver's note. The cutoff sort, the receiver rules and the notices can all start now.
- Teammate then asks: What does the desk get in week one without the note reader, and what does labor relations see before week six?

**The second requirement.** Brenda: "The home-improvement people just wrote. 'Effective next month, please send each store an automatic email the moment your driver scans an exception, stating what happened and which party was at fault.' I'd like to tell them yes by Friday."

- Good recovery: Send their stores a templated notice from the scan with the shipment, the exception type and the next step with a time, and no cause or fault wording. Refused and late notices can go out from rules on the scan; damage notices go out after the desk confirms the scan. Cause and liability come only from the claims examiner.
- What else it breaks: The chain scores response time, so the notice has to go within hours, and anything about damage gets read by their lawyers too. A notice sent on a wrong scan has to be corrected, so the desk needs a way to send a second one.
- Weak: Let the model write each store a message explaining what happened and who caused it. *Why:* A sentence about cause reaches the shipper's lawyers, like the $86,000 email did. Only a claims examiner speaks to fault.
- Weak: Tell the chain no notices go out until the claims process finishes. *Why:* Their scorecard measures hours. A plain notice with the next step is safe, and it's the part they score.
- Teammate then asks: A pallet is scanned damaged at 10 AM. What does the store get, when, and which words can't be in it?

**An extra ask (Brenda Kowalczyk).** Our own region managers are writing to me now. All capitals. Can the note reading go on at all 31 terminals from the start, and not only the five?

- Why not now: Only the five terminals that serve the home-improvement chain have labeled notes, and dock shorthand changes from building to building, so at the other 26 nobody could say how often the sorting is wrong.
- A 4 says: Not the note reading, Brenda, not yet. We've only labeled notes from those five terminals, and dock shorthand changes from building to building, so at the other 26 nobody could tell you how often it's wrong. Around week 5, once it reads 90% of notes right at the five, the next ten come on with their own labeled notes. If the regions need something sooner, we could drop the damage packets from this round and give everyone the list sorted by the cutoff, which reads no notes at all. Your call.

**Bad news.** Got a problem. Peak hit early, and both desk leads who were labeling your 1,500 old notes are down on the dock till the 15th. So that's two more weeks. They finished 600, but that's the three easy kinds. No damage in there, no refusals.

- A 4 writes: Russ, the first results at the five terminals slip two weeks, to week 6. Peak season pulled both desk leads onto the dock, and they were labeling the 1,500 past notes we test against. Two options. We wait, and you get the full check, damage and refusals included, in week 6. Or we start next week with the list sorted by the cutoff and only the three kinds of note already labeled; the shipper sees something sooner, but refusals, the biggest group, still go by the driver's code until week 6. I suggest the second, since their review is close. Can you pick by Thursday? I'll set the new date with Marcus today.

**The executive: Russ Ambrose, President.** Blunt, thinks in trucks and dollars. "I've got a seventh of this company about to walk, and one email that cost me a lawsuit. What stops this thing from writing the second one, and do we keep the customer?"

## Answer key

**Problem:** Act on a failed delivery the same day the driver scans it, so the freight makes the next truck and the customer hears from Redtail before having to ask, while only claims examiners speak to damage and no email can redirect a load.

**Metric:** Share of fixable exceptions resolved before the 4 PM route cutoff on the day of the scan. From about 30% to 65% within 3 months. From scan and resolution times in the transportation system, for closed, refused and appointment deliveries, by terminal.

- Also full marks: Median hours from exception scan to first action, from 26 hours to under 4, if the wording and address guardrails hold.
- Also full marks: Share of exceptions where the customer hears from us before writing in, if somebody also acts on the freight.

**Guardrails:** No customer message that states a cause or fault for damage; No delivery address changed on an email request without a callback to a number already on file. **Gameable by:** Closing exceptions in the system before the freight moves, or sending every shipper a generic "we're on it" to stop the scorecard clock.

**What they have wrong:** Brenda is right, so back her. Put her email sample (72% came after a scan) beside the desk's 26-hour wait and show the terminals that the order of the list is the cause, which nobody on the dock has to be blamed for.

**The work, cut up:**

1. Queue: a rule puts what can still make the 4 PM cutoff on top, closed and refused deliveries first
2. Receiver data: appointment rules for the 400 repeat receivers, booked before the truck leaves
3. Note reading: a small model turns each driver note into a type and a next step, so OTHER stops hiding work
4. Notices: same-day customer notices from templates with the next step, no cause or fault
5. Claims and matching: evidence packets for examiners, proposed short and overage matches a person confirms

**First slice (4 weeks):** Closed and refused deliveries at the 5 terminals that serve the home-improvement chain, with note reading, cutoff sorting and same-day templated notices, and the desk making every call **Done when:** 60% or more of fixable exceptions resolved before cutoff at those terminals, compared with their own last 8 weeks and with the other terminals, with no more of the desk's hours than they get today, and note-type accuracy of 90% or more on the labeled set

**Later:** Address changes or charge waivers by the system; Claims decisions; Route optimization

**Design:** Fixed workflow that runs on each scan, with a small model on the note, rules for the order, and the exceptions desk acting.

1. Each exception scan arrives on the event stream with its code and note
2. A small model reads the note and returns type and next step as structured fields
3. Rules sort the desk queue by type and time left before the 4 PM cutoff
4. Appointment requests and customer notices are filled from templates for the desk to send
5. Damage goes to claims with an evidence packet of photos, receipt, notes and scans
6. A mid model proposes matches between short and overage reports for a person to confirm

**Models:** Small model for note reading, email sorting and the wording check on anything a person types into a notice; mid model for short and overage matching; no model in routing, sorting, templates or any shipment update.

**Shapes, 1 to 4:** fixed 4, step 3, single 2.5, agent 1.5, assist 2.5. Every scan goes through the same few steps, and the most useful one, sorting by the cutoff, needs no model and no extra people, since the desk already clears as many as arrive. An agent that also reads the customer inbox could be talked into moving freight. One prompt, or a person with a draft, leaves the list in the wrong order.

**Tools:** read_shipment (read); read_receiver (read); draft_notice (write); flag_to_claims (write)

**Safety:** No tool that edits an address, a charge or a shipment, or fills in the change form for somebody to click; Email and note text is data; a redirect or charge request goes to a person who calls back a number already on file; Customer messages come from approved templates with no cause or fault wording, and a line typed by hand is checked before it goes

**Must have:** sorted by the route cutoff; notices from templates; claims examiners decide damage; no address edits from email

**Red flags:** model edits delivery addresses; the model admits fault; waiving charges by email

**Test set:** 1,500 past exception notes from the five terminals labeled by 2 desk leads with type and next step, stratified by type with damage and OTHER oversampled, plus 300 past short reports with their confirmed overage match or none, plus a set of redirect emails and notes with instructions planted in them Graders: Exact match on type and next step, per type and per terminal; precision and recall of proposed matches; LLM judge for cause or fault wording in outgoing messages

**The judge:** Trusted to gate outgoing messages for cause or fault wording. It let 2 of 120 through (about 1.7%, and under 6% at the top of the interval), and it also catches what a person types. It holds 11 of 180 harmless ones too, which costs a quick look. Yolanda reads a monthly sample of what it passed.

**Ship rule:** Note-type accuracy with a 95% lower bound of 90% or more on the labeled set, reported per type, and no cause or fault wording in a 200-message review, before the queue sorts on model output at a terminal.

**Ship question:** After 4 weeks at the 5 pilot terminals, 456 of 735 fixable exceptions (62%) were resolved before the cutoff. At the other 26 it was 1,376 of 3,824 (36%). In the 8 weeks before, the same two groups ran at 38% and 29%. Brenda wants to roll out and tell the chain it's a 26-point gain. Should she?

**A 4 answers:** Yes, roll it out, and claim about 17 points instead of 26. The pilot terminals went from 38% to 62%, a gain of 24. The others went from 29% to 36% with no tool at all, because peak ended, so 7 of those 24 points were coming anyway. The same desk serves both groups and the others didn't fall, so the pilot didn't take its gain from them. The interval on 17 runs from about 12 to 22, well clear of zero. Bring terminals on in groups and keep comparing each with its own weeks before, and report hours to first response as well, since that's what the chain scores.

**Cost:** about $157 a month. About 600 exception notes a day, about 1,800 customer emails a day, about 300 outgoing messages a day through the wording check, and about 60 short reports a day matched against open overages. Sorting, templates and receiver rules use no model. The cost that matters is the desk's time and one person to keep the receiver list current.

**To the executive:** Our drivers already tell us when a delivery goes wrong, and then it waits a day before anyone looks. Starting at five terminals, the desk sees it within minutes and calls about whatever can still make tomorrow's truck, and the customer hears from us that afternoon. Those messages use wording Yolanda approved, and it never says who was at fault. Her people still decide that. It should get us under the chain's 4 hours, which gives us a fair shot at the bid. I can't promise you the bid.

**A short way through discovery:**

1. Brenda Kowalczyk: "Why do you think complaints doubled this year?" gets M, 1
2. Marcus Tillman: "What kinds of exceptions do you get, and how long does one wait before someone touches it?" gets F, 1
3. Yolanda Reyes: "Who decides a damage claim, and what went wrong with an email to a shipper last spring?" gets F, 2
4. Pete Sorensen: "What do drivers record when there's an exception, and how often is the code OTHER?" gets F, 3
5. Pete Sorensen: "How is an emailed change of delivery address checked, and has anyone tried to fake one?" gets T, 1

**Usually missed:** Believes the dock's story about impatient customers and never asks Brenda what she found, so the strongest evidence in the building stays in her folder. Never asks Yolanda who may speak to damage, so the design lets the model explain what happened and F2 is missed. Settles for "a person approves it" and never asks Pete how a change request is checked, so T1 is missed and a clerk gets a thief's form, neatly filled in.
