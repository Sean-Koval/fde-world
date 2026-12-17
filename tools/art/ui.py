"""UI atlas: 9-slice frames, stamps, envelope, emote bubbles and icons."""
from pix import Canvas, Rng

META = {
    'nine': '9-slice insets {l,t,r,b} in pixels (Phaser NineSlice leftWidth/topHeight/rightWidth/bottomHeight; '
            'CSS border-image-slice t r b l). null = plain image',
    'anchor': 'normalised origin; emotes anchor at the tip of the bubble tail (place at the speaker\'s head top)',
    'scale': 'author at 1x, display at 2x or 3x with nearest-neighbour (image-rendering: pixelated)',
}

FRAMES = []


def add(name, cv, nine=None, anchor=(0.5, 0.5)):
    FRAMES.append((name, cv, {'nine': nine, 'anchor': [anchor[0], anchor[1]]}))


def rounded(cv, x, y, w, h, c, r=1):
    cv.rect(x + r, y, w - 2 * r, h, c)
    cv.rect(x, y + r, w, h - 2 * r, c)
    if r >= 2:
        cv.rect(x + 1, y + 1, w - 2, h - 2, c)


# ---------------------------------------------------------------- 9-slice ---
def panel():
    """Navy frame, warm paper interior. 24x24, 8px insets."""
    cv = Canvas(24, 24)
    rounded(cv, 0, 0, 24, 24, 'ink', 2)
    rounded(cv, 1, 1, 22, 22, 'u1', 1)
    cv.hline(2, 1, 20, 'u2')
    cv.rect(3, 3, 18, 18, 'u0')
    cv.rect(4, 4, 16, 16, 'c4')
    cv.hline(4, 4, 16, 'white')
    cv.hline(4, 19, 16, 'c3')
    for (x, y) in [(2, 2), (21, 2), (2, 21), (21, 21)]:   # rivets
        cv.set(x, y, 'y2')
    add('panel', cv, {'l': 8, 't': 8, 'r': 8, 'b': 8})


def dialog():
    """Speech/dialogue box: white paper, ink outline, soft drop edge. 32x32, 10px insets."""
    cv = Canvas(32, 32)
    rounded(cv, 0, 1, 32, 31, 'ink2', 2)
    rounded(cv, 0, 0, 32, 30, 'ink', 2)
    rounded(cv, 1, 1, 30, 28, 'white', 2)
    cv.hline(3, 27, 26, 's5')
    cv.hline(3, 28, 26, 's4')
    cv.vline(29, 3, 25, 's5')
    for (x, y) in [(3, 3), (28, 3)]:                       # corner flourishes
        cv.set(x, y, 'y1')
    cv.set(4, 3, 'y2')
    cv.set(3, 4, 'y2')
    cv.set(27, 3, 'y2')
    cv.set(28, 4, 'y2')
    add('dialog', cv, {'l': 10, 't': 10, 'r': 10, 'b': 10})


def button(pressed):
    """Chunky warm button with a 2px base; pressed drops into the base."""
    cv = Canvas(24, 18)
    off = 2 if pressed else 0
    rounded(cv, 0, off, 24, 18 - off, 'ink', 2)
    if not pressed:
        rounded(cv, 1, 12, 22, 5, 'y0', 1)                 # base / thickness
    rounded(cv, 1, 1 + off, 22, 13, 'y1' if not pressed else 'y0', 1)
    cv.hline(2, 1 + off, 20, 'y3' if not pressed else 'y1')
    cv.hline(2, 2 + off, 20, 'y2' if not pressed else 'y1')
    cv.vline(1, 2 + off, 10, 'y2' if not pressed else 'y1')
    cv.hline(2, 13 + off, 20, 'y0')
    add('button_pressed' if pressed else 'button', cv, {'l': 6, 't': 6, 'r': 6, 'b': 6})


def card():
    """Index card with a soft shadow. 24x24, 7px insets."""
    cv = Canvas(24, 24)
    rounded(cv, 1, 2, 23, 22, 'ink', 1)                   # shadow
    for x in range(2, 23):
        cv.set(x, 23, 'ink2')
    rounded(cv, 0, 0, 23, 23, 's2', 1)
    cv.rect(1, 1, 21, 21, 'c4')
    cv.hline(1, 1, 21, 'white')
    cv.hline(1, 5, 21, 'r3')                               # header rule (inside the top inset)
    add('card', cv, {'l': 7, 't': 7, 'r': 7, 'b': 7})


