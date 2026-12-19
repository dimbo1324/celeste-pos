"""Celeste README banner: a looped full-width GIF (assets/celeste-banner-*.gif).

The camera's viewfinder sweeps the banner, the capybara peeks up where the scan line passed, the four
corner brackets close in from the banner's corners and become the emblem's own frame, the white tile
grows behind it (the very icon of the README), the capybara blinks, "Pay with a smile" appears in
light, and everything returns to the viewfinder.

python make_banner.py <dark|light> <out.gif> [sheet.png]

Needs Python 3.14 with skia-python 144.1, numpy 2.5.5 and pillow 13.0.0 (the versions of
studio/requirements.txt) and ffmpeg on PATH; reads the emblem geometry and the Inter fonts
from brand/ of the repository (paths.py).
"""
import json
import math
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
import skia

from .paths import EMBLEM
from .paths import FONTS

GEO = json.loads((EMBLEM / "geometry.json").read_text(encoding="utf-8"))

W, H, FPS = 1280, 400, 25
DURATION = 7.2
FRAMES = round(DURATION * FPS)

FRAME = (152.0, 162.0, 1103.0, 1073.0)
CENTER = (627.5, 617.5)
BODY_TOP = [(140, 878), (250, 802), (400, 754), (530, 752), (655, 780), (760, 840), (836, 918),
            (884, 1000), (906, 1078)]
BODY_BOTTOM = 1080.0
BRACKET_WIDTH, BRACKET_RADIUS, BRACKET_ARM = 54.0, 56.0, 166.0
EYE = (595.0, 455.0)
K = 0.5522847498
TILE = 330.0
SCALE = TILE / 1024 * 0.72
INSET = 30.0
GAP = 56.0

ORDER = ("front_ear", "head", "head_glow", "ear", "ear_inner", "eye", "eye_light", "nose", "body")

THEMES = {
    "dark": {
        "backdrop": ("#0B1B4D", "#0A0B29", "#1E1460"),
        "haze": ("#4F95E6", 0.16),
        "grain": 1.4,
        "emblem": ("dark", "main"),
        "idle": ("#A2D3F8", 0.42),
        "scan": "#A2D3F8",
        "overline": "#A2D3F8",
        "lit": "#FFFFFF",
        "unlit": "#A2D3F8",
        "glow": ("#FFFFFF", 0.55),
        "smile": ("#A2D3F8", "#4F95E6"),
    },
    "light": {
        "backdrop": ("#F7F8FB", "#EAF2FB", "#ECE9F8"),
        "haze": ("#A2D3F8", 0.30),
        "grain": 0.9,
        "emblem": ("main", "main"),
        "idle": ("#0073BA", 0.30),
        "scan": "#0073BA",
        "overline": "#0073BA",
        "lit": "#1B1464",
        "unlit": "#0073BA",
        "glow": ("#A2D3F8", 0.70),
        "smile": ("#0073BA", "#1B1464"),
    },
}

SCAN_START, SCAN_LENGTH = 0.30, 1.05
LOCK_START, LOCK_LENGTH = 1.02, 0.82
TILE_START, TILE_LENGTH = 1.72, 0.62
OVER_START, WORDS_START, WORD_STEP = 2.24, 2.34, 0.06
SWEEP_START, SWEEP_LENGTH = 2.42, 0.62
SMILE_START, SMILE_LENGTH = 3.04, 0.62
BLINK_START, BLINK_LENGTH = 4.10, 0.22
TEXT_END, TILE_END = 5.60, 5.72
RELEASE_START, RELEASE_LENGTH = 5.98, 0.72
DUCK_START, DUCK_LENGTH = 6.10, 0.46


def rgb(hex_color):
    h = hex_color.lstrip("#")
    return int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)


def argb(hex_color, alpha=1.0):
    r, g, b = rgb(hex_color)
    return skia.ColorSetARGB(max(0, min(255, round(alpha * 255))), r, g, b)


def mix(a, b, k):
    ra, rb = rgb(a), rgb(b)
    return "#" + "".join(f"{round(x + (y - x) * k):02X}" for x, y in zip(ra, rb))


