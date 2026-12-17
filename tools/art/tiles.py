"""16x16 terrain and interior tiles. Every tile is seamless with itself and its variants."""
from pix import Canvas, hash2, Rng, blob

T = 16


def tile():
    return Canvas(T, T)


# ------------------------------------------------------------------ grass ---
TUFTS = [
    (["d.d", ".d."], 3, 2),
    (["d...d", ".d.d."], 5, 2),
    (["l.", "d."], 2, 2),
    ([".l.", "d.d"], 3, 2),
]


def grass(seed, base='g3', dark='g2', light='g4', n=4, flowers=0):
    cv = tile()
    cv.rect(0, 0, T, T, base)
    r = Rng(seed * 7 + 11)
    placed = []
    tries = 0
    while len(placed) < n and tries < 60:
        tries += 1
        rows, w, h = TUFTS[r.int(0, len(TUFTS) - 1)]
        x, y = r.int(0, T - w), r.int(0, T - h)
        if any(abs(x - px) < 5 and abs(y - py) < 4 for px, py in placed):
            continue
        placed.append((x, y))
        cv.map(x, y, rows, {'d': dark, 'l': light})
    # a few single highlight specks give the lawn some sparkle
    for i in range(2):
        x, y = r.int(0, T - 1), r.int(0, T - 1)
        if cv.name(x, y) == base:
            cv.set(x, y, light)
    fl = [('k1', 'white'), ('y3', 'y2'), ('white', 'y2'), ('u4', 'white')]
    for i in range(flowers):
        x, y = r.int(1, T - 3), r.int(1, T - 3)
        petal, centre = fl[(seed + i) % len(fl)]
        cv.set(x + 1, y, petal)
        cv.set(x, y + 1, petal)
        cv.set(x + 2, y + 1, petal)
        cv.set(x + 1, y + 2, petal)
        cv.set(x + 1, y + 1, centre)
        cv.set(x + 1, y + 3, dark)
    return cv


def path(seed):
    """Packed gravel path for parks."""
    cv = tile()
    cv.rect(0, 0, T, T, 'c2')
    r = Rng(seed * 13 + 5)
    for i in range(7):
        x, y = r.int(0, T - 2), r.int(0, T - 1)
        cv.set(x, y, 'c1')
        cv.set(x + 1, y, 'c3' if i % 2 else 'c1')
    for i in range(3):
        x, y = r.int(0, T - 1), r.int(0, T - 1)
        cv.set(x, y, 'c4')
    return cv


# --------------------------------------------------------------- sidewalk ---
def slab(cv, x, y, w, h, base='c3', joint='c1', hi='c4', lo='c2'):
    cv.rect(x, y, w, h, base)
    cv.hline(x, y, w, joint)
    cv.vline(x, y, h, joint)
    cv.hline(x + 1, y + 1, w - 2, hi)
    cv.vline(x + 1, y + 1, h - 2, hi)
    cv.hline(x + 1, y + h - 1, w - 1, lo)
    cv.vline(x + w - 1, y + 1, h - 1, lo)


def sidewalk(seed=0):
    """One large concrete slab per tile; joints only on the top/left edge."""
    cv = tile()
    cv.rect(0, 0, T, T, 'c3')
    cv.hline(0, 0, T, 'c2')
    cv.vline(0, 0, T, 'c2')
    cv.hline(1, 1, T - 1, 'c4')
    cv.vline(1, 1, T - 1, 'c4')
    r = Rng(seed * 31 + 3)
    for i in range(3):  # faint aggregate specks
        x, y = r.int(3, 14), r.int(3, 14)
        cv.set(x, y, 'c2')
    if seed == 4:  # hairline crack
        for (x, y) in [(5, 4), (6, 5), (6, 6), (7, 7), (8, 7), (9, 8)]:
            cv.set(x, y, 'c1')
    if seed == 5:  # a tiny weed in the joint
        cv.set(0, 9, 'g2')
        cv.set(1, 8, 'g3')
        cv.set(1, 10, 'g2')
        cv.set(2, 9, 'g3')
    if seed == 6:  # old stain
        cv.ellipse(9, 10, 3, 2, 'c2')
        cv.set(8, 9, 'c3')
    return cv


