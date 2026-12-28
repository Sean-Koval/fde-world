"""Insurance Quarter: a house, a garage, a warehouse and a clock tower."""
from core import *
from kit import *


# ------------------------------------------------------------------ helpers
def win(f, x, z, w, h, **kw):
    """A window placed in world units: left x, sill z, both measured from the face's lower left corner."""
    window(f, int(round(x * 2)), int(round(f.h - (z + h) * 2)), int(round(w * 2)), int(round(h * 2)), **kw)


def swin(s, px, z, h, w=7, **kw):
    """A window on a side wall: px across in art px, sill z and height h in world units."""
    kw.setdefault('cols', 1)
    window(s, px, int(round(s.h - (z + h) * 2)), w, int(round(h * 2)), **kw)


def rz(f, x, z, w, h, c):
    """A rectangle in world units from the lower left."""
    f.rect(int(round(x * 2)), int(round(f.h - (z + h) * 2)), int(round(w * 2)), int(round(h * 2)), c)


def quoins(f, x, w=6, c='c4', z0=0, z1=None, right=False):
    """Alternating long and short corner stones down a wall edge (art px)."""
    i = 0
    for yy in range(0 if z1 is None else f.h - z1 * 2, f.h - z0 * 2, 8):
        ww = w if i % 2 else w + 5
        a = x - ww if right else x
        f.rect(a, yy, ww, 7, c)
        f.hline(a, yy, ww, lt(c, .3))
        f.hline(a, yy + 6, ww, dk(c, .22))
        i += 1


def ring_rail(m, cx, cy, r, z, h=6, c='ink2', top='s1', step=4):
    """A round gallery's railing: the near half of a cylinder with gaps between the bars."""
    f = Face(int(4 * r), h * 2)
    for x in range(0, f.w, step):
        f.vline(x, 0, f.h, c)
    f.rect(0, 0, f.w, 2, c)
    f.hline(0, 0, f.w, top)
    f.hline(0, f.h - 4, f.w, c)
    m.cylinder(cx, cy, r, z, z + h, f, top=False, solid=False, cast=False, ground=False)


def globe(m, x, y, z, r=2.6, light=24, k=.9):
    f = Face(12, 8, 'y3')
    f.glow(0, 0, 12, 8, 'lamp')
    m.dome(x, y, r, z, r * 1.05, f, half=False, cast=False)
    m.light(x, y - 3, z, light, 'lamp', k)


def gable(m, x0, x1, y0, y1, z0, rise, base='s1', over=3, **kw):
    """The kit's gable roof, but its shade is only the line under the bargeboards, so the gable wall stays in the sun."""
    a, b = len(m.boxes), len(m.shadows)
    gable_roof(m, x0, x1, y0, y1, z0, rise, base, over=over, **kw)
    del m.boxes[a:]
    del m.shadows[b:]
    hw, n = (x1 - x0) / 2, 5 if rise > 12 else 2
    for i in range(n):
        k = i / n
        m.cast(x0 + hw * k, x1 - hw * k, y0 + .6, y1, z0 + rise * k - .4, z0 + rise * (i + 1) / n - rise / n * .5, ground=i in (0, 3))
    n = int(rise / 4) if rise > 12 else 0
    for i in range(n):
        k = i / n
        z = z0 + rise * k
        for (p, q) in ((x0 + hw * k - 1, x0 + hw * (i + 1) / n), (x1 - hw * (i + 1) / n, x1 - hw * k + 1)):
            m.cast(p, q, y0 - over, y0 - .2, z + rise / n * .5, z + rise / n + .6)


