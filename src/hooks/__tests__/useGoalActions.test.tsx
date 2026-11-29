/**
 * The Goals data actions shared by the tab and the detail (E15b).
 * - a log that completes the goal opens its window ONCE (status before/after
 *   from storage, not from the card's old object);
 * - a failed log is a calm sentence, no note;
 * - the note says what the storage reported; Undo deletes through the NEWEST
 *   actions, in the log queue;
 * - a failed completion window never turns a saved goal into an error.
 */
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useGoalActions } from '../useGoalActions';
import { GoalStatus } from '../../types/goal';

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
  mockAddProgress.mockResolvedValueOnce({ id: 'p1', xpAwarded: 35, milestonesPaid: [] });
  const { result } = renderHook(() => useGoalActions());
  act(() => result.current.log(goal, input, 'add'));
  await waitFor(() => expect(result.current.toast).not.toBeNull());
  expect(mockEnqueue).toHaveBeenCalledTimes(1);
  expect(result.current.toast!.message).toContain('goals.log.logged');

  await act(async () => {
    result.current.toast!.undo!();
  });
  await waitFor(() => expect(mockDeleteProgress).toHaveBeenCalledWith('p1'));
});

it('a goal already completed before the log is not celebrated again', async () => {
  mockGetById.mockResolvedValue({ id: 'g', status: GoalStatus.COMPLETED });
  mockAddProgress.mockResolvedValueOnce({ id: 'p2', xpAwarded: 0, milestonesPaid: [] });
  const { result } = renderHook(() => useGoalActions());
  act(() => result.current.log(goal, input, 'add'));
  await waitFor(() => expect(result.current.toast).not.toBeNull());
  expect(mockEnqueue).not.toHaveBeenCalled();
  expect(result.current.toast!.message).toContain('goals.log.noXpLeft');
});

it('a failed log is a calm sentence and no note', async () => {
  mockGetById.mockResolvedValue({ id: 'g', status: GoalStatus.ACTIVE });
  mockAddProgress.mockRejectedValueOnce(new Error('db'));
  const { result } = renderHook(() => useGoalActions());
  act(() => result.current.log(goal, input, 'add'));
  await waitFor(() => expect(mockShowProblem).toHaveBeenCalledWith({ message: 'goals.errors.logFailed' }));
  expect(result.current.toast).toBeNull();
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