def sidewalk_edges(sides):
    """Sidewalk with a granite curb band on the given sides (n/s/e/w).
    North/west curbs show their lit top surface; south shows the curb's
    vertical face (visible from the 3/4 camera); east shows the shaded lip."""
    cv = sidewalk(0)
    if 'n' in sides:
        cv.hline(0, 0, T, 's1')
        cv.hline(0, 1, T, 's5')
        cv.hline(0, 2, T, 's4')
        cv.hline(0, 3, T, 's3')
    if 's' in sides:
        cv.hline(0, 12, T, 's5')
        cv.hline(0, 13, T, 's4')
        cv.hline(0, 14, T, 's2')
        cv.hline(0, 15, T, 's1')
    if 'w' in sides:
        cv.vline(0, 0, T, 's1')
        cv.vline(1, 0, T, 's5')
        cv.vline(2, 0, T, 's4')
        cv.vline(3, 0, T, 's3')
    if 'e' in sides:
        cv.vline(12, 0, T, 's4')
        cv.vline(13, 0, T, 's3')
        cv.vline(14, 0, T, 's2')
        cv.vline(15, 0, T, 's1')
    # granite curb joints every 8 px so long curbs aren't one flat strip
    for x in (0, 8):
        if 'n' in sides:
            cv.vline(x, 1, 3, 's2')
        if 's' in sides:
            cv.vline(x, 12, 3, 's3')
    for y in (0, 8):
        if 'w' in sides:
            cv.hline(1, y, 3, 's2')
        if 'e' in sides:
            cv.hline(12, y, 3, 's2')
    # corners: round the outer corner by one pixel
    if 'n' in sides and 'w' in sides:
        cv.set(0, 0, 's0')
        cv.set(1, 1, 's4')
    if 'n' in sides and 'e' in sides:
        cv.set(15, 0, 's0')
        cv.set(14, 1, 's3')
    if 's' in sides and 'w' in sides:
        cv.set(0, 15, 's0')
        cv.set(1, 13, 's4')
    if 's' in sides and 'e' in sides:
        cv.set(15, 15, 's0')
        cv.set(14, 14, 's1')
    return cv


# ------------------------------------------------------------------- road ---
def road(seed=0):
    cv = tile()
    cv.rect(0, 0, T, T, 's1')
    r = Rng(seed * 17 + 1)
    for i in range(5):
        x, y = r.int(0, T - 2), r.int(0, T - 1)
        cv.set(x, y, 's0')
        if i % 2:
            cv.set(x + 1, y, 's0')
    for i in range(3):
        x, y = r.int(0, T - 1), r.int(0, T - 1)
        cv.set(x, y, 's2')
    if seed == 2:  # patched asphalt (rare variant)
        cv.rect(4, 5, 6, 4, 's0')
        cv.hline(4, 5, 6, 'ink2')
        cv.set(9, 8, 's2')
    if seed == 3:  # manhole cover
        cv.ellipse(8, 8, 4, 3, 's0')
        cv.ellipse(8, 8, 3, 2, 's2')
        cv.hline(6, 8, 5, 's0')
        cv.hline(5, 6, 6, 's0')
        cv.set(7, 7, 's3')
    return cv


def road_line(horizontal):
    cv = road(0)
    if horizontal:
        cv.rect(3, 7, 10, 2, 'y2')
        cv.hline(3, 8, 10, 'y1')
    else:
        cv.rect(7, 3, 2, 10, 'y2')
        cv.vline(8, 3, 10, 'y1')
    return cv


def crosswalk(horizontal):
    """crosswalk_h sits on a horizontal road (stripes run along traffic)."""
    cv = road(1)
    if horizontal:
        for y in (1, 9):
            cv.rect(1, y, 14, 5, 's5')
            cv.hline(1, y + 4, 14, 's4')
            cv.set(1, y, 's4')
            cv.set(6, y + 2, 's4')
            cv.set(11, y + 1, 's4')
    else:
        for x in (1, 9):
            cv.rect(x, 1, 5, 14, 's5')
            cv.vline(x + 4, 1, 14, 's4')
            cv.set(x + 2, 5, 's4')
            cv.set(x + 1, 11, 's4')
    return cv


def road_curb(side, drain=False):
    cv = road(0)
    if side == 'n':  # curb above casts a shadow onto the road
        cv.hline(0, 0, T, 'ink2')
        cv.hline(0, 1, T, 's0')
        cv.hline(0, 2, T, 's0')
        if drain:  # storm drain grille (rare variant)
            cv.rect(9, 1, 6, 2, 'ink')
            for x in (10, 12, 14):
                cv.set(x, 1, 's1')
    elif side == 's':
        cv.hline(0, 14, T, 's0')
        cv.hline(0, 15, T, 'ink2')
    elif side == 'w':
        cv.vline(0, 0, T, 'ink2')
        cv.vline(1, 0, T, 's0')
        cv.vline(2, 0, T, 's0')
    elif side == 'e':
        cv.vline(14, 0, T, 's0')
        cv.vline(15, 0, T, 'ink2')
    return cv


