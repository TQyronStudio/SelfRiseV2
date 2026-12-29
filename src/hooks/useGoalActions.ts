/**
 * The Goals data actions in ONE place (migration E15b): the Goals tab and the
 * goal detail log, undo, save and delete through the same rules — the detail
 * must not copy them (technical-guides:Goals.md).
 *
 * - log: one at a time, in the order tapped (a queue); the storage pays XP,
 *   milestones and the completion; a log that completes the goal enqueues the
 *   goal_completion window, read against the status BEFORE the log (two fast
 *   taps never celebrate twice) and opened once the bar has filled up (an Undo
 *   until then calls it off); the note says only what the storage reported
 *   (logNoteParts) and offers Undo — in the same queue. The note is shown IN
 *   the goal's own card / detail (GoalLogNote), never as a bar at the bottom:
 *   the eyes are on the card that just moved.
 * - save: create / update; a target lowered under the progress completes the
 *   goal and gets its window. Throws when not saved (the composer keeps it).
 * - delete goal / delete entry / reorder: a calm sentence on failure, never
 *   error.message.
 * The newest actions are always used: the context's deleteProgress looks the
 * entry up in its own render's state, and Undo comes seconds after the log.
 */
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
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
import { BAR_FIRST_MS, loggedAmount, LogMode, logNoteParts } from '@/src/screens/goals/goalsPageLogic';
import { readingEarnsXp } from '@/src/utils/goalCalculations';
import { feel } from '@/src/services/feelService';
import type { MomentOpening } from '@/src/components/moments/momentOpening';
import { registerXpOrigin } from '@/src/services/xpDisplay/xpOriginRegistry';

const goalStorage = getGoalStorageImpl();
const SHOWN_CELEBRATIONS_KEY = 'goal_completion_celebrations_shown';

/** How long a log can be taken back from its card / detail. */
export const NOTE_MS = 5000;

/** What a log did — shown in its goal's card or detail for NOTE_MS. */
export interface GoalLogNote {
  key: number;
  /** When it appeared (Date.now): a ring mounted later drains only what is left. */
  shownAt: number;
  goalId: string;
  /** What was logged — the card's matching one-tap amount shows a check. */
  mode: LogMode;
  value: number;
  /** "+5 km" — the amount as logged (loggedAmount). */
  amount: string;
  /** The highest milestone THIS log paid (null = none). */
  milestone: number | null;
  /** An "add" that earned no XP: the goal's XP for today are used. */
  noXp: boolean;
  /** The whole sentence, for VoiceOver ("+5 km logged · 50 % — milestone reached"). */
  message: string;
  /** `at` = where the Undo button is: the XP it takes back shows "−N XP" there. */
  undo: (at?: { x: number; y: number }) => void;
}

export function useGoalActions() {
  const { t } = useI18n();
  const { actions } = useGoals();
  const { enqueue } = useModalQueue();
  const { showProblem } = useProblemNote();
  const latest = useRef(actions);
  latest.current = actions;
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const [note, setNote] = useState<GoalLogNote | null>(null);
  // Each log's own key: two logs in one millisecond are still two notes.
  const noteKey = useRef(0);
  // The note's time is kept HERE, not by the ring on screen: a note whose card
  // is gone (a completing log moves it to Completed, reorder mode unmounts the
  // list) still ends on time and never comes back later with a stale Undo.
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (noteTimer.current) clearTimeout(noteTimer.current);
  }, []);
  /** Ends the note with this key — never a newer one. */
  const endNote = (key: number) => setNote(n => (n?.key === key ? null : n));

  /**
   * The completion window (through the queue), remembered so it never shows twice. It takes
   * its place in the queue at once (a trophy of the same log comes after it, the held XP
   * wait), and opens when the bar behind it is full.
   */
  const celebrate = async (goal: Goal, opening: MomentOpening) => {
    try {
      enqueue({ type: 'goal_completion', priority: ModalPriority.GOAL_COMPLETION, props: { goal, opening } });
      const stored = await AsyncStorage.getItem(SHOWN_CELEBRATIONS_KEY);
      const shown = new Set<string>(stored ? JSON.parse(stored) : []);
      shown.add(`${goal.id}_${goal.completedDate}`);
      await AsyncStorage.setItem(SHOWN_CELEBRATIONS_KEY, JSON.stringify(Array.from(shown)));
    } catch (error) {
      // What triggered it IS saved: a failed window must never turn it into an error.
      console.error('Goal completion window failed:', error);
    }
  };

  const undo = (
    progressId: string,
    goalId: string,
    key: number,
    opening: MomentOpening,
    at?: { x: number; y: number }
  ) => {
    // The window has not opened yet: there is nothing to celebrate any more.
    opening.off = true;
    // Only its own note: a log queued meanwhile keeps its note and its Undo.
    endNote(key);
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
      const opening: MomentOpening = { at: 0, off: false };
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
          opening.at = Date.now() + BAR_FIRST_MS;
          await celebrate(after, opening);
        }
        // Also for the log that finished the goal: its own moment comes with the window, later.
        feel('saved');
      } catch (error) {
        console.error('Goal progress not saved:', error);
        showProblem({ message: t('goals.errors.logFailed') });
        return;
      }
      // Only what the storage reports it did (E14c, D-4).
      const { noXp, milestone } = logNoteParts(mode, logged, xpDue);
      const amount = loggedAmount(mode, input.value, goal.unit, t('common.locale'));
      const message = [
        t('goals.log.logged', { amount }),
        ...(milestone !== null ? [t('goals.log.milestone', { percent: milestone })] : []),
        ...(noXp ? [t('goals.log.noXpLeft')] : []),
      ].join(' · ');
      const id = logged.id;
      const key = ++noteKey.current;
      // One Undo per log: a double tap must not delete twice.
      let undone = false;
      if (noteTimer.current) clearTimeout(noteTimer.current);
      noteTimer.current = setTimeout(() => endNote(key), NOTE_MS);
      setNote({
        key,
        shownAt: Date.now(),
        goalId: goal.id,
        mode,
        value: input.value,
        amount,
        milestone,
        noXp,
        message,
        undo: at => {
          if (undone) return;
          undone = true;
          undo(id, goal.id, key, opening, at);
        },
      });
      // The card says it with motion; VoiceOver / TalkBack hear the sentence.
      AccessibilityInfo.announceForAccessibility(message);
    });
  };

  /** Stores the goal; throws when it could not be stored (the composer keeps it open). */
  const saveGoal = async (editing: Goal | undefined, data: CreateGoalInput | UpdateGoalInput): Promise<Goal> => {
    if (!editing) return latest.current.createGoal(data as CreateGoalInput);
    const updated = await latest.current.updateGoal(editing.id, data as UpdateGoalInput);
    // Lowering the target under the progress completes the goal (storage pays
    // the XP) — it gets its window like a completion by progress.
    if (updated.status === GoalStatus.COMPLETED && editing.status !== GoalStatus.COMPLETED) {
      await celebrate(updated, { at: Date.now() + BAR_FIRST_MS, off: false });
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
    note,
    saveGoal,
    deleteGoal,
    deleteEntry,
    reorder,
  };
}
