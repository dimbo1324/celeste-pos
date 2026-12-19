"""Scene 7: Celeste fits into the bank's infrastructure (30 s, light, flat and precise). Each step lights the
part it talks about: the server, its small size, the open-source parts, then the bank's own look on the
terminals (a dark theme and the app's three languages)."""
import math
from functools import lru_cache

import skia

from . import device, ui
from .base import (EASE_IO, TEXTS, Light, appear, arrival, background, badge, card, clamp, glow, header, icon, land,
                   linear, measure, paint, ramp, rgb, rrect, steps_block, text, trimmed, window, wrap)
from .head import head

T = TEXTS["s07"]
STEP_AT = (1.4, 8.0, 15.0, 22.0)
END = 28.5
TILLS = (610.0, 300.0, 280.0, 240.0)
CABINET = (610.0, 600.0, 280.0, 210.0)
CORE = (1090.0, 330.0, 340.0, 380.0)
BRIDGE = (1580.0, 400.0, 240.0, 240.0)
PERIMETER = (1000.0, 262.0, 1850.0, 880.0)
DARK_AT = (22.8, 23.4)
LANGS = ("EN", "ES", "RU")


@lru_cache(maxsize=2)
def _mini_screen(skin):
    return ui.screen_image(ui.entry, skin=skin, cents=5500)


def _curve(x0, y0, x1, y1):
    p = skia.Path()
    p.moveTo(x0, y0)
    mx = (x0 + x1) / 2
    p.cubicTo(mx, y0, mx, y1, x1, y1)
    return p


def _paths():
    cx, cy = CORE[0], CORE[1] + CORE[3] / 2
    return [_curve(TILLS[0] + TILLS[2], TILLS[1] + TILLS[3] / 2, cx, cy - 70),
            _curve(CABINET[0] + CABINET[2], CABINET[1] + CABINET[3] / 2, cx, cy + 70),
            _curve(CORE[0] + CORE[2], cy, BRIDGE[0], BRIDGE[1] + BRIDGE[3] / 2)]


def _wires(c, t):
    drawn = ramp(t, 0.9, 2.0)
    if drawn <= 0:
        return
    for p in _paths():
        c.drawPath(p, trimmed(paint(Light.wire, 1.0, stroke=3), drawn))
    x0 = PERIMETER[0]
    for p in _paths()[:2]:
        m = skia.PathMeasure(p, False)
        lo, hi = 0.0, m.getLength()
        for _ in range(24):
            mid = (lo + hi) / 2
            if m.getPosTan(mid)[0].x() < x0:
                lo = mid
            else:
                hi = mid
        y = m.getPosTan(lo)[0].y()
        c.drawCircle(x0, y, 6.5 * drawn, paint("FFFFFF"))
        c.drawCircle(x0, y, 6.5 * drawn, paint("0A62F0", 0.6, stroke=2))


def _packets(c, t, path, starts, glyph, color="0A62F0", dur=1.3):
    """Pills with an icon that ride `path`, one per start time, each with a fading trail."""
    m = skia.PathMeasure(path, False)
    length = m.getLength()
    for at in starts:
        u = (t - at) / dur
        if not 0 <= u <= 1:
            continue
        e = EASE_IO(u)
        a = clamp(u / 0.12) * clamp((1 - u) / 0.12)
        for k in range(1, 16):
            back = e - k * 0.012
            if back <= 0:
                break
            pos = m.getPosTan(length * back)[0]
            c.drawCircle(pos.x(), pos.y(), max(1.0, 6.0 - k * 0.35), paint(color, 0.4 * (1 - k / 16) * a))
        pos = m.getPosTan(length * e)[0]
        x, y = pos.x(), pos.y()
        glow(c, x, y, 40, color, 0.45 * a)
        rrect(c, x - 23, y - 16, 46, 32, 16, paint("FFFFFF", a))
        rrect(c, x - 23, y - 16, 46, 32, 16, paint(color, a, stroke=2.2))
        icon(c, glyph, x, y, 19, color, a, 2.2)


def _tills(c, t, lit):
    u = land(t, 0.5, 0.8)
    if u <= 0:
        return
    a = clamp(u)
    x, y, w, h = TILLS
    x -= (1 - min(u, 1.02)) * 160
    if lit > 0:
        rrect(c, x - 6, y - 6, w + 12, h + 12, 36, paint("0A62F0", 0.22 * lit * a, blur=18))
    card(c, x, y, w, h, 30, Light, a)
    if lit > 0:
        rrect(c, x + 1.2, y + 1.2, w - 2.4, h - 2.4, 29, paint("0A62F0", lit * a, stroke=2.4))
    for i in range(3):
        tx = x + w / 2 + (i - 1) * 78
        device.terminal(c, tx, y + 104, 150, 6.0, _mini_screen("light"), "light", a=a, shadow=False)
        if i == 1:
            dark = ramp(t, DARK_AT[0], DARK_AT[0] + 0.6)
            if dark > 0:
                device.terminal(c, tx, y + 104, 150, 6.0, _mini_screen("dark"), "light", a=a * dark, shadow=False)
    text(c, T["inputs"][0], x + w / 2, y + h - 28, "semi", 28, Light.text, a, align="c")


