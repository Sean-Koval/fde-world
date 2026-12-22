"""Everything that grows, at two art pixels per unit: street trees, pines, bushes, beds, planters and pots, in all four
seasons (docs/ART_CONTRACT.md). Frames are placed exactly like the 1x ones they replace: same size in units, same anchor
and footprint, so no map moves.

A crown is a mass of overlapping clumps. Each clump is covered with small leaf dabs, laid from the bottom up so upper
leaves overhang lower ones, and every dab takes its tone from two lights: where it sits on its clump and where the clump
sits on the crown. That gives leafy edges, dark hollows between clumps and one clear light from the upper left.
"""
import math
from pix import Art, Rng, LIGHT, hash2


def H(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def ramp(*hs):
    return [H(h) for h in hs]


# six tones, dark to light
LEAF = {
    'plane': {'summer': ramp('#17403a', '#1f5a40', '#2f7a45', '#4f9c48', '#86bf52', '#cfe37e'), 'spring': ramp('#1f5140', '#2f7047', '#4c954c', '#79b955', '#b0d86a', '#ebf7a6'),
              'fall': ramp('#5a2430', '#8a3431', '#bb4f33', '#de7a35', '#f3ab46', '#ffdd86')},
    'hornbeam': {'summer': ramp('#1c3b33', '#2a5637', '#46763b', '#6d9a43', '#a2bf52', '#dfe58a'), 'spring': ramp('#28503a', '#3d7040', '#649546', '#93ba52', '#c6da6e', '#f4f6ae'),
                 'fall': ramp('#5c3522', '#87512a', '#b97a2e', '#dfa838', '#f6d05a', '#fff0a4')},
    'maple': {'summer': ramp('#153a40', '#1c5447', '#27724d', '#3e9354', '#6fb55c', '#b9dc82'), 'spring': ramp('#1f4d48', '#2c6c4d', '#439053', '#6db25c', '#a4d373', '#e3f3ac'),
              'fall': ramp('#4a1a2e', '#741f33', '#a32f35', '#cf4a38', '#ee7a45', '#ffb877')},
    'cherry': {'summer': ramp('#203a35', '#2c5540', '#3f7547', '#62964c', '#94b95a', '#d0dd8b'), 'spring': ramp('#7a3a5e', '#a8527a', '#d27a9b', '#eda3b9', '#f9cbd6', '#fff1f1'),
               'fall': ramp('#5b2a2a', '#8c3f30', '#b75c38', '#d98645', '#f0b562', '#ffe19b')},
    'birch': {'summer': ramp('#27493a', '#3b6a41', '#5b8d49', '#86ae54', '#b5cd69', '#eaf0a6'), 'spring': ramp('#356044', '#52854c', '#7dab56', '#a8ca66', '#d3e588', '#f8fac2'),
              'fall': ramp('#6e4a22', '#9a6d28', '#c89632', '#e9bd45', '#fadf74', '#fff6bd')},
    'pine': {'summer': ramp('#112f33', '#17453d', '#205f47', '#347d4f', '#5f9f59', '#a3c677'), 'spring': ramp('#143a38', '#1c5241', '#2a6e4b', '#458c53', '#76b05f', '#bfda86'),
             'fall': ramp('#122d31', '#18413a', '#235a44', '#39764b', '#639455', '#a4b96f'), 'winter': ramp('#16303c', '#1d4447', '#2a5c52', '#437663', '#6c9582', '#a9c4b4')},
    'fir': {'summer': ramp('#142c3a', '#1b4148', '#285b56', '#3f7a66', '#6b9c7c', '#a8c9a0'), 'spring': ramp('#17363e', '#20504c', '#306c5a', '#4b8b69', '#7cae7f', '#bcd9a4'),
            'fall': ramp('#142a37', '#1b3d44', '#275550', '#3d715f', '#659173', '#9fbc95'), 'winter': ramp('#182e40', '#20424f', '#2f5a60', '#4a7673', '#74958f', '#aec4c0')},
    'box': {'summer': ramp('#17403a', '#20593f', '#317644', '#53964a', '#86b955', '#c6dc7d'), 'spring': ramp('#1f4f3f', '#2d6d45', '#47904b', '#73b356', '#a8d26a', '#e2f0a0'),
            'fall': ramp('#4c2a2c', '#703f30', '#9a5a34', '#c17f3c', '#dfa952', '#f8d98c'), 'winter': ramp('#1c3a3c', '#285047', '#3b6853', '#5a8366', '#87a58b', '#c3d3c4')},
}
BARK = {'plane': ramp('#33222b', '#523638', '#7a5445', '#a57a5c', '#cfa67d'), 'hornbeam': ramp('#2f2530', '#4c3c42', '#6f5b58', '#978071', '#bfa890'),
        'maple': ramp('#2d1f29', '#493035', '#6b4640', '#926450', '#bb8b6a'), 'cherry': ramp('#2f1b25', '#522c33', '#7c433e', '#a4614e', '#cf8f6c'),
        'birch': ramp('#3a3745', '#7f7c8a', '#bdb8bb', '#e4dfd6', '#fbf6ea'), 'pine': ramp('#2b1d26', '#472e30', '#6c4537', '#956448', '#bf8c62')}
SNOW = ramp('#8fa6c6', '#b7c8de', '#dbe5f0', '#f6f9fd', '#ffffff')
INK = (27, 23, 38)
SEASONS = ('summer', 'spring', 'fall', 'winter')


def lam(dx, dy):
    l = math.hypot(dx, dy) or 1.0
    return (dx * LIGHT[0] + dy * LIGHT[1]) / l * min(1.0, l)


def mixc(a, b, k):
    return tuple(int(round(p + (q - p) * k)) for p, q in zip(a, b))


def rim(cv, k=0.52, light=0.30, skip=None):
    """A one pixel edge round everything opaque, each pixel a dark version of the colour it touches; softer on the lit
    side, so a crown doesn't look cut out with scissors."""
    todo = []
    for y in range(cv.h):
        for x in range(cv.w):
            if cv.px[x, y][3] == 255:
                continue
            best = None
            for dx, dy, lit in ((0, -1, 0), (-1, 0, 0), (1, 0, 1), (0, 1, 1)):
                if cv.opaque(x + dx, y + dy):
                    best = (cv.px[x + dx, y + dy], lit)
                    break
            if best:
                c, l = best
                todo.append((x, y, mixc(c[:3], (30, 24, 44), light if l else k)))
    for x, y, c in todo:
        cv.set(x, y, c)


def gshadow(cv, cx, cy, rx, ry):
    """The shadow on the ground, thrown right and down, in two flat steps."""
    cv.shadow(cx + rx * 0.22, cy, rx, ry, 48)
    cv.shadow(cx + rx * 0.10, cy, rx * 0.62, ry * 0.62, 84)


def tone(v, cuts=(-0.52, -0.2, 0.1, 0.42, 0.74)):
    for i, c in enumerate(cuts):
        if v < c:
            return i
    return 5


# a leaf dab: (dx, dy, tone change). The last pixels are the shade it throws on the leaves below it.
DABS = {
    'round': [[(0, 0, 1), (1, 0, 0), (0, 1, 0), (1, 1, 0), (2, 1, -1), (1, 2, -1)], [(0, 0, 0), (1, 0, 1), (2, 0, 0), (1, 1, 0), (2, 1, -1), (0, 1, -1)], [(1, 0, 1), (0, 1, 0), (1, 1, 0), (2, 1, 0), (1, 2, -1), (2, 2, -1)]],
    'small': [[(0, 0, 0), (1, 0, 0), (1, 1, -1)], [(0, 0, 1), (0, 1, -1)], [(0, 0, 0), (1, 1, -1)]],
    'star': [[(1, 0, 1), (0, 1, 0), (1, 1, 0), (2, 1, 0), (0, 2, -1), (2, 2, -1)], [(0, 0, 0), (2, 0, 0), (1, 1, 1), (0, 2, -1), (1, 2, 0), (2, 2, -1)]],
}


def crown(cv, clumps, R, seed, glob, dab='round', step=3, holes=0.05, cut=None, snow=None):
    """clumps: (cx, cy, r) back to front, in art pixels."""
    r = Rng(seed)
    gx, gy, gr = glob
    dabs = DABS[dab]

    def light(x, y, cx, cy, rad):
        v = 0.06 + 0.48 * lam((x - gx) / gr, (y - gy) / gr) + 0.78 * lam((x - cx) / rad, (y - cy) / rad)
        return v - 0.34 * max(0.0, (y - gy) / gr - 0.25)

    for n, (cx, cy, rad) in enumerate(clumps):
        # the clump's body, a tone darker than its leaves, so the hollows between dabs read as depth
        for y in range(int(cy - rad) - 1, int(cy + rad) + 2):
            for x in range(int(cx - rad) - 1, int(cx + rad) + 2):
                d = math.hypot(x + 0.5 - cx, y + 0.5 - cy)
                if d <= rad - 0.6 - hash2(x // 2, y // 2, seed) * 1.1:
                    v = light(x + 0.5, y + 0.5, cx, cy, rad)
                    t = max(0, tone(v) - 1)
                    if d > rad - 2.6 and (x - cx) * 0.55 + (y - cy) * 0.83 > 0.3 * rad:
                        t = max(0, t - 1)
                    cv.set(x, y, R[t])
        pts = []
        y = cy + rad
        while y > cy - rad - 1:
            x = cx - rad
            while x < cx + rad:
                px, py = x + r.next() * step - step / 2, y + r.next() * step - step / 2
                d = math.hypot(px - cx, py - cy)
                if d < rad + 0.3:
                    pts.append((px, py))
                x += step
            y -= step * 0.8
        for px, py in pts:
            if r.next() < holes:
                continue
            v = light(px, py, cx, cy, rad) + (r.next() - 0.5) * 0.3
            t = tone(v)
            for dx, dy, dt in dabs[int(r.next() * len(dabs)) % len(dabs)]:
                q = max(0, min(5, t + dt))
                X, Y = int(px) + dx - 1, int(py) + dy - 1
                if dt < 0 and not cv.opaque(X, Y):
                    continue
                if cut and Y > cut:
                    continue
                cv.set(X, Y, R[q])


def limb(cv, x0, y0, x1, y1, w0, w1, B):
    """A branch: thicker at (x0, y0), bark lit on its left."""
    n = int(max(abs(x1 - x0), abs(y1 - y0), 1) * 1.5)
    for k in range(n + 1):
        f = k / n
        cx, cy, w = x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, w0 + (w1 - w0) * f
        a = int(round(cx - w / 2))
        W = max(1, int(round(w)))
        for i in range(W):
            t = 3 if i == 0 and W > 2 else 1 if i == W - 1 and W > 1 else 2
            cv.set(a + i, int(round(cy)), B[t])


def trunk(cv, cx, top, base, w, B, birch=False):
    for y in range(top, base + 1):
        k = (y - top) / max(1, base - top)
        ww = w + (0 if k < 0.7 else int(round((k - 0.7) * (4 if birch else 9))))
        x0 = cx - ww // 2
        for i in range(ww):
            f = i / max(1, ww - 1)
            t = 4 if f < 0.12 and ww > 5 else 3 if f < 0.34 else 2 if f < 0.7 else 1
            g = hash2(i // 2, y // 4 + i, 5)
            if g < 0.2:
                t = max(0, t - 1)
            c = B[t]
            if birch:                                       # smooth pale bark, short dark dashes, dark and rough at the foot
                c = B[3 if i <= 1 else 2 if i < ww - 1 else 1]
                if (y + (i // 3) * 2) % 5 == 0 and (i < 2 or i > ww - 3) and hash2(y, i // 3, 8) < 0.7:
                    c = B[0]
                if k > 0.8:
                    c = EARTHY[2 if i < ww // 2 else 1] if hash2(i, y, 9) < k - 0.25 else c
            cv.set(x0 + i, y, c)
    for (dx, dy, t) in ((-w // 2 - 3, 0, 2), (-w // 2 - 4, 1, 1), (-w // 2 - 2, -1, 3), (w // 2 + 2, 0, 1), (w // 2 + 3, 1, 0), (w // 2 + 4, 1, 0), (-w // 2 - 5, 1, 1), (0, 1, 1), (2, 1, 1), (-2, 1, 1)):
        cv.set(cx + dx, base + dy, (EARTHY if birch else B)[t])


EARTHY = ramp('#2f2426', '#4a3431', '#6d4c3c', '#8f684a', '#b08a63')


def snow_on(cv, seed, p=0.75, deep=2, only=None):
    """Snow on every edge that faces up: deeper toward the middle of a flat stretch, bluish at its foot."""
    tops = [(x, y) for y in range(cv.h) for x in range(cv.w) if cv.opaque(x, y) and not cv.opaque(x, y - 1)]
    for x, y in tops:
        if only and not only(x, y):
            continue
        if hash2(x // 3, y // 3, seed) < p:
            d = deep if hash2(x // 2, y // 2, seed + 1) < 0.6 else max(1, deep - 1)
            for k in range(-1, d):
                if cv.inb(x, y + k) and (k < 0 or cv.opaque(x, y + k)):
                    cv.set(x, y + k, SNOW[4 if k < 1 else 3 if k < d - 1 else 2])


# ------------------------------------------------------------------ street trees: 32 x 44 units, ground at row 38
TREES = {
    # name: species, dab, trunk width, clumps back to front (art pixels in a 64 x 88 frame), light centre
    'tree_round': ('plane', 'round', 6, [(32, 14, 11), (15, 22, 10), (49, 22, 10), (32, 30, 15), (11, 34, 9), (53, 34, 9), (22, 44, 9), (42, 45, 9), (22, 17, 9), (42, 16, 9), (20, 31, 9), (45, 32, 9), (32, 23, 10), (31, 40, 9)], (30, 26, 27)),
    'tree_round_b': ('hornbeam', 'small', 5, [(32, 11, 9), (23, 20, 10), (42, 21, 10), (18, 32, 10), (47, 33, 10), (32, 28, 14), (24, 44, 10), (41, 45, 10), (32, 48, 9), (30, 15, 8), (26, 30, 9), (40, 34, 9), (31, 40, 9)], (30, 25, 26)),
    'tree_round_c': ('maple', 'star', 6, [(32, 17, 12), (13, 28, 10), (51, 27, 10), (22, 16, 9), (44, 17, 9), (32, 32, 15), (9, 39, 7), (55, 38, 7), (18, 42, 9), (47, 43, 9), (33, 46, 9), (20, 29, 9), (43, 30, 9), (31, 24, 10)], (30, 27, 28)),
    'tree_round_d': ('cherry', 'round', 5, [(17, 25, 11), (47, 23, 11), (32, 18, 11), (10, 35, 8), (54, 34, 8), (32, 32, 12), (21, 38, 9), (44, 39, 9), (24, 22, 9), (40, 27, 9), (33, 41, 7)], (30, 26, 27)),
    'tree_round_e': ('birch', 'small', 4, [(33, 9, 7), (27, 18, 8), (39, 19, 8), (22, 29, 8), (43, 31, 8), (33, 26, 10), (20, 41, 7), (45, 43, 7), (30, 38, 9), (38, 48, 7), (26, 50, 6)], (31, 24, 27)),
}
BRANCHES = [(32, 58, 17, 40, 4, 2), (32, 54, 47, 36, 4, 2), (32, 50, 26, 26, 3, 1), (32, 48, 39, 22, 2, 1), (17, 40, 10, 30, 2, 1), (17, 40, 19, 24, 2, 1), (47, 36, 54, 27, 2, 1), (47, 36, 45, 20, 2, 1),
            (26, 26, 21, 14, 1, 1), (26, 26, 30, 11, 1, 1), (39, 22, 36, 9, 1, 1), (39, 22, 45, 12, 1, 1), (10, 30, 6, 22, 1, 1), (10, 30, 13, 19, 1, 1), (54, 27, 58, 19, 1, 1), (54, 27, 52, 15, 1, 1), (19, 24, 16, 14, 1, 1), (45, 20, 49, 9, 1, 1)]


def tree(name, season):
    sp, dab, tw, clumps, glob = TREES[name]
    cv = Art(32, 44)
    B = BARK[sp]
    seed = sum(ord(c) for c in name) * 3
    r = Rng(seed + 5)
    top = 40 if season != 'winter' else 48
    trunk(cv, 32, top, 75, tw, B, sp == 'birch')
    if season == 'winter':
        sx = {'birch': 0.72, 'hornbeam': 0.84}.get(sp, 1)
        for (x0, y0, x1, y1, a, b) in BRANCHES:
            j = lambda k: (r.next() - 0.5) * k
            limb(cv, 32 + (x0 - 32) * sx, y0, 32 + (x1 - 32) * sx + j(3), y1 + j(4), a, b, B)
            for _ in range(3):                          # twigs
                f = 0.4 + r.next() * 0.6
                px, py = 32 + (x0 + (x1 - x0) * f - 32) * sx, y0 + (y1 - y0) * f
                limb(cv, px, py, px + j(11), py - 3 - r.next() * 5, 1, 1, B)
        rim(cv, 0.45, 0.45)
        snow_on(cv, seed, 0.62, 2, only=lambda x, y: y < 70)
    else:
        limb(cv, 32, 58, 19, 44, 4, 2, B); limb(cv, 32, 56, 45, 42, 4, 2, B)
        crown(cv, clumps, LEAF[sp][season], seed, glob, dab, 3 if dab != 'small' else 2.6, holes=0.05 if season != 'fall' else 0.12)
        if season == 'summer' and sp == 'cherry':       # a few cherries
            for (x, y) in ((18, 30), (27, 40), (44, 28), (50, 38), (36, 26), (14, 38)):
                cv.set(x, y, 'r2'); cv.set(x + 1, y, 'r3'); cv.set(x, y + 1, 'r1'); cv.set(x + 1, y + 1, 'r2')
        rim(cv)
    gshadow(cv, 32, 76, 23 if season != 'winter' else 15, 6)
    return cv


def pine(name, season, holiday=False):
    """Boughs hang in tiers. Each tier is a row of drooping sprays, lit on the left, dark beneath the tier above."""
    sp = 'pine' if name == 'tree_pine' else 'fir' if name == 'tree_pine_b' else 'pine'
    R = LEAF[sp][season]
    cv = Art(26, 46)
    seed = {'tree_pine': 3, 'tree_pine_b': 14, 'tree_pine_c': 29}[name]
    r = Rng(seed)
    trunk(cv, 26, 62, 79, 5, BARK['pine'])
    tiers = {'tree_pine': [(4, 20, 9), (12, 34, 14), (23, 49, 19), (36, 69, 24)], 'tree_pine_b': [(2, 14, 6), (8, 25, 10), (17, 37, 14), (27, 50, 18), (39, 70, 22)],
             'tree_pine_c': [(10, 24, 11), (18, 38, 16), (30, 53, 21), (43, 70, 25)]}[name]
    for ti, (t, b, hw) in reversed(list(enumerate(tiers))):
        for y in range(t, b + 1):
            f = (y - t) / (b - t)
            w = 1 + f ** 0.8 * (hw - 1)
            for x in range(int(26 - w), int(26 + w) + 1):
                rel = (x + 0.5 - 26) / max(w, 1)
                cv.set(x, y, R[max(0, tone(-0.6 * rel - 0.7 * f + 0.12) - 1)])
        rows = int((b - t) / 3)
        for k in range(rows, -1, -1):                   # sprays: short strokes that fan out and droop
            y = t + k * 3 + 2
            f = min(1, (y - t) / (b - t))
            w = 1 + f ** 0.8 * (hw - 1)
            x = -w
            while x <= w:
                rel = x / max(1, w)
                v = -0.55 * rel - 0.45 * f + 0.4 + (r.next() - 0.5) * 0.35
                q = tone(v)
                d = -1 if rel < 0 else 1
                L = 4 + int(r.next() * 3)
                for i in range(L):
                    X, Y = int(26 + x + d * i * 0.55), int(y + i * 0.75)
                    cv.set(X, Y, R[max(0, q - (1 if i > L - 2 else 0))])
                    if i < L - 1:
                        cv.set(X + 1, Y, R[max(0, q - 1)])
                x += 3 + r.next()
    # the shade each tier throws on the one below
    for (t, b, hw) in tiers[:-1]:
        for x in range(int(26 - hw), int(26 + hw) + 1):
            for yy in range(b + 3, b + 6):
                p = cv.get(x, yy)
                if p[3] == 255 and p[:3] in R:
                    cv.set(x, yy, R[max(0, R.index(p[:3]) - (2 if yy < b + 5 else 1))])
    top = tiers[0][0]
    for i in range(3):
        cv.set(26, top - i, R[4 if i < 2 else 5])
    rim(cv)
    if season == 'winter':
        for (t, b, hw) in tiers:                        # snow lies along the top of every tier
            for k in range(0, int(hw * 1.7)):
                f = r.next()
                y = int(t + (b - t) * (0.15 + 0.75 * f))
                w = 1 + ((y - t) / (b - t)) ** 0.8 * (hw - 1)
                x = int(26 - w * 0.98 + r.next() * w * 1.75)
                for i in range(3 + int(r.next() * 4)):
                    yy = y + abs(int((x + i - 26) * 0.12))
                    if cv.opaque(x + i, yy):
                        cv.set(x + i, yy, SNOW[4])
                        if cv.opaque(x + i, yy + 1):
                            cv.set(x + i, yy + 1, SNOW[2])
        snow_on(cv, seed, 0.6, 2, only=lambda x, y: y < 72)
    if holiday:
        cols = ['r3', 'y2', 'u3', 'k1', 't2']
        for (t, b, hw) in tiers:                        # strings of lights that dip in the middle
            for k in range(-int(hw * 0.8), int(hw * 0.8) + 1):
                y = int(b - 5 - 4 * math.cos(k / hw * 1.4))
                if cv.opaque(26 + k, y):
                    if k % 5 == 0:
                        c = cols[(k // 5 + t) % 5]
                        cv.set(26 + k, y, c); cv.set(26 + k, y + 1, c); cv.set(26 + k + 1, y, 'white')
                    elif k % 5 != 1:
                        cv.set(26 + k, y, R[0])
        for (dx, dy, c) in ((0, -4, 'y3'), (0, -3, 'y2'), (-1, -3, 'y2'), (1, -3, 'y2'), (-2, -2, 'y2'), (2, -2, 'y2'), (0, -2, 'white'), (-1, -2, 'y3'), (1, -2, 'y1'), (0, -1, 'y2'), (-1, -1, 'y2'), (1, -1, 'y1'), (-1, 0, 'y1'), (1, 0, 'y1')):
            cv.set(26 + dx, max(0, top + dy), c)
    gshadow(cv, 26, 80, 19, 5)
    return cv


# ------------------------------------------------------------------ low planting
PETALS = {'spring': [('r3', 'r2', 'y2'), ('k1', 'k0', 'y3'), ('white', 's5', 'y2'), ('y2', 'y1', 'y0'), ('p1', 'p0', 'k1')], 'summer': [('r3', 'r2', 'y2'), ('white', 's5', 'y2'), ('y2', 'y1', 'w3'), ('p1', 'p0', 'k1'), ('k1', 'k0', 'white')],
          'fall': [('y1', 'y0', 'w2'), ('r2', 'r1', 'y2'), ('y2', 'y1', 'w3')], 'winter': []}


def bloom(cv, x, y, p, kind=0):
    a, b, c = p
    if kind == 0:                                       # a daisy from above
        for dx, dy, q in ((1, 0, a), (0, 1, a), (2, 1, b), (1, 2, b), (1, 1, c)):
            cv.set(x + dx, y + dy, q)
    elif kind == 1:                                     # a full round head
        for dx, dy, q in ((1, 0, a), (2, 0, a), (0, 1, a), (1, 1, c), (2, 1, a), (3, 1, b), (0, 2, b), (1, 2, a), (2, 2, b), (3, 2, b), (1, 3, b), (2, 3, b)):
            cv.set(x + dx, y + dy, q)
    else:                                               # a spire
        for dx, dy, q in ((1, 0, a), (1, 1, a), (0, 2, a), (1, 2, b), (2, 2, a), (0, 3, b), (1, 3, a), (2, 3, b), (1, 4, b), (1, 5, 'g2')):
            cv.set(x + dx, y + dy, q)


def bush(season, name='bush'):
    cv = Art(22, 17)
    R = LEAF['box'][season]
    clumps = [(13, 17, 8), (31, 17, 8), (22, 12, 9), (9, 23, 6), (35, 23, 6), (22, 21, 10), (15, 23, 6), (29, 24, 6)]
    crown(cv, clumps, R, 41, (20, 15, 19), 'small', 2.5, holes=0.04, cut=29)
    r = Rng(8)
    if season == 'spring' or season == 'summer':
        for i, (x, y) in enumerate(((10, 14), (18, 8), (27, 12), (33, 19), (22, 18), (13, 22), (28, 23), (6, 22))):
            bloom(cv, x, y, PETALS[season][1 if season == 'spring' else 1 + i % 2], 0)
    if season == 'fall':
        for _ in range(12):
            x, y = 6 + int(r.next() * 32), 8 + int(r.next() * 18)
            if cv.opaque(x, y):
                cv.set(x, y, 'r2'); cv.set(x + 1, y, 'r3')
    rim(cv)
    if season == 'winter':
        snow_on(cv, 5, 0.85, 4)
        for (x, y) in ((14, 20), (26, 19), (31, 23), (19, 24)):
            cv.set(x, y, 'r2'); cv.set(x + 1, y, 'r3')
    gshadow(cv, 22, 30, 17, 3.4)
    return cv


def _plants(cv, x0, x1, y, season, seed, rows=3, tall=9):
    """A thick strip of flowers and leaves standing on row y (art pixels), back rows first."""
    r = Rng(seed)
    G = LEAF['box'][season]
    pets = PETALS[season]
    for row in range(rows):
        by = y - (rows - 1 - row) * 3
        x = x0
        while x < x1:
            h = int(tall * (0.65 + r.next() * 0.5)) - row
            for i in range(h):                          # stems and blades
                lean = int((i / h) ** 2 * (r.next() * 3 - 1.5))
                cv.set(int(x) + lean, by - i, G[min(5, 1 + int(3.6 * i / h))])
                if i < h * 0.7:
                    cv.set(int(x) + lean + 1, by - i, G[min(4, 1 + int(2.6 * i / h))])
                    if i % 2 == 0:
                        cv.set(int(x) + lean - 1, by - i, G[2])
            x += 1.7 + r.next() * 1.2
        if pets:
            x = x0 + r.next() * 3
            while x < x1 - 3:
                bloom(cv, int(x), by - int(tall * (0.7 + r.next() * 0.45)) - 1, pets[int((x / 9 + row * 2 + seed) % len(pets))], (seed + row) % 3)
                x += 4 + r.next() * 3


def flower_bed(season):
    """32 x 18 units: a low timber-edged bed."""
    cv = Art(32, 18)
    W = ramp('#3a2329', '#5c3830', '#874f3a', '#b37548', '#dba36a')
    for y in range(17, 31):                             # soil
        for x in range(4, 60):
            cv.set(x, y, 'e1' if hash2(x // 2, y, 3) < 0.6 else 'e0' if hash2(x, y, 4) < 0.5 else 'e2')
    for x in range(3, 61):                              # back board
        cv.set(x, 15, W[3]); cv.set(x, 16, W[2])
    _plants(cv, 6, 57, 26, season, 13, 4, 11)
    for x in range(2, 62):                              # front board, with its lit top edge and grain
        for y in range(27, 33):
            t = 4 if y == 27 else 3 if y == 28 else 1 if y == 32 else 2
            if 28 < y < 32 and hash2(x // 6, y, 9) < 0.3:
                t = max(1, t - 1)
            cv.set(x, y, W[t])
    for x in (2, 3, 30, 31, 32, 33, 60, 61):            # posts
        for y in range(25, 34):
            cv.set(x, y, W[4] if y == 25 else W[3] if x % 2 == 0 else W[1])
    rim(cv, 0.6, 0.45)
    if season == 'winter':
        snow_on(cv, 11, 0.9, 3)
    cv.shadow(33, 33, 30, 2.6, 60)
    return cv


def planter(season):
    """20 x 18 units: a square terracotta tub, thick with flowers."""
    cv = Art(20, 18)
    Q = ramp('#5a2530', '#7d3b2b', '#a85a3c', '#c97f56', '#e3a67c')
    _plants(cv, 6, 34, 20, season, 5, 4, 10)
    for y in range(17, 33):
        inset = 2 if y < 21 else 4 + (y - 21) // 5
        for x in range(inset, 40 - inset):
            f = (x - inset) / (39 - 2 * inset)
            t = 4 if y == 17 else 3 if f < 0.2 else 2 if f < 0.72 else 1
            if y == 20:
                t = max(0, t - 1)
            if y in (25, 26) and (x // 3) % 2 == 0:
                t = min(4, t + 1)
            cv.set(x, y, Q[t])
    for x in range(5, 35, 4):                           # leaves over the rim
        if season != 'winter':
            for k in range(2 + x % 3):
                cv.set(x + k % 2, 17 + k, LEAF['box'][season][3 - k % 2])
    rim(cv, 0.6, 0.45)
    if season == 'winter':
        snow_on(cv, 21, 0.9, 3)
    cv.shadow(22, 32.5, 17, 2.8, 64)
    return cv


def wild(kind, season):
    """16 x 16 units: a clump of something that grows by itself on lawns, banks and under the trees. No footprint: you
    walk through it. All of it bends in the wind (world/wind.js)."""
    cv = Art(16, 16)
    r = Rng(sum(map(ord, kind)) + 7)
    G = {'summer': ramp('#256043', '#3a7a40', '#5c9c48', '#8cc05a', '#c4de7c', '#e6f2a8'), 'spring': ramp('#2f7048', '#4a9148', '#74b554', '#a8d368', '#dcf096', '#f4fbc4'),
         'fall': ramp('#5a4a2c', '#806a34', '#a88f45', '#cdb35e', '#ecd68c', '#fff0b8'), 'winter': ramp('#5b6f74', '#8098a0', '#a8bcc4', '#ccdbe2', '#eaf2f7', '#ffffff')}[season]

    def blade(x, h, lean, t, w=1):
        for i in range(h):
            k = i / h
            X = int(round(x + lean * k * k))
            for j in range(w if k < 0.6 else 1):
                cv.set(X + j, 29 - i, G[min(5, max(0, t + (1 if k > 0.55 else 0) - (1 if k < 0.2 else 0) - j))])

    if kind == 'grass':
        for i in range(20):
            x = 5 + r.next() * 22
            blade(x, int(9 + r.next() * 12), (x - 16) * 0.35 + r.next() * 4 - 2, 1 + int(r.next() * 3))
    elif kind == 'fern':
        R = LEAF['maple'][season] if season != 'winter' else G
        for k in range(9):
            a = -2.9 + k * 0.33
            L = 12 + r.next() * 4
            for i in range(int(L * 2)):
                f = i / (L * 2)
                x, y = 16 + math.cos(a) * L * f, 27 + math.sin(a) * L * f + f * f * 7
                cv.set(int(x), int(y), R[4 if math.cos(a) < 0.2 else 3])
                w = int(3.4 * math.sin(min(1, f + 0.15) * math.pi))
                if i % 2 == 0:
                    for d in range(1, w + 1):
                        cv.set(int(x - math.sin(a) * d), int(y + math.cos(a) * d), R[3 if math.cos(a) < 0.2 else 2])
                        cv.set(int(x + math.sin(a) * d), int(y - math.cos(a) * d), R[2 if math.cos(a) < 0.2 else 1])
    elif kind == 'reed':
        for i in range(13):
            x = 6 + r.next() * 20
            blade(x, int(13 + r.next() * 11), r.next() * 5 - 2, 1 + int(r.next() * 2))
        for i in range(4):
            x, h = 8 + i * 5 + int(r.next() * 2), int(20 + r.next() * 6)
            for y in range(29 - h, 29):
                cv.set(x, y, G[2])
            for y in range(29 - h, 36 - h):
                cv.set(x, y, 'e3'); cv.set(x + 1, y, 'e2')
            cv.set(x, 28 - h, G[3])
    else:                                               # flowers: three kinds, each its own colours
        for i in range(13):
            x = 5 + r.next() * 22
            blade(x, int(6 + r.next() * 8), r.next() * 4 - 2, 1 + int(r.next() * 2))
        pets = {'summer': {'flowers': [('white', 's5', 'y2')], 'flowers_b': [('r3', 'r2', 'e0'), ('y2', 'y1', 'w2')], 'flowers_c': [('p1', 'p0', 'k1'), ('u3', 'u2', 'white')]},
                'spring': {'flowers': [('y2', 'y1', 'y0'), ('white', 's5', 'y2')], 'flowers_b': [('k1', 'k0', 'y3'), ('r3', 'r2', 'y2')], 'flowers_c': [('u3', 'u2', 'y3'), ('p1', 'p0', 'white')]},
                'fall': {'flowers': [('y1', 'y0', 'w1')], 'flowers_b': [('r3', 'r2', 'w1')], 'flowers_c': [('p1', 'p0', 'y2')]}, 'winter': {}}[season].get(kind, [])
        if pets:
            for i in range(9):
                x, y = 4 + int(r.next() * 21), 11 + int(r.next() * 13)
                for k in range(y + 3, 28):
                    cv.set(x + 1, k, G[2])
                bloom(cv, x, y, pets[i % len(pets)], 2 if kind == 'flowers_c' else 1 if kind == 'flowers_b' else 0)
        elif season == 'winter':
            for i in range(5):
                x, y = 6 + int(r.next() * 19), 14 + int(r.next() * 8)
                cv.set(x, y, 'e3'); cv.set(x + 1, y, 'white'); cv.set(x, y - 1, 'white')
    cv.shadow(17, 29, 9, 1.8, 46)
    return cv


def plant_pot():
    """16 x 24 units: a big-leaved plant in a glazed pot (indoors and at doors, so no seasons)."""
    cv = Art(16, 24)
    R = LEAF['maple']['summer']
    for ang, L in ((-2.6, 13), (-0.5, 13), (-2.2, 18), (-0.95, 18), (-1.57, 22), (-1.85, 20), (-1.25, 20), (-2.95, 9), (-0.2, 9)):
        ex, ey = 16 + math.cos(ang) * L, 30 + math.sin(ang) * L * 1.15
        for k in range(0, 41):                          # one long leaf: a midrib and two sides
            f = k / 40
            x, y = 16 + (ex - 16) * f, 30 + (ey - 30) * f + (f * f) * 5
            w = math.sin(f * math.pi) * 3.1
            for i in range(-int(round(w)), int(round(w)) + 1):
                nx, ny = -math.sin(ang), math.cos(ang)
                X, Y = int(round(x + nx * i)), int(round(y + ny * i))
                lit = (nx * i * LIGHT[0] + ny * i * LIGHT[1])
                cv.set(X, Y, R[5 if i == 0 and f > 0.3 else 4 if lit > 0.5 else 3 if lit > -0.5 else 2])
    S_ = ramp('#26405e', '#345b7e', '#4a7da3', '#73a7c4', '#b8dce6')
    for y in range(30, 45):
        ins = 6 if y < 33 else 7 + (y - 33) // 4
        for x in range(ins, 32 - ins):
            f = (x - ins) / (31 - 2 * ins)
            t = 4 if f < 0.12 or y == 30 else 3 if f < 0.32 else 2 if f < 0.72 else 1
            if y == 33:
                t = max(0, t - 1)
            cv.set(x, y, S_[t])
    rim(cv, 0.6, 0.4)
    cv.shadow(17, 45, 11, 2.4, 64)
    return cv


def build(add, foot):
    """add(name, cv, anchor, collide): the anchor's row is in units, so foot() is worked out from the unit height."""
    def a(name, make, row, h, collide, seasons=('summer', 'spring', 'fall', 'winter'), holiday=False):
        for s in seasons:
            add(name if s == 'summer' else f'{name}@{s}', make(s), (0.5, (row + 1) / h), collide)
        if holiday:
            add(f'{name}@winter_holiday', holiday('winter'), (0.5, (row + 1) / h), collide)

    for n in TREES:
        a(n, lambda s, n=n: tree(n, s), 38, 44, {'x': 12, 'y': 35, 'w': 8, 'h': 5})
    for n in ('tree_pine', 'tree_pine_b', 'tree_pine_c'):
        a(n, lambda s, n=n: pine(n, s), 40, 46, {'x': 10, 'y': 37, 'w': 7, 'h': 4}, holiday=lambda s, n=n: pine(n, s, True))
    a('bush', bush, 15, 17, {'x': 3, 'y': 10, 'w': 16, 'h': 6})
    a('flower_bed', flower_bed, 15, 18, {'x': 1, 'y': 8, 'w': 30, 'h': 8})
    a('planter', planter, 16, 18, {'x': 1, 'y': 9, 'w': 18, 'h': 7})
    for k in ('grass', 'fern', 'reed', 'flowers', 'flowers_b', 'flowers_c'):
        a('wild_' + k, lambda s, k=k: wild(k, s), 14, 16, None)
    add('plant_pot', plant_pot(), (0.5, 22 / 24), {'x': 3, 'y': 16, 'w': 10, 'h': 6})


if __name__ == '__main__':                              # a contact sheet: python3 tools/art/flora.py OUT.png
    import sys
    from PIL import Image
    rows = {}
    build(lambda n, cv, an, co, *r: rows.setdefault(n.split('@')[0], []).append(cv), None)

    K = 3
    W = max(sum(c.w + 6 for c in cs) for cs in rows.values()) * K
    im = Image.new('RGBA', (W * 2, sum(max(c.h for c in cs) + 6 for cs in rows.values()) * K // 2 + 260), (107, 171, 78, 255))
    y, x0 = 0, 0
    for cs in rows.values():
        h = max(c.h for c in cs) + 6
        if y + h * K > im.height:
            y, x0 = 0, x0 + W
        x = x0
        for c in cs:
            im.alpha_composite(c.scaled(K), (x, y)); x += (c.w + 6) * K
        y += h * K
    im.save(sys.argv[1])
