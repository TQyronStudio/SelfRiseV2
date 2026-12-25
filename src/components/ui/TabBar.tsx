/**
 * The tab bar of the new look (migration E3; from the Design Lab's BottomChrome):
 * the app's own icons (the icon font, one shape in both states), the open tab in
 * the app's blue with a gold core, the others muted, and a soft pill that glides
 * under the open tab.
 *
 * Wired into expo-router's <Tabs tabBar={…}>. Presses follow React Navigation's
 * contract: `tabPress` is always emitted (a screen may scroll to the top on a
 * second press), and only an unfocused tab navigates.
 *
 * The bar spans the full width; its icons sit in the content column on a tablet
 * (technical-guides:Large-Screens.md). It floats OVER the pages (premium design
 * 11.8): each page keeps the room itself (useTabPageInsets), the ad banner stands
 * right on top of the bar.
 *
 * iOS 26+: Liquid Glass with a veil of the bar's colour and the strongest ink, so
 * labels stay readable over anything. Elsewhere (older iOS, Android, Reduce
 * Transparency) the bar is opaque — the geometry is the same.
 */
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useDesign } from '@/src/contexts/ThemeContext';
import { fonts, radius, withAlpha } from '@/src/design/tokens';
import { contentColumn } from '@/src/utils/layout';
import { AppText, PressableScale } from './primitives';

/** The tab labels' cap of the system text size. */
const TAB_LABEL_MAX_SCALE = 1.3;
import { useGlassView } from './glass';
import { SignatureIcon } from './SignatureIcon';
import { GLASS_VEIL, pressTab, TAB_BAR_HEIGHT, tabIcon } from './tabBarLogic';

export { TAB_BAR_HEIGHT };
const PILL_WIDTH = 52;
const PILL_HEIGHT = 30;
/** The pill and the open tab's icon in it: both hang from the bar's top, whatever the text size. */
const PILL_TOP = 6;
const ICON_SIZE = 23;
const GLIDE = { damping: 18, stiffness: 220, mass: 0.8 };

export function TabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { c, mode } = useDesign();
  const Glass = useGlassView();
  const insets = useSafeAreaInsets();
  const tabWidth = useSharedValue(0);
  const indicatorX = useSharedValue(state.index);

  const idleIcon = Glass ? c.text : c.textFaint;

  // Follows the open tab from any source (a tap, a link, the tutorial).
  useEffect(() => {
    indicatorX.value = withSpring(state.index, GLIDE);
  }, [state.index, indicatorX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    // Hidden until measured, or it would flash at the left edge.
    opacity: tabWidth.value > 0 ? 1 : 0,
    transform: [
      {
        translateX:
          indicatorX.value * tabWidth.value + (tabWidth.value - PILL_WIDTH) / 2,
      },
    ],
  }));

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: Glass ? undefined : c.tabBar,
          borderTopColor: c.border,
          paddingBottom: insets.bottom,
        },
      ]}
    >
      {Glass && (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {/* The app has its own light / dark switch: never the system's. The key
              re-creates the effect with the mode. */}
          <Glass
            key={mode}
            style={StyleSheet.absoluteFill}
            glassEffectStyle="regular"
            colorScheme={mode}
          />
          <View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: withAlpha(c.tabBar, GLASS_VEIL) },
            ]}
          />
        </View>
      )}
      <View
        style={[contentColumn, styles.row]}
        onLayout={e => {
          tabWidth.value = e.nativeEvent.layout.width / state.routes.length;
        }}
      >
        <Animated.View
          style={[
            styles.pill,
            styles.indicator,
            // Solid under the soft blue: the open tab's icon never lies on glass.
            { backgroundColor: c.tabBar },
            indicatorStyle,
          ]}
        >
          <View style={[styles.pill, { backgroundColor: c.primarySoft }]} />
        </Animated.View>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const options = descriptors[route.key]?.options;
          const label = options?.title ?? route.name;
          const icon = tabIcon(route.name);
          return (
            <PressableScale
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              pressScale={0.92}
              onPress={() => pressTab(navigation, route, focused)}
              style={styles.tab}
            >
              <View style={styles.pill}>
                <SignatureIcon
                  name={icon}
                  size={ICON_SIZE}
                  tones={
                    focused
                      ? [c.primary, c.accentWarm]
                      : [idleIcon, idleIcon]
                  }
                />
              </View>
              <AppText
                variant="caption"
                tone={Glass ? 'text' : focused ? 'primary' : 'muted'}
                // Tab labels grow less than text (like iOS tab bars) and shrink
                // rather than cut off: "My Jou…" on a small phone (E27).
                maxScale={TAB_LABEL_MAX_SCALE}
                fit
                style={[
                  styles.label,
                  focused && { fontFamily: fonts.semibold },
                ]}
              >
                {label}
              </AppText>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: 'row',
    height: TAB_BAR_HEIGHT,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingTop: PILL_TOP,
  },
  pill: {
    width: PILL_WIDTH,
    height: PILL_HEIGHT,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indicator: {
    position: 'absolute',
    left: 0,
    top: PILL_TOP,
  },
  label: {
    marginTop: 2,
  },
});
