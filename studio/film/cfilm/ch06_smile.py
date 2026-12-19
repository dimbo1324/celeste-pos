"""Chapter 6, why a smile (30 s, dark): the face is recognized but nothing happens; the server compares
the smile with the calm face frame by frame; no smile means nothing is charged. A large wireframe head
smiles and stops smiling above a scrolling trace of the smile signal and its threshold. The trace is an
illustration of the rule, not real scores or thresholds."""
import math

import skia

from .base import (COLUMN_X, TEXTS, Dark, appear, background, card, clamp, glow, keys, measure, paint, rise, status,
                   steps_block, text, tick, window)
from .head import head

T = TEXTS["smile"]
STEP_AT = (1.0, 10.0, 19.5)
END = 29.0
HEAD = (1380.0, 330.0, 2.1)
GRAPH = (1010.0, 784.0, 740.0, 220.0)
VERDICT_Y, VERDICT_H = 688.0, 64.0
SMILES = ((11.0, 12.0, 17.0, 17.8), (24.4, 25.3, 40.0, 41.0))
THRESHOLD = 0.5


def smile(t):
    v = 0.0
    for a, b, c, d in SMILES:
        v = max(v, keys(t, [(a, 0.0), (b, 1.0), (c, 1.0), (d, 0.0)]))
    return v


def signal(t):
    jitter = 0.025 * math.sin(t * 7.3) + 0.018 * math.sin(t * 13.1 + 1.0)
    return 0.16 + 0.62 * smile(t) + jitter


def _head(c, t):
    x, y, k = HEAD
    a = appear(t, 0.4, 1.2)
    glow(c, x, y, 560, Dark.glow, 0.45 * a)
    s = smile(t)
    head(c, x, y, k, yaw=6 * math.sin(t * 0.5), smile=s, a=a, outline=appear(t, 0.5, 1.6),
         color="5FD3FF" if s < 0.5 else "3DDC97", fill="3A8EF8")
    status(c, x + 170, y - 180, "known customer", Dark.ok, t, 3.0, a=window(t, 3.0, END, 0.5, 0.4), size=24)


def _graph(c, t):
    gx, gy, gw, gh = GRAPH
    a = appear(t, 10.4, 0.8) * window(t, 10.4, END, 0.8, 0.4)
    if a <= 0.003:
        return
    card(c, gx, gy, gw, gh, 26, Dark, a, shadow=0.6)
    left, right, top, bottom = gx + 30, gx + gw - 30, gy + 34, gy + gh - 30
    thr = bottom - (bottom - top) * THRESHOLD
    dash = paint(Dark.warn, 0.7 * a, stroke=2)
    dash.setPathEffect(skia.DashPathEffect.Make([10, 8], 0))
    c.drawLine(left, thr, right, thr, dash)
    text(c, T["curve"][2], left, top - 4, "text", 20, Dark.warn, a)
    span = 8.0
    path = skia.Path()
    for k in range(161):
        tau = t - span + span * k / 160
        x = left + (right - left) * k / 160
        y = bottom - (bottom - top) * clamp(signal(max(tau, 10.4)))
        if k == 0:
            path.moveTo(x, y)
        else:
            path.lineTo(x, y)
    hot = signal(t) > THRESHOLD
    col = Dark.ok if hot else Dark.accent
    c.drawPath(path, paint(col, 0.5 * a, stroke=10, blur=8))
    c.drawPath(path, paint(col, a, stroke=3.5))
    ny = bottom - (bottom - top) * clamp(signal(t))
    c.drawCircle(right, ny, 7, paint(col, a))
    text(c, T["curve"][0], left, bottom + 22, "text", 20, Dark.text3, a)


def _verdicts(c, t):
    for at, out, label, colour, glyph in ((21.0, 23.8, "No smile: nothing charged", Dark.warn, "x"),
                                          (25.6, 40.0, "Smile: paid", Dark.ok, "check")):
        a = window(t, at, out, 0.5, 0.4)
        if a <= 0.003:
            continue
        h = VERDICT_H
        w = measure(label, "label", 26) + 104
        x, y = HEAD[0] - w / 2, VERDICT_Y
        card(c, x, y, w, h, h / 2, Dark, a, shadow=0.5, border=colour)
        if glyph == "check":
            tick(c, x + 40, y + h / 2, 18, colour, t, at, a)
        else:
            c.drawCircle(x + 40, y + h / 2, 18, paint(colour, a))
            c.drawLine(x + 33, y + h / 2 - 7, x + 47, y + h / 2 + 7, paint("070A2E", a, stroke=3.6))
            c.drawLine(x + 47, y + h / 2 - 7, x + 33, y + h / 2 + 7, paint("070A2E", a, stroke=3.6))
        text(c, label, x + 76, y + h / 2 + 9, "label", 26, Dark.text, a)


def scene(c, t):
    background(c, Dark, t, focus=(1400, 380))
    _head(c, t)
    _graph(c, t)
    _verdicts(c, t)
    rise(c, T["kicker"], COLUMN_X, 118, t, 0.3, "label", 22, Dark.ink, out=END, tracking=0.16)
    steps_block(c, t, T["steps"], STEP_AT, END, Dark, y=470, width=700, title_size=54)
