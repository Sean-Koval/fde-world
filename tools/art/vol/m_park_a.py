"""Harbor Park, west and east: education and energy."""
from core import *
from kit import *
from kit import solar as solar_rack   # this module has a building called solar


# ------------------------------------------------------------------ helpers of this module
def ivy(f, x, y, w, h, seed=0, dense=.8):
    """Ivy climbing from the foot of a rectangle: thick low down, fingers higher up, never over what is glazed."""
    r = Rng(seed * 31 + 7)
    lit = [(g[0] - 3, g[1] - 3, g[0] + g[2] + 3, g[1] + g[3] + 3) for g in f.glows]
    for xx in range(x, x + w, 2):
        u = (xx - x) / max(1, w)
        top = h * (.35 + .6 * abs(math.sin(u * 5.1 + seed)) * (1 - .5 * u)) * dense
        for k in range(int(top / 1.7)):
            yy = y + h - 1 - int(k * 1.7) + r.int(-1, 1)
            a = xx + r.int(-2, 2)
            if any(p[0] <= a <= p[2] and p[1] <= yy <= p[3] for p in lit) or not (x <= a < x + w and y <= yy < y + h):
                continue
            t = r.next()
            c = 'g1' if t < .42 else 'g2' if t < .8 else 'g3' if t < .95 else 'g4'
            f.rect(a, yy, 2, 2, 'g0' if r.next() < .16 else c)
            if t > .5:
                f.set(a, yy, 'g3')


def slope_top(m, x0, x1, y0, y1, z0, z1, base, kind='slate', inset0=0, inset1=0, over=0, seed=0):
    """A front roof slope with its own shingles."""
    f = Face((x1 - x0) * S, m.slope_px(y1 - y0, z1 - z0))
    shingles(f, base, seed=seed) if kind == 'slate' else seam(f, base)
    f.hline(0, 0, f.w, lt(base, .3))
    f.rect(0, f.h - 2, f.w, 2, dk(base, .35))
    m.roof_front(x0, x1, y0, y1, z0, z1, f, inset0, inset1)


def dormer(m, x, y, z, w=10, h=8, rise=5, base='s1', wall='c4', d=12, glow='win'):
    """A little gabled window standing out of a roof slope: its face at depth y, sill at z."""
    f = front_face(w, h, wall)
    window(f, 3, 2, f.w - 6, f.h - 3, 'white', cols=2, rows=2, glow=glow, seed=int(x))
    m.box(x, x + w, y, y + d, z, z + h, front=f, side=dk(wall, .1), top=False, solid=False, ground=False)
    g = front_face(w, rise, wall)
    gable_roof(m, x, x + w, y, y + d, z + h, rise, base, over=1.5, wall=g, wallside='white')


def sheet(m, x0, z0, y, w, h, paint, cast=False, **kw):
    """A cut-out standing at depth y: paint(f) draws on an empty canvas."""
    f = Face(w * S, h * S)
    paint(f)
    m.front(x0, z0, y, f, **kw)
    if cast:
        m.boxes.append((x0 + w * .3, x0 + w * .7, y - .4, y + .4, z0, z0 + h * .8))
    return f


def line(f, x0, y0, x1, y1, c, w=1):
    n = int(max(abs(x1 - x0), abs(y1 - y0)) * 1.5) + 1
    for i in range(n + 1):
        t = i / n
        f.rect(int(round(x0 + (x1 - x0) * t)), int(round(y0 + (y1 - y0) * t)), w, w, c)


def sag(f, x0, y0, x1, y1, drop, c, w=1):
    """A hanging wire."""
    n = int(abs(x1 - x0) + abs(y1 - y0)) + 2
    for i in range(n + 1):
        t = i / n
        f.rect(int(round(x0 + (x1 - x0) * t)), int(round(y0 + (y1 - y0) * t + 4 * drop * t * (1 - t))), w, w, c)


def seated(m, x, y, z, coat='u1', hair='w1', skin='w4', trousers='s1', prop=None, flip=False):
    """Somebody sitting on a step or a wall, 11 by 17 units, at the players' own scale."""
    f = Face(24, 34)
    f.ellipse(12, 8, 7.4, 7.4, hair)                       # hair
    f.rect(7, 7, 10, 8, skin)
    f.rect(7, 6, 10, 2, hair)
    f.set(9, 10, 'ink'); f.set(9, 11, 'ink'); f.set(14, 10, 'ink'); f.set(14, 11, 'ink')
    f.rect(5, 15, 14, 11, coat)
    f.vline(5, 16, 10, lt(coat, .2)); f.vline(18, 16, 10, dk(coat, .3)); f.hline(9, 15, 6, dk(skin, .2))
    f.rect(4, 24, 7, 5, trousers); f.rect(13, 24, 7, 5, dk(trousers, .12))
    f.hline(4, 24, 7, lt(trousers, .25)); f.hline(13, 24, 7, lt(trousers, .2))
    f.rect(5, 29, 4, 3, dk(trousers, .3)); f.rect(15, 29, 4, 3, dk(trousers, .35))
    f.rect(4, 32, 6, 2, 'white'); f.rect(14, 32, 6, 2, 'white')
    if prop == 'laptop':
        f.rect(6, 17, 12, 8, 's4'); f.frame(6, 17, 12, 8, 's2'); f.rect(11, 20, 2, 2, 'white')
        f.rect(4, 22, 2, 3, skin); f.rect(18, 22, 2, 3, skin)
        f.glow(8, 8, 8, 6, 'screen', .45)
    elif prop == 'book':
        f.rect(6, 19, 6, 6, 'r3'); f.rect(12, 19, 6, 6, 'r2'); f.hline(6, 18, 12, 'white')
        f.rect(4, 22, 2, 3, skin); f.rect(18, 22, 2, 3, skin)
    g = Face(f.w, f.h)
    for a in range(f.w):
        for b in range(f.h):
            p = f.get(f.w - 1 - a if flip else a, b)
            if p[3]:
                g.set(a, b, p)
    m.front(x - 6, z, y, g)
    m.boxes.append((x - 4, x + 4, y, y + 3, z, z + 13))
    m.solid.append((x - 5, x + 5, y - 2, y + 3, z))


def lamp_post(m, x, y, h=30, c='ink2', banner=None, side=1):
    """A campus lamp: a globe on an iron post, perhaps with a hanging banner."""
    m.box(x - 2, x + 2, y - 2, y + 2, 0, 3, front=c, side=c, top='s1', solid=True, ground=False)
    m.box(x - .8, x + .8, y - .8, y + .8, 3, h, front=c, side='ink', top=c, solid=False, ground=False)
    m.box(x - 2, x + 2, y - 2, y + 2, h, h + 1.2, front=c, side='ink', top='s1', solid=False, ground=False)
    g = Face(12, 10, 'y3')
    g.glow(0, 0, 12, 10, 'lamp')
    m.dome(x, y, 2.9, h + 3.6, 3, g, half=False)
    m.light(x, y - 3, h + 3, 24, 'lamp', .8)
    if banner:
        a, b = banner
        f = Face(14, 28, a)
        f.rect(0, 0, 14, 3, b); f.vline(0, 0, 28, lt(a, .2)); f.vline(13, 0, 28, dk(a, .3))
        f.ellipse(7, 11, 4, 4, b); f.ellipse(7, 11, 2, 2, a)
        f.rect(3, 18, 8, 2, b)
        for q in range(14):
            cut = 5 - abs(q - 6.5)
            if cut > 0:
                f.vline(q, 28 - int(cut), int(cut), None)
        x0 = x + 1 if side > 0 else x - 8
        m.front(x0, h - 16, y - .5, f)
        m.box(min(x, x0), max(x, x0 + 7), y - .4, y + .4, h - 2, h - 1, front='y1', solid=False, ground=False, cast=False)


