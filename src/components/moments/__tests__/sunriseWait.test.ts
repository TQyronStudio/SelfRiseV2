import { afterSunrise, setSunriseUp, sunriseHoldsWindow } from '../sunriseWait';

beforeEach(() => jest.useFakeTimers({ now: 1_000_000 }));
afterEach(() => {
  setSunriseUp(false);
  jest.advanceTimersByTime(10_000);
  jest.useRealTimers();
});

const settled = async (p: Promise<void>) => {
  let done = false;
  void p.then(() => {
    done = true;
  });
  await Promise.resolve();
  await Promise.resolve();
  return () => done;
};

it('without a sunrise nothing waits', async () => {
  expect((await settled(afterSunrise(5000)))()).toBe(true);
  expect(sunriseHoldsWindow()).toBe(false);
});

it('waits for the sun to melt away; the XP of the window is held until it is queued', async () => {
  setSunriseUp(true);
  const done = await settled(afterSunrise(5000));
  expect(done()).toBe(false);
  expect(sunriseHoldsWindow()).toBe(true);
  setSunriseUp(false);
  await Promise.resolve();
  expect(done()).toBe(true);
  expect(sunriseHoldsWindow()).toBe(true);
  jest.advanceTimersByTime(700);
  expect(sunriseHoldsWindow()).toBe(false);
});

it('a scene that got stuck does not take the window with it', async () => {
  setSunriseUp(true);
  const done = await settled(afterSunrise(5000));
  jest.advanceTimersByTime(5001);
  await Promise.resolve();
  expect(done()).toBe(true);
  jest.advanceTimersByTime(700);
  expect(sunriseHoldsWindow()).toBe(false);
});
