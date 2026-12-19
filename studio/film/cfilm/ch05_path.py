"""Scene 4: the path of one payment (50 s, at its own pace). The whole scheme stays in frame on a strict grid: terminal,
then the Celeste server (gateway, internal bus, four services, two stores), then the bank. The active
service opens to show what happens inside it; packets move slowly enough to follow and pass behind
cards instead of over their text."""
import math
from functools import lru_cache

import numpy as np
import skia

from . import ch04_checkout as s03_buyer, device, ui
from .base import (EASE_IO, TEXTS, Light, appear, background, badge, card, check_mark, clamp, fit, flow, glow, header,
                   icon, keys, land, lerp, linear, measure, paint, ramp, rgb, rrect, steps_block, text, tick, trimmed,
                   vanish, window)
from .head import LINKS, head, landmarks

T = TEXTS["s04"]
N = T["nodes"]
D = T["detail"]
STEP_AT = (2.0, 7.4, 12.4, 31.0, 41.2)
END = 48.5

TILL = (565.0, 600.0, 340.0)
WIRE_Y = TILL[1]
TILL_EDGE = TILL[0] + 0.256 * TILL[2] + 4
PERIMETER = (790.0, 200.0, 1600.0, 990.0)
GATE = (806.0, 462.0, 136.0, 276.0)
BUS_X = 972.0
MX, MW = 1002.0, 438.0
STORE_X = 1520.0
BANK_X, BANK_W, BANK_H = 1630.0, 190.0, 196.0
PILL_W, PILL_H = 46.0, 32.0
MODULES = ("recognition", "search", "payment", "journal")
GLYPHS = {"recognition": "scan-face", "search": "database", "payment": "credit-card", "journal": "layers"}
OPEN = {"recognition": [(14.0, 18.2)], "search": [(18.4, 23.2)], "payment": [(35.8, 40.8)], "journal": [(41.8, 47.0)]}
LIT = {"recognition": [(13.8, 18.4)], "search": [(18.6, 23.4)], "payment": [(35.6, 40.9)], "journal": [(41.6, 47.2)]}
DONE = {"recognition": (17.4, T["states"][1]), "search": (22.0, T["states"][2]), "payment": (37.6, T["states"][4]),
        "journal": (45.2, T["states"][5])}
STORES = {"search": (0, (19.6, 21.4)), "journal": (1, (44.8, None))}
GATE_PASSES = ((8.0, 30.0), (33.9, 1e9))
GATE_LIT = ((7.6, 13.2), (33.6, 35.9))
ROW_STEP = 0.3
COLLAPSED, EXPANDED, GAP, TOP = 100.0, 300.0, 14.0, 286.0
PAID = 40.2


def openness(name, t):
    return max((ramp(t, a, a + 0.6) * (1 - ramp(t, b, b + 0.6)) for a, b in OPEN[name]), default=0.0)


def layout(t):
    """Top y and height of each service at time t."""
    y, out = TOP, {}
    for name in MODULES:
        h = COLLAPSED + (EXPANDED - COLLAPSED) * openness(name, t)
        out[name] = (y, h)
        y += h + GAP
    return out


def centre_y(name, t):
    return layout(t)[name][0] + COLLAPSED / 2


def bank_y(t):
    """The bank stays level with the payment bridge, so its wire is always one straight line."""
    return centre_y("payment", t)


def gate_edges():
    x, y, w, h = GATE
    return x, x + w


def path_till_gate():
    return [(TILL_EDGE, WIRE_Y), (gate_edges()[0], WIRE_Y)]


def path_gate_module(name, t):
    y = centre_y(name, t)
    return [(gate_edges()[1], WIRE_Y), (BUS_X, WIRE_Y), (BUS_X, y), (MX, y)]


def path_module_module(a, b, t):
    ya, yb = centre_y(a, t), centre_y(b, t)
    return [(MX, ya), (BUS_X, ya), (BUS_X, yb), (MX, yb)]


def path_module_bank(t):
    y = bank_y(t)
    return [(MX + MW, y), (BANK_X, y)]


def along(pts, u):
    seg = [math.dist(a, b) for a, b in zip(pts, pts[1:])]
    d = clamp(u) * sum(seg)
    for (a, b), length in zip(zip(pts, pts[1:]), seg):
        if d <= length:
            k = d / length if length else 0
            return a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k
        d -= length
    return pts[-1]


def _polyline(c, pts, p):
    path = skia.Path()
    path.moveTo(*pts[0])
    for q in pts[1:]:
        path.lineTo(*q)
    c.drawPath(path, p)


