"""The capybara's body as one fused surface, shaped after the real animal: a barrel torso with a high
rounded rump and no tail, a large head with a tall blunt muzzle, eyes and ears set high, short legs,
four toes in front and three behind. Units: about 1.6 long, x forward, z up. The brand colours and the
fur map are painted onto the vertices for the fur and the skin under it."""
import math

import bmesh
import bpy
from mathutils import Vector

from .shapes import Colour, Shapes

FRONT_TOES = (-0.039, -0.013, 0.013, 0.039)
HIND_TOES = (-0.028, 0.0, 0.028)
FRONT_Y = 0.174
HIND_Y = 0.198


def smooth_step(a, b, x):
    u = max(0.0, min(1.0, (x - a) / (b - a)))
    return u * u * (3 - 2 * u)


class Landmarks:
    """Where the features sit; the body, the details and the fur map all read them."""
    eye = Vector((0.765, 0.135, 0.800))
    ear = Vector((0.628, 0.125, 0.885))
    nose = Vector((1.040, 0.0, 0.655))
    mouth = Vector((1.030, 0.0, 0.565))
    cheek = Vector((0.855, 0.120, 0.595))
    collar = Vector((0.535, 0.0, 0.600))
    collar_axis = Vector((math.cos(math.radians(30)), 0.0, math.sin(math.radians(30)))).normalized()
    collar_radius = 0.205


