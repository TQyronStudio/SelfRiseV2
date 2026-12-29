/**
 * A goal reached on the Goals page: its card keeps its place until the bar is full and the
 * window stands over it (useFinishing.ts), and only a goal finished right now does.
 */
import { act, renderHook } from '@testing-library/react-native';
import { BAR_FIRST_MS } from '@/src/screens/goals/goalsPageLogic';
import { type Goal, GoalStatus } from '@/src/types/goal';
import { FINISHING_MS, useFinishing } from '../useFinishing';

const goal = (id: string, status: GoalStatus) => ({ id, status }) as Goal;
const { ACTIVE, COMPLETED } = GoalStatus;

function open(goals: Goal[]) {
  /** What every single render said: a frame without the card would be a jump. */
  const said: string[] = [];
  const hook = renderHook(
    (list: Goal[]) => {
      const finishing = useFinishing(list);
      said.push([...finishing].join());
      return finishing;
    },
    { initialProps: goals }
  );
  return { ...hook, said, now: () => [...hook.result.current] };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('keeps a goal just reached in its place until its window is there', () => {
  const page = open([goal('a', ACTIVE), goal('b', ACTIVE)]);
  expect(page.now()).toEqual([]);
  page.rerender([goal('a', COMPLETED), goal('b', ACTIVE)]);
  expect(page.now()).toEqual(['a']);
  act(() => jest.advanceTimersByTime(FINISHING_MS - 10));
  expect(page.now()).toEqual(['a']);
  act(() => jest.advanceTimersByTime(20));
  expect(page.now()).toEqual([]);
  expect(FINISHING_MS).toBeGreaterThan(BAR_FIRST_MS);
});

it('shows no frame with the card gone', () => {
  const page = open([goal('a', ACTIVE)]);
  page.said.length = 0;
  page.rerender([goal('a', COMPLETED)]);
  // The first pass is thrown away by React; what is drawn already keeps the card.
  expect(page.said[page.said.length - 1]).toBe('a');
  expect(page.said.length).toBeLessThanOrEqual(3);
});

it('leaves goals that were finished before alone, also one loaded later', () => {
  const page = open([]);
  page.rerender([goal('old', COMPLETED), goal('a', ACTIVE)]);
  expect(page.now()).toEqual([]);
  page.rerender([goal('old', COMPLETED), goal('a', ACTIVE)]);
  expect(page.now()).toEqual([]);
});

it('lets go at once when the log is taken back', () => {
  const page = open([goal('a', ACTIVE)]);
  page.rerender([goal('a', COMPLETED)]);
  page.rerender([goal('a', ACTIVE)]);
  expect(page.now()).toEqual([]);
});

it('holds it once: a later change of the list neither lets go nor begins again', () => {
  const page = open([goal('a', ACTIVE)]);
  page.rerender([goal('a', COMPLETED)]);
  act(() => jest.advanceTimersByTime(FINISHING_MS - 100));
  // Another log, or the page reading its goals again: the card still stays.
  page.rerender([goal('a', COMPLETED)]);
  expect(page.now()).toEqual(['a']);
  act(() => jest.advanceTimersByTime(150));
  expect(page.now()).toEqual([]);
});
