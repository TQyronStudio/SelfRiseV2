/**
 * The end of the intro hands its crystal over to Home (crystalHandover.ts): where Home's
 * stands is taken only once it stands still, and nothing may hold the end of the intro.
 */
import {
  CrystalSpot,
  findHomeCrystal,
  handover,
  homeShown,
} from '../crystalHandover';

jest.mock('react-native-reanimated', () => ({
  makeMutable: (value: unknown) => ({ value }),
}));

const spot = (cy: number): CrystalSpot => ({ cx: 200, cy, radius: 130 });
const anywhere = () => true;

beforeEach(() => jest.useFakeTimers({ now: 1_000_000 }));
afterEach(() => {
  handover.register(null);
  handover.registerPage(null);
  handover.set('free');
  jest.useRealTimers();
});

const settle = async (promise: Promise<CrystalSpot | null>, ms: number) => {
  let result: CrystalSpot | null | 'waiting' = 'waiting';
  void promise.then(found => {
    result = found;
  });
  await jest.advanceTimersByTimeAsync(ms);
  return result;
};

it('takes the place once it has stopped moving', async () => {
  const places = [spot(700), spot(420), spot(300), spot(300)];
  handover.register(done =>
    done(places.length > 1 ? places.shift()! : places[0]!)
  );
  expect(await settle(findHomeCrystal(900, anywhere), 100)).toBe('waiting');
  expect(await settle(findHomeCrystal(900, anywhere), 500)).toEqual(spot(300));
});

it('waits for Home to come back from behind another tab', async () => {
  const found = findHomeCrystal(900, anywhere);
  await jest.advanceTimersByTimeAsync(300);
  handover.register(done => done(spot(300)));
  expect(await settle(found, 300)).toEqual(spot(300));
});

it('counts its looks, not the clock: drawing Home again may hold up a busy phone', async () => {
  let asked = 0;
  handover.register(done => {
    asked += 1;
    // Everything has stood still for two seconds before Home could answer.
    if (asked === 2) jest.setSystemTime(Date.now() + 2000);
    done(asked === 1 ? null : spot(300));
  });
  expect(await settle(findHomeCrystal(900, anywhere), 600)).toEqual(spot(300));
});

it('brings Home back to its crystal first when it was left scrolled down', async () => {
  let scrolled = 700;
  // The page is there only a few frames later.
  const toTop = jest.fn(() => {
    setTimeout(() => {
      scrolled = 0;
    }, 150);
  });
  handover.register(done => done(spot(300 - scrolled)));
  handover.registerPage(toTop);
  expect(
    await settle(
      findHomeCrystal(900, s => s.cy > 0),
      600
    )
  ).toEqual(spot(300));
  expect(toTop).toHaveBeenCalledTimes(1);
});

it('however little Home was moved: the crystal would land behind its top row', async () => {
  let scrolled = 30;
  const toTop = jest.fn(() => {
    scrolled = 0;
  });
  handover.register(done => done(spot(300 - scrolled)));
  handover.registerPage(toTop);
  expect(await settle(findHomeCrystal(900, anywhere), 600)).toEqual(spot(300));
  expect(toTop).toHaveBeenCalledTimes(1);
});

it.each([
  { what: 'Home has no crystal', ready: () => handover.register(null) },
  {
    what: 'it is scrolled away',
    ready: () => handover.register(done => done(spot(-400))),
  },
  {
    what: 'the measurement never answers',
    ready: () => handover.register(() => {}),
  },
])('gives up in time when $what', async ({ ready }) => {
  ready();
  expect(
    await settle(
      findHomeCrystal(900, s => s.cy > 0),
      1000
    )
  ).toBeNull();
});

it('never leaves Home without its crystal, whatever became of the flight', () => {
  const heard = jest.fn();
  const stop = handover.subscribe(heard);
  handover.set('joining');
  homeShown.value = 0;
  handover.set('free');
  expect(homeShown.value).toBe(1);
  expect(heard).toHaveBeenCalledTimes(2);
  handover.set('free');
  expect(heard).toHaveBeenCalledTimes(2);
  stop();
});
