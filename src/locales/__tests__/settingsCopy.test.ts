/**
 * Settings' texts (E20): every key renders in all three languages — no raw key,
 * no leftover braces, the reminder time really in the "time didn't save"
 * sentence, and German says "Routine", never "Gewohnheit".
 */
import i18n from '../../config/i18n';

const LANGS = ['en', 'de', 'es'] as const;
const fixed = (lang: string) => i18n.getFixedT(lang) as (key: string, options?: object) => string;

const KEYS: [string, object][] = [
  ...[
    'title', 'subline', 'notifications', 'appearance', 'lightMode', 'darkMode', 'systemAuto', 'language',
    'languageEnglish', 'languageGerman', 'languageSpanish', 'feedback', 'hapticFeedback',
    'hapticFeedbackDescription', 'sounds', 'soundsDescription', 'checkSound',
    'checkSoundDescription', 'tutorial', 'howItWorks',
    'howItWorksDescription', 'tutorialReset', 'tutorialResetDescription', 'tutorialResetConfirmTitle',
    'tutorialResetConfirmMessage', 'tutorialResetFailed', 'reset', 'privacy', 'privacyPolicy',
    'privacyPolicyDescription', 'privacySettings', 'privacySettingsDescription', 'version',
  ].map(k => [`settings.${k}`, {}] as [string, object]),
  ...[
    'changeTime', 'loadFailed', 'permissionTitle', 'permissionMessage', 'openSettings', 'notNow', 'askFailed',
    'openSettingsFailed', 'afternoonFailed', 'eveningFailed',
  ].map(k => [`settings.reminders.${k}`, {}] as [string, object]),
  ['settings.reminders.timeFailed', { time: '16:45' }],
  ...['disabled', 'enablePrompt', 'settingsPrompt', 'afternoonReminder', 'afternoonDescription', 'eveningReminder', 'eveningDescription'].map(
    k => [`notifications.${k}`, {}] as [string, object]
  ),
];

describe.each(LANGS)('Settings texts in %s', lang => {
  const t = fixed(lang);

  it.each(KEYS)('%s renders cleanly', (key, options) => {
    const text = t(key, options);
    expect(text).not.toBe(key);
    expect(text.trim()).not.toBe('');
    expect(text).not.toMatch(/[{}]/);
  });

  it('the failed time names the time the reminder stays at', () => {
    expect(t('settings.reminders.timeFailed', { time: '16:45' })).toContain('16:45');
  });

  it('afternoon and evening failures are told apart', () => {
    expect(t('settings.reminders.afternoonFailed')).not.toBe(t('settings.reminders.eveningFailed'));
  });

  it('German says Routine, never Gewohnheit', () => {
    if (lang !== 'de') return;
    for (const [key, o] of KEYS) expect(t(key, o)).not.toMatch(/Gewohnheit/);
  });
});
