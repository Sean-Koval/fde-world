// How you'd spot it at a customer: one check for every kind of trouble the Yard can show you. Each is something you can
// do in their systems in ten minutes, before you build on what you were told. Shown under every result, and on the red
// card that hangs on a wagon after a round went wrong there. Pure text, so tests can check that nothing is missing.
export const SPOT = {
  map: {
    key: 'Take five numbers out of the export and search for them in the other system. If none turn up, it\'s the wrong number.',
    money: 'Put one line next to the invoice it came from. If it\'s a hundred times off, or a few dollars, you\'ve found it.',
    date: 'Sort by the date and look for a day after the 12th. No such day, or a month 17, tells you which part is which.',
    zone: 'Ask someone when one thing really happened, best of all something late in the evening. Compare it with the field.',
    code: 'Count how often each code turns up in all of the records, not in the first few. Ask about each one nobody listed.',
    blank: 'Count the empty ones, open two on their own screen, and ask the person who fills it in what empty means.',
    second: 'Find a record where both fields are filled, and ask what someone reading it should see.',
    flag: 'Look up someone you know the answer for, and see what the field says about them.',
    span: 'Find the longest one. A visit of 3,600 minutes is a visit of an hour, in seconds.',
    scan: 'List the files with no words in them, and open one. A picture of a page looks fine to you and empty to a computer.',
    rows: 'Count the rows, then count the different IDs. If the two don\'t match, open one that repeats and ask why.',
  },
  night: {
    speed: 'Divide what has to move by the hours you have. Ask for their limit in writing, and who else shares it.',
    slow: 'Ask for their limits page, then run once at full size on a test copy. Twenty records never meet a limit.',
    twice: 'Send the same record twice to their test system, with the same request ID, and count what\'s in there.',
    bad: 'Ask to see the last record that broke, and what somebody had to do about it the next morning.',
    save: 'Stop a test run halfway on purpose. Look at what is in there, and ask if they could work with it.',
    load: 'Write down when the data landed on each of the last ten days. The late one is the one to plan for.',
    tell: 'Ask who got the last alarm, at what time, and what they did with it. If nobody knows, there is no alarm.',
  },
  log: {
    'slow.skip': 'Compare how many went in with how many are there. "Success" with a smaller number is the sign.',
    'slow.hammer': 'Look at the time between two tries. If it\'s zero, nobody is reading the answer.',
    'twice.send': 'Count what is there against what was sent. More than you sent means something went twice.',
    'bad.blank': 'Search the finished data for zeros and blanks that all came in on the same night.',
    'bad.park': 'Ask if the total is checked on their side. If it is, one record left out sinks all of them.',
    'save.top': 'Look for a second "record 1" in the same run.',
    'save.place': 'Ask whether they can use the first half without the second.',
    'load.go': 'Print the load time of the data next to the run\'s start. A day between them is the sign.',
    'tell.quiet': 'Find the first error in the log, then ask who heard about it, and when.',
    paperline: 'Look at the date on the file that was opened before you read a word of what came out of it.',
    ticketdesk: 'Ask two teams what the same word means to them. Write down both answers.',
    relaydesk: 'Ask how many records the test had. Then ask how many the real run has.',
    quarry: 'Find out when the data was last loaded, and read "now" and "today" in the answer with that in mind.',
    gatekeeper: 'Ask on the first day who approves a new account and how long that took the last time.',
    vaultline: 'Compare pages with characters. Many pages and no characters is a scan.',
    chartbridge: 'Compare the fields that were read with the fields that are there.',
    policycore: 'Look for "now" in the answer, and for a date in the source.',
    clientmcp: 'Read the list of tools it was given, and ask what the worst one could do.',
  },
};
// k: a kind (map), a lever (night), or a made log's flaw or a system's ID (log).
export const spotOf = (game, k) => SPOT[game]?.[k] || '';
