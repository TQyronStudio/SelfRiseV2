/**
 * The week on the Habits screen: seven days, each a small ring — how much of that day's plan
 * was kept (migration E5, from the Design Lab's WeekStrip). A day with nothing planned has no
 * ring: an empty one says "missed". Today is open in its place: a
 * large ring with one piece per planned habit in the habit's colour, the count inside. The
 * pieces fill in the order of the ticks; with the last one the gaps close and it is a circle.
 * Until 2026-12-29 today had a card of its own under this one, and said "today" three times.
 *
 * All the rings are drawn in ONE Skia canvas (card E5 point 2a — the lab drew seven); each
 * fills on the UI thread. The letters and numbers are text on top, so they scale with the
 * system font: the canvas is held by the bottom edge, whatever stands above.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Easing,
  SharedValue,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { Canvas, Circle, Path, Skia } from '@shopify/react-native-skia';
import { Ionicons } from '@expo/vector-icons';
import { useDesign } from '@/src/contexts/ThemeContext';
import { fonts, radius, withAlpha } from '@/src/design/tokens';
import { AppText, RollingNumber } from '@/src/components/ui';
import {
  CLOSES_AFTER_MS,
  CLOSES_MS,
  dayColumns,
  DayPiece,
  PIECE_STROKE,
  pieceGap,
  TODAY_RING,
} from './weekStripLogic';

const DAY_RING = 30;
const DAY_STROKE = 3;
/** What stands in a ring stays clear of it, however large the system text is. */
const RING_SCALE = 1.1;
const RADIUS = TODAY_RING / 2 - PIECE_STROKE / 2;
const ease = Easing.out(Easing.cubic);

export interface WeekDay {
  key: string;
  letter: string;
  date: number;
  /** 0…1 of the day's plan kept; null = nothing was planned. */
  fraction: number | null;
  isToday: boolean;
  future: boolean;
  /** The whole day in words, for a screen reader. */
  label: string;
}

export function WeekStrip({
  days,
  pieces,
  of,
}: {
  days: WeekDay[];
  /** Today's planned habits, in the order they fill the ring. */
  pieces: readonly DayPiece[];
  /** "of 5", under today's count. */
  of: string;
}) {
  const { c } = useDesign();
  const [width, setWidth] = useState(0);
  const today = days.findIndex(day => day.isToday);
  const columns = useMemo(
    () => dayColumns(width, days.length, today),
    [width, days.length, today]
  );

  return (
    <View
      style={styles.row}
      onLayout={e => {
        const w = e.nativeEvent.layout.width;
        setWidth(prev => (prev === w ? prev : w));
      }}
    >
      {width > 0 && (
        <Canvas style={[styles.canvas, { width }]} pointerEvents="none">
          {days.map((day, i) =>
            day.isToday ? (
              <TodayRing
                key={day.key}
                cx={columns[i]!.middle}
                pieces={pieces}
                // Stronger than any other track: the empty pieces are there to be counted.
                track={withAlpha(c.text, 0.12)}
              />
            ) : day.fraction === null ? null : (
              <DayRing
                key={day.key}
                cx={columns[i]!.middle}
                fraction={day.fraction}
                future={day.future}
                delay={200 + i * 50}
                track={c.track}
                fill={day.fraction >= 1 ? c.success : c.primary}
              />
            )
          )}
        </Canvas>
      )}
      {days.map((day, i) => (
        <View
          key={day.key}
          accessible
          accessibilityLabel={day.label}
          style={[styles.column, { width: columns[i]!.width }]}
        >
          <AppText
            variant="caption"
            tone={day.isToday ? 'primary' : 'muted'}
            style={day.isToday && { fontFamily: fonts.bold }}
          >
            {day.letter}
          </AppText>
          {day.isToday ? (
            <View style={styles.todayBox}>
              {pieces.length > 0 ? (
                <>
                  <RollingNumber
                    text={`${pieces.filter(piece => piece.done).length}`}
                    variant="numberMd"
                    align="center"
                    maxScale={RING_SCALE}
                  />
                  <AppText
                    variant="caption"
                    tone="muted"
                    maxScale={RING_SCALE}
                    // The card's own colour: a new digit rolls in from behind it, not through it.
                    style={[styles.of, { backgroundColor: c.surface }]}
                  >
                    {of}
                  </AppText>
                </>
              ) : (
                <Ionicons name="leaf-outline" size={26} color={c.textFaint} />
              )}
            </View>
          ) : (
            <View style={styles.dayBox}>
              <AppText
                variant="caption"
                tone={day.future || day.fraction === null ? 'faint' : 'text'}
                maxScale={RING_SCALE}
                style={{ fontFamily: fonts.semibold }}
              >
                {day.date}
              </AppText>
            </View>
          )}
        </View>
      ))}
    </View>
  );
}

