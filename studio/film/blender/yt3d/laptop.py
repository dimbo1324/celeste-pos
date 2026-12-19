"""A thin aluminium laptop in the spirit of a modern unibody notebook, with no maker's brand: a silver
base cut from a rounded outline, a black keyboard in its well, a glass trackpad, a hinge, an open lid
with a black glass bezel over a live 16:10 screen and the Celeste capybara etched on the lid. Units:
about 3.1 wide; the screen faces -Y. Renders go to `3d/laptop/`."""
import logging
import math
import time

import bpy

from .paths import CELESTE_MARK, ROOT, THREE_D
from .shapes import Colour, Shapes
from .studio import Studio

LOG = logging.getLogger("yt3d.laptop")

WIDTH, DEPTH, BASE, LID = 3.10, 2.18, 0.10, 0.045
CORNER = 0.16
OPEN = 108.0
DISPLAY = (2.90, 1.8125)

VIEWS = {
    "three-quarter": ((4.2, -6.0, 3.0), (0.0, 0.1, 0.75), 45, 8.0),
    "front": ((0.0, -6.6, 1.8), (0.0, 0.2, 0.85), 45, 8.0),
    "back": ((-3.8, 5.8, 2.7), (0.0, 0.6, 0.9), 45, 8.0),
    "keys": ((1.4, -2.4, 1.6), (0.2, -0.3, 0.12), 70, 2.8),
}


