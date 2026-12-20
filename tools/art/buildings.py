"""Whole-building sprites in 3/4 top-down view (roof seen from above, facade
facing the camera). Each style has two colour variants plus a same-size night
overlay with lit window panes."""
from pix import Canvas, Rng, blob

META = {
    'door': 'x,y = bottom-centre of the entrance at ground level (pixel offset in the frame); w,h = door opening size',
    'opening': 'the door as drawn: x,y = its top-left, w,h = its size (pixels, relative to frame top-left); the game opens '
               'the doorway here, which sits above the ground point when the door is up a flight of steps',
    'footprint': 'collision rect (pixels, relative to frame top-left)',
    'sign': 'blank plate where the game draws the company name (pixels, relative to frame top-left); centre text in it; '
            'text = suggested text colour for that plate, face = plate colour',
    'windows_lit': 'name of a same-size overlay frame: draw it on top at night',
    'aliases': '<style> (e.g. bank) is the same frame as <style>_a',
}

FRAMES = []
ALIASES = {}


class B:
    """Building canvas that also records window panes for the night overlay."""

    def __init__(self, w, h):
        self.cv = Canvas(w, h)
        self.w, self.h = w, h
        self.panes = []      # (x, y, w, h, kind)
        self.door = None
        self.opening = None
        self.sign = None

    def __getattr__(self, k):
        return getattr(self.cv, k)


