"""The tram and its stops, drawn with the same renderer as the buildings.

  python3 tools/art/vol/tram.py      ->  game/src/assets/bld_tram.png and game/src/world/tram-meta.js

A tram is two cars. Each is drawn for the four ways it can run (e, w along a street; n, s up and down one), as the leading
and the trailing car, with its doors shut, sliding (three steps) and open, plus what shines at night. Between those four it is
drawn every nine degrees with its doors shut, for the corners. Streets that run up the map are drawn
from straight above and behind, not at the buildings' slant, so the cars there use the same view (BX 0, depth nearly full).
The origin of every frame is the middle of the car on the rails.
"""
import json
import math
import os

import numpy as np
from PIL import Image

import core
import kit
from core import Model, front_face
from kit import dk, lt, mix, glass, small_text, lantern, emblem_disc
import export as E

L, W = 20, 6.5            # half the length and half the width of a car
Z0, ZR = 3.5, 24          # floor and roof edge
CR, GR, GD = 'c4', 'g2', 'y1'
STEP = 9                  # degrees between the pictures of a car turning a corner


def view(slant):
    core.BX, core.CY = (.25, .5) if slant else (0.0, .98)
    kit.BX, kit.CY = core.BX, core.CY


def livery(f, lower):
    """Cream above, green below, a gold line between; the join casts a little shade."""
    f.rect(0, 0, f.w, f.h, CR)
    f.hline(0, 0, f.w, 'white')
    f.rect(0, lower, f.w, f.h - lower, GR)
    f.hline(0, lower - 1, f.w, GD)
    f.hline(0, lower, f.w, dk(GR, .25))
    f.hline(0, lower + 1, f.w, lt(GR, .2))
    f.rect(0, f.h - 3, f.w, 3, dk(GR, .35))


def rider(f, x, y, k):
    coat = ('u2', 'r3', 'g3', 'p1', 'y1', 't2')[k % 6]
    f.rect(x, y, 4, 4, ('c2', 'w3', 'w4', 'c1')[k % 4])
    f.hline(x, y, 4, ('w0', 'ink', 'w1', 'w2')[k % 4]); f.vline(x + (3 if k % 2 else 0), y, 2, ('w0', 'ink', 'w1', 'w2')[k % 4])
    f.rect(x - 1, y + 4, 6, 4, coat)


def flank(front, east, phase):
    """The side towards you, 80 by 41 art px. Painted for a car running east, then turned for one running west."""
    f = front_face(2 * L, ZR - Z0)
    lower = 25
    livery(f, lower)
    # windows: two each side of the doors, a cab window at the leading end
    panes = [(4, 11), (17, 11), (52, 11), (65, 11)]
    for i, (x, w) in enumerate(panes):
        f.rect(x - 1, 5, w + 2, 17, dk(CR, .3)); glass(f, x, 6, w, 15, 'blue', seed=i + front * 5)
        if not (front and i == 3):
            rider(f, x + 3 + (i % 2) * 2, 13, i + front * 3)
        f.hline(x - 1, 21, w + 2, 'white'); f.hline(x, 9, w, dk(CR, .2))
        f.glow(x, 6, w, 15, 'win')
    # fleet number and the line's roundel on the green
    emblem_disc(f, 11, 33, 4, 'y1', 'c4')
    f.rect(9, 32, 5, 2, GR)
    small_text(f, '12', 66, 31, 'y2')
    # doors: two leaves on the outside of an opening, sliding apart
    f.rect(30, 3, 20, f.h - 4, 'ink'); f.rect(31, 4, 18, f.h - 5, 'u0')
    f.rect(31, f.h - 5, 18, 3, 'c2'); f.hline(31, f.h - 2, 18, 'y2')
    if phase:
        f.rect(33, 6, 14, 12, mix('c3', 'u1', .3)); f.vline(37, 6, 26, 'y1'); f.glow(32, 4, 16, 30, 'door', .9)
        rider(f, 40, 13, 1 + front)
    slide = 2 * phase
    for side in (-1, 1):
        x = 31 - slide if side < 0 else 40 + slide
        f.rect(x, 4, 9, f.h - 7, lt(GR, .10)); f.vline(x + (8 if side < 0 else 0), 4, f.h - 7, dk(GR, .35))
        f.rect(x + 2, 7, 5, 14, 'u0'); glass(f, x + 2, 7, 5, 14, 'blue', seed=9 + side); f.glow(x + 2, 7, 5, 14, 'win', .9)
        f.rect(x + 2, 25, 5, 1, GD)
    f.hline(30, 2, 20, GD)
    if not east:
        from PIL import ImageOps
        g = core.Face(f.w, f.h); g.im.paste(ImageOps.mirror(f.im))
        g.glows[:] = [(f.w - a - c, b, c, d, *r) for (a, b, c, d, *r) in f.glows]
        f = g
        f.rect(64, 29, 9, 9, GR); emblem_disc(f, 68, 33, 4, 'y1', 'c4'); f.rect(66, 32, 5, 2, GR)     # lettering reads forwards
        f.rect(5, 30, 14, 7, GR); small_text(f, '12', 6, 31, 'y2')
    return f


