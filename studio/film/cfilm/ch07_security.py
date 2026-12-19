"""Scene 5: every refusal charges nothing (40 s, dark). One track through four checks; four attempts walk it in
turn and a results table below fills in, so every outcome stays readable after the token has gone."""
import math

import skia

from .base import (COLUMN_X, TEXTS, Dark, appear, background, card, clamp, fact_plate, fit, glow, header, icon, keys,
                   land, linear, measure, paint, ramp, rgb, rrect, steps_block, text, tick, vanish, window)
from .head import head

T = TEXTS["s05"]
R = T["results"]
STEP_AT = (2.2, 6.4, 14.4, 21.8, 30.4)
END = 38.0

TRACK_Y = 400.0
SOURCE_X = 690.0
GATES = (930.0, 1120.0, 1310.0, 1500.0)
GLYPHS = ("scan-eye", "user-check", "smile", "landmark")
CARD_W, CARD_TOP, CARD_H = 170.0, 230.0, 112.0
ARCH_W, ARCH_H = 46.0, 84.0
OUT_X, OUT_W, OUT_H = 1600.0, 205.0, 140.0
ROWS_X0, ROWS_X1, ROWS_TOP, ROW_H, ROW_GAP = 600.0, 1805.0, 540.0, 64.0, 12.0
RED, GREEN = Dark.bad, Dark.ok
TRAVEL, HOLD, SCAN = 0.5, 0.3, 0.6

# glyph of the token, when it starts, the gate it fails at (None: it pays)
ATTEMPTS = (("users", 6.8, None), ("smartphone", 14.8, 0), ("meh", 22.2, 2), ("wallet", 25.6, 3))


def _plan(start, fail):
    """Key frames of a token, the moment it passes or fails each gate it reaches, and when it ends."""
    t, x = start + 0.4, SOURCE_X + 52
    frames, marks = [(start, x), (t, x)], {}
    for i, gx in enumerate(GATES):
        t += TRAVEL
        frames.append((t, gx))
        if fail == i:
            marks[i] = ("fail", t + SCAN)
            return frames, marks, t + SCAN
        marks[i] = ("pass", t + 0.12)
        t += HOLD
        frames.append((t, gx))
    t += TRAVEL * 0.8
    frames.append((t, OUT_X - 34))
    return frames, marks, t


PLANS = [_plan(start, fail) for _, start, fail in ATTEMPTS]


def _current(t):
    """Index of the attempt on the track at time t (the last one stays after it ends)."""
    return max((k for k, (_, start, _) in enumerate(ATTEMPTS) if t >= start - 0.4), default=-1)


def _gate_state(t, i):
    """(green, red, scanning) strengths of gate i."""
    green = red = scan = 0.0
    for (glyph, start, fail), (frames, marks, end) in zip(ATTEMPTS, PLANS):
        if i not in marks:
            continue
        kind, at = marks[i]
        if kind == "pass":
            green = max(green, window(t, at - 0.05, at + 0.35, 0.15, 0.6))
        else:
            scan = max(scan, window(t, at - SCAN, at, 0.15, 0.1))
            red = max(red, window(t, at, at + 1.4, 0.15, 0.8))
    chain = window(t, STEP_AT[4] + 0.4 + i * 0.35, 99.0, 0.5, 0.5)
    return max(green, 0.85 * chain), red, scan


def _arch(c, x, a, green, red, scan):
    w, h, y = ARCH_W, ARCH_H, TRACK_Y
    color = RED if red > green else GREEN
    v = max(green, red)
    if v > 0:
        rrect(c, x - w / 2 - 8, y - h / 2 - 8, w + 16, h + 16, 30, paint(color, 0.5 * v * a, blur=16))
    rrect(c, x - w / 2, y - h / 2, w, h, 23,
          paint(shader=linear((x - w / 2, y - h / 2), (x + w / 2, y + h / 2), [rgb("8FD8FF", 0.24), rgb("1D7BFF", 0.06)]), a=a))
    rrect(c, x - w / 2, y - h / 2, w, h, 23, paint(color if v > 0.35 else "7D93D6", a, stroke=2.2))
    if scan > 0:
        sy = y - h / 2 + 10 + (h - 20) * (0.5 + 0.5 * math.sin(scan * math.pi * 2))
        c.drawLine(x - w / 2 - 10, sy, x + w / 2 + 10, sy, paint("8FD8FF", 0.9 * scan, stroke=3, blur=2))


