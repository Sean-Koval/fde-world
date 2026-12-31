// The big crate of each job at the Docks: the part of the work that is too much to sail whole. The player cuts it. Data only;
// core/docks-plan.js puts it into a voyage. Every company here is fictional.
//
// B(crate, days, whole, rest, layers, slices)
//   crate   the job's own crate that stands for the build (docks-jobs.js); a slice takes its days
//   days    how long the whole thing takes
//   whole   [short name, label] of the uncut crate, rest: the same for what a slice leaves over
//   layers  [the first layer's short name and label, the second's]: a cut that gives nobody anything until both are done
//   slices  two slices somebody could use from end to end. Which one the release needs is up to the voyage: who says it, what
//           they say, and why that slice is the one. The words never name the slice, so you have to read them.
const S = (short, label, who, says, why) => ({ short, label, who, says, why });
const B = (crate, days, whole, rest, layers, slices) => ({ crate, days, whole, rest, layers, slices });

export const CUTS = {
  invoices: B('match', 10, ['All invoices', 'Match every type of invoice'], ['Other types', 'Match the other invoice types'],
    [['Rules for all', 'Write the match rules for every type'], ['Checks for all', 'Run the checks for every type']], [
      S('Packaging', 'Match packaging invoices', 'Purchasing lead', 'Boxes and jars are half of the pile, and that desk works late every month end. Start with the pile.', 'Boxes and jars are half the pile, so that desk feels the first release at once.'),
      S('Haulage', 'Match haulage invoices', 'Purchasing lead', 'Boxes and jars are half the pile, but they always add up. We paid two truck firms twice last quarter, and that has to stop first.', 'The double payments were to truck firms. The bigger pile already adds up.')]),
  telecom: B('prompt', 9, ['All drafts', 'Draft replies for every product'], ['Other products', 'Draft replies for the other products'],
    [['Tone and rules', 'Write tone and rules for every product'], ['Drafts for all', 'Turn the rules into drafts for all']], [
      S('Mobile drafts', 'Draft replies on mobile plans', 'Team lead', 'The people who answer about phones have the longest queue and sit together on one floor. They want to go first.', 'The team that answers about phones has the longest queue and asked to go first.'),
      S('Home drafts', 'Draft replies on home internet', 'Team lead', 'The phone team is retraining until spring, so leave them out. The router people are ready on Monday.', 'The router people can start on Monday. The phone team can\'t use anything until spring.')]),
  claims: B('prompt', 9, ['All claims', 'Summarise every type of claim'], ['Other claims', 'Summarise the other claim types'],
    [['Templates', 'Lay out a summary for every claim type'], ['Fill them in', 'Fill the layouts from the files']], [
      S('Car claims', 'Summarise car claims', 'Claims manager', 'Eight in ten new claims come from the road, and that desk is four days behind.', 'Eight in ten claims come from the road, and that desk is the one falling behind.'),
      S('Home claims', 'Summarise home claims', 'Claims manager', 'Road claims are short, a page or two. A burst pipe is ninety pages, and that is where my people lose their mornings.', 'The long files are burst pipes and roofs. That is where the reading hours go.')]),
  nda: B('classify', 9, ['All NDAs', 'Classify clauses in every kind of NDA'], ['Other NDAs', 'Classify the other kinds of NDA'],
    [['Clause list', 'Describe every clause for every kind'], ['Flag them all', 'Flag clauses from the full list']], [
      S('Supplier NDAs', 'Classify clauses in supplier NDAs', 'Practice manager', 'Forty of the sixty come from firms that sell to us, and they all look alike. Nobody enjoys them.', 'Two thirds of the pile comes from firms that sell to the firm, so that is where the hours are.'),
      S('Partner NDAs', 'Classify clauses in joint venture NDAs', 'Practice manager', 'The ones from firms that sell to us are harmless. We were burned twice this year on papers for joint projects.', 'Both bad surprises this year were in papers for joint projects.')]),
  clinic: B('flow', 10, ['All replies', 'Reply to every kind of text'], ['Other texts', 'Reply to the other kinds of text'],
    [['Every wording', 'Write the wording for every reply'], ['Send logic', 'Work out when to send which wording']], [
      S('Moved bookings', 'Reply to texts that move a booking', 'Clinic manager', 'Most texts say some form of "I can\'t make it on Tuesday". Each one takes the desk six minutes.', 'Most texts are people who can\'t make their time, and each costs the desk six minutes.'),
      S('Finding us', 'Reply to texts on hours and directions', 'Clinic manager', 'We change times by phone, and I want to keep it so. What swamps us is people asking when we open and where to park.', 'The clinic keeps changes of time on the phone. Opening hours and parking are what swamp the desk.')]),
  kyc: B('rag', 9, ['All answers', 'Cited answers for every policy'], ['Other policies', 'Cited answers for the other policies'],
    [['Search page', 'Build the search page for every policy'], ['Write answers', 'Write the cited answers behind it']], [
      S('Company rules', 'Cited answers on company accounts', 'Team lead', 'A private customer takes ten minutes. A firm with owners in three countries takes a day, and that is where we look things up.', 'The lookups come from firms with owners in several countries, not from private customers.'),
      S('Personal rules', 'Cited answers on personal accounts', 'Team lead', 'Two specialists handle the firms and know the rules by heart. The other thirty of us open accounts for people.', 'Thirty of the analysts open accounts for people. The two who handle firms know the rules already.')]),
  returns: B('sort', 9, ['All returns', 'Sort returns from every department'], ['Other goods', 'Sort returns from other departments'],
    [['Reason lists', 'Write a reason list for every department'], ['Sort by list', 'Sort every return by its list']], [
      S('Clothes', 'Sort returns of clothes', 'Store director', 'Shoes and coats come back by the truckload, and the season is over before we have put them on sale again.', 'Shoes and coats come back in the biggest numbers and lose their season while they wait.'),
      S('Homeware', 'Sort returns of homeware', 'Store director', 'Shoes and coats go straight back on the rail. It\'s lamps and plates that nobody knows what to do with.', 'Shoes and coats sort themselves. Lamps and plates are the ones that pile up.')]),
  freight: B('extract', 9, ['All fields', 'Read fields from every kind of document'], ['Other papers', 'Read fields from the other documents'],
    [['Map the fields', 'Map the fields on every document'], ['Read the fields', 'Read all documents with the map']], [
      S('Sea papers', 'Read fields from sea freight papers', 'Head of operations', 'Anything off a ship has all 14 fields and three stamps on it. One of those takes as long as five from a truck.', 'What comes off a ship takes five times as long to type, so that is where the hours are.'),
      S('Road papers', 'Read fields from road freight papers', 'Head of operations', 'We hand the ship side to an agent from next month. What stays with us comes in by truck.', 'The ship side goes to an agent next month. The work that stays comes in by truck.')]),
  outages: B('triage', 9, ['Whole grid', 'Triage reports from the whole grid'], ['Other districts', 'Triage reports from other districts'],
    [['Urgency rules', 'Write urgency rules for every district'], ['Apply the rules', 'Sort all reports by those rules']], [
      S('Coast reports', 'Triage reports from the coast', 'Storm planner', 'The wind comes off the sea. Three storms in four hit the shore first and hardest, and most people live there.', 'Three storms in four hit the shore first, and most customers live there.'),
      S('Hill reports', 'Triage reports from the hills', 'Storm planner', 'The shore lines went underground last year, so storms hardly touch them. Up the valley a fallen tree still cuts off a village.', 'The shore lines are underground now. The valley still loses whole villages to one tree.')]),
  priorauth: B('draft', 10, ['All letters', 'Draft letters for every treatment'], ['Other letters', 'Draft letters for other treatments'],
    [['All the forms', 'Build letter forms for all treatments'], ['Fill the forms', 'Fill every form from member data']], [
      S('Scan letters', 'Draft letters for scans', 'Utilization lead', 'Five hundred of the nine hundred are about a picture of a knee or a back. Same four reasons every time.', 'More than half of the letters ask for a picture of a joint, with the same four reasons.'),
      S('Therapy letters', 'Draft letters for physical therapy', 'Utilization lead', 'From the first of the month a picture needs no letter at all. The ones about exercises after surgery stay, and they pile up.', 'Pictures need no letter from next month. Exercises after surgery still do.')]),
  crew: B('qa', 9, ['All answers', 'Cited answers for every chapter'], ['Other chapters', 'Cited answers for the other chapters'],
    [['Chapter pages', 'Build a page for every chapter'], ['Add answers', 'Add cited answers to those pages']], [
      S('Service rules', 'Cited answers on cabin service', 'Cabin manager', 'The drills we know in our sleep. What we look up is meals, allergies and what to do with a pushchair.', 'Crew know the drills by heart. What they look up is meals, allergies and pushchairs.'),
      S('Safety rules', 'Cited answers on safety equipment', 'Cabin manager', 'Meals are on a card in the galley. What sends people to the manual is where the oxygen and the rafts are on each aircraft.', 'Meals are on a card already. Crew open the manual to find oxygen and rafts.')]),
  county: B('finder', 10, ['Every benefit', 'Find rules for every benefit'], ['Other benefits', 'Find rules for the other benefits'],
    [['Tag the pages', 'Tag every page of the handbook'], ['Search the tags', 'Build the search on those tags']], [
      S('Housing rules', 'Find the rules on housing help', 'Office manager', 'Rent is why people come in. It\'s the longest line we have, and it\'s the chapter with the most exceptions.', 'People come in about rent, and that chapter has the most exceptions.'),
      S('Childcare rules', 'Find the rules on childcare help', 'Office manager', 'Rent questions go to the city from now on. What fills the waiting room is parents who start a new job on Monday.', 'Rent goes to the city now. Parents starting work are who fills the waiting room.')]),
};
