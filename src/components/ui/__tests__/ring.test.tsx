/**
 * The ring of a goal's detail (Ring.tsx): the first fill waits for the page to stand, a change
 * after it answers at once and is full before the window "Goal reached" opens.
 */
import React from 'react';
import { render } from '@testing-library/react-native';
import { BAR_FIRST_MS } from '@/src/screens/goals/goalsPageLogic';
import { Ring, RING_CHANGE_MS } from '../Ring';

jest.unmock('react-native');
interface MockFill {
  to: number;
  ms: number;
  wait: number;
}
const mockFills: MockFill[] = [];
jest.mock('react-native-reanimated', () => {
  const { useRef } = jest.requireActual('react');
  return {
    Easing: { out: () => undefined, cubic: undefined },
    withTiming: (to: number, { duration }: { duration: number }) => ({
      to,
      ms: duration,
      wait: 0,
    }),
    withDelay: (wait: number, fill: MockFill) => ({ ...fill, wait }),
    useSharedValue: () =>
      useRef({
        set value(fill: MockFill) {
          mockFills.push(fill);
        },
      }).current,
  };
});
jest.mock('@shopify/react-native-skia', () => ({
  Canvas: 'Canvas',
  Circle: 'Circle',
  Path: 'Path',
  Skia: {
    Path: { Make: () => ({ addArc: jest.fn() }) },
    XYWHRect: jest.fn(),
  },
}));
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ c: { track: '#EEE' } }),
}));
jest.mock('../primitives', () => ({ AppText: 'AppText' }));
jest.mock('../RollingNumber', () => ({ RollingNumber: 'RollingNumber' }));

beforeEach(() => mockFills.splice(0));

it('fills up slowly when the page opens, and at once after a log', () => {
  const { rerender } = render(<Ring fraction={0.64} color="#000" />);
  expect(mockFills).toEqual([{ to: 0.64, ms: 900, wait: 200 }]);
  rerender(<Ring fraction={1.2} color="#000" />);
  expect(mockFills[1]).toEqual({ to: 1, ms: RING_CHANGE_MS, wait: 0 });
  // The window comes over a full ring, also when the page needs a moment to render.
  expect(RING_CHANGE_MS).toBeLessThanOrEqual(BAR_FIRST_MS - 100);
});

it('answers the first log of a goal at zero at once', () => {
  const now = jest.spyOn(Date, 'now').mockReturnValue(5000);
  const { rerender } = render(<Ring fraction={0} color="#000" />);
  now.mockReturnValue(9000);
  rerender(<Ring fraction={1} color="#000" />);
  expect(mockFills[1]).toEqual({ to: 1, ms: RING_CHANGE_MS, wait: 0 });
  now.mockRestore();
});

it('still opens slowly when its numbers come a moment later', () => {
  const { rerender } = render(<Ring fraction={0} color="#000" />);
  rerender(<Ring fraction={0.5} color="#000" />);
  expect(mockFills[1]).toEqual({ to: 0.5, ms: 900, wait: 200 });
});
