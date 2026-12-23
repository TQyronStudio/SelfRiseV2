/**
 * E32 review: a change the challenge counts but that moves no XP (an entry past
 * the paid ones, an edit, an unpaid goal completion, a deleted goal) nudges the
 * tracker — once per burst, after the XP batch window.
 */
import { refreshChallengeSoon } from '../challengeRefresh';
import { MonthlyProgressTracker } from '../monthlyProgressTracker';
import { XPSourceType } from '../../types/gamification';

jest.mock('../monthlyProgressTracker', () => ({
  MonthlyProgressTracker: { updateMonthlyProgress: jest.fn(async () => undefined) },
}));

const update = MonthlyProgressTracker.updateMonthlyProgress as jest.Mock;

beforeEach(() => {
  jest.useFakeTimers();
  update.mockClear();
});
afterEach(() => jest.useRealTimers());

test('a burst of changes recounts once, with amount 0, after the batch window', () => {
  refreshChallengeSoon(XPSourceType.JOURNAL_ENTRY, 'a');
  refreshChallengeSoon(XPSourceType.JOURNAL_ENTRY, 'b');
  jest.advanceTimersByTime(500);
  expect(update).not.toHaveBeenCalled(); // never before the XP events' own batch
  jest.advanceTimersByTime(400);
  expect(update).toHaveBeenCalledTimes(1);
  expect(update).toHaveBeenCalledWith(XPSourceType.JOURNAL_ENTRY, 0, 'b', undefined);
});

test('different sources each get their recount', () => {
  refreshChallengeSoon(XPSourceType.GOAL_PROGRESS, 'g');
  refreshChallengeSoon(XPSourceType.GOAL_COMPLETION, 'g');
  jest.advanceTimersByTime(1000);
  expect(update.mock.calls.map(c => c[0])).toEqual([XPSourceType.GOAL_PROGRESS, XPSourceType.GOAL_COMPLETION]);
});
