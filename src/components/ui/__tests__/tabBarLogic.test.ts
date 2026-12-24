import * as fs from 'fs';
import * as path from 'path';
import { AD_BANNER_ROOM, insetWithoutBanner } from '@/src/components/ads/bannerGate';
import { palettes } from '@/src/design/tokens';
import {
  GLASS_VEIL,
  pressTab,
  TAB_BAR_HEIGHT,
  TAB_ICON,
  tabBarSpace,
  tabPageInset,
} from '../tabBarLogic';

const navigation = (prevented = false) => {
  const calls: string[] = [];
  return {
    calls,
    emit: (e: { type: string; target: string }) => {
      calls.push(`emit ${e.type} ${e.target}`);
      return { defaultPrevented: prevented };
    },
    navigate: (name: string) => {
      calls.push(`navigate ${name}`);
    },
  };
};

describe('pressTab()', () => {
  const route = { key: 'habits-1', name: 'habits' };

  it('emits tabPress and opens an unfocused tab', () => {
    const nav = navigation();
    pressTab(nav, route, false);
    expect(nav.calls).toEqual(['emit tabPress habits-1', 'navigate habits']);
  });

  it('only emits on the open tab (a screen may scroll to the top)', () => {
    const nav = navigation();
    pressTab(nav, route, true);
    expect(nav.calls).toEqual(['emit tabPress habits-1']);
  });

  it('does not navigate when a listener prevented it', () => {
    const nav = navigation(true);
    pressTab(nav, route, false);
    expect(nav.calls).toEqual(['emit tabPress habits-1']);
  });
});

describe('the room of the bar', () => {
  it.each([0, 24, 34])('safe area %i: banner on the bar, sheets above it', safe => {
    expect(tabBarSpace(safe)).toBe(TAB_BAR_HEIGHT + safe);
    // The banner's strip starts at the bar's top edge and ends where the page's room ends.
    expect(tabBarSpace(safe) + AD_BANNER_ROOM).toBe(tabPageInset(safe));
    // A sheet gives back the banner's room only — never the bar's.
    expect(insetWithoutBanner(tabPageInset(safe))).toBe(tabBarSpace(safe));
  });
});

describe('labels on glass', () => {
  const rgb = (hex: string) =>
    [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const luminance = (channels: number[]) => {
    const [r, g, b] = channels.map(v =>
      v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
    );
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };

  // The worst content that can pass below, as if the glass itself added nothing.
  it.each([
    ['light', 0],
    ['dark', 1],
  ] as const)('%s: 4.5:1 over the worst content', (mode, under) => {
    const back = rgb(palettes[mode].tabBar).map(
      v => v * GLASS_VEIL + under * (1 - GLASS_VEIL)
    );
    const [lo, hi] = [luminance(back), luminance(rgb(palettes[mode].text))].sort(
      (a, b) => a - b
    );
    expect((hi! + 0.05) / (lo! + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('tab icons', () => {
  it('has an icon for every tab route in app/(tabs)', () => {
    const dir = path.resolve(__dirname, '../../../../app/(tabs)');
    const routes = fs
      .readdirSync(dir)
      .filter(f => f.endsWith('.tsx') && !f.startsWith('_'))
      .map(f => f.replace(/\.tsx$/, ''));
    expect(routes.length).toBe(5);
    for (const route of routes) expect(TAB_ICON[route]).toBeDefined();
  });
});
