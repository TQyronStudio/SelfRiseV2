/**
 * Home: today's habits as one row of tiles, right under the crystal they light up
 * (premium-design-plan.md 11.6b; rules in technical-guides:Home.md, rule 8).
 *
 * Only the habits PLANNED today — the same list and the same "done" the hero's "x/y"
 * counts and the Habits tab's Today card show (splitHabits / doneToday in
 * habitListLogic.ts). Habits off today's plan are not here: a check outside the plan is a
 * bonus or a make-up, and that choice lives on the Habits tab, where its rules are shown.
 *
 * - The whole tile is the check. The XP layer flies the gain from its circle
 *   (registerXpOrigin, E7) — the number is the one storage credited, never a constant here.
 * - A finished tile stays green and leaves for the end of the row, but only a moment after
 *   the last tap and after its "+25 XP" has flown from it (habitStripLogic.ts). What changed
 *   elsewhere is simply in its place, and so is everything when one comes back to the tab.
 * - Tiles stand by `translateX` on React Native's own driver: a tick brings renders with it,
 *   and on iOS a render landing inside a Reanimated animation shows an older frame. At the
 *   end React Native writes the place into its own tree, so a press finds the tile there —
 *   that is why even a move without a motion is an animation (of no length), not `setValue`.
 *   A tab left meanwhile is frozen and takes no such writing: the places are set on return.
 * - Tiles of a new size are new tiles, made where they belong. iOS puts a view whose size
 *   changes back to the place React last knew, and the end of a move started in the same
 *   moment is then never written: the tiles stayed in their old places (2026-12-25).
 * - With a screen reader nothing moves: a tile would take the reader's cursor with it. The
 *   tiles are then written in the order they stand in: Android reads them as written, not by
 *   their `translateX` (seen in the emulator 2026-12-25).
 */
import React, { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated as RNAnimated,
  Easing,
  GestureResponderEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useDesign } from '@/src/contexts/ThemeContext';
import { getHabitIonicon } from '@/src/constants/habitIcons';
import { fixed, fonts, motion, radius, space, type, withAlpha } from '@/src/design/tokens';
import { feel } from '@/src/services/feelService';
import { registerXpOrigin } from '@/src/services/xpDisplay/xpOriginRegistry';
import { HabitColor, HabitIcon } from '@/src/types/common';
import { addAppEventListener } from '@/src/utils/appEvents';
import { getContentWidth } from '@/src/utils/layout';
import { AppText, PressableScale } from '@/src/components/ui';
import type { Point } from './habitLights';
import {
  CIRCLE,
  Held,
  hold,
  NAME_GAP,
  needsRewind,
  NOTHING_HELD,
  settleIn,
  stripLayout,
  stripOrder,
  TILE_PAD,
} from './habitStripLogic';

/** The row moves up into a finished tile's place. */
const GLIDE_MS = 340;
/** The finished tile itself: gone, and back at the end of the row. */
const LEAVE_MS = 140;
const ARRIVE_MS = 220;
/** A finger that only starts a scroll does not press the tile in. */
const PRESS_DELAY = 60;
/** How far a tile's shadow reaches out of it: a scroll view clips at its edge. */
const SHADOW_ABOVE = space.xs;
const SHADOW_BELOW = space.xl;
const RING = 2.5;
/** Home's side padding; the row runs over it, to the edges of the screen. */
export const PAGE_PADDING = space.xl;

export interface TodayHabit {
  id: string;
  name: string;
  icon: HabitIcon;
  color: HabitColor;
  done: boolean;
}

interface HabitStripProps {
  /** In the user's order; at least one. */
  habits: readonly TodayHabit[];
  /** A tile was tapped and should be `done`. `from`: the middle of its circle in the window. */
  onToggle: (habit: { id: string; color: HabitColor }, done: boolean, from: Point | null) => void;
  /** Its last check is still being written: a tap would be refused, so it must not look taken. */
  isBusy: (id: string) => boolean;
}

