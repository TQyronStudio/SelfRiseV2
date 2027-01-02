/**
 * The Journal page after an entry (JournalPage.tsx): where it takes the eye. An entry that came
 * to its place on the Today card as a light, or has a moment of its own there (the third, 4th,
 * 8th and 13th), leaves the page where it is: the next one is written right under that card. Any
 * other comes into view in the list. And one that could not be stored gives its place and its
 * words back.
 */
import React from 'react';
import { AccessibilityInfo, Animated, View } from 'react-native';
import { act, render } from '@testing-library/react-native';
import { JournalPage } from '../JournalPage';

jest.unmock('react-native');
const mockScrollTo = jest.fn();
const mockFeel = jest.fn();
const mockProblem = jest.fn();
const mockCreate = jest.fn();
const mockDrop = jest.fn();
const said = jest.fn();
/** The cards of the list that glow. */
let mockGlowing: string[] = [];
/** The place of the day the last light flew to. */
let mockLight: number | null = null;
const mockComposer: {
  props: Record<string, (...args: unknown[]) => void> | null;
} = { props: null };
let mockEntries: object[] = [];

jest.mock('react-native-reanimated', () => {
  const { forwardRef, useImperativeHandle } = jest.requireActual('react');
  const length = { duration: () => undefined };
  return {
    __esModule: true,
    default: {
      // A card of the list: it lies under the edge of the page.
      View: forwardRef(
        (
          { children }: { children: React.ReactNode },
          ref: React.Ref<object>
        ) => {
          useImperativeHandle(ref, () => ({
            measureInWindow: (done: (...box: number[]) => void) =>
              done(0, 900, 400, 100),
          }));
          return children;
        }
      ),
    },
    FadeOut: length,
    LinearTransition: length,
  };
});
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ c: {} }),
}));
jest.mock('@/src/contexts/GratitudeContext', () => ({
  useGratitude: () => ({
    state: { gratitudes: mockEntries, streakInfo: null },
    actions: { createGratitude: mockCreate },
  }),
}));
jest.mock('@/src/hooks/useClock', () => ({
  useClock: () => ({ clock: () => '' }),
}));
jest.mock('@/src/hooks/useI18n', () => ({
  useI18n: () => ({
    t: (key: string, params?: { count?: number }) =>
      key === 'common.locale' ? 'en-US' : `${key} ${params?.count ?? ''}`,
  }),
}));
jest.mock('@/src/hooks/useJournalFlame', () => ({
  useJournalFlame: () => ({ state: 'fire' }),
}));
jest.mock('@/src/hooks/useStreakWarmUp', () => ({
  useStreakWarmUp: () => ({ progress: null }),
}));
jest.mock('@/src/components/xp/useMultiplierState', () => ({
  useMultiplierState: () => ({ status: null }),
}));
jest.mock('@/src/hooks/useToday', () => ({ useToday: () => '2026-12-29' }));
jest.mock('@/src/screens/journal/journalWritingGate', () => ({
  blockingDebtDays: async () => 0,
}));
jest.mock('@/src/services/feelService', () => ({
  feel: (moment: string) => mockFeel(moment),
}));
jest.mock('@/src/components/ui', () => {
  const plain = ({ children }: { children?: React.ReactNode }) =>
    children ?? null;
  const hooks: Record<string, unknown> = {
    useIntro: () => ({ timeline: { header: {}, hero: {}, sections: [{}] } }),
    usePageScrollFrame: () => ({ frame: { getScrollY: () => 0 } }),
    useScrollRest: () => ({ handlers: {}, signal: null }),
    useScrollToTopOnReselect: () => undefined,
    useProblemNote: () => ({ showProblem: mockProblem }),
    RollingNumber: () => null,
  };
  return new Proxy(hooks, { get: (all, name: string) => all[name] ?? plain });
});
jest.mock('@/src/components/home/HabitLightLayer', () => ({
  HabitLightLayer: () => null,
}));
jest.mock('@/src/components/home/JournalStreakCard', () => ({
  WarmUpControls: () => null,
}));
jest.mock('../JournalBlocks', () => ({
  EmptyDay: () => null,
  QuoteCard: () => null,
  WriteTile: () => null,
}));
jest.mock('../EntryCard', () => ({
  EntryCard: ({ id, fresh }: { id: string; fresh: boolean }) => {
    if (fresh) mockGlowing.push(id);
    return null;
  },
  EntryActionsSheet: () => null,
}));
jest.mock('../EntryComposer', () => ({
  EntryComposer: (props: never) => {
    mockComposer.props = props;
    return null;
  },
}));
jest.mock('../TodayCard', () => ({ TodayCard: () => null }));
jest.mock('../useEntryLight', () => ({
  useEntryLight: () => ({
    entryLights: {
      drop: mockDrop,
      seenAt: () => 7,
      coming: () => mockLight && { place: mockLight },
    },
    spots: { current: new Map() },
    send: jest.fn(),
    whenThere: (run: () => void) => run(),
  }),
}));

