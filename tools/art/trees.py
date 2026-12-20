"""Trees: the street tree (two shapes), the pine (two shapes) and the round seat under a square's tree.

Every tree is lit from the upper left (art/PALETTE.md): the crown is built from leaf clumps, each clump lit on its own
upper-left and shaded on its lower-right, inside one big light term for the whole crown, so it reads as a mass of
foliage and not a flat ball. Gaps low in the crown show the dark inside and a branch; the trunk has bark, a root
flare that spreads into the ground, and the ground shadow falls to the lower right. Only the g0..g4 greens are used in
the crowns, so the seasons (game/src/world/seasons-art.js) can turn them bare, red and gold, or into blossom.

Sizes, anchors and footprints match the old frames, so every map keeps its placement:
  tree_round, tree_round_b  32x44, ground at row 38
  tree_pine, tree_pine_b    26x46, ground at row 40
  tree_seat                 44x52, the back half of a round bench and the planting bed (ground at row 50)
  tree_seat_front           44x52, the bench's front half, drawn over the tree's trunk (City.js puts a tree between)
"""
import math
from pix import Canvas, Rng, LIGHT

G = ['g0', 'g1', 'g2', 'g3', 'g4']


def _lit(dx, dy):
    l = math.hypot(dx, dy) or 1.0
    return (dx * LIGHT[0] + dy * LIGHT[1]) / l * min(1.0, l)


def _trunk(cv, cx, top, base, flare=True):
    """A slightly tapering trunk with bark: lit left edge, shaded right, a few dark knots and ridges."""
    for y in range(top, base + 1):
        w = 3 if y < base - 5 else 4
        x0 = cx - 1 - (1 if w == 4 else 0)
        for i in range(w):
            c = 'w3' if i == 0 else ('w1' if i == w - 1 else 'w2')
            cv.set(x0 + i, y, c)
        if y % 4 == 1:
            cv.set(cx, y, 'w1')  # bark ridge
    if flare:  # roots spreading into the ground
        cv.set(cx - 3, base, 'w2'); cv.set(cx - 2, base, 'w2'); cv.set(cx + 2, base, 'w1'); cv.set(cx + 3, base, 'w1')
        cv.set(cx - 4, base + 1, 'w1'); cv.set(cx + 4, base + 1, 'w0'); cv.set(cx - 2, base - 1, 'w3')


def _branch(cv, pts, c='w1'):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        for k in range(n + 1):
            cv.set(round(x0 + (x1 - x0) * k / n), round(y0 + (y1 - y0) * k / n), c)


