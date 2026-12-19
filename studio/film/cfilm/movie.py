"""The Celeste YouTube film as one function of time: twelve chapters, soft transitions, the renderer.

Old scenes adapted from the investor film keep their own clocks: a piecewise time warp maps the new,
longer chapters onto them so that every step appears at its normal speed and only the pauses
between steps are stretched. `FILM_SCALE` (default 2: 3840x2160) and `FILM_FPS` (default 60) set
the output; `FILM_SCALE=1 FILM_FPS=30` gives a quick preview."""
import importlib
import math
import os
import subprocess
from multiprocessing import Pool

import numpy as np
import skia

from .base import EASE_IO, PH, PW, H, SCALE, W, clamp, glow, linear, paint, rgb
from .cinema import Camera, Finish, Transitions
from .paths import OUT, WORK

FPS = int(os.environ.get("FILM_FPS", "60"))


class TimeWarp:
    """New chapter seconds to the old scene's seconds: 1:1 for `window` seconds after every mark,
    the rest of each gap stretched evenly; slope 1 past the last mark."""

    def __init__(self, old, new, window=2.6):
        pts = []
        for i, (o, n) in enumerate(zip(old, new)):
            pts.append((n, o))
            if i + 1 < len(old) and window > 0:
                d = min(window, 0.7 * (old[i + 1] - o), 0.7 * (new[i + 1] - n))
                pts.append((n + d, o + d))
        self.pts = sorted(pts)

    def __call__(self, t):
        pts = self.pts
        if t <= pts[0][0]:
            return pts[0][1] + (t - pts[0][0])
        for (n0, o0), (n1, o1) in zip(pts, pts[1:]):
            if t <= n1:
                return o0 + (o1 - o0) * (t - n0) / max(1e-9, n1 - n0)
        return pts[-1][1] + (t - pts[-1][0])


# module, seconds, transition into it (kind, before, after), time warp (old marks, new marks, window)
CHAPTERS = (
    ("ch01_hook", 12.0, None, None),
    ("ch02_meet", 23.0, ("push", 0.7, 0.7), None),
    ("ch03_idea", 20.0, ("dawn", 0.3, 1.2), ((0.0, 18.0), (0.0, 20.0), 0)),
    ("ch04_checkout", 40.0, ("whip", 0.35, 0.35),
     ((0.0, 0.7, 3.8, 9.0, 14.4, 20.4, 21.83), (0.0, 0.7, 7.5, 17.0, 26.5, 38.0, 40.0), 2.6)),
    ("ch05_path", 50.0, ("cut", 0, 0), None),
    ("ch06_smile", 30.0, ("eclipse", 0.35, 1.55), None),
    ("ch07_security", 40.0, ("sweep", 0.65, 0.65), None),
    ("ch08_privacy", 30.0, ("push", 0.6, 0.6), None),
    ("ch09_enrol", 35.0, ("dawn", 0.3, 1.2),
     ((0.0, 1.6, 5.4, 9.4, 11.6, 15.0, 15.58), (0.0, 1.6, 9.0, 17.5, 25.0, 33.5, 35.0), 3.0)),
    ("ch10_deploy", 30.0, ("whip", 0.35, 0.35), None),
    ("ch11_today", 30.0, ("eclipse", 0.35, 1.55), None),
    ("ch12a_market", 16.0, ("sweep", 0.65, 0.65), ((0.0, 16.35), (0.0, 16.0), 0)),
    ("ch12b_final", 24.0, ("fade", 0.6, 0.8), ((0.0, 25.03), (0.0, 24.0), 0)),
)
MODULES = tuple(c[0] for c in CHAPTERS)
STARTS = tuple(sum(c[1] for c in CHAPTERS[:i]) for i in range(len(CHAPTERS)))
DURATION = sum(c[1] for c in CHAPTERS)
TRANSITIONS = {i: c[2] for i, c in enumerate(CHAPTERS) if c[2]}
WARPS = {i: TimeWarp(*c[3]) for i, c in enumerate(CHAPTERS) if c[3]}

