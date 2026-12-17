"""Tiny deterministic pixel-art toolkit shared by the FDE game art generator.

Everything is drawn from one named palette (see art/PALETTE.md). Colours are
referenced by name; alpha is only used for soft ground shadows and glows.
"""
from PIL import Image
import math

# ---------------------------------------------------------------- palette ---
# Core palette: 45 colours in hue-shifted ramps (dark -> light). Shadows lean
# cool/purple, highlights lean warm/yellow.
PALETTE = {
    # neutrals
    'ink': '#1b1726', 'ink2': '#2e2738', 'white': '#fbf7ef',
    # cool stone (asphalt, slate, steel)
    's0': '#3b3d52', 's1': '#555a72', 's2': '#767c94', 's3': '#9da2b6', 's4': '#c4c7d3', 's5': '#e6e7ec',
    # warm stone / paper (pavement, limestone, plaster)
    'c0': '#6e5c55', 'c1': '#9a8578', 'c2': '#c2ae98', 'c3': '#ddd0b8', 'c4': '#f3ecdc',
    # greens (foliage)
    'g0': '#1f3d33', 'g1': '#2d5e3e', 'g2': '#3f8443', 'g3': '#6aa84f', 'g4': '#a6cf62',
    # woods / browns
    'w0': '#3a2329', 'w1': '#5c3830', 'w2': '#874f3a', 'w3': '#b37548', 'w4': '#dba36a',
    # brick / red
    'r0': '#4f1f2e', 'r1': '#7f2e38', 'r2': '#b2463f', 'r3': '#dc6b4e',
    # orange / yellow (light, brass, signage)
    'y0': '#c06a2b', 'y1': '#e89a3c', 'y2': '#f5c85a', 'y3': '#fbe9a6',
    # blues (water, glass, sky reflections)
    'u0': '#1e2a4f', 'u1': '#2c4d86', 'u2': '#3f7cba', 'u3': '#6db1dc', 'u4': '#b6e1f0',
    # teal (healthcare, accents)
    't0': '#164a4f', 't1': '#217a78', 't2': '#3fae9c', 't3': '#8fdcc3',
    # purple / pink accents
    'p0': '#5b3a6e', 'p1': '#8c5aa0', 'k0': '#d9779a', 'k1': '#f2aebe',
}

RAMPS = {
    's': ['s0', 's1', 's2', 's3', 's4', 's5'],
    'c': ['c0', 'c1', 'c2', 'c3', 'c4'],
    'g': ['g0', 'g1', 'g2', 'g3', 'g4'],
    'w': ['w0', 'w1', 'w2', 'w3', 'w4'],
    'r': ['r0', 'r1', 'r2', 'r3'],
    'y': ['y0', 'y1', 'y2', 'y3'],
    'u': ['u0', 'u1', 'u2', 'u3', 'u4'],
    't': ['t0', 't1', 't2', 't3'],
}


def hex2rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


RGB = {k: hex2rgb(v) for k, v in PALETTE.items()}
NAME_OF = {v: k for k, v in RGB.items()}

# Selective outline: each colour is outlined with a darker member of its own
# family, so outlines read as edges, not as black ink everywhere.
OUTLINE = {}
for fam, ramp in RAMPS.items():
    for i, n in enumerate(ramp):
        OUTLINE[n] = 'ink' if i <= 1 else ramp[0]
OUTLINE.update({'ink': 'ink', 'ink2': 'ink', 'white': 's2', 'p0': 'ink', 'p1': 'p0', 'k0': 'r1', 'k1': 'r1',
                'y0': 'w1', 'y1': 'w1', 'y2': 'w2', 'y3': 'w2', 'u0': 'ink', 'u1': 'ink',
                'c0': 'ink2', 'c1': 'c0', 'c2': 'c0', 'c3': 'c1', 'c4': 'c1'})


def col(c, a=255):
    """Resolve a palette name, rgb tuple or rgba tuple to an RGBA tuple."""
    if c is None:
        return (0, 0, 0, 0)
    if isinstance(c, str):
        r, g, b = RGB[c]
        return (r, g, b, a)
    if len(c) == 3:
        return (c[0], c[1], c[2], a)
    return c


