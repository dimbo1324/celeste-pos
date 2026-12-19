"""Frames for compositing: the new terminal from every yaw (screen dark, transparent film) and the
laptop from one hero angle, each with where its screen lands in the picture. The 2D film maps the
live app screens onto those quads, so the screens animate without rendering 3D again.

Output (in the video folder): `work/film/terminal/dark/y###.png` + `info.json` (yaws, screen
corners top-left, top-right, bottom-right, bottom-left, and the front camera lens), and
`work/film/laptop/laptop.png` + `info.json`. Frames already rendered are kept."""
import json
import logging
import math
import time

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

from .laptop import LaptopModel
from .paths import CELESTE_MARK, ROOT
from .studio import Studio
from .terminal import HEIGHT, TerminalModel

LOG = logging.getLogger("yt3d.turntable")
OUT = ROOT / "work" / "film"
STEP = 1.0
YAWS = [round(-32 + STEP * i, 1) for i in range(int(64 / STEP) + 1)]
TW, TH = 1260, 2160
LW, LH = 2700, 1875


def _project(scene, point, w, h):
    v = world_to_camera_view(scene, scene.camera, point)
    return [round(v.x * w, 2), round((1 - v.y) * h, 2)]


class TerminalTurntable:
    def main(self):
        studio = Studio.reset().build((TW, TH), 96)
        bpy.data.objects["floor"].hide_render = True
        root = TerminalModel(None).build()
        screen = bpy.data.objects["screen"]
        screen.data.materials[0].node_tree.nodes["Emission"].inputs["Color"].default_value = (0.004, 0.005, 0.01, 1)
        centre = Vector((0, 0, HEIGHT / 2 + 0.02))
        studio.camera("turntable", (0, -4.85, centre.z + 0.12), centre, 92, 22.0)
        folder = OUT / "terminal" / "dark"
        folder.mkdir(parents=True, exist_ok=True)
        info = {"width": TW, "height": TH, "body_height_px": None, "yaws": YAWS, "frames": []}
        scene = studio.scene
        for i, yaw in enumerate(YAWS):
            self._turn(root, yaw)
            corners = self._screen_corners(screen)
            info["frames"].append({"screen": [_project(scene, p, TW, TH) for p in reversed(corners)],
                                   "lens": _project(scene, bpy.data.objects["front_camera"].matrix_world.translation,
                                                    TW, TH)})
            if yaw == 0:
                top = _project(scene, root.matrix_world @ Vector((0, 0, HEIGHT / 2)), TW, TH)
                bottom = _project(scene, root.matrix_world @ Vector((0, 0, -HEIGHT / 2)), TW, TH)
                info["body_height_px"] = round(bottom[1] - top[1], 1)
        (OUT / "terminal" / "info.json").write_text(json.dumps(info))
        # the film turns the terminal between about +8 and +28 degrees: those angles come first
        order = sorted(range(len(YAWS)), key=lambda k: (0 if 6 <= YAWS[k] <= 30 else 1, abs(YAWS[k] - 16)))
        for i in order:
            path = folder / f"y{i:03d}.png"
            if path.exists():
                continue
            self._turn(root, YAWS[i])
            started = time.time()
            studio.render(path)
            LOG.info("yaw %+.1f rendered in %.0f s", YAWS[i], time.time() - started)

    @staticmethod
    def _turn(root, yaw):
        root.rotation_euler = (math.radians(3.0), 0, math.radians(-yaw))
        bpy.context.view_layer.update()

    @staticmethod
    def _screen_corners(screen):
        local = [v.co.copy() for v in screen.data.vertices]
        tl = min(local, key=lambda v: v.x - v.y)
        tr = max(local, key=lambda v: v.x + v.y)
        br = max(local, key=lambda v: v.x - v.y)
        bl = min(local, key=lambda v: v.x + v.y)
        return [screen.matrix_world @ v for v in (tl, tr, br, bl)]


class LaptopShot:
    def main(self):
        studio = Studio.reset().build((LW, LH), 128)
        bpy.data.objects["floor"].hide_render = True
        model = LaptopModel(None, CELESTE_MARK / "celeste-mark-white-1024.png")
        model.build()
        screen = bpy.data.objects["screen"]
        emit = screen.data.materials[0].node_tree.nodes["Emission"]
        emit.inputs["Color"].default_value = (0.004, 0.005, 0.01, 1)
        studio.camera("laptop", (3.3, -6.6, 2.7), (0.05, 0.15, 0.78), 52, 22.0)
        bpy.context.view_layer.update()
        corners = TerminalTurntable._screen_corners(screen)
        scene = studio.scene
        folder = OUT / "laptop"
        folder.mkdir(parents=True, exist_ok=True)
        # the lid's screen plane is turned over, so its local top is the picture's bottom edge
        pts = [_project(scene, p, LW, LH) for p in reversed(corners)]
        (folder / "info.json").write_text(json.dumps({"width": LW, "height": LH, "screen": pts}))
        started = time.time()
        studio.render(folder / "laptop.png")
        LOG.info("laptop rendered in %.0f s", time.time() - started)
