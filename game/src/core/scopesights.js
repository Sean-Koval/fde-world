// What the telescope at the end of the long pier can show you today: a handful of far-off sights set along the horizon,
// the same ones all day, others tomorrow. Some come only by day, at night, in rain or in winter. Just for looking: nothing here is
// scored or saved. Pure, so node can test it; the pictures are art/scopeview.js, the window round/scopecard.js.
export const SPAN = 760;                        // how wide the horizon is, in the picture's own pixels
export const SIGHTS = [
  { id: 'light', name: 'The outer light', text: 'A second light, far out on its own rock. It keeps time with ours. Neither was told to.' },
  { id: 'race', name: 'Three boats racing', when: 'day', text: 'The one in front isn\'t the fastest. It turned first.' },
  { id: 'whale', name: 'A whale', when: 'day', text: 'One breath, one back, gone. Wait a little and it comes up again.' },
  { id: 'cargo', name: 'A cargo ship', text: 'It looks parked. Line it up with something and look again.' },
  { id: 'seals', name: 'Seals on a rock', when: 'day', text: 'Three seals. One of them is in charge and doing nothing about it.' },
  { id: 'arch', name: 'The needle\'s eye', text: 'A rock with a hole worn through it. The sea did that by asking the same thing every day.' },
  { id: 'balloon', name: 'A balloon', when: 'day', text: 'Somebody up there has a very good view of you holding a telescope.' },
  { id: 'fleet', name: 'The night fleet', when: 'night', text: 'Five small lamps over five small boats. They sell what they catch before you are up.' },
  { id: 'comet', name: 'A comet', when: 'night', text: 'It will be back in a few thousand years. No need to write that down.' },
  { id: 'storm', name: 'Weather, a long way off', when: 'rain', text: 'Lightning with no sound yet. Whoever is under it knows more than you do.' },
  { id: 'berg', name: 'A small iceberg', when: 'winter', text: 'What you can see is the small part. Everybody knows that, and is still surprised.' },
];
const open = (s, { season, night, rain }) => !s.when || (s.when === 'day' ? !night && !rain : s.when === 'night' ? night : s.when === 'rain' ? rain : s.when === season);
const rnd = (n) => { let t = (n + 0x6d2b79f5) | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// The day's sights with their places, west to east: the weather's and the season's own first, five at most, well apart.
export function sightsFor(now, day = Math.floor(Date.now() / 864e5), n = 5) {
  const all = SIGHTS.filter((s) => open(s, now)).map((s, i) => ({ s, k: (s.when && s.when !== 'day' ? 0 : 1) + rnd(day * 31 + i * 7) })).sort((a, b) => a.k - b.k).slice(0, n).map((o) => o.s);
  const order = all.map((s, i) => ({ s, k: rnd(day * 17 + i * 13 + 5) })).sort((a, b) => a.k - b.k).map((o) => o.s), gap = SPAN / order.length;
  return order.map((s, i) => ({ ...s, x: Math.round(gap * (i + 0.5) + (rnd(day * 7 + i) - 0.5) * gap * 0.36) }));
}
