#!/usr/bin/env python3
"""The game's pictures again as lossless WebP, about 40% of the PNGs' size: python3 tools/art/small.py [--check]

The PNGs stay the source. The build (game/vite.config.js) puts the small copy in the page only while small.json says it was
made from the PNG as it is now, and otherwise uses the PNG itself, so forgetting this step costs size and nothing else.
Run it after any change to game/src/assets/*.png. Needs Pillow."""
import glob, hashlib, io, json, os, sys
from PIL import Image, ImageChops

SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../game/src/assets')
OUT = os.path.join(SRC, 'small')
sha = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest()


def seen(im):  # what shows: the colour under a fully clear pixel doesn't count
    return Image.composite(im, Image.new('RGBA', im.size), im.getchannel('A').point(lambda a: 255 if a else 0))


def main():
    listing = os.path.join(OUT, 'small.json')
    old = json.load(open(listing)) if os.path.exists(listing) else {}
    new, before, after, stale = {}, 0, 0, []
    for f in sorted(glob.glob(os.path.join(SRC, '*.png'))):
        name, h, to = os.path.basename(f)[:-4], sha(f), os.path.join(OUT, os.path.basename(f)[:-4] + '.webp')
        if old.get(name) != h or not os.path.exists(to):
            stale.append(name)
            if '--check' in sys.argv:
                continue
            im, b = Image.open(f).convert('RGBA'), io.BytesIO()
            im.save(b, 'WEBP', lossless=True, quality=100, method=6)
            back = Image.open(io.BytesIO(b.getvalue())).convert('RGBA')
            assert ImageChops.difference(seen(im), seen(back)).getbbox(alpha_only=False) is None, name + ' changed'
            open(to, 'wb').write(b.getvalue())
        new[name] = h
        before += os.path.getsize(f); after += os.path.getsize(to)
    if '--check' in sys.argv:
        print('out of date: ' + ', '.join(stale) if stale else 'all small copies are up to date')
        sys.exit(1 if stale else 0)
    json.dump(new, open(listing, 'w'), indent=1); open(listing, 'a').write('\n')
    print(f'{len(new)} pictures, {before // 1024} KB as PNG, {after // 1024} KB small; made again: {", ".join(stale) or "none"}')


main()
