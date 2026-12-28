/**
 * One chapter of the road: its small crystal over its part of the way. The same six stand on
 * the levels page (JourneyHero) and in the window of a new chapter (ChapterWindow), so the
 * user meets one road, not two. Its blue is that of the day's arc: what is behind the user.
 */
import React, { memo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useDesign } from '@/src/contexts/ThemeContext';
import { radius, space } from '@/src/design/tokens';
import { LevelCrystal } from '@/src/components/ui/Crystal';
import {
  chapterState,
  LevelTier,
  tierFill,
} from '@/src/services/levels/levelsJourney';

/** A chapter that has just begun has one level of ten or twenty: a sliver nobody would see. */
const LEAST = 0.12;

export const RoadPart = memo(function RoadPart({
  part,
  level,
  size,
  asleep = false,
}: {
  part: LevelTier;
  level: number;
  /** The crystal over the way; 0 = the way alone. */
  size: number;
  /** The chapter has just begun and is not lit yet; it lights up when this turns false. */
  asleep?: boolean;
}) {
  const { c } = useDesign();
  // Only one that starts asleep needs both pictures.
  const [wakes] = useState(asleep);
  const fill = tierFill(part, level);
  return (
    <>
      {size > 0 && (
        <View style={styles.gem}>
          {wakes && <LevelCrystal level={part.to} size={size} unlit />}
          {wakes ? (
            !asleep && (
              <Animated.View entering={FadeIn.duration(320)} style={styles.over}>
                <LevelCrystal level={part.to} size={size} />
              </Animated.View>
            )
          ) : (
            <LevelCrystal
              level={part.to}
              size={size}
              unlit={chapterState(part, level) === 'ahead'}
            />
          )}
        </View>
      )}
      <View style={[styles.way, { backgroundColor: c.track }]}>
        <LinearGradient
          colors={c.arcGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[
            styles.done,
            { width: `${(fill > 0 ? Math.max(LEAST, fill) : 0) * 100}%` },
          ]}
        />
      </View>
    </>
  );
});

const styles = StyleSheet.create({
  gem: { alignItems: 'center', marginBottom: space.sm },
  over: { position: 'absolute' },
  way: {
    height: 6,
    alignSelf: 'stretch',
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  done: { height: '100%', borderRadius: radius.pill },
});
