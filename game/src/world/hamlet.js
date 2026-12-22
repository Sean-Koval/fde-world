// The Hill and its neighbours in Harbor Park: homes and small shops nobody hires you for. You can knock or look in; each
// has a few lines, one per visit. (Their buildings are in tools/art/vol/m_side.py, their lots in parkmap.js.)
// [style (and id), x of its middle in tiles, the row its front stands on (its bottom edge), name, what it is, lines]
export const HAMLET = [
  ['shop_bakery', 24.2, 14, 'The Hill Bakery', 'Rye, buns and one very good pretzel.', [
    'The baker slides you the end of a rye loaf. "The first slice is always the test slice."',
    '"I make forty a day. I used to make sixty and throw out twenty. Count what you throw out."',
    '"People say they want more kinds. What they buy is the same three."']],
  ['home_b', 28.9, 14, 'Number 4, the Hill', 'A brick townhouse with a polished knocker.', [
    'You knock. Someone is practising the cello, badly and happily.', 'A note on the door: "Parcels to the bakery, please. We are always at the bakery."', 'A cat watches you from the upstairs window and does not let you in.']],
  ['shop_books', 37.2, 14, 'Second Edition', 'Used books, sorted by who would like them.', [
    '"That shelf is books people meant to finish," says the bookseller. "It is our biggest section."',
    '"Tell me the last book you put down, not the last one you loved. I learn more."',
    'A handwritten tag: "Good first half. Bring a pencil."']],
  ['home_d', 42.4, 14, 'The Glasshouse', 'A green cottage with a glass lean-to.', [
    'Through the glass: tomatoes, whatever the season, looking smug.', 'A chalkboard lists every seedling and the day it was planted. Two are crossed out, with the reason.', 'You knock. "Round the side!" says a voice from somewhere among the ferns.']],
  ['home_a', 26, 7, 'The Porch House', 'A blue house with a porch swing.', [
    'The swing is still moving. You just missed them.', 'A thermos stands on the rail with a label: "Take a cup if you walked up."', 'From up here you can see the whole green, and the tram going round.']],
  ['home_c', 38.2, 7, 'Sunflower Cottage', 'A low yellow house behind a picket fence.', [
    'The mailbox flag is up. The mailbox is full. The two facts are related.', 'Four paper sunflowers in the bed, one for each year they have lived here.', 'You knock, and a dog tells everybody.']],
  ['shop_flowers', 17, 22, 'Pond Street Flowers', 'Buckets of whatever came in this morning.', [
    '"Don\'t ask what looks nice," says the florist. "Ask who it\'s for and what happened."',
    '"I order on Monday for Friday. Friday always has an opinion about that."',
    'You leave with one stem of something yellow, on the house.']],
  ['shop_cafe', 48.6, 38, 'The Point Cafe', 'Coffee with a view of the turbine.', [
    '"The usual?" You have never been here before. You say yes. It is excellent.',
    '"Best table is the wobbly one. Everybody fixes it, nobody asks why it\'s wobbly. It\'s the floor."',
    'The specials board says only: "Soup. Ask about the soup."']],
];
export const hamletLots = (T) => HAMLET.map(([style, cx, row, name, what, lines]) => ({ kind: 'home', id: style, style, variant: 'a', cx: Math.round(cx * T), bottom: Math.round(row * T), name, what, lines }));