def nose(front, w):
    """An end with a driver's windscreen: the leading end carries white lamps and the destination, the trailing one red."""
    f = front_face(w, ZR - Z0)
    livery(f, 25)
    m = f.w // 2
    f.rect(2, 2, f.w - 4, 5, 'ink'); f.glow(3, 3, f.w - 6, 3, 'sign', .9); f.rect(4, 3, f.w - 8, 3, 'y2' if front else 'y1')
    for q in range(6, f.w - 6, 4):
        f.vline(q, 3, 3, 'ink')
    f.rect(2, 8, f.w - 4, 14, 'ink'); glass(f, 3, 9, f.w - 6, 12, 'blue', seed=3 + front); f.vline(m, 9, 12, 'ink')
    f.glow(3, 9, f.w - 6, 12, 'win', .55)
    if front:
        rider(f, m + 3, 14, 0)
    for x in (3, f.w - 7):
        f.rect(x, 28, 4, 4, 'ink'); f.rect(x + 1, 29, 2, 2, 'y3' if front else 'r3'); f.glow(x, 28, 4, 4, 'lamp' if front else 'red')
    emblem_disc(f, m, 31, 4, 'y1', 'c4'); f.rect(m - 2, 30, 5, 2, GR)
    f.rect(m - 7, f.h - 4, 14, 2, 's2')
    return f


def gangway(w):
    f = front_face(w, ZR - Z0)
    livery(f, 25)
    m = f.w // 2
    f.rect(m - 7, 3, 14, f.h - 5, 's0')
    for q in range(m - 6, m + 6, 2):
        f.vline(q, 4, f.h - 7, 's1')
    return f


def roof(m, x0, x1, y0, y1, across):
    m.box(x0 + .5, x1 - .5, y0 + .5, y1 - .5, ZR, ZR + 1.5, front='s4', side='s2', top='s4', solid=False, ground=False)
    m.box(x0 + 2, x1 - 2, y0 + 2, y1 - 2, ZR + 1.5, ZR + 2.5, front='white', side='s3', top='s5', solid=False, ground=False)


