/**
 * The room "Your months" (technical-guides:Achievements.md): every month with a challenge, a
 * card a year, the newest first. Opened from the shelf in the Trophy Room.
 *
 * On the first visit after a finished month its stone arrives (MonthArrival.tsx): the page
 * brings its place into view, it lights up there and its colour runs over the others. With
 * reduced motion it simply shines. A tap opens the month's sheet with the living stone.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  type LayoutRectangle,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  Easing,
  type SharedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';
import { fonts, radius, space } from '@/src/design/tokens';
import { contentColumn, getContentWidth } from '@/src/utils/layout';
import {
  AppText,
  PageTopBar,
  PageTopSpace,
  PressableScale,
  Surface,
} from '@/src/components/ui';
import { MonthStill } from '@/src/components/ui/Crystal';
import { monthStone, stoneColours } from '@/src/components/crystal/crystalHue';
import { monthTitle } from '@/src/components/challenges/challengeWords';
import { feel } from '@/src/services/feelService';
import { rememberArrived } from '@/src/services/monthArrival';
import { type MonthYear, monthYears } from '@/src/services/monthShelf';
import {
  ARRIVAL_MS,
  ArrivalRing,
  ArrivingStone,
  GleamingStone,
  ringPasses,
} from './MonthArrival';
import { MonthSheet, MonthTile, shortMonth } from './MonthShelf';
import { useMonths } from './useMonths';

const R = 'achievements.room';
const GEM = 84;
/** A month still to come: the smallest stone, small and pale. */
const SEED = 40;
/** The eye finds the dark place first; then the page moves, then it lights up. */
const LOOK_MS = 420;
const TRAVEL_MS = 620;

/** Three in a row on a phone; a wide screen takes more, always so that a year fills its rows. */
export function monthColumns(width: number): number {
  return width >= 620 ? 6 : width >= 480 ? 4 : 3;
}

interface Arrival {
  month: string;
  clock: SharedValue<number>;
  /** Where things are in its year's grid; filled as they are laid out. */
  places: Map<string, LayoutRectangle>;
  /** The light is on its way. */
  lit: boolean;
}

