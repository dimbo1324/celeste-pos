"""SVG text to a PIL image through skia, drawn at twice the size and scaled down."""
import io
import re

import skia
from PIL import Image


def _view(svg):
    m = re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', svg)
    return float(m.group(1)), float(m.group(2))


def render(svg, width, height=None):
    """Draw the SVG so its width is `width` px; the height follows the view box unless given."""
    vw, vh = _view(svg)
    if height is None:
        height = round(width * vh / vw)
    data = svg.encode("utf-8")
    stream = skia.MemoryStream(data, True)
    dom = skia.SVGDOM.MakeFromStream(stream)
    if dom is None:
        raise ValueError("skia could not read the SVG")
    factor = 2 if max(width, height) >= 512 else max(2, round(1024 / max(width, height)))
    bw, bh = width * factor, height * factor
    surface = skia.Surface(bw, bh)
    canvas = surface.getCanvas()
    canvas.clear(skia.ColorTRANSPARENT)
    canvas.scale(bw / vw, bh / vh)
    dom.setContainerSize(skia.Size(vw, vh))
    dom.render(canvas)
    png = surface.makeImageSnapshot().encodeToData()
    image = Image.open(io.BytesIO(bytes(png))).convert("RGBA")
    return image.resize((width, height), Image.Resampling.LANCZOS)
