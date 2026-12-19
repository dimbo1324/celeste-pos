"""Chapter 11, where the project is today (30 s, dark): three calm status cards: what works today
(each capability ticks in), the fine-tuning on real terminals (two thresholds settling), and the
next step, a real bank. Facts as of December 2026."""
import math

import skia

from .base import (COLUMN_X, EASE_IO, TEXTS, Dark, appear, background, badge, card, clamp, glow, icon, land, lerp,
                   paint, rise, rrect, text, tick, window, wrap)

T = TEXTS["today"]
WORKING = ("Enrollment", "Face recognition", "Liveness", "Smile confirmation", "Payments: bank simulator",
           "Audit log", "Opt-out")
CARD_AT = (1.2, 9.5, 18.0)
END = 29.0
Y, H = 230.0, 640.0
COLS = ((COLUMN_X, 560.0), (COLUMN_X + 600, 560.0), (COLUMN_X + 1200, 480.0))
GLYPHS = ("circle-check", "activity", "landmark")


def _card(c, t, i):
    x, w = COLS[i]
    u = land(t, CARD_AT[i], 0.9)
    a = clamp(u) * window(t, CARD_AT[i], END, 0.9, 0.45)
    if a <= 0.003:
        return None
    y = Y + (1 - min(u, 1.0)) * 60
    colour = (Dark.ok, Dark.warn, Dark.accent)[i]
    glow(c, x + w / 2, y + 120, 300, colour, 0.12 * a)
    card(c, x, y, w, H, 32, Dark, a, shadow=0.7)
    badge(c, GLYPHS[i], x + 70, y + 70, 76, Dark, a, color=colour, filled=True)
    title, body = T["columns"][i]
    for n, line in enumerate(wrap(title, "semi", 40, w - 150)):
        text(c, line, x + 130, y + 62 + n * 46, "semi", 40, Dark.text, a)
    return x, y, w, a


def _working(c, t, geo):
    x, y, w, a = geo
    for k, name in enumerate(WORKING):
        at = CARD_AT[0] + 0.9 + k * 0.45
        row = y + 190 + k * 58
        v = appear(t, at, 0.5) * a
        if v <= 0.003:
            continue
        tick(c, x + 52, row, 15, Dark.ok, t, at + 0.15, a)
        text(c, name, x + 84, row + 10, "body", 28, Dark.text2, v)


def _tuning(c, t, geo):
    x, y, w, a = geo
    body = T["columns"][1][1]
    for n, line in enumerate(wrap(body, "text", 26, w - 80)[:5]):
        text(c, line, x + 40, y + 190 + n * 36, "text", 26, Dark.text2, a * appear(t, CARD_AT[1] + 0.6 + n * 0.1, 0.6))
    for k, (label, target) in enumerate((("smile", 0.62), ("liveness", 0.8))):
        row = y + 430 + k * 90
        text(c, label, x + 40, row - 18, "label", 22, Dark.text3, a)
        rrect(c, x + 40, row, w - 80, 10, 5, paint(Dark.line, a))
        wob = math.sin((t - CARD_AT[1]) * (1.3 + k * 0.4)) * 0.12 * math.exp(-max(0.0, t - CARD_AT[1] - 2) * 0.12)
        u = clamp(target + wob)
        cx = x + 40 + (w - 80) * u
        rrect(c, x + 40, row, (w - 80) * u, 10, 5, paint(Dark.warn, 0.8 * a))
        c.drawCircle(cx, row + 5, 14, paint(Dark.warn, a))
        c.drawCircle(cx, row + 5, 22, paint(Dark.warn, 0.25 * a, blur=8))


def _next(c, t, geo):
    """Celeste and a real bank with the link between them still being built: a dashed line that a packet keeps
    travelling, and the bank drawn as an outline until it is connected."""
    x, y, w, a = geo
    text(c, T["columns"][2][1], x + 40, y + 200, "semi", 36, Dark.text, a * appear(t, CARD_AT[2] + 0.6, 0.6))
    cy = y + 390
    left, right, d = x + 90, x + w - 90, 80.0
    v = a * appear(t, CARD_AT[2] + 1.0, 0.6)
    if v <= 0.003:
        return
    dash = skia.Path()
    dash.moveTo(left + d / 2 + 10, cy)
    dash.lineTo(right - d / 2 - 10, cy)
    x0, x1 = left + d / 2 + 36, right - d / 2 - 36
    p = skia.Paint(paint(Dark.accent, 0.55 * v, stroke=3))
    p.setPathEffect(skia.DashPathEffect.Make([14.0, 10.0], -((t * 40) % 24)))
    c.drawPath(dash, p)
    period = 2.4
    u = ((t - CARD_AT[2] - 1.4) % period) / 1.6
    if t > CARD_AT[2] + 1.4 and u <= 1:
        e = EASE_IO(u)
        px = lerp(x0, x1, e)
        fade = clamp(u / 0.1) * clamp((1 - u) / 0.15)
        for k in range(1, 14):
            bx = lerp(x0, x1, max(0.0, e - k * 0.014))
            c.drawCircle(bx, cy, max(1.0, 6.0 - k * 0.4), paint(Dark.accent, 0.35 * (1 - k / 14) * v * fade))
        glow(c, px, cy, 40, Dark.accent, 0.5 * v * fade)
        rrect(c, px - 23, cy - 16, 46, 32, 16, paint("121A5C", v * fade))
        rrect(c, px - 23, cy - 16, 46, 32, 16, paint(Dark.accent, v * fade, stroke=2.2))
        icon(c, "credit-card", px, cy, 19, Dark.accent, v * fade, 2.2)
    badge(c, "server", left, cy, d, Dark, v, filled=True)
    pulse = 0.5 + 0.5 * math.sin((t - CARD_AT[2]) * 2.4)
    c.drawCircle(right, cy, d / 2 + 8 + 6 * pulse, paint(Dark.accent, 0.12 * v, blur=10))
    ring = skia.Paint(paint(Dark.accent, 0.8 * v, stroke=2.2))
    ring.setPathEffect(skia.DashPathEffect.Make([8.0, 7.0], 0.0))
    c.drawCircle(right, cy, d / 2, ring)
    icon(c, "landmark", right, cy, d * 0.5, Dark.accent, v, 2.0)
    for nx, label in zip((left, right), T["next_nodes"]):
        text(c, label, nx, cy + d / 2 + 36, "label", 21, Dark.text2, v, align="c")


def scene(c, t):
    background(c, Dark, t, focus=(960, 300))
    rise(c, T["kicker"], COLUMN_X, 150, t, 0.3, "label", 22, Dark.ink, out=END, tracking=0.16)
    for i, fill in enumerate((_working, _tuning, _next)):
        geo = _card(c, t, i)
        if geo:
            fill(c, t, geo)
    rise(c, T["asof"], COLUMN_X, 950, t, 3.0, "text", 24, Dark.text3, out=END)
