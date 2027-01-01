/**
 * What a goal log did, said IN the goal's own card / detail (GoalLogNote from
 * useGoalActions) — not as a bar at the bottom of the screen: the eyes are on
 * the card that just moved (its number rolls, its bar fills, its sparks fly).
 *   - UndoRing: a round "↺" with a ring that drains for NOTE_MS. Tapping it takes
 *     the log back (the XP it returns leaves from here). The ring is only the
 *     picture — the note's time is kept by useGoalActions (it ends the note even
 *     when no ring is on screen).
 *   - GoalLogCaption: only the news the motion cannot say — a milestone reached
 *     (once the light is in its notch: its line is there from the start, so nothing
 *     moves then), or that this goal's XP return tomorrow.
 * The plain "+1 logged" is not written anywhere: the tapped button's check says
 * it (and VoiceOver hears the whole sentence, useGoalActions).
 */
import React, { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  ReduceMotion,
  useSharedValue,
  withTiming,
  ZoomOut,
} from 'react-native-reanimated';
import { Canvas, Circle, Path, Skia } from '@shopify/react-native-skia';
import { Ionicons } from '@expo/vector-icons';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';
import { space, withAlpha } from '@/src/design/tokens';
import { GoalLogNote, NOTE_MS } from '@/src/hooks/useGoalActions';
import { AppText, Arrive, PressableScale } from '@/src/components/ui';

const SIZE = 40;
const STROKE = 2.5;

/** The card opens for the caption and closes after it in this time (cardGlide in GoalCard). */
export const CARD_GLIDE_MS = 220;
/** By then its edge is past the caption's line on the way down, and reaches it on the way up. */
const EDGE_AT_LINE_MS = 120;

export function UndoRing({ note, color }: { note: GoalLogNote; color: string }) {
  const { c } = useDesign();
  const { t } = useI18n();
  const ref = useRef<View>(null);

  // Drains what is left of the note's time (a card mounted mid-note starts part-way).
  const left = useSharedValue(1);
  useEffect(() => {
    const remaining = Math.max(0, NOTE_MS - (Date.now() - note.shownAt));
    left.value = remaining / NOTE_MS;
    // The drain is information (how long Undo stays), not decoration: it runs
    // with reduce motion too.
    left.value = withTiming(0, {
      duration: remaining,
      easing: Easing.linear,
      reduceMotion: ReduceMotion.Never,
    });
  }, [note.key, note.shownAt, left]);

  const arc = useMemo(() => {
    const p = Skia.Path.Make();
    const inset = STROKE / 2 + 0.5;
    p.addArc(Skia.XYWHRect(inset, inset, SIZE - inset * 2, SIZE - inset * 2), -90, 359.9);
    return p;
  }, []);

  const press = () => {
    const node = ref.current;
    if (!node) return note.undo();
    node.measureInWindow((x, y, w, h) => note.undo({ x: x + w / 2, y: y + h / 2 }));
  };

  return (
    <Animated.View
      ref={ref}
      collapsable={false}
      exiting={ZoomOut.duration(160)}
      style={styles.ringWrap}
    >
      <Arrive from="nothing" duration={220}>
        <PressableScale
          onPress={press}
          pressScale={0.88}
          accessibilityLabel={t('goals.log.undo')}
          style={[styles.ring, { backgroundColor: withAlpha(color, 0.12) }]}
        >
          <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
            <Circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={SIZE / 2 - STROKE / 2 - 0.5}
              style="stroke"
              strokeWidth={STROKE}
              color={withAlpha(color, 0.25)}
            />
            <Path
              path={arc}
              style="stroke"
              strokeWidth={STROKE}
              strokeCap="round"
              color={color}
              start={0}
              end={left}
            />
          </Canvas>
          <Ionicons name="arrow-undo" size={17} color={c.text} />
        </PressableScale>
      </Arrive>
    </Animated.View>
  );
}

/** A milestone reached / "XP for this goal returns tomorrow" — null when neither. */
export function GoalLogCaption({ note }: { note: GoalLogNote }) {
  const { c } = useDesign();
  const { t } = useI18n();
  if (note.milestone === null && !note.noXp) return null;
  return (
    <Animated.View key={note.key} exiting={FadeOut.duration(EDGE_AT_LINE_MS)} style={styles.caption}>
      {note.milestone !== null && (
        <Animated.View
          entering={FadeIn.delay(Math.max(note.lightMs, EDGE_AT_LINE_MS)).duration(220)}
          style={styles.captionLine}
        >
          <Ionicons name="sparkles" size={14} color={c.reward} />
          <AppText variant="label" style={styles.captionText}>
            {t(`goals.log.milestone${note.milestone}`)}
          </AppText>
        </Animated.View>
      )}
      {note.noXp && (
        <Animated.View entering={FadeIn.delay(EDGE_AT_LINE_MS).duration(220)} style={styles.captionLine}>
          <Ionicons name="moon-outline" size={14} color={c.textMuted} />
          <AppText variant="caption" tone="muted" style={styles.captionText}>
            {t('goals.log.noXpLeft')}
          </AppText>
        </Animated.View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  ringWrap: {
    marginLeft: 'auto',
  },
  ring: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  caption: {
    marginTop: space.sm,
    gap: space.xs,
  },
  captionLine: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  captionText: {
    marginLeft: 6,
    flexShrink: 1,
  },
});
