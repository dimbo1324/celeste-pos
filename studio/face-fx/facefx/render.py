"""The 5-second shot: the real face on the Celeste navy, a scanner line turns it into the glowing
face mesh, the smile lights the lips up in green, the line runs back and the smiling face returns
with the Celeste mark. Frames are drawn at twice the output size and reduced, for clean lines."""
import logging
import math

import cv2
import numpy as np
from mediapipe.tasks.python import vision

from . import paths

LOG = logging.getLogger("facefx.render")
W, H, SS = 1920, 1080, 2
CYAN, BLUE, GREEN, WHITE = (255, 211, 95), (255, 123, 29), (151, 220, 61), (255, 255, 255)
EDGES = [(c.start, c.end) for c in vision.FaceLandmarksConnections.FACE_LANDMARKS_TESSELATION]
LIPS = [(c.start, c.end) for c in vision.FaceLandmarksConnections.FACE_LANDMARKS_LIPS]
CONTOURS = [(c.start, c.end) for c in vision.FaceLandmarksConnections.FACE_LANDMARKS_CONTOURS]


def ease(u):
    u = min(1.0, max(0.0, u))
    return u * u * (3 - 2 * u)


def window(t, a, b):
    return ease((t - a) / max(1e-6, b - a))


class Timeline:
    """Output seconds of every beat; the source is offset so the smile lands at ~1.55 s."""
    duration = 5.0
    source_start = 0.40
    scan_down = (0.62, 1.32)
    smile_flash = 1.90
    scan_up = (3.20, 3.90)
    mark_in = 4.05


