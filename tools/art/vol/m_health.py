"""Health Row: pale walls, mint joints. A family clinic, a health plan, a research institute and the hospital."""
from core import *
from kit import *


# ------------------------------------------------------------- shared helpers
def line(f, x0, y0, x1, y1, c, t=1):
    n = int(max(abs(x1 - x0), abs(y1 - y0), 1) * 2)
    for i in range(n + 1):
        a, b = x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n
        f.rect(int(round(a)), int(round(b)), t, 1, c)


def tri(f, p, q, r, c):
    """A filled triangle in art px."""
    xs, ys = (p[0], q[0], r[0]), (p[1], q[1], r[1])
    ar = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
    if not ar:
        return
    for y in range(int(min(ys)), int(math.ceil(max(ys))) + 1):
        for x in range(int(min(xs)), int(math.ceil(max(xs))) + 1):
            a, b = x + .5, y + .5
            w0 = ((q[0] - a) * (r[1] - b) - (q[1] - b) * (r[0] - a)) / ar
            w1 = ((r[0] - a) * (p[1] - b) - (r[1] - b) * (p[0] - a)) / ar
            if w0 >= -.01 and w1 >= -.01 and w0 + w1 <= 1.01:
                f.set(x, y, c)


def court(m, x0, x1, y0, y1, c='c4', joint='t3', edge='t2', h=.8, path=None):
    """Health Row's forecourt: pale slabs with mint joints and a mint border. path: (x0, x1) of a darker run to the door."""
    t = top_face(x1 - x0, y1 - y0, c)
    j = mix(c, joint, .75)
    r = Rng(int(x1) + 7)
    for k, q in enumerate(range(0, t.h, 5)):
        off = 9 * (k % 2)
        for a in range(-off, t.w, 18):
            v = r.next()
            if v < .3:
                t.rect(a, q, 18, 5, dk(c, .05) if v < .18 else lt(c, .4))
            t.vline(a, q, 5, j)
        t.hline(0, q, t.w, j)
    if path:
        a, b = int((path[0] - x0) * 2), int((path[1] - x0) * 2)
        t.rect(a, 0, b - a, t.h, mix(c, joint, .55))
        for q in range(0, t.h, 5):
            t.hline(a, q, b - a, mix(c, joint, .8))
        for q in (a, b - 1):
            t.vline(q, 0, t.h, edge)
    t.frame(0, 0, t.w, t.h, mix(c, edge, .7))
    m.box(x0, x1, y0, y1, 0, h, front=mix(c, edge, .5), side=mix(c, edge, .4), top=t, solid=False, cast=False, ground=False)


def bike(m, x, y, c='t2', z=.8):
    """A bicycle standing side on in its rack."""
    f = front_face(17, 11)
    for cx in (7, 26):
        f.ellipse(cx, 15, 6.4, 6.4, 'ink2')
        f.ellipse(cx, 15, 4.9, 4.9, 's4')
        for yy in range(9, 21):
            for xx in range(cx - 6, cx + 7):
                if ((xx + .5 - cx) ** 2 + (yy + .5 - 15) ** 2) < 4.6 ** 2:
                    f.set(xx, yy, None)
        f.hline(cx - 4, 14, 8, 's3')
        f.vline(cx, 10, 9, 's3')
    for a in ((7, 14, 12, 6), (12, 6, 22, 6), (12, 6, 16, 14), (16, 14, 22, 6), (7, 14, 16, 14), (26, 14, 22, 5)):
        line(f, *a, c, 2)
    f.rect(9, 3, 6, 2, 'ink2')
    f.rect(21, 2, 2, 4, 's2')
    f.rect(21, 1, 5, 2, 'ink2')
    m.front(x, z, y, f)
    m.cast(x + 1, x + 16, y - .3, y + .3, 1, 7)
    m.solid.append((x, x + 17, y - 1, y + 2, 0))


def tree(m, x, y, z=0, h=16, r=8, base='g2', seed=0, flowers=False, trunk='w1'):
    m.cylinder(x, y, 1.3, z, z + h, trunk, top=False, solid=z < 1, ground=False)
    q = Rng(seed + 91)
    f = Face(30, 24, base)
    for _ in range(70):
        a, b = q.int(0, 28), q.int(0, 22)
        f.rect(a, b, 2, 1, lt(base, .26) if q.next() < .55 else dk(base, .28))
    if flowers:
        for _ in range(26):
            f.rect(q.int(0, 28), q.int(0, 18), 2, 2, ('white', 'k1', 'k1', 'k0')[q.int(0, 3)])
    m.dome(x, y, r, z + h + r * .35, r * .95, f, half=False, leafy=True, ground=True)
    m.dome(x - r * .55, y - r * .45, r * .62, z + h - r * .02, r * .55, f, half=False, leafy=True, cast=False)
    m.dome(x + r * .55, y - r * .4, r * .58, z + h + r * .1, r * .5, f, half=False, leafy=True, cast=False)


def rail_slope(m, x0, x1, y, z0, z1, h=9, c='t1', top='t2', pitch=5):
    """A handrail across the view that climbs with a ramp."""
    n = max(2, int((x1 - x0) / pitch) + 1)
    for i in range(n):
        t = i / (n - 1)
        x, z = x0 + (x1 - x0) * t, z0 + (z1 - z0) * t
        m.front(x - .5, z, y, Face(2, h * S, c))
    for k, cc, th in ((h - 1, top, 1.4), (h * .5, c, .8)):
        m.poly([(x0 - .5, y, z0 + k), (x1 + .5, y, z1 + k), (x1 + .5, y, z1 + k + th), (x0 - .5, y, z0 + k + th)], cc, (0, -1, 0))
    m.boxes.append((x0, x1, y - .3, y + .3, (z0 + z1) / 2 + h - 1.5, (z0 + z1) / 2 + h - .4))
    m.solid.append((x0, x1, y - 1, y + 1.5, (z0 + z1) / 2))