const entry = (id: number) => ({
  id: `e${id}`,
  date: '2026-12-29',
  type: 'gratitude',
  content: 'Soup',
  createdAt: new Date(2026, 11, 29, 8, id),
});
const onAdded = jest.fn();
const page = () => (
  <JournalPage
    bottomInset={0}
    openWrite={{ type: 'gratitude', key: 1 }}
    onAdded={onAdded}
  />
);

/** The entry number `place` of the day is written and saved; `light` = where the last one flew. */
async function write(place: number, light: number | null = place) {
  mockLight = light;
  mockEntries = Array.from({ length: place - 1 }, (_, i) => entry(i));
  const view = render(page());
  view
    .UNSAFE_getAllByType(View)
    .forEach((node: { instance: object | null }) => {
      if (node.instance) {
        Object.assign(node.instance, {
          measureInWindow: (done: (...box: number[]) => void) =>
            done(0, 0, 400, 800),
        });
      }
    });
  await act(async () => mockComposer.props!.onSave!('gratitude', 'Soup'));
  view.rerender(page());
  await act(async () => void jest.advanceTimersByTime(1000));
  return view;
}

beforeEach(() => {
  jest.useFakeTimers();
  [
    mockScrollTo,
    mockFeel,
    mockProblem,
    mockCreate,
    mockDrop,
    onAdded,
    said,
  ].forEach(mock => mock.mockReset());
  mockGlowing = [];
  jest
    .spyOn(AccessibilityInfo, 'announceForAccessibility')
    .mockImplementation(said);
  mockCreate.mockImplementation(async () => {
    const added = entry(mockEntries.length);
    mockEntries = [...mockEntries, added];
    return added;
  });
  const { forwardRef, useImperativeHandle } = React;
  const Scroll = forwardRef<object, { children?: React.ReactNode }>(
    function Scroll({ children }, ref) {
      useImperativeHandle(ref, () => ({ scrollTo: mockScrollTo }));
      return <>{children}</>;
    }
  );
  Object.defineProperty(Animated, 'ScrollView', {
    value: Scroll,
    configurable: true,
  });
});
afterEach(() => jest.useRealTimers());

it.each([1, 2, 5, 7, 9, 14])(
  'entry %i came as a light: the page stays for the next one, and it is felt',
  async place => {
    (await write(place)).unmount();
    expect(mockScrollTo).not.toHaveBeenCalled();
    expect(mockFeel.mock.calls).toEqual([['saved']]);
    expect(onAdded).toHaveBeenCalledWith(place, 7);
    // What the motion says; and nothing glows below the edge of the screen.
    expect(said.mock.calls).toEqual([
      [
        `journal.progress.ofDay ${Math.min(place, 3)}${place > 3 ? `, +${place - 3}` : ''}`,
      ],
    ]);
    expect(mockGlowing).toEqual([]);
  }
);

it.each([
  [1, null],
  [2, 1], // the light of the one before
  [5, null],
  [14, 13],
])(
  'entry %i without a light of its own comes into view, and is felt',
  async (place, light) => {
    (await write(place, light)).unmount();
    expect(mockScrollTo).toHaveBeenCalledTimes(1);
    expect(mockFeel.mock.calls).toEqual([['saved']]);
    expect(new Set(mockGlowing)).toEqual(new Set([`e${place - 1}`]));
  }
);

it.each([3, 4, 8, 13])(
  'entry %i has its moment on the Today card: the page stays, the moment has its own touch',
  async place => {
    (await write(place, null)).unmount();
    expect(mockScrollTo).not.toHaveBeenCalled();
    expect(mockFeel).not.toHaveBeenCalled();
    // The sunrise and the window speak for themselves.
    expect(said).not.toHaveBeenCalled();
    expect(onAdded).toHaveBeenCalledWith(place, 7);
  }
);

it('an entry that could not be stored gives its place back, and the sheet its words', async () => {
  const quiet = jest
    .spyOn(console, 'error')
    .mockImplementation(() => undefined);
  mockCreate.mockRejectedValue(new Error('disk'));
  const view = await write(4);
  expect(mockDrop).toHaveBeenCalledTimes(1);
  expect(mockProblem).toHaveBeenCalledTimes(1);
  expect(mockComposer.props).toMatchObject({
    mode: { kind: 'new', type: 'gratitude', text: 'Soup' },
  });
  expect(onAdded).not.toHaveBeenCalled();
  view.unmount();
  quiet.mockRestore();
});
