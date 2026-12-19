"""Scene 6: the client turns on face payment in the bank's web cabinet (15.6 s, light)."""
import json
import math
from functools import lru_cache

import skia

from .base import (EASE_IO, SAMPLING, TEXTS, Light, appear, arrival, background, badge, card, check_mark, clamp, fit, flow,
                   glow, header, icon, land, lerp, linear, measure, paint, quad_matrix, rgb, rrect, steps_block, text, tick,
                   vanish, window)
from .head import head
from .paths import WORK

T = TEXTS["s06"]
S = T["cabinet"]
STEP_AT = (1.6, 5.4, 9.4, 11.6)
END = 15.0
CAMERA_TAP, CAMERA_ON, CAPTURE, CONSENT, CONNECT, CONNECTED = 2.2, 2.6, 4.6, 5.0, 5.3, 8.6
DELETED = 12.6
LAPTOP_K, LAPTOP_LEFT, LAPTOP_TOP = 0.67 / 1.5, 790.0, 196.0
FLOW = ((180.0, "laptop"), (440.0, "landmark"), (700.0, "server"))
FLOW_Y = 850.0
NODE = 74.0
LEG = 1.15
SEND_AT = (5.55, 6.85)
DELETE_AT = (12.0, 13.25)
ARRIVE = ((5.5,), (SEND_AT[0] + LEG, DELETE_AT[0] + LEG), (SEND_AT[1] + LEG, DELETE_AT[1] + LEG))


def _button(c, x, y, w, h, label, a, primary=True, press=0.0, glyph=None):
    if a <= 0.003:
        return
    k = 1 - 0.04 * press
    c.save()
    c.translate(x + w / 2, y + h / 2)
    c.scale(k, k)
    c.translate(-x - w / 2, -y - h / 2)
    if press > 0:
        rrect(c, x - 6, y - 6, w + 12, h + 12, 18, paint("8FD8FF", 0.9 * press * a, blur=12))
    if primary:
        rrect(c, x, y, w, h, 14, paint(shader=linear((x, y), (x + w, y + h), ["0A62F0", "0B1258"]), a=a))
        fg = "FFFFFF"
    else:
        rrect(c, x, y, w, h, 14, paint("FFFFFF", a))
        rrect(c, x + 1, y + 1, w - 2, h - 2, 13, paint("C9D3EA", a, stroke=2))
        fg = "0B1258"
    gap = 30 if glyph else 0
    size = fit(label, "label", 21, w - 36 - gap)
    tx = x + w / 2 - (measure(label, "label", size) + gap) / 2
    if glyph:
        icon(c, glyph, tx + 10, y + h / 2, 22, fg, a, 2.2)
    text(c, label, tx + gap, y + h / 2 + 8, "label", size, fg, a)
    c.restore()


def _tap(t, at):
    return window(t, at - 0.08, at + 0.08, 0.08, 0.3)


