/**
 * The Goals data actions in ONE place (migration E15b): the Goals tab and the
 * goal detail log, undo, save and delete through the same rules — the detail
 * must not copy them (technical-guides:Goals.md).
 *
 * - log: one at a time, in the order tapped (a queue); the storage pays XP,
 *   milestones and the completion; a log that completes the goal enqueues the
 *   goal_completion window, read against the status BEFORE the log (two fast
 *   taps never celebrate twice); the note says only what the storage reported
 *   (logNoteParts) and offers Undo — in the same queue.
 * - save: create / update; a target lowered under the progress completes the
 *   goal and gets its window. Throws when not saved (the composer keeps it).
 * - delete goal / delete entry / reorder: a calm sentence on failure, never
 *   error.message.
 * The newest actions are always used: the context's deleteProgress looks the
 * entry up in its own render's state, and Undo comes seconds after the log.
 */
import { useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useProblemNote } from '@/src/components/ui/ProblemNote';
import { useModalQueue, ModalPriority } from '@/src/contexts/ModalQueueContext';
import { useGoals } from '@/src/contexts/GoalsContext';
import { useI18n } from '@/src/hooks/useI18n';
import { getGoalStorageImpl } from '@/src/config/featureFlags';
import {
  AddGoalProgressInput,
  CreateGoalInput,
  Goal,
  GoalStatus,
  UpdateGoalInput,
} from '@/src/types/goal';
import { loggedAmount, LogMode, logNoteParts } from '@/src/screens/goals/goalsPageLogic';
import { readingEarnsXp } from '@/src/utils/goalCalculations';
import { registerXpOrigin } from '@/src/services/xpDisplay/xpOriginRegistry';

const goalStorage = getGoalStorageImpl();
const SHOWN_CELEBRATIONS_KEY = 'goal_completion_celebrations_shown';

export interface GoalLogToast {
  key: number;
  message: string;
  /** `at` = where the Undo button is: the XP it takes back shows "−N XP" there. */
  undo: ((at?: { x: number; y: number }) => void) | null;
}

export function useGoalActions() {
  const { t } = useI18n();
  const { actions } = useGoals();
  const { enqueue } = useModalQueue();
  const { showProblem } = useProblemNote();
  const latest = useRef(actions);
  latest.current = actions;
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const [toast, setToast] = useState<GoalLogToast | null>(null);

  /** The completion window (through the queue), remembered so it never shows twice. */
  const celebrate = async (goal: Goal) => {
    try {
      enqueue({ type: 'goal_completion', priority: ModalPriority.GOAL_COMPLETION, props: { goal } });
      const stored = await AsyncStorage.getItem(SHOWN_CELEBRATIONS_KEY);
      const shown = new Set<string>(stored ? JSON.parse(stored) : []);
      shown.add(`${goal.id}_${goal.completedDate}`);
      await AsyncStorage.setItem(SHOWN_CELEBRATIONS_KEY, JSON.stringify(Array.from(shown)));
    } catch (error) {
      // What triggered it IS saved: a failed window must never turn it into an error.
      console.error('Goal completion window failed:', error);
    }
  };

  const undo = (progressId: string, goalId: string, at?: { x: number; y: number }) => {
    setToast(null);
    // The XP taken back leaves visibly from the Undo button (XpDisplay's loss).
    if (at) registerXpOrigin({ source: 'goal_progress', sourceId: goalId }, at);
    // In the log queue: a log still running must not write the goal's value
    // over the delete's recalculation.
    queue.current = queue.current.then(async () => {
      try {
        // Reverses exactly the entry's XP and recalculates the goal (a
        // completion it caused is undone; milestones stay paid).
        await latest.current.deleteProgress(progressId);
      } catch (error) {
        console.error('Goal progress not undone:', error);
        showProblem({ message: t('goals.errors.undoFailed') });
      }
    });
  };

  const log = (goal: Goal, input: AddGoalProgressInput, mode: LogMode) => {
    queue.current = queue.current.then(async () => {
      let logged;
      let xpDue = mode === 'add';
      try {
        const before = await goalStorage.getById(goal.id);
        // A measure goal's reading is due XP only when closer to the target (E16).
        if (before?.kind === 'measure' && mode === 'set') {
          xpDue = readingEarnsXp(before.targetValue, before.currentValue, input.value);
        }
        logged = await latest.current.addProgress(input);
        const after = await goalStorage.getById(goal.id);
        if (after && after.status === GoalStatus.COMPLETED && before?.status !== GoalStatus.COMPLETED) {
          await celebrate(after);
        }
      } catch (error) {
        console.error('Goal progress not saved:', error);
        showProblem({ message: t('goals.errors.logFailed') });
        return;
      }
      // Only what the storage reports it did (E14c, D-4).
      const { noXp, milestone } = logNoteParts(mode, logged, xpDue);
      const parts = [
        t('goals.log.logged', { amount: loggedAmount(mode, input.value, goal.unit, t('common.locale')) }),
        ...(milestone !== null ? [t('goals.log.milestone', { percent: milestone })] : []),
        ...(noXp ? [t('goals.log.noXpLeft')] : []),
      ];
      const id = logged.id;
      setToast({ key: Date.now(), message: parts.join(' · '), undo: at => undo(id, goal.id, at) });
    });
  };

  /** Stores the goal; throws when it could not be stored (the composer keeps it open). */
  const saveGoal = async (editing: Goal | undefined, data: CreateGoalInput | UpdateGoalInput): Promise<Goal> => {
    if (!editing) return latest.current.createGoal(data as CreateGoalInput);
    const updated = await latest.current.updateGoal(editing.id, data as UpdateGoalInput);
    // Lowering the target under the progress completes the goal (storage pays
    // the XP) — it gets its window like a completion by progress.
    if (updated.status === GoalStatus.COMPLETED && editing.status !== GoalStatus.COMPLETED) {
      await celebrate(updated);
    }
    return updated;
  };

  const deleteGoal = async (goal: Goal): Promise<boolean> => {
    try {
      // The XP the goal earned stays (technical-guides:Goals.md).
      await latest.current.deleteGoal(goal.id);
      return true;
    } catch (error) {
      console.error('Goal not deleted:', error);
      showProblem({ message: t('goals.errors.deleteFailed') });
      return false;
    }
  };

  const deleteEntry = (progressId: string) => {
    queue.current = queue.current.then(async () => {
      try {
        await latest.current.deleteProgress(progressId);
      } catch (error) {
        console.error('Goal progress not deleted:', error);
        showProblem({ message: t('goals.errors.entryDeleteFailed') });
      }
    });
  };

  const reorder = async (orders: { id: string; order: number }[]) => {
    try {
      await latest.current.updateGoalOrder(orders);
    } catch (error) {
      console.error('Goals not reordered:', error);
      showProblem({ message: t('goals.errors.reorderFailed') });
    }
  };

  return {
    log,
    toast,
    dismissToast: () => setToast(null),
    saveGoal,
    deleteGoal,
    deleteEntry,
    reorder,
  };
}
