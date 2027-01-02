/**
 * "Your months" in the Trophy Room (technical-guides:Achievements.md): the last six months with
 * a challenge, each with the stone of its month. Finished ones shine, the others stand there
 * without their light; the running one is the next to light up. "See all" leads to the room
 * with all of them (MonthsPage.tsx). A tap opens the month, its stone alive.
 * Which months and in what state: src/services/monthShelf.ts.
 */
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';
import { fonts, radius, space, starInk } from '@/src/design/tokens';
import {
  AppText,
  BottomSheet,
  PressableScale,
  Stars,
} from '@/src/components/ui';
import { MonthStill } from '@/src/components/ui/Crystal';
import { monthStone, stoneColours } from '@/src/components/crystal/crystalHue';
import {
  inSentence,
  monthName,
  monthTitle,
  useChallengeWords,
} from '@/src/components/challenges/challengeWords';
import { KeptMonthCrystal } from '@/src/components/challenges/MonthCrystal';
import type { ShelfMonth } from '@/src/services/monthShelf';

const R = 'achievements.room';
const GEM = 72;
/** On the shelf; the rest is in the room. */
const LAST = 6;
const STAR = 12;

const dayOne = (month: string): string => `${month}-01`;

/** "Dec", and where the year is not said elsewhere "Dec 2026" ("Dec 26" reads as a day). */
export function shortMonth(
  month: string,
  locale: string,
  withYear: boolean
): string {
  const name = new Date(`${dayOne(month)}T00:00:00`).toLocaleDateString(
    locale,
    withYear ? { month: 'short', year: 'numeric' } : { month: 'short' }
  );
  return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
}

/** What the month came to, in words. */
function useOutcome(item: ShelfMonth): string {
  const { t } = useI18n();
  if (item.state === 'done') return t(`${R}.monthDone`);
  if (item.state === 'running') return t(`${R}.monthRunning`);
  return item.reached
    ? t('monthlyChallenge.moments.recapTitle', { percent: item.reached })
    : t(`${R}.monthUnfinished`);
}

export function MonthShelf({
  months,
  onOpen,
}: {
  months: readonly ShelfMonth[];
  onOpen: (month: string) => void;
}) {
  const { t } = useI18n();
  const locale = t('common.locale');
  const thisYear = new Date().getFullYear();
  const running = months.find(item => item.state === 'running');
  return (
    <>
      <ScrollView
        horizontal
        scrollsToTop={false}
        showsHorizontalScrollIndicator={false}
        style={styles.bleed}
        contentContainerStyle={styles.row}
      >
        {months.slice(0, LAST).map(item => (
          <MonthTile
            key={item.month}
            item={item}
            size={GEM}
            label={shortMonth(
              item.month,
              locale,
              Number(item.month.slice(0, 4)) !== thisYear
            )}
            onOpen={onOpen}
            style={styles.month}
          />
        ))}
      </ScrollView>
      {running && (
        <AppText variant="caption" tone="muted" style={styles.first}>
          {t(`${R}.monthsFirst`, {
            month: monthName(dayOne(running.month), locale),
            stone: inSentence(
              t(`${R}.stones.${monthStone(running.month).name}`),
              locale
            ),
          })}
        </AppText>
      )}
    </>
  );
}

