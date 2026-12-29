/**
 * The Goals data actions shared by the tab and the detail (E15b).
 * - a log that completes the goal opens its window ONCE (status before/after
 *   from storage, not from the card's old object);
 * - a failed log is a calm sentence, no note;
 * - the note says what the storage reported; Undo deletes through the NEWEST
 *   actions, in the log queue;
 * - the note belongs to ONE goal (its card shows it), VoiceOver hears it; its
 *   time is kept by the hook (ends with no ring on screen), Undo ends only its
 *   own note and deletes once;
 * - a failed completion window never turns a saved goal into an error.
 */
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { NOTE_MS, useGoalActions } from '../useGoalActions';
import { GoalStatus } from '../../types/goal';
import { BAR_FIRST_MS } from '../../screens/goals/goalsPageLogic';

const mockAddProgress = jest.fn();
const mockDeleteProgress = jest.fn(async () => undefined);
const mockUpdateGoal = jest.fn();
jest.mock('../../contexts/GoalsContext', () => ({
  useGoals: () => ({
    actions: {
      addProgress: mockAddProgress,
      deleteProgress: mockDeleteProgress,
      updateGoal: mockUpdateGoal,
      createGoal: jest.fn(),
      deleteGoal: jest.fn(),
      updateGoalOrder: jest.fn(),
    },
  }),
}));
const mockGetById = jest.fn();
jest.mock('../../config/featureFlags', () => ({
  getGoalStorageImpl: () => ({ getById: (...a: unknown[]) => mockGetById(...a) }),
}));
const mockEnqueue = jest.fn();
jest.mock('../../contexts/ModalQueueContext', () => ({
  useModalQueue: () => ({ enqueue: mockEnqueue }),
  ModalPriority: { GOAL_COMPLETION: 1 },
}));
const mockFeel = jest.fn();
jest.mock('../../services/feelService', () => ({ feel: (m: string) => mockFeel(m) }));
const mockShowProblem = jest.fn();
jest.mock('../../components/ui/ProblemNote', () => ({
  useProblemNote: () => ({ showProblem: mockShowProblem }),
}));
jest.mock('../useI18n', () => ({
  useI18n: () => ({
    t: (k: string, o?: Record<string, unknown>) =>
      k === 'common.locale' ? 'en-US' : o ? `${k}:${JSON.stringify(o)}` : k,
  }),
}));

const goal = { id: 'g', title: 'Read', unit: 'books', status: GoalStatus.ACTIVE } as never;
const input = { goalId: 'g', value: 1, note: '', date: '2026-11-29', progressType: 'add' as const };

beforeEach(() => jest.clearAllMocks());

it('a log that completes the goal celebrates once; the note offers Undo', async () => {
  mockGetById
    .mockResolvedValueOnce({ id: 'g', status: GoalStatus.ACTIVE })
    .mockResolvedValueOnce({ id: 'g', status: GoalStatus.COMPLETED, completedDate: '2026-11-29' });
  mockAddProgress.mockResolvedValueOnce({ id: 'p1', xpAwarded: 35, milestonesPaid: [], milestoneReached: null });
  const { result } = renderHook(() => useGoalActions());
  act(() => result.current.log(goal, input, 'add'));
  await waitFor(() => expect(result.current.note).not.toBeNull());
  expect(mockEnqueue).toHaveBeenCalledTimes(1);
  expect(result.current.note!.message).toContain('goals.log.logged');
  // The tap answers at once; the window has its own moment, when the bar is full.
  expect(mockFeel.mock.calls).toEqual([['saved']]);
  const { opening } = mockEnqueue.mock.calls[0][0].props;
  expect(opening.off).toBe(false);
  expect(opening.at - Date.now()).toBeGreaterThan(BAR_FIRST_MS - 300);
  expect(opening.at - Date.now()).toBeLessThanOrEqual(BAR_FIRST_MS);

  await act(async () => {
    result.current.note!.undo();
  });
  await waitFor(() => expect(mockDeleteProgress).toHaveBeenCalledWith('p1'));
  // Undone before it opened: the window is called off.
  expect(opening.off).toBe(true);
  // Undone: the card's note leaves at once.
  expect(result.current.note).toBeNull();
});

it('the note belongs to its goal, says what was logged, and is announced', async () => {
  mockGetById.mockResolvedValue({ id: 'g', status: GoalStatus.ACTIVE });
  mockAddProgress.mockResolvedValueOnce({ id: 'p3', xpAwarded: 15, milestonesPaid: [50], milestoneReached: 50 });
  const { result } = renderHook(() => useGoalActions());
  act(() => result.current.log(goal, { ...input, value: 5 }, 'add'));
  await waitFor(() => expect(result.current.note).not.toBeNull());
  const note = result.current.note!;
  // The card of goal "g" shows it; the +5 button (add, 5) shows the check.
  expect(note).toMatchObject({ goalId: 'g', mode: 'add', value: 5, milestone: 50, noXp: false });
  expect(note.amount).toContain('5');
  expect(note.message).toContain('goals.log.milestone');
  expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith(note.message);
});