def _cabinet(c, t):
    """The bank's web cabinet in a 900x560 page."""
    c.drawRect(skia.Rect.MakeWH(900, 560), paint(shader=linear((0, 0), (900, 560), ["FBFCFF", "EEF3FB"])))
    c.drawRect(skia.Rect.MakeWH(900, 40), paint("E4E9F4"))
    for i, col in enumerate(("F0A3A8", "F2D28A", "9ED8B4")):
        c.drawCircle(24 + i * 22, 20, 7, paint(col))
    rrect(c, 300, 9, 300, 22, 11, paint("FFFFFF"))
    icon(c, "lock", 316, 20, 13, "757A8A", width=2.2)
    rrect(c, 28, 58, 46, 46, 13, paint(shader=linear((28, 58), (74, 104), ["0A62F0", "0B1258"])))
    icon(c, "landmark", 51, 81, 28, "FFFFFF", width=2.0)
    text(c, S["bank"], 88, 91, "semi", 29, "0B1258")
    c.drawCircle(852, 81, 22, paint("DCE4F5"))
    icon(c, "users", 852, 81, 24, "0B1258", width=2.0)
    c.drawLine(28, 124, 872, 124, paint("DCE1EE", stroke=1.5))
    text(c, S["section"], 28, 172, "semi", 34, "0B1258")
    on = appear(t, CAMERA_ON, 0.5)
    shot = appear(t, CAPTURE, 0.4)
    rrect(c, 28, 198, 470, 268, 20, paint(shader=linear((28, 198), (498, 466), ["26305C", "11163A"])))
    c.save()
    c.clipRRect(skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(28, 198, 470, 268), 20, 20), True)
    if on > 0:
        glow(c, 263, 300, 260, "3A8EF8", 0.55 * on)
        head(c, 263, 308, 1.38, yaw=5 * math.sin(t * 0.9), a=on * (1 - 0.65 * shot), color="8FD8FF", fill="3A8EF8")
        oval = skia.Rect.MakeXYWH(263 - 100, 308 - 124, 200, 248)
        c.drawOval(oval, paint("8FD8FF", 0.8 * on * (1 - shot), stroke=2.5))
    else:
        icon(c, "camera", 263, 332, 66, "6B78B0", width=1.6)
    flash = window(t, CAPTURE, CAPTURE + 0.05, 0.05, 0.45)
    if flash > 0:
        c.drawPaint(paint("FFFFFF", 0.9 * flash))
    c.restore()
    _button(c, 28, 486, 228, 52, S["camera"], 1.0, primary=False, press=_tap(t, CAMERA_TAP), glyph="webcam")
    _button(c, 270, 486, 228, 52, S["capture"], 1.0, primary=on > 0.5, press=_tap(t, CAPTURE), glyph="camera")
    done = appear(t, CONNECTED, 0.55)
    card(c, 524, 198, 348, 340, 20, Light, 1.0, shadow=0.5)
    form = 1 - done
    if form > 0.01:
        tickv = appear(t, CONSENT, 0.4)
        rrect(c, 548, 232, 32, 32, 8, paint("0A62F0" if tickv > 0.5 else "FFFFFF", form))
        rrect(c, 548, 232, 32, 32, 8, paint("0A62F0", form, stroke=2.4))
        if tickv > 0:
            check_mark(c, 564, 248, 22, "FFFFFF", form, tickv, 4)
        text(c, S["consent"], 596, 257, "label", fit(S["consent"], "label", 23, 262), "0B1258", form)
        for i, w in enumerate((292, 260, 278, 180)):
            rrect(c, 548, 294 + i * 24, w, 9, 4.5, paint("DCE1EE", form))
        wait = window(t, CONNECT + 0.3, CONNECTED, 0.2, 0.2)
        _button(c, 548, 462, 300, 54, S["connect"], form, press=_tap(t, CONNECT))
        if wait > 0:
            for k in range(3):
                v = 0.5 + 0.5 * math.sin(t * 8 - k * 0.9)
                c.drawCircle(678 + k * 22, 436, 6, paint("0A62F0", (0.3 + 0.6 * v) * wait * form))
    removed = appear(t, DELETED, 0.5)
    on = done * (1 - removed)
    if on > 0:
        u = land(t, CONNECTED, 0.6)
        c.drawCircle(698, 298, 58 * u, paint("0E8F5B", 0.16 * on))
        check_mark(c, 698, 298, 66, "0E8F5B", on, appear(t, CONNECTED + 0.1, 0.5), 10)
        text(c, S["connected"], 698, 404, "semi", 34, "0E8F5B", on, align="c")
        _button(c, 548, 462, 300, 54, S["disconnect"], on, primary=False, press=window(t, 11.9, 12.5, 0.3, 0.5))
    if removed > 0:
        u = land(t, DELETED, 0.6)
        c.drawCircle(698, 298, 58 * u, paint("757A8A", 0.14 * removed))
        icon(c, "user-x", 698, 298, 62, "757A8A", removed, 2.2)
        text(c, S["deleted"], 698, 404, "semi", 30, "4F566B", removed, align="c")
        _button(c, 548, 462, 300, 54, S["connect"], removed, primary=False)


@lru_cache(maxsize=1)
def _model():
    folder = WORK / "laptop"
    info = json.loads((folder / "info.json").read_text())
    return info, skia.Image.open(str(folder / "laptop.png")).makeRasterImage().withDefaultMipmaps()


def _laptop(c, t, a, dy=0.0):
    """The 3D laptop from Blender (laptop3d.py); the cabinet page is mapped onto its screen."""
    info, img = _model()
    k, left, top = LAPTOP_K, LAPTOP_LEFT, LAPTOP_TOP + dy
    c.drawOval(skia.Rect.MakeXYWH(left + 150 * k, top + 1150 * k, 1350 * k, 120 * k), paint("0B1258", 0.16 * a, blur=34))
    p = skia.Paint(AntiAlias=True)
    p.setAlphaf(clamp(a))
    c.drawImageRect(img, skia.Rect.MakeXYWH(left, top, info["width"] * k, info["height"] * k), SAMPLING, p)
    quad = [(left + x * k, top + y * k) for x, y in info["screen"]]
    c.save()
    c.concat(quad_matrix(900, 560, quad))
    c.clipRRect(skia.RRect.MakeRectXY(skia.Rect.MakeWH(900, 560), 6, 6), True)
    c.saveLayerAlpha(None, int(255 * clamp(a)))
    _cabinet(c, t)
    c.drawRect(skia.Rect.MakeWH(900, 560), paint(shader=linear((0, 0), (640, 420), [rgb("FFFFFF", 0.12), rgb("FFFFFF", 0.0)])))
    c.restore()
    c.restore()
    (x0, y0), (x1, y1) = info["screen"][0], info["screen"][1]
    wx, wy = left + (x0 + x1) / 2 * k, top + ((y0 + y1) / 2 - 26) * k
    lamp = appear(t, CAMERA_ON, 0.3) * vanish(t, CAPTURE + 0.4, 0.3)
    if lamp > 0:
        glow(c, wx + 14, wy, 14, "3DDC97", lamp * a)
        c.drawCircle(wx + 14, wy, 2.6, paint("3DDC97", lamp * a))