def slit(f, x, y, h, frame='white', rows=2, w=6, sill=True, on=True, glow='win', tone='blue'):
    """A window on a side wall: seen so sharply that only a sliver of glass shows between its frames."""
    g = GLASS[tone]
    f.rect(x, y, w, h, frame)
    f.vline(x, y, h, dk(frame, .35))
    f.rect(x + 2, y + 2, w - 3, h - 4, g[1])
    f.vline(x + 2, y + 2, h - 4, g[0]); f.hline(x + 2, y + 2, w - 3, g[0])
    f.rect(x + 2, y + h - 2 - h // 5, w - 3, h // 5, g[2])
    if on:
        f.glow(x + 2, y + 2, w - 3, h - 4, glow, .9)
    for k in range(1, rows):
        f.hline(x + 1, y + h * k // rows, w - 1, frame)
    if sill:
        f.hline(x - 1, y + h, w + 2, lt(frame, .2)); f.hline(x - 1, y + h + 1, w + 2, dk(frame, .45))


def brick_tex(base, seed=0):
    """Brickwork for a Model.poly wall (a gable end seen from the side)."""
    import numpy as np
    b = np.array(RGB[base] if isinstance(base, str) else base, dtype=float)
    ink = np.array(RGB['ink'], dtype=float)

    def tex(u, d, x, y, z):
        out = np.broadcast_to(b, u.shape + (3,)).copy()
        row = np.floor(z / 2.0)
        fr = z / 2.0 - row
        k = np.floor((y + (row % 2) * 5) / 10)
        h = ((k * 7349 + row * 9151 + seed * 131).astype(int) * 2654435761 >> 5) % 10
        out[h > 7] = b * .86 + ink * .14
        out[fr < .28] = b * .70 + ink * .30
        return out
    return tex


def louvres(w, h, c='white', slat='s3'):
    f = front_face(w, h, c)
    f.rect(3, 3, f.w - 6, f.h - 5, 's0')
    for q in range(3, f.h - 2, 3):
        f.hline(3, q, f.w - 6, slat)
    return f


def pyramid(m, x0, x1, y0, y1, z0, z1, base, kind='slate', over=2, seed=0):
    """A four-sided pointed roof."""
    x0, x1, y0, y1 = x0 - over, x1 + over, y0 - over, y1 + over
    xm, ym = (x0 + x1) / 2, (y0 + y1) / 2
    t = roof_tex(kind, base, pitch=6, seed=seed)
    h = z1 - z0
    m.poly([(x0, y0, z0), (x1, y0, z0), (xm, ym, z1)], t, (0, -h, ym - y0))
    m.poly([(x1, y0, z0), (x1, y1, z0), (xm, ym, z1)], t, (h, 0, x1 - xm))
    m.poly([(x0, y0, z0), (x0, y1, z0), (xm, ym, z1)], t, (-h, 0, xm - x0))
    m.front(x0, z0 - 1.5, y0, dk(base, .4), w=x1 - x0, h=1.5)
    m.side(x1, y0, y1, z0 - 1.5, z0, dk(base, .45))
    for i in range(3):
        q = i / 3
        m.cast(x0 + (xm - x0) * q, x1 - (x1 - xm) * q, y0 + (ym - y0) * q, y1 - (y1 - ym) * q, z0 + h * q - 1, z0 + h * (q + .33) - 1, ground=i == 1)


def lean(m, vol=22):
    """Forget the shade of very small parts: nobody sees it and every caster costs time."""
    m.boxes = [b for b in m.boxes if (b[1] - b[0]) * (b[3] - b[2]) * (b[5] - b[4]) > vol]
    return m


# --------------------------------------------------------------------------------- education
def college():
    """Wynmoor Community College: a red-brick quad front. A gabled wing in ivy, a glazed library wing, a columned porch,
    a slate roof, and a clock tower with a copper cupola standing off to one side."""
    m = Model('park_college')
    br, lime = 'r2', 'c4'
    slab(m, 24, 96, -9, 18, 'c3')
    # ---- the main range
    X0, X1, Y0, Y1, H = 12, 106, 18, 72, 62
    f = front_face(X1 - X0, H)
    bricks(f, 0, 0, f.w, f.h, br, seed=2)
    f.rect(0, 0, f.w, 24, 'c3')                       # limestone frieze that carries the name
    ashlar(f, 0, 0, f.w, 24, 'c3', bh=12, bw=34, seed=3)
    f.rect(0, f.h - 12, f.w, 12, 'c2')
    ashlar(f, 0, f.h - 12, f.w, 12, 'c2', bh=6, bw=20, seed=4)
    for wx in (32, 136):
        window(f, wx, 32, 20, 28, lime, cols=2, rows=2, lintel=lime, sill=lime, seed=1)
        window(f, wx, 74, 20, 36, lime, cols=2, rows=3, lintel=lime, sill=lime, seed=2, curtain='c3' if wx < 90 else None)
    ashlar(f, 60, 50, 68, 74, 'c3', bh=10, bw=22, seed=8)       # the porch's back wall
    door(f, 81, 64, 30, 48, 'u1', glassy=True, frame=lime, transom=8)
    s = side_face(Y1 - Y0, H)
    bricks(s, 0, 0, s.w, s.h, br, seed=5, length=5)
    s.rect(0, 0, s.w, 12, 'c3')
    for q in (4, 12, 20):
        slit(s, q, 20, 26, lime, rows=3, on=q != 12)
    m.box(X0, X1, Y0, Y1, 0, H, front=f, side=s, top=False)
    cornice(m, X0, X1, Y0, Y1, H - 2, lime, out=2, h=2.5)
    band(m, X0, X1, Y0, Y1, H - 13, 1.5, lime)
    hip_roof(m, X0, X1, Y0, Y1, H + 1, 15, 's1', over=2, seed=4)
    doorway(m, X0 + 48, 6, Y0, 15, 25)
    sign(m, 'WYNMOOR COLLEGE', 59, H - 11, Y0 - .5, face='u0', ink='y3', rim='y1', pad=5)
    # ---- the porch
    PX0, PX1 = 40, 80
    m.box(PX0, PX1, 8, Y0, 0, 6, front='c3', side='c2', top=lime, solid=False, ground=False)
    m.solid.append((PX0, PX1, 8, Y0 + 4, 0))
    for x in (43, 50, 70, 77):
        column(m, x, 10.5, 1.9, 6, 37, lime)
    m.walkable([(PX0 + 12.2, 8, 6), (PX1 - 12.2, 8, 6), (PX1 - 12.2, Y0, 6), (PX0 + 12.2, Y0, 6)])
    m.box(PX0 - 1, PX1 + 1, 7, Y0, 37, 41, front=lime, side='c3', top=lime, solid=False, ground=False)
    g = front_face(PX1 - PX0 + 2, 10, 'c3')
    g.ellipse(41, 13, 5, 5, 'y1'); g.ellipse(41, 13, 3.6, 3.6, 'u1')
    g.rect(37, 12, 4, 3, 'white'); g.rect(41, 12, 4, 3, 's5'); g.vline(41, 12, 3, 's2')
    gable_roof(m, PX0 - 1, PX1 + 1, 7, Y0, 41, 9, 's1', over=2, wall=g, wallside=lime)
    steps(m, 44, 76, 8, n=3, rise=2, run=5, c=lime, cheeks='c3')
    lantern(m, 48.5, 24, Y0, r=20)
    lantern(m, 71.5, 24, Y0, r=20)
    # ---- west wing: a gable end with one great arched window, half lost in ivy
    f = front_face(26, 32)
    bricks(f, 0, 0, f.w, f.h, br, seed=7)
    f.rect(0, f.h - 10, f.w, 10, 'c2'); ashlar(f, 0, f.h - 10, f.w, 10, 'c2', bh=5, bw=18, seed=2)
    window(f, 12, 8, 28, 44, lime, cols=3, rows=4, lintel=lime, sill=lime, arch=True, glow='warm')
    ivy(f, 0, 0, 14, 64, 1); ivy(f, 38, 20, 14, 44, 3)
    m.box(0, 26, 4, 60, 0, 32, front=f, side=br, top=False)
    g = front_face(26, 15)
    bricks(g, 0, 0, g.w, g.h, br, seed=9)
    g.ellipse(26, 18, 5, 5, lime); g.ellipse(26, 18, 3.6, 3.6, 'u1'); g.vline(26, 14, 8, lime); g.hline(22, 18, 8, lime)
    g.glow(23, 15, 6, 6, 'win', .8)
    gable_roof(m, 0, 26, 4, 60, 32, 15, 's1', over=2.5, wall=g, wallside=lime, seed=3)
    # ---- east wing: the library, all window, with a roof garden rail and a lantern skylight
    f = front_face(24, 34)
    bricks(f, 0, 0, f.w, f.h, br, seed=11)
    f.rect(0, 0, f.w, 6, 'c3'); f.rect(0, f.h - 10, f.w, 10, 'c2')
    shop_window(f, 5, 11, 38, 44, lime, goods=['r2', 'u2', 'g2', 'y1', 'p1'], mull=3, seed=4)
    for sh in (22, 31):
        f.hline(8, sh, 32, 'w3')
        for q in range(8, 40, 2):
            hh = 4 + (q * 7 + sh) % 3
            if q % 13 != 1:
                f.rect(q, sh - hh, 2, hh, ('r3', 'u3', 'g3', 'y1', 'white', 'p1', 'w4')[(q * 5 + sh) % 7])
    f.vline(19, 13, 40, lime); f.vline(29, 13, 40, lime)
    s = side_face(56, 34)
    bricks(s, 0, 0, s.w, s.h, br, seed=12, length=5)
    s.rect(0, 0, s.w, 6, 'c3')
    for q in (4, 12, 20):
        slit(s, q, 16, 34, lime, rows=3)
    parapet_box(m, 94, 118, 6, 62, 0, 34, f, s, roof='s3', rim=lime, lip=3)
    # reading-room lantern: a glazed ridge light, and roof planting round it
    g = top_face(12, 28, 'u2')
    for q in range(g.h):
        g.set((q * 2) % 40 - 4, q, 'u4'); g.set((q * 2) % 40 - 3, q, 'u3')
    for q in range(0, g.h, 7):
        g.hline(0, q, g.w, 'white')
    g.vline(12, 0, g.h, 'white'); g.frame(0, 0, g.w, g.h, 'white'); g.glow(1, 1, g.w - 2, g.h - 2, 'warm', .8)
    m.box(101, 113, 26, 54, 31, 34, front='white', side='s4', top=g, solid=False, ground=False)
    for i, (x, y) in enumerate(((98, 12), (102, 11), (107, 12), (112, 11), (113.5, 18))):
        bush(m, x, y, 31, 2.8, seed=i + 3, flowers=i % 2 == 0)
    # ---- the clock tower
    TX0, TX1, TY0, TY1 = 22, 46, 30, 52
    tw = TX1 - TX0
    f = front_face(tw, 34)
    bricks(f, 0, 0, f.w, f.h, br, seed=21)
    for q in (0, f.w - 6):                              # limestone quoins
        for k in range(0, f.h, 10):
            f.rect(q, k, 6, 6, lime); f.hline(q, k + 5, 6, 'c2')
    clock(f, 24, 22, 14, rim='c2', face='c4')
    sd = side_face(TY1 - TY0, 34)
    bricks(sd, 0, 0, sd.w, sd.h, br, seed=22, length=5)
    sd.ellipse(5.5, 22, 3.6, 13, 'c2'); sd.ellipse(5.5, 22, 2.6, 11, 'c4'); sd.vline(5, 14, 9, 'ink'); sd.hline(5, 22, 2, 'ink')
    sd.glow(3, 13, 5, 18, 'lamp', .7)
    m.box(TX0, TX1, TY0, TY1, 60, 92, front=f, side=sd, top=lime, solid=False, ground=True)
    cornice(m, TX0, TX1, TY0, TY1, 91, lime, out=2, h=2.5)
    # belfry: eight-sided in spirit, open arches with the bells' dark inside
    cx, cy = (TX0 + TX1) / 2, (TY0 + TY1) / 2
    d = Face(40, 26, lime)
    for i in range(4):
        a = 2 + i * 10
        d.rect(a, 5, 6, 18, 'u0'); d.rect(a + 1, 4, 4, 1, 'u0')
        for q in range(8, 22, 3):
            d.hline(a, q, 6, 's1')
        d.glow(a, 5, 6, 18, 'warm', .75)
    d.hline(0, 1, 40, 'c2'); d.hline(0, 24, 40, 'c2')
    m.cylinder(cx, cy, 9.5, 93.5, 95.5, 'c3', top=lime, solid=False, ground=False)
    m.cylinder(cx, cy, 8, 95.5, 106.5, d, top=lime, solid=False)
    m.cylinder(cx, cy, 9.6, 106.5, 108, lime, top=lime, solid=False, ground=False)
    df = Face(48, 30, 't2')
    for i in range(0, 48, 6):
        df.vline(i, 0, 30, 't1'); df.vline(i + 1, 0, 30, 't3')
    m.dome(cx, cy, 8.6, 108, 9, df, ground=True)
    m.cylinder(cx, cy, 1.2, 116, 119, 't1', top='t2', solid=False, ground=False)
    m.dome(cx, cy, 1.6, 120, 1.6, 'y2', half=False, cast=False)
    m.box(cx - .5, cx + .5, cy - .5, cy + .5, 121, 123.5, front='y2', side='y1', solid=False, ground=False)
    # dormers and a chimney on the slates
    dormer(m, 58, 23, 65, 12, 9, 6, wall=lime)
    dormer(m, 78, 23, 65, 12, 9, 6, wall=lime, glow='dim')
    chimney(m, 90, 52, 66, 87, 8, 8, 'r1', pots=2, smoke=True)
    # ---- life in the quad
    lamp_post(m, 33, 1, 30, banner=('u1', 'y2'), side=-1)
    lamp_post(m, 87, 1, 30, banner=('u1', 'y2'), side=1)
    seated(m, 72.5, -5, 2, 'k0', 'w1', prop='book')
    m.box(71, 75, 3, 5, 4, 8.5, front='y1', side='y0', top='y2', solid=True, ground=False)
    planter(m, 27, 38, 10, 16, h=5, c='c2', seed=3)
    # noticeboard
    def board(f):
        f.rect(0, 4, f.w, 24, 'w1'); f.rect(2, 6, f.w - 4, 20, 'g1')
        for (a, b, w_, h_, c) in ((4, 8, 7, 9, 'white'), (13, 8, 6, 6, 'y2'), (21, 9, 7, 10, 'k1'), (4, 19, 6, 5, 'u4'), (12, 16, 7, 8, 'c4')):
            f.rect(a, b, w_, h_, c); f.hline(a + 1, b + 2, w_ - 2, dk(c, .4)); f.hline(a + 1, b + 4, w_ - 3, dk(c, .3)); f.set(a + w_ // 2, b, 'r2')
        f.rect(0, 0, f.w, 4, 't1'); f.hline(0, 0, f.w, 't2')
    for x in (99.5, 113.5):
        post(m, x, -1, 0, 8, 'w1')
    sheet(m, 98.5, 3, -2.2, 16, 15, board)
    m.box(98, 115, -3, 1, 16.5, 18, front='t1', side='t0', top='t2', solid=False, ground=False)
    m.solid.append((98, 115, -3, 1, 0))
    return lean(m, 90)


CUT = {   # paper cut-outs for classroom panes
    'star': ('...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '.#...#.'),
    'apple': ('...g...', '..g....', '.##.##.', '#######', '#######', '.#####.', '..#.#..'),
    'heart': ('.#...#.', '###.###', '#######', '#######', '.#####.', '..###..', '...#...'),
    'fish': ('.......', '..###.#', '.######', '##.####', '.######', '..###.#', '.......'),
    'sun': ('#..#..#', '.#.#.#.', '..###..', '#######', '..###..', '.#.#.#.', '#..#..#'),
    'tree': ('...#...', '..###..', '.#####.', '..###..', '.#####.', '#######', '...w...'),
}


def cutout(f, kind, x, y, c):
    f.map(x, y, CUT[kind], {'#': c, 'g': 'g3', 'w': 'w3'})


def bike(f, x, y, c):
    """A bicycle side on, 38 by 24 px."""
    for cx in (x + 7, x + 30):
        f.ellipse(cx, y + 16, 7, 7, 'ink2'); f.ellipse(cx, y + 16, 5.4, 5.4, None)
        line(f, cx - 5, y + 16, cx + 5, y + 16, 's3'); line(f, cx, y + 11, cx, y + 21, 's3')
        f.rect(cx - 1, y + 15, 2, 2, 's1')
    for a, b, p, q in ((7, 16, 12, 7), (12, 7, 25, 7), (12, 7, 17, 16), (17, 16, 25, 7), (7, 16, 17, 16), (24, 4, 30, 16)):
        line(f, x + a, y + b, x + p, y + q, c, 2)
    f.rect(x + 9, y + 4, 7, 2, 'ink'); f.rect(x + 22, y + 2, 6, 2, 's1'); f.rect(x + 16, y + 15, 4, 3, 's1')


def school():
    """Brookhollow Unified: the district office in a 1928 schoolhouse. A bell tower with a real bell over green doors,
    a broad shingled roof with a lost ball on it, tall classroom windows full of paper cut-outs, bikes and a play yard."""
    m = Model('park_school')
    br, cr, gr = mix('r3', 'w2', .42), 'c4', 'g1'
    roof = mix('w1', 's1', .45)
    # ---- playground: tarmac with a hopscotch, and paving to the door
    slab(m, 2, 36, -14, 12, 'c3')
    t = top_face(72, 24, 's2')
    for q in range(60):
        t.hline((q * 37) % 142, (q * 11) % 24, 2, 's1' if q % 2 else 's3')
    t.frame(0, 0, t.w, t.h, 's4')
    n = 0
    for i, two in enumerate((0, 0, 1, 0, 1, 0)):           # hopscotch, chalked left to right
        a = 38 + i * 13
        for b in ((14, 6) if two else (10,)):
            n += 1
            t.frame(a, b, 13, 9, 'white')
            t.rect(a + 1, b + 1, 11, 7, mix('s2', ('k0', 'y2', 'u3', 'g3', 'y1', 'p1', 'r3', 't2')[n - 1], .55))
            small_text(t, str(n), a + 4, b + 2, 'white')
    m.box(36, 108, -14, 10, 0, .8, front='s4', side='s2', top=t, solid=False, cast=False, ground=False)
    X0, X1, Y0, Y1, H = 4, 106, 12, 66, 48
    f = front_face(X1 - X0, H)
    bricks(f, 0, 0, f.w, f.h, br, seed=2)
    f.rect(0, f.h - 14, f.w, 14, 'c2'); ashlar(f, 0, f.h - 14, f.w, 14, 'c2', bh=7, bw=22, seed=4)
    f.rect(0, 0, f.w, 2, cr)
    wins = ((66, 1), (112, 2), (158, 3))
    for wx, k in wins:
        f.rect(wx - 3, 25, 44, 52, cr); f.hline(wx - 3, 25, 44, 'white'); f.rect(wx - 3, 77, 44, 4, 'c3'); f.hline(wx - 3, 80, 44, 'c1')
        for j in range(3):
            window(f, wx + j * 13, 28, 13, 48, 'white', cols=1, rows=3, seed=k * 5 + j, glow='win' if k != 2 else 'warm', reveal=gr, blind=.3 if (k, j) in ((2, 1), (3, 2), (3, 1)) else None)
    for kind, x, y, c in (('star', 69, 62, 'y2'), ('apple', 82, 50, 'r3'), ('heart', 95, 62, 'k1'), ('sun', 69, 48, 'y3'),
                          ('fish', 115, 62, 'u4'), ('tree', 128, 63, 'g4'), ('fish', 141, 50, 'y1'),
                          ('star', 161, 50, 'white'), ('apple', 174, 63, 'g4'), ('star', 187, 62, 'k1')):
        cutout(f, kind, x, y, c)
    s = side_face(Y1 - Y0, H)
    bricks(s, 0, 0, s.w, s.h, br, seed=5, length=5)
    s.rect(0, s.h - 14, s.w, 14, 'c2')
    for q in (3, 11, 19):
        slit(s, q, 28, 46, 'white', rows=3, on=q != 11)
    m.box(X0, X1, Y0, Y1, 0, H, front=f, side=s, top=False)
    # broad gable roof, ridge across, brick gable end to the right with a stone coping
    ym, R = (Y0 + Y1) / 2, 25
    slope_top(m, X0 - 2, X1 + 1, Y0 - 2, ym, H, H + R, roof, seed=6)
    m.front(X0 - 2, H - 1.5, Y0 - 2, cr, w=X1 - X0 + 3, h=1.5)
    m.poly([(X1, Y0, H), (X1, Y1, H), (X1, ym, H + R - 2)], brick_tex(br, 3), (1, 0, 0))
    m.poly([(X1 + 1, Y0 - 2, H - 1.5), (X1 + 1, ym, H + R - 1), (X1 + 1, ym, H + R + 2), (X1 + 1, Y0 - 2, H + 1.5)], cr, (1, 0, 0))
    m.poly([(X1 + 1, ym, H + R - 1), (X1 + 1, Y1 + 2, H - 1.5), (X1 + 1, Y1 + 2, H + 1.5), (X1 + 1, ym, H + R + 2)], cr, (1, 0, 0))
    m.box(X0 - 2, X1 + 1, ym - 1, ym + 1, H + R - .5, H + R + 1, front=dk(roof, .2), side=cr, top=lt(roof, .2), solid=False, ground=False)
    sign(m, 'BROOKHOLLOW', 71, H - 11.5, Y0 - .5, face='c4', ink='g0', rim='g1', pad=5)
    # ---- the bell tower
    TX0, TX1, TY0, TY1, TH = 4, 34, 2, 26, 66
    f = front_face(TX1 - TX0, TH)
    bricks(f, 0, 0, f.w, f.h, br, seed=9)
    f.rect(0, f.h - 14, f.w, 14, 'c2'); ashlar(f, 0, f.h - 14, f.w, 14, 'c2', bh=7, bw=20, seed=6)
    for q in (0, f.w - 5):
        for k in range(0, f.h - 14, 12):
            f.rect(q, k, 5, 7, cr); f.hline(q, k + 6, 5, 'c2')
    # arched limestone doorway with a fanlight, green doors
    top = f.h - 4 - 62
    f.ellipse(30, top + 21, 21, 21, cr); f.rect(9, top + 21, 42, 45, cr); f.vline(9, top + 21, 45, 'c2'); f.vline(50, top + 21, 45, 'c2')
    f.ellipse(30, top + 21, 16, 16, gr); f.ellipse(30, top + 21, 14, 14, 'u1'); f.ellipse(30, top + 23, 11, 11, 'u2')
    f.glow(18, top + 9, 24, 12, 'door')
    for a in (-10, -5, 0, 5, 10):
        line(f, 30, top + 21, 30 + a * 1.35, top + 21 - math.sqrt(max(0, 196 - (a * 1.35) ** 2)), 'white')
    f.rect(27, top - 2, 6, 7, 'c3'); f.frame(27, top - 2, 6, 7, 'c2')
    door(f, 14, top + 22, 32, 40, 'g2', frame=gr, knob='y2')
    for a in (17, 33):
        f.rect(a, top + 26, 10, 13, 'u1'); f.frame(a, top + 26, 10, 13, 'g1'); f.vline(a + 5, top + 26, 13, 'g1'); f.glow(a + 1, top + 27, 8, 11, 'door')
    # date stone and a round window above
    f.rect(17, 42, 26, 11, cr); f.frame(17, 42, 26, 11, 'c2'); small_text(f, '1928', 21, 45, 'w1')
    f.ellipse(30, 24, 12, 12, cr); f.ellipse(30, 24, 9, 9, gr); f.ellipse(30, 24, 8, 8, 'u1'); f.ellipse(29, 26, 5, 4, 'u2')
    f.vline(29, 16, 16, 'white'); f.hline(22, 23, 16, 'white'); f.glow(23, 17, 14, 14, 'warm', .8)
    s = side_face(TY1 - TY0, TH)
    bricks(s, 0, 0, s.w, s.h, br, seed=10, length=5)
    s.rect(0, s.h - 14, s.w, 14, 'c2')
    slit(s, 3, 14, 24, 'white')
    m.box(TX0, TX1, TY0, TY1, 0, TH, front=f, side=s, top='c3')
    cornice(m, TX0, TX1, TY0, TY1, TH - 1, cr, out=2, h=3)
    # belfry: four white posts, a bronze bell, a pointed green roof and a weathervane
    cx, cy, bz = (TX0 + TX1) / 2, (TY0 + TY1) / 2, TH + 2
    m.box(cx - 10, cx + 10, cy - 9, cy + 9, bz, bz + 4, front='white', side='s5', top='c1', solid=False, ground=False)
    for dy in (7, -8):
        for dx in (-9.5, 7):
            m.box(cx + dx, cx + dx + 2.5, cy + dy, cy + dy + 2.5, bz + 4, bz + 20, front='white', side='s4', top=False, solid=False, ground=False)
        if dy > 0:
            continue
        def arch(q):
            q.rect(0, 0, q.w, 6, 'white'); q.hline(0, 0, q.w, 's5')
            for a in range(5, q.w - 5):
                t_ = abs(a - q.w / 2 + .5) / (q.w / 2 - 5)
                q.vline(a, 6 - int(4 * math.sqrt(max(0, 1 - t_ * t_))) , 8, None)
        sheet(m, cx - 10, bz + 16, cy + dy - .1, 20, 4, arch)
    rail_front(m, cx - 8, cx + 8, cy - 8.4, bz + 4, h=3, c='white', top='white', pitch=4, solid=False, posts=False)
    m.box(cx - 8, cx + 8, cy - .7, cy + .7, bz + 15, bz + 16.3, front='w1', solid=False, ground=False)
    bf = Face(28, 18, 'y1')
    bf.vline(6, 0, 18, 'y3'); bf.vline(7, 0, 18, 'y2'); bf.vline(8, 0, 18, 'y2'); bf.rect(20, 0, 8, 18, 'y0'); bf.hline(0, 14, 28, 'y0')
    m.dome(cx, cy, 4.2, bz + 8.6, 6.2, bf, cast=False)
    m.cylinder(cx, cy, 5, bz + 7, bz + 8.6, 'y0', top='y1', solid=False, ground=False, cast=False)
    m.dome(cx, cy, 1.2, bz + 6.6, 1.4, 'ink2', half=False, cast=False)
    m.light(cx, cy - 4, bz + 14, 16, 'warm', .9)
    pyramid(m, cx - 10, cx + 10, cy - 9, cy + 9, bz + 20, bz + 38, 't1', kind='seam', over=2.5)
    m.box(cx - .5, cx + .5, cy - .5, cy + .5, bz + 36, bz + 46, front='ink2', solid=False, ground=False)
    def vane(q):
        q.rect(1, 6, 20, 1, 'y1'); q.rect(0, 4, 3, 5, 'y1'); q.rect(20, 5, 2, 3, 'y2'); q.rect(22, 6, 1, 1, 'y2')
        q.map(6, 0, ('#....##', '##.####', '.#####.', '..###..'), {'#': 'y2'})
    sheet(m, cx - 6, bz + 41, cy - .8, 12, 5, vane)
    doorway(m, cx, 4, TY0, 16, 20)
    steps(m, cx - 13, cx + 13, TY0, n=2, rise=2, run=5, c=cr)
    lantern(m, cx - 12.5, 24, TY0, r=20)
    lantern(m, cx + 12.5, 24, TY0, r=20)
    # ---- on the roof: a ventilator, a chimney, and what the children have lost up there
    m.box(66, 80, ym - 5, ym + 5, H + R - 4, H + R + 5, front=louvres(14, 9), side='s4', top=False, solid=False, ground=False)
    pyramid(m, 66, 80, ym - 5, ym + 5, H + R + 5, H + R + 11, 't1', kind='seam', over=2)
    chimney(m, 92, ym + 2, H + R - 10, H + R + 14, 8, 8, br, pots=2, smoke=True)
    rz = lambda y: H + R * (y - Y0 + 2) / (ym - Y0 + 2)  # noqa: E731
    bl = Face(24, 16, 'r3'); bl.rect(0, 0, 8, 16, 'y2'); bl.rect(16, 0, 8, 16, 'u3')
    m.dome(56, 17, 3, rz(17) + 2.6, 3, bl, half=False)
    m.boxes.append((54, 58, 15, 19, rz(17), rz(17) + 5))
    def plane(q):
        q.map(0, 0, ('..........#.', '.......###..', '....######..', '.#########..', '...####o##..', '......oo##..', '.......o#...'), {'#': 'white', 'o': 's3'})
    sheet(m, 86, rz(26), 26, 6, 4, plane)
    # ---- the yard: a bike rack, a slide, a flag
    def rack(q):
        for a in range(0, q.w, 12):
            q.frame(a, 0, 9, q.h + 4, 's4'); q.frame(a + 1, 1, 7, q.h + 4, 's2')
    sheet(m, 40, .8, 6.5, 24, 9, rack)
    sheet(m, 38, .8, 4.6, 20, 12, lambda q: bike(q, 0, 0, 'u2'))
    sheet(m, 46, .8, 3, 20, 12, lambda q: bike(q, 0, 0, 'r3'))
    m.solid.append((38, 66, 2, 8, 0)); m.boxes.append((40, 64, 4, 5, 0, 9))
    # slide: ladder and tower at the right, chute running down to the left
    for x in (97, 105):
        for y in (0, 7):
            m.box(x, x + 1.5, y, y + 1.5, 0, 26, front='y2', side='y0', top='y3', solid=False, ground=False)
    m.box(97, 106.5, 0, 8.5, 14, 15.5, front='r2', side='r1', top='w3', solid=False, ground=False)
    pyramid(m, 97, 106.5, 0, 8.5, 26, 33, 'r2', kind='seam', over=1.5)
    for z in (4, 8, 12, 18.5):
        m.box(98, 105, .2, 1.2, z, z + 1, front='y1', solid=False, ground=False, cast=False)
    m.poly([(76, 1, 2), (97, 1, 15), (97, 7, 15), (76, 7, 2)], 'u3', (-13, 0, 21))
    m.poly([(76, 1, 1), (97, 1, 14), (97, 1, 17.5), (76, 1, 4.5)], 'u2', (0, -1, 0))
    m.poly([(76, 7, 2), (97, 7, 15), (97, 7, 17.5), (76, 7, 4.5)], 'u4', (0, -1, 0))
    m.box(72, 76, 1, 7, 1, 2, front='u2', side='u1', top='u3', solid=False, ground=False)
    for i in range(5):
        m.cast(76 + i * 4.2, 80 + i * 4.2, 1, 7, 1.5 + i * 2.6, 3.4 + i * 2.6)
    m.solid.append((72, 107, 0, 8, 0))
    flagpole(m, 110, 4, 0, 62, 'u1', 'y2')
    m.box(108, 112, 2, 6, 0, 3, front='c3', side='c2', top='c4', solid=True, ground=False)
    return lean(m)


# ------------------------------------------------------------------------------------ energy
def lattice(f, x, y, w, h, c='s4', step=None):
    """A braced steel mast painted on a cut-out: legs three pixels thick so they keep a lit core."""
    step = step or w
    for a in range(y, y + h, step):
        b = min(y + h - 1, a + step)
        line(f, x + 1, a, x + w - 3, b, 's2', 2); line(f, x + w - 3, a, x + 1, b, 's3', 2)
        f.rect(x, a, w, 2, c)
    f.rect(x, y, 3, h, 's5'); f.vline(x + 2, y, h, 's2'); f.rect(x + w - 3, y, 3, h, c); f.vline(x + w - 1, y, h, 's1')


def lattice_h(f, x, y, w, h, c='s4'):
    for a in range(x, x + w, h):
        line(f, a, y + 1, a + h, y + h - 3, 's2', 2); line(f, a, y + h - 3, a + h, y + 1, 's3', 2)
    f.rect(x, y, w, 3, c); f.hline(x, y, w, 's5'); f.rect(x, y + h - 3, w, 3, c); f.hline(x, y + h - 1, w, 's1')


def insulator(m, x, y, z, h=9, r=1.5, c='r1', n=4):
    """A stack of glazed discs."""
    f = Face(8, h * S, dk(c, .35))
    for q in range(0, f.h, max(3, f.h // n)):
        f.rect(0, q, 8, 2, c); f.hline(1, q, 3, lt(c, .45))
    m.cylinder(x, y, r, z, z + h, f, top='s4', solid=False, ground=False, cast=False)
    m.cylinder(x, y, r * .6, z + h, z + h + 1.2, 's4', top='s5', solid=False, ground=False, cast=False)


def warn(f, x, y, big=False):
    """The yellow triangle with its bolt."""
    n = 11 if big else 8
    for q in range(n):
        f.hline(x + n - 1 - q, y + q, 2 * q + 1, 'y2')
    f.hline(x, y + n - 1, 2 * n - 1, 'y0')
    c = x + n - 1
    for a, b in ((1, .3), (0, .45), (-1, .6), (1, .6), (0, .72), (-1, .84)):
        f.set(int(c + a), int(y + n * b), 'ink')


def transformer(m, x, y, w=22, d=18, h=18, seed=0):
    """A big oil-filled transformer: ribbed coolers, a conservator drum on top, three bushings, a gauge and a warning."""
    g = 'g1'
    m.box(x - 2, x + w + 2, y - 3, y + d + 1, 0, 3, front='s4', side='s3', top='s5', solid=True, ground=False)
    f = front_face(w, h, g)
    f.hline(0, 0, f.w, 'g3'); f.rect(0, f.h - 3, f.w, 3, dk(g, .3))
    for a, b in ((0, 13), (f.w - 13, f.w)):
        for q in range(a, b):
            f.vline(q, 4, f.h - 9, (lt(g, .28), g, dk(g, .45))[(q - a) % 3])
    f.rect(15, 6, f.w - 30, 18, lt(g, .1)); f.frame(15, 6, f.w - 30, 18, dk(g, .3))
    warn(f, f.w // 2 - 7, 9)
    f.rect(f.w // 2 - 5, 26, 10, 5, 'white'); f.hline(f.w // 2 - 4, 28, 8, 'r2')
    s = side_face(d, h, g)
    for q in range(1, s.w - 1):
        s.vline(q, 4, s.h - 9, (lt(g, .28), g, dk(g, .45))[q % 3])
    m.box(x, x + w, y, y + d, 3, 3 + h, front=f, side=s, top='g2', solid=False)
    m.box(x - .7, x + w + .7, y - .7, y + d, 2 + h, 3.6 + h, front='g3', side='g1', top='g2', solid=False, ground=False)
    # conservator: a drum lying across the back
    z = 4 + h
    m.box(x + 3, x + w - 3, y + d - 7, y + d - 1, z + 4, z + 9, front=mix('g2', 'g3', .4), side='g1', top='g3', solid=False, ground=False)
    for a in (x + 5, x + w - 7):
        m.box(a, a + 2, y + d - 5, y + d - 3, z, z + 4, front='g0', solid=False, ground=False, cast=False)
    for i in range(3):
        insulator(m, x + w * (i + .5) / 3, y + 5, z, 9, 1.7, 'w2')


def mesh(w, h, px=None, posts=24, c='s3'):
    """Chain link on steel posts: see-through."""
    f = Face(px or w * S, h * S)
    for yy in range(3, f.h):
        for xx in range(f.w):
            if (xx + yy) % 6 == 0 or (xx - yy) % 6 == 0:
                f.set(xx, yy, c)
    f.rect(0, 0, f.w, 3, 's5'); f.hline(0, 2, f.w, 's2'); f.rect(0, f.h - 2, f.w, 2, 's2')
    for a in list(range(0, f.w - 4, posts)) + [f.w - 3]:
        f.rect(a, 0, 3, f.h, 's5'); f.vline(a + 2, 0, f.h, 's2')
    return f


def drum(m, x, y, r=6, w=7, c='w3', wire='ink2'):
    """A cable drum standing on its rims, its flange to the street."""
    f = Face(4 * r, 4 * r)
    f.ellipse(2 * r, 2 * r, 2 * r, 2 * r, dk(c, .3)); f.ellipse(2 * r, 2 * r, 2 * r - 1.2, 2 * r - 1.2, c)
    for q in range(1, 4 * r, 5):
        for k in range(4 * r):
            if f.get(q, k)[3]:
                f.set(q, k, dk(c, .22))
    f.ellipse(2 * r, 2 * r, r * .8, r * .8, lt(c, .2)); f.ellipse(2 * r, 2 * r, 1.8, 1.8, 'ink')
    b = Face(4 * r, 4 * r)
    b.ellipse(2 * r, 2 * r, 2 * r, 2 * r, dk(c, .35))
    k_ = Face(4 * r, 4 * r)
    k_.ellipse(2 * r, 2 * r, 2 * r - 3, 2 * r - 3, wire)
    for i in range(1, 6):
        m.front(x - r, 0, y + w * i / 6, k_ if i % 2 else _tint(k_, .25))
    m.front(x - r, 0, y + w, b)
    m.front(x - r, 0, y, f)
    m.boxes.append((x - r * .8, x + r * .8, y, y + w, 0, r * 1.8))
    m.solid.append((x - r + 1, x + r - 1, y - 1, y + w, 0))


def _tint(f, t):
    g = Face(f.w, f.h)
    for a in range(f.w):
        for b in range(f.h):
            p = f.get(a, b)
            if p[3]:
                g.set(a, b, lt(p[:3], t))
    return g


def substation():
    """Tamarack Valley Co-op: a green timber control house with a porch, beside its own fenced yard where the lines come
    down through a lattice gantry and rows of insulators into two green transformers."""
    m = Model('park_substation')
    # ---- the yard: ballast, a concrete kerb, and a fence you can't get through
    YX, YF, YB = 56, 0, 58
    t = top_face(YX, YB - YF, 'c1')
    q_ = Rng(5)
    for _ in range(900):
        t.hline(q_.int(0, t.w - 2), q_.int(0, t.h - 1), 2, ('c2', 's3', 'c0', 's4')[q_.int(0, 3)])
    m.box(0, YX, YF, YB, 0, 2, front='c3', side='c2', top=t, solid=False, ground=False, cast=False)
    m.solid.append((0, YX, YF, YB, 0))
    transformer(m, 5, 16, w=21, seed=1)
    transformer(m, 32, 16, w=21, seed=2)
    # gantry: two lattice masts and a lattice beam, strings hanging from it
    GY, GH = 44, 88
    for x in (2, 45):
        m.box(x - 1, x + 10, GY - 2, GY + 5, 2, 4, front='s4', side='s3', top='s5', solid=False, ground=False)
        m.side(x + 9, GY, GY + 3, 4, GH, 's2')
        sheet(m, x, 4, GY, 9, GH - 4, lambda q: lattice(q, 0, 0, q.w, q.h, 's4', 16))
        m.boxes.append((x + 2, x + 7, GY, GY + 3, 2, GH)); m.shadows.append((x, x + 9, GY - 1, GY + 5, 0, GH))
        m.box(x + 4, x + 5.5, GY + 1, GY + 2.5, GH, GH + 11, front='s5', side='s3', solid=False, ground=False)
    sheet(m, 0, GH - 11, GY - 1, 58, 8, lambda q: lattice_h(q, 0, 0, q.w, q.h))
    m.boxes.append((0, 58, GY - 1, GY + 3, GH - 10, GH - 4))
    m.shadows.append((0, 58, GY - 1, GY + 3, GH - 11, GH - 3))
    m.top(0, 58, GY - 1, GY + 3, GH - 3, 's5')
    m.side(58, GY - 1, GY + 3, GH - 11, GH - 3, 's3')
    sx = (15.5, 28, 40.5)
    for x in sx:
        m.box(x - .4, x + .4, GY - 3, GY - 2.2, GH - 14, GH - 11, front='ink2', solid=False, ground=False, cast=False)
        insulator(m, x, GY - 2.5, GH - 29, 14, 2, 'w3', n=6)
        m.box(x - 1.5, x + 1.5, GY - 3.2, GY - 2, GH - 31, GH - 29, front='s5', side='s3', solid=False, ground=False, cast=False)
    # busbar under the strings, then droppers to the bushings: a cut-out leaning back from one to the other
    zb, yb = 32, 21
    ends = [5 + 21 * (i + .5) / 3 for i in range(3)] + [32 + 21 * (i + .5) / 3 for i in range(3)]
    ht = GH - 31 - zb
    f = Face(58 * S, m.slope_px(GY - 3 - yb, ht))
    for i, e in enumerate(ends):
        x0 = sx[i % 3]
        n = f.h * 2
        for k in range(n + 1):
            u = k / n
            xx = x0 + (e - x0) * (u ** 1.7)
            f.rect(int(xx * S), int(u * (f.h - 1)), 2, 1, 'ink2')
    m.quad((0, yb, zb), (58, 0, 0), (0, GY - 3 - yb, ht), f, (0, -1, .3))
    # ---- the control house
    HX0, HX1, HY0, HY1, H = 58, 108, 8, 56, 46
    gr = mix('g1', 'g2', .25)
    f = front_face(HX1 - HX0, H)
    boards(f, 0, 0, f.w, f.h, gr, pitch=6, seed=3)
    f.rect(0, f.h - 8, f.w, 8, 's3'); ashlar(f, 0, f.h - 8, f.w, 8, 's3', bh=4, bw=14, seed=2)
    for a in (0, f.w - 5):
        f.rect(a, 0, 5, f.h - 8, 'c4'); f.vline(a + 4, 0, f.h - 8, 'c2')
    door(f, 16, 36, 26, 48, 'w3', glassy=True, frame='c4', knob='y2')
    window(f, 56, 40, 34, 28, 'c4', cols=3, rows=2, sill='c4', box='w3', curtain='r3', seed=3)
    s = side_face(HY1 - HY0, H)
    boards(s, 0, 0, s.w, s.h, gr, pitch=6, seed=4)
    s.rect(0, s.h - 8, s.w, 8, 's3'); s.vline(0, 0, s.h - 8, 'c4'); s.vline(1, 0, s.h - 8, 'c3')
    for q in (6, 17):
        slit(s, q, 38, 30, 'c4', rows=2, on=q == 6)
    m.box(HX0, HX1, HY0, HY1, 0, H, front=f, side=s, top=False)
    g = front_face(HX1 - HX0, 22)
    boards(g, 0, 0, g.w, g.h, mix(gr, 'g3', .18), pitch=6, vertical=True, seed=6)
    g.ellipse(50, 25, 13, 13, 'w2'); g.ellipse(50, 25, 12, 12, 'y2'); g.ellipse(50, 25, 10, 10, 'c4')
    for q in range(7):                                         # the co-op's larch, with a bolt for a trunk
        g.hline(50 - (q % 3 + q // 2 + 1), 17 + q, 2 * (q % 3 + q // 2 + 1), 'g1' if q % 3 else 'g2')
    for a, b in ((50, 27), (49, 28), (48, 29), (49, 30), (50, 30), (51, 30), (50, 31), (49, 32), (48, 33), (48, 34)):
        g.rect(a, b - 3, 2, 1, 'y0')
    gable_roof(m, HX0, HX1, 0, HY1, H, 22, mix('r1', 'w2', .35), over=3.5, kind='seam', wall=g, wallside='c4', seed=5)
    sign(m, 'TAMARACK', (HX0 + HX1) / 2, 35, -3.6, face='c4', ink='g0', rim='g1', pad=5)
    doorway(m, HX0 + 14.5, 4, HY0, 13, 24)
    slab(m, 58, 92, -14, 2, 'c3')
    # porch: a timber deck under the deep gable, posts, a rail, and what lives on it
    dk_ = top_face(50, 8, 'w3')
    for q in range(0, dk_.h, 2):
        dk_.hline(0, q, dk_.w, 'w2')
    m.box(HX0, HX1, 0, HY0, 0, 4, front='w2', side='w1', top=dk_, solid=False, ground=False)
    m.solid.append((HX0, HX1, 0, HY0 + 6, 0))
    m.walkable([(HX0 + 4, 0, 4), (HX0 + 27, 0, 4), (HX0 + 27, HY0, 4), (HX0 + 4, HY0, 4)])
    m.box(HX0, HX1, 0, 3, H - 4, H, front='c4', side='c3', top=False, solid=False, ground=False)
    for x in (HX0 + 2, HX0 + 29, HX1 - 2):
        m.box(x - 1.3, x + 1.3, 1, 3.6, 4, H - 3, front='c4', side='c2', top=False, solid=True, ground=False)
    steps(m, HX0 + 3.5, HX0 + 27, 0, n=2, rise=2, run=5, c='w4')
    rail_front(m, HX0 + 30, HX1 - 3, 1.6, 4, h=8, c='c4', top='white', pitch=5, posts=False)
    lantern(m, HX0 + 4.8, 24, HY0, r=22)
    lantern(m, HX0 + 25.5, 24, HY0, r=22)
    m.light(HX0 + 38, 3, 32, 20, 'warm', .6)
    chimney(m, 92, 40, H + 4, H + 28, 8, 8, 's2', pots=1, smoke=True)
    # service line: from the beam to a bracket on the gable
    rx = (HX0 + HX1) / 2
    m.box(rx - .7, rx + .7, 44, 45.4, H + 20, H + 34, front='s4', side='s2', top='s5', solid=False, ground=False)
    m.box(rx - 4, rx + 4, 44, 45, H + 31, H + 32.2, front='s3', solid=False, ground=False, cast=False)
    for x in (rx - 3.4, rx + 3.4):
        insulator(m, x, 44.5, H + 32, 3, 1, 'w3', n=2)
    def service(q):
        sag(q, 0, 8, 44, 2, 9, 'ink2'); sag(q, 0, 14, 58, 2, 9, 'ink2')
    sheet(m, 57, H + 35 - 11, 44.2, 30, 12, service)
    m.fx.append(dict(type='blink', at=m.proj(6.7, GY + 2, GH + 12)))
    m.fx.append(dict(type='blink', at=m.proj(49.7, GY + 2, GH + 12)))
    # a floodlight on the near mast throws a pool over the yard
    fl = front_face(5, 4, 's1'); fl.rect(1, 2, 8, 5, 'y3'); fl.glow(1, 2, 8, 5, 'lamp')
    m.box(47, 52, GY - 5, GY, 52, 56, front=fl, side='s1', top='s3', solid=False, ground=False)
    m.light(29, 6, 34, 46, 'lamp', 1.5)
    # ---- the fence
    y = YF
    f = mesh(YX, 15)
    gx = 35
    f.rect(gx, 3, 42, 25, 'c4'); f.frame(gx, 3, 42, 25, 'r2'); f.rect(gx + 1, 4, 40, 8, 'r2')
    small_text(f, 'DANGER', gx + 4, 5, 'white')
    warn(f, gx + 4, 15); f.hline(gx + 23, 16, 14, 's2'); f.hline(gx + 23, 19, 11, 's2'); f.hline(gx + 23, 22, 13, 's2')
    m.front(0, 2, y + .5, f)
    m.side(YX, YF + .5, YB, 2, 17, mesh(0, 15, px=29, posts=9))
    m.front(0, 2, YB, mesh(YX, 15))
    m.side(.5, YF + .5, YB, 2, 17, mesh(0, 15, px=29, posts=9))
    # yard lamp on a pole, and spares: a crate of insulators and a wire drum outside the porch
    drum(m, 97, -5, 6, 7, 'w3', 'y0')
    return lean(m)


def kestrel(f, cx, cy, k=1.0, c='y1', lo='y0', hi='y2'):
    """A hovering kestrel, wings spread and tail fanned."""
    n = int(23 * k)
    for x in range(n):
        u = x / n
        top = -9.5 * k * math.sin(u * math.pi * .72) + 3 * k * u * u
        bot = top + (8.5 - 6.2 * u) * k + (x % 4) * .7 * (u > .25)
        for sgn in (-1, 1):
            a = int(round(cx + sgn * x)) - (1 if sgn < 0 else 0)
            for y in range(int(cy + top), int(cy + bot) + 1):
                v = (y - cy - top) / max(1, bot - top)
                f.set(a, y, hi if v < .25 else c if v < .6 else lo if (x // 2) % 2 or v < .8 else 'w1')
    for y in range(int(16 * k)):                       # tail
        w = 1.5 * k + y * .28 * k
        for a in range(int(-w), int(w) + 1):
            f.set(int(cx + a), int(cy + 3 * k + y), 'w1' if y > 13 * k else lo if a % 2 else c)
    f.ellipse(cx, cy + 1 * k, 3.4 * k, 6 * k, 'c4')
    for q in range(3):                                 # barred breast
        f.hline(int(cx - 2 + q % 2), int(cy + q * 2 * k), 3, 'w3')
    hy = cy - 7 * k                                    # slate head turned to the left, hooked beak
    f.ellipse(cx, hy, 3.2 * k, 3 * k, 'u1'); f.ellipse(cx - .4 * k, hy - .6 * k, 2.4 * k, 2 * k, 'u2')
    f.rect(int(cx - 4.4 * k), int(hy), int(2 * k), 2, 'y3'); f.set(int(cx - 4.4 * k), int(hy) + 2, 'y1')
    f.rect(int(cx - 2 * k), int(hy - 1), 2, 2, 'ink'); f.set(int(cx - 2 * k), int(hy - 1), 'white')


def bucket_truck(m, x, y0, y1, w=21):
    """A line crew's truck, nose to the street: white cab with an amber band, lockers behind, boom and bucket on top."""
    yc = y0 + 13                                         # back of the cab
    # wheels and chassis
    for a in (x + .5, x + w - 5.5):
        for yy in (y0 + 3, y1 - 9):
            m.box(a, a + 5, yy, yy + 7, 0, 6, front='ink', side='ink2', top=False, solid=False, ground=False)
    # body with lockers
    s = side_face(y1 - yc - 1, 15, 'white')
    s.rect(0, 11, s.w, 5, 'y1')
    for q in range(2, s.w - 3, 5):
        s.frame(q, 2, 4, 8, 's3'); s.frame(q, 17, 4, 10, 's3')
    m.box(x, x + w, yc + 1, y1, 4, 19, front='s4', side=s, top='s3', solid=False, ground=False)
    # cab
    f = front_face(w, 20, 'white')
    f.rect(0, 0, f.w, 3, 's5')
    f.rect(3, 4, f.w - 6, 14, 'ink2'); glass(f, 4, 5, f.w - 8, 12, 'sky', seed=3); f.vline(f.w // 2, 5, 12, 'ink2')
    f.rect(0, 20, f.w, 6, 'y1'); f.hline(0, 20, f.w, 'y2'); f.hline(0, 25, f.w, 'y0')
    f.rect(12, 27, f.w - 24, 7, 's0')
    for q in range(28, 34, 2):
        f.hline(13, q, f.w - 26, 's2')
    for a in (3, f.w - 10):
        f.rect(a, 27, 7, 6, 's3'); f.rect(a + 1, 28, 5, 4, 'y3'); f.glow(a + 1, 28, 5, 4, 'lamp')
    f.rect(0, 35, f.w, 5, 's1'); f.hline(0, 35, f.w, 's3'); f.rect(f.w // 2 - 6, 36, 12, 3, 'y2')
    s = side_face(13, 20, 'white')
    s.rect(1, 4, 5, 13, 'u1'); s.rect(1, 13, 5, 4, 'u2'); s.rect(0, 20, s.w, 6, 'y1')
    m.box(x, x + w, y0, yc, 3, 23, front=f, side=s, top='s5', solid=False, ground=False)
    for a in (x - 2.2, x + w + .4):                      # mirrors
        m.box(a, a + 1.8, y0 + 1, y0 + 2, 13, 18, front='ink2', side='ink', solid=False, ground=False, cast=False)
    for a in (x + 1.5, x + w - 5.5):
        b = Face(8, 5, 'y1'); b.hline(0, 0, 8, 'y3'); b.glow(0, 0, 8, 5, 'warm')
        m.box(a, a + 4, y0 + 4, y0 + 7, 23, 25.5, front=b, side='y0', top='y2', solid=False, ground=False, cast=False)
    # boom: turret, arm, knuckle, bucket
    cx = x + w / 2
    m.cylinder(cx, y1 - 8, 4, 19, 25, 's2', top='s3', solid=False, ground=False)
    m.box(cx - 2, cx + 2, y0 + 7, y1 - 4, 26, 30, front='y1', side='y0', top='y2', solid=False, ground=False)
    b = front_face(10, 11, 'white'); b.rect(0, 0, 20, 3, 's4'); b.rect(0, 9, 20, 6, 'y1')
    for q in range(-4, 20, 6):
        line(b, q, 14, q + 5, 9, 'ink2', 2)
    m.box(cx - 5, cx + 5, y0 + 1, y0 + 8, 25, 36, front=b, side='s4', top='ink2', solid=False, ground=False)
    m.solid.append((x, x + w, y0, y1, 0)); m.shadows.append((x, x + w, y0, y1, 0, 23))
    m.boxes.append((x, x + w, y0 + 1, y1, 2, 4))
    m.fx.append(dict(type='blink', at=m.proj(x + 3.5, y0 + 4, 26)))


def solar():
    """Kestrel Ridge Power's depot: a tall bay with the line crew's bucket truck nosing out under a hovering bronze
    kestrel, and a low office under one great tilted roof of solar panels. Battery cabinets, cable drums, a mast."""
    m = Model('park_solar')
    pn = 's4'
    slab(m, 4, 72, -18, 10, 's3')
    # ---- the truck bay
    BW, BY0, BY1, BH = 31, 5, 60, 55
    f = front_face(BW, BH)
    panels(f, 0, 0, f.w, f.h, 's2', pw=31, ph=22)
    f.rect(0, 0, f.w, 3, 's1')
    f.rect(3, 26, f.w - 6, f.h - 26, 'y1')
    for q in range(26, f.h, 10):                          # hazard jambs
        for a in (3, f.w - 7):
            f.rect(a, q, 4, 5, 'ink2')
    f.rect(3, 26, f.w - 6, 4, 'y2')
    ox, oy, ow = 7, 30, f.w - 14
    f.rect(ox, oy, ow, f.h - oy, None)
    s = side_face(BY1 - BY0, BH, 's2')
    m.box(0, BW, BY0, BY1, 0, BH, front=f, side=s, top=False, solid=False, ground=True)
    m.boxes.pop()
    for b in ((0, BW, BY0, BY1, BH - 14, BH - 4), (0, 3, BY0, BY1, 0, BH), (BW - 3, BW, BY0, BY1, 0, BH), (0, BW, BY1 - 2, BY1, 0, BH)):
        m.boxes.append(b)
    m.solid.append((0, BW, BY0, BY1, 0))
    # inside: a lit back wall with a rack, and a door rolled most of the way up
    bk = front_face(BW, 44, 's1')
    panels(bk, 0, 0, bk.w, bk.h, 's1', pw=20, ph=22)
    for sh in (30, 48, 66):
        bk.hline(6, sh, bk.w - 12, 'y0')
        for q in range(7, bk.w - 10, 8):
            c = ('y1', 's4', 'r2', 'u2', 'w3')[(q + sh) % 5]
            bk.rect(q, sh - 7, 6, 7, c); bk.hline(q, sh - 7, 6, lt(c, .3))
    bk.glow(0, 0, bk.w, bk.h, 'warm', .62)
    m.front(0, 0, 40, bk)
    m.top(0, BW, BY0, 40, .5, 's1')
    m.quad((3, BY0, 0), (0, 35, 0), (0, 0, 42), 's2', (1, 0, 0))
    rd = front_face(BW - 7, 5)
    for q in range(0, 10, 3):
        rd.rect(0, q, rd.w, 3, 's5'); rd.hline(0, q + 2, rd.w, 's2')
    m.front(3.5, BH - 20, BY0 + 1.5, rd)
    # its roof
    t = top_face(BW - 4, BY1 - BY0 - 4, 's1')
    m.top(2, BW - 2, BY0 + 2, BY1 - 2, BH - 3, t)
    m.quad((2, BY1 - 2, BH - 3), (BW - 4, 0, 0), (0, 0, 3), 's3', (0, -1, 0))
    m.quad((2, BY0 + 2, BH - 3), (0, BY1 - BY0 - 4, 0), (0, 0, 3), 's3', (1, 0, 0))
    for a0, a1, b0, b1 in ((0, BW, BY0, BY0 + 2), (0, BW, BY1 - 2, BY1), (0, 2, BY0, BY1), (BW - 2, BW, BY0, BY1)):
        m.top(a0, a1, b0, b1, BH, 'y1')
    hvac(m, 4, 38, BH - 3, 12, 12, 6)
    vent(m, 21, 30, BH - 3, 6)
    # the mast: lattice, two dishes, a beacon
    sheet(m, 20, BH - 3, 50, 7, 38, lambda q: lattice(q, 0, 0, q.w, q.h, 's4', 13))
    m.side(27, 50, 52, BH - 3, BH + 35, 's2')
    m.boxes.append((21, 26, 50, 53, BH, BH + 35)); m.shadows.append((20, 27, 48, 54, BH, BH + 35))
    m.box(23, 24, 50, 51, BH + 35, BH + 40, front='s5', side='s3', solid=False, ground=False)
    for x, z in ((19, 22), (28.5, 14)):
        ds = Face(14, 14); ds.ellipse(7, 7, 7, 7, 's3'); ds.ellipse(6.5, 6.5, 6, 6, 'white'); ds.ellipse(7.5, 7.5, 3.5, 3.5, 's5'); ds.rect(6, 6, 2, 2, 'y1')
        m.front(x - 3.5, BH + z, 48.5, ds)
    m.fx.append(dict(type='blink', at=m.proj(23.5, 50, BH + 40)))
    sheet(m, -1, BH - 2, BY0 + 6, 33, 23, lambda q: kestrel(q, 33, 17, 1.35), cast=True)
    for a in (12.5, 17.5):
        m.box(a, a + 1, BY0 + 6.5, BY0 + 7.5, BH - 3, BH + 5, front='s1', solid=False, ground=False, cast=False)
    m.light(15, 22, 34, 40, 'warm', 1.3)
    bucket_truck(m, 5, -17, 24)
    # ---- the office under the solar roof
    X0, X1, Y0, Y1, H, R = BW, 106, 10, 60, 46, 25
    f = front_face(X1 - X0, H)
    panels(f, 0, 0, f.w, f.h, pn, pw=38, ph=23)
    f.rect(0, 0, f.w, 22, 'u0'); f.rect(0, f.h - 8, f.w, 8, 's1')
    curtain_wall(f, 6, 30, 50, 54, 's1', cw=25, ch=27, seed=3, on=1)
    door(f, 16, 38, 30, 48, 's1', glassy=True, frame='y1', knob='y2')
    curtain_wall(f, 66, 34, 40, 30, 's1', cw=20, ch=30, seed=5, on=1)
    s = side_face(Y1 - Y0, H)
    panels(s, 0, 0, s.w, s.h, pn, pw=13, ph=23)
    s.rect(0, 0, s.w, 5, 'u0'); s.rect(0, s.h - 8, s.w, 8, 's1')
    for q in (4, 12, 19):
        slit(s, q, 26, 26, 's1', rows=1, on=q != 12)
    m.box(X0, X1, Y0, Y1, 0, H, front=f, side=s, top=False)
    m.poly([(X1, Y0, H), (X1, Y1, H), (X1, Y1, H + R)], 's4', (1, 0, 0))
    rf = Face((X1 - X0 + 2) * S, m.slope_px(Y1 - Y0 + 3, R + 1.5), 's3')
    cw_, ch_ = 25, 25
    for j in range((rf.h - 6) // ch_):
        for i in range((rf.w - 4) // cw_):
            a, b = 3 + i * cw_, rf.h - 4 - (j + 1) * ch_
            rf.rect(a, b, cw_ - 2, ch_ - 2, 'u1'); rf.frame(a, b, cw_ - 2, ch_ - 2, 's5')
            rf.rect(a + 1, b + 1, cw_ - 4, 6, mix('u1', 'u2', .35))
            for q in range(a + 6, a + cw_ - 3, 5):
                rf.vline(q, b + 1, ch_ - 4, 'u0')
            for q in range(b + 6, b + ch_ - 3, 5):
                rf.hline(a + 1, q, cw_ - 4, 'u0')
    for y in range(rf.h):                                    # one long glint across the whole array
        for x in range(rf.w):
            d = (x + (rf.h - y) * .8 - 60) % 400
            p = rf.get(x, y)[:3]
            if p[2] > p[0] + 30 and (0 < d < 16 or 20 < d < 24):
                rf.set(x, y, mix(p, 'u4', .45))
    # the metal roof itself, and the panels a hand above it: they stand steeply enough to shed their snow
    under = Face(rf.w, rf.h)
    seam(under, 's3', pitch=12)
    under.hline(0, 0, under.w, 's5')
    m.roof_front(X0, X1 + 2, Y0 - 3, Y1, H - 1.5, H + R, under)
    for y in range(rf.h):
        for x in range(rf.w):
            if rf.get(x, y)[:3] == RGB['s3']:
                rf.set(x, y, None)
    m.quad((X0, Y0 - 3, H - .7), (X1 + 2 - X0, 0, 0), (0, Y1 - Y0 + 3, R + 1.5), rf, (0, -1, .4))
    m.front(X0, H - 3, Y0 - 3, 'y1', w=X1 - X0 + 2, h=1.6)
    m.poly([(X1 + 2, Y0 - 3, H - 3), (X1 + 2, Y1, H + R - 1.5), (X1 + 2, Y1, H + R), (X1 + 2, Y0 - 3, H - 1.5)], 'y1', (1, 0, 0))
    sign(m, 'KESTREL RIDGE', (X0 + X1) / 2, 33.5, Y0 - .5, face='u0', ink='white', rim='y1', pad=5)
    doorway(m, X0 + 15.5, 0, Y0, 15, 24)
    canopy(m, X0 + 5, X0 + 27, 3, Y0, 28.5, 2.5, 'u0', 'y1', glow='lamp')
    m.light(X0 + 15.5, 3, 26, 26, 'lamp', .9)
    # battery cabinets on a plinth, each with its state-of-charge lights
    m.box(80, X1 + 1, -1, Y0, 0, 2, front='s3', side='s2', top='s4', solid=True, ground=False)
    for i in range(3):
        a = 81 + i * 8.6
        f = front_face(8, 22, 'white')
        f.hline(0, 0, f.w, 's5'); f.vline(f.w - 1, 0, f.h, 's3'); f.frame(1, 3, f.w - 3, f.h - 6, 's4')
        for q in range(26, 38, 2):
            f.hline(3, q, f.w - 7, 's2')
        f.rect(3, 6, f.w - 7, 12, 'u0')
        for q in range(4):
            on = q < (4, 3, 4)[i]
            f.rect(4, 15 - q * 3, f.w - 9, 2, 'g4' if on else 's1')
            if on:
                f.glow(4, 15 - q * 3, f.w - 9, 2, 'green')
        if i == 1:
            f.map(5, 20, ('..#', '.#.', '###', '.#.', '#..'), {'#': 'y0'})
        m.box(a, a + 8, 1, 8, 2, 24, front=f, side='s4', top='s5', solid=False, ground=True)
        m.box(a + 2, a + 6, 3, 6, 24, 25.5, front='s3', side='s2', top='s1', solid=False, ground=False, cast=False)
    m.light(94, -4, 18, 14, 'green', .5)
    # cable drums and cones
    drum(m, 71, -3, 7, 8, 'w3', 'ink2')
    drum(m, 82, -11, 5, 6, 'w4', 'y0')
    for x, y in ((35, -13),):
        m.box(x - 2.5, x + 2.5, y - 2.5, y + 2.5, .8, 2, front='y0', side='w1', top='y1', solid=True, ground=False)
        k_ = Face(12, 18, 'y1'); k_.rect(0, 7, 12, 4, 'white'); k_.rect(0, 13, 12, 2, 'y0')
        m.cone(x, y, 2.3, 2, 11, k_)
    return lean(m)


BUILDINGS = [college, school, substation, solar]
