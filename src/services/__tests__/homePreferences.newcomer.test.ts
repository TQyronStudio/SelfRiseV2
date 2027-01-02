/**
 * The Home of a newcomer (2027-01-01): the chart of habits is off, the goal's row is on, and
 * it stays so after the intro. Nobody who knows the app loses a card with an update.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TUTORIAL_STORAGE_KEYS } from '../../constants/tutorialStorageKeys';
import { homePreferencesStorage } from '../storage/homePreferencesStorage';

const mockStore = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: async (key: string) => mockStore.get(key) ?? null,
    setItem: async (key: string, value: string) =>
      void mockStore.set(key, value),
    removeItem: async (key: string) => void mockStore.delete(key),
    multiGet: async (keys: string[]) =>
      keys.map(key => [key, mockStore.get(key) ?? null]),
  },
}));

const seen = async (id: string) =>
  (await homePreferencesStorage.getPreferences()).components.find(
    c => c.id === id
  )!.visible;

beforeEach(() => mockStore.clear());

it('a newcomer: no chart, the goal is there, also once the intro is over', async () => {
  expect([await seen('habitStats'), await seen('goal')]).toEqual([false, true]);
  await AsyncStorage.setItem(TUTORIAL_STORAGE_KEYS.COMPLETED, 'true');
  expect([await seen('habitStats'), await seen('goal')]).toEqual([false, true]);
});

it('who has the app already keeps the chart', async () => {
  await AsyncStorage.setItem(TUTORIAL_STORAGE_KEYS.COMPLETED, 'true');
  expect([await seen('habitStats'), await seen('goal')]).toEqual([true, true]);
});

it('the intro played again from Settings makes nobody a newcomer', async () => {
  await AsyncStorage.setItem(TUTORIAL_STORAGE_KEYS.RESTARTED, 'true');
  expect(await seen('habitStats')).toBe(true);
});

it('a newcomer can switch the chart on, and it stays on', async () => {
  await seen('habitStats');
  await homePreferencesStorage.toggleComponentVisibility('habitStats');
  expect(await seen('habitStats')).toBe(true);
});
