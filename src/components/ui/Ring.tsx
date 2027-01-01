/**
 * Ring — a progress circle with the percentage rolling in its middle (moved from
 * the Design Lab's GoalDetailConcept in migration E2).
 * The arc fills on the UI thread (Skia path `end`), the number rolls with
 * tabular figures. Reduce motion: the fill jumps to its end (Reanimated default).
 * The first fill waits for the page to stand; a change after it (a goal's log) answers at
 * once and as fast as the bar on a goal's card — the window "Goal reached" opens when it is
 * full (BAR_FIRST_MS, technical-guides:Goals.md).
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Easing,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { Canvas, Circle, Path, Skia } from '@shopify/react-native-skia';
import { percentOf } from '@/src/utils/goalCalculations';
import { useDesign } from '@/src/contexts/ThemeContext';
import { AppText } from './primitives';
import { RollingNumber } from './RollingNumber';

const RING = 112;
const STROKE = 11;
const FIRST_DELAY = 200;
const FIRST_MS = 900;
/** An empty ring waits this long for its number; from then on it is a goal at zero. */
const LOADING_MS = 1000;
export const RING_CHANGE_MS = 700;

export function Ring({ fraction, color }: { fraction: number; color: string }) {
  const { c } = useDesign();
  const end = useSharedValue(0);
  const filled = useRef(false);
  const [openedAt] = useState(Date.now);
  useEffect(() => {
    // An empty ring has not shown its fill yet: its number may still be loading.
    const first = !filled.current && Date.now() - openedAt < LOADING_MS;
    if (fraction > 0) filled.current = true;
    const fill = withTiming(Math.min(1, fraction), {
      duration: first ? FIRST_MS : RING_CHANGE_MS,
      easing: Easing.out(Easing.cubic),
    });
    end.value = first ? withDelay(FIRST_DELAY, fill) : fill;
  }, [fraction, end, openedAt]);
  const arc = useMemo(() => {
    const p = Skia.Path.Make();
    const inset = STROKE / 2 + 1;
    p.addArc(
      Skia.XYWHRect(inset, inset, RING - inset * 2, RING - inset * 2),
      -90,
      359.9
    );
    return p;
  }, []);
  return (
    <View style={{ width: RING, height: RING }}>
      <Canvas style={{ width: RING, height: RING }} pointerEvents="none">
        <Circle
          cx={RING / 2}
          cy={RING / 2}
          r={RING / 2 - STROKE / 2 - 1}
          style="stroke"
          strokeWidth={STROKE}
          color={c.track}
        />
        <Path
          path={arc}
          style="stroke"
          strokeWidth={STROKE}
          strokeCap="round"
          color={color}
          start={0}
          end={end}
        />
      </Canvas>
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <RollingNumber
          text={`${percentOf(fraction)}`}
          variant="numberMd"
          align="center"
        />
        <AppText variant="caption" tone="muted" style={styles.percent}>
          %
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  percent: {
    // Close to the number, yet out of reach of its rolling digits.
    marginTop: -2,
  },
});
