"""The Celeste emblem as the terminal app's adaptive launcher icon: two Android vector drawables
written from the `main` icon SVG, so the app shows the same capybara as every other icon.

The tile of the SVG becomes the background layer and everything on it (frame and capybara) the
foreground layer. Android draws both layers 108 dp wide and shows only the middle 72 dp through
its mask, so the 1024-unit icon is placed in a 1536-unit viewport: the tile fills exactly what the
mask shows, as on the PNG icons. Standard library only."""
import re
import xml.etree.ElementTree as ET
from pathlib import Path

from emblem.paths import EMBLEM

SOURCE = EMBLEM / "svg" / "celeste-icon-main.svg"
OUT = EMBLEM / "android"
SVG = "{http://www.w3.org/2000/svg}"
ICON = 1024
CANVAS = ICON * 108 // 72
OFFSET = (CANVAS - ICON) // 2
IDENTITY = (1.0, 0.0, 0.0, 1.0, 0.0, 0.0)
HEADER = (
    '<?xml version="1.0" encoding="utf-8"?>\n'
    "<!-- Written by studio/emblem/make_android_icon.py of github.com/dimbo1324/celeste-pos from "
    "brand/emblem/svg/celeste-icon-main.svg; never edited by hand. -->\n"
    '<vector xmlns:android="http://schemas.android.com/apk/res/android"\n'
    '    xmlns:aapt="http://schemas.android.com/aapt"\n'
    '    android:width="108dp"\n'
    '    android:height="108dp"\n'
    f'    android:viewportWidth="{CANVAS}"\n'
    f'    android:viewportHeight="{CANVAS}">\n'
)


def number(value):
    """A coordinate without a useless fraction."""
    text = f"{value:.2f}".rstrip("0").rstrip(".")
    return "0" if text in ("", "-0") else text


def matrix(text):
    """The `matrix(a b c d e f)` of a gradientTransform, or the identity."""
    if not text:
        return IDENTITY
    values = [float(v) for v in re.findall(r"-?\d+(?:\.\d+)?", text)]
    if not text.strip().startswith("matrix") or len(values) != 6:
        raise ValueError(f"only matrix() transforms are supported, got {text!r}")
    return tuple(values)


def apply(m, x, y):
    return m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]


def argb(hex_color, opacity=1.0):
    """`#RRGGBB` and an opacity as Android's `#AARRGGBB`."""
    if not re.fullmatch(r"#[0-9A-Fa-f]{6}", hex_color):
        raise ValueError(f"only #RRGGBB colours are supported, got {hex_color!r}")
    return f"#{round(opacity * 255):02X}{hex_color[1:].upper()}"


def gradient(element, shift):
    """An SVG gradient as the `<gradient>` of a vector drawable, moved by [shift] units."""
    m = matrix(element.get("gradientTransform"))
    if element.tag == SVG + "linearGradient":
        sx, sy = apply(m, float(element.get("x1")), float(element.get("y1")))
        ex, ey = apply(m, float(element.get("x2")), float(element.get("y2")))
        shape = (
            f'android:type="linear" android:startX="{number(sx + shift)}" android:startY="{number(sy + shift)}" '
            f'android:endX="{number(ex + shift)}" android:endY="{number(ey + shift)}"'
        )
    elif element.tag == SVG + "radialGradient":
        if abs(m[0] - m[3]) > 1e-9 or m[1] or m[2]:
            raise ValueError("a radial gradient must be scaled evenly")
        cx, cy = apply(m, float(element.get("cx")), float(element.get("cy")))
        radius = float(element.get("r")) * m[0]
        shape = (
            f'android:type="radial" android:centerX="{number(cx + shift)}" android:centerY="{number(cy + shift)}" '
            f'android:gradientRadius="{number(radius)}"'
        )
    else:
        raise ValueError(f"unsupported gradient {element.tag}")
    items = "".join(
        f'\n                <item android:offset="{stop.get("offset")}" '
        f'android:color="{argb(stop.get("stop-color"), float(stop.get("stop-opacity", "1")))}" />'
        for stop in element.findall(SVG + "stop")
    )
    return (
        '\n        <aapt:attr name="android:fillColor">'
        f"\n            <gradient {shape}>{items}\n            </gradient>"
        "\n        </aapt:attr>"
    )


def path(element, gradients, shift):
    """One filled SVG path as a vector drawable `<path>`; its own coordinates are kept, the group moves it."""
    fill = element.get("fill")
    rule = ' android:fillType="evenOdd"' if element.get("fill-rule") == "evenodd" else ""
    data = element.get("d")
    reference = re.fullmatch(r"url\(#(\w+)\)", fill)
    if reference:
        return f'    <path android:pathData="{data}"{rule}>{gradient(gradients[reference.group(1)], shift)}\n    </path>\n'
    return f'    <path android:pathData="{data}"{rule} android:fillColor="{argb(fill)}" />\n'


def layers(source=SOURCE):
    """The background and foreground vector drawables of [source], as text."""
    root = ET.parse(source).getroot()
    if root.get("viewBox") != f"0 0 {ICON} {ICON}":
        raise ValueError(f"the icon must be {ICON} units square")
    gradients = {element.get("id"): element for element in root.find(SVG + "defs")}
    paths = [element for element in root if element.tag == SVG + "path"]
    tile, marks = paths[0], paths[1:]
    tile_fill = re.fullmatch(r"url\(#(\w+)\)", tile.get("fill")).group(1)
    background = (
        HEADER
        + f'    <path android:pathData="M0,0h{CANVAS}v{CANVAS}h-{CANVAS}z">'
        + gradient(gradients[tile_fill], OFFSET)
        + "\n    </path>\n</vector>\n"
    )
    body = "".join("    " + line + "\n" for drawn in marks for line in path(drawn, gradients, 0).splitlines())
    foreground = (
        HEADER
        + f'    <group android:translateX="{OFFSET}" android:translateY="{OFFSET}">\n'
        + body
        + "    </group>\n</vector>\n"
    )
    return background, foreground


def main(argv):
    """Write `ic_launcher_background.xml` and `ic_launcher_foreground.xml` into the folder given, or brand/emblem/android/."""
    out = Path(argv[0]) if argv else OUT
    out.mkdir(parents=True, exist_ok=True)
    background, foreground = layers()
    (out / "ic_launcher_background.xml").write_text(background, encoding="utf-8", newline="\n")
    (out / "ic_launcher_foreground.xml").write_text(foreground, encoding="utf-8", newline="\n")
    print(f"ok: {out}")
    return 0
