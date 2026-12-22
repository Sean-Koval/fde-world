// Short public conversations. Business news comes from the visit the player
// actually saw, never from the hidden scenario or a client's answer key.
const stories = [
  ['I fix bicycles. This morning a little girl brought me a bell with a bike attached.', 'She wanted a louder bell. The rest of it worked perfectly.'],
  ['I promised my sister I’d teach her the tram route today.', 'She’s already done a full lap. I’m still trying to find her.'],
  ['I draw the rooftops on my lunch break.', 'The hardest part is getting the same pigeon to sit still twice.'],
  ['I’m on my way to pick up a library book.', 'My daughter left a pressed flower in it. We’re hoping nobody’s turned that page.'],
  ['My neighbor has been learning the trumpet.', 'By now I know the first six notes of every song in town.'],
  ['I deliver bread before sunrise. I recognize half the town by their front doors.', 'The other half I know by their dogs.'],
];

export const residentNames = ['Nell', 'Ari', 'Kit', 'Bea', 'Theo', 'Jules', 'Remy', 'June', 'Otis', 'Luz', 'Kai', 'Wes', 'Gia', 'Lou', 'Ash', 'Edie'];
export const status = { bench: 'Taking a break', meal: 'Having lunch', chat: 'Catching up', fish: 'Fishing off the pier' };

export function residentLines(p) {
  const plan = p.activity;
  if (plan?.phase === 'active') {
    const friend = plan.people.find(q => q !== p);
    switch (plan.spot.kind) {
      case 'bench': return ['This is my favorite seat. I can hear the tram bell from here.', 'There’s room if you need a minute, too.'];
      case 'meal': return ['I asked for extra pickles. I think they gave me the whole jar.', 'Want one? I’ve got enough to share.'];
      case 'fish': return ['See that red float? Watch how it dips just before a bite.', 'Marlo says the best catch here was a pair of reading glasses.'];
      case 'chat': return [`${friend.name} and I are trying to remember where we parked our bikes.`, 'We took the tram here. It just came back to me.'];
    }
  }
  if (p.lastLine) return [p.lastLine.text, 'Anyway, I’d better get moving. See you around.'];
  return stories[p.index % stories.length];
}
