/**
 * One trophy check for a burst of actions (E33b, 2026-12-24).
 *
 * Every credited XP used to start its own check, and one check reads the whole
 * history (XP, habits, entries, goals) to evaluate dozens of conditions. Ticking
 * five habits in a row ran five of them over each other, in the middle of the
 * animations — the more was ticked, the more the app stuttered.
 *
 * Now the check waits until the actions stop for a moment (`quietMs`), at most
 * `maxWaitMs` from the first one, and runs once per XP source. Conditions read the
 * STORED state, so one check after five ticks sees all five. Runs never overlap:
 * what arrives during a run waits for the next one.
 *
 * technical-guides:Achievements.md → "Kdy se trofeje vyhodnocují".
 */
export interface CheckQueue<S, P> {
  /** Ask for a check of this source; the newest payload of a source wins. */
  push: (source: S, payload: P) => void;
  /** Do not wait for the quiet: the app is being left. A running check still ends first. */
  flush: () => void;
}

export function createCheckQueue<S, P>(
  run: (source: S, payload: P) => Promise<unknown>,
  { quietMs, maxWaitMs }: { quietMs: number; maxWaitMs: number }
): CheckQueue<S, P> {
  const waiting = new Map<S, P>();
  let firstAt = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let running = false;

  const arm = () => {
    if (timer) clearTimeout(timer);
    const left = Math.max(0, firstAt + maxWaitMs - Date.now());
    timer = setTimeout(() => void start(), Math.min(quietMs, left));
  };

  const start = async () => {
    timer = null;
    const batch = [...waiting];
    waiting.clear();
    running = true;
    for (const [source, payload] of batch) {
      try {
        await run(source, payload);
      } catch (error) {
        console.error('Achievement check after XP action failed:', error);
      }
    }
    running = false;
    if (waiting.size > 0) arm();
  };

  return {
    push(source, payload) {
      if (waiting.size === 0) firstAt = Date.now();
      waiting.set(source, payload);
      if (!running) arm();
    },
    flush() {
      if (waiting.size === 0 || running) return;
      if (timer) clearTimeout(timer);
      void start();
    },
  };
}
