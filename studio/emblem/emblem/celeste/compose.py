"""Celeste emblem: layers of the capybara in a face-scan frame, themes, layouts and SVG text."""
from dataclasses import dataclass

import skia

from . import art
from . import geom

GRID = 1024
TILE_RADIUS = 232
CENTER = (627.5, 617.5)
CONTENT = 1005


@dataclass(frozen=True)
class Detail:
    """How fine the drawing is: the normal one from 48 px up, a bolder one below."""
    bracket: float
    nose: float
    eye: float
    ear_inner: float
    gap: float
    stripe: float
    light: bool


NORMAL = Detail(bracket=54, nose=40, eye=44, ear_inner=47, gap=14, stripe=0, light=True)
SMALL = Detail(bracket=84, nose=66, eye=62, ear_inner=56, gap=30, stripe=40, light=False)


def shapes(detail):
    """Every part as a final outline in reference space, with the gaps cut in."""
    head = art.head()
    ear = geom.circle(*art.BACK_EAR)
    x, y, _ = art.BACK_EAR_INNER
    ear_inner = geom.circle(x, y, detail.ear_inner)
    front_ear = geom.difference(geom.circle(*art.FRONT_EAR), geom.grow(head, detail.gap * 2))
    brackets = art.brackets(detail.bracket)
    body = geom.difference(art.body(), geom.grow(brackets, detail.gap * 2))
    if detail.stripe:
        body = geom.difference(body, geom.grow(head, detail.stripe * 2))
    head = geom.difference(head, geom.grow(ear, detail.gap * 2))
    ex, ey, _ = art.EYE
    eye = geom.circle(ex, ey, detail.eye)
    light = geom.circle(*art.EYE_LIGHT) if detail.light else None
    nose = art.nose(detail.nose)
    return {
        "front_ear": front_ear, "ear": geom.difference(ear, ear_inner), "ear_inner": ear_inner,
        "head": head, "eye": eye, "eye_light": light, "nose": nose, "body": body, "brackets": brackets,
    }


def linear(x1, y1, x2, y2, *stops):
    return ("linear", (x1, y1, x2, y2), stops)


def radial(cx, cy, r, *stops):
    return ("radial", (cx, cy, r), stops)


COLOR = {
    "brackets": linear(1103, 162, 152, 1073, (0, "#16B8FF"), (1, "#0A62F0")),
    "front_ear": linear(560, 260, 660, 380, (0, "#2C7AF0"), (1, "#1A52D6")),
    "ear": linear(330, 255, 490, 425, (0, "#3584F4"), (1, "#1446CF")),
    "ear_inner": "#0E1A6E",
    "head": linear(960, 360, 170, 820, (0, "#74D0FF"), (0.45, "#3A8EF8"), (1, "#1450E0")),
    "head_glow": radial(780, 430, 360, (0, "#FFFFFF", 0.32), (1, "#FFFFFF", 0)),
    "eye": "#0B1258",
    "eye_light": "#C4E6FF",
    "nose": "#0B1258",
    "body": linear(260, 1060, 880, 830, (0, "#0B1360"), (0.55, "#1A3DB4"), (1, "#2F93FD")),
}
COLOR_ON_DARK = dict(COLOR)
COLOR_ON_DARK.update({
    "brackets": linear(1103, 162, 152, 1073, (0, "#5FD3FF"), (1, "#1D7BFF")),
    "body": linear(260, 1060, 880, 830, (0, "#1B2CA6"), (0.55, "#2E5FE0"), (1, "#4FA6FF")),
    "ear_inner": "#070C44",
    "eye": "#070C44",
    "nose": "#070C44",
})
ON_BLUE = {
    "brackets": "#FFFFFF", "front_ear": "#E3EEFF", "ear": "#FFFFFF", "ear_inner": "#12238A",
    "head": "#FFFFFF", "eye": "#12238A", "eye_light": "#FFFFFF", "nose": "#12238A",
    "body": "#CFE1FF",
}

TILES = {
    "main": {"tile": linear(0, 0, GRID, GRID, (0, "#FFFFFF"), (1, "#EAF2FF")), "edge": ("#CFDDF3", 1.0),
             "art": COLOR},
    "blue": {"tile": linear(0, 0, GRID, GRID, (0, "#22A6FF"), (1, "#1A2B9C")), "edge": None, "art": ON_BLUE},
    "dark": {"tile": linear(0, 0, GRID, GRID, (0, "#141C5C"), (1, "#05071F")), "edge": ("#5FD3FF", 0.22),
             "art": COLOR_ON_DARK},
}

ORDER = ("front_ear", "head", "head_glow", "ear", "ear_inner", "eye", "eye_light", "nose", "body", "brackets")


def mono_shape(detail):
    """The whole emblem as one outline: details are holes, for one-colour use."""
    s = shapes(detail)
    head = geom.difference(s["head"], s["eye"], s["nose"])
    parts = [s["front_ear"], head, s["ear"], s["body"], s["brackets"]]
    if s["eye_light"] is not None:
        parts.append(s["eye_light"])
    return geom.union(*parts)


