"""Shared drawing kit: canvas, palettes, easing, text blocks, shapes, icons, logo and a small perspective 3D."""
import json
import math
import os
import re
from contextlib import contextmanager
from functools import lru_cache
from pathlib import Path

import numpy as np
import skia

from .paths import FONTS as FONT_DIR
from .paths import ICONS
from .paths import LOGOS

ROOT = Path(__file__).resolve().parent
W, H, FPS = 1920, 1080, 60
SCALE = float(os.environ.get("FILM_SCALE", "2"))
PW, PH = int(round(W * SCALE)), int(round(H * SCALE))
LANG = "en"
TEXTS = json.loads((ROOT / "texts" / f"{LANG}.json").read_text(encoding="utf-8"))
COLUMN_X = 120


def rgb(h, a=1.0):
    h = h.lstrip("#")
    return skia.Color(int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), max(0, min(255, int(round(a * 255)))))


class Light:
    name = "light"
    bg = ("F7F8FB", "EAF2FF", "ECEAFB")
    raised, card, line = "EAF2FF", "FFFFFF", "E3E7F2"
    text, text2, text3 = "0B1258", "4F566B", "757A8A"
    accent, ink, deep, glow = "0A62F0", "0A55D6", "0B1258", "8FD8FF"
    ok, bad, warn = "0E8F5B", "D92D3F", "B26A00"
    wire = "C9D2E6"
    numeral = ("16B8FF", "0A62F0")


class Dark:
    name = "dark"
    bg = ("0C1452", "070A2E", "161158")
    raised, card, line = "121A5C", "0B1258", "2E3B86"
    text, text2, text3 = "FFFFFF", "C6D0F5", "8E97C9"
    accent, ink, deep, glow = "5FD3FF", "8FD8FF", "1D7BFF", "1E3FD0"
    ok, bad, warn = "3DDC97", "FF5C6C", "FFC15E"
    wire = "3A478A"
    numeral = ("8FD8FF", "1D7BFF")
    frame = ("5FD3FF", "1D7BFF")


def clamp(v, a=0.0, b=1.0):
    return a if v < a else b if v > b else v


def lerp(a, b, u):
    return a + (b - a) * u


def _bezier(x1, y1, x2, y2):
    xs = np.linspace(0, 1, 1024)
    bx = 3 * (1 - xs) ** 2 * xs * x1 + 3 * (1 - xs) * xs ** 2 * x2 + xs ** 3
    by = 3 * (1 - xs) ** 2 * xs * y1 + 3 * (1 - xs) * xs ** 2 * y2 + xs ** 3
    return lambda u: float(np.interp(clamp(u), bx, by))


EASE_IN = _bezier(0.22, 1, 0.36, 1)
EASE_OUT = _bezier(0.64, 0, 0.78, 0)
EASE_IO = _bezier(0.65, 0, 0.35, 1)
EASE_SOFT = _bezier(0.45, 0, 0.25, 1)


def appear(t, at, dur=0.75):
    return EASE_IN((t - at) / dur)


def vanish(t, at, dur=0.45):
    return 1 - EASE_OUT((t - at) / dur)


def window(t, a, b, fin=0.6, fout=0.45):
    if t < a or t > b + fout:
        return 0.0
    v = EASE_IN((t - a) / fin)
    if t > b:
        v *= 1 - EASE_OUT((t - b) / fout)
    return v


def ramp(t, a, b):
    return EASE_IO((t - a) / (b - a))


def soft(t, a, b):
    return EASE_SOFT((t - a) / (b - a))


def land(t, at, dur=0.8):
    """Arrival with a 1.5 % overshoot that settles."""
    u = (t - at) / dur
    if u <= 0:
        return 0.0
    base = EASE_IN(u)
    return base + 0.015 * math.sin(clamp((u - 0.45) / 0.55) * math.pi)


def keys(t, points):
    """Piecewise eased interpolation over [(time, value or tuple), ...]."""
    if t <= points[0][0]:
        return points[0][1]
    for (t0, v0), (t1, v1) in zip(points, points[1:]):
        if t <= t1:
            u = EASE_IO((t - t0) / (t1 - t0))
            if isinstance(v0, (tuple, list)):
                return tuple(lerp(a, b, u) for a, b in zip(v0, v1))
            return lerp(v0, v1, u)
    return points[-1][1]


