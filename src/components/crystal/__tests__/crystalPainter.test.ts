/**
 * How the crystal is painted (crystalPainter.ts), told by the steps of one frame: which one
 * loses its colour while a chapter is still ahead. On a dark ground the light around the
 * crystal has no alpha, and a colour filter over it puts it out all at once; it did until
 * 2026-12-28, when somebody browsing the chapters saw the light vanish in a single frame.
 */
import { createMotion, step } from '../crystalMotion';
import { createPainter, makeKit, paintCrystal } from '../crystalPainter';
import { unlitMatrix } from '../crystalUniforms';

interface Paint {
  step: string | null;
  filter: number[] | null;
}
/** What was drawn since the last look: the step's shader and the filter over it. */
let mockDrawn: Paint[] = [];
jest.mock('@shopify/react-native-skia', () => {
  const { CRYSTAL_SKSL } = jest.requireActual('../crystalData');
  const nameOf = (code: string) =>
    Object.keys(CRYSTAL_SKSL).find(name => CRYSTAL_SKSL[name] === code)!;
  const nothing = () => {};
  const canvas = {
    clear: nothing,
    save: nothing,
    restore: nothing,
    scale: nothing,
    translate: nothing,
    drawCircle: nothing,
    drawPath: nothing,
    drawRect: (_rect: unknown, { step, filter }: Paint) =>
      mockDrawn.push({ step, filter }),
  };
  const picture = { makeShaderOptions: () => ({ step: null }) };
  return {
    BlendMode: {},
    ColorType: {},
    AlphaType: {},
    FilterMode: {},
    MipmapMode: {},
    TileMode: {},
    Skia: {
      RuntimeEffect: {
        Make: (code: string) => ({
          makeShaderWithChildren: () => ({ step: nameOf(code) }),
        }),
      },
      Shader: { MakeRadialGradient: () => ({ step: null }) },
      Data: { fromBase64: nothing },
      Image: {
        MakeImage: () => picture,
        MakeImageFromNativeTextureUnstable: () => picture,
      },
      Surface: {
        MakeOffscreen: () => ({
          getCanvas: () => canvas,
          flush: nothing,
          getNativeTextureUnstable: nothing,
        }),
      },
      ColorFilter: { MakeMatrix: (matrix: number[]) => matrix },
      XYWHRect: nothing,
      Path: {},
      PictureRecorder: () => ({
        beginRecording: () => canvas,
        finishRecordingAsPicture: nothing,
      }),
      Paint: () => {
        const paint = {
          step: null as string | null,
          filter: null as number[] | null,
          setShader: (shader: { step: string | null }) => {
            paint.step = shader.step;
          },
          setColorFilter: (filter: number[] | null) => {
            paint.filter = filter;
          },
          setBlendMode: nothing,
          setAntiAlias: nothing,
          setAlphaf: nothing,
          setColor: nothing,
        };
        return paint;
      },
    },
  };
});

const kit = makeKit(false)!;
/** One frame after another on the same painter, as on the screen. */
function screen(theme: boolean) {
  const painter = createPainter(kit, 1, 1, 1)!;
  return (unlit: number, light = theme) => {
    const motion = createMotion({
      stage: 3,
      size: 1,
      day: 0.6,
      gold: false,
      still: true,
      grown: 1,
    });
    mockDrawn = [];
    paintCrystal(painter, kit, { ...step(motion, 0), unlit }, [], light);
    return Object.fromEntries(
      mockDrawn.map(({ step: name, filter }) => [name, filter])
    );
  };
}
const PLAIN = {
  main: null,
  emit: null,
  down: null,
  tight: null,
  wide: null,
  compose: null,
};

it('draws all six steps, and a lit crystal without any filter', () => {
  expect(screen(false)(0)).toEqual(PLAIN);
  expect(screen(true)(0)).toEqual(PLAIN);
});

it('by night takes the colour of the crystal alone: its light only gets weaker', () => {
  const frame = screen(false);
  expect(frame(0.02)).toEqual({ ...PLAIN, main: unlitMatrix(false, 0.02) });
  expect(frame(1)).toEqual({ ...PLAIN, main: unlitMatrix(false, 1) });
  expect(frame(0)).toEqual(PLAIN);
});

it('on paper takes the colour of the whole picture', () => {
  const frame = screen(true);
  expect(frame(1)).toEqual({ ...PLAIN, compose: unlitMatrix(true, 1) });
  expect(frame(0)).toEqual(PLAIN);
});

it('moves the colour over when the look of the app changes under it', () => {
  const frame = screen(false);
  expect(frame(1)).toEqual({ ...PLAIN, main: unlitMatrix(false, 1) });
  expect(frame(1, true)).toEqual({ ...PLAIN, compose: unlitMatrix(true, 1) });
  expect(frame(1, false)).toEqual({ ...PLAIN, main: unlitMatrix(false, 1) });
});
