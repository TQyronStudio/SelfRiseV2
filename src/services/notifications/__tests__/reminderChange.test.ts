/**
 * A reminder change from Settings (E20a): stored and scheduled, or — when a step
 * fails — everything back as it was (plan 7.9: the switch / time springs back).
 */
import { NotificationSettings } from '../../../types/notification';
import { applyReminderChange, ReminderIO, withReminder } from '../reminderChange';

const START: NotificationSettings = {
  afternoonReminderEnabled: true,
  afternoonReminderTime: '16:00',
  eveningReminderEnabled: false,
  eveningReminderTime: '20:00',
};

/** A fake storage + scheduler; `failSave` / `failSchedule` break the n-th call. */
function fakeIO(opts: { failSave?: number; failSchedule?: number } = {}) {
  let stored = { ...START };
  let saves = 0;
  let schedules = 0;
  const scheduled: Array<[string, boolean, string]> = [];
  const io: ReminderIO = {
    save: async updates => {
      saves++;
      if (opts.failSave === saves) throw new Error('disk full');
      stored = { ...stored, ...updates };
      return stored;
    },
    schedule: async (kind, enabled, time) => {
      schedules++;
      if (opts.failSchedule === schedules) throw new Error('scheduler down');
      scheduled.push([kind, enabled, time]);
    },
  };
  return { io, scheduled, stored: () => stored };
}

describe('reminder change (E20a)', () => {
  it('shows the change at once, touching only that reminder', () => {
    expect(withReminder(START, 'evening', { enabled: true })).toEqual({ ...START, eveningReminderEnabled: true });
    expect(withReminder(START, 'afternoon', { time: '15:30' })).toEqual({ ...START, afternoonReminderTime: '15:30' });
  });

  it('turning on: stored, then scheduled', async () => {
    const fake = fakeIO();
    const result = await applyReminderChange(START, 'evening', { enabled: true }, fake.io);
    expect(result).toEqual({ ok: true, settings: { ...START, eveningReminderEnabled: true } });
    expect(fake.stored().eveningReminderEnabled).toBe(true);
    expect(fake.scheduled).toEqual([['evening', true, '20:00']]);
  });

  it('a new time of a reminder that is off is stored, nothing is scheduled', async () => {
    const fake = fakeIO();
    const result = await applyReminderChange(START, 'evening', { time: '21:15' }, fake.io);
    expect(result.ok).toBe(true);
    expect(fake.stored().eveningReminderTime).toBe('21:15');
    expect(fake.scheduled).toEqual([]);
  });

  it('scheduling fails: storage and schedule go back, the previous state is returned', async () => {
    const fake = fakeIO({ failSchedule: 1 });
    const result = await applyReminderChange(START, 'afternoon', { time: '15:30' }, fake.io);
    expect(result.ok).toBe(false);
    expect(result.settings).toEqual(START);
    expect(fake.stored()).toEqual(START);
    // The old time is scheduled again (the failed call may have cancelled it).
    expect(fake.scheduled).toEqual([['afternoon', true, '16:00']]);
  });

  it('saving fails: nothing changes, the previous state is returned', async () => {
    const fake = fakeIO({ failSave: 1 });
    const result = await applyReminderChange(START, 'evening', { enabled: true }, fake.io);
    expect(result.ok).toBe(false);
    expect(result.settings).toEqual(START);
    expect(fake.stored()).toEqual(START);
  });

  it('restoring fails too: still reports the failure with the previous state, never throws', async () => {
    const fake = fakeIO({ failSchedule: 1, failSave: 2 });
    const result = await applyReminderChange(START, 'evening', { enabled: true }, fake.io);
    expect(result.ok).toBe(false);
    expect(result.settings).toEqual(START);
  });
});
