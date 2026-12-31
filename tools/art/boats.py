"""Boats and birds at two art pixels per unit. Boats sit with their waterline on the bottom row of the frame, seen side on,
bow to the right; the ripple under them is drawn by the game. Birds are small loops of frames. Light from the upper left."""
import math
from pix import Art, hex2rgb
from flora import ramp, rim
from furniture import OAK, IRON, BRASS, RED, CREAM, box, tube, line

SAIL = ramp('#8f8ba6', '#bdb8cc', '#e2ddd8', '#f6f1e4', '#fffdf6')
JIB = ramp('#8a3a2c', '#c4622f', '#ec9640', '#f9c35c', '#ffe59a')
NAVY = ramp('#131f3f', '#1f3563', '#30548c', '#4a7cb8', '#86b2dc')
TEAL = ramp('#0e3a42', '#18606a', '#2a8b8c', '#58b9ab', '#a4e2cc')
WHITE = ramp('#8892a8', '#bcc4d0', '#e0e3e6', '#f5f4ee', '#ffffff')
GLASS = ramp('#1c3550', '#2f5f86', '#5c9cc0', '#b4e0ee')
H = lambda c: tuple(hex2rgb(c)) + (255,)
CORK = ramp('#8d3b22', '#d4602c', '#f58a3c', '#ffc07a')


def hull(cv, x0, x1, top, wl, R, sheer=4, rake=7, stripe=None, planks=False):
    """A hull from stern x0 to bow x1: the deck line dips amidships by `sheer`, the bow leans out by `rake`."""
    for x in range(x0, x1 + 1):
        f = (x - x0) / (x1 - x0)
        yt = top + round(sheer * (1 - (2 * f - 0.9) ** 2 * 1.1)) if f < 0.98 else top - 1
        yt = max(top - 2, min(top + sheer, yt))
        for y in range(yt, wl):
            k = max(0, (y - top) / max(1, wl - top))
            if x > x1 - rake * k ** 0.9 or x < x0 + 3 * k ** 1.5:
                continue
            q = 3 if k < 0.28 else 2 if k < 0.68 else 1
            if f < 0.06:
                q += 1
            if f > 0.88:
                q -= 1
            c = R[max(0, min(len(R) - 1, q))]
            if y <= yt + 1:
                c = OAK[5 if y == yt else 3]
            elif stripe and yt + 4 <= y <= yt + 5:
                c = stripe[3 if f < 0.6 else 2]
            elif planks and (y - yt) % 4 == 0:
                c = R[max(0, q - 1)]
            elif y >= wl - 2:
                c = R[0]
            cv.set(x, y, c)


def sail(cv, pts, R, seams=6, curve=0.12, num=None):
    """A sail with a belly: pts = (mast foot, mast head, clew). Bands of tone run with the cloth."""
    (ax, ay), (hx, hy), (cx, cy) = pts
    for y in range(int(hy), int(max(ay, cy)) + 1):
        t = (y - hy) / max(1, ay - hy)
        xm = hx + (ax - hx) * min(1, t)
        xl = hx + (cx - hx) * (y - hy) / max(1, cy - hy)
        belly = math.sin(min(1, t) * math.pi) * abs(cx - ax) * curve
        xl += belly if cx > ax else -belly
        lo, hi = sorted((xm, xl))
        if y > ay + (cy - ay) * 1.0 and cy > ay:
            continue
        for x in range(int(lo), int(hi) + 1):
            f = (x - lo) / max(1, hi - lo)
            q = 4 if f < 0.24 else 3 if f < 0.7 else 2
            if cx < ax:
                q = 3 if f < 0.3 else 4 if f < 0.6 else 3 if f < 0.86 else 2
            if (y - int(hy)) % seams == 0 and y > hy + 4:
                q -= 1
            if x == int(lo) or x == int(hi):
                q -= 1
            cv.set(x, y, R[max(0, q)])


