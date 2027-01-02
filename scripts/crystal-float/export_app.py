"""Writes src/components/crystal/crystalData.ts: everything the app needs to draw the crystal.

  python3 scripts/crystal-float/export_app.py

Run it again after a change of shapes.py, crystal.frag, compose.frag, styles.js or skia_proof.py; never edit the output by hand.
"""
import base64, json, math, os, re, sys

sys.dont_write_bytecode = True
import numpy as np
import shapes, skia_proof

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'src', 'components', 'crystal', 'crystalData.ts')
CELLS = 19          # pictures' width: 17 walls at most, one spare, one for the shard's axis
TILT, STEP = .13, 3  # the crystal's tilt; visibility of a star is stored every 3 degrees


def js(name, what):
    return re.search(what, skia_proof.read(name)).group(1)


HALF = json.loads(js('engine.js', r'HALF=(\[[^\]]*\])'))
REACH = json.loads(js('styles.js', r'const REACH=(\[[^\]]*\])'))
TUNE = skia_proof.T


def rot(a):
    c, n, o, i = math.cos(a), math.sin(a), math.cos(TILT), math.sin(TILT)
    return np.array([[c, -n, 0], [n * i, c * i, o], [-n * o, -c * o, i]])      # rows: right, up, towards the viewer


def table(g):
    """One shard = three rows of the picture: walls, centres of the faces, dice of the faces; the last cell of a shard is its axis."""
    shards = {}
    for f in g['f']:
        shards.setdefault(f['h'], []).append(f)
    d = np.zeros((len(shards) * 3, CELLS, 4), np.float32); info = []
    for k in range(len(shards)):
        F = shards[k]; o = np.array(F[0]['o'], float)
        for i, f in enumerate(F):
            n, c = np.array(f['n'], float), np.array(f['c'], float)
            d[k * 3, i] = [*n, n @ c]; d[k * 3 + 1, i] = [*c, f['r']]; d[k * 3 + 2, i] = [*f['d'], f['s']]
        V = np.array([v for f in F for v in f['v']], float); up = V[V[:, 3] > .001]
        axis = np.linalg.lstsq(up[:, :3] - o, up[:, 3], rcond=None)[0] if len(up) else np.zeros(3)
        d[k * 3, 18] = [*axis, F[0]['k']]
        c = (V[:, :3].min(0) + V[:, :3].max(0)) / 2; rad = np.linalg.norm(V[:, :3] - c, axis=1).max()
        # centre, radius, walls, ring, root, turn in the growth
        info.append([*c, rad, len(F), 1 if F[0]['b'] else 0, *o, F[0]['q']])
    return d, info


