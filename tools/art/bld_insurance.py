"""Insurance Quarter: one building per business (docs/BUILDINGS_PLAN.md).

District dress: warm brick and hanging baskets. Same 3/4 view as every city sprite (roof seen from above at the
top, facade facing the camera below), one light from the upper left, palette colours only.

  co_meridian      Meridian Mutual: red brick, white house-shaped pavilion with a gable and weather vane,
                   navy storm shutters, a lighthouse corner turret.
  co_graniteridge  Granite Ridge Mutual: low, wide granite block with a sign pylon, a car-shield emblem and a
                   drive-up claims bay (half-open garage door, chequered floor, a car waiting).
  co_northfield    Northfield Commercial: converted brick warehouse, saw-tooth gables, steel multi-pane windows,
                   a hoist beam, the old loading dock as the entrance, little shop awnings along the ground floor.
  co_bayline       Bayline Life & Annuity: 1920s limestone tower with setbacks, a clock, bronze revolving door,
                   stone urns and a bay-and-lighthouse emblem.
"""
import math

from pix import RAMPS, Rng, blob
from buildings import (B, window, ashlar, bricks, door_double, glass_doors, entrance, sign_plate,
                       flat_roof, hvac, vent, doorstep, ground_line)

# ------------------------------------------------------------ shade maps ---
DARK, LIGHT = {}, {}
for _fam, _ramp in RAMPS.items():
    for _i, _n in enumerate(_ramp):
        DARK[_n] = _ramp[max(0, _i - 1)]
        LIGHT[_n] = _ramp[min(len(_ramp) - 1, _i + 1)]
DARK.update({'ink': 'ink', 'ink2': 'ink', 'white': 's5', 'p0': 'ink', 'p1': 'p0', 'k0': 'r1', 'k1': 'k0'})
LIGHT.update({'ink': 'ink2', 'ink2': 's0', 's5': 'white', 'c4': 'white', 'y3': 'white', 'u4': 'white',
              't3': 'white', 'white': 'white', 'p0': 'p1', 'p1': 'k1', 'k0': 'k1', 'k1': 'k1'})


def shade(b, x, y, w, h, m=None):
    """Darken (default) or lighten every opaque pixel in a rect by one ramp step."""
    m = m or DARK
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            n = b.cv.name(xx, yy)
            if n:
                b.set(xx, yy, m.get(n, n))


def hi(b, x, y, w, h):
    shade(b, x, y, w, h, LIGHT)


# ---------------------------------------------------------- small pieces ---
FLOWERS = ['k1', 'y2', 'white', 'r3', 'k0', 'y3']


def basket(b, x, y, seed=0, side=1):
    """Hanging basket on a wrought bracket fixed to the wall at (x, y); hangs out to `side` (1 right, -1 left)."""
    s = side
    for i in range(7):                       # bracket arm with a scroll brace
        b.set(x + s * i, y, 'ink2')
    for i in range(3):
        b.set(x + s * i, y + 1 + i, 'ink2')
    b.set(x + s * 1, y + 1, 's0')
    cx = x + s * 6
    b.vline(cx, y + 1, 2, 's1')              # chain
    b.set(cx - 2, y + 3, 's1')
    b.set(cx + 2, y + 3, 's1')
    # trailing ivy behind the bowl
    r = Rng(seed + 41)
    blob(b.cv, [(cx - 2.5, y + 5.5, 2.4), (cx + 2.5, y + 5.2, 2.4), (cx, y + 4.4, 2.6)],
         ['g1', 'g2', 'g3', 'g4'], cuts=(-0.3, 0.1, 0.5), wl=0.9)
    b.rect(cx - 3, y + 6, 7, 2, 'w2')        # coir-lined bowl
    b.hline(cx - 3, y + 6, 7, 'w3')
    b.hline(cx - 2, y + 8, 5, 'w1')
    b.set(cx + 3, y + 7, 'w1')
    for dx, ln in ((-3, 3), (-1, 4), (2, 2), (3, 4)):
        b.vline(cx + dx, y + 8, ln, 'g2' if dx % 2 else 'g1')
        b.set(cx + dx, y + 8 + ln, 'g3')
    for _ in range(6):                       # blooms
        b.set(cx + r.int(-3, 3), y + r.int(3, 6), r.pick(FLOWERS))


def sconce(b, x, y, metal=('ink2', 's0'), glass='y2'):
    """Small wall lantern, 3 px wide; the glass is recorded so it glows at night."""
    m0, m1 = metal
    b.hline(x - 1, y, 5, m0)
    b.hline(x, y - 1, 3, m1)
    b.rect(x, y + 1, 3, 3, glass)
    b.set(x, y + 1, 'y3')
    b.hline(x, y + 4, 3, m0)
    b.set(x + 1, y + 5, m0)
    b.set(x + 1, y + 6, m1)
    b.panes.append((x, y + 1, 3, 3, 'roof'))


def shutter(b, x, y, w, h, c):
    """Louvred storm shutter; c = (deep, base, light)."""
    d, m, l = c
    b.rect(x, y, w, h, m)
    b.vline(x, y, h, l)
    b.vline(x + w - 1, y, h, d)
    b.hline(x, y, w, l)
    b.hline(x, y + h - 1, w, d)
    for yy in range(y + 2, y + h - 1, 2):
        b.hline(x + 1, yy, w - 2, d)
    mid = y + h // 2
    b.hline(x, mid, w, m)
    b.set(x + w - 1, mid, 'ink2')            # hinge / holdback


