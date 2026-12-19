"""The parts that make the capybara read as alive: wet eyes under a clear cornea with lids, a dark
leathery nose with slit nostrils, the split upper lip that smiles, sparse whiskers, nails and the
white brand ring around the neck. Every part is placed on the body by casting rays at it."""
import math

import bpy
from mathutils import Vector

from .anatomy import FRONT_TOES, FRONT_Y, HIND_TOES, HIND_Y, Landmarks
from .shapes import Shapes


class CapybaraFace:
    def __init__(self, body, materials):
        self.body = body
        self.m = materials
        self.parts = []

    def build(self):
        for side in (-1, 1):
            self._eye(side)
            self._nostril(side)
            self._whiskers(side)
        self._nose()
        self._mouth()
        self._nails()
        self._collar()
        return self.parts

    def _keep(self, obj, material):
        obj.data.materials.append(material)
        self.parts.append(obj)
        return obj

    def _sphere(self, name, loc, radius, scale=(1, 1, 1), segments=48):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=segments // 2, radius=radius, location=loc)
        obj = bpy.context.active_object
        obj.name = name
        obj.scale = scale
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        bpy.ops.object.shade_smooth()
        return obj

    def _eye(self, side):
        tag = "left" if side > 0 else "right"
        L = Landmarks
        hit, normal = Shapes.surface(self.body, (L.eye.x, side * 1.0, L.eye.z), (0, -side, 0))
        centre = hit - normal * 0.019
        radius = 0.036
        self._keep(self._sphere(f"eye_{tag}", centre, radius), self.m.eye)
        for lid, angle in (("upper", 0.0), ("lower", 180.0)):
            shell = self._sphere(f"lid_{lid}_{tag}", centre, radius * 1.12)
            shell.data.materials.append(self.m.lid)
            mesh = shell.data
            for v in mesh.vertices:
                if v.co.z < radius * 0.35:
                    v.co.z = radius * 0.35
            shell.rotation_mode = "XYZ"
            shell.rotation_euler = (math.radians(angle), 0, 0)
            shell["rest"] = angle
            shell["smile"] = angle + (-14.0 if lid == "lower" else 6.0)
            self.parts.append(shell)
        Landmarks.eye = Vector((centre.x, abs(centre.y), centre.z))

    def _nose(self):
        L = Landmarks
        hit, normal = Shapes.surface(self.body, (2.0, 0.0, L.nose.z), (-1, 0, 0))
        pad = self._sphere("nose_pad", hit - normal * 0.026, 0.045, (0.32, 1.05, 0.62))
        pad.rotation_euler = (0, math.radians(-38), 0)
        disp = pad.modifiers.new("bumps", "DISPLACE")
        tex = bpy.data.textures.new("nose_bumps", "VORONOI")
        tex.noise_scale = 0.006
        disp.texture = tex
        disp.strength = 0.0018
        sub = pad.modifiers.new("sub", "SUBSURF")
        sub.levels = sub.render_levels = 2
        self._keep(pad, self.m.nose)
        Landmarks.nose = hit

    def _nostril(self, side):
        L = Landmarks
        hit, normal = Shapes.surface(self.body, (2.0, side * 0.040, L.nose.z + 0.012), (-1, 0, 0))
        slit = self._sphere(f"nostril_{'left' if side > 0 else 'right'}", hit - normal * 0.002, 0.017,
                            (0.28, 1.55, 0.42))
        slit.rotation_euler = (math.radians(side * 42), math.radians(-34), 0)
        self._keep(slit, self.m.nostril)

    def _mouth(self):
        """The split upper lip: a dark groove from the nose down, then out to both corners."""
        L = Landmarks
        pts = []
        for y, z in ((0.0, L.nose.z - 0.050), (0.0, 0.574), (0.030, 0.561), (0.058, 0.549), (0.078, 0.540)):
            for side in ((1,) if y == 0 else (-1, 1)):
                hit, normal = Shapes.surface(self.body, (2.0, side * y, z), (-1, 0, 0))
                pts.append((side * y, hit + normal * 0.002))
        pts.sort(key=lambda p: p[0])
        centre = [p for p in pts if p[0] == 0.0]
        line = [p for p in pts if p[0] != 0.0]
        curve = bpy.data.curves.new("mouth", "CURVE")
        curve.dimensions = "3D"
        curve.bevel_depth = 0.0032
        curve.bevel_resolution = 4
        spline = curve.splines.new("NURBS")
        ordered = [line[0], line[1], line[2]] + [min(centre, key=lambda p: p[1].z)] + [line[3], line[4], line[5]]
        spline.points.add(len(ordered) - 1)
        for point, (_, co) in zip(spline.points, ordered):
            point.co = (*co, 1.0)
        spline.use_endpoint_u = True
        spline.order_u = 3
        drop = bpy.data.curves.new("philtrum", "CURVE")
        drop.dimensions = "3D"
        drop.bevel_depth = 0.0028
        s2 = drop.splines.new("POLY")
        s2.points.add(1)
        top, bottom = max(centre, key=lambda p: p[1].z)[1], min(centre, key=lambda p: p[1].z)[1]
        s2.points[0].co = (*top, 1.0)
        s2.points[1].co = (*bottom, 1.0)
        for data in (curve, drop):
            obj = bpy.data.objects.new(data.name, data)
            bpy.context.scene.collection.objects.link(obj)
            self._keep(obj, self.m.mouth)
        mouth = bpy.data.objects["mouth"]
        mouth.shape_key_add(name="Basis")
        smile = mouth.shape_key_add(name="smile")
        for kp, (y, co) in zip(smile.data, ordered):
            if y == 0.0:
                continue
            u = (abs(y) / 0.078) ** 1.5
            hit, normal = Shapes.surface(self.body, (2.0, y * (1 + 0.08 * u), co.z + 0.032 * u), (-1, 0, 0))
            kp.co = hit + normal * 0.002

    def _whiskers(self, side):
        curve = bpy.data.curves.new(f"whiskers_{side}", "CURVE")
        curve.dimensions = "3D"
        curve.bevel_depth = 0.0007
        for k in range(6):
            z = 0.590 + 0.012 * (k % 3)
            y = 0.060 + 0.010 * (k // 3)
            root, normal = Shapes.surface(self.body, (2.0, side * y, z), (-1, 0, 0))
            out = Vector((0.25, side * 0.9, 0.10 - 0.08 * (k % 3))).normalized()
            length = 0.07 + 0.02 * ((k * 7) % 3)
            spline = curve.splines.new("NURBS")
            spline.points.add(2)
            mid = root + out * length * 0.5 + Vector((0, 0, 0.006))
            tip = root + out * length + Vector((0, 0, -0.010))
            for p, co in zip(spline.points, (root, mid, tip)):
                p.co = (*co, 1.0)
            spline.use_endpoint_u = True
            spline.order_u = 3
        obj = bpy.data.objects.new(curve.name, curve)
        bpy.context.scene.collection.objects.link(obj)
        self._keep(obj, self.m.whisker)

    def _nails(self):
        for side in (-1, 1):
            for x, y0, toes in ((0.540, FRONT_Y, FRONT_TOES), (-0.052, HIND_Y, HIND_TOES)):
                for d in toes:
                    hit, normal = Shapes.surface(self.body, (x + 0.3, side * y0 + d, 0.024), (-1, 0, 0))
                    nail = self._sphere("nail", hit - normal * 0.004, 0.012, (1.1, 0.75, 0.55), segments=24)
                    self._keep(nail, self.m.nail)

    def _collar(self):
        """A soft white band around the neck, sized to the neck by rays cast outwards from its axis."""
        L = Landmarks
        axis = L.collar_axis
        side = axis.orthogonal().normalized()
        radii = []
        for k in range(24):
            direction = (side * math.cos(k * math.pi / 12) + axis.cross(side) * math.sin(k * math.pi / 12))
            hit, _ = Shapes.surface(self.body, L.collar + direction * 1.0, -direction)
            radii.append((hit - L.collar).length)
        radius = sum(radii) / len(radii)
        Landmarks.collar_radius = radius
        bpy.ops.mesh.primitive_torus_add(major_radius=radius + 0.004, minor_radius=0.011, major_segments=128,
                                         minor_segments=32, location=L.collar)
        ring = bpy.context.active_object
        ring.name = "brand_ring"
        ring.rotation_euler = axis.to_track_quat("Z", "X").to_euler()
        ring.scale = (1.0, 1.0, 2.1)
        bpy.ops.object.shade_smooth()
        self._keep(ring, self.m.ring)
