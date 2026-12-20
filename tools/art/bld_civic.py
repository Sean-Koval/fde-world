"""Civic Center: Pell County's records hall (docs/BUILDINGS_PLAN.md).

- co_pellcounty: a limestone county building, plainer than the banks (no columns, no pediment): two wings of
  square-headed windows either side of a projecting entrance bay, and a clock tower over the door that is the
  building's silhouette. A county seal over the door, blue banners, a wide flight of steps with a ramp alongside,
  globe lamps on the landing, a bulletin case for public notices and a blue book-drop for returned records.

128 wide (the Civic Center lot), lit from the upper left, palette colours only.
"""
from buildings import B, window, door_double, sign_plate, ground_line, flat_roof, vent, hvac
from pix import Rng

# limestone ramp
S, J, L, D, HI = 'c3', 'c2', 'c4', 'c1', 'white'


def ashlar_ls(b, x, y, w, h, seed=0, bh=6, bw=16):
    """Smooth limestone in running bond: fine joints, a lit top edge on each course, the odd tooled block."""
    b.rect(x, y, w, h, S)
    r = Rng(seed + 17)
    for j, yy in enumerate(range(y, y + h, bh)):
        b.hline(x, yy, w, J)
        if yy + 1 < y + h:
            b.hline(x, yy + 1, w, L)
        off = (bw // 2) * (j % 2)
        for xx in range(x - off, x + w, bw):
            if x <= xx < x + w:
                b.vline(xx, yy, min(bh, y + h - yy), J)
        if r.next() < 0.35:
            bx = x + r.int(1, max(1, w - 6))
            b.hline(bx, yy + bh // 2, 3, L)


def banner(b, x, y, h):
    """A blue county banner on a bracket arm: 6 wide, white band and a gold dot for the seal, notched foot."""
    b.hline(x - 1, y - 1, 8, 'ink2')                     # bracket arm
    b.set(x - 1, y, 'ink2')
    b.set(x + 6, y - 2, 'y2')                            # finial
    b.rect(x, y, 6, h, 'u1')
    b.vline(x, y, h, 'u2')                               # lit edge
    b.vline(x + 5, y, h, 'u0')
    b.hline(x, y, 6, 'u0')
    b.rect(x + 1, y + 3, 4, 2, 'white')                  # white band
    b.ellipse(x + 3, y + 9, 1.6, 1.6, 'y2')              # the seal, in gold
    b.set(x + 2, y + 8, 'y3')
    b.rect(x + 1, y + h - 6, 4, 1, 'white')
    b.hline(x + 1, y + h, 2, 'u1')                       # swallowtail foot
    b.hline(x + 4, y + h, 1, 'u0')
    b.set(x + 1, y + h + 1, 'u0')
    b.set(x + 4, y + h + 1, 'u0')


def seal(b, cx, cy):
    """County seal: gilt ring, blue field, a white pine over a white river, gold stars."""
    b.ellipse(cx, cy, 8, 8, 'y0')
    b.ellipse(cx - 0.3, cy - 0.3, 7.3, 7.3, 'y1')
    b.ellipse(cx, cy, 6.2, 6.2, 'y0')
    b.ellipse(cx, cy, 5.5, 5.5, 'u1')
    b.ellipse(cx - 1, cy - 1, 3.5, 3.5, 'u2')
    x, y = int(cx), int(cy)
    for i, w in enumerate((1, 3, 3, 5, 5)):              # the pine
        b.hline(x - w // 2, y - 4 + i, w, 'white' if i % 2 == 0 else 'c4')
    b.vline(x, y + 1, 2, 'c3')
    b.hline(x - 4, y + 3, 9, 'u3')                       # the river
    b.hline(x - 3, y + 4, 7, 'u0')
    for sx, sy in ((x - 5, y - 1), (x + 5, y - 1)):      # stars
        b.set(sx, sy, 'y3')
    b.set(x - 6, y - 5, 'y3')                            # glint on the gilt ring


def pellcounty():
    W, H = 128, 144
    b = B(W, H)
    TX0, TX1 = 50, 78        # clock tower
    EX0, EX1 = 38, 90        # projecting entrance bay
    ROOF = 44                # top of the hall's roof

    # --- hall roof (seen from above): the wings sit a step lower than the centre block
    flat_roof(b, 0, ROOF + 6, 34, 14, ('s1', 's2', 's3'), J, L, D, seed=9)
    flat_roof(b, 94, ROOF + 6, 34, 14, ('s1', 's2', 's3'), J, L, D, seed=10)
    flat_roof(b, 30, ROOF, 68, 20, ('s1', 's2', 's3'), J, L, D, seed=11)
    b.vline(30, ROOF, 20, HI)
    b.vline(97, ROOF, 20, D)
    for sx in (6, 18):                                    # skylights over the records room
        b.rect(sx, ROOF + 10, 8, 5, 'u1')
        b.hline(sx, ROOF + 10, 8, 'u3')
        b.vline(sx + 4, ROOF + 10, 5, 's3')
        b.frame(sx - 1, ROOF + 9, 10, 7, 's4')
        b.hline(sx - 1, ROOF + 15, 10, 's1')
    hvac(b, 82, ROOF + 4)
    vent(b, 36, ROOF + 6)
    b.rect(110, ROOF + 10, 5, 5, 's3')                   # roof hatch
    b.hline(110, ROOF + 10, 5, 's5')
    b.set(114, ROOF + 14, 's0')
    vent(b, 102, ROOF + 10)

    # --- facade: limestone, a plinth, a string course
    ashlar_ls(b, 0, 64, W, 66, seed=3)
    b.rect(0, 64, W, 3, L)                               # a plain cornice on square blocks
    b.hline(0, 64, W, HI)
    b.hline(0, 66, W, D)
    for xx in range(2, W - 2, 7):
        b.rect(xx, 67, 3, 2, L)
        b.hline(xx, 69, 3, D)
    b.rect(0, 88, W, 3, L)                               # string course between floors
    b.hline(0, 88, W, HI)
    b.hline(0, 90, W, D)
    b.rect(0, 116, W, 26, J)                             # rusticated plinth
    for yy in range(116, 142, 5):
        b.hline(0, yy, W, D)
        b.rect(0, yy + 1, W, 3, J)
        b.hline(0, yy + 1, W, S)
    b.vline(0, 64, 78, HI)
    b.vline(W - 1, 64, 78, D)

    # --- wings: plain square-headed windows with flat lintels and blinds
    blinds = [None, ('c4', 'c3'), None, ('s4', 's3')]
    k = 0
    for wx in (5, 22, 96, 113):
        window(b, wx, 70, 11, 14, D, mull='cross', sill=L, sill_shadow=D, lintel=(J, L), curtain=blinds[k % 4])
        k += 1
    for wx in (5, 22, 113):
        window(b, wx, 95, 11, 17, D, mull='cross', sill=L, sill_shadow=D, lintel=(J, L), curtain=blinds[k % 4])
        k += 1

    # bulletin case for public notices (where the fourth ground-floor window would be)
    bx, by = 94, 95
    b.rect(bx, by, 15, 16, 's0')
    b.rect(bx + 1, by + 1, 13, 14, 'w2')                 # cork
    for (px, py, pw, ph, c) in ((2, 2, 4, 5, 'white'), (7, 2, 5, 4, 'c4'), (2, 8, 5, 5, 'c4'),
                                (8, 7, 4, 6, 'white'), (6, 12, 3, 2, 'y3')):
        b.rect(bx + px, by + py, pw, ph, c)
        b.set(bx + px + 1, by + py, 'r2')                # pins
    b.hline(bx + 3, by + 4, 2, 's2')
    b.hline(bx + 8, by + 4, 3, 's2')
    b.hline(bx + 9, by + 9, 2, 's2')
    for yy in range(by + 1, by + 15):                     # glass sheen
        xx = bx + 1 + (by + 15 - yy) // 2
        if xx < bx + 14:
            b.set(xx, yy, 'u4')
    b.hline(bx, by, 15, 's2')
    b.hline(bx - 1, by + 16, 17, D)
    b.rect(bx + 6, by - 3, 3, 2, 'u1')                    # a small blue "notices" tab on top
    b.set(bx + 6, by - 3, 'u2')

    # downpipes where the wings meet the entrance bay, and pigeons on the cornice
    for px in (35, 92):
        b.vline(px, 67, 74, 's1')
        b.vline(px + 1, 67, 74, 's0')
        b.rect(px - 1, 67, 3, 2, 's2')
        for yy in range(74, 140, 12):
            b.hline(px - 1, yy, 3, 's2')
    for (px, py) in ((12, 62), (16, 62), (110, 62)):
        b.hline(px, py, 3, 's3')
        b.set(px, py - 1, 's2')
        b.set(px + 2, py + 1, 's1')
        b.set(px - 1, py - 1, 'y1')

    # --- entrance bay: stands proud of the wings, plain pilasters at its edges
    ashlar_ls(b, EX0, 64, EX1 - EX0, 52, seed=8, bh=6, bw=12)
    for px, lit in ((EX0, True), (EX1 - 4, False)):
        b.rect(px, 64, 4, 52, L if lit else S)
        b.vline(px, 64, 52, HI if lit else L)
        b.vline(px + 3, 64, 52, S if lit else D)
    b.rect(EX1, 66, 2, 50, D)                             # the bay casts a shadow on the right wing
    b.vline(EX1 + 2, 67, 49, J)
    b.rect(EX0 - 1, 64, EX1 - EX0 + 2, 3, L)
    b.hline(EX0 - 1, 64, EX1 - EX0 + 2, HI)

    seal(b, 64, 73)
    sign_plate(b, 40, 83, 48, 12, 'u0', 'c1', 'u2')       # the county's name on a navy panel, blue edge
    # door: plain stone architrave, oak and glass doors under a transom
    b.rect(52, 96, 24, 32, L)
    b.vline(52, 96, 32, HI)
    b.vline(75, 96, 32, D)
    b.hline(52, 96, 24, HI)
    door_double(b, 54, 104, 20, 24, 'w2', 'w1', 'w3', knob='y2', glass=('u1', 'u3'), transom=6)
    b.door = {'x': 64, 'y': H, 'w': 20, 'h': 24}
    b.rect(57, 99, 14, 1, 'y1')                          # gilt "open hours" rail over the transom
    for x in (41, 81):                                   # banners on the entrance bay's pilasters
        banner(b, x, 98, 18)

    # --- clock tower
    b.rect(TX0, 20, TX1 - TX0, 44, S)
    ashlar_ls(b, TX0, 40, TX1 - TX0, 24, seed=21, bh=6, bw=14)
    b.vline(TX0, 20, 44, HI)
    b.vline(TX0 + 1, 20, 44, L)
    b.vline(TX1 - 1, 20, 44, D)
    b.vline(TX1 - 2, 20, 44, J)
    # belfry with three louvred openings
    b.rect(TX0, 20, TX1 - TX0, 16, L)
    b.vline(TX0, 20, 16, HI)
    b.vline(TX1 - 1, 20, 16, D)
    for ox in (TX0 + 4, TX0 + 12, TX0 + 20):
        b.rect(ox, 24, 5, 10, 'ink2')
        b.hline(ox + 1, 23, 3, 'ink2')                    # round head
        for yy in range(25, 34, 2):
            b.hline(ox, yy, 5, 's1')
        b.vline(ox + 4, 24, 10, J)
        b.panes.append((ox, 25, 5, 9, 'win'))
    b.rect(TX0 - 2, 36, TX1 - TX0 + 4, 3, L)              # belt course
    b.hline(TX0 - 2, 36, TX1 - TX0 + 4, HI)
    b.hline(TX0 - 2, 38, TX1 - TX0 + 4, D)
    # clock stage: a square stone panel with the dial
    b.rect(TX0 + 3, 41, 22, 22, J)
    b.rect(TX0 + 4, 42, 20, 20, S)
    b.hline(TX0 + 4, 42, 20, D)
    b.vline(TX0 + 4, 42, 20, D)
    cx, cy = 64, 52
    b.ellipse(cx, cy, 9, 9, 'ink2')
    b.ellipse(cx - 0.3, cy - 0.3, 8.4, 8.4, 's1')
    b.ellipse(cx, cy, 7.6, 7.6, 'c4')
    b.ellipse(cx - 1.5, cy - 1.5, 4.5, 4.5, 'white')
    for (tx, ty) in ((0, -6), (0, 6), (-6, 0), (6, 0)):     # gilt quarter marks
        b.set(cx + tx, cy + ty, 'y0')
        b.set(cx + tx + (1 if tx == 0 else 0), cy + ty + (1 if ty == 0 else 0), 'y1')
    for (tx, ty) in ((3, -5), (5, -3), (5, 3), (3, 5), (-3, 5), (-5, 3), (-5, -3), (-3, -5)):
        b.set(cx + tx, cy + ty, 's2')
    for i in range(1, 6):                                # minute hand to 12 (nine o'clock: the office opens)
        b.set(cx, cy - i, 'ink')
    for i in range(1, 4):                                # hour hand to 9
        b.set(cx - i, cy, 'ink')
    b.set(cx, cy, 'r2')
    b.set(cx - 1, cy, 'ink')
    b.vline(TX0 + 2, 40, 24, L)                           # tower corner quoins
    for yy in range(40, 64, 6):
        b.hline(TX0, yy, 4, HI)
        b.hline(TX1 - 4, yy, 4, L)
    # cornice and the slate pyramid roof with a gilt ball finial and the county flag
    b.rect(TX0 - 3, 17, TX1 - TX0 + 6, 3, L)
    b.hline(TX0 - 3, 17, TX1 - TX0 + 6, HI)
    b.hline(TX0 - 3, 19, TX1 - TX0 + 6, D)
    for xx in range(TX0 - 2, TX1 + 2, 3):
        b.set(xx, 20, J)
    for i in range(15):
        y = 2 + i
        half = 1.5 + i * 0.95
        x0, x1 = int(round(64 - half)), int(round(64 + half))
        for xx in range(x0, x1):
            c = 's3' if xx < 64 else 's1'
            if (xx - 64) % 4 == 0 and xx != 64:
                c = 's2' if xx < 64 else 's0'          # standing seams
            b.set(xx, y, c)
        b.set(x0, y, 's4')
        b.set(63, y, 's4')
    b.ellipse(64, 2, 1.6, 1.6, 'y1')                     # gilt ball finial
    b.set(63, 1, 'y3')
    b.vline(64, 0, 1, 'y0')
    # flagpole on the tower's shoulder, flag in the breeze
    b.vline(75, 2, 15, 's2')
    b.set(75, 1, 'y2')
    b.rect(76, 3, 9, 5, 'u1')
    b.hline(76, 3, 9, 'u2')
    b.hline(76, 5, 9, 'white')
    b.set(84, 3, None)
    b.set(84, 7, None)
    b.set(83, 7, 'u0')

    # --- steps, landing, ramp
    top = 128
    b.rect(30, top, 70, 2, HI)                           # landing
    b.hline(30, top + 1, 70, L)
    for i in range(6):
        y = top + 2 + i * 2
        x0 = 32 - i * 2
        x1 = 96 + i * 2
        b.hline(x0, y, x1 - x0, L)                        # tread nose, lit
        b.hline(x0, y + 1, x1 - x0, J)                    # riser
        b.set(x0, y, HI)
        b.set(x1 - 1, y + 1, D)
    b.hline(20, 142, 88, J)                               # the bottom step meets the pavement
    for hx in (64,):                                      # centre handrail on short posts
        for yy in range(top - 4, top + 13):
            b.set(hx, yy, 's1')
        b.hline(hx - 1, top - 4, 3, 's3')
    # ramp along the left, up to the landing, with a low wall and a steel handrail
    for xx in range(2, 31):
        t = (xx - 2) / 28.0
        ty = int(round(140 - t * 11))
        b.vline(xx, ty, 2, L)                             # the ramp's surface
        b.set(xx, ty, HI)
        for yy in range(ty + 2, 142):                     # its side wall
            b.set(xx, yy, J if (yy - ty) % 5 else D)
        b.set(xx, ty - 6, 's4')                           # handrail
        b.set(xx, ty - 5, 's1')
        if (xx - 2) % 7 == 0:
            for yy in range(ty - 4, ty):
                b.set(xx, yy, 's2')
    b.rect(3, 128, 5, 5, 'u2')                            # accessible-route sign at the foot of the ramp
    b.frame(3, 128, 5, 5, 'u0')
    b.set(5, 129, 'white')
    b.vline(5, 130, 2, 'white')
    b.vline(5, 133, 3, 's1')
    # globe lamps on the landing's ends
    for lx in (30, 97):
        b.rect(lx, top - 12, 1, 12, 'ink2')
        b.rect(lx - 1, top - 2, 3, 2, 'ink2')
        b.ellipse(lx + 0.5, top - 14, 2.5, 2.5, 'white')
        b.set(lx - 1, top - 15, 'y3')
        b.set(lx + 1, top - 13, 'c4')
        b.panes.append((lx - 1, top - 16, 3, 3, 'door'))

    # --- book-drop: a blue steel box with a rounded top, a slot and a white label
    kx, ky = 107, 126
    b.rect(kx, ky + 2, 13, 13, 'u1')
    b.hline(kx + 1, ky, 11, 'u2')
    b.hline(kx, ky + 1, 13, 'u2')
    b.hline(kx + 2, ky, 6, 'u3')
    b.vline(kx, ky + 2, 13, 'u2')
    b.vline(kx + 12, ky + 1, 14, 'u0')
    b.rect(kx + 2, ky + 4, 9, 3, 's2')                    # pull-down chute
    b.hline(kx + 2, ky + 4, 9, 's4')
    b.hline(kx + 3, ky + 6, 7, 'ink2')
    b.rect(kx + 3, ky + 9, 7, 3, 'white')                # label
    b.hline(kx + 4, ky + 10, 5, 'u1')
    b.rect(kx + 1, ky + 15, 2, 2, 's0')                   # feet
    b.rect(kx + 10, ky + 15, 2, 2, 's0')
    b.hline(kx, ky + 15, 13, 'u0')

    ground_line(b)
    b.footprint = {'x': 0, 'y': 14, 'w': W, 'h': top + 2 - 14}
    return b


COMPANY_STYLES = [('co_pellcounty', pellcounty)]
