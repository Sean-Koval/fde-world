"""Health Row."""
from core import *
from kit import *


def brightwater():
    """Brightwater Family Clinics: white render and warm timber, a steep green-grey gable, a deep canopy on posts, a ramp."""
    m = Model('co_brightwater')
    # main gabled wing at right, low flat timber wing at left (pharmacy)
    W0, W1 = 38, 104
    f = front_face(38, 34)
    boards(f, 0, 0, f.w, f.h, 'w3', pitch=6, vertical=True, seed=1)
    shop_window(f, 10, 18, 50, 34, 'white', goods=['t2', 'white', 'r3', 'u3', 'y2'])
    f.rect(14, 4, 42, 11, 't1')
    small_text(f, 'PHARMACY', 15, 7, 'white')
    s = side_face(56, 34, 'w2')
    parapet_box(m, 0, 38, 12, 68, 0, 34, f, s, roof='g2', rim='s5', lip=3)
    for i in range(7):
        bush(m, 7 + i * 4.5, 24 + (i * 17) % 34, 31, 3.2, seed=i, flowers=True)
    # gabled wing
    H = 38
    f = front_face(66, H, 'c4')
    plaster(f, 0, 0, f.w, f.h, 'c4', 2)
    window(f, 8, 10, 26, 50, 'w3', tone='teal', cols=2, rows=3, sill='w4', plant=True)
    window(f, 98, 10, 26, 50, 'w3', tone='teal', cols=2, rows=3, sill='w4', plant=True)
    door(f, 48, 22, 36, 54, 't1', glassy=True, frame='w2', tone='teal', transom=10)
    s = side_face(64, H)
    boards(s, 0, 0, s.w, s.h, 'w3', pitch=5, vertical=True, seed=4)
    for q in (4, 14, 24):
        window(s, q, 22, 6, 32, 'white', tone='teal', cols=1, rows=2, sill='w4')
    m.box(W0, W1, 6, 70, 0, H, front=f, side=s, top=False)
    g = front_face(66, 30)
    boards(g, 0, 0, g.w, g.h, 'w3', pitch=6, vertical=True, seed=8)
    emblem_disc(g, 66, 36, 13, 't2', 'white')
    for q in range(-7, 8):
        g.rect(65, 36 + q, 3, 1, 't1')
    for (dx, dy) in ((3, -3), (4, -4), (5, -5), (6, -5), (4, -2), (5, -3), (-2, -1), (-3, -2), (-4, -3), (-5, -3), (-3, 0), (-4, -1)):
        g.rect(66 + dx, 36 + dy, 2, 1, 't2')
    gable_roof(m, W0, W1, 6, 70, H, 30, 's1', over=4, kind='slate', wall=g, wallside='white')
    chimney(m, 84, 46, 40, 74, 7, 7, 'c1', pots=1)
    doorway(m, 71, 0, 6, 18, 27)
    # canopy on timber posts, sorted on its own
    sign(m, 'BRIGHTWATER', 71, 41, 6, face='white', ink='t0', rim='t1')
    m.begin_layer('canopy', -12)
    canopy(m, 50, 92, -14, 6, 34, 3, 'w2', 'w4', posts=[(52, -12), (90, -12)], glow='lamp')
    m.end_layer()
    m.light(71, -2, 30, 24, 'lamp', .8)
    planter(m, 40, 50, -2, 5, h=5, c='w4', seed=3)
    planter(m, 92, 102, -2, 5, h=5, c='w4', seed=5)
    m.walkable([(60, -14, 0), (82, -14, 0), (82, 6, 0), (60, 6, 0)])
    return m


BUILDINGS = [brightwater]
