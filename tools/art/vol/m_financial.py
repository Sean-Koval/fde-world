"""Financial District."""
from core import *
from core import EMIT
from kit import *
from faces import calm_slope, head


# ------------------------------------------------------------ this module's own parts
def figure(f, x, y, coat='u1', hair='w0', skin='w4', h=22, tie=None):
    """A person seen through a window: head and body, 12 px wide, feet (or the counter) at row y."""
    t = y - h
    head(f, x + 2, t - 2, hair)
    f.rect(x + 1, t + 8, 10, h - 8, coat)
    f.hline(x + 2, t + 8, 8, lt(coat, .25))
    f.vline(x + 10, t + 9, h - 9, dk(coat, .3))
    f.vline(x + 3, t + 11, h - 11, dk(coat, .25))
    if tie:
        f.vline(x + 5, t + 8, min(7, h - 8), tie)


def reflect(f, x, y, w, h, a=70, gap=0.45, wide=6, c='u4'):
    """A slanted sky reflection over a painted interior, so it still reads as glass."""
    for j in range(h):
        base = int(x + w * gap + (h - j) * .5)
        for k in range(wide + 5):
            if k in (wide, wide + 1, wide + 2):
                continue
            if x <= base + k < x + w and f.get(base + k, y + j)[3]:
                f.blend(base + k, y + j, c, a)


def glow_scene(f, x, y, w, h, k=.8, warm=(1.0, .88, .66), inside=None):
    """Light a painted interior at night in its own colours, so the people and furniture in it stay readable."""
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            if inside and not inside(xx, yy):
                continue
            c = f.get(xx, yy)[:3]
            e = tuple(int(c[i] * warm[i]) for i in range(3))
            EMIT[e] = e
            f.glow(xx, yy, 1, 1, e, k)


def quoins(f, x, y, h, c='c4', w=8, step=10, right=False, short=3):
    for i, yy in enumerate(range(y, y + h, step)):
        ww = w if i % 2 else w - short
        a = x + w - ww if right else x
        hh = min(step - 1, y + h - yy)
        f.rect(a, yy, ww, hh, c)
        f.hline(a, yy, ww, lt(c, .3))
        f.hline(a, yy + hh - 1, ww, dk(c, .22))


def stone_window(f, x, y, w, h, stone='c4', **kw):
    """A sash window in a flat stone surround."""
    f.rect(x - 4, y - 3, w + 8, h + 5, stone)
    f.vline(x + w + 3, y - 3, h + 5, dk(stone, .18))
    f.vline(x - 4, y - 3, h + 5, lt(stone, .3))
    window(f, x, y, w, h, lintel=stone, sill=stone, **kw)


def bench(m, x0, x1, y, c='w3', iron='ink2'):
    """A slatted bench facing the street."""
    for a in (x0 + 1, x1 - 2.5):
        m.box(a, a + 1.5, y, y + 5, 0, 5, front=iron, solid=False, ground=False)
    t = top_face(x1 - x0, 5, c)
    t.hline(0, 1, t.w, dk(c, .4))
    t.hline(0, 3, t.w, dk(c, .4))
    m.box(x0, x1, y, y + 5, 5, 6.5, front=dk(c, .1), side=dk(c, .3), top=t, solid=False, ground=False)
    b = front_face(x1 - x0, 6, c)
    b.hline(0, 0, b.w, lt(c, .3))
    for q in (3, 7):
        b.hline(0, q, b.w, dk(c, .5))
        b.hline(0, q + 1, b.w, lt(c, .2))
    m.box(x0, x1, y + 4.5, y + 5.5, 8, 14, front=b, side=dk(c, .3), top=lt(c, .2), solid=False, ground=False)
    for a in (x0 + 1, x1 - 2.5):
        m.box(a, a + 1.5, y + 5, y + 6, 0, 14.5, front=iron, solid=False, ground=False, cast=False)
    m.solid.append((x0, x1, y, y + 6, 0))


def dormer(m, x0, x1, y0, y1, z0, h, wall, rise=6, base='s1', trim='c4', over=1.5, sidec=None):
    """A little gabled window standing out of a roof slope. wall: Face for its front."""
    m.box(x0, x1, y0, y1, z0, z0 + h, front=wall, side=sidec or dk(trim, .1), top=False, solid=False, ground=False)
    g = front_face(x1 - x0, rise, trim)
    gable_roof(m, x0, x1, y0, y1, z0 + h, rise, base, over=over, wall=g, wallside=trim)


def raised(m, f, x, z, y, depth=3, edge='w1'):
    """A cut-out (gear, crest) with real thickness: its silhouette stacked back from y + depth to y."""
    e = Face(f.w, f.h)
    for yy in range(f.h):
        for xx in range(f.w):
            if f.get(xx, yy)[3]:
                e.set(xx, yy, edge)
    n = int(depth * 2)
    for i in range(n, 0, -1):
        m.front(x, z, y + i / 2, e)
    m.front(x, z, y, f)


def ridge_cap(m, p, q, c='s2', w=1.6, up=.7):
    """A run of capping laid along a hip or ridge from p to q."""
    (x0, y0, z0), (x1, y1, z1) = p, q
    m.poly([(x0 - w / 2, y0, z0 + up), (x0 + w / 2, y0, z0 + up), (x1 + w / 2, y1, z1 + up), (x1 - w / 2, y1, z1 + up)], c, (0, -(z1 - z0) - .01, y1 - y0))


def slope_box(m, x0, x1, y0, y1, z0, z1):
    for i in range(4):
        t = i / 4
        m.cast(x0, x1, y0 + (y1 - y0) * t, y1, z0 + (z1 - z0) * t, z0 + (z1 - z0) * (t + .25) - .5)


