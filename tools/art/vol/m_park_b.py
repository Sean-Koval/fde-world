"""Harbor Park, east and south: telecom, retail and freight."""
from core import *
from kit import *


def redtail():
    """Redtail Freight: a harbour warehouse. Corrugated walls, three north-light roofs, dock doors, a trailer at the dock."""
    m = Model('park_freight')
    H = 44
    f = front_face(112, H)
    ribs(f, 0, 0, f.w, f.h, 's4')
    f.rect(0, 0, f.w, 10, 'r2')
    f.hline(0, 0, f.w, 'r3')
    f.hline(0, 10, f.w, 'r1')
    for i, (x, op) in enumerate(((8, 0), (58, 1))):
        f.rect(x, 28, 44, 60, 's1')
        f.frame(x, 28, 44, 60, 'y1')
        f.rect(x + 3, 31, 38, 57, 'ink2')
        if not op:
            for yy in range(31, 88, 5):
                f.rect(x + 3, yy, 38, 4, 's5')
                f.hline(x + 3, yy + 4, 38, 's2')
            f.rect(x + 16, 78, 12, 3, 'ink2')
        else:
            f.rect(x + 3, 31, 38, 9, 's5')
            f.hline(x + 3, 35, 38, 's2')
            f.hline(x + 3, 39, 38, 's2')
            for (a, b, c) in ((8, 70, 'w3'), (20, 70, 'w4'), (14, 58, 'w3'), (28, 74, 'w3')):
                f.rect(x + a, b, 11, 12, c)
                f.frame(x + a, b, 11, 12, dk(c, .3))
                f.vline(x + a + 5, b, 12, 'c3')
            f.rect(x + 3, 82, 38, 6, 's0')
            f.glow(x + 3, 40, 38, 48, 'warm', .8)
        lettering(f, str(i + 1), x + 18, 14, 'ink2')
        for q in range(0, 60, 8):
            f.rect(x - 4, 28 + q, 3, 4, 'y2' if (q // 8) % 2 else 'ink2')
    s = side_face(88, H)
    ribs(s, 0, 0, s.w, s.h, 's4', pitch=4)
    s.rect(0, 0, s.w, 10, 'r2')
    for q in (6, 20, 34):
        window(s, q, 20, 8, 16, 'white', cols=1, rows=2)
    m.box(0, 112, 8, 96, 0, H, front=f, side=s, top=False)
    # office end: brick, glazed door
    fo = front_face(30, 30)
    bricks(fo, 0, 0, fo.w, fo.h, 'r1', seed=3)
    door(fo, 8, 10, 18, 50, 'r2', glassy=True, frame='c4')
    window(fo, 34, 14, 20, 26, 'c4', sill='c4')
    so = side_face(20, 30)
    bricks(so, 0, 0, so.w, so.h, 'r1', length=5)
    parapet_box(m, 80, 110, 0, 20, 0, 30, fo, so, roof='s1', rim='c4', lip=3)
    # sawtooth: three north lights, glass standing up to the left, slopes falling right
    n, w = 3, 112 / 3
    for i in range(n):
        a = i * w
        # tooth end (front triangle)
        t = front_face(w, 22)
        ribs(t, 0, 0, t.w, t.h, 's4')
        for r in range(t.h):
            cut = int(t.w * (1 - (r + 1) / t.h))
            for c in range(t.w - cut, t.w):
                t.set(c, r, None)
        t.vline(0, 0, t.h, 'white')
        m.front(a, H, 8, t)
        m.roof_right(a, a + w, 6, 96, H, H + 22, roof_tex('seam', 's2', pitch=8))
        for k in range(4):
            m.cast(a, a + w * (1 - k / 4), 8, 96, H + 22 * k / 4 - 5, H + 22 * (k + 1) / 4 - 6, ground=k in (0, 2))
    sign(m, 'REDTAIL', 40, 47, 6, face='r1', ink='white', rim='c4')
    doorway(m, 88.5, 0, 0, 9, 25)
    # loading dock: a platform with a yellow edge, bumpers and a trailer backed up to door 1
    fd = front_face(76, 8, 's2')
    for q in range(0, fd.w, 12):
        fd.rect(q, 0, 6, 4, 'y2')
        fd.rect(q + 6, 0, 6, 4, 'ink2')
    m.box(0, 76, -6, 8, 0, 8, front=fd, side='s2', top='s3', solid=True, ground=False)
    for i in range(3):
        m.box(76 , 80, -6 + i * 4, 8, 0, 6 - i * 2, front='s3', side='s2', top='s4', solid=True, ground=False, cast=False)
    # crates on the dock
    for (x, y, z, w_, h_, c) in ((60, -3, 8, 9, 8, 'w3'), (66, -1, 16, 7, 6, 'w4'), (6, -4, 8, 8, 7, 'w3')):
        ff = front_face(w_, h_, c)
        ff.frame(0, 0, ff.w, ff.h, dk(c, .35))
        ff.hline(0, ff.h // 2, ff.w, dk(c, .3))
        m.box(x, x + w_, y, y + 7, z, z + h_, front=ff, side=dk(c, .1), top=lt(c, .15), solid=False, ground=False)
    lantern(m, 52, 34, 8, r=30)
    lantern(m, 4, 34, 8, r=30)
    lantern(m, 99, 26, 0, r=20)
    vent(m, 20, 40, 60, 8)
    return m


BUILDINGS = [redtail]