def packets(t):
    """(start, end, path, caption on the terminal wire, glyph, colour)."""
    back_search = path_gate_module("search", t)[::-1] + path_till_gate()[::-1]
    back_bank = path_module_bank(t)[::-1] + path_gate_module("payment", t)[::-1] + path_till_gate()[::-1]
    return [
        (3.4, 5.0, path_till_gate(), T["packets"][0], "scan-face", "0A62F0"),
        (12.9, 14.0, path_gate_module("recognition", t), None, "scan-face", "0A62F0"),
        (18.6, 19.5, path_module_module("recognition", "search", t), None, "search", "0A62F0"),
        (23.2, 24.6, back_search, T["packets"][1], "check", "0E8F5B"),
        (32.4, 33.8, path_till_gate(), T["packets"][2], "credit-card", "0A62F0"),
        (34.9, 35.8, path_gate_module("payment", t), None, "credit-card", "0A62F0"),
        (36.4, 37.4, path_module_bank(t), None, "credit-card", "0A62F0"),
        (38.2, 40.2, back_bank, T["packets"][3], "check", "0E8F5B"),
        (41.4, 42.2, path_module_module("payment", "journal", t), None, "layers", "0A62F0"),
    ]


def _solid(t):
    """What a packet passes behind: the terminal, the gateway, every service and the bank."""
    x0, x1 = gate_edges()
    h = TILL[2]
    rects = [(TILL[0] - 0.26 * h, TILL[1] - 0.53 * h, TILL_EDGE - 2, TILL[1] + 0.53 * h),
             (x0 + 1, GATE[1], x1 - 1, GATE[1] + GATE[3]),
             (BANK_X + 1, bank_y(t) - BANK_H / 2, BANK_X + BANK_W, bank_y(t) + BANK_H / 2)]
    for y, h in layout(t).values():
        rects.append((MX + 1, y, MX + MW - 1, y + h))
    return rects


def _hidden(x, y, rects, mx=0.0, my=0.0):
    """True when a mark at (x, y), `mx` by `my` from its centre to its edge, touches any of `rects`."""
    return any(a - mx < x < c + mx and b - my < y < d + my for a, b, c, d in rects)


def _ease_inverse(v):
    lo, hi = 0.0, 1.0
    for _ in range(30):
        mid = (lo + hi) / 2
        if EASE_IO(mid) < v:
            lo = mid
        else:
            hi = mid
    return lo


def _on_wire(t0, t1, pts):
    """When a packet travels the terminal wire: the whole trip out, or the last leg back."""
    if pts[0][0] <= TILL_EDGE + 1:
        return t0, t1
    seg = [math.dist(a, b) for a, b in zip(pts, pts[1:])]
    u = (sum(seg) - seg[-1]) / sum(seg)
    return t0 + (t1 - t0) * _ease_inverse(u), t1


def _packet(c, t, t0, t1, pts, glyph, color, rects):
    if not t0 - 0.1 <= t <= t1 + 0.6:
        return
    if t > t1:
        v = (t - t1) / 0.6
        x, y = pts[-1]
        c.drawCircle(x, y, 12 + 40 * v, paint(color, 0.6 * (1 - v), stroke=2.5))
        return
    u = EASE_IO((t - t0) / (t1 - t0))
    a = appear(t, t0 - 0.1, 0.25) * vanish(t, t1 - 0.05, 0.12)
    for k in range(18, 0, -1):
        x, y = along(pts, u - k * 0.009)
        if not _hidden(x, y, rects):
            c.drawCircle(x, y, max(1.0, 6.0 - k * 0.3), paint(color, 0.42 * (1 - k / 19) * a))
    x, y = along(pts, u)
    if _hidden(x, y, rects, PILL_W / 2 + 2, PILL_H / 2 + 2):
        return
    glow(c, x, y, 42, color, 0.45 * a)
    rrect(c, x - PILL_W / 2, y - PILL_H / 2, PILL_W, PILL_H, PILL_H / 2, paint("FFFFFF", a))
    rrect(c, x - PILL_W / 2, y - PILL_H / 2, PILL_W, PILL_H, PILL_H / 2, paint(color, a, stroke=2.2))
    icon(c, glyph, x, y, 19, color, a, 2.2)


