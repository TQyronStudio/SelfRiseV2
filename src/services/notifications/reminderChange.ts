/**
 * One change of a daily reminder from Settings (migration E20a): store it, then
 * schedule it. Either both happen, or nothing does — when a step fails, the
 * stored settings and the schedule go back to what they were, and the caller
 * shows the previous state again (the switch / time springs back, plan 7.9).
 *
 * Pure: the storage and the scheduler come in as `io`, so the rule is tested
 * without the notification module (__tests__/reminderChange.test.ts).
 */
import { NotificationSettings } from '../../types/notification';

export type ReminderKind = 'afternoon' | 'evening';

export interface ReminderChange {
  enabled?: boolean;
  /** HH:mm */
  time?: string;
}

export interface ReminderIO {
  save: (updates: Partial<NotificationSettings>) => Promise<NotificationSettings>;
  schedule: (kind: ReminderKind, enabled: boolean, time: string) => Promise<void>;
}

export type ReminderChangeResult =
  | { ok: true; settings: NotificationSettings }
  | { ok: false; settings: NotificationSettings; error: unknown };

const FIELDS = {
  afternoon: { enabled: 'afternoonReminderEnabled', time: 'afternoonReminderTime' },
  evening: { enabled: 'eveningReminderEnabled', time: 'eveningReminderTime' },
} as const;

export function reminderOf(settings: NotificationSettings, kind: ReminderKind) {
  const f = FIELDS[kind];
  return { enabled: settings[f.enabled], time: settings[f.time] };
}

/** The settings with this one reminder changed — what the screen shows at once. */
export function withReminder(
  settings: NotificationSettings,
  kind: ReminderKind,
  change: ReminderChange
): NotificationSettings {
  const f = FIELDS[kind];
  return {
    ...settings,
    ...(change.enabled !== undefined && { [f.enabled]: change.enabled }),
    ...(change.time !== undefined && { [f.time]: change.time }),
  };
}

function fieldsOf(settings: NotificationSettings, kind: ReminderKind): Partial<NotificationSettings> {
  const f = FIELDS[kind];
  return { [f.enabled]: settings[f.enabled], [f.time]: settings[f.time] };
}

export async function applyReminderChange(
  prev: NotificationSettings,
  kind: ReminderKind,
  change: ReminderChange,
  io: ReminderIO
): Promise<ReminderChangeResult> {
  const next = withReminder(prev, kind, change);
  try {
    const saved = await io.save(fieldsOf(next, kind));
    const reminder = reminderOf(saved, kind);
    // A new time of a reminder that is off has nothing to schedule.
    if (change.enabled !== undefined || reminder.enabled) {
      await io.schedule(kind, reminder.enabled, reminder.time);
    }
    return { ok: true, settings: saved };
  } catch (error) {
    // Back to the previous state: stored, and scheduled as it was.
    try {
      await io.save(fieldsOf(prev, kind));
      const old = reminderOf(prev, kind);
      await io.schedule(kind, old.enabled, old.time);
    } catch (restoreError) {
      console.warn('[reminderChange] Could not restore the previous reminder:', restoreError);
    }
    return { ok: false, settings: prev, error };
  }
}
