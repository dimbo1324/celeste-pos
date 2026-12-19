"""The terminal app's screens (720x1280), redrawn from the app's design; every string comes from the texts file."""
import skia

from .base import (SCALE, TEXTS, appear, check_mark, clamp, draw_image, glow, icon, image, land, linear, measure, paint,
                   rgb, rrect, text, wrap)
from .head import head

A = TEXTS["app"]


class Skin:
    def __init__(self, name):
        self.name = name
        if name == "light":
            self.bg = ["F7F8FB", "EAF2FB", "E7E5F6"]
            self.text, self.text2, self.accent = "0B1258", "5F6577", "0A62F0"
            self.card, self.card_a, self.line, self.key = "FFFFFF", 0.82, "DCE1EE", "FFFFFF"
            self.ok, self.warn, self.button, self.on_button = "0E8F5B", "B26A00", ["0A62F0", "0B1258"], "FFFFFF"
        elif name == "dark":
            self.bg = ["13245E", "080B30", "171566"]
            self.text, self.text2, self.accent = "FFFFFF", "C6D0F5", "8FD8FF"
            self.card, self.card_a, self.line, self.key = "8FD8FF", 0.09, "5A74B4", "8FD8FF"
            self.ok, self.warn, self.button, self.on_button = "3DDC97", "FFC15E", ["8FD8FF", "1D7BFF"], "0B1258"
        else:
            self.bg = ["EEF3FF", "F4F6FA", "E9EDF4"]
            self.text, self.text2, self.accent = "0B1220", "475166", "2A6AE8"
            self.card, self.card_a, self.line, self.key = "FFFFFF", 0.9, "CDD3DF", "FFFFFF"
            self.ok, self.warn, self.button, self.on_button = "0E8F5B", "C98A00", ["2A6AE8", "1843B8"], "FFFFFF"

    @property
    def dark(self):
        return self.name == "dark"


def _backdrop(c, s):
    c.drawRect(skia.Rect.MakeWH(720, 1280), paint(shader=linear((0, 0), (480, 1280), s.bg)))
    glow(c, 180, 80, 560, "8FD8FF" if not s.dark else "3A8EF8", 0.22)


def _panel(c, s, x, y, w, h, r, a=1.0, line=True, boost=0.0):
    rrect(c, x, y, w, h, r, paint(s.card, min(1, s.card_a + boost) * a))
    if line:
        rrect(c, x + 1, y + 1, w - 2, h - 2, r, paint(s.line, 0.9 * a, stroke=2))


def money_parts(cents):
    whole = f"{cents // 100:,}".replace(",", " ")
    return whole, f"{A['decimal']}{cents % 100:02d}"


def _money(c, s, cents, cy, big=150, color=None):
    whole, frac = money_parts(cents)
    w1 = measure(A["currency"], "m800", big * 0.40)
    w2 = measure(whole, "m800", big)
    w3 = measure(frac, "m700", big * 0.46)
    x = 360 - (w1 + 20 + w2 + w3) / 2
    text(c, A["currency"], x, cy, "m800", big * 0.40, s.accent)
    text(c, whole, x + w1 + 20, cy, "m800", big, color or s.text)
    text(c, frac, x + w1 + 20 + w2, cy, "m700", big * 0.46, s.text2)


def _gear(c, x, y, color):
    for i in range(8):
        c.save()
        c.rotate(i * 45, x, y)
        rrect(c, x - 5, y - 24, 10, 12, 3, paint(color))
        c.restore()
    c.drawCircle(x, y, 13, paint(color, stroke=9))


def _backspace(c, x, y, color, s):
    p = skia.Path()
    p.moveTo(x - 34, y)
    p.lineTo(x - 14, y - 21)
    p.lineTo(x + 28, y - 21)
    p.quadTo(x + 34, y - 21, x + 34, y - 15)
    p.lineTo(x + 34, y + 15)
    p.quadTo(x + 34, y + 21, x + 28, y + 21)
    p.lineTo(x - 14, y + 21)
    p.close()
    c.drawPath(p, paint(color))
    bg = paint(s.bg[1], stroke=5)
    c.drawLine(x - 4, y - 8, x + 14, y + 10, bg)
    c.drawLine(x + 14, y - 8, x - 4, y + 10, bg)


KEYS = [["1", "2", "3"], ["4", "5", "6"], ["7", "8", "9"], ["00", "0", "x"]]


