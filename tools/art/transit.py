"""Stops, tables, the freight yard's trucks and pallets, and the wind turbine on the point, at two art pixels per unit.
Same frame sizes, anchors and footprints as the drawings they replace (citymap.js PROP_META, parkmap.js PARK_PROP_META)."""
import math
from pix import Art, hash2, hex2rgb
from flora import ramp, rim, snow_on
from furniture import OAK, IRON, BRASS, RED, CREAM, PARKG, GRAN, WATER, box, tube, line, ring, ellipse, slat

GREEN = ramp('#12332c', '#1f5446', '#2f7a63', '#4fa585', '#a2dcbb')
GLASS = ramp('#6f9fb4', '#9cc7d3', '#c4e3e8', '#ecfafb')
VAN = ramp('#7f88a0', '#b4bacb', '#dcdfe8', '#f4f4f1', '#ffffff')
CARD = ramp('#5c3a22', '#8d5f35', '#bd8b51', '#ddb478', '#f3d9a6')
TYRE = ramp('#0f1017', '#1c1e29', '#31354a', '#565d78')
STEEL = ramp('#6b7386', '#9aa2b4', '#c8ccd6', '#eceef0', '#ffffff')
H = lambda c, a=255: tuple(hex2rgb(c)) + (a,)


def roundel(cv, cx, cy, r=6):
    for y in range(-r, r + 1):
        for x in range(-r, r + 1):
            d = math.hypot(x, y)
            if d <= r:
                cv.set(cx + x, cy + y, CREAM[4] if d > r - 1.7 else GREEN[2 if y < 0 else 1])
    for k in range(-3, 4):                                  # a little tram face: roof, window band, wheels
        cv.set(cx + k, cy - 3, CREAM[4]); cv.set(cx + k, cy + 2, CREAM[4])
    for y in range(-2, 2):
        cv.set(cx - 3, cy + y, CREAM[4]); cv.set(cx + 3, cy + y, CREAM[4]); cv.set(cx, cy + y, CREAM[4])
    cv.set(cx - 2, cy + 4, CREAM[4]); cv.set(cx + 2, cy + 4, CREAM[4])


def pane(cv, x0, y0, w, h, a=120):
    for y in range(y0, y0 + h):
        for x in range(x0, x0 + w):
            k = (x - x0) + (y - y0)
            c = GLASS[3 if k % 34 in (8, 9, 10, 11, 15) else 2 if y < y0 + 2 else 1]
            cv.set(x, y, c, a + (60 if k % 34 in (8, 9, 10, 11, 15) else 0))