def sailboat():
    cv = Art(44, 54)
    wl = 108
    hull(cv, 6, 82, 90, wl, NAVY, sheer=4, rake=9, stripe=CREAM)
    for x in range(26, 48):                                 # the cabin top and its ports
        for y in range(86, 93):
            cv.set(x, y, WHITE[4 if y < 88 else 3 if x < 40 else 2])
    for x in (30, 36, 42):
        box(cv, x, 89, 3, 2, GLASS, 2, 1, False)
    sail(cv, ((40, 82), (42, 5), (8, 84)), SAIL, 9)
    sail(cv, ((47, 82), (44, 14), (78, 86)), JIB, 10)
    tube(cv, 42, 2, 92, 3, OAK, 3)
    for x in range(8, 43):                                  # boom
        cv.set(x, 85, OAK[4]); cv.set(x, 86, OAK[1])
    line(cv, 44, 4, 80, 88, IRON[3])
    line(cv, 42, 4, 8, 90, IRON[3])
    for k in range(7):                                      # a pennant
        for j in range(3 - k // 3):
            cv.set(45 + k, 2 + j, RED[3 if j == 0 else 2])
    for (x, y) in ((16, 86), (17, 86), (16, 87), (17, 87), (15, 88), (16, 88), (17, 88), (18, 88), (16, 89), (17, 89)):
        cv.set(x, y, CORK[2] if y > 87 else H('#e8b088'))       # the sailor at the tiller
    for x in (15, 16, 17, 18):
        cv.set(x, 85, WHITE[4])
    rim(cv, 0.55, 0.38)
    return cv


def motorboat():
    cv = Art(40, 20)
    wl = 40
    hull(cv, 4, 76, 22, wl, WHITE, sheer=3, rake=13, stripe=RED)
    for x in range(8, 74):                                  # red below the rail
        for y in range(33, wl):
            if cv.get(x, y)[3]:
                cv.set(x, y, RED[2 if y < 36 else 1])
    for y in range(8, 24):                                  # windshield, raked
        for x in range(40 + (24 - y) // 3 - 4, 52 - (y < 11)):
            cv.set(x, y, GLASS[3 if (x + y) % 11 < 3 else 2 if y < 16 else 1])
    for x in range(24, 52):                                 # the canopy
        for y in (5, 6, 7):
            cv.set(x, y, NAVY[4 if y == 5 else 3 if y == 6 else 1])
    for x in (26, 38):
        tube(cv, x, 8, 24, 2, IRON, 3)
    box(cv, 30, 17, 8, 7, RED, 2)                           # seat
    box(cv, 2, 20, 7, 12, IRON, 2); box(cv, 3, 32, 3, 7, IRON, 1)   # outboard
    rim(cv, 0.55, 0.38)
    return cv


def rowboat():
    cv = Art(36, 16)
    wl = 32
    hull(cv, 4, 68, 14, wl, OAK, sheer=5, rake=9, planks=True)
    for x in range(8, 63):                                  # looking down into it
        for y in range(15, 20):
            if cv.get(x, y)[3] and cv.get(x, y - 1)[3]:
                cv.set(x, y, OAK[1 if y < 18 else 0])
    for x in (20, 38, 52):
        for y in range(15, 21):
            for k in range(5):
                cv.set(x + k, y, OAK[4 if y < 17 else 2])
    line(cv, 30, 16, 12, 28, OAK[4], 1); line(cv, 31, 16, 13, 28, OAK[2], 1)
    for (x, y) in ((11, 28), (10, 29), (11, 29), (9, 30), (10, 30), (12, 28)):
        cv.set(x, y, OAK[5])
    for x in range(6, 14):                                  # a coil of rope in the stern
        cv.set(x, 13 + (x % 3 == 0), CREAM[2 if x % 2 else 3])
    rim(cv, 0.55, 0.38)
    return cv


def trawler():
    """A little harbour workboat with a wheelhouse, a mast and a net drum."""
    cv = Art(56, 46)
    wl = 92
    hull(cv, 4, 107, 64, wl, TEAL, sheer=6, rake=12, stripe=CREAM)
    for x in range(8, 104):
        for y in range(85, wl):
            if cv.get(x, y)[3]:
                cv.set(x, y, RED[2 if y < 88 else 1])
    box(cv, 52, 36, 32, 32, WHITE, 2)                       # wheelhouse
    for x in range(49, 88):
        for y in (32, 33, 34, 35):
            cv.set(x, y, RED[4 if y == 32 else 3 if x < 70 else 2] if y < 35 else RED[0])
    for x in (56, 65, 74):
        box(cv, x, 40, 7, 9, GLASS, 2, 1, False)
        for k in range(4):
            cv.set(x + 1 + k, 46 - k, GLASS[3])
    box(cv, 57, 53, 9, 15, OAK, 3); cv.set(64, 61, BRASS[4])
    for (cx, cy) in ((76, 58),):                            # a life ring
        for a in range(40):
            t = a / 40 * 2 * math.pi
            cv.set(round(cx + math.cos(t) * 4), round(cy + math.sin(t) * 4), CORK[2] if (a // 5) % 2 else WHITE[4])
            cv.set(round(cx + math.cos(t) * 3), round(cy + math.sin(t) * 3), CORK[1] if (a // 5) % 2 else WHITE[2])
    box(cv, 60, 22, 9, 10, IRON, 2); box(cv, 59, 21, 11, 3, RED, 2)  # funnel
    tube(cv, 40, 6, 68, 3, OAK, 3)                          # mast and boom
    line(cv, 41, 24, 14, 44, OAK[3], 2); line(cv, 41, 8, 14, 43, IRON[3]); line(cv, 42, 8, 100, 62, IRON[3])
    line(cv, 14, 45, 16, 58, IRON[3])
    for i in range(9):                                      # the net, piled on the drum
        for j in range(18):
            if ((j - 9) / 9) ** 2 + ((i - 5) / 5.5) ** 2 < 1:
                cv.set(12 + j, 58 + i, NAVY[3 if (i + j) % 3 == 0 else 2 if (i * 2 + j) % 4 else 1])
    for x in range(32, 48, 8):
        box(cv, x - 2, 58, 7, 8, CORK, 1)                   # fish boxes
    for x in range(88, 104, 5):                             # bow rail
        tube(cv, x, 58, 66, 1, IRON, 3)
    line(cv, 86, 58, 104, 58, WHITE[3])
    rim(cv, 0.55, 0.38)
    return cv


def buoy():
    cv = Art(10, 18)
    for y in range(24, 36):
        w = [5, 7, 8, 9, 9, 9, 8, 8, 7, 6, 5, 4][y - 24]
        for x in range(10 - w, 10 + w):
            f = (x - 10 + w) / (2 * w)
            cv.set(x, y, RED[4 if f < 0.2 and y < 29 else 3 if f < 0.4 else 2 if f < 0.75 else 1])
    for y in range(10, 25):
        w = 1 + (y - 10) * 0.3
        cv.set(round(10 - w), y, RED[3]); cv.set(round(10 + w) - 1, y, RED[1])
        if y in (14, 19):
            for x in range(round(10 - w), round(10 + w)):
                cv.set(x, y, RED[2])
    box(cv, 7, 5, 6, 6, BRASS, 2)
    cv.set(9, 7, H('#fff6d8')); cv.set(10, 7, H('#fff6d8'))
    rim(cv, 0.6, 0.4)
    return cv


# ------------------------------------------------------------------ birds
def gull(f):
    """Seen a little from above, wings up / level / down / level."""
    cv = Art(16, 11)
    W, G, K = WHITE, IRON, IRON
    up = [-6, -2, 4, -1][f]
    for s in (-1, 1):
        for k in range(1, 14):
            t = k / 13
            y = 11 + up * math.sin(t * 1.9) + (1.5 * t if f != 2 else -2 * t)
            for j in range(3 if t < 0.55 else 2):
                cv.set(round(16 + s * k), round(y) + j, K[0] if t > 0.86 else (W[4] if j == 0 else G[4] if t < 0.8 else G[3]))
    for x in range(12, 21):
        for y in range(10, 14):
            if ((x - 16) / 4.6) ** 2 + ((y - 11.6) / 2.1) ** 2 < 1:
                cv.set(x, y, W[4 if y < 12 else 2])
    for (x, y) in ((20, 10), (21, 10), (20, 11), (21, 11)):
        cv.set(x, y, W[4])
    cv.set(21, 10, K[0]); cv.set(22, 11, BRASS[3]); cv.set(23, 11, BRASS[2])
    cv.set(11, 11, W[2]); cv.set(10, 11, W[1])
    rim(cv, 0.55, 0.3)
    return cv


PIG = ramp('#2a2f45', '#4c5470', '#747d99', '#a3abbf', '#d3d8e2')
SPAR = ramp('#3a2420', '#6b4231', '#9b6a44', '#cda06a', '#efd9ae')


def small_bird(kind, f):
    """kind pigeon | sparrow. f: 0 stands, 1 steps, 2 pecks, 3 wings up, 4 wings down."""
    big = kind == 'pigeon'
    R = PIG if big else SPAR
    cv = Art(10, 9)
    bx, by, rx, ry = (9, 11, 5.4, 3.3) if big else (9, 12, 4, 2.7)
    fly = f >= 3
    if fly:
        by -= 2
    for y in range(18):
        for x in range(20):
            dx, dy = (x + 0.5 - bx) / rx, (y + 0.5 - by) / ry
            if dx * dx + dy * dy < 1:
                q = 3 if dy < -0.3 else 2 if dy < 0.45 else 1
                cv.set(x, y, R[q + (1 if not big and dy > 0.3 else 0)])
    for k in range(4 if big else 3):                        # tail
        cv.set(round(bx - rx) - k + 1, by + (k // 2 if not fly else 0), R[1]); cv.set(round(bx - rx) - k + 1, by + 1 + (k // 2 if not fly else 0), R[0])
    hx, hy = (15, 14) if f == 2 else (14, 7 - (2 if fly else 0) + (0 if big else 2))
    for y in range(-2, 2):
        for x in range(-2, 2):
            if abs(x + 0.5) + abs(y + 0.5) < 2.6:
                cv.set(hx + x, hy + y, R[1 if big else 2] if y > -1 else R[2 if big else 1])
    if big:
        for (x, y, c) in ((12, 9, H('#3f9a86')), (13, 9, H('#8a5fa8')), (12, 10, H('#6a4a92'))):
            if f != 2:
                cv.set(x, y - (2 if fly else 0), c)
        if not fly:
            for x in range(5, 11):
                cv.set(x, 11, PIG[1]); 
    cv.set(hx, hy - 1, H('#ffb040') if big else H('#16181f'))
    cv.set(hx + 2, hy + (1 if f == 2 else 0), BRASS[3] if not big else PIG[4]); 
    if not fly:
        a, b = (7, 11) if f != 1 else (8, 10)
        for x in (a, b):
            cv.set(x, 15, CORK[1]); cv.set(x, 16, CORK[1]); cv.set(x + 1, 16, CORK[0])
    else:
        for k in range(7):
            y = by - 1 - k if f == 3 else by + 1 + k // 2
            for j in range(4 - k // 2):
                cv.set(8 - k // 2 + j, y, R[3 if j == 0 else 2 if k < 5 else 1])
    rim(cv, 0.55, 0.32)
    if not fly:
        cv.shadow(9, 16, 6, 1.4, 60)
    return cv


def butterfly(f, R):
    cv = Art(5, 5)
    w = 3 if f == 0 else 1
    for s in (-1, 1):
        for k in range(1, w + 1):
            for y in range(3 if k < 3 else 4, 7 if k < 3 else 6):
                cv.set(5 + s * k - (s < 0) * 0, y, R[3 if y < 5 else 2])
    for y in range(3, 8):
        cv.set(5, y, IRON[0])
    return cv


def build():
    out = {}

    def add(n, cv, a=(0.5, 1.0)):
        out[n] = (cv, {'a': a})
    add('boat_sail', sailboat()); add('boat_motor', motorboat()); add('boat_row', rowboat()); add('boat_trawler', trawler()); add('buoy', buoy())
    for f in range(4):
        add('gull_%d' % f, gull(f), (0.5, 0.5))
    for k in ('pigeon', 'sparrow'):
        for f in range(5):
            add('%s_%d' % (k, f), small_bird(k, f), (0.5, 0.9))
    for i, R in enumerate((ramp('#a35a1c', '#d98a2e', '#f6c44e', '#fff0b0'), ramp('#3a5aa8', '#5c86d0', '#8fbcf0', '#dcefff'), ramp('#b8a8b8', '#ddd0d8', '#f6eef0', '#ffffff'))):
        for f in range(2):
            add('butterfly%d_%d' % (i, f), butterfly(f, R), (0.5, 0.5))
    return out


if __name__ == '__main__':
    from PIL import Image
    A = build(); W = Image.new('RGBA', (1500, 760), (70, 120, 170, 255)); x = y = 8; h = 0
    for n, (cv, m) in A.items():
        im = Image.new('RGBA', (cv.w, cv.h)); im.putdata([cv.get(i % cv.w, i // cv.w) for i in range(cv.w * cv.h)]); k = 4 if cv.w > 40 else 6
        im = im.resize((cv.w * k, cv.h * k), 0)
        if x + im.width > 1490:
            x = 8; y += h + 8; h = 0
        W.alpha_composite(im, (x, y)); x += im.width + 10; h = max(h, im.height)
    W.save('/tmp/boats.png')