it('the note ends on its own after NOTE_MS — kept by the hook, not by a ring on screen', async () => {
  jest.useFakeTimers();
  try {
    mockGetById.mockResolvedValue({ id: 'g', status: GoalStatus.ACTIVE });
    mockAddProgress
      .mockResolvedValueOnce({ id: 'p4', xpAwarded: 10, milestonesPaid: [], milestoneReached: null })
      .mockResolvedValueOnce({ id: 'p5', xpAwarded: 10, milestonesPaid: [], milestoneReached: null });
    const { result } = renderHook(() => useGoalActions());
    act(() => result.current.log(goal, input, 'add'));
    await waitFor(() => expect(result.current.note).not.toBeNull());
    const first = result.current.note!.key;

    // A second log 3 s later: the first note's time no longer counts.
    act(() => jest.advanceTimersByTime(3000));
    act(() => result.current.log(goal, input, 'add'));
    await waitFor(() => expect(result.current.note!.key).not.toBe(first));
    act(() => jest.advanceTimersByTime(NOTE_MS - 1000));
    expect(result.current.note).not.toBeNull();
    // Its own time runs out — with no card or ring mounted at all.
    act(() => jest.advanceTimersByTime(1000));
    expect(result.current.note).toBeNull();
  } finally {
    jest.useRealTimers();
  }
});

it('Undo ends only its own note and deletes once, even when tapped twice', async () => {
  mockGetById.mockResolvedValue({ id: 'g', status: GoalStatus.ACTIVE });
  mockAddProgress
    .mockResolvedValueOnce({ id: 'p6', xpAwarded: 10, milestonesPaid: [], milestoneReached: null })
    .mockResolvedValueOnce({ id: 'p7', xpAwarded: 10, milestonesPaid: [], milestoneReached: null });
  const { result } = renderHook(() => useGoalActions());
  act(() => result.current.log(goal, input, 'add'));
  await waitFor(() => expect(result.current.note).not.toBeNull());
  const older = result.current.note!;
  act(() => result.current.log(goal, input, 'add'));
  await waitFor(() => expect(result.current.note!.key).not.toBe(older.key));
  const newer = result.current.note!.key;

  // The older note's Undo lands late (its button was measured first).
  await act(async () => {
    older.undo();
    older.undo();
  });
  await waitFor(() => expect(mockDeleteProgress).toHaveBeenCalledWith('p6'));
  expect(mockDeleteProgress).toHaveBeenCalledTimes(1);
  expect(result.current.note?.key).toBe(newer);
});

it('a goal already completed before the log is not celebrated again', async () => {
  mockGetById.mockResolvedValue({ id: 'g', status: GoalStatus.COMPLETED });
  mockAddProgress.mockResolvedValueOnce({ id: 'p2', xpAwarded: 0, milestonesPaid: [], milestoneReached: null });
  const { result } = renderHook(() => useGoalActions());
  act(() => result.current.log(goal, input, 'add'));
  await waitFor(() => expect(result.current.note).not.toBeNull());
  expect(mockEnqueue).not.toHaveBeenCalled();
  expect(mockFeel).toHaveBeenCalledTimes(1);
  expect(mockFeel).toHaveBeenCalledWith('saved');
  expect(result.current.note!.noXp).toBe(true);
  expect(result.current.note!.message).toContain('goals.log.noXpLeft');
});

it('a failed log is a calm sentence and no note', async () => {
  mockGetById.mockResolvedValue({ id: 'g', status: GoalStatus.ACTIVE });
  mockAddProgress.mockRejectedValueOnce(new Error('db'));
  const { result } = renderHook(() => useGoalActions());
  act(() => result.current.log(goal, input, 'add'));
  await waitFor(() => expect(mockShowProblem).toHaveBeenCalledWith({ message: 'goals.errors.logFailed' }));
  expect(result.current.note).toBeNull();
  expect(mockFeel).not.toHaveBeenCalled();
});

it('a failed completion window does not undo a saved goal edit', async () => {
  mockUpdateGoal.mockResolvedValueOnce({ id: 'g', status: GoalStatus.COMPLETED });
  mockEnqueue.mockImplementationOnce(() => {
    throw new Error('window');
  });
  const { result } = renderHook(() => useGoalActions());
  let saved: unknown;
  await act(async () => {
    saved = await result.current.saveGoal(goal, { targetValue: 1 });
  });
  expect(saved).toEqual({ id: 'g', status: GoalStatus.COMPLETED });
});