@lru_cache(maxsize=None)
def typeface(name):
    return skia.Typeface.MakeFromFile(str(FONT_DIR / name))


@lru_cache(maxsize=None)
def manrope(weight):
    base = typeface("manrope.ttf")
    try:
        coord = skia.FontArguments.VariationPosition.Coordinate(0x77676874, float(weight))
        args = skia.FontArguments()
        args.setVariationDesignPosition(skia.FontArguments.VariationPosition(
            skia.FontArguments.VariationPosition.Coordinates([coord])))
        return base.makeClone(args)
    except Exception:
        return base


FONTS = {"regular": "InterDisplay-Regular.ttf", "light": "InterDisplay-Light.ttf", "medium": "InterDisplay-Medium.ttf",
         "semi": "InterDisplay-SemiBold.ttf", "text": "Inter-Regular.ttf", "label": "Inter-SemiBold.ttf",
         "bold": "InterDisplay-Bold.ttf", "body": "Inter-Medium.ttf"}


@lru_cache(maxsize=1024)
def font(kind, size):
    size = round(size * 4) / 4
    if kind.startswith("m") and kind[1:].isdigit():
        f = skia.Font(manrope(int(kind[1:])), size)
        if int(kind[1:]) >= 600 and manrope(int(kind[1:])) is typeface("manrope.ttf"):
            f.setEmbolden(True)
    else:
        f = skia.Font(typeface(FONTS[kind]), size)
    f.setSubpixel(True)
    f.setEdging(skia.Font.Edging.kAntiAlias)
    f.setHinting(skia.FontHinting.kNone)
    f.setLinearMetrics(True)
    return f


def paint(color="000000", a=1.0, stroke=0.0, blur=0.0, shader=None, cap=True):
    p = skia.Paint(AntiAlias=True, Color=rgb(color, a))
    p.setDither(True)
    if stroke:
        p.setStyle(skia.Paint.kStroke_Style)
        p.setStrokeWidth(stroke)
        if cap:
            p.setStrokeCap(skia.Paint.kRound_Cap)
            p.setStrokeJoin(skia.Paint.kRound_Join)
    if blur > 0:
        p.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur))
    if shader is not None:
        p.setShader(shader)
        p.setAlphaf(clamp(a))
    return p


def set_trim(p, start, stop):
    """A copy of `p` limited to [start, stop] of its path. Paints are cached and shared, so the original is
    never changed. Skia gives no effect for the whole path (also when a value just under 1 rounds to 1 in
    single precision), so that case returns the paint itself."""
    start, stop = clamp(start), clamp(stop)
    stop = max(stop, start + 0.0005)
    if start <= 1e-4 and stop >= 0.9995:
        return p
    effect = skia.TrimPathEffect.Make(float(start), float(min(stop, 1.0)))
    if effect is None:
        return p
    q = skia.Paint(p)
    q.setPathEffect(effect)
    return q


def trimmed(p, upto, start=0.0):
    return set_trim(p, start, upto)


def linear(p0, p1, colors, pos=None):
    return skia.GradientShader.MakeLinear([skia.Point(*p0), skia.Point(*p1)],
                                          [c if isinstance(c, int) else rgb(c) for c in colors], pos)


def radial(center, radius, colors, pos=None):
    return skia.GradientShader.MakeRadial(skia.Point(*center), max(radius, 0.1),
                                          [c if isinstance(c, int) else rgb(c) for c in colors], pos)


def rrect(c, x, y, w, h, r, p):
    c.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(x, y, w, h), r, r), p)


def glow(c, x, y, radius, color, a=1.0):
    """A soft dithered light; smooth falloff so it never shows rings."""
    if a <= 0.003 or radius <= 1:
        return
    stops = [0, 0.18, 0.4, 0.62, 0.82, 1]
    falloff = [1, 0.78, 0.45, 0.2, 0.06, 0]
    c.drawCircle(x, y, radius, paint(shader=radial((x, y), radius, [rgb(color, a * f) for f in falloff], stops)))