def _payload(c, t, items):
    """What travels the terminal wire, named once above it at a fixed place."""
    cx = (TILL_EDGE + gate_edges()[0]) / 2
    room = gate_edges()[0] - TILL_EDGE - 12
    for label, color, (a0, a1) in items:
        v = window(t, a0 - 0.15, a1 + 0.2, 0.3, 0.4)
        if v <= 0.003:
            continue
        size = fit(label, "label", 16, room - 24)
        w = measure(label, "label", size) + 24
        y = WIRE_Y - 50 + (1 - v) * 6
        rrect(c, cx - w / 2, y + 2, w, 30, 15, paint("0B1258", 0.10 * v, blur=7))
        rrect(c, cx - w / 2, y, w, 30, 15, paint("FFFFFF", v))
        rrect(c, cx - w / 2, y, w, 30, 15, paint(color, 0.7 * v, stroke=1.5))
        text(c, label, cx, y + 21, "label", size, color, v, align="c")


def _lit(spans, t):
    return max((window(t, a, b, 0.35, 0.5) for a, b in spans), default=0.0)


def _template_bars(c, x, y, w, h, t, at, a, color="0A62F0"):
    rng = np.random.default_rng(31)
    vals = rng.uniform(0.25, 1.0, (8, 6))
    cw, ch = w / 6, h / 8
    for r in range(8):
        for q in range(6):
            fill = clamp((t - at - (r * 6 + q) * 0.012) / 0.25)
            if fill <= 0:
                continue
            rrect(c, x + q * cw + 2, y + r * ch + 2, (cw - 4) * vals[r, q], ch - 5, 2.5,
                  paint(color, (0.25 + 0.7 * vals[r, q]) * a * fill))


def _detail_recognition(c, x, y, t, a):
    photo = appear(t, 14.6, 0.5)
    gone = ramp(t, 16.7, 17.4)
    if photo > 0:
        card(c, x + 16, y + 14, 108, 146, 16, Light, a * photo, shadow=0.4)
        c.save()
        c.clipRRect(skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(x + 16, y + 14, 108, 146), 16, 16), True)
        c.drawRect(skia.Rect.MakeXYWH(x + 16, y + 14, 108, 146), paint("DCE6F8", a * photo))
        v = a * photo * (1 - gone)
        head(c, x + 70, y + 80, 0.62, a=v, wire=0, points=0, color="0A62F0", fill="7899C5")
        for ex in (-11, 11):
            c.drawOval(skia.Rect.MakeXYWH(x + 70 + ex - 5, y + 70, 10, 5), paint("0B1258", 0.7 * v))
        c.drawLine(x + 70, y + 76, x + 68, y + 88, paint("0B1258", 0.45 * v, stroke=1.6))
        c.drawArc(skia.Rect.MakeXYWH(x + 61, y + 89, 18, 8), 10, 160, False, paint("0B1258", 0.6 * v, stroke=1.8))
        if gone > 0:
            for k in range(14):
                px = x + 40 + (k * 37) % 80
                py = y + 120 - gone * 90 - (k * 23) % 40
                c.drawCircle(px, py, 7 + 9 * gone, paint("8FD8FF", 0.4 * (1 - gone) * a, blur=6))
        c.restore()
        label = D["deleted"] if gone > 0.5 else D["photo"]
        text(c, label, x + 70, y + 186, "text", 17, Light.bad if gone > 0.5 else Light.text2, a * photo, align="c")
    pts = appear(t, 15.2, 0.5)
    if pts > 0:
        icon(c, "chevron-right", x + 146, y + 87, 24, Light.text3, a * pts)
        lm = landmarks(0, 0)
        cx, cy, k = x + 218, y + 87, 0.64
        prog = ramp(t, 15.2, 16.1)
        for i, j in LINKS:
            v = clamp((prog * 1.25 - (i + j) / 62) * 5)
            if v > 0:
                c.drawLine(cx + lm[i][0] * k, cy + lm[i][1] * k, cx + lm[j][0] * k, cy + lm[j][1] * k,
                           paint("0A62F0", 0.5 * a * v, stroke=1.2))
        for i, p in enumerate(lm):
            v = clamp(prog * 1.4 - i / 80)
            if v > 0:
                c.drawCircle(cx + p[0] * k, cy + p[1] * k, 2.6 * v, paint("0B1258", a))
        text(c, D["points"], cx, y + 186, "text", 17, Light.text2, a * pts, align="c")
    tpl = appear(t, 15.9, 0.5)
    if tpl > 0:
        icon(c, "chevron-right", x + 290, y + 87, 24, Light.text3, a * tpl)
        _template_bars(c, x + 318, y + 22, 96, 132, t, 15.9, a)
        text(c, D["template"], x + 366, y + 186, "text", 16, Light.text2, a * tpl, align="c")