def car(way, front, phase):
    along = way in 'ew'
    view(along)
    m = Model(f'tram_{way}')
    lead = front
    if along:
        x0, x1, y0, y1 = -L, L, -W, W
        east = way == 'e'
        fl = flank(front, east, phase)
        # the end on the right: the nose when the front car runs east or the last car runs west
        right_is_nose = (front and east) or (not front and not east)
        s = nose(front, 2 * W) if right_is_nose else gangway(2 * W)
        # an end is seen at the slant, a quarter as wide: squeeze the canvas, keep its lamps
        q = core.side_face(2 * W, ZR - Z0)
        q.im.paste(s.im.resize((q.w, q.h), Image.NEAREST)); k = q.w / s.w
        q.glows[:] = [(int(a * k), b, max(1, round(c * k)), d, *r) for (a, b, c, d, *r) in s.glows]
        for ax in (-12, 11):                                                   # bogies and wheels
            m.box(ax - 6, ax + 6, y0 + 1.5, y1 - 1, .5, Z0, front='s0', side='ink', solid=False, ground=False)
            for wx in (ax - 3.6, ax + 3.6):
                
                f = core.Face(8, 8); f.ellipse(4, 4, 3.6, 3.6, 's1'); f.ellipse(4, 4, 2.2, 2.2, 's3'); f.set(3, 3, 's5')
                m.front(wx - 2, 0, y0 + 1.2, f)
        m.box(x0, x1, y0, y1, Z0, ZR, front=fl, side=q, top='s4', solid=False)
        roof(m, x0, x1, y0, y1, True)
        for a, b in ((-15, -7), (6, 14)):                                      # air units
            f = front_face(b - a, 2.5, 's3'); f.hline(2, 2, f.w - 4, 's1')
            m.box(a, b, -3, 3, ZR + 2.5, ZR + 5, front=f, side='s2', top='s5', solid=False, ground=False)
        if phase:                                                              # a gold step folds out under the open doors
            m.box(-4.5, 4.5, y0 - 2, y0, 1.6, 2.4, front='y2', side='y1', top='y3', solid=False, ground=False)
        if front:                                                              # pantograph: a bent arm and the bar on the wire
            for i in range(5):
                m.box(-3 + i, -2 + i, -.5, .5, ZR + 2.5 + i * 1.5, ZR + 4 + i * 1.5, front='s1', solid=False, ground=False, cast=False)
                m.box(2 - i, 3 - i, -.5, .5, ZR + 10 + i * .9, ZR + 11.2 + i * .9, front='s1', solid=False, ground=False, cast=False)
            m.box(-6, 4, -.5, .5, ZR + 14.6, ZR + 15.4, front='ink2', top='s3', solid=False, ground=False, cast=False)
    else:
        x0, x1, y0, y1 = -W, W, -L, L
        nose_down = (front and way == 's') or (not front and way == 'n')
        end = nose(front, 2 * W) if nose_down else gangway(2 * W)
        m.box(x0 + 1.5, x1 - 1.5, y0 + 1, y1 - 1, .5, Z0, front='s0', side='ink', solid=False, ground=False)
        m.box(x0, x1, y0, y1, Z0, ZR, front=end, side=GR, top='s4', solid=False)
        roof(m, x0, x1, y0, y1, False)
        t = core.top_face(2 * W - 4, 2 * L - 4, 's5')
        for q in range(4, t.h, 9):
            t.hline(0, q, t.w, 's4')
        t.vline(0, 0, t.h, 'white'); t.vline(t.w - 1, 0, t.h, 's3')
        m.top(x0 + 2, x1 - 2, y0 + 2, y1 - 2, ZR + 2.55, t)
        for a, b in ((-13, -6), (7, 14)):
            f = front_face(8, 2.5, 's3'); f.hline(2, 2, f.w - 4, 's1')
            g = core.top_face(8, b - a, 's4')
            for q in range(2, g.h - 1, 2):
                g.hline(2, q, g.w - 4, 's2')
            m.box(-4, 4, a, b, ZR + 2.5, ZR + 5, front=f, side='s2', top=g, solid=False, ground=False)
        if phase:                                                              # doors on both sides show as a lit gold step
            for s in (-1, 1):
                m.box(s * W - (1.6 if s < 0 else 0), s * W + (1.6 if s > 0 else 0), -4.5, 4.5, 1.6, 2.4, front='y2', side='y1', top='y3', solid=False, ground=False)
        if front:
            for s in (-1, 1):
                m.box(s * 2.5 - .5, s * 2.5 + .5, -1, 0, ZR + 2.5, ZR + 9, front='s1', solid=False, ground=False, cast=False)
            m.box(-5, 5, -1, 0, ZR + 9, ZR + 9.9, front='ink2', top='s3', solid=False, ground=False, cast=False)
    return m


