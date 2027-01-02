/**
 * The ending of onboarding — the sun comes up (E21; the birth of the crystal: 11.11 B1).
 *
 * Two phases on the sky, one takeover:
 *  1. PEAK — a little play with an order, not a page of twenty texts: the crystal grows
 *     alone, the title comes, then what THIS run made; a light flies from the goal, the
 *     words and last from the ticked habit into the crystal (EndingCrystal.tsx), and it
 *     flares up. With the flash come the trophies (they waited for this moment —
 *     Tutorial.md rule 3), the last sentence, the sun and the white button. Every line
 *     comes from onboardingEndingCopy: a skipped step never leaves a sentence claiming
 *     it happened.
 *  2. REMIND — the reminders question, last (rule 4: "finished" is written only
 *     after this answer). The OS prompt opens over THIS step alone (rule 6). A user
 *     whose reminders are already on (a restart) is not asked again.
 * Then the sky melts away and the crystal flies to its place on Home (useFarewell).
 *
 * The body appears once the facts are read (no trophy popping in late); the sky is there
 * at once. The room of everything is there from the start, so nothing moves when it comes;
 * how the height is shared out: endingRoom.ts.
 */
import React, {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  AccessibilityInfo,
  Animated as RNAnimated,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { typeStyle } from '@/src/components/ui';
import { radius, rarity as rarityLook, space } from '@/src/design/tokens';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useBirth } from '@/src/components/crystal/useBirth';
import { HabitLightLayer } from '@/src/components/home/HabitLightLayer';
import { useClock } from '@/src/hooks/useClock';
import { useI18n } from '@/src/hooks/useI18n';
import { CORE_ACHIEVEMENTS } from '@/src/constants/achievementCatalog';
import type { IoniconName } from '@/src/constants/habitIcons';
import { GamificationService } from '@/src/services/gamificationService';
import { getCurrentLevel } from '@/src/services/levelCalculation';
import { settleOnboardingTrophies } from '@/src/utils/tutorialAchievementGate';
import {
  CopyLine,
  onboardingEndingCopy,
  quotedHabitName,
  ScreenThreeEnding,
} from './firstCheckCopy';
import {
  CARD_AFTER_MS,
  ENDING_PACE,
  EndingCrystal,
  endingMiddle,
  TITLE_AFTER_MS,
} from './EndingCrystal';
import { endingRoom } from './endingRoom';
import { SUN_CLEAR } from './pageStop';
import { Quote } from './Quote';
import { useFarewell } from './useFarewell';
import {
  GLASS,
  GLASS_LINE,
  QuietLink,
  Sky,
  SkyButton,
  SkyEdge,
  bottomEdgeShown,
  topEdgeShown,
  SkyStage,
  StepIn,
  WHITE_MUTED,
  skyStyles,
} from './sky';

/** What this run made, as the ending shows it. */
export interface EndingMade {
  habit: { name: string; icon: IoniconName; color: string } | null;
  goal: { title: string; icon: IoniconName; color: string } | null;
  /** The gratitude's own words, or null. */
  gratitude: string | null;
}

interface Facts {
  trophies: string[];
  level: number;
  remindersOn: boolean;
  /** When the two reminders would come ("16:00"); null = not known, then not shown. */
  times: { afternoon: string; evening: string } | null;
}

/** The heart of the gratitude slot. */
const GRATITUDE = '#E0558E';
/** Before the flash the sun waits this far under the button's edge. */
const SUN_WAITS = -10;
/** Where the first page has no room for the sun, the question has: it is much shorter. */
const SUN_OVER_QUESTION = 44;
/** The first page leaves, then the question comes. */
const TURN_MS = 160;
/** The answer stands where "Continue" stood: a second quick tap is no answer. */
const ANSWER_AFTER_MS = 500;

/** Reads that hang must not hold the ending: past this, what is known is shown. */
const FACTS_TIMEOUT_MS = 4000;
const NO_FACTS: Facts = {
  trophies: [],
  level: 0,
  remindersOn: false,
  times: null,
};

function readFactsInTime(): Promise<Facts> {
  return Promise.race([
    readFacts().catch(() => NO_FACTS),
    new Promise<Facts>(resolve =>
      setTimeout(() => resolve(NO_FACTS), FACTS_TIMEOUT_MS)
    ),
  ]);
}

