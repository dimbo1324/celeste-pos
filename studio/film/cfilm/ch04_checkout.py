"""Scene 3: how the buyer pays, four steps on the real screens (21.8 s)."""
import math

from . import device, ui
from .base import (fact_plate, COLUMN_X, TEXTS, Light, appear, background, badge, card, clamp, glow, keys, land, lerp, ramp, rise,
                   steps_block, text, tick, vanish, window)

T = TEXTS["s03"]
STEP_AT = (0.7, 3.8, 9.0, 14.4)
END = 20.4
CHECK_AT = (5.0, 5.7, 11.4, 12.6)
TERMINAL = (1160.0, 579.0, 800.0)
PODIUM_TOP = 985
GLYPHS = ("arrow-left-right", "sun-moon", "shield-check", "smile")


def pose(t):
    """Where the terminal stands; scene 4 starts from the last pose."""
    enter = land(t, -0.35, 1.6)
    x = lerp(2150, TERMINAL[0], min(enter, 1.012))
    yaw = keys(t, [(0.0, 26.0), (1.5, 20.0), (14.4, 12.0), (22.0, 12.0)])
    return x, TERMINAL[1], TERMINAL[2], yaw


def _breath(t, since):
    return 0.0 if t < since else 0.5 - 0.5 * math.cos((t - since) * 2 * math.pi / 1.556)


def screen_at(t):
    if t < 2.6:
        press = window(t, 2.3, 2.45, 0.1, 0.25)
        return ui.screen_image(ui.entry, cents=5500, breathe=_breath(t, 0.0) * (1 - press), button_press=press)
    if t < 14.4:
        phase = "look" if t < 3.8 else "analysing" if t < 9.0 else "smile" if t < 12.6 else "confirmed"
        chips = tuple(t - at if t >= at else -1 for at in CHECK_AT)
        ring = keys(t, [(2.6, 0.0), (3.8, 0.15), (8.9, 0.45), (10.6, 0.62), (12.6, 1.0)])
        scan = ((t - 3.8) * 0.5) % 1.0 if 3.8 <= t < 9.0 else None
        return ui.screen_image(ui.scan, phase=phase, chips=chips, ring=ring, smile=ramp(t, 10.0, 11.4),
                               face=appear(t, 2.9, 0.8), scanline=scan, yaw=4 * math.sin(t * 0.9), t=t)
    return ui.screen_image(ui.success, t=t - 14.4)


def _plates(c, t):
    for i, ((title, value), glyph) in enumerate(zip(T["plates"], GLYPHS)):
        u = land(t, 3.95 + i * 0.12, 0.9)
        a = clamp(u) * vanish(t, 14.0 + i * 0.05, 0.6)
        if a <= 0.003:
            continue
        x = lerp(1760, 1478, min(u, 1.015))
        y = 318 + i * 122
        done = t >= CHECK_AT[i]
        card(c, x, y, 372, 100, 28, Light, a, glass=True)
        badge(c, glyph, x + 54, y + 50, 64, Light, a, filled=done, color=Light.ok if done else None)
        text(c, title, x + 104, y + 44, "semi", 28, Light.text, a)
        text(c, value, x + 104, y + 78, "text", 23, Light.ok if done else Light.text3, a)
        if done:
            tick(c, x + 330, y + 50, 19, Light.ok, t, CHECK_AT[i], a)


def draw_terminal(c, t, screen, podium=1.0, shadow=True):
    x, y, h, yaw = pose(t)
    paid = appear(t, 14.4, 0.8)
    if paid > 0:
        glow(c, x, y, 560, "0E8F5B", 0.16 * paid * podium)
    if podium > 0.003:
        device.podium(c, x, PODIUM_TOP, 620, a=podium)
    device.terminal(c, x, y, h, yaw, screen, "light", halo=0.22, shadow=shadow)


def scene(c, t):
    background(c, Light, t, focus=(1300, 110))
    draw_terminal(c, t, screen_at(t))
    _plates(c, t)
    rise(c, T["kicker"], COLUMN_X, 118, t, 0.3, "label", 22, Light.ink, out=END, tracking=0.16)
    steps_block(c, t, T["steps"], STEP_AT, END, Light, y=470, width=760, title_size=50)


def overlay(c, t):
    """Drawn in the chapter's own (new) seconds, over the adapted scene."""
    fact_plate(c, T["fact"], COLUMN_X, 890, t, 28.0, 38.4, Light, "timer", size=24.0)
