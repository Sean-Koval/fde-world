"""The Docks' own things at two art pixels per unit: the coaster at the long pier, the gantry crane, cargo and bollards.
Same frame sizes and places as the drawings they replace (scenes/zone-docks.js). Light from the upper left."""
import math
from pix import Art, hash2, hex2rgb
from flora import ramp, rim, snow_on
from furniture import OAK, IRON, BRASS, RED, CREAM, box, tube, line, ring, ellipse, poly

NAVY = ramp('#101a38', '#1b2d58', '#29467e', '#3d66a6', '#6f9bd2')
HULLR = ramp('#4a1a26', '#7d2a30', '#ad3f38', '#d4604a', '#f29a78')
WHITE = ramp('#8892a8', '#bcc4d0', '#e0e3e6', '#f5f4ee', '#ffffff')
GLASS = ramp('#16283e', '#28506f', '#4f8fb4', '#a9dceb')
GOLD = ramp('#7a4a1c', '#b9762a', '#e6a53a', '#f7c95c', '#ffeaa6')
GREEN = ramp('#173a2c', '#26604a', '#388a63', '#5cb383', '#a9e0b4')
STEEL = ramp('#2b2f42', '#4a5068', '#767d96', '#a7adc2', '#dfe2ec')
BLUE = ramp('#17294e', '#264a86', '#3a6cb4', '#6496d6', '#a9cbf2')
WARM = (255, 220, 140, 255)
W, H = 416, 236
DECK, WL = 160, 230


