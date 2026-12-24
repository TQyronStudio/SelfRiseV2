/** When the crystal gets a smaller surface: only on a phone that is late most of the time. */
import { fallsBehind, newPaceWatch } from '../crystalPace';

const F60 = 1 / 60;
const F120 = 1 / 120;

/** Feeds the frames and says after how many of them the crystal gave in (null = never). */
function givesIn(frames: number[]): number | null {
  const watch = newPaceWatch();
  const at = frames.findIndex(dt => fallsBehind(watch, dt));
  return at < 0 ? null : at + 1;
}
const many = (count: number, dt: (i: number) => number) => Array.from({ length: count }, (_, i) => dt(i));

describe('fallsBehind', () => {
  it('leaves a phone that keeps up alone, also a 120 Hz one in its saving mode', () => {
    expect(givesIn(many(900, () => F60))).toBeNull();
    expect(givesIn(many(900, () => F120))).toBeNull();
    expect(givesIn([...many(300, () => F120), ...many(900, () => F60)])).toBeNull();
  });

  it('forgives the hiccups of a busy start, however long they are', () => {
    // Every fourth frame of the first second and a half stands: on average it looks slow.
    expect(givesIn([...many(90, i => (i % 4 === 0 ? 0.085 : F60)), ...many(600, () => F60)])).toBeNull();
    expect(givesIn([0.1, 0.1, 0.1, ...many(600, () => F60)])).toBeNull();
  });

  it('helps a phone on which every drawn frame is late', () => {
    // At rest every second frame is drawn and takes two; the one between is on time.
    expect(givesIn(many(200, i => (i % 2 ? 0.034 : F60)))).toBe(90);
    // The slowest ones: a tenth of a second for a drawing.
    expect(givesIn(many(200, i => (i % 2 ? 0.1 : F60)))).toBe(90);
    // While the crystal grows every frame is drawn, so nothing shows the display's own pace yet.
    expect(givesIn([...many(30, () => 0.05), ...many(300, i => (i % 2 ? 0.05 : F60))])).toBeLessThanOrEqual(180);
  });

  it('leaves a display that itself runs at 30 frames alone: a smaller surface would not help', () => {
    expect(givesIn(many(600, () => 1 / 30))).toBeNull();
  });

  it('starts counting again after each window', () => {
    const watch = newPaceWatch();
    const late = many(90, i => (i % 2 ? 0.034 : F60));
    expect(late.map(dt => fallsBehind(watch, dt)).filter(Boolean)).toHaveLength(1);
    expect(many(300, () => F60).some(dt => fallsBehind(watch, dt))).toBe(false);
  });
});
