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
import {
  CHAPTER_WAIT_MS,
  claimChapter,
  resetChapterClaims,
} from '@/src/services/moments/chapterShown';
import { handover } from '@/src/components/crystal/crystalHandover';
import { windowOpen } from '@/src/components/moments/stage';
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

jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: 'AnimatedView' },
  makeMutable: (value: unknown) => ({ value }),
  useAnimatedStyle: (style: () => unknown) => style(),
}));

let mockXp: number | null = 0;
/** A window is in the queue; whether it is open, too, says the stage. */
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
/** A window opens at once, and leaves the queue as it closes. */
const windowIs = (up: boolean) => {
  mockWindowUp = up;
  act(() => windowOpen.set(up));
};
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
  windowIs(false);
  lights = createHabitLights();
  handover.set('free');
  resetChapterClaims();
});
afterEach(() => jest.useRealTimers());

it('keeps its look behind a window and shows what changed when the window is gone', () => {
  const view = render(hero());
  expect(drawn()).toMatchObject({ stage: 0, day: 0.5, done: 2, gold: false, paused: false });

  // The window opens in the same moment as what it is about: not one render may show it.
  mockCrystal.mockClear();
  windowIs(true);
  mockXp = getXPRequiredForLevel(11);
  view.rerender(hero({ doneIds: ['a', 'b', 'c'] }));
  view.rerender(hero({ doneIds: ['a', 'b', 'c', 'd'], gold: true }));
  expect(mockCrystal).toHaveBeenCalled();
  // It is read for a few seconds.
  act(() => jest.advanceTimersByTime(3000));
  for (const [props] of mockCrystal.mock.calls) {
    expect(props).toMatchObject({ stage: 0, day: 0.5, done: 2, gold: false, paused: true });
  }

  windowIs(false);
  view.rerender(hero({ doneIds: ['a', 'b', 'c', 'd'], gold: true }));
  act(() => jest.advanceTimersByTime(80));
  expect(drawn()).toMatchObject({ stage: 0, gold: false, paused: true });
  act(() => jest.advanceTimersByTime(40));
  expect(drawn()).toMatchObject({ stage: 1, day: 1, done: 4, gold: true, paused: false });
});

it('under the sunrise a window waits for, it floats on and takes the last light; the gold and the level come after the window', () => {
  const all = { doneIds: ['a', 'b', 'c', 'd'], gold: false };
  mockXp = getXPRequiredForLevel(5) - 20;
  const view = render(hero({ doneIds: ['a', 'b', 'c'] }));
  launch('d');
  mockWindowUp = true;
  view.rerender(hero(all));
  act(() => jest.advanceTimersByTime(FLIGHT_MS));
  expect(drawn()).toMatchObject({ day: 1, done: 4, level: 4, gold: false, paused: false });
  mockXp = getXPRequiredForLevel(5);
  view.rerender(hero({ ...all, gold: true }));
  expect(drawn()).toMatchObject({ level: 4, gold: false, paused: false });
  // The sun has melted away.
  windowIs(true);
  view.rerender(hero({ ...all, gold: true }));
  act(() => jest.advanceTimersByTime(3000));
  expect(drawn()).toMatchObject({ level: 4, gold: false, paused: true });
  windowIs(false);
  view.rerender(hero({ ...all, gold: true }));
  act(() => jest.advanceTimersByTime(120));
  expect(drawn()).toMatchObject({ level: 5, gold: true, paused: false });
});

it('a day finished before stays in gold while a window waits', () => {
  const golden = { doneIds: ['a', 'b', 'c', 'd'], gold: true };
  const view = render(hero(golden));
  mockWindowUp = true;
  view.rerender(hero(golden));
  expect(drawn()).toMatchObject({ gold: true });
  view.rerender(hero({ doneIds: ['a', 'b', 'c'], gold: false }));
  expect(drawn()).toMatchObject({ gold: false });
});

