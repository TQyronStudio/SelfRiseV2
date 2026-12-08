/**
 * The look of one day in a habit's calendar (moved out of HabitDetail.tsx in E22b
 * so the help sheet's make-up picture can draw the same days without importing the
 * whole detail — that import closed a cycle through the ui index).
 */
import type { DayKind } from '@/src/screens/habits/habitListLogic';
import { onHabitColor, Palette } from '@/src/design/tokens';

/**
 * Day look (kolo 15–19): done and make-up in the habit's own colour; the rescued
 * day a hollow ring in it; missed a red × on a neutral tile WITHOUT a ring (a red
 * habit's rescued day is a ring); bonus the habit's colour with a gold rim and ★.
 * Every status carries a symbol, never colour alone.
 */
export function cellLook(kind: DayKind, c: Palette, habitColor: string) {
  switch (kind) {
    case 'done':
      return {
        bg: habitColor,
        fg: onHabitColor(habitColor),
        border: 'transparent',
        icon: 'checkmark' as const,
      };
    case 'makeup':
      return {
        bg: habitColor,
        fg: onHabitColor(habitColor),
        border: 'transparent',
        icon: 'refresh' as const,
      };
    case 'bonus':
      return {
        bg: habitColor,
        fg: onHabitColor(habitColor),
        border: c.reward,
        icon: 'star' as const,
      };
    case 'covered':
      return {
        bg: 'transparent',
        fg: habitColor,
        border: habitColor,
        icon: null,
      };
    case 'missed':
      return {
        bg: c.track,
        fg: c.missed,
        border: 'transparent',
        icon: 'close' as const,
      };
    case 'paused':
      return {
        bg: c.track,
        fg: c.textMuted,
        border: 'transparent',
        icon: 'pause' as const,
      };
    case 'planned':
      return {
        bg: 'transparent',
        fg: c.textMuted,
        border: c.track,
        icon: null,
      };
    case 'todayOpen':
      return { bg: 'transparent', fg: c.text, border: c.textMuted, icon: null };
    default:
      return {
        bg: 'transparent',
        fg: c.textFaint,
        border: 'transparent',
        icon: null,
      };
  }
}
