/**
 * Still pictures of the crystal for the small places (the level panel, the levels page, and
 * Home on a phone that cannot run the shader).
 *
 *   node scripts/crystal-float/stills.mjs                    -> assets/crystal/stage-1..6.png
 *   node scripts/crystal-float/stills.mjs OUT_DIR dark 1 2   another place or look, only some chapters
 *   node scripts/crystal-float/stills.mjs assets/crystal unlit 2 3 4 5 6
 *       -> stage-N-unlit-dark.png, stage-N-unlit-light.png: a chapter still ahead, for each mode (half the size)
 *   node scripts/crystal-float/stills.mjs assets/crystal month 1 2 3 4 5
 *       -> month-N.png and month-N-unlit-dark.png, -light.png: the crystal of a month by the challenge's stars
 *
 * Drawn by the app's own code (crystalData.ts, crystalUniforms.ts) with canvaskit-wasm from
 * node_modules, so they are the same crystal as the live one. Needs Node 24 (reads TypeScript).
 * No graphics card: about 20 seconds a picture (the unlit ones 5).
 */
import { Buffer } from 'node:buffer';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire, registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..', '..');
// The app's files import each other without an ending.
registerHooks({
  resolve: (what, ctx, next) =>
    next(/^\.\.?\//.test(what) && !/\.\w+$/.test(what) && ctx.parentURL?.endsWith('.ts') ? `${what}.ts` : what, ctx),
});
const app = name => import(path.join(ROOT, 'src/components/crystal', name));
const { CRYSTAL_CHAPTERS, CRYSTAL_SKSL, CRYSTAL_TABLE_CELLS } = await app('crystalData.ts');
const { CRYSTAL_PALETTES, monthStage } = await app('crystalHue.ts');
const { SHAPE_UNIFORMS, dayColours, shapeUniforms, unlitMatrix } = await app('crystalUniforms.ts');
const { createMotion, step, STAGE_HEIGHT, STAGE_WIDTH } = await app('crystalMotion.ts');

/** The side each crystal looks best from (radians), and the light inside. */
const ANGLES = [2.3, 1.6, 1.6, 3.0, 2.3, 1.6];
const DAY = 0.62;
/** A finished month shines as a finished day does. */
const MONTH_DAY = 0.9;
/** The picture in pixels: 128 pt tall at three pixels a point, as wide as the widest crystal. */
const TALL = 384;
const WIDE = 512;
/** Without its light: the app's own colour matrix, so the small ones match the large live one. */
const UNLIT = { dark: unlitMatrix(false, 1), light: unlitMatrix(true, 1) };

const bin = path.join(ROOT, 'node_modules/canvaskit-wasm/bin/full');
const CK = await createRequire(import.meta.url)(path.join(bin, 'canvaskit.js'))({ locateFile: f => path.join(bin, f) });
const effect = CK.RuntimeEffect.Make(CRYSTAL_SKSL.main, e => console.error(e));

/** The pictures of one chapter: as it is, or through each of the colour matrices. */
function draw(stage, mode, tall, matrices = { '': null }, hue = 'ice', day = DAY) {
  const wide = (WIDE * tall) / TALL;
  const ch = CRYSTAL_CHAPTERS[stage];
  const light = mode === 'light';
  const scale = (tall / ((ch.top - ch.bot) * ch.scale)) * 0.985;
  const motion = createMotion({ stage, size: 1, day, gold: false, still: true, grown: 1 });
  motion.angle = ANGLES[stage];
  const pose = { ...step(motion, 0), glint: 1 };
  const palette = CRYSTAL_PALETTES[hue][mode];
  const u = new Array(SHAPE_UNIFORMS).fill(0);
  const box = {};
  shapeUniforms(u, pose, ch, 1, 1, palette, dayColours(palette, day, light), light, 1 / scale, box);
  const table = CK.MakeImage(
    { width: CRYSTAL_TABLE_CELLS, height: ch.rows, colorType: CK.ColorType.RGBA_F16, alphaType: CK.AlphaType.Premul, colorSpace: CK.ColorSpace.SRGB },
    new Uint8Array(Buffer.from(ch.table, 'base64')),
    CRYSTAL_TABLE_CELLS * 8
  );
  const w = Math.ceil(STAGE_WIDTH * scale);
  const h = Math.ceil(STAGE_HEIGHT * scale);
  const surface = CK.MakeSurface(w, h);
  const canvas = surface.getCanvas();
  const paint = new CK.Paint();
  paint.setShader(
    effect.makeShaderWithChildren(u, [
      table.makeShaderOptions(CK.TileMode.Clamp, CK.TileMode.Clamp, CK.FilterMode.Nearest, CK.MipmapMode.None),
    ])
  );
  canvas.clear(CK.TRANSPARENT);
  canvas.scale(scale, scale);
  canvas.drawRect(CK.XYWHRect(box.left, box.top, box.right - box.left, box.bottom - box.top), paint);
  surface.flush();
  // The crystal in the middle of the picture.
  const all = surface.makeImageSnapshot();
  const px = all.readPixels(0, 0, { width: w, height: h, colorType: CK.ColorType.RGBA_8888, alphaType: CK.AlphaType.Unpremul, colorSpace: CK.ColorSpace.SRGB });
  let [l, t, r, b] = [w, h, 0, 0];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (px[(y * w + x) * 4 + 3] > 8) {
        l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1);
      }
  const pictures = Object.entries(matrices).map(([name, matrix]) => {
    const out = CK.MakeSurface(wide, tall);
    out.getCanvas().clear(CK.TRANSPARENT);
    const how = new CK.Paint();
    if (matrix) how.setColorFilter(CK.ColorFilter.MakeMatrix(matrix));
    out.getCanvas().drawImage(all, Math.round((wide - l - r) / 2), Math.round((tall - t - b) / 2), how);
    out.flush();
    return { name, png: Buffer.from(out.makeImageSnapshot().encodeToBytes(CK.ImageFormat.PNG, 100)) };
  });
  return { pictures, width: r - l, height: b - t };
}

const [dir = path.join(ROOT, 'assets/crystal'), mode = 'dark', ...only] = process.argv.slice(2);
fs.mkdirSync(dir, { recursive: true });
for (const n of only.length ? only.map(Number) : CRYSTAL_CHAPTERS.map((_, i) => i + 1)) {
  const kinds =
    mode === 'month'
      ? [
          draw(monthStage(n), 'dark', TALL, undefined, 'amethyst', MONTH_DAY),
          draw(monthStage(n), 'dark', TALL / 2, UNLIT, 'amethyst'),
        ]
      : [mode === 'unlit' ? draw(n - 1, 'dark', TALL / 2, UNLIT) : draw(n - 1, mode, TALL)];
  for (const { pictures, width, height } of kinds)
    for (const { name, png } of pictures) {
      const file = `${mode === 'month' ? 'month' : 'stage'}-${n}${name && `-unlit-${name}`}.png`;
      fs.writeFileSync(path.join(dir, file), png);
      console.log(`${file}: ${width} x ${height} px, ${Math.round(png.length / 1024)} kB`);
    }
}
