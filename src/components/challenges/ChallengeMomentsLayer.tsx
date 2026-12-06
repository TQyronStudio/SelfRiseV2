/**
 * The challenge moments' ears (migration E18): turns the challenge services'
 * events into the three moments — app-wide, not on Home (a moment is not a
 * screen's, and Home may be frozen in the background). Mounted once in the root
 * layout, inside the XP display (quiet notes) and the moment queue (windows).
 * The windows themselves: ChallengeMoments.tsx (drawn by ModalQueueOutlet).
 */
import { useCallback, useEffect, useRef } from 'react';
import { useModalQueue, ModalPriority } from '@/src/contexts/ModalQueueContext';
import { useI18n } from '@/src/hooks/useI18n';
import { readMonthRecap } from '@/src/services/monthRecapStore';
import { foldMilestones, MilestoneEvent } from '@/src/services/monthlyChallengeRules';
import { addAppEventListener } from '@/src/utils/appEvents';
import { MonthlyChallengeFailureResult } from '@/src/types/gamification';
import { useMomentNotes } from '@/src/components/xp/XpDisplay';

/** Milestone events of one write arrive within a few ms; this gathers them. */
const MILESTONE_GATHER_MS = 250;

/**
 * Turns the challenge services' events into the three moments. Mounted once in
 * the root layout, inside the XP display (quiet notes) and the moment queue.
 */
export function ChallengeMomentsLayer() {
  const { enqueue } = useModalQueue();
  const { showPlainNote } = useMomentNotes();
  const { t } = useI18n();
  const shownRecaps = useRef(new Set<string>());

  // The month recap: from its event, or — when the closure ran before anyone
  // listened (app start) — from where it was kept. Whichever comes first; once.
  const showRecap = useCallback(
    (recap: MonthlyChallengeFailureResult | null) => {
      if (!recap?.challenge || shownRecaps.current.has(recap.challengeId)) return;
      shownRecaps.current.add(recap.challengeId);
      enqueue({ type: 'monthly_challenge_failure', priority: ModalPriority.MONTHLY_CHALLENGE, props: { recap } });
    },
    [enqueue]
  );
  useEffect(() => {
    // It stays stored until its window closes (MonthRecapWindow clears it).
    void readMonthRecap().then(showRecap);
    const sub = addAppEventListener('monthly_challenge_failed', event => {
      showRecap(event as MonthlyChallengeFailureResult);
    });
    return () => sub.remove();
  }, [showRecap]);

  useEffect(() => {
    const sub = addAppEventListener('monthly_challenge_completed', completion => {
      if (!completion?.challenge) return;
      enqueue({
        type: 'monthly_challenge_completion',
        priority: ModalPriority.MONTHLY_CHALLENGE,
        props: { completion },
      });
    });
    return () => sub.remove();
  }, [enqueue]);

  // Milestones: the events of one write are gathered, then told once.
  const gathered = useRef<{ events: MilestoneEvent[]; month: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const flush = () => {
      timer.current = null;
      const batch = gathered.current;
      gathered.current = null;
      const note = batch ? foldMilestones(batch.events) : null;
      if (!batch || !note) return;
      const [a, b, c] = note.percents;
      const title =
        note.percents.length >= 3
          ? t('monthlyChallenge.moments.milestonesThree', { first: a, second: b, third: c })
          : note.percents.length === 2
            ? t('monthlyChallenge.moments.milestonesTwo', { first: a, second: b })
            : t('monthlyChallenge.moments.milestoneNote', { percent: a });
      showPlainNote({
        icon: 'flag',
        overline: t('monthlyChallenge.card.overline', { month: batch.month }),
        title,
        xp: note.xp,
      });
    };
    const sub = addAppEventListener('monthly_milestone_reached', event => {
      if (!event?.challengeId || !event.milestone) return;
      if (!gathered.current) {
        gathered.current = {
          events: [],
          // The note has one line: the overline names the month's (only) challenge,
          // the title just the share — a challenge's name would be cut off.
          month: new Date().toLocaleDateString(t('common.locale'), { month: 'long' }),
        };
      }
      gathered.current.events.push({
        challengeId: event.challengeId,
        milestone: event.milestone,
        xpAwarded: event.xpAwarded ?? 0,
        completionPercentage: event.completionPercentage,
      });
      if (!timer.current) timer.current = setTimeout(flush, MILESTONE_GATHER_MS);
    });
    return () => {
      sub.remove();
      // Reset both: a stale timer id would block every later flush.
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      gathered.current = null;
    };
  }, [showPlainNote, t]);

  return null;
}

