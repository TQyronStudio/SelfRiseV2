/**
 * Draws the hovering crystal with Skia, on the UI thread.
 *
 * Six steps a frame: the crystal into its own surface, its light into a small one, the light
 * blurred three times (down, tight, wide), and all of it put together on the screen.
 *
 * WHY THE SURFACES ARE MADE ONCE AND NEVER SNAPSHOTTED
 * In this version of the library `dispose()` does nothing on a phone: a snapshot a frame
 * would stay in memory until the garbage collector comes (4 MB each, 30 a second). So every
 * surface is wrapped into ONE lasting picture of its own texture; after `flush()` that
 * picture shows whatever was drawn last. A frame then creates only a few numbers.
 *
 * WHY THE UI THREAD
 * Each thread has its own graphics context: a surface can only be used where it was made,
 * and the screen is drawn on the main thread.
 */
import {
  BlendMode,
  ColorType,
  AlphaType,
  FilterMode,
  MipmapMode,
  Skia,
  TileMode,
  type SkCanvas,
  type SkImage,
  type SkPaint,
  type SkPicture,
  type SkRuntimeEffect,
  type SkShader,
  type SkSurface,
} from '@shopify/react-native-skia';
import {
  CRYSTAL_FLASH,
  CRYSTAL_SKSL,
  CRYSTAL_TABLE_CELLS,
  type CrystalChapter,
  type CrystalPalette,
} from './crystalData';
import {
  crystalChapters,
  type CrystalHue,
  crystalPalettes,
  stoneColours,
  stoneOf,
} from './crystalHue';
import {
  CrystalPose,
  moteAt,
  Mote,
  STAGE_CX,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  step,
  createMotion,
  VIEW,
} from './crystalMotion';
import {
  Bounds,
  composeUniforms,
  COMPOSE_UNIFORMS,
  DayColours,
  dayColours,
  SHAPE_UNIFORMS,
  shapeUniforms,
  starsNow,
  UNIFORM_PX,
  unlitMatrix,
} from './crystalUniforms';

/** The small surfaces of the glow, in pixels: a half, a quarter and an eighth of the stage. */
const EMIT_W = 200;
const EMIT_H = 150;
const SOFT_W = 100;
const SOFT_H = 75;
const WIDE_W = 50;
const WIDE_H = 38;

/** The compiled steps. */
export interface CrystalEffects {
  main: SkRuntimeEffect;
  emit: SkRuntimeEffect;
  down: SkRuntimeEffect;
  tight: SkRuntimeEffect;
  wide: SkRuntimeEffect;
  compose: SkRuntimeEffect;
}

let effects: CrystalEffects | null | undefined;

/** null = this phone cannot compile them. */
function crystalEffects(): CrystalEffects | null {
  if (effects !== undefined) return effects;
  try {
    const make = (code: string) => Skia.RuntimeEffect.Make(code);
    const main = make(CRYSTAL_SKSL.main);
    const emit = make(CRYSTAL_SKSL.emit);
    const down = make(CRYSTAL_SKSL.down);
    const tight = make(CRYSTAL_SKSL.tight);
    const wide = make(CRYSTAL_SKSL.wide);
    const compose = make(CRYSTAL_SKSL.compose);
    effects =
      main && emit && down && tight && wide && compose ? { main, emit, down, tight, wide, compose } : null;
  } catch {
    effects = null;
  }
  return effects;
}

const tables = new Map<string, readonly SkImage[] | null>();

/** Each chapter's walls and faces as a small picture the shader reads. null = one cannot be made. */
function chapterTables(
  cut: string,
  chapters: readonly CrystalChapter[]
): readonly SkImage[] | null {
  const known = tables.get(cut);
  if (known !== undefined) return known;
  let all: readonly SkImage[] | null;
  try {
    const made = chapters.map(ch =>
      Skia.Image.MakeImage(
        {
          width: CRYSTAL_TABLE_CELLS,
          height: ch.rows,
          colorType: ColorType.RGBA_F16,
          alphaType: AlphaType.Premul,
        },
        Skia.Data.fromBase64(ch.table),
        CRYSTAL_TABLE_CELLS * 8
      )
    );
    all = made.every((image): image is SkImage => image !== null) ? made : null;
  } catch {
    all = null;
  }
  tables.set(cut, all);
  return all;
}

