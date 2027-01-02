/**
 * The year on Home's habit statistics card: twelve months, one column each. Full height =
 * everything that was planned; the running month is an outline that fills as it goes. A tap
 * on a month says its numbers under the chart (technical-guides:Home.md → "Statistiky návyků").
 */
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';
import { chart, fonts, radius, space, withAlpha } from '@/src/design/tokens';
import { feel } from '@/src/services/feelService';
import { AppText, typeStyle } from '@/src/components/ui';
import { monthHeading, parseDate } from '@/src/utils/date';
import { formatPercent } from '@/src/utils/percent';
import { monthColumn, YearMonth } from './yearlyOverviewLogic';

/** "January", "Enero": at the start of a line the month is written large. */
function monthTitle(month: Date, locale: string): string {
  const name = month.toLocaleDateString(locale, { month: 'long' });
  return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
}

const COLUMN_RADIUS = 4;
/** Half the gap between two columns: it belongs to the touch area, no tap falls between. */
const HALF_GAP = 3;
const LETTER = 22;

export function YearMonths({
  months,
  plotHeight,
}: {
  months: readonly YearMonth[];
  plotHeight: number;
}) {
  const { c, mode } = useDesign();
  const { t } = useI18n();
  const locale = t('common.locale');
  /** null = this month. */
  const [picked, setPicked] = useState<string | null>(null);
  const shown =
    months.find(m => m.month === picked) ??
    months.find(m => m.state === 'running');
  const first = (month: string) => parseDate(`${month}-01`);
  const nameOf = (m: YearMonth) =>
    m.state === 'running'
      ? t('home.stats.monthSoFar', {
          month: monthTitle(first(m.month), locale),
        })
      : monthHeading(first(m.month), locale);
  /** "46 of 120", and the percent once something was done: no "0 %" in anybody's face. */
  const numbersOf = (m: YearMonth) =>
    m.rate === null
      ? {
          count:
            m.bonus > 0
              ? t('home.stats.bonusCount', { count: m.bonus })
              : t('home.stats.restDay'),
          rate: null,
        }
      : {
          count: t('home.stats.ofPlanned', {
            done: m.done + m.bonus,
            planned: m.scheduled,
          }),
          rate: m.rate > 0 ? formatPercent(m.rate, locale) : null,
        };
  const numbers = shown && numbersOf(shown);

  return (
    <View>
      <View style={styles.plot}>
        <View
          style={[
            styles.baseline,
            { top: plotHeight, backgroundColor: c.border },
          ]}
        />
        {months.map(m => {
          const { plan, done } = monthColumn(m, plotHeight);
          const running = m.state === 'running';
          const chosen = m.month === shown?.month;
          const ahead = m.state === 'ahead';
          const said = numbersOf(m);
          return (
            <Pressable
              key={m.month}
              testID={`year-${m.month}`}
              disabled={ahead}
              accessible={!ahead}
              accessibilityElementsHidden={ahead}
              importantForAccessibility={ahead ? 'no-hide-descendants' : 'yes'}
              accessibilityRole="button"
              accessibilityState={{ selected: chosen }}
              accessibilityLabel={[nameOf(m), said.count, said.rate]
                .filter(Boolean)
                .join(', ')}
              onPress={() => {
                feel('tap');
                setPicked(m.month);
              }}
              style={styles.month}
            >
              <View style={[styles.column, { height: plotHeight }]}>
                <View
                  style={[
                    styles.stands,
                    { height: plan, backgroundColor: c.track },
                  ]}
                />
                <View
                  style={[
                    styles.stands,
                    done < plan && !running && styles.top,
                    { height: done, backgroundColor: chart[mode].done },
                  ]}
                />
                {running && (
                  <View
                    style={[
                      StyleSheet.absoluteFill,
                      styles.top,
                      styles.outline,
                      { borderColor: withAlpha(c.textFaint, 0.35) },
                    ]}
                  />
                )}
              </View>
              <View
                style={[
                  styles.letter,
                  chosen && { backgroundColor: c.primarySoft },
                ]}
              >
                <Text
                  maxFontSizeMultiplier={1.2}
                  style={[
                    typeStyle('caption', chosen ? c.primary : c.textFaint),
                    chosen && styles.semibold,
                    ahead && styles.ahead,
                  ]}
                >
                  {first(m.month).toLocaleDateString(locale, {
                    month: 'narrow',
                  })}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* The chosen month, in words; with the largest text the numbers go under its name. */}
      {shown && numbers && (
        <View style={[styles.detail, { backgroundColor: c.surfaceRaised }]}>
          <AppText variant="label" style={styles.name}>
            {nameOf(shown)}
          </AppText>
          <View style={styles.numbers}>
            <AppText variant="label" tone="muted">
              {numbers.count}
            </AppText>
            {numbers.rate && (
              <AppText variant="numberSm">{numbers.rate}</AppText>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  plot: {
    flexDirection: 'row',
    marginHorizontal: -HALF_GAP,
  },
  month: {
    flex: 1,
    paddingHorizontal: HALF_GAP,
  },
  /** One line under all twelve, also under the months to come. */
  baseline: {
    position: 'absolute',
    left: HALF_GAP,
    right: HALF_GAP,
    height: StyleSheet.hairlineWidth,
  },
  /** Clips what stands in it: a nearly full month keeps the round corners of its outline. */
  column: {
    overflow: 'hidden',
    borderTopLeftRadius: COLUMN_RADIUS,
    borderTopRightRadius: COLUMN_RADIUS,
  },
  stands: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  top: {
    borderTopLeftRadius: COLUMN_RADIUS,
    borderTopRightRadius: COLUMN_RADIUS,
  },
  outline: {
    borderWidth: 1,
    borderBottomWidth: 0,
  },
  letter: {
    alignSelf: 'center',
    minWidth: LETTER,
    height: LETTER,
    marginTop: 6,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ahead: {
    opacity: 0.45,
  },
  semibold: {
    fontFamily: fonts.semibold,
  },
  detail: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginTop: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.sm,
  },
  name: {
    flexGrow: 1,
    marginRight: space.sm,
  },
  numbers: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
});
