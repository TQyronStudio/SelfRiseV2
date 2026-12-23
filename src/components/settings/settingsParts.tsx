/**
 * The building blocks of Settings (migration E20, from the Design Lab's
 * SettingsConcept): a section title, the switch, a row (icon badge, title,
 * description, a switch or a chevron) and the group card the rows sit in.
 */
import React, { createContext, ReactNode, useContext, useMemo, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDesign } from '@/src/contexts/ThemeContext';
import { radius, space } from '@/src/design/tokens';
import { AppText, Divider, IconBadge, PressableScale, Surface } from '@/src/components/ui';

/**
 * Sheets of the Settings rows open at the PAGE's level: a BottomSheet fills its
 * parent, and the rows sit inside the scroll view (inside moving cards). A row
 * hands its sheet to the host; the host draws it over the page (same idea as
 * HelpHost). One sheet at a time; the sheet's onClosed calls `close`.
 */
const SheetContext = createContext<((sheet: ReactNode) => void) | null>(null);

export function SheetHost({ children }: { children: ReactNode }) {
  const [sheet, setSheet] = useState<ReactNode>(null);
  return (
    <SheetContext.Provider value={setSheet}>
      {children}
      {sheet}
    </SheetContext.Provider>
  );
}

export function useSheet() {
  const set = useContext(SheetContext);
  if (!set) throw new Error('useSheet needs a SheetHost above it');
  return useMemo(() => ({ open: (sheet: ReactNode) => set(sheet), close: () => set(null) }), [set]);
}

export type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

/** Badge width + gap: dividers and the time pill start where the row's text does. */
export const ROW_INDENT = 36 + space.md;

export function SectionTitle({ text }: { text: string }) {
  return (
    <AppText variant="overline" tone="muted" style={styles.title}>
      {text}
    </AppText>
  );
}

export function SettingsSwitch({
  value,
  label,
  onChange,
  disabled = false,
}: {
  value: boolean;
  label: string;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  const { c } = useDesign();
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      disabled={disabled}
      accessibilityLabel={label}
      trackColor={{ false: c.track, true: c.primary }}
      thumbColor="#FFFFFF"
      ios_backgroundColor={c.track}
      style={styles.switch}
    />
  );
}

/** The card a section's rows sit in. */
export function Group({ children }: { children: React.ReactNode }) {
  return <Surface style={styles.group}>{children}</Surface>;
}

export function RowDivider() {
  return <Divider style={{ marginLeft: ROW_INDENT }} />;
}

export function Row({
  icon,
  color,
  title,
  description,
  trailing,
  external = false,
  busy = false,
  onPress,
}: {
  icon: IoniconName;
  color: string;
  title: string;
  description?: string;
  /** A switch; without it a pressable row shows a chevron (or ↗ when external). */
  trailing?: React.ReactNode;
  /** Opens outside the app's own screens (the privacy policy). */
  external?: boolean;
  /** Working on it: the row is faded and does not take a second press. */
  busy?: boolean;
  onPress?: () => void;
}) {
  const { c } = useDesign();
  const body = (
    <>
      <IconBadge icon={icon} color={color} size={36} />
      <View style={styles.rowText}>
        <AppText variant="bodyStrong">{title}</AppText>
        {description ? (
          <AppText variant="caption" tone="muted">
            {description}
          </AppText>
        ) : null}
      </View>
      {trailing ??
        (onPress ? (
          <Ionicons name={external ? 'open-outline' : 'chevron-forward'} size={18} color={c.textFaint} />
        ) : null)}
    </>
  );
  if (!onPress) return <View style={styles.row}>{body}</View>;
  return (
    <PressableScale
      onPress={() => {
        if (!busy) onPress();
      }}
      feel={busy ? null : 'tap'}
      pressScale={0.985}
      accessibilityRole={external ? 'link' : 'button'}
      accessibilityLabel={description ? `${title}, ${description}` : title}
      style={[styles.row, busy && { opacity: 0.5 }]}
    >
      {body}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  title: {
    marginTop: space.xxl,
    marginBottom: space.sm,
    marginLeft: space.xs,
  },
  group: {
    padding: 0,
    paddingHorizontal: space.lg,
    borderRadius: radius.md + 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space.md,
    minHeight: 60,
  },
  // React Native gives a Switch alignSelf 'flex-start', which beats the row's centring.
  switch: {
    alignSelf: 'center',
  },
  rowText: {
    flex: 1,
    marginHorizontal: space.md,
  },
});
