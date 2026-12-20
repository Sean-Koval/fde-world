"""Street furniture for the city design pass (docs/CITY_DESIGN.md).

Benches in all four facings, bike racks with bikes parked in them (east-west and north-south), a stone planter, a
large two-tier plaza fountain, a wayfinding map post and a bollard. Same palette, same 3/4 view and the same light
from the upper left as props.py. Every frame goes through props.add(), so it lands in the props atlas.
"""
import math
from pix import Canvas


def _add(add, foot):
    return add, foot


# ---------------------------------------------------------------- benches ---
# A bench is 28 px long and about a tile deep. The `bench` frame in props.py faces south (towards the camera).
# bench_n faces north: you see the back of the backrest, with the seat's far edge peeking over it.
def bench_n(add, foot):
    cv = Canvas(32, 20)
    # the seat, lit from above, seen past the top of the backrest
    cv.rect(2, 3, 28, 4, 'w3')
    cv.hline(2, 3, 28, 'w4')
    cv.hline(2, 5, 28, 'w4')
    cv.hline(2, 6, 28, 'w2')
    # iron end frames
    for x in (4, 26):
        cv.rect(x, 2, 2, 16, 's0')
        cv.vline(x, 2, 16, 's1')
    # the back of the backrest faces us and the light comes from behind it: two dark slats, a lit top edge
    for y in (8, 11):
        cv.rect(2, y, 28, 2, 'w1')
        cv.hline(2, y, 28, 'w2')
    cv.hline(2, 7, 28, 'w3')
    cv.rect(2, 13, 28, 1, 'w0')
    for x in (10, 21):          # the upright rails behind the slats
        cv.vline(x, 8, 5, 'w0')
    # legs
    for x in (4, 26):
        cv.rect(x, 14, 2, 4, 's0')
        cv.set(x, 14, 's1')
    cv.outline(bottom='ink')
    cv.shadow(16, 17.5, 14, 2)
    add('bench_n', cv, foot(cv, 18), {'x': 2, 'y': 12, 'w': 28, 'h': 6})


def bench_side(add, foot, facing):
    """A bench running north-south. facing 'w': the sitter looks west (backrest on the east side); 'e' the mirror."""
    cv = Canvas(14, 34)
    bx = 9 if facing == 'w' else 2       # backrest column (2 px wide, raised)
    sx = 3 if facing == 'w' else 5       # seat (6 px wide, seen from above)
    # seat slats: run north-south, seen from above, light on the top edge of each slat
    cv.rect(sx, 6, 6, 22, 'w3')
    for y in range(8, 28, 3):
        cv.hline(sx, y, 6, 'w2')
        cv.hline(sx, y - 1, 6, 'w4')
    cv.vline(sx if facing == 'w' else sx + 5, 6, 22, 'w4')  # the lit front edge of the seat
    # backrest: a raised strip along the far side, its top lit
    cv.rect(bx, 4, 3, 25, 'w2')
    cv.vline(bx + (0 if facing == 'w' else 2), 4, 25, 'w3')
    cv.hline(bx, 4, 3, 'w4')
    # iron ends: the north one mostly hidden, the south one in full
    x0 = min(sx, bx)
    cv.hline(x0, 28, 9, 's1')                            # the south end's iron frame
    cv.hline(x0, 6, 9, 's2')
    for x in (sx + 1, sx + 4, bx + 1):
        cv.vline(x, 29, 3, 's0')
    cv.outline(bottom='ink')
    cv.shadow(7, 31, 6, 2)
    add('bench_' + facing, cv, foot(cv, 31), {'x': 2, 'y': 6, 'w': 10, 'h': 25})


# -------------------------------------------------------------- bike racks ---
BIKE_COLOURS = [('r2', 'r3'), ('t1', 't2'), ('u2', 'u3'), ('y1', 'y2'), ('g2', 'g3'), ('p1', 'k0')]


WHEEL = ["..###..",
         ".#...#.",
         "#.....#",
         "#..o..#",
         "#.....#",
         ".#...#.",
         "..###.."]