RECORDS = [f"{n:04d}" for n in np.random.default_rng(44).integers(1000, 9999, 36)]
MATCH = 27


def _detail_search(c, x, y, t, a):
    cx, top = x + 52, y + 34
    for yy in (top, top + 34, top + 68):
        c.drawOval(skia.Rect.MakeXYWH(cx - 36, yy, 72, 24), paint("EAF2FB", a))
        c.drawOval(skia.Rect.MakeXYWH(cx - 36, yy, 72, 24), paint("0A62F0", 0.8 * a, stroke=2))
    c.drawLine(cx - 36, top + 12, cx - 36, top + 80, paint("0A62F0", 0.8 * a, stroke=2))
    c.drawLine(cx + 36, top + 12, cx + 36, top + 80, paint("0A62F0", 0.8 * a, stroke=2))
    for k, line in enumerate(D["db"]):
        text(c, line, cx, y + 150 + k * 19, "text", fit(line, "text", 15, 92), Light.text2, a, align="c")
    lx, ly, lh = x + 104, y + 12, 176
    lw = MW - 104 - 14
    rrect(c, lx, ly, lw, lh, 16, paint("F3F7FD", a))
    rrect(c, lx, ly, lw, lh, 16, paint("D5E1F3", a, stroke=1.5))
    row = 40.0
    mid = ly + lh / 2 - row / 2
    scroll = keys(t, [(18.8, 0.0), (19.6, 4.0), (20.8, 18.0), (22.0, float(MATCH))])
    found = appear(t, 22.0, 0.4)
    rrect(c, lx + 6, mid, lw - 12, row, 10, paint("0A62F0" if found < 0.5 else "0E8F5B", (0.10 + 0.08 * found) * a))
    bars_x = lx + 46 + measure(f"{D['client']} •••• 0000", "body", 16) + 18
    c.save()
    c.clipRRect(skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(lx, ly, lw, lh), 16, 16), True)
    for i, rec in enumerate(RECORDS):
        ry = mid + (i - scroll) * row
        if ry < ly - row or ry > ly + lh:
            continue
        hit = found if i == MATCH else 0.0
        color = Light.ok if hit > 0.5 else Light.text
        c.drawCircle(lx + 24, ry + row / 2, 12, paint("DCE6F8" if hit < 0.5 else "D3F1E4", a))
        icon(c, "user-check" if hit > 0.5 else "users", lx + 24, ry + row / 2, 15,
             Light.accent if hit < 0.5 else Light.ok, a, 2.0)
        text(c, f"{D['client']} •••• {rec}", lx + 46, ry + 26, "body", 16, color,
             a * (0.55 + 0.45 * (1 - abs(ry - mid) / 90)))
        rng = np.random.default_rng(i)
        for q in range(7):
            v = rng.uniform(0.3, 1)
            rrect(c, bars_x + q * 12, ry + 14 + (1 - v) * 12, 7, 12 * v + 2, 2,
                  paint("7FB3E6" if hit < 0.5 else "3DBE88", 0.8 * a))
        if hit > 0:
            tick(c, lx + lw - 24, ry + row / 2, 11, Light.ok, t, 22.0, a)
    c.restore()


def _detail_payment(c, x, y, t, a):
    card(c, x + 18, y + 14, MW - 36, 164, 18, Light, a, shadow=0.3)
    text(c, D["sale"][0], x + 42, y + 58, "text", 20, Light.text2, a)
    text(c, D["sale"][1], x + MW - 42, y + 62, "semi", 34, Light.text, a, align="r")
    c.drawLine(x + 42, y + 92, x + MW - 42, y + 92, paint("E2E7F2", a, stroke=1.5))
    text(c, N["bank"][0], x + 42, y + 138, "text", 20, Light.text2, a)
    wait = window(t, 36.4, 37.6, 0.2, 0.2)
    if wait > 0:
        for k in range(3):
            v = 0.5 + 0.5 * math.sin(t * 8 - k * 0.9)
            c.drawCircle(x + MW - 90 + k * 20, y + 131, 5, paint(Light.accent, (0.3 + 0.6 * v) * a * wait))
    ok = appear(t, 37.6, 0.4)
    if ok > 0:
        text(c, D["approved"], x + MW - 76, y + 140, "semi", 26, Light.ok, a * ok, align="r")
        tick(c, x + MW - 52, y + 131, 15, Light.ok, t, 37.6, a)


