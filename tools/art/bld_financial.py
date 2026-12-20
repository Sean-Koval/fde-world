"""Financial District: one building per business (docs/BUILDINGS_PLAN.md).

Same 3/4 view as every city sprite (roof seen from above at the top, facade facing the camera below), one light from
the upper left, palette colours only. Each function returns a buildings.B with door, opening, footprint, sign and
window panes recorded for the night overlay.

  co_larchmont   Larchmont Community Credit Union: low brick branch, hipped slate roof, clock gable, arched window
  co_harborview  Harborview Bank: marble temple with a copper dome on a drum, fluted columns, bronze doors
  co_pellham     Pellham Wealth Partners: dark green townhouse, slate mansard with copper dormers, black railings
  co_tessellate  Tessellate Industrial: curtain-wall tower with triangle glazing, podium with a loading door, crane
"""
import math

from pix import hash2, blob
from buildings import (B, window, ashlar, bricks, ribs, door_double, glass_doors, sign_plate, flat_roof, vent,
                       cornice, doorstep, ground_line)

# ------------------------------------------------------------------ helpers ---
FONT = {
    '0': ['111', '101', '101', '101', '111'], '1': ['010', '110', '010', '010', '111'],
    '2': ['111', '001', '111', '100', '111'], '3': ['111', '001', '011', '001', '111'],
    '4': ['101', '101', '111', '001', '001'], '5': ['111', '100', '111', '001', '111'],
    '6': ['111', '100', '111', '101', '111'], '7': ['111', '001', '010', '010', '010'],
    '8': ['111', '101', '111', '101', '111'], '9': ['111', '101', '111', '001', '111'],
    'A': ['010', '101', '111', '101', '101'], 'E': ['111', '100', '110', '100', '111'],
    'M': ['101', '111', '111', '101', '101'], 'S': ['011', '100', '010', '001', '110'],
    'T': ['111', '010', '010', '010', '010'], ' ': ['000'] * 5,
}


def text(b, x, y, s, c):
    """3x5 pixel text, 1px tracking. Returns the width drawn."""
    for i, ch in enumerate(s):
        for j, row in enumerate(FONT[ch]):
            for k, bit in enumerate(row):
                if bit == '1':
                    b.set(x + i * 4 + k, y + j, c)
    return len(s) * 4 - 1


def line(b, x0, y0, x1, y1, c):
    dx, dy = abs(x1 - x0), -abs(y1 - y0)
    sx, sy = (1 if x0 < x1 else -1), (1 if y0 < y1 else -1)
    err = dx + dy
    while True:
        b.set(x0, y0, c)
        if x0 == x1 and y0 == y1:
            return
        e2 = 2 * err
        if e2 >= dy:
            err += dy
            x0 += sx
        if e2 <= dx:
            err += dx
            y0 += sy


def arch_top(cx, rx, spring, rise):
    """Half-width of a segmental (elliptic) arch at row y, or None above it."""
    def hw(y):
        if y >= spring:
            return rx
        t = (spring - y) / float(rise)
        if t > 1:
            return None
        return rx * math.sqrt(max(0.0, 1 - t * t))
    return hw


def fill_arch(b, cx, rx, spring, rise, bottom, c):
    hw = arch_top(cx, rx, spring, rise)
    for y in range(int(math.floor(spring - rise)), bottom):
        h = hw(y + 0.5)
        if h is None:
            continue
        x0, x1 = int(round(cx - h)), int(round(cx + h))
        if x1 > x0:
            b.hline(x0, y, x1 - x0, c)


def in_arch(cx, rx, spring, rise):
    hw = arch_top(cx, rx, spring, rise)

    def f(x, y):
        h = hw(y + 0.5)
        return h is not None and cx - h <= x + 0.5 <= cx + h
    return f


def gear(b, cx, cy, r, teeth, body, hi, lo, hole):
    """Toothed wheel lit from the upper left."""
    for y in range(int(cy - r - 2), int(cy + r + 3)):
        for x in range(int(cx - r - 2), int(cx + r + 3)):
            dx, dy = x + 0.5 - cx, y + 0.5 - cy
            d = math.hypot(dx, dy)
            a = math.atan2(dy, dx)
            tooth = (math.cos(a * teeth) > 0.2)
            rr = r + (1.2 if tooth else 0)
            if d > rr:
                continue
            c = body
            if d > rr - 1.1:
                c = hi if (dx + dy) < 0 else lo
            if d < r * 0.42:
                c = hole if d < r * 0.3 else (lo if (dx + dy) < 0 else hi)
            b.set(x, y, c)


def coin(b, cx, cy, r, rim='y0', face='y1', hi='y2', glint='y3'):
    """Gilded disc: dark rim, face, a lit crescent upper left and a glint."""
    b.ellipse(cx, cy, r, r, rim)
    b.ellipse(cx, cy, r - 1, r - 1, face)
    for y in range(int(cy - r), int(cy + r) + 1):
        for x in range(int(cx - r), int(cx + r) + 1):
            dx, dy = x + 0.5 - cx, y + 0.5 - cy
            d = math.hypot(dx, dy)
            if r - 2.2 < d < r - 1 and dx + dy < -0.5:
                b.set(x, y, hi)
    b.set(int(cx - r * 0.45), int(cy - r * 0.5), glint)


