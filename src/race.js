export const LAPS = 3;
const CHECKPOINTS = [0.25, 0.5, 0.75];

/**
 * Tracks one car's laps. Progress = completed laps + fraction of the current lap,
 * so the two racers can be compared for 1st / 2nd.
 */
export function createLapCounter(N) {
  let lap = 0, last = -1, passed = new Set(), finished = false;
  return {
    update(index) {
      if (finished) return;
      const f = index / N;
      if (last >= 0) {
        for (const c of CHECKPOINTS) if (last / N < c && f >= c && f - last / N < 0.2) passed.add(c);
        // Crossed the line forwards with every checkpoint done.
        if (last / N > 0.85 && f < 0.15 && passed.size === CHECKPOINTS.length) {
          lap++; passed = new Set();
          if (lap >= LAPS) finished = true;
        }
      }
      last = index;
    },
    get lap() { return lap; },
    get finished() { return finished; },
    progress() {
      if (last < 0) return lap;
      const f = last / N;
      // Sitting on the grid behind the line (end of the loop) counts as the start, not a full lap.
      return lap + (f > 0.9 && passed.size === 0 ? f - 1 : f);
    },
    reset() { lap = 0; last = -1; passed = new Set(); finished = false; },
  };
}

export const fmtTime = (ms) => {
  const s = Math.max(0, ms) / 1000, m = Math.floor(s / 60);
  return `${m}:${(s % 60).toFixed(2).padStart(5, '0')}`;
};
