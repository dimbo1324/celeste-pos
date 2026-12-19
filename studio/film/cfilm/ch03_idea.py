"""Scene 2: card, wallet and phone are no longer needed; the face draws itself; the smile becomes consent (18 s)."""
import math

import skia

from .base import (COLUMN_X, TEXTS, Light, appear, background, badge, card, clamp, fit, glow, keys, land, layer, lerp,
                   linear, paint, ramp, rgb, rise, rrect, soft, text, vanish)
from .head import head

T = TEXTS["s02"]
HEAD_X, HEAD_Y, HEAD_K = 1290.0, 452.0, 3.45


def _card(c, a):
    rrect(c, -170, -82, 340, 214, 24, paint("0B1258", 0.18 * a, blur=30))
    rrect(c, -170, -107, 340, 214, 24, paint(shader=linear((-170, -107), (170, 107), ["FFFFFF", "EEF2FA", "D6DEEE"]), a=a))
    rrect(c, -170, -107, 340, 214, 24, paint(shader=linear((-170, 0), (170, 0),
                                                           [rgb("8FD8FF", 0), rgb("8FD8FF", 0.35), rgb("CFC6F2", 0.3),
                                                            rgb("8FD8FF", 0)], [0, 0.45, 0.6, 1]), a=a))
    rrect(c, -169.25, -106.25, 338.5, 212.5, 23.5, paint("FFFFFF", 0.9 * a, stroke=1.5))
    rrect(c, -128, -46, 64, 48, 9, paint(shader=linear((-128, -46), (-64, 2), ["F4DC9C", "C9A14E", "E7C778"]), a=a))
    for dy in (-30, -14, -2 + 4):
        c.drawLine(-128, -46 + dy + 46, -64, -46 + dy + 46, paint("A88433", 0.55 * a, stroke=1.2))
    c.drawLine(-96, -46, -96, 2, paint("A88433", 0.55 * a, stroke=1.2))
    for k in range(3):
        c.drawArc(skia.Rect.MakeXYWH(70 - k * 11, -50 - k * 11, 26 + k * 22, 26 + k * 22), -45, 90, False,
                  paint("0A62F0", 0.85 * a, stroke=4))
    for i in range(4):
        for j in range(4):
            c.drawCircle(-126 + i * 66 + j * 12, 40, 3.2, paint("8D98B8", a))
    rrect(c, -126, 66, 120, 9, 4.5, paint("B7C1DA", a))
    rrect(c, 60, 66, 60, 9, 4.5, paint("B7C1DA", a))


def _wallet(c, a):
    rrect(c, -176, -88, 352, 236, 36, paint("0B1258", 0.24 * a, blur=32))
    # two bank cards stick out of the wallet: dark and saturated, so they read on the light paper
    rrect(c, -104, -170, 262, 110, 16, paint("0B1258", 0.25 * a, blur=10))
    rrect(c, -98, -178, 256, 118, 16, paint(shader=linear((-98, -178), (158, -60), ["5FD3FF", "1D7BFF"]), a=a))
    rrect(c, -98, -178, 256, 118, 16, paint("FFFFFF", 0.35 * a, stroke=1.2))
    rrect(c, -150, -158, 270, 118, 16, paint("0B1258", 0.3 * a, blur=10))
    rrect(c, -146, -164, 270, 118, 16, paint(shader=linear((-146, -164), (124, -46), ["2E3BA8", "0B1258"]), a=a))
    rrect(c, -146, -164, 270, 118, 16, paint("8FD8FF", 0.45 * a, stroke=1.2))
    rrect(c, -122, -148, 44, 30, 6, paint(shader=linear((-122, -148), (-78, -118), ["F4DC9C", "C9A14E", "E7C778"]),
                                          a=a))
    c.drawLine(-100, -148, -100, -118, paint("A88433", 0.6 * a, stroke=1.2))
    for k in range(3):
        c.drawArc(skia.Rect.MakeXYWH(70 - k * 9, -150 - k * 9, 20 + k * 18, 20 + k * 18), -45, 90, False,
                  paint("8FD8FF", 0.9 * a, stroke=3))
    rrect(c, -176, -118, 352, 236, 36, paint(shader=linear((-176, -118), (176, 118), ["302A86", "0B1258", "120E4A"]), a=a))
    rrect(c, -176, -118, 352, 236, 36, paint(shader=linear((0, -118), (0, 0), [rgb("FFFFFF", 0.12), rgb("FFFFFF", 0)]), a=a))
    stitch = paint("9C9BE0", 0.55 * a, stroke=2)
    stitch.setPathEffect(skia.DashPathEffect.Make([9, 7], 0))
    rrect(c, -160, -102, 320, 204, 26, stitch)
    rrect(c, 58, -38, 118, 76, 20, paint(shader=linear((58, -38), (176, 38), ["3A33A0", "0B1258"]), a=a))
    rrect(c, 66, -30, 102, 60, 15, paint("8C8BD8", 0.35 * a, stroke=1.5))
    c.drawCircle(100, 0, 13, paint(shader=linear((88, -12), (112, 12), ["E8ECF8", "9AA6C4"]), a=a))


