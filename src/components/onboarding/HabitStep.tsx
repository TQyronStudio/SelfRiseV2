/**
 * Step 1 — the user's first habit (E21, Design Lab 1:1).
 *
 * One tap on a preset fills the name, icon and colour, and the sun already moves.
 * A preset is a starting point, never a lock: the name stays editable in the live
 * preview and "Make it yours" opens colour, icon and days. Days default to every
 * day (the only required field without a value would otherwise stop the user).
 * Validation is the composer's (habitFormRules) — one set of rules for a habit.
 */
import React, { useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PressableScale, typeStyle } from '@/src/components/ui';
import { radius, space } from '@/src/design/tokens';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';
import { useHabits } from '@/src/contexts/HabitsContext';
import { useTutorial } from '@/src/contexts/TutorialContext';
import { HABIT_PRESETS, CUSTOM_HABIT_DEFAULTS, ALL_DAYS } from '@/src/constants/habitPresets';
import { HABIT_ICON_MAP } from '@/src/constants/habitIcons';
import { DayOfWeek, HabitColor, HabitIcon } from '@/src/types/common';
import { COMPOSER_COLORS, DayToggle, Swatch } from '@/src/components/habits/composer/HabitComposer';
import { HABIT_NAME_MAX, habitFormErrors } from '@/src/components/habits/habitFormRules';
import { weekOf } from '@/src/screens/habits/habitListLogic';
import { parseDate, today as todayString } from '@/src/utils/date';
import { armOnboardingTrophy } from '@/src/utils/tutorialAchievementGate';
import { FirstDayAnalytics } from '@/src/services/analytics';
import { createWithTrophyGate } from './createWithTrophyGate';
import {
  CARD_PADDING,
  CardMore,
  ChoiceCard,
  DayState,
  partStyles,
  SkyInput,
  SkyLabel,
  TaskFrame,
  Tile,
  TileGrid,
} from './parts';
import { NIGHT_INK, WHITE_MUTED } from './sky';

const CUSTOM = 'custom';
const ICONS = Object.keys(HABIT_ICON_MAP) as HabitIcon[];

