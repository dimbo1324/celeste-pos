"""Chapter 8, privacy (30 s, dark): a camera frame becomes a face template and is deleted; the template
is linked to a pseudonymous ID, not a name; the audit log grows as a chain of records, signed every
hour. The template squares are a picture of the idea, not real template values."""
import math

import skia

from .base import (COLUMN_X, EASE_IO, TEXTS, Dark, appear, arrival, background, card, clamp, flow, glow, icon, land, lerp,
                   paint, rgb, rise, rrect, steps_block, text, tick, vanish, window)
from .head import head

T = TEXTS["privacy"]
L = T["labels"]
STEP_AT = (1.0, 10.0, 19.5)
END = 29.0
FRAME = (1060.0, 170.0, 320.0, 400.0)
TEMPLATE = (1550.0, 250.0, 260.0, 260.0)
ID_GAP, ID_W = 110.0, 300.0
DISSOLVE = (6.4, 8.2)
CHAIN_Y = 760.0


def _rand(k):
    return (math.sin(k * 12.9898) * 43758.5453) % 1.0


def _frame(c, t):
    x, y, w, h = FRAME
    a = appear(t, 0.8, 0.8) * vanish(t, 19.0, 0.6)
    if a <= 0.003:
        return
    gone = clamp((t - DISSOLVE[0]) / (DISSOLVE[1] - DISSOLVE[0]))
    text(c, L["frame"], x, y - 18, "label", 22, Dark.text2, a * (1 - gone))
    cols, rows = 10, 12
    tw, th = w / cols, h / rows
    layer = skia.Surface(int(w * 2), int(h * 2))
    lc = layer.getCanvas()
    lc.scale(2, 2)
    lc.drawRect(skia.Rect.MakeWH(w, h), paint(shader=skia.GradientShader.MakeLinear(
        [skia.Point(0, 0), skia.Point(w, h)], [rgb("2A3F8E"), rgb("0E1650")])))
    head(lc, w / 2, h * 0.47, 1.55, yaw=4 * math.sin(t * 0.8), a=1.0, color="8FD8FF", fill="3A8EF8")
    scan = ((t - 1.2) * 0.45) % 1.0
    lc.drawRect(skia.Rect.MakeXYWH(0, scan * h - 30, w, 30), paint(shader=skia.GradientShader.MakeLinear(
        [skia.Point(0, scan * h - 30), skia.Point(0, scan * h)], [rgb("8FD8FF", 0), rgb("8FD8FF", 0.45)])))
    img = layer.makeImageSnapshot()
    for r in range(rows):
        for q in range(cols):
            k = r * cols + q
            life = clamp(gone * 1.6 - _rand(k) * 0.6)
            if life >= 1:
                continue
            src = skia.Rect.MakeXYWH(q * tw * 2, r * th * 2, tw * 2, th * 2)
            dx = (_rand(k + 99) - 0.5) * 120 * life
            dy = -60 * life - 40 * _rand(k + 7) * life
            dst = skia.Rect.MakeXYWH(x + q * tw + dx, y + r * th + dy, tw * (1 - 0.6 * life), th * (1 - 0.6 * life))
            p = skia.Paint(AntiAlias=True)
            p.setAlphaf(a * (1 - life))
            c.drawImageRect(img, src, dst, skia.SamplingOptions(), p)
    rrect(c, x, y, w, h, 18, paint(Dark.accent, 0.55 * a * (1 - gone), stroke=2))
    deleted = window(t, DISSOLVE[1] - 0.4, 10.0, 0.5, 0.4)
    if deleted > 0:
        c.drawCircle(x + 34, y + h / 2, 18, paint(Dark.bad, deleted))
        c.drawLine(x + 27, y + h / 2 - 7, x + 41, y + h / 2 + 7, paint("070A2E", deleted, stroke=3.5))
        c.drawLine(x + 41, y + h / 2 - 7, x + 27, y + h / 2 + 7, paint("070A2E", deleted, stroke=3.5))
        text(c, L["deleted"], x + 64, y + h / 2 + 9, "label", 26, Dark.text, deleted)