def _phone(c, a):
    rrect(c, -94, -152, 188, 372, 38, paint("0B1258", 0.22 * a, blur=32))
    rrect(c, -94, -186, 188, 372, 38, paint(shader=linear((-94, -186), (94, 186), ["5A6078", "1B1F33", "3A4058"]), a=a))
    rrect(c, -85, -177, 170, 354, 31, paint(shader=linear((-85, -177), (85, 177), ["2A3355", "0B0F22", "141B38"]), a=a))
    rrect(c, -85, -177, 170, 354, 31, paint(shader=linear((-85, -177), (40, 30), [rgb("FFFFFF", 0.16), rgb("FFFFFF", 0)]), a=a))
    rrect(c, -30, -166, 60, 18, 9, paint("000000", a))
    text(c, "9:41", 0, -60, "semi", 44, "DDE6FA", 0.8 * a, align="c")
    rrect(c, -40, 150, 80, 6, 3, paint("FFFFFF", 0.5 * a))
    rrect(c, 94, -110, 5, 54, 2.5, paint("4A5068", a))


OBJECTS = ((_card, 1110, 570, -8, (-40, -300)), (_wallet, 1445, 495, 4, (60, -330)), (_phone, 1752, 545, 8, (240, -230)))


def _objects(c, t):
    for i, (draw, x, y, rot, away) in enumerate(OBJECTS):
        enter = land(t, 0.1 + i * 0.14, 1.0)
        leave = soft(t, 3.3 + i * 0.16, 4.9 + i * 0.16)
        a = clamp(enter) * (1 - leave)
        if a <= 0.003:
            continue
        bob = 7 * math.sin((t + i * 0.9) * 2 * math.pi / 3.2)
        k = 1 - 0.18 * leave
        with layer(c, a, blur=leave * 14):
            c.save()
            c.translate(x + away[0] * leave, y + bob + (1 - enter) * 90 + away[1] * leave)
            c.rotate(rot + (6 if i != 1 else -4) * leave + 1.5 * math.sin(t * 0.7 + i))
            c.scale(k, k)
            draw(c, 1.0)
            c.restore()


def _head(c, t):
    gone = soft(t, 16.7, 17.9)
    if t < 4.8 or gone >= 1:
        return
    shift = ramp(t, 12.2, 13.6)
    hx = lerp(HEAD_X, 560, shift)
    hy = lerp(HEAD_Y, 470, shift)
    k = lerp(HEAD_K, 2.55, shift)
    yaw = keys(t, [(4.8, -16.0), (9.0, 6.0), (12.2, 10.0), (14.0, 14.0), (18.0, 10.0)])
    smile = ramp(t, 8.5, 9.5)
    a = 1 - gone
    glow(c, hx, hy + 40, 430 * k / HEAD_K, "8FD8FF", 0.55 * appear(t, 5.0, 2.0) * a)
    c.saveLayer()
    head(c, hx, hy, k, yaw=yaw, smile=smile, a=a, outline=ramp(t, 4.9, 6.5), body=appear(t, 5.8, 1.4),
         wire=ramp(t, 6.0, 7.6), points=ramp(t, 6.7, 8.3), color="0A62F0", fill="7899C5", point_color="0B1258")
    fade = skia.Paint(Shader=linear((0, hy + 290 * k / HEAD_K), (0, hy + 460 * k / HEAD_K),
                                    [rgb("000000", 1), rgb("000000", 0)]))
    fade.setBlendMode(skia.BlendMode.kDstIn)
    c.drawPaint(fade)
    c.restore()
    return hx, hy, k, smile