def _gate_card(c, t, i, a, green, red):
    x = GATES[i]
    title, sub = T["gates"][i]
    y = CARD_TOP + (1 - min(a, 1.0)) * 18
    a = clamp(a)
    card(c, x - CARD_W / 2, y, CARD_W, CARD_H, 22, Dark, a)
    v = max(green, red)
    if v > 0:
        rrect(c, x - CARD_W / 2, y, CARD_W, CARD_H, 22, paint(RED if red > green else GREEN, v * a, stroke=2))
    icon(c, GLYPHS[i], x, y + 32, 30, RED if red > max(green, 0.5) else Dark.accent, a, 2.0)
    text(c, title, x, y + 74, "label", fit(title, "label", 22, CARD_W - 20), Dark.text, a, align="c")
    text(c, sub, x, y + 96, "text", fit(sub, "text", 16, CARD_W - 20), Dark.text2, a, align="c")
    c.drawLine(x, y + CARD_H + 2, x, TRACK_Y - ARCH_H / 2 - 2, paint("6E86CC", 0.5 * a, stroke=2))


def _track(c, t):
    grow = ramp(t, 0.8, 2.0)
    if grow <= 0:
        return
    x0, x1 = SOURCE_X + 46, OUT_X
    end = x0 + (x1 - x0) * grow
    c.drawLine(x0, TRACK_Y, end, TRACK_Y, paint("1D7BFF", 0.22, stroke=16, blur=10))
    c.drawLine(x0, TRACK_Y, end, TRACK_Y, paint(shader=linear((x0, 0), (x1, 0), ["1D7BFF", "8FD8FF", "1D7BFF"]), a=0.75,
                                                stroke=2.4))
    chain = ramp(t, STEP_AT[4] + 0.4, STEP_AT[4] + 1.8)
    if chain > 0:
        c.drawLine(x0, TRACK_Y, x0 + (x1 - x0) * chain, TRACK_Y, paint(GREEN, 0.8, stroke=3))
        c.drawLine(x0, TRACK_Y, x0 + (x1 - x0) * chain, TRACK_Y, paint(GREEN, 0.25, stroke=14, blur=9))
    for k in range(7):
        x = x0 + ((t * 90 + k * 140) % (x1 - x0))
        if x < end:
            c.drawCircle(x, TRACK_Y, 2.6, paint("8FD8FF", 0.4 * math.sin(math.pi * (x - x0) / (x1 - x0))))
    for x in GATES + (OUT_X + OUT_W / 2,):
        top = TRACK_Y + (ARCH_H / 2 if x in GATES else OUT_H / 2) + 6
        y = top
        while y < ROWS_TOP - 8:
            c.drawCircle(x, y, 1.4, paint("6E86CC", 0.45 * grow))
            y += 9


def _token_face(c, glyph, x, y, r, a):
    if glyph == "meh":
        for ex in (-0.32, 0.32):
            c.drawCircle(x + ex * r, y - 0.18 * r, 0.11 * r, paint("0B1258", 0.85 * a))
        c.drawLine(x - 0.34 * r, y + 0.32 * r, x + 0.34 * r, y + 0.32 * r, paint("0B1258", 0.85 * a, stroke=2.2))
        return
    icon(c, "smile" if glyph == "users" else glyph, x, y, r * 1.15, "0B1258", 0.85 * a, 2.2)


def _orb(c, x, y, a, glyph, color="8FD8FF", r=17.0):
    glow(c, x, y, r * 4, color, 0.5 * a)
    c.drawCircle(x, y, r, paint(shader=skia.GradientShader.MakeRadial(
        skia.Point(x - r * 0.35, y - r * 0.4), r * 1.5, [rgb("FFFFFF"), rgb(color), rgb("1D7BFF")]), a=a))
    _token_face(c, glyph, x, y, r, a)


def _phone_shape(c, x, y, k, a, red=0.0):
    if a <= 0.003:
        return
    w, h = 40 * k, 74 * k
    rrect(c, x - w / 2 + 2, y - h / 2 + 6, w, h, 9 * k, paint("000010", 0.5 * a, blur=8))
    rrect(c, x - w / 2, y - h / 2, w, h, 9 * k, paint(shader=linear((x - w / 2, y - h / 2), (x + w / 2, y + h / 2),
                                                               ["4A5170", "1A1F38", "353C5C"]), a=a))
    c.save()
    c.clipRRect(skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(x - w / 2 + 3 * k, y - h / 2 + 4 * k, w - 6 * k, h - 8 * k),
                                      6 * k, 6 * k), True)
    c.drawPaint(paint("C9D8F2", a))
    head(c, x, y + 2 * k, 0.22 * k, a=a, wire=0.0, points=0.0, color="3F60A0", fill="3F60A0")
    if red > 0:
        c.drawPaint(paint("FF5C6C", 0.55 * red * a))
    c.restore()
    rrect(c, x - w / 2, y - h / 2, w, h, 9 * k, paint("8EA0D8", 0.8 * a, stroke=1.3))