def parse(d):
    path = skia.Path()
    tokens = re.findall(r"[MLCQZ]|-?\d+(?:\.\d+)?", d)
    i, cmd = 0, None
    while i < len(tokens):
        t = tokens[i]
        if t in "MLCQZ":
            cmd = t
            i += 1
            if cmd == "Z":
                path.close()
            continue
        n = {"M": 2, "L": 2, "C": 6, "Q": 4}[cmd]
        v = [float(x) for x in tokens[i:i + n]]
        i += n
        if cmd == "M":
            path.moveTo(*v)
            cmd = "L"
        elif cmd == "L":
            path.lineTo(*v)
        elif cmd == "C":
            path.cubicTo(*v)
        else:
            path.quadTo(*v)
    return path


def smooth_open(points, tension=0.5):
    """The emblem's Catmull-Rom curve (studio/emblem/emblem/celeste/art.py), open form."""
    n = len(points)
    out = [f"M {points[0][0]:.1f} {points[0][1]:.1f}"]
    for i in range(n - 1):
        p0 = points[i - 1] if i > 0 else points[0]
        p1, p2 = points[i], points[i + 1]
        p3 = points[i + 2] if i + 2 < n else points[-1]
        k = tension / 3
        c1 = (p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k)
        c2 = (p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k)
        out.append(f"C {c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {p2[0]:.1f} {p2[1]:.1f}")
    return " ".join(out)


def bezier(x1, y1, x2, y2):
    def ease(x):
        if x <= 0:
            return 0.0
        if x >= 1:
            return 1.0
        lo, hi = 0.0, 1.0
        for _ in range(48):
            t = (lo + hi) / 2
            bx = 3 * (1 - t) ** 2 * t * x1 + 3 * (1 - t) * t ** 2 * x2 + t ** 3
            if bx < x:
                lo = t
            else:
                hi = t
        t = (lo + hi) / 2
        return 3 * (1 - t) ** 2 * t * y1 + 3 * (1 - t) * t ** 2 * y2 + t ** 3

    return ease


ENTER = bezier(0.22, 1, 0.36, 1)
LEAVE = bezier(0.64, 0, 0.78, 0)
GLIDE = bezier(0.65, 0, 0.35, 1)


def phase(t, start, length):
    return min(1.0, max(0.0, (t - start) / length))


def smoothstep(a, b, x):
    u = min(1.0, max(0.0, (x - a) / (b - a)))
    return u * u * (3 - 2 * u)


def landing(t, start, length, over=0.015, settle=0.4):
    """The house entry curve plus a 1.5 % overshoot that dies out within `settle` seconds."""
    p = ENTER(phase(t, start, length))
    u = phase(t, start + length * 0.45, settle + length * 0.55)
    bump = math.sin(math.pi * u) * (1 - u) ** 2 / 0.3997 if 0 < u < 1 else 0.0
    return p + over * bump


def to_px(x, y, cx, cy):
    return cx + (x - CENTER[0]) * SCALE, cy + (y - CENTER[1]) * SCALE


def spec_mix(a, b, k):
    if k <= 0 or a == b:
        return a
    if k >= 1:
        return b
    if isinstance(a, str):
        return mix(a, b, k)
    stops = []
    for sa, sb in zip(a["stops"], b["stops"]):
        oa = sa[2] if len(sa) > 2 else 1.0
        ob = sb[2] if len(sb) > 2 else 1.0
        stops.append([sa[0], mix(sa[1], sb[1], k), oa + (ob - oa) * k])
    return {"kind": a["kind"], "geometry": a["geometry"], "stops": stops}


