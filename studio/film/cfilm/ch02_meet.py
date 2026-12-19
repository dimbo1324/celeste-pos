"""Chapter 2, meet Celeste (23 s, dark): the emblem comes alive part by part, the name and the
tagline appear beside it, then the three beats of a payment light up one after another, a packet of
light running between them, and the capybara answers each beat. No 3D capybara at this stage."""
from .base import (TEXTS, Dark, appear, arrival, background, badge, card, clamp, flow, glow, land, lerp, linear,
                   measure, rgb, rise, text)
from .emblem import LiveEmblem, blink

T = TEXTS["meet"]
EMBLEM = LiveEmblem("dark")
BLINKS = (3.9, 8.6, 14.7, 19.6)
MOVE = (4.2, 5.6)
BEATS_IN = 10.8
LIT = (11.9, 14.1, 16.3)
CHIP_Y, CHIP_H = 690.0, 80.0
CHIP_TEXT, CHIP_GAP = 27.0, 124.0
WORDS_X = 830.0


def _emblem(c, t):
    move = clamp((t - MOVE[0]) / (MOVE[1] - MOVE[0]))
    e = move * move * (3 - 2 * move)
    cx, cy, size = lerp(960, 560, e), lerp(470, 470, e), lerp(620, 470, e)
    scan = arrival(t, LIT[0], 0.9)
    glow(c, cx, cy, size * 0.95, Dark.glow, 0.5 * appear(t, 0.2, 1.4) + 0.4 * scan)
    paid = appear(t, LIT[2], 0.8)
    if paid > 0:
        glow(c, cx, cy, size * 0.8, Dark.ok, 0.22 * paid)
    state = {
        "frame": appear(t, 0.2, 1.3),
        "body": appear(t, 1.0, 1.1),
        "head": land(t, 1.5, 0.9),
        "ears": max(0.0, t - LIT[2]) if LIT[2] < t < LIT[2] + 1.0 else (max(0.0, t - 2.6) if 2.6 < t < 3.6 else 0.0),
        "eye": blink(t, BLINKS),
        "sheen": (t - 2.9) / 1.2 if 2.9 < t < 4.1 else ((t - LIT[1]) / 1.1 if LIT[1] < t < LIT[1] + 1.1 else None),
        "tilt": 3.0 * arrival(t, LIT[1], 1.4),
    }
    EMBLEM.draw(c, cx, cy, size, state)


def _words(c, t):
    word = T["word"]
    gradient = linear((WORDS_X, 440), (WORDS_X + measure(word, "semi", 168), 560), [rgb("FFFFFF"), rgb(Dark.accent)])
    rise(c, word, WORDS_X, 500, t, 5.0, "semi", 168, Dark.text, shader=gradient)
    rise(c, T["tagline"], WORDS_X + 6, 590, t, 5.9, "regular", 40, Dark.text2)
    rise(c, T["line"], WORDS_X + 6, 666, t, 6.8, "semi", 40, Dark.accent, out=BEATS_IN - 0.4)


def _beats(c, t):
    a = appear(t, BEATS_IN, 0.8)
    if a <= 0.003:
        return
    widths = [measure(label, "label", CHIP_TEXT) + 104 for label, _ in T["beats"]]
    gap = CHIP_GAP
    x = WORDS_X + 6
    boxes = []
    for (label, glyph), w in zip(T["beats"], widths):
        boxes.append((x, w, label, glyph))
        x += w + gap
    for k, (x, w, label, glyph) in enumerate(boxes):
        u = land(t, BEATS_IN + 0.15 * k, 0.8)
        lit = appear(t, LIT[k], 0.35)
        colour = Dark.ok if k == 2 else Dark.accent
        y = CHIP_Y + (1 - min(u, 1.0)) * 24
        pulse = arrival(t, LIT[k], 0.7)
        if lit > 0:
            glow(c, x + w / 2, y + CHIP_H / 2, w * 0.7, colour, (0.25 + 0.35 * pulse) * lit)
        card(c, x, y, w, CHIP_H, CHIP_H / 2, Dark, clamp(u) * a, shadow=0.5, border=colour if lit > 0.5 else None)
        badge(c, glyph, x + 44, y + CHIP_H / 2, 50, Dark, clamp(u) * a, color=colour, filled=lit > 0.5)
        text(c, label, x + 82, y + CHIP_H / 2 + 10, "label", CHIP_TEXT, Dark.text if lit > 0.5 else Dark.text2,
             clamp(u) * a)
        if k + 1 < len(boxes):
            nx = boxes[k + 1][0]
            flow(c, (x + w + 14, CHIP_Y + CHIP_H / 2), (nx - 16, CHIP_Y + CHIP_H / 2), t, LIT[k] + 0.35,
                 LIT[k + 1] - LIT[k] - 0.45, Dark.accent, alpha=clamp(u) * a, width=3.5)


def scene(c, t):
    background(c, Dark, t, focus=(900, 470))
    _emblem(c, t)
    _words(c, t)
    _beats(c, t)