@contextmanager
def layer(c, alpha=1.0, blur=0.0, bounds=None):
    """Draw a group with one alpha and an optional blur."""
    if alpha >= 0.999 and blur <= 0.05:
        c.save()
        yield
        c.restore()
        return
    p = skia.Paint()
    p.setAlphaf(clamp(alpha))
    if blur > 0.05:
        p.setImageFilter(skia.ImageFilters.Blur(blur, blur))
    c.saveLayer(bounds, p)
    yield
    c.restore()


def card(c, x, y, w, h, r=28, theme=Light, a=1.0, shadow=1.0, fill=None, border=None, glass=False, lift=1.0):
    """A white (or dark glass) card with a soft two-layer shadow and an inner top highlight."""
    if a <= 0.003:
        return
    if theme is Light:
        if shadow:
            rrect(c, x + 6, y + 22 * lift, w - 12, h - 8, r, paint("0B1258", 0.09 * a * shadow, blur=26 * lift))
            rrect(c, x + 1, y + 3, w - 2, h - 1, r, paint("0B1258", 0.06 * a * shadow, blur=4))
        top, bottom = rgb("FFFFFF", (0.80 if glass else 1.0) * a), rgb("F4F7FD", (0.70 if glass else 1.0) * a)
        if fill:
            top = bottom = rgb(fill, a)
        rrect(c, x, y, w, h, r, paint(shader=linear((x, y), (x, y + h), [top, bottom])))
        rrect(c, x + 0.75, y + 0.75, w - 1.5, h - 1.5, r,
              paint(shader=linear((x, y), (x, y + h), [rgb(border or "E2E7F2", a), rgb(border or "D3DBEA", a)]), stroke=1.5))
        c.save()
        c.clipRRect(skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(x, y, w, h), r, r), True)
        c.drawLine(x + r, y + 1.6, x + w - r, y + 1.6, paint("FFFFFF", 0.9 * a, stroke=1.4))
        c.restore()
    else:
        if shadow:
            rrect(c, x + 6, y + 26 * lift, w - 12, h - 10, r, paint("02031A", 0.55 * a * shadow, blur=30 * lift))
        top, bottom = rgb("8FD8FF", 0.14 * a), rgb("8FD8FF", 0.05 * a)
        if fill:
            top = bottom = rgb(fill, a)
        rrect(c, x, y, w, h, r, paint(shader=linear((x, y), (x, y + h), [top, bottom])))
        rrect(c, x + 0.75, y + 0.75, w - 1.5, h - 1.5, r,
              paint(shader=linear((x, y), (x + w, y + h), [rgb(border or "8FD8FF", 0.6 * a), rgb(border or "1D7BFF", 0.16 * a)]),
                    stroke=1.5))
        c.save()
        c.clipRRect(skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(x, y, w, h), r, r), True)
        c.drawLine(x + r, y + 1.4, x + w - r, y + 1.4, paint("FFFFFF", 0.22 * a, stroke=1.2))
        c.restore()


def measure(s, kind, size, tracking=0.0):
    return font(kind, size).measureText(s) + tracking * size * max(0, len(s) - 1)


def text(c, s, x, y, kind="text", size=30, color="0B1258", a=1.0, align="l", tracking=0.0, shader=None, blur=0.0):
    """y is the baseline."""
    if a <= 0.003 or not s:
        return 0
    f = font(kind, size)
    width = measure(s, kind, size, tracking)
    if align == "c":
        x -= width / 2
    elif align == "r":
        x -= width
    p = paint(color, a, shader=shader, blur=blur)
    if tracking:
        for ch in s:
            c.drawString(ch, x, y, f, p)
            x += f.measureText(ch) + tracking * size
    else:
        c.drawString(s, x, y, f, p)
    return width


def fit(s, kind, size, width, minimum=0.66):
    """The largest size up to `size` at which `s` fits into `width` (never below minimum * size)."""
    w = measure(s, kind, size)
    return size if w <= width else max(size * minimum, size * width / w)


def wrap(s, kind, size, width):
    words, lines, line = s.split(" "), [], ""
    for word in words:
        trial = word if not line else f"{line} {word}"
        if measure(trial, kind, size) <= width or not line:
            line = trial
        else:
            lines.append(line)
            line = word
    if line:
        lines.append(line)
    return lines


