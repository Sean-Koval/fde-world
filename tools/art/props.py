"""Props: street furniture, vegetation, boats, stalls and small animals (offices draw their own: game/src/art/hd).

Each frame: (name, Canvas, meta) where meta has anchor (normalised 0..1, the
ground contact point, use as Phaser origin), collide (pixel rect inside the
frame, or None) and anim (list of frame names, or None).
"""
META = {
    'anchor': 'normalised [0..1] origin at the object\'s ground contact point; use sprite.setOrigin(ax, ay) and depth-sort by y',
    'collide': 'pixel rect relative to the frame top-left (ground footprint), or null',
    'anim': 'list of frame names to cycle (about 6 fps), or null',
    'lamp_lit': 'same size as lamp; includes a soft additive-friendly glow',
}

FRAMES = []


def add(name, cv, anchor, collide=None, anim=None):
    FRAMES.append((name, cv, {'anchor': [round(anchor[0], 4), round(anchor[1], 4)],
                              'collide': collide, 'anim': anim}))


def foot(cv, y):
    """Anchor helper: bottom-centre at pixel row y."""
    return (0.5, (y + 1) / cv.h)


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
    return list(FRAMES)


ALIASES = {'fountain_lg': 'fountain_lg_0'}   # the first frame; its anim lists them all
