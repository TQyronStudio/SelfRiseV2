/**
 * The monthly challenge on Home (migration E17): loads the month's challenge,
 * keeps it live, and shows ONE card (ChallengeCard) — or the card's face before
 * its challenge (loading / on its way / failed, L-7). Tapping the card opens the
 * detail, which grows out of it (Home tab → ChallengeDetail).
 *
 * The moment listeners below (milestone, completion, month end, star change →
 * ModalQueue) are unchanged; E18 turns them into the new moments.
 */
import React, { useEffect, useRef, useState } from 'react';
import { EmitterSubscription, View } from 'react-native';
import { addAppEventListener } from '@/src/utils/appEvents';
import { MonthlyChallengeService } from '../../services/monthlyChallengeService';
import { MonthlyProgressTracker } from '../../services/monthlyProgressTracker';
import { challengeCardState } from '../../services/monthlyChallengeRules';
import { MonthlyChallenge, MonthlyChallengeProgress, AchievementCategory } from '../../types/gamification';
import type { StarLevelChangeData } from './StarLevelChangeModal';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useModalQueue, ModalPriority } from '@/src/contexts/ModalQueueContext';
import { DetailRect } from '@/src/components/ui';
import { ChallengeCard, ChallengeCardPlaceholder } from './ChallengeCard';
import { today as todayString } from '@/src/utils/date';

const PENDING_STAR_DEMOTION_KEY = 'pending_star_demotion';

interface MonthlyChallengeSectionProps {
  /** The card was tapped: its rectangle in the window, for the detail to grow from. */
  onOpen: (challenge: MonthlyChallenge, progress: MonthlyChallengeProgress, origin: DetailRect) => void;
  /** Its detail is open: the card hides — one card, not two. */
  detailOpen: boolean;
}

