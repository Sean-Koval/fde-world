"""Financial District."""
from core import *
from kit import *


def harborview():
    """Harborview Bank: a harbour city's old temple bank. Colonnade, pediment, copper dome on a drum, a grand flight."""
    m = Model('co_harborview')
    st = 'c3'
    # podium
    f = front_face(116, 10)
    ashlar(f, 0, 0, f.w, f.h, 'c2', bh=10, bw=30, seed=2)
    s = side_face(80, 10)
    ashlar(s, 0, 0, s.w, s.h, 'c2', bh=10, bw=14, seed=3)
    m.box(0, 116, 8, 88, 0, 10, front=f, side=s, top='c3')
    # main block
    H = 56
    f = front_face(112, H)
    ashlar(f, 0, 0, f.w, f.h, st, seed=4)
    for wx in (10, 182):
        window(f, wx, 14, 32, 44, 'c4', cols=2, rows=3, lintel='c4', sill='c4', arch=True)
        window(f, wx + 2, 74, 28, 26, 'c4', cols=2, rows=2, lintel='c4', sill='c4')
        f.rect(wx - 2, 66, 36, 2, 'c2')
    # the hall behind the columns lies in shade: darker stone, a great bronze door and tall lights
    f.rect(48, 4, 128, 108, 'c2')
    for q in (58, 146):
        window(f, q, 30, 20, 56, 'w3', cols=1, rows=4, lintel='c3', sill='c3', glow='warm')
    door(f, 97, 50, 30, 62, 'w2', knob='y2', frame='y0', transom=14)
    s = side_face(70, H)
    ashlar(s, 0, 0, s.w, s.h, st, bh=10, bw=16, seed=6)
    for q in (4, 15, 26):
        window(s, q, 16, 7, 40, 'c4', cols=1, rows=4, sill='c4')
        window(s, q, 74, 7, 24, 'c4', cols=1, rows=2, sill='c4')
    parapet_box(m, 2, 114, 14, 84, 10, 10 + H, f, s, roof='s2', rim='c4', solid=False)
    cornice(m, 2, 114, 14, 84, 58, 'c4', out=2.5)
    doorway(m, 58, 10, 14, 15, 31)
    # portico: six columns, entablature with the name, pediment
    m.box(24, 92, 0, 14, 0, 10, front='c3', side='c2', top='c4', solid=True)
    for x in (29, 40.5, 52 - 3, 67, 75.5, 87):
        column(m, x, 4, 2.7, 10, 50, 'c4')
    m.walkable([(33, 0, 10), (83, 0, 10), (83, 13, 10), (33, 13, 10)])
    m.box(24, 92, -1, 15, 50, 60, front='c4', side='c3', top='c4', solid=False, ground=False)
    cornice(m, 24, 92, -1, 15, 60, 'c4', out=2, dentils=False)
    g = front_face(68, 17, 'c3')
    for r in range(g.h):
        pass
    g.rect(0, 0, g.w, g.h, 'c3')
    emblem_disc(g, 68, 22, 9, 'y1', 'u1')
    for q in range(-4, 5):
        g.set(68 + q, 22 + abs(q) // 2, 'y3')
    g.vline(68, 16, 12, 'y3')
    gable_roof(m, 24, 92, -1, 15, 63, 17, 't1', over=3, kind='seam', wall=g, wallside='c4')
    sign(m, 'HARBORVIEW', 58, 50.5, -1, face='u0', ink='y3', rim='y1', w=62)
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
    d = Face(84, 28, 'c4')
    for i in range(0, 84, 12):
        d.rect(i + 3, 5, 6, 18, 'u0')
        d.rect(i + 4, 7, 4, 15, 'u1')
        d.glow(i + 4, 7, 4, 15, 'warm')
    m.cylinder(58, 48, 25, 62, 66, 'c4', top='c4', solid=False)
    m.cylinder(58, 48, 21, 66, 80, d, top='c4', solid=False)
    m.cylinder(58, 48, 22.5, 79, 81, 'c4', top='c4', solid=False)
    df = Face(60, 40, 't2')
    for i in range(0, 60, 6):
        df.vline(i, 0, 40, 't1')
        df.vline(i + 1, 0, 40, 't3')
    m.dome(58, 48, 20.5, 81, 21, df, ground=True)
    m.cylinder(58, 48, 3.4, 101, 108, 'c4', top='c3', solid=False)
    m.cone(58, 48, 4, 108, 114, 't2')
    flagpole(m, 8, 20, 66, 26, 'u1', 'white')
    flagpole(m, 106, 20, 66, 26, 'u1', 'white')
    lantern(m, 45, 32, 14)
    lantern(m, 71, 32, 14)
    hvac(m, 90, 56, 62, 14, 18, 6)
    return m


BUILDINGS = [harborview]