def _detail_journal(c, x, y, t, a):
    icon(c, "eye-off", x + MW - 40, y + 30, 22, Light.text3, a)
    for i, label in enumerate(T["journal"]):
        u = land(t, 42.4 + i * 0.5, 0.5)
        if u <= 0:
            continue
        yy = y + 14 + i * 34 + (1 - min(u, 1.015)) * 16
        v = clamp(u) * a
        rrect(c, x + 18, yy, MW - 96, 28, 9, paint("F3F7FD", v))
        c.drawCircle(x + 38, yy + 14, 9, paint(Light.ok, v))
        check_mark(c, x + 38, yy + 14, 10, "FFFFFF", v, 1.0, 2.2)
        text(c, label, x + 58, yy + 20, "body", 17, Light.text, v)
        text(c, f"#{4180 + i}", x + MW - 90, yy + 20, "text", 15, Light.text3, v, align="r")


DETAILS = {"recognition": _detail_recognition, "search": _detail_search, "payment": _detail_payment,
           "journal": _detail_journal}


def _module(c, t, name, y, h, build):
    if build <= 0.003:
        return
    a = clamp(build)
    lit = _lit(LIT[name], t)
    done_at, status = DONE[name]
    done = window(t, done_at, 1e9, 0.4, 0.4)
    x = MX
    if lit > 0:
        rrect(c, x - 5, y - 5, MW + 10, h + 10, 26, paint("0A62F0", 0.22 * lit * a, blur=18))
    card(c, x, y, MW, h, 22, Light, a, shadow=0.7)
    if lit > 0:
        rrect(c, x + 1.2, y + 1.2, MW - 2.4, h - 2.4, 21, paint("0A62F0", lit * a, stroke=2.4))
    badge(c, GLYPHS[name], x + 48, y + 50, 58, Light, a, filled=lit > 0.5)
    title, sub = N[name]
    text(c, title, x + 92, y + 44, "semi", 25, Light.text, a)
    text(c, sub, x + 92, y + 74, "text", 18, Light.text2, a * (1 - done))
    if done > 0:
        tick(c, x + 101, y + 68, 10, Light.ok, t, done_at, a * done)
        text(c, status, x + 118, y + 74, "label", 18, Light.ok, a * done)
    o = openness(name, t)
    if o > 0.02:
        c.save()
        c.clipRect(skia.Rect.MakeXYWH(x, y + 92, MW, h - 92))
        DETAILS[name](c, x, y + 96, t, a * clamp((o - 0.35) / 0.65))
        c.restore()


def _perimeter(c, t):
    """The Celeste server: one glass room with everything Celeste runs inside it."""
    drawn = ramp(t, 0.4, 1.8)
    if drawn <= 0:
        return
    u = appear(t, 0.3, 0.9)
    x0, y0, x1, y1 = PERIMETER
    rrect(c, x0 + 8, y0 + 26, x1 - x0 - 16, y1 - y0 - 14, 38, paint("0B1258", 0.07 * u, blur=34))
    rrect(c, x0, y0, x1 - x0, y1 - y0, 38,
          paint(shader=linear((x0, y0), (x1, y1), [rgb("FFFFFF", 0.62), rgb("E3EDFB", 0.42)]), a=u))
    p = skia.Path()
    p.addRoundRect(skia.Rect.MakeLTRB(x0, y0, x1, y1), 38, 38)
    c.drawPath(p, trimmed(paint("0A62F0", 0.14, stroke=9, blur=7), drawn))
    c.drawPath(p, trimmed(paint("0A62F0", 0.5, stroke=2), drawn))
    icon(c, "server", x0 + 34, y0 + 44, 25, Light.accent, u)
    text(c, N["server"][0], x0 + 58, y0 + 53, "semi", 26, Light.text, u)
    text(c, N["server"][1], x1 - 24, y0 + 53, "text", 18, Light.text2, u, align="r")


