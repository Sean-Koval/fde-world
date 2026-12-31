// A message that holds the whole of a question they have already answered, with something around it. What is around it says which
// it is: the same question again ("Remind me, ...", "... ? I didn't catch that"), more on top of it ("..., and who deals with
// those?") or the same question under a condition ("... in the holidays"). Used by core/referee.js.
const flat = s => ` ${(String(s || '').toLowerCase().replace(/[\u2019']/g, '').match(/[a-z0-9%$.]*[a-z0-9%]/g) || []).join(' ')} `;
// Talking about the talk itself: what was said, heard, written down or forgotten.
const TALK = /\b((you|i|we)( just| already)? (said|told|meant|asked|mentioned|answered)|did (you|i|we) (just )?(say|tell|ask|mean|answer|mention)|was asking|for the record|where (were|was) (we|i)|(say|tell|told|give|read|run|go) (me |us |it |that |this |that one |the answer |through )*(again|back|over|once more|one more time|through)|tell me what|what was (it|that|your)|repeat\w*|again|your (answer|reply|response|words?)|the (same )?(answer|reply)|remind\w*|catch|caught|hear|heard|i (just )?mis(sed|heard|read|laid|placed)|(i|ive|id|already) (keep |just )?(forgot|forget|forgotten)\w*|remember\w*|recall\w*|memory|(i|me|to|down) (just )?wr(ite|iting|ote|itten)|writ(e|ing|ten) (it|this|that|down)|jot\w*|my notes?|noted?( down)?|notebook|double check\w*|(make|making|to be|be|just being) (sure|certain|clear)|confirm\w*|once more|one more time|lost (my|the|track)|find (it|that)|recap\w*|(got|have|had|get) (that|it|this)( down)?( right| wrong)?)\b/;
const WH = /\b(why|who|whos|whose|what|whats|which|where|wheres|when|how|hows|reasons?|causes?|root|behind|due to|explain|curious|wondering|dig|instead|(walk|talk|take|show|tell|run) (me|us)|more (about|on|detail))\b/;
// "Is it ...?", "does everyone ...?": only at the start of what they say.
const AUX = /^ ((and|but|so|or|also|then|ok|okay|well|now) )*(is|are|does|do|did|was|were|has|have|had|can|could|would|will|should) (?!you (please|just|say|repeat|tell me again)\b)/;
const POLITE = /\b((can|could|would|will|may|might) (you|i|we)( just| please| quickly)?|do you mind|if (you|thats|its) (dont mind|ok|okay|alright|can)|is (that|it) (ok|okay|alright)|what was (it|that)|where (were|was) (we|i)|what i (asked|meant|wanted)|when i asked( you)?|thats what|what (did|do) you)\b/g;
const FILLER = /^( (please|pls|plz|thanks|thank you|then|now|though|exactly|precisely|roughly|again|today|currently|right now|these days|at the moment|here|sorry|ok|okay|so|well|um|uh|hm+|lol|cheers|ta|yeah|right|you know|by the way|btw|in your words))* $/;
const LIMIT = /^ (what about|how about|suppose|assume|assuming|imagine|counting|looking at|excluding|including)\b/;
const CONDITION = /^ (just |only |even |but |and |or |especially |specifically |right |shortly |counting |looking )*(in|on|during|for|when|if|at|after|before|among|with|without|over|outside|around|from|between|while|whenever|through|by|under|where|compared|last|next|every|only|counting|excluding|including|suppose|assuming)\b/;

// A clause that opens as a question or a request asks something new, whatever words it uses ("how did customs catch it?"), unless it
// plainly asks to hear the same again.
const OPENS = /^ ((and|but|so|or|also|then|ok|okay|well|now|oh|please|plus|lastly|finally|next|thanks|for (that|those|these|the [a-z]+ (one|ones))|in that case) )*(why|who|whos|whose|what|whats|which|where|wheres|when|how|hows|is|are|does|do|did|was|were|has|have|had|can|could|would|will|should|tell me (about|more|how|why|who|where|when)|(give|show|walk|take|talk) (me|us)|explain)\b/;
const SAME = /\b(repeat (it|that|this|your\w*|yourself)|repeating (it|that|your|yourself|myself)|restat\w*|again|once more|one more time|sa(y|id) (it|that|this)|what (did|was|were) (you|it|that) (just )?(sa(y|id|ying)|tell|told|answer\w*)|what i (asked|missed)|what was (it|that) (that )?you|your (answer|reply|response|words)|the (same )?(answer|reply)|remind (me|us)|(i|me|we|us|to) (just |quickly |please )?(hear|catch|get|have|go over|read|run|take|note|write|jot) (it|that|this|you|what you)|you (just |quickly |please )?(go over|run through|read|give me|tell me) (it|that|this|what you)|go back|recap\w*|where (were|was) (we|i)|(ask|asked) (you )?(this|that|it)|(did|do|have|had) i (just |already )?(ask|hear|get|catch|miss|understand|have|note)\w*|(is|was) (that|it|this) (right|correct|what you said)|confirm (it|that|this)|double check|trouble you)\b/;
// null: the message doesn't hold that question. Otherwise 'same', 'more' (and what they ask on top) or 'under' (a condition).
export function onceMore(message, asked) {
  const m = flat(message), a = flat(asked), at = a.trim().split(' ').length < 3 ? -1 : m.indexOf(a); if (at < 0) return null;
  const pre = m.slice(0, at + 1), post = m.slice(at + a.length - 1); if (FILLER.test(pre) && FILLER.test(post)) return { kind: 'same' };
  // Clause by clause, in their own punctuation, without the old question: one that asks, and isn't about the talk, is a new one.
  const old = new RegExp(a.trim().split(' ').map(w => [...w].map(x => (/[.$]/.test(x) ? '\\' + x : x)).join("['\u2019]?")).join('[^a-z0-9%]+'), 'i'), rest = String(message).replace(old, ' ~ ');
  const mine = rest.split(/[.?!;:,\n]+|\s+-+\s+|\b(?:and|but|also|plus|because|cos)\b/i).map(c => [c.replace(/~/g, ' ').trim(), flat(c)]).filter(([, c]) => c.trim()), left = c => c.replace(POLITE, ' ').replace(/ +/g, ' ');
  const more = mine.filter(([, c]) => (OPENS.test(c) ? !SAME.test(c) : !TALK.test(c) && (WH.test(left(c)) || AUX.test(left(c)))));
  if (mine.length && mine.every(([, c]) => LIMIT.test(c))) return { kind: 'under' };
  if (more.length) return { kind: 'more', ask: more.map(([t]) => t).join(' ') };
  if ([pre, post].some(x => CONDITION.test(x) && !TALK.test(x))) return { kind: 'under' };
  return { kind: 'same' };
}