def turning(deg, front):
    """A car part way round a corner, heading `deg` clockwise from east on the map. The view goes from the slant of a
    street across the map to the steeper one of a street up it as the car swings round, so it meets both at the ends."""
    a = math.radians(deg)
    t = 2 / math.pi * math.asin(abs(math.sin(a)))                              # 0 along, 1 up or down
    core.BX, core.CY = .25 * (1 - t), .5 + .48 * t
    kit.BX, kit.CY = core.BX, core.CY
    m = Model(f't{deg}')
    ax, ay = math.cos(a), -math.sin(a)                                         # the way it heads, y running back
    P = lambda u, v, z: (u * ax - v * ay, u * ay + v * ax, z)
    seen = lambda nx, ny: nx * core.BX - ny > .02
    def block(u0, u1, v0, v1, z0, z1, sides, top, faces=None):
        sid = m.sid()
        m.quad(P(u0, v0, z1), np.subtract(P(u1, v0, z1), P(u0, v0, z1)), np.subtract(P(u0, v1, z1), P(u0, v0, z1)), top, (0, 0, 1), sid)
        for key, nu, nv in (('fore', 1, 0), ('aft', -1, 0), ('left', 0, 1), ('right', 0, -1)):
            nx, ny = nu * ax - nv * ay, nu * ay + nv * ax
            if not seen(nx, ny):
                continue
            # the lower left corner as you look at this side, and the way across it to the right
            cs = {'fore': [(u1, v0), (u1, v1)], 'aft': [(u0, v1), (u0, v0)], 'left': [(u1, v1), (u0, v1)], 'right': [(u0, v0), (u1, v0)]}[key]
            o, e = P(*cs[0], z0), P(*cs[1], z0)
            m.quad(o, np.subtract(e, o), (0, 0, z1 - z0), (faces or {}).get(key, sides), (nx, ny, 0), sid)
    block(-L + 1, L - 1, -W + 1, W - 1, .5, Z0, 's0', 's0')
    # a car's right side, seen square on, has its head to the right: the picture painted for running east
    block(-L, L, -W, W, Z0, ZR, GR, 's4', {'right': flank(front, True, 0), 'left': flank(front, False, 0),
                                           'fore': nose(True, 2 * W) if front else gangway(2 * W), 'aft': gangway(2 * W) if front else nose(False, 2 * W)})
    block(-L + .5, L - .5, -W + .5, W - .5, ZR, ZR + 1.5, 's4', 's4')
    block(-L + 2, L - 2, -W + 2, W - 2, ZR + 1.5, ZR + 2.5, 'white', 's5')
    for u0, u1 in ((-15, -7), (6, 14)):
        block(u0, u1, -3, 3, ZR + 2.5, ZR + 5, 's3', 's5')
    if front:
        block(-1, 0, -.5, .5, ZR + 2.5, ZR + 9 + 5 * (1 - t), 's1', 's1')
        block(-1, 0, -5, 5, ZR + 9 + 5 * (1 - t), ZR + 9.9 + 5 * (1 - t), 'ink2', 's3')
    return m


