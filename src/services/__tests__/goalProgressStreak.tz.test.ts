// Progress Tracker streak in timezones away from UTC (audit 2026-12-13).
//
// The old step back was `Date.parse(day) − 24 h` read in LOCAL time: west of
// UTC it landed two days back, so the streak never passed 1 in the Americas
// (Progress Tracker and Triple Crown could not unlock there).
//
// Jest cannot switch the timezone inside a running worker, so this file runs
// ITSELF again in a child process with TZ set — and the child first checks
// that the zone really changed, so the test cannot pass on air.

import { spawnSync } from 'child_process';
import { AchievementIntegration } from '../achievementIntegration';
import { GamificationService } from '../gamificationService';
import { XPSourceType } from '../../types/gamification';
import { today, subtractDays } from '../../utils/date';

const CHILD_FLAG = 'GOAL_STREAK_TZ_CHILD';
const ZONES: Array<[string, 'west' | 'east']> = [
  ['America/Los_Angeles', 'west'],
  ['Asia/Tokyo', 'east'],
];

if (process.env[CHILD_FLAG]) {
  test(`12 days of goal progress in a row are 12 in ${process.env.TZ}`, async () => {
    // The zone really is what the parent asked for (offset > 0 = west of UTC).
    const offset = new Date().getTimezoneOffset();
    expect(process.env[CHILD_FLAG] === 'west' ? offset > 0 : offset < 0).toBe(true);

    const T = today();
    const txs = Array.from({ length: 12 }, (_, i) => ({
      id: `gp_${i}`, amount: 35, source: XPSourceType.GOAL_PROGRESS,
      date: subtractDays(T, i), createdAt: new Date(), updatedAt: new Date(), description: 't',
    }));
    jest.spyOn(GamificationService, 'getAllTransactions').mockResolvedValue(txs as any);
    expect(await AchievementIntegration.getGoalProgressConsecutiveDays()).toBe(12);
  });
} else {
  test.each(ZONES)('the streak holds in %s', (zone, side) => {
    const run = spawnSync(
      process.execPath,
      [require.resolve('jest/bin/jest'), __filename, '--forceExit', '--silent', '--watchman=false'],
      { env: { ...process.env, TZ: zone, [CHILD_FLAG]: side }, encoding: 'utf8' }
    );
    if (run.status !== 0) console.error(run.stdout, run.stderr);
    expect(run.status).toBe(0);
  }, 60000);
}
