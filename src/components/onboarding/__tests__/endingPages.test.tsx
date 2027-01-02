/**
 * The two pages of the ending (OnboardingEnding.tsx): what comes with the flash, when the
 * reminders are asked about, and that nobody answers a question they have not seen yet.
 */
import React from 'react';
import { AccessibilityInfo, View } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { EndingRoom } from '../endingRoom';
import { OnboardingEnding } from '../OnboardingEnding';

jest.unmock('react-native');
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: 'AnimatedView' },
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('@/src/components/ui', () => ({ typeStyle: () => ({}) }));
jest.mock('@/src/components/home/HabitLightLayer', () => ({
  HabitLightLayer: () => null,
}));
jest.mock('@/src/hooks/useI18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));
jest.mock('@/src/hooks/useClock', () => ({
  useClock: () => ({ clock: (at: string) => `clock ${at}` }),
}));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ c: { canvas: '#FFFFFF' }, mode: 'light' }),
}));

let mockTrophies: Promise<string[]> = Promise.resolve([]);
let mockRemindersOn = false;
jest.mock('@/src/utils/tutorialAchievementGate', () => ({
  settleOnboardingTrophies: () => mockTrophies,
}));
jest.mock('@/src/services/gamificationService', () => ({
  GamificationService: { getTotalXP: async () => 100 },
}));
let mockSettingsReadable = true;
jest.mock('@/src/services/notifications', () => ({
  notificationScheduler: {
    getSettings: async () => {
      if (!mockSettingsReadable) throw new Error('no settings');
      return {
        afternoonReminderEnabled: mockRemindersOn,
        afternoonReminderTime: '16:00',
        eveningReminderTime: '20:00',
      };
    },
  },
}));
const mockRoom: EndingRoom = { scale: 1.1, sun: 38, above: 28, quoteLines: 2 };
jest.mock('../endingRoom', () => ({ endingRoom: () => mockRoom }));

const mockBirth = {
  rootRef: { current: null },
  stageRef: { current: null },
  from: () => undefined,
  born: false,
  lights: {},
  hurry: jest.fn(),
  calm: jest.fn(),
};
const mockAsked = jest.fn();
jest.mock('../EndingCrystal', () => ({
  EndingCrystal: 'EndingCrystal',
  endingMiddle: (scale: number) => scale,
  TITLE_AFTER_MS: 0,
  CARD_AFTER_MS: 0,
}));
jest.mock('@/src/components/crystal/useBirth', () => ({
  useBirth: (wanted: unknown) => {
    mockAsked(wanted);
    return mockBirth;
  },
}));
const mockFarewell = {
  play: jest.fn(async () => {}),
  undo: jest.fn(),
  arriving: false,
  leaving: false,
};
const mockLeaves = jest.fn();
jest.mock('../useFarewell', () => ({
  useFarewell: (_stage: unknown, size: number) => {
    mockLeaves(size);
    return mockFarewell;
  },
}));
jest.mock('../sky', () => ({
  Sky: 'Sky',
  StepIn: 'StepIn',
  SkyButton: 'SkyButton',
  QuietLink: 'QuietLink',
  SkyEdge: () => null,
  topEdgeShown: () => 0,
  bottomEdgeShown: () => 0,
  skyStyles: {},
}));

const onFinish = jest.fn(async () => {});
const onLearnMore = jest.fn(async () => {});
const made = {
  habit: { name: 'Water', icon: 'water' as const, color: '#0000FF' },
  goal: null,
  gratitude: 'My family',
};
const page = (ending: 'done' | 'later' = 'done') => (
  <OnboardingEnding
    ending={ending}
    made={made}
    onFinish={onFinish}
    onLearnMore={onLearnMore}
  />
);
const pass = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
async function open(ending: 'done' | 'later' = 'done') {
  const view = render(page(ending));
  await pass(20);
  return view;
}
const the = (type: string) =>
  screen.UNSAFE_getByType(type as unknown as React.ComponentType<never>)
    .props as Record<string, never> & { onPress: () => void };
/** The words of the whole tree, sentence by sentence. */
const written = (text: string) => screen.queryByText(text) !== null;
const press = (type: string) => act(async () => the(type).onPress());
/** What waits for the flash: the medals and the last sentence. */
const withTheFlash = () =>
  screen
    .UNSAFE_getAllByType('StepIn' as unknown as React.ComponentType<never>)
    .map(step => (step.props as { when?: boolean }).when)
    .find(when => when !== undefined);