def _gate(c, t):
    u = land(t, 0.5, 0.8)
    if u <= 0:
        return
    a = clamp(u)
    x, y, w, h = GATE
    y += (1 - min(u, 1.0)) * 16
    lit = _lit(GATE_LIT, t)
    if lit > 0:
        rrect(c, x - 5, y - 5, w + 10, h + 10, 26, paint("0A62F0", 0.22 * lit * a, blur=18))
    card(c, x, y, w, h, 22, Light, a, shadow=0.7)
    if lit > 0:
        rrect(c, x + 1.2, y + 1.2, w - 2.4, h - 2.4, 21, paint("0A62F0", lit * a, stroke=2.4))
    badge(c, "shield-check", x + w / 2, y + 48, 54, Light, a, filled=lit > 0.5)
    text(c, N["gateway"][0], x + w / 2, y + 106, "semi", 23, Light.text, a, align="c")
    for i, label in enumerate(T["checks"]):
        ry = y + 142 + i * 32
        on = max(window(t, at + i * ROW_STEP, out, 0.3, 0.4) for at, out in GATE_PASSES)
        c.drawCircle(x + 22, ry, 8.5, paint("C9D8EE", a * (1 - on), stroke=1.8))
        for at, out in GATE_PASSES:
            v = window(t, at + i * ROW_STEP, out, 0.3, 0.4)
            if v > 0:
                tick(c, x + 22, ry, 8.5, Light.ok, t, at + i * ROW_STEP, a * v)
        text(c, label, x + 38, ry + 5, "text", fit(label, "text", 15, w - 46), Light.text if on > 0.5 else Light.text2, a)
    ok = max(window(t, at + 3 * ROW_STEP + 0.05, out, 0.4, 0.4) for at, out in GATE_PASSES)
    label = T["states"][0]
    size = fit(label, "label", 15, w - 16)
    text(c, label, x + w / 2, y + h - 22, "label", size, Light.ok, a * ok, align="c")
    text(c, N["gateway"][1], x + w / 2, y + h - 22, "text", fit(N["gateway"][1], "text", 14, w - 16), Light.text3,
         a * (1 - ok), align="c")


def _store(c, t, name):
    index, _ = STORES[name]
    u = land(t, 1.0 + index * 0.15, 0.8)
    if u <= 0:
        return
    a = clamp(u)
    y = centre_y(name, t)
    x, w, h, e = STORE_X, 56.0, 60.0, 16.0
    top = y - h / 2
    body = skia.Path()
    body.addRect(skia.Rect.MakeXYWH(x - w / 2, top + e / 2, w, h - e))
    body.addOval(skia.Rect.MakeXYWH(x - w / 2, top + h - e, w, e))
    c.drawOval(skia.Rect.MakeXYWH(x - w / 2 + 4, top + h - e / 2 + 4, w - 8, e), paint("0B1258", 0.12 * a, blur=6))
    c.drawPath(body, paint(shader=linear((x - w / 2, 0), (x + w / 2, 0), ["D6E4F8", "F4F8FE", "C9DAF3"]), a=a))
    for k in (1, 2):
        c.drawArc(skia.Rect.MakeXYWH(x - w / 2, top + k * (h - e) / 3, w, e), 0, 180, False,
                  paint("9DB8E3", a, stroke=1.4))
    c.drawArc(skia.Rect.MakeXYWH(x - w / 2, top + h - e, w, e), 0, 180, False, paint("9DB8E3", a, stroke=1.6))
    c.drawLine(x - w / 2, top + e / 2, x - w / 2, top + h - e / 2, paint("9DB8E3", a, stroke=1.6))
    c.drawLine(x + w / 2, top + e / 2, x + w / 2, top + h - e / 2, paint("9DB8E3", a, stroke=1.6))
    c.drawOval(skia.Rect.MakeXYWH(x - w / 2, top, w, e), paint("FFFFFF", a))
    c.drawOval(skia.Rect.MakeXYWH(x - w / 2, top, w, e), paint("0A62F0", 0.7 * a, stroke=1.8))
    label = T["stores"][index]
    text(c, label, x, top + h + 22, "text", fit(label, "text", 15, PERIMETER[2] - MX - MW - 16), Light.text2, a,
         align="c")


def _store_links(c, t):
    for name, (index, (ask, answer)) in STORES.items():
        y = centre_y(name, t)
        a = (MX + MW, y)
        b = (STORE_X - 30, y)
        out = window(t, ask, answer if answer else ask + 2.4, 0.3, 0.5)
        if out > 0:
            flow(c, a, b, t, ask, 0.5, "0A62F0", out, width=2.5, arrow=True)
        if answer:
            back = window(t, answer, answer + 1.4, 0.3, 0.5)
            if back > 0:
                flow(c, b, a, t, answer, 0.5, "0E8F5B", back, width=2.5, arrow=True)


