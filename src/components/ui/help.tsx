/**
 * In-place help (migration E6 for the habit detail; from the Design Lab's
 * labHelp.tsx, kolo 48). A quiet "i" next to a rule that is not visible on
 * screen opens a bottom sheet with the rule in words.
 *
 * - The "i" is in the text's own faint grey with a 44 pt hit area — not a "?"
 *   that reads like a question the user failed.
 * - The texts are the `help.rules.*` keys: the same ones the "How SelfRise
 *   works" page shows (E22, plan 7.10) — one text, two places — with the same
 *   picture (rulePictures.tsx). "All the rules" closes the sheet first, then
 *   opens that page at the topic's section (`?section=`, D-10).
 * - Topics come one by one with their screens (7.10): makeUp (E6), multiplier
 *   (E9), journalDay + frozen (E12), pace (E15), stars (E17).
 */
import React, { createContext, ReactNode, useContext, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';
import { radius, space } from '@/src/design/tokens';
import { HELP_TOPICS, HelpTopic } from '@/src/constants/helpTopics';
import { ruleParams } from '@/src/constants/helpRuleParams';
import { AppText, Divider, PressableScale } from './primitives';
import { RulePicture } from './rulePictures';
import { BottomSheet } from './sheets';

export type { HelpTopic };
export { ruleParams };

/**
 * The page that hosts help sheets (E12 review fix). A BottomSheet is not a
 * portal: drawn next to the "i" it would be laid out against that small box
 * (and clipped by its card). Wrap a page's content in <HelpHost>: every
 * HelpLink inside opens ONE sheet at the page's level. Without a host the
 * link keeps drawing its own sheet (for a link whose parent is the page).
 */
const HelpHostContext = createContext<((topic: HelpTopic) => void) | null>(null);

export function HelpHost({
  bottomInset,
  children,
}: {
  bottomInset: number;
  children: ReactNode;
}) {
  const [topic, setTopic] = useState<HelpTopic | null>(null);
  return (
    <HelpHostContext.Provider value={setTopic}>
      {children}
      {topic && (
        <HelpSheet topic={topic} bottomInset={bottomInset} onClosed={() => setTopic(null)} />
      )}
    </HelpHostContext.Provider>
  );
}

export function HelpLink({
  topic,
  bottomInset,
  onOpen,
}: {
  topic: HelpTopic;
  /** Room at the bottom the sheet must stay above (banner). */
  bottomInset: number;
  /**
   * The sheet is hosted elsewhere (the level panel closes first, then the badge
   * layer opens the sheet — one thing at a time).
   */
  onOpen?: () => void;
}) {
  const { c } = useDesign();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const host = useContext(HelpHostContext);
  return (
    <>
      <PressableScale
        onPress={() =>
          onOpen ? onOpen() : host ? host(topic) : setOpen(true)
        }
        pressScale={0.88}
        accessibilityLabel={t(`help.topics.${topic}`)}
        style={styles.link}
      >
        <Ionicons
          name="information-circle-outline"
          size={18}
          color={c.textFaint}
        />
      </PressableScale>
      {open && (
        <HelpSheet
          topic={topic}
          bottomInset={bottomInset}
          onClosed={() => setOpen(false)}
        />
      )}
    </>
  );
}

export function HelpSheet({
  topic,
  bottomInset,
  onClosed,
}: {
  topic: HelpTopic;
  bottomInset: number;
  onClosed: () => void;
}) {
  const { c } = useDesign();
  const { t } = useI18n();
  const and = t('help.page.and');
  const { rules, section } = HELP_TOPICS[topic];
  return (
    <BottomSheet
      bottomInset={bottomInset}
      onClosed={onClosed}
      label={t('common.close')}
    >
      {dismiss => (
        // Long rules (German, large text) scroll instead of pushing the sheet's
        // top off screen.
        <ScrollView
          style={styles.sheetScroll}
          contentContainerStyle={styles.sheet}
          showsVerticalScrollIndicator={false}
        >
          {rules.map((id, i) => (
            <View key={id}>
              {i > 0 && <Divider style={styles.divider} />}
              <AppText variant="titleSm">{t(`help.rules.${id}.title`, ruleParams(id, and, t('common.locale')))}</AppText>
              <AppText variant="body" tone="muted" style={styles.text}>
                {t(`help.rules.${id}.text`, ruleParams(id, and, t('common.locale')))}
              </AppText>
              <RulePicture id={id} style={styles.picture} />
            </View>
          ))}
          <PressableScale
            // The sheet closes first, then the page opens — one thing at a time.
            onPress={() =>
              dismiss(() => router.push(`/how-it-works?section=${section}` as never))
            }
            accessibilityRole="link"
            accessibilityLabel={t('help.allRules')}
            style={[styles.all, { backgroundColor: c.primarySoft }]}
          >
            <AppText variant="bodyStrong" tone="primary">
              {t('help.allRules')}
            </AppText>
            <Ionicons name="arrow-forward" size={18} color={c.primary} style={styles.allArrow} />
          </PressableScale>
        </ScrollView>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  link: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: -12,
  },
  sheetScroll: {
    maxHeight: 560,
  },
  sheet: {
    paddingHorizontal: space.xl,
    paddingBottom: space.lg,
  },
  divider: {
    marginVertical: space.md,
  },
  text: {
    marginTop: space.xs,
  },
  picture: {
    marginTop: space.md,
  },
  all: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: space.xl,
    borderRadius: radius.pill,
  },
  allArrow: {
    marginLeft: space.sm,
  },
});
