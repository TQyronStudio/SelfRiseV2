/**
 * Sheets and their kin (moved from the Design Lab's journalParts.tsx and
 * goalParts.tsx in migration E4):
 *
 * - BottomSheet: rises over the page, rides on top of the keyboard when it has a
 *   text field (the keyboard's measured overlap), closes by a tap on the scrim,
 *   Android back or a pull down — never by a pull when it holds a text field.
 * - ConfirmSheet: the one way to confirm something destructive (delete, start
 *   fresh) — never an Alert (O-14).
 * - PageTopBar: the close button of a card screen, pinned on the right (P10) while
 *   the page scrolls under it; PageTopSpace keeps its room at the top of the content.
 *
 * All are views in the screen's own tree — never an RN <Modal> (kap. 6.0).
 */
import React, {
  ReactNode,
  useCallback,
  useEffect,
  useRef,
} from 'react';
import {
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { GestureDetector } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import { useDesign } from '@/src/contexts/ThemeContext';
import {
  fixed,
  radius,
  space,
  withAlpha,
} from '@/src/design/tokens';
import { feel } from '@/src/services/feelService';
import { contentColumn } from '@/src/utils/layout';
import { useDragToClose } from './dragToClose';
import { useOverlayBack, useOverlayCover } from './overlayRegistry';
import { AppText, PressableScale } from './primitives';
import { TOP_ROW_HEIGHT, TOP_ROW_OFFSET } from './TopRow';
import { TOUCH_TRAVEL } from './touchTravel';
import { insetWithoutBanner, useHoldBannerOff } from '../ads/bannerGate';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

// ---------------------------------------------------------------------------
// The top row of a card screen
// ---------------------------------------------------------------------------

/** The room of the pinned close button, first in the scrolled content (below the status bar). */
export function PageTopSpace() {
  return <View style={styles.topSpace} />;
}

/**
 * The close button of a card screen. It lies OVER the scrolled content, after it in the
 * tree: scrolled away with the page, it left a long page without a way out.
 */
export function PageTopBar({
  onClose,
  label,
  topInset,
  raised = false,
}: {
  onClose: () => void;
  /** What a screen reader says for the close button. */
  label: string;
  /** The status bar's height (0 where the page already starts below it). */
  topInset: number;
  /** On a surface (inside a DetailFrame): the button takes the raised tone to stand out.
   *  The frame plays its own tap as it closes. */
  raised?: boolean;
}) {
  const { c } = useDesign();
  return (
    <View pointerEvents="box-none" style={[contentColumn, styles.topBar, { top: topInset }]}>
      <PressableScale
        onPress={onClose}
        feel={raised ? null : 'tap'}
        pressScale={0.9}
        accessibilityLabel={label}
        style={[
          styles.roundButton,
          {
            backgroundColor: raised ? c.surfaceRaised : c.surface,
            borderColor: c.border,
            boxShadow: c.shadow,
          },
        ]}
      >
        <Ionicons name="close" size={20} color={c.text} />
      </PressableScale>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Bottom sheet — rides on top of the keyboard when it has a text field
// ---------------------------------------------------------------------------

const SHEET_TRAVEL = 520;

/**
 * How far something docked at the bottom of a page must rise so it sits on top of
 * the keyboard: the keyboard's REAL overlap with the page (measured), minus the
 * room already kept for the banner + tab bar. Correct whether the window resizes
 * for the keyboard (Android) or not (iOS). `keyboardTop` = the keyboard's top edge
 * in window coordinates while it is up (for scrolling a focused field into view).
 */
export function useKeyboardLift(
  rootRef: React.RefObject<View | null>,
  bottomInset: number,
  enabled = true
) {
  const lift = useSharedValue(0);
  const keyboardTop = useRef<number | null>(null);
  useEffect(() => {
    if (!enabled) return undefined;
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(
      ios ? 'keyboardWillShow' : 'keyboardDidShow',
      e => {
        keyboardTop.current = e.endCoordinates.screenY;
        rootRef.current?.measureInWindow((_x, y, _w, h) => {
          const overlap = Math.max(0, y + h - e.endCoordinates.screenY);
          lift.value = withTiming(Math.max(0, overlap - bottomInset), {
            duration: e.duration || 240,
            easing: Easing.out(Easing.cubic),
          });
        });
      }
    );
    const hide = Keyboard.addListener(
      ios ? 'keyboardWillHide' : 'keyboardDidHide',
      e => {
        keyboardTop.current = null;
        lift.value = withTiming(0, {
          duration: e.duration || 220,
          easing: Easing.out(Easing.cubic),
        });
      }
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, [enabled, bottomInset, lift, rootRef]);
  return { lift, keyboardTop };
}

/** Closes the sheet, then runs `after` (e.g. the confirmed action). */
export type Dismiss = (after?: () => void) => void;

export function BottomSheet({
  bottomInset,
  onClosed,
  keyboardAware = false,
  draggable = true,
  label,
  children,
}: {
  /** The host's bottom room (it includes the ad banner's `AD_BANNER_ROOM`). The banner is
   *  not drawn while a sheet is open (bannerGate), so the sheet gives that room back. */
  bottomInset: number;
  onClosed: () => void;
  keyboardAware?: boolean;
  /** false for a sheet whose rows are dragged themselves (reordering). */
  draggable?: boolean;
  /** What a screen reader says for the scrim (it closes the sheet). */
  label: string;
  children: (dismiss: Dismiss) => ReactNode;
}) {
  const { c } = useDesign();
  useOverlayCover();
  // No ad right under the sheet's buttons (AdMob accidental clicks) — see bannerGate.
  useHoldBannerOff();
  const inset = insetWithoutBanner(bottomInset);
  const rootRef = useRef<View>(null);
  const p = useSharedValue(0);

  useEffect(() => {
    p.value = withSpring(1, {
      damping: 22,
      stiffness: 260,
      overshootClamping: true,
    });
  }, [p]);

  // The action to run once closed (a confirmed delete). Kept until the sheet is
  // really closed: a second dismiss (back, scrim, a drag) while the first is
  // closing must not lose it.
  const pendingAfter = useRef<(() => void) | undefined>(undefined);
  const dismiss = useCallback<Dismiss>(
    after => {
      if (after) pendingAfter.current = after;
      Keyboard.dismiss();
      const finish = () => {
        onClosed();
        const run = pendingAfter.current;
        pendingAfter.current = undefined;
        run?.();
      };
      p.value = withTiming(0, { duration: 210 }, finished => {
        if (finished) scheduleOnRN(finish);
      });
    },
    [p, onClosed]
  );

  useOverlayBack(() => dismiss());

  const { lift } = useKeyboardLift(rootRef, inset, keyboardAware);

  const scrimStyle = useAnimatedStyle(() => ({ opacity: 0.35 * p.value }));
  const panelStyle = useAnimatedStyle(() => ({
    ...TOUCH_TRAVEL,
    transform: [{ translateY: (1 - p.value) * SHEET_TRAVEL - lift.value }],
  }));
  // Pulled down, the sheet follows the finger (R-33). Never a sheet with a text
  // field: a slip of the finger must not throw away what was typed.
  const pullDown = useDragToClose({
    p,
    axis: 'y',
    range: SHEET_TRAVEL,
    close: dismiss,
    enabled: draggable && !keyboardAware,
  });

  return (
    <View ref={rootRef} style={StyleSheet.absoluteFill} collapsable={false}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={() => dismiss()}
        accessibilityLabel={label}
      >
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: fixed.black },
            scrimStyle,
          ]}
        />
      </Pressable>
      <GestureDetector gesture={pullDown}>
        <Animated.View
          style={[
            styles.sheet,
            contentColumn,
            {
              backgroundColor: c.surface,
              borderColor: c.border,
              paddingBottom: inset + space.lg,
            },
            panelStyle,
          ]}
        >
          <View style={[styles.grabber, { backgroundColor: c.track }]} />
          {children(dismiss)}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Confirm (delete, start fresh)
// ---------------------------------------------------------------------------

export function ConfirmSheet({
  title,
  message,
  confirm,
  cancel,
  icon,
  bottomInset,
  onClosed,
  onConfirm,
  tone = 'danger',
}: {
  title: string;
  message: string;
  /** The main button's label (destructive by default). */
  confirm: string;
  /** The cancel button's label (common.cancel). */
  cancel: string;
  icon: IoniconName;
  bottomInset: number;
  onClosed: () => void;
  onConfirm: () => void;
  /**
   * 'danger' (default) = the choice destroys something (delete);
   * 'primary' = a calm way on, nothing is lost (e.g. "Open Settings", E20).
   */
  tone?: 'danger' | 'primary';
}) {
  const { c } = useDesign();
  const main = tone === 'primary' ? c.primary : c.danger;
  const onMain = tone === 'primary' ? c.onPrimary : c.onDanger;
  return (
    <BottomSheet bottomInset={bottomInset} onClosed={onClosed} label={cancel}>
      {dismiss => (
        <>
          <View
            style={[
              styles.confirmIcon,
              { backgroundColor: withAlpha(main, 0.12) },
            ]}
          >
            <Ionicons name={icon} size={22} color={main} />
          </View>
          <AppText variant="title" style={{ marginTop: space.md }}>
            {title}
          </AppText>
          <AppText variant="body" tone="muted" style={{ marginTop: space.sm }}>
            {message}
          </AppText>
          <View style={styles.confirmRow}>
            <PressableScale
              accessibilityLabel={cancel}
              onPress={() => dismiss()}
              style={[styles.pillButton, { backgroundColor: c.track, flex: 1 }]}
            >
              <AppText variant="bodyStrong">{cancel}</AppText>
            </PressableScale>
            <PressableScale
              accessibilityLabel={confirm}
              feel={null}
              onPress={() => {
                feel('confirm');
                dismiss(onConfirm);
              }}
              style={[
                styles.pillButton,
                { backgroundColor: main, flex: 1 },
              ]}
            >
              <AppText variant="bodyStrong" style={{ color: onMain }}>
                {confirm}
              </AppText>
            </PressableScale>
          </View>
        </>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  topSpace: {
    height: TOP_ROW_HEIGHT,
    marginTop: TOP_ROW_OFFSET,
  },
  // No left / right: with them the column is not centered on a wide screen (Yoga).
  topBar: {
    position: 'absolute',
    height: TOP_ROW_HEIGHT,
    marginTop: TOP_ROW_OFFSET,
    paddingHorizontal: space.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  roundButton: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheet: {
    position: 'absolute',
    bottom: 0,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderWidth: 1,
    padding: space.xl,
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: radius.pill,
    marginBottom: space.lg,
  },
  confirmIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmRow: {
    flexDirection: 'row',
    gap: space.md,
    marginTop: space.xl,
  },
  pillButton: {
    height: 50,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