def brick_arch(b, x, y, w, base, joint, rise=2):
    """Segmental brick arch over an opening whose top-left is (x, y)."""
    n = w + 4
    for i in range(n):
        t = (i - (n - 1) / 2.0) / ((n - 1) / 2.0)
        up = int(round(rise * (1 - t * t)))
        xx = x - 2 + i
        for yy in range(y - 3 - up, y):
            b.set(xx, yy, base)
        b.set(xx, y - 3 - up, joint)
        if i % 3 == 0:
            b.vline(xx, y - 2 - up, 2 + up, joint)
    b.set(x - 2 + n // 2, y - 4 - rise, joint)


def bollard(b, x, y, h, c=('y1', 'y2', 'ink2')):
    b.rect(x, y, 3, h, c[0])
    b.vline(x, y, h, c[1])
    for yy in range(y + 2, y + h - 1, 3):
        b.hline(x, yy, 3, c[2])
    b.hline(x, y, 3, c[1])


def downpipe(b, x, y0, y1, c=('s1', 's2', 's0')):
    b.vline(x, y0, y1 - y0, c[0])
    b.vline(x + 1, y0, y1 - y0, c[2])
    b.set(x, y0, c[1])
    for yy in range(y0 + 6, y1 - 2, 12):
        b.hline(x - 1, yy, 4, c[2])
    b.rect(x - 1, y0 - 2, 4, 2, c[0])


def shrub(b, x, y, w, ramp=('g0', 'g1', 'g2', 'g3'), seed=0, flowers=0):
    r = Rng(seed + 9)
    circles = [(x + 2 + i * 3.6, y - 0.5 * (i % 2), 2.8) for i in range(max(1, int((w - 2) / 3.6)))]
    blob(b.cv, circles, list(ramp), cuts=(-0.3, 0.1, 0.5), wl=0.9)
    for _ in range(flowers):
        b.set(x + r.int(1, w - 2), y - r.int(1, 3), r.pick(FLOWERS))


# ================================================================ Meridian ===
def meridian():
    """Property insurer: red brick, a white clapboard pavilion shaped like a house (the roof is the brand),
    navy storm shutters, a weather vane on the gable, a lighthouse turret on the right corner."""
    W, H = 112, 152
    b = B(W, H)
    br = ('r2', 'r1', 'r1', 'r3')
    navy = ('u0', 'u1', 'u2')
    slate = ('s0', 's1', 's2', 's3')
    EAVE = 46                     # main eave line (top of facade)
    MX = 88                       # main block right edge (turret beyond)

    # ---- main hipped slate roof seen from above
    for yy in range(20, EAVE):
        t = (yy - 20) / float(EAVE - 20)
        x0 = int(round(12 - 12 * t))
        b.hline(x0, yy, MX - x0, slate[1])
        # hip face (turned towards the light): lighter
        b.hline(x0, yy, max(1, int(12 * (1 - t)) + 2), slate[2])
        b.set(x0, yy, slate[3])
    for j, yy in enumerate(range(23, EAVE, 3)):          # slate courses
        for xx in range(0, MX):
            if b.cv.name(xx, yy) in (slate[1], slate[2]):
                b.set(xx, yy, slate[0] if b.cv.name(xx, yy) == slate[1] else slate[1])
        off = 2 * (j % 2)
        for xx in range(off, MX, 5):
            if b.cv.name(xx, yy - 1) == slate[1]:
                b.set(xx, yy - 1, slate[0])
                b.set(xx, yy - 2, slate[0])
    b.hline(12, 20, MX - 12, slate[3])                   # ridge cap
    b.hline(12, 21, MX - 12, slate[0])
    # a pair of slim chimneys on the ridge
    for cx in (10 + 6, 72):
        b.rect(cx, 12, 7, 10, 'r1')
        bricks(b, cx, 12, 7, 10, 'r2', 'r1', 'r1', 'r3', seed=cx)
        b.vline(cx, 12, 10, 'r3')
        b.vline(cx + 6, 12, 10, 'r0')
        b.rect(cx - 1, 10, 9, 2, 's3')
        b.hline(cx - 1, 10, 9, 's5')
        b.set(cx + 2, 9, 'w1')
        b.set(cx + 4, 9, 'w1')
    # dormer on the left slope
    dx = 4
    b.rect(dx, 30, 12, 3, slate[3])
    b.hline(dx, 30, 12, 's5')
    b.rect(dx + 1, 33, 10, 10, 'white')
    b.vline(dx + 10, 33, 10, 's4')
    window(b, dx + 2, 34, 8, 8, 'white', mull='cross')
    b.hline(dx, 43, 12, slate[0])

    # ---- brick facade
    bricks(b, 0, EAVE, MX, H - EAVE, *br, seed=11)
    shade(b, 0, EAVE + 3, MX, 2)                          # eave shadow on the wall
    # white eave fascia + bed moulding across the main block
    b.rect(0, EAVE, MX, 3, 'white')
    b.hline(0, EAVE + 2, MX, 's4')
    b.hline(0, EAVE - 1, MX, 's3')
    # stone string course between floors and a stone plinth
    b.rect(0, 90, MX, 3, 'c3')
    b.hline(0, 90, MX, 'c4')
    b.hline(0, 92, MX, 'c1')
    shade(b, 0, 93, MX, 1)
    b.rect(0, 140, MX, H - 140, 'c2')
    ashlar(b, 0, 140, MX, H - 140, 'c2', 'c1', 'c3', bh=4, bw=11, seed=12)
    b.hline(0, 140, MX, 'c3')
    # quoins at the left corner
    for k, yy in enumerate(range(EAVE + 4, 140, 6)):
        qw = 5 if k % 2 == 0 else 3
        b.rect(0, yy, qw, 5, 'c3')
        b.hline(0, yy, qw, 'c4')
        b.hline(0, yy + 4, qw, 'c1')

    # windows with storm shutters, keystone lintels
    for wx in (6, 72):
        for wy, wh in ((56, 22), (102, 24)):
            window(b, wx, wy, 10, wh, 'white', mull='cross', sill='c4', sill_shadow='r1',
                   curtain=('c4', 'c3') if wy > 90 and wx < 50 else None, seed=wx + wy)
            b.rect(wx - 1, wy - 3, 12, 2, 'c3')
            b.hline(wx - 1, wy - 3, 12, 'c4')
            b.rect(wx + 4, wy - 4, 2, 3, 'c4')            # keystone
            b.set(wx + 5, wy - 2, 'c2')
            shutter(b, wx - 4, wy, 4, wh, navy)
            shutter(b, wx + 10, wy, 4, wh, navy)

    # ---- the white house: clapboard pavilion with its own gable
    PX0, PX1 = 22, 66
    CX = 44
    APEX = 8
    # gable roof planes seen from above, behind the rake boards
    for yy in range(APEX - 2, EAVE + 1):
        half = (yy - APEX + 2) * (PX1 - PX0 + 6) / 2.0 / (EAVE - APEX + 2)
        x0, x1 = int(round(CX - half)), int(round(CX + half))
        b.hline(x0, yy, x1 - x0 + 1, slate[2])
        b.set(x0, yy, slate[3])
        if yy % 3 == 0:
            for xx in range(x0 + 1, x1):
                b.set(xx, yy, slate[1])
    b.vline(CX, APEX - 3, 2, slate[3])
    # clapboard face of the gable and the pavilion
    for yy in range(APEX + 3, H - 8):
        if yy < EAVE + 1:
            half = (yy - APEX - 3) * (PX1 - PX0) / 2.0 / (EAVE - APEX - 2)
            x0, x1 = int(round(CX - half)), int(round(CX + half))
        else:
            x0, x1 = PX0, PX1
        if x1 <= x0:
            continue
        b.hline(x0, yy, x1 - x0 + 1, 'white')
        if (yy - APEX) % 3 == 0:
            b.hline(x0, yy, x1 - x0 + 1, 's5')        # lap shadow of each board
    # rake boards (thick white trim) with a shadow line under them
    for yy in range(APEX, EAVE + 2):
        half = (yy - APEX) * (PX1 - PX0 + 6) / 2.0 / (EAVE - APEX + 2)
        x0, x1 = int(round(CX - half)), int(round(CX + half))
        for k in range(3):
            b.set(x0 + k, yy, 'white' if k < 2 else 's4')
            b.set(x1 - k, yy, 's5' if k == 0 else ('white' if k == 1 else 's4'))
        b.set(x0, yy, 'white')
    b.rect(CX - 1, APEX - 1, 3, 2, 'white')
    # corner boards down the pavilion, a shadow on the brick to its right
    for x, c in ((PX0, 's5'), (PX0 + 1, 'white'), (PX1 - 1, 's4'), (PX1, 's3')):
        b.vline(x, EAVE, H - 8 - EAVE, c)
    shade(b, PX1 + 1, EAVE + 3, 2, 137 - EAVE)
    # oculus in the gable
    b.ellipse(CX + 0.5, 30.5, 5.5, 5.5, 's4')
    b.ellipse(CX + 0.5, 30.5, 4.5, 4.5, 'u1')
    b.ellipse(CX, 30, 2.5, 2.5, 'u2')
    b.set(CX + 2, 28, 'u4')
    b.vline(CX, 26, 9, 'white')
    b.hline(CX - 4, 30, 9, 'white')
    b.panes += [(CX - 3, 27, 3, 3, 'win'), (CX + 1, 27, 3, 3, 'win'), (CX - 3, 31, 3, 3, 'win'), (CX + 1, 31, 3, 3, 'win')]
    # weather vane on the gable peak: rod, arrow, compass arms, a little house as the vane's tail
    b.vline(CX, 0, APEX - 2, 'ink2')
    b.hline(CX - 6, 2, 13, 'ink2')
    b.set(CX + 6, 1, 'ink2')
    b.set(CX + 6, 3, 'ink2')
    b.set(CX + 5, 1, 'ink2')
    b.set(CX + 5, 3, 'ink2')
    b.rect(CX - 7, 1, 3, 3, 'y1')                         # gilt house-shaped tail
    b.set(CX - 6, 0, 'y1')
    b.set(CX - 7, 1, 'y2')
    b.hline(CX - 2, 5, 5, 's0')
    b.set(CX, 4, 'y2')

    # sign board on the pavilion (painted, gilt edge)
    sign_plate(b, 20, 52, 48, 12, 'u0', 'ink2', 'y2')
    b.hline(21, 64, 46, 's4')
    # twin upper windows in the pavilion
    for wx in (28, 50):
        window(b, wx, 70, 10, 16, 'white', mull='cross', sill='s5', sill_shadow='s4')
    # porch: a small gable roof on two white posts over the door (the house symbol again)
    for yy in range(86, 101):                            # porch roof planes seen from above (slate)
        half = (yy - 86) * 1.45 + 1
        x0, x1 = int(round(CX - half)), int(round(CX + half))
        b.hline(x0, yy, x1 - x0 + 1, 's2' if yy % 3 else 's1')
        b.set(x0, yy, 's3')
        b.set(x1, yy, 's0')
    for yy in range(91, 104):                            # the pediment: white rake, navy tympanum
        half = (yy - 91) * 1.62 + 1
        x0, x1 = int(round(CX - half)), int(round(CX + half))
        b.hline(x0, yy, x1 - x0 + 1, 'white')
        b.set(x1, yy, 's4')
        if yy > 93 and x1 - x0 > 6:
            b.hline(x0 + 3, yy, x1 - x0 - 5, 'u1' if yy > 94 else 'u0')
    b.ellipse(CX + 0.5, 100, 2.2, 2.2, 'white')          # round light in the tympanum
    b.ellipse(CX + 0.5, 100, 1.4, 1.4, 'u2')
    b.set(CX, 99, 'u4')
    b.panes.append((CX, 99, 2, 2, 'win'))
    b.rect(CX - 20, 104, 41, 3, 'white')
    b.hline(CX - 20, 106, 41, 's4')
    b.rect(CX - 19, 107, 39, 2, 's4')                    # porch ceiling shadow
    for px in (CX - 18, CX + 16):
        b.rect(px, 109, 3, H - 9 - 109, 'white')
        b.vline(px + 2, 109, H - 9 - 109, 's4')
        b.rect(px - 1, H - 10, 5, 2, 's5')
    # door: navy panelled double door with a fanlight
    door_double(b, CX - 9, 118, 18, 31, 'u1', 'u0', 'u2', knob='y2', transom=4)
    b.door = {'x': CX, 'y': H, 'w': 18, 'h': 33}
    sconce(b, CX - 14, 116)
    sconce(b, CX + 12, 116)
    doorstep(b, CX - 9, 18, 'c4', 'c3', lip=5)
    # hanging baskets from the brick, flanking the pavilion
    basket(b, 20, 96, seed=1, side=-1)
    basket(b, 68, 96, seed=2, side=1)
    # benches of flowers in window boxes on the ground floor
    for wx in (6, 72):
        b.rect(wx - 1, 127, 12, 3, 'w2')
        b.hline(wx - 1, 127, 12, 'w3')
        b.hline(wx - 1, 129, 12, 'w1')
        shrub(b, wx - 1, 126, 12, ('g1', 'g2', 'g3', 'g4'), seed=wx, flowers=4)

    # ---- lighthouse turret on the right corner
    TX0, TX1 = 87, 111
    tcx = (TX0 + TX1) / 2.0
    tw = TX1 - TX0 + 1

    def tone(xx, ramp):          # cylinder: lit left of centre, dark at the right edge
        t = (xx - TX0) / float(tw - 1)
        if t < 0.08:
            return ramp[1]
        if t < 0.45:
            return ramp[3]
        if t < 0.72:
            return ramp[2]
        if t < 0.9:
            return ramp[1]
        return ramp[0]
    WHITE = ('s3', 's4', 's5', 'white')
    RED = ('r0', 'r1', 'r2', 'r3')
    for xx in range(TX0, TX1 + 1):
        for yy in range(30, H - 6):
            band = RED if (44 <= yy < 54 or 104 <= yy < 114) else WHITE
            b.set(xx, yy, tone(xx, band))
    # band edges curve with the cylinder
    for xx in range(TX0, TX1 + 1):
        dy = int(round(1.5 * math.sin(math.pi * (xx - TX0) / (tw - 1))))
        for y0 in (44, 104):
            b.set(xx, y0 + dy, tone(xx, RED))
            b.set(xx, y0 + 10 + dy, tone(xx, WHITE))
            b.set(xx, y0 + 10 + dy - 1, tone(xx, ('r0', 'r0', 'r1', 'r1')))
    # stone base of the turret
    for xx in range(TX0, TX1 + 1):
        for yy in range(H - 12, H):
            b.set(xx, yy, tone(xx, ('c0', 'c1', 'c2', 'c3')))
    b.hline(TX0, H - 12, tw, 'c4')
    for xx in range(TX0 + 3, TX1, 6):
        b.vline(xx, H - 11, 4, 'c1')
    # little arched windows up the turret
    for wy in (34, 60, 84, 120):
        window(b, int(tcx) - 3, wy, 7, 11, 's3', mull='v', sill='s5', sill_shadow='s3')
        b.set(int(tcx) - 3, wy, tone(TX0 + 9, WHITE))
        b.set(int(tcx) + 3, wy, tone(TX0 + 15, WHITE))
    # gallery deck (seen from above) with railing
    b.ellipse(tcx, 26, 13, 4, 's1')
    b.ellipse(tcx - 0.5, 25.5, 12, 3.2, 's3')
    b.hline(TX0 - 1, 28, tw + 2, 's0')
    b.hline(TX0, 29, tw, 's1')
    for xx in range(TX0, TX1 + 1, 3):
        b.vline(xx, 22, 6, 'ink2')
    b.hline(TX0 - 1, 22, tw + 2, 'ink2')
    for xx in range(TX0 + 1, TX1, 4):                    # corbels under the gallery
        b.rect(xx, 30, 2, 2, 's3')
        b.set(xx, 30, 'white')
        b.set(xx + 1, 31, 's1')
    b.hline(TX0, 32, tw, 's3')
    # lantern room: glazing with astragals and a beacon
    lx0, lx1 = TX0 + 5, TX1 - 5
    b.rect(lx0, 11, lx1 - lx0 + 1, 12, 'u1')
    for xx in range(lx0, lx1 + 1):
        t = (xx - lx0) / float(lx1 - lx0)
        b.vline(xx, 11, 12, 'u3' if 0.2 < t < 0.4 else ('u2' if t < 0.65 else 'u1'))
    b.rect(int(tcx) - 2, 14, 4, 5, 'y2')
    b.rect(int(tcx) - 1, 15, 2, 3, 'y3')
    for xx in range(lx0, lx1 + 1, 4):
        b.vline(xx, 11, 12, 'ink2')
    b.vline(lx1, 11, 12, 'ink2')
    b.hline(lx0, 11, lx1 - lx0 + 1, 'ink2')
    b.panes.append((int(tcx) - 2, 14, 4, 5, 'roof'))
    # red dome cap and ventilator ball
    b.ellipse(tcx, 10, 9, 4, 'r1')
    b.ellipse(tcx - 1, 8, 7.5, 4.5, 'r2')
    b.ellipse(tcx - 3, 7, 3.5, 2.2, 'r3')
    b.hline(lx0 - 3, 10, lx1 - lx0 + 7, 'r0')
    b.ellipse(tcx, 3, 2, 2, 'ink2')
    b.set(int(tcx) - 1, 2, 's2')
    b.vline(int(tcx), 0, 2, 'ink2')

    ground_line(b)
    b.footprint = {'x': 0, 'y': 10, 'w': W, 'h': 140}
    return b


# ============================================================ Granite Ridge ===
def graniteridge():
    """Auto insurer: a low, wide granite block. A sign pylon with a car-shield emblem, a speed stripe, and a
    drive-up claims bay with a half-raised door, a chequered floor and a car waiting inside."""
    W, H = 112, 128
    b = B(W, H)
    g = ('s1', 's2', 's3', 's4')          # granite: deep, joint, base, highlight
    OX1 = 64                              # office block right edge
    RED = ('r0', 'r1', 'r2', 'r3')

    def granite(x, y, w, h, seed):
        ashlar(b, x, y, w, h, g[2], g[1], g[3], bh=7, bw=18, seed=seed)
        r = Rng(seed + 77)
        for _ in range(w * h // 14):     # speckle: feldspar and mica
            xx, yy = x + r.int(0, w - 1), y + r.int(0, h - 1)
            if b.cv.name(xx, yy) == g[2]:
                b.set(xx, yy, r.pick(['s2', 's2', 'c2', 's4']))

    # ---- office block: flat roof, then facade
    flat_roof(b, 0, 18, OX1 + 2, 24, ('s0', 's1', 's2'), g[2], g[3], g[0], seed=21)
    hvac(b, 38, 23)
    vent(b, 28, 26)
    # sign pylon standing on the roof's front-left corner
    PX, PW = 4, 22
    granite(PX, 2, PW, 36, 23)
    b.vline(PX, 2, 36, g[3])
    b.vline(PX + PW - 1, 2, 36, g[0])
    b.rect(PX - 1, 0, PW + 2, 3, g[3])                   # cap seen from above
    b.hline(PX - 1, 0, PW + 2, 'white')
    b.hline(PX - 1, 2, PW + 2, g[1])
    for bx, c in ((PX + 1, RED[3]), (PX + 2, RED[2]), (PX + PW - 3, RED[1]), (PX + PW - 2, RED[0])):
        b.vline(bx, 3, 35, c)                            # red edge bands down the pylon
    # car-shield emblem: silver rim, red field, a white car on a gold road
    shield = ["SSSSSSSSSSSSS",
              "SRRRRRRRRRRRS",
              "SRRRRRRRRRRRS",
              "SRRRRWWWRRRRS",
              "SRRRWuWuWRRRS",
              "SRWWWWWWWWWRS",
              "SRWWWWWWWWWRS",
              "SRRiRRRRRiRRS",
              "SRRRRRRRRRRRS",
              "SRyyyyyyyyyRS",
              "SRRRRRRRRRRRS",
              ".SRRRRRRRRRS.",
              ".SRRRRRRRRRS.",
              "..SRRRRRRRS..",
              "...SRRRRRS...",
              "....SRRRS....",
              ".....SRS.....",
              "......S......"]
    sx, sy = PX + 5, 5
    b.map(sx, sy, shield, {'S': 's4', 'R': RED[2], 'W': 'white', 'u': 'u2', 'i': 'ink2', 'y': 'y2'})
    for j, row in enumerate(shield):
        for i, ch in enumerate(row):
            if ch == 'S':
                b.set(sx + i, sy + j, 's5' if i < 6 or j == 0 else 's2')
            elif ch == 'R' and i <= 2:
                b.set(sx + i, sy + j, RED[3])
            elif ch == 'R' and i >= 10:
                b.set(sx + i, sy + j, RED[1])
    b.panes.append((sx + 5, sy + 4, 1, 1, 'roof'))
    b.panes.append((sx + 7, sy + 4, 1, 1, 'roof'))
    # office facade
    granite(0, 42, OX1, H - 42, 24)
    b.vline(0, 42, H - 42, g[3])
    # speed stripe (red with a white pinstripe) wrapping both blocks
    b.rect(0, 42, OX1, 4, RED[2])
    b.hline(0, 42, OX1, RED[3])
    b.hline(0, 45, OX1, RED[0])
    b.hline(0, 47, OX1, 'white')
    shade(b, 0, 48, OX1, 1)
    # a darker rusticated base course, and a lit pier at the office's corner
    for yy in range(116, H - 1, 4):
        b.hline(0, yy, OX1, g[1])
    for yy in range(117, H - 1):
        for xx in range(0, OX1):
            if b.cv.name(xx, yy) == g[2]:
                b.set(xx, yy, g[1] if (xx + yy) % 7 == 0 else g[2])
    b.rect(OX1 - 4, 48, 4, H - 49, g[3])
    b.vline(OX1 - 1, 48, H - 49, g[1])
    # ribbon of upper windows
    for i, wx in enumerate((4, 24, 44)):
        window(b, wx, 52, 17, 14, 's0', mull='v', sill='s4', sill_shadow='s1', seed=i)
        b.hline(wx, 51, 17, 's0')
    # sign plate (brushed steel band)
    sign_plate(b, 6, 72, 52, 12, 'ink2', 's0', 's4')
    # flat steel canopy over the entrance with a red fascia
    b.rect(14, 88, 40, 4, RED[2])
    b.hline(14, 88, 40, RED[3])
    b.hline(14, 91, 40, RED[0])
    b.rect(15, 92, 38, 2, 's1')
    for x in (16, 51):
        b.vline(x, 84, 4, 's0')                          # hanger rods
    glass_doors(b, 23, 97, 22, 28, 's0', ('u0', 'u1', 'u3', 'u4'))
    b.door = {'x': 34, 'y': H, 'w': 22, 'h': 28}
    doorstep(b, 23, 22, 's4', 's3', lip=3)
    sconce(b, 18, 98, metal=('s0', 's1'))
    sconce(b, 47, 98, metal=('s0', 's1'))
    # tall narrow window left, a tow-hook blade sign on the right
    window(b, 4, 98, 10, 22, 's0', mull='h', sill='s4', sill_shadow='s1')
    # blade sign on a bracket: tow hook on yellow
    b.hline(50, 66, 12, 'ink2')
    b.vline(52, 67, 2, 's0')
    b.vline(60, 67, 2, 's0')
    b.rect(50, 69, 12, 12, 'ink2')
    b.rect(51, 70, 10, 10, 'y2')
    b.hline(51, 70, 10, 'y3')
    hook = ["..ii..",
            "..ii..",
            "..ii..",
            "i.ii..",
            "i..i..",
            ".ii..."]
    b.map(53, 73, hook, {'i': 'ink2'})
    b.set(56, 71, 'ink2')
    b.set(55, 72, 's0')
    b.set(57, 72, 's0')
    basket(b, 4, 86, seed=7, side=1)                     # the district's hanging basket
    # planter strip by the door
    b.rect(2, 121, 18, 4, 's2')
    b.hline(2, 121, 18, 's4')
    shrub(b, 2, 121, 18, ('g0', 'g1', 'g2', 'g3'), seed=5, flowers=2)

    # ---- claims bay (lower wing)
    BX0 = OX1
    flat_roof(b, BX0, 60, W - BX0, 13, ('s0', 's1', 's2'), g[2], g[3], g[0], seed=25)
    for sx2 in range(BX0 + 7, W - 9, 13):               # domed skylights seen from above
        b.ellipse(sx2 + 4, 65.5, 4.5, 2.5, 's0')
        b.ellipse(sx2 + 4, 65, 4, 2, 'u1')
        b.ellipse(sx2 + 3, 64.5, 2, 1, 'u3')
        b.set(sx2 + 2, 64, 'u4')
    granite(BX0, 73, W - BX0, H - 73, 26)
    b.vline(BX0, 73, H - 73, g[0])                       # corner where the wing meets the office
    b.vline(BX0 + 1, 73, H - 73, g[3])
    b.rect(BX0, 73, W - BX0, 3, RED[2])                  # the stripe carries on along the wing
    b.hline(BX0, 73, W - BX0, RED[3])
    b.hline(BX0, 75, W - BX0, RED[0])
    b.hline(BX0, 76, W - BX0, 'white')
    # chequered flag strip over the bay
    for xx in range(BX0 + 4, W - 4):
        for yy in range(78, 82):
            b.set(xx, yy, 'ink2' if ((xx - BX0) // 2 + (yy - 78) // 2) % 2 else 'white')
    b.hline(BX0 + 4, 82, W - BX0 - 8, 's1')
    # the bay opening, steel jambs
    GX0, GX1, GY0 = BX0 + 6, W - 6, 85
    b.rect(GX0 - 2, GY0 - 1, GX1 - GX0 + 4, H - 2 - GY0 + 1, 's1')
    b.rect(GX0, GY0, GX1 - GX0, H - 3 - GY0, 'ink2')
    # interior: back wall with a strip light, a tyre rack, and a chequered floor in perspective
    b.rect(GX0, 92, GX1 - GX0, 12, 's0')
    b.hline(GX0 + 4, 94, GX1 - GX0 - 8, 'y3')
    b.panes.append((GX0 + 4, 94, GX1 - GX0 - 8, 1, 'roof'))
    for tx in (GX0 + 1, GX1 - 5):
        for ty in (97, 100):
            b.rect(tx, ty, 4, 3, 'ink')
            b.set(tx + 1, ty + 1, 's1')
            b.set(tx + 2, ty + 1, 's1')
    for yy in range(104, H - 3):
        k = yy - 104
        ch = 2 + k // 8
        cw = 3 + k // 5
        for xx in range(GX0, GX1):
            on = (((xx - (GX0 + GX1) // 2 + 1000) // cw) + k // ch) % 2
            b.set(xx, yy, 's3' if on else 's0')
    # a car waiting for its adjuster, nose out
    car = ["......RRRRRRRRRRRRRRRR......",
           ".....RuuuuuuuuuuuuuuuuR.....",
           "....RuuuuuuuuuuuuuuuuuuR....",
           "...RuuuuuuuuuuuuuuuuuuuuR...",
           "..rRRRRRRRRRRRRRRRRRRRRRRr..",
           ".rRRRRRRRRRRRRRRRRRRRRRRRRr.",
           "ryyyRRRiiiiiiiiiiiiiiRRRyyyr",
           "ryyyRRRisisisisisisiiRRRyyyr",
           "rrrrRRRiiiiiiiiiiiiiiRRRrrrr",
           "ssssssssssssssssssssssssssss",
           "iiii..................iiii..",
           "iiii..................iiii.."]
    cx0 = (GX0 + GX1) // 2 - 14
    cy0 = 101
    b.map(cx0, cy0, car, {'R': 'r2', 'r': 'r1', 'u': 'u1', 'y': 'y3', 's': 's3', 'i': 'ink'})
    b.hline(cx0 + 22, cy0 + 10, 4, 'ink')
    b.hline(cx0 + 22, cy0 + 11, 4, 'ink')
    b.hline(cx0 + 6, cy0, 16, 'r3')
    b.hline(cx0 + 3, cy0 + 4, 22, 'r3')
    for i in range(3):                                   # windscreen glint
        b.set(cx0 + 9 + i, cy0 + 3 - i, 'u3')
        b.set(cx0 + 11 + i, cy0 + 3 - i, 'u3')
    b.hline(cx0, cy0 + 9, 28, 's4')
    b.panes.append((cx0 + 1, cy0 + 6, 3, 2, 'roof'))
    b.panes.append((cx0 + 24, cy0 + 6, 3, 2, 'roof'))
    # the roll-up door, raised most of the way
    for yy in range(GY0, 92):
        b.hline(GX0, yy, GX1 - GX0, 's3' if (yy - GY0) % 3 else 's1')
        b.set(GX0, yy, 's4')
        b.set(GX1 - 1, yy, 's2')
    b.hline(GX0, 91, GX1 - GX0, 's0')
    b.rect((GX0 + GX1) // 2 - 3, 91, 6, 1, 'ink2')       # handle
    for x in (GX0 - 2, GX1 + 1):                         # guide rails
        b.vline(x, GY0, H - 3 - GY0, 's0')
    bollard(b, GX0 - 5, 112, 13)
    bollard(b, GX1 + 3, 112, 13)
    ground_line(b)
    b.footprint = {'x': 0, 'y': 16, 'w': W, 'h': 110}
    return b


# =============================================================== Northfield ===
def northfield():
    """Small-business insurer in a converted warehouse: saw-tooth gables, steel multi-pane windows under brick
    arches, a hoist beam and loft door, the loading dock turned entrance, and a row of little shop awnings."""
    W, H = 112, 148
    b = B(W, H)
    br = ('w2', 'w1', 'w1', 'w3')
    TOP = 34                       # lowest point of the saw-tooth front wall
    teeth = [(0, 38), (37, 75), (75, 112)]
    RISE = 16

    # ---- saw-tooth roof seen from above: each bay's sloped metal plane and the glazed north light
    for (x0, x1) in teeth:
        for xx in range(x0, x1):
            t = (xx - x0) / float(x1 - x0 - 1)
            top = int(round(TOP - RISE * t))             # wall coping line
            for yy in range(top - 9, top):
                c = 's2' if (xx - x0) % 4 else 's1'      # standing-seam metal
                if t > 0.8:
                    c = 'u3' if (yy + xx) % 5 else 'u4'  # glazing on the steep face
                b.set(xx, yy, c)
            b.set(xx, top - 9, 's3' if t <= 0.8 else 'u4')
        b.vline(x1 - 1, TOP - RISE - 9, RISE + 9, 's0')   # the drop at each tooth
        b.panes.append((x1 - 7, TOP - RISE - 8, 6, 4, 'win'))
    # ---- brick facade up to the saw-tooth coping
    for (x0, x1) in teeth:
        for xx in range(x0, x1):
            t = (xx - x0) / float(x1 - x0 - 1)
            top = int(round(TOP - RISE * t))
            b.vline(xx, top, H - top, br[0])
    bricks(b, 0, TOP - RISE, W, H - TOP + RISE, *br, seed=31)
    # cut the brick back to the saw-tooth outline, then the stone coping along it
    for (x0, x1) in teeth:
        for xx in range(x0, x1):
            t = (xx - x0) / float(x1 - x0 - 1)
            top = int(round(TOP - RISE * t))
            for yy in range(TOP - RISE, top):
                if b.cv.name(xx, yy) in br:
                    b.set(xx, yy, None)
            # restore roof pixels erased above (redraw the roof column)
            for yy in range(top - 9, top):
                c = 's2' if (xx - x0) % 4 else 's1'
                if t > 0.8:
                    c = 'u3' if (yy + xx) % 5 else 'u4'
                b.set(xx, yy, c)
            b.set(xx, top - 9, 's3' if t <= 0.8 else 'u4')
            b.set(xx, top, 'c3')
            b.set(xx, top + 1, 'c2')
            b.set(xx, top + 2, 'w1')
        b.vline(x1 - 1, TOP - RISE - 9, 9, 's0')
    # a shadow course under the coping, and round louvred vents in the outer gables
    for (x0, x1) in teeth:
        for xx in range(x0, x1):
            t = (xx - x0) / float(x1 - x0 - 1)
            top = int(round(TOP - RISE * t))
            if b.cv.name(xx, top + 3) in br:
                b.set(xx, top + 3, 'w1')
    for vx in (21, 95):
        b.ellipse(vx, 30, 4.5, 4.5, 'c2')
        b.ellipse(vx, 30, 3.5, 3.5, 'ink2')
        for yy in range(28, 33, 2):
            b.hline(vx - 3, yy, 6, 's1')
        b.set(vx - 3, 27, 'c3')
        b.set(vx - 4, 28, 'c3')
    # hoist beam and pulley at the top of the middle tooth
    b.rect(54, 22, 4, 3, 'w1')
    b.hline(54, 22, 4, 'w3')
    b.rect(52, 20, 8, 2, 'w0')
    b.hline(52, 20, 8, 'w2')
    b.set(56, 25, 'ink2')
    b.ellipse(56, 26.5, 1.5, 1.5, 's1')
    b.vline(56, 28, 10, 'ink2')
    b.set(55, 38, 'ink2')
    b.set(57, 38, 'ink2')
    b.hline(55, 39, 3, 's0')
    # the old loft door under the hoist, now glazed in its top half; timber leaves below with a Z brace
    b.rect(47, 41, 18, 22, 'w0')
    window(b, 48, 42, 16, 10, 'ink2', mull='grid', seed=3)
    for yy in range(52, 62):
        b.hline(48, yy, 16, 'w2' if (yy % 3) else 'w1')
    b.vline(48, 52, 10, 'w3')
    b.vline(56, 52, 10, 'w0')
    for i in range(8):                                   # Z braces on each leaf
        b.set(49 + i - (i > 6), 60 - i, 'w3')
        b.set(57 + i - (i > 6), 60 - i, 'w3')
    b.hline(48, 52, 16, 'w0')
    b.set(55, 57, 'ink2')
    b.set(57, 57, 'ink2')
    brick_arch(b, 47, 41, 18, 'c2', 'c1', rise=2)
    b.hline(46, 63, 20, 'ink2')
    for xx in range(46, 66, 3):
        b.vline(xx, 64, 3, 'ink2')
    b.hline(46, 66, 20, 's0')
    # big steel multi-pane windows on the upper floor, under brick arches
    for wx in (6, 79):
        window(b, wx, 42, 26, 24, 'ink2', mull='grid', sill='c3', sill_shadow='w1', seed=wx)
        brick_arch(b, wx, 42, 26, 'w3', 'w1', rise=3)
        # a hopper pane tilted open
        b.rect(wx + 13, 50, 3, 3, 'u3')
    # second row, slightly shorter
    for wx in (6, 79):
        window(b, wx, 74, 26, 18, 'ink2', mull='grid', sill='c3', sill_shadow='w1', seed=wx + 1)
        brick_arch(b, wx, 74, 26, 'w3', 'w1', rise=2)
    window(b, 46, 72, 20, 10, 'ink2', mull='grid', sill='c3', sill_shadow='w1')
    # iron tie-rod plates (stars) between floors
    for x in (3, 39, 72, 108):
        b.set(x, 69, 'ink2')
        b.set(x - 1, 69, 's0')
        b.set(x + 1, 69, 's0')
        b.set(x, 68, 's0')
        b.set(x, 70, 's0')
    # ---- ground floor
    b.rect(0, 100, W, 2, 'c2')                           # steel lintel beam across the ground floor
    b.hline(0, 100, W, 'c3')
    b.rect(0, 102, W, 3, 'ink2')
    b.hline(0, 102, W, 's1')
    for x in range(2, W, 6):
        b.set(x, 103, 's0')                              # rivets
    # sign plate above the old dock, on the beam's front
    sign_plate(b, 32, 86, 48, 12, 'g0', 'ink2', 'y2')
    # steel canopy hung on tie rods over the dock entrance
    b.rect(30, 106, 52, 3, 's1')
    b.hline(30, 106, 52, 's3')
    b.hline(30, 108, 52, 'ink2')
    for (rx0, rx1) in ((31, 27), (80, 84)):              # tie rods up to the wall
        for i in range(12):
            b.set(rx0 + (rx1 - rx0) * i // 11, 105 - i, 'ink2')
        b.set(rx1, 93, 's1')
    b.rect(31, 109, 50, 2, 'w1')                         # canopy shadow on the brick
    # old loading dock: wide steel-framed opening, glazed doors and sidelights inside it
    DX0, DX1 = 36, 76
    b.rect(DX0, 111, DX1 - DX0, H - 4 - 111, 'ink2')
    b.rect(DX0 + 1, 112, DX1 - DX0 - 2, H - 4 - 112, 's0')
    for wx in (DX0 + 2, DX1 - 10):                       # sidelights
        window(b, wx, 113, 8, 28, 'ink2', mull='h')
    glass_doors(b, 46, 113, 20, 29, 'ink2', ('u0', 'u1', 'u3', 'u4'))
    b.door = {'x': 56, 'y': H, 'w': 20, 'h': 30}
    # the dock platform and its steps (concrete, with a yellow safety edge and rubber bumpers)
    b.rect(DX0 - 6, H - 6, DX1 - DX0 + 12, 4, 's3')
    b.hline(DX0 - 6, H - 6, DX1 - DX0 + 12, 's4')
    b.hline(DX0 - 6, H - 3, DX1 - DX0 + 12, 's1')
    for xx in range(DX0 - 6, DX1 + 6, 4):
        b.hline(xx, H - 5, 2, 'y2')
    for x in (DX0 - 6, DX1 + 3):
        b.rect(x, H - 9, 3, 3, 'ink2')
    doorstep(b, 44, 24, 's5', 's4', lip=0)
    # little shopfronts: each ground window gets its own small striped awning, a nod to the shops insured
    shops = [(4, ('r2', 'white')), (18, ('g2', 'white')), (80, ('u2', 'white')), (94, ('y1', 'white'))]
    for wx, (c1, c2) in shops:
        window(b, wx, 117, 13, 20, 'ink2', mull='h', sill='c3', sill_shadow='w1', seed=wx)
        for xx in range(wx - 1, wx + 14):
            stripe = c1 if ((xx - wx + 1) // 2) % 2 == 0 else c2
            b.vline(xx, 110, 5, stripe)
            if (xx - wx) % 3 == 0:
                b.set(xx, 115, stripe)
        b.hline(wx - 1, 110, 15, 'ink2')
        b.hline(wx, 116, 13, 'w1')
    # tiny goods in the shop windows: a cake, scissors, a teapot, a flower pot
    b.rect(7, 131, 5, 3, 'k1')
    b.hline(7, 131, 5, 'white')
    b.set(9, 130, 'r3')
    b.map(21, 129, ["i.i", ".i.", "i.i"], {'i': 's4'})
    b.rect(83, 130, 5, 4, 'w3')
    b.set(88, 131, 'w3')
    b.rect(97, 131, 4, 3, 'w2')
    b.set(98, 130, 'g3')
    b.set(99, 129, 'k1')
    # gooseneck lamps over the shop windows
    # hanging baskets off the pilasters, a bench, a downpipe
    basket(b, 30, 84, seed=4, side=-1)
    basket(b, 82, 84, seed=5, side=1)
    downpipe(b, 109, 22, H - 3)
    ground_line(b)
    b.footprint = {'x': 0, 'y': 12, 'w': W, 'h': 132}
    return b


# ================================================================== Bayline ===
def bayline():
    """Old-line life insurer: a calm limestone tower of the 1920s, stepping back in three tiers. A clock in the
    top tier, a ziggurat crown and pennant, teal spandrels, a bronze revolving door, urns, the bay-and-lighthouse
    emblem over the door."""
    W, H = 112, 160
    b = B(W, H)
    ls = ('c0', 'c1', 'c2', 'c3', 'c4')                  # limestone ramp
    BR = ('w1', 'y0', 'y1', 'y2')                        # bronze
    TEAL = ('t0', 't1', 't2')
    CX = 56

    def tier(x0, x1, y0, y1, ledge, seed):
        """One tier: roof ledge seen from above (y0..y0+ledge), then the stone face."""
        w = x1 - x0
        b.rect(x0, y0, w, ledge, 's1')
        b.hline(x0, y0, w, ls[4])                       # back parapet
        b.hline(x0 + 1, y0 + 1, w - 2, 's0')
        for xx in range(x0 + 3, x1 - 2, 5):
            b.set(xx, y0 + 2, 's2')
        b.rect(x0, y0 + ledge - 2, w, 2, ls[3])         # front parapet
        b.hline(x0, y0 + ledge - 2, w, ls[4])
        ashlar(b, x0, y0 + ledge, w, y1 - y0 - ledge, ls[3], ls[2], ls[4], bh=5, bw=12, seed=seed)
        b.vline(x0, y0 + ledge, y1 - y0 - ledge, ls[4])
        b.vline(x1 - 1, y0, y1 - y0, ls[1])
        b.vline(x1 - 2, y0 + ledge, y1 - y0 - ledge, ls[2])
        shade(b, x0, y0 + ledge, w, 1)

    # ---- base tier (full width)
    tier(0, W, 96, H, 6, 51)
    # ---- middle tier
    MX0, MX1 = 14, 98
    tier(MX0, MX1, 42, 96, 5, 52)
    # ---- top tier with the clock
    TX0, TX1 = 34, 78
    tier(TX0, TX1, 14, 42, 4, 53)
    # setback shadows: each upper tier shades the ledge just right of it
    shade(b, MX1, 96, 4, 4)
    shade(b, TX1, 42, 4, 3)

    # ---- crown: stepped ziggurat, finial, flag
    for (x0, x1, y0, y1) in ((40, 72, 9, 14), (45, 67, 5, 9), (50, 62, 2, 5)):
        b.rect(x0, y0, x1 - x0, y1 - y0, ls[3])
        b.hline(x0, y0, x1 - x0, ls[4])
        b.vline(x1 - 1, y0, y1 - y0, ls[1])
        b.vline(x0, y0, y1 - y0, ls[4])
        for xx in range(x0 + 2, x1 - 1, 3):
            b.vline(xx, y0 + 1, y1 - y0 - 1, ls[2])
    b.rect(54, 0, 4, 2, BR[2])
    b.hline(54, 0, 4, BR[3])
    # flagpole + teal pennant off the crown's left
    b.vline(42, 0, 9, 'ink2')
    b.set(42, 0, BR[3])
    for i in range(7):
        b.vline(43 + i, 1 + i // 3, 4 - (i * 4) // 7, TEAL[1] if i < 4 else TEAL[2])
    b.set(43, 1, TEAL[2])

    # ---- the clock (bronze ring, cream face, roman ticks) on the top tier
    ccx, ccy = CX, 29.5
    b.ellipse(ccx, ccy, 10.5, 10.5, BR[0])
    b.ellipse(ccx - 0.5, ccy - 0.5, 9.5, 9.5, BR[2])
    b.ellipse(ccx, ccy, 8.5, 8.5, 'c4')
    b.ellipse(ccx + 1, ccy + 1, 7.5, 7.5, 'c4')
    for k in range(12):
        a = k * math.pi / 6
        r0 = 7.2 if k % 3 else 6.4
        for rr in (r0, 7.6):
            b.set(int(round(ccx - 0.5 + rr * math.sin(a))), int(round(ccy - 0.5 - rr * math.cos(a))), 'ink2')
    for i in range(0, 6):
        b.set(int(ccx - 0.5) + int(round(i * 0.9)), int(ccy - 0.5) - int(round(i * 0.5)), 'ink2')
    for i in range(0, 5):
        b.set(int(ccx - 0.5) - int(round(i * 0.8)), int(ccy - 0.5) - int(round(i * 0.6)), 'ink2')
    b.set(int(ccx - 0.5), int(ccy - 0.5), 'r1')
    # the face glows at night in four quiet segments around the hands
    for yy in range(int(ccy) - 8, int(ccy) + 9):          # backlit face: every run of cream glows at night
        xx = int(ccx) - 9
        while xx < int(ccx) + 9:
            if b.cv.name(xx, yy) == 'c4':
                x0 = xx
                while b.cv.name(xx, yy) == 'c4':
                    xx += 1
                b.panes.append((x0, yy, xx - x0, 1, 'roof'))
            xx += 1
    # deco fins either side of the clock
    for fx in (TX0 + 3, TX1 - 6):
        b.rect(fx, 20, 3, 20, ls[4] if fx < CX else ls[2])
        b.vline(fx + 2, 20, 20, ls[1])
        b.rect(fx, 18, 3, 2, BR[2])

    # ---- middle tier: piers and recessed window strips with teal deco spandrels
    strips = [CX - 34, CX - 19, CX - 4, CX + 11, CX + 26]
    for i, sx in enumerate(strips):
        x = sx - 4 + 4
        b.rect(x - 1, 50, 10, 44, ls[1])                 # recess
        b.vline(x - 1, 50, 44, ls[0])
        b.hline(x - 1, 50, 10, ls[0])
        for fl, wy in enumerate((52, 63, 74, 85)):
            window(b, x, wy, 8, 8, BR[0], ('u0', 'u1', 'u3', 'u4'), mull='v', seed=i * 7 + fl)
            # spandrel under each window: teal panel with a chevron
            sy = wy + 8
            b.rect(x, sy, 8, 3, TEAL[0])
            b.set(x + 3, sy + 1, TEAL[2])
            b.set(x + 4, sy + 1, TEAL[2])
            b.set(x + 2, sy + 2, TEAL[1])
            b.set(x + 5, sy + 2, TEAL[1])
        # pier caps rising above the parapet as fins (silhouette rhythm)
    for px in [s - 6 for s in strips] + [strips[-1] + 9]:
        if MX0 < px < MX1 - 3:
            b.rect(px, 42, 4, 4, ls[3])
            b.vline(px, 42, 4, ls[4])
            b.vline(px + 3, 42, 4, ls[1])
            b.set(px + 1, 41, ls[4])
            b.set(px + 2, 41, ls[3])
            b.set(px + 1, 40, ls[3])

    # ---- base tier: frieze, sign, emblem, revolving door, side windows, urns, lamps
    # deco zigzag frieze under the base parapet
    for xx in range(0, W):
        y = 103 + (abs((xx % 6) - 3) > 1)
        b.set(xx, y, TEAL[1])
        b.set(xx, 102, ls[2])
    b.hline(0, 105, W, ls[1])
    sign_plate(b, 32, 106, 48, 12, 'ink2', BR[0], BR[3])
    # arched portal: stepped limestone surround, a bronze lunette with the emblem, the revolving door below
    acx, acy, R = CX, 133, 14
    for yy in range(acy - R - 1, H - 3):
        for xx in range(acx - R - 1, acx + R + 1):
            dx, dy = xx + 0.5 - acx, yy + 0.5 - acy
            d = math.hypot(dx, max(0, -dy) if yy < acy else 0) if yy < acy else abs(dx)
            if d <= R + 0.5:
                c = ls[4] if d > R - 1.5 else (ls[2] if d > R - 3 else None)
                if c:
                    b.set(xx, yy, c if dx < 6 else (ls[3] if c == ls[4] else ls[1]))
    for yy in range(acy - R + 2, acy):                    # bronze ring and the lunette
        for xx in range(acx - R + 2, acx + R - 2):
            dx, dy = xx + 0.5 - acx, yy + 0.5 - acy
            d = math.hypot(dx, dy)
            if d <= R - 3.5:
                b.set(xx, yy, BR[0] if d > R - 4.5 else 'u1')
    ex, ey = acx, acy
    for xx in range(acx - 9, acx + 10):                   # waves of the bay
        if b.cv.name(xx, ey - 2) == 'u1':
            b.set(xx, ey - 2 + (xx % 4 == 0), 'u3')
        if b.cv.name(xx, ey - 1) == 'u1':
            b.set(xx, ey - 1, 'u2')
    b.rect(ex - 7, ey - 4, 6, 2, 'g1')                    # headland
    b.hline(ex - 7, ey - 4, 6, 'g2')
    b.vline(ex - 5, ey - 10, 6, 'white')                  # the lighthouse
    b.vline(ex - 4, ey - 10, 6, 's4')
    b.hline(ex - 5, ey - 7, 2, 'r2')
    b.hline(ex - 6, ey - 11, 4, BR[0])
    b.hline(ex - 5, ey - 12, 2, 'y3')
    for i in range(1, 9):                                 # its beam across the bay
        b.set(ex - 3 + i, ey - 12 + i // 3, 'y2' if i < 5 else 'y3')
    b.panes.append((ex - 5, ey - 12, 2, 1, 'roof'))
    # bronze revolving door: drum canopy, dark glass, three wings, push bar
    DX0, DW, DY = CX - 11, 22, 135
    b.rect(DX0 - 1, DY - 3, DW + 2, 3, BR[2])             # drum canopy band (curved front)
    b.hline(DX0 - 1, DY - 3, DW + 2, BR[3])
    for xx in range(DX0 + 1, DX0 + DW, 3):
        b.set(xx, DY - 2, BR[1])
    b.hline(DX0 - 1, DY - 1, DW + 2, BR[0])
    window(b, DX0, DY, DW, H - 3 - DY, BR[1], ('ink2', 'u0', 'u2', 'u3'), mull='none', kind='door')
    entrance(b, DX0, DY, DW, H - 3 - DY)
    b.vline(CX - 1, DY + 1, H - 4 - DY, BR[2])            # central post
    b.vline(CX, DY + 1, H - 4 - DY, BR[0])
    for i in range(9):                                    # the two wings that face us, turning
        b.set(CX - 2 - i, DY + 4 + i, BR[3])
        b.set(CX - 2 - i, DY + 5 + i, BR[1])
        b.set(CX + 1 + i, DY + 12 - i, BR[2])
    b.hline(DX0 + 1, DY + 11, 7, BR[3])                   # push bars
    b.hline(CX + 2, DY + 11, 8, BR[2])
    b.door = {'x': CX, 'y': H, 'w': DW, 'h': H - DY}
    # a broad shallow step
    b.rect(DX0 - 8, H - 3, DW + 16, 2, ls[3])
    b.hline(DX0 - 8, H - 3, DW + 16, ls[4])
    # fluted corner pilasters
    for px in (0, 107):
        b.rect(px, 106, 5, H - 107, ls[3])
        b.vline(px, 106, H - 107, ls[4])
        b.vline(px + 2, 108, H - 110, ls[2])
        b.vline(px + 4, 106, H - 107, ls[1])
        b.rect(px, 104, 5, 2, BR[2])
    # tall bronze-framed windows either side
    for wx in (8, 88):
        window(b, wx, 110, 16, 32, BR[0], ('u0', 'u1', 'u3', 'u4'), mull='cross', sill=ls[4], sill_shadow=ls[1],
               seed=wx)
        b.rect(wx, 108, 16, 2, BR[2])
        b.hline(wx, 108, 16, BR[3])
        for xx in range(wx + 2, wx + 15, 2):             # bronze deco grille across the lower lights
            b.vline(xx, 132, 9, BR[1])
        b.hline(wx + 1, 132, 14, BR[2])
        b.hline(wx + 1, 136, 14, BR[1])
        b.panes = [p for p in b.panes if not (p[0] >= wx and p[0] < wx + 16 and p[1] >= 126)]
        b.panes.append((wx + 1, 126, 14, 5, 'win'))
        b.rect(wx + 1, 143, 14, 4, TEAL[0])              # teal spandrel below
        for xx in range(wx + 2, wx + 15, 3):
            b.set(xx, 145, TEAL[2])
    # bronze lanterns on the piers
    for lx in (35, 75):
        b.hline(lx - 1, 121, 5, BR[0])
        b.rect(lx, 122, 3, 5, 'y2')
        b.set(lx, 122, 'y3')
        b.hline(lx - 1, 127, 5, BR[0])
        b.set(lx + 1, 128, BR[0])
        b.set(lx + 1, 120, BR[2])
        b.panes.append((lx, 122, 3, 5, 'roof'))
    # stone urns on plinths with clipped box balls
    for ux in (29, 76):
        b.rect(ux, H - 11, 7, 9, 's2')                   # granite plinth
        b.vline(ux, H - 11, 9, 's4')
        b.vline(ux + 6, H - 11, 9, 's0')
        b.hline(ux - 1, H - 11, 9, 's4')
        b.hline(ux - 1, H - 3, 9, 's1')
        b.hline(ux + 1, H - 7, 5, 's1')
        b.rect(ux + 2, H - 14, 3, 3, 's2')               # foot
        b.set(ux + 2, H - 14, 's4')
        b.ellipse(ux + 3.5, H - 17.5, 4.2, 3.2, 's1')    # bowl, lit from the upper left
        b.ellipse(ux + 3, H - 18, 3.4, 2.6, 's3')
        b.ellipse(ux + 2, H - 19, 1.6, 1.2, 's4')
        b.hline(ux - 1, H - 21, 9, 's4')                 # lip
        b.hline(ux - 1, H - 20, 9, 's2')
        blob(b.cv, [(ux + 3.5, H - 25, 4.2)], ['g0', 'g1', 'g2', 'g3'], cuts=(-0.3, 0.1, 0.5), wl=0.9)
        b.set(ux + 3, H - 28, 'g4')
    ground_line(b)
    b.footprint = {'x': 0, 'y': 30, 'w': W, 'h': 126}
    return b


COMPANY_STYLES = [('co_meridian', meridian), ('co_graniteridge', graniteridge), ('co_northfield', northfield),
                  ('co_bayline', bayline)]
