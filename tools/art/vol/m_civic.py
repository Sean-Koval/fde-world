"""Civic Center: the county hall, the player's own workshop, and the Learning Center."""
from core import *
from core import EMIT
from kit import *
from faces import head


# ------------------------------------------------------------ this module's own parts
def glow_scene(f, x, y, w, h, k=1.0, warm=(1.2, 1.02, .76), inside=None):
    """Light a painted interior at night in its own colours, so the people and furniture in it stay readable."""
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            if inside and not inside(xx, yy):
                continue
            c = f.get(xx, yy)[:3]
            e = tuple(min(255, int(c[i] * warm[i])) for i in range(3))
            EMIT[e] = e
            f.glow(xx, yy, 1, 1, e, k)


def figure(f, x, y, coat='u1', hair='w0', skin='w4', h=24, point=0, legs=None):
    """A person seen through glass, 12 px wide, feet (or the desk) at row y. point: an arm out to the left or right."""
    t = y - h
    head(f, x + 2, t - 2, hair)
    b = h - 8 if not legs else int((h - 8) * .55)
    f.rect(x + 1, t + 8, 10, b, coat)
    f.hline(x + 2, t + 8, 8, lt(coat, .25))
    f.vline(x + 10, t + 9, b - 1, dk(coat, .3))
    if legs:
        f.rect(x + 2, t + 8 + b, 3, h - 8 - b, legs)
        f.rect(x + 7, t + 8 + b, 3, h - 8 - b, legs)
    if point:
        a = x + 11 if point > 0 else x - 5
        f.rect(a, t + 9, 6, 2, coat)
        f.rect(a + (6 if point > 0 else -1), t + 9, 2, 2, skin)


def reflect(f, x, y, w, h, a=60, at=.1, wide=6, c='u4'):
    for j in range(h):
        base = int(x + w * at + (h - j) * .5)
        for k in range(wide + 5):
            if k in (wide, wide + 1, wide + 2):
                continue
            if x <= base + k < x + w:
                f.blend(base + k, y + j, c, a)


def raised(m, f, x, z, y, depth=3, edge='w1'):
    """A cut-out with real thickness: its silhouette stacked back from y + depth to y."""
    e = Face(f.w, f.h)
    for yy in range(f.h):
        for xx in range(f.w):
            if f.get(xx, yy)[3]:
                e.set(xx, yy, edge)
    for i in range(int(depth * 2), 0, -1):
        m.front(x, z, y + i / 2, e)
    m.front(x, z, y, f)


def ridge_cap(m, p, q, c='s2', w=1.6, up=.7):
    (x0, y0, z0), (x1, y1, z1) = p, q
    m.poly([(x0 - w / 2, y0, z0 + up), (x0 + w / 2, y0, z0 + up), (x1 + w / 2, y1, z1 + up), (x1 - w / 2, y1, z1 + up)], c, (0, -(z1 - z0) - .01, y1 - y0))


def ramp_x(m, x0, x1, y0, y1, z0, c='c4', wall='c3'):
    """A ramp falling to the right along the front, from z0 at x0 to the pavement at x1, with a rail on the street side."""
    w = x1 - x0
    f = front_face(w, z0, wall)
    ashlar(f, 0, 0, f.w, f.h, wall, bh=8, bw=26, seed=3)
    for r in range(f.h):
        for a in range(f.w):
            if r < a / f.w * f.h:
                f.set(a, r, None)
    m.front(x0, 0, y0, f)
    m.poly([(x0, y0, z0), (x0, y1, z0), (x1, y1, 0), (x1, y0, 0)][::-1], c, (z0, 0, w))
    m.walkable([(x0 - 1, y0 + 1, z0), (x1, y0 + 1, 0), (x1, y1, 0), (x0 - 1, y1, z0)])
    n = 6
    for k, cc in ((11, 's1'), (10, 'ink2'), (6, 'ink2')):
        m.poly([(x0, y0, z0 + k), (x1 - 1, y0, k), (x1 - 1, y0, k + 1), (x0, y0, z0 + k + 1)], cc, (0, -1, 0))
    for i in range(n + 1):
        t = i / n
        a = x0 + (w - 1) * t
        z = z0 * (1 - t)
        m.front(a, z, y0 - .05, Face(2, 22, 'ink2'))
        if i < n:
            m.solid.append((a, a + w / n, y0 - 1, y0 + 1, z))


def folk(m, x, y, z, coat, hair, legs='u0', h=15):
    """Somebody standing in the open: a cut-out with a head, a coat and legs."""
    f = Face(14, h * S)
    figure(f, 1, f.h, coat, hair, h=f.h - 1, legs=legs)
    m.front(x - 3.5, z, y, f)


def shelves(f, x, y, w, h, row=12, seed=0, wood='w3'):
    """Bookshelves, 12 px to a shelf: rows of coloured spines, the odd leaning book and a plant."""
    f.rect(x, y, w, h, 'w1')
    r = Rng(seed * 31 + 7)
    cs = ('r2', 'u2', 't2', 'y1', 'c3', 'g2', 'p1', 'u1', 'r3', 't1', 'y2', 'white')
    for yy in range(y, y + h, row):
        a = x + 1
        while a < x + w - 1:
            t = r.next()
            ww = r.int(1, 3)
            if t < .10:
                a += r.int(2, 4)
                continue
            hh = r.int(row - 6, row - 3)
            c = cs[r.int(0, 11)]
            ww = min(ww, x + w - 1 - a)
            b = yy + row - 2
            if b < y + h:
                f.rect(a, max(y, b - hh), ww, min(hh, b - y), c)
                if ww > 1:
                    f.vline(a + ww - 1, max(y, b - hh), min(hh, b - y), dk(c, .25))
                if hh > 6:
                    f.hline(a, b - hh + 2, ww, lt(c, .4))
            a += ww
        if yy + row - 2 < y + h:
            f.hline(x, yy + row - 2, w, wood)
            f.hline(x, yy + row - 1, w, dk(wood, .4)) if yy + row - 1 < y + h else None


def string_lights(m, x0, x1, z, y, sag=5, n=7, c='ink2'):
    """A swag of bulbs across the view, with its top corners at height z."""
    w = x1 - x0
    f = front_face(w, sag + 4)
    for a in range(f.w):
        t = a / max(1, f.w - 1)
        r = int(4 * t * (1 - t) * sag * 2)
        f.set(a, r, c)
    for i in range(n):
        t = (i + .5) / n
        a = int(t * f.w)
        r = int(4 * t * (1 - t) * sag * 2)
        f.rect(a - 1, r + 1, 3, 1, 'w1')
        f.rect(a - 1, r + 2, 3, 3, 'y2')
        f.set(a, r + 3, 'white')
        f.glow(a - 1, r + 2, 3, 3, 'lamp', 1)
    m.front(x0, z - sag - 4, y, f)
    m.light((x0 + x1) / 2, y - 2, z - sag, w * .6, 'warm', .55)


