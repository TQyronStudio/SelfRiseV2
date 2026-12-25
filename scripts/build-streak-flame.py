# SelfRise streak flame (E31b, Petr 2026-12-13) -> assets/animations/*.json (Lottie)
#   fire-effect.json            the burning flame, 2 s loop
#   ice-effect.json             the same flame frozen into a cut crystal, 3 s loop
#   ice-to-fire-transition.json warming, ~1.5 s: the crystal shakes, cracks, bursts, steams; a coal
#                               flares up into the flame at the very end (the 'ignite' haptic lands
#                               on it). Its LAST frame is the fire's frame 0, so StreakFlame's swap to
#                               the fire loop (onAnimationFinish) shows no jump.
# The flame is the app's own signature flame (OUTER / CORE below are the 'flame' glyph of
# scripts/build-icon-font.py — keep them identical) in the app's colours.
# Only shapes, gradients and trim paths: no blur, no masks or mattes (costly on Android).
# The files are changed only by this script, never by hand.
# Usage: python3 scripts/build-streak-flame.py   (standard library only)
import json, math, os, re

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'animations')
FR = 60
W = H = 200

OUTER = ('M500,70 C565,215 780,330 780,600 C780,800 655,925 500,925 C345,925 220,800 220,615 '
         'C220,470 300,395 345,320 C365,415 405,465 460,488 C440,350 462,210 500,70 Z')
CORE = ('M500,505 C545,595 632,640 632,748 C632,842 572,895 500,895 C428,895 368,842 368,755 '
        'C368,682 420,640 447,598 C462,650 484,672 506,678 C495,620 490,565 500,505 Z')

def X(x): return 0.16 * x + 20
def Y(y): return 0.16 * y + 28

def parse(d):
    nums = [float(n) for n in re.findall(r'-?\d+\.?\d*', d)]
    start = (nums[0], nums[1]); rest = nums[2:]
    segs = [rest[i:i + 6] for i in range(0, len(rest), 6)]
    verts = [start]; outs = []; ins = []
    for s in segs:
        c1, c2, end = (s[0], s[1]), (s[2], s[3]), (s[4], s[5])
        outs.append(c1); ins.append(c2); verts.append(end)
    verts = verts[:-1]              # last end == start (closed)
    n = len(verts)
    # vertex k: out tangent = c1 of segment k; in tangent = c2 of segment k-1
    return [(verts[k], ins[k - 1], outs[k]) for k in range(n)]

def shape(nodes, moves=None, scale=1.0, origin=(500, 925)):
    """nodes in 1000-space -> Lottie shape (canvas space). moves: {k: (dx, dy)} on vertices."""
    moves = moves or {}
    v, i, o = [], [], []
    ox, oy = origin
    for k, (p, cin, cout) in enumerate(nodes):
        dx, dy = moves.get(k, (0, 0))
        px, py = p[0] + dx, p[1] + dy
        cix, ciy = cin[0] + dx, cin[1] + dy
        cox, coy = cout[0] + dx, cout[1] + dy
        S = lambda a, b: (ox + (a - ox) * scale, oy + (b - oy) * scale)
        px, py = S(px, py); cix, ciy = S(cix, ciy); cox, coy = S(cox, coy)
        v.append([round(X(px), 2), round(Y(py), 2)])
        i.append([round(0.16 * (cix - px), 2), round(0.16 * (ciy - py), 2)])
        o.append([round(0.16 * (cox - px), 2), round(0.16 * (coy - py), 2)])
    return {'i': i, 'o': o, 'v': v, 'c': True}

EASE = {'i': {'x': [0.42], 'y': [1]}, 'o': {'x': [0.58], 'y': [0]}}
LIN = {'i': {'x': [1], 'y': [1]}, 'o': {'x': [0], 'y': [0]}}

def anim(keys, ease=EASE, hold_last=False):
    """keys: [(frame, value)] -> animated property."""
    out = []
    for n, (t, val) in enumerate(keys):
        k = {'t': t, 's': val if isinstance(val, list) else [val]}
        if n < len(keys) - 1:
            k.update(ease)
        out.append(k)
    return {'a': 1, 'k': out}

def static(v): return {'a': 0, 'k': v}