def _node(c, t, i, a):
    x, glyph = FLOW[i]
    u = land(t, 5.4 + i * 0.12, 0.7)
    v = a * clamp(u)
    if v <= 0.003:
        return
    y = FLOW_Y + (1 - min(u, 1.02)) * 24
    lit = max(arrival(t, at, 0.9) for at in ARRIVE[i])
    ok = window(t, ARRIVE[2][0], DELETE_AT[0] - 0.2, 0.3, 0.4) if i == 2 else 0.0
    gone = appear(t, ARRIVE[2][1], 0.4) if i == 2 else 0.0
    color = "0E8F5B" if ok > 0.5 else "757A8A" if gone > 0.5 else "0A62F0"
    if lit > 0:
        glow(c, x, y, NODE * 1.4, color, 0.45 * lit * v)
        c.drawCircle(x, y, NODE / 2 + 10 + 16 * lit, paint(color, 0.5 * lit * v, stroke=2.4))
    badge(c, glyph, x, y, NODE, Light, v, filled=lit > 0.3 or ok > 0.5, color=color if ok > 0.5 or lit > 0.3 else None)
    label = T["flow"][i]
    text(c, label, x, y + NODE / 2 + 34, "semi", fit(label, "semi", 20, 220), Light.text, v, align="c")


def _chip(c, t, label, color, at, out, glyph):
    v = window(t, at, out, 0.4, 0.5)
    if v <= 0:
        return
    w = measure(label, "label", 18) + 52
    cx, y = FLOW[2][0], FLOW_Y - NODE / 2 - 64 + (1 - v) * 10
    card(c, cx - w / 2, y, w, 40, 20, Light, v, shadow=0.5)
    if glyph == "check":
        tick(c, cx - w / 2 + 22, y + 20, 10, color, t, at, v)
    else:
        icon(c, glyph, cx - w / 2 + 22, y + 20, 18, color, v, 2.2)
    text(c, label, cx - w / 2 + 40, y + 27, "label", 18, color, v)


def _flow(c, t):
    a = appear(t, 5.4, 0.6)
    if a <= 0.003:
        return
    for (start, glyph, color) in ((SEND_AT, "scan-face", "0A62F0"), (DELETE_AT, "user-x", "757A8A")):
        for leg, ((x0, _), (x1, _)) in enumerate(zip(FLOW, FLOW[1:])):
            at = start[leg]
            p0, p1 = (x0 + NODE / 2 + 10, FLOW_Y), (x1 - NODE / 2 - 10, FLOW_Y)
            alpha = a if start is SEND_AT else window(t, at - 0.3, 99.0, 0.3, 0.3) * a
            flow(c, p0, p1, t, at, LEG, color, alpha, width=3.5)
            if at <= t < at + LEG:
                px = lerp(p0[0], p1[0], EASE_IO((t - at) / LEG))
                if p0[0] + 26 < px < p1[0] - 26:
                    rrect(c, px - 24, FLOW_Y - 16, 48, 32, 16, paint("FFFFFF", a))
                    rrect(c, px - 24, FLOW_Y - 16, 48, 32, 16, paint(color, a, stroke=2.2))
                    icon(c, glyph, px, FLOW_Y, 19, color, a, 2.2)
    for i in range(len(FLOW)):
        _node(c, t, i, a)
    _chip(c, t, T["liveness_ok"], Light.ok, ARRIVE[2][0] + 0.15, DELETE_AT[0] - 0.4, "check")
    _chip(c, t, T["deleted_ok"], "4F566B", ARRIVE[2][1] + 0.15, 99.0, "user-x")


def scene(c, t):
    background(c, Light, t, focus=(1400, 120))
    build = appear(t, 0.4, 1.0)
    rise_u = land(t, 0.4, 1.1)
    _laptop(c, t, build, (1 - min(rise_u, 1.01)) * 60)
    _flow(c, t)
    header(c, t, T["kicker"], T["title"], 0.8, Light, out=END)
    steps_block(c, t, T["steps"], STEP_AT, END, Light, y=440, width=600, title_size=50, body_size=32)