def barrel_planter(b, x, y, w, seed=0, flowers=('k1', 'y2', 'white')):
    h = 7
    b.rect(x, y, w, h, 'w2')
    b.vline(x, y, h, 'w3')
    b.vline(x + w - 1, y, h, 'w1')
    for xx in range(x + 2, x + w - 1, 2):
        b.vline(xx, y + 1, h - 2, 'w1' if xx % 4 == 0 else 'w2')
    b.hline(x, y + 1, w, 's1')
    b.hline(x, y + 5, w, 's1')
    b.hline(x, y, w, 'w3')
    n = max(2, w // 3)
    circles = [(x + 1.5 + i * (w - 2) / float(n - 1), y - 1.5 - (i % 2), 2.6) for i in range(n)]
    blob(b.cv, circles, ['g1', 'g2', 'g3', 'g4'], cuts=(-0.3, 0.1, 0.5), wl=0.9)
    for i in range(n + 1):
        fx = x + 1 + int(hash2(i, seed, 3) * (w - 2))
        fy = y - 4 + int(hash2(i, seed, 4) * 3)
        b.set(fx, fy, flowers[i % len(flowers)])


def wall_lantern(b, x, y, kind='door'):
    """Small iron lantern, 5 wide x 8 tall, top-left at x, y. Its glass is a night pane."""
    b.set(x + 2, y, 'ink')
    b.hline(x, y + 1, 5, 'ink')
    b.rect(x + 1, y + 2, 3, 4, 'y3')
    b.vline(x + 1, y + 2, 4, 'y2')
    b.set(x + 3, y + 2, 'white')
    b.vline(x, y + 2, 4, 'ink2')
    b.vline(x + 4, y + 2, 4, 'ink2')
    b.hline(x, y + 6, 5, 'ink')
    b.set(x + 2, y + 7, 'ink')
    b.panes.append((x + 1, y + 2, 3, 4, kind))


# ================================================================ Larchmont ===
def larchmont():
    """Friendly neighbourhood branch: low, warm brick, hipped slate roof with a clock gable and weathervane."""
    W, H = 128, 124
    b = B(W, H)
    RT, RIDGE, EAVE = 14, 23, 42
    rx0, rx1 = 30, 97
    # --- hipped slate roof seen from above: back slope, two hips, front slope
    for y in range(RT, EAVE + 1):
        if y <= RIDGE:
            t = (y - RT) / float(RIDGE - RT)
        else:
            t = (EAVE - y) / float(EAVE - RIDGE)
        lx = t * rx0
        rxp = (W - 1) - t * (W - 1 - rx1)
        for x in range(W):
            if x < lx:
                reg = 'L'
            elif x > rxp:
                reg = 'R'
            else:
                reg = 'B' if y < RIDGE else 'F'
            base, ln = {'L': ('s3', 's2'), 'B': ('s2', 's3'), 'F': ('s2', 's1'), 'R': ('s1', 's0')}[reg]
            k = (y - RT) % 3
            c = base
            if k == 0:
                c = ln
            elif k == 1 and (x + 3 * (((y - RT) // 3) % 2)) % 6 == 0:
                c = ln
            elif hash2(x, y, 41) < 0.025:
                c = ln
            b.set(x, y, c)
    # ridge and hip caps
    b.hline(rx0, RIDGE, rx1 - rx0 + 1, 's5')
    b.hline(rx0, RIDGE + 1, rx1 - rx0 + 1, 's1')
    for i in range(0, rx0 + 1):
        ya = RT + (RIDGE - RT) * i / float(rx0)
        yb = EAVE - (EAVE - RIDGE) * i / float(rx0)
        b.set(i, int(ya), 's5')
        b.set(i, int(yb), 's4')
        b.set(W - 1 - i, int(ya), 's3')
        b.set(W - 1 - i, int(yb), 's2')
    b.hline(0, RT, W, 's4')
    # chimney on the back slope (casts a shadow to the right)
    b.rect(108, 12, 3, 9, 's0')
    b.rect(100, 5, 8, 15, 'w2')
    for yy in range(7, 20, 3):
        b.hline(100, yy, 8, 'w1')
    b.vline(100, 5, 15, 'w3')
    b.vline(107, 5, 15, 'w1')
    b.rect(99, 3, 10, 3, 'c3')
    b.hline(99, 3, 10, 'c4')
    b.hline(99, 5, 10, 'c1')
    b.rect(101, 0, 3, 3, 'w3')
    b.set(101, 0, 'w4')
    b.rect(104, 1, 3, 2, 'w2')
    # --- clock gable on the front slope
    GX0, GX1, PEAK, BASE = 47, 81, 4, 21
    for x in range(GX1 + 1, GX1 + 4):                # gable's shadow on the roof
        for y in range(BASE - 2, EAVE):
            b.set(x, y, 's0' if x == GX1 + 1 else 's1')
    for y in range(PEAK, EAVE + 1):
        hw = min((GX1 - GX0) / 2.0, (y - PEAK) * 1.05)
        x0, x1 = int(round(64 - hw)), int(round(64 + hw))
        b.hline(x0, y, x1 - x0 + 1, 'w3')
    bricks(b, GX0 + 3, BASE + 1, GX1 - GX0 - 5, EAVE - BASE - 1, 'w3', 'w2', 'w1', 'w4', seed=9)
    for y in range(PEAK, BASE + 3):                   # raking coping, lit left
        hw = min((GX1 - GX0) / 2.0, (y - PEAK) * 1.05)
        x0, x1 = int(round(64 - hw)), int(round(64 + hw))
        b.hline(x0, y, 3, 'c4')
        b.set(x0 + 2, y, 'c2')
        b.hline(x1 - 2, y, 3, 'c3')
        b.set(x1, y, 'c1')
    b.vline(GX0, BASE, EAVE - BASE + 1, 'c4')
    b.vline(GX0 + 1, BASE, EAVE - BASE + 1, 'c3')
    b.vline(GX1, BASE, EAVE - BASE + 1, 'c1')
    b.vline(GX1 - 1, BASE, EAVE - BASE + 1, 'c2')
    # clock in a stone roundel
    b.ellipse(64, 24, 8.5, 8.5, 'c3')
    b.ellipse(64, 24, 7.5, 7.5, 'y0')
    b.ellipse(64, 24, 6.5, 6.5, 'c4')
    b.ellipse(64.6, 24.6, 6.2, 6.2, 'c4')
    for (dx, dy) in ((0, -5), (5, 0), (0, 5), (-5, 0)):
        b.set(63 + dx + (1 if dx < 0 else 0), 23 + dy + (1 if dy < 0 else 0), 'ink2')
    line(b, 63, 23, 66, 20, 'ink')                    # minute hand
    line(b, 63, 23, 60, 21, 'ink2')                   # hour hand
    b.set(63, 23, 'y0')
    b.set(60, 20, 'white')
    for y in range(int(24 - 8), int(24 + 9)):         # bezel glint upper left
        for x in range(56, 72):
            d = math.hypot(x + 0.5 - 64, y + 0.5 - 24)
            if 7 < d < 8 and (x - 64) + (y - 24) < -4:
                b.set(x, y, 'y2')
    # datestone
    b.rect(55, 34, 19, 7, 'c3')
    b.hline(55, 34, 19, 'c4')
    b.hline(55, 40, 19, 'c1')
    text(b, 57, 35, '1952', 'w1')
    # weathervane
    b.vline(64, 0, 4, 'ink2')
    b.hline(60, 1, 8, 'ink2')
    b.set(67, 0, 'ink2')
    b.set(67, 2, 'ink2')
    b.set(60, 0, 'ink2')
    b.set(59, 1, 'ink2')
    b.set(64, 3, 'y1')
    # --- eaves and cornice
    FX0, FX1 = 3, 125
    b.rect(FX0, EAVE + 1, FX1 - FX0, 8, 'w1')
    cornice(b, 5, EAVE + 1, 118, 'c1', 'c3', 'c4')
    # --- facade
    bricks(b, FX0, 49, FX1 - FX0, 63, 'w3', 'w2', 'w1', 'w4', seed=1)
    b.hline(FX0, 49, FX1 - FX0, 'w1')                 # shadow under the cornice
    for k, yy in enumerate(range(50, 112, 6)):        # stone quoins
        for side in (0, 1):
            w = 7 if (k + side) % 2 == 0 else 4
            x = FX0 if side == 0 else FX1 - w
            b.rect(x, yy, w, 5, 'c3')
            b.hline(x, yy, w, 'c4')
            b.hline(x, yy + 4, w, 'c1')
            b.vline(x + w - 1, yy, 5, 'c2' if side == 0 else 'c1')
            if side == 0:
                b.vline(x, yy, 5, 'c4')
    # upper half-storey: four sash windows, sign between them
    curt = [('c4', 'c3'), None, ('g3', 'g2'), ('c4', 'c3')]
    for i, wx in enumerate((13, 26, 91, 104)):
        window(b, wx, 52, 10, 11, 'c4', mull='cross', sill='c4', sill_shadow='w1', lintel=('c2', 'c4'),
               curtain=curt[i])
    sign_plate(b, 38, 51, 52, 13, 'g1', 'g0', 'g3')
    for lx in (41, 85):                               # gooseneck sign lamps
        b.vline(lx, 48, 2, 'ink2')
        b.hline(lx - 1, 49, 3, 'g0')
        b.set(lx, 50, 'y3')
        b.panes.append((lx, 50, 1, 1, 'door'))
    # string course
    b.rect(FX0, 66, FX1 - FX0, 3, 'c3')
    b.hline(FX0, 66, FX1 - FX0, 'c4')
    b.hline(FX0, 68, FX1 - FX0, 'c1')
    b.hline(FX0, 69, FX1 - FX0, 'w1')
    # plinth
    ashlar(b, FX0, 111, FX1 - FX0, 12, 'c2', 'c1', 'c3', bh=4, bw=12, seed=2)
    b.hline(FX0, 111, FX1 - FX0, 'c4')
    # --- big arched front window with the teller line inside
    CX, RXO, RX, SPRING, RISE = 29, 22.5, 19.5, 84, 11
    fill_arch(b, CX, RXO, SPRING, RISE + 3, 110, 'c3')        # stone surround
    for ang in range(15, 180, 15):                              # voussoir joints
        a = math.radians(ang)
        for rr in (20.0, 21.0, 22.0):
            x = CX - rr * math.cos(a) * (RXO / 22.5)
            y = SPRING - rr * math.sin(a) * ((RISE + 3) / 22.0)
            b.set(int(x), int(y), 'c1')
    for yy in range(SPRING, 110, 5):                            # jamb joints
        b.hline(int(CX - RXO), yy, 3, 'c1')
        b.hline(int(CX + RX) + 1, yy, 3, 'c1')
    inside = in_arch(CX, RX, SPRING, RISE)
    top = SPRING - RISE
    for y in range(top, 108):                                    # interior
        for x in range(int(CX - RX), int(CX + RX) + 1):
            if not inside(x, y):
                continue
            if y < SPRING:
                c = 'u0' if y < top + 2 or x < CX - RX + 2 else ('u3' if 4 < (x - y) % 13 < 7 else 'u1')
            elif y < 88:
                c = 'w1' if y < 86 else 'c2'
            elif y < 97:
                c = 'c3'
            elif y == 97:
                c = 'w4'
            elif y < 104:
                c = 'w2'
            else:
                c = 'w1'
            b.set(x, y, c)
    for x in range(int(CX - RX) + 2, int(CX + RX), 6):          # counter panels
        b.vline(x, 98, 6, 'w1')
    b.hline(int(CX - RX) + 1, 100, int(2 * RX) - 1, 'g2')       # green stripe on the counter
    b.rect(12, 89, 9, 3, 'g2')                                  # members banner
    b.hline(13, 90, 7, 'g4')
    for i, (hx, skin, shirt, hair) in enumerate(((16, 'c3', 'u2', 'w0'), (29, 'w4', 'g3', 'ink2'),
                                                  (41, 'c2', 'k0', 'w1'))):
        b.vline(hx - 6, 86, 3, 'ink2')                         # pendant lamp
        b.hline(hx - 7, 89, 3, 'g1')
        b.set(hx - 6, 90, 'y3')
        b.hline(hx, 90, 3, hair)                               # teller
        b.rect(hx, 91, 3, 2, skin)
        b.rect(hx - 1, 93, 5, 4, shirt)
        b.set(hx + 3, 94, skin)
        b.rect(hx + 5, 94, 3, 3, 'ink2')                        # monitor back
        b.vline(hx + 9, 89, 8, 's4')                            # glass divider
    b.rect(32, 94, 3, 3, 'ink2')                                # member at the counter, back view
    b.rect(31, 97, 5, 9, 'r1')
    b.vline(31, 97, 9, 'r2')
    b.rect(32, 106, 1, 2, 'ink2')
    b.rect(34, 106, 1, 2, 'ink2')
    # mullions, transom and fan bars in cream
    b.hline(int(CX - RX), SPRING, int(2 * RX) + 1, 'c4')
    for mx in (22, 36):
        b.vline(mx, SPRING, 108 - SPRING, 'c4')
    for ang in (45, 90, 135):
        a = math.radians(ang)
        for rr in range(0, 20):
            x = CX - rr * math.cos(a)
            y = SPRING - rr * math.sin(a) * (RISE / 19.5)
            if inside(int(x), int(y)):
                b.set(int(round(x)), int(round(y)), 'c4')
    for gx in (12, 25, 39):                                     # reflections on the glass
        for i in range(4):
            b.set(gx + i, 101 - i * 2, 'u4')
            b.set(gx + i, 100 - i * 2, 'u4')
        b.set(gx + 7, 87, 'white')
    b.set(20, 78, 'u4')
    b.set(21, 77, 'u4')
    b.rect(int(CX - RXO), 108, int(2 * RXO) + 1, 2, 'c4')       # sill
    b.hline(int(CX - RXO) + 1, 110, int(2 * RXO), 'c1')
    b.rect(26, 70, 6, 6, 'c4')                                   # keystone
    b.vline(31, 70, 6, 'c2')
    b.hline(26, 75, 6, 'c1')
    for p in ((10, 85, 12, 23), (23, 85, 13, 23), (37, 85, 12, 23), (17, 76, 25, 8)):
        b.panes.append(p + ('win',))
    # --- entrance: stone architrave, green door with glass, awning
    b.rect(52, 76, 24, 42, 'c3')
    b.vline(52, 76, 42, 'c4')
    b.vline(75, 76, 42, 'c1')
    door_double(b, 55, 84, 18, 34, 'g2', 'g0', 'g3', knob='y2', glass=('u1', 'u3'), transom=5)
    b.rect(53, 118, 22, 3, 'c3')
    b.hline(53, 118, 22, 'c4')
    doorstep(b, 55, 18, 'c4', 'c2', lip=4)
    for xx in range(50, 79):                                      # awning
        stripe = 'g2' if ((xx - 50) // 3) % 2 == 0 else 'g3'
        b.vline(xx, 70, 5, stripe)
        b.set(xx, 70, 'g4' if stripe == 'g3' else 'g3')
        b.vline(xx, 75, 2, 'g1')
        if (xx - 50) % 4 in (1, 2):
            b.set(xx, 77, 'g1')
    b.hline(50, 75, 29, 'g0')
    b.hline(51, 78, 27, 'c1')                                     # shadow under the awning
    b.hline(51, 79, 27, 'c2')
    # community notice board
    b.rect(79, 80, 16, 2, 'w1')
    b.hline(80, 79, 14, 'w2')
    b.rect(80, 82, 14, 20, 'w1')
    b.rect(81, 83, 12, 18, 'w3')
    for i in range(10):
        b.set(81 + int(hash2(i, 1, 7) * 12), 83 + int(hash2(i, 2, 7) * 18), 'w4')
    for (px, py, pw, ph, pc, pin) in ((82, 84, 4, 5, 'white', 'r2'), (87, 85, 5, 4, 'y3', 'u2'),
                                      (83, 91, 5, 4, 'k1', 'g1'), (89, 90, 3, 5, 'u4', 'r2'),
                                      (82, 96, 4, 4, 'g4', 'u1'), (87, 96, 5, 4, 'white', 'y0')):
        b.rect(px, py, pw, ph, pc)
        b.hline(px, py + ph, pw, 'w2')
        b.set(px + pw // 2, py, pin)
        if pw >= 4 and ph >= 4:
            b.hline(px + 1, py + 2, pw - 2, 's3')
    b.vline(93, 83, 19, 'w0')
    # downpipe down the right corner
    b.rect(121, 46, 4, 3, 's1')
    b.hline(121, 46, 4, 's2')
    b.vline(122, 49, 72, 's2')
    b.vline(123, 49, 72, 's1')
    for yy in range(56, 120, 12):
        b.hline(121, yy, 4, 's0')
    b.rect(122, 118, 3, 2, 's1')
    # ATM in a stone surround with a little green hood
    b.rect(100, 78, 22, 33, 'c3')
    b.hline(100, 78, 22, 'c4')
    b.vline(100, 78, 33, 'c4')
    b.vline(121, 78, 33, 'c1')
    b.rect(99, 76, 24, 2, 'g1')
    b.hline(99, 76, 24, 'g3')
    b.hline(100, 78, 22, 'c1')
    b.rect(102, 80, 18, 7, 'g0')
    b.hline(102, 80, 18, 'g1')
    text(b, 105, 81, 'ATM', 'y3')
    b.rect(102, 87, 18, 22, 'ink2')
    b.rect(104, 88, 14, 10, 's0')
    b.rect(105, 89, 12, 8, 't3')
    b.hline(105, 89, 12, 'u4')
    b.hline(106, 91, 7, 't1')
    b.hline(106, 93, 9, 't1')
    b.hline(106, 95, 5, 't1')
    b.set(115, 95, 'white')
    b.panes.append((105, 89, 12, 8, 'door'))
    for kx in range(105, 110, 2):
        for ky in range(100, 105, 2):
            b.set(kx, ky, 's3')
    b.set(111, 100, 'r2')
    b.set(111, 102, 'y2')
    b.set(111, 104, 'g3')
    b.hline(113, 100, 4, 'y2')
    b.hline(113, 101, 4, 'ink')
    b.hline(113, 104, 4, 's3')
    b.hline(105, 106, 12, 's1')
    b.hline(105, 107, 12, 'ink')
    # --- life at the street edge: bench, barrel planters
    b.rect(10, 107, 30, 2, 'w3')                                  # bench back slats
    b.hline(10, 107, 30, 'w4')
    b.rect(10, 110, 30, 2, 'w3')
    b.hline(10, 111, 30, 'w2')
    b.rect(9, 114, 32, 2, 'w4')                                   # seat
    b.hline(9, 115, 32, 'w2')
    for lx in (10, 38):
        b.vline(lx, 106, 15, 'ink2')
        b.vline(lx + 1, 106, 15, 'ink')
        b.set(lx - 1, 120, 'ink')
        b.set(lx + 2, 120, 'ink')
    barrel_planter(b, 43, 114, 8, seed=1)
    barrel_planter(b, 77, 114, 8, seed=2, flowers=('y2', 'k0', 'white'))
    ground_line(b)
    b.door = {'x': 64, 'y': H, 'w': 18, 'h': 34}
    b.footprint = {'x': 0, 'y': 12, 'w': W, 'h': 106}
    return b


# =============================================================== Harborview ===
def harborview():
    """Classic regional bank: marble temple front, copper dome on a drum, gilded date band, bronze doors."""
    W, H = 128, 144
    b = B(W, H)
    CX = 64
    # --- main roof seen from above, with balustraded parapet
    flat_roof(b, 2, 38, W - 4, 16, ('s1', 's2', 's3'), 'c3', 'c4', 'c1', seed=4)
    vent(b, 26, 42)
    vent(b, 98, 42)
    for fx, sgn in ((9, 1), (118, 1)):                           # flagpoles on the wing roofs
        b.rect(fx - 1, 44, 3, 2, 's1')
        b.vline(fx, 20, 24, 's1')
        b.set(fx, 19, 'y2')
        b.rect(fx + 1, 21, 8, 6, 'u1')
        b.hline(fx + 1, 21, 8, 'u2')
        b.hline(fx + 1, 24, 8, 'white')
        b.set(fx + 8, 22, 'u0')
        b.set(fx + 8, 26, None)
        b.set(fx + 7, 26, 'u0')
    # --- drum
    for x in range(42, 87):
        t = (x - 42) / 44.0
        c = 'c4' if t < 0.18 else 'c3' if t < 0.62 else 'c2' if t < 0.86 else 'c1'
        b.vline(x, 30, 17, c)
    for k, x in enumerate(range(44, 86, 6)):
        t = (x - 42) / 44.0
        b.vline(x, 32, 14, 'c4' if t < 0.6 else 'c3')
        b.vline(x + 1, 32, 14, 'c2' if t < 0.6 else 'c1')
        if x + 5 < 86:
            b.rect(x + 2, 35, 3, 7, 'u0')
            b.rect(x + 3, 36, 2, 6, 'u1')
            b.set(x + 3, 35, 'u0')
            b.panes.append((x + 2, 36, 3, 6, 'win'))
    b.hline(42, 30, 45, 'c4')
    b.hline(42, 31, 45, 'c2')
    b.hline(42, 46, 45, 'c1')
    # --- copper dome
    DCY, DRX, DRY = 31, 23.0, 22.0
    for y in range(int(DCY - DRY), DCY):
        for x in range(int(CX - DRX) - 1, int(CX + DRX) + 2):
            nx = (x + 0.5 - CX) / DRX
            ny = (y + 0.5 - DCY) / DRY
            if nx * nx + ny * ny > 1:
                continue
            nz = math.sqrt(max(0.0, 1 - nx * nx - ny * ny))
            v = -0.55 * nx - 0.5 * ny + 0.67 * nz
            c = 't0' if v < 0.2 else 't1' if v < 0.52 else 't2' if v < 0.85 else 't3'
            b.set(x, y, c)
    for f in (-0.72, -0.45, -0.18, 0.1, 0.38, 0.66):            # ribs
        for y in range(int(DCY - DRY) + 3, DCY):
            ny = (y + 0.5 - DCY) / DRY
            x = CX + f * DRX * math.sqrt(max(0.0, 1 - ny * ny))
            n = b.cv.name(int(x), y)
            darker = {'t3': 't2', 't2': 't1', 't1': 't0', 't0': 't0'}.get(n, 't0')
            b.set(int(x), y, darker)
            if f < 0:
                b.set(int(x) - 1, y, {'t3': 't3', 't2': 't3', 't1': 't2', 't0': 't1'}.get(n, n))
    b.hline(int(CX - DRX), DCY - 1, int(2 * DRX) + 1, 'c4')    # stone ring at the dome's base
    b.hline(int(CX - DRX), DCY, int(2 * DRX) + 1, 'c2')
    # lantern on the crown
    b.rect(59, 6, 11, 4, 'c3')
    b.vline(59, 6, 4, 'c4')
    b.vline(69, 6, 4, 'c1')
    for ox in (61, 66):
        b.rect(ox, 6, 2, 3, 'y3')
        b.panes.append((ox, 6, 2, 3, 'roof'))
    b.vline(64, 6, 4, 'c4')
    b.hline(58, 10, 13, 'c4')
    b.hline(58, 11, 13, 'c2')
    b.ellipse(64, 6, 5, 3, 't2')
    b.ellipse(63.5, 5.5, 3, 2, 't3')
    b.hline(59, 6, 11, 't1')
    b.vline(64, 1, 3, 'y1')
    b.set(64, 0, 'y3')
    b.set(64, 1, 'y2')
    # balustrade along the front parapet
    b.hline(2, 46, W - 4, 'c4')
    for xx in range(4, W - 4, 3):
        b.rect(xx, 47, 2, 3, 'c3')
        b.set(xx, 47, 'c4')
        b.set(xx + 1, 49, 'c1')
    for px in (2, 22, 104, 124):
        b.rect(px, 45, 3, 6, 'c4')
        b.vline(px + 2, 45, 6, 'c2')
    # --- wings: marble ashlar, rusticated base, arched windows, coin medallions, barred lower windows
    ashlar(b, 0, 54, W, 87, 'c3', 'c2', 'c4', bh=6, bw=16, seed=1)
    cornice(b, 2, 51, W - 4, 'c1', 'c3', 'c4')
    for yy in range(98, 141, 5):                                # banded rustication
        b.hline(0, yy, W, 'c1')
        b.hline(0, yy + 1, W, 'c4')
    for px in (0, 124):                                         # corner pilasters
        b.rect(px, 57, 4, 41, 'c4')
        b.vline(px + 3, 57, 41, 'c2')
        b.rect(px, 57, 4, 2, 'c3')
    for wx in (5, 111):
        cx = wx + 6
        fill_arch(b, cx, 8, 68, 6, 87, 'c4')                     # arched surround
        fill_arch(b, cx, 6, 68, 5, 85, 'u0')
        fill_arch(b, cx, 5.5, 68, 4.5, 85, 'u1')
        b.vline(cx, 63, 22, 'c4')
        b.hline(cx - 6, 73, 13, 'c4')
        b.hline(cx - 6, 68, 13, 'c4')
        for i in range(5):
            b.set(cx + 2 + i // 2, 83 - i * 2, 'u3')
        b.set(cx + 4, 65, 'u4')
        b.rect(cx - 1, 60, 3, 3, 'c4')                          # keystone
        b.set(cx + 1, 62, 'c2')
        b.rect(cx - 8, 86, 17, 2, 'c4')                          # sill
        b.hline(cx - 7, 88, 15, 'c1')
        for p in ((cx - 5, 69, 5, 4), (cx + 1, 69, 5, 4), (cx - 5, 74, 5, 11), (cx + 1, 74, 5, 11)):
            b.panes.append(p + ('win',))
        b.ellipse(cx, 93, 4.5, 4.5, 'c2')                         # carved wreath round a coin
        b.ellipse(cx - 0.3, 92.7, 4, 4, 'c4')
        coin(b, cx, 93, 3.2)
        window(b, cx - 6, 104, 12, 13, 'c4', mull='none', sill='c4', sill_shadow='c1')
        for gx in range(cx - 4, cx + 6, 3):                      # iron grille
            b.vline(gx, 105, 11, 'ink2')
        b.hline(cx - 5, 110, 10, 'ink2')
    # --- portico: pediment
    PEAK, PBASE, PHW = 34, 57, 43.0
    for y in range(PEAK, PBASE):
        hw = (y - PEAK) * PHW / (PBASE - PEAK)
        x0, x1 = int(round(CX - hw)), int(round(CX + hw))
        b.hline(x0, y, x1 - x0 + 1, 'c3')
        b.hline(x0, y, 3, 'c4')
        b.set(x0 + 3, y, 'c2')
        b.hline(x1 - 2, y, 3, 'c2')
        b.set(x1, y, 'c1')
    for y in range(PEAK + 6, PBASE):                             # recessed tympanum
        hw = (y - PEAK - 6) * PHW / (PBASE - PEAK) - 1
        if hw < 1:
            continue
        x0, x1 = int(round(CX - hw)), int(round(CX + hw))
        b.hline(x0, y, x1 - x0 + 1, 'c2')
        b.set(x0, y, 'c1')
        b.set(x1, y, 'c3')
    for i in range(6, 23):                                       # carved laurel branches
        for s in (-1, 1):
            x = CX + s * (8 + i)
            y = 54 - i // 4
            b.set(int(x), y, 'c4' if s < 0 else 'c3')
            if i % 3 == 0:
                b.set(int(x), y - 1, 'c4' if s < 0 else 'c3')
                b.set(int(x), y + 1, 'c1')
    coin(b, CX, 48, 6.2)
    b.vline(CX, 45, 7, 'y0')                                     # anchor struck on the coin
    b.set(CX, 43, 'y0')
    b.hline(CX - 2, 45, 5, 'y0')
    for (dx, dy) in ((-3, 49), (-3, 50), (-2, 51), (-1, 51), (3, 49), (3, 50), (2, 51), (1, 51)):
        b.set(CX + dx, dy, 'y0')
    # horizontal cornice with dentils
    b.rect(22, 57, 85, 4, 'c3')
    b.hline(22, 57, 85, 'c4')
    b.hline(22, 60, 85, 'c1')
    for xx in range(24, 106, 3):
        b.rect(xx, 61, 2, 2, 'c3')
        b.set(xx + 1, 62, 'c1')
    b.hline(24, 63, 82, 'c1')
    b.panes.append((26, 63, 77, 1, 'roof'))                     # cornice uplight strip
    # frieze with the sign, gilded rosettes at the ends
    b.rect(24, 64, 81, 11, 'c3')
    sign_plate(b, 34, 63, 61, 12, 'u0', 'ink2', 'y2')
    for rx in (28, 100):
        coin(b, rx, 69, 3)
    # gilded date band
    b.rect(26, 76, 77, 8, 'u0')
    b.hline(26, 76, 77, 'y1')
    b.hline(26, 83, 77, 'y0')
    s = 'EST 1887'
    text(b, CX - (len(s) * 4 - 1) // 2, 78, s, 'y2')
    for dx in (30, 34, 94, 98):
        b.set(dx, 80, 'y1')
    # loggia behind the columns
    b.rect(26, 84, 77, 36, 'c2')
    b.rect(26, 84, 77, 3, 'c1')
    for yy in range(92, 120, 7):
        b.hline(26, yy, 77, 'c1')
    b.vline(26, 84, 36, 'c1')
    # door surround, lunette and bronze doors
    b.rect(52, 86, 25, 33, 'c4')
    b.vline(76, 86, 33, 'c2')
    fill_arch(b, CX + 0.5, 9, 95, 7, 96, 'w1')
    fill_arch(b, CX + 0.5, 8, 95, 6, 96, 'u1')
    for ang in (45, 90, 135):
        a = math.radians(ang)
        for rr in range(1, 8):
            b.set(int(round(CX + 0.5 - rr * math.cos(a))), int(round(95 - rr * math.sin(a) * 0.8)), 'w1')
    b.hline(56, 95, 17, 'y0')
    b.panes.append((58, 91, 13, 4, 'door'))
    door_double(b, 55, 96, 19, 22, 'w2', 'w0', 'w3', knob='y2')
    b.vline(56, 97, 21, 'y0')
    for sy in range(99, 118, 4):                                 # bronze studs
        b.set(57, sy, 'y1')
        b.set(71, sy, 'y0')
    # columns: Ionic capitals, fluted shafts, cast shadows on the loggia wall
    for x0 in (29, 42, 78, 91):
        b.rect(x0 + 9, 88, 2, 30, 'c1')
        shaft = ['c4', 'c4', 'c2', 'c4', 'c3', 'c2', 'c3', 'c2', 'c1']
        for i, c in enumerate(shaft):
            b.vline(x0 + i, 88, 30, c)
        b.rect(x0 - 2, 84, 13, 1, 'c4')                          # abacus
        b.rect(x0 - 1, 85, 11, 2, 'c3')
        for vx in (x0 - 2, x0 + 8):                              # volutes
            b.rect(vx, 85, 3, 3, 'c4')
            b.set(vx + 1, 86, 'c1')
            b.set(vx + 2, 87, 'c2')
        b.hline(x0, 87, 9, 'c2')
        b.hline(x0 - 1, 117, 11, 'c4')                            # base
        b.hline(x0 - 1, 118, 11, 'c3')
        b.hline(x0 - 1, 119, 11, 'c1')
    b.rect(105, 57, 2, 64, 'c1')                                  # portico's shadow on the right wing
    # stylobate and steps
    b.rect(22, 120, 85, 2, 'c4')
    b.hline(22, 121, 85, 'c2')
    for i in range(4):
        y = 122 + i * 5
        x0 = 24 - i * 2
        w = 81 + i * 4
        b.rect(x0, y, w, 5, 'c3')
        b.hline(x0, y, w, 'white')
        b.hline(x0, y + 1, w, 'c4')
        b.hline(x0, y + 4, w, 'c1')
    # cheek blocks with iron lamp standards
    for cx0, lx in ((12, 18), (105, 110)):
        b.rect(cx0, 118, 11, 23, 'c3')
        b.rect(cx0, 118, 11, 2, 'c4')
        b.hline(cx0, 120, 11, 'c1')
        b.rect(cx0 + 2, 123, 7, 13, 'c2')
        b.hline(cx0 + 2, 123, 7, 'c1')
        b.vline(cx0, 118, 23, 'c4')
        b.vline(cx0 + 10, 118, 23, 'c1')
        b.rect(lx - 1, 114, 3, 4, 'ink')                            # lamp base
        b.vline(lx, 100, 14, 'ink2')
        b.set(lx - 1, 106, 'ink')
        b.set(lx + 1, 106, 'ink')
        b.set(lx, 101, 's0')
        b.hline(lx - 2, 99, 5, 'ink')
        b.rect(lx - 2, 93, 5, 6, 'y3')
        b.vline(lx - 2, 93, 6, 'ink2')
        b.vline(lx + 2, 93, 6, 'ink2')
        b.vline(lx, 93, 6, 'ink2')
        b.set(lx - 1, 94, 'white')
        b.hline(lx - 2, 92, 5, 'ink')
        b.hline(lx - 1, 91, 3, 'ink')
        b.set(lx, 90, 'ink')
        b.panes.append((lx - 1, 93, 1, 6, 'door'))
        b.panes.append((lx + 1, 93, 1, 6, 'door'))
    ground_line(b)
    b.door = {'x': 64, 'y': H, 'w': 19, 'h': 22}
    b.footprint = {'x': 0, 'y': 14, 'w': W, 'h': 104}
    return b


# ================================================================= Pellham ===
def pellham():
    """Private wealth boutique: dark green townhouse, slate mansard with copper dormers, black railings."""
    W, H = 128, 172
    b = B(W, H)
    # --- curved slate mansard between two party-wall chimney stacks
    def edge(y):
        """Left edge of the mansard at row y: a bell-cast curve, steep at the top, flaring at the eave."""
        t = (y - 23) / 38.0
        return 13 + 9 * (1 - t) ** 2
    b.rect(24, 12, 80, 8, 's1')                                       # deck seen from above
    b.hline(24, 12, 80, 's2')
    for xx in range(34, 104, 12):
        b.vline(xx, 13, 7, 's2')
    for xx in range(25, 104, 4):                                      # iron cresting
        b.vline(xx, 17, 3, 'ink')
        b.set(xx, 16, 'ink')
        if xx % 8 == 1:
            b.vline(xx, 14, 2, 'ink')
            b.set(xx - 1, 15, 'ink')
            b.set(xx + 1, 15, 'ink')
    b.hline(24, 19, 80, 'ink')
    b.rect(21, 20, 86, 3, 't1')                                       # copper curb
    b.hline(21, 20, 86, 't3')
    b.hline(21, 22, 86, 't0')
    for y in range(23, 61):
        x0 = int(round(edge(y)))
        x1 = W - x0
        row = (y - 23) // 3
        v = (y - 23) % 3
        for x in range(x0, x1):
            u = (x + 2 * (row % 2)) % 4
            if v == 2:
                c = 's0' if u in (0, 3) else 's1'
            elif v == 0:
                c = 's2' if u in (1, 2) else 's1'
            else:
                c = 's1' if u != 3 else 's0'
            if c == 's1' and x < 44 and v == 0:
                c = 's2'
            if c == 's2' and x > 92:
                c = 's1'
            b.set(x, y, c)
        b.set(x0, y, 's3')
        b.set(x0 + 1, y, 's2')
        b.set(x1 - 1, y, 's0')
    for i, x0 in enumerate((3, 115)):
        w = 10
        if i == 0:
            for y in range(23, 61):                                   # the left stack's shadow on the slate
                for x in (x0 + w, x0 + w + 1):
                    if b.cv.opaque(x, y):
                        b.set(x, y, 's0')
        bricks(b, x0, 6, w, 58, 'r1', 'r0', 'r0', 'r2', seed=12 + i)
        b.vline(x0, 6, 58, 'r2')
        b.vline(x0 + w - 1, 6, 58, 'r0')
        b.rect(x0, 30, w, 2, 'c3')                                    # stone band
        b.hline(x0, 30, w, 'c4')
        b.rect(x0 - 1, 3, w + 2, 3, 'c3')                             # cap
        b.hline(x0 - 1, 3, w + 2, 'c4')
        b.hline(x0 - 1, 5, w + 2, 'c1')
        for px in (x0 + 1, x0 + 5):                                   # chimney pots
            b.rect(px, 0, 3, 3, 'w3')
            b.set(px, 0, 'w4')
            b.set(px + 2, 2, 'w1')
    # --- dormers with copper hoods
    for i, c in enumerate((34, 64, 94)):
        b.rect(c + 9, 31, 2, 27, 's0')
        b.rect(c - 8, 32, 17, 26, 'c3')
        b.vline(c - 8, 32, 26, 'c4')
        b.vline(c + 8, 32, 26, 'c1')
        fill_arch(b, c + 0.5, 6, 40, 4, 55, 'u0')
        fill_arch(b, c + 0.5, 5, 40, 3, 55, 'u1')
        b.vline(c, 36, 19, 'c4')
        b.hline(c - 5, 45, 11, 'c4')
        for k in range(4):
            b.set(c + 2 + k // 2, 53 - k * 2, 'u3')
        b.set(c + 4, 38, 'u4')
        if i == 1:
            b.rect(c - 4, 46, 3, 8, 'r1')                          # drawn curtain in the middle dormer
            b.vline(c - 2, 46, 8, 'r0')
        b.panes.extend([(c - 5, 40, 5, 5, 'win'), (c + 1, 40, 5, 5, 'win'),
                        (c - 5, 46, 5, 9, 'win'), (c + 1, 46, 5, 9, 'win')])
        for y in range(25, 33):                                     # segmental copper hood
            hw = 10 * math.sqrt(max(0.0, 1 - ((32 - y) / 7.0) ** 2))
            xa, xb = int(round(c + 0.5 - hw)), int(round(c + 0.5 + hw))
            b.hline(xa, y, xb - xa, 't2')
            b.set(xa, y, 't3')
            b.set(xa + 1, y, 't3')
            b.set(xb - 1, y, 't1')
        b.hline(c - 10, 32, 21, 't0')
        b.hline(c - 8, 33, 17, 'c1')
        for y in range(26, 31):
            for x in range(c - 6, c):
                if b.cv.name(x, y) == 't2' and hash2(x, y, 5) < 0.35:
                    b.set(x, y, 't3')
        b.rect(c - 9, 56, 19, 2, 't1')                               # copper apron
        b.hline(c - 9, 56, 19, 't2')
        b.hline(c - 6, 55, 13, 'c4')                                 # sill
    b.vline(64, 21, 4, 't1')                                          # finial
    b.set(64, 20, 't3')
    b.rect(3, 64, 122, 7, 'g0')
    # copper gutter
    b.rect(2, 61, 124, 3, 't2')
    b.hline(2, 61, 124, 't3')
    b.hline(2, 63, 124, 't0')
    for x in range(2, 40):
        if hash2(x, 61, 9) < 0.3:
            b.set(x, 62, 't3')
    # --- cornice with modillions
    b.rect(3, 64, 122, 4, 'c3')
    b.hline(3, 64, 122, 'c4')
    b.hline(3, 67, 122, 'c1')
    for xx in range(6, 122, 6):
        b.rect(xx, 68, 3, 3, 'c3')
        b.set(xx, 68, 'c4')
        b.hline(xx, 70, 3, 'c1')
    # --- painted stone facade, cream quoins
    FX0, FX1 = 3, 125
    ashlar(b, FX0, 71, FX1 - FX0, 99, 'g1', 'g0', 'g1', bh=7, bw=22, seed=4)
    b.hline(FX0, 71, FX1 - FX0, 'g0')
    for k, yy in enumerate(range(72, 150, 7)):
        for side in (0, 1):
            w = 8 if (k + side) % 2 == 0 else 5
            x = FX0 if side == 0 else FX1 - w
            b.rect(x, yy, w, 6, 'c3')
            b.hline(x, yy, w, 'c4')
            b.hline(x, yy + 5, w, 'c1')
            b.vline(x + w - 1, yy, 6, 'c2' if side == 0 else 'c1')
    # frieze: the firm's name in gilt on black, cream rosettes
    b.hline(FX0, 88, FX1 - FX0, 'c3')
    b.hline(FX0, 89, FX1 - FX0, 'g0')
    sign_plate(b, 38, 74, 52, 12, 'ink2', 'ink', 'y1')
    for (px, pw) in ((14, 20), (94, 20)):                             # moulded frieze panels
        b.frame(px, 75, pw, 10, 'g0')
        b.hline(px + 1, 76, pw - 2, 'g2')
        b.vline(px + 1, 76, 8, 'g2')
        b.set(px + pw // 2, 80, 'c3')
    # --- piano nobile windows with hoods; balconette on the middle one
    for i, wx in enumerate((16, 56, 96)):
        b.rect(wx - 2, 93, 20, 26, 'c3')
        b.vline(wx - 2, 93, 26, 'c4')
        b.vline(wx + 17, 93, 26, 'c1')
        window(b, wx, 95, 16, 22, 'c4', mull='cross', sill='c4', sill_shadow='g0',
               curtain=('r1', 'r0') if i == 1 else ('c4', 'c3'))
        b.rect(wx - 3, 90, 22, 3, 'c3')                              # hood
        b.hline(wx - 3, 90, 22, 'c4')
        b.hline(wx - 3, 92, 22, 'c1')
        b.rect(wx - 3, 93, 2, 3, 'c3')                                # consoles
        b.rect(wx + 17, 93, 2, 3, 'c3')
    for xx in range(54, 75, 2):
        b.vline(xx, 114, 5, 'ink')
    b.hline(53, 113, 23, 'ink')
    b.hline(53, 119, 23, 'ink')
    b.hline(53, 120, 23, 'g0')
    for xx in (58, 64, 70):
        b.set(xx, 116, 'ink')
        b.set(xx - 1, 116, 'ink')
    # string course
    b.rect(FX0, 121, FX1 - FX0, 3, 'c3')
    b.hline(FX0, 121, FX1 - FX0, 'c4')
    b.hline(FX0, 123, FX1 - FX0, 'c1')
    b.hline(FX0, 124, FX1 - FX0, 'g0')
    # --- bay window, copper-capped
    BX0, BX1 = 8, 44
    for y in range(118, 125):                                         # copper cap seen from above
        t = (y - 118) / 6.0
        xa = int(round(BX0 + 4 - 4 * t))
        xb = int(round(BX1 - 4 + 4 * t))
        for x in range(xa, xb + 1):
            c = 't2'
            if x < BX0 + 6:
                c = 't3'
            elif x > BX1 - 6:
                c = 't1'
            if (x - xa) % 5 == 0:
                c = 't1' if c != 't1' else 't0'
            b.set(x, y, c)
    b.hline(BX0, 125, BX1 - BX0 + 1, 't0')
    b.rect(BX0, 126, BX1 - BX0 + 1, 26, 'c4')
    # left face (lit), front, right face (shade)
    b.rect(BX0 + 1, 128, 4, 13, 'u1')
    b.vline(BX0 + 1, 128, 13, 'u0')
    b.hline(BX0 + 1, 128, 4, 'u0')
    b.set(BX0 + 3, 130, 'u3')
    b.set(BX0 + 4, 129, 'u4')
    b.vline(BX0 + 6, 126, 26, 'c3')
    b.rect(BX0 + 8, 128, 21, 13, 'u1')
    b.hline(BX0 + 8, 128, 21, 'u0')
    b.vline(BX0 + 8, 128, 13, 'u0')
    for mx in (BX0 + 15, BX0 + 22):
        b.vline(mx, 128, 13, 'c4')
    b.hline(BX0 + 8, 132, 21, 'c4')
    b.vline(BX0 + 30, 126, 26, 'c2')
    b.rect(BX0 + 32, 128, 3, 13, 'u0')
    b.vline(BX0 + 35, 126, 26, 'c1')
    b.rect(BX0 + 10, 134, 3, 2, 'y2')                                   # a lamp lit inside, by day too
    b.hline(BX0 + 10, 134, 3, 'y3')
    b.vline(BX0 + 11, 136, 4, 'w1')
    b.rect(BX0 + 24, 136, 4, 5, 'w1')                                   # leather wing chair
    b.vline(BX0 + 24, 135, 5, 'w2')
    b.set(BX0 + 25, 135, 'w2')
    for i in range(3):
        b.set(BX0 + 17 + i, 139 - i * 2, 'u3')
        b.set(BX0 + 18 + i, 139 - i * 2, 'u3')
    b.panes.extend([(BX0 + 1, 128, 4, 13, 'win'), (BX0 + 9, 133, 6, 8, 'win'), (BX0 + 16, 133, 6, 8, 'win'),
                    (BX0 + 23, 133, 6, 8, 'win'), (BX0 + 32, 128, 3, 13, 'win')])
    b.rect(BX0, 142, BX1 - BX0 + 1, 10, 'g1')                           # panelled base
    b.hline(BX0, 142, BX1 - BX0 + 1, 'c4')
    for px in (BX0 + 8, BX0 + 16, BX0 + 23):
        b.rect(px, 144, 6, 6, 'g0')
        b.hline(px, 149, 6, 'g2')
        b.vline(px + 5, 144, 6, 'g2')
    b.rect(BX0 + 1, 144, 4, 6, 'g2')
    b.rect(BX0 + 32, 144, 3, 6, 'g0')
    # --- front door: fanlight, black lacquer, brass
    b.rect(50, 118, 29, 3, 'c3')                                         # hood on consoles
    b.hline(50, 118, 29, 'c4')
    b.hline(50, 120, 29, 'c1')
    b.rect(51, 121, 3, 31, 'c3')
    b.vline(51, 121, 31, 'c4')
    b.rect(75, 121, 3, 31, 'c3')
    b.vline(77, 121, 31, 'c1')
    b.rect(54, 121, 21, 8, 'c4')
    fill_arch(b, 64.5, 9, 129, 7, 129, 'c4')
    fill_arch(b, 64.5, 8, 129, 6, 129, 'u1')
    for ang in (35, 70, 110, 145):
        a = math.radians(ang)
        for rr in range(1, 8):
            b.set(int(round(64.5 - rr * math.cos(a))), int(round(128.5 - rr * math.sin(a) * 0.8)), 'c4')
    b.set(64, 128, 'c4')
    b.panes.append((59, 125, 11, 3, 'door'))
    door_double(b, 56, 129, 17, 23, 'ink2', 'ink', 's0', knob='y2')
    b.rect(63, 134, 3, 3, 'y1')                                          # knocker
    b.set(64, 135, 'ink2')
    b.set(63, 134, 'y3')
    b.hline(61, 143, 7, 'y1')                                            # letterbox
    b.hline(57, 150, 15, 'y0')                                           # kick plate
    b.rect(79, 134, 4, 5, 'y1')                                          # brass nameplate
    b.hline(79, 134, 4, 'y3')
    b.vline(82, 134, 5, 'y0')
    b.hline(80, 136, 2, 'y0')
    b.set(80, 138, 'y0')
    b.rect(79, 141, 3, 3, 'c4')                                          # doorbell
    b.set(80, 142, 'y2')
    wall_lantern(b, 45, 124)
    wall_lantern(b, 79, 124)
    # --- tall window with a flower box
    b.rect(87, 124, 32, 23, 'c3')
    b.vline(87, 124, 23, 'c4')
    b.vline(118, 124, 23, 'c1')
    window(b, 89, 126, 28, 18, 'c4', mull='cross', curtain=('c4', 'c3'))
    b.vline(96, 127, 16, 'c4')
    b.vline(110, 127, 16, 'c4')
    b.panes = [p for p in b.panes if not (p[0] >= 90 and p[1] >= 127 and p[1] < 145 and p[4] == 'win')]
    for px in (90, 97, 104, 111):
        b.panes.append((px, 127, 6 if px != 104 else 5, 7, 'win'))
        b.panes.append((px, 135, 6 if px != 104 else 5, 8, 'win'))
    b.rect(87, 147, 32, 5, 'ink2')                                       # flower box
    b.hline(87, 147, 32, 's0')
    b.set(87, 147, 'y1')
    b.set(118, 147, 'y1')
    blob(b.cv, [(89 + i * 4.2, 145.5 - (i % 2), 2.8) for i in range(8)], ['g0', 'g1', 'g2', 'g3'],
         cuts=(-0.3, 0.1, 0.5), wl=0.9)
    for i in range(12):
        fx = 88 + int(hash2(i, 3, 17) * 30)
        fy = 142 + int(hash2(i, 4, 17) * 4)
        b.set(fx, fy, ('k1', 'white', 'y3', 'k0', 'white')[i % 5])
    for ix in (90, 99, 108, 115):                                         # trailing ivy
        b.vline(ix, 148, 2 + ix % 3, 'g2')
    # --- areaway: basement windows behind railings
    b.rect(FX0, 152, FX1 - FX0, 18, 'g0')
    b.hline(FX0, 152, FX1 - FX0, 'c3')
    for wx in (13, 95):
        b.rect(wx, 156, 22, 11, 'c2')
        window(b, wx + 1, 157, 20, 10, 'c3', glass=('u0', 'u0', 'u1', 'u2'), mull='v')
    # stoop
    for i in range(6):
        y = 152 + i * 3
        x0 = 52 - i
        w = 25 + 2 * i
        b.rect(x0, y, w, 3, 'c3')
        b.hline(x0, y, w, 'c4')
        b.hline(x0, y + 2, w, 'c1')
    for (nx, top_x, sgn) in ((45, 50, 1), (83, 78, -1)):
        line(b, nx, 154, top_x, 141, 'ink')                               # handrail
        for k in range(0, 6):
            x = nx + sgn * k
            ytop = 154 - int(round(13 * k / 5.0))
            b.vline(x, ytop, 170 - ytop - 3 * k // 2, 'ink2')
        b.rect(nx - 1, 154, 3, 16, 'ink')                                   # newel post
        b.set(nx, 152, 'y2')
        b.hline(nx - 1, 153, 3, 'y1')
    for xx in list(range(1, 43, 3)) + list(range(86, 127, 3)):            # area railings
        b.vline(xx, 156, 14, 'ink')
        b.set(xx, 155, 'ink2')
    for yy in (157, 167):
        b.hline(0, yy, 44, 'ink')
        b.hline(85, yy, 43, 'ink')
    ground_line(b)
    b.door = {'x': 64, 'y': H, 'w': 17, 'h': 23}
    # starts below the chimneys and the mansard's top, so the gravel walk behind Financial park (citymap A2) stays open
    b.footprint = {'x': 0, 'y': 34, 'w': W, 'h': 118}
    return b


# =============================================================== Tessellate ===
def tessellate():
    """Manufacturer's finance office: triangle-glazed tower, rooftop plant room, crane and mast, podium loading door."""
    W, H = 128, 144
    b = B(W, H)
    T0, T1 = 42, 120
    CXT = (T0 + T1) // 2
    # --- tower roof seen from above
    flat_roof(b, T0, 6, T1 - T0, 14, ('s0', 's1', 's2'), 's3', 's4', 's1', seed=8)
    # rooftop crane (lifts plant and window-cleaning cradles)
    b.rect(47, 13, 10, 3, 's0')
    for y in range(3, 14):
        b.set(49, y, 'y1')
        b.set(52, y, 'y0')
        b.set(50 + (y % 2), y, 'y0' if y % 4 < 2 else 'y1')
    b.hline(41, 0, 34, 'y2')
    b.hline(41, 2, 34, 'y0')
    for x in range(41, 75, 2):
        b.set(x, 1, 'y1')
    b.rect(38, 0, 5, 5, 's1')
    b.hline(38, 0, 5, 's3')
    b.rect(53, 4, 4, 4, 'y1')
    b.set(54, 5, 'u3')
    b.vline(72, 3, 8, 'ink2')
    b.rect(71, 11, 3, 3, 'y1')
    b.set(71, 11, 'y2')
    b.set(72, 14, 's0')
    # plant room with louvres and roof fans
    b.rect(78, 0, 28, 4, 's4')
    b.hline(78, 0, 28, 's5')
    for fx in (83, 93):
        b.hline(fx, 1, 5, 's1')
        b.hline(fx + 1, 2, 3, 's0')
    b.rect(78, 4, 28, 13, 's2')
    for yy in range(5, 16, 2):
        b.hline(79, yy, 16, 's3')
        b.hline(79, yy + 1, 16, 's1')
    b.vline(78, 4, 13, 's4')
    b.vline(105, 0, 17, 's0')
    b.rect(97, 7, 6, 10, 's1')
    b.vline(97, 7, 10, 's0')
    b.set(101, 11, 'y2')
    b.rect(106, 6, 2, 11, 's0')
    # telecom mast with an aviation light
    for y in range(1, 17):
        b.set(114, y, 's1')
        b.set(116, y, 's0')
        if y % 3 == 0:
            b.set(115, y, 's2')
    b.rect(113, 15, 5, 2, 's0')
    b.set(115, 0, 'r3')
    b.set(114, 0, 'r2')
    b.panes.append((115, 0, 1, 1, 'roof'))
    b.rect(110, 6, 2, 4, 's3')                                    # little dish
    b.set(109, 7, 's4')
    b.set(109, 8, 's2')
    # --- crown band with the gear mark and a triangle frieze
    b.rect(T0, 20, T1 - T0, 8, 's0')
    b.hline(T0, 20, T1 - T0, 's3')
    b.hline(T0, 21, T1 - T0, 's1')
    b.hline(T0, 27, T1 - T0, 't1')
    gear(b, 50, 24, 2.6, 6, 'y1', 'y2', 'y0', 's0')
    for i in range(6):
        x = 60 + i * 10
        for k in range(3):
            b.hline(x + k, 25 - k, 5 - 2 * k, 't2' if i % 2 == 0 else 'u2')
    # --- curtain wall: triangle tessellation
    GY0, ROWS, CW, CH = 28, 6, 13, 12
    cols = (T1 - T0) // CW
    for r in range(ROWS):
        for k in range(cols):
            x0, y0 = T0 + k * CW, GY0 + r * CH
            b.hline(x0, y0, CW, 's0')
            b.hline(x0, y0 + 1, CW, 's1')
            b.vline(x0, y0, CH, 's1')
            gx0, gy0, gw, gh = x0 + 1, y0 + 2, CW - 1, CH - 2
            rising = (k + r) % 2 == 0
            light = 1.0 - k / float(cols) * 0.7 - r * 0.04
            for yy in range(gh):
                for xx in range(gw):
                    fx = xx / float(gw - 1)
                    fy = 1 - yy / float(gh - 1)
                    upper = (fy > fx) if rising else (fy > 1 - fx)
                    h = hash2(k * 7 + (1 if upper else 0), r, 77)
                    if upper:
                        c = 'u3' if light > 0.75 else 'u2'
                        if h < 0.18:
                            c = 't2'
                    else:
                        c = 'u2' if light > 0.8 else 'u1'
                        if h < 0.16:
                            c = 't1'
                    X, Y = gx0 + xx, gy0 + yy
                    d = (X - T0) + (GY0 + ROWS * CH - Y) * 0.9
                    if 40 < d < 50 or 58 < d < 61:
                        c = 'u4' if upper else 'u3'
                    b.set(X, Y, c)
            for t in range(gw):                                   # diagonal mullion
                fy = t / float(gw - 1)
                yy = int(round((1 - fy) * (gh - 1))) if rising else int(round(fy * (gh - 1)))
                b.set(gx0 + t, gy0 + yy, 's2')
            b.panes.append((gx0, gy0, gw, gh, 'win'))
    b.vline(T0, GY0, ROWS * CH, 's3')
    b.vline(T1 - 1, GY0, ROWS * CH, 's0')
    for k in range(1, cols):                                     # steel fins
        b.vline(T0 + k * CW, GY0, ROWS * CH, 's2' if k < 3 else 's1')
    # --- podium seen from above, then its ribbed front
    flat_roof(b, 0, 80, T0 + 1, 14, ('s0', 's1', 's2'), 's3', 's4', 's1', seed=3)
    b.rect(6, 83, 12, 4, 's1')
    b.rect(7, 84, 10, 2, 'u3')
    b.set(8, 84, 'u4')
    b.rect(24, 83, 10, 5, 's3')
    b.hline(24, 83, 10, 's5')
    b.ellipse(28.5, 85.5, 2.5, 1.6, 's1')
    ribs(b, 0, 94, T0, 47, 's2', 's1', 's3', pitch=3)
    b.rect(0, 94, T0, 3, 's0')
    b.hline(0, 96, T0, 'y1')
    b.vline(T0 - 1, 80, 61, 's0')
    # loading door with hazard jambs, hood, dock lamp, bay number, bollard
    b.rect(3, 102, 30, 3, 's1')
    b.hline(3, 102, 30, 's4')
    b.rect(3, 105, 30, 36, 's0')
    for y in range(105, 140):
        for x in (3, 4, 31, 32):
            b.set(x, y, 'y2' if ((x + y) // 2) % 2 == 0 else 'ink')
    b.rect(6, 106, 24, 32, 's3')
    for yy in range(106, 137, 3):
        b.hline(6, yy, 24, 's4')
        b.hline(6, yy + 2, 24, 's2')
    b.vline(6, 106, 32, 's4')
    b.vline(29, 106, 32, 's1')
    b.hline(6, 137, 24, 'ink2')
    b.rect(15, 128, 6, 2, 's1')
    b.rect(12, 108, 12, 7, 'y2')                                  # bay number plate
    b.hline(12, 108, 12, 'y3')
    b.hline(12, 114, 12, 'y0')
    text(b, 17, 109, '2', 'ink2')
    b.rect(16, 98, 4, 2, 'ink2')
    b.hline(17, 100, 2, 'y3')
    b.panes.append((17, 100, 2, 1, 'door'))
    b.rect(36, 129, 3, 12, 'y1')
    b.vline(36, 129, 12, 'y2')
    b.hline(36, 133, 3, 'ink2')
    b.hline(36, 137, 3, 'ink2')
    b.hline(36, 128, 3, 'y0')
    # --- lobby head with the sign, gear and the triangle mark
    b.rect(T0, 100, T1 - T0, 13, 's0')
    b.hline(T0, 100, T1 - T0, 's2')
    sign_plate(b, CXT - 27, 100, 54, 12, 's5', 's2', 'white')
    gear(b, 48, 106, 3.8, 8, 'y1', 'y2', 'y0', 's0')
    for k in range(5):                                            # three-triangle mark
        b.hline(110 + k, 110 - k, 9 - 2 * k, 't2')
    for k in range(3):
        b.hline(112 + k, 110 - k, 5 - 2 * k, 'u3')
    b.hline(110, 110, 9, 't1')
    b.rect(T0, 113, T1 - T0, 6, 's0')
    # steel canopy on tension rods
    line(b, CXT - 26, 102, CXT - 32, 113, 'ink2')
    line(b, CXT + 26, 102, CXT + 32, 113, 'ink2')
    b.rect(CXT - 35, 113, 70, 4, 's4')
    b.hline(CXT - 35, 113, 70, 's5')
    for xx in range(CXT - 27, CXT + 35, 8):
        b.vline(xx, 114, 3, 's3')
    b.rect(CXT - 35, 117, 70, 2, 's1')
    b.hline(CXT - 35, 118, 70, 's0')
    # lobby glazing with a reception desk and a plant inside
    b.rect(T0, 119, T1 - T0, 22, 's1')
    b.hline(T0, 119, T1 - T0, 'ink2')
    for (lx, lw) in ((T0 + 2, 25), (95, 23)):
        b.rect(lx, 120, lw, 18, 'u1')
        b.hline(lx, 120, lw, 'u0')
        b.vline(lx, 120, 18, 'u0')
        b.vline(lx + lw // 2, 120, 18, 's1')
        for i in range(5):
            b.set(lx + 3 + i, 136 - i * 3, 'u3')
            b.set(lx + 4 + i, 136 - i * 3, 'u3')
        for xx in range(lx + 3, lx + lw, 7):
            b.set(xx, 122, 'y3')
        b.panes.append((lx + 1, 121, lw // 2 - 1, 17, 'win'))
        b.panes.append((lx + lw // 2 + 1, 121, lw - lw // 2 - 1, 17, 'win'))
    b.rect(T0 + 4, 131, 12, 4, 's5')
    b.hline(T0 + 4, 135, 12, 's2')
    b.rect(T0 + 7, 128, 2, 3, 'ink2')
    blob(b.cv, [(112, 131, 3), (115, 130, 2.5), (113.5, 128, 2.5)], ['g1', 'g2', 'g3', 'g4'], cuts=(-0.3, 0.1, 0.5))
    b.rect(111, 134, 5, 4, 'w2')
    glass_doors(b, CXT - 12, 118, 24, 22, 's0', ('u1', 'u2', 'u3', 'u4'))
    b.rect(T0, 138, T1 - T0, 3, 's0')
    b.rect(CXT - 12, 138, 24, 2, 's1')
    doorstep(b, CXT - 12, 24, 's4', 's2', lip=3)
    ground_line(b)
    b.door = {'x': CXT, 'y': H, 'w': 24, 'h': 22}
    b.footprint = {'x': 0, 'y': 8, 'w': W, 'h': 132}
    return b


COMPANY_STYLES = [('co_larchmont', larchmont), ('co_harborview', harborview), ('co_pellham', pellham),
                  ('co_tessellate', tessellate)]
