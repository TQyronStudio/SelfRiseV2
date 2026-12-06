/**
 * The month recap waits in storage until its window is CLOSED (E18 review):
 * reading it must not take it out, or an app killed while the window waits
 * would lose how the month went. Closing takes out only the recap it showed.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  clearMonthRecap,
  MONTH_RECAP_KEY,
  OLD_PENDING_DEMOTION_KEY,
  readMonthRecap,
  saveMonthRecap,
} from '../monthRecapStore';
import { MonthlyChallengeFailureResult } from '../../types/gamification';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

const recap = (challengeId: string) =>
  ({ challengeId, completionPercentage: 40 }) as unknown as MonthlyChallengeFailureResult;

describe('monthRecapStore', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('reading keeps the recap until its window is closed', async () => {
    await saveMonthRecap(recap('june'));
    expect((await readMonthRecap())?.challengeId).toBe('june');
    // The app was killed with the window still waiting: the next start shows it again.
    expect((await readMonthRecap())?.challengeId).toBe('june');
    await clearMonthRecap('june');
    expect(await readMonthRecap()).toBeNull();
    expect(await AsyncStorage.getItem(MONTH_RECAP_KEY)).toBeNull();
  });

  it('closing another recap (a developer test, an older month) leaves the stored one', async () => {
    await saveMonthRecap(recap('june'));
    await clearMonthRecap('june_dev_123');
    expect((await readMonthRecap())?.challengeId).toBe('june');
  });

  it('the old waiting demotion is dropped — the recap window tells the lost star', async () => {
    await AsyncStorage.setItem(OLD_PENDING_DEMOTION_KEY, '{"old":true}');
    expect(await readMonthRecap()).toBeNull();
    expect(await AsyncStorage.getItem(OLD_PENDING_DEMOTION_KEY)).toBeNull();
  });
});