interface Layer {
  surface: SkSurface;
  canvas: SkCanvas;
  /** The surface's own texture as a lasting shader. */
  shader: SkShader;
}

export interface CrystalPainter {
  k: number;
  density: number;
  sceneScale: number;
  scene: Layer;
  emit: Layer;
  down: Layer;
  tight: Layer;
  wide: Layer;
  shapePaint: SkPaint;
  emitPaint: SkPaint;
  composePaint: SkPaint;
  downPaint: SkPaint;
  tightPaint: SkPaint;
  widePaint: SkPaint;
  /** The cloud of light on a light card: behind the crystal in its own colour, behind the golden one. */
  veils: readonly [SkPaint, SkPaint];
  sparkPaint: SkPaint;
  glowPaints: SkPaint[];
  glowKey: string;
  /** How much of the colour the filter takes away now, and for which ground. */
  unlitKey: number;
  clear: Float32Array;
  shape: number[];
  compose: number[];
  bounds: Bounds;
  colours: DayColours | null;
  coloursOf: CrystalPalette | null;
  tables: (SkShader | null)[];
}

/** What a frame needs besides the pose. Lives on the UI thread, sent once. */
export interface CrystalKit {
  effects: CrystalEffects;
  chapters: readonly CrystalChapter[];
  /** One for each chapter (chapterTables). */
  tables: readonly SkImage[];
  dark: CrystalPalette;
  light: CrystalPalette;
  /** The colours of the cloud behind a flaring crystal on a light card, red to blue, 0–255. */
  veil: readonly (readonly [number, number, number])[];
  flash: { azimuth: number; height: number };
  /** Android hands our own surface back as "not premultiplied". */
  unpremultiplied: boolean;
}

/** From the middle out; a stone has its own (stoneColours.ts). */
const ICE_VEIL: CrystalKit['veil'] = [
  [24, 92, 232],
  [34, 108, 240],
  [52, 126, 246],
  [70, 142, 250],
  [90, 160, 255],
];

/** null = this phone cannot draw the crystal: the caller shows its still picture. */
export function makeKit(
  unpremultiplied: boolean,
  hue: CrystalHue = 'ice'
): CrystalKit | null {
  const fx = crystalEffects();
  if (!fx) return null;
  const stone = hue === 'ice' ? null : stoneOf(hue);
  const chapters = crystalChapters(hue);
  const images = chapterTables(stone ?? 'ice', chapters);
  if (!images) return null;
  return {
    effects: fx,
    chapters,
    tables: images,
    ...crystalPalettes(hue),
    veil: stone ? stoneColours(stone).veil : ICE_VEIL,
    flash: CRYSTAL_FLASH,
    unpremultiplied,
  };
}

function makeLayer(width: number, height: number, linear: boolean): Layer | null {
  'worklet';
  const surface = Skia.Surface.MakeOffscreen(width, height);
  if (!surface) return null;
  const canvas = surface.getCanvas();
  canvas.clear(new Float32Array(4));
  surface.flush();
  const picture = Skia.Image.MakeImageFromNativeTextureUnstable(
    surface.getNativeTextureUnstable(),
    width,
    height,
    false
  );
  const shader = picture.makeShaderOptions(
    TileMode.Clamp,
    TileMode.Clamp,
    linear ? FilterMode.Linear : FilterMode.Nearest,
    MipmapMode.None
  );
  return { surface, canvas, shader };
}

function paintOf(shader: SkShader): SkPaint {
  'worklet';
  const paint = Skia.Paint();
  paint.setBlendMode(BlendMode.Src);
  paint.setShader(shader);
  return paint;
}

/**
 * Makes everything that lasts. `k` = points on the screen per point of the stage, `density` =
 * pixels per point, `sceneScale` = pixels of the crystal's own surface per stage point (the
 * quality step: the glow and the field stay the same).
 */