def rgb(h, a=None):
    h = h.lstrip('#'); c = [round(int(h[j:j + 2], 16) / 255, 4) for j in (0, 2, 4)]
    return c + ([a] if a is not None else [])

def grad(stops, alphas=None, kind=1, s=(100, 40), e=(100, 180)):
    k = []
    for pos, col in stops:
        k += [pos] + rgb(col)
    if alphas:
        for pos, a in alphas:
            k += [pos, a]
    return {'ty': 'gf', 'o': static(100), 'r': 1, 'bm': 0, 'nm': 'grad',
            'g': {'p': len(stops), 'k': static(k)}, 's': static(list(s)), 'e': static(list(e)), 't': kind,
            'h': static(0), 'a': static(0)}

def fill(col, opacity=100):
    c = col if isinstance(col, dict) else static(rgb(col, 1))
    o = opacity if isinstance(opacity, dict) else static(opacity)
    return {'ty': 'fl', 'c': c, 'o': o, 'r': 1, 'bm': 0, 'nm': 'fill'}

def stroke(col, w, opacity=100):
    o = opacity if isinstance(opacity, dict) else static(opacity)
    return {'ty': 'st', 'c': static(rgb(col, 1)), 'o': o, 'w': static(w), 'lc': 2, 'lj': 2, 'bm': 0, 'nm': 'stroke'}

def gtr(p=(0, 0), a=(0, 0), s=None, r=None, o=None):
    return {'ty': 'tr', 'p': static(list(p)) if isinstance(p, tuple) else p,
            'a': static(list(a)), 's': s or static([100, 100]), 'r': r or static(0),
            'o': o or static(100), 'sk': static(0), 'sa': static(0), 'nm': 'tr'}

def group(items, tr=None, nm='g'):
    return {'ty': 'gr', 'it': items + [tr or gtr()], 'nm': nm}

def path(sh):
    return {'ty': 'sh', 'ks': sh if 'a' in sh else static(sh), 'nm': 'path'}

def ellipse(cx, cy, w, h):
    return {'ty': 'el', 'p': static([cx, cy]), 's': static([w, h]), 'nm': 'el'}

def layer(nm, shapes, ind, ip, op, ks=None):
    ks = ks or {}
    base = {'o': static(100), 'r': static(0), 'p': static([0, 0, 0]), 'a': static([0, 0, 0]), 's': static([100, 100, 100])}
    base.update(ks)
    return {'ddd': 0, 'ind': ind, 'ty': 4, 'nm': nm, 'sr': 1, 'ks': base, 'ao': 0, 'shapes': shapes,
            'ip': ip, 'op': op, 'st': 0, 'bm': 0}

def doc(nm, op, layers):
    for n, l in enumerate(layers):
        l['ind'] = n + 1
    return {'v': '5.7.4', 'fr': FR, 'ip': 0, 'op': op, 'w': W, 'h': H, 'nm': nm, 'ddd': 0, 'assets': [], 'layers': layers}

# ------------------------------------------------------------------------------------------
# FIRE
# ------------------------------------------------------------------------------------------
ON, CN = parse(OUTER), parse(CORE)
# vertex order: 0 tip, 1 right belly, 2 base, 3 left belly, 4 tongue tip, 5 tongue notch
OUTER_V = [
    {},
    {0: (-42, 28), 4: (-16, -38), 5: (-8, -10), 1: (10, 0)},
    {0: (46, -22), 4: (12, 30), 3: (-12, 0), 1: (-6, 8)},
    {0: (-16, 52), 4: (-26, -12), 1: (-8, 0), 3: (8, 0)},
]
CORE_V = [
    {},
    {0: (24, 20), 4: (-10, -18), 1: (6, 0)},
    {0: (-30, -26), 4: (8, 14), 3: (-6, 0)},
    {0: (10, 34), 4: (-14, -6)},
]

def morph(nodes, variants, order, times, scale=1.0):
    keys = [(t, [shape(nodes, variants[v], scale)]) for t, v in zip(times, order)]
    return anim(keys)

FIRE_LEN = 120   # 2 s loop

