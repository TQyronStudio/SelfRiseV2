/**
 * Home's crystal behind a window (technical-guides:Home.md): it holds still and keeps its
 * look; the new chapter and the gold play when the user can see them. Its answer to a check:
 * once, when the light from the tile arrives. And the level line for a screen reader: the
 * level once.
 */
import React from 'react';
import { act, render } from '@testing-library/react-native';
import { getXPRequiredForLevel } from '@/src/services/levelCalculation';
import { MAX_LEVEL } from '@/src/services/levels/levelsJourney';
import { createHabitLights, FLIGHT_MS, type HabitLights } from '../habitLights';
import { HeroCrystal, LevelLine } from '../HeroCrystal';

// The global setup replaces react-native with a few stubs; this test renders.
jest.unmock('react-native');
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('@/src/contexts/ThemeContext', () => ({ useDesign: () => ({ c: {} }) }));
jest.mock('@/src/hooks/useI18n', () => ({
  useI18n: () => ({
    t: (key: string, o?: Record<string, unknown>) =>
      key === 'common.locale' ? 'en-US' : o ? `${key}:${JSON.stringify(o)}` : key,
  }),
}));
jest.mock('@/src/services/feelService', () => ({ feel: jest.fn() }));
jest.mock('@/src/utils/appEvents', () => ({ emitAppEvent: jest.fn() }));
jest.mock('@/src/components/ui', () => ({ AppText: 'AppText', PressableScale: 'PressableScale' }));

let mockXp: number | null = 0;
let mockWindowUp = false;
jest.mock('@/src/components/xp/XpDisplay', () => ({
  useKnownXp: () => mockXp,
  useMomentNotes: () => ({ windowUp: mockWindowUp }),
}));
const mockCrystal = jest.fn();
jest.mock('@/src/components/crystal/FloatingCrystal', () => ({
  FloatingCrystal: (props: unknown) => {
    mockCrystal(props);
    return null;
  },
}));

const day = { doneIds: ['a', 'b'], planned: 4, gold: false };
const value = { value: 1 } as never;
let lights: HabitLights;
let turn = 0;
/** The mocked hooks do not call for a new render: a new `cx` does, and it changes nothing here. */
const hero = (over: Partial<typeof day> = {}) => (
  <HeroCrystal radius={120} cx={++turn} cy={200} {...day} {...over} lights={lights} running={value} entrance={value} />
);
const drawn = () => mockCrystal.mock.calls.at(-1)?.[0];
/** A light leaves the tile of this habit and is on screen. */
const launch = (id: string) =>
  act(() => {
    lights.launch(id, { from: { x: 0, y: 700 }, to: { x: 200, y: 400 }, color: '#000000' });
    lights.drawn(lights.flights().at(-1)!.key);
  });

beforeEach(() => {
  jest.useFakeTimers();
  mockCrystal.mockClear();
  mockXp = getXPRequiredForLevel(10);
  mockWindowUp = false;
  lights = createHabitLights();
});
afterEach(() => jest.useRealTimers());

it('keeps its look behind a window and shows what changed when the window is gone', () => {
  const view = render(hero());
  expect(drawn()).toMatchObject({ stage: 0, day: 0.5, done: 2, gold: false, paused: false });

  // The window opens in the same moment as what it is about: not one render may show it.
  mockCrystal.mockClear();
  mockWindowUp = true;
  mockXp = getXPRequiredForLevel(11);
  view.rerender(hero({ doneIds: ['a', 'b', 'c'] }));
  view.rerender(hero({ doneIds: ['a', 'b', 'c', 'd'], gold: true }));
  expect(mockCrystal).toHaveBeenCalled();
  for (const [props] of mockCrystal.mock.calls) {
    expect(props).toMatchObject({ stage: 0, day: 0.5, done: 2, gold: false, paused: true });
  }

  mockWindowUp = false;
  view.rerender(hero({ doneIds: ['a', 'b', 'c', 'd'], gold: true }));
  act(() => jest.advanceTimersByTime(400));
  expect(drawn()).toMatchObject({ stage: 0, gold: false, paused: true });
  act(() => jest.advanceTimersByTime(40));
  expect(drawn()).toMatchObject({ stage: 1, day: 1, done: 4, gold: true, paused: false });
});

it('answers a check once, when its light arrives', () => {
  const view = render(hero());
  mockCrystal.mockClear();
  launch('c');
  view.rerender(hero({ doneIds: ['a', 'b', 'c'] }));
  act(() => jest.advanceTimersByTime(FLIGHT_MS - 1));
  expect(mockCrystal).toHaveBeenCalled();
  for (const [props] of mockCrystal.mock.calls) expect(props).toMatchObject({ day: 0.5, done: 2 });
  act(() => jest.advanceTimersByTime(1));
  expect(drawn()).toMatchObject({ day: 0.75, done: 3, gold: false });
});

it('turns to gold with the last light, not before it', () => {
  const all = { doneIds: ['a', 'b', 'c', 'd'], gold: true };
  const view = render(hero({ doneIds: ['a', 'b', 'c'] }));
  launch('d');
  // No sunrise today any more: the gold comes at once, the light is still on its way.
  view.rerender(hero(all));
  expect(drawn()).toMatchObject({ day: 0.75, done: 3, gold: false });
  act(() => jest.advanceTimersByTime(FLIGHT_MS));
  expect(drawn()).toMatchObject({ day: 1, done: 4, gold: true });
});

it('does not answer a habit taken back before its light arrived', () => {
  const view = render(hero());
  mockCrystal.mockClear();
  launch('c');
  view.rerender(hero({ doneIds: ['a', 'b', 'c'] }));
  view.rerender(hero());
  act(() => jest.advanceTimersByTime(FLIGHT_MS * 2));
  for (const [props] of mockCrystal.mock.calls) expect(props).toMatchObject({ day: 0.5, done: 2 });
});

it('shines calmly on a day with nothing planned', () => {
  render(hero({ doneIds: [], planned: 0 }));
  expect(drawn()).toMatchObject({ day: 0.5, done: 0, gold: false });
});

it('waits for the XP instead of showing level 1, even behind a window', () => {
  mockXp = null;
  mockWindowUp = true;
  const view = render(hero());
  expect(mockCrystal).not.toHaveBeenCalled();
  mockXp = getXPRequiredForLevel(11);
  view.rerender(hero());
  expect(drawn()).toMatchObject({ stage: 1, paused: true });
});

it('says the level once, and what is missing to the next one', () => {
  const label = () => render(<LevelLine />).UNSAFE_getByType('PressableScale' as never).props.accessibilityLabel;
  const level = (n: number) => `onboarding.done.statLevel:{"level":${n}}`;
  mockXp = getXPRequiredForLevel(MAX_LEVEL);
  expect(label()).toBe(`${level(MAX_LEVEL)}. gamification.levels.rank.mythic V`);
  mockXp = getXPRequiredForLevel(3) - 40;
  expect(label()).toBe(`${level(2)}. gamification.levels.rank.novice II. home.hero.toLevel:{"xp":"40","level":3}`);
});
