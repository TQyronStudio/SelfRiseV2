/**
 * "The day is done" — a short sunrise over the upper part of the screen, wherever
 * the user is looking (premium-design-plan.md 11.3). A dawn comes down from the top
 * edge, the onboarding's sun rises over a thin horizon, a few motes drift, one calm
 * line of text, and it melts away (2.6 s; dayDoneLogic.ts holds the timeline).
 *
 * `celebrateDay(kind)` is the only way in, and the only place that plays
 * feel('dayDone') for a finished day. The CALLER decides that the day was finished
 * by an action made on its screen (finishedHere / completedTheDay); this file only
 * keeps it to once per day and kind (memory + storage).
 *
 * One host, in app/_layout.tsx right under the level badge: the badge stays
 * readable and the XP sparks land in it over the dawn. It never takes a touch. A sheet
 * opened meanwhile is stronger: it gives way. The windows of the same tap wait for it, from
 * the call of `celebrateDay` on (stage.ts, useWindowTurn).
 * Reduce motion: the finished scene, still, only fades in and out.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, useWindowDimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, {
  Easing,
  ReduceMotion,
  SharedValue,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Canvas,
  Circle,
  Group,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Skia,
  vec,
} from '@shopify/react-native-skia';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useTutorial } from '@/src/contexts/TutorialContext';
import { useI18n } from '@/src/hooks/useI18n';
import { fixed, space, sunrise, type, withAlpha } from '@/src/design/tokens';
import { feel } from '@/src/services/feelService';
import { today } from '@/src/utils/date';
import { AppText, useOverlayCovered } from '@/src/components/ui';
import { TOP_ROW_HEIGHT, TOP_ROW_OFFSET } from '@/src/components/ui/TopRow';
import { setSunriseUp, sunriseComes, windowOpen } from './stage';
import {
  DayDoneKind,
  DayDoneRecord,
  dayDoneVerdict,
  parseDayDoneRecord,
  SUNRISE_MS,
  SUNRISE_OVER_BY_MS,
  SUNRISE_STARTS_WITHIN_MS,
  SUNRISE_TIMELINE as T,
  SUNRISE_YIELD_MS,
  sunriseAt,
  sunriseGeometry,
  sunriseOpacity,
} from './dayDoneLogic';

const STORAGE_KEY = 'day_done_celebrated';
/** Asked for, it needs about so long for its first picture. */
const FIRST_PICTURE_MS = 100;
/** No caller asks for it further ahead; a clock set back meanwhile must not keep it away. */
const AHEAD_AT_MOST_MS = 1000;

let record: DayDoneRecord = {};
let loading: Promise<void> | null = null;
let host: {
  play: (kind: DayDoneKind, at: number) => Promise<boolean>;
  takeBack: (kind: DayDoneKind) => void;
} | null = null;

/** Read once per app run; a failed read only means the sunrise may play once more. */
function loadRecord(): Promise<void> {
  loading ??= AsyncStorage.getItem(STORAGE_KEY)
    .then(raw => {
      record = parseDayDoneRecord(raw);
    })
    .catch(() => {});
  return loading;
}

/**
 * The day was just finished by an action on the caller's screen. Once per day and kind.
 * `at` (Date.now()): the first picture comes then — what the tap has set off there, a ring that
 * closes, a light that lands, is seen first. Resolves to true when the sunrise starts on the
 * screen, to false when none plays (Home's crystal turns to gold as it melts away).
 */
export async function celebrateDay(kind: DayDoneKind, at = 0): Promise<boolean> {
  const settled = sunriseComes();
  try {
    await loadRecord();
    return (await host?.play(kind, at)) ?? false;
  } finally {
    settled();
  }
}

/**
 * The day is not finished any more (a check taken back): a sunrise on its way does not come,
 * one that is up melts away.
 */
export function dayTakenBack(kind: DayDoneKind): void {
  host?.takeBack(kind);
}

