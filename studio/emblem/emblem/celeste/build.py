"""Write the whole Celeste emblem catalogue: svg, png, ico, logos, geometry and an overview sheet."""
import json
from pathlib import Path

from PIL import Image
from PIL import ImageDraw
from PIL import ImageFont

from ..paths import EMBLEM
from ..paths import FONTS
from . import art
from . import compose
from . import geom
from . import logo
from .render import render

PNG_SIZES = (16, 24, 32, 48, 64, 128, 180, 192, 256, 512, 1024)
ICO_SIZES = (16, 24, 32, 48, 64, 128, 256)
MARK_SIZES = (64, 256, 512, 1024)
LOGO_HEIGHTS = (128, 256, 512)


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def save(image, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path)


def save_ico(frames, path):
    images = [frames[s] for s in ICO_SIZES]
    path.parent.mkdir(parents=True, exist_ok=True)
    images[-1].save(path, sizes=[(s, s) for s in ICO_SIZES], append_images=images[:-1])


def tiles(out):
    for kind, make in (("icon", compose.icon_svg), ("circle", compose.circle_svg)):
        for theme in compose.TILES:
            write(out / "svg" / f"celeste-{kind}-{theme}.svg", make(theme))
            write(out / "svg" / f"celeste-{kind}-{theme}-small.svg", make(theme, True))
            folder = out / "png" / (theme if kind == "icon" else f"circle/{theme}")
            frames = {}
            for size in PNG_SIZES:
                image = render(make(theme, size < 48), size)
                save(image, folder / f"celeste-{kind}-{theme}-{size}.png")
                frames[size] = image
            save_ico(frames, out / "ico" / f"celeste-{'' if kind == 'icon' else 'circle-'}{theme}.ico")
    for theme in compose.TILES:
        svg = compose.circle_svg(theme, square=True)
        write(out / "svg" / f"celeste-avatar-{theme}.svg", svg)
        for size in (640, 1024):
            save(render(svg, size).convert("RGB"), out / "png" / "avatar" / f"celeste-avatar-{theme}-{size}.png")


def marks(out):
    for name in compose.MARKS:
        write(out / "svg" / f"celeste-{name}.svg", compose.mark_svg(name))
        for size in MARK_SIZES:
            save(render(compose.mark_svg(name), size), out / "png" / "mark" / f"celeste-{name}-{size}.png")


def logos(out):
    for kind, make in (("horizontal", logo.horizontal), ("stacked", logo.stacked)):
        for variant in logo.VARIANTS:
            svg = make(variant)
            write(out / "svg" / f"celeste-logo-{kind}-{variant}.svg", svg)
            vw, vh = (float(x) for x in svg.split('viewBox="0 0 ')[1].split('"')[0].split())
            for height in LOGO_HEIGHTS:
                width = round(height * vw / vh)
                save(render(svg, width, height), out / "png" / "logo" / f"celeste-logo-{kind}-{variant}-{height}.png")


def geometry(out):
    parts = compose.shapes(compose.NORMAL)
    data = {
        "space": f"{art.REF} x {art.REF}, the reference picture; layouts scale it around "
                 f"({compose.CENTER[0]}, {compose.CENTER[1]})",
        "grid": compose.GRID,
        "tile_radius": compose.TILE_RADIUS,
        "scale": {"icon": compose.ICON_SCALE[False], "icon_small": compose.ICON_SCALE[True],
                  "circle": compose.CIRCLE_SCALE[False], "circle_small": compose.CIRCLE_SCALE[True],
                  "avatar": compose.AVATAR_SCALE, "mark": round(compose.MARK_SCALE * compose.GRID / compose.CONTENT, 4)},
        "parts": {name: geom.to_d(p) for name, p in parts.items() if p is not None},
        "even_odd": [name for name, p in parts.items() if p is not None and p.getFillType().name == "kEvenOdd"],
        "colors": {theme: {k: v if isinstance(v, str) else {"kind": v[0], "geometry": v[1], "stops": v[2]}
                           for k, v in t["art"].items()} for theme, t in compose.TILES.items()},
    }
    write(out / "geometry.json", json.dumps(data, indent=2))


def catalogue(out):
    font = ImageFont.truetype(str(FONTS / "Inter-Medium.ttf"), 22)
    title = ImageFont.truetype(str(FONTS / "InterDisplay-SemiBold.ttf"), 44)
    cell = 300
    rows = [
        ("App icons: main, blue, dark", [render(compose.icon_svg(t), 240) for t in compose.TILES]),
        ("Round icons", [render(compose.circle_svg(t), 240) for t in compose.TILES]),
        ("Marks without a tile", [(render(compose.mark_svg(n), 240), n in ("mark-white", "mark-color-on-dark"))
                                  for n in compose.MARKS]),
        ("Small sizes 16, 24, 32, 48 px (bolder drawing below 48 px)",
         [render(compose.icon_svg(t, s < 48), s).resize((s * 4, s * 4), Image.Resampling.NEAREST)
          if s <= 48 else None for t in ("main",) for s in (16, 24, 32, 48)]),
    ]
    width = 60 + 5 * cell
    lockup_h = 200
    height = 140 + len(rows) * (cell + 50) + 2 * (lockup_h + 30) + 60
    sheet = Image.new("RGBA", (width, height), (238, 242, 250, 255))
    draw = ImageDraw.Draw(sheet)
    draw.text((30, 40), "Celeste emblem catalogue", font=title, fill=(11, 18, 88))
    y = 130
    for label, images in rows:
        draw.text((30, y), label, font=font, fill=(60, 70, 110))
        x = 30
        for image in images:
            if image is None:
                continue
            if isinstance(image, tuple):
                image, dark = image
                if dark:
                    plate = Image.new("RGBA", (image.width + 20, image.height + 20), (12, 18, 70, 255))
                    sheet.alpha_composite(plate, (x - 10, y + 30))
            sheet.alpha_composite(image, (x, y + 40))
            x += max(cell, image.width + 40)
        y += cell + 50
    draw.text((30, y), "Logos", font=font, fill=(60, 70, 110))
    y += 40
    x = 30
    for variant, bg in (("color", (255, 255, 255, 255)), ("on-dark", (12, 18, 70, 255))):
        image = render(logo.horizontal(variant), round(lockup_h * 3.3), lockup_h)
        plate = Image.new("RGBA", (image.width + 40, image.height + 40), bg)
        plate.alpha_composite(image, (20, 20))
        sheet.alpha_composite(plate, (x, y))
        x += plate.width + 30
    y += lockup_h + 70
    x = 30
    for variant, bg in (("white", (12, 18, 70, 255)), ("black", (255, 255, 255, 255))):
        image = render(logo.horizontal(variant), round(lockup_h * 3.3), lockup_h)
        plate = Image.new("RGBA", (image.width + 40, image.height + 40), bg)
        plate.alpha_composite(image, (20, 20))
        sheet.alpha_composite(plate, (x, y))
        x += plate.width + 30
    save(sheet.convert("RGB"), out / "catalogue.png")


def main(argv):
    """Write the catalogue into the folder given, or into brand/emblem/ of the repository."""
    out = Path(argv[0]) if argv else EMBLEM
    out.mkdir(parents=True, exist_ok=True)
    tiles(out)
    marks(out)
    logos(out)
    geometry(out)
    catalogue(out)
    print("ok")
    return 0