# ----------------------------------------------------------------------- Pell County
def pellcounty():
    """Pell County hall: limestone, a blue slate roof, a clock tower with an open belfry and a pyramid spire over a
    three-arched entrance; wide steps, an accessible ramp, banners, the county seal, a notice case."""
    m = Model('co_pellcounty')
    st, tr = mix('n1', 'n2', .55), mix('n3', 'c4', .5)      # honey sandstone, dressed in a paler cut of the same stone
    low = mix('n1', 'n0', .30)
    slate = mix('u1', 's1', .5)
    slab(m, 1, 113, -20, 14, 's4')
    # ---- the main range: raised ground floor over a plinth, two storeys
    H = 56
    f = front_face(112, H)
    ashlar(f, 0, 0, f.w, f.h, st, seed=21)
    ashlar(f, 0, 94, f.w, 18, low, bh=9, bw=34, seed=3)
    f.rect(0, 92, f.w, 3, tr)
    f.rect(0, 50, f.w, 4, tr)
    f.hline(0, 53, f.w, 'c2')
    for x, w in ((5, 17), (169, 19), (197, 19)):
        window(f, x, 14, w, 32, 'white', cols=2, rows=3, lintel=tr, sill=tr, glow='win', k=0 if x == 197 else 1, blind=.35 if x == 169 else None)
        window(f, x, 61, w, 28, 'white', cols=2, rows=2, lintel=tr, sill=tr, glow='warm')
    s = side_face(62, H)
    ashlar(s, 0, 0, s.w, s.h, st, bh=10, bw=14, seed=6)
    ashlar(s, 0, 94, s.w, 18, low, bh=9, bw=14)
    s.rect(0, 92, s.w, 3, tr)
    s.rect(0, 50, s.w, 4, tr)
    for i, q in enumerate((6, 19)):
        window(s, q, 14, 7, 32, 'white', cols=1, rows=3, sill=tr, lintel=tr, k=i % 2)
        window(s, q, 61, 7, 28, 'white', cols=1, rows=2, sill=tr, lintel=tr, glow='warm')
    m.box(0, 112, 14, 76, 0, H, front=f, side=s, top=False)
    cornice(m, 0, 112, 14, 76, H - 3, tr, out=2)
    zr = H + 1.5
    hip_roof(m, 0, 112, 14, 76, zr, 17, slate, over=2.5, seed=9)
    ridge_cap(m, (114.5, 11.5, zr), (81, 45, zr + 17), 'u3')
    ridge_cap(m, (-2.5, 11.5, zr), (31, 45, zr + 17), 'u2')
    m.box(31, 81, 44, 46, zr + 16.5, zr + 18.5, front='u2', side='u1', top='u3', solid=False, ground=False, cast=False)
    # copper-blue ventilators on the ridge and a louvred dormer on the long slope
    d = front_face(13, 9, tr)
    window(d, 3, 2, 20, 15, 'white', cols=3, rows=1, glow='warm')
    m.box(89, 102, 19, 36, zr + 2, zr + 11, front=d, side='c2', top=False, solid=False, ground=False)
    g = front_face(13, 5, tr)
    gable_roof(m, 89, 102, 19, 36, zr + 11, 5, slate, over=1.5, wall=g, wallside=tr)
    # ---- entrance block: three arches, the name on its frieze, a balustrade above
    E0, E1, EY, cx = 13, 83, 7, 48
    EH = 50
    f = front_face(E1 - E0, EH)
    ashlar(f, 0, 0, f.w, f.h, tr, seed=8, bh=10, bw=30, joint=dk(st, .1))
    ashlar(f, 0, 82, f.w, 18, low, bh=9, bw=34, seed=4)
    f.rect(0, 0, f.w, 22, tr)
    f.hline(0, 0, f.w, 'white')
    for i, ax in enumerate((22, 70, 118)):
        R = 17
        cy = 45
        for yy in range(cy - R - 5, 84):
            for xx in range(ax - R - 4, ax + R + 4):
                dd = math.hypot(xx + .5 - ax, yy + .5 - cy)
                outer = (yy >= cy and abs(xx + .5 - ax) <= R + 4) or (yy < cy and dd <= R + 4)
                inner = (yy >= cy and abs(xx + .5 - ax) <= R) or (yy < cy and dd <= R)
                if inner:
                    f.set(xx, yy, 'c1')
                elif outer:
                    a_ = math.atan2(cy - yy, xx - ax) / math.pi * 9
                    f.set(xx, yy, 'c2' if (yy < cy and a_ % 1 < .12) or (yy >= cy and (yy - cy) % 10 == 9) else 'white')
        f.rect(ax - 3, cy - R - 8, 6, 9, 'white')
        f.frame(ax - 3, cy - R - 8, 6, 9, 'c1')
        # glazed fanlight in every arch
        for yy in range(cy - R + 3, cy - 1):
            for xx in range(ax - R, ax + R):
                if math.hypot(xx + .5 - ax, yy + .5 - cy) <= R - 3:
                    f.set(xx, yy, 'u1' if (xx + yy) % 23 > 3 else 'u3')
                    f.glow(xx, yy, 1, 1, 'door', .95)
        for q in range(1, 6):
            t = math.pi * q / 6
            for r in range(5, R - 2):
                f.set(int(ax + math.cos(t) * r), int(cy - 1 - math.sin(t) * r), 'w1')
        f.rect(ax - R, cy - 2, 2 * R, 3, 'w1')
        f.hline(ax - R, cy - 2, 2 * R, 'w3')
        if i == 1:
            door(f, ax - 15, cy + 2, 30, 36, 'w2', glassy=True, frame='w1', knob='y2', tone='blue')
        else:
            window(f, ax - 14, cy + 1, 28, 32, 'w2', cols=2, rows=2, glow='warm', reveal='w1')
            f.rect(ax - R, cy + 33, 2 * R, 5, 'c4')
            f.hline(ax - R, cy + 33, 2 * R, 'white')
    s = side_face(9, EH, tr)
    ashlar(s, 0, 0, s.w, s.h, tr, bh=10, bw=30, joint=dk(st, .1))
    m.box(E0, E1, EY, 16, 0, EH, front=f, side=s, top='c3', solid=False)
    m.solid.append((E0, E1, EY, 20, 0))
    cornice(m, E0, E1, EY, 16, EH, tr, out=2, dentils=False)
    sign(m, 'PELL COUNTY', cx, 39.5, EY, face='u0', ink='y3', rim='y1', w=68)
    bf = front_face(E1 - E0, 6)                # balustrade: turned balusters between piers
    bf.rect(0, 0, bf.w, 3, tr)
    bf.hline(0, 0, bf.w, 'white')
    bf.rect(0, 10, bf.w, 2, tr)
    for q in range(1, bf.w, 5):
        bf.rect(q, 3, 2, 7, tr)
        bf.vline(q + 1, 3, 7, 'c2')
    m.front(E0, EH + 3, EY - 1, bf)
    m.side(E1, EY - 1, 14, EH + 3, EH + 9, 'c2')
    m.cast(E0, E1, EY - 1.2, EY - .6, EH + 3, EH + 9)
    for x in (E0 + 1, 31, 65, E1 - 1):
        m.box(x - 2, x + 2, EY - 2, EY + 2, EH + 3, EH + 10, front=tr, side='c2', top='white', solid=False, ground=False)
        if x in (E0 + 1, E1 - 1):
            m.dome(x, EY, 2, EH + 11.5, 2.2, 'c4', half=False, cast=False)
    # banners in county blue between the arches
    for x in (36, 60):
        b = front_face(6, 23, 'u1')
        b.vline(0, 0, 40, 'u2')
        b.rect(0, 0, 12, 2, 'y1')
        b.ellipse(6, 13, 4, 4, 'y2')
        b.ellipse(6, 13, 2, 2, 'u0')
        b.rect(2, 24, 8, 1, 'y1')
        b.rect(2, 27, 8, 1, 'y1')
        for r in range(40, 46):
            for q in range(12):
                if abs(q - 5.5) > (r - 40) * 1.1:
                    b.set(q, r, 'u1')
        m.front(x - 3, 14, EY - 1.4, b)
    doorway(m, cx, 8, EY, 15, 18)
    # ---- the tower
    T0, T1, TY, TB, TZ = 33, 63, 12, 42, 92
    f = front_face(T1 - T0, TZ - EH)
    ashlar(f, 0, 0, f.w, f.h, tr, seed=14, joint=dk(st, .1))
    for x in (0, 53):
        f.rect(x, 0, 7, f.h, 'white')
        f.vline(x + 6, 0, f.h, 'c2')
        for q in range(8, f.h, 10):
            f.hline(x, q, 7, 'c2')
    clock(f, 30, 19, 17.5, rim='y0', face='white', t=(9, 12))
    f.rect(29, 8, 2, 12, 'ink'), f.rect(21, 18, 9, 2, 'ink')
    for q in range(12):
        a_ = q * math.pi / 6
        f.rect(int(30 + math.sin(a_) * 13 - .5), int(19 - math.cos(a_) * 13 - .5), 2, 2, 'u1' if q % 3 else 'ink')
    s = side_face(TB - TY, TZ - EH)
    ashlar(s, 0, 0, s.w, s.h, tr, bh=10, bw=14, seed=2, joint=dk(st, .1))
    s.ellipse(7.5, 19, 5, 17, 'y0')
    s.ellipse(7.5, 19, 4, 14, 'white')
    s.vline(7, 8, 12, 'ink')
    s.hline(5, 19, 3, 'ink')
    s.glow(4, 9, 7, 20, 'lamp', .8)
    m.box(T0, T1, TY, TB, EH, TZ, front=f, side=s, top='c3', solid=False)
    sl = Face(32, 32)                           # the county seal, standing off the tower
    emblem_disc(sl, 16, 16, 15.5, 'y1', 'u1', 'u0')
    for q in range(20):
        a = q / 20 * 2 * math.pi
        sl.set(int(16 + math.cos(a) * 13.6), int(16 + math.sin(a) * 13.6), 'w1')
    for r, w in ((9, 2), (11, 6), (13, 4), (14, 8), (16, 6), (17, 10), (19, 8), (20, 12)):
        sl.rect(16 - w // 2, r - 2, w, 2, 'white')
    sl.rect(15, 20, 2, 5, 'white')
    sl.rect(10, 24, 12, 1, 't3')
    raised(m, sl, cx - 8, EH + 8.2, TY - 2.5, 2, 'w1')
    cornice(m, T0, T1, TY, TB, TZ, tr, out=2.5, h=3)
    # belfry: corner piers, arched openings you can see through, the bell
    z0, z1 = TZ + 3, TZ + 19
    a, b, c_, d_ = T0 + 2, T1 - 2, TY + 2, TB - 2
    m.box(a, b, d_ - 3, d_, z0, z1, front='w1', side='c2', top='c3', solid=False, ground=False)
    bw = front_face(b - a, z1 - z0, tr)
    for ax in (13, 39):
        for yy in range(5, bw.h):
            for xx in range(ax - 8, ax + 8):
                if yy >= 13 or math.hypot(xx + .5 - ax, yy - 13) <= 8:
                    bw.set(xx, yy, None)
        bw.rect(ax - 8, bw.h - 5, 16, 5, tr)
        bw.hline(ax - 8, bw.h - 5, 16, 'white')
        for q in range(ax - 7, ax + 8, 4):
            bw.vline(q, bw.h - 4, 4, 'c2')
    bw.rect(0, 13, 4, 2, 'white'), bw.rect(48, 13, 4, 2, 'white'), bw.rect(22, 13, 8, 2, 'white')
    m.front(a, z0, c_, bw)
    bs = side_face(d_ - c_, z1 - z0, tr)
    for ax in (4, 9):
        for yy in range(6, bs.h - 5):
            bs.rect(ax - 1, yy, 3, 1, 'ink2')
            bs.glow(ax - 1, yy, 3, 1, 'warm', .8)
    m.side(b, c_, d_, z0, z1, bs)
    m.cast(a, b, c_, c_ + 2, z1 - 5, z1)
    m.cast(a, a + 3, c_, d_, z0, z1), m.cast(b - 3, b, c_, d_, z0, z1)
    bell = Face(14, 18)
    bell.rect(6, 0, 2, 4, 'ink2')
    for q, w in enumerate((4, 6, 8, 8, 8, 8, 10, 10, 12, 14)):
        bell.rect(7 - w // 2, 4 + q, w, 1, 'y1' if q < 9 else 'y0')
        bell.rect(7 - w // 2 + 1, 4 + q, 2, 1, 'y3')
        bell.rect(7 + w // 2 - 2, 4 + q, 2, 1, 'y0')
    bell.rect(6, 14, 2, 3, 'ink2')
    for x in (41.5, 54.5):
        m.front(x - 3.5 + .8, z0 + 4, c_ + 3, bell, unlit=True)
    m.light(cx, TY + 10, z0 + 8, 20, 'warm', 1)
    cornice(m, a, b, c_, d_, z1, tr, out=2.5, h=2.5, dentils=False)
    # pyramid spire with a lantern ball and vane
    zp, za = z1 + 2.5, z1 + 25.5
    p0, p1, q0, q1 = a - 3, b + 3, c_ - 3, d_ + 3
    ap = ((p0 + p1) / 2, (q0 + q1) / 2, za)
    tx = roof_tex('slate', slate, pitch=6, seed=2)
    hh = za - zp
    m.poly([(p0, q0, zp), (p1, q0, zp), ap], tx, (0, -hh, (q1 - q0) / 2))
    m.poly([(p1, q0, zp), (p1, q1, zp), ap], tx, (hh, 0, (p1 - p0) / 2))
    m.poly([(p0, q0, zp), (p0, q1, zp), ap], tx, (-hh, 0, (p1 - p0) / 2))
    m.front(p0, zp - 1, q0, 'white', w=p1 - p0, h=1)
    m.side(p1, q0, q1, zp - 1, zp, 'c2')
    for i in range(4):
        k = i / 4 * 13
        m.cast(p0 + k, p1 - k, q0 + k, q1 - k, zp + hh * i / 4, zp + hh * (i + 1) / 4 - 1, ground=i in (0, 2))
    ridge_cap(m, (p1, q0, zp), ap, 'u3', 1.4)
    m.box(ap[0] - .5, ap[0] + .5, ap[1] - .5, ap[1] + .5, za - 1, za + 10, front='y1', solid=False, ground=False, cast=False)
    m.dome(ap[0], ap[1], 1.8, za + 1.5, 2, 'y2', half=False, cast=False)
    v = front_face(9, 4)
    v.hline(0, 4, 18, 'y1'), v.rect(12, 1, 6, 6, 'y1'), v.rect(0, 3, 3, 3, 'y2')
    m.front(ap[0] - 4.5, za + 6, ap[1] - .6, v)
    # ---- landing, steps, ramp
    m.box(E0 + 1, 84, -2, EY + 3, 0, 8, front='c3', side='c2', top='c4', solid=True, ground=False)
    m.walkable([(E0 + 8, -2, 8), (84, -2, 8), (84, EY, 8), (E0 + 8, EY, 8)])
    steps(m, 22, 74, -2, n=4, rise=2, run=4, c='c4', cheeks='c3')
    for x in (20, 76):
        m.box(x - 2.5, x + 2.5, -20, -15, 0, 12, front='c3', side='c2', top='c4', solid=True, ground=False)
        m.cylinder(x, -17.5, .8, 12, 26, 'ink2', solid=False, ground=False, top=False)
        ff = Face(12, 8, 'y3')
        ff.glow(0, 0, 12, 8, 'lamp')
        m.dome(x, -17.5, 2.5, 28, 2.1, ff, half=False)
        m.light(x, -20, 28, 26, 'lamp', .9)
    ramp_x(m, 84, 113, -2, 6, 8)
    planter(m, 86, 111, 8, 13, h=6, c='c2', seed=6)
    rail_front(m, 78.5, 84, -2, 8, 11, 'ink2', pitch=5)
    # ---- pavement: the notice case, the records drop
    nb = front_face(14, 13, 'w1')
    nb.hline(0, 0, nb.w, 'w3')
    nb.rect(2, 3, 24, 20, 'c4')
    for (x, y, w, h, c) in ((4, 5, 8, 8, 'white'), (14, 5, 9, 5, 'u3'), (4, 15, 8, 6, 'y3'), (14, 12, 9, 9, 'white')):
        nb.rect(x, y, w, h, c)
        nb.frame(x, y, w, h, dk(c, .18))
        nb.hline(x + 2, y + 3, w - 4, 's1')
    nb.glow(2, 3, 24, 20, 'lamp', .45)
    for x in (2, 13):
        m.box(x - .7, x + .7, -9, -7.6, 0, 22, front='u0', side='ink2', top='s1', solid=False, ground=False)
    m.box(.5, 14.5, -9.5, -7, 9, 22, front=nb, side='w0', top='w3', solid=False, ground=False)
    m.box(0, 15, -10, -6.5, 22, 23.5, front='u1', side='u0', top='u2', solid=False, ground=False)
    m.solid.append((0, 15, -10, -6, 0))
    bx = front_face(8, 14, 'u1')
    bx.rect(0, 0, 16, 3, 'u2'), bx.rect(3, 6, 10, 3, 'ink2'), bx.rect(3, 13, 10, 8, 'white'), bx.rect(5, 15, 6, 1, 'u1'), bx.rect(5, 18, 6, 1, 'u1')
    m.box(90, 98, -14, -8, 0, 14, front=bx, side='u0', top='u2', solid=True, ground=False)
    flagpole(m, 4, 24, zr + 5, 30, 'u1', 'white')
    m.light(48, 0, 26, 26, 'lamp', .8)
    m.boxes = [b_ for b_ in m.boxes if (b_[1] - b_[0]) * (b_[3] - b_[2]) * (b_[5] - b_[4]) > 22]     # hairline parts cast nothing worth the time
    return m


# ---------------------------------------------------------------------------- the HQ
def factory_window(f, x, y, w, h, cw=9, ch=9, bar='ink2', frame='s0', scene=None, k=1.0, vent=True):
    """A steel-framed works window: a grid of small panes over a painted room."""
    f.rect(x - 2, y - 2, w + 4, h + 4, frame)
    f.hline(x - 2, y - 2, w + 4, 's2')
    f.rect(x - 3, y + h + 2, w + 6, 2, 's2')
    f.hline(x - 3, y + h + 2, w + 6, 's4')
    c = Face(w, h, 'u1')
    if scene:
        scene(c, w, h)
    reflect(c, 0, 0, w, h, 60, .05, 5)
    for yy in range(h):
        for xx in range(w):
            f.set(x + xx, y + yy, c.get(xx, yy)[:3])
    glow_scene(f, x, y, w, h, k)
    for q in range(cw, w - 2, cw):
        f.vline(x + q, y, h, bar)
    for q in range(ch, h - 2, ch):
        f.hline(x, y + q, w, bar)


def room(c, w, h, wall=('w4', 'c4', .35), floor='w2'):
    c.rect(0, 0, w, h, mix(*wall))
    c.rect(0, 0, w, 3, 'w1')
    c.rect(0, h - 5, w, 5, floor)


def board(c, x, y, w, h, kind=0):
    """A whiteboard with a system diagram or sticky notes."""
    c.rect(x, y, w, h, 'white')
    c.frame(x, y, w, h, 's2')
    if kind == 0:
        for (a, b, cc) in ((3, 3, 'u2'), (13, 3, 'y1'), (13, 11, 't2'), (23, 7, 'r3')):
            if a + 6 < w and b + 4 < h:
                c.frame(x + a, y + b, 6, 4, cc)
        c.hline(x + 9, y + 5, 4, 's1')
        c.vline(x + 16, y + 7, 4, 's1')
        c.hline(x + 19, y + 9, 4, 's1')
    else:
        for i in range(12):
            a, b = 2 + (i % 4) * 6, 2 + (i // 4) * 5
            if a + 4 < w and b + 4 < h and hash2(i, kind) > .2:
                c.rect(x + a, y + b, 4, 4, ('y2', 'k1', 't3', 'u4')[(i * 3 + kind) % 4])


def hq():
    """Forward Deployed: the player's own workshop. Dark corrugated steel, a north-light glass roof in three tiers, works
    windows onto whiteboards and people, an amber roll-up entrance, a roof terrace under string lights, a water tank."""
    m = Model('hq')
    steel, dark = mix('s0', 's1', .45), mix('s0', 'ink2', .35)
    slab(m, -1, 107, -15, 12, 's4')
    # ---- the low wing with the terrace on it
    WZ = 32
    f = front_face(36, WZ, steel)
    ribs(f, 0, 0, f.w, f.h, steel, 12)
    f.rect(0, 58, f.w, 6, 's2')
    f.hline(0, 58, f.w, 's4')

    def bench_scene(c, w, h):
        room(c, w, h)
        board(c, 4, 7, 30, 18, 0)
        for q in (12, 44):
            c.vline(q, 3, 3, 'ink2'), c.rect(q - 3, 5, 7, 2, 'y1')
        figure(c, 35, h - 6, 'y0', 'w0', h=28, point=-1, legs='u0')
        figure(c, 50, h - 6, 't1', 'y0', h=26, legs='s0')
        c.rect(4, h - 13, 22, 3, 'w3'), c.rect(6, h - 10, 2, 7, 'w1'), c.rect(22, h - 10, 2, 7, 'w1')
        c.rect(8, h - 21, 10, 8, 's0'), c.rect(9, h - 20, 8, 5, 'u3')
    factory_window(f, 5, 12, 62, 42, 20, 40, scene=bench_scene, vent=False)      # shop glass: you can see the work
    s = side_face(50, WZ, steel)
    m.box(0, 36, 10, 62, 0, WZ, front=f, side=s, top=False)
    deck = top_face(36, 52, 'w3')
    for q in range(0, deck.h, 3):
        deck.hline(0, q, deck.w, 'w2')
    m.top(0, 36, 10, 62, WZ, deck)
    # ---- the tall shed
    X0, X1, Y0, Y1, H = 34, 106, 8, 68, 60
    f = front_face(X1 - X0, H, steel)
    ribs(f, 0, 0, f.w, f.h, steel, 12)
    f.rect(0, 114, f.w, 6, 's2')
    f.hline(0, 114, f.w, 's4')
    f.rect(0, 0, f.w, 3, 'y1')
    f.hline(0, 3, f.w, 'y0')

    def loft(i):
        def sc(c, w, h):
            room(c, w, h, ('c4', 'y3', .4))
            if i == 0:
                shelves(c, 0, 4, 12, h - 4, 9, seed=3)
                figure(c, 16, h, 'p1', 'ink2', h=17)
                c.rect(28, h - 11, 10, 7, 's0'), c.rect(29, h - 10, 8, 5, 't3')
            elif i == 1:
                board(c, 3, 5, 28, 17, 5)
                figure(c, 30, h, 'u2', 'r1', h=19, point=-1)
            else:
                figure(c, 6, h, 'g2', 'w1', h=16)
                figure(c, 22, h, 'k0', 'w0', h=17)
                c.rect(0, h - 3, w, 3, 'w2')
            for q in (9, 33):
                c.vline(q, 3, 4, 'ink2'), c.rect(q - 3, 6, 7, 2, 'y0')
        return sc
    for i in range(3):
        factory_window(f, 6 + i * 47, 8, 40, 27, 13, 25, scene=loft(i), k=.95, vent=False)

    def desk_scene(c, w, h):
        room(c, w, h, ('t3', 'c4', .7))
        board(c, 3, 6, 26, 15, 2)
        figure(c, 14, h - 10, 'r2', 'w0', h=20)
        c.rect(0, h - 13, w, 3, 'w3'), c.rect(3, h - 10, 2, 7, 'w1')
        c.rect(26, h - 23, 11, 9, 's0'), c.rect(27, h - 22, 9, 6, 'u3'), c.rect(31, h - 14, 2, 2, 's0')
        c.rect(4, h - 17, 4, 4, 'white')
    factory_window(f, 100, 74, 38, 36, 18, 34, scene=desk_scene, vent=False)
    s = side_face(Y1 - Y0, H, steel)
    ribs(s, 0, 0, s.w, s.h, steel, 4)
    s.rect(0, 0, s.w, 3, 'y0')
    s.rect(0, 114, s.w, 6, 's2')
    for q in (4, 17):
        for (y, h, k) in ((9, 26, 1), (74, 32, q > 9)):
            s.rect(q - 1, y - 1, 11, h + 2, 's2')
            glass(s, q, y, 9, h, 'blue', seed=q)
            s.glow(q, y, 9, h, 'warm', .85 * k)
            s.vline(q + 4, y, h, 'ink2')
            for r in range(y + 8, y + h, 9):
                s.hline(q, r, 9, 'ink2')
    m.box(X0, X1, Y0, Y1, 0, H, front=f, side=s, top=False)
    # ---- the north lights: three tiers of raked glass
    n, run, rise, rake = 3, (Y1 - Y0) / 3, 11, 6
    for i in range(n):
        y = Y0 + i * run
        t = Face((X1 - X0) * S, m.slope_px(rake, rise), 'u2')
        for r in range(t.h):
            for a in range(t.w):
                k_ = (a + r * .6 + i * 37) % 71
                c = mix('u3', 'u2', r / t.h)
                if k_ < 12 or 15 < k_ < 18:
                    c = mix(c, 'u4', .65)
                t.set(a, r, c)
        for a in range(0, t.w - 9, 9):
            if hash2(a, i, 4) < .82:
                t.glow(a + 1, 2, 8, t.h - 4, 'warm', .8 + .2 * hash2(a, i, 2))
        for a in list(range(0, t.w, 18)) + [t.w - 1]:
            t.vline(a, 0, t.h, 's5' if a % 36 == 0 else 'u1')
        t.rect(0, t.h - 2, t.w, 2, dark)
        m.quad((X0, y, H), (X1 - X0, 0, 0), (0, rake, rise), t, (0, -rise, rake))
        # the back of the tooth, and its steel end
        m.poly([(X0, y + rake, H + rise), (X1, y + rake, H + rise), (X1, y + run, H), (X0, y + run, H)], roof_tex('seam', 's1'), (0, rise, run - rake))
        m.poly([(X1, y, H), (X1, y + run, H), (X1, y + rake, H + rise)], 's2', (1, 0, 0))
        m.box(X0 - .5, X1 + .8, y + rake - 1, y + rake + 1.5, H + rise - .8, H + rise + 1.2, front='s5', side='y1', top='s4', solid=False, ground=False, cast=False)
        m.cast(X0, X1, y + 3, y + rake + 5, H, H + rise - 1, ground=True)
    # ---- the beam across the front with the name on it
    bf = front_face(108, 12, 'ink2')
    bf.rect(0, 0, bf.w, 2, 'y1')
    bf.rect(0, 22, bf.w, 2, 'y0')
    for a in range(4, bf.w, 12):
        bf.set(a, 4, 's2'), bf.set(a, 19, 's2')
    m.box(-1, 107, 4, 10, 30, 42, front=bf, side='ink', top='s1', solid=False, ground=False)
    sign(m, 'FORWARD DEPLOYED', 53, 31.7, 4, face='white', ink='ink2', rim='y1', w=99)
    cat = Face(16, 14)                         # the workshop cat, on the beam
    cat.rect(3, 7, 8, 6, 'y0'), cat.rect(9, 3, 6, 6, 'y0'), cat.set(9, 2, 'y0'), cat.set(14, 2, 'y0')
    cat.rect(0, 11, 5, 2, 'y0'), cat.rect(4, 7, 1, 4, 'y1'), cat.rect(7, 7, 1, 4, 'y1'), cat.set(11, 5, 'ink'), cat.set(13, 5, 'ink')
    cat.rect(10, 10, 2, 4, 'white'), cat.set(12, 7, 'k1')
    m.front(36, 41.8, 6.5, cat)
    # ---- the amber roll-up entrance
    P0, P1, PY = 45, 81, -1
    f = front_face(P1 - P0, 30, 'y1')
    for yy in range(0, f.h, 5):                # slats
        f.hline(0, yy, f.w, 'y2')
        f.hline(0, yy + 1, f.w, mix('y1', 'y2', .4))
        f.hline(0, yy + 4, f.w, 'y0')
    f.rect(0, 0, 4, f.h, 'ink2'), f.rect(f.w - 4, 0, 4, f.h, 'ink2')
    f.vline(1, 0, f.h, 's1'), f.vline(f.w - 3, 0, f.h, 's1')
    f.rect(0, 0, f.w, 5, 'ink2')
    f.hline(0, 0, f.w, 's1')
    for a, c in ((26, 'white'), (33, 'white'), (40, 'white')):   # forward chevrons
        for q in range(4):
            f.rect(a + q, 7 + q, 3, 1, c), f.rect(a + q, 13 - q, 3, 1, c)
    glow_scene(f, 4, 5, f.w - 8, f.h - 5, .55, (1.1, .85, .5))
    f.rect(15, 16, 42, 44, 'ink2')
    f.hline(15, 16, 42, 's2')
    door(f, 18, 19, 36, 41, 's0', glassy=True, frame='ink2', knob='y2')
    m.box(P0, P1, PY, 10, 0, 30, front=f, side='y0', top='y2', solid=True, ground=False)
    doorway(m, 63, 0, PY, 18, 20)
    m.light(63, PY - 7, 26, 28, 'lamp', .9)
    mat = top_face(22, 8, 'w1')
    mat.frame(0, 0, mat.w, mat.h, 'y0')
    m.top(52, 74, PY - 9, PY - 1, .85, mat)
    for x in (P0 - 4, P1 + 4):
        lantern(m, x, 22, 8, 'y1', r=22)
    # ---- the terrace: parasol, table, people, plants, string lights from the shed to a mast
    rail_side(m, .5, 10, 61, WZ, WZ, 9, 's2', 'y1', solid=False, pitch=9)
    rail_front(m, 0, 34, 61.5, WZ, 9, 's2', pitch=5, solid=False, top='y1')
    m.box(12, 22, 31, 38, WZ + 7, WZ + 8.2, front='w4', side='w2', top='w4', solid=False, ground=False)
    m.box(16.5, 17.5, 34, 35, WZ, WZ + 24, front='s4', side='s2', solid=False, ground=False)
    pf = Face(32, 12, 'y1')
    for q in range(0, 32, 8):
        pf.rect(q, 0, 4, 12, 'white')
    m.cone(17, 34.5, 10, WZ + 21, WZ + 28, pf)
    folk(m, 9.5, 25, WZ, 'u2', 'w0', 's0')
    folk(m, 25, 26, WZ, 'r3', 'y0', 'u0')
    planter(m, 2, 5.5, 26, 46, z=WZ, h=5, c='w2', seed=4)
    bush(m, 4, 30, WZ + 5, 3.6, 8), bush(m, 4, 41, WZ + 5, 3.6, 9, flowers=True)
    m.box(1, 2, 16, 17, WZ, WZ + 34, front='ink2', side='ink', top='y1', solid=False, ground=False)
    string_lights(m, 1.5, 34, WZ + 34, 16, 6, 6)
    string_lights(m, 1.5, 34, WZ + 33, 44, 5, 6)
    m.box(1, 2, 44, 45, WZ, WZ + 33, front='ink2', side='ink', top='y1', solid=False, ground=False)
    # the water tank, with the team's chevron on an amber band
    for dx, dy in ((-5, -4), (5, -4), (5, 4)):
        m.box(17 + dx - .6, 17 + dx + .6, 53 + dy - .6, 53 + dy + .6, WZ, WZ + 15, front='ink2', solid=False, ground=False)
    tf = Face(36, 34, 'w2')
    for q in range(0, 36, 4):
        tf.vline(q, 0, 34, dk('w2', .3)), tf.vline(q + 1, 0, 34, lt('w2', .12))
    tf.rect(0, 9, 36, 13, 'y1'), tf.hline(0, 9, 36, 'y2'), tf.hline(0, 21, 36, 'y0')
    for a in (12, 18):
        for q in range(5):
            tf.rect(a + q, 11 + q, 3, 1, 'ink2'), tf.rect(a + q, 19 - q, 3, 1, 'ink2')
    m.cylinder(17, 53, 9, WZ + 15, WZ + 32, tf, top=False, solid=False, ground=True)
    m.cone(17, 53, 10, WZ + 32, WZ + 40, 's1')
    m.light(17, 38, WZ + 28, 22, 'warm', .9)
    # ---- the mast: aerials, a dish, a red lamp
    mx, my, mz = 95, 58, H + 4
    a = front_face(5, 40)
    for q in range(a.h):
        a.set(0, q, 's4'), a.set(9, q, 's2')
        k_ = q % 14
        k_ = k_ if k_ < 7 else 14 - k_
        a.set(1 + k_, q, 's3')
    m.front(mx - 2.5, mz, my, a)
    m.box(mx - .5, mx + .5, my - .5, my + .5, mz + 40, mz + 48, front='s5', solid=False, ground=False, cast=False)
    for z, w in ((26, 12), (32, 9)):
        m.front(mx - w / 2, mz + z, my - .4, 's4', w=w, h=1)
        for q in (-w / 2, w / 2 - 1):
            m.front(mx + q, mz + z - 2, my - .5, 's5', w=1, h=5)
    dish = Face(18, 18)
    dish.ellipse(9, 9, 8.5, 8.5, 's3'), dish.ellipse(8.4, 8.4, 7, 7, 's5'), dish.ellipse(10, 10, 4, 4, 's4'), dish.rect(8, 8, 3, 3, 'y1')
    raised(m, dish, mx - 10, mz + 12, my - 3, 1.5, 's1')
    m.fx.append(dict(type='blink', at=m.proj(mx, my, mz + 49)))
    # ---- the pavement: planter, crate of kit, a bike
    planter(m, 86, 103, -1, 5, h=6, c='w2', seed=11)
    for (x, y, z, w, h, c) in ((37, -1, 0, 8, 7, 'w3'), (38, 0, 7, 6, 5, 'y0')):
        ff = front_face(w, h, c)
        ff.frame(0, 0, ff.w, ff.h, dk(c, .35)), ff.hline(1, ff.h // 2, ff.w - 2, dk(c, .3))
        m.box(x, x + w, y, y + 6, z, z + h, front=ff, side=dk(c, .1), top=lt(c, .15), solid=z == 0, ground=False)
    bk = front_face(25, 14)
    for wx in (7, 41):
        for q in range(60):
            t = q / 60 * 2 * math.pi
            bk.set(int(wx + 6.5 * math.cos(t)), int(20 + 6.5 * math.sin(t)), 'ink2')
        bk.rect(wx - 1, 19, 2, 2, 's3')
    for (ax, ay, bx_, by, c) in ((7, 20, 16, 8, 'y0'), (16, 8, 34, 8, 'y1'), (16, 8, 22, 20, 'y1'), (22, 20, 34, 8, 'y0'), (7, 20, 22, 20, 'y0'), (34, 5, 41, 20, 's4')):
        k_ = max(abs(ax - bx_), abs(ay - by))
        for q in range(k_ + 1):
            bk.rect(int(ax + (bx_ - ax) * q / k_), int(ay + (by - ay) * q / k_), 1, 2, c)
    bk.rect(12, 5, 8, 2, 'ink2'), bk.rect(31, 3, 7, 2, 'ink2')
    m.front(6, 0, 1, bk)
    m.solid.append((6, 31, 0, 3, 0))
    m.boxes = [b_ for b_ in m.boxes if (b_[1] - b_[0]) * (b_[3] - b_[2]) * (b_[5] - b_[4]) > 22]     # hairline parts cast nothing worth the time
    return m


# ------------------------------------------------------------------- Learning Center
def learn():
    """Learning Center: a bright library. A white stack tower with teal fins and shelves of books, and a glass reading room
    whose roof is a sloping lawn with a stair up the middle."""
    m = Model('learn')
    wh = mix('s5', 'white', .5)
    slab(m, -1, 116, -16, 14, 's5')
    # ---- the reading room: x 42..114, its roof a meadow rising to the back
    X0, X1, Y0, Y1, Z0, Z1 = 42, 114, 10, 76, 34, 66
    f = front_face(X1 - X0, Z0, wh)
    rx, ry, rw, rh = 46, 8, 94, 54
    f.rect(rx - 2, ry - 2, rw + 4, rh + 4, 't0')
    c = Face(rw, rh, mix('c4', 'y3', .3))
    shelves(c, 0, 4, rw, 26, 13, seed=11)
    c.rect(0, 0, rw, 4, 'w4')
    c.rect(0, 30, rw, 24, mix('w4', 'c4', .35))
    c.rect(0, 48, rw, 6, 't2')
    for q in (14, 44, 74):
        c.vline(q, 4, 9, 'ink2'), c.ellipse(q + .5, 15, 5, 3, 't2'), c.rect(q - 3, 16, 8, 1, 'y3')
    figure(c, 6, 44, 'r2', 'w0', h=21), figure(c, 36, 44, 'u2', 'y0', h=20), figure(c, 66, 44, 'y1', 'ink2', h=21, point=-1)
    c.rect(2, 42, 54, 3, 'w3'), c.hline(2, 42, 54, 'w4'), c.rect(5, 45, 2, 7, 'w1'), c.rect(50, 45, 2, 7, 'w1')
    for q, cc in ((22, 'white'), (29, 'u4'), (50, 'y3')):
        c.rect(q, 40, 6, 2, cc)
    c.rect(80, 36, 11, 12, 't1'), c.rect(80, 34, 3, 14, 't2'), c.rect(82, 42, 9, 3, 't3')
    reflect(c, 0, 0, rw, rh, 55, .02, 8), reflect(c, 50, 0, 44, rh, 55, .1, 5)
    for yy in range(rh):
        for xx in range(rw):
            f.set(rx + xx, ry + yy, c.get(xx, yy)[:3])
    glow_scene(f, rx, ry, rw, rh, 1.0, (1.15, 1.02, .8))
    for q in range(rx, rx + rw + 1, 19):
        f.rect(q - 1, ry, 2, rh, 'white')
        f.vline(q + 1, ry, rh, 't0')
    f.hline(rx, ry + 16, rw, 'white')
    # the way in
    f.rect(4, 4, 38, 64, 't1')
    f.rect(4, 4, 38, 2, 't2')
    door(f, 8, 20, 30, 48, 't0', glassy=True, frame='white', transom=12, knob='white', tone='teal')
    s = side_face(Y1 - Y0, Z0, wh)
    s.rect(2, 8, 29, 50, 't0')
    shelves(s, 3, 9, 27, 24, 12, seed=4)
    s.rect(3, 33, 27, 24, 'w4')
    s.rect(3, 50, 27, 7, 't2')
    glow_scene(s, 3, 9, 27, 48, .9)
    for q in range(3, 32, 9):
        s.vline(q, 8, 50, 'white')
    m.box(X0, X1, Y0, Y1, 0, Z0, front=f, side=s, top=False)
    side_tex = roof_tex('seam', wh, pitch=9)

    def gable_side(u, d, x, y, z):
        o = np.broadcast_to(np.array(wh, float), u.shape + (3,)).copy()
        lim = (y - Y0) / (Y1 - Y0) * (Z1 - Z0)
        win = (z - Z0 > 3) & (z - Z0 < lim - 5) & (y > 32) & (y < 73)
        o[win] = np.array(RGB['u1'], float)
        o[win & (((y * .5 + z) % 13) < 4)] = np.array(RGB['u2'], float)
        o[win & ((y % 9) < 2)] = np.array(RGB['white'], float)
        return o
    m.poly([(X1, Y0, Z0), (X1, Y1, Z0), (X1, Y1, Z1)], gable_side, (1, 0, 0))
    # the lawn: mown stripes, wild flowers, the stair with people sitting on it, two long rooflights
    t = Face((X1 - X0) * S, m.slope_px(Y1 - Y0, Z1 - Z0), 'g3')
    r = Rng(5)
    for a in range(t.w):
        for q in range(t.h):
            if ((a + q // 3) // 14) % 2:
                t.set(a, q, mix('g3', 'g2', .35))
    for _ in range(260):
        a, q = r.int(1, t.w - 3), r.int(1, t.h - 3)
        k = r.next()
        t.rect(a, q, 2, 1, 'g4' if k < .5 else 'g2')
        if k > .86:
            t.rect(a, q, 2, 2, ('white', 'y2', 'k1')[r.int(0, 2)])
    sx, sw = 58, 34                            # the stair
    t.rect(sx - 3, 0, sw + 6, t.h, 'c4')
    t.vline(sx - 3, 0, t.h, 'white'), t.vline(sx + sw + 2, 0, t.h, 'c2')
    for q in range(0, t.h, 6):
        t.rect(sx, q, sw, 6, 'c3')
        t.hline(sx, q, sw, 'white')
        t.rect(sx, q + 4, sw, 2, 'c1')
    for (a, w) in ((8, 36), (106, 28)):        # rooflights let into the grass
        for q in (18, 72):
            t.rect(a - 2, q - 2, w + 4, 26, 'white')
            t.rect(a, q, w, 22, 'u2')
            for j in range(22):
                for i in range(5):
                    p = a + 4 + (22 - j) // 2 + i
                    if p < a + w and i != 3:
                        t.set(p, q + j, 'u4')
            for i in range(0, w + 1, 9):
                t.vline(a + min(i, w - 1), q, 22, 'white')
            t.glow(a, q, w, 22, 'warm', 1)
    t.rect(0, t.h - 5, t.w, 5, 'c4'), t.hline(0, t.h - 5, t.w, 'white')
    m.roof_front(X0, X1, Y0, Y1, Z0, Z1, t)
    k = (Z1 - Z0) / (Y1 - Y0)
    at = lambda y: Z0 + (y - Y0) * k  # noqa: E731
    m.poly([(X1 - .8, Y0, Z0 + 1.5), (X1 + .8, Y0, Z0 + 1.5), (X1 + .8, Y1, Z1 + 1.5), (X1 - .8, Y1, Z1 + 1.5)], 'white', (0, -k, 1))
    m.poly([(X1 + .8, Y0, Z0 - 1), (X1 + .8, Y1, Z1 - 1), (X1 + .8, Y1, Z1 + 1.5), (X1 + .8, Y0, Z0 + 1.5)], 's5', (1, 0, 0))
    for x in (X0 + (sx - 1) / 2, X0 + (sx + sw + 1) / 2):
        rail_side(m, x, Y0 + 5, Y1 - 2, at(Y0 + 5), at(Y1 - 2), 7, 't1', 't3', pitch=12, solid=False)
    # readers on the grass and the steps
    folk(m, 76, 34, at(34), 'r2', 'w0', 's0', 13), folk(m, 84, 46, at(46), 'y1', 'w1', 'w1', 13), folk(m, 77, 64, at(64), 'u2', 'y0', 's0', 13)
    rail_front(m, X0, X1, Y1 - .5, Z1 - .5, 7, 't1', pitch=5, solid=False, top='t3')
    for (x, y, rr) in ((48, 66, 5), (107, 68, 5.5), (99, 70, 4), (107, 35, 3.6), (48, 36, 3.6)):
        m.box(x - .7, x + .7, y - .7, y + .7, at(y) - 1, at(y) + 4, front='w1', solid=False, ground=False, cast=False)
        bush(m, x, y, at(y) + (3 if rr > 4.5 else 0), rr, seed=int(x), flowers=rr < 4, base='g2')
    # ---- the stacks: a white tower, teal fins, books on every floor
    T0, T1, TY, TB, H = 0, 42, 14, 78, 92
    f = front_face(T1 - T0, H, wh)
    panels(f, 0, 0, f.w, f.h, wh, pw=84, ph=46, joint='s4')
    for i, (y, h) in enumerate(((12, 40), (66, 40), (126, 50))):
        f.rect(6, y - 2, 72, h + 4, 't0')
        shelves(f, 8, y, 68, h, 13, seed=20 + i, wood='w4')
        if i < 2:
            f.rect(8 + 40 * i, y, 28, h, mix('c4', 'y3', .35))
            figure(f, 16 + 40 * i, y + h, ('p1', 'g2')[i], ('w0', 'r1')[i], h=24)
            f.rect(9 + 40 * i, y + h - 3, 26, 3, 't2')
        else:
            f.rect(8, y + 34, 68, 16, mix('w4', 'c4', .4))
            f.rect(14, y + 32, 34, 4, 'w3'), f.rect(16, y + 36, 3, 13, 'w1'), f.rect(43, y + 36, 3, 13, 'w1')
            figure(f, 24, y + 33, 't1', 'w0', h=19)
            f.rect(38, y + 25, 9, 7, 's0'), f.rect(39, y + 26, 7, 5, 'u3')
            figure(f, 56, y + 49, 'r3', 'y0', h=20, legs='u0')
        glow_scene(f, 8, y, 68, h, 1.0, (1.12, 1.0, .78))
        reflect(f, 8, y, 68, h, 50, .02 + .2 * i, 6)
    s = side_face(TB - TY, H, wh)
    panels(s, 0, 0, s.w, s.h, wh, pw=16, ph=46, joint='s4')
    for y in (12, 66 - 28):
        for q in (4, 13, 22):
            window(s, q, y, 6, 22, 't1', tone='teal', cols=1, rows=2, k=(q + y) % 2)
    parapet_box(m, T0, T1, TY, TB, 0, H, f, s, roof='s3', rim='white', lip=3, seed=8)
    for i in range(7):                          # fins, deep enough to throw shade
        x = T0 + 1 + i * 6.6
        m.box(x, x + 1.4, TY - 3.5, TY, 38, H + 3, front=('t1', 't2')[i % 2], side='t0', top='t3', solid=False, ground=False)
    m.box(T0 - .5, T1 + .5, TY - 4, TY, 36, 38.5, front='white', side='s4', top='white', solid=False, ground=False)
    # an oriel reading nook pushed out through the fins
    f = front_face(22, 24, 'w3')
    f.frame(0, 0, f.w, f.h, 'w4')
    f.rect(4, 4, 36, 38, mix('y3', 'c4', .4))
    shelves(f, 4, 4, 36, 14, 13, seed=2)
    figure(f, 12, 42, 'k0', 'w0', h=20)
    f.rect(17, 34, 9, 4, 'white'), f.rect(28, 28, 10, 14, 'u2'), f.rect(28, 28, 10, 3, 'u3')
    glow_scene(f, 4, 4, 36, 38, 1.0)
    reflect(f, 4, 4, 36, 38, 60, .1, 5)
    f.vline(27, 4, 38, 'w4')
    m.box(10, 32, 5, TY, 52, 76, front=f, side='w2', top='w4', solid=False, ground=False)
    # roof: the open book, plant, a garden table
    b = Face(56, 32)
    for a in range(28):
        lift = int(6 * math.sin(a / 28 * math.pi) + 1)
        for sgn in (0, 1):
            x = 27 - a if not sgn else 28 + a
            b.vline(x, 8 - lift, 22, 'white' if a % 27 else 's4')
            b.vline(x, 30 - lift, 2, 't2')
            if 4 < a < 24:
                for q in (6, 10, 14):
                    b.set(x, 8 - lift + q, 't2' if sgn else 's2')
    b.vline(27, 6, 25, 's3'), b.vline(28, 6, 25, 's3')
    for q in range(26):
        b.glow(1, 3 + q, 54, 1, 'cool', .8)
    raised(m, b, 7, H + 1, TY + 3, 3, 't1')
    # behind it a reading deck: warm boards, a parasol over a table, a low shelf and a tree in a tub
    dk_ = top_face(T1 - T0 - 6, TB - TY - 8)
    boards(dk_, 0, 0, dk_.w, dk_.h, 'w4', pitch=5, seed=4)
    m.top(T0 + 3, T1 - 3, TY + 5, TB - 3, H - 2.9, dk_, m.sid())
    sh = front_face(15, 6)
    shelves(sh, 0, 0, sh.w, sh.h, 12, seed=6)
    m.box(5, 20, 67, 71, H - 3, H + 3, front=sh, side='w3', top='white', solid=False, ground=False)
    m.cylinder(28, 44, 4.5, H + 1, H + 2, 'white', top='white', solid=False, ground=False)
    m.cylinder(28, 44, .6, H - 3, H + 12, 't0', solid=False, ground=False, top=False)
    m.cone(28, 44, 9, H + 10, H + 15, 'r3')
    m.box(33, 38, 62, 67, H - 3, H, front='t1', side='t0', top='w1', solid=False, ground=False)
    bush(m, 35.5, 64.5, H + 2, 3.8, seed=3, base='g3')
    m.light(21, TY - 2, H + 2, 22, 'cool', .5)
    # ---- the canopy that ties the two together, and the name
    canopy(m, 2, 112, -2, 14, 31, 3, 'w3', 'w4', glow='lamp')
    for x in (4, 41, 68, 110):
        post(m, x, -.5, 0, 31, 't1', r=.8)
    sign(m, 'LEARNING CENTER', 58, 34, -1, face='white', ink='t0', rim='t2', w=89)
    m.light(53, 2, 27, 26, 'lamp', .9), m.light(20, 2, 27, 24, 'lamp', .6), m.light(92, 2, 27, 24, 'lamp', .6)
    doorway(m, 53.5, 0, Y0, 15, 24)
    # ---- the pavement: planters and a book trolley
    planter(m, 74, 106, 1, 7, h=6, c='white', seed=8)
    planter(m, 8, 30, 3, 9, h=6, c='white', seed=3)
    tr = front_face(12, 13)
    tr.rect(0, 0, 2, 24, 't1'), tr.rect(22, 0, 2, 24, 't1')
    shelves(tr, 2, 0, 20, 22, 11, seed=9), tr.rect(3, 23, 3, 3, 'ink2'), tr.rect(18, 23, 3, 3, 'ink2')
    m.box(76, 88, -9, -5, 0, 13, front=tr, side='t0', top='t2', solid=True, ground=False)
    m.boxes = [b_ for b_ in m.boxes if (b_[1] - b_[0]) * (b_[3] - b_[2]) * (b_[5] - b_[4]) > 22]     # hairline parts cast nothing worth the time
    return m


BUILDINGS = [pellcounty, hq, learn]