/** One small ring inside the shared canvas; fills from its last value to the new one. */
function DayRing({
  cx,
  fraction,
  future,
  delay,
  track,
  fill,
}: {
  cx: number;
  fraction: number;
  future: boolean;
  delay: number;
  track: string;
  fill: string;
}) {
  const end = useFilling(Math.min(1, Math.max(0, fraction)), delay, 600);
  const r = DAY_RING / 2 - DAY_STROKE;
  const arc = useMemo(() => arcPath(cx, r, 0, 1), [cx, r]);
  return (
    <>
      <Circle
        cx={cx}
        cy={TODAY_RING / 2}
        r={r}
        style="stroke"
        strokeWidth={DAY_STROKE}
        color={track}
      />
      {!future && (
        <Path
          path={arc}
          style="stroke"
          strokeWidth={DAY_STROKE}
          strokeCap="round"
          color={fill}
          start={0}
          end={end}
        />
      )}
    </>
  );
}

/** Today: a piece for every planned habit. With all of them lit the gaps between them close. */
function TodayRing({
  cx,
  pieces,
  track,
}: {
  cx: number;
  pieces: readonly DayPiece[];
  track: string;
}) {
  const all = pieces.length > 0 && pieces.every(piece => piece.done);
  const open = useSharedValue(1);
  useEffect(() => {
    open.value = all
      ? withDelay(
          CLOSES_AFTER_MS,
          withTiming(0, { duration: CLOSES_MS, easing: ease })
        )
      : withTiming(1, { duration: 200 });
  }, [all, open]);
  if (pieces.length === 0) {
    return (
      <Circle
        cx={cx}
        cy={TODAY_RING / 2}
        r={RADIUS}
        style="stroke"
        strokeWidth={PIECE_STROKE}
        color={track}
      />
    );
  }
  return (
    <>
      {pieces.map((piece, i) => (
        <Piece
          // By its place: the piece stays, the next habit ticked takes the next one.
          key={i}
          cx={cx}
          place={i}
          count={pieces.length}
          color={piece.color}
          done={piece.done}
          track={track}
          open={open}
        />
      ))}
    </>
  );
}

function Piece({
  cx,
  place,
  count,
  color,
  done,
  track,
  open,
}: {
  cx: number;
  place: number;
  count: number;
  color: string;
  done: boolean;
  track: string;
  open: SharedValue<number>;
}) {
  const fill = useFilling(
    done ? 1 : 0,
    260 + place * Math.min(70, 560 / count),
    360
  );
  const tint = useTint(color, done);
  const arc = useMemo(
    () => arcPath(cx, RADIUS, place / count, (place + 1) / count),
    [cx, place, count]
  );
  const { share, round } = pieceGap(count);
  const start = useDerivedValue(() => (share / 2) * open.value);
  const trackEnd = useDerivedValue(() => 1 - (share / 2) * open.value);
  const end = useDerivedValue(() => {
    const gap = share * open.value;
    return gap / 2 + (1 - gap) * fill.value;
  });
  const line = {
    path: arc,
    style: 'stroke',
    strokeWidth: PIECE_STROKE,
    strokeCap: round ? 'round' : 'butt',
    start,
  } as const;
  return (
    <>
      <Path {...line} end={trackEnd} color={track} />
      <Path {...line} end={end} color={tint} />
    </>
  );
}

/**
 * The colour of a piece. A habit unticked in the middle moves those after it by one place: a
 * filled piece goes over to its new colour. One that only now fills has its own from the start.
 */
function useTint(color: string, done: boolean): SharedValue<string> {
  const tint = useSharedValue(color);
  const filled = useRef(done);
  useEffect(() => {
    tint.value =
      filled.current && done ? withTiming(color, { duration: 240 }) : color;
    filled.current = done;
  }, [color, done, tint]);
  return tint;
}

/** Fills up `delay` ms after the page came; every change after that answers at once. */
function useFilling(
  to: number,
  delay: number,
  firstMs: number
): SharedValue<number> {
  const value = useSharedValue(0);
  const first = useRef(true);
  useEffect(() => {
    value.value = first.current
      ? withDelay(delay, withTiming(to, { duration: firstMs, easing: ease }))
      : withTiming(to, { duration: 400, easing: ease });
    first.current = false;
  }, [to, delay, firstMs, value]);
  return value;
}

/** A part of a circle, from the top clockwise; `from` and `to` are shares of the whole. */
function arcPath(cx: number, r: number, from: number, to: number) {
  const path = Skia.Path.Make();
  path.addArc(
    Skia.XYWHRect(cx - r, TODAY_RING / 2 - r, r * 2, r * 2),
    -90 + from * 360,
    // A whole circle would be an empty arc.
    Math.min(359.9, (to - from) * 360)
  );
  return path;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  column: {
    alignItems: 'center',
  },
  // The small rings stand on the middle of the large one.
  dayBox: {
    height: DAY_RING,
    marginTop: 6,
    marginBottom: (TODAY_RING - DAY_RING) / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayBox: {
    height: TODAY_RING,
    marginTop: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  of: {
    marginTop: -6,
    paddingHorizontal: 4,
    // With larger text and two digits ("von 12") a square corner bit into the ring.
    borderBottomLeftRadius: radius.sm,
    borderBottomRightRadius: radius.sm,
  },
  canvas: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    height: TODAY_RING,
  },
});
