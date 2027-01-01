/** Who has the screen (stage.ts): what waits for a sunrise on its way or up, and for how long. */
import {
  afterSunrise,
  badgeLeft,
  badgePlays,
  setSunriseUp,
  sunriseComes,
  sunriseHolds,
  windowOpen,
} from '../stage';

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  setSunriseUp(false);
  jest.useRealTimers();
});

const watch = (promise: Promise<void>) => {
  let done = false;
  void promise.then(() => {
    done = true;
  });
  return async () => {
    await Promise.resolve();
    return done;
  };
};

it('without a sunrise nothing waits', async () => {
  expect(sunriseHolds()).toBe(false);
  expect(await watch(afterSunrise(5000))()).toBe(true);
});

it('waits from the tap on, through the sunrise, until it is gone', async () => {
  const settled = sunriseComes();
  const free = watch(afterSunrise(5000));
  expect(await free()).toBe(false);
  // Up first, its first picture a moment later: no gap a window could slip through.
  setSunriseUp(true);
  settled();
  expect(sunriseHolds()).toBe(true);
  expect(await free()).toBe(false);
  setSunriseUp(false);
  expect(sunriseHolds()).toBe(false);
  expect(await free()).toBe(true);
});

it('goes on at once when no sunrise comes after all', async () => {
  const settled = sunriseComes();
  const free = watch(afterSunrise(5000));
  settled();
  expect(await free()).toBe(true);
});

it('two asked for at once: one that does not come says nothing about the other', () => {
  const [habits, journal] = [sunriseComes(), sunriseComes()];
  habits();
  habits();
  expect(sunriseHolds()).toBe(true);
  journal();
  expect(sunriseHolds()).toBe(false);
});

it('does not wait for ever', async () => {
  setSunriseUp(true);
  const free = watch(afterSunrise(5000));
  jest.advanceTimersByTime(4999);
  expect(await free()).toBe(false);
  jest.advanceTimersByTime(1);
  expect(await free()).toBe(true);
});

it('knows how long the badge still plays', () => {
  expect(badgeLeft()).toBe(0);
  badgePlays(1900);
  expect(badgeLeft()).toBe(1900);
  // A level on the way adds its tag; the last sparks are not cut short by it.
  jest.advanceTimersByTime(100);
  badgePlays(1500);
  expect(badgeLeft()).toBe(1800);
  jest.advanceTimersByTime(1000);
  badgePlays(1500);
  expect(badgeLeft()).toBe(1500);
  jest.advanceTimersByTime(1500);
  expect(badgeLeft()).toBe(0);
  // The clock of the phone set an hour back: nothing waits an hour.
  badgePlays(1900);
  jest.setSystemTime(Date.now() - 3600_000);
  expect(badgeLeft()).toBe(0);
});

it('says when a window opens and closes, once each', () => {
  const heard = jest.fn();
  const stop = windowOpen.subscribe(heard);
  windowOpen.set(false);
  expect(heard).not.toHaveBeenCalled();
  windowOpen.set(true);
  windowOpen.set(true);
  expect(heard).toHaveBeenCalledTimes(1);
  expect(windowOpen.get()).toBe(true);
  stop();
  windowOpen.set(false);
  expect(heard).toHaveBeenCalledTimes(1);
});