CHUNKS = WORK / f"chunks-{PW}x{PH}-{FPS}"
# chapters 4 and 5 are joined by a match cut on the terminal: one camera move spans both
CAMERA = Camera(STARTS, tuple(ch[1] for ch in CHAPTERS), {3: (3, 4), 4: (3, 4)})
_FINISH = None
_SCENES = {}


def scene_mod(i):
    if i not in _SCENES:
        _SCENES[i] = importlib.import_module(f".{MODULES[i]}", __package__)
    return _SCENES[i]


def _draw(c, i, t):
    c.save()
    CAMERA.apply(c, i, t)
    local = t - STARTS[i]
    mod = scene_mod(i)
    mod.scene(c, WARPS[i](local) if i in WARPS else local)
    if hasattr(mod, "overlay"):
        mod.overlay(c, local)
    c.restore()


def _layer(c, i, t, alpha=1.0, blur=0.0, scale=1.0):
    p = skia.Paint()
    p.setAlphaf(clamp(alpha))
    if blur > 0.05:
        p.setImageFilter(skia.ImageFilters.Blur(blur, blur, skia.TileMode.kClamp))
    c.saveLayer(None, p)
    if abs(scale - 1) > 1e-4:
        c.translate(W / 2, H / 2)
        c.scale(scale, scale)
        c.translate(-W / 2, -H / 2)
    _draw(c, i, t)
    c.restore()


def _focus(c, i, t, u):
    e = EASE_IO(u)
    _layer(c, i - 1, t, 1.0, 22 * e, 1 + 0.045 * e)
    _layer(c, i, t, e, 22 * (1 - e), 0.975 + 0.025 * e)


def _eclipse(c, i, t, u):
    e = EASE_IO(u)
    _draw(c, i - 1, t)
    r = 1500.0
    cx = W + r - e * (W + r + 700)
    clip = skia.Path()
    clip.addCircle(cx, H / 2, r)
    clip.addRect(skia.Rect.MakeLTRB(cx, -10, W + 10, H + 10))
    c.save()
    c.clipPath(clip, True)
    _draw(c, i, t)
    c.restore()
    fade = 1 - clamp((e - 0.7) / 0.3)
    c.drawCircle(cx, H / 2, r, paint("1D7BFF", 0.45 * fade, stroke=90, blur=50))
    c.drawCircle(cx, H / 2, r, paint("8FD8FF", 0.85 * fade, stroke=5, blur=3))


def _dawn(c, i, t, u):
    e = EASE_IO(u)
    horizon = H + 200 - e * (H + 520)
    _draw(c, i - 1, t)
    c.saveLayer()
    _draw(c, i, t)
    mask = skia.Paint(Shader=linear((0, horizon), (0, horizon + 300), [rgb("000000", 0), rgb("000000", 1)]))
    mask.setBlendMode(skia.BlendMode.kDstIn)
    c.drawPaint(mask)
    c.restore()
    glow(c, W / 2, horizon + 140, 820, "FFFFFF", 0.55 * math.sin(math.pi * e))


def frame(c, t):
    index = max(i for i in range(len(STARTS)) if t >= STARTS[i])
    for i, (kind, before, after) in TRANSITIONS.items():
        a, b = STARTS[i] - before, STARTS[i] + after
        if kind != "cut" and a <= t < b:
            u = (t - a) / (b - a)
            if kind == "focus":
                _focus(c, i, t, u)
            elif kind == "eclipse":
                _eclipse(c, i, t, u)
            elif kind == "dawn":
                _dawn(c, i, t, u)
            elif kind in ("push", "sweep", "whip"):
                getattr(Transitions(_draw, _layer), kind)(c, i, t, u)
            else:
                _draw(c, i - 1, t)
                _layer(c, i, t, EASE_IO(u))
            return
    _draw(c, index, t)


def render_frame(surface, n):
    global _FINISH
    c = surface.getCanvas()
    c.clear(skia.ColorBLACK)
    c.save()
    c.scale(SCALE, SCALE)
    frame(c, n / FPS)
    c.restore()
    if _FINISH is None:
        _FINISH = Finish(PW, PH)
    _FINISH.apply(surface)
    return surface.makeImageSnapshot()