def tram_stop():
    cv = Art(44, 36)
    pane(cv, 12, 18, 64, 26, 105)
    for x in (32, 54):                                      # mullions, a rail along the bottom
        for y in range(18, 46):
            cv.set(x, y, GREEN[1]); cv.set(x + 1, y, GREEN[3])
    box(cv, 12, 44, 64, 3, GREEN, 2)
    for y, q in ((44, 4), (47, 3)):
        slat(cv, 16, 52, y, 3, y, q)
    for x in (18, 34, 49):                                  # bench brackets
        tube(cv, x, 50, 62, 2, IRON, 2)
        for k in range(5):
            cv.set(x - 1 + k, 62, IRON[2])
    # the timetable: a lit board with the line drawn on it
    box(cv, 60, 22, 14, 21, IRON, 1)
    for y in range(24, 41):
        for x in range(62, 72):
            cv.set(x, y, CREAM[4 if y < 27 else 3])
    for x in range(62, 72):
        cv.set(x, 25, GREEN[2])
    for y in range(28, 40):
        cv.set(64, y, GREEN[3])
    for k, y in enumerate((29, 33, 37)):
        cv.set(63, y, BRASS[2]); cv.set(64, y, BRASS[3]); cv.set(65, y, BRASS[2])
        for x in range(67, 71 - k % 2):
            cv.set(x, y, IRON[2])
    for x in (8, 77):                                       # cast posts with a foot and a bracket to the roof
        tube(cv, x, 16, 66, 4, GREEN, 2)
        box(cv, x - 1, 62, 6, 5, GREEN, 1)
        for k in range(6):
            cv.set(x + (4 + k if x < 40 else -1 - k), 17 + (5 - k), GREEN[2])
            cv.set(x + (4 + k if x < 40 else -1 - k), 18 + (5 - k), GREEN[0])
    for y in range(3, 17):                                  # the roof: standing-seam green copper over a deep fascia
        inset = max(0, 5 - y)
        for x in range(1 + inset, 87 - inset):
            f = x / 88
            if y < 11:
                c = GREEN[4 if y == 3 else 3 if f < 0.7 else 2]
                if (x - 4) % 9 == 0:
                    c = GREEN[1]
                elif (x - 5) % 9 == 0:
                    c = GREEN[4]
            else:
                c = GREEN[3 if y == 11 else 1 if y < 16 else 0]
                if 12 <= y <= 14 and 22 < x < 74 and (x * 7 + y * 3) % 5 < 3 and (x // 4) % 5 != 4:
                    c = BRASS[4]                            # the stop's name in brass dots
            cv.set(x, y, c)
    roundel(cv, 11, 7)
    rim(cv, 0.55, 0.38)
    cv.shadow(46, 66, 40, 4, 66)
    return cv


def tram_stop_v():
    cv = Art(20, 54)
    for x in (8, 29):
        tube(cv, x, 80, 101, 3, GREEN, 2); box(cv, x - 1, 98, 5, 4, GREEN, 1)
    for y in range(84, 92):                                 # the bench seen end on
        for x in range(14, 26):
            cv.set(x, y, OAK[4 if y < 86 else 3 if (x % 4) else 1])
    tube(cv, 16, 92, 99, 2, IRON, 2); tube(cv, 22, 92, 99, 2, IRON, 2)
    for y in range(8, 84):                                  # the glazed roof from above
        for x in range(3, 37):
            edge = x < 6 or x > 33 or y < 11 or y > 77
            c = GREEN[4 if x == 3 or y == 8 else 3 if x < 6 else 1 if x > 33 else 2] if edge else None
            if not edge:
                if (y - 11) % 22 < 2 or x in (19, 20):
                    c = GREEN[3 if (y - 11) % 22 == 0 or x == 19 else 1]
                else:
                    k = (x + y) % 23
                    c = GLASS[3 if k in (3, 4, 5, 9) else 2 if x < 19 else 1]
            if y > 79:
                c = GREEN[1 if y < 83 else 0]
            cv.set(x, y, c)
    for x in range(8, 32):
        if (x * 5) % 7 < 4:
            cv.set(x, 81, BRASS[4])
    roundel(cv, 20, 8)
    rim(cv, 0.55, 0.38)
    cv.shadow(21, 100, 15, 4, 66)
    return cv


def cafe_table():
    cv = Art(24, 16)
    for (x0, flip) in ((2, False), (37, True)):             # bistro chairs, turned in to the table
        bx = x0 if not flip else x0 + 7
        for y in range(5, 18):
            cv.set(bx, y, IRON[3]); cv.set(bx + 1, y, IRON[1])
        for y in (6, 10, 13):
            for k in range(3):
                cv.set(bx + (k if not flip else -k + 1), y, PARKG[4 if y == 6 else 3])
        for y, c in ((17, PARKG[4]), (18, PARKG[3]), (19, PARKG[1])):
            for x in range(x0, x0 + 9):
                cv.set(x, y, c if x % 3 else PARKG[1])
        for x in (x0 + 1, x0 + 7):
            for y in range(20, 27):
                cv.set(x, y, IRON[2])
    tube(cv, 23, 16, 27, 2, IRON, 2)
    for k in range(-5, 7):
        cv.set(23 + k, 27 if abs(k) < 4 else 28, IRON[2 if k < 2 else 1])
    for y in range(8, 17):                                  # a marble top with a brass edge
        for x in range(11, 37):
            d = ((x + 0.5 - 24) / 12.6) ** 2 + ((y + 0.5 - 12) / 4) ** 2
            if d <= 1:
                cv.set(x, y, BRASS[3 if x < 24 else 2] if d > 0.8 and y > 12 else CREAM[4 if x + y < 34 else 3] if (x * 3 + y * 5) % 17 else GRAN[4])
    for (x, y, c) in ((18, 9, CREAM[4]), (19, 9, CREAM[4]), (20, 9, CREAM[3]), (18, 10, RED[3]), (19, 10, RED[3]), (20, 10, RED[2]), (21, 10, RED[2]), (18, 11, RED[2]), (19, 11, RED[2]), (20, 11, RED[1]),
                      (19, 8, H('#5a3420')), (27, 12, CREAM[2]), (28, 12, CREAM[4]), (29, 12, CREAM[4]), (30, 12, CREAM[4]), (31, 12, CREAM[2]), (28, 11, CARD[3]), (29, 11, CARD[4]), (30, 11, CARD[2]), (29, 10, CARD[3])):
        cv.set(x, y, c)
    for (x, y, c) in ((24, 7, PARKG[3]), (25, 6, H('#f0b93f')), (24, 5, H('#f7dc7a')), (25, 8, GLASS[2]), (24, 8, GLASS[1]), (25, 9, GLASS[1]), (24, 9, GLASS[1])):
        cv.set(x, y, c)                                     # a flower in a glass
    rim(cv, 0.55, 0.38)
    cv.shadow(25, 28, 19, 2.6, 60)
    return cv


def wheel(cv, cx, cy, r=7):
    for y in range(-r, r + 1):
        for x in range(-r, r + 1):
            d = math.hypot(x + 0.01, y + 0.01)
            if d <= r + 0.2:
                c = TYRE[0] if d > r - 1 else TYRE[2 if x + y < -2 and d > 4.4 else 1] if d > 3.9 else STEEL[3 if x + y < 0 else 1] if d > 1.2 else TYRE[1]
                cv.set(cx + x, cy + y, c)
    for k in range(5):
        a = k * 2 * math.pi / 5
        cv.set(round(cx + math.cos(a) * 2.6), round(cy + math.sin(a) * 2.6), TYRE[2])


def truck_h():
    cv = Art(52, 30)
    for y in range(4, 47):                                  # the box: ribbed panels, a stripe and a leaf on a road
        for x in range(2, 70):
            f = (y - 4) / 43
            q = 4 if y < 7 else 3 if f < 0.5 else 2
            if y == 8:
                q = 1
            if x % 11 == 2 and y > 8:
                q -= 1
            if x % 11 == 3 and y > 8:
                q = min(4, q + 1)
            c = VAN[q]
            if 30 <= y <= 35 or y == 38:
                c = RED[3 if y == 30 else 2 if x % 11 != 2 else 1]
            if x < 4 or x > 67:
                c = VAN[1 if x > 67 else 2]
            cv.set(x, y, c)
    for (dx, dy) in ((0, 0), (1, -1), (2, -2), (3, -3), (4, -3), (5, -2), (6, -1), (7, 0), (3, -2), (4, -2), (2, -1), (3, -1), (4, -1), (5, -1), (1, 0), (2, 0), (3, 0), (4, 0), (5, 0), (6, 0)):
        cv.set(10 + dx * 2, 22 + dy * 2, RED[2]); cv.set(11 + dx * 2, 22 + dy * 2, RED[2]); cv.set(10 + dx * 2, 23 + dy * 2, RED[1]); cv.set(11 + dx * 2, 23 + dy * 2, RED[2])
    for (y, x0, x1) in ((16, 32, 60), (17, 32, 60), (21, 32, 54), (22, 32, 54)):
        for x in range(x0, x1):
            if x % 7 != 6:
                cv.set(x, y, NAVYC)
    for y in range(12, 48):                                 # the cab
        for x in range(71, 101):
            front = 100 - max(0, (26 - y) * 0.42)
            if x > front:
                continue
            q = 3 if y < 15 else 2 if y < 38 else 1
            if x > front - 3:
                q -= 1
            c = RED[max(0, q)]
            if 17 <= y <= 29 and 83 <= x <= front - 3:
                c = GLASS_D[3 if (x + y) % 15 in (2, 3, 4) else 2 if y < 21 else 1]
            if x in (81,) and y > 16:
                c = RED[1]
            if x == 82 and y > 16:
                c = RED[3]
            if y in (12, 13):
                c = RED[4 if y == 12 else 3]
            cv.set(x, y, c)
    box(cv, 84, 33, 5, 2, STEEL, 2)                         # handle, mirror, lamp, step
    box(cv, 97, 20, 3, 8, IRON, 2)
    for y in range(38, 42):
        for x in range(96, 101):
            cv.set(x, y, H('#fff4c8' if x > 97 else '#f3c04c'))
    box(cv, 2, 46, 100, 4, IRON, 1)
    box(cv, 38, 48, 14, 6, STEEL, 1)                        # fuel tank
    for x in (13, 30, 88):
        for y in range(43, 50):
            for k in range(-9, 10):
                if math.hypot(k, y - 51) < 9.4:
                    cv.set(x + k, y, IRON[0])
        wheel(cv, x, 51, 7)
    rim(cv, 0.55, 0.38)
    cv.shadow(52, 57, 49, 2.6, 66)
    return cv


NAVYC = H('#3b4b72')
GLASS_D = ramp('#1c3550', '#33648a', '#6aa6c6', '#c4e8f2')


def truck_v():
    cv = Art(26, 50)
    for y in range(2, 24):                                  # the cab beyond, its roof fairing
        for x in range(9, 43):
            q = 4 if y < 4 else 3 if x < 20 else 2 if x < 36 else 1
            cv.set(x, y, RED[q])
    for x in range(13, 39):
        for y in range(5, 11):
            cv.set(x, y, GLASS_D[3 if (x + y) % 13 in (2, 3) else 1 if y < 9 else 0])
    for y in range(20, 62):                                 # the box roof
        for x in range(2, 50):
            q = 4 if x < 4 or y == 20 else 3 if x < 34 else 2
            if (y - 20) % 10 == 9:
                q -= 1
            if (y - 20) % 10 == 0:
                q = min(4, q + 1)
            cv.set(x, y, VAN[q])
    for y in range(36, 41):
        for x in range(2, 50):
            cv.set(x, y, RED[3 if y == 36 else 2 if x < 40 else 1])
    for y in range(62, 88):                                 # the back: a roll door between posts
        for x in range(2, 50):
            if x < 5 or x > 46:
                c = VAN[3 if x < 5 else 1]
            elif y < 65:
                c = VAN[1 if y == 62 else 2]
            else:
                s = (y - 65) % 4
                c = VAN[[3, 2, 2, 0][s]]
                if 40 < x < 44 and 68 < y < 80:
                    c = VAN[1]
            cv.set(x, y, c)
    box(cv, 21, 80, 10, 3, IRON, 2)                         # latch
    box(cv, 2, 88, 48, 5, IRON, 1)
    for x0 in (3, 42):
        for x in range(x0, x0 + 7):
            for y in range(89, 92):
                cv.set(x, y, RED[4 if y == 89 else 3] if (x - x0) < 4 else H('#f3c04c'))
    for x in range(20, 32):                                 # the plate
        for y in range(89, 92):
            cv.set(x, y, CREAM[4] if (x + y) % 3 else IRON[1])
    for x0 in (5, 38):
        for y in range(92, 98):
            for x in range(x0, x0 + 9):
                cv.set(x, y, TYRE[2 if x == x0 + 1 else 1 if (x - x0) % 3 else 0])
    rim(cv, 0.55, 0.38)
    cv.shadow(27, 97, 23, 2.6, 66)
    return cv


def pallets():
    cv = Art(22, 16)
    for (y0, x0, w) in ((26, 2, 40), (21, 3, 38)):          # two pallets
        for x in range(x0, x0 + w):
            cv.set(x, y0, CARD[4]); cv.set(x, y0 + 1, CARD[2])
            if (x - x0) % 13 < 5:
                cv.set(x, y0 + 2, CARD[1]); cv.set(x, y0 + 3, CARD[1])
            cv.set(x, y0 + 4, CARD[2] if (x - x0) % 13 < 5 else CARD[0])
    for (x, y, w, h, t) in ((5, 5, 18, 16, 3), (24, 10, 14, 11, 2)):  # taped boxes
        box(cv, x, y, w, h, CARD, 2, 2)
        for yy in range(y, y + h):
            cv.set(x + w // 2, yy, CARD[4]); cv.set(x + w // 2 + 1, yy, CARD[3])
        for k in range(4):
            cv.set(x + 3 + k, y + h - 4, CREAM[4]); cv.set(x + 3 + k, y + h - 3, CREAM[3])
        cv.set(x + 3, y + h - 4, IRON[1]); cv.set(x + 5, y + h - 3, IRON[1])
    box(cv, 27, 5, 9, 6, RED, 2, 1)
    for x in range(4, 24):                                  # strapping
        cv.set(x, 12, PARKG[2])
    rim(cv, 0.55, 0.38)
    cv.shadow(23, 30, 20, 2.4, 60)
    return cv


def turbine():
    cv = Art(40, 132)
    cx = 40
    for y in range(28, 256):
        half = 3.4 + (y - 28) * 0.036
        for x in range(int(cx - half), int(cx + half) + 1):
            f = (x - cx + half) / (2 * half)
            q = 4 if f < 0.22 else 3 if f < 0.55 else 2 if f < 0.82 else 1
            if y in (92, 156, 214):
                q = max(0, q - 2)
            cv.set(x, y, STEEL[q])
    for y in range(230, 250):                               # the door and its steps
        for x in range(cx - 4, cx + 5):
            cv.set(x, y, STEEL[0] if x in (cx - 4, cx + 4) or y == 230 else GREEN[2 if x < cx else 1])
    cv.set(cx + 2, 241, BRASS[4])
    for y in range(238, 262):                               # a flared concrete base with a rail
        t = (y - 252) / 9
        if y < 252:
            continue
        w = 14 + (y - 252) * 0.7
        for x in range(int(cx - w), int(cx + w) + 1):
            cv.set(x, y, GRAN[4 if y == 252 else 3 if x < cx else 2])
    for y in range(15, 32):                                 # the nacelle
        for x in range(24, 60):
            d = ((x - 42) / 18.5) ** 4 + ((y - 23) / 8.6) ** 4
            if d < 1:
                cv.set(x, y, STEEL[4 if y < 18 else 3 if y < 24 else 2 if y < 28 else 1])
    for y in range(20, 26):
        for x in range(52, 58):
            if y % 2:
                cv.set(x, y, STEEL[1])
    for x in range(30, 50):
        cv.set(x, 26, RED[2]); cv.set(x, 27, RED[1])
    tube(cv, 53, 9, 16, 1, IRON, 3); cv.set(52, 9, IRON[3]); cv.set(54, 9, IRON[3])
    rim(cv, 0.5, 0.32)
    cv.shadow(46, 260, 26, 3, 66)
    return cv


def turbine_blades():
    cv = Art(64, 64)
    c = 64
    for k in range(3):
        a = -math.pi / 2 + k * 2 * math.pi / 3
        ux, uy = math.cos(a), math.sin(a); vx, vy = -uy, ux
        for i in range(0, 620):
            r = i / 10
            chord = 2.2 + 4.6 * max(0, 1 - abs(r - 13) / 13) if r < 13 else 6.2 * (1 - (r - 13) / 52) + 0.7
            if r < 5:
                chord = 2.4
            n = int(chord * 4)
            for j in range(-n // 3, n):
                s = j / 4
                x, y = c + ux * r + vx * s, c + uy * r + vy * s
                f = (j + n / 3) / (n * 4 / 3)
                col = STEEL[4 if f < 0.35 else 3 if f < 0.7 else 1]
                if 51 < r < 56:
                    col = RED[3 if f < 0.5 else 2]
                cv.set(int(x), int(y), col)
    for y in range(-6, 7):
        for x in range(-6, 7):
            d = math.hypot(x, y)
            if d < 6.4:
                cv.set(c + x, c + y, STEEL[4 if x + y < -3 else 3 if x + y < 2 else 1] if d < 5.4 else STEEL[0])
    rim(cv, 0.5, 0.3)
    return cv


def build():
    """name: (canvas, anchor, collide)"""
    f = {
        'tram_stop': (tram_stop(), (0.5, 0.9444), (3, 27, 38, 6)), 'tram_stop_v': (tram_stop_v(), (0.5, 0.963), (6, 22, 8, 26)),
        'cafe_table': (cafe_table(), (0.5, 0.9375), (3, 9, 18, 5)),
        'truck_v': (truck_v(), (0.5, 0.96), (2, 4, 22, 44)), 'truck_h': (truck_h(), (0.5, 0.93), (2, 14, 48, 14)),
        'turbine': (turbine(), (0.5, 0.97), (14, 120, 12, 10)), 'pallets': (pallets(), (0.5, 0.94), (1, 6, 20, 9)),
        'turbine_blades': (turbine_blades(), (0.5, 0.5), None),
    }
    for n in ('tram_stop', 'tram_stop_v', 'cafe_table', 'truck_v', 'truck_h', 'pallets', 'turbine'):
        cv, a, c = f[n]
        w = cv.copy(); snow_on(w, len(n), 0.9, 3)
        f[n + '@winter'] = (w, a, None)
    return f


if __name__ == '__main__':
    from PIL import Image
    A = build(); W = Image.new('RGBA', (1500, 1100), (150, 146, 140, 255)); x = y = 8; h = 0
    for n, (cv, _, _) in A.items():
        im = Image.new('RGBA', (cv.w, cv.h)); im.putdata([cv.get(i % cv.w, i // cv.w) for i in range(cv.w * cv.h)]); k = 2 if cv.h > 120 else 4
        im = im.resize((cv.w * k, cv.h * k), 0)
        if x + im.width > 1490:
            x = 8; y += h + 8; h = 0
        W.alpha_composite(im, (x, y)); x += im.width + 10; h = max(h, im.height)
    W.save('/tmp/transit.png')