class Emblem:
    def __init__(self, themes):
        parts = GEO["parts"]
        self.paths = {name: parse(d) for name, d in parts.items()}
        for name in GEO["even_odd"]:
            self.paths[name].setFillType(skia.PathFillType.kEvenOdd)
        self.paths["head_glow"] = self.paths["head"]
        top = smooth_open(BODY_TOP)
        self.whole = parse(f"{top} L {BODY_TOP[-1][0]} {BODY_BOTTOM} L 150 {BODY_BOTTOM} L 140 880 Z")
        self.palettes = [GEO["colors"][name] for name in themes]

    def spec(self, name, k):
        return spec_mix(self.palettes[0][name], self.palettes[1][name], k)

    def paint(self, name, alpha, k):
        spec = self.spec(name, k)
        paint = skia.Paint(AntiAlias=True)
        if isinstance(spec, str):
            paint.setColor(argb(spec, alpha))
            return paint
        colors = [argb(s[1], (s[2] if len(s) > 2 else 1.0) * alpha) for s in spec["stops"]]
        positions = [float(s[0]) for s in spec["stops"]]
        g = spec["geometry"]
        if spec["kind"] == "linear":
            shader = skia.GradientShader.MakeLinear(
                [skia.Point(g[0], g[1]), skia.Point(g[2], g[3])], colors, positions)
        else:
            shader = skia.GradientShader.MakeRadial(skia.Point(g[0], g[1]), g[2], colors, positions)
        paint.setShader(shader)
        return paint

    def body(self, cuts):
        """The body cut around the bottom brackets where they stand now: the emblem keeps a 14-unit
        gap around them (a stroke of 54 + 2 x 14), so at rest this is the emblem's own body."""
        cutter = None
        pen = skia.Paint(Style=skia.Paint.kStroke_Style, StrokeWidth=BRACKET_WIDTH + 28,
                         StrokeCap=skia.Paint.kRound_Cap, StrokeJoin=skia.Paint.kRound_Join)
        for kind, corner in cuts:
            outline = skia.Path()
            pen.getFillPath(bracket(corner, kind, BRACKET_RADIUS, BRACKET_ARM), outline)
            cutter = outline if cutter is None else skia.Op(cutter, outline, skia.PathOp.kUnion_PathOp)
        if cutter is None:
            return self.whole
        return skia.Op(self.whole, cutter, skia.PathOp.kDifference_PathOp) or self.whole

    def draw(self, canvas, cx, cy, lift, blink, k, cuts):
        """The capybara without its frame, `lift` reference units below its place and clipped at the
        bottom of its body; `blink` closes the eye (1 open), `k` turns the dark palette into the
        tile's, `cuts` are the bottom brackets in the capybara's own reference units."""
        canvas.save()
        _, clip_y = to_px(0, BODY_BOTTOM, cx, cy)
        canvas.clipRect(skia.Rect(0, 0, W, clip_y))
        canvas.translate(cx - CENTER[0] * SCALE, cy - CENTER[1] * SCALE + lift * SCALE)
        canvas.scale(SCALE, SCALE)
        for name in ORDER:
            if name in ("eye", "eye_light"):
                if name == "eye_light" and blink < 0.6:
                    continue
                canvas.save()
                canvas.translate(EYE[0], EYE[1])
                canvas.scale(1.0, max(0.08, blink))
                canvas.translate(-EYE[0], -EYE[1])
                canvas.drawPath(self.paths[name], self.paint(name, 1.0, k))
                canvas.restore()
                continue
            if name == "body":
                canvas.drawPath(self.body(cuts), self.paint("body", 1.0, k))
                continue
            canvas.drawPath(self.paths[name], self.paint(name, 1.0, k))
        canvas.restore()


def bracket(corner, kind, r, a):
    x, y = corner
    k = r * (1 - K)
    sx = 1 if kind in ("tl", "bl") else -1
    sy = 1 if kind in ("tl", "tr") else -1
    path = skia.Path()
    path.moveTo(x, y + sy * a)
    path.lineTo(x, y + sy * r)
    path.cubicTo(x, y + sy * k, x + sx * k, y, x + sx * r, y)
    path.lineTo(x + sx * a, y)
    return path


