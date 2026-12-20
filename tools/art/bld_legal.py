"""Legal Lane: one building per law firm (docs/BUILDINGS_PLAN.md).

- co_corranvale: Corran & Vale LLP, a 240-lawyer corporate firm. Glass-and-steel tower on a polished granite podium,
  a bronze blade fin that rises past the setback crown, a revolving door under a steel canopy, the firm's initials
  on the lobby wall, a window cleaner's cradle on the curtain wall.
- co_ashbykerr: Ashby Kerr LLP, a litigation firm. Brownstone with a full-height bay window that ends in a slate
  turret, a carved hood over the door at the top of heavy stone steps with cheek walls, iron lanterns, the firm's
  name carved in the frieze, and a lower red-brick service wing whose side door has banker's boxes stacked by it.

Both 96 wide (the Legal Lane lot), lit from the upper left, palette colours only.
"""
import math

from buildings import B, window, entrance, sign_plate, ground_line, flat_roof, vent
from pix import Rng, blob

GREEN = ['g1', 'g2', 'g3', 'g4']


# ------------------------------------------------------------------ shared ---
def lantern(b, x, y, arm=None):
    """Iron carriage lantern, 5 wide x 9 tall, top-left at (x, y). arm = 'l'/'r' adds a wall bracket on that side."""
    b.rect(x + 1, y, 3, 1, 'ink')          # finial cap
    b.set(x + 2, y - 1, 'ink')
    b.rect(x, y + 1, 5, 1, 'ink2')         # hood
    b.set(x, y + 1, 's0')
    b.rect(x, y + 2, 5, 5, 'ink')          # cage
    b.rect(x + 1, y + 2, 3, 4, 'y3')       # glass, glow
    b.set(x + 1, y + 2, 'y2')
    b.vline(x + 3, y + 2, 4, 'y2')
    b.set(x + 2, y + 3, 'white')           # the flame
    b.rect(x + 1, y + 7, 3, 1, 'ink2')     # base
    b.set(x + 2, y + 8, 'ink')
    if arm == 'l':
        b.hline(x - 3, y + 4, 3, 'ink')
        b.set(x - 2, y + 5, 'ink')
        b.set(x - 3, y + 6, 'ink')
    elif arm == 'r':
        b.hline(x + 5, y + 4, 3, 'ink')
        b.set(x + 6, y + 5, 'ink')
        b.set(x + 7, y + 6, 'ink')
    b.panes.append((x + 1, y + 2, 3, 4, 'door'))


