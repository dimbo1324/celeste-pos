"""Place the rendered 3D terminal in a frame and map a live app screen onto it."""
import json
from functools import lru_cache

import skia

from .base import SAMPLING, clamp, glow, linear, paint, quad_matrix, rgb
from .paths import WORK

FOLDER = WORK / "terminal"


@lru_cache(maxsize=1)
def info():
    return json.loads((FOLDER / "info.json").read_text())


@lru_cache(maxsize=1)
def body_height():
    """The terminal's height in the rendered frames, measured by the Blender turntable (or, while the
    turntable is still running, from the opaque part of its first frame)."""
    measured = info().get("body_height_px")
    if measured:
        return measured
    img = skia.Image.open(str(FOLDER / "dark" / "y000.png"))
    alpha = img.toarray()[..., 3]
    rows = (alpha > 128).any(axis=1).nonzero()[0]
    return float(rows[-1] - rows[0])


@lru_cache(maxsize=16)
def _frame(look, i):
    """One set of frames, lit in the Celeste studio, serves both themes. While the turntable is still
    rendering, a missing angle is replaced by the nearest one already done."""
    path = FOLDER / "dark" / f"y{i:03d}.png"
    if not path.exists():
        done = sorted(int(f.stem[1:]) for f in (FOLDER / "dark").glob("y*.png"))
        path = FOLDER / "dark" / f"y{min(done, key=lambda k: abs(k - i)):03d}.png"
    return skia.Image.open(str(path)).makeRasterImage().withDefaultMipmaps()


def _at(yaw):
    data = info()
    yaws = data["yaws"]
    pos = clamp((yaw - yaws[0]) / (yaws[1] - yaws[0]), 0, len(yaws) - 1.001)
    i = int(pos)
    u = pos - i
    a, b = data["frames"][i], data["frames"][i + 1]
    mix = lambda p, q: (p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u)
    return i, u, _ordered([mix(p, q) for p, q in zip(a["screen"], b["screen"])]), mix(a["lens"], b["lens"])


def _ordered(quad):
    """Top-left, top-right, bottom-right, bottom-left by where the corners are in the picture."""
    top = sorted(sorted(quad, key=lambda p: p[1])[:2], key=lambda p: p[0])
    bottom = sorted(sorted(quad, key=lambda p: p[1])[2:], key=lambda p: p[0])
    return [top[0], top[1], bottom[1], bottom[0]]


def place(cx, cy, height, yaw):
    """Return (scale, left, top) of the render canvas for a terminal of `height` px centred at (cx, cy)."""
    data = info()
    k = height / body_height()
    return k, cx - data["width"] * k / 2, cy - data["height"] * k / 2


def points(cx, cy, height, yaw):
    k, left, top = place(cx, cy, height, yaw)
    _, _, screen, lens = _at(yaw)
    to = lambda p: (left + p[0] * k, top + p[1] * k)
    return [to(p) for p in screen], to(lens)


def terminal(c, cx, cy, height, yaw, screen=None, look="light", a=1.0, power=1.0, halo=0.0, shadow=True, reflect=0.0):
    if a <= 0.003:
        return
    data = info()
    k, left, top = place(cx, cy, height, yaw)
    i, u, quad, _ = _at(yaw)
    w, h = data["width"] * k, data["height"] * k
    bottom = cy + height / 2
    if shadow:
        col = "0B1258" if look == "light" else "000008"
        c.drawOval(skia.Rect.MakeXYWH(cx - height * 0.24, bottom - height * 0.012, height * 0.48, height * 0.055),
                   paint(col, (0.22 if look == "light" else 0.55) * a, blur=height * 0.022))
    if halo > 0:
        glow(c, cx, cy, height * 0.62, "8FD8FF" if look == "light" else "0A62F0", halo * a)
    layer = a < 0.999
    if layer:
        c.saveLayerAlpha(None, int(255 * a))
    dst = skia.Rect.MakeXYWH(left, top, w, h)
    if reflect > 0:
        c.save()
        c.translate(0, 2 * bottom - 2)
        c.scale(1, -1)
        p = skia.Paint(AntiAlias=True)
        p.setAlphaf(reflect)
        c.drawImageRect(_frame(look, i), dst, SAMPLING, p)
        c.restore()
    c.drawImageRect(_frame(look, i), dst, SAMPLING, skia.Paint(AntiAlias=True))
    if u > 0.02:
        p = skia.Paint(AntiAlias=True)
        p.setAlphaf(u)
        c.drawImageRect(_frame(look, i + 1), dst, SAMPLING, p)
    if screen is not None and power > 0.003:
        q = [(left + x * k, top + y * k) for x, y in quad]
        c.save()
        c.concat(quad_matrix(720, 1280, q))
        clip = skia.RRect.MakeRectXY(skia.Rect.MakeWH(720, 1280), 34, 34)
        c.clipRRect(clip, True)
        p = skia.Paint(AntiAlias=True)
        p.setAlphaf(power)
        c.drawImageRect(screen, skia.Rect.MakeWH(720, 1280), SAMPLING, p)
        sheen = linear((0, 0), (720, 620), [rgb("FFFFFF", 0.11), rgb("FFFFFF", 0.02), rgb("FFFFFF", 0)], [0, 0.45, 0.62])
        c.drawRect(skia.Rect.MakeWH(720, 1280), paint(shader=sheen))
        c.restore()
    if layer:
        c.restore()


def podium(c, cx, top, width, a=1.0, dark=False):
    """A shallow white ceramic disc the terminal stands on."""
    if a <= 0.003:
        return
    h = width * 0.15
    side = width * 0.07
    c.drawOval(skia.Rect.MakeXYWH(cx - width * 0.56, top - h / 2 + side + 14, width * 1.12, h * 1.15),
               paint("0B1258" if not dark else "000010", 0.14 * a, blur=26))
    body = skia.Path()
    body.addOval(skia.Rect.MakeXYWH(cx - width / 2, top - h / 2 + side, width, h))
    body.addRect(skia.Rect.MakeXYWH(cx - width / 2, top, width, side))
    cols = ["DDE3F0", "F4F6FB", "D3DAEB"] if not dark else ["121A5C", "22307A", "10164A"]
    c.drawPath(body, paint(shader=linear((cx - width / 2, 0), (cx + width / 2, 0), cols), a=a))
    c.drawOval(skia.Rect.MakeXYWH(cx - width / 2, top - h / 2, width, h),
               paint(shader=linear((cx, top - h / 2), (cx, top + h / 2),
                                   ["FFFFFF", "F0F3FA"] if not dark else ["2A3A8C", "1B2466"]), a=a))
