/**
 * The list under the crystal (LevelsJourneyScreen.tsx): the chapter looked at in the hero is
 * open there, too, one at a time, and what the user opened by hand stays as they left it.
 */
import React from 'react';
import { FlatList, Text } from 'react-native';
import { act, render } from '@testing-library/react-native';
import type { JourneyItem } from '@/src/services/levels/levelsJourney';
import { LevelsJourneyScreen } from '../LevelsJourneyScreen';

jest.unmock('react-native');
jest.mock('react-native-reanimated', () => {
  const { useRef } = jest.requireActual('react');
  return {
    __esModule: true,
    default: { View: 'AnimatedView' },
    useSharedValue: (value: unknown) => useRef({ value }).current,
  };
});
jest.mock('@react-navigation/native', () => ({ useIsFocused: () => true }));
jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 59, bottom: 34 }) }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ c: { canvas: '#FFFFFF', track: 'grey', textMuted: 'muted' }, mode: 'light' }),
}));
jest.mock('@/src/hooks/useI18n', () => ({
  useI18n: () => ({
    t: (key: string, o?: Record<string, unknown>) =>
      key === 'common.locale' ? 'en-US' : key.split('.').pop() + (o ? JSON.stringify(o) : ''),
  }),
}));
let mockDone: string[] = [];
jest.mock('@/src/hooks/useHabitsData', () => ({
  useHabitsData: () => ({
    habits: ['a', 'b'].map((id, order) => ({ id, order })),
    completions: mockDone.map(habitId => ({ habitId, date: '2026-12-27', completed: true })),
  }),
}));
jest.mock('@/src/hooks/useToday', () => ({ useToday: () => '2026-12-27' }));
jest.mock('@/src/screens/habits/habitListLogic', () => ({
  ...jest.requireActual('@/src/screens/habits/habitListLogic'),
  splitHabits: (habits: unknown[]) => ({ planned: habits, bonus: [], paused: [] }),
}));
let mockXp = 0;
jest.mock('@/src/components/xp/XpDisplay', () => ({ useShownXp: () => mockXp }));
jest.mock('@/src/components/ui/TopRow', () => ({ TOP_ROW_HEIGHT: 48, TOP_ROW_OFFSET: 8 }));
jest.mock('@/src/components/ui', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    AppText: Text,
    LevelCrystal: 'LevelCrystal',
    PageTopBar: 'PageTopBar',
    PageTopSpace: 'PageTopSpace',
    PressableScale: 'PressableScale',
    typeStyle: (_variant: string, colour: string) => ({ colour }),
  };
});
jest.mock('../JourneyHero', () => ({ JourneyHero: 'JourneyHero' }));

const { getXPRequiredForLevel } = jest.requireActual('@/src/services/levelCalculation');

function open() {
  const view = render(<LevelsJourneyScreen />);
  const hero = () => view.UNSAFE_getByType('JourneyHero' as never).props;
  // The data, not the rows: the list draws only the first ones.
  const list = () => view.UNSAFE_getByType(FlatList).props;
  const chapters = () =>
    (list().data as JourneyItem[]).flatMap(item => (item.kind === 'chapter' ? [item] : []));
  return {
    ...view,
    hero,
    look: (id: string | null) => act(() => hero().onPeek(id)),
    /** The levels of a chapter the list shows. */
    levels: (id: string) =>
      (list().data as JourneyItem[]).flatMap(item =>
        item.kind === 'level' && item.tier.id === id ? [item.level] : []
      ),
    /** The row of a chapter by itself. */
    row: (id: string) =>
      render(list().renderItem({ item: chapters().find(chapter => chapter.tier.id === id)! })),
    /** The chapters open level by level. */
    openOnes: () => chapters().flatMap(item => (item.open ? [item.tier.id] : [])),
    toggle: (id: string) =>
      act(() => {
        const item = chapters().find(chapter => chapter.tier.id === id)!;
        list().renderItem({ item }).props.onToggle(id);
      }),
  };
}

beforeEach(() => {
  mockXp = getXPRequiredForLevel(16);
  mockDone = [];
});

it('opens the chapter looked at in the list, one at a time', () => {
  const { look, openOnes } = open();
  expect(openOnes()).toEqual([]);
  look('rare');
  expect(openOnes()).toEqual(['rare']);
  look('epic');
  expect(openOnes()).toEqual(['epic']);
  look(null);
  expect(openOnes()).toEqual([]);
});

it('leaves alone what the user opened or closed by hand', () => {
  const { look, openOnes, toggle } = open();
  toggle('rare');
  look('rare');
  look('epic');
  expect(openOnes()).toEqual(['rare', 'epic']);
  toggle('epic');
  expect(openOnes()).toEqual(['rare']);
  look('mythic');
  toggle('mythic');
  toggle('mythic'); // closed and opened again by hand
  look(null);
  expect(openOnes()).toEqual(['rare', 'mythic']);
});

it('says that a chapter with nothing left out is open, and a tap closes it', () => {
  mockXp = getXPRequiredForLevel(2);
  const { openOnes, toggle, levels, look } = open();
  expect(levels('beginner')).toHaveLength(10);
  expect(openOnes()).toEqual(['beginner']);
  look('epic');
  look(null);
  expect(openOnes()).toEqual(['beginner']);
  toggle('beginner');
  expect(openOnes()).toEqual([]);
  // Where they are and the milestone ahead stay.
  expect(levels('beginner')).toEqual([2, 10]);
});

it('says that more of a chapter is hidden as long as it is', () => {
  mockXp = getXPRequiredForLevel(13);
  const { openOnes, toggle, levels } = open();
  expect(levels('growing')).toEqual([12, 13, 14, 15, 16, 17, 18, 19, 20]);
  expect(openOnes()).toEqual([]);
  toggle('growing');
  expect(levels('growing')).toHaveLength(10);
  expect(openOnes()).toEqual(['growing']);
});

it('writes the names of the chapters ahead in a quiet colour', () => {
  const { row } = open();
  const colour = (id: string) => row(id).UNSAFE_getAllByType(Text)[0]!.props.style.colour;
  expect(colour('beginner')).toMatch(/^#/);
  expect(colour('growing')).toMatch(/^#/);
  expect(colour('rare')).toBe('muted');
});

it('hands the day over as Home counts it', () => {
  expect(open().hero()).toMatchObject({ level: 16, day: 0, dayDone: false });
  mockDone = ['a'];
  expect(open().hero()).toMatchObject({ day: 0.5, dayDone: false });
  mockDone = ['a', 'b'];
  expect(open().hero()).toMatchObject({ day: 1, dayDone: true });
});

it('names the next milestone and how far it is apart, so neither starts with a dot', () => {
  expect(open().hero().milestone).toEqual({ line: 'nextMilestone{"level":25}', toGo: 'toGo{"count":9}' });
  mockXp = getXPRequiredForLevel(100);
  expect(open().hero().milestone).toEqual({ line: 'top', toGo: null });
});