let said: jest.SpyInstance;

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockTrophies = Promise.resolve(['first-habit']);
  mockRemindersOn = false;
  mockSettingsReadable = true;
  mockRoom.sun = 38;
  mockRoom.quoteLines = 2;
  mockBirth.born = false;
  onFinish.mockImplementation(async () => {});
  said = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibility')
    .mockImplementation(() => {});
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

it('brings the medals, the last sentence and the sun with the flash, not before', async () => {
  const view = await open();
  expect(withTheFlash()).toBe(false);
  expect(the('Sky').ending).toEqual({ sun: -10 });
  expect(the('SkyButton').quiet).toBe(true);

  mockBirth.born = true;
  view.rerender(page());
  expect(withTheFlash()).toBe(true);
  expect(the('Sky').ending).toEqual({ sun: 38 });
  expect(the('SkyButton').quiet).toBe(false);
});

it('keeps the sun down where the words need all the room', async () => {
  mockBirth.born = true;
  jest
    .spyOn(
      View.prototype as never as { measureInWindow: () => void },
      'measureInWindow'
    )
    .mockImplementation(((done: (...box: number[]) => void) =>
      done(0, 200, 375, 300)) as never);
  await open();
  const scroll = screen.UNSAFE_getByProps({ alwaysBounceVertical: false });
  act(() => {
    fireEvent(scroll.parent!, 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 375, height: 300 } },
    });
  });
  act(() => scroll.props.onContentSizeChange(375, 299));
  expect(the('Sky').ending).toEqual({ sun: 38 });
  // Only the air under the last line is hidden.
  act(() => scroll.props.onContentSizeChange(375, 304));
  expect(the('Sky').ending).toEqual({ sun: 38 });

  act(() => scroll.props.onContentSizeChange(375, 305));
  expect(the('Sky').ending).toEqual({ sun: null });
  // The question is another page: it has the room again.
  await press('SkyButton');
  await pass(200);
  expect(the('Sky').ending).toEqual({ sun: 38 });
});

it('lets the sun rise over the question where the first page had no room for it', async () => {
  mockRoom.sun = null;
  mockBirth.born = true;
  await open();
  await press('SkyButton');
  await pass(200);
  expect(the('Sky').ending).toEqual({ sun: 44 });
  // Large text: the question needs the room as well.
  jest
    .spyOn(
      View.prototype as never as { measureInWindow: () => void },
      'measureInWindow'
    )
    .mockImplementation(((done: (...box: number[]) => void) =>
      done(0, 200, 375, 300)) as never);
  const scroll = screen.UNSAFE_getByProps({ alwaysBounceVertical: false });
  act(() => {
    fireEvent(scroll.parent!, 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 375, height: 300 } },
    });
  });
  act(() => scroll.props.onContentSizeChange(375, 400));
  expect(the('Sky').ending).toEqual({ sun: null });
});

it('gives everything on the page the room counted for it', async () => {
  mockRoom.sun = null;
  mockRoom.quoteLines = 1;
  mockBirth.born = true;
  await open();
  expect(the('Sky').ending).toEqual({ sun: null });
  expect(screen.getByText('common.quoted').props.numberOfLines).toBe(1);
  // The three of them have to agree, or the crystal lands beside Home's.
  expect(the('EndingCrystal').scale).toBe(1.1);
  expect(mockAsked).toHaveBeenLastCalledWith(
    expect.objectContaining({ middle: 1.1 })
  );
  expect(mockLeaves).toHaveBeenLastCalledWith(1.1);
});

it('has nothing left to be done after "Day 1 done"', async () => {
  await open();
  expect(the('SkyButton').label).toBe('ui.continue');
  screen.unmount();
  await open('later');
  expect(the('SkyButton').label).toBe('onboarding.done.cta');
});

