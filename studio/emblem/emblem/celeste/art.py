"""Celeste capybara: the shapes, traced from a reference picture (1254 x 1254 px) and kept
in that space; every layout scales them onto its own grid."""
from . import geom

REF = 1254


def smooth(points, tension=0.5, closed=True):
    """A Catmull-Rom curve through the points, as cubic Bezier segments of an SVG path."""
    n = len(points)
    out = [f"M {points[0][0]:.1f} {points[0][1]:.1f}"]
    last = n if closed else n - 1
    for i in range(last):
        p0 = points[(i - 1) % n] if closed or i > 0 else points[0]
        p1 = points[i]
        p2 = points[(i + 1) % n]
        p3 = points[(i + 2) % n] if closed or i + 2 < n else points[-1]
        k = tension / 3
        c1 = (p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k)
        c2 = (p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k)
        out.append(f"C {c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {p2[0]:.1f} {p2[1]:.1f}")
    if closed:
        out.append("Z")
    return " ".join(out)


HEAD = [
    (470, 334), (610, 312), (760, 322), (890, 356), (990, 408), (1058, 470), (1088, 548),
    (1088, 640), (1066, 720), (1024, 776), (952, 806), (850, 806), (740, 778), (615, 740),
    (500, 722), (400, 724), (300, 750), (205, 798), (146, 840), (168, 728), (213, 608),
    (275, 496), (345, 408),
]
BODY_TOP = [(140, 878), (250, 802), (400, 754), (530, 752), (655, 780), (760, 840), (836, 918),
            (884, 1000), (906, 1078)]
BODY_BOTTOM = 1080
BACK_EAR = (408, 338, 90)
BACK_EAR_INNER = (426, 346, 47)
FRONT_EAR = (600, 322, 66)
EYE = (595, 455, 44)
EYE_LIGHT = (579, 437, 13)
NOSE = "M 912 497 C 950 486 1000 484 1036 489 M 984 490 L 984 640 C 984 690 950 712 906 712"
NOSE_WIDTH = 40
BRACKET_WIDTH = 54
BRACKET_RADIUS = 56
BRACKET_ARM = 166
FRAME = (152, 162, 1103, 1073)


def head():
    return geom.parse(smooth(HEAD))


def body():
    top = smooth(BODY_TOP, closed=False)
    return geom.parse(f"{top} L {BODY_TOP[-1][0]} {BODY_BOTTOM} L 150 {BODY_BOTTOM} L 140 880 Z")


def bracket_lines():
    x0, y0, x1, y1 = FRAME
    r, a = BRACKET_RADIUS, BRACKET_ARM
    k = r * (1 - geom.K)
    return [
        f"M {x0} {y0 + a} L {x0} {y0 + r} C {x0} {y0 + k} {x0 + k} {y0} {x0 + r} {y0} L {x0 + a} {y0}",
        f"M {x1 - a} {y0} L {x1 - r} {y0} C {x1 - k} {y0} {x1} {y0 + k} {x1} {y0 + r} L {x1} {y0 + a}",
        f"M {x0} {y1 - a} L {x0} {y1 - r} C {x0} {y1 - k} {x0 + k} {y1} {x0 + r} {y1} L {x0 + a} {y1}",
        f"M {x1 - a} {y1} L {x1 - r} {y1} C {x1 - k} {y1} {x1} {y1 - k} {x1} {y1 - r} L {x1} {y1 - a}",
    ]


def brackets(width=BRACKET_WIDTH):
    return geom.union(*[geom.stroke(geom.parse(d), width) for d in bracket_lines()])


def nose(width=NOSE_WIDTH):
    return geom.stroke(geom.parse(NOSE), width)