# ------------------------------------------------------------------ plaza ---
def plaza(seed=0):
    """Large warm flagstones laid in offset rows (period 16 so rows tile)."""
    cv = tile()
    r = Rng(seed * 5 + 9)
    rows = [(0, 8, [0, 10]), (8, 8, [5, 13])]
    for (y, h, cuts) in rows:
        for i, x0 in enumerate(cuts):
            x1 = cuts[(i + 1) % len(cuts)] + (16 if i + 1 == len(cuts) else 0)
            base = r.pick(['c3', 'c3', 'c3', 'c2'])
            for x in range(x0, x1):
                xx = x % 16
                cv.vline(xx, y, h, base)
                cv.set(xx, y, 'c1')
                cv.set(xx, y + 1, 'c4' if base == 'c3' else 'c3')
            cv.vline(x0 % 16, y, h, 'c1')
            cv.vline((x0 + 1) % 16, y + 1, h - 1, 'c4' if base == 'c3' else 'c3')
            sx = (x0 + 3 + r.int(0, 3)) % 16
            cv.set(sx, y + 4 + r.int(0, 2), 'c2')
    return cv


def plaza_trim():
    cv = tile()
    for y in (0, 8):
        for x in (0, 8):
            cv.rect(x, y, 8, 8, 's3')
            cv.hline(x, y, 8, 's1')
            cv.vline(x, y, 8, 's1')
            cv.hline(x + 1, y + 1, 6, 's4')
            cv.vline(x + 1, y + 1, 6, 's4')
            cv.hline(x + 1, y + 7, 7, 's2')
            cv.vline(x + 7, y + 1, 7, 's2')
    return cv


# ------------------------------------------------------------------ water ---
def water(seed=0):
    cv = tile()
    cv.rect(0, 0, T, T, 'u2')
    r = Rng(seed * 23 + 7)
    # darker swell bands
    for i in range(2):
        x, y = r.int(0, 10), r.int(1, 14)
        cv.hline(x, y, 6, 'u1')
    # light ripples: short arcs with a bright centre
    for i in range(3):
        x, y = r.int(0, 11), r.int(0, 14)
        cv.hline(x, y, 4, 'u3')
        cv.set(x + 1, y, 'u4')
        cv.set(x - 1, y + 1, 'u3')
        cv.set(x + 4, y + 1, 'u3')
    return cv


# ------------------------------------------------------------ hedge/fence ---
def hedge():
    """A clipped hedge row seen in 3/4: leafy top surface, darker front face."""
    cv = tile()
    cv.rect(0, 0, T, T, 'g3')
    # top surface: clumps that wrap horizontally (period 16) so rows tile
    circles = []
    for ox in (-16, 0, 16):
        for (cx, cy, rr) in [(3, 4, 4.2), (10, 3, 4.4), (15, 5, 3.6), (7, 7, 3.8), (13, 8, 3.4), (1, 9, 3.2)]:
            circles.append((cx + ox, cy, rr))
    blob(cv, circles, ['g1', 'g2', 'g3', 'g4'], cuts=(-0.5, -0.05, 0.45), wl=0.8, wg=0.0)
    # front face
    cv.rect(0, 11, T, 4, 'g1')
    for x in range(0, T, 3):
        cv.set(x, 11, 'g2')
        cv.set((x + 1) % T, 13, 'g0')
    cv.hline(0, 15, T, 'g0')
    return cv


def fence(horizontal):
    """White picket fence over lawn."""
    cv = grass(91, n=2)
    if horizontal:
        cv.hline(0, 12, T, 'g2')  # shadow on grass
        for x in (1, 5, 9, 13):
            cv.rect(x, 3, 2, 10, 'white')
            cv.set(x, 3, 's4')
            cv.set(x + 1, 3, 's4')
            cv.vline(x + 1, 4, 9, 's4')
            cv.set(x, 2, 's4')
        cv.rect(0, 6, T, 1, 'white')
        cv.rect(0, 10, T, 1, 'white')
        cv.hline(0, 7, T, 's3')
        cv.hline(0, 11, T, 's3')
        for x in (1, 5, 9, 13):  # pickets in front of rails
            cv.rect(x, 6, 1, 1, 'white')
            cv.rect(x, 10, 1, 1, 'white')
    else:
        # a fence running north-south: posts every 8 px joined by two rails
        cv.vline(10, 0, T, 'g2')
        cv.vline(6, 0, T, 's4')
        cv.vline(7, 0, T, 'white')
        cv.vline(8, 0, T, 's3')
        cv.vline(9, 0, T, 's3')
        for y in (1, 9):
            cv.rect(5, y, 5, 6, 'white')
            cv.rect(5, y, 5, 1, 's5')
            cv.vline(9, y + 1, 5, 's4')
            cv.hline(5, y + 6, 5, 's3')
            cv.vline(10, y + 2, 5, 'g1')
    return cv