export function MonthsPage({
  topInset,
  bottomInset,
  onBack,
}: {
  topInset: number;
  bottomInset: number;
  onBack: () => void;
}) {
  const { t } = useI18n();
  const still = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const columns = monthColumns(getContentWidth(width));
  const { data, reload } = useMonths();
  const [open, setOpen] = useState<string | null>(null);

  const scroll = useRef<ScrollView>(null);
  const clock = useSharedValue(0);
  const places = useRef(new Map<string, LayoutRectangle>()).current;
  /** The month's row, from the top of the page. */
  const cardAt = useRef(0);
  const waiting = data.status === 'ready' && !still ? data.arriving : null;
  // Once it began it goes on, whatever is loaded meanwhile.
  const [arriving, setArriving] = useState<string | null>(null);
  const [lit, setLit] = useState(false);
  // Also when it is over: swapping the pictures back could blink.
  const month = arriving ?? waiting;

  const stillArrives = still && data.status === 'ready' ? data.arriving : null;
  useEffect(() => {
    if (stillArrives) void rememberArrived(stillArrives).catch(() => undefined);
  }, [stillArrives]);

  useEffect(() => {
    if (!waiting) return undefined;
    setArriving(waiting);
    setLit(false);
    clock.value = 0;
    const look = setTimeout(() => {
      const place = places.get(waiting);
      if (place)
        scroll.current?.scrollTo({
          y: Math.max(
            0,
            cardAt.current + place.y + place.height / 2 - height / 2
          ),
          animated: true,
        });
    }, LOOK_MS);
    const light = setTimeout(() => {
      setLit(true);
      feel('starUp');
      clock.value = withTiming(ARRIVAL_MS, {
        duration: ARRIVAL_MS,
        easing: Easing.linear,
      });
      void rememberArrived(waiting).catch(() => undefined);
    }, LOOK_MS + TRAVEL_MS);
    return () => [look, light].forEach(clearTimeout);
    // The height only says how far to scroll: a turned phone must not start it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waiting, clock, places]);

  const opened =
    data.status === 'ready'
      ? data.months.find(item => item.month === open)
      : undefined;
  const years =
    data.status === 'ready'
      ? monthYears(data.months, data.thisMonth, columns)
      : [];

  return (
    <View style={styles.page}>
      <ScrollView
        ref={scroll}
        contentContainerStyle={[
          contentColumn,
          {
            paddingTop: topInset,
            paddingHorizontal: space.xl,
            paddingBottom: bottomInset + space.xxl,
          },
        ]}
      >
        <PageTopSpace />
        <AppText variant="display" style={styles.title}>
          {t(`${R}.months`)}
        </AppText>
        <AppText variant="body" tone="muted" italic style={styles.subline}>
          {t(`${R}.monthsSubline`)}
        </AppText>
        {data.status === 'error' && <LoadError onRetry={reload} />}
        {years.map(year => {
          const here =
            month !== null && Number(month.slice(0, 4)) === year.year;
          return (
            <YearCard
              key={year.year}
              year={year}
              columns={columns}
              onOpen={setOpen}
              arrival={here ? { month, clock, places, lit } : null}
              onPlace={y => {
                if (here) cardAt.current = y;
              }}
            />
          );
        })}
      </ScrollView>
      <PageTopBar
        back
        onClose={onBack}
        label={t('common.back')}
        topInset={topInset}
      />
      {opened && (
        <MonthSheet
          item={opened}
          bottomInset={bottomInset}
          onClosed={() => setOpen(null)}
        />
      )}
    </View>
  );
}

function YearCard({
  year,
  columns,
  onOpen,
  arrival,
  onPlace,
}: {
  year: MonthYear;
  columns: number;
  onOpen: (month: string) => void;
  arrival: Arrival | null;
  onPlace: (y: number) => void;
}) {
  const { c, mode } = useDesign();
  const { t } = useI18n();
  const locale = t('common.locale');
  const cell = { width: `${100 / columns}%` } as const;
  const [gridAt, setGridAt] = useState({ x: 0, y: 0 });
  const from = arrival?.lit ? arrival.places.get(arrival.month) : undefined;
  const middle = (p: LayoutRectangle) => ({
    x: p.x + p.width / 2,
    y: p.y + GEM / 2,
  });
  /** When the ring comes to this stone, null = it does not, or the month has no light to answer with. */
  const passes = (month: string): number | null => {
    const place = arrival?.places.get(month);
    if (!from || !place) return null;
    const [a, b] = [middle(from), middle(place)];
    return ringPasses(Math.hypot(a.x - b.x, a.y - b.y));
  };
  const glow = arrival
    ? stoneColours(monthStone(arrival.month).name).glow[mode]
    : '';
  return (
    <View onLayout={e => onPlace(e.nativeEvent.layout.y)}>
      <Surface style={styles.year}>
        {arrival && from && (
          <ArrivalRing
            clock={arrival.clock}
            x={gridAt.x + middle(from).x}
            y={gridAt.y + middle(from).y}
            color={glow}
          />
        )}
        <View style={styles.yearHead}>
          <View accessibilityRole="header" accessible>
            <AppText variant="title">{`${year.year}`}</AppText>
          </View>
          {year.lit === 12 ? (
            <View style={[styles.full, { backgroundColor: c.track }]}>
              <AppText variant="caption" style={styles.fullText}>
                {t(`${R}.fullYear`)}
              </AppText>
            </View>
          ) : (
            year.lit > 0 && (
              <AppText variant="label" tone="muted">
                {t(`${R}.stoneCount`, { count: year.lit })}
              </AppText>
            )
          )}
        </View>
        <View
          style={styles.grid}
          onLayout={e => setGridAt(e.nativeEvent.layout)}
        >
          {year.months.map(item => {
            const at = item.state === 'done' ? passes(item.month) : null;
            const stone = {
              month: item.month,
              stars: item.challenge.starLevel,
              size: GEM,
            };
            return (
              <View
                key={item.month}
                style={cell}
                onLayout={e => {
                  arrival?.places.set(item.month, e.nativeEvent.layout);
                }}
              >
                <MonthTile
                  item={item}
                  size={GEM}
                  label={shortMonth(item.month, locale, false)}
                  onOpen={onOpen}
                  style={styles.cell}
                  {...(arrival && arrival.month === item.month
                    ? {
                        gem: (
                          <ArrivingStone
                            clock={arrival.clock}
                            glow={glow}
                            {...stone}
                          />
                        ),
                      }
                    : arrival && item.state === 'done'
                      ? {
                          gem: (
                            <GleamingStone
                              clock={arrival.clock}
                              at={at}
                              {...stone}
                            />
                          ),
                        }
                      : null)}
                />
              </View>
            );
          })}
          {year.ahead.map(month => (
            <View
              key={month}
              style={[cell, styles.cell]}
              accessible
              accessibilityLabel={`${monthTitle(`${month}-01`, locale)} ${year.year}, ${t(
                `${R}.stones.${monthStone(month).name}`
              )}. ${t(`${R}.monthAhead`)}`}
            >
              <View style={[styles.seed, mode === 'light' && styles.seedLight]}>
                <MonthStill month={month} stars={1} size={SEED} unlit />
              </View>
              <AppText
                variant="caption"
                tone="faint"
                numberOfLines={1}
                style={styles.seedName}
              >
                {shortMonth(month, locale, false)}
              </AppText>
            </View>
          ))}
        </View>
      </Surface>
    </View>
  );
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  const { c } = useDesign();
  const { t } = useI18n();
  return (
    <Surface style={styles.error}>
      <Ionicons name="cloud-offline-outline" size={28} color={c.textMuted} />
      <AppText variant="bodyStrong" style={styles.errorText}>
        {t(`${R}.loadError`)}
      </AppText>
      <PressableScale
        onPress={onRetry}
        accessibilityLabel={t(`${R}.retry`)}
        style={[styles.retry, { borderColor: c.border }]}
      >
        <AppText variant="label" tone="primary" style={styles.fullText}>
          {t(`${R}.retry`)}
        </AppText>
      </PressableScale>
    </Surface>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  title: { marginTop: space.sm },
  subline: { marginTop: 2 },
  year: { marginTop: space.lg, paddingHorizontal: space.sm },
  yearHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.md,
  },
  full: {
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: 5,
  },
  fullText: { fontFamily: fonts.semibold },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: space.xl,
    marginTop: space.lg,
  },
  cell: { alignItems: 'center' },
  seed: {
    height: GEM,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.4,
  },
  seedLight: { opacity: 0.6 },
  seedName: { marginTop: space.sm },
  error: { marginTop: space.xl, alignItems: 'center' },
  errorText: { marginTop: space.sm, textAlign: 'center' },
  retry: {
    marginTop: space.md,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: space.xl,
    borderWidth: 1,
    borderRadius: radius.pill,
  },
});
