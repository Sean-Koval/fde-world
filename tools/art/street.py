"""What makes a street look used, at two art pixels per unit: more kinds of shrub, low borders for the planting strips,
benches and cafe tables with small differences, stalls, tubs, crates, things on the lawns, and small animals.

Shrubs, benches and tables here are drawn in place of the plain ones (world/trees.js picks by place), so they share the
plain one's size, anchor and base. The rest are placed by world/streetset.js, whose size table must match build() below.
"""
import math
from pix import Art, Rng, hash2, hex2rgb
from flora import ramp, rim, snow_on, bloom, crown, gshadow, PETALS, LEAF, SEASONS, SNOW
from furniture import OAK, IRON, BRASS, RED, CREAM, PARKG, GRAN, LIME, WATER, box, tube, line, ring, ellipse, slat, bench, bench_n
from transit import cafe_table, CARD

H = lambda c: tuple(hex2rgb(c))
TEAK = ramp('#3d3a40', '#605a5c', '#857c78', '#aca197', '#cfc5b6', '#ece5d6')
GREENP = ramp('#12332c', '#1d4d40', '#2b6d57', '#3f8f70', '#6db792', '#b4e0c0')
NAVY = ramp('#1a2442', '#263a66', '#38588f', '#5a83bd', '#a0c4e6', '#d8ebf8')
TERRA = ramp('#5a2530', '#7d3b2b', '#a85a3c', '#c97f56', '#e3a67c')
ROCK = ramp('#3e4154', '#5a5f76', '#7d8398', '#a3a9b8', '#cbd0d8', '#eef0f2')
MOSS = ramp('#2c5a3a', '#43813f', '#6aa84f', '#a6cf62')
GLAZE = ramp('#26405e', '#345b7e', '#4a7da3', '#73a7c4', '#b8dce6')


def recolor(cv, a, b):
    """The same drawing with ramp a's tones swapped for ramp b's (matched by place in the ramp)."""
    m = {tuple(p): q for p, q in zip(a, b)}
    for y in range(cv.h):
        for x in range(cv.w):
            p = cv.px[x, y]
            if p[3] == 255 and p[:3] in m:
                cv.set(x, y, m[p[:3]])
    return cv


# ------------------------------------------------------------------ shrubs: 22 x 17 units like flora.bush
HYD = {'summer': [ramp('#3f5fae', '#6d93d8', '#a9c8f2', '#e4f1ff'), ramp('#a24f86', '#d583b0', '#f3b6d2', '#ffe6f1')], 'spring': [ramp('#5c8a50', '#93bd6a', '#c8e08e', '#f0f8c0')],
       'fall': [ramp('#8a4a62', '#b57283', '#d6a19c', '#f0cfb8')], 'winter': [ramp('#7a5e4c', '#a08668', '#c6ad88', '#e2d2b0')]}


