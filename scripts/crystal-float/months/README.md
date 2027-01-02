# A stone for every month (sketch, not in the app yet)

Chosen by the owner's preview on 2027-01-02, to be built after 7.1.0: `premium-design-plan.md` 11.16.
The month gives the stone (colour and cut), the stars still give how rich the crystal is.

```bash
python3 scripts/crystal-float/months/habits.py                                    # shapes -> habits.json (not in git)
node scripts/crystal-float/months/draw.mjs OUT_DIR 192 emerald:own:3 ruby:own:5:unlit
```

- `habits.py`: how each mineral is cut; every star level is put together from it by `shapes.py`.
- `stones.json`: the colours. `body` main ramp, `b0` deep shards, `b1`/`b2` the two accents, `g` the light inside.
- `draw.mjs`: the app's own shader with the accents swapped. `color` = only the colour, `own` = also the cut.
- February has no entry: it is the amethyst the app already has.
- `stones.webp`, `room.webp`: what the owner saw.

Known: thin tips leave lone dots beside them; diamond and opal need an outline on a light ground.
