"""The Celeste emblem as a living 2D character: the capybara in the face-scan frame, drawn from the
emblem's own outlines and colours (brand/emblem/geometry.json), with every part
animated on its own: the frame closes in, the body rises, the head pops in, the ears twitch, the eye
blinks and a light passes over the head."""
import json
import math
from functools import lru_cache

import skia

from .base import clamp, rgb, svg_path
from .paths import EMBLEM

GEOMETRY = EMBLEM / "geometry.json"
ORDER = ("front_ear", "head", "head_glow", "ear", "ear_inner", "eye", "eye_light", "nose", "body", "brackets")
CENTRE = (627.5, 617.5)
EYE = (595.0, 455.0)
HEAD_PIVOT = (600.0, 560.0)
EAR_PIVOT = (430.0, 420.0)
HEAD_PARTS = {"front_ear", "head", "head_glow", "ear", "ear_inner", "eye", "eye_light", "nose"}


@lru_cache(maxsize=1)
def _geometry():
    return json.loads(GEOMETRY.read_text(encoding="utf-8"))


@lru_cache(maxsize=None)
def _path(name):
    g = _geometry()
    p = svg_path(g["parts"]["head" if name == "head_glow" else name])
    if name in g["even_odd"] or name == "head_glow":
        p.setFillType(skia.PathFillType.kEvenOdd)
    return p


def _shader(spec, alpha):
    if isinstance(spec, str):
        return None, rgb(spec, alpha)
    stops = spec["stops"]
    colours = [rgb(s[1], (s[2] if len(s) > 2 else 1.0) * alpha) for s in stops]
    pos = [s[0] for s in stops]
    if spec["kind"] == "linear":
        x1, y1, x2, y2 = spec["geometry"]
        return skia.GradientShader.MakeLinear([skia.Point(x1, y1), skia.Point(x2, y2)], colours, pos), None
    cx, cy, r = spec["geometry"]
    return skia.GradientShader.MakeRadial(skia.Point(cx, cy), r, colours, pos), None


class LiveEmblem:
    """`state` keys, each 0..1 unless noted: frame, body, head, ears (twitch phase, any float), eye
    (1 open, 0 closed), sheen (position of the light across the head), alpha."""

    def __init__(self, theme="dark"):
        self.colors = _geometry()["colors"][theme]

    def draw(self, c, cx, cy, size, state):
        alpha = clamp(state.get("alpha", 1.0))
        if alpha <= 0.003:
            return
        k = size / 1254.0
        c.save()
        c.translate(cx, cy)
        c.scale(k, k)
        c.translate(-CENTRE[0], -CENTRE[1])
        self._head(c, state, alpha)
        self._body(c, state.get("body", 1.0), alpha)
        self._frame(c, state.get("frame", 1.0), alpha)
        c.restore()

    def _fill(self, c, name, alpha):
        shader, colour = _shader(self.colors[name], alpha)
        p = skia.Paint(AntiAlias=True)
        if shader is not None:
            p.setShader(shader)
        else:
            p.setColor(colour)
        c.drawPath(_path(name), p)

    def _frame(self, c, u, alpha):
        if u <= 0:
            return
        e = 1 - (1 - clamp(u)) ** 3
        c.save()
        c.translate(*CENTRE)
        s = 1.18 - 0.18 * e
        c.scale(s, s)
        c.translate(-CENTRE[0], -CENTRE[1])
        glow = skia.Paint(AntiAlias=True, Color=rgb("5FD3FF", 0.45 * alpha * e * (1.4 - e)))
        glow.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, 26))
        c.drawPath(_path("brackets"), glow)
        self._fill(c, "brackets", alpha * e)
        c.restore()

    def _body(self, c, u, alpha):
        if u <= 0:
            return
        e = 1 - (1 - clamp(u)) ** 3
        c.save()
        c.clipRect(skia.Rect.MakeLTRB(-200, -200, 1454, 1120))
        c.translate(0, 220 * (1 - e))
        self._fill(c, "body", alpha * clamp(u * 1.6))
        c.restore()

    def _head(self, c, state, alpha):
        u = state.get("head", 1.0)
        if u <= 0:
            return
        x = clamp(u)
        pop = 1 + 0.12 * math.sin(math.pi * x) * (1 - x) * 3 if x < 1 else 1.0
        scale = (0.82 + 0.18 * (1 - (1 - x) ** 3)) * pop
        tilt = state.get("tilt", 0.0)
        c.save()
        c.translate(*HEAD_PIVOT)
        c.rotate(tilt)
        c.scale(scale, scale)
        c.translate(-HEAD_PIVOT[0], -HEAD_PIVOT[1])
        a = alpha * clamp(u * 1.8)
        self._fill(c, "front_ear", a)
        self._fill(c, "head", a)
        self._fill(c, "head_glow", a)
        c.save()
        twitch = state.get("ears", 0.0)
        c.translate(*EAR_PIVOT)
        c.rotate(6.0 * math.sin(twitch * math.pi * 2) * math.exp(-1.5 * (twitch % 1.0)) if twitch else 0.0)
        c.translate(-EAR_PIVOT[0], -EAR_PIVOT[1])
        self._fill(c, "ear", a)
        self._fill(c, "ear_inner", a)
        c.restore()
        c.save()
        open_ = max(0.06, clamp(state.get("eye", 1.0)))
        c.translate(*EYE)
        c.scale(1.0, open_)
        c.translate(-EYE[0], -EYE[1])
        self._fill(c, "eye", a)
        if open_ > 0.5:
            self._fill(c, "eye_light", a * (open_ - 0.5) * 2)
        c.restore()
        self._fill(c, "nose", a)
        sheen = state.get("sheen")
        if sheen is not None and 0 < sheen < 1:
            c.save()
            c.clipPath(_path("head"), skia.ClipOp.kIntersect, True)
            sx = 200 + 900 * sheen
            p = skia.Paint(AntiAlias=True)
            p.setShader(skia.GradientShader.MakeLinear(
                [skia.Point(sx - 140, 300), skia.Point(sx + 140, 700)],
                [rgb("FFFFFF", 0), rgb("FFFFFF", 0.55 * a), rgb("FFFFFF", 0)], [0, 0.5, 1]))
            c.drawRect(skia.Rect.MakeLTRB(0, 0, 1254, 1254), p)
            c.restore()
        c.restore()


def blink(t, times, length=0.16):
    """Eye openness for blinks centred at `times` (seconds)."""
    v = 1.0
    for at in times:
        d = abs(t - at) / (length / 2)
        if d < 1:
            v = min(v, d * d)
    return v