it('lets the window of a new chapter go first, even when its XP land a moment before it opens', () => {
  const view = render(hero());
  mockXp = getXPRequiredForLevel(11);
  view.rerender(hero());
  act(() => jest.advanceTimersByTime(300));
  expect(drawn()).toMatchObject({ stage: 0, level: 10 });
  windowIs(true);
  view.rerender(hero());
  act(() => jest.advanceTimersByTime(4000));
  expect(drawn()).toMatchObject({ stage: 0, level: 10, paused: true });
  windowIs(false);
  view.rerender(hero());
  act(() => jest.advanceTimersByTime(120));
  expect(drawn()).toMatchObject({ stage: 1, level: 11, paused: false });
});

it('turns into the new chapter by itself when no window comes, but not before one could', () => {
  const view = render(hero());
  mockXp = getXPRequiredForLevel(11);
  view.rerender(hero());
  // Without sparks (reduced motion) the XP are here at once: the window needs its whole wait.
  act(() => jest.advanceTimersByTime(CHAPTER_WAIT_MS + 300));
  expect(drawn()).toMatchObject({ stage: 0, level: 10 });
  act(() => jest.advanceTimersByTime(100));
  expect(drawn()).toMatchObject({ stage: 1, level: 11 });
});

it('does not wait again when the chapter came with trophies: its window has been there already', () => {
  const view = render(hero());
  claimChapter(11);
  windowIs(true);
  view.rerender(hero());
  act(() => jest.advanceTimersByTime(4000));
  windowIs(false);
  view.rerender(hero());
  act(() => jest.advanceTimersByTime(1000));
  // The trophies' XP leave from the window's button and land only now.
  mockXp = getXPRequiredForLevel(11);
  view.rerender(hero());
  expect(drawn()).toMatchObject({ stage: 1, level: 11, paused: false });
});

it('shows a new level of the same chapter at once', () => {
  mockXp = getXPRequiredForLevel(4);
  const view = render(hero());
  mockXp = getXPRequiredForLevel(5);
  view.rerender(hero());
  expect(drawn()).toMatchObject({ stage: 0, level: 5 });
});

it('lets the gold go first when the last check of the day also brings a new level', () => {
  mockXp = getXPRequiredForLevel(5) - 20;
  const all = ['a', 'b', 'c', 'd'];
  const view = render(hero({ doneIds: ['a', 'b', 'c'] }));
  view.rerender(hero({ doneIds: all }));
  // The XP land while the sunrise is still up; the gold comes only as it melts away.
  mockXp = getXPRequiredForLevel(5);
  view.rerender(hero({ doneIds: all }));
  expect(drawn()).toMatchObject({ day: 1, level: 4, gold: false });
  // Both at once: then the crystal itself lets the flare wait for the gold.
  view.rerender(hero({ doneIds: all, gold: true }));
  expect(drawn()).toMatchObject({ level: 5, gold: true });
});

it('rests under the intro, follows its crystal in, and lets only the gold play after the landing', () => {
  mockXp = getXPRequiredForLevel(1);
  act(() => handover.set('covered'));
  const view = render(hero());
  mockCrystal.mockClear();
  mockXp = getXPRequiredForLevel(2);
  view.rerender(hero({ doneIds: ['a', 'b', 'c', 'd'], gold: true }));
  // The intro's crystal has celebrated the level already: no level is known here, so none can flare up.
  expect(drawn()).toMatchObject({ day: 1, done: 4, level: null, gold: false, paused: true, twin: undefined });
  act(() => handover.set('joining'));
  expect(drawn()).toMatchObject({ day: 1, done: 4, level: null, gold: false, paused: false, twin: 'follows' });
  act(() => handover.set('free'));
  expect(drawn()).toMatchObject({ day: 1, done: 4, level: 2, gold: true, paused: false, twin: undefined });
});

it('lets go of its gold under the intro, so it can climb again after the landing', () => {
  const golden = { doneIds: ['a', 'b', 'c', 'd'], gold: true };
  const view = render(hero(golden));
  expect(drawn()).toMatchObject({ gold: true });
  act(() => handover.set('covered'));
  view.rerender(hero(golden));
  expect(drawn()).toMatchObject({ gold: false, paused: true });
  act(() => handover.set('free'));
  expect(drawn()).toMatchObject({ gold: true, paused: false });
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
  windowIs(true);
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
