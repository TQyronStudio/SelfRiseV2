"""
Draws the crystal ring around the rarest trophies (chapter 11.5 of premium-design-plan.md)
in the look of the logo: flat facets with a soft gradient, light edges, a few glints.

  python3 scripts/render-crystal.py        (needs numpy and Pillow)

-> assets/crystal/ring-epic.png, ring-legendary.png
-> assets/crystal/ring-epic-cuts.png, ring-legendary-cuts.png: the same facets, each painted with the
   direction it faces (red = right, green = down, blue = towards you), and the same as a list in
   src/components/achievements/medalFacets.ts. When the trophy is tilted, the app
   works out from it which facet catches the light (src/components/achievements/medalShine.ts).
The level crystal is not from here: scripts/crystal-float/.
Pictures, not live drawing: a wall of medals must scroll without a canvas each.
"""
import math
import os
import random

import numpy as np
from PIL import Image, ImageFilter

SS = 3  # supersampling
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'crystal')
FACETS = os.path.join(os.path.dirname(__file__), '..', 'src', 'components', 'achievements', 'medalFacets.ts')


def rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float) / 255


# deep, middle, light, edge
PALETTES = {
    'ice': ('#0A3550', '#2BA3B8', '#B9F6FB', '#F2FFFF'),
    'green': ('#0B4A3A', '#2DB889', '#BDF7DC', '#F1FFF8'),
    'blue': ('#0E2F7A', '#3F8BF2', '#BBDCFF', '#F2F8FF'),
    'violet': ('#2C1670', '#8659F5', '#DDCBFF', '#FAF5FF'),
    'gold': ('#7A4304', '#F0A530', '#FFE9A8', '#FFFBEA'),
    'red': ('#701437', '#EC5570', '#FFCBD2', '#FFF3F5'),
}


def shade(name, v):
    d, m, l, _ = [rgb(x) for x in PALETTES[name]]
    v = max(0.0, min(1.0, v))
    return d + (m - d) * v / 0.5 if v < 0.5 else m + (l - m) * (v - 0.5) / 0.5


