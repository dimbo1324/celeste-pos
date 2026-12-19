"""Studio around the mascot: soft area lights, a shadow-catcher floor, cameras and Cycles settings."""
import math

import bpy
from mathutils import Vector

from .model import hex_rgb
from .model import material

TARGET = Vector((0.35, 0, 0.95))


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    return scene


def studio(scene):
    """Three area lights and a floor that keeps only the shadow; the background renders transparent."""
    world = bpy.data.worlds.new("studio")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = hex_rgb("#F2F6FF")
    bg.inputs["Strength"].default_value = 0.25
    for name, loc, energy, size, color in (
        ("key", (4.0, -4.5, 5.5), 650, 3.5, "#FFFFFF"),
        ("fill", (-4.5, -2.5, 3.0), 260, 4.0, "#DDEBFF"),
        ("rim", (-2.0, 5.0, 4.0), 700, 2.5, "#BFE3FF"),
    ):
        data = bpy.data.lights.new(name, "AREA")
        data.energy = energy
        data.size = size
        data.color = hex_rgb(color)[:3]
        obj = bpy.data.objects.new(name, data)
        obj.location = loc
        direction = Vector((0.3, 0, 1.0)) - Vector(loc)
        obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(obj)
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
    floor = bpy.context.active_object
    floor.name = "floor"
    floor.is_shadow_catcher = True
    floor.visible_glossy = False
    floor.data.materials.append(material("floor", "#FFFFFF", rough=0.9))
    scene.render.film_transparent = True
    return floor


def camera(scene, angle_deg, distance=7.2, height=2.4, lens=58):
    """A camera on a circle around the mascot; 0 degrees looks at its snout, 90 at its left side."""
    cam_data = bpy.data.cameras.new("camera")
    cam_data.lens = lens
    cam = bpy.data.objects.new("camera", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam
    a = math.radians(angle_deg)
    cam.location = TARGET + Vector((math.cos(a) * distance, -math.sin(a) * distance, height))
    cam.rotation_euler = (TARGET - cam.location).to_track_quat("-Z", "Y").to_euler()
    return cam


def setup_render(scene, size, samples):
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.render.resolution_x = size
    scene.render.resolution_y = size
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "Standard"
    scene.render.threads_mode = "AUTO"
