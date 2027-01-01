/**
 * The sunrise of a finished day and the window its tap may bring (DayDoneSunrise.tsx,
 * useWindowTurn.ts): what the tap has set off on the page is seen first, then the sun rises,
 * and the window opens once it has melted away.
 */
import React from 'react';
import { Text } from 'react-native';
import { act, render } from '@testing-library/react-native';
import { holdXpUntil } from '@/src/services/xpDisplay/xpWait';
import {
  celebrateDay,
  dayTakenBack,
  DayDoneSunriseLayer,
} from '../DayDoneSunrise';
import {
  SUNRISE_MS,
  SUNRISE_OVER_BY_MS,
  SUNRISE_YIELD_MS,
} from '../dayDoneLogic';
import { sunriseHolds, windowOpen } from '../stage';
import { useWindowTurn } from '../useWindowTurn';

jest.unmock('react-native');
jest.mock('react-native-reanimated', () => {
  const { useRef } = jest.requireActual('react');
  return {
    __esModule: true,
    default: { View: 'AnimatedView' },
    Easing: { linear: undefined },
    ReduceMotion: {},
    useAnimatedStyle: () => ({}),
    useDerivedValue: () => ({ value: 0 }),
    useReducedMotion: () => false,
    useSharedValue: (value: unknown) => useRef({ value }).current,
    withTiming: (
      to: number,
      { duration }: { duration: number },
      done?: (finished: boolean) => void
    ) => {
      setTimeout(() => done?.(true), duration);
      return to;
    },
  };
});
jest.mock('react-native-worklets', () => ({
  scheduleOnRN: (run: (...args: unknown[]) => void, ...args: unknown[]) =>
    run(...args),
}));
/** A canvas that never gets its picture. */
let mockDrawn = true;
jest.mock('@shopify/react-native-skia', () => {
  const path = () => ({
    moveTo: jest.fn(),
    lineTo: jest.fn(),
    quadTo: jest.fn(),
    close: jest.fn(),
  });
  const Part = ({ children }: { children?: React.ReactNode }) => children;
  return {
    Canvas: ({ children }: { children?: React.ReactNode }) =>
      mockDrawn ? children : null,
    Circle: Part,
    Group: Part,
    LinearGradient: Part,
    Path: Part,
    RadialGradient: Part,
    Rect: Part,
    Skia: { Path: { Make: path } },
    vec: () => 0,
  };
});
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 59, bottom: 34, left: 0, right: 0 }),
}));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ mode: 'light' }),
}));
let mockOnboarding = false;
jest.mock('@/src/contexts/TutorialContext', () => ({
  useTutorial: () => ({ state: { isActive: mockOnboarding } }),
}));
jest.mock('@/src/hooks/useI18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));
const mockFeel = jest.fn();
jest.mock('@/src/services/feelService', () => ({
  feel: (moment: string) => mockFeel(moment),
}));
let mockCovered = false;
jest.mock('@/src/components/ui', () => ({
  AppText: 'AppText',
  useOverlayCovered: () => mockCovered,
}));
jest.mock('@/src/components/ui/TopRow', () => ({
  TOP_ROW_HEIGHT: 44,
  TOP_ROW_OFFSET: 8,
}));

/** The outlet of the window queue: its head, once it is its turn. */
function Outlet({ head, itself }: { head: string | null; itself: boolean }) {
  return useWindowTurn(head, itself) ? <Text>{head}</Text> : null;
}
const App = ({
  head = null,
  itself = false,
}: {
  head?: string | null;
  itself?: boolean;
}) => (
  <>
    <DayDoneSunriseLayer />
    <Outlet head={head} itself={itself} />
  </>
);
/** In small steps: within one `act` React draws only at its end. */
const pass = async (ms: number) => {
  for (let left = ms; left >= 0; left -= 20) {
    await act(async () => {
      await jest.advanceTimersByTimeAsync(Math.min(left, 20));
    });
  }
};
const suns = () => mockFeel.mock.calls.filter(([m]) => m === 'dayDone').length;

let day = 0;
const open = () => {
  const view = render(<App />);
  const played: boolean[] = [];
  return {
    ...view,
    played,
    celebrate: (at?: number, kind: 'habits' | 'journal' = 'habits') => {
      void act(() => {
        void celebrateDay(kind, at).then(it => played.push(it));
      });
    },
    queue: (head: string | null, itself = false) =>
      view.rerender(<App head={head} itself={itself} />),
    shows: (head: string) => view.queryByText(head) !== null,
  };
};

beforeEach(() => {
  // A day of its own for every test: it is celebrated once.
  jest.useFakeTimers({ now: new Date(2026, 11, ++day, 12) });
  mockDrawn = true;
  mockOnboarding = false;
  mockCovered = false;
  mockFeel.mockClear();
});
afterEach(() => jest.useRealTimers());

it('the window of the same tap waits until the sun has melted away', async () => {
  const app = open();
  app.celebrate();
  // Queued before the first picture, or in the middle of it: the same.
  app.queue('trophy');
  await pass(0);
  expect(suns()).toBe(1);
  await pass(SUNRISE_MS - 20);
  expect(app.shows('trophy')).toBe(false);
  expect(app.played).toEqual([true]);
  await pass(40);
  expect(app.shows('trophy')).toBe(true);
  // The next one comes as the first is closed: nothing holds it any more.
  app.queue('chapter');
  await pass(0);
  expect(app.shows('chapter')).toBe(true);
});

it('first what the tap has set off on the page, then the sunrise, then the window', async () => {
  const app = open();
  app.celebrate(Date.now() + 480);
  app.queue('trophy');
  await pass(360);
  expect(suns()).toBe(0);
  await pass(40);
  expect(suns()).toBe(1);
  await pass(SUNRISE_MS - 60);
  expect(app.shows('trophy')).toBe(false);
  await pass(80);
  expect(app.shows('trophy')).toBe(true);
});

it('taken back on its way: no sunrise, and the window comes at once', async () => {
  const app = open();
  app.celebrate(Date.now() + 480);
  app.queue('trophy');
  await pass(200);
  act(() => dayTakenBack('habits'));
  await pass(0);
  expect(app.shows('trophy')).toBe(true);
  await pass(5000);
  expect(suns()).toBe(0);
  expect(app.played).toEqual([false]);
  // The day is still to be celebrated.
  app.queue(null);
  app.celebrate();
  await pass(0);
  expect(suns()).toBe(1);
  // Up already: it melts away.
  act(() => dayTakenBack('habits'));
  await pass(SUNRISE_YIELD_MS);
  expect(sunriseHolds()).toBe(false);
  await pass(5000);
});

it("a habit taken back leaves the Journal's sunrise alone", async () => {
  const app = open();
  app.celebrate(undefined, 'journal');
  await pass(300);
  act(() => dayTakenBack('habits'));
  await pass(SUNRISE_MS - 340);
  expect(sunriseHolds()).toBe(true);
  await pass(60);
  expect(sunriseHolds()).toBe(false);
});

it('a clock set back meanwhile does not keep it away', async () => {
  const app = open();
  app.celebrate(Date.now() + 3600_000);
  await pass(1020);
  expect(suns()).toBe(1);
  await pass(5000);
});

it('nobody waits for a sunrise that does not come: the second time in a day, in the intro', async () => {
  const app = open();
  app.celebrate();
  await pass(5000);
  app.celebrate(Date.now() + 480);
  await pass(0);
  expect(app.played).toEqual([true, false]);
  app.queue('trophy');
  expect(app.shows('trophy')).toBe(true);
  expect(suns()).toBe(1);

  jest.setSystemTime(new Date(2026, 11, ++day, 12));
  mockOnboarding = true;
  app.queue(null);
  app.celebrate(Date.now() + 480);
  await pass(0);
  expect(app.played).toEqual([true, false, false]);
});

it('a window that is open stays, and the sun does not rise behind it', async () => {
  const app = open();
  app.queue('trophy');
  expect(app.shows('trophy')).toBe(true);
  expect(windowOpen.get()).toBe(true);
  app.celebrate(Date.now() + 480);
  // Drawn again while it is not decided yet whether the sun comes.
  app.queue('trophy');
  expect(app.shows('trophy')).toBe(true);
  await pass(5000);
  expect(app.shows('trophy')).toBe(true);
  expect(app.played).toEqual([false]);
  expect(suns()).toBe(0);
  app.queue(null);
  expect(windowOpen.get()).toBe(false);
});

it('what a light has lit is seen first; a window that opens itself knows when', async () => {
  const app = open();
  holdXpUntil(Date.now() + 500);
  app.queue('trophy');
  await pass(480);
  expect(app.shows('trophy')).toBe(false);
  await pass(20);
  expect(app.shows('trophy')).toBe(true);

  app.queue(null);
  holdXpUntil(Date.now() + 500);
  app.queue('goal', true);
  expect(app.shows('goal')).toBe(true);
  await pass(1000);
});

it('a sheet opened over it is stronger than the sun', async () => {
  const app = open();
  app.celebrate();
  await pass(300);
  mockCovered = true;
  app.queue(null);
  await pass(SUNRISE_YIELD_MS);
  expect(sunriseHolds()).toBe(false);
  await pass(5000);
});

it('a sheet that is only just closing does not send it away', async () => {
  // The writing sheet: its entry finishes the day while it still slides down.
  mockCovered = true;
  const app = open();
  app.celebrate();
  await pass(300);
  mockCovered = false;
  app.queue(null);
  await pass(SUNRISE_MS - 340);
  expect(sunriseHolds()).toBe(true);
  await pass(60);
  expect(sunriseHolds()).toBe(false);
});

it('a scene that is never drawn keeps neither the window nor the ones after it', async () => {
  mockDrawn = false;
  const app = open();
  app.celebrate();
  app.queue('trophy');
  await pass(SUNRISE_OVER_BY_MS - 20);
  expect(app.shows('trophy')).toBe(false);
  await pass(40);
  expect(app.shows('trophy')).toBe(true);
  expect(sunriseHolds()).toBe(false);
  expect(suns()).toBe(0);
});