def reveal(c, s, x, y, t, at, kind="semi", size=80, color="0B1258", out=None, align="l", tracking=0.0, gradient=None,
           stagger=0.06, dur=0.75):
    """Words rise out of blur one after another; a light sweep crosses a gradient line."""
    if t < at:
        return
    alpha_out = 1.0 if out is None or t < out else vanish(t, out)
    if alpha_out <= 0.003:
        return
    width = measure(s, kind, size, tracking)
    if align == "c":
        x -= width / 2
    elif align == "r":
        x -= width
    words = s.split(" ")
    space = font(kind, size).measureText(" ") + tracking * size
    shader = None
    if gradient:
        shader = linear((x, y - size), (x + width, y), [rgb(gradient[0]), rgb(gradient[1])])
    cx = x
    for i, word in enumerate(words):
        u = appear(t, at + i * stagger, dur)
        if u > 0:
            text(c, word, cx, y + (1 - u) * 12 * max(1, size / 60), kind, size, color, u * alpha_out, "l", tracking,
                 shader, blur=(1 - u) * 7)
        cx += measure(word, kind, size, tracking) + space + (tracking * size if tracking else 0)
    sweep = (t - at - 0.35) / 0.9
    if gradient and 0 < sweep < 1:
        sx = x - 120 + sweep * (width + 240)
        sh = linear((sx - 70, y), (sx + 70, y - 40), [rgb("FFFFFF", 0), rgb("FFFFFF", 0.85), rgb("FFFFFF", 0)])
        c.saveLayer()
        text(c, s, x, y, kind, size, color, alpha_out, "l", tracking, shader)
        p = skia.Paint(Shader=sh)
        p.setBlendMode(skia.BlendMode.kSrcATop)
        c.drawRect(skia.Rect.MakeXYWH(x - 20, y - size * 1.2, width + 40, size * 1.6), p)
        c.restore()


def rise(c, s, x, y, t, at, kind="semi", size=60, color="0B1258", out=None, align="l", dur=0.9, shader=None,
         lift=None, out_dur=0.5, tracking=0.0):
    """A line slides up from behind an invisible edge, the way titles enter in product films."""
    if t < at or not s:
        return 0.0
    u = EASE_IN((t - at) / dur)
    gone = 0.0 if out is None or t < out else EASE_OUT((t - out) / out_dur)
    if gone >= 0.999:
        return 0.0
    width = measure(s, kind, size, tracking)
    if align == "c":
        x -= width / 2
    elif align == "r":
        x -= width
    lift = size * 0.95 if lift is None else lift
    c.save()
    c.clipRect(skia.Rect.MakeLTRB(x - 40, y - size * 1.25 - gone * size * 0.6, x + width + 40, y + size * 0.42))
    text(c, s, x, y + (1 - u) * lift - gone * size * 0.6, kind, size, color, clamp(u * 1.3) * (1 - gone), "l",
         tracking=tracking, shader=shader, blur=(1 - u) * 3)
    c.restore()
    return width


def paragraph(c, s, x, y, t, at, width, kind="text", size=34, color="4F566B", leading=1.32, out=None, stagger=0.09,
              max_lines=4):
    """A wrapped paragraph whose lines rise one after another. Returns the y below the last line."""
    lines = wrap(s, kind, size, width)[:max_lines]
    for i, line in enumerate(lines):
        rise(c, line, x, y + i * size * leading, t, at + i * stagger, kind, size, color, out=out, dur=0.8,
             out_dur=0.34)
    return y + len(lines) * size * leading


def numeral(c, x, y, value, prev, t, at, theme, size=170, out=None):
    """A large step number that rolls like an odometer from the previous value."""
    shader = linear((x, y - size * 0.8), (x + size * 0.7, y), [rgb(theme.numeral[0]), rgb(theme.numeral[1])])
    u = EASE_IN((t - at) / 0.8)
    gone = 0.0 if out is None or t < out else EASE_OUT((t - out) / 0.5)
    c.save()
    c.clipRect(skia.Rect.MakeLTRB(x - 30, y - size * 0.98, x + size * 1.4, y + size * 0.12))
    if prev is not None and u < 1:
        text(c, prev, x, y - u * size * 0.9, "light", size, theme.accent, (1 - u) * (1 - gone), shader=shader, blur=u * 4)
    if t >= at:
        text(c, value, x, y + (1 - u) * size * 0.9 - gone * size * 0.5, "light", size, theme.accent,
             clamp(u * 1.2) * (1 - gone), shader=shader, blur=(1 - u) * 4)
    c.restore()


