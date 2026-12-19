"""Model the mascot, save it as .blend, export glTF, FBX and OBJ, render the views and a turntable.

Arguments after `--`: the output folder (09-mascot of the media folder by default) and `preview` for
a quick coarse look (preview.png only, nothing else written).
"""
from pathlib import Path

import bpy

from .model import capybara
from .paths import MASCOT
from .scene import camera
from .scene import reset
from .scene import setup_render
from .scene import studio

VIEWS = ((90, "side"), (0, "front"), (180, "back"), (-35, "three-quarter-left"))
TURNTABLE_FRAMES = 60


def render(scene, path):
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


def export(out, root, parts):
    for o in bpy.context.scene.objects:
        o.select_set(o in parts or o == root)
    bpy.context.view_layer.objects.active = root
    bpy.ops.export_scene.gltf(filepath=str(out / "celeste-mascot.glb"), export_format="GLB", use_selection=True,
                              export_apply=True, export_yup=True)
    bpy.ops.export_scene.gltf(filepath=str(out / "celeste-mascot-web.glb"), export_format="GLB", use_selection=True,
                              export_apply=True, export_yup=True, export_draco_mesh_compression_enable=True,
                              export_draco_mesh_compression_level=7)
    bpy.ops.export_scene.fbx(filepath=str(out / "celeste-mascot.fbx"), use_selection=True, apply_unit_scale=True,
                             object_types={"EMPTY", "MESH", "OTHER"}, mesh_smooth_type="FACE")
    bpy.ops.wm.obj_export(filepath=str(out / "celeste-mascot.obj"), export_selected_objects=True,
                          export_materials=True, apply_modifiers=True)


def views(scene, out):
    """The hero shot at 1600 px, then four views at 1024 px, uncropped on a transparent background;
    `finish.py` crops them and puts them on backgrounds."""
    renders = out / "raw"
    renders.mkdir(exist_ok=True)
    cam = camera(scene, 35)
    setup_render(scene, 1600, 256)
    render(scene, renders / "celeste-mascot-hero.png")
    setup_render(scene, 1024, 160)
    for angle, tag in VIEWS:
        bpy.data.objects.remove(cam)
        cam = camera(scene, angle)
        render(scene, renders / f"celeste-mascot-{tag}.png")
    bpy.data.objects.remove(cam)


def turntable(scene, out):
    """60 frames around the mascot: a 2.5-second loop at 24 frames per second."""
    frames = out / "raw" / "turntable"
    frames.mkdir(parents=True, exist_ok=True)
    setup_render(scene, 720, 48)
    for i in range(TURNTABLE_FRAMES):
        cam = camera(scene, 35 + i * 360 / TURNTABLE_FRAMES)
        render(scene, frames / f"frame-{i:03d}.png")
        bpy.data.objects.remove(cam)


def main(args):
    out = Path(args[0]).resolve() if args and args[0] != "preview" else MASCOT
    preview = "preview" in args
    out.mkdir(parents=True, exist_ok=True)
    scene = reset()
    root, parts = capybara(0.03 if preview else 0.014)
    studio(scene)
    if preview:
        camera(scene, 35)
        setup_render(scene, 512, 48)
        render(scene, out / "preview.png")
        return
    bpy.ops.wm.save_as_mainfile(filepath=str(out / "celeste-mascot.blend"))
    export(out, root, parts)
    views(scene, out)
    turntable(scene, out)