# ---------------------------------------------------------------- textures ---
def ashlar(b, x, y, w, h, base, joint, hi, bh=6, bw=16, seed=0):
    """Dressed stone blocks in running bond."""
    b.rect(x, y, w, h, base)
    r = Rng(seed + 3)
    for j, yy in enumerate(range(y, y + h, bh)):
        b.hline(x, yy, w, joint)
        if yy + 1 < y + h:
            b.hline(x, yy + 1, w, hi)
        off = (bw // 2) * (j % 2)
        for xx in range(x - off, x + w, bw):
            if x <= xx < x + w:
                b.vline(xx, yy, min(bh, y + h - yy), joint)
            if x <= xx + 1 < x + w and yy + 1 < y + h:
                b.vline(xx + 1, yy + 1, min(bh - 1, y + h - yy - 1), hi)
        # an occasional weathered block
        if r.next() < 0.3:
            xx = x + r.int(2, max(2, w - 6))
            b.set(xx, yy + bh // 2, joint)


def bricks(b, x, y, w, h, base, mortar, dark, light, seed=0):
    """Running-bond brick: 2px courses + 1px mortar, sparse joints so it stays calm."""
    b.rect(x, y, w, h, base)
    r = Rng(seed * 7 + 1)
    for j, yy in enumerate(range(y + 2, y + h, 3)):
        b.hline(x, yy, w, mortar)
        off = 3 * (j % 2)
        for xx in range(x + off, x + w, 6):
            b.vline(xx, yy - 2, 2, mortar)
        # a few darker / lighter bricks for texture
        for k in range(max(1, w // 24)):
            bx = x + r.int(0, max(0, w - 5))
            b.hline(bx, yy - 2 + r.int(0, 1), 4, dark if r.next() < 0.6 else light)


def ribs(b, x, y, w, h, base, dark, light, pitch=4):
    """Corrugated metal cladding."""
    b.rect(x, y, w, h, base)
    for xx in range(x, x + w):
        k = (xx - x) % pitch
        if k == 0:
            b.vline(xx, y, h, light)
        elif k == pitch - 1:
            b.vline(xx, y, h, dark)


def plaster(b, x, y, w, h, base, speck, seed=0):
    b.rect(x, y, w, h, base)
    r = Rng(seed + 11)
    for i in range(w * h // 180):
        b.set(x + r.int(0, w - 1), y + r.int(0, h - 1), speck)


# ----------------------------------------------------------------- pieces ---
def window(b, x, y, w, h, frame, glass=('u0', 'u1', 'u3', 'u4'), mull='cross', sill=None,
           sill_shadow=None, lintel=None, curtain=None, kind='win', seed=0):
    """Recessed window. glass = (deep, base, reflection, glint)."""
    deep, base, refl, glint = glass
    b.rect(x, y, w, h, frame)
    gx, gy, gw, gh = x + 1, y + 1, w - 2, h - 2
    b.rect(gx, gy, gw, gh, base)
    b.hline(gx, gy, gw, deep)            # recess shadow from top-left light
    b.vline(gx, gy, gh, deep)
    # diagonal reflections (bottom-left to top-right)
    for k, off in enumerate((gw // 2, gw // 2 + 2)):
        for i in range(gh):
            xx = gx + off + i - gh // 2 - 1
            yy = gy + gh - 1 - i
            if gx + 1 <= xx < gx + gw and gy + 1 <= yy < gy + gh:
                b.set(xx, yy, refl)
    b.set(gx + gw - 1, gy + 1, glint)
    if curtain:
        b.rect(gx + 1, gy + 1, max(1, gw // 4), gh - 1, curtain[0])
        b.vline(gx + 1 + max(1, gw // 4), gy + 1, gh - 1, curtain[1])
    panes = [(gx, gy, gw, gh)]
    if mull in ('cross', 'v', 'grid') and gw >= 5:
        mx = gx + gw // 2
        b.vline(mx, gy, gh, frame)
        panes = [(gx, gy, mx - gx, gh), (mx + 1, gy, gx + gw - mx - 1, gh)]
    if mull in ('cross', 'h', 'grid') and gh >= 6:
        my = gy + gh // 2 - (1 if mull == 'cross' else 0)
        b.hline(gx, my, gw, frame)
        new = []
        for (px, py, pw, ph) in panes:
            new.append((px, py, pw, my - py))
            new.append((px, my + 1, pw, py + ph - my - 1))
        panes = new
    if mull == 'grid':
        for xx in range(gx + 3, gx + gw - 1, 4):
            b.vline(xx, gy, gh, frame)
        for yy in range(gy + 3, gy + gh - 1, 4):
            b.hline(gx, yy, gw, frame)
    if lintel:
        b.rect(x - 1, y - 2, w + 2, 2, lintel[0])
        b.hline(x - 1, y - 2, w + 2, lintel[1])
    if sill:
        b.hline(x - 1, y + h, w + 2, sill)
        if sill_shadow:
            b.hline(x, y + h + 1, w + 1, sill_shadow)
    for p in panes:
        if p[2] > 0 and p[3] > 0:
            b.panes.append(p + (kind,))


def entrance(b, x, y, w, h):
    """Record where the building's door is drawn (meta 'opening'), from the same numbers that draw it."""
    b.opening = {'x': x, 'y': y, 'w': w, 'h': h}


def door_double(b, x, y, w, h, wood, dark, light, knob='y2', glass=None, transom=None):
    entrance(b, x, y, w, h)
    b.rect(x, y, w, h, dark)                 # recess
    b.rect(x + 1, y + 1, w - 2, h - 1, wood)
    mid = x + w // 2
    b.vline(mid, y + 1, h - 1, dark)
    for px in (x + 2, mid + 2):
        pw = max(1, w // 2 - 4)
        b.rect(px, y + 3, pw, h // 2 - 3, light if not glass else glass[0])
        if glass:
            b.vline(px, y + 3, h // 2 - 3, glass[1])
            b.panes.append((px, y + 3, pw, h // 2 - 3, 'door'))
        b.rect(px, y + h // 2 + 2, pw, h // 2 - 5, light)
        b.vline(px + pw - 1, y + h // 2 + 2, h // 2 - 5, dark)
    b.set(mid - 2, y + h // 2, knob)
    b.set(mid + 2, y + h // 2, knob)
    if transom:
        b.rect(x, y - transom - 1, w, transom + 1, dark)
        b.rect(x + 1, y - transom, w - 2, transom - 1, 'u1')
        b.hline(x + 1, y - transom, w - 2, 'u0')
        b.set(x + w - 3, y - transom + 1, 'u3')
        b.panes.append((x + 1, y - transom, w - 2, transom - 1, 'door'))


def glass_doors(b, x, y, w, h, frame, glass=('u0', 'u1', 'u3', 'u4')):
    entrance(b, x, y, w, h)
    window(b, x, y, w, h, frame, glass, mull='v', kind='door')
    b.rect(x + w // 2 - 2, y + h // 2, 1, 3, 's1')
    b.rect(x + w // 2 + 2, y + h // 2, 1, 3, 's1')


def sign_plate(b, x, y, w, h, face, edge, rim):
    """Blank sign: the game draws the company name centred in b.sign."""
    b.rect(x, y, w, h, edge)
    b.rect(x + 1, y + 1, w - 2, h - 2, face)
    b.hline(x + 1, y, w - 2, rim)
    b.hline(x, y + h, w, 'ink2')
    from pix import RGB
    r, g, bb = RGB[face]
    light = (r * 299 + g * 587 + bb * 114) / 1000 > 140
    b.sign = {'x': x + 2, 'y': y + 2, 'w': w - 4, 'h': h - 4,
              'text': '#1b1726' if light else '#fbe9a6', 'face': '#%02x%02x%02x' % (r, g, bb)}


def flat_roof(b, x, y, w, h, surface, rim, rim_hi, rim_lo, seed=0):
    """Flat roof seen from above inside a parapet. h includes the parapet."""
    b.rect(x, y, w, h, rim)
    b.hline(x, y, w, rim_hi)
    b.rect(x + 3, y + 3, w - 6, h - 7, surface[1])
    b.hline(x + 3, y + 3, w - 6, surface[0])    # parapet shadow on the roof
    b.vline(x + 3, y + 3, h - 7, surface[0])
    b.hline(x + 3, y + 4, w - 6, surface[0])
    r = Rng(seed + 5)
    for i in range(w * h // 60):                 # gravel
        b.set(x + 5 + r.int(0, w - 10), y + 6 + r.int(0, max(0, h - 12)), surface[2])
    b.rect(x, y + h - 4, w, 4, rim)              # front parapet
    b.hline(x, y + h - 4, w, rim_hi)
    b.hline(x, y + h - 1, w, rim_lo)


def hvac(b, x, y):
    b.rect(x, y, 14, 9, 's3')
    b.hline(x, y, 14, 's5')
    b.rect(x, y + 6, 14, 3, 's2')
    b.ellipse(x + 5, y + 3.5, 3, 2.5, 's1')
    b.ellipse(x + 5, y + 3.5, 1.5, 1.2, 's0')
    for xx in range(x + 10, x + 13):
        b.set(xx, y + 2, 's1')
        b.set(xx, y + 4, 's1')
    b.hline(x, y + 9, 14, 's0')


def vent(b, x, y):
    b.rect(x, y, 4, 4, 's2')
    b.hline(x, y, 4, 's4')
    b.hline(x, y + 3, 4, 's0')


def cornice(b, x, y, w, dark, base, light, dentils=True):
    b.rect(x - 2, y, w + 4, 3, base)
    b.hline(x - 2, y, w + 4, light)
    b.hline(x - 2, y + 2, w + 4, dark)
    if dentils:
        for xx in range(x, x + w, 4):
            b.rect(xx, y + 3, 2, 2, base)
            b.set(xx + 1, y + 4, dark)
        b.hline(x, y + 5, w, dark)


def doorstep(b, x, w, top, face, lip=2):
    """A stone step under a door that stands at street level, so the door has a sill and meets the ground
    instead of running into the sprite's bottom edge. Two rows above the ground line, `lip` px wider each side."""
    H = b.h
    b.rect(x - lip, H - 3, w + 2 * lip, 2, face)
    b.hline(x - lip, H - 3, w + 2 * lip, top)


def ground_line(b):
    b.hline(0, b.h - 1, b.w, 'ink2')


def planter(b, x, y, w, seed=0):
    b.rect(x, y, w, 5, 's2')
    b.hline(x, y, w, 's4')
    b.hline(x, y + 4, w, 's0')
    circles = [(x + 2 + i * 4.5, y - 1, 3.2) for i in range(max(1, (w - 2) // 4))]
    blob(b.cv, circles, ['g1', 'g2', 'g3', 'g4'], cuts=(-0.3, 0.1, 0.5), wl=0.9)


# ----------------------------------------------------------------- styles ---
def bank(v):
    W, H = 128, 144
    b = B(W, H)
    if v == 'a':
        st = dict(base='c3', joint='c2', hi='c4', lo='c1', deep='c0', roof=('s1', 's2', 's3'), dome=('t0', 't1', 't2', 't3'),
                  door=('w1', 'w0', 'w2'), sign=('ink2', 'w1', 'y2'))
    else:
        st = dict(base='s4', joint='s3', hi='s5', lo='s2', deep='s1', roof=('s0', 's1', 's2'), dome=('s0', 's1', 's2', 's4'),
                  door=('g1', 'g0', 'g2'), sign=('u0', 's0', 'y2'))
    flat_roof(b, 2, 0, W - 4, 26, st['roof'], st['base'], st['hi'], st['lo'])
    # small dome lantern on the roof
    d0, d1, d2, d3 = st['dome']
    b.ellipse(64, 12, 13, 9, d1)
    b.ellipse(63, 11, 11, 7.5, d2)
    b.ellipse(61, 9, 6, 4, d3)
    b.rect(52, 16, 24, 4, st['base'])
    b.hline(52, 16, 24, st['hi'])
    b.set(64, 2, d0)
    b.vline(64, 0, 3, 'ink2')
    vent(b, 12, 8)
    vent(b, 110, 10)
    # balustrade along the front parapet
    for xx in range(6, W - 6, 4):
        b.rect(xx, 21, 2, 3, st['hi'])
        b.set(xx + 1, 23, st['lo'])
    # facade
    ashlar(b, 0, 26, W, 102, st['base'], st['joint'], st['hi'], seed=1)
    cornice(b, 2, 26, W - 4, st['lo'], st['base'], st['hi'])
    # rusticated plinth
    b.rect(0, 122, W, 22, st['joint'])
    for yy in range(122, 144, 5):
        b.hline(0, yy, W, st['lo'])
        b.hline(0, yy + 1, W, st['base'])
    # portico: recessed dark wall behind columns
    b.rect(30, 50, 68, 74, st['joint'])
    b.rect(30, 50, 68, 3, st['deep'])
    b.vline(30, 50, 74, st['deep'])
    # door with transom
    door_double(b, 54, 92, 20, 32, *st['door'], transom=7)
    b.door = {'x': 64, 'y': H, 'w': 20, 'h': 32}
    # pediment
    for i in range(18):
        y = 34 + i
        half = 6 + i * 2.1
        b.hline(int(64 - half), y, int(half * 2), st['base'] if i < 17 else st['lo'])
        b.set(int(64 - half), y, st['hi'])
        b.set(int(64 - half) + 1, y, st['hi'])
        b.set(int(64 + half) - 1, y, st['lo'])
    for i in range(3, 15):
        y = 34 + i
        half = 6 + (i - 3) * 2.1 - 4
        if half > 1:
            b.hline(int(64 - half), y + 2, int(half * 2), st['joint'])
    b.ellipse(64, 46, 4, 3, d2)          # medallion (coin motif)
    b.ellipse(63.5, 45.5, 2, 1.5, d3)
    b.hline(26, 52, 76, st['lo'])
    # sign on the frieze between columns' capitals and pediment
    sign_plate(b, 36, 55, 56, 12, *st['sign'])
    # columns
    for cx in (34, 48, 74, 88):
        b.rect(cx - 1, 69, 8, 3, st['hi'])       # capital
        b.hline(cx - 1, 71, 8, st['lo'])
        b.rect(cx, 72, 6, 50, st['base'])
        b.vline(cx, 72, 50, st['hi'])
        b.vline(cx + 1, 72, 50, st['hi'])
        b.vline(cx + 4, 72, 50, st['joint'])
        b.vline(cx + 5, 72, 50, st['lo'])
        b.rect(cx - 1, 120, 8, 2, st['hi'])      # base
        b.hline(cx - 1, 122, 8, st['lo'])
    # wing windows (tall, arched heads)
    for wx in (8, 104):
        for wy, wh in ((44, 28), (84, 30)):
            window(b, wx, wy, 16, wh, st['hi'], mull='cross', sill=st['hi'], sill_shadow=st['lo'],
                   lintel=(st['joint'], st['hi']))
    # steps
    for i in range(4):
        y = 124 + i * 5
        x0 = 26 - i * 3
        b.rect(x0, y, W - 2 * x0, 5, st['hi'])
        b.hline(x0, y, W - 2 * x0, 'white' if v == 'b' else 'c4')
        b.hline(x0, y + 4, W - 2 * x0, st['joint'])
        b.vline(x0, y, 5, st['joint'])
    ground_line(b)
    b.footprint = {'x': 0, 'y': 12, 'w': W, 'h': 112}
    return b


def clinic(v):
    W, H = 112, 120
    b = B(W, H)
    acc = ('t0', 't1', 't2', 't3') if v == 'a' else ('u0', 'u1', 'u2', 'u3')
    wall, wall_lo, wall_hi = ('white', 's4', 'white') if v == 'a' else ('c4', 'c3', 'white')
    flat_roof(b, 0, 0, W, 22, ('s1', 's3', 's4'), wall_lo, wall, 's2')
    hvac(b, 10, 6)
    # solar panels
    for i in range(3):
        x = 60 + i * 14
        b.rect(x, 6, 12, 9, 'u1')
        b.hline(x, 6, 12, 'u2')
        for xx in range(x + 3, x + 12, 4):
            b.vline(xx, 7, 8, 'u0')
        b.hline(x, 10, 12, 'u0')
        b.set(x + 1, 7, 'u3')
        b.hline(x, 15, 12, 's0')
    plaster(b, 0, 22, W, 98, wall, wall_lo, seed=3)
    b.rect(0, 22, W, 5, acc[1])           # fascia band
    b.hline(0, 22, W, acc[2])
    b.hline(0, 26, W, acc[0])
    # upper floor: ribbon window
    window(b, 6, 32, W - 12, 18, acc[1], ('u1', 'u2', 'u3', 'u4'), mull='v', sill=wall_lo)
    for xx in range(6 + 16, W - 8, 16):
        b.vline(xx, 33, 16, acc[1])
    b.panes = [p for p in b.panes if p[4] != 'win']
    for xx in range(7, W - 8, 16):
        b.panes.append((xx, 33, min(15, W - 7 - xx), 16, 'win'))
    # band between floors with the emblem
    b.rect(0, 54, W, 3, acc[2])
    b.hline(0, 57, W, acc[0])
    # emblem: an original sprout-in-a-ring mark (no cross)
    ex, ey = 14, 70
    b.ellipse(ex, ey, 7, 7, acc[1])
    b.ellipse(ex, ey, 5.5, 5.5, wall)
    b.vline(ex, ey - 1, 5, acc[0])
    for (dx, dy) in [(-3, -3), (-2, -3), (-2, -2), (-1, -2), (-3, -2), (1, -4), (2, -4), (3, -4), (2, -3), (1, -3)]:
        b.set(ex + dx, ey + dy, acc[2])
    b.set(ex - 1, ey + 1, acc[1])
    b.set(ex + 1, ey + 1, acc[1])
    # sign above entrance
    sign_plate(b, 32, 61, 48, 11, wall, acc[0], acc[2])
    # canopy
    b.rect(30, 76, 52, 5, acc[1])
    b.hline(30, 76, 52, acc[3])
    b.hline(30, 80, 52, acc[0])
    b.rect(31, 81, 50, 2, wall_lo)        # canopy shadow
    b.vline(32, 81, 37, 's2')
    b.vline(79, 81, 37, 's1')
    glass_doors(b, 42, 86, 28, 31, 's2', ('u1', 'u2', 'u3', 'u4'))
    doorstep(b, 42, 28, 's4', 's3')
    b.door = {'x': 56, 'y': H, 'w': 28, 'h': 33}
    # ground floor windows
    for wx in (4, 86):
        window(b, wx, 86, 22, 24, acc[1], ('u1', 'u2', 'u3', 'u4'), mull='v', sill=wall_lo)
    planter(b, 4, 113, 22)
    planter(b, 86, 113, 22)
    ground_line(b)
    b.footprint = {'x': 0, 'y': 10, 'w': W, 'h': 108}
    return b


def insurer(v):
    W, H = 112, 152
    b = B(W, H)
    if v == 'a':
        br = ('r2', 'r1', 'r0', 'r3')
        gl = ('u0', 'u1', 'u3', 'u4')
        trim = ('c3', 'c2', 'c4', 'c1')
    else:
        br = ('w3', 'w2', 'w1', 'w4')
        gl = ('t0', 't1', 't2', 't3')
        trim = ('s4', 's3', 's5', 's2')
    flat_roof(b, 0, 0, W, 22, ('s0', 's1', 's2'), trim[0], trim[2], trim[3])
    hvac(b, 70, 5)
    hvac(b, 86, 5)
    vent(b, 12, 9)
    # brick piers
    bricks(b, 0, 22, W, 92, br[0], br[1], br[2], br[3], seed=2)
    b.rect(0, 22, W, 3, trim[0])
    b.hline(0, 22, W, trim[2])
    b.hline(0, 24, W, trim[3])
    # glass curtain wall in the middle (full height, reflections across mullions)
    gx, gy, gw, gh = 30, 30, 52, 82
    b.rect(gx - 2, gy - 2, gw + 4, gh + 2, trim[1])
    b.rect(gx, gy, gw, gh, gl[1])
    for yy in range(gy, gy + gh):
        for xx in range(gx, gx + gw):
            d = (xx - gx) + (gy + gh - yy) * 0.8
            if 30 < d % 70 < 40 or 52 < d % 70 < 55:
                b.set(xx, yy, gl[2])
            elif (gy + gh - yy) < 10 and (xx * 7 + yy * 3) % 11 == 0:
                b.set(xx, yy, gl[0])
    for xx in range(gx, gx + gw + 1, 13):
        b.vline(min(xx, gx + gw - 1), gy, gh, trim[1])
    for yy in range(gy, gy + gh, 16):
        b.hline(gx, yy, gw, trim[1])
        b.hline(gx, yy + 1, gw, gl[0])
    for xx in range(gx, gx + gw - 1, 13):
        for yy in range(gy, gy + gh - 16, 16):
            b.panes.append((xx + 1, yy + 2, 12, 14, 'win'))
    # punched windows in the brick piers
    for wy in (32, 56, 80):
        for wx in (7, 89):
            window(b, wx, wy, 16, 16, trim[0], gl, mull='cross', sill=trim[2], sill_shadow=br[2])
    # stone base with entrance
    ashlar(b, 0, 112, W, 32, trim[0], trim[1], trim[2], bh=8, bw=14, seed=4)
    b.rect(0, 112, W, 3, trim[3])
    sign_plate(b, 26, 116, 60, 11, 'ink2' if v == 'a' else 'u0', trim[3], trim[2])
    for wx in (6, 88):
        window(b, wx, 130, 18, 16, trim[1], gl, mull='v')
    b.rect(0, 144, W, 8, trim[1])
    b.hline(0, 144, W, trim[2])
    b.rect(38, 129, 36, 20, trim[3])          # door surround, down to the step
    glass_doors(b, 40, 131, 32, 18, 's1', gl)
    doorstep(b, 40, 32, trim[2], trim[0], lip=3)
    b.door = {'x': 56, 'y': H, 'w': 32, 'h': 21}
    ground_line(b)
    b.footprint = {'x': 0, 'y': 10, 'w': W, 'h': 140}
    return b


def lawfirm(v):
    W, H = 96, 136
    b = B(W, H)
    if v == 'a':
        st = ('w2', 'w1', 'w3', 'w0', 'w4')     # brownstone base, shadow, light, deep, highlight
        door = ('g1', 'g0', 'g2')
    else:
        st = ('s3', 's2', 's4', 's0', 's5')
        door = ('ink2', 'ink', 's0')
    base, lo, hi, deep, top = st
    flat_roof(b, 0, 0, W, 16, ('s0', 's1', 's2'), lo, hi, deep)
    # chimney stacks
    for cx in (10, 78):
        b.rect(cx, 2, 8, 9, 'r1')
        b.hline(cx, 2, 8, 'r2')
        b.rect(cx - 1, 1, 10, 2, 's2')
        b.hline(cx - 1, 1, 10, 's4')
    ashlar(b, 0, 16, W, 120, base, lo, hi, bh=6, bw=24, seed=7)
    # heavy cornice with brackets
    b.rect(0, 16, W, 6, deep)
    b.hline(0, 16, W, lo)
    b.hline(0, 17, W, hi)
    for xx in range(2, W, 8):
        b.rect(xx, 22, 3, 4, lo)
        b.set(xx, 22, hi)
        b.hline(xx, 25, 3, deep)
    b.hline(0, 22, W, deep)
    # upper floors: tall windows with stone lintels (3 bays)
    for wy in (32, 60):
        for wx in (10, 40, 70):
            window(b, wx, wy, 16, 22, top, mull='cross', sill=top, sill_shadow=deep,
                   lintel=(hi, top), curtain=('c4', 'c3') if (wx + wy) % 3 == 0 else None)
    # sign band (dark painted wood with gilt edge)
    b.rect(0, 86, W, 2, lo)
    sign_plate(b, 10, 88, 76, 11, 'ink2' if v == 'a' else 'w0', door[1], 'y2')
    # parlour floor: door at top of the stoop, arched transom
    b.rect(52, 102, 24, 2, top)
    door_double(b, 54, 106, 20, 22, *door, glass=None, transom=4)
    b.rect(54, 101, 20, 1, hi)
    # garden-level window under the stoop side
    window(b, 12, 106, 22, 16, top, mull='cross', sill=top, sill_shadow=deep, curtain=('r2', 'r1'))
    # stoop
    for i in range(4):
        y = 128 + i * 2
        b.rect(50 - i, y, 28 + 2 * i, 2, hi)
        b.hline(50 - i, y + 1, 28 + 2 * i, lo)
    for sx in (48, 79):                       # iron railings
        b.vline(sx, 104, 32, 'ink')
        for yy in range(108, 136, 4):
            b.set(sx, yy, 's1')
        b.rect(sx - 1, 103, 3, 2, 'ink')
    # little iron fence for the areaway
    for xx in range(4, 46, 3):
        b.vline(xx, 126, 9, 'ink')
        b.set(xx, 125, 's1')
    b.hline(4, 128, 42, 'ink')
    b.hline(4, 133, 42, 'ink')
    b.door = {'x': 64, 'y': H, 'w': 20, 'h': 22}
    ground_line(b)
    b.footprint = {'x': 0, 'y': 8, 'w': W, 'h': 118}
    return b


def hq(v):
    W, H = 128, 128
    b = B(W, H)
    if v == 'a':
        clad = ('s1', 's0', 's2')
        acc = ('y0', 'y1', 'y2', 'y3')
    else:
        clad = ('u1', 'u0', 'u2')
        acc = ('t0', 't1', 't2', 't3')
    # sawtooth roof: four bays, glazed north faces catch the light
    b.rect(0, 0, W, 30, 's0')
    for i in range(4):
        x = i * 32
        for yy in range(4, 28):
            t = (yy - 4) / 24.0
            # sloped roof plane (lit), then glazed vertical face
            b.hline(x, yy, 32, 's2' if t > 0.35 else 's3')
        b.rect(x, 4, 32, 9, acc[1] if False else 'u3')
        b.hline(x, 4, 32, 'u4')
        for xx in range(x + 4, x + 32, 6):
            b.vline(xx, 4, 9, 's1')
        b.hline(x, 12, 32, 's1')
        b.hline(x, 13, 32, 's0')
        b.vline(x, 4, 24, 's0')
        b.hline(x, 27, 32, 's1')
        b.panes.append((x + 1, 5, 31, 7, 'roof'))
    b.rect(0, 28, W, 4, clad[2])
    b.hline(0, 28, W, 's4')
    b.hline(0, 31, W, 'ink2')
    ribs(b, 0, 32, W, 96, clad[0], clad[1], clad[2])
    # big steel factory windows (upper)
    for wx in (6, 46, 86):
        window(b, wx, 38, 36, 22, 'ink2', mull='grid', sill='s3', sill_shadow=clad[1])
    # brand band + sign plate ("Forward Deployed")
    b.rect(0, 64, W, 16, 'ink2')
    b.hline(0, 64, W, acc[1])
    b.hline(0, 79, W, acc[0])
    sign_plate(b, 22, 66, 84, 12, 'white', 's3', 's5')
    # emblem: an arrow-in-diamond mark at both ends of the band
    for ex in (10, 117):
        for dy in range(-4, 5):
            w = 4 - abs(dy)
            b.hline(ex - w, 72 + dy, 2 * w + 1, acc[2])
        b.hline(ex - 1, 72, 3, 'ink2')
        b.set(ex + 1, 71, 'ink2')
        b.set(ex + 1, 73, 'ink2')
    # roll-up-door style glazed entrance
    b.rect(42, 84, 44, 44, 'ink2')
    b.rect(44, 86, 40, 42, acc[1])
    for yy in range(86, 128, 4):
        b.hline(44, yy, 40, acc[0])
        b.hline(44, yy + 1, 40, acc[2])
    window(b, 52, 96, 24, 29, 'ink2', mull='v', kind='door')
    entrance(b, 52, 96, 24, 29)
    doorstep(b, 52, 24, 's4', 's3')
    b.door = {'x': 64, 'y': H, 'w': 24, 'h': 32}
    # ground windows
    for wx in (6, 90):
        window(b, wx, 92, 32, 26, 'ink2', mull='grid', sill='s3')
    # bike rack + planter details
    for xx in (10, 16, 22):
        b.frame(xx, 121, 4, 6, 's3')
    b.rect(90, 121, 32, 6, 'w2')
    b.hline(90, 121, 32, 'w3')
    blob(b.cv, [(93 + i * 5, 119, 3) for i in range(6)], ['g1', 'g2', 'g3', 'g4'], cuts=(-0.3, 0.1, 0.5), wl=0.9)
    ground_line(b)
    b.footprint = {'x': 0, 'y': 10, 'w': W, 'h': 116}
    return b


def cafe(v):
    W, H = 96, 104
    b = B(W, H)
    if v == 'a':
        roof = ('u0', 'u1', 'u2', 'u3')
        awn = ('g1', 'g2', 'white', 's4')
        wall = ('c4', 'c3', 'white')
    else:
        roof = ('r0', 'r1', 'r2', 'r3')
        awn = ('r1', 'r2', 'white', 's4')
        wall = ('c3', 'c2', 'c4')
    # pitched roof: shingle courses, ridge at top, eave at y=40
    b.rect(0, 2, W, 38, roof[1])
    b.hline(0, 2, W, roof[3])
    b.hline(0, 3, W, roof[2])
    for j, yy in enumerate(range(6, 40, 4)):
        b.hline(0, yy, W, roof[0])
        b.hline(0, yy + 1, W, roof[2] if j < 3 else roof[1])
        off = 3 * (j % 2)
        for xx in range(off, W, 6):
            b.vline(xx, yy - 3, 3, roof[0])
    # chimney + dormer window
    b.rect(72, 0, 10, 14, 'r1')
    b.hline(72, 0, 10, 'r2')
    b.rect(71, 0, 12, 2, 's2')
    b.hline(71, 0, 12, 's4')
    b.rect(30, 12, 24, 3, roof[3])                 # dormer roof
    b.rect(32, 15, 20, 14, wall[0])
    b.vline(32, 15, 14, wall[2])
    window(b, 36, 17, 12, 10, 'white', mull='cross')
    b.hline(30, 29, 24, roof[0])
    b.rect(0, 38, W, 3, 'w1')                      # eave fascia
    b.hline(0, 38, W, 'w2')
    # walls
    plaster(b, 0, 41, W, 63, wall[0], wall[1], seed=9)
    b.rect(0, 41, W, 2, wall[1])
    sign_plate(b, 14, 44, 68, 11, 'w1', 'w0', 'w3')
    # striped awning (front edge scalloped)
    for xx in range(4, 92):
        stripe = awn[1] if ((xx - 4) // 6) % 2 == 0 else awn[2]
        shade = awn[0] if stripe == awn[1] else awn[3]
        b.rect(xx, 58, 1, 7, stripe)
        b.set(xx, 58, shade if xx % 6 == 0 else stripe)
        b.set(xx, 65, shade if (xx % 6) in (2, 3) else None)
    b.hline(4, 58, 88, awn[0])
    b.rect(4, 66, 88, 2, wall[1])                  # shadow under awning
    # display window with cakes on shelves
    window(b, 6, 68, 46, 26, 'w2', mull='v', sill='w3', sill_shadow='w1')
    for sx in (8, 31):
        b.hline(sx, 86, 19, 'w3')
        for i, c in enumerate(['k1', 'y3', 'w3', 'k0']):
            b.rect(sx + 2 + i * 4, 83, 3, 3, c)
            b.set(sx + 2 + i * 4, 83, 'white')
    # door
    b.rect(62, 66, 22, 35, 'w0')
    b.rect(64, 68, 18, 32, 'w2')
    entrance(b, 64, 68, 18, 32)
    window(b, 66, 70, 14, 16, 'w2', mull='none', kind='door')
    b.rect(66, 90, 14, 8, 'w3')
    b.vline(79, 90, 8, 'w1')
    b.set(78, 88, 'y2')
    doorstep(b, 62, 22, 's4', 's3', lip=1)
    b.door = {'x': 73, 'y': H, 'w': 18, 'h': 36}
    # flower box under window + chalkboard
    b.rect(6, 96, 46, 4, 'w2')
    b.hline(6, 96, 46, 'w3')
    blob(b.cv, [(8 + i * 4.5, 95, 2.6) for i in range(10)], ['g1', 'g2', 'g3', 'g4'], cuts=(-0.3, 0.1, 0.5), wl=0.9)
    for i, xx in enumerate(range(9, 50, 5)):
        b.set(xx, 93, ['k1', 'y2', 'white', 'r3'][i % 4])
    b.rect(86, 86, 8, 17, 'ink2')                  # chalkboard sandwich sign
    b.rect(87, 87, 6, 10, 's0')
    b.hline(88, 89, 4, 'white')
    b.hline(88, 91, 3, 's4')
    b.hline(88, 93, 4, 'y3')
    ground_line(b)
    b.footprint = {'x': 0, 'y': 8, 'w': W, 'h': 94}
    return b


def apartments(v):
    W, H = 112, 160
    b = B(W, H)
    if v == 'a':
        br = ('w3', 'w2', 'w1', 'w4')
        trim = ('c4', 'c3', 'white', 'c2')
    else:
        br = ('r2', 'r1', 'r0', 'r3')
        trim = ('c3', 'c2', 'c4', 'c1')
    flat_roof(b, 0, 0, W, 20, ('s0', 's1', 's2'), trim[1], trim[2], trim[3])
    # rooftop water tank on stilts
    tx = 74
    b.rect(tx + 2, 6, 2, 10, 'w0')
    b.rect(tx + 16, 6, 2, 10, 'w0')
    b.rect(tx, 0, 20, 10, 'w2')
    for xx in range(tx, tx + 20, 3):
        b.vline(xx, 1, 9, 'w1')
    b.vline(tx, 0, 10, 'w3')
    b.hline(tx, 3, 20, 's1')
    b.hline(tx, 7, 20, 's1')
    for yy in range(-2, 1):
        b.hline(tx + 2 - yy * 2 - 2, yy + 2 - 2, 16, 's2')
    vent(b, 12, 8)
    vent(b, 22, 8)
    bricks(b, 0, 20, W, 140, br[0], br[1], br[2], br[3], seed=5)
    cornice(b, 2, 20, W - 4, trim[3], trim[0], trim[2])
    r = Rng(21)
    curtains = [('r2', 'r1'), ('y2', 'y1'), ('t2', 't1'), ('k1', 'k0'), ('c4', 'c3'), None, None]
    for fl in range(4):
        wy = 30 + fl * 26
        for i, wx in enumerate((6, 32, 60, 88)):
            window(b, wx, wy, 16, 18, trim[0], mull='cross', sill=trim[2], sill_shadow=br[2],
                   lintel=(trim[1], trim[0]), curtain=r.pick(curtains))
            if r.next() < 0.25 and wx < 60:      # window-box plants
                blob(b.cv, [(wx + 3 + k * 4, wy + 18, 2.5) for k in range(3)], ['g1', 'g2', 'g3', 'g4'],
                     cuts=(-0.3, 0.1, 0.5), wl=0.9)
            elif r.next() < 0.2:                  # window AC unit
                b.rect(wx + 4, wy + 13, 8, 5, 's4')
                b.hline(wx + 4, wy + 13, 8, 's5')
                b.hline(wx + 5, wy + 15, 6, 's2')
    # fire escape on the right two bays
    for fl in range(4):
        y = 50 + fl * 26
        b.rect(56, y, 52, 2, 'ink')
        for xx in range(56, 108, 3):
            b.vline(xx, y - 5, 5, 'ink2')
        b.hline(56, y - 5, 52, 'ink')
        if fl < 3:
            for k in range(24):                 # ladder/stair diagonal
                b.set(100 - k, y + 2 + k, 'ink')
                b.set(101 - k, y + 2 + k, 's0')
    # ground floor: entrance with canopy + sign
    b.rect(0, 132, W, 2, trim[1])
    sign_plate(b, 28, 112 + 22, 56, 10, 'u0' if v == 'a' else 'g0', 'ink2', 'y2')
    b.rect(36, 146, 40, 2, trim[3])
    door_double(b, 44, 146, 24, 11, 'w1', 'w0', 'w2', glass=('u1', 'u3'))
    b.rect(40, 145, 32, 1, 'ink2')
    doorstep(b, 44, 24, 's4', 's3')
    b.door = {'x': 56, 'y': H, 'w': 24, 'h': 14}
    for wx in (6, 86):
        window(b, wx, 140, 20, 14, trim[0], mull='v', sill=trim[2])
    for xx in range(2, 34, 3):             # bin storage railing
        b.vline(xx, 155, 4, 'ink')
    ground_line(b)
    b.footprint = {'x': 0, 'y': 10, 'w': W, 'h': 148}
    return b


def edge_outline(b):
    """Darken the silhouette's outer pixels (selective outline) so the building
    reads crisply against any ground."""
    from pix import OUTLINE
    cv = b.cv
    edge = []
    for y in range(cv.h):
        for x in range(cv.w):
            if not cv.opaque(x, y):
                continue
            if x == 0 or x == cv.w - 1 or y == 0 or not cv.opaque(x - 1, y) or not cv.opaque(x + 1, y) \
                    or not cv.opaque(x, y - 1):
                n = cv.name(x, y)
                edge.append((x, y, OUTLINE.get(n, 'ink') if n else 'ink'))
    for x, y, c in edge:
        cv.set(x, y, c)


# ------------------------------------------------------------- night lights ---
def lit_overlay(b, name, seed):
    ov = Canvas(b.w, b.h)
    r = Rng(seed)
    for (x, y, w, h, kind) in b.panes:
        on = kind in ('door', 'roof') or r.next() < 0.72
        if not on:
            continue
        warm = r.pick(['y2', 'y2', 'y3', 'y1'])
        ov.rect(x, y, w, h, warm)
        ov.hline(x, y, w, 'y1' if warm != 'y1' else 'y0')        # lamp shade / top shadow
        if w > 3 and h > 3:
            ov.rect(x + 1, y + h - 2, max(1, w // 3), 1, 'y3')   # lit sill glint
        # occasional silhouette (plant or person) in a lit window
        if kind == 'win' and w >= 5 and h >= 7 and r.next() < 0.18:
            sx = x + r.int(1, w - 3)
            ov.rect(sx, y + h - 4, 2, 4, 'w1')
            ov.rect(sx, y + h - 6, 2, 2, 'w1')
    # soft glow bleeding from lit panes onto the facade
    glow = Canvas(b.w, b.h)
    for y in range(b.h):
        for x in range(b.w):
            if ov.get(x, y)[3] == 255:
                continue
            n = 0
            for dy in (-2, -1, 0, 1, 2):
                for dx in (-2, -1, 0, 1, 2):
                    if ov.get(x + dx, y + dy)[3] == 255:
                        n += 1
            if n:
                glow.set(x, y, 'y2', min(90, 14 + n * 8))
    glow.paste(ov, 0, 0)
    return glow


STYLES = [('bank', bank), ('clinic', clinic), ('insurer', insurer), ('lawfirm', lawfirm),
          ('hq', hq), ('cafe', cafe), ('apartments', apartments)]


# One drawing per business, one module per district (docs/BUILDINGS_PLAN.md). Each module has
# COMPANY_STYLES = [(frame name, fn), ...]; fn() returns a B. citymap.js COMPANY_BUILDING maps company ids to these
# names; the vertical styles above stay as the fallback for any company without its own building.
COMPANY_MODULES = ['bld_financial', 'bld_civic', 'bld_health', 'bld_insurance', 'bld_legal']


def company_styles():
    import importlib
    out = []
    for m in COMPANY_MODULES:
        try:
            mod = importlib.import_module(m)
        except ModuleNotFoundError as e:
            if e.name != m:
                raise
            continue
        out.extend(mod.COMPANY_STYLES)
    return out


def finish(b, name, seed):
    """Outline a drawn building and return its frame and its night overlay as atlas entries."""
    edge_outline(b)
    meta = {'door': b.door, 'opening': b.opening, 'footprint': b.footprint, 'sign': b.sign, 'windows_lit': name + '_lit'}
    return [(name, b.cv, meta), (name + '_lit', lit_overlay(b, name, seed), {'overlay_for': name})]


def build():
    FRAMES.clear()
    ALIASES.clear()
    seed = 1
    for style, fn in STYLES:
        for v in ('a', 'b'):
            FRAMES.extend(finish(fn(v), '%s_%s' % (style, v), seed))
            seed += 1
        ALIASES[style] = style + '_a'
    for name, fn in company_styles():
        FRAMES.extend(finish(fn(), name, seed))
        seed += 1
    return list(FRAMES)