def _crown(cv, mass, clumps, glob, seed, holes=()):
    """mass: big circles for the silhouette; clumps: small circles drawn on top for the leaf texture.
    Each pixel's light = the crown's light (glob) + its own clump's light."""
    gx, gy, gr = glob
    r = Rng(seed)

    def shade(xx, yy, cx, cy, rad, wl):
        v = 0.62 * _lit((xx + 0.5 - gx) / gr, (yy + 0.5 - gy) / gr) + wl * _lit((xx + 0.5 - cx) / rad, (yy + 0.5 - cy) / rad)
        # the underside of the crown is in its own shadow
        v -= 0.35 * max(0.0, (yy + 0.5 - gy) / gr - 0.35)
        if v < -0.55:
            return 'g0'
        if v < -0.18:
            return 'g1'
        if v < 0.16:
            return 'g2'
        if v < 0.5:
            return 'g3'
        return 'g4'

    for (cx, cy, rad) in mass:
        for yy in range(int(cy - rad) - 1, int(cy + rad) + 2):
            for xx in range(int(cx - rad) - 1, int(cx + rad) + 2):
                if (xx + 0.5 - cx) ** 2 + (yy + 0.5 - cy) ** 2 <= rad * rad:
                    cv.set(xx, yy, shade(xx, yy, cx, cy, rad, 0.25))
    for (cx, cy, rad) in clumps:
        for yy in range(int(cy - rad) - 1, int(cy + rad) + 2):
            for xx in range(int(cx - rad) - 1, int(cx + rad) + 2):
                d2 = (xx + 0.5 - cx) ** 2 + (yy + 0.5 - cy) ** 2
                if d2 > rad * rad or cv.name(xx, yy) is None:
                    continue
                c = shade(xx, yy, cx, cy, rad, 0.8)
                # a 1px darker rim on the clump's lower right: where one clump of leaves overlaps the next
                if d2 > (rad - 1.05) ** 2 and (xx + 0.5 - cx) * 0.55 + (yy + 0.5 - cy) * 0.83 > 0.25 * rad:
                    c = G[max(0, G.index(c) - 1)]
                cv.set(xx, yy, c)
    # gaps in the lower crown: the dark inside, sometimes a branch across it
    for (hx, hy, hw, hh) in holes:
        for yy in range(hy, hy + hh):
            for xx in range(hx, hx + hw):
                if cv.name(xx, yy) is not None:
                    cv.set(xx, yy, 'g0')
    # sunlit leaves glinting on the lit side, a couple of stray leaves past the edge
    pts = [(x, y) for y in range(cv.h) for x in range(cv.w) if cv.name(x, y) == 'g3']
    for _ in range(len(pts) // 9):
        x, y = pts[int(r.next() * len(pts)) % len(pts)]
        if cv.name(x - 1, y - 1) is None or cv.name(x, y - 1) in ('g3', 'g4'):
            cv.set(x, y, 'g4')
    edge = [(x, y) for y in range(cv.h) for x in range(cv.w) if cv.name(x, y) is None and any(
        cv.name(x + dx, y + dy) in G for dx, dy in ((0, 1), (1, 0), (-1, 0)))]
    for _ in range(len(edge) // 14):
        x, y = edge[int(r.next() * len(edge)) % len(edge)]
        if y < glob[1]:  # leaf tips stick out of the top half only
            below = cv.name(x, y + 1) or cv.name(x + 1, y) or cv.name(x - 1, y)
            cv.set(x, y, below if below in G else 'g2')


def _ground_shadow(cv, cx, cy, rx, ry):
    """Two-step shadow, thrown to the lower right (light from the upper left)."""
    cv.shadow(cx + 2, cy, rx, ry, 52)
    cv.shadow(cx + 1, cy, rx * 0.6, ry * 0.6, 84)


def tree_round(add, foot, name='tree_round', shape=0):
    cv = Canvas(32, 44)
    _trunk(cv, 16, 20, 37)
    if shape == 0:  # a broad, round street tree (a plane or a lime)
        _branch(cv, [(16, 27), (11, 22)]); _branch(cv, [(16, 25), (21, 20)])
        mass = [(16, 14, 9), (8, 17, 6.5), (24, 17, 6.5), (10, 9, 6), (22, 9, 6.2), (16, 5.5, 5.5), (16, 21, 7), (4.5, 13.5, 4), (27.5, 13.5, 4), (11, 24, 4.5), (21, 24, 4.5)]
        clumps = [(12, 6, 4.2), (19, 5, 4.4), (8, 11, 4.2), (16, 10, 4.6), (24, 11, 4.3), (5, 17, 3.8),
                  (11, 15, 4.4), (20, 15, 4.5), (27, 17, 3.8), (8, 21, 4), (15, 20, 4.4), (23, 21, 4.2), (17, 25, 3.6),
                  (11, 25, 3.2)]
        holes = [(12, 24, 2, 2), (20, 24, 2, 1)]
        glob = (15, 13, 13)
    else:  # a taller oval crown (a hornbeam or a pear)
        _branch(cv, [(16, 28), (13, 21)]); _branch(cv, [(16, 26), (19, 19)])
        mass = [(16, 13, 8.5), (10, 19, 6), (22, 19, 6), (16, 6, 6), (12, 9, 5), (21, 10, 5), (16, 23, 6), (8, 13, 4), (24, 14, 4)]
        clumps = [(14, 3, 3.6), (19, 5, 3.8), (11, 8, 4), (17, 9, 4.3), (22, 11, 3.8), (9, 14, 4), (15, 14, 4.4),
                  (22, 16, 4), (10, 20, 3.9), (16, 19, 4.4), (22, 21, 3.7), (13, 25, 3.4), (19, 25, 3.3)]
        holes = [(14, 26, 2, 2), (19, 23, 1, 2)]
        glob = (15, 12, 12)
    _crown(cv, mass, clumps, glob, seed=7 + shape, holes=holes)
    cv.outline(bottom='ink2')
    _ground_shadow(cv, 16.5, 38.5, 11.5, 3.2)
    add(name, cv, foot(cv, 38), {'x': 12, 'y': 35, 'w': 8, 'h': 5})


def tree_pine(add, foot, name='tree_pine', shape=0):
    cv = Canvas(26, 46)
    _trunk(cv, 13, 33, 39)
    if shape == 0:
        tiers = [(2, 10, 4.5), (7, 18, 7.5), (13, 26, 10), (19, 35, 12)]
    else:  # narrower and taller, a spruce
        tiers = [(1, 9, 3.5), (5, 16, 6), (11, 24, 8), (17, 30, 9.5), (24, 36, 11)]
    r = Rng(19 + shape)
    # bottom tier first, so each tier above hangs over the one below and throws a shadow on it
    for (t, b, hw) in reversed(tiers):
        for y in range(t, b + 1):
            f = (y - t) / float(b - t)
            w = 1 + f ** 0.85 * (hw - 1)
            for x in range(int(13 - w), int(13 + w) + 1):
                rel = (x + 0.5 - 13) / max(w, 1)
                v = -0.95 * rel - 0.45 * f + 0.3  # lit on the left, a little darker toward each tier's hem
                c = 'g0' if v < -0.75 else 'g1' if v < -0.28 else 'g2' if v < 0.18 else 'g3' if v < 0.6 else 'g4'
                # bough lines: short diagonal strokes of the next shade down, sloping out and down from the stem
                if (abs(x - 13) - (y - t)) % 4 == 0 and abs(rel) > 0.2 and c != 'g0':
                    c = G[G.index(c) - 1]
                cv.set(x, y, c)
        # the tier's hem: drooping bough tips (every third pixel left out)
        for x in range(int(13 - hw) + 1, int(13 + hw)):
            if (x + t) % 3 == 0:
                cv.set(x, b, None)
        if r.next() < 0.9:
            cv.set(int(13 - hw * 0.45), t + (b - t) // 2, 'g4')
    # the shadow each tier throws on the one below it: one or two rows under its hem, one shade darker
    for (t, b, hw) in tiers[:-1]:
        for x in range(int(13 - hw) + 1, int(13 + hw) + 1):
            if cv.name(x, b) is None and (x + t) % 3 != 0:
                pass
            for yy in (b + 1, b + 2):
                n = cv.name(x, yy)
                if n in G and (yy == b + 1 or abs(x - 13) < hw - 2):
                    cv.set(x, yy, G[max(0, G.index(n) - (2 if yy == b + 1 else 1))])
    cv.set(13, 0, 'g3')
    cv.outline(bottom='ink2')
    _ground_shadow(cv, 13.5, 40.5, 9.5, 2.6)
    add(name, cv, foot(cv, 40), {'x': 10, 'y': 37, 'w': 7, 'h': 4})


def tree_seat(add, foot):
    """A round timber bench round a raised planting bed: the back half and the bed in one frame, the front half in
    another, so the tree's trunk stands in the bed between them and the seat never turns see-through with the crown."""
    cx, cy = 22, 42
    ell = lambda rx, ry, x, y: ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1
    RX, RY, IX, IY = 19.5, 7.0, 12.0, 4.2    # seat outer and inner edge
    BX, BY = 9.5, 3.3                         # the planting bed's stone kerb

    def seat(cv, front):
        for y in range(cy - 9, cy + 11):
            for x in range(cx - 21, cx + 22):
                if (y + 0.5 >= cy) != front:
                    continue
                if ell(RX, RY, x, y) and not ell(IX, IY, x, y):
                    ang = math.degrees(math.atan2((y + 0.5 - cy) * (RX / RY), x + 0.5 - cx)) % 360
                    top = not ell(RX, RY, x, y - 1)
                    joint = int(ang + 4) % 24 < 3
                    c = 'w4' if top and y < cy else ('w2' if joint else 'w3')
                    if x + 0.5 - cx > RX * 0.45 and y > cy - 2:
                        c = 'w2' if c == 'w3' else c  # the seat's right side turns away from the light
                    cv.set(x, y, c)
        if front:  # the seat's thickness (its front face) and short iron legs into the ground
            for x in range(cx - 19, cx + 20):
                dx = (x + 0.5 - cx) / RX
                if abs(dx) < 0.98:
                    yb = cy + int(RY * (1 - dx * dx) ** 0.5)
                    cv.set(x, yb, 'w1')
                    cv.set(x, yb + 1, 'w1' if abs(dx) < 0.9 else 'w0')
                    cv.set(x, yb + 2, 'w0')
            for x in (cx - 14, cx - 5, cx + 5, cx + 14):
                dx = (x + 0.5 - cx) / RX
                yb = cy + int(RY * (1 - dx * dx) ** 0.5) + 3
                cv.set(x, yb, 's0'); cv.set(x, yb + 1, 's0')

    back = Canvas(44, 52)
    # the planting bed: a granite kerb ring, dark soil and a little ivy
    for y in range(cy - 6, cy + 6):
        for x in range(cx - 12, cx + 13):
            if ell(IX + 0.2, IY + 0.3, x, y):
                if not ell(BX, BY, x, y):
                    back.set(x, y, 's4' if y < cy else 's2')
                else:
                    back.set(x, y, 'w0' if (x * 3 + y) % 4 else 'w1')
    for (x, y) in [(cx - 6, cy), (cx - 5, cy + 1), (cx + 5, cy - 1), (cx + 6, cy), (cx - 7, cy - 1), (cx + 4, cy + 2)]:
        back.set(x, y, 'g2')
    back.set(cx - 6, cy - 1, 'g3'); back.set(cx + 5, cy - 2, 'g3')
    seat(back, False)
    back.outline(bottom='ink')
    front = Canvas(44, 52)
    seat(front, True)
    front.outline(bottom='ink')
    # one shared ground shadow, on the back frame (it is drawn first)
    for y in range(cy + 2, cy + 12):
        for x in range(cx - 22, cx + 23):
            d = ((x + 0.5 - cx - 2) / 21.0) ** 2 + ((y + 0.5 - cy - 3) / 8.0) ** 2
            if d <= 1 and back.get(x, y)[3] == 0 and front.get(x, y)[3] == 0:
                back.set(x, y, 'ink', 60 if d < 0.6 else 36)
    add('tree_seat', back, foot(back, cy + 8), {'x': 3, 'y': cy - 6, 'w': 38, 'h': 14})
    add('tree_seat_front', front, foot(front, cy + 8), None)


def build(add, foot):
    tree_round(add, foot, 'tree_round', 0)
    tree_round(add, foot, 'tree_round_b', 1)
    tree_pine(add, foot, 'tree_pine', 0)
    tree_pine(add, foot, 'tree_pine_b', 1)
