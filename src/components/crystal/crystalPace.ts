/**
 * Does the phone keep up with the crystal? Asked on every frame of the display, on the UI
 * thread. One that is late most of the time gets a smaller surface (FloatingCrystal).
 *
 * The share of late frames decides, never their average: a few hiccups while the app starts
 * would otherwise blur the crystal for the whole day on a fast phone.
 */
export interface PaceWatch {
  /** The shortest frame seen: the display's own pace. */
  best: number;
  late: number;
  counted: number;
}

/** About one and a half seconds at 60 frames. */
const WINDOW = 90;
/** At rest only every second frame is drawn, so a phone that is always late is late in half of them. */
const LATE_SHARE = 0.4;
/** Below 48 frames a second the eye sees it; 60 on a 120 Hz display (a saving mode) is not late. */
const LATE_S = 0.021;

export function newPaceWatch(): PaceWatch {
  'worklet';
  return { best: 1, late: 0, counted: 0 };
}

/** Takes the length of one frame in seconds; true = this phone needs less to draw. */
export function fallsBehind(watch: PaceWatch, dt: number): boolean {
  'worklet';
  if (dt < 0.004) return false;
  watch.best = Math.min(watch.best, dt);
  watch.counted += 1;
  if (dt > LATE_S && dt > Math.max(watch.best, 1 / 120) * 1.6) watch.late += 1;
  if (watch.counted < WINDOW) return false;
  const behind = watch.late > WINDOW * LATE_SHARE;
  watch.late = 0;
  watch.counted = 0;
  return behind;
}
