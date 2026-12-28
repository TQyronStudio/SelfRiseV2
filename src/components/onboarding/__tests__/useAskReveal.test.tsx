/**
 * Step 4 of the intro on the Habits list (useAskReveal.ts): the habit to tick stands above
 * the ask card, again whenever the card comes back, and the user's own scrolling is left alone.
 */
import { act, renderHook } from '@testing-library/react-native';
import { setOnboardingAskTop } from '../askArea';
import { useAskReveal } from '../useAskReveal';

jest.unmock('react-native');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 50, bottom: 0, left: 0, right: 0 }),
}));

/** jest's window is 1334 high; the ask card begins at 900. */
const ASK = 900;
/** Where the habit's row stands in the window; null = not laid out yet. */
let row: { y: number; height: number } | null = null;
const scrollTo = jest.fn();
const card = {
  measureInWindow: (done: (...box: number[]) => void) =>
    done(0, row?.y ?? 0, 350, row?.height ?? 0),
};

function open(over: { asking?: boolean; habitId?: string | null } = {}) {
  const cards = { current: new Map([['new', card as never]]) };
  const list = { current: { scrollTo } as never };
  const frame = { getScrollY: () => 30 };
  return renderHook(
    (props: { asking: boolean; habitId: string | null }) =>
      useAskReveal({ ...props, cards, list, frame }),
    { initialProps: { asking: true, habitId: 'new', ...over } }
  );
}
const pass = (ms: number) => act(() => jest.advanceTimersByTime(ms));
const ask = (top: number | null) => act(() => setOnboardingAskTop(top));

beforeEach(() => {
  jest.useFakeTimers();
  scrollTo.mockClear();
  row = { y: 850, height: 100 };
  setOnboardingAskTop(ASK);
});
afterEach(() => {
  setOnboardingAskTop(null);
  jest.useRealTimers();
});

it('brings the habit above the card, once', () => {
  const { result, rerender } = open();
  expect(result.current).toBe(1334 - ASK);
  pass(450);
  // 950 is the row's end, the card with its air begins at 884.
  expect(scrollTo).toHaveBeenCalledTimes(1);
  expect(scrollTo).toHaveBeenCalledWith({ y: 30 + 66, animated: true });
  // The card grew by a line: whoever has scrolled since then stays where they are.
  ask(ASK - 24);
  rerender({ asking: true, habitId: 'new' });
  pass(3000);
  expect(scrollTo).toHaveBeenCalledTimes(1);
});

it('does it again when the card has been away: the list slid back meanwhile', () => {
  const { result } = open();
  pass(450);
  ask(null);
  expect(result.current).toBe(0);
  ask(ASK);
  pass(450);
  expect(scrollTo).toHaveBeenCalledTimes(2);
});

it('looks again for a row that is not laid out yet', () => {
  row = null;
  open();
  pass(1000);
  expect(scrollTo).not.toHaveBeenCalled();
  row = { y: 850, height: 100 };
  pass(400);
  expect(scrollTo).toHaveBeenCalledTimes(1);
});

it('leaves the list alone when the habit can be seen, or nobody asks', () => {
  row = { y: 300, height: 100 };
  open().unmount();
  open({ habitId: null }).unmount();
  const { result } = open({ asking: false });
  pass(3000);
  expect(scrollTo).not.toHaveBeenCalled();
  expect(result.current).toBe(0);
});
