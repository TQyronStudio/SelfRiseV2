/**
 * The keyboard and a view in the same points: for what rides on the keyboard (useKeyboardLift
 * in sheets.tsx) and for the fields above it (useFieldReveal.ts).
 *
 * Android differs from iOS twice, and both times the main button ended under the keys
 * (emulator, 2026-12-28):
 *  - `measureInWindow` counts from under the status bar, the keyboard is told from the top of
 *    the screen. Between two views that does no harm, against the keyboard it does;
 *  - it tells of the keyboard only as it comes. A page that opens under one that has stayed up
 *    (the next step of the intro) never heard of it. Nor does it tell that one which stands has
 *    changed its height (the number pad → letters with suggestions): the bar is off by that
 *    much until the keyboard goes. Only native insets would know.
 */
import { Keyboard, Platform, type TextInput, type View } from 'react-native';

/**
 * What rides on the keyboard takes so much longer on its way down. Up, our curve runs a little
 * ahead of the keys and that is right; down, the same one sank under them (filmed on iPhone SE,
 * 2026-12-28: the last third of the way, the button half hidden).
 */
export const DOWN_SLOWER = 1.3;

/** Where the view stands on the screen, in the points of the keyboard's `screenY`. */
export function measureOnScreen(
  view: View | TextInput | null,
  done: (top: number, height: number) => void
) {
  view?.measure((_x, _y, _width, height, _pageX, pageY) => done(pageY, height));
}

/**
 * `up` with the keyboard's upper edge each time it comes or, on iOS, changes (there as it sets
 * off, on Android once it stands), `away` when it goes. Returns how to stop listening.
 */
export function followKeyboard(
  up: (screenY: number, duration: number) => void,
  away: (duration: number) => void
) {
  const ios = Platform.OS === 'ios';
  const heard = [
    Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', e => {
      // With a real keyboard an iPad shows an empty one, at the very top of the screen.
      if (e.endCoordinates.height === 0) away(e.duration);
      else up(e.endCoordinates.screenY, e.duration);
    }),
    Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', e =>
      away(e.duration)
    ),
  ];
  // iOS tells every page that takes the keyboard over, Android has to be asked.
  const already = ios ? undefined : Keyboard.metrics();
  if (already) up(already.screenY, 0);
  return () => heard.forEach(one => one.remove());
}