def _consent(c, t, pose):
    """The smile line lifts off the face and redraws itself as a check mark."""
    if pose is None or t < 9.6:
        return
    hx, hy, k, _ = pose
    a = vanish(t, 16.7, 1.0)
    morph = ramp(t, 9.8, 10.7)
    mouth_y = hy + (160 - 116) * k
    mouth = [(hx - 17 * k, mouth_y - 6 * k), (hx, mouth_y + 9 * k), (hx + 17 * k, mouth_y - 6 * k)]
    cx, cy, s = hx + 84 * k, hy - 40 * k, 46 * k
    check = [(cx - s * 0.45, cy + s * 0.02), (cx - s * 0.12, cy + s * 0.34), (cx + s * 0.48, cy - s * 0.34)]
    pts = [(lerp(p[0], q[0], morph), lerp(p[1], q[1], morph) - math.sin(morph * math.pi) * 40 * k / HEAD_K)
           for p, q in zip(mouth, check)]
    path = skia.Path()
    path.moveTo(*pts[0])
    bend = 1 - morph
    path.quadTo(lerp(pts[0][0], pts[1][0], 0.5), lerp(pts[0][1], pts[1][1], 0.5) + 14 * bend * k / HEAD_K, *pts[1])
    path.quadTo(lerp(pts[1][0], pts[2][0], 0.5), lerp(pts[1][1], pts[2][1], 0.5) + 14 * bend * k / HEAD_K, *pts[2])
    green = appear(t, 10.6, 0.6)
    ring = land(t, 10.6, 0.8)
    if ring > 0:
        c.drawCircle(cx, cy, s * 0.95 * ring, paint("0E8F5B", 0.10 * a))
        c.drawCircle(cx, cy, s * 0.95 * ring, paint("0E8F5B", 0.35 * a * green, stroke=2))
    width = lerp(6, 14, morph) * k / HEAD_K
    color = "0A62F0" if green < 0.5 else "0E8F5B"
    c.drawPath(path, paint(color, 0.35 * a, stroke=width * 3, blur=10))
    c.drawPath(path, paint(shader=linear(pts[0], pts[2], ["1D7BFF" if green < 0.5 else "1DB57A", color]), a=a,
                           stroke=width))


def _cards(c, t):
    for i, ((title, sub), glyph) in enumerate(zip(T["cards"], ("credit-card", "smile", "landmark"))):
        u = land(t, 12.7 + i * 0.32, 0.9)
        a = clamp(u) * vanish(t, 16.5 + i * 0.1, 0.9)
        if a <= 0.003:
            continue
        x = 1000 + (1 - min(u, 1.02)) * 420
        y = 292 + i * 190
        card(c, x, y, 800, 156, 34, Light, a, glass=True)
        badge(c, glyph, x + 86, y + 78, 92, Light, a, filled=i == 2)
        text(c, title, x + 160, y + 70, "semi", 38, Light.text, a)
        text(c, sub[0].upper() + sub[1:], x + 160, y + 114, "text", 27, Light.text2, a)


def scene(c, t):
    background(c, Light, t, focus=(1500, 120))
    _objects(c, t)
    pose = _head(c, t)
    _consent(c, t, pose)
    _cards(c, t)
    rise(c, T["objects"], COLUMN_X, 452, t, 0.5, "semi", fit(T["objects"], "semi", 60, 790), Light.text, out=4.6)
    rise(c, T["not_needed"], COLUMN_X, 536, t, 2.6, "semi", fit(T["not_needed"], "semi", 60, 790), Light.accent, out=4.75)
    rise(c, T["face"][0], COLUMN_X - 2, 452, t, 5.7, "semi", min(fit(line, "semi", 92, 880) for line in T["face"]), Light.text, out=9.3)
    rise(c, T["face"][1], COLUMN_X - 2, 556, t, 5.9, "semi", min(fit(line, "semi", 92, 880) for line in T["face"]), Light.text, out=9.4)
    for i, line in enumerate(T["smile"]):
        color = Light.ok if i == 0 else Light.text
        rise(c, line, COLUMN_X - 2, 412 + i * 92, t, 9.9 + i * 0.16, "semi", 78, color, out=12.0 + i * 0.06)
