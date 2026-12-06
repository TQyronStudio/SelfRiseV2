import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Switch, DeviceEventEmitter, Linking, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TopRow } from '@/src/components/ui/TopRow';
import { AdBanner } from '@/src/components/ads/AdBanner';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useI18n } from '@/src/hooks/useI18n';
import { useTutorial } from '@/src/contexts/TutorialContext';
import { useTheme } from '@/src/contexts/ThemeContext';
import { Fonts, Layout } from '@/src/constants';
import { contentColumn } from '@/src/utils/layout';
import ConfirmationModal from '@/src/components/common/ConfirmationModal';
import BaseModal from '@/src/components/common/BaseModal';
import { NotificationSettings } from '@/src/components/settings/NotificationSettings';
import { changeLanguage, getCurrentLanguage } from '@/src/utils/i18n';
import { isHapticsEnabled, setHapticsEnabled, HAPTICS_CHANGED_EVENT } from '@/src/services/hapticsService';
import { useHabits } from '@/src/contexts/HabitsContext';
import { useGoals } from '@/src/contexts/GoalsContext';
import { useGratitude } from '@/src/contexts/GratitudeContext';
import { useAchievements } from '@/src/contexts/AchievementContext';
import { awaitStartupComplete } from '@/src/services/startup';
import { isPrivacyOptionsRequired, showPrivacyOptionsForm } from '@/src/services/adConsentService';
import { PRIVACY_POLICY_URL } from '@/src/constants/legal';
import { isDevelopmentSession } from '@/src/config/diagnosticsMode';
import { describeCrashStatus } from '@/src/services/crashStatusText';
import {
  isMarketingDemoModeEnabled,
  MARKETING_DEMO_MODE_CHANGED_EVENT,
  setMarketingDemoModeEnabled,
} from '@/src/services/marketingDemoModeService';
import { isDesignLabEnabled } from '@/src/config/designLab';
import { DEV_CHALLENGE_MOMENTS, playDevChallengeMoment } from '@/src/utils/devChallengeMoments';

const ENABLE_MARKETING_DEMO_TOOLS = process.env.EXPO_PUBLIC_ENABLE_MARKETING_DEMO === 'true';
// Developer-only Crashlytics check (technical-guides:Crashlytics.md). Off unless the
// local .env opts in; never part of a store build.
const ENABLE_CRASH_TEST_TOOLS = process.env.EXPO_PUBLIC_ENABLE_CRASH_TEST === 'true';
const SHOW_DESIGN_LAB = isDesignLabEnabled();

