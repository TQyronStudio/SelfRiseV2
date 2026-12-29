/**
 * The light over a leaning trophy (MedalLight.tsx) on a phone that cannot run the shader: there
 * the library throws, and the medal has to stay on the screen without its light.
 */
import React from 'react';
import { render } from '@testing-library/react-native';
import { MedalLight } from '../MedalLight';

// The global setup replaces react-native with a few stubs; this test renders.
jest.unmock('react-native');
jest.mock('@/src/contexts/ThemeContext', () => ({
  useDesign: () => ({ mode: 'light' }),
}));
jest.mock('react-native-reanimated', () => ({
  useDerivedValue: (look: () => unknown) => ({ value: look() }),
}));
const mockMake = jest.fn();
jest.mock('@shopify/react-native-skia', () => ({
  Canvas: 'Canvas',
  Fill: 'Fill',
  FilterMode: {},
  ImageShader: 'ImageShader',
  Shader: 'Shader',
  Skia: { RuntimeEffect: { Make: (code: string) => mockMake(code) } },
  useImage: () => ({}),
}));

const light = (rarity: 'rare' | 'epic') =>
  render(
    <MedalLight
      tilt={{ value: { x: 0.2, y: 0 } } as never}
      rarity={rarity}
      size={124}
      rim={3.5}
    />
  );

it('leaves the medal without light where the shader cannot be made, and does not try again', () => {
  const quiet = jest.spyOn(console, 'warn').mockImplementation(() => {});
  mockMake.mockImplementation(() => {
    throw new Error('no such luck');
  });
  expect(light('rare').toJSON()).toBeNull();
  expect(light('rare').toJSON()).toBeNull();
  expect(mockMake).toHaveBeenCalledTimes(1);
  quiet.mockRestore();
});

it('lies over the medal and its shards where it can', () => {
  mockMake.mockImplementation(() => ({}));
  const { width, left } = light('epic').toJSON().props.style[1] as {
    width: number;
    left: number;
  };
  expect(width).toBeCloseTo(161, 0);
  expect(left).toBeCloseTo((124 - 161) / 2, 0);
});
