/**
 * Step 2 — the user's first goal (E21, Design Lab 1:1).
 *
 * The app's goal templates as tiles (the same data as the composer's ideas); one
 * tap fills the title, the number and the unit — the number is the field people
 * most want to change, so it sits right there. Always a count goal, no date: a
 * calendar inside a seven-tap flow is friction, and editing the goal later has it.
 * Validation and the cap are goalDraft's — the same rules as the goal form.
 */
import { formatGoalAmount } from '@/src/screens/goals/goalsPageLogic';
import React, { useState } from 'react';
import { View } from 'react-native';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';
import { useGoals } from '@/src/contexts/GoalsContext';
import { useGoalTemplates } from '@/src/constants/goalTemplates';
import { goalLook } from '@/src/constants/goalLook';
import type { IoniconName } from '@/src/constants/habitIcons';
import { GoalCategory } from '@/src/types/goal';
import { armOnboardingTrophy } from '@/src/utils/tutorialAchievementGate';
import { FirstDayAnalytics } from '@/src/services/analytics';
import { createWithTrophyGate } from './createWithTrophyGate';
import { isGoalDraftComplete, parseGoalTarget } from './goalDraft';
import { DayState, partStyles, SkyInput, TaskFrame, Tile } from './parts';
import { StepIn } from './sky';

const CUSTOM = 'custom';

export function GoalStep({
  day,
  onPick,
  onSkip,
  onCreated,
}: {
  day: DayState;
  onPick: () => void;
  onSkip: () => void;
  onCreated: (goal: { title: string; icon: IoniconName; color: string }) => void;
}) {
  const { c } = useDesign();
  const { t } = useI18n();
  const { actions: goalActions } = useGoals();
  const templates = useGoalTemplates();

  const [selected, setSelected] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('');
  const [unit, setUnit] = useState('');
  const [category, setCategory] = useState<GoalCategory>(GoalCategory.PERSONAL);
  const [icon, setIcon] = useState<IoniconName>(goalLook(GoalCategory.PERSONAL).icon);
  const [submitting, setSubmitting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const parsed = parseGoalTarget(target);
  const canCreate = isGoalDraftComplete({ title, unit, targetValue: target }) && !submitting;

  const pick = (id: string) => {
    onPick();
    setSelected(id);
    const template = templates.find(x => x.id === id);
    if (template) {
      setTitle(template.title);
      setUnit(template.unit);
      setTarget(String(template.suggestedTargetValue));
      setCategory(template.category);
      setIcon(template.icon as IoniconName);
    } else {
      setTitle('');
      setUnit('');
      setTarget('');
      setCategory(GoalCategory.PERSONAL);
      setIcon(goalLook(GoalCategory.PERSONAL).icon);
    }
  };

  const create = async () => {
    if (!canCreate || parsed === null) return;
    setSubmitting(true);
    setProblem(null);
    try {
      // Arm → create → remember, in that order (createWithTrophyGate, rule 3).
      await createWithTrophyGate({
        arm: () => armOnboardingTrophy('first-goal'),
        create: () =>
          goalActions.createGoal({
            title: title.trim(),
            unit: unit.trim(),
            targetValue: parsed,
            category,
          }),
      });
      // Which template the user started from — never the goal's title.
      void FirstDayAnalytics.goalCreated(selected);
      onCreated({ title: title.trim(), icon, color: c.habit[goalLook(category).color] });
    } catch (error) {
      console.warn('[ONBOARDING] Failed to create the first goal:', error);
      setProblem(t('common.errors.goals.failedToSave'));
      setSubmitting(false);
    }
  };

  return (
    <TaskFrame
      title={t('onboarding.goal.title')}
      subtitle={t('onboarding.goal.subtitle')}
      day={day}
      current={2}
      cta={t('onboarding.goal.cta')}
      ctaEnabled={canCreate}
      onSkip={onSkip}
      onCta={create}
      problem={problem}
    >
      <View style={partStyles.grid}>
        {templates.map(template => (
          <Tile
            key={template.id}
            label={template.title}
            detail={formatGoalAmount(template.suggestedTargetValue, template.unit, t('common.locale'))}
            icon={template.icon as IoniconName}
            color={c.habit[goalLook(template.category).color]}
            selected={selected === template.id}
            onPress={() => pick(template.id)}
          />
        ))}
        <Tile
          label={t('onboarding.goal.customTile')}
          icon="create-outline"
          color="#FFFFFF"
          selected={selected === CUSTOM}
          onPress={() => pick(CUSTOM)}
        />
      </View>
      {selected !== null && (
        <StepIn>
          <View style={partStyles.preview}>
            <SkyInput
              value={title}
              onChangeText={setTitle}
              placeholder={t('onboarding.goal.namePlaceholder')}
              accessibilityLabel={t('onboarding.goal.nameLabel')}
              autoFocus={selected === CUSTOM}
              maxLength={100}
            />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <SkyInput
                value={target}
                onChangeText={setTarget}
                placeholder={t('onboarding.goal.targetLabel')}
                accessibilityLabel={t('onboarding.goal.targetLabel')}
                keyboardType="number-pad"
                maxLength={12}
                style={{ flex: 1 }}
              />
              <SkyInput
                value={unit}
                onChangeText={setUnit}
                placeholder={t('onboarding.goal.unitLabel')}
                accessibilityLabel={t('onboarding.goal.unitLabel')}
                maxLength={20}
                style={{ flex: 2 }}
              />
            </View>
          </View>
        </StepIn>
      )}
    </TaskFrame>
  );
}