/** Where a tile stands. Made once per habit, so moving renders no tile. */
interface Place {
  x: RNAnimated.Value;
  /** 0 = away, for the moment it takes to change its place. */
  shown: RNAnimated.Value;
}

export const HabitStrip = memo(function HabitStrip({ habits, onToggle, isBusy }: HabitStripProps) {
  const still = useReducedMotion();
  const { width: windowWidth, fontScale } = useWindowDimensions();
  const column = getContentWidth(windowWidth) - PAGE_PADDING * 2;
  const lead = (windowWidth - column) / 2;
  const { tile, step, height, wide, length } = stripLayout({
    count: habits.length,
    column,
    room: windowWidth - lead,
    textScale: Math.min(fontScale, type.caption.maxScale),
  });

  const [held, setHeld] = useState<Held>(NOTHING_HELD);
  const order = useMemo(() => stripOrder(habits, held), [habits, held]);

  /** The size of the tiles, and their places for it. */
  const size = `${step}×${height}`;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const places = useMemo(() => new Map<string, Place>(), [size]);
  const placeOf = (id: string): Place => {
    let place = places.get(id);
    if (!place) {
      place = {
        x: new RNAnimated.Value(order.indexOf(id) * step),
        shown: new RNAnimated.Value(1),
      };
      places.set(id, place);
    }
    return place;
  };

  const scroller = useRef<ScrollView>(null);
  /** What happened last. Refs: a scroll renders nothing. */
  const last = useRef({
    /** A tap the screen does not show yet. */
    tapped: false,
    tappedAt: 0,
    movedAt: 0,
    paidAt: 0,
    dragging: false,
    scrolled: 0,
  }).current;
  /** The fingers that came down on the row; others on the screen are not its business. */
  const fingers = useRef(new Set<string>()).current;
  /** Tiles whose XP is still to come: it pops above the tile, so the tile stays under it. */
  const owed = useRef(new Set<string>()).current;
  useEffect(() => {
    const listener = addAppEventListener('xpGained', event => {
      if (event?.sourceId && owed.delete(event.sourceId)) last.paidAt = Date.now();
    });
    return () => listener.remove();
  }, [last, owed]);
  const reader = useScreenReader();

  // --- The tab was left ----------------------------------------------------------------
  // Off the screen React undoes the layout effects and runs them again on return.
  const away = useRef(false);
  useLayoutEffect(
    () => () => {
      away.current = true;
    },
    []
  );
  const rewind = (animated: boolean) => {
    const open = habits.filter(h => !h.done).length;
    if (!needsRewind({ open, lead, tile, scrolled: last.scrolled })) return;
    if (!animated) last.scrolled = 0;
    scroller.current?.scrollTo({ x: 0, animated });
  };

  // --- To their places ---------------------------------------------------------------
  /** The tiles that change sides now; null = whatever moves was changed elsewhere. */
  const crossing = useRef<ReadonlySet<string> | null>(null);
  const placed = useRef({ order, places });
  const running = useRef<RNAnimated.CompositeAnimation | null>(null);
  useLayoutEffect(() => {
    const before = placed.current;
    const back = away.current;
    const across = back ? null : crossing.current;
    placed.current = { order, places };
    crossing.current = null;
    away.current = false;
    if (back) {
      rewind(false);
      if (held.size > 0) {
        // Their moment has passed: this comes once more with the order they end in.
        owed.clear();
        setHeld(NOTHING_HELD);
      }
    }
    places.forEach((_, id) => {
      if (!order.includes(id)) places.delete(id);
    });
    if (before.places !== places) {
      running.current?.stop();
      return;
    }

    const moving = order.filter((id, slot) => {
      const was = before.order.indexOf(id);
      return was !== -1 && was !== slot;
    });
    // A move that ended off the screen was never written: then every tile is put in its place.
    if (moving.length === 0 && !back) return;
    // A tile caught on its way must not stay away.
    running.current?.stop();
    const go = (value: RNAnimated.Value, toValue: number, duration: number) =>
      RNAnimated.timing(value, {
        toValue,
        duration,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      });
    const moves = order.map((id, slot) => {
      const { x, shown } = placeOf(id);
      const there = slot * step;
      if (!across || !moving.includes(id)) return RNAnimated.parallel([go(x, there, 0), go(shown, 1, 0)]);
      if (still || across.has(id)) {
        return RNAnimated.sequence([go(shown, 0, LEAVE_MS), go(x, there, 0), go(shown, 1, ARRIVE_MS)]);
      }
      return RNAnimated.parallel([go(x, there, GLIDE_MS), go(shown, 1, 0)]);
    });
    running.current = RNAnimated.parallel(moves);
    running.current.start();
    // The rest is read, not followed: only a new order (or a return) moves a tile.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, places]);
  useEffect(() => () => running.current?.stop(), []);

  // A row that got shorter: Android leaves it scrolled past its end.
  const furthest = Math.max(0, length - column);
  useLayoutEffect(() => {
    if (last.scrolled <= furthest) return;
    last.scrolled = furthest;
    scroller.current?.scrollTo({ x: furthest, animated: false });
  }, [furthest, last]);

  // --- When ----------------------------------------------------------------------------
  useEffect(() => {
    // Counted from the moment the tick can be seen: a busy phone shows it later than it was made.
    if (last.tapped) {
      last.tapped = false;
      last.tappedAt = Date.now();
    }
    // The day is finished: everything is green and stays where it is.
    if (held.size === 0 || habits.every(h => h.done)) return undefined;
    let timer: ReturnType<typeof setTimeout>;
    const left = () =>
      settleIn({
        now: Date.now(),
        ...last,
        touching: fingers.size > 0 || last.dragging,
        owed: owed.size > 0,
      });
    const settle = () => {
      const next = stripOrder(habits, NOTHING_HELD);
      if (next.some((id, slot) => id !== order[slot])) {
        crossing.current = new Set(
          habits.filter(h => held.has(h.id) && held.get(h.id) !== h.done).map(h => h.id)
        );
      }
      setHeld(NOTHING_HELD);
      // Also when every tile stands right already: what is left may be out of view.
      rewind(!still);
      owed.clear();
    };
    const wait = () => {
      // Off the screen there is nobody to show it to: the return puts everything in place.
      if (reader || away.current) return;
      const ms = left();
      if (ms > 0) timer = setTimeout(wait, ms);
      else settle();
    };
    timer = setTimeout(wait, left());
    return () => clearTimeout(timer);
    // `rewind` is made of what is listed here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [held, habits, order, lead, tile, still, last, owed, fingers, reader]);

  // --- The finger ------------------------------------------------------------------------
  const tap = useCallback(
    (habit: { id: string; color: HabitColor }, wasDone: boolean, from: Point | null) => {
      last.tapped = true;
      last.tappedAt = Date.now();
      owed.add(habit.id);
      setHeld(now => hold(now, habit.id, wasDone));
      onToggle(habit, !wasDone, from);
    },
    [last, owed, onToggle]
  );
  const touched = ({ nativeEvent }: GestureResponderEvent) => {
    const { changedTouches, touches } = nativeEvent;
    // The first finger after none: whatever the system took away unfinished is over.
    if (touches.length === changedTouches.length) {
      fingers.clear();
      last.dragging = false;
    }
    // Fingers that land together come in one event, wherever they are; iOS says which are here.
    const { targetTouches } = nativeEvent as { targetTouches?: { identifier: string }[] };
    changedTouches
      .filter(({ identifier }) => !targetTouches || targetTouches.some(t => t.identifier === identifier))
      .forEach(finger => fingers.add(finger.identifier));
  };
  const lifted = (e: GestureResponderEvent) => {
    e.nativeEvent.changedTouches.forEach(finger => fingers.delete(finger.identifier));
  };
  const scrolled = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    last.movedAt = Date.now();
    last.scrolled = e.nativeEvent.contentOffset.x;
  };
  // Android takes the touch away as the row starts to move: from then on this is the finger.
  const drags = (on: boolean) => () => {
    last.dragging = on;
    last.movedAt = Date.now();
  };

  return (
    <ScrollView
      ref={scroller}
      horizontal
      showsHorizontalScrollIndicator={false}
      // A tap on the status bar is for the page: with two such views iOS scrolls neither.
      scrollsToTop={false}
      // All of them fit: the row stands still under a finger.
      scrollEnabled={length > column + 1}
      // It always stops with a whole tile at the start and a piece of another at the end.
      snapToInterval={step}
      decelerationRate="fast"
      scrollEventThrottle={32}
      onScroll={scrolled}
      onTouchStart={touched}
      onTouchEnd={lifted}
      onTouchCancel={lifted}
      onScrollBeginDrag={drags(true)}
      onScrollEndDrag={drags(false)}
      // The card around it has taken the page's padding back already (HomePage).
      style={[styles.row, { marginHorizontal: PAGE_PADDING - lead }]}
      contentContainerStyle={{
        width: Math.max(windowWidth, length + lead * 2),
        height: height + SHADOW_ABOVE + SHADOW_BELOW,
      }}
    >
      {(reader ? [...habits].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)) : habits).map(habit => (
        <HabitTile
          key={`${habit.id} ${size}`}
          {...habit}
          place={placeOf(habit.id)}
          left={lead}
          width={tile}
          height={height}
          wide={wide}
          isBusy={isBusy}
          onTap={tap}
        />
      ))}
    </ScrollView>
  );
});

function useScreenReader(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let here = true;
    const set = (enabled: boolean) => {
      if (here) setOn(enabled);
    };
    void AccessibilityInfo.isScreenReaderEnabled().then(set);
    const listener = AccessibilityInfo.addEventListener('screenReaderChanged', set);
    return () => {
      here = false;
      listener.remove();
    };
  }, []);
  return on;
}

