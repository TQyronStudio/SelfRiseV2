/**
 * When Home's crystal rests under the intro (OnboardingFlow.tsx): while the intro lies over
 * Home. In step 4 the app is open: whoever goes to look at Home has to find it alive.
 */
import React from 'react';
import { act, render } from '@testing-library/react-native';
import { handover } from '@/src/components/crystal/crystalHandover';
import { OnboardingFlow } from '../OnboardingFlow';

jest.unmock('react-native');
jest.mock('react-native-reanimated', () => ({
  makeMutable: (value: unknown) => ({ value }),
}));
let mockPath = '/';
jest.mock('expo-router', () => ({
  router: { navigate: jest.fn(), push: jest.fn() },
  usePathname: () => mockPath,
}));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
const mockTutorial = {
  state: { onboardingScreen: null as number | null },
  actions: {},
  showOnboardingWelcome: false,
  isFirstLaunch: true,
  onboardingHabitId: 'h',
  onboardingHabitResolved: true,
};
jest.mock('@/src/contexts/TutorialContext', () => ({
  ONBOARDING_CHECK_SCREEN: 4,
  useTutorial: () => mockTutorial,
}));
jest.mock('@/src/contexts/HabitsContext', () => ({
  useHabits: () => ({
    state: {
      isLoading: false,
      habits: [{ id: 'h', name: 'Water', icon: 'water', color: 'blue' }],
    },
  }),
}));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ c: { habit: { blue: '#0000FF' } } }),
}));
jest.mock('@/src/constants/habitIcons', () => ({ HABIT_ICON_MAP: {} }));
jest.mock('@/src/services/analytics', () => ({
  FirstDayAnalytics: { onboardingCompleted: jest.fn() },
}));
jest.mock('../sky', () => ({ Sky: () => null, skyStyles: {} }));
jest.mock('../parts', () => ({}));
jest.mock('../WelcomeStep', () => ({ WelcomeStep: () => null }));
jest.mock('../HabitStep', () => ({ HabitStep: () => null }));
jest.mock('../GoalStep', () => ({ GoalStep: () => null }));
jest.mock('../GratitudeStep', () => ({ GratitudeStep: () => null }));
let mockReach: (ending: 'done' | 'later') => void = () => {};
jest.mock('../OnboardingAsk', () => ({
  OnboardingAsk: ({ onEnding }: { onEnding: typeof mockReach }) => {
    mockReach = onEnding;
    return null;
  },
}));
jest.mock('../OnboardingEnding', () => ({ OnboardingEnding: () => null }));

function open(screen: number | null, path: string, welcome = false) {
  mockTutorial.state.onboardingScreen = screen;
  mockTutorial.showOnboardingWelcome = welcome;
  mockPath = path;
  return render(<OnboardingFlow />);
}

it.each([
  { what: 'on the welcome page', screen: null, path: '/', welcome: true },
  { what: 'in the first steps', screen: 1, path: '/', welcome: false },
  { what: 'in step 4 on Habits', screen: 4, path: '/habits', welcome: false },
])('rests $what', ({ screen, path, welcome }) => {
  open(screen, path, welcome);
  expect(handover.phase()).toBe('covered');
});

it('is alive when they go to look at Home in step 4, and rests again under the ending', () => {
  const { rerender, unmount } = open(4, '/habits');
  mockPath = '/';
  rerender(<OnboardingFlow />);
  expect(handover.phase()).toBe('free');
  act(() => mockReach('done')); // ticked there
  expect(handover.phase()).toBe('covered');
  unmount();
  expect(handover.phase()).toBe('free');
});

it('is alive when there is no intro', () => {
  const { rerender } = open(1, '/');
  mockTutorial.state.onboardingScreen = null;
  rerender(<OnboardingFlow />);
  expect(handover.phase()).toBe('free');
});