class Canvas:
    def __init__(self, size):
        self.n = size * SS
        self.size = size
        self.c = np.zeros((self.n, self.n, 3))
        self.a = np.zeros((self.n, self.n))
        self.facets = []  # of a map of cuts: where each one is and which way it looks

    def _box(self, pts, pad=0):
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        x0, x1 = max(0, int(min(xs) - pad)), min(self.n, int(max(xs) + pad) + 2)
        y0, y1 = max(0, int(min(ys) - pad)), min(self.n, int(max(ys) + pad) + 2)
        return x0, x1, y0, y1

    def tri(self, pts, cols):
        """A triangle with a colour per corner."""
        p = [(x * self.n, y * self.n) for x, y in pts]
        x0, x1, y0, y1 = self._box(p)
        if x1 <= x0 or y1 <= y0:
            return
        X, Y = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
        (ax, ay), (bx, by), (cx, cy) = p
        den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(den) < 1e-9:
            return
        u = ((by - cy) * (X - cx) + (cx - bx) * (Y - cy)) / den
        v = ((cy - ay) * (X - cx) + (ax - cx) * (Y - cy)) / den
        w = 1 - u - v
        inside = (u >= -0.002) & (v >= -0.002) & (w >= -0.002)
        col = u[..., None] * cols[0] + v[..., None] * cols[1] + w[..., None] * cols[2]
        sub = self.c[y0:y1, x0:x1]
        sub[inside] = np.clip(col, 0, 1)[inside]
        self.a[y0:y1, x0:x1][inside] = 1

    def line(self, p, q, col, width, alpha):
        p, q = [(x * self.n, y * self.n) for x, y in (p, q)]
        r = width * self.n / 2
        x0, x1, y0, y1 = self._box([p, q], r + 2)
        X, Y = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
        dx, dy = q[0] - p[0], q[1] - p[1]
        t = np.clip(((X - p[0]) * dx + (Y - p[1]) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
        dist = np.hypot(X - p[0] - t * dx, Y - p[1] - t * dy)
        k = np.clip(r + 0.5 - dist, 0, 1) * alpha
        self.c[y0:y1, x0:x1] = self.c[y0:y1, x0:x1] * (1 - k[..., None]) + col * k[..., None]
        self.a[y0:y1, x0:x1] = np.maximum(self.a[y0:y1, x0:x1], k)

    def glint(self, p, size, strength=1.0):
        """A small star of light, as on the logo."""
        x, y = p[0] * self.n, p[1] * self.n
        r = size * self.n
        x0, x1, y0, y1 = self._box([(x, y)], r * 1.1)
        X, Y = np.meshgrid(np.arange(x0, x1) + 0.5 - x, np.arange(y0, y1) + 0.5 - y)
        star = np.zeros_like(X)
        for ang, k in ((0.5, 1.0), (0.5 + math.pi / 2, 0.75)):
            u = X * math.cos(ang) + Y * math.sin(ang)
            v = -X * math.sin(ang) + Y * math.cos(ang)
            star = np.maximum(star, k * np.exp(-np.abs(v) / (r * 0.028)) * np.clip(1 - np.abs(u) / r, 0, 1) ** 2)
        star = np.clip(star + 0.9 * np.exp(-(X ** 2 + Y ** 2) / (r * 0.16) ** 2), 0, 1) * strength
        self.c[y0:y1, x0:x1] = self.c[y0:y1, x0:x1] * (1 - star[..., None]) + star[..., None]
        self.a[y0:y1, x0:x1] = np.maximum(self.a[y0:y1, x0:x1], star)

    def save(self, name):
        rgba = np.dstack([self.c * self.a[..., None], self.a])
        im = Image.fromarray((np.clip(rgba, 0, 1) * 255).astype('uint8'))
        small = np.asarray(im.resize((self.size, self.size), Image.BOX), float) / 255
        a = small[..., 3:]
        out = np.dstack([np.where(a > 0, small[..., :3] / np.maximum(a, 1e-6), 0), a])
        im = Image.fromarray((np.clip(out, 0, 1) * 255).astype('uint8'))
        path = os.path.join(OUT, name)
        im.save(path, optimize=True)
        print(name, os.path.getsize(path) // 1024, 'kB')
        return im

    def save_cuts(self, name):
        """One point of each pixel, not their mean: two directions mixed would be a third, wrong one."""
        k = slice(SS // 2, None, SS)
        rgba = np.dstack([self.c[k, k], self.a[k, k]])
        path = os.path.join(OUT, name)
        Image.fromarray((np.clip(rgba, 0, 1) * 255).astype('uint8')).save(path, optimize=True)
        print(name, os.path.getsize(path) // 1024, 'kB')
        return self.facets


def facing(p, lift=(0, 0, 0), off=(0, 0)):
    """The colour of a facet's direction; `lift` = how far its corners stand out of the picture."""
    a, b, c = [np.array((x, y, z), float) for (x, y), z in zip(p, lift)]
    n = np.cross(b - a, c - a)
    n = n / (np.linalg.norm(n) + 1e-9) * (1 if n[2] > 0 else -1)
    n = n + np.array([off[0], off[1], 0])
    return [(n / np.linalg.norm(n) + 1) / 2] * 3


def shard(cv, base, angle, length, width, pal, rng, light=0.0, root=0.62, cuts=False):
    """One crystal: a prism of three visible faces with a cut tip, narrow at the root."""
    ux, uy = math.sin(angle), -math.cos(angle)
    px, py = -uy, ux

    def at(along, across):
        return (base[0] + ux * along * length + px * across * width / 2,
                base[1] + uy * along * length + py * across * width / 2)

    lean = rng.uniform(-0.16, 0.16)
    tip = at(1, lean)
    shoulder = rng.uniform(0.76, 0.84)
    l1, m1a, m1b, r1 = at(shoulder - 0.05, -1), at(shoulder + 0.02, -0.34), at(shoulder - 0.01, 0.36), at(shoulder - 0.08, 1)
    belly = rng.uniform(0.32, 0.42)
    l0, m0a, m0b, r0 = at(belly, -0.98), at(belly - 0.07, -0.3), at(belly + 0.05, 0.34), at(belly - 0.03, 0.97)
    lb, mb, rb = at(0, -root), at(0, 0), at(0, root)
    # The light comes from the upper left.
    left = 0.66 - 0.24 * math.sin(angle) + light
    right = 0.16 - 0.22 * math.sin(angle) + light
    mid = 0.9 + light

    # The middle of the prism stands out, its sides lie in the picture.
    out = {m1a: .5, m1b: .46, m0a: .54, m0b: .5, mb: .35, tip: .1}

    def face(p, tones):
        cols = [shade(pal, t + rng.uniform(-0.09, 0.09)) for t in tones]
        cv.tri(p, facing(p, [out.get(q, 0) * width for q in p]) if cuts else cols)

    # root
    face((lb, l0, m0a), (0.1, left - 0.12, left - 0.05))
    face((lb, m0a, mb), (0.08, mid - 0.4, 0.1))
    face((mb, m0a, m0b), (0.08, mid - 0.34, mid - 0.46))
    face((mb, m0b, rb), (0.06, right + 0.1, 0.04))
    face((rb, m0b, r0), (0.03, right + 0.02, right - 0.06))
    # body, each face cut once more
    face((l0, l1, m1a), (left - 0.16, left + 0.16, left + 0.2))
    face((l0, m1a, m0a), (left - 0.04, left + 0.06, left - 0.14))
    face((m0a, m1a, m1b), (mid - 0.36, mid + 0.02, mid - 0.06))
    face((m0a, m1b, m0b), (mid - 0.2, mid - 0.24, mid - 0.46))
    face((m0b, m1b, r1), (right + 0.02, right + 0.26, right + 0.16))
    face((m0b, r1, r0), (right - 0.06, right + 0.02, right - 0.16))
    # tip
    face((l1, tip, m1a), (left + 0.02, left + 0.36, left + 0.16))
    face((m1a, tip, m1b), (mid - 0.02, mid + 0.14, mid - 0.12))
    face((m1b, tip, r1), (right + 0.2, right + 0.42, right + 0.06))
    if cuts:
        return
    edge = rgb(PALETTES[pal][3])
    w = max(0.0022, width * 0.02)
    for p, q, k in ((l1, tip, .9), (m1a, tip, .95), (m1b, tip, .75), (r1, tip, .5), (m0a, m1a, .8), (m0b, m1b, .5),
                    (l1, m1a, .7), (m1a, m1b, .7), (m1b, r1, .4), (l0, l1, .55), (l0, m1a, .3), (m0a, m1b, .3),
                    (m0b, r1, .22), (mb, m0a, .3), (l0, m0a, .25)):
        cv.line(p, q, edge, w, k)
    return m1a, tip


def ring(name, pal, accents, seed, cuts=False):
    """A cut-gem ring (the emblem sits in its opening) with shards growing out of it."""
    cv, rng = Canvas(576 if cuts else 384), random.Random(seed)
    c = (0.5, 0.52)
    for deg, reach, width in accents:
        a = math.radians(deg)
        shard(cv, (c[0] + math.sin(a) * 0.31, c[1] - math.cos(a) * 0.31), a, reach, width, pal, rng, light=-0.02, root=0.9, cuts=cuts)
    n = 14
    r_out, r_mid, r_in = 0.385, 0.335, 0.285

    def at(i, r, off=0.0):
        a = 2 * math.pi * (i + off) / n
        return (c[0] + math.sin(a) * r, c[1] - math.cos(a) * r)

    def tone(i, off, k):
        a = 2 * math.pi * (i + off) / n
        return 0.52 + k * math.cos(a + math.pi / 4)

    edge = rgb(PALETTES[pal][3])
    for i in range(n):
        o0, o1, m, i0, i1, m1 = at(i, r_out), at(i + 1, r_out), at(i, r_mid, .5), at(i, r_in), at(i + 1, r_in), at(i + 1, r_mid, .5)
        if cuts:
            for p in ((o0, o1, m), (o0, m, i0), (o1, m, i1), (i0, i1, m)):
                # The middle edge stands out; every facet is a touch off, so that neighbours do not flash together.
                off = (rng.uniform(-.07, .07), rng.uniform(-.07, .07))
                look = facing(p, [0.034 if q == m else 0 for q in p], off)
                cv.tri(p, look)
                cv.facets.append([*np.mean(p, axis=0), *(look[0] * 2 - 1)])
            continue
        j = lambda: rng.uniform(-0.1, 0.1)
        cv.tri((o0, o1, m), [shade(pal, tone(i, .5, .36) + j()) for _ in range(3)])
        cv.tri((o0, m, i0), [shade(pal, tone(i, 0, .2) + 0.1 + j()) for _ in range(3)])
        cv.tri((o1, m, i1), [shade(pal, tone(i, 1, .2) - 0.08 + j()) for _ in range(3)])
        cv.tri((i0, i1, m), [shade(pal, tone(i, .5, -.34) + j()) for _ in range(3)])
        for p, q, k in ((o0, o1, .75), (o0, m, .55), (o1, m, .4), (i0, m, .35), (i1, m, .35), (o0, i0, .5), (i0, i1, .6)):
            cv.line(p, q, edge, 0.0042, k)
    if cuts:
        return cv.save_cuts(name)
    cv.glint(at(12, r_mid, .5), 0.085, 1)
    cv.glint(at(4, r_mid, .5), 0.055, 0.85)
    return cv.save(name)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    RINGS = [
        ('epic', 'violet', [(-40, .13, .085), (40, .13, .085), (-15, .155, .1), (15, .155, .1), (0, .185, .115)], 3),
        ('legendary', 'gold', [
            (-150, .12, .085), (150, .12, .085), (-170, .135, .09), (170, .135, .09), (-66, .12, .085), (66, .12, .085),
            (-44, .145, .095), (44, .145, .095), (-20, .165, .108), (20, .165, .108), (0, .192, .125)], 5),
    ]
    ims = [ring(f'ring-{rarity}.png', *look) for rarity, *look in RINGS]
    lines = []
    for rarity, *look in RINGS:
        facets = ring(f'ring-{rarity}-cuts.png', *look, cuts=True)
        rows = ''.join(f'    [{", ".join(f"{v:.3f}".rstrip("0").rstrip(".") for v in f)}],\n' for f in facets)
        lines.append(f'  {rarity}: [\n{rows}  ],\n')
    with open(FACETS, 'w') as f:
        f.write("""/**
 * Written by scripts/render-crystal.py, do not edit: the facets of the cut rings. Of each one
 * where its middle is in the picture (0 to 1), and which way it looks (right, down, towards you).
 */
export const RING_FACETS: Record<
  'epic' | 'legendary',
  readonly (readonly number[])[]
> = {
""" + ''.join(lines) + '};\n')
    if os.environ.get('SHEET'):
        sheet = Image.new('RGB', (4 * 380, 4 * 380), '#F2F4F9')
        sheet.paste('#0F1116', (0, 760, 1520, 1520))
        for row in range(2):
            for i, im in enumerate(ims):
                s = im.resize((360, 360), Image.LANCZOS)
                sheet.paste(s, (10 + (i % 4) * 380, 10 + (i // 4) * 380 + row * 760), s)
        sheet.save(os.environ['SHEET'])
