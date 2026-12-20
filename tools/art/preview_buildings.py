#!/usr/bin/env python3
"""Preview city buildings: day, night (dimmed with the lit overlay) and silhouette, side by side, scaled up.

  python3 tools/art/preview_buildings.py OUT.png NAME [NAME ...]
  python3 tools/art/preview_buildings.py OUT.png --module bld_health
  python3 tools/art/preview_buildings.py OUT.png --all-company     (every per-business building)

NAME is a frame name from buildings.build() (e.g. bank_a, clinic_b, or a per-business name). Deterministic.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from PIL import Image, ImageDraw  # noqa: E402
import buildings  # noqa: E402

K = 3
BG = (46, 39, 56, 255)
GROUND = (157, 162, 182, 255)


def frames():
    out = {}
    for name, cv, meta in buildings.build():
        out[name] = (cv, meta)
    return out


def render(cv, lit=None, night=False, silhouette=False):
    im = cv.im.copy()
    if silhouette:
        a = im.split()[3]
        im = Image.new('RGBA', im.size, (0, 0, 0, 0))
        im.paste((20, 18, 28, 255), mask=a)
    elif night:
        dark = Image.new('RGBA', im.size, (14, 18, 48, 150))
        a = im.split()[3]
        shade = Image.new('RGBA', im.size, (0, 0, 0, 0))
        shade.paste(dark, mask=a)
        im = Image.alpha_composite(im, shade)
        if lit is not None:
            im = Image.alpha_composite(im, lit.im)
    return im.resize((im.width * K, im.height * K), Image.NEAREST)


def main():
    if len(sys.argv) < 3:
        print(__doc__)
        sys.exit(2)
    out = sys.argv[1]
    args = sys.argv[2:]
    if args[0] == '--module':
        # only this module's buildings, so one district can be previewed while others are mid-edit
        import importlib
        fr = {}
        for i, (n, fn) in enumerate(importlib.import_module(args[1]).COMPANY_STYLES):
            for name, cv, meta in buildings.finish(fn(), n, 900 + i):
                fr[name] = (cv, meta)
        names = [n for n, _ in importlib.import_module(args[1]).COMPANY_STYLES]
        if len(args) > 2:
            names += args[2:]
            for name, cv, meta in buildings.build():
                fr.setdefault(name, (cv, meta))
    else:
        fr = frames()
    if args[0] == '--module':
        pass
    elif args[0] == '--all-company':
        names = [n for n, _ in buildings.company_styles()]
    else:
        names = args
    rows = []
    for n in names:
        cv, meta = fr[n]
        lit = fr.get(n + '_lit', (None,))[0]
        rows.append((n, [render(cv), render(cv, lit, night=True), render(cv, silhouette=True)]))
    pad = 12
    W = max(sum(im.width for im in ims) + pad * (len(ims) + 1) for _, ims in rows)
    H = sum(max(im.height for im in ims) + pad * 2 + 10 for _, ims in rows)
    sheet = Image.new('RGBA', (W, H), BG)
    d = ImageDraw.Draw(sheet)
    y = pad
    for n, ims in rows:
        d.text((pad, y - 2), n, fill=(240, 236, 220, 255))
        y += 10
        x = pad
        h = max(im.height for im in ims)
        for im in ims:
            d.rectangle([x - 2, y + im.height - 2, x + im.width + 1, y + im.height + 3], fill=GROUND)
            sheet.alpha_composite(im, (x, y + h - im.height))
            x += im.width + pad
        y += h + pad
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    sheet.save(out)
    print('wrote', out, len(rows), 'buildings')


if __name__ == '__main__':
    main()
