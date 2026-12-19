"""The capybara itself: one smooth body from simple solids, then ears, eyes, nostrils, mouth and the
white collar placed on its surface, and the materials in the emblem's blues."""
import math

import bpy
from mathutils import Vector


def hex_rgb(h, alpha=1.0):
    """An sRGB hex colour as linear RGBA, as Blender stores colours."""
    h = h.lstrip("#")
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]
    return (*lin, alpha)


def ellipsoid(name, center, half, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=1.0, location=center,
                                         rotation=tuple(math.radians(a) for a in rot))
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = half
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return obj


def rounded_box(name, center, half, bevel):
    bpy.ops.mesh.primitive_cube_add(size=2.0, location=center)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = half
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    mod = obj.modifiers.new("bevel", "BEVEL")
    mod.width = bevel
    mod.segments = 12
    bpy.ops.object.modifier_apply(modifier=mod.name)
    return obj


def apply(obj, mod):
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)


def body_mesh(voxel):
    """Body, head, snout and legs joined into one surface, remeshed and smoothed so the joins are soft."""
    parts = [
        ellipsoid("barrel", (0.0, 0, 0.80), (1.00, 0.56, 0.53)),
        ellipsoid("rump", (-0.62, 0, 0.82), (0.52, 0.50, 0.50)),
        ellipsoid("chest", (0.72, 0, 0.98), (0.48, 0.44, 0.50), (0, -20, 0)),
        ellipsoid("head", (1.24, 0, 1.36), (0.64, 0.42, 0.44), (0, 10, 0)),
        rounded_box("snout", (1.66, 0, 1.28), (0.30, 0.32, 0.30), 0.19),
    ]
    for side in (-1, 1):
        for x in (0.62, -0.72):
            parts.append(ellipsoid("leg", (x, side * 0.31, 0.30), (0.17, 0.17, 0.32)))
            parts.append(ellipsoid("paw", (x + 0.05, side * 0.31, 0.07), (0.19, 0.17, 0.08)))
    for o in bpy.context.selected_objects:
        o.select_set(False)
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    body = bpy.context.active_object
    body.name = "capybara_body"
    body.data.name = "capybara_body"
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    remesh = body.modifiers.new("remesh", "REMESH")
    remesh.mode = "VOXEL"
    remesh.voxel_size = voxel
    apply(body, remesh)
    smooth = body.modifiers.new("smooth", "CORRECTIVE_SMOOTH")
    smooth.factor = 1.0
    smooth.iterations = 40
    smooth.smooth_type = "LENGTH_WEIGHTED"
    smooth.use_only_smooth = True
    apply(body, smooth)
    lap = body.modifiers.new("lap", "LAPLACIANSMOOTH")
    lap.lambda_factor = 0.8
    lap.iterations = 10
    lap.use_volume_preserve = True
    apply(body, lap)
    bpy.ops.object.shade_smooth()
    return body


def surface(body, origin, direction, lift):
    """The point where a ray from outside meets the body, moved `lift` along the surface normal."""
    hit, location, normal, _ = body.ray_cast(Vector(origin), Vector(direction).normalized())
    if not hit:
        raise RuntimeError(f"no surface from {origin}")
    return location + normal * lift, normal


def sphere(name, loc, radius, scale=(1, 1, 1), segments=48):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=segments // 2, radius=radius, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bpy.ops.object.shade_smooth()
    return obj


def ear(body, side):
    tag = "left" if side > 0 else "right"
    loc, _ = surface(body, (0.96, side * 0.30, 3.0), (0, 0, -1), 0.07)
    outer = sphere(f"ear_{tag}", loc, 0.16, (0.55, 0.95, 1.0))
    outer.rotation_euler = (math.radians(side * -20), math.radians(-15), 0)
    inner = sphere(f"ear_inner_{tag}", loc + Vector((0.065, 0, 0.0)), 0.1, (0.42, 0.95, 1.0))
    inner.rotation_euler = outer.rotation_euler
    return outer, inner


def eye(body, side):
    tag = "left" if side > 0 else "right"
    loc, normal = surface(body, (1.32, side * 2.0, 1.52), (0, -side, 0), 0.0)
    ball = sphere(f"eye_{tag}", loc + normal * 0.02, 0.09)
    light = sphere(f"eye_light_{tag}", loc + normal * 0.095 + Vector((0.035, 0, 0.04)), 0.024)
    return ball, light


def nostril(body, side):
    tag = "left" if side > 0 else "right"
    loc, _ = surface(body, (3.0, side * 0.11, 1.42), (-1, 0, 0), -0.01)
    obj = sphere(f"nostril_{tag}", loc, 0.045, (0.5, 0.8, 1.35))
    obj.rotation_euler = (math.radians(side * 28), 0, 0)
    return obj


def mouth(body):
    out = []
    for side in (1, -1):
        pts = []
        for y, z in ((0.0, 1.32), (0.0, 1.17), (side * 0.11, 1.10)):
            loc, _ = surface(body, (3.0, y, z), (-1, 0, 0), 0.004)
            pts.append(loc)
        curve = bpy.data.curves.new(f"mouth_{side}", "CURVE")
        curve.dimensions = "3D"
        curve.bevel_depth = 0.016
        curve.bevel_resolution = 6
        spline = curve.splines.new("BEZIER")
        spline.bezier_points.add(len(pts) - 1)
        for p, co in zip(spline.bezier_points, pts):
            p.co = co
            p.handle_left_type = p.handle_right_type = "AUTO"
        obj = bpy.data.objects.new(f"mouth_{'left' if side > 0 else 'right'}", curve)
        bpy.context.collection.objects.link(obj)
        out.append(obj)
    return out