# ---------------------------------------------------------- Corran & Vale ---
def corranvale():
    W, H = 96, 160
    b = B(W, H)
    r = Rng(41)
    T0, T1 = 12, 84          # tower shaft x range
    C0, C1 = 26, 68          # setback crown x range
    FX = 57                  # bronze fin, 5 px wide (FX..FX+4)

    # podium roof (seen from above): green roof terraces either side of the tower
    b.rect(0, 98, W, 14, 's1')
    b.hline(0, 98, W, 's3')
    b.hline(0, 99, W, 's2')
    b.vline(0, 98, 14, 's3')
    b.vline(W - 1, 98, 14, 's0')
    for x0 in (2, 85):
        b.rect(x0, 101, 9, 6, 'g0')
        blob(b.cv, [(x0 + 2, 104, 2.6), (x0 + 5, 103, 2.8), (x0 + 7.5, 105, 2.2)], GREEN, cuts=(-0.3, 0.1, 0.5), wl=0.9)
    vent(b, 85, 99)
    # podium coping (polished granite edge)
    b.rect(0, 108, W, 4, 's0')
    b.hline(0, 108, W, 's2')
    b.hline(0, 109, W, 's1')
    b.hline(0, 111, W, 'ink')

    # setback terrace at the crown's foot, then the crown
    b.rect(T0, 36, T1 - T0, 14, 's2')
    b.hline(T0, 36, T1 - T0, 's4')
    b.vline(T0, 36, 14, 's4')
    b.vline(T1 - 1, 36, 14, 's1')
    for xx in range(T0 + 4, T1 - 2, 6):          # paving joints
        b.vline(xx, 38, 8, 's3')
    for x0, x1 in ((T0 + 2, C0 - 1), (C1 + 1, T1 - 2)):
        blob(b.cv, [(x0 + 3, 41, 2.6), (x1 - 4, 42, 2.4)], GREEN, cuts=(-0.3, 0.1, 0.5), wl=0.9)
    b.hline(T0, 47, T1 - T0, 'u4')                 # glass balustrade on the terrace edge
    b.hline(T0, 48, T1 - T0, 's3')
    b.hline(T0, 49, T1 - T0, 's0')

    # crown roof: plant screen, maintenance rail, antenna
    CY = 12
    b.rect(C0, CY, C1 - C0, 14, 's2')
    b.hline(C0, CY, C1 - C0, 's4')
    b.vline(C0, CY, 14, 's4')
    b.vline(C1 - 1, CY, 14, 's1')
    b.rect(C0 + 2, CY + 2, C1 - C0 - 4, 9, 's1')
    b.hline(C0 + 2, CY + 2, C1 - C0 - 4, 's0')
    b.vline(C0 + 2, CY + 2, 9, 's0')
    for xx in range(C0 + 4, C0 + 20, 2):          # louvred plant screen
        b.vline(xx, CY + 4, 5, 's3')
        b.vline(xx + 1, CY + 4, 5, 's0')
    b.hline(C0 + 4, CY + 3, 16, 's4')
    b.hline(C0 + 4, CY + 9, 16, 'ink2')
    b.hline(C0 + 2, CY + 10, C1 - C0 - 4, 's3')    # maintenance rail
    b.rect(C0 + 24, CY + 7, 7, 3, 'y1')             # the cradle's trolley, parked
    b.hline(C0 + 24, CY + 7, 7, 'y2')
    b.vline(C0 + 28, CY + 3, 4, 's3')
    b.hline(C0 + 26, CY + 3, 6, 's3')
    b.vline(C0 + 6, 2, CY + 2, 's0')                # antenna
    b.hline(C0 + 5, 5, 3, 's1')
    b.set(C0 + 6, 2, 'r3')
    b.rect(C0, CY + 12, C1 - C0, 2, 's3')           # crown coping
    b.hline(C0, CY + 12, C1 - C0, 's5')

    # crown: double-height glass lantern behind vertical louvres (glows at night)
    G0 = CY + 14
    b.rect(C0, G0, C1 - C0, 18, 'u1')
    for yy in range(G0, G0 + 18):
        for xx in range(C0, C1):
            d = (xx - C0) + (G0 + 18 - yy)
            if 14 < d < 22:
                b.set(xx, yy, 'u2')
    b.hline(C0, G0, C1 - C0, 'u0')
    for xx in range(C0 + 1, C1 - 1, 3):
        b.vline(xx, G0, 18, 's4')
        b.vline(xx + 1, G0, 18, 's2')
        if xx + 2 < C1 - 1 and not (FX - 1 <= xx + 2 <= FX + 5):
            b.panes.append((xx + 2, G0 + 1, 1, 16, 'roof'))
    b.vline(C0, G0, 18, 's5')
    b.vline(C1 - 1, G0, 18, 's1')
    b.hline(C0, G0 + 17, C1 - C0, 's1')

    # tower shaft: curtain wall, seven floors of 8 px; glass shaded as one sheet reflecting the sky
    TY = 50
    floors = list(range(TY, 106, 8))
    for yy in range(TY, 108):
        for xx in range(T0, T1):
            up = (108 - yy) / 58.0
            lx = (xx - T0) / float(T1 - T0)
            v = up * 0.55 + (1 - lx) * 0.5
            c = 'u0' if v < 0.22 else ('u1' if v < 0.55 else ('u2' if v < 0.88 else 'u3'))
            d = (xx - T0) * 1.0 + (108 - yy) * 0.75
            if 38 < d % 62 < 47:
                c = {'u0': 'u1', 'u1': 'u2', 'u2': 'u3', 'u3': 'u4'}[c]
            if 41 < d % 62 < 43:
                c = 'u4' if c in ('u3', 'u4') else 'u3'
            b.set(xx, yy, c)
    skyline = [9, 9, 9, 9, 9, 9, 13, 13, 13, 13, 13, 13, 13, 13, 6, 6, 6, 6, 6, 6, 6, 6, 6, 11, 11, 11, 11, 11, 18,
               18, 18, 18, 18, 18, 18, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 15, 15, 15, 15, 15, 15, 15, 15, 7, 7, 7, 7, 7, 7,
               7, 12, 12, 12, 12, 12, 12, 12, 12, 9, 9, 9, 9]
    darker = {'u1': 'u0', 'u2': 'u1', 'u3': 'u2', 'u4': 'u2', 'u0': 'u0'}
    for xx in range(T0, T1):                       # the street's rooftops reflected in the lowest floors
        for yy in range(106 - skyline[xx - T0], 106):
            n = b.cv.name(xx, yy)
            b.set(xx, yy, darker.get(n, n))
    for fy in floors:
        b.hline(T0, fy, T1 - T0, 's1')             # slab edge
        b.hline(T0, fy + 1, T1 - T0, 'u0')         # ceiling line inside
    for bx in range(T0, T1, 8):                    # mullions and bays
        b.vline(bx, TY, 58, 's1')
        for fy in floors:
            gx, gy = bx + 1, fy + 1
            if gx <= FX + 6 and gx + 6 >= FX:         # behind the fin: no lit pane, no clutter
                continue
            k = r.next()
            if k < 0.16:                              # blinds half down
                b.hline(gx, gy + 1, 7, 's3')
                b.hline(gx, gy + 2, 7, 's2')
            elif k < 0.28:                            # someone at a window
                px = gx + r.int(1, 5)
                b.set(px, gy + 4, 'w3')
                b.rect(px, gy + 5, 1, 2, 'ink2')
            elif k < 0.36:                            # a plant
                b.set(gx + 1, gy + 5, 'g2')
                b.set(gx + 2, gy + 4, 'g3')
                b.set(gx + 1, gy + 6, 'w1')
            b.panes.append((gx, gy + 1, 7, 6, 'win'))
    b.vline(T0, TY, 58, 's5')                      # lit corner
    b.vline(T0 + 1, TY, 58, 's3')
    b.vline(T1 - 1, TY, 58, 'ink2')                # shaded corner
    b.vline(T1 - 2, TY, 58, 's0')
    b.hline(T0, 106, T1 - T0, 's1')
    b.hline(T0, 107, T1 - T0, 'ink2')

    # window cleaner's cradle hanging from the crown rail
    cx, cy = 20, 74
    b.vline(cx + 1, 50, cy - 50, 's0')
    b.vline(cx + 9, 50, cy - 50, 's0')
    b.rect(cx, cy, 11, 4, 's4')
    b.hline(cx, cy, 11, 's5')
    b.hline(cx, cy + 3, 11, 's2')
    b.vline(cx, cy, 4, 's5')
    b.rect(cx + 3, cy - 3, 2, 3, 'u2')             # the cleaner: overalls, hard hat
    b.set(cx + 3, cy - 4, 'w3')
    b.hline(cx + 3, cy - 5, 2, 'y2')
    b.set(cx + 6, cy - 2, 's3')                    # squeegee pole
    b.set(cx + 7, cy - 3, 's3')
    b.hline(cx + 7, cy - 4, 2, 'ink2')

    # the bronze fin: one blade from above the crown down to the podium, with a cut top and a shadow to its right
    fin = ('w4', 'w3', 'w3', 'w2', 'w1')
    for i, c in enumerate(fin):
        for yy in range(i, 108):
            b.set(FX + i, yy, c)
    for yy in range(8, 108, 8):                    # panel joints
        b.hline(FX + 1, yy, 3, 'w2')
        b.set(FX, yy, 'w3')
    b.set(FX, 0, 'r3')                             # aviation light on the blade's tip
    b.set(FX + 1, 1, 'y2')
    shade = {'u1': 'u0', 'u2': 'u1', 'u3': 'u2', 'u4': 'u3', 's3': 's2', 's4': 's2', 's2': 's1', 's5': 's3', 's1': 's0'}
    for yy in range(G0, 108):
        if G0 + 18 <= yy < 50 and yy < 47:
            continue
        for k in (5, 6):
            if k == 6 and yy % 2:
                continue
            n = b.cv.name(FX + k, yy)
            b.set(FX + k, yy, shade.get(n, n))

    # podium: polished dark granite, big slabs with a mirror sheen
    b.rect(0, 112, W, 44, 's1')
    rv = Rng(77)
    for sx in range(0, W, 16):                     # each slab: a soft vertical gleam near its lit edge, faint veins
        b.vline(sx + 3, 114, 41, 's2')
        b.vline(sx + 4, 114, 12, 's2')
        b.set(sx + 3, 116, 's3')
        for _ in range(3):
            vx, vy = sx + rv.int(5, 14), rv.int(115, 152)
            b.set(vx, vy, 's0')
            b.set(vx + 1, vy + 1, 's0')
    for xx in range(0, W, 16):
        b.vline(xx, 112, 44, 's0')
        b.vline(xx + 1, 112, 44, 's2')
    b.hline(0, 112, W, 's3')
    b.hline(0, 113, W, 's2')
    b.hline(0, 128, W, 's0')
    b.hline(0, 129, W, 's2')
    b.vline(0, 112, 44, 's3')
    b.vline(W - 1, 112, 44, 's0')

    # sign: black glass in a bronze frame on the fascia
    sign_plate(b, 24, 114, 48, 12, 'w1', 'w3', 'w4')
    for sx in (24, 71):
        b.vline(sx, 116, 8, 'w3')

    # lobby glass either side of the drum: the firm's initials on a walnut wall, a reception desk, a visitor
    def lobby(x, w, initials):
        y, h = 133, 21
        b.rect(x, y, w, h, 's3')
        b.rect(x + 1, y + 1, w - 2, h - 2, 'w1')          # walnut back wall
        for xx in range(x + 2, x + w - 1, 3):
            b.vline(xx, y + 1, 9, 'w0')
        b.rect(x + 1, y + 10, w - 2, h - 11, 's0')        # floor seen through the glass
        b.hline(x + 1, y + 10, w - 2, 's1')
        b.rect(x + 1, y + 1, w - 2, 1, 'y3')              # cove light
        if initials:
            ix = x + w // 2 - 4                           # bronze "CV"
            b.map(ix, y + 3, ['ww.w.w',
                              'w..w.w',
                              'w..w.w',
                              'ww..w.'], {'w': 'y1'})
            b.rect(x + 4, y + 11, 12, 3, 'c3')            # reception desk
            b.hline(x + 4, y + 11, 12, 'c4')
            b.rect(x + 9, y + 9, 2, 2, 'w3')               # receptionist
        else:
            b.rect(x + 4, y + 12, 7, 2, 'w2')              # a waiting bench and a visitor with a briefcase
            b.rect(x + 18, y + 7, 2, 5, 'ink2')
            b.set(x + 18, y + 6, 'w3')
            b.rect(x + 20, y + 10, 2, 2, 'w1')
            b.rect(x + 7, y + 6, 6, 5, 'g1')               # a big plant
            blob(b.cv, [(x + 9, y + 7, 3), (x + 12, y + 6, 2.5)], GREEN, cuts=(-0.3, 0.1, 0.5), wl=0.9)
            b.rect(x + 8, y + 10, 3, 2, 'c1')
        for yy in range(y + 1, y + h - 1):                # one reflection across each pane of glass
            for xx in range(x + 1, x + w - 1):
                d = (xx - x) % 10 + (y + h - yy)
                if d in (13, 14) and (xx - x) % 10 > 1:
                    b.set(xx, yy, 'u4' if d == 13 else 'u3')
        for mx in range(x + 10, x + w - 1, 10):           # mullions
            b.vline(mx, y, h, 's3')
        b.hline(x, y, w, 's4')
        cuts = [x] + list(range(x + 10, x + w - 1, 10)) + [x + w - 1]
        for a, c in zip(cuts, cuts[1:]):
            if initials and a < x + w // 2 + 3 and c > x + w // 2 - 5:
                continue                                  # leave the initials and the desk readable at night
            b.panes.append((a + 1, y + 1, c - a - 1, 8, 'win'))   # the cove-lit back wall glows
    lobby(3, 31, True)
    lobby(62, 31, False)

    # steel canopy with a bronze edge and downlights over the revolving door
    b.rect(29, 127, 38, 4, 's3')
    b.hline(29, 127, 38, 's5')
    b.hline(29, 128, 38, 's4')
    b.hline(29, 130, 38, 'w2')
    b.vline(29, 127, 4, 's5')
    b.vline(66, 127, 4, 's1')
    b.hline(30, 131, 36, 'ink2')
    for xx in range(33, 64, 5):
        b.set(xx, 131, 'y3')

    # revolving door: a bronze-capped glass drum
    dx, dy, dw, dh = 38, 134, 20, 21
    entrance(b, dx, dy, dw, dh)
    b.rect(dx - 2, dy - 2, dw + 4, dh + 2, 'w2')    # bronze portal
    b.vline(dx - 2, dy - 2, dh + 2, 'w4')
    b.hline(dx - 2, dy - 2, dw + 4, 'w4')
    b.hline(dx + 2, dy, dw - 4, 'w4')               # drum canopy, a disc seen from a little above
    b.hline(dx, dy + 1, dw, 'w3')
    b.set(dx, dy, 'w2')
    b.set(dx + 1, dy, 'w3')
    b.set(dx + dw - 2, dy, 'w2')
    b.set(dx + dw - 1, dy, 'w2')
    b.hline(dx, dy + 2, dw, 'w1')
    gy0 = dy + 3
    b.rect(dx, gy0, dw, dh - 4, 'u1')
    for xx in range(dx, dx + dw):                   # cylinder shading
        t = (xx - dx) / (dw - 1)
        c = 'u3' if 0.12 < t < 0.24 else ('u2' if t < 0.45 else ('u1' if t < 0.8 else 'u0'))
        b.vline(xx, gy0, dh - 4, c)
    b.set(dx + 4, gy0 + 1, 'u4')
    b.vline(dx, gy0, dh - 4, 'w3')                  # drum edges
    b.vline(dx + dw - 1, gy0, dh - 4, 'w1')
    for wx, c in ((dx + 5, 'w2'), (dx + 10, 'w4'), (dx + 15, 'w2')):   # the three wings
        b.vline(wx, gy0, dh - 4, c)
    b.hline(dx + 1, gy0 + 8, dw - 2, 'w3')          # push bars
    b.rect(dx, dy + dh - 1, dw, 1, 's3')            # floor ring
    b.panes.append((dx + 1, gy0, 4, dh - 5, 'door'))
    b.panes.append((dx + 11, gy0, 4, dh - 5, 'door'))

    # plinth step and security bollards
    b.rect(0, 155, W, 4, 's1')
    b.hline(0, 155, W, 's3')
    b.hline(0, 158, W, 's0')
    b.rect(34, 155, 28, 2, 's2')                    # the drum's threshold
    b.hline(34, 155, 28, 's4')
    for bx in (6, 18, 70, 82):
        b.rect(bx, 150, 3, 6, 's3')
        b.vline(bx, 150, 6, 's4')
        b.vline(bx + 2, 150, 6, 's1')
        b.hline(bx, 150, 3, 's5')
        b.set(bx + 1, 152, 'y3')
    ground_line(b)
    b.door = {'x': dx + dw // 2, 'y': H, 'w': dw, 'h': dh}
    b.footprint = {'x': 0, 'y': 14, 'w': W, 'h': 142}
    return b


# -------------------------------------------------------------- Ashby Kerr ---
def ashbykerr():
    W, H = 96, 160
    b = B(W, H)
    # brownstone ramp: base, joint, light, deep, highlight
    S, J, L, D, HI = 'w2', 'w1', 'w3', 'w0', 'w4'
    M = 74                    # main block 0..M, red-brick service wing M..W
    BX0, BX1 = 2, 25          # the bay window

    # --- main roof (from above): chimneys, a skylight over the conference room
    flat_roof(b, 0, 14, M, 14, ('s0', 's1', 's2'), J, L, D, seed=3)
    for cx in (34, 58):
        b.rect(cx, 8, 9, 12, 'r1')
        b.vline(cx, 8, 12, 'r2')
        b.vline(cx + 8, 8, 12, 'r0')
        for yy in range(11, 20, 3):
            b.hline(cx, yy, 9, 'r0')
        b.rect(cx - 1, 7, 11, 2, 'c2')
        b.hline(cx - 1, 7, 11, 'c4')
        b.hline(cx - 1, 8, 11, 'c1')
        for px in (cx + 1, cx + 5):                  # chimney pots
            b.rect(px, 4, 3, 3, 'w2')
            b.vline(px, 4, 3, 'w3')
            b.hline(px, 4, 3, 'w1')
        b.hline(cx, 20, 9, 'ink2')
    b.rect(46, 18, 8, 4, 'u1')                      # skylight
    b.hline(46, 18, 8, 'u3')
    b.vline(50, 18, 4, 's2')
    b.frame(45, 17, 10, 6, 's3')

    # --- facade ashlar, cornice, frieze
    for yy in range(28, 157):
        b.hline(0, yy, M, S)
    for j, yy in enumerate(range(30, 128, 7)):
        b.hline(0, yy, M, J)
        off = 9 * (j % 2)
        for xx in range(off, M, 18):
            b.vline(xx, yy, 7, J)
            b.set(xx + 1, yy + 1, L)
        if j % 3 == 1:                                 # the odd lighter course, as brownstone weathers
            b.hline(0, yy + 1, M, L)
    r = Rng(7)
    for _ in range(40):                              # weathering in the soft stone
        x, y = r.int(1, M - 2), r.int(32, 126)
        b.set(x, y, J if r.next() < 0.7 else L)
    # rusticated garden level
    b.rect(0, 128, M, 29, J)
    for yy in range(128, 157, 5):
        b.hline(0, yy, M, D)
        b.rect(0, yy + 1, M, 3, S)
        b.hline(0, yy + 1, M, L)
    # bracketed cornice
    b.rect(0, 24, M, 4, S)
    b.hline(0, 24, M, HI)
    b.hline(0, 25, M, L)
    b.hline(0, 27, M, D)
    for xx in range(1, M - 2, 6):
        b.rect(xx, 28, 3, 4, L)
        b.set(xx, 28, HI)
        b.vline(xx + 2, 28, 4, J)
        b.hline(xx, 31, 3, D)
    b.hline(0, 32, M, D)
    # the firm's name carved into the frieze (carved stone panel)
    b.rect(24, 33, 50, 14, J)
    sign_plate(b, 25, 34, 48, 12, 'c2', 'w1', 'c4')
    for xx in (26, 70):
        b.set(xx, 39, 'c1')
    b.hline(0, 48, M, HI)                            # string course under the frieze
    b.hline(0, 49, M, J)

    # --- upper windows in the door bay: top floor plain, piano nobile under carved pediments
    def hood_flat(x, y, w):
        b.rect(x - 2, y - 3, w + 4, 3, L)
        b.hline(x - 2, y - 3, w + 4, HI)
        b.hline(x - 2, y - 1, w + 4, D)
        b.set(x + w // 2, y - 2, HI)                 # keystone
        b.set(x + w // 2 - 1, y - 2, HI)

    def hood_pediment(x, y, w):
        cx = x + w // 2
        for i in range(5):
            half = w // 2 + 2 - i * 2
            if half <= 0:
                break
            b.hline(cx - half, y - 2 - i, half * 2, L)
            b.set(cx - half, y - 2 - i, HI)
            b.set(cx + half - 1, y - 2 - i, J)
        b.hline(x - 2, y - 2, w + 4, HI)
        b.hline(x - 2, y - 1, w + 4, D)
        for i in range(1, 3):                       # carved tympanum
            b.set(cx - 1, y - 2 - i, J)
            b.set(cx, y - 2 - i, J)

    curtains = {0: ('c4', 'c3'), 1: ('r2', 'r1'), 2: None, 3: ('c4', 'c3')}
    k = 0
    for wx in (31, 55):
        hood_flat(wx, 53, 12)
        window(b, wx, 53, 12, 14, HI, mull='cross', sill=L, sill_shadow=D, curtain=curtains[k % 4]); k += 1
        hood_pediment(wx, 75, 12)
        window(b, wx, 75, 12, 20, HI, mull='cross', sill=L, sill_shadow=D, curtain=curtains[k % 4]); k += 1
        # wrought-iron balconette on the piano nobile
        b.hline(wx - 1, 92, 14, 'ink')
        b.hline(wx - 1, 96, 14, 'ink')
        for xx in range(wx, wx + 12, 2):
            b.vline(xx, 93, 3, 'ink2')
        b.hline(wx - 1, 97, 14, D)
    # a pane of law books on shelves behind one window
    b.rect(57, 85, 4, 4, 'r1')
    b.vline(58, 85, 4, 'g1')
    b.vline(60, 85, 4, 'y0')

    # --- the bay window: canted faces, three storeys plus garden level, ending in a slate turret
    for yy in range(22, 157):
        b.hline(BX0, yy, 5, L)                        # lit canted face
        b.hline(BX0 + 5, yy, 13, S)                    # front face
        b.hline(BX1 - 5, yy, 5, J)                     # shaded canted face
    b.vline(BX0, 22, 135, HI)
    b.vline(BX0 + 5, 22, 135, HI)
    b.vline(BX1 - 5, 22, 135, D)
    b.vline(BX1 - 1, 22, 135, D)
    for yy in range(28, 128, 7):                       # coursing carried round the bay
        b.hline(BX0 + 1, yy, 4, S)
        b.hline(BX0 + 6, yy, 12, J)
        b.hline(BX1 - 4, yy, 3, D)
    # bay cornices at each storey and an oculus in the attic
    for cy in (22, 48, 70, 99, 128):
        b.rect(BX0 - 1, cy, BX1 - BX0 + 2, 3, L)
        b.hline(BX0 - 1, cy, BX1 - BX0 + 2, HI)
        b.hline(BX0 - 1, cy + 2, BX1 - BX0 + 2, D)
    b.ellipse(13.5, 38, 4, 4, D)
    b.ellipse(13.5, 38, 3, 3, 'u1')
    b.set(12, 36, 'u3')
    b.panes.append((12, 36, 4, 4, 'win'))
    b.hline(13, 33, 2, HI)                             # keystone over the oculus
    for wy, wh in ((53, 14), (75, 20), (104, 20), (133, 14)):
        window(b, BX0 + 7, wy, 9, wh, HI, mull='cross' if wh > 14 else 'v', sill=L, sill_shadow=D,
               curtain=('c4', 'c3') if wy == 104 else None)
        for sx in (BX0 + 1, BX1 - 4):                  # narrow side lights on the canted faces
            b.rect(sx, wy, 3, wh, HI if sx < 10 else J)
            b.rect(sx + 1, wy + 1, 1, wh - 2, 'u2' if sx < 10 else 'u0')
            b.panes.append((sx + 1, wy + 1, 1, wh - 2, 'win'))
    for yy in range(26, 157):                          # the bay stands proud: shadow on the wall to its right
        for xx in (BX1, BX1 + 1):
            if xx == BX1 + 1 and yy % 2:
                continue
            n = b.cv.name(xx, yy)
            b.set(xx, yy, {S: J, L: S, J: D, HI: L}.get(n, n))
    # the turret's slate cap: fish-scale slates, copper finial
    for i in range(20):
        y = 2 + i
        half = 1 + i * 0.62
        x0, x1 = int(round(13.5 - half)), int(round(13.5 + half))
        for xx in range(x0, x1):
            t = (xx - x0) / max(1, x1 - x0 - 1)
            c = 's3' if t < 0.3 else ('s2' if t < 0.65 else 's1')
            if (i % 3 == 2) and ((xx + i) % 3 == 0):
                c = {'s3': 's2', 's2': 's1', 's1': 's0'}[c]
            b.set(xx, y, c)
        b.set(x0, y, 's4')
    b.rect(BX0 - 1, 21, BX1 - BX0 + 2, 2, 'w3')        # copper flashing at the cap's foot
    b.hline(BX0 - 1, 21, BX1 - BX0 + 2, 'w4')
    b.vline(13, 0, 3, 'w3')                            # finial
    b.set(14, 1, 'w1')
    b.set(13, 0, 'y2')

    # --- red-brick service wing, lower, set back a touch
    b.rect(M, 58, W - M, 12, 's1')                    # its roof, from above
    b.hline(M, 58, W - M, 'r3')
    b.vline(W - 1, 58, 12, 'r0')
    b.rect(M + 3, 61, 7, 4, 'u1')                     # skylight
    b.hline(M + 3, 61, 7, 'u3')
    b.rect(M + 14, 59, 3, 6, 's2')                     # vent stack
    b.set(M + 14, 59, 's4')
    b.hline(M, 68, W - M, 'r2')
    b.hline(M, 69, W - M, 'r0')
    for yy in range(70, 157):
        b.hline(M, yy, W - M, 'r1')
    for j, yy in enumerate(range(72, 157, 3)):
        b.hline(M, yy, W - M, 'r0')
        for xx in range(M + 3 * (j % 2), W, 6):
            b.vline(xx, yy - 2, 2, 'r0')
    for yy in range(70, 157, 9):
        b.set(M + 7, yy + 1, 'r2')
        b.set(M + 15, yy + 5, 'r2')
    b.vline(M, 58, 99, 'ink2')                        # shadow where the wing meets the brownstone
    b.vline(M + 1, 70, 87, 'r0')
    for wy in (78, 104):
        window(b, M + 6, wy, 12, 14, 'c3', mull='v', sill='c3', sill_shadow='r0', lintel=('c1', 'c3'))
    # the side door: steel, wired glass, a little hood, a buzzer and a delivery plate
    sx, sy = 84, 134
    b.rect(sx - 2, sy - 4, 13, 2, 's3')               # hood
    b.hline(sx - 2, sy - 4, 13, 's4')
    b.hline(sx - 1, sy - 2, 11, 'ink2')
    b.rect(sx - 1, sy - 1, 11, 23, 's0')              # frame
    b.rect(sx, sy, 9, 22, 's2')
    b.vline(sx, sy, 22, 's3')
    b.rect(sx + 2, sy + 2, 5, 6, 'u1')
    b.hline(sx + 2, sy + 2, 5, 'u0')
    b.set(sx + 3, sy + 4, 's2')
    b.set(sx + 5, sy + 6, 's2')
    b.panes.append((sx + 2, sy + 3, 5, 5, 'door'))
    b.hline(sx + 1, sy + 12, 7, 's1')                 # push bar
    b.rect(sx + 2, sy + 15, 5, 2, 'c4')               # deliveries plate
    b.set(sx + 10, sy + 6, 'y2')                       # buzzer
    b.rect(sx - 1, 156, 11, 1, 's3')

    # banker's boxes stacked by the side door, and a hand truck
    def box(x, y, w=10, h=7):
        """Banker's box: kraft body, a white lid with an overhang and a hand hole, a file label."""
        b.rect(x, y + 2, w, h - 2, 'c2')
        b.vline(x, y + 2, h - 2, 'c3')
        b.vline(x + w - 1, y + 2, h - 2, 'c1')
        b.hline(x, y + h - 1, w, 'c1')
        b.rect(x - 1, y, w + 2, 2, 'c4')                # lid
        b.hline(x - 1, y, w + 2, 'white')
        b.set(x + w, y + 1, 'c2')
        b.hline(x + w // 2 - 1, y + 1, 3, 'c0')       # hand hole
        b.rect(x + 2, y + 3, 4, 2, 'white')            # label
        b.hline(x + 3, y + 4, 2, 's2')
    box(74, 150, 10, 7)
    box(75, 143, 9, 7)
    box(74, 136, 9, 7)
    b.vline(93, 140, 16, 'ink2')                      # hand truck leaning by the door
    b.hline(91, 155, 5, 's1')
    b.set(92, 139, 'ink2')

    # --- the entrance: carved hood on consoles, fanlight, oxblood doors, lanterns
    dx, dy, dw, dh = 40, 104, 18, 26
    b.rect(dx - 5, dy - 2, dw + 10, dh + 2, J)        # deep reveal
    b.rect(dx - 3, dy - 1, dw + 6, dh + 1, D)
    # hood: cornice, carved frieze (egg and dart), keystone, consoles
    hx, hw = dx - 7, dw + 14
    b.rect(hx, dy - 11, hw, 3, L)
    b.hline(hx, dy - 11, hw, HI)
    b.hline(hx, dy - 9, hw, J)
    b.rect(hx + 2, dy - 8, hw - 4, 5, S)
    for xx in range(hx + 3, hx + hw - 3, 3):
        b.set(xx, dy - 7, HI)
        b.set(xx, dy - 6, L)
        b.set(xx + 1, dy - 6, D)
        b.set(xx, dy - 5, J)
    b.hline(hx + 2, dy - 4, hw - 4, D)
    b.rect(dx + dw // 2 - 2, dy - 9, 4, 6, HI)        # keystone, carved scroll
    b.set(dx + dw // 2, dy - 7, J)
    b.set(dx + dw // 2 - 1, dy - 6, J)
    b.hline(dx + dw // 2 - 2, dy - 4, 4, D)
    for kx in (hx + 1, hx + hw - 4):                   # consoles
        b.rect(kx, dy - 4, 3, 9, L)
        b.vline(kx, dy - 4, 9, HI)
        b.vline(kx + 2, dy - 4, 9, J)
        b.set(kx + 1, dy + 4, D)
        b.set(kx + 1, dy - 1, J)
    # the doors
    entrance(b, dx, dy, dw, dh)
    b.rect(dx, dy, dw, dh, 'ink2')
    fcx, fcy = dx + dw / 2.0, dy + 7.0               # fanlight: a half-round of glass, gilt glazing bars
    for yy in range(dy + 1, dy + 7):
        for xx in range(dx + 1, dx + dw - 1):
            ddx, ddy = xx + 0.5 - fcx, fcy - (yy + 0.5)
            rr = math.hypot(ddx / 8.0, ddy / 6.0)
            if rr > 1.0:
                b.set(xx, yy, D)
                continue
            ang = math.degrees(math.atan2(ddy, ddx))
            if rr < 0.35:
                b.set(xx, yy, 'y1')                   # the hub
            elif min(abs(ang - a) for a in (30, 60, 90, 120, 150)) < 7:
                b.set(xx, yy, 'y1')
            else:
                b.set(xx, yy, 'u3' if ddx < -2 and ddy > 3 else 'u1')
    b.hline(dx, dy + 7, dw, 'w1')
    b.panes.append((dx + 1, dy + 2, dw - 2, 5, 'door'))
    for px in (dx + 1, dx + dw // 2 + 1):
        pw = dw // 2 - 2
        b.rect(px, dy + 8, pw, dh - 8, 'r1')
        b.vline(px, dy + 8, dh - 8, 'r2')
        b.rect(px + 2, dy + 10, pw - 4, 6, 'r0')
        b.rect(px + 2, dy + 18, pw - 4, 6, 'r0')
        b.hline(px + 2, dy + 10, pw - 4, 'r2')
        b.hline(px + 2, dy + 18, pw - 4, 'r2')
    b.vline(dx + dw // 2, dy + 8, dh - 8, 'ink2')
    b.set(dx + dw // 2 - 2, dy + 16, 'y2')            # knobs
    b.set(dx + dw // 2 + 2, dy + 16, 'y2')
    b.rect(dx + 3, dy + 13, 3, 1, 'y2')               # letterplate
    b.ellipse(dx + dw * 0.75, dy + 12, 1.2, 1.2, 'y1')  # knocker
    b.rect(dx - 4, dy + 10, 2, 3, 'y2')               # brass nameplate
    b.set(dx - 4, dy + 10, 'y3')
    lantern(b, dx - 12, dy + 1, arm='r')
    lantern(b, dx + dw + 7, dy + 1, arm='l')

    # --- garden level under the stoop: a low service door in shadow, areaway with railings by the bay
    b.rect(BX0 + 1, 132, 22, 1, D)
    for xx in range(0, 28, 3):                        # areaway railing with spear tops
        b.vline(xx, 145, 11, 'ink')
        b.set(xx, 144, 's1')
    b.hline(0, 147, 28, 'ink')
    b.hline(0, 153, 28, 'ink')

    # --- the stoop: heavy treads between cheek walls, newel blocks with lanterns at the bottom
    s0, s1 = dx - 5, dx + dw + 5               # inside of the cheek walls
    top = dy + dh                              # landing at the door's sill
    b.rect(s0, top, s1 - s0, 2, HI)            # landing
    b.hline(s0, top + 1, s1 - s0, L)
    for i in range(13):
        y = top + 2 + i * 2
        b.hline(s0, y, s1 - s0, L if i % 2 == 0 else S)   # tread nose, lit
        b.hline(s0, y + 1, s1 - s0, J)                    # riser, in shade
        b.set(s0, y, HI)
    b.rect(s0, top + 2, 2, 25, J)               # shadow cast by the left cheek wall
    for cx0, lit_side in ((s0 - 5, True), (s1, False)):
        b.rect(cx0, top - 2, 5, 28, S)          # cheek wall top, sloping down the stair
        b.vline(cx0, top - 2, 28, HI if lit_side else L)
        b.vline(cx0 + 4, top - 2, 28, J if lit_side else D)
        b.hline(cx0, top - 2, 5, HI)
        b.rect(cx0 - 1, 147, 7, 10, S)          # newel block
        b.hline(cx0 - 1, 147, 7, HI)
        b.hline(cx0 - 1, 148, 7, L)
        b.vline(cx0 - 1, 147, 10, HI if lit_side else L)
        b.vline(cx0 + 5, 147, 10, D)
        b.hline(cx0 - 1, 152, 7, J)
        lantern(b, cx0, 137)
        b.rect(cx0 + 1, 146, 3, 1, 'ink')
    b.hline(s0, 156, s1 - s0, J)

    ground_line(b)
    b.door = {'x': dx + dw // 2, 'y': H, 'w': dw, 'h': dh}
    b.footprint = {'x': 0, 'y': 10, 'w': W, 'h': top - 10}
    return b


COMPANY_STYLES = [('co_corranvale', corranvale), ('co_ashbykerr', ashbykerr)]
