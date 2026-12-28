"""Props: street furniture, vegetation, cars, office furniture.

Each frame: (name, Canvas, meta) where meta has anchor (normalised 0..1, the
ground contact point, use as Phaser origin), collide (pixel rect inside the
frame, or None) and anim (list of frame names, or None).
"""
from pix import Canvas, blob, Rng

META = {
    'anchor': 'normalised [0..1] origin at the object\'s ground contact point; use sprite.setOrigin(ax, ay) and depth-sort by y',
    'collide': 'pixel rect relative to the frame top-left (ground footprint), or null',
    'anim': 'list of frame names to cycle (about 6 fps), or null',
    'cars': '_h frames face right (flipX for left); _v frames face down (towards the camera)',
    'lamp_lit': 'same size as lamp; includes a soft additive-friendly glow',
}

FRAMES = []


def add(name, cv, anchor, collide=None, anim=None):
    FRAMES.append((name, cv, {'anchor': [round(anchor[0], 4), round(anchor[1], 4)],
                              'collide': collide, 'anim': anim}))


def foot(cv, y):
    """Anchor helper: bottom-centre at pixel row y."""
    return (0.5, (y + 1) / cv.h)


# ------------------------------------------------------------- vegetation ---
# -------------------------------------------------------- street furniture ---
def bus_stop():
    cv = Canvas(44, 42)
    # rear glass panel (behind bench)
    cv.rect(4, 10, 30, 20, 'u3')
    for x in range(4, 34):
        cv.set(x, 10 + (x % 7 == 0), 'u4')
    for i in range(6):
        cv.set(8 + i, 26 - i, 'u4')
        cv.set(20 + i, 24 - i, 'u4')
    # ad panel on the right
    cv.rect(34, 10, 6, 20, 'y2')
    cv.rect(35, 12, 4, 8, 'r2')
    cv.rect(35, 21, 4, 2, 'white')
    cv.rect(35, 24, 3, 1, 'white')
    # frame posts
    for x in (3, 33, 40):
        cv.rect(x, 8, 1 if x != 40 else 1, 24, 's0')
    cv.vline(3, 8, 24, 's1')
    # roof (seen from above: a slab with depth)
    cv.rect(1, 3, 42, 5, 's2')
    cv.hline(1, 3, 42, 's4')
    cv.hline(1, 4, 42, 's3')
    cv.rect(1, 8, 42, 2, 's0')
    cv.hline(2, 7, 40, 's1')
    # bench inside
    cv.rect(8, 26, 22, 3, 'w3')
    cv.hline(8, 26, 22, 'w4')
    cv.hline(8, 28, 22, 'w1')
    cv.rect(10, 29, 2, 3, 's0')
    cv.rect(26, 29, 2, 3, 's0')
    # sign pole
    cv.rect(41, 0, 3, 3, 'u1')
    cv.set(42, 1, 'white')
    cv.outline(bottom='ink')
    cv.shadow(22, 34, 20, 3)
    add('bus_stop', cv, foot(cv, 33), {'x': 2, 'y': 26, 'w': 40, 'h': 8})


