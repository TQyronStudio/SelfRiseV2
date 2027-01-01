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
      said.push([...finishing.keys()].join());
      return finishing;
    },
    { initialProps: goals }
  );
  return { ...hook, said, now: () => [...hook.result.current.keys()] };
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

it('holds a goal logged to its end from the tap, and its time runs once it is stored', () => {
  const at = (currentValue: number, status = ACTIVE) =>
    ({ ...goal('a', status), currentValue, targetValue: 12 }) as Goal;
  const page = open([at(11)]);
  // Shown ahead: at the end of its bar, not stored as completed yet.
  page.rerender([at(12)]);
  expect(page.now()).toEqual(['a']);
  // A slow phone: the window has not come yet.
  act(() => jest.advanceTimersByTime(FINISHING_MS * 2));
  expect(page.now()).toEqual(['a']);
  page.rerender([at(12, COMPLETED)]);
  act(() => jest.advanceTimersByTime(FINISHING_MS - 10));
  expect(page.now()).toEqual(['a']);
  act(() => jest.advanceTimersByTime(20));
  expect(page.now()).toEqual([]);
  // It could not be stored: nothing to hold.
  page.rerender([at(11)]);
  page.rerender([at(12)]);
  page.rerender([at(11)]);
  expect(page.now()).toEqual([]);
});

it('knows the goal as it was before the log, from the tap until the window', () => {
  const at = (currentValue: number, status = ACTIVE) =>
    ({ ...goal('a', status), currentValue, targetValue: 12 }) as Goal;
  const before = at(11);
  const page = open([at(10)]);
  page.rerender([before]);
  page.rerender([at(12)]);
  expect(page.result.current.get('a')).toBe(before);
  page.rerender([at(12, COMPLETED)]);
  expect(page.result.current.get('a')).toBe(before);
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