def steps_block(c, t, steps, starts, end, theme, x=COLUMN_X, y=470, width=600, title_size=54, body_size=34,
                number=True, numeral_size=170):
    """The side text of a scene: a big rolling number, a title and a short paragraph per step."""
    current = sum(1 for s in starts if t >= s) - 1
    if current < 0:
        return
    for i in (current - 1, current):
        if i < 0:
            continue
        at = starts[i]
        out = starts[i + 1] - 0.05 if i + 1 < len(starts) else end
        if t > out + 0.6:
            continue
        title, body = steps[i]
        ty = y
        if number:
            if i == current:
                numeral(c, x - 6, y, str(i + 1), str(i) if i > 0 else None, t, at, theme, numeral_size,
                        out=end if i + 1 >= len(starts) else None)
            ty = y + title_size * 1.45
        lines = wrap(title, "semi", title_size, width)
        delay = 0.42 if i > 0 else 0.12
        for k, line in enumerate(lines):
            rise(c, line, x, ty + k * title_size * 1.1, t, at + delay + k * 0.08, "semi", title_size, theme.text,
                 out=out, out_dur=0.34)
        by = ty + (len(lines) - 1) * title_size * 1.1 + body_size * 1.7
        if body:
            paragraph(c, body[0].upper() + body[1:], x, by, t, at + delay + 0.2, width, "text", body_size,
                      theme.text2, out=out)


def header(c, t, kicker, title, at, theme, out=None, x=COLUMN_X, y=118, size=50):
    if kicker:
        rise(c, kicker, x, y, t, at, "label", 22, theme.ink, out=out, dur=0.7, tracking=0.16)
    rise(c, title, x - 2, y + 66, t, at + 0.15, "semi", size, theme.text, out=out)


_NUM = re.compile(r"[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?")


def svg_path(d):
    path = skia.Path()
    tokens = re.findall(r"[MmLlHhVvCcSsQqTtAaZz]|" + _NUM.pattern, d)
    i, cmd = 0, "M"
    cx = cy = sx = sy = 0.0
    last_c2 = None

    def num():
        nonlocal i
        tok = tokens[i]
        i += 1
        return float(tok)

    def flag():
        nonlocal i
        tok = tokens[i]
        if len(tok) > 1 and tok[0] in "01":
            tokens[i] = tok[1:]
            return int(tok[0])
        i += 1
        return int(float(tok))

    while i < len(tokens):
        if tokens[i].isalpha():
            cmd = tokens[i]
            i += 1
            if cmd in "Zz":
                path.close()
                cx, cy = sx, sy
                continue
        rel = cmd.islower()
        ox, oy = (cx, cy) if rel else (0.0, 0.0)
        k = cmd.upper()
        c2 = None
        if k == "M":
            cx, cy = ox + num(), oy + num()
            sx, sy = cx, cy
            path.moveTo(cx, cy)
            cmd = "l" if rel else "L"
        elif k == "L":
            cx, cy = ox + num(), oy + num()
            path.lineTo(cx, cy)
        elif k == "H":
            cx = (cx if rel else 0) + num()
            path.lineTo(cx, cy)
        elif k == "V":
            cy = (cy if rel else 0) + num()
            path.lineTo(cx, cy)
        elif k in "CS":
            if k == "C":
                x1, y1 = ox + num(), oy + num()
            else:
                x1, y1 = (2 * cx - last_c2[0], 2 * cy - last_c2[1]) if last_c2 else (cx, cy)
            x2, y2 = ox + num(), oy + num()
            cx, cy = ox + num(), oy + num()
            path.cubicTo(x1, y1, x2, y2, cx, cy)
            c2 = (x2, y2)
        elif k in "QT":
            if k == "Q":
                x1, y1 = ox + num(), oy + num()
            else:
                x1, y1 = cx, cy
            cx, cy = ox + num(), oy + num()
            path.quadTo(x1, y1, cx, cy)
        elif k == "A":
            rx, ry, rot = num(), num(), num()
            large, sweep = flag(), flag()
            nx, ny = ox + num(), oy + num()
            path.arcTo(rx, ry, rot, skia.Path.ArcSize.kLarge_ArcSize if large else skia.Path.ArcSize.kSmall_ArcSize,
                       skia.PathDirection.kCW if sweep else skia.PathDirection.kCCW, nx, ny)
            cx, cy = nx, ny
        last_c2 = c2
    return path


