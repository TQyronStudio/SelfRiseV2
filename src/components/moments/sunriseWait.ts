/**
 * What waits for the day's sunrise to melt away. The journal's streak milestone belongs to
 * the same action as the finished day: its window, opened at once, cut the sun off half
 * risen. Its XP is held for that window, so the badge asks here whether it is still to come
 * (XpDisplay; without that the XP flew off after its 2 s safety, before the window).
 *
 * Free of React; the sunrise's host (DayDoneSunrise) says when it is up. Tested in
 * __tests__/sunriseWait.test.ts.
 */
/** After the sun is gone the window still has to get into the queue. */
const HANDOVER_MS = 600;

let up = false;
let waiting: (() => void)[] = [];
let handedOverAt = -Infinity;

/** The host: a sunrise is on the screen (true), or none is any more. */
export function setSunriseUp(value: boolean): void {
  up = value;
  if (up || waiting.length === 0) return;
  const go = waiting;
  waiting = [];
  handedOverAt = Date.now();
  go.forEach(run => run());
}

/** Resolves once no sunrise is up; `atMost` = and in any case after this long. */
export function afterSunrise(atMost: number): Promise<void> {
  if (!up) return Promise.resolve();
  return new Promise(resolve => {
    const run = () => {
      clearTimeout(id);
      resolve();
    };
    const id = setTimeout(() => {
      waiting = waiting.filter(w => w !== run);
      handedOverAt = Date.now();
      resolve();
    }, atMost);
    waiting.push(run);
  });
}

/** A window is waiting for the sunrise, or just on its way into the queue. */
export function sunriseHoldsWindow(): boolean {
  return waiting.length > 0 || Date.now() - handedOverAt < HANDOVER_MS;
}
