"""The cinematic layer over the chapters: a living camera, film transitions and the frame finish.

- Camera: every chapter is shot as if on a dolly: a slow push in and a gentle drift. Chapters joined by
  a match cut share one camera move, so the cut stays invisible.
- Transitions: a push through the frame (the old shot rushes past with blur, the new one comes into
  focus), a light sweep (a bright edge with an anamorphic flare wipes the new shot in) and a whip pan
  (both shots slide with horizontal motion blur).
- Finish: halation (the brightest parts glow softly into their surroundings) and a vignette."""
import math

import skia

from .base import EASE_IO, H, W, clamp, glow, linear, paint, rgb

PUSH = 0.045
BASE = 1.025


def smooth(a, b, x):
    u = clamp((x - a) / (b - a))
    return u * u * (3 - 2 * u)


class Camera:
    def __init__(self, starts, durations, groups):
        self.starts, self.durations, self.groups = starts, durations, groups

    def apply(self, c, i, t):
        """`t` is the film's time; the move spans the chapter, or its group of match-cut chapters."""
        first, last = self.groups.get(i, (i, i))
        start = self.starts[first]
        length = sum(self.durations[first:last + 1])
        u = clamp((t - start) / length)
        s = BASE + PUSH * (u * u * (3 - 2 * u))
        dx = 9.0 * math.sin(t * 2 * math.pi / 23.0 + first)
        dy = 6.0 * math.sin(t * 2 * math.pi / 31.0 + 2.0 * first)
        c.translate(W / 2 + dx, H / 2 + dy)
        c.scale(s, s)
        c.translate(-W / 2, -H / 2)


class Transitions:
    def __init__(self, draw, layer):
        self.draw, self.layer = draw, layer

    def push(self, c, i, t, u):
        e = EASE_IO(u)
        self.layer(c, i - 1, t, 1 - smooth(0.45, 0.85, e), 30 * e, 1 + 0.24 * e)
        self.layer(c, i, t, smooth(0.25, 0.75, e), 30 * (1 - e), 0.9 + 0.1 * e)
        flash = math.sin(math.pi * e)
        glow(c, W / 2, H / 2, 1000, "8FD8FF", 0.22 * flash)

    def sweep(self, c, i, t, u):
        e = EASE_IO(u)
        x = -260 + (W + 520) * e
        self.draw(c, i - 1, t)
        c.saveLayer()
        self.draw(c, i, t)
        mask = skia.Paint(Shader=linear((x - 140, 0), (x + 20, 0), [rgb("000000", 1), rgb("000000", 0)]))
        mask.setBlendMode(skia.BlendMode.kDstIn)
        c.drawPaint(mask)
        c.restore()
        strength = math.sin(math.pi * e)
        edge = paint(shader=linear((x - 90, 0), (x + 30, 0), [rgb("8FD8FF", 0), rgb("FFFFFF", 0.55 * strength),
                                                               rgb("8FD8FF", 0)]))
        c.drawRect(skia.Rect.MakeLTRB(x - 90, -10, x + 30, H + 10), edge)
        y = H * 0.46
        flare = paint(shader=linear((x - 900, y), (x + 900, y), [rgb("5FD3FF", 0), rgb("BFEAFF", 0.9 * strength),
                                                                 rgb("5FD3FF", 0)]), stroke=3)
        c.drawLine(x - 900, y, x + 900, y, flare)
        c.drawLine(x - 700, y, x + 700, y, paint("5FD3FF", 0.35 * strength, stroke=18, blur=14))
        glow(c, x - 30, y, 220, "FFFFFF", 0.55 * strength)

    def whip(self, c, i, t, u):
        e = EASE_IO(u)
        blur = 70 * math.sin(math.pi * e)
        for k, off in ((i - 1, -W * e), (i, W * (1 - e))):
            p = skia.Paint()
            if blur > 0.5:
                p.setImageFilter(skia.ImageFilters.Blur(blur, 0.5, skia.TileMode.kClamp))
            c.save()
            c.translate(off, 0)
            c.saveLayer(None, p)
            self.draw(c, k, t)
            c.restore()
            c.restore()


class Finish:
    """Halation and vignette, applied to the finished frame in device pixels. The glow is computed on a
    quarter-size copy (the brightest parts only, blurred) and screened back over the frame."""

    QUARTER = 4

    def __init__(self, width, height):
        self.width, self.height = width, height
        self.sw, self.sh = width // self.QUARTER, height // self.QUARTER
        self.small = skia.Surface(self.sw, self.sh)
        self.blurred = skia.Surface(self.sw, self.sh)
        bright = skia.ColorFilters.Matrix([2.4, 0, 0, 0, -1.3,
                                           0, 2.4, 0, 0, -1.3,
                                           0, 0, 2.4, 0, -1.3,
                                           0, 0, 0, 1, 0])
        self.key = skia.Paint(ColorFilter=bright)
        sigma = 16 * width / 1920 / self.QUARTER
        self.blur = skia.Paint(ImageFilter=skia.ImageFilters.Blur(sigma, sigma, skia.TileMode.kClamp))
        self.halo = skia.Paint()
        self.halo.setBlendMode(skia.BlendMode.kScreen)
        self.halo.setAlphaf(0.32)
        self.linear = skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kNone)
        self.full = skia.Surface(width, height)
        # raster skia blends slowly when scaling: upscale with a plain draw, blend once unscaled
        r = math.hypot(width, height) / 2
        vignette = skia.Surface(width, height)
        vignette.getCanvas().drawRect(skia.Rect.MakeWH(width, height), skia.Paint(
            Shader=skia.GradientShader.MakeRadial(skia.Point(width / 2, height / 2), r,
                                                  [rgb("000000", 0), rgb("000000", 0), rgb("000008", 0.20)],
                                                  [0, 0.62, 1])))
        self.vignette = vignette.makeImageSnapshot()

    def apply(self, surface):
        c = surface.getCanvas()
        snap = surface.makeImageSnapshot()
        sc = self.small.getCanvas()
        sc.clear(skia.ColorBLACK)
        sc.drawImageRect(snap, skia.Rect.MakeWH(self.sw, self.sh), self.linear, self.key)
        # light scenes would glow all over their white paper: the halo fades with the frame's brightness
        mean = float(self.small.makeImageSnapshot().toarray()[..., :3].mean()) / 255.0
        strength = clamp((0.62 - mean) / 0.32)
        if strength <= 0.01:
            c.drawImage(self.vignette, 0, 0)
            return
        self.halo.setAlphaf(0.32 * strength)
        bc = self.blurred.getCanvas()
        bc.clear(skia.ColorBLACK)
        bc.drawImage(self.small.makeImageSnapshot(), 0, 0, skia.SamplingOptions(), self.blur)
        fc = self.full.getCanvas()
        fc.clear(skia.ColorBLACK)
        fc.drawImageRect(self.blurred.makeImageSnapshot(), skia.Rect.MakeWH(self.width, self.height), self.linear,
                         skia.Paint())
        c.drawImage(self.full.makeImageSnapshot(), 0, 0, skia.SamplingOptions(), self.halo)
        c.drawImage(self.vignette, 0, 0)