def hash2(x, y, seed=0):
    """Deterministic integer hash -> [0,1)."""
    n = (x * 374761393 + y * 668265263 + seed * 2147483647) & 0xFFFFFFFF
    n = (n ^ (n >> 13)) * 1274126177 & 0xFFFFFFFF
    n = n ^ (n >> 16)
    return (n & 0xFFFFFF) / float(0x1000000)


class Rng:
    """Small deterministic PRNG (xorshift) so output never depends on Python's random."""

    def __init__(self, seed):
        self.s = (seed * 2654435761 + 0x9E3779B9) & 0xFFFFFFFF or 1

    def next(self):
        s = self.s
        s ^= (s << 13) & 0xFFFFFFFF
        s ^= s >> 17
        s ^= (s << 5) & 0xFFFFFFFF
        self.s = s & 0xFFFFFFFF
        return self.s / 4294967296.0

    def int(self, a, b):
        return a + int(self.next() * (b - a + 1))

    def pick(self, seq):
        return seq[int(self.next() * len(seq)) % len(seq)]


class Canvas:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        self.px = self.im.load()

    # -- basic access
    def inb(self, x, y):
        return 0 <= x < self.w and 0 <= y < self.h

    def set(self, x, y, c, a=255):
        if self.inb(x, y):
            self.px[x, y] = col(c, a)

    def get(self, x, y):
        if not self.inb(x, y):
            return (0, 0, 0, 0)
        return self.px[x, y]

    def name(self, x, y):
        p = self.get(x, y)
        if p[3] < 255:
            return None
        return NAME_OF.get(p[:3])

    def opaque(self, x, y):
        return self.get(x, y)[3] == 255

    def blend(self, x, y, c, a):
        """Alpha-composite colour c with alpha a (0-255) onto the pixel."""
        if not self.inb(x, y):
            return
        r, g, b = RGB[c] if isinstance(c, str) else c[:3]
        dr, dg, db, da = self.px[x, y]
        fa = a / 255.0
        oa = fa + (da / 255.0) * (1 - fa)
        if oa <= 0:
            return
        nr = (r * fa + dr * (da / 255.0) * (1 - fa)) / oa
        ng = (g * fa + dg * (da / 255.0) * (1 - fa)) / oa
        nb = (b * fa + db * (da / 255.0) * (1 - fa)) / oa
        self.px[x, y] = (int(round(nr)), int(round(ng)), int(round(nb)), int(round(oa * 255)))

    # -- shapes
    def rect(self, x, y, w, h, c, a=255):
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                self.set(xx, yy, c, a)

    def hline(self, x, y, w, c):
        self.rect(x, y, w, 1, c)

    def vline(self, x, y, h, c):
        self.rect(x, y, 1, h, c)

    def frame(self, x, y, w, h, c):
        self.hline(x, y, w, c)
        self.hline(x, y + h - 1, w, c)
        self.vline(x, y, h, c)
        self.vline(x + w - 1, y, h, c)

    def ellipse(self, cx, cy, rx, ry, c, a=255, only_empty=False):
        """Filled ellipse centred on (cx, cy) in pixel-centre coordinates."""
        for yy in range(int(math.floor(cy - ry)) - 1, int(math.ceil(cy + ry)) + 2):
            for xx in range(int(math.floor(cx - rx)) - 1, int(math.ceil(cx + rx)) + 2):
                dx = (xx + 0.5 - cx) / max(rx, 0.01)
                dy = (yy + 0.5 - cy) / max(ry, 0.01)
                if dx * dx + dy * dy <= 1.0:
                    if only_empty and self.get(xx, yy)[3] > 0:
                        continue
                    if a == 255:
                        self.set(xx, yy, c)
                    else:
                        self.blend(xx, yy, c, a)

    def map(self, x, y, rows, key, flip=False):
        """Blit a string grid. key maps char -> colour name (None/'.' = skip)."""
        for j, row in enumerate(rows):
            n = len(row)
            for i, ch in enumerate(row):
                c = key.get(ch)
                if c is None:
                    continue
                xx = x + (n - 1 - i if flip else i)
                self.set(xx, y + j, c)

    def paste(self, other, x, y):
        self.im.alpha_composite(other.im, (x, y))
        self.px = self.im.load()

    def copy(self):
        c = Canvas(self.w, self.h)
        c.im = self.im.copy()
        c.px = c.im.load()
        return c

    # -- outline & shadow helpers
    def outline(self, bottom='ink', mapping=None, diag=False):
        """Selective outline: every transparent pixel that touches an opaque
        pixel becomes the outline colour of that neighbour (darker member of
        its ramp). Pixels touching from above (i.e. under the shape) use
        `bottom` so objects sit firmly on the ground."""
        mapping = mapping or OUTLINE
        todo = []
        for y in range(self.h):
            for x in range(self.w):
                if self.get(x, y)[3] != 0:
                    continue
                nb = [(0, -1), (-1, 0), (1, 0), (0, 1)]
                if diag:
                    nb += [(-1, -1), (1, -1), (-1, 1), (1, 1)]
                hit = None
                for dx, dy in nb:
                    n = self.name(x + dx, y + dy)
                    if n is not None:
                        hit = (n, dy)
                        if dy == -1:  # neighbour above -> we are below the shape
                            break
                if hit:
                    n, dy = hit
                    o = bottom if (dy == -1 and bottom) else mapping.get(n, 'ink')
                    todo.append((x, y, o))
        for x, y, o in todo:
            self.set(x, y, o)

    def shadow(self, cx, cy, rx, ry, a=70):
        """Soft ground shadow (ink at low alpha) drawn only under empty pixels."""
        for yy in range(int(cy - ry) - 1, int(cy + ry) + 2):
            for xx in range(int(cx - rx) - 1, int(cx + rx) + 2):
                dx = (xx + 0.5 - cx) / rx
                dy = (yy + 0.5 - cy) / ry
                d = dx * dx + dy * dy
                if d <= 1.0 and self.get(xx, yy)[3] == 0:
                    self.set(xx, yy, 'ink', a if d < 0.55 else int(a * 0.6))

    def scaled(self, k):
        return self.im.resize((self.w * k, self.h * k), Image.NEAREST)


