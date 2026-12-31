"""Legal Lane: a tower of shifted glass boxes, and an old brownstone."""
from core import *
from kit import *
from m_insurance import arch_win, finish, gable, indoors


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


def tree(m, x, y, z, h=14, r=5, seed=0, base='g2', pot=None):
    """A small round-headed tree: a trunk and a few leafy clumps."""
    if pot:
        m.box(x - 3, x + 3, y - 3, y + 3, z, z + 4, front=pot, side=dk(pot, .1), top='w0', solid=z < 1, ground=False)
        z += 3.5
    m.box(x - .7, x + .7, y - .7, y + .7, z, z + h - r, front='w2', side='w1', solid=False, ground=False, cast=False)
    bush(m, x, y, z + h - r - 1, r, seed=seed, base=base)
    f = Face(20, 12, lt(base, .12))
    q = Rng(seed + 3)
    for _ in range(22):
        f.rect(q.int(0, 18), q.int(0, 10), 2, 1, lt(base, .32) if q.next() < .6 else dk(base, .1))
    m.dome(x - r * .2, y - r * .2, r * .66, z + h - r * .55, r * .8, f, leafy=True, cast=False)


def glass_rail(m, x0, x1, y, z, h=5):
    """A glass balustrade: a bright handrail, slim posts, a glint now and then."""
    f = front_face(x1 - x0, h)
    f.hline(0, 0, f.w, 'white')
    f.hline(0, 1, f.w, 's3')
    for x in range(0, f.w, 14):
        f.vline(x, 0, f.h, 's4')
        for k in range(5):
            f.set(x + 4 + k, f.h - 2 - k, 'u4')
            f.set(x + 5 + k, f.h - 2 - k, 'u4')
    f.hline(0, f.h - 1, f.w, 's3')
    m.front(x0, z, y, f)