interface HabitTileProps extends TodayHabit {
  place: Place;
  left: number;
  width: number;
  height: number;
  wide: boolean;
  isBusy: (id: string) => boolean;
  onTap: (habit: { id: string; color: HabitColor }, wasDone: boolean, from: Point | null) => void;
}

/** Re-renders only when its own habit changed. */
const HabitTile = memo(function HabitTile({
  id,
  name,
  icon,
  color,
  done,
  place,
  left,
  width,
  height,
  wide,
  isBusy,
  onTap,
}: HabitTileProps) {
  const { c } = useDesign();
  const still = useReducedMotion();
  const circle = useRef<View>(null);
  const tint = c.habit[color];

  /** 0 = to do, 1 = done. */
  const lit = useRef(new RNAnimated.Value(done ? 1 : 0)).current;
  const was = useRef(done);
  useEffect(() => {
    if (was.current === done) return;
    was.current = done;
    // In with a bounce, out without one (as CheckButton).
    RNAnimated.spring(lit, {
      toValue: done ? 1 : 0,
      ...motion.checkSpring,
      overshootClamping: !done || still,
      useNativeDriver: true,
    }).start();
  }, [done, lit, still]);

  const look = useMemo(() => {
    const between = (from: number, to: number) =>
      lit.interpolate({ inputRange: [0, 1], outputRange: [from, to], extrapolate: 'clamp' });
    const grow = (from: number) =>
      still ? 1 : lit.interpolate({ inputRange: [0, 1], outputRange: [from, 1] });
    return {
      warmth: { opacity: between(0, 1) },
      icon: { opacity: between(1, 0) },
      fill: { opacity: between(0, 1), transform: [{ scale: grow(0.4) }] },
      tick: { opacity: between(0, 1), transform: [{ scale: grow(0) }] },
      name: { opacity: between(1, 0.72) },
    };
  }, [lit, still]);
  const standing = useMemo(
    () => ({
      opacity: place.shown,
      transform: [
        { translateX: place.x },
        { scale: still ? 1 : place.shown.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) },
      ],
    }),
    [place, still]
  );

  const press = () => {
    if (isBusy(id)) return;
    feel(done ? 'uncheck' : 'check');
    const at: { point: Point | null } = { point: null };
    circle.current?.measureInWindow((x, y, w, h) => {
      at.point = { x: x + w / 2, y: y + h / 2 };
      // Where the sparks start; the gain itself arrives once storage wrote it.
      registerXpOrigin({ source: 'habit', sourceId: id }, at.point);
    });
    onTap({ id, color }, done, at.point);
  };

  return (
    <RNAnimated.View style={[styles.place, { left, width, height }, standing]}>
      <PressableScale
        feel={null}
        pressScale={0.95}
        pressDelay={PRESS_DELAY}
        onPress={press}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={name}
        style={[
          styles.tile,
          wide ? styles.wide : styles.tall,
          { width, height, backgroundColor: c.surface, borderColor: c.border, boxShadow: c.shadowTile },
        ]}
      >
        <RNAnimated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, styles.warmth, { backgroundColor: c.successSoft }, look.warmth]}
        />
        <View
          ref={circle}
          collapsable={false}
          style={[
            styles.circle,
            { borderColor: withAlpha(tint, 0.42), backgroundColor: withAlpha(tint, 0.1) },
          ]}
        >
          <RNAnimated.View style={look.icon}>
            <Ionicons name={getHabitIonicon(icon)} size={23} color={tint} />
          </RNAnimated.View>
          <RNAnimated.View style={[styles.fill, { backgroundColor: c.success }, look.fill]} />
          <RNAnimated.View style={[styles.tick, look.tick]}>
            <Ionicons name="checkmark" size={27} color={fixed.white} />
          </RNAnimated.View>
        </View>
        <RNAnimated.View style={[wide ? styles.beside : styles.below, look.name]}>
          <AppText
            variant={wide ? 'label' : 'caption'}
            numberOfLines={2}
            wordFit
            style={wide ? styles.nameBeside : styles.nameBelow}
          >
            {name}
          </AppText>
        </RNAnimated.View>
      </PressableScale>
    </RNAnimated.View>
  );
});