export function DayDoneSunriseLayer() {
  const { state: tutorial } = useTutorial();
  const covered = useOverlayCovered();
  const [playing, setPlaying] = useState<{
    id: number;
    kind: DayDoneKind;
    started: () => void;
  } | null>(null);
  const [yielding, setYielding] = useState(false);
  const nextId = useRef(1);
  const up = useRef(playing);
  up.current = playing;

  const onboarding = useRef(tutorial.isActive);
  onboarding.current = tutorial.isActive;

  useEffect(() => {
    void loadRecord();
    /** On their way here; false = called off. */
    const due = new Map<DayDoneKind, (plays: boolean) => void>();
    const itsTime = (kind: DayDoneKind, ms: number): Promise<boolean> => {
      due.get(kind)?.(false);
      if (ms <= 0) return Promise.resolve(true);
      return new Promise(resolve => {
        const end = (plays: boolean) => {
          clearTimeout(id);
          due.delete(kind);
          resolve(plays);
        };
        const id = setTimeout(() => end(true), Math.min(ms, AHEAD_AT_MOST_MS));
        due.set(kind, end);
      });
    };
    const verdictOf = (kind: DayDoneKind) =>
      dayDoneVerdict({
        record,
        kind,
        today: today(),
        onboarding: onboarding.current,
        windowOpen: windowOpen.get(),
      });
    const play = async (kind: DayDoneKind, at: number): Promise<boolean> => {
      // Known at once: nobody waits for a sunrise that will not come.
      if (verdictOf(kind) === 'ignore') return false;
      if (!(await itsTime(kind, at - FIRST_PICTURE_MS - Date.now()))) return false;
      const verdict = verdictOf(kind);
      if (verdict === 'ignore') return false;
      record = { ...record, [kind]: today() };
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(record)).catch(() => {});
      if (verdict !== 'play') return false;
      setYielding(false);
      return new Promise(resolve => {
        const started = () => resolve(true);
        setPlaying({
          id: nextId.current++,
          kind,
          started: () => {
            // With the first picture, not before it: the sound led a busy canvas.
            feel('dayDone');
            started();
          },
        });
        setTimeout(started, SUNRISE_STARTS_WITHIN_MS);
      });
    };
    const mine = {
      play,
      takeBack: (kind: DayDoneKind) => {
        due.get(kind)?.(false);
        if (up.current?.kind === kind) setYielding(true);
      },
    };
    host = mine;
    return () => {
      if (host === mine) host = null;
    };
  }, []);

  // A sheet opened while the sun is up. One still closing when the scene starts (the
  // journal's composer) is not one: only a new cover counts.
  const wasCovered = useRef(covered);
  useEffect(() => {
    const opened = covered && !wasCovered.current;
    wasCovered.current = covered;
    if (playing && opened) setYielding(true);
  }, [playing, covered]);

  const gone = useCallback(
    (id: number) => setPlaying(prev => (prev?.id === id ? null : prev)),
    []
  );

  // Whatever waits for the sun to melt away may go on then — also when the scene was never
  // drawn: its clock would not start, and it would never end.
  const onScreen = playing?.id ?? null;
  useEffect(() => {
    setSunriseUp(onScreen !== null);
    if (onScreen === null) return undefined;
    const id = setTimeout(() => gone(onScreen), SUNRISE_OVER_BY_MS);
    return () => clearTimeout(id);
  }, [onScreen, gone]);

  if (!playing) return null;
  return (
    <Sunrise
      key={playing.id}
      id={playing.id}
      kind={playing.kind}
      yielding={yielding}
      onStart={playing.started}
      onGone={gone}
    />
  );
}

/** Fixed, so nothing jumps on a re-render: x as a share of the width, the rest in points. */
const MOTES = [
  { x: 0.16, up: 26, drift: 34, r: 2, delay: 0 },
  { x: 0.29, up: 58, drift: 26, r: 1.6, delay: 180 },
  { x: 0.37, up: 14, drift: 46, r: 2.6, delay: 60 },
  { x: 0.63, up: 22, drift: 42, r: 2.2, delay: 220 },
  { x: 0.72, up: 60, drift: 24, r: 1.6, delay: 40 },
  { x: 0.81, up: 18, drift: 36, r: 2.8, delay: 140 },
  { x: 0.9, up: 44, drift: 30, r: 1.8, delay: 260 },
] as const;

const RAYS = 14;
const SKY_SETTLE = 36;

function rayPath(inner: number, outer: number) {
  const path = Skia.Path.Make();
  for (let k = 0; k < RAYS; k++) {
    const a = (k / RAYS) * Math.PI * 2;
    // Long and short in turn: a hand-drawn sun, not a gear.
    const reach = k % 2 === 0 ? outer : outer * 0.78;
    path.moveTo(Math.cos(a - 0.07) * inner, Math.sin(a - 0.07) * inner);
    path.lineTo(Math.cos(a) * reach, Math.sin(a) * reach);
    path.lineTo(Math.cos(a + 0.07) * inner, Math.sin(a + 0.07) * inner);
    path.close();
  }
  return path;
}

