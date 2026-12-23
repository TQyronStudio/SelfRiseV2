/**
 * The monthly challenge on Home (migration E17): loads the month's challenge,
 * keeps it live, and shows ONE card (ChallengeCard) — or the card's face before
 * its challenge (loading / on its way / failed, L-7). Tapping the card opens the
 * detail, which grows out of it (Home tab → ChallengeDetail).
 *
 * The moments (milestone, challenge complete, the month ended) are told app-wide
 * by ChallengeMomentsLayer (E18) — this section only keeps its card current.
 */
import React, { useEffect, useRef, useState } from 'react';
import { EmitterSubscription, View } from 'react-native';
import { addAppEventListener } from '@/src/utils/appEvents';
import { MonthlyChallengeService } from '../../services/monthlyChallengeService';
import { MonthlyProgressTracker } from '../../services/monthlyProgressTracker';
import { challengeCardState } from '../../services/monthlyChallengeRules';
import { MonthlyChallenge, MonthlyChallengeProgress } from '../../types/gamification';
import { DetailRect } from '@/src/components/ui';
import { ChallengeCard, ChallengeCardPlaceholder } from './ChallengeCard';
import { today as todayString } from '@/src/utils/date';
import { useToday } from '@/src/hooks/useToday';

interface MonthlyChallengeSectionProps {
  /** The card was tapped: its rectangle in the window, for the detail to grow from. */
  onOpen: (challenge: MonthlyChallenge, progress: MonthlyChallengeProgress, origin: DetailRect) => void;
  /** Its detail is open: the card hides — one card, not two. */
  detailOpen: boolean;
}

const MonthlyChallengeSection: React.FC<MonthlyChallengeSectionProps> = ({ onOpen, detailOpen }) => {
  const [challenge, setChallenge] = useState<MonthlyChallenge | null>(null);
  const [progress, setProgress] = useState<MonthlyChallengeProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  // Reloads when the day changes too (midnight, or back from the background on
  // a later day): on the 1st the card moves to the new month's challenge
  // instead of keeping last month's until the app restarts (E32). The
  // lifecycle's "challenge generated" event below fills it when it is made.
  const day = useToday();
  useEffect(() => {
    loadMonthlyChallenge();
  }, [day]);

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

  // Completed: the card turns to Done. The moment itself (one window) is told
  // app-wide by ChallengeMomentsLayer (E18) — not here.
  useEffect(() => {
    const sub = addAppEventListener('monthly_challenge_completed', eventData => {
      if (challenge && eventData.challengeId === challenge.id) {
        MonthlyProgressTracker.getChallengeProgress(challenge.id).then(updatedProgress => {
          if (updatedProgress) setProgress(updatedProgress);
        });
      }
    });
    return () => sub.remove();
  }, [challenge?.id]);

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
      // A run of days may have broken overnight without any event (E32)
      MonthlyProgressTracker.recountStoredFacts(currentChallenge);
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
