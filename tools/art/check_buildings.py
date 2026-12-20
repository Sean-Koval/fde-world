#!/usr/bin/env python3
"""Check one district module's buildings against the rules the game relies on (docs/BUILDINGS_PLAN.md).

  python3 tools/art/check_buildings.py bld_health

Exit 1 on any failure. The same rules are checked on the built atlas by tests/world/doors.test.mjs and
tests/world/buildings.test.mjs.
"""
import importlib
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import buildings  # noqa: E402

# frame name -> (width, max height) for each business's lot
LOTS = {
    'co_larchmont': (128, 176), 'co_harborview': (128, 144), 'co_pellham': (128, 176), 'co_tessellate': (128, 144),
    'co_pellcounty': (128, 144),
    'co_brightwater': (112, 176), 'co_summit': (112, 144), 'co_halvorsen': (112, 144), 'co_ridgeview': (112, 176),
    'co_meridian': (112, 160), 'co_graniteridge': (112, 160), 'co_northfield': (112, 160), 'co_bayline': (112, 160),
    'co_corranvale': (96, 160), 'co_ashbykerr': (96, 160),
}


def main(modname):
    mod = importlib.import_module(modname)
    fails = []
    for name, fn in mod.COMPANY_STYLES:
        b = fn()
        f = lambda m: fails.append('%s: %s' % (name, m))  # noqa: E731
        if name not in LOTS:
            f('not a known business frame name (%s)' % ', '.join(LOTS))
            continue
        w, hmax = LOTS[name]
        if b.w != w:
            f('width %d, the lot needs exactly %d' % (b.w, w))
        if b.h > hmax:
            f('height %d, the lot allows at most %d' % (b.h, hmax))
        d, o, fp, s = b.door, b.opening, getattr(b, 'footprint', None), b.sign
        if not d or d.get('y') != b.h:
            f('door must be {x, y=H, w, h}: %r' % (d,))
        if not o or not (o['w'] > 0 and o['h'] > 0):
            f('no opening recorded (use entrance()/door_double()/glass_doors())')
        if d and o:
            if abs(o['x'] + o['w'] / 2 - d['x']) > 1:
                f('opening not centred on door.x (%s vs %s)' % (o['x'] + o['w'] / 2, d['x']))
            if o['y'] + o['h'] > b.h - 3:
                f('door must end 3px or more above the bottom edge (ends %d of %d)' % (o['y'] + o['h'], b.h))
            if not (o['x'] >= 0 and o['y'] >= 0 and o['x'] + o['w'] <= b.w):
                f('opening outside the picture')
        if not fp:
            f('no footprint')
        elif o and o['y'] + o['h'] < fp['y'] + fp['h'] - 2:
            f('doorway sits behind the footprint front edge: footprint bottom %d, door bottom %d' % (fp['y'] + fp['h'], o['y'] + o['h']))
        if not s or s['w'] < 44 or s['h'] < 8:
            f('sign plate missing or too small (text area at least 44 x 8): %r' % (s,))
        if len(b.panes) < 6:
            f('only %d window panes recorded for the night lights' % len(b.panes))
        # every pixel must be a palette colour (or transparent)
        from pix import NAME_OF
        im = b.cv.im
        bad = 0
        for y in range(b.h):
            for x in range(b.w):
                r, g, bb, a = im.getpixel((x, y))
                if a and (r, g, bb) not in NAME_OF:
                    bad += 1
        if bad:
            f('%d pixels are not palette colours' % bad)
    for m in fails:
        print('FAIL', m)
    print('%s: %d buildings, %s' % (modname, len(mod.COMPANY_STYLES), 'ok' if not fails else '%d problems' % len(fails)))
    return 1 if fails else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1]))
