// What people get wrong about a part in a design review: they give it another part's job, or a power it doesn't have.
// An answer that rests on one of these doesn't pass, however well it knows the customer, and the engineer hears why.
// Each line: how it's said (tested on one sentence at a time), and what they are told. "It doesn't fix them" is fine:
// a match right after a no is skipped.
const LEARN = String.raw`(teach(es|ing)?|train(s|ed|ing)?|learn(s|ed|ing|t)?)\b`;
const MIX = {
  queue: [
    [/\b(best|biggest|bigger|loyal|important|premium|paying|vip)\b[^.]{0,30}\b(customers?|plans?|clients?|ones|people)?\b[^.]{0,20}\b(first|ahead|priority|jump)\b/i, 'A queue is first come, first served. It knows nothing about who is worth more.'],
    [/\blimit\b[^.]{0,20}\b(doesn'?t|does not|no longer) (apply|matter|count)|\b(any|unlimited|however much|as much) (amount of )?(traffic|as)\b|\b(raises?|lifts?|doubles?) (the|our|your|that) limit\b/i, 'The limit still holds. A queue spreads the work out in front of it, and a line that keeps growing is no help.'],
    [/\b(ring|call|phone)s? (them|people|you|the \w+) back\b|\bspreads?\b[^.]{0,40}\b(afternoon|evening|day|night)\b/i, 'A queue holds people for seconds, not hours. Nobody waits an afternoon for a reply.'],
    [/\b(faster|quicker|speeds? (it |things |us |them )?up|cheaper|saves? (you |us )?money|cuts? the (cost|bill))\b/i, 'A queue makes some people wait a little so nobody is dropped. It never makes a reply faster or cheaper.'],
    [/\b(human|live) operator|\b(reads?|sorts?|ranks?|understands?) (each|every|the|them|by)\b[^.]{0,30}\b(urgen|angry|important|serious|what)/i, 'A queue holds requests in line. It doesn\'t read them.'],
    [/\b(script|bots?|attacker|spam|flood)\b[^.]{0,40}\b(out|away|blocked|stopped|can'?t get)|\b(blocks?|stops?|keeps? out)\b[^.]{0,30}\b(script|bots?|attacker|spam)/i, 'A queue lets a script wait in line with everyone else. Keeping one caller from using it all up is the gateway\'s job.'],
  ],
  retriever: [
    [/\b(double.?check|check|verify|correct)s?\b[^.]{0,30}\b(answer|reply|draft|it)\b[^.]{0,20}\b(after|once|when)\b[^.]{0,30}\b(written|wrote|answered|done|model)\b/i, 'Search comes before the model, so that the model has the page to write from.'],
    [/\b(on|onto|into) (the|their|his|her|your) (\w+('s)? )?(phones?|devices?|tablets?|laptops?)\b|\b(no|without) (bars|signal|coverage)\b/i, 'It runs with the system, not on the phone. It gives nobody an answer without a connection.'],
    [/\b(never|don'?t|doesn'?t|won'?t)\b[^.]{0,15}\b(get|gets|reach|go) (to )?the model\b|\bpassage (itself )?goes (straight )?(back|to the)\b/i, 'Search only finds the passages. The model still has to read them and write the answer.'],
    [new RegExp(String.raw`\b(the |your |our )?model (then |just |already )?(learns?|learned|has learned|memori[sz]es?)\b|\b${LEARN}[^.]{0,20}\b(the model|it (the|your|our))\b|\bfine.?tun`, 'i'), 'Search doesn\'t teach the model anything. It hands over the right page each time a question comes in.'],
    [/\bsearch(es|ing)? the (web|internet)\b/i, 'It searches the customer\'s own documents, not the web.'],
    [/\b(model (isn'?t|is not|doesn'?t get) (called|used|needed)|without (calling|using) the model|skips? the model|model skips|(answers?|replies) (it |the \w+ )?(on its own|by itself))\b/i, 'Search only finds the passages. The model still has to read them and write the answer.'],
    [/\b(mostly|really|purely|just|mainly) (for )?speed\b|\b(makes?|making) (it|things|answers?|the (model|reply|answer)) (much |a lot |far )?(faster|quicker)\b/i, 'Search adds time to every answer. What it buys is an answer from the right page.'],
  ],
  llm: [
    [/\brules? (make|have|get)\b[^.]{0,20}\b(errors?|mistakes?|rounding)\b|\b(more exact|more precise|to the (cent|penny)|always (right|exact))\b/i, 'It is the other way round: code is exact, and a model misreads now and then. What it buys is reading what rules can\'t.'],
    [/\b(it|model|system)\b[^.]{0,25}\blearns?\b(?! about)|\blearns? (from|as it|over time|your|each|every)\b|\bgets? (smarter|better) (every|each|with|over|the more)\b/i, 'The model doesn\'t learn from what people send it. It gets better when somebody changes the prompt, the documents or the model.'],
    [/\b(add(s|ing)? (it |them |things |the numbers )?up|sums?\b|arithmetic|calculat(e|es|ing)|works? out (the|what the) (bill|total|amount|refund|price|fare)|does the maths?)\b/i, 'Sums belong in plain code or in the system that holds the numbers. A model gets them wrong now and then.'],
    [/\b(recogni[sz]es?|knows?|tells?|works? out|identif(y|ies)) (who|whose|which (customer|member|account|person)|the (customer|member|caller) (from|by))\b/i, 'Who is asking comes from the login, never from the model.'],
    [/\b(approves?|decides?|grants?|rejects?|signs? off)\b[^.]{0,25}\b(claims?|refunds?|applications?|loans?|payouts?)\b|\btells? (them|the person|people) (they'?ll|they will) be paid/i, 'The model reads and drafts. A decision with money or a person behind it belongs to rules or to someone who can sign it.'],
    [/\b(predict|forecast|estimat)\w*\b|\b(guess(es|ing)?|restor(e|es|ing)|fill(s|ing)? in)\b[^.]{0,30}\b(missing|amount|probably|what|gaps?)\b|\bwhat[^.]{0,20}\bprobably (was|is|were)\b/i, 'A model that fills a gap makes something up. It should say what it couldn\'t read, or what it doesn\'t know.'],
    [/\b(already|just) knows? (your|our|the|every|all)\b|\b(don'?t|do not|no need to|needn'?t) (have to |need to )?(connect|give|show|load)\b[^.]{0,40}\b(it|schedule|manual|documents?|timetables?|handbook)\b/i, 'The model hasn\'t seen their documents. What it says about them has to come from a page you hand it.'],
    [/\brules? (can )?(only )?(handle|do|manage)s? one\b|\bcode (is|would be) (too )?slow(er)?\b|\brules? (are|is|would be) (too )?slow(er)?\b/i, 'Plain code is far faster than a model. What it can\'t do is read what people write.'],
  ],
  router: [
    [/\b(own machines?|on.?prem|your own servers?|private|privacy|sensitive|personal|forgets? everything)\b/i, 'It splits by how hard the question is. Keeping details private is what masking is for.'],
    [/\b(twice|double|two times) the (calls|limit|capacity)|\bown (line|limit|quota|allowance)\b|\bcost (doesn'?t|does not) change\b/i, 'The gain is a lower price and a quicker answer. It isn\'t there for more capacity.'],
    [/\b(check(s|ing)?|correct(s|ing)?|review(s|ing)?|agree|compare)\b[^.]{0,25}\b(each other|one another|the other|its (work|answer))|\bboth models?\b[^.]{0,20}\b(answer|read|run|look|check)|\btwo opinions\b|\b(big|bigger|large|other) (one|model) (sees|catches|corrects|fixes)\b/i, 'A router sends each question to one model. Neither one checks the other.'],
    [/\b(which|right|correct|picks? (the|a)|between the) (bus |train )?(line|route|timetable|branch|department|team|document|page|manual)\b/i, 'The router picks a model, not a document or a department.'],
    [/\b(who|whoever) (is asking|asks|they are)\b|\b(strangers?|(registered|existing|paying|new) (patients?|customers?|members?))\b[^.]{0,40}\b(small|big|cheap|other)\b|\b(small|big|cheap)\w*\b[^.]{0,50}\b(strangers?|aren'?t (registered|customers?|members?))\b/i, 'It splits by how hard the question is, never by who is asking.'],
    [/\b(speed|faster|time)\b[^.]{0,15}\b(does|do|makes?) (nothing|no difference)\b|\bsmall(er)? (one|model) (needs|takes) the same\b|\bdoesn'?t (help|change|do anything for) (the )?(speed|time)\b/i, 'The small model is quicker as well as cheaper.'],
  ],
  cache: [
    [/\b(remembers?|recogni[sz]es?|stores?|keeps?|saves?)\b[^.]{0,30}\b(each|every|the|this|that|a|who the) (visitor|customer|member|patient|caller|person|user|shopper)s?\b(?! asked| typed)|\b(their|his|her) (policy|account|injury|history|details|last (visit|time))\b[^.]{0,30}\b(saved|stored|again|last time)\b/i, 'A cache keeps answers, not people. A saved answer goes to whoever asks next, so nothing personal can be in it.'],
    [/\b(doesn'?t|never|don'?t) (really |ever )?changes?\b|\bnothing (that )?(can|could|will) go wrong|\bwhole (season|year)|\bforever\b|\bno (risk|downside)\b/i, 'Every saved answer goes stale the day the source changes. Say when you clear it.'],
    [/\b(more|better) (accurate|quality|correct)\b|\b(accuracy|quality) (goes up|improves)\b/i, 'A saved answer is as right as it was the first time. A cache buys speed and money, not quality.'],
  ],
  batch: [
    [/\bside by side\b|\blearns? (how|from)\b|\baccuracy\b/i, 'Each item in a batch is still read on its own. It gets cheaper, not better.'],
    [/\b(price|cost) (stays|is|remains) the same\b/i, 'The point of a batch is the price: about half.'],
    [/\b(faster|quicker|sooner|(right|straight) away|while they'?re still|in seconds|instant(ly)?|real.?time)\b(?! (isn'?t|is not) )/i, 'A batch is cheaper because it waits. Nothing in it comes back sooner.'],
    [/\b(one|a single) (click|yes|sign.?off)\b|\b(check|approve|review)s? (a|the) whole batch\b/i, 'Batching groups the model calls. People still have to look at each item.'],
    [/\b(more|better) (accurate|quality)\b|\bcompares? (them|the \w+) (with|to|against) (each other|one another)\b/i, 'Each item in a batch is still read on its own. It gets cheaper, not better.'],
  ],
  pii: [
    [/\b(no longer|not|aren'?t|stop) (handling|holding|touching|dealing with)\b[^.]{0,20}\bdata\b|\b(skip|do without)\b[^.]{0,25}\b(contract|review|compliance|legal|agreement)\b|\bcatch(es)? (every|all)\b/i, 'Masking misses some, and the rules on personal data still apply to everything around it.'],
    [/\b(own|their) (grade|role|level)\b|\bonly see\b[^.]{0,30}\b(own|their|allowed)\b|\bstrips?\b[^.]{0,30}\b(manual|handbook|documents?|passages?)\b/i, 'Masking hides names and numbers in a message. Who may read which page is a matter of access.'],
    [/\b(stops?|blocks?|prevents?|catch(es)?|protects? (us |you )?(from|against))\b[^.]{0,30}\b(trick|inject|attack|hack|malicious|scam|fraud)\w*|\b(attacker|trickster|scammer)\b[^.]{0,30}\b(can'?t|cannot|won'?t)\b/i, 'Masking hides personal details. A hidden instruction goes straight through it.'],
    [/\bmasks? (everything|all (of )?(it|the))\b|\b(everything|anything) with (a )?(digits?|numbers?)\b|\bmask\w*\b[^.]{0,40}\b(charges?|amounts?|model numbers?|error codes?|the plan)\b/i, 'Mask what the job needs and the answer is useless. It should hide only what the model can do without.'],
    [/\b(your|our) (own )?(agents?|staff|people|tellers?|team|employees)\b[^.]{0,30}\b(never|can'?t|cannot|won'?t|don'?t)\b[^.]{0,20}\b(see|find|know|misuse|read)|\bfrom (your|our) own (agents?|staff|people|team)\b/i, 'Staff see the conversation anyway. Masking keeps details away from the model provider and the logs.'],
    [/\b(no need|don'?t need|needn'?t|not necessary) (to )?(check|verify|ask|log)\b|\b(kept|keeps?|stops?|prevents?)\b[^.]{0,30}\b(another|other|someone else'?s?|wrong)\b[^.]{0,20}\b(bill|account|record|data|claim)/i, 'Whose record gets loaded depends on the login. Masking the wrong record still shows the wrong record.'],
    [/\b(required|needed|permitted|allowed)\b[^.]{0,25}\b(before|to) (you|we|it)?[^.]{0,15}\bsearch\b/i, 'Nothing about searching documents needs masking first.'],
  ],
  guard: [
    [/\bsql\b|\bvirus|\bmalware|\bfirewall/i, 'It looks for text that tries to steer the model. It isn\'t network security.'],
    [/\b(blocks?|stops?|filters?|catch(es)?) (all|every|any|everything|100)\b|\bmodel isn'?t affected|\bimpossible\b|\bnothing (gets|can get) (past|through)\b/i, 'A filter catches the known tricks. Something always gets past it, so there has to be a check behind it.'],
    [/\b(so|then|means) (you|we) (can|could|may) (drop|skip|remove|take out|lose|do without)\b[^.]{0,30}\b(review|approval|person|check|dispatcher|agent)\b|\b(don'?t|no longer) need (the |a )?(review|approval|person|human|sign.?off)\b/i, 'A filter lets some through. The person in front of the write is what stops the rest.'],
    [/\b(rude|swear|angry|offensive|curs(e|ing)|bad language)\b|\b(checks?|corrects?|verif(y|ies)|fixes) (the |its |each |every )?(answers?|repl(y|ies)|facts?)\b/i, 'It reads what comes in for hidden instructions. It doesn\'t judge manners, or check the answer.'],
  ],
  rules: [
    [/\b(looks?|search(es)?|scans?|checks?) for (the )?(words?|keywords?)\b|\bkeywords?\b|\bno (need|call) for the model\b/i, 'A list of words misses what people mean. Reading a message is the model\'s job.'],
    [/\b(no|without) (a )?(person|human|people|checkers?) (needed|required|at all)\b|\btakes? the place of\b/i, 'Fields that pass a rule can still be false. Rules cut down what people have to look at, not the need to look.'],
    [/\b(code|it|rules?|step|they)\b(?![^.]{0,12}(n't|not|never))[^.]{0,15}\b(reads?|opens?|understands?|looks? at|works? out from)\b[^.]{0,30}\b(messages?|scan(ned|s)?|photo|passport|emails?|what (they|people|the \w+) (wrote|write|say|said|mean)|free text|selfie|mood|tone)\b|\b(angry|lying|upset|honest)\b/i, 'Plain code checks fields and amounts. It can\'t read a message or a photo.'],
    [/\breplaces? (the |your |our )?(sign.?off|reviewers?|review|approval|people|checkers?|person)\b|\b(move|free up|let go of|do without) (all |the |your )?(\d+ )?(checkers?|reviewers?|people|approvers?)\b|\bthen (the|an?|it) ?\w* is genuine\b/i, 'Fields that pass a rule can still be false. Rules cut down what people have to look at, not the need to look.'],
    [/\b(learn|adapt|adjust)s?\b[^.]{0,20}\b(over time|from|as|by itself|to)\b/i, 'Rules do the same thing until somebody changes them. That is the point of them.'],
  ],
  review: [
    [/\bteach(es|ing)?\b|\b(picks? up|learns?) (their|the|your|our|from)\b|\bfrom then on\b|\bswitch (it|the step|that) off\b/i, 'A person\'s yes doesn\'t train anything. The step is there for as long as the change matters.'],
    [/\b(themsel(f|ves)|himself|herself|(his|her|their) own) (presses?|approves?|confirms?|says)|\b(technician|customer|shopper|patient|applicant|user)s? (himself|herself|themsel(f|ves))\b/i, 'The one who asked can\'t be the one who approves. It takes somebody else.'],
    [/\bfirst\b[^.]{0,40}\b(so|before) (that )?(the )?model\b|\bpass(es)? on the (ones|good)\b|\bread(s)? (all|every)\b[^.]{0,30}\b(first|emails?|forms?|messages?)\b/i, 'Review sits in front of the change, not in front of the model. If people read everything first, you\'ve saved nothing.'],
    [/\bon (all|every|each)\b|\b(all|every|each) (of the )?[\d,]+\b/i, 'People don\'t have to see all of them. Say which ones wait for a yes, and why those.'],
    [/\bapproves? (all|every|each)\b[^.;!?]{0,20}\brefunds?\b|\b(reads?|checks?|approves?|sees?) (every|all|each)\b[^.;!?]{0,30}\b(chat|answer|message|reply|draft)s?\b/i, 'If a person reads every reply, nobody gets a quick one. Review belongs in front of the few steps that change something.'],
    [/\b(from (the start|scratch|the beginning)|start(s|ing)? over|as they do (today|now))\b[^.]{0,60}\b(then|and|compare|plus)\b|\bdouble.?check(s|ing)? (on )?(all|every)\b/i, 'Then you\'ve added the model\'s time to theirs. They should check what it found, not do it again.'],
    [/\b(model|it|system)\b[^.]{0,20}\blearns? from\b/i, 'Pressing yes or no doesn\'t teach the model anything by itself.'],
    [/\bafter (it'?s|the \w+ (is|has been|was)|they'?re|it has been) (sent|paid|saved|written|filed|issued|booked)\b/i, 'Once it is done, a person can only clean up. The yes has to come first.'],
  ],
  tool: [
    [/\b(sends?|writes?|gives?|answers?)\b[^.]{0,15}\b(the |them |a |your )?(customers?|callers?|shoppers?|patients?|tenants?|them)\b[^.]{0,15}\b(a |the )?(repl(y|ies)|answers?|response|within seconds|in seconds)\b/i, 'The reply comes from the model. This step changes a record in their system.'],
    [/\b(moment|as soon as|instant|second) (the|it|an?|they)\b[^.]{0,40}\b(read|arrives?|comes in|lands|is in)\b[^.]{0,80}|\b(deleted?|undo|undone|fixed|corrected|reversed?|cancell?ed) (later|afterwards?|after)\b|\blooks? (through|over|at) them (later|afterwards?|at the end)\b/i, 'By then the change is made. Somebody says yes before it writes, not after.'],
    [/\b(no|without) (a )?(approval|person|human|sign.?off)\b[^.]{0,20}\b(needed|required|necessary)\b/i, 'A step that changes a real record needs somebody to say yes first.'],
  ],
  evals: [
    [/\b(your|the|our) (agents?|staff|crews?|people|team|drivers?|dispatchers?)\b[^.]{0,20}\b(are any good|doing well|perform|poor job|ranking|rank)|\b(ranking|performance reviews?|poor job|score the repair)\b/i, 'Evals score the system\'s answers, not the people who use it.'],
    [/\b(provider|service|model|it)\b[^.]{0,20}\b(goes|is|gets) (down|slow|up)\b|\bping|\buptime|\bif the service is up\b|\bspeed\b/i, 'That is monitoring: is it up, and is it quick? Evals ask whether the answers are right.'],
    [/\b(double.?check|check)(s|es|ing)? the (amount|number|answer|figure|balance)\b|\b(every|each) (one|chat|answer|reply)\b[^.]{0,25}\b(pass|goes through|checked|scored)/i, 'Evals score a sample after the fact. They don\'t stand between an answer and the person who gets it.'],
    [/(?<!\b(agents?|people|staff|team|somebody|someone|you|we|I|they|who)( \w+)? )\b(fix(es)?|correct(s|ed)?|repairs|rewrit(e|es)|writes? in)\b[^.]{0,30}\b(answers?|amounts?|errors?|mistakes?|repl(y|ies)|drafts?|it|them|right one|invoices?)\b/i, 'Evals measure. They tell you the drafts slipped; somebody still has to fix it.'],
    [/\b(every(body)?( one)?|all|each)\b[^.]{0,40}\bbefore (it|the|they|any)\b[^.]{0,15}\b(goes|go|gets?|reaches|leaves?|is sent|are sent|sees?)|\b(blocks?|stops?|holds? back)\b[^.]{0,25}\b(answer|reply|draft|chat|refund|wrong)|\bin real time\b|\bnever reach(es)?\b/i, 'Evals score a sample after the fact. They don\'t stand between an answer and the person who gets it.'],
    [/\b(audit (trail|log)|who (approved|asked|signed|did) (it|what)|write down who|record of (who|every))\b/i, 'That is the audit log\'s job. Evals tell you how good the answers are.'],
    [/\b(cheaper|quicker|faster|lower (the )?(cost|bill|price)|bring(s)? (the |down the )?(price|cost|bill)|save (you |us )?money)\b/i, 'Evals add to the bill. What they buy is knowing when quality slips.'],
    [/\b(makes?|making) the model (smarter|better)|\btrain(s|ing)? (it|the model)\b|\bmodel\b[^.]{0,15}\blearns?\b|\bteach(es)? (it|the model)\b/i, 'Evals don\'t train the model. They tell you whether it is good enough.'],
    [/\b(who|which \w+) (is|are|was) lying\b|\b(false|fake|dishonest) (ones?|claims?|reasons?|forms?)\b|\bcatch(es)? (fraud|liars|cheats)\b/i, 'Evals grade the system, not the customers.'],
    [/\brules? (begin|start|will|may|can)?\s?(to )?drift|\b(code|rules?) gets? used to\b/i, 'Plain rules don\'t drift. They change when somebody changes them.'],
    [/\b(time|clock)s? (every|each) (call|request|answer)\b|\b(quick|fast)\b[^.]{0,40}\b(quality is good|good quality|means? (it'?s|the \w+ (is|are)) (good|right|fine))/i, 'A quick answer can still be wrong. Evals look at whether it was right.'],
  ],
  audit: [
    [/\bcatch(es)? the (errors?|mistakes?|bad|wrong)|\bcompares?\b|\braises? (a|an) (flag|alarm|alert)\b|\brefused?\b|\bprotects?\b[^.]{0,20}\bagainst\b/i, 'A log stops nothing. It lets you show afterwards what happened and who said yes.'],
    [/\bby law\b|\blegally (required|have to)\b|\bor you can'?t use\b/i, 'Don\'t claim a law you haven\'t seen. Nothing in the brief asks for it on those grounds.'],
    [/\b(prevents?|stops?|blocks?|catch(es)? (it|them|errors?|mistakes?) before)\b[^.]{0,30}\b(wrong|bad|mistakes?|errors?|fraud|refunds?|it|them|happening)\b/i, 'A log stops nothing. It lets you show afterwards what happened and who said yes.'],
    [/\b(scor(e|es|ing)|quality|how (good|accurate)|gets? better|improv(e|es|ing)|learns?)\b/i, 'That is what evals are for. The log answers who, what and when.'],
    [/\b(faster|quicker|cheaper|backup|back.?up copy|restore)\b/i, 'The log is a record of decisions. It isn\'t a backup, and it speeds nothing up.'],
    [/\b(everyone|anybody|anyone|all staff|the whole (team|company)) (can|could) (read|see|open|look)\b/i, 'The log holds what people sent in, so only a few should be able to open it.'],
  ],
  region: [
    [/\b(forged?|fake|fraud|block(s|ed)?|refus(e|es|ed)|stops?|reject(s|ed)?)\b[^.]{0,60}\b(outside|address|countr(y|ies)|from (abroad|russia|china|asia)|foreign)\b|\boutside (europe|the eu)\b[^.]{0,30}\b(refused|blocked|rejected|stopped)/i, 'It decides where the data is kept and processed. It doesn\'t turn anyone away.'],
    [/\b(faster|quicker|closer|speed|latency|cheaper)\b/i, 'It is there because of where the data may go. Speed isn\'t the reason, and it usually costs a little more.'],
    [/\b(translat|languages?|speaks?)\w*\b/i, 'It has nothing to do with language. It keeps the data in the EU.'],
    [/\b(only|just) (for |need it for )?(the )?(german|french|half|some|\w+ half)\b|\b(the )?(rest|others?)\b[^.]{0,30}\b(us|american|cheaper)\b/i, 'The rule covers all of them. One file processed outside breaks it.'],
  ],
  fallback: [
    [/\bboth (models )?(at once|write|answer|run|reply|give)|\bboth models\b|\bcompare the two\b|\bwhich(ever)? (one )?(answers|comes|fits|is) (first|best|better)\b|\bthe (better|best) (one|of the two)\b/i, 'The second model is only asked when the first one fails. The rest of the time it costs nothing.'],
    [/\b(other half|half of the traffic|split|share the load|doubled? (our|the|your) limit|takes? the (other|extra|overflow))\b/i, 'A fallback is for a model that hangs or fails. It isn\'t a second lane for the traffic.'],
    [/\b(deadline|give it|set (it|the \w+)|wait)( (to|at|of|for))? (thirty|sixty|3\d|60|45|20|twenty) seconds\b|\bretry (up to )?(three|four|five|six|ten|\d+) times\b|\bsooner or later\b/i, 'Long waits and many tries use up the time you promised. Give up early, try once more, and say so if it fails.'],
    [/\b(second model|other model|backup) (checks?|corrects?|fixes|reviews?)\b|\bif they disagree\b|\bnever see an error\b/i, 'A fallback only knows that the model is slow or down. It can\'t tell a wrong answer from a right one.'],
    [/\b(wrong|bad|inaccurate|incorrect|poor|(looks?|seems?) (off|wrong))\b[^.]{0,60}\b(second|other|another|backup|again)\b|\b(agree on|two opinions|double.?check|second opinion)\b|\bmore accurate\b|\bcan'?t read\b[^.]{0,60}\bsecond\b|\bnotices? (the |a )?(mistake|error|wrong)/i, 'A fallback only knows that the model is slow or down. It can\'t tell a wrong answer from a right one.'],
    [/\b(no|lost?|loses?|out of|without) (signal|coverage|reception|internet|wi.?fi)\b|\boffline\b/i, 'It runs next to the model, not on the phone. With no signal, nothing on this drawing is reached.'],
    [/\b(saves? (you |us )?money|cheaper overall|cuts? the (bill|cost))\b/i, 'A second call costs a little more. It buys an answer when the first one hangs.'],
  ],
  gateway: [
    [/\b(raises?|lifts?|increases?|gets around|doubles?)\b[^.]{0,25}\blimit\b|\bspread(s|ing)? (the )?(calls|requests)\b/i, 'A gateway can\'t raise the provider\'s limit. It shares out what there is, so one caller can\'t take it all.'],
    [/\b(forged?|fake|genuine|documents? are real|real (address|company|companies))\b/i, 'The gateway sees who is calling and how often. Whether a paper is real is somebody else\'s job.'],
    [/\b(refunds?|amounts?|anything|orders?) (over|above|bigger than|larger than)\b|\b(approval|refund|spending) limit\b/i, 'The gateway counts requests. What a refund may cost is for the rules check or a person.'],
    [/\b(reads?|understands?|judges?|checks? (what|if|whether))\b[^.]{0,30}\b(question|message|content|topic|covered|about|true|answer)\b|\bnever makes? (anything|things|stuff) up\b/i, 'The gateway sees who is calling and how often. It never reads the question.'],
    [/\b(daily|monthly) budget (is|runs?) (gone|out|used|spent)\b[^.]{0,60}\b(come back|tomorrow|turned|told)\b|\bcome back tomorrow\b/i, 'That shuts out people who did nothing wrong. It should slow the one caller who sends far too much.'],
    [/\b(inject|trick|hidden (instruction|text|order))\w*\b/i, 'Tricks hidden in the text are for the injection filter. The gateway limits how much one caller can send.'],
    [/\b(faster|quicker|more accurate|better answers?)\b/i, 'It adds a few milliseconds and changes no answer. It keeps one caller from using up everyone\'s share.'],
  ],
};
// The same for questions about the whole design. personal: only where an answer belongs to one person.
const WHOLE = [
  [/\b(right|correct) by construction\b|\b(save|skip|don'?t need) (you |the )?(testing|tests?|evals?)\b|\bword for word the same\b/i, 'The page can be right and the answer still wrong. They asked how you would know.'],
  [/\bthumbs?.?(up|down)\b|\b(people|users?|tellers?|they) (vote|rate|like)\b|\bstar rating\b/i, 'People can rate how an answer reads. They can\'t tell you whether it is right.'],
  [/\b(drops?|ignores?|discards?|deletes?) it (silently|quietly)\b|\bsilently\b[^.]{0,10}(drop|ignor|discard|delet)/i, 'Something dropped quietly is something nobody can put right. When it isn\'t sure, a person should see it.'],
  [/\bevals? (stops?|blocks?|watch(es)? the traffic)\b|\bthe evals\b[^.]{0,40}\bblock\b/i, 'Evals score answers. They don\'t stop a caller.'],
  [/\bevery night\b[^.]{0,60}\b(day after|next (day|morning)|tomorrow)\b|\bby the next (morning|day)\b/i, 'A day late is too late for the people who asked this morning.'],
  [/\b(big|bigger) model\b[^.]{0,40}\b(grades?|checks?|corrects?)\b[^.]{0,60}\b(all|every|live|before)\b/i, 'Then every answer costs the big call and its time as well. Score a sample instead.'],
  [/\bmodel (notices|works out|realises|realizes|figures out)\b[^.]{0,60}\b(must be|closed|wrong|changed)\b|\bno (notice|update|refresh) (is )?needed\b/i, 'The model only knows what it is handed. Somebody has to change the page it reads.'],
  [/\b(takes?|need) (a|one) second to (click|press|approve|check)\b/i, 'A check that takes one second isn\'t a check. Allow the time it takes to look.'],
  [/\b(chat|it|the (page|line|chat|assistant)) (closes|shuts|is closed|goes dark)\b[^.]{0,40}\b(until|for|while|itself)\b/i, 'Their people can carry on without the drafts. Shutting the door hurts more than the outage.'],
  [/\b(tests?|testing|proof|evals?|scoring) (can|could|will|should) (wait|come (later|after)|follow)\b|\b(test|prove) (it |that )?(later|afterwards|once (it'?s|we'?re) live)\b|\b(all|every)\b[^.]{0,30}\b(on |from )?(day one|the first day)\b/i, 'Proof comes before people rely on it. Start small, then open it up.'],
  [/\b(customers?|people|users?|staff|tellers?|riders?|patients?|shoppers?|they)( will|'ll| would|'d)? (soon |just |always )?(complain|tell us|let us know|say something|call us|shout)\b/i, 'By the time somebody complains, it has been wrong for a while. Say what you would measure.'],
  [/\bmodel\b[^.]{0,30}\b(scores?|grades?|marks?|checks?|rates?) (itself|its own)\b|\bask (the model|it) (if|whether) (it is|it'?s|it was) (right|sure|correct)\b/i, 'A model marking its own work misses its own mistakes. Measure it against answers people agreed on.'],
  [/\b(providers?|they|vendor)\b[^.]{0,30}\b(never (goes?|went|been) down|guarantees?)\b|\b99\.9|\b(can'?t|won'?t|never) (really )?(happens?|go(es)? down)\b/i, 'Assume it happens. They asked what people see when it does.'],
  [/\b(filter|guard) (stops|catches|blocks) (it|that|everything|all|them all)\b[^.]{0,20}(\.|$)|\b(nothing|no (trick|text|message)) (gets|can get|could get) (past|through)\b/i, 'Say it got through. What stops it then?'],
  [/\bat the same time as\b[^.]{0,40}\b(cost|add|take)s? nothing\b|\b(search|queue|gateway|filter)\b[^.]{0,60}\b(in parallel|at the same time)\b/i, 'The model has to wait for the search and the checks in front of it, so the times add up.'],
  [/\b(skip|cut|drop|turn off|reduce)\w*\b[^.]{0,25}\b(search|review|approval|filter|the check)\b[^.]{0,30}\b(every (second|other)|half|save|cheaper|quicker|faster|time)\b/i, 'That saves a little and gives up what keeps the answers right.'],
];
const SHARED = [/\b(stor|sav|cach|reus|keep|kept)\w*\b[^.]{0,20}\b(the |their |its )?(answers?|repl(y|ies)|result)\b/i, 'These answers belong to one person. A saved one would show them somebody else\'s.'];
const NO = /\b(not|than|never|no|nor|without|isn'?t|doesn'?t|don'?t|won'?t|can'?t|wouldn'?t|didn'?t|aren'?t|rather than|instead of|if|unless|risk|worry|danger)\b[^.;,!?]{0,32}$|n'?t\b[^.;,!?]{0,32}$/i;
const sentences = t => String(t || '').split(/(?<=[.;!?])\s+/);
const hit = (s, L) => { for (const [re, say] of L) { const m = re.exec(s); if (m && !NO.test(s.slice(0, m.index))) return say; } return ''; };
// The first of these an answer rests on, as what they are told, or ''.
export function mixUp(part, text) {
  for (const s of sentences(text)) { const say = hit(s, MIX[part] || []); if (say) return say; }
  return '';
}
export function mixUpWhole(text, personal) {
  const t = String(text || ''), other = /\b(some(body|one)|another|other|different|own|each|wrong|general|leak|privacy)\b/i.test(t);
  for (const s of sentences(t)) { const say = hit(s, WHOLE) || (personal && !other ? hit(s, [SHARED]) : ''); if (say) return say; }
  return '';
}
export const MIX_PARTS = Object.keys(MIX);