def entry(c, skin="light", cents=0, pressed=None, press=0.0, breathe=0.0, button_press=0.0, label=None):
    s = Skin(skin)
    _backdrop(c, s)
    img = image("logo/celeste-logo-horizontal-on-dark-512.png" if s.dark else
                "logo/celeste-logo-horizontal-color-512.png").withDefaultMipmaps()
    draw_image(c, img, 34, 44, 64 * 1520 / 512, 64)
    c.drawCircle(640, 72, 46, paint(s.card, s.card_a))
    _gear(c, 640, 72, s.text)
    _panel(c, s, 33, 146, 654, 312, 56)
    rrect(c, 498, 190, 156, 62, 31, paint(s.line, 0.9, stroke=2))
    text(c, A["code"], 552, 231, "m800", 24, s.accent, align="c")
    icon(c, "arrow-left-right", 616, 221, 28, s.accent, width=2.4)
    _money(c, s, cents, 392)
    for r, row in enumerate(KEYS):
        for k, key in enumerate(row):
            x, y = 33 + k * 226, 486 + r * 160
            on = press if pressed == key else 0.0
            _panel(c, s, x, y, 204, 138, 42, boost=0.1 * on)
            if on > 0:
                rrect(c, x, y, 204, 138, 42, paint("8FD8FF", 0.55 * on))
            if key == "x":
                _backspace(c, x + 102, y + 69, s.text2, s)
            else:
                text(c, key, x + 102, y + 88, "m700", 54, s.text, align="c")
    scale = 1 - 0.02 * button_press
    c.save()
    c.translate(360, 1192)
    c.scale(scale, scale)
    c.translate(-360, -1192)
    enabled = cents > 0
    if enabled and breathe > 0:
        rrect(c, 33 - 8 * breathe, 1128 - 8 * breathe, 654 + 16 * breathe, 128 + 16 * breathe, 46,
              paint("8FD8FF", 0.9 * breathe, blur=24))
    if enabled:
        rrect(c, 33, 1128, 654, 128, 40, paint(shader=linear((33, 1128), (687, 1256), s.button)))
        fg = s.on_button
    else:
        _panel(c, s, 33, 1128, 654, 128, 40)
        fg = s.text2
    label = label or A["pay"]
    size = 40 if measure(label, "m700", 40) < 480 else 34
    width = 44 + 14 + measure(label, "m700", size)
    x0 = 360 - width / 2
    icon(c, "smile", x0 + 22, 1192, 44, fg, width=2.2)
    text(c, label, x0 + 58, 1206, "m700", size, fg)
    c.restore()


CHIP_GLYPHS = ("arrow-left-right", "sun-moon", "shield-check", "smile")


def _chip(c, s, x, glyph, value, label, on, t_since):
    col = s.ok if on else s.line
    _panel(c, s, x, 1118, 154, 128, 26, line=False)
    rrect(c, x + 1, 1119, 152, 126, 26, paint(col, 0.95 if on else 0.8, stroke=2.4))
    icon(c, glyph, x + 77, 1148, 30, s.ok if on else s.text2, width=2.2)
    text(c, value if on else "…", x + 77, 1198, "m800", 27, s.text if on else s.text2, align="c")
    size = 20 if measure(label, "m500", 20) < 140 else 17
    text(c, label, x + 77, 1229, "m500", size, s.text2, align="c")
    if on:
        u = land(t_since, 0.0, 0.45)
        c.drawCircle(x + 146, 1121, 17 * u, paint(s.ok))
        check_mark(c, x + 146, 1121, 20 * u, "FFFFFF", 1.0, appear(t_since, 0.08, 0.35), 3.4)


