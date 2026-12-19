"""Builds the Celeste capybara, saves its .blend and renders review views (neutral and smiling) into
`<video folder>/3d/capybara/`. `preview` gives a quick low-density look in a few minutes."""
import logging
import math
import time

import bpy
import numpy as np

from .anatomy import CapybaraBody
from .face import CapybaraFace
from .fur import Fur
from .materials import Materials
from .paths import THREE_D
from .shapes import Colour
from .studio import Studio

LOG = logging.getLogger("yt3d.capybara")

VIEWS = {
    "hero": ((2.55, -2.30, 1.00), (0.28, 0.0, 0.43), 58, 5.6, None),
    "face": ((2.05, -1.05, 0.85), (0.84, 0.0, 0.69), 90, 2.8, (0.77, -0.14, 0.80)),
    "front": ((2.90, -0.25, 0.78), (0.55, 0.0, 0.55), 70, 5.6, None),
    "side": ((0.25, -3.30, 0.62), (0.25, 0.0, 0.50), 60, 8.0, None),
}


class Capybara:
    def __init__(self, preview=False):
        self.preview = preview
        self.out = THREE_D / "capybara" / ("preview" if preview else "v1")
        self.studio = None
        self.body = None
        self.face = None
        self.ears = []

    def build(self):
        size, samples, density = ((960, 540), 48, 9000.0) if self.preview else ((1600, 900), 128, 45000.0)
        self.studio = Studio.reset().build(size, samples)
        m = Materials()
        anatomy = CapybaraBody(voxel=0.010 if self.preview else 0.0065)
        self.body = anatomy.build()
        self.body.data.materials.append(m.skin)
        for side in (-1, 1):
            ear = anatomy.ear_cup(side)
            ear.data.materials.append(m.lid)
            ear.data.materials.append(m.ear_inner)
            self.ears.append(ear)
        face = CapybaraFace(self.body, m)
        self.face = face.build()
        anatomy.paint()
        Fur(self.body, m.fur, density).build()
        return self

    def smile(self, amount):
        """0 is the calm face, 1 the full smile: cheeks, mouth corners and lower lids together."""
        for obj in (self.body, bpy.data.objects.get("mouth")):
            if obj and obj.data.shape_keys:
                obj.data.shape_keys.key_blocks["smile"].value = amount
        for obj in self.face:
            if "smile" in obj:
                rest, full = obj["rest"], obj["smile"]
                obj.rotation_euler[0] = math.radians(rest + (full - rest) * amount)

    def save(self):
        self.out.mkdir(parents=True, exist_ok=True)
        path = self.out / "celeste-capybara.blend"
        bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)
        LOG.info("saved %s", path)

    def render_views(self, names=None):
        self.out.mkdir(parents=True, exist_ok=True)
        for name in names or VIEWS:
            loc, target, lens, fstop, focus = VIEWS[name]
            self.studio.camera(name, loc, target, lens, fstop, focus)
            for mood, amount in (("calm", 0.0), ("smile", 1.0)):
                if name in ("side",) and mood == "smile":
                    continue
                self.smile(amount)
                started = time.time()
                path = self.out / f"{name}-{mood}.png"
                self.studio.render(path)
                self._on_navy(path)
                LOG.info("rendered %s in %.0f s", path.name, time.time() - started)
        self.smile(0.0)

    @staticmethod
    def _on_navy(path):
        """A review copy on the video's navy backdrop; the transparent render stays for compositing."""
        img = bpy.data.images.load(str(path))
        w, h = img.size
        px = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)
        top, bottom = np.array(Colour.linear("#0C1452")[:3]), np.array(Colour.linear("#070A2E")[:3])
        rows = np.linspace(0, 1, h, dtype=np.float32)[:, None, None]
        bg = bottom * (1 - rows) + top * rows
        a = px[..., 3:4]
        grain = np.random.default_rng(5).uniform(-0.5, 0.5, (h, w, 1)).astype(np.float32) / 255.0
        out = np.concatenate([px[..., :3] + bg * (1 - a) + grain, np.ones_like(a)], axis=2)
        review = bpy.data.images.new(path.stem + "-navy", w, h, float_buffer=True)
        review.pixels[:] = out.ravel()
        review.filepath_raw = str(path.with_name(path.stem + "-navy.png"))
        review.file_format = "PNG"
        review.save()
        bpy.data.images.remove(img)
        bpy.data.images.remove(review)

    def animate(self, clip, fast=True):
        """Render one motion clip to numbered frames: EEVEE at 640x360 to judge the motion, Cycles
        for the final frames."""
        from .motion import CapybaraMotion
        from .rig import CapybaraRig

        self.build()
        rig = CapybaraRig(self.body, self.face + self.ears)
        rig.build()
        frames = getattr(CapybaraMotion(rig, self), clip)()
        loc, target, lens, fstop, focus = VIEWS["hero"]
        self.studio.camera("hero", loc, target, lens, fstop, focus)
        scene = self.studio.scene
        if fast:
            scene.render.engine = "BLENDER_EEVEE"
            scene.render.resolution_x, scene.render.resolution_y = 640, 360
            scene.render.film_transparent = False
        out = self.out.parent / "anim" / clip
        out.mkdir(parents=True, exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(out / f"celeste-capybara-{clip}.blend"), compress=True)
        scene.render.filepath = str(out / "f_")
        scene.render.image_settings.color_depth = "8"
        started = time.time()
        bpy.ops.render.render(animation=True)
        LOG.info("clip %s: %d frames in %.0f s", clip, frames + 1, time.time() - started)

    def main(self, views=None):
        started = time.time()
        self.build()
        LOG.info("model built in %.0f s", time.time() - started)
        self.save()
        self.render_views(views)
        LOG.info("done in %.0f s", time.time() - started)