def arch_win(f, x, z, w, h, frame='c4', trim='c3', tone='blue', cols=2, rows=3, glow='win', k=1.0, seed=0, key=True, sill=True):
    """A round-headed window with a stone surround, in world units from the lower left of the face."""
    x, w, h = int(round(x * 2)), int(round(w * 2)), int(round(h * 2))
    y = int(round(f.h - z * 2)) - h
    r = w / 2

    def inside(i, j, g):
        """g: how far the shape is shrunk (negative: grown)."""
        a, b = i + .5 - r, j + .5 - r
        if b < 0:
            return a * a + b * b <= (r - g) ** 2
        return abs(a) <= r - g and j < h
    keep = []
    for j in range(-4, h):
        for i in range(-4, w + 4):
            if inside(i, j, 0) or not inside(i, j, -3):
                continue
            if trim:
                f.set(x + i, y + j, trim if (int(math.atan2(j - r, i - r) * 6) if j < r else j // 5) % 2 else lt(trim, .18))
    glass(f, x + 2, y + 2, w - 4, h - 2, tone, seed)
    for j in range(0, h):
        for i in range(0, w):
            if inside(i, j, 2.4):
                keep.append((i, j))
            elif inside(i, j, 1):
                f.set(x + i, y + j, frame)
            elif inside(i, j, 0):
                f.set(x + i, y + j, 'ink2')
            elif 0 <= j < r:
                pass
    for j in range(h):
        row = [i for i, jj in keep if jj == j] if j < r else None
        if row is None:
            break
        if row:
            f.glow(x + row[0], y + j, len(row), 1, glow, k)
        for i in list(range(2, w - 2)):   # undo glass outside the arch
            if not inside(i, j, 0) and j >= 2:
                a = inside(i, j, -3)
                f.set(x + i, y + j, (trim if (int(math.atan2(j - r, i - r) * 6)) % 2 else lt(trim, .18)) if a and trim else f.get(x - 5, y + j))
    f.glow(x + 3, int(y + r), w - 6, h - int(r) - 1, glow, k)
    for c in range(1, cols):
        xx = x + round(c * w / cols)
        for j in range(3, h):
            if inside(xx - x, j, 2):
                f.set(xx, y + j, frame)
    for q in range(1, rows):
        yy = y + round(q * h / rows)
        f.hline(x + 2, yy, w - 4, frame)
    f.hline(x + 1, y + h - 1, w - 2, frame)
    if key and trim:
        f.rect(int(x + r - 2), y - 4, 4, 5, lt(trim, .4))
    if sill:
        f.rect(x - 3, y + h, w + 6, 2, lt(trim or frame, .2))
        f.hline(x - 2, y + h + 2, w + 4, dk(trim or frame, .4))


def finish(m):
    """Drop shade casters that cost time and show nothing: tiny ones, and ones buried inside another."""
    big = [b for b in m.boxes if (b[1] - b[0]) * (b[5] - b[4]) + (b[3] - b[2]) * (b[5] - b[4]) + (b[1] - b[0]) * (b[3] - b[2]) > 16]
    keep = []
    for i, b in enumerate(big):
        if not any(j != i and all(c[k] <= b[k] + .8 and c[k + 1] >= b[k + 1] - .8 for k in (0, 2, 4)) and (c != b or j < i)
                   and (c[1] - c[0]) * (c[3] - c[2]) * (c[5] - c[4]) >= (b[1] - b[0]) * (b[3] - b[2]) * (b[5] - b[4]) for j, c in enumerate(big)):
            keep.append(b)
    m.boxes = keep
    return m


def indoors(m, start, k=(.86, .83, .80)):
    """Everything added since prim number start is inside a lit room: no sun, no cast shade, and no snow."""
    for p in m.prims[start:]:
        n = p.get('n')
        q = .78 if n is not None and n[0] > .9 else 1.0
        t = p['tex']
        if isinstance(t, Face):
            g = Face(t.w, t.h)
            g.im = t.im.point([min(255, int(v * k[c] * q)) if c < 3 else v for c in range(4) for v in range(256)])
            g.glows = t.glows
            p['tex'] = g
        elif isinstance(t, (str, tuple)):
            c = RGB[t] if isinstance(t, str) else t
            p['tex'] = tuple(int(v * k[i] * q) for i, v in enumerate(c))
        p['unlit'] = True


def car(m, x, y, z, c='r2', w=15, L=25, dent=False, seed=0):
    """A small saloon, nose to the street: x is its left side, y its front bumper."""
    f = front_face(w, 5, c)
    f.hline(0, 0, f.w, lt(c, .35))
    f.rect(0, f.h - 2, f.w, 2, dk(c, .45))
    f.rect(8, 4, f.w - 16, 4, 'ink2')
    for q in range(9, f.w - 8, 3):
        f.vline(q, 4, 4, 's3')
    for a in (1, f.w - 7):
        f.rect(a, 3, 6, 4, 'y3')
        f.frame(a, 3, 6, 4, 's4')
        f.glow(a + 1, 4, 4, 2, 'lamp', .5)
    s = side_face(L, 5, c)
    s.hline(0, 0, s.w, lt(c, .2))
    s.hline(0, 5, s.w, dk(c, .3))
    t = top_face(w, L, lt(c, .08))
    t.vline(5, t.h - 8, 8, dk(c, .2))
    t.vline(t.w - 6, t.h - 8, 8, dk(c, .2))
    if dent:
        f.rect(1, 3, 6, 5, dk(c, .5))
        t.rect(2, t.h - 5, 9, 3, dk(c, .3))
        t.rect(3, t.h - 4, 4, 1, 's4')
    m.box(x, x + w, y, y + L, z + 1.8, z + 6.8, front=f, side=s, top=t, solid=False, ground=False)
    for yy in (y + 3, y + L - 7):
        m.box(x + w - .6, x + w + .4, yy, yy + 4.5, z, z + 3.6, front='ink', side='ink2', top='ink', solid=False, ground=False, cast=False)
        for xx in (x + 1, x + w - 3.5):
            m.box(xx, xx + 2.5, yy, yy + 4, z, z + 2.4, front='ink', solid=False, ground=False, cast=False)
    ws = Face((w - 2) * 2, m.slope_px(4, 4.4), 'u2')
    for j in range(ws.h):
        for q in range(4):
            ws.set(6 + (ws.h - j) // 1 + q, j, 'u4' if q < 3 else 'u3')
    ws.frame(0, 0, ws.w, ws.h, dk(c, .3))
    m.quad((x + 1, y + 7, z + 6.8), (w - 2, 0, 0), (0, 4, 4.4), ws, (0, -4.4, 4))
    sd = side_face(11, 4.4, 'u1')
    sd.vline(sd.w // 2, 0, sd.h, c)
    sd.hline(0, 0, sd.w, c)
    m.box(x + 1, x + w - 1, y + 11, y + 21, z + 6.8, z + 11.2, front=False, side=sd, top=lt(c, .2), solid=False, ground=False)
    m.poly([(x + w - 1, y + 7, z + 6.8), (x + w - 1, y + 11, z + 6.8), (x + w - 1, y + 11, z + 11.2)], 'u1', (1, 0, 0))


def hanging_basket(m, x, y, z, seed=0):
    """A bracket on the wall with a trailing basket."""
    m.box(x - .4, x + .4, y - 4, y, z + 5.5, z + 6.3, front='ink2', solid=False, ground=False, cast=False)
    m.box(x - .3, x + .3, y - 3.4, y - 2.8, z + 2, z + 5.5, front='ink2', solid=False, ground=False, cast=False)
    m.dome(x, y - 3, 2.8, z + 1, 2.4, 'w1', half=False, cast=False)
    bush(m, x, y - 3.4, z + 1.2, 3.1, seed=seed, flowers=True, base='g3')
    f = Face(10, 8)
    for i, hh in enumerate((4, 7, 3, 8, 5)):
        f.vline(i * 2, 0, hh, ('g2', 'g3')[i % 2])
        f.set(i * 2, hh - 1, ('k1', 'g4', 'y2')[(i + seed) % 3])
    m.front(x - 2.5, z - 2.6, y - 5.4, f)


def hedge(m, x0, x1, y0, y1, h=6, seed=0, flowers=False):
    """A clipped hedge, solid."""
    q = Rng(seed + 9)
    f = front_face(x1 - x0, h, 'g2')
    for _ in range(int(f.w * f.h / 9)):
        a, b = q.int(0, f.w - 2), q.int(0, f.h - 1)
        f.rect(a, b, 2, 1, 'g3' if q.next() < .5 else 'g1')
    if flowers:
        for _ in range(int((x1 - x0) / 3)):
            f.rect(q.int(1, f.w - 3), q.int(0, f.h - 4), 2, 2, ('k1', 'white', 'r3', 'y2')[q.int(0, 3)])
    f.hline(0, f.h - 1, f.w, 'g0')
    t = top_face(x1 - x0, y1 - y0, 'g3')
    for _ in range(int(t.w * t.h / 7) + 1):
        a, b = q.int(0, t.w - 2), q.int(0, t.h - 1)
        t.rect(a, b, 2, 1, 'g4' if q.next() < .5 else 'g2')
    m.box(x0, x1, y0, y1, 0, h, front=f, side='g1', top=t, solid=True, ground=False)


# ------------------------------------------------------------------ Meridian
def meridian():
    """Meridian Mutual: a red-brick captain's house with a white house-shaped front, and a striped lighthouse on its corner."""
    m = Model('co_meridian')
    H, Y = 60, 14
    slab(m, 28, 62, -18, Y, 's4')
    # brick house
    f = front_face(96, H)
    bricks(f, 0, 0, f.w, f.h, 'r2', seed=2)
    rz(f, 0, 0, 96, 7, 'c2')
    for a in range(0, 192, 18):
        f.vline(a, f.h - 14, 7, dk('c2', .25))
        f.vline(a + 9, f.h - 7, 7, dk('c2', .25))
    f.hline(0, f.h - 14, f.w, 'c4')
    f.hline(0, f.h - 7, f.w, dk('c2', .25))
    quoins(f, 0, 5, 'c4', 7)
    for x in (6.5, 73.5):
        for z, h, bx in ((13, 17, 'w4'), (39, 15, None)):
            win(f, x, z, 9 if x < 50 else 8, h, frame='white', cols=2, rows=3 if h > 15 else 2, lintel='c4', sill='c4', shutters='u1',
                box=bx, curtain='c4' if z > 20 else None, seed=int(x + z), glow='win' if (x, z) != (6.5, 39) else 'dim')
    s = side_face(64, H)
    bricks(s, 0, 0, s.w, s.h, 'r2', length=5, seed=4)
    s.rect(0, s.h - 14, s.w, 14, 'c2')
    s.hline(0, s.h - 14, s.w, 'c4')
    for px in (10, 21):
        for z, h in ((13, 17), (39, 15)):
            swin(s, px, z, h, 7, frame='white', rows=3 if h > 15 else 2, sill='c4', lintel='c4', seed=px + z)
            for a in (px - 3, px + 8):
                s.rect(a, s.h - (z + h) * 2, 2, h * 2, 'u1')
    m.box(0, 96, Y, Y + 64, 0, H, front=f, side=s, top=False)
    band(m, 0, 96, Y, Y + 64, 34, 2, 'c4')
    cornice(m, 0, 96, Y, Y + 64, H - 2, 'white', out=2)
    sil = mix('s3', 'c1', .45)                 # cedar shingles that the sea air has turned silver
    hip_roof(m, 0, 96, Y, Y + 64, H + 1.5, 28, sil, over=3, seed=3, ridge=22)
    for x in (12, 74):
        chimney(m, x, 44, 70, 100, 8, 8, 'r1', pots=2, smoke=x == 12)
    # dormer in the left slope
    d = front_face(12, 12, 'white')
    boards(d, 0, 0, d.w, d.h, 'white', pitch=5)
    win(d, 2.5, 1.5, 7, 9, frame='white', cols=2, rows=2, glow='warm')
    m.box(5, 17, 18, 42, 64, 76, front=d, side='c3', top=False, solid=False, ground=False)
    gable(m, 5, 17, 18, 42, 76, 6, sil, over=1.5, wall=front_face(12, 6, 'white'), wallside='white')
    # the white house front
    gx0, gx1, gy = 21, 69, 4
    w = gx1 - gx0
    g = front_face(w, H, 'white')
    boards(g, 0, 0, g.w, g.h, 'c4', pitch=5, seed=3)
    rz(g, 0, 0, w, 4, 'c2')
    for a in (0, w - 3):
        rz(g, a, 4, 3, H - 4, 'white')
        rz(g, a + (2.5 if a == 0 else 0), 4, .5, H - 4, 'c3')
    for x in (4.5, w - 13.5):
        win(g, x, 11, 9 * 1, 17, frame='white', cols=2, rows=3, sill='c3', seed=int(x), curtain='u4', box='u2')
    win(g, 5, 36, 8, 12, frame='white', cols=2, rows=2, sill='c3', seed=3, curtain='c4')
    win(g, 35, 36, 8, 12, frame='white', cols=2, rows=2, sill='c3', seed=5, glow='dim')
    door(g, 36, g.h - 8 - 44, 24, 44, 'u1', knob='y2', frame='white', transom=6, glassy=True)
    m.box(gx0, gx1, gy, Y + 4, 0, H, front=g, side='c3', top=False)
    t = front_face(w, 27, 'c4')
    boards(t, 0, 0, t.w, t.h, 'c4', pitch=5, seed=5)
    t.ellipse(w, 28, 11, 11, 'c2')
    t.ellipse(w, 28, 10, 10, 'white')
    t.ellipse(w, 28, 7.5, 7.5, 'u1')
    for j in range(-7, 8):
        for i in range(-7, 8):
            if i * i + j * j < 50 and -3 <= i + j < 1:
                t.set(w + i, 28 + j, 'u3')
    t.glow(w - 7, 24, 14, 9, 'warm')
    t.glow(w - 5, 21, 10, 14, 'warm')
    t.vline(w, 21, 15, 'white')
    t.hline(w - 7, 28, 15, 'white')
    gable(m, gx0, gx1, gy, 46, H, 27, sil, over=3, wall=t, wallside='white', seed=1)
    sign(m, 'MERIDIAN', 45, H - 9, gy - 1, face='u0', ink='y3', rim='y1', w=46)
    # porch
    px0, px1 = 31, 59
    m.box(px0, px1, -6, gy, 0, 4, front='c2', side='c1', top='c4', solid=False, ground=False)
    m.solid.append((px0, px1, -6, gy + 14, 0))      # one mass with the house, so the way in can be cut out of it
    m.walkable([(px0 + 3, -6, 4), (px1 - 3, -6, 4), (px1 - 3, gy, 4), (px0 + 3, gy, 4)])
    steps(m, px0 + 3, px1 - 3, -6, n=2, rise=2, run=4, c='c4')
    for x in (px0 + 1.6, px1 - 1.6):
        column(m, x, -4, 1.5, 4, 30, 'white')
    m.box(px0 - .5, px1 + .5, -6.5, gy, 30, 33, front='white', side='c3', top='white', solid=False, ground=False)
    p = front_face(px1 - px0, 10, 'u1')
    p.ellipse(p.w / 2, 13, 5, 5, 'y1')
    p.ellipse(p.w / 2, 13, 3.6, 3.6, 'u4')
    p.vline(p.w // 2, 10, 7, 'u0')
    gable(m, px0, px1, -6.5, gy, 33, 10, 's1', over=1.5, wall=p, wallside='white')
    doorway(m, 45, 4, gy, 12, 24)
    lantern(m, 36.2, 20, gy, r=18)
    lantern(m, 53.8, 20, gy, r=18)
    # weather vane on a cupola on the ridge
    c = front_face(9, 9, 'white')
    for q in range(4, 16, 3):
        c.hline(3, q, 12, 's2')
    m.box(40.5, 49.5, 40, 50, 84, 95, front=c, side='c3', top='c4', solid=False, ground=False)
    m.cone(45, 45, 7.5, 95, 103, 't2')
    m.box(44.6, 45.4, 44.6, 45.4, 102, 113, front='ink2', solid=False, ground=False, cast=False)
    v = Face(26, 16)
    v.hline(2, 9, 22, 'y1')
    for i in range(4):
        v.vline(2 + i, 9 - i, 2 * i + 1, 'y2')
    v.rect(20, 6, 5, 7, 'y1')
    for (a, b, wd) in ((9, 8, 8), (10, 7, 7), (11, 6, 4), (15, 4, 2), (15, 3, 4), (15, 5, 2), (9, 5, 1), (8, 4, 2), (9, 6, 2)):
        v.rect(a, b, wd, 1, 'ink2')
    m.front(38.5, 107, 44, v)
    # lighthouse
    tx, ty = 97, 15
    m.cylinder(tx, ty, 14.5, 0, 9, 'c2', top='c4', solid=True)
    z = 9
    for i, (h, r) in enumerate(((21, 13.2), (14, 12.9), (24, 12.5), (13, 12.1), (22, 11.7))):
        red = i % 2
        b = Face(int(4 * r), h * 2, 'r2' if red else 'white')
        if red:
            for yy in range(4, b.h, 5):
                b.hline(0, yy, b.w, dk('r2', .15))
        else:
            for yy in range(5, b.h, 8):
                b.hline(0, yy, b.w, 'c4')
            arch_win(b, b.w / 4 - 4.5, 4 if i else 3, 7, 14, frame='s5', trim='s4', cols=2, rows=2, seed=i, glow='warm')
        b.hline(0, 0, b.w, dk('r2', .3) if red else 'c3')
        m.cylinder(tx, ty, r, z, z + h, b, top=False, solid=False, ground=i in (0, 2, 4))
        z += h
    m.cylinder(tx, ty, 13, z - 2, z, 'c3', top='c3', solid=False, ground=False)
    m.cylinder(tx, ty, 14.6, z, z + 2, 's1', top='s3', solid=False, ground=False)
    ring_rail(m, tx, ty, 14.2, z + 2, 7)
    lr = Face(34, 32, 'u3')
    lr.rect(0, 0, 34, 6, 'u2')
    lr.rect(9, 4, 15, 26, 'y3')
    lr.rect(12, 8, 9, 18, 'white')
    for q in range(0, 34, 8):
        lr.vline(q, 0, 32, 'ink2')
    lr.hline(0, 0, 34, 'ink2')
    lr.rect(0, 27, 34, 5, 'r1')
    lr.hline(0, 27, 34, 'r3')
    lr.glow(1, 1, 32, 26, 'lamp')
    m.cylinder(tx, ty, 8, z + 2, z + 18, lr, top=False, solid=False, ground=False)
    m.light(tx, ty - 14, z + 11, 34, 'lamp', .9)
    m.light(tx, ty - 24, z - 4, 30, 'lamp', .5)
    m.cylinder(tx, ty, 10, z + 18, z + 20, 'r1', top='r2', solid=False, ground=False)
    rc = Face(40, 24, 'r2')
    for q in range(0, 40, 5):
        rc.vline(q, 0, 24, 'r1')
    m.cone(tx, ty, 9.6, z + 20, z + 31, rc)
    m.dome(tx, ty, 2, z + 31, 2.4, 'y2', half=False)
    m.box(tx - .4, tx + .4, ty - .4, ty + .4, z + 32, z + 39, front='ink2', solid=False, ground=False, cast=False)
    m.fx.append(dict(type='blink', at=m.proj(tx, ty - 8, z + 11), tint=0xffe9a0))
    # garden
    hedge(m, 1, 20, 6, 12, 6, 1, True)
    hedge(m, 70, 82, 6, 12, 6, 2, True)
    topiary(m, 27, -4, h=16, pot='u1')
    topiary(m, 63, -4, h=16, pot='u1')
    m.light(45, -3, 26, 24, 'lamp', .8)
    return finish(m)


# ------------------------------------------------------------ Granite Ridge
ROSE = mix('s4', 'q2', .30)            # Granite Ridge is cut from rose granite: no other wall in town has the colour
ROSE_DEEP = mix('s2', 'q1', .34)


def granite(f, x, y, w, h, base=ROSE, seed=0, bh=14, bw=34):
    """Split-faced granite: big blocks, each with a rough face (a lit shoulder, a hollow), flecked with quartz and mica."""
    ashlar(f, x, y, w, h, base, seed=seed, bh=bh, bw=bw, joint=dk(base, .34))
    q = Rng(seed + 91)
    for j, yy in enumerate(range(y, y + h - 5, bh)):
        for xx in range(x - (bw // 2) * (j % 2), x + w, bw):
            a = xx + q.int(5, max(6, bw - 12))
            n, b = q.int(4, 8), yy + q.int(4, max(5, bh - 5))
            if a > x + 1 and a + n < x + w - 1 and b + 1 < y + h:
                f.hline(a, b, n, lt(base, .22))
                f.hline(a + 1, b + 1, n, dk(base, .13))
    for _ in range(w * h // 110):
        a, b = x + q.int(0, max(0, w - 2)), y + q.int(0, h - 1)
        f.set(a, b, (lt(base, .4), dk(base, .24), 'c3')[q.int(0, 2)])


def shield(f, cx, cy, s=1.0):
    """The insurer's badge: a red shield with a car on it."""
    W, H = int(13 * s), int(32 * s)
    for j in range(H):
        t = j / H
        hw = W if t < .5 else W * math.cos((t - .5) * math.pi) ** .75
        a, b = int(round(cx - hw)), int(round(cx + hw))
        y = cy + j
        f.hline(a, y, b - a, 'white')
        if 2 <= j and b - a > 6:
            f.hline(a + 2, y, b - a - 4, 'r1' if j < 4 else 'r2')
        if j == 0:
            f.hline(a, y, b - a, 'y2')
    y = cy + int(H * .30)
    f.rect(cx - 5, y - 4, 10, 4, 'white')
    f.rect(cx - 4, y - 3, 4, 3, 'u1')
    f.rect(cx + 1, y - 3, 3, 3, 'u1')
    f.rect(cx - 8, y, 16, 5, 'white')
    f.rect(cx - 7, y + 1, 3, 2, 'y2')
    f.rect(cx + 4, y + 1, 3, 2, 'y2')
    f.rect(cx - 7, y + 5, 3, 2, 'ink2')
    f.rect(cx + 4, y + 5, 3, 2, 'ink2')
    f.rect(cx - 6, y + 9, 12, 2, 'y2')


def graniteridge():
    """Granite Ridge Mutual: a granite garage-office. Drive-up claims bay you can see into, cars parked on its roof, a hoist."""
    m = Model('co_graniteridge')
    H, Y, YB = 78, 12, 76
    BX0, BX1, BY, BH = 63, 102, 5, 36
    slab(m, 21, 62, -16, Y, 's4')
    # office block
    f = front_face(63, H)
    granite(f, 0, 0, f.w, f.h, ROSE, seed=3, bh=16, bw=42)
    granite(f, 0, f.h - 60, f.w, 60, ROSE_DEEP, seed=5, bh=20, bw=50)
    rz(f, 0, 30, 63, 1.5, 's5')
    for x, z, w, h, cols in ((23, 46, 11, 12, 2), (36.5, 46, 11, 12, 2), (50, 46, 11, 12, 2)):
        win(f, x, z, w, h, frame='s0', cols=cols, rows=2, sill='s5', lintel='s4', seed=int(x), glow='win' if x != 36.5 else 'cool')
    rz(f, 22, 61.5, 40, 9.5, 's0')
    for i in range(5):
        x = 45 + i * 16
        glass(f, x, f.h - 141, 14, 16, 'blue', seed=i)
        f.glow(x, f.h - 141, 14, 16, 'win' if i in (0, 3, 4) else 'dim', .9)
    rz(f, 21, 60, 42, 1.5, 's5')
    door(f, 68, f.h - 48, 32, 48, 's1', glassy=True, frame='s0', transom=8, knob='s5')
    for x in (23, 52):
        win(f, x, 7, 9, 17, frame='s0', cols=1, rows=3, sill='s5', seed=int(x), plant=x == 23)
    s = side_face(YB - Y, H)
    granite(s, 0, 0, s.w, s.h, ROSE, seed=6, bh=16, bw=18)
    for px in (4, 13, 22):
        swin(s, px, 61, 10, 7, frame='s0', rows=1, sill='s5', seed=px)
        swin(s, px, 46, 12, 7, frame='s0', rows=2, sill='s5', seed=px + 1)
    parapet_box(m, 0, 63, Y, YB, 0, H, f, s, roof='s2', rim='s5', lip=4, seed=2)
    band(m, 0, 63, Y, YB, H - 8.5, 3, 'r2', out=.8)
    # the ridge: a stack of rough-hewn boulders, each set a little off the one below, with the badge cut into it
    tiers = ((0, 22, 1, 19, 6, 20), (22, 41, 2, 18, 7, 20), (41, 59, 1, 18, 6.5, 20), (59, 83, 2, 19, 6, 20), (83, 101, 1.5, 17.5, 7, 19), (101, 108, 4, 15, 8.5, 18))
    for i, (z0, z1, a, b, ya, yb) in enumerate(tiers):
        base = (ROSE_DEEP, ROSE, mix(ROSE, ROSE_DEEP, .4), ROSE, mix(ROSE, 'white', .10), ROSE)[i]
        p = front_face(b - a, z1 - z0, base)
        q = Rng(40 + i)
        for _ in range(5 if z1 - z0 > 10 else 2):               # chisel marks: a lit ledge over a dark hollow
            x, y, n = q.int(1, p.w - 12), q.int(3, p.h - 5), q.int(6, 11)
            p.rect(x, y, n, 2, lt(base, .22))
            p.rect(x + 1, y + 2, n, 2, dk(base, .16))
        p.hline(0, 0, p.w, lt(base, .45))
        p.hline(0, 1, p.w, lt(base, .25))
        p.vline(0, 0, p.h, lt(base, .2))
        p.rect(0, p.h - 2, p.w, 2, dk(base, .3))
        if i == 3:                                              # the badge, on a dark plate let into the stone
            p.rect(2, 3, 30, 40, 's0')
            p.frame(2, 3, 30, 40, dk(base, .4))
            shield(p, 17, 7, 1.0)
            p.glow(2, 3, 30, 40, 'lamp', .5)
        if i == 1:
            p.rect(3, 7, 26, 24, 'ink2')
            small_text(p, 'AUTO', 5, 11, 'y3')
            small_text(p, '24H', 8, 20, 'white')
            p.glow(3, 7, 26, 24, 'sign', .5)
        ps = side_face(yb - ya, z1 - z0, base)
        ps.rect(1, ps.h // 2, max(1, ps.w - 3), 2, dk(base, .15))
        m.box(a, b, ya, yb, z0, z1, front=p, side=ps, top=lt(base, .3))
    m.box(0, 20, 5, 21, 0, 1.5, front=dk(ROSE_DEEP, .2), side=dk(ROSE_DEEP, .25), top=ROSE_DEEP, solid=False, ground=False, cast=False)
    m.dome(10, 13, 5.5, 108, 3, 'g2', cast=False)              # a tuft of moss and a little pine on the summit
    m.cone(10, 13, 3.4, 109, 115.1, 'g1', cast=False)
    m.light(10, -10, 100, 38, 'lamp', 1.0)
    m.light(10, -8, 74, 26, 'lamp', .7)
    # claims bay: a real room behind an open door
    f = front_face(BX1 - BX0, BH)
    granite(f, 0, 0, f.w, f.h, ROSE, seed=11, bh=16, bw=42)
    ox, ow, oh = 4, 31, 25
    rz(f, ox - 1.5, 0, ow + 3, oh + 1.5, 's0')
    for i in range(0, f.w, 4):
        for j in range(3):
            f.rect(i, 8 + j * 3, 4, 3, 'white' if (i // 4 + j) % 2 else 'ink2')
    f.hline(0, 7, f.w, 's5')
    f.hline(0, 17, f.w, 's0')
    for yy in range(f.h - oh * 2, f.h):
        for xx in range(ox * 2, (ox + ow) * 2):
            f.set(xx, yy, None)
    for i, yy in enumerate(range(f.h - oh * 2, f.h - oh * 2 + 9, 3)):
        f.rect(ox * 2, yy, ow * 2, 3, 's4')
        f.hline(ox * 2, yy + 2, ow * 2, 's2')
    for a in (ox - 2.5, ox + ow + .5):
        for q in range(7):
            rz(f, a, q * 2, 2, 2, 'y2' if q % 2 else 'ink2')
    m.front(BX0, 0, BY, f)
    s = side_face(YB - BY, BH)
    granite(s, 0, 0, s.w, s.h, ROSE_DEEP, seed=12, bh=20, bw=18)
    for px in (6, 18, 27):
        swin(s, px, 10, 14, 7, frame='s0', rows=2, sill='s5', seed=px)
    m.side(BX1, BY, YB, 0, BH, s)
    # inside
    n0 = len(m.prims)
    fl = top_face(ow, 34, 's5')
    for j in range(0, fl.h, 3):
        for i in range(0, fl.w, 7):
            if (i // 7 + j // 3) % 2:
                fl.rect(i, j, 7, 3, 's0')
    m.top(BX0 + ox, BX0 + ox + ow, BY, BY + 34, .4, fl)
    bw = front_face(ow, BH - 1, 's2')
    for i in range(0, bw.w, 12):
        bw.vline(i, 0, bw.h, 's1')
    bw.rect(0, 0, bw.w, 30, 's1')
    bw.rect(6, 22, bw.w - 12, 3, 'y3')
    bw.glow(6, 22, bw.w - 12, 3, 'lamp')
    bw.glow(0, 0, bw.w, bw.h, 'warm', .42)
    bw.glow(6, 22, bw.w - 12, 3, 'lamp')
    for i, c in enumerate(('r2', 'y2', 'u2', 's5', 'g3', 'y1')):
        bw.rect(8 + i * 8, 34 + (i % 2) * 3, 5, 9 - (i % 2) * 3, c)
    bw.hline(4, 43, bw.w - 8, 'ink2')
    m.front(BX0 + ox, 0, BY + 34, bw)
    m.quad((BX0 + ox, BY, 0), (0, 34, 0), (0, 0, BH - 2), 's2', (1, 0, 0))
    m.light(BX0 + ox + ow / 2, BY + 18, 24, 44, 'lamp', 1.5)
    m.light(BX0 + ox + ow / 2, BY - 5, 14, 24, 'warm', .8)
    car(m, BX0 + ox + 8, BY + 5, .5, 'r2', dent=True)
    indoors(m, n0, (.80, .79, .84))
    m.solid.append((BX0, BX1, BY, YB, 0))
    m.shadows.append((BX0, BX1, BY, YB, 0, BH))
    m.boxes += [(BX0, BX0 + ox, BY, YB, 0, BH), (BX1 - 4, BX1, BY, YB, 0, BH), (BX0, BX1, BY, YB, BH - 9, BH - 4), (BX0, BX1, BY + 35, YB, 0, BH - 4)]
    # roof deck with parked cars
    dk_ = top_face(BX1 - BX0 - 3, YB - BY - 4, 's3')
    for i in range(4):
        dk_.rect(3 + i * ((dk_.w - 8) // 3), 3, 2, 19, 'white')
    for q in range(6, dk_.w - 6, 10):
        dk_.rect(q, 27, 6, 1, 'y2')
    for i, hw in enumerate((1, 3, 5, 7, 2, 2, 2, 2, 2, 2)):      # an arrow for the way in
        dk_.rect(dk_.w // 2 - hw - 14, 38 + i, hw * 2, 1, 'white')
    dk_.rect(dk_.w - 22, 34, 14, 14, 'u2')
    dk_.frame(dk_.w - 22, 34, 14, 14, 'white')
    lettering(dk_, 'P', dk_.w - 19, 36, 'white')
    m.top(BX0, BX1 - 2, BY + 2, YB - 2, BH - 4, dk_)
    m.quad((BX0, YB - 2, BH - 4), (BX1 - BX0, 0, 0), (0, 0, 4), 's3', (0, -1, 0))
    for (a, b, c, d) in ((BX0, BX1, BY, BY + 2), (BX0, BX1, YB - 2, YB), (BX1 - 2, BX1, BY, YB)):
        m.top(a, b, c, d, BH, 's5')
        m.boxes.append((a, b, c, d, BH - 5, BH))
    m.box(BX0 - .5, BX1 + .8, BY - .8, YB, BH - 3, BH - .5, front='r2', side='r1', top=False, solid=False, ground=False)
    car(m, 67, 42, BH - 4, 'u2', seed=2)
    car(m, 84, 42, BH - 4, 'y1', seed=3)
    # entrance canopy hung on rods, sign above
    canopy(m, 27, 57, -2, Y, 26.5, 2.5, 'r2', 'r3', glow='lamp')
    doorway(m, 42, 0, Y, 16, 24)
    sign(m, 'GRANITE', 41.5, 32.5, Y - .5, face='ink2', ink='y3', rim='r3', h=10, w=43)
    m.light(42, 2, 20, 26, 'lamp', .8)
    planter(m, 21, 28, 2, 8, h=5, c='s2', seed=3)
    planter(m, 54.5, 61, 2, 8, h=5, c='s2', seed=7)
    # hoist on the office roof, its hook over the deck
    JX, JY, JZ = 54, 30, 100
    m.box(JX - 4, JX + 4, JY - 4, JY + 4, H - 4, H + 2, front='s1', side='s0', top='s2', solid=False, ground=False)
    mast = front_face(5, JZ - H, 'y2')
    for q in range(0, mast.h, 10):
        for k in range(10):
            mast.set(k, q + k, 'y0')
            mast.set(9 - k, q + k, 'y0')
    m.box(JX - 2.5, JX + 2.5, JY - 2.5, JY + 2.5, H, JZ, front=mast, side='y1', top='y2', solid=False, ground=False)
    jib = front_face(56, 5, 'y2')
    for q in range(0, jib.w, 10):
        jib.rect(q + 3, 3, 5, 4, 'y0')
    jib.hline(0, 0, jib.w, 'y3')
    m.box(JX - 14, JX + 42, JY - 2, JY + 2, JZ, JZ + 5, front=jib, side='y1', top='y3', solid=False, ground=False)
    m.box(JX - 14, JX - 6, JY - 3, JY + 3, JZ - 5, JZ + 1, front='s1', side='s0', top='s2', solid=False, ground=False)
    hx = JX + 32
    m.box(hx - 2.5, hx + 2.5, JY - 2.5, JY + 2.5, JZ - 2, JZ, front='s0', solid=False, ground=False)
    m.box(hx - .4, hx + .4, JY - .4, JY + .4, JZ - 25, JZ - 2, front='ink2', solid=False, ground=False, cast=False)
    hk = Face(16, 22)
    hk.rect(5, 0, 6, 5, 's1')
    hk.rect(7, 5, 3, 5, 'y1')
    for j in range(22):
        for i in range(16):
            d = math.hypot(i - 7.5, j - 14)
            if 3.4 <= d <= 6.6 and not (i < 5 and j < 14):
                hk.set(i, j, 'y2' if d < 5.2 else 'y1')
    m.front(hx - 4, JZ - 36, JY, hk)
    m.fx.append(dict(type='blink', at=m.proj(JX + 40, JY, JZ + 6)))
    post(m, 98, 10, BH - 4, BH + 14, 's1', r=.7)
    globe(m, 98, 9, BH + 15, 2.4, 40)
    hvac(m, 24, 44, H - 4, 14, 16, 7)
    vent(m, 12, 56, H - 4, 8)
    vent(m, 17, 60, H - 4, 6)
    for x in (60.5, 100.5):
        m.cylinder(x if x > 61 else 65, 1.5, 1.3, 0, 8, 'y2', top='y3', solid=True, ground=False)
    return finish(m)


# --------------------------------------------------------------- Northfield
def steel_window(f, x, z, w, h, cols=5, rows=4, arch=0, seed=0, glow='win', lintel='w3', sill='c3'):
    """A factory window: small panes in dark steel, some lit, some tilted open, under a brick lintel."""
    x, w, h = int(x * 2), int(w * 2), int(h * 2)
    y = f.h - int(z * 2) - h
    q = Rng(seed * 5 + 1)
    for i in range(-2, w + 2, 4):       # soldier course, bowed if arched
        up = int(arch * (1 - ((i + 2 - w / 2) / (w / 2)) ** 2))
        f.rect(x + i, y - 7 - up, 3, 7 + (0 if arch else 0), lintel if (i // 4) % 2 else lt(lintel, .14))
        f.vline(x + i + 3, y - 7 - up, 7, dk(lintel, .4))
    f.rect(x, y, w, h, 's0')
    pw, ph = (w - 1) / cols, (h - 1) / rows
    for r in range(rows):
        for c in range(cols):
            a, b = x + int(c * pw) + 1, y + int(r * ph) + 1
            ww, hh = x + int((c + 1) * pw) - a, y + int((r + 1) * ph) - b
            d = (c * pw + (rows - r) * ph * .6 + seed * 13) % 46
            g = 'u2' if 10 < d < 22 else 'u1'
            f.rect(a, b, ww, hh, g)
            f.hline(a, b, ww, 'u0')
            if 16 < d < 22:
                f.set(a + ww - 2, b + 2, 'u4')
                f.set(a + ww - 3, b + 3, 'u3')
            t = q.next()
            if t < .06:
                f.rect(a, b, ww, hh, 'u4')
            f.glow(a, b, ww, hh, glow if t < .75 else 'dim', .6 + .4 * q.next())
    f.rect(x - 2, y + h, w + 4, 2, sill)
    f.hline(x - 1, y + h + 2, w + 2, dk(sill, .5))


def shopfront(f, x, w, h, paint, goods, z=0, seed=0):
    """A small shop: painted timber front with a stall riser and a display window."""
    rz(f, x, z, w, h, paint)
    rz(f, x, z + h - .5, w, .5, lt(paint, .3))
    rz(f, x, z, w, 5, dk(paint, .2))
    for q in range(3):
        rz(f, x + 1.5 + q * (w - 1) / 3, z + 1.2, (w - 1) / 3 - 2, 2.8, dk(paint, .38))
    shop_window(f, int(x * 2) + 3, int(f.h - (z + h) * 2) + 4, int(w * 2) - 6, int((h - 5) * 2) - 5, lt(paint, .1), goods=goods, mull=2, sill=False, seed=seed)


def table(m, x, y, z, c='r2', c2='white'):
    """A cafe table under a parasol, two stools."""
    m.box(x - .4, x + .4, y - .4, y + .4, z, z + 13, front='w4', solid=False, ground=False, cast=False)
    m.cylinder(x, y, 3.2, z + 5, z + 6, 'white', top='white', solid=False, ground=False)
    for dx in (-5, 5):
        m.cylinder(x + dx, y - 1, 1.5, z, z + 3.4, 'w3', top='w4', solid=False, ground=False)
    f = Face(36, 14, c)
    for i in range(0, 36, 12):
        f.rect(i, 0, 6, 14, c2)
    m.cone(x, y, 7.5, z + 12, z + 17.5, f)


def northfield():
    """Northfield Commercial: a brick warehouse under a saw-tooth roof, let to small shops at street level; tank, fire escape, roof cafe."""
    m = Model('co_northfield')
    H, Y, YB, W = 73, 14, 80, 81
    br = mix('n0', 'w3', .42)          # buff stock brick, sooted by the works
    slab(m, 4, 101, -10, 24, 's4')
    f = front_face(W, H)
    bricks(f, 0, 0, f.w, f.h, br, seed=5)
    for x in (0, 26, 52, 78):          # piers
        rz(f, x, 28, 3, H - 28, dk(br, .10))
        rz(f, x, 28, .5, H - 28, lt(br, .22))
        for z in (39, 56.5):
            f.ellipse(x * 2 + 3, f.h - z * 2, 2.4, 2.4, 's0')
            f.set(x * 2 + 2, int(f.h - z * 2) - 1, 's3')
    steel_window(f, 4.5, 41, 20, 13, 6, 4, seed=1)
    steel_window(f, 30.5, 41, 20, 13, 6, 4, seed=2)
    steel_window(f, 56.5, 41, 20, 13, 6, 4, seed=3)
    steel_window(f, 4.5, 59, 20, 10, 6, 3, arch=3, seed=4)
    steel_window(f, 56.5, 59, 20, 10, 6, 3, arch=3, seed=6)
    # goods door with the old hoist
    rz(f, 34, 57, 13, 14, 's0')
    rz(f, 35, 57, 11, 13, 'w2')
    for a in (35, 40.7):
        rz(f, a, 57.5, 5.2, 12, 'g1')
        for q in range(10):
            f.set(int(a * 2) + q, f.h - 115 - int(q * 2.2), 'g3')
            f.set(int(a * 2) + q, f.h - 116 - int(q * 2.2), 'g3')
    rz(f, 33, 56, 15, 1.2, 'c3')
    # street level: fascia, two shops each side of the way in
    rz(f, 0, 27.5, W, 1.5, 's1')
    rz(f, 0, 0, W, 27.5, 's0')
    shopfront(f, 1.5, 12.5, 26, 'r2', ('y2', 'c4', 'r3', 'w3'), seed=1)
    shopfront(f, 14.5, 12.5, 26, 'g2', ('g3', 'r3', 'y2', 'k1'), seed=2)
    shopfront(f, 54.5, 12.5, 26, 'u2', ('white', 'u3', 'y1', 'r2'), seed=3)
    shopfront(f, 67.5, 12.5, 26, 'y1', ('w3', 'w4', 'c3', 'w2'), seed=4)
    rz(f, 28, 0, 25.5, 27, 's1')
    for a in (29, 47.5):
        rz(f, a, 1, 5, 24.5, 's0')
        glass(f, int(a * 2) + 1, f.h - 50, 8, 46, 'blue', seed=int(a))
        f.glow(int(a * 2) + 1, f.h - 50, 8, 46, 'door', .9)
        f.hline(int(a * 2) + 1, f.h - 26, 8, 's0')
    door(f, 69, f.h - 42, 25, 42, 'c4', glassy=True, frame='w1', transom=9, knob='y2')
    s = side_face(YB - Y, H)
    bricks(s, 0, 0, s.w, s.h, br, length=5, seed=6)
    for px in (4, 14, 24):
        swin(s, px, 52, 16, 7, frame='s0', rows=4, sill='c3', lintel='w3', seed=px)
    m.box(0, W, Y, YB, 0, H, front=f, side=s, top='s1')
    # saw-tooth roof: slopes rise to the right, glass stands facing east
    n, tw, R = 3, W / 3, 19
    slope = roof_tex('seam', 's2', pitch=6)
    for i in range(n):
        a = i * tw
        t = front_face(tw, R)
        bricks(t, 0, 0, t.w, t.h, br, seed=8 + i)
        t.ellipse(t.w * .70, t.h * .62, 6, 6, 'c3')
        t.ellipse(t.w * .70, t.h * .62, 4.6, 4.6, 's0')
        for q in (-3, 0, 3):
            t.hline(int(t.w * .70) - 4, int(t.h * .62) + q, 8, 's2')
        for c in range(t.w):
            top = int(t.h * (1 - (c + 1) / t.w))
            for r in range(0, top):
                t.set(c, r, None)
            for r in range(top, min(t.h, top + 4)):
                t.set(c, r, 'c4' if r < top + 2 else 'c2')
        m.front(a, H, Y, t)
        m.roof_left(a - (1 if i == 0 else 0), a + tw, Y - 1.5, YB, H, H + R, slope)
        g = side_face(YB - Y, R, 's5')
        for q in range(1, g.w, 5):
            g.rect(q, 3, 4, g.h - 7, 'u3')
            g.rect(q, 3, 4, 7, 'u4')
            g.glow(q, 3, 4, g.h - 7, 'warm', .9)
        g.hline(0, g.h // 2, g.w, 's4')
        m.side(a + tw, Y, YB, H, H + R, g)
        for k in range(4):
            m.cast(a + tw * k / 4, a + tw, Y + .5, YB, H + R * k / 4 - 5, H + R * (k + 1) / 4 - 5.5, ground=k in (0, 2))
    # water tank riding above the roofs, a boiler stack beside it
    m.box(52, 70, 56, 72, H, H + 16, front='s1', side='s1', top='s3', solid=False, ground=False)
    tank(m, 61, 64, H + 16, r=9.5, h=17, c='w3')
    chimney(m, 17, 62, H, H + 32, 8, 8, br, pots=1, smoke=True)
    # the hoist beam
    m.box(39.5, 41.5, Y - 9, Y, 73.5, 75.5, front='s0', side='ink2', top='s2', solid=False, ground=False)
    m.box(40.2, 40.8, Y - 8, Y - 7.4, 66, 73.5, front='ink2', solid=False, ground=False, cast=False)
    c = front_face(8, 6.5, 'w3')
    c.frame(0, 0, c.w, c.h, 'w1')
    for q in range(2, 11):
        c.set(q, q, 'w1')
        c.set(q + 1, q, 'w1')
    m.box(36.5, 44.5, Y - 10, Y - 4, 59, 65.5, front=c, side='w2', top='w4', solid=False, ground=False)
    # sign over the way in
    sign(m, 'NORTHFIELD', 40.5, 28, Y - 1, face='g0', ink='y3', rim='y1', w=62, h=10)
    for x in (20, 61):
        m.box(x - .3, x + .3, Y - 6, Y, 40.5, 41.2, front='ink2', solid=False, ground=False, cast=False)
        m.cone(x, Y - 6, 2, 39.4, 41.8, 'g1', cast=False)
        m.light(x, Y - 7, 38, 15, 'lamp', .8)
    doorway(m, 40.5, 0, Y, 13, 21)
    # awnings, each shop its own colours
    awning(m, 1.5, 14, Y, 27, 6, 8, 'r2', 'white', stripe=2)
    awning(m, 14.5, 27, Y, 27, 6, 8, 'g2', 'c4', stripe=2)
    awning(m, 54.5, 67, Y, 27, 6, 8, 'u2', 'white', stripe=2)
    awning(m, 67.5, 80, Y, 27, 6, 8, 'y1', 'c4', stripe=2)
    hanging_basket(m, 30.4, Y, 18, 1)
    hanging_basket(m, 49.8, Y, 18, 4)
    # goods on the pavement
    for (x, cc, bb) in ((16, 'w3', ('r3', 'r2')), (21.5, 'w3', ('g3', 'g4'))):
        m.box(x, x + 5, 3, 8, 0, 5, front=cc, side='w2', top='w1', solid=True, ground=False)
        for k in range(3):
            m.dome(x + 1.2 + k * 1.4, 5.5, 1.3, 5, 1.6, bb[k % 2], cast=False)
    # fire escape on the left bay
    for z in (41, 58):
        g = top_face(23, 6, 's1')
        for q in range(0, g.w, 3):
            g.vline(q, 0, g.h, 'ink2')
        m.box(3, 26, Y - 6, Y, z - 1, z, front='ink2', side='ink2', top=g, solid=False, ground=False)
        rail_front(m, 3, 26, Y - 6, z, h=6, pitch=4, solid=False, c='ink2', top='s2')
        for x in (4, 25):
            m.poly([(x, Y - 5.5, z - 1), (x + .8, Y - 5.5, z - 1), (x + .8, Y, z - 6), (x, Y, z - 6)], 'ink2', (0, -1, -.3))
    st = Face(36, 36)
    for i in range(34):
        st.rect(i, i, 2, 2, 's1')
        if i % 4 == 0:
            st.hline(max(0, i - 3), i + 2, 7, 's3')
        if i < 26:
            st.set(i + 6, i, 's0')
    m.front(5, 41, Y - 3, st)
    ld = Face(8, 30)
    ld.vline(0, 0, 30, 'ink2')
    ld.vline(7, 0, 30, 'ink2')
    for q in range(1, 30, 4):
        ld.hline(0, q, 8, 's1')
    m.front(4, 27, Y - 6.2, ld)
    # the annexe: a tiled cafe with a terrace on its roof
    AX, AX1, AY, AH = W, 101, 20, 38
    f = front_face(AX1 - AX, AH)
    boards(f, 0, 0, f.w, f.h, 't1', pitch=6, vertical=True, seed=3)
    rz(f, 0, 0, 21, 5, 't0')
    shop_window(f, 4, f.h - 46, 21, 34, 'c4', goods=['w4', 'w3', 'c4', 'k1'], mull=1)
    door(f, 28, f.h - 42, 11, 42, 'c4', glassy=True, frame='t0', knob='y2')
    rz(f, 0.5, 28.5, 19, 6.5, 'c4')
    small_text(f, 'BAKERY', 3, f.h - 66, 't0')
    s = side_face(YB - AY, AH)
    boards(s, 0, 0, s.w, s.h, 't1', pitch=5, vertical=True, seed=4)
    for px in (4, 13, 21):
        swin(s, px, 10, 16, 6, frame='c4', rows=2, sill='c4', seed=px)
    m.box(AX, AX1, AY, YB, 0, AH, front=f, side=s, top=False)
    dkf = top_face(AX1 - AX, YB - AY, 'w3')
    for q in range(0, dkf.h, 3):
        dkf.hline(0, q, dkf.w, 'w2')
    m.top(AX, AX1, AY, YB, AH, dkf)
    rail_front(m, AX, AX1, AY + .5, AH, h=8, c='s0', solid=False)
    rail_side(m, AX1 - .5, AY, YB, AH, AH, h=8, c='s0', solid=False, pitch=6)
    awning(m, AX + 1, AX1 - .5, AY, 27.5, 6, 8, 'k0', 'white', stripe=2)
    table(m, 91.5, 34, AH, 'r2', 'white')
    table(m, 91.5, 55, AH, 'y1', 'c4')
    planter(m, 84, 100, 71, 77, AH, 5, 'w3', seed=9)
    m.solid.pop()
    for y0 in (26, 46, 68):
        post(m, 99.5, y0, AH, AH + 19, 'w1', r=.5)
        m.solid.pop()
    for a, b in ((26, 46), (46, 68)):
        for k in range(3):
            t = (k + .5) / 3
            y, z = a + (b - a) * t, AH + 18.5 - 10 * t * (1 - t)
            g = Face(4, 4, 'y3')
            g.glow(0, 0, 4, 4, 'lamp')
            m.dome(99.5, y, .9, z, .9, g, half=False, cast=False)
        m.light(97, (a + b) / 2, AH + 14, 30, 'warm', .7)
    m.light(40.5, Y - 6, 22, 24, 'lamp', .8)
    # a chalk board and tubs
    planter(m, 82, 88, 9, 14, h=5, c='t0', seed=11)
    planter(m, 26, 31, -1, 4, h=5, c='s1', seed=12)
    planter(m, 50, 55, -1, 4, h=5, c='s1', seed=14)
    return finish(m)


# ------------------------------------------------------------------ Bayline
def urn(m, x, y, z, c='s4', flowers=True, seed=0, s=1.0):
    """A stone urn with something growing in it."""
    m.cylinder(x, y, 1.9 * s, z, z + 1.2, c, top=c, solid=False, ground=False)
    m.cylinder(x, y, 1.0 * s, z + 1, z + 2.4, c, top=False, solid=False, ground=False, cast=False)
    m.dome(x, y, 2.9 * s, z + 4.4 * s, 2.6 * s, c, half=False, cast=False)
    m.cylinder(x, y, 3.2 * s, z + 4.6 * s, z + 5.8 * s, lt(c, .2), top='w0', solid=False, ground=False)
    if flowers:
        bush(m, x, y, z + 5.4 * s, 3.1 * s, seed=seed, flowers=True)


def bayline():
    """Bayline Life: a 1920s stone tower that steps back to a lit clock and a beacon; bronze doors, urns, a glass-roofed hall."""
    m = Model('co_bayline')
    st = mix(mix('c4', 't3', .34), 's4', .12)        # sea-green glazed tile, like the harbour on a grey day
    sd = dk(st, .16)
    br, brl, brd = 'y0', 'y1', mix('y0', 'w0', .5)
    Y, YB, PH = 12, 78, 40
    DX = 37
    slab(m, 14, 60, -18, Y, 's4')
    # ---- podium: the hall for policyholders
    f = front_face(102, PH)
    ashlar(f, 0, 0, f.w, f.h, st, seed=3, bh=11, bw=30)
    rz(f, 0, 0, 102, 4, 's1')
    rz(f, 0, 3.5, 102, .5, 's3')
    rz(f, 0, 33.5, 102, 1, sd)
    for i in range(0, f.w, 8):
        f.rect(i, 7, 4, 3, 't1')
        f.rect(i + 4, 7, 4, 3, 't2')
        f.set(i + 1, 8, 't3')
    for x, w in ((4, 13), (61, 13), (81, 13)):
        arch_win(f, x, 8, w, 22, frame=brd, trim=lt(st, .3), cols=3, rows=4, seed=x, glow='warm' if x != 61 else 'win')
        rz(f, x + .5, 8, w - 1, 5, brd)
        for q in range(int(x * 2) + 2, int((x + w) * 2) - 2, 3):
            f.vline(q, f.h - 25, 8, brl)
        f.hline(int(x * 2) + 1, f.h - 26, int(w * 2) - 2, brl)
    s = side_face(YB - Y, PH)
    ashlar(s, 0, 0, s.w, s.h, st, seed=4, bh=11, bw=15)
    s.rect(0, s.h - 8, s.w, 8, 's1')
    for px in (4, 14, 24):
        swin(s, px, 9, 20, 7, frame=brd, rows=4, sill='c4', lintel='c4', seed=px, glow='warm')
    parapet_box(m, 0, 102, Y, YB, 0, PH, f, s, roof='c1', rim='c4', lip=3, seed=4)
    cornice(m, 0, 102, Y, YB, PH - 4, 'c4', out=2)
    # glass roof over the hall, beside the tower
    m.box(74, 98, 26, 72, PH - 3, PH + 4, front='c4', side='c3', top=False, solid=False, ground=False)
    kt = roof_tex('seam', lt('u3', .25), pitch=5)
    m.roof_left(73, 86, 25, 73, PH + 4, PH + 13, roof_tex('seam', 'u4', pitch=5))
    m.roof_right(86, 99, 25, 73, PH + 4, PH + 13, kt)
    t = front_face(26, 9, 'u1')
    for c in range(t.w):
        top = int(t.h * abs(c + .5 - t.w / 2) / (t.w / 2))
        for r in range(t.h):
            if r < top:
                t.set(c, r, None)
            elif r < top + 2:
                t.set(c, r, brl)
    for c in range(6, t.w, 8):
        t.vline(c, int(t.h * abs(c + .5 - t.w / 2) / (t.w / 2)), t.h, brl)
    t.glow(12, 9, t.w - 24, 8, 'warm')
    t.glow(20, 4, t.w - 40, 5, 'warm')
    m.front(73, PH + 4, 25, t)
    m.box(85.5, 86.5, 24.5, 73, PH + 12.6, PH + 14, front=brl, side=br, top=brl, solid=False, ground=False)
    m.cast(77, 95, 26, 72, PH, PH + 9)
    for y in (34, 52):
        m.light(96, y, PH + 17, 24, 'warm', .8)
        m.light(74, y, PH + 17, 24, 'warm', .8)
    # ---- first stage of the tower: stone piers with dark windows between
    X0, X1, Y0, T1 = 5, 69, 22, 74
    h1 = T1 - PH + 3
    f = front_face(X1 - X0, h1, st)
    ashlar(f, 0, 0, f.w, f.h, st, seed=7, bh=11, bw=20)
    s = side_face(56, h1)
    ashlar(s, 0, 0, s.w, s.h, st, seed=8, bh=11, bw=12)
    n, pitch = 5, 12.0
    for i in range(n):
        x = int((4 + i * pitch) * 2)
        f.rect(x, 4, 17, f.h - 4, brd)
        for r in range(3):
            y = 6 + r * 24
            for q in range(2):
                glass(f, x + 1 + q * 8, y, 7, 15, 'blue', seed=i * 3 + r + q)
                lit = (i * 7 + r * 5) % 4
                f.glow(x + 1 + q * 8, y, 7, 15, ('win', 'warm', 'dim', 'win')[lit], (1, .9, .6, 1)[lit])
            f.hline(x + 1, y + 7, 15, brd)
            f.rect(x + 1, y + 16, 15, 7, 't0')
            f.rect(x + 3, y + 18, 11, 3, 't1')
            f.rect(x + 7, y + 17, 3, 5, 't2')
    for px in (3, 12, 21):
        s.rect(px, 4, 6, s.h - 4, brd)
        for r in range(3):
            y = 6 + r * 24
            s.rect(px + 1, y, 4, 15, 'u1')
            s.rect(px + 1, y, 4, 2, 'u0')
            if (px + r) % 3:
                s.glow(px + 1, y, 4, 15, 'win')
            s.rect(px + 1, y + 17, 4, 5, 't1')
    parapet_box(m, X0, X1, Y0, Y0 + 54, PH - 3, T1, f, s, roof='c1', rim='c4', lip=3, seed=6)
    for i in range(n + 1):                       # piers standing proud, each with its finial
        x = X0 + (0 if i == 0 else 4 + i * pitch - 3.3)
        w = 3.6 if 0 < i < n else 4
        x = min(x, X1 - w)
        pf = front_face(w, h1 + 4, lt(st, .12))
        pf.vline(0, 0, pf.h, lt(st, .4))
        pf.vline(pf.w - 1, 0, pf.h, sd)
        pf.vline(pf.w // 2, 6, pf.h - 6, dk(st, .12))
        pf.rect(0, 5, pf.w, 1, sd)
        m.box(x, x + w, Y0 - 1.6, Y0 + 1, PH - 3, T1 + 1, front=pf, side=sd, top='c4', solid=False, ground=False)
        m.box(x + .6, x + w - .6, Y0 - 1, Y0 + 1, T1 + 1, T1 + 3.5, front='c4', side='c3', top='c4', solid=False, ground=False, cast=False)
    # ---- clock stage
    CX, CY0, T2 = 37, 32, 101
    f = front_face(44, T2 - T1 + 3)
    ashlar(f, 0, 0, f.w, f.h, lt(st, .08), seed=9, bh=11, bw=24)
    for a in (0, 38):
        rz(f, a, 0, 6, 32, lt(st, .3))
        for q in range(3):
            f.vline(int(a * 2) + 2 + q * 4, 6, f.h, sd)
        rz(f, a, 28, 6, 1.5, brl)
    rz(f, 0, 0, 44, 4, sd)
    f.ellipse(44, 31, 25, 25, sd)
    for q in range(24):                         # sunburst round the clock
        an = q * math.pi / 12
        for r_ in range(22, 27):
            f.set(int(44 + math.sin(an) * r_), int(31 - math.cos(an) * r_), 't1' if q % 2 else brl)
    clock(f, 44, 31, 21, rim=brl, face='c4', hands='ink', lit=False)
    for j in range(-18, 19):
        hw = int(math.sqrt(18.5 ** 2 - j * j))
        f.glow(44 - hw, 31 + j, 2 * hw + 1, 1, 'lamp', .85)
    for q in range(12):
        an = q * math.pi / 6
        f.rect(int(44 + math.sin(an) * 15.5) - (q % 3 == 0), int(31 - math.cos(an) * 15.5) - (q % 3 == 0), 2 + (q % 3 == 0), 2 + (q % 3 == 0), 'ink' if q % 3 == 0 else 'c1')
    for L, an, wd in ((14, 10 * math.pi / 6, 2), (9, 1.7 * math.pi / 6, 3)):
        for q in range(-6, L * 2):
            f.rect(int(44 + math.sin(an) * q / 2) - wd // 2, int(31 - math.cos(an) * q / 2) - wd // 2, wd, wd, 'ink')
    f.rect(43, 30, 3, 3, brl)
    s = side_face(40, T2 - T1 + 3)
    ashlar(s, 0, 0, s.w, s.h, lt(st, .08), seed=10, bh=11, bw=10)
    s.ellipse(10, 31, 6, 21, brd)
    s.ellipse(10, 31, 5, 19, 'c4')
    s.vline(10, 18, 14, 'ink')
    s.glow(6, 18, 8, 26, 'lamp', .8)
    s.glow(7, 13, 6, 36, 'lamp', .8)
    parapet_box(m, CX - 22, CX + 22, CY0, CY0 + 40, T1 - 3, T2, f, s, roof='c1', rim='c4', lip=2, seed=7)
    cornice(m, CX - 22, CX + 22, CY0, CY0 + 40, T2 - 3, 'c4', out=1.5, dentils=False)
    for (x, y) in ((CX - 25, 29), (CX + 25, 29)):
        m.box(x - 3, x + 3, y - 3, y + 3, T1 - 3, T1 + 9, front=lt(st, .1), side=sd, top='c4', solid=False, ground=False)
        urn(m, x, y, T1 + 9, 'c4', flowers=False)
    m.light(CX, CY0 - 22, T1 + 15, 34, 'lamp', .8)
    # ---- stepped crown and beacon
    yc = CY0 + 20
    z = T2
    for i, (w, h) in enumerate(((34, 5), (26, 5), (18, 4))):
        g = front_face(w, h, lt(st, .15))
        for q in range(1, g.w, 4):
            g.rect(q, 3, 2, g.h, 't1' if i == 1 else sd)
        g.rect(0, 0, g.w, 2, 'c4')
        m.box(CX - w / 2, CX + w / 2, yc - w / 2, yc + w / 2, z, z + h, front=g, side=sd, top='c4' if i < 2 else 't2', solid=False, ground=i == 0)
        z += h
    lf = Face(20, 18, 'y3')
    for q in range(0, 20, 5):
        lf.vline(q, 0, 18, br)
    lf.glow(0, 0, 20, 18, 'lamp')
    m.cylinder(CX, yc, 5, z, z + 8, lf, top=False, solid=False, ground=False)
    m.dome(CX, yc, 6, z + 8, 4.5, 't2')
    m.box(CX - .5, CX + .5, yc - .5, yc + .5, z + 12, z + 17, front=brl, solid=False, ground=False, cast=False)
    m.light(CX, yc - 14, z + 6, 26, 'lamp', .9)
    m.fx.append(dict(type='blink', at=m.proj(CX, yc - 5, z + 4), tint=0xffe2a0))
    flagpole(m, 97, 70, PH - 3, 34, 't1', 'white')
    # ---- portal
    f = front_face(34, 42)
    ashlar(f, 0, 0, f.w, f.h, lt(st, .22), seed=12, bh=12, bw=26)
    for a in (0, 29.5):
        rz(f, a, 0, 4.5, 42, lt(st, .4))
        for q in (2, 5):
            f.vline(int(a * 2) + q, 10, f.h, sd)
    cx, r0, spring = 34, 22, f.h - 2 * 18
    for y in range(0, f.h):                      # the arch: bronze reveal, a lighthouse over the bay in stained glass
        for x in range(f.w):
            dx, dy = x + .5 - cx, y + .5 - spring
            d = math.hypot(dx, dy) if dy < 0 else abs(dx)
            if d > r0 + 3:
                continue
            if d > r0:
                f.set(x, y, 'c4' if (int(math.atan2(dy, dx) * 7) if dy < 0 else y // 6) % 2 else lt(st, .5))
            elif d > r0 - 3:
                f.set(x, y, brl if d > r0 - 1.5 else brd)
            elif dy < -4:
                c = 'u3' if dy < -13 else 'u4' if dy < -10 else 'u2' if (y + x // 3) % 3 else 'u3'
                an = math.atan2(-dy - 9, dx)
                if dy < -9 and (0.05 < an < .4 or math.pi - .4 < an < math.pi - .05):
                    c = 'y3'
                if abs(dx) < 2.5 + (dy + 18) * .08 and dy > -17:
                    c = 'white' if (y // 3) % 2 else 'r2'
                if abs(dx) < 2 and -19 < dy <= -16:
                    c = 'y3'
                if dy > -7 and abs(dx) < 9:
                    c = 'g1'
                f.set(x, y, c)
                f.glow(x, y, 1, 1, 'sign' if c == 'y3' else 'cool' if c[0] == 'u' else 'win', .62)
            else:
                f.set(x, y, brd if dy < -3 else brl if dy < -2 else br if dy < 0 else None)
    bk = front_face(24, 24, 'w1')
    bk.glow(0, 0, bk.w, bk.h, 'warm', .6)
    m.front(DX - 12, 3, Y - .3, bk)
    m.box(DX - 17, DX + 17, 6, Y + 2, 0, 42, front=f, side=sd, top='c4', solid=True, ground=False)
    cornice(m, DX - 17, DX + 17, 6, Y + 2, 41, 'c4', out=1.5, dentils=False)
    sign(m, 'BAYLINE', DX, 30.5, 6, face='t0', ink='y3', rim='y1', w=44, h=9)
    c = front_face(16, 9, lt(st, .2))           # the crest over the portal: a lighthouse on a bronze disc
    c.frame(0, 0, c.w, c.h, sd)
    c.hline(0, 0, c.w, 'c4')
    m.box(DX - 8, DX + 8, 6.5, 10, 44, 51, front=c, side=sd, top='c4', solid=False, ground=False)
    e = Face(24, 24)
    emblem_disc(e, 12, 12, 11, brl, 't1')
    e.rect(10, 8, 4, 11, 'white')
    e.rect(10, 11, 4, 2, 'r2')
    e.rect(10, 15, 4, 2, 'r2')
    e.rect(9, 5, 6, 3, 'y3')
    e.rect(10, 4, 4, 1, 'r2')
    e.hline(4, 7, 4, 'y2')
    e.hline(16, 7, 4, 'y2')
    e.hline(6, 19, 12, 'u3')
    m.front(DX - 6, 42.5, 6.2, e)
    # landing and steps
    m.box(DX - 17, DX + 17, -9, 6, 0, 3, front='c2', side='c1', top='c4', solid=False, ground=False)
    m.walkable([(DX - 11, -9, 3), (DX + 11, -9, 3), (DX + 11, 6, 3), (DX - 11, 6, 3)])
    steps(m, DX - 11, DX + 11, -9, n=2, rise=1.5, run=4, c='c4')
    # the revolving door
    dr = Face(36, 30, br)
    dr.rect(0, 0, 36, 5, brd)
    dr.hline(0, 0, 36, 'y2')
    dr.hline(0, 5, 36, 'y2')
    for (a, w) in ((2, 6), (10, 7), (19, 7), (28, 6)):
        dr.rect(a, 7, w, 20, 'u1')
        dr.rect(a, 7, w, 2, 'u0')
        for q in range(7):
            dr.set(a + 1 + q // 2, 20 - q, 'u3')
        dr.glow(a, 7, w, 20, 'door', .95)
        dr.hline(a, 18, w, 'y2')
    dr.rect(0, 28, 36, 2, brd)
    m.cylinder(DX - 1, 9, 8, 3, 18, dr, top='y1', solid=True, ground=False)
    doorway(m, DX - 1, 3, 1, 13, 15)
    for x in (DX - 14, DX + 14):
        m.box(x - 3, x + 3, -8, -2, 3, 9, front='c3', side='c2', top='c4', solid=True, ground=False)
        m.solid.append((x - 3, x + 3, -9, 6, 0))
        urn(m, x, -5, 9, 's4', seed=int(x), s=1.1)
    for x in (DX - 14.8, DX + 14.8):
        lantern(m, x, 24, 6, c=brd, r=22)
    m.light(DX, -8, 22, 26, 'lamp', .9)
    for x in (71, 98):
        m.box(x - 2.5, x + 2.5, Y + 1, Y + 6, PH - 1, PH + 3, front='c4', side='c3', top='c4', solid=False, ground=False)
        urn(m, x, Y + 3.5, PH + 3, 'c4', seed=x)
    hedge(m, 58, 101, 5, 10, 5, 7, True)
    hedge(m, 1, 18, 5, 10, 5, 8, True)
    return finish(m)


BUILDINGS = [meridian, graniteridge, northfield, bayline]
