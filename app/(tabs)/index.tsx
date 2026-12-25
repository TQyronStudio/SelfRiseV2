import React, { useCallback, useState, useEffect, useRef } from 'react';
import { StyleSheet, View, DeviceEventEmitter } from 'react-native';
import { useI18n } from '@/src/hooks/useI18n';
import { useDesign } from '@/src/contexts/ThemeContext';
import { MonthlyChallengeSection } from '@/src/components/challenges';
import { ChallengeDetail } from '@/src/components/challenges/ChallengeDetail';
import { DetailRect, useTabPageInsets } from '@/src/components/ui';
import { MonthlyProgressIntegration } from '@/src/services/monthlyProgressIntegration';
import { useRouter } from 'expo-router';
import { useHabits } from '@/src/contexts/HabitsContext';
// useOptimizedGamification removed - components use GamificationService directly
import { GamificationService } from '@/src/services/gamificationService';
import { useHomeCustomization } from '@/src/contexts/HomeCustomizationContext';
import { today } from '@/src/utils/date';
import {
  XPSourceType,
  MonthlyChallenge,
  MonthlyChallengeProgress
} from '@/src/types/gamification';
import { XP_REWARDS } from '@/src/constants/gamification';
import { AdBanner } from '@/src/components/ads/AdBanner';
import { RoundButton } from '@/src/components/ui/TopRow';
import { HomePage } from '@/src/components/home/HomePage';