def band(value, ramp, cuts):
    """Map a lighting value to a ramp colour with hard cut points (no dithering)."""
    for i, c in enumerate(cuts):
        if value < c:
            return ramp[i]
    return ramp[len(cuts)]


LIGHT = (-0.62, -0.78)  # top-left


def lit(dx, dy):
    """Lambert-ish term for a unit offset (dx, dy) from a blob centre."""
    l = math.hypot(dx, dy) or 1.0
    return (dx * LIGHT[0] + dy * LIGHT[1]) / l * min(1.0, l)


def blob(cv, circles, ramp, cuts=(-0.45, -0.05, 0.38), glob=None, wl=0.55, wg=0.45):
    """Draw overlapping clumps (trees, bushes, hedges) with directional banded
    shading. circles: list of (cx, cy, r); drawn in order, later ones in front.
    glob: (cx, cy, r) of the whole mass for the global light term."""
    for (cx, cy, r) in circles:
        for yy in range(int(cy - r) - 1, int(cy + r) + 2):
            for xx in range(int(cx - r) - 1, int(cx + r) + 2):
                dx = xx + 0.5 - cx
                dy = yy + 0.5 - cy
                if dx * dx + dy * dy > r * r:
                    continue
                v = wl * lit(dx / r, dy / r)
                if glob:
                    gx, gy, gr = glob
                    v += wg * lit((xx + 0.5 - gx) / gr, (yy + 0.5 - gy) / gr)
                # a 1px dark rim at the lower-right edge of each clump
                edge = (dx * dx + dy * dy) > (r - 1.1) ** 2 and (dx * 0.6 + dy * 0.8) > 0.2 * r
                c = band(v, ramp, cuts)
                if edge:
                    c = ramp[max(0, ramp.index(c) - 1)]
                cv.set(xx, yy, c)


class Atlas:
    """Shelf packer that places frames into one PNG and records rects."""

    def __init__(self, width, pad=1):
        self.width = width
        self.pad = pad
        self.items = []  # (name, canvas)

    def add(self, name, cv):
        self.items.append((name, cv))

    def pack(self):
        x = y = 0
        shelf_h = 0
        rects = {}
        for name, cv in self.items:
            if x + cv.w > self.width:
                x = 0
                y += shelf_h + self.pad
                shelf_h = 0
            rects[name] = (x, y, cv.w, cv.h)
            x += cv.w + self.pad
            shelf_h = max(shelf_h, cv.h)
        H = y + shelf_h
        H = (H + 3) // 4 * 4
        out = Canvas(self.width, H)
        for name, cv in self.items:
            rx, ry, _, _ = rects[name]
            out.paste(cv, rx, ry)
        return out, rects
