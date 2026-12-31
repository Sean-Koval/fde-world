"""Street furniture at two art pixels per unit: benches, bikes, lamps, bins, posts, stalls, the plaza's fountain and the
statue on Harbor Park's green. Same frame sizes, anchors and footprints as the 1x drawings they replace.

All coordinates are art pixels (a 32 x 20 unit bench is 64 x 40 here). Light from the upper left. Winter versions are the
same drawing with snow on every edge that faces up (flora.snow_on); the fountains freeze.
"""
import math
from pix import Art, Rng, hash2
from flora import ramp, rim, snow_on, bloom, gshadow, PETALS, LEAF, SNOW

IRON = ramp('#151722', '#252a3a', '#3b435a', '#5f6b87', '#97a5be')
PARKG = ramp('#0f2a2a', '#174240', '#236155', '#3b8a6d', '#7dbd8f')      # painted ironwork, dark park green
OAK = ramp('#3d2326', '#653c30', '#935a3c', '#c0834f', '#e2ad74', '#f7d8a2')
LIME = ramp('#5b4d55', '#8d7c78', '#b9a898', '#d9cbb2', '#f0e6cf', '#fffaec')
GRAN = ramp('#33364a', '#555a72', '#7f859b', '#a9aebf', '#d0d4de', '#f2f4f8')
BRASS = ramp('#5e3520', '#9c622a', '#d39339', '#f5c85a', '#ffeeb0')
BRONZE = ramp('#231d2b', '#40302f', '#6a4a36', '#97703f', '#c79d57', '#f1d58e')
VERD = ramp('#1d3a42', '#2c5a5a', '#46837a', '#74ae9c', '#b0d9c2')
WATER = ramp('#255a94', '#3377b2', '#4a97cb', '#7cc0e0', '#bfe6f2', '#ffffff')
RED = ramp('#4f1f2e', '#8a2f38', '#c14a40', '#e4755a', '#ffb09a')
CREAM = ramp('#9a8578', '#cdbba6', '#eadfc9', '#faf4e4', '#ffffff')


def box(cv, x, y, w, h, R, t=2, top=1, side=True):
    """A flat face with a lit top edge, a lit left edge and a dark right edge. t: the face's tone in ramp R."""
    n = len(R) - 1
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            q = t
            if yy < y + top:
                q = min(n, t + 2)
            elif side and xx == x:
                q = min(n, t + 1)
            elif side and xx >= x + w - max(1, w // 8):
                q = max(0, t - 1)
            if yy == y + h - 1 and h > 3:
                q = max(0, q - 1)
            cv.set(xx, yy, R[q])


def tube(cv, x, y0, y1, w, R, t=2):
    """An upright round post."""
    for y in range(y0, y1):
        for i in range(w):
            f = (i + 0.5) / w
            q = t + (1 if f < 0.2 else 2 if f < 0.45 else 0 if f < 0.75 else -1)
            cv.set(x + i, y, R[max(0, min(len(R) - 1, q))])


def line(cv, x0, y0, x1, y1, c, w=1):
    n = int(max(abs(x1 - x0), abs(y1 - y0), 1))
    for k in range(n + 1):
        x, y = int(round(x0 + (x1 - x0) * k / n)), int(round(y0 + (y1 - y0) * k / n))
        for i in range(w):
            cv.set(x + (i if abs(y1 - y0) >= abs(x1 - x0) else 0), y + (0 if abs(y1 - y0) >= abs(x1 - x0) else i), c)


def ring(cv, cx, cy, r, c, lit=None, w=1.0):
    for y in range(int(cy - r) - 2, int(cy + r) + 3):
        for x in range(int(cx - r) - 2, int(cx + r) + 3):
            d = math.hypot(x - cx, y - cy)
            if abs(d - r) <= w / 2 + 0.05:
                cv.set(x, y, lit if lit and (x - cx) + (y - cy) < -r * 0.6 else c)


def ellipse(cv, cx, cy, rx, ry, f):
    """f(nx, ny, x, y) gives the colour (or None) inside the ellipse; nx, ny in -1..1."""
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
        for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
            nx, ny = (x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry
            if nx * nx + ny * ny <= 1:
                c = f(nx, ny, x, y)
                if c is not None:
                    cv.set(x, y, c)


def poly(cv, pts, R, t=2, edge=True):
    """A filled shape in one plane: lit on its left, dark on its right."""
    ys = [p[1] for p in pts]
    n = len(R) - 1
    for y in range(int(min(ys)), int(max(ys)) + 1):
        xs = []
        for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]):
            if (y0 <= y + 0.5) != (y1 <= y + 0.5):
                xs.append(x0 + (y + 0.5 - y0) * (x1 - x0) / (y1 - y0))
        xs.sort()
        for a, b in zip(xs[::2], xs[1::2]):
            a, b = int(round(a)), int(round(b))
            for x in range(a, b):
                f = (x - a) / max(1, b - a)
                q = t + ((1 if f < 0.28 else -1 if f > 0.7 else 0) if edge else 0)
                cv.set(x, y, R[max(0, min(n, q))])


