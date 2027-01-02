/**
 * "Your months" in the Trophy Room (technical-guides:Achievements.md): every month with a
 * challenge keeps its crystal. Finished ones shine, the others stand there without their
 * light; the running one is the next to light up. A tap opens the month, its crystal alive.
 * Which months and in what state: src/services/monthShelf.ts.
 */
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';
import { amethyst, fonts, space } from '@/src/design/tokens';
import {
  AppText,
  BottomSheet,
  PressableScale,
  Stars,
} from '@/src/components/ui';
import { MonthStill } from '@/src/components/ui/Crystal';
import {
  monthName,
  monthTitle,
  useChallengeWords,
} from '@/src/components/challenges/challengeWords';
import { KeptMonthCrystal } from '@/src/components/challenges/MonthCrystal';
import type { ShelfMonth } from '@/src/services/monthShelf';

const R = 'achievements.room';
const GEM = 72;

const dayOne = (month: string): string => `${month}-01`;

/** "Dec", and "Dec 2026" for a month of another year ("Dec 26" reads as a day). */
function shortMonth(month: string, thisYear: number, locale: string): string {
  const name = new Date(`${dayOne(month)}T00:00:00`).toLocaleDateString(
    locale,
    Number(month.slice(0, 4)) === thisYear
      ? { month: 'short' }
      : { month: 'short', year: 'numeric' }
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
        {months.map(item => (
          <Kept key={item.month} item={item} onOpen={onOpen} />
        ))}
      </ScrollView>
      {running && (
        <AppText variant="caption" tone="muted" style={styles.first}>
          {t(`${R}.monthsFirst`, {
            month: monthName(dayOne(running.month), locale),
          })}
        </AppText>
      )}
    </>
  );
}

function Kept({
  item,
  onOpen,
}: {
  item: ShelfMonth;
  onOpen: (month: string) => void;
}) {
  const { mode } = useDesign();
  const { t } = useI18n();
  const locale = t('common.locale');
  const outcome = useOutcome(item);
  const stars = item.challenge.starLevel;
  return (
    <PressableScale
      pressScale={0.93}
      accessibilityLabel={`${monthTitle(dayOne(item.month), locale)} ${item.month.slice(0, 4)}. ${t(
        'monthlyChallenge.detail.starChallenge',
        { count: stars }
      )}. ${outcome}`}
      onPress={() => onOpen(item.month)}
      style={styles.month}
    >
      <MonthStill stars={stars} size={GEM} unlit={item.state !== 'done'} />
      <AppText
        variant="caption"
        tone={item.state === 'done' ? 'text' : 'muted'}
        numberOfLines={1}
        // The next one to light up wears the colour it will have.
        style={[styles.name, item.state === 'running' && { color: amethyst.text[mode] }]}
      >
        {shortMonth(item.month, new Date().getFullYear(), locale)}
      </AppText>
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
  const { c } = useDesign();
  const { t } = useI18n();
  const locale = t('common.locale');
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
            stars={item.challenge.starLevel}
            unlit={item.state !== 'done'}
          />
          <AppText variant="title" style={styles.title}>
            {`${monthTitle(dayOne(item.month), locale)} ${item.month.slice(0, 4)}`}
          </AppText>
          <AppText variant="body" tone="muted" style={styles.challenge}>
            {words.title}
          </AppText>
          {/* What the month was about: a year later the name alone says little. */}
          <AppText variant="caption" tone="faint" style={styles.challenge}>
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
  bleed: { marginHorizontal: -space.xl },
  // Wide enough for the loose shards of two rich months side by side.
  row: { paddingHorizontal: space.xl, gap: space.xl },
  month: { width: GEM + space.sm, alignItems: 'center' },
  name: { marginTop: space.sm, textAlign: 'center' },
  first: { marginTop: space.md },
  sheet: { alignItems: 'center' },
  title: { marginTop: space.md, textAlign: 'center' },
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
