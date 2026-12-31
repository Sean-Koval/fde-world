"""Harbor Park, east and south: telecom, retail and freight."""
import math

from core import *
from kit import *


# --------------------------------------------------------------- shared parts
def pixmap(f, x, y, rows, key, glow=None):
    """Blit a little drawing: key maps a character to a colour; '.' is left alone."""
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch in key:
                f.set(x + i, y + j, key[ch])
                if glow:
                    f.glow(x + i, y + j, 1, 1, glow, .8)


def line(f, x0, y0, x1, y1, c, w=1):
    n = int(max(abs(x1 - x0), abs(y1 - y0), 1))
    for i in range(n + 1):
        t = i / n
        f.rect(int(round(x0 + (x1 - x0) * t)), int(round(y0 + (y1 - y0) * t)), w, 1, c)


def clip_glow(f, x, y, w, h):
    """Drop the glow outside this rectangle: what a canopy on its own layer hides must not shine through it."""
    out = []
    for g in f.glows:
        a, b, c, d = max(g[0], x), max(g[1], y), min(g[0] + g[2], x + w), min(g[1] + g[3], y + h)
        if c > a and d > b:
            out.append((a, b, c - a, d - b) + tuple(g[4:]))
    f.glows = out


def crate(m, x, y, z, w=8, h=7, d=7, c='w3', kind='wood'):
    """A slatted crate or a taped carton."""
    f = front_face(w, h, c)
    if kind == 'wood':
        f.frame(0, 0, f.w, f.h, dk(c, .35))
        f.hline(1, 1, f.w - 2, lt(c, .25))
        for q in range(4, f.h - 2, 4):
            f.hline(1, q, f.w - 2, dk(c, .22))
        line(f, 2, f.h - 3, f.w - 4, 2, dk(c, .30), 2)
    else:
        f.hline(0, 0, f.w, lt(c, .25))
        f.rect(f.w // 2 - 1, 0, 3, f.h, lt(c, .35))
        f.rect(2, f.h - 5, 4, 3, 'c4')
    t = top_face(w, d, lt(c, .15))
    if kind != 'wood':
        t.rect(t.w // 2 - 1, 0, 3, t.h, lt(c, .42))
    else:
        for q in range(3, t.w, 5):
            t.vline(q, 0, t.h, dk(c, .15))
    m.box(x, x + w, y, y + d, z, z + h, front=f, side=dk(c, .1), top=t, solid=z < 1, ground=False)


def disc_board(m, x, z, y, r, rim, face, rows, key, depth=1.5, glow=None):
    """A round emblem standing a little off the wall: centre (x, z), radius r in world units."""
    f = front_face(2 * r, 2 * r)
    c = 2 * r
    f.ellipse(c, c, c, c, dk(rim, .4))
    f.ellipse(c, c, c - 1, c - 1, rim)
    f.ellipse(c, c, c - 3, c - 3, dk(face, .25))
    f.ellipse(c, c + .6, c - 3.6, c - 3.6, face)
    if glow:
        k = int(c * .68)
        f.glow(int(c - k), int(c - k), 2 * k, 2 * k, glow, .20)
    pixmap(f, int(c - len(rows[0]) / 2), int(c - len(rows) / 2), rows, key, glow=glow)
    m.front(x - r, z - r, y - depth, f)
    m.cast(x - r * .8, x + r * .8, y - depth + .3, y, z - r * .8, z + r * .8)


# --------------------------------------------------------------- Redtail
HAWK = ('h..................h',
        'hh................hh',
        'hhh......hh......hhh',
        'hhhh....hhyh....hhhh',
        '.hhhhh.hhhhhh.hhhhh.',
        '..hhhhhhhwwhhhhhhh..',
        '...hhhhhwwwwhhhhh...',
        '.....hhhwwwwhhh.....',
        '.......hhwwhh.......',
        '.......rrrrrr.......',
        '......rrrrrrrr......',
        '......rr.rr.rr......',
        '......r..rr..r......')


def redtail():
    """Redtail Freight: a harbour freight shed. Three sawtooth roofs whose glass north lights glow at night, numbered
    docks (a trailer backed onto the first), a loading platform, and a two-storey brick dispatch office at the end."""
    m = Model('park_freight')
    H, Y0, Y1 = 50, 10, 82
    met = 's4'
    f = front_face(104, H)
    ribs(f, 0, 0, f.w, f.h, met)
    f.rect(0, 0, f.w, 3, 'r2')
    f.hline(0, 0, f.w, 'r3')
    f.rect(0, 14, f.w, 3, 'r2')
    f.rect(0, 19, f.w, 1, 'r2')
    f.rect(0, 84, f.w, 16, 's2')
    f.hline(0, 84, f.w, 's3')
    # dock 1: a black foam shelter round the trailer
    f.rect(6, 28, 48, 72, 'ink2')
    f.frame(6, 28, 48, 72, 's0')
    f.rect(26, 18, 11, 13, 'ink2')
    lettering(f, '1', 29, 19, 'y3')
    # docks 2 and 3
    for x, op, n in ((60, 1, '2'), (104, 0, '3')):
        f.rect(x - 2, 32, 40, 52, 's0')
        f.frame(x - 2, 32, 40, 52, 'ink2')
        f.rect(x, 34, 36, 50, 'ink2')
        k = 12 if op else 50
        for yy in range(34, 34 + k, 5):
            f.rect(x, yy, 36, 4, 's5' if op else 'c4')
            f.hline(x, yy, 36, 'white')
            f.hline(x, yy + 4, 36, 's2')
        if op:       # racks inside, lit
            f.rect(x, 46, 36, 38, mix('w0', 'ink2', .4))
            for yy in (58, 72):
                f.rect(x, yy, 36, 2, 'y0')
            for a in (0, 17, 34):
                f.rect(x + a, 46, 2, 38, 'u1')
            for a, b, w, h, c in ((3, 50, 7, 8, 'w3'), (11, 52, 5, 6, 'r2'), (20, 49, 9, 9, 'w4'), (3, 65, 9, 7, 'w4'), (21, 64, 6, 8, 'u2'), (28, 66, 5, 6, 'w3'), (4, 76, 12, 8, 'w3'), (22, 77, 10, 7, 'w4')):
                f.rect(x + a, b, w, h, c)
                f.hline(x + a, b, w, lt(c, .3))
            f.glow(x, 46, 36, 38, 'warm', .75)
        else:
            f.rect(x + 13, 78, 10, 2, 'ink2')
            f.rect(x + 5, 50, 26, 6, 'u1')
            for q in range(5, 31, 7):
                f.vline(x + q, 50, 6, 's2')
            f.glow(x + 5, 50, 26, 6, 'warm', .8)
        f.rect(x + 11, 34, 14, 12, 'ink2')
        lettering(f, n, x + 13, 35, 'y3')
        for q in range(0, 48, 8):        # hazard posts
            for a in (x - 6, x + 38):
                f.rect(a, 36 + q, 4, 8, 'y2' if (q // 8) % 2 else 'ink2')
    s = side_face(Y1 - Y0, H)
    ribs(s, 0, 0, s.w, s.h, met, pitch=4)
    s.rect(0, 0, s.w, 3, 'r2')
    s.rect(0, 14, s.w, 3, 'r2')
    s.rect(0, 84, s.w, 16, 's2')
    for q in (15, 25):
        window(s, q, 26, 7, 26, 'white', cols=1, rows=3)
    m.box(0, 104, Y0, Y1, 0, H, front=f, side=s, top=False)
    # sawtooth: slopes climb to the right, then drop as a wall of glass
    xs, R = (0, 34, 69, 104), 23
    for i in range(3):
        a, b = xs[i], xs[i + 1]
        w = b - a
        t = front_face(w, R)
        ribs(t, 0, 0, t.w, t.h, met)
        for r in range(t.h):
            for c in range(0, int(t.w * (1 - (r + 1) / t.h))):
                t.set(c, r, None)
            e = int(t.w * (1 - (r + 1) / t.h))
            t.rect(e, r, 5, 1, 'r2')
            t.rect(e, r, 1, 1, 'r3')
        t.rect(t.w - 3, 0, 3, t.h, 'r2')
        if i:      # a round louvre
            t.ellipse(t.w - 15, 30, 7, 7, 's1')
            t.ellipse(t.w - 15, 30, 6, 6, 's5')
            for q in range(26, 36, 2):
                t.hline(t.w - 20, q, 10, 's2')
        m.front(a, H, Y0, t)
        m.roof_left(a, b, Y0 - 1.5, Y1, H, H + R, roof_tex('seam', 's2', pitch=7))
        g = side_face(Y1 - Y0, R, 'white')
        for q in range(1, g.w - 2, 5):
            g.rect(q, 4, 4, g.h - 9, 'u4')
            g.rect(q, 4, 4, 9, 'u3')
            for j in range(4, g.h - 5):
                if (j + q) % 26 < 7:
                    g.rect(q, j, 4, 1, 'white')
            g.hline(q, g.h // 2, 4, 's4')
            g.glow(q, 4, 4, g.h - 9, 'warm' if (q + i) % 3 else 'win', .95 if (q * 7 + i) % 4 else .5)
        g.rect(0, 0, g.w, 3, 'r2')
        g.rect(0, g.h - 4, g.w, 4, 's5')
        m.side(b, Y0, Y1, H, H + R, g)
        for k in range(4):
            m.cast(a + w * (k + .6) / 4, b, Y0, Y1, H + R * k / 4 - 5, H + R * (k + 1) / 4 - 6, ground=k in (0, 2))
    # turbine ventilators on the slopes
    for x, y in ((21, 34), (21, 62), (56, 48), (90, 62)):
        a = 0 if x < 34 else 34 if x < 69 else 69
        z = H + R * (x - a) / 34.6
        m.cylinder(x, y, 2, z - 2, z + 4, 's3', top=False, solid=False, ground=False)
        v = Face(12, 6, 's5')
        for q in range(0, 12, 2):
            v.vline(q, 0, 6, 's2')
        m.dome(x, y, 3.4, z + 4, 4, v)
    # the hawk on the first gable, the name on the wall below
    disc_board(m, 25, H + 7, Y0, 9, 'c4', 'r1', HAWK, dict(h='c4', w='white', r='y2', y='y1'), glow='sign')
    sign(m, 'REDTAIL', 52, 40, Y0 - 1, face='r1', ink='white', rim='c4')
    # brick dispatch office
    OX0, OX1, OH = 76, 104, 44
    fo = front_face(28, OH)
    bricks(fo, 0, 0, fo.w, fo.h, 'r2', seed=3)
    fo.rect(0, 80, fo.w, 8, 'c2')
    fo.hline(0, 80, fo.w, 'c3')
    fo.rect(4, 9, 48, 22, 'c4')
    for q in (5, 21, 37):
        window(fo, q, 10, 14, 20, 'white', cols=1, rows=2, blind=.3 if q == 21 else None, glow='win' if q != 37 else 'cool')
    fo.rect(3, 31, 50, 2, 'c3')
    fo.hline(3, 33, 50, 'r0')
    door(fo, 7, 40, 26, 48, 'u1', glassy=True, frame='c4', transom=0)
    window(fo, 38, 46, 14, 26, 'white', cols=1, rows=2, sill='c4', lintel='c4')
    so = side_face(24, OH)
    bricks(so, 0, 0, so.w, so.h, 'r2', length=6)
    window(so, 3, 10, 7, 20, 'white', cols=1, rows=2, sill='c4')
    parapet_box(m, OX0, OX1, 0, 24, 0, OH, fo, so, roof='s1', rim='c4', lip=3)
    hvac(m, 86, 8, OH - 3, 12, 11, 7)
    canopy(m, 77, 94.5, -7, 0, 25.5, 2.5, 'r1', 'c4', glow='lamp')
    doorway(m, 86, 0, 0, 13, 24)
    lantern(m, 78, 34, 0, r=16)
    # the platform
    fd = front_face(44, 8, 's3')
    for q in range(-4, fd.w, 12):
        for j in range(5):
            fd.rect(q - j, j, 6, 1, 'y2')
            fd.rect(q + 6 - j, j, 6, 1, 'ink2')
    for q in (6, 34, 50, 78):
        fd.rect(q, 6, 5, 8, 'ink2')
    td = top_face(44, 14, 's4')
    td.rect(0, td.h - 2, td.w, 2, 'y2')
    for q in (3, 47):
        td.rect(q, 0, 34, 8, 's2')
        for a in range(q, q + 34, 3):
            td.vline(a, 1, 6, 's3')
    m.box(28, 72, -4, 10, 0, 8, front=fd, side='s2', top=td, solid=True, ground=False)
    crate(m, 63, -2, 8, 8, 8)
    crate(m, 64, -1.5, 16, 7, 6, 6, 'w4', 'box')
    crate(m, 31, -1, 8, 8, 6, 7, 'w4', 'box')
    # hand truck with two cartons
    ht = front_face(9, 17)
    for a in (3, 13):
        ht.rect(a, 2, 2, 28, 'r3')
    for b in (2, 10, 18):
        ht.rect(3, b, 12, 2, 'r2')
    ht.rect(4, 13, 10, 8, 'w3')
    ht.rect(4, 21, 10, 9, 'w4')
    ht.rect(8, 13, 2, 17, 'c4')
    ht.rect(2, 30, 14, 2, 's1')
    ht.rect(1, 29, 3, 5, 'ink2')
    ht.rect(14, 29, 3, 5, 'ink2')
    m.front(53, 8, -1, ht)
    m.cast(54, 61, -1, 1, 8, 24)
    # trailer backed onto dock 1, nose to the street
    tf = front_face(21, 28, 'white')
    tf.frame(0, 0, tf.w, tf.h, 's3')
    tf.rect(1, 36, tf.w - 2, 4, 'r2')
    tf.rect(1, 42, tf.w - 2, 2, 'r3')
    tf.rect(7, 4, 28, 20, 's4')      # the chiller unit
    tf.frame(7, 4, 28, 20, 's2')
    for q in range(7, 18, 2):
        tf.hline(10, q, 13, 's1')
    tf.ellipse(29, 12, 4, 4, 's1')
    tf.ellipse(29, 12, 2, 2, 's3')
    tf.rect(3, 47, 4, 3, 'y1')
    tf.rect(35, 47, 4, 3, 'y1')
    tf.rect(1, 52, tf.w - 2, 3, 's1')
    ts = side_face(24, 28, 'white')
    ts.rect(0, 36, ts.w, 4, 'r2')
    ts.rect(0, 52, ts.w, 4, 's1')
    tt = top_face(21, 24, 's5')
    for q in range(4, tt.h, 6):
        tt.hline(1, q, tt.w - 2, 's4')
    tt.frame(0, 0, tt.w, tt.h, 'white')
    m.box(4, 25, -16, 9, 7, 35, front=tf, side=ts, top=tt, solid=False, ground=True)
    m.box(5, 24, -4, 9, 1, 7, front='ink', side='ink', top=False, solid=False, ground=False)
    for x in (6, 20.5):
        m.box(x, x + 2, -12, -10, 0, 7, front='s1', side='s0', solid=False, ground=False)
        m.box(x - 1, x + 3, -13, -9, 0, 1, front='s2', side='s1', solid=False, ground=False)
    m.solid.append((4, 25, -14, 9, 0))
    # paving, bollards, lamps
    slab(m, 4, 106, -16, 10, 's4')
    for x in (74, 99):
        m.cylinder(x, -7, 1.4, 0, 9, 'y2', top='y3', ground=False)
        m.cylinder(x, -7, 1.5, 4, 6, 'ink2', top=False, solid=False, ground=False)
    lantern(m, 28, 36, Y0, r=22)
    lantern(m, 73, 36, Y0, r=22)
    return m



# --------------------------------------------------------------- dishes
def dish(m, x, y, z, r, aim=(-.45, -.62, .64), ramp=('s2', 's3', 's4', 's5', 'white'), back='s1', base=None, feed='s1', tip='r3', ribs_=8,
         mast=1.6, post='s3', bowl=1.25, cast=True):
    """A parabolic dish on a mast: centre (x, y, z), radius r, pointing along aim. The bowl is worked out pixel by pixel
    from its true shape, so it is lit like everything else. base: height the mast starts from."""
    n = np.array(aim, float)
    n /= np.linalg.norm(n)
    e1 = np.cross((0, 0, 1.0), n)
    e1 /= np.linalg.norm(e1)
    e2 = np.cross(n, e1)
    pr = lambda v: ((v[0] + v[1] * BX) * S, -(v[2] + v[1] * CY) * S)  # noqa: E731
    R = int(r * 1.5 * S) + 4
    f = Face(2 * R, 2 * R)
    a, b, nn = pr(e1 * r), pr(e2 * r), pr(n)
    # the outside of the bowl, showing past the rim
    for i in range(40):
        q = i / 39
        rr = math.sqrt(q)
        dep = (1 - q) * r * .42 + 1.2
        for k in range(int(20 + 200 * rr)):
            t = k * 2 * math.pi / int(20 + 200 * rr)
            px = R + rr * (math.cos(t) * a[0] + math.sin(t) * b[0]) - nn[0] * dep
            py = R + rr * (math.cos(t) * a[1] + math.sin(t) * b[1]) - nn[1] * dep
            f.set(int(px), int(py), back if q < .8 else dk(back, .15))
    det = a[0] * b[1] - a[1] * b[0]
    for j in range(2 * R):
        for i in range(2 * R):
            px, py = i + .5 - R, j + .5 - R
            u, v = (px * b[1] - py * b[0]) / det, (a[0] * py - a[1] * px) / det
            q = u * u + v * v
            if q > 1:
                continue
            g = n - bowl * (u * e1 + v * e2)
            lum = float(np.dot(g / np.linalg.norm(g), SUN))
            c = ramp[int(np.clip(math.floor((lum - .02) * 5.0), 0, 4))]
            rad = math.sqrt(q)
            if rad > 1 - 2.0 / (r * S):
                c = lt(ramp[4], .3) if (u * e1 + v * e2)[2] > -.2 else ramp[3]
            elif ribs_ and rad > .22 and abs((math.atan2(v, u) / (2 * math.pi) * ribs_) % 1 - .5) < .5 / (rad * r * S * 2 * math.pi / ribs_) * 1.1:
                c = dk(c, .16)
            elif r > 9 and abs(rad - .55) < .45 / (r * S):
                c = dk(c, .16)
            f.set(i, j, c)
    # the feed on its three legs
    fp = pr(n * r * .80)
    for t in (.5, 2.6, 4.71):
        line(f, R + .82 * (math.cos(t) * a[0] + math.sin(t) * b[0]), R + .82 * (math.cos(t) * a[1] + math.sin(t) * b[1]), R + fp[0], R + fp[1], feed)
    k = 2 if r > 9 else 1
    f.rect(int(R + fp[0] - k), int(R + fp[1] - k), 2 * k + 1, 2 * k + 1, tip)
    f.rect(int(R + fp[0] - k), int(R + fp[1] - k), k, k, lt(tip, .4))
    if base is not None:
        by = y + r * .45
        m.cylinder(x, by, mast, base, z, post, top=False, solid=False, ground=False)
        m.cylinder(x, by, mast + 1.6, base, base + 2, dk(post, .1), top=post, solid=False, ground=False)
    bx0, by0, bx1, by1 = f.im.getbbox()
    bx0, by1 = bx0 // 2 * 2, (by1 + 1) // 2 * 2
    g = Face(bx1 - bx0, by1 - by0)
    g.im.paste(f.im.crop((bx0, by0, bx1, by1)), (0, 0))
    g.px = g.im.load()
    m.front(x + (bx0 - R) / S, z + (R - by1) / S, y, g)
    if cast:
        m.cast(x - r * .8, x + r * .8, y + 1, y + 3, z - r * .7, z + r * .75)


COPPER = mix('y0', 'w3', .35)
COPPER_D = mix('y0', 'w1', .45)
VERD = mix('t2', 's3', .25)


def copper(f, x, y, w, h, pitch=12, seed=0, base=COPPER, row=0, streak=True):
    """Standing-seam copper sheet, some panels browner than others, green weathering run down from the top."""
    r = Rng(seed * 3 + 5)
    f.rect(x, y, w, h, base)
    for xx in range(x, x + w, pitch):
        pw = min(pitch, x + w - xx)
        for yy in range(y, y + h, row or h):
            t = r.next()
            c = lt(base, .09) if t < .28 else mix(base, 'w1', .20) if t > .72 else base
            f.rect(xx, yy, pw, min(row or h, y + h - yy), c)
            if row:
                f.hline(xx, yy, pw, lt(c, .25))
                f.hline(xx, min(y + h, yy + row) - 1, pw, mix(c, 'w0', .35))
        f.vline(xx, y, h, lt(base, .34))
        if pw > 1:
            f.vline(xx + 1, y, h, mix(base, 'w0', .42))
        if streak:
            for q in range(3, pw, 2):
                if r.next() < .5:
                    f.vline(xx + q, y, r.int(2, 7), mix(VERD, base, .25))


LEAF = ('...........ll',
        '........lllll',
        '......lllllvl',
        '....llllllvll',
        '...llllllvlll',
        '..lllvllvllll',
        '.lllllvvllll.',
        '.llllvvvvlll.',
        'lllvlvllllll.',
        'llllvvlllll..',
        'lllvvvvvlll..',
        'llvvlllllл...'.replace('л', 'l'),
        '.lvlllllll...',
        '.vlllllll....',
        '.v.llll......',
        'v............',
        'v............')


def copperleaf():
    """Copperleaf Broadband: a seamed copper drum with a great dish on its cap, a copper office floating over a timber
    and glass showroom, cable ladders down to a green street cabinet, a planted terrace."""
    m = Model('park_dish')
    Y1 = 72
    # showroom
    f = front_face(98, 24)
    boards(f, 0, 0, f.w, f.h, 'w3', pitch=6, vertical=True, seed=4)
    f.rect(0, 42, f.w, 6, 's2')
    f.hline(0, 42, f.w, 's4')
    shop_window(f, 26, 7, 40, 34, 'w1', goods=['u3', 'white', 't2', 'y2'], seed=2)
    door(f, 74, 0, 34, 48, 'w2', glassy=True, frame='w0', knob='y2')
    shop_window(f, 116, 7, 32, 34, 'w1', goods=['white', 'r3', 'u2'], seed=5)
    window(f, 154, 8, 16, 26, 'w1', cols=1, rows=2, tone='teal', sill='w4')
    s = side_face(Y1 - 10, 24)
    boards(s, 0, 0, s.w, s.h, 'w3', pitch=5, vertical=True, seed=6)
    s.rect(0, 42, s.w, 6, 's2')
    for q in (4, 13, 22):
        window(s, q, 9, 7, 26, 'w1', cols=1, rows=2, tone='teal')
    m.box(8, 106, 10, Y1, 0, 24, front=f, side=s, top='s2')
    # low copper wing with the terrace on it
    f = front_face(26, 20)
    copper(f, 0, 0, f.w, f.h, 13, 7, row=40)
    window(f, 8, 10, 24, 20, 'w0', cols=2, rows=1, glow='cool')
    s = side_face(Y1 - 10, 20)
    copper(s, 0, 0, s.w, s.h, 8, 8)
    for q in (4, 13, 22):
        window(s, q, 9, 7, 20, 'w0', cols=1, rows=1)
    parapet_box(m, 82, 108, 10, Y1, 24, 44, f, s, roof='w3', rim=mix(VERD, 's4', .2), lip=2, solid=False, ground=True)
    # the copper office, hanging out over the pavement
    OX0, OX1, OZ = 30, 92, 62
    f = front_face(OX1 - OX0, OZ - 24)
    copper(f, 0, 0, f.w, f.h, 12, 1, row=0)
    f.rect(8, 38, f.w - 14, 28, 'w0')
    for i in range(6):
        x = 11 + i * 18
        window(f, x, 40, 16, 24, 'w2', cols=1, rows=1, glow='cool' if i in (1, 4) else 'win', k=.45 if i == 2 else 1, blind=.35 if i in (2, 5) else None, plant=i == 3)
    f.hline(8, 66, f.w - 14, lt(COPPER, .4))
    f.rect(0, f.h - 4, f.w, 4, 'w1')
    s = side_face(Y1 - 2, OZ - 24)
    copper(s, 0, 0, s.w, s.h, 8, 2)
    for q in (5, 14, 23):
        window(s, q, 8, 7, 24, 'w0', cols=1, rows=1)
    parapet_box(m, OX0, OX1, 2, Y1, 24, OZ, f, s, roof=mix(COPPER, 's2', .55), rim=mix(VERD, 's4', .2), lip=3, solid=False, ground=True)
    # the drum
    DX, DY, DR, DZ = 18, 26, 18, 70
    d = Face(4 * DR + 4, DZ * S)
    copper(d, 0, 0, d.w, d.h, 7, 3, row=46)
    d.rect(0, 124, d.w, 16, 's2')
    d.hline(0, 124, d.w, 's4')
    for q in (46, 92):
        d.rect(0, q, d.w, 3, 'w1')
        d.hline(0, q, d.w, lt(COPPER, .4))
    for q in range(3):
        for j in range(3):
            x = 10 + q * 9
            d.rect(x, 97 + 0, 7, 24, 'w0')
            glass(d, x + 1, 98, 5, 22, 'blue', q, glint=False)
            d.glow(x + 1, 98, 5, 22, 'win' if q != 1 else 'cool', .9)
    # the leaf, tall on the drum
    for j, row in enumerate(LEAF):
        for i, ch in enumerate(row):
            if ch != '.':
                c = 'y3' if ch == 'l' else COPPER_D
                d.rect(14 + i * 2 + 2, 54 + j * 2 + 1, 2, 2, 'w1')
    for j, row in enumerate(LEAF):
        for i, ch in enumerate(row):
            if ch != '.':
                d.rect(14 + i * 2, 54 + j * 2, 2, 2, ('y3' if (i + j) < 13 else 'y2') if ch == 'l' else 'w1')
                d.glow(14 + i * 2, 54 + j * 2, 2, 2, 'sign', .75 if ch == 'l' else .2)
    m.cylinder(DX, DY, DR, 0, DZ, d, top=False, ground=True)
    v = Face(60, 6, VERD)
    for q in range(0, 60, 5):
        v.vline(q, 0, 6, dk(VERD, .25))
    m.cylinder(DX, DY, DR + 1.5, DZ, DZ + 3, v, top=lt(VERD, .15), solid=False)
    df = Face(60, 20, VERD)
    for q in range(0, 60, 6):
        df.vline(q, 0, 20, dk(VERD, .25))
        df.vline(q + 1, 0, 20, lt(VERD, .25))
    m.dome(DX, DY, DR - 1, DZ + 3, 6, df)
    dish(m, DX + 2, DY - 4, DZ + 23, 18, aim=(-.38, -.72, .56), base=DZ + 5, mast=2.5, ribs_=12)
    m.light(DX - 6, DY - 24, DZ + 14, 34, 'cool', .8)
    # roof: a second dish, a receiver hut, antennas
    dish(m, 72, 34, OZ + 13, 10, aim=(.35, -.72, .6), base=OZ - 3)
    hvac(m, 46, 40, OZ - 3, 13, 14, 8, 's4')
    vent(m, 40, 30, OZ - 3, 7)
    for x, y, h in ((85, 62, 24), (81, 64, 16)):
        m.cylinder(x, y, .6, OZ - 3, OZ + h, 's4', top='r3', solid=False, ground=False)
    m.fx.append(dict(type='blink', at=m.proj(85, 62, OZ + 25)))
    # terrace: plants, a rail, a small dish
    for i, (x, y) in enumerate(((95, 17), (103, 17), (104, 28), (103, 54), (96, 60))):
        bush(m, x, y, 42, 3.6, seed=i, flowers=i % 2 == 0)
    dish(m, 98, 38, 54, 6, aim=(.3, -.75, .55), base=42, mast=1, ribs_=0)
    # cable ladder down the front to the street cabinet
    t = front_face(7, 40)
    t.rect(1, 0, 12, t.h, 'ink2')
    for i, c in enumerate(('r3', 'y2', 'u3', 'white')):
        t.rect(3 + i * 2, 0, 1, t.h, c)
        t.rect(4 + i * 2, 0, 1, t.h, dk(c, .45))
    for q in range(2, t.h, 7):
        t.rect(0, q, t.w, 2, 's4')
    t.rect(0, 0, 2, t.h, 's5')
    t.rect(t.w - 2, 0, 2, t.h, 's3')
    m.box(99, 106, 8, 10, 4, 44, front=t, side='s2', top='s4', solid=False, ground=False)
    c = front_face(17, 17, 'g1')
    c.frame(0, 0, c.w, c.h, 'g0')
    c.vline(17, 0, c.h, 'g0')
    for x in (4, 21):
        for q in range(5, 12, 2):
            c.hline(x, q, 9, 'g0')
    pixmap(c, 21, 15, ('...ll', '.lll.', 'llll.', '.ll..', 'l....'), dict(l='y2'))
    c.rect(14, 18, 2, 4, 's5')
    c.rect(4, 24, 9, 5, 'y2')
    c.rect(7, 25, 3, 3, 'ink2')
    m.box(92, 109, -2, 6, 0, 2, front='s2', side='s1', top='s3', solid=False, ground=False)
    m.box(92, 109, -2, 6, 2, 19, front=c, side='g0', top='g2', solid=False, ground=False)
    m.box(91, 110, -3, 7, 18, 20, front='g2', side='g1', top='g3', solid=False, ground=False)
    m.solid.append((92, 109, -2, 6, 0))
    # name, lamps, pots
    sign(m, 'COPPERLEAF', 61, 46.5, 2, face='w0', ink='y3', rim='y1', pad=4)
    doorway(m, 53.5, 0, 10, 16, 24)
    for x in (40, 67):
        lantern(m, x - .5, 14, 10, r=20) if x == 67 else None
    m.light(53, 0, 20, 26, 'lamp', .8)
    for x, w in ((28, 13), (67, 15)):
        planter(m, x, x + w, 1, 8, h=6, c=COPPER, seed=x)
    slab(m, 3, 106, -12, 10, 'c3')
    return m



# --------------------------------------------------------------- Altamira Mobile
def lattice(w0, w1, h, n, leg, bands, k=1.0, top_in=0):
    """One face of a tapering steel mast, w0 px wide at its foot and w1 at its head, on a canvas with holes in it."""
    f = Face(w0, h)

    def tone(y):
        c = bands[min(len(bands) - 1, int(y / h * len(bands)))]
        return c if k == 1 else mix('ink2', c, k)
    edge = lambda y: (w0 - (w1 + (w0 - w1) * y / h)) / 2  # noqa: E731
    # panels get taller towards the foot
    ys, a = [0.0], 1.0
    tot = sum(1 + i * .13 for i in range(n))
    for i in range(n):
        ys.append(ys[-1] + h * (1 + i * .13) / tot)
    for i in range(n):
        ya, yb = ys[i], ys[i + 1] - 1
        la, ra, lb, rb = edge(ya), w0 - edge(ya) - 1, edge(yb), w0 - edge(yb) - 1
        for q in range(int(ya), int(yb) + 1):
            t = (q - ya) / max(1, yb - ya)
            for xa, xb in ((la, rb), (ra, lb)):
                f.set(int(round(xa + (xb - xa) * t)), q, dk(tone(q), .18))
        f.hline(int(round(la)), int(ya), int(round(ra - la)) + 1, tone(ya))
    for y in range(h):
        e = int(round(edge(y)))
        f.rect(e, y, leg, 1, lt(tone(y), .12) if k == 1 else tone(y))
        f.rect(w0 - e - leg, y, leg, 1, dk(tone(y), .22))
    return f


def mast(m, x, y, z0, z1, half0, half1, bands):
    """A square lattice mast you can see through: four leaning faces and a cable ladder up the middle."""
    h, d = z1 - z0, half0 - half1
    fh, bh = int((h + d * CY) * S), int((h - d * CY) * S)
    n = 9
    w0, w1 = int(half0 * 4), int(half1 * 4)
    m.quad((x - half0, y + half0, z0), (2 * half0, 0, 0), (0, -d, h), lattice(w0, w1, bh, n, 1, bands, .62), (0, -1, .1))
    q = side_face(2 * half0, 1).w
    m.quad((x - half0, y - half0, z0), (0, 2 * half0, 0), (d, 0, h), lattice(q, max(3, w1 // 4), h * 2, n, 1, bands, .62), (1, 0, .1))
    lad = Face(4, h * 2, 's0')
    for a in range(0, lad.h, 4):
        lad.hline(0, a, 4, 's2')
    m.front(x - 1, z0, y, lad)
    m.quad((x + half0, y - half0, z0), (0, 2 * half0, 0), (-d, 0, h), lattice(q, max(3, w1 // 4), h * 2, n, 1, bands), (1, 0, .1))
    m.quad((x - half0, y - half0, z0), (2 * half0, 0, 0), (0, d, h), lattice(w0, w1, fh, n, 2, bands), (0, -1, .1))
    for i in range(4):
        a, b = half0 - d * i / 4, z0 + h * i / 4
        for sx in (-a, a - 1):
            m.cast(x + sx, x + sx + 1, y - a, y + a, b, b + h / 4, ground=False)
    m.shadows.append((x - half0 * .7, x + half0 * .7, y - half0 * .7, y + half0 * .7, z0, z0 + h * .5))
    m.shadows.append((x - half1, x + half1, y - half1, y + half1, z0 + h * .5, z1))


def antenna(m, x, y, z, h=13, w=2.6, c='white'):
    f = front_face(w, h, c)
    f.vline(f.w - 1, 0, f.h, 's3')
    f.hline(0, 0, f.w, 's5')
    f.rect(1, f.h - 5, 2, 2, 'u2')
    m.box(x - w / 2, x + w / 2, y - 1, y + 1, z, z + h, front=f, side='s4', top='white', solid=False, ground=False, cast=False)


PEAK = ('.........................',
        '.........................',
        '.........................',
        '.........................',
        '..........w..............',
        '.........www.............',
        '........wwwww............',
        '........wwwww............',
        '.......wwbwwww...........',
        '......wbbbwwbww..........',
        '.....wbbbbbbbbbw.........',
        '.....bbbbbbbbbbb.........',
        '....bbbbbbbbbbbbb........',
        '...bbbbbbbbbbbbbbb.......',
        '..bbbbbbbbbbbbbbbbb......',
        '.bbbbbbbbbbbbbbbbbbb.....')


def altamira():
    """Altamira Mobile: a glass office with a rounded corner and a peaked glass hall like the mountain on its badge, a
    white lift tower, and a tall red-and-white lattice mast on the roof hung with aerials."""
    m = Model('park_mast')
    H, Y0, Y1 = 60, 12, 80
    fl = (0, 18, 32, 46, 60)
    # main block
    f = front_face(74, H, 'u1')
    curtain_wall(f, 0, 0, f.w, f.h - 36, 's5', cw=12, ch=28, seed=3, on=.8)
    curtain_wall(f, 0, f.h - 36, f.w, 36, 's5', cw=18, ch=36, seed=6, on=1)
    s = side_face(Y1 - Y0, H, 'u1')
    curtain_wall(s, 0, 0, s.w, s.h, 's4', cw=6, ch=28, seed=8, on=.7)
    rf = top_face(74, Y1 - Y0, 's2')
    for q in range(8, rf.h, 13):
        rf.hline(0, q, rf.w, dk('s2', .10))
    m.box(14, 88, Y0, Y1, 0, H, front=f, side=s, top=rf, solid=True)
    m.box(0.5, 88, Y1 - 2, Y1, H, H + 3, front='s4', side='s3', top='s5', solid=False, ground=False)
    # rounded glass corner
    c = Face(56, H * S, 'u1')
    curtain_wall(c, 0, 0, c.w, c.h, 's5', cw=8, ch=28, seed=5, on=.8)
    m.cylinder(14, Y0 + 14, 14, 0, H, c, top='s2', ground=True)
    m.solid.append((0, 14, Y0 + 14, Y1, 0))
    m.box(0.5, 14, Y0 + 14, Y1, 0, H, front=False, side=False, top='s2', solid=False)
    # white floor edges with a thread of blue light
    for i, z in enumerate(fl[1:]):
        o = 2 if i < 3 else 2.5
        e = front_face(74, 2.5, 'white')
        e.hline(0, e.h - 1, e.w, 'u3')
        e.glow(0, e.h - 1, e.w, 1, 'screen', .8)
        cf = Face(4, 5, 'white')
        cf.hline(0, 4, 4, 'u3')
        cf.glow(0, 4, 4, 1, 'screen', .8)
        zz = z - 1.5 + (2 if i == 3 else 0)
        m.cylinder(14, Y0 + 14, 14 + o, zz, zz + 2.5, cf, top='s5' if i < 3 else False, solid=False, ground=False)
        m.box(14, 90, Y0 - o, Y0 + 1, zz, zz + 2.5, front=e, side='s4', top='s5', solid=False, ground=False)
    m.cylinder(14, Y0 + 14, 14, H, H + 2.6, 's4', top='s2', solid=False, ground=False)
    # lift tower
    TX0, TX1, TH = 86, 110, 88
    f = front_face(TX1 - TX0, TH)
    panels(f, 0, 0, f.w, f.h, 'white', 16, 28, joint='s4')
    f.rect(0, 40, 5, f.h - 40, 'u2')
    f.rect(5, 40, 1, f.h - 40, 'u1')
    f.rect(4, 5, 40, 32, 'u1')
    f.frame(4, 5, 40, 32, 'u0')
    f.glow(5, 6, 38, 30, 'screen', .16)
    for j, row in enumerate(PEAK):
        for i, ch in enumerate(row):
            if ch != '.':
                x, y = 8 + int(i * 1.35), 8 + int(j * 1.65)
                f.rect(x, y, 2, 2, {'w': 'white', 'b': 'u3'}[ch])
                f.glow(x, y, 2, 2, {'w': 'sign', 'b': 'screen'}[ch], .95)
    for r in (4, 8, 12):         # a signal leaving the summit
        for q in range(0, 91, 2):
            t = math.radians(q)
            x, y = int(25.5 + r * math.cos(t)), int(20.5 - r * math.sin(t))
            f.rect(x, y, 2 if q > 45 else 1, 1 if q > 45 else 2, 'y2')
            f.glow(x, y, 1, 1, 'warm', .95)
    for i, y in enumerate((48, 76, 104, 132)):
        window(f, 14, y, 24, 18, 's1', cols=3, rows=1, glow='cool' if i % 2 else 'win', k=1 if i != 2 else .4)
    f.rect(0, f.h - 12, f.w, 12, 's2')
    f.hline(0, f.h - 12, f.w, 's4')
    s = side_face(56, TH)
    panels(s, 0, 0, s.w, s.h, 'white', 9, 28, joint='s4')
    s.rect(0, 14, s.w, 5, 'u2')
    s.rect(0, s.h - 12, s.w, 12, 's2')
    for i in range(5):
        for q in (5, 18):
            window(s, q, 26 + i * 28, 6, 17, 's1', cols=1, rows=1, k=1 if (i + q) % 3 else .35)
    parapet_box(m, TX0, TX1, 8, 64, 0, TH, f, s, roof='s2', rim='s5', lip=3)
    hvac(m, 92, 32, TH - 3, 13, 18, 8, 's4')
    antenna(m, 90, 14, TH - 3, 14)
    antenna(m, 104, 12, TH - 3, 14)
    # the peaked hall
    AX0, AX1, AY = 34, 66, -2
    f = front_face(32, 20, 'u1')
    curtain_wall(f, 0, 0, f.w, f.h, 'white', cw=16, ch=40, seed=2, on=1)
    door(f, 16, 0, 32, 40, 's1', glassy=True, frame='white', knob='s5')
    s = side_face(14, 20, 'u2')
    s.vline(3, 0, s.h, 'white')
    s.glow(0, 0, s.w, s.h, 'win', .7)
    m.box(AX0, AX1, AY, Y0, 0, 20, front=f, side=s, top=False, ground=False)
    g = front_face(32, 22, 'u2')
    for y in range(g.h):
        for x in range(g.w):
            q = (x + (g.h - y)) % 40
            g.set(x, y, 'u3' if q < 12 else 'u2' if q < 30 else 'u4' if q < 33 else 'u2')
    for x in (10, 21, 32, 42, 53):
        g.vline(x, 0, g.h, 'white')
    g.hline(0, 22, g.w, 'white')
    g.hline(0, g.h - 2, g.w, 'white')
    g.glow(0, 0, g.w, g.h, 'win', .8)
    gable_roof(m, AX0, AX1, AY, Y0 - 1, 20, 22, 'u3', over=2, kind='seam', wall=g, wallside='white')
    doorway(m, 50, 0, AY, 15, 20)
    m.light(50, AY - 8, 14, 26, 'lamp', .7)
    # name on the roof edge, on struts
    for x in (18, 40, 62, 84):
        m.box(x, x + 1.5, Y0 + 1, Y0 + 3, H, H + 7, front='s1', side='s0', solid=False, ground=False)
    sign(m, 'ALTAMIRA MOBILE', 45, H + 4, Y0 - 2, face='u0', ink='white', rim='u3', pad=3)
    # the mast
    MX, MY, MB, MT = 46, 50, H, 147
    m.box(MX - 13, MX + 13, MY - 13, MY + 13, MB, MB + 3, front='s3', side='s2', top='s4', solid=False, ground=False)
    mast(m, MX, MY, MB + 3, MT, 10, 3, ('r2', 'white', 'r2', 'white', 'r2', 'white', 'r2'))
    m.cylinder(MX, MY, 1, MT, MT + 17, 'white', top='s4', solid=False, ground=False)
    m.cylinder(MX, MY, 1.2, MT + 8, MT + 14, 'r2', top=False, solid=False, ground=False)
    for z, r, hh in ((MT - 26, 8, 14), (MT - 3, 7, 14)):
        t = top_face(2 * r + 4, 2 * r + 4, 's3')
        for q in range(0, t.w, 3):
            t.vline(q, 0, t.h, 's1')
        m.box(MX - r - 2, MX + r + 2, MY - r - 2, MY + r + 2, z, z + 1.5, front='s4', side='s2', top=t, solid=False, ground=False)
        for x, y in ((-r, r + 1), (r, r + 1), (r + 2, 0)):
            antenna(m, MX + x, MY + y, z + 1, hh)
        for x in (-r, 0, r):
            antenna(m, MX + x, MY - r - 2, z + 1 - (3 if x == 0 else 0), hh)
    dish(m, MX - 9, MY - 9, MB + 33, 5.5, aim=(-.5, -.8, .1), ribs_=0, tip='u2')
    dish(m, MX + 10, MY - 9, MB + 44, 4.5, aim=(.45, -.8, .1), ribs_=0, tip='u2')
    dish(m, MX - 8, MY - 7, MB + 52, 3.5, aim=(-.2, -.9, .1), ribs_=0, tip='u2')
    for x, y, z in ((MX, MY, MT + 17), (MX - 9.5, MY - 9, MT - 23), (MX + 9.5, MY - 9, MT - 23), (MX + 8, MY - 8, MB + 26)):
        lf = Face(6, 6, 'r3')
        lf.glow(0, 0, 6, 6, 'red')
        m.dome(x, y, 1.6, z, 2.4, lf, cast=False)
        m.fx.append(dict(type='blink', at=m.proj(x, y, z + 1.2)))
    # equipment huts and a cable tray
    hf = front_face(18, 13, 's5')
    hf.rect(0, 0, hf.w, 4, 'u2')
    hf.rect(4, 8, 10, 18, 's3')
    hf.frame(4, 8, 10, 18, 's2')
    for q in range(9, 20, 2):
        hf.hline(19, q, 13, 's2')
    m.box(64, 82, 40, 56, H - 3, H + 10, front=hf, side='s4', top='s4', solid=False, ground=False)
    m.box(56, 64, 47, 49, H, H + 2, front='s2', side='s1', top='s4', solid=False, ground=False)
    # street: totem, planters, paving
    t = front_face(8, 26, 'u1')
    t.rect(0, 0, t.w, 3, 'white')
    t.rect(0, t.h - 8, t.w, 8, 's2')
    for i, (r, c_) in enumerate(((2, 'white'), (4, 'u3'), (6, 'u3'))):
        for a in range(-7, 8):
            an = -math.pi / 2 + a * .12
            t.set(int(8 + r * math.cos(an)), int(16 + r * math.sin(an)), c_)
    t.rect(7, 16, 2, 10, 'white')
    t.glow(1, 4, 14, 26, 'screen', .45)
    m.box(12, 20, -6, -3, 0, 26, front=t, side='u0', top='s5', solid=True, ground=False)
    planter(m, 23, 33, 2, 9, h=6, c='s5', seed=2)
    planter(m, 68, 84, 1, 8, h=6, c='s5', seed=8)
    slab(m, 4, 110, -14, 26, 's4')
    return m



# --------------------------------------------------------------- Cairnline Outfitters
def logs(f, x, y, w, h, base='w3', pitch=8, seed=0):
    """Stacked round logs with dark chinking."""
    r = Rng(seed + 31)
    for yy in range(y, y + h, pitch):
        c = lt(base, .05) if r.next() < .35 else dk(base, .07) if r.next() < .4 else base
        for k in range(min(pitch, y + h - yy)):
            q = k / (pitch - 1)
            f.hline(x, yy + k, w, lt(c, .24) if k == 1 else c if q < .55 else dk(c, .18) if k < pitch - 1 else mix(base, 'w0', .75))
        for _ in range(max(1, w // 30)):
            a = x + r.int(0, max(0, w - 10))
            f.hline(a, yy + r.int(2, pitch - 3), min(r.int(4, 9), x + w - a), dk(c, .16))


def stones(f, x, y, w, h, seed=0, base='s3', warm='c1'):
    """Rounded field stones in mortar."""
    r = Rng(seed + 51)
    f.rect(x, y, w, h, mix('s0', 'c0', .5))
    yy = y
    while yy < y + h:
        rh = r.int(5, 8)
        xx = x - r.int(0, 5)
        while xx < x + w:
            rw = r.int(6, 13)
            c = (base, 's2', warm, 'c2', mix('s2', 'c1', .5), 's3')[r.int(0, 5)]
            for j in range(rh - 1):
                for i in range(rw - 1):
                    px, py = xx + i, yy + j
                    if not (x <= px < x + w and y <= py < y + h) or (i in (0, rw - 2) and j in (0, rh - 2)):
                        continue
                    f.set(px, py, lt(c, .28) if j == 0 else dk(c, .20) if j == rh - 2 or i == rw - 2 else c)
            xx += rw
        yy += rh


PACK = ('...kkk....', '..k...k...', '.cccccccc.', '.clllllcc.', '.cccccccc.', 'pcsssssscp', 'pcccccccdp', 'pcllllldcp', 'pclccccdcp', 'pclccccdcp', '.cldddddc.', '.cccccccc.', '..bbbbbb..')


def kayak(m, x, y, z, w=36, c='y1', h=7):
    """A kayak strapped to a roof rack, seen on its deck."""
    f = front_face(w, h)
    mid = f.h / 2
    for i in range(f.w):
        t = (i + .5) / f.w * 2 - 1
        k = (1 - abs(t) ** 2.4) ** .8 * (mid - .5)
        for j in range(f.h):
            d = (j + .5 - mid) / max(k, .6)
            if abs(d) <= 1:
                f.set(i, j, lt(c, .45) if d < -.62 else lt(c, .12) if d < -.1 else c if d < .5 else dk(c, .28))
    f.hline(5, int(mid), f.w - 10, 'white')
    f.ellipse(mid * 0 + f.w * .52, mid, 7, 3.4, dk(c, .45))
    f.ellipse(f.w * .52, mid + .3, 5.6, 2.5, 'ink2')
    f.rect(int(f.w * .52) - 5, int(mid), 3, 2, 's2')
    for q in (.24, .78):
        f.vline(int(f.w * q), 2, f.h - 4, 'ink2')
    m.front(x, z, y, f)
    m.cast(x + 4, x + w - 4, y + .5, y + 3, z + 1, z + h - 1)


def tent(m, x, y0, y1, w, h, c='y1'):
    """A ridge tent, door open, bedroll inside."""
    f = front_face(w, h)
    for j in range(f.h):
        half = (j + 1) / f.h * f.w / 2
        for i in range(int(f.w / 2 - half), int(math.ceil(f.w / 2 + half))):
            f.set(i, j, c)
        f.set(int(f.w / 2 - half), j, lt(c, .4))
        f.set(int(f.w / 2 - half) + 1, j, lt(c, .4))
        f.set(int(f.w / 2 + half) - 1, j, dk(c, .3))
        k = (j - 7) / (f.h - 7) * f.w * .24
        for i in range(int(f.w / 2 - k), int(f.w / 2 + k) + 1):
            if j > 7:
                f.set(i, j, 'w0')
        if j > 9:
            f.rect(int(f.w / 2 - k) - 2, j, 3, 1, lt(c, .25))
            f.rect(int(f.w / 2 + k), j, 3, 1, dk(c, .18))
            f.glow(int(f.w / 2 - k) + 1, j, int(2 * k) - 1, 1, 'warm', .8)
    f.rect(f.w // 2 - 5, f.h - 6, 11, 4, 't1')
    f.rect(f.w // 2 - 5, f.h - 6, 4, 4, 'c4')
    f.ellipse(f.w // 2, f.h - 14, 2, 2, 'y3')
    m.front(x, 0, y0, f)
    xm = x + w / 2
    m.roof_right(xm, x + w, y0, y1, 0, h, dk(c, .10))
    m.roof_left(x, xm, y0, y1, 0, h, lt(c, .08))
    for i in range(3):
        m.cast(x + w * i / 6, x + w - w * i / 6, y0, y1, h * i / 3, h * (i + 1) / 3 - 1)
    m.solid.append((x, x + w, y0, y1, 0))


def cairn(f, cx, base, k=1, cols=('s4', 's3', 's5', 's3', 's4')):
    """Balanced stones, the outfitter's badge."""
    y = base
    for (w, h, dx), c in zip(((22, 6, 0), (16, 5, -1), (12, 5, 1), (8, 4, 0), (4, 3, 0)), cols):
        w, h = w * k, h * k
        f.ellipse(cx + dx * k, y - h / 2, w / 2, h / 2 + .4, dk(c, .35))
        f.ellipse(cx + dx * k - .4, y - h / 2 - .5, w / 2 - .8, h / 2 - .3, c)
        f.hline(int(cx + dx * k - w * .28), int(y - h + 1), max(1, int(w * .4)), lt(c, .4))
        y -= h - .4


def cairnline():
    """Cairnline Outfitters: a timber lodge on field stone. A trussed gable with the cairn in it, a deep plank porch, a
    chimney you can climb (holds, a rope), kayaks on the roof and a tent pitched by the steps."""
    m = Model('park_gear')
    roof = mix('g1', 't1', .35)
    Y0, Y1, DK = 10, 72, 4
    WH = 43
    # body
    f = front_face(108, WH)
    logs(f, 0, 0, f.w, f.h, 'w3', seed=1)
    stones(f, 0, 64, f.w, 22, seed=2)
    f.hline(0, 63, f.w, 'w0')
    # door and right display
    f.rect(116, 24, 40, 54, 'w4')
    f.frame(116, 24, 40, 54, 'w1')
    door(f, 119, 27, 34, 51, 'g1', glassy=True, frame='w0', knob='y2', tone='teal')
    shop_window(f, 160, 30, 32, 38, 'w4', mull=1, seed=5)
    for i, (c, l) in enumerate((('r2', 'r3'), ('u1', 'u2'))):
        pixmap(f, 164 + i * 13, 49, PACK, dict(k='ink2', c=c, l=l, d=dk(c, .3), s='y2', p='ink2', b='c3'))
    clip_glow(f, 0, 44, 182, 42)
    s = side_face(Y1 - Y0, WH)
    logs(s, 0, 0, s.w, s.h, 'w3', seed=4)
    stones(s, 0, 64, s.w, 22, seed=5)
    for q in (10, 20):
        window(s, q, 26, 8, 28, 'g1', cols=1, rows=2, sill='w4')
    m.box(4, 112, Y0, Y1, 0, WH, front=f, side=s, top=False)
    # main roof, ridge across
    ym, ZE, ZR = 41, WH - 1, 69
    rf = Face(112 * S, m.slope_px(ym - 5, ZR - ZE))
    shingles(rf, roof, course=7, length=10, seed=3)
    rf.hline(0, 0, rf.w, lt(roof, .4))
    rf.rect(0, rf.h - 3, rf.w, 3, 'w1')
    m.roof_front(1, 113, 5, ym, ZE, ZR, rf)
    m.poly([(112, Y0, WH), (112, Y1, WH), (112, ym, ZR - 1)], roof_tex('slate', 'w3', pitch=60), (1, 0, 0))
    for a, b in ((5, ym), (Y1 + 1, ym)):
        p = [(113, a, ZE - 3), (113, b, ZR - 3), (113, b, ZR + .5), (113, a, ZE + .5)]
        m.poly(p if a < b else p[::-1], 'w4', (1, 0, 0))
    # wing with the trussed gable
    WX0, WX1, WY = 4, 50, -1
    f = front_face(46, 38)
    logs(f, 0, 0, f.w, f.h, 'w3', seed=8)
    stones(f, 0, 58, f.w, 18, seed=9)
    f.hline(0, 57, f.w, 'w0')
    shop_window(f, 5, 16, 82, 38, 'w4', mull=1, seed=7)
    ix, iy = 8, 19
    f.rect(ix, iy, 76, 32, mix('u0', 't0', .5))
    f.rect(ix, iy + 25, 76, 7, 'g2')
    for q in range(0, 76, 4):
        f.vline(ix + q, iy + 23 + (q // 4) % 2, 3, 'g3')
    for q, hh in ((3, 18), (66, 21), (58, 14)):        # painted firs behind
        for j in range(hh):
            f.rect(ix + q + 4 - j * 4 // hh - 1, iy + 25 - hh + j, 2 * (j * 4 // hh) + 2, 1, 'g1' if j % 4 else 'g2')
    for j in range(17):       # a dome tent
        hw = int(15 * math.sqrt(1 - ((16 - j) / 17) ** 2))
        f.rect(ix + 24 - hw, iy + 10 + j, 2 * hw, 1, 'r2')
        f.rect(ix + 24 - hw, iy + 10 + j, max(1, hw // 2), 1, 'r3')
        if j > 5:
            f.rect(ix + 25 - (j - 5) // 2, iy + 10 + j, (j - 5) // 2 * 2, 1, 'y3' if j < 14 else 'w4')
    pixmap(f, ix + 43, iy + 14, PACK, dict(k='ink2', c='y0', l='y1', d='w2', s='u1', p='ink2', b='c3'))
    f.rect(ix + 56, iy + 24, 7, 3, 'w2')
    f.rect(ix + 59, iy + 20, 4, 5, 'w3')
    for j in range(32):
        for q in (0, 1, 4):
            a = ix + 34 + (32 - j) // 2 + q
            c = f.get(a, iy + j)[:3]
            f.set(a, iy + j, mix(c, 'u3', .30))
    f.glow(ix, iy, 76, 32, 'shop', .85)
    s = side_face(Y0 + 4 - WY, 38)
    logs(s, 0, 0, s.w, s.h, 'w3', seed=8)
    m.box(WX0, WX1, WY, Y0 + 4, 0, 38, front=f, side=s, top=False, ground=False)
    RISE = 27
    g = front_face(46, RISE)
    boards(g, 0, 0, g.w, g.h, 'w2', pitch=6, vertical=True, seed=6)
    # glazing either side of the king post, then the truss
    for a, b in ((14, 30), (50, 30)):
        g.rect(a - 2, 28, b + 2, 19, 'w0')
        glass(g, a, 30, b - 2, 15, 'teal', a)
        g.glow(a, 30, b - 2, 15, 'warm', .85)
        g.vline(a + 9, 30, 15, 'w4')
        g.vline(a + 19, 30, 15, 'w4')
    for k in range(4):
        g.hline(0, g.h - 6 + k, g.w, 'w4' if k else lt('w4', .3))
    g.hline(0, g.h - 2, g.w, 'w0')
    gable_roof(m, WX0, WX1, WY, ym, 38, RISE, roof, over=4, kind='slate', wall=g, wallside='w4', seed=4)
    b = front_face(20, 20)
    b.ellipse(20, 20, 20, 20, 'w0')
    b.ellipse(20, 20, 19, 19, 'y1')
    b.ellipse(20, 20, 17, 17, 'g0')
    b.ellipse(20, 21, 16, 16, 't0')
    b.ellipse(20, 36, 14, 5, 'g1')
    b.glow(5, 6, 30, 28, 'warm', .16)
    cairn(b, 20, 34, 1.1)
    m.front(17, 40.5, WY - 5, b)
    m.cast(19, 35, WY - 4.6, WY, 43, 58)
    # porch: a plank deck, stone piers, log posts, a shallow roof
    PX0, PX1, PY = 50, 100, -7
    f = front_face(PX1 - PX0, DK, 'w1')
    f.rect(0, 0, f.w, 2, 'w4')
    t = top_face(PX1 - PX0, Y0 - PY, 'w3')
    for q in range(0, t.w, 7):
        t.vline(q, 0, t.h, 'w2')
    m.box(PX0, PX1, PY, Y0, 0, DK, front=f, side='w1', top=t, solid=True, ground=False)
    steps(m, 59, 87, PY, n=2, rise=2, run=5, c='s4')
    m.walkable([(PX0 + 1, PY, DK), (PX1 - 1, PY, DK), (PX1 - 1, Y0, DK), (PX0 + 1, Y0, DK)])
    doorway(m, 72, DK, Y0, 16, 25)
    # paddles and poles in a bin by the window
    m.box(91, 98, 4, 9, DK, DK + 6, front='w2', side='w1', top='w4', solid=True, ground=False)
    for x, c, h in ((92, 'u2', 15), (94, 'y1', 17), (96, 'r3', 14)):
        m.box(x, x + 1, 6, 7, DK + 6, DK + h, front='w4', side='w2', solid=False, ground=False, cast=False)
        m.box(x - .5, x + 1.5, 6, 7, DK + h, DK + h + 5, front=c, side=dk(c, .2), solid=False, ground=False, cast=False)
    m.light(72, 0, 20, 26, 'lamp', .8)
    m.begin_layer('porch', PY)
    ZP = 33
    fr = Face(51 * S, m.slope_px(Y0 - PY + 1, 7))
    shingles(fr, roof, course=6, length=10, seed=9)
    fr.rect(0, fr.h - 3, fr.w, 3, 'w1')
    m.roof_front(49.5, 100.5, PY - 1, Y0, ZP, ZP + 7, fr)
    bf = front_face(51, 3, 'w4')
    bf.hline(0, 5, bf.w, 'w1')
    for q in range(4, bf.w, 14):
        bf.rect(q, 2, 2, 2, 'w1')
    m.box(49.5, 100.5, PY - 1, PY + 1, ZP - 3, ZP, front=bf, side='w3', top=False, solid=False, ground=False)
    pf = Face(10, 40, 'w3')
    for q in (1, 6):
        pf.vline(q, 0, 40, 'w2')
    for x in (53, 97):
        sf = front_face(6, 10)
        stones(sf, 0, 0, sf.w, sf.h, seed=x)
        m.box(x - 3, x + 3, PY, PY + 5, 0, 10, front=sf, side='s2', top='s5', solid=False, ground=False)
        m.cylinder(x, PY + 2.5, 2, 10, ZP - 3, pf, top=False, solid=False, ground=False)
        m.solid += [(x - 3, x + 3, PY, PY + 5, DK), (x - 3, x + 3, PY, PY + 5, 0)]
        lf = front_face(4, 6, 'ink2')
        lf.rect(1, 2, 6, 8, 'y3')
        lf.glow(1, 2, 6, 8, 'lamp')
        m.box(x - 2, x + 2, PY - 1.5, PY + .5, 18, 24, front=lf, side='y1', top='ink2', solid=False, ground=False, cast=False)
        m.light(x, PY - 6, 19, 24, 'lamp', .9)
    # knee braces
    for x, sx in ((55, 1), (95, -1)):
        m.poly([(x, PY + 1, ZP - 11), (x + sx * 1.5, PY + 1, ZP - 11), (x + sx * 9, PY + 1, ZP - 3), (x + sx * 6, PY + 1, ZP - 3)][::sx], 'w4', (0, -1, 0))
    # a climbing rope looped along the eave
    rp = front_face(42, 6)
    for i in range(rp.w):
        q = (i % 28) / 28 * 2 - 1
        yy = int(1 + 8 * (1 - q * q))
        rp.rect(i, yy, 1, 2, 'r3' if (i // 2) % 3 else 'white')
        if i % 28 == 0:
            rp.rect(max(0, i - 1), 0, 3, 4, 's5')
    m.front(54, ZP - 7, PY - 1.4, rp)
    sign(m, 'CAIRNLINE', 75, ZP - .5, PY - 1.6, face='g0', ink='y3', rim='y1')
    m.end_layer()
    lantern(m, 7, 27, WY, r=18)
    lantern(m, 47.5, 27, WY, r=18)
    planter(m, 32, 47, WY - 7, WY - 1, h=5, c='w3', seed=4)
    # the climbing chimney
    CX0, CX1, CY0, CY1, CZ = 101, 115, 0, 16, 94
    f = front_face(CX1 - CX0, CZ)
    stones(f, 0, 0, f.w, f.h, seed=20)
    r = Rng(9)
    for i in range(17):
        c = ('r3', 'y2', 'u3', 't2', 'k0')[i % 5]
        x, y = 4 + r.int(0, 18), 26 + i * 9
        f.ellipse(x + 1, y + 1, 2.4, 2, 'ink2')
        f.ellipse(x, y, 2.2, 1.8, c)
        f.set(x - 1, y - 1, 'white')
    for y in range(12, f.h - 14):
        f.rect(23 + int(1.6 * math.sin(y * .07)), y, 2, 1, 'r3' if (y // 3) % 3 else 'white')
    f.ellipse(24, f.h - 12, 4, 6, 'r3')
    f.ellipse(24, f.h - 12, 2, 4, 'ink2')
    f.rect(21, 9, 6, 4, 's5')
    s = side_face(CY1 - CY0, CZ)
    stones(s, 0, 0, s.w, s.h, seed=22)
    m.box(CX0, CX1, CY0, CY1, 0, CZ, front=f, side=s, top='s1')
    m.box(CX0 - 1.5, CX1 + 1.5, CY0 - 1.5, CY1 + 1.5, CZ - 3, CZ, front='s4', side='s3', top='s5', solid=False, ground=False)
    for x in (104.5, 111):
        m.cylinder(x, 8, 2, CZ, CZ + 5, 'w2', top='ink2', solid=False, ground=False)
    m.fx.append(dict(type='smoke', at=m.proj(104, 8, CZ + 6)))
    # kayaks on a roof rack
    for x in (63, 85):
        m.box(x, x + 1.5, 21, 23, 53, 69, front='w4', side='w1', solid=False, ground=False)
    kayak(m, 56, 20, 53, 37, 'y1')
    kayak(m, 54, 20, 61.5, 37, 'r3')
    # by the steps
    tent(m, 9, -17, -7, 20, 14, 'y1')
    b = front_face(9, 13, 'w3')
    b.rect(2, 2, 14, 20, 'ink2')
    for q, c in ((4, 'y3'), (8, 'white'), (11, 'white'), (15, 't3')):
        b.hline(5, q, 8 if c != 'white' else 6, c)
    m.box(91, 100, -14, -11, 0, 13, front=b, side='w2', top='w4', solid=True, ground=False)
    bush(m, 105, -5, 0, 4.5, 3, flowers=True)
    bush(m, 112, -4, 0, 4, 5, base='g1')
    m.discs += [(105, -5, 4.5, 0), (112, -4, 4, 0)]
    slab(m, 5, 110, -20, 2, 'c3')
    return m



# --------------------------------------------------------------- Bramblecart
CART = ('hhh...................',
        '..hh..................',
        '...h....bb..bb........',
        '...hh..bBbbbBbb.gg....',
        '....h.bbbbBbbbbgggb...',
        '....hhhhhhhhhhhhhhhhhh',
        '....h..h..h..h..h..h.h',
        '....hh.h..h..h..h..hh.',
        '.....hhhhhhhhhhhhhhhh.',
        '.....h.h..h..h..h..h..',
        '.....hhhhhhhhhhhhhhh..',
        '......h...............',
        '......hh..............',
        '......hhhhhhhhhhhhhh..',
        '.......hh......hh.....',
        '.......ww......ww.....',
        '......wrrw....wrrw....',
        '......wrrw....wrrw....',
        '.......ww......ww.....')


def lockers(f, x, y, cw, ch, cols, rows, seed=0, screen=None):
    """A bank of parcel lockers, every door its own colour."""
    r = Rng(seed + 9)
    pal = ('p1', 'y1', 's5', 't2', 'k0', 'p0', 's4', 'y2', 'p1', 'u2')
    f.rect(x - 1, y - 1, cols * cw + 1, rows * ch + 1, 'ink2')
    last = None
    for j in range(rows):
        for i in range(cols):
            a, b = x + i * cw, y + j * ch
            if screen and screen[0] <= i < screen[0] + screen[2] and screen[1] <= j < screen[1] + screen[3]:
                continue
            c = pal[r.int(0, len(pal) - 1)]
            while c == last:
                c = pal[r.int(0, len(pal) - 1)]
            last = c
            f.rect(a, b, cw - 1, ch - 1, c)
            f.hline(a, b, cw - 1, lt(c, .35))
            f.vline(a, b, ch - 1, lt(c, .2))
            f.hline(a, b + ch - 2, cw - 1, dk(c, .25))
            if cw > 7:
                f.rect(a + cw - 4, b + ch // 2 - 1, 1, 3, 'ink2')
                f.hline(a + 2, b + 3, 4, dk(c, .3) if c not in ('s5', 's4') else 's2')
    if screen:
        a, b, w, h = x + screen[0] * cw, y + screen[1] * ch, screen[2] * cw - 1, screen[3] * ch - 1
        f.rect(a, b, w, h, 'ink2')
        f.rect(a + 2, b + 2, w - 4, h // 2, 'u3')
        f.rect(a + 2, b + 2, w - 4, 2, 'white')
        f.rect(a + 4, b + 6, w - 10, 2, 'p0')
        f.glow(a + 2, b + 2, w - 4, h // 2, 'screen')
        for q in range(3):
            for k in range(2):
                f.rect(a + 3 + q * 4, b + h // 2 + 5 + k * 4, 2, 2, 's4')


def bramblecart():
    """Bramblecart: an online shop's photo studio and pick-up point. A big lit studio window in a purple frame, a wall
    of parcel lockers in every colour, the berry-filled cart up on the roof and a delivery drone over its pad."""
    m = Model('park_catalog')
    wh = 'white'
    # ---- the studio block
    SH = 62
    f = front_face(44, SH, wh)
    panels(f, 0, 0, f.w, f.h, wh, 22, 31, joint='s4')
    f.rect(0, f.h - 10, f.w, 10, 'p0')
    s = side_face(64, SH)
    panels(s, 0, 0, s.w, s.h, wh, 8, 31, joint='s4')
    parapet_box(m, 0, 44, 6, 70, 0, SH, f, s, roof='s3', rim='s5', lip=3)
    # what the photographer sees: a paper sweep, a chair and a plant, softboxes, a camera
    g = front_face(34, 38, 'ink2')
    g.rect(0, 0, 68, 76, mix('p0', 'ink2', .35))
    g.rect(16, 6, 38, 50, 'k1')
    g.rect(16, 6, 38, 3, 's5')
    g.rect(14, 52, 42, 12, lt('k1', .25))
    g.rect(12, 60, 46, 8, lt('k1', .40))
    g.hline(16, 50, 38, lt('k1', .15))
    g.rect(0, 68, 68, 8, 'w2')
    g.hline(0, 68, 68, 'w3')
    g.rect(27, 44, 16, 5, 'y1')          # an armchair
    g.rect(25, 34, 5, 20, 'y1')
    g.rect(29, 34, 12, 12, 'y1')
    g.rect(29, 34, 12, 2, 'y2')
    g.rect(27, 46, 17, 7, 'y0')
    g.rect(41, 40, 4, 13, 'y1')
    g.vline(27, 54, 5, 'w1')
    g.vline(42, 54, 5, 'w1')
    g.rect(47, 52, 5, 6, 't1')           # a plant
    for a, b in ((49, 46), (46, 43), (52, 42), (49, 39)):
        g.ellipse(a, b, 2.5, 3, 'g2')
        g.ellipse(a - .5, b - 1, 1.4, 1.6, 'g3')
    for x, d in ((3, 1), (55, -1)):      # softboxes
        g.rect(x, 14, 11, 16, 's1')
        g.rect(x + 1, 15, 9, 14, 'white')
        g.rect(x + 2, 16, 7, 12, 'y3')
        g.vline(x + 5, 30, 38, 's2')
        line(g, x + 5, 60, x + 1, 69, 's2')
        line(g, x + 5, 60, x + 9, 69, 's2')
    g.rect(9, 45, 9, 6, 'ink')           # camera on its tripod
    g.rect(18, 46, 3, 4, 's2')
    g.rect(12, 43, 4, 2, 's1')
    for q in (7, 13, 18):
        line(g, 13, 51, q, 71, 's4')
    for j in range(76):
        for q in (0, 1, 2, 5):
            a = 34 + (76 - j) // 2 + q
            if a < 68:
                g.set(a, j, mix(g.get(a, j)[:3], 'u4', .28))
    g.glow(0, 0, 68, 76, 'shop', .62)
    g.glow(16, 8, 38, 58, 'shop', .82)
    for x in (4, 56):
        g.glow(x, 15, 9, 14, 'lamp')
    m.front(5, 14, 5.6, g)
    for a, b, c, d in ((2, 42, 52, 55.5), (2, 42, 10.5, 14)):
        m.box(a, b, 1, 6, c, d, front='p1', side='p0', top=lt('p1', .2), solid=False, ground=False)
    for a in (2, 39):
        m.box(a, a + 3, 1, 6, 14, 52, front='p1', side='p0', top=False, solid=False, ground=False)
    # ---- the shop: glass entry, then the locker wall; white floor over both
    X0, X1, FH = 44, 112, 60
    f = front_face(X1 - X0, FH, wh)
    panels(f, 0, 0, f.w, 48, wh, 34, 24, joint='s4')
    for i in range(5):
        window(f, 6 + i * 26, 6, 22, 16, 'p0', cols=2, rows=1, tone='sky' if i == 1 else 'blue', glow='cool' if i in (0, 3) else 'win', k=.4 if i == 2 else 1, plant=i == 4)
    f.rect(0, 48, f.w, f.h - 48, 'p0')
    door(f, 13, 66, 34, 54, 'p1', glassy=True, frame='white', knob='s5')
    f.rect(2, 68, 8, 44, 'p1')
    glass(f, 3, 69, 6, 42, 'blue')
    f.glow(3, 69, 6, 42, 'door', .8)
    s = side_face(60, FH)
    panels(s, 0, 0, s.w, s.h, wh, 8, 24, joint='s4')
    for q in (4, 13, 22):
        window(s, q, 7, 7, 15, 'p0', cols=1, rows=1)
    s.rect(0, 48, s.w, 72, 'p0')
    lockers(s, 5, 58, 5, 11, 4, 5, seed=4)
    parapet_box(m, X0, X1, 10, 70, 0, FH, f, s, roof='s3', rim='s5', lip=3)
    # locker bank standing forward of the wall
    lk = front_face(42, 32, 'ink2')
    lockers(lk, 2, 2, 10, 12, 8, 5, seed=2, screen=(3, 1, 2, 3))
    ls = side_face(7, 32, 'p0')
    m.box(70, 112, 3, 10, 0, 32, front=lk, side=ls, top='p1', ground=False)
    # a deep purple hood over the door and lockers, lit along its lip
    canopy(m, 45, 113.5, -1, 10, 34.5, 3, 'p1', 'k1', glow='lamp')
    m.light(90, -5, 26, 34, 'lamp', .6)
    m.light(60, -3, 22, 26, 'lamp', .6)
    sign(m, 'BRAMBLECART', 79, 39, 8, face='p0', ink='white', rim='k1', pad=3)
    doorway(m, 59, 0, 10, 16, 27)
    # ---- roof: the cart, skylights, drone and pad
    c = front_face(33, 29)
    key = dict(h='p1', b='p0', B='k0', g='g3', w='ink2', r='s4')
    for dx, dy, dark in ((1, 1, True), (0, 0, False)):
        for j, row in enumerate(CART):
            for i, ch in enumerate(row):
                if ch in key:
                    k = 'ink2' if dark else key[ch]
                    f_ = c
                    f_.rect(i * 3 + dx, j * 3 + dy, 3, 3, k)
                    if not dark:
                        if ch in 'hbB' and (j == 0 or CART[j - 1][i] not in 'hbB'):
                            f_.hline(i * 3, j * 3, 3, lt(k, .35))
                        f_.glow(i * 3, j * 3, 3, 3, 'sign' if ch == 'h' else 'warm', .55 if ch == 'h' else .25)
    m.front(6, SH + 1, 14, c)
    m.cast(14, 36, 14.4, 15.4, SH + 9, SH + 23)
    for x in (14, 30):
        m.box(x, x + 1.5, 15, 17, SH - 3, SH + 8, front='s1', side='s0', solid=False, ground=False)
    for y in (34, 50):
        t = top_face(30, 11, 'u2')
        for q in range(0, t.w, 10):
            t.vline(q, 0, t.h, 'white')
        t.frame(0, 0, t.w, t.h, 'white')
        t.glow(1, 1, t.w - 2, t.h - 2, 'win', .7)
        m.box(6, 36, y, y + 11, SH - 3, SH, front='s5', side='s4', top=t, solid=False, ground=False)
    PX, PY, PZ = 90, 38, FH + 2
    m.box(PX - 9, PX + 9, PY - 9, PY + 9, FH - 3, PZ - 2, front='s1', side='s0', top=False, solid=False, ground=False)
    pad = Face(68, 34, 's1')
    pad.ellipse(34, 17, 32, 16, 'y2')
    pad.ellipse(34, 17, 29, 14.5, 's1')
    for a in (26, 40):
        pad.rect(a, 9, 3, 16, 'white')
    pad.rect(28, 16, 13, 2, 'white')
    for a in range(8):
        t = a * math.pi / 4 + .39
        pad.glow(int(34 + 30.5 * math.cos(t)) - 1, int(17 + 15.2 * math.sin(t)), 3, 2, 'green')
        pad.rect(int(34 + 30.5 * math.cos(t)) - 1, int(17 + 15.2 * math.sin(t)), 3, 2, 't3')
    m.cylinder(PX, PY, 17, PZ - 2, PZ, 's4', top=pad, solid=False, ground=False)
    # the drone with a parcel under it
    DZ = PZ + 13
    crate(m, PX - 5, PY - 4, DZ - 8, 10, 8, 8, 'w4', 'box')
    for sx in (-1, 1):
        for sy in (-1, 1):
            ax, ay = PX + sx * 11, PY + sy * 11
            m.poly([(PX, PY - 1, DZ + 1.6), (PX, PY + 1, DZ + 1.6), (ax, ay + 1, DZ + 1.6), (ax, ay - 1, DZ + 1.6)], 's1', (0, 0, 1))
            m.box(ax - 1, ax + 1, ay - 1, ay + 1, DZ, DZ + 3, front='p0', side='p0', solid=False, ground=False, cast=False)
            m.cylinder(ax, ay, 6, DZ + 3, DZ + 3.6, 's4', top='s5', solid=False, ground=False)
            m.cylinder(ax, ay, 1.2, DZ + 3.6, DZ + 4.4, 'p0', top='p1', solid=False, ground=False, cast=False)
            m.fx.append(dict(type='spin', at=m.proj(ax, ay, DZ + 4.4), r=5.5, ky=.5, n=2, rate=14, c=['s2']))
    bd = front_face(8, 4, 'p1')
    bd.hline(0, 0, bd.w, 'k1')
    bd.rect(5, 3, 6, 3, 'u3')
    bd.glow(5, 3, 6, 3, 'screen')
    m.box(PX - 4, PX + 4, PY - 5, PY + 5, DZ, DZ + 4, front=bd, side='p0', top='white', solid=False, ground=False)
    m.fx.append(dict(type='blink', at=m.proj(PX, PY, DZ + 4), tint=0x8fdcc3))
    hvac(m, 50, 44, FH - 3, 14, 16, 8, 's4')
    vent(m, 53, 30, FH - 3, 6)
    # ---- street: parcels, a courier robot, brambles
    crate(m, 101, -8, 0, 9, 8, 7, 'w3', 'box')
    crate(m, 102, -7, 8, 7, 6, 5, 'w4', 'box')
    crate(m, 93, -9, 0, 7, 5, 6, 'w4', 'box')
    rb = front_face(12, 9, 'white')
    rb.rect(0, 12, 24, 6, 'p1')
    rb.rect(4, 3, 16, 6, 'ink2')
    for q in (7, 15):
        rb.rect(q, 4, 2, 3, 't3')
        rb.glow(q, 4, 2, 3, 'green')
    m.box(75, 87, -12, -3, 3, 12, front=rb, side='s4', top='s5', solid=False, ground=False)
    for x in (76, 83):
        m.box(x, x + 3, -12.5, -9, 0, 4, front='ink2', side='ink', top='s0', solid=False, ground=False)
    m.solid.append((75, 87, -12, -3, 0))
    m.box(86, 86.6, -4, -3.4, 12, 22, front='s2', solid=False, ground=False, cast=False)
    fl = front_face(5, 4, 'y1')
    m.front(81.6, 18, -3.6, fl)
    planter(m, 3, 40, -4, 3, h=6, c='s5', seed=6)
    slab(m, 3, 112, -14, 10, 's4')
    return m


# --------------------------------------------------------------- Ostrander Customs
ANCHOR = ('.....aaa.....',
          '.....a.a.....',
          '.....aaa.....',
          '......a......',
          '...aaaaaaa...',
          '...aaaaaaa...',
          '......a......',
          '......a......',
          '......a......',
          '......a......',
          'a.....a.....a',
          'aa....a....aa',
          'aaa...a...aaa',
          '.aa...a...aa.',
          '..aaa.a.aaa..',
          '...aaaaaaa...',
          '.....aaa.....')


def arched(f, x, y, w, h, **kw):
    """A sash with a properly round head: the frame follows the arch inside as well as out."""
    window(f, x, y, w, h, 'white', arch=True, lintel='c4', **kw)
    r = w / 2
    for j in range(int(r)):
        for i in range(w):
            d = math.hypot(i + .5 - r, j + .5 - r)
            if r - 3 < d <= r:
                f.set(x + i, y + j, 'ink2' if d > r - 1 else 'white')
                f.glow(x + i, y + j, 1, 1, 'win', 0.0)
    for i in range(3, w - 3):          # a transom bar at the springing
        f.set(x + i, y + int(r), 'white')


def carved(f, x, y, rows, stone, k=1):
    """A carving: the shape raised out of the stone, lit above and shaded under."""
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch != '.':
                f.rect(x + i * k + 1, y + j * k + 1, k, k, dk(stone, .5))
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch != '.':
                f.rect(x + i * k, y + j * k, k, k, 'white')


def stamp(f, cx, cy, r, stone, c):
    """A carved customs stamp: a ring with a scalloped rim and a bar across it."""
    for i in range(12):
        a = i * math.pi / 6
        f.ellipse(cx + r * math.cos(a), cy + r * math.sin(a), 1.6, 1.6, dk(stone, .35))
    f.ellipse(cx, cy, r, r, dk(stone, .35))
    f.ellipse(cx, cy, r - 1, r - 1, lt(stone, .35))
    f.ellipse(cx, cy, r - 2.4, r - 2.4, c)
    f.rect(int(cx - r), int(cy - 1), int(2 * r), 3, lt(stone, .45))


def flag(kind, w=5, h=4):
    """Signal flags, painted flat."""
    f = front_face(w, h, 'white')
    W, H = f.w, f.h
    if kind == 0:
        f.rect(0, 0, W // 2, H, 'r2')
    elif kind == 1:
        f.rect(0, 0, W, H, 'u1')
        f.rect(3, 2, W - 6, H - 4, 'white')
    elif kind == 2:
        f.rect(0, 0, W, H, 'y2')
        f.ellipse(W / 2, H / 2, 2.2, 2.2, 'ink2')
    elif kind == 3:
        f.rect(0, 0, W, 3, 'u1')
        f.rect(0, H - 3, W, 3, 'u1')
        f.rect(0, 3, W, H - 6, 'r3')
    elif kind == 4:
        f.rect(0, 0, W, H, 'r2')
        f.rect(W // 2 - 1, 0, 2, H, 'y2')
        f.rect(0, H // 2 - 1, W, 2, 'y2')
    else:
        f.rect(0, 0, W, H, 'u1')
        f.rect(0, 0, W // 2, H, 'y2')
    return f


def ostrander():
    """Ostrander Customs: the harbour's old stone customs house. Pediment with a carved anchor, arched windows, a round
    lookout with a signal mast dressed in flags, and a gantry gate at the side where blue containers pass through."""
    m = Model('park_customs')
    st = 'c3'
    X0, X1, Y0, Y1, B, H = 27, 100, 10, 71, 6, 48
    # plinth
    f = front_face(X1 - X0 + 2, B)
    ashlar(f, 0, 0, f.w, f.h, 'c1', bh=6, bw=22, seed=2)
    m.box(X0 - 1, X1 + 1, Y0 - 1, Y1 + 1, 0, B, front=f, side='c1', top='c3')

    def wall(w, wins, seed):
        """Rusticated ground floor, smooth floor above."""
        f = front_face(w, H)
        ashlar(f, 0, 0, f.w, 46, st, seed=seed, bh=12, bw=30)
        ashlar(f, 0, 46, f.w, f.h - 46, 'c2', seed=seed + 1, bh=8, bw=20, joint=dk('c2', .34))
        return f
    f = wall(X1 - X0, None, 4)
    for x in (4, 126):
        arched(f, x, 58, 18, 32, cols=2, rows=2, sill='c4')
        window(f, x, 12, 18, 26, 'white', cols=2, rows=2, lintel='c4', sill='c4', curtain='r2' if x > 50 else None)
    s = side_face(Y1 - Y0, H)
    ashlar(s, 0, 0, s.w, 46, st, seed=6, bh=12, bw=14)
    ashlar(s, 0, 46, s.w, s.h - 46, 'c2', seed=7, bh=8, bw=10)
    for q in (3, 12, 21):
        window(s, q, 56, 7, 32, 'white', cols=1, rows=3, sill='c4')
        window(s, q, 12, 7, 26, 'white', cols=1, rows=2, sill='c4')
    m.box(X0, X1, Y0, Y1, B, B + H, front=f, side=s, top=False, solid=False, ground=True)
    band(m, X0, X1, Y0, Y1, B + 25, 2, 'c4')
    cornice(m, X0, X1, Y0, Y1, B + H, 'c4', out=2)
    hip_roof(m, X0, X1, Y0, Y1, B + H + 3, 15, 's1', over=1.5, seed=3)
    # the front pavilion
    PX0, PX1, PY = 36, 92, 3
    f = wall(PX1 - PX0, None, 9)
    for i, x in enumerate((10, 82)):
        arched(f, x, 56, 20, 34, cols=2, rows=2, sill='c4')
    f.rect(36, 52, 40, 44, 'c3')
    door(f, 41, 56, 30, 40, 'u1', knob='y2', frame='c4', transom=0, glassy=True)
    # upper floor: three arched lights between pilasters
    for i, x in enumerate((14, 45, 76)):
        arched(f, x, 7, 22, 26, cols=2, rows=1, glow='win' if i != 2 else 'cool', k=1 if i != 0 else .8)
    for x in (2, 38, 69, 104):
        f.rect(x, 2, 6, 32, 'c4')
        f.vline(x, 2, 32, 'white')
        f.vline(x + 5, 2, 32, 'c1')
        f.rect(x - 1, 0, 8, 3, 'c4')
    s = side_face(Y0 - PY, H, 'c2')
    pf = front_face(PX1 - PX0, B)
    ashlar(pf, 0, 0, pf.w, pf.h, 'c1', bh=6, bw=22, seed=5)
    m.box(PX0, PX1, PY, Y0 + 6, 0, B, front=pf, side='c1', top='c3', solid=True, ground=False)
    m.box(PX0, PX1, PY, Y0, B, B + H, front=f, side=s, top=False, solid=False, ground=False)
    cornice(m, PX0, PX1, PY, Y0 + 2, B + H, 'c4', out=2)
    g = front_face(PX1 - PX0, 16, 'c3')
    g.rect(0, 0, g.w, g.h, 'c1')
    g.hline(0, g.h - 1, g.w, 'c0')
    carved(g, 49, 11, ANCHOR, 'c0', 1)
    for x, c in ((33, 'r2'), (78, 'u2')):
        stamp(g, x, 23, 6, 'c3', c)
    gable_roof(m, PX0, PX1, PY, 34, B + H + 3, 16, 's1', over=2.5, kind='slate', wall=g, wallside='c4', seed=2)
    sign(m, 'OSTRANDER', 64, B + 24, PY - .5, face='u1', ink='white', rim='y1', pad=4)
    doorway(m, 64, B, PY, 14, 20)
    # steps with iron rails and lamps
    steps(m, 50, 78, PY, n=3, rise=2, run=4.5, c='c4')
    for x in (49, 79):
        rail_side(m, x, PY - 13, PY, 0, B, h=9, c='s0', top='s3', pitch=3.4)
        m.cylinder(x, PY - 14, 1, 0, 17, 's1', top=False, solid=True, ground=False)
        lf = Face(12, 8, 'y3')
        lf.glow(0, 0, 12, 8, 'lamp')
        m.dome(x, PY - 14, 2.6, 19, 2.8, lf, half=False)
        m.light(x, PY - 16, 19, 26, 'lamp', .8)
    # the lookout and its mast
    CX, CY_, CZ = 64, 41, B + H + 13
    d = Face(40, 28, 'c4')
    for i in range(0, 40, 8):
        d.rect(i + 1, 5, 6, 16, 'u0')
        d.rect(i + 2, 6, 4, 14, 'u2')
        d.set(i + 3, 8, 'u4')
        d.set(i + 4, 7, 'u4')
        d.glow(i + 2, 6, 4, 14, 'lamp', .9)
    m.cylinder(CX, CY_, 12, CZ - 3, CZ + 2, 'c3', top='c4', solid=False, ground=False)
    m.cylinder(CX, CY_, 10, CZ + 2, CZ + 15, d, top=False, solid=False)
    m.cylinder(CX, CY_, 12, CZ + 15, CZ + 17, 'c4', top='c4', solid=False, ground=False)
    df = Face(48, 24, 't2')
    for i in range(0, 48, 6):
        df.vline(i, 0, 24, 't1')
        df.vline(i + 1, 0, 24, 't3')
    m.dome(CX, CY_, 10.5, CZ + 17, 9, df)
    M0, M1 = CZ + 25, 110
    m.cylinder(CX, CY_, 1.1, M0, M1, 'white', top='y2', solid=False, ground=False)
    m.dome(CX, CY_, 1.6, M1, 2, 'y2', cast=False)
    m.box(CX - 19, CX + 19, CY_ - .8, CY_ + .8, M1 - 9, M1 - 7.6, front='w4', side='w3', top='w4', solid=False, ground=False)
    # flags on their halyards, from the yardarms down to the roof
    for sx in (-1, 1):
        for i in range(3):
            fx, fz = CX + sx * (18.5 - i * 1.0), M1 - 16 - i * 7
            m.front(fx - (6 if sx > 0 else 0), fz, CY_ - 1.2, flag((i * 2 + (1 if sx > 0 else 0)) % 6, 6, 5))
        a, b = (CX + sx * 18.4, M1 - 9), (CX + sx * 13.5, M1 - 40)
        w = abs(a[0] - b[0])
        hf = front_face(w + 1, a[1] - b[1])
        line(hf, (hf.w - 2 if sx > 0 else 0), 0, (0 if sx > 0 else hf.w - 2), hf.h - 1, 's1')
        m.front(min(a[0], b[0]) - .5, b[1], CY_ - 1, hf)
    m.fx.append(dict(type='flag', at=m.proj(CX + 1, CY_, M1 - 1), c=['u1', 'white']))
    chimney(m, 88, 50, 58, 80, 7, 7, 'c1', pots=2)
    # ---- the container gate
    def container(x0, y0, y1, z, c, w=20, h=20, text=None):
        f = front_face(w, h, c)
        f.frame(0, 0, f.w, f.h, dk(c, .35))
        f.vline(f.w // 2, 0, f.h, dk(c, .5))
        for q in (6, 13, f.w - 14, f.w - 7):
            f.vline(q, 2, f.h - 4, 's4')
            f.rect(q - 1, f.h // 2 + 4, 3, 2, 's5')
        for q in (9, f.h - 12):
            f.hline(2, q, f.w - 4, dk(c, .22))
        f.rect(f.w // 2 + 3, 12, 9, 5, 'white')
        f.hline(f.w // 2 + 4, 14, 6, 's1')
        for a in (0, f.w - 4):
            for b in (0, f.h - 3):
                f.rect(a, b, 4, 3, 's3')
        t = top_face(w, y1 - y0, lt(c, .12))
        for q in range(2, t.h, 3):
            t.hline(2, q, t.w - 4, dk(c, .12))
        t.frame(0, 0, t.w, t.h, c)
        s = side_face(y1 - y0, h, c)
        for q in range(0, s.w, 2):
            s.vline(q, 0, s.h, dk(c, .22))
        m.box(x0, x0 + w, y0, y1, z, z + h, front=f, side=s, top=t)
    container(3, 14, 58, 0, 'u2')
    container(3, 20, 62, 20, 'r3')
    GX0, GX1, GY = 0, 26, 2
    for x in (GX0, GX1 - 4):
        pf = front_face(4, 34)
        for j in range(pf.h):
            for i in range(pf.w):
                pf.set(i, j, 'y2' if ((i + j) // 5) % 2 else 'ink2')
        m.box(x, x + 4, GY, GY + 5, 0, 34, front=pf, side='y0', top='y2', solid=True, ground=False)
    bm = front_face(GX1 - GX0 + 1, 7, 'u1')
    bm.frame(0, 0, bm.w, bm.h, 'u0')
    bm.hline(0, 0, bm.w, 'u3')
    small_text(bm, 'ENTRY', 5, 5, 'white')
    for x, c, k in ((37, 'g3', 'green'), (45, 'r1', None)):
        bm.ellipse(x + 2, 7, 3, 3, 'ink2')
        bm.ellipse(x + 2, 7, 2, 2, c)
        if k:
            bm.glow(x, 5, 4, 4, k)
    m.box(GX0 - .5, GX1 + .5, GY - 1, GY + 6, 34, 41, front=bm, side='u0', top='u2', solid=False, ground=False)
    br = front_face(20, 3)
    for i in range(br.w):
        for j in range(4):
            br.set(i, j + 1, 'r2' if (i // 5) % 2 else 'white')
    m.front(3, 10, GY + 1, br)
    m.solid.append((3, 23, GY, GY + 4, 0))
    m.box(3, 6, GY - 1, GY + 3, 0, 11, front='r2', side='r1', top='r3', solid=True, ground=False)
    # an anchor on a block, by the steps
    m.box(86, 100, -6, 2, 0, 4, front='c2', side='c1', top='c4', solid=True, ground=False)
    a = front_face(13, 17)
    for dx, dy, c in ((1, 1, 'ink'), (0, 0, 's1')):
        for j, row in enumerate(ANCHOR):
            for i, ch in enumerate(row):
                if ch != '.':
                    a.rect(i * 2 + dx, j * 2 + dy, 2, 2, c)
                    if not dx and (j == 0 or ANCHOR[j - 1][i] == '.'):
                        a.hline(i * 2, j * 2, 2, 's4')
    m.front(86.5, 4, -2, a)
    m.cast(90, 96, -2, 0, 4, 20)
    planter(m, 34, 45, -7, 0, h=5, c='c2', seed=3)
    slab(m, 3, 100, -12, 16, 'c3')
    return m


BUILDINGS = [redtail, copperleaf, altamira, cairnline, bramblecart, ostrander]
