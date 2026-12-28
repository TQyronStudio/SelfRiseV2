/**
 * The reminders section of Settings (migration E20a, from the Design Lab's
 * SettingsConcept): the "notifications disabled" banner, then the afternoon and
 * the evening reminder — a switch, and the time under it while it is on.
 *
 * - A change shows at once; it is stored and scheduled by `applyReminderChange`.
 *   When that fails, the switch / time springs back and a ProblemNote says what
 *   did not happen, with "Try again" (plan 7.9 — no system alerts).
 * - Turning a reminder on without permission asks for it; granted, the reminder
 *   turns on right away. Refused (or never askable again), a ConfirmSheet offers
 *   the phone's settings: "Open Settings" / "Not now".
 * - Time: a sheet with the native spinner on iOS (stored when the sheet closes,
 *   if it changed); Android's own time dialog.
 * - The permission state refreshes when the app comes back (from the phone's
 *   settings, for example).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useClock } from '@/src/hooks/useClock';
import { useI18n } from '@/src/hooks/useI18n';
import { fonts, radius, space } from '@/src/design/tokens';
import {
  AppText,
  BottomSheet,
  ConfirmSheet,
  IconBadge,
  PressableScale,
  Surface,
  useProblemNote,
} from '@/src/components/ui';
import {
  notificationScheduler,
  notificationService,
  progressAnalyzer,
} from '@/src/services/notifications';
import {
  applyReminderChange,
  ReminderChange,
  ReminderIO,
  ReminderKind,
  reminderOf,
  withReminder,
} from '@/src/services/notifications/reminderChange';
import {
  NotificationPermissionStatus,
  NotificationSettings as NotificationSettingsType,
} from '@/src/types/notification';
import {
  Group,
  IoniconName,
  Row,
  ROW_INDENT,
  RowDivider,
  SettingsSwitch,
  useSheet,
} from './settingsParts';

const io: ReminderIO = {
  save: updates => notificationScheduler.updateSettings(updates),
  schedule: async (kind, enabled, time) => {
    if (kind === 'afternoon') {
      await notificationScheduler.scheduleAfternoonReminder(enabled, time);
      return;
    }
    // The evening reminder picks its message from today's progress.
    const progress = enabled
      ? await progressAnalyzer.analyzeDailyProgress()
      : undefined;
    await notificationScheduler.scheduleEveningReminder(
      enabled,
      time,
      progress
    );
  },
};

type Load = 'loading' | 'error' | 'ready';

export function NotificationSettings({ bottomInset }: { bottomInset: number }) {
  const { t } = useI18n();
  const { clock, is24Hour } = useClock();
  const { c, mode } = useDesign();
  const { showProblem } = useProblemNote();
  const sheet = useSheet();
  const [load, setLoad] = useState<Load>('loading');
  const [settings, setSettings] = useState<NotificationSettingsType | null>(
    null
  );
  const [permission, setPermission] =
    useState<NotificationPermissionStatus | null>(null);
  // One change at a time (switches and times wait): the scheduler rewrites the
  // whole settings object and cancels/re-creates the evening series, so two
  // changes running together could mix their results.
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const busyKind = useRef<ReminderKind | null>(null);
  // The newest settings for handlers that run after an await.
  const latest = useRef<NotificationSettingsType | null>(null);
  latest.current = settings;
  // t / showProblem change identity with the language: read them from refs so
  // the loader stays stable (a language switch must not reload the section).
  const tRef = useRef(t);
  tRef.current = t;
  const problemRef = useRef(showProblem);
  problemRef.current = showProblem;
  const loaded = useRef(false);
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
    },
    []
  );

  const loadData = useCallback(async () => {
    // Only the first load shows the quiet placeholder; a retry keeps the screen.
    if (!loaded.current) setLoad('loading');
    try {
      await notificationService.initialize();
      const [permissions, stored] = await Promise.all([
        notificationService.getPermissionStatus(),
        notificationScheduler.getSettings(),
      ]);
      if (!alive.current) return;
      setPermission(permissions);
      setSettings(stored);
      loaded.current = true;
      setLoad('ready');
    } catch (error) {
      console.error('[NotificationSettings] Failed to load:', error);
      if (!alive.current) return;
      setLoad('error');
      problemRef.current({
        message: tRef.current('settings.reminders.loadFailed'),
        retry: () => void loadData(),
      });
    }
  }, []);

  /** Schedules the reminders stored as on (after the permission arrives). */
  const scheduleEnabled = useCallback(() => {
    const current = latest.current;
    if (!current) return;
    for (const kind of ['afternoon', 'evening'] as const) {
      const reminder = reminderOf(current, kind);
      // A reminder that is changing right now schedules itself.
      if (reminder.enabled && busyKind.current !== kind) {
        io.schedule(kind, true, reminder.time).catch(error =>
          console.error(
            '[NotificationSettings] Failed to schedule after the permission:',
            error
          )
        );
      }
    }
  }, []);

  const granted = useRef<boolean | null>(null);
  granted.current = permission?.granted ?? null;

  // Back from the phone's settings: the banner follows, and reminders that
  // were already on are scheduled once the permission is there.
  const refreshPermission = useCallback(async () => {
    try {
      const permissions = await notificationService.getPermissionStatus();
      if (!alive.current) return;
      const wasGranted = granted.current;
      setPermission(permissions);
      if (wasGranted === false && permissions.granted) scheduleEnabled();
    } catch (error) {
      console.error(
        '[NotificationSettings] Failed to refresh the permission:',
        error
      );
    }
  }, [scheduleEnabled]);

  useEffect(() => {
    void loadData();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') void refreshPermission();
    });
    return () => sub.remove();
  }, [loadData, refreshPermission]);

  // --- Changes -----------------------------------------------------------------

  const failureMessage = (
    kind: ReminderKind,
    change: ReminderChange,
    before: NotificationSettingsType
  ) => {
    if (change.time !== undefined) {
      return t('settings.reminders.timeFailed', {
        time: clock(reminderOf(before, kind).time),
      });
    }
    return kind === 'afternoon'
      ? t('settings.reminders.afternoonFailed')
      : t('settings.reminders.eveningFailed');
  };

  const applyChange = async (kind: ReminderKind, change: ReminderChange) => {
    const before = latest.current;
    if (!before || busyRef.current) return;
    busyRef.current = true;
    busyKind.current = kind;
    setBusy(true);
    setSettings(cur => (cur ? withReminder(cur, kind, change) : cur)); // shows at once
    const result = await applyReminderChange(before, kind, change, io);
    busyRef.current = false;
    busyKind.current = null;
    if (!alive.current) return;
    setSettings(cur =>
      cur ? withReminder(cur, kind, reminderOf(result.settings, kind)) : cur
    );
    setBusy(false);
    if (!result.ok) {
      console.error(
        '[NotificationSettings] Reminder change failed:',
        result.error
      );
      showProblem({
        message: failureMessage(kind, change, before),
        // Turning on goes through the permission again (it may be gone).
        retry: () =>
          void (change.enabled !== undefined
            ? toggle(kind, change.enabled)
            : applyChange(kind, change)),
      });
    }
  };

  /** Asks for permission; false = not granted (the settings sheet is offered). */
  const ensurePermission = async (retry: () => void): Promise<boolean> => {
    if (permission?.granted) return true;
    if (permission && !permission.canAskAgain) {
      offerSettings(); // the system will not ask again — only the settings can
      return false;
    }
    try {
      const next = await notificationService.requestPermissions();
      if (!alive.current) return false;
      setPermission(next);
      if (!next.granted) offerSettings();
      return next.granted;
    } catch (error) {
      console.error(
        '[NotificationSettings] Failed to ask for the permission:',
        error
      );
      showProblem({ message: t('settings.reminders.askFailed'), retry });
      return false;
    }
  };

  const offerSettings = () =>
    sheet.open(
      <ConfirmSheet
        tone="primary"
        icon="notifications-outline"
        title={t('settings.reminders.permissionTitle')}
        message={t('settings.reminders.permissionMessage')}
        confirm={t('settings.reminders.openSettings')}
        cancel={t('settings.reminders.notNow')}
        bottomInset={bottomInset}
        onClosed={sheet.close}
        onConfirm={() => void openSystemSettings()}
      />
    );

  const openTime = (kind: ReminderKind) => {
    const current = latest.current;
    if (!current || busyRef.current) return;
    if (Platform.OS !== 'ios') {
      // Android's own time dialog, opened imperatively (a declarative picker
      // re-opens and resets on every re-render while the dialog is up).
      DateTimePickerAndroid.open({
        mode: 'time',
        is24Hour,
        value: timeToDate(reminderOf(current, kind).time),
        onChange: (event, date) => {
          if (event.type === 'set' && date)
            pickTime(kind, date.getHours(), date.getMinutes());
        },
      });
      return;
    }
    sheet.open(
      <TimeSheet
        title={
          kind === 'afternoon'
            ? t('notifications.afternoonReminder')
            : t('notifications.eveningReminder')
        }
        time={reminderOf(current, kind).time}
        mode={mode}
        bottomInset={bottomInset}
        onPicked={(hour, minute) => pickTime(kind, hour, minute)}
        onClosed={sheet.close}
      />
    );
  };

  const toggle = async (kind: ReminderKind, enabled: boolean) => {
    if (busyRef.current) return;
    if (enabled && !(await ensurePermission(() => void toggle(kind, true))))
      return;
    await applyChange(kind, { enabled });
  };

  const openSystemSettings = async () => {
    try {
      await notificationService.openSystemSettings();
    } catch (error) {
      console.error(
        '[NotificationSettings] Failed to open the settings:',
        error
      );
      showProblem({ message: t('settings.reminders.openSettingsFailed') });
    }
  };

  // The banner: ask (or send to the settings); granted, schedule what is on.
  const fixPermission = async () => {
    if (permission && !permission.canAskAgain) {
      await openSystemSettings();
      return;
    }
    if (!(await ensurePermission(() => void fixPermission()))) return;
    scheduleEnabled();
  };

  const pickTime = (kind: ReminderKind, hour: number, minute: number) => {
    const current = latest.current;
    if (!current) return;
    const time = notificationService.formatTime(hour, minute);
    if (time !== reminderOf(current, kind).time)
      void applyChange(kind, { time });
  };

  // --- Render -------------------------------------------------------------------

  if (load !== 'ready' || !settings) {
    return (
      <Group>
        {load === 'error' ? (
          <Row
            icon="refresh"
            color={c.textMuted}
            title={t('settings.reminders.loadFailed')}
            description={t('common.tryAgain')}
            onPress={() => void loadData()}
          />
        ) : (
          // Quiet room for the two rows while they load (no jump, no spinner).
          <View style={styles.loading} />
        )}
      </Group>
    );
  }

  const blocked = permission !== null && !permission.granted;

  return (
    <>
      {blocked && (
        <PressableScale
          onPress={() => void fixPermission()}
          pressScale={0.985}
          accessibilityLabel={`${t('notifications.disabled')}, ${
            permission.canAskAgain
              ? t('notifications.enablePrompt')
              : t('notifications.settingsPrompt')
          }`}
          style={styles.bannerPress}
        >
          <Surface style={styles.banner}>
            <IconBadge
              icon="notifications-off-outline"
              color={c.danger}
              size={36}
            />
            <View style={styles.bannerText}>
              <AppText variant="bodyStrong">
                {t('notifications.disabled')}
              </AppText>
              <AppText variant="caption" tone="muted">
                {permission.canAskAgain
                  ? t('notifications.enablePrompt')
                  : t('notifications.settingsPrompt')}
              </AppText>
            </View>
            <Ionicons name="chevron-forward" size={18} color={c.textFaint} />
          </Surface>
        </PressableScale>
      )}

      <Group>
        <ReminderRow
          icon="sunny-outline"
          color={c.habit.orange}
          title={t('notifications.afternoonReminder')}
          description={t('notifications.afternoonDescription')}
          enabled={settings.afternoonReminderEnabled}
          time={clock(settings.afternoonReminderTime)}
          disabled={busy}
          onToggle={on => void toggle('afternoon', on)}
          onTime={() => openTime('afternoon')}
        />
        <RowDivider />
        <ReminderRow
          icon="moon-outline"
          color={c.habit.purple}
          title={t('notifications.eveningReminder')}
          description={t('notifications.eveningDescription')}
          enabled={settings.eveningReminderEnabled}
          time={clock(settings.eveningReminderTime)}
          disabled={busy}
          onToggle={on => void toggle('evening', on)}
          onTime={() => openTime('evening')}
        />
      </Group>
    </>
  );
}