# ------------------------------------------------------- street details ---
def sidewalk_pit():
    """Sidewalk slab with a square tree pit: concrete lip, dark soil, a few sprouts.
    The street tree's trunk stands in the middle of it."""
    cv = sidewalk(0)
    cv.rect(2, 3, 12, 11, 'c1')        # lip (shadow side)
    cv.hline(2, 13, 12, 'c4')          # lit near lip
    cv.vline(13, 4, 9, 'c2')
    cv.rect(3, 4, 10, 9, 'w1')         # soil
    cv.hline(3, 4, 10, 'w0')           # far wall in shadow
    cv.vline(3, 5, 7, 'w0')
    for (x, y) in [(5, 7), (9, 9), (11, 6), (6, 11)]:
        cv.set(x, y, 'w2')
    for (x, y) in [(4, 10), (11, 11), (12, 8)]:
        cv.set(x, y, 'g2')
        cv.set(x, y - 1, 'g3')
    return cv


def sidewalk_ramp(sides, edge=''):
    """Curb ramp: a slab with a yellow tactile warning strip on the side(s) that meet a crosswalk.
    `edge` adds the granite edge where the slab also borders a lawn."""
    cv = sidewalk_edges(edge) if edge else sidewalk(0)

    def dome(x, y):
        cv.set(x, y, 'y3')
        cv.set(x + 1, y + 1, 'y1')

    if 'n' in sides:
        cv.rect(0, 1, T, 3, 'y2')
        for x in range(1, T, 3):
            dome(x, 1)
    if 's' in sides:
        cv.rect(0, 12, T, 3, 'y2')
        for x in range(1, T, 3):
            dome(x, 12)
    if 'w' in sides:
        cv.rect(1, 0, 3, T, 'y2')
        for y in range(1, T, 3):
            dome(1, y)
    if 'e' in sides:
        cv.rect(12, 0, 3, T, 'y2')
        for y in range(1, T, 3):
            dome(12, y)
    return cv


def road_stop(curb, bar):
    """Road tile along the curb with a white stop line on the side that faces the crosswalk."""
    cv = road_curb(curb)
    if bar == 'w':
        cv.rect(1, 3 if curb == 'n' else 0, 2, 13 if curb == 'n' else 14, 's5')
        cv.vline(2, 3 if curb == 'n' else 0, 13 if curb == 'n' else 14, 's4')
    elif bar == 'e':
        cv.rect(13, 3 if curb == 'n' else 0, 2, 13 if curb == 'n' else 14, 's5')
        cv.vline(14, 3 if curb == 'n' else 0, 13 if curb == 'n' else 14, 's4')
    elif bar == 's':
        x0, w = (3, 13) if curb == 'w' else (0, 14)
        cv.rect(x0, 13, w, 2, 's5')
        cv.hline(x0, 14, w, 's4')
    elif bar == 'n':
        x0, w = (3, 13) if curb == 'w' else (0, 14)
        cv.rect(x0, 1, w, 2, 's5')
        cv.hline(x0, 2, w, 's4')
    return cv


