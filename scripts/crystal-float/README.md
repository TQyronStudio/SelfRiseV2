# Hovering crystal (proposal for Home)

A live 3D crystal under the sun arc. **Proposal only: nothing here is part of the app.** Decisions: `premium-design-plan.md` 11.6.

```bash
python3 scripts/crystal-float/build.py out.html          # the demo as one page, opens in any browser
python3 scripts/crystal-float/skia_proof.py OUT_DIR      # demo and Skia side by side
```

| File | What it does |
| --- | --- |
| `shapes.py` | Cuts the six chapters from planes; `build()` returns the geometry (needs numpy) |
| `crystal.vert`, `crystal.frag` | Ice and gold: refraction inside each shard, inner light, flashes; the same shader draws the glow (`EMIT`) |
| `down.frag`, `up.frag`, `quad.vert` | Bloom |
| `compose.frag` | Two magnetic poles, halo, ground shadow, outline on paper |
| `engine.js` | WebGL2 passes; everything that moves is a uniform |
| `styles.js` | Colours of the two styles, dark and light |
| `page.html` | The Home card around it, motion, controls |
| `build.py` | One self-contained page |
| `skia_proof.py` | Translates the shaders for Skia and shows both next to each other |

## Building it in the app

- **No new native library.** One Skia runtime effect draws the same crystal; the app already contains Skia. The pictures
  differ by less than 1 of 255 on average (chapters 2, 3, 5 and 6, dark and light).
- On a Mac M1 at 800 × 600 px Skia needs 2.6 ms a frame for chapter 2 and 5.1 ms for chapter 6. **Not measured on a phone, Android unproven.**
- The phone's offscreen surfaces have 8-bit steps, the widest part of the glow shows a faint step. Compute that part by a
  formula instead of a blur.
- At rest 30 frames a second are enough (an edge moves less than a pixel per frame); a tick needs 60.

## Rules the owner fixed on 2026-12-24

- The turn is constant (12°/s). A tick never changes it; only a finger can, then it eases back.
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