def collar(body):
    """The white band between head and body, as in the emblem: a ring pressed onto the neck."""
    bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=0.8, depth=0.15, end_fill_type="NOTHING",
                                        location=(0.86, 0, 1.12), rotation=(0, math.radians(58), 0))
    obj = bpy.context.active_object
    obj.name = "collar"
    sub = obj.modifiers.new("cuts", "SUBSURF")
    sub.subdivision_type = "SIMPLE"
    sub.levels = 3
    apply(obj, sub)
    wrap = obj.modifiers.new("wrap", "SHRINKWRAP")
    wrap.target = body
    wrap.wrap_method = "NEAREST_SURFACEPOINT"
    wrap.offset = 0.012
    apply(obj, wrap)
    solid = obj.modifiers.new("solid", "SOLIDIFY")
    solid.thickness = 0.035
    solid.offset = 1.0
    apply(obj, solid)
    soft = obj.modifiers.new("smooth", "SUBSURF")
    soft.levels = 1
    apply(obj, soft)
    bpy.ops.object.shade_smooth()
    return obj


def material(name, color, rough=0.35, coat=0.0, sss=0.0, emission=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = hex_rgb(color)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Coat Weight"].default_value = coat
    bsdf.inputs["Coat Roughness"].default_value = 0.15
    if sss:
        bsdf.inputs["Subsurface Weight"].default_value = sss
        bsdf.inputs["Subsurface Radius"].default_value = (0.4, 0.6, 1.0)
        bsdf.inputs["Subsurface Scale"].default_value = 0.05
    if emission:
        bsdf.inputs["Emission Color"].default_value = hex_rgb(emission)
        bsdf.inputs["Emission Strength"].default_value = 1.0
    return m


def fur_material(obj):
    """Brand blues by height and length, kept as a colour attribute so glTF carries them."""
    mesh = obj.data
    attr = mesh.color_attributes.new("fur", "FLOAT_COLOR", "POINT")
    low, mid, high, snout = hex_rgb("#0F3BC4"), hex_rgb("#2468F0"), hex_rgb("#4FA8FF"), hex_rgb("#3F96FF")
    dark = hex_rgb("#0F1C7A")
    zs = [v.co.z for v in mesh.vertices]
    z0, z1 = min(zs), max(zs)
    for v in mesh.vertices:
        t = max(0.0, min(1.0, (v.co.z - z0) / (z1 - z0)))
        if t < 0.5:
            c = [low[i] + (mid[i] - low[i]) * (t / 0.5) for i in range(4)]
        else:
            c = [mid[i] + (high[i] - mid[i]) * ((t - 0.5) / 0.5) for i in range(4)]
        k = max(0.0, min(1.0, (v.co.x - 1.0) / 0.9))
        c = [c[i] + (snout[i] - c[i]) * k * 0.5 for i in range(4)]
        belly = max(0.0, min(1.0, (0.55 - v.co.z) / 0.35)) * max(0.0, 1 - abs(v.co.y) / 0.5)
        c = [c[i] + (dark[i] - c[i]) * belly * 0.6 for i in range(4)]
        attr.data[v.index].color = c
    m = material("fur", "#2F7FF5", rough=0.38, coat=0.35, sss=0.08)
    nodes = m.node_tree.nodes
    col = nodes.new("ShaderNodeVertexColor")
    col.layer_name = "fur"
    m.node_tree.links.new(col.outputs["Color"], nodes["Principled BSDF"].inputs["Base Color"])
    obj.data.materials.append(m)


def assign(objs, mat):
    for o in objs:
        o.data.materials.clear()
        o.data.materials.append(mat)


def capybara(voxel):
    """The whole mascot under one empty, `CelesteCapybara`; returns the empty and its parts."""
    body = body_mesh(voxel)
    fur_material(body)
    blue_ear = material("ear", "#2563E8", rough=0.38, coat=0.3)
    dark = material("dark", "#0B1258", rough=0.18, coat=0.6)
    inner = material("ear_inner", "#0E1A6E", rough=0.5)
    white = material("collar", "#F4F8FF", rough=0.25, coat=0.5)
    light = material("eye_light", "#FFFFFF", rough=0.1, emission="#FFFFFF")
    parts = [body]
    for side in (1, -1):
        outer, ear_inner = ear(body, side)
        assign([outer], blue_ear)
        assign([ear_inner], inner)
        ball, spark = eye(body, side)
        assign([ball], dark)
        assign([spark], light)
        hole = nostril(body, side)
        assign([hole], dark)
        parts += [outer, ear_inner, ball, spark, hole]
    for line in mouth(body):
        line.data.materials.append(dark)
        parts.append(line)
    band = collar(body)
    assign([band], white)
    parts.append(band)
    root = bpy.data.objects.new("CelesteCapybara", None)
    bpy.context.collection.objects.link(root)
    for o in parts:
        o.parent = root
    return root, parts