def water_edge(sides):
    """Pond water with stone coping on the sides that meet land. North and west copings cast a
    shadow onto the water (light from the top-left); south and east show their lit inner face."""
    cv = water(0)
    if 'n' in sides:
        cv.hline(0, 3, T, 'u1')
    if 'w' in sides:
        cv.vline(3, 0, T, 'u1')
    if 'n' in sides:
        cv.hline(0, 0, T, 's3')
        cv.hline(0, 1, T, 's5')
        cv.hline(0, 2, T, 's2')
        for x in (0, 8):
            cv.set(x, 1, 's3')
    if 's' in sides:
        cv.hline(0, 12, T, 's5')
        cv.hline(0, 13, T, 's4')
        cv.hline(0, 14, T, 's3')
        cv.hline(0, 15, T, 's1')
        for x in (0, 8):
            cv.vline(x, 13, 2, 's2')
    if 'w' in sides:
        cv.vline(0, 0, T, 's3')
        cv.vline(1, 0, T, 's5')
        cv.vline(2, 0, T, 's2')
        for y in (0, 8):
            cv.set(1, y, 's3')
    if 'e' in sides:
        cv.vline(12, 0, T, 's5')
        cv.vline(13, 0, T, 's4')
        cv.vline(14, 0, T, 's3')
        cv.vline(15, 0, T, 's1')
        for y in (0, 8):
            cv.hline(13, y, 2, 's2')
    # corners: square the coping where two sides meet
    if 'n' in sides and 'w' in sides:
        cv.rect(0, 0, 3, 3, 's4')
        cv.set(0, 0, 's2')
        cv.hline(2, 2, 1, 's2')
    if 'n' in sides and 'e' in sides:
        cv.rect(12, 0, 4, 3, 's4')
        cv.vline(15, 0, 3, 's1')
        cv.hline(12, 2, 3, 's2')
    if 's' in sides and 'w' in sides:
        cv.rect(0, 12, 3, 4, 's4')
        cv.hline(0, 15, 3, 's1')
        cv.vline(2, 12, 3, 's2')
    if 's' in sides and 'e' in sides:
        cv.rect(12, 12, 4, 4, 's4')
        cv.hline(12, 15, 4, 's1')
        cv.vline(15, 12, 4, 's1')
    return cv


def side_sets():
    """Every non-empty subset of n/s/e/w, named in n-s-e-w order."""
    out = []
    for m in range(1, 16):
        out.append(''.join(c for i, c in enumerate('nsew') if m >> i & 1))
    return out


# ------------------------------------------------------------- interiors ---
def floor_wood(seed=0):
    cv = tile()
    r = Rng(seed * 3 + 2)
    for row in range(4):
        y = row * 4
        cut = (row * 7 + seed * 5) % 16
        for seg in range(2):
            x0 = (cut + seg * 8) % 16
            tone = r.pick(['w3', 'w3', 'w2', 'w4'])
            for x in range(8):
                xx = (x0 + x) % 16
                cv.set(xx, y, tone)
                cv.set(xx, y + 1, tone)
                cv.set(xx, y + 2, tone)
                cv.set(xx, y + 3, 'w1')
            cv.vline(x0, y, 3, 'w1')
            # grain
            gx = (x0 + 2 + r.int(0, 3)) % 16
            cv.set(gx, y + 1, 'w2' if tone != 'w2' else 'w1')
            cv.set((gx + 1) % 16, y + 1, 'w2' if tone != 'w2' else 'w1')
            cv.set((x0 + 1) % 16, y, 'w4' if tone != 'w4' else 'c3')
    return cv