def _template(c, t):
    a = appear(t, 4.2, 0.8) * vanish(t, END, 0.45)
    if a <= 0.003:
        return
    x0, y0, w, h = TEMPLATE
    move = clamp((t - 10.6) / 1.4)
    e = move * move * (3 - 2 * move)
    x, y = lerp(x0, 1150, e), lerp(y0, 250, e)
    if t < 10.6:
        stream = window(t, 4.2, 9.0, 0.3, 0.6)
        fx, fy = FRAME[0] + FRAME[2] + 14, FRAME[1] + FRAME[3] / 2
        flow(c, (fx, fy), (x0 - 16, fy), t, 4.3, 0.8, Dark.accent, stream, width=3.5)
        if t > 5.1:
            for k in range(3):
                u = ((t - 5.1) * 0.8 + k / 3) % 1.0
                px = lerp(fx, x0 - 16, EASE_IO(u))
                glow(c, px, fy, 22, Dark.accent, 0.7 * stream * (1 - abs(u - 0.5) * 1.8))
                c.drawCircle(px, fy, 5, paint("FFFFFF", stream * (1 - abs(u - 0.5) * 1.8)))
    pulse = arrival(t, 5.1, 0.8)
    if pulse > 0:
        rrect(c, x - 6 - 6 * pulse, y - 4 - 4 * pulse, w + 12 + 12 * pulse, h + 8 + 8 * pulse, 30,
              paint(Dark.accent, 0.5 * pulse * a, stroke=2.4))
    glow(c, x + w / 2, y + h / 2, 260, Dark.glow, 0.35 * a)
    card(c, x, y, w, h, 24, Dark, a, shadow=0.7)
    text(c, L["template"], x, y - 22, "label", 22, Dark.text2, a)
    n = 8
    cell = (w - 48) / n
    for r in range(n):
        for q in range(n):
            k = r * n + q
            on = appear(t, 5.1 + k * 0.012, 0.3)
            v = 0.25 + 0.75 * _rand(k + 3)
            rrect(c, x + 24 + q * cell + 3, y + 24 + r * cell + 3, cell - 6, cell - 6, 5,
                  paint("5FD3FF" if v > 0.6 else "1D7BFF", a * on * (0.25 + 0.65 * v)))
    _identity(c, t, x, y, w, h)


def _identity(c, t, x, y, w, h):
    a = window(t, 12.2, 19.0, 0.6, 0.5)
    if a <= 0.003:
        return
    cx = x + w + ID_GAP
    cy = y + h / 2
    flow(c, (x + w + 10, cy), (cx - 8, cy), t, 12.2, 0.7, Dark.accent, a, width=3.5)
    v = a * appear(t, 12.85, 0.5)
    if v <= 0.003:
        return
    pulse = arrival(t, 12.85, 0.8)
    if pulse > 0:
        rrect(c, cx - 8 * pulse, cy - 40 - 8 * pulse, ID_W + 16 * pulse, 80 + 16 * pulse, 40 + 8 * pulse,
              paint(Dark.accent, 0.5 * pulse, stroke=2.4))
    card(c, cx, cy - 40, ID_W, 80, 40, Dark, v, shadow=0.5, border=Dark.accent)
    icon(c, "fingerprint", cx + 44, cy, 30, Dark.accent, v, 2.2)
    text(c, L["id"], cx + 80, cy + 10, "label", 27, Dark.text, v)
    b = window(t, 14.0, 19.0, 0.6, 0.5)
    if b > 0:
        card(c, cx, cy + 70, ID_W, 70, 35, Dark, b, shadow=0.3)
        icon(c, "user-x", cx + 44, cy + 105, 28, Dark.text3, b, 2.0)
        text(c, L["noname"], cx + 80, cy + 114, "text", 25, Dark.text3, b)


def _chain(c, t):
    a = window(t, 19.8, END, 0.6, 0.45)
    if a <= 0.003:
        return
    count = int(clamp((t - 19.8) / 1.05, 0, 8)) + 1
    w, gap = 140.0, 64.0
    shift = max(0, count - 5) * (w + gap)
    slide = clamp(((t - 19.8) / 1.05) % 1.0 / 0.35)
    x0 = 1060.0 - shift + (w + gap) * (1 - slide) * (1 if count > 5 else 0)
    c.save()
    c.clipRect(skia.Rect.MakeLTRB(1000, CHAIN_Y - 140, 1860, CHAIN_Y + 140))
    for k in range(min(count + 1, 9)):
        x = x0 + k * (w + gap)
        born = 19.8 + k * 1.05
        if k and t >= born - 0.5:
            flow(c, (x - gap + 6, CHAIN_Y), (x - 8, CHAIN_Y), t, born - 0.45, 0.45, Dark.accent, a, width=3.5)
        u = land(t, born, 0.5)
        if u <= 0:
            continue
        card(c, x, CHAIN_Y - 70 + (1 - u) * 30, w, 140, 22, Dark, a * u, shadow=0.5)
        icon(c, "lock", x + w / 2, CHAIN_Y - 18 + (1 - u) * 30, 36, Dark.accent, a * u, 2.2)
        text(c, f"#{1041 + k}", x + w / 2, CHAIN_Y + 40 + (1 - u) * 30, "label", 24, Dark.text2, a * u, align="c")
        if k in (3, 7):
            seal = land(t, born + 0.5, 0.5)
            if seal > 0:
                glow(c, x + w - 8, CHAIN_Y - 62, 70, Dark.ok, 0.5 * seal * a)
                tick(c, x + w - 8, CHAIN_Y - 62, 20, Dark.ok, t, born + 0.5, a)
    c.restore()
    text(c, L["signed"], 1060, CHAIN_Y + 120, "label", 24, Dark.ok, a * appear(t, 23.5, 0.5))


def scene(c, t):
    background(c, Dark, t, focus=(1450, 420))
    _frame(c, t)
    _template(c, t)
    _chain(c, t)
    rise(c, T["kicker"], COLUMN_X, 118, t, 0.3, "label", 22, Dark.ink, out=END, tracking=0.16)
    steps_block(c, t, T["items"], STEP_AT, END, Dark, y=470, width=700, title_size=50)
