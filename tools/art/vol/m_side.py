"""Outside the city blocks: the Spire, the harbour, the design guild, the railway, and the houses and shops of the streets."""
import math

from core import *
from kit import *


# ---------------------------------------------------------------- shared parts
def lancet(f, x, y, w, h, frame='c4', tone='blue', glow='warm', k=1.0, seed=0, bar=True, trim=1):
    """A pointed window. x, y, w, h in art px, frame included."""
    a = w * .866
    for j in range(h):
        v = a - j - .5
        half = w / 2 if v <= 0 else max(0, math.sqrt(max(0, w * w - v * v)) - w / 2)
        x0, x1 = int(round(x + w / 2 - half)), int(round(x + w / 2 + half))
        if x1 <= x0:
            continue
        f.hline(x0, y + j, x1 - x0, frame)
        g0, g1 = x0 + trim, x1 - trim
        if g1 > g0 and j >= trim + 1:
            g = GLASS[tone]
            f.hline(g0, y + j, g1 - g0, g[0] if j < trim + 3 else g[1] if j < h * .7 else mix(g[1], g[2], .5))
            f.set(g0, y + j, g[0])
            f.glow(g0, y + j, g1 - g0, 1, glow, k)
    if w >= 9:
        for j in range(int(h * .35), h - 2):
            q = x + w // 4 + (h - j) // 3
            if x + trim < q < x + w - trim:
                f.set(q, y + j, GLASS[tone][3])
    if bar and w >= 7:
        f.vline(x + w // 2, y + int(a * .6), h - int(a * .6), frame)
        for yy in range(y + int(a), y + h - 3, 9):
            f.hline(x + trim, yy, w - 2 * trim, frame)
    f.rect(x - 1, y + h, w + 2, 2, frame)


def pyramid(m, x0, x1, y0, y1, z0, z1, base='s1', seed=0, kind='slate', cast=True):
    """A four-sided roof coming to a point."""
    xm, ym = (x0 + x1) / 2, (y0 + y1) / 2
    t = roof_tex(kind, base, pitch=6, seed=seed)
    H = z1 - z0
    m.poly([(x0, y0, z0), (x1, y0, z0), (xm, ym, z1)], t, (0, -H, ym - y0))
    m.poly([(x1, y0, z0), (x1, y1, z0), (xm, ym, z1)], t, (H, 0, x1 - xm))
    m.poly([(x0, y0, z0), (x0, y1, z0), (xm, ym, z1)], t, (-H, 0, xm - x0))
    if cast:
        for i in range(4):
            q = i / 4 + .08
            m.cast(x0 + (xm - x0) * q, x1 - (x1 - xm) * q, y0 + (ym - y0) * q + .6, y1 - (y1 - ym) * q, z0 + H * i / 4 - .8, z0 + H * (i + 1) / 4 - H * .12, ground=i in (0, 2))


def pinnacle(m, x, y, w, z0, z1, h, c, tip='y2'):
    m.box(x - w / 2, x + w / 2, y - w / 2, y + w / 2, z0, z1, front=c, side=dk(c, .06), top=lt(c, .2), solid=False, ground=False)
    m.box(x - w / 2 - .5, x + w / 2 + .5, y - w / 2 - .5, y + w / 2 + .5, z1 - 1.5, z1, front=lt(c, .3), side=c, top=lt(c, .3), solid=False, ground=False, cast=False)
    m.cone(x, y, w * .55, z1, z1 + h, lt(c, .08), cast=False)
    if tip:
        m.dome(x, y, .9, z1 + h, .9, tip, half=False, cast=False)


def flame(m, x, y, z, k=1.0):
    """Fire in a bowl."""
    a = Face(4, 8, 'y1')
    a.rect(0, 5, 4, 3, 'y2')
    a.glow(0, 0, 4, 8, 'warm')
    m.dome(x, y, 2.5 * k, z, 4.4 * k, a, cast=False)
    b = Face(4, 4, 'y3')
    b.glow(0, 0, 4, 4, 'lamp')
    m.dome(x - .2, y - 1.6 * k, 1.5 * k, z, 2.8 * k, b, cast=False)
    m.dome(x + .8 * k, y, .8 * k, z + 3.6 * k, 2.4 * k, a, cast=False)
    for q in m.prims[-3:]:
        q['unlit'] = True


def ball(m, x, y, z, r, c, glow=None, k=1.0):
    f = Face(4, 4, c)
    if glow:
        f.glow(0, 0, 4, 4, glow, k)
    m.dome(x, y, r, z, r, f, half=False, cast=False)


def quoins(f, x, w, c, side='l', step=10):
    """Alternate long and short corner stones."""
    for i, yy in enumerate(range(0, f.h, step)):
        ww = w if i % 2 == 0 else w - 3
        a = x if side == 'l' else x + w - ww
        f.rect(a, yy, ww, step - 1, c)
        f.hline(a, yy, ww, lt(c, .3))
        f.hline(a, yy + step - 1, ww, dk(c, .3))


def hips(m, x0, x1, y0, y1, z0, rise, c, over=2, ridge=None, t=1.6):
    """Ridge tiles down the hips and along the top of a kit hip_roof made with the same numbers."""
    x0, x1, y0, y1 = x0 - over, x1 + over, y0 - over, y1 + over
    ym = (y0 + y1) / 2
    ins = ridge if ridge is not None else (y1 - y0) / 2
    n = (0, -rise, ym - y0)
    e = .5
    for (a, b, s) in ((x0, x0 + ins, 1), (x1, x1 - ins, -1)):
        q = [(a - s * .6, y0 - e, z0 + .2), (a + s * t, y0 - e, z0 + .2), (b + s * t, ym - e, z0 + rise + .4), (b - s * .6, ym - e, z0 + rise + .4)]
        m.poly(q if s > 0 else q[::-1], c, n)
    if x1 - x0 > 2 * ins + 1:
        m.box(x0 + ins - .5, x1 - ins + .5, ym - 1, ym + 1, z0 + rise - .4, z0 + rise + 1, front=c, side=dk(c, .1), top=lt(c, .2), solid=False, ground=False, cast=False)


def bench(m, x0, x1, y, c='w3', leg='s0'):
    for a in (x0 + 1, x1 - 2.5):
        m.box(a, a + 1.5, y, y + 5, 0, 5, front=leg, solid=False, ground=False)
    m.box(x0, x1, y, y + 5, 5, 6, front=c, side=dk(c, .1), top=lt(c, .15), solid=False, ground=False)
    f = front_face(x1 - x0, 5, c)
    f.hline(0, 0, f.w, lt(c, .3))
    f.rect(0, 4, f.w, 2, dk(c, .45))
    f.hline(0, 6, f.w, lt(c, .2))
    m.box(x0, x1, y + 4.5, y + 5.5, 7, 12, front=f, side=dk(c, .1), top=lt(c, .2), solid=False, ground=False)
    m.solid.append((x0, x1, y, y + 6, 0))


def crate(m, x, y, z, w, h, d=7, c='w3', solid=None):
    f = front_face(w, h, c)
    for q in range(3, f.h, 4):
        f.hline(0, q, f.w, dk(c, .3))
    f.frame(0, 0, f.w, f.h, dk(c, .35))
    f.hline(1, 1, f.w - 2, lt(c, .25))
    m.box(x, x + w, y, y + d, z, z + h, front=f, side=dk(c, .1), top=lt(c, .12), solid=z < 1 if solid is None else solid, ground=False)


def barrel(m, x, y, z=0, r=4, h=10, c='w3', top=None):
    f = Face(int(4 * r), h * 2, c)
    for q in range(0, f.w, 3):
        f.vline(q, 0, f.h, dk(c, .22))
    for q in (2, f.h // 2, f.h - 4):
        f.hline(0, q, f.w, 's1')
        f.hline(0, q + 1, f.w, 's0')
    m.cylinder(x, y, r, z, z + h, f, top=top or lt(c, .1), solid=z < 1, ground=False)


def slant(m, x0, z0, x1, z1, y, t, c, d=1.0):
    """A straight bar in the plane of the front, t thick, from (x0, z0) to (x1, z1): handrails, signal stays, wires."""
    if x1 < x0:
        x0, z0, x1, z1 = x1, z1, x0, z0
    m.poly([(x0, y, z0), (x1, y, z1), (x1, y, z1 + t), (x0, y, z0 + t)], c, (0, -1, 0))


def ring_px(f, cx, cy, r, c1='white', c2='r2'):
    """A life ring."""
    for j in range(-r - 1, r + 2):
        for i in range(-r - 1, r + 2):
            q = math.hypot(i + .5, j + .5)
            if r * .5 <= q <= r:
                a = math.degrees(math.atan2(j, i)) % 90
                f.set(cx + i, cy + j, c2 if a < 26 or a > 64 else c1)
            elif r < q <= r + .9:
                f.set(cx + i, cy + j, 's0')


# --------------------------------------------------------------------- The Spire
def spire():
    """Sixty floors of violet stone: gothic below, observatory above, one golden light at the tip."""
    m = Model('spire')
    st = mix('s3', 'p1', .24)
    hi = mix('s5', 'p1', .16)
    lo = mix('s2', 'p0', .30)
    sl = mix('p0', 'p1', .35)
    R = Rng(60)

    def shaft(f, h_px, cols, pitch=11, top=6, bottom=0, seed=0, ribs_at=(), ww=4, wh=7, k=.95):
        """Storey after storey of slits: this is what makes it sixty floors."""
        for rx in ribs_at:
            f.rect(rx - 2, 0, 4, f.h, lt(st, .16))
            f.vline(rx - 2, 0, f.h, lt(st, .42))
            f.vline(rx + 2, 0, f.h, dk(st, .30))
        for yy in range(top, h_px - bottom - wh, pitch):
            for c in cols:
                on = R.next()
                lancet(f, c, yy, ww, wh, lo, 'dark', 'warm' if on < .8 else 'win', k if on < .62 else .0, bar=False, trim=1 if ww > 4 else 0)

    # stepped plinth
    for (a, b, z0, z1, c) in ((0, 4, 0, 5, lo), (5, 9, 5, 10, dk(st, .1))):
        f = front_face(88 - 2 * a, z1 - z0)
        ashlar(f, 0, 0, f.w, f.h, c, bh=10, bw=22, seed=a)
        m.box(a, 88 - a, b, 86 - a, z0, z1, front=f, side=dk(c, .06), top=lt(c, .22), solid=True, ground=False)

    # stage one: the great hall
    A0, A1, AH = 12, 76, 34
    HZ = 10 + AH
    f = front_face(A1 - A0, AH)
    ashlar(f, 0, 0, f.w, f.h, st, bh=8, bw=18, seed=4)
    s = side_face(64, AH)
    ashlar(s, 0, 0, s.w, s.h, st, bh=8, bw=10, seed=5)
    for q in (4, 13, 22):
        lancet(s, q, 10, 6, 38, hi, 'blue', 'warm', .9, bar=False)
    m.box(A0, A1, 14, 78, 10, 10 + AH, front=f, side=s, top=lt(st, .1), solid=True)
    for yb in (16, 34, 52, 72):                       # side buttresses
        m.box(A1, A1 + 5, yb, yb + 4, 10, 34, front=lt(st, .1), side=st, top=hi, solid=True, ground=False)
        m.box(A1, A1 + 2.5, yb, yb + 4, 34, 42, front=lt(st, .1), side=st, top=hi, solid=False, ground=False, cast=False)
    cornice(m, A0, A1, 14, 78, 10 + AH - 2, hi, out=1.5, h=3, dentils=False)

    # portal: a deep pointed porch between two lancets, under the name
    P0, P1, PY = 18, 70, 5
    pf = front_face(P1 - P0, 31)
    ashlar(pf, 0, 0, pf.w, pf.h, lt(st, .10), bh=8, bw=16, seed=9)
    cx, aw = pf.w // 2, 34
    for ring, cc in ((8, hi), (5, dk(st, .15)), (2, hi)):
        w = aw + 2 * ring
        a = w * .866
        for j in range(pf.h):
            v = a - (j - (10 - ring)) - .5
            if j < 10 - ring:
                continue
            half = w / 2 if v <= 0 else max(0, math.sqrt(max(0, w * w - v * v)) - w / 2)
            pf.hline(int(round(cx - half)), j, int(round(2 * half)), cc)
    a = aw * .866
    for j in range(10, pf.h):
        v = a - (j - 10) - .5
        half = aw / 2 if v <= 0 else max(0, math.sqrt(max(0, aw * aw - v * v)) - aw / 2)
        for q in range(int(round(cx - half)), int(round(cx + half))):
            pf.set(q, j, None)
    for q in (7, pf.w - 7 - 10):
        lancet(pf, q, 16, 10, 36, hi, 'blue', 'warm', 1.0, seed=q)
    m.box(P0, P1, PY, 14, 10, 41, front=pf, side=lt(st, .02), top=hi, solid=False, ground=False)
    m.solid.append((P0, 34, PY, 14, 10))
    m.solid.append((54, P1, PY, 14, 10))
    # inside the porch
    df = front_face(18, 30, 'ink2')
    df.rect(0, 0, 36, 60, dk(st, .45))
    for j in range(0, 22):
        df.hline(0, j, 36, dk(sl, .2) if j % 4 else dk(sl, .45))
    df.rect(5, 8, 26, 14, 'y1')
    df.rect(6, 9, 24, 12, 'y3')
    for q in (10, 15, 20, 25):
        df.vline(q, 9, 12, 'w2')
    df.glow(6, 9, 24, 12, 'lamp', .9)
    door(df, 5, 24, 26, 36, 'w2', knob='y2', frame='y0')
    for yy in (30, 46):
        for xx in (6, 20):
            df.hline(xx, yy, 9, 'y1')
    m.front(35, 10, 13.6, df)
    m.side(34.6, PY, 14, 10, 30, dk(st, .2))
    m.light(44, 6, 34, 26, 'lamp', 1.0)
    doorway(m, 44, 10, 13.6, 13, 18)
    m.walkable([(35, PY, 10), (53, PY, 10), (53, 13.5, 10), (35, 13.5, 10)])
    sign(m, 'THE SPIRE', 44, 41, PY, face='ink2', ink='y3', rim='y1')
    lantern(m, 32, 24, PY, r=22)
    lantern(m, 56, 24, PY, r=22)
    # steep gable with a rose window behind the name
    g = front_face(34, 26)
    ashlar(g, 0, 0, g.w, g.h, lt(st, .10), bh=8, bw=16, seed=12)
    for r_, c in ((13, hi), (11, dk(st, .4)), (9, 'p0')):
        g.ellipse(34, 34, r_, r_, c)
    for i in range(8):
        t = i * math.pi / 4
        g.ellipse(34 + 6 * math.cos(t), 34 + 6 * math.sin(t), 2.4, 2.4, ('y2', 'k0', 'u3', 'p1')[i % 4])
        g.glow(int(32.5 + 6 * math.cos(t)), int(32.5 + 6 * math.sin(t)), 4, 4, ('warm', 'red', 'cool', 'warm')[i % 4], 1)
    g.ellipse(34, 34, 2.5, 2.5, 'y3')
    g.glow(32, 32, 5, 5, 'lamp')
    gable_roof(m, 27, 61, PY + 1, 24, 50, 26, sl, over=2, kind='slate', wall=g, wallside=hi)
    for x in (P0 + 2, P1 - 2):
        pinnacle(m, x, PY + 3, 5, 10, 53, 11, lt(st, .12))
    ball(m, 44, PY, 80, 1.6, 'y2')

    # stage two: the shaft, in two set-backs, storey after storey of slits
    def tier(x0, x1, y0, y1, z0, z1, cols, ribs_, side_cols, seed):
        f = front_face(x1 - x0, z1 - z0)
        ashlar(f, 0, 0, f.w, f.h, st, bh=9, bw=16, seed=seed)
        shaft(f, f.h, cols, pitch=9, top=6, bottom=1, ribs_at=ribs_, wh=6)
        s = side_face(y1 - y0, z1 - z0)
        ashlar(s, 0, 0, s.w, s.h, st, bh=9, bw=10, seed=seed + 1)
        shaft(s, s.h, side_cols, pitch=9, top=6, bottom=1, ww=3, wh=6)
        m.box(x0, x1, y0, y1, z0, z1, front=f, side=s, top=lt(st, .15), solid=False)
        for (x, y) in ((x0, y0), (x1, y0), (x1, y1)):          # clasping corner buttresses
            m.box(x - 2, x + 2, y - 2, y + 2, z0, z1 + 1, front=lt(st, .16), side=st, top=hi, solid=False, ground=False, cast=False)
        band(m, x0, x1, y0, y1, z0 + (z1 - z0) * .5, 1.5, hi, out=1)

    def gallery(x0, x1, y0, y1, z, pin):
        for q in range(5):
            a = x0 + 2 + q * (x1 - x0 - 6) / 4
            m.box(a, a + 2, y0 - 3, y0, z - 4, z, front=hi, side=st, solid=False, ground=False, cast=False)
        m.box(x0 - 3, x1 + 3, y0 - 3.5, y1 + 3, z, z + 2, front=hi, side=st, top=lt(st, .25), solid=False, ground=False)
        rail_front(m, x0 - 3, x1 + 3, y0 - 3.5, z + 2, 5, dk(sl, .2), pitch=4, solid=False, top='y1')
        rail_side(m, x1 + 2.5, y0 - 3.5, y1 + 3, z + 2, z + 2, 5, dk(sl, .2), top='y1', pitch=6, solid=False)
        for (x, y) in ((x0 - 1, y0 - 1.5), (x1 + 1, y0 - 1.5), (x1 + 1, y1 + 1), (x0 - 1, y1 + 1)):
            pinnacle(m, x, y, 3.6, z + 2, z + 9, pin, lt(st, .12))

    for (x, y) in ((A0 + 3, 17), (A1 - 3, 17), (A1 - 3, 74)):
        pinnacle(m, x, y, 6, HZ, HZ + 13, 15, lt(st, .08))
    T1, T2 = 77, 102
    tier(23, 65, 22, 66, HZ, T1, (8, 15, 29, 36, 45, 52, 66, 73), (3, 23, 42, 61, 81), (4, 10, 16), 14)
    gallery(23, 65, 22, 66, T1, 10)
    tier(28, 60, 27, 61, T1 + 2, T2, (7, 15, 27, 34, 46, 54), (3, 22, 42, 61), (3, 9), 31)
    gallery(28, 60, 27, 61, T2, 9)

    # the lantern room: all glass between ribs, burning all night
    d = Face(52, 30, st)
    for i in range(5):
        a = 2 + i * 10
        d.vline(a - 1, 0, 30, lt(st, .3))
        lancet(d, a, 2, 8, 26, hi, 'blue', 'warm', 1.0, bar=False)
        d.hline(a, 20, 8, hi)
    m.cylinder(44, 44, 13, T2 + 2, T2 + 17, d, top=hi, solid=False)
    m.cylinder(44, 44, 14.5, T2 + 16, T2 + 18.5, hi, top=hi, solid=False)
    # the spire
    z0, z1 = T2 + 18, 155
    c = Face(60, 80, sl)
    shingles(c, sl, course=5, length=7, seed=7)
    for i in (0, 20, 40, 59):
        c.vline(i, 0, 80, lt(sl, .45))
        c.vline(i + 1, 0, 80, dk(sl, .3))
    for yy in (24, 25, 52, 53, 78, 79):
        c.hline(0, yy, 60, 'y1' if yy % 2 else 'y2')
        c.glow(0, yy, 60, 1, 'warm', .5)
    for (a, b) in ((26, 62), (12, 62), (27, 36)):
        c.rect(a, b, 6, 10, 'y1')
        c.rect(a + 1, b + 1, 4, 9, 'y3')
        c.glow(a, b, 6, 10, 'warm')
    m.cone(44, 44, 15, z0, z1, c, ground=True)
    # the light: a star in a gilded hoop
    star = Face(22, 22)
    for i in range(22):
        for j in range(22):
            dx, dy = i - 10.5, j - 10.5
            rr = math.hypot(dx, dy)
            if rr < 5.2 or math.sqrt(abs(dx)) + math.sqrt(abs(dy)) < 3.95:
                star.set(i, j, 'white' if rr < 3.6 else 'y3' if rr < 6.5 else 'y2')
                star.glow(i, j, 1, 1, 'lamp' if rr < 7 else 'warm', 1)
    m.front(44 - 5.5, z1 - 4, 43, star, unlit=True)
    m.light(44, 34, z1 + 4, 60, 'lamp', 1.7)
    m.light(44, 24, T2 + 8, 30, 'warm', .8)
    m.light(44, 16, T1 + 8, 26, 'warm', .7)
    m.fx.append(dict(type='blink', at=m.proj(44, 43, z1 + 1.5), tint=0xffd56a))

    # left: a stair turret with its own hat; right: the little observatory
    t = Face(30, 120, st)
    ashlar(t, 0, 0, 30, 120, st, bh=8, bw=10, seed=21)
    for i in range(8):
        lancet(t, 5 + (i * 6) % 17, 8 + i * 13, 4, 8, lo, 'dark', 'warm', 1, bar=False, trim=0)
    m.cylinder(11, 20, 7, 10, 70, t, top=hi, solid=True)
    m.cylinder(11, 20, 8.2, 68, 71, hi, top=hi, solid=False)
    tc = Face(36, 44, sl)
    shingles(tc, sl, course=5, length=6, seed=3)
    tc.hline(0, 42, 36, 'y1')
    m.cone(11, 20, 8.8, 71, 96, tc)
    ball(m, 11, 20, 96.5, 1.2, 'y2')
    o = Face(44, 92, st)
    ashlar(o, 0, 0, 44, 92, st, bh=8, bw=10, seed=23)
    for i in range(3):
        lancet(o, 6 + i * 12, 8, 8, 20, hi, 'blue', 'warm', 1, bar=False)
        lancet(o, 6 + i * 12, 44, 7, 26, hi, 'blue', 'warm', .9 if i != 1 else 0, bar=False)
    m.cylinder(80, 24, 9.5, 10, 56, o, top=hi, solid=True)
    m.cylinder(80, 24, 11, 54, 57, hi, top=hi, solid=False)
    od = Face(42, 24, 'y1')
    for i in range(0, 42, 6):
        od.vline(i, 0, 24, 'y0')
        od.vline(i + 1, 0, 24, 'y2')
    od.rect(14, 1, 7, 23, 'ink2')
    od.vline(13, 1, 23, 'y3')
    od.vline(21, 1, 23, 'y3')
    od.glow(14, 4, 7, 20, 'cool', .9)
    m.dome(80, 24, 10, 57, 11.5, od)
    # its telescope, out of the slit
    for i in range(7):
        m.dome(78 - i * .9, 17 - i * 1.5, 1.7 + i * .12, 63 + i * 1.5, 1.8 + i * .12, 'y2' if i in (0, 3, 6) else 's0', half=False, cast=False)
    # grand steps and braziers
    steps(m, 31, 57, 9, n=5, rise=2, run=4.6, c=hi, cheeks=lt(st, .1))
    for x in (29, 59):
        m.box(x - 3.5, x + 3.5, -17, -10, 0, 13, front=lt(st, .12), side=st, top=hi, solid=True, ground=False)
        m.cylinder(x, -13.5, 2, 13, 16, 'ink2', top='ink2', solid=False, ground=False)
        m.cylinder(x, -13.5, 3.6, 16, 19, 'y0', top='ink', solid=False, ground=False)
        flame(m, x, -13.5, 19)
        m.light(x, -17, 24, 34, 'warm', 1.0)
    slab(m, 20, 68, -21, 4, c=mix('s4', 'p1', .12))
    return m


# -------------------------------------------------------------- Harbour master
def harbour():
    """The harbour master's office: white clapboard, a teal hipped roof, a glass lookout with a walkway and signal flags."""
    m = Model('harbour')
    wh, te = mix('white', 's5', .35), 't1'
    H, Y = 42, 8
    f = front_face(86, H)
    boards(f, 0, 0, f.w, f.h, wh, pitch=5, seed=2)
    f.rect(0, f.h - 8, f.w, 8, 's2')
    ashlar(f, 0, f.h - 8, f.w, 8, 's3', bh=8, bw=14)
    for a in (0, f.w - 5):
        f.rect(a, 0, 5, f.h - 8, 'white')
        f.vline(a + 4 if a == 0 else a, 0, f.h - 8, 's3')
    window(f, 9, 28, 24, 26, 'white', tone='teal', cols=2, rows=2, sill='s4', curtain='c4', reveal='t0')
    door(f, 48, 28, 32, 56, te, glassy=True, frame='white', tone='teal', knob='y2')
    # brass barometer and a tide board by the door
    f.rect(86, 30, 11, 26, 'w1')
    f.frame(86, 30, 11, 26, 'w0')
    f.ellipse(91, 36, 4, 4, 'y1')
    f.ellipse(91, 36, 3, 3, 'c4')
    f.set(91, 35, 'r2'); f.set(92, 34, 'r2'); f.set(91, 36, 'ink')
    f.rect(90, 43, 3, 10, 'c4')
    f.rect(91, 46, 1, 7, 'r2')
    s = side_face(52, H)
    boards(s, 0, 0, s.w, s.h, wh, pitch=5, seed=4)
    s.rect(0, s.h - 8, s.w, 8, 's3')
    for q in (2, 10, 18):
        window(s, q, 24, 6, 30, 'white', tone='teal', cols=1, rows=2, sill='s4')
    m.box(1, 87, Y, 60, 0, H, front=f, side=s, top=False)
    hip_roof(m, 1, 87, Y, 60, H, 15, te, over=2.5, seed=5, ridge=26)
    hips(m, 1, 87, Y, 60, H, 15, 't2', over=2.5, ridge=26)
    sign(m, 'HARBOUR MASTER', 44, 29.5, Y, face='t0', ink='white', rim='y1', pad=4)
    doorway(m, 32, 0, Y, 16, 27)
    m.box(22, 42, 4, Y, 0, 1.2, front='s4', side='s3', top='s5', solid=False, ground=False)

    # chart-room bay
    b = front_face(32, 19)
    b.rect(0, 0, b.w, b.h, 'white')
    b.rect(3, 4, b.w - 6, 24, 't0')
    glass(b, 4, 5, b.w - 8, 22, 'teal')
    b.rect(8, 20, 26, 7, 'c3')                       # a chart on the table, a brass lamp, a globe
    b.hline(8, 20, 26, 'white')
    for (q, w) in ((11, 6), (19, 9)):
        b.hline(q, 23, w, 'u2')
    b.ellipse(45, 21, 5, 5, 'u2')
    b.rect(43, 18, 4, 3, 'g3'); b.rect(46, 22, 3, 3, 'g3')
    b.rect(43, 26, 5, 1, 'y1')
    b.glow(4, 5, b.w - 8, 22, 'warm', .95)
    for q in (4 + 14, 4 + 28, 4 + 42):
        b.rect(q, 4, 2, 24, 'white')
        b.glow(q, 4, 2, 24, 'warm', .2)
    b.hline(4, 13, b.w - 8, 'white')
    b.rect(0, 29, b.w, 2, 's4')
    for q in range(4, b.w - 4, 12):
        b.frame(q, 32, 10, 5, 's4')
    bs = side_face(6, 19, 'white')
    m.box(52, 84, 2, Y, 6, 25, front=b, side=bs, top=False, solid=False, ground=False)
    m.box(53, 83, 3.5, Y, 0, 6, front='s3', side='s2', solid=True, ground=False)
    rf = Face(68, m.slope_px(7.5, 4))
    shingles(rf, te, seed=9)
    m.roof_front(51, 85, .5, Y, 25, 28.5, rf, 2, 2)

    # the lookout
    X0, X1, Y0, Y1, Z = 20, 56, 22, 46, 51
    m.box(X0 + 2, X1 - 2, Y0 + 2, Y1 - 2, 44, Z, front=wh, side=wh, solid=False)
    m.box(X0 - 6, X1 + 6, Y0 - 7, Y1 + 6, Z, Z + 2, front='white', side='s4', top='w3', solid=False, ground=False)
    for q in range(5):
        a = X0 - 4 + q * 10.4
        m.box(a, a + 1.5, Y0 - 6, Y0 + 2, Z - 3, Z, front='s4', solid=False, ground=False, cast=False)
    l = front_face(X1 - X0, 17, 'white')
    l.rect(0, 26, l.w, 8, wh)
    l.hline(0, 26, l.w, 's4')
    for i in range(4):
        a = 3 + i * 17
        glass(l, a, 4, 15, 21, 'blue', seed=i)
        l.glow(a, 4, 15, 21, 'warm', 1)
    # telescope and the watchkeeper
    l.rect(28, 13, 5, 12, 'u0'); l.rect(28, 9, 5, 4, 'w4'); l.rect(27, 7, 7, 3, 'white'); l.glow(27, 7, 7, 18, 'warm', .3)
    l.rect(38, 14, 8, 3, 'y1'); l.rect(41, 17, 2, 8, 'w1'); l.glow(38, 14, 8, 3, 'warm', .4)
    ls = side_face(Y1 - Y0, 17, 'white')
    for q in (1, 7):
        glass(ls, q, 4, 5, 21, 'blue', glint=False)
        ls.glow(q, 4, 5, 21, 'warm', .9)
    m.box(X0, X1, Y0, Y1, Z + 2, Z + 19, front=l, side=ls, top=False, solid=False)
    pyramid(m, X0 - 3, X1 + 3, Y0 - 3, Y1 + 3, Z + 19, Z + 29, te, seed=4)
    m.front(X0 - 3, Z + 18, Y0 - 3, 's5', w=X1 - X0 + 6, h=1.5)
    rail_front(m, X0 - 6, X1 + 6, Y0 - 7, Z + 2, 7, 'white', pitch=5, solid=False, top='s5')
    rail_side(m, X1 + 5.5, Y0 - 7, Y0 + 5, Z + 2, Z + 2, 7, 'white', top='s5', pitch=6, solid=False)
    ring = Face(18, 18)
    ring_px(ring, 9, 9, 8)
    m.front(X0 - 4, Z + 2, Y0 - 7.6, ring)
    ball(m, (X0 + X1) / 2, (Y0 + Y1) / 2, Z + 30, 1.6, 'r3', 'red')
    m.light(38, 10, Z + 14, 30, 'lamp', .8)
    # signal mast: a yard with a hoist of flags, and the house flag at the head
    mx, my = 79, 34
    m.box(mx - .8, mx + .8, my - .8, my + .8, 46, 82, front='white', side='s4', solid=False, ground=False)
    m.box(mx - 7, mx + 8, my - .5, my + .5, 72, 73.2, front='w2', solid=False, ground=False)
    ball(m, mx, my, 83, 1.4, 'y2')
    pats = (('y2', 'u1'), ('r2', 'white'), ('white', 'u2'), ('u1', 'y2'), ('r3', 'white'))

    def flag(x, z, i, y):
        a, b_ = pats[i % 5]
        ff = Face(10, 9, a)
        if i % 3 == 0:
            ff.rect(5, 0, 5, 9, b_)
        elif i % 3 == 1:
            ff.rect(4, 0, 2, 9, b_); ff.rect(0, 4, 10, 2, b_)
        else:
            ff.rect(3, 3, 4, 3, b_)
        m.front(x, z, y, ff)
        m.boxes.append((x, x + 5, y - .2, y + .2, z, z + 4))
    for i in range(4):                              # a hoist from the yard
        flag(mx + 3.5, 66.5 - i * 5.6, i, my - 1.2)
    lx, lz = (X0 + X1) / 2, Z + 29                   # and a line dressed from the lookout to the masthead
    for i in range(6):
        q0, q1 = i / 6, (i + 1) / 6
        sag = lambda q: lz + (81 - lz) * q - 4 * math.sin(math.pi * q)  # noqa: E731
        slant(m, lx + (mx - lx) * q0, sag(q0), lx + (mx - lx) * q1, sag(q1), my - .4, .6, 's1')
        if i > 1:
            flag(lx + (mx - lx) * q0 - 1, sag(q0) - 4.2, i + 1, my - .6)
    chimney(m, 7, 38, 45, 62, 7, 7, 'r1', pots=1, smoke=True)

    # on the quay: a bench, a life ring post, a dinghy on chocks, lobster pots, rope
    bench(m, 3, 19, 0, 'w3')
    lantern(m, 21, 21, Y)
    lantern(m, 43.5, 13, Y, r=16)
    # dinghy
    hx, hy = 63, -7
    hull = Face(60, 14, 'white')
    hull.rect(0, 0, 60, 3, 'r2')
    hull.hline(0, 3, 60, 'r1')
    hull.hline(0, 7, 60, 's4')
    hull.rect(0, 10, 60, 4, 't1')
    m.cylinder(hx, hy, 14, 3, 9, hull, top=False, ry=6, solid=True, ground=False)
    ins = Face(56, 12, 'w1')
    ins.rect(8, 0, 4, 12, 'w4'); ins.rect(26, 0, 5, 12, 'w4'); ins.rect(44, 0, 4, 12, 'w4')
    ins.rect(14, 5, 32, 1, 'y1')
    m.cylinder(hx, hy, 14, 8.6, 9, 'r2', top='r3', ry=6, solid=False, ground=False)
    m.cylinder(hx, hy, 12.4, 9, 9.1, 'w1', top=ins, ry=4.8, solid=False, ground=False, cast=False)
    for a in (54, 70):
        m.box(a, a + 3, -13, -3, 0, 3.4, front='w2', solid=False, ground=False)
    m.box(48.4, 49.6, -8, -6, 5, 11, front='w3', solid=False, ground=False, cast=False)
    # pots
    def pot(x, y, z):
        q = front_face(9, 6, 'w0')
        for i in range(0, 18, 3):
            q.vline(i, 0, 12, 'w4')
        for i in range(1, 12, 3):
            q.hline(0, i, 18, 'c1')
        q.frame(0, 0, 18, 12, 'w3')
        m.box(x, x + 9, y, y + 7, z, z + 6, front=q, side='w2', top='w3', solid=z < 1, ground=False)
    pot(80, -5, 0); pot(79, -5, 6); pot(81, -4, 12)
    ball(m, 78, -7, 2, 2, 'y1')
    m.cylinder(46, -6, 3.6, 0, 2, 'c2', top='c1', solid=False, ground=False)
    m.cylinder(46, -6, 2.8, 2, 3.6, 'c3', top='c0', solid=False, ground=False)
    slab(m, 3, 91, -14, Y, c='c3')
    return m


# --------------------------------------------------------------- Drafting Hall
def studio_window(f, x, y, w, h, seed=0, frame='u0'):
    """A tall studio light with somebody's drawing board standing in it."""
    st = 'c4'
    for j in range(-4, 8):                         # segmental head
        q = int(w / 2 + 4 - max(0, (4 - j)) ** 1.5 * .9) if j < 4 else w // 2 + 4
        f.rect(x + w // 2 - q, y + j, 2 * q, 1, st if j > -4 else lt(st, .4))
    f.rect(x - 4, y + 6, w + 8, h - 6, st)
    for yy in range(y + 6, y + h, 9):
        f.hline(x - 4, yy, 4, dk(st, .2)); f.hline(x + w, yy, 4, dk(st, .2))
    f.rect(x, y, w, h, frame)
    f.rect(x + 2, y + 2, w - 4, h - 4, 'u1')
    r = Rng(seed + 3)
    on = seed % 4 != 2
    f.rect(x + 2, y + 2, w - 4, 3, 'u0')
    f.rect(x + 2, y + h - 12, w - 4, 10, mix('u1', 'w1', .5))
    # sky in the upper lights
    for j in range(h // 2):
        for q in range(7):
            a = x + w // 3 + (h // 2 - j) // 2 + q
            if x + 2 <= a < x + w - 2 and q != 4 and j > 3:
                f.set(a, y + j, 'u2' if q < 4 else 'u3')
    f.glow(x + 2, y + 2, w - 4, h - 4, 'warm' if seed % 2 else 'win', .95 if on else .25)
    # the board: a tilted sheet on an easel
    bx, by, bw, bh = x + 6 + (seed * 5) % 6, y + h - 30, 21, 16
    for j in range(bh):
        o = (bh - j) // 5
        f.rect(bx + o, by + j, bw, 1, 'white' if seed % 2 else 'u2')
        f.glow(bx + o, by + j, bw, 1, 'lamp' if seed % 2 else 'screen', .9 if on else .2)
        f.set(bx + o - 1, by + j, 'w3'); f.set(bx + o + bw, by + j, 'w3')
    ink = 'u1' if seed % 2 else 'white'
    f.frame(bx + 5, by + 4, 9, 8, ink)
    f.hline(bx + 4, by + 9, 14, ink)
    f.vline(bx + 16, by + 3, 6, ink)
    f.rect(bx, by + bh, bw + 2, 2, 'w2')
    f.vline(bx + 4, by + bh + 2, 12, 'w1'); f.vline(bx + bw - 4, by + bh + 2, 12, 'w1')
    # someone at it
    px = bx + bw + 3 if bx - x < 9 else x + 2
    if px + 7 < x + w - 1 and seed % 3 != 1:
        f.rect(px + 1, by + 2, 5, 5, ('w0', 'y0', 'ink')[seed % 3]); f.rect(px + 2, by + 4, 3, 4, 'w4')
        f.rect(px, by + 8, 7, 20, ('t1', 'r2', 'c3')[seed % 3])
        f.glow(px, by + 2, 7, 26, 'warm', .35 if on else .05)
    for q in (x + w // 3, x + 2 * w // 3):
        f.rect(q, y + 2, 1, h // 2 - 4, frame)
        f.glow(q, y + 2, 1, h // 2 - 4, 'win', .1)
    f.rect(x + 2, y + h // 2 - 4, w - 4, 2, frame)
    f.glow(x + 2, y + h // 2 - 4, w - 4, 2, 'win', .1)
    f.rect(x - 6, y + h, w + 12, 3, lt(st, .3))
    f.hline(x - 6, y + h + 3, w + 12, dk(st, .4))


def banner(m, x, y, z0, z1, w=9, c='u1'):
    """A long blueprint banner hung from a bracket."""
    f = front_face(w, z1 - z0, c)
    f.frame(1, 1, f.w - 2, f.h - 5, 'u3')
    for q in range(6, f.h - 8, 6):
        f.hline(2, q, f.w - 4, mix(c, 'u2', .5))
    h2 = f.h // 2
    f.frame(5, h2 - 9, 8, 14, 'white')
    f.hline(5, h2 - 2, 8, 'white'); f.vline(9, h2 - 2, 7, 'white')
    f.ellipse(8.5, 9, 3, 3, 'white'); f.ellipse(8.5, 9, 1.8, 1.8, c)
    for q in range(f.w):
        for j in range(4 - abs(q - f.w // 2) * 4 // (f.w // 2 + 1) - 1 + 1):
            f.set(q, f.h - 1 - j, None)
    m.front(x, z0, y, f)
    m.cast(x, x + w, y - .3, y + .3, z0 + 2, z1)
    m.box(x - 1, x + w + 1, y - .6, y + .6, z1, z1 + 1.2, front='y1', side='y0', top='y2', solid=False, ground=False, cast=False)


def drafting():
    """The Drafting Hall: a brick studio under a glass sawtooth, with the guild's great brass dividers on its tower."""
    m = Model('drafting')
    br = mix('r2', 'w3', .55)
    st = 'c4'
    X0, X1, Y0, Y1, H = 34, 148, 10, 92, 46
    f = front_face(X1 - X0, H)
    bricks(f, 0, 0, f.w, f.h, br, seed=3)
    f.rect(0, 0, f.w, 22, dk(br, .12))
    f.rect(0, f.h - 7, f.w, 7, 'c2')
    ashlar(f, 0, f.h - 7, f.w, 7, 'c2', bh=7, bw=24)
    for i in range(4):
        studio_window(f, 10 + i * 55, 30, 42, 50, seed=i + 1)
    s = side_face(Y1 - Y0, H)
    bricks(s, 0, 0, s.w, s.h, br, length=6, seed=6)
    s.rect(0, 0, s.w, 22, dk(br, .12))
    s.rect(0, s.h - 7, s.w, 7, 'c2')
    for q in range(4):
        window(s, 3 + q * 10, 30, 7, 50, st, cols=1, rows=4, sill=st)
    m.box(X0, X1, Y0, Y1, 0, H, front=f, side=s, top=False)
    band(m, X0, X1, Y0, Y1, H - 1, 2, st, out=1.5)
    # sawtooth: glass standing to the right, zinc falling away to the left; both ends glazed
    n = 3
    w = (X1 - X0) / n
    R = 24
    for i in range(n):
        a = X0 + i * w
        t = front_face(w, R)
        curtain_wall(t, 0, 0, t.w, t.h, 'white', 'blue', cw=11, ch=12, seed=i * 3, on=1)
        t.glows = [(x, y, ww, hh, ('win', 'warm', 'win')[(x // 11 + y // 12) % 3], .95 if (x // 11 + i + y // 12) % 4 else .6) for (x, y, ww, hh, _, _) in t.glows]
        for r in range(t.h):
            edge = int(t.w * (1 - (r + 1) / t.h))
            for c in range(0, edge):
                t.set(c, r, None)
            for c in range(edge, min(t.w, edge + 4)):
                t.set(c, r, 's5'); t.glow(c, r, 1, 1, 'win', 0)
        t.rect(t.w - 3, 0, 3, t.h, 's5'); t.glow(t.w - 3, 0, 3, t.h, 'win', 0)
        m.front(a, H + 1, Y0, t)
        m.roof_left(a, a + w, Y0 - 2, Y1, H + 1, H + R + 1.5, roof_tex('seam', 's3', pitch=8))
        g = side_face(Y1 - Y0 + 2, R)
        g.rect(0, 0, g.w, g.h, 'u2')
        for x in range(g.w):
            for y in range(g.h):
                q = (x * 2 + y) % 40
                g.set(x, y, 'u4' if q < 7 else 'white' if q == 9 else 'u3')
        g.glow(0, 0, g.w, g.h, 'win', .9)
        for x in range(0, g.w, 6):
            g.vline(x, 0, g.h, 's5'); g.glow(x, 0, 1, g.h, 'win', .15)
        for y in (0, 1, g.h // 2, g.h - 1):
            g.hline(0, y, g.w, 's5'); g.glow(0, y, g.w, 1, 'win', .1)
        m.side(a + w, Y0 - 2, Y1, H + 1, H + R + 1, g)
        for k in range(4):
            m.cast(a + w * k / 4 + 1, a + w - .5, Y0, Y1, H + R * k / 4 - 5, H + R * (k + 1) / 4 - 6, ground=k in (0, 2))
    sign(m, 'DRAFTING HALL', (X0 + X1) / 2 + 1, H - 10.5, Y0, face='u1', ink='white', rim='y1')
    # entrance tower
    TX0, TX1, TY0, TY1, TH = 0, 34, 2, 34, 84
    f = front_face(34, TH)
    db = dk(br, .06)
    bricks(f, 0, 0, f.w, f.h, db, seed=11)
    quoins(f, 0, 9, st); quoins(f, f.w - 9, 9, st, side='r')
    f.rect(9, 0, f.w - 18, 8, dk(br, .2))
    window(f, 23, 20, 22, 62, 'u0', cols=2, rows=5, sill=st, lintel=st, arch=True, glow='warm')
    f.rect(8, 100, f.w - 16, 68, st)
    f.rect(8, 100, f.w - 16, 3, lt(st, .5)); f.rect(8, 106, f.w - 16, 1, dk(st, .3))
    # the guild's mark over the door
    for (x, y, ww) in ((12, 112, 2), (54, 112, 2)):
        f.rect(x, y, ww, 50, dk(st, .15))
    door(f, 16, 122, 36, 46, 'u1', knob='y2', frame='u0', transom=10, tone='teal')
    s = side_face(32, TH)
    bricks(s, 0, 0, s.w, s.h, db, length=6, seed=12)
    for q in (3, 10):
        window(s, q, 24, 5, 34, 'u0', cols=1, rows=3, sill=st)
    parapet_box(m, TX0, TX1, TY0, TY1, 0, TH, f, s, roof='s2', rim=st, lip=4)
    cornice(m, TX0, TX1, TY0, TY1, TH - 7, st, out=1.5)
    band(m, TX0, TX1, TY0, TY1, 35, 2, st, out=1)
    steps(m, 6, 28, TY0, n=2, rise=1.5, run=4, c=st)
    doorway(m, 17, 0, TY0, 18, 23)
    # brass dividers over a set square, on the parapet
    D = Face(60, 62)
    for j in range(62):                            # set square: a tall right triangle, open in the middle
        w0 = int((j - 14) * 1.0)
        if j > 14:
            for q in range(w0):
                x = 54 - q
                edge = q < 5 or q > w0 - 6 or j > 56
                if edge and 0 <= x < 60:
                    D.set(x, j, 'u3' if q > w0 - 3 or j == 57 else 'u2')
    for j in range(8, 60):                         # the dividers' two legs
        o = (j - 8) * .42
        th = 5 if j < 40 else max(1, 5 - (j - 40) // 5)
        for sgn in (-1, 1):
            c0 = 28 + sgn * (3 + o)
            for q in range(th):
                x = int(round(c0 - th / 2 + q))
                D.set(x, j, 's4' if j > 48 else 'y3' if q == 0 else 'y1' if q == th - 1 else 'y2')
    for i in range(-15, 16):                       # the arc
        y = 36 + int(abs(i) ** 2 / 26)
        D.rect(28 + i, y - 4, 1, 3, 'y1' if i % 3 else 'y0')
    D.ellipse(28, 8, 7, 7, 'y0'); D.ellipse(28, 8, 6, 6, 'y1'); D.ellipse(27, 7, 4, 4, 'y3'); D.ellipse(28, 8, 1.6, 1.6, 'w1')
    D.rect(26, 0, 4, 3, 'y1')
    D.glows = []
    for (gx, gy, gw, gh) in ((22, 2, 12, 12),):
        D.glow(gx, gy, gw, gh, 'warm', .5)
    m.box(4, 30, TY0 + 1, TY0 + 5, TH, TH + 3, front=st, side=dk(st, .1), top=lt(st, .3), solid=False, ground=False)
    m.front(2, TH + 3, TY0 + 3, D)
    edge = Face(60, 62)
    for j in range(62):
        for q in range(60):
            if D.opaque(q, j):
                edge.set(q, j, 'y0' if D.name(q, j) in ('y1', 'y2', 'y3', 'y0') else 'u1')
    m.front(2.5, TH + 3, TY0 + 4.2, edge)
    m.light(17, TY0 - 6, TH + 6, 36, 'warm', 1.0)
    banner(m, 1.2 + 4, TY0 - 1.2, 52, 78, w=8)
    banner(m, 34 - 5.2 - 8, TY0 - 1.2, 52, 78, w=8)
    lantern(m, 3, 18, TY0); lantern(m, 31, 18, TY0)
    # out on the terrace: a model town on a table, stools, a bin of rolled drawings
    tx, ty = 104, -8
    for (a, b) in ((0, 0), (29, 0), (0, 8), (29, 8)):
        m.box(tx + a, tx + a + 1.5, ty + b, ty + b + 1.5, 0, 8, front='w1', solid=False, ground=False)
    top = top_face(32, 11, 'g3')
    top.rect(0, 4, 64, 3, 'c3'); top.rect(24, 0, 5, 11, 'c3'); top.frame(0, 0, 64, 11, 'w4')
    m.box(tx - .5, tx + 31.5, ty - 1, ty + 10, 8, 9.5, front='w3', side='w2', top=top, solid=False, ground=False)
    m.solid.append((tx, tx + 31, ty - 1, ty + 10, 0))
    for (a, b, w_, d_, h_, c) in ((2, 6, 5, 3, 8, 'white'), (7.5, 6, 3.5, 3, 5, 'c4'), (16, 6, 6, 3, 6, 'white'), (23, 6, 4, 3, 11, 'u4'), (3, 0, 7, 2.6, 4, 'c4'), (17, 0, 5, 2.6, 7, 'white'), (24, 0, 5, 2.6, 4, 'u4')):
        q = front_face(w_, h_, c)
        for yy in range(2, q.h - 1, 3):
            for xx in range(1, q.w - 1, 3):
                q.set(xx, yy, 's2'); q.set(xx + 1, yy, 's2')
        m.box(tx + a, tx + a + w_, ty + b, ty + b + d_, 9.5, 9.5 + h_, front=q, side=dk(c, .1), top=lt(c, .3), solid=False, ground=False)
    for a in (12.5, 29):
        ball(m, tx + a, ty + 1, 11, 1.5, 'g2')
    m.cylinder(96, -5, 3, 0, 6, 'w3', top='w4', solid=True, ground=False)
    m.cylinder(142, -3, 3.4, 0, 9, 'u1', top='ink', solid=True, ground=False)
    for (dx, dy, h_) in ((-1.6, .5, 8), (0, 1.2, 10), (1.6, .3, 7), (.3, -1.4, 6)):
        m.cylinder(142 + dx, -3 + dy, .9, 8, 9 + h_, 'c4', top='u3', solid=False, ground=False, cast=False)
    bench(m, 48, 66, 0, 'w3')
    planter(m, 70, 88, 0, 6, h=5, c=st, seed=4)
    for i in range(2):
        lantern(m, X0 + 29.2 + i * 55, 31 - 1, Y0, r=26)
    slab(m, 3, 150, -12, Y0, c='c3')
    slab(m, 4, 30, -13, -6, c='c3')
    return m


# ---------------------------------------------------------------- Switch House
def switchhouse():
    """A railway signal box: brick below, levers behind glass above, an outside stair, and its signals at the door."""
    m = Model('switchhouse')
    br, tm, gr = 'r2', 'c4', 'g1'
    X1 = 76
    Z = 31
    f = front_face(X1, Z)
    bricks(f, 0, 0, f.w, f.h, br, seed=5)
    f.rect(0, f.h - 6, f.w, 6, 's2')
    ashlar(f, 0, f.h - 6, f.w, 6, 's2', bh=6, bw=18)
    for x in (8, 118):
        window(f, x, 20, 26, 26, tm, cols=3, rows=2, lintel='c3', sill='s4', arch=True, glow='warm', k=.8 if x < 50 else .3)
    door(f, 56, 12, 36, 50, gr, knob='y2', frame=tm, transom=8)
    for x in (98, 107):                             # fire buckets on their hooks
        f.hline(x + 1, 34, 5, 's4'); f.vline(x, 35, 3, 's4'); f.vline(x + 6, 35, 3, 's4')
        f.rect(x - 1, 38, 9, 3, 'r3'); f.rect(x, 41, 7, 5, 'r3'); f.hline(x - 1, 38, 9, 'c3'); f.rect(x + 5, 39, 2, 7, 'r1'); f.hline(x, 46, 7, 'ink2')
    f.rect(96, 31, 20, 2, 'w1')
    s = side_face(44, Z)
    bricks(s, 0, 0, s.w, s.h, br, length=6, seed=6)
    s.rect(0, s.h - 6, s.w, 6, 's2')
    m.box(0, X1, 10, 54, 0, Z, front=f, side=s, top=False)
    doorway(m, 37, 0, 10, 18, 26)
    for x in (0, X1 - 4):
        m.box(x, x + 4, 8, 11, 0, Z - 3, front=dk(br, .05), side=dk(br, .15), top='s4', solid=True, ground=False)

    # operating floor, jettied out over the brick
    U0, U1, V0, V1, UH = -4, 80, 4, 56, 33
    for i in range(8):
        a = U0 + 3 + i * 11
        m.box(a, a + 2, V0 + 1, 10, Z - 3, Z, front='w1', side='w0', solid=False, ground=False)
    u = front_face(U1 - U0, UH)
    u.rect(0, 0, u.w, u.h, tm)
    boards(u, 0, 42, u.w, 26, tm, pitch=6, vertical=True, seed=1)
    u.rect(0, 0, u.w, 5, gr)
    u.rect(0, 40, u.w, 3, gr); u.hline(0, 40, u.w, lt(gr, .3))
    u.rect(0, u.h - 3, u.w, 3, gr)
    nb = 7
    pw = u.w / nb
    glass(u, 4, 6, u.w - 8, 33, 'blue', glint=False)
    for j in range(6, 39):
        for q in list(range(20, 36)) + list(range(80, 100)) + [103, 104]:
            a = q + (39 - j) // 2 + 10
            u.set(a, j, 'u3' if q > 100 else 'u2')
    u.rect(4, 32, u.w - 8, 7, 'w1')
    u.glow(4, 6, u.w - 8, 33, 'warm', .95)
    u.rect(6, 10, u.w - 12, 4, 'w2'); u.glow(6, 10, u.w - 12, 4, 'warm', .5)       # block shelf with its bells
    for i, q in enumerate(range(14, u.w - 14, 19)):
        u.rect(q, 8, 8, 6, 'w3'); u.ellipse(q + 4, 10, 2, 2, 'c4'); u.glow(q, 8, 8, 6, 'warm', .7)
    for i in range(23):                             # the lever frame
        q = 12 + i * 6
        if 62 < q < 74:
            continue
        lean = 3 if i in (4, 9, 15, 16) else 0
        c = ('r3', 'r3', 'u3', 'y2', 'r3', 'ink2', 'white', 'u3')[i % 8]
        u.rect(q, 21 + lean, 3, 13 - lean, c); u.rect(q, 18 + lean, 3, 4, 's5')
        u.glow(q, 18 + lean, 3, 16, 'warm', .42)
    u.rect(64, 18, 8, 6, 'ink'); u.rect(65, 21, 5, 5, 'w4'); u.rect(62, 26, 12, 13, 'u1'); u.rect(67, 27, 2, 7, 'r2'); u.glow(62, 18, 12, 21, 'warm', .3)
    for i in range(nb + 1):
        q = int(round(i * pw))
        a = min(max(0, q - 2), u.w - 4)
        u.rect(a, 5, 4, 35, tm); u.vline(a + 3, 5, 35, 'c2'); u.glow(a, 5, 4, 35, 'win', 0)
        if i < nb:
            b = int(round(q + pw / 2))
            u.rect(b, 5, 1, 35, tm); u.glow(b, 5, 1, 35, 'win', .1)
    u.hline(0, 16, u.w, tm); u.glow(0, 16, u.w, 1, 'win', .15)
    us = side_face(V1 - V0, UH, tm)
    us.rect(0, 0, us.w, 5, gr); us.rect(0, 40, us.w, 3, gr); us.rect(0, us.h - 3, us.w, 3, gr)
    for q in (12, 19):
        glass(us, q, 6, 6, 33, 'blue', glint=False); us.glow(q, 6, 6, 33, 'warm', .9)
        us.hline(q, 16, 6, tm)
    us.rect(2, 8, 7, 58, gr); us.rect(3, 12, 5, 20, 'u1'); us.glow(3, 12, 5, 20, 'warm', .9)
    m.box(U0, U1, V0, V1, Z, Z + UH, front=u, side=us, top=False, solid=False)
    sign(m, 'SWITCH HOUSE', 38, Z + 2, V0, face='ink2', ink='white', rim='y1', pad=4)
    hip_roof(m, U0, U1, V0, V1, Z + UH, 14, 's1', over=3.5, seed=8, ridge=26)
    hips(m, U0, U1, V0, V1, Z + UH, 14, 's2', over=3.5, ridge=26)
    rx0, rx1, ry = U0 - 3.5 + 26, U1 + 3.5 - 26, (V0 + V1) / 2
    m.box(rx0 - 1, rx1 + 1, ry - 1, ry + 1, Z + UH + 13.5, Z + UH + 15.5, front='r2', side='r1', top='r3', solid=False, ground=False)
    for a in (rx0, rx1):
        m.box(a - .8, a + .8, ry - .8, ry + .8, Z + UH + 15, Z + UH + 20, front='r2', solid=False, ground=False, cast=False)
        ball(m, a, ry, Z + UH + 21, 1.5, 'r3')
    chimney(m, 54, 34, Z + UH + 3, Z + UH + 15, 7, 7, 'r1', pots=1, smoke=True)

    # outside stair climbing to the landing at the end door
    L0, L1, S0, S1, sx = 76, 87, 12, 22, 109
    m.box(L0, L1 + 1, S0, S1, Z - 2, Z, front='w2', side='w1', top='w4', solid=False, ground=False)
    for y in (S0 + .5, S1 - 1.5):
        m.box(L1 - 1, L1 + .5, y, y + 1.5, 0, Z - 2, front='w1', side='w0', solid=False, ground=False)
    n = 9
    for i in range(n):
        x = sx - (i + 1) * (sx - L1) / n
        z = (i + 1) * Z / (n + 1)
        m.box(x, x + (sx - L1) / n + .8, S0, S1, z - 1.3, z, front='w3', side='w2', top='w4', solid=False, ground=False)
    for y in (S1, S0 - .3):
        slant(m, L1, Z - 5, sx - 1.5, 0, y, 3.4, 'w1')
        slant(m, L1, Z + 9, sx, 10, y, 1.4, tm)
        slant(m, L1, Z + 4, sx, 5, y, .9, tm)
        for i in range(4):
            x = L1 + i * (sx - L1 - .8) / 3
            z = Z - (x - L1) * Z / (sx - L1)
            m.box(x - .7, x + .7, y - .3, y + .6, max(0, z), z + 10, front=tm, side='c2', solid=False, ground=False, cast=False)
    rail_front(m, X1 + 4, L1, S0 - .3, Z, 10, tm, pitch=5, solid=False, top='white')
    m.solid.append((L0, sx + 1, S0 - 1, S1 + 1, 0))
    # coal bunker beneath, with a shovel
    cb = front_face(20, 9, 'w2')
    boards(cb, 0, 0, cb.w, cb.h, 'w2', pitch=6)
    for q in (0, 19, 38):
        cb.rect(q, 0, 2, cb.h, 'w1')
    m.box(80, 100, -1, 9, 0, 9, front=cb, side='w1', top='ink', solid=True, ground=False)
    for i in range(9):
        r = Rng(i + 3)
        ff = Face(6, 6, 's0'); ff.set(2, 1, 's2'); ff.set(3, 1, 's3'); ff.set(1, 3, 'ink2'); ff.set(4, 4, 'ink')
        m.dome(83 + (i % 5) * 3.5, 2 + (i // 5) * 4, 3, 7.5 + r.next(), 3 + r.next() * 1.6, ff, cast=False)
    m.box(101.6, 102.8, 3.6, 4.4, 4, 15, front='w3', solid=False, ground=False, cast=False)
    m.box(100.4, 104, 3.6, 4.4, 14.4, 15.6, front='w3', solid=False, ground=False, cast=False)
    m.box(100.5, 104, 3, 5, 0, 5, front='s3', side='s1', solid=False, ground=False, cast=False)
    # colour-light signal and a semaphore on one post, at the left
    px, py = -8.5, 14
    m.box(px - 3, px + 3, py - 3, py + 3, 0, 3, front='s3', side='s2', top='s4', solid=True, ground=False)
    m.box(px - 1, px + 1, py - 1, py + 1, 3, 78, front='s5', side='s2', solid=False, ground=False)
    m.box(px - 1, px + 1, py - 1.1, py + 1, 3, 12, front='ink2', side='ink', solid=False, ground=False)
    hd = front_face(9, 19, 'ink2')
    hd.frame(0, 0, 18, 38, 's0')
    for (yy, c, gl) in ((10, 'r3', 'red'), (27, 't3', 'green')):
        hd.ellipse(9, yy, 6.5, 6.5, 'ink'); hd.ellipse(9, yy, 5, 5, c); hd.ellipse(8, yy - 1, 2, 2, 'white')
        hd.glow(4, yy - 5, 10, 10, gl, 1)
    m.box(px - 4.5, px + 4.5, py - 4, py - 1, 40, 59, front=hd, side='ink', top='s1', solid=False, ground=False)
    for z in (50, 59.2):
        m.box(px - 4, px + 4, py - 7, py - 4, z - 1, z, front='ink2', side='ink', top='s0', solid=False, ground=False, cast=False)
    m.light(px, py - 8, 54, 20, 'red', .8); m.light(px, py - 8, 45, 20, 'green', .8)
    arm = front_face(17, 5, 'r2'); arm.rect(6, 0, 5, 10, 'white'); arm.hline(0, 0, 34, 'r3')
    m.box(px - .5, px + 16.5, py - 2.4, py - 1.4, 70, 75, front=arm, side='r1', top='r3', solid=False, ground=False)
    lamp = Face(6, 8, 'ink2'); lamp.rect(1, 1, 4, 5, 'y3'); lamp.glow(1, 1, 4, 5, 'lamp')
    m.box(px - 4, px - 1, py - 2, py, 69, 73, front=lamp, side='ink', solid=False, ground=False)
    m.box(px - 1.6, px + 1.6, py - 1.6, py + 1.6, 78, 79, front='r2', solid=False, ground=False)
    ball(m, px, py, 80.5, 1.8, 'r3')
    for z in range(6, 38, 4):                       # rungs
        m.box(px - 3, px + 3, py - 1.6, py - 1.1, z, z + .8, front='s1', solid=False, ground=False, cast=False)
    m.fx.append(dict(type='blink', at=m.proj(px, py - 4, 54), tint=0xff5a4a))

    # telegraph pole behind the stair
    tx, ty = 95, 42
    m.box(tx - 1.2, tx + 1.2, ty - 1.2, ty + 1.2, 0, 76, front='w2', side='w1', solid=True, ground=False)
    for z in (60, 67):
        m.box(tx - 9, tx + 9, ty - 1.8, ty - .6, z, z + 1.6, front='w3', side='w1', top='w4', solid=False, ground=False)
        for a in (-8, -4.5, 4.5, 8):
            m.box(tx + a - .7, tx + a + .7, ty - 1.8, ty - .6, z + 1.6, z + 4, front='white', side='s4', solid=False, ground=False, cast=False)
    for (a, z) in ((-8, 64), (-8, 71)):
        slant(m, tx + a, z, U1 - 2, Z + UH + 1 + (z - 64) * .3, ty - 1, .6, 'ink2')
    lantern(m, 25, 19, 10, r=22); lantern(m, 49.5, 19, 10, r=22)
    barrel(m, 5, 3, r=3.6, h=9, c='g2', top='u2')
    slab(m, 14, 62, -14, 10, c='s4')
    slab(m, -2, 78, -4, 10, c='s4')
    return m


# ------------------------------------------------------------ streets: houses
def mansard(m, x0, x1, y0, y1, z, rise, run, c, trim='c4', seed=0):
    f = Face((x1 - x0) * S, m.slope_px(run, rise))
    shingles(f, c, course=5, length=7, seed=seed)
    m.roof_front(x0, x1, y0, y0 + run, z, z + rise, f, run, run)
    m.poly([(x1, y0, z), (x1, y1, z), (x1 - run, y1 - run, z + rise), (x1 - run, y0 + run, z + rise)], roof_tex('slate', c, pitch=6, seed=seed), (rise, 0, run))
    e = .5
    for (a, s) in ((x0, 1), (x1, -1)):
        q = [(a - s * .5, y0 - e, z + .2), (a + s * 1.3, y0 - e, z + .2), (a + s * (run + 1.3), y0 + run - e, z + rise + .3), (a + s * (run - .5), y0 + run - e, z + rise + .3)]
        m.poly(q if s > 0 else q[::-1], lt(c, .3), (0, -rise, run))
    t = top_face(x1 - x0 - 2 * run, y1 - y0 - 2 * run, 's2')
    for q in range(0, t.w, 12):
        t.vline(q, 0, t.h, 's3')
    m.top(x0 + run, x1 - run, y0 + run, y1 - run, z + rise, t)
    m.cast(x0 + run, x1 - run, y0 + run, y1 - run, z, z + rise - .5, ground=True)
    m.box(x0 + run - .6, x1 - run + .6, y0 + run - .6, y0 + run + .8, z + rise - .5, z + rise + 1.2, front=trim, side=dk(trim, .1), top=lt(trim, .2), solid=False, ground=False)
    m.box(x1 - run - .8, x1 - run + .6, y0 + run, y1 - run, z + rise - .5, z + rise + 1.2, front=trim, side=dk(trim, .1), top=lt(trim, .2), solid=False, ground=False)


def dormer(m, x, y, z, w, h, wall='c4', roof='s1', d=10, glow='win', k=1.0, tone='blue', rise=None, arch=False, frame='white'):
    """A dormer window standing at depth y on a slope behind it."""
    f = front_face(w, h, wall)
    window(f, 2, 3, f.w - 4, f.h - 4, frame, tone=tone, cols=2, rows=2, glow=glow, k=k, arch=arch, seed=int(x))
    m.box(x, x + w, y, y + d, z, z + h, front=f, side=dk(wall, .05), top=False, solid=False, ground=False)
    rs = rise or w * .42
    g = front_face(w, rs, wall)
    gable_roof(m, x, x + w, y, y + d, z + h, rs, roof, over=1.4, wall=g, wallside=lt(wall, .3) if wall != 'white' else 'white')


def picket(m, x0, x1, y, h=8, c='white'):
    f = front_face(x1 - x0, h)
    for q in range(0, f.w - 2, 5):
        f.rect(q, 2, 3, f.h - 2, c); f.set(q + 1, 1, c); f.vline(q + 2, 2, f.h - 2, dk(c, .16))
    for z in (5, f.h - 5):
        f.rect(0, z, f.w, 2, lt(c, .1)); f.hline(0, z + 1, f.w, dk(c, .2))
    m.front(x0, 0, y, f)
    m.boxes.append((x0, x1, y - .3, y + .3, h - 3, h - 1))
    m.solid.append((x0, x1, y - 1, y + 1.5, 0))


def mailbox(m, x, y, c='u2'):
    m.box(x - .6, x + .6, y - .6, y + .6, 0, 9, front='w2', side='w1', solid=True, ground=False)
    m.box(x - 2, x + 2, y - 3, y + 3, 9, 13, front=c, side=dk(c, .1), top=lt(c, .2), solid=False, ground=False)
    m.box(x + 2, x + 2.6, y - 1, y, 11, 15, front='r3', solid=False, ground=False, cast=False)


def pot(m, x, y, z=0, r=2.6, h=4, c='w3', flowers=True, seed=0, b=3.4, solid=None):
    m.cylinder(x, y, r, z, z + h, c, top='w0', solid=z < 1 if solid is None else solid, ground=False)
    m.cylinder(x, y, r + .5, z + h - 1.2, z + h, lt(c, .15), top='w0', solid=False, ground=False)
    bush(m, x, y, z + h, b, seed=seed, flowers=flowers)


def home_a():
    """A blue clapboard cottage behind a deep white porch with a swing seat."""
    m = Model('home_a')
    bl, rf = mix('u2', 's4', .42), mix('s1', 'u0', .25)
    W, Y, H, F = 52, 10, 34, 4
    f = front_face(W, H, bl)
    boards(f, 0, 0, f.w, f.h, bl, pitch=5, seed=1)
    window(f, 7, 14, 28, 34, 'white', cols=2, rows=2, sill='white', curtain='y3', seed=2)
    door(f, 44, 10, 22, 50, 'r2', glassy=False, frame='white', transom=8, knob='y2')
    window(f, 76, 14, 20, 34, 'white', cols=2, rows=2, sill='white', curtain='y3', k=.3)
    s = side_face(46, H)
    boards(s, 0, 0, s.w, s.h, bl, pitch=5, seed=3)
    s.rect(0, s.h - 6, s.w, 6, 'c1')
    for q in (3, 13):
        window(s, q, 16, 7, 30, 'white', cols=1, rows=2, sill='white')
    m.box(0, W, Y, 56, 0, H, front=f, side=s, top=False)
    g = front_face(W, 24, bl)
    shingles(g, lt(bl, .12), course=6, length=8, seed=5)
    g.ellipse(W, 27, 11, 11, 'white')
    g.ellipse(W, 27, 9, 9, 'u1'); g.ellipse(W - 2, 25, 4, 4, 'u3')
    g.rect(W - 9, 26, 18, 2, 'white'); g.rect(W - 1, 18, 2, 18, 'white')
    for (a, b, w_, h_) in ((W - 7, 20, 6, 6), (W + 1, 20, 6, 6), (W - 7, 28, 6, 6), (W + 1, 28, 6, 6)):
        g.glow(a, b, w_, h_, 'warm', .9)
    gable_roof(m, 0, W, Y, 56, H, 24, rf, over=3, wall=g, wallside='white', seed=2)
    chimney(m, 34, 38, H + 6, H + 27, 7, 7, 'r1', pots=2, smoke=True)
    # porch
    P = -5
    pf = front_face(W + 2, F, 'white')
    for q in range(0, pf.w, 5):
        pf.vline(q, 2, pf.h - 2, 's3')
    fl = top_face(W + 2, Y - P, 'c2')
    for q in range(0, fl.w, 5):
        fl.vline(q, 0, fl.h, 'c1')
    m.box(-1, W + 1, P, Y, 0, F, front=pf, side='s3', top=fl, solid=False, ground=False)
    D0, D1 = 18, 37
    m.solid += [(-1, D0, P, Y, 0), (D1, W + 1, P, Y, 0)]
    m.walkable([(D0, P, F), (D1, P, F), (D1, Y, F), (D0, Y, F)])
    steps(m, D0, D1, P, n=2, rise=2, run=4, c='c4')
    doorway(m, 27.5, F, Y, 11, 25)
    for x in (0, D0 - 1, D1 + 1, W):
        m.box(x - 1, x + 1, P + .5, P + 2.5, F, 27, front='white', side='s4', solid=False, ground=False)
        for (dx, w_) in ((-2.4, 1.4), (1, 1.4)):
            m.box(x + dx, x + dx + w_, P + .6, P + 2, 25, 27, front='white', solid=False, ground=False, cast=False)
    rail_front(m, 1, D0 - 2, P + 1, F, 8, 'white', pitch=4, posts=False, top='white')
    rail_front(m, D1 + 2, W - 1, P + 1, F, 8, 'white', pitch=4, posts=False, top='white')
    rail_side(m, W, P + 1, Y, F, F, 8, 'white', top='white', pitch=4)
    pr = Face((W + 6) * S, m.slope_px(Y - P + 2.5, 6))
    shingles(pr, rf, seed=6)
    pr.rect(0, pr.h - 2, pr.w, 2, 'white')
    m.roof_front(-3, W + 3, P - 2.5, Y, 28, 34, pr, 3, 3)
    m.front(-2, 26.4, P - .5, 'white', w=W + 4, h=2)
    m.poly([(W + 3, P - 2.5, 28), (W + 3, Y, 28), (W, Y, 34)], roof_tex('slate', rf), (6, 0, 3))
    # swing seat, a chair cushion, pots, letterbox
    m.box(3, 14, 5, 9, F + 3.4, F + 4.6, front='w3', side='w2', top='w4', solid=False, ground=False)
    m.box(3, 14, 8.6, 9.4, F + 5, F + 9, front='w3', side='w2', top='w4', solid=False, ground=False)
    for x in (3.4, 13):
        m.box(x, x + .5, 6, 6.6, F + 4, 26, front='s1', solid=False, ground=False, cast=False)
    lantern(m, 19.8, 15, Y, r=22)
    m.light(27, 0, 25, 22, 'lamp', .7)
    pot(m, 47, 3, F, seed=3, solid=False)
    bush(m, 5, -9, 0, 4.2, 3, flowers=True); bush(m, 12, -9.5, 0, 3.6, 5, flowers=True); bush(m, 45, -9, 0, 4, 8, flowers=True)
    m.solid += [(1, 16, -12, -5, 0), (41, 49, -12, -5, 0)]
    slab(m, D0 - 1, D1 + 1, -19, -5, c='c3')
    return m


def home_b():
    """A tall brick rowhouse: a stoop, a two-storey bay, stone lintels, a slate mansard with dormers."""
    m = Model('home_b')
    br, st, sl = 'r2', 'c3', 's0'
    W, Y, D, H, F = 46, 8, 47, 58, 6
    f = front_face(W, H)
    bricks(f, 0, 0, f.w, f.h, br, seed=7)
    f.rect(0, f.h - 12, f.w, 12, 'c2'); ashlar(f, 0, f.h - 12, f.w, 12, 'c2', bh=6, bw=16)
    f.rect(6, 34, 30, 70, st)
    f.rect(4, 32, 34, 5, 'c4'); f.hline(4, 37, 34, 'c1')
    door(f, 10, 54, 22, 50, 'g0', knob='y2', frame='c4', transom=10)
    window(f, 10, 10, 20, 24, 'white', cols=2, rows=2, lintel=st, sill=st, k=.9, curtain='c4')
    window(f, 60, 10, 20, 24, 'white', cols=2, rows=2, lintel=st, sill=st, k=.25)
    s = side_face(D - Y, H)
    bricks(s, 0, 0, s.w, s.h, br, length=6, seed=8)
    s.rect(0, s.h - 12, s.w, 12, 'c2')
    for yy in (14, 58):
        for q in (3, 11):
            window(s, q, yy, 6, 26, 'white', cols=1, rows=2, sill=st, k=.9 if q + yy != 25 else .2)
    m.box(0, W, Y, D, 0, H, front=f, side=s, top=False)
    cornice(m, 0, W, Y, D, H - 2, 'c4', out=2, h=3)
    mansard(m, 0, W, Y, D, H + 1, 13, 6, sl, trim='s3', seed=4)
    for x in (6, 29):
        dormer(m, x, Y + .5, H + 1, 11, 10, 'c4', sl, d=8, k=1 if x < 10 else .3, rise=5)
    chimney(m, 33, 26, H + 9, H + 17.5, 7, 9, 'r1', pots=3)
    # the bay
    bx0, bx1, by = 24, 43, 3
    b = front_face(bx1 - bx0, 36, st)
    for yy in (4, 40):
        window(b, 6, yy, 26, 26, 'white', cols=2, rows=2, curtain=('r3', 'u3')[yy > 9], plant=yy > 9, k=1 if yy > 9 else .8)
    b.rect(0, 33, b.w, 5, 'c4'); b.hline(0, 38, b.w, 'c1'); b.hline(0, 69, b.w, 'c1')
    bs = side_face(Y - by, 36, dk(st, .1))
    m.box(bx0, bx1, by, Y, F - 1, 41, front=b, side=bs, top='c4', solid=False, ground=False)
    m.box(bx0 + 1, bx1 - 1, by + 1, Y, 0, F, front='c2', side='c1', solid=True, ground=False)
    m.box(bx0 - 1, bx1 + 1, by - 1, Y, 41, 43, front='c4', side='c2', top='s1', solid=False, ground=False)
    # stoop
    m.box(1, 21, 0, Y, 0, F, front=st, side='c2', top='c4', solid=False, ground=False)
    m.walkable([(1, 0, F), (21, 0, F), (21, Y, F), (1, Y, F)])
    steps(m, 1, 21, 0, n=3, rise=2, run=4, c='c4')
    rail_side(m, .7, -12, 0, 0, F, 9, 'ink2', top='s1', pitch=4)
    rail_side(m, 21.3, -12, 0, 0, F, 9, 'ink2', top='s1', pitch=4)
    for x in (.7, 21.3):
        m.box(x - 1.2, x + 1.2, -13.4, -11, 0, 11, front='ink2', side='ink', top='s1', solid=True, ground=False)
        ball(m, x, -12.2, 12.2, 1.4, 'y2')
    doorway(m, 10.5, F, Y, 11, 25)
    lantern(m, 21, 24, Y, r=22)
    m.light(11, 0, 26, 20, 'lamp', .7)
    # area railing, bin and a bicycle-high hedge
    rail_front(m, 24, W, -4, 0, 9, 'ink2', pitch=4, top='s1')
    rail_side(m, W, -4, Y, 0, 0, 9, 'ink2', top='s1', pitch=4)
    for i in range(3):
        bush(m, 28 + i * 6.5, 0, 0, 3.6, seed=i + 4, flowers=i == 1)
    slab(m, 0, W, -14, Y, c='s4')
    return m


def home_c():
    """A sunny yellow bungalow under a big low hipped roof, with a dormer, a porch in the corner and a picket fence."""
    m = Model('home_c')
    ye, rf = mix('y2', 'c4', .35), mix('w2', 'r2', .35)
    W, Y, D, H = 54, 10, 57, 29
    f = front_face(W, H, ye)
    plaster(f, 0, 0, f.w, f.h, ye, 3)
    f.rect(0, f.h - 12, f.w, 12, 'c1'); bricks(f, 0, f.h - 12, f.w, 12, 'w2', seed=2)
    f.hline(0, f.h - 13, f.w, 'c4')
    # picture window, three lights
    window(f, 48, 10, 48, 32, 'white', cols=4, rows=1, sill='white', curtain='r3', plant=True, tone='teal')
    f.vline(48 + 15, 12, 28, 'white'); f.vline(48 + 32, 12, 28, 'white')
    s = side_face(D - Y, H, ye)
    s.rect(0, s.h - 12, s.w, 12, 'w2')
    for q in (3, 13):
        window(s, q, 12, 7, 26, 'white', cols=1, rows=2, sill='white')
    # the corner porch is a bite out of the left: wall set back behind a square pier
    m.box(22, W, Y, D, 0, H, front=_crop(f, 44), side=s, top=False)
    i = front_face(22, H, ye)
    plaster(i, 0, 0, i.w, i.h, dk(ye, .05), 5)
    door(i, 14, 8, 22, 50, 't1', knob='y2', frame='white')
    i.rect(18, 15, 14, 10, 'white'); i.rect(19, 16, 12, 8, 'u2'); i.rect(21, 17, 3, 6, 'u4'); i.glow(19, 16, 12, 8, 'door')
    m.box(0, 22, Y + 9, D, 0, H, front=i, side=False, top=False)
    m.box(-.5, 3, Y, Y + 4, 0, 9, front='w2', side='w1', top='c4', solid=True, ground=False)
    m.box(.2, 2.4, Y + .8, Y + 3.2, 9, H, front='white', side='s4', solid=False, ground=False)
    m.box(0, 22, Y, Y + 3, H - 3, H, front='white', side=False, top=False, solid=False, ground=False)
    doorway(m, 12.5, 0, Y + 9, 11, 25)
    lantern(m, 20, 17, Y + 9, r=22)
    m.light(10, Y, 22, 20, 'lamp', .7)
    hip_roof(m, 0, W, Y, D, H, 24, rf, over=3, seed=6, ridge=25)
    hips(m, 0, W, Y, D, H, 24, lt(rf, .22), over=3, ridge=25)
    # wide shed dormer
    d = front_face(20, 9, 'white')
    for q in (2, 14, 26):
        glass(d, q, 3, 11, 12, 'blue', seed=q); d.glow(q, 3, 11, 12, 'warm', .95 if q != 14 else .5)
    m.box(17, 37, 16, 30, H + 7, H + 16, front=d, side=ye, top=False, solid=False, ground=False)
    dr = Face(48, m.slope_px(12, 4)); shingles(dr, rf, seed=8); dr.rect(0, dr.h - 2, dr.w, 2, 'white')
    m.roof_front(15, 39, 13.5, 27, H + 15.5, H + 19.5, dr)
    chimney(m, 42, 36, H + 8, H + 26, 7, 7, 'c1', pots=1)
    # garden: path between picket runs, sunflowers, letterbox
    picket(m, 23, W + 1, -6); picket(m, -1.5, .5, -6)
    for q in range(4):
        x = 27 + q * 7
        m.box(x - .4, x + .4, 5, 5.8, 0, 12 + (q % 2) * 3, front='g2', solid=False, ground=False, cast=False)
        sf = Face(12, 12)
        sf.ellipse(6, 6, 5.5, 5.5, 'y1'); sf.ellipse(6, 6, 4.8, 4.8, 'y2'); sf.ellipse(6, 6, 2.2, 2.2, 'w1')
        m.front(x - 3, 10 + (q % 2) * 3, 4.8, sf)
        bush(m, x, 6, 0, 3.4, seed=q, flowers=q % 2 == 1)
    m.solid.append((22, W, 2, Y, 0))
    mailbox(m, 25, -9, 'r2')
    slab(m, 1.5, 22, -13, Y + 9, c='c3')
    return m


def _crop(f, x):
    """The part of a face to the right of x px."""
    g = Face(f.w - x, f.h)
    for yy in range(f.h):
        for xx in range(x, f.w):
            g.px[xx - x, yy] = f.px[xx, yy]
    g.glows = [(a - x,) + tuple(r) for (a, *r) in f.glows]
    return g


def home_d():
    """A gardener's green cottage: a steep shingled gable, a great round window, and a glasshouse on its sunny side."""
    m = Model('home_d')
    gr, rf = mix('g3', 'c3', .45), mix('w3', 'w2', .5)
    W, Y, D, H = 36, 8, 56, 26
    f = front_face(W, H, gr)
    boards(f, 0, 0, f.w, f.h, gr, pitch=7, vertical=True, seed=2)
    ashlar(f, 0, f.h - 9, f.w, 9, 'c2', bh=9, bw=12, seed=1)
    f.rect(10, 4, 28, 48, 'c4')
    f.ellipse(24, 14, 16, 13, 'c4')
    for j in range(2, 52):                           # round-headed plank door
        v = 14 - j
        half = 11 if v <= 0 else max(0, 11 * math.sqrt(max(0, 1 - (v / 12) ** 2)))
        for q in range(int(24 - half), int(24 + half)):
            f.set(q, j, 'w3' if (q // 5) % 2 else mix('w3', 'w2', .4))
    f.ellipse(24, 16, 4, 4, 'w1'); f.ellipse(24, 16, 3, 3, 'y2'); f.glow(21, 13, 6, 6, 'door')
    for yy in (26, 42):
        f.hline(14, yy, 11, 's0')
    f.rect(31, 32, 2, 3, 'y2')
    window(f, 48, 10, 18, 26, 'white', cols=2, rows=2, box='w3', tone='teal', seed=3)
    s = side_face(D - Y, H, dk(gr, .05))
    window(s, 15, 10, 6, 24, 'white', cols=1, rows=2)
    m.box(0, W, Y, D, 0, H, front=f, side=s, top=False)
    R = 32
    g = front_face(W, R, gr)
    boards(g, 0, 0, g.w, g.h, lt(gr, .08), pitch=7, vertical=True, seed=6)
    c = W
    g.ellipse(c, 40, 14.5, 14.5, 'w2'); g.ellipse(c, 40, 13, 13, 'white'); g.ellipse(c, 40, 11, 11, 'u1')
    for j in range(-10, 11):
        for q in range(-10, 11):
            if q * q + j * j < 112 and 2 < (q + j // 2 + 12) % 14 < 6:
                g.set(c + q, 40 + j, 'u3')
    for j in range(-10, 11, 2):
        h_ = int(math.sqrt(max(0, 116 - j * j)))
        g.glow(c - h_, 40 + j, 2 * h_, 2, 'warm', 1)
    g.rect(c - 1, 29, 2, 22, 'white'); g.rect(c - 11, 39, 22, 2, 'white')
    for (dx, dy) in ((-6, -6), (6, -6), (-6, 6), (6, 6)):
        g.set(c + dx, 40 + dy, 'white')
    gable_roof(m, 0, W, Y, D, H, R, rf, over=3.5, wall=g, wallside='c4', seed=9)
    chimney(m, 23, 32, H + 8, H + 30, 6, 7, 'c1', pots=1, smoke=True)
    m.box(W / 2 - .4, W / 2 + .4, Y + 2, Y + 3, H + R, H + R + 9, front='ink2', solid=False, ground=False, cast=False)
    v = Face(18, 9)                                  # a hare on the weathervane
    v.rect(0, 7, 18, 1, 'ink2'); v.ellipse(8, 4.5, 4.5, 2.6, 'ink2'); v.rect(12, 1, 4, 4, 'ink2'); v.rect(10, 0, 4, 1, 'ink2'); v.rect(3, 5, 2, 3, 'ink2')
    m.front(W / 2 - 4.5, H + R + 6, Y + 2.4, v)
    doorway(m, 12, 0, Y, 11, 25)
    # glasshouse: glazed front, glazed lean-to roof
    G0, G1, GY0, GY1, GH = 36, 57, 12, 46, 18
    b = front_face(G1 - G0, 6)
    bricks(b, 0, 0, b.w, b.h, 'r2', seed=4)
    m.box(G0, G1, GY0, GY1, 0, 6, front=b, side='r1', top='c3', solid=True)

    def panes(f, seed):
        f.rect(0, 0, f.w, f.h, mix('u3', 'g3', .30))
        r = Rng(seed)
        for _ in range(f.w * f.h // 26):
            a, q = r.int(0, f.w - 1), r.int(f.h // 3, f.h - 1)
            f.ellipse(a, q, 2.2, 2, ('g2', 'g3', 'g1', 'g2')[r.int(0, 3)])
        for _ in range(f.w // 5):
            f.rect(r.int(1, max(1, f.w - 3)), r.int(f.h // 3, f.h - 3), 2, 2, ('r3', 'k1', 'y2')[r.int(0, 2)])
        f.glow(0, 0, f.w, f.h, 'green', .62)
        f.glow(0, 0, f.w, f.h // 3, 'warm', .8)
    gf = front_face(G1 - G0, GH - 6); panes(gf, 5)
    for q in range(0, gf.w, 8):
        gf.vline(q, 0, gf.h, 'white'); gf.glow(q, 0, 1, gf.h, 'win', .1)
    for q in (0, 1, gf.h - 1):
        gf.hline(0, q, gf.w, 'white')
    gs = side_face(GY1 - GY0, GH - 6); panes(gs, 6)
    for q in range(0, gs.w, 4):
        gs.vline(q, 0, gs.h, 'white'); gs.glow(q, 0, 1, gs.h, 'win', .1)
    m.box(G0, G1, GY0, GY1, 6, GH, front=gf, side=gs, top=False, solid=False)
    rs = 13
    tg = front_face(G1 - G0, rs); panes(tg, 8)
    for q in range(0, tg.w, 8):
        tg.vline(q, 0, tg.h, 'white')
    for r in range(tg.h):
        e = int(tg.w * (r + 1) / tg.h)
        for q in range(e, tg.w):
            tg.set(q, r, None)
        for q in range(max(0, e - 4), e):
            tg.set(q, r, 'white')
    m.front(G0, GH, GY0, tg)

    gt = Face(68, 40, 'u3')
    for y in range(40):
        for x in range(68):
            if (x + y) % 23 < 6:
                gt.set(x, y, 'u4')
    gt.glow(0, 0, 68, 40, 'green', .6)
    for x in range(0, 68, 11):
        gt.rect(x, 0, 2, 40, 'white'); gt.glow(x, 0, 2, 40, 'win', .15)
    for y in (0, 18, 37):
        gt.rect(0, y, 68, 3, 'white'); gt.glow(0, y, 68, 3, 'win', .15)
    m.quad((G1 + 1, GY0 - 1, GH), (0, GY1 - GY0 + 1, 0), (G0 - G1 - 1, 0, rs + .6), gt, (rs, 0, G1 - G0))
    for i in range(3):
        m.cast(G0, G1 - i * 7, GY0, GY1, GH + i * 4 - 4, GH + i * 4 - 1)

    m.light(47, 8, 10, 22, 'green', .6)
    # pots by the glasshouse, watering can, climbing rose round the door
    pot(m, 40, 6, r=2.4, h=4, seed=1, b=3); pot(m, 47, 7, r=2.8, h=5, seed=2, b=3.6); pot(m, 54, 6, r=2.2, h=3.4, seed=4, b=2.8)
    m.cylinder(28, 3, 2.4, 0, 4, 's3', top='s1', solid=True, ground=False)
    slant(m, 30, 2, 33, 5, 2.6, 1, 's2')
    for (x, z) in ((3, 4), (2.6, 9), (3.2, 14), (3.6, 19), (5.5, 24), (9, 27.5), (13, 28.6), (17, 27.5)):
        bush(m, x, Y - .2, z, 2.3, seed=int(x * 3 + z), flowers=True)
    lantern(m, 21.6, 17, Y, r=22)
    slab(m, 2, 23, -13, Y, c='c3')
    return m


# ------------------------------------------------------------- streets: shops
def shop_cafe():
    """The café: coffee-and-cream corner shop with a roof terrace under string lights and a giant steaming cup."""
    m = Model('shop_cafe')
    wl, wd, gn = 'c4', 'w1', 'g1'
    W, Y, D, H = 64, 8, 52, 62
    f = front_face(W, H, wl)
    plaster(f, 0, 0, f.w, f.h, wl, 1)
    for x in (8, 48, 92):
        window(f, x, 12, 26 if x != 48 else 34, 26, 'w2', cols=2, rows=2, lintel='c2', sill='c2', shutters=None, curtain='y3' if x != 92 else None, k=1 if x != 48 else .3, box='w2' if x == 48 else None, seed=x)
    f.rect(0, 44, f.w, f.h - 44, wd)
    f.rect(0, 44, f.w, 3, 'w3')
    for a in (0, 82, f.w - 6):
        f.rect(a, 62, 6, 62, 'w2'); f.vline(a, 62, 62, 'w3')
    shop_window(f, 8, 66, 72, 46, 'w3', goods=['c4', 'w3', 'r3', 'c3', 'y1'], mull=3, seed=5)
    # a counter with an espresso machine and pendant lamps
    f.rect(16, 88, 16, 12, 's4'); f.rect(18, 91, 12, 3, 's1'); f.rect(18, 84, 3, 4, 'c4'); f.rect(24, 84, 3, 4, 'c4')
    for x in (22, 44, 66):
        f.vline(x, 69, 6, 'ink'); f.rect(x - 2, 75, 5, 3, 'y2'); f.glow(x - 2, 75, 5, 3, 'lamp')
    door(f, 92, 72, 24, 52, gn, glassy=True, frame='w3', transom=8, knob='y2')
    s = side_face(D - Y, H, wl)
    for yy in (12, 70):
        for q in (4, 13):
            window(s, q, yy, 6, 28, 'w2', cols=1, rows=2, sill='c2', k=.9 if q == 4 else .4)
    s.rect(0, 44, s.w, 14, wd)
    parapet_box(m, 0, W, Y, D, 0, H, f, s, roof='w3', rim='c3', lip=3)
    cornice(m, 0, W, Y, D, H - 3, 'c3', out=1.5, h=2)
    sign(m, 'CAFE', 26, 31, Y, face=gn, ink='y3', rim='y1', w=40)
    awning(m, 2, 41, Y, 30, drop=4, out=8, c=gn, c2='c4', stripe=4, valance=2)
    awning(m, 43, 61, Y, 30, drop=4, out=6, c=gn, c2='c4', stripe=3, valance=2)
    doorway(m, 52, 0, Y, 12, 26)
    # roof terrace
    rail_front(m, 1, W - 1, Y + 1, H, 6, 'ink2', pitch=4, solid=False, top='s1')
    for (x, y) in ((3, 12), (W - 3, 12), (W - 3, D - 4), (3, D - 4)):
        m.box(x - .6, x + .6, y - .6, y + .6, H - 3, H + 15, front='w1', solid=False, ground=False, cast=False)
    for (x0, y0, x1, y1) in ((3, 12, W - 3, 12), (3, D - 4, W - 3, D - 4)):
        for i in range(9):
            q = (i + .5) / 9
            z = H + 14.5 - 5 * math.sin(math.pi * q)
            ball(m, x0 + (x1 - x0) * q, y0, z, .9, 'y3', 'lamp')
        for i in range(12):
            q0, q1 = i / 12, (i + 1) / 12
            slant(m, x0 + (x1 - x0) * q0, H + 15 - 5 * math.sin(math.pi * q0), x0 + (x1 - x0) * q1, H + 15 - 5 * math.sin(math.pi * q1), y0 + .5, .5, 'ink2')
    m.cylinder(48, 30, 5, H + 1, H + 2, 'c4', top='white', solid=False, ground=False)
    m.box(47.6, 48.4, 29.6, 30.4, H - 3, H + 12, front='w4', solid=False, ground=False, cast=False)
    um = Face(48, 8, 'r3')
    for q in range(0, 48, 12):
        um.rect(q, 0, 6, 8, 'c4')
    m.cone(48, 30, 9, H + 10, H + 16, um)
    # the cup
    cp = Face(48, 20, 'white'); cp.rect(0, 7, 48, 4, gn); cp.hline(0, 0, 48, 's5')
    m.cylinder(20, 26, 12, H - 3, H - 1, 'white', top='s5', solid=False, ground=False)
    m.cylinder(20, 26, 8, H - 1, H + 10, cp, top=False, solid=False, ground=False)
    cf = Face(32, 16, 'w2'); cf.ellipse(16, 8, 9, 4, 'w3'); cf.ellipse(16, 8, 5, 2, 'w4')
    m.cylinder(20, 26, 8, H + 9.8, H + 10, 'white', top='white', solid=False, ground=False)
    m.cylinder(20, 26, 6.8, H + 10, H + 10.1, 'w1', top=cf, solid=False, ground=False, cast=False)
    for i in range(9):
        a = -math.pi / 2 + i * math.pi / 8
        ball(m, 27.5 + 5 * math.cos(a), 25, H + 4.5 + 4 * math.sin(a), 1.2, 'white')
    m.fx.append(dict(type='smoke', at=m.proj(20, 26, H + 11)))
    # pavement tables
    for x in (9, 30):
        m.cylinder(x, -4, .7, 0, 8, 'ink2', solid=False, ground=False)
        m.cylinder(x, -4, 4.4, 8, 9, 'c4', top='white', solid=False, ground=False)
        m.cylinder(x - 1, -4.5, 1, 9, 10.6, gn, top='w1', solid=False, ground=False, cast=False)
        m.discs.append((x, -4, 4.4, 0))
    for (x, y) in ((2.5, -3), (16.5, -3), (23.5, -3), (37, -3)):
        m.cylinder(x, y, 2.4, 4.6, 5.8, 'r2', top='r3', solid=False, ground=False)
        m.box(x - .5, x + .5, y - .5, y + .5, 0, 4.6, front='ink2', solid=False, ground=False)
        m.discs.append((x, y, 2.2, 0))
    lantern(m, 42.4, 20, Y, r=22)
    slab(m, 1, W, -11, Y, c='s4')
    return m


def shop_bakery():
    """The bakery: a stepped Dutch gable in warm brick, loaves in the window, a gilt pretzel and a hot chimney."""
    m = Model('shop_bakery')
    br, st = mix('y0', 'w3', .45), 'c4'
    W, Y, D, H = 58, 8, 48, 54
    f = front_face(W, H)
    bricks(f, 0, 0, f.w, f.h, br, seed=4)
    for x in (10, 47, 84):
        window(f, x, 5, 22, 23, 'white', cols=2, rows=2, lintel=st, sill=st, curtain='c4', k=1 if x != 84 else .3, seed=x)
    f.rect(0, 46, f.w, f.h - 46, 'r1')
    f.rect(0, 46, f.w, 2, 'r3')
    shop_window(f, 44, 58, 66, 38, 'c4', goods=None, mull=3, seed=2)
    f.rect(47, 80, 60, 13, 'w2'); f.hline(47, 80, 60, 'w4'); f.hline(47, 87, 60, 'w4')
    r = Rng(9)
    for row, yy in enumerate((77, 84, 91)):          # loaves, buns, a cake
        for i in range(8):
            a = 50 + i * 7 + row
            f.ellipse(a + 2, yy, 2.8, 2, ('w4', 'y1', 'w3')[r.int(0, 2)]); f.hline(a + 1, yy - 1, 2, 'y3')
    f.rect(90, 70, 12, 7, 'k1'); f.rect(90, 70, 12, 2, 'white'); f.set(95, 68, 'r3'); f.set(96, 68, 'r3')
    f.rect(44, 98, 66, 10, 'r2'); f.frame(47, 100, 28, 6, 'r1'); f.frame(79, 100, 28, 6, 'r1')
    f.glow(47, 61, 60, 32, 'shop', .85)
    door(f, 10, 58, 24, 50, 'c4', glassy=True, frame='r0', knob='y1')
    s = side_face(D - Y, H)
    bricks(s, 0, 0, s.w, s.h, br, length=6, seed=5)
    for q in (4, 12):
        window(s, q, 10, 6, 26, 'white', cols=1, rows=2, sill=st)
    s.rect(3, 62, 14, 46, 'r1')
    m.box(0, W, Y, D, 0, H, front=f, side=s, top=False)
    gable_roof(m, 0, W, Y + 3, D, H, 21, 'r1', over=1, wall=None, wallside=st, seed=3)
    # stepped gable, standing proud of the roof
    G = 34
    for k, cc in ((1, st), (0, None)):
        g = front_face(W, G)
        bricks(g, 0, 0, g.w, g.h, br, seed=6)
        n = 5
        for rr in range(g.h):
            i = min(n - 1, (g.h - 1 - rr) * n // g.h)
            cut = i * 11
            for q in list(range(0, cut)) + list(range(g.w - cut, g.w)):
                g.set(q, rr, None)
            if rr - (g.h - (i + 1) * g.h // n) < 3 or min(n - 1, (g.h - 1 - max(0, rr - 4)) * n // g.h) != i:
                for q in range(cut, g.w - cut):
                    if not (cut + 11 <= q < g.w - cut - 11) or i == n - 1:
                        g.set(q, rr, st if (rr % 14) not in (3,) else dk(st, .25))
        if k == 0:
            window(g, W - 11, 36, 22, 28, 'white', cols=2, rows=2, lintel=st, sill=st, arch=True, k=.9)
            m.front(0, H, Y, g)
        else:
            e = Face(g.w, g.h)
            for rr in range(g.h):
                for q in range(g.w):
                    if g.opaque(q, rr):
                        e.set(q, rr, dk(st, .1))
            for dy in (1, 2, 3):
                m.front(0, H, Y + dy, e)
    for i in range(5):
        m.cast(i * 5.5, W - i * 5.5, Y, Y + 3, H + G * i / 5, H + G * (i + 1) / 5 - .5)
    # a gilt pretzel high on the gable
    pz = Face(28, 24)
    half = [(-.42, .74), (-.18, .42), (.12, .06), (.42, -.42), (.68, -.78), (.95, -.62), (.98, -.1), (.74, .5), (.36, .86), (0, .95)]
    for pas, rad, cc in ((0, 3.1, 'w2'), (1, 2.2, 'y1'), (2, .9, 'y3')):
        for sgn in (1, -1):
            for (ax, ay), (bx, by) in zip(half, half[1:]):
                for q in range(24):
                    x, y = 13.5 + sgn * (ax + (bx - ax) * q / 24) * 10.4, 11.5 + (ay + (by - ay) * q / 24) * 8.6
                    o = -1 if pas == 2 else 0
                    pz.ellipse(x + o, y + o, rad, rad, cc)
    m.front(W / 2 - 7, H + 19.5, Y - .8, pz)
    chimney(m, 42, 26, H + 4, H + 23, 8, 8, 'r1', pots=2, smoke=True)
    sign(m, 'BAKERY', 29, 31, Y, face='r1', ink='y3', rim='y1', w=46)
    awning(m, 21, W - 1, Y, 30, drop=4, out=9, c='r3', c2='c4', stripe=4, valance=3)
    doorway(m, 11, 0, Y, 12, 25)
    lantern(m, 3, 18, Y, r=22); lantern(m, 19.6, 18, Y, r=22)
    # bread cart and flour sacks
    m.box(30, 50, -7, 1, 5, 8, front='w3', side='w2', top='w1', solid=False, ground=False)
    m.solid.append((29, 52, -8, 2, 0))
    for i in range(10):
        ff = Face(6, 4, ('w4', 'y1', 'w3')[i % 3]); ff.set(2, 1, 'y3'); ff.set(3, 1, 'y3')
        m.dome(32 + (i % 5) * 4, -5 + (i // 5) * 4, 2.1, 8, 2.6, ff, cast=False)
    for x in (33, 47):
        wf = Face(16, 16); wf.ellipse(8, 8, 8, 8, 'w1'); wf.ellipse(8, 8, 6, 6, 'c2'); wf.rect(7, 1, 2, 14, 'w1'); wf.rect(1, 7, 14, 2, 'w1'); wf.ellipse(8, 8, 2, 2, 'y1')
        for j in range(16):
            for q in range(16):
                if math.hypot(q - 7.5, j - 7.5) > 7.9:
                    wf.set(q, j, None)
        m.front(x - 4, 0, -7.4, wf)
    slant(m, 50, 6, 57, 9, -6, 1.2, 'w3')
    for (x, y) in ((55, 3), (24, 3)):
        m.dome(x, y, 3.2, 0, 7, 'c3'); m.box(x - 1.4, x + 1.4, y - 1, y + 1, 6, 8.4, front='c2', solid=False, ground=False, cast=False)
        m.discs.append((x, y, 3, 0))
    slab(m, 1, W, -13, Y, c='c3')
    return m


def shop_books():
    """The bookshop: oxblood shopfront, green-grey brick, an oriel full of shelves, a slate mansard with dormers."""
    m = Model('shop_books')
    br, pn, sl = mix('c1', 'u1', .34), 'u0', mix('s1', 't0', .35)
    W, Y, D, H = 62, 8, 52, 56
    f = front_face(W, H)
    bricks(f, 0, 0, f.w, f.h, br, seed=9)
    for x in (8, 94):
        window(f, x, 8, 22, 28, 'white', cols=2, rows=3, lintel='c3', sill='c3', k=1 if x > 50 else .3)
    f.rect(0, 46, f.w, f.h - 46, pn)
    f.rect(0, 46, f.w, 2, 'y1')

    def shelves(f, x, y, w, h, seed):
        f.rect(x, y, w, h, 'w1')
        r = Rng(seed)
        for yy in range(y, y + h - 3, 9):
            q = x + 1
            while q < x + w - 2:
                bw, bh = r.int(2, 3), r.int(5, 7)
                f.rect(q, yy + 8 - bh, bw, bh, ('r2', 'u2', 'g2', 'y1', 'c3', 'p1', 't1', 'r3')[r.int(0, 7)])
                q += bw + (1 if r.next() < .25 else 0)
            f.hline(x, yy + 8, w, 'w3')
        f.glow(x, y, w, h, 'shop', .8)
    for (x, w) in ((6, 36), (82, 36)):
        f.rect(x, 58, w, 42, 'y1'); f.rect(x + 1, 59, w - 2, 40, pn)
        shelves(f, x + 3, 61, w - 6, 36, x)
        f.vline(x + w // 2, 61, 36, pn); f.glow(x + w // 2, 61, 1, 36, 'win', 0)
        for j in range(30):
            q = x + 8 + (30 - j) // 2
            f.set(q, 62 + j, 'u4'); f.set(q + 1, 62 + j, 'u3')
        f.frame(x + 2, 102, w - 4, 7, 'u1')
    door(f, 49, 60, 26, 52, 'r1', glassy=True, frame='y1', knob='y2')
    s = side_face(D - Y, H)
    bricks(s, 0, 0, s.w, s.h, br, length=6, seed=3)
    for yy in (8, 62):
        for q in (4, 13):
            window(s, q, yy, 6, 28, 'white', cols=1, rows=3, sill='c3', k=.9 if q == 13 else .3)
    m.box(0, W, Y, D, 0, H, front=f, side=s, top=False)
    cornice(m, 0, W, Y, D, H - 2, 'c3', out=2, h=3)
    mansard(m, 0, W, Y, D, H + 1, 15, 7, sl, trim='s3', seed=6)
    for x in (7, 43):
        dormer(m, x, Y + 1, H + 1, 12, 11, 'c4', sl, d=9, rise=5.5, k=1 if x < 20 else .4)
    chimney(m, 48, 27, H + 12, H + 23, 8, 9, 'c1', pots=3)
    # oriel over the door
    o = front_face(22, 21, 'c4')
    o.rect(3, 4, 38, 30, pn)
    shelves(o, 4, 5, 36, 28, 77)
    for q in (4, 15, 27, 38):
        o.rect(q, 4, 2, 30, 'white'); o.glow(q, 4, 2, 30, 'win', .1)
    o.ellipse(21.5, 28, 4.6, 6, 'ink2'); o.rect(18, 17, 8, 7, 'ink2'); o.rect(18, 15, 2, 3, 'ink2'); o.rect(24, 15, 2, 3, 'ink2'); o.rect(19, 19, 2, 2, 'y2'); o.rect(23, 19, 2, 2, 'y2'); o.rect(20, 25, 3, 4, 'white')   # shop cat
    o.glow(17, 15, 10, 19, 'warm', .15); o.glow(19, 19, 2, 2, 'warm', 1); o.glow(23, 19, 2, 2, 'warm', 1)
    m.box(20, 42, 2, Y, 40, 61 - 3, front=_top(o, 36), side=dk('c4', .08), top=False, solid=False, ground=False)
    ro = Face(52, m.slope_px(7, 5)); shingles(ro, sl, seed=2)
    m.roof_front(18.5, 43.5, 1, Y, 58, 63, ro, 3, 3)
    sign(m, 'BOOKS', 31, 31, 2.5, face='r1', ink='y3', rim='y1', w=42)
    m.box(12, 50, 3, Y, 31, 40, front=pn, side='u0', top='u1', solid=False, ground=False)
    # a giant open book on the ridge
    bk = Face(44, 24)
    for q in range(44):
        k = abs(q - 21.5)
        top = int(3 + (1 - math.sin(min(1, k / 20) * math.pi * .8)) * 4)
        for j in range(top, 20 - int((1 - k / 22) * 0)):
            bk.set(q, j, 'white' if q < 22 else 'c4')
        for j in range(20, 23):
            bk.set(q, j, 'r2')
        if 2 < k < 19:
            for j in range(top + 3, 18, 3):
                bk.set(q, j, 's3')
    bk.rect(21, 6, 2, 16, 'c1')
    bk.rect(28, 4, 4, 12, 'r3')
    m.front(20, H + 16.5, Y + 10, bk)
    m.cast(20, 42, Y + 10, Y + 11, H + 17, H + 27)
    m.box(29, 33, Y + 10.5, Y + 13, H + 15, H + 18, front='s1', solid=False, ground=False)
    m.light(31, Y, H + 18, 24, 'lamp', .8)
    doorway(m, 31, 0, Y, 13, 26)
    lantern(m, 22.6, 19, Y, r=20); lantern(m, 39.4, 19, Y, r=20)
    # barrows of bargains
    for x in (1, 44):
        c = front_face(17, 8, 'g1')
        c.frame(0, 0, 34, 16, 'g2'); c.rect(5, 4, 24, 7, 'c4'); small_text(c, 'SALE', 8, 5, 'r2')
        m.box(x, x + 17, -8, -1, 4, 12, front=c, side='g0', top='w1', solid=False, ground=False)
        m.solid.append((x, x + 17, -8, 0, 0))
        r = Rng(x + 2)
        for row in range(2):
            q = x + .8
            while q < x + 15:
                w = 1.2 + r.next() * 1.2
                m.box(q, q + w, -6.6 + row * 3, -4.4 + row * 3, 11, 14.5 + r.next() * 1.8 + row, front=('r2', 'u2', 'y1', 'c4', 't2', 'k0', 'g3')[r.int(0, 6)], solid=False, ground=False, cast=False)
                q += w
        for a in (x + 1, x + 14.5):
            m.box(a, a + 1.5, -7, -5.5, 0, 4, front='w1', solid=False, ground=False)
    slab(m, 1, W + 1, -13, Y, c='s4')
    return m


def _top(f, n):
    """The top n px of a face."""
    g = Face(f.w, n)
    for yy in range(n):
        for xx in range(f.w):
            g.px[xx, yy] = f.px[xx, yy]
    g.glows = [q for q in f.glows if q[1] < n]
    return g


def shop_flowers():
    """The florist: rose-pink plaster, a green hipped roof, a trellis of climbers, and the pavement full of blooms."""
    m = Model('shop_flowers')
    pk, gn, rf = mix('k1', 'c4', .42), 't1', mix('g1', 't1', .4)
    W, Y, D, H = 62, 8, 50, 56
    f = front_face(W, H, pk)
    plaster(f, 0, 0, f.w, f.h, pk, 5)
    window(f, 14, 10, 24, 26, 'white', cols=2, rows=2, sill='white', shutters=gn, box='w3', curtain='white', seed=1)
    window(f, 88, 10, 24, 26, 'white', cols=2, rows=2, sill='white', shutters=gn, box='w3', curtain='white', seed=2, k=.35)
    # french window with a Juliet balcony between them
    window(f, 52, 9, 24, 34, 'white', cols=2, rows=3, lintel='white', k=1)
    f.rect(0, 46, f.w, f.h - 46, gn)
    f.rect(0, 46, f.w, 2, 't3')
    shop_window(f, 6, 58, 52, 42, 'white', mull=2, seed=3)
    shop_window(f, 94, 58, 26, 42, 'white', mull=1, seed=4)
    r = Rng(12)
    for (x, w) in ((9, 46), (97, 20)):
        for i in range(w // 7):
            a = x + 3 + i * 7
            f.rect(a, 88, 5, 8, ('s4', 'w3', 'u3')[i % 3])
            f.ellipse(a + 2, 84, 3.6, 4, 'g2'); f.ellipse(a + 2, 80, 3, 3, ('r3', 'k0', 'y2', 'white', 'p1')[(i + x) % 5])
            f.set(a + 1, 79, 'white')
    door(f, 65, 60, 24, 52, 'white', glassy=True, frame='t0', knob='y1', tone='teal')
    s = side_face(D - Y, H, pk)
    s.rect(0, 46, s.w, s.h - 46, gn)
    for yy in (10, 62):
        for q in (3, 12):
            window(s, q, yy, 6, 26, 'white', cols=1, rows=2, sill='white', k=.9 if yy + q != 22 else .2)
    m.box(0, W, Y, D, 0, H, front=f, side=s, top=False)
    hip_roof(m, 0, W, Y, D, H, 20, rf, over=3, seed=8, ridge=22)
    hips(m, 0, W, Y, D, H, 20, lt(rf, .3), over=3, ridge=22)
    # an eyebrow: small glazed lantern roof for the workroom
    dormer(m, 24, Y + 5, H + 4, 14, 9, 'white', rf, d=12, rise=6, tone='teal')
    chimney(m, 8, 32, H + 6, H + 22, 7, 7, 'c1', pots=1)
    # balcony
    m.box(24, 40, 4, Y, 33 + 7.4, 33 + 9, front='white', side='s4', top='s5', solid=False, ground=False)
    rail_front(m, 24, 40, 4, 42, 7, 'ink2', pitch=4, solid=False, top='s1')
    for i in range(4):
        bush(m, 26 + i * 4, 4.6, 41.8, 2.2, seed=i + 20, flowers=True)
    sign(m, 'FLOWERS', 31, 31, Y, face='white', ink='t0', rim='k0', w=54)
    awning(m, 1, 30, Y, 30, drop=4, out=8, c='k0', c2='white', stripe=4, valance=3)
    awning(m, 46, W - 1, Y, 30, drop=4, out=8, c='k0', c2='white', stripe=4, valance=3)
    doorway(m, 38.5, 0, Y, 12, 26)
    # climbers up the right-hand corner and along the eaves
    for (x, z) in ((60, 12), (61, 17), (60, 22), (61, 27), (60.5, 40), (61, 45), (60, 50), (57, 53), (52, 54), (1, 46), (1.5, 51), (5, 54)):
        bush(m, x, Y - .4, z, 2.6, seed=int(x + z), flowers=True)
    # tiered stands of buckets
    cols = ('r3', 'k0', 'y2', 'white', 'p1', 'y1')
    k = 0
    for (x0, x1) in ((2, 27), (47, 60)):
        for t_, (yy, zz) in enumerate(((-7, 2), (-2, 6))):
            m.box(x0, x1, yy, yy + 5, 0, zz, front='w3', side='w2', top='w4', solid=False, ground=False)
            x = x0 + 3
            while x < x1 - 1:
                c = cols[k % 6]; k += 1
                m.cylinder(x, yy + 2.4, 1.9, zz, zz + 4, ('s4', 'u3', 's3')[k % 3], top='g1', solid=False, ground=False, cast=False)
                b = Face(10, 8, 'g2')
                rr = Rng(k + 9)
                for _ in range(11):
                    b.rect(rr.int(0, 8), rr.int(0, 5), 2, 2, c if rr.next() < .8 else lt(c if c != 'white' else 'y3', .4))
                m.dome(x, yy + 2.4, 2.8, zz + 4, 4.4, b, leafy=True)
                x += 5
        m.solid.append((x0, x1, -7, 3, 0))
    lantern(m, 31, 20, Y, r=22); lantern(m, 45.6, 20, Y, r=22)
    slab(m, 0, W, -13, Y, c='c3')
    return m


BUILDINGS = [spire, harbour, drafting, switchhouse, home_a, home_b, home_c, home_d, shop_cafe, shop_bakery, shop_books, shop_flowers]
