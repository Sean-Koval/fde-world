"""Building parts for vol/core.py: wall textures, windows, doors, roofs, awnings, steps, railings, signs, roof kit.

Texture painters draw on a Face in art pixels (2 per world unit). Part builders take world units and add geometry to a
Model. Everything a person could bump into registers its own footprint, so collision always matches the drawing.
"""
import math

from core import Face, Model, S, BX, CY, front_face, side_face, top_face, Rng, hash2, RGB  # noqa: F401

RAMP = {}
for fam in ('s:6', 'c:5', 'g:5', 'w:5', 'r:4', 'y:4', 'u:5', 't:4'):
    n, k = fam.split(':')
    RAMP[n] = [n + str(i) for i in range(int(k))]


def mix(a, b, t):
    a = RGB[a] if isinstance(a, str) else a
    b = RGB[b] if isinstance(b, str) else b
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def dk(c, t=.28):
    return mix(c, 'ink', t)


def lt(c, t=.28):
    return mix(c, 'white', t)


# ------------------------------------------------------------- wall textures
def bricks(f, x, y, w, h, base='r2', mortar=None, seed=0, course=4, length=9):
    """Running-bond brick, 3 px courses and a 1 px joint; a few bricks lighter or darker, in clusters."""
    mortar = mortar or dk(base, .32)
    f.rect(x, y, w, h, base)
    r = Rng(seed * 7 + 3)
    hi, lo = lt(base, .13), dk(base, .16)
    row = 0
    for yy in range(y, y + h, course):
        off = (length // 2) * (row % 2)
        for xx in range(x - off, x + w, length):
            t = r.next()
            c = hi if t < .16 else lo if t > .82 else None
            if c:
                for q in range(max(x, xx), min(x + w, xx + length - 1)):
                    for k in range(course - 1):
                        if yy + k < y + h:
                            f.set(q, yy + k, c)
            if x <= xx + length - 1 < x + w:
                f.vline(xx + length - 1, yy, min(course - 1, y + h - yy), mortar)
        if yy + course - 1 < y + h:
            f.hline(x, yy + course - 1, w, mortar)
        row += 1


def ashlar(f, x, y, w, h, base='c3', seed=0, bh=10, bw=26, joint=None):
    """Dressed stone blocks with a lit top arris and a soft joint."""
    joint = joint or dk(base, .20)
    hi = lt(base, .30)
    f.rect(x, y, w, h, base)
    r = Rng(seed + 3)
    for j, yy in enumerate(range(y, y + h, bh)):
        hh = min(bh, y + h - yy)
        off = (bw // 2) * (j % 2)
        for xx in range(x - off, x + w, bw):
            a, b = max(x, xx), min(x + w, xx + bw)
            if b <= a:
                continue
            t = r.next()
            if t < .18:
                f.rect(a, yy, b - a, hh, lt(base, .10))
            elif t > .84:
                f.rect(a, yy, b - a, hh, dk(base, .06))
            f.hline(a, yy, b - a, hi)
            if xx >= x:
                f.vline(xx, yy, hh, joint)
        if yy + bh - 1 < y + h:
            f.hline(x, yy + bh - 1, w, joint)


def panels(f, x, y, w, h, base='s4', pw=24, ph=20, joint=None):
    """Large flat cladding panels."""
    joint = joint or dk(base, .16)
    f.rect(x, y, w, h, base)
    for yy in range(y, y + h, ph):
        f.hline(x, yy, w, lt(base, .25))
        if yy + ph - 1 < y + h:
            f.hline(x, yy + ph - 1, w, joint)
    for xx in range(x + pw - 1, x + w - 1, pw):
        f.vline(xx, y, h, joint)


def ribs(f, x, y, w, h, base='s3', pitch=6):
    """Corrugated metal."""
    f.rect(x, y, w, h, base)
    hi, lo = lt(base, .25), dk(base, .22)
    for xx in range(x, x + w):
        k = (xx - x) % pitch
        if k == 0:
            f.vline(xx, y, h, hi)
        elif k == pitch - 2:
            f.vline(xx, y, h, lo)
        elif k == pitch - 1:
            f.vline(xx, y, h, dk(base, .10))


def boards(f, x, y, w, h, base='w3', pitch=6, seed=0, vertical=False):
    """Timber cladding: lapped boards with a shadow line and a few grain marks."""
    f.rect(x, y, w, h, base)
    r = Rng(seed + 17)
    lo, hi = dk(base, .30), lt(base, .16)
    if vertical:
        for xx in range(x, x + w, pitch):
            if r.next() < .3:
                f.rect(xx, y, min(pitch, x + w - xx), h, dk(base, .07))
            f.vline(xx, y, h, hi)
            if xx + pitch - 1 < x + w:
                f.vline(xx + pitch - 1, y, h, lo)
    else:
        for yy in range(y, y + h, pitch):
            if r.next() < .3:
                f.rect(x, yy, w, min(pitch, y + h - yy), dk(base, .07))
            f.hline(x, yy, w, hi)
            if yy + pitch - 1 < y + h:
                f.hline(x, yy + pitch - 1, w, lo)
            for _ in range(max(1, w // 40)):
                a = x + r.int(0, max(0, w - 8))
                if yy + 2 < y + h:
                    f.hline(a, yy + 2, min(r.int(3, 7), x + w - a), dk(base, .13))


def plaster(f, x, y, w, h, base='c4', seed=0):
    f.rect(x, y, w, h, base)
    r = Rng(seed + 11)
    for _ in range(w * h // 260):
        a, b = x + r.int(0, max(0, w - 4)), y + r.int(0, max(0, h - 1))
        f.hline(a, b, min(3, x + w - a), dk(base, .06))


def shingles(f, base='s1', course=6, length=8, seed=0):
    """Roof slates or tiles over a whole Face: each course has a lit upper edge and a shadow at its butt."""
    r = Rng(seed + 29)
    f.rect(0, 0, f.w, f.h, base)
    row = 0
    for yy in range(f.h - course, -course, -course):
        off = (length // 2) * (row % 2)
        for xx in range(-off, f.w, length):
            t = r.next()
            c = lt(base, .12) if t < .2 else dk(base, .13) if t > .78 else None
            if c:
                f.rect(max(0, xx), max(0, yy), min(length - 1, f.w - max(0, xx)), course - 1 + min(0, yy), c)
            f.vline(xx + length - 1, max(0, yy), course - 1 + min(0, yy), dk(base, .26))
        f.hline(0, yy + course - 1, f.w, dk(base, .34))
        f.hline(0, yy, f.w, lt(base, .13))
        row += 1


def seam(f, base='s2', pitch=10):
    """Standing-seam metal roof: seams run up the slope."""
    f.rect(0, 0, f.w, f.h, base)
    for xx in range(0, f.w, pitch):
        f.vline(xx, 0, f.h, lt(base, .30))
        f.vline(xx + 1, 0, f.h, dk(base, .24))


def roof_tex(kind, base, pitch=8, seed=0):
    """A texture function for Model.poly roof planes: matches shingles / seam on slopes that face sideways."""
    import numpy as np
    b = np.array(RGB[base] if isinstance(base, str) else base, dtype=float)
    ink = np.array(RGB['ink'], dtype=float)
    wh = np.array(RGB['white'], dtype=float)

    def tex(u, d, x, y, z):
        out = np.broadcast_to(b, u.shape + (3,)).copy()
        if kind == 'seam':
            k = np.floor(u) % pitch
            out[k == 0] = b * .72 + wh * .28
            out[k == 1] = b * .78 + ink * .22
        else:
            c = np.floor(d / 3.0)
            fr = d / 3.0 - c
            uu = np.floor((u + (c % 2) * pitch / 2) / pitch)
            h = ((uu * 7349 + c * 9151 + seed * 131).astype(int) * 2654435761 >> 5) % 10
            out[h < 2] = b * .88 + wh * .12
            out[h > 7] = b * .87 + ink * .13
            out[fr < .22] = b * .66 + ink * .34
        return out
    return tex


def gravel(f, base='s2', rim='s4', seed=0, t=3):
    """A flat roof inside its parapet, seen from above: coping, the parapet's own shade, ballast, a drain."""
    f.rect(0, 0, f.w, f.h, rim)
    f.rect(t * 2, t, f.w - 4 * t, f.h - 2 * t, base)
    r = Rng(seed + 5)
    for _ in range(f.w * f.h // 90):
        a, b = 2 * t + r.int(0, max(0, f.w - 4 * t - 3)), t + r.int(0, max(0, f.h - 2 * t - 1))
        f.hline(a, b, 2, lt(base, .14) if r.next() < .5 else dk(base, .14))


# ------------------------------------------------------------------- openings
GLASS = {'blue': ('u0', 'u1', 'u2', 'u3', 'u4'), 'teal': ('t0', 't1', 't2', 't3', 'u4'), 'dark': ('ink2', 's0', 's1', 's3', 's4'),
         'sky': ('u1', 'u2', 'u3', 'u4', 'white')}


def glass(f, x, y, w, h, tone='blue', seed=0, glint=True):
    """A pane: deep at the top where the reveal shades it, paler towards the sill, with a slanted sky reflection."""
    g = GLASS[tone]
    f.rect(x, y, w, h, g[1])
    if h > 5:
        f.rect(x, y + h - max(2, h // 4), w, max(2, h // 4), mix(g[1], g[2], .45))
    f.rect(x, y, w, min(2, h), g[0])
    f.vline(x, y, h, g[0])
    if glint:
        off = 3 + int(hash2(x, y, seed) * max(1, w * .5))
        for k, wd in ((0, max(2, w // 5)), (max(2, w // 5) + 2, 1)):
            for j in range(h):
                a = x + off + k + (h - 1 - j) // 2
                for q in range(wd):
                    if x < a + q < x + w and j > 1:
                        f.set(a + q, y + j, g[2] if k == 0 else g[3])


def window(f, x, y, w, h, frame='white', tone='blue', cols=2, rows=2, sill=None, lintel=None, curtain=None, blind=None, box=None,
           arch=False, shutters=None, glow='win', k=1.0, reveal='ink2', seed=0, plant=False):
    """A sash window in a reveal. x, y, w, h in art px, frame included. arch: a round head. box: flower-box colour."""
    if lintel:
        if arch:
            r = w / 2 + 3
            for yy in range(int(y - 3), int(y + w / 2)):
                for xx in range(int(x - 3), int(x + w + 3)):
                    if ((xx + .5 - (x + w / 2)) ** 2 + (yy + .5 - (y + w / 2)) ** 2) <= r * r:
                        f.set(xx, yy, lintel)
            f.rect(int(x + w / 2 - 2), y - 5, 4, 5, lt(lintel, .3))
        else:
            f.rect(x - 2, y - 5, w + 4, 5, lintel)
            f.hline(x - 2, y - 5, w + 4, lt(lintel, .35))
            f.hline(x - 2, y - 1, w + 4, dk(lintel, .3))
    skip = set()
    if arch:
        r = w / 2
        for yy in range(y, int(y + r)):
            for xx in range(x, x + w):
                if ((xx + .5 - (x + r)) ** 2 + (yy + .5 - (y + r)) ** 2) > r * r:
                    skip.add((xx, yy))
    keep = {p: f.get(*p) for p in skip}
    f.rect(x, y, w, h, reveal)
    f.rect(x + 1, y + 1, w - 2, h - 1, frame)
    ix, iy, iw, ih = x + 3, y + 3, w - 6, h - 5
    pw, ph = (iw - (cols - 1)) / cols, (ih - (rows - 1)) / rows
    glass(f, ix, iy, iw, ih, tone, seed + x)
    if curtain:
        cw = max(2, iw // 5)
        for a in (ix, ix + iw - cw):
            f.rect(a, iy + 1, cw, ih - 1, curtain)
            f.vline(a + cw - 1, iy + 1, ih - 1, dk(curtain, .25))
        f.rect(ix, iy, iw, 2, dk(curtain, .15))
    if blind:
        bh = int(ih * blind)
        f.rect(ix, iy, iw, bh, 'c3')
        for yy in range(iy + 1, iy + bh, 2):
            f.hline(ix, yy, iw, 'c2')
    if plant:
        for q in range(3):
            f.ellipse(ix + iw * .3 + q * 2.4, iy + ih - 3 - (q % 2) * 2, 2, 2.4, ('g2', 'g3', 'g1')[q])
    f.glow(ix, iy, iw, ih, glow, k)
    for c in range(1, cols):
        xx = int(round(ix + c * (pw + 1) - 1))
        f.vline(xx, iy, ih, frame)
        f.glow(xx, iy, 1, ih, glow, .25 * k)
    for r_ in range(1, rows):
        yy = int(round(iy + r_ * (ph + 1) - 1))
        f.hline(ix, yy, iw, frame)
        f.glow(ix, yy, iw, 1, glow, .25 * k)
    for p, c in keep.items():
        f.px[p] = c
    if arch:
        f.glows = [g for g in f.glows]   # corners outside the arch are masked below
        for (a, b) in skip:
            f.glows.append((a, b, 1, 1, 'win', 0.0))
    if shutters:
        sw = max(5, w // 3)
        for a in (x - sw - 1, x + w + 1):
            f.rect(a, y, sw, h, shutters)
            f.frame(a, y, sw, h, dk(shutters, .3))
            for yy in range(y + 2, y + h - 2, 2):
                f.hline(a + 1, yy, sw - 2, dk(shutters, .16))
    if sill:
        f.rect(x - 2, y + h, w + 4, 2, sill)
        f.hline(x - 2, y + h, w + 4, lt(sill, .35))
        f.hline(x - 1, y + h + 2, w + 2, dk(sill, .45))
    if box:
        f.rect(x - 1, y + h, w + 2, 5, box)
        f.hline(x - 1, y + h, w + 2, lt(box, .2))
        f.hline(x - 1, y + h + 5, w + 2, 'ink2')
        for i in range(0, w, 4):
            f.ellipse(x + 2 + i, y + h - 1, 2.6, 2.4, 'g2')
            f.ellipse(x + 1.4 + i, y + h - 2, 1.6, 1.4, 'g3')
        for i in range(1, w, 5):
            f.set(x + i, y + h - 3, ('k1', 'y2', 'r3', 'white')[(i + seed) % 4])
            f.set(x + i + 1, y + h - 3, ('k0', 'y1', 'r2', 'k1')[(i + seed) % 4])


def curtain_wall(f, x, y, w, h, frame='s1', tone='blue', cw=16, ch=20, seed=0, spandrel=None, on=.72):
    """Glass curtain wall with floor bands; a broad sky reflection runs across the whole wall."""
    g = GLASS[tone]
    f.rect(x, y, w, h, g[1])
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            d = (xx - x) + (y + h - yy) * .5
            m = d % 96
            if 26 < m < 52:
                f.set(xx, yy, g[2])
            elif 55 < m < 59:
                f.set(xx, yy, g[3])
            elif (yy - y) > h * .72:
                f.set(xx, yy, mix(g[1], g[2], .35))
    r = Rng(seed + 41)
    for yy in range(y, y + h, ch):
        hh = min(ch, y + h - yy)
        if spandrel:
            f.rect(x, yy, w, min(4, hh), spandrel)
            f.hline(x, yy, w, lt(spandrel, .3))
        f.hline(x, yy + (4 if spandrel and hh > 4 else 0), w, g[0])
        for xx in range(x, x + w, cw):
            ww = min(cw, x + w - xx)
            t = r.next()
            if t < on:
                f.glow(xx + 1, yy + (5 if spandrel else 1), ww - 1, hh - (6 if spandrel else 2), 'win' if t < on * .7 else 'cool', .55 + .45 * r.next())
    for yy in range(y, y + h, ch):
        f.hline(x, yy, w, frame)
    for xx in list(range(x, x + w, cw)) + [x + w - 1]:
        f.vline(xx, y, h, frame)
        f.vline(xx + 1, y, h, g[0]) if xx + 1 < x + w else None


def door(f, x, y, w, h, wood='w2', style='panel', glassy=False, knob='y2', frame=None, transom=0, tone='blue', arch=False):
    """A double (w>=26) or single door, bottom at y+h. Returns its opening rect."""
    frame = frame or dk(wood, .45)
    f.rect(x - 2, y - 2 - transom, w + 4, h + 2 + transom, frame)
    f.hline(x - 2, y - 2 - transom, w + 4, lt(frame, .25))
    if transom:
        glass(f, x, y - transom, w, transom - 2, tone, glint=False)
        f.glow(x, y - transom, w, transom - 2, 'door')
        for q in range(x + 8, x + w - 4, 8):
            f.vline(q, y - transom, transom - 2, frame)
    leaves = [(x, w)] if w < 26 else [(x, w // 2), (x + w // 2, w - w // 2)]
    for i, (lx, lw) in enumerate(leaves):
        f.rect(lx, y, lw, h, wood)
        f.vline(lx, y, h, lt(wood, .25))
        f.vline(lx + lw - 1, y, h, dk(wood, .5))
        f.hline(lx, y, lw, dk(wood, .3))
        if glassy:
            glass(f, lx + 3, y + 4, lw - 6, h - 12, tone, seed=i)
            f.glow(lx + 3, y + 4, lw - 6, h - 12, 'door')
            f.hline(lx + 2, y + h - 6, lw - 4, dk(wood, .25))
        else:
            ph = (h - 10) // 2
            for k in range(2):
                yy = y + 4 + k * (ph + 3)
                f.rect(lx + 3, yy, lw - 6, ph, dk(wood, .18))
                f.hline(lx + 3, yy, lw - 6, dk(wood, .42))
                f.vline(lx + 3, yy, ph, dk(wood, .42))
                f.hline(lx + 4, yy + ph - 1, lw - 7, lt(wood, .25))
        kx = lx + lw - 4 if (i == 0 and len(leaves) == 2) or len(leaves) == 1 else lx + 2
        f.rect(kx, y + h // 2, 2, 5 if glassy else 2, knob)
    return x, y, w, h


def shop_window(f, x, y, w, h, frame='w1', tone='blue', goods=None, mull=2, sill=True, seed=0):
    """A display window with things in it."""
    f.rect(x, y, w, h, frame)
    f.frame(x, y, w, h, dk(frame, .35))
    f.hline(x + 1, y + 1, w - 2, lt(frame, .25))
    ix, iy, iw, ih = x + 3, y + 3, w - 6, h - 6
    f.rect(ix, iy, iw, ih, 'u0')
    f.rect(ix, iy + ih - 6, iw, 6, 'w1')
    f.hline(ix, iy + ih - 6, iw, 'w2')
    r = Rng(seed + 3)
    if goods:
        n = max(1, iw // 9)
        for i in range(n):
            c = goods[i % len(goods)]
            hh = r.int(4, max(5, min(12, ih // 2)))
            a = ix + 2 + i * 9
            f.rect(a, iy + ih - 6 - hh, 6, hh, c)
            f.hline(a, iy + ih - 6 - hh, 6, lt(c, .3))
            f.vline(a + 5, iy + ih - 6 - hh, hh, dk(c, .25))
    for j in range(ih):
        for q in range(4):
            a = ix + iw // 3 + (ih - j) // 2 + q
            if ix <= a < ix + iw and q != 2 and j < ih - 2:
                p = f.get(a, iy + j)
                f.set(a, iy + j, mix(p[:3], 'u3', .35))
    f.glow(ix, iy, iw, ih, 'shop', .85)
    for m in range(1, mull):
        f.vline(ix + iw * m // mull, iy, ih, frame)
    if sill:
        f.hline(x - 1, y + h, w + 2, dk(frame, .5))


# -------------------------------------------------------------------- lettering
GLYPHS = {
    'A': ('.###.', '#...#', '#####', '#...#', '#...#'), 'B': ('####.', '#...#', '####.', '#...#', '####.'),
    'C': ('.####', '#....', '#....', '#....', '.####'), 'D': ('####.', '#...#', '#...#', '#...#', '####.'),
    'E': ('#####', '#....', '####.', '#....', '#####'), 'F': ('#####', '#....', '####.', '#....', '#....'),
    'G': ('.####', '#....', '#..##', '#...#', '.####'), 'H': ('#...#', '#...#', '#####', '#...#', '#...#'),
    'I': ('#', '#', '#', '#', '#'), 'J': ('..##', '...#', '...#', '#..#', '.##.'),
    'K': ('#..#.', '#.#..', '##...', '#.#..', '#..#.'), 'L': ('#...', '#...', '#...', '#...', '####'),
    'M': ('#...#', '##.##', '#.#.#', '#...#', '#...#'), 'N': ('#...#', '##..#', '#.#.#', '#..##', '#...#'),
    'O': ('.###.', '#...#', '#...#', '#...#', '.###.'), 'P': ('####.', '#...#', '####.', '#....', '#....'),
    'Q': ('.###.', '#...#', '#.#.#', '#..#.', '.##.#'), 'R': ('####.', '#...#', '####.', '#..#.', '#...#'),
    'S': ('.####', '#....', '.###.', '....#', '####.'), 'T': ('#####', '..#..', '..#..', '..#..', '..#..'),
    'U': ('#...#', '#...#', '#...#', '#...#', '.###.'), 'V': ('#...#', '#...#', '#...#', '.#.#.', '..#..'),
    'W': ('#...#', '#...#', '#.#.#', '##.##', '#...#'), 'X': ('#...#', '.#.#.', '..#..', '.#.#.', '#...#'),
    'Y': ('#...#', '.#.#.', '..#..', '..#..', '..#..'), 'Z': ('#####', '...#.', '..#..', '.#...', '#####'),
    '&': ('.##..', '#..#.', '.##..', '#..##', '.###.'), '0': ('.###.', '#...#', '#...#', '#...#', '.###.'), '1': ('.#', '##', '.#', '.#', '.#'),
    '2': ('####.', '....#', '.###.', '#....', '#####'), '3': ('####.', '....#', '.###.', '....#', '####.'),
    '4': ('#..#.', '#..#.', '#####', '...#.', '...#.'), '5': ('#####', '#....', '####.', '....#', '####.'),
    '6': ('.###.', '#....', '####.', '#...#', '.###.'), '7': ('#####', '....#', '...#.', '..#..', '..#..'),
    '8': ('.###.', '#...#', '.###.', '#...#', '.###.'), '9': ('.###.', '#...#', '.####', '....#', '.###.'),
    '.': ('.', '.', '.', '.', '#'), '-': ('...', '...', '###', '...', '...'), '+': ('...', '.#.', '###', '.#.', '...'), ' ': ('..', '..', '..', '..', '..'),
}


def _smooth(rows):
    """Double a 5-row glyph with rounded corners (the EPX rule), so letters are 10 art px tall with clean diagonals."""
    h, w = len(rows), len(rows[0])
    g = lambda x, y: 0 <= x < w and 0 <= y < h and rows[y][x] == '#'  # noqa: E731
    out = [[0] * (2 * w) for _ in range(2 * h)]
    for y in range(h):
        for x in range(w):
            p, a, b, c, d = g(x, y), g(x, y - 1), g(x + 1, y), g(x - 1, y), g(x, y + 1)
            q = [p] * 4
            if c == a and c != d and a != b:
                q[0] = a
            if a == b and a != c and b != d:
                q[1] = b
            if d == c and d != b and c != a:
                q[2] = c
            if b == d and b != a and d != c:
                q[3] = d
            out[2 * y][2 * x], out[2 * y][2 * x + 1], out[2 * y + 1][2 * x], out[2 * y + 1][2 * x + 1] = q
    return out


def text_px(s, gap=2):
    return sum(2 * len(GLYPHS.get(c, GLYPHS['-'])[0]) + gap for c in s.upper()) - gap


def lettering(f, s, x, y, c, shade=None, gap=2, glow=None):
    """Write s with its top left at (x, y), 10 px caps. shade: a 1 px drop shade."""
    cx = x
    for ch in s.upper():
        g = _smooth(GLYPHS.get(ch, GLYPHS['-']))
        for j, row in enumerate(g):
            for i, v in enumerate(row):
                if v:
                    if shade:
                        f.set(cx + i + 1, y + j + 1, shade)
        for j, row in enumerate(g):
            for i, v in enumerate(row):
                if v:
                    f.set(cx + i, y + j, c)
                    if glow:
                        f.glow(cx + i, y + j, 1, 1, glow, 1.0)
        cx += 2 * len(GLYPHS.get(ch, GLYPHS['-'])[0]) + gap


def small_text(f, s, x, y, c):
    """5 px caps for little notices."""
    cx = x
    for ch in s.upper():
        g = GLYPHS.get(ch, GLYPHS['-'])
        for j, row in enumerate(g):
            for i, v in enumerate(row):
                if v == '#':
                    f.set(cx + i, y + j, c)
        cx += len(g[0]) + 1


def sign(m, text, cx, z, y, face='ink2', ink='y3', rim='y1', pad=6, depth=1.5, h=9, w=None, lit=True, mount=True, shade=True):
    """The business's name on a raised board: centred on cx, bottom at z, standing off the wall at depth y. The game
    reads m.sign for the lock and check badges; the name itself is painted here."""
    tw = text_px(text)
    W = int(math.ceil((tw + 2 * pad) / S)) if w is None else w
    W += W % 2
    f = front_face(W, h, face)
    f.frame(0, 0, f.w, f.h, rim)
    f.frame(1, 1, f.w - 2, f.h - 2, dk(face, .35))
    f.hline(0, 0, f.w, lt(rim, .3))
    f.hline(0, f.h - 1, f.w, dk(rim, .35))
    if lit:
        f.glow(2, 2, f.w - 4, f.h - 4, 'sign', .16)
    lettering(f, text, (f.w - tw) // 2, (f.h - 10) // 2, ink, dk(face, .55), glow='sign' if lit else None)
    m.box(cx - W / 2, cx + W / 2, y - depth, y, z, z + h, front=f, side=dk(rim, .2), top=lt(rim, .1), solid=False, ground=False)
    if not shade:  # the same board again, out of any shadow that falls across the name
        m.front(cx - W / 2, z, y - depth - .05, f, unlit=True)
    m.sign = dict(x=cx - W / 2, z=z + h, w=W, h=h, y=y - depth, text=text)
    return W


def emblem_disc(f, cx, cy, r, ring='y1', face='u1', inner=None):
    f.ellipse(cx, cy, r, r, dk(ring, .4))
    f.ellipse(cx, cy, r - 1, r - 1, ring)
    f.ellipse(cx, cy, r - 3, r - 3, inner or face)
    f.ellipse(cx - 1, cy - 1, r - 4, r - 4, face)


def clock(f, cx, cy, r, rim='s1', face='c4', hands='ink', lit=True, t=(10, 9)):
    f.ellipse(cx, cy, r, r, dk(rim, .3))
    f.ellipse(cx, cy, r - 1, r - 1, rim)
    f.ellipse(cx, cy, r - 2.5, r - 2.5, face)
    for i in range(12):
        a = i * math.pi / 6
        f.set(int(cx + math.sin(a) * (r - 4)), int(cy - math.cos(a) * (r - 4)), hands if i % 3 == 0 else dk(face, .35))
    for L, a, c in ((r - 5, t[1] / 12 * 2 * math.pi, hands), (r - 7.5, t[0] / 12 * 2 * math.pi, hands)):
        for q in range(int(max(2, L) * 2)):
            f.set(int(cx + math.sin(a) * q / 2), int(cy - math.cos(a) * q / 2), c)
    if lit:
        k = int(r - 3)
        f.glow(int(cx - k * .7), int(cy - k * .7), int(k * 1.4), int(k * 1.4), 'lamp', .85)
        f.glow(int(cx - k), int(cy - k * .45), int(2 * k), int(k * .9), 'lamp', .85)
        f.glow(int(cx - k * .45), int(cy - k), int(k * .9), int(2 * k), 'lamp', .85)


# --------------------------------------------------------------------- volumes
def parapet_box(m, x0, x1, y0, y1, z0, z1, front, side, roof='s2', rim='s4', lip=4, seed=0, **kw):
    """A block with a flat roof set down inside a parapet, so the roof reads as a tray with its own shade."""
    t = 2.0
    zr = z1 - lip
    sid = m.box(x0, x1, y0, y1, z0, z1, front=front, side=side, top=False, **kw)
    w, d = x1 - x0, y1 - y0
    f = top_face(w - 2 * t, d - 2 * t)
    f.rect(0, 0, f.w, f.h, roof)
    r = Rng(seed + 5)
    for _ in range(f.w * f.h // 110):
        a, b = r.int(0, max(0, f.w - 3)), r.int(0, f.h - 1)
        f.hline(a, b, 2, lt(roof, .12) if r.next() < .5 else dk(roof, .12))
    # the box itself would shade its own tray: swap its caster for the four parapets and the tray
    m.boxes.pop()
    m.boxes.append((x0, x1, y0, y1, z0, zr))
    for b in ((x0, x1, y0, y0 + t), (x0, x1, y1 - t, y1), (x0, x0 + t, y0, y1), (x1 - t, x1, y0, y1)):
        m.boxes.append(b + (zr - 1, z1))
    m.top(x0 + t, x1 - t, y0 + t, y1 - t, zr, f, m.sid())
    # inner faces of the back and left parapets, then the copings
    m.quad((x0 + t, y1 - t, zr), (w - 2 * t, 0, 0), (0, 0, lip), dk(rim, .12), (0, -1, 0))
    m.quad((x0 + t, y0 + t, zr), (0, d - 2 * t, 0), (0, 0, lip), dk(rim, .05), (1, 0, 0))
    for a0, a1, b0, b1 in ((x0, x1, y0, y0 + t), (x0, x1, y1 - t, y1), (x0, x0 + t, y0, y1), (x1 - t, x1, y0, y1)):
        m.top(a0, a1, b0, b1, z1, rim, sid)
    return sid


def cornice(m, x0, x1, y0, y1, z, c='c4', out=2, h=3, dentils=True, sides=True):
    """A projecting moulding round the front and right of a block, casting its own line of shade."""
    f = front_face(x1 - x0 + 2 * out, h, c)
    f.hline(0, 0, f.w, lt(c, .4))
    f.rect(0, f.h - 2, f.w, 2, dk(c, .18))
    m.box(x0 - out, x1 + out, y0 - out, (y1 + out) if sides else y0 + 1, z, z + h, front=f, side=dk(c, .05), top=lt(c, .2), solid=False, ground=False)
    if dentils:
        n = int((x1 - x0) // 4)
        for i in range(n):
            a = x0 + 1 + i * 4
            m.box(a, a + 2, y0 - out * .5, y0, z - 2, z, front=c, side=dk(c, .1), top=False, solid=False, ground=False, cast=False)


def band(m, x0, x1, y0, y1, z, h=2, c='c4', out=1):
    """A string course."""
    m.box(x0 - out, x1 + out, y0 - out, y1, z, z + h, front=c, side=dk(c, .05), top=lt(c, .25), solid=False, ground=False)


def column(m, x, y, r, z0, z1, c='c4', cap=True, base=True):
    """A fluted column with a base and a capital."""
    f = Face(4 * r + 2, 4, c)
    for i in range(0, f.w, 3):
        f.vline(i, 0, 4, dk(c, .16))
        f.vline(i + 1, 0, 4, lt(c, .2))
    m.cylinder(x, y, r, z0 + (2 if base else 0), z1 - (3 if cap else 0), f, top=False, ground=False)
    if base:
        m.box(x - r - 1, x + r + 1, y - r - 1, y + r + 1, z0, z0 + 2, front=lt(c, .1), side=c, top=lt(c, .3), solid=True, ground=False)
    if cap:
        m.box(x - r - 1, x + r + 1, y - r - 1, y + r + 1, z1 - 3, z1, front=lt(c, .15), side=c, top=lt(c, .3), solid=False, ground=False)


def steps(m, x0, x1, y1, n=4, rise=2, run=4, c='c4', z0=0, walk=True, cheeks=None):
    """A flight going up and back from the pavement: the top step's back edge is at y1. Its treads are walkable; what
    is beside them is not. cheeks: a colour for low walls down each side. Returns (front y, top z)."""
    y0 = y1 - n * run
    for i in range(n):
        f = front_face(x1 - x0, rise, dk(c, .10))
        f.hline(0, 0, f.w, lt(c, .35))
        f.hline(0, f.h - 1, f.w, dk(c, .30))
        t = top_face(x1 - x0, run, c)
        t.hline(0, t.h - 1, t.w, lt(c, .25))
        m.box(x0, x1, y0 + i * run, y1, z0 + i * rise, z0 + (i + 1) * rise, front=f, side=dk(c, .1), top=t, solid=False, ground=False)
    zt = z0 + n * rise
    if walk:
        m.walkable([(x0, y0, z0), (x1, y0, z0), (x1, y1, zt), (x0, y1, zt)])
    if cheeks:
        for a in (x0 - 4, x1):
            cheek(m, a, a + 4, y0 - 1, y1, z0, zt + 2, cheeks)
    return y0, zt


def cheek(m, x0, x1, y0, y1, z0, z1, c='c3'):
    """A low wall beside a flight. It blocks at every height the steps next to it pass through."""
    m.box(x0, x1, y0, y1, z0, z1, front=c, side=dk(c, .08), top=lt(c, .22), solid=True, ground=False)
    for i in range(6):
        t0, t1 = i / 6, (i + 1) / 6
        m.solid.append((x0, x1, y0 + (y1 - y0) * t0, y0 + (y1 - y0) * t1, z0 + (z1 - z0 - 2) * t1))
    m.box(x0 - .5, x1 + .5, y0 - .5, y1, z1, z1 + 1.5, front=lt(c, .2), side=c, top=lt(c, .35), solid=False, ground=False)


def rail_front(m, x0, x1, y, z, h=10, c='ink2', pitch=4, solid=True, posts=True, top='s1'):
    """A run of railing across the view."""
    f = front_face(x1 - x0, h)
    f.rect(0, 1, f.w, 2, c)
    f.hline(0, 0, f.w, top)
    f.hline(0, f.h - 3, f.w, c)
    for xx in range(0, f.w, pitch):
        f.vline(xx, 1, f.h - 1, c)
    if posts:
        for xx in (0, f.w - 2):
            f.rect(xx, 0, 2, f.h, c)
    m.front(x0, z, y, f)
    m.boxes.append((x0, x1, y - .3, y + .3, z + h - 1.5, z + h - .2))
    if solid:
        m.solid.append((x0, x1, y - 1, y + 2, z))


def rail_side(m, x, y0, y1, z0, z1, h=10, c='ink2', top='s1', pitch=5, solid=True):
    """A railing running back from the viewer, level or climbing from z0 to z1 (beside steps, a ramp, an area)."""
    n = max(2, int(round((y1 - y0) / pitch)) + 1)
    for i in range(n):
        t = i / (n - 1)
        yy, zz = y0 + (y1 - y0) * t, z0 + (z1 - z0) * t
        f = Face(2, h * S, c)
        m.front(x - .5, zz, yy, f)
        m.boxes.append((x - .3, x + .3, yy - .3, yy + .3, zz, zz + h))
    for k, cc in ((0, top), (-1, c), (-h + 3, c)):
        m.poly([(x - .5, y0, z0 + h + k - 1), (x + .5, y0, z0 + h + k - 1), (x + .5, y1, z1 + h + k - 1), (x - .5, y1, z1 + h + k - 1)], cc, (0, -(z1 - z0) - .001, y1 - y0))
        m.poly([(x + .5, y0, z0 + h + k - 1), (x + .5, y1, z1 + h + k - 1), (x + .5, y1, z1 + h + k), (x + .5, y0, z0 + h + k)], cc, (1, 0, 0))
    if solid:
        q = 6
        for i in range(q):
            t0, t1 = i / q, (i + 1) / q
            m.solid.append((x - 1, x + 1, y0 + (y1 - y0) * t0, y0 + (y1 - y0) * t1, z0 + (z1 - z0) * t0))


def awning(m, x0, x1, y, z, drop=7, out=9, c='g2', c2='white', stripe=4, valance=3, posts=False):
    """A sloping fabric awning with a scalloped valance; it shades the wall under it."""
    w = x1 - x0
    f = Face(w * S, max(4, (drop - out * CY) * S if drop > out * CY else 4))
    # the slope falls towards you: seen from in front and above
    pw = int(w * S)
    ph = max(4, int(round((drop + out * CY) * S)))
    f = Face(pw, ph)
    for xx in range(pw):
        a = (xx // (stripe * S)) % 2 == 0
        f.vline(xx, 0, ph, c if a else c2)
        if xx % (stripe * S) == 0:
            f.vline(xx, 0, ph, dk(c, .2) if a else dk(c2, .12))
    f.hline(0, 0, pw, dk(c, .35))
    m.quad((x0, y - out, z - drop), (w, 0, 0), (0, out, drop), f, (0, -drop * .55, out))
    v = Face(pw, valance * S)
    for xx in range(pw):
        a = (xx // (stripe * S)) % 2 == 0
        k = (xx % (stripe * S))
        hh = valance * S - (1 if k in (0, stripe * S - 1) else 0)
        v.vline(xx, 0, hh, dk(c, .12) if a else dk(c2, .10))
    m.front(x0, z - drop - valance, y - out, v)
    m.poly([(x1, y - out, z - drop), (x1, y, z - drop), (x1, y, z)], dk(c, .1), (1, 0, 0))
    for i in range(3):
        m.cast(x0, x1, y - out * (1 - i / 3), y, z - drop + drop * i / 3 - 1.0, z - drop + drop * (i + 1) / 3 - 1.0)
    m.cast(x0, x1, y - out - .2, y - out + .2, z - drop - valance, z - drop)


def canopy(m, x0, x1, y0, y1, z, h=3, c='s1', edge='s4', posts=None, glow=None, under=None):
    """A flat canopy; posts: [(x, y)] stand on the ground and block."""
    f = front_face(x1 - x0, h, c)
    f.hline(0, 0, f.w, edge)
    f.hline(0, f.h - 1, f.w, dk(c, .4))
    if glow:
        f.glow(1, f.h - 3, f.w - 2, 2, glow, .9)
    t = top_face(x1 - x0, y1 - y0, lt(c, .12))
    t.frame(0, 0, t.w, t.h, edge)
    m.box(x0, x1, y0, y1, z, z + h, front=f, side=dk(c, .1), top=t, solid=False, ground=False)
    for (px, py) in posts or []:
        post(m, px, py, 0, z, edge if isinstance(edge, str) else 's3')


def post(m, x, y, z0, z1, c='s3', r=1):
    m.box(x - r, x + r, y - r, y + r, z0, z1, front=c, side=dk(c, .1), top=lt(c, .2), solid=True, ground=False)
    m.box(x - r - .5, x + r + .5, y - r - .5, y + r + .5, z0, z0 + 1.5, front=dk(c, .1), side=dk(c, .2), top=c, solid=False, ground=False)


def planter(m, x0, x1, y0, y1, z=0, h=6, c='c3', seed=0, flowers=True, tall=0):
    """A box of shrubs. Solid."""
    m.box(x0, x1, y0, y1, z, z + h, front=c, side=dk(c, .08), top='w0', solid=True, ground=False)
    m.box(x0 - .5, x1 + .5, y0 - .5, y1 + .5, z + h - 1.5, z + h, front=lt(c, .2), side=c, top=lt(c, .3), solid=False, ground=False)
    r = Rng(seed + 77)
    n = max(1, int((x1 - x0) / 5))
    for i in range(n):
        bush(m, x0 + (i + .5) * (x1 - x0) / n + (r.next() - .5), (y0 + y1) / 2, z + h, 3.4 + r.next() * 1.2 + tall * .3, seed=seed + i, flowers=flowers)


def bush(m, x, y, z, r=5, seed=0, flowers=False, base='g2'):
    """A rounded shrub built from leafy clumps."""
    q = Rng(seed * 13 + 5)
    f = Face(24, 16, base)
    for _ in range(26):
        a, b = q.int(0, 22), q.int(0, 14)
        f.rect(a, b, 2, 1, lt(base, .24) if q.next() < .55 else dk(base, .30))
    if flowers:
        for _ in range(5):
            a, b = q.int(2, 20), q.int(1, 9)
            f.rect(a, b, 2, 2, ('k1', 'y2', 'r3', 'white')[q.int(0, 3)])
    m.dome(x, y, r, z, r * 1.15, f, leafy=True)
    m.dome(x - r * .55, y - r * .3, r * .62, z, r * .8, f, leafy=True, cast=False)
    m.dome(x + r * .55, y - r * .35, r * .55, z, r * .7, f, leafy=True, cast=False)


def topiary(m, x, y, z=0, h=16, pot='c2', solid=True):
    """A clipped ball on a stem in a pot, for each side of a door."""
    m.cylinder(x, y, 3, z, z + 5, pot, top='w0', solid=solid, ground=False)
    m.box(x - .5, x + .5, y - .5, y + .5, z + 5, z + h - 5, front='w1', solid=False, ground=False)
    bush(m, x, y, z + h - 6, 3.8, seed=int(x))


def lantern(m, x, z, y, c='ink2', out=2.5, r=20):
    """A wall lantern: lit at night, and it lights the wall."""
    f = front_face(3, 5, c)
    f.rect(1, 2, 4, 6, 'y2')
    f.rect(2, 2, 2, 6, 'y3')
    f.glow(1, 2, 4, 6, 'lamp')
    m.box(x - 1.5, x + 1.5, y - out, y - out + 2.5, z, z + 5, front=f, side='y1', top=c, solid=False, ground=False, cast=False)
    m.box(x - .5, x + .5, y - out + 1, y, z + 4.5, z + 5.5, front=c, solid=False, ground=False, cast=False)
    m.light(x, y - out - 3, z + 1, r, 'lamp', .9)


def hvac(m, x, y, z, w=14, d=14, h=8, c='s3'):
    f = front_face(w, h, c)
    for yy in range(4, f.h - 2, 2):
        f.hline(3, yy, f.w - 6, dk(c, .3))
    t = top_face(w, d, lt(c, .1))
    t.ellipse(t.w * .5, t.h * .5, min(t.w * .3, t.h * .75), t.h * .34, dk(c, .55))
    t.ellipse(t.w * .5, t.h * .5, 2, 1, c)
    m.box(x, x + w, y, y + d, z, z + h, front=f, side=c, top=t, solid=False, ground=False)


def vent(m, x, y, z, h=6, r=1.6, c='s3', cap=True):
    m.cylinder(x, y, r, z, z + h, c, top=dk(c, .4), solid=False, ground=False)
    if cap:
        m.cylinder(x, y, r + 1, z + h, z + h + 1.5, lt(c, .1), top=c, solid=False, ground=False)


def chimney(m, x, y, z0, z1, w=8, d=8, c='r1', pots=2, smoke=False):
    f = front_face(w, z1 - z0)
    bricks(f, 0, 0, f.w, f.h, c, seed=int(x), course=4, length=7)
    s = side_face(d, z1 - z0, c)
    for yy in range(3, s.h, 4):
        s.hline(0, yy, s.w, dk(c, .3))
    m.box(x, x + w, y, y + d, z0, z1, front=f, side=s, top='s1', solid=False)
    m.box(x - 1, x + w + 1, y - 1, y + d + 1, z1 - 2, z1, front='s3', side='s3', top='s4', solid=False, ground=False)
    for i in range(pots):
        px = x + (i + .5) * w / pots
        m.cylinder(px, y + d / 2, 1.5, z1, z1 + 4, 'w2', top='ink2', solid=False, ground=False)
    if smoke:
        m.fx.append(dict(type='smoke', at=m.proj(x + w / 2, y + d / 2, z1 + 5)))


def flagpole(m, x, y, z, h=26, c1='u1', c2='white', solid=None):
    m.box(x - .5, x + .5, y - .5, y + .5, z, z + h, front='s4', side='s3', top='s5', solid=bool(solid) if solid is not None else z < 1, ground=False)
    m.dome(x, y, 1.3, z + h, 1.6, 'y2', cast=False)
    m.fx.append(dict(type='flag', at=m.proj(x + .5, y, z + h - 1), c=[c1, c2]))


def solar(m, x, y, z, n=3, w=12, d=16, h=5):
    for i in range(n):
        a = x + i * (w + 2)
        px = max(4, int(round((h + d * CY) * S)))
        f = Face(w * S, px, 'u1')
        for q in range(0, f.w, 6):
            f.vline(q, 0, f.h, 'u0')
        for q in range(0, f.h, 5):
            f.hline(0, q, f.w, 'u0')
        for q in range(f.h):
            f.set(5 + q // 2, q, 'u3')
            f.set(6 + q // 2, q, 'u2')
        f.frame(0, 0, f.w, f.h, 's4')
        m.quad((a, y, z + 1), (w, 0, 0), (0, d, h), f, (0, -h, d))
        m.cast(a, a + w, y + d * .5, y + d, z + 1, z + 1 + h * .7)
        m.side(a + w, y + d - 2, y + d, z, z + h, 's2')


def tank(m, x, y, z, r=8, h=16, c='w3'):
    """A rooftop water tank on legs."""
    for dx, dy in ((-r * .6, -r * .5), (r * .6, -r * .5), (-r * .6, r * .5), (r * .6, r * .5)):
        m.box(x + dx - .6, x + dx + .6, y + dy - .6, y + dy + .6, z, z + 7, front='w0', solid=False, ground=False)
    f = Face(4 * r, h * S, c)
    for q in range(0, f.w, 4):
        f.vline(q, 0, f.h, dk(c, .3))
        f.vline(q + 1, 0, f.h, lt(c, .12))
    for q in (4, f.h // 2, f.h - 6):
        f.hline(0, q, f.w, 's1')
    m.cylinder(x, y, r, z + 6, z + 6 + h, f, top=False, solid=False)
    m.cone(x, y, r + 1, z + 6 + h, z + 6 + h + r * .9, dk(c, .3))


def gable_roof(m, x0, x1, y0, y1, z0, rise, base='s1', over=3, kind='slate', wall=None, wallside=None, seed=0, right=None):
    """A gable roof with its ridge running back from you: the gable end faces the street. wall: Face for the gable
    triangle, (x1-x0) wide and rise tall (its corners are cut here)."""
    xm = (x0 + x1) / 2
    if wall is not None:
        for r in range(wall.h):
            half = (1 - (r + .5) / wall.h)
            cut = int(round(half * wall.w / 2))
            cut = int(round((1 - (r + 1) / wall.h) * wall.w / 2))
            for c in list(range(0, cut)) + list(range(wall.w - cut, wall.w)):
                wall.set(c, r, None)
        m.front(x0, z0, y0, wall)
    hw = (x1 - x0) / 2
    k = rise / hw
    t = roof_tex(kind, base, pitch=6 if kind != 'seam' else 7, seed=seed)
    zl = z0 - over * k
    m.roof_right(xm, x1 + over, y0 - over, y1 + 1, zl + 1.5, z0 + rise + 1.5, t)
    m.roof_left(x0 - over, xm, y0 - over, y1 + 1, zl + 1.5, z0 + rise + 1.5, t)
    # bargeboards: the roof's front edge has a thickness
    for a, b in ((x0 - over, xm), (x1 + over, xm)):
        pts = [(a, y0 - over, zl - 1), (b, y0 - over, z0 + rise - 1), (b, y0 - over, z0 + rise + 1.6), (a, y0 - over, zl + 1.6)]
        m.poly(pts if a < b else pts[::-1], lt(wallside or 'c4', .05), (0, -1, 0))
    for i in range(6):
        f = i / 6
        m.cast(x0 - over + (hw + over) * f, x1 + over - (hw + over) * f, y0 - over, y1, zl + (rise + over * k) * f, zl + (rise + over * k) * (f + 1 / 6) - .8, ground=i in (1, 4))


def hip_roof(m, x0, x1, y0, y1, z0, rise, base='s1', over=2, kind='slate', seed=0, ridge=None):
    """A hipped roof with its ridge running across."""
    x0, x1, y0, y1 = x0 - over, x1 + over, y0 - over, y1 + over
    ym = (y0 + y1) / 2
    ins = ridge if ridge is not None else (y1 - y0) / 2
    f = Face((x1 - x0) * S, m.slope_px(ym - y0, rise))
    (shingles(f, base, seed=seed) if kind != 'seam' else seam(f, base))
    f.hline(0, 0, f.w, lt(base, .3))
    f.rect(0, f.h - 2, f.w, 2, dk(base, .35))
    m.roof_front(x0, x1, y0, ym, z0, z0 + rise, f, ins, ins)
    t = roof_tex(kind, base, seed=seed)
    m.poly([(x1, y0, z0), (x1, y1, z0), (x1 - ins, ym, z0 + rise)], t, (rise, 0, ins))
    m.poly([(x0, y0, z0), (x0, y1, z0), (x0 + ins, ym, z0 + rise)], t, (-rise, 0, ins))
    m.front(x0, z0 - 1.5, y0, dk('s4', .1), w=x1 - x0, h=1.5)
    m.side(x1, y0, y1, z0 - 1.5, z0, 's3')


def doorway(m, x, z, y, w, h):
    """Where the player goes in: centre x, threshold height z, wall depth y, opening w by h (world units)."""
    m.door = dict(x=x, z=z, y=y, w=w, h=h)


def slab(m, x0, x1, y0, y1, c='s4', h=.8, joint=12):
    """Paving laid round a building: thin, walkable, casts nothing. Put one under every door so no lawn meets a sill."""
    t = top_face(x1 - x0, y1 - y0, c)
    for q in range(0, t.h, 6):
        t.hline(0, q, t.w, dk(c, .14))
    for j, q in enumerate(range(0, t.h, 6)):
        for a in range((j % 2) * joint, t.w, joint * 2):
            t.vline(a, q, min(6, t.h - q), dk(c, .14))
    m.box(x0, x1, y0, y1, 0, h, front=lt(c, .1), side=dk(c, .1), top=t, solid=False, cast=False, ground=False)


def person(m, x, y, z, coat='u1', hair='w0', skin='w4', h=13):
    """A tiny figure behind glass or on a balcony (a flat cut-out)."""
    f = front_face(6, h)
    f.rect(3, 0, 6, 5, hair)
    f.rect(4, 3, 4, 4, skin)
    f.rect(2, 8, 8, f.h - 8, coat)
    f.vline(9, 8, f.h - 8, dk(coat, .3))
    m.front(x - 3, z, y, f)