class CapybaraBody:
    def __init__(self, voxel=0.0075):
        self.voxel = voxel
        self.obj = None

    def build(self):
        s = Shapes
        parts = [
            s.ellipsoid("torso", (-0.05, 0, 0.47), (0.58, 0.31, 0.30)),
            s.ellipsoid("rump", (-0.45, 0, 0.51), (0.32, 0.295, 0.32)),
            s.ellipsoid("chest", (0.29, 0, 0.46), (0.30, 0.275, 0.29), (0, -10, 0)),
            s.ellipsoid("belly", (0.0, 0, 0.31), (0.46, 0.255, 0.17)),
            s.ellipsoid("neck", (0.49, 0, 0.57), (0.19, 0.21, 0.21), (0, -30, 0)),
            s.ellipsoid("cranium", (0.67, 0, 0.725), (0.215, 0.172, 0.172), (0, 14, 0)),
            s.rounded_box("muzzle", (0.885, 0, 0.640), (0.168, 0.122, 0.132), 0.09, (0, 17, 0)),
            s.ellipsoid("muzzle_tip", (0.990, 0, 0.615), (0.080, 0.112, 0.112), (0, 17, 0)),
            s.ellipsoid("chin", (0.860, 0, 0.535), (0.115, 0.085, 0.056), (0, 12, 0)),
        ]
        for side in (-1, 1):
            parts += [
                s.ellipsoid("jowl", (0.790, side * 0.118, 0.590), (0.135, 0.074, 0.100), (0, 10, 0)),
                s.ellipsoid("brow", (0.735, side * 0.110, 0.815), (0.080, 0.062, 0.043), (0, 10, 0)),
                s.ellipsoid("arm", (0.345, side * 0.172, 0.310), (0.115, 0.090, 0.150), (0, 8, 0)),
                s.capsule("foreleg", (0.37, side * FRONT_Y, 0.27), (0.405, side * FRONT_Y, 0.075), 0.085, 0.060),
                s.ellipsoid("forefoot", (0.432, side * FRONT_Y, 0.036), (0.085, 0.064, 0.036)),
                s.ellipsoid("thigh", (-0.42, side * 0.195, 0.350), (0.215, 0.108, 0.215), (0, -12, 0)),
                s.capsule("shank", (-0.37, side * HIND_Y, 0.22), (-0.305, side * HIND_Y, 0.072), 0.080, 0.058),
                s.ellipsoid("hindfoot", (-0.225, side * HIND_Y, 0.033), (0.130, 0.060, 0.033)),
            ]
            parts += [s.ellipsoid("toe", (0.505, side * FRONT_Y + d, 0.030), (0.034, 0.0175, 0.024))
                      for d in FRONT_TOES]
            parts += [s.ellipsoid("toe", (-0.090, side * HIND_Y + d, 0.028), (0.038, 0.019, 0.023))
                      for d in HIND_TOES]
        body = Shapes.join(parts, "capybara_body")
        Shapes.fuse(body, self.voxel, smooth=24, lap=6)
        self.obj = body
        self._smile_key()
        return body

    def paint(self):
        """Fur colour (`tint`), fur amount (`fur`) and fur length (`len`) per vertex."""
        mesh = self.obj.data
        tint = mesh.color_attributes.new("tint", "FLOAT_COLOR", "POINT")
        fur = mesh.attributes.new("fur", "FLOAT", "POINT")
        length = mesh.attributes.new("len", "FLOAT", "POINT")
        sky, sky_low = Colour.linear("#4FB0FF"), Colour.linear("#2268E8")
        back, belly, foot = Colour.linear("#2C74EE"), Colour.linear("#1A2BA0"), Colour.linear("#142086")
        L = Landmarks
        for v in mesh.vertices:
            p = v.co
            body_col = Colour.mix(belly, back, smooth_step(0.30, 0.78, p.z))
            head = smooth_step(0.50, 0.66, p.x)
            head_col = Colour.mix(sky_low, sky, smooth_step(0.56, 0.90, p.z))
            col = Colour.mix(body_col, head_col, head)
            col = Colour.mix(col, foot, 1 - smooth_step(0.05, 0.20, p.z))
            tint.data[v.index].color = col
            mirrored = Vector((p.x, abs(p.y), p.z))
            amount = smooth_step(0.050, 0.075, (mirrored - L.eye).length)
            amount *= smooth_step(0.050, 0.085, (p - L.nose).length)
            amount *= smooth_step(0.040, 0.075, p.z)
            ring = p - L.collar
            along = ring.dot(L.collar_axis)
            across = (ring - L.collar_axis * along).length
            amount *= smooth_step(0.030, 0.050, math.hypot(along, across - L.collar_radius))
            fur.data[v.index].value = amount
            short = max(head, 1 - smooth_step(0.10, 0.28, p.z))
            feet = 1 - smooth_step(0.07, 0.16, p.z)
            length.data[v.index].value = (0.040 - 0.022 * short) * (1 - 0.6 * feet)

    def _smile_key(self):
        """A shape key that lifts the cheeks and the corners of the mouth, as a smile does."""
        obj = self.obj
        obj.shape_key_add(name="Basis")
        key = obj.shape_key_add(name="smile")
        L = Landmarks
        for i, v in enumerate(obj.data.vertices):
            p = v.co
            side = 1 if p.y >= 0 else -1
            c = Vector((L.cheek.x, side * L.cheek.y, L.cheek.z))
            w = 1 - smooth_step(0.0, 0.085, (p - c).length)
            corner = Vector((0.945, side * 0.070, 0.553))
            wc = 1 - smooth_step(0.0, 0.045, (p - corner).length)
            move = Vector((-0.006, side * 0.004, 0.020)) * w + Vector((-0.010, side * 0.003, 0.016)) * wc
            key.data[i].co = p + move

    def ear_cup(self, side):
        """A small rounded ear: an open shell turned outwards and slightly back."""
        bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=1.0)
        ear = bpy.context.active_object
        ear.name = f"ear_{'left' if side > 0 else 'right'}"
        bm = bmesh.new()
        bm.from_mesh(ear.data)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.x > 0.35], context="VERTS")
        bm.to_mesh(ear.data)
        bm.free()
        ear.scale = (0.022, 0.044, 0.052)
        bpy.ops.object.transform_apply(scale=True)
        thick = ear.modifiers.new("thick", "SOLIDIFY")
        thick.thickness = 0.006
        thick.offset = -1
        thick.material_offset = 1
        sub = ear.modifiers.new("sub", "SUBSURF")
        sub.levels = 2
        sub.render_levels = 2
        ear.location = (Landmarks.ear.x, side * Landmarks.ear.y, Landmarks.ear.z)
        ear.rotation_euler = (math.radians(side * 22), math.radians(-18), math.radians(side * 28))
        bpy.ops.object.shade_smooth()
        return ear