# ------------------------------------------------------------------------- Larchmont
def larchmont():
    """Larchmont Community Credit Union: a friendly brick branch. A gabled bay with a clock and a great arched window
    onto the teller line, a hipped slate roof behind, green awnings, an ATM aedicule, a notice board and a bench."""
    m = Model('co_larchmont')
    br, st = mix('w3', 'r2', .35), 'c4'
    slab(m, -1, 112, -16, 14, 's4')
    # ---- the main range
    H = 48
    f = front_face(110, H)
    bricks(f, 0, 0, f.w, f.h, br, seed=11)
    ashlar(f, 0, 80, f.w, 16, 'c3', bh=8, bw=26, seed=2)
    f.rect(0, 78, f.w, 3, st)
    f.hline(0, 80, f.w, dk(st, .3))
    quoins(f, 212, 0, 78, st, right=True)
    # door: green, glazed, stone surround with a fanlight
    f.rect(107, 28, 40, 68, st)
    f.vline(146, 28, 68, dk(st, .2))
    f.rect(123, 24, 8, 8, lt(st, .3))
    door(f, 112, 44, 30, 52, 'g1', glassy=True, frame='c3', transom=12)
    # notice board: a timber case with pinned notes
    f.rect(158, 38, 32, 32, 'w1')
    f.hline(158, 38, 32, 'w3')
    f.rect(160, 41, 28, 27, 'w4')
    for (a, b, w, h, c) in ((162, 43, 8, 9, 'white'), (172, 42, 6, 7, 'k1'), (180, 44, 7, 10, 'y3'), (162, 55, 7, 10, 't3'),
                            (171, 52, 7, 9, 'white'), (180, 57, 7, 8, 'u4'), (171, 63, 8, 4, 'y2')):
        f.rect(a, b, w, h, c)
        f.hline(a, b + h - 1, w, dk(c, .25))
        f.set(a + w // 2, b, 'r2')
        f.hline(a + 1, b + 3, w - 3, dk(c, .4))
    s = side_face(58, H)
    bricks(s, 0, 0, s.w, s.h, br, seed=12, length=6)
    ashlar(s, 0, 80, s.w, 16, 'c3', bh=8, bw=12)
    s.rect(0, 78, s.w, 3, st)
    quoins(s, 0, 0, 78, st, w=4, short=2)
    for q in (7, 18):
        window(s, q, 26, 7, 40, st, cols=1, rows=3, sill=st, lintel=st)
    m.box(0, 110, 12, 70, 0, H, front=f, side=s, top=False)
    cornice(m, 0, 110, 12, 70, H - 3, st, out=2)
    tile = mix('q1', 'q2', .30)                # clay tiles: the only red roof in the district
    hip_roof(m, 0, 110, 12, 70, H + 1.5, 25, tile, over=3, seed=4)
    ridge_cap(m, (113, 9, H + 1.5), (81, 41, H + 26.5), 'q2')
    m.box(27, 83, 40, 42, H + 26, H + 28, front='q2', side='q1', top='q3', solid=False, ground=False, cast=False)
    # a little belfry on the ridge, white with a copper cap
    BXX, BYY, BZ = 60, 41, H + 25
    bf = front_face(12, 12, 'white')
    bf.rect(0, 0, bf.w, 3, 'c4')
    bf.hline(0, 3, bf.w, 's4')
    for q in (3, 13):
        bf.rect(q, 7, 8, 14, 'ink2')
        bf.ellipse(q + 3.5, 8, 3.5, 3, 'ink2')
        bf.glow(q, 7, 8, 14, 'warm', .8)
    bf.rect(6, 11, 3, 4, 'y2')
    bf.rect(16, 11, 3, 4, 'y2')
    m.box(BXX - 6, BXX + 6, BYY - 5, BYY + 5, BZ, BZ + 12, front=bf, side='s5', top='c4', solid=False, ground=False)
    m.box(BXX - 7, BXX + 7, BYY - 6, BYY + 6, BZ + 12, BZ + 13.5, front='white', side='s4', top='c4', solid=False, ground=False)
    m.cone(BXX, BYY, 7.5, BZ + 13.5, BZ + 22, 't2')
    doorway(m, 63.5, 0, 12, 15, 26)
    sign(m, 'LARCHMONT', 81, 34.5, 12, face='g1', ink='y3', rim='g3', w=56, shade=False)
    # ---- the gabled bay: arched window onto the tellers
    B0, B1, BY = 2, 50, 2
    H2 = 50
    b = front_face(48, H2)
    bricks(b, 0, 0, b.w, b.h, br, seed=5)
    ashlar(b, 0, 84, b.w, 16, 'c3', bh=8, bw=26, seed=7)
    b.rect(0, 82, b.w, 3, st)
    b.hline(0, 84, b.w, dk(st, .3))
    quoins(b, 0, 0, 82, st)
    quoins(b, b.w - 8, 0, 82, st, right=True)
    # the opening: 68 px across, round head
    cx, cy, R = 48, 44, 33
    x0, y0, y1 = cx - R, cy - R, 78
    inside = lambda x, y, r=R: (y >= cy and abs(x + .5 - cx) <= r) or ((x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= r * r)  # noqa: E731
    for yy in range(y0 - 6, y1 + 1):
        for xx in range(x0 - 6, cx + R + 6):
            if inside(xx, yy, R + 5):
                a = math.atan2(cy - yy, xx - cx)
                j = yy < cy and int(a / math.pi * 15) != int((a + .03) / math.pi * 15)
                b.set(xx, yy, dk(st, .22) if j or (yy >= cy and (yy - cy) % 9 == 8) else st)
    b.rect(cx - 4, y0 - 9, 8, 11, lt(st, .4))
    b.frame(cx - 4, y0 - 9, 8, 11, dk(st, .25))
    sc = Face(b.w, b.h, mix('t3', 'c3', .45))
    sc.rect(0, 0, b.w, 36, mix('c4', 't3', .2))
    sc.rect(0, 36, b.w, 2, 'w3')
    for q in (12, 32, 53, 75):                 # framed pictures and rate cards behind the tellers
        sc.rect(q, 49, 7, 8, 'white')
        sc.rect(q + 1, 50, 5, 6, ('g3', 'u3', 'y2', 'r3')[q % 4])
    for q in (24, 48, 72):                     # pendant lamps
        sc.vline(q, 14, 14, 'w1')
        sc.rect(q - 3, 26, 7, 3, 'g2')
        sc.rect(q - 2, 29, 5, 2, 'y3')
    for q, c, h_ in ((20, 'u2', 'w0'), (41, 'g2', 'y0'), (63, 'k0', 'w1')):
        figure(sc, q, 72, c, h_, h=22)
    sc.rect(10, 67, 80, 18, 'w2')
    sc.rect(10, 67, 80, 2, 'w4')
    for q in range(16, 84, 14):
        sc.frame(q, 71, 10, 7, 'w1')
    for q in (34, 56, 77):                     # brass teller grilles
        sc.rect(q, 55, 1, 12, 'y1')
    for yy in range(y0, y1):
        for xx in range(x0, cx + R):
            if inside(xx, yy):
                b.set(xx, yy, sc.get(xx, yy)[:3])
                edge = not inside(xx - 1, yy - 1) or not inside(xx + 1, yy)
                if edge:
                    b.set(xx, yy, 'w1')
    reflect(b, x0 + 1, y0 + 2, 2 * R - 2, y1 - y0 - 3, 60, .05, 7)
    glow_scene(b, x0, y0, 2 * R, y1 - y0, .85, inside=inside)
    for a in range(1, 6):                      # fanlight bars
        t = math.pi * a / 6
        for q in range(12, R):
            b.set(int(cx + math.cos(t) * q), int(cy - math.sin(t) * q), 'white')
    for t in range(0, 90):
        a = math.pi * t / 89
        b.set(int(cx + math.cos(a) * 12), int(cy - math.sin(a) * 12), 'white')
    b.rect(x0 + 1, cy, 2 * R - 2, 2, 'white')
    for q in (cx - 17, cx + 16):
        b.vline(q, cy, y1 - cy, 'white')
    b.rect(x0 - 6, y1, 2 * R + 12, 4, st)
    b.hline(x0 - 6, y1, 2 * R + 12, lt(st, .5))
    sb = side_face(12, H2)
    bricks(sb, 0, 0, sb.w, sb.h, br, seed=8, length=6)
    ashlar(sb, 0, 84, sb.w, 16, 'c3', bh=8, bw=8)
    sb.rect(0, 82, sb.w, 3, st)
    m.box(B0, B1, BY, 14, 0, H2, front=b, side=sb, top=False)
    g = front_face(48, 24)
    bricks(g, 0, 0, g.w, g.h, br, seed=9)
    g.rect(29, 41, 38, 7, st)
    small_text(g, '1952', 37, 42, 'g1')
    ck = Face(28, 28)
    clock(ck, 14, 14, 13.5, rim='y1', face='c4', t=(10, 9))
    raised(m, ck, 19, H2 + 6.3, BY - 3.6, 2, 'w1')
    gable_roof(m, B0, B1, BY, 42, H2, 24, tile, over=3, wall=g, wallside=st, seed=3)
    calm_slope(m, tile)
    band(m, B0, B1, BY, 14, H2 - 2, 2.5, st, out=1)
    # weather vane on the gable
    m.box(25.5, 26.5, 0, 1, H2 + 25, H2 + 35, front='ink2', solid=False, ground=False, cast=False)
    v = front_face(12, 5)
    v.hline(1, 5, 22, 'y1')
    v.rect(0, 3, 4, 5, 'y1')
    v.rect(19, 4, 3, 3, 'y2')
    v.rect(9, 1, 6, 4, 'y2')
    m.front(20, H2 + 30, 0, v)
    # ---- ATM: a stone aedicule with a lit screen
    a = front_face(17, 31, 'c4')
    ashlar(a, 0, 0, a.w, a.h, 'c4', bh=12, bw=40)
    a.rect(3, 2, 28, 12, 'g1')
    a.hline(3, 2, 28, 'g3')
    small = ('A', 'T', 'M')
    small_text(a, ''.join(small), 9, 6, 'y3')
    a.glow(3, 2, 28, 12, 'green', .35)
    a.rect(4, 17, 26, 40, 'ink2')
    a.frame(4, 17, 26, 40, 's1')
    a.rect(7, 20, 20, 14, 't2')
    a.rect(8, 21, 18, 12, 't3')
    a.hline(10, 24, 10, 't0')
    a.hline(10, 27, 13, 't1')
    a.hline(10, 30, 7, 't1')
    a.glow(7, 20, 20, 14, 'green', 1)
    for j in range(3):
        for i in range(3):
            a.rect(8 + i * 4, 38 + j * 4, 3, 3, 's4')
    a.rect(21, 38, 6, 2, 'y2')
    a.rect(21, 43, 6, 2, 's3')
    a.rect(8, 51, 18, 3, 's0')
    m.box(92, 109, 8, 13, 0, 31, front=a, side='c3', top='c4', solid=True, ground=False)
    awning(m, 91, 110, 8, 36, drop=4, out=7, c='g2', valance=2)
    m.light(100, 2, 20, 15, 'green', .5)
    awning(m, 52.5, 74.5, 12, 36, drop=6, out=8, c='g2', valance=3)
    m.light(63.5, 3, 25, 22, 'lamp', .8)
    # ---- the pavement: beds, bench, pots
    planter(m, 6, 44, -5, 1, h=5, c='c2', seed=3)
    bench(m, 76, 92, 1)
    for x, yy in ((50.5, -3), (76.5, -6)):
        m.cylinder(x, yy, 3, 0, 5.5, 'w3', top='w0', solid=True, ground=False)
        bush(m, x, yy, 5.5, 4, seed=int(x), flowers=True)
    # ---- roof: a dormer over the name, the chimney
    d = front_face(16, 9, st)
    window(d, 4, 2, 24, 15, 'white', cols=3, rows=1, glow='warm')
    dormer(m, 74, 90, 17, 34, H + 8, 9, d, rise=8, base=tile, sidec='s2')
    chimney(m, 93, 46, H + 6, H + 40, 9, 9, br, pots=2, smoke=True)
    return m


# --------------------------------------------------------------------------- Pellham
def canted_bay(m, x0, x1, y, d, z0, z1, fronts, sides, cast=True):
    """A bay window with splayed cheeks, standing d in front of the wall at depth y. fronts: the middle Face
    (x1-x0-2d wide); sides: Face painter(w_px, h_px) for each cheek."""
    a, b = x0 + d, x1 - d
    m.front(a, z0, y - d, fronts)
    h = z1 - z0
    l, r = Face(d * .75 * S, h * S), Face(d * 1.25 * S, h * S)
    sides(l, 0)
    sides(r, 1)
    m.quad((x0, y, z0), (d, -d, 0), (0, 0, h), l, (-1, -1.6, 0))
    m.quad((b, y - d, z0), (d, d, 0), (0, 0, h), r, (1, -1, 0))
    if cast:
        m.boxes.append((a, b, y - d, y, z0, z1))
        m.boxes.append((x0 + d * .4, x1 - d * .4, y - d * .6, y, z0, z1))
    if z0 < 1:
        m.solid.append((x0, x1, y - d, y + 1, 0))


def pellham():
    """Pellham Wealth Partners: a private-client townhouse. Dark green paint, cream quoins, a two-storey bay, a pillared
    porch up a flight of steps, area railings, a slate mansard with copper-hooded dormers and tall chimneys."""
    m = Model('co_pellham')
    gr, st = mix('g1', 'g0', .35), 'c4'
    slab(m, -1, 106, -18, 12, 's3')
    X, Y0, Y1 = 104, 10, 72
    HB, H = 10, 80
    # rows measured from the top of the wall (z = 80)
    f = front_face(X, H, gr)
    ashlar(f, 0, 0, f.w, f.h, gr, seed=3, bh=14, bw=44, joint=dk(gr, .35))
    ashlar(f, 0, 140, f.w, 20, 'c3', seed=5, bh=10, bw=26)
    f.rect(0, 136, f.w, 5, st)
    f.hline(0, 140, f.w, dk(st, .3))
    f.rect(0, 72, f.w, 4, st)                  # string course at first floor
    f.hline(0, 75, f.w, dk(st, .3))
    quoins(f, 0, 0, 136, st, w=10, step=12)
    quoins(f, f.w - 10, 0, 136, st, w=10, step=12, right=True)
    # first floor windows over the door and to its right
    stone_window(f, 104, 28, 26, 40, frame='white', cols=2, rows=3, curtain='r2', glow='warm')
    stone_window(f, 160, 28, 26, 40, frame='white', cols=2, rows=3, curtain='c3')
    # ground floor right: a broad sash with a flower box; the library behind
    stone_window(f, 152, 88, 38, 36, frame='white', cols=3, rows=2, curtain='y0', box='ink2', glow='warm')
    window(f, 156, 145, 30, 11, 's1', cols=3, rows=1, glow='dim')
    # the front door: black, brass furniture, a fanlight
    f.rect(98, 78, 38, 62, st)
    dx, dy = 104, 92
    f.rect(dx - 2, dy - 11, 30, 11, 'ink2')
    for q in range(26):
        for r in range(9):
            if ((q - 12.5) / 13) ** 2 + ((9 - r) / 9.5) ** 2 <= 1:
                f.set(dx + q, dy - 10 + r, 'u1' if (q * 2 + r) % 9 else 'u3')
                f.glow(dx + q, dy - 10 + r, 1, 1, 'door')
    for q in (-9, -4, 0, 4, 9):
        for r in range(9):
            f.set(int(dx + 12.5 + q * r / 9), dy - 1 - r, 'white')
    f.rect(dx - 2, dy - 1, 30, 50, 'ink2')
    f.rect(dx, dy + 1, 26, 47, 'ink')
    for (a, b, w, h) in ((3, 4, 9, 17), (14, 4, 9, 17), (3, 25, 9, 18), (14, 25, 9, 18)):
        f.rect(dx + a, dy + b, w, h, 'ink2')
        f.frame(dx + a, dy + b, w, h, 's0')
    f.rect(dx + 11, dy + 8, 4, 4, 'y2')
    f.rect(dx + 9, dy + 22, 8, 2, 'y1')
    f.rect(dx + 21, dy + 22, 2, 3, 'y3')
    f.rect(dx, dy + 44, 26, 3, 'y1')
    s = side_face(Y1 - Y0, H, gr)
    ashlar(s, 0, 0, s.w, s.h, gr, seed=6, bh=14, bw=18, joint=dk(gr, .35))
    s.rect(0, 136, s.w, 24, 'c3')
    s.rect(0, 136, s.w, 4, st)
    s.rect(0, 72, s.w, 4, st)
    quoins(s, 0, 0, 136, st, w=5, step=12, short=2)
    for i, q in enumerate((8, 20)):
        window(s, q, 28, 7, 40, 'white', cols=1, rows=3, sill=st, lintel=st, glow='warm' if i % 2 else 'win')
        window(s, q, 90, 7, 34, 'white', cols=1, rows=2, sill=st, lintel=st, k=0 if i == 1 else 1)
    m.box(0, X, Y0, Y1, 0, H, front=f, side=s, top=False)
    cornice(m, 0, X, Y0, Y1, H, st, out=3, h=3.5)
    m.box(-3.4, X + 3.4, Y0 - 3.4, Y1 + 3.4, H + 3.5, H + 4.5, front='t2', side='t1', top='t2', solid=False, ground=False, cast=False)
    sign(m, 'PELLHAM', 57, 69, Y0, face='ink2', ink='y2', rim='y1', w=46)
    # ---- mansard
    zr, rise, run = H + 4.5, 25, 9
    t = Face(X * S, m.slope_px(run, rise))
    shingles(t, 's0', seed=6, course=5, length=7)
    m.roof_front(0, X, Y0, Y0 + run, zr, zr + rise, t, run, run)
    m.poly([(X, Y0, zr), (X, Y1, zr), (X - run, Y1 - run, zr + rise), (X - run, Y0 + run, zr + rise)], roof_tex('slate', 's0', pitch=7, seed=3), (rise, 0, run))
    ridge_cap(m, (X, Y0, zr), (X - run, Y0 + run, zr + rise), 't2', 2)
    zt = zr + rise
    tf = top_face(X - 2 * run, Y1 - Y0 - 2 * run)
    seam(tf, 's1', 14)
    m.top(run, X - run, Y0 + run, Y1 - run, zt, tf)
    m.cast(run, X - run, Y0 + run, Y1 - run, zr, zt, ground=True)
    m.box(run - 1.5, X - run + 1.5, Y0 + run - 1.5, Y0 + run + 1, zt - 1, zt + 1.5, front='t2', side='t1', top='t3', solid=False, ground=False)
    m.box(X - run - 1, X - run + 1.5, Y0 + run - 1.5, Y1 - run, zt - 1, zt + 1.5, front='t2', side='t1', top='t3', solid=False, ground=False)
    # iron cresting
    c = front_face(X - 2 * run, 6)
    c.hline(0, 11, c.w, 'ink2')
    c.hline(0, 5, c.w, 'ink2')
    for q in range(1, c.w, 8):
        c.vline(q, 1, 11, 'ink2')
        c.set(q - 1, 2, 'ink2'), c.set(q + 1, 2, 'ink2'), c.set(q, 0, 'y1')
        c.set(q + 3, 8, 'ink2'), c.set(q + 4, 7, 'ink2'), c.set(q + 5, 8, 'ink2')
    m.front(run, zt + 1.5, Y0 + run, c)
    # a glazed lantern on the flat, over the stair
    lf = front_face(24, 6, 't1')
    for q in range(2, 46, 7):
        glass(lf, q, 2, 6, 9, 'blue')
        lf.glow(q, 2, 6, 9, 'warm', .8)
    m.box(40, 64, 34, 50, zt, zt + 6, front=lf, side='t1', top=False, solid=False, ground=False)
    hip_roof(m, 40, 64, 34, 50, zt + 6, 6, 't1', over=1, kind='seam')
    # dormers with copper hoods
    for i, x in enumerate((18, 52, 86)):
        d = front_face(15, 17, st)
        window(d, 4, 4, 22, 27, 'white', cols=2, rows=2, sill=st, arch=True, glow='warm' if i != 1 else 'win', k=0 if i == 2 else 1, curtain='c3')
        m.box(x - 7.5, x + 7.5, Y0 + .5, Y0 + 10, zr + 1.5, zr + 18.5, front=d, side='c2', top='t2', solid=False, ground=False)
        hd = Face(40, 14, 't2')
        for q in range(0, 40, 6):
            hd.vline(q, 0, 14, 't1')
            hd.vline(q + 1, 0, 14, 't3')
        m.box(x - 8.5, x + 8.5, Y0 - 1, Y0 + 10, zr + 18, zr + 19.5, front='t1', side='t0', top='t2', solid=False, ground=False)
        m.dome(x, Y0 + 4.5, 8.2, zr + 19.5, 6.5, hd, ry=5.5)
    chimney(m, -1, 36, H, H + 50, 11, 12, 'r1', pots=3, smoke=True)
    chimney(m, X - 9, 34, H, H + 46, 10, 14, 'r1', pots=2)
    for x, y, z in ((-2, 35, H + 38), (X - 10, 33, H + 34)):
        m.box(x, x + (13 if x < 0 else 12), y, y + 14, z, z + 2, front=st, side='c2', top=st, solid=False, ground=False, cast=False)
    # ---- the bay: basement, ground and first floors
    BX0, BX1, D, zb = 7, 41, 7, 67
    pg = mix('g1', 'g2', .25)

    def bay_wall(q, w, wins, dark=0):
        q.rect(0, 0, q.w, q.h, pg)
        for (y, h) in ((0, 5), (56, 5), (112, 5)):
            q.rect(0, y, q.w, h, st)
            q.hline(0, y + h - 1, q.w, dk(st, .3))
        for y in (62, 118 - 0):
            pass
        q.rect(0, 117, q.w, 17, 'c3')
        q.hline(0, 125, q.w, dk('c3', .2))
        for (wx, ww, cols) in wins:
            window(q, wx, 9, ww, 40, 'white', cols=cols, rows=3, curtain='c3' if ww > 12 else None, glow='warm')
            window(q, wx, 65, ww, 38, 'white', cols=cols, rows=2, curtain='y0' if ww > 12 else None, glow='win')
            q.hline(wx + 1, 107, ww - 2, lt(pg, .25))
            q.frame(wx + 1, 107, ww - 2, 4, dk(pg, .3))
        q.vline(0, 5, 107, dk(pg, .35))
        q.vline(q.w - 1, 5, 107, dk(pg, .35))

    bf = front_face(BX1 - BX0 - 2 * D, zb)
    bay_wall(bf, bf.w, ((4, 32, 3),))
    canted_bay(m, BX0, BX1, Y0, D, 0, zb, bf, lambda q, i: bay_wall(q, q.w, ((1 if i == 0 else 4, 8 if i == 0 else 9, 1),)))
    # its copper roof: three facets and a ball
    a, b, y0, y1, z0, z1 = BX0 - 1.5, BX1 + 1.5, Y0 - D - 1.5, Y0, zb, zb + 8
    mid0, mid1 = a + D + 5, b - D - 5
    m.poly([(a + D, y0, z0), (b - D, y0, z0), (mid1, y1, z1), (mid0, y1, z1)], roof_tex('seam', 't2', pitch=4), (0, -(z1 - z0), y1 - y0))
    m.poly([(a, y1, z0), (a + D, y0, z0), (mid0, y1, z1)], roof_tex('seam', 't3', pitch=4), (-1, -.7, 1))
    m.poly([(b - D, y0, z0), (b, y1, z0), (mid1, y1, z1)], roof_tex('seam', 't1', pitch=4), (1, -.7, 1))
    m.cast(a + 5, b - 5, y0 + 3, y1, z0, z1 - 4)
    # ---- porch: two columns, a flat hood with a balcony
    P0, P1 = 45, 74
    m.box(P0, P1, 2, Y0 + 4, 0, HB, front='c3', side='c2', top='c4', solid=True, ground=False)
    for x in (P0 + 2.5, P1 - 2.5):
        column(m, x, 4, 1.7, HB, 42, st)
    m.box(P0 - 1, P1 + 1, 0.5, Y0, 42, 45, front=st, side='c3', top='c3', solid=False, ground=False)
    cornice(m, P0 - 1, P1 + 1, .5, Y0, 45, st, out=1, h=1.5, dentils=False, sides=False)
    rail_front(m, P0, P1, 1, 46.5, 7, 'ink2', solid=False)
    rail_side(m, P1, 1, Y0, 46.5, 46.5, 7, 'ink2', solid=False, pitch=3)
    bush(m, 50, 5, 46.5, 3, seed=2, flowers=True)
    bush(m, 69, 5, 46.5, 3, seed=5, flowers=True)
    doorway(m, 58.5, HB, Y0, 13, 24)
    m.light(58.5, Y0 - 7, HB + 14, 26, 'warm', 2.4)       # a black door needs a lamp over it to be found at night
    m.walkable([(48.5, 2, HB), (68.5, 2, HB), (68.5, Y0, HB), (48.5, Y0, HB)])
    y0, _ = steps(m, 48.5, 69.5, 2, n=5, rise=2, run=4, c='c4')
    rail_side(m, 48, y0, 2, 0, HB, 11, 'ink2')
    rail_side(m, 70, y0, 2, 0, HB, 11, 'ink2')
    for x in (48, 70):
        m.cylinder(x, y0 - .5, 1.3, 0, 13, 'ink2', top='ink2', solid=True, ground=False)
        m.dome(x, y0 - .5, 1.7, 14, 1.8, 'y2', half=False, cast=False)
    lantern(m, 48.5, 28, Y0 - .5, 'y0', r=24)
    lantern(m, 68.5, 28, Y0 - .5, 'y0', r=24)
    m.light(58.5, 2, 34, 28, 'lamp', .9)
    # ---- the areas: sunk yards behind railings, with steps down on the right
    for x0, x1, k in ((0, 45, 0), (74, 104, 1)):
        t = top_face(x1 - x0, Y0 + 8, 's0')
        for q in range(0, t.h, 4):
            t.hline(0, q, t.w, dk('s0', .25))
        t.rect(0, 0, t.w, 3, 'ink2')
        if k:
            for i in range(6):
                t.rect(4 + i * 4, 2, 4, t.h - 2, mix('s4', 'ink2', i * .15))
                t.vline(4 + i * 4, 2, t.h - 2, mix('s5', 'ink2', i * .15))
        m.top(x0, x1, -8, Y0, .9, t)
        m.solid.append((x0, x1, -8, Y0, 0))
        m.box(x0 - 1, x1, -9, -7.5, 0, 2, front=st, side='c3', top='c4', solid=True, ground=False)
        rail_front(m, x0, x1, -8.2, 2, 11, 'ink2', pitch=4)
        for x in (x0 + .5, x1 - .5):
            m.box(x - 1, x + 1, -9.2, -7.2, 0, 14, front='ink2', side='ink', top='s1', solid=False, ground=False)
            m.dome(x, -8.2, 1.4, 15, 1.5, 'y2', half=False, cast=False)
    rail_side(m, X, -8, Y0, 2, 2, 11, 'ink2')
    topiary(m, 30, -13, 0, 19, 'c2')
    topiary(m, 90, -13, 0, 19, 'c2')
    m.boxes = [b for b in m.boxes if (b[1] - b[0]) * (b[3] - b[2]) * (b[5] - b[4]) > 60]     # hairline rails cast nothing worth the time
    return m


# ------------------------------------------------------------------------ Tessellate
def tri_wall(f, x, y, w, h, cw=24, ch=24, seed=0, on=.42, frame='s1', solid_teal=.34):
    """Triangular panes in iris, teal and a little amber: every cell is cut corner to corner, neighbours mirrored, with one broad sky
    reflection across the whole wall. Lit panes glow by triangle."""
    iris = mix('p1', 'u2', .42)
    pal = (mix('p0', 'u1', .5), iris, dk(iris, .16), lt(iris, .14), mix(iris, 'u4', .3), 'y2')
    teal = ('t1', mix('t1', 't2', .5), 't0', 't2')
    for j, yy in enumerate(range(y, y + h, ch)):
        for i, xx in enumerate(range(x, x + w, cw)):
            flip = (i + j) % 2
            cs = []
            for k in (0, 1):
                r = hash2(i * 2 + k, j, seed)
                q = hash2(i * 2 + k + 50, j + 9, seed)
                cs.append((teal[int(q * 4)] if r < solid_teal else pal[min(5, int(q * 5.42))], hash2(i * 2 + k, j + 77, seed) < on, q))
            for b in range(min(ch, y + h - yy)):
                runs = {0: [], 1: []}
                for a in range(min(cw, x + w - xx)):
                    d = a / cw - b / ch if not flip else a / cw + b / ch - 1
                    k = int(d > 0)
                    c = cs[k][0]
                    if abs(d) * cw < 1.0:
                        c = 's3' if (i + j) % 3 else 's4'
                    else:
                        runs[k].append(a)
                        m_ = (xx + a - x) * (cw / 24 if cw < 20 else 1) + (y + h - yy - b) * .5
                        m_ = m_ % 118
                        if 30 < m_ < 50:
                            c = mix(c, 'u4', .42)
                        elif 54 < m_ < 58:
                            c = mix(c, 'u4', .6)
                    f.set(xx + a, yy + b, c)
                for k in (0, 1):
                    if cs[k][1] and runs[k] and b > 0:
                        f.glow(xx + runs[k][0], yy + b, runs[k][-1] - runs[k][0] + 1, 1, 'cool' if cs[k][2] > .85 else 'warm', .92 if cs[k][2] > .4 else .55)
            f.vline(xx, yy, min(ch, y + h - yy), frame)
            f.hline(xx, yy, min(cw, x + w - xx), frame)
    f.vline(x + w - 1, y, h, frame)


def gear(r, teeth=10, c='y1', hub='ink2'):
    n = int(r * 2 + 2)
    f = Face(n, n)
    cx = cy = n / 2
    for yy in range(n):
        for xx in range(n):
            dx, dy = xx + .5 - cx, yy + .5 - cy
            d = math.hypot(dx, dy)
            a = (math.atan2(dy, dx) / (2 * math.pi) * teeth) % 1
            lim = r if .22 < a < .78 else r * .78
            if d <= lim and d > r * .27:
                k = c
                if d > lim - 1.3:
                    k = lt(c, .35) if dx + dy < 0 else dk(c, .3)
                elif d < r * .27 + 1.6:
                    k = dk(c, .35)
                elif r * .42 < d < r * .5:
                    k = dk(c, .22)
                f.set(xx, yy, k)
            elif d <= r * .27:
                f.set(xx, yy, hub)
    return f


def tessellate():
    """Tessellate Industrial: a manufacturer's finance tower. Triangular blue and teal glass that folds back into a
    sloping crown, a glazed lobby under a steel canopy, a big brass gear, a loading bay wing, a crane on the roof."""
    m = Model('co_tessellate')
    slab(m, 0, 114, -16, 12, 's4')
    # ---- loading bay wing
    H = 36
    f = front_face(38, H)
    works = mix('u1', 's2', .35)              # the works' own blue
    ribs(f, 0, 0, f.w, f.h, works, pitch=8)
    f.rect(0, 0, f.w, 8, 's1')
    f.rect(0, 8, f.w, 3, 'y1')
    f.rect(0, 62, f.w, 10, 's2')
    f.hline(0, 62, f.w, 's4')
    f.rect(12, 18, 52, 54, 's0')
    for q in range(0, 54, 6):
        for a in (12, 60):
            f.rect(a, 18 + q, 4, 3, 'y2')
            f.rect(a, 21 + q, 4, 3, 'ink2')
    f.rect(17, 20, 42, 52, 'ink2')
    for yy in range(20, 46, 5):               # shutter half up
        f.rect(17, yy, 42, 4, 's4')
        f.hline(17, yy, 42, 's5')
    f.rect(17, 45, 42, 2, 'y1')
    f.rect(17, 47, 42, 25, 'w1')
    f.glow(17, 47, 42, 25, 'warm', .8)
    for (a, b, w, h, c) in ((19, 58, 13, 14, 'w3'), (33, 61, 11, 11, 'w4'), (22, 48, 9, 10, 'w4'), (46, 56, 11, 16, 'u2')):
        f.rect(a, b, w, h, c)
        f.frame(a, b, w, h, dk(c, .35))
        f.vline(a + w // 2, b + 1, h - 2, dk(c, .2))
    f.rect(30, 24, 16, 13, 'y2')
    f.frame(30, 24, 16, 13, 'ink2')
    small_text(f, '2', 36, 28, 'ink2')
    s = side_face(54, H, works)
    parapet_box(m, 0, 38, 12, 66, 0, H, f, s, roof='s1', rim='s4', seed=2)
    for q in (0, 34):
        m.box(3 + q - (0 if q == 0 else 3), 5.5 + q - (0 if q == 0 else 3), 3, 5.5, 0, 9, front='y2', side='y0', top='y3', solid=True, ground=False)
    canopy(m, 4, 34, 5, 12, 28.5, 1.5, 's1', 'y1', glow='lamp')
    m.light(19, 4, 26, 20, 'lamp', .7)
    # ducts and an extract on the wing roof
    hvac(m, 6, 22, H - 4, 14, 14, 8)
    m.box(22, 27, 26, 58, H - 4, H + 1, front='s4', side='s3', top='s5', solid=False, ground=False)
    m.box(22, 40, 53, 58, H - 4, H + 6, front='s4', side='s3', top='s5', solid=False, ground=False)
    vent(m, 13, 48, H - 4, 9, 2.6)
    vent(m, 31, 40, H - 4, 6, 1.8)
    # ---- lobby podium
    X0, X1 = 38, 112
    PH = 32
    f = front_face(X1 - X0, PH, 's1')
    f.rect(0, 0, f.w, 6, 's0')
    # the lobby behind clear glass: a desk, a sofa, plants, pendant triangles
    lx, ly, lw, lh = 4, 8, f.w - 8, 56
    f.rect(lx, ly, lw, lh, mix('u2', 'u3', .35))          # a bright hall: you see the people before the glass
    f.rect(lx, ly, lw, 12, mix('u1', 'u2', .5))
    f.rect(lx, ly + 34, lw, 22, mix('u3', 's4', .45))
    f.rect(lx, ly + 46, lw, 10, 's5')
    for q in range(lx + 6, lx + lw - 6, 14):
        f.rect(q, ly + 2, 4, 2, 'y3')
    f.rect(10, 44, 26, 14, 'white')
    f.rect(10, 44, 26, 3, 't2')
    figure(f, 17, 46, 't1', 'w0', h=20)
    figure(f, 106, 61, 'u2', 'w1', h=30)
    figure(f, 122, 61, 'p1', 'y0', h=28)
    f.rect(132, 52, 8, 9, 'w2')
    for q in range(4):
        f.ellipse(136 + (q % 2) * 5 - 3, 42 + q * 3, 4, 4, ('g2', 'g3', 'g2', 'g1')[q])
        reflect(f, lx, ly, 40, lh, 55, .1, 6)
    reflect(f, lx + 92, ly, 46, lh, 55, .1, 6)
    glow_scene(f, lx, ly, lw, lh, 1.0, (1.35, 1.15, .85))
    for q in range(lx, lx + lw + 1, 20):
        f.vline(q, ly, lh, 's4')
        f.vline(q + 1, ly, lh, 's1')
    f.hline(lx, ly + 14, lw, 's3')
    dx = 60 - 0
    door(f, dx, 20, 32, 44, 'y1', glassy=True, frame='ink2', knob='white')     # brass, like the gear
    s = side_face(66, PH, 's1')
    s.rect(2, 8, 29, 48, 'u1')
    s.glow(2, 8, 29, 48, 'shop', .6)
    s.rect(2, 40, 29, 16, 'u2')
    for q in range(2, 32, 6):
        s.vline(q, 8, 48, 's4')
    s.hline(2, 22, 29, 's3')
    parapet_box(m, X0, X1, 8, 74, 0, PH, f, s, roof='s2', rim='s4', lip=2)
    doorway(m, X0 + (dx + 16) / 2, 0, 8, 16, 22)
    # ---- tower with a sloping crown
    T0, T1, TY, TB, zs, zt = 46, 108, 14, 66, 82, 102
    f = front_face(T1 - T0, zs - PH + 2)
    tri_wall(f, 0, 0, f.w, f.h, 25, 24, seed=5)
    s = side_face(TB - TY, zs - PH + 2)
    tri_wall(s, 0, 0, s.w, s.h, 7, 24, seed=8)
    sd = m.box(T0, T1, TY, TB, PH - 2, zs, front=f, side=s, top=False, ground=True)
    run = 20
    t = Face((T1 - T0) * S, m.slope_px(run, zt - zs))
    tri_wall(t, 0, 0, t.w, t.h, 25, 32, seed=5, on=.4, solid_teal=.5)
    for yy in range(t.h):
        for xx in range(t.w):
            t.set(xx, yy, lt(t.get(xx, yy)[:3], .16))
    m.roof_front(T0, T1, TY, TY + run, zs, zt, t)
    ed = np.array(RGB['s1'], float)

    def crown(u, d, x, y, z):
        i, j = np.floor((y - TY) / 14), np.floor((z - zs) / 12)
        d_ = np.where((i + j) % 2 == 0, (y - TY) / 14 - i - ((z - zs) / 12 - j), (y - TY) / 14 - i + (z - zs) / 12 - j - 1)
        o = np.where((d_ > 0)[..., None], np.array(mix('p1', 'u2', .42), float), np.array(RGB['t1'], float))
        return np.where((np.abs(d_) < .07)[..., None] | (((z - zs) / 12 - j) < .06)[..., None], ed, o)
    m.poly([(T1, TY, zs), (T1, TB, zs), (T1, TB, zt), (T1, TY + run, zt)], crown, (1, 0, 0), sd)
    # steel edges of the fold
    m.box(T0 - .6, T1 + .6, TY - .8, TY + .8, zs - .8, zs + 1, front='s5', side='s3', top='s5', solid=False, ground=False, cast=False)
    # flat top in a parapet
    w, d = T1 - T0, TB - TY - run
    parapet_box(m, T0, T1, TY + run, TB, zt - 4, zt + 3, 's4', 's3', roof='s1', rim='s5', lip=3, seed=5, ground=True)
    # plant room and crane
    pf = front_face(26, 12)
    ribs(pf, 0, 0, pf.w, pf.h, 's4')
    pf.rect(36, 6, 11, 18, 's1')
    m.box(50, 76, 42, 60, zt, zt + 12, front=pf, side='s3', top='s5', solid=False, ground=False)
    hvac(m, 53, 45, zt + 12, 11, 12, 4)
    vent(m, 71, 50, zt + 12, 6, 2)
    # the crane: a lattice mast, a jib out over the street, a counterweight, a hook with a crate
    cx, cy, zc = 92, 46, zt + 18
    ms = front_face(6, zc - zt)
    for q in range(ms.h):
        ms.set(0, q, 'y1'), ms.set(1, q, 'y2'), ms.set(10, q, 'y1'), ms.set(11, q, 'y0')
        k = q % 16
        k = k if k < 8 else 16 - k
        ms.set(2 + k, q, 'y0'), ms.set(9 - k, q, 'y0')
    m.front(cx - 3, zt, cy, ms)
    m.cast(cx - 2, cx + 2, cy, cy + 4, zt, zc)
    cb = front_face(8, 7, 'y1')
    glass(cb, 2, 3, 9, 7, 'sky')
    cb.glow(2, 3, 9, 7, 'win', .9)
    m.box(cx - 4, cx + 4, cy - 2, cy + 5, zc, zc + 7, front=cb, side='y0', top='y2', solid=False, ground=False)
    jib = front_face(66, 5)
    for q in range(jib.w):
        jib.set(q, 0, 'y2'), jib.set(q, 8, 'y1'), jib.set(q, 9, 'y0')
        k = q % 14
        k = k if k < 7 else 14 - k
        jib.set(q, 1 + k, 'y1')
    m.front(cx - 50, zc + 7, cy - 1, jib)
    m.box(cx + 9, cx + 15, cy - 1.5, cy + 3, zc + 3, zc + 9, front='s1', side='s0', top='s3', solid=False, ground=False)
    pk = front_face(2, 9, 'y1')
    m.front(cx - 1, zc + 11, cy - 1, pk)
    stay = front_face(56, 8)
    for q in range(stay.w):
        zz = int(abs(q - 84) / (84 if q < 84 else 28) * 15)
        stay.set(q, zz, 'ink2')
    m.front(cx - 42, zc + 12, cy - .9, stay)
    hk = front_face(8, 18)
    hk.vline(8, 0, 22, 'ink2')
    hk.vline(4, 22, 3, 'ink2') or hk.vline(12, 22, 3, 'ink2')
    hk.hline(4, 22, 9, 'ink2')
    hk.rect(2, 25, 13, 11, 'w3')
    hk.frame(2, 25, 13, 11, 'w1')
    hk.hline(3, 30, 11, 'w1')
    m.front(cx - 41.5, zc - 14, 40, hk)
    m.fx.append(dict(type='blink', at=m.proj(cx, cy - 1, zc + 21)))
    # ---- canopy, name, gear
    c0, c1 = X0 + 2, X1 - 2
    canopy(m, c0, c1, -4, 8, 28, 3, 's0', 's5', glow='lamp')
    sign(m, 'TESSELLATE', 80, 31, -3, face='white', ink='u0', rim='s2', w=62)
    raised(m, gear(17, 10), 30.5, 29, -4, 2.5, 'w2')
    m.light(76, -1, 24, 26, 'lamp', .8)
    m.light(100, -1, 24, 22, 'lamp', .6)
    m.light(40, -12, 42, 24, 'lamp', .8)
    for x in (47, 101):
        planter(m, x - 6, x + 6, -2, 4, h=6, c='s2', seed=x, flowers=False)
    return m


# ------------------------------------------------------------------------ Harborview
def anchor(f, cx, cy, c='y3', d=None):
    """A little anchor, 13 x 15 px."""
    for (x, y, w, h) in ((-1, -5, 2, 13), (-4, -3, 8, 2), (-6, 3, 2, 3), (4, 3, 2, 3), (-5, 5, 2, 3), (3, 5, 2, 3), (-3, 7, 6, 2),
                         (-7, 2, 2, 2), (5, 2, 2, 2), (-2, -8, 4, 1), (-2, -6, 4, 1), (-2, -8, 1, 3), (1, -8, 1, 3)):
        if d:
            f.rect(cx + x + 1, cy + y + 1, w, h, d)
    for (x, y, w, h) in ((-1, -5, 2, 13), (-4, -3, 8, 2), (-6, 3, 2, 3), (4, 3, 2, 3), (-5, 5, 2, 3), (3, 5, 2, 3), (-3, 7, 6, 2),
                         (-7, 2, 2, 2), (5, 2, 2, 2), (-2, -8, 4, 1), (-2, -6, 4, 1), (-2, -8, 1, 3), (1, -8, 1, 3)):
        f.rect(cx + x, cy + y, w, h, c)


def lay_light(m, x0, x1, y0, y1, z):
    """A long low rooflight: a stone curb, copper bars, and glass with one broad gleam across it."""
    m.box(x0, x1, y0, y1, z, z + 3, front='c4', side='c2', top='c4', solid=False, ground=False)
    t = top_face(x1 - x0 - 4, y1 - y0 - 4)
    t.rect(0, 0, t.w, t.h, 'u1')
    for q in range(t.h):
        for i in range(t.w):
            p = (i + q) % (t.w + 14)
            if p < 7:
                t.set(i, q, 'u3' if p < 5 else 'u2')
    t.glow(0, 0, t.w, t.h, 'warm', .8)
    for i in range(4):
        t.vline(round(i * (t.w - 1) / 3), 0, t.h, 't2')
    for i in range(5):
        t.hline(0, round(i * (t.h - 1) / 4), t.w, 't2')
    m.top(x0 + 2, x1 - 2, y0 + 2, y1 - 2, z + 3.1, t, m.sid())


def urn(m, x, y, z):
    m.box(x - 2, x + 2, y - 2, y + 2, z, z + 2, front='c4', side='c2', top='c4', solid=False, ground=False)
    m.cylinder(x, y, .9, z + 2, z + 3.5, 'c3', solid=False, ground=False, top=False)
    m.dome(x, y, 2.2, z + 4, 2.6, 'c4', half=False)


def harborview():
    """Harborview Bank: a harbour city's old temple bank. Colonnade, pediment, copper dome on a drum, a grand flight."""
    m = Model('co_harborview')
    st = 'c3'
    slab(m, 26, 90, -26, 10, 's4')
    # podium
    f = front_face(116, 10)
    ashlar(f, 0, 0, f.w, f.h, 'c2', bh=10, bw=30, seed=2)
    s = side_face(80, 10)
    ashlar(s, 0, 0, s.w, s.h, 'c2', bh=10, bw=14, seed=3)
    m.box(0, 116, 8, 88, 0, 10, front=f, side=s, top='c3')
    # main block
    H = 60
    f = front_face(112, H)
    ashlar(f, 0, 0, f.w, f.h, st, seed=4)
    for x in (0, 49 - 8, 176, 216):            # flat pilasters
        f.rect(x, 0, 8, f.h, 'c4')
        f.vline(x, 0, f.h, 'white')
        f.vline(x + 7, 0, f.h, dk('c4', .22))
    for wx in (9, 184):
        window(f, wx, 20, 31, 46, 'c4', cols=2, rows=3, lintel='c4', sill='c4', arch=True, glow='warm')
        window(f, wx + 1, 82, 28, 28, 'c4', cols=2, rows=2, lintel='c4', sill='c4')
        f.rect(wx - 1, 72, 33, 3, 'c4')
        f.hline(wx - 1, 74, 33, 'c2')
    # the hall behind the columns lies in shade: darker stone, a great bronze door and tall lights
    f.rect(49, 0, 127, 120, 'c2')
    f.rect(49, 104, 127, 16, 'c1')
    f.hline(49, 104, 127, 'c3')
    for q in (58, 147):
        window(f, q, 38, 20, 60, 'w3', cols=1, rows=4, lintel='c3', sill='c3', glow='warm')
    bz = mix('w2', 'y0', .45)
    f.rect(92, 40, 40, 80, 'c4')
    f.vline(131, 40, 80, 'c2')
    door(f, 97, 58, 30, 62, bz, knob='y3', frame='y0', transom=14)
    for lx in (97, 112):                       # bronze leaves: studded panels and ring pulls
        for r in range(4):
            yy = 61 + r * 14
            f.rect(lx + 2, yy, 11, 12, dk(bz, .3))
            f.frame(lx + 2, yy, 11, 12, lt(bz, .3))
            f.rect(lx + 5, yy + 4, 5, 4, 'y1')
            f.set(lx + 5, yy + 4, 'y3')
        f.vline(lx, 58, 62, lt(bz, .35))
    f.rect(108, 86, 3, 5, 'y3'), f.rect(113, 86, 3, 5, 'y3')
    f.vline(111, 58, 62, 'w0')
    s = side_face(70, H)
    ashlar(s, 0, 0, s.w, s.h, st, bh=10, bw=16, seed=6)
    for q in (0, 16, 32):
        s.rect(q, 0, 3, s.h, 'c4')
        s.vline(q + 2, 0, s.h, 'c2')
    s.rect(0, 72, s.w, 3, 'c4')
    s.hline(0, 75, s.w, 'c2')
    for i, q in enumerate((6, 22)):
        window(s, q, 20, 7, 44, 'c4', cols=1, rows=4, sill='c4', lintel='c4', glow='warm')
        window(s, q, 82, 7, 26, 'c4', cols=1, rows=2, sill='c4', lintel='c4', k=i)
    parapet_box(m, 2, 114, 14, 84, 10, 10 + H, f, s, roof=mix('c2', 's3', .5), rim='c4', solid=False)
    cornice(m, 2, 114, 14, 84, 62, 'c4', out=2.5)
    for x0 in (8, 86):                         # the banking hall's two long lay lights, copper framed, lit from below at night
        lay_light(m, x0, x0 + 22, 27, 78, 66)
    for x in (4, 112):                         # stone urns where the parapet turns
        for y in (16, 82):
            urn(m, x, y, 70)
    doorway(m, 58, 10, 14, 15, 31)
    m.light(58, 4, 26, 30, 'warm', 1.7)
    # portico: six columns, a gilded date band, the name, the pediment
    m.box(24, 92, 0, 14, 0, 10, front='c3', side='c2', top='c4', solid=True)
    for x in (28.5, 37.5, 45.5, 70.5, 78.5, 87.5):
        column(m, x, 4, 2.7, 10, 48, 'c4')
    m.walkable([(33, 0, 10), (83, 0, 10), (83, 13, 10), (33, 13, 10)])
    e = front_face(68, 19, 'c4')
    e.hline(0, 0, e.w, 'white')
    e.hline(0, 23, e.w, dk('c4', .14))        # a plain frieze under the name, the date cut small into the stone
    e.hline(0, 24, e.w, 'white')
    e.hline(0, 36, e.w, dk('c4', .2))
    small_text(e, 'EST 1887', (e.w - 43) // 2, 28, dk('c4', .42))
    for q in (14, 26, 38, 94, 106, 118):      # triglyphs
        for k in range(3):
            e.vline(q + k * 2, 27, 7, dk('c4', .2))
    m.box(24, 92, -1, 15, 48, 67, front=e, side='c3', top='c4', solid=False, ground=False)
    cornice(m, 24, 92, -1, 15, 67, 'c4', out=2, dentils=False)
    g = front_face(68, 19, 'c2')
    for sgn in (-1, 1):                        # a carved laurel spray either side of the medallion
        for q in range(9):
            x_, y_ = 68 + sgn * (17 + q * 4), 30 + q // 3
            g.rect(min(x_, x_ + sgn * 3), y_, 4, 1, 'c4')
            if q < 8:
                g.rect(x_, y_ - 3, 2, 3, 'c4' if q % 2 else 'white')
                g.rect(x_ + sgn, y_ + 1, 2, 2 if q < 6 else 1, 'c1')
    emblem_disc(g, 68, 24, 12, 'y2', 'u1', 'u0')
    anchor(g, 68, 24, 'y3', 'u0')
    for q in range(-11, 12):
        w_ = int(math.sqrt(132 - q * q))
        g.glow(68 - w_, 24 + q, 2 * w_, 1, 'lamp', .3)
    gable_roof(m, 24, 92, -1, 15, 70, 19, 't1', over=3, kind='seam', wall=g, wallside='c4')
    sign(m, 'HARBORVIEW', 58, 57.5, -1, face='u0', ink='y3', rim='y1', w=62)
    m.light(58, 4, 40, 26, 'lamp', .7)
    # flight
    steps(m, 34, 82, 0, n=5, rise=2, run=4, c='c4', cheeks='c3')
    for x in (32, 84):
        m.box(x - 3, x + 3, -24, -18, 0, 13, front='c3', side='c2', top='c4', solid=True, ground=False)
        m.cylinder(x, -21, .8, 13, 25, 'ink2', solid=False, ground=False, top=False)
        ff = Face(12, 8, 'y3')
        ff.glow(0, 0, 12, 8, 'lamp')
        m.dome(x, -21, 2.6, 27, 2.8, ff, half=False)
        m.light(x, -23, 27, 26, 'lamp', .9)
    # dome on its drum
    k = 4
    d = Face(84, 28, 'c4')
    for i in range(0, 84, 12):
        d.rect(i + 3, 5, 6, 18, 'u0')
        d.rect(i + 4, 7, 4, 15, 'u1')
        d.glow(i + 4, 7, 4, 15, 'warm')
    m.cylinder(58, 48, 25, 62 + k, 66 + k, 'c4', top='c4', solid=False)
    m.cylinder(58, 48, 21, 66 + k, 80 + k, d, top='c4', solid=False)
    m.cylinder(58, 48, 22.5, 79 + k, 81 + k, 'c4', top='c4', solid=False)
    df = Face(60, 40, 't2')
    for i in range(0, 60, 6):
        df.vline(i, 0, 40, 't1')
        df.vline(i + 1, 0, 40, 't3')
    m.dome(58, 48, 20.5, 81 + k, 21, df, ground=True)
    lf = Face(14, 14, 'c4')
    for i in (2, 6, 10):
        lf.rect(i, 3, 2, 9, 'u0')
        lf.glow(i, 3, 2, 9, 'lamp')
    m.cylinder(58, 48, 3.4, 101 + k, 108 + k, lf, top='c3', solid=False)
    m.cone(58, 48, 4, 108 + k, 114 + k, 't2')
    m.dome(58, 48, 1.2, 114.5 + k, 1.4, 'y2', half=False, cast=False)
    flagpole(m, 8, 20, 70, 24, 'u1', 'white')
    flagpole(m, 106, 20, 70, 24, 'u1', 'white')
    lantern(m, 50, 34, 14, 'y0')
    lantern(m, 66, 34, 14, 'y0')
    # clipped trees on the podium's corners
    for x in (13, 101):
        topiary(m, x, 3, 0, 19, 'c1')
    return m


BUILDINGS = [larchmont, harborview, pellham, tessellate]