def fountain(frame):
    cv = Canvas(48, 42)
    # outer basin (stone ring seen from above)
    cv.ellipse(24, 28, 22, 10, 'c2')
    cv.ellipse(24, 27, 21, 9, 'c3')
    cv.ellipse(24, 28, 18, 7, 'c1')       # inner wall shadow
    cv.ellipse(24, 29, 17.5, 6.2, 'u2')   # water
    # front lip of basin (vertical face)
    for x in range(3, 46):
        dx = (x + 0.5 - 24) / 22.0
        if abs(dx) < 1:
            yb = 28 + 10 * (1 - dx * dx) ** 0.5
            for y in range(int(yb) - 1, int(yb) + 3):
                cv.set(x, y, 'c1' if x > 30 else 'c2')
            cv.set(x, int(yb) + 3, 'c0')
    # ripples (animated)
    import math
    for k in range(4):
        a = (k * 1.6 + frame * 0.55)
        x = int(24 + math.cos(a) * (8 + (k % 2) * 4))
        y = int(29 + math.sin(a) * 3)
        cv.hline(x - 1, y, 3, 'u3')
        cv.set(x, y, 'u4')
    # central pedestal and bowl
    cv.rect(21, 14, 6, 15, 'c3')
    cv.vline(21, 14, 15, 'c4')
    cv.vline(26, 14, 15, 'c1')
    cv.ellipse(24, 14, 8, 3, 'c2')
    cv.ellipse(24, 13.5, 7, 2.2, 'u3')
    cv.hline(17, 15, 14, 'c1')
    cv.hline(18, 16, 12, 'c0')
    # water jet + falling droplets, three phases
    h = [9, 11, 10][frame]
    cv.rect(23, 13 - h, 2, h, 'u4')
    cv.set(23, 13 - h - 1, 'white')
    cv.vline(24, 13 - h, h, 'u3')
    sprays = [[(19, 5), (29, 6), (17, 9), (31, 10)],
              [(18, 4), (30, 4), (16, 8), (32, 8), (20, 1)],
              [(20, 5), (28, 5), (18, 9), (30, 9), (27, 1)]][frame]
    for (x, y) in sprays:
        cv.set(x, y, 'u4')
        cv.set(x, y + 1, 'u3')
    # streams from bowl into basin
    for (x0, side) in [(16, -1), (31, 1)]:
        for y in range(16, 26):
            xx = x0 + side * ((y - 16) // 4)
            if (y + frame) % 3 != 0:
                cv.set(xx, y, 'u3' if (y + frame) % 2 else 'u4')
    cv.outline(bottom='ink2')
    cv.shadow(24, 39, 22, 2.5)
    add('fountain_%d' % frame, cv, foot(cv, 39), {'x': 3, 'y': 20, 'w': 42, 'h': 20},
        ['fountain_0', 'fountain_1', 'fountain_2'])


# ------------------------------------------------------------------ cars ---
CAR = {'red': ('r1', 'r2', 'r3'), 'blue': ('u1', 'u2', 'u3'), 'white': ('s3', 's5', 'white')}


def car_h(colour):
    lo, mid, hi = CAR[colour]
    cv = Canvas(34, 22)
    # lower body
    cv.rect(1, 9, 32, 8, mid)
    cv.hline(1, 9, 32, hi)
    cv.rect(1, 15, 32, 2, lo)
    cv.hline(2, 13, 30, lo)                 # door crease
    cv.vline(16, 10, 5, lo)                 # door seam
    cv.set(19, 11, 's1')                    # handle
    cv.set(9, 11, 's1')
    # cabin / roof seen from above
    cv.rect(7, 2, 20, 7, mid)
    cv.rect(9, 3, 15, 4, hi)                # roof panel
    cv.hline(9, 3, 15, 'white' if colour != 'white' else 's5')
    # windows
    cv.rect(7, 6, 6, 3, 'u0')               # rear window
    cv.rect(23, 5, 5, 4, 'u0')              # windscreen
    cv.set(24, 6, 'u3')
    cv.set(25, 5, 'u4')
    cv.rect(8, 6, 4, 1, 'u2')
    cv.rect(13, 7, 10, 2, 'u1')             # side glass strip
    cv.hline(14, 7, 4, 'u3')
    # lights
    cv.rect(32, 10, 2, 2, 'y3')
    cv.rect(0, 10, 1, 2, 'r2')
    # bumpers
    cv.rect(31, 15, 3, 2, 's2')
    cv.rect(0, 15, 2, 2, 's2')
    # wheels
    for x in (5, 24):
        cv.rect(x, 15, 6, 5, 'ink2')
        cv.rect(x + 1, 16, 4, 3, 's0')
        cv.rect(x + 2, 17, 2, 1, 's3')
    cv.outline(bottom='ink')
    cv.shadow(17, 20, 16, 2)
    add('car_%s_h' % colour, cv, foot(cv, 20), {'x': 1, 'y': 10, 'w': 32, 'h': 11})


def car_v(colour):
    """Car seen from above-front, nose towards the camera."""
    lo, mid, hi = CAR[colour]
    cv = Canvas(20, 32)
    # wheels first (peek out at the sides)
    for (x, y) in [(1, 5), (17, 5), (1, 20), (17, 20)]:
        cv.rect(x, y, 2, 5, 'ink2')
        cv.set(x if x < 10 else x + 1, y + 1, 's0')
    # body silhouette with rounded corners
    cv.rect(2, 2, 16, 27, mid)
    for (x, y) in [(2, 2), (17, 2), (2, 28), (17, 28)]:
        cv.set(x, y, None)
    cv.vline(2, 3, 25, hi)
    cv.vline(17, 3, 25, lo)
    cv.hline(3, 2, 14, hi)
    # trunk lid + rear window
    cv.hline(4, 5, 12, lo)
    cv.rect(4, 6, 12, 3, 'u0')
    cv.hline(5, 6, 5, 'u1')
    # roof (lit from the top-left)
    cv.rect(4, 9, 12, 9, hi)
    cv.vline(15, 9, 9, mid)
    cv.hline(4, 17, 12, mid)
    cv.set(5, 10, 'white' if colour != 'white' else 's5')
    cv.set(6, 10, 'white' if colour != 'white' else 's5')
    cv.set(5, 11, 'white' if colour != 'white' else 's5')
    # windscreen
    cv.rect(4, 18, 12, 4, 'u0')
    cv.rect(5, 18, 10, 1, 'u1')
    for i in range(3):
        cv.set(6 + i, 21 - i, 'u3')
    cv.set(12, 19, 'u4')
    # side mirrors
    cv.set(1, 18, mid)
    cv.set(18, 18, lo)
    # hood with a centre crease
    cv.rect(3, 22, 14, 5, mid)
    cv.hline(3, 22, 14, hi)
    cv.vline(9, 23, 4, hi)
    cv.vline(10, 23, 4, lo)
    # front: headlights, grille, bumper
    cv.rect(2, 26, 16, 3, lo)
    cv.rect(3, 26, 3, 2, 'y3')
    cv.set(3, 26, 'white')
    cv.rect(14, 26, 3, 2, 'y3')
    cv.rect(7, 27, 6, 1, 's0')
    cv.hline(3, 29, 14, 's2')
    cv.hline(4, 30, 12, 's1')
    cv.outline(bottom='ink')
    cv.shadow(10, 30.5, 9, 1.5)
    add('car_%s_v' % colour, cv, foot(cv, 30), {'x': 1, 'y': 4, 'w': 18, 'h': 27})


# ----------------------------------------------------------------- office ---
def desk(computer):
    cv = Canvas(32, 26)
    # top surface (3/4 view)
    cv.rect(1, 8, 30, 8, 'w3')
    cv.hline(1, 8, 30, 'w4')
    cv.hline(1, 15, 30, 'w2')
    for x in (9, 22):
        cv.set(x, 11, 'w2')
        cv.set(x + 1, 11, 'w2')
    # front panel + legs
    cv.rect(1, 16, 30, 3, 'w2')
    cv.hline(1, 16, 30, 'w1')
    cv.rect(2, 19, 2, 5, 'w1')
    cv.rect(28, 19, 2, 5, 'w1')
    cv.rect(20, 16, 10, 7, 'w2')           # drawer pedestal
    cv.hline(20, 19, 10, 'w1')
    cv.rect(24, 17, 2, 1, 'y2')
    cv.rect(24, 20, 2, 1, 'y2')
    cv.vline(29, 16, 7, 'w1')
    if computer:
        # monitor
        cv.rect(8, 0, 14, 10, 's0')
        cv.rect(9, 1, 12, 7, 'u1')
        cv.rect(9, 1, 12, 2, 'u2')
        cv.hline(10, 4, 6, 'u3')
        cv.hline(10, 6, 8, 't2')
        cv.set(19, 2, 'u4')
        cv.rect(14, 10, 2, 2, 's0')
        cv.rect(12, 12, 6, 1, 's1')
        # keyboard + mouse
        cv.rect(9, 13, 10, 2, 's4')
        cv.hline(9, 14, 10, 's3')
        cv.rect(21, 13, 2, 2, 's5')
        # mug
        cv.rect(4, 10, 3, 3, 'white')
        cv.set(7, 11, 's4')
        cv.set(5, 10, 'w1')
        # papers
        cv.rect(24, 10, 5, 4, 'c4')
        cv.hline(25, 11, 3, 's3')
    else:
        cv.rect(5, 10, 6, 4, 'c4')
        cv.hline(6, 11, 4, 's3')
        cv.hline(6, 12, 3, 's3')
        cv.rect(20, 10, 3, 4, 'g2')
        cv.rect(20, 9, 3, 1, 'g3')
    cv.outline(bottom='ink')
    cv.shadow(16, 24.5, 15, 1.6)
    add('desk_computer' if computer else 'desk', cv, foot(cv, 24), {'x': 1, 'y': 12, 'w': 30, 'h': 12})


def chair():
    cv = Canvas(14, 20)
    cv.rect(3, 1, 8, 8, 's0')        # backrest
    cv.rect(4, 2, 6, 6, 's1')
    cv.hline(4, 2, 6, 's2')
    cv.rect(2, 9, 10, 4, 's1')       # seat
    cv.hline(2, 9, 10, 's2')
    cv.hline(2, 12, 10, 's0')
    cv.rect(6, 13, 2, 3, 's0')       # stem
    cv.hline(3, 16, 8, 's0')         # star base
    cv.set(2, 17, 's0')
    cv.set(11, 17, 's0')
    cv.set(6, 17, 's0')
    cv.outline(bottom='ink')
    cv.shadow(7, 18, 6, 1.4)
    add('chair', cv, foot(cv, 18), {'x': 2, 'y': 12, 'w': 10, 'h': 6})


def whiteboard():
    cv = Canvas(34, 30)
    cv.rect(1, 1, 32, 20, 's2')
    cv.rect(2, 2, 30, 18, 'white')
    cv.hline(2, 2, 30, 's5')
    # scribbles: a little box-and-arrow diagram
    cv.frame(5, 5, 7, 5, 'u2')
    cv.frame(21, 5, 7, 5, 't1')
    cv.hline(12, 7, 9, 's2')
    cv.set(20, 6, 's2')
    cv.set(20, 8, 's2')
    cv.frame(13, 13, 8, 4, 'r2')
    cv.vline(16, 10, 3, 's2')
    cv.hline(5, 14, 5, 's3')
    cv.hline(5, 16, 4, 's3')
    cv.hline(24, 13, 5, 's3')
    cv.hline(24, 15, 3, 's3')
    cv.rect(2, 20, 30, 1, 's1')       # tray
    cv.rect(6, 19, 3, 1, 'r2')
    cv.rect(10, 19, 3, 1, 'u2')
    # easel legs
    cv.vline(5, 21, 8, 's0')
    cv.vline(28, 21, 8, 's0')
    cv.set(4, 28, 's0')
    cv.set(29, 28, 's0')
    cv.outline(bottom='ink')
    cv.shadow(17, 28.5, 14, 1.5)
    add('whiteboard', cv, foot(cv, 28), {'x': 3, 'y': 25, 'w': 28, 'h': 4})


def bookshelf():
    cv = Canvas(26, 36)
    cv.rect(1, 1, 24, 33, 'w2')
    cv.hline(1, 1, 24, 'w4')
    cv.vline(1, 1, 33, 'w3')
    cv.vline(24, 1, 33, 'w1')
    r = Rng(7)
    book_cols = ['r2', 'u2', 'g2', 'y1', 't1', 'p1', 'c3', 'r1', 'u1']
    for shelf in range(4):
        y0 = 3 + shelf * 8
        cv.rect(3, y0, 20, 6, 'w0')
        x = 3
        while x < 22:
            w = 2 if r.next() < 0.7 else 3
            h = r.int(4, 6)
            c = r.pick(book_cols)
            if r.next() < 0.12 and x < 20:  # a leaning book
                cv.rect(x, y0 + 6 - 3, 4, 2, c)
                x += 4
                continue
            cv.rect(x, y0 + 6 - h, min(w, 23 - x), h, c)
            cv.set(x, y0 + 6 - h, 'white' if c in ('u1', 'r1', 'p1') else 'c4')
            x += w
        cv.hline(2, y0 + 6, 22, 'w3')
        cv.hline(2, y0 + 7, 22, 'w1')
    cv.outline(bottom='ink')
    cv.shadow(13, 34.5, 12, 1.3)
    add('bookshelf', cv, foot(cv, 34), {'x': 1, 'y': 28, 'w': 24, 'h': 7})


def water_cooler():
    cv = Canvas(14, 30)
    cv.ellipse(7, 5, 4.5, 4.5, 'u3')    # bottle
    cv.rect(3, 4, 9, 6, 'u3')
    cv.vline(4, 2, 7, 'u4')
    cv.set(5, 2, 'white')
    cv.vline(10, 3, 7, 'u2')
    cv.rect(5, 10, 4, 1, 'u2')
    cv.rect(2, 11, 10, 16, 's5')        # body
    cv.vline(2, 11, 16, 'white')
    cv.vline(11, 11, 16, 's3')
    cv.hline(2, 11, 10, 's4')
    cv.rect(4, 14, 2, 2, 'u2')          # taps
    cv.rect(8, 14, 2, 2, 'r2')
    cv.rect(4, 18, 6, 3, 's2')          # drip tray recess
    cv.hline(2, 26, 10, 's3')
    cv.outline(bottom='ink')
    cv.shadow(7, 27.5, 6, 1.4)
    add('water_cooler', cv, foot(cv, 27), {'x': 2, 'y': 22, 'w': 10, 'h': 6})


def meeting_table():
    cv = Canvas(52, 32)
    cv.rect(2, 6, 48, 16, 'w2')
    cv.rect(3, 6, 46, 14, 'w3')
    cv.hline(3, 6, 46, 'w4')
    cv.hline(2, 20, 48, 'w1')
    for x in range(8, 46, 9):
        cv.hline(x, 11, 4, 'w2')
    cv.rect(2, 21, 48, 3, 'w1')
    cv.hline(2, 21, 48, 'w2')
    cv.rect(5, 24, 3, 6, 'w1')
    cv.rect(44, 24, 3, 6, 'w1')
    # laptops and papers on the table
    cv.rect(8, 9, 8, 5, 's1')
    cv.rect(9, 9, 6, 3, 'u2')
    cv.hline(8, 14, 8, 's3')
    cv.rect(34, 10, 6, 5, 'c4')
    cv.hline(35, 11, 4, 's3')
    cv.hline(35, 13, 3, 's3')
    cv.rect(23, 8, 6, 6, 'c4')
    cv.rect(24, 9, 4, 4, 'u3')          # tablet/diagram
    cv.rect(44, 9, 3, 3, 'white')       # coffee cup
    cv.set(45, 9, 'w1')
    cv.outline(bottom='ink')
    cv.shadow(26, 30, 24, 2)
    add('meeting_table', cv, foot(cv, 30), {'x': 2, 'y': 10, 'w': 48, 'h': 20})


def sofa():
    cv = Canvas(38, 24)
    cv.rect(3, 2, 32, 9, 't1')          # back
    cv.hline(3, 2, 32, 't2')
    cv.rect(4, 3, 14, 7, 't2')
    cv.rect(20, 3, 14, 7, 't2')
    cv.hline(4, 3, 14, 't3')
    cv.hline(20, 3, 14, 't3')
    cv.rect(1, 6, 4, 13, 't1')          # arms
    cv.rect(33, 6, 4, 13, 't0')
    cv.hline(1, 6, 4, 't2')
    cv.hline(33, 6, 4, 't1')
    cv.rect(5, 11, 28, 6, 't2')         # seat cushions
    cv.hline(5, 11, 28, 't3')
    cv.vline(19, 11, 6, 't1')
    cv.rect(5, 17, 28, 2, 't0')
    cv.rect(26, 7, 5, 4, 'y2')          # throw pillow
    cv.hline(26, 7, 5, 'y3')
    cv.rect(3, 19, 2, 2, 'w1')
    cv.rect(33, 19, 2, 2, 'w1')
    cv.outline(bottom='ink')
    cv.shadow(19, 21.5, 18, 1.6)
    add('sofa', cv, foot(cv, 21), {'x': 1, 'y': 10, 'w': 36, 'h': 11})


def sign_plate():
    cv = Canvas(44, 14)
    cv.rect(1, 1, 42, 11, 'w1')
    cv.rect(2, 2, 40, 9, 'ink2')
    cv.hline(2, 2, 40, 's0')
    cv.frame(1, 1, 42, 11, 'y1')
    cv.hline(2, 1, 40, 'y2')
    for (x, y) in [(3, 3), (40, 3), (3, 9), (40, 9)]:
        cv.set(x, y, 'y2')
    cv.outline(bottom='ink')
    add('sign_plate', cv, (0.5, 0.5), None)


def door_mat():
    cv = Canvas(18, 9)
    cv.rect(1, 1, 16, 7, 'w2')
    cv.frame(1, 1, 16, 7, 'w1')
    for x in range(3, 15, 2):
        cv.vline(x, 2, 5, 'w3')
    cv.hline(2, 2, 14, 'w3')
    add('door_mat', cv, (0.5, 0.5), None)


def build():
    FRAMES.clear()
    import flora      # trees, pines, bushes, beds, planters, pots, in every season (2x)
    import furniture  # benches, bikes, lamps, bins, posts, stalls, the big fountain, the statue (2x)
    flora.build(add, foot)
    furniture.build(add, foot)
    import boats      # boats, buoys, gulls, pigeons, sparrows, butterflies (2x)
    for n, (cv, m) in boats.build().items():
        add(n, cv, m['a'])
    import docks      # the Docks' ship, crane, cargo and bollards (2x)
    for n, (cv, a, c) in docks.build().items():
        add(n, cv, a, dict(zip('xywh', c)) if c else None)
    import transit    # tram stops, cafe tables, trucks, pallets, the wind turbine (2x)
    for n, (cv, a, c) in transit.build().items():
        add(n, cv, a, dict(zip('xywh', c)) if c else None)
    import street     # shrubs, borders, stalls, tubs, lawn things and small animals (2x)
    for n, (cv, a, c) in street.build().items():
        add(n, cv, a, dict(zip('xywh', c)) if c else None)
    bus_stop()
    for f in range(3):
        fountain(f)
    for c in ('red', 'blue', 'white'):
        car_h(c)
        car_v(c)
    desk(False)
    desk(True)
    chair()
    whiteboard()
    bookshelf()
    water_cooler()
    meeting_table()
    sofa()
    sign_plate()
    door_mat()
    return list(FRAMES)


# `fountain` is the first frame; its anim lists all three
ALIASES = {'fountain': 'fountain_0', 'fountain_lg': 'fountain_lg_0'}
