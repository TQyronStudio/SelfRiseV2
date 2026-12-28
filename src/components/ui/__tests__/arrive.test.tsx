/**
 * What comes in lands exactly in its place, on a slow Android phone too: Reanimated's `entering`
 * may lose its last frames there and gives back only the opacity, so it must never move a thing.
 */
import { render } from '@testing-library/react-native';
import fs from 'fs';
import path from 'path';
import { StyleSheet, Text } from 'react-native';
import { Arrive } from '../Arrive';

jest.unmock('react-native');

/** Every value of the entrance: where it began, and what was started on it. */
const mockValues: { value: unknown }[] = [];
jest.mock('react-native-reanimated', () => {
  const { useRef } = jest.requireActual('react');
  return {
    __esModule: true,
    default: { View: 'AnimatedView' },
    useSharedValue: (first: number) => {
      const kept = useRef(null);
      if (!kept.current) mockValues.push((kept.current = { value: first }));
      return kept.current;
    },
    useAnimatedStyle: (style: () => object) => style(),
    withDelay: (delay: number, what: object) => ({ delay, ...what }),
    withTiming: (to: number, how: object) => ({ to, ...how }),
    withSpring: (to: number, spring: object) => ({ to, spring }),
  };
});

const styleOf = (screen: ReturnType<typeof render>) =>
  StyleSheet.flatten(
    screen.UNSAFE_getByType('AnimatedView' as never).props.style
  );
beforeEach(() => {
  mockValues.length = 0;
});

describe('something that comes in', () => {
  it.each([
    { from: 'below', sets: { opacity: 0, transform: [{ translateY: 25 }] } },
    { from: 'right', sets: { opacity: 0, transform: [{ translateX: 25 }] } },
    { from: 'left', sets: { opacity: 0, transform: [{ translateX: -25 }] } },
    { from: 'nothing', sets: { transform: [{ scale: 0 }] } },
  ] as const)(
    'sets off from $from and lands in its place',
    ({ from, sets }) => {
      const thing = () => (
        <Arrive from={from} style={{ margin: 3 }}>
          <Text>a</Text>
        </Arrive>
      );
      const screen = render(thing());
      expect(styleOf(screen)).toMatchObject({ margin: 3, ...sets });
      mockValues[0]!.value = 1;
      screen.rerender(thing());
      const end = styleOf(screen);
      expect(Object.values(end.transform[0])).toEqual([
        expect.closeTo(from === 'nothing' ? 1 : 0),
      ]);
      expect(end.opacity ?? 1).toBe(1);
    }
  );

  it('waits for its turn, and moves only once', () => {
    const screen = render(<Arrive delay={80} duration={300} />);
    expect(mockValues).toEqual([
      { value: { delay: 80, to: 1, duration: 300 } },
    ]);
    mockValues[0]!.value = 1;
    screen.rerender(<Arrive delay={90} duration={300} />);
    expect(mockValues).toEqual([{ value: 1 }]);
  });

  it('is there from the start where nothing new has come', () => {
    expect(styleOf(render(<Arrive still />)).opacity).toBe(1);
    expect(mockValues).toEqual([{ value: 1 }]);
  });
});

it('nothing in the app moves in with `entering`', () => {
  const found: string[] = [];
  const look = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const at = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== '__tests__') look(at);
      } else if (/\.tsx?$/.test(entry.name)) {
        const code = fs.readFileSync(at, 'utf8');
        const moving = code.match(
          /\b(FadeIn(Up|Down|Left|Right)|(Zoom|Slide|Bounce|Flip|Stretch|Roll|Pinwheel|LightSpeed)In\w*)\b/g
        );
        if (moving) found.push(`${path.basename(at)}: ${moving.join(', ')}`);
      }
    }
  };
  ['src', 'app'].forEach(dir => look(path.join(process.cwd(), dir)));
  expect(found).toEqual([]);
});
