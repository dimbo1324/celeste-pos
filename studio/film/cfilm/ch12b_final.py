"""Chapter 12, the finale (24 s, dark): a point of light becomes a smile, the smile a check mark, the
check mark gives way to the Celeste logo, then the line of the product and what the bank gets."""
import math

import skia

from .base import (EASE_IO, TEXTS, Dark, appear, background, badge, clamp, draw_image, glow, image, land, lerp, linear,
                   measure, paint, ramp, rgb, rise, set_trim, text)

T = TEXTS["s10"]
HIT = 183.925 - 178.469
LOGO_W = 720.0
LOGO_H = LOGO_W * 512 / 1520
LOGO_X, LOGO_Y = 960 - LOGO_W / 2, 300 - LOGO_H / 2
GLYPHS = ("shield-check", "zap", "palette", "lock")


def _stroke(c, t):
    """Dot, smile, check mark; the check mark fades as the logo is uncovered."""
    a = 1.0 - clamp((t - (HIT + 2.7)) / 0.6)
    if a <= 0 or t < 1.0:
        return
    born = appear(t, 1.0, 1.6)
    if t < HIT:
        pulse = 0.5 + 0.5 * math.sin((t - 1.0) * 2.4)
        grow = clamp((t - 1.0) / (HIT - 1.0))
        glow(c, 960, 300, 70 + 90 * grow, "8FD8FF", (0.5 + 0.3 * pulse) * born)
        c.drawCircle(960, 300, (6 + 5 * grow) * born, paint("FFFFFF", born))
        return
    smile = ((800, 270), (960, 380), (1120, 270))
    check = ((850, 290), (930, 370), (1090, 200))
    morph = ramp(t, HIT + 1.0, HIT + 1.6)
    pts = [(lerp(p[0], q[0], morph), lerp(p[1], q[1], morph)) for p, q in zip(smile, check)]
    path = skia.Path()
    bend = 1 - morph
    path.moveTo(*pts[0])
    path.quadTo(lerp(pts[0][0], pts[1][0], 0.5) + 60 * bend, lerp(pts[0][1], pts[1][1], 0.5) + 40 * bend, *pts[1])
    path.quadTo(lerp(pts[1][0], pts[2][0], 0.5) - 60 * bend, lerp(pts[1][1], pts[2][1], 0.5) + 40 * bend, *pts[2])
    drawn = ramp(t, HIT, HIT + 0.55)
    width = 14 + 6 * appear(t, HIT + 1.6, 0.6)
    for w, color, alpha, blur in ((width + 22, "1D7BFF", 0.55, 14), (width, "8FD8FF", 1.0, 0)):
        p = paint(color, alpha * a, stroke=w, blur=blur)
        if drawn < 1:
            p = set_trim(p, 0.0, max(0.001, drawn))
        c.drawPath(path, p)
    if drawn < 1:
        m = skia.PathMeasure(path, False)
        pos = m.getPosTan(m.getLength() * drawn)[0]
        glow(c, pos.x(), pos.y(), 80, "FFFFFF", 0.9)


def _logo(c, t):
    if t < HIT + 3.0:
        return
    img = image("logo/celeste-logo-horizontal-on-dark-512.png").withDefaultMipmaps()
    grow = ramp(t, HIT + 3.0, HIT + 4.3)
    edge = LOGO_X - 40 + (LOGO_W + 160) * grow
    c.saveLayer()
    draw_image(c, img, LOGO_X, LOGO_Y, LOGO_W, LOGO_H)
    if grow < 1:
        mask = skia.Paint(Shader=linear((edge - 110, 0), (edge, 0), [rgb("000000", 1), rgb("000000", 0)]))
        mask.setBlendMode(skia.BlendMode.kDstIn)
        c.drawPaint(mask)
    sweep = (t - (HIT + 12.2)) / 1.8
    if 0 < sweep < 1:
        sx = LOGO_X - 200 + (LOGO_W + 400) * EASE_IO(sweep)
        sh = linear((sx - 120, LOGO_Y), (sx + 120, LOGO_Y + 70), [rgb("8FD8FF", 0), rgb("8FD8FF", 0.95), rgb("8FD8FF", 0)])
        p = skia.Paint(Shader=sh)
        p.setBlendMode(skia.BlendMode.kSrcATop)
        c.drawRect(skia.Rect.MakeXYWH(LOGO_X - 20, LOGO_Y - 20, LOGO_W + 40, LOGO_H + 40), p)
    c.restore()
    if grow < 1:
        glow(c, edge - 40, 300, 160, "8FD8FF", 0.5 * math.sin(math.pi * grow))


def _tagline(c, t):
    parts = T["title"]
    gap = 26
    widths = [measure(s, "semi", 66) for s in parts]
    x = 960 - (sum(widths) + gap * 2) / 2
    for i, (s, w) in enumerate(zip(parts, widths)):
        shader = linear((x, 490), (x + w, 530), [rgb("8FD8FF"), rgb("1D7BFF")]) if i == 2 else None
        rise(c, s, x, 530, t, HIT + 4.4 + i * 0.6, "semi", 66, Dark.text, shader=shader)
        x += w + gap


def _strengths(c, t):
    items = T["strengths"]
    col = 380.0
    x0 = 960 - col * len(items) / 2
    for i, ((title, sub), glyph) in enumerate(zip(items, GLYPHS)):
        at = HIT + 6.6 + i * 0.78
        u = land(t, at, 0.9)
        if u <= 0:
            continue
        a = clamp(u)
        cx = x0 + col * (i + 0.5)
        y = 668 + (1 - min(u, 1.02)) * 30
        badge(c, glyph, cx, y, 76, Dark, a, filled=True)
        text(c, title, cx, y + 86, "semi", 30, Dark.text, a, align="c")
        text(c, sub, cx, y + 122, "text", 22, Dark.text2, a, align="c")
        if i:
            c.drawLine(cx - col / 2, y - 24, cx - col / 2, y + 120, paint("8FD8FF", 0.18 * a, stroke=1.2))


def scene(c, t):
    light = appear(t, HIT, 2.5)
    background(c, Dark, t, focus=(960, 300), strength=0.25 + 0.75 * light)
    if light > 0:
        glow(c, 960, 300, 1100 * (0.4 + 0.6 * light), "0A62F0", 0.30 * light)
        glow(c, 1760, 40, 700, "8FD8FF", 0.14 * light)
        glow(c, 160, 1040, 700, "4A3AC8", 0.12 * light)
    _stroke(c, t)
    _logo(c, t)
    _tagline(c, t)
    _strengths(c, t)
    rise(c, T["closing"], 960, 900, t, HIT + 10.6, "regular", 32, Dark.text2, align="c")
    c.drawLine(800, 952, 1120, 952, paint("8FD8FF", 0.22 * appear(t, HIT + 11.4, 0.8), stroke=1.2))
    rise(c, T["note"], 960, 996, t, HIT + 11.6, "text", 24, Dark.text3, align="c")
    black = clamp((t - 21.0) / 3.9)
    if black > 0:
        c.drawPaint(paint("000000", EASE_IO(black)))