@lru_cache(maxsize=None)
def icon_paths(name):
    src = (ICONS / f"{name}.svg").read_text(encoding="utf-8")
    paths = []
    for tag, attrs in re.findall(r"<(path|circle|rect|line|polyline|polygon|ellipse)\b([^>]*)/?>", src):
        a = dict(re.findall(r'([\w-]+)="([^"]*)"', attrs))
        p = skia.Path()
        if tag == "path":
            p = svg_path(a["d"])
        elif tag == "circle":
            p.addCircle(float(a["cx"]), float(a["cy"]), float(a["r"]))
        elif tag == "ellipse":
            p.addOval(skia.Rect.MakeLTRB(float(a["cx"]) - float(a["rx"]), float(a["cy"]) - float(a["ry"]),
                                         float(a["cx"]) + float(a["rx"]), float(a["cy"]) + float(a["ry"])))
        elif tag == "rect":
            r = float(a.get("rx", 0))
            p.addRoundRect(skia.Rect.MakeXYWH(float(a.get("x", 0)), float(a.get("y", 0)), float(a["width"]),
                                              float(a["height"])), r, r)
        elif tag == "line":
            p.moveTo(float(a["x1"]), float(a["y1"]))
            p.lineTo(float(a["x2"]), float(a["y2"]))
        else:
            pts = [float(v) for v in _NUM.findall(a["points"])]
            p.moveTo(pts[0], pts[1])
            for j in range(2, len(pts), 2):
                p.lineTo(pts[j], pts[j + 1])
            if tag == "polygon":
                p.close()
        paths.append(p)
    return tuple(paths)


def icon(c, name, x, y, size, color, a=1.0, width=1.8, trim=1.0, shader=None):
    """Centred at (x, y)."""
    if a <= 0.003 or trim <= 0:
        return
    c.save()
    c.translate(x - size / 2, y - size / 2)
    c.scale(size / 24, size / 24)
    p = paint(color, a, stroke=width, shader=shader)
    if trim < 1:
        p = set_trim(p, 0.0, trim)
    for path in icon_paths(name):
        c.drawPath(path, p)
    c.restore()


def badge(c, name, x, y, d, theme=Light, a=1.0, color=None, filled=False):
    """A round icon badge with a soft gradient; filled badges are the active state."""
    if a <= 0.003:
        return
    if filled:
        c.drawCircle(x, y + d * 0.08, d / 2, paint(color or theme.accent, 0.25 * a, blur=d * 0.18))
        c.drawCircle(x, y, d / 2, paint(shader=linear((x - d / 2, y - d / 2), (x + d / 2, y + d / 2),
                                                      ["1D7BFF" if theme is Light else "8FD8FF", color or theme.accent]),
                                        a=a))
        icon(c, name, x, y, d * 0.5, "FFFFFF" if theme is Light else "0C1452", a, 2.0)
        return
    if theme is Light:
        c.drawCircle(x, y, d / 2, paint(shader=linear((x, y - d / 2), (x, y + d / 2), ["EEF5FD", "DCEAFA"]), a=a))
        c.drawCircle(x, y, d / 2 - 0.75, paint("C9DCF3", a, stroke=1.5))
    else:
        c.drawCircle(x, y, d / 2, paint("8FD8FF", 0.12 * a))
        c.drawCircle(x, y, d / 2 - 0.75, paint("8FD8FF", 0.35 * a, stroke=1.5))
    icon(c, name, x, y, d * 0.5, color or theme.accent, a, 2.0)


def check_mark(c, x, y, size, color, a=1.0, progress=1.0, width=None):
    p = skia.Path()
    p.moveTo(x - size * 0.45, y + size * 0.02)
    p.lineTo(x - size * 0.12, y + size * 0.34)
    p.lineTo(x + size * 0.48, y - size * 0.34)
    pt = paint(color, a, stroke=width or max(2.0, size * 0.14))
    if progress < 1:
        pt = set_trim(pt, 0.0, max(0.001, progress))
    c.drawPath(p, pt)