export function HabitStep({
  day,
  onPick,
  onSkip,
  onCreated,
}: {
  day: DayState;
  /** A tile was tapped: the sun comes a little closer. */
  onPick: () => void;
  onSkip: () => void;
  onCreated: (habit: { icon: HabitIcon; color: HabitColor }) => void;
}) {
  const { c } = useDesign();
  const { t } = useI18n();
  const { actions: habitActions } = useHabits();
  const {
    actions: { setOnboardingHabit },
  } = useTutorial();
  const locale = t('common.locale');
  const week = weekOf(todayString());

  const [selected, setSelected] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState<HabitColor>(CUSTOM_HABIT_DEFAULTS.color);
  const [icon, setIcon] = useState<HabitIcon>(CUSTOM_HABIT_DEFAULTS.icon);
  const [days, setDays] = useState<DayOfWeek[]>([...ALL_DAYS]);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // The composer's own rules (habitFormRules): a habit made here and edited later
  // never obeys two sets of rules. The button lights up only when they hold.
  const canCreate =
    Object.keys(habitFormErrors({ name, scheduledDays: days })).length === 0 && !submitting;

  const pick = (id: string) => {
    // The tile stands right above the field: a second tap must not erase what they wrote.
    if (id === selected) return;
    onPick();
    setSelected(id);
    setOpen(false);
    const preset = HABIT_PRESETS.find(p => p.id === id);
    if (preset) {
      // A ready one needs no typing, and the keyboard would hide its card.
      Keyboard.dismiss();
      setName(t(preset.nameKey));
      setColor(preset.color);
      setIcon(preset.icon);
    } else {
      setName('');
      setColor(CUSTOM_HABIT_DEFAULTS.color);
      setIcon(CUSTOM_HABIT_DEFAULTS.icon);
    }
  };

  const create = async () => {
    if (!canCreate) return;
    setSubmitting(true);
    setProblem(null);
    try {
      // Arm → create → remember, in that order (createWithTrophyGate, rule 3).
      const habit = await createWithTrophyGate({
        arm: () => armOnboardingTrophy('first-habit'),
        create: () =>
          habitActions.createHabit({
            name: name.trim(),
            color,
            icon,
            scheduledDays: ALL_DAYS.filter(d => days.includes(d)),
          }),
      });
      // The check step names this habit and waits for exactly its check.
      await setOnboardingHabit(habit.id);
      // Which tile the user started from — never the habit's name.
      void FirstDayAnalytics.habitCreated(selected);
      onCreated({ icon, color });
    } catch (error) {
      console.warn('[ONBOARDING] Failed to create the first habit:', error);
      // Never strand the user on a dead step — the button works again.
      setProblem(t('common.errors.habits.failedToSave'));
      setSubmitting(false);
    }
  };

  return (
    <TaskFrame
      title={t('onboarding.habit.title')}
      subtitle={t('onboarding.habit.subtitle')}
      day={day}
      current={1}
      cta={t('onboarding.habit.cta')}
      ctaEnabled={canCreate}
      onSkip={onSkip}
      onCta={create}
      // "Something else" brings the keyboard, and the field finds its place itself.
      picked={selected === CUSTOM ? null : selected}
      card={selected !== null}
      more={open}
      problem={problem}
    >
      <TileGrid>
        {HABIT_PRESETS.map(preset => (
          <Tile
            key={preset.id}
            label={t(preset.nameKey)}
            icon={HABIT_ICON_MAP[preset.icon]}
            color={c.habit[preset.color]}
            selected={selected === preset.id}
            onPress={() => pick(preset.id)}
          />
        ))}
        <Tile
          label={t('onboarding.habit.customTile')}
          icon="create-outline"
          color="#FFFFFF"
          selected={selected === CUSTOM}
          onPress={() => pick(CUSTOM)}
        />
      </TileGrid>

      {selected !== null && (
        <ChoiceCard>
          <View style={partStyles.previewRow}>
            <View style={[partStyles.previewIcon, { backgroundColor: c.habit[color] }]}>
              <Ionicons name={HABIT_ICON_MAP[icon]} size={22} color="#FFFFFF" />
            </View>
            <SkyInput
              // A field of its own: the keyboard comes even when the card already stands here.
              key={selected === CUSTOM ? CUSTOM : 'preset'}
              value={name}
              onChangeText={setName}
              placeholder={t('onboarding.habit.namePlaceholder')}
              accessibilityLabel={t('onboarding.habit.nameLabel')}
              autoFocus={selected === CUSTOM}
              maxLength={HABIT_NAME_MAX}
              style={partStyles.previewInput}
            />
          </View>
          <PressableScale
            onPress={() => {
              // Colours and days are not typed; the keyboard would lie over them.
              Keyboard.dismiss();
              setOpen(v => !v);
            }}
            accessibilityLabel={t('onboarding.customize')}
            accessibilityState={{ selected: open }}
            style={partStyles.quietAction}
          >
            <Ionicons name={open ? 'chevron-up' : 'color-wand-outline'} size={15} color={WHITE_MUTED} />
            <Text maxFontSizeMultiplier={1.3} style={[typeStyle('label', WHITE_MUTED), { marginLeft: 6 }]}>
              {t('onboarding.customize')}
            </Text>
          </PressableScale>
          {open && (
            <CardMore>
              <SkyLabel first text={t('onboarding.habit.colorLabel')} />
              <View style={styles.swatches}>
                {COMPOSER_COLORS.map(key => (
                  <Swatch
                    key={key}
                    color={c.habit[key]}
                    label={t(`habits.colors.${key}`)}
                    selected={color === key}
                    onPress={() => setColor(key)}
                  />
                ))}
              </View>
              <SkyLabel text={t('onboarding.habit.iconLabel')} />
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                style={styles.icons}
                contentContainerStyle={styles.iconsRow}
              >
                {ICONS.map(key => (
                  <PressableScale
                    key={key}
                    onPress={() => setIcon(key)}
                    pressScale={0.9}
                    accessibilityLabel={key}
                    accessibilityState={{ selected: icon === key }}
                    style={[styles.iconCell, icon === key && styles.iconCellOn]}
                  >
                    <Ionicons
                      name={HABIT_ICON_MAP[key]}
                      size={20}
                      color={icon === key ? NIGHT_INK : '#FFFFFF'}
                    />
                  </PressableScale>
                ))}
              </ScrollView>
              <SkyLabel text={t('onboarding.habit.daysLabel')} />
              <View style={styles.days}>
                {ALL_DAYS.map((d, i) => (
                  <DayToggle
                    key={d}
                    letter={parseDate(week[i]!).toLocaleDateString(locale, { weekday: 'narrow' })}
                    label={parseDate(week[i]!).toLocaleDateString(locale, { weekday: 'long' })}
                    on={days.includes(d)}
                    color={c.habit[color]}
                    onPress={() =>
                      setDays(prev => (prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d]))
                    }
                  />
                ))}
              </View>
            </CardMore>
          )}
        </ChoiceCard>
      )}
    </TaskFrame>
  );
}

const styles = StyleSheet.create({
  // No gap: the swatches share the width among themselves (a gap put the eighth on its own line).
  swatches: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  icons: {
    marginHorizontal: -CARD_PADDING,
  },
  iconsRow: {
    gap: space.sm,
    paddingHorizontal: CARD_PADDING,
  },
  iconCell: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
  },
  iconCellOn: {
    backgroundColor: '#FFFFFF',
  },
  days: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