async function readFacts(): Promise<Facts> {
  // Trophies first: their XP is in the ledger only once they really unlocked.
  const trophies = await settleOnboardingTrophies().catch(() => [] as string[]);
  const [totalXP, reminders] = await Promise.all([
    GamificationService.getTotalXP().catch(() => 0),
    (async () => {
      try {
        const { notificationScheduler } =
          require('@/src/services/notifications') as typeof import('@/src/services/notifications');
        const settings = await notificationScheduler.getSettings();
        return {
          remindersOn: settings.afternoonReminderEnabled,
          times: {
            afternoon: settings.afternoonReminderTime,
            evening: settings.eveningReminderTime,
          },
        };
      } catch (error) {
        // Unknown → ask: a question too many beats a promise nobody keeps.
        console.warn(
          '[ONBOARDING] Could not read the reminder settings:',
          error
        );
        return { remindersOn: false, times: null };
      }
    })(),
  ]);
  return { trophies, level: getCurrentLevel(totalXP), ...reminders };
}

export function OnboardingEnding({
  ending,
  made,
  onFinish,
  onLearnMore,
}: {
  ending: ScreenThreeEnding;
  made: EndingMade;
  /** true / false = the reminders answer; null = the question was not asked. */
  onFinish: (
    wantsReminders: boolean | null,
    farewell: () => Promise<void>
  ) => Promise<void>;
  /**
   * "How it all works": ends onboarding and opens the page. The reminders are asked about
   * first, or the curious would never hear of them (found 2027-01-01).
   */
  onLearnMore: (wantsReminders: boolean | null) => Promise<void>;
}) {
  const { t } = useI18n();
  const { clock } = useClock();
  const { c, mode } = useDesign();
  const insets = useSafeAreaInsets();
  const { width, height, fontScale } = useWindowDimensions();
  const room = endingRoom({
    width,
    height,
    top: insets.top,
    bottom: insets.bottom,
    fontScale,
  });
  const [facts, setFacts] = useState<Facts | null>(null);
  const [phase, setPhase] = useState<'peak' | 'remind'>('peak');
  const [busy, setBusy] = useState(false);
  // The words of a page need more than there is (large text): the sun leaves them its room.
  const [tight, setTight] = useState({ peak: false, remind: false });
  const peakTooLong = useCallback(
    () => setTight(was => ({ ...was, peak: true })),
    []
  );
  const questionTooLong = useCallback(
    () => setTight(was => ({ ...was, remind: true })),
    []
  );

  const copy = onboardingEndingCopy({
    ending,
    habitName: made.habit ? quotedHabitName(made.habit.name) : null,
    remindersOn: facts?.remindersOn ?? false,
  });
  const line = (l: CopyLine) => (l.params ? t(l.key, l.params) : t(l.key));
  const title = line(copy.title);

  useEffect(() => {
    let cancelled = false;
    void readFactsInTime().then(read => {
      if (cancelled) return;
      setFacts(read);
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

  // What they made gives the crystal its light, the ticked habit last: it is the one that
  // sets it off, as on Home every day from tomorrow.
  const things = [
    made.goal && { id: 'goal', color: made.goal.color },
    made.gratitude && { id: 'gratitude', color: GRATITUDE },
    copy.done && made.habit && { id: 'habit', color: made.habit.color },
  ].filter((thing): thing is { id: string; color: string } => !!thing);
  const birth = useBirth({
    things,
    middle: endingMiddle(room.scale),
    pace: ENDING_PACE,
    ready: facts !== null,
    // Silent once the user has gone on to the question.
    moment:
      phase !== 'peak'
        ? null
        : facts?.trophies.length
          ? 'trophyWindow'
          : copy.done
            ? 'dayDone'
            : null,
  });
  const farewell = useFarewell(birth.stageRef, room.scale);

  const asking = phase === 'remind';
  const askedAt = useRef(0);
  const [turning, setTurning] = useState(false);
  /** Where the answer leads: to Home, or to the page somebody wanted to read. */
  const reads = useRef(false);
  /** The same for the picture: the question says that the page comes right after it. */
  const [pageNext, setPageNext] = useState(false);
  const page = useRef(new RNAnimated.Value(1)).current;
  const fadePage = (toValue: number, duration: number) =>
    RNAnimated.timing(page, { toValue, duration, useNativeDriver: true });
  /** The question, or the way on where there is nothing to ask (a restart, reminders on). */
  const goOn = (toRead: boolean) => {
    if (turning || busy || facts === null) return;
    reads.current = toRead;
    setPageNext(toRead);
    birth.hurry();
    if (facts.remindersOn) {
      void finish(null);
      return;
    }
    setTurning(true);
    fadePage(0, TURN_MS).start(() => setPhase('remind'));
  };
  useEffect(() => {
    if (!asking) return;
    askedAt.current = Date.now();
    fadePage(1, TURN_MS).start();
    AccessibilityInfo.announceForAccessibility(
      pageNext
        ? `${t('notifications.priming.thenPage')} ${t('notifications.priming.title')}`
        : t('notifications.priming.title')
    );
    // Once, when the question appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asking]);

  const finish = async (wantsReminders: boolean | null) => {
    if (busy) return;
    if (
      wantsReminders !== null &&
      Date.now() - askedAt.current < ANSWER_AFTER_MS
    )
      return;
    setBusy(true);
    birth.calm();
    try {
      if (reads.current) await onLearnMore(wantsReminders);
      else await onFinish(wantsReminders, farewell.play);
    } finally {
      // Still here only when the end could not be written: the question comes back.
      farewell.undo();
      setBusy(false);
    }
  };

  // In the order of the flow (habit, goal, gratitude) — the rows above them.
  const trophies = (facts?.trophies ?? [])
    .map(id => CORE_ACHIEVEMENTS.find(a => a.id === id))
    .filter((a): a is (typeof CORE_ACHIEVEMENTS)[number] => a !== undefined);

  const stage: SkyStage = asking || copy.done ? 4 : 3;
  const sun = tight[phase]
    ? null
    : (room.sun ?? (asking ? SUN_OVER_QUESTION : null));
  const up = birth.born || asking;
  return (
    <View
      ref={birth.rootRef}
      collapsable={false}
      style={[skyStyles.takeover, styles.see]}
      accessibilityViewIsModal
    >
      <StatusBar
        style={farewell.arriving && mode === 'light' ? 'dark' : 'light'}
      />
      {/* Between the night and Home: one plain moment, instead of both through each other. */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: c.canvas },
          farewell.veilStyle,
        ]}
        pointerEvents="none"
      />
      <Animated.View
        style={[StyleSheet.absoluteFill, farewell.skyStyle]}
        pointerEvents="none"
      >
        <Sky
          stage={stage}
          ending={{ sun: sun === null ? null : up ? sun : SUN_WAITS }}
        />
      </Animated.View>
      <View style={{ height: insets.top + room.above }} />
      <EndingCrystal
        birth={birth}
        scale={room.scale}
        level={facts?.level ?? 1}
        ticked={copy.done}
        arriving={farewell.arriving}
        style={farewell.crystalStyle}
      />
      <Animated.View style={[styles.fill, farewell.wordsStyle]}>
        <RNAnimated.View style={[styles.fill, { opacity: page }]}>
          {asking ? (
            <SkyScroll
              key="remind"
              stage={stage}
              style={styles.asking}
              onTooLong={questionTooLong}
            >
              <StepIn>
                {pageNext && (
                  <Text
                    maxFontSizeMultiplier={1.3}
                    style={[
                      typeStyle('body', WHITE_MUTED),
                      skyStyles.center,
                      { marginBottom: space.md },
                    ]}
                  >
                    {t('notifications.priming.thenPage')}
                  </Text>
                )}
                <Text
                  accessibilityRole="header"
                  maxFontSizeMultiplier={1.3}
                  style={[
                    typeStyle('display', '#FFFFFF'),
                    skyStyles.center,
                    skyStyles.heading,
                  ]}
                >
                  {t('notifications.priming.title')}
                </Text>
                <Text
                  maxFontSizeMultiplier={1.3}
                  style={[
                    typeStyle('body', WHITE_MUTED),
                    skyStyles.center,
                    { marginTop: space.md },
                  ]}
                >
                  {/* The rows under it say when. */}
                  {t(
                    facts?.times
                      ? 'notifications.priming.change'
                      : 'notifications.priming.message'
                  )}
                </Text>
                {facts?.times && (
                  <View style={[styles.card, { marginTop: space.xl }]}>
                    <TimeRow
                      icon="sunny-outline"
                      label={t('notifications.priming.afternoon')}
                      time={clock(facts.times.afternoon)}
                    />
                    <TimeRow
                      icon="moon-outline"
                      label={t('notifications.priming.evening')}
                      time={clock(facts.times.evening)}
                    />
                  </View>
                )}
              </StepIn>
            </SkyScroll>
          ) : (
            <SkyScroll
              key="peak"
              stage={stage}
              style={styles.peak}
              onTooLong={peakTooLong}
            >
              {facts && (
                <>
                  <StepIn delay={TITLE_AFTER_MS}>
                    <Text
                      accessibilityRole="header"
                      maxFontSizeMultiplier={1.3}
                      style={[
                        typeStyle('display', '#FFFFFF'),
                        skyStyles.center,
                        skyStyles.heading,
                      ]}
                    >
                      {title}
                    </Text>
                    <Text
                      maxFontSizeMultiplier={1.3}
                      style={[
                        typeStyle('body', WHITE_MUTED, true),
                        skyStyles.center,
                        { marginTop: space.xs },
                      ]}
                    >
                      {t('onboarding.done.crystalLine')}
                    </Text>
                  </StepIn>

                  {/* Theirs: the peak of the flow is what THEY made today. */}
                  {(made.habit || made.goal || made.gratitude) && (
                    <StepIn delay={CARD_AFTER_MS}>
                      <View style={[styles.card, { marginTop: space.lg }]}>
                        {made.habit && (
                          <YourRow
                            at={birth.from('habit')}
                            icon={made.habit.icon}
                            color={made.habit.color}
                            title={made.habit.name}
                          />
                        )}
                        {made.goal && (
                          <YourRow
                            at={birth.from('goal')}
                            icon={made.goal.icon}
                            color={made.goal.color}
                            title={made.goal.title}
                          />
                        )}
                        {made.gratitude && (
                          <View
                            ref={birth.from('gratitude')}
                            collapsable={false}
                            style={styles.quote}
                          >
                            <Quote
                              text={made.gratitude}
                              lines={room.quoteLines}
                              style={typeStyle('body', '#FFFFFF', true)}
                            />
                          </View>
                        )}
                      </View>
                    </StepIn>
                  )}

                  {/* With the flash. */}
                  <StepIn when={birth.born}>
                    {trophies.length > 0 && (
                      <View style={styles.medals}>
                        {trophies.map(a => (
                          <View
                            key={a.id}
                            style={styles.earned}
                            accessible
                            accessibilityLabel={t(a.nameKey)}
                          >
                            {/* The same ring as in the Trophy Room. */}
                            <View
                              style={[
                                styles.medal,
                                { borderColor: rarityLook[a.rarity].ring[0] },
                              ]}
                            >
                              <Text
                                maxFontSizeMultiplier={1}
                                style={styles.medalIcon}
                              >
                                {a.icon}
                              </Text>
                            </View>
                            <Text
                              maxFontSizeMultiplier={1.2}
                              numberOfLines={2}
                              style={[
                                typeStyle('caption', '#FFFFFF'),
                                skyStyles.center,
                                { marginTop: space.xs },
                              ]}
                            >
                              {t(a.nameKey)}
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}
                    <Text
                      maxFontSizeMultiplier={1.3}
                      style={[
                        typeStyle('body', '#FFFFFF'),
                        skyStyles.center,
                        { marginTop: space.lg },
                      ]}
                    >
                      {line(copy.body)}
                    </Text>
                    {copy.reminderLine && (
                      <Text
                        maxFontSizeMultiplier={1.3}
                        style={[
                          typeStyle('body', WHITE_MUTED),
                          skyStyles.center,
                          { marginTop: space.xs },
                        ]}
                      >
                        {line(copy.reminderLine)}
                      </Text>
                    )}
                  </StepIn>
                </>
              )}
            </SkyScroll>
          )}
        </RNAnimated.View>
      </Animated.View>
      <Animated.View
        style={farewell.buttonStyle}
        pointerEvents={farewell.leaving ? 'none' : 'auto'}
      >
        <View
          style={[
            skyStyles.foot,
            {
              // The sun comes up inside this room, never behind the words.
              paddingTop: sun === null ? space.lg : sun + SUN_CLEAR,
              paddingBottom: insets.bottom + space.md,
            },
          ]}
        >
          {/* Two keys: a screen reader must notice that these are other buttons. For the eye
              it is one that stays, only what is written on it changes. */}
          {asking ? (
            <Fragment key="remind">
              <SkyButton
                label={t('notifications.priming.allow')}
                icon="notifications"
                words={page}
                onPress={() => void finish(true)}
              />
              <RNAnimated.View style={{ opacity: page }}>
                <QuietLink
                  label={t('notifications.priming.later')}
                  onPress={() => void finish(false)}
                />
              </RNAnimated.View>
            </Fragment>
          ) : (
            <Fragment key="peak">
              <SkyButton
                label={line(copy.cta)}
                enabled={facts !== null}
                quiet={!birth.born && !turning}
                words={page}
                onPress={() => goOn(false)}
              />
              <RNAnimated.View style={{ opacity: page }}>
                <QuietLink
                  label={t('onboarding.done.learnMore')}
                  onPress={() => goOn(true)}
                />
              </RNAnimated.View>
            </Fragment>
          )}
        </View>
      </Animated.View>
      <HabitLightLayer lights={birth.lights} />
    </View>
  );
}

/**
 * The words over the sky. What does not fit melts into it at both edges, in the sky's own
 * colour there, instead of being cut in half under the crystal and above the button.
 */
function SkyScroll({
  stage,
  style,
  onTooLong,
  children,
}: {
  stage: SkyStage;
  style: { paddingTop: number; paddingBottom: number };
  onTooLong?: () => void;
  children: React.ReactNode;
}) {
  const box = useRef<View>(null);
  const [seen, setSeen] = useState({ top: 0, height: 0 });
  const [content, setContent] = useState(0);
  const hidden = seen.height > 0 ? content - seen.height : 0;
  // Only the air under the last line is hidden: that is no reason to do anything.
  const tooLong = hidden > style.paddingBottom;
  useEffect(() => {
    if (tooLong) onTooLong?.();
  }, [tooLong, onTooLong]);
  const y = useRef(new RNAnimated.Value(0)).current;
  return (
    <View
      ref={box}
      collapsable={false}
      style={styles.fill}
      onLayout={e => {
        const { height } = e.nativeEvent.layout;
        box.current?.measureInWindow((_x, top) => setSeen({ top, height }));
      }}
    >
      <RNAnimated.ScrollView
        style={styles.fill}
        showsVerticalScrollIndicator={false}
        alwaysBounceVertical={false}
        contentContainerStyle={[skyStyles.column, style]}
        onContentSizeChange={(_w, h) => setContent(h)}
        scrollEventThrottle={16}
        onScroll={RNAnimated.event(
          [{ nativeEvent: { contentOffset: { y } } }],
          { useNativeDriver: true }
        )}
      >
        {children}
      </RNAnimated.ScrollView>
      {tooLong && (
        <>
          <SkyEdge
            stage={stage}
            side="top"
            at={seen.top}
            shown={topEdgeShown(y)}
          />
          <SkyEdge
            stage={stage}
            side="bottom"
            at={seen.top + seen.height}
            shown={bottomEdgeShown(y, hidden)}
          />
        </>
      )}
    </View>
  );
}

function YourRow({
  at,
  icon,
  color,
  title,
}: {
  /** Where its light leaves from. */
  at: React.Ref<View>;
  icon: IoniconName;
  color: string;
  title: string;
}) {
  return (
    <View style={styles.row}>
      <View
        ref={at}
        collapsable={false}
        style={[styles.rowIcon, { backgroundColor: color }]}
      >
        <Ionicons name={icon} size={16} color="#FFFFFF" />
      </View>
      <Text
        maxFontSizeMultiplier={1.3}
        numberOfLines={1}
        style={[typeStyle('bodyStrong', '#FFFFFF'), styles.rowText]}
      >
        {title}
      </Text>
    </View>
  );
}

/** What one agrees to: when the phone would speak up. */
function TimeRow({
  icon,
  label,
  time,
}: {
  icon: IoniconName;
  label: string;
  time: string;
}) {
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`${label}, ${time}`}
    >
      <View style={[styles.rowIcon, { backgroundColor: GLASS_LINE }]}>
        <Ionicons name={icon} size={16} color="#FFFFFF" />
      </View>
      <Text
        maxFontSizeMultiplier={1.3}
        numberOfLines={1}
        style={[typeStyle('body', '#FFFFFF'), styles.rowText]}
      >
        {label}
      </Text>
      <Text
        maxFontSizeMultiplier={1.3}
        style={[typeStyle('bodyStrong', '#FFFFFF'), styles.time]}
      >
        {time}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  peak: {
    paddingTop: space.md,
    paddingBottom: space.xs,
  },
  /** The sky has its own layer: it melts away and Home is under it. */
  see: {
    backgroundColor: 'transparent',
  },
  fill: {
    flex: 1,
  },
  /** Close under the crystal, one picture with it. */
  asking: {
    paddingTop: space.xxl,
    paddingBottom: space.lg,
  },
  card: {
    alignSelf: 'center',
    minWidth: 280,
    maxWidth: '100%',
    padding: space.md,
    borderRadius: radius.md + 4,
    borderWidth: 1,
    backgroundColor: GLASS,
    borderColor: GLASS_LINE,
    gap: space.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flexGrow: 1,
    flexShrink: 1,
    marginLeft: space.md,
  },
  time: {
    marginLeft: space.md,
    fontVariant: ['tabular-nums'],
  },
  quote: {
    marginTop: space.xs,
  },
  medals: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: space.lg,
    gap: space.sm,
  },
  earned: {
    flex: 1,
    maxWidth: 104,
    alignItems: 'center',
  },
  medal: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  medalIcon: {
    fontSize: 22,
    lineHeight: 28,
  },
});
