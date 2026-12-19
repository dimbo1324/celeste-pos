"""Chapter 1, the hook (12 s, dark): the whole payment in a few seconds on the terminal, then the line
"No card. No phone. Just a smile."."""
import math

import skia

from . import device, ui
from .base import (COLUMN_X, EASE_IO, TEXTS, Dark, appear, background, clamp, glow, keys, land, lerp, linear, measure,
                   paint, ramp, rgb, rise, text, window)

T = TEXTS["hook"]
TERMINAL_X, TERMINAL_Y, HEIGHT, PODIUM_TOP = 1330.0, 560.0, 860.0, 985.0
LOOK, ANALYSE, SMILE, CONFIRMED, PAID = 0.9, 2.6, 4.4, 6.0, 7.0
CHECKS = (2.9, 3.4, 5.2, 6.0)


def screen_at(t):
    if t < PAID:
        phase = ("look" if t < ANALYSE else "analysing" if t < SMILE else "smile" if t < CONFIRMED else "confirmed")
        chips = tuple(t - at if t >= at else -1 for at in CHECKS)
        ring = keys(t, [(LOOK, 0.0), (ANALYSE, 0.2), (SMILE, 0.55), (CONFIRMED, 1.0)])
        scan = ((t - ANALYSE) * 0.7) % 1.0 if ANALYSE <= t < SMILE else None
        return ui.screen_image(ui.scan, skin="dark", phase=phase, chips=chips, ring=ring,
                               smile=ramp(t, SMILE + 0.3, SMILE + 1.1), face=appear(t, LOOK, 0.6), scanline=scan,
                               yaw=3 * math.sin(t * 1.1), t=t)
    return ui.screen_image(ui.success, skin="dark", t=t - PAID)


def _terminal(c, t):
    enter = land(t, -0.1, 1.5)
    x = lerp(2200, TERMINAL_X, min(enter, 1.012))
    yaw = keys(t, [(0.0, 24.0), (1.6, 16.0), (12.0, 11.0)])
    podium = appear(t, 0.2, 1.0)
    device.podium(c, x, PODIUM_TOP, 640, a=podium, dark=True)
    paid = appear(t, PAID, 0.8)
    if paid > 0:
        glow(c, x, TERMINAL_Y, 620, Dark.ok, 0.22 * paid)
    device.terminal(c, x, TERMINAL_Y, HEIGHT, yaw, screen_at(t), "dark", power=appear(t, 0.5, 0.4),
                    halo=0.3 + 0.2 * paid)


def _headline(c, t):
    size = 104
    first, second = T["lines"]
    rise(c, first, COLUMN_X - 4, 470, t, 1.2, "semi", size, Dark.text)
    gradient = linear((COLUMN_X, 520), (COLUMN_X + measure(second, "semi", size), 600),
                      [rgb(Dark.frame[0]), rgb(Dark.frame[1])])
    rise(c, second, COLUMN_X - 4, 590, t, 2.0, "semi", size, Dark.text, shader=gradient)
    sweep = (t - PAID - 0.2) / 1.1
    if 0 < sweep < 1:
        width = measure(second, "semi", size)
        sx = COLUMN_X - 100 + (width + 200) * EASE_IO(sweep)
        c.saveLayer()
        text(c, second, COLUMN_X - 4, 590, "semi", size, Dark.text, shader=gradient)
        p = skia.Paint(Shader=linear((sx - 80, 500), (sx + 80, 600), [rgb("FFFFFF", 0), rgb("FFFFFF", 0.85),
                                                                       rgb("FFFFFF", 0)]))
        p.setBlendMode(skia.BlendMode.kSrcATop)
        c.drawRect(skia.Rect.MakeXYWH(COLUMN_X - 20, 480, width + 40, 140), p)
        c.restore()
    underline = window(t, 2.6, 30.0, 0.9, 0.4)
    if underline > 0:
        w = measure(second, "semi", size) * clamp(underline)
        c.drawLine(COLUMN_X, 626, COLUMN_X + w, 626, paint(Dark.frame[0], 0.85, stroke=5))
        c.drawLine(COLUMN_X, 626, COLUMN_X + w, 626, paint(Dark.frame[0], 0.5, stroke=14, blur=10))


def scene(c, t):
    background(c, Dark, t, focus=(1400, 300))
    fade = appear(t, 0.0, 0.6)
    _terminal(c, t)
    _headline(c, t)
    if fade < 1:
        c.drawRect(skia.Rect.MakeLTRB(-10, -10, 1930, 1090), paint("000000", 1 - fade))