def _wheel(cv, cx, cy, r=None):
    """A 7 px tyre centred on (cx, cy): dark rubber, lit on the upper left, a hub in the middle."""
    for j, row in enumerate(WHEEL):
        for i, ch in enumerate(row):
            if ch == '#':
                cv.set(cx - 3 + i, cy - 3 + j, 's2' if (i + j) <= 3 else 'ink2')
            elif ch == 'o':
                cv.set(cx - 3 + i, cy - 3 + j, 's3')


def _bike_side(cv, x, gy, colour, flip=False):
    """A bike seen from the side, 17 px long, tyres on row gy. x is its left edge. flip: it faces left."""
    dark, light = colour
    X = (lambda d: x + d) if not flip else (lambda d: x + 16 - d)
    rear, front, crank = (X(3), gy - 3), (X(13), gy - 3), (X(7), gy - 3)
    _wheel(cv, rear[0], rear[1])
    _wheel(cv, front[0], front[1])

    def line(a, b, c):
        n = max(abs(b[0] - a[0]), abs(b[1] - a[1]), 1)
        for i in range(n + 1):
            cv.set(int(round(a[0] + (b[0] - a[0]) * i / n)), int(round(a[1] + (b[1] - a[1]) * i / n)), c)
    seat, head = (X(6), gy - 8), (X(11), gy - 8)
    line(rear, crank, dark)              # chain stay
    line(rear, seat, dark)               # seat stay
    line(crank, seat, dark)              # seat tube
    line(crank, (X(11), gy - 7), dark)   # down tube
    line(seat, head, light)              # top tube, lit
    line(head, front, 's1')              # fork
    cv.set(crank[0], crank[1], 's3')     # chainring
    for d in (5, 6, 7):                  # saddle
        cv.set(X(d), gy - 9, 'ink2')
    cv.set(X(11), gy - 9, 's1')          # stem
    cv.set(X(11), gy - 10, 'ink2')       # bars
    cv.set(X(12), gy - 10, 'ink2')


def _hoop_side(cv, x, y, w=10, h=8):
    """An inverted-U steel hoop seen from the side, 1 px tube, lit on top. y is the ground row."""
    for xx in (x, x + w - 1):
        cv.vline(xx, y - h + 2, h - 1, 's1')
    cv.hline(x + 1, y - h, w - 2, 's3')
    cv.set(x, y - h + 1, 's2')
    cv.set(x + w - 1, y - h + 1, 's2')


def bike_rack(add, foot, name, bikes):
    """Three hoops in a row along an east-west walk, bikes parked parallel to it. bikes: colour index per hoop or None."""
    cv = Canvas(46, 20)
    ground = 17
    # a low steel rail joining the hoops' feet
    cv.hline(2, ground - 1, 42, 's2')
    hoops = [4, 18, 32]
    cv.shadow(23, ground + 0.5, 22, 1.4)
    for i, hx in enumerate(hoops):
        _hoop_side(cv, hx, ground - 1)
    # bikes go on after the outline: they are thin line drawings, and an outline would fill their wheels in
    for i, hx in enumerate(hoops):
        b = bikes[i]
        if b is None:
            continue
        _bike_side(cv, hx - 3, ground, BIKE_COLOURS[b], flip=bool(i % 2))
    add(name, cv, foot(cv, ground + 1), {'x': 2, 'y': ground - 4, 'w': 42, 'h': 5})


def _bike_end(cv, x, y, colour):
    """A bike parked north-south, seen nose-on from the south: tyre, fork, wide bars, frame, saddle, the back tyre's top."""
    dark, light = colour
    c = x + 3
    cv.vline(c, y - 17, 3, 'ink2')                       # back tyre, peeking over the saddle
    for d in (-1, 0, 1):
        cv.set(c + d, y - 15, 'ink2')                    # saddle
    cv.vline(c, y - 14, 6, dark)                         # frame, running away from us
    cv.vline(c + 1, y - 13, 4, light)
    cv.hline(c - 3, y - 9, 7, 's1')                      # handlebars
    cv.set(c - 3, y - 9, 'ink2')
    cv.set(c + 3, y - 9, 'ink2')
    cv.set(c - 3, y - 8, 'ink2')
    cv.set(c + 3, y - 8, 'ink2')
    cv.vline(c, y - 8, 2, 's2')                          # fork crown
    cv.vline(c, y - 6, 6, 'ink2')                        # front tyre, edge-on
    cv.vline(c + 1, y - 5, 4, 's2')
    cv.set(c - 1, y - 5, 'ink2')