def lawn(m, x0, x1, y0, y1, seed=0, h=1.2, flowers=True, rim='c3'):
    """A planted bed with a kerb."""
    t = top_face(x1 - x0, y1 - y0, 'g2')
    r = Rng(seed + 3)
    for _ in range(t.w * t.h // 9):
        a, b = r.int(0, t.w - 2), r.int(0, t.h - 1)
        t.rect(a, b, 2, 1, 'g3' if r.next() < .6 else 'g1')
    if flowers:
        for _ in range(t.w * t.h // 60):
            t.rect(r.int(2, t.w - 3), r.int(1, t.h - 2), 2, 1, ('k1', 'white', 'y2', 'p1')[r.int(0, 3)])
    t.frame(0, 0, t.w, t.h, rim)
    m.box(x0, x1, y0, y1, 0, h, front=rim, side=dk(rim, .1), top=t, solid=True, cast=False, ground=False)


def disc_glow(f, cx, cy, r, kind='sign', k=.6):
    for yy in range(int(cy - r), int(cy + r) + 1):
        w = r * r - (yy + .5 - cy) ** 2
        if w > 0:
            w = int(math.sqrt(w))
            f.glow(cx - w, yy, 2 * w, 1, kind, k)


def shrub(m, *a, **k):
    """A bush that shades nothing else: for beds and roofs with many of them."""
    bush(m, *a, **k)
    m.boxes.pop()


def person_px(f, x, y, coat, hair='w0', skin='w4', h=22):
    """A figure painted on a pane: x is the left, y the crown, in art px (8 wide)."""
    f.rect(x + 1, y, 6, 4, hair)
    f.rect(x + 2, y + 2, 4, 5, skin)
    f.rect(x, y + 8, 8, h - 8, coat)
    f.vline(x + 7, y + 8, h - 8, dk(coat, .25))


# ---------------------------------------------------------------- Brightwater
def brightwater():
    """Brightwater Family Clinics: white render and warm timber, a steep slate gable, a deep canopy that carries the
    name, a pharmacy wing under a meadow roof, a ramp, bikes and a blossom tree."""
    m = Model('co_brightwater')
    court(m, 6, 118, -21, 20, path=(56, 80))
    # ---- pharmacy wing: timber, set back, meadow on the roof
    PH = 33
    f = front_face(38, PH)
    boards(f, 0, 0, f.w, f.h, 'w3', pitch=6, vertical=True, seed=1)
    f.rect(0, f.h - 8, f.w, 8, 'c2')
    f.hline(0, f.h - 8, f.w, 'c4')
    shop_window(f, 8, 21, 46, 30, 'white', goods=['t2', 'white', 'r3', 'u3', 'y2', 'g3'])
    f.hline(11, 34, 40, 'c3')
    for i, c in enumerate(('white', 't3', 'r3', 'y2', 'white', 'u3', 'k1', 't2')):
        f.rect(12 + i * 5, 29 + (i % 3), 3, 5 - (i % 3), c)
    s = side_face(50, PH, 'w2')
    parapet_box(m, 0, 38, 16, 66, 0, PH, f, s, roof='g2', rim='white', lip=3)
    mt = top_face(33, 45, 'g2')
    r = Rng(12)
    for b in range(mt.h):
        for a in range(0, mt.w, 2):
            v = math.sin(a * .11 + b * .25) + math.sin(b * .33 - a * .05)
            c = 'g3' if v > .5 else 'g2' if v > -.7 else mix('g2', 'g1', .6)
            if r.next() < .16:
                c = ('g4', 'k1', 'y2', 'white', 'p1', 'g1', 'g4')[r.int(0, 6)]
            mt.rect(a, b, 2, 1, c)
    m.top(2.5, 35.5, 18.5, 63.5, PH - 2.6, mt)
    for i, (a, b) in enumerate(((7, 57), (13, 60), (20, 58), (6, 24), (26, 60))):
        bush(m, a, b, PH - 3, 3.0, seed=i, flowers=True, base='g3' if i % 2 else 'g2')
    # a glazed rooflight in the meadow
    rf = front_face(11, 4, 'white')
    rf.rect(2, 2, rf.w - 4, 4, 'u2')
    rt = top_face(11, 13, 'white')
    glass(rt, 2, 2, rt.w - 4, rt.h - 4, 'sky')
    rt.glow(2, 2, rt.w - 4, rt.h - 4, 'warm', .8)
    rt.vline(rt.w // 2, 0, rt.h, 'white')
    m.box(11, 22, 32, 45, PH - 3, PH + 1, front=rf, side='s4', top=rt, solid=False, ground=False)
    awning(m, 2, 29, 16, 26, drop=5, out=6, c='t1', c2='white', stripe=3, valance=2)
    # its own little board: a green cross and the word
    pb = front_face(26, 7, 't0')
    pb.frame(0, 0, pb.w, pb.h, 't2')
    small_text(pb, 'PHARMACY', 4, 5, 'white')
    pb.glow(1, 1, pb.w - 2, pb.h - 2, 'green', .3)
    m.box(2, 28, 14.8, 16, 26.2, 33.2, front=pb, side='t0', top='t2', solid=False, ground=False)
    # ---- the gabled wing
    X0, X1, Y0, Y1, H, RISE = 36, 100, 8, 72, 44, 39
    f = front_face(64, H, 'white')
    plaster(f, 0, 0, f.w, f.h, 'white', 2)
    f.rect(0, f.h - 6 - 8, f.w, 14, 'c2')
    for a in range(0, f.w, 12):
        f.vline(a, f.h - 14, 14, 't3')
    f.hline(0, f.h - 14, f.w, 'c4')
    f.rect(0, 0, f.w, 9, 'w3')
    f.hline(0, 8, f.w, 'w1')
    for a in (0, 122):
        f.rect(a, 0, 6, f.h - 14, 'w3')
        f.vline(a, 0, f.h - 14, 'w4')
        f.vline(a + 5, 0, f.h - 14, 'w1')
    for a, fig in ((8, 0), (94, 1)):
        window(f, a, 28, 27, 44, 'w4', tone='teal', cols=2, rows=3, sill='w4')
        # the waiting room: a figure, a lamp, chairs along the wall
        if fig:
            person_px(f, a + 5, 46, 'k0', 'w1', 'w4', 20)
        else:
            person_px(f, a + 15, 48, 'y1', 'w0', 'w3', 18)
        f.rect(a + (15 if fig else 5), 61, 7, 5, 'y2')
        f.rect(a + (15 if fig else 5), 55, 2, 10, 'y1')
        f.vline(a + 13, 31, 38, 'w4')
    door(f, 46, 26, 36, 54, 't1', glassy=True, frame='w4', tone='teal')
    s = side_face(Y1 - Y0, H, 'white')
    plaster(s, 0, 0, s.w, s.h, 'white', 5)
    s.rect(0, s.h - 14, s.w, 14, 'c2')
    for a in (0, 10, 20, 30):
        s.rect(a, 0, 2, s.h, 'w3')
    for q in (3, 13, 23):
        window(s, q, 32, 7, 34, 'w4', tone='teal', cols=1, rows=3, sill='w4')
    m.box(X0, X1, Y0, Y1, 0, H, front=f, side=s, top=False)
    g = front_face(64, RISE)
    boards(g, 0, 0, g.w, g.h, 'w3', pitch=6, vertical=True, seed=8)
    # a loft light under the emblem
    window(g, 26, 52, 76, 22, 'white', tone='teal', cols=6, rows=1, sill='w4', glow='warm')
    for a, c in ((36, 't2'), (60, 'g3'), (84, 'g2')):
        g.ellipse(a, 68, 4, 3, c)
    g.hline(0, 48, g.w, 'w4')
    g.rect(0, 49, g.w, 2, 'w1')
    # the sprout in its ring
    cx, cy = 64, 33
    g.ellipse(cx, cy, 14, 14, 't0')
    g.ellipse(cx, cy, 13, 13, 't2')
    g.ellipse(cx, cy, 10, 10, 'white')
    disc_glow(g, cx, cy, 10, 'sign', .55)
    line(g, cx - 1, cy + 7, cx - 1, cy - 1, 't1', 2)
    for (dx, dy, rx, ry, c) in ((-5, -3, 3.6, 2.4, 'g2'), (4, -5, 4.4, 2.8, 'g3')):
        g.ellipse(cx + dx, cy + dy, rx, ry, c)
        g.hline(cx + dx - 1, cy + dy - 1, 3, 'g4')
    gable_roof(m, X0, X1, Y0, Y1, H, RISE, 's1', over=4, kind='slate', wall=g, wallside='white')
    # rooflights on the right-hand slope, lying in the slates
    k = (RISE + 0) / 32.0
    zr = lambda x: H + (100 - x) * k + 1.9  # noqa: E731

    for y, on in ((20, 1), (38, 0)):
        t = Face(11, 40, 's5')
        glass(t, 1, 3, 9, 34, 'sky', seed=int(y))
        t.hline(1, 20, 9, 's5')
        if on:
            t.glow(1, 3, 9, 34, 'warm', .85)
        m.quad((91, y, zr(91)), (0, 11, 0), (-9, 0, 9 * k), t, (RISE, 0, 32))
    doorway(m, 68, 4, 8, 18, 27)
    chimney(m, 71, 48, 62, 92, 8, 8, 'c1', pots=2, smoke=True)
    # ---- porch: a paved deck, two broad steps, the ramp climbing to it from the left
    df = front_face(58, 4, 'c3')
    df.hline(0, 0, df.w, 'white')
    for a in range(0, df.w, 14):
        df.vline(a, 1, df.h, 't3')
    dt = top_face(58, 20, lt('c3', .25))
    for q in range(0, dt.h, 5):
        dt.hline(0, q, dt.w, mix('c3', 't3', .7))
    m.box(41, 99, -12, 8, 0, 4, front=df, side='c2', top=dt, solid=True, ground=False)
    steps(m, 56, 80, -12, n=2, rise=2, run=4, c='c3')
    m.walkable([(42, -11, 4), (98, -11, 4), (98, 8, 4), (42, 8, 4)])
    ry0, ry1 = -11, 2
    m.poly([(8, ry0, .8), (41.5, ry0, 4), (41.5, ry1, 4), (8, ry1, .8)], lambda u, d, x, y, z: np.where(((u % 6) < .6)[..., None], np.array(mix('c3', 't3', .5)), np.array(RGB['c3'])), (-3.2, 0, 33.5))
    m.poly([(8, ry0, 0), (41.5, ry0, 0), (41.5, ry0, 4), (8, ry0, .8)], 'c2', (0, -1, 0))
    m.walkable([(6, ry0, .8), (42, ry0, 4), (42, ry1, 4), (6, ry1, .8)])
    rail_slope(m, 9, 41, ry0, .8, 4)
    rail_slope(m, 9, 39, ry1, .8, 4)
    rail_front(m, 41, 55, -12, 4, h=9, c='t1', top='t2', pitch=6)
    rail_front(m, 81, 99, -12, 4, h=9, c='t1', top='t2', pitch=6)
    rail_side(m, 98.6, -12, 6, 4, 4, h=9, c='t1', top='t2')
    # beds between ramp and pharmacy
    lawn(m, 4, 35, 5, 14, seed=4)
    for i in range(5):
        bush(m, 8 + i * 6, 10, 1.2, 3.1 + (i % 2) * .5, seed=20 + i, flowers=i % 2 == 0)
    # ---- the canopy on timber posts; it carries the name
    m.begin_layer('canopy', -11)
    ct = 39
    canopy(m, 35, 103, -10, 8, ct, 3, 'w3', 'w4', glow='lamp')
    for x in (43.5, 95.5):
        post(m, x, -9.5, 4, ct, 'w3', r=1.4)
        for sx in (-1, 1):
            b = Face(14, 14)
            for q in range(14):
                b.rect(q if sx > 0 else 13 - q, q, 2, 3, 'w2')
            m.front(x + (1 if sx > 0 else -8), ct - 7, -9.6, b if sx < 0 else _flip(b))
    sign(m, 'BRIGHTWATER', 69, ct + 3, -10, face='white', ink='t0', rim='t1', pad=5)
    m.end_layer()
    m.light(68, 2, 30, 26, 'lamp', .6)
    lantern(m, 57, 28, 8, r=16)
    lantern(m, 79.5, 28, 8, r=16)
    # ---- garden down the sunny side
    lawn(m, 103, 111, 10, 48, seed=9)
    for i, (y, rr) in enumerate(((16, 3.4), (24, 3), (32, 3.6), (40, 3.2), (45, 3))):
        bush(m, 107, y, 1.2, rr, seed=40 + i, flowers=i != 2)
    tree(m, 112, 3, 0, 15, 8, 'k1', seed=3, flowers=True)
    lawn(m, 109, 118, -1, 7, seed=6, flowers=False)
    bike(m, 85, -17, 't2')
    bike(m, 102, -16, 'r3')
    return m


def _flip(f):
    g = Face(f.w, f.h)
    for y in range(f.h):
        for x in range(f.w):
            g.set(f.w - 1 - x, y, f.get(x, y)) if f.get(x, y)[3] else None
    return g


# --------------------------------------------------------------------- Summit
def ribbon(f, x, y, w, h, tone='blue', seed=0, bay=14, frame='white', people=True, on=.62):
    """One storey's strip window: a continuous band of glass in bays, blinds at different heights, some rooms lit."""
    r = Rng(seed * 31 + 7)
    f.rect(x, y, w, h, 's0')
    glass(f, x, y + 1, w, h - 2, tone, seed, glint=False)
    # one long reflection leaning across the whole band
    o = int(r.next() * w * .5)
    for j in range(1, h - 1):
        for q in range(16):
            a = x + o + q + (h - j)
            if a < x + w and q != 11:
                f.set(a, y + j, GLASS[tone][2 if q < 11 else 3])
    n = 0
    for a in range(x, x + w - 3, bay):
        ww = min(bay, x + w - a)
        t = r.next()
        if t < .34:
            b = r.int(3, max(4, h - 6))
            f.rect(a + 1, y + 1, ww - 1, b, 's5')
            for q in range(y + 2, y + 1 + b, 2):
                f.hline(a + 1, q, ww - 1, 's4')
        elif people and t < .46 and ww >= 10 and h >= 14:
            person_px(f, a + 3, y + h - 12, ('t2', 'k0', 'y1', 'u3')[n % 4], ('w0', 'w1', 'ink2')[n % 3], ('w4', 'w3', 'w4')[n % 3], 11)
        elif t < .56:
            f.ellipse(a + 5, y + h - 4, 3, 3, 'g2')
            f.set(a + 4, y + h - 6, 'g3')
        if r.next() < on:
            f.glow(a + 1, y + 1, ww - 1, h - 2, 'win' if r.next() < .7 else 'cool', .6 + .4 * r.next())
        f.vline(a, y, h, frame)
        n += 1
    f.vline(x + w - 1, y, h, frame)
    f.hline(x, y + h - 1, w, dk('s5', .1))


def ribbon_floors(w, h, side=False, seed=0, base='white', ground=16, fl=12, tone='blue', bay=14, gfrom=0, on=.62):
    """A wall of ribbon-window storeys; storeys are counted from the pavement so every block's floors line up.
    gfrom: the height above the street at which this wall starts."""
    f = (side_face if side else front_face)(w, h, base)
    panels(f, 0, 0, f.w, f.h, base, pw=28 if not side else 12, ph=fl * 2, joint='s4')
    z = ground
    i = 0
    while z + fl <= gfrom + h + .1:
        if z >= gfrom - .1:
            yy = f.h - int((z - gfrom + fl) * 2)
            m0 = 0 if side else 6
            ribbon(f, m0, yy + 5, f.w - 2 * m0, 14, tone, seed + i, bay=bay if not side else 5, people=not side, on=on)
            f.hline(0, yy, f.w, 's4')
            f.hline(m0, yy + 19, f.w - 2 * m0, 's4')
            f.hline(m0, yy + 4, f.w - 2 * m0, 's3')
        z += fl
        i += 1
    if gfrom < ground:
        gh = int((ground - gfrom) * 2)
        ashlar(f, 0, f.h - gh, f.w, gh, 'c3', bh=8, bw=28 if not side else 10, joint=mix('c3', 't3', .7), seed=seed)
        f.hline(0, f.h - gh, f.w, 'c4')
    return f


def prism(m, prof, y0, y1, face, side='u1', seed=0, snow=None):
    """A solid whose front outline is the polyline prof [(x, z)...] from left to right, running straight back."""
    xa, xb, zb = prof[0][0], prof[-1][0], max(p[1] for p in prof)

    def top(x):
        for (ax, az), (bx, bz) in zip(prof, prof[1:]):
            if ax <= x <= bx and bx > ax:
                return az + (bz - az) * (x - ax) / (bx - ax)
        return 0
    for c in range(face.w):
        t = top(xa + (c + .5) / S)
        face.rect(c, 0, 1, max(0, int(round((zb - t) * S))), None)
    sid = m.sid()
    m.front(xa, 0, y0, face, sid=sid)
    for i, ((ax, az), (bx, bz)) in enumerate(zip(prof, prof[1:])):
        if az == bz and ax == bx:
            continue
        n = (az - bz, 0, bx - ax)
        L = max(2, abs(az - bz))
        t = Face((y1 - y0) / 2, L * 2, side)
        for q in range(0, t.h, 12):
            t.hline(0, q, t.w, lt(side, .3))
        for q in range(0, t.w, 5):
            t.vline(q, 0, t.h, lt(side, .3))
        for q in range(t.h):
            a = int((q * .5 + seed * 5 + i * 9) % 26)
            if a < t.w:
                t.rect(a, q, 2, 1, lt(side, .45))
        for q in range(0, t.h, 4):
            zz = max(az, bz) - q / 2
            t.glow(0, q, t.w, 4, 'warm' if zz < 64 else 'cool', .5 - zz / 220)
        if snow:
            for q in range(t.h):
                zz = max(az, bz) - q / 2
                for c in range(t.w):
                    if zz > snow(i, c):
                        t.set(c, q, 'white' if az < bz else 's5')
                        t.glow(c, q, 1, 1, 'cool', .3)
        if az >= bz:
            m.quad((bx, y0, bz), (0, y1 - y0, 0), (ax - bx, 0, az - bz), t, n)
        else:
            m.quad((ax, y1, az), (0, y0 - y1, 0), (bx - ax, 0, bz - az), t, n)
    x = xa
    while x < xb - .5:
        h = min(top(x + .1), top(min(x + 6, xb) - .1), top(x + 3))
        if h > 4:
            m.cast(x, min(x + 6, xb), y0 + .2, y1, 0, h - 2.5, ground=int(x - xa) % 12 == 0)
        x += 6
    m.solid.append((xa, xb, y0, y1, 0))


def pine(m, x, y, z=0, h=24, r=6, seed=0):
    m.cylinder(x, y, 1.1, z, z + 5, 'w1', top=False, solid=z < 2, ground=False)
    q = Rng(seed + 5)
    for i in range(4):
        rr = r * (1 - i * .2)
        z0 = z + 4 + i * (h - 6) * .22
        f = Face(24, 16, ('g1', 'g1', 'g2', 'g2')[i])
        for _ in range(24):
            f.rect(q.int(0, 22), q.int(0, 14), 2, 1, 'g2' if q.next() < .6 else 'g0')
        for a in range(0, 24, 3):
            f.rect(a, 14 - (a % 2), 2, 2, 'g0')
        m.cone(x, y, rr, z0, z0 + (h - 4) * .42, f, cast=False)
    m.cast(x - r * .6, x + r * .6, y - r * .6, y + r * .6, z + 5, z + h * .45)
    m.cast(x - r * .3, x + r * .3, y - r * .3, y + r * .3, z + h * .45, z + h * .85)
    m.shadows.append((x - r * .5, x + r * .5, y - r * .5, y + r * .5, 0, h * .7))


def boulder(m, x, y, z, r, h=None, c='s3', seed=0):
    f = Face(16, 10, c)
    q = Rng(seed + 2)
    for _ in range(12):
        f.rect(q.int(0, 14), q.int(0, 8), 3, 1, lt(c, .2) if q.next() < .5 else dk(c, .2))
    m.dome(x, y, r, z, h or r * .9, f)
    m.discs.append((x, y, r, 0)) if z < 2 else None


def summit():
    """Summit Health Plan: white blocks with blue ribbon windows climb in steps behind a jagged glass mountain, which
    is the entrance hall. Its tips are white, like snow. Pines and rocks at its foot, solar panels on the top roof."""
    m = Model('co_summit')
    court(m, 6, 126, -22, 30, path=(29, 53))
    # ---- three office blocks, floors lined up at 16 + 12n
    parapet_box(m, 0, 54, 26, 82, 0, 54, ribbon_floors(54, 54, seed=2), ribbon_floors(56, 54, True, seed=3), roof='s3', rim='white', lip=4)
    parapet_box(m, 46, 114, 24, 88, 0, 90, ribbon_floors(68, 90, seed=11), ribbon_floors(64, 90, True, seed=12, on=.5), roof='s3', rim='white', lip=4)
    # the top floor, set back behind a terrace: darker glass under a thin oversailing roof
    f = front_face(52, 16, 's1')
    curtain_wall(f, 0, 0, f.w, f.h, 'white', 'sky', cw=13, ch=40, seed=5)
    s = side_face(46, 16, 's1')
    curtain_wall(s, 0, 0, s.w, s.h, 'white', 'blue', cw=6, ch=40, seed=6)
    m.box(56, 108, 40, 86, 86, 102, front=f, side=s, top='s3', solid=False)
    m.box(53, 111, 36, 88, 102, 105, front='white', side='s5', top='s4', solid=False)
    for (y, n) in ((42, 3), (62, 2)):
        solar(m, 57, y, 105, n=n, w=15, d=15, h=6)
    hvac(m, 92, 64, 105, 14, 14, 8)
    vent(m, 87.5, 84, 105, 8)
    rail_front(m, 57, 113, 25, 90, h=6, c='s2', top='white', pitch=6, solid=False)
    for x in (84, 92, 100, 107):
        shrub(m, x, 31, 86, 3.4, seed=int(x), base='g2')
    # left roof: a garden terrace
    for i, x in enumerate((5, 12, 19)):
        shrub(m, x, 31 + i % 2, 50, 3.6, seed=i + 60, flowers=True)
    hvac(m, 6, 56, 50, 16, 14, 8)
    # ---- member services: a low wing at the right with a planted roof
    f = front_face(40, 28, 'white')
    panels(f, 0, 0, f.w, f.h, 'white', pw=20, ph=14, joint='s4')
    f.rect(0, f.h - 5, f.w, 5, 'c2')
    ribbon(f, 5, 23, 70, 28, 'blue', 77, bay=18, people=False, on=1)
    for i, (c, hr) in enumerate((('t2', 'w0'), ('y1', 'w1'), ('k0', 'ink2'))):
        x = 10 + i * 22
        person_px(f, x, 31, c, hr, 'w4' if i % 2 else 'w3', 14)
        f.rect(x - 1, 32, 2, 4, 'ink2')            # a headset
        f.rect(x - 4, 43, 18, 7, 'w3')
        f.hline(x - 4, 43, 18, 'w4')
        f.rect(x + 9, 37, 6, 6, 'ink2')
        f.rect(x + 10, 38, 4, 4, 'u4')
    f.rect(0, 5, f.w, 11, 'u1')
    f.hline(0, 5, f.w, 'u2')
    small_text(f, 'MEMBER CARE', 9, 8, 'white')
    f.glow(2, 7, f.w - 4, 7, 'sign', .22)
    s = side_face(28, 28, 'white')
    s.rect(0, 5, s.w, 11, 'u1')
    ribbon(s, 2, 23, s.w - 4, 26, 'blue', 78, bay=5, people=False, on=1)
    parapet_box(m, 76, 116, 8, 36, 0, 28, f, s, roof='g2', rim='white', lip=3)
    rt = top_face(35, 16, 'g2')
    q = Rng(8)
    for _ in range(90):
        rt.rect(q.int(0, rt.w - 2), q.int(0, rt.h - 1), 2, 1, ('g3', 'g1', 'g4', 'white', 'y2')[q.int(0, 4)])
    m.top(78.5, 113.5, 10.5, 24, 25.4, rt)
    for x in (82, 90, 99, 108):
        shrub(m, x, 17, 25, 3.2, seed=int(x) + 3, base='g3' if x % 2 else 'g2')
    # ---- the glass mountain
    P = {'L0': (8, 0), 'L1': (8, 32), 'L2': (20, 66), 'N': (24, 61), 'T': (39, 130), 'R1': (51, 86), 'P': (56, 95), 'R2': (67, 56), 'R3': (74, 34),
         'R4': (74, 0), 'a': (24, 30), 'b': (37, 60), 'c': (41, 93), 'd': (54, 62), 'e': (58, 31), 'f': (41, 33), 'B': (28, 0), 'C': (55, 0)}
    ff = front_face(66, 130, 'u2')
    px = lambda k: ((P[k][0] - 8) * 2, (130 - P[k][1]) * 2)  # noqa: E731
    F = [('L0', 'L1', 'a', 'u3', .5), ('L0', 'a', 'B', 'u2', .9), ('L1', 'L2', 'a', 'u4', .4), ('L2', 'N', 'a', 'u2', .5), ('N', 'b', 'a', 'u3', .7),
         ('N', 'T', 'c', 'u4', .4), ('N', 'c', 'b', 'u3', .55), ('T', 'R1', 'c', 'u2', .4), ('c', 'R1', 'd', 'u1', .5), ('c', 'd', 'b', 'u2', .75),
         ('R1', 'P', 'd', 'u3', .4), ('P', 'R2', 'd', 'u1', .5), ('d', 'R2', 'e', 'u2', .6), ('R2', 'R3', 'e', 'u1', .5), ('R3', 'R4', 'e', 'u2', .6),
         ('e', 'R4', 'C', 'u1', .9), ('b', 'd', 'e', 'u3', .8), ('b', 'e', 'f', 'u2', .95), ('b', 'f', 'a', 'u2', .9), ('a', 'f', 'B', 'u3', 1), ('f', 'C', 'B', 'u2', 1), ('f', 'e', 'C', 'u3', 1)]
    key = {}
    for i, (a, b, c, col_, k) in enumerate(F):
        tri(ff, px(a), px(b), px(c), col_)
        ax, ay = min(px(a)[0], px(b)[0], px(c)[0]), min(px(a)[1], px(b)[1], px(c)[1])
        bx, by = max(px(a)[0], px(b)[0], px(c)[0]), max(px(a)[1], px(b)[1], px(c)[1])
        t = Face(ff.w, ff.h)
        tri(t, px(a), px(b), px(c), 'ink')
        for yy in range(int(ay), int(by) + 1):
            run = [xx for xx in range(int(ax), int(bx) + 1) if t.get(xx, yy)[3]]
            if run:
                zz = 130 - yy / 2
                lit_ = (yy - 20) % 24 not in (0, 1)
                kk = (1.0 - zz / 170) * (.72 + .28 * k) if zz < 62 else (.62 - zz / 260) * (.6 + .4 * k)
                ff.glow(run[0], yy, run[-1] - run[0] + 1, 1, 'win' if zz < 62 else 'cool', kk if lit_ else kk * .55)
            for xx in run:
                key[(xx, yy)] = i
    # sky reflection, floor plates and mullions, all faint
    for (xx, yy), i in key.items():
        c = ff.get(xx, yy)[:3]
        d = (xx * 1.0 + yy * .5 + i * 23) % 60
        if d < 9 or 12 < d < 14:
            c = lt(c, .22)
        if (yy - 20) % 24 in (0, 1):
            c = mix(c, 'u0', .34)
        if (xx + i * 3) % 12 == 0:
            c = lt(c, .20)
        ff.set(xx, yy, c)
    edges = set()
    for (a, b, c, _, _) in F:
        for e in ((a, b), (b, c), (c, a)):
            edges.add(tuple(sorted(e)))
    for a, b in sorted(edges):
        (ax, ay), (bx, by) = px(a), px(b)
        line(ff, ax, ay, bx, by, 'white', 2)
        for q in range(int(max(abs(bx - ax), abs(by - ay))) + 1):
            w = q / max(abs(bx - ax), abs(by - ay))
            ff.glow(int(round(ax + (bx - ax) * w)), int(round(ay + (by - ay) * w)), 2, 1, 'sign', .92)
    # snow on the tips
    jag = lambda x: (3, 0, 5, 1, 6, 2, 0, 4)[int(x / 3) % 8]  # noqa: E731
    for xx in range(ff.w):
        wx = 8 + xx / 2
        zz = 104 if 30 < wx < 51 else 81 if wx >= 51 else 56
        zz += jag(xx) * (1 if zz > 60 else .6)
        for yy in range(int((130 - zz) * 2)):
            left = wx < 39 if 30 < wx < 51 else wx < 56 if wx >= 51 else wx < 20
            ff.set(xx, yy, 'white' if left else 's5')
            if yy % 7 == 3 and xx % 5 < 3 and not left:
                ff.set(xx, yy, 's4')
    line(ff, *px('T'), px('T')[0] + 3, px('T')[1] + 44, 's4', 1)
    # a lobby tree and a stair behind the lowest panes
    for (cx, cy, rr) in ((20, 214, 9), (14, 220, 7), (27, 221, 7)):
        ff.ellipse(cx, cy, rr, rr * .8, 'g2')
        ff.ellipse(cx - 2, cy - 2, rr * .55, rr * .4, 'g3')
    ff.rect(19, 224, 3, 30, 'w2')
    for q in range(9):
        ff.rect(100 + q * 3, 240 - q * 5, 4, 3, 'white')
        ff.rect(100 + q * 3, 243 - q * 5, 4, 1, 's2')
    ff.glow(17, 184, 82, 27, 'win', 0)          # the canopy and the name hang in front of this
    ff.rect(0, ff.h - 5, ff.w, 5, 'c3')
    ff.hline(0, ff.h - 5, ff.w, 'c4')
    prism(m, [P[k] for k in ('L0', 'L1', 'L2', 'N', 'T', 'R1', 'P', 'R2', 'R3', 'R4')], 4, 38, ff, 'u1',
          snow=lambda i, c: 104 + (c * 7 % 5) if i in (3, 4) else 81 + (c * 5 % 5) if i in (5, 6) else 57 if i in (1, 2) else 999)
    # ---- the way in: a white portal, a canopy with the name
    pf = front_face(34, 33, 'white')
    panels(pf, 0, 0, pf.w, pf.h, 'white', pw=17, ph=16, joint='s4')
    pf.rect(6, 12, 56, 54, 's0')
    glass(pf, 7, 13, 54, 53, 'blue', 4)
    pf.glow(7, 13, 54, 53, 'win', .9)
    for q in (6, 61):
        pf.rect(q, 12, 2, 54, 's2')
    door(pf, 16, 16, 36, 50, 'u1', glassy=True, frame='white', tone='sky', knob='s5')
    m.box(24, 58, 0, 6, 0, 33, front=pf, side='s5', top='white', solid=True, ground=False)
    doorway(m, 41, 0, 0, 18, 25)
    m.begin_layer('canopy', -13)
    canopy(m, 18, 64, -13, 2, 33, 3, 'u1', 'white', glow='lamp')
    for x in (21, 61):
        post(m, x, -11.5, 0, 33, 's4', r=1)
    sign(m, 'SUMMIT', 41, 36, -13, face='u1', ink='white', rim='u4', pad=9)
    m.end_layer()
    m.light(41, -1, 26, 22, 'lamp', .7)
    # ---- rock garden, pines, planters
    lawn(m, 8, 21, -18, 0, seed=31, flowers=False)
    pine(m, 13, -3, 1, 30, 6.5, seed=1)
    boulder(m, 18, -7, 1, 3.6, seed=2)
    boulder(m, 13, -13, 1, 3, seed=4)
    shrub(m, 18, -14, 1, 2.6, seed=5, flowers=True)
    lawn(m, 74, 104, -10, 4, seed=33, flowers=True)
    pine(m, 79, -1, 1, 24, 5.5, seed=6)
    pine(m, 88, 0, 1, 18, 4.5, seed=7)
    boulder(m, 84, -6, 1, 3.4, seed=8)
    boulder(m, 95, -4, 1, 2.6, seed=9)
    shrub(m, 100, -4, 1, 3, seed=10, flowers=True)
    lawn(m, 118, 125, 6, 28, seed=35)
    pine(m, 121, 12, 1, 27, 6, seed=9)
    pine(m, 122, 24, 1, 21, 5, seed=12)
    return m


# ------------------------------------------------------------------ Halvorsen
def helix(f, cx, y0, y1, amp, period, phase=0.0, a='t3', b='y2', w=4):
    """A double helix painted upright on a face: rungs first, then whichever strand is behind, then the one in front."""
    pts = []
    for y in range(y0, y1):
        t = 2 * math.pi * (y - y0) / period + phase
        pts.append((y, cx + amp * math.sin(t), cx - amp * math.sin(t), math.cos(t)))
    base = (('r3', 'u4'), ('k1', 'g4'), ('y3', 'u3'), ('white', 't2'))
    for i, (y, p, q, d) in enumerate(pts):
        if i % 8 in (3, 4) and abs(p - q) > 9:
            l, r = int(min(p, q)), int(max(p, q))
            c = base[(i // 8) % 4]
            mid = (l + r) // 2
            f.rect(l, y, mid - l, 1, c[0] if i % 8 == 3 else dk(c[0], .25))
            f.rect(mid, y, r - mid, 1, c[1] if i % 8 == 3 else dk(c[1], .25))
            f.glow(l, y, r - l, 1, 'cool', .9)
    for front in (0, 1):
        for (y, p, q, d) in pts:
            for (x, c, depth, kind) in ((p, a, d, 'green'), (q, b, -d, 'lamp')):
                if (depth > 0) == bool(front):
                    x = int(round(x - w / 2))
                    cc = c if front else dk(c, .18)
                    f.rect(x, y, w, 1, cc)
                    f.set(x, y, lt(cc, .45))
                    f.set(x + w - 1, y, dk(cc, .3))
                    f.glow(x, y, w, 1, kind, 1.0 if front else .6)


def lab_floor(f, x, y, w, h, seed=0, bay=16, side=False):
    """A storey of laboratory glass: benches with flasks, hoods and the odd scientist; different lights in each bay."""
    r = Rng(seed * 17 + 3)
    f.rect(x, y, w, h, 't0')
    glass(f, x, y, w, h, 'teal', seed, glint=False)
    for i, a in enumerate(range(x, x + w - 2, bay)):
        ww = min(bay, x + w - a)
        t = r.next()
        if not side:
            f.rect(a, y + h - 7, ww, 2, 's5')
            f.rect(a, y + h - 5, ww, 5, 's2')
            if t < .4:
                for q in range(3):
                    c = ('r3', 'y2', 'u3', 'g4', 'k1', 't3')[r.int(0, 5)]
                    b = a + 4 + q * 4
                    f.rect(b, y + h - 10, 3, 3, c)
                    f.rect(b + 1, y + h - 12, 1, 2, 'white')
            elif t < .66:
                person_px(f, a + 4, y + h - 21, 'white', ('w0', 'w1', 'y1')[i % 3], ('w4', 'w3')[i % 2], 16)
            elif t < .82:
                f.rect(a + 3, y + 3, ww - 6, h - 10, 's4')
                f.rect(a + 5, y + 6, ww - 10, h - 16, 'u4')
                f.hline(a + 3, y + 3, ww - 6, 'white')
            else:
                f.rect(a, y, ww, h * 2 // 3, 's5')
                for q in range(y + 2, y + h * 2 // 3, 2):
                    f.hline(a, q, ww, 's4')
        if r.next() < .74:
            f.glow(a, y, ww, h, 'cool' if r.next() < .55 else 'win', .7 + .3 * r.next())
    o = int(r.next() * w * .6)
    for j in range(h):
        for q in range(8):
            a = x + o + q + (h - j) // 2
            if a < x + w and q != 5:
                f.set(a, y + j, mix(f.get(a, y + j)[:3], 't3', .35))


def halvorsen():
    """Halvorsen Health Research: a glass drum with a two-storey-high double helix turning inside it, a lab block behind
    white fins, a bristle of fume stacks on the roof, a sample bay and a nitrogen tank."""
    m = Model('co_halvorsen')
    court(m, 5, 130, -20, 30, path=(17, 39))
    # ---- lab block
    X0, X1, Y0, Y1, H = 40, 116, 18, 88, 82
    f = front_face(X1 - X0, H, 'white')
    panels(f, 0, 0, f.w, f.h, 'white', pw=38, ph=22, joint='s4')
    for i in range(3):
        yy = 28 + i * 32
        lab_floor(f, 6, yy, f.w - 12, 24, seed=i + 2)
        f.hline(6, yy - 1, f.w - 12, 's3')
        f.rect(6, yy + 24, f.w - 12, 2, 't2')
    ashlar(f, 0, f.h - 36, f.w, 36, 'c4', bh=9, bw=30, joint=mix('c3', 't3', .8), seed=3)
    f.rect(0, f.h - 38, f.w, 2, 't1')
    s = side_face(Y1 - Y0, H, 'white')
    panels(s, 0, 0, s.w, s.h, 'white', pw=12, ph=22, joint='s4')
    for i in range(3):
        yy = 28 + i * 32
        for q in (3, 14, 25):
            lab_floor(s, q, yy, 7, 24, seed=i * 3 + q, bay=7, side=True)
            s.vline(q + 3, yy, 24, 'white')
        s.rect(0, yy + 24, s.w, 2, 't2')
    ashlar(s, 0, s.h - 36, s.w, 36, 'c4', bh=9, bw=12, joint=mix('c3', 't3', .8), seed=5)
    # ground-floor window: the cold store, freezers in a row
    window(f, 34, f.h - 30, 38, 22, 'white', tone='teal', cols=3, rows=1, sill='t2', glow='cool')
    for q in range(3):
        f.rect(38 + q * 11, f.h - 24, 8, 13, 's5')
        f.rect(39 + q * 11, f.h - 23, 6, 5, 'u3')
        f.set(44 + q * 11, f.h - 15, 'r3')
    parapet_box(m, X0, X1, Y0, Y1, 0, H, f, s, roof='s3', rim='white', lip=4)
    # fins: they stand clear of the glass and throw long shadows across it
    for i in range(9):
        x = 54 + i * 7.5
        ff = front_face(1.5, 47, 'white')
        ff.vline(2, 0, ff.h, 't2')
        m.box(x, x + 1.5, Y0 - 3.5, Y0, 20, 67, front=ff, side='t3', top='white', solid=False, ground=False)
    band(m, X0, X1, Y0 - 2.5, Y1, 67, 2, 'white', out=1)
    for i in range(6):
        y = 27 + i * 11
        m.box(X1, X1 + 2.5, y, y + 1.2, 20, 67, front='white', side='t3', top='white', solid=False, ground=False, cast=False)
    sign(m, 'HALVORSEN', 86.5, 70, Y0 - 1, face='t0', ink='white', rim='t2', pad=4)
    # ---- roof: a greenhouse, the plant room, and the stacks
    zr = H - 4
    gf = front_face(26, 7, 'white')
    for q in range(1, gf.w - 1, 8):
        gf.rect(q, 2, 7, gf.h - 3, 't2')
        gf.ellipse(q + 3, 10, 3, 3, 'g2')
        gf.set(q + 2, 8, ('k1', 'y2', 'r3')[q % 3])
        gf.set(q + 4, 9, 'g4')
    gf.glow(1, 2, gf.w - 2, gf.h - 3, 'green', .9)
    m.box(86, 112, 25, 37, zr, zr + 7, front=gf, side='t2', top=False, solid=False, ground=False)
    rf = Face(28 * 2, m.slope_px(7, 6), 't3')
    for q in range(0, rf.w, 7):
        rf.vline(q, 0, rf.h, 'white')
    for q in range(rf.w):
        if q % 7 and (q + 4) % 19 < 6:
            rf.vline(q, 1, rf.h - 2, 'u4')
    rf.hline(0, 0, rf.w, 'white')
    rf.hline(0, rf.h - 1, rf.w, 's4')
    rf.glow(1, 1, rf.w - 2, rf.h - 2, 'green', .55)
    m.roof_front(85, 113, 24, 31, zr + 7, zr + 13, rf)
    m.poly([(112, 25, zr + 7), (112, 37, zr + 7), (112, 31, zr + 13)], 't2', (1, 0, 0))
    pf = front_face(58, 12, 's4')
    ribs(pf, 0, 0, pf.w, pf.h, 's4', pitch=6)
    for q in (10, 46, 82):
        pf.rect(q, 6, 24, 14, 's1')
        for yy in range(7, 20, 3):
            pf.hline(q, yy, 24, 's3')
    ps = side_face(32, 12, 's4')
    ribs(ps, 0, 0, ps.w, ps.h, 's4', pitch=4)
    m.box(54, 112, 48, 82, zr, zr + 12, front=pf, side=ps, top='s4', solid=False)
    zt = zr + 12
    for i, (x, y, h) in enumerate(((61, 58, 25), (71, 58, 30), (81, 58, 27), (91, 58, 33), (101, 58, 28), (68, 72, 24), (86, 72, 27), (105, 72, 22))):
        st = Face(16, h * 2, 's5')
        st.rect(0, 6, 16, 5, 't2')
        for q in range(16, st.h, 14):
            st.hline(0, q, 16, 's3')
            st.hline(0, q + 1, 16, 'white')
        m.cylinder(x, y, 3.8, zt, zt + 5, 's3', top='s4', solid=False, ground=False, cast=False)
        m.cylinder(x, y, 2.3, zt + 4, zt + h, st, top='ink2', solid=False, ground=i < 5)
        m.cylinder(x, y, 3.1, zt + h - 5, zt + h - 3, 's4', top='s5', solid=False, ground=False, cast=False)
        if i in (1, 3, 6):
            m.fx.append(dict(type='smoke', at=m.proj(x, y, zt + h + 2)))
    m.box(57, 105, 55.2, 56, zt + 14, zt + 15.2, front='s2', side='s1', top='s4', solid=False, ground=False, cast=False)
    m.dome(91, 58, 1.4, zt + 34.5, 1.6, 'r3', half=False, cast=False)
    m.fx.append(dict(type='blink', at=m.proj(91, 57, zt + 34.5)))
    hvac(m, 58, 27, zr, 18, 14, 8)
    # ---- the drum
    R, ZT = 23, 104
    cx, cy = 28, 27
    d = Face(4 * R, ZT * 2, 't0')
    for yy in range(d.h):
        for xx in range(d.w):
            v = (xx + (d.h - yy) * .5) % 86
            c = mix('t0', 'u1', .55) if v < 40 else mix('t0', 'u2', .55) if v < 58 else mix('t1', 'u2', .5) if 61 < v < 65 else mix('t0', 'u0', .4)
            d.set(xx, yy, c)
    d.glow(0, 0, d.w, d.h, 'cool', .22)
    for yy in range(18, d.h - 60, 26):
        d.hline(0, yy, d.w, mix('t2', 'u2', .5))
    helix(d, d.w // 2, 14, d.h - 62, 30, 100, phase=.5, w=8)
    # mullions follow the curve: closer together towards the sides
    for i in range(-4, 5):
        x = int(d.w / 2 + math.sin(i * math.pi / 9.4) * d.w / 2)
        for yy in range(d.h):
            d.set(x, yy, mix(d.get(x, yy)[:3], 'white', .6))
    # galleries round the foot of the drum, with people
    for yy in (d.h - 58,):
        d.rect(0, yy, d.w, 4, 'white')
        d.hline(0, yy + 4, d.w, 's3')
    d.glow(0, d.h - 53, d.w, 48, 'win', .8)
    d.rect(0, d.h - 6, d.w, 6, 'c3')
    d.hline(0, d.h - 6, d.w, 'white')
    for i, x in enumerate((8, 74, 82)):
        d.ellipse(x, d.h - 16, 4, 6, 'g2')
        d.ellipse(x - 1, d.h - 18, 2, 3, 'g3')
        d.rect(x - 2, d.h - 11, 5, 5, 'c4')
    m.cylinder(cx, cy, R, 0, ZT, d, top=False)
    m.cylinder(cx, cy, R + 1.6, ZT, ZT + 4, Face(8, 8, 'white'), top='s5', solid=False)
    m.cylinder(cx, cy, R + .8, 29.5, 32, 'white', top='s5', solid=False, ground=False, cast=False)
    df = Face(80, 26, 't2')
    for q in range(0, 80, 10):
        df.vline(q, 0, 26, 'white')
    for q in range(80):
        if 18 < q < 34 and q % 10:
            df.vline(q, 2, 22, 't3')
    df.hline(0, 14, 80, 'white')
    df.glow(0, 0, 80, 26, 'green', .5)
    m.dome(cx, cy, R - 3, ZT + 4, 11, df)
    m.cylinder(cx, cy, 2.6, ZT + 14, ZT + 17, 'white', top='s4', solid=False, ground=False, cast=False)
    # ---- the way in: a glass porch in a mint frame
    pf = front_face(28, 30, 't2')
    pf.frame(0, 0, pf.w, pf.h, 't1')
    pf.hline(1, 1, pf.w - 2, 't3')
    glass(pf, 5, 7, pf.w - 10, pf.h - 8, 'teal', 3)
    pf.glow(5, 7, pf.w - 10, pf.h - 8, 'win', .9)
    door(pf, 10, 10, 36, 50, 'white', glassy=True, frame='t0', tone='teal', knob='t1')
    m.box(14, 42, -6, 12, 0, 30, front=pf, side='t1', top='t3', solid=True, ground=False)
    doorway(m, 28, 0, -6, 18, 25)
    canopy(m, 11, 45, -11, 8, 30, 3, 'white', 't3', glow='lamp')
    m.light(28, -9, 26, 24, 'lamp', .8)
    ct = top_face(26, 11, 't2')                 # a glazed light in the canopy
    glass(ct, 2, 1, ct.w - 4, ct.h - 2, 'teal', 5)
    for q in (0, 17, 34, 51):
        ct.vline(q, 0, ct.h, 'white')
    ct.glow(1, 1, ct.w - 2, ct.h - 2, 'win', .6)
    m.top(15, 41, -7, 4, 33.05, ct)
    for x in (9.5, 46.5):
        topiary(m, x, -4, .8, h=17, pot='t2')
    # ---- sample bay
    f = front_face(42, 30, 'c4')
    ashlar(f, 0, 0, f.w, f.h, 'c4', bh=9, bw=30, joint=mix('c3', 't3', .8), seed=9)
    f.rect(0, 0, f.w, 13, 't1')
    f.hline(0, 0, f.w, 't3')
    small_text(f, 'SAMPLES', 20, 4, 'white')
    for (a, c) in ((8, 'white'),):          # a flask
        f.rect(a + 2, 2, 3, 4, c)
        tri(f, (a + 3.5, 4), (a - 1, 11), (a + 8, 11), c)
        f.rect(a + 1, 9, 5, 2, 'y2')
    f.rect(6, 17, 48, 43, 's1')
    f.rect(9, 20, 42, 40, 'ink2')
    for yy in range(20, 34, 4):
        f.rect(9, yy, 42, 3, 's5')
        f.hline(9, yy + 3, 42, 's3')
    f.rect(9, 34, 42, 2, 'y2')
    f.rect(9, 36, 42, 24, 's0')
    for (a, b, w, h, c) in ((12, 47, 12, 13, 'white'), (14, 39, 8, 8, 't3'), (26, 50, 14, 10, 'u4'), (41, 44, 9, 16, 's4')):
        f.rect(a, b, w, h, c)
        f.frame(a, b, w, h, dk(c, .3))
        f.rect(a + w // 2 - 1, b + 2, 3, 3, 'r3')
    f.glow(9, 36, 42, 24, 'cool', .95)
    window(f, 60, 20, 18, 24, 'white', tone='teal', cols=1, rows=2, sill='t2', blind=.35)
    for q in range(17, 60, 8):
        for a in (2, 56):
            f.rect(a, q, 2, 4, 'y2' if (q // 8) % 2 else 'ink2')
    s = side_face(20, 30, 'c4')
    s.rect(0, 0, s.w, 13, 't1')
    window(s, 2, 20, 6, 22, 'white', tone='teal', cols=1, rows=2)
    parapet_box(m, 76, 118, 0, 20, 0, 30, f, s, roof='s3', rim='white', lip=3)
    fd = front_face(26, 5, 's3')
    for q in range(0, fd.w, 10):
        fd.rect(q, 0, 5, 3, 'y2')
        fd.rect(q + 5, 0, 5, 3, 'ink2')
    m.box(78, 104, -7, 0, 0, 5, front=fd, side='s2', top='s4', solid=True, ground=False)
    for (x, y, z, w, h, c) in ((79.5, -5, 5, 8, 7, 'white'), (81, -4, 12, 6, 5, 't3'), (94, -5, 5, 7, 6, 'u4')):
        b = front_face(w, h, c)
        b.frame(0, 0, b.w, b.h, dk(c, .3))
        b.rect(b.w // 2 - 2, b.h // 2 - 1, 5, 2, 'r3')
        b.hline(1, 2, b.w - 2, dk(c, .15))
        m.box(x, x + w, y, y + 4.5, z, z + h, front=b, side=dk(c, .1), top=lt(c, .3), solid=False, ground=False)
    lantern(m, 111, 23.5, 0, r=18)
    # ---- the nitrogen tank, breathing a little frost, behind a rail
    tf = Face(26, 76, 'white')
    tf.rect(0, 14, 26, 8, 't2')
    for q in range(-8, 9):                      # cold: a snowflake
        tf.set(13, 38 + q, 't1')
        tf.set(12, 38 + q, 't1')
        if abs(q) < 8:
            tf.rect(12 + q, 38 + int(round(q * .55)), 2, 1, 't1')
            tf.rect(12 + q, 38 - int(round(q * .55)), 2, 1, 't1')
    for q in (4, 52, 66):
        tf.hline(0, q, 26, 's4')
    m.box(116, 130, 22, 38, 0, 3, front='s3', side='s2', top='s4', solid=True, ground=False)
    m.cylinder(123, 28, 6, 3, 41, tf, top=False, ground=True)
    m.dome(123, 28, 6, 41, 4, 'white')
    vent(m, 123, 28, 44, 4, r=.9)
    m.fx.append(dict(type='smoke', at=m.proj(123, 28, 50)))
    # ---- planting
    lawn(m, 50, 74, 4, 14, seed=51)
    for i, x in enumerate((55, 62, 69)):
        shrub(m, x, 9, 1.2, 3.3, seed=70 + i, flowers=True)
    tree(m, 60, -6, .5, 14, 6.5, 'g3', seed=8)
    lawn(m, 56, 65, -9, -3, seed=52, flowers=False)
    return m


# ------------------------------------------------------------------ Ridgeview
def ward_floor(f, y, seed, x0, x1, w=13, h=16, pitch=18, spandrel='s5', side=False, pair=False):
    """One storey of ward windows: white frames, every blind at its own height, curtains, a plant, someone looking out."""
    r = Rng(seed * 53 + 9)
    n = 0
    a = x0
    while a + w <= x1:
        t = r.next()
        lit_ = r.next() < .58
        kw = {}
        if t < .42:
            kw['blind'] = (.25, .45, .7, .95)[r.int(0, 3)]
        elif t < .60:
            kw['curtain'] = ('t3', 'k1', 'u4', 'y3')[r.int(0, 3)]
        elif t < .70:
            kw['plant'] = True
        window(f, a, y, w, h, 'white', cols=1 if side or w < 12 else 2, rows=1, glow='win' if r.next() < .75 else 'cool', k=(.65 + .35 * r.next()) if lit_ else .0, seed=seed + n, **kw)
        if not side and t > .88:
            person_px(f, a + 3, y + 5, ('t2', 'k0', 'white')[n % 3], ('w0', 's4', 'w1')[n % 3], ('w4', 'w3')[n % 2], h - 7)
        f.rect(a - 1, y + h, w + 2, 2, 's4')
        f.hline(a - 1, y + h, w + 2, 'white')
        if not side and spandrel:
            f.rect(a + 1, y + h + 3, w - 2, 3, spandrel)
        n += 1
        a += pitch + ((4 if n % 2 == 0 else -3) if pair else 0)


def plus_mark(f, cx, cy, r, face='t1', ink='white', shape='disc'):
    """The hospital's mark: a rounded plus."""
    if shape == 'disc':
        f.ellipse(cx, cy, r, r, dk(face, .3) if face != 'white' else 's3')
        f.ellipse(cx, cy, r - 1, r - 1, face)
    a, b = int(round(r * .62)), int(round(r * .24))
    f.rect(int(cx - b), int(cy - a), 2 * b, 2 * a, ink)
    f.rect(int(cx - a), int(cy - b), 2 * a, 2 * b, ink)


def ambulance(m, x, y, z=.8):
    """Parked side on, nose to the right; a lamp bar on its roof."""
    def wheels(f, xs):
        for cx in xs:
            f.ellipse(cx, f.h - 4, 5.6, 5.6, 's1')
            f.ellipse(cx, f.h - 4, 4.6, 4.6, 'ink')
            f.ellipse(cx, f.h - 4, 2.2, 2.2, 's4')
    f = front_face(24, 17, 'white')
    f.rect(0, 14, f.w, 5, 'r2')
    f.hline(0, 14, f.w, 'r3')
    f.rect(0, 21, f.w, 2, 'y2')
    f.frame(0, 0, f.w, f.h - 4, 's4')
    f.vline(30, 2, 26, 's4')
    glass(f, 33, 4, 12, 8, 'blue', 3)
    f.glow(33, 4, 12, 8, 'win', .8)
    f.rect(9, 3, 13, 13, 'white')
    plus_mark(f, 15.5, 9.5, 8, 'white', 't1', shape='no')
    f.rect(0, f.h - 5, f.w, 5, None)
    f.rect(0, f.h - 7, f.w, 2, 's1')
    wheels(f, (12,))
    m.box(x, x + 24, y, y + 11, z, z + 17, front=f, side='s5', top='white', solid=True, ground=True)
    c = front_face(10, 13, 'white')
    for r in range(8):
        c.rect(c.w - (8 - r), r, 8 - r, 1, None)
    for r in range(3, 11):
        c.rect(3, r, max(0, 10 + r // 2 - 2), 1, 'u1')
    for r in range(3, 11):
        c.set(6 + (11 - r) // 2, r, 'u3')
        c.set(7 + (11 - r) // 2, r, 'u3')
    c.rect(0, 14, c.w, 4, 'r2')
    c.hline(0, 14, c.w, 'r3')
    c.vline(1, 2, 18, 's4')
    c.rect(c.w - 2, 13, 2, 3, 'y3')
    c.glow(c.w - 2, 13, 2, 3, 'lamp')
    c.rect(0, c.h - 5, c.w, 5, None)
    c.rect(0, c.h - 7, c.w, 2, 's1')
    wheels(c, (9,))
    m.box(x + 24, x + 34, y + .5, y + 10.5, z, z + 13, front=c, side='s5', top=False, solid=True, ground=False, cast=False)
    m.top(x + 24, x + 30, y + .5, y + 10.5, z + 13, 'white')
    m.quad((x + 34, y + .5, z + 9), (0, 10, 0), (-4, 0, 4), 'u2', (1, 0, 1))
    m.cast(x + 24, x + 33, y + 1, y + 10, z + 2, z + 11)
    b = front_face(8, 2.5, 'u3')
    b.rect(0, 0, 8, 5, 'r3')
    b.glow(0, 0, 8, 5, 'red')
    b.glow(8, 0, 8, 5, 'screen')
    m.box(x + 15, x + 23, y + 2, y + 5, z + 17, z + 19.5, front=b, side='u2', top='u4', solid=False, ground=False, cast=False)
    m.fx.append(dict(type='blink', at=m.proj(x + 17, y + 2, z + 18.5)))


def ridgeview():
    """Ridgeview Health System: a white ward tower on a broad podium, red band, glazed stair tower with the lit health
    mark on top, a helipad on struts, a roof garden for patients and an ambulance under the emergency canopy."""
    m = Model('co_ridgeview')
    court(m, 6, 118, -22, 18, path=(66, 90))
    # the ambulance bay: dark tarmac with yellow hatching
    ab = top_face(53, 23, 's2')
    r = Rng(4)
    for _ in range(120):
        ab.set(r.int(0, ab.w - 1), r.int(0, ab.h - 1), 's1' if r.next() < .5 else 's3')
    ab.frame(0, 0, ab.w, ab.h, 'white')
    for q in range(76, 104, 6):
        for j in range(12):
            a = q + j // 1
            if 76 <= a < 103:
                ab.rect(a, 18 - j, 2, 1, 'y2')
    m.top(7, 60, -14, 9, .95, ab)
    # ---- podium
    X1, PH = 102, 40
    f = front_face(X1, PH, 'white')
    panels(f, 0, 0, f.w, f.h, 'white', pw=34, ph=20, joint='s4')
    ashlar(f, 0, f.h - 12, f.w, 12, 'c3', bh=6, bw=28, joint=mix('c3', 't3', .8), seed=2)
    f.rect(0, 0, f.w, 5, 'r2')
    f.hline(0, 0, f.w, 'r3')
    f.hline(0, 5, f.w, 's4')
    # emergency doors and the triage desk behind glass, at the left
    f.rect(8, 27, 78, 53, 's1')
    glass(f, 10, 29, 74, 51, 'blue', 6)
    f.glow(10, 50, 74, 30, 'win', 1)          # only what shows under the canopy
    for q in (10, 28, 47, 66, 83):
        f.rect(q, 27, 2, 53, 'white')
    f.hline(10, 44, 74, 'white')
    person_px(f, 53, 50, 't2', 'w0', 'w4', 28)
    person_px(f, 70, 52, 'white', 'w1', 'w3', 26)
    # lobby glass each side of the main door
    for a in (112, 180):
        window(f, a, 30, 20, 38, 'white', cols=2, rows=2, sill='s4', plant=True)
    window(f, 92, 30, 14, 26, 'white', cols=1, rows=2, sill='s4', blind=.4)
    s = side_face(76, PH, 'white')
    panels(s, 0, 0, s.w, s.h, 'white', pw=13, ph=20, joint='s4')
    s.rect(0, 0, s.w, 5, 'r2')
    s.rect(0, s.h - 12, s.w, 12, 'c3')
    for q in (3, 12, 21, 30):
        window(s, q, 32, 6, 30, 'white', cols=1, rows=3, sill='s4', blind=(.3 if q % 2 else None))
    parapet_box(m, 0, X1, 10, 86, 0, PH, f, s, roof='s3', rim='white', lip=3)
    # ---- patients' wing: two floors over the lobby, a garden on its roof
    f = front_face(46, 26, 'white')
    f.rect(0, 0, f.w, f.h, 'white')
    for i in range(2):
        yy = 6 + i * 24
        f.rect(0, yy - 1, f.w, 18, 's5')
        ward_floor(f, yy, 21 + i, 4, f.w - 1, w=19, h=15, pitch=22, spandrel=None)
        f.hline(0, yy - 2, f.w, 's4')
    s = side_face(44, 26, 'white')
    for i in range(2):
        ward_floor(s, 6 + i * 24, 31 + i, 2, s.w, w=5, h=15, pitch=7, side=True)
    parapet_box(m, 56, X1, 14, 58, PH - 1, PH + 25, f, s, roof='c3', rim='white', lip=2, solid=False)
    zg = PH + 23
    lw = top_face(38, 13, 'g2')
    r = Rng(3)
    for _ in range(80):
        lw.rect(r.int(0, lw.w - 2), r.int(0, lw.h - 1), 2, 1, ('g3', 'g1', 'g4')[r.int(0, 2)])
    lw.ellipse(38, 7, 11, 4, 'c4')
    lw.ellipse(38, 7, 7, 2.4, 'g3')
    m.top(60, 98, 18, 31, zg + .2, lw)
    for i, (x, y) in enumerate(((62, 20), (68, 28), (96, 20), (91, 29), (62, 29))):
        shrub(m, x, y, zg, 2.9, seed=80 + i, flowers=True)
    tree(m, 80, 26, zg, 7, 4.6, 'g3', seed=4)
    person(m, 73.5, 19, zg, 't2', 'w1', 'w4', 11)
    person(m, 87, 20, zg, 'u4', 's4', 'w3', 11)
    # ---- the ward tower
    TZ0, TZ1 = PH - 1, 126
    W0, W1, TY0, TY1 = 32, 97, 28, 82
    hh = TZ1 - TZ0
    f = front_face(W1 - W0, hh, 'white')
    s = side_face(TY1 - TY0, hh, 'white')
    for g, sd in ((f, False), (s, True)):
        panels(g, 0, 0, g.w, g.h, 'white', pw=36 if not sd else 9, ph=24, joint='s4')
    fl = lambda i: 38 + i * 23  # noqa: E731  the top of storey i's windows, in art px from the roof
    std = dict(w=13, h=15, pitch=20)
    styles = (dict(w=24, h=16, pitch=28, spandrel=None), dict(std, spandrel='t3'), dict(std, pair=True, spandrel=None),
              dict(std, spandrel='t3'), dict(w=20, h=15, pitch=28, spandrel=None), dict(std, spandrel=None))
    for i in range(6):
        ward_floor(f, fl(i), 41 + i, 8, f.w - 40, **styles[i])
        ward_floor(s, fl(i), 61 + i, 2, s.w - 2, w=5, h=15, pitch=6 + i % 2, side=True)
    # the red band under the roof, the plus in a white disc
    for g in (f, s):
        g.rect(0, 9, g.w, 22, 'r2')
        g.hline(0, 9, g.w, 'r3')
        g.hline(0, 30, g.w, 'r1')
        g.hline(0, 31, g.w, 's4')
        g.rect(0, 12, g.w, 1, 'r3')
        g.rect(0, 27, g.w, 1, 'r1')
    f.ellipse(24, 20, 13, 13, 's4')
    f.ellipse(24, 20, 12, 12, 'white')
    plus_mark(f, 24, 20, 13, 'white', 't1', shape='no')
    disc_glow(f, 24, 20, 12, 'sign', .75)
    parapet_box(m, W0, W1, TY0, TY1, TZ0, TZ1, f, s, roof='s3', rim='white', lip=3, solid=False)
    # day rooms: a glazed bay running up the right of the tower
    by0, by1 = zg - 1, 109
    b = front_face(15, by1 - by0, 'white')
    for i in range(4):
        yy = 5 + i * 23
        if yy + 17 > b.h:
            break
        glass(b, 2, yy, 26, 17, 'sky', seed=i * 7)
        b.glow(2, yy, 26, 17, 'win' if i % 2 else 'cool', .95)
        b.vline(10, yy, 17, 'white')
        b.vline(19, yy, 17, 'white')
        if i != 1:
            person_px(b, 12 if i else 4, yy + 5, ('t2', 'u1', 'k0', 'y1')[i], ('w0', 's4', 'w1', 'w0')[i], 'w4', 12)
        b.rect(20, yy + 12, 7, 5, ('r3', 'y2', 'g3', 't2')[i])
    bs = side_face(5, by1 - by0, 'u2')
    m.box(79, 94, TY0 - 5, TY0, by0, by1, front=b, side=bs, top='white', solid=False, ground=False)
    # ---- the stair tower: glass, flights zigzagging up, the lit mark on top
    SX0, SX1, SY0, SY1, SZ = 14, 32, 20, 44, 134
    f = front_face(SX1 - SX0, SZ - TZ0, 'white')
    glass(f, 4, 6, f.w - 8, f.h - 10, 'blue', 9, glint=False)
    for yy in range(6, f.h - 4):
        for xx in range(4, f.w - 4):
            v = (xx + (f.h - yy) * .5) % 60
            if v < 9 or 12 < v < 14:
                f.set(xx, yy, 'u2' if v < 9 else 'u3')
    f.glow(4, 6, f.w - 8, f.h - 10, 'cool', .62)
    n = 0
    for yy in range(16, f.h - 6, 23):
        f.rect(4, yy, f.w - 8, 3, 'white')
        f.hline(4, yy + 3, f.w - 8, 'u0')
        for q in range(0, 20):
            xx = 7 + q if n % 2 else f.w - 8 - q
            f.rect(xx, yy + 3 + q, 2, 3, 's5')
            f.set(xx, yy - 4 + q, 'u3')
            f.glow(xx, yy + 3 + q, 2, 2, 'sign', .9)
        if n in (1, 3):
            person_px(f, 9 if n % 2 == 0 else 20, yy + 11, ('t2', 'white')[n // 3], 'w1', 'w4', 12)
        n += 1
    s = side_face(SY1 - SY0, SZ - TZ0, 'white')
    glass(s, 2, 6, s.w - 4, s.h - 10, 'blue', 4)
    s.glow(2, 6, s.w - 4, s.h - 10, 'cool', .5)
    for yy in range(16, s.h - 6, 23):
        s.rect(2, yy, s.w - 4, 3, 'white')
    m.box(SX0, SX1, SY0, SY1, TZ0, SZ, front=f, side=s, top='s4', solid=False)
    m.box(SX0 - 1, SX1 + 1, SY0 - 1, SY1 + 1, SZ, SZ + 2, front='white', side='s5', top='s5', solid=False, ground=False)
    k = front_face(18, 18, 't1')
    k.frame(0, 0, k.w, k.h, 'white')
    k.frame(1, 1, k.w - 2, k.h - 2, 't0')
    k.hline(2, 2, k.w - 4, 't3')
    k.glow(1, 1, k.w - 2, k.h - 2, 'green', .4)
    plus_mark(k, 18, 18, 18, 't1', 'white', shape='no')
    for (a, b_, c, d) in ((14, 7, 8, 22), (7, 14, 22, 8)):
        k.glow(a, b_, c, d, 'sign', 1)
    m.box(SX0, SX1, SY0 + 3, SY0 + 11, SZ + 2, SZ + 20, front=k, side='t0', top='white', solid=False, ground=False)
    # ---- helipad on struts, with lamps round the rim
    hx, hy, hr, hz = 67, 54, 24, 136
    for (dx, dy) in ((-14, -10), (0, -14), (14, -10), (-10, 10), (12, 10)):
        m.cylinder(hx + dx, hy + dy, 1.4, TZ1 - 3, hz, 's4', top=False, solid=False, ground=False)
    m.box(hx - 9, hx + 9, hy - 6, hy + 8, TZ1 - 3, hz, front='s2', side='s1', top=False, solid=False, ground=False)
    t = Face(4 * hr, 2 * hr, 's1')
    c0, c1 = 2 * hr, hr
    r = Rng(6)
    for _ in range(150):
        t.rect(r.int(0, t.w), r.int(0, t.h), 2, 1, 's0' if r.next() < .6 else 's2')
    t.ellipse(c0, c1, 2 * hr - 3, hr - 1.5, 'white')
    t.ellipse(c0, c1, 2 * hr - 5, hr - 2.5, 's1')
    t.ellipse(c0, c1, 2 * hr * .66, hr * .66, 'y2')
    t.ellipse(c0, c1, 2 * hr * .66 - 4, hr * .66 - 2, 's0')
    for a in (-12, 7):
        t.rect(c0 + a, c1 - 8, 5, 16, 'white')
    t.rect(c0 - 10, c1 - 1, 20, 3, 'white')
    t.glow(c0 - 12, c1 - 8, 5, 16, 'sign', .55)
    t.glow(c0 + 7, c1 - 8, 5, 16, 'sign', .55)
    t.glow(c0 - 7, c1 - 1, 14, 3, 'sign', .55)
    rim = Face(48, 6, 's4')
    for q in range(0, 48, 6):
        rim.rect(q, 1, 3, 3, 'r2')
    m.cylinder(hx, hy, hr, hz, hz + 3, rim, top=t, solid=False, ground=True)
    for i in range(12):
        a = i * math.pi / 6 + .2
        x, y = hx + math.cos(a) * (hr - .6), hy + math.sin(a) * (hr - .6)
        lf = front_face(1.5, 2, 'y3' if i % 2 else 'g4')
        lf.glow(0, 0, 3, 4, 'lamp' if i % 2 else 'green')
        m.front(x - .75, hz + 3, y, lf, unlit=True)
        if i % 3 == 0:
            m.fx.append(dict(type='blink', at=m.proj(x, y, hz + 4)))
    # windsock and stair head
    m.box(37.6, 38.4, 30, 30.8, TZ1 - 3, TZ1 + 17, front='s4', side='s2', solid=False, ground=False, cast=False)
    for i in range(4):
        m.box(38.4 + i * 2.2, 40.6 + i * 2.2, 30 + i * .1, 30.8, TZ1 + 13.5 + i * .2, TZ1 + 17 - i * .4, front='y1' if i % 2 == 0 else 'white', side='y0', solid=False, ground=False, cast=False)
    hvac(m, 4, 52, PH - 3, 16, 14, 8)
    hvac(m, 4, 32, PH - 3, 9, 12, 6)
    # ---- emergency canopy and the ambulance
    ambulance(m, 10, -11)
    m.begin_layer('canopy', -13)
    canopy(m, 4, 51, -14, 10, 28, 1, 'white', 'white', glow='lamp')
    e = front_face(47, 7, 'r2')
    e.hline(0, 0, e.w, 'r3')
    e.hline(0, e.h - 1, e.w, 'r1')
    e.glow(1, 1, e.w - 2, e.h - 2, 'red', .32)
    small_text(e, 'EMERGENCY', 20, 5, 'white')
    white = RGB['white']
    for yy in range(5, 10):
        for xx in range(20, 76):
            if e.get(xx, yy)[:3] == white:
                e.glow(xx, yy, 1, 1, 'sign', 1)
    for a in (9, 83):
        for q in (0, 3, 6):  # chevrons, pointing the ambulances in
            for k in range(3):
                e.rect(a - 4 + q + k, 4 + k, 1, 1, 'white')
                e.rect(a - 4 + q + k, 8 - k, 1, 1, 'white')
    et = top_face(47, 24, 's5')
    for q in range(0, et.w, 20):
        et.vline(q, 0, et.h, 's4')
    et.frame(0, 0, et.w, et.h, 'white')
    m.box(4, 51, -14, 10, 29, 36, front=e, side='r1', top=et, solid=False, ground=False)
    for x in (6.5, 48.5):
        post(m, x, -12, 0, 28, 's5', r=1.3)
        m.box(x - 1.4, x + 1.4, -13.5, -10.5, 2, 6, front='y2', side='y1', top='y3', solid=False, ground=False, cast=False)
    m.end_layer()
    m.light(28, 0, 14, 20, 'lamp', .7)
    # ---- the main way in
    p_ = front_face(28, 27, 'white')
    p_.rect(4, 4, 48, 50, 's1')
    glass(p_, 5, 5, 46, 49, 'sky', 2)
    p_.glow(5, 5, 46, 49, 'win', .9)
    door(p_, 10, 8, 36, 46, 'white', glassy=True, frame='s1', tone='blue', knob='r2')
    m.box(64, 92, 0, 12, 0, 27, front=p_, side='s5', top='s5', solid=True, ground=False)
    doorway(m, 78, 0, 0, 18, 23)
    canopy(m, 61, 95, -6, 4, 25, 3, 'r2', 'r3', glow='lamp')
    sign(m, 'RIDGEVIEW', 77, 30, 9, face='white', ink='r1', rim='r2', pad=4)
    m.light(78, -4, 22, 24, 'lamp', .8)
    planter(m, 95, 107, -6, 1, z=0, h=5, c='white', seed=5)
    planter(m, 54, 62, -4, 2, z=0, h=5, c='white', seed=9)
    lawn(m, 104, 111, 12, 46, seed=71)
    for i, y in enumerate((16, 25, 34, 42)):
        shrub(m, 107.5, y, 1.2, 3.1, seed=90 + i, flowers=i % 2 == 0)
    return m


BUILDINGS = [brightwater, summit, halvorsen, ridgeview]
