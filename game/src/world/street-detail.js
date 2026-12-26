// How far a tram's doors stand open while it waits at a stop: 0 shut, 1 to 3 sliding, 4 open.
// (The street furniture and planting that used to be redrawn here come from tools/art/flora.py and furniture.py.)
export function doorPhase(stop, seconds) {
  if (!stop || seconds <= 0) return 0;
  const open = Math.min(seconds, 4.2 - seconds);
  return Math.max(0, Math.min(4, Math.floor(open / .11)));
}