# ------------------------------------------------------------------ benches
def slat(cv, x0, x1, y, h, seed, t=3):
    """One oak board: lit top edge, grain, a screw at each end."""
    for y1 in range(y, y + h):
        for x in range(x0, x1):
            q = t + (1 if y1 == y else -1 if y1 == y + h - 1 else 0)
            if y < y1 < y + h - 1 and hash2(x // 7 + seed, y1, seed) < 0.2:
                q -= 1
            cv.set(x, y1, OAK[max(0, min(5, q))])


def bench():
    cv = Art(32, 20)
    for i, y in enumerate((3, 8, 13)):                      # back rest
        slat(cv, 5, 59, y, 4, i + 1, 3)
    for y in (18, 21, 24, 27):                              # the seat, seen from above
        slat(cv, 4, 60, y, 3, y, 4 if y < 24 else 3)
    for x in range(4, 60):
        cv.set(x, 30, OAK[1]); cv.set(x, 31, OAK[0])
    for x in (7, 53):                                       # cast iron ends: a scrolled arm, a curved leg
        for y in range(1, 36):
            cv.set(x, y, IRON[3]); cv.set(x + 1, y, IRON[2]); cv.set(x + 2, y, IRON[1])
        for k in range(5):
            cv.set(x + k - 1, 16, IRON[4 if k < 3 else 2]); cv.set(x + k - 1, 17, IRON[1])
        cv.set(x - 2, 17, IRON[2]); cv.set(x - 2, 18, IRON[2]); cv.set(x - 1, 19, IRON[1])
        for k in range(6):
            cv.set(x - 1 + k, 36, IRON[2 if k < 4 else 1])
        cv.set(x - 2, 35, IRON[2]); cv.set(x + 5, 35, IRON[1])
    rim(cv, 0.6, 0.4)
    cv.shadow(34, 36, 29, 3.4, 66)
    return cv


def bench_n():
    cv = Art(32, 20)
    for y in (5, 8, 11):                                    # seat, past the top of the back rest
        slat(cv, 4, 60, y, 3, y, 4)
    for x in (7, 53):
        for y in range(3, 36):
            cv.set(x, y, IRON[3]); cv.set(x + 1, y, IRON[2]); cv.set(x + 2, y, IRON[1])
    for i, y in enumerate((14, 19, 24)):                    # the back of the back rest, turned from the light
        slat(cv, 4, 60, y, 4, i + 5, 2)
    for x in (7, 30, 53):                                   # the straps that hold it
        for y in range(13, 29):
            cv.set(x, y, IRON[2]); cv.set(x + 1, y, IRON[1])
        for y in (15, 20, 25):
            cv.set(x, y, IRON[4])
    for x in (7, 53):
        for k in range(6):
            cv.set(x - 1 + k, 36, IRON[2 if k < 4 else 1])
    rim(cv, 0.6, 0.4)
    cv.shadow(34, 36, 29, 3.4, 66)
    return cv


def bench_side(facing):
    cv = Art(14, 34)
    w = facing == 'w'
    bx, sx = (19, 6) if w else (4, 9)
    for i, x in enumerate(range(sx, sx + 13, 3)):           # seat boards run north to south
        for y in range(12, 57):
            q = 4 if x == sx or (i % 2 == 0) else 3
            if hash2(x, y // 6, 3) < 0.18:
                q -= 1
            cv.set(x, y, OAK[min(5, q + 1)]); cv.set(x + 1, y, OAK[q]); cv.set(x + 2, y, OAK[1])
    for y in range(6, 58):                                  # the back rest, standing up along the far side
        for i in range(5):
            cv.set(bx + i, y, OAK[5 if y == 6 else 4 if i == 0 else 3 if i < 3 else 1])
        if y in (22, 40):
            for i in range(5):
                cv.set(bx + i, y, OAK[1])
    for y in (11, 57):                                      # iron ends
        for x in range(4, 25):
            cv.set(x, y, IRON[4 if x < 12 else 3]); cv.set(x, y + 1, IRON[1])
    for x in (6, 14, 21):
        for y in range(59, 65):
            cv.set(x, y, IRON[3]); cv.set(x + 1, y, IRON[1])
    rim(cv, 0.6, 0.4)
    cv.shadow(15, 63, 13, 3, 66)
    return cv


# ------------------------------------------------------------------ bikes
PAINT = [ramp('#6b1f2c', '#b2383c', '#e4604e', '#ffb59a'), ramp('#0f4a4f', '#1b7f7b', '#3bb5a2', '#a5ead2'), ramp('#1e2f63', '#2f5a9e', '#4f8fd2', '#b2dcf5'),
         ramp('#8a4a1e', '#d98a2e', '#f6c44e', '#fff0b0'), ramp('#1e4a33', '#357a46', '#66b054', '#c6e68a'), ramp('#4a2c63', '#8150a0', '#b07fcc', '#ecd0f4')]


def bike_side(cv, x, gy, p, flip=False, kind=0):
    """A bike from the side: 34 long, tyres on row gy, x its left edge. kind 0: a city bike with a basket and guards,
    1: a road bike with dropped bars, 2: a step-through with a child seat."""
    P = PAINT[p % len(PAINT)]
    X = (lambda d: x + 33 - d) if flip else (lambda d: x + d)
    R = 6.6
    rear, front = (X(7), gy - 7), (X(26), gy - 7)
    for (cx, cy) in (rear, front):
        for k in range(8):                                  # spokes
            a = k * math.pi / 4 + 0.2
            line(cv, cx, cy, cx + math.cos(a) * 5, cy + math.sin(a) * 5, (150, 160, 178, 255))
        ring(cv, cx, cy, R, IRON[0], IRON[2], 1.9)
        ring(cv, cx, cy, R - 1.4, IRON[4], None, 0.7)
        cv.set(cx, cy, IRON[4])
    crank, seat, head = (X(15), gy - 6), (X(12), gy - 18), (X(23), gy - (18 if kind != 2 else 17))
    line(cv, *rear, *crank, P[0], 2); line(cv, *rear, seat[0], seat[1] + 3, P[1], 1)
    line(cv, *crank, *seat, P[1], 2)
    line(cv, crank[0], crank[1] - 1, head[0], head[1] + 2, P[1], 2)
    if kind == 2:
        line(cv, X(14), gy - 10, head[0], head[1] + 1, P[2], 2)
    else:
        line(cv, seat[0], seat[1] + 2, *head, P[2], 2); line(cv, seat[0], seat[1] + 1, head[0], head[1] - 1, P[3])
    line(cv, *head, *front, IRON[2], 1); line(cv, head[0], head[1] - 3, head[0], head[1] + 3, IRON[3], 2)
    for a in range(0, 360, 40):                             # chainring and pedals
        cv.set(int(round(crank[0] + 2 * math.cos(math.radians(a)))), int(round(crank[1] + 2 * math.sin(math.radians(a)))), IRON[3])
    line(cv, crank[0], crank[1], X(17), gy - 3, IRON[2]); cv.set(X(17), gy - 2, IRON[0]); cv.set(X(18), gy - 2, IRON[0])
    line(cv, seat[0], seat[1] - 2, seat[0], seat[1], IRON[3])
    for d in range(8, 16):                                  # saddle
        cv.set(X(d), gy - 21, OAK[2] if kind != 1 else IRON[1]); cv.set(X(d), gy - 22, OAK[4 if d < 12 else 3] if kind != 1 else IRON[2])
    if kind == 1:                                           # dropped bars
        for dx, dy in ((23, -22), (24, -22), (25, -22), (26, -21), (27, -20), (27, -19), (26, -18), (25, -17)):
            cv.set(X(dx), gy + dy, IRON[1])
    else:
        for dx, dy in ((22, -23), (21, -23), (20, -22), (23, -23), (24, -23)):
            cv.set(X(dx), gy + dy, IRON[1])
        cv.set(X(20), gy - 22, OAK[2]); cv.set(X(19), gy - 22, OAK[3])
    if kind == 0:                                           # wicker basket
        for yy in range(gy - 21, gy - 14):
            for d in range(26, 33):
                if d < 32 or yy < gy - 16:
                    cv.set(X(d), yy, OAK[5] if yy == gy - 21 else OAK[4 if (d + yy) % 2 else 2])
    if kind == 2:                                           # child seat over the back wheel
        for yy in range(gy - 25, gy - 14):
            for d in range(2, 9):
                if d < 5 or yy > gy - 18:
                    cv.set(X(d), yy, PAINT[(p + 2) % 6][2 if d < 4 or yy == gy - 17 else 1])


def hoop(cv, x, gy, w, h):
    for xx in (x, x + w - 2):
        for y in range(gy - h + 3, gy + 1):
            cv.set(xx, y, IRON[4]); cv.set(xx + 1, y, IRON[2])
    for xx in range(x + 2, x + w - 2):
        cv.set(xx, gy - h, IRON[4]); cv.set(xx, gy - h + 1, IRON[3])
    for (dx, dy) in ((1, 1), (0, 2), (1, 2)):
        cv.set(x + dx, gy - h + dy, IRON[4]); cv.set(x + w - 1 - dx, gy - h + dy, IRON[2])


def bike_rack(bikes):
    cv = Art(46, 20)
    g = 35
    cv.shadow(46, g + 1, 44, 2.6, 60)
    for x in range(3, 89):
        cv.set(x, g, IRON[3]); cv.set(x, g + 1, IRON[1])
    for hx in (8, 36, 64):
        hoop(cv, hx, g - 1, 20, 17)
    for i, hx in enumerate((8, 36, 64)):
        if bikes[i] is not None:
            bike_side(cv, hx - 6, g, bikes[i], bool(i % 2), (bikes[i] + i) % 3)
    return cv


def bike_rack_v(bikes):
    """Two stands one behind the other along a north-south walk, a bike across each, so they read as bikes."""
    cv = Art(16, 38)
    for i, hy in enumerate((33, 70)):
        cv.shadow(17, hy + 1, 15, 2.4, 60)
        for x in range(2, 30):
            cv.set(x, hy, IRON[3]); cv.set(x, hy + 1, IRON[1])
        hoop(cv, 8, hy - 1, 17, 17)
        if bikes[i] is not None:
            bike_side(cv, -1, hy, bikes[i], bool(i % 2), [1, 0, 1, 2, 0, 1][bikes[i]])
    return cv


# ------------------------------------------------------------------ lamps
def lamp(kind, lit, season='summer'):
    """24 x 46 units. The glow and the pool on the ground are lights in the game, not paint."""
    cv = Art(24, 46)
    c = 24
    R = {'lamp': IRON, 'iron': ramp('#0e0d16', '#1b1a28', '#2d2c40', '#4d4c68', '#8885a4'), 'basket': PARKG, 'banner': IRON}[kind]
    # foot: a stepped, fluted base
    for (y, w, t) in ((82, 14, 2), (83, 14, 1), (84, 14, 1), (85, 14, 0), (78, 10, 3), (79, 10, 2), (80, 10, 2), (81, 10, 1)):
        for x in range(c - w // 2, c + w // 2):
            f = (x - c + w / 2) / w
            cv.set(x, y, R[min(4, t + (1 if f < 0.3 else 0 if f < 0.7 else -1) if t else 0)])
    for y in range(66, 78):
        w = 8 if y > 70 else 6
        for x in range(c - w // 2, c + w // 2):
            f = (x - c + w / 2) / w
            cv.set(x, y, R[3 if f < 0.25 else 1 if (x - c) % 2 else 2 if f < 0.6 else 1])
    tube(cv, c - 2, 24, 66, 4, R, 1)
    for y in (64, 65, 44, 45, 28, 29):                      # collars
        for x in range(c - 4, c + 4):
            cv.set(x, y, R[4 if y % 2 == 0 and x < c else 3 if y % 2 == 0 else 1])
    # lantern: a tapering glass box between a ring and a hipped cap
    gl = ramp('#e79a3c', '#ffd166', '#ffe9a3', '#fffbe6', '#ffffff') if lit else ramp('#52617e', '#7f94ae', '#a9bfd0', '#d3e4ea', '#f3fbff')
    for y in range(9, 23):
        w = 7 - (y - 9) * 0.18
        for x in range(int(c - w), int(c + w) + 1):
            f = (x - c) / w
            q = 2
            if lit:
                q = 4 if abs(f) < 0.3 and 11 < y < 20 else 3 if abs(f) < 0.6 else 2
                q -= 1 if y > 20 else 0
            else:
                q = 4 if -0.75 < f < -0.45 and y < 18 else 3 if f < -0.1 else 2 if f < 0.5 else 1
            cv.set(x, y, gl[q])
        cv.set(int(c - w) - 1, y, R[3]); cv.set(int(c + w) + 1, y, R[1])
        cv.set(c, y, R[2] if not lit else gl[1])
    for x in range(c - 9, c + 9):
        cv.set(x, 8, R[4 if x < c else 2]); cv.set(x, 9, R[1])
    for i, w in enumerate((3, 5, 7, 8)):
        for x in range(c - w, c + w):
            cv.set(x, 4 + i, R[3 if x < c - w * 0.3 else 2 if x < c + w * 0.4 else 1])
    for x in range(c - 6, c + 6):
        cv.set(x, 22, R[3 if x < c else 1]); cv.set(x, 23, R[1])
    cv.set(c - 1, 3, R[4]); cv.set(c, 3, R[2]); cv.set(c - 1, 2, R[4]); cv.set(c, 2, R[2])
    if kind == 'iron':                                      # heritage: gilded rings and scrolled brackets
        for x in range(c - 9, c + 9):
            cv.set(x, 8, BRASS[4 if x < c else 2])
        for x in range(c - 5, c + 5):
            cv.set(x, 22, BRASS[3 if x < c else 1])
        cv.set(c - 1, 1, BRASS[4]); cv.set(c, 1, BRASS[2]); cv.set(c - 1, 2, BRASS[3])
        for s in (-1, 1):
            for (dx, dy) in ((4, 26), (5, 26), (6, 27), (7, 28), (8, 30), (8, 31), (7, 33), (6, 34), (5, 34), (4, 33), (4, 32), (5, 31), (3, 36), (4, 37), (5, 38), (3, 39)):
                cv.set(c + s * dx - (1 if s > 0 else 0), dy, R[3 if s < 0 else 2])
    if kind == 'basket':                                    # an arm either side, a hanging basket on each
        r = Rng(4)
        for s in (-1, 1):
            for d in range(2, 15):
                cv.set(c + s * d - (s > 0), 32 - (1 if d > 9 else 0), R[3]); cv.set(c + s * d - (s > 0), 33 - (1 if d > 9 else 0), R[1])
            bx = c + s * 13
            for y in range(33, 38):
                cv.set(bx, y, R[2])
            G = LEAF['box'][season]
            for y in range(37, 49):
                w = 7 if y < 43 else 7 - (y - 42)
                for x in range(bx - w, bx + w + 1):
                    if hash2(x, y, 6) < 0.9:
                        cv.set(x, y, OAK[3 if (x + y) % 2 else 2] if 43 <= y and abs(x - bx) < w - 1 else G[4 if y < 39 and x < bx else 3 if (x * 3 + y) % 5 < 2 else 2])
            for k in range(5):                              # trailing stems
                xx = bx - 6 + k * 3
                for y in range(44, 47 + (k * 5) % 6):
                    cv.set(xx + (y // 2) % 2, y, G[3 - y % 2])
            for k in range(9 if PETALS[season] else 0):
                bloom(cv, bx - 7 + int(r.next() * 12), 36 + int(r.next() * 9), PETALS[season][(k + (s > 0)) % len(PETALS[season])], 0)
    if kind == 'banner':
        for y in (32, 54):
            for x in range(c + 2, c + 14):
                cv.set(x, y, IRON[4 if x < c + 8 else 3]); cv.set(x, y + 1, IRON[1])
        Y = ramp('#a24f22', '#d9762c', '#f09a3e', '#ffc266', '#ffe3a0')
        for y in range(34, 54):
            for x in range(c + 4, c + 13):
                w = math.sin((x - c) * 0.9 + y * 0.16)
                cv.set(x, y, Y[3 if w > 0.55 else 1 if w < -0.6 else 2])
        for i in range(4):                                  # HQ's diamond
            for x in range(c + 8 - i, c + 9 + i):
                cv.set(x, 40 + i, CREAM[4]); cv.set(x, 47 - i, CREAM[3])
        for x in range(c + 7, c + 10):
            cv.set(x, 43, Y[1]); cv.set(x, 44, Y[1])
    rim(cv, 0.6, 0.35)
    cv.shadow(c + 3, 85, 10, 2.8, 70)
    return cv


def wreath(cv, cx, cy):
    for k in range(26):                                     # fir sprigs in a ring, berries, a red bow
        a = k / 26 * math.pi * 2
        x, y = int(round(cx + math.cos(a) * 6.5)), int(round(cy + math.sin(a) * 6.5))
        G = LEAF['pine']['summer']
        for (dx, dy, t) in ((0, 0, 3), (-1, 0, 4 if math.cos(a) < 0 else 2), (0, -1, 4 if math.sin(a) < 0 else 2), (1, 0, 2), (0, 1, 1)):
            cv.set(x + dx, y + dy, G[t])
        if k % 5 == 0:
            cv.set(x, y, RED[3]); cv.set(x + 1, y, RED[2])
    for (dx, dy, t) in ((-3, 6, 3), (-2, 6, 2), (-3, 7, 2), (-2, 7, 2), (-1, 7, 1), (0, 7, 1), (1, 6, 3), (2, 6, 2), (1, 7, 2), (2, 7, 1), (-1, 6, 4), (0, 6, 3), (-2, 8, 2), (-3, 9, 2), (1, 8, 2), (2, 9, 1)):
        cv.set(cx + dx, cy + dy, RED[t])


# ------------------------------------------------------------------ small things
def bin_():
    cv = Art(12, 17)
    for y in range(8, 31):
        for x in range(4, 20):
            f = (x - 4) / 16
            q = 3 if f < 0.18 else 2 if f < 0.55 else 1
            if (x - 4) % 3 == 2:
                q = 0
            if y in (12, 13, 26, 27):
                q = 4 if f < 0.3 else 3 if f < 0.7 else 2
            cv.set(x, y, PARKG[q])
    ellipse(cv, 12, 7, 9.5, 3.6, lambda nx, ny, x, y: IRON[4] if ny < -0.3 or nx < -0.5 else IRON[2])
    ellipse(cv, 12, 7, 6.5, 2.1, lambda nx, ny, x, y: IRON[0])
    for x in range(4, 20):
        cv.set(x, 31, PARKG[0])
    for x in range(9, 15):                                  # a white recycling mark
        cv.set(x, 17 + (x % 3 == 0), CREAM[3]); cv.set(x, 21 - (x % 3 == 0), CREAM[3])
    cv.set(8, 19, CREAM[3]); cv.set(15, 19, CREAM[3])
    rim(cv, 0.6, 0.35)
    cv.shadow(14, 32, 10, 2.2, 66)
    return cv


def hydrant():
    cv = Art(12, 15)
    tube(cv, 7, 9, 24, 10, RED, 1)
    ellipse(cv, 12, 8, 6.5, 4, lambda nx, ny, x, y: RED[4 if nx < -0.2 and ny < 0 else 3 if nx < 0.2 else 1])
    for x in range(5, 19):
        cv.set(x, 11, RED[4 if x < 11 else 2]); cv.set(x, 12, RED[1]); cv.set(x, 24, RED[2 if x < 12 else 1]); cv.set(x, 25, RED[0])
    for (x0, R_) in ((2, RED), (18, RED)):                  # outlets
        for y in range(14, 19):
            for x in range(x0, x0 + 4):
                cv.set(x, y, BRASS[3 if y < 16 else 1] if x in (x0, x0 + 3) else R_[2 if y < 16 else 1])
    ellipse(cv, 12, 16.5, 3, 3, lambda nx, ny, x, y: BRASS[4 if nx + ny < -0.4 else 3 if nx + ny < 0.5 else 1])
    for x in (11, 12):
        cv.set(x, 3, BRASS[3]); cv.set(x, 4, BRASS[2])
    rim(cv, 0.6, 0.35)
    cv.shadow(13, 26, 9, 2.2, 66)
    return cv


def mailbox():
    cv = Art(14, 22)
    U = ramp('#16224a', '#22407a', '#3566ad', '#5b94d6', '#a4cff0')
    for y in range(1, 30):
        w = 10 if y > 6 else [5, 7, 8, 9, 9, 10][y - 1]
        for x in range(14 - w, 14 + w):
            f = (x - 14 + w) / (2 * w)
            cv.set(x, y, U[4 if y < 3 or (y < 7 and f < 0.4) else 3 if f < 0.15 else 2 if f < 0.74 else 1])
    for x in range(7, 21):
        cv.set(x, 9, U[4]); cv.set(x, 10, U[0]); cv.set(x, 11, U[0]); cv.set(x, 12, U[3])
    box(cv, 9, 16, 10, 8, CREAM, 3)                         # collection times
    for (y, w) in ((18, 6), (20, 7), (22, 4)):
        for x in range(11, 11 + w):
            cv.set(x, y, U[2] if y != 18 else RED[2])
    for x in range(5, 23):
        cv.set(x, 27, U[0])
    for x in (6, 20):
        for y in range(30, 40):
            cv.set(x, y, U[2]); cv.set(x + 1, y, U[0])
    for x in range(9, 20):
        cv.set(x, 34, U[0])
    rim(cv, 0.6, 0.35)
    cv.shadow(16, 40, 11, 2.6, 66)
    return cv


def wayfinder():
    cv = Art(14, 32)
    tube(cv, 12, 36, 59, 4, IRON, 1)
    box(cv, 8, 57, 12, 4, IRON, 2)
    box(cv, 1, 3, 26, 35, IRON, 1)
    T_ = ramp('#0f3d42', '#1c6a69', '#2f9887', '#7bd3ba')
    for y in range(5, 11):
        for x in range(3, 25):
            cv.set(x, y, T_[2 if y < 7 else 1])
    for (x, y) in ((5, 7), (6, 7), (7, 8), (6, 9), (5, 9), (10, 7), (11, 7), (12, 7), (13, 7), (14, 7), (16, 7), (17, 7), (18, 7), (10, 9), (11, 9), (12, 9), (13, 9)):
        cv.set(x, y, 'white')
    for y in range(11, 36):                                 # the map: blocks, water, a park, the way you came
        for x in range(3, 25):
            c = CREAM[3]
            if x in (9, 10, 18, 19) or y in (17, 18, 26, 27):
                c = CREAM[1]
            elif x < 9 and y > 27:
                c = WATER[3]
            elif 10 < x < 18 and 18 < y < 26:
                c = (120, 184, 92)
            elif hash2(x // 4, y // 4, 3) < 0.45:
                c = [(236, 188, 120), (214, 150, 130), (160, 190, 220)][int(hash2(x // 4, y // 4, 9) * 3)]
            cv.set(x, y, c)
    for (x, y) in ((14, 26), (14, 25), (14, 24), (13, 24), (12, 24), (15, 26), (16, 26)):
        cv.set(x, y, RED[2])
    for (x, y) in ((13, 21), (14, 21), (12, 22), (13, 22), (14, 22), (15, 22), (13, 23), (14, 23)):
        cv.set(x, y, RED[3 if y < 23 else 2])
    for k in range(9):                                      # a glint across the glass
        cv.blend(20 - k, 12 + k, 'white', 110); cv.blend(21 - k, 12 + k, 'white', 70)
    rim(cv, 0.6, 0.35)
    cv.shadow(16, 61, 10, 2.4, 66)
    return cv


def dbollard():
    cv = Art(10, 15)
    tube(cv, 4, 7, 26, 12, GRAN, 2)
    ellipse(cv, 10, 7, 6.4, 3.6, lambda nx, ny, x, y: GRAN[5 if nx + ny < -0.3 else 4 if nx < 0.4 else 3])
    for x in range(4, 16):
        f = (x - 4) / 12
        for y, d in ((13, 1), (14, 0), (15, -1)):
            cv.set(x, y, BRASS[max(0, min(4, (3 if f < 0.5 else 2 if f < 0.8 else 1) + d))])
    for x in range(3, 17):
        cv.set(x, 25, GRAN[3 if x < 9 else 1]); cv.set(x, 26, GRAN[1])
    rim(cv, 0.6, 0.35)
    cv.shadow(12, 27, 8, 2.2, 66)
    return cv


def flagpole():
    cv = Art(20, 60)
    box(cv, 7, 108, 18, 6, LIME, 2); box(cv, 10, 104, 12, 5, LIME, 3)
    tube(cv, 14, 6, 104, 4, GRAN, 3)
    ellipse(cv, 16, 4, 3.4, 3.4, lambda nx, ny, x, y: BRASS[4 if nx + ny < -0.4 else 3 if nx + ny < 0.5 else 1])
    U = ramp('#1b2e63', '#28508f', '#3b76bf', '#74aee0')
    for x in range(18, 39):                                 # the flag, with two soft folds
        d = math.sin((x - 18) * 0.42) * 1.6
        for y in range(9, 24):
            s = math.cos((x - 18) * 0.42)
            cv.set(x, int(round(y + d)), U[3 if s > 0.75 else 1 if s < -0.5 else 2])
    for (dx, dy) in [(a, b) for a in range(7) for b in range(7) if abs(a - 3) + abs(b - 3) < 4]:
        cv.set(25 + dx, 13 + dy + int(round(math.sin((7 + dx) * 0.42) * 1.6)), CREAM[4 if dx < 4 else 3])
    for y in range(20, 60, 6):
        cv.set(13, y, GRAN[2])                              # the halyard
    rim(cv, 0.6, 0.35)
    cv.shadow(18, 114, 11, 2.8, 66)
    return cv


# ------------------------------------------------------------------ stalls
def coffee_cart():
    cv = Art(36, 40)
    # the umbrella: eight panels, a scalloped edge, lit from the left
    for y in range(2, 23):
        w = 4 + (y - 2) * 1.55
        for x in range(int(36 - w), int(36 + w) + 1):
            f = (x - 36) / max(1, w)
            seg = int((math.asin(max(-1, min(1, f))) / math.pi + 0.5) * 8)
            R_ = RED if seg % 2 == 0 else CREAM
            q = (3 if f < -0.35 else 2 if f < 0.35 else 1) + (1 if y < 5 else 0) + (0 if seg % 2 == 0 else 1)
            cv.set(x, y, R_[min(4, q)])
    for x in range(3, 70):
        seg = ((x - 3) // 6)
        for k in range(2 + (1 if (x - 3) % 6 in (1, 2, 3, 4) else 0)):
            cv.set(x, 23 + k, (RED if seg % 2 == 0 else CREAM)[2 if k else 1])
    cv.set(35, 0, OAK[4]); cv.set(36, 0, OAK[3]); cv.set(35, 1, OAK[3]); cv.set(36, 1, OAK[2])
    tube(cv, 35, 25, 38, 3, OAK, 2)
    # espresso machine, cups, a cake dome, a jar
    box(cv, 13, 27, 16, 11, GRAN, 3)
    for x in (16, 21, 26):
        cv.set(x, 30, BRASS[3]); cv.set(x, 33, IRON[1]); cv.set(x, 34, IRON[1])
    for x in range(13, 29):
        cv.set(x, 31, GRAN[1])
    for (x, y) in ((43, 32), (43, 35), (47, 35)):
        box(cv, x, y, 3, 3, CREAM, 3)
    ellipse(cv, 57, 35, 6, 6, lambda nx, ny, x, y: None if y > 37 else (WATER[5] if nx + ny < -0.7 else WATER[4]) if ny < -0.35 or abs(nx) > 0.75 else (OAK[3] if (x + y) % 3 else OAK[5]))
    # counter and painted body
    slat(cv, 6, 66, 38, 4, 3, 4)
    for y in range(42, 62):
        for x in range(8, 64):
            f = (x - 8) / 56
            q = 3 if x < 10 or y == 42 else 1 if x > 61 or y > 59 else 2
            cv.set(x, y, PARKG[q])
    for x0 in (12, 47):                                     # side panels
        for y in range(45, 58):
            for x in range(x0, x0 + 13):
                cv.set(x, y, PARKG[1] if y in (45,) or x == x0 else PARKG[3] if y == 57 or x == x0 + 12 else PARKG[2])
        for (dx, dy) in ((4, 7), (5, 6), (6, 5), (7, 6), (8, 7), (5, 8), (6, 8), (7, 8), (6, 9), (6, 7)):
            cv.set(x0 + dx, 45 + dy - 1, BRASS[3])
    box(cv, 28, 44, 16, 15, OAK, 2)                         # the menu board
    for y in range(46, 57):
        for x in range(30, 42):
            cv.set(x, y, IRON[1])
    for (y, w) in ((47, 7), (50, 9), (52, 6), (54, 8)):
        for x in range(31, 31 + w):
            if hash2(x, y, 2) < 0.8:
                cv.set(x, y, CREAM[3] if y > 47 else BRASS[3])
    for cx in (17, 55):                                     # spoked wheels
        for k in range(8):
            a = k * math.pi / 4
            line(cv, cx, 65, cx + math.cos(a) * 5, 65 + math.sin(a) * 5, OAK[3])
        ring(cv, cx, 65, 6.4, IRON[1], IRON[3], 1.9)
        ellipse(cv, cx + 0.5, 65.5, 2, 2, lambda nx, ny, x, y: BRASS[3])
    rim(cv, 0.6, 0.35)
    cv.shadow(39, 72, 32, 3.6, 66)
    return cv


def kiosk():
    cv = Art(36, 42)
    # roof: a shallow hipped top in standing seams, a fascia with the word NEWS
    for y in range(1, 10):
        w = 27 + (y - 1) * 0.9
        for x in range(int(36 - w), int(36 + w)):
            f = (x - 36) / w
            cv.set(x, y, PARKG[(4 if f < -0.2 else 3) if (x % 7) else 2])
    box(cv, 2, 10, 68, 9, PARKG, 1, 2)
    glyph = {'N': ['#..#', '##.#', '#.##', '#..#', '#..#'], 'E': ['####', '#...', '###.', '#...', '####'], 'W': ['#...#', '#...#', '#.#.#', '##.##', '#...#'], 'S': ['.###', '#...', '.##.', '...#', '###.']}
    x = 26
    for ch in 'NEWS':
        for j, row in enumerate(glyph[ch]):
            for i, p in enumerate(row):
                if p == '#':
                    cv.set(x + i, 12 + j, BRASS[3 if j else 4])
        x += len(glyph[ch][0]) + 1
    for x in range(2, 70):                                  # striped awning edge
        for k in range(3 + (1 if (x // 4) % 2 == 0 else 0)):
            cv.set(x, 19 + k, (PARKG[3 - (k > 1)] if (x // 4) % 2 else CREAM[3 - (k > 1)]))
    for y in range(23, 74):                                 # the booth
        for x in range(6, 66):
            cv.set(x, y, PARKG[3 if x < 8 else 1 if x > 62 else 2])
    for y in range(24, 47):                                 # inside: warm, shelves of papers and tins
        for x in range(11, 61):
            cv.set(x, y, (92, 58, 48) if y < 44 else OAK[4 if y == 44 else 3])
    r = Rng(12)
    for y0 in (26, 35):
        for x in range(12, 60):
            cv.set(x, y0 + 8, OAK[2])
        x = 13
        while x < 57:
            w = 3 + int(r.next() * 3)
            P = [RED, WATER, BRASS, PARKG, CREAM][int(r.next() * 5)]
            box(cv, x, y0 + 1 + int(r.next() * 2), w, 7, P, 2)
            x += w + 1
    for y0 in (50, 61):                                     # racks of magazines on the front
        slat(cv, 9, 63, y0 + 8, 3, y0, 3)
        x = 10
        while x < 57:
            P = [RED, WATER, BRASS, CREAM, ramp('#4a2c63', '#8150a0', '#b07fcc', '#ecd0f4', '#ffffff')][int(r.next() * 5)]
            box(cv, x, y0, 6, 8, P, 2)
            for i in range(1, 5):
                cv.set(x + i, y0 + 2, CREAM[4])
            ellipse(cv, x + 3, y0 + 5.5, 1.6, 1.6, lambda nx, ny, xx, yy: P[3])
            x += 8
    box(cv, 5, 73, 62, 3, IRON, 1)
    rim(cv, 0.6, 0.35)
    cv.shadow(39, 76, 34, 3.6, 66)
    return cv


# ------------------------------------------------------------------ the round seat under a square's tree
def tree_seat(front):
    cv = Art(44, 52)
    cx, cy = 44, 84
    RX, RY, IX, IY = 39.5, 14.2, 25, 8.8
    ins = lambda rx, ry, x, y: ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1
    if not front:                                           # the raised bed: a granite kerb, soil, ground cover
        ellipse(cv, cx, cy, IX + 0.5, IY + 0.6, lambda nx, ny, x, y: GRAN[4 if ny < -0.4 or nx < -0.7 else 2] if not ins(21, 6.9, x, y) else ('e1' if hash2(x // 2, y, 3) < 0.6 else 'e0'))
    for y in range(cy - 17, cy + 18):
        for x in range(cx - 41, cx + 42):
            if (y + 0.5 >= cy) != front:
                continue
            if ins(RX, RY, x, y) and not ins(IX, IY, x, y):
                a = math.degrees(math.atan2((y + 0.5 - cy) * RX / RY, x + 0.5 - cx)) % 360
                r_ = math.hypot((x + 0.5 - cx) / RX, (y + 0.5 - cy) / RY)
                q = 4 if (x - cx) < 10 else 3
                if int(a * 2.2) % 26 < 2:
                    q = 1
                elif 0.80 < r_ < 0.835:
                    q -= 1
                if not ins(RX, RY, x, y - 1):
                    q = 5
                cv.set(x, y, OAK[q])
    if front:
        for x in range(cx - 39, cx + 40):
            d = (x + 0.5 - cx) / RX
            if abs(d) < 0.99:
                yb = cy + int(RY * (1 - d * d) ** 0.5)
                for k in range(5):
                    cv.set(x, yb + k, OAK[[3, 2, 2, 1, 0][k]] if x < cx + 14 else OAK[[2, 1, 1, 1, 0][k]])
        for x in (cx - 30, cx - 11, cx + 9, cx + 28):
            yb = cy + int(RY * (1 - ((x - cx) / RX) ** 2) ** 0.5) + 5
            for k in range(5):
                cv.set(x, yb + k, IRON[3]); cv.set(x + 1, yb + k, IRON[1])
    rim(cv, 0.6, 0.4)
    if not front:
        for y in range(cy + 4, cy + 21):
            for x in range(cx - 43, cx + 44):
                d = ((x + 0.5 - cx - 4) / 42) ** 2 + ((y + 0.5 - cy - 7) / 13) ** 2
                if d <= 1 and cv.get(x, y)[3] == 0:
                    cv.set(x, y, 'ink', 64 if d < 0.6 else 38)
        r = Rng(3)
        for _ in range(26):                                 # ground cover in the bed
            a, k = r.next() * 6.283, 0.55 + r.next() * 0.35
            x, y = int(cx + math.cos(a) * 21 * k), int(cy + math.sin(a) * 7 * k)
            for (dx, dy, t) in ((0, 0, 3), (1, 0, 2), (0, -1, 4), (1, 1, 1), (-1, 0, 2)):
                cv.set(x + dx, y + dy, LEAF['box']['summer'][t])
    return cv


# ------------------------------------------------------------------ the plaza's fountain, six frames
FOUNTAIN_FRAMES = 6


def fountain_lg(f, frozen=False):
    cv = Art(72, 54)
    cx, cy = 72, 73
    W = WATER
    ph = f / FOUNTAIN_FRAMES
    # the basin: a wide coping you can sit on, an inner wall in shade, the pool
    for x in range(cx - 68, cx + 69):                       # the front wall
        d = (x + 0.5 - cx) / 68
        if abs(d) >= 1:
            continue
        yb = cy + 27 * (1 - d * d) ** 0.5
        for k in range(9):
            f_ = d
            q = (3 if f_ < -0.35 else 2 if f_ < 0.45 else 1) + (1 if k == 0 else -1 if k == 8 else 0)
            if int((math.asin(d) / math.pi + 0.5) * 22 * 2) % 2 == 0 and int((math.asin(d) / math.pi + 0.5) * 220) % 10 == 0:
                q = 0
            if k in (4,):
                q = min(5, q + 1)
            cv.set(x, int(yb) + k, LIME[max(0, q)])

    def coping(nx, ny, x, y):
        a = math.atan2(ny, nx)
        if int((a + math.pi) / (2 * math.pi) * 28 * 12) % 12 == 0:
            return LIME[1]
        return LIME[5 if ny < -0.2 and nx < 0.2 else 4 if nx < 0.5 else 3]
    ellipse(cv, cx, cy - 1, 68, 27, coping)
    ellipse(cv, cx, cy, 58, 21.5, lambda nx, ny, x, y: LIME[1 if ny < 0 else 3])
    ellipse(cv, cx, cy + 3, 56, 19, lambda nx, ny, x, y: LIME[0])

    def pool(nx, ny, x, y):
        r_ = math.hypot(nx, ny * 1.02)
        if frozen:
            c = (hash2(x // 9, y // 4, 3) < 0.25) + 3
            return SNOW[min(4, c)] if r_ > 0.86 else W[4 if (x + y * 2) % 23 < 2 else 3]
        if r_ > 0.95:
            return W[4]
        w = math.sin(r_ * 24 - ph * 2 * math.pi + math.sin(math.atan2(ny, nx) * 5) * 0.7)   # rings running outward
        if w > 0.86 and r_ > 0.25:
            return W[4 if ny < 0.35 else 3]
        if w > 0.45:
            return W[2]
        return W[1 if ny < -0.35 or r_ < 0.4 else 2 if nx < -0.15 else 1]
    ellipse(cv, cx, cy + 4, 55, 18.4, pool)
    if not frozen:
        r = Rng(31 + f)
        for _ in range(16):                                 # splash where the curtain lands
            a = r.next() * math.pi * 2
            x, y = int(cx + math.cos(a) * (27 + r.next() * 6)), int(cy + 6 + math.sin(a) * (9 + r.next() * 2))
            cv.set(x, y, W[5]); cv.set(x + 1, y, W[4]); cv.set(x, y - 1, W[5] if r.next() < 0.4 else W[4])

    def bowl(y, rx, ry, depth):
        """A carved bowl on its stem, water brimming, a curtain falling from its lip."""
        for k in range(depth):
            w = rx * (1 - (k / depth) ** 1.6 * 0.72)
            for x in range(int(cx - w), int(cx + w) + 1):
                d = (x - cx) / w
                yy = int(y + ry * max(0, 1 - d * d) ** 0.5 * (1 - k / depth * 0.7)) + k
                q = (4 if d < -0.4 else 3 if d < 0.2 else 2 if d < 0.65 else 1) - (1 if k > depth * 0.5 else 0)
                if (int(d * 9 + 20) % 2) and k > 1:
                    q -= 1
                cv.set(x, yy, LIME[max(0, q)])
        ellipse(cv, cx, y, rx, ry, lambda nx, ny, x, yy: LIME[5 if ny < 0 or nx < -0.3 else 4])
        ellipse(cv, cx, y + 0.5, rx - 3, ry - 1.4, (lambda nx, ny, x, yy: SNOW[4 if nx < 0.3 else 3]) if frozen else (lambda nx, ny, x, yy: W[4 if (nx * 7 + ny * 5 + ph * 6) % 3 < 0.7 else 3]))

    def curtain(y0, rx, ry, y1):
        for x in range(int(cx - rx) + 1, int(cx + rx)):
            d = (x - cx) / rx
            ys = y0 + ry * max(0, 1 - d * d) ** 0.5
            h = y1 + ry * 1.5 * max(0, 1 - d * d) ** 0.5
            col = hash2(x // 2, 5, 7)
            if frozen:
                L = int((h - ys) * (0.25 + 0.7 * hash2(x // 3, 1, 9)))
                if hash2(x // 3, 2, 4) < 0.62:
                    for k in range(L):
                        cv.set(x, int(ys) + k, SNOW[4 if x % 3 == 0 else 2])
                continue
            if col < 0.34 and abs(d) < 0.93:
                continue                                    # gaps between the strands, so the bowl's stem shows
            for yy in range(int(ys), int(h)):
                s = (yy * 0.085 - ph + col * 7) % 1
                cv.set(x, yy, W[5 if s < 0.12 else 4 if s < 0.42 or x % 2 == 0 and s < 0.7 else 3])
    # stem, lower bowl, upper stem, upper bowl, jet
    for (y0, y1, w) in ((46, 78, 7), (24, 44, 4)):
        for y in range(y0, y1):
            ww = w + (2 if (y - y0) % 14 < 3 else 0) + (3 if y > y1 - 4 else 0)
            for x in range(cx - ww, cx + ww):
                d = (x - cx) / ww
                cv.set(x, y, LIME[5 if d < -0.7 else 4 if d < -0.2 else 3 if d < 0.3 else 2 if d < 0.7 else 1])
    bowl(44, 27, 8, 10)
    curtain(47, 27, 6, 72)
    bowl(21, 14, 4.4, 7)
    curtain(23, 14, 3.4, 42)
    if frozen:
        for y in range(8, 21):
            w = (y - 6) // 3
            for x in range(cx - w, cx + w):
                cv.set(x, y, SNOW[4 if x < cx else 2])
    else:
        jh = [13, 15, 16, 15, 14, 12][f]
        for y in range(20 - jh, 21):                        # the jet, and the drops that fall away from it
            k = (20 - y) / jh
            w = 2 if k < 0.8 else 1
            for x in range(cx - w, cx + w):
                cv.set(x, y, W[5 if x < cx else 4])
        for i in range(9):
            t = (ph + i / 9) % 1
            s = -1 if i % 2 else 1
            x = cx + s * (1 + t * (5 + i % 4 * 2))
            y = 20 - jh + (t * t * 1.6 - t * 0.7) * 20
            cv.set(int(x), int(y), W[5]); cv.set(int(x), int(y) + 1, W[4])
    rim(cv, 0.6, 0.35)
    cv.shadow(cx + 4, 104, 66, 4.4, 60)
    return cv


# ------------------------------------------------------------------ the statue on Harbor Park's green
def statue():
    """The legendary field engineer: an invented figure in bronze, coat blown back, laptop open on one arm, the other
    hand raised to point at what needs fixing, a satchel, field boots, on a stepped plinth with a brass plaque."""
    cv = Art(48, 74)
    c = 48
    B, G = BRONZE, GRAN
    gy = 138
    # plinth: two steps, a die with a moulded cap, a plaque and a carved compass
    for (y, w, h, t) in ((gy - 8, 38, 9, 3), (gy - 16, 31, 9, 3)):
        for yy in range(y, y + h):
            for x in range(c - w, c + w):
                f = (x - c + w) / (2 * w)
                q = 5 if yy < y + 3 else (t if f < 0.7 else t - 1)
                if yy >= y + 3 and (x + (0 if h % 2 else 9)) % 19 == 0:
                    q = 1
                if yy == y + h - 1:
                    q = 1
                cv.set(x, yy, G[q])
    for yy in range(gy - 50, gy - 15):
        w = 23 if gy - 47 < yy < gy - 20 else 26
        for x in range(c - w, c + w):
            f = (x - c + w) / (2 * w)
            q = 4 if f < 0.1 else 3 if f < 0.72 else 2
            if yy in (gy - 50, gy - 49, gy - 20):
                q = min(5, q + 1)
            elif yy in (gy - 47, gy - 16):
                q = 1
            elif hash2(x // 3, yy // 2, 7) < 0.10:
                q -= 1
            cv.set(x, yy, G[q])
    for yy in range(gy - 43, gy - 23):                      # the plaque
        for x in range(c - 17, c + 17):
            e = x in (c - 17, c + 16) or yy in (gy - 43, gy - 24)
            cv.set(x, yy, BRASS[1] if e else BRASS[3 if x + yy < c + gy - 40 else 2])
    for j, (y, a, b) in enumerate(((gy - 40, -10, 10), (gy - 39, -10, 10), (gy - 36, -13, 13), (gy - 33, -12, 11), (gy - 30, -13, 12), (gy - 27, -7, 7))):
        for x in range(c + a, c + b):
            if (x + j * 5) % 6 != 0:
                cv.set(x, y, BRASS[0] if j < 2 else BRASS[1])
    for (x, y) in ((c - 15, gy - 41), (c + 14, gy - 41), (c - 15, gy - 26), (c + 14, gy - 26)):
        cv.set(x, y, BRASS[4])
    # the figure, feet on the cap
    fy = gy - 50
    ellipse(cv, c, fy, 20, 4, lambda nx, ny, x, y: B[2 if ny > 0.2 else 3])      # its own bronze base
    poly(cv, [(c + 2, fy - 38), (c + 13, fy - 34), (c + 20, fy - 12), (c + 23, fy - 7), (c + 15, fy - 6), (c + 5, fy - 14)], B, 1)          # coat tail, blown back
    poly(cv, [(c - 9, fy - 24), (c - 1, fy - 24), (c - 2, fy - 9), (c - 4, fy), (c - 13, fy), (c - 11, fy - 9)], B, 3)                    # leading leg
    poly(cv, [(c, fy - 24), (c + 8, fy - 24), (c + 10, fy - 10), (c + 12, fy), (c + 4, fy), (c + 3, fy - 10)], B, 2)                      # back leg
    for (x0, t) in ((c - 15, 3), (c + 3, 2)):               # boots
        poly(cv, [(x0 + 2, fy - 7), (x0 + 11, fy - 7), (x0 + 12, fy + 1), (x0 - 1, fy + 1), (x0, fy - 2)], B, t)
        for x in range(x0 + 2, x0 + 11):
            cv.set(x, fy - 7, B[4])
    poly(cv, [(c - 9, fy - 48), (c + 8, fy - 48), (c + 11, fy - 34), (c + 10, fy - 17), (c + 2, fy - 15), (c, fy - 22), (c - 3, fy - 14), (c - 13, fy - 16), (c - 11, fy - 34)], B, 3)    # the coat
    for y in range(fy - 46, fy - 16):                       # its opening, buttons and belt
        cv.set(c - 1 + (fy - 30 - y) // 12, y, B[1])
        if y % 6 == 0:
            cv.set(c - 4, y, B[5])
    for x in range(c - 11, c + 10):
        cv.set(x, fy - 31, B[1]); cv.set(x, fy - 30, B[4 if x < c else 2])
    poly(cv, [(c - 7, fy - 49), (c - 1, fy - 40), (c - 5, fy - 38), (c - 9, fy - 47)], B, 5, False)                                        # lapels
    poly(cv, [(c + 6, fy - 49), (c, fy - 40), (c + 4, fy - 38), (c + 8, fy - 47)], B, 2, False)
    line(cv, c + 7, fy - 48, c - 10, fy - 26, B[0], 2); line(cv, c + 6, fy - 48, c - 11, fy - 26, B[4])                                    # satchel strap
    poly(cv, [(c - 17, fy - 28), (c - 8, fy - 28), (c - 7, fy - 17), (c - 17, fy - 17)], B, 2)                                             # the satchel
    for x in range(c - 17, c - 8):
        cv.set(x, fy - 28, B[4]); cv.set(x, fy - 23, B[1])
    cv.set(c - 13, fy - 22, B[5]); cv.set(c - 12, fy - 22, B[5])
    # right arm (our left) raised, pointing ahead
    poly(cv, [(c - 9, fy - 48), (c - 6, fy - 42), (c - 19, fy - 50), (c - 21, fy - 55)], B, 4)
    poly(cv, [(c - 21, fy - 55), (c - 17, fy - 51), (c - 29, fy - 64), (c - 32, fy - 62)], B, 4)
    for (dx, dy, t) in ((-31, -65, 4), (-30, -65, 5), (-32, -66, 5), (-31, -66, 4), (-33, -67, 5), (-34, -68, 5), (-35, -69, 5), (-30, -66, 3), (-29, -65, 3), (-29, -63, 2), (-30, -64, 3), (-31, -64, 3)):
        cv.set(c + dx, fy + dy, B[t])
    # left arm bent, the open laptop on the forearm
    poly(cv, [(c + 7, fy - 48), (c + 12, fy - 45), (c + 15, fy - 33), (c + 10, fy - 32)], B, 2)
    poly(cv, [(c + 14, fy - 35), (c + 15, fy - 31), (c + 1, fy - 32), (c + 2, fy - 36)], B, 3)
    poly(cv, [(c, fy - 37), (c + 17, fy - 37), (c + 19, fy - 34), (c - 1, fy - 34)], B, 5, False)
    poly(cv, [(c + 4, fy - 48), (c + 19, fy - 49), (c + 18, fy - 38), (c + 2, fy - 38)], B, 2)
    for y in range(fy - 47, fy - 39):
        for x in range(c + 5, c + 17):
            cv.set(x, y, VERD[1])
    for (x, y, w) in ((c + 6, fy - 46, 5), (c + 8, fy - 44, 7), (c + 8, fy - 42, 4), (c + 6, fy - 40, 6)):   # lines of code
        for i in range(w):
            cv.set(x + i, y, VERD[4 if i < 3 else 3])
    # head: short hair swept by the wind, a headset, looking where the hand points
    poly(cv, [(c - 4, fy - 53), (c + 3, fy - 53), (c + 3, fy - 47), (c - 3, fy - 47)], B, 2)
    ellipse(cv, c - 1, fy - 58, 7, 8, lambda nx, ny, x, y: B[5 if nx < -0.5 and ny < 0.3 else 4 if nx < 0.1 else 3 if nx < 0.55 else 2])
    for (pts, t) in (([(c - 7, fy - 63), (c - 3, fy - 68), (c + 5, fy - 68), (c + 12, fy - 64), (c + 10, fy - 60), (c + 9, fy - 53), (c + 5, fy - 53), (c + 4, fy - 60), (c - 2, fy - 63)], 2),
                     ([(c - 5, fy - 66), (c + 2, fy - 69), (c + 8, fy - 67), (c, fy - 65)], 4)):
        poly(cv, pts, B, t)
    for (dx, dy, t) in ((-6, -59, 1), (-5, -59, 1), (-2, -59, 1), (-1, -59, 1), (-8, -57, 4), (-7, -56, 3), (-5, -53, 2), (-4, -53, 2), (-3, -53, 2)):   # brow, nose, mouth
        cv.set(c + dx, fy + dy, B[t])
    for (dx, dy) in ((4, -58), (5, -58), (4, -57), (5, -57), (4, -56), (5, -56)):
        cv.set(c + dx, fy + dy, B[0])
    line(cv, c + 3, fy - 55, c - 3, fy - 51, B[0])
    # weather: verdigris in the folds and under the edges
    r = Rng(77)
    for _ in range(420):
        x, y = c - 34 + int(r.next() * 60), fy - 66 + int(r.next() * 68)
        p = cv.get(x, y)
        if p[3] == 255 and tuple(p[:3]) in (B[1], B[2]) and hash2(x // 3, y // 4, 3) < 0.45:
            cv.set(x, y, VERD[1 if tuple(p[:3]) == B[1] else 2])
    rim(cv, 0.6, 0.35)
    cv.shadow(c + 6, gy + 1, 42, 5, 60)
    return cv


def build(add, foot):
    def a(name, cv, row, h, collide, anim=None, winter=True, sn=(0.8, 3)):
        add(name, cv, (0.5, (row + 1) / h), collide, anim)
        if winter:
            w = cv.copy()
            snow_on(w, len(name) * 7, *sn)
            add(name + '@winter', w, (0.5, (row + 1) / h), collide, [n + '@winter' for n in anim] if anim else None)
    a('bench', bench(), 18, 20, {'x': 2, 'y': 12, 'w': 28, 'h': 6})
    a('bench_n', bench_n(), 18, 20, {'x': 2, 'y': 12, 'w': 28, 'h': 6})
    for s in 'we':
        a('bench_' + s, bench_side(s), 31, 34, {'x': 2, 'y': 6, 'w': 10, 'h': 25})
    for n, b in (('bike_rack', [0, 1, None]), ('bike_rack_b', [2, None, 3]), ('bike_rack_c', [4, 5, 0])):
        a(n, bike_rack(b), 18, 20, {'x': 2, 'y': 13, 'w': 42, 'h': 5}, sn=(0.3, 1))
    for n, b in (('bike_rack_v', [1, 3]), ('bike_rack_v_b', [None, 2])):
        a(n, bike_rack_v(b), 36, 38, {'x': 2, 'y': 6, 'w': 12, 'h': 30}, sn=(0.3, 1))
    lc = {'x': 9, 'y': 39, 'w': 6, 'h': 4}
    for k in ('lamp', 'iron', 'basket', 'banner'):
        n = 'lamp' if k == 'lamp' else 'lamp_' + k
        for lit in (False, True):
            m = n + ('_lit' if lit else '')
            for s in ('summer', 'spring', 'fall', 'winter') if k == 'basket' else ('summer', 'winter'):
                cv = lamp(k, lit, s)
                if s == 'winter':
                    snow_on(cv, 9, 0.85, 3)
                add(m if s == 'summer' else f'{m}@{s}', cv, (0.5, 43 / 46), lc)
            cv = lamp(k, lit, 'winter')
            wreath(cv, 24, 36 if k != 'basket' else 56)
            snow_on(cv, 9, 0.85, 3)
            add(f'{m}@winter_holiday', cv, (0.5, 43 / 46), lc)
    a('bin', bin_(), 16, 17, {'x': 1, 'y': 12, 'w': 10, 'h': 4})
    a('hydrant', hydrant(), 13, 15, {'x': 2, 'y': 10, 'w': 8, 'h': 4})
    a('mailbox', mailbox(), 20, 22, {'x': 2, 'y': 16, 'w': 10, 'h': 5})
    a('wayfinder', wayfinder(), 30, 32, {'x': 4, 'y': 27, 'w': 6, 'h': 4})
    a('dbollard', dbollard(), 13, 15, {'x': 2, 'y': 10, 'w': 6, 'h': 3})
    a('flagpole', flagpole(), 57, 60, {'x': 4, 'y': 53, 'w': 8, 'h': 4})
    a('coffee_cart', coffee_cart(), 36, 40, {'x': 3, 'y': 26, 'w': 30, 'h': 10})
    a('kiosk', kiosk(), 37, 42, {'x': 2, 'y': 28, 'w': 32, 'h': 10})
    a('tree_seat', tree_seat(False), 50, 52, {'x': 3, 'y': 36, 'w': 38, 'h': 14})
    a('tree_seat_front', tree_seat(True), 50, 52, None)
    names = [f'fountain_lg_{i}' for i in range(FOUNTAIN_FRAMES)]
    ice = fountain_lg(0, True)
    snow_on(ice, 3, 0.8, 3)
    for i, n in enumerate(names):
        add(n, fountain_lg(i), (0.5, 53 / 54), {'x': 3, 'y': 24, 'w': 66, 'h': 28}, names)
        add(n + '@winter', ice, (0.5, 53 / 54), {'x': 3, 'y': 24, 'w': 66, 'h': 28}, names)
    a('statue', statue(), 69, 74, {'x': 6, 'y': 58, 'w': 36, 'h': 13})


if __name__ == '__main__':                                  # python3 tools/art/furniture.py OUT.png
    import sys
    from PIL import Image
    items = []
    build(lambda n, cv, *r: items.append(cv), None)
    K, WIDE = 3, 2100
    im = Image.new('RGBA', (WIDE, 2400), (205, 190, 164, 255))
    x = y = h = 0
    for cv in items:
        if x + cv.w * K > WIDE:
            x, y, h = 0, y + h + 8, 0
        im.alpha_composite(cv.scaled(K), (x, y)); x += cv.w * K + 8; h = max(h, cv.h * K)
    im.crop((0, 0, WIDE, y + h)).save(sys.argv[1])