def carpet(base, dot, hi):
    cv = tile()
    cv.rect(0, 0, T, T, base)
    for y in range(0, T, 4):
        for x in range(0, T, 4):
            cv.set(x + (2 if (y // 4) % 2 else 0), y, dot)
            cv.set(x + 1 + (2 if (y // 4) % 2 else 0), y + 2, hi)
    return cv


def floor_tile():
    cv = tile()
    for y in (0, 8):
        for x in (0, 8):
            cv.rect(x, y, 8, 8, 'c4')
            cv.hline(x, y, 8, 's4')
            cv.vline(x, y, 8, 's4')
            cv.set(x + 1, y + 1, 'white')
            cv.set(x + 2, y + 1, 'white')
            cv.hline(x + 1, y + 7, 7, 'c3')
    return cv


def wall_face(window=False):
    cv = tile()
    cv.rect(0, 0, T, 10, 'c3')
    cv.hline(0, 0, T, 'c2')
    for x in (3, 11):  # faint wallpaper stripe
        cv.vline(x, 1, 9, 'c4')
    cv.rect(0, 10, T, 4, 'w2')     # wainscot
    cv.hline(0, 10, T, 'w4')
    cv.hline(0, 11, T, 'w3')
    for x in (0, 8):
        cv.vline(x, 11, 3, 'w1')
    cv.hline(0, 14, T, 'w1')        # baseboard
    cv.hline(0, 15, T, 'w0')
    if window:
        cv.rect(2, 1, 12, 9, 'white')
        cv.rect(3, 2, 10, 7, 'u3')
        cv.rect(3, 2, 10, 2, 'u4')
        cv.vline(8, 2, 7, 'white')
        cv.hline(3, 5, 10, 'white')
        cv.set(4, 6, 'u4')
        cv.set(10, 3, 'white')
        cv.hline(2, 10, 12, 'c4')  # sill
        cv.hline(2, 11, 12, 'w1')
    return cv


def wall_top():
    cv = tile()
    cv.rect(0, 0, T, T, 'ink2')
    cv.rect(0, 0, T, 12, 's0')
    for x in range(0, T, 4):
        cv.set(x + 1, 3, 's1')
        cv.set(x + 3, 8, 's1')
    cv.hline(0, 12, T, 'c2')
    cv.hline(0, 13, T, 'c3')
    cv.hline(0, 14, T, 'c2')
    cv.hline(0, 15, T, 'c1')
    return cv


def rug():
    cv = tile()
    cv.rect(0, 0, T, T, 'r1')
    for y in range(T):
        for x in range(T):
            d = abs((x % 8) - 3.5) + abs((y % 8) - 3.5)
            if 2.5 < d < 4:
                cv.set(x, y, 'r2')
            elif d <= 1:
                cv.set(x, y, 'y2')
    cv.hline(0, 0, T, 'r0')
    return cv


# ------------------------------------------------------------------ build ---
def build():
    """Return ordered list of (name, [canvases])."""
    out = []
    out.append(('grass', [grass(s) for s in range(4)]))
    out.append(('grass_flowers', [grass(10 + s, n=2, flowers=2 + s % 2) for s in range(3)]))
    out.append(('grass_dark', [grass(20 + s, base='g2', dark='g1', light='g3') for s in range(3)]))
    out.append(('path', [path(s) for s in range(2)]))
    out.append(('sidewalk', [sidewalk(s) for s in range(7)]))
    for side in 'nsew':
        out.append(('sidewalk_edge_' + side, [sidewalk_edges(side)]))
    for c in ('ne', 'nw', 'se', 'sw'):
        out.append(('sidewalk_corner_' + c, [sidewalk_edges(c)]))
    out.append(('road', [road(s) for s in (0, 1, 4, 5, 6, 7, 8, 9, 10, 2, 3)]))
    out.append(('road_line_h', [road_line(True)]))
    out.append(('road_line_v', [road_line(False)]))
    out.append(('crosswalk_h', [crosswalk(True)]))
    out.append(('crosswalk_v', [crosswalk(False)]))
    for side in 'nsew':
        if side == 'n':
            out.append(('road_curb_n', [road_curb('n'), road_curb('n'), road_curb('n'), road_curb('n', True)]))
        else:
            out.append(('road_curb_' + side, [road_curb(side)]))
    out.append(('plaza', [plaza(s) for s in range(3)]))
    out.append(('plaza_trim', [plaza_trim()]))
    out.append(('water', [water(s) for s in range(3)]))
    out.append(('hedge', [hedge()]))
    out.append(('fence_h', [fence(True)]))
    out.append(('fence_v', [fence(False)]))
    out.append(('floor_wood', [floor_wood(s) for s in range(2)]))
    out.append(('floor_carpet_a', [carpet('s2', 's1', 's3')]))
    out.append(('floor_carpet_b', [carpet('t1', 't0', 't2')]))
    out.append(('floor_tile', [floor_tile()]))
    out.append(('wall_face', [wall_face()]))
    out.append(('wall_top', [wall_top()]))
    out.append(('wall_window', [wall_face(True)]))
    out.append(('rug', [rug()]))
    # street and park details (appended so existing tile indices stay put)
    out.append(('grass_lush', [grass(40 + s, n=7) for s in range(3)]))
    out.append(('sidewalk_pit', [sidewalk_pit()]))
    for sides in side_sets():
        if len(sides) <= 2 and not ('n' in sides and 's' in sides) and not ('e' in sides and 'w' in sides):
            out.append(('sidewalk_ramp_' + sides, [sidewalk_ramp(sides)]))
            for edge in 'nsew':
                if edge not in sides:
                    out.append(('sidewalk_ramp_%s_edge_%s' % (sides, edge), [sidewalk_ramp(sides, edge)]))
    for curb, bar in (('n', 'w'), ('s', 'e'), ('w', 's'), ('e', 'n')):
        out.append(('road_stop_%s_%s' % (curb, bar), [road_stop(curb, bar)]))
    for sides in side_sets():
        out.append(('water_' + sides, [water_edge(sides)]))
    return out