export function createPainter(
  kit: CrystalKit,
  k: number,
  density: number,
  sceneScale: number
): CrystalPainter | null {
  'worklet';
  const exact = Math.abs(sceneScale - k * density) < 0.001;
  const scene = makeLayer(Math.round(STAGE_WIDTH * sceneScale), Math.round(STAGE_HEIGHT * sceneScale), !exact);
  const emit = makeLayer(EMIT_W, EMIT_H, true);
  const down = makeLayer(SOFT_W, SOFT_H, true);
  const tight = makeLayer(SOFT_W, SOFT_H, true);
  const wide = makeLayer(WIDE_W, WIDE_H, true);
  if (!scene || !emit || !down || !tight || !wide) return null;
  const un = [kit.unpremultiplied ? 1 : 0];
  // The cloud behind a new chapter or a new level on a light card (the demo's veil).
  const fades = [0.86, 0.66, 0.36, 0.11, 0];
  const veil = (steps: CrystalKit['veil']): SkPaint => {
    'worklet';
    const paint = Skia.Paint();
    paint.setShader(
      Skia.Shader.MakeRadialGradient(
        { x: 0, y: 0 },
        1,
        steps.map(([red, green, blue], i) =>
          Float32Array.of(red / 255, green / 255, blue / 255, fades[i] ?? 0)
        ),
        [0, 0.3, 0.55, 0.78, 1],
        TileMode.Clamp
      )
    );
    return paint;
  };
  const ownVeil = veil(kit.veil);
  const goldVeil = veil([
    [255, 158, 24],
    [255, 172, 44],
    [255, 188, 78],
    [255, 202, 112],
    [255, 214, 140],
  ]);
  const shapePaint = Skia.Paint();
  const emitPaint = Skia.Paint();
  const composePaint = Skia.Paint();
  const sparkPaint = Skia.Paint();
  sparkPaint.setAntiAlias(true);
  const shape: number[] = [];
  for (let i = 0; i < SHAPE_UNIFORMS; i++) shape.push(0);
  const compose: number[] = [];
  for (let i = 0; i < COMPOSE_UNIFORMS; i++) compose.push(0);
  return {
    k,
    density,
    sceneScale,
    scene,
    emit,
    down,
    tight,
    wide,
    shapePaint,
    emitPaint,
    composePaint,
    downPaint: paintOf(kit.effects.down.makeShaderWithChildren(un, [emit.shader])),
    tightPaint: paintOf(kit.effects.tight.makeShaderWithChildren(un, [down.shader])),
    widePaint: paintOf(kit.effects.wide.makeShaderWithChildren(un, [down.shader])),
    veils: [ownVeil, goldVeil],
    sparkPaint,
    glowPaints: [],
    glowKey: '',
    unlitKey: 0,
    clear: new Float32Array(4),
    shape,
    compose,
    bounds: { left: 0, top: 0, right: STAGE_WIDTH, bottom: STAGE_HEIGHT },
    colours: null,
    coloursOf: null,
    tables: [],
  };
}

function toScreen(linear: number): number {
  'worklet';
  return Math.pow(Math.max(0, Math.min(1, linear)), 1 / 2.2);
}

/** Soft dots for the dust and the stars: two colours of the field and the halo, as gradients one unit wide. */
function glowPaints(painter: CrystalPainter, colours: DayColours, gold: boolean, light: boolean): void {
  'worklet';
  const key = `${gold ? 1 : 0}${light ? 1 : 0}${Math.round(colours.key * 20)}`;
  if (painter.glowKey === key) return;
  painter.glowKey = key;
  const at = gold ? 3 : 0;
  painter.glowPaints = [colours.fa, colours.fb, colours.halo].map(c => {
    const paint = Skia.Paint();
    const r = toScreen(c[at]!);
    const g = toScreen(c[at + 1]!);
    const b = toScreen(c[at + 2]!);
    paint.setShader(
      Skia.Shader.MakeRadialGradient(
        { x: 0, y: 0 },
        1,
        [Float32Array.of(r, g, b, 1), Float32Array.of(r, g, b, 0)],
        null,
        TileMode.Clamp
      )
    );
    paint.setBlendMode(light ? BlendMode.SrcOver : BlendMode.Plus);
    return paint;
  });
}

function drawDot(canvas: SkCanvas, paint: SkPaint, x: number, y: number, r: number, alpha: number): void {
  'worklet';
  canvas.save();
  canvas.translate(x, y);
  canvas.scale(r, r);
  paint.setAlphaf(alpha);
  canvas.drawCircle(0, 0, 1, paint);
  canvas.restore();
}