const styles = StyleSheet.create({
  row: {
    marginTop: space.lg - SHADOW_ABOVE,
    marginBottom: -SHADOW_BELOW,
  },
  place: {
    position: 'absolute',
    top: SHADOW_ABOVE,
  },
  tile: {
    alignItems: 'center',
    borderRadius: radius.md + 4,
    borderWidth: 1,
  },
  tall: {
    // The border is part of the tile's height.
    paddingTop: TILE_PAD - 1,
    paddingHorizontal: 5,
  },
  wide: {
    flexDirection: 'row',
    paddingHorizontal: TILE_PAD - 1,
  },
  warmth: {
    borderRadius: radius.md + 3,
  },
  circle: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    borderWidth: RING,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Over the ring too.
  fill: {
    position: 'absolute',
    top: -RING,
    left: -RING,
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
  },
  tick: {
    position: 'absolute',
  },
  below: {
    flex: 1,
    alignSelf: 'stretch',
    justifyContent: 'center',
    marginTop: NAME_GAP,
    marginBottom: TILE_PAD - 1,
  },
  beside: {
    flex: 1,
    marginLeft: space.md,
  },
  nameBelow: {
    fontFamily: fonts.semibold,
    textAlign: 'center',
  },
  nameBeside: {
    fontFamily: fonts.semibold,
  },
});