it('asks about the reminders on the next page and says so aloud', async () => {
  await open();
  said.mockClear();
  await press('SkyButton');
  expect(mockBirth.hurry).toHaveBeenCalled();
  expect(screen.queryByText('notifications.priming.title')).toBeNull();
  await pass(200);
  expect(screen.getByText('notifications.priming.title')).toBeTruthy();
  expect(said).toHaveBeenCalledWith('notifications.priming.title');
  // The rows say when, as the phone's clock writes it; the sentence does not say it again.
  expect(written('clock 16:00')).toBe(true);
  expect(written('clock 20:00')).toBe(true);
  expect(written('notifications.priming.change')).toBe(true);
  expect(written('notifications.priming.message')).toBe(false);
  expect(onFinish).not.toHaveBeenCalled();
  // The flash belongs to the first page: on the second one it is silent.
  expect(mockAsked).toHaveBeenLastCalledWith(
    expect.objectContaining({ moment: null })
  );
});

it.each([
  ['SkyButton', true],
  ['QuietLink', false],
])(
  'takes the answer of %s only once the question could be read',
  async (which, answer) => {
    await open();
    await press('SkyButton');
    await pass(200);
    await press(which);
    expect(onFinish).not.toHaveBeenCalled();
    await pass(500);
    await press(which);
    expect(onFinish).toHaveBeenCalledWith(answer, mockFarewell.play);
    expect(mockBirth.calm).toHaveBeenCalled();
  }
);

it('says in a sentence when they come where the times are not known', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  mockSettingsReadable = false;
  await open();
  await press('SkyButton');
  await pass(200);
  expect(written('notifications.priming.message')).toBe(true);
  expect(written('notifications.priming.change')).toBe(false);
});

it('does not ask who has the reminders on already', async () => {
  mockRemindersOn = true;
  await open();
  await press('SkyButton');
  await pass(200);
  expect(onFinish).toHaveBeenCalledWith(null, mockFarewell.play);
  expect(screen.queryByText('notifications.priming.title')).toBeNull();
});

it.each([
  ['SkyButton', true],
  ['QuietLink', false],
])(
  'asks about the reminders also on the way to "How it all works" (%s)',
  async (which, answer) => {
    await open();
    await press('QuietLink');
    expect(onLearnMore).not.toHaveBeenCalled();
    await pass(200);
    expect(screen.getByText('notifications.priming.title')).toBeTruthy();
    await pass(500);
    await press(which);
    // The page, not the flight of the crystal to Home.
    expect(onLearnMore).toHaveBeenCalledWith(answer);
    expect(onFinish).not.toHaveBeenCalled();
  }
);

it('says over the question that "How it all works" comes right after it', async () => {
  await open();
  said.mockClear();
  await press('QuietLink');
  await pass(200);
  expect(screen.getByText('notifications.priming.thenPage')).toBeTruthy();
  expect(said).toHaveBeenCalledWith(
    'notifications.priming.thenPage notifications.priming.title'
  );
});

it('does not promise that page to who goes Home', async () => {
  await open();
  await press('SkyButton');
  await pass(200);
  expect(screen.queryByText('notifications.priming.thenPage')).toBeNull();
});

it('goes straight to "How it all works" where the reminders are on', async () => {
  mockRemindersOn = true;
  await open();
  await press('QuietLink');
  expect(onLearnMore).toHaveBeenCalledWith(null);
  expect(screen.queryByText('notifications.priming.title')).toBeNull();
});

it('takes one answer at a time, and another one when the end could not be written', async () => {
  let written: () => void = () => {};
  onFinish.mockImplementation(
    () => new Promise<void>(done => (written = done))
  );
  await open();
  await press('SkyButton');
  await pass(200);
  await pass(500);
  await press('SkyButton');
  await press('QuietLink');
  expect(onFinish).toHaveBeenCalledTimes(1);

  await act(async () => written());
  expect(mockFarewell.undo).toHaveBeenCalledTimes(1);
  await press('QuietLink');
  expect(onFinish).toHaveBeenCalledTimes(2);
});

it('does not wait for ever for trophies that never answer', async () => {
  mockTrophies = new Promise(() => {});
  await open();
  expect(the('SkyButton').enabled).toBe(false);
  await pass(4000);
  expect(the('SkyButton').enabled).toBe(true);
});

it.each([
  ['done' as const, ['first-habit'], 'trophyWindow'],
  ['done' as const, [], 'dayDone'],
  ['later' as const, [], null],
])(
  'sounds like what happened: %s with %j',
  async (ending, trophies, moment) => {
    mockTrophies = Promise.resolve(trophies);
    await open(ending);
    expect(mockAsked).toHaveBeenLastCalledWith(
      expect.objectContaining({ ready: true, moment })
    );
  }
);