class Banner:
    def __init__(self, theme):
        self.theme = THEMES[theme]
        self.emblem = Emblem(self.theme["emblem"])
        self.head_font = skia.Font(skia.Typeface.MakeFromFile(str(FONTS / "InterDisplay-SemiBold.ttf")), 66)
        self.over_font = skia.Font(skia.Typeface.MakeFromFile(str(FONTS / "Inter-SemiBold.ttf")), 21)
        for font in (self.head_font, self.over_font):
            font.setEdging(skia.Font.Edging.kAntiAlias)
            font.setSubpixel(True)
        self.headline = "Pay with a smile"
        self.overline = "FACE PAYMENT FOR ANDROID POS"
        self.tracking = 0.18 * self.over_font.getSize()
        self.head_w = self.head_font.measureText(self.headline)
        over_w = sum(self.over_font.measureText(c) + self.tracking for c in self.overline) - self.tracking
        group = TILE + GAP + max(self.head_w, over_w)
        left = (W - group) / 2
        self.cx, self.cy = left + TILE / 2, H / 2
        self.text_x = left + TILE + GAP
        cap = 0.727 * self.head_font.getSize()
        over_cap = 0.727 * self.over_font.getSize()
        between = 24.0
        block = over_cap + between + cap
        top = self.cy - block / 2 - 6
        self.over_base = top + over_cap
        self.head_base = top + over_cap + between + cap
        self.words = []
        x = self.text_x
        words = self.headline.split(" ")
        for i, word in enumerate(words):
            self.words.append((word, x))
            x += self.head_font.measureText(word + (" " if i < len(words) - 1 else ""))
        smile_x = self.words[-1][1]
        smile_w = self.head_font.measureText("smile")
        self.smile = (smile_x + 6, smile_x + smile_w - 4, self.head_base + 18)
        self.background = self.make_background()
        self.targets = {
            "tl": to_px(FRAME[0], FRAME[1], self.cx, self.cy),
            "tr": to_px(FRAME[2], FRAME[1], self.cx, self.cy),
            "bl": to_px(FRAME[0], FRAME[3], self.cx, self.cy),
            "br": to_px(FRAME[2], FRAME[3], self.cx, self.cy),
        }
        self.corners = {"tl": (INSET, INSET), "tr": (W - INSET, INSET), "bl": (INSET, H - INSET),
                        "br": (W - INSET, H - INSET)}
        self.scan_from, self.scan_to = INSET + 18, W - INSET - 18
        self.rise_start = self.crossing(self.cx) - 0.04

    def crossing(self, x):
        lo, hi = 0.0, 1.0
        for _ in range(40):
            mid = (lo + hi) / 2
            if self.scan_from + (self.scan_to - self.scan_from) * GLIDE(mid) < x:
                lo = mid
            else:
                hi = mid
        return SCAN_START + SCAN_LENGTH * (lo + hi) / 2

    def make_background(self):
        c = [np.array(rgb(h), dtype=np.float64) for h in self.theme["backdrop"]]
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float64)
        t = np.clip((xx / W) * 0.86 + (yy / H) * 0.14, 0, 1)[..., None]
        img = np.where(t < 0.5, c[0] + (c[1] - c[0]) * (t / 0.5), c[1] + (c[2] - c[1]) * ((t - 0.5) / 0.5))
        haze_hex, haze_a = self.theme["haze"]
        d = np.sqrt((xx - self.cx) ** 2 + ((yy - self.cy) / 0.92) ** 2)
        k = np.clip(1 - d / 330, 0, 1) ** 2.2 * haze_a
        img = img + (np.array(rgb(haze_hex), dtype=np.float64) - img) * k[..., None]
        rng = np.random.default_rng(20261215)
        img = img + rng.normal(0, self.theme["grain"], (H, W, 1))
        img = np.clip(np.round(img), 0, 255).astype(np.uint8)
        rgba = np.dstack([img, np.full((H, W, 1), 255, np.uint8)])
        return skia.Image.fromarray(rgba, colorType=skia.ColorType.kRGBA_8888_ColorType)

    def tile_state(self, t):
        """The tile grows solid out of the bracket frame and shrinks back into it before it goes."""
        if t < TILE_START:
            return 0.0, 0.70
        shrink = LEAVE(phase(t, TILE_END, 0.40))
        alpha = smoothstep(0.0, 0.07, t - TILE_START) * (1 - smoothstep(0.80, 1.0, shrink))
        grow = landing(t, TILE_START, TILE_LENGTH)
        size = 0.70 + 0.30 * grow
        return alpha, size - (size - 0.70) * shrink

    def bracket_state(self, t):
        """Where each corner is and how far it has locked onto the capybara (0 viewfinder, 1 emblem)."""
        out = {}
        for i, kind in enumerate(("tl", "tr", "br", "bl")):
            lag = 0.035 * i
            close = landing(t, LOCK_START + lag, LOCK_LENGTH)
            release = GLIDE(phase(t, RELEASE_START + lag * 0.5, RELEASE_LENGTH))
            v = close * (1 - release)
            start, end = self.corners[kind], self.targets[kind]
            pos = (start[0] + (end[0] - start[0]) * v, start[1] + (end[1] - start[1]) * v)
            out[kind] = (pos, min(1.0, max(0.0, close)) * (1 - release))
        return out

    def draw_tile(self, canvas, t):
        alpha, s = self.tile_state(t)
        if alpha <= 0:
            return
        size = TILE * s
        rect = skia.Rect.MakeXYWH(self.cx - size / 2, self.cy - size / 2, size, size)
        fill = skia.Paint(AntiAlias=True)
        fill.setShader(skia.GradientShader.MakeLinear(
            [skia.Point(rect.left(), rect.top()), skia.Point(rect.right(), rect.bottom())],
            [argb("#FFFFFF", alpha), argb("#EAF2FF", alpha)]))
        radius = 232 / 1024 * size
        canvas.drawRRect(skia.RRect.MakeRectXY(rect, radius, radius), fill)
        inset, width = 4 / 1024 * size, 8 / 1024 * size
        inner = skia.Rect.MakeLTRB(rect.left() + inset, rect.top() + inset, rect.right() - inset,
                                   rect.bottom() - inset)
        border = skia.Paint(AntiAlias=True, Style=skia.Paint.kStroke_Style, StrokeWidth=width,
                            Color=argb("#CFDDF3", alpha))
        r2 = 228 / 1024 * size
        canvas.drawRRect(skia.RRect.MakeRectXY(inner, r2, r2), border)

    def draw_brackets(self, canvas, t, k_tile):
        state = self.bracket_state(t)
        lock = sum(s[1] for s in state.values()) / 4
        idle_hex, idle_a = self.theme["idle"]
        spec = self.emblem.spec("brackets", k_tile)
        ends = (spec, spec) if isinstance(spec, str) else (spec["stops"][0][1], spec["stops"][-1][1])
        k = ENTER(min(1.0, lock * 1.15))
        c0, c1 = mix(idle_hex, ends[0], k), mix(idle_hex, ends[1], k)
        alpha = idle_a + (1 - idle_a) * k
        tr, bl = state["tr"][0], state["bl"][0]
        paint = skia.Paint(AntiAlias=True, Style=skia.Paint.kStroke_Style,
                           StrokeWidth=BRACKET_WIDTH * SCALE, StrokeCap=skia.Paint.kRound_Cap,
                           StrokeJoin=skia.Paint.kRound_Join)
        paint.setShader(skia.GradientShader.MakeLinear(
            [skia.Point(*tr), skia.Point(*bl)], [argb(c0, alpha), argb(c1, alpha)]))
        for kind, (pos, _) in state.items():
            canvas.drawPath(bracket(pos, kind, BRACKET_RADIUS * SCALE, BRACKET_ARM * SCALE), paint)
        return (state["bl"][1] + state["br"][1]) / 2

    def draw_scan(self, canvas, t):
        p = phase(t, SCAN_START, SCAN_LENGTH)
        if p <= 0 or p >= 1:
            return
        x = self.scan_from + (self.scan_to - self.scan_from) * GLIDE(p)
        fade = min(1.0, p / 0.12, (1 - p) / 0.14)
        color = self.theme["scan"]
        top, bottom = INSET + 26, H - INSET - 26
        tail = skia.Paint(AntiAlias=True)
        tail.setShader(skia.GradientShader.MakeLinear(
            [skia.Point(x - 120, 0), skia.Point(x, 0)], [argb(color, 0), argb(color, 0.16 * fade)]))
        canvas.drawRect(skia.Rect(x - 120, top, x, bottom), tail)
        glow = skia.Paint(AntiAlias=True)
        glow.setShader(skia.GradientShader.MakeLinear(
            [skia.Point(x - 14, 0), skia.Point(x + 14, 0)],
            [argb(color, 0), argb(color, 0.30 * fade), argb(color, 0)], [0.0, 0.5, 1.0]))
        canvas.drawRect(skia.Rect(x - 14, top, x + 14, bottom), glow)
        core = skia.Paint(AntiAlias=True)
        core.setShader(skia.GradientShader.MakeLinear(
            [skia.Point(0, top), skia.Point(0, bottom)],
            [argb(color, 0), argb(color, 0.95 * fade), argb(color, 0.95 * fade), argb(color, 0)],
            [0.0, 0.18, 0.82, 1.0]))
        canvas.drawRect(skia.Rect(x - 1.25, top, x + 1.25, bottom), core)

    def capybara(self, canvas, t, k_tile, state):
        rise = landing(t, self.rise_start, 0.72)
        duck = LEAVE(phase(t, DUCK_START, DUCK_LENGTH))
        v = rise * (1 - duck) if rise > 0 else 0.0
        if v <= 0:
            return
        lift = (BODY_BOTTOM - FRAME[1] + 40) * (1 - v)
        u = phase(t, BLINK_START, BLINK_LENGTH)
        blink = abs(math.cos(math.pi * u)) ** 1.6 if 0 < u < 1 else 1.0
        cuts = []
        for kind in ("bl", "br"):
            px, py = state[kind][0]
            cuts.append((kind, (CENTER[0] + (px - self.cx) / SCALE,
                                CENTER[1] + (py - self.cy) / SCALE - lift)))
        self.emblem.draw(canvas, self.cx, self.cy, lift, blink, k_tile, cuts)

    def word_state(self, t, start):
        p = ENTER(phase(t, start, 0.72))
        leave = LEAVE(phase(t, TEXT_END, 0.35))
        return p * (1 - leave), (1 - p) * 12 + leave * -8, (1 - p) * 3.2

    def text(self, canvas, t):
        theme = self.theme
        alpha, dy, blur = self.word_state(t, OVER_START)
        if alpha > 0:
            paint = skia.Paint(AntiAlias=True, Color=argb(theme["overline"], alpha))
            if blur > 0.05:
                paint.setImageFilter(skia.ImageFilters.Blur(blur, blur))
            x = self.text_x
            for ch in self.overline:
                canvas.drawString(ch, x, self.over_base + dy, self.over_font, paint)
                x += self.over_font.measureText(ch) + self.tracking
        sweep = GLIDE(phase(t, SWEEP_START, SWEEP_LENGTH))
        band = self.text_x - 60 + (self.head_w + 160) * sweep
        origin, span = self.text_x - 120, self.head_w + 240
        for i, (word, x) in enumerate(self.words):
            alpha, dy, blur = self.word_state(t, WORDS_START + WORD_STEP * i)
            if alpha <= 0:
                continue
            paint = skia.Paint(AntiAlias=True)
            lit, unlit = theme["lit"], theme["unlit"]
            if sweep >= 1:
                paint.setColor(argb(lit, alpha))
            else:
                a = min(max((band - 40 - origin) / span, 0.0), 0.998)
                b = min(max((band + 30 - origin) / span, a + 0.001), 1.0)
                paint.setShader(skia.GradientShader.MakeLinear(
                    [skia.Point(origin, 0), skia.Point(origin + span, 0)],
                    [argb(lit, alpha), argb(lit, alpha), argb(unlit, alpha), argb(unlit, alpha)],
                    [0.0, a, b, 1.0]))
            if blur > 0.05:
                paint.setImageFilter(skia.ImageFilters.Blur(blur, blur))
            canvas.drawString(word, x, self.head_base + dy, self.head_font, paint)
            if 0 < sweep < 1:
                g_hex, g_a = theme["glow"]
                glow = skia.Paint(AntiAlias=True)
                glow.setShader(skia.GradientShader.MakeLinear(
                    [skia.Point(band - 70, 0), skia.Point(band + 70, 0)],
                    [argb(g_hex, 0), argb(g_hex, g_a * alpha), argb(g_hex, 0)], [0.0, 0.5, 1.0]))
                glow.setImageFilter(skia.ImageFilters.Blur(5, 5))
                canvas.drawString(word, x, self.head_base + dy, self.head_font, glow)
        draw = ENTER(phase(t, SMILE_START, SMILE_LENGTH))
        fade = 1 - LEAVE(phase(t, TEXT_END, 0.35))
        if draw > 0 and fade > 0:
            x0, x1, y = self.smile
            path = skia.Path()
            path.moveTo(x0, y)
            path.cubicTo(x0 + (x1 - x0) * 0.28, y + 13, x0 + (x1 - x0) * 0.72, y + 13, x1, y)
            measure = skia.PathMeasure(path, False)
            part = skia.Path()
            measure.getSegment(0, measure.getLength() * draw, part, True)
            c0, c1 = theme["smile"]
            paint = skia.Paint(AntiAlias=True, Style=skia.Paint.kStroke_Style, StrokeWidth=6.0,
                               StrokeCap=skia.Paint.kRound_Cap)
            paint.setShader(skia.GradientShader.MakeLinear(
                [skia.Point(x0, 0), skia.Point(x1, 0)], [argb(c0, fade), argb(c1, fade)]))
            canvas.drawPath(part, paint)

    def frame(self, t):
        surface = skia.Surface(W, H)
        canvas = surface.getCanvas()
        canvas.drawImage(self.background, 0, 0)
        self.draw_scan(canvas, t)
        k_tile, _ = self.tile_state(t)
        self.draw_tile(canvas, t)
        self.capybara(canvas, t, k_tile, self.bracket_state(t))
        self.draw_brackets(canvas, t, k_tile)
        self.text(canvas, t)
        image = surface.makeImageSnapshot()
        return image.toarray(colorType=skia.ColorType.kRGBA_8888_ColorType)[..., :3]


