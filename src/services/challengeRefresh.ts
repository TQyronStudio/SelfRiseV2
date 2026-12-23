/**
 * "Something the monthly challenge counts has changed" — without an XP event
 * (E32, review 2026-12-20).
 *
 * The tracker recalculates on XP events. Since E32 several requirements read
 * the stored facts (entries, goal logs, goals), and some changes to those facts
 * move no XP at all: an entry past the day's paid ones, an edited entry, a goal
 * log after the daily XP cap, a goal completed or un-completed without bonus,
 * a deleted goal. Without a nudge the challenge kept the old number until the
 * next XP event.
 *
 * Storage calls this after such a change; the tracker then runs its update with
 * amount 0 (increments stay 0, the stored-facts step recounts). Debounced per
 * source and run after the XP batch window (MonthlyProgressIntegration, 500 ms),
 * so a burst of actions costs one recount and a paid action is not undercut by
 * a recount that runs before its own XP event.
 *
 * technical-guides:Monthly-Challenges.md → "Hodnoty ze skutečných dat (E32)".
 */
import { XPSourceType } from '../types/gamification';

const REFRESH_DELAY_MS = 800;
const pending = new Map<XPSourceType, ReturnType<typeof setTimeout>>();

export function refreshChallengeSoon(source: XPSourceType, sourceId?: string, metadata?: Record<string, unknown>): void {
  const previous = pending.get(source);
  if (previous) clearTimeout(previous);
  const timer = setTimeout(() => {
    pending.delete(source);
    try {
      const { MonthlyProgressTracker } = require('./monthlyProgressTracker') as typeof import('./monthlyProgressTracker');
      MonthlyProgressTracker.updateMonthlyProgress(source, 0, sourceId, metadata).catch(() => {});
    } catch (error) {
      console.warn('Monthly challenge not refreshed:', error);
    }
  }, REFRESH_DELAY_MS);
  // Never keep a process (Jest, a headless run) alive for a recount
  (timer as unknown as { unref?: () => void }).unref?.();
  pending.set(source, timer);
}