def contact_sheet(index, step, folder):
    """Frames of chapter `index` (1-based) every `step` seconds, tiled four across at quarter size."""
    folder.mkdir(parents=True, exist_ok=True)
    i = index - 1
    start, length = STARTS[i], CHAPTERS[i][1]
    times = [start + k * step for k in range(int(length / step) + 1)]
    surface = skia.Surface(PW, PH)
    tw, th = 480, 270
    cols = 4
    rows = (len(times) + cols - 1) // cols
    sheet = skia.Surface(cols * tw, rows * th)
    sc = sheet.getCanvas()
    sc.clear(skia.ColorBLACK)
    for k, s in enumerate(times):
        img = render_frame(surface, int(round(s * FPS)))
        sc.drawImageRect(img, skia.Rect.MakeXYWH((k % cols) * tw, (k // cols) * th, tw, th),
                         skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kNone))
    sheet.makeImageSnapshot().save(str(folder / f"ch{index:02d}.png"), skia.kPNG)


def stills(times, folder):
    surface = skia.Surface(PW, PH)
    for s in times:
        render_frame(surface, int(round(s * FPS))).save(f"{folder}/t{s:07.3f}.png", skia.kPNG)


_GRAIN = None


def _grain():
    """Fixed triangular noise of one code value: hides 8-bit steps in the large soft gradients."""
    global _GRAIN
    if _GRAIN is None:
        rng = np.random.default_rng(7)
        _GRAIN = [(rng.random((PH, PW, 1)) - rng.random((PH, PW, 1))).astype(np.float32)
                  for _ in range(4)]
    return _GRAIN


def to_bytes(img, n):
    arr = img.toarray(colorType=skia.kBGRA_8888_ColorType)
    rgbf = arr[..., :3].astype(np.float32) + _grain()[n % 4]
    arr[..., :3] = np.clip(rgbf + 0.5, 0, 255).astype(np.uint8)
    return arr.tobytes()


def encoder(path):
    return subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgra", "-s", f"{PW}x{PH}", "-r", str(FPS),
         "-i", "-", "-vf", "zscale=matrix=709:range=limited:dither=error_diffusion,format=yuv420p",
         "-c:v", "libx264", "-preset", "medium", "-crf", "15", "-x264-params", "aq-mode=3:aq-strength=0.9:deblock=-1,-1:rc-lookahead=20",
         "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
         "-threads", "2", str(path)], stdin=subprocess.PIPE)


def render_chunk(job):
    k, first, last = job
    path = CHUNKS / f"c{k:03d}.mp4"
    if path.exists():
        return k
    tmp = path.with_suffix(".part.mp4")
    proc = encoder(tmp)
    surface = skia.Surface(PW, PH)
    for n in range(first, last):
        proc.stdin.write(to_bytes(render_frame(surface, n), n))
    proc.stdin.close()
    if proc.wait():
        raise RuntimeError(f"ffmpeg failed on chunk {k}")
    tmp.rename(path)
    return k


def render(out, workers=12, size=240, first=0, last=None):
    chunks = CHUNKS
    chunks.mkdir(parents=True, exist_ok=True)
    total = int(round(DURATION * FPS))
    jobs = [(k, a, min(a + size, total)) for k, a in enumerate(range(0, total, size))]
    todo = [j for j in jobs if j[1] < (last or total) and j[2] > first]
    done = 0
    with Pool(workers) as pool:
        for _ in pool.imap_unordered(render_chunk, todo):
            done += 1
            if done % 4 == 0 or done == len(todo):
                print(f"chunks {done}/{len(todo)}", flush=True)
    if len(todo) < len(jobs):
        return
    listing = chunks / "list.txt"
    listing.write_text("".join(f"file 'c{k:03d}.mp4'\n" for k, _, _ in jobs), encoding="utf-8")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(listing), "-c", "copy",
                    str(out)], check=True)
    print("video", out)