# Poses of the three flame layers through the loop: (variant order, frames). Frame 0 = the last frame.
LOOP_POSES = {'outer': ([0, 1, 2, 3, 0], [0, 30, 62, 92, 120]),
              'mid': ([2, 3, 0, 1, 2], [0, 28, 58, 90, 120]),
              'core': ([0, 2, 1, 3, 0], [0, 24, 55, 88, 120])}

def fire_layers(t0=0, op=FIRE_LEN, grow=None, poses=LOOP_POSES):
    """The burning flame from frame t0. grow: scale keys for the ignition (anchor at the base)."""
    sh = lambda frames: [t0 + f for f in frames]
    base_anchor = [X(500), Y(925), 0]
    flame_ks = {'a': static(base_anchor), 'p': static(base_anchor)}
    if grow:
        flame_ks['s'] = anim([(t0 + f, [v, v, 100]) for f, v in grow])
    else:
        # a slow breath: taller / slimmer and back
        flame_ks['s'] = anim([(t0 + 0, [100, 100, 100]), (t0 + 60, [97, 104, 100]), (t0 + 120, [100, 100, 100])])
    outer = group([
        path(morph(ON, OUTER_V, poses['outer'][0], sh(poses['outer'][1]))),
        grad([(0, '#FF4D1A'), (0.45, '#FF7A22'), (1, '#FFB23E')], s=(100, 40), e=(100, 176)),
    ], nm='outer')
    mid = group([
        path(morph(ON, OUTER_V, poses['mid'][0], sh(poses['mid'][1]), scale=0.74)),
        grad([(0, '#FF8A2A'), (1, '#FFC85A')], s=(100, 80), e=(100, 176)),
    ], nm='mid')
    core = group([
        path(morph(CN, CORE_V, poses['core'][0], sh(poses['core'][1]))),
        grad([(0, '#FFE08A'), (1, '#FFF6D6')], s=(100, 110), e=(100, 172)),
    ], nm='core')
    glow_o = anim([(t0 + 0, 100), (t0 + 40, 80), (t0 + 85, 100), (t0 + 120, 100)]) if not grow else \
        anim([(t0 + f, min(100, v)) for f, v in grow])
    glow = layer('glow', [group([
        # The whole halo inside the 200 x 200 picture: centred at 128 it was cut flat at the bottom.
        ellipse(100, 109, 180, 180),
        grad([(0, '#FF9A3D'), (1, '#FF6A1F')], alphas=[(0, 0.42), (0.55, 0.14), (1, 0)], kind=2, s=(100, 109), e=(100, 19)),
    ], tr=gtr(o=glow_o))], 0, t0, op)
    flame = layer('flame', [core, mid, outer], 0, t0, op, ks=flame_ks)
    return [flame, glow]

def ember_layers(t0, op, loop, seeds, span=None, shift=0, step=3):
    """Embers rise from the tip and fade; sampled so they wrap around the loop seamlessly.
    span/shift: sample only `span` frames, `shift` frames into the loop (the warming's tail)."""
    out = []
    for n, (start, dur, x0, drift, size) in enumerate(seeds):
        pos, opa, sc = [], [], []
        for f in range(0, (span or loop) + 1, step):
            ph = ((f + shift - start) % loop) / dur
            if ph >= 1:
                a, y, x, s = 0, 70, x0, 0
            else:
                y = 92 - ph * 78
                x = x0 + drift * ph + 4 * math.sin(ph * math.pi * 2 + n)
                a = 100 * min(1, ph / 0.15) * max(0, min(1, (1 - ph) / 0.45))
                s = 100 * (1 - 0.55 * ph)
            pos.append((t0 + f, [round(x, 2), round(y, 2), 0])); opa.append((t0 + f, round(a, 1)))
            sc.append((t0 + f, [round(s, 1), round(s, 1), 100]))
        ks = {'p': anim(pos, LIN), 'o': anim(opa, LIN), 's': anim(sc, LIN)}
        out.append(layer(f'ember{n}', [group([ellipse(0, 0, size, size), fill('#FFC15A')])], 0, t0, op, ks=ks))
    return out

EMBERS = [(0, 70, 96, -10, 5), (26, 64, 108, 12, 4), (52, 76, 90, -6, 3.5), (80, 66, 104, 8, 4.5), (104, 72, 99, 4, 3)]