function drawStar(canvas: SkCanvas, painter: CrystalPainter, x: number, y: number, k: number): void {
  'worklet';
  const r = 3 + 5 * k;
  const glow = painter.glowPaints[2];
  if (glow) drawDot(canvas, glow, x, y, r * 1.1, 0.75 * k);
  const path = Skia.Path.Make();
  const arms = [0, r, Math.PI / 2, r * 1.25];
  for (let i = 0; i < 4; i += 2) {
    for (let side = -1; side <= 1; side += 2) {
      const cx = Math.cos(arms[i]!) * side;
      const cy = Math.sin(arms[i]!) * side;
      const l = arms[i + 1]!;
      path.moveTo(x + cx * l, y + cy * l);
      path.lineTo(x - cy * 0.62, y + cx * 0.62);
      path.lineTo(x + cy * 0.62, y - cx * 0.62);
      path.close();
    }
  }
  path.addCircle(x, y, 0.9 + 0.5 * k);
  painter.sparkPaint.setColor(Float32Array.of(1, 1, 1, Math.min(1, k * 1.15)));
  canvas.drawPath(path, painter.sparkPaint);
}

/** Draws one moment and returns it as a picture for the canvas on the screen. */
export function paintCrystal(
  painter: CrystalPainter,
  kit: CrystalKit,
  pose: CrystalPose,
  dust: readonly Mote[],
  light: boolean
): SkPicture {
  'worklet';
  const palette = light ? kit.light : kit.dark;
  let colours = painter.colours;
  if (!colours || painter.coloursOf !== palette || Math.abs(colours.key - pose.day) > 0.0005) {
    colours = dayColours(palette, pose.day, light);
    painter.colours = colours;
    painter.coloursOf = palette;
  }

  // A chapter still ahead has little colour (unlitMatrix). On paper that is the whole picture;
  // on a dark ground only the crystal: the light around it has no alpha there, and a filter
  // over it puts it out all at once, with the first step of what should be a slow dimming.
  const unlitKey = pose.unlit * (light ? 1 : -1);
  if (painter.unlitKey !== unlitKey) {
    painter.unlitKey = unlitKey;
    const filter = pose.unlit > 0 ? Skia.ColorFilter.MakeMatrix(unlitMatrix(light, pose.unlit)) : null;
    painter.composePaint.setColorFilter(light ? filter : null);
    painter.shapePaint.setColorFilter(light ? null : filter);
  }

  // 1 + 2: the crystal and its light. Two crystals only while a chapter turns into the next.
  const scene = painter.scene.canvas;
  const emit = painter.emit.canvas;
  scene.clear(painter.clear);
  emit.clear(painter.clear);
  let half = 0;
  let weight = 0;
  for (const one of pose.list) {
    const ch = kit.chapters[one.stage];
    const image = kit.tables[one.stage];
    if (!ch || !image || one.grow <= 0) continue;
    half += ch.half * one.grow;
    weight += one.grow;
    let table = painter.tables[one.stage];
    if (!table) {
      table = image.makeShaderOptions(TileMode.Clamp, TileMode.Clamp, FilterMode.Nearest, MipmapMode.None);
      painter.tables[one.stage] = table;
    }
    const b = painter.bounds;
    shapeUniforms(
      painter.shape,
      pose,
      ch,
      one.grow,
      pose.size,
      palette,
      colours,
      light,
      1 / painter.sceneScale,
      b
    );
    if (b.right <= b.left || b.bottom <= b.top) continue;
    const rect = Skia.XYWHRect(b.left, b.top, b.right - b.left, b.bottom - b.top);
    painter.shapePaint.setShader(kit.effects.main.makeShaderWithChildren(painter.shape, [table]));
    scene.save();
    scene.scale(painter.sceneScale, painter.sceneScale);
    scene.drawRect(rect, painter.shapePaint);
    scene.restore();
    // One pixel of the glow's surface is two points of the stage.
    painter.shape[UNIFORM_PX] = 2 / (ch.scale * pose.size);
    painter.emitPaint.setShader(kit.effects.emit.makeShaderWithChildren(painter.shape, [table]));
    emit.save();
    emit.scale(EMIT_W / STAGE_WIDTH, EMIT_H / STAGE_HEIGHT);
    emit.drawRect(rect, painter.emitPaint);
    emit.restore();
  }
  // Each step reads the texture of the one before, so that has to be sent off first. One
  // `flush` sends everything this thread has drawn, on all the surfaces.
  painter.emit.surface.flush();

  // 3: the light, blurred.
  painter.down.canvas.drawRect(Skia.XYWHRect(0, 0, SOFT_W, SOFT_H), painter.downPaint);
  painter.down.surface.flush();
  painter.tight.canvas.drawRect(Skia.XYWHRect(0, 0, SOFT_W, SOFT_H), painter.tightPaint);
  painter.wide.canvas.drawRect(Skia.XYWHRect(0, 0, WIDE_W, WIDE_H), painter.widePaint);
  painter.wide.surface.flush();

  // 4: all of it together, on the screen.
  composeUniforms(
    painter.compose,
    pose,
    weight > 0 ? half / weight : 30,
    palette,
    colours,
    light,
    kit.unpremultiplied,
    painter.k * painter.density,
    painter.sceneScale
  );
  painter.composePaint.setShader(
    kit.effects.compose.makeShaderWithChildren(painter.compose, [
      painter.scene.shader,
      painter.emit.shader,
      painter.down.shader,
      painter.tight.shader,
      painter.wide.shader,
    ])
  );
  const recorder = Skia.PictureRecorder();
  const canvas = recorder.beginRecording(
    Skia.XYWHRect(0, 0, VIEW.width * painter.k, VIEW.height * painter.k)
  );
  canvas.scale(painter.k, painter.k);
  canvas.translate(-VIEW.x, -VIEW.y);
  if (light && pose.blaze > 0.004) {
    canvas.save();
    canvas.translate(STAGE_CX, VIEW.y + VIEW.height / 2 - 12);
    canvas.scale(VIEW.width / 2, VIEW.height / 2 - 12);
    const veil = painter.veils[pose.goldY > 2 ? 1 : 0];
    veil.setAlphaf(pose.blaze * 0.55);
    canvas.drawCircle(0, 0, 1, veil);
    canvas.restore();
  }
  canvas.drawRect(Skia.XYWHRect(VIEW.x, VIEW.y, VIEW.width, VIEW.height), painter.composePaint);

  const only = pose.list.length === 1 ? pose.list[0] : undefined;
  const ch = only && only.grow >= 1 ? kit.chapters[only.stage] : undefined;
  const stars = pose.glint > 0.5 && ch ? starsNow(ch, pose, pose.size, kit.flash) : [];
  if (dust.length > 0 || stars.length > 0) {
    glowPaints(painter, colours, pose.goldY > 2, light);
    for (const p of dust) {
      const at = moteAt(p);
      const soft = painter.glowPaints[p.hue < 0.62 ? 0 : 1];
      if (!at || !soft) continue;
      drawDot(canvas, soft, at.x, at.y, at.r * 4.2, (light ? 0.42 : 0.55) * at.alpha);
      if (light) {
        drawDot(canvas, soft, at.x, at.y, at.r * 0.9, 0.95 * at.alpha);
      } else {
        painter.sparkPaint.setColor(Float32Array.of(1, 1, 1, 0.9 * at.alpha));
        canvas.drawCircle(at.x, at.y, at.r * 0.62, painter.sparkPaint);
      }
    }
    for (const s of stars) drawStar(canvas, painter, s.x, s.y, s.k);
  }
  return recorder.finishRecordingAsPicture();
}

/**
 * Draws everything once into the void, on whatever thread it runs: the system then has the
 * compiled programs ready and the first real frame costs 20 ms instead of a third of a
 * second (measured 2026-12-24 in the simulator with an empty cache).
 */
export function rehearse(kit: CrystalKit, light: boolean): void {
  'worklet';
  const painter = createPainter(kit, 1, 1, 1);
  const surface = Skia.Surface.MakeOffscreen(VIEW.width, VIEW.height);
  if (!painter || !surface) return;
  const motion = createMotion({ stage: 1, size: 1, day: 0.5, gold: false, still: false, grown: 1 });
  const mote: Mote = { t: 0.5, x0: 0, y0: 200, dx: 20, up: -10, r: 1, life: 1, hue: 0 };
  const canvas = surface.getCanvas();
  canvas.drawPicture(paintCrystal(painter, kit, step(motion, 0.016), [mote], light));
  drawStar(canvas, painter, 100, 100, 1);
  surface.flush();
}