def scan(c, skin="light", phase="look", t=0.0, chips=(-1, -1, -1, -1), ring=0.0, smile=0.0, face=1.0, scanline=None,
         yaw=0.0):
    """chips: seconds since each check passed, or a negative number while pending."""
    s = Skin(skin)
    _backdrop(c, s)
    c.drawCircle(72, 72, 46, paint(s.card, s.card_a))
    icon(c, "x", 72, 72, 44, s.text)
    _panel(c, s, 33, 140, 654, 86, 43)
    text(c, A["total"].upper(), 66, 195, "m700", 24, s.text2, tracking=0.08)
    whole, frac = money_parts(5500)
    x = 66 + measure(A["total"].upper(), "m700", 24, 0.08) + 22
    text(c, A["currency"], x, 196, "m800", 26, s.accent)
    text(c, whole + frac, x + measure(A["currency"], "m800", 26) + 10, 200, "m800", 46, s.text)
    c.drawCircle(646, 183, 9, paint(s.ok if phase == "confirmed" else s.accent))
    cx, cy, rx, ry = 360, 590, 250, 322
    oval = skia.Rect.MakeLTRB(cx - rx, cy - ry, cx + rx, cy + ry)
    c.drawOval(oval, paint("0B1258" if s.dark else "DCE6F8", 0.55 if s.dark else 0.85))
    c.save()
    clip = skia.Path()
    clip.addOval(oval)
    c.clipPath(clip, True)
    if face > 0:
        head(c, cx, cy - 36, 3.25, yaw=yaw, smile=smile, a=face, color="8FD8FF" if s.dark else "0A62F0",
             fill="3A8EF8" if s.dark else "7899C5", point_color="FFFFFF" if s.dark else "0B1258")
    if scanline is not None:
        y = cy - ry + 2 * ry * scanline
        c.drawRect(skia.Rect.MakeLTRB(cx - rx, y - 60, cx + rx, y),
                   paint(shader=linear((0, y - 60), (0, y), [rgb("8FD8FF", 0), rgb("8FD8FF", 0.45)])))
        c.drawLine(cx - rx, y, cx + rx, y, paint("FFFFFF", 0.9, stroke=3))
    c.restore()
    done = phase == "confirmed"
    col = s.ok if done else s.accent
    c.drawOval(oval, paint(s.line, 0.7, stroke=6))
    if ring > 0:
        c.drawArc(oval, -90 - 180 * ring, 360 * ring, False, paint(col, 0.55, stroke=14, blur=10))
        c.drawArc(oval, -90 - 180 * ring, 360 * ring, False, paint(col, 1.0, stroke=8))
    for x, y, dx, dy in ((70, 248, 1, 1), (650, 248, -1, 1), (70, 934, 1, -1), (650, 934, -1, -1)):
        p = skia.Path()
        p.moveTo(x, y + 44 * dy)
        p.lineTo(x, y + 6 * dy)
        p.quadTo(x, y, x + 6 * dx, y)
        p.lineTo(x + 44 * dx, y)
        c.drawPath(p, paint(col, 0.95, stroke=6))
    title, sub = A[phase]
    color = {"smile": s.warn, "confirmed": s.ok}.get(phase, s.text)
    size = 36 if measure(title, "m800", 36) < 640 else 31
    text(c, title, 360, 1022, "m800", size, color, align="c")
    for i, line in enumerate(wrap(sub, "m500", 24, 620)[:2]):
        text(c, line, 360, 1060 + i * 30, "m500", 24, s.text2, align="c")
    if phase in ("analysing", "smile", "confirmed") or max(chips) >= 0:
        for i, ((label, value), since) in enumerate(zip(A["chips"], chips)):
            _chip(c, s, 33 + i * 167, CHIP_GLYPHS[i], value, label, since >= 0, since)


def success(c, skin="light", t=0.0):
    """t is seconds since the approval."""
    s = Skin(skin)
    _backdrop(c, s)
    u = land(t, 0.0, 0.6)
    glow(c, 360, 330, 300, s.ok, 0.20 * clamp(u))
    for k in range(2):
        v = clamp((t - 0.1 - k * 0.28) / 1.1)
        if 0 < v < 1:
            c.drawCircle(360, 330, 110 + 170 * v, paint(s.ok, 0.5 * (1 - v), stroke=4))
    c.drawCircle(360, 330, 188, paint(s.ok, 0.18, stroke=2))
    c.drawCircle(360, 330, 118 * u, paint(s.ok, 0.16))
    check_mark(c, 360, 330, 128, s.ok, 1.0, appear(t, 0.12, 0.55), 20)
    text(c, A["paid"], 360, 604, "m800", 62, s.ok, a=appear(t, 0.2, 0.5), align="c")
    _money(c, s, 5500, 756, big=124)
    text(c, A["ref"], 360, 830, "m500", 30, s.text2, align="c")
    _panel(c, s, 33, 1000, 654, 108, 36)
    text(c, A["void"], 360, 1067, "m700", 34, s.text, align="c")
    rrect(c, 33, 1134, 654, 108, 36, paint(shader=linear((33, 1134), (687, 1242), s.button)))
    text(c, A["new"], 360, 1201, "m700", 34, s.on_button, align="c")


def screen_image(draw, **kw):
    """The app screen at the film's scale, so it stays sharp on a 4K terminal."""
    surface = skia.Surface(int(round(720 * SCALE)), int(round(1280 * SCALE)))
    c = surface.getCanvas()
    c.scale(SCALE, SCALE)
    draw(c, **kw)
    return surface.makeImageSnapshot().withDefaultMipmaps()
