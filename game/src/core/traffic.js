// A small deterministic load experiment for Blueprint Works. Each worker finishes one request before
// accepting another. Use the existing path's estimated p95 as a fixed service time for this exercise.
import { costOf, latencyOf, partById } from './works.js';

export function replayBurst(brief, design, { workers, rate, slow }) {
  const { ms, steps } = latencyOf(brief, design);
  const { cents, lines } = costOf(brief, design);
  const model = design.path.indexOf('llm'), queue = design.path.indexOf('queue');
  const service = model >= 0 || (brief.rules && design.path.includes('rules'));
  const buffer = queue >= 0 && (model < 0 || queue < model);
  const modelMs = steps.find(x => x.id === 'llm')?.ms || 0;
  const modelCost = lines.find(x => x.id === 'llm')?.cents || 0;
  const available = Array(workers).fill(0), events = [], frames = [], elapsed = [];
  let rejected = 0, spend = 0, retries = 0;
  for (let tick = 0; tick < 6; tick++) {
    const now = tick * 2000, until = now + 2000;
    for (let j = 0; j < rate; j++) {
      const next = Math.min(...available);
      if (!service || (!buffer && next > now)) { rejected++; continue; }
      const start = Math.max(now, next);
      const timeout = slow && model >= 0 && (events.length + 1) % 4 === 0;
      const retry = timeout && design.side.includes('fallback');
      const end = start + ms + (retry ? modelMs : 0);
      available[available.indexOf(next)] = end;
      events.push({ end, failed: timeout && !retry });
      if (start < 12000) {
        spend += cents;
        if (retry && start + ms < 12000) { retries++; spend += modelCost; }
      }
      if (end <= 12000 && (!timeout || retry)) elapsed.push(end - now);
    }
    const done = events.filter(e => e.end <= until && !e.failed).length;
    const lost = rejected + events.filter(e => e.end <= until && e.failed).length;
    frames.push({ done, lost, waiting: (tick + 1) * rate - done - lost });
  }
  const bottleneck = steps[0] && partById(steps[0].id).name;
  return {
    ...frames.at(-1), frames, workers, rate, slow, retries, spend: +spend.toFixed(2),
    delay: elapsed.sort((a, b) => a - b)[Math.ceil(elapsed.length * .95) - 1] ?? null,
    bottleneck: service ? bottleneck : null,
  };
}
