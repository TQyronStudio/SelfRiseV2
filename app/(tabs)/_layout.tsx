import { Tabs } from 'expo-router';
import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { TabBar } from '@/src/components/ui/TabBar';
import { useTheme } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';

/**
 * The five tabs (migration E3, design-migration-plan.md): no blue header — every
 * screen draws its own top row (src/components/ui/TopRow.tsx) — and the new tab
 * bar. The Home controls that lived in the old header (trophy room, multiplier
 * timer, customize) are in Home's own top row now.
 *
 * Tabs stay mounted once visited (R-32): expo-router keeps them alive; never set
 * `unmountOnBlur` / `lazy: false` here.
 *
 * …but a hidden tab is FROZEN (Z-1, Petr 2026-12-05): it keeps its state and
 * listeners, it just doesn't re-render until it is shown again (react-native-screens
 * renders it once more on leaving, so useIsFocused turns false). Measured: a habit
 * check in Habits re-rendered the hidden Home for 45–137 ms, twice — on every action
 * in any tab. A "before / after" effect in a tab therefore sees changes made
 * elsewhere only on coming back: never celebrate those (Home: finishedHere). And React
 * runs its layout effects once more on every return: what is to happen once has to
 * remember that it did (introTimeline.tsx).
 */
function TabLayoutContent() {
  const { t } = useI18n();
  const { isDark } = useTheme();

  return (
    <>
      {/* No blue header any more: the status bar icons follow the mode. */}
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Tabs
        tabBar={props => <TabBar {...props} />}
        screenOptions={{ headerShown: false, freezeOnBlur: true }}
      >
        <Tabs.Screen name="index" options={{ title: t('tabs.home') }} />
        <Tabs.Screen name="habits" options={{ title: t('tabs.habits') }} />
        <Tabs.Screen name="journal" options={{ title: t('tabs.journal') }} />
        <Tabs.Screen name="goals" options={{ title: t('tabs.goals') }} />
        <Tabs.Screen name="settings" options={{ title: t('tabs.settings') }} />
      </Tabs>
    </>
  );
}

export default function TabLayout() {
  return (
    <SafeAreaProvider>
      <TabLayoutContent />
    </SafeAreaProvider>
  );
}
