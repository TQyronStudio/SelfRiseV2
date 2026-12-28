/**
 * One journal entry, and its "⋯" menu (migration E12, from the Design Lab's
 * journalParts; calmer since premium plan 11.7). The words lead, in the serif:
 * above them only the type's coloured icon and the time. No place number, type
 * or BONUS tag (the Today card counts the day); the ⭐ 🔥 👑 positions keep their
 * one small icon. What the eye no longer reads, the spoken label still says.
 */
import React, { memo, useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';
import { fonts, Palette, radius, space } from '@/src/design/tokens';
import { feel } from '@/src/services/feelService';
import { journalMilestoneAt, JOURNAL_DAILY_GOAL } from '@/src/utils/journalXp';
import {
  AppText,
  BottomSheet,
  InlineIcon,
  PressableScale,
} from '@/src/components/ui';
import { highlightParts } from './highlightParts';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
export type EntryType = 'gratitude' | 'self-praise';

/** Gratitude = our blue, self-praise = green — the app's existing identities. */
export function typeLook(c: Palette, type: EntryType) {
  return type === 'gratitude'
    ? { fg: c.primary, soft: c.primarySoft, fill: c.primary, icon: 'heart' as IconName }
    : { fg: c.successText, soft: c.successSoft, fill: c.success, icon: 'sparkles' as IconName };
}

interface EntryCardProps {
  id: string;
  type: EntryType;
  text: string;
  time: string;
  /** 1-based place in its day (its ⭐ 🔥 👑, and the spoken "bonus"). */
  position: number;
  /** Just written: glows twice in its type's colour as it arrives. */
  fresh: boolean;
  /** Shown before the time (search results span many days). */
  dateLabel?: string;
  /** Search term to pick out in the text. */
  term?: string;
  onMore: (id: string) => void;
}

export const EntryCard = memo(function EntryCard({
  id,
  type,
  text,
  time,
  position,
  fresh,
  dateLabel,
  term = '',
  onMore,
}: EntryCardProps) {
  const { c } = useDesign();
  const { t } = useI18n();
  const look = typeLook(c, type);
  const milestone = journalMilestoneAt(position);
  const when = dateLabel ? `${dateLabel} · ${time}` : time;
  // The icons say it to the eye; VoiceOver / TalkBack get the words.
  const spoken = [
    type === 'gratitude' ? t('journal.input.typeGratitude') : t('journal.input.typeSelfPraise'),
    when,
    ...(position > JOURNAL_DAILY_GOAL ? [t('gratitude.bonus.label')] : []),
    ...(milestone ? [t(`journal.iconNames.${milestone}`)] : []),
  ].join(', ');

  const arrive = useSharedValue(0);
  useEffect(() => {
    if (!fresh) return;
    arrive.value = withDelay(
      260,
      withSequence(
        withTiming(1, { duration: 240 }),
        withTiming(0.25, { duration: 300 }),
        withTiming(1, { duration: 240 }),
        withTiming(0, { duration: 700 })
      )
    );
  }, [fresh, arrive]);
  const arriveStyle = useAnimatedStyle(() => ({ opacity: arrive.value }));

  return (
    <View style={[styles.entry, { backgroundColor: c.surface, borderColor: c.border }]}>
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.glow,
          { borderColor: look.fill, backgroundColor: look.soft },
          arriveStyle,
        ]}
      />
      <View style={styles.head}>
        <View accessible accessibilityLabel={spoken} style={styles.meta}>
          <Ionicons name={look.icon} size={14} color={look.fg} />
          <AppText variant="caption" tone="muted" style={styles.when}>
            {when}
            {milestone ? (
              <>
                {'  '}
                <InlineIcon name={milestone} />
              </>
            ) : null}
          </AppText>
        </View>
        <PressableScale
          hitSlop={4}
          onPress={() => {
            feel('tap');
            onMore(id);
          }}
          feel={null}
          pressScale={0.85}
          accessibilityLabel={t('habits.list.more')}
          style={styles.more}
        >
          <Ionicons name="ellipsis-horizontal" size={18} color={c.textMuted} />
        </PressableScale>
      </View>
      <AppText variant="entry" style={styles.text}>
        <Highlighted text={text} term={term} />
      </AppText>
    </View>
  );
});

/** Text with the search term picked out (case-insensitive). */
function Highlighted({ text, term }: { text: string; term: string }) {
  const { c } = useDesign();
  if (!term.trim()) return <>{text}</>;
  const parts = highlightParts(text, term);
  return (
    <>
      {parts.map((part, k) =>
        part.hit ? (
          <Text
            key={k}
            style={{ fontFamily: fonts.display, color: c.primary, backgroundColor: c.primarySoft }}
          >
            {part.s}
          </Text>
        ) : (
          <Text key={k}>{part.s}</Text>
        )
      )}
    </>
  );
}

/** "⋯" on an entry → Edit / Delete. */
export function EntryActionsSheet({
  text,
  bottomInset,
  onClosed,
  onEdit,
  onDelete,
}: {
  text: string;
  bottomInset: number;
  onClosed: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { c } = useDesign();
  const { t } = useI18n();
  const rows: { icon: IconName; label: string; color: string; run: () => void }[] = [
    { icon: 'create-outline', label: t('common.edit'), color: c.text, run: onEdit },
    { icon: 'trash-outline', label: t('common.delete'), color: c.danger, run: onDelete },
  ];
  return (
    <BottomSheet bottomInset={bottomInset} onClosed={onClosed} label={t('common.cancel')}>
      {dismiss => (
        <>
          <AppText variant="body" tone="muted" numberOfLines={2} italic style={styles.quote}>
            {t('common.quoted', { text })}
          </AppText>
          {rows.map(row => (
            <PressableScale
              key={row.label}
              feel="tap"
              pressScale={0.98}
              accessibilityLabel={row.label}
              onPress={() => dismiss(row.run)}
              style={[styles.sheetRow, { borderColor: c.border }]}
            >
              <Ionicons name={row.icon} size={20} color={row.color} />
              <AppText variant="bodyStrong" style={[styles.rowLabel, { color: row.color }]}>
                {row.label}
              </AppText>
            </PressableScale>
          ))}
        </>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  entry: {
    padding: space.lg,
    paddingTop: space.md,
    borderRadius: radius.md + 4,
    borderWidth: 1,
  },
  glow: {
    borderRadius: radius.md + 3,
    borderWidth: 2,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 36,
  },
  meta: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  when: {
    flexShrink: 1,
    marginLeft: space.sm,
  },
  more: {
    width: 36,
    height: 36,
    marginLeft: 2,
    marginRight: -space.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    marginTop: space.xs,
  },
  quote: {
    marginBottom: space.sm,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  rowLabel: {
    marginLeft: space.md,
  },
});
