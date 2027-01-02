/**
 * The one sentence on Home's challenge card (challengeWords.onCard): "33+ characters" is a
 * rule for the detail, nobody counts letters (2027-01-01). Real texts, all three languages.
 */
import { renderHook } from '@testing-library/react-native';
import i18n from '../../../config/i18n';
import type { MonthlyChallenge } from '../../../types/gamification';
import { useChallengeWords } from '../challengeWords';

jest.mock('@/src/hooks/useI18n', () => ({
  useI18n: () => ({
    t: jest.requireActual('../../../config/i18n').default.t,
  }),
}));

jest.mock('@/src/services/notifications/notificationScheduler', () => ({}));

const challenge = (templateId: string, trackingKey: string) =>
  ({
    templateId,
    title: '',
    description: '',
    category: 'journal',
    starLevel: 1,
    requirements: [{ trackingKey, target: 32, description: '' }],
  }) as unknown as MonthlyChallenge;

afterAll(() => i18n.changeLanguage('en'));

it.each(['en', 'de', 'es'])(
  'counts in words on the card, in characters in the detail (%s)',
  async lang => {
    await i18n.changeLanguage(lang);
    const { result } = renderHook(() =>
      useChallengeWords(
        challenge('journal_reflection_expert', 'quality_journal_entries')
      )
    );
    expect(result.current.onCard()).not.toMatch(
      /33|monthlyChallenge|character|Zeichen|caracter/
    );
    expect(result.current.requirement(0)).toContain('33+');
  }
);

it('the other challenges keep their own sentence', async () => {
  await i18n.changeLanguage('en');
  const { result } = renderHook(() =>
    useChallengeWords(
      challenge('journal_gratitude_guru', 'total_journal_entries_with_bonus')
    )
  );
  expect(result.current.onCard()).toBe(result.current.requirement(0));
  expect(result.current.onCard()).not.toBe('');
});