fire = doc('SelfRise fire', FIRE_LEN, ember_layers(0, FIRE_LEN, FIRE_LEN, EMBERS) + fire_layers())

# ------------------------------------------------------------------------------------------
# ICE — the same flame, frozen into a low-poly crystal
# ------------------------------------------------------------------------------------------
def outline_points(nodes, per_seg=3):
    pts = []
    n = len(nodes)
    for k in range(n):
        p0, _, c1 = nodes[k]; p3, c2, _ = nodes[(k + 1) % n]
        for j in range(per_seg):
            t = j / per_seg
            x = (1 - t) ** 3 * p0[0] + 3 * (1 - t) ** 2 * t * c1[0] + 3 * (1 - t) * t ** 2 * c2[0] + t ** 3 * p3[0]
            y = (1 - t) ** 3 * p0[1] + 3 * (1 - t) ** 2 * t * c1[1] + 3 * (1 - t) * t ** 2 * c2[1] + t ** 3 * p3[1]
            pts.append((X(x), Y(y)))
    return pts

CRYSTAL = outline_points(ON, 3)       # 18 points, straight edges = ice
CENTER = (X(505), Y(650))
INNER = [(CENTER[0] + (x - CENTER[0]) * 0.5, CENTER[1] + (y - CENTER[1]) * 0.5 - 3) for x, y in CRYSTAL]
ICE_TONES = ['#EAF6FF', '#C4E4FF', '#93CBF5', '#62A9E6', '#3C87D4', '#2766B5']

def poly(pts, closed=True):
    return {'i': [[0, 0]] * len(pts), 'o': [[0, 0]] * len(pts), 'v': [[round(x, 2), round(y, 2)] for x, y in pts], 'c': closed}

def facets():
    """A cut gem: an outer band of quads (each split in two, shaded by where it faces) and a flat table."""
    out = []
    n = len(CRYSTAL)
    for k in range(n):
        a, b = CRYSTAL[k], CRYSTAL[(k + 1) % n]
        ia, ib = INNER[k], INNER[(k + 1) % n]
        for half, pts, bias in ((0, [a, b, ib], 0.0), (1, [a, ib, ia], 0.18)):
            cx = sum(p[0] for p in pts) / 3; cy = sum(p[1] for p in pts) / 3
            mx, my = cx - CENTER[0], cy - CENTER[1]
            ang = math.atan2(my, mx)
            light = (math.cos(ang - math.radians(-135)) + 1) / 2 + bias
            tone = ICE_TONES[max(0, min(5, int((1 - light) * 5.6) + 1))]
            out.append((pts, tone, (mx, my), cx))
    out.append((INNER, '#B9DCFA', (0.001, -0.001), CENTER[0]))   # the table
    return out

FACETS = facets()

def brighten(hexc, k):
    c = rgb(hexc); return [round(v + (1 - v) * k, 4) for v in c] + [1]

ICE_LEN = 180    # 3 s loop

def crystal_groups(t0, shimmer_len, burst=None):
    """One group per facet. shimmer: light runs across the facets left -> right.
    burst: (frame, frames) — the facets fly apart and fade (ice -> fire)."""
    items = []
    xs = [f[3] for f in FACETS]
    lo, hi = min(xs), max(xs)
    for n, (pts, tone, (mx, my), xm) in enumerate(FACETS):
        u = (xm - lo) / (hi - lo)
        peak = t0 + 40 + u * 50
        col = anim([(t0, rgb(tone, 1)), (peak - 18, rgb(tone, 1)), (peak, brighten(tone, 0.6)),
                    (peak + 22, rgb(tone, 1)), (t0 + shimmer_len, rgb(tone, 1))])
        tr = None
        if burst:
            bt, bl = burst
            d = math.hypot(mx, my) or 1
            reach = 30 + 30 * min(1, d / 40)
            dx, dy = mx / d * reach, my / d * reach + 16
            spin = (1 if n % 2 else -1) * (30 + 50 * u)
            c0 = [round(CENTER[0] + mx, 2), round(CENTER[1] + my, 2)]
            tr = gtr(p=anim([(bt, c0), (bt + bl, [c0[0] + dx, c0[1] + dy])], {'i': {'x': [0.2], 'y': [1]}, 'o': {'x': [0.3], 'y': [0]}}),
                     a=tuple(c0),
                     r=anim([(bt, 0), (bt + bl, spin)]),
                     o=anim([(bt, 100), (bt + 10, 0)]) if n == len(FACETS) - 1 else anim([(bt, 100), (bt + bl * 0.35, 100), (bt + bl, 0)]),
                     s=anim([(bt, [100, 100]), (bt + bl, [60, 60])]))
        items.append(group([path(poly(pts)), fill(col), stroke('#FFFFFF', 0.7, 45)], tr=tr, nm='facet'))
    # the rim: defines the crystal on a light card
    rim_o = anim([(burst[0], 100), (burst[0] + 6, 0)]) if burst else static(100)
    items.append(group([path(poly(CRYSTAL)), stroke('#2F7FD0', 1.6, 70)], tr=gtr(o=rim_o), nm='rim'))
    return items[::-1]

