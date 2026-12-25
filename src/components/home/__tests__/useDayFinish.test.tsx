/**
 * The gold of Home's crystal (technical-guides:Home.md, rule 3): it means "the day is done",
 * it waits for the sunrise to melt away, counted from the sunrise's real start, and it can
 * neither stay behind after a habit is taken back nor get lost.
 */
import { act, renderHook } from '@testing-library/react-native';
import { SUNRISE_TIMELINE } from '../../moments/dayDoneLogic';
import { useDayFinish } from '../useDayFinish';

const mockCelebrate = jest.fn();
const mockTakenBack = jest.fn();
jest.mock('../../moments/DayDoneSunrise', () => ({
  celebrateDay: (kind: string) => mockCelebrate(kind),
  dayTakenBack: (kind: string) => mockTakenBack(kind),
}));

const MELTS = SUNRISE_TIMELINE.melt[0];
/** Says whether the sunrise plays, at the moment it starts. */
let sunrise: (plays: boolean) => void;

interface Day {
  done: number;
  planned: number;
  focused: boolean;
}
function open(day: Partial<Day> = {}) {
  const hook = renderHook((d: Day) => useDayFinish(d.done, d.planned, d.focused), {
    initialProps: { done: 2, planned: 3, focused: true, ...day },
  });
  return {
    gold: () => hook.result.current.gold,
    flares: () => hook.result.current.celebrateKey,
    /** A check made on Home, and the counts it leaves. */
    check: (done: number, planned = 3) => {
      act(() => hook.result.current.acted());
      hook.rerender({ done, planned, focused: true });
    },
    arrive: (d: Partial<Day>) => hook.rerender({ done: 2, planned: 3, focused: true, ...d }),
  };
}
const pass = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
const answer = (plays: boolean) =>
  act(async () => {
    sunrise(plays);
  });

beforeEach(() => {
  jest.useFakeTimers();
  mockCelebrate.mockReset();
  mockTakenBack.mockReset();
  mockCelebrate.mockImplementation(
    () =>
      new Promise<boolean>(resolve => {
        sunrise = resolve;
      })
  );
});
afterEach(() => jest.useRealTimers());

describe('the finished day on Home', () => {
  it('celebrates and turns to gold as the sunrise melts away, counted from its start', async () => {
    const home = open();
    home.check(3);
    expect(mockCelebrate.mock.calls).toEqual([['habits']]);
    expect(home.flares()).toBe(1);
    // A busy phone: the first picture of the sunrise is late.
    await pass(MELTS + 500);
    expect(home.gold()).toBe(false);
    await answer(true);
    await pass(MELTS - 20);
    expect(home.gold()).toBe(false);
    await pass(40);
    expect(home.gold()).toBe(true);
  });

  it('turns to gold at once when no sunrise plays', async () => {
    const home = open();
    home.check(3);
    await answer(false);
    expect(home.gold()).toBe(true);
  });

  it.each([
    { when: 'before the sunrise starts', before: true },
    { when: 'during the sunrise', before: false },
  ])('stays ice when a habit is taken back $when', async ({ before }) => {
    const home = open();
    home.check(3);
    mockTakenBack.mockClear();
    if (before) home.check(2);
    await answer(true);
    await pass(300);
    if (!before) home.check(2);
    // The sunrise still up melts away too.
    expect(mockTakenBack.mock.calls).toEqual([['habits']]);
    await pass(MELTS * 2);
    expect(home.gold()).toBe(false);
    expect(mockCelebrate).toHaveBeenCalledTimes(1);
  });

  it('turns back to ice with a habit taken back, and to gold with it done again', async () => {
    const home = open();
    home.check(3);
    await answer(false);
    home.check(2);
    expect(home.gold()).toBe(false);
    home.check(3);
    await answer(false);
    expect(home.gold()).toBe(true);
  });

  it.each([
    { what: 'on another screen', checkedHere: false, focused: true },
    { what: 'just after leaving Home', checkedHere: true, focused: false },
  ])('is gold without a celebration when the day was finished $what', ({ checkedHere, focused }) => {
    const home = open({ done: 1 });
    if (checkedHere) home.check(2);
    home.arrive({ done: 3, focused });
    expect(home.gold()).toBe(true);
    expect(home.flares()).toBe(0);
    expect(mockCelebrate).not.toHaveBeenCalled();
  });

  it('opens in gold on a finished day, in ice on a free one, and quietly', () => {
    expect(open({ done: 3 }).gold()).toBe(true);
    expect(open({ done: 0, planned: 0 }).gold()).toBe(false);
    expect(mockCelebrate).not.toHaveBeenCalled();
  });

  it('is ice again when one more habit is planned', () => {
    const home = open({ done: 3 });
    home.arrive({ done: 3, planned: 4 });
    expect(home.gold()).toBe(false);
  });
});