/** One month: its stone, its name, its stars. */
export function MonthTile({
  item,
  size,
  label,
  onOpen,
  style,
  gem,
}: {
  item: ShelfMonth;
  size: number;
  label: string;
  onOpen: (month: string) => void;
  style: object;
  /** Instead of the usual picture (the stone that arrives). */
  gem?: React.ReactNode;
}) {
  const { c, mode } = useDesign();
  const { t } = useI18n();
  const locale = t('common.locale');
  const outcome = useOutcome(item);
  const stars = item.challenge.starLevel;
  const done = item.state === 'done';
  return (
    <PressableScale
      pressScale={0.93}
      accessibilityLabel={`${monthTitle(dayOne(item.month), locale)} ${item.month.slice(0, 4)}, ${t(
        `${R}.stones.${monthStone(item.month).name}`
      )}. ${t('monthlyChallenge.detail.starChallenge', { count: stars })}. ${outcome}`}
      onPress={() => onOpen(item.month)}
      style={[styles.tile, style]}
    >
      {gem ?? (
        <MonthStill
          month={item.month}
          stars={stars}
          size={size}
          unlit={!done}
        />
      )}
      <View style={styles.name}>
        <AppText
          variant="caption"
          tone={item.state === 'unfinished' ? 'muted' : 'text'}
          numberOfLines={1}
          style={styles.label}
        >
          {label}
        </AppText>
        {item.state === 'running' && (
          <View style={[styles.now, { backgroundColor: c.track }]}>
            <AppText variant="caption" numberOfLines={1}>
              {t(`${R}.monthNow`)}
            </AppText>
          </View>
        )}
      </View>
      <View style={styles.smallStars}>
        {Array.from({ length: stars }, (_, i) => (
          <Ionicons
            key={i}
            name="star"
            size={STAR}
            color={done ? starInk[mode] : c.textFaint}
          />
        ))}
      </View>
    </PressableScale>
  );
}

export function MonthSheet({
  item,
  bottomInset,
  onClosed,
}: {
  item: ShelfMonth;
  bottomInset: number;
  onClosed: () => void;
}) {
  const { c, mode } = useDesign();
  const { t } = useI18n();
  const locale = t('common.locale');
  const stone = monthStone(item.month).name;
  const words = useChallengeWords(item.challenge);
  const outcome = useOutcome(item);
  return (
    <BottomSheet
      bottomInset={bottomInset}
      onClosed={onClosed}
      label={t('common.close')}
    >
      {() => (
        <View style={styles.sheet}>
          <KeptMonthCrystal
            month={item.month}
            stars={item.challenge.starLevel}
            unlit={item.state !== 'done'}
          />
          <AppText variant="title" style={styles.title}>
            {`${monthTitle(dayOne(item.month), locale)} ${item.month.slice(0, 4)}`}
          </AppText>
          <AppText
            variant="label"
            style={[styles.stone, { color: stoneColours(stone).text[mode] }]}
          >
            {t(`${R}.stones.${stone}`)}
          </AppText>
          <AppText variant="bodyStrong" style={styles.about}>
            {words.title}
          </AppText>
          {/* What the month was about: a year later the name alone says little. */}
          <AppText variant="caption" tone="muted" style={styles.challenge}>
            {words.description}
          </AppText>
          <View style={styles.stars}>
            <Stars count={item.challenge.starLevel} size={18} />
          </View>
          {item.state === 'done' ? (
            <View style={styles.outcome}>
              <Ionicons name="checkmark-circle" size={16} color={c.success} />
              <AppText variant="label" style={styles.done}>
                {outcome}
              </AppText>
              {item.xp !== null && (
                <AppText variant="label" tone="reward" style={styles.xp}>
                  {`+${item.xp.toLocaleString(locale)} XP`}
                </AppText>
              )}
            </View>
          ) : (
            <AppText variant="label" tone="muted" style={styles.open}>
              {outcome}
            </AppText>
          )}
        </View>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  // Room above and below for the light around the stones: the scroll would cut it.
  bleed: { marginHorizontal: -space.xl, marginVertical: -space.md },
  row: {
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
    gap: space.lg,
  },
  tile: { alignItems: 'center' },
  month: { minWidth: GEM + space.sm },
  name: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: space.sm,
  },
  label: { fontFamily: fonts.semibold },
  now: { marginLeft: 5, paddingHorizontal: 6, borderRadius: radius.pill },
  smallStars: { flexDirection: 'row', marginTop: 3, minHeight: STAR },
  first: { marginTop: space.md },
  sheet: { alignItems: 'center' },
  title: { marginTop: space.md, textAlign: 'center' },
  stone: { marginTop: 2, fontFamily: fonts.semibold, textAlign: 'center' },
  about: { marginTop: space.md, textAlign: 'center' },
  challenge: { marginTop: space.xs, textAlign: 'center' },
  stars: { marginTop: space.md },
  outcome: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: space.lg,
  },
  done: { marginLeft: 6 },
  xp: { marginLeft: space.md, fontFamily: fonts.semibold },
  open: { marginTop: space.lg, textAlign: 'center' },
});