def sparkle(cx, cy, r):
    k = r * 0.22
    v = [[cx, cy - r], [cx + k, cy - k], [cx + r, cy], [cx + k, cy + k], [cx, cy + r], [cx - k, cy + k], [cx - r, cy], [cx - k, cy - k]]
    return {'i': [[0, 0]] * 8, 'o': [[0, 0]] * 8, 'v': [[round(a, 2), round(b, 2)] for a, b in v], 'c': True}

def sparkle_layers(t0, op, length, spots):
    out = []
    for cx, cy, r, at in spots:
        s = anim([(t0, [0, 0, 100]), (t0 + at, [0, 0, 100]), (t0 + at + 14, [100, 100, 100]), (t0 + at + 34, [0, 0, 100]), (t0 + length, [0, 0, 100])])
        rot = anim([(t0 + at, 0), (t0 + at + 34, 45)])
        out.append(layer('sparkle', [group([path(sparkle(0, 0, r)), fill('#FFFFFF')])], 0, t0, op,
                         ks={'p': static([cx, cy, 0]), 's': s, 'r': rot}))
    return out

def ice_glow(t0, op, fade=None):
    o = anim(fade) if fade else anim([(t0, 100), (t0 + 90, 70), (t0 + 180, 100)])
    return layer('frost', [group([
        ellipse(100, 109, 180, 180),
        grad([(0, '#9FD3FF'), (1, '#5FA8E8')], alphas=[(0, 0.38), (0.6, 0.1), (1, 0)], kind=2, s=(100, 109), e=(100, 19)),
    ], tr=gtr(o=o))], 0, t0, op)

SPARKS = [(64, 70, 7, 20), (140, 98, 5.5, 70), (78, 150, 4.5, 120), (128, 54, 4, 150)]
hover = anim([(0, [0, 0, 0]), (90, [0, -2.5, 0]), (180, [0, 0, 0])])
ice = doc('SelfRise ice', ICE_LEN, sparkle_layers(0, ICE_LEN, ICE_LEN, SPARKS) + [
    layer('crystal', crystal_groups(0, ICE_LEN), 0, 0, ICE_LEN, ks={'p': hover}),
    ice_glow(0, ICE_LEN),
])

# ------------------------------------------------------------------------------------------
# WARMING: ice shakes, cracks, bursts; steam; the flame catches and burns into the fire loop
# ------------------------------------------------------------------------------------------
BURST = 46          # frame the crystal flies apart
IGNITE = 52         # the flame starts growing

shake = anim([(0, 0), (6, -3), (12, 3), (18, -4), (24, 4), (30, -5), (36, 5), (42, -2), (BURST, 0)], LIN)
cracks = []
for pts, st in [([(100, 70), (94, 100), (104, 122), (96, 150)], 4), ([(104, 122), (122, 134), (130, 152)], 14),
                ([(94, 100), (76, 110), (70, 128)], 20), ([(96, 150), (86, 166)], 26)]:
    sh = {'i': [[0, 0]] * len(pts), 'o': [[0, 0]] * len(pts), 'v': [list(p) for p in pts], 'c': False}
    trim = {'ty': 'tm', 's': static(0), 'e': anim([(st, 0), (st + 16, 100)]), 'o': static(0), 'm': 1, 'nm': 'trim'}
    cracks.append(group([path(sh), trim, stroke('#FFFFFF', 2.2, 95)]))