def poster(f, x, y, w, h, k):
    f.rect(x, y, w, h, 'white')
    f.rect(x + 1, y + 1, w - 2, h - 2, ('u3', 'g4')[k])
    if k:                                                                      # the network map
        for a, c in ((3, 'r3'), (6, 'y1'), (9, 'u1')):
            f.hline(x + 2, y + a, w - 4, c); f.set(x + 3 + a % 4, y + a, 'white')
    else:                                                                      # a harbour picture
        f.rect(x + 1, y + h // 2, w - 2, h // 2 - 1, 'u1'); f.rect(x + 3, y + h // 2 - 4, 4, 4, 'white'); f.hline(x + 2, y + h // 2, 7, 'r3'); f.ellipse(x + w - 4, y + 4, 2, 2, 'y3')


def stop_h():
    """A shelter beside a street that runs across the map: glass back, a slatted bench, a vaulted green roof, the roundel."""
    view(True)
    m = Model('tram_stop')
    b = front_face(36, 21)
    b.rect(0, 0, b.w, b.h, None)
    for x, w in ((0, 22), (24, 22), (48, 24)):
        b.frame(x, 0, w, b.h - 4, 's1'); b.rect(x + 1, 1, w - 2, b.h - 6, mix('u4', 's4', .35))
        for j in range(3, b.h - 8):
            if 2 < 12 - j // 2 + 4 < w - 2:
                b.set(x + 16 - j // 2, j, 'white')
        b.glow(x + 1, 1, w - 2, b.h - 6, 'cool', .32)
    poster(b, 4, 4, 14, 22, 0); poster(b, 52, 6, 16, 14, 1); b.glow(4, 4, 14, 22, 'cool', .7); b.glow(52, 6, 16, 14, 'win', .75)
    m.front(2, 2.5, 10, b)
    for x in (2, 38):
        for y in (3, 10):
            m.box(x - .7, x + .7, y - .7, y + .7, 0, 25, front='s1', side='ink2', solid=True, ground=True)
    s = front_face(20, 1.5, 'w3'); s.hline(0, 0, s.w, 'c3')
    m.box(9, 29, 5.5, 9, 7, 8.2, front=s, side='w1', top='w4', solid=False, ground=False)
    for x in (11, 27):
        m.box(x - .5, x + .5, 6, 7, 0, 7, front='s1', solid=False, ground=False)
    # roof: a shallow vault in three facets with a gold gutter
    for i, (y0, y1, z) in enumerate(((0, 13, 25), (2, 11, 26.6), (4.5, 8.5, 27.8))):
        f = front_face(40 - i * 1.5, 1.7, (GR, lt(GR, .12), lt(GR, .25))[i])
        if i == 0:
            f.hline(0, f.h - 1, f.w, GD)
        m.box(i * .75, 40 - i * .75, y0, y1, z, z + 1.7, front=f, side=dk(GR, .2), top=lt(GR, .1 + i * .1), solid=False, ground=False)
    p = front_face(8, 8); emblem_disc(p, 8, 8, 7, 'y1', 'c4'); p.rect(3, 6, 10, 4, GR); p.glow(2, 2, 12, 12, 'sign', .9)
    m.front(1.2, 25.4, -.4, p)
    m.light(20, 4, 22, 26, 'lamp', .8)
    m.solid = [(1, 39, 8, 11.5, 0), (1, 3.5, 2, 4.5, 0), (36.5, 39, 2, 4.5, 0)]
    return m


def stop_v():
    """The same shelter beside a street that runs up the map: seen from its end, its long roof towards you."""
    view(False)
    m = Model('tram_stop_v')
    D = 27
    for y in (1, D - 2):
        for x in (-6, 5):
            m.box(x - .6, x + .6, y, y + 1.2, 0, 23, front='s1', side='ink2', solid=True, ground=True)
    e = front_face(11, 19)
    e.rect(0, 0, e.w, e.h, mix('u4', 's4', .35)); e.frame(0, 0, e.w, e.h, 's1'); poster(e, 4, 5, 14, 20, 1); e.glow(4, 5, 14, 20, 'win', .75); e.glow(1, 1, e.w - 2, e.h - 2, 'cool', .3)
    m.front(-6, 3, 2.5, e)
    for i, (x0, x1, z) in enumerate(((-8.5, 8.5, 23), (-6, 6, 24.6), (-3, 3, 25.8))):
        f = front_face(x1 - x0, 1.7, (GR, lt(GR, .12), lt(GR, .25))[i])
        if i == 0:
            f.hline(0, f.h - 1, f.w, GD)
        t = core.top_face(x1 - x0, D + 1 - 2 * i, lt(GR, .1 + i * .12))
        for q in range(0, t.h, 10):
            t.hline(0, q, t.w, dk(GR, .1))
        if i == 1:
            for q in range(4, t.h - 12, 16):                                   # skylights
                t.rect(3, q, 5, 11, 'u4'); t.rect(t.w - 8, q, 5, 11, 'u4'); t.hline(3, q, 5, 'white'); t.hline(t.w - 8, q, 5, 'white'); t.glow(3, q, 5, 11, 'win', .5); t.glow(t.w - 8, q, 5, 11, 'win', .5)
        m.box(x0, x1, i, D + 1 - i, z, z + 1.7, front=f, side=dk(GR, .2), top=t, solid=False, ground=False)
    p = front_face(8, 8); emblem_disc(p, 8, 8, 7, 'y1', 'c4'); p.rect(3, 6, 10, 4, GR); p.glow(2, 2, 12, 12, 'sign', .9)
    m.front(-4, 23.6, -.3, p)
    m.light(0, -4, 18, 26, 'lamp', .8)
    m.solid = [(-6.6, 6, 1, D, 0)]
    return m


def main():
    items, meta = [], {}
    def add(name, m, kinds=('day', 'lit')):
        r = core.render(m)
        out = {'w': r['w'], 'h': r['h'], 'x0': r['x0'], 'u1': r['u1'], 'f': {}}
        for k in kinds:
            t = E.trim(r[k]['main'])
            if t:
                items.append((f'{name}|{k}', t[2])); out['f'][k] = (f'{name}|{k}', t[0], t[1])
        meta[name] = out
        return r
    for way in 'ewns':
        for front in (True, False):
            for phase in range(5 if way in 'ew' else 2):                     # (up and down a street only the step shows)
                add(f"{way}_{'front' if front else 'rear'}_{phase}", car(way, front, phase))
    for deg in range(0, 360, STEP):
        if deg % 90:
            for front in (True, False):
                add(f"t{deg}_{'front' if front else 'rear'}", turning(deg, front))
    for fn in (stop_h, stop_v):
        m = fn()
        add(m.name, m, ('day', 'lit', 'snow'))
        r = meta[m.name]
        # the ground it takes, in the frame: what blocks you
        bx, cy = core.BX, core.CY
        r['solid'] = [[round(b[0] + b[2] * bx - r['x0'], 1), round(r['u1'] - b[3] * cy, 1), round(b[1] - b[0] + (b[3] - b[2]) * bx, 1), round((b[3] - b[2]) * cy, 1)] for b in m.solid]
    view(True)
    sheet, rects = E.pack(items, 512)
    p = os.path.join(E.ASSETS, 'bld_tram.png')
    Image.fromarray(sheet).save(p, optimize=True)
    with open(os.path.join(E.ROOT, 'game', 'src', 'world', 'tram-meta.js'), 'w') as f:
        f.write('// Generated by tools/art/vol/tram.py. Do not edit by hand.\n// name -> { w, h, x0, u1 (world units; the origin is x0 units left of and u1 units above it), f: { kind: [atlas x, y, w, h, ox, oy] (art px) } }\n')
        f.write('export const TRAM = {\n')
        for n, m in meta.items():
            m['f'] = {k: [*rects[nm], ox, oy] for k, (nm, ox, oy) in m['f'].items()}
            f.write(f'  {n}: {json.dumps(m, separators=(",", ":"))},\n')
        f.write('};\n')
        f.write("// the shelters as street furniture: size, anchor (the ground point under the middle) and what blocks you, as citymap.js PROP_META\n")
        f.write('export const STOP_META = {\n')
        for n in ('tram_stop', 'tram_stop_v'):
            m = meta[n]; day = m['f']['day']; xs = [r[0] for r in m['solid']]; ys = [r[1] for r in m['solid']]
            x1 = max(r[0] + r[2] for r in m['solid']); y1 = max(r[1] + r[3] for r in m['solid'])
            f.write(f"  {n}: {{ w: {day[2] / 2:g}, h: {day[3] / 2:g}, a: [0.5, {1 - 1 / (day[3] / 2):.4f}], c: [{min(xs):g}, {min(ys):g}, {x1 - min(xs):g}, {y1 - min(ys):g}] }},\n")
        f.write('};\n')
    print('bld_tram.png', sheet.shape, os.path.getsize(p) // 1024, 'KB')


if __name__ == '__main__':
    main()
