"""
Draws the crystal motif of the app (chapter 11.5 / 11.6 of premium-design-plan.md) in
the look of the logo: flat facets with a soft gradient, light edges, a few glints.

  python3 scripts/render-crystal.py        (needs numpy and Pillow)

-> assets/crystal/stage-1..6.png   the level crystal, one picture per level chapter
-> assets/crystal/ring-epic.png, ring-legendary.png   the frame of the rarest trophies
Pictures, not live drawing: a wall of medals must scroll without a canvas each.
"""
import math
import os
import random

import numpy as np
from PIL import Image, ImageFilter

SS = 3  # supersampling
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'crystal')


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


def shard(cv, base, angle, length, width, pal, rng, light=0.0, root=0.62):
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

    def face(p, tones):
        cv.tri(p, [shade(pal, t + rng.uniform(-0.09, 0.09)) for t in tones])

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
    edge = rgb(PALETTES[pal][3])
    w = max(0.0022, width * 0.02)
    for p, q, k in ((l1, tip, .9), (m1a, tip, .95), (m1b, tip, .75), (r1, tip, .5), (m0a, m1a, .8), (m0b, m1b, .5),
                    (l1, m1a, .7), (m1a, m1b, .7), (m1b, r1, .4), (l0, l1, .55), (l0, m1a, .3), (m0a, m1b, .3),
                    (m0b, r1, .22), (mb, m0a, .3), (l0, m0a, .25)):
        cv.line(p, q, edge, w, k)
    return m1a, tip


# angle (degrees), length, width, colour; back to front. Each level chapter keeps what
# stood before and adds shards of its own colour.
STAGES = [
    [(-7, .50, .165, 'ice'), (24, .27, .120, 'ice'), (-36, .20, .100, 'ice')],
    [(14, .47, .130, 'ice'), (-20, .40, .125, 'ice'), (-3, .62, .175, 'ice'), (40, .29, .115, 'green'), (-47, .24, .105, 'ice'),
     (12, .20, .100, 'ice')],
    [(30, .46, .120, 'ice'), (-32, .50, .130, 'blue'), (13, .66, .145, 'ice'), (-15, .55, .140, 'ice'), (-2, .76, .185, 'ice'),
     (52, .33, .110, 'green'), (-56, .28, .110, 'ice'), (19, .27, .115, 'ice'), (-20, .21, .100, 'blue')],
    [(41, .47, .115, 'violet'), (-43, .53, .125, 'blue'), (24, .62, .135, 'ice'), (-27, .66, .140, 'ice'), (11, .80, .150, 'ice'),
     (-13, .70, .150, 'ice'), (-1, .85, .190, 'ice'), (62, .35, .110, 'green'), (-66, .30, .110, 'ice'), (30, .30, .115, 'violet'),
     (-24, .32, .120, 'ice'), (4, .24, .115, 'ice')],
    [(50, .50, .115, 'violet'), (-52, .55, .122, 'blue'), (35, .60, .128, 'gold'), (-37, .67, .135, 'ice'), (22, .79, .142, 'ice'),
     (-24, .74, .145, 'ice'), (10, .86, .155, 'ice'), (-12, .82, .158, 'ice'), (-1, .92, .195, 'ice'), (69, .37, .108, 'green'),
     (-71, .35, .110, 'violet'), (37, .33, .115, 'ice'), (-36, .33, .118, 'blue'), (15, .36, .125, 'gold'), (-10, .25, .115, 'ice')],
    [(57, .52, .115, 'violet'), (-59, .56, .120, 'blue'), (43, .65, .128, 'gold'), (-45, .66, .130, 'red'), (30, .76, .138, 'ice'),
     (-32, .81, .142, 'ice'), (19, .89, .148, 'ice'), (-20, .84, .150, 'ice'), (8, .92, .160, 'ice'), (-9, .95, .162, 'ice'),
     (-1, .99, .200, 'ice'), (75, .40, .108, 'green'), (-77, .39, .108, 'violet'), (48, .36, .115, 'ice'), (-49, .37, .118, 'ice'),
     (25, .42, .128, 'gold'), (-24, .40, .128, 'red'), (1, .28, .120, 'ice')],
]


def stages():
    ims = []
    for i, parts in enumerate(STAGES):
        cv, rng = Canvas(480), random.Random(7)
        base, k = (0.5, 0.93), 0.92
        glints = []
        for j, (deg, length, width, pal) in enumerate(parts):
            depth = j / max(1, len(parts) - 1)
            m, tip = shard(cv, base, math.radians(deg), length * k, width * k, pal, rng, light=-0.13 + 0.15 * depth + rng.uniform(-0.07, 0.07))
            glints.append((length, m))
        glints.sort(reverse=True)
        for n, (_, m) in enumerate(glints[: 1 + i // 2]):
            cv.glint(m, 0.075 - 0.014 * n, 0.95)
        ims.append(cv.save(f'stage-{i + 1}.png'))
    return ims


def ring(name, pal, accents, seed):
    """A cut-gem ring (the emblem sits in its opening) with shards growing out of it."""
    cv, rng = Canvas(384), random.Random(seed)
    c = (0.5, 0.52)
    for deg, reach, width in accents:
        a = math.radians(deg)
        shard(cv, (c[0] + math.sin(a) * 0.31, c[1] - math.cos(a) * 0.31), a, reach, width, pal, rng, light=-0.02, root=0.9)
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
        j = lambda: rng.uniform(-0.1, 0.1)
        cv.tri((o0, o1, m), [shade(pal, tone(i, .5, .36) + j()) for _ in range(3)])
        cv.tri((o0, m, i0), [shade(pal, tone(i, 0, .2) + 0.1 + j()) for _ in range(3)])
        cv.tri((o1, m, i1), [shade(pal, tone(i, 1, .2) - 0.08 + j()) for _ in range(3)])
        cv.tri((i0, i1, m), [shade(pal, tone(i, .5, -.34) + j()) for _ in range(3)])
        for p, q, k in ((o0, o1, .75), (o0, m, .55), (o1, m, .4), (i0, m, .35), (i1, m, .35), (o0, i0, .5), (i0, i1, .6)):
            cv.line(p, q, edge, 0.0042, k)
    cv.glint(at(12, r_mid, .5), 0.085, 1)
    cv.glint(at(4, r_mid, .5), 0.055, 0.85)
    return cv.save(name)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    ims = stages()
    ims.append(ring('ring-epic.png', 'violet', [(-40, .13, .085), (40, .13, .085), (-15, .155, .1), (15, .155, .1), (0, .185, .115)], 3))
    ims.append(ring('ring-legendary.png', 'gold', [
        (-150, .12, .085), (150, .12, .085), (-170, .135, .09), (170, .135, .09), (-66, .12, .085), (66, .12, .085),
        (-44, .145, .095), (44, .145, .095), (-20, .165, .108), (20, .165, .108), (0, .192, .125)], 5))
    if os.environ.get('SHEET'):
        sheet = Image.new('RGB', (4 * 380, 4 * 380), '#F2F4F9')
        sheet.paste('#0F1116', (0, 760, 1520, 1520))
        for row in range(2):
            for i, im in enumerate(ims):
                s = im.resize((360, 360), Image.LANCZOS)
                sheet.paste(s, (10 + (i % 4) * 380, 10 + (i // 4) * 380 + row * 760), s)
        sheet.save(os.environ['SHEET'])
