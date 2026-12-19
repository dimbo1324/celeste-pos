"""The Celeste head as a rotating 3D wireframe bust with the 31 landmarks of the app's drawing."""
import math

import numpy as np
import skia

from .base import clamp, glow, linear, paint, rgb, smile_points, svg_path, trimmed

POINTS = [(74, 113), (84, 109), (94, 113), (122, 113), (132, 109), (142, 113), (72, 98), (86, 95), (98, 99), (118, 99),
          (130, 95), (144, 98), (108, 118), (108, 132), (100, 142), (116, 142), (94, 160), (102, 156), (108, 157),
          (114, 156), (122, 160), (108, 166), (52, 120), (56, 146), (66, 166), (84, 184), (108, 194), (132, 184),
          (150, 166), (160, 146), (164, 120)]
BIG = {1, 4, 13, 16, 20, 26}
SMILE = {16: (-3, -6), 17: (-1, 4), 18: (0, 4), 19: (1, 4), 20: (3, -6), 21: (0, 5)}
LINKS = [(0, 1), (1, 2), (3, 4), (4, 5), (6, 7), (7, 8), (9, 10), (10, 11), (8, 12), (9, 12), (12, 13), (13, 14), (13, 15),
         (14, 15), (16, 17), (17, 18), (18, 19), (19, 20), (16, 21), (21, 20), (22, 23), (23, 24), (24, 25), (25, 26),
         (26, 27), (27, 28), (28, 29), (29, 30), (2, 14), (3, 15), (14, 16), (15, 20), (21, 26)]
CX, CY, RX, RY, RZ = 108.0, 116.0, 60.0, 79.0, 62.0
SHOULDERS = ("M86 186V210C60 216 30 226 14 244C4 256 0 268 0 276H216C216 268 212 256 202 244C186 226 156 216 130 210V186"
             "C122 192 115 194 108 194C101 194 94 192 86 186Z")


def _taper(dy):
    return 1.0 - 0.30 * max(0.0, dy / RY) ** 2.2


def _depth(x, y):
    dx, dy = x - CX, y - CY
    q = 1 - (dx / (RX * _taper(dy) * 1.04)) ** 2 - (dy / (RY * 1.04)) ** 2
    return -RZ * math.sqrt(max(0.0, q))


def _rotate(p, yaw):
    a = math.radians(yaw)
    x, y, z = p
    return x * math.cos(a) - z * math.sin(a), y, x * math.sin(a) + z * math.cos(a)


def landmarks(yaw=0.0, smile=0.0):
    """Landmarks in head units around the origin: (x, y, z), z negative towards the viewer."""
    out = []
    for i, (x, y) in enumerate(POINTS):
        z = _depth(x, y)
        if i in SMILE:
            x, y = x + SMILE[i][0] * smile, y + SMILE[i][1] * smile
        out.append(_rotate((x - CX, y - CY, z), yaw))
    return out


def surface(lat, lon, yaw):
    dy = RY * math.sin(lat)
    r = math.cos(lat) * _taper(dy)
    return _rotate((RX * r * math.sin(lon), dy, -RZ * math.cos(lat) * math.cos(lon)), yaw)


def head(c, cx, cy, k, yaw=0.0, smile=0.0, a=1.0, wire=1.0, points=1.0, body=1.0, color="8FD8FF", fill="3A8EF8",
         point_color="FFFFFF", shoulders=True, outline=1.0):
    """(cx, cy) is the head centre on screen, k the scale of SVG units; `outline` draws the contour progressively."""
    if a <= 0.003:
        return
    proj = lambda p: (cx + p[0] * k, cy + p[1] * k)
    rim = []
    lats = np.linspace(-math.pi / 2, math.pi / 2, 48)
    for side in (-1, 1):
        rows = []
        for lat in lats:
            candidates = [surface(lat, lon, yaw) for lon in np.linspace(side * 0.2, side * 2.6, 28)]
            rows.append(proj((max if side > 0 else min)(candidates, key=lambda p: p[0])))
        rim.extend(rows if side > 0 else rows[::-1])
    shell = skia.Path()
    shell.moveTo(*rim[0])
    for p in rim[1:]:
        shell.lineTo(*p)
    shell.close()
    if shoulders and (body > 0 or outline > 0):
        c.save()
        c.translate(cx - 108 * k, cy - CY * k)
        c.scale(k, k)
        sh = svg_path(SHOULDERS)
        if body > 0:
            c.drawPath(sh, paint(shader=linear((108, 186), (108, 276), [rgb(fill, 0.42), rgb("241E6B", 0.04)]),
                                 a=a * body))
        c.drawPath(sh, trimmed(paint(color, 0.45 * a, stroke=1.0), outline))
        c.restore()
    if body > 0:
        top, bottom = proj((0, -RY, 0))[1], proj((0, RY, 0))[1]
        c.drawPath(shell, paint(shader=linear((cx, top), (cx, bottom), [rgb(color, 0.34), rgb(fill, 0.20), rgb("241E6B", 0.14)]),
                                a=a * body))
        c.save()
        c.clipPath(shell, True)
        glow(c, cx - 26 * k, cy - 40 * k, 70 * k, "FFFFFF", 0.22 * a * body)
        c.restore()
    if outline > 0:
        c.drawPath(shell, trimmed(paint(color, 0.7 * a, stroke=max(1.2, 1.0 * k)), outline))
    if wire > 0:
        lines = []
        for lon in (-1.05, -0.5, 0.0, 0.5, 1.05):
            lines.append([surface(lat, lon, yaw) for lat in np.linspace(-1.45, 1.35, 36)])
        for lat in (-0.75, -0.25, 0.3, 0.8):
            lines.append([surface(lat, lon, yaw) for lon in np.linspace(-1.9, 1.9, 40)])
        for line in lines:
            path, pen = skia.Path(), False
            upto = int(len(line) * clamp(wire * 1.15))
            for p in line[:upto]:
                if p[2] > 8:
                    pen = False
                    continue
                if pen:
                    path.lineTo(*proj(p))
                else:
                    path.moveTo(*proj(p))
                    pen = True
            c.drawPath(path, paint(color, 0.30 * a, stroke=max(0.8, 0.55 * k)))
    if points > 0:
        lm = landmarks(yaw, smile)
        for i, j in LINKS:
            v = clamp((points * 1.25 - (i + j) / 62) * 5)
            if v > 0:
                c.drawLine(*proj(lm[i]), *proj(lm[j]), paint(color, 0.45 * a * v, stroke=max(0.8, 0.6 * k)))
        for i, p in enumerate(lm):
            u = clamp(points * 1.4 - i / 80)
            if u <= 0 or p[2] > 14:
                continue
            x, y = proj(p)
            if i in BIG:
                glow(c, x, y, 11 * k, color, 0.85 * a * u)
                c.drawCircle(x, y, 3.4 * k * u, paint(point_color, a))
            else:
                c.drawCircle(x, y, 1.9 * k * u, paint(color, a))
        mouth = smile_points(smile, 0, 0, 1)
        pts = [proj(_rotate((x, y + 160 - CY, _depth(x + CX, 160)), yaw)) for x, y in mouth]
        path = skia.Path()
        path.moveTo(*pts[0])
        path.quadTo(*pts[1], *pts[2])
        c.drawPath(path, paint(point_color, a * clamp(points), stroke=max(1.2, 1.8 * k)))
