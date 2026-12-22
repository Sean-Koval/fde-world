// How far a tram's doors stand open while it waits at a stop: 0 shut, 1 half way, 2 open.
// (The street furniture and planting that used to be redrawn here come from tools/art/flora.py and furniture.py.)
export function doorPhase(stop, seconds) {
  if (!stop || seconds <= 0) return 0;
  const open = Math.min(seconds, 4.2 - seconds);
  return open < .1 ? 0 : open < .35 ? 1 : 2;
}
