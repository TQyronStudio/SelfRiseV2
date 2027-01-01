/**
 * Step 2 — the user's first goal (E21, Design Lab 1:1).
 *
 * Six of the app's goal templates as tiles (the composer offers them all); one tap
 * fills the title, the number and the unit — the number is the field people most
 * want to change, so it sits right there. Always a count goal, no date: a calendar
 * inside a seven-tap flow is friction, and editing the goal later has it.
 * Validation and the cap are goalDraft's — the same rules as the goal form.
 */
import { formatGoalAmount, groupTyped } from '@/src/screens/goals/goalsPageLogic';
import React, { useState } from 'react';
import { Keyboard, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { space } from '@/src/design/tokens';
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
import { ChoiceCard, DayState, partStyles, SkyInput, TaskFrame, Tile, TileGrid } from './parts';

const CUSTOM = 'custom';
/**
 * As many as the habit step has: a first choice is made at a glance, and the card of the
 * chosen one still stands on the same page. The other templates wait in Goals.
 */
const IDEAS = [
  'lose_weight',
  'save_money',
  'pay_debt',
  'read_books',
  'learn_language',
  'online_course',
];
/** So many digits stay under the largest target (goalDraft.ts); separators do not count. */
const TARGET_DIGITS = 12;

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
  const templates = useGoalTemplates().filter(template => IDEAS.includes(template.id));
  const locale = t('common.locale');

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
    // The tile stands right above the field: a second tap must not erase what they wrote.
    if (id === selected) return;
    onPick();
    setSelected(id);
    const template = templates.find(x => x.id === id);
    if (template) {
      // A ready one needs no typing, and the keyboard would hide its card.
      Keyboard.dismiss();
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
      // From here on it looks as it will in Goals: by its category, not by the idea's tile.
      const look = goalLook(category);
      onCreated({ title: title.trim(), icon: look.icon, color: c.habit[look.color] });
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
      // "Something else" brings the keyboard, and the field finds its place itself.
      picked={selected === CUSTOM ? null : selected}
      card={selected !== null}
      problem={problem}
    >
      <TileGrid>
        {templates.map(template => (
          <Tile
            key={template.id}
            label={template.title}
            detail={formatGoalAmount(template.suggestedTargetValue, template.unit, locale)}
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
      </TileGrid>
      {selected !== null && (
        <ChoiceCard>
          <View style={partStyles.previewRow}>
            <View
              style={[
                partStyles.previewIcon,
                { backgroundColor: c.habit[goalLook(category).color] },
              ]}
            >
              <Ionicons name={icon} size={22} color="#FFFFFF" />
            </View>
            <SkyInput
              // A field of its own: the keyboard comes even when the card already stands here.
              key={selected === CUSTOM ? CUSTOM : 'preset'}
              value={title}
              onChangeText={setTitle}
              placeholder={t('onboarding.goal.namePlaceholder')}
              accessibilityLabel={t('onboarding.goal.nameLabel')}
              autoFocus={selected === CUSTOM}
              maxLength={100}
              style={partStyles.previewInput}
            />
          </View>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <SkyInput
              last
              // Read as on its tile: "5,000", in German "5.000".
              value={groupTyped(target, locale)}
              onChangeText={text => setTarget(text.replace(/\D/g, '').slice(0, TARGET_DIGITS))}
              placeholder={t('onboarding.goal.targetLabel')}
              accessibilityLabel={t('onboarding.goal.targetLabel')}
              keyboardType="number-pad"
              style={{ flex: 1 }}
            />
            <SkyInput
              last
              value={unit}
              onChangeText={setUnit}
              placeholder={t('onboarding.goal.unitLabel')}
              accessibilityLabel={t('onboarding.goal.unitLabel')}
              maxLength={20}
              style={{ flex: 2 }}
            />
          </View>
        </ChoiceCard>
      )}
    </TaskFrame>
  );
}