def _token(c, t):
    for (glyph, start, fail), (frames, marks, end) in zip(ATTEMPTS, PLANS):
        if not start <= t <= end + 1.6:
            continue
        x = keys(t, frames)
        failed = fail is not None and t >= end
        if failed:
            u = clamp((t - end) / 1.2)
            a = 1 - u
            if glyph == "smartphone":
                for k in range(7):
                    ang = -1.2 + k * 0.42
                    dx, dy = math.cos(ang) * 70 * u, math.sin(ang) * 36 * u + 120 * u * u
                    s = 12 + (k % 3) * 4
                    p = skia.Path()
                    p.moveTo(x + dx, TRACK_Y + dy - s * 0.5)
                    p.lineTo(x + dx + s * 0.7, TRACK_Y + dy + s * 0.2)
                    p.lineTo(x + dx - s * 0.4, TRACK_Y + dy + s * 0.6)
                    p.close()
                    c.drawPath(p, paint("FF5C6C", 0.85 * a))
            else:
                _orb(c, x, TRACK_Y + 26 * u, a, glyph, RED)
            continue
        a = appear(t, start, 0.3) * (vanish(t, end + 0.1, 0.5) if fail is None else 1.0)
        for k in range(1, 14):
            back = keys(t - k * 0.025, frames)
            if back < x - 1:
                c.drawCircle(back, TRACK_Y, max(1.0, 6.0 - k * 0.4), paint("8FD8FF", 0.3 * (1 - k / 14) * a))
        if glyph == "smartphone":
            _phone_shape(c, x, TRACK_Y, 1.0, a, red=ramp(t, end - 0.2, end))
        else:
            _orb(c, x, TRACK_Y, a, glyph)


def _source(c, t):
    u = land(t, 1.0, 0.8)
    if u <= 0:
        return
    a = clamp(u)
    x, y = SOURCE_X, TRACK_Y
    c.drawCircle(x, y, 44, paint("121A5C", a))
    c.drawCircle(x, y, 44, paint("6E86CC", a, stroke=2))
    k = _current(t)
    for j, (glyph, start, _) in enumerate(ATTEMPTS):
        v = window(t, start - 0.4, ATTEMPTS[j + 1][1] - 0.5 if j + 1 < len(ATTEMPTS) else 99.0, 0.4, 0.35) * a
        if v <= 0.003:
            continue
        name, sub = T["attempts"][j]
        icon(c, "smile" if glyph == "meh" else glyph, x, y, 34, Dark.accent, v, 2.0)
        text(c, name, x, y + 80, "semi", fit(name, "semi", 22, 230), Dark.text, v, align="c")
        text(c, sub, x, y + 106, "text", 16, Dark.text2, v, align="c")
    if k < 0:
        icon(c, "scan-face", x, y, 34, Dark.text3, a, 2.0)


def _outcome(c, t):
    u = land(t, 1.3, 0.8)
    if u <= 0:
        return
    a = clamp(u)
    x, y, w, h = OUT_X, TRACK_Y - OUT_H / 2, OUT_W, OUT_H
    states = []
    for j, ((glyph, start, fail), (frames, marks, end)) in enumerate(zip(ATTEMPTS, PLANS)):
        out = ATTEMPTS[j + 1][1] - 0.2 if j + 1 < len(ATTEMPTS) else 99.0
        states.append((window(t, end + 0.15, out, 0.35, 0.35), fail))
    shown = max((v for v, _ in states), default=0.0)
    paid = sum(v for v, fail in states if fail is None)
    refused = sum(v for v, fail in states if fail is not None)
    color = GREEN if paid > 0.5 else RED if refused > 0.5 else None
    if color and shown > 0:
        rrect(c, x - 6, y - 6, w + 12, h + 12, 32, paint(color, 0.22 * shown * a, blur=18))
    card(c, x, y, w, h, 28, Dark, a, border=color if shown > 0.5 else None)
    idle = a * (1 - shown)
    c.drawCircle(x + w / 2, y + 50, 24, paint("8FD8FF", 0.28 * idle, stroke=2))
    text(c, R["result"], x + w / 2, y + 108, "label", 20, Dark.text3, idle, align="c")
    if paid > 0:
        tick(c, x + w / 2, y + 50, 24, GREEN, t, PLANS[0][2] + 0.15, a * paid)
        text(c, R["paid"], x + w / 2, y + 108, "semi", 26, Dark.text, a * paid, align="c")
    for j, (v, fail) in enumerate(states):
        if fail is None or v <= 0:
            continue
        icon(c, "ban", x + w / 2, y + 48, 40, RED, a * v, 2.4)
        title = R["stopped"] if j == 1 else R["declined"]
        text(c, title, x + w / 2, y + 98, "semi", 24, Dark.text, a * v, align="c")
        text(c, R["nocharge"], x + w / 2, y + 122, "text", 17, Dark.text2, a * v, align="c")


