/**
 * Release audit 7.1.0: no ad banner right under a sheet's or composer's buttons
 * (AdMob accidental-click placement). See bannerGate.ts.
 */
import * as fs from 'fs';
import * as path from 'path';
import {
  AD_BANNER_ROOM,
  holdBannerOff,
  insetWithoutBanner,
  isBannerHeldOff,
} from '../bannerGate';

describe('banner gate', () => {
  it('keeps the banner off while any sheet is open, and back on when all close', () => {
    expect(isBannerHeldOff()).toBe(false);
    const sheet = holdBannerOff();
    const composerOnTop = holdBannerOff();
    expect(isBannerHeldOff()).toBe(true);
    sheet();
    expect(isBannerHeldOff()).toBe(true); // the composer is still open
    composerOnTop();
    expect(isBannerHeldOff()).toBe(false);
  });

  it('a release called twice does not free another sheet', () => {
    const a = holdBannerOff();
    const b = holdBannerOff();
    a();
    a();
    expect(isBannerHeldOff()).toBe(true);
    b();
    expect(isBannerHeldOff()).toBe(false);
  });

  it('a sheet takes the banner room back (tabs → 0, stack screens keep the safe area)', () => {
    expect(insetWithoutBanner(AD_BANNER_ROOM)).toBe(0);
    expect(insetWithoutBanner(AD_BANNER_ROOM + 34)).toBe(34);
    expect(insetWithoutBanner(0)).toBe(0);
  });

  it('every sheet and composer holds the banner off', () => {
    const root = path.resolve(__dirname, '../../../..');
    const holders = [
      'src/components/ui/sheets.tsx', // BottomSheet: every sheet in the app
      'src/components/habits/composer/HabitComposer.tsx',
      'src/components/goals/composer/GoalComposer.tsx',
      'src/components/xp/LevelPanel.tsx', // its dim covers the banner's room
    ];
    const missing = holders.filter(
      file => !fs.readFileSync(path.join(root, file), 'utf8').includes('useHoldBannerOff()')
    );
    expect(missing).toEqual([]);
    const banner = fs.readFileSync(path.join(root, 'src/components/ads/AdBanner.tsx'), 'utf8');
    expect(banner).toMatch(/if \(heldOff \|\|/);
  });
});
