"""Small path toolkit on top of skia: parse the M/L/C/Q/Z subset, build circles from cubics, turn
strokes into outlines, boolean operations, and write a path back as SVG `d`."""
import re

import skia

K = 0.5522847498


def parse(d):
    path = skia.Path()
    tokens = re.findall(r"[MLCQZ]|-?\d+(?:\.\d+)?", d)
    i, cmd = 0, None
    while i < len(tokens):
        t = tokens[i]
        if t in "MLCQZ":
            cmd = t
            i += 1
            if cmd == "Z":
                path.close()
            continue
        n = {"M": 2, "L": 2, "C": 6, "Q": 4}[cmd]
        v = [float(x) for x in tokens[i:i + n]]
        i += n
        if cmd == "M":
            path.moveTo(*v)
            cmd = "L"
        elif cmd == "L":
            path.lineTo(*v)
        elif cmd == "C":
            path.cubicTo(*v)
        else:
            path.quadTo(*v)
    return path


def circle_d(x, y, r):
    k = r * K
    return (f"M {x + r} {y} C {x + r} {y + k} {x + k} {y + r} {x} {y + r} "
            f"C {x - k} {y + r} {x - r} {y + k} {x - r} {y} "
            f"C {x - r} {y - k} {x - k} {y - r} {x} {y - r} "
            f"C {x + k} {y - r} {x + r} {y - k} {x + r} {y} Z")


def circle(x, y, r):
    return parse(circle_d(x, y, r))


def stroke(path, width):
    paint = skia.Paint(Style=skia.Paint.kStroke_Style, StrokeWidth=width,
                       StrokeCap=skia.Paint.kRound_Cap, StrokeJoin=skia.Paint.kRound_Join)
    out = skia.Path()
    paint.getFillPath(path, out)
    return simplify(out)


def grow(path, width):
    """The shape plus a band of `width / 2` around it."""
    return union(path, stroke(path, width))


def shrink(path, width):
    """The shape minus a band of `width / 2` inside its edge."""
    return difference(path, stroke(path, width))


def op(a, b, kind):
    return skia.Op(a, b, kind)


def union(*paths):
    out = paths[0]
    for p in paths[1:]:
        out = op(out, p, skia.PathOp.kUnion_PathOp)
    return out


def difference(a, *paths):
    for p in paths:
        a = op(a, p, skia.PathOp.kDifference_PathOp)
    return a


def intersect(a, b):
    return op(a, b, skia.PathOp.kIntersect_PathOp)


def simplify(path):
    return skia.Simplify(path)


def transformed(path, scale, dx, dy):
    m = skia.Matrix()
    m.setScaleTranslate(scale, scale, dx, dy)
    out = skia.Path(path)
    out.transform(m)
    return out


def _f(v):
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return "0" if s == "-0" else s


def to_d(path):
    out = []
    it = skia.Path.Iter(path, False)
    while True:
        verb, pts = it.next()
        if verb == skia.Path.Verb.kDone_Verb:
            break
        if verb == skia.Path.Verb.kMove_Verb:
            out.append(f"M{_f(pts[0].fX)} {_f(pts[0].fY)}")
        elif verb == skia.Path.Verb.kLine_Verb:
            out.append(f"L{_f(pts[1].fX)} {_f(pts[1].fY)}")
        elif verb == skia.Path.Verb.kQuad_Verb:
            out.append(f"Q{_f(pts[1].fX)} {_f(pts[1].fY)} {_f(pts[2].fX)} {_f(pts[2].fY)}")
        elif verb == skia.Path.Verb.kConic_Verb:
            quads = skia.Path.ConvertConicToQuads(pts[0], pts[1], pts[2], it.conicWeight(), 2)
            for j in range(1, len(quads) - 1, 2):
                out.append(f"Q{_f(quads[j].fX)} {_f(quads[j].fY)} {_f(quads[j + 1].fX)} {_f(quads[j + 1].fY)}")
        elif verb == skia.Path.Verb.kCubic_Verb:
            out.append(f"C{_f(pts[1].fX)} {_f(pts[1].fY)} {_f(pts[2].fX)} {_f(pts[2].fY)} "
                       f"{_f(pts[3].fX)} {_f(pts[3].fY)}")
        elif verb == skia.Path.Verb.kClose_Verb:
            out.append("Z")
    return "".join(out)
