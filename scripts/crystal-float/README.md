# Hovering crystal

The live 3D crystal under Home's sun arc, in the new-chapter window, on the levels page, at the end of the intro
and, in amethyst, in the window of a finished monthly challenge and its sheet in the Trophy Room.
**This folder is its source:** the shapes, the shaders and the colours. The app contains only what is exported from
here. How it behaves in the app: `technical-guides:Home.md`, rules 6 and 7. Decisions: `premium-design-plan.md` 11.6.

```bash
python3 scripts/crystal-float/export_app.py              # → src/components/crystal/crystalData.ts
node scripts/crystal-float/stills.mjs                    # → assets/crystal/stage-1..6.png, the pictures for lists (~20 s each)
node scripts/crystal-float/stills.mjs assets/crystal unlit 2 3 4 5 6   # → stage-N-unlit-dark/-light.png, chapters still ahead
node scripts/crystal-float/stills.mjs assets/crystal month 1 2 3 4 5   # → month-N.png and month-N-unlit-dark/-light.png, by the challenge's stars
python3 scripts/crystal-float/build.py out.html          # the demo as one page, opens in any browser
python3 scripts/crystal-float/skia_proof.py OUT_DIR      # demo and Skia side by side
```

After a change here: export, run `npx jest src/components/crystal`, draw the pictures again. `stills.mjs OUT_DIR dark 1 2`
draws only some chapters elsewhere, so several can run at once.

The look of a chapter still ahead is one matrix of the app (`unlitMatrix` in `crystalUniforms.ts`); `stills.mjs` reads it
from there, so the pictures and the live crystal on the levels page cannot drift apart.
The crystal of a month is the same drawing with its colours turned (`crystalHue.ts`); `stills.mjs` takes the palette and
the shape for each star from there as well. There is no second set of shaders or shapes to keep in step.

On a light ground the unlit matrix lies over the whole picture, on a dark one over the crystal alone: the light around has no alpha
there, and the matrix would put it out at the first step of a slow dimming.

| File | What it does |
| --- | --- |
| `shapes.py` | Cuts the six chapters from planes; `build()` returns the geometry (needs numpy) |
| `crystal.vert`, `crystal.frag` | Ice and gold: refraction inside each shard, inner light, flashes; the same shader draws the glow (`EMIT`) |
| `down.frag`, `up.frag`, `quad.vert` | Bloom |
| `compose.frag` | Two magnetic poles, halo, ground shadow, outline on paper |
| `styles.js` | Colours of the two styles, dark and light (the app uses Ledová záře) |
| `export_app.py` | Translates all of it for the app: SkSL, shapes, colours in linear light, the tips that may flash |
| `stills.mjs` | Draws `assets/crystal/stage-*.png` and `month-*.png` with the app's own code |
| `engine.js`, `page.html`, `build.py` | The demo page in the browser |
| `skia_proof.py` | Shows the demo and its Skia translation next to each other |

## Measured

- **No new native library.** One Skia runtime effect draws the same crystal (the pictures differ by less than 1 of 255).
- iOS simulator, development build: 30 frames a second at rest, 2–4 ms of processor time a frame, the display keeps its
  pace also during a tick.
- The very first drawing after an install compiles the programs: 333 ms. `crystalWarmUp.ts` does it beforehand on a thread
  of its own, 93 ms are left; later starts take 20 ms.
- Android emulator: draws the same picture. **Speed, heat and battery on a real phone: not measured yet.**
- A phone that is late in most frames gets a smaller surface (`crystalPace.ts`). It is enlarged linearly: a cubic filter
  gave edges only a touch smoother, for four times the texture reads on exactly the phones that lack the time.

## What the phone needed on top of the demo

- `dispose()` frees nothing on the phone: surfaces and their textures are made once and only filled again.
- The phone's offscreen surfaces have 8-bit steps, so the widest glow is worked out by a formula, not by a blur.
- Android hands a texture back unpremultiplied (`uUn = 1` in the shaders).
- Graphics objects belong to the thread that made them: everything is drawn on the UI thread.

## Rules the owner fixed on 2026-12-24

- The turn is constant (12°/s). A tick never changes it; only a finger can, and a new level (2026-12-25); then it eases back.
- No rings under the crystal. One glow comes down from the crystal, one up from the ground; the closer they are, the brighter.

## Rules that came out of the review

- Ice and gold never mix in one pixel (cyan and amber give grey). Gold means only "the day is done".
- A tick always presses to the same 10 pt gap first, so every tick is equally strong.
- Inner edges blend results, never ray directions, otherwise they turn into dotted noise.
- A flash travels over a face as a band. A large face switched on as a whole looks like cut paper.
- Small stars appear only on real tips that nothing covers.
- On paper: pale ice instead of white faces, a one-point deeper outline where the ice is bright, and the light between the
  poles is one hair-thin pale line (any wider and it reads as a ring).
- A new chapter grows its long lower point first, otherwise it is a stump.
- Reduced motion: no turn, no hovering, no flashes, no dust; states dissolve in 0.25 s.
