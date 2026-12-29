/**
 * The medal — the one object of the Trophy Room (migration E19, from the Design
 * Lab's TrophyRoomConcept). Status by shape, not colour alone: unlocked = a
 * rarity ring around the full-colour emblem; locked = a flat disc, faded emblem,
 * a small lock; a hidden secret = "?" (its emblem would give it away).
 * Plain views — the wall draws dozens of them, nothing animates per medal. The one large
 * medal in its sheet lies in TiltMedal, which only adds light and movement to this drawing.
 */
import React from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useDesign } from '@/src/contexts/ThemeContext';
import { rarity as rarityLook } from '@/src/design/tokens';
import { CrystalRing, hasCrystalRing } from '@/src/components/ui/Crystal';
import { isHiddenTrophy, TrophyState } from '@/src/services/achievements/trophyRoom';

export const TrophyMedal = React.memo(function TrophyMedal({
  trophy,
  size,
  lift,
}: {
  trophy: TrophyState;
  size: number;
  /** In TiltMedal the emblem floats over the medal; on the wall it is a plain text. */
  lift?: AnimatedStyle<ViewStyle>;
}) {
  const { c } = useDesign();
  const emoji = Math.round(size * 0.46);
  if (!trophy.unlocked) {
    return (
      <View
        style={[styles.medal, { width: size, height: size, borderRadius: size / 2, backgroundColor: c.track }]}
      >
        {isHiddenTrophy(trophy) ? (
          <Ionicons name="help" size={emoji} color={c.textFaint} />
        ) : (
          <Text maxFontSizeMultiplier={1} style={{ fontSize: emoji, lineHeight: emoji + 6, opacity: 0.3 }}>
            {trophy.achievement.icon}
          </Text>
        )}
        <View style={[styles.lock, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Ionicons name="lock-closed" size={9} color={c.textMuted} />
        </View>
      </View>
    );
  }
  if (hasCrystalRing(trophy.rarity)) {
    // Epic and legendary stand in a cut-gem ring; common and rare keep the plain one.
    const face = size * 0.8;
    return (
      <View style={[styles.medal, { width: size, height: size }]}>
        <View
          style={[styles.medal, { width: face, height: face, borderRadius: face / 2, backgroundColor: c.surface }]}
        />
        <CrystalRing rarity={trophy.rarity} size={size} />
        <Emblem lift={lift} style={styles.fill}>
          <Text maxFontSizeMultiplier={1} style={[styles.emblem, { fontSize: emoji * 0.94, lineHeight: size }]}>
            {trophy.achievement.icon}
          </Text>
        </Emblem>
      </View>
    );
  }
  const inner = size - 7;
  return (
    <LinearGradient
      colors={rarityLook[trophy.rarity].ring}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={[styles.medal, { width: size, height: size, borderRadius: size / 2 }]}
    >
      <View
        style={[styles.medal, { width: inner, height: inner, borderRadius: inner / 2, backgroundColor: c.surface }]}
      >
        <Emblem lift={lift}>
          <Text maxFontSizeMultiplier={1} style={{ fontSize: emoji, lineHeight: emoji + 6 }}>
            {trophy.achievement.icon}
          </Text>
        </Emblem>
      </View>
    </LinearGradient>
  );
});

function Emblem({
  lift,
  style,
  children,
}: {
  lift: AnimatedStyle<ViewStyle> | undefined;
  style?: ViewStyle;
  children: React.ReactElement;
}) {
  return lift ? <Animated.View style={[style, lift]}>{children}</Animated.View> : children;
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFillObject },
  emblem: {
    ...StyleSheet.absoluteFillObject,
    textAlign: 'center',
  },
  medal: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  lock: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
