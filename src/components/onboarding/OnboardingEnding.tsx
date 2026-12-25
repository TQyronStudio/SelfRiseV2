/**
 * The ending of onboarding — the sun is up (E21, Design Lab 1:1).
 *
 * Two phases on the sky, one takeover:
 *  1. PEAK — what THIS run made and earned: the user's own habit, goal and words,
 *     every trophy at once (they waited for this moment — Tutorial.md rule 3), the
 *     real XP and level. Every line comes from onboardingEndingCopy: a skipped step
 *     never leaves a sentence claiming it happened.
 *  2. REMIND — the reminders question, last (rule 4: "finished" is written only
 *     after this answer). The OS prompt opens over THIS step alone (rule 6). A user
 *     whose reminders are already on (a restart) is not asked again.
 *
 * The body appears once the facts are read (no flash of "0 XP", no trophy popping
 * in late); the sky and the slots are there at once.
 */
import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, ScrollView, StyleSheet, Text, View } from 'react-native';
import LottieView from 'lottie-react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReducedMotion } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { PressableScale, typeStyle } from '@/src/components/ui';
import { fonts, radius, rarity as rarityLook, space } from '@/src/design/tokens';
import { useI18n } from '@/src/hooks/useI18n';
import { CORE_ACHIEVEMENTS } from '@/src/constants/achievementCatalog';
import type { IoniconName } from '@/src/constants/habitIcons';
import { GamificationService } from '@/src/services/gamificationService';
import { getCurrentLevel } from '@/src/services/levelCalculation';
import { feel } from '@/src/services/feelService';
import { settleOnboardingTrophies } from '@/src/utils/tutorialAchievementGate';
import { CopyLine, onboardingEndingCopy, quotedHabitName, ScreenThreeEnding } from './firstCheckCopy';
import { DayState, DaySlots } from './parts';
import {
  GLASS,
  GLASS_LINE,
  QuietLink,
  Sky,
  SkyButton,
  StepIn,
  SUN_GOLD,
  WHITE_MUTED,
  skyStyles,
} from './sky';

const FIRE = require('../../../assets/animations/fire-effect.json');

/** What this run made, as the ending shows it. */
export interface EndingMade {
  habit: { name: string; icon: IoniconName; color: string } | null;
  goal: { title: string; icon: IoniconName; color: string } | null;
  /** The gratitude's own words, or null. */
  gratitude: string | null;
}

interface Facts {
  trophies: string[];
  xpToday: number;
  level: number;
  remindersOn: boolean;
}

/** Reads that hang must not hold the ending: past this, what is known is shown. */
const FACTS_TIMEOUT_MS = 4000;
const NO_FACTS: Facts = { trophies: [], xpToday: 0, level: 0, remindersOn: false };

function readFactsInTime(): Promise<Facts> {
  return Promise.race([
    readFacts().catch(() => NO_FACTS),
    new Promise<Facts>(resolve => setTimeout(() => resolve(NO_FACTS), FACTS_TIMEOUT_MS)),
  ]);
}

async function readFacts(): Promise<Facts> {
  // Trophies first: their XP is in the ledger only once they really unlocked.
  const trophies = await settleOnboardingTrophies().catch(() => [] as string[]);
  const [xpToday, totalXP, remindersOn] = await Promise.all([
    GamificationService.getTodayXP().catch(() => 0),
    GamificationService.getTotalXP().catch(() => 0),
    (async () => {
      try {
        const { notificationScheduler } =
          require('@/src/services/notifications') as typeof import('@/src/services/notifications');
        return (await notificationScheduler.getSettings()).afternoonReminderEnabled;
      } catch (error) {
        // Unknown → ask: a question too many beats a promise nobody keeps.
        console.warn('[ONBOARDING] Could not read the reminder settings:', error);
        return false;
      }
    })(),
  ]);
  return { trophies, xpToday, level: getCurrentLevel(totalXP), remindersOn };
}

