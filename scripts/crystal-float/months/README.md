# A stone for every month

Plan and the critic's verdicts: `premium-design-plan.md` 11.16 and 11.17; how the app uses them:
`technical-guides:Monthly-Challenges.md`, "Kámen měsíce". The month gives the stone (colour and cut), the stars how rich
the crystal is, the year which side of it is seen.

```bash
python3 scripts/crystal-float/months/export_stones.py             # cuts and colours -> src/components/crystal/stones/, stoneColours.ts
node scripts/crystal-float/months/stills.mjs garnet amethyst      # small pictures -> assets/crystal/months/ (about 2 minutes a stone)
node scripts/crystal-float/months/stills.mjs list                 # their list -> src/components/ui/stonePictures.ts
```

- `habits.py`: how each mineral is cut and how one and two stars of the blunt ones are put together; the rest is `shapes.py`.
- `stones.json`: the colours. `body` main ramp, `b0` deep shards, `b1`/`b2` the two accents, `g` the light inside,
  `x` what the stone does with light (play of colour, fire, sheen), `paper` its glow on a light ground (pale stones).
- `style.js`: a stone as a style of the crystal, on dark and on light; `otherStone` = its look in the odd years.
- `stones.webp`, `room.webp`: the first sketch the owner saw.
