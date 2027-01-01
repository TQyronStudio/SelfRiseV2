/**
 * The sunrise of a finished day — the pure half (tests: __tests__/dayDoneLogic).
 * Which finish may play, when each part of the scene moves, and where it stands.
 * The drawing and `celebrateDay()` are in DayDoneSunrise.tsx.
 */

/** What was finished: every habit planned today, or the journal's daily three. */
export type DayDoneKind = 'habits' | 'journal';

/** The last local day (YYYY-MM-DD) each kind was celebrated. */
export type DayDoneRecord = Partial<Record<DayDoneKind, string>>;

/** Reads the stored record; anything unreadable is an empty one (it plays once more). */
export function parseDayDoneRecord(raw: string | null): DayDoneRecord {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return {};
    const { habits, journal } = value as Record<string, unknown>;
    return {
      ...(typeof habits === 'string' ? { habits } : null),
      ...(typeof journal === 'string' ? { journal } : null),
    };
  } catch {
    return {};
  }
}

/**
 * play: the sunrise and its one haptic/sound. used: a bigger moment is on screen,
 * the day counts as celebrated. ignore: nothing happens and nothing is remembered
 * (already played today; the onboarding, which ends with its own sunrise).
 */
export type DayDoneVerdict = 'play' | 'used' | 'ignore';

export function dayDoneVerdict(input: {
  record: DayDoneRecord;
  kind: DayDoneKind;
  today: string;
  onboarding: boolean;
  windowOpen: boolean;
}): DayDoneVerdict {
  if (input.onboarding) return 'ignore';
  if (input.record[input.kind] === input.today) return 'ignore';
  return input.windowOpen ? 'used' : 'play';
}

/** The whole scene, in ms. */
export const SUNRISE_MS = 2600;
/** How fast it gives way when a sheet opens over the screen. */
export const SUNRISE_YIELD_MS = 180;
/** What waits for it (the gold of Home's crystal) waits this long for its first picture at most. */
export const SUNRISE_STARTS_WITHIN_MS = 1500;
/** Longer than any of them, from the tap on: a scene that got stuck is over by then. */
export const SUNRISE_OVER_BY_MS = SUNRISE_MS + SUNRISE_STARTS_WITHIN_MS + 1000;

/** When each part moves: [start, end] in ms. */
export const SUNRISE_TIMELINE = {
  /** The whole layer fades in. */
  appear: [0, 240],
  /** The dawn comes down from the top edge. */
  spread: [0, 760],
  /** The horizon draws itself from its middle. */
  horizon: [160, 820],
  sun: [260, 1240],
  rays: [640, 1400],
  text: [560, 900],
  motes: [700, 2500],
  melt: [2060, SUNRISE_MS],
} as const satisfies Record<string, readonly [number, number]>;

/** Eased 0 → 1 inside a window of the timeline (cubic out). */
export function sunriseAt(ms: number, window: readonly [number, number]): number {
  'worklet';
  const x = Math.min(1, Math.max(0, (ms - window[0]) / (window[1] - window[0])));
  return 1 - Math.pow(1 - x, 3);
}

/** Opacity of the whole layer: in, hold, melt (smooth at both ends of the melt). */
export function sunriseOpacity(ms: number, appear: number, meltStart: number, end: number): number {
  'worklet';
  const inShare = Math.min(1, Math.max(0, ms / appear));
  const x = Math.min(1, Math.max(0, (ms - meltStart) / (end - meltStart)));
  return inShare * (1 - x * x * (3 - 2 * x));
}

export interface SunriseGeometry {
  /** Top of the horizon arc at the middle of the screen. */
  horizon: number;
  /** How far the arc drops to each side. */
  sag: number;
  sunR: number;
  /** The sun's centre above the horizon once it is up. */
  sunLift: number;
  textTop: number;
  textBottom: number;
  /** The layer's height; below it the screen is untouched. */
  height: number;
}

/** Everything hangs under the top row (`rowBottom`), so it fits any notch and size. */
export function sunriseGeometry(input: {
  width: number;
  rowBottom: number;
  lineHeight: number;
}): SunriseGeometry {
  const scale = input.width >= 700 ? 1.4 : 1;
  const sunR = 34 * scale;
  const horizon = input.rowBottom + 78 * scale;
  const textTop = horizon + 18 * scale;
  const textBottom = textTop + input.lineHeight;
  return {
    horizon,
    sag: 10 + input.width * 0.03,
    sunR,
    sunLift: sunR * 0.7,
    textTop,
    textBottom,
    height: textBottom + 96 * scale,
  };
}
