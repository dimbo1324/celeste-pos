"""Celeste logo: the emblem with the word, side by side or stacked; letters are outlines, so no font
is needed to open the files."""
import skia

from ..paths import FONTS
from . import compose
from . import geom

FONT = FONTS / "InterDisplay-SemiBold.ttf"
WORD = "Celeste"
TRACKING = -0.01

VARIANTS = {
    "color": {"art": compose.COLOR, "word": "#0B1258"},
    "on-dark": {"art": compose.COLOR_ON_DARK, "word": "#FFFFFF"},
    "white": {"art": "#FFFFFF", "word": "#FFFFFF"},
    "black": {"art": "#000000", "word": "#000000"},
}


def word_path(size):
    """The word as one outline with its left edge at 0 and its baseline at 0; returns path, width, cap height."""
    face = skia.Typeface.MakeFromFile(str(FONT))
    font = skia.Font(face, size)
    glyphs = font.textToGlyphs(WORD)
    widths = font.getWidths(glyphs)
    out = skia.Path()
    x = 0.0
    for glyph, width in zip(glyphs, widths):
        g = font.getPath(glyph)
        if g is not None:
            g.offset(x, 0)
            out.addPath(g)
        x += width + TRACKING * size
    bounds = out.computeTightBounds()
    out = geom.simplify(out)
    out.offset(-bounds.left(), 0)
    return out, bounds.width(), -bounds.top()


class Canvas(compose.Svg):
    def __init__(self, width, height):
        super().__init__()
        self.width = width
        self.height = height

    def text(self, size=None):
        return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{self.width:g}" height="{self.height:g}" '
                f'viewBox="0 0 {self.width:g} {self.height:g}"><defs>{"".join(self.defs)}</defs>'
                f'{"".join(self.body)}</svg>')


def _emblem(svg, spec, scale, dx, dy):
    t = (scale, dx, dy)
    if isinstance(spec, dict):
        shapes = compose.shapes(compose.NORMAL)
        shapes["head_glow"] = shapes["head"]
        for name in compose.ORDER:
            if shapes.get(name) is None or name not in spec:
                continue
            svg.shape(geom.transformed(shapes[name], *t), spec[name], compose.gradient_transform(t))
    else:
        svg.shape(geom.transformed(compose.mono_shape(compose.NORMAL), *t), spec)


MARK_BOX = (125, 135, 1130, 1100)


def horizontal(variant):
    v = VARIANTS[variant]
    height, margin = 560, 60
    scale = (height - 2 * margin) / (MARK_BOX[3] - MARK_BOX[1])
    word, width, cap = word_path(300)
    mark_w = (MARK_BOX[2] - MARK_BOX[0]) * scale
    gap = 80
    total = margin + mark_w + gap + width + margin
    svg = Canvas(total, height)
    _emblem(svg, v["art"], scale, margin - MARK_BOX[0] * scale, margin - MARK_BOX[1] * scale)
    word.offset(margin + mark_w + gap, height / 2 + cap / 2)
    svg.shape(word, v["word"])
    return svg.text()


def stacked(variant):
    v = VARIANTS[variant]
    word, width, cap = word_path(260)
    mark_h = 620
    scale = mark_h / (MARK_BOX[3] - MARK_BOX[1])
    mark_w = (MARK_BOX[2] - MARK_BOX[0]) * scale
    margin, gap = 70, 90
    total_w = max(mark_w, width) + 2 * margin
    total_h = margin + mark_h + gap + cap + margin
    svg = Canvas(total_w, total_h)
    _emblem(svg, v["art"], scale, (total_w - mark_w) / 2 - MARK_BOX[0] * scale, margin - MARK_BOX[1] * scale)
    word.offset((total_w - width) / 2, margin + mark_h + gap + cap)
    svg.shape(word, v["word"])
    return svg.text()
