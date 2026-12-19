"""Small mesh builders shared by the models: solids, joins, remeshing, colours."""
import math

import bpy
from mathutils import Vector


class Colour:
    @staticmethod
    def linear(h, alpha=1.0):
        """An sRGB hex colour as linear RGBA, as Blender stores colours."""
        h = h.lstrip("#")
        srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
        lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]
        return (*lin, alpha)

    @staticmethod
    def mix(a, b, u):
        u = max(0.0, min(1.0, u))
        return tuple(x + (y - x) * u for x, y in zip(a, b))


class Shapes:
    @staticmethod
    def deselect():
        for o in bpy.context.selected_objects:
            o.select_set(False)

    @staticmethod
    def ellipsoid(name, center, half, rot=(0, 0, 0), segments=64):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=segments // 2, radius=1.0,
                                             location=center, rotation=tuple(math.radians(a) for a in rot))
        obj = bpy.context.active_object
        obj.name = name
        obj.scale = half
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        return obj

    @staticmethod
    def capsule(name, a, b, ra, rb, segments=32):
        """A tapered limb from point a (radius ra) to point b (radius rb), made of overlapping spheres."""
        a, b = Vector(a), Vector(b)
        parts = []
        steps = max(3, int((b - a).length / (min(ra, rb) * 0.45)))
        for i in range(steps + 1):
            u = i / steps
            r = ra + (rb - ra) * u
            parts.append(Shapes.ellipsoid(f"{name}_{i}", a.lerp(b, u), (r, r, r), segments=segments))
        return Shapes.join(parts, name)

    @staticmethod
    def rounded_box(name, center, half, bevel, rot=(0, 0, 0)):
        bpy.ops.mesh.primitive_cube_add(size=2.0, location=center, rotation=tuple(math.radians(a) for a in rot))
        obj = bpy.context.active_object
        obj.name = name
        obj.scale = half
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        mod = obj.modifiers.new("bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 10
        Shapes.apply(obj, mod)
        return obj

    @staticmethod
    def apply(obj, mod):
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)

    @staticmethod
    def join(parts, name):
        Shapes.deselect()
        for o in parts:
            o.select_set(True)
        bpy.context.view_layer.objects.active = parts[0]
        bpy.ops.object.join()
        obj = bpy.context.active_object
        obj.name = name
        obj.data.name = name
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        return obj

    @staticmethod
    def fuse(obj, voxel, smooth=30, lap=8):
        """Merge overlapping solids into one surface and soften the seams."""
        remesh = obj.modifiers.new("remesh", "REMESH")
        remesh.mode = "VOXEL"
        remesh.voxel_size = voxel
        Shapes.apply(obj, remesh)
        if smooth:
            mod = obj.modifiers.new("smooth", "CORRECTIVE_SMOOTH")
            mod.factor = 1.0
            mod.iterations = smooth
            mod.smooth_type = "LENGTH_WEIGHTED"
            mod.use_only_smooth = True
            Shapes.apply(obj, mod)
        if lap:
            mod = obj.modifiers.new("lap", "LAPLACIANSMOOTH")
            mod.lambda_factor = 0.6
            mod.iterations = lap
            mod.use_volume_preserve = True
            Shapes.apply(obj, mod)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.shade_smooth()
        return obj

    @staticmethod
    def surface(obj, origin, direction, lift=0.0):
        """Where a ray from outside meets `obj`, moved `lift` along the normal."""
        bpy.context.view_layer.update()
        depsgraph = bpy.context.evaluated_depsgraph_get()
        hit, location, normal, _ = obj.ray_cast(Vector(origin), Vector(direction).normalized(), depsgraph=depsgraph)
        if not hit:
            raise RuntimeError(f"no surface of {obj.name} from {origin}")
        return location + normal * lift, normal
