"""An Android POS terminal, no brand anywhere: a soft-touch graphite body cut from a rounded outline
with chamfered edges, a black glass front over a live screen, front camera and speaker, side keys,
a receipt printer hump with its paper slot at the back and a USB-C port. The screen shows any app
image of the video. Units: about 1.7 tall; the screen faces -Y. Renders go to `3d/terminal/`."""
import logging
import math
import time

import bpy

from .paths import ROOT, THREE_D
from .shapes import Colour, Shapes
from .studio import Studio

LOG = logging.getLogger("yt3d.terminal")

WIDTH, HEIGHT, DEPTH = 0.80, 1.70, 0.15
CORNER = 0.11
DISPLAY = (0.684, 1.216)
DISPLAY_CENTRE_Z = -0.035

VIEWS = {
    "front": ((1.7, -5.4, 0.35), (0.0, 0.0, 0.0), 55, 8.0),
    "three-quarter": ((3.4, -4.4, 1.0), (0.0, 0.05, 0.0), 55, 8.0),
    "back": ((-3.3, 4.5, 1.15), (0.0, 0.05, 0.05), 55, 8.0),
    "detail": ((1.0, -1.9, 1.0), (0.05, -0.02, 0.55), 85, 3.2),
}


class TerminalModel:
    def __init__(self, screen_image=None):
        self.screen_image = screen_image
        self.m = {}

    def _materials(self):
        def principled(name, colour, rough, metal=0.0, coat=0.0, emission=None):
            mat = bpy.data.materials.new(name)
            mat.use_nodes = True
            b = mat.node_tree.nodes.get("Principled BSDF")
            b.inputs["Base Color"].default_value = Colour.linear(colour)
            b.inputs["Roughness"].default_value = rough
            b.inputs["Metallic"].default_value = metal
            if coat:
                b.inputs["Coat Weight"].default_value = coat
                b.inputs["Coat Roughness"].default_value = 0.05
            return mat

        self.m["body"] = principled("soft_touch", "#121419", 0.62)
        self._soft_touch(self.m["body"])
        self.m["frame"] = principled("frame", "#2A2F3A", 0.32, metal=0.85)
        self.m["glass"] = principled("front_glass", "#050608", 0.03, coat=1.0)
        self.m["lens"] = principled("lens", "#0A0C14", 0.05, coat=1.0)
        self.m["port"] = principled("port", "#08090C", 0.6)
        self.m["key"] = principled("key", "#22262F", 0.4, metal=0.6)
        self.m["paper"] = principled("paper", "#F2F2EE", 0.7)
        self.m["screen"] = self._screen_material()

    @staticmethod
    def _soft_touch(mat):
        """A fine grain on the body, like soft-touch plastic, through a bump on the normal."""
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        noise = nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 900.0
        noise.inputs["Detail"].default_value = 2.0
        bump = nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.06
        links.new(noise.outputs["Fac"], bump.inputs["Height"])
        links.new(bump.outputs["Normal"], nodes.get("Principled BSDF").inputs["Normal"])

    def _screen_material(self):
        mat = bpy.data.materials.new("screen")
        mat.use_nodes = True
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        nodes.clear()
        out = nodes.new("ShaderNodeOutputMaterial")
        emit = nodes.new("ShaderNodeEmission")
        emit.inputs["Strength"].default_value = 1.6
        tex = nodes.new("ShaderNodeTexImage")
        tex.name = "screen_image"
        if self.screen_image:
            tex.image = bpy.data.images.load(str(self.screen_image))
        else:
            emit.inputs["Color"].default_value = Colour.linear("#0C1452")
        if tex.image:
            links.new(tex.outputs["Color"], emit.inputs["Color"])
        links.new(emit.outputs["Emission"], out.inputs["Surface"])
        return mat

    def _outline(self, name, w, h, r, depth, bevel, y0, material):
        """A rounded rectangle in the XZ plane, extruded along Y, with a rounded edge."""
        curve = bpy.data.curves.new(name, "CURVE")
        curve.dimensions = "2D"
        curve.fill_mode = "BOTH"
        curve.extrude = depth / 2 - bevel
        curve.bevel_depth = bevel
        curve.bevel_resolution = 6
        curve.resolution_u = 16
        spline = curve.splines.new("POLY")
        pts = []
        for cx, cz, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180),
                           (w / 2 - r, -h / 2 + r, 270)):
            for k in range(13):
                a = math.radians(a0 + k * 7.5)
                pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
        spline.points.add(len(pts) - 1)
        for p, (x, z) in zip(spline.points, pts):
            p.co = (x, z, 0, 1)
        spline.use_cyclic_u = True
        obj = bpy.data.objects.new(name, curve)
        bpy.context.scene.collection.objects.link(obj)
        obj.rotation_euler = (math.radians(90), 0, 0)
        obj.location = (0, y0, 0)
        obj.data.materials.append(material)
        return obj

    def build(self):
        self._materials()
        parts = []
        parts.append(self._outline("body", WIDTH, HEIGHT, CORNER, DEPTH, 0.028, 0.0, self.m["body"]))
        parts.append(self._outline("frame", WIDTH + 0.006, HEIGHT + 0.006, CORNER + 0.003, 0.034, 0.012, 0.012,
                                   self.m["frame"]))
        parts.append(self._outline("glass", WIDTH - 0.03, HEIGHT - 0.03, CORNER - 0.015, 0.012, 0.005,
                                   -DEPTH / 2 - 0.001, self.m["glass"]))
        bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -DEPTH / 2 - 0.0085, DISPLAY_CENTRE_Z),
                                         rotation=(math.radians(90), 0, 0))
        screen = bpy.context.active_object
        screen.name = "screen"
        screen.scale = (DISPLAY[0], DISPLAY[1], 1)
        screen.data.materials.append(self.m["screen"])
        bpy.ops.object.transform_apply(scale=True)
        parts.append(screen)
        top = HEIGHT / 2
        bpy.ops.mesh.primitive_cylinder_add(radius=0.024, depth=0.006, location=(0.06, -DEPTH / 2 - 0.0095, top - 0.12),
                                            rotation=(math.radians(90), 0, 0))
        lens = bpy.context.active_object
        lens.name = "front_camera"
        lens.data.materials.append(self.m["lens"])
        parts.append(lens)
        slot = Shapes.rounded_box("speaker", (-0.07, -DEPTH / 2 - 0.0092, top - 0.12), (0.075, 0.0015, 0.008), 0.0075)
        slot.data.materials.append(self.m["port"])
        parts.append(slot)
        for z, length in ((0.28, 0.13), (0.06, 0.08)):
            key = Shapes.rounded_box("key", (WIDTH / 2 + 0.004, 0.0, z), (0.008, 0.022, length / 2), 0.007)
            key.data.materials.append(self.m["key"])
            parts.append(key)
        hump = Shapes.rounded_box("printer", (0, DEPTH / 2 + 0.07, top - 0.30), (WIDTH / 2 - 0.035, 0.085, 0.29),
                                  0.07)
        hump.data.materials.append(self.m["body"])
        parts.append(hump)
        paper_slot = Shapes.rounded_box("paper_slot", (0, DEPTH / 2 + 0.07, top - 0.012), (0.27, 0.012, 0.006),
                                        0.005)
        paper_slot.data.materials.append(self.m["port"])
        parts.append(paper_slot)
        paper = Shapes.rounded_box("paper", (0, DEPTH / 2 + 0.07, top + 0.012), (0.255, 0.002, 0.02), 0.0015)
        paper.data.materials.append(self.m["paper"])
        parts.append(paper)
        back_y = DEPTH / 2 + 0.07 + 0.085
        for name, x, r, mat in (("rear_camera", 0.20, 0.040, "lens"), ("flash", 0.08, 0.018, "paper")):
            bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=0.008, location=(x, back_y + 0.002, top - 0.12),
                                                rotation=(math.radians(90), 0, 0))
            part = bpy.context.active_object
            part.name = name
            part.data.materials.append(self.m[mat])
            parts.append(part)
        port = Shapes.rounded_box("usb_c", (0, 0, -HEIGHT / 2 - 0.001), (0.045, 0.016, 0.004), 0.004)
        port.data.materials.append(self.m["port"])
        parts.append(port)
        for o in parts:
            if o.type == "MESH":
                bpy.context.view_layer.objects.active = o
                bpy.ops.object.shade_smooth()
        root = bpy.data.objects.new("terminal", None)
        bpy.context.scene.collection.objects.link(root)
        for o in parts:
            o.parent = root
        root.location = (0, 0, HEIGHT / 2 + 0.02)
        return root


class Terminal:
    def __init__(self, preview=False):
        self.preview = preview
        self.out = THREE_D / "terminal" / ("preview" if preview else "v1")

    def main(self, views=None):
        started = time.time()
        size, samples = ((960, 540), 64) if self.preview else ((1600, 900), 160)
        studio = Studio.reset().build(size, samples)
        screen = ROOT / "work" / "screens" / "entry-dark.png"
        TerminalModel(screen if screen.exists() else None).build()
        self.out.mkdir(parents=True, exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(self.out / "celeste-terminal.blend"), compress=True)
        for name in views or VIEWS:
            loc, target, lens, fstop = VIEWS[name]
            cam_target = (target[0], target[1], target[2] + HEIGHT / 2 + 0.02)
            studio.camera(name, (loc[0], loc[1], loc[2] + HEIGHT / 2), cam_target, lens, fstop)
            t = time.time()
            studio.render(self.out / f"{name}.png")
            LOG.info("rendered %s in %.0f s", name, time.time() - t)
        LOG.info("done in %.0f s", time.time() - started)