def hydrangea(season):
    cv = Art(22, 17)
    crown(cv, [(12, 18, 8), (32, 18, 8), (22, 13, 9), (9, 24, 6), (35, 24, 6), (22, 22, 10)], LEAF['maple' if season not in ('winter', 'fall') else 'box'][season], 23, (20, 15, 19), 'round', 3, holes=0.04, cut=29)
    r = Rng(31)
    for i, (x, y, q) in enumerate(((22, 7, 4.2), (13, 12, 4.4), (31, 12, 4.2), (22, 16, 4.6), (8, 20, 3.8), (36, 20, 3.8), (15, 23, 4), (29, 23, 4.2))):
        P = HYD[season][(i // 3) % len(HYD[season])]
        for yy in range(int(y - q) - 1, int(y + q) + 2):   # a round head of many small flowers
            for xx in range(int(x - q) - 1, int(x + q) + 2):
                d = math.hypot(xx + 0.5 - x, yy + 0.5 - y)
                if d < q:
                    v = -0.62 * (xx - x) / q - 0.78 * (yy - y) / q + (hash2(xx // 2, yy // 2, 5) - 0.5) * 0.7
                    cv.set(xx, yy, P[3 if v > 0.55 else 2 if v > 0.0 else 1 if v > -0.6 else 0])
    rim(cv)
    if season == 'winter':
        snow_on(cv, 6, 0.85, 4)
    gshadow(cv, 22, 30, 17, 3.4)
    return cv


def lavender(season):
    """A mound of upright spikes: lavender in summer, grey-green stems the rest of the year."""
    cv = Art(22, 17)
    G = {'summer': ramp('#2f5a4a', '#4a7a5a', '#6f9c6c', '#a0c088'), 'spring': ramp('#357050', '#56935a', '#82b86a', '#bcdc92'), 'fall': ramp('#4c5a48', '#6e7d5c', '#97a274', '#c4c894'), 'winter': ramp('#48585c', '#697a7c', '#92a2a0', '#c0ccc8')}[season]
    V = {'summer': ramp('#4a3480', '#7350b0', '#a07fd6', '#d9c4f6'), 'spring': ramp('#5c6aa0', '#8595c4', '#b0bfe0', '#dfe8f8'), 'fall': ramp('#6a5468', '#8f7584', '#b59aa0', '#d8c4c0'), 'winter': ramp('#6e6058', '#93857a', '#b8aca0', '#dcd4c8')}[season]
    r = Rng(9)
    for row in range(5):
        n = 13 - abs(row - 2) * 2
        for k in range(n):
            f = (k + 0.5) / n * 2 - 1
            x0, y0 = 22 + f * (11 + row * 1.2), 22 + row * 1.7
            lean, L = f * (7 + r.next() * 3), 13 + r.next() * 5 - abs(f) * 4
            for i in range(int(L)):
                t = i / L
                x, y = int(round(x0 + lean * t * t)), int(round(y0 - i))
                if t > 0.5:
                    q = 3 if t > 0.86 else 2 if (i + k) % 2 else 1
                    cv.set(x, y, V[q]); cv.set(x + 1, y, V[max(0, q - 1)])
                else:
                    cv.set(x, y, G[2 if f < 0.2 else 1])
                    if t < 0.3:
                        cv.set(x + 1, y, G[1 if f < 0.3 else 0])
    rim(cv, 0.45, 0.3)
    if season == 'winter':
        snow_on(cv, 16, 0.6, 2)
    gshadow(cv, 22, 30, 16, 3.2)
    return cv


def berry(season):
    """A looser, golden-leaved shrub with red berries from fall on."""
    cv = Art(22, 17)
    R = {'summer': ramp('#2f4a2c', '#4c6f33', '#7c9a3c', '#afc24e', '#dfe27a', '#f8f6b8'), 'spring': ramp('#3a6034', '#5c8a3c', '#8fb748', '#c2da5e', '#eaf08e', '#fdfcc8'),
         'fall': ramp('#5a1f2a', '#8c2f30', '#bd4a34', '#e2743c', '#f6a54e', '#ffd68a'), 'winter': ramp('#1c3f36', '#2b5a44', '#3f7852', '#619764', '#94bb86', '#cfe0b8')}[season]
    crown(cv, [(15, 12, 7), (29, 11, 7), (10, 21, 7), (34, 20, 7), (22, 17, 10), (18, 24, 6), (28, 24, 6)], R, 57, (20, 15, 19), 'small', 2.4, holes=0.09, cut=29)
    for (x, y) in ((12, 10), (28, 7), (22, 13), (33, 17), (8, 20), (17, 20), (27, 21), (36, 23), (13, 26), (22, 25)):
        if season in ('fall', 'winter'):
            for dx, dy, q in ((0, 0, 3), (1, 0, 2), (0, 1, 2), (1, 1, 1), (2, 2, 3), (3, 2, 1)):
                cv.set(x + dx, y + dy, RED[q])
        elif season == 'spring':
            bloom(cv, x, y, ('white', 's5', 'y2'), 0)
    rim(cv)
    if season == 'winter':
        snow_on(cv, 26, 0.8, 3)
    gshadow(cv, 22, 30, 16, 3.2)
    return cv


# ------------------------------------------------------------------ low borders for the planting strips: 16 x 10 units
BORDER = {'a': {'spring': [('r3', 'r2', 'y3'), ('y2', 'y1', 'y3')], 'summer': [('k1', 'k0', 'white'), ('white', 's5', 'y2')], 'fall': [('y1', 'y0', 'w2'), ('r3', 'r2', 'w1')]},
          'b': {'spring': [('u4', 'u3', 'y2'), ('white', 's5', 'y2')], 'summer': [('y2', 'y1', 'w2'), ('r3', 'r2', 'y2')], 'fall': [('p1', 'p0', 'y2'), ('k1', 'k0', 'y2')]},
          'c': {'spring': [('p1', 'p0', 'y2'), ('k1', 'k0', 'y3')], 'summer': [('p1', 'p0', 'k1'), ('u4', 'u3', 'white')], 'fall': [('r3', 'r2', 'y2'), ('y2', 'y1', 'w3')]}}


def border(kind, season):
    """A cushion of leaves with flowers sitting in it, thick enough that two side by side hide the lawn."""
    cv = Art(16, 10)
    r = Rng(ord(kind) * 5)
    G = LEAF[{'a': 'box', 'b': 'plane', 'c': 'maple'}[kind] if season in ('summer', 'spring') else 'box'][season]
    for k in range(46):
        x, y = 3 + r.next() * 25, 7 + r.next() * 10
        if ((x - 16) / 13) ** 2 + ((y - 13) / 6.5) ** 2 > 1:
            continue
        t = 1 + int((17 - y) / 10 * 2.2 + r.next() * 1.4 + (0.5 if x < 14 else 0))
        for dx, dy, q in ((0, 0, 1), (1, 0, 0), (0, 1, 0), (1, 1, -1), (2, 1, -1)):
            cv.set(int(x) + dx, int(y) + dy, G[max(0, min(5, t + q))])
    pets = BORDER[kind].get(season)
    if pets:
        for i, (x, y) in enumerate(((4, 9), (9, 5), (14, 9), (19, 4), (24, 8), (8, 12), (18, 12), (13, 3), (23, 12))):
            bloom(cv, x + int(r.next() * 2), y + int(r.next() * 2), pets[(i * 5 // 3) % 2], 1 if kind == 'b' and i % 2 else 0)
    rim(cv, 0.42, 0.22)
    if season == 'winter':
        snow_on(cv, ord(kind), 0.75, 2)
    cv.shadow(16, 17.4, 12, 1.8, 50)
    return cv


# ------------------------------------------------------------------ benches and tables with small differences
def paper_cup(cv, x, y):
    """A folded newspaper and a paper cup, left on the seat."""
    for yy in range(4):
        for xx in range(9):
            cv.set(x + xx + (yy < 2), y + yy, CREAM[4 if yy == 0 else 3 if (xx + yy * 2) % 4 else 1])
    for xx in range(9):
        cv.set(x + xx, y + 4, CREAM[0])
    for yy in range(6):
        for xx in range(4):
            cv.set(x + 12 + xx, y - 3 + yy, (RED if 1 < yy < 4 else CREAM)[4 if yy == 0 else 3 if xx < 2 else 2])


def satchel(cv, x, y):
    for yy in range(9):
        for xx in range(12):
            if (yy, xx) in ((0, 0), (0, 11)):
                continue
            cv.set(x + xx, y + yy, NAVY[4 if yy == 0 else 3 if xx < 3 else 2 if yy < 5 else 1])
    for xx in range(1, 11):
        cv.set(x + xx, y + 5, NAVY[0])
    cv.set(x + 5, y + 5, BRASS[3]); cv.set(x + 6, y + 5, BRASS[2])
    for xx, yy in ((2, -1), (3, -2), (4, -3), (5, -3), (6, -3), (7, -3), (8, -2), (9, -1)):
        cv.set(x + xx, y + yy, NAVY[1])


def bench_b():
    cv = recolor(bench(), OAK, TEAK); paper_cup(cv, 38, 19); return cv


def bench_c():
    cv = recolor(bench(), OAK, GREENP); satchel(cv, 10, 13); return cv


def table_b():                                               # a red checked cloth, red chairs
    cv = recolor(cafe_table(), PARKG, RED)
    return cloth(cv, lambda x, y: CREAM[4] if (x // 3 + y // 2) % 2 else RED[2 if x < 26 else 1])


def table_c():                                               # a blue cloth, a jug and two glasses, blue chairs
    cv = recolor(cafe_table(), PARKG, NAVY)
    return cloth(cv, lambda x, y: NAVY[4 if x + y < 26 else 3 if x < 32 else 2] if (x + y) % 6 else CREAM[4], True)


def cloth(cv, f, jug=False):
    for y in range(8, 21):
        for x in range(10, 38):
            d = ((x + 0.5 - 24) / 13) ** 2 + ((y + 0.5 - 12) / 4.4) ** 2
            hang = y > 12 and abs(x - 23.5) < 13 and y < 12 + 4.4 * math.sqrt(max(0, 1 - ((x - 23.5) / 13) ** 2)) + 3 + (x // 3) % 2
            if d <= 1 or hang:
                c = f(x, y)
                cv.set(x, y, tuple(int(q * 0.8) for q in c[:3]) if d > 1 else c)
    if jug:
        for y in range(3, 11):
            for x in range(21, 26):
                cv.set(x, y, GLAZE[4 if x == 21 or y == 3 else 3 if x < 24 else 2])
        cv.set(26, 5, GLAZE[3]); cv.set(27, 6, GLAZE[3]); cv.set(26, 8, GLAZE[2])
        for x0 in (15, 30):
            for y in range(8, 12):
                cv.set(x0, y, 'white'); cv.set(x0 + 1, y, 'u4'); cv.set(x0 + 2, y, 'u3')
    else:
        for x0, c in ((14, 'y2'), (29, 'k0')):               # two plates and a posy
            for x in range(x0, x0 + 6):
                cv.set(x, 11, CREAM[4]); cv.set(x, 12, CREAM[1 if x in (x0, x0 + 5) else 3])
            cv.set(x0 + 2, 10, c); cv.set(x0 + 3, 10, 'g3'); cv.set(x0 + 2, 11, 'w3')
        for (x, y, c) in ((23, 9, 'u3'), (24, 9, 'u2'), (23, 8, 'u4'), (24, 8, 'u3'), (22, 6, 'g3'), (25, 6, 'g3'), (23, 7, 'g2'), (24, 7, 'g2'), (22, 5, 'k1'), (23, 5, 'white'), (24, 4, 'y2'), (25, 5, 'k0'), (23, 4, 'k1'), (24, 5, 'y3')):
            cv.set(x, y, c)
    rim(cv, 0.55, 0.38)
    return cv


# ------------------------------------------------------------------ stalls and what stands beside them
def bucket(cv, x, y, w, h, R, pets, seed, tall=7):
    """A pail of cut flowers; y is the pail's top."""
    r = Rng(seed)
    for k in range(int(w * 1.6)):
        xx, hh = x + r.next() * (w - 1), 3 + r.next() * (tall - 2)
        for i in range(int(hh)):
            cv.set(int(xx), int(y - i), ('g2', 'g3', 'g1')[k % 3])
    for k in range(int(w * 0.75)):
        bloom(cv, int(x - 1 + r.next() * (w - 1)), int(y - tall + r.next() * (tall - 3)), pets[k % len(pets)], 1 if k % 3 == 0 else 0)
    for yy in range(h):
        ins = yy // 4
        for xx in range(ins, w - ins):
            f = (xx - ins) / max(1, w - 1 - 2 * ins)
            cv.set(x + xx, y + yy, R[4 if yy == 0 or f < 0.12 else 3 if f < 0.4 else 2 if f < 0.75 else 1])


def awning(cv, x0, x1, y0, h, A, B, stripe=6):
    for y in range(y0, y0 + h):
        k = (y - y0) / h
        a, b = int(x0 + (1 - k) * 3), int(x1 - (1 - k) * 3)
        for x in range(a, b):
            R = A if ((x - x0) // stripe) % 2 == 0 else B
            cv.set(x, y, R[min(len(R) - 1, 3 if k < 0.35 else 2)])
    for x in range(x0, x1):
        R = A if ((x - x0) // stripe) % 2 == 0 else B
        for k in range(2 + (1 if (x - x0) % stripe not in (0, stripe - 1) else 0)):
            cv.set(x, y0 + h + k, R[1 if k else 2])


def flower_barrow(season):
    """34 x 36 units: a hand barrow with a striped awning, three steps of buckets, a spoked wheel."""
    cv = Art(34, 36)
    P = PETALS[season] or [('r3', 'r2', 'y2'), ('white', 's5', 'r2')]
    for x in (7, 59):
        tube(cv, x, 12, 56, 2, OAK, 2)
    awning(cv, 2, 66, 3, 10, RED, CREAM)
    for y in range(16, 30):                                  # in the shade under the awning
        for x in range(10, 58):
            cv.set(x, y, H('#4a3440') if y < 21 else H('#5c4146'))
    B = [GRAN, ramp('#1b4f6a', '#2b7390', '#4797ae', '#86c4cc', '#cfeeea'), BRASS]
    for i in range(5):
        bucket(cv, 11 + i * 9, 29, 8, 7, B[i % 3], [P[i % len(P)]], 40 + i, 8)
    slat(cv, 8, 60, 36, 3, 2, 3)
    for i in range(4):
        bucket(cv, 11 + i * 12, 45, 10, 8, B[(i + 1) % 3], [P[(i + 2) % len(P)], P[i % len(P)]], 60 + i, 8)
    slat(cv, 5, 63, 53, 4, 5, 4)                             # the bed of the barrow
    for y in range(57, 62):
        for x in range(8, 60):
            cv.set(x, y, OAK[2 if y < 60 else 1])
    for x in range(26, 43):                                  # a slate with a chalked flower
        for y in range(56, 64):
            cv.set(x, y, OAK[3] if x in (26, 42) or y in (56, 63) else IRON[1])
    for (x, y) in ((30, 58), (31, 59), (32, 58), (31, 57), (31, 60), (31, 61), (34, 59), (35, 59), (36, 59), (37, 59), (38, 59), (34, 61), (35, 61), (36, 61)):
        cv.set(x, y, CREAM[4])
    for cx in (14, 54):
        for k in range(8):
            a = k * math.pi / 4 + 0.2
            line(cv, cx, 62, cx + math.cos(a) * 5, 62 + math.sin(a) * 5, OAK[3])
        ring(cv, cx, 62, 6, IRON[1], IRON[3], 1.8); cv.set(cx, 62, BRASS[3])
    rim(cv, 0.6, 0.35)
    if season == 'winter':
        snow_on(cv, 8, 0.9, 3, only=lambda x, y: y < 8 or y > 50)
    cv.shadow(37, 69, 30, 2.6, 66)
    return cv


def book_cart():
    """32 x 34 units: second-hand books on a green cart with a flat canvas roof."""
    cv = Art(32, 34)
    for x in (5, 57):
        tube(cv, x, 10, 60, 2, OAK, 2)
    awning(cv, 1, 63, 3, 8, NAVY, CREAM, 8)
    for y in range(14, 46):
        for x in range(8, 56):
            cv.set(x, y, H('#46323c'))
    r = Rng(77)
    C = [RED, WATER, BRASS, PARKG, CREAM, ramp('#3d2456', '#5f3c86', '#8a62b4', '#bb98dc', '#e6d4f6'), TERRA]
    for y0 in (17, 28, 39):
        x = 9
        while x < 53:
            w, h = 2 + int(r.next() * 3), 6 + int(r.next() * 3)
            R = C[int(r.next() * len(C))]
            if r.next() < 0.14 and x < 45:                   # a pile lying flat
                for k in range(3):
                    Q = C[int(r.next() * len(C))]
                    for xx in range(9):
                        cv.set(x + xx, y0 + 7 - k * 2, Q[2]); cv.set(x + xx, y0 + 6 - k * 2, Q[3 if xx else 4])
                x += 10
                continue
            for yy in range(y0 + 8 - h, y0 + 8):
                for xx in range(w):
                    cv.set(x + xx, yy, R[3 if xx == 0 else 2 if xx < w - 1 or w < 3 else 1])
            if h > 6 and w > 2:
                cv.set(x + 1, y0 + 4, CREAM[4]); cv.set(x + 1, y0 + 5, BRASS[3])
            x += w
        slat(cv, 7, 57, y0 + 8, 3, y0, 3)
    for y in range(50, 60):                                  # painted front with a brass plate
        for x in range(6, 58):
            cv.set(x, y, PARKG[3 if y == 50 or x < 8 else 1 if x > 55 or y > 57 else 2])
    box(cv, 23, 52, 18, 5, BRASS, 2)
    for x in (26, 27, 29, 31, 32, 34, 36, 37):
        cv.set(x, 54, OAK[0])
    for cx in (14, 50):
        ring(cv, cx, 60, 4.6, IRON[1], IRON[3], 1.8); cv.set(cx, 60, BRASS[3])
        line(cv, cx - 3, 60, cx + 3, 60, IRON[2]); line(cv, cx, 57, cx, 63, IRON[2])
    rim(cv, 0.6, 0.35)
    cv.shadow(34, 65, 27, 2.4, 66)
    return cv


def aboard(k):
    """13 x 18 units: a folding chalk board. k: 0 a cup, 1 a sun and an arrow."""
    cv = Art(13, 18)
    for y in range(3, 32):                                   # the back leaf, showing on the right
        cv.set(19 + (y - 3) // 9, y, OAK[1]); cv.set(20 + (y - 3) // 9, y, OAK[0])
    for y in range(2, 33):
        d = (y - 2) // 12
        for x in range(4 - d, 19 + (1 if d else 0)):
            e = x < 6 - d or x > 16 or y < 4 or 26 < y < 29
            if y > 28 and not (x < 6 - d or x > 16):
                continue
            cv.set(x, y, OAK[4 if y == 2 or x == 4 - d else 2 if x > 16 else 3] if e else IRON[1])
    pts = [(7, 12), (8, 12), (9, 12), (10, 12), (11, 12), (12, 12), (7, 13), (12, 13), (13, 13), (7, 14), (12, 14), (14, 14), (7, 15), (12, 15), (13, 15), (8, 16), (9, 16), (10, 16), (11, 16), (8, 9), (9, 8), (8, 7), (11, 9), (12, 8), (11, 7)] if k == 0 else \
          [(9, 9), (10, 9), (11, 9), (9, 10), (11, 10), (9, 11), (10, 11), (11, 11), (10, 6), (10, 7), (7, 8), (13, 8), (6, 10), (14, 10), (7, 12), (13, 12), (7, 16), (8, 16), (9, 16), (10, 16), (11, 16), (12, 16), (11, 15), (11, 17)]
    for (x, y) in pts:
        cv.set(x, y, CREAM[4] if k == 0 else BRASS[4])
    for (y, a, b) in ((20, 7, 14), (23, 7, 12)):
        for x in range(a, b):
            if x % 4 != 1:
                cv.set(x, y, (RED[4], CREAM[3])[y % 2])
    rim(cv, 0.6, 0.35)
    cv.shadow(13, 32.5, 9, 1.8, 62)
    return cv


def tub(kind, season):
    """tub_olive 18 x 34: a small round-headed tree in a square box. tub_ball 14 x 22: a clipped ball in a glazed pot."""
    if kind == 'olive':
        cv = Art(18, 34)
        R = {'summer': ramp('#2c4a3c', '#45684a', '#688a58', '#92ae6c', '#bfd090', '#e8eec4'), 'spring': ramp('#33583f', '#4f7c4c', '#789f5c', '#a6c474', '#d2e49a', '#f4f8d0'),
             'fall': ramp('#3a4a38', '#586848', '#7f8c58', '#a9ae6c', '#d2cf90', '#f0ebc0'), 'winter': ramp('#30484a', '#4a645f', '#6d8779', '#98ad98', '#c2d0bc', '#e8efe2')}[season]
        tube(cv, 17, 26, 50, 3, OAK, 1)
        line(cv, 18, 32, 11, 22, OAK[2], 1); line(cv, 18, 30, 25, 20, OAK[1], 1)
        crown(cv, [(18, 10, 8), (10, 17, 7), (26, 17, 7), (18, 19, 9), (13, 25, 5), (24, 25, 5)], R, 19, (16, 14, 15), 'small', 2.4, holes=0.1)
        if season in ('summer', 'fall'):
            for (x, y) in ((9, 18), (15, 12), (22, 15), (27, 19), (18, 23), (12, 25)):
                cv.set(x, y, 'y1' if season == 'summer' else 'p1'); cv.set(x + 1, y, 'y0' if season == 'summer' else 'p0'); cv.set(x, y - 1, 'y2' if season == 'summer' else 'p1')
        for y in range(48, 64):                              # a painted box with corner posts and knobs
            for x in range(6, 31):
                post = x < 9 or x > 27
                cv.set(x, y, CREAM[4 if y in (48,) or x in (6, 28) else 2 if x > 28 else 3] if post or y in (48, 49, 62, 63) else CREAM[3 if (x - 9) % 5 else 1])
        for x in (7, 29):
            cv.set(x, 46, BRASS[4]); cv.set(x, 47, BRASS[2]); cv.set(x + 1, 47, BRASS[1])
        for x in range(9, 28):
            cv.set(x, 47, 'e1' if x % 3 else 'e2')
        base, w = 64, 14
    else:
        cv = Art(14, 22)
        crown(cv, [(14, 13, 11), (14, 14, 9)], LEAF['box'][season], 71, (13, 12, 12), 'small', 2.2, holes=0.02)
        for y in range(24, 40):
            ins = 5 if y < 27 else 6 + (y - 27) // 4
            for x in range(ins, 28 - ins):
                f = (x - ins) / (27 - 2 * ins)
                q = 4 if f < 0.12 or y == 24 else 3 if f < 0.35 else 2 if f < 0.72 else 1
                cv.set(x, y, GLAZE[max(0, q - (1 if y in (27, 33) else 0))])
        base, w = 40, 10
    rim(cv, 0.55, 0.32)
    if season == 'winter':
        snow_on(cv, 12, 0.8, 3)
    cv.shadow(cv.w / 2 + 2, base, w, 2.2, 64)
    return cv


def crates():
    """26 x 20 units: market crates of oranges, greens and apples, one tipped up at the back."""
    cv = Art(26, 20)

    def crate(x, y, w, h, fruit, seed):
        for yy in range(y - 4, y + 1):
            for xx in range(x + 1, x + w - 1):
                cv.set(xx, yy, OAK[0])
        r = Rng(seed)
        for k in range(w):                                   # round fruit, heaped
            cx, cy = x + 3 + r.next() * (w - 7), y - 3 - r.next() * 3
            for dx, dy, q in ((0, 0, 3), (1, 0, 2), (0, 1, 2), (1, 1, 1), (2, 1, 0), (1, 2, 0), (2, 0, 1)):
                cv.set(int(cx) + dx, int(cy) + dy, fruit[q])
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                gap = (yy - y) % 5 == 4
                post = xx - x in (0, 1, w - 2, w - 1)
                cv.set(xx, yy, OAK[4 if (yy - y) % 5 == 0 else 3 if xx - x < w * 0.6 else 2] if not gap or post else OAK[0])
    crate(25, 10, 24, 20, ramp('#8a4a1e', '#d9762c', '#f39a3c', '#ffc873'), 3)
    crate(4, 14, 22, 18, ramp('#2d5e3e', '#4c8a3a', '#7fb856', '#c4de7c'), 5)
    crate(13, 25, 24, 12, ramp('#6b1f2c', '#a8323a', '#d9524a', '#ffa58e'), 8)
    for y in range(28, 37):                                  # a sack
        for x in range(38, 49):
            d = ((x - 43) / 6) ** 2 + ((y - 33) / 5) ** 2
            if d < 1:
                cv.set(x, y, CARD[4 if x < 41 and y < 32 else 3 if x < 44 else 2])
    for (x, y) in ((41, 27), (42, 26), (43, 27), (44, 26), (45, 27), (42, 28), (43, 28), (44, 28)):
        cv.set(x, y, CARD[3 if x < 44 else 1])
    rim(cv, 0.6, 0.35)
    cv.shadow(28, 37, 22, 2.4, 62)
    return cv


def news_boxes():
    """26 x 20 units: three street boxes for papers, each its own colour, one lid open a crack."""
    cv = Art(26, 20)
    for i, (R, x, h) in enumerate(((RED, 3, 24), (WATER, 19, 26), (BRASS, 35, 23))):
        y0 = 34 - h
        for y in range(y0, 34):
            for xx in range(14):
                q = 4 if y == y0 or xx == 0 else 3 if y < y0 + 4 or xx < 3 else 1 if xx > 11 else 2
                cv.set(x + xx, y, R[q])
        for y in range(y0 + 5, y0 + 15):                     # the window, a paper inside
            for xx in range(2, 12):
                cv.set(x + xx, y, IRON[1] if y in (y0 + 5, y0 + 14) or xx in (2, 11) else CREAM[4 if y == y0 + 7 or (xx + y) % 3 else 2])
        for xx in range(4, 10):
            cv.set(x + xx, y0 + 8, IRON[1]); cv.set(x + xx, y0 + 17, R[0]); cv.set(x + xx, y0 + 18, BRASS[3] if R is not BRASS else IRON[3])
        for xx in (1, 11):
            for y in range(34, 37):
                cv.set(x + xx, y, IRON[2]); cv.set(x + xx + 1, y, IRON[0])
    rim(cv, 0.6, 0.35)
    cv.shadow(28, 37, 23, 2, 62)
    return cv


def moped(R):
    """28 x 22 units: a parked scooter seen from the side, on its stand."""
    cv = Art(28, 22)
    for cx in (12, 44):
        ring(cv, cx, 34, 5.6, IRON[0], IRON[2], 2.6); ring(cv, cx, 34, 3, GRAN[3], GRAN[5], 1.4); cv.set(cx, 34, IRON[1])
    def blob_(f):
        for y in range(4, 38):
            for x in range(2, 54):
                q = f(x + 0.5, y + 0.5)
                if q is not None:
                    cv.set(x, y, R[max(0, min(4, q))])
    blob_(lambda x, y: (3 if y < 24 else 2 if y < 28 else 1) if ((x - 14) / 11) ** 2 + ((y - 27) / 7) ** 2 < 1 and y < 32 else None)    # tail
    blob_(lambda x, y: (2 if y < 31.5 else 0) if 16 < x < 38 and 29 < y < 33 else None)                                              # footboard
    blob_(lambda x, y: (4 if x < 35.8 + (y - 12) * 0.12 else 3 if x < 38 + (y - 12) * 0.16 else 1) if 12 < y < 31 and 34 + (y - 12) * 0.12 < x < 41 + (y - 12) * 0.2 else None)  # leg shield
    blob_(lambda x, y: (3 if y < 28 else 2) if ((x - 44) / 6.5) ** 2 + ((y - 30) / 5) ** 2 < 1 and y < 30.5 else None)               # front guard
    for y in range(17, 21):                                  # seat
        for x in range(5 + (y == 17), 25 - (y == 17)):
            cv.set(x, y, OAK[3 if y == 17 else 2 if y < 20 else 0])
    line(cv, 38, 13, 35, 8, IRON[3], 2); line(cv, 30, 8, 37, 8, IRON[1], 2); cv.set(29, 8, OAK[2]); cv.set(30, 9, OAK[1])
    for dx, dy in ((0, 0), (1, 0), (2, 0), (0, 1), (1, 1), (2, 1), (0, 2), (1, 2), (2, 2)):
        cv.set(40 + dx, 11 + dy, CREAM[4 if dx + dy < 3 else 2])
    line(cv, 34, 7, 32, 3, IRON[3]); cv.set(31, 2, GRAN[4]); cv.set(32, 2, GRAN[5]); cv.set(31, 3, GRAN[3])
    cv.set(4, 25, RED[3]); cv.set(4, 26, RED[2])
    box(cv, 3, 9, 12, 9, CARD, 2); line(cv, 3, 13, 14, 13, CREAM[3])                                                            # a box on the rack
    line(cv, 25, 33, 23, 39, IRON[2]); line(cv, 26, 33, 27, 39, IRON[1])
    rim(cv, 0.55, 0.35)
    cv.shadow(29, 40, 24, 2, 62)
    return cv


def chess_table():
    """30 x 18 units: a stone table with a board on it and two stools."""
    cv = Art(30, 18)
    for cx in (9, 51):
        for y in range(18, 30):
            for x in range(cx - 4, cx + 5):
                cv.set(x, y, GRAN[3 if x < cx - 1 else 2 if x < cx + 2 else 1])
        ellipse(cv, cx + 0.5, 18, 6.5, 3, lambda nx, ny, x, y: GRAN[5 if nx + ny < -0.5 else 4 if nx < 0.5 else 3])
    for y in range(17, 32):
        w = 5 if y < 28 else 8
        for x in range(30 - w, 30 + w):
            cv.set(x, y, GRAN[3 if x < 27 else 2 if x < 33 else 1])
    for y in range(4, 19):
        for x in range(16, 45):
            lip = y > 15
            cv.set(x, y, GRAN[2 if y == 18 else 3] if lip else GRAN[5 if y == 4 or x == 16 else 4])
    for j in range(5):
        for i in range(8):
            for dy in range(2):
                for dx in range(2):
                    cv.set(22 + i * 2 + dx, 5 + j * 2 + dy, CREAM[4] if (i + j) % 2 else OAK[1])
    for (x, y, R) in ((23, 6, CREAM), (27, 5, CREAM), (25, 9, CREAM), (33, 7, IRON), (35, 11, IRON), (31, 10, IRON), (36, 6, IRON), (28, 12, CREAM)):
        cv.set(x, y, R[3 if R is CREAM else 2]); cv.set(x, y - 1, R[4 if R is CREAM else 3]); cv.set(x, y - 2, R[4 if R is CREAM else 2]); cv.set(x + 1, y, R[1])
    rim(cv, 0.6, 0.35)
    cv.shadow(32, 31, 26, 2.8, 62)
    return cv


# ------------------------------------------------------------------ on the lawns
def bird_bath(season):
    cv = Art(16, 20)
    for y in range(16, 36):
        w = 3 if 19 < y < 31 else 5 if y < 33 else 7
        for x in range(16 - w, 16 + w):
            cv.set(x, y, LIME[4 if x < 15 - w // 2 else 3 if x < 17 else 2 if x < 14 + w else 1])
    ellipse(cv, 16, 13, 13, 6.4, lambda nx, ny, x, y: LIME[2 if nx < 0.3 else 1])
    ellipse(cv, 16, 10.5, 13.5, 5.6, lambda nx, ny, x, y: LIME[5 if nx + ny < -0.5 else 4 if nx < 0.4 else 3])
    ellipse(cv, 16, 10.5, 10.5, 3.9, lambda nx, ny, x, y: (SNOW[4 if (x + y) % 5 else 2]) if season == 'winter' else WATER[1 if ny < -0.45 else 5 if (x + 2 * y) % 13 == 0 else 3 if nx + ny < 0.4 else 4])
    if season != 'winter':                                   # a small brown bird at the rim
        for (x, y, c) in ((24, 5, 'e2'), (25, 5, 'e2'), (26, 5, 'e3'), (23, 6, 'e3'), (24, 6, 'e3'), (25, 6, 'n1'), (26, 6, 'n2'), (24, 7, 'n1'), (25, 7, 'n2'), (26, 4, 'e2'), (27, 4, 'e3'), (28, 5, 'y1'), (27, 5, 'n2'), (22, 6, 'e1'), (21, 7, 'e1'), (27, 3, 'e2'), (24, 8, 'e0'), (26, 8, 'e0')):
            cv.set(x, y, c)
    rim(cv, 0.55, 0.32)
    if season == 'winter':
        snow_on(cv, 4, 0.8, 2)
    cv.shadow(18, 36, 10, 2.2, 62)
    return cv


def boulder(k, season):
    """24 x 16 units: mossy rocks with ferns or flowers at the foot."""
    cv = Art(24, 16)
    G = LEAF['box'][season]
    for (cx, cy, rx, ry, s) in (((32, 21, 11, 8, 3), (17, 18, 13, 11, 1)) if k == 0 else ((14, 22, 9, 7, 5), (30, 18, 13, 11, 8), (40, 25, 5, 4, 2))):
        for y in range(int(cy - ry), int(cy + ry) + 1):
            for x in range(int(cx - rx), int(cx + rx) + 1):
                nx, ny = (x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry
                a = math.atan2(ny, nx)
                e = 0.93 + 0.07 * math.sin(a * 5 + s)
                if math.hypot(nx, ny) < e and y < 29:
                    facet = math.floor((nx * 1.6 + math.sin(s + ny * 3) * 0.3) * 1.5) * 0.12
                    v = -0.55 * nx - 0.75 * ny - facet + (hash2(x // 3, y // 2, s) - 0.5) * 0.22
                    q = 5 if v > 0.82 else 4 if v > 0.45 else 3 if v > 0.05 else 2 if v > -0.4 else 1
                    cv.set(x, y, ROCK[q])
                    if ny < -0.35 and hash2(x // 3, y // 3, s + 4) < 0.55 and season != 'winter':
                        cv.set(x, y, MOSS[3 if v > 0.7 else 2 if v > 0.4 else 1])
    r = Rng(k + 40)
    for i in range(15):
        x = 4 + r.next() * 38
        for j in range(int(4 + r.next() * 5)):
            cv.set(int(x + (x - 23) * 0.02 * j), 29 - j, G[2 + j // 3])
    if PETALS[season]:
        for i in range(4):
            bloom(cv, 5 + i * 11 + int(r.next() * 4), 22 + int(r.next() * 3), PETALS[season][(i + k * 2) % len(PETALS[season])], 0)
    rim(cv, 0.5, 0.3)
    if season == 'winter':
        snow_on(cv, 30 + k, 0.92, 4)
    cv.shadow(26, 29, 20, 2.4, 56)
    return cv


def log_seat(season):
    """30 x 16 units: a fallen trunk with moss, a branch stub, mushrooms at its foot."""
    cv = Art(30, 16)
    for x in range(8, 54):
        top = 11 + (hash2(x // 6, 1, 2) < 0.4)
        for y in range(top, 27):
            f = (y - top) / (27 - top)
            q = 4 if f < 0.12 else 3 if f < 0.35 else 2 if f < 0.7 else 1
            if hash2(x // 5, y // 2, 6) < 0.25:
                q -= 1
            c = OAK[max(0, q)]
            if f < 0.3 and hash2(x // 4, y // 3, 9) < 0.5 and season != 'winter':
                c = MOSS[3 if f < 0.1 else 2 if f < 0.2 else 1]
            cv.set(x, y, c)
    ellipse(cv, 8, 19, 5, 8, lambda nx, ny, x, y: OAK[1] if nx * nx + ny * ny > 0.78 else OAK[5 if int(math.hypot(nx, ny) * 6) % 2 == 0 else 4])
    line(cv, 36, 12, 41, 5, OAK[3], 2); line(cv, 37, 12, 42, 5, OAK[1])
    if season in ('summer', 'fall', 'spring'):
        for (x, y) in ((22, 24), (27, 26), (46, 25)):
            for dx in range(-3, 4):
                cv.set(x + dx, y - 1, RED[2 if dx < 2 else 1])
                if abs(dx) < 3:
                    cv.set(x + dx, y - 2, RED[3 if dx < 1 else 2])
            cv.set(x - 1, y - 2, 'white'); cv.set(x + 1, y - 1, 'white')
            for k in range(3):
                cv.set(x, y + k, CREAM[3]); cv.set(x + 1, y + k, CREAM[1])
    rim(cv, 0.55, 0.32)
    if season == 'winter':
        snow_on(cv, 14, 0.92, 4)
    cv.shadow(32, 28, 26, 2.4, 60)
    return cv


def picnic():
    """34 x 20 units, flat on the grass: a checked blanket, a basket, a loaf and a flask."""
    cv = Art(34, 20)
    for y in range(8, 36):
        for x in range(4, 63):
            a, b = x - (36 - y) * 0.25, y
            if 5 <= a <= 55:
                c = (int(a) // 6 + (b - 8) // 5) % 2
                e = a < 7 or a > 53 or y in (8, 9, 34, 35)
                cv.set(x, y, CREAM[3] if e else RED[2 if c else 3] if (int(a) // 6) % 2 == 0 or (b - 8) // 5 % 2 == 0 else CREAM[4])
    for y in range(13, 24):                                  # the basket
        for x in range(36, 53):
            cv.set(x, y, OAK[5 if y == 13 else 4 if (x + y) % 3 else 2] if x < 48 else OAK[3 if (x + y) % 3 else 1])
    for k in range(17):
        x = 36 + k
        cv.set(x, 13 - int(6 * math.sin(k / 16 * math.pi)), OAK[3 if k < 10 else 1])
    for x in range(37, 47):
        cv.set(x, 12, CREAM[4]); cv.set(x, 11 if x % 3 else 12, CREAM[3])
    for x in range(16, 27):                                  # bread on a board, a flask
        for y in range(20, 26):
            cv.set(x, y, BRASS[2 if y > 23 else 3 if x % 4 else 1] if y > 20 else OAK[4])
    for y in range(12, 24):
        for x in range(28, 32):
            cv.set(x, y, PARKG[4 if x == 28 else 3 if y > 15 else 2] if y > 14 else CREAM[3])
    rim(cv, 0.6, 0.45)
    return cv


# ------------------------------------------------------------------ small animals
CATS = [dict(a=H('#e08a3c'), b=H('#b9622a'), c=H('#fbe3bf'), d=H('#8a4420')), dict(a=H('#454a5e'), b=H('#2c2f42'), c=H('#f6f1e6'), d=H('#1d1f2e')), dict(a=H('#b9a898'), b=H('#8d7a70'), c=H('#f5ead8'), d=H('#5d4b49'))]


def ani(rows, key, w, h, ox=0, oy=0, sh=None):
    cv = Art(w, h)
    cv.map(ox, oy, rows, key)
    rim(cv, 0.45, 0.32)
    if sh:
        cv.shadow(*sh, 52)
    return cv


CAT_SIT = [
    '...a...a........',
    '...ba.ab........',
    '...aaaaa........',
    '..aeaaeaa.......',
    '..aaccaaa.......',
    '...acnca........',
    '....ccaab.......',
    '...accaaab......',
    '...accaaabb.....',
    '...acaaaaab.....',
    '...acaabaab.....',
    '...acaabaabb....',
    '...cc.ccaab.....']
CAT_NAP = [
    '................',
    '..a..a..........',
    '..aaaa...aaaa...',
    '.aaaaaaaaaabaab.',
    '.aeaaeaabaabaaab',
    '.acncaaaaaaaaaab',
    '..ccaaaabaabaabb',
    '..bbccccaaaaabb.']
CAT_WALK = ['............bb..', '..a.a........b..', '..aaaa.......ab.', '.aeaaa......ab..', '.ccaaaaabaabaa..', '..ncaaaabaabaa..', '....caaaaaaaaa..', '....ccaaccaaab..']


def cat(k, pose, f):
    C = CATS[k]
    key = {'a': C['a'], 'b': C['b'], 'c': C['c'], 'e': H('#2a2233') if pose == 'nap' else H('#7fd08a'), 'n': H('#d9779a')}
    if pose == 'sit':
        cv = Art(10, 9)
        rows = list(CAT_SIT)
        tail = [(12, 14), (13, 13), (14, 12), (14, 11)] if f == 0 else [(12, 14), (13, 14), (14, 14), (15, 13)]
        cv.map(1, 2, rows, key)
        for (x, y) in tail:
            cv.set(x + 1, y, C['b']); cv.set(x + 1, y - 1, C['a'])
        rim(cv, 0.45, 0.32); cv.shadow(10, 15.6, 7, 1.6, 52)
        return cv
    if pose == 'nap':
        rows = [r for r in CAT_NAP] if f == 0 else [CAT_NAP[0], CAT_NAP[1], CAT_NAP[2].replace('aaaa...', '.......'), CAT_NAP[3]] + CAT_NAP[4:]
        return ani(rows, key, 10, 9, 1, 7, (10, 15.4, 8, 1.6))
    legs = [['....a.c..a.c....', '....a..c.a..c...'], ['.....ac...ac....', '.....ac...ac....'], ['...c..a..c..a...', '..c...a.c...a...'], ['.....ca...ca....', '.....ca...ca....']][f]
    return ani(CAT_WALK + legs, key, 10, 9, 1, 5, (10, 15.6, 7, 1.4))


SQ = {'a': H('#b0673a'), 'b': H('#7e4329'), 'c': H('#f3dcb8'), 'e': H('#231a26'), 't': H('#d08a52')}
SQUIRREL = {
    'sit0': ['........tt..', '..a....tttb.', '.aaa..tttab.', '.aeaa.ttab..', '.caaa.tab...', '..caaattb...', '..ccaaatb...', '.cccaaab....', '..caaaab....', '..aaaabb....'],
    'sit1': ['.......tt...', '..a...tttb..', '.aaa..ttabb.', '.aeaa.ttab..', '.caaa.tab...', '..ccaattb...', '.cccaaatb...', '..ccaaab....', '..caaaab....', '..aaaabb....'],
    'run0': ['............', '............', '............', '.......ttt..', '......tttttb', '.a...aatabbb', 'aeaaaaaaab..', 'caaaaaaaa...', '..ccaaaaa...', '.a.a...a.a..'],
    'run1': ['............', '............', '............', '............', '.a.....tttt.', 'aeaaaaattttb', 'caaaaaaaabbb', '..ccaaaaa...', '...a..a.a...', '...aa..aa...'],
    'climb': ['...a........', '..aaa.......', '..aeaa......', '..aaca......', '..aaca......', '..aaac......', '...aab......', '..ttab......', '.ttttb......', '..ttb.......']}
RAB = {'a': H('#b39a84'), 'b': H('#8a7060'), 'c': H('#f7efe2'), 'e': H('#2a2030'), 'k': H('#eab6b0')}
RABBIT = {
    'sit0': ['..a.a.......', '..aka.......', '..aka.......', '..aaaa......', '.aeaaa......', '.naaaaaaa...', '..caaaaaaa..', '..caaaabaac.', '..caabaabcc.', '..ccaaaabb..'],
    'sit1': ['............', '..aa.a......', '..akka......', '..aaaa......', '.aeaaa......', '.naaaaaaa...', '..caaaaaaa..', '..caaaabaac.', '..caabaabcc.', '..ccaaaabb..'],
    'hop': ['............', '....aaa.....', '...aakk.....', '..aaaaaaaa..', '.aeaaaaaaaac', '.caaaaaabacc', '..caaaaaab..', '.cc....abb..', '........bb..', '............']}
RAB['n'] = RAB['k']


def build():
    """name: (canvas, anchor, collide). The sizes of what streetset.js places are in its STREET_META."""
    out = {}

    def four(n, make, a, c):
        for s in SEASONS:
            out[n if s == 'summer' else f'{n}@{s}'] = (make(s), a, c)

    def two(n, cv, a, c, p=0.88, deep=3):
        out[n] = (cv, a, c)
        w = cv.copy(); snow_on(w, len(n) * 3, p, deep)
        out[n + '@winter'] = (w, a, c)

    sh = ((0.5, 16 / 17), (3, 10, 16, 6))
    four('bush_b', hydrangea, *sh); four('bush_c', lavender, *sh); four('bush_d', berry, *sh)
    for k in 'abc':
        four('wild_border_' + k, lambda s, k=k: border(k, s), (0.5, 0.9), None)
    be = ((0.5, 19 / 20), (2, 12, 28, 6))
    two('bench_b', bench_b(), *be); two('bench_c', bench_c(), *be)
    two('bench_n_b', recolor(bench_n(), OAK, TEAK), *be); two('bench_n_c', recolor(bench_n(), OAK, GREENP), *be)
    tb = ((0.5, 0.9375), (3, 9, 18, 5))
    two('cafe_table_b', table_b(), *tb); two('cafe_table_c', table_c(), *tb)
    four('flower_barrow', flower_barrow, (0.5, 34 / 36), (3, 26, 28, 8))
    two('book_cart', book_cart(), (0.5, 32 / 34), (3, 25, 26, 7))
    for i in (0, 1):
        two(f'aboard_{"ab"[i]}', aboard(i), (0.5, 16 / 18), (2, 12, 9, 4))
    four('tub_olive', lambda s: tub('olive', s), (0.5, 32 / 34), (3, 25, 12, 7))
    four('tub_ball', lambda s: tub('ball', s), (0.5, 20 / 22), (3, 14, 8, 6))
    two('crates', crates(), (0.5, 18 / 20), (2, 10, 22, 8))
    two('news_boxes', news_boxes(), (0.5, 18 / 20), (1, 12, 24, 6))
    two('moped_a', moped(ramp('#1b4f6a', '#23758c', '#3fa5ac', '#86d2c8', '#dcf6ec')), (0.5, 20 / 22), (3, 14, 22, 6))
    two('moped_b', moped(ramp('#8a4a1e', '#c9702a', '#ee9a3e', '#ffc873', '#fff0c4')), (0.5, 20 / 22), (3, 14, 22, 6))
    two('chess_table', chess_table(), (0.5, 16 / 18), (2, 9, 26, 7))
    four('bird_bath', bird_bath, (0.5, 18 / 20), (4, 13, 8, 5))
    for i in (0, 1):
        four(f'boulder_{"ab"[i]}', lambda s, i=i: boulder(i, s), (0.5, 15 / 16), (3, 8, 18, 6))
    four('log_seat', log_seat, (0.5, 14 / 16), (3, 8, 24, 6))
    out['picnic'] = (picnic(), (0.5, 0.9), None)
    for k in range(3):
        for p, n in (('sit', 2), ('nap', 2), ('walk', 4)):
            for f in range(n):
                out[f'cat{k}_{p}{f}'] = (cat(k, p, f), (0.5, 0.89), None)
    for n, rows in SQUIRREL.items():
        out['squirrel_' + n] = (ani(rows, SQ, 7, 6, 1, 1, None if n == 'climb' else (7, 11, 5, 1)), (0.5, 0.92), None)
    for n, rows in RABBIT.items():
        out['rabbit_' + n] = (ani(rows, RAB, 7, 6, 1, 1, (7, 11, 5, 1)), (0.5, 0.92), None)
    return out


if __name__ == '__main__':                                   # a contact sheet: python3 tools/art/street.py OUT.png [name...]
    import sys
    from PIL import Image
    A = build(); K = 4; W = Image.new('RGBA', (1800, 2600), (196, 182, 156, 255)); x = y = 8; h = 0
    for n, (cv, _, _) in A.items():
        if len(sys.argv) > 2 and not any(n.startswith(q) for q in sys.argv[2:]):
            continue
        im = cv.scaled(K)
        if x + im.width > 1790:
            x = 8; y += h + 8; h = 0
        W.alpha_composite(im, (x, y)); x += im.width + 8; h = max(h, im.height)
    W.crop((0, 0, 1800, y + h + 8)).save(sys.argv[1])
