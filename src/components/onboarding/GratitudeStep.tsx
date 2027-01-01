/**
 * Step 3 — a few words of gratitude (E21, Design Lab 1:1).
 *
 * The one action anybody can finish right now, so everyone leaves with a real win
 * even when their habit has to wait until tonight. The real prompts of the Journal
 * (journal.input.gratitudePlaceholders) and the real save (createGratitude) — the
 * entry is an ordinary first journal entry with its XP and its trophy.
 *
 * The Journal's debt gate holds here too (journalWritingGate): a new user has no
 * streak, so no debt; a Settings restart with a frozen streak cannot write — the
 * step is then passed over without a word (nothing to skip, nothing to explain).
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PressableScale, typeStyle } from '@/src/components/ui';
import { space } from '@/src/design/tokens';
import { useI18n } from '@/src/hooks/useI18n';
import { useGratitude } from '@/src/contexts/GratitudeContext';
import { MIN_ENTRY_LENGTH } from '@/src/components/journal/EntryComposer';
import { blockingDebtDays } from '@/src/screens/journal/journalWritingGate';
import { today as todayString } from '@/src/utils/date';
import { armOnboardingTrophy } from '@/src/utils/tutorialAchievementGate';
import { FirstDayAnalytics } from '@/src/services/analytics';
import { createWithTrophyGate } from './createWithTrophyGate';
import { DayState, SkyInput, TaskFrame } from './parts';
import { WHITE_MUTED } from './sky';

/** A new entry's limit in the Journal's composer. */
const MAX_ENTRY = 200;
/** Below this height the keyboard leaves room for two lines; the box grows with the words. */
const ROOMY_DISPLAY = 830;

/** The link is as low as its words; the finger gets 44 points. */
const ANOTHER_REACH = { top: 11, bottom: 11, left: 8, right: 8 };

export function GratitudeStep({
  day,
  onSkip,
  onSaved,
  onUnavailable,
}: {
  day: DayState;
  onSkip: () => void;
  /** The words as saved — the ending quotes them. */
  onSaved: (text: string) => void;
  /** Writing is locked by a journal debt: on to the next step. */
  onUnavailable: () => void;
}) {
  const { t } = useI18n();
  const { height } = useWindowDimensions();
  const { actions } = useGratitude();
  const prompts = useMemo(() => {
    const list = t('journal.input.gratitudePlaceholders', { returnObjects: true }) as unknown;
    return Array.isArray(list) && list.length > 0
      ? (list as string[])
      : [t('journal.input.defaultPlaceholder')];
  }, [t]);
  const [index, setIndex] = useState(0);
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const trimmed = text.trim();
  const unavailable = useRef(onUnavailable);
  unavailable.current = onUnavailable;

  useEffect(() => {
    let cancelled = false;
    blockingDebtDays()
      .then(days => {
        if (!cancelled && days > 0) unavailable.current();
      })
      .catch(() => undefined); // the save asks again — the authoritative gate
    return () => {
      cancelled = true;
    };
  }, []);

  const save = async () => {
    if (trimmed.length < MIN_ENTRY_LENGTH || submitting) return;
    setSubmitting(true);
    setProblem(null);
    try {
      // The authoritative gate, right before the entry is stored (as the Journal does).
      if ((await blockingDebtDays()) > 0) {
        onUnavailable();
        return;
      }
      await createWithTrophyGate({
        arm: () => armOnboardingTrophy('first-journal'),
        create: () => actions.createGratitude({ content: trimmed, date: todayString(), type: 'gratitude' }),
      });
      void FirstDayAnalytics.gratitudeSaved();
      onSaved(trimmed);
    } catch (error) {
      console.warn('[ONBOARDING] Failed to save the gratitude:', error);
      setProblem(t('common.errors.gratitude.failedToSave'));
      setSubmitting(false);
    }
  };

  return (
    <TaskFrame
      title={prompts[index % prompts.length] ?? ''}
      subtitle={t('onboarding.gratitude.hint')}
      aside={
        <PressableScale
          onPress={() => setIndex(i => i + 1)}
          accessibilityLabel={t('journal.composer.anotherPrompt')}
          hitSlop={ANOTHER_REACH}
          style={styles.another}
        >
          <Ionicons name="shuffle" size={15} color={WHITE_MUTED} />
          <Text maxFontSizeMultiplier={1.3} style={[typeStyle('label', WHITE_MUTED), { marginLeft: 6 }]}>
            {t('journal.composer.anotherPrompt')}
          </Text>
        </PressableScale>
      }
      day={day}
      current={3}
      cta={t('journal.input.addGratitudeTitle')}
      ctaEnabled={trimmed.length >= MIN_ENTRY_LENGTH && !submitting}
      onSkip={onSkip}
      onCta={save}
      problem={problem}
    >
      <SkyInput
        value={text}
        onChangeText={setText}
        // The question itself — not the button's words (two "Add gratitude" for a screen reader).
        accessibilityLabel={prompts[index % prompts.length] ?? ''}
        multiline
        autoFocus
        maxLength={MAX_ENTRY}
        style={[styles.gratitude, { minHeight: height < ROOMY_DISPLAY ? 64 : 96 }]}
      />
      {/* Before the first personal sentence: who will read it. True as long as nothing in the
          app sends entries anywhere (technical-guides:Journal.md). */}
      <View style={styles.private}>
        <Ionicons name="lock-closed" size={12} color={WHITE_MUTED} />
        <Text maxFontSizeMultiplier={1.3} style={[typeStyle('caption', WHITE_MUTED), styles.privateText]}>
          {t('onboarding.gratitude.private')}
        </Text>
      </View>
    </TaskFrame>
  );
}

const styles = StyleSheet.create({
  another: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: space.xs,
  },
  private: { flexDirection: 'row', alignItems: 'center', marginTop: space.sm },
  privateText: { marginLeft: 6, flexShrink: 1 },
  gratitude: {
    marginTop: space.lg,
    paddingTop: space.md,
    paddingBottom: space.sm,
    textAlignVertical: 'top',
  },
});
