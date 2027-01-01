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
 * - a log that passes 25 / 50 / 75 % is felt firmly when its light comes to the
 *   notch, and not at all when it was taken back before;
 * - Undo calls off its own window and touch, and a later log's window when the
 *   goal is not finished without the entry;
 * - a log of today is on the card at the tap: its light, its touch and the window
 *   are timed from then, however long the storage takes;
 * - "+N XP" of a log that passes a milestone comes once its light has been seen;
 * - a failed completion window never turns a saved goal into an error.
 */
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { NOTE_MS, useGoalActions } from '../useGoalActions';
import { GoalStatus } from '../../types/goal';
import { BAR_FIRST_MS, LIGHT_MS } from '../../screens/goals/goalsPageLogic';
import { xpWait } from '../../services/xpDisplay/xpWait';
import { today } from '../../utils/date';

let mockReducedMotion = false;
jest.mock('react-native-reanimated', () => ({ useReducedMotion: () => mockReducedMotion }));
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

beforeEach(() => {
  jest.clearAllMocks();
  mockReducedMotion = false;
});

it('a log that completes the goal celebrates once; the note offers Undo', async () => {
  mockGetById
    .mockResolvedValueOnce({ id: 'g', status: GoalStatus.ACTIVE })
    .mockResolvedValueOnce({ id: 'g', status: GoalStatus.COMPLETED, completedDate: '2026-11-29' })
    .mockResolvedValueOnce({ id: 'g', status: GoalStatus.ACTIVE });
  mockAddProgress.mockResolvedValueOnce({ id: 'p1', xpAwarded: 35, milestonesPaid: [], milestoneReached: null });
  const { result } = renderHook(() => useGoalActions());
  act(() => result.current.log(goal, input, 'add'));
  await waitFor(() => expect(result.current.note).not.toBeNull());
  expect(mockEnqueue).toHaveBeenCalledTimes(1);
  expect(result.current.note!.message).toContain('goals.log.logged');
  // The tap answers at once; the window has its own moment, when the bar is full.
  expect(mockFeel.mock.calls).toEqual([['saved']]);
  const { opening } = mockEnqueue.mock.calls[0][0].props;
  expect(opening.off).toBeNull();
  expect(opening.at - Date.now()).toBeGreaterThan(BAR_FIRST_MS - 300);
  expect(opening.at - Date.now()).toBeLessThanOrEqual(BAR_FIRST_MS);

  await act(async () => {
    result.current.note!.undo();
  });
  await waitFor(() => expect(mockDeleteProgress).toHaveBeenCalledWith('p1'));
  expect(mockShowProblem).not.toHaveBeenCalled();
  // Undone before it opened: the window is called off.
  await expect(opening.off).resolves.toBe(true);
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
  expect(note.message).toContain('goals.log.milestone50');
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

it.each([
  ['calls the window off: without it the goal is not finished', GoalStatus.ACTIVE, true],
  ['leaves the window: the goal is finished all the same', GoalStatus.COMPLETED, false],
])('Undo of the log before the last one %s', async (_name, left, off) => {
  const is = (status: GoalStatus) => ({ id: 'g', status });
  const entry = (id: string) => ({ id, xpAwarded: 10, milestonesPaid: [], milestoneReached: null });
  mockGetById
    .mockResolvedValueOnce(is(GoalStatus.ACTIVE)).mockResolvedValueOnce(is(GoalStatus.ACTIVE))
    .mockResolvedValueOnce(is(GoalStatus.ACTIVE)).mockResolvedValueOnce(is(GoalStatus.COMPLETED))
    .mockResolvedValueOnce(is(left));
  let answer = (_entry: object) => {};
  mockAddProgress.mockResolvedValueOnce(entry('older')).mockImplementationOnce(
    () => new Promise(stored => { answer = stored; })
  );
  const { result } = renderHook(() => useGoalActions());
  act(() => result.current.log(goal, input, 'add'));
  await waitFor(() => expect(result.current.note).not.toBeNull());
  const older = result.current.note!;
  // The second tap finishes the goal. While it is being stored, the card still offers the
  // Undo of the first one.
  await act(async () => result.current.log(goal, input, 'add'));
  await act(async () => older.undo());
  await act(async () => answer(entry('newer')));
  await waitFor(() => expect(mockDeleteProgress).toHaveBeenCalledWith('older'));
  await act(async () => undefined);
  expect(mockEnqueue).toHaveBeenCalledTimes(1);
  await expect(mockEnqueue.mock.calls[0][0].props.opening.off).resolves.toBe(off);
  expect(mockShowProblem).not.toHaveBeenCalled();
});

it('its window waits for the Undo from the tap on, also behind a log still being stored', async () => {
  const is = (status: GoalStatus) => ({ id: 'g', status });
  mockGetById
    .mockResolvedValueOnce(is(GoalStatus.ACTIVE)).mockResolvedValueOnce(is(GoalStatus.COMPLETED))
    .mockResolvedValue(is(GoalStatus.ACTIVE));
  let answer = (_entry: object) => {};
  mockAddProgress
    .mockResolvedValueOnce({ id: 'p1', xpAwarded: 35, milestonesPaid: [], milestoneReached: null })
    .mockImplementationOnce(() => new Promise(stored => { answer = stored; }));
  const { result } = renderHook(() => useGoalActions());
  act(() => result.current.log(goal, input, 'add'));
  await waitFor(() => expect(result.current.note).not.toBeNull());
  const { opening } = mockEnqueue.mock.calls[0][0].props;
  const { undo } = result.current.note!;
  await act(async () => result.current.log({ ...(goal as object), id: 'other' } as never, input, 'add'));
  await act(async () => undo());
  // Its turn may come any moment: it must not open and close again.
  expect(mockDeleteProgress).not.toHaveBeenCalled();
  expect(opening.off).not.toBeNull();
  await act(async () => answer({ id: 'p2', xpAwarded: 0, milestonesPaid: [], milestoneReached: null }));
  await expect(opening.off).resolves.toBe(true);
});

it('an Undo that fails leaves the window: the goal is still finished', async () => {
  const quiet = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  mockGetById
    .mockResolvedValueOnce({ id: 'g', status: GoalStatus.ACTIVE })
    .mockResolvedValueOnce({ id: 'g', status: GoalStatus.COMPLETED });
  mockAddProgress.mockResolvedValueOnce({ id: 'p1', xpAwarded: 35, milestonesPaid: [], milestoneReached: null });
  mockDeleteProgress.mockRejectedValueOnce(new Error('db'));
  const { result } = renderHook(() => useGoalActions());
  act(() => result.current.log(goal, input, 'add'));
  await waitFor(() => expect(result.current.note).not.toBeNull());
  await act(async () => result.current.note!.undo());
  await expect(mockEnqueue.mock.calls[0][0].props.opening.off).resolves.toBe(false);
  expect(mockShowProblem).toHaveBeenCalledWith({ message: 'goals.errors.undoFailed' });
  quiet.mockRestore();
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

describe('a log that passes a milestone', () => {
  const at = (currentValue: number, targetValue = 100) => ({
    id: 'g',
    status: currentValue >= targetValue ? GoalStatus.COMPLETED : GoalStatus.ACTIVE,
    currentValue,
    targetValue,
  });
  /** One log that takes the goal of 100 from one value to another. */
  const logFrom = async (from: number, to: number, milestone: number | null = null) => {
    mockGetById.mockResolvedValueOnce(at(from)).mockResolvedValueOnce(at(to));
    mockAddProgress.mockResolvedValueOnce({ id: `p${to}`, xpAwarded: 10, milestoneReached: milestone });
    const key = view.result.current.note?.key;
    act(() => view.result.current.log(goal, { ...input, value: to - from }, 'add'));
    await waitFor(() => expect(view.result.current.note?.key ?? key).not.toBe(key));
    return view.result.current.note!;
  };
  const felt = () => mockFeel.mock.calls.map(call => call[0]);
  const pass = (ms: number) => act(() => jest.advanceTimersByTime(ms));
  let view: ReturnType<typeof open>;
  const open = () => renderHook(() => useGoalActions());

  beforeEach(() => {
    jest.useFakeTimers();
    // Long after the last light: XP waits for none of the tests before.
    xpWait(Date.now() + 60_000);
    view = open();
  });
  afterEach(() => jest.useRealTimers());

  it('is felt firmly as the light comes to the notch', async () => {
    const note = await logFrom(40, 60, 50);
    expect(note).toMatchObject({ milestone: 50, lightMs: LIGHT_MS });
    pass(LIGHT_MS - 100);
    expect(felt()).toEqual([]);
    pass(100);
    expect(felt()).toEqual(['goalMilestone']);
  });

  it('is an ordinary log when it passes nothing, and the end of the bar is the window\'s', async () => {
    expect(await logFrom(30, 40)).toMatchObject({ lightMs: 0 });
    // 75 % on the way to the end: the light runs through it.
    expect(await logFrom(70, 100, 75)).toMatchObject({ lightMs: LIGHT_MS });
    pass(LIGHT_MS * 2);
    expect(felt()).toEqual(['saved', 'saved']);
  });

  it('is not felt when it was taken back before, or when the page was left', async () => {
    const note = await logFrom(40, 60, 50);
    pass(LIGHT_MS / 2);
    await act(async () => note.undo());
    pass(LIGHT_MS);
    await logFrom(20, 30, 25);
    view.unmount();
    pass(LIGHT_MS);
    expect(felt()).toEqual([]);
  });

  it('two in a row are one thud: the first light gives way to the second', async () => {
    await logFrom(20, 30, 25);
    pass(LIGHT_MS / 2);
    await logFrom(30, 55, 50);
    pass(LIGHT_MS * 2);
    expect(felt()).toEqual(['goalMilestone']);
  });

  it('with reduced motion there is no light, so nothing waits for it', async () => {
    mockReducedMotion = true;
    view = open();
    expect(await logFrom(40, 60, 50)).toMatchObject({ milestone: 50, lightMs: 0 });
    expect(felt()).toEqual(['goalMilestone']);
  });

  describe('today', () => {
    /** The tap; the storage answers (or fails) `takes` ms later. */
    const tap = async (from: number, to: number, takes: number, fails = false) => {
      mockGetById.mockResolvedValueOnce(at(from)).mockResolvedValueOnce(at(to));
      mockAddProgress.mockImplementationOnce(
        () =>
          new Promise((stored, failed) =>
            setTimeout(
              () => (fails ? failed(new Error('db')) : stored({ id: 'p', xpAwarded: 10, milestoneReached: 50 })),
              takes
            )
          )
      );
      // Its first step: the goal as it is stored.
      await act(async () => view.result.current.log(goal, { ...input, date: today(), value: to - from }, 'add'));
    };
    const passes = (ms: number) => act(async () => void jest.advanceTimersByTime(ms));

    it('the light is on its way from the tap: the storage does not hold its touch up', async () => {
      await tap(40, 60, 300);
      await passes(300);
      expect(view.result.current.note).toMatchObject({ milestone: 50, lightMs: LIGHT_MS - 300 });
      await passes(LIGHT_MS - 301);
      expect(felt()).toEqual([]);
      await passes(1);
      expect(felt()).toEqual(['goalMilestone']);
    });

    it('a storage slower than the light: the sentence has nothing to wait for', async () => {
      await tap(40, 60, LIGHT_MS + 400);
      await passes(LIGHT_MS);
      expect(felt()).toEqual(['goalMilestone']);
      expect(view.result.current.note).toBeNull();
      await passes(400);
      expect(view.result.current.note).toMatchObject({ milestone: 50, lightMs: 0 });
    });

    it('the window of a finished goal opens over the full bar, not a storage later', async () => {
      const tapped = Date.now();
      await tap(90, 100, 300);
      await passes(300);
      expect(mockEnqueue.mock.calls[0][0].props.opening.at).toBe(tapped + BAR_FIRST_MS);
    });

    it.each([
      ['a notch comes once its light was seen', 40, 60, BAR_FIRST_MS],
      ['nothing new comes at once', 30, 40, 0],
      ["the goal's end waits for its window, not for the light", 70, 100, 0],
    ])('the XP of a log that reaches %s', async (_name, from, to, wait) => {
      await tap(from, to, 300);
      expect(xpWait()).toBe(wait);
      await passes(300);
    });

    it('without a light its XP waits for nothing', async () => {
      mockReducedMotion = true;
      view = open();
      await tap(40, 60, 300);
      expect(xpWait()).toBe(0);
      await passes(300);
    });

    it('is felt although an older log is taken back meanwhile, of this goal or another', async () => {
      const older = await logFrom(30, 40);
      await tap(40, 60, 300);
      await act(async () => older.undo());
      await passes(300);
      await passes(LIGHT_MS);
      expect(felt()).toEqual(['saved', 'goalMilestone']);
    });

    it('is not felt when it could not be stored', async () => {
      await tap(40, 60, 300, true);
      await passes(300);
      await passes(LIGHT_MS);
      expect(mockShowProblem).toHaveBeenCalledTimes(1);
      expect(felt()).toEqual([]);
    });
  });
});
