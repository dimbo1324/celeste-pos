"""Scene 9: the market (16.3 s, dark). Three published facts with their sources."""
import math

from .base import (COLUMN_X, EASE_IN, TEXTS, Dark, appear, background, clamp, glow, header, linear, paint, rgb, rise,
                   text, window, wrap)

T = TEXTS["s09"]
FACT_AT = (1.6, 4.4, 7.2)
OUT = 14.4
COLS = (COLUMN_X, 700.0, 1280.0)
WIDTH = 520.0


def _value(fact, u):
    """The figure counts up while it appears; a year or a word is shown as it is."""
    if "text" in fact:
        return fact["text"]
    shown = fact["number"] * EASE_IN(clamp(u))
    return f"{shown:.{fact['decimals']}f}".replace(".", TEXTS["app"]["decimal"]) + fact["unit"]


def _fact(c, t, i):
    at = FACT_AT[i]
    fact = T["facts"][i]
    label, source = fact["label"], fact["source"]
    a = window(t, at, OUT, 0.8, 0.9)
    if a <= 0.003:
        return
    x = COLS[i]
    u = clamp((t - at) / 1.4)
    glow(c, x + 150, 530, 260, "0A62F0", 0.25 * a)
    shader = linear((x, 460), (x + 420, 580), [rgb("FFFFFF"), rgb("8FD8FF"), rgb("1D7BFF")])
    rise(c, _value(fact, u), x - 4, 580, t, at, "light", 132, Dark.text, out=OUT, shader=shader)
    c.drawLine(x, 626, x + 90 * appear(t, at + 0.3, 0.8), 626, paint("1D7BFF", a, stroke=3))
    lines = wrap(label, "regular", 32, WIDTH - 40)[:4]
    for k, line in enumerate(lines):
        rise(c, line, x, 688 + k * 42, t, at + 0.35 + k * 0.08, "regular", 32, Dark.text, out=OUT)
    rise(c, source, x, 688 + len(lines) * 42 + 26, t, at + 0.8, "text", 21, Dark.text3, out=OUT)


def scene(c, t):
    background(c, Dark, t, focus=(960, 300), strength=0.85 + 0.15 * math.sin(t * 0.4))
    header(c, t, T["kicker"], T["title"], 0.4, Dark, out=OUT)
    for i in range(3):
        _fact(c, t, i)