export function OnboardingEnding({
  ending,
  made,
  day,
  onFinish,
  onLearnMore,
}: {
  ending: ScreenThreeEnding;
  made: EndingMade;
  day: DayState;
  /** true / false = the reminders answer; null = the question was not asked. */
  onFinish: (wantsReminders: boolean | null) => Promise<void>;
  /** "How it all works": ends onboarding and opens the page. */
  onLearnMore: () => void;
}) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const [facts, setFacts] = useState<Facts | null>(null);
  const [phase, setPhase] = useState<'peak' | 'remind'>('peak');
  const [busy, setBusy] = useState(false);

  const copy = onboardingEndingCopy({
    ending,
    habitName: made.habit ? quotedHabitName(made.habit.name) : null,
    remindersOn: facts?.remindersOn ?? false,
    xpToday: facts?.xpToday ?? null,
    level: facts?.level ?? null,
    trophies: facts?.trophies.length ?? 0,
  });
  const line = (l: CopyLine) => (l.params ? t(l.key, l.params) : t(l.key));
  const title = line(copy.title);

  useEffect(() => {
    let cancelled = false;
    void readFactsInTime().then(read => {
      if (cancelled) return;
      setFacts(read);
      if (read.trophies.length > 0) feel('trophyWindow');
      else if (ending === 'done') feel('dayDone');
    });
    return () => {
      cancelled = true;
    };
    // Read once: the ending is the end of THIS run.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (facts) AccessibilityInfo.announceForAccessibility(title);
    // Once, when the body appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facts !== null]);

  const finish = async (wantsReminders: boolean | null) => {
    if (busy) return;
    setBusy(true);
    try {
      await onFinish(wantsReminders);
    } finally {
      setBusy(false);
    }
  };

  if (phase === 'remind') {
    return (
      <View style={skyStyles.takeover} accessibilityViewIsModal>
        <StatusBar style="light" />
        <Sky stage={4} />
        <View style={[skyStyles.body, { paddingTop: insets.top }]}>
          <StepIn>
            <View style={{ alignItems: 'center' }}>
              <View style={styles.bell}>
                <Ionicons name="notifications" size={38} color={SUN_GOLD} />
              </View>
              <Text
                accessibilityRole="header"
                maxFontSizeMultiplier={1.3}
                style={[typeStyle('display', '#FFFFFF'), skyStyles.center, skyStyles.heading]}
              >
                {t('notifications.priming.title')}
              </Text>
              <Text
                maxFontSizeMultiplier={1.3}
                style={[typeStyle('body', WHITE_MUTED), skyStyles.center, { marginTop: space.md }]}
              >
                {t('notifications.priming.message')}
              </Text>
            </View>
          </StepIn>
        </View>
        <View style={[skyStyles.foot, { paddingBottom: insets.bottom + space.md }]}>
          <SkyButton
            label={t('notifications.priming.allow')}
            icon="notifications"
            enabled={!busy}
            onPress={() => void finish(true)}
          />
          <QuietLink label={t('notifications.priming.later')} onPress={() => void finish(false)} />
        </View>
      </View>
    );
  }

  // In the order of the flow (habit, goal, gratitude) — the rows above them.
  const trophies = (facts?.trophies ?? [])
    .map(id => CORE_ACHIEVEMENTS.find(a => a.id === id))
    .filter((a): a is (typeof CORE_ACHIEVEMENTS)[number] => a !== undefined);

  return (
    <View style={skyStyles.takeover} accessibilityViewIsModal>
      <StatusBar style="light" />
      <Sky stage={copy.flame ? 4 : 3} />
      <View style={[skyStyles.frameTop, { paddingTop: insets.top + space.lg }]}>
        <DaySlots day={day} current={4} />
      </View>
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[skyStyles.column, styles.peak]}
      >
        {facts && (
          <StepIn>
            <View style={{ alignItems: 'center' }}>
              {copy.flame && <Flame label={t('onboarding.done.statStreak')} />}
              <Text
                accessibilityRole="header"
                maxFontSizeMultiplier={1.3}
                style={[typeStyle('display', '#FFFFFF'), skyStyles.center, skyStyles.heading]}
              >
                {title}
              </Text>
              {copy.stats.length > 0 && (
                <View style={styles.stats}>
                  {copy.stats.map(stat => (
                    <View key={stat.key} style={styles.stat}>
                      <Text
                        maxFontSizeMultiplier={1.3}
                        style={[typeStyle('caption', '#FFFFFF'), { fontFamily: fonts.semibold }]}
                      >
                        {line(stat)}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>

            {/* Theirs: the peak of the flow is what THEY made today. */}
            {(made.habit || made.goal || made.gratitude) && (
              <View style={styles.yours}>
                {made.habit && (
                  <YourRow icon={made.habit.icon} color={made.habit.color} title={made.habit.name} />
                )}
                {made.goal && (
                  <YourRow icon={made.goal.icon} color={made.goal.color} title={made.goal.title} />
                )}
                {made.gratitude && (
                  <Text
                    maxFontSizeMultiplier={1.3}
                    numberOfLines={3}
                    style={[typeStyle('body', '#FFFFFF', true), styles.quote]}
                  >
                    {`“${made.gratitude}”`}
                  </Text>
                )}
              </View>
            )}

            {copy.trophyLine && trophies.length > 0 && (
              <View style={styles.earned}>
                <View style={styles.earnedMedals}>
                  {trophies.map(a => (
                    <View
                      key={a.id}
                      style={styles.earnedItem}
                      accessible
                      accessibilityLabel={t(a.nameKey)}
                    >
                      {/* The same ring as in the Trophy Room. */}
                      <View style={[styles.earnedMedal, { borderColor: rarityLook[a.rarity].ring[0] }]}>
                        <Text maxFontSizeMultiplier={1} style={styles.earnedIcon}>
                          {a.icon}
                        </Text>
                      </View>
                      <Text
                        maxFontSizeMultiplier={1.2}
                        numberOfLines={2}
                        style={[typeStyle('caption', '#FFFFFF'), skyStyles.center, { marginTop: space.xs }]}
                      >
                        {t(a.nameKey)}
                      </Text>
                    </View>
                  ))}
                </View>
                <Text maxFontSizeMultiplier={1.3} style={[typeStyle('label', '#FFFFFF'), skyStyles.center]}>
                  {line(copy.trophyLine)}
                </Text>
              </View>
            )}

            <Text
              maxFontSizeMultiplier={1.3}
              style={[typeStyle('body', '#FFFFFF'), skyStyles.center, { marginTop: space.lg }]}
            >
              {line(copy.body)}
            </Text>
            {copy.reminderLine && (
              <Text
                maxFontSizeMultiplier={1.3}
                style={[typeStyle('body', WHITE_MUTED), skyStyles.center, { marginTop: space.xs }]}
              >
                {line(copy.reminderLine)}
              </Text>
            )}
          </StepIn>
        )}
      </ScrollView>
      <View style={[skyStyles.foot, { paddingBottom: insets.bottom + space.md }]}>
        <SkyButton
          label={t('onboarding.done.cta')}
          enabled={facts !== null && !busy}
          onPress={() => {
            // Reminders already on (a restart): nothing to ask.
            if (facts?.remindersOn) void finish(null);
            else setPhase('remind');
          }}
        />
        <QuietLink label={t('onboarding.done.learnMore')} onPress={onLearnMore} />
      </View>
    </View>
  );
}

/**
 * The 1-day streak's flame. Not StreakFlame: that one needs a navigation screen
 * around it (useIsFocused), and onboarding stands above the navigator.
 */
function Flame({ label }: { label: string }) {
  const still = useReducedMotion();
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={styles.flame}>
      <LottieView
        key={String(still)}
        source={FIRE}
        autoPlay={!still}
        loop
        {...(still ? { progress: 0.4 } : null)}
        style={styles.flame}
        resizeMode="contain"
      />
    </View>
  );
}

function YourRow({ icon, color, title }: { icon: IoniconName; color: string; title: string }) {
  return (
    <View style={styles.yourRow}>
      <View style={[styles.yourIcon, { backgroundColor: color }]}>
        <Ionicons name={icon} size={16} color="#FFFFFF" />
      </View>
      <Text
        maxFontSizeMultiplier={1.3}
        numberOfLines={1}
        style={[typeStyle('bodyStrong', '#FFFFFF'), { flex: 1, marginLeft: space.md }]}
      >
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  peak: {
    paddingTop: space.md,
    paddingBottom: space.lg,
  },
  flame: {
    width: 76,
    height: 76,
  },
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: space.sm,
    marginTop: space.md,
  },
  stat: {
    paddingHorizontal: space.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  yours: {
    marginTop: space.lg,
    padding: space.md,
    borderRadius: radius.md + 4,
    borderWidth: 1,
    backgroundColor: GLASS,
    borderColor: GLASS_LINE,
    gap: space.sm,
  },
  yourRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  yourIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quote: {
    marginTop: space.xs,
  },
  earned: {
    alignItems: 'center',
    marginTop: space.lg,
    gap: space.xs,
  },
  earnedMedals: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignSelf: 'stretch',
    gap: space.sm,
  },
  earnedItem: {
    flex: 1,
    maxWidth: 104,
    alignItems: 'center',
  },
  earnedMedal: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  earnedIcon: {
    fontSize: 22,
    lineHeight: 28,
  },
  bell: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
});