def _languages(c, t):
    x, y, w, _ = TILLS
    chip_w, gap = 62.0, 12.0
    left = x + w / 2 - (3 * chip_w + 2 * gap) / 2
    for i, code in enumerate(LANGS):
        v = land(t, DARK_AT[1] + i * 0.3, 0.6)
        if v <= 0:
            continue
        a = clamp(v)
        cx = left + i * (chip_w + gap)
        cy = y - 52 + (1 - min(v, 1.0)) * 10
        rrect(c, cx, cy, chip_w, 34, 17, paint("FFFFFF", a))
        rrect(c, cx, cy, chip_w, 34, 17, paint("0A62F0", 0.7 * a, stroke=1.6))
        text(c, code, cx + chip_w / 2, cy + 23, "label", 17, Light.ink, a, align="c", tracking=0.06)


def _cabinet(c, t, lit):
    u = land(t, 0.7, 0.8)
    if u <= 0:
        return
    a = clamp(u)
    x, y, w, h = CABINET
    x -= (1 - min(u, 1.02)) * 160
    dark = ramp(t, DARK_AT[0] + 0.3, DARK_AT[0] + 0.9)
    if lit > 0:
        rrect(c, x - 6, y - 6, w + 12, h + 12, 36, paint("0A62F0", 0.22 * lit * a, blur=18))
    card(c, x, y, w, h, 30, Light, a)
    if lit > 0:
        rrect(c, x + 1.2, y + 1.2, w - 2.4, h - 2.4, 29, paint("0A62F0", lit * a, stroke=2.4))
    cx = x + w / 2
    rrect(c, cx - 64, y + 34, 128, 84, 9, paint("0B1258", a))
    screen = ["F4F8FE", "DCE8F8"]
    rrect(c, cx - 58, y + 40, 116, 72, 5, paint(shader=linear((x, y + 40), (x, y + 112), screen), a=a))
    if dark > 0:
        rrect(c, cx - 58, y + 40, 116, 72, 5, paint(shader=linear((x, y + 40), (x, y + 112), ["1B2A86", "0B1258"]),
                                                     a=a * dark))
    icon(c, "landmark", cx, y + 76, 36, Light.accent, a * (1 - dark), 2.0)
    icon(c, "landmark", cx, y + 76, 36, "8FD8FF", a * dark, 2.0)
    rrect(c, cx - 84, y + 118, 168, 12, 6, paint("AEB6C8", a))
    text(c, T["inputs"][1], cx, y + h - 34, "semi", 28, Light.text, a, align="c")


def _perimeter(c, t, lit):
    drawn = ramp(t, 0.6, 1.9)
    if drawn <= 0:
        return
    x0, y0, x1, y1 = PERIMETER
    p = skia.Path()
    p.addRoundRect(skia.Rect.MakeLTRB(x0, y0, x1, y1), 46, 46)
    if lit > 0:
        c.drawPath(p, paint("0A62F0", 0.10 * lit, stroke=26, blur=16))
        c.save()
        c.clipPath(p, True)
        c.drawRect(skia.Rect.MakeLTRB(x0, y0, x1, y1), paint("8FD8FF", 0.10 * lit))
        c.restore()
    c.drawPath(p, trimmed(paint("0A62F0", 0.16, stroke=10, blur=8), drawn))
    c.drawPath(p, trimmed(paint("0A62F0", 0.55 + 0.3 * lit, stroke=2), drawn))
    label = T["core"][1]
    w = measure(label, "label", 19, 0.04) + 64
    cx = (x0 + x1) / 2
    rrect(c, cx - w / 2, y0 - 18, w, 36, 18, paint("EAF2FB", drawn))
    rrect(c, cx - w / 2, y0 - 18, w, 36, 18, paint("0A62F0", 0.5 * drawn, stroke=1.5))
    icon(c, "lock", cx - w / 2 + 24, y0, 16, Light.accent, drawn, 2.2)
    text(c, label, cx - w / 2 + 42, y0 + 7, "label", 19, Light.ink, drawn, tracking=0.04)