def bronze(w, h, seed=0, side=False):
    """Bronze plate with rolled seams and rivets."""
    base = mix('y0', 'w2', .38)
    f = Face(max(1, int(w)), int(h), base)
    f.vline(0, 0, f.h, 'y1')
    if f.w > 4:
        f.vline(1, 0, f.h, mix(base, 'y1', .5))
        f.vline(f.w - 1, 0, f.h, 'w2')
    for y in range(9, f.h, 22):
        f.hline(0, y, f.w, 'w2')
        f.hline(0, y + 1, f.w, 'y1')
    q = Rng(seed + 2)
    for _ in range(f.w * f.h // 160):
        f.vline(q.int(1, max(2, f.w - 2)), q.int(0, f.h - 6), q.int(3, 6), mix(base, 'w3', .6))
    return f


# ------------------------------------------------------------ Corran & Vale
# bronze-tinted glass for two of the three boxes, so this one is not a blue tower like Summit
GLASS['smoke'] = ('ink2', mix('ink2', 'w1', .5), mix('s1', 'w2', .5), mix('s3', 'c1', .5), 'c3')


def corranvale():
    """Corran & Vale: three glass boxes slid out of line, a bronze blade from pavement to sky, gardens on the ledges, a tall lit lobby."""
    m = Model('co_corranvale')
    Y, YB = 12, 80
    P, A1, A2, A3 = 38, 69, 99, 121
    slab(m, 0, 98, -12, Y, 's3')
    # ---- the lobby: a real room behind glass two storeys high
    LH, LD = 27, 22
    n0 = len(m.prims)
    fl = top_face(100, LD, 'c3')
    for j in range(0, fl.h, 5):
        fl.hline(0, j, fl.w, 'c2')
    for i in range(0, fl.w, 14):
        fl.vline(i, 0, fl.h, 'c2')
    m.top(0, 100, Y, Y + LD, .9, fl)
    bw = front_face(100, LH + 4, 'w3')
    for x in range(0, bw.w, 12):              # wide walnut boards, floor to ceiling
        bw.vline(x, 0, bw.h, 'w2')
        bw.vline(x + 1, 0, bw.h, lt('w3', .14))
    bw.glow(0, 0, bw.w, bw.h, 'warm', .62)
    bw.rect(107, 34, 28, 22, 'y1')            # one large painting: a gold sun over water
    bw.rect(109, 36, 24, 18, 'c4')
    bw.rect(109, 46, 24, 8, 't1')
    bw.hline(109, 46, 24, 't3')
    bw.ellipse(121, 44, 5, 5, 'y2')
    bw.rect(109, 47, 24, 7, 't1')
    bw.hline(116, 49, 10, 'y2')
    bw.glow(107, 34, 28, 22, 'sign', .8)
    bw.rect(8, 28, 34, 34, 'w1')              # lift doors
    for x in (10, 26):
        bw.rect(x, 31, 14, 31, 'y1')
        bw.vline(x + 7, 31, 31, 'w1')
    m.front(0, 0, Y + LD, bw)
    m.side(99.9, Y, Y + LD, 0, LH, 's1')
    m.quad((.1, Y, 0), (0, LD, 0), (0, 0, LH), 'w3', (1, 0, 0))
    # desk, people, tree, lamps
    d = front_face(20, 7, 'c4')
    d.hline(0, 0, d.w, 'y1')
    d.rect(3, 4, d.w - 6, 8, 'c3')
    m.box(13, 31, Y + 11, Y + 16, .9, 8, front=d, side='c2', top='w1', solid=False, ground=False)
    person(m, 21, Y + 17, 1.5, 'u1', 'w1', 'w4', 17)
    tree(m, 93, Y + 12, .9, 20, 5.5, seed=4, base='g3', pot='c4')
    m.solid = [q for q in m.solid if q[4] > 50]
    for x, dz in ((9, 1), (30, 0), (96, 0)):
        m.box(x - .2, x + .2, Y + 8, Y + 8.4, 19 + dz, LH, front='ink2', solid=False, ground=False, cast=False)
        g = Face(10, 8, 'y3')
        g.glow(0, 0, 10, 8, 'lamp')
        m.dome(x, Y + 8, 1.9, 18 + dz, 1.9, g, half=False, cast=False)
    indoors(m, n0, (.98, .93, .86))
    m.light(24, Y + 1, 22, 36, 'warm', .8)
    m.light(70, Y + 1, 22, 38, 'warm', .8)
    # the glass itself: slim fins, a transom, some sky in it, and the way in
    f = front_face(100, P)
    for y in range(f.h):
        for x in range(f.w):
            f.set(x, y, None)
    rz(f, 0, 0, 100, 1.5, 's0')
    for x in list(range(0, 200, 20)) + [198]:
        f.rect(x, 0, 2, f.h, 's0')
        f.vline(x, 0, f.h, 's2')
    f.hline(0, f.h - 32, f.w, 's1')
    for x0 in (4, 166):
        for y in range(f.h - LH * 2, f.h - 3):
            a = x0 + (f.h - y) // 2
            for q, c in ((0, 'u4'), (1, 'u4'), (4, 'u3')):
                if (a + q) % 20 > 1:
                    f.set(a + q, y, c)
    panels(f, 0, 0, f.w, (P - LH) * 2, 's0', pw=50, ph=40)
    f.hline(0, (P - LH) * 2 - 1, f.w, 'y1')
    f.hline(0, (P - LH) * 2 - 2, f.w, 'y0')
    dx = 45
    rz(f, dx - 11, 0, 22, LH, 's0')
    rz(f, dx - 10.5, .8, 21, LH - 1.5, 'y0')
    rz(f, dx - 9.5, .8, 19, LH - 2.5, 'ink2')
    door(f, int(dx * 2) - 15, f.h - 2 - 38, 30, 38, 'y0', glassy=True, frame='w2', transom=9, knob='y3')
    m.front(0, 0, Y, f)
    s = side_face(YB - Y, P)
    panels(s, 0, 0, s.w, s.h, 's1', pw=17, ph=22)
    for px in (2, 7, 19, 27):
        s.rect(px, 24, 5 if px < 10 else 6, 48, 'u1')
        s.rect(px, 24, 5 if px < 10 else 6, 3, 'u0')
        s.vline(px + 2, 34, 12, 'u3')
        s.glow(px, 24, 5 if px < 10 else 6, 48, 'warm', .85)
    m.side(100, Y, YB, 0, P, s)
    m.solid.append((0, 100, Y, YB, 0))
    m.shadows.append((0, 100, Y, YB, 0, P))
    m.boxes += [(0, 100, Y + .5, YB, LH + 2, P), (0, 100, Y + LD + .5, YB, 0, P)]
    t = top_face(100, YB - Y, 's3')
    for q in range(0, t.h, 7):
        t.hline(0, q, t.w, 's2')
    m.top(0, 100, Y, YB, P, t)
    m.box(-1, 101, Y - 1, Y + 2, P - 1, P + 1.5, front='s2', side='s1', top='s4', solid=False, ground=False)
    m.box(98.5, 101, Y, YB, P - 1, P + 1.5, front='s2', side='s1', top='s4', solid=False, ground=False)
    # ---- box one: blue glass, floor bands
    def block(x0, x1, y0, y1, z0, z1, tone, frame, sp, cw, ch, seed, on=.6):
        f = front_face(x1 - x0, z1 - z0)
        curtain_wall(f, 0, 0, f.w, f.h, frame=frame, tone=tone, cw=cw, ch=ch, seed=seed, spandrel=sp, on=on)
        q = Rng(seed + 8)
        for r in range(0, f.h - ch + 1, ch):        # life behind the glass: blinds, desks, people
            for c in range(0, f.w - cw + 1, cw):
                k = q.next()
                if k < .16:
                    b = q.int(4, 9)
                    f.rect(c + 1, r + (5 if sp else 1), cw - 1, b, 'c3')
                    f.hline(c + 1, r + (5 if sp else 1) + b, cw - 1, 'c1')
                elif k < .24:
                    f.rect(c + cw // 2 - 1, r + ch - 10, 4, 9, ('ink2', 'r1', 'u0')[q.int(0, 2)])
                    f.rect(c + cw // 2, r + ch - 13, 3, 3, 'w4')
        s = side_face(y1 - y0, z1 - z0)
        curtain_wall(s, 0, 0, s.w, s.h, frame=frame, tone=tone, cw=7, ch=ch, seed=seed + 1, spandrel=sp, on=on)
        parapet_box(m, x0, x1, y0, y1, z0, z1, f, s, roof='s2', rim='s4', lip=2.5, seed=seed)
    block(2, 72, 20, 74, P, A1, 'smoke', 's1', 's0', 14, 20, 3)
    # ---- box two: slid forward and right, paler, white bands, hanging over the garden
    block(24, 93, 11, 68, A1, A2, 'sky', 's4', 'white', 20, 20, 7)
    m.box(23, 94, 10, 69, A1 - 2, A1, front='s5', side='s3', top='s4', solid=False, ground=False)
    # ---- box three: slid back left, close bronze ribs
    x0, x1, y0, y1 = 13, 60, 30, 66
    f = front_face(x1 - x0, A3 - A2)
    curtain_wall(f, 0, 0, f.w, f.h, frame='ink2', tone='smoke', cw=6, ch=22, seed=12, on=.75)
    for x in range(0, f.w, 6):
        f.vline(x, 0, f.h, 'y1')
        f.vline(x + 1, 0, f.h, 'w2')
    f.rect(0, 0, f.w, 3, 'y0')
    f.hline(0, 0, f.w, 'y2')
    s = side_face(y1 - y0, A3 - A2)
    curtain_wall(s, 0, 0, s.w, s.h, frame='w2', tone='smoke', cw=4, ch=22, seed=13)
    parapet_box(m, x0, x1, y0, y1, A2, A3, f, s, roof='s2', rim='s4', lip=2.5, seed=9)
    lawn = top_face(x1 - x0 - 8, y1 - y0 - 8, 'g3')     # the partners' lawn: mown stripes inside a pale path
    for q in range(0, lawn.w, 12):
        lawn.rect(q, 0, 6, lawn.h, mix('g3', 'g2', .4))
    pth = top_face(x1 - x0 - 4, y1 - y0 - 4, 'c3')
    m.top(x0 + 2, x1 - 2, y0 + 2, y1 - 2, A3 - 2.4, pth, m.sid())
    m.top(x0 + 4, x1 - 4, y0 + 4, y1 - 4, A3 - 2.3, lawn, m.sid())
    m.box(26, 48, 42, 58, A3 - 2, A3 + 5, front='s1', side='s0', top='s3', solid=False, ground=False)
    lv = front_face(22, 7, 's2')
    for q in range(1, lv.h, 3):
        lv.hline(0, q, lv.w, 's0')
    m.front(26, A3 - 2, 41.9, lv)
    m.box(20, 20.8, 56, 56.8, A3 - 2, A3 + 12, front='ink2', solid=False, ground=False, cast=False)
    m.fx.append(dict(type='blink', at=m.proj(20.4, 56, A3 + 12)))
    # ---- the blade
    bx0, bx1, by0, by1, bz = 82, 86.5, 3, 24, 143
    m.box(bx0, bx1, by0, by1, 0, bz, front=bronze((bx1 - bx0) * 2, bz * 2, 1), side=bronze((by1 - by0) / 2, bz * 2, 2), top='y2', solid=True)
    lg = Face(2, bz * 2)
    m.front(bx0 - .6, 0, by0 + .1, Face(1, 1, 'y2'), w=.6, h=bz)
    for z in (20, 52, 84, 116):
        m.light(bx0 + 1, by0 - 7, z, 22, 'warm', .85)
    # ---- gardens on the ledges
    glass_rail(m, 2, 24, 21, A1, 5)
    tree(m, 8, 30, A1 - 2, 14, 5, seed=1)
    tree(m, 16.5, 40, A1 - 2, 12, 4.2, seed=2, base='g3')
    glass_rail(m, 25, 92, 12.5, A2, 5)
    for i, (x, y, h, r) in enumerate(((66, 26, 15, 5.6), (75, 42, 13, 5), (66, 56, 12, 4.6), (86, 58, 14, 5))):
        tree(m, x, y, A2 - 2, h, r, seed=5 + i, base='g3' if i % 2 else 'g2')
    for x in (30, 38, 47, 55):
        bush(m, x, 22, A2 - 2, 3.4, seed=x, flowers=True, base='g3')
    glass_rail(m, 73, 99, 15, P + 1, 5)
    tree(m, 78, 34, P, 15, 5.5, seed=11)
    tree(m, 92, 30, P, 14, 5, seed=12, base='g3')
    tree(m, 90, 56, P, 16, 5.5, seed=13)
    m.light(84, 24, P + 16, 26, 'warm', .5)
    # ---- a window cleaner's cradle on box two
    for x in (31, 43):
        m.box(x - .2, x + .2, 7.5, 7.9, A1 + 7, A2 + 2, front='ink2', solid=False, ground=False, cast=False)
        m.box(x - .7, x + .7, 6.5, 14, A2 + 1.5, A2 + 3, front='s1', solid=False, ground=False, cast=False)
    person(m, 37, 9, A1 + 8, 'y1', 'r2', 'w4', 12)
    cr = front_face(14, 5, 'y2')
    cr.hline(0, 0, cr.w, 'y3')
    for q in range(0, cr.w, 7):
        cr.vline(q, 0, cr.h, 'y0')
    m.box(30, 44, 6, 10, A1 + 6, A1 + 11, front=cr, side='y0', top='s0', solid=False, ground=False)
    # ---- the name, the way in
    sign(m, 'CORRAN & VALE', 40, LH + 1.5, Y - .5, face='w0', ink='y3', rim='y1', w=78, h=9)
    canopy(m, 32, 58, -4, Y, 23, 2, 'y0', 'y2', glow='lamp')
    doorway(m, dx, 0, Y, 15, 20)
    m.light(dx, 2, 18, 26, 'lamp', .8)
    planter(m, 4, 27, 3, 8, h=4.5, c='s1', seed=21, flowers=False)
    planter(m, 63, 78, 3, 8, h=4.5, c='s1', seed=25, flowers=False)
    for x in (31, 59):
        m.cylinder(x, -7, 1.2, 0, 6, 'y0', top='y2', solid=True, ground=False)
    return finish(m)


# -------------------------------------------------------------- Ashby Kerr
BS, BSL, BSD = mix('w2', 'r1', .15), mix('w3', 'w2', .35), mix('w1', 'r1', .2)


def carved(f, x, y, w, seed=0):
    """A carved lintel on brackets, in art px: a moulded shelf, dentils, a keystone."""
    f.rect(x - 4, y - 9, w + 8, 3, BSL)
    f.hline(x - 5, y - 10, w + 10, lt(BSL, .35))
    f.hline(x - 4, y - 7, w + 8, dk(BSL, .4))
    f.rect(x - 2, y - 6, w + 4, 6, mix(BSL, BS, .35))
    for q in range(x, x + w, 4):
        f.rect(q, y - 5, 2, 2, lt(BSL, .2))
    for a in (x - 4, x + w + 1):
        f.rect(a, y - 6, 3, 8, BSL)
        f.set(a + 1, y + 2, BSL)
    f.rect(x + w // 2 - 3, y - 12, 6, 10, lt(BSL, .22))
    f.rect(x + w // 2 - 1, y - 9, 2, 3, dk(BSL, .3))


def paper_box(m, x, y, z, seed=0, lid=True):
    """A banker's box: white card, a lid, a hand hole and a label."""
    w, d, h = 9, 7, 6.5
    f = front_face(w, h, 'c4')
    f.rect(0, 0, f.w, 4, 'white' if lid else 'c4')
    f.hline(0, 4, f.w, 'c1')
    f.rect(6, 6, 6, 2, 'ink2')
    f.rect(3, 9, 7, 3, ('r3', 'u3', 'y2')[seed % 3])
    m.box(x, x + w, y, y + d, z, z + h, front=f, side='c2', top='white', solid=z < 1, ground=False)


def ashbykerr():
    """Ashby Kerr: a litigators' brownstone. Round turret under a slate cone, a tall railed stoop, bay window, evidence at the side door."""
    m = Model('co_ashbykerr')
    Y, YB, X1, H, PZ = 12, 78, 86, 93, 14
    slab(m, 30, 60, -17, Y, 's3')
    slab(m, X1, 104, 4, 30, 's3')

    def stone(f, x, y, w, h, seed=0, bw=26):
        ashlar(f, x, y, w, h, BS, seed=seed, bh=9, bw=bw, joint=BSD)
    # ---- main house
    f = front_face(X1, H)
    stone(f, 0, 0, f.w, f.h, 3)
    rz(f, 0, 0, X1, PZ, BSD)
    for y in range(f.h - PZ * 2, f.h, 7):
        f.hline(0, y, f.w, dk(BSD, .3))
        f.hline(0, y + 1, f.w, lt(BSD, .12))
    win(f, 61.5, 3, 9, 8, frame='w4', cols=2, rows=1, glow='dim')
    win(f, 74, 3, 9, 8, frame='w4', cols=2, rows=1, glow='warm')
    for x, cu in ((31, 'r1'), (48, None)):
        win(f, x, 45, 10, 15, frame='w4', cols=2, rows=2, sill=BSL, curtain=cu, seed=x, glow='warm' if cu else 'win')
        carved(f, x * 2, f.h - 120, 20)
    for i, x in enumerate((31, 48, 66)):
        arch_win(f, x, 66, 10, 13, frame='w4', trim=BSL, cols=2, rows=2, seed=x, glow=('win', 'dim', 'warm')[i])
    s = side_face(YB - Y, H)
    stone(s, 0, 0, s.w, s.h, 5, 14)
    for px in (4, 14, 23):
        swin(s, px, 66, 13, 7, frame='w4', rows=2, sill=BSL, lintel=BSL, seed=px)
        swin(s, px, 53 - 6, 13, 7, frame='w4', rows=2, sill=BSL, lintel=BSL, seed=px + 3)
    m.box(0, X1, Y, YB, 0, H, front=f, side=s, top='s1')
    for z in (41, 63):
        band(m, 0, X1, Y, YB, z - .5, 1.6, BSL)
    band(m, 0, X1, Y, YB, PZ - 1.5, 2, BSL, out=1.5)
    # bracketed cornice
    m.box(-1, X1 + 1.5, Y - 2, YB, H - 3, H - 1, front=BSL, side=BSL, top=False, solid=False, ground=False)
    m.box(-1, X1 + 3, Y - 4, YB + 1, H - 1, H + 1.5, front=lt(BSL, .15), side=BSL, top=lt(BSL, .2), solid=False, ground=False)
    # ---- slate mansard with dormers
    R0, R1 = H + 1.5, H + 20
    rf = Face((X1 - 0 + 2) * 2, m.slope_px(12, R1 - R0))
    PLUM = mix('s1', 'p0', .42)             # plum slates over brownstone
    shingles(rf, PLUM, course=5, seed=4)
    for r in range(8, 18):                  # a paler band of fish-scale slates
        for c in range(rf.w):
            if (c + (r // 5 % 2) * 3) % 6 < 3 and r % 5 < 3:
                rf.set(c, r, lt(PLUM, .2))
    rf.rect(0, rf.h - 2, rf.w, 2, dk(PLUM, .4))
    m.roof_front(0, X1 + 2, Y - 2, Y + 10, R0, R1, rf, 0, 9)
    m.poly([(X1 + 2, Y - 2, R0), (X1 + 2, YB, R0), (X1 - 7, YB - 8, R1), (X1 - 7, Y + 10, R1)], roof_tex('slate', PLUM, seed=3), (R1 - R0, 0, 9))
    tp = top_face(X1 - 7, YB - 8 - Y - 10, 's2')
    for q in range(0, tp.w, 16):
        tp.vline(q, 0, tp.h, 's1')
        tp.vline(q + 1, 0, tp.h, 's3')
    m.top(0, X1 - 7, Y + 10, YB - 8, R1, tp)
    m.box(0, X1 - 6.5, Y + 9.4, Y + 11, R1, R1 + 1.5, front=BSL, side=BSL, top=lt(BSL, .2), solid=False, ground=False)
    rail_front(m, 0, X1 - 7, Y + 10.5, R1 + 1.5, h=5, pitch=5, solid=False, top='ink2')
    for i, x in enumerate((38, 62)):
        d = front_face(13, 13, BSL)
        d.frame(0, 0, d.w, d.h, dk(BSL, .2))
        arch_win(d, 3, 1.5, 7, 10, frame='w4', trim=None, cols=2, rows=2, seed=i, glow='warm' if i else 'win', sill=False, key=False)
        m.box(x, x + 13, Y + 1, Y + 14, R0 + 1, R0 + 14, front=d, side='s0', top=False, solid=False, ground=False)
        g = front_face(13, 6, BSL)
        g.ellipse(13, 8, 2.5, 2.5, dk(BSL, .4))
        gable(m, x, x + 13, Y + 1, Y + 16, R0 + 14, 6, PLUM, over=1.5, wall=g, wallside=lt(BSL, .25))
    chimney(m, 30, 44, R1, R1 + 15, 12, 7, 'r1', pots=3, smoke=True)
    chimney(m, 66, 52, R1, R1 + 13, 9, 7, 'r1', pots=2)
    # skylight
    sk = Face(26, m.slope_px(10, 4), 'u3')
    for q in range(0, 26, 6):
        sk.vline(q, 0, sk.h, 's0')
    for q in range(8):
        sk.set(8 + q, sk.h - 2 - q, 'u4')
    sk.frame(0, 0, 26, sk.h, 's4')
    sk.glow(1, 1, 24, sk.h - 2, 'warm', .8)
    m.quad((48, 32, R1), (13, 0, 0), (0, 10, 4), sk, (0, -4, 10))
    # ---- corner turret
    TX, TY, r = 12.5, 16, 12
    levels = ((0, PZ, 13), (PZ, 41, r), (41, 63, r), (63, 85, r), (85, 101, r))
    for i, (z0, z1, rr) in enumerate(levels):
        h = z1 - z0
        t = Face(int(4 * rr), h * 2)
        stone(t, 0, 0, t.w, t.h, seed=20 + i, bw=18)
        if i == 0:
            t.rect(0, 0, t.w, t.h, BSD)
            for y in range(0, t.h, 7):
                t.hline(0, y, t.w, dk(BSD, .3))
            window(t, 17, 6, 16, 15, frame='w4', cols=2, rows=1, glow='dim')
        elif i < 4:
            wh = (h - 9) * 2
            for (x, w, c) in ((2, 6, 1), (15, 17, 2), (39, 6, 1)):
                if c == 1:
                    t.rect(x, 9, w, wh, 'ink2')
                    t.frame(x, 9, w, wh, 'w4')
                    t.rect(x + 1, 11, w - 2, wh - 3, 'u1')
                    t.rect(x + 1, 11, w - 2, 3, 'u0')
                    t.hline(x, 9 + wh // 2, w, 'w4')
                    t.glow(x + 1, 11, w - 2, wh - 3, 'warm' if (i + x) % 3 else 'win')
                    t.rect(x - 1, 9 + wh, w + 2, 2, BSL)
                else:
                    window(t, x, 9, w, wh, frame='w4', cols=c, rows=3 if i == 1 else 2, sill=BSL, seed=i + x, glow='warm' if (i + x) % 3 else 'win',
                           curtain='c4' if c == 2 and i != 2 else None)
                t.rect(x - 2, 3, w + 4, 5, BSL)
                t.hline(x - 2, 3, w + 4, lt(BSL, .3))
                t.hline(x - 2, 8, w + 4, dk(BSL, .4))
            for a in (9, 34):
                t.rect(a, 0, 4, t.h, mix(BS, BSL, .6))
                t.vline(a, 0, t.h, BSL)
            for q in range(3):              # carved panels under the sills
                x = (2, 15, 39)[q]
                w = (6, 17, 6)[q]
                t.rect(x, t.h - 7, w, 5, BSD)
                for k in range(x + 1, x + w - 1, 3):
                    t.set(k, t.h - 5, BSL)
                    t.set(k + 1, t.h - 4, BSL)
        else:
            for a in range(2, t.w - 5, 9):
                t.ellipse(a + 3, 15, 3, 3, BSD)
                t.ellipse(a + 3, 15, 2, 2, 'u1')
                t.glow(a + 1, 13, 4, 4, 'warm', .9)
            for a in range(0, t.w, 5):
                t.rect(a, 0, 3, 5, BSL)
        m.cylinder(TX, TY, rr, z0, z1, t, top=BSL if i in (0, 4) else False, solid=i == 0, ground=i in (0, 1, 3))
        if i:
            m.cylinder(TX, TY, r + 1.2, z0 - .8, z0 + 1, BSL, top=lt(BSL, .2), solid=False, ground=False, cast=False)
    m.cylinder(TX, TY, r + 1.4, 99, 101.5, BSL, top='s0', solid=False, ground=False)
    ct = Face(56, 72, PLUM)
    q = Rng(6)
    for y in range(0, 72, 5):
        ct.hline(0, y + 4, 56, dk(PLUM, .4))
        ct.hline(0, y, 56, lt(PLUM, .18))
        for x in range((y // 5 % 2) * 3, 56, 6):
            ct.vline(x, y, 4, dk(PLUM, .35))
            if q.next() < .22:
                ct.rect(x + 1, y + 1, 4, 3, 's2')
    for y in (30, 50):
        ct.rect(0, y, 56, 4, 's3')
    m.cone(TX, TY, r + 2.4, 101.5, 137, ct, ground=True)
    m.cylinder(TX, TY, 1.4, 134, 138, 'y1', top='y2', solid=False, ground=False)
    m.dome(TX, TY, 1.9, 140, 2, 'y2', half=False, cast=False)
    m.box(TX - .4, TX + .4, TY - .4, TY + .4, 141, 149, front='y1', solid=False, ground=False, cast=False)
    # ---- the way in: carved doorcase at the head of the stoop
    dx = 45
    p = front_face(26, 29)
    p.rect(0, 0, p.w, p.h, BSL)
    for a in (0, 21):
        rz(p, a, 0, 5, 29, lt(BSL, .1))
        rz(p, a + 1.2, 2, 2.6, 21, mix(BSL, BS, .5))
        rz(p, a + .5, 24, 4, 1, lt(BSL, .4))
    p.rect(10, 6, 32, p.h - 6, 'w0')
    door(p, 13, p.h - 41, 26, 41, 'r1', knob='y2', frame='w0')
    for yy in range(6, 17):                   # fanlight
        for xx in range(13, 39):
            if ((xx - 25.5) / 13) ** 2 + ((yy - 17) / 11) ** 2 < 1:
                an = int((math.atan2(17 - yy, xx - 25.5) * 5.1))
                c = 'y1' if an % 3 == 0 else 'u2'
                p.set(xx, yy, c)
                p.glow(xx, yy, 1, 1, 'door', 1 if c == 'u2' else .3)
    for a in (17, 30):
        p.rect(a, p.h - 24, 5, 2, 'y2')
    m.box(dx - 13, dx + 13, Y - 2, Y, PZ, PZ + 29, front=p, side=BS, top=False, solid=False, ground=False)
    hood = front_face(32, 5, lt(BSL, .1))
    hood.hline(0, 0, hood.w, lt(BSL, .45))
    hood.hline(0, 4, hood.w, dk(BSL, .3))
    for q in range(2, hood.w - 2, 5):
        hood.rect(q, 5, 3, 4, dk(BSL, .28))
    m.box(dx - 16, dx + 16, Y - 6, Y, PZ + 26.5, PZ + 31.5, front=hood, side=BSL, top=lt(BSL, .25), solid=False, ground=False)
    rail_front(m, dx - 15, dx + 15, Y - 5, PZ + 31.5, h=5, pitch=4, solid=False)
    k = front_face(9, 6.5, 'r0')               # the scales, in gilt
    k.frame(0, 0, k.w, k.h, lt(BSL, .3))
    k.vline(9, 2, 9, 'y2')
    k.hline(4, 4, 11, 'y2')
    k.hline(6, 11, 7, 'y1')
    for a in (4, 14):
        k.vline(a, 4, 3, 'y1')
        k.hline(a - 1, 7, 3, 'y2')
    m.box(dx - 4.5, dx + 4.5, Y - 7, Y - 5, PZ + 26, PZ + 32.5, front=k, side=BSL, top=lt(BSL, .3), solid=False, ground=False)
    # ---- the stoop
    SW, run, n = 10.5, 2.8, 7
    y1 = Y - 5
    m.box(dx - SW, dx + SW, y1, Y, 0, PZ, front=BS, side=BSD, top=BSL, solid=False, ground=False)
    steps(m, dx - SW, dx + SW, y1, n=n, rise=2, run=run, c=BSL)
    m.walkable([(dx - SW, y1 - .5, PZ), (dx + SW, y1 - .5, PZ), (dx + SW, Y, PZ), (dx - SW, Y, PZ)])
    y0 = y1 - n * run
    for a, b in ((dx - SW - 3.5, dx - SW), (dx + SW, dx + SW + 3.5)):
        for i in range(n + 1):
            ya = y0 + i * run
            yb = Y if i == n else ya + run + .01
            zt = min((i + 1) * 2, PZ) + 1.5
            m.box(a, b, ya, yb, 0, zt, front=BS, side=BSD, top=lt(BSL, .15), solid=True, ground=False, cast=i % 2 == 1)
            m.solid.append((a, b, ya, yb, zt - 3.5))
        xr = (a + b) / 2
        rail_side(m, xr, y0 + 2.5, y1, 4.5, PZ + 1.5, h=9, pitch=2.8, solid=False)
        rail_side(m, xr, y1, Y - 2, PZ + 1.5, PZ + 1.5, h=9, pitch=3, solid=False)
        m.box(a - .8, b + .8, y0 - 2.5, y0 + 2.5, 0, 12, front=BSL, side=BS, top=lt(BSL, .3), solid=True, ground=False)
        m.box(a - 1.4, b + 1.4, y0 - 3.1, y0 + 3.1, 12, 13.5, front=lt(BSL, .25), side=BSL, top=lt(BSL, .4), solid=False, ground=False)
        ln = front_face(4.5, 8, 'ink2')
        ln.rect(2, 3, 5, 10, 'y2')
        ln.rect(3, 4, 3, 8, 'y3')
        ln.vline(4, 3, 10, 'ink2')
        ln.glow(2, 3, 5, 10, 'lamp')
        m.box(xr - 2.2, xr + 2.3, y0 - 2, y0 + 2, 13.5, 21.5, front=ln, side='y1', top='ink2', solid=False, ground=False)
        m.cone(xr, y0, 3.2, 21.5, 24.5, 'ink2', cast=False)
        m.light(xr, y0 - 5, 17, 26, 'lamp', .9)
    doorway(m, dx, PZ, Y - 2, 13, 20)
    m.light(dx, Y - 9, PZ + 12, 24, 'warm', 2.0)
    for x in (dx - 10.4, dx + 10.4):
        lantern(m, x, PZ + 15, Y - 2, r=20)
    # ---- bay window on the right, two floors
    bx0, bx1, by = 63, 82, 5
    b = front_face(bx1 - bx0, 47)
    stone(b, 0, 0, b.w, b.h, 9, 18)
    for z, h in ((5, 16), (29, 13)):
        for (x, w, c) in ((1.2, 3.8, 1), (6, 7, 2), (14, 3.8, 1)):
            win(b, x, z, w, h, frame='w4', cols=c, rows=3 if h > 14 else 2, sill=BSL, seed=int(x * 2 + z), glow='win' if z == 5 else 'warm',
                curtain='r1' if (c == 2 and z == 5) else None)
        rz(b, .5, z + h + .7, 18, 2, BSL)
        rz(b, .5, z + h + 2.2, 18, .5, lt(BSL, .35))
        for q in range(4):
            rz(b, 1.5 + q * 4.2, z - 4, 3, 2.4, BSD)
            rz(b, 2.4 + q * 4.2, z - 3.2, 1, 1, BSL)
    bs = side_face(Y - by, 47, BS)
    m.box(bx0, bx1, by, Y, PZ - 2, PZ + 45, front=b, side=bs, top=False, solid=False, ground=False)
    band(m, bx0, bx1, by, Y, 38.5, 2, BSL)
    m.box(bx0 - 1.5, bx1 + 1.5, by - 1.5, Y, PZ + 45, PZ + 47, front=lt(BSL, .15), side=BSL, top='t2', solid=False, ground=False)
    rf = Face((bx1 - bx0 + 2) * 2, m.slope_px(6, 3), 't2')
    for q in range(0, rf.w, 7):
        rf.vline(q, 0, rf.h, 't1')
        rf.vline(q + 1, 0, rf.h, 't3')
    m.roof_front(bx0 - 1, bx1 + 1, by - 1, Y, PZ + 47, PZ + 50, rf)
    m.box(bx0 + 1, bx1 - 1, by + 1, Y, PZ - 5, PZ - 2, front=BSD, side=BSD, top=False, solid=False, ground=False)
    # ---- iron area railings before the basement
    rail_front(m, 0, 30, 1, 0, h=10, pitch=4)
    rail_front(m, 60, 86, 1, 0, h=10, pitch=4)
    rail_side(m, 86, 1, Y, 0, 0, h=10, pitch=4)
    bush(m, 66, 4, 0, 3.5, seed=2)
    bush(m, 80, 4, 0, 3.2, seed=5, flowers=True)
    # ---- brick annexe: the side door where the evidence arrives
    AY, AH = 30, 50
    f = front_face(104 - X1, AH)
    bricks(f, 0, 0, f.w, f.h, 'r1', seed=8)
    win(f, 4.5, 30, 9, 13, frame='c4', cols=2, rows=2, sill='c3', lintel='c3', glow='cool')
    door(f, 14, f.h - 44, 18, 44, 's1', knob='y2', frame='c3')
    f.rect(18, f.h - 40, 10, 10, 'u1')
    f.glow(18, f.h - 40, 10, 10, 'door')
    f.rect(3, f.h - 34, 8, 11, 'c4')
    small_text(f, 'IN', 4, f.h - 31, 'r2')
    s = side_face(76 - AY, AH)
    bricks(s, 0, 0, s.w, s.h, 'r1', length=5, seed=9)
    for px in (3, 13):
        swin(s, px, 30, 13, 7, frame='c4', rows=2, sill='c3', seed=px)
        swin(s, px, 8, 13, 7, frame='c4', rows=2, sill='c3', seed=px)
    parapet_box(m, X1, 104, AY, 76, 0, AH, f, s, roof='s1', rim='c3', lip=3, seed=5)
    canopy(m, X1 + 5, 103, AY - 6, AY, 25, 1.5, 's1', 's3', glow='lamp')
    m.light(98, AY - 8, 22, 26, 'lamp', .8)
    hvac(m, 90, 52, AH - 3, 10, 12, 6)
    # boxes on a hand truck, more on the step
    for i in range(3):
        paper_box(m, 89, 17, 1.6 + i * 6.5, i)
    m.solid.append((88, 99, 16, 25, 0))
    m.box(88.5, 98.5, 16, 24, .8, 1.6, front='r2', side='r1', top='r2', solid=False, ground=False)
    for x in (89.5, 97):
        m.box(x, x + .9, 24.4, 25.2, 1, 26, front='r2', side='r1', solid=False, ground=False, cast=False)
    m.box(89.5, 97.9, 24.4, 25.2, 25, 26, front='r2', side='r1', solid=False, ground=False, cast=False)
    paper_box(m, 93.5, 5, .8, 2)
    # the name along the frieze
    sign(m, 'ASHBY KERR', 57, H - 11.2, Y - 1.5, face='r0', ink='c4', rim='y1', w=58, h=9)
    return finish(m)


BUILDINGS = [corranvale, ashbykerr]