function timeToDate(time: string): Date {
  const { hour, minute } = notificationService.parseTime(time);
  return new Date(2026, 0, 1, hour, minute);
}

function ReminderRow({
  icon,
  color,
  title,
  description,
  enabled,
  time,
  disabled,
  onToggle,
  onTime,
}: {
  icon: IoniconName;
  color: string;
  title: string;
  description: string;
  enabled: boolean;
  time: string;
  disabled: boolean;
  onToggle: (on: boolean) => void;
  onTime: () => void;
}) {
  const { t } = useI18n();
  const { c } = useDesign();
  return (
    <View>
      <Row
        icon={icon}
        color={color}
        title={title}
        description={description}
        trailing={
          <SettingsSwitch
            value={enabled}
            label={title}
            disabled={disabled}
            onChange={onToggle}
          />
        }
      />
      {enabled && (
        <PressableScale
          hitSlop={5}
          onPress={onTime}
          pressScale={0.96}
          accessibilityLabel={`${title}, ${time}. ${t('settings.reminders.changeTime')}`}
          style={[styles.timePill, { backgroundColor: c.track }]}
        >
          <Ionicons name="time-outline" size={15} color={c.textMuted} />
          <AppText variant="label" style={styles.timeText}>
            {time}
          </AppText>
        </PressableScale>
      )}
    </View>
  );
}