def bike_rack_v(add, foot, name, bikes):
    """Two hoops in a row along a north-south walk; bikes parked north-south beside them."""
    cv = Canvas(16, 38)
    ground = 35
    for i, hy in enumerate((14, ground - 1)):
        # hoop seen end-on: the near leg, the far leg a little higher, the top bar between them
        cv.vline(11, hy - 8, 8, 's1')
        cv.vline(12, hy - 14, 6, 's2')
        cv.set(11, hy - 9, 's3')
        cv.set(12, hy - 15, 's3')
    for i, hy in enumerate((14, ground - 1)):
        cv.shadow(7, hy + 0.5, 5, 1.2)
        b = bikes[i]
        if b is None:
            continue
        _bike_end(cv, 4, hy, BIKE_COLOURS[b])
    add(name, cv, foot(cv, ground + 1), {'x': 2, 'y': 6, 'w': 12, 'h': ground - 5})


# ----------------------------------------------------------------- planter ---
def planter(add, foot):
    cv = Canvas(20, 18)
    # a granite trough, lit top lip, a clipped box shrub and a few flowers
    cv.rect(1, 9, 18, 7, 'c2')
    cv.rect(1, 9, 18, 1, 'c4')
    cv.rect(1, 10, 1, 6, 'c3')
    cv.rect(18, 10, 1, 6, 'c1')
    cv.hline(1, 15, 18, 'c1')
    cv.rect(2, 8, 16, 2, 'w1')   # soil
    cv.ellipse(10, 6, 8, 4.5, 'g1')
    cv.ellipse(9, 5, 7, 3.5, 'g2')
    cv.ellipse(7, 4, 4, 2, 'g3')
    cv.set(6, 3, 'g4')
    cv.set(8, 2, 'g4')
    for (x, y, c) in [(4, 7, 'k1'), (14, 6, 'y2'), (16, 8, 'k0'), (11, 3, 'white'), (3, 8, 'y2')]:
        cv.set(x, y, c)
    cv.outline(bottom='ink')
    cv.shadow(10, 16.5, 9, 1.6)
    add('planter', cv, foot(cv, 16), {'x': 1, 'y': 9, 'w': 18, 'h': 7})