class Svg:
    """Collects gradients and drawing commands; paints are a colour, or a gradient spec."""

    def __init__(self):
        self.defs = []
        self.body = []
        self.count = 0

    def paint(self, spec, transform=""):
        if isinstance(spec, str):
            return f'fill="{spec}"'
        kind, geo, stops = spec
        self.count += 1
        gid = f"g{self.count}"
        stop_xml = "".join(
            f'<stop offset="{s[0]}" stop-color="{s[1]}"' + (f' stop-opacity="{s[2]}"' if len(s) > 2 else "") + "/>"
            for s in stops)
        extra = f' gradientTransform="{transform}"' if transform else ""
        if kind == "linear":
            x1, y1, x2, y2 = geo
            self.defs.append(f'<linearGradient id="{gid}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" '
                             f'gradientUnits="userSpaceOnUse"{extra}>{stop_xml}</linearGradient>')
        else:
            cx, cy, r = geo
            self.defs.append(f'<radialGradient id="{gid}" cx="{cx}" cy="{cy}" r="{r}" '
                             f'gradientUnits="userSpaceOnUse"{extra}>{stop_xml}</radialGradient>')
        return f'fill="url(#{gid})"'

    def path(self, d, spec, transform="", extra=""):
        self.body.append(f'<path d="{d}" {self.paint(spec, transform)}{extra}/>')

    def shape(self, path, spec, transform=""):
        rule = ' fill-rule="evenodd"' if path.getFillType() == skia.PathFillType.kEvenOdd else ""
        self.path(geom.to_d(path), spec, transform, rule)

    def raw(self, xml):
        self.body.append(xml)

    def text(self, size=GRID):
        return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 {size} {size}">'
                f'<defs>{"".join(self.defs)}</defs>{"".join(self.body)}</svg>')


def _place(path, scale):
    dx = GRID / 2 - CENTER[0] * scale
    dy = GRID / 2 - CENTER[1] * scale
    return geom.transformed(path, scale, dx, dy), (scale, dx, dy)


def gradient_transform(t):
    scale, dx, dy = t
    return f"matrix({scale:g} 0 0 {scale:g} {dx:g} {dy:g})"


def draw_art(svg, palette, detail, scale):
    """The capybara and frame, coloured by part, placed at `scale` around the grid centre."""
    s = shapes(detail)
    s["head_glow"] = s["head"] if detail.light else None
    for name in ORDER:
        shape = s.get(name)
        if shape is None or name not in palette:
            continue
        placed, t = _place(shape, scale)
        svg.shape(placed, palette[name], gradient_transform(t))


def draw_mono(svg, color, detail, scale):
    placed, _ = _place(mono_shape(detail), scale)
    svg.shape(placed, color)


ICON_SCALE = {False: 0.72, True: 0.80}
CIRCLE_SCALE = {False: 0.64, True: 0.70}
AVATAR_SCALE = 0.62
MARK_SCALE = 0.96


def icon_svg(theme, small=False):
    t = TILES[theme]
    svg = Svg()
    svg.path(f"M{TILE_RADIUS} 0H{GRID - TILE_RADIUS}C{GRID - TILE_RADIUS * 0.45} 0 {GRID} {TILE_RADIUS * 0.45} {GRID} "
             f"{TILE_RADIUS}V{GRID - TILE_RADIUS}C{GRID} {GRID - TILE_RADIUS * 0.45} {GRID - TILE_RADIUS * 0.45} {GRID} "
             f"{GRID - TILE_RADIUS} {GRID}H{TILE_RADIUS}C{TILE_RADIUS * 0.45} {GRID} 0 {GRID - TILE_RADIUS * 0.45} 0 "
             f"{GRID - TILE_RADIUS}V{TILE_RADIUS}C0 {TILE_RADIUS * 0.45} {TILE_RADIUS * 0.45} 0 {TILE_RADIUS} 0Z",
             t["tile"])
    if t["edge"]:
        color, opacity = t["edge"]
        svg.raw(f'<rect x="4" y="4" width="{GRID - 8}" height="{GRID - 8}" rx="{TILE_RADIUS - 4}" fill="none" '
                f'stroke="{color}" stroke-opacity="{opacity}" stroke-width="8"/>')
    draw_art(svg, t["art"], SMALL if small else NORMAL, ICON_SCALE[small])
    return svg.text()


def circle_svg(theme, small=False, square=False):
    t = TILES[theme]
    svg = Svg()
    c = GRID / 2
    if square:
        svg.path(f"M0 0H{GRID}V{GRID}H0Z", t["tile"])
    else:
        svg.path(geom.circle_d(c, c, c), t["tile"])
        if t["edge"]:
            color, opacity = t["edge"]
            svg.raw(f'<circle cx="{c:g}" cy="{c:g}" r="{c - 4:g}" fill="none" stroke="{color}" '
                    f'stroke-opacity="{opacity}" stroke-width="8"/>')
    scale = AVATAR_SCALE if square else CIRCLE_SCALE[small]
    draw_art(svg, t["art"], SMALL if small else NORMAL, scale)
    return svg.text()


MARKS = {
    "mark-color": COLOR,
    "mark-color-on-dark": COLOR_ON_DARK,
    "mark-white": "#FFFFFF",
    "mark-black": "#000000",
    "mark-blue": linear(1103, 162, 152, 1073, (0, "#16B8FF"), (1, "#0A2FB0")),
}


def mark_svg(name, small=False):
    svg = Svg()
    spec = MARKS[name]
    detail = SMALL if small else NORMAL
    if isinstance(spec, dict):
        draw_art(svg, spec, detail, MARK_SCALE * GRID / CONTENT)
    else:
        if isinstance(spec, tuple):
            scale = MARK_SCALE * GRID / CONTENT
            placed, t = _place(mono_shape(detail), scale)
            svg.shape(placed, spec, gradient_transform(t))
        else:
            draw_mono(svg, spec, detail, MARK_SCALE * GRID / CONTENT)
    return svg.text()