/** iOS: the native spinner in a sheet; the time is stored once, when it closes. */
function TimeSheet({
  title,
  time,
  mode,
  bottomInset,
  onPicked,
  onClosed,
}: {
  title: string;
  time: string;
  mode: 'light' | 'dark';
  bottomInset: number;
  onPicked: (hour: number, minute: number) => void;
  onClosed: () => void;
}) {
  const { t } = useI18n();
  const { c } = useDesign();
  const start = useRef(timeToDate(time)).current;
  const picked = useRef<Date | null>(null);
  return (
    <BottomSheet
      // No drag-to-close: a downward flick belongs to the time wheel.
      draggable={false}
      bottomInset={bottomInset}
      label={t('common.close')}
      onClosed={() => {
        if (picked.current)
          onPicked(picked.current.getHours(), picked.current.getMinutes());
        onClosed();
      }}
    >
      {dismiss => (
        <>
          <AppText variant="titleSm">{title}</AppText>
          <DateTimePicker
            mode="time"
            display="spinner"
            value={start}
            themeVariant={mode}
            onChange={(_event, date) => {
              if (date) picked.current = date;
            }}
            style={styles.spinner}
          />
          <PressableScale
            onPress={() => dismiss()}
            accessibilityLabel={t('common.ok')}
            style={styles.done}
          >
            <LinearGradient
              colors={c.primaryGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[StyleSheet.absoluteFill, { borderRadius: radius.pill }]}
            />
            <AppText variant="bodyStrong" tone="onPrimary">
              {t('common.ok')}
            </AppText>
          </PressableScale>
        </>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  loading: {
    height: 121, // two rows and their divider
  },
  bannerPress: {
    marginBottom: space.md,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    borderRadius: radius.md + 6,
  },
  bannerText: {
    flex: 1,
    marginHorizontal: space.md,
  },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginLeft: ROW_INDENT,
    marginBottom: space.md,
    paddingHorizontal: space.md,
    height: 34,
    borderRadius: radius.pill,
  },
  timeText: {
    marginLeft: 6,
    fontFamily: fonts.semibold,
  },
  spinner: {
    alignSelf: 'stretch',
  },
  done: {
    height: 50,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