function Sunrise({
  id,
  kind,
  yielding,
  onStart,
  onGone,
}: {
  id: number;
  kind: DayDoneKind;
  yielding: boolean;
  onStart: () => void;
  onGone: (id: number) => void;
}) {
  const { mode } = useDesign();
  const { t } = useI18n();
  const { width, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const still = useReducedMotion();
  const colors = sunrise[mode];
  const text = t(kind === 'habits' ? 'home.sunrise.habits' : 'home.sunrise.journal');

  const g = useMemo(
    () =>
      sunriseGeometry({
        width,
        rowBottom: insets.top + TOP_ROW_OFFSET + TOP_ROW_HEIGHT,
        lineHeight: type.title.lineHeight * Math.min(fontScale, type.title.maxScale),
      }),
    [width, insets.top, fontScale]
  );

  // ReduceMotion.Never: otherwise the clock jumps to its end and nothing is ever
  // seen; the still variant is drawn below instead.
  const ms = useSharedValue(0);
  const leave = useSharedValue(0);
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(text);
    // One mount = one sunrise.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const begin = useCallback(() => {
    onStart();
    ms.value = withTiming(
      SUNRISE_MS,
      { duration: SUNRISE_MS, easing: Easing.linear, reduceMotion: ReduceMotion.Never },
      finished => {
        if (finished) scheduleOnRN(onGone, id);
      }
    );
  }, [ms, onStart, onGone, id]);
  useEffect(() => {
    if (!yielding) return;
    leave.value = withTiming(
      1,
      { duration: SUNRISE_YIELD_MS, reduceMotion: ReduceMotion.Never },
      finished => {
        if (finished) scheduleOnRN(onGone, id);
      }
    );
  }, [yielding, leave, onGone, id]);

  const cx = width / 2;
  const { above, below, line, rays } = useMemo(() => {
    const left = g.horizon + g.sag;
    const arc = () => {
      const p = Skia.Path.Make();
      p.moveTo(0, left);
      p.quadTo(cx, g.horizon - g.sag, width, left);
      return p;
    };
    const up = arc();
    up.lineTo(width, 0);
    up.lineTo(0, 0);
    up.close();
    const down = arc();
    down.lineTo(width, g.height);
    down.lineTo(0, g.height);
    down.close();
    return { above: up, below: down, line: arc(), rays: rayPath(g.sunR * 1.3, g.sunR * 3.2) };
  }, [g, cx, width]);

  const spread = useDerivedValue(() => (still ? 1 : sunriseAt(ms.value, T.spread)));
  const up = useDerivedValue(() => (still ? 1 : sunriseAt(ms.value, T.sun)));
  const shine = useDerivedValue(() => (still ? 1 : sunriseAt(ms.value, T.rays)));
  // The sky lights up where it is and settles a little: slid in from above, its lower
  // edge crossed the page like a blind.
  const skyMove = useDerivedValue(() => [{ translateY: -(1 - spread.value) * SKY_SETTLE }]);
  const sunMove = useDerivedValue(() => [
    { translateX: cx },
    // From just under the horizon to its place above it.
    { translateY: g.horizon + g.sunR + 6 - (g.sunR + 6 + g.sunLift) * up.value },
  ]);
  const raysTurn = useDerivedValue(() => [
    { rotate: still ? 0 : (ms.value / SUNRISE_MS) * 0.35 },
    { scale: 0.7 + 0.3 * shine.value },
  ]);
  const half = useDerivedValue(() => (still ? 0.5 : 0.5 * sunriseAt(ms.value, T.horizon)));
  const lineStart = useDerivedValue(() => 0.5 - half.value);
  const lineEnd = useDerivedValue(() => 0.5 + half.value);

  const layerStyle = useAnimatedStyle(() => ({
    opacity:
      sunriseOpacity(ms.value, T.appear[1], T.melt[0], T.melt[1]) * (1 - leave.value),
  }));
  const textStyle = useAnimatedStyle(() => {
    const p = still ? 1 : sunriseAt(ms.value, T.text);
    return { opacity: p, transform: [{ translateY: (1 - p) * 10 }] };
  });

  const glowR = g.sunR * 4.4;
  const landSolid = (g.textBottom + 6 - g.horizon) / (g.height - g.horizon);

  return (
    <Animated.View
      pointerEvents="none"
      // Announced once on mount; a passing picture is nothing to swipe to.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.layer, { height: g.height }, layerStyle]}
    >
      <Canvas style={StyleSheet.absoluteFill}>
        <Group clip={above}>
          <Group transform={skyMove} opacity={spread}>
            <Rect x={0} y={0} width={width} height={g.horizon + g.sag + SKY_SETTLE}>
              <LinearGradient
                start={vec(0, 0)}
                end={vec(0, g.horizon + g.sag)}
                colors={[...colors.sky]}
                positions={[0, 0.45, 0.78, 1]}
              />
            </Rect>
          </Group>
          <Group transform={sunMove}>
            <Circle cx={0} cy={0} r={glowR} opacity={up}>
              <RadialGradient
                c={vec(0, 0)}
                r={glowR}
                colors={[withAlpha(colors.glow, 0.85), withAlpha(colors.glow, 0)]}
              />
            </Circle>
            <Group transform={raysTurn} opacity={shine}>
              <Path path={rays}>
                <RadialGradient
                  c={vec(0, 0)}
                  r={g.sunR * 3.2}
                  colors={[withAlpha(colors.ray, 0.7), withAlpha(colors.ray, 0)]}
                  positions={[0.35, 1]}
                />
              </Path>
            </Group>
            <Circle cx={0} cy={0} r={g.sunR}>
              <RadialGradient
                c={vec(0, -g.sunR * 0.25)}
                r={g.sunR * 1.3}
                colors={[fixed.gold[0], colors.sun]}
              />
            </Circle>
          </Group>
          {MOTES.map(mote => (
            <Mote
              key={mote.x}
              mote={mote}
              ms={ms}
              still={still}
              width={width}
              horizon={g.horizon}
              color={colors.mote}
            />
          ))}
        </Group>
        <Path path={below}>
          <LinearGradient
            start={vec(0, g.horizon)}
            end={vec(0, g.height)}
            colors={[
              withAlpha(colors.land, 0.97),
              withAlpha(colors.land, 0.94),
              withAlpha(colors.land, 0),
            ]}
            positions={[0, landSolid, 1]}
          />
        </Path>
        <Path
          path={line}
          style="stroke"
          strokeWidth={1.5}
          strokeCap="round"
          start={lineStart}
          end={lineEnd}
        >
          <LinearGradient
            start={vec(0, 0)}
            end={vec(width, 0)}
            colors={[
              withAlpha(colors.ray, 0),
              withAlpha(colors.ray, 0.95),
              withAlpha(colors.ray, 0),
            ]}
          />
        </Path>
        <Ready onReady={begin} />
      </Canvas>
      <Animated.View style={[styles.text, { top: g.textTop }, textStyle]}>
        <AppText variant="title" fit style={styles.center}>
          {text}
        </AppText>
      </Animated.View>
    </Animated.View>
  );
}