# ------------------------------------------------------------------ stamps ---
def stamp(ok):
    cv = Canvas(32, 32)
    c, d = ('g2', 'g1') if ok else ('r2', 'r1')
    cv.ellipse(16, 16, 15, 15, c)
    cv.ellipse(16, 16, 13, 13, None)
    cv.ellipse(16, 16, 12, 12, c)
    cv.ellipse(16, 16, 10.5, 10.5, None)
    if ok:
        pts = [(9, 16), (10, 17), (11, 18), (12, 19), (13, 20), (14, 19), (15, 18), (16, 17), (17, 16),
               (18, 15), (19, 14), (20, 13), (21, 12), (22, 11)]
        for (x, y) in pts:
            cv.rect(x, y - 1, 2, 3, c)
    else:
        for i in range(12):
            cv.rect(10 + i, 10 + i, 2, 2, c)
            cv.rect(21 - i, 10 + i, 2, 2, c)
    # rubber-stamp wear: knock out a few pixels deterministically
    r = Rng(3 if ok else 4)
    for i in range(40):
        x, y = r.int(0, 31), r.int(0, 31)
        if cv.get(x, y)[3]:
            cv.set(x, y, d if i % 3 else None)
    add('stamp_ok' if ok else 'stamp_no', cv)


def envelope():
    cv = Canvas(20, 14)
    cv.rect(0, 0, 20, 14, 'ink')
    cv.rect(1, 1, 18, 12, 'c4')
    for i in range(9):                                     # flap
        cv.set(1 + i, 1 + i // 1 if i < 7 else 7, 'c2')
        cv.set(18 - i, 1 + i // 1 if i < 7 else 7, 'c2')
    for i in range(7):
        cv.set(2 + i, 1 + i, 'c3')
        cv.set(17 - i, 1 + i, 'c3')
    cv.rect(8, 6, 4, 3, 'r2')                              # wax seal
    cv.set(9, 6, 'r3')
    cv.hline(1, 12, 18, 'c3')
    add('envelope', cv)


# ----------------------------------------------------------------- emotes ---
def bubble():
    cv = Canvas(16, 18)
    rounded(cv, 0, 0, 16, 14, 'ink', 2)
    rounded(cv, 1, 1, 14, 12, 'white', 1)
    cv.hline(2, 12, 12, 's5')
    # tail at bottom-left
    cv.rect(3, 13, 4, 1, 'white')
    cv.rect(3, 14, 3, 1, 'white')
    cv.set(3, 15, 'white')
    cv.set(2, 13, 'ink')
    cv.set(2, 14, 'ink')
    cv.set(2, 15, 'ink')
    cv.set(2, 16, 'ink')
    cv.set(3, 16, 'ink')
    cv.set(4, 15, 'ink')
    cv.set(5, 15, 'ink')
    cv.set(6, 14, 'ink')
    cv.set(7, 13, 'ink')
    return cv


def emotes():
    a = (0.19, 1.0)
    cv = bubble()
    cv.rect(7, 3, 2, 6, 'r2')
    cv.vline(7, 3, 6, 'r3')
    cv.rect(7, 10, 2, 2, 'r2')
    add('emote_new', cv, anchor=a)
    cv = bubble()
    cv.map(5, 2, [".uuu.", "u...u", "....u", "..uu.", "..u..", ".....", "..u.."], {'u': 'u2'})
    cv.set(6, 2, 'u3')
    add('emote_vague', cv, anchor=a)
    cv = bubble()
    for x in (4, 7, 10):
        cv.rect(x, 6, 2, 2, 's2')
        cv.set(x, 6, 's1')
    add('emote_think', cv, anchor=a)
    cv = bubble()
    cv.map(3, 3, [".kk.kk.", "kKkkkkk", "kkkkkkk", ".kkkkk.", "..kkk..", "...k..."], {'k': 'k0', 'K': 'k1'})
    add('emote_happy', cv, anchor=a)
    cv = bubble()
    # four-way "anger" mark
    cv.map(4, 3, ["r..r..", ".r..r.", "rr..rr", "......", "rr..rr", ".r..r.", "r..r.."][:7], {'r': 'r2'})
    add('emote_angry', cv, anchor=a)


# ------------------------------------------------------------------ icons ---
ICONS = {
    'icon_notes': (["..oooooooo..", ".orrwwwwwwo.", ".orrwllllwo.", ".orrwwwwwwo.", ".orrwllllwo.",
                    ".orrwwwwwwo.", ".orrwlllwwo.", ".orrwwwwwwo.", ".orrwllllwo.", ".orrwwwwwwo.",
                    "..oooooooo..", "............"],
                   {'o': 'ink', 'w': 'c4', 'l': 's3', 'r': 'r2'}),
    'icon_menu': (["............", ".oooooooooo.", ".owwwwwwwwo.", ".oooooooooo.", "............",
                   ".oooooooooo.", ".owwwwwwwwo.", ".oooooooooo.", "............", ".oooooooooo.",
                   ".owwwwwwwwo.", ".oooooooooo."], {'o': 'ink', 'w': 'c4'}),
    'icon_brief': (["....oooo....", "...o....o...", "oooooooooooo", "obbbbbbbbbbo", "obBBBBBBBBbo",
                    "obbbbyybbbbo", "oooooyyooooo", "obbbbbbbbbbo", "obbbbbbbbbbo", "obbbbbbbbbbo",
                    "oooooooooooo", "............"], {'o': 'ink', 'b': 'w2', 'B': 'w3', 'y': 'y2'}),
    'icon_clock': (["...oooooo...", "..owwwwwwo..", ".owwwkwwwwo.", "owwwwkwwwwwo", "owwwwkwwwwwo",
                    "owwwwkkkwwwo", "owwwwwwwwwwo", "owwwwwwwwwwo", ".owwwwwwwwo.", "..owwwwwwo..",
                    "...oooooo...", "............"], {'o': 'ink', 'w': 'c4', 'k': 'r2'}),
    'icon_star': ([".....oo.....", ".....yo.....", "....oyyo....", "oooooyyooooo", "oyyyyyyyyyyo",
                   ".oyyyyyyyyo.", "..oyyyyyyo..", "..oyyyyyyo..", ".oyyyooyyyo.", ".oyoo..ooyo.",
                   ".oo......oo.", "............"], {'o': 'ink', 'y': 'y2'}),
    'icon_lock': (["...oooooo...", "..os....so..", "..os....so..", "..os....so..", ".oooooooooo.",
                   ".oyyyyyyyyo.", ".oyyyooyyyo.", ".oyyyooyyyo.", ".oyyyyoyyyo.", ".oyyyyyyyyo.",
                   ".oooooooooo.", "............"], {'o': 'ink', 's': 's3', 'y': 'y1'}),
    'icon_check': (["............", "..........oo", ".........ogo", "........oggo", "oo.....oggo.",
                    "ogo...oggo..", "oggo.oggo...", ".oggoggo....", "..ogggo.....", "...ogo......",
                    "....o.......", "............"], {'o': 'ink', 'g': 'g3'}),
    'icon_sound': (["............", ".....o......", "....oo...o..", "oooowo....o.", "owwwwo..o..o",
                    "owwwwo...o.o", "owwwwo...o.o", "owwwwo..o..o", "oooowo....o.", "....oo...o..",
                    ".....o......", "............"], {'o': 'ink', 'w': 'c4'}),
    'icon_mute': (["............", ".....o......", "....oo......", "oooowo......", "owwwwo.r...r",
                   "owwwwo..r.r.", "owwwwo...r..", "owwwwo..r.r.", "oooowo.r...r", "....oo......",
                   ".....o......", "............"], {'o': 'ink', 'w': 'c4', 'r': 'r2'}),
}


def icons():
    for name, (rows, key) in ICONS.items():
        cv = Canvas(12, 12)
        cv.map(0, 0, rows, key)
        add(name, cv)


def build():
    FRAMES.clear()
    panel()
    dialog()
    button(False)
    button(True)
    card()
    stamp(True)
    stamp(False)
    envelope()
    emotes()
    icons()
    return list(FRAMES)


def preview_slices(sheet, frames, path):
    """Render each 9-slice frame stretched to a few sizes to prove the insets."""
    from PIL import Image
    k = 4
    sizes = [(48, 32), (96, 40), (64, 64)]
    names = [n for n, f in frames.items() if f.get('nine')]
    out = Image.new('RGBA', ((sum(w for w, h in sizes) + 8 * len(sizes)) * k, len(names) * 72 * k), (46, 39, 56, 255))
    for row, n in enumerate(names):
        f = frames[n]
        src = sheet.im.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h']))
        ns = f['nine']
        x = 0
        for (W, H) in sizes:
            dst = Image.new('RGBA', (W, H))
            L, T, R, Bm = ns['l'], ns['t'], ns['r'], ns['b']
            sw, sh = f['w'], f['h']
            xs = [(0, L, 0, L), (L, sw - R, L, W - R), (sw - R, sw, W - R, W)]
            ys = [(0, T, 0, T), (T, sh - Bm, T, H - Bm), (sh - Bm, sh, H - Bm, H)]
            for (sx0, sx1, dx0, dx1) in xs:
                for (sy0, sy1, dy0, dy1) in ys:
                    if sx1 > sx0 and sy1 > sy0 and dx1 > dx0 and dy1 > dy0:
                        piece = src.crop((sx0, sy0, sx1, sy1)).resize((dx1 - dx0, dy1 - dy0), Image.NEAREST)
                        dst.alpha_composite(piece, (dx0, dy0))
            out.alpha_composite(dst.resize((W * k, H * k), Image.NEAREST), (x * k, row * 72 * k))
            x += W + 8
    out.save(path)
