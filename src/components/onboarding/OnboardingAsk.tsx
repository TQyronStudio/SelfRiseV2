/**
 * Step 4 — the ask over the real Habits list (E21, Design Lab 1:1).
 *
 * The one step that does NOT cover the app: the user taps the real check of the
 * habit they just made (its row pulses — HabitsListView). The card names that
 * habit; its only control is a quiet "I'll do it later" — someone who has not
 * done the habit yet must not be pushed into ticking it, and nobody is held
 * hostage by onboarding.
 *
 * After a real check the ending comes after a short pause (the tick and its XP
 * land first); un-ticking within the pause cancels it. "Later" tapped within the
 * pause counts the tick — the user gets the ending they earned.
 */
import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePathname } from 'expo-router';
import {
  AppText,
  PressableScale,
  Surface,
  TAB_BAR_HEIGHT,
  useOverlayCovered,
} from '@/src/components/ui';
import { space } from '@/src/design/tokens';
import { useI18n } from '@/src/hooks/useI18n';
import { useHabits } from '@/src/contexts/HabitsContext';
import { today as todayString } from '@/src/utils/date';
import { isHabitCheckedOn } from './checkDetection';
import { setOnboardingAskTop } from './askArea';
import {
  askCopyKeys,
  quotedHabitName,
  ScreenThreeEnding,
} from './firstCheckCopy';
import { ONB_MAX_CONTENT_WIDTH } from './sky';

/** After a check the XP gets a moment to land before the ending covers the app. */
export const ENDING_AFTER_CHECK_MS = 1200;

export function OnboardingAsk({
  habitId,
  habitName,
  onEnding,
}: {
  habitId: string;
  habitName: string;
  onEnding: (ending: ScreenThreeEnding) => void;
}) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { state } = useHabits();
  const checked = isHabitCheckedOn(state.completions, habitId, todayString());
  const copy = askCopyKeys(true);
  const ending = useRef(onEnding);
  ending.current = onEnding;

  // Only over the Habits list itself: a sheet (the habit's ⋯, delete confirm, the
  // composer) or another page must not lie UNDER the card — it would hide their
  // buttons (review E21c). Hidden, the card keeps its timer: a tick still ends.
  const pathname = usePathname();
  const covered = useOverlayCovered();
  const shown = pathname === '/habits' && !covered;

  // A screen reader hears the step once, when the card first appears.
  const title = t(copy.titleKey, { habit: quotedHabitName(habitName) });
  const announced = useRef(false);
  useEffect(() => {
    if (!shown || announced.current) return;
    announced.current = true;
    AccessibilityInfo.announceForAccessibility(title);
  }, [shown, title]);

  // The list keeps the habit above this card (askArea). The top stays known while
  // the card hides under a sheet — the card comes back to the same place, and the
  // list's room must not vanish meanwhile (the list would jump, the habit slip
  // under the card). Only the end of the step clears it.
  const cardRef = useRef<View>(null);
  const mounted = useRef(true);
  useEffect(() => () => {
    mounted.current = false;
    setOnboardingAskTop(null);
  }, []);
  const reportTop = () =>
    cardRef.current?.measureInWindow((_x, y, _w, h) => {
      // A late answer after the step ended must not bring back a stale top.
      if (h > 0 && mounted.current) setOnboardingAskTop(y);
    });

  useEffect(() => {
    if (!checked) return undefined;
    const id = setTimeout(() => ending.current('done'), ENDING_AFTER_CHECK_MS);
    return () => clearTimeout(id);
  }, [checked]);

  if (!shown) return null;

  return (
    <View style={styles.root} pointerEvents="box-none">
      <View
        ref={cardRef}
        collapsable={false}
        onLayout={reportTop}
        style={[
          styles.ask,
          { marginBottom: insets.bottom + TAB_BAR_HEIGHT + space.md },
        ]}
      >
        <Surface style={styles.card}>
          <AppText variant="titleSm">{title}</AppText>
          <AppText variant="body" tone="muted" style={{ marginTop: 2 }}>
            {t(copy.bodyKey)}
          </AppText>
          <PressableScale
            onPress={() => onEnding(checked ? 'done' : 'later')}
            accessibilityLabel={t('onboarding.done.later')}
            style={styles.later}
          >
            <AppText variant="label" tone="muted">
              {t('onboarding.done.later')}
            </AppText>
          </PressableScale>
        </Surface>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  /**
   * Over the app, the list stays tappable around the card. `elevation` with
   * `zIndex`: on Android elevation wins the draw order over the list's cards.
   */
  root: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    // As wide as the rows of the list it stands over.
    paddingHorizontal: space.xl,
    zIndex: 9999,
    elevation: 9999,
  },
  ask: {
    width: '100%',
    maxWidth: ONB_MAX_CONTENT_WIDTH,
    alignSelf: 'center',
  },
  card: {
    padding: space.lg,
  },
  later: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
    marginTop: space.xs,
  },
});