def tick(c, x, y, r, color, t, at, a=1.0):
    """A filled circle with a check mark drawing itself."""
    u = land(t, at, 0.5)
    if u <= 0 or a <= 0.003:
        return
    c.drawCircle(x, y + r * 0.12, r * u, paint(color, 0.25 * a, blur=r * 0.3))
    c.drawCircle(x, y, r * u, paint(color, a))
    check_mark(c, x, y, r * 1.15 * u, "FFFFFF", a, appear(t, at + 0.1, 0.4), max(2.2, r * 0.22))


def status(c, x, y, label, color, t, at, a=1.0, size=24, out=None):
    """A check badge with a short label, used for confirmations next to a node."""
    v = window(t, at, out if out is not None else 1e9, 0.45, 0.45) * a
    if v <= 0.003:
        return
    tick(c, x + size * 0.55, y - size * 0.33, size * 0.55, color, t, at, v)
    text(c, label, x + size * 1.45, y, "label", size, color, v)


@lru_cache(maxsize=None)
def image(name):
    return skia.Image.open(str(LOGOS / name))


SAMPLING = skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kLinear)


def draw_image(c, img, x, y, w, h, a=1.0, blur=0.0):
    if a <= 0.003:
        return
    p = skia.Paint(AntiAlias=True)
    p.setAlphaf(clamp(a))
    if blur > 0.3:
        p.setImageFilter(skia.ImageFilters.Blur(blur, blur))
    c.drawImageRect(img, skia.Rect.MakeXYWH(x, y, w, h), SAMPLING, p)


def logo(c, x, y, width, white=False, a=1.0, align="c", blur=0.0):
    """The Celeste logo with the word: colour on light backgrounds, the on-dark version on dark ones."""
    variant = "on-dark" if white else "color"
    img = image(f"logo/celeste-logo-horizontal-{variant}-512.png").withDefaultMipmaps()
    h = width * img.height() / img.width()
    if align == "c":
        x -= width / 2
    draw_image(c, img, x, y - h / 2, width, h, a, blur)


_BG_CACHE = {}


def background(c, theme, t, focus=(1500, 150), strength=1.0):
    """The theme's backdrop with a slowly breathing corner light and a very faint dot grid."""
    key = theme.name
    if key not in _BG_CACHE:
        surface = skia.Surface(PW, PH)
        k = surface.getCanvas()
        k.scale(SCALE, SCALE)
        k.drawPaint(paint(shader=linear((0, 0), (W, H), list(theme.bg), [0, 0.55 if theme is Light else 0.5, 1])))
        dot = paint("0B1258" if theme is Light else "8FD8FF", 0.045 if theme is Light else 0.06)
        for gy in range(24, H, 40):
            for gx in range(24, W, 40):
                k.drawCircle(gx, gy, 1.0, dot)
        if theme is Dark:
            k.drawPaint(paint(shader=radial((W / 2, H / 2), 1250, [rgb("000010", 0), rgb("000010", 0), rgb("000010", 0.32)],
                                            [0, 0.55, 1])))
        _BG_CACHE[key] = surface.makeImageSnapshot()
    c.drawImageRect(_BG_CACHE[key], skia.Rect.MakeWH(W, H), SAMPLING)
    breathe = 0.5 + 0.5 * math.sin(t * 2 * math.pi / 9)
    if theme is Light:
        glow(c, focus[0], focus[1], 950, "8FD8FF", (0.30 + 0.05 * breathe) * strength)
        glow(c, 100, H, 760, "CFC6F2", 0.24 * strength)
    else:
        glow(c, focus[0], focus[1], 940, "0A62F0", (0.26 + 0.04 * breathe) * strength)
        glow(c, 120, H, 800, "4A3AC8", 0.16 * strength)


