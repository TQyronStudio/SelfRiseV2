/**
 * "How SelfRise works" (migration E22a; from the Design Lab's HowItWorksConcept,
 * kolo 47, lab debt L-3) — the one page that explains what happens out of sight.
 *
 * - Only the hidden mechanics; what a screen shows is not repeated. Seven
 *   sections in the order a user meets them (RULE_SECTIONS in helpTopics.ts).
 * - Each rule is a short title and one or two plain sentences: the SAME
 *   `help.rules.*` texts a quiet "i" opens where the rule acts — one text, two
 *   places. Every number is the app's own constant passed in (ruleParams), so the
 *   page cannot drift from what the app pays.
 * - Four small, still pictures where a picture explains faster than a sentence
 *   (the make-up week, the bonus road, the harmony days, the six chapters). They
 *   are decoration for a screen reader — the sentence carries the meaning. They
 *   live in components/ui/rulePictures.tsx: the help sheet shows the same ones.
 * - `?section=<id>` opens the page at that section (D-10: "All the rules" from a
 *   help sheet). It scrolls once the page has slid in; reduce motion: at once.
 * - No entrance per section: the page slides in, that is the motion.
 *
 * Opened from Settings, the end of onboarding and a help sheet's "All the rules".
 */
import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';
import { space } from '@/src/design/tokens';
import { parseRuleSection, RULE_SECTIONS, RuleSectionId } from '@/src/constants/helpTopics';
import { contentColumn } from '@/src/utils/layout';
import {
  AppText,
  Divider,
  IconBadge,
  PageTopBar,
  PageTopSpace,
  RulePicture,
  ruleParams,
  Surface,
} from '@/src/components/ui';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

/** The page slides in this long before it scrolls to a linked section. */
const FOCUS_AFTER_MS = 320;

export function HowItWorksScreen() {
  const { c } = useDesign();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const params = useLocalSearchParams<{ section?: string }>();
  const focus = parseRuleSection(params.section);
  const and = t('help.page.and');

  const look = useMemo<Record<RuleSectionId, { icon: IoniconName; color: string }>>(
    () => ({
      habits: { icon: 'checkmark-done', color: c.habit.green },
      journal: { icon: 'create-outline', color: c.habit.pink },
      goals: { icon: 'flag-outline', color: c.habit.orange },
      levels: { icon: 'ribbon-outline', color: c.rewardText },
      multiplier: { icon: 'flash', color: c.rewardText },
      challenge: { icon: 'calendar-outline', color: c.primary },
      trophies: { icon: 'trophy-outline', color: c.rewardText },
    }),
    [c]
  );

  const scrollRef = useRef<ScrollView>(null);
  // Where each section sits, and which `?section=` was already scrolled to. A
  // link can arrive while the page is open (a deep link with another section):
  // the sections are laid out already, so the scroll must not wait for onLayout.
  const sectionY = useRef<Partial<Record<RuleSectionId, number>>>({});
  const scrolledTo = useRef<RuleSectionId | null>(null);
  const slidIn = useRef(false);
  const scrollToFocus = useCallback(() => {
    if (!focus || scrolledTo.current === focus) return;
    const y = sectionY.current[focus];
    if (y === undefined) return;
    scrolledTo.current = focus;
    // The first time after the page has slid in: a scroll during the slide reads
    // as a jump. Later links scroll at once.
    const delay = reducedMotion || slidIn.current ? 0 : FOCUS_AFTER_MS;
    setTimeout(
      () =>
        // The heading lands below the status strip (insets.top), with a little air.
        scrollRef.current?.scrollTo({
          y: Math.max(0, y - insets.top - space.lg),
          animated: !reducedMotion,
        }),
      delay
    );
  }, [focus, reducedMotion, insets.top]);
  useEffect(scrollToFocus, [scrollToFocus]);
  useEffect(() => {
    const id = setTimeout(() => {
      slidIn.current = true;
    }, FOCUS_AFTER_MS);
    return () => clearTimeout(id);
  }, []);

  return (
    <View style={[styles.flex, { backgroundColor: c.canvas }]}>
      <ScrollView
        ref={scrollRef}
        style={styles.flex}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          contentColumn,
          styles.column,
          { paddingTop: insets.top, paddingBottom: insets.bottom + space.xxl },
        ]}
      >
        <PageTopSpace />
        <View accessibilityRole="header">
          <AppText variant="display" style={styles.title}>
            {t('help.page.title')}
          </AppText>
        </View>
        <AppText variant="body" tone="muted" style={styles.intro}>
          {t('help.page.intro')}
        </AppText>

        {RULE_SECTIONS.map(section => (
          <View
            key={section.id}
            onLayout={e => {
              sectionY.current[section.id] = e.nativeEvent.layout.y;
              if (section.id === focus) scrollToFocus();
            }}
          >
            <Surface style={styles.section}>
              <View style={styles.sectionHead} accessibilityRole="header">
                <IconBadge icon={look[section.id].icon} color={look[section.id].color} size={36} />
                <AppText variant="titleSm" style={styles.sectionTitle}>
                  {t(`help.page.sections.${section.id}`)}
                </AppText>
              </View>
              {section.rules.map((id, i) => {
                const values = ruleParams(id, and);
                return (
                  <View key={id}>
                    {i > 0 && <Divider style={styles.divider} />}
                    <View style={i === 0 ? styles.firstRule : null}>
                      <AppText variant="bodyStrong">{t(`help.rules.${id}.title`, values)}</AppText>
                      <AppText variant="label" tone="muted" style={styles.ruleText}>
                        {t(`help.rules.${id}.text`, values)}
                      </AppText>
                      <RulePicture id={id} style={styles.picture} />
                    </View>
                  </View>
                );
              })}
            </Surface>
          </View>
        ))}

        <AppText variant="caption" tone="faint" style={styles.footer}>
          {t('help.page.footer')}
        </AppText>
      </ScrollView>
      {/* Content scrolls under the status bar on the canvas, never behind the clock. */}
      <View
        pointerEvents="none"
        style={[styles.statusStrip, { height: insets.top, backgroundColor: c.canvas }]}
      />
      <PageTopBar onClose={() => router.back()} label={t('common.close')} topInset={insets.top} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  column: { paddingHorizontal: space.xl },
  title: { marginTop: space.sm },
  intro: { marginTop: space.sm, marginBottom: space.sm },
  section: { marginTop: space.lg },
  sectionHead: { flexDirection: 'row', alignItems: 'center' },
  sectionTitle: { flex: 1, marginLeft: space.md },
  divider: { marginVertical: space.md },
  firstRule: { marginTop: space.md },
  ruleText: { marginTop: space.xs },
  picture: { marginTop: space.md },
  footer: { textAlign: 'center', marginTop: space.xl },
  statusStrip: { position: 'absolute', top: 0, left: 0, right: 0 },
});