def container(cv, x, y, w, h, R, seed, end=False):
    """A steel box: ribs down its side, a lit rail along the top, doors with bars at one end."""
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            rib = (xx - x) % 5
            q = 3 if rib == 1 else 1 if rib == 4 else 2
            if yy < y + 2:
                q = 4 if yy == y else 3
            elif yy >= y + h - 2:
                q = 1 if yy == y + h - 2 else 0
            if xx == x:
                q = 3
            elif xx == x + w - 1:
                q = 0
            if hash2(xx // 2, yy // 3, seed) < 0.03:
                q = max(0, q - 1)
            cv.set(xx, yy, R[q])
    if end:
        d = 10
        for yy in range(y + 2, y + h - 2):
            for xx in range(x + w - d, x + w - 1):
                cv.set(xx, yy, R[1 if xx == x + w - d else 2])
            cv.set(x + w - 7, yy, STEEL[3]); cv.set(x + w - 4, yy, STEEL[3])


def ship(lit=False):
    cv = Art(W // 2, H // 2)
    glow = Art(W // 2, H // 2)                              # what shines after dark, its own picture
    x0, x1 = 8, 408

    def sheer(x):                                           # the deck line: up at both ends
        f = (x - x0) / (x1 - x0)
        return DECK + round(-15 * max(0, f - 0.62) ** 1.4 / 0.38 ** 1.4 - 5 * max(0, 0.16 - f) / 0.16) + 2

    # hull, plate by plate
    for x in range(x0, x1 + 1):
        yt = sheer(x)
        for y in range(yt, WL):
            k = (y - yt) / (WL - yt)
            if x > x1 - 62 * k ** 0.85 or x < x0 + 16 * k ** 2.2:
                continue
            f = (x - x0) / (x1 - x0)
            red = y > WL - 19
            R = HULLR if red else NAVY
            q = 3 if k < 0.16 else 2 if k < 0.6 else 1
            grain = hash2(x // 2, y // 2, 11) * 0.09
            if f < 0.015 + grain:
                q += 1
            if f > 0.72 + grain and k > 0.25:
                q -= 1
            if (y - DECK) % 15 == 14 and not red:           # strakes, and the plates' butts between them
                q -= 1
            elif (y - DECK) % 15 == 0 and k > 0.1 and not red:
                q = min(4, q + 1) if k < 0.5 else q
            if (x + ((y - DECK) // 15) * 23) % 58 == 0:
                q -= 1
            c = R[max(0, min(4, q))]
            if y <= yt + 3:
                c = WHITE[4 if y == yt else 3 if y == yt + 1 else 2 if f < 0.7 else 1]
            elif yt + 7 <= y <= yt + 8:
                c = GOLD[3 if f < 0.6 else 2]
            elif y >= WL - 21 and y <= WL - 19:
                c = WHITE[3 if f < 0.6 else 2]
            cv.set(x, y, c)
    for i, x in enumerate((58, 143, 236, 318, 352)):        # rust below the scuppers
        yt = sheer(x)
        cv.set(x, yt + 12, IRON[0]); cv.set(x + 1, yt + 12, IRON[0]); cv.set(x, yt + 13, IRON[1]); cv.set(x + 1, yt + 13, IRON[0])
        for y in range(yt + 14, min(WL - 22, yt + 26 + i * 4)):
            if hash2(x, y, 5) < 0.8:
                cv.set(x + (1 if hash2(y, x, 6) < 0.3 else 0), y, HULLR[1] if y < yt + 22 else NAVY[0])
    for k in range(6):                                      # portholes under the bridge
        ellipse(cv, 30 + k * 13, 184, 3.6, 3.6, lambda nx, ny, x, y: STEEL[4] if nx * nx + ny * ny > 0.55 and nx + ny < 0 else STEEL[1] if nx * nx + ny * ny > 0.55 else GLASS[1])
        ellipse(glow, 30 + k * 13, 184, 2.4, 2.4, lambda nx, ny, x, y: WARM)
    ax, ay = 356, sheer(356) + 20                           # the anchor in its hawse
    for (dx, dy) in [(0, k) for k in range(-6, 8)] + [(k, 8 - abs(k) // 2) for k in range(-6, 7)] + [(k, -4) for k in range(-3, 4)]:
        cv.set(ax + dx, ay + dy, IRON[3]); cv.set(ax + dx + 1, ay + dy + 1, IRON[0])
    for k in range(5):                                      # draught marks at the bow and stern
        for xx in range(4):
            cv.set(336 + xx - k, WL - 24 - k * 5, WHITE[3]); cv.set(28 + xx, WL - 24 - k * 5, WHITE[3])

    # the hold: coaming, and a deck cargo in two tiers (the crates go in here)
    box(cv, 112, 150, 190, 13, STEEL, 2, 2)
    for x in range(118, 300, 12):
        tube(cv, x, 153, 162, 2, STEEL, 1)
    stack = [(116, 132, 44, GOLD), (162, 132, 44, RED), (208, 132, 44, GREEN), (254, 132, 44, BLUE), (139, 114, 44, BLUE), (185, 114, 44, CREAM), (231, 114, 44, GOLD), (208, 96, 44, RED)]
    for i, (x, y, w, R) in enumerate(stack):
        container(cv, x, y, w, 18, R[-5:], i * 9 + 3, end=i % 2 == 0)
        cv.set(x, y, IRON[0]); cv.set(x + w - 1, y, IRON[0])
    # derrick between the hold and the bow
    tube(cv, 308, 12, 156, 5, WHITE, 3)
    for y in range(12, 150, 26):
        box(cv, 307, y, 7, 3, RED, 3, 1, False)
    line(cv, 311, 138, 262, 74, GOLD[3], 2); line(cv, 312, 139, 263, 75, GOLD[1])
    line(cv, 262, 74, 310, 20, IRON[3]); line(cv, 262, 75, 262, 93, IRON[3])
    box(cv, 296, 44, 30, 3, WHITE, 3, 1, False)             # the crosstree, a lamp at each end
    for x in (298, 321):
        box(cv, x, 47, 4, 4, IRON, 2, 1, False)
        ellipse(glow, x + 2, 52, 5, 4, lambda nx, ny, a, b: (255, 236, 180, int(230 * (1 - nx * nx - ny * ny) + 25)))
    for k in range(2):                                      # stays to the bow
        line(cv, 313, 14 + k * 30, 396 - k * 8, sheer(392) - 1, IRON[3] if k == 0 else IRON[2])
    box(cv, 300, 146, 24, 14, WHITE, 2, 2); box(cv, 306, 150, 8, 10, NAVY, 2)  # mast house
    box(cv, 336, 142, 20, 9, GREEN, 2, 2); ring(cv, 341, 146, 3, IRON[1], IRON[4]); ring(cv, 351, 146, 3, IRON[1], IRON[4])  # windlass

    # the bridge at the stern: three decks, a wheelhouse, wings, a funnel with the yard's star
    box(cv, 18, 122, 78, 38, WHITE, 3, 2)
    box(cv, 22, 98, 68, 26, WHITE, 3, 2)
    box(cv, 26, 74, 56, 24, WHITE, 3, 2)
    for (x, y, w) in ((14, 119, 88), (18, 95, 78), (22, 71, 66)):               # deck edges and what they shade
        box(cv, x, y, w, 4, WHITE, 3, 1, False)
        for xx in range(x + 4, x + w - 6):
            cv.set(xx, y + 4, WHITE[1]); cv.set(xx, y + 5, WHITE[2])
    for (y, x, n, s, ww, hh) in ((79, 30, 6, 9, 7, 10), (105, 28, 5, 13, 8, 8), (130, 26, 5, 14, 8, 8)):
        for i in range(n):
            wx = x + i * s
            box(cv, wx - 1, y - 1, ww + 2, hh + 2, STEEL, 1, 1, False); box(cv, wx, y, ww, hh, GLASS, 1, 1, False)
            for k in range(min(ww, hh) - 2):
                cv.set(wx + 1 + k, y + hh - 2 - k, GLASS[3 if k < 3 else 2])
            if hash2(i, y, 3) < 0.78 or y == 79:
                for yy in range(y, y + hh):
                    for xx in range(wx, wx + ww):
                        glow.set(xx, yy, (255, 214, 130, 255) if (xx - wx) + (yy - y) < 7 else (246, 176, 92, 255))
    box(cv, 84, 134, 10, 26, NAVY, 2, 1); cv.set(91, 148, BRASS[4])              # the door onto the deck
    box(cv, 80, 84, 16, 3, WHITE, 3, 1, False); tube(cv, 94, 74, 86, 1, STEEL, 3)  # the bridge wing
    for (x, y) in ((88, 112), (20, 140)):                                       # life rings
        for a in range(48):
            t = a / 48 * 2 * math.pi
            for r, dk in ((5, 0), (4, 1)):
                cv.set(round(x + math.cos(t) * r), round(y + math.sin(t) * r), (HULLR[3 - dk] if (a // 6) % 2 else WHITE[4 - dk]))
    for (x, y, w) in ((14, 113, 88), (18, 89, 6), (90, 89, 6), (22, 65, 66)):    # railings
        for xx in range(x, x + w):
            cv.set(xx, y, STEEL[4])
            if (xx - x) % 6 == 0:
                for yy in range(y, y + 6):
                    cv.set(xx, yy, STEEL[3])
    poly(cv, [(40, 32), (66, 32), (70, 72), (36, 72)], GOLD, 2)                  # funnel
    for y in range(40, 52):
        for x in range(34, 74):
            if cv.get(x, y)[3]:
                cv.set(x, y, NAVY[3 if x < 46 else 2 if x < 60 else 1])
    for (dx, dy) in ((0, -4), (0, -3), (-1, -2), (0, -2), (1, -2), (-4, -1), (-3, -1), (-2, -1), (-1, -1), (0, -1), (1, -1), (2, -1), (3, -1), (4, -1), (-2, 0), (-1, 0), (0, 0), (1, 0), (2, 0), (-2, 1), (-1, 1), (1, 1), (2, 1), (-3, 2), (3, 2)):
        cv.set(53 + dx, 46 + dy, GOLD[4])
    box(cv, 38, 28, 30, 5, IRON, 2, 1); box(cv, 46, 22, 5, 7, IRON, 1, 1); box(cv, 56, 20, 5, 9, IRON, 1, 1)
    tube(cv, 76, 34, 72, 2, WHITE, 3); line(cv, 70, 42, 84, 42, WHITE[3]); line(cv, 71, 50, 83, 50, WHITE[2])  # radar mast
    box(cv, 70, 32, 14, 4, WHITE, 3, 1); cv.set(76, 30, RED[4]); cv.set(77, 30, RED[3])
    ellipse(glow, 77, 30, 4, 4, lambda nx, ny, a, b: (255, 96, 80, int(200 * (1 - nx * nx - ny * ny) + 40)))
    poly(cv, [(6, 118), (18, 118), (18, 124), (8, 124)], HULLR, 3)              # the ensign staff's boat, slung at the stern
    line(cv, 8, 116, 12, 100, STEEL[3]); line(cv, 12, 100, 18, 100, STEEL[3])
    rim(cv, 0.5, 0.34)
    return glow if lit else cv


def crane(lit=False):
    """A yellow quay gantry: two braced legs on wheels, a boom with a trolley rail, a cab with glass on two sides."""
    cv = Art(56, 116)
    glow = Art(56, 116)
    for x in (10, 92):                                      # legs: box sections, lit left, a ladder on one
        for y in range(74, 220):
            for i in range(10):
                q = 4 if i == 0 else 3 if i < 4 else 2 if i < 8 else 1
                if (y - 74) % 24 == 0:
                    q = max(0, q - 1)
                cv.set(x + i, y, GOLD[q])
    for y in range(80, 214):
        cv.set(22, y, IRON[3]); cv.set(27, y, IRON[2])
        if y % 5 == 0:
            for x in range(22, 28):
                cv.set(x, y, IRON[4])
    for (y0, y1) in ((84, 124),):                           # the brace above head height
        line(cv, 20, y0, 91, y1, GOLD[3], 3); line(cv, 20, y0 + 3, 91, y1 + 3, GOLD[1])
        line(cv, 91, y0, 20, y1, GOLD[2], 3); line(cv, 91, y0 + 3, 20, y1 + 3, GOLD[0])
    box(cv, 8, 122, 96, 9, GOLD, 3, 2)
    for x in range(12, 100, 14):
        for k in range(7):
            cv.set(x + k, 130 - k, IRON[0]); cv.set(x + k + 1, 130 - k, IRON[0]); cv.set(x + k + 2, 130 - k, IRON[1])
    box(cv, 2, 46, 108, 24, GOLD, 3, 3)                     # the boom: a plate girder with stiffeners
    for x in range(8, 108, 12):
        for y in range(50, 67):
            cv.set(x, y, GOLD[1]); cv.set(x + 1, y, GOLD[4])
    box(cv, 0, 66, 112, 5, IRON, 2, 1)                      # the trolley rail
    box(cv, 84, 62, 22, 9, STEEL, 2, 1); ring(cv, 89, 71, 2, IRON[0], IRON[4]); ring(cv, 101, 71, 2, IRON[0], IRON[4])
    box(cv, 18, 12, 38, 36, BLUE, 2, 3)                     # the cab
    box(cv, 15, 9, 44, 5, WHITE, 3, 2)
    box(cv, 23, 19, 28, 17, GLASS, 1, 1, False)
    for k in range(13):
        for j in range(4):
            cv.set(26 + k + j, 34 - k, GLASS[3 if j < 2 else 2])
            cv.set(40 + min(k, 9) + (j > 1), 34 - k, GLASS[2])
    for y in range(19, 36):
        cv.set(37, y, BLUE[1])
        for x in range(23, 51):
            if x != 37:
                glow.set(x, y, (255, 214, 130, 255) if (x + y) % 23 < 17 else (240, 180, 100, 255))
    box(cv, 64, 26, 34, 20, IRON, 2, 2)                     # the winch house, with its vents
    for y in range(31, 43, 3):
        for x in range(68, 94):
            cv.set(x, y, IRON[1]); cv.set(x, y + 1, IRON[4 if x < 80 else 3])
    tube(cv, 60, 0, 12, 2, STEEL, 3); cv.set(60, 0, RED[4]); cv.set(61, 0, RED[3])
    ellipse(glow, 61, 2, 4, 4, lambda nx, ny, a, b: (255, 96, 80, int(200 * (1 - nx * nx - ny * ny) + 40)))
    for x in range(2, 112, 9):                              # the walkway's rail along the top
        tube(cv, x, 38, 46, 1, STEEL, 3) if x < 16 or x > 98 else None
    for x in (0, 84):                                       # the bogies: two wheels, a guard with stripes
        box(cv, x, 216, 28, 10, GOLD, 2, 2)
        for xx in range(x, x + 28):
            for yy in range(219, 225):
                if ((xx + yy) // 4) % 2:
                    cv.set(xx, yy, IRON[0])
        for wx in (x + 7, x + 20):
            ellipse(cv, wx, 227, 5, 5, lambda nx, ny, a, b: IRON[4] if nx * nx + ny * ny < 0.12 else IRON[2 if nx + ny < 0 else 0])
    rim(cv, 0.5, 0.34)
    return glow if lit else cv


def hook():
    """What hangs from the trolley: falls, a block, slings and a crate. Its anchor is the top of the falls."""
    cv = Art(18, 52)
    for x in (15, 20):
        for y in range(0, 58):
            cv.set(x, y, IRON[3 if y % 4 else 2])
    box(cv, 12, 54, 12, 9, GOLD, 2, 2)
    for k in range(4):
        cv.set(13 + k * 3, 58, IRON[0]); cv.set(14 + k * 3, 59, IRON[0])
    line(cv, 17, 63, 5, 74, OAK[4]); line(cv, 18, 63, 30, 74, OAK[2])
    box(cv, 3, 74, 30, 28, OAK, 3, 2)
    for y in range(82, 101, 7):
        for x in range(4, 32):
            cv.set(x, y, OAK[1]); cv.set(x, y + 1, OAK[4 if x < 18 else 3])
    for x in (3, 4, 5, 30, 31, 32):
        for y in range(74, 102):
            cv.set(x, y, OAK[4 if x == 3 else 2 if x < 10 else 1])
    for x in (12, 13, 23, 24):
        for y in range(74, 102):
            cv.set(x, y, STEEL[3 if x in (12, 23) else 1])
    rim(cv, 0.5, 0.34)
    return cv


def cargo(kind):
    """Three stacks, so no two berths look alike: boxes with a tarpaulin, containers, barrels and crates."""
    cv = Art(30, 26)
    if kind == 0:
        container(cv, 0, 26, 28, 24, GREEN, 3, True); container(cv, 30, 30, 28, 20, BLUE, 4, True); container(cv, 12, 6, 30, 21, RED[-5:], 5, True)
    elif kind == 1:
        def crate(x, y, w, h, s):
            box(cv, x, y, w, h, OAK, 3, 2)
            for yy in range(y + 5, y + h - 2, 5):
                for xx in range(x + 1, x + w - 1):
                    cv.set(xx, yy, OAK[1])
            for k in range(min(w, h) - 4):
                cv.set(x + 2 + k * (w - 4) // max(1, h - 4), y + 2 + k, OAK[4]); cv.set(x + 3 + k * (w - 4) // max(1, h - 4), y + 2 + k, OAK[1])
            for yy in range(y, y + h):
                cv.set(x + 1, yy, OAK[4]); cv.set(x + w - 2, yy, OAK[1])
        crate(0, 28, 25, 22, 1); crate(5, 9, 21, 20, 2)
        for bx in (28, 43):
            for yy in range(26, 50):
                for i in range(14):
                    f = (i + 0.5) / 14; q = 3 if f < 0.2 else 4 if f < 0.4 else 2 if f < 0.75 else 1
                    c = BLUE[q] if bx == 28 else HULLR[q]
                    if yy in (31, 32, 43, 44):
                        c = STEEL[max(0, q)]
                    cv.set(bx + i, yy, c)
            ellipse(cv, bx + 7, 26, 7, 2.6, lambda nx, ny, a, b, bx=bx: (BLUE if bx == 28 else HULLR)[4 if ny < 0.2 else 3])
            cv.set(bx + 9, 26, IRON[0]); cv.set(bx + 10, 26, IRON[0])
    else:
        poly(cv, [(4, 14), (40, 8), (57, 20), (58, 49), (1, 49), (1, 24)], GREEN, 2)        # a tarpaulin roped over the lot
        for x in (12, 26, 42):
            line(cv, x, 11, x - 4, 49, GREEN[1], 2); line(cv, x + 2, 11, x - 2, 49, GREEN[4])
        for x in range(1, 58):
            y = 34 + round(math.sin(x / 5.0) * 1.2); cv.set(x, y, OAK[5]); cv.set(x, y + 1, OAK[2])
            if hash2(x, 2, 8) < 0.5:
                cv.set(x, 47, GREEN[1])
        for x in range(3, 56, 9):
            line(cv, x, 35, x, 49, OAK[4])
    rim(cv, 0.5, 0.34)
    return cv


def bollard():
    """Cast iron, polished by rope, with a hawser round it that runs off over the quay's edge."""
    cv = Art(12, 12)
    for y in range(6, 21):
        w = 4 if y < 17 else 6
        for x in range(12 - w, 12 + w):
            f = (x - 12 + w) / (2 * w); cv.set(x, y, IRON[3 if f < 0.18 else 4 if f < 0.36 else 2 if f < 0.72 else 1])
    ellipse(cv, 12, 5, 7.5, 3.6, lambda nx, ny, a, b: IRON[4 if nx + ny * 1.6 < -0.5 else 3 if nx < 0.3 else 1])
    for j, y in enumerate((11, 13, 15)):
        for x in range(7, 18):
            cv.set(x, y, OAK[5 if x < 11 else 4]); cv.set(x, y + 1, OAK[2])
    line(cv, 17, 16, 22, 23, OAK[4], 2)
    rim(cv, 0.5, 0.34)
    return cv


def build():
    f = {
        'dock_ship': (ship(), (0, 0), None), 'dock_ship_lit': (ship(True), (0, 0), None),
        'dock_crane': (crane(), (0, 0), None), 'dock_crane_lit': (crane(True), (0, 0), None), 'dock_hook': (hook(), (0.5, 0), None),
        'dock_bollard': (bollard(), (0.5, 0.9), None),
    }
    for k in range(3):
        f['dock_cargo_%d' % k] = (cargo(k), (0.5, 0.96), None)
    for n in list(f):
        if n.endswith('_lit') or n == 'dock_hook':
            continue
        w = f[n][0].copy(); snow_on(w, len(n), 0.9, 3)
        f[n + '@winter'] = (w, f[n][1], None)
    return f


if __name__ == '__main__':
    from PIL import Image
    A = build(); S = Image.new('RGBA', (1500, 1000), (88, 128, 166, 255)); x = y = 8; h = 0
    for n, (cv, _, _) in A.items():
        im = Image.new('RGBA', (cv.w, cv.h)); im.putdata([cv.get(i % cv.w, i // cv.w) for i in range(cv.w * cv.h)]); k = 2 if cv.h > 70 else 4
        im = im.resize((cv.w * k, cv.h * k), 0)
        if '_lit' in n or '@' in n:
            continue
        if x + im.width > 1490:
            x = 8; y += h + 8; h = 0
        S.alpha_composite(im, (x, y)); x += im.width + 10; h = max(h, im.height)
    S.save('/tmp/docks.png')