class Camera:
    """Pinhole camera looking along +z. World units are screen pixels at depth zero."""

    def __init__(self, x=W / 2, y=H / 2, zoom=1.0, yaw=0.0, pitch=0.0, focal=2600.0):
        self.x, self.y, self.zoom, self.focal = x, y, zoom, focal
        self.cy, self.sy = math.cos(math.radians(yaw)), math.sin(math.radians(yaw))
        self.cp, self.sp = math.cos(math.radians(pitch)), math.sin(math.radians(pitch))

    def project(self, X, Y, Z=0.0):
        dx, dy, dz = X - self.x, Y - self.y, Z
        dx, dz = dx * self.cy + dz * self.sy, -dx * self.sy + dz * self.cy
        dy, dz = dy * self.cp - dz * self.sp, dy * self.sp + dz * self.cp
        depth = self.focal / self.zoom + dz
        k = self.focal / max(depth, 1.0)
        return W / 2 + dx * k, H / 2 + dy * k


def quad_matrix(w, h, corners):
    m = skia.Matrix()
    m.setPolyToPoly([skia.Point(0, 0), skia.Point(w, 0), skia.Point(w, h), skia.Point(0, h)],
                    [skia.Point(*p) for p in corners])
    return m


def smile_points(smile, cx, cy, k):
    """The mouth curve of the Celeste head (SVG units around 108,160)."""
    left = (94 - 3 * smile, 160 - 6 * smile)
    right = (122 + 3 * smile, 160 - 6 * smile)
    mid = (108, 158 + 16 * smile)
    return [(cx + (x - 108) * k, cy + (y - 160) * k) for x, y in (left, mid, right)]


def fact_plate(c, s, x, y, t, at, out, theme, glyph="badge-check", size=28.0):
    """A measured fact in a rounded plate that rises in and stays until `out`."""
    u = land(t, at, 0.8)
    a = clamp(u) * window(t, at, out, 0.8, 0.45)
    if a <= 0.003:
        return
    k = size / 28
    h = 72 * k
    w = measure(s, "body", size) + 110 * k
    y += (1 - min(u, 1.0)) * 24
    card(c, x, y, w, h, h / 2, theme, a, shadow=0.6, border=theme.ok)
    icon(c, glyph, x + 44 * k, y + h / 2, 30 * k, theme.ok, a, 2.2)
    text(c, s, x + 80 * k, y + h / 2 + 10 * k, "body", size, theme.text, a)


def flow(c, a, b, t, at, dur, color, alpha=1.0, width=3.0, arrow=True):
    """A connector from point `a` to point `b` that a glowing packet travels along between `at` and
    `at + dur`: the line lights up behind it, a short trail follows it and an arrowhead shows the
    direction. Returns the progress 0..1, so the target can light up on arrival."""
    if alpha <= 0.003:
        return 0.0
    ax, ay = a
    bx, by = b
    c.drawLine(ax, ay, bx, by, paint(color, 0.28 * alpha, stroke=width))
    u = EASE_IO(clamp((t - at) / dur)) if dur > 0 else 1.0
    if u > 0:
        hx, hy = ax + (bx - ax) * u, ay + (by - ay) * u
        c.drawLine(ax, ay, hx, hy, paint(color, 0.9 * alpha, stroke=width))
        if u < 1:
            tail = max(0.0, u - 0.22)
            tx, ty = ax + (bx - ax) * tail, ay + (by - ay) * tail
            c.drawLine(tx, ty, hx, hy, paint(shader=linear((tx, ty), (hx, hy), [rgb("FFFFFF", 0), rgb("FFFFFF", 0.9 * alpha)]),
                                             stroke=width + 3))
            glow(c, hx, hy, 34, color, 0.9 * alpha)
            c.drawCircle(hx, hy, width + 4, paint("FFFFFF", alpha))
    if arrow:
        ang = math.atan2(by - ay, bx - ax)
        size = 9 + width
        tip = (bx, by)
        left = (bx - size * math.cos(ang - 0.5), by - size * math.sin(ang - 0.5))
        right = (bx - size * math.cos(ang + 0.5), by - size * math.sin(ang + 0.5))
        head = skia.Path()
        head.moveTo(*left)
        head.lineTo(*tip)
        head.lineTo(*right)
        c.drawPath(head, paint(color, (0.35 + 0.6 * (u >= 1)) * alpha, stroke=width))
    return u


def arrival(t, at, dur=0.6):
    """A short pulse 0..1..0 after a packet arrives, for the target's ring."""
    u = (t - at) / dur
    return 0.0 if u < 0 or u > 1 else math.sin(math.pi * u)
