/**
 * The Goals tab (migration E14: the page is GoalsPage — overview, deadline line,
 * pace cards with one-tap logging and Undo; reorder mode GoalsReorderView).
 *
 * The DATA rules (log, Undo, save, delete, reorder; the completion window; calm
 * error sentences) are useGoalActions — shared with the goal detail
 * (technical-guides:Goals.md).
 * Creating and editing is one composer sheet (E15, GoalComposer): ideas, the
 * deadline presets and the calendar live inside it.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { router, useLocalSearchParams } from 'expo-router';
import { RoundButton, TopRow } from '@/src/components/ui/TopRow';
import { AdBanner } from '@/src/components/ads/AdBanner';
import { GoalComposer } from '@/src/components/goals/composer/GoalComposer';
import { GoalsPage } from '@/src/components/goals/page/GoalsPage';
import { GoalsReorderView } from '@/src/components/goals/page/GoalsReorderView';
import { CreateGoalInput, Goal, UpdateGoalInput } from '@/src/types/goal';
import { useGoalsData } from '@/src/hooks/useGoalsData';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';
import { useToday } from '@/src/hooks/useToday';
import { useGoalActions } from '@/src/hooks/useGoalActions';

/** Room for the ad banner at the bottom (banner 50 + its padding). */
const BANNER_ROOM = 60;

export function GoalsScreen() {
  const { t } = useI18n();
  const { c } = useDesign();
  const { goals } = useGoalsData();
  const params = useLocalSearchParams();
  // Today follows the clock: midnight, or coming back to the app the next day.
  const today = useToday();
  const goalActions = useGoalActions();

  const [isEditMode, setIsEditMode] = useState(false);
  // Reorder mode ends when the screen loses focus. A dragged item can get stuck
  // after the screen is detached and re-attached (react-native-sortables with
  // gesture-handler 2 on iOS) — leaving the mode prevents that state entirely.
  useFocusEffect(useCallback(() => () => setIsEditMode(false), []));

  const [modalVisible, setModalVisible] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | undefined>();
  const [freshId, setFreshId] = useState<string | null>(null);

  // A quick action from Home opens the new-goal window.
  useEffect(() => {
    if (params.quickAction === 'addGoal') {
      setEditingGoal(undefined);
      setModalVisible(true);
      // Clear the parameter after a moment so it does not fire again.
      setTimeout(() => router.replace('/(tabs)/goals'), 100);
    }
  }, [params.quickAction]);

  const glow = (id: string) => {
    setFreshId(null);
    setTimeout(() => setFreshId(id), 0);
    // The glow plays once (about 2 s); a later remount must not replay it.
    setTimeout(() => setFreshId(prev => (prev === id ? null : prev)), 3000);
  };

  const handleAddGoal = () => {
    setEditingGoal(undefined);
    setModalVisible(true);
  };

  const handleCloseModal = () => {
    setModalVisible(false);
    setEditingGoal(undefined);
  };

  // The composer keeps itself open until this resolves; a throw keeps the
  // user's input in the sheet with its own error line.
  const handleSubmitGoal = async (data: CreateGoalInput | UpdateGoalInput) => {
    const saved = await goalActions.saveGoal(editingGoal, data);
    glow(saved.id);
  };

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: c.canvas },
    banner: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: c.canvas },
  });

  return (
    <SafeAreaView style={styles.container} edges={[]}>
      <TopRow>
        {isEditMode ? (
          <RoundButton icon="checkmark" tone="primary" label={t('goals.actions.done')} onPress={() => setIsEditMode(false)} />
        ) : (
          <>
            {goals.length > 1 && (
              <RoundButton icon="swap-vertical" label={t('goals.actions.reorder')} onPress={() => setIsEditMode(true)} />
            )}
            <RoundButton icon="add" tone="primary" label={t('goals.addGoal')} onPress={handleAddGoal} />
          </>
        )}
      </TopRow>

      {isEditMode ? (
        <GoalsReorderView goals={goals} bottomInset={BANNER_ROOM} onReorder={goalActions.reorder} />
      ) : (
        <GoalsPage
          goals={goals}
          today={today}
          bottomInset={BANNER_ROOM}
          freshId={freshId}
          onLog={goalActions.log}
          toast={goalActions.toast}
          onToastGone={goalActions.dismissToast}
          onOpenDetail={goal => router.push(`/goal-stats?goalId=${goal.id}` as never)}
          onEdit={goal => {
            setEditingGoal(goal);
            setModalVisible(true);
          }}
          onDelete={goal => void goalActions.deleteGoal(goal)}
        />
      )}

      {modalVisible && (
        <GoalComposer
          goal={editingGoal}
          today={today}
          bottomInset={BANNER_ROOM}
          onSubmit={handleSubmitGoal}
          onClosed={handleCloseModal}
        />
      )}

      {/* AdMob banner, fixed at the bottom — stays above the composer */}
      <View style={styles.banner}>
        <AdBanner />
      </View>
    </SafeAreaView>
  );
}