def _core(c, t, glow_k, open_lit):
    u = land(t, 0.8, 0.9)
    if u <= 0:
        return
    a = clamp(u)
    x, y, w, h = CORE
    if glow_k > 0:
        rrect(c, x - 10, y - 10, w + 20, h + 20, 46, paint("0A62F0", 0.25 * glow_k * a, blur=24))
    rrect(c, x + 8, y + 30, w - 16, h - 14, 40, paint("0B1258", 0.12 * a, blur=30))
    rrect(c, x, y, w, h, 40, paint(shader=linear((x, y), (x + w, y + h), ["1B2A86", "0B1258", "0E0B3E"]), a=a))
    rrect(c, x + 1, y + 1, w - 2, h - 2, 39, paint(shader=linear((x, y), (x + w, y + h), [rgb("8FD8FF", 0.7), rgb("1D7BFF", 0.2)]),
                                                     a=a, stroke=2))
    glow(c, x + w / 2, y + 130, 160, "1D7BFF", 0.35 * a)
    head(c, x + w / 2, y + 128, 0.82, yaw=8 * math.sin(t * 0.6), a=a, color="8FD8FF", fill="3A8EF8",
         point_color="FFFFFF", shoulders=False)
    text(c, T["core"][0], x + w / 2, y + 268, "semi", 42, "FFFFFF", a, align="c")
    chips = T["modules"]
    size = 17.0
    while sum(measure(s, "text", size) + 26 for s in chips) + 8 * (len(chips) - 1) > w - 24 and size > 12:
        size -= 0.5
    widths = [measure(s, "text", size) + 26 for s in chips]
    cx = x + w / 2 - (sum(widths) + 8 * (len(chips) - 1)) / 2
    for i, (s, cw) in enumerate(zip(chips, widths)):
        lit = open_lit[i]
        if lit > 0:
            rrect(c, cx - 3, y + 297, cw + 6, 38, 19, paint("8FD8FF", 0.35 * lit * a, blur=8))
        rrect(c, cx, y + 300, cw, 32, 16, paint("8FD8FF", (0.14 + 0.3 * lit) * a))
        if lit > 0:
            rrect(c, cx, y + 300, cw, 32, 16, paint("8FD8FF", lit * a, stroke=1.6))
        text(c, s, cx + cw / 2, y + 322, "text", size, "C6D0F5" if lit < 0.5 else "FFFFFF", a, align="c")
        cx += cw + 8


def _server_badge(c, t, lit):
    v = appear(t, 1.3, 0.7)
    if v <= 0:
        return
    label = T["server_badge"]
    w = measure(label, "label", 19) + 70
    x, y = CORE[0] + CORE[2] / 2 - w / 2, CORE[1] + CORE[3] + 46
    if lit > 0:
        rrect(c, x - 6, y - 6, w + 12, 56, 28, paint("0A62F0", 0.25 * lit * v, blur=14))
    card(c, x, y, w, 44, 22, Light, v, shadow=0.6)
    if lit > 0:
        rrect(c, x + 1, y + 1, w - 2, 42, 21, paint("0A62F0", lit * v, stroke=2.2))
    icon(c, "cpu", x + 28, y + 22, 22, Light.accent, v, 2.0)
    text(c, label, x + 48, y + 29, "label", 19, Light.text, v)


def _bridge(c, t, lit):
    u = land(t, 1.2, 0.8)
    if u <= 0:
        return
    a = clamp(u)
    x, y, w, h = BRIDGE
    if lit > 0:
        rrect(c, x - 6, y - 6, w + 12, h + 12, 36, paint("0A62F0", 0.22 * lit * a, blur=18))
    card(c, x, y, w, h, 30, Light, a)
    if lit > 0:
        rrect(c, x + 1.2, y + 1.2, w - 2.4, h - 2.4, 29, paint("0A62F0", lit * a, stroke=2.4))
    badge(c, "landmark", x + w / 2, y + 62, 72, Light, a, filled=lit > 0.5)
    size = 24.0
    while len(wrap(T["bank"][0], "semi", size, w - 30)) > 2 and size > 15:
        size -= 0.5
    for i, line in enumerate(wrap(T["bank"][0], "semi", size, w - 30)[:2]):
        text(c, line, x + w / 2, y + 136 + i * (size + 6), "semi", size, Light.text, a, align="c")
    text(c, T["bank"][1], x + w / 2, y + h - 22, "text", 17, Light.text2, a, align="c")


def scene(c, t):
    background(c, Light, t, focus=(1450, 120))
    s1, s2, s3, s4 = STEP_AT
    lit_perimeter = window(t, s1 + 0.2, s2 - 0.3, 0.6, 0.6)
    lit_server = window(t, s2 + 0.4, s3 - 0.3, 0.5, 0.5)
    open_lit = [window(t, s3 + 0.5 + i * 0.5, s4 - 0.3, 0.4, 0.5) for i in range(3)]
    lit_look = window(t, s4 + 0.4, END, 0.5, 0.5)
    sends = [s1 + 0.8 + k * 1.8 for k in range(3)] + [s4 + 2.0 + k * 1.8 for k in range(2)]
    _perimeter(c, t, lit_perimeter)
    _wires(c, t)
    paths = _paths()
    if t > 1.6:
        _packets(c, t, paths[0], sends, "scan-face")
        _packets(c, t, paths[1], [at + 0.6 for at in sends[:2]], "user-plus")
        _packets(c, t, paths[2], [at + 1.4 for at in sends], "credit-card")
    pulse = max(arrival(t, at + 1.3, 0.7) for at in sends)
    _tills(c, t, max(lit_look, 0.0))
    _languages(c, t)
    _cabinet(c, t, lit_look)
    _core(c, t, max(lit_perimeter, 0.6 * pulse), open_lit)
    _server_badge(c, t, lit_server)
    _bridge(c, t, max(arrival(t, at + 2.7, 0.8) for at in sends))
    header(c, t, T["kicker"], T["title"], 0.6, Light, out=END)
    steps_block(c, t, T["steps"], STEP_AT, END, Light, y=470, width=440, title_size=46, body_size=30, numeral_size=160)
