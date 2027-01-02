/**
 * Where the windows of the queue come out (ModalQueueOutlet): in their turn, not over what
 * their own tap has set off on the page (useWindowTurn).
 */
import React from 'react';
import { Keyboard } from 'react-native';
import { act, render } from '@testing-library/react-native';
import { SUNRISE_OVER_BY_MS } from '@/src/components/moments/dayDoneLogic';
import {
  badgePlays,
  setSunriseUp,
  windowOpen,
} from '@/src/components/moments/stage';
import { holdXpUntil } from '@/src/services/xpDisplay/xpWait';
import {
  ModalPriority,
  type ModalQueueContextValue,
  ModalQueueOutlet,
  ModalQueueProvider,
  useModalQueue,
} from '../ModalQueueContext';

jest.unmock('react-native');
let mockCurtainUp = false;
jest.mock('@/src/components/ui/launchCurtain', () => ({
  useLaunch: () => ({ curtainUp: mockCurtainUp }),
}));
let mockConsent = 'idle';
jest.mock('@/src/services/startup', () => ({
  useConsentState: () => mockConsent,
}));
jest.mock('@/src/components/achievements/TrophyWindow', () => ({
  TrophyWindow: 'TrophyWindow',
}));
jest.mock('@/src/components/moments/MomentWindows', () => ({
  BonusEntryWindow: 'BonusEntryWindow',
  ChapterWindow: 'ChapterWindow',
  GoalDoneWindow: 'GoalDoneWindow',
  MultiplierWindow: 'MultiplierWindow',
  StreakWindow: 'StreakWindow',
}));
jest.mock('@/src/components/challenges/ChallengeDoneWindow', () => ({
  ChallengeDoneWindow: 'ChallengeDoneWindow',
}));
jest.mock('@/src/components/challenges/ChallengeMoments', () => ({
  MonthRecapWindow: 'MonthRecapWindow',
}));
jest.mock('@/src/components/gamification/MultiplierActivationModal', () => ({
  MultiplierActivationModal: 'MultiplierActivationModal',
}));

let queue: ModalQueueContextValue;
function Page() {
  queue = useModalQueue();
  return null;
}
/** How long the XP of a window fly once it is closed (XpDisplay; it is around the outlet). */
let mockFlight = 0;
function XpLayer({ children }: { children: React.ReactNode }) {
  const { queueLength } = useModalQueue();
  const last = React.useRef(queueLength);
  React.useEffect(() => {
    if (queueLength < last.current && mockFlight > 0) badgePlays(mockFlight);
    last.current = queueLength;
  }, [queueLength]);
  return children;
}
const app = () => (
  <ModalQueueProvider>
    <XpLayer>
      <Page />
      <ModalQueueOutlet />
    </XpLayer>
  </ModalQueueProvider>
);
const open = () => {
  const view = render(app());
  return {
    ...view,
    shows: (name: string) =>
      view.UNSAFE_queryAllByType(name as never).length > 0,
  };
};
const pass = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
const enqueue = (
  type:
    | 'achievement'
    | 'celebration_streak_milestone'
    | 'goal_completion'
    | 'level_up',
  props: Record<string, unknown> = {}
) =>
  act(() =>
    queue.enqueue({ type, priority: ModalPriority.ACHIEVEMENT, props })
  );

beforeEach(() => {
  jest.useFakeTimers();
  mockCurtainUp = false;
  mockConsent = 'idle';
  mockFlight = 0;
});
afterEach(() => {
  act(() => setSunriseUp(false));
  jest.useRealTimers();
});

it('a window comes at once when nothing else has the screen', () => {
  const view = open();
  enqueue('achievement');
  expect(view.shows('TrophyWindow')).toBe(true);
});

it.each([
  ['achievement', 'TrophyWindow'],
  ['level_up', 'ChapterWindow'],
] as const)('a window of trophies (%s) knows whose XP it has', (type, name) => {
  const view = open();
  enqueue(type, { tier: 'rare', payers: ['t1', 't2'] });
  const { payers } = view.UNSAFE_getByType(name as never).props;
  expect(payers).toEqual(['t1', 't2']);
});

it('no window opens under the privacy windows; it comes once they are answered', async () => {
  mockConsent = 'asking';
  const view = open();
  enqueue('achievement');
  await pass(3000);
  expect(view.shows('TrophyWindow')).toBe(false);
  mockConsent = 'idle';
  view.rerender(app());
  await pass(100);
  expect(view.shows('TrophyWindow')).toBe(true);
});