const MonthlyChallengeSection: React.FC<MonthlyChallengeSectionProps> = ({ onOpen, detailOpen }) => {
  const { enqueue: enqueueModal } = useModalQueue();
  const [challenge, setChallenge] = useState<MonthlyChallenge | null>(null);
  const [progress, setProgress] = useState<MonthlyChallengeProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    loadMonthlyChallenge();
    checkPendingDemotion();
  }, []);

  // Real-time progress updates listener
  useEffect(() => {
    if (!challenge) return;
    
    console.log(`🔄 Setting up real-time progress listener for challenge: ${challenge.id}`);
    
    const progressUpdateListener: EmitterSubscription = addAppEventListener(
      'monthly_progress_updated',
      async (eventData: any) => {
        console.log(`📈 Monthly progress update event received:`, eventData);
        
        // Only update if event is for our current challenge
        if (eventData.challengeId === challenge.id) {
          try {
            // Refresh progress data
            const updatedProgress = await MonthlyProgressTracker.getChallengeProgress(challenge.id);
            if (updatedProgress) {
              console.log(`✅ Real-time progress updated: ${updatedProgress.completionPercentage}%`);
              setProgress(updatedProgress);
            }
          } catch (error) {
            console.error('Failed to refresh progress on real-time update:', error);
          }
        }
      }
    );

    // Cleanup listener on unmount or challenge change
    return () => {
      console.log(`🛑 Cleaning up progress listener for challenge: ${challenge.id}`);
      progressUpdateListener.remove();
    };
  }, [challenge?.id]); // Re-setup listener when challenge changes

  // Challenge generation event listener
  useEffect(() => {
    const generationListener: EmitterSubscription = addAppEventListener(
      'monthly_challenge_challenge_generated',
      (eventData: any) => {
        console.log('🎊 New challenge generated event received:', eventData);
        // Reload challenge when lifecycle manager generates new one
        loadMonthlyChallenge();
      }
    );

    return () => {
      generationListener.remove();
    };
  }, []);

  // Completion event listener → enqueue to centralized modal queue
  useEffect(() => {
    const completionListener: EmitterSubscription = addAppEventListener(
      'monthly_challenge_completed',
      (eventData: any) => {
        console.log('🎉 Monthly challenge completed → ModalQueue');

        enqueueModal({
          type: 'monthly_challenge_completion',
          priority: ModalPriority.MONTHLY_CHALLENGE,
          props: { challenge, completionResult: eventData },
        });

        // Refresh progress (the detail reads the star levels itself)
        if (challenge && eventData.challengeId === challenge.id) {
          MonthlyProgressTracker.getChallengeProgress(challenge.id).then(updatedProgress => {
            if (updatedProgress) setProgress(updatedProgress);
          });
        }
      }
    );

    return () => {
      completionListener.remove();
    };
  }, [challenge?.id, enqueueModal]);

  // Failure event listener (month ended without completion) → enqueue
  useEffect(() => {
    const failureListener: EmitterSubscription = addAppEventListener(
      'monthly_challenge_failed',
      (eventData: any) => {
        console.log('😤 Monthly challenge failed → ModalQueue:', eventData);

        enqueueModal({
          type: 'monthly_challenge_failure',
          priority: ModalPriority.MONTHLY_CHALLENGE,
          props: { failureResult: eventData },
        });

      }
    );

    return () => {
      failureListener.remove();
    };
  }, [enqueueModal]);

  // Milestone celebration listener (25%, 50%, 75%) → enqueue
  useEffect(() => {
    const milestoneListener: EmitterSubscription = addAppEventListener(
      'monthly_milestone_reached',
      (eventData: any) => {
        console.log('🎯 Monthly milestone → ModalQueue:', eventData);

        if (eventData?.milestone && eventData?.challengeTitle) {
          enqueueModal({
            type: 'monthly_challenge_milestone',
            priority: ModalPriority.MONTHLY_CHALLENGE,
            props: {
              milestone: eventData.milestone,
              challengeTitle: eventData.challengeTitle,
              challengeTemplateId: eventData.challengeTemplateId,
              xpAwarded: eventData.xpAwarded || 0,
            },
          });

          // Also refresh progress
          if (challenge && eventData.challengeId === challenge.id) {
            MonthlyProgressTracker.getChallengeProgress(challenge.id).then(updatedProgress => {
              if (updatedProgress) setProgress(updatedProgress);
            });
          }
        }
      }
    );

    return () => {
      milestoneListener.remove();
    };
  }, [challenge?.id, enqueueModal]);

  // Star level change listener → enqueue (promotions) or save for next open (demotions)
  useEffect(() => {
    const starChangeListener: EmitterSubscription = addAppEventListener(
      'star_level_changed',
      (eventData: { category: AchievementCategory; previousStars: number; newStars: number; reason: string }) => {
        console.log('⭐ Star level changed → ModalQueue:', eventData);

        if (eventData.reason === 'reset') return;
        if (eventData.previousStars === eventData.newStars) return;

        const changeData: StarLevelChangeData = {
          category: eventData.category,
          previousStars: eventData.previousStars,
          newStars: eventData.newStars,
          reason: eventData.reason as StarLevelChangeData['reason'],
        };

        const isPromotion = eventData.newStars > eventData.previousStars;

        if (isPromotion) {
          enqueueModal({
            type: 'star_level_change',
            priority: ModalPriority.STAR_LEVEL_CHANGE,
            props: { data: changeData },
          });
        } else {
          // Demotion: save to AsyncStorage for next app open
          savePendingDemotion(changeData);
        }
      }
    );

    return () => {
      starChangeListener.remove();
    };
  }, [enqueueModal]);

  // Save demotion info for next app open
  const savePendingDemotion = async (data: StarLevelChangeData) => {
    try {
      await AsyncStorage.setItem(PENDING_STAR_DEMOTION_KEY, JSON.stringify(data));
      console.log('💾 Saved pending star demotion for next app open:', data);
    } catch (error) {
      console.error('Failed to save pending star demotion:', error);
    }
  };

  // Check for pending demotion on mount (next app open scenario)
  const checkPendingDemotion = async () => {
    try {
      const stored = await AsyncStorage.getItem(PENDING_STAR_DEMOTION_KEY);
      if (stored) {
        const data: StarLevelChangeData = JSON.parse(stored);
        await AsyncStorage.removeItem(PENDING_STAR_DEMOTION_KEY);
        console.log('📋 Found pending star demotion → ModalQueue:', data);
        // Small delay to let the screen load first
        setTimeout(() => {
          enqueueModal({
            type: 'star_level_change',
            priority: ModalPriority.STAR_LEVEL_CHANGE,
            props: { data },
          });
        }, 1000);
      }
    } catch (error) {
      console.error('Failed to check pending star demotion:', error);
    }
  };

  // Loads overlap (mount + "challenge generated" + progress events): only the
  // newest one may write, so a slow older "none yet" never wipes a known card.
  const loadSeq = useRef(0);

  const loadMonthlyChallenge = async () => {
    const seq = ++loadSeq.current;
    const latest = () => seq === loadSeq.current;
    try {
      // Known data always wins (challengeCardState): a refresh never blanks the
      // card, and a failed refresh never turns a known challenge into an error.
      setLoading(true);
      // Get current month's challenge
      let currentChallenge = await MonthlyChallengeService.getCurrentChallenge();

      // If no active challenge found, check for completed challenges from this month
      // (local month — the same one getCurrentChallenge uses, not UTC).
      if (!currentChallenge) {
        const currentMonth = todayString().substring(0, 7);
        currentChallenge = await MonthlyChallengeService.getChallengeForMonthIncludingCompleted(currentMonth);
      }
      if (!latest()) return;

      // If still no challenge, lifecycle manager will generate it
      // DO NOT generate here to avoid race conditions
      if (!currentChallenge) {
        console.log('⏳ No challenge yet - waiting for lifecycle manager to generate...');
        setChallenge(null);
        setProgress(null);
        setFailed(false);
        return;
      }

      // Get progress for the challenge
      const challengeProgress = await MonthlyProgressTracker.getChallengeProgress(currentChallenge.id);
      if (!latest()) return;

      setChallenge(currentChallenge);
      setProgress(challengeProgress);
      setFailed(false);
    } catch (error) {
      console.error('MonthlyChallengeSection.loadMonthlyChallenge error:', error);
      if (latest()) setFailed(true);
    } finally {
      if (latest()) setLoading(false);
    }
  };

  const cardRef = useRef<View>(null);
  const state = challengeCardState({ hasChallenge: !!challenge && !!progress, loading, failed });
  // Did the user SEE the card wait (skeleton, preparing, error)? Then the
  // challenge fades in when it comes; a quick start simply shows it.
  const waited = useRef(false);

  const open = () => {
    const card = cardRef.current;
    if (!card || !challenge || !progress) return;
    card.measureInWindow((x, y, width, height) =>
      onOpen(challenge, progress, { x, y, width, height })
    );
  };

  return (
    <View ref={cardRef} collapsable={false} style={{ opacity: detailOpen ? 0 : 1 }}>
      {state === 'ready' && challenge && progress ? (
        <ChallengeCard challenge={challenge} progress={progress} waited={waited.current} onOpen={open} />
      ) : (
        <ChallengeCardPlaceholder
          state={state === 'ready' ? 'loading' : state}
          retrying={failed && loading}
          onRetry={loadMonthlyChallenge}
          onShown={() => {
            waited.current = true;
          }}
        />
      )}
    </View>
  );
};

export default MonthlyChallengeSection;
