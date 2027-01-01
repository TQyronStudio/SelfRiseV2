/**
 * Who has the screen (technical-guides:Gamification-UI.md, rule 4). The tap that finishes a day
 * may bring a window, too: a trophy, a new chapter, the month's challenge. One thing at a time:
 * the sunrise belongs to the tap and goes first, the window comes once it has melted away.
 * Opened as soon as it was queued, the window cut the sun off half risen (2026-12-29).
 * Two windows in a row: the XP of the first fly to the badge, then the second one comes. It used
 * to open over them, and the reward of a whole month flew unseen behind the new chapter.
 *
 * Free of React. The sunrise says when it is on its way and when it is up (DayDoneSunrise), the
 * XP layer when a window's XP set off or a level gets its tag (XpDisplay); the outlet of the
 * window queue asks before it opens a window, and says while one is open (useWindowTurn).
 * Tested in __tests__/stage.test.ts.
 */

/** Sunrises asked for: neither up yet, nor known not to come. */
let coming = 0;
let up = false;
let waiting: (() => void)[] = [];

export const sunriseHolds = (): boolean => up || coming > 0;

function letGo(): void {
  if (sunriseHolds()) return;
  const go = waiting;
  waiting = [];
  go.forEach(run => run());
}

/** A day was just finished. Call what this returns when its sunrise is up, or will not come. */
export function sunriseComes(): () => void {
  let onItsWay = true;
  coming += 1;
  return () => {
    if (!onItsWay) return;
    onItsWay = false;
    coming -= 1;
    letGo();
  };
}

/** The sunrise's host: one is on the screen (true), or none is any more. */
export function setSunriseUp(value: boolean): void {
  up = value;
  letGo();
}

/** Resolves once no sunrise is up or on its way; `atMost` = and in any case after this long. */
export function afterSunrise(atMost: number): Promise<void> {
  if (!sunriseHolds()) return Promise.resolve();
  return new Promise(resolve => {
    const run = () => {
      clearTimeout(id);
      resolve();
    };
    const id = setTimeout(() => {
      waiting = waiting.filter(w => w !== run);
      resolve();
    }, atMost);
    waiting.push(run);
  });
}

/** Nothing at the badge takes longer. A clock set back meanwhile must not keep a window away. */
const BADGE_AT_MOST_MS = 3000;
let badgeUntil = 0;

/** The badge has the screen for so long: XP of the window just closed fly to it, its LEVEL UP tag is out. */
export function badgePlays(ms: number): void {
  badgeUntil = Date.now() + Math.max(ms, badgeLeft());
}

/** How long it still needs, in ms. */
export function badgeLeft(): number {
  const left = badgeUntil - Date.now();
  return left > 0 && left <= BADGE_AT_MOST_MS ? left : 0;
}

let open = false;
const listeners = new Set<() => void>();

/** A window of the queue on the screen; one that still waits for its turn is not. */
export const windowOpen = {
  get: (): boolean => open,
  set: (value: boolean): void => {
    if (open === value) return;
    open = value;
    listeners.forEach(listener => listener());
  },
  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