class LaptopModel:
    def __init__(self, screen_image=None, mark_image=None):
        self.screen_image = screen_image
        self.mark_image = mark_image
        self.m = {}

    def _principled(self, name, colour, rough, metal=0.0, coat=0.0):
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        b = mat.node_tree.nodes.get("Principled BSDF")
        b.inputs["Base Color"].default_value = Colour.linear(colour)
        b.inputs["Roughness"].default_value = rough
        b.inputs["Metallic"].default_value = metal
        if coat:
            b.inputs["Coat Weight"].default_value = coat
            b.inputs["Coat Roughness"].default_value = 0.04
        return mat

    def _materials(self):
        self.m["alu"] = self._principled("aluminium", "#C3C8D1", 0.30, metal=1.0)
        self._brushed(self.m["alu"])
        self.m["well"] = self._principled("keyboard_well", "#202329", 0.55, metal=0.4)
        self.m["key"] = self._principled("key", "#101216", 0.48)
        self.m["pad"] = self._principled("trackpad", "#B9BEC7", 0.22, metal=0.6, coat=0.6)
        self.m["bezel"] = self._principled("bezel", "#050608", 0.04, coat=1.0)
        self.m["foot"] = self._principled("foot", "#2A2C30", 0.8)
        self.m["screen"] = self._image_emission("screen", self.screen_image, 1.25)
        self.m["mark"] = self._mark()

    @staticmethod
    def _brushed(mat):
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        noise = nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 2200.0
        mapping = nodes.new("ShaderNodeMapping")
        mapping.inputs["Scale"].default_value = (1.0, 0.02, 1.0)
        coords = nodes.new("ShaderNodeTexCoord")
        links.new(coords.outputs["Object"], mapping.inputs["Vector"])
        links.new(mapping.outputs["Vector"], noise.inputs["Vector"])
        bump = nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.03
        links.new(noise.outputs["Fac"], bump.inputs["Height"])
        links.new(bump.outputs["Normal"], nodes.get("Principled BSDF").inputs["Normal"])

    def _image_emission(self, name, path, strength):
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        nodes.clear()
        out = nodes.new("ShaderNodeOutputMaterial")
        emit = nodes.new("ShaderNodeEmission")
        emit.inputs["Strength"].default_value = strength
        if path and path.exists():
            tex = nodes.new("ShaderNodeTexImage")
            tex.image = bpy.data.images.load(str(path))
            links.new(tex.outputs["Color"], emit.inputs["Color"])
        links.new(emit.outputs["Emission"], out.inputs["Surface"])
        return mat

    def _mark(self):
        """The capybara etched into the lid: polished metal where the mark is, see-through elsewhere."""
        mat = bpy.data.materials.new("lid_mark")
        mat.use_nodes = True
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        bsdf = nodes.get("Principled BSDF")
        bsdf.inputs["Base Color"].default_value = Colour.linear("#E6EAF2")
        bsdf.inputs["Metallic"].default_value = 1.0
        bsdf.inputs["Roughness"].default_value = 0.08
        if self.mark_image and self.mark_image.exists():
            tex = nodes.new("ShaderNodeTexImage")
            tex.image = bpy.data.images.load(str(self.mark_image))
            uv = nodes.new("ShaderNodeUVMap")
            mirror = nodes.new("ShaderNodeMapping")
            mirror.inputs["Location"].default_value = (1.0, 1.0, 0.0)
            mirror.inputs["Scale"].default_value = (-1.0, -1.0, 1.0)
            links.new(uv.outputs["UV"], mirror.inputs["Vector"])
            links.new(mirror.outputs["Vector"], tex.inputs["Vector"])
            links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
        return mat

    def _slab(self, name, w, d, r, thickness, bevel, z0, material):
        """A rounded rectangle in the XY plane, extruded up from z0, with rounded edges."""
        curve = bpy.data.curves.new(name, "CURVE")
        curve.dimensions = "2D"
        curve.fill_mode = "BOTH"
        curve.extrude = thickness / 2 - bevel
        curve.bevel_depth = bevel
        curve.bevel_resolution = 6
        spline = curve.splines.new("POLY")
        pts = []
        for cx, cy, a0 in ((w / 2 - r, d / 2 - r, 0), (-w / 2 + r, d / 2 - r, 90), (-w / 2 + r, -d / 2 + r, 180),
                           (w / 2 - r, -d / 2 + r, 270)):
            for k in range(13):
                a = math.radians(a0 + k * 7.5)
                pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
        spline.points.add(len(pts) - 1)
        for p, (x, y) in zip(spline.points, pts):
            p.co = (x, y, 0, 1)
        spline.use_cyclic_u = True
        obj = bpy.data.objects.new(name, curve)
        bpy.context.scene.collection.objects.link(obj)
        obj.location = (0, 0, z0 + thickness / 2)
        obj.data.materials.append(material)
        return obj

    def _plane(self, name, size, location, rotation, material):
        bpy.ops.mesh.primitive_plane_add(size=1, location=location, rotation=rotation)
        obj = bpy.context.active_object
        obj.name = name
        obj.scale = (size[0], size[1], 1)
        bpy.ops.object.transform_apply(scale=True)
        obj.data.materials.append(material)
        return obj

    def build(self):
        self._materials()
        base = [self._slab("base", WIDTH, DEPTH, CORNER, BASE, 0.03, 0.0, self.m["alu"])]
        top = BASE + 0.0006
        base.append(self._slab("well", 2.78, 1.02, 0.06, 0.004, 0.0015, top - 0.003, self.m["well"]))
        base[-1].location.y = 0.36
        rows = [(14, 0.09), (14, 0.15), (14, 0.15), (13, 0.15), (12, 0.15), (10, 0.15)]
        y = 0.80
        for count, height in rows:
            width = 2.70 / count - 0.03
            for i in range(count):
                x = -1.35 + (i + 0.5) * (2.70 / count)
                key = Shapes.rounded_box("key", (x, y, top + 0.006), (width / 2, height / 2, 0.006), 0.012)
                key.data.materials.append(self.m["key"])
                base.append(key)
            y -= height / 2 + 0.022 + 0.075
        pad = self._slab("trackpad", 1.32, 0.80, 0.05, 0.003, 0.001, top - 0.001, self.m["pad"])
        pad.location.y = -0.62
        base.append(pad)
        for x in (-1.25, 1.25):
            for yy in (-0.85, 0.85):
                bpy.ops.mesh.primitive_cylinder_add(radius=0.07, depth=0.012, location=(x, yy, -0.004))
                foot = bpy.context.active_object
                foot.data.materials.append(self.m["foot"])
                base.append(foot)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.04, depth=2.4, location=(0, DEPTH / 2 - 0.05, BASE + 0.015),
                                            rotation=(0, math.radians(90), 0))
        hinge = bpy.context.active_object
        hinge.name = "hinge"
        hinge.data.materials.append(self.m["well"])
        base.append(hinge)

        lid_root = bpy.data.objects.new("lid", None)
        bpy.context.scene.collection.objects.link(lid_root)
        lid_root.location = (0, DEPTH / 2 - 0.05, BASE + 0.015)
        lid = self._slab("lid_shell", WIDTH, DEPTH - 0.06, CORNER, LID, 0.018, 0.0, self.m["alu"])
        bezel = self._slab("bezel", WIDTH - 0.03, DEPTH - 0.09, CORNER - 0.012, 0.004, 0.0015, -0.004,
                           self.m["bezel"])
        screen = self._plane("screen", DISPLAY, (0, 0.025, -0.0045), (math.radians(180), 0, 0), self.m["screen"])
        mark = self._plane("mark", (0.62, 0.62), (0, 0, LID + 0.0008), (0, 0, 0), self.m["mark"])
        for o in (lid, bezel, screen, mark):
            o.parent = lid_root
            o.location.y += -(DEPTH - 0.06) / 2
        lid_root.rotation_euler = (math.radians(-OPEN), 0, 0)
        for o in base + [lid, bezel]:
            if o.type == "MESH":
                bpy.context.view_layer.objects.active = o
                bpy.ops.object.shade_smooth()
        return lid_root


class Laptop:
    def __init__(self, preview=False):
        self.preview = preview
        self.out = THREE_D / "laptop" / ("preview" if preview else "v1")

    def main(self, views=None):
        started = time.time()
        size, samples = ((960, 540), 64) if self.preview else ((1600, 900), 160)
        studio = Studio.reset().build(size, samples)
        mark = CELESTE_MARK / "celeste-mark-white-1024.png"
        LaptopModel(ROOT / "work" / "screens" / "cabinet-on.png", mark).build()
        self.out.mkdir(parents=True, exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(self.out / "celeste-laptop.blend"), compress=True)
        for name in views or VIEWS:
            loc, target, lens, fstop = VIEWS[name]
            studio.camera(name, loc, target, lens, fstop)
            t = time.time()
            studio.render(self.out / f"{name}.png")
            LOG.info("rendered %s in %.0f s", name, time.time() - t)
        LOG.info("done in %.0f s", time.time() - started)