it('it waits for the sunrise, in the queue all the time', async () => {
  const view = open();
  setSunriseUp(true);
  enqueue('celebration_streak_milestone', { streakDays: 7 });
  await pass(2000);
  expect(view.shows('StreakWindow')).toBe(false);
  // Its XP and the quiet notes wait with it.
  expect(queue.queuedTypes).toEqual(['celebration_streak_milestone']);
  // What is on the page is still seen: Home's crystal takes its light.
  expect(windowOpen.get()).toBe(false);
  await act(async () => setSunriseUp(false));
  expect(view.shows('StreakWindow')).toBe(true);
  expect(windowOpen.get()).toBe(true);
  act(() => queue.closeCurrentModal());
  expect(windowOpen.get()).toBe(false);
});

it('it puts the keyboard away as it opens, not while it still waits', async () => {
  const away = jest.spyOn(Keyboard, 'dismiss').mockImplementation();
  open();
  setSunriseUp(true);
  enqueue('achievement');
  await pass(1000);
  expect(away).not.toHaveBeenCalled(); // somebody writes meanwhile
  await act(async () => setSunriseUp(false));
  expect(away).toHaveBeenCalledTimes(1);
  act(() => queue.closeCurrentModal());
  expect(away).toHaveBeenCalledTimes(1);
  away.mockRestore();
});

it('gone with the outlet, a window covers nothing any more', () => {
  const view = open();
  enqueue('achievement');
  expect(windowOpen.get()).toBe(true);
  view.unmount();
  expect(windowOpen.get()).toBe(false);
});

it('a window always comes, whatever got stuck', async () => {
  const view = open();
  setSunriseUp(true);
  enqueue('achievement');
  await pass(SUNRISE_OVER_BY_MS - 10);
  expect(view.shows('TrophyWindow')).toBe(false);
  await pass(20);
  expect(view.shows('TrophyWindow')).toBe(true);
});

it('it waits for a landing, unless it knows itself when to open', async () => {
  const view = open();
  holdXpUntil(Date.now() + 500);
  enqueue('goal_completion', { goal: {}, opening: { at: 0, off: null } });
  expect(view.shows('GoalDoneWindow')).toBe(true);
  act(() => queue.closeCurrentModal());
  enqueue('achievement');
  expect(view.shows('TrophyWindow')).toBe(false);
  await pass(500);
  expect(view.shows('TrophyWindow')).toBe(true);
});

it('the next one comes once the XP of the one before it are in the badge', async () => {
  const view = open();
  mockFlight = 1900;
  enqueue('achievement');
  enqueue('celebration_streak_milestone', { streakDays: 7 });
  await act(async () => queue.closeCurrentModal());
  // Nothing covers them on their way.
  expect(view.shows('StreakWindow')).toBe(false);
  expect(windowOpen.get()).toBe(false);
  await pass(1890);
  expect(view.shows('StreakWindow')).toBe(false);
  await pass(20);
  expect(view.shows('StreakWindow')).toBe(true);
  await act(async () => queue.closeCurrentModal());
  await pass(3000);
});

it('a finished goal behind another window waits for them, too', async () => {
  const view = open();
  mockFlight = 1900;
  enqueue('achievement');
  enqueue('goal_completion', { goal: {}, opening: { at: 0, off: null } });
  await act(async () => queue.closeCurrentModal());
  await pass(1890);
  expect(view.shows('GoalDoneWindow')).toBe(false);
  await pass(20);
  expect(view.shows('GoalDoneWindow')).toBe(true);
  await act(async () => queue.closeCurrentModal());
  await pass(3000);
});

it('and at once when there is nothing to fly', async () => {
  const view = open();
  enqueue('achievement');
  enqueue('celebration_streak_milestone', { streakDays: 7 });
  await act(async () => queue.closeCurrentModal());
  expect(view.shows('StreakWindow')).toBe(true);
});

it('under the launch curtain nothing opens', () => {
  mockCurtainUp = true;
  const view = open();
  enqueue('achievement');
  expect(view.shows('TrophyWindow')).toBe(false);
  mockCurtainUp = false;
  view.rerender(app());
  expect(view.shows('TrophyWindow')).toBe(true);
});