def _row(c, t, j):
    glyph, start, fail = ATTEMPTS[j]
    frames, marks, end = PLANS[j]
    u = land(t, start - 0.2, 0.7)
    if u <= 0:
        return
    a = clamp(u)
    y = ROWS_TOP + j * (ROW_H + ROW_GAP) + (1 - min(u, 1.0)) * 14
    cy = y + ROW_H / 2
    rrect(c, ROWS_X0, y, ROWS_X1 - ROWS_X0, ROW_H, 18, paint("8FD8FF", 0.07 * a))
    rrect(c, ROWS_X0 + 0.75, y + 0.75, ROWS_X1 - ROWS_X0 - 1.5, ROW_H - 1.5, 18, paint("8FD8FF", 0.22 * a, stroke=1.5))
    c.drawCircle(ROWS_X0 + 36, cy, 20, paint("8FD8FF", 0.14 * a))
    icon(c, "smile" if glyph == "meh" else glyph, ROWS_X0 + 36, cy, 22, Dark.accent, a, 2.0)
    name, sub = T["attempts"][j]
    text(c, name, ROWS_X0 + 68, cy - 3, "semi", fit(name, "semi", 20, 180), Dark.text, a)
    text(c, sub, ROWS_X0 + 68, cy + 19, "text", fit(sub, "text", 15, 180), Dark.text2, a)
    for i, gx in enumerate(GATES):
        if i in marks:
            kind, at = marks[i]
            if kind == "pass":
                c.drawCircle(gx, cy, 14, paint("8FD8FF", 0.25 * a * (1 - appear(t, at, 0.3)), stroke=1.8))
                tick(c, gx, cy, 14, GREEN, t, at, a)
            else:
                v = appear(t, at, 0.4)
                c.drawCircle(gx, cy, 14, paint("8FD8FF", 0.25 * a * (1 - v), stroke=1.8))
                if v > 0:
                    c.drawCircle(gx, cy, 14 * min(land(t, at, 0.5), 1.02), paint(RED, a))
                    icon(c, "x", gx, cy, 16, "FFFFFF", a * v, 2.8)
        else:
            v = appear(t, end + 0.15 + (i - fail) * 0.12, 0.4)
            c.drawCircle(gx, cy, 14, paint("8FD8FF", 0.25 * a * (1 - v), stroke=1.8))
            c.drawLine(gx - 9, cy, gx + 9, cy, paint(Dark.text3, a * v, stroke=2.4))
    v = appear(t, end + 0.15, 0.4) * a
    if v <= 0:
        return
    label = R["paid"] if fail is None else R["nothing"]
    color = GREEN if fail is None else Dark.accent
    size = 17
    w = measure(label, "label", size) + 46
    cx = OUT_X + OUT_W / 2
    pulse = window(t, STEP_AT[4] + 2.0 + j * 0.25, STEP_AT[4] + 2.6 + j * 0.25, 0.3, 0.5) if fail is not None else 0.0
    if pulse > 0:
        rrect(c, cx - w / 2 - 4, cy - 20, w + 8, 40, 20, paint(color, 0.35 * pulse * v, blur=10))
    rrect(c, cx - w / 2, cy - 17, w, 34, 17, paint(color, 0.14 * v))
    rrect(c, cx - w / 2, cy - 17, w, 34, 17, paint(color, 0.8 * v, stroke=1.6))
    icon(c, "check" if fail is None else "shield-check", cx - w / 2 + 19, cy, 15, color, v, 2.4)
    text(c, label, cx - w / 2 + 32, cy + 6, "label", size, Dark.text, v)


def scene(c, t):
    background(c, Dark, t, focus=(1250, 520), strength=0.9)
    _track(c, t)
    states = [_gate_state(t, i) for i in range(len(GATES))]
    for i, x in enumerate(GATES):
        a = land(t, 1.1 + i * 0.12, 0.8)
        if a <= 0:
            continue
        green, red, scan = states[i]
        _gate_card(c, t, i, a, green, red)
        _arch(c, x, clamp(a), green, red, scan)
    _source(c, t)
    _outcome(c, t)
    for j in range(len(ATTEMPTS)):
        _row(c, t, j)
    _token(c, t)
    header(c, t, T["kicker"], T["title"], 1.0, Dark, out=END)
    steps_block(c, t, T["steps"], STEP_AT, END, Dark, y=440, width=400, title_size=44, body_size=29, numeral_size=150)


def overlay(c, t):
    """Drawn in the chapter's own seconds, over the scene."""
    fact_plate(c, T["fact"], COLUMN_X, 930, t, 18.2, 37.6, Dark, "shield-check")
