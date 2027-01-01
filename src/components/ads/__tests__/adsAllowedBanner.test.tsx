/** The banner loaded its first ad under the consent window itself: now it waits for the answer. */
import React from 'react';
import { act, render } from '@testing-library/react-native';
import { setAdsAllowed } from '@/src/services/adsAllowed';
import { AdBanner } from '../AdBanner';

jest.unmock('react-native');
jest.mock('react-native-google-mobile-ads', () => ({
  BannerAd: 'BannerAd',
  BannerAdSize: {},
}));
jest.mock('@react-navigation/native', () => ({ useIsFocused: () => true }));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useTheme: () => ({ colors: {}, isDark: false }),
}));
jest.mock('@/src/contexts/TutorialContext', () => ({
  useTutorial: () => ({ state: { isActive: false } }),
}));
jest.mock('@/src/services/marketingDemoModeService', () => ({
  isMarketingDemoModeEnabled: async () => false,
  MARKETING_DEMO_MODE_CHANGED_EVENT: 'demo',
}));

it('asks for no ad before the answer about the data is known', async () => {
  const view = render(<AdBanner />);
  await act(async () => {});
  const ads = () => view.UNSAFE_queryAllByType('BannerAd' as never).length;
  expect(ads()).toBe(0);
  act(() => setAdsAllowed(true));
  expect(ads()).toBe(1);
  act(() => setAdsAllowed(false));
  expect(ads()).toBe(0);
});