class FaceShot:
    def __init__(self, video, cache):
        data = np.load(cache)
        self.points = self._smooth(data["points"], 0.55)
        self.smile = data["smile"]
        self.masks = data["mask"]
        self.fps = float(data["fps"])
        self.cap = cv2.VideoCapture(str(video))
        self.frames = []
        while True:
            ok, frame = self.cap.read()
            if not ok:
                break
            self.frames.append(frame)
        self.src_h, self.src_w = self.frames[0].shape[:2]
        self.scale = H * SS * 1.04 / self.src_h
        self.ox = (W * SS - self.src_w * self.scale) / 2
        self.oy = (H * SS - self.src_h * self.scale) / 2 + 30 * SS
        self.bg = self._background()
        self.grain = np.random.default_rng(3).normal(0, 2.2, (H, W, 1)).astype(np.float32)
        mark = cv2.imdecode(np.fromfile(str(paths.MARK), np.uint8), cv2.IMREAD_UNCHANGED)
        self.mark = cv2.resize(mark, (150, 150), interpolation=cv2.INTER_AREA)
        self.particles = np.random.default_rng(9).random((478, 3)).astype(np.float32)
        self.clahe = cv2.createCLAHE(clipLimit=1.25, tileGridSize=(6, 6))
        self.caption = self._caption("Pay with a smile.")

    @staticmethod
    def _smooth(points, alpha):
        out = points.copy()
        for i in range(1, len(out)):
            out[i] = alpha * points[i] + (1 - alpha) * out[i - 1]
        return out

    def _background(self):
        """Celeste navy, a blue light behind the head, a violet corner and two faint orbits."""
        yy, xx = np.mgrid[0:H * SS, 0:W * SS].astype(np.float32)
        u = (xx / (W * SS) + yy / (H * SS)) / 2
        top, mid, low = np.array((82, 20, 12)), np.array((46, 10, 7)), np.array((88, 17, 22))
        bg = np.where(u[..., None] < 0.55, top + (mid - top) * (u[..., None] / 0.55),
                      mid + (low - mid) * ((u[..., None] - 0.55) / 0.45))
        for cx, cy, r, col, a in ((W, H * 0.9, 900, (208, 63, 30), 0.55), (W * 1.75, 300, 900, (154, 42, 59), 0.45)):
            d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / (r * SS)
            bg = bg + np.array(col) * a * np.clip(1 - d, 0, 1)[..., None] ** 2
        canvas = np.clip(bg, 0, 255).astype(np.uint8)
        for dy, a in ((0, 0.22), (180, 0.12)):
            pts = []
            for k in range(60):
                x = -200 + k * (W * SS + 400) / 59
                y = (1640 + dy) - 1200 * math.sin(math.pi * k / 59 * 0.9) * 0.9
                pts.append((x, y))
            layer = canvas.copy()
            cv2.polylines(layer, [np.array(pts, np.int32)], False, CYAN, 2, cv2.LINE_AA)
            canvas = cv2.addWeighted(layer, a, canvas, 1 - a, 0)
        return canvas.astype(np.float32)

    def _src_index(self, t):
        return min(len(self.frames) - 1, int(round((Timeline.source_start + t) * self.fps)))

    def _place(self, img, interp=cv2.INTER_LANCZOS4):
        m = np.float32([[self.scale, 0, self.ox], [0, self.scale, self.oy]])
        return cv2.warpAffine(img, m, (W * SS, H * SS), flags=interp, borderMode=cv2.BORDER_CONSTANT)

    def _grade(self, frame):
        """Bring back the contrast the window took away (local contrast on lightness), warm the skin
        a little, keep the shadows a touch cool and add fine detail."""
        f = cv2.bilateralFilter(frame, 5, 18, 4)
        lab = cv2.cvtColor(f, cv2.COLOR_BGR2LAB)
        lab[..., 0] = self.clahe.apply(lab[..., 0])
        f = cv2.cvtColor(lab, cv2.COLOR_LAB2BGR).astype(np.float32) / 255.0
        f = np.clip((f - 0.5) * 1.08 + 0.5 - 0.03, 0, 1)
        hsv = cv2.cvtColor(f, cv2.COLOR_BGR2HSV)
        hsv[..., 1] = np.clip(hsv[..., 1] * 1.12, 0, 1)
        f = cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR)
        lum = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY)[..., None]
        highlight = np.clip((lum - 0.62) / 0.3, 0, 1)
        f = f + np.array((-0.03, 0.0, 0.035)) * highlight + np.array((0.015, 0.0, -0.005)) * (1 - lum)
        f = 0.65 * f + 0.35 * frame.astype(np.float32) / 255.0
        blur = cv2.GaussianBlur(f, (0, 0), 1.6)
        f = np.clip(f + 0.25 * (f - blur), 0, 1)
        return f * 255.0

    def _mask(self, i):
        m = cv2.resize(self.masks[i].astype(np.float32), (self.src_w, self.src_h), interpolation=cv2.INTER_LINEAR)
        m = cv2.GaussianBlur(np.clip((m - 0.35) / 0.4, 0, 1), (0, 0), 2.0)
        return m

    def _pts(self, i):
        p = self.points[i]
        x = p[:, 0] * self.src_w * self.scale + self.ox
        y = p[:, 1] * self.src_h * self.scale + self.oy
        return np.stack([x, y], 1), p[:, 2]

    def frame(self, t):
        i = self._src_index(t)
        T = Timeline
        face = self._place(self._grade(self.frames[i]))
        mask = self._place(self._mask(i), cv2.INTER_LINEAR)[..., None]
        canvas = self.bg.copy()
        push = 1.0 + 0.035 * t / T.duration
        pts, depth = self._pts(i)
        ymin, ymax = pts[:, 1].min() - 120 * SS, pts[:, 1].max() + 160 * SS
        down = window(t, *T.scan_down)
        up = window(t, *T.scan_up)
        mesh_amount = down * (1 - up)
        line_y = None
        if 0 < down < 1:
            line_y = ymin + (ymax - ymin) * down
        elif 0 < up < 1:
            line_y = ymax - (ymax - ymin) * up
        rows = np.arange(H * SS, dtype=np.float32)[:, None, None]
        if line_y is not None:
            meshed = np.clip((line_y - rows) / (30 * SS), 0, 1)
        else:
            meshed = np.full_like(rows, mesh_amount)
        ghost = 0.18 + 0.1 * (1 - self.smile[i])
        tint = face * np.array((1.25, 0.75, 0.45)) * 0.55
        person = face * (1 - meshed) + tint * meshed * ghost / 0.28
        rim = np.clip(mask - cv2.erode(mask, np.ones((25, 25), np.uint8))[..., None], 0, 1)
        rim = cv2.GaussianBlur(rim, (0, 0), 9 * SS)[..., None] * (1 - 0.6 * meshed)
        canvas = canvas * (1 - mask) + person * mask
        canvas = canvas + rim * np.array(CYAN, np.float32) * 0.55
        fade_in = window(t, 0.0, 0.35)
        canvas = canvas * fade_in
        overlay = np.zeros_like(canvas)
        if mesh_amount > 0.001 or line_y is not None:
            overlay = self._mesh(pts, depth, i, t, line_y, down, up)
        if line_y is not None:
            self._scanline(overlay, line_y, pts)
        glow = cv2.GaussianBlur(overlay, (0, 0), 10 * SS)
        canvas = canvas + overlay + glow * 1.4
        canvas = self._particles(canvas, pts, t)
        canvas = self._zoom(canvas, push)
        out = cv2.resize(canvas, (W, H), interpolation=cv2.INTER_AREA)
        out = self._mark(out, t)
        vignette = self._vignette()
        out = out * vignette + self.grain
        return np.clip(out, 0, 255).astype(np.uint8)

    def _mesh(self, pts, depth, i, t, line_y, down, up):
        layer = np.zeros((H * SS, W * SS, 3), np.float32)
        smile_on = window(t, Timeline.smile_flash - 0.25, Timeline.smile_flash + 0.15)
        smile_off = window(t, Timeline.smile_flash + 0.6, Timeline.smile_flash + 1.4)
        lips_green = smile_on * (1 - 0.7 * smile_off)
        p = (pts * 4).astype(np.int32)
        shift = 2
        visible = np.ones(len(pts), bool)
        if line_y is not None:
            visible = pts[:, 1] < line_y
        breathe = 0.85 + 0.15 * math.sin(t * 7.0)
        for a, b in EDGES:
            if visible[a] and visible[b]:
                cv2.line(layer, tuple(p[a]), tuple(p[b]), tuple(c * 0.55 * breathe for c in CYAN), 1, cv2.LINE_AA, shift)
        for a, b in CONTOURS:
            if visible[a] and visible[b]:
                cv2.line(layer, tuple(p[a]), tuple(p[b]), tuple(c * 0.9 for c in CYAN), 2, cv2.LINE_AA, shift)
        lip_col = tuple(CYAN[k] * (1 - lips_green) + GREEN[k] * lips_green for k in range(3))
        for a, b in LIPS:
            if visible[a] and visible[b]:
                cv2.line(layer, tuple(p[a]), tuple(p[b]), lip_col, 3 + int(3 * lips_green), cv2.LINE_AA, shift)
        near = (depth - depth.min()) / max(1e-6, depth.max() - depth.min())
        for k in range(len(pts)):
            if visible[k]:
                r = int((2.2 + 2.5 * (1 - near[k])) * 4)
                cv2.circle(layer, tuple(p[k]), r, WHITE, -1, cv2.LINE_AA, shift)
        if lips_green > 0:
            ring = window(t, Timeline.smile_flash, Timeline.smile_flash + 0.7)
            centre = pts[[13, 14]].mean(0)
            radius = int((110 + 200 * ring) * SS)
            cv2.circle(layer, tuple(int(v) for v in centre), radius,
                       tuple(c * (1 - ring) ** 1.5 * 0.9 for c in GREEN), int(3 * SS), cv2.LINE_AA)
        return layer

    def _scanline(self, layer, y, pts):
        x0, x1 = int(pts[:, 0].min() - 260 * SS), int(pts[:, 0].max() + 260 * SS)
        yi = int(y)
        cv2.line(layer, (x0, yi), (x1, yi), WHITE, 3 * SS, cv2.LINE_AA)
        cv2.line(layer, (x0, yi), (x1, yi), CYAN, 14 * SS, cv2.LINE_AA)

    def _particles(self, canvas, pts, t):
        """At the return scan the mesh points lift off as sparks and fade."""
        u = window(t, Timeline.scan_up[0] - 0.05, Timeline.scan_up[1] + 0.6)
        if u <= 0 or u >= 1:
            return canvas
        layer = np.zeros_like(canvas)
        rnd = self.particles
        for k in range(0, len(pts), 2):
            life = np.clip(u * 1.4 - rnd[k, 2] * 0.4, 0, 1)
            if life <= 0 or life >= 1:
                continue
            x = pts[k, 0] + (rnd[k, 0] - 0.5) * 160 * SS * life
            y = pts[k, 1] - (60 + 220 * rnd[k, 1]) * SS * life
            a = float((1 - life) * 0.9)
            cv2.circle(layer, (int(x), int(y)), int(3 * SS), tuple(c * a for c in CYAN), -1, cv2.LINE_AA)
        return canvas + layer + cv2.GaussianBlur(layer, (0, 0), 6 * SS)

    @staticmethod
    def _zoom(canvas, k):
        m = cv2.getRotationMatrix2D((W * SS / 2, H * SS / 2), 0, k)
        return cv2.warpAffine(canvas, m, (W * SS, H * SS), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)

    @staticmethod
    def _caption(text):
        """The line in Inter Display SemiBold, white, drawn with Pillow (RGBA, premultiplied later)."""
        from PIL import Image, ImageDraw, ImageFont

        font = ImageFont.truetype(str(paths.REPO / "brand" / "fonts" / "InterDisplay-SemiBold.ttf"), 46)
        box = font.getbbox(text)
        img = Image.new("RGBA", (box[2] + 8, box[3] + 12), (0, 0, 0, 0))
        ImageDraw.Draw(img).text((4, 0), text, font=font, fill=(255, 255, 255, 255))
        return cv2.cvtColor(np.array(img), cv2.COLOR_RGBA2BGRA)

    @staticmethod
    def _over(out, img, x, y, a):
        h, w = img.shape[:2]
        rgb = img[..., :3].astype(np.float32)
        alpha = img[..., 3:4].astype(np.float32) / 255.0 * a
        out[y:y + h, x:x + w] = out[y:y + h, x:x + w] * (1 - alpha) + rgb * alpha

    def _mark(self, out, t):
        a = window(t, Timeline.mark_in, Timeline.mark_in + 0.5)
        b = window(t, Timeline.mark_in + 0.2, Timeline.mark_in + 0.75)
        if a <= 0:
            return out
        cap = self.caption
        x = W - 90 - cap.shape[1]
        self._over(out, self.mark, x - 150 - 18, H - 70 - 150, a)
        rise = int(12 * (1 - b))
        self._over(out, cap, x, H - 70 - 75 - cap.shape[0] // 2 + rise, b)
        return out

    def _vignette(self):
        if not hasattr(self, "_vig"):
            yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
            d = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
            self._vig = (1 - 0.28 * np.clip(d - 0.45, 0, 1) ** 1.4)[..., None]
        return self._vig

    def render(self, out_dir):
        out_dir.mkdir(parents=True, exist_ok=True)
        n = int(Timeline.duration * self.fps)
        for k in range(n):
            t = k / self.fps
            cv2.imwrite(str(out_dir / f"f{k:04d}.png"), self.frame(t))
            if k % 15 == 0:
                LOG.info("frame %d/%d", k, n)
        return n