def stars(g, scale):
    """Faces that reach the tip of their shard: they flash in the sun with a small star at that tip.
    Whether another face covers the tip is worked out here, for every third degree of the turn; the phone only looks it up."""
    body = [f for f in g['f'] if not f['b']]; most = max(len(f['v']) for f in body); out = []
    P = np.array([[v[:3] for v in f['v']] + [f['v'][-1][:3]] * (most - len(f['v'])) for f in body], float)
    N = np.array([f['n'] for f in body], float)
    pick = []
    for f in body:
        tip = max(f['v'], key=lambda v: v[3])
        if f['r'] * scale >= 3.2 and tip[3] >= .9:
            pick.append((f, np.array(tip[:3], float)))
    seen = [[False] * (360 // STEP) for _ in pick]
    for s in range(360 // STEP):
        M = rot(math.radians(s * STEP)); p, n = P @ M.T, N @ M.T; front = n[:, 2] >= .02
        A, B = p, np.roll(p, -1, 1)
        for i, (f, tip) in enumerate(pick):
            if (M @ np.array(f['n'], float))[2] < .1:
                continue
            q = M @ tip
            cr = (B[..., 0] - A[..., 0]) * (q[1] - A[..., 1]) - (B[..., 1] - A[..., 1]) * (q[0] - A[..., 0])
            inside = ((cr >= -1e-6).all(1) | (cr <= 1e-6).all(1)) & front
            with np.errstate(divide='ignore', invalid='ignore'):
                z = p[:, 0, 2] - ((q[0] - p[:, 0, 0]) * n[:, 0] + (q[1] - p[:, 0, 1]) * n[:, 1]) / n[:, 2]
            seen[i][s] = not (inside & (z > q[2] + 1)).any()
    for (f, tip), row in zip(pick, seen):
        if any(row):
            bits = ''.join('1' if x else '0' for x in row)
            out.append((*f['n'], *tip, *f['c'], f['r'], '%0*x' % (len(row) // 4, int(bits, 2))))
    return out


def lin(h):
    return [round((int(h[i:i + 2], 16) / 255) ** 2.2, 5) for i in (1, 3, 5)]


def from_js(code):
    import subprocess
    return json.loads(subprocess.run([os.environ.get('NODE', 'node'), '-e', code], capture_output=True, text=True, check=True).stdout)


def colours(m):
    """One style of styles.js on one ground: what a stone has of its own. The rest it shares with the ice."""
    def stops(v):
        return [[0, *lin(v)]] if isinstance(v, str) else [[x, *lin(h)] for x, h in v]
    return {**{k: stops(m[k]) for k in ('g0', 'g1', 'g2', 'halo', 'fa', 'fb', 'fh')},
            'body': [x for h in m['b'] for x in lin(h)], 'kinds': [x for h in m['k'] for x in lin(h)], 'effect': m['x']}


def palette():
    """Style 0 of styles.js (the owner's choice, 2026-12-24) as linear light: stops = [day, r, g, b] ..."""
    raw = from_js(skia_proof.read('styles.js') + '''
const own=m=>({...STY[0][m],k:[...STY[0][m].b,...ACCENTS[m]],x:[0,0,0]});
console.log(JSON.stringify({dark:own('dark'),light:own('light')}))''')

    def one(m):
        gold = m['gold']
        return {**colours(m), **{k: m[k] for k in ('amb', 'reach', 'pow', 'haloK', 'air', 'bloomK', 'fieldK')},
                'gold': {'body': [x for h in gold['b'] for x in lin(h)], 'glow': [x for h in gold['g'] for x in lin(h)],
                         **{k: lin(gold[k]) for k in ('halo', 'fa', 'fb', 'fh')}, **{k: gold[k] for k in ('pow', 'reach', 'amb')}}}
    return {'dark': one(raw['dark']), 'light': one(raw['light'])}


def num(x):
    return ('%.3f' % x).rstrip('0').rstrip('.') if isinstance(x, float) else str(x)


def tidy(sk):
    """Comments out, spaces down: the phone has to read it, nobody else."""
    sk = re.sub(r'//[^\n]*', '', sk); return re.sub(r' ?\n\s*', '\n', re.sub(r'[ \t]+', ' ', sk)).strip()


def chapter(g, i):
    scale = min(.97, 112 / (g['top'] - g['bot'])); d, info = table(g); st = stars(g, scale)
    return ('  {\n    top: %s, bot: %s, half: %d, scale: %s, reach: %s, rows: %d,\n    shards: [%s],\n    stars: [%s],\n    seen: [%s],\n    table: \'%s\',\n  },' % (
            num(float(g['top'])), num(float(g['bot'])), HALF[i], '%.5f' % scale, num(float(REACH[i])), d.shape[0],
            ', '.join(num(float(x)) for r in info for x in r), ', '.join(num(float(x)) for r in st for x in r[:10]),
            ', '.join("'%s'" % r[10] for r in st), base64.b64encode(d.astype('<f2').tobytes()).decode()))


def main():
    chapters = [chapter(g, i) for i, g in enumerate(shapes.build())]
    sk = {k: tidy(v) for k, v in skia_proof.sksl().items()}
    text = '''/**
 * GENERATED by scripts/crystal-float/export_app.py. Do not edit: change the source there and run it again.
 * The hovering crystal: how to draw it (SkSL), its six chapters (shapes) and its colours (linear light).
 */

export const CRYSTAL_SKSL = {
%s
} as const;

/** Faces flash within these angles (radians) of the light. */
export const CRYSTAL_FLASH = { azimuth: %s, height: %s } as const;

/** Width of the pictures below, in cells. */
export const CRYSTAL_TABLE_CELLS = %d;

export interface CrystalChapter {
  top: number;
  bot: number;
  /** Half of its width, in points: how wide the field under it is. */
  half: number;
  /** Points per model unit at full size. */
  scale: number;
  /** How far the light gets inside; the wide ones need more. */
  reach: number;
  rows: number;
  /** Ten numbers a shard: centre xyz, radius, walls, ring (0/1), root xyz, turn in the growth. */
  shards: readonly number[];
  /** Ten numbers a face that can carry a star: normal xyz, tip xyz, centre xyz, size. */
  stars: readonly number[];
  /** For every such face: is its tip in the open, one bit per three degrees of the turn (hex). */
  seen: readonly string[];
  /** Walls, centres and dice of the faces: half floats, RGBA, base64. */
  table: string;
}

export interface CrystalPalette {
  g0: readonly (readonly number[])[]; g1: readonly (readonly number[])[]; g2: readonly (readonly number[])[];
  halo: readonly (readonly number[])[]; fa: readonly (readonly number[])[]; fb: readonly (readonly number[])[]; fh: readonly (readonly number[])[];
  body: readonly number[];
  /** The colours of the other kinds of shards: the deep ones and two accents, five steps each. */
  kinds: readonly number[];
  /** What a stone does with light: play of colour, fire, sheen. None for the ice. */
  effect: readonly number[];
  amb: readonly number[]; reach: readonly number[]; pow: readonly number[];
  haloK: number; air: number; bloomK: number; fieldK: number;
  gold: {
    body: readonly number[]; glow: readonly number[];
    halo: readonly number[]; fa: readonly number[]; fb: readonly number[]; fh: readonly number[];
    pow: number; reach: number; amb: number;
  };
}

export const CRYSTAL_PALETTE: { dark: CrystalPalette; light: CrystalPalette } = %s;

export const CRYSTAL_CHAPTERS: readonly CrystalChapter[] = [
%s
];
''' % ('\n'.join('  %s: `%s`,' % (k, v.replace('\\', '\\\\').replace('`', '\\`').replace('${', '\\${')) for k, v in sk.items()), num(float(TUNE['GAZ'])), num(float(TUNE['GEL'])), CELLS,
       json.dumps(palette()), '\n'.join(chapters))
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf8') as f:
        f.write(text)
    print(os.path.relpath(OUT, os.path.join(HERE, '..', '..')), len(text) // 1024, 'KB')


if __name__ == '__main__':
    main()