crack_layer = layer('cracks', cracks, 0, 0, BURST + 2, ks={'r': shake, 'a': static([100, 130, 0]), 'p': static([100, 130, 0])})
crystal_layer = layer('crystal', crystal_groups(0, BURST, burst=(BURST, 34)), 0, 0, BURST + 40,
                      ks={'r': shake, 'a': static([100, 130, 0]), 'p': static([100, 130, 0])})

CATCH = 68          # the coal flares up into the flame
WARM_LEN = 92       # the flame has settled: this frame IS the fire's frame 0

steam = []
for n, (x, at, drift) in enumerate([(88, BURST - 2, -10), (110, BURST + 4, 12), (100, BURST + 10, -2)]):
    ks = {'p': anim([(at, [x, 120, 0]), (at + 36, [x + drift, 60, 0])]),
          's': anim([(at, [40, 40, 100]), (at + 36, [140, 140, 100])]),
          'o': anim([(at, 0), (at + 8, 70), (at + 36, 0)])}
    steam.append(layer(f'steam{n}', [group([ellipse(0, 0, 30, 26),
        grad([(0, '#FFFFFF'), (1, '#E6F0FA')], alphas=[(0, 0.9), (1, 0)], kind=2, s=(0, 0), e=(0, 15))])], 0, at, at + 36, ks=ks))

flash = layer('flash', [group([ellipse(100, 140, 120, 120),
    grad([(0, '#FFF1C2'), (1, '#FFB23E')], alphas=[(0, 0.9), (1, 0)], kind=2, s=(100, 140), e=(100, 80))])], 0, CATCH, WARM_LEN,
    ks={'o': anim([(CATCH, 0), (CATCH + 6, 100), (WARM_LEN, 0)]),
        's': anim([(CATCH, [40, 40, 100]), (WARM_LEN, [160, 160, 100])]), 'a': static([100, 140, 0]), 'p': static([100, 140, 0])})

# A coal glows where the crystal stood, then flares up into the flame. The flare is near the end, so
# StreakFlame's 'ignite' haptic (on onAnimationFinish) lands on it. The last frame is exactly the fire
# loop's frame 0 (poses, size, glow, embers), so the swap to the fire loop shows no jump.
CATCH_POSES = {'outer': ([1, 3, 0], [0, 20, WARM_LEN - IGNITE]),
               'mid': ([0, 1, 2], [0, 20, WARM_LEN - IGNITE]),
               'core': ([1, 3, 0], [0, 20, WARM_LEN - IGNITE])}
flame_l, glow_l = fire_layers(t0=IGNITE, op=WARM_LEN, poses=CATCH_POSES)
flame_l['ks']['s'] = anim([(IGNITE, [0, 0, 100]), (CATCH, [20, 20, 100]), (CATCH + 14, [112, 112, 100]),
                           (WARM_LEN, [100, 100, 100])])
glow_l['shapes'][0]['it'][-1]['o'] = anim([(IGNITE, 0), (CATCH, 30), (CATCH + 14, 100), (WARM_LEN, 100)])
span = WARM_LEN - IGNITE
warm_embers = ember_layers(IGNITE, WARM_LEN, FIRE_LEN, EMBERS, span=span, shift=FIRE_LEN - span, step=2)
ember_fade = anim([(CATCH + 4, 0), (WARM_LEN - 2, 100)])   # embers already in flight appear with the flame
warm = doc('SelfRise ice to fire', WARM_LEN,
           [dict(l, shapes=[group(l['shapes'], tr=gtr(o=ember_fade))]) for l in warm_embers] + [flash, flame_l, glow_l] + steam
           + [crack_layer, crystal_layer, ice_glow(0, BURST + 30, fade=[(0, 100), (BURST, 100), (BURST + 30, 0)])])

for name, d in [('fire-effect', fire), ('ice-effect', ice), ('ice-to-fire-transition', warm)]:
    s = json.dumps(d, separators=(',', ':'))
    with open(os.path.join(OUT, f'{name}.json'), 'w') as f:
        f.write(s)
    print(name, len(s), 'bytes', d['op'], 'frames')