def encode(banner, out, fps=FPS, colors=256):
    cmd = [
        "ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
        "-r", str(fps), "-i", "-", "-filter_complex",
        f"[0:v]split[a][b];[a]palettegen=max_colors={colors}:stats_mode=full:reserve_transparent=1[p];"
        "[b][p]paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle",
        "-loop", "0", str(out),
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    frames = round(DURATION * fps)
    for i in range(frames):
        proc.stdin.write(np.ascontiguousarray(banner.frame(i / fps)).tobytes())
    proc.stdin.close()
    if proc.wait() != 0:
        raise SystemExit("ffmpeg failed")


def sheet(banner, out, times):
    tiles = [banner.frame(t) for t in times]
    gap = 12
    canvas = np.full((len(tiles) * (H + gap) - gap, W, 3), 128, np.uint8)
    for i, tile in enumerate(tiles):
        canvas[i * (H + gap):i * (H + gap) + H] = tile
    from PIL import Image

    Image.fromarray(canvas).save(out)


def main(argv):
    """`argv` without the program name: theme, output GIF and, optionally, a sheet of key frames."""
    if len(argv) < 2 or argv[0] not in THEMES:
        print(__doc__)
        return 2
    theme, out = argv[0], Path(argv[1])
    argv = [None] + list(argv)
    banner = Banner(theme)
    if len(argv) > 3:
        sheet(banner, argv[3], [0.62, 1.10, 1.50, 1.90, 2.55, 3.80, 4.21, 6.20])
        return 0
    encode(banner, out)
    return 0