def _bank(c, t):
    u = land(t, 0.8, 0.8)
    if u <= 0:
        return
    a = clamp(u)
    x, w, h = BANK_X, BANK_W, BANK_H
    y = bank_y(t) - h / 2 + (1 - min(u, 1.0)) * 16
    lit = _lit([(36.4, 38.0)], t)
    ok = window(t, 37.6, 41.0, 0.4, 0.6)
    color = "0E8F5B" if ok > 0.3 else "0A62F0"
    if lit + ok > 0:
        rrect(c, x - 8, y - 8, w + 16, h + 16, 34, paint(color, 0.28 * max(lit, ok) * a, blur=22))
    card(c, x, y, w, h, 28, Light, a)
    if lit + ok > 0:
        rrect(c, x + 1.2, y + 1.2, w - 2.4, h - 2.4, 27, paint(color, max(lit, ok) * a, stroke=2.6))
    badge(c, "landmark", x + w / 2, y + 62, 70, Light, a, filled=max(lit, ok) > 0.5, color=color)
    text(c, N["bank"][0], x + w / 2, y + 138, "semi", 28, Light.text, a, align="c")
    text(c, N["bank"][1], x + w / 2, y + 168, "text", fit(N["bank"][1], "text", 18, w - 24), Light.text2, a, align="c")
    if ok > 0:
        label = T["states"][4]
        lw = measure(label, "label", 19) + 50
        card(c, x + w / 2 - lw / 2, y + h + 20, lw, 40, 20, Light, ok, shadow=0.5)
        tick(c, x + w / 2 - lw / 2 + 22, y + h + 40, 10.5, Light.ok, t, 37.6, ok)
        text(c, label, x + w / 2 - lw / 2 + 39, y + h + 47, "label", 19, Light.ok, ok)


@lru_cache(maxsize=64)
def _till_screen(kind, step):
    if kind == "found":
        return ui.screen_image(ui.scan, phase="analysing", chips=(2, 2, -1, -1), ring=0.45)
    if kind == "smile":
        s = step / 24
        return ui.screen_image(ui.scan, phase="smile", chips=(2, 2, 2, -1), ring=0.45 + 0.4 * s, smile=s)
    if kind == "confirmed":
        return ui.screen_image(ui.scan, phase="confirmed", chips=(2, 2, 2, 2), ring=1.0, smile=1.0)
    return ui.screen_image(ui.success, t=2.0)


def _blend(a_img, b_img, k):
    surface = skia.Surface(720, 1280)
    c = surface.getCanvas()
    c.drawImage(a_img, 0, 0)
    p = skia.Paint()
    p.setAlphaf(clamp(k))
    c.drawImage(b_img, 0, 0, skia.SamplingOptions(), p)
    return surface.makeImageSnapshot().withDefaultMipmaps()


def _till(c, t):
    if t < 1.0:
        screen = s03_buyer.screen_at(21.83 + t)
    elif t < 1.6:
        screen = _blend(s03_buyer.screen_at(21.83 + t), _till_screen("found", 0), ramp(t, 1.0, 1.6))
    elif t < 24.9:
        screen = _till_screen("found", 0)
    elif t < 26.9:
        screen = _till_screen("smile", int(round(24 * ramp(t, 25.1, 26.4))))
    elif t < PAID:
        screen = _till_screen("confirmed", 0)
    else:
        screen = ui.screen_image(ui.success, t=t - PAID)
    glide = ramp(t, 0.0, 1.7)
    x0, y0, h0, yaw0 = s03_buyer.pose(21.83)
    x, y = lerp(x0, TILL[0], glide), lerp(y0, TILL[1], glide)
    h, yaw = lerp(h0, TILL[2], glide), lerp(yaw0, 10.0, glide)
    podium = 1 - ramp(t, 0.0, 0.7)
    paid = window(t, PAID, 60.0, 0.6, 0.5)
    if paid > 0:
        glow(c, x, y, 280, "0E8F5B", 0.22 * paid)
    before = 1 - ramp(t, 0.0, 0.9)
    if before > 0:
        glow(c, x0, y0, 560, "0E8F5B", 0.16 * before)
    if podium > 0.003:
        device.podium(c, x0, s03_buyer.PODIUM_TOP, 620, a=podium)
    device.terminal(c, x, y, h, yaw, screen, "light", halo=lerp(0.22, 0.18, glide), shadow=glide > 0.6)
    label = appear(t, 1.4, 0.7)
    text(c, N["till"][0], TILL[0], TILL[1] + TILL[2] / 2 + 46, "semi", 26, Light.text, label, align="c")
    text(c, N["till"][1], TILL[0], TILL[1] + TILL[2] / 2 + 74, "text", 18, Light.text2, label, align="c")