# ------------------------------------------------------------ plaza fountain ---
def fountain_lg(add, foot, frame):
    """A two-tier fountain in a wide octagonal basin with a sittable rim. Three animation frames."""
    W, H = 72, 54
    cv = Canvas(W, H)
    cx, cy = 36, 36
    # rim: a wide ledge you can sit on (lit top), then the basin's front face
    cv.ellipse(cx, cy, 34, 14, 'c2')
    cv.ellipse(cx, cy - 1, 33, 13, 'c4')
    cv.ellipse(cx, cy, 30, 11, 'c3')
    cv.ellipse(cx, cy + 0.5, 28, 9.5, 'c1')   # inner wall in shade
    cv.ellipse(cx, cy + 1.5, 27, 8.5, 'u2')   # water
    cv.ellipse(cx - 6, cy + 0.5, 14, 4, 'u3')
    for x in range(2, W - 2):
        dx = (x + 0.5 - cx) / 34.0
        if abs(dx) < 1:
            yb = cy + 14 * (1 - dx * dx) ** 0.5
            for y in range(int(yb), int(yb) + 4):
                cv.set(x, y, 'c2' if x < cx + 10 else 'c1')
            cv.set(x, int(yb) + 4, 'c0')
            if x % 9 == 0:  # joints between the rim's stones
                for y in range(int(yb), int(yb) + 4):
                    cv.set(x, y, 'c1')
    # ripples
    for k in range(6):
        a = k * 1.05 + frame * 0.5
        x = int(cx + math.cos(a) * (14 + (k % 2) * 7))
        y = int(cy + 2 + math.sin(a) * 4.5)
        cv.hline(x - 1, y, 3, 'u3')
        cv.set(x, y, 'u4')
    # lower bowl on its column
    cv.rect(cx - 3, cy - 14, 6, 15, 'c3')
    cv.vline(cx - 3, cy - 14, 15, 'c4')
    cv.vline(cx + 2, cy - 14, 15, 'c1')
    cv.ellipse(cx, cy - 14, 13, 4, 'c2')
    cv.ellipse(cx, cy - 14.5, 12, 3, 'u3')
    cv.hline(cx - 12, cy - 12, 24, 'c1')
    cv.hline(cx - 10, cy - 11, 20, 'c0')
    # upper bowl
    cv.rect(cx - 2, cy - 26, 4, 12, 'c3')
    cv.vline(cx - 2, cy - 26, 12, 'c4')
    cv.vline(cx + 1, cy - 26, 12, 'c1')
    cv.ellipse(cx, cy - 26, 7, 2.5, 'c2')
    cv.ellipse(cx, cy - 26.5, 6, 1.6, 'u3')
    cv.hline(cx - 6, cy - 25, 12, 'c0')
    # jet and spray, three phases
    h = [8, 10, 9][frame]
    cv.rect(cx - 1, cy - 27 - h, 2, h, 'u4')
    cv.set(cx - 1, cy - 28 - h, 'white')
    for (x, y) in [[(-5, -33), (5, -32), (-8, -29), (8, -30)], [(-6, -34), (6, -35), (-9, -30), (9, -29)], [(-4, -35), (4, -33), (-8, -31), (7, -30)]][frame]:
        cv.set(cx + x, cy + y, 'u4')
        cv.set(cx + x, cy + y + 1, 'u3')
    # water falling from both bowls
    for (bw, top, bottom) in [(7, cy - 25, cy - 15), (13, cy - 12, cy - 1)]:
        for side in (-1, 1):
            for y in range(top, bottom):
                xx = cx + side * (bw + (y - top) // 5)
                if (y + frame) % 3 != 0:
                    cv.set(xx, y, 'u3' if (y + frame) % 2 else 'u4')
    cv.outline(bottom='ink2')
    cv.shadow(cx, H - 2, 34, 2.5)
    add('fountain_lg_%d' % frame, cv, foot(cv, H - 2), {'x': 3, 'y': 24, 'w': 66, 'h': 28},
        ['fountain_lg_0', 'fountain_lg_1', 'fountain_lg_2'])


# --------------------------------------------------------------- wayfinding ---
def wayfinder(add, foot):
    """A map post: one design city-wide. Slim post, a heads-up map panel, a green stripe and the 'you are here' dot."""
    cv = Canvas(14, 32)
    cv.rect(6, 18, 2, 12, 's1')
    cv.vline(6, 18, 12, 's2')
    cv.rect(1, 2, 12, 17, 's0')          # frame
    cv.rect(2, 3, 10, 2, 't1')            # identifying stripe
    cv.hline(2, 3, 10, 't2')
    cv.rect(2, 5, 10, 12, 'c4')           # the map
    for (x, y, w, c) in [(3, 8, 8, 'c2'), (3, 12, 8, 'c2')]:
        cv.hline(x, y, w, c)
    for (x, y, h) in [(5, 6, 10), (9, 6, 10)]:
        cv.vline(x, y, h, 'c2')
    cv.rect(6, 9, 3, 3, 'g3')             # a park
    cv.rect(3, 6, 2, 2, 'u3')             # water
    cv.set(7, 13, 'r2')                   # you are here
    cv.set(7, 14, 'r1')
    cv.rect(4, 29, 6, 2, 's1')
    cv.outline(bottom='ink')
    cv.shadow(7, 30.5, 5, 1.3)
    add('wayfinder', cv, foot(cv, 30), {'x': 4, 'y': 27, 'w': 6, 'h': 4})


def build(add, foot):
    bench_n(add, foot)
    bench_side(add, foot, 'w')
    bench_side(add, foot, 'e')
    bike_rack(add, foot, 'bike_rack', [0, 1, None])
    bike_rack(add, foot, 'bike_rack_b', [2, None, 3])
    bike_rack(add, foot, 'bike_rack_c', [4, 5, 0])
    bike_rack_v(add, foot, 'bike_rack_v', [1, 3])
    bike_rack_v(add, foot, 'bike_rack_v_b', [None, 2])
    planter(add, foot)
    for f in range(3):
        fountain_lg(add, foot, f)
    wayfinder(add, foot)
