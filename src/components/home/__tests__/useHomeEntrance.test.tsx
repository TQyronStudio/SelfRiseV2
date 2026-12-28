/**
 * How Home enters (useHomeEntrance.ts): the end of the intro asks it for the place of its
 * crystal, so a Home first opened by it must not move any more.
 */
import { act, renderHook } from '@testing-library/react-native';
import { handover } from '@/src/components/crystal/crystalHandover';
import { useHomeEntrance } from '../useHomeEntrance';

jest.unmock('react-native');
jest.mock('react-native-reanimated', () => ({
  makeMutable: (value: unknown) => ({ value }),
  useSharedValue: (value: unknown) => ({ value }),
}));
const curtain = { t: { value: 0 }, done: false, skip: () => {} };
let mockLaunch: { curtainUp: boolean; clock: unknown };
jest.mock('@/src/components/ui/launchCurtain', () => ({
  useLaunch: () => mockLaunch,
}));

beforeEach(() => {
  mockLaunch = { curtainUp: false, clock: null };
  handover.set('free');
});
afterEach(() => handover.set('free'));

it('settles in on its own', () => {
  const { result } = renderHook(useHomeEntrance);
  expect(result.current).toEqual({ kind: 'settle', clock: undefined });
});

it('opens with the curtain on its clock, also when the intro lies over it', () => {
  mockLaunch = { curtainUp: true, clock: curtain };
  handover.set('covered');
  const { result } = renderHook(useHomeEntrance);
  expect(result.current).toEqual({ kind: 'launch', clock: curtain });
});

it('does not read the clock of a curtain that is gone', () => {
  mockLaunch = { curtainUp: false, clock: { ...curtain, done: true } };
  const { result } = renderHook(useHomeEntrance);
  expect(result.current.clock).toBeUndefined();
});

it.each(['covered', 'joining'] as const)(
  'stands in its place at once when the intro opens it (%s)',
  phase => {
    handover.set(phase);
    const { result, rerender } = renderHook(useHomeEntrance);
    expect(result.current.clock).toMatchObject({ t: { value: 1 }, done: true });
    // And it stays so: no entrance once the intro is gone.
    act(() => handover.set('free'));
    rerender(undefined);
    expect(result.current.clock).toMatchObject({ t: { value: 1 }, done: true });
  }
);

it('an intro started again later changes nothing', () => {
  const { result, rerender } = renderHook(useHomeEntrance);
  act(() => handover.set('covered'));
  rerender(undefined);
  expect(result.current.clock).toBeUndefined();
});