export default function SettingsScreen() {
  const { t } = useI18n();
  const { colors, themeMode, setThemeMode } = useTheme();
  const { actions: { restartTutorial, clearCrashData } } = useTutorial();
  const { actions: habitActions } = useHabits();
  const { actions: goalActions } = useGoals();
  const { actions: gratitudeActions } = useGratitude();
  const { refreshAchievements } = useAchievements();
  const [isResetting, setIsResetting] = useState(false);
  const [isLoadingMarketingDemo, setIsLoadingMarketingDemo] = useState(false);
  const [isClearingMarketingDemo, setIsClearingMarketingDemo] = useState(false);
  const [showResetConfirmation, setShowResetConfirmation] = useState(false);
  const [showClearDemoConfirmation, setShowClearDemoConfirmation] = useState(false);
  const [showLoadDemoConfirmation, setShowLoadDemoConfirmation] = useState(false);
  const [pendingDemoLocale, setPendingDemoLocale] = useState<'en' | 'de' | 'es' | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [currentLanguage, setCurrentLanguage] = useState(getCurrentLanguage());
  const [hapticsEnabled, setHapticsEnabledState] = useState(isHapticsEnabled());
  const [isMarketingDemoMode, setIsMarketingDemoMode] = useState(false);
  const [privacyOptionsRequired, setPrivacyOptionsRequired] = useState(false);
  const [showCrashTestConfirmation, setShowCrashTestConfirmation] = useState(false);

  // Consent info is only fresh after the startup consent step has run, so ask
  // once the startup sequence is done. Outside regions that require a privacy
  // options entry point the form would not open — the row stays hidden there.
  useEffect(() => {
    let cancelled = false;
    awaitStartupComplete()
      .then(isPrivacyOptionsRequired)
      .then(required => {
        if (!cancelled) setPrivacyOptionsRequired(required);
      })
      .catch(error => console.warn('Failed to check privacy options requirement:', error));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(HAPTICS_CHANGED_EVENT, (value: boolean) => {
      setHapticsEnabledState(value);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    isMarketingDemoModeEnabled()
      .then(setIsMarketingDemoMode)
      .catch(error => {
        console.error('Failed to load marketing demo mode:', error);
      });

    const sub = DeviceEventEmitter.addListener(
      MARKETING_DEMO_MODE_CHANGED_EVENT,
      (value: boolean) => setIsMarketingDemoMode(value)
    );

    return () => sub.remove();
  }, []);

  const handleHapticsToggle = async (value: boolean) => {
    setHapticsEnabledState(value); // immediate UI feedback
    await setHapticsEnabled(value);
  };


  // Styles that depend on theme colors
  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.backgroundSecondary,
    },
    content: {
      flex: 1,
    },
    contentContainer: {
      ...contentColumn,
      padding: 16,
      paddingBottom: 80, // Extra padding for banner
    },
    bannerContainer: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: colors.backgroundSecondary,
    },
    section: {
      marginBottom: 32,
    },
    sectionTitle: {
      fontSize: 18,
      fontFamily: Fonts.semibold,
      color: colors.text,
      marginBottom: 16,
    },
    menuItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.backgroundSecondary,
      padding: 16,
      borderRadius: 12,
      marginBottom: 8,
    },
    menuItemLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    menuItemText: {
      fontSize: 16,
      fontFamily: Fonts.medium,
      color: colors.text,
      marginLeft: 12,
    },
    comingSoon: {
      color: colors.textSecondary,
      fontStyle: 'italic',
    },
    menuItemTextContainer: {
      flex: 1,
      marginLeft: 12,
    },
    menuItemDescription: {
      fontSize: 14,
      fontFamily: Fonts.regular,
      color: colors.textSecondary,
      marginTop: 2,
    },
    menuItemDisabled: {
      opacity: 0.6,
    },
    textDisabled: {
      color: colors.textSecondary,
    },
    loadingText: {
      fontSize: 14,
      fontFamily: Fonts.medium,
      color: colors.textSecondary,
      fontStyle: 'italic',
    },
    modalContent: {
      alignItems: 'center',
    },
    modalEmoji: {
      fontSize: 48,
      marginBottom: Layout.spacing.md,
    },
    modalTitle: {
      fontSize: Fonts.sizes.xl,
      fontWeight: 'bold',
      color: colors.text,
      textAlign: 'center',
      marginBottom: Layout.spacing.sm,
    },
    modalMessage: {
      fontSize: Fonts.sizes.md,
      color: colors.textSecondary,
      textAlign: 'center',
      lineHeight: 22,
      marginBottom: Layout.spacing.lg,
    },
    modalButton: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingVertical: Layout.spacing.md,
      paddingHorizontal: Layout.spacing.xl,
      alignItems: 'center',
      minWidth: 100,
    },
    modalButtonText: {
      color: colors.white,
      fontSize: Fonts.sizes.md,
      fontWeight: 'bold',
    },
  });

  const handleRestartTutorial = () => {
    setShowResetConfirmation(true);
  };

  const performRestart = async () => {
    try {
      setIsResetting(true);
      // No success modal on purpose. `restartTutorial()` navigates to the tabs
      // and opens onboarding, so the confirmation IS the onboarding appearing.
      // Setting modal state here would arm an RN <Modal> on a tab screen the
      // user has already left: it stays "open" through the whole onboarding and
      // fires the next time they visit Settings, as a leftover from an action
      // finished long ago. Onboarding also depends on RN modals never
      // overlapping (see technical-guides:Tutorial.md, rule 1).
      await restartTutorial();
      await clearCrashData();
    } catch (error) {
      console.error('Failed to restart tutorial:', error);
      setErrorMessage('Failed to restart tutorial. Please try again.');
      setShowErrorModal(true);
    } finally {
      setIsResetting(false);
    }
  };

  // Loading demo data WIPES every real table first (marketingDemoDataService
  // .clearDemoData → DELETE FROM 28 tables, no backup). Never run it straight
  // from a button press — always via the destructive confirmation below (N-9.2).
  const requestLoadMarketingDemoData = (seedLocale?: 'en' | 'de' | 'es') => {
    setPendingDemoLocale(seedLocale ?? null);
    setShowLoadDemoConfirmation(true);
  };

  const handleLoadMarketingDemoData = async (seedLocale?: 'en' | 'de' | 'es') => {
    try {
      setIsLoadingMarketingDemo(true);
      const { loadMarketingDemoData } = await import('@/src/services/marketingDemoDataService');
      const currentAppLanguage = getCurrentLanguage();
      const locale = seedLocale ?? (currentAppLanguage === 'de' || currentAppLanguage === 'es' ? currentAppLanguage : 'en');
      const result = await loadMarketingDemoData(locale);

      await Promise.all([
        habitActions.loadHabits(),
        goalActions.loadGoals(),
        gratitudeActions.forceRefresh(),
        refreshAchievements(),
      ]);

      setIsMarketingDemoMode(true);
      setSuccessMessage(
        `${result.locale.toUpperCase()} marketing demo loaded: ${result.habits} habits, ${result.goals} goals, ${result.journalEntries} journal entries, and ${result.achievements} achievements.`
      );
      setShowSuccessModal(true);
    } catch (error) {
      console.error('Failed to load marketing demo data:', error);
      setErrorMessage('Failed to load marketing demo data. Please try again.');
      setShowErrorModal(true);
    } finally {
      setIsLoadingMarketingDemo(false);
    }
  };

  const handleDisableMarketingDemoMode = async () => {
    try {
      await setMarketingDemoModeEnabled(false);
      setIsMarketingDemoMode(false);
      setSuccessMessage('Marketing demo mode disabled. AdMob banners will show again.');
      setShowSuccessModal(true);
    } catch (error) {
      console.error('Failed to disable marketing demo mode:', error);
      setErrorMessage('Failed to disable marketing demo mode. Please try again.');
      setShowErrorModal(true);
    }
  };

  const handleClearMarketingDemoData = async () => {
    try {
      setIsClearingMarketingDemo(true);
      const { clearMarketingDemoData } = await import('@/src/services/marketingDemoDataService');
      await clearMarketingDemoData();

      await Promise.all([
        habitActions.loadHabits(),
        goalActions.loadGoals(),
        gratitudeActions.forceRefresh(),
        refreshAchievements(),
      ]);

      setIsMarketingDemoMode(false);
      setSuccessMessage('Marketing demo data cleared. The app is back to an empty clean state.');
      setShowSuccessModal(true);
    } catch (error) {
      console.error('Failed to clear marketing demo data:', error);
      setErrorMessage('Failed to clear marketing demo data. Please try again.');
      setShowErrorModal(true);
    } finally {
      setIsClearingMarketingDemo(false);
      setShowClearDemoConfirmation(false);
    }
  };

  // In-app browser sheet, so the user stays in SelfRise; the system browser is
  // only the fallback if the sheet cannot open.
  const handleOpenPrivacyPolicy = async () => {
    try {
      const WebBrowser = require('expo-web-browser') as typeof import('expo-web-browser');
      await WebBrowser.openBrowserAsync(PRIVACY_POLICY_URL);
    } catch (error) {
      console.warn('In-app browser unavailable, opening the system browser:', error);
      Linking.openURL(PRIVACY_POLICY_URL).catch(linkError =>
        console.error('Failed to open the privacy policy:', linkError)
      );
    }
  };

  // --- Crash test (EXPO_PUBLIC_ENABLE_CRASH_TEST=true only) ---------------------
  const handleShowCrashStatus = async () => {
    try {
      const { CrashReportingService } = await import('@/src/services/crashReportingService');
      const status = await CrashReportingService.getStatus();
      setSuccessMessage(describeCrashStatus(status, isDevelopmentSession()));
      setShowSuccessModal(true);
    } catch (error) {
      console.error('Failed to read the Crashlytics status:', error);
      setErrorMessage('Failed to read the Crashlytics status.');
      setShowErrorModal(true);
    }
  };

  const handleSendHandledCrashError = async () => {
    try {
      const { CrashReportingService } = await import('@/src/services/crashReportingService');
      CrashReportingService.recordError(new Error('Crash test: handled error'), 'crash_test_handled');
      setSuccessMessage(
        'Handled error recorded. It shows up in Crashlytics as a non-fatal after the next launch.'
      );
      setShowSuccessModal(true);
    } catch (error) {
      console.error('Failed to record the handled test error:', error);
      setErrorMessage('Failed to record the handled test error.');
      setShowErrorModal(true);
    }
  };

  const handleForceCrash = async () => {
    setShowCrashTestConfirmation(false);
    try {
      const { CrashReportingService } = await import('@/src/services/crashReportingService');
      // Let the confirmation close first, so the app dies from a clean screen.
      setTimeout(() => CrashReportingService.testCrash(), 400);
    } catch (error) {
      console.error('Failed to force the test crash:', error);
    }
  };

  const handleLanguageChange = async (language: 'en' | 'de' | 'es') => {
    try {
      await changeLanguage(language);
      setCurrentLanguage(language);
    } catch (error) {
      console.error('Failed to change language:', error);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={[]}>
      {/* Top row (E3): the level badge (E7) and the screen's buttons come here. */}
      <TopRow />
      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {/* Notifications Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('settings.notifications')}</Text>
          <NotificationSettings bottomInset={80} />
        </View>

        {/* Appearance Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('settings.appearance')}</Text>

          {/* Light Mode */}
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => setThemeMode('light')}
          >
            <View style={styles.menuItemLeft}>
              <Ionicons name="sunny" size={24} color={colors.primary} />
              <Text style={styles.menuItemText}>{t('settings.lightMode')}</Text>
            </View>
            {themeMode === 'light' && (
              <Ionicons name="checkmark-circle" size={24} color={colors.success} />
            )}
          </TouchableOpacity>

          {/* Dark Mode */}
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => setThemeMode('dark')}
          >
            <View style={styles.menuItemLeft}>
              <Ionicons name="moon" size={24} color={colors.primary} />
              <Text style={styles.menuItemText}>{t('settings.darkMode')}</Text>
            </View>
            {themeMode === 'dark' && (
              <Ionicons name="checkmark-circle" size={24} color={colors.success} />
            )}
          </TouchableOpacity>

          {/* System Auto */}
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => setThemeMode('system')}
          >
            <View style={styles.menuItemLeft}>
              <Ionicons name="phone-portrait" size={24} color={colors.primary} />
              <View style={styles.menuItemTextContainer}>
                <Text style={styles.menuItemText}>{t('settings.systemAuto')}</Text>
                <Text style={styles.menuItemDescription}>
                  {t('settings.systemAutoDescription')}
                </Text>
              </View>
            </View>
            {themeMode === 'system' && (
              <Ionicons name="checkmark-circle" size={24} color={colors.success} />
            )}
          </TouchableOpacity>
        </View>

        {/* Feedback Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('settings.feedback')}</Text>
          <View style={styles.menuItem}>
            <View style={styles.menuItemLeft}>
              <Ionicons name="phone-portrait-outline" size={24} color={colors.primary} />
              <View style={styles.menuItemTextContainer}>
                <Text style={styles.menuItemText}>{t('settings.hapticFeedback')}</Text>
                <Text style={styles.menuItemDescription}>
                  {t('settings.hapticFeedbackDescription')}
                </Text>
              </View>
            </View>
            <Switch
              value={hapticsEnabled}
              onValueChange={handleHapticsToggle}
              trackColor={{ false: colors.textSecondary, true: colors.primary }}
              thumbColor={colors.white}
            />
          </View>
        </View>

        {/* Language Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('settings.language')}</Text>

          {/* English */}
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => handleLanguageChange('en')}
          >
            <View style={styles.menuItemLeft}>
              <Text style={{ fontSize: 24, marginRight: 12 }}>🇬🇧</Text>
              <Text style={styles.menuItemText}>{t('settings.languageEnglish')}</Text>
            </View>
            {currentLanguage === 'en' && (
              <Ionicons name="checkmark-circle" size={24} color={colors.success} />
            )}
          </TouchableOpacity>

          {/* German (Deutsch) */}
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => handleLanguageChange('de')}
          >
            <View style={styles.menuItemLeft}>
              <Text style={{ fontSize: 24, marginRight: 12 }}>🇩🇪</Text>
              <Text style={styles.menuItemText}>{t('settings.languageGerman')}</Text>
            </View>
            {currentLanguage === 'de' && (
              <Ionicons name="checkmark-circle" size={24} color={colors.success} />
            )}
          </TouchableOpacity>

          {/* Spanish (Español) */}
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => handleLanguageChange('es')}
          >
            <View style={styles.menuItemLeft}>
              <Text style={{ fontSize: 24, marginRight: 12 }}>🇪🇸</Text>
              <Text style={styles.menuItemText}>{t('settings.languageSpanish')}</Text>
            </View>
            {currentLanguage === 'es' && (
              <Ionicons name="checkmark-circle" size={24} color={colors.success} />
            )}
          </TouchableOpacity>
        </View>

        {/* Tutorial */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('settings.tutorial')}</Text>

          {/* Optional depth. Onboarding stays short for everyone; whoever wants
              the whole picture can read it here instead of being walked through
              it on first launch. */}
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => router.push('/how-it-works' as any)}
            accessibilityRole="button"
          >
            <View style={styles.menuItemLeft}>
              <Ionicons name="help-circle" size={24} color={colors.primary} />
              <View style={styles.menuItemTextContainer}>
                <Text style={styles.menuItemText}>{t('settings.howItWorks')}</Text>
                <Text style={styles.menuItemDescription}>
                  {t('settings.howItWorksDescription')}
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.menuItem, isResetting && styles.menuItemDisabled]}
            onPress={handleRestartTutorial}
            disabled={isResetting}
          >
            <View style={styles.menuItemLeft}>
              <Ionicons
                name="refresh-circle"
                size={24}
                color={isResetting ? colors.textSecondary : colors.warning}
              />
              <View style={styles.menuItemTextContainer}>
                <Text style={[styles.menuItemText, isResetting && styles.textDisabled]}>
                  {t('settings.tutorialReset')}
                </Text>
                <Text style={[styles.menuItemDescription, isResetting && styles.textDisabled]}>
                  {t('settings.tutorialResetDescription')}
                </Text>
              </View>
            </View>
            {!isResetting && (
              <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
            )}
            {isResetting && (
              <Text style={styles.loadingText}>{t('settings.resetting')}</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Privacy */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('settings.privacy')}</Text>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={handleOpenPrivacyPolicy}
            accessibilityRole="link"
          >
            <View style={styles.menuItemLeft}>
              <Ionicons name="shield-checkmark" size={24} color={colors.primary} />
              <View style={styles.menuItemTextContainer}>
                <Text style={styles.menuItemText}>{t('settings.privacyPolicy')}</Text>
                <Text style={styles.menuItemDescription}>
                  {t('settings.privacyPolicyDescription')}
                </Text>
              </View>
            </View>
            <Ionicons name="open-outline" size={20} color={colors.textSecondary} />
          </TouchableOpacity>

          {privacyOptionsRequired && (
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => void showPrivacyOptionsForm()}
              accessibilityRole="button"
            >
              <View style={styles.menuItemLeft}>
                <Ionicons name="options" size={24} color={colors.primary} />
                <View style={styles.menuItemTextContainer}>
                  <Text style={styles.menuItemText}>{t('settings.privacySettings')}</Text>
                  <Text style={styles.menuItemDescription}>
                    {t('settings.privacySettingsDescription')}
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Internal tool, never in a store build (src/config/designLab.ts). Like the
            marketing demo tools it is English-only on purpose. */}
        {SHOW_DESIGN_LAB && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Design Lab</Text>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => router.push('/design-lab' as any)}
              accessibilityRole="button"
            >
              <View style={styles.menuItemLeft}>
                <Ionicons name="color-palette" size={24} color={colors.primary} />
                <View style={styles.menuItemTextContainer}>
                  <Text style={styles.menuItemText}>Test design</Text>
                  <Text style={styles.menuItemDescription}>
                    Playground for the new look. Mock data only — nothing here touches your habits, XP or settings.
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
        )}

        {/* Plan D-6 (E18): play the challenge moments — development builds only,
            English like the other developer tools. Sends events, changes no data. */}
        {__DEV__ && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Challenge moments (developer)</Text>
            {DEV_CHALLENGE_MOMENTS.map(item => (
              <TouchableOpacity
                key={item.id}
                style={styles.menuItem}
                onPress={() => {
                  void playDevChallengeMoment(item.id).then(played => {
                    if (!played) Alert.alert('No challenge this month', 'The moments are built from the current challenge.');
                  });
                }}
                accessibilityRole="button"
              >
                <View style={styles.menuItemLeft}>
                  <Ionicons name="flag" size={24} color={colors.primary} />
                  <View style={styles.menuItemTextContainer}>
                    <Text style={styles.menuItemText}>{item.label}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {ENABLE_CRASH_TEST_TOOLS && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Crash test (developer)</Text>

            <TouchableOpacity style={styles.menuItem} onPress={handleShowCrashStatus}>
              <View style={styles.menuItemLeft}>
                <Ionicons name="pulse" size={24} color={colors.primary} />
                <View style={styles.menuItemTextContainer}>
                  <Text style={styles.menuItemText}>Show Crashlytics status</Text>
                  <Text style={styles.menuItemDescription}>
                    Whether collection was ON when the app launched, and whether a forced crash can be expected to arrive. Do this first.
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem} onPress={handleSendHandledCrashError}>
              <View style={styles.menuItemLeft}>
                <Ionicons name="warning-outline" size={24} color={colors.warning} />
                <View style={styles.menuItemTextContainer}>
                  <Text style={styles.menuItemText}>Record a handled error</Text>
                  <Text style={styles.menuItemDescription}>
                    Sends a harmless non-fatal test error. The app keeps running.
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem} onPress={() => setShowCrashTestConfirmation(true)}>
              <View style={styles.menuItemLeft}>
                <Ionicons name="skull-outline" size={24} color={colors.error} />
                <View style={styles.menuItemTextContainer}>
                  <Text style={styles.menuItemText}>Force a crash</Text>
                  <Text style={styles.menuItemDescription}>
                    Kills the app on purpose. Open it again afterwards; the report reaches Firebase within a few minutes. Launch from the home screen, not from Xcode.
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
        )}

        {ENABLE_MARKETING_DEMO_TOOLS && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Marketing Demo</Text>
            <TouchableOpacity
              style={[styles.menuItem, isLoadingMarketingDemo && styles.menuItemDisabled]}
              onPress={() => requestLoadMarketingDemoData()}
              disabled={isLoadingMarketingDemo}
            >
              <View style={styles.menuItemLeft}>
                <Ionicons
                  name="sparkles"
                  size={24}
                  color={isLoadingMarketingDemo ? colors.textSecondary : colors.primary}
                />
                <View style={styles.menuItemTextContainer}>
                  <Text style={[styles.menuItemText, isLoadingMarketingDemo && styles.textDisabled]}>
                    {isMarketingDemoMode ? 'Reload Marketing Demo Data' : 'Load Marketing Demo Data'}
                  </Text>
                  <Text style={[styles.menuItemDescription, isLoadingMarketingDemo && styles.textDisabled]}>
                    Uses the current app language for screenshot-ready habits, goals, journal entries, XP, achievements, and Smart Make-up history.
                  </Text>
                </View>
              </View>
              {isLoadingMarketingDemo ? (
                <Text style={styles.loadingText}>Loading...</Text>
              ) : (
                <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.menuItem, isLoadingMarketingDemo && styles.menuItemDisabled]}
              onPress={() => requestLoadMarketingDemoData('de')}
              disabled={isLoadingMarketingDemo}
            >
              <View style={styles.menuItemLeft}>
                <Text style={{ fontSize: 24, marginRight: 12 }}>🇩🇪</Text>
                <View style={styles.menuItemTextContainer}>
                  <Text style={[styles.menuItemText, isLoadingMarketingDemo && styles.textDisabled]}>
                    Load German Demo Data
                  </Text>
                  <Text style={[styles.menuItemDescription, isLoadingMarketingDemo && styles.textDisabled]}>
                    Force-replaces habits, goals, journal entries, and challenge text with German screenshot data.
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.menuItem, isLoadingMarketingDemo && styles.menuItemDisabled]}
              onPress={() => requestLoadMarketingDemoData('es')}
              disabled={isLoadingMarketingDemo}
            >
              <View style={styles.menuItemLeft}>
                <Text style={{ fontSize: 24, marginRight: 12 }}>🇪🇸</Text>
                <View style={styles.menuItemTextContainer}>
                  <Text style={[styles.menuItemText, isLoadingMarketingDemo && styles.textDisabled]}>
                    Load Spanish Demo Data
                  </Text>
                  <Text style={[styles.menuItemDescription, isLoadingMarketingDemo && styles.textDisabled]}>
                    Force-replaces habits, goals, journal entries, and challenge text with Spanish screenshot data.
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.menuItem, isClearingMarketingDemo && styles.menuItemDisabled]}
              onPress={() => setShowClearDemoConfirmation(true)}
              disabled={isClearingMarketingDemo}
            >
              <View style={styles.menuItemLeft}>
                <Ionicons
                  name="trash-outline"
                  size={24}
                  color={isClearingMarketingDemo ? colors.textSecondary : colors.error}
                />
                <View style={styles.menuItemTextContainer}>
                  <Text style={[styles.menuItemText, isClearingMarketingDemo && styles.textDisabled]}>
                    Clear Marketing Demo Data
                  </Text>
                  <Text style={[styles.menuItemDescription, isClearingMarketingDemo && styles.textDisabled]}>
                    Removes the seeded demo habits, goals, journal entries, XP, achievements, and challenge data.
                  </Text>
                </View>
              </View>
              {isClearingMarketingDemo ? (
                <Text style={styles.loadingText}>Clearing...</Text>
              ) : (
                <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
              )}
            </TouchableOpacity>

            {isMarketingDemoMode && (
              <TouchableOpacity
                style={styles.menuItem}
                onPress={handleDisableMarketingDemoMode}
              >
                <View style={styles.menuItemLeft}>
                  <Ionicons name="eye-outline" size={24} color={colors.warning} />
                  <View style={styles.menuItemTextContainer}>
                    <Text style={styles.menuItemText}>Disable Marketing Demo Mode</Text>
                    <Text style={styles.menuItemDescription}>
                      Keeps the demo data, but turns AdMob banners back on.
                    </Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>

      {/* AdMob Banner - Fixed at bottom */}
      <View style={styles.bannerContainer}>
        <AdBanner />
      </View>

      <ConfirmationModal
        visible={showCrashTestConfirmation}
        onClose={() => setShowCrashTestConfirmation(false)}
        onConfirm={handleForceCrash}
        title="Force a crash?"
        message="The app will close immediately. Open it again and check Firebase → Crashlytics in a few minutes."
        confirmText="Crash the app"
        cancelText={t('settings.cancel')}
        confirmButtonColor={colors.error}
        emoji="💥"
      />

      {/* Reset Confirmation Modal */}
      <ConfirmationModal
        visible={showResetConfirmation}
        onClose={() => setShowResetConfirmation(false)}
        onConfirm={performRestart}
        title={t('settings.tutorialResetConfirmTitle')}
        message={t('settings.tutorialResetConfirmMessage')}
        confirmText={t('settings.reset')}
        cancelText={t('settings.cancel')}
        confirmButtonColor={colors.warning}
        emoji="🔄"
      />

      <ConfirmationModal
        visible={showClearDemoConfirmation}
        onClose={() => setShowClearDemoConfirmation(false)}
        onConfirm={handleClearMarketingDemoData}
        title="Clear ALL data?"
        message={
          "⚠️ This WIPES EVERY table — demo data AND anything real that is still there: " +
          "habits, completions, goals, progress, journal entries, streak, XP, achievements " +
          "and challenges.\n\nThere is NO backup and NO undo — the app will be left empty. " +
          "It also turns AdMob banners back on."
        }
        confirmText="Wipe everything"
        cancelText={t('settings.cancel')}
        confirmButtonColor={colors.error}
        emoji="🗑️"
      />

      {/* N-9.2: loading demo data is destructive — it deletes every real row
          first and there is no backup. Confirm explicitly, every time. */}
      <ConfirmationModal
        visible={showLoadDemoConfirmation}
        onClose={() => {
          setShowLoadDemoConfirmation(false);
          setPendingDemoLocale(null);
        }}
        onConfirm={() => {
          const locale = pendingDemoLocale;
          setShowLoadDemoConfirmation(false);
          setPendingDemoLocale(null);
          handleLoadMarketingDemoData(locale ?? undefined);
        }}
        title="Delete ALL your data and load demo?"
        message={
          "⚠️ Loading the marketing demo FIRST DELETES everything currently in the app: " +
          "habits, completions, goals, progress, journal entries, streak, XP, achievements " +
          "and challenges.\n\nThere is NO backup and NO undo. Turning demo mode off later " +
          "does NOT bring your data back — it only empties the app again.\n\n" +
          "Only continue on a device with no real data you care about."
        }
        confirmText="Delete my data & load demo"
        cancelText={t('settings.cancel')}
        confirmButtonColor={colors.error}
        emoji="⚠️"
      />

      {/* Success Modal */}
      <BaseModal
        visible={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
        showCloseButton={false}
      >
        <View style={styles.modalContent}>
          <Text style={styles.modalEmoji}>✅</Text>
          <Text style={styles.modalTitle}>{t('settings.success')}</Text>
          <Text style={styles.modalMessage}>{successMessage}</Text>
          <TouchableOpacity
            style={styles.modalButton}
            onPress={() => setShowSuccessModal(false)}
          >
            <Text style={styles.modalButtonText}>{t('common.ok')}</Text>
          </TouchableOpacity>
        </View>
      </BaseModal>

      {/* Error Modal */}
      <BaseModal
        visible={showErrorModal}
        onClose={() => setShowErrorModal(false)}
        showCloseButton={false}
      >
        <View style={styles.modalContent}>
          <Text style={styles.modalEmoji}>❌</Text>
          <Text style={styles.modalTitle}>{t('settings.errorTitle')}</Text>
          <Text style={styles.modalMessage}>{errorMessage}</Text>
          <TouchableOpacity
            style={styles.modalButton}
            onPress={() => setShowErrorModal(false)}
          >
            <Text style={styles.modalButtonText}>{t('common.ok')}</Text>
          </TouchableOpacity>
        </View>
      </BaseModal>

    </SafeAreaView>
  );
}