def _smile_callout(c, t):
    v = window(t, 25.0, 29.5, 0.5, 0.5)
    if v <= 0.003:
        return
    x, y, w, h = TILL[0] - 160, 250.0, 320.0, 128.0
    card(c, x, y + (1 - v) * 20, w, h, 30, Light, v)
    cx, cy = x + 66, y + h / 2 + (1 - v) * 20
    c.save()
    clip = skia.Path()
    clip.addCircle(cx, cy, 46)
    c.clipPath(clip, True)
    c.drawCircle(cx, cy, 46, paint("DCE6F8", v))
    head(c, cx, cy + 6, 0.64, smile=ramp(t, 25.2, 26.4), a=v, color="0A62F0", fill="7899C5", point_color="0B1258")
    c.restore()
    c.drawCircle(cx, cy, 46, paint("0A62F0" if t < 26.9 else "0E8F5B", 0.8 * v, stroke=2.5))
    ok = appear(t, 26.9, 0.4)
    text(c, D["smile_ok"][0], x + 128, cy - 4, "semi", fit(D["smile_ok"][0], "semi", 26, 130),
         Light.text if ok < 0.5 else Light.ok, v)
    text(c, D["smile_ok"][1], x + 128, cy + 26, "text", fit(D["smile_ok"][1], "text", 21, 130), Light.text2, v)
    if ok > 0:
        tick(c, x + w - 32, cy, 14, Light.ok, t, 26.9, v)


def _wires(c, t):
    drawn = ramp(t, 0.9, 2.1)
    if drawn <= 0:
        return
    wire = paint(Light.wire, 1.0, stroke=3)
    gx0, gx1 = gate_edges()
    _polyline(c, path_till_gate(), trimmed(paint(Light.wire, 1.0, stroke=3), drawn))
    lay = layout(t)
    ys = [lay[n][0] + COLLAPSED / 2 for n in MODULES]
    _polyline(c, [(gx1, WIRE_Y), (BUS_X, WIRE_Y)], trimmed(paint(Light.wire, 1.0, stroke=3), drawn))
    _polyline(c, [(BUS_X, min(ys + [WIRE_Y])), (BUS_X, max(ys + [WIRE_Y]))], trimmed(paint(Light.wire, 1.0, stroke=3), drawn))
    for y in ys:
        _polyline(c, [(BUS_X, y), (MX, y)], trimmed(paint(Light.wire, 1.0, stroke=3), drawn))
    for name in STORES:
        y = centre_y(name, t)
        c.drawLine(MX + MW, y, MX + MW + (STORE_X - 30 - MX - MW) * drawn, y, wire)
    by = bank_y(t)
    c.drawLine(MX + MW, by, MX + MW + (BANK_X - MX - MW) * drawn, by, wire)
    for x, y in ((BUS_X, WIRE_Y),) + tuple((BUS_X, y) for y in ys):
        c.drawCircle(x, y, 4.5 * drawn, paint("B5C4DE"))
    for x, y in ((PERIMETER[0], WIRE_Y), (PERIMETER[2], by)):
        c.drawCircle(x, y, 6.5 * drawn, paint("FFFFFF"))
        c.drawCircle(x, y, 6.5 * drawn, paint("0A62F0", 0.6, stroke=2))
    cap = appear(t, 1.8, 0.6)
    if cap > 0:
        cx = (TILL_EDGE + gx0) / 2
        w = measure(T["wire"], "text", 15) + 24
        icon(c, "lock", cx - w / 2 + 8, WIRE_Y + 26, 15, Light.text3, cap, 2.0)
        text(c, T["wire"], cx - w / 2 + 22, WIRE_Y + 31, "text", 15, Light.text3, cap)


def scene(c, t):
    k = ramp(t, 0.0, 2.2)
    background(c, Light, t, focus=(lerp(1300, 1500, k), lerp(110, 130, k)))
    _perimeter(c, t)
    _wires(c, t)
    _store_links(c, t)
    lay = layout(t)
    for i, name in enumerate(MODULES):
        y, h = lay[name]
        _module(c, t, name, y, h, land(t, 0.55 + i * 0.1, 0.8))
    for name in STORES:
        _store(c, t, name)
    _gate(c, t)
    _bank(c, t)
    _till(c, t)
    _smile_callout(c, t)
    rects = _solid(t)
    captions = []
    for t0, t1, pts, label, glyph, color in packets(t):
        _packet(c, t, t0, t1, pts, glyph, color, rects)
        if label:
            captions.append((label, color, _on_wire(t0, t1, pts)))
    _payload(c, t, captions)
    header(c, t, T["kicker"], T["title"], 0.2, Light, out=END)
    steps_block(c, t, T["steps"], STEP_AT, END, Light, y=440, width=330, title_size=44, body_size=29, numeral_size=150)