export default function HomeScreen() {
  const { t } = useI18n();
  const { c } = useDesign();
  const { bar, bottomInset } = useTabPageInsets();
  const router = useRouter();
  const { actions, state: habitsState } = useHabits();
  const { state: customizationState, actions: customizationActions } = useHomeCustomization();
  const [showCustomizationModal, setShowCustomizationModal] = useState(false);
  // The challenge detail grows out of its card (E17; replaces the old window).
  // Origin in the window → relative to this screen. The detail keeps itself live.
  const rootRef = useRef<View>(null);
  const [pageSize, setPageSize] = useState({ width: 0, height: 0 });
  const [challengeDetail, setChallengeDetail] = useState<{
    challenge: MonthlyChallenge;
    progress: MonthlyChallengeProgress;
    origin: DetailRect;
  } | null>(null);

  // The customize button of the top row (migration E3; was the tab header)
  useEffect(() => {
    const customizeListener = DeviceEventEmitter.addListener(
      'openHomeCustomization',
      () => {
        setShowCustomizationModal(true);
      }
    );

    return () => {
      customizeListener.remove();
    };
  }, []);
  
  // 🚀 CRITICAL: Initialize Monthly Progress Integration immediately on app start
  useEffect(() => {
    const initializeMonthlyProgress = async () => {
      try {
        // Check if already initialized to prevent warning logs
        const status = MonthlyProgressIntegration.getStatus();
        if (status.isInitialized) {
          console.log('ℹ️ [HOME] MonthlyProgressIntegration already initialized, skipping...');
          console.log('📊 [HOME] Integration status:', status);
          return;
        }

        console.log('🔧 [HOME] Explicitly initializing MonthlyProgressIntegration...');
        await MonthlyProgressIntegration.initialize();
        console.log('✅ [HOME] MonthlyProgressIntegration initialized successfully!');

        // Log integration status for debugging
        const newStatus = MonthlyProgressIntegration.getStatus();
        console.log('📊 [HOME] Integration status:', newStatus);
      } catch (error) {
        console.error('❌ [HOME] Failed to initialize MonthlyProgressIntegration:', error);
      }
    };

    initializeMonthlyProgress();
  }, []); // Run once on mount



  const handleStreakPress = () => {
    // Navigate to journal tab for now
    router.push('/(tabs)/journal');
  };

  const handleOpenChallenge = (
    challenge: MonthlyChallenge,
    progress: MonthlyChallengeProgress,
    origin: DetailRect
  ) => {
    const root = rootRef.current;
    if (!root) return;
    root.measureInWindow((px, py) =>
      setChallengeDetail({
        challenge,
        progress,
        origin: { ...origin, x: origin.x - px, y: origin.y - py },
      })
    );
  };

  // One check at a time per habit: the storage toggle reads, then writes — two
  // at once could store twice or give the XP twice (the Habits tab has the same
  // guard). XP is handled entirely by the storage layer.
  // Stable (actions change with every habits state): the habit rows are
  // memoized, so one check re-renders only its own row.
  const inFlight = useRef(new Set<string>());
  const latestActions = useRef(actions);
  latestActions.current = actions;
  const handleHabitToggle = useCallback(async (habitId: string) => {
    if (inFlight.current.has(habitId)) return;
    inFlight.current.add(habitId);
    try {
      await latestActions.current.toggleCompletion(habitId, today(), false);
    } catch (error) {
      console.error('Failed to toggle habit:', error);
    } finally {
      inFlight.current.delete(habitId);
    }
  }, []);
  const isHabitBusy = useCallback((habitId: string) => inFlight.current.has(habitId), []);

  // Visible sections in the user's order (E11e: the seven sections of the new
  // Home; stored layouts of the old ten are translated by mergeHomeComponents).
  const sectionIds = customizationState.isLoading
    ? []
    : customizationState.preferences.components
        .filter(component => component.visible)
        .sort((a, b) => a.order - b.order)
        .map(component => component.id);

  // Component rendering map for dynamic ordering
  const renderComponent = (componentId: string) => {
    switch (componentId) {
      case 'monthlyChallenges':
        return (
          <MonthlyChallengeSection
            key={componentId}
            onOpen={handleOpenChallenge}
            detailOpen={challengeDetail !== null}
          />
        );
      default:
        return null;
    }
  };

  // NOTE (audit N8, July 2026): a dead 'challengeCompleted' listener used to
  // live here — nothing ever emitted that event (the real one is
  // 'monthly_challenge_completed', handled by MonthlyChallengeSection via the
  // ModalQueue). Removed together with its duplicate completion modal.
  // New events must be declared in src/utils/appEvents.ts (typed event bus).

  return (
    <View
      ref={rootRef}
      style={[styles.container, { backgroundColor: c.canvas }]}
      onLayout={e => {
        const { width, height } = e.nativeEvent.layout;
        setPageSize(prev =>
          prev.width === width && prev.height === height ? prev : { width, height }
        );
      }}
    >
      <HomePage
        actions={
          <>
            <RoundButton
              signature="trophy"
              tone="reward"
              label={t('achievements.title')}
              onPress={() => router.push('/achievements')}
            />
            <RoundButton
              icon="grid-outline"
              label={t('home.customization.title')}
              onPress={() => DeviceEventEmitter.emit('openHomeCustomization')}
            />
          </>
        }
        sections={sectionIds}
        renderSection={renderComponent}
        bottomInset={bottomInset}
        onToggleHabit={handleHabitToggle}
        isHabitBusy={isHabitBusy}
        onOpenJournal={handleStreakPress}
        onWriteEntry={() =>
          router.push('/(tabs)/journal?quickAction=addGratitude')
        }
        customizing={showCustomizationModal}
        onCustomizeClosed={() => setShowCustomizationModal(false)}
      />

      {challengeDetail && pageSize.width > 0 && (
        <ChallengeDetail
          challenge={challengeDetail.challenge}
          progress={challengeDetail.progress}
          origin={challengeDetail.origin}
          size={pageSize}
          bottomInset={bottomInset}
          onClosed={() => setChallengeDetail(null)}
        />
      )}

      {/* AdMob Banner - right above the tab bar — stays above the detail (as on Habits) */}
      <View style={[styles.bannerContainer, { bottom: bar, backgroundColor: c.canvas }]}>
        <AdBanner />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  bannerContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
});