/**
 * Stands last inside the canvas, so its effect runs when the picture is really there. The
 * canvas gets its content on the JS thread, and that is busiest right after the last check:
 * a clock started outside ran away and the line of text stood over the page without a sky.
 */
function Ready({ onReady }: { onReady: () => void }) {
  useEffect(onReady, [onReady]);
  return null;
}

function Mote({
  mote,
  ms,
  still,
  width,
  horizon,
  color,
}: {
  mote: (typeof MOTES)[number];
  ms: SharedValue<number>;
  still: boolean;
  width: number;
  horizon: number;
  color: string;
}) {
  const p = useDerivedValue(() =>
    still
      ? 0.5
      : Math.min(1, Math.max(0, (ms.value - T.motes[0] - mote.delay) / (T.motes[1] - T.motes[0])))
  );
  const cx = useDerivedValue(() => width * mote.x + Math.sin(p.value * Math.PI * 1.5) * 6);
  const cy = useDerivedValue(() => horizon - mote.up - mote.drift * p.value);
  const opacity = useDerivedValue(() => 0.85 * Math.sin(p.value * Math.PI));
  return <Circle cx={cx} cy={cy} r={mote.r} color={color} opacity={opacity} />;
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  text: {
    position: 'absolute',
    left: space.xl,
    right: space.xl,
  },
  center: {
    textAlign: 'center',
  },
});
