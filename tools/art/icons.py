"""Menu icons: 24x24, drawn at the new density (1 art pixel = 1 CSS pixel; 48 px tiles show them at 2x).

Two sets on one sheet:
  ICONS   full colour, lit from the upper left, one ink outline. For things: places, tools, rewards.
  GLYPHS  plain white shapes used as a CSS mask, so they take the text colour. For acts: close, back, check.
Every icon fits a 20x20 body in the middle of its cell with the outline around it. Writes game/src/ui/icons.png and
game/src/ui/icons.json ({size, cols, icons: {name: index}, glyphs: {name: index}}).
    python3 tools/art/icons.py      (also run by build_art.py)
"""
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from pix import Canvas  # noqa: E402

ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(ROOT, 'game', 'src', 'ui')
PREV = os.path.join(ROOT, 'art', 'previews')
S = 24
ICONS, GLYPHS = {}, {}


def icon(fn):
    cv = Canvas(S, S)
    fn(cv)
    edge(cv)
    ICONS[fn.__name__.rstrip('_')] = cv
    return fn


def glyph(fn):
    cv = Canvas(S, S)
    fn(cv)
    GLYPHS[fn.__name__.rstrip('_')] = cv
    return fn


# ----------------------------------------------------------------- helpers ---
def edge(cv, c='ink'):
    todo = [(x, y) for y in range(S) for x in range(S) if cv.get(x, y)[3] == 0
            and any(cv.get(x + a, y + b)[3] == 255 for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for x, y in todo:
        cv.set(x, y, c)


def poly(cv, pts, c):
    for y in range(S):
        for x in range(S):
            px, py, inside = x + 0.5, y + 0.5, False
            j = len(pts) - 1
            for i in range(len(pts)):
                (xi, yi), (xj, yj) = pts[i], pts[j]
                if (yi > py) != (yj > py) and px < (xj - xi) * (py - yi) / (yj - yi) + xi:
                    inside = not inside
                j = i
            if inside:
                cv.set(x, y, c)


def line(cv, x0, y0, x1, y1, w, c):
    n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) + 1
    for i in range(n + 1):
        t = i / n
        cv.rect(int(round(x0 + (x1 - x0) * t)), int(round(y0 + (y1 - y0) * t)), w, w, c)


def box(cv, x, y, w, h, lo, mid, hi, cut=0):
    """A lit slab: highlight along the top and left, shade along the bottom and right."""
    cv.rect(x, y, w, h, mid)
    cv.hline(x, y, w, hi)
    cv.vline(x, y, h, hi)
    cv.hline(x, y + h - 1, w, lo)
    cv.vline(x + w - 1, y, h, lo)
    if cut:
        for (a, b) in ((x, y), (x + w - 1, y), (x, y + h - 1), (x + w - 1, y + h - 1)):
            cv.set(a, b, None)


def ball(cv, cx, cy, r, lo, mid, hi):
    cv.ellipse(cx, cy, r, r, mid)
    for y in range(S):
        for x in range(S):
            dx, dy = x + 0.5 - cx, y + 0.5 - cy
            if dx * dx + dy * dy <= r * r:
                k = (dx * 0.62 + dy * 0.78) / r
                if k > 0.45:
                    cv.set(x, y, lo)
                elif k < -0.5:
                    cv.set(x, y, hi)


def ring(cv, cx, cy, r, w, c):
    for y in range(S):
        for x in range(S):
            d = math.hypot(x + 0.5 - cx, y + 0.5 - cy)
            if r - w < d <= r:
                cv.set(x, y, c)


def star(cv, cx, cy, r, lo, mid, hi):
    def pts(r1, r2):
        return [(cx + (r1 if i % 2 == 0 else r2) * math.sin(i * math.pi / 5),
                 cy - (r1 if i % 2 == 0 else r2) * math.cos(i * math.pi / 5)) for i in range(10)]
    p = pts(r, r * 0.46)
    poly(cv, p, mid)
    for y in range(S):
        for x in range(S):
            if cv.name(x, y) == mid:
                k = (x + 0.5 - cx) * 0.6 + (y + 0.5 - cy) * 0.8
                if k > r * 0.3:
                    cv.set(x, y, lo)
                elif k < -r * 0.28:
                    cv.set(x, y, hi)


# ------------------------------------------------------------------- places ---
@icon
def play(cv):
    poly(cv, [(6, 3), (20, 12), (6, 21)], 'y2')
    poly(cv, [(6, 12), (20, 12), (6, 21)], 'y1')
    line(cv, 6, 4, 15, 10, 1, 'y3')
    cv.vline(6, 4, 14, 'y3')


@icon
def map(cv):
    poly(cv, [(2, 5), (8, 3), (8, 19), (2, 21)], 'c4')
    poly(cv, [(8, 3), (15, 5), (15, 21), (8, 19)], 'c3')
    poly(cv, [(15, 5), (22, 3), (22, 19), (15, 21)], 'c4')
    cv.rect(2, 13, 3, 5, 'g3'); cv.rect(5, 15, 3, 3, 'g3')
    cv.rect(17, 5, 5, 4, 'u3')
    for x, y in ((4, 9), (6, 10), (9, 11), (11, 12), (13, 13), (16, 14), (18, 13)):
        cv.rect(x, y, 1, 1, 'r2')
    line(cv, 18, 15, 20, 17, 1, 'r2'); line(cv, 20, 15, 18, 17, 1, 'r2')
    ball(cv, 4.5, 8, 1.6, 'r1', 'r2', 'r3')


@icon
def world(cv):
    ball(cv, 11.5, 11.5, 9.3, 'u1', 'u2', 'u3')
    poly(cv, [(4, 7), (9, 3), (13, 4), (11, 8), (8, 9), (9, 13), (6, 14)], 'g3')
    poly(cv, [(13, 10), (18, 8), (20, 12), (17, 18), (14, 16)], 'g3')
    poly(cv, [(15, 13), (20, 11), (17, 18), (14, 16)], 'g2')
    cv.rect(8, 17, 4, 2, 'g2')
    cv.hline(6, 6, 2, 'g4'); cv.hline(14, 10, 2, 'g4')


@icon
def pin(cv):
    ball(cv, 12, 8.5, 6.2, 'r1', 'r2', 'r3')
    poly(cv, [(6.6, 11), (17.4, 11), (12.5, 21), (11.5, 21)], 'r2')
    poly(cv, [(12, 11), (17.4, 11), (12.5, 21), (12, 21)], 'r1')
    cv.ellipse(12, 8.5, 2.4, 2.4, 'white')


@icon
def home(cv):
    box(cv, 5, 11, 14, 10, 'c2', 'c4', 'white')
    poly(cv, [(1.5, 12), (12, 2.5), (22.5, 12)], 'y1')
    poly(cv, [(12, 2.5), (22.5, 12), (12, 12)], 'y0')
    line(cv, 11, 3, 3, 10, 1, 'y2')
    cv.rect(16, 3, 2, 4, 'w2')
    cv.rect(10, 14, 4, 7, 'w2'); cv.vline(10, 14, 7, 'w3'); cv.set(12, 18, 'y3')
    cv.rect(6, 14, 3, 3, 'u3'); cv.rect(15, 14, 3, 3, 'u3')


@icon
def tram(cv):
    box(cv, 3, 6, 18, 12, 'r1', 'r2', 'r3', 1)
    cv.rect(4, 8, 16, 5, 'u4'); cv.vline(9, 8, 5, 'r2'); cv.vline(14, 8, 5, 'r2')
    cv.hline(4, 12, 16, 'u3')
    cv.hline(4, 14, 16, 'c4')
    line(cv, 8, 5, 11, 2, 1, 's2'); line(cv, 15, 5, 12, 2, 1, 's2'); cv.hline(7, 2, 10, 's3')
    cv.ellipse(7.5, 19, 2, 2, 's1'); cv.ellipse(16.5, 19, 2, 2, 's1')
    cv.hline(2, 21, 20, 's2')


@icon
def door(cv):
    box(cv, 5, 2, 13, 19, 'w1', 'w2', 'w3')
    box(cv, 7, 4, 9, 6, 'w3', 'w1', 'w1')
    box(cv, 7, 12, 9, 7, 'w3', 'w1', 'w1')
    cv.rect(14, 11, 2, 2, 'y2')
    cv.hline(3, 21, 18, 's2')


@icon
def exit(cv):
    box(cv, 3, 3, 10, 18, 'w1', 'w2', 'w3')
    poly(cv, [(3, 3), (9, 5), (9, 23), (3, 21)], 'w3')
    cv.set(7, 13, 'y3')
    poly(cv, [(14, 7), (21, 12), (14, 17)], 'g3')
    cv.rect(10, 11, 5, 3, 'g3'); cv.hline(10, 11, 8, 'g4')


# ------------------------------------------------------------------- people ---
def bust(cv, cx, top, coat, coat_d, hair, skin='w4', s=1.0):
    cv.ellipse(cx, top + 5, 4.2 * s, 4.6 * s, skin)
    cv.ellipse(cx, top + 2.8, 4.6 * s, 2.9 * s, hair)
    cv.rect(int(cx - 4.4 * s), int(top + 3), 2, int(3 * s), hair)
    poly(cv, [(cx - 7.5 * s, 21), (cx - 6 * s, top + 11.5), (cx - 2, top + 9.5), (cx + 2, top + 9.5), (cx + 6 * s, top + 11.5), (cx + 7.5 * s, 21)], coat)
    poly(cv, [(cx + 2, 21), (cx + 2, top + 10), (cx + 6 * s, top + 11.5), (cx + 7.5 * s, 21)], coat_d)


@icon
def person(cv):
    bust(cv, 12, 2, 't2', 't1', 'w1')
    cv.set(10, 7, 'ink'); cv.set(14, 7, 'ink')
    poly(cv, [(10, 11.5), (14, 11.5), (12, 16)], 'white')


@icon
def team(cv):
    bust(cv, 7, 5, 'p1', 'p0', 'w0', 'w3', 0.75)
    bust(cv, 17.5, 5, 'u2', 'u1', 'y1', 'w4', 0.75)
    poly(cv, [(4.5, 21), (7, 14), (17, 14), (19.5, 21)], 'ink')
    bust(cv, 12, 6, 't2', 't1', 'w1', 'w4', 0.9)


@icon
def chat(cv):
    box(cv, 2, 3, 20, 13, 's4', 'white', 'white', 1)
    poly(cv, [(6, 15), (12, 15), (6, 21)], 'white')
    for x in (6, 11, 16):
        cv.rect(x, 9, 2, 2, 'u1')


@icon
def shirt(cv):
    poly(cv, [(8, 3), (16, 3), (22, 7), (20, 12), (17, 11), (17, 21), (7, 21), (7, 11), (4, 12), (2, 7)], 't2')
    poly(cv, [(14, 21), (14, 9), (17, 5), (22, 7), (20, 12), (17, 11), (17, 21)], 't1')
    poly(cv, [(8, 3), (16, 3), (12, 8)], 'white')
    line(cv, 3, 7, 7, 4, 1, 't3')
    cv.vline(12, 9, 12, 'c4')
    for y in (11, 14, 17):
        cv.set(12, y, 'y0')


# -------------------------------------------------------------------- tools ---
@icon
def notes(cv):
    box(cv, 4, 2, 16, 20, 'r1', 'r2', 'r3', 1)
    cv.rect(8, 3, 11, 18, 'c4'); cv.vline(18, 3, 18, 'c2')
    for y in (6, 9, 12, 15):
        cv.hline(10, y, 7, 's3')
    cv.hline(10, 6, 5, 'r2')
    for y in (5, 9, 13, 17):
        cv.hline(3, y, 3, 's4')


@icon
def book(cv):
    poly(cv, [(2, 5), (11, 7), (11, 21), (2, 19)], 'white')
    poly(cv, [(22, 5), (13, 7), (13, 21), (22, 19)], 'c4')
    cv.rect(11, 7, 2, 14, 'c2')
    for i, y in enumerate((9, 12, 15)):
        line(cv, 4, y, 9, y + 1, 1, 's3'); line(cv, 15, y + 1, 20, y, 1, 's3')
    cv.rect(17, 3, 3, 8, 'r2'); cv.rect(17, 3, 1, 8, 'r3'); cv.set(18, 10, None)


@icon
def cap(cv):
    poly(cv, [(1, 9), (12, 4), (23, 9), (12, 14)], 'u1')
    poly(cv, [(1, 9), (12, 4), (14, 5), (4, 10)], 'u2')
    poly(cv, [(6, 12), (12, 15), (18, 12), (18, 17), (12, 20), (6, 17)], 'u0')
    poly(cv, [(6, 12), (9, 13.5), (9, 18.5), (6, 17)], 'u1')
    line(cv, 12, 9, 20, 12, 1, 'y2'); cv.vline(20, 12, 5, 'y2'); cv.rect(19, 17, 3, 3, 'y1')


@icon
def brief(cv):
    cv.frame(8, 3, 8, 5, 'w1'); cv.frame(9, 4, 6, 4, 'w3')
    box(cv, 2, 7, 20, 13, 'w1', 'w2', 'w3', 1)
    cv.hline(3, 13, 18, 'w1'); cv.hline(3, 14, 18, 'w3')
    box(cv, 10, 11, 4, 5, 'y0', 'y2', 'y3')


@icon
def trophy(cv):
    ring(cv, 6, 8, 4, 1.6, 'y1'); ring(cv, 18, 8, 4, 1.6, 'y0')
    poly(cv, [(5, 3), (19, 3), (18, 10), (14, 14), (10, 14), (6, 10)], 'y2')
    poly(cv, [(14, 3), (19, 3), (18, 10), (14, 14), (12.5, 14)], 'y1')
    cv.vline(7, 4, 6, 'y3'); cv.vline(8, 4, 7, 'y3')
    cv.rect(11, 14, 3, 3, 'y0')
    box(cv, 7, 17, 11, 4, 'w0', 'w2', 'w3')


@icon
def medal(cv):
    poly(cv, [(5, 2), (10, 2), (13, 10), (9, 11)], 'u2')
    poly(cv, [(19, 2), (14, 2), (11, 10), (15, 11)], 'u1')
    ball(cv, 12, 15, 6, 'y0', 'y2', 'y3')
    star(cv, 12, 15.3, 3.6, 'y0', 'y0', 'y0')


@icon
def star_(cv):
    star(cv, 12, 12.8, 10.6, 'y1', 'y2', 'y3')


@icon
def star_off(cv):
    star(cv, 12, 12.8, 10.6, 's0', 's1', 's2')


@icon
def lock(cv):
    ring(cv, 12, 8.5, 6, 2.4, 's3')
    cv.rect(6, 9, 2, 3, 's3'); cv.rect(16, 9, 2, 3, 's2')
    for x in range(S):
        for y in range(12, 24):
            cv.set(x, y, None)
    box(cv, 4, 11, 16, 11, 'y0', 'y2', 'y3', 1)
    cv.rect(11, 14, 2, 5, 'w0'); cv.rect(10, 14, 4, 2, 'w0')


@icon
def gear(cv):
    for i in range(8):
        a = i * math.pi / 4
        cv.rect(int(round(12 + 8.6 * math.cos(a) - 2)), int(round(12 + 8.6 * math.sin(a) - 2)), 4, 4, 's3')
    ball(cv, 12, 12, 7.8, 's1', 's3', 's5')
    cv.ellipse(12, 12, 3.2, 3.2, 's0')
    cv.ellipse(12.4, 12.4, 2, 2, 'ink')


@icon
def bulb(cv):
    ball(cv, 12, 9, 7.2, 'y1', 'y2', 'y3')
    cv.rect(9, 14, 6, 3, 'y1')
    cv.rect(8, 6, 2, 4, 'white')
    line(cv, 10, 11, 12, 13, 1, 'y0'); line(cv, 14, 11, 12, 13, 1, 'y0')
    box(cv, 9, 17, 6, 4, 's1', 's3', 's4')
    cv.hline(10, 21, 4, 's1')


@icon
def save(cv):
    box(cv, 3, 3, 18, 18, 'u0', 'u1', 'u2')
    cv.set(20, 3, None); cv.set(19, 3, 'u1')
    cv.rect(8, 3, 9, 7, 's4'); cv.vline(8, 3, 7, 's5'); cv.rect(13, 4, 2, 5, 'u0')
    cv.rect(6, 13, 12, 8, 'c4'); cv.hline(8, 15, 8, 's3'); cv.hline(8, 18, 6, 's3')


@icon
def reset(cv):
    ring(cv, 12, 13, 9, 3, 'r2')
    for y in range(3, 12):
        for x in range(12, 24):
            cv.set(x, y, None)
    ring_hi = [(4, 11), (4, 12), (5, 9), (6, 8), (5, 10)]
    for x, y in ring_hi:
        cv.set(x, y, 'r3')
    poly(cv, [(11, 1), (18, 5.5), (11, 10)], 'r3')


@icon
def target(cv):
    ball(cv, 11, 13, 9, 'r1', 'r2', 'r3')
    cv.ellipse(11, 13, 6.4, 6.4, 'white')
    cv.ellipse(11, 13, 4, 4, 'r2')
    cv.ellipse(11, 13, 1.6, 1.6, 'white')
    line(cv, 11, 12, 19, 4, 1, 'w1'); line(cv, 12, 12, 19, 5, 1, 'w3')
    poly(cv, [(17, 5), (19, 1), (20, 4), (23, 5), (19, 7)], 'y2')


@icon
def scroll(cv):
    cv.rect(6, 4, 13, 16, 'c4'); cv.vline(18, 4, 16, 'c2')
    box(cv, 4, 2, 16, 4, 'c1', 'c3', 'white', 1)
    box(cv, 4, 18, 16, 4, 'c1', 'c3', 'white', 1)
    for y, w in ((8, 9), (11, 7), (14, 9)):
        cv.hline(8, y, w, 'w2')


@icon
def chart(cv):
    cv.rect(2, 20, 20, 2, 's3')
    box(cv, 4, 13, 4, 7, 'u1', 'u2', 'u3')
    box(cv, 10, 8, 4, 12, 't1', 't2', 't3')
    box(cv, 16, 3, 4, 17, 'y1', 'y2', 'y3')


@icon
def plug(cv):
    box(cv, 2, 3, 8, 8, 'u1', 'u2', 'u3', 1)
    box(cv, 14, 3, 8, 8, 't1', 't2', 't3', 1)
    box(cv, 8, 14, 8, 8, 'y0', 'y1', 'y2', 1)
    for (a, b, c, d) in ((10, 6, 13, 6), (6, 11, 6, 16), (18, 11, 18, 16)):
        line(cv, a, b, c, d, 2, 's4')
    cv.rect(6, 16, 2, 2, 's4'); cv.rect(16, 16, 3, 2, 's4')


@icon
def team_board(cv):
    box(cv, 2, 3, 20, 18, 'w1', 'w2', 'w3')
    cv.rect(4, 5, 16, 14, 'c4')
    for i, (c, w) in enumerate((('y1', 11), ('s2', 8), ('w3', 6))):
        cv.rect(5, 6 + i * 4, 2, 2, c); cv.rect(8, 6 + i * 4, w, 2, c)


@icon
def cards(cv):
    poly(cv, [(4, 6), (13, 3), (18, 17), (9, 20)], 's4')
    box(cv, 9, 5, 12, 16, 'c2', 'white', 'white', 1)
    cv.hline(11, 8, 8, 'r2'); cv.hline(11, 11, 8, 's3'); cv.hline(11, 14, 8, 's3'); cv.hline(11, 17, 5, 's3')


# ----------------------------------------------------------------- settings ---
def speaker(cv):
    cv.rect(2, 9, 5, 7, 's3'); cv.hline(2, 9, 5, 's5'); cv.hline(2, 15, 5, 's1')
    poly(cv, [(6, 9), (13, 3), (13, 22), (6, 16)], 's4')
    poly(cv, [(6, 14), (13, 14), (13, 22), (6, 16)], 's2')
    cv.vline(12, 4, 16, 's5')


@icon
def sound(cv):
    speaker(cv)
    for r in (4.5, 8.6):
        for y in range(S):
            for x in range(15, S):
                d = math.hypot(x + 0.5 - 12.5, y + 0.5 - 12.5)
                if r - 0.2 < d <= r + 1.5 and abs(y - 12) < (x - 11) * 1.05:
                    cv.set(x, y, 'y2')


@icon
def mute(cv):
    speaker(cv)
    line(cv, 16, 9, 21, 14, 2, 'r3'); line(cv, 21, 9, 16, 14, 2, 'r2')


def notepair(cv, a, b, c):
    poly(cv, [(8, 4), (20, 2), (20, 7), (8, 9)], b)
    cv.rect(8, 4, 2, 14, b); cv.rect(18, 3, 2, 13, a)
    line(cv, 9, 4, 19, 2, 1, c)
    ball(cv, 7, 18, 3.4, a, b, c); ball(cv, 17, 16, 3.4, a, b, c)


@icon
def music(cv):
    notepair(cv, 'k0', 'k1', 'white')


@icon
def music_off(cv):
    notepair(cv, 's0', 's1', 's2')
    line(cv, 3, 3, 20, 20, 2, 'r3')


@icon
def full(cv):
    for (x, y, dx, dy) in ((3, 3, 1, 1), (20, 3, -1, 1), (3, 20, 1, -1), (20, 20, -1, -1)):
        for i in range(6):
            cv.rect(x + dx * i - (1 if dx < 0 else 0), y - (1 if dy < 0 else 0), 2, 2, 's5')
            cv.rect(x - (1 if dx < 0 else 0), y + dy * i - (1 if dy < 0 else 0), 2, 2, 's4')


@icon
def eye(cv):
    poly(cv, [(1, 12), (7, 6), (12, 5), (17, 6), (23, 12), (17, 18), (12, 19), (7, 18)], 'white')
    ball(cv, 12, 12, 4.6, 'u1', 'u2', 'u3')
    cv.ellipse(12, 12, 2, 2, 'ink'); cv.set(10, 10, 'white')


@icon
def spark(cv):
    """Claude and other models: a small lamp-lit robot head, ours, no one's logo."""
    box(cv, 4, 7, 16, 12, 's2', 's4', 'white', 1)
    cv.rect(7, 10, 3, 4, 't1'); cv.rect(14, 10, 3, 4, 't1')
    cv.set(7, 10, 't3'); cv.set(14, 10, 't3')
    cv.hline(9, 16, 6, 's1')
    cv.vline(12, 3, 4, 's3'); cv.vline(11, 3, 4, 's2'); ball(cv, 12, 3, 2, 'y1', 'y2', 'y3')
    cv.rect(2, 11, 2, 4, 's2'); cv.rect(20, 11, 2, 4, 's2')
    cv.rect(8, 19, 8, 2, 's1')


@icon
def script(cv):
    box(cv, 5, 2, 14, 20, 'c2', 'c4', 'white')
    box(cv, 8, 1, 8, 4, 's1', 's3', 's5', 1)
    for y in (8, 12, 16):
        cv.rect(7, y, 2, 2, 'g3'); cv.hline(11, y, 6, 's2')


@icon
def run(cv):
    for y, x, w in ((7, 2, 6), (12, 1, 5), (17, 3, 5)):
        cv.hline(x, y, w, 's4')
    poly(cv, [(14, 1), (7, 13), (12, 13), (9, 23), (20, 9), (14, 9), (18, 1)], 'y2')
    poly(cv, [(13, 13), (9, 23), (20, 9), (15, 9)], 'y1')
    line(cv, 13, 2, 9, 9, 1, 'y3')


@icon
def still(cv):
    ball(cv, 12, 12, 9.4, 'u1', 'u2', 'u3')
    cv.rect(8, 8, 3, 9, 'white'); cv.rect(13, 8, 3, 9, 'white')


@icon
def leaf(cv):
    poly(cv, [(4, 19), (4, 10), (10, 4), (21, 3), (20, 13), (14, 20), (6, 20)], 'g3')
    poly(cv, [(4, 19), (21, 3), (20, 13), (14, 20), (6, 20)], 'g2')
    line(cv, 3, 20, 18, 6, 1, 'g4')
    line(cv, 9, 14, 8, 9, 1, 'g4'); line(cv, 12, 11, 17, 12, 1, 'g1')


@icon
def rain(cv):
    ball(cv, 8, 9, 5, 's2', 's4', 's5'); ball(cv, 15, 8, 5.6, 's2', 's4', 's5')
    cv.rect(5, 9, 14, 5, 's4'); cv.hline(5, 13, 14, 's2')
    for x, y in ((6, 16), (11, 18), (16, 16)):
        cv.rect(x + 1, y, 1, 2, 'u3'); cv.rect(x, y + 1, 2, 3, 'u2')


@icon
def sun(cv):
    for i in range(8):
        a = i * math.pi / 4
        cv.rect(int(round(12 + 9.4 * math.cos(a) - 1)), int(round(12 + 9.4 * math.sin(a) - 1)), 2, 2, 'y1')
    ball(cv, 12, 12, 6, 'y1', 'y2', 'y3')


@icon
def moon(cv):
    ball(cv, 11, 12, 9, 's3', 's5', 'white')
    for y in range(S):
        for x in range(S):
            if math.hypot(x + 0.5 - 16.5, y + 0.5 - 9) < 7.4:
                cv.set(x, y, None)
    cv.set(6, 14, 's3'); cv.rect(8, 17, 2, 1, 's3')


@icon
def snow(cv):
    for a in (0, 60, 120):
        r = math.radians(a)
        dx, dy = math.sin(r) * 9, math.cos(r) * 9
        line(cv, 11.5 - dx, 11.5 - dy, 11.5 + dx, 11.5 + dy, 2, 'u4')
    cv.rect(10, 10, 5, 5, 'white')
    for x, y in ((9, 4), (14, 4), (9, 19), (14, 19)):
        cv.rect(x, y, 2, 2, 'u3')


@icon
def flask(cv):
    cv.rect(9, 2, 6, 2, 's4')
    poly(cv, [(10, 4), (14, 4), (14, 9), (20, 20), (18, 22), (6, 22), (4, 20), (10, 9)], 's5')
    poly(cv, [(7.5, 14), (16.5, 14), (20, 20), (18, 22), (6, 22), (4, 20)], 't2')
    poly(cv, [(14, 14), (16.5, 14), (20, 20), (18, 22), (14, 22)], 't1')
    cv.rect(8, 17, 2, 2, 't3'); cv.rect(12, 15, 1, 1, 't3')


@icon
def key(cv):
    ball(cv, 7.5, 8, 5.4, 'y1', 'y2', 'y3')
    cv.ellipse(7, 7.5, 2, 2, None)
    line(cv, 10, 11, 19, 20, 2, 'y1')
    cv.rect(17, 14, 2, 3, 'y1'); cv.rect(15, 12, 2, 2, 'y2'); cv.rect(20, 17, 2, 3, 'y1')


@icon
def bolt(cv):
    """A curveball: new facts land mid-round."""
    box(cv, 2, 6, 20, 14, 'c2', 'c4', 'white')
    line(cv, 3, 7, 11, 13, 1, 'c1'); line(cv, 20, 7, 12, 13, 1, 'c1')
    ball(cv, 12, 13, 3.4, 'r1', 'r2', 'r3')


@icon
def calendar(cv):
    box(cv, 3, 4, 18, 17, 'c2', 'c4', 'white')
    cv.rect(3, 4, 18, 5, 'r2'); cv.hline(3, 4, 18, 'r3')
    cv.rect(7, 2, 2, 4, 's4'); cv.rect(15, 2, 2, 4, 's4')
    for y in (11, 15):
        for x in (5, 9, 13, 17):
            cv.rect(x, y, 2, 2, 's3')
    cv.rect(13, 15, 2, 2, 'r2')


@icon
def clock(cv):
    ball(cv, 12, 12, 9.6, 'w2', 'w3', 'w4')
    cv.ellipse(12, 12, 7.4, 7.4, 'white')
    cv.rect(11, 7, 2, 6, 'u0'); cv.rect(11, 12, 5, 2, 'r2')
    for x, y in ((11, 5), (18, 12), (11, 18), (5, 12)):
        cv.set(x, y, 's2')


@icon
def flag(cv):
    cv.rect(5, 2, 2, 20, 'w3'); cv.vline(6, 2, 20, 'w1')
    poly(cv, [(7, 3), (20, 4), (17, 8.5), (20, 13), (7, 14)], 'r2')
    poly(cv, [(7, 9), (17, 8.5), (20, 13), (7, 14)], 'r1')
    line(cv, 7, 3, 18, 4, 1, 'r3')


@icon
def info(cv):
    ball(cv, 12, 12, 9.4, 'u1', 'u2', 'u3')
    cv.rect(11, 6, 3, 3, 'white'); cv.rect(11, 10, 3, 8, 'white')


@icon
def warn(cv):
    poly(cv, [(12, 1.5), (23, 21), (1, 21)], 'y2')
    poly(cv, [(12, 1.5), (23, 21), (12, 21)], 'y1')
    cv.rect(11, 8, 3, 7, 'ink'); cv.rect(11, 17, 3, 2, 'ink')


@icon
def good(cv):
    ball(cv, 12, 12, 9.4, 'g2', 'g3', 'g4')
    line(cv, 7, 12, 10, 15, 2, 'white'); line(cv, 10, 15, 16, 8, 2, 'white')


@icon
def bad(cv):
    ball(cv, 12, 12, 9.4, 'r1', 'r2', 'r3')
    line(cv, 8, 8, 14, 14, 2, 'white'); line(cv, 14, 8, 8, 14, 2, 'white')


@icon
def folder(cv):
    poly(cv, [(2, 5), (9, 5), (11, 7), (22, 7), (22, 20), (2, 20)], 'y0')
    poly(cv, [(2, 10), (22, 10), (22, 20), (2, 20)], 'y1')
    cv.hline(2, 10, 20, 'y2'); cv.hline(3, 5, 6, 'y2')


@icon
def badge(cv):
    """The FDE's visitor pass."""
    cv.rect(10, 1, 4, 4, 's3')
    box(cv, 4, 4, 16, 18, 's3', 'white', 'white', 1)
    cv.rect(4, 4, 16, 5, 'u1'); cv.hline(5, 4, 14, 'u2'); cv.rect(10, 6, 4, 1, 'ink')
    cv.ellipse(12, 13, 2.8, 2.8, 'w4'); cv.rect(9, 10, 6, 2, 'w1')
    cv.rect(8, 16, 8, 3, 't2')
    cv.hline(7, 20, 10, 's2')


@icon
def pad(cv):
    """Controls: keys and stick."""
    box(cv, 2, 8, 20, 12, 's1', 's3', 's5', 1)
    cv.rect(6, 11, 2, 6, 'ink'); cv.rect(4, 13, 6, 2, 'ink')
    ball(cv, 15, 15, 1.8, 'r1', 'r2', 'r3'); ball(cv, 18.5, 12, 1.8, 'y1', 'y2', 'y3')
    cv.rect(11, 5, 2, 3, 's2')


# ------------------------------------------------------------------- glyphs ---
W = 'white'


@glyph
def close(cv):
    line(cv, 5, 5, 16, 16, 3, W); line(cv, 16, 5, 5, 16, 3, W)


@glyph
def back(cv):
    line(cv, 13, 4, 6, 11, 3, W); line(cv, 6, 11, 13, 18, 3, W)


@glyph
def next(cv):
    line(cv, 8, 4, 15, 11, 3, W); line(cv, 15, 11, 8, 18, 3, W)


@glyph
def up(cv):
    line(cv, 4, 14, 11, 7, 3, W); line(cv, 11, 7, 18, 14, 3, W)


@glyph
def down(cv):
    line(cv, 4, 7, 11, 14, 3, W); line(cv, 11, 14, 18, 7, 3, W)


@glyph
def check(cv):
    line(cv, 4, 11, 9, 16, 3, W); line(cv, 9, 16, 18, 6, 3, W)


@glyph
def plus(cv):
    cv.rect(10, 4, 4, 16, W); cv.rect(4, 10, 16, 4, W)


@glyph
def minus(cv):
    cv.rect(4, 10, 16, 4, W)


@glyph
def menu(cv):
    for y in (5, 11, 17):
        cv.rect(4, y, 16, 3, W)


@glyph
def more(cv):
    for x in (4, 10, 16):
        cv.rect(x, 10, 4, 4, W)


@glyph
def search(cv):
    ring(cv, 10, 10, 7, 2.6, W); line(cv, 14, 14, 18, 18, 3, W)


@glyph
def turn(cv):
    ring(cv, 12, 12, 8, 2.8, W)
    for y in range(1, 12):
        for x in range(13, 24):
            cv.set(x, y, None)
    poly(cv, [(12, 0), (19, 5.5), (12, 11)], W)


@glyph
def download(cv):
    cv.rect(10, 3, 4, 9, W); poly(cv, [(5, 10), (19, 10), (12, 17)], W); cv.rect(4, 18, 16, 3, W)


@glyph
def upload(cv):
    cv.rect(10, 9, 4, 8, W); poly(cv, [(5, 11), (19, 11), (12, 3)], W); cv.rect(4, 18, 16, 3, W)


@glyph
def copy(cv):
    cv.rect(4, 3, 12, 13, W); cv.rect(6, 5, 8, 9, None)
    cv.rect(8, 7, 13, 14, None); cv.rect(9, 8, 11, 13, W)


@glyph
def edit(cv):
    line(cv, 6, 15, 15, 6, 4, W); poly(cv, [(4, 21), (5, 16), (9, 20)], W)


@glyph
def dice(cv):
    cv.rect(4, 4, 16, 16, W)
    for x, y in ((7, 7), (14, 7), (7, 14), (14, 14)):
        cv.rect(x, y, 3, 3, None)


@glyph
def pin_(cv):
    cv.rect(8, 3, 8, 3, W); cv.rect(9, 6, 6, 6, W); cv.rect(6, 12, 12, 3, W); cv.rect(11, 15, 2, 6, W)


@glyph
def lock_(cv):
    ring(cv, 12, 9, 6, 2.6, W); cv.rect(5, 11, 14, 10, W); cv.rect(11, 14, 2, 4, None)


@glyph
def walk(cv):
    cv.rect(11, 2, 4, 4, W); cv.rect(9, 7, 5, 7, W); line(cv, 9, 8, 6, 12, 2, W); line(cv, 14, 8, 17, 11, 2, W)
    line(cv, 9, 13, 6, 20, 3, W); line(cv, 12, 13, 15, 20, 3, W)


COLS = 12


def build(preview=True):
    os.makedirs(OUT, exist_ok=True)
    names = [('i', n, c) for n, c in ICONS.items()] + [('g', n, c) for n, c in GLYPHS.items()]
    rows = (len(names) + COLS - 1) // COLS
    sheet = Canvas(COLS * S, rows * S)
    meta = {'size': S, 'cols': COLS, 'rows': rows, 'icons': {}, 'glyphs': {}}
    for i, (k, n, c) in enumerate(names):
        sheet.paste(c, i % COLS * S, i // COLS * S)
        meta['icons' if k == 'i' else 'glyphs'][n] = i
    sheet.im.save(os.path.join(OUT, 'icons.png'), optimize=True)
    with open(os.path.join(OUT, 'icons.json'), 'w') as f:
        json.dump(meta, f, indent=1)
        f.write('\n')
    if preview:
        from PIL import Image
        os.makedirs(PREV, exist_ok=True)
        big = sheet.scaled(4)
        for bg, name in (((38, 42, 70, 255), 'icons_dark'), ((250, 246, 236, 255), 'icons_paper')):
            im = Image.new('RGBA', big.size, bg)
            im.alpha_composite(big)
            if name == 'icons_dark':
                im.save(os.path.join(PREV, 'icons_4x.png'))
    return meta


if __name__ == '__main__':
    m = build()
    print(len(m['icons']), 'icons,', len(m['glyphs']), 'glyphs')
