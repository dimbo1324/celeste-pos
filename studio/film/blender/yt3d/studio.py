"""The shared studio of every 3D element: Blender's bundled CC0 studio HDRI for reflections only,
three soft area lights (key, rim, fill), a shadow-catcher floor, a portrait camera with depth of
field, and Cycles with the OpenImageDenoise pass."""
import math
import os
from pathlib import Path

import bpy
from mathutils import Vector

from .shapes import Colour

NAVY = "#0A0F3D"


class Studio:
    def __init__(self, scene=None):
        self.scene = scene or bpy.context.scene

    @staticmethod
    def reset():
        bpy.ops.wm.read_factory_settings(use_empty=True)
        return Studio(bpy.context.scene)

    def build(self, size=(1280, 720), samples=256, threads=0):
        self._world()
        self._lights()
        self._floor()
        self._render(size, samples, threads)
        return self

    def _world(self):
        world = bpy.data.worlds.new("studio")
        self.scene.world = world
        world.use_nodes = True
        nodes, links = world.node_tree.nodes, world.node_tree.links
        nodes.clear()
        out = nodes.new("ShaderNodeOutputWorld")
        env = nodes.new("ShaderNodeTexEnvironment")
        hdri = Path(bpy.utils.system_resource("DATAFILES")) / "studiolights" / "world" / "studio.exr"
        env.image = bpy.data.images.load(str(hdri))
        lit = nodes.new("ShaderNodeBackground")
        lit.inputs["Strength"].default_value = 0.35
        links.new(env.outputs["Color"], lit.inputs["Color"])
        seen = nodes.new("ShaderNodeBackground")
        seen.inputs["Color"].default_value = Colour.linear(NAVY)
        seen.inputs["Strength"].default_value = 1.0
        path = nodes.new("ShaderNodeLightPath")
        mix = nodes.new("ShaderNodeMixShader")
        links.new(path.outputs["Is Camera Ray"], mix.inputs["Fac"])
        links.new(lit.outputs["Background"], mix.inputs[1])
        links.new(seen.outputs["Background"], mix.inputs[2])
        links.new(mix.outputs["Shader"], out.inputs["Surface"])

    def _area(self, name, loc, target, power, size, colour="#FFFFFF", spread=180):
        data = bpy.data.lights.new(name, "AREA")
        data.energy = power
        data.shape = "RECTANGLE"
        data.size, data.size_y = size
        data.color = Colour.linear(colour)[:3]
        data.spread = math.radians(spread)
        obj = bpy.data.objects.new(name, data)
        obj.location = loc
        direction = Vector(target) - Vector(loc)
        obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        self.scene.collection.objects.link(obj)
        return obj

    def _lights(self):
        self._area("key", (3.2, -3.4, 3.6), (0.4, 0, 0.7), 240, (2.6, 1.8), "#FFF4EA")
        self._area("rim", (-2.8, 2.6, 2.6), (0.2, 0, 0.8), 420, (2.0, 0.6), "#8FD8FF", 120)
        self._area("fill", (3.4, 3.0, 1.0), (0.4, 0, 0.6), 60, (3.0, 2.0), "#C6D0F5")
        self._area("top", (0.2, 0, 4.5), (0.2, 0, 0.6), 70, (2.4, 2.4), "#FFFFFF")

    def _floor(self):
        bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
        floor = bpy.context.active_object
        floor.name = "floor"
        floor.is_shadow_catcher = True

    def camera(self, name, location, target, lens=70, fstop=4.0, focus=None):
        data = bpy.data.cameras.new(name)
        data.lens = lens
        data.dof.use_dof = True
        data.dof.aperture_fstop = fstop
        cam = bpy.data.objects.new(name, data)
        cam.location = location
        direction = Vector(target) - Vector(location)
        cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        data.dof.focus_distance = (Vector(focus or target) - Vector(location)).length
        self.scene.collection.objects.link(cam)
        self.scene.camera = cam
        return cam

    def _render(self, size, samples, threads):
        s = self.scene
        s.render.engine = "CYCLES"
        s.cycles.device = "CPU"
        s.cycles.samples = samples
        s.cycles.use_adaptive_sampling = True
        s.cycles.adaptive_threshold = 0.01
        s.cycles.use_denoising = True
        s.cycles.denoiser = "OPENIMAGEDENOISE"
        s.cycles.max_bounces = 8
        s.cycles.transparent_max_bounces = 64
        s.render.threads_mode = "FIXED" if threads else "AUTO"
        if threads:
            s.render.threads = threads
        s.render.resolution_x, s.render.resolution_y = size
        s.render.resolution_percentage = 100
        s.render.film_transparent = True
        s.render.image_settings.file_format = "PNG"
        s.render.image_settings.color_mode = "RGBA"
        s.render.image_settings.color_depth = "16"
        s.view_settings.view_transform = "AgX"
        s.view_settings.look = "AgX - Medium High Contrast"
        s.cycles_curves.shape = "THICK"
        s.cycles_curves.subdivisions = 3

    def render(self, path):
        self.scene.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)
        return path

    @staticmethod
    def cpu_threads():
        return os.cpu_count() or 8
