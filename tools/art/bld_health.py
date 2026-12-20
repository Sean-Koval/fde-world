"""Health Row: one building per business (docs/BUILDINGS_PLAN.md).

District dress: pale stone with mint joints, teal accents. Same 3/4 view as every other building: the roof is
seen from above at the top, the facade faces the camera below, one light from the upper left.

  co_brightwater  small family clinic: timber + white render, front gable with a teal cross, big canopy, ramp,
                  pharmacy pickup window, bikes
  co_summit       health plan offices: stepped glass-band office block, mountain-peak logo and crown, solar roof
  co_halvorsen    research institute: lab block with fume-hood stacks, glass atrium with a DNA helix, sample bay
  co_ridgeview    hospital: tallest, white grid of windows, red-cross band, helipad on stilts, emergency canopy
"""
from pix import Rng, blob
from buildings import (B, window, ashlar, plaster, glass_doors, sign_plate, hvac, vent, ground_line, entrance)

GLASS = ('u0', 'u1', 'u3', 'u4')
GLASS_LT = ('u1', 'u2', 'u3', 'u4')
GLASS_TEAL = ('t0', 't1', 't3', 'u4')


# ---------------------------------------------------------------- helpers ---
def stone(b, x, y, w, h, seed=0, bh=5, bw=14):
    """Health Row's pale stone: warm cream blocks with mint joints, lit top edges."""
    b.rect(x, y, w, h, 'c4')
    r = Rng(seed + 13)
    for j, yy in enumerate(range(y, y + h, bh)):
        b.hline(x, yy, w, 't3')                      # mint bed joint
        if yy + 1 < y + h:
            b.hline(x, yy + 1, w, 'white')           # lit top of the course below
        off = (bw // 2) * (j % 2)
        for xx in range(x - off, x + w, bw):
            if x <= xx < x + w:
                b.vline(xx, yy + 1, min(bh - 1, y + h - yy - 1), 'c3')   # head joint, quieter
            if x <= xx + 1 < x + w and yy + 2 < y + h:
                b.vline(xx + 1, yy + 2, min(bh - 2, y + h - yy - 2), 'white')
        if r.next() < 0.45:                           # a weathered fleck
            b.set(x + r.int(2, max(2, w - 3)), yy + r.int(2, max(2, bh - 1)), 'c3')


def boards(b, x, y, w, h, base='w3', groove='w2', hi='w4', pitch=3, seed=0):
    """Vertical timber cladding: boards with dark grooves and a few lighter boards."""
    b.rect(x, y, w, h, base)
    r = Rng(seed + 31)
    for xx in range(x, x + w):
        k = (xx - x) % pitch
        if k == pitch - 1:
            b.vline(xx, y, h, groove)
        elif k == 0 and r.next() < 0.35:
            b.vline(xx, y, h, hi)
    for i in range(w * h // 90):            # knots / grain
        b.set(x + r.int(0, w - 1), y + r.int(0, h - 1), groove)


def seam_roof(b, x, y, w, h, base='s1', seam='s0', lit_seam='s2', pitch=4):
    """Standing-seam metal on a slope that falls toward the camera: seams run down the slope."""
    b.rect(x, y, w, h, base)
    for xx in range(x, x + w):
        k = (xx - x) % pitch
        if k == 0:
            b.vline(xx, y, h, lit_seam)
        elif k == 1:
            b.vline(xx, y, h, seam)


def rail(b, x0, y0, x1, y1, post_every=5, top='s4', bar='s2', post='s1', height=6):
    """A handrail following the line (x0,y0)-(x1,y1), posts down to that line."""
    n = max(1, x1 - x0)
    for i in range(n + 1):
        xx = x0 + i
        yy = int(round(y0 + (y1 - y0) * i / n))
        b.set(xx, yy - height, top)
        b.set(xx, yy - height + 1, bar)
        b.set(xx, yy - height // 2, bar)
        if i % post_every == 0 or i == n:
            b.vline(xx, yy - height + 1, height - 1, post)


def bike(b, x, y, frame='t1', seed=0):
    """A parked bike side on, 13 x 8, wheels at y..y+7 (x = left edge)."""
    for cx in (x + 3, x + 10):
        for dx, dy in ((-1, 0), (0, 0), (1, 0), (-2, 1), (2, 1), (-2, 2), (2, 2), (-2, 3), (2, 3),
                       (-1, 4), (0, 4), (1, 4)):
            b.set(cx + dx, y + 3 + dy, 'ink2')
        b.set(cx, y + 5, 's2')
    for i in range(7):                       # top tube and down tube
        b.set(x + 4 + i, y + 2, frame)
    for i in range(4):
        b.set(x + 6 + i // 2, y + 3 + i, frame)
        b.set(x + 4 + i, y + 2 + i // 2, frame)
    b.vline(x + 10, y + 1, 4, frame)
    b.hline(x + 9, y, 3, 'ink2')             # bars
    b.hline(x + 4, y + 1, 3, 'w0')           # saddle


def lantern(b, x, y, glass='y2'):
    """Small wall lamp, 3 wide x 5 tall, bracket on its left."""
    b.set(x - 1, y + 1, 's0')
    b.rect(x, y, 3, 1, 's0')
    b.rect(x, y + 1, 3, 3, glass)
    b.set(x, y + 1, 'y3')
    b.hline(x, y + 4, 3, 's0')
    b.panes.append((x, y + 1, 3, 3, 'door'))


def cross(b, cx, cy, arm, thick, c, hi=None):
    """Plus sign centred on (cx, cy)."""
    b.rect(cx - arm, cy - thick // 2, 2 * arm + 1, thick, c)
    b.rect(cx - thick // 2, cy - arm, thick, 2 * arm + 1, c)
    if hi:
        b.hline(cx - arm, cy - thick // 2, thick and arm, hi)
        b.vline(cx - thick // 2, cy - arm, arm, hi)


def shrub(b, x, y, w, seed=0, flowers=None):
    r = Rng(seed + 7)
    circles = [(x + 2 + i * 3.6, y + r.int(-1, 0), 2.8 + r.next() * 0.6) for i in range(max(1, int((w - 2) / 3.6)))]
    blob(b.cv, circles, ['g1', 'g2', 'g3', 'g4'], cuts=(-0.3, 0.1, 0.5), wl=0.9)
    if flowers:
        for i in range(w // 4):
            b.set(x + 1 + r.int(0, w - 3), y - 2 + r.int(0, 2), r.pick(flowers))


def box_planter(b, x, y, w, h=5, face='c4', top='white', lo='c2'):
    b.rect(x, y, w, h, face)
    b.hline(x, y, w, top)
    b.vline(x + w - 1, y, h, lo)
    b.hline(x, y + h - 1, w, lo)


def parapet_roof(b, x, y, w, h, surface=('s2', 's3', 's4'), rim='c4', rim_hi='white', rim_lo='c2', seed=0):
    """Flat roof inside a parapet seen from above (like flat_roof, in Health Row stone; h includes the front parapet)."""
    b.rect(x, y, w, h, rim)
    b.hline(x, y, w, rim_hi)
    b.vline(x, y, h, rim_hi)
    b.vline(x + w - 1, y, h, rim_lo)
    b.rect(x + 2, y + 2, w - 4, h - 6, surface[1])
    b.hline(x + 2, y + 2, w - 4, surface[0])     # parapet shadow on the roof (top and left)
    b.vline(x + 2, y + 2, h - 6, surface[0])
    r = Rng(seed + 5)
    for i in range(w * h // 50):                  # gravel / membrane flecks
        b.set(x + 4 + r.int(0, max(0, w - 8)), y + 4 + r.int(0, max(0, h - 10)), surface[2])
    b.rect(x, y + h - 4, w, 4, rim)               # front parapet coping
    b.hline(x, y + h - 4, w, rim_hi)
    b.hline(x, y + h - 3, w, rim)
    b.hline(x, y + h - 1, w, rim_lo)
    for xx in range(x + 3, x + w - 2, 7):         # coping joints
        b.set(xx, y + h - 3, 't3')


def ellipse_ring(b, cx, cy, rx, ry, c):
    """1px ellipse outline."""
    import math
    for i in range(int(8 * max(rx, ry))):
        a = 2 * math.pi * i / (8 * max(rx, ry))
        b.set(int(round(cx + rx * math.cos(a) - 0.5)), int(round(cy + ry * math.sin(a) - 0.5)), c)


# ------------------------------------------------------------ Brightwater ---
def brightwater():
    """Brightwater Family Clinics: a low, friendly neighbourhood clinic (one storey and a half)."""
    W, H = 112, 128
    b = B(W, H)

    # --- pharmacy wing (left, lower): green roof inside a stone parapet
    b.rect(0, 30, 32, 18, 'c4')
    b.hline(0, 30, 32, 'white')
    b.vline(0, 30, 18, 'white')
    b.rect(2, 32, 28, 11, 'g2')
    b.hline(2, 32, 28, 'g1')
    b.vline(2, 32, 11, 'g1')
    r = Rng(4)
    for i in range(70):                               # sedum texture and flowers
        xx, yy = 3 + r.int(0, 26), 33 + r.int(0, 9)
        b.set(xx, yy, r.pick(['g3', 'g3', 'g4', 'g1', 'g3']))
    for i in range(9):
        b.set(3 + r.int(0, 26), 33 + r.int(0, 9), r.pick(['k1', 'y2', 'white']))
    # round rooflight over the waiting room
    b.ellipse(22, 37, 4, 3, 's4')
    b.ellipse(22, 37, 3, 2, 'u3')
    b.set(21, 36, 'u4')
    b.hline(19, 40, 6, 'g0')
    b.panes.append((20, 36, 4, 2, 'roof'))
    b.rect(0, 43, 32, 4, 'c4')                        # front parapet
    b.hline(0, 43, 32, 'white')
    b.hline(0, 46, 32, 'c2')
    for xx in range(4, 31, 7):
        b.set(xx, 44, 't3')

    # --- main roof: charcoal standing seam, hipped at both ends (a trapezoid seen from above)
    RT = 8                                             # ridge row
    xl = lambda y: int(round(40 - (y - RT) * 10 / 35.0))
    xr = lambda y: int(round(102 + (y - RT) * 9 / 35.0))
    for yy in range(RT, 44):
        for xx in range(xl(yy), xr(yy) + 1):
            k = (xx - 30) % 4
            b.set(xx, yy, 's2' if k == 0 else ('s0' if k == 1 else 's1'))
        for i in range(4):                             # hip planes: left lit, right in shade
            b.set(xl(yy) + i, yy, 's4' if i == 0 else 's3')
            b.set(xr(yy) - i, yy, 's1' if i == 3 else 's0')
    b.hline(40, RT - 1, 63, 's4')                      # ridge cap
    b.hline(40, RT, 63, 's3')
    # rooflights (the half storey)
    window(b, 38, 18, 8, 11, 's3', GLASS_LT, mull='h', kind='win')
    b.hline(38, 29, 8, 's0')
    # stainless flue
    b.rect(99, 1, 4, 12, 's4')
    b.vline(99, 1, 12, 'white')
    b.vline(102, 1, 12, 's2')
    b.rect(98, 0, 6, 2, 's3')
    b.hline(98, 0, 6, 's5')
    b.hline(99, 13, 4, 's0')

    # --- eave and gutter
    b.rect(30, 43, 82, 4, 'w2')
    b.hline(30, 43, 82, 't2')                         # teal gutter
    b.hline(30, 44, 82, 't1')
    b.hline(30, 46, 82, 'w0')
    b.vline(108, 47, 74, 't1')                        # downpipe
    b.vline(109, 47, 74, 't0')

    # --- walls
    plaster(b, 32, 47, 80, 78, 'white', 'c4', seed=3)
    b.vline(32, 47, 78, 's4')                         # inner corner shadow where the wing meets
    boards(b, 0, 47, 32, 78, seed=2)                  # timber-clad pharmacy wing
    b.hline(0, 47, 32, 'w1')
    b.hline(0, 48, 32, 'w1')
    # stone plinth with mint joints along the whole front
    stone(b, 0, 113, W, 12, seed=5, bh=4, bw=12)
    b.hline(0, 113, W, 'c2')

    # --- front gable: two roof planes meeting at a ridge that runs toward us, timber gable face below
    gx = 72
    for x in range(48, 97):
        if x < gx:
            yb = 22 + (gx - x)
            for yy in range(RT, yb):
                b.set(x, yy, 's3' if (yy - RT) % 4 else 's4')   # lit plane, seams across the slope
        elif x > gx:
            yb = 22 + (x - gx)
            for yy in range(RT, yb):
                b.set(x, yy, 's0' if (yy - RT) % 4 else 's1')   # shaded plane
    b.vline(gx, RT, 14, 's5')                          # ridge
    b.set(gx, RT - 1, 'white')
    for x in range(49, 96):
        yb = 22 + abs(gx - x)
        if yb > 47:
            continue
        for yy in range(yb + 2, 48):
            b.set(x, yy, 'w3' if (x - 49) % 3 != 2 else 'w2')
        b.set(x, yb, 'w4' if x <= gx else 'w2')      # bargeboard
        b.set(x, yb + 1, 'w1')
    b.hline(48, 47, 49, 'w1')                         # tie beam
    b.hline(48, 48, 49, 'w0')
    # teal cross in a white roundel on the gable
    b.ellipse(gx + 0.5, 37.5, 6.5, 6.5, 't0')
    b.ellipse(gx + 0.5, 37.5, 5.5, 5.5, 'white')
    cross(b, gx, 37, 4, 3, 't2')
    b.hline(gx - 4, 36, 9, 't2')
    b.vline(gx + 1, 33, 9, 't1')
    b.hline(gx - 4, 38, 9, 't1')
    b.set(gx - 1, 33, 't3')
    b.set(gx - 4, 36, 't3')

    # --- sign on a timber board under the gable
    b.rect(46, 50, 52, 15, 'w1')
    b.hline(46, 50, 52, 'w3')
    sign_plate(b, 48, 51, 48, 12, 'white', 't1', 't3')
    for sx in (49, 94):                               # little sign lamps
        b.set(sx, 49, 's0')
        b.set(sx, 50, 'y2')

    # --- big canopy over the entrance, seen from above
    b.rect(38, 67, 72, 6, 't2')
    for xx in range(38, 110, 4):
        b.vline(xx, 67, 6, 't3')
    b.hline(38, 67, 72, 't3')
    b.vline(38, 67, 6, 't3')
    b.rect(38, 73, 72, 3, 'w2')                       # timber fascia
    b.hline(38, 73, 72, 'w4')
    b.hline(38, 75, 72, 'w1')
    b.rect(40, 76, 68, 2, 's4')                       # its shadow on the wall
    for lx in (50, 62, 82, 94):                       # downlights under the canopy
        b.set(lx, 76, 'y3')
    for px in (40, 104):                              # timber posts on stone footings
        b.rect(px, 76, 3, 44, 'w3')
        b.vline(px, 76, 44, 'w4')
        b.vline(px + 2, 76, 44, 'w1')
        b.rect(px - 1, 118, 5, 4, 'c3')
        b.hline(px - 1, 118, 5, 'white')

    # --- entrance: glazed doors with sidelights in a timber frame
    b.rect(58, 82, 28, 41, 'w1')
    b.rect(59, 83, 26, 40, 'w3')
    b.vline(59, 83, 40, 'w4')
    window(b, 60, 84, 3, 39, 'w2', GLASS_LT, mull='none', kind='door')
    window(b, 81, 84, 3, 39, 'w2', GLASS_LT, mull='none', kind='door')
    glass_doors(b, 63, 90, 18, 33, 's2', GLASS_LT)
    b.rect(63, 84, 18, 6, 's2')                       # transom with the clinic's hours strip
    b.rect(64, 85, 16, 4, 'u1')
    b.hline(64, 85, 16, 'u0')
    b.hline(66, 87, 12, 't3')
    b.panes.append((64, 85, 16, 4, 'door'))
    b.set(76, 104, 't2')                              # push plate decals
    b.set(67, 104, 't2')
    b.door = {'x': 72, 'y': H, 'w': 18, 'h': 36}
    lantern(b, 54, 86)
    # landing, then the ramp down to the right with rails, two steps on the left
    b.rect(56, 123, 32, 1, 'white')
    b.rect(56, 124, 32, 3, 'c3')
    b.hline(56, 126, 32, 'c2')
    for x in range(88, 112):
        top = 123 + int(round((x - 88) * 3 / 23.0))
        b.set(x, top, 'white')
        for yy in range(top + 1, 127):
            b.set(x, yy, 'c3')
        b.set(x, 126, 'c2')
    rail(b, 87, 123, 111, 126, post_every=6, height=7)
    for i in range(2):                                # steps on the left
        y = 123 + i * 2
        b.rect(50 - i * 3, y, 6 + i * 3, 2, 'c4')
        b.hline(50 - i * 3, y, 6 + i * 3, 'white')
    b.vline(55, 117, 6, 's1')                         # short rail by the steps
    b.set(55, 116, 's4')

    # --- windows on the main block: tall timber-framed with stone sills
    window(b, 44, 82, 11, 28, 'w2', GLASS_LT, mull='h', sill='c4', sill_shadow='c2',
           curtain=('t3', 't2'))
    window(b, 89, 82, 11, 28, 'w2', GLASS_LT, mull='h', sill='c4', sill_shadow='c2')
    b.set(91, 100, 'k1')                              # a toy giraffe on the waiting-room sill
    b.set(91, 99, 'y2')
    b.set(92, 99, 'y2')
    # a high clerestory strip on the main wall
    for wx in (36, 102):
        window(b, wx, 54, 6, 10, 'w2', GLASS_LT, mull='none', sill='c4')

    # --- pharmacy wing: pickup window with hood, Rx plate, counter and call button
    b.rect(3, 54, 15, 9, 't1')                        # Rx plate
    b.hline(3, 54, 15, 't2')
    b.hline(3, 62, 15, 't0')
    rx_mark = ['###...',
               '#..#..',
               '###.#.#',
               '#.#..#.',
               '#..##.#']
    b.map(5, 56, rx_mark, {'#': 'white'})
    b.set(21, 57, 's0')                               # blade bracket with a small lit cross
    b.rect(21, 53, 10, 10, 't2')
    b.frame(21, 53, 10, 10, 't0')
    b.hline(22, 54, 8, 't3')
    cross(b, 26, 58, 3, 3, 'white')
    b.rect(2, 66, 26, 3, 't1')                        # hood over the pickup window
    b.hline(2, 66, 26, 't3')
    b.hline(2, 68, 26, 't0')
    b.rect(3, 69, 24, 1, 'w1')
    window(b, 4, 70, 22, 20, 'w1', GLASS_LT, mull='v', kind='win')
    b.rect(14, 81, 2, 9, 'w1')                        # pass-through drawer
    b.rect(2, 90, 26, 3, 'c4')                        # counter
    b.hline(2, 90, 26, 'white')
    b.hline(2, 92, 26, 'c2')
    b.set(24, 89, 'r3')                               # call bell
    b.set(24, 88, 's4')
    b.rect(5, 85, 4, 4, 'c4')                         # a paper bag waiting on the shelf
    b.hline(5, 85, 4, 'white')
    # queue line marker posts and bike rack in front of the wing
    for hx in (4, 14, 24):                            # bike hoops
        b.frame(hx, 113, 7, 9, 's2')
        b.hline(hx, 113, 7, 's4')
        b.vline(hx + 6, 113, 9, 's1')
    bike(b, 2, 113, frame='t1')
    bike(b, 16, 113, frame='r2')
    # planters with flowers by the clinic window and by the ramp
    box_planter(b, 42, 114, 14)
    shrub(b, 42, 113, 14, seed=2, flowers=['k1', 'y2', 'white'])
    box_planter(b, 90, 113, 14)
    shrub(b, 90, 112, 14, seed=5, flowers=['k1', 'r3'])
    ground_line(b)
    b.footprint = {'x': 0, 'y': 10, 'w': W, 'h': 114}
    return b


# ---------------------------------------------------------------- Summit ---
def summit():
    """Summit Health Plan: a stepped office block with blue glass bands and a mountain-peak crown."""
    W, H = 112, 144
    b = B(W, H)
    TX = 74                                            # the tower's left edge

    # --- low block roof (left): solar array
    parapet_roof(b, 0, 34, TX + 2, 24, surface=('s1', 's2', 's3'), seed=6)
    for row, py in enumerate((38, 45)):
        for px in range(5, TX - 8, 13):
            b.rect(px, py, 11, 5, 'u1')
            b.hline(px, py, 11, 'u3')                  # tilted top edge catches the light
            b.vline(px + 4, py + 1, 4, 'u0')
            b.vline(px + 8, py + 1, 4, 'u0')
            b.hline(px, py + 3, 11, 'u0')
            b.set(px + 1, py + 1, 'u4')
            b.hline(px, py + 5, 11, 's0')              # shadow behind the panel
    b.rect(64, 37, 6, 5, 's4')                         # roof hatch
    b.hline(64, 37, 6, 's5')
    b.hline(64, 41, 6, 's1')

    # --- tower roof and crown
    parapet_roof(b, TX, 16, W - TX, 14, surface=('s1', 's2', 's3'), seed=8)
    # crown: a teal mountain-peak screen standing on the front parapet (the brand as a roofline)
    def ridge_y(x):
        """Top of the crown at column x: big peak at TX+14, smaller one at TX+28."""
        return min(2 + abs(x - (TX + 14)) * 1.6, 7 + abs(x - (TX + 28)) * 1.5)
    for x in range(TX + 2, W - 2):
        yt = int(round(ridge_y(x)))
        if yt >= 26:
            continue
        for yy in range(yt, 27):
            left_face = (x < TX + 14) or (TX + 21 < x < TX + 28)
            c = 't2' if left_face else 't1'
            if yy - yt < (5 if abs(x - (TX + 14)) < 5 else 3) and yt < 14:
                c = 'white' if left_face else 's4'       # snow
            b.set(x, yy, c)
        b.set(x, yt, 'white' if (x <= TX + 14 or TX + 21 < x <= TX + 28) else 't0')
    for x in range(TX + 2, W - 2):                     # steel base rail the screen stands on
        b.set(x, 26, 's3')
        b.set(x, 27, 's1')
    b.set(TX + 14, 1, 'r3')                            # aircraft light on the summit
    b.set(TX + 14, 0, 's1')
    # --- tower face above the low block: stone with the logo
    stone(b, TX, 30, W - TX, 26, seed=9, bh=6, bw=12)
    b.vline(TX, 30, 26, 'white')
    b.vline(W - 1, 30, 114, 'c2')
    # logo: two peaks, the big one snow-capped, over a blue bar
    lx, ly = TX + 6, 33
    b.rect(lx - 1, ly - 1, 28, 19, 'u0')
    b.rect(lx, ly, 26, 17, 'u1')
    b.hline(lx, ly, 26, 'u2')
    for i in range(12):                                # big peak
        b.hline(lx + 11 - i, ly + 2 + i, 2 * i + 1, 't2' if i < 9 else 't1')
        b.set(lx + 11 - i, ly + 2 + i, 't3')
    for i in range(8):                                 # small peak behind on the right
        for xx in range(lx + 19 - i, lx + 20 + i):
            if b.name(xx, ly + 6 + i) in ('u1', 'u2'):
                b.set(xx, ly + 6 + i, 't1')
    for i in range(4):                                 # snow cap
        b.hline(lx + 11 - i, ly + 2 + i, 2 * i + 1, 'white')
    b.set(lx + 10, ly + 6, 'white')
    b.set(lx + 13, ly + 6, 'white')
    b.hline(lx + 1, ly + 14, 24, 'u3')
    b.hline(lx + 1, ly + 15, 24, 'u2')

    # --- office floors: glass bands between stone spandrels, across both blocks
    top = 58
    for fl in range(3):
        y = top + fl * 16
        stone(b, 0, y - 4, W, 4, seed=fl, bh=4, bw=10)
        b.hline(0, y - 4, W, 'white')
        b.rect(0, y, W, 12, 'u1')
        b.hline(0, y, W, 'u0')                         # recess shadow under the spandrel
        for xx in range(W):                            # sky reflections sweep across the band
            for yy in range(y + 1, y + 12):
                d = xx + (y + 12 - yy) * 1.2 + fl * 9
                if 18 < d % 46 < 25 or 33 < d % 46 < 35:
                    b.set(xx, yy, 'u3' if 18 < d % 46 < 25 else 'u2')
        for xx in range(0, W, 9):                      # mullions
            b.vline(xx, y, 12, 's4')
            b.vline(min(W - 1, xx + 1), y + 1, 11, 'u0')
            if xx + 9 <= W:
                b.panes.append((xx + 2, y + 1, 7, 11, 'win'))
        b.hline(0, y + 11, W, 's3')                    # sill
        b.vline(TX, y, 12, 's5')                       # the tower's edge reads through the bands
    # a person and a plant in the glass
    b.rect(20, 79, 2, 3, 'ink2')
    b.rect(20, 77, 2, 2, 'w2')
    for fl in range(3):                                # the tower's bands get white fins: it steps forward
        y = top + fl * 16
        for xx in range(TX + 7, W - 2, 6):
            b.vline(xx, y, 12, 'white')
            b.vline(xx + 1, y + 1, 11, 's3')

    # --- tower edge fin (vertical stone pier down the corner)
    b.rect(TX, 54, 3, 52, 'c4')
    b.vline(TX, 54, 52, 'white')
    b.vline(TX + 2, 54, 52, 'c2')

    # --- ground floor: stone band with the sign, glazed lobby, member-services canopy
    y0 = 102
    stone(b, 0, y0, W, 40, seed=12, bh=6, bw=16)
    b.hline(0, y0, W, 'white')
    sign_plate(b, 30, y0 + 3, 52, 12, 'u0', 'ink2', 'u3')
    # little mountain marks either end of the sign
    for mx in (24, 87):
        for i in range(4):
            b.hline(mx - i, y0 + 6 + i, 2 * i + 1, 't2')
        b.set(mx, y0 + 6, 'white')
    # lobby glazing between stone piers
    for gx0, gw in ((3, 22), (87, 22)):
        window(b, gx0, 121, gw, 18, 'c2', GLASS, mull='v', sill='white', sill_shadow='c2')
    b.rect(28, 117, 56, 24, 'c2')                      # entrance recess
    b.hline(28, 117, 56, 'c0')
    b.vline(28, 117, 24, 'c0')
    window(b, 30, 123, 12, 18, 's3', GLASS, mull='h', kind='door')
    window(b, 70, 123, 12, 18, 's3', GLASS, mull='h', kind='door')
    glass_doors(b, 44, 122, 24, 19, 's3', GLASS)
    b.door = {'x': 56, 'y': H, 'w': 24, 'h': 22}
    # cantilever canopy: lit top, dark blue soffit with downlights
    b.rect(26, 116, 60, 3, 's4')
    b.hline(26, 116, 60, 'white')
    b.hline(26, 118, 60, 'u0')
    b.rect(28, 119, 56, 1, 'u0')
    for lx in (36, 50, 62, 76):
        b.set(lx, 119, 'y3')
    # member-services blade with a person-and-heart pictogram
    b.rect(84, 106, 7, 9, 't1')
    b.frame(84, 106, 7, 9, 't0')
    b.rect(86, 107, 3, 2, 'white')                     # head
    b.rect(85, 110, 5, 3, 'white')                     # shoulders
    b.set(87, 111, 'k0')                               # heart
    # step, planters, bench
    b.rect(40, 141, 32, 2, 'white')
    b.hline(40, 142, 32, 'c3')
    for px in (2, 90):
        box_planter(b, px, 135, 20, h=6, face='c3', top='c4', lo='c1')
        shrub(b, px, 134, 20, seed=px)
    ground_line(b)
    b.footprint = {'x': 0, 'y': 14, 'w': W, 'h': 126}
    return b


# -------------------------------------------------------------- Halvorsen ---
def halvorsen():
    """Halvorsen Health Research: lab block with fume-hood stacks, a glass atrium holding a DNA helix."""
    W, H = 112, 140
    b = B(W, H)
    AX = 38                                            # atrium | lab block

    # --- lab block roof with mechanical run and exhaust stacks
    parapet_roof(b, AX - 2, 18, W - AX + 2, 24, surface=('s1', 's2', 's3'), seed=3)
    dx0, dw = AX + 4, W - AX - 10                      # round duct run feeding the stacks
    for k, c in enumerate(('s5', 's4', 's4', 's3', 's2', 's1')):
        b.hline(dx0, 29 + k, dw, c)
    b.hline(dx0, 35, dw, 's0')                         # its shadow on the roof
    for xx in range(dx0 + 3, dx0 + dw, 8):             # clamp rings and supports
        b.vline(xx, 29, 6, 's2')
        b.set(xx, 29, 's4')
        b.set(xx, 36, 's1')
    stacks = [(AX + 10, 2), (AX + 22, 0), (AX + 34, 4), (AX + 46, 1), (AX + 58, 6)]
    for sx, top in stacks:
        b.rect(sx - 1, 27, 9, 4, 's2')                 # fan housing at the foot
        b.hline(sx - 1, 27, 9, 's4')
        b.rect(sx, top + 2, 6, 27 - top - 2, 's3')    # stack body
        b.vline(sx, top + 2, 27 - top - 2, 's5')
        b.vline(sx + 1, top + 2, 27 - top - 2, 's4')
        b.vline(sx + 5, top + 2, 27 - top - 2, 's1')
        b.hline(sx, top + 9, 6, 's2')                  # band clamps
        b.hline(sx, top + 16, 6, 's2')
        b.rect(sx - 1, top, 8, 3, 's4')                # flared mouth seen from above
        b.hline(sx - 1, top, 8, 's5')
        b.rect(sx + 1, top + 1, 4, 1, 'ink2')
        b.set(sx + 1, top + 2, 's1')
    b.rect(W - 13, 22, 9, 6, 's4')                     # rooftop access box
    b.hline(W - 13, 22, 9, 'white')
    b.vline(W - 5, 22, 6, 's2')

    # --- atrium: lower, sloped glass roof seen from above, full-height glass front
    b.rect(0, 44, AX, 16, 's4')
    b.hline(0, 44, AX, 'white')
    for yy in range(45, 58):
        b.hline(1, yy, AX - 2, 'u2' if (yy - 45) % 4 else 's4')
    for xx in range(1, AX - 1, 6):
        b.vline(xx, 45, 13, 's4')
    for yy in range(46, 57):                           # sky glint across the glass roof
        xx = 6 + (57 - yy) * 2
        if xx < AX - 2:
            b.set(xx, yy, 'u4')
            b.set(xx + 1, yy, 'u3')
    b.panes.append((2, 46, AX - 4, 11, 'roof'))
    b.rect(0, 58, AX, 3, 's3')
    b.hline(0, 58, AX, 'white')
    b.hline(0, 60, AX, 's1')
    # glass curtain wall
    gx, gy, gw, gh = 2, 61, AX - 2, 75
    b.rect(gx - 2, gy, gw + 2, gh, 's4')
    b.rect(gx, gy, gw - 1, gh, 'u1')
    b.hline(gx, gy, gw - 1, 'u0')
    for yy in range(gy, gy + gh):                      # interior depth: floor slabs and back wall tint
        for xx in range(gx, gx + gw - 1):
            d = (xx - gx) + (gy + gh - yy) * 0.7
            if 26 < d % 52 < 33:
                b.set(xx, yy, 'u2')
    for sy in (gy + 24, gy + 48):                      # bridges between floors
        b.rect(gx, sy, gw - 1, 2, 's2')
        b.hline(gx, sy, gw - 1, 's3')
        for xx in range(gx, gx + gw - 1, 3):
            b.set(xx, sy - 2, 's3')
        b.hline(gx, sy - 3, gw - 1, 's3')
    # DNA helix sculpture hanging through the atrium
    import math
    hx = gx + 14
    for yy in range(gy + 3, gy + gh - 18):
        t = (yy - gy) / 5.0
        a = int(round(hx + 6 * math.sin(t)))
        c = int(round(hx - 6 * math.sin(t)))
        front_a = math.cos(t) > 0
        if (yy - gy) % 3 == 0:                         # base-pair rungs
            for xx in range(min(a, c), max(a, c) + 1):
                b.set(xx, yy, 'k1' if (xx + yy) % 4 < 2 else 'y2')
        b.set(c, yy, 't1' if front_a else 't3')
        b.set(a, yy, 't3' if front_a else 't1')
        b.set(a + (1 if front_a else 0), yy, 'white' if front_a else 't2')
    b.vline(hx, gy, 3, 's3')                           # hanger
    # atrium tree
    b.rect(gx + 27, gy + 58, 2, 12, 'w1')
    blob(b.cv, [(gx + 26, gy + 54, 4.5), (gx + 31, gy + 52, 4), (gx + 28, gy + 49, 4)],
         ['g1', 'g2', 'g3', 'g4'], cuts=(-0.3, 0.1, 0.5), wl=0.9)
    # mullion grid over everything
    for xx in range(gx, gx + gw, 9):
        b.vline(xx, gy, gh, 's4')
    for yy in range(gy + 12, gy + gh, 12):
        b.hline(gx, yy, gw - 1, 's4')
    for xx in range(gx + 1, gx + gw - 2, 9):
        for yy in range(gy + 1, gy + gh - 14, 12):
            b.panes.append((xx, yy, 8, 11, 'win'))
    b.vline(AX - 1, gy, gh, 's2')

    # --- lab block facade: pale stone with deep window bays and vertical fins
    stone(b, AX, 42, W - AX, 94, seed=7, bh=6, bw=14)
    b.vline(AX, 42, 94, 'white')
    b.vline(W - 1, 42, 94, 'c2')
    for fl, wy in enumerate((48, 70)):
        b.rect(AX + 3, wy - 1, W - AX - 6, 17, 'c2')   # deep recess
        window(b, AX + 4, wy, W - AX - 8, 15, 's3', GLASS, mull='v', kind='win')
        b.panes = [p for p in b.panes if p[1] != wy + 1]
        for xx in range(AX + 8, W - 8, 6):
            b.panes.append((xx, wy + 1, 4, 13, 'win'))
        for xx in range(AX + 6, W - 6, 6):             # sun-shading fins
            b.rect(xx, wy - 2, 2, 19, 'white')
            b.vline(xx + 1, wy - 2, 19, 'c3')
            b.set(xx + 2, wy + 15, 'c2')
        # lab benches with glassware behind the glass
        b.hline(AX + 5, wy + 11, W - AX - 10, 's4')
        for k, xx in enumerate(range(AX + 8, W - 8, 9)):
            b.set(xx, wy + 10, ['t3', 'y2', 'k1', 'u4'][k % 4])
            b.set(xx + 1, wy + 9, 't3')
        b.rect(AX + 3, wy + 16, W - AX - 6, 2, 'white')    # sill
        b.hline(AX + 3, wy + 17, W - AX - 6, 'c2')
    # stone sign band
    b.rect(AX, 90, W - AX, 18, 'c3')
    b.hline(AX, 90, W - AX, 'white')
    b.hline(AX, 107, W - AX, 'c1')
    sign_plate(b, AX + 10, 93, 54, 12, 't0', 'ink2', 't2')
    # small helix glyph on the band, as the logo
    for i in range(12):
        yy = 93 + i
        s = [0, 1, 2, 2, 1, 0, -1, -2, -2, -1, 0, 1][i]
        if abs(s) == 2 or s == 1:
            b.hline(AX + 5 - abs(s), yy, 2 * abs(s) + 1, 'k1' if i % 2 else 'y2')
        b.set(AX + 5 + s, yy, 't1')
        b.set(AX + 5 - s, yy, 't2')
    # ground floor: lab windows and the sample-delivery bay
    window(b, AX + 4, 111, 22, 20, 's3', GLASS, mull='v', sill='white', sill_shadow='c2')
    bx = 72
    b.rect(bx, 108, 37, 3, 'y1')                       # bay hood with hazard edge
    for xx in range(bx, bx + 37, 4):
        b.rect(xx, 110, 2, 1, 'ink2')
    b.hline(bx, 108, 37, 'y2')
    b.rect(bx + 2, 111, 33, 22, 's0')
    for yy in range(112, 131, 2):                      # roller shutter, half raised on a cool box
        b.hline(bx + 3, yy, 31, 's3')
        b.hline(bx + 3, yy + 1, 31, 's2')
    b.rect(bx + 3, 124, 31, 9, 'ink2')
    b.rect(bx + 8, 126, 10, 7, 'white')                # sample cooler with a teal lid
    b.rect(bx + 8, 125, 10, 2, 't2')
    b.hline(bx + 8, 125, 10, 't3')
    b.vline(bx + 17, 126, 7, 's4')
    cross(b, bx + 12, 129, 1, 1, 'r2')
    b.rect(bx + 21, 128, 6, 5, 'w3')                   # parcel
    b.hline(bx + 21, 128, 6, 'w4')
    b.vline(bx + 24, 128, 5, 'w1')
    b.set(bx + 30, 118, 'r3')                          # bay status light
    b.set(bx + 30, 117, 's0')
    b.rect(bx, 133, 37, 3, 's3')                       # dock edge
    b.hline(bx, 133, 37, 's5')
    for xx in (bx, bx + 35):                           # bollards
        b.rect(xx, 126, 2, 9, 'y2')
        b.hline(xx, 129, 2, 'ink2')
        b.hline(xx, 132, 2, 'ink2')
        b.set(xx + 1, 126, 'y1')
    b.rect(bx + 30, 104, 6, 4, 't1')                   # small "samples" pictogram plate
    b.set(bx + 32, 105, 'white')
    b.set(bx + 33, 106, 'white')

    # --- atrium entrance: glass doors under a thin canopy
    glass_doors(b, 10, 116, 18, 21, 's3', GLASS_LT)
    b.rect(6, 112, 26, 3, 's4')
    b.hline(6, 112, 26, 'white')
    b.hline(6, 114, 26, 's1')
    b.set(12, 115, 'y3')
    b.set(25, 115, 'y3')
    b.rect(8, 137, 22, 1, 'white')
    b.rect(6, 138, 26, 1, 'c3')
    b.door = {'x': 19, 'y': H, 'w': 18, 'h': 24}
    # hedge along the lab front and a bench
    box_planter(b, AX + 2, 131, 28, h=5)
    shrub(b, AX + 2, 130, 28, seed=4)
    b.rect(0, 136, AX, 3, 'c3')
    b.hline(0, 136, AX, 'c4')
    b.rect(8, 136, 22, 1, 'white')
    ground_line(b)
    b.footprint = {'x': 0, 'y': 12, 'w': W, 'h': 126}
    return b


# -------------------------------------------------------------- Ridgeview ---
def ridgeview():
    """Ridgeview Health System: the hospital, tallest on Health Row, helipad on top, emergency bay."""
    W, H = 112, 176
    b = B(W, H)
    TW = 80                                            # tower width; the emergency wing sits right of it

    # --- tower roof, helipad deck on struts above it
    parapet_roof(b, 0, 14, TW, 26, surface=('s1', 's2', 's3'), rim='white', rim_hi='white', rim_lo='s3', seed=2)
    b.rect(2, 34, 10, 2, 's1')                         # struts' shadow line on the roof
    cx, cy = 40, 13
    for sx in (16, 30, 50, 64):                        # struts
        b.rect(sx, 20, 2, 16, 's2')
        b.vline(sx, 20, 16, 's4')
        b.set(sx + 1, 35, 's0')
    for k in range(12):                                # diagonal bracing
        b.set(18 + k, 24 + k // 2, 's1')
        b.set(63 - k, 24 + k // 2, 's1')
    # octagonal deck: front edge, then the surface
    oct_pts = []
    for yy in range(0, 26):
        dy = abs(yy + 0.5 - cy)
        half = 34 - max(0, dy - 6) * 2.4
        if half <= 0:
            continue
        oct_pts.append((yy, int(cx - half), int(cx + half)))
    for yy, xa, xb in oct_pts:
        if yy + 3 < 30:
            b.hline(xa, yy + 3, xb - xa, 's1')         # deck thickness
            b.hline(xa, yy + 2, xb - xa, 's2')
    for xx in range(4, 77, 2):                         # safety net hint under the edge
        if b.name(xx, 28) == 's1':
            b.set(xx, 29, 'ink2')
    for yy, xa, xb in oct_pts:
        b.hline(xa, yy, xb - xa, 's1')
        b.set(xa, yy, 's3')
    for yy, xa, xb in oct_pts:                         # landing circle and the H, from above
        for xx in range(xa + 1, xb - 1):
            dx, dy = (xx + 0.5 - cx) / 22.0, (yy + 0.5 - cy) / 9.0
            d = dx * dx + dy * dy
            if 0.78 < d <= 1.0:
                b.set(xx, yy, 'y2')
    b.hline(oct_pts[0][1], oct_pts[0][0], oct_pts[0][2] - oct_pts[0][1], 's2')
    hmark = ['##....##', '##....##', '##....##', '########', '########', '##....##', '##....##', '##....##']
    b.map(cx - 4, cy - 4, hmark, {'#': 'white'})
    for (lx, ly) in ((10, 8), (70, 8), (10, 18), (70, 18), (40, 1), (40, 24)):   # edge lights
        b.set(lx, ly, 'u4')
    for (lx, ly) in ((10, 8), (70, 8), (40, 1)):
        b.panes.append((lx, ly, 1, 1, 'roof'))
    # windsock on the corner
    b.vline(76, 6, 18, 's3')
    b.set(76, 5, 'r3')
    for i, c in enumerate(['r2', 'r2', 'white', 'white', 'r2', 'r2', 'white']):
        b.vline(77 + i, 7 + i // 3, 3 - i // 4, c)

    # --- tower facade: white, a red band with the cross, a grid of windows
    plaster(b, 0, 40, TW, 136, 'white', 's5', seed=4)
    b.vline(0, 40, 136, 'white')
    b.vline(TW - 3, 40, 86, 's5')                      # the shaded right return of the tower
    b.vline(TW - 2, 40, 86, 's5')
    b.vline(TW - 1, 40, 104, 's4')
    b.rect(0, 40, TW, 12, 'r2')                        # red band
    b.hline(0, 40, TW, 'r3')
    b.hline(0, 51, TW, 'r1')
    b.hline(0, 52, TW, 's4')
    b.rect(31, 38, 18, 16, 'white')                    # white panel with the red cross
    b.frame(31, 38, 18, 16, 's4')
    b.hline(31, 38, 18, 'white')
    cross(b, 40, 46, 5, 4, 'r2')
    b.hline(35, 44, 4, 'r3')
    b.vline(38, 41, 3, 'r3')
    for xx in range(4, 28, 6):                         # band joints
        b.vline(xx, 41, 10, 'r1')
    for xx in range(54, TW - 2, 6):
        b.vline(xx, 41, 10, 'r1')
    # window grid: 6 floors x 6 bays, pilasters between pairs
    r = Rng(19)
    for fl in range(5):
        wy = 57 + fl * 14
        b.hline(0, wy + 12, TW, 's5')                  # floor line
        for i in range(6):
            wx = 4 + i * 12 + (2 if i >= 3 else 0)
            window(b, wx, wy, 9, 10, 's3', GLASS_LT, mull='v', sill='s4',
                   curtain=r.pick([('t3', 't2'), None, None, ('c4', 'c3'), None]))
    for px in (26, 52):                                # pilasters
        b.rect(px, 54, 2, 72, 's5')
        b.vline(px + 1, 54, 72, 's4')

    # --- emergency wing (right): lower roof with plant, then the bay
    parapet_roof(b, TW - 2, 104, W - TW + 2, 20, surface=('s1', 's2', 's3'), rim='white', rim_hi='white', rim_lo='s3',
                 seed=7)
    hvac(b, TW + 6, 108)
    vent(b, TW + 23, 110)
    b.vline(TW - 2, 104, 20, 's4')
    plaster(b, TW - 2, 124, W - TW + 2, 52, 'white', 's5', seed=8)
    b.vline(TW - 2, 124, 52, 's4')
    b.vline(W - 2, 124, 15, 's5')
    b.vline(W - 1, 124, 15, 's4')
    window(b, TW + 3, 127, 12, 9, 's3', GLASS_LT, mull='v', sill='s4')
    window(b, TW + 18, 127, 12, 9, 's3', GLASS_LT, mull='v', sill='s4')
    # emergency canopy: lit top, red EMERGENCY band, posts
    b.rect(TW - 4, 139, W - TW + 4, 4, 's4')
    b.hline(TW - 4, 139, W - TW + 4, 'white')
    b.rect(TW - 4, 143, W - TW + 4, 6, 'r2')
    b.hline(TW - 4, 143, W - TW + 4, 'r3')
    b.hline(TW - 4, 148, W - TW + 4, 'r1')
    for xx in range(TW, W - 3, 3):                     # the lettering, as a light strip
        b.rect(xx, 145, 2, 2, 'white')
    b.rect(TW - 2, 149, W - TW + 2, 1, 's3')
    for xx in (TW - 3, W - 3):
        b.rect(xx, 149, 2, 24, 's4')
        b.vline(xx + 1, 149, 24, 's2')
    # emergency sliding doors behind the bay
    window(b, TW + 3, 151, 22, 18, 's3', GLASS_LT, mull='v', kind='door')
    b.rect(TW - 1, 169, W - TW, 4, 's3')               # kerb
    b.hline(TW - 1, 169, W - TW, 's5')
    # ambulance nosed into the bay
    ax, ay = TW + 6, 160
    b.rect(ax, ay, 22, 12, 'white')
    b.hline(ax, ay, 22, 's5')
    b.rect(ax, ay + 6, 22, 2, 'r2')
    b.rect(ax + 16, ay + 2, 5, 4, 'u1')                # cab window
    b.set(ax + 19, ay + 3, 'u4')
    b.rect(ax + 6, ay - 1, 6, 1, 'u2')                 # light bar
    b.set(ax + 6, ay - 1, 'r3')
    cross(b, ax + 7, ay + 3, 1, 1, 'r2')
    for wx in (ax + 3, ax + 16):
        b.rect(wx, ay + 10, 4, 3, 'ink2')
        b.set(wx + 1, ay + 11, 's2')
    b.vline(ax + 21, ay + 1, 9, 's4')

    # --- main entrance at the tower's foot: a stone base, the sign, a canopy and a tall glazed lobby
    stone(b, 0, 126, TW - 2, 49, seed=3, bh=6, bw=12)
    b.rect(0, 126, TW - 2, 2, 's4')
    b.hline(0, 126, TW - 2, 'white')
    b.rect(11, 129, 58, 16, 'r1')
    b.hline(11, 129, 58, 'r2')
    sign_plate(b, 13, 131, 54, 12, 'white', 'r2', 'r3')
    # the lobby sits right of the tower's middle, so the door lines up with the street's crossing (citymap MARKET)
    E = 16
    b.rect(18 + E, 147, 44, 3, 's4')                   # entrance canopy
    b.hline(18 + E, 147, 44, 'white')
    b.hline(18 + E, 149, 44, 's2')
    for lx in (20, 30, 50, 58):
        b.set(lx + E, 150, 'y3')
    b.rect(22 + E, 151, 36, 22, 's2')                  # lobby recess
    b.hline(22 + E, 151, 36, 's1')
    b.vline(22 + E, 151, 22, 's1')
    window(b, 24 + E, 152, 4, 21, 's3', GLASS_LT, mull='none', kind='door')
    window(b, 52 + E, 152, 4, 21, 's3', GLASS_LT, mull='none', kind='door')
    glass_doors(b, 29 + E, 152, 22, 21, 's3', GLASS_LT)
    b.door = {'x': 40 + E, 'y': H, 'w': 22, 'h': 24}
    for wx in (3, 18):
        window(b, wx, 152, 12, 17, 's3', GLASS_LT, mull='h', sill='white', sill_shadow='c2')
    lantern(b, 34, 155)
    lantern(b, 75, 155)
    b.rect(22 + E, 173, 36, 1, 'white')
    b.rect(20 + E, 174, 40, 1, 'c3')
    box_planter(b, 2, 169, 17, h=5)
    shrub(b, 2, 168, 17, seed=8, flowers=['k1', 'white'])
    ground_line(b)
    b.footprint = {'x': 0, 'y': 20, 'w': W, 'h': 154}
    return b


COMPANY_STYLES = [('co_brightwater', brightwater), ('co_summit', summit), ('co_halvorsen', halvorsen),
                  ('co_ridgeview', ridgeview)]
